// @vitest-environment jsdom
/**
 * Send key action states (GlassActionButton projection): idle → pending →
 * success (auto reset) / error-retry, borrowed from the host's own sending
 * signals rather than intercepting clicks.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installSendAction } from '../src/client/send-action.ts'

const SEND_SVG = '<svg viewBox="0 0 16 16"><path d="M8 1v14"/></svg>'
const STOP_SVG = '<svg viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" rx="3"/></svg>'

const TEMPLATE = `
  <div data-composer-card>
    <div contenteditable="true" role="textbox"></div>
    <div class="_x_trailing">
      <button class="_x_primary" aria-label="发送消息">${SEND_SVG}</button>
    </div>
  </div>`

const editor = () => document.querySelector<HTMLElement>('[contenteditable="true"]')!
const button = () => document.querySelector<HTMLButtonElement>('button._x_primary')!

beforeEach(() => {
  document.documentElement.lang = 'zh-CN'
  document.body.innerHTML = TEMPLATE
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('send key action states', () => {
  it('stays plain on an idle button and ignores an already-disabled restored draft', () => {
    vi.useFakeTimers()
    editor().textContent = '恢复的草稿'
    button().disabled = true
    const dispose = installSendAction()
    vi.advanceTimersByTime(400)
    expect(button().hasAttribute('data-dsu-send')).toBe(false)
    expect(button().hasAttribute('data-dsu-send-label')).toBe(false)
    dispose()
  })

  it('shows pending while the host is submitting/sending, then success and auto-resets', () => {
    vi.useFakeTimers()
    const dispose = installSendAction({ successHoldMs: 1000 })
    editor().textContent = '帮我列个清单'
    button().disabled = false
    vi.advanceTimersByTime(200)
    expect(button().hasAttribute('data-dsu-send')).toBe(false)

    // The click disables the button while the draft is still in the editor.
    button().disabled = true
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('pending')
    expect(button().getAttribute('data-dsu-send-label')).toBe('发送中…')

    // Host marks the explicit sending phase too.
    button().setAttribute('data-sending', '')
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('pending')

    // Accepted: draft clears, sending ends → success pill.
    button().removeAttribute('data-sending')
    button().disabled = false
    editor().textContent = ''
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('success')
    expect(button().getAttribute('data-dsu-send-label')).toBe('已发送')

    // resetAfter: back to idle on its own.
    vi.advanceTimersByTime(1000)
    expect(button().hasAttribute('data-dsu-send')).toBe(false)
    dispose()
  })

  it('turns into a retry key when sending ends but the draft stayed (prompt failure)', () => {
    vi.useFakeTimers()
    const dispose = installSendAction()
    editor().textContent = '这条会被拒绝'
    button().disabled = false
    vi.advanceTimersByTime(200)

    button().disabled = true
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('pending')

    // Rejected: host re-enables send and keeps the draft.
    button().disabled = false
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('error')
    expect(button().getAttribute('data-dsu-send-label')).toBe('发送失败 · 重试')

    // Clicking retries: pending again clears the error state.
    button().disabled = true
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('pending')

    // Clearing the draft resets everything.
    button().disabled = false
    editor().textContent = ''
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('success')
    dispose()
    expect(button().hasAttribute('data-dsu-send')).toBe(false)
  })

  it('never paints a success pill over the host stop key', () => {
    vi.useFakeTimers()
    const dispose = installSendAction()
    editor().textContent = '长任务'
    button().disabled = false
    vi.advanceTimersByTime(200)
    button().disabled = true
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send')).toBe('pending')

    // Host swaps to stop (square glyph) with the draft cleared.
    button().innerHTML = STOP_SVG
    button().disabled = false
    editor().textContent = ''
    vi.advanceTimersByTime(200)
    expect(button().hasAttribute('data-dsu-send')).toBe(false)
    dispose()
  })

  it('uses English labels on an en-US page', () => {
    vi.useFakeTimers()
    document.documentElement.lang = 'en-US'
    const dispose = installSendAction()
    editor().textContent = 'hello'
    button().disabled = false
    vi.advanceTimersByTime(200)
    button().disabled = true
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send-label')).toBe('Sending…')
    button().disabled = false
    editor().textContent = ''
    vi.advanceTimersByTime(200)
    expect(button().getAttribute('data-dsu-send-label')).toBe('Sent')
    dispose()
  })
})
