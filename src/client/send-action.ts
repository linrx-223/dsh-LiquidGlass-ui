/**
 * GlassActionButton's async state machine, adapted to DSH's own send key.
 *
 * The host owns the button (click → submit → sends → stop), so this module
 * only *observes* it and projects the reference action states onto it through
 * `data-dsu-send`:
 *   idle    — nothing set; the normal glass send key.
 *   pending — host is submitting / sending (draft still present + disabled, or
 *             `data-sending` / `aria-busy`): pill expands with "发送中…".
 *   success — sending finished and the draft was accepted (cleared): the key
 *             shows a drawn check + "已发送" for ~1 s, then resets (resetAfter).
 *   error   — sending finished but the draft stayed (host prompt error): the
 *             key turns retry-red with "发送失败 · 重试"; the host button stays
 *             clickable, so clicking it retries natively.
 * Visuals live in global-ui.module.css; no clicks are intercepted and no host
 * internals are touched.
 */

import { pollEvery } from './poll.ts'

const SUCCESS_HOLD_MS = 1100

type SendPhase = 'idle' | 'pending' | 'success' | 'error'

interface ButtonRecord {
  phase: SendPhase
  prevDisabled: boolean
  prevDraft: string
  timer: ReturnType<typeof setTimeout> | undefined
  lang: string
}

export interface SendActionOptions {
  /** How long the success state holds before resetting (default 1100ms). */
  successHoldMs?: number
}

function isZh(): boolean {
  const lang = (document.documentElement.lang || navigator.language || 'zh').toLowerCase()
  return lang.startsWith('zh')
}

function labelFor(phase: Exclude<SendPhase, 'idle'>): string {
  if (isZh()) {
    return phase === 'pending' ? '发送中…' : phase === 'success' ? '已发送' : '发送失败 · 重试'
  }
  return phase === 'pending' ? 'Sending…' : phase === 'success' ? 'Sent' : 'Failed · Retry'
}

function draftOf(card: Element): string {
  const editor = card.querySelector<HTMLElement>('[contenteditable="true"][role="textbox"]')
  return (editor?.textContent ?? '').replace(/\u200b/g, '').trim()
}

function applyPhase(button: HTMLButtonElement, phase: SendPhase): void {
  if (phase === 'idle') {
    if (button.hasAttribute('data-dsu-send')) button.removeAttribute('data-dsu-send')
    if (button.hasAttribute('data-dsu-send-label')) button.removeAttribute('data-dsu-send-label')
    return
  }
  if (button.getAttribute('data-dsu-send') !== phase) button.setAttribute('data-dsu-send', phase)
  const label = labelFor(phase)
  if (button.getAttribute('data-dsu-send-label') !== label) button.setAttribute('data-dsu-send-label', label)
}

/**
 * Install the send-action observer. Returns a disposer.
 * @param options - success hold duration override (tests).
 * @returns disposer that restores the plain send key.
 */
export function installSendAction(options: SendActionOptions = {}): () => void {
  const holdMs = options.successHoldMs ?? SUCCESS_HOLD_MS
  const records = new WeakMap<HTMLButtonElement, ButtonRecord>()
  let disposed = false

  const syncButton = (card: Element, button: HTMLButtonElement): void => {
    const sending = button.hasAttribute('data-sending') || button.getAttribute('aria-busy') === 'true'
    const disabled = button.disabled
    // Stop control (a square glyph) is a different action, never an action-button state.
    const isStop = !sending && button.querySelector('svg rect') !== null
    const draft = draftOf(card)
    const hasDraft = draft !== ''
    const busy = !isStop && (sending || (disabled && hasDraft && records.get(button)?.prevDisabled === false))

    let record = records.get(button)
    if (record === undefined) {
      record = { phase: 'idle', prevDisabled: disabled, prevDraft: draft, timer: undefined, lang: '' }
      records.set(button, record)
    }
    // Only a transition into disabled counts: an already-disabled field with a
    // restored draft (disconnected session) must not read as "sending".
    if (record.phase === 'idle' && sending) record.phase = 'pending'

    switch (record.phase) {
      case 'idle':
        if (busy) record.phase = 'pending'
        break
      case 'pending':
        if (sending || (disabled && hasDraft && !isStop)) break
        if (isStop) {
          // Accepted and the host swapped to its stop key: no room for a success pill.
          record.phase = 'idle'
        } else if (!hasDraft) {
          record.phase = 'success'
          record.timer = setTimeout(() => {
            if (record?.phase === 'success') {
              record.phase = 'idle'
              applyPhase(button, 'idle')
            }
          }, holdMs)
        } else if (!disabled) {
          record.phase = 'error'
        } else {
          record.phase = 'idle'
        }
        break
      case 'success':
        if (busy) {
          if (record.timer !== undefined) clearTimeout(record.timer)
          record.timer = undefined
          record.phase = 'pending'
        }
        break
      case 'error':
        if (busy) record.phase = 'pending'
        else if (!hasDraft) record.phase = 'idle'
        break
    }

    record.prevDisabled = disabled
    record.prevDraft = draft
    applyPhase(button, record.phase)
  }

  const sync = (): void => {
    if (disposed) return
    for (const card of document.querySelectorAll('[data-composer-card]')) {
      const primary = card.querySelector<HTMLButtonElement>("button[class*='_primary']")
      if (primary === null) continue
      syncButton(card, primary)
    }
  }

  const stopPolling = pollEvery(sync)
  sync()
  return () => {
    disposed = true
    stopPolling()
    for (const button of document.querySelectorAll<HTMLButtonElement>("button[class*='_primary']")) {
      applyPhase(button, 'idle')
    }
  }
}
