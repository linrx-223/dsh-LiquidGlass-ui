/** Locale dictionaries for the appearance settings section (液态玻璃 + 配色与字体 + 动效). */
/** Dictionary namespace owned by the appearance surface. */
export declare const APPEARANCE_NS = "ui-custom.appearance";
/** Copy owned by the liquid-glass card (rendered inside the appearance page). */
export type LiquidGlassKey = 'lgTitle' | 'lgIntro' | 'lgToggleTitle' | 'lgToggleDesc' | 'lgMaterialTitle' | 'lgMaterialDesc' | 'lgMaterialLiquid' | 'lgMaterialFrosted' | 'lgMaterialHybrid' | 'lgTransparencyTitle' | 'lgTransparencyDesc' | 'lgTransparencySolid' | 'lgTransparencyClear' | 'lgAdvanced' | 'lgBlurTitle' | 'lgBlurDesc' | 'lgRefractionTitle' | 'lgRefractionDesc' | 'lgRadiusTitle' | 'lgRadiusDesc' | 'lgShadowTitle' | 'lgShadowDesc' | 'lgSurfacesTitle' | 'lgSurfacesDesc' | 'lgSurface_dialog' | 'lgSurface_menu' | 'lgSurface_composer' | 'lgSurface_sidebar' | 'lgSurface_header';
/** All appearance copy keys. */
export type AppearanceKey = 'nav' | 'title' | 'intro' | 'reset' | 'resetConfirm' | 'writeFailed' | 'paletteTitle' | 'accent' | 'accentCustom' | 'fontPreset' | 'fontPresetHint' | 'fontCustom' | 'fontScale' | 'fontScaleHint' | 'motionTitle' | 'motionIntro' | 'motionToggleTitle' | 'motionToggleDesc' | 'motionStyleTitle' | 'motionStandard' | 'motionSoft' | 'motionVivid' | 'motionStandardDesc' | 'motionSoftDesc' | 'motionVividDesc' | 'preset.ink-teal.name' | 'preset.ink-blue.name' | 'preset.dusty-rose.name' | 'preset.apricot-gold.name' | 'preset.mist-gray.name' | 'preset.ink-violet.name' | 'font.default.name' | 'font.default.desc' | 'font.harmony.name' | 'font.harmony.desc' | 'font.misans.name' | 'font.misans.desc' | 'font.lxgw.name' | 'font.lxgw.desc' | 'font.source-han.name' | 'font.source-han.desc' | LiquidGlassKey;
/** Simplified Chinese copy. */
export declare const zh: Record<AppearanceKey, string>;
/** English copy. */
export declare const en: Record<AppearanceKey, string>;
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        /** The appearance section copy. */
        appearance: AppearanceKey;
        /** The registered (collision-free) namespace string. */
        'ui-custom.appearance': AppearanceKey;
    }
}
//# sourceMappingURL=appearance-locales.d.ts.map