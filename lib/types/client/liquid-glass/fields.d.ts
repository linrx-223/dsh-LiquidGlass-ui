/**
 * Liquid-glass material: field contract + defaults.
 *
 * Pure (no DOM, no React) so both the host schema defaults, the client
 * normalizer, the DOM applier and the settings panel share one source of
 * truth. Visual language ported from Kyant0/AndroidLiquidGlass: a rounded
 * glass body with blurred/saturated backdrop, edge refraction (SDF
 * displacement), specular rim and depth darkening.
 */
/** Root attribute that gates the whole material. */
export declare const LG_FLAG = "data-dsu-lg";
/** Every surface that can take the material. `lens` marks the surfaces that
 * also get real edge refraction (they are static, so the per-element filter
 * cost is bounded); the others only get the layered CSS material. `layer`
 * paints the material on a z-index:-1 ::before layer instead of the element
 * itself — a `backdrop-filter` on the element becomes the containing block for
 * its `position: fixed` descendants (the sidebar's collapse toggle rides on
 * that and must stay viewport-fixed). */
export declare const LG_SURFACES: readonly [{
    readonly key: "dialog";
    readonly field: "liquidGlassSurfaceDialog";
    readonly sel: readonly ["[role=dialog]:not([data-menu-material])"];
    readonly pseudo: true;
    readonly lens: true;
    readonly defaultOn: true;
}, {
    readonly key: "menu";
    readonly field: "liquidGlassSurfaceMenu";
    readonly sel: readonly ["[data-menu-material]", "[role=menu]:not([data-menu-material] *)"];
    readonly pseudo: true;
    readonly lens: false;
    readonly defaultOn: true;
}, {
    readonly key: "composer";
    readonly field: "liquidGlassSurfaceComposer";
    readonly sel: readonly ["[class*='_composerSeat'] [class*='_card']"];
    readonly pseudo: true;
    readonly lens: true;
    readonly defaultOn: true;
}, {
    readonly key: "sidebar";
    readonly field: "liquidGlassSurfaceSidebar";
    readonly sel: readonly ["[class*='_sidebarCol']"];
    readonly pseudo: false;
    readonly lens: true;
    readonly defaultOn: false;
    readonly layer: true;
}, {
    readonly key: "header";
    readonly field: "liquidGlassSurfaceHeader";
    readonly sel: readonly ["[class*='_centerCol'] header"];
    readonly pseudo: false;
    readonly lens: true;
    readonly defaultOn: false;
}];
/** One selectable surface descriptor (see {@link LG_SURFACES}). */
export type LiquidGlassSurface = typeof LG_SURFACES[number];
/** One surface key ('dialog' | 'menu' | …). */
export type LiquidGlassSurfaceKey = LiquidGlassSurface['key'];
/** One surface settings field. */
export type LiquidGlassSurfaceField = LiquidGlassSurface['field'];
/** Numeric knobs: field → [min, max, fallback].
 * Fallbacks follow the reference library's `lens(12dp, 24dp)` and its
 * `blur(2dp) + saturate(1.5)` vibrancy. */
export declare const LG_NUMBERS: {
    readonly liquidGlassBase: readonly [0, 100, 0];
    readonly liquidGlassBlur: readonly [0, 30, 2];
    readonly liquidGlassRefractionAmount: readonly [0, 40, 24];
    readonly liquidGlassRadius: readonly [8, 32, 24];
    readonly liquidGlassShadow: readonly [0, 100, 60];
};
/** One numeric material field (see {@link LG_NUMBERS}). */
export type LiquidGlassNumberField = keyof typeof LG_NUMBERS;
/**
 * The three glass materials the 「玻璃材质」 switch offers (LiquidGlass-Vue
 * v0.8.0 `GlassSurface`): `liquid` is the classic clear lens glass, `frosted`
 * is the milky soft-focus glass and `hybrid` is frosted with a brighter rim.
 */
export declare const LG_MATERIALS: readonly ["liquid", "frosted", "hybrid"];
/** One selectable glass material. */
export type LiquidGlassMaterial = typeof LG_MATERIALS[number];
/** Whether a settings value names one of the supported materials. */
export declare const isLiquidGlassMaterial: (value: unknown) => value is LiquidGlassMaterial;
/**
 * Per-material scaling of the CSS material tokens.
 *
 * The frosted / hybrid numbers follow LiquidGlass-Vue v0.8.0 `faceOf()`
 * (`FROSTED` / `HYBRID` in glass-surface.ts): a frosted face blurs about 5×
 * as far as the liquid lens, drops its saturation to 1.2, lifts its tone
 * toward the page's paper (white on a light page, near-black on a dark one —
 * our `--dsu-lg-surface` already is that paper) and dims its rim to ≈1/3.
 * Hybrid is the same face with the rim light ×1.5. `refraction` keeps a small
 * edge bend (the frosted face's bezel/pull) instead of the liquid lens.
 */
export declare const LG_MATERIAL_TUNING: Readonly<Record<LiquidGlassMaterial, {
    blur: number;
    fill: number;
    sat: number;
    rim: number;
    face: number;
    refraction: number;
}>>;
/** The full material configuration (normalized). */
export type LiquidGlassConfig = {
    liquidGlassEnabled: boolean;
    liquidGlassMaterial: LiquidGlassMaterial;
} & {
    [K in LiquidGlassNumberField]: number;
} & {
    [K in LiquidGlassSurfaceField]: boolean;
};
/** Every settings field the material owns (drives reset + host preservation). */
export declare const LG_FIELDS: readonly (keyof LiquidGlassConfig)[];
/** Shipped material defaults (the master switch is off until the user opts in). */
export declare const LIQUID_GLASS_DEFAULTS: {
    readonly liquidGlassEnabled: false;
    readonly liquidGlassMaterial: "liquid";
    readonly liquidGlassBase: 0;
    readonly liquidGlassBlur: 2;
    readonly liquidGlassRefractionAmount: 24;
    readonly liquidGlassRadius: 24;
    readonly liquidGlassShadow: 60;
    readonly liquidGlassSurfaceDialog: true;
    readonly liquidGlassSurfaceMenu: true;
    readonly liquidGlassSurfaceComposer: true;
    readonly liquidGlassSurfaceSidebar: false;
    readonly liquidGlassSurfaceHeader: false;
};
/**
 * Glass body fill derived from 通透度 (0–100). Higher transparency thins the
 * glass body: 0 → 10% (the old default), 100 → 5%.
 */
export declare const liquidGlassFillOf: (base: number) => number;
/**
 * Underlying surface alpha derived from 通透度 (0–100). Higher transparency
 * lets more of the backdrop through: 0 → 100%, 100 → 10%.
 */
export declare const liquidGlassSurfaceAlphaOf: (base: number) => number;
/**
 * Coerce/clamp every material field. Pure.
 * @param raw - any settings-shaped object (missing fields take the defaults).
 * @returns a normalized material config.
 */
export declare function normalizeLiquidGlass(raw: unknown): LiquidGlassConfig;
//# sourceMappingURL=fields.d.ts.map