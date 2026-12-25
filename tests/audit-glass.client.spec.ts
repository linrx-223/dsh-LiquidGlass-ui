// @vitest-environment jsdom
/**
 * Liquid-glass material (single CSS/SVG renderer): defaults, transparency
 * mapping, generated stylesheet, surface switches, press response and the
 * positioning/radius invariants.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyLiquidGlass, disableLiquidGlass } from '../src/client/liquid-glass/liquid-glass.ts'
import {
  LG_SURFACES, liquidGlassFillOf, liquidGlassSurfaceAlphaOf, normalizeLiquidGlass,
} from '../src/client/liquid-glass/fields.ts'
import { applyConfig } from '../src/client/apply.ts'
import { normalizeConfig } from '../src/client/config.ts'

const enabled = {
  liquidGlassEnabled: true,
  liquidGlassRefractionAmount: 24,
} as const

function styleText(): string {
  return document.getElementById('dsu-liquid-glass-style')?.textContent ?? ''
}

afterEach(() => {
  disableLiquidGlass()
  document.documentElement.removeAttribute('data-dsu-active')
  document.body.removeAttribute('data-ds-dark-theme')
  document.documentElement.removeAttribute('style')
})

describe('material defaults and transparency mapping', () => {
  it('ships the reference lens defaults and only the five kept knobs', () => {
    const lg = normalizeLiquidGlass({}) as unknown as Record<string, unknown>
    expect(lg.liquidGlassEnabled).toBe(false)
    expect(lg.liquidGlassMaterial).toBe('liquid')
    expect(lg.liquidGlassBase).toBe(0)
    expect(lg.liquidGlassBlur).toBe(2)
    expect(lg.liquidGlassRefractionAmount).toBe(24)
    expect(lg.liquidGlassRadius).toBe(24)
    expect(lg.liquidGlassShadow).toBe(60)
    expect(lg.liquidGlassSurfaceDialog).toBe(true)
    expect(lg.liquidGlassSurfaceMenu).toBe(true)
    expect(lg.liquidGlassSurfaceComposer).toBe(true)
    expect(lg.liquidGlassSurfaceSidebar).toBe(false)
    expect(lg.liquidGlassSurfaceHeader).toBe(false)
    for (const key of ['liquidGlassFill', 'liquidGlassSaturate', 'liquidGlassBrightness', 'liquidGlassRefractionHeight', 'liquidGlassDispersion', 'liquidGlassRim', 'liquidGlassSheen', 'liquidGlassSheenSpeed', 'liquidGlassDepth', 'liquidGlassSurfaceCode']) {
      expect(lg[key], key).toBeUndefined()
    }
  })

  it('maps 通透度 monotonically to glass fill and surface alpha', () => {
    expect(liquidGlassFillOf(0)).toBeCloseTo(0.1, 5)
    expect(liquidGlassFillOf(100)).toBeCloseTo(0.05, 5)
    expect(liquidGlassFillOf(50)).toBeCloseTo(0.075, 5)
    expect(liquidGlassSurfaceAlphaOf(0)).toBe(1)
    expect(liquidGlassSurfaceAlphaOf(100)).toBeCloseTo(0.1, 5)
    expect(liquidGlassSurfaceAlphaOf(50)).toBeCloseTo(0.55, 5)
    expect(liquidGlassFillOf(20)).toBeGreaterThan(liquidGlassFillOf(80))
    expect(liquidGlassSurfaceAlphaOf(20)).toBeGreaterThan(liquidGlassSurfaceAlphaOf(80))
  })

  it('keeps liquidGlassMaterial to the three known values (fallback liquid)', () => {
    expect(normalizeLiquidGlass({ liquidGlassMaterial: 'frosted' }).liquidGlassMaterial).toBe('frosted')
    expect(normalizeLiquidGlass({ liquidGlassMaterial: 'hybrid' }).liquidGlassMaterial).toBe('hybrid')
    expect(normalizeLiquidGlass({ liquidGlassMaterial: 'nope' }).liquidGlassMaterial).toBe('liquid')
    expect(normalizeLiquidGlass({ liquidGlassMaterial: 42 }).liquidGlassMaterial).toBe('liquid')
  })

  it('lists five surfaces (code blocks removed)', () => {
    expect(LG_SURFACES.map(surface => surface.key)).toEqual(['dialog', 'menu', 'composer', 'sidebar', 'header'])
    expect(LG_SURFACES.some(surface => surface.key === ('code' as string))).toBe(false)
  })
})

describe('玻璃材质 — liquid / frosted / hybrid', () => {
  it('writes the chosen material attribute and removes it on disable', () => {
    const root = document.documentElement
    applyLiquidGlass({ ...enabled, liquidGlassMaterial: 'frosted' })
    expect(root.getAttribute('data-dsu-lg-material')).toBe('frosted')
    applyLiquidGlass({ ...enabled, liquidGlassMaterial: 'hybrid' })
    expect(root.getAttribute('data-dsu-lg-material')).toBe('hybrid')
    applyLiquidGlass(enabled)
    expect(root.getAttribute('data-dsu-lg-material')).toBe('liquid')
    disableLiquidGlass()
    expect(root.hasAttribute('data-dsu-lg-material')).toBe(false)
  })

  it('leaves the liquid recipe untouched and scales the frosted / hybrid tokens', () => {
    const root = document.documentElement
    applyLiquidGlass(enabled)
    expect(root.style.getPropertyValue('--dsu-lg-blur')).toBe('2px')
    expect(root.style.getPropertyValue('--dsu-lg-sat')).toBe('1.5')
    expect(root.style.getPropertyValue('--dsu-lg-rim-a')).toBe('0.6')
    expect(Number(root.style.getPropertyValue('--dsu-lg-fill'))).toBeCloseTo(0.1, 4)
    expect(root.style.getPropertyValue('--dsu-lg-face-mul')).toBe('1')

    applyLiquidGlass({ ...enabled, liquidGlassMaterial: 'frosted' })
    expect(root.style.getPropertyValue('--dsu-lg-blur')).toBe('10px')
    expect(root.style.getPropertyValue('--dsu-lg-sat')).toBe('1.2')
    expect(root.style.getPropertyValue('--dsu-lg-rim-a')).toBe('0.42')
    expect(Number(root.style.getPropertyValue('--dsu-lg-fill'))).toBeCloseTo(0.24, 4)
    expect(root.style.getPropertyValue('--dsu-lg-face-mul')).toBe('1.8')

    applyLiquidGlass({ ...enabled, liquidGlassMaterial: 'hybrid' })
    expect(root.style.getPropertyValue('--dsu-lg-blur')).toBe('9px')
    expect(root.style.getPropertyValue('--dsu-lg-sat')).toBe('1.3')
    expect(root.style.getPropertyValue('--dsu-lg-rim-a')).toBe('0.95')
    expect(Number(root.style.getPropertyValue('--dsu-lg-fill'))).toBeCloseTo(0.22, 4)
    expect(root.style.getPropertyValue('--dsu-lg-face-mul')).toBe('1.5')
  })

  it('ships the face-multiplier hook in the material wash', () => {
    applyLiquidGlass(enabled)
    expect(styleText()).toContain('color-mix(in srgb, white calc(var(--dsu-lg-face, 0) * var(--dsu-lg-face-mul, 1) * 100%), transparent)')
  })
})

describe('single CSS/SVG material', () => {
  it('orders backdrop-filter as blur → saturate → brightness → lens', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    const blur = css.indexOf('blur(calc(var(--dsu-lg-blur)')
    const lens = css.indexOf('var(--dsu-lg-lens, )')
    expect(blur).toBeGreaterThan(-1)
    expect(lens).toBeGreaterThan(blur)
    expect(css).toMatch(/backdrop-filter:blur\(calc\(var\(--dsu-lg-blur\) \* var\(--dsu-lg-blur-mul, 1\)\)\) saturate/)
  })

  it('ships no WebGL engine rules and no sheen layer', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).not.toContain('data-dsu-lg-engine')
    expect(css).not.toContain('data-dsu-lg-gl-surface')
    expect(css).not.toContain('dsuLgSheen')
    expect(css).not.toContain('--dsu-lg-sheen-a')
    expect(css).not.toContain('animation-play-state')
    expect(css).not.toContain('data-dsu-lg-anim')
  })

  it('clips the rim to a 1px additive hairline; only the sidebar material sits below the face', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).toMatch(/::before\{[^}]*padding:1px/)
    expect(css).toContain('mix-blend-mode:plus-lighter')
    const negative = css.match(/[^{}]*\{[^}]*z-index:-1[^}]*\}/g) ?? []
    expect(negative).toHaveLength(1)
    expect(negative[0]).toContain("[class*='_sidebarCol']")
    expect(css.match(/::before\{/g)?.length ?? 0).toBe(2)
  })

  it('defines theme-derived surface/edge/depth tokens for light and dark', () => {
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

  it('writes the transparency-derived variables and keeps surface tiers', () => {
    applyLiquidGlass({ ...enabled, liquidGlassBase: 60, liquidGlassBlur: 5 })
    const root = document.documentElement
    expect(root.getAttribute('data-dsu-lg')).toBe('1')
    expect(Number(root.style.getPropertyValue('--dsu-lg-fill'))).toBeCloseTo(0.07, 3)
    expect(root.style.getPropertyValue('--dsu-lg-blur')).toBe('5px')
    expect(root.style.getPropertyValue('--dsu-lg-sat')).toBe('1.5')
    expect(root.style.getPropertyValue('--dsu-lg-bright')).toBe('1')
    expect(root.style.getPropertyValue('--dsu-lg-rh')).toBe('12px')
    expect(root.style.getPropertyValue('--dsu-lg-rim-a')).toBe('0.6')
    expect(root.style.getPropertyValue('--dsu-lg-depth-a')).toBe('.22')
    // 60 → surface alpha 1 - 0.9*0.6 = 0.46 → 46%
    expect(root.style.getPropertyValue('--dsu-surface-alpha')).toBe('46%')
    // Legacy per-surface alpha vars are cleared.
    expect(root.style.getPropertyValue('--dsu-sidebar-alpha')).toBe('')
    const css = styleText()
    expect(css).toContain('--dsu-lg-fill-mul:1.6')
    expect(css).toContain('--dsu-lg-blur-mul:2.4')
    expect(css).toContain('--dsu-lg-fill-floor:58%')
    expect(css).toContain('--dsu-lg-fill-mul:1.25')
    expect(css).toContain('@property --dsu-lg-fill')
    expect(css).toContain('@property --dsu-lg-rim-a')
    expect(css).toContain('var(--dsu-lg-rim-boost, 1)')
    expect(css).toContain('focus-within{--dsu-lg-rim-boost:1.4}')
    expect(css).not.toContain('--dsu-lg-shadow-mul')
  })

  it('normalises the shadow to the reference (60 → 4 / 24 / 10.2%)', () => {
    applyLiquidGlass(enabled)
    const root = document.documentElement
    expect(root.style.getPropertyValue('--dsu-lg-shadow-y')).toBe('4px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-b')).toBe('24px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-a')).toBe('0.102')
    applyLiquidGlass({ ...enabled, liquidGlassShadow: 100 })
    expect(root.style.getPropertyValue('--dsu-lg-shadow-y')).toBe('7px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-b')).toBe('40px')
    expect(root.style.getPropertyValue('--dsu-lg-shadow-a')).toBe('0.170')
  })

  it('toggles only the enabled surface attributes', () => {
    applyLiquidGlass({ ...enabled, liquidGlassSurfaceSidebar: true, liquidGlassSurfaceHeader: true, liquidGlassSurfaceMenu: false })
    const root = document.documentElement
    expect(root.getAttribute('data-dsu-lg-dialog')).toBe('1')
    expect(root.getAttribute('data-dsu-lg-composer')).toBe('1')
    expect(root.getAttribute('data-dsu-lg-sidebar')).toBe('1')
    expect(root.getAttribute('data-dsu-lg-header')).toBe('1')
    expect(root.hasAttribute('data-dsu-lg-menu')).toBe(false)
    expect(root.hasAttribute('data-dsu-lg-code')).toBe(false)
  })

  it('drops every trace on disable, including the surface alpha', () => {
    applyLiquidGlass(enabled)
    expect(document.documentElement.getAttribute('data-dsu-lg')).toBe('1')
    expect(document.documentElement.style.getPropertyValue('--dsu-surface-alpha')).toBe('100%')
    disableLiquidGlass()
    expect(document.documentElement.hasAttribute('data-dsu-lg')).toBe(false)
    expect(document.documentElement.hasAttribute('data-dsu-lg-dialog')).toBe(false)
    expect(document.documentElement.style.getPropertyValue('--dsu-surface-alpha')).toBe('')
  })
})

describe('press / drag response', () => {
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

describe('theme + accent switching', () => {
  it('keeps one material across light/dark and follows accent edits', () => {
    document.body.removeAttribute('data-ds-dark-theme')
    applyConfig(normalizeConfig({ accent: '#ff8800', liquidGlassEnabled: true }, undefined))
    const root = document.documentElement
    expect(root.style.getPropertyValue('--dsu-accent')).toBe('#ff8800')
    expect(root.getAttribute('data-dsu-active')).toBe('1')
    expect(styleText()).not.toContain('var(--dsu-accent')
    document.body.setAttribute('data-ds-dark-theme', '')
    const cssDark = styleText()
    applyConfig(normalizeConfig({ accent: '#00aa66', liquidGlassEnabled: true }, undefined))
    expect(root.style.getPropertyValue('--dsu-accent')).toBe('#00aa66')
    expect(styleText()).toBe(cssDark)
    expect(styleText()).not.toContain('#ff8800')
  })

  it('returns to the stock look when the config is neutral', () => {
    applyConfig(normalizeConfig({ accent: '#ff8800', liquidGlassEnabled: true }, undefined))
    expect(document.documentElement.getAttribute('data-dsu-active')).toBe('1')
    applyConfig(normalizeConfig({}, undefined))
    expect(document.documentElement.hasAttribute('data-dsu-active')).toBe(false)
    expect(document.documentElement.hasAttribute('data-dsu-lg')).toBe(false)
    expect(document.documentElement.style.getPropertyValue('--dsu-surface-alpha')).toBe('')
  })
})

describe('positioning — a surface is only boxed where the Host gives it no position', () => {
  const layerRule = /^@layer\{(.*)\}$/m

  it('emits the position:relative anchors — pseudo surfaces in a layer, the sidebar unlayered', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css.match(layerRule)?.[1]).toBe(
      "html[data-dsu-lg='1'][data-dsu-lg-dialog='1'] [role=dialog]:not([data-menu-material]),"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-menu-material],"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [role=menu]:not([data-menu-material] *),"
      + "html[data-dsu-lg='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card'],"
      + "html[data-dsu-lg='1'][data-dsu-lg-menu='1'] [data-dsu-lg-host-material='1']{position:relative}",
    )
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

describe('scroll gating — only real backdrop scrolls drop the material', () => {
  const scroller = (parent?: Element): HTMLDivElement => {
    const el = document.createElement('div')
    ;(parent ?? document.body).appendChild(el)
    return el
  }
  const fire = (target: EventTarget): void => {
    target.dispatchEvent(new Event('scroll'))
  }

  it('keeps the material while menus, dialogs and listboxes scroll their own content', () => {
    applyLiquidGlass(enabled)
    const root = document.documentElement
    const menu = scroller()
    menu.setAttribute('data-menu-material', 'translucent')
    const menuList = scroller(menu)
    const dialog = scroller()
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('aria-modal', 'true')
    const dialogBody = scroller(dialog)
    const listbox = scroller()
    listbox.setAttribute('role', 'listbox')
    const listBody = scroller(listbox)
    const gsel = scroller()
    gsel.setAttribute('data-dsu-gsel-panel', '')
    const gselBody = scroller(gsel)

    for (const target of [menuList, dialogBody, listBody, gselBody]) {
      for (let i = 0; i < 4; i++) fire(target)
      expect(root.hasAttribute('data-dsu-lg-scrolling')).toBe(false)
    }
    menu.remove()
    dialog.remove()
    listbox.remove()
    gsel.remove()
  })

  it('ignores an isolated programmatic scroll and flags a repeated gesture on one target', () => {
    vi.useFakeTimers()
    try {
      applyLiquidGlass(enabled)
      const root = document.documentElement
      const page = scroller()
      fire(page)
      expect(root.hasAttribute('data-dsu-lg-scrolling')).toBe(false)

      vi.advanceTimersByTime(20)
      fire(page)
      expect(root.getAttribute('data-dsu-lg-scrolling')).toBe('1')

      /* Each further event inside the burst window keeps the tail alive. */
      vi.advanceTimersByTime(100)
      fire(page)
      vi.advanceTimersByTime(200)
      expect(root.getAttribute('data-dsu-lg-scrolling')).toBe('1')
      vi.advanceTimersByTime(30)
      expect(root.hasAttribute('data-dsu-lg-scrolling')).toBe(false)
      page.remove()
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not combine isolated scrolls on different targets or across the burst window', () => {
    vi.useFakeTimers()
    try {
      applyLiquidGlass(enabled)
      const root = document.documentElement
      const first = scroller()
      const second = scroller()
      fire(first)
      vi.advanceTimersByTime(20)
      fire(second)
      expect(root.hasAttribute('data-dsu-lg-scrolling')).toBe(false)

      vi.advanceTimersByTime(200)
      fire(second)
      expect(root.hasAttribute('data-dsu-lg-scrolling')).toBe(false)
      vi.advanceTimersByTime(20)
      fire(second)
      expect(root.getAttribute('data-dsu-lg-scrolling')).toBe('1')
      first.remove()
      second.remove()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the stylesheet gates that answer the scroll flag', () => {
    applyLiquidGlass(enabled)
    const css = styleText()
    expect(css).toContain("[data-dsu-lg-scrolling='1']")
    expect(css).toContain('--dsu-lg-lens-gate:blur(0px)')
    expect(css).toContain('backdrop-filter:none!important')
  })
})
