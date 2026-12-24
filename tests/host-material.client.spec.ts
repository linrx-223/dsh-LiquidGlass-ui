// @vitest-environment jsdom
/**
 * Host 0.3 menu-material adoption: surfaces outside MenuSurface that paint the
 * host recipe (--dsw-specific-menu + --dsw-menu-backdrop-filter = blur(40px)
 * saturate(150%)) get marked and share the plugin menu tier.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  HOST_MATERIAL_ATTR, clearHostMaterial, hasHostMenuMaterial,
  isHostMenuMaterialBackdrop, stopHostMaterial, sweepHostMaterial,
} from '../src/client/liquid-glass/host-material.ts'
import { normalizeLiquidGlass } from '../src/client/liquid-glass/fields.ts'
import { applyLiquidGlass, disableLiquidGlass } from '../src/client/liquid-glass/liquid-glass.ts'

const enabled = normalizeLiquidGlass({ liquidGlassEnabled: true })

function place(el: HTMLElement, x: number, y: number, width: number, height: number): void {
  el.getBoundingClientRect = () => ({
    x, y, width, height, left: x, top: y, right: x + width, bottom: y + height,
    toJSON: () => ({}),
  }) as DOMRect
}

function gate(): void {
  document.documentElement.setAttribute('data-dsu-lg', '1')
  document.documentElement.setAttribute('data-dsu-lg-menu', '1')
}

function backdropOfMock(host: HTMLElement, pseudo: string | null): string {
  if (pseudo === '::before') return host.dataset.testBeforeBackdrop ?? ''
  if (pseudo === '::after') return host.dataset.testAfterBackdrop ?? ''
  return host.dataset.testBackdrop ?? ''
}

function installStyleMock(): void {
  vi.spyOn(window, 'getComputedStyle').mockImplementation(((el: Element, pseudo?: string | null) => {
    const host = el as HTMLElement
    return {
      display: host.dataset.testDisplay ?? '',
      visibility: host.dataset.testVisibility ?? '',
      opacity: host.dataset.testOpacity ?? '1',
      getPropertyValue: (name: string) => (name.includes('backdrop-filter') ? backdropOfMock(host, pseudo ?? null) : ''),
    } as unknown as CSSStyleDeclaration
  }) as typeof window.getComputedStyle)
}

function panel(className: string, width = 220, height = 96, x = 20, y = 20): HTMLDivElement {
  const el = document.createElement('div')
  el.className = className
  place(el, x, y, width, height)
  return el
}

afterEach(() => {
  stopHostMaterial()
  disableLiquidGlass()
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-dsu-lg')
  document.documentElement.removeAttribute('data-dsu-lg-menu')
  vi.restoreAllMocks()
})

describe('host menu-material signature', () => {
  it('matches blur(40px) + saturate(150%) in computed and percentage forms', () => {
    expect(isHostMenuMaterialBackdrop('blur(40px) saturate(1.5)')).toBe(true)
    expect(isHostMenuMaterialBackdrop('blur(40px) saturate(150%)')).toBe(true)
    expect(isHostMenuMaterialBackdrop('blur(40px)saturate(1.5)')).toBe(true)
    expect(isHostMenuMaterialBackdrop('blur(12px) saturate(1.5)')).toBe(false)
    expect(isHostMenuMaterialBackdrop('blur(40px) saturate(1.2)')).toBe(false)
    expect(isHostMenuMaterialBackdrop('none')).toBe(false)
    expect(isHostMenuMaterialBackdrop('')).toBe(false)
    expect(isHostMenuMaterialBackdrop(null)).toBe(false)
    expect(isHostMenuMaterialBackdrop(undefined)).toBe(false)
  })

  it('checks the element and its material pseudo layers', () => {
    installStyleMock()
    const el = document.createElement('div')
    document.body.append(el)
    expect(hasHostMenuMaterial(el)).toBe(false)
    el.dataset.testBeforeBackdrop = 'blur(40px) saturate(1.5)'
    expect(hasHostMenuMaterial(el)).toBe(true)
    el.dataset.testBeforeBackdrop = ''
    el.dataset.testBackdrop = 'blur(40px) saturate(150%)'
    expect(hasHostMenuMaterial(el)).toBe(true)
  })
})

describe('host material adoption sweep', () => {
  it('marks self-material and pseudo-material surfaces and keeps the outermost', () => {
    installStyleMock()
    gate()

    const self = panel('abc_panel', 220, 96, 10, 10)
    self.dataset.testBackdrop = 'blur(40px) saturate(1.5)'

    const outer = panel('def_panel', 320, 140, 300, 40)
    outer.dataset.testBackdrop = 'blur(40px) saturate(1.5)'
    const inner = panel('def_bar', 160, 30, 320, 80)
    inner.dataset.testBackdrop = 'blur(40px) saturate(1.5)'
    outer.append(inner)

    const pseudo = panel('ghi_bar', 280, 36, 10, 300)
    pseudo.dataset.testBeforeBackdrop = 'blur(40px) saturate(1.5)'

    const plain = panel('jkl_panel', 200, 80, 500, 300)
    document.body.append(self, outer, pseudo, plain)

    sweepHostMaterial(enabled)

    expect(self.getAttribute(HOST_MATERIAL_ATTR)).toBe('1')
    expect(outer.getAttribute(HOST_MATERIAL_ATTR)).toBe('1')
    expect(pseudo.getAttribute(HOST_MATERIAL_ATTR)).toBe('1')
    expect(inner.hasAttribute(HOST_MATERIAL_ATTR)).toBe(false)
    expect(plain.hasAttribute(HOST_MATERIAL_ATTR)).toBe(false)
  })

  it('skips MenuSurface, dialog, composer, keep-bg, hidden, controls and tiny elements', () => {
    installStyleMock()
    gate()

    const menu = panel('_list', 200, 100)
    menu.setAttribute('data-menu-material', '')
    menu.setAttribute('role', 'menu')
    menu.dataset.testBackdrop = 'blur(40px) saturate(1.5)'
    const menuLayer = document.createElement('div')
    menuLayer.className = '_4xPJAW_material'
    menuLayer.dataset.testBackdrop = 'blur(40px) saturate(1.5)'
    menu.append(menuLayer)

    const dialog = panel('x_panel')
    dialog.setAttribute('role', 'dialog')
    dialog.dataset.testBackdrop = 'blur(40px) saturate(1.5)'

    const composer = document.createElement('div')
    composer.className = '_composerSeat'
    const composerCard = panel('_card', 300, 90)
    composerCard.dataset.testBackdrop = 'blur(40px) saturate(1.5)'
    composer.append(composerCard)
    place(composer, 0, 0, 400, 200)

    const kept = panel('kept_panel')
    kept.setAttribute('data-dsu-lg-keep-bg', '')
    kept.dataset.testBackdrop = 'blur(40px) saturate(1.5)'

    const hidden = panel('hidden_panel')
    hidden.dataset.testDisplay = 'none'
    hidden.dataset.testBackdrop = 'blur(40px) saturate(1.5)'

    const zero = panel('zero_panel', 0, 0)

    const button = document.createElement('button')
    button.className = 'ctl_panel'
    place(button, 10, 10, 120, 40)
    button.dataset.testBackdrop = 'blur(40px) saturate(1.5)'

    document.body.append(menu, dialog, composer, kept, hidden, zero, button)
    sweepHostMaterial(enabled)

    for (const el of [menu, menuLayer, dialog, composerCard, kept, hidden, zero, button]) {
      expect(el.hasAttribute(HOST_MATERIAL_ATTR)).toBe(false)
    }
  })

  it('keeps marks sticky across sweeps, and clears them when the switch turns off', () => {
    installStyleMock()
    gate()
    const bar = panel('sticky_bar')
    bar.dataset.testBeforeBackdrop = 'blur(40px) saturate(1.5)'
    document.body.append(bar)

    sweepHostMaterial(enabled)
    expect(bar.getAttribute(HOST_MATERIAL_ATTR)).toBe('1')

    // The marker CSS replaces the host backdrop; a re-sweep must not strip it.
    bar.dataset.testBeforeBackdrop = ''
    sweepHostMaterial(enabled)
    expect(bar.getAttribute(HOST_MATERIAL_ATTR)).toBe('1')

    sweepHostMaterial(null)
    expect(bar.hasAttribute(HOST_MATERIAL_ATTR)).toBe(false)

    bar.dataset.testBeforeBackdrop = 'blur(40px) saturate(1.5)'
    sweepHostMaterial(enabled)
    expect(bar.getAttribute(HOST_MATERIAL_ATTR)).toBe('1')
    clearHostMaterial()
    expect(bar.hasAttribute(HOST_MATERIAL_ATTR)).toBe(false)
  })
})

describe('material sheet hooks for host 0.3 menus', () => {
  it('targets MenuSurface, hides its inner material layer and styles adopted host surfaces', () => {
    document.documentElement.setAttribute('data-dsu-lg-menu', '1')
    applyLiquidGlass({ liquidGlassEnabled: true })
    const css = document.getElementById('dsu-liquid-glass-style')?.textContent ?? ''
    expect(css).toContain("[data-menu-material]")
    expect(css).toContain("[role=menu]:not([data-menu-material] *)")
    expect(css).toContain("[data-menu-material] > [class*='_material']{display:none!important}")
    expect(css).toContain("[data-dsu-lg-host-material='1']")
    expect(css).toContain("[role=dialog]:not([data-menu-material])")
    expect(css).toContain("[data-dsu-lg-menu='1'] [data-dsu-lg-host-material='1']{--dsu-lg-fill-mul:1.6")
    expect(css).toContain('--dsu-lg-lens-gate:blur(0px)')
    expect(css).toContain("[data-dsu-lg-scrolling='1'][data-dsu-lg-menu='1'] [data-dsu-lg-host-material='1']{backdrop-filter:none!important")
    expect(css).toContain("[data-dsu-lg-host-material='1']::before")
  })

  it('clears host material marks when the menu surface switch is disabled', () => {
    const marker = panel('switch_panel')
    marker.setAttribute(HOST_MATERIAL_ATTR, '1')
    document.body.append(marker)
    document.documentElement.setAttribute('data-dsu-lg-menu', '1')
    applyLiquidGlass({ liquidGlassEnabled: true, liquidGlassSurfaceMenu: false })
    expect(marker.hasAttribute(HOST_MATERIAL_ATTR)).toBe(false)
  })
})
