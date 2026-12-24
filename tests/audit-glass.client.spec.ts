// @vitest-environment jsdom
/**
 * Audit verification — liquid-glass material (G1–G6, G8, G11–G16) and the
 * light/dark + accent token flow. The generated stylesheet is asserted
 * directly: every rule the audit called out is checked by content/invariant.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyLiquidGlass, disableLiquidGlass, flashLiquidPresetTransition } from '../src/client/liquid-glass/liquid-glass.ts'
import { normalizeLiquidGlass } from '../src/client/liquid-glass/fields.ts'
import { applyConfig } from '../src/client/apply.ts'
import { normalizeConfig } from '../src/client/config.ts'

const enabled = {
  liquidGlassEnabled: true,
  liquidGlassRefractionAmount: 24,
  liquidGlassRefractionHeight: 12,
  liquidGlassSheen: 30,
} as const

function styleText(): string {
  const tag = document.getElementById('dsu-liquid-glass-style')
  return tag?.textContent ?? ''
}

afterEach(() => {
  disableLiquidGlass()
  document.documentElement.removeAttribute('data-dsu-active')
  document.body.removeAttribute('data-ds-dark-theme')
})

describe('G1 — lens runs after blur so the edge displacement survives', () => {
  it('orders backdrop-filter as blur → saturate → brightness → lens', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    const blur = css.indexOf('blur(calc(var(--dsu-lg-blur)')
    const lens = css.indexOf('var(--dsu-lg-lens, )')
    expect(blur).toBeGreaterThan(-1)
    expect(lens).toBeGreaterThan(blur)
    expect(css).toMatch(/backdrop-filter:blur\(calc\(var\(--dsu-lg-blur\) \* var\(--dsu-lg-blur-mul, 1\)\)\) saturate/)
  })

  it('ships the reference lens: blur 2, band 12, displacement 24', () => {
    const lg = normalizeLiquidGlass({})
    expect(lg.liquidGlassBlur).toBe(2)
    expect(lg.liquidGlassSaturate).toBe(150)
    expect(lg.liquidGlassBrightness).toBe(100)
    expect(lg.liquidGlassRefractionHeight).toBe(12)
    expect(lg.liquidGlassRefractionAmount).toBe(24)
  })
})

describe('G2 — both highlight layers stay inside the rim (no milk veil)', () => {
  it('clips the rim and the sheen to a 1px additive hairline', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).toMatch(/::before\{[^}]*padding:1px/)
    expect(css).toMatch(/::after\{[^}]*padding:1px/)
    expect(css).toContain('mix-blend-mode:plus-lighter')
    expect(css).toContain('calc(var(--dsu-lg-sheen-a) * 85%)')
    expect(css).toContain('calc(var(--dsu-lg-sheen-a) * 45%)')
    // The only negative layer is the sidebar's material (fields.ts `layer`);
    // no highlight layer may sit below the glass face.
    const negative = css.match(/[^{}]*\{[^}]*z-index:-1[^}]*\}/g) ?? []
    expect(negative).toHaveLength(1)
    expect(negative[0]).toContain("[class*='_sidebarCol']")
  })

  it('ships sheen 0 by default', () => {
    expect(normalizeLiquidGlass({}).liquidGlassSheen).toBe(0)
  })
})

describe('G3 — one theme-derived material for light and dark', () => {
  it('drops the fixed tint and defines surface/edge/depth tokens per theme', () => {
    document.body.setAttribute('data-ds-dark-theme', '')
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).not.toContain('--dsu-lg-tint')
    expect(css).toContain('--dsu-lg-surface:var(--dsw-static-neutral-bluish-00)')
    expect(css).toContain('body[data-ds-dark-theme]{--dsu-lg-surface:var(--dsw-static-neutral-bluish-850)')
    expect(css).toContain('--dsu-lg-edge:var(--dsw-static-neutral-bluish-00)')
    expect(css).toContain('--dsu-lg-depth:var(--dsw-static-neutral-bluish-1000, black)')
    expect(css).toContain('background-color:color-mix(in srgb, var(--dsu-lg-surface)')
  })
})

describe('G4 / R5 — dispersion is sampling only, never a painted ring', () => {
  it('drops the accent inset rings and the ring variables', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).not.toContain('120 190 255')
    expect(css).not.toContain('255 130 210')
    expect(css).not.toContain('var(--dsu-accent')
    expect(css).not.toContain('--dsu-lg-disp-a')
    expect(document.documentElement.style.getPropertyValue('--dsu-lg-disp-a')).toBe('')
  })
})

describe('G6 / G8 / G11 / G12 — tiers, sheen pause, transitions, rim boost', () => {
  it('normalises the shadow to the reference and drops the tier multiplier', () => {
    applyLiquidGlass(enabled)
    const root = document.documentElement
    // Default 60 → 4 / 24 / 10.2%: the slider's default is the reference
    // Shadow(radius 24dp, offsetY 4dp, black 10.2%), not 3.5× it.
    expect(root.style.getPropertyValue('--dsu-lg-shadow-y')).toBe('4px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-b')).toBe('24px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-a')).toBe('0.102')
    applyLiquidGlass({ ...enabled, liquidGlassShadow: 100 })
    expect(root.style.getPropertyValue('--dsu-lg-shadow-y')).toBe('7px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-b')).toBe('40px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-a')).toBe('0.170')
    const css = styleText()
    expect(css).toContain('--dsu-lg-fill-mul:1.6')
    expect(css).toContain('--dsu-lg-blur-mul:2.4')
    expect(css).toContain('--dsu-lg-fill-floor:58%')
    expect(css).toContain('--dsu-lg-fill-mul:1.25')
    expect(css).not.toContain('--dsu-lg-shadow-mul')
  })

  it('pauses the sheen unless the strength is non-zero', () => {
    applyLiquidGlass({ ...enabled, liquidGlassSheen: 0 })
    expect(document.documentElement.hasAttribute('data-dsu-lg-sheen')).toBe(false)
    expect(styleText()).toContain('animation-play-state:paused')
    applyLiquidGlass({ ...enabled, liquidGlassSheen: 30 })
    expect(document.documentElement.getAttribute('data-dsu-lg-sheen')).toBe('1')
    expect(styleText()).toContain("[data-dsu-lg-sheen='1']")
    expect(styleText()).toContain('animation-play-state:running')
    expect(normalizeLiquidGlass({}).liquidGlassSheenSpeed).toBe(22)
  })

  it('registers @property transitions and the composer rim boost', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).toContain('@property --dsu-lg-fill')
    expect(css).toContain('@property --dsu-lg-rim-a')
    expect(css).toContain("[data-dsu-lg-anim='1'] body{transition:--dsu-lg-fill .18s ease,--dsu-lg-rim-a .18s ease}")
    expect(css).toContain('var(--dsu-lg-rim-boost, 1)')
    expect(css).toContain('focus-within{--dsu-lg-rim-boost:1.4}')
  })

  it('turns the material transition on for 200ms per preset click only', () => {
    vi.useFakeTimers()
    try {
      applyLiquidGlass(enabled)
      const root = document.documentElement
      expect(root.hasAttribute('data-dsu-lg-anim')).toBe(false)
      flashLiquidPresetTransition()
      expect(root.getAttribute('data-dsu-lg-anim')).toBe('1')
      vi.advanceTimersByTime(250)
      expect(root.hasAttribute('data-dsu-lg-anim')).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('R8 — press / drag response', () => {
  it('writes press and drag variables while a menu is pressed', () => {
    vi.useFakeTimers()
    try {
      applyLiquidGlass(enabled)
      const menu = document.createElement('div')
      menu.setAttribute('role', 'menu')
      const item = document.createElement('div')
      menu.appendChild(item)
      document.body.appendChild(menu)
      item.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }))
      expect(menu.style.getPropertyValue('--dsu-lg-press')).toBe('1')
      window.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 140, clientY: 120 }))
      // Drag offsets are coalesced into one write per frame.
      vi.advanceTimersByTime(16)
      expect(menu.style.getPropertyValue('--dsu-lg-drag-x')).toBe('40px')
      expect(menu.style.getPropertyValue('--dsu-lg-drag-y')).toBe('20px')
      window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }))
      expect(menu.style.getPropertyValue('--dsu-lg-press')).toBe('0')
      expect(menu.style.getPropertyValue('--dsu-lg-drag-x')).toBe('0px')
      menu.remove()
    } finally {
      vi.useRealTimers()
    }
  })

  it('ships the transform rule gated by the menu / composer attributes', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).toContain('var(--dsu-lg-press, 0)')
    expect(css).toContain('var(--dsu-lg-drag-x, 0px)')
    expect(css).toContain('transition:transform .18s cubic-bezier(.2,.9,.2,1.2)')
  })
})

describe('G13 / G15 / G16 — no grain, one rim, light-theme text shadow', () => {
  it('drops the noise, the ring token, the inner glow and the per-surface angles', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).not.toContain('feTurbulence')
    expect(css).not.toContain('background-blend-mode:overlay')
    expect(css).not.toContain('--dsu-lg-ring')
    expect(css).not.toContain('--dsu-lg-band-a')
    expect(css).not.toContain('linear-gradient(135deg')
    expect(css).not.toContain('linear-gradient(165deg')
    // One grouped rim rule, plus the sidebar's material layer (fields.ts `layer`).
    expect(css.match(/::before\{/g)?.length ?? 0).toBe(2)
    expect(css).toMatch(/\[class\*='_sidebarCol'\]::before\{/)
    expect(css).toContain(":not([data-ds-dark-theme]) [role='dialog']:not([data-menu-material]){text-shadow")
  })
})

describe('theme + accent switching', () => {
  it('keeps one material across light/dark and follows accent edits', () => {
    document.body.removeAttribute('data-ds-dark-theme')
    applyConfig(normalizeConfig({ accent: '#ff8800', wallpaper: '/wall.png', liquidGlassEnabled: true }, undefined))
    const root = document.documentElement
    expect(root.style.getPropertyValue('--dsu-accent')).toBe('#ff8800')
    // R5 left the material accent-free, so an accent switch never rewrites a rule.
    expect(styleText()).not.toContain('var(--dsu-accent')
    // Switch theme: the generated rules are identical (tokens carry the mode).
    document.body.setAttribute('data-ds-dark-theme', '')
    const cssDark = styleText()
    // Switch accent: only the variable changes, no rule rewrites.
    applyConfig(normalizeConfig({ accent: '#00aa66', wallpaper: '/wall.png', liquidGlassEnabled: true }, undefined))
    expect(root.style.getPropertyValue('--dsu-accent')).toBe('#00aa66')
    expect(styleText()).toBe(cssDark)
    expect(styleText()).not.toContain('#ff8800')
  })

  it('removes every material attribute on disable', () => {
    applyLiquidGlass(enabled)
    expect(document.documentElement.getAttribute('data-dsu-lg')).toBe('1')
    disableLiquidGlass()
    expect(document.documentElement.hasAttribute('data-dsu-lg')).toBe(false)
    expect(document.documentElement.hasAttribute('data-dsu-lg-sheen')).toBe(false)
    expect(document.documentElement.hasAttribute('data-dsu-lg-dialog')).toBe(false)
  })
})

describe('positioning — a surface is only boxed where the Host gives it no position', () => {
  const layerRule = /^@layer\{(.*)\}$/m

  it('emits the position:relative anchors — pseudo surfaces in a layer, the sidebar unlayered', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    // Every pseudo surface, gated, and nothing but the anchor in the layer.
    expect(css.match(layerRule)?.[1]).toBe(
      "html[data-dsu-lg='1'][data-dsu-lg-dialog='1'] [role=dialog]:not([data-menu-material]),"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-menu-material],"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [role=menu]:not([data-menu-material] *),"
      + "html[data-dsu-lg='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card'],"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-dsu-lg-host-material='1']{position:relative}",
    )
    // Unlayered, that rule outranked the host's `.rezYhW_menu { position: fixed }`
    // and dropped the sub-agent popover into normal flow at the end of <body>.
    // The sidebar is the one exception: its material lives on an absolute
    // ::before layer, which needs the element itself to be the anchor.
    // Every layered anchor is stripped; only the sidebar's material layer
    // needs an unlayered positioned box (its ::before is inset:0 absolute).
    const unlayered = css.replace(/^@layer\{.*\}$/gm, '')
    expect(unlayered.match(/position:relative/g) ?? []).toHaveLength(1)
    expect(unlayered).toMatch(
      /html\[data-dsu-lg='1'\]\[data-dsu-lg-sidebar='1'\] \[class\*='_sidebarCol'\]\{position:relative;/,
    )
  })

  it('keeps the radius rules unlayered and free of any anchor', () => {
    applyLiquidGlass(enabled)
    const css = styleText().replace(/^@layer\{.*\}$/gm, '')
    const radiusRules = [...css.matchAll(/^([^{]+)\{(border-radius:[^}]*)\}$/gm)]
    expect(radiusRules.map(match => [match[1], match[2]])).toEqual([
      ["html[data-dsu-lg='1'][data-dsu-lg-dialog='1'] [role=dialog]:not([data-menu-material])", 'border-radius:calc(var(--dsu-lg-radius, 24px) * 1)!important'],
      [
        "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-menu-material],"
        + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [role=menu]:not([data-menu-material] *),"
        + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-dsu-lg-host-material='1']",
        'border-radius:calc(var(--dsu-lg-radius, 24px) * .67)!important',
      ],
      ["html[data-dsu-lg='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']", 'border-radius:calc(var(--dsu-lg-radius, 24px) * 1.17)!important'],
      ["html[data-dsu-lg='1'][data-dsu-lg-dialog='1'] [data-dsu-lg-skin='1']", 'border-radius:calc(var(--dsu-lg-radius, 24px) * 1)!important'],
    ])
  })
})
