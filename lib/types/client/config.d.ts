import { type LiquidGlassConfig } from './liquid-glass/fields.ts';
import type { ModelShortcut, PluginFeature } from '../shared.ts';
/** One user-customizable keybinding (key-combo spec; '' = default behavior). */
export interface ShortcutConfig {
    /** Start a new conversation. */
    newConversation: string;
    /** Cycle to the next model in the session's catalog. */
    switchModel: string;
    /** Cycle the model's reasoning effort (off → high → max → …). */
    cycleThinking: string;
    /** Composer send gesture (native default: Enter). */
    sendMessage: string;
    /** Composer newline gesture (native default: Shift+Enter). */
    newline: string;
    /** Toggle the app-usage panel (default: Mod+Alt+U). */
    usagePanel: string;
    /** Workspace the new-conversation shortcut opens in ('' = current/recent). */
    defaultWorkspace: string;
    /** One-to-one model shortcuts: each combo jumps to its specific model. */
    modelShortcuts: ModelShortcut[];
}
/**
 * Shipped shortcut defaults. The composer gestures default to their native
 * forms (Enter sends, Shift+Enter newlines), so an unconfigured profile is
 * byte-for-byte identical to the stock composer; the plugin-only usage-panel
 * binding ships OFF so a fresh install changes nothing until the user opts in.
 */
export { SHORTCUT_ACTIONS } from './shortcuts.ts';
export declare const SHORTCUT_DEFAULTS: ShortcutConfig;
/** Every knob the plugin understands. */
export interface CustomThemeConfig extends LiquidGlassConfig {
    /** Preset id from presets.ts ('' = none; preset fields merge under explicit config). */
    preset: string;
    /** Accent color; the whole deepseek ramp is derived from it. */
    accent: string;
    /** Interface font stack override (empty = theme default). */
    fontFamily: string;
    /** Code-font stack override (empty = theme default; pairs with fontFamily). */
    codeFontFamily: string;
    /** Whole-UI font scale, 0.9–1.1 in 0.05 steps (1 = stock size). */
    fontScale: number;
    /** Raw CSS appended verbatim (escape hatch for personal tweaks). */
    customCss: string;
    /** Extra CSS custom properties written onto <html> (escape hatch). */
    customVars: Record<string, string>;
    /** User-customizable keyboard shortcuts ('' disables an action). */
    shortcuts: ShortcutConfig;
    /**
     * Feature whitelist: which independently selectable features to mount.
     * Absent or empty = every feature (backward compatible); present = only
     * the listed features register. Loader-level selection, not a theme knob.
     */
    features?: readonly PluginFeature[];
}
/** Shipped defaults: deliberately neutral — stock blue accent, stock fonts,
 * liquid glass off. Out of the box the plugin changes nothing. */
export declare const DEFAULTS: CustomThemeConfig;
/** Clamp a number into [lo, hi], falling back when absent/non-finite. */
export declare const clampNumber: (value: unknown, lo: number, hi: number, fallback: number) => number;
/** Trim a string, returning the fallback when empty/non-string. */
export declare const cleanString: (value: unknown, fallback: string) => string;
/** Coerce a shortcuts config: unknown entries dropped, strings trimmed, missing → defaults. */
export declare function normalizeShortcuts(value: unknown): ShortcutConfig;
/**
 * Resolve the enabled feature set from the loader config. The `features`
 * field is a whitelist: absent or empty means every feature mounts (backward
 * compatible); present means only the listed features register. Unknown ids
 * are dropped. Pure: no DOM access, fully unit-testable.
 * @param raw - the profile-level plugin config.
 * @returns the set of features to mount.
 */
export declare function resolveFeatures(raw: {
    readonly features?: readonly PluginFeature[] | undefined;
} | undefined): Set<PluginFeature>;
/**
 * Merge DEFAULTS ← preset ← explicit config, then coerce/clamp every field.
 * Pure: no DOM access, fully unit-testable.
 * @param raw - profile-level plugin config (may be partial / malformed).
 * @param preset - resolved preset partial (undefined when no preset matched).
 * @returns a normalized config ready for the applier.
 */
export declare function normalizeConfig(raw: Partial<CustomThemeConfig> | undefined, preset: Partial<CustomThemeConfig> | undefined): CustomThemeConfig;
/** All supported knob names (drives docs and future settings UI). */
export declare const CONFIG_KEYS: readonly (keyof CustomThemeConfig)[];
//# sourceMappingURL=config.d.ts.map