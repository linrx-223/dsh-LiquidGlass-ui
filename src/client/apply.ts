/**
 * Applier: turns a normalized `CustomThemeConfig` into DOM effects.
 *
 * - Writes `--dsu-*` custom properties on <html> (consumed by
 *   custom.module.css and global-ui.module.css).
 * - Injects a `<style id="dsu-custom">` with the user's `customCss` escape
 *   hatch (kept in sync on re-apply).
 * - Writes `customVars` as extra custom properties.
 *
 * The theme override set (accent ramp, fonts) is gated behind
 * `html[data-dsu-active]`; the gate is removed when the config is fully
 * neutral (stock accent, stock fonts, no liquid glass), so an unconfigured
 * profile is byte-for-byte identical to the stock UI.
 */
import type { CustomThemeConfig } from './config.ts'
import { cleanString, DEFAULTS } from './config.ts'
import { applyLiquidGlass, disableLiquidGlass } from './liquid-glass/liquid-glass.ts'

const CUSTOM_STYLE_ID = 'dsh-ui-custom-css'

/**
 * True when the normalized config overrides nothing — the exact stock look.
 * The applier drops the theme gate then, so an unconfigured profile is
 * byte-for-byte identical to the stock UI (the "zero changes out of the box"
 * contract).
 */
const isNeutralConfig = (config: CustomThemeConfig): boolean =>
  config.accent === DEFAULTS.accent
  && config.fontFamily === DEFAULTS.fontFamily
  && config.codeFontFamily === DEFAULTS.codeFontFamily
  && config.fontScale === DEFAULTS.fontScale
  && config.customCss === DEFAULTS.customCss
  && Object.keys(config.customVars).length === 0
  && config.liquidGlassEnabled === DEFAULTS.liquidGlassEnabled

/**
 * Apply the normalized config to the document.
 * @param config - normalized config from normalizeConfig().
 */
export function applyConfig(config: CustomThemeConfig): void {
  const root = document.documentElement
  if (isNeutralConfig(config)) {
    // Nothing to override: drop the gate so every override disappears.
    root.removeAttribute('data-dsu-active')
    document.getElementById(CUSTOM_STYLE_ID)?.remove()
    disableLiquidGlass()
    return
  }
  root.setAttribute('data-dsu-active', '1')

  const set = (name: string, value: string): void => {
    if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value)
  }
  set('--dsu-accent', cleanString(config.accent, '#4176e6'))
  const font = cleanString(config.fontFamily, '')
  if (font !== '') set('--dsu-font', font)
  else root.style.removeProperty('--dsu-font')
  const codeFont = cleanString(config.codeFontFamily, '')
  if (codeFont !== '') set('--dsu-code-font', codeFont)
  else root.style.removeProperty('--dsu-code-font')
  // Whole-UI font scale: only written when it differs from 1 (the stylesheet
  // falls back to zoom: 1 = stock size).
  if (config.fontScale !== 1) set('--dsu-font-scale', String(config.fontScale))
  else root.style.removeProperty('--dsu-font-scale')

  // customVars: write each entry ('' removes the property).
  for (const [key, value] of Object.entries(config.customVars)) {
    if (value === '') root.style.removeProperty(key)
    else set(key, value)
  }

  // Liquid glass owns the selected surfaces' material; it is applied last so
  // it can override the surface alphas written by the stylesheet.
  applyLiquidGlass(config)

  // customCss: a single plugin-owned style tag, kept in sync.
  let style = document.getElementById(CUSTOM_STYLE_ID) as HTMLStyleElement | null
  if (config.customCss !== '') {
    if (style === null) {
      style = document.createElement('style')
      style.id = CUSTOM_STYLE_ID
      style.dataset.plugin = 'dsh-LiquidGlass-ui'
      document.head.appendChild(style)
    }
    style.textContent = config.customCss
  } else {
    style?.remove()
  }
}
