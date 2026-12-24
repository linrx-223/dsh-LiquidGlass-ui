// @vitest-environment jsdom
/**
 * Thinking orb: phase vocabulary + DOM phase detection + the live enhancer
 * that swaps the host's whale-tail running status for the particle orb.
 * Canvas painting itself is verified visually in the running DSH window.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ORB_LABELS, detectOrbState, orbLabel, orbLanguage, orbStateFromActivity,
} from '../src/client/controls/glass/orb-phases.ts'
import { THINKING_ORB_STATES } from '../src/client/controls/glass/thinking-orbs.ts'
import { installThinkingOrb } from '../src/client/thinking-orb/install.ts'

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
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-dsu-orb')
  vi.useRealTimers()
})

describe('orb phase vocabulary', () => {
  it('covers all nine reference states in zh and en', () => {
    expect(THINKING_ORB_STATES).toHaveLength(9)
    for (const state of THINKING_ORB_STATES) {
      expect(ORB_LABELS.zh[state]).toBeTruthy()
      expect(ORB_LABELS.en[state]).toBeTruthy()
    }
    expect(orbLabel('thinking')).toBe('正在思考…')
  })

  it('maps host process activities onto orb phases', () => {
    expect(orbStateFromActivity('thinking')).toBe('thinking')
    expect(orbStateFromActivity('plan')).toBe('planning')
    expect(orbStateFromActivity('webSearch')).toBe('searching')
    expect(orbStateFromActivity('read')).toBe('searching')
    expect(orbStateFromActivity('edit')).toBe('working')
    expect(orbStateFromActivity('commands')).toBe('working')
    expect(orbStateFromActivity('tools')).toBe('connecting')
    expect(orbStateFromActivity('questions')).toBe('listening')
    expect(orbStateFromActivity('unknown-kind')).toBeNull()
    expect(orbStateFromActivity(null)).toBeNull()
  })

  it('picks the language from the document', () => {
    document.documentElement.lang = 'zh-CN'
    expect(orbLanguage()).toBe('zh')
    document.documentElement.lang = 'en-US'
    expect(orbLanguage()).toBe('en')
  })
})

describe('detectOrbState (host DOM markers)', () => {
  it('returns null while no visible running row is mounted', () => {
    document.body.innerHTML = '<div data-chat-running data-holding></div>'
    expect(detectOrbState(document)).toBeNull()
    document.body.innerHTML = '<div data-chat-running></div>'
    expect(detectOrbState(document)).toBe('thinking')
  })

  it('prefers a live process-group activity (header keeps its shimmer while open)', () => {
    document.body.innerHTML = `
      <div data-chat-flow>
        <div data-process-activity="edit"><span>已编辑文件</span></div>
        <div data-process-activity="webSearch"><span data-shimmer=""><span>搜索资料</span></span></div>
      </div>
      <div data-chat-running></div>`
    expect(detectOrbState(document)).toBe('searching')
  })

  it('uses the streaming assistant step: running reasoning → solving, text → writing', () => {
    document.body.innerHTML = `
      <div data-chat-flow>
        <div data-chat-flow-kind="assistant-step">
          <div data-streaming="">
            <div data-variant="think" data-state="running"></div>
          </div>
        </div>
      </div>
      <div data-chat-running></div>`
    expect(detectOrbState(document)).toBe('solving')

    document.body.innerHTML = `
      <div data-chat-flow>
        <div data-chat-flow-kind="assistant-step">
          <div data-streaming="">
            <div data-variant="think" data-state="ok"></div>
            <p>正在撰写</p>
          </div>
        </div>
      </div>
      <div data-chat-running></div>`
    expect(detectOrbState(document)).toBe('writing')
  })

  it('falls back to working on a stray shimmer inside the transcript, else thinking', () => {
    document.body.innerHTML = `
      <div data-chat-flow><div data-shimmer=""><span>运行工具</span></div></div>
      <div data-chat-running></div>`
    expect(detectOrbState(document)).toBe('working')
    document.body.innerHTML = '<div data-chat-flow></div><div data-chat-running></div>'
    expect(detectOrbState(document)).toBe('thinking')
  })
})

describe('installThinkingOrb (live enhancer)', () => {
  it('hides the stock content, injects the orb capsule and follows phase changes', () => {
    vi.useFakeTimers()
    document.body.innerHTML = `
      <div data-chat-flow>
        <div data-chat-flow-kind="assistant-step"><div data-streaming=""><p>撰写中</p></div></div>
      </div>
      <div class="running" data-chat-running>
        <span class="_abc_runningDivider" aria-hidden="true"></span>
        <span class="_abc_runningContent"><span data-shimmer=""><span>深度求索中…</span></span></span>
      </div>`
    const dispose = installThinkingOrb({ getEnabled: () => true })
    vi.advanceTimersByTime(200)

    expect(document.documentElement.getAttribute('data-dsu-orb')).toBe('1')
    const slot = document.querySelector('[data-dsu-orb-slot]')
    expect(slot).not.toBeNull()
    expect(slot?.parentElement?.hasAttribute('data-chat-running')).toBe(true)
    expect(slot?.querySelector('canvas')).not.toBeNull()
    expect(slot?.textContent).toBe('撰写回复…')

    // Phase change → next poll updates the label and state.
    document.body.innerHTML = `
      <div data-chat-flow>
        <div data-process-activity="webSearch"><span data-shimmer=""></span></div>
      </div>
      <div class="running" data-chat-running>
        <span class="_abc_runningContent"><span data-shimmer=""><span>深度求索中…</span></span></span>
      </div>`
    vi.advanceTimersByTime(200)
    expect(document.querySelector('[data-dsu-orb-slot]')?.textContent).toBe('检索资料…')

    dispose()
    expect(document.querySelector('[data-dsu-orb-slot]')).toBeNull()
    expect(document.documentElement.getAttribute('data-dsu-orb')).toBeNull()
  })

  it('does nothing while disabled and cleans up when the running row holds', () => {
    vi.useFakeTimers()
    let enabled = false
    document.body.innerHTML = '<div data-chat-running></div>'
    const dispose = installThinkingOrb({ getEnabled: () => enabled })
    vi.advanceTimersByTime(200)
    expect(document.querySelector('[data-dsu-orb-slot]')).toBeNull()
    expect(document.documentElement.getAttribute('data-dsu-orb')).toBeNull()

    enabled = true
    vi.advanceTimersByTime(200)
    expect(document.querySelector('[data-dsu-orb-slot]')).not.toBeNull()

    document.querySelector('[data-chat-running]')?.setAttribute('data-holding', '')
    vi.advanceTimersByTime(200)
    expect(document.querySelector('[data-dsu-orb-slot]')).toBeNull()
    dispose()
  })

  it('re-attaches the orb when React replaces the running row children', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div data-chat-running></div>'
    const dispose = installThinkingOrb({ getEnabled: () => true })
    vi.advanceTimersByTime(200)
    const row = document.querySelector('[data-chat-running]')!
    expect(row.querySelector('[data-dsu-orb-slot]')).not.toBeNull()

    // Simulate a full child re-render: the injected slot is dropped.
    row.innerHTML = '<span class="_abc_runningContent"><span data-shimmer=""></span></span>'
    vi.advanceTimersByTime(200)
    expect(row.querySelector('[data-dsu-orb-slot]')).not.toBeNull()
    dispose()
  })
})
