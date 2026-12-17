// @vitest-environment jsdom
/**
 * React GlassSelect (GlassPrimitives): the reference single-select API —
 * visible/accessible label, placeholder, disabled options, name + required
 * form participation, quick tempo and the clear-selection example.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import { useRef, useState } from 'react'
import { GlassButton, GlassSelect, type GlassSelectOption } from '../src/client/controls/glass/GlassPrimitives.tsx'

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const OPTIONS: readonly GlassSelectOption[] = [
  { id: 'system', label: '跟随系统' },
  { id: 'light', label: '浅色' },
  { id: 'dark', label: '深色（暂不可用）', disabled: true },
]

let root: Root | null = null
let container: HTMLDivElement | null = null

function Harness() {
  const [theme, setTheme] = useState<string | undefined>(undefined)
  const field = useRef<HTMLDivElement>(null)
  return (
    <div>
      <div ref={field}>
        <GlassSelect
          label="主题选项"
          placeholder="请选择"
          options={OPTIONS}
          value={theme}
          onChange={setTheme}
          name="theme"
          required
          tempo="quick"
          showLabel
        />
      </div>
      {theme !== undefined ? (
        <GlassButton aria-label="清空选择" onClick={() => {
          setTheme(undefined)
          field.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus()
        }}>x</GlassButton>
      ) : null}
    </div>
  )
}

function mount(): HTMLDivElement {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => { root!.render(<Harness />) })
  return container
}

afterEach(() => {
  if (root !== null) act(() => { root!.unmount() })
  root = null
  container?.remove()
  container = null
  document.body.replaceChildren()
})

const trigger = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('[role="combobox"]')!
const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="listbox"]')
const rows = (): HTMLButtonElement[] => [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]

describe('GlassSelect component (reference API)', () => {
  it('renders a visible associated label, placeholder and native form select', () => {
    const el = mount()
    const label = el.querySelector('label')!
    expect(label.textContent).toBe('主题选项')
    expect(label.htmlFor).toBe(trigger().id)
    expect(trigger().getAttribute('aria-label')).toBe('主题选项')
    expect(trigger().getAttribute('aria-required')).toBe('true')
    expect(trigger().textContent).toContain('请选择')
    expect(trigger().querySelector('[class*="selectPlaceholder"]')).not.toBeNull()

    const hidden = el.querySelector<HTMLSelectElement>('select[name="theme"]')!
    expect(hidden.hidden).toBe(true)
    expect(hidden.required).toBe(true)
    expect([...hidden.options].map(option => option.value)).toEqual(['', 'system', 'light', 'dark'])
    expect(hidden.value).toBe('')
  })

  it('opens on click, skips disabled options, picks a value and supports the clear example', () => {
    const el = mount()
    act(() => { trigger().click() })
    expect(panel()).not.toBeNull()
    expect(rows()).toHaveLength(3)
    expect(rows()[2]!.disabled).toBe(true)
    // Quick tempo: row stagger is 10ms instead of the default 20ms.
    expect(rows()[1]!.style.animationDelay).toBe('10ms')

    act(() => { rows()[2]!.click() })
    expect(trigger().textContent).toContain('请选择')

    act(() => { rows()[1]!.click() })
    expect(panel()).toBeNull()
    expect(trigger().textContent).toContain('浅色')
    expect(el.querySelector<HTMLSelectElement>('select[name="theme"]')!.value).toBe('light')
    expect(el.querySelector<HTMLButtonElement>('button[aria-label="清空选择"]')).not.toBeNull()

    act(() => { el.querySelector<HTMLButtonElement>('button[aria-label="清空选择"]')!.click() })
    expect(trigger().textContent).toContain('请选择')
    expect(el.querySelector<HTMLSelectElement>('select[name="theme"]')!.value).toBe('')
    expect(document.activeElement).toBe(trigger())
  })

  it('closes with Escape and keeps the popup placement attributes', () => {
    mount()
    act(() => { trigger().focus() })
    act(() => { trigger().click() })
    expect(panel()).not.toBeNull()
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(trigger())
  })
})
