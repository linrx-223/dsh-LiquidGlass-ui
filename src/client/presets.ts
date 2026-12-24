/**
 * Theme preset registry: named accent colors.
 *
 * Presets are the plugin's light extension surface: adding a color is one
 * entry here. The appearance page shows their accents as one-click swatches,
 * and `preset: '<id>'` in the profile row still resolves through
 * `resolvePreset`; any explicit `accent` still overrides the preset.
 */
import type { CustomThemeConfig } from './config.ts'

/** One preset id (drives the locale key shape). */
export type ThemePresetId = 'ink-teal' | 'ink-blue' | 'dusty-rose' | 'apricot-gold' | 'mist-gray' | 'ink-violet'

/** Locale key for a preset's name (see appearance-locales). */
export type PresetCopyKey = `preset.${ThemePresetId}.name`

/** One named preset. */
export interface ThemePreset {
  /** Stable id used in config (`preset: '<id>'`). */
  id: ThemePresetId
  /** Locale key of the short display name. */
  nameKey: PresetCopyKey
  /** Accent hex shown in the swatch row. */
  accent: string
  /** Partial config overlaid on DEFAULTS. */
  config: Partial<CustomThemeConfig>
}

const preset = (id: ThemePresetId, accent: string): ThemePreset => ({
  id,
  nameKey: `preset.${id}.name`,
  accent,
  config: { accent },
})

/** 黛青 — jade teal. */
const INK_TEAL = preset('ink-teal', '#1e8f7e')
/** 黛蓝 — deep ink blue. */
const INK_BLUE = preset('ink-blue', '#3f63d8')
/** 藕荷 — dusty lotus rose. */
const DUSTY_ROSE = preset('dusty-rose', '#c2788f')
/** 杏金 — apricot gold. */
const APRICOT_GOLD = preset('apricot-gold', '#c0863c')
/** 雾灰 — cool slate mist. */
const MIST_GRAY = preset('mist-gray', '#64728e')
/** 墨紫 — ink violet. */
const INK_VIOLET = preset('ink-violet', '#8268c4')

/** All shipped presets, in display order. */
export const PRESETS: readonly ThemePreset[] = [
  INK_TEAL, INK_BLUE, DUSTY_ROSE, APRICOT_GOLD, MIST_GRAY, INK_VIOLET,
]

/** Id → preset lookup. */
export const PRESET_MAP: ReadonlyMap<string, ThemePreset> = new Map(PRESETS.map((entry) => [entry.id, entry]))

/**
 * Resolve a preset id to its partial config.
 * @param id - preset id ('' or unknown ids resolve to undefined).
 * @returns the preset's partial config, or undefined.
 */
export function resolvePreset(id: string | undefined): Partial<CustomThemeConfig> | undefined {
  if (id === undefined || id === '') return undefined
  return PRESET_MAP.get(id)?.config
}
