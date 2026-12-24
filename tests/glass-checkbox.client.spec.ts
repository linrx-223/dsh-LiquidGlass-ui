// @vitest-environment jsdom
/**
 * GlassCheckbox skin: native checkbox stays the interactive element, gets a
 * shared-runtime canvas overlay, decorative siblings are hidden, state changes
 * invalidate the glass view and the gate restores everything.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GlassViewSpec } from '../src/client/liquid-glass/upstream/controls/glass/runtime.ts'

interface FakeView {
  spec: () => GlassViewSpec
  invalidate: ReturnType<typeof vi.fn>
  dispose: ReturnType<typeof vi.fn>
}

const views: FakeView[] = []

vi.mock('../src/client/liquid-glass/upstream/controls/glass/runtime.ts', () => ({
  getGlassRuntime: () => Promise.resolve({
    createView: (_canvas: HTMLCanvasElement, spec: () => GlassViewSpec) => {
      const view: FakeView = { spec, invalidate: vi.fn(), dispose: vi.fn() }
      views.push(view)
      return Promise.resolve(view)
    },
  }),
}))

const { installGlassCheckbox } = await import('../src/client/glass-checkbox/install.ts')

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

const rect = (x: number, y: number, w: number, h: number): DOMRect =>
  ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect

const FIXTURE = `
  <label class="_x_checkbox">
    <span class="_x_control">
      <input type="checkbox" name="remember" />
      <span class="_x_mark"><svg viewBox="0 0 16 16"></svg></span>
      <span class="_x_dash"></span>
    </span>
    <span>记住此设备</span>
  </label>`

function fakeContext(): CanvasRenderingContext2D {
  const noop = (): void => {}
  return {
    canvas: document.createElement('canvas'),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    lineDashOffset: 0,
    save: noop, restore: noop, beginPath: noop, fill: noop, stroke: noop,
    moveTo: noop, lineTo: noop, arc: noop, roundRect: noop, setLineDash: noop,
  } as unknown as CanvasRenderingContext2D
}

beforeEach(() => {
  views.length = 0
  document.documentElement.setAttribute('data-dsu-active', '1')
  document.documentElement.removeAttribute('data-ds-dark-theme')
  document.body.removeAttribute('data-ds-dark-theme')
  document.body.innerHTML = FIXTURE
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const cls = typeof this.className === 'string' ? this.className : ''
    if (this.tagName === 'INPUT') return rect(100, 100, 16, 16)
    if (cls.includes('_control') || cls.includes('_mark') || cls.includes('_dash')) return rect(100, 100, cls.includes('_mark') || cls.includes('_dash') ? 12 : 16, cls.includes('_mark') || cls.includes('_dash') ? 12 : 16)
    return rect(0, 0, 0, 0)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-dsu-active')
})

describe('GlassCheckbox native skin', () => {
  it('overlays a glass canvas on a native checkbox, hides its decorative siblings and mounts the view', async () => {
    const dispose = installGlassCheckbox()
    await sleep(60)

    const input = document.querySelector<HTMLInputElement>('input[type=checkbox]')!
    const parent = input.parentElement!
    expect(input.hasAttribute('data-dsu-gcb-input')).toBe(true)
    expect(parent.querySelector('[data-dsu-gcb-box] canvas')).not.toBeNull()
    expect(parent.querySelector('[data-dsu-gcb-box]')?.getAttribute('data-theme')).toBe('light')
    expect(document.querySelector('._x_mark')?.hasAttribute('data-dsu-gcb-hide')).toBe(true)
    expect(document.querySelector('._x_dash')?.hasAttribute('data-dsu-gcb-hide')).toBe(true)
    expect(parent.style.position).toBe('relative')
    expect(views).toHaveLength(1)
    expect(views[0]!.invalidate).toHaveBeenCalled()
    expect(input.getAttribute('name')).toBe('remember')

    dispose()
    expect(parent.querySelector('[data-dsu-gcb-box]')).toBeNull()
    expect(input.hasAttribute('data-dsu-gcb-input')).toBe(false)
    expect(document.querySelector('._x_mark')?.hasAttribute('data-dsu-gcb-hide')).toBe(false)
    expect(views[0]!.dispose).toHaveBeenCalled()
  })

  it('draws well, fill, tick and lens; indeterminate draws a dash instead', async () => {
    const dispose = installGlassCheckbox()
    await sleep(60)
    const input = document.querySelector<HTMLInputElement>('input[type=checkbox]')!
    input.checked = true
    const spec = views[0]!.spec()
    expect(spec.width).toBeCloseTo(32.4, 5) // 180 design units × 0.18 unit px
    expect(spec.unit).toBeCloseTo(0.18, 5)
    const tokens = { well: '#1c1f26', accent: '#3291ff' } as never
    const lens = spec.draw(fakeContext(), fakeContext(), tokens)
    expect(lens.x).toBeCloseTo(90, 5)
    expect(lens.y).toBeCloseTo(90, 5)
    expect(spec.step?.(0.016, false)).toBe(true)
    expect(spec.step?.(0.016, true)).toBe(false)

    input.indeterminate = true
    expect(() => spec.draw(fakeContext(), fakeContext(), tokens)).not.toThrow()
    dispose()
  })

  it('invalidates on change, dims when disabled and follows the theme', async () => {
    const dispose = installGlassCheckbox()
    await sleep(60)
    const input = document.querySelector<HTMLInputElement>('input[type=checkbox]')!
    const view = views[0]!
    const base = view.invalidate.mock.calls.length
    input.checked = true
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(view.invalidate.mock.calls.length).toBeGreaterThan(base)

    input.disabled = true
    document.body.setAttribute('data-ds-dark-theme', '')
    await sleep(230)
    const box = document.querySelector('[data-dsu-gcb-box]')!
    expect(box.style.opacity).toBe('0.45')
    expect(box.getAttribute('data-theme')).toBe('dark')
    dispose()
  })

  it('leaves conversation transcript checkboxes unskinned', async () => {
    document.body.innerHTML = `
      <div data-chat-flow>
        <div data-chat-anchor-key="k1">
          <ul class="contains-task-list"><li class="task-list-item"><input type="checkbox" disabled /></li></ul>
        </div>
      </div>
      <div class="_settings_row"><input type="checkbox" /></div>`
    const dispose = installGlassCheckbox()
    await sleep(60)
    const chatInput = document.querySelector<HTMLInputElement>('[data-chat-flow] input')!
    expect(chatInput.hasAttribute('data-dsu-gcb-input')).toBe(false)
    expect(chatInput.parentElement?.querySelector('[data-dsu-gcb-box]')).toBeNull()
    expect(document.querySelectorAll('[data-dsu-gcb-box]')).toHaveLength(1)
    expect(document.querySelector('._settings_row input')?.hasAttribute('data-dsu-gcb-input')).toBe(true)
    dispose()
  })

  it('uses the circle cap when the host box is round and skips excluded / invisible inputs', async () => {
    document.body.innerHTML = `
      <span class="_r_control"><input type="checkbox" style="border-top-left-radius: 50%" /></span>
      <div class="cm-search"><input type="checkbox" /></div>
      <span class="_z_control"><input type="checkbox" disabled /></span>`
    const rectSpy = vi.mocked(HTMLElement.prototype.getBoundingClientRect)
    rectSpy.mockImplementation(function (this: HTMLElement) {
      if (this.tagName === 'INPUT') {
        if (this.closest('.cm-search')) return rect(10, 10, 14, 14)
        if (this.hasAttribute('disabled')) return rect(0, 0, 0, 0)
        return rect(50, 50, 16, 16)
      }
      if (this.classList.contains('_r_control')) return rect(50, 50, 16, 16)
      return rect(0, 0, 0, 0)
    })
    const dispose = installGlassCheckbox()
    await sleep(60)
    const boxes = document.querySelectorAll('[data-dsu-gcb-box]')
    expect(boxes).toHaveLength(1)
    expect((boxes[0] as HTMLElement).style.borderRadius).toBe('50%')
    dispose()
  })

  it('restores every native checkbox when the appearance gate closes', async () => {
    const dispose = installGlassCheckbox()
    await sleep(60)
    expect(document.querySelector('[data-dsu-gcb-box]')).not.toBeNull()
    document.documentElement.removeAttribute('data-dsu-active')
    await sleep(230)
    expect(document.querySelector('[data-dsu-gcb-box]')).toBeNull()
    expect(document.querySelector('input')?.hasAttribute('data-dsu-gcb-input')).toBe(false)
    expect(views[0]!.dispose).toHaveBeenCalled()
    dispose()
  })
})
