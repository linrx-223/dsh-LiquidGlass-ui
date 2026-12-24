const preset = (id, accent) => ({
    id,
    nameKey: `preset.${id}.name`,
    accent,
    config: { accent },
});
/** 黛青 — jade teal. */
const INK_TEAL = preset('ink-teal', '#1e8f7e');
/** 黛蓝 — deep ink blue. */
const INK_BLUE = preset('ink-blue', '#3f63d8');
/** 藕荷 — dusty lotus rose. */
const DUSTY_ROSE = preset('dusty-rose', '#c2788f');
/** 杏金 — apricot gold. */
const APRICOT_GOLD = preset('apricot-gold', '#c0863c');
/** 雾灰 — cool slate mist. */
const MIST_GRAY = preset('mist-gray', '#64728e');
/** 墨紫 — ink violet. */
const INK_VIOLET = preset('ink-violet', '#8268c4');
/** All shipped presets, in display order. */
export const PRESETS = [
    INK_TEAL, INK_BLUE, DUSTY_ROSE, APRICOT_GOLD, MIST_GRAY, INK_VIOLET,
];
/** Id → preset lookup. */
export const PRESET_MAP = new Map(PRESETS.map((entry) => [entry.id, entry]));
/**
 * Resolve a preset id to its partial config.
 * @param id - preset id ('' or unknown ids resolve to undefined).
 * @returns the preset's partial config, or undefined.
 */
export function resolvePreset(id) {
    if (id === undefined || id === '')
        return undefined;
    return PRESET_MAP.get(id)?.config;
}
//# sourceMappingURL=presets.js.map