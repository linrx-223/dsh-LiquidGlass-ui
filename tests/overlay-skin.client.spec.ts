// @vitest-environment jsdom
/**
 * Overlay skin adoption (L1/L2): the generic path that covers third-party
 * dialogs — semantic discovery, wrapper/mask resolution, opaque plate
 * flattening — plus the CSS hooks the material sheet ships for it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  FLAT_ATTR, SKIN_ATTR, SKIN_HOST_ATTR, SKIN_POS_ATTR,
  parseCssColor, shouldFlattenPlate, stopOverlaySkin, sweepOverlaySkin,
} from '../src/client/liquid-glass/overlay-skin.ts'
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
  const root = document.documentElement
  root.setAttribute('data-dsu-lg', '1')
  root.setAttribute('data-dsu-lg-dialog', '1')
}

afterEach(() => {
  stopOverlaySkin()
  disableLiquidGlass()
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-dsu-lg')
  document.documentElement.removeAttribute('data-dsu-lg-dialog')
  vi.restoreAllMocks()
})

describe('parseCssColor', () => {
  it('reads legacy rgb/rgba, the slash form and color(srgb …)', () => {
    expect(parseCssColor('rgb(28, 30, 36)')).toEqual({ r: 28 / 255, g: 30 / 255, b: 36 / 255, a: 1 })
    expect(parseCssColor('rgba(0, 0, 0, 0.62)')).toEqual({ r: 0, g: 0, b: 0, a: 0.62 })
    expect(parseCssColor('rgb(0 0 0 / 0.333)')).toEqual({ r: 0, g: 0, b: 0, a: 0.333 })
    expect(parseCssColor('color(srgb 0.172549 0.172549 0.180392 / 0.23)')).toEqual({
      r: 0.172549, g: 0.172549, b: 0.180392, a: 0.23,
    })
    expect(parseCssColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 })
    expect(parseCssColor('')).toBeNull()
    expect(parseCssColor('linear-gradient(red, blue)')).toBeNull()
  })
})

describe('shouldFlattenPlate — the plate heuristic', () => {
  const dark = { r: 0.172, g: 0.172, b: 0.180, a: 1 }

  it('accepts a large neutral opaque structural fill', () => {
    expect(shouldFlattenPlate({ bg: dark, backgroundImage: 'none', depth: 2, areaRatio: 0.96 })).toBe(true)
    expect(shouldFlattenPlate({ bg: { ...dark, a: 0.9 }, backgroundImage: 'none', depth: 1, areaRatio: 0.4 })).toBe(true)
  })

  it('rejects translucent, coloured, gradient, tiny and deep-small fills', () => {
    expect(shouldFlattenPlate({ bg: { ...dark, a: 0.2 }, backgroundImage: 'none', depth: 2, areaRatio: 0.9 })).toBe(false)
    expect(shouldFlattenPlate({ bg: { r: 0.23, g: 0.27, b: 0.55, a: 1 }, backgroundImage: 'none', depth: 2, areaRatio: 0.9 })).toBe(false)
    expect(shouldFlattenPlate({ bg: dark, backgroundImage: 'linear-gradient(red, blue)', depth: 2, areaRatio: 0.9 })).toBe(false)
    expect(shouldFlattenPlate({ bg: dark, backgroundImage: 'none', depth: 2, areaRatio: 0.02 })).toBe(false)
    expect(shouldFlattenPlate({ bg: dark, backgroundImage: 'none', depth: 7, areaRatio: 0.1 })).toBe(false)
    expect(shouldFlattenPlate({ bg: null, backgroundImage: 'none', depth: 1, areaRatio: 0.9 })).toBe(false)
  })
})

describe('adoption sweep — wrapper/mask resolution and flattening', () => {
  it('adopts the inner card of a full-viewport mask, cancels the mask and flattens inner plates', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    gate()

    const mask = document.createElement('div')
    mask.setAttribute('role', 'dialog')
    mask.setAttribute('aria-modal', 'true')
    mask.style.background = 'rgba(0, 0, 0, 0.62)'
    place(mask, 0, 0, 1280, 800)

    const card = document.createElement('div')
    card.style.background = '#1c1e24'
    card.style.borderRadius = '14px'
    place(card, 420, 300, 440, 200)

    const plate = document.createElement('div')
    plate.style.background = '#2a2d34'
    place(plate, 440, 320, 400, 80)
    plate.textContent = 'plate'

    const button = document.createElement('button')
    button.style.background = '#3a3f4a'
    place(button, 440, 420, 120, 32)

    card.append(plate, button)
    mask.append(card)
    document.body.append(mask)

    sweepOverlaySkin(enabled)

    expect(mask.getAttribute(SKIN_HOST_ATTR)).toBe('1')
    expect(mask.hasAttribute(SKIN_ATTR)).toBe(false)
    expect(card.getAttribute(SKIN_ATTR)).toBe('1')
    expect(card.hasAttribute(SKIN_HOST_ATTR)).toBe(false)
    expect(plate.getAttribute(FLAT_ATTR)).toBe('1')
    expect(button.hasAttribute(FLAT_ATTR)).toBe(false)
  })

  it('adopts a native dialog without a role attribute and keeps opt-outs intact', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    gate()

    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    dialog.style.background = '#1c1e24'
    dialog.style.borderRadius = '14px'
    place(dialog, 300, 200, 400, 240)

    const plate = document.createElement('div')
    plate.style.background = '#2a2d34'
    place(plate, 320, 220, 360, 100)
    plate.textContent = 'opaque plate'

    const kept = document.createElement('div')
    kept.setAttribute('data-dsu-lg-keep-bg', '')
    kept.style.background = '#20242c'
    place(kept, 320, 330, 360, 80)
    const keptChild = document.createElement('div')
    keptChild.style.background = '#242830'
    place(keptChild, 330, 340, 200, 40)
    kept.append(keptChild)

    dialog.append(plate, kept)
    document.body.append(dialog)

    sweepOverlaySkin(enabled)

    expect(dialog.getAttribute(SKIN_ATTR)).toBe('1')
    expect(dialog.hasAttribute(SKIN_HOST_ATTR)).toBe(false)
    expect(plate.getAttribute(FLAT_ATTR)).toBe('1')
    expect(kept.hasAttribute(FLAT_ATTR)).toBe(false)
    expect(keptChild.hasAttribute(FLAT_ATTR)).toBe(false)

    // A second sweep must not strip the mark it just applied: the flattened
    // plate now computes its own fill as transparent, so a naive re-check
    // would flip it opaque again on every other sweep.
    sweepOverlaySkin(enabled)
    expect(plate.getAttribute(FLAT_ATTR)).toBe('1')
  })

  it('skips MenuSurface popovers that carry role=dialog (menu tier owns them)', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    gate()

    const menuSurface = document.createElement('div')
    menuSurface.setAttribute('data-menu-material', 'translucent')
    menuSurface.setAttribute('role', 'dialog')
    menuSurface.style.background = '#1c1e24'
    menuSurface.style.borderRadius = '16px'
    place(menuSurface, 300, 200, 320, 220)
    document.body.append(menuSurface)

    sweepOverlaySkin(enabled)

    expect(menuSurface.hasAttribute(SKIN_ATTR)).toBe(false)
    expect(menuSurface.hasAttribute(SKIN_HOST_ATTR)).toBe(false)
    expect(menuSurface.hasAttribute(FLAT_ATTR)).toBe(false)
  })

  it('cleans every adoption attribute on stop and when the dialog switch is off', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    gate()

    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    dialog.style.background = '#1c1e24'
    dialog.style.borderRadius = '14px'
    place(dialog, 300, 200, 400, 240)
    const plate = document.createElement('div')
    plate.style.background = '#2a2d34'
    place(plate, 320, 220, 360, 100)
    dialog.append(plate)
    document.body.append(dialog)

    sweepOverlaySkin(enabled)
    expect(dialog.getAttribute(SKIN_ATTR)).toBe('1')
    expect(plate.getAttribute(FLAT_ATTR)).toBe('1')

    // Dialog switch off: adoption attributes go, the DOM is the plugin's own again.
    sweepOverlaySkin(null)
    expect(document.querySelector(`[${SKIN_ATTR}],[${SKIN_HOST_ATTR}],[${SKIN_POS_ATTR}],[${FLAT_ATTR}]`)).toBeNull()

    sweepOverlaySkin(enabled)
    expect(dialog.getAttribute(SKIN_ATTR)).toBe('1')
    stopOverlaySkin()
    expect(document.querySelector(`[${SKIN_ATTR}],[${SKIN_HOST_ATTR}],[${SKIN_POS_ATTR}],[${FLAT_ATTR}]`)).toBeNull()
  })
})

describe('material sheet — generic overlay hooks', () => {
  it('ships the skin material, host cancellation, plate flattening and the dialog face tier', () => {
    document.body.setAttribute('data-ds-dark-theme', '')
    applyLiquidGlass({ liquidGlassEnabled: true })
    const css = document.getElementById('dsu-liquid-glass-style')?.textContent ?? ''
    expect(css).toContain("[data-dsu-lg-skin='1']")
    expect(css).toContain("[data-dsu-lg-skin-host='1']")
    expect(css).toContain("[data-dsu-lg-flat='1']{background-color:transparent!important;background-image:none!important}")
    expect(css).toContain('--dsu-lg-blur-mul:2;--dsu-lg-bright-mul:1.05;--dsu-lg-face:.06')
    expect(css).toContain('color-mix(in srgb, white calc(var(--dsu-lg-face, 0) * var(--dsu-lg-face-mul, 1) * 100%), transparent)')
  })
})
