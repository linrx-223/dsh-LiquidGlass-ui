/**
 * Theme config model + normalization pipeline for the ui-custom plugin.
 *
 * The pipeline is: `DEFAULTS` ← preset (presets.ts) ← profile `config`
 * (explicit user values always win), then every field is coerced and clamped
 * into a `CustomThemeConfig` the applier can trust. Keeping normalization
 * here (pure, DOM-free) makes it unit-testable and gives GitHub users a
 * single documented contract for what each knob accepts.
 */
import { SHORTCUT_ACTIONS } from './shortcuts.ts'
import { LIQUID_GLASS_DEFAULTS, normalizeLiquidGlass, type LiquidGlassConfig } from './liquid-glass/fields.ts'
import type { ModelShortcut, PluginFeature } from '../shared.ts'
import { FEATURES } from '../shared.ts'

/** One user-customizable keybinding (key-combo spec; '' = default behavior). */
export interface ShortcutConfig {
  /** Start a new conversation. */
  newConversation: string
  /** Cycle to the next model in the session's catalog. */
  switchModel: string
  /** Cycle the model's reasoning effort (off → high → max → …). */
  cycleThinking: string
  /** Composer send gesture (native default: Enter). */
  sendMessage: string
  /** Composer newline gesture (native default: Shift+Enter). */
  newline: string
  /** Toggle the app-usage panel (default: Mod+Alt+U). */
  usagePanel: string
  /** Workspace the new-conversation shortcut opens in ('' = current/recent). */
  defaultWorkspace: string
  /** One-to-one model shortcuts: each combo jumps to its specific model. */
  modelShortcuts: ModelShortcut[]
}

/**
 * Shipped shortcut defaults. The composer gestures default to their native
 * forms (Enter sends, Shift+Enter newlines), so an unconfigured profile is
 * byte-for-byte identical to the stock composer; the plugin-only usage-panel
 * binding ships OFF so a fresh install changes nothing until the user opts in.
 */
export { SHORTCUT_ACTIONS } from './shortcuts.ts'

export const SHORTCUT_DEFAULTS: ShortcutConfig = {
  newConversation: '',
  switchModel: '',
  cycleThinking: '',
  sendMessage: 'Enter',
  newline: 'Shift+Enter',
  usagePanel: '',
  defaultWorkspace: '',
  modelShortcuts: [],
}

/** Every knob the plugin understands. */
export interface CustomThemeConfig extends LiquidGlassConfig {
  /** Preset id from presets.ts ('' = none; preset fields merge under explicit config). */
  preset: string
  /** Accent color; the whole deepseek ramp is derived from it. */
  accent: string
  /** Interface font stack override (empty = theme default). */
  fontFamily: string
  /** Code-font stack override (empty = theme default; pairs with fontFamily). */
  codeFontFamily: string
  /** Whole-UI font scale, 0.9–1.1 in 0.05 steps (1 = stock size). */
  fontScale: number
  /** Raw CSS appended verbatim (escape hatch for personal tweaks). */
  customCss: string
  /** Extra CSS custom properties written onto <html> (escape hatch). */
  customVars: Record<string, string>
  /** User-customizable keyboard shortcuts ('' disables an action). */
  shortcuts: ShortcutConfig
  /**
   * Feature whitelist: which independently selectable features to mount.
   * Absent or empty = every feature (backward compatible); present = only
   * the listed features register. Loader-level selection, not a theme knob.
   */
  features?: readonly PluginFeature[]
}

/** Shipped defaults: deliberately neutral — stock blue accent, stock fonts,
 * liquid glass off. Out of the box the plugin changes nothing. */
export const DEFAULTS: CustomThemeConfig = {
  ...LIQUID_GLASS_DEFAULTS,
  preset: '',
  accent: '#4176e6',
  fontFamily: '',
  codeFontFamily: '',
  fontScale: 1,
  customCss: '',
  customVars: {},
  shortcuts: { ...SHORTCUT_DEFAULTS },
}

/** Clamp a number into [lo, hi], falling back when absent/non-finite. */
export const clampNumber = (value: unknown, lo: number, hi: number, fallback: number): number => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback
  return Math.min(hi, Math.max(lo, n))
}

/** Trim a string, returning the fallback when empty/non-string. */
export const cleanString = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback

const toVars = (value: unknown): Record<string, string> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {}
  const out: Record<string, string> = {}
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw === 'string' || typeof raw === 'number') out[key] = String(raw)
  }
  return out
}

/** Coerce a shortcuts config: unknown entries dropped, strings trimmed, missing → defaults. */
export function normalizeShortcuts(value: unknown): ShortcutConfig {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<ShortcutConfig>
  const out = { ...SHORTCUT_DEFAULTS }
  for (const action of SHORTCUT_ACTIONS) {
    out[action] = typeof raw[action] === 'string' ? raw[action].trim() : out[action]
  }
  out.defaultWorkspace = typeof raw.defaultWorkspace === 'string' ? raw.defaultWorkspace.trim() : ''
  const modelShortcuts = Array.isArray(raw.modelShortcuts) ? raw.modelShortcuts : []
  out.modelShortcuts = modelShortcuts
    .filter((entry): entry is ModelShortcut =>
      typeof entry === 'object' && entry !== null
      && typeof entry.combo === 'string' && typeof entry.provider === 'string' && typeof entry.model === 'string')
    .map(entry => ({
      combo: entry.combo.trim(),
      provider: entry.provider.trim(),
      model: entry.model.trim(),
    }))
    .filter(entry => entry.combo !== '' && entry.provider !== '' && entry.model !== '')
  return out
}

/**
 * Resolve the enabled feature set from the loader config. The `features`
 * field is a whitelist: absent or empty means every feature mounts (backward
 * compatible); present means only the listed features register. Unknown ids
 * are dropped. Pure: no DOM access, fully unit-testable.
 * @param raw - the profile-level plugin config.
 * @returns the set of features to mount.
 */
export function resolveFeatures(raw: { readonly features?: readonly PluginFeature[] | undefined } | undefined): Set<PluginFeature> {
  const list = raw?.features
  if (!Array.isArray(list) || list.length === 0) return new Set([...FEATURES])
  return new Set(list.filter((id): id is PluginFeature => (FEATURES as readonly string[]).includes(id)))
}

/**
 * Merge DEFAULTS ← preset ← explicit config, then coerce/clamp every field.
 * Pure: no DOM access, fully unit-testable.
 * @param raw - profile-level plugin config (may be partial / malformed).
 * @param preset - resolved preset partial (undefined when no preset matched).
 * @returns a normalized config ready for the applier.
 */
export function normalizeConfig(
  raw: Partial<CustomThemeConfig> | undefined,
  preset: Partial<CustomThemeConfig> | undefined,
): CustomThemeConfig {
  const merged = { ...DEFAULTS, ...preset, ...raw }
  return {
    preset: cleanString(merged.preset, DEFAULTS.preset),
    accent: cleanString(merged.accent, DEFAULTS.accent),
    fontFamily: typeof merged.fontFamily === 'string' ? merged.fontFamily.trim() : '',
    codeFontFamily: typeof merged.codeFontFamily === 'string' ? merged.codeFontFamily.trim() : '',
    // Whole-UI font scale: clamp to 0.9–1.1 and snap to 0.05 steps (1 = stock).
    fontScale: Math.round(clampNumber(merged.fontScale, 0.9, 1.1, DEFAULTS.fontScale) * 20) / 20,
    customCss: typeof merged.customCss === 'string' ? merged.customCss : '',
    customVars: toVars(merged.customVars),
    ...normalizeLiquidGlass(merged),
    shortcuts: normalizeShortcuts(merged.shortcuts),
  }
}

/** All supported knob names (drives docs and future settings UI). */
export const CONFIG_KEYS: readonly (keyof CustomThemeConfig)[] = [
  'preset', 'accent', 'fontFamily', 'codeFontFamily', 'fontScale',
  'customCss', 'customVars', 'shortcuts',
]
