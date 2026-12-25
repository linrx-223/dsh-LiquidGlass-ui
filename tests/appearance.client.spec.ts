// @vitest-environment jsdom
/**
 * Appearance page behavior: three cards, collapsed advanced material knobs,
 * immediate/debounced writes, motion presets, reset flow, read-only locks and
 * the debounced-write hook (flush on unmount, rollback on rejection).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import { createElement, type ReactElement } from 'react'

vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  IconChevronDownOutlineRegular: () => null,
  Menu: () => null,
}))

import { AppearanceSection } from '../src/client/appearance/AppearanceSection.tsx'
import { useDebouncedWrites, type DebouncedWrites } from '../src/client/appearance/useDebouncedWrites.ts'
import { zh, type AppearanceKey } from '../src/client/appearance/appearance-locales.ts'
import { LIQUID_GLASS_DEFAULTS } from '../src/client/liquid-glass/fields.ts'
import { MOTION_PRESETS } from '../src/shared.ts'

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const t = (key: string): string => zh[key as AppearanceKey] ?? key

const BASE_SECTION = {
  accent: '#4176e6',
  fontFamily: '',
  codeFontFamily: '',
  fontScale: 1,
  ...LIQUID_GLASS_DEFAULTS,
  motionEnabled: true,
  motionStyle: 'fade-up',
  sidebarMotionEnabled: true,
  sidebarMotionStyle: 'slide-left',
  selectionMotionEnabled: true,
  newChatMotionEnabled: true,
  newChatMotionStyle: 'reveal',
  settingsMotionEnabled: true,
}

let root: Root | null = null
let container: HTMLDivElement | null = null

function mount(element: ReactElement): HTMLDivElement {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => { root!.render(element) })
  return container
}

afterEach(() => {
  if (root !== null) act(() => { root!.unmount() })
  root = null
  container?.remove()
  container = null
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

interface RenderOptions {
  value?: Record<string, unknown>
  writable?: boolean
  motionAvailable?: boolean
  setField?: (field: string, value: unknown) => Promise<unknown> | void
}

function renderSection(options: RenderOptions = {}) {
  const actions = {
    setField: options.setField ?? vi.fn(() => Promise.resolve(true)),
    setFields: vi.fn(() => Promise.resolve(true)),
    unsetFields: vi.fn(() => Promise.resolve(true)),
    previewField: vi.fn(),
    setLiquid: vi.fn(() => Promise.resolve(true)),
    previewLiquid: vi.fn(),
  }
  const snapshot = {
    status: 'ready',
    writable: options.writable ?? true,
    value: { ...BASE_SECTION, ...(options.value ?? {}) },
  }
  const view = mount(createElement(AppearanceSection, {
    t: t as never,
    useSettings: ((sel: (value: unknown) => unknown) => sel(snapshot)) as never,
    motionAvailable: options.motionAvailable ?? true,
    ...actions,
  } as never))
  return { view, actions }
}

describe('AppearanceSection — three cards', () => {
  it('renders 液态玻璃, 配色与字体 and 动效 only', () => {
    const { view } = renderSection()
    const headings = [...view.querySelectorAll('h3')].map(node => node.textContent)
    expect(headings).toEqual(['液态玻璃', '配色与字体', '动效'])
    const text = view.textContent ?? ''
    expect(text).toContain('透明度')
    expect(text).toContain('玻璃材质')
    expect(text).toContain('强调色')
    expect(text).toContain('字体搭配')
    expect(text).toContain('界面动效')
    expect(text).not.toContain('轻玻璃')
    expect(text).not.toContain('模糊')
    for (const removed of ['毛玻璃', 'Mica', '清透', '厚重', '一键预设', '壁纸', '实时预览', '取消预览', '参考库']) {
      expect(text, removed).not.toContain(removed)
    }
    const buttonLabels = [...view.querySelectorAll('button')].map(node => node.textContent ?? '')
    expect(buttonLabels).not.toContain('保存')
    expect(buttonLabels).not.toContain('预览')
  })

  it('hides the motion card when the motion feature is not mounted', () => {
    const { view } = renderSection({ motionAvailable: false })
    const headings = [...view.querySelectorAll('h3')].map(node => node.textContent)
    expect(headings).toEqual(['液态玻璃', '配色与字体'])
  })

  it('collapses 高级调节 by default and reveals three sliders + five surface pills', () => {
    const { view } = renderSection({ value: { liquidGlassEnabled: true } })
    // Only 透明度 (the former 模糊 control) and 字号缩放 are rendered before opening 高级调节.
    expect(view.querySelectorAll('[role="slider"]')).toHaveLength(2)
    expect([...view.querySelectorAll('[role="slider"]')].map(node => node.getAttribute('aria-label'))).toEqual(['透明度', '字号缩放'])
    const toggle = view.querySelector('button[aria-expanded]') as HTMLButtonElement
    expect(toggle).not.toBeNull()
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(toggle.disabled).toBe(false)

    act(() => { toggle.click() })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(view.querySelectorAll('[role="slider"]')).toHaveLength(5)
    expect([...view.querySelectorAll('[role="slider"]')].map(node => node.getAttribute('aria-label'))).toEqual(['透明度', '折射', '圆角', '投影', '字号缩放'])

    const group = view.querySelector('[role="group"]')!
    const pills = [...group.querySelectorAll('button')]
    expect(pills.map(pill => pill.textContent)).toEqual(['弹窗', '菜单', '输入框', '侧边栏', '顶栏'])
    expect(pills.map(pill => pill.getAttribute('aria-pressed'))).toEqual(['true', 'true', 'true', 'false', 'false'])
  })

  it('writes surface pills and the master switch through setLiquid', () => {
    const { view, actions } = renderSection({ value: { liquidGlassEnabled: true } })
    const toggle = view.querySelector('button[aria-expanded]') as HTMLButtonElement
    act(() => { toggle.click() })
    const sidebarPill = [...view.querySelectorAll('[role="group"] button')].find(node => node.textContent === '侧边栏') as HTMLButtonElement
    act(() => { sidebarPill.click() })
    expect(actions.setLiquid).toHaveBeenCalledWith('liquidGlassSurfaceSidebar', true)

    const switchButton = view.querySelector('[role="switch"][aria-label="启用液态玻璃"]') as HTMLButtonElement
    act(() => { switchButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })
    expect(actions.setLiquid).toHaveBeenCalledWith('liquidGlassEnabled', false)
  })

  it('renders the 玻璃材质 switch (磨砂 / 液态 / 混合) and writes liquidGlassMaterial at once', () => {
    const { view, actions } = renderSection({ value: { liquidGlassEnabled: true } })
    const list = view.querySelector('[role="tablist"][aria-label="玻璃材质"]')
    expect(list).not.toBeNull()
    const tabs = [...list!.querySelectorAll('[role="tab"]')] as HTMLButtonElement[]
    expect(tabs.map(tab => tab.textContent)).toEqual(['磨砂', '液态', '混合'])
    expect(tabs.map(tab => tab.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false'])
    act(() => { tabs[0].click() })
    expect(actions.setLiquid).toHaveBeenCalledWith('liquidGlassMaterial', 'frosted')
  })

  it('disables the 玻璃材质 switch while liquid glass is off', () => {
    const { view } = renderSection()
    const list = view.querySelector('[role="tablist"][aria-label="玻璃材质"]')!
    const tabs = [...list.querySelectorAll('[role="tab"]')] as HTMLButtonElement[]
    expect(tabs).toHaveLength(3)
    expect(tabs.every(tab => tab.disabled)).toBe(true)
  })

  it('disables the advanced toggle while liquid glass is off', () => {
    const { view } = renderSection()
    const toggle = view.querySelector('button[aria-expanded]') as HTMLButtonElement
    expect(toggle.disabled).toBe(true)
  })
})

describe('AppearanceSection — accent, fonts, motion and reset', () => {
  it('persists an accent swatch click immediately', () => {
    const { view, actions } = renderSection()
    const swatch = view.querySelector('button[aria-label="黛青"]') as HTMLButtonElement
    expect(swatch).not.toBeNull()
    act(() => { swatch.click() })
    expect(actions.setField).toHaveBeenCalledWith('accent', '#1e8f7e')
  })

  it('marks the active accent swatch with aria-pressed', () => {
    const { view } = renderSection({ value: { accent: '#8268c4' } })
    const active = view.querySelector('button[aria-label="墨紫"]')!
    expect(active.getAttribute('aria-pressed')).toBe('true')
    expect(view.querySelector('button[aria-label="黛青"]')!.getAttribute('aria-pressed')).toBe('false')
  })

  it('applies the soft motion preset bundle through one setFields call', () => {
    const { view, actions } = renderSection()
    const soft = [...view.querySelectorAll('[role="tab"]')].find(node => node.textContent === '轻柔') as HTMLButtonElement
    expect(soft).not.toBeNull()
    act(() => { soft.click() })
    const bundle = actions.setFields.mock.calls[0]?.[0] as [string, unknown][]
    const map = Object.fromEntries(bundle)
    const expected = MOTION_PRESETS.find(preset => preset.id === 'soft')!.config
    expect(map.motionEnabled).toBe(true)
    expect(map.motionStyle).toBe(expected.motionStyle)
    expect(map.sidebarMotionStyle).toBe(expected.sidebarMotionStyle)
    expect(map.selectionMotionEnabled).toBe(expected.selectionMotionEnabled)
    expect(map.newChatMotionStyle).toBe(expected.newChatMotionStyle)
    expect(map.settingsMotionEnabled).toBe(expected.settingsMotionEnabled)
  })

  it('toggles the master motion switch through setField', () => {
    const { view, actions } = renderSection()
    const motionSwitch = view.querySelector('[role="switch"][aria-label="界面动效"]') as HTMLButtonElement
    expect(motionSwitch).not.toBeNull()
    act(() => { motionSwitch.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })
    expect(actions.setField).toHaveBeenCalledWith('motionEnabled', false)
  })

  it('resets after a second confirming click', () => {
    const { view, actions } = renderSection()
    const reset = [...view.querySelectorAll('button')].find(node => node.textContent === '恢复默认外观') as HTMLButtonElement
    expect(reset).not.toBeNull()
    act(() => { reset.click() })
    expect(actions.unsetFields).not.toHaveBeenCalled()
    expect(reset.textContent).toBe('再次点击确认恢复')
    act(() => { reset.click() })
    expect(actions.unsetFields).toHaveBeenCalledTimes(1)
    const fields = actions.unsetFields.mock.calls[0]?.[0] as string[]
    for (const field of ['accent', 'fontFamily', 'codeFontFamily', 'fontScale', 'liquidGlassEnabled', 'liquidGlassBase', 'liquidGlassSurfaceDialog']) {
      expect(fields, field).toContain(field)
    }
    expect(fields).not.toContain('motionEnabled')
  })

  it('locks controls when the settings document is read-only', () => {
    const { view } = renderSection({ writable: false })
    expect((view.querySelector('[role="switch"][aria-label="启用液态玻璃"]') as HTMLButtonElement).disabled).toBe(true)
    expect((view.querySelector('button[aria-label="黛青"]') as HTMLButtonElement).disabled).toBe(true)
    expect((view.querySelector('button[aria-expanded]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('shows the write-failure alert when a write is rejected', async () => {
    const { view } = renderSection({ setField: () => Promise.resolve(false) })
    const swatch = view.querySelector('button[aria-label="黛青"]') as HTMLButtonElement
    await act(async () => {
      swatch.click()
      await Promise.resolve()
    })
    expect(view.querySelector('[role="alert"]')?.textContent).toBe(zh.writeFailed)
  })
})

describe('useDebouncedWrites', () => {
  function mountHook(initial: Record<string, unknown>, options: {
    persist: (field: string, value: unknown) => Promise<unknown> | void
    preview?: (field: string, value: unknown) => void
    onResult?: (ok: boolean) => void
  }) {
    const latest: { api?: DebouncedWrites } = {}
    function Harness({ values }: { values: Record<string, unknown> }) {
      latest.api = useDebouncedWrites({ values, ...options })
      return null
    }
    mount(createElement(Harness, { values: initial }))
    return latest
  }

  it('previews immediately and persists after 240ms', async () => {
    vi.useFakeTimers()
    const persist = vi.fn(() => Promise.resolve(true))
    const preview = vi.fn()
    const onResult = vi.fn()
    const latest = mountHook({ base: 0 }, { persist, preview, onResult })
    act(() => { latest.api!.push('base', 40) })
    expect(preview).toHaveBeenCalledWith('base', 40)
    expect(latest.api!.valueOf('base', 0)).toBe(40)
    expect(persist).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(240)
      await Promise.resolve()
    })
    expect(persist).toHaveBeenCalledWith('base', 40)
    expect(onResult).toHaveBeenCalledWith(true)
  })

  it('flushes a pending write on unmount', () => {
    vi.useFakeTimers()
    const persist = vi.fn(() => Promise.resolve(true))
    const latest = mountHook({ base: 0 }, { persist })
    act(() => { latest.api!.push('base', 55) })
    expect(persist).not.toHaveBeenCalled()
    act(() => { root!.unmount() })
    root = null
    expect(persist).toHaveBeenCalledWith('base', 55)
  })

  it('reverts the draft when the Host rejects the write', async () => {
    const persist = vi.fn(() => Promise.resolve(false))
    const onResult = vi.fn()
    const latest = mountHook({ base: 0 }, { persist, onResult })
    await act(async () => {
      latest.api!.push('base', 80, true)
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(persist).toHaveBeenCalledWith('base', 80)
    expect(onResult).toHaveBeenCalledWith(false)
    expect(latest.api!.valueOf('base', 0)).toBe(0)
  })
})
