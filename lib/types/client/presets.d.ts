/**
 * Theme preset registry: named accent colors.
 *
 * Presets are the plugin's light extension surface: adding a color is one
 * entry here. The appearance page shows their accents as one-click swatches,
 * and `preset: '<id>'` in the profile row still resolves through
 * `resolvePreset`; any explicit `accent` still overrides the preset.
 */
import type { CustomThemeConfig } from './config.ts';
/** One preset id (drives the locale key shape). */
export type ThemePresetId = 'ink-teal' | 'ink-blue' | 'dusty-rose' | 'apricot-gold' | 'mist-gray' | 'ink-violet';
/** Locale key for a preset's name (see appearance-locales). */
export type PresetCopyKey = `preset.${ThemePresetId}.name`;
/** One named preset. */
export interface ThemePreset {
    /** Stable id used in config (`preset: '<id>'`). */
    id: ThemePresetId;
    /** Locale key of the short display name. */
    nameKey: PresetCopyKey;
    /** Accent hex shown in the swatch row. */
    accent: string;
    /** Partial config overlaid on DEFAULTS. */
    config: Partial<CustomThemeConfig>;
}
/** All shipped presets, in display order. */
export declare const PRESETS: readonly ThemePreset[];
/** Id → preset lookup. */
export declare const PRESET_MAP: ReadonlyMap<string, ThemePreset>;
/**
 * Resolve a preset id to its partial config.
 * @param id - preset id ('' or unknown ids resolve to undefined).
 * @returns the preset's partial config, or undefined.
 */
export declare function resolvePreset(id: string | undefined): Partial<CustomThemeConfig> | undefined;
//# sourceMappingURL=presets.d.ts.map