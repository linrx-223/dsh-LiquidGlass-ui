// @vitest-environment node
/**
 * Static/structural invariants for the simplified plugin: history strip,
 * shared row shell, token usage, the three-card appearance page, the single
 * liquid-glass material wiring, behavior hooks and the global UI layer.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'

const read = (rel: string): string => readFileSync(resolve(process.cwd(), rel), 'utf8')

const historyCss = read('src/client/history/HistoryStrip.module.css')
const customCss = read('src/client/custom.module.css')
const appearanceCss = read('src/client/appearance/AppearanceSection.module.css')
const shortcutsCss = read('src/client/settings/ShortcutsSection.module.css')
const lgPanelCss = read('src/client/appearance/LiquidGlassPanel.module.css')
const usageCss = read('src/client/usage/UsagePanel.module.css')
const marketplaceCss = read('src/client/marketplace/MarketplaceTab.module.css')
const markdownCss = read('src/client/markdown/MarkdownRender.module.css')
const globalCss = read('src/client/global-ui.module.css')
const clientIndex = read('src/client/index.ts')

const historyTsx = read('src/client/history/HistoryStrip.tsx')
const appearanceTsx = read('src/client/appearance/AppearanceSection.tsx')
const appearanceLocales = read('src/client/appearance/appearance-locales.ts')
const usageTsx = read('src/client/usage/UsagePanel.tsx')
const usageSectionTsx = read('src/client/usage/UsageSection.tsx')
const marketplaceTsx = read('src/client/marketplace/MarketplaceTab.tsx')
const keyCaptureTsx = read('src/client/settings/KeyCapture.tsx')
const lgPanelTsx = read('src/client/appearance/LiquidGlassPanel.tsx')
const liquidGlassTs = read('src/client/liquid-glass/liquid-glass.ts')
const fieldsTs = read('src/client/liquid-glass/fields.ts')
const overlayTsx = read('src/client/usage/UsageOverlay.tsx')
const markdownNodeTsx = read('src/client/markdown/UserMarkdownNodeView.tsx')
const usageSource = read('src/client/usage.ts')

describe('history strip hit area, focus ring, viewport fit', () => {
  it('strip is click-through and only the bars accept the pointer', () => {
    expect(historyCss).toMatch(/\.strip\s*\{[^}]*pointer-events:\s*none/)
    expect(historyCss).toMatch(/\.bar\s*\{[^}]*pointer-events:\s*auto/)
  })

  it('no outline:none on the bars; keyboard focus paints an accent ring', () => {
    expect(historyCss).not.toContain('outline: none')
    expect(historyCss).toContain('.bar:focus-visible')
    expect(historyCss).toContain('outline: 2px solid var(--dsu-accent, var(--dsw-alias-brand-primary))')
    expect(customCss).toContain(":is(button, [role='button'], a[href], input, select, textarea, [role='tab'], [role='menuitem']):focus-visible")
  })

  it('caps the strip height and tightens the pitch on short viewports', () => {
    expect(historyCss).toContain('max-height: calc(100vh - 32px)')
    expect(historyCss).toContain('@media (max-height: 640px)')
  })
})

describe('control tokens and shared row shell', () => {
  it('defines the shared --dsu-* control/type/space tokens', () => {
    for (const token of ['--dsu-control-h', '--dsu-control-radius', '--dsu-pill-radius', '--dsu-label-col', '--dsu-font-md', '--dsu-space-3']) {
      expect(customCss).toContain(token)
    }
    expect(shortcutsCss).toContain('width: var(--dsu-label-col, 140px)')
  })

  it('ships the shared SettingsRow + HistorySelectRow and drops the duplicated CSS', () => {
    expect(existsSync(resolve(process.cwd(), 'src/client/settings/SettingsRow.tsx'))).toBe(true)
    expect(existsSync(resolve(process.cwd(), 'src/client/history/HistorySelectRow.tsx'))).toBe(true)
    expect(existsSync(resolve(process.cwd(), 'src/client/history/HistoryLimitRow.module.css'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'src/client/history/HistoryPositionRow.module.css'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'src/client/markdown/MarkdownRenderRow.module.css'))).toBe(false)
    expect(read('src/client/history/HistoryLimitRow.tsx')).toContain("from './HistorySelectRow.tsx'")
    expect(read('src/client/history/HistoryPositionRow.tsx')).toContain("from './HistorySelectRow.tsx'")
    expect(read('src/client/markdown/MarkdownRenderRow.tsx')).toContain("from '../settings/SettingsRow.tsx'")
  })

  it('uses theme tokens instead of hardcoded white/black/blue-pink colors in audited styles', () => {
    for (const [name, css] of Object.entries({
      markdownCss, appearanceCss, lgPanelCss, usageCss, historyCss, marketplaceCss,
    })) {
      expect(css, name).not.toMatch(/#ffffff/i)
      expect(css, name).not.toMatch(/rgba\(97,\s*135,\s*216/)
      expect(css, name).not.toMatch(/rgb\(0 0 0/)
      expect(css, name).not.toMatch(/rgb\(15 17 21/)
      expect(css, name).not.toMatch(/rgb\(255 255 255/)
    }
    expect(markdownCss).toContain('var(--dsu-accent, var(--dsw-alias-brand-primary))')
    expect(historyCss).toContain('var(--dsw-shadow-lv3)')
  })

  it('gives the settings surfaces a max-width: 560px tier', () => {
    for (const [name, css] of Object.entries({
      shortcutsCss, usageCss, marketplaceCss, markdownCss, lgPanelCss,
    })) {
      expect(css, name).toContain('@media (max-width: 560px)')
    }
  })
})

describe('appearance page — three cards, one material', () => {
  it('renders 液态玻璃, 配色与字体 and 动效 without the removed sections', () => {
    expect(appearanceTsx).toContain("t('paletteTitle')")
    expect(appearanceTsx).toContain("t('motionTitle')")
    expect(appearanceTsx).toContain('<LiquidGlassPanel')
    for (const removed of ['presetTitle', 'previewTitle', 'randomInspiration', 'groupBackground', 'groupSurface', 'refineTitle', 'saveMyPreset', 'cancelPreview']) {
      expect(appearanceTsx, removed).not.toContain(removed)
    }
  })

  it('ships no 轻玻璃/毛玻璃/Mica/清透/磨砂/厚重 or developer-jargon copy', () => {
    for (const text of ['轻玻璃', '毛玻璃', 'Mica', '不透明', '清透', '磨砂', '厚重', '参考库', 'refractionHeight', 'lgPreset', 'glass.light']) {
      expect(appearanceLocales, text).not.toContain(text)
      expect(lgPanelTsx, text).not.toContain(text)
    }
  })

  it('material panel: primary 通透度, collapsed 高级调节, surface pills, no presets', () => {
    expect(lgPanelTsx).toContain('GlassSlider')
    expect(lgPanelTsx).toContain('aria-expanded={advancedOpen}')
    expect(lgPanelTsx).toContain('role="group"')
    expect(lgPanelTsx).toContain('aria-pressed={on}')
    expect(lgPanelTsx).toContain('spec.field}')
    expect(lgPanelTsx).not.toContain('LG_PRESETS')
    expect(lgPanelTsx).not.toContain('GlassAccordion')
    expect(lgPanelTsx).not.toContain('DshDropdown')
    expect(lgPanelTsx).not.toContain('lgPreset')
    expect(fieldsTs).not.toContain('LG_PRESETS')
    expect(fieldsTs).not.toContain("key: 'code'")
  })

  it('exposes only the five kept numeric material fields', () => {
    const numbers = fieldsTs.slice(fieldsTs.indexOf('export const LG_NUMBERS'), fieldsTs.indexOf('export type LiquidGlassNumberField'))
    for (const field of ['liquidGlassBase', 'liquidGlassBlur', 'liquidGlassRefractionAmount', 'liquidGlassRadius', 'liquidGlassShadow']) {
      expect(numbers, field).toContain(field)
    }
    for (const retired of ['liquidGlassFill', 'liquidGlassSaturate', 'liquidGlassBrightness', 'liquidGlassRefractionHeight', 'liquidGlassDispersion', 'liquidGlassRim', 'liquidGlassSheen', 'liquidGlassSheenSpeed']) {
      expect(numbers, retired).not.toContain(retired)
    }
  })
})

describe('behavior wiring', () => {
  it('marketplace renders the selectable YAML on clipboard failure', () => {
    expect(marketplaceTsx).toContain('<textarea')
    expect(marketplaceTsx).toContain('copyFailed')
    expect(read('src/client/marketplace/controller.ts')).toContain('copyFailedId')
  })

  it('usage overlay is a modal with focus management', () => {
    expect(overlayTsx).toContain('aria-modal="true"')
    expect(overlayTsx).toContain('panelRef.current?.focus()')
    expect(overlayTsx).toContain("event.key !== 'Tab'")
  })

  it('key capture allows Tab, exposes aria-pressed and a live status', () => {
    expect(keyCaptureTsx).toContain("event.key === 'Tab'")
    expect(keyCaptureTsx).toContain('aria-pressed={recording}')
    expect(keyCaptureTsx).toContain('role="status"')
  })

  it('user images have alt, onError and a labeled failure state', () => {
    expect(markdownNodeTsx).toContain("onError={() => setState('error')}")
    expect(markdownNodeTsx).toContain('alt={alt}')
    expect(markdownNodeTsx).toContain('imageError')
  })

  it('timestamps are finite-guarded and formatted through Intl', () => {
    expect(markdownNodeTsx).toContain('Number.isFinite(time)')
    expect(markdownNodeTsx).toContain('Intl.DateTimeFormat')
  })

  it('usage uses one window helper and Intl', () => {
    expect(usageSource).toContain('const cutoff = rangeStartMs(range, now)')
    expect(usageSource).toContain("new Intl.NumberFormat('en-US'")
    expect(usageTsx).toContain('rangeStartMs(range, now)')
    expect(usageTsx).toContain("new Intl.NumberFormat(undefined, { style: 'percent'")
  })

  it('dead copy is wired or removed', () => {
    expect(usageSectionTsx).toContain("translator('intro')")
    expect(usageTsx).toContain("t('topEmpty')")
    expect(historyTsx).toContain('formatRelativeTime')
    expect(read('src/client/pin/pin-locales.ts')).not.toContain('pinHint')
    expect(usageCss).not.toContain('.heading')
  })
})

describe('material CSS/JS wiring', () => {
  it('gates surface alphas behind the material and drops the old root blur/wallpaper rules', () => {
    expect(customCss).toContain("html[data-dsu-lg='1'] body")
    expect(customCss).not.toContain('--dsu-wallpaper')
    expect(customCss).not.toContain('--dsu-gradient')
    expect(customCss).not.toContain('--dsu-blur')
    expect(customCss).not.toContain('#root')
  })

  it('keeps one CSS/SVG renderer: no WebGL layer, single lens map, no sheen', () => {
    expect(liquidGlassTs).not.toContain('webgl-layer')
    expect(liquidGlassTs).not.toContain('syncWebglGlass')
    expect(liquidGlassTs).not.toContain('flashLiquidPresetTransition')
    expect(liquidGlassTs).not.toContain('dsuLgSheen')
    expect(liquidGlassTs).toContain('function buildLensMap(')
    expect(liquidGlassTs).not.toContain('buildLensMaps')
    expect(existsSync(resolve(process.cwd(), 'src/client/liquid-glass/webgl-layer.ts'))).toBe(false)
    expect(existsSync(resolve(process.cwd(), 'src/client/liquid-glass/upstream/dom-snapshot.ts'))).toBe(false)
  })

  it('new lens surfaces get their filter before the next paint, at most once per frame', () => {
    expect(liquidGlassTs).toContain('function sweepNewLensNodes')
    expect(liquidGlassTs).toMatch(/new MutationObserver\(\(\) => \{[\s\S]{0,240}requestAnimationFrame\(\(\) => \{[\s\S]{0,120}sweepNewLensNodes\(\)/)
  })

  it('client entry registers only the appearance section (no motion section, preview bar or orb)', () => {
    expect(clientIndex).toContain("import './custom.module.css'")
    expect(clientIndex).toContain("import './global-ui.module.css'")
    expect(clientIndex).not.toContain('PreviewBar')
    expect(clientIndex).not.toContain('MotionSection')
    expect(clientIndex).not.toContain('installThinkingOrb')
    expect(clientIndex).not.toContain("id: 'motion'")
    expect(clientIndex).toContain("id: 'appearance'")
    expect(clientIndex).not.toContain("'settings.appearance.item'")
  })
})

describe('global UI layer contract', () => {
  it('stays behind the theme gate and never uses bare class selectors', () => {
    expect(globalCss).toContain("html[data-dsu-active='1']")
    expect(globalCss).not.toMatch(/^\s*\.[a-zA-Z]/m)
  })

  it('drives every surface from the shared tokens', () => {
    for (const token of ['--dsu-ui-rim', '--dsu-ui-fill-1', '--dsu-ui-fill-2', '--dsu-ui-accent', '--dsu-ui-ease']) {
      expect(globalCss).toContain(token)
    }
    expect(globalCss).not.toMatch(/--dsu-ui-shadow:\s*light-dark\(/)
  })

  it('skins only a `_card` class token, not every host class sharing its prefix', () => {
    const line = globalCss.split('\n').find(l => l.includes("[role='dialog'] :is(") && l.includes('_card'))
    expect(line).toBeDefined()
    const selector = line!.trim().replace(/\s*\{$/, '')
    const { window } = new JSDOM('<!doctype html><html data-dsu-active="1"><body><div role="dialog"></div></body></html>')
    const dialog = window.document.querySelector('[role="dialog"]')!
    const matches = (className: string): boolean => {
      const el = window.document.createElement('div')
      el.className = className
      dialog.append(el)
      return el.matches(selector)
    }
    expect(matches('Wsg8iW_card')).toBe(true)
    expect(matches('Wsg8iW_card Wsg8iW_cardActive')).toBe(true)
    for (const className of ['Wsg8iW_cardMain', 'Wsg8iW_cardHead', 'Wsg8iW_cardIdentity', 'Wsg8iW_cardName', 'Wsg8iW_cardId', 'Wsg8iW_cardDesc', 'Wsg8iW_cardFoot', 'Wsg8iW_cardHelp']) {
      expect(matches(className), className).toBe(false)
    }
  })

  it('restores an opaque sticky-header paint on the host plugin page without clipping content', () => {
    const anchor = globalCss.indexOf("[class*='_pageBar'][data-natural]")
    expect(anchor).toBeGreaterThan(-1)
    const block = globalCss.slice(globalCss.indexOf('{', anchor) + 1, globalCss.indexOf('}', anchor))
    expect(block).toMatch(/--dsw-alias-bg-base:\s*light-dark\(var\(--dsw-static-neutral-bluish-00\), var\(--dsw-static-neutral-bluish-950\)\)/)
    expect(block).not.toMatch(/overflow|visibility|opacity|display|clip|mask/)
  })

  it('feeds the embedded dsh-market sticky layers an opaque base through their own variables', () => {
    const anchor = globalCss.indexOf("[data-dsh-market-plugins-tab='true']")
    expect(anchor).toBeGreaterThan(-1)
    const block = globalCss.slice(globalCss.indexOf('{', anchor) + 1, globalCss.indexOf('}', anchor))
    expect(block).toMatch(/--dshm-sticky-bg:\s*light-dark\(var\(--dsw-static-neutral-bluish-00\), var\(--dsw-static-neutral-bluish-950\)\)/)
    expect(block).toMatch(/--dshm-stuck-bg:\s*var\(--dshm-sticky-bg\)/)
    expect(block).not.toMatch(/overflow|visibility|opacity|display|clip|mask/)
  })
})
