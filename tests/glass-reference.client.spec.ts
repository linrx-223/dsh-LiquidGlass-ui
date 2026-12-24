// @vitest-environment jsdom
/**
 * Reference alignment of the liquid-glass material, checked against the
 * library it is ported from (Kyant0/AndroidLiquidGlass, branch `kmp`):
 *  - the rim is Highlight's |dot(normal, 45°)| profile, not a flat ring;
 *  - the default shadow is Shadow(24dp, offsetY 4dp, black 10.2%);
 *  - dispersion is modulated by (x·y)/(hx·hy), so it lives in the corners.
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
    // Each corner box is one conic gradient about its arc centre.
    const lit = between('conic-gradient(from 270deg at 100% 100%,', ') 0 0/')
    const dark = between('conic-gradient(from 0deg at 0 100%,', ') 100% 0/')
    // Both arcs leave the straight edge at sin 45° of the rim colour…
    const edge = 'color-mix(in srgb, black, var(--dsu-lg-rim-color) 70.7%) 0.0deg'
    expect(lit.startsWith(edge)).toBe(true)
    expect(dark.startsWith(edge)).toBe(true)
    // …then the lit corner rises to the full colour and the dark one falls to 0,
    // each in the middle of its arc (45° along).
    expect(lit).toContain('var(--dsu-lg-rim-color) 100.0%) 45.0deg')
    expect(dark).toContain('var(--dsu-lg-rim-color) 0.0%) 45.0deg')
    expect(rule).toContain('conic-gradient(from 90deg at 0 0,')
    expect(rule).toContain('conic-gradient(from 180deg at 100% 0,')
    // The straight edges are the flat base colour at sin 45°, and the layer's
    // opacity is the library's α0.5 at the slider's default (60 → 0.5).
    expect(rule).toContain('color-mix(in srgb, var(--dsu-lg-rim-color) 70.7%, transparent)')
    expect(rule).toContain('opacity:calc(var(--dsu-lg-rim-a) * var(--dsu-lg-rim-boost, 1) * .8333)')
    // The corner boxes are laid out from the border box, not the 1px padding
    // box the ring mask uses, so each arc centre is the real one.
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
      // The radius rule itself is untouched: same factor, still !important.
      expect(css).toContain(`html[data-dsu-lg='1']${selector}{border-radius:calc(var(--dsu-lg-radius, 24px) * ${factor})!important}`)
    }
    const menuSelector = "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-menu-material],"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [role=menu]:not([data-menu-material] *),"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-dsu-lg-host-material='1']"
    expect(css).toContain(`${menuSelector}{--dsu-lg-r:calc(var(--dsu-lg-radius, 24px) * .67)}`)
    expect(css).toContain(`${menuSelector}{border-radius:calc(var(--dsu-lg-radius, 24px) * .67)!important}`)
    // One corner box per layer, each stretched to the surface's own radius.
    expect(css.split('var(--dsu-lg-r, 24px) var(--dsu-lg-r, 24px) no-repeat').length - 1).toBe(4)
  })
})

describe('lens — the shader of lens(refractionHeight, refractionAmount)', () => {
  it('folds at the border (circleMap) and leaves the body of the surface neutral', () => {
    const maps = stubCanvas()
    mountDialog()
    applyLiquidGlass({ ...enabled, liquidGlassRefractionHeight: 12, liquidGlassRefractionAmount: 24, liquidGlassDepth: false })
    const [plain] = maps as [ImageData]
    // Top edge: the border pixel is displaced most, and 6px deeper almost not
    // at all — the infinite slope of circleMap, where a smoothstep stayed high.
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
  })

  it('modulates dispersion by (x·y)/(hx·hy): none on the axes, whole in the corners', () => {
    const maps = stubCanvas()
    mountDialog()
    // dispersion 10 with refraction 20 → ratio 0.5, so both maps are divided
    // by 1.5. (10 is the dispersion slider's maximum.) Red channel of the map
    // = the x offset, read at three pixels of the top band (pixel centres at
    // x + 0.5, y + 0.5; the corner arcs are 45° there):
    //   (100, 0)  on the axis,          m = (0.5·-49.5)/5000    ≈ 0
    //   (5, 5)    top-left corner,     m = (-94.5·-44.5)/5000  = +0.84
    //   (194, 5)  top-right corner,    m = (94.5·-44.5)/5000   = -0.84
    // At either corner the pixel is 1.15px inside the border, so
    // t = circleMap(1 - 1.15/12) = 0.57 and the normal is the 45° diagonal.
    applyLiquidGlass({ ...enabled, liquidGlassRefractionHeight: 12, liquidGlassRefractionAmount: 20, liquidGlassDispersion: 10, liquidGlassDepth: false })
    const [plain, red] = maps as [ImageData, ImageData]
    // On the axis red goes where green goes.
    expect([offset(plain, 100, 0, 0), offset(red, 100, 0, 0)]).toEqual([0, 0])
    expect([offset(plain, 100, 0, 1), offset(red, 100, 0, 1)]).toEqual([-60, -60])
    // Top-left: red is refracted further in, by 1 + 0.5·0.84 = 1.42.
    expect([offset(plain, 5, 5, 0), offset(red, 5, 5, 0)]).toEqual([-34, -49])
    // Top-right: red is refracted less, by 1 - 0.5·0.84 = 0.58.
    expect([offset(plain, 194, 5, 0), offset(red, 194, 5, 0)]).toEqual([34, 20])
  })

  it('never samples outward, even with more dispersion than refraction', () => {
    const maps = stubCanvas()
    mountDialog()
    // ratio 2.5: 1 − 2.5·0.84 would be negative in the top-right corner.
    applyLiquidGlass({ ...enabled, liquidGlassRefractionHeight: 12, liquidGlassRefractionAmount: 4, liquidGlassDispersion: 10, liquidGlassDepth: false })
    const [, red] = maps as [ImageData, ImageData]
    expect(offset(red, 194, 5, 0)).toBe(0)
    expect(offset(red, 194, 5, 1)).toBe(0)
  })

  it('derives the blue map from two images with feComposite', () => {
    const maps = stubCanvas()
    mountDialog()
    applyLiquidGlass({ ...enabled, liquidGlassRefractionHeight: 12, liquidGlassRefractionAmount: 20, liquidGlassDispersion: 10, liquidGlassDepth: false })
    expect(maps).toHaveLength(2)
    // A serializer may or may not self-close empty SVG elements: compare without.
    const filter = lensFilter().replaceAll('/>', '>')
    // Two encoded maps (plain = green, red); blue is 2·green − red.
    expect(filter.match(/<feImage/g)).toHaveLength(2)
    expect(filter.match(/<feDisplacementMap/g)).toHaveLength(3)
    expect(filter).toContain('<feComposite in="mg" in2="mr" operator="arithmetic" k1="0" k2="2" k3="-1" k4="0" result="mb">')
    // The scale spans the widest field, 1 + dispersion ÷ amount = 1.5:
    // -(20 + 10)·2.
    const bend = 'scale="-60.00" xChannelSelector="R" yChannelSelector="G"'
    expect(filter).toContain(`in2="mr" ${bend} result="dr"`)
    expect(filter).toContain(`in2="mg" ${bend} result="dg"`)
    expect(filter).toContain(`in2="mb" ${bend} result="db"`)
    // feBlend has no arithmetic mode in this engine: it silently falls back to
    // normal, which would hand blue the red map and erase the split.
    expect(filter).not.toContain('mode="arithmetic"')
    // The channel recombination itself is unchanged.
    expect(filter).toContain('<feBlend in="r" in2="g" mode="screen" result="rg">')
  })
})
