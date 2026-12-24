// @vitest-environment jsdom
/**
 * Settings orb showcase: one large preview pill above the nine clickable
 * states; clicking a state updates the pill, decorative mini orbs stay
 * hidden from assistive tech and labels follow the page language.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import { OrbShowcase } from '../src/client/motion/OrbShowcase.tsx'
import { ORB_LABELS } from '../src/client/controls/glass/orb-phases.ts'
import { THINKING_ORB_STATES } from '../src/client/controls/glass/thinking-orbs.ts'

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function fakeContext(this: HTMLCanvasElement) {
  return {
    canvas: this,
    fillStyle: '' as string | CanvasGradient | CanvasPattern,
    strokeStyle: '' as string | CanvasGradient | CanvasPattern,
    lineWidth: 1,
    globalAlpha: 1,
    setTransform() {},
    clearRect() {},
    beginPath() {},
    arc() {},
    fill() {},
    stroke() {},
    moveTo() {},
    lineTo() {},
  }
}

let root: Root | null = null
let container: HTMLDivElement | null = null

function mount(groupLabel = '思考光球'): HTMLDivElement {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => { root!.render(<OrbShowcase groupLabel={groupLabel} />) })
  return container
}

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = fakeContext as unknown as HTMLCanvasElement['getContext']
  window.matchMedia = (() => ({
    matches: false,
    media: '',
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
  document.documentElement.lang = 'zh-CN'
})

afterEach(() => {
  act(() => { root?.unmount() })
  root = null
  container?.remove()
  container = null
  document.body.innerHTML = ''
})

describe('OrbShowcase (settings → 动效)', () => {
  it('renders all nine states and updates the large pill on click', () => {
    const view = mount()
    const group = view.querySelector('[role="group"]')
    expect(group?.getAttribute('aria-label')).toBe('思考光球')

    const buttons = [...view.querySelectorAll<HTMLButtonElement>('[role="group"] button')]
    expect(buttons).toHaveLength(9)
    expect(buttons.map(button => button.textContent)).toEqual(
      THINKING_ORB_STATES.map(state => ORB_LABELS.zh[state]),
    )

    const status = view.querySelector('[role="status"]')
    expect(status?.textContent).toBe('正在思考…')
    const pressed = buttons.filter(button => button.getAttribute('aria-pressed') === 'true')
    expect(pressed).toHaveLength(1)
    expect(pressed[0]?.textContent).toBe('正在思考')

    const searching = buttons.find(button => button.textContent === '检索资料')!
    act(() => { searching.click() })
    expect(view.querySelector('[role="status"]')?.textContent).toBe('检索资料…')
    expect(searching.getAttribute('aria-pressed')).toBe('true')
    expect(pressed[0]?.getAttribute('aria-pressed')).toBe('false')
  })

  it('keeps the nine mini orbs decorative beside their text labels', () => {
    const view = mount()
    const buttons = [...view.querySelectorAll<HTMLButtonElement>('[role="group"] button')]
    for (const button of buttons) {
      const orb = button.firstElementChild
      expect(orb?.getAttribute('aria-hidden')).toBe('true')
      expect(orb?.getAttribute('role')).toBeNull()
      expect(button.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
    }
    // Only the large preview pill is a live status region.
    expect(view.querySelectorAll('[role="status"]')).toHaveLength(1)
  })

  it('localizes the state labels from the page language', () => {
    document.documentElement.lang = 'en-US'
    const view = mount('Thinking orb')
    const buttons = [...view.querySelectorAll<HTMLButtonElement>('[role="group"] button')]
    expect(buttons.map(button => button.textContent)).toEqual(
      THINKING_ORB_STATES.map(state => ORB_LABELS.en[state]),
    )
    expect(view.querySelector('[role="status"]')?.textContent).toBe('Thinking…')
  })
})
