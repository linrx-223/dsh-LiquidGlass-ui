// @vitest-environment jsdom
/**
 * GlassSelect native skin: a glass trigger overlays the real <select>; the
 * glass listbox supports mouse + keyboard (Enter/Space/arrows/Home/End/Esc),
 * skips disabled options, writes back through the native value setter and
 * dispatches input + change so React and form handlers see a normal change.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installGlassSelect } from '../src/client/glass-select/install.ts'

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))
const rect = (x: number, y: number, w: number, h: number): DOMRect =>
  ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect

const FIXTURE = `
  <div class="_sel_wrap">
    <select aria-label="配送方式">
      <option value="standard">标准配送</option>
      <option value="express">次日达</option>
      <option value="pickup" disabled>门店自取</option>
    </select>
  </div>`

const trigger = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('[data-dsu-gsel-trigger]')!
const select = (): HTMLSelectElement => document.querySelector<HTMLSelectElement>('select')!
const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-dsu-gsel-panel]')
const rows = (): HTMLButtonElement[] => [...document.querySelectorAll<HTMLButtonElement>('[data-dsu-gsel-row]')]
const key = (el: Element, k: string): void => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
}

beforeEach(() => {
  document.documentElement.setAttribute('data-dsu-active', '1')
  document.documentElement.style.colorScheme = 'dark'
  document.body.innerHTML = FIXTURE
  const mock = (el: HTMLElement): DOMRect => {
    if (el.tagName === 'SELECT' || (typeof el.className === 'string' && el.className.includes('_sel_wrap'))) return rect(100, 100, 252, 34)
    return rect(0, 0, 0, 0)
  }
  HTMLElement.prototype.getBoundingClientRect = function () { return mock(this) }
})

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-dsu-active')
})

describe('GlassSelect native skin', () => {
  it('overlays a glass trigger, opens a listbox on click and commits a choice through the native select', async () => {
    const inputEvents: string[] = []
    const changeEvents: string[] = []
    select().addEventListener('input', () => { inputEvents.push('input') })
    select().addEventListener('change', () => { changeEvents.push(select().value) })

    const dispose = installGlassSelect()
    await sleep(60)
    expect(select().hasAttribute('data-dsu-gsel-select')).toBe(true)
    expect(select().tabIndex).toBe(-1)
    expect(select().getAttribute('aria-hidden')).toBe('true')
    expect(trigger().getAttribute('role')).toBe('combobox')
    expect(trigger().getAttribute('aria-label')).toBe('配送方式')
    expect(trigger().querySelector('[data-dsu-gsel-text]')?.textContent).toBe('标准配送')
    expect(panel()).toBeNull()

    trigger().click()
    expect(panel()).not.toBeNull()
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    expect(rows()).toHaveLength(3)
    expect(rows()[0]!.getAttribute('aria-selected')).toBe('true')
    expect(rows()[0]!.getAttribute('data-active')).toBe('1')
    expect(rows()[2]!.disabled).toBe(true)

    rows()[1]!.click()
    expect(select().value).toBe('express')
    expect(inputEvents).toEqual(['input'])
    expect(changeEvents).toEqual(['express'])
    expect(panel()).toBeNull()
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(trigger().querySelector('[data-dsu-gsel-text]')?.textContent).toBe('次日达')
    dispose()
  })

  it('supports keyboard open, navigation (skipping disabled) and Enter/Esc', async () => {
    const dispose = installGlassSelect()
    await sleep(60)

    key(trigger(), 'ArrowDown')
    expect(panel()).not.toBeNull()
    expect(rows()[0]!.getAttribute('data-active')).toBe('1')

    key(trigger(), 'ArrowDown')
    expect(rows()[1]!.getAttribute('data-active')).toBe('1')
    key(trigger(), 'End')
    expect(rows()[1]!.getAttribute('data-active')).toBe('1') // last row is disabled → stays on the last enabled one
    key(trigger(), 'Home')
    expect(rows()[0]!.getAttribute('data-active')).toBe('1')
    key(trigger(), 'ArrowUp')
    expect(rows()[1]!.getAttribute('data-active')).toBe('1') // wraps past the disabled tail

    key(trigger(), 'Enter')
    expect(select().value).toBe('express')
    expect(panel()).toBeNull()

    key(trigger(), ' ')
    expect(panel()).not.toBeNull()
    key(trigger(), 'Escape')
    expect(panel()).toBeNull()
    dispose()
  })

  it('shows the placeholder when the empty option is selected and mirrors disabled selects', async () => {
    document.body.innerHTML = `
      <div class="_sel_wrap">
        <select aria-label="主题选项"><option value="">请选择</option><option value="light">浅色</option></select>
      </div>`
    const dispose = installGlassSelect()
    await sleep(60)
    const text = trigger().querySelector<HTMLElement>('[data-dsu-gsel-text]')!
    expect(text.textContent).toBe('请选择')
    expect(text.getAttribute('data-placeholder')).toBe('1')

    select().value = 'light'
    await sleep(230)
    expect(text.textContent).toBe('浅色')
    expect(text.getAttribute('data-placeholder')).toBe('0')

    select().disabled = true
    await sleep(230)
    expect(trigger().disabled).toBe(true)
    expect(trigger().getAttribute('aria-disabled')).toBe('true')
    dispose()
  })

  it('closes on outside pointerdown, ignores hidden/composer selects and restores on gate close', async () => {
    document.body.innerHTML = `
      ${FIXTURE}
      <div data-composer-card><select aria-label="x"><option>a</option></select></div>`
    const dispose = installGlassSelect()
    await sleep(60)
    expect(document.querySelectorAll('[data-dsu-gsel-trigger]')).toHaveLength(1)

    trigger().click()
    expect(panel()).not.toBeNull()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(panel()).toBeNull()

    document.documentElement.removeAttribute('data-dsu-active')
    await sleep(230)
    expect(document.querySelector('[data-dsu-gsel-trigger]')).toBeNull()
    expect(select().hasAttribute('data-dsu-gsel-select')).toBe(false)
    dispose()
  })
})
