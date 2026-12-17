/**
 * Live thinking-orb enhancer.
 *
 * The host's own running row (`[data-chat-running]`, painted while a Session
 * is running) shows a whale tail and a localized "深度求索中…" shimmer. This
 * installer keeps that row's layout/divider/screen-reader node, hides only
 * the stock whale + text, and mounts a particle orb + phase capsule inside
 * it. The phase follows the host DOM (see orb-phases.ts) so no host internals
 * are touched; the host remains free to re-render the row at any time — the
 * poll below re-attaches the orb if React drops it.
 */
import { createOrbRenderer, scheduleOrb, type ThinkingOrbState } from '../controls/glass/thinking-orbs.ts'
import { detectOrbState, orbLabel } from '../controls/glass/orb-phases.ts'
import css from './orb-runtime.module.css'

/** Diameter of the orb inside the running row (CSS px). */
const ORB_SIZE = 22
/** Gap between the pill and the status row's right edge never matters; tint = upstream default. */
const ORB_TINT = 0.6
/** Re-scan cadence: fast enough to feel live, cheap enough for long transcripts. */
const POLL_MS = 160

export interface ThinkingOrbOptions {
  /** Whether the enhancer is on (reads the runtime settings scope). */
  getEnabled: () => boolean
  /** Override the orb diameter in CSS px (tests). */
  size?: number
}

interface LiveOrb {
  /** Our injected capsule host (direct child of `[data-chat-running]`). */
  readonly slot: HTMLElement
  readonly canvas: HTMLCanvasElement
  readonly label: HTMLSpanElement
  readonly draw: ReturnType<typeof createOrbRenderer>
  readonly tick: (now: number) => void
  state: ThinkingOrbState
  labelText: string
  ink: string
  time: number
  last: number
  visible: boolean
  observer: IntersectionObserver | undefined
  running: boolean
}

/**
 * Install the DOM enhancer. Idempotent per call; returns a disposer.
 * @param options - enable gate + sizing override.
 * @returns disposer that restores the stock running row.
 */
export function installThinkingOrb(options: ThinkingOrbOptions): () => void {
  const size = options.size ?? ORB_SIZE
  const orbs = new Map<Element, LiveOrb>()
  let disposed = false
  let timer: ReturnType<typeof setInterval> | undefined

  const reducedMotion = (): boolean =>
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  const makeOrb = (runningEl: Element, initialState: ThinkingOrbState): LiveOrb | null => {
    const slot = document.createElement('span')
    slot.className = css.slot
    slot.setAttribute('data-dsu-orb-slot', '')
    slot.setAttribute('role', 'status')
    slot.setAttribute('aria-live', 'polite')
    slot.setAttribute('aria-atomic', 'true')

    const pill = document.createElement('span')
    pill.className = css.pill
    pill.style.setProperty('--orb-tint', String(ORB_TINT))

    const canvas = document.createElement('canvas')
    canvas.className = css.canvas
    canvas.setAttribute('aria-hidden', 'true')
    const dpr = Math.min(3, Math.max(2, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 2)))
    canvas.width = canvas.height = Math.round(size * dpr)
    canvas.style.width = canvas.style.height = `${size}px`
    // Ink follows the row color (host's deep-diving accent; theme-aware).
    canvas.style.color = 'inherit'

    const label = document.createElement('span')
    label.className = css.label
    label.textContent = orbLabel(initialState)

    const context = canvas.getContext('2d')
    if (context === null) return null
    const draw = createOrbRenderer(context, size)

    pill.append(canvas, label)
    slot.append(pill)
    runningEl.append(slot)

    const orb: LiveOrb = {
      slot, canvas, label, draw,
      tick: () => {},
      state: initialState,
      labelText: label.textContent,
      ink: '',
      time: 0,
      last: performance.now(),
      visible: true,
      observer: undefined,
      running: false,
    }
    const tick = (now: number): void => {
      const delta = Math.max(0, Math.min(.08, (now - orb.last) / 1000))
      orb.last = now
      orb.time += delta
      orb.draw(orb.state, orb.time, delta, false)
    }
    // The tick closure is stable for the orb's lifetime.
    ;(orb as { tick: (now: number) => void }).tick = tick

    if (typeof IntersectionObserver !== 'undefined') {
      orb.observer = new IntersectionObserver(([entry]) => {
        orb.visible = entry?.isIntersecting ?? true
        updateSchedule(orb)
      })
      orb.observer.observe(slot)
    }
    return orb
  }

  const updateSchedule = (orb: LiveOrb): void => {
    const live = !disposed && orb.slot.isConnected && orb.visible && !document.hidden
    const animate = live && !reducedMotion()
    if (animate === orb.running) {
      if (live && !animate) drawStill(orb)
      return
    }
    orb.running = animate
    orb.last = performance.now()
    scheduleOrb(orb.tick, animate)
    if (!animate && live) drawStill(orb)
  }

  const drawStill = (orb: LiveOrb): void => {
    syncInk(orb)
    orb.draw(orb.state, orb.time, 0, true)
  }

  const syncInk = (orb: LiveOrb): void => {
    const ink = getComputedStyle(orb.canvas).color
    if (ink === orb.ink) return
    orb.ink = ink
    const context = orb.canvas.getContext('2d')
    if (context !== null) context.fillStyle = context.strokeStyle = ink
  }

  const destroyOrb = (orb: LiveOrb): void => {
    orb.observer?.disconnect()
    scheduleOrb(orb.tick, false)
    orb.slot.remove()
  }

  const sync = (): void => {
    if (disposed) return
    const enabled = options.getEnabled()
    const doc = document.documentElement
    if (!enabled) {
      if (doc.getAttribute('data-dsu-orb') !== null) doc.removeAttribute('data-dsu-orb')
      for (const orb of orbs.values()) destroyOrb(orb)
      orbs.clear()
      return
    }
    let state: ThinkingOrbState | null
    try {
      state = detectOrbState(document)
    } catch {
      state = null
    }
    const runningEls = [...document.querySelectorAll('[data-chat-running]:not([data-holding])')]

    // Drop orbs whose host row vanished / started holding.
    for (const [el, orb] of orbs) {
      if (runningEls.includes(el) && orb.slot.isConnected) continue
      destroyOrb(orb)
      orbs.delete(el)
    }

    if (runningEls.length === 0 || state === null) {
      doc.removeAttribute('data-dsu-orb')
      return
    }
    doc.setAttribute('data-dsu-orb', '1')

    for (const el of runningEls) {
      let orb = orbs.get(el)
      if (orb === undefined) {
        const created = makeOrb(el, state)
        if (created === null) continue
        orbs.set(el, created)
        orb = created
      } else if (!orb.slot.isConnected) {
        // React may have replaced the row's children: re-attach at the end.
        el.append(orb.slot)
      }
      if (orb.state !== state) {
        orb.state = state
        if (!orb.running) drawStill(orb)
      }
      const nextLabel = orbLabel(state)
      if (orb.labelText !== nextLabel) {
        orb.labelText = nextLabel
        orb.label.textContent = nextLabel
      }
      syncInk(orb)
      updateSchedule(orb)
    }
  }

  timer = setInterval(sync, POLL_MS)
  if (typeof document !== 'undefined' && document.readyState === 'complete') sync()
  else if (typeof window !== 'undefined') window.addEventListener('load', sync, { once: true })

  return () => {
    disposed = true
    if (timer !== undefined) clearInterval(timer)
    if (typeof window !== 'undefined') window.removeEventListener('load', sync)
    for (const orb of orbs.values()) destroyOrb(orb)
    orbs.clear()
    document.documentElement.removeAttribute('data-dsu-orb')
  }
}
