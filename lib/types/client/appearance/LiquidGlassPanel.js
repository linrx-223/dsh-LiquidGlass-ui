import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * The 液态玻璃 card of the appearance page: master switch, one 通透度 slider
 * and a collapsed 高级调节 disclosure (blur, refraction, radius, shadow and
 * the five surfaces). Slider drags preview through `previewLiquid` (CSS
 * variables only) and persist through `setLiquid` after a short debounce, so
 * dragging stays smooth and the remote settings service is not spammed.
 */
import { useEffect, useMemo, useState } from 'react';
import { LG_NUMBERS, LG_SURFACES, } from "../liquid-glass/fields.js";
import { DshSwitch } from "../controls/Switch.js";
import { GlassSlider } from "../controls/glass/GlassSlider.js";
import { GlassCard, GlassSegmented } from "../controls/glass/GlassPrimitives.js";
import { useDebouncedWrites } from "./useDebouncedWrites.js";
import css from './LiquidGlassPanel.module.css';
const TRANSPARENCY = {
    field: 'liquidGlassBase',
    title: 'lgTransparencyTitle',
    desc: 'lgTransparencyDesc',
    min: LG_NUMBERS.liquidGlassBase[0],
    max: LG_NUMBERS.liquidGlassBase[1],
    step: 1,
    unit: '%',
};
const ADVANCED_SLIDERS = [
    { field: 'liquidGlassBlur', title: 'lgBlurTitle', desc: 'lgBlurDesc', min: LG_NUMBERS.liquidGlassBlur[0], max: LG_NUMBERS.liquidGlassBlur[1], step: 1, unit: 'px' },
    { field: 'liquidGlassRefractionAmount', title: 'lgRefractionTitle', desc: 'lgRefractionDesc', min: LG_NUMBERS.liquidGlassRefractionAmount[0], max: LG_NUMBERS.liquidGlassRefractionAmount[1], step: 1, unit: '' },
    { field: 'liquidGlassRadius', title: 'lgRadiusTitle', desc: 'lgRadiusDesc', min: LG_NUMBERS.liquidGlassRadius[0], max: LG_NUMBERS.liquidGlassRadius[1], step: 1, unit: 'px' },
    { field: 'liquidGlassShadow', title: 'lgShadowTitle', desc: 'lgShadowDesc', min: LG_NUMBERS.liquidGlassShadow[0], max: LG_NUMBERS.liquidGlassShadow[1], step: 1, unit: '%' },
];
const EMPTY = {};
/** The 玻璃材质 switch order matches the reference home page: 磨砂 / 液态 / 混合. */
const MATERIAL_ORDER = ['frosted', 'liquid', 'hybrid'];
const MATERIAL_LABEL = {
    liquid: 'lgMaterialLiquid',
    frosted: 'lgMaterialFrosted',
    hybrid: 'lgMaterialHybrid',
};
/** Render the liquid-glass settings card. */
export function LiquidGlassPanel({ liquid, setLiquid, previewLiquid, writable, onResult, resetSignal = 0, t, }) {
    const [advancedOpen, setAdvancedOpen] = useState(false);
    const values = useMemo(() => (liquid ?? EMPTY), [liquid]);
    const writes = useDebouncedWrites({
        values,
        persist: (field, next) => setLiquid(field, next),
        preview: (field, next) => { previewLiquid(field, next); },
        onResult,
    });
    // Page reset: cancel any staged drag/timer so it cannot overwrite defaults.
    useEffect(() => { writes.clear(); }, [resetSignal]);
    const enabled = writes.valueOf('liquidGlassEnabled', false) === true;
    const active = enabled && writable;
    const material = writes.valueOf('liquidGlassMaterial', 'liquid');
    const materialOptions = MATERIAL_ORDER.map(value => ({
        value,
        label: t(MATERIAL_LABEL[value]),
        disabled: !active,
    }));
    const slider = (spec) => {
        const fallback = LG_NUMBERS[spec.field][2];
        const value = Number(writes.valueOf(spec.field, fallback));
        return (_jsxs("div", { className: css.sliderRow, children: [_jsx(GlassSlider, { id: `lg-${spec.field}`, label: t(spec.title), value: value, min: spec.min, max: spec.max, step: spec.step, disabled: !active, showValue: true, formatValue: (next) => `${next}${spec.unit}`, ariaLabel: t(spec.title), onChange: (next) => writes.push(spec.field, next) }), spec.desc !== undefined ? _jsx("p", { className: css.hint, children: t(spec.desc) }) : null] }, spec.field));
    };
    return (_jsxs(GlassCard, { className: css.card, children: [_jsxs("div", { children: [_jsx("h3", { className: css.cardTitle, children: t('lgTitle') }), _jsx("p", { className: css.cardDesc, children: t('lgIntro') })] }), _jsxs("div", { className: css.switchRow, children: [_jsxs("div", { className: css.rowText, children: [_jsx("div", { className: css.rowTitle, children: t('lgToggleTitle') }), _jsx("div", { className: css.rowDesc, children: t('lgToggleDesc') })] }), _jsx(DshSwitch, { checked: enabled, disabled: !writable, onChange: (next) => writes.push('liquidGlassEnabled', next, true), label: t('lgToggleTitle') })] }), _jsxs("div", { className: enabled ? css.controls : `${css.controls} ${css.dim}`, children: [_jsxs("div", { className: css.materialRow, children: [_jsx("div", { className: css.rowTitle, children: t('lgMaterialTitle') }), _jsx("p", { className: css.hint, children: t('lgMaterialDesc') }), _jsx(GlassSegmented, { options: materialOptions, value: material, onChange: (next) => { writes.push('liquidGlassMaterial', next, true); }, label: t('lgMaterialTitle'), className: css.materialSegmented })] }), _jsxs("div", { className: css.transparency, children: [slider(TRANSPARENCY), _jsxs("div", { className: css.scaleEnds, "aria-hidden": "true", children: [_jsx("span", { children: t('lgTransparencySolid') }), _jsx("span", { children: t('lgTransparencyClear') })] })] }), _jsxs("button", { type: "button", className: css.advancedToggle, "aria-expanded": advancedOpen, "aria-controls": "lg-advanced", disabled: !active, onClick: () => { setAdvancedOpen((open) => !open); }, children: [_jsx("span", { children: t('lgAdvanced') }), _jsx("svg", { className: advancedOpen ? `${css.chevron} ${css.chevronOpen}` : css.chevron, width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true", children: _jsx("path", { d: "M4 6.5 8 10.5 12 6.5", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" }) })] }), advancedOpen ? (_jsxs("div", { id: "lg-advanced", className: css.advancedBody, children: [ADVANCED_SLIDERS.map(slider), _jsxs("div", { className: css.surfaces, children: [_jsx("div", { className: css.rowTitle, children: t('lgSurfacesTitle') }), _jsx("p", { className: css.hint, children: t('lgSurfacesDesc') }), _jsx("div", { className: css.surfacePills, role: "group", "aria-label": t('lgSurfacesTitle'), children: LG_SURFACES.map((surface) => {
                                            const on = writes.valueOf(surface.field, surface.defaultOn) === true;
                                            return (_jsx("button", { type: "button", className: on ? `${css.pill} ${css.pillOn}` : css.pill, "aria-pressed": on, disabled: !active, onClick: () => { writes.push(surface.field, !on, true); }, children: t(`lgSurface_${surface.key}`) }, surface.key));
                                        }) })] })] })) : null] })] }));
}
//# sourceMappingURL=LiquidGlassPanel.js.map