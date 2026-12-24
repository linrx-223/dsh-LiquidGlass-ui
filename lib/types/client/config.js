/**
 * Theme config model + normalization pipeline for the ui-custom plugin.
 *
 * The pipeline is: `DEFAULTS` ← preset (presets.ts) ← profile `config`
 * (explicit user values always win), then every field is coerced and clamped
 * into a `CustomThemeConfig` the applier can trust. Keeping normalization
 * here (pure, DOM-free) makes it unit-testable and gives GitHub users a
 * single documented contract for what each knob accepts.
 */
import { SHORTCUT_ACTIONS } from "./shortcuts.js";
import { LIQUID_GLASS_DEFAULTS, normalizeLiquidGlass } from "./liquid-glass/fields.js";
import { FEATURES } from "../shared.js";
/**
 * Shipped shortcut defaults. The composer gestures default to their native
 * forms (Enter sends, Shift+Enter newlines), so an unconfigured profile is
 * byte-for-byte identical to the stock composer; the plugin-only usage-panel
 * binding ships OFF so a fresh install changes nothing until the user opts in.
 */
export { SHORTCUT_ACTIONS } from "./shortcuts.js";
export const SHORTCUT_DEFAULTS = {
    newConversation: '',
    switchModel: '',
    cycleThinking: '',
    sendMessage: 'Enter',
    newline: 'Shift+Enter',
    usagePanel: '',
    defaultWorkspace: '',
    modelShortcuts: [],
};
/** Shipped defaults: deliberately neutral — stock blue accent, stock fonts,
 * liquid glass off. Out of the box the plugin changes nothing. */
export const DEFAULTS = {
    ...LIQUID_GLASS_DEFAULTS,
    preset: '',
    accent: '#4176e6',
    fontFamily: '',
    codeFontFamily: '',
    fontScale: 1,
    customCss: '',
    customVars: {},
    shortcuts: { ...SHORTCUT_DEFAULTS },
};
/** Clamp a number into [lo, hi], falling back when absent/non-finite. */
export const clampNumber = (value, lo, hi, fallback) => {
    const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
    return Math.min(hi, Math.max(lo, n));
};
/** Trim a string, returning the fallback when empty/non-string. */
export const cleanString = (value, fallback) => typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
const toVars = (value) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value))
        return {};
    const out = {};
    for (const [key, raw] of Object.entries(value)) {
        if (typeof raw === 'string' || typeof raw === 'number')
            out[key] = String(raw);
    }
    return out;
};
/** Coerce a shortcuts config: unknown entries dropped, strings trimmed, missing → defaults. */
export function normalizeShortcuts(value) {
    const raw = (typeof value === 'object' && value !== null ? value : {});
    const out = { ...SHORTCUT_DEFAULTS };
    for (const action of SHORTCUT_ACTIONS) {
        out[action] = typeof raw[action] === 'string' ? raw[action].trim() : out[action];
    }
    out.defaultWorkspace = typeof raw.defaultWorkspace === 'string' ? raw.defaultWorkspace.trim() : '';
    const modelShortcuts = Array.isArray(raw.modelShortcuts) ? raw.modelShortcuts : [];
    out.modelShortcuts = modelShortcuts
        .filter((entry) => typeof entry === 'object' && entry !== null
        && typeof entry.combo === 'string' && typeof entry.provider === 'string' && typeof entry.model === 'string')
        .map(entry => ({
        combo: entry.combo.trim(),
        provider: entry.provider.trim(),
        model: entry.model.trim(),
    }))
        .filter(entry => entry.combo !== '' && entry.provider !== '' && entry.model !== '');
    return out;
}
/**
 * Resolve the enabled feature set from the loader config. The `features`
 * field is a whitelist: absent or empty means every feature mounts (backward
 * compatible); present means only the listed features register. Unknown ids
 * are dropped. Pure: no DOM access, fully unit-testable.
 * @param raw - the profile-level plugin config.
 * @returns the set of features to mount.
 */
export function resolveFeatures(raw) {
    const list = raw?.features;
    if (!Array.isArray(list) || list.length === 0)
        return new Set([...FEATURES]);
    return new Set(list.filter((id) => FEATURES.includes(id)));
}
/**
 * Merge DEFAULTS ← preset ← explicit config, then coerce/clamp every field.
 * Pure: no DOM access, fully unit-testable.
 * @param raw - profile-level plugin config (may be partial / malformed).
 * @param preset - resolved preset partial (undefined when no preset matched).
 * @returns a normalized config ready for the applier.
 */
export function normalizeConfig(raw, preset) {
    const merged = { ...DEFAULTS, ...preset, ...raw };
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
    };
}
/** All supported knob names (drives docs and future settings UI). */
export const CONFIG_KEYS = [
    'preset', 'accent', 'fontFamily', 'codeFontFamily', 'fontScale',
    'customCss', 'customVars', 'shortcuts',
];
//# sourceMappingURL=config.js.map