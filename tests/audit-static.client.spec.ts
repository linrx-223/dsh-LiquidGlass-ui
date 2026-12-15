// @vitest-environment node
/**
 * Audit verification — static/structural invariants.
 * Visual-only items (CSS pseudo layers, hit areas, breakpoints, token usage,
 * dead code) are asserted against the shipped sources so every checklist row
 * has an executable check even where jsdom cannot paint.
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
const motionCss = read('src/client/motion/MotionSection.module.css')
const lgPanelCss = read('src/client/appearance/LiquidGlassPanel.module.css')
const usageCss = read('src/client/usage/UsagePanel.module.css')
const marketplaceCss = read('src/client/marketplace/MarketplaceTab.module.css')
const markdownCss = read('src/client/markdown/MarkdownRender.module.css')
const previewCss = read('src/client/appearance/PreviewBar.module.css')

const historyTsx = read('src/client/history/HistoryStrip.tsx')
const appearanceTsx = read('src/client/appearance/AppearanceSection.tsx')
const usageTsx = read('src/client/usage/UsagePanel.tsx')
const usageSectionTsx = read('src/client/usage/UsageSection.tsx')
const marketplaceTsx = read('src/client/marketplace/MarketplaceTab.tsx')
const keyCaptureTsx = read('src/client/settings/KeyCapture.tsx')
const lgPanelTsx = read('src/client/appearance/LiquidGlassPanel.tsx')
const liquidGlassTs = read('src/client/liquid-glass/liquid-glass.ts')
const overlayTsx = read('src/client/usage/UsageOverlay.tsx')
const markdownNodeTsx = read('src/client/markdown/UserMarkdownNodeView.tsx')
const previewBarTsx = read('src/client/appearance/PreviewBar.tsx')
const usageSource = read('src/client/usage.ts')

describe('H5 / H6 / H11 — history strip hit area, focus ring, viewport fit', () => {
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

describe('M1 / M2 / L1 / L10 — control tiers, border-box, label column, radius derivation', () => {
  it('defines the shared --dsu-* control/type/space tokens', () => {
    for (const token of ['--dsu-control-h', '--dsu-control-radius', '--dsu-pill-radius', '--dsu-label-col', '--dsu-font-md', '--dsu-space-3']) {
      expect(customCss).toContain(token)
    }
  })

  it('select / preset input / preview button are border-box', () => {
    for (const cls of ['select', 'presetNameInput', 'preview']) {
      const block = appearanceCss.match(new RegExp(`\\.${cls}\\s*\\{[^}]*\\}`))?.[0] ?? ''
      expect(block, cls).toContain('box-sizing: border-box')
    }
  })

  it('uses the shared label column instead of magic margins', () => {
    expect(shortcutsCss).toContain('width: var(--dsu-label-col, 140px)')
    expect(shortcutsCss).toContain('margin: -6px 0 0 calc(var(--dsu-label-col, 140px) + 10px)')
    expect(appearanceCss).toContain('grid-template-columns: var(--dsu-label-col, 140px) minmax(0, 1fr)')
  })

  it('plugin cards/selectors derive their radius from --dsu-radius / pill tier', () => {
    // The appearance group cards are now the reference glass cards (18px).
    expect(appearanceCss).toContain('border-radius: 18px')
    expect(appearanceCss).toContain('border-radius: var(--dsu-radius, 10px)')
    expect(markdownCss).toContain('border-radius: var(--dsu-radius, 22px)')
    expect(motionCss).toContain('border-radius: var(--dsu-pill-radius, 999px)')
  })
})

describe('M3 / M4 — one row shell, one history selector', () => {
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
})

describe('M7 — no hardcoded white/black/blue-pink colors in the audited styles', () => {
  it('uses theme tokens / color-mix instead', () => {
    for (const [name, css] of Object.entries({
      markdownCss, appearanceCss, usageCss, historyCss, marketplaceCss,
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
})

describe('M9 / M10 / L4 / L5 / L7 / L8 — panel details', () => {
  it('slider rows carry React keys', () => {
    expect(lgPanelTsx).toContain('slider.field)')
    expect(lgPanelTsx).toContain('key={key}')
  })

  it('the master motion toggle row is not dimmed', () => {
    const masterRow = motionCss.match(/\.rowDisabled/) !== null
    expect(masterRow).toBe(true)
    const sectionSource = read('src/client/motion/MotionSection.tsx')
    const toggleIndex = sectionSource.indexOf("translator('toggleTitle')")
    const before = sectionSource.slice(Math.max(0, toggleIndex - 400), toggleIndex)
    expect(before).not.toMatch(/rowDisabled/)
  })

  it('material surfaces are chosen through the multi-select dropdown', () => {
    expect(lgPanelTsx).toContain('<DshDropdown')
    expect(lgPanelTsx).toContain('multiple')
    expect(lgPanelTsx).toContain("'lgSurfacesTitle'")
  })

  it('preset hover excludes disabled and uses the border tier', () => {
    expect(motionCss).toContain('.preset:hover:not(:disabled)')
    expect(motionCss).toMatch(/\.preset:hover:not\(:disabled\)\s*\{[^}]*border-color: var\(--dsw-alias-border-l3\)/)
  })

  it('fixes the font shorthand + same-line import/duplicate import issues', () => {
    expect(shortcutsCss).not.toMatch(/font:\s*var\(--dsw-font-markdown-code-block\)/)
    expect(shortcutsCss).toContain('font-family: var(--dsw-font-markdown-code-block')
    expect(keyCaptureTsx).not.toMatch(/module\.css'[ \t]*\/\*\*/)
    expect(read('src/client/pin/PinTurnAction.tsx')).not.toContain("import type {} from '@deepseek-ai/dsh-client-ui-slots'")
  })

  it('nests the material heading below the section h2', () => {
    // The material block is the reference glass accordion; its header is the
    // material heading (the section keeps the outer h2).
    expect(lgPanelTsx).toContain('GlassAccordion')
    expect(lgPanelTsx).toContain("t('lgTitle')")
    expect(lgPanelTsx).not.toContain('<h2')
  })
})

describe('L9 / L11 — narrow-pane breakpoints and size clamps', () => {
  it('every settings surface has a max-width: 560px tier', () => {
    for (const [name, css] of Object.entries({
      appearanceCss, shortcutsCss, motionCss, lgPanelCss, usageCss, marketplaceCss, markdownCss,
    })) {
      expect(css, name).toContain('@media (max-width: 560px)')
    }
  })

  it('clamps the left tooltip and the slider width', () => {
    expect(historyTsx).toContain('Math.min(leftAnchor + STRIP_WIDTH + TOOLTIP_GAP')
    // GlassSlider's own root is width:100%. Inside the auto-width inline-flex
    // control that percentage has no definite containing width and resolves
    // to zero, so the row has to give the slider a real width. The compound
    // selector makes that win regardless of stylesheet import order.
    expect(lgPanelTsx).toContain('className={css.lgRange}')
    expect(lgPanelCss).toMatch(/\.lgControl \.lgRange \{[^}]*width: 160px/)
    expect(lgPanelCss).not.toContain('width: min(170px, 40%)')
    expect(lgPanelCss).toMatch(/@media \(max-width: 560px\)[\s\S]*?\.lgControl \.lgRange \{[^}]*flex: 1 1 auto/)
  })
})

describe('H2 / H8 / H9 / M11 / M12 / M13 / M15 / M16 — behavior wiring', () => {
  it('marketplace renders the selectable YAML on clipboard failure', () => {
    expect(marketplaceTsx).toContain('<textarea')
    expect(marketplaceTsx).toContain('copyFailed')
    expect(read('src/client/marketplace/controller.ts')).toContain('copyFailedId')
  })

  it('three-state loading branches exist', () => {
    expect(usageTsx).toContain("list.phase === 'pending'")
    expect(read('src/client/settings/ShortcutsSection.tsx')).toContain("state.status === 'loading'")
    expect(appearanceTsx).toContain("state.status === 'loading'")
    expect(read('src/client/marketplace/controller.ts')).toContain('loading: true')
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
    expect(markdownNodeTsx).toContain('onError={() => setState(\'error\')}')
    expect(markdownNodeTsx).toContain('alt={alt}')
    expect(markdownNodeTsx).toContain('imageError')
  })

  it('marketplace selectors have accessible names and non-numeric option labels', () => {
    expect(marketplaceTsx).toContain("label={translator('sort')}")
    expect(marketplaceTsx).toContain("label={translator('limit')}")
    expect(marketplaceTsx).toContain("translator('limitOption', { n: count })")
  })

  it('timestamps are finite-guarded and formatted through Intl', () => {
    expect(markdownNodeTsx).toContain('Number.isFinite(time)')
    expect(markdownNodeTsx).toContain('Intl.DateTimeFormat')
  })

  it('the preview pill is a clickable exit and the settings opener uses the real UI entry', () => {
    expect(previewBarTsx).toContain('<button type="button" className={css.hint}')
    expect(previewCss).toContain('pointer-events: auto')
    const indexSource = read('src/client/index.ts')
    expect(indexSource).toContain("label.includes('账号')")
    expect(indexSource).toContain("[role=menu] [role=menuitem]")
    expect(indexSource).toContain("appearanceT('nav')")
  })
})

describe('M5 / M6 / M8 / L3 / L6 — data + lifecycle + dead code', () => {
  it('usage uses one window helper and Intl', () => {
    expect(usageSource).toContain('const cutoff = rangeStartMs(range, now)')
    expect(usageSource).toContain("new Intl.NumberFormat('en-US'")
    expect(usageTsx).toContain('rangeStartMs(range, now)')
    expect(usageTsx).toContain('new Intl.NumberFormat(undefined, { style: \'percent\'')
  })

  it('LiquidGlassPanel flushes on unmount, clears on reset and re-syncs with external values', () => {
    expect(lgPanelTsx).toContain('Unmount flush')
    expect(lgPanelTsx).toContain('clearPending')
    expect(lgPanelTsx).toContain('setDraft((current) => {')
  })

  it('stable keys replace title+time / URL / index keys', () => {
    expect(usageTsx).toContain('key={entry.id}')
    expect(marketplaceTsx).toContain('key={`${attempt.url}-${index}`}')
    expect(markdownNodeTsx).toContain('key={`${url}-${index}`}')
  })

  it('dead copy is wired or removed', () => {
    expect(usageSectionTsx).toContain("translator('intro')")
    expect(usageTsx).toContain("t('topEmpty')")
    expect(historyTsx).toContain('formatRelativeTime')
    expect(read('src/client/pin/pin-locales.ts')).not.toContain('pinHint')
    expect(usageCss).not.toContain('.heading')
  })
})

describe('G5 / G9 / G10 / G14 / G7 — material CSS/JS wiring', () => {
  it('the material disables the second full-screen #root blur and fixes the wallpaper', () => {
    expect(customCss).toMatch(/html\[data-dsu-lg='1'\] #root\s*\{[^}]*backdrop-filter: none/)
    expect(customCss).toMatch(/html\[data-dsu-lg='1'\] body\s*\{\s*background-attachment: scroll/)
  })

  it('the panel groups the knobs and shows material swatches', () => {
    expect(lgPanelTsx).toContain('LG_GROUPS')
    expect(lgPanelTsx).toContain("title: 'lgGroupMaterial'")
    expect(lgPanelTsx).toContain("title: 'lgGroupEdge'")
    expect(lgPanelTsx).toContain("title: 'lgGroupLight'")
    expect(lgPanelCss).toContain('.lgSwatch')
    expect(lgPanelCss).toContain("[data-preset='thick']")
  })

  it('new lens surfaces get their filter before the next paint, at most once per frame', () => {
    expect(liquidGlassTs).toContain('function sweepNewLensNodes')
    // A streaming transcript used to re-run the first-sight pass on every
    // mutation record; it is now coalesced into one rAF (still before paint).
    expect(liquidGlassTs).toMatch(/new MutationObserver\(\(\) => \{[\s\S]{0,240}requestAnimationFrame\(\(\) => \{[\s\S]{0,120}sweepNewLensNodes\(\)/)
  })
})

describe('U1 / U2 / U3 — global UI layer contract', () => {
  const globalCss = read('src/client/global-ui.module.css')
  const clientIndex = read('src/client/index.ts')

  it('ships through the client entry next to the theme sheet', () => {
    expect(clientIndex).toContain("import './custom.module.css'")
    expect(clientIndex).toContain("import './global-ui.module.css'")
  })

  it('stays behind the theme gate and never uses bare class selectors', () => {
    expect(globalCss).toContain("html[data-dsu-active='1']")
    // CSS Modules 会哈希裸类名：全局层只能靠属性选择器命中宿主类名。
    expect(globalCss).not.toMatch(/^\s*\.[a-zA-Z]/m)
  })

  it('drives every surface from the shared tokens', () => {
    for (const token of ['--dsu-ui-rim', '--dsu-ui-fill-1', '--dsu-ui-fill-2', '--dsu-ui-accent', '--dsu-ui-ease']) {
      expect(globalCss).toContain(token)
    }
    // 阴影不能用 light-dark()（它只返回颜色），必须按明暗两套赋值。
    expect(globalCss).not.toMatch(/--dsu-ui-shadow:\s*light-dark\(/)
  })

  it('skins only a `_card` class token, not every host class sharing its prefix', () => {
    // Agent-preset cards are Wsg8iW_card with sub-parts Wsg8iW_cardHead,
    // cardIdentity, cardDesc, cardFoot ... A bare [class*='_card'] matches
    // all of them and turns every sub-block into its own glass card.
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
    // The host header paints its ::before from --dsw-alias-bg-base. The theme
    // makes that token translucent for glass surfaces; scoped to the sticky
    // header, the paint must stay opaque in both schemes so cards scrolling
    // underneath do not show through the title and tabs.
    const anchor = globalCss.indexOf("[class*='_pageBar'][data-natural]")
    expect(anchor).toBeGreaterThan(-1)
    const block = globalCss.slice(globalCss.indexOf('{', anchor) + 1, globalCss.indexOf('}', anchor))
    expect(block).toMatch(/--dsw-alias-bg-base:\s*light-dark\(var\(--dsw-static-neutral-bluish-00\), var\(--dsw-static-neutral-bluish-950\)\)/)
    expect(block).not.toMatch(/overflow|visibility|opacity|display|clip|mask/)
  })

  it('feeds the embedded dsh-market sticky layers an opaque base through their own variables', () => {
    // dsh-market's embedded header and category bar are sticky below the host
    // bar and fall back to the same translucent --dsw-alias-bg-base. It exposes
    // --dshm-sticky-bg / --dshm-stuck-bg for overriding that paint; leave them
    // unset and cards scrolling underneath still show through both rows.
    const anchor = globalCss.indexOf("[data-dsh-market-plugins-tab='true']")
    expect(anchor).toBeGreaterThan(-1)
    const block = globalCss.slice(globalCss.indexOf('{', anchor) + 1, globalCss.indexOf('}', anchor))
    expect(block).toMatch(/--dshm-sticky-bg:\s*light-dark\(var\(--dsw-static-neutral-bluish-00\), var\(--dsw-static-neutral-bluish-950\)\)/)
    expect(block).toMatch(/--dshm-stuck-bg:\s*var\(--dshm-sticky-bg\)/)
    expect(block).not.toMatch(/overflow|visibility|opacity|display|clip|mask/)
  })
})
