// @vitest-environment jsdom
/**
 * Reference alignment of the liquid-glass material, checked against the
 * library it is ported from (Kyant0/AndroidLiquidGlass, branch `kmp`):
 *  - the rim is Highlight's |dot(normal, 45°)| profile, not a flat ring;
 *  - the default shadow is Shadow(24dp, offsetY 4dp, black 10.2%);
 *  - the lens map is a single SDF displacement map with a 1:2 band and the
 *    dome depth effect always on.
 * The map tests run the real rasteriser against a stubbed canvas (jsdom has
 * no 2D context) and read back the ImageData it writes.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyLiquidGlass, clearLensMapCache, disableLiquidGlass } from '../src/client/liquid-glass/liquid-glass.ts'

const enabled = { liquidGlassEnabled: true } as const
/** A 200×100 dialog with 16px corners: small enough to reason about per pixel. */
const WIDTH = 200
const HEIGHT = 100

function styleText(): string {
  return document.getElementById('dsu-liquid-glass-style')?.textContent ?? ''
}

/** jsdom has no canvas: record the ImageData the rasteriser writes, in order. */
function stubCanvas(): ImageData[] {
  const maps: ImageData[] = []
  const slot = { context: undefined as unknown }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    if (slot.context === undefined) {
      slot.context = {
        createImageData(width: number, height: number) {
          const image = { data: new Uint8ClampedArray(width * height * 4), width, height } as ImageData
          maps.push(image)
          return image
        },
        putImageData() {},
      }
    }
    return slot.context as CanvasRenderingContext2D
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,bWFw')
  return maps
}

function mountDialog(): HTMLElement {
  const dialog = document.createElement('div')
  dialog.setAttribute('role', 'dialog')
  dialog.style.borderRadius = '16px'
  dialog.getBoundingClientRect = () => ({
    width: WIDTH, height: HEIGHT, top: 0, left: 0, right: WIDTH, bottom: HEIGHT, x: 0, y: 0, toJSON: () => ({}),
  }) as DOMRect
  document.body.appendChild(dialog)
  return dialog
}

function lensFilter(): string {
  return document.getElementById('dsu-liquid-glass-svg')?.querySelector('filter')?.innerHTML ?? ''
}

/** One channel of one pixel, as its signed distance from the neutral 128. */
function offset(map: ImageData, x: number, y: number, channel: number): number {
  return map.data[(y * WIDTH + x) * 4 + channel]! - 128
}

afterEach(() => {
  disableLiquidGlass()
  clearLensMapCache()
  // Every dialog left behind would be rasterised again by the next test.
  for (const dialog of document.querySelectorAll('[role=dialog]')) dialog.remove()
  vi.restoreAllMocks()
})

describe('rim — Highlight(width 0.5dp, White α0.5, BlendMode.Plus, angle 45°)', () => {
  it('draws |dot(normal, 45°)|: flat edges, lit top-left/bottom-right, dark top-right/bottom-left', () => {
    applyLiquidGlass(enabled)
    const rule = styleText().slice(styleText().indexOf('::before{'))
    const between = (from: string, to: string): string => rule.slice(rule.indexOf(from) + from.length, rule.indexOf(to))
    const lit = between('conic-gradient(from 270deg at 100% 100%,', ') 0 0/')
    const dark = between('conic-gradient(from 0deg at 0 100%,', ') 100% 0/')
    const edge = 'color-mix(in srgb, black, var(--dsu-lg-rim-color) 70.7%) 0.0deg'
    expect(lit.startsWith(edge)).toBe(true)
    expect(dark.startsWith(edge)).toBe(true)
    expect(lit).toContain('var(--dsu-lg-rim-color) 100.0%) 45.0deg')
    expect(dark).toContain('var(--dsu-lg-rim-color) 0.0%) 45.0deg')
    expect(rule).toContain('conic-gradient(from 90deg at 0 0,')
    expect(rule).toContain('conic-gradient(from 180deg at 100% 0,')
    expect(rule).toContain('color-mix(in srgb, var(--dsu-lg-rim-color) 70.7%, transparent)')
    expect(rule).toContain('opacity:calc(var(--dsu-lg-rim-a) * var(--dsu-lg-rim-boost, 1) * .8333)')
    expect(rule).toContain('background-origin:border-box')
  })

  it('sizes the corner boxes with the same radius as their surface', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    const surfaces: readonly [string, string][] = [
      ["[data-dsu-lg-dialog='1'] [role=dialog]:not([data-menu-material])", '1'],
      ["[data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']", '1.17'],
    ]
    for (const [selector, factor] of surfaces) {
      expect(css).toContain(`html[data-dsu-lg='1']${selector}{--dsu-lg-r:calc(var(--dsu-lg-radius, 24px) * ${factor})}`)
      expect(css).toContain(`html[data-dsu-lg='1']${selector}{border-radius:calc(var(--dsu-lg-radius, 24px) * ${factor})!important}`)
    }
    const menuSelector = "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-menu-material],"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [role=menu]:not([data-menu-material] *),"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-dsu-lg-host-material='1']"
    expect(css).toContain(`${menuSelector}{--dsu-lg-r:calc(var(--dsu-lg-radius, 24px) * .67)}`)
    expect(css).toContain(`${menuSelector}{border-radius:calc(var(--dsu-lg-radius, 24px) * .67)!important}`)
    expect(css.split('var(--dsu-lg-r, 24px) var(--dsu-lg-r, 24px) no-repeat').length - 1).toBe(4)
  })
})

describe('lens — the shader of lens(refractionHeight, refractionAmount)', () => {
  it('folds at the border (circleMap) and leaves the body of the surface neutral', () => {
    const maps = stubCanvas()
    mountDialog()
    // Default amount 24 → band 12 (1:2 ratio), single displacement map.
    applyLiquidGlass(enabled)
    const [plain] = maps as [ImageData]
    const border = -offset(plain, 100, 0, 1)
    expect(border).toBeGreaterThan(40)
    expect(-offset(plain, 100, 6, 1)).toBeLessThan(border / 4)
    // Deeper than the band: neutral, in every channel.
    expect(offset(plain, 100, 50, 0)).toBe(0)
    expect(offset(plain, 100, 50, 1)).toBe(0)
    // Negative scale = sampling inward; one map, one pass, no derivation.
    const filter = lensFilter()
    expect(filter.match(/<feImage/g)).toHaveLength(1)
    expect(filter.match(/<feDisplacementMap/g)).toHaveLength(1)
    expect(filter).toContain('scale="-48.00"')
    expect(filter).not.toContain('feComposite')
    expect(filter).not.toContain('feBlend')
  })

  it('derives the refraction band from the strength at the reference 1:2 ratio', () => {
    const maps = stubCanvas()
    mountDialog()
    applyLiquidGlass({ ...enabled, liquidGlassRefractionAmount: 8 })
    const [plain] = maps as [ImageData]
    // amount 8 → band 4: 6px inside the border is already outside the band.
    expect(offset(plain, 100, 6, 0)).toBe(0)
    expect(offset(plain, 100, 6, 1)).toBe(0)
    expect(offset(plain, 100, 0, 1)).toBeLessThan(-20)
    expect(lensFilter()).toContain('scale="-16.00"')
  })

  it('keeps the dome depth effect: refraction points toward the centre on the axes and in corners', () => {
    const maps = stubCanvas()
    mountDialog()
    applyLiquidGlass(enabled)
    const [plain] = maps as [ImageData]
    // Top edge: vertical displacement dominates (ny ≈ -1 after the dome).
    expect(offset(plain, 100, 0, 0)).toBe(0)
    expect(offset(plain, 100, 0, 1)).toBeLessThan(-60)
    // Left edge: horizontal displacement dominates and points inward (-x).
    expect(offset(plain, 0, 49, 0)).toBeLessThan(-60)
    // Top-left corner: both axes point inward (negative x / negative y).
    expect(offset(plain, 5, 5, 0)).toBeLessThan(-10)
    expect(offset(plain, 5, 5, 1)).toBeLessThan(-10)
  })

  it('skips the lens when refraction is 0', () => {
    const maps = stubCanvas()
    mountDialog()
    applyLiquidGlass({ ...enabled, liquidGlassRefractionAmount: 0 })
    expect(maps).toHaveLength(0)
    expect(lensFilter()).toBe('')
  })
})
