// @vitest-environment jsdom
/**
 * GlassInput clear droplet for the composer: placement next to the send key,
 * visibility tracking the draft, click-to-clear through the editing command,
 * and cleanup on dispose.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installComposerClear } from '../src/client/composer-clear.ts'

const TEMPLATE = `
  <div data-composer-card>
    <div class="_x_scroll"><div contenteditable="true" role="textbox" class="_x_input"></div></div>
    <div class="_x_row">
      <div class="_x_trailing">
        <div class="_x_standardControls"></div>
        <button class="_x_primary" aria-label="发送消息"></button>
      </div>
    </div>
  </div>`

beforeEach(() => {
  document.documentElement.lang = 'zh-CN'
  document.body.innerHTML = TEMPLATE
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('composer clear droplet', () => {
  it('injects once, left of the send key, hidden while the draft is empty', () => {
    vi.useFakeTimers()
    const editor = document.querySelector<HTMLElement>('[contenteditable="true"]')!
    const dispose = installComposerClear()
    vi.advanceTimersByTime(400)

    const buttons = document.querySelectorAll('button[data-dsu-clear]')
    expect(buttons).toHaveLength(1)
    const button = buttons[0] as HTMLButtonElement
    const primary = document.querySelector('button._x_primary')!
    expect(button.nextElementSibling).toBe(primary)
    expect(button.dataset.on).toBe('0')
    expect(button.getAttribute('aria-hidden')).toBe('true')
    expect(button.tabIndex).toBe(-1)
    expect(button.getAttribute('aria-label')).toBe('清空输入')

    editor.textContent = '帮我写一个 PLC 程序'
    vi.advanceTimersByTime(200)
    expect(button.dataset.on).toBe('1')
    expect(button.getAttribute('aria-hidden')).toBe('false')
    expect(button.tabIndex).toBe(0)

    editor.textContent = '   '
    vi.advanceTimersByTime(200)
    expect(button.dataset.on).toBe('0')
    dispose()
    expect(document.querySelector('button[data-dsu-clear]')).toBeNull()
  })

  it('clears the draft on click through execCommand and hides again', () => {
    vi.useFakeTimers()
    const editor = document.querySelector<HTMLElement>('[contenteditable="true"]')!
    editor.textContent = 'draft text'
    const exec = vi.fn((command: string) => {
      if (command === 'delete') editor.textContent = ''
      return true
    })
    Object.defineProperty(document, 'execCommand', { value: exec, configurable: true })

    const dispose = installComposerClear()
    vi.advanceTimersByTime(200)
    const button = document.querySelector<HTMLButtonElement>('button[data-dsu-clear]')!
    expect(button.dataset.on).toBe('1')

    button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    button.click()
    expect(exec).toHaveBeenCalledWith('delete')
    expect(editor.textContent).toBe('')
    expect(button.dataset.on).toBe('0')
    expect(button.getAttribute('aria-label')).toBe('清空输入')
    dispose()
  })

  it('clears through the attached Lexical editor when present (execCommand would be reverted)', () => {
    vi.useFakeTimers()
    const editor = document.querySelector<HTMLElement>('[contenteditable="true"]')!
    editor.textContent = 'lexical draft'
    let cleared = 0
    let appended = 0
    const root = {
      clear() { cleared += 1; editor.textContent = '' },
      append() { appended += 1 },
    }
    class Paragraph {}
    ;(editor as unknown as Record<string, unknown>).__lexicalEditor = {
      update(fn: () => void) { fn() },
      getEditorState: () => ({ _nodeMap: new Map([['root', root]]) }),
      _nodes: new Map([['paragraph', { klass: Paragraph }]]),
    }
    const exec = vi.fn(() => true)
    Object.defineProperty(document, 'execCommand', { value: exec, configurable: true })

    const dispose = installComposerClear()
    vi.advanceTimersByTime(200)
    const button = document.querySelector<HTMLButtonElement>('button[data-dsu-clear]')!
    button.click()
    expect(cleared).toBe(1)
    expect(appended).toBe(1)
    expect(exec).not.toHaveBeenCalled()
    expect(editor.textContent).toBe('')
    expect(button.dataset.on).toBe('0')
    dispose()
  })

  it('switches the accessible name to English on an en-US page', () => {
    vi.useFakeTimers()
    document.documentElement.lang = 'en-US'
    const dispose = installComposerClear()
    vi.advanceTimersByTime(200)
    expect(document.querySelector('button[data-dsu-clear]')?.getAttribute('aria-label')).toBe('Clear input')
    dispose()
  })
})
