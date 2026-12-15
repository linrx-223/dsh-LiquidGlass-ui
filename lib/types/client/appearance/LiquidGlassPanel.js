import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * The "液态玻璃" block of the 外观 settings section: master switch, material
 * presets, every material knob as a slider, and per-surface switches. Slider
 * drags preview through `previewLiquid` (CSS variables only) and persist
 * through `setLiquid` on a short debounce, so dragging stays smooth and the
 * remote settings service is not spammed.
 *
 * Moved here from 动效 (the material is a look, not a motion): it writes the
 * material fields straight to the settings scope, while the rest of this page
 * edits a draft — the controller keeps a draft preview on screen across those
 * writes (see controller.sync).
 */
import { useEffect, useRef, useState } from 'react';
import { LG_NUMBERS, LG_PRESETS, LG_SURFACES, } from "../liquid-glass/fields.js";
import { DshDropdown } from "../controls/Dropdown.js";
import { DshSwitch } from "../controls/Switch.js";
import { GlassSlider } from "../controls/glass/GlassSlider.js";
import { GlassAccordion, GlassButton } from "../controls/glass/GlassPrimitives.js";
import css from './LiquidGlassPanel.module.css';
/** Slider rows, in display order. */
const LG_SLIDERS = [
    { field: 'liquidGlassBase', min: 0, max: 100, step: 1, unit: '%', title: 'lgBaseTitle', desc: 'lgBaseDesc' },
    { field: 'liquidGlassFill', min: 0, max: 60, step: 1, unit: '%', title: 'lgFillTitle', desc: 'lgFillDesc' },
    { field: 'liquidGlassBlur', min: 0, max: 60, step: 1, unit: 'px', title: 'lgBlurTitle', desc: 'lgBlurDesc' },
    { field: 'liquidGlassSaturate', min: 100, max: 300, step: 5, unit: '%', title: 'lgSatTitle', desc: 'lgSatDesc' },
    { field: 'liquidGlassBrightness', min: 80, max: 140, step: 1, unit: '%', title: 'lgBrightTitle', desc: 'lgBrightDesc' },
    { field: 'liquidGlassRefractionHeight', min: 0, max: 48, step: 1, unit: 'px', title: 'lgRhTitle', desc: 'lgRhDesc' },
    { field: 'liquidGlassRefractionAmount', min: 0, max: 40, step: 1, unit: 'px', title: 'lgRaTitle', desc: 'lgRaDesc' },
    { field: 'liquidGlassDispersion', min: 0, max: 10, step: 1, unit: '', title: 'lgDispTitle', desc: 'lgDispDesc' },
    { field: 'liquidGlassRim', min: 0, max: 100, step: 1, unit: '%', title: 'lgRimTitle', desc: 'lgRimDesc' },
    { field: 'liquidGlassSheen', min: 0, max: 100, step: 1, unit: '%', title: 'lgSheenTitle', desc: 'lgSheenDesc' },
    { field: 'liquidGlassSheenSpeed', min: 4, max: 30, step: 1, unit: 's', title: 'lgSpeedTitle', desc: 'lgSpeedDesc' },
    { field: 'liquidGlassRadius', min: 8, max: 40, step: 1, unit: 'px', title: 'lgRadiusTitle', desc: 'lgRadiusDesc' },
    { field: 'liquidGlassShadow', min: 0, max: 100, step: 1, unit: '%', title: 'lgShadowTitle', desc: 'lgShadowDesc' },
];
/** Three display groups: material / edge / light (13 knobs no longer read as a debug table). */
const LG_GROUPS = [
    { key: 'material', title: 'lgGroupMaterial', fields: ['liquidGlassBase', 'liquidGlassFill', 'liquidGlassBlur', 'liquidGlassSaturate', 'liquidGlassBrightness'] },
    { key: 'edge', title: 'lgGroupEdge', fields: ['liquidGlassRefractionHeight', 'liquidGlassRefractionAmount', 'liquidGlassDispersion', 'liquidGlassRadius'] },
    { key: 'light', title: 'lgGroupLight', fields: ['liquidGlassRim', 'liquidGlassSheen', 'liquidGlassSheenSpeed', 'liquidGlassShadow'] },
];
const SLIDER_BY_FIELD = new Map(LG_SLIDERS.map(slider => [slider.field, slider]));
/** Preset label / description locale keys. */
const LG_PRESET_META = {
    clear: { label: 'lgPresetClear', desc: 'lgPresetClearDesc' },
    frosted: { label: 'lgPresetFrosted', desc: 'lgPresetFrostedDesc' },
    thick: { label: 'lgPresetThick', desc: 'lgPresetThickDesc' },
};
/** Render the liquid-glass settings block. */
export function LiquidGlassPanel({ liquid, setLiquid, previewLiquid, resetLiquid, applyLiquidPreset, t, }) {
    const [draft, setDraft] = useState({});
    const [failed, setFailed] = useState(false);
    const draftRef = useRef(draft);
    draftRef.current = draft;
    const timers = useRef({});
    /** Persist through the injected action and surface a rejected write. */
    const persist = (field, next) => {
        Promise.resolve(setLiquid(field, next)).then((ok) => {
            if (ok !== false)
                return;
            setFailed(true);
        }).catch(() => setFailed(true));
    };
    const runBulk = (task) => {
        Promise.resolve(task).then((ok) => {
            if (ok === false)
                setFailed(true);
        }).catch(() => setFailed(true));
    };
    /** Drop every pending debounce + staged override (reset / preset bundle). */
    const clearPending = () => {
        for (const timer of Object.values(timers.current))
            window.clearTimeout(timer);
        timers.current = {};
        setDraft({});
    };
    useEffect(() => () => {
        // Unmount flush: persist any debounced drag instead of losing it.
        const pending = { ...timers.current };
        timers.current = {};
        for (const [field, timer] of Object.entries(pending)) {
            window.clearTimeout(timer);
            const next = draftRef.current[field];
            if (next !== undefined)
                void Promise.resolve(setLiquid(field, next)).catch(() => { });
        }
    }, []);
    // External values changed (reset / preset / settings reload): drop stale
    // staged values once the external field matches what was last written.
    useEffect(() => {
        setDraft((current) => {
            let changed = false;
            const next = { ...current };
            for (const field of Object.keys(current)) {
                const external = liquid?.[field];
                if (external === current[field] && !(field in timers.current)) {
                    delete next[field];
                    changed = true;
                }
            }
            return changed ? next : current;
        });
    }, [liquid]);
    const value = (field, fallback) => {
        if (field in draft)
            return draft[field];
        const current = liquid?.[field];
        return current === undefined || current === null ? fallback : current;
    };
    const push = (field, next, immediate = false) => {
        setDraft((current) => {
            return { ...current, [field]: next };
        });
        previewLiquid(field, next);
        const pending = timers.current[field];
        if (pending !== undefined)
            window.clearTimeout(pending);
        timers.current[field] = window.setTimeout(() => {
            delete timers.current[field];
            persist(field, next);
        }, immediate ? 0 : 240);
    };
    const enabled = value('liquidGlassEnabled', false) === true;
    const row = (className, title, desc, control, key) => (_jsxs("div", { className: className, children: [_jsxs("div", { className: css.rowText, children: [_jsx("div", { className: css.title, children: t(title) }), _jsx("div", { className: css.desc, children: t(desc) })] }), control] }, key));
    return (_jsxs(GlassAccordion, { title: t('lgTitle'), defaultOpen: true, className: css.lgSection, children: [_jsx("p", { className: css.intro, children: t('lgIntro') }), failed ? _jsx("p", { className: css.lgError, role: "alert", children: t('lgSaveFailed') }) : null, row(`${css.row} ${css.rowDivider}`, 'lgToggleTitle', 'lgToggleDesc', (_jsx(DshSwitch, { checked: enabled, onChange: next => push('liquidGlassEnabled', next, true), label: t('lgToggleTitle') }))), row(`${css.row} ${css.rowDivider} ${enabled ? '' : css.rowDisabled}`, 'lgPresetTitle', 'lgPresetDesc', (_jsx("div", { className: css.presets, role: "group", "aria-label": t('lgPresetTitle'), children: LG_PRESETS.map((preset) => {
                    const meta = LG_PRESET_META[preset.id];
                    return (_jsxs(GlassButton, { size: "sm", variant: "quiet", disabled: !enabled, title: t(meta.desc), onClick: () => { clearPending(); runBulk(applyLiquidPreset(preset.id)); }, children: [_jsx("span", { className: css.lgSwatch, "data-preset": preset.id, "aria-hidden": true }), t(meta.label)] }, preset.id));
                }) }))), _jsxs("div", { className: enabled ? '' : css.lgDim, children: [LG_GROUPS.map((group) => (_jsxs("div", { className: css.lgGroup, children: [_jsx("div", { className: css.lgGroupTitle, children: t(group.title) }), group.fields.map((field) => {
                                const slider = SLIDER_BY_FIELD.get(field);
                                if (slider === undefined)
                                    return null;
                                const current = Number(value(slider.field, LG_NUMBERS[slider.field][2]));
                                return row(css.lgSliderRow, slider.title, slider.desc, (_jsxs("div", { className: css.lgControl, children: [_jsx(GlassSlider, { className: css.lgRange, min: slider.min, max: slider.max, step: slider.step, disabled: !enabled, showValue: false, ariaLabel: t(slider.title), value: current, onChange: next => push(slider.field, next) }), _jsx("span", { className: css.lgValue, children: current }), slider.unit !== '' ? _jsx("span", { className: css.lgUnit, children: slider.unit }) : null] })), slider.field);
                            }), group.key === 'light' ? row(css.lgSliderRow, 'lgDepthTitle', 'lgDepthDesc', (_jsx(DshSwitch, { checked: value('liquidGlassDepth', true) !== false, onChange: next => push('liquidGlassDepth', next, true), label: t('lgDepthTitle'), disabled: !enabled })), 'depth') : null] }, group.key))), row(css.lgSliderRow, 'lgSurfacesTitle', 'lgSurfacesDesc', (_jsx(DshDropdown, { multiple: true, label: t('lgSurfacesTitle'), values: LG_SURFACES.filter(surface => value(surface.field, surface.defaultOn) === true).map(surface => surface.key), options: LG_SURFACES.map(surface => ({
                            id: surface.key,
                            label: t(`lgSurface_${surface.key}`),
                        })), onToggle: (key) => {
                            const surface = LG_SURFACES.find(entry => entry.key === key);
                            if (surface === undefined)
                                return;
                            push(surface.field, value(surface.field, surface.defaultOn) !== true, true);
                        }, disabled: !enabled, className: css.surfaceSelect }))), _jsx("p", { className: css.lgNote, children: t('lgNote') })] }), row(`${css.row} ${css.rowDivider}`, 'lgResetTitle', 'lgResetDesc', (_jsx(GlassButton, { size: "sm", variant: "ghost", onClick: () => { clearPending(); runBulk(resetLiquid()); }, children: t('lgReset') })))] }));
}
//# sourceMappingURL=LiquidGlassPanel.js.map