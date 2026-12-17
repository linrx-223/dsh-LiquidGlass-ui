/**
 * Phase vocabulary + DOM detection for the thinking orb.
 *
 * The host (DSH 0.2.2) already exposes the live Agent phase on its own DOM:
 *   - the running status row:  [data-chat-running]  (absent when idle / holding)
 *   - a live process group header: [data-process-activity] containing an
 *     active [data-shimmer] (closed groups lose the shimmer attribute)
 *   - a streaming assistant step:  [data-chat-flow-kind="assistant-step"]
 *     whose root has [data-streaming]; a running reasoning row also carries
 *     [data-state="running"]
 * This module maps those markers onto the reference orb states without
 * touching any host internals.
 */
import type { ThinkingOrbState } from './thinking-orbs.ts'

/** Host `data-process-activity` kinds → orb state. */
const ACTIVITY_STATE: Readonly<Record<string, ThinkingOrbState>> = {
  thinking: 'thinking',
  plan: 'planning',
  read: 'searching',
  readImage: 'searching',
  search: 'searching',
  webSearch: 'searching',
  webFetch: 'searching',
  edit: 'working',
  write: 'working',
  commands: 'working',
  code: 'working',
  tools: 'working',
  subagents: 'working',
  context: 'working',
  questions: 'listening',
}

/** Tool-name → orb state (used by unit tests and as a future session-state hook). */
export function orbStateFromActivity(activity: string | null | undefined): ThinkingOrbState | null {
  if (typeof activity !== 'string') return null
  return ACTIVITY_STATE[activity] ?? null
}

/** Localized label words per language (callers append the ellipsis). */
export const ORB_LABELS: Readonly<Record<'zh' | 'en', Readonly<Record<ThinkingOrbState, string>>>> = {
  zh: {
    idle: '等待指令',
    listening: '正在聆听',
    thinking: '正在思考',
    planning: '制定计划',
    searching: '检索资料',
    connecting: '连接工具',
    working: '执行任务',
    solving: '推理解题',
    writing: '撰写回复',
  },
  en: {
    idle: 'Waiting',
    listening: 'Listening',
    thinking: 'Thinking',
    planning: 'Planning',
    searching: 'Searching',
    connecting: 'Connecting',
    working: 'Working',
    solving: 'Solving',
    writing: 'Writing',
  },
}

/** Pick zh / en from the page language (falls back to the browser locale). */
export function orbLanguage(doc: Document | undefined = typeof document === 'undefined' ? undefined : document): 'zh' | 'en' {
  const lang = doc?.documentElement?.lang || (typeof navigator === 'undefined' ? '' : navigator.language) || 'zh'
  return lang.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

/** Display label for one phase, e.g. `正在思考…`. */
export function orbLabel(state: ThinkingOrbState, doc?: Document): string {
  return `${ORB_LABELS[orbLanguage(doc)][state]}…`
}

/**
 * Read the live orb phase from the host DOM.
 * @param root - document or a subtree holding the chat flow + running status.
 * @returns the phase, or null while no visible running status is mounted.
 */
export function detectOrbState(root: ParentNode): ThinkingOrbState | null {
  const running = root.querySelector('[data-chat-running]:not([data-holding])')
  if (running === null) return null

  // 1) Live process-group activity (the host's own TextShimmer marks the open group).
  const headers = root.querySelectorAll('[data-process-activity]')
  for (let i = headers.length - 1; i >= 0; i -= 1) {
    const header = headers[i]
    if (header === undefined || header.querySelector('[data-shimmer]') === null) continue
    const mapped = orbStateFromActivity(header.getAttribute('data-process-activity'))
    if (mapped !== null) return mapped
  }

  // 2) Streaming assistant step: reasoning row running → thinking, otherwise writing.
  const steps = root.querySelectorAll('[data-chat-flow-kind="assistant-step"]')
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const step = steps[i]
    if (step === undefined || step.querySelector('[data-streaming]') === null) continue
    if (step.querySelector('[data-state="running"]') !== null) return 'thinking'
    return 'writing'
  }

  // 3) Any other live shimmer inside the transcript (e.g. a tool row title).
  const flow = root.querySelector('[data-chat-flow]')
  if (flow !== null && flow.querySelector('[data-shimmer]') !== null) return 'working'

  // 4) Running with no further signal yet.
  if (running !== null) return 'thinking'
  return null
}
