import { LG_FIELDS, normalizeLiquidGlass } from "./liquid-glass/fields.js";
/** The material fields the section actually carries (absent ones stay absent). */
function presentLiquidGlass(section) {
    const out = {};
    for (const field of LG_FIELDS) {
        const value = section[field];
        if (value !== undefined)
            out[field] = value;
    }
    return out;
}
/**
 * Merge a theme section over the normalized loader config.
 * @param normalized - the loader-layer normalized config (fallback).
 * @param section - the settings scope's resolved theme section.
 * @returns the effective config the applier should render.
 */
export function configFromThemeSection(normalized, section) {
    if (section === undefined)
        return normalized;
    // String knobs treat an empty section value as "no override" (falls back to
    // the loader layer): clearing a font stack must revert to the loader value,
    // never silently break the stock stack.
    const stringField = (value, fallback) => value !== undefined && value !== '' ? value : fallback;
    return {
        ...normalized,
        accent: stringField(section.accent, normalized.accent),
        fontFamily: stringField(section.fontFamily, normalized.fontFamily),
        codeFontFamily: stringField(section.codeFontFamily, normalized.codeFontFamily),
        fontScale: section.fontScale ?? normalized.fontScale,
        // Material knobs live in the same settings document as the theme fields.
        // A knob the section leaves absent falls back to the loader layer like
        // every other field.
        ...normalizeLiquidGlass({ ...normalized, ...presentLiquidGlass(section) }),
    };
}
//# sourceMappingURL=theme-section.js.map