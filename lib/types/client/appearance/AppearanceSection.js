import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** The 外观 settings section: 液态玻璃 + 配色与字体 + 动效, saved live. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_MOTION_STYLE, DEFAULT_NEW_CHAT_MOTION_STYLE, DEFAULT_SIDEBAR_MOTION_STYLE, MOTION_PRESETS, isMotionPresetId, } from "../../shared.js";
import { DEFAULTS } from "../config.js";
import { PRESETS } from "../presets.js";
import { FONT_PRESETS, resolveFontPreset } from "../font-presets.js";
import { LG_FIELDS } from "../liquid-glass/fields.js";
import { AppearanceSelect } from "./AppearanceSelect.js";
import { LiquidGlassPanel } from "./LiquidGlassPanel.js";
import { DshSwitch } from "../controls/Switch.js";
import { GlassSlider } from "../controls/glass/GlassSlider.js";
import { GlassButton, GlassCard, GlassSegmented } from "../controls/glass/GlassPrimitives.js";
import { useDebouncedWrites } from "./useDebouncedWrites.js";
import css from './AppearanceSection.module.css';
/** Fields the footer 恢复默认 unsets (motion keeps its own switch). */
const RESET_FIELDS = [
    'accent', 'fontFamily', 'codeFontFamily', 'fontScale',
    ...LG_FIELDS,
];
/** Whether the section's motion values match one curated preset (master switch excluded). */
function matchesMotion(section, config) {
    if (section === undefined)
        return false;
    return (section.motionStyle ?? DEFAULT_MOTION_STYLE) === config.motionStyle
        && (section.sidebarMotionStyle ?? DEFAULT_SIDEBAR_MOTION_STYLE) === config.sidebarMotionStyle
        && (section.sidebarMotionEnabled ?? true) === config.sidebarMotionEnabled
        && (section.selectionMotionEnabled ?? true) === config.selectionMotionEnabled
        && (section.newChatMotionEnabled ?? true) === config.newChatMotionEnabled
        && (section.newChatMotionStyle ?? DEFAULT_NEW_CHAT_MOTION_STYLE) === config.newChatMotionStyle
        && (section.settingsMotionEnabled ?? true) === config.settingsMotionEnabled;
}
const MOTION_DESC = {
    standard: 'motionStandardDesc',
    soft: 'motionSoftDesc',
    vivid: 'motionVividDesc',
};
/**
 * Render the appearance section content.
 * @param props - composed slot props + injected scope actions.
 * @returns the section element tree.
 */
export function AppearanceSection({ t, useSettings, setField, setFields, unsetFields, previewField, setLiquid, previewLiquid, motionAvailable, }) {
    const snapshot = useSettings((value) => value);
    const section = snapshot?.value;
    const writable = snapshot?.writable !== false;
    const [writeError, setWriteError] = useState(false);
    const [resetSignal, setResetSignal] = useState(0);
    const [confirmReset, setConfirmReset] = useState(false);
    const resetTimer = useRef(undefined);
    useEffect(() => () => {
        if (resetTimer.current !== undefined)
            window.clearTimeout(resetTimer.current);
    }, []);
    /** Track one immediate write's outcome (false = rejected). */
    const runWrite = (task) => {
        Promise.resolve(task).then((ok) => { setWriteError(ok === false); }).catch(() => { setWriteError(true); });
    };
    const accent = section?.accent ?? DEFAULTS.accent;
    const fontScale = section?.fontScale ?? DEFAULTS.fontScale;
    const themeValues = useMemo(() => ({ accent, fontScale }), [accent, fontScale]);
    const themeWrites = useDebouncedWrites({
        values: themeValues,
        persist: setField,
        preview: previewField,
        onResult: (ok) => { setWriteError(!ok); },
    });
    const fontFamily = section?.fontFamily ?? '';
    const codeFontFamily = section?.codeFontFamily ?? '';
    const fontPreset = FONT_PRESETS.find((preset) => preset.uiFont === fontFamily && preset.codeFont === codeFontFamily);
    const fontOptionRows = useMemo(() => [
        ...FONT_PRESETS.map((preset) => ({ id: preset.id, label: t(preset.nameKey) })),
        { id: '__custom__', label: t('fontCustom') },
    ], [t]);
    const motionOn = section?.motionEnabled ?? true;
    const activeMotion = MOTION_PRESETS.find((preset) => matchesMotion(section, preset.config))?.id;
    const motionOptions = useMemo(() => [
        { value: 'standard', label: t('motionStandard'), disabled: !motionOn || !writable },
        { value: 'soft', label: t('motionSoft'), disabled: !motionOn || !writable },
        { value: 'vivid', label: t('motionVivid'), disabled: !motionOn || !writable },
    ], [motionOn, writable, t]);
    const handleAccentSwatch = (hex) => {
        themeWrites.discard('accent');
        runWrite(setField('accent', hex));
    };
    const handleFontPreset = (id) => {
        if (id === '__custom__')
            return;
        const fields = resolveFontPreset(id);
        runWrite(setFields([
            ['fontFamily', fields.fontFamily ?? ''],
            ['codeFontFamily', fields.codeFontFamily ?? ''],
        ]));
    };
    const handleMotionStyle = (choice) => {
        if (!isMotionPresetId(choice))
            return;
        const preset = MOTION_PRESETS.find((entry) => entry.id === choice);
        if (preset === undefined)
            return;
        runWrite(setFields([
            ['motionEnabled', true],
            ['motionStyle', preset.config.motionStyle],
            ['sidebarMotionEnabled', preset.config.sidebarMotionEnabled],
            ['sidebarMotionStyle', preset.config.sidebarMotionStyle],
            ['selectionMotionEnabled', preset.config.selectionMotionEnabled],
            ['newChatMotionEnabled', preset.config.newChatMotionEnabled],
            ['newChatMotionStyle', preset.config.newChatMotionStyle],
            ['settingsMotionEnabled', preset.config.settingsMotionEnabled],
        ]));
    };
    const handleReset = () => {
        if (!confirmReset) {
            setConfirmReset(true);
            resetTimer.current = window.setTimeout(() => { setConfirmReset(false); }, 3000);
            return;
        }
        if (resetTimer.current !== undefined)
            window.clearTimeout(resetTimer.current);
        setConfirmReset(false);
        themeWrites.clear();
        setResetSignal((value) => value + 1);
        runWrite(unsetFields(RESET_FIELDS));
    };
    const shownAccent = themeWrites.valueOf('accent', DEFAULTS.accent);
    const shownFontScale = themeWrites.valueOf('fontScale', DEFAULTS.fontScale);
    const activeFontPreset = FONT_PRESETS.find((preset) => preset.id === (fontPreset?.id ?? '__custom__'));
    return (_jsxs("div", { className: css.section, children: [_jsx("h2", { className: css.heading, children: t('title') }), _jsx("p", { className: css.intro, children: t('intro') }), writeError ? _jsx("p", { className: css.writeError, role: "alert", children: t('writeFailed') }) : null, _jsx(LiquidGlassPanel, { liquid: section, setLiquid: setLiquid, previewLiquid: previewLiquid, writable: writable, onResult: (ok) => { setWriteError(!ok); }, resetSignal: resetSignal, t: t }), _jsxs(GlassCard, { className: css.card, children: [_jsx("h3", { className: css.cardTitle, children: t('paletteTitle') }), _jsxs("div", { className: css.fieldRow, children: [_jsxs("div", { className: css.fieldHead, children: [_jsx("span", { className: css.label, children: t('accent') }), _jsx("span", { className: css.valueText, children: shownAccent })] }), _jsxs("div", { className: css.accentRow, children: [_jsx("div", { className: css.swatches, role: "group", "aria-label": t('accent'), children: PRESETS.map((preset) => {
                                            const active = shownAccent.toLowerCase() === preset.accent.toLowerCase();
                                            return (_jsx("button", { type: "button", className: active ? `${css.swatch} ${css.swatchActive}` : css.swatch, style: { background: preset.accent }, title: t(preset.nameKey), "aria-label": t(preset.nameKey), "aria-pressed": active, disabled: !writable, onClick: () => { handleAccentSwatch(preset.accent); } }, preset.id));
                                        }) }), _jsxs("label", { className: css.colorPick, title: t('accentCustom'), children: [_jsx("input", { type: "color", className: css.colorInput, value: shownAccent, disabled: !writable, "aria-label": t('accentCustom'), onChange: (event) => { themeWrites.push('accent', event.target.value); } }), _jsx("span", { className: css.colorPickLabel, children: t('accentCustom') })] })] })] }), _jsxs("div", { className: css.fieldRow, children: [_jsx("label", { className: css.label, htmlFor: "appearance-fontPreset", children: t('fontPreset') }), _jsx(AppearanceSelect, { id: "appearance-fontPreset", label: t('fontPreset'), value: fontPreset?.id ?? '__custom__', disabled: !writable, options: fontOptionRows, onSelect: handleFontPreset }), _jsx("p", { className: css.hint, children: activeFontPreset !== undefined ? t(activeFontPreset.descriptionKey) : t('fontPresetHint') })] }), _jsxs("div", { className: css.fieldRow, children: [_jsx(GlassSlider, { id: "appearance-fontScale", label: t('fontScale'), value: shownFontScale, min: 0.9, max: 1.1, step: 0.05, disabled: !writable, showValue: true, formatValue: (value) => `×${value.toFixed(2)}`, ariaLabel: t('fontScale'), onChange: (next) => { themeWrites.push('fontScale', next); } }), _jsx("p", { className: css.hint, children: t('fontScaleHint') })] })] }), motionAvailable ? (_jsxs(GlassCard, { className: css.card, children: [_jsxs("div", { children: [_jsx("h3", { className: css.cardTitle, children: t('motionTitle') }), _jsx("p", { className: css.cardDesc, children: t('motionIntro') })] }), _jsxs("div", { className: css.switchRow, children: [_jsxs("div", { children: [_jsx("div", { className: css.rowTitle, children: t('motionToggleTitle') }), _jsx("div", { className: css.rowDesc, children: t('motionToggleDesc') })] }), _jsx(DshSwitch, { checked: motionOn, disabled: !writable, onChange: (next) => { runWrite(setField('motionEnabled', next)); }, label: t('motionToggleTitle') })] }), _jsxs("div", { className: css.fieldRow, children: [_jsx("span", { className: css.label, children: t('motionStyleTitle') }), _jsx(GlassSegmented, { options: motionOptions, value: activeMotion ?? 'custom', onChange: handleMotionStyle, label: t('motionStyleTitle'), className: css.segmented }), activeMotion !== undefined ? _jsx("p", { className: css.hint, children: t(MOTION_DESC[activeMotion]) }) : null] })] })) : null, _jsx("div", { className: css.footer, children: _jsx(GlassButton, { variant: "ghost", size: "sm", disabled: !writable, onClick: handleReset, children: confirmReset ? t('resetConfirm') : t('reset') }) })] }));
}
//# sourceMappingURL=AppearanceSection.js.map