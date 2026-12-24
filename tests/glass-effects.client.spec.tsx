// @vitest-environment jsdom
/**
 * v1.42.0 glass effects + performance contracts:
 *  - press glow layers (GLOW / GLOW.select) on controls inside enabled glass surfaces;
 *  - the material preview fast path (vars only, no overlay sweep; lens scheduled per frame);
 *  - GlassSwap letter spans (React component + native select trigger);
 *  - one-shot panel rise marker on newly adopted overlay skins;
 *  - HoldButton hold-to-confirm (pointer, keyboard, early release);
 *  - the shared poll ticker;
 *  - the CSS hooks those effects ship.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import {
  applyLiquidGlass, clearLensMapCache, disableLiquidGlass, previewLiquidGlass,
} from '../src/client/liquid-glass/liquid-glass.ts'
import { SKIN_ENTER_ATTR, stopOverlaySkin, sweepOverlaySkin } from '../src/client/liquid-glass/overlay-skin.ts'
import { normalizeLiquidGlass } from '../src/client/liquid-glass/fields.ts'
import { GlassSwapText } from '../src/client/controls/glass/GlassPrimitives.tsx'
import { HoldButton } from '../src/client/controls/glass/HoldButton.tsx'
import { installGlassSelect } from '../src/client/glass-select/install.ts'
import { pollEvery, POLL_INTERVAL_MS } from '../src/client/poll.ts'

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const readSource = (path: string): string => readFileSync(resolve(process.cwd(), 'src/client', path), 'utf8')
const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))
const rect = (x: number, y: number, w: number, h: number): DOMRect =>
  ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect

let root: Root | null = null
let container: HTMLDivElement | null = null

function mount(node: ReactNode): HTMLDivElement {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => { root!.render(node) })
  return container
}

afterEach(() => {
  if (root !== null) {
    act(() => { root!.unmount() })
    root = null
  }
  container?.remove()
  container = null
  disableLiquidGlass()
  clearLensMapCache()
  stopOverlaySkin()
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-dsu-active')
  document.documentElement.removeAttribute('data-dsu-lg')
  document.documentElement.removeAttribute('data-dsu-lg-dialog')
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function press(target: Element, x: number, y: number): void {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: x, clientY: y }))
}

describe('press glow (GLOW)', () => {
  it('lights a button inside an enabled dialog and removes the layer when the animation ends', () => {
    applyLiquidGlass({ liquidGlassEnabled: true })
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    const button = document.createElement('button')
    button.textContent = 'OK'
    button.getBoundingClientRect = () => rect(120, 140, 80, 32)
    dialog.appendChild(button)
    document.body.appendChild(dialog)

    press(button, 140, 150)
    const layer = document.querySelector<HTMLElement>('.dsu-lg-glow')
    expect(layer).not.toBeNull()
    expect(layer!.style.getPropertyValue('--dsu-lg-glow-x')).toBe('20px')
    expect(layer!.style.getPropertyValue('--dsu-lg-glow-y')).toBe('10px')
    expect(layer!.style.left).toBe('120px')
    expect(layer!.style.getPropertyValue('--dsu-lg-glow-a')).toBe('.42')
    expect(layer!.getAttribute('aria-hidden')).toBe('true')

    const ball = layer!.firstElementChild!
    ball.dispatchEvent(new Event('animationend'))
    expect(document.querySelector('.dsu-lg-glow')).toBeNull()
  })

  it('gives menu choices the lighter, wider selection light', () => {
    applyLiquidGlass({ liquidGlassEnabled: true })
    const menu = document.createElement('div')
    menu.setAttribute('role', 'menu')
    const item = document.createElement('div')
    item.setAttribute('role', 'menuitem')
    item.getBoundingClientRect = () => rect(12, 100, 144, 28)
    menu.appendChild(item)
    document.body.appendChild(menu)

    press(item, 40, 110)
    const layer = document.querySelector<HTMLElement>('.dsu-lg-glow')
    expect(layer).not.toBeNull()
    expect(layer!.style.getPropertyValue('--dsu-lg-glow-a')).toBe('.24')
    expect(layer!.style.getPropertyValue('--dsu-lg-glow-d')).toBe(`${Math.round(144 * 2.6)}px`)
  })

  it('ignores disabled controls, controls outside enabled surfaces and disabled material', () => {
    applyLiquidGlass({ liquidGlassEnabled: true })
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    const disabled = document.createElement('button')
    disabled.setAttribute('disabled', '')
    disabled.getBoundingClientRect = () => rect(10, 10, 60, 30)
    dialog.appendChild(disabled)
    document.body.appendChild(dialog)
    press(disabled, 20, 20)
    expect(document.querySelector('.dsu-lg-glow')).toBeNull()

    const outside = document.createElement('button')
    outside.getBoundingClientRect = () => rect(10, 10, 60, 30)
    document.body.appendChild(outside)
    press(outside, 20, 20)
    expect(document.querySelector('.dsu-lg-glow')).toBeNull()

    disableLiquidGlass()
    const live = document.createElement('button')
    live.getBoundingClientRect = () => rect(10, 10, 60, 30)
    dialog.appendChild(live)
    press(live, 20, 20)
    expect(document.querySelector('.dsu-lg-glow')).toBeNull()
  })

  it('clears live glow layers when the material is disabled', () => {
    applyLiquidGlass({ liquidGlassEnabled: true })
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    const button = document.createElement('button')
    button.getBoundingClientRect = () => rect(10, 10, 60, 30)
    dialog.appendChild(button)
    document.body.appendChild(dialog)
    press(button, 20, 20)
    expect(document.querySelector('.dsu-lg-glow')).not.toBeNull()
    disableLiquidGlass()
    expect(document.querySelector('.dsu-lg-glow')).toBeNull()
  })
})

describe('material preview fast path', () => {
  it('writes only the changed material variable and runs no DOM sweep', () => {
    applyLiquidGlass({ liquidGlassEnabled: true, liquidGlassBlur: 2 })
    const rootEl = document.documentElement
    expect(rootEl.style.getPropertyValue('--dsu-lg-blur')).toBe('2px')
    const querySpy = vi.spyOn(document, 'querySelectorAll')
    previewLiquidGlass('liquidGlassBlur', 9)
    expect(rootEl.style.getPropertyValue('--dsu-lg-blur')).toBe('9px')
    expect(querySpy).not.toHaveBeenCalled()
    expect(rootEl.getAttribute('data-dsu-lg-dialog')).toBe('1')
  })

  it('coalesces a refraction knob into one lens sweep per frame', () => {
    vi.useFakeTimers()
    try {
      applyLiquidGlass({ liquidGlassEnabled: true, liquidGlassSurfaceDialog: false })
      const raf = vi.spyOn(window, 'requestAnimationFrame')
      previewLiquidGlass('liquidGlassRefractionHeight', 16)
      previewLiquidGlass('liquidGlassRefractionHeight', 18)
      expect(raf).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('GlassSwap text', () => {
  it('swaps plain text to staggered letter spans with a screen-reader copy', () => {
    const view = mount(<GlassSwapText text="保存" />)
    expect(view.querySelectorAll('[data-glass-letter]')).toHaveLength(0)
    expect(view.textContent).toBe('保存')
    act(() => { root!.render(<GlassSwapText text="已保存" />) })
    const letters = [...view.querySelectorAll<HTMLElement>('[data-glass-letter]')]
    expect(letters).toHaveLength(3)
    expect(letters.map(node => node.textContent).join('')).toBe('已保存')
    expect(letters[1]!.style.getPropertyValue('--glass-c')).toBe('1')
    // animated copy + sr-only copy
    expect(view.textContent).toBe('已保存已保存')
  })

  it('the native select skin writes letter spans when the trigger text changes', async () => {
    document.documentElement.setAttribute('data-dsu-active', '1')
    document.body.innerHTML = `
      <div class="_sel_wrap">
        <select aria-label="方式">
          <option value="standard">标准配送</option>
          <option value="express">次日达</option>
        </select>
      </div>`
    HTMLElement.prototype.getBoundingClientRect = function () { return rect(100, 100, 252, 34) }
    const dispose = installGlassSelect()
    try {
      await sleep(40)
      const textEl = document.querySelector<HTMLElement>('[data-dsu-gsel-text]')!
      expect(textEl.querySelectorAll('[data-glass-letter]')).toHaveLength(0)
      const selectEl = document.querySelector('select')!
      selectEl.value = 'express'
      selectEl.dispatchEvent(new Event('change', { bubbles: true }))
      await sleep(220)
      const letters = [...textEl.querySelectorAll('[data-glass-letter]')]
      expect(letters).toHaveLength(3)
      expect(letters.map(node => node.textContent).join('')).toBe('次日达')
      expect(textEl.textContent).toBe('次日达')
    } finally {
      dispose()
    }
  })
})

describe('overlay skin entrance rise', () => {
  it('marks a freshly adopted panel once and clears the marker on animationend', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    document.documentElement.setAttribute('data-dsu-lg', '1')
    document.documentElement.setAttribute('data-dsu-lg-dialog', '1')
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    dialog.style.borderRadius = '14px'
    dialog.getBoundingClientRect = () => rect(300, 200, 400, 240)
    document.body.appendChild(dialog)

    sweepOverlaySkin(normalizeLiquidGlass({ liquidGlassEnabled: true }))
    expect(dialog.getAttribute(SKIN_ENTER_ATTR)).toBe('1')
    dialog.dispatchEvent(new Event('animationend'))
    expect(dialog.hasAttribute(SKIN_ENTER_ATTR)).toBe(false)
    // A second sweep of an already adopted panel does not replay the entrance.
    sweepOverlaySkin(normalizeLiquidGlass({ liquidGlassEnabled: true }))
    expect(dialog.hasAttribute(SKIN_ENTER_ATTR)).toBe(false)
  })
})

describe('HoldButton (hold to confirm)', () => {
  it('fires only after the full hold and cancels on early release', () => {
    vi.useFakeTimers()
    const onConfirm = vi.fn()
    const view = mount(<HoldButton holdLabel="按住确认" onConfirm={onConfirm}>恢复默认</HoldButton>)
    const button = view.querySelector('button')!
    expect(button.getAttribute('title')).toBe('按住确认')

    act(() => { press(button, 5, 5) })
    expect(button.getAttribute('data-holding')).toBe('1')
    act(() => { vi.advanceTimersByTime(300) })
    expect(onConfirm).not.toHaveBeenCalled()
    act(() => { button.dispatchEvent(new MouseEvent('pointerup', { bubbles: true })) })
    expect(button.hasAttribute('data-holding')).toBe(false)
    act(() => { vi.advanceTimersByTime(600) })
    expect(onConfirm).not.toHaveBeenCalled()

    act(() => { press(button, 5, 5) })
    act(() => { vi.advanceTimersByTime(650) })
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(button.hasAttribute('data-holding')).toBe(false)
  })

  it('cancels when the pointer leaves and supports a held Space key', () => {
    vi.useFakeTimers()
    const onConfirm = vi.fn()
    const view = mount(<HoldButton plain onConfirm={onConfirm}>✕</HoldButton>)
    const button = view.querySelector('button')!

    act(() => { press(button, 5, 5) })
    // React synthesizes onPointerLeave from pointerout with an outside relatedTarget.
    act(() => { button.dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: document.body })) })
    expect(button.hasAttribute('data-holding')).toBe(false)

    act(() => { button.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })) })
    expect(button.getAttribute('data-holding')).toBe('1')
    act(() => { vi.advanceTimersByTime(200) })
    act(() => { button.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })) })
    act(() => { vi.advanceTimersByTime(600) })
    expect(onConfirm).not.toHaveBeenCalled()

    act(() => { button.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })) })
    act(() => { vi.advanceTimersByTime(650) })
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
})

describe('shared poll ticker', () => {
  it('runs every subscriber on one ticker and stops when the last unsubscribes', () => {
    vi.useFakeTimers()
    const first = vi.fn()
    const second = vi.fn()
    const stopFirst = pollEvery(first)
    const stopSecond = pollEvery(second)
    vi.advanceTimersByTime(POLL_INTERVAL_MS)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
    stopFirst()
    stopSecond()
    vi.advanceTimersByTime(POLL_INTERVAL_MS * 3)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })
})

describe('CSS hooks', () => {
  it('ships the glow, rise and swap keyframes', () => {
    applyLiquidGlass({ liquidGlassEnabled: true })
    const material = document.getElementById('dsu-liquid-glass-style')?.textContent ?? ''
    expect(material).toContain('.dsu-lg-glow')
    expect(material).toContain('@keyframes dsuLgGlow')
    expect(material).toContain('@keyframes dsuLgRise')
    // The rise rule targets the adopted panel under html, not html itself.
    expect(material).toContain("html[data-dsu-lg='1'] [data-dsu-lg-skin='1'][data-dsu-lg-enter='1']{animation:dsuLgRise")
    expect(material).toContain('data-dsu-lg-enter')
    expect(material).toContain('dsuLgGlowFade')
    const controls = readSource('controls/glass/GlassControls.module.css')
    expect(controls).toContain('[data-glass-letter]')
    expect(controls).toContain('@keyframes dsuGlassLetter')
    const globalCss = readSource('global-ui.module.css')
    expect(globalCss).toContain('animation-name: dsuSendLabelSwap')
    expect(globalCss).toContain('animation-name: dsuSendLabelSwapError')
    expect(globalCss).toContain('dsuSendLabelFade')
  })
})
