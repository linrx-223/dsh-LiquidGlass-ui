/**
 * Liquid-glass material for the DSH desktop shell.
 *
 * Visual language ported from Kyant0/AndroidLiquidGlass (Compose Multiplatform
 * `backdrop` library): a rounded glass body that (1) blurs and saturates what
 * is behind it, (2) displaces the backdrop along its edge band — the library's
 * `lens(refractionHeight, refractionAmount)`, (3) optionally splits the
 * channels — `chromaticAberration`, (4) carries a 1px additive specular rim
 * (the library's `Highlight`),
 * and (5) darkens toward the bottom for thickness — `depthEffect`.
 *
 * The shell keeps its stock dark background: the material never paints a
 * wallpaper of its own. Glass is visible through its specular rim and
 * refraction over the content it covers (dialogs over the transcript).
 * The library renders the refraction with an AGSL RuntimeShader over an SDF of
 * the shape. In a browser the same recipe is reproduced with an SVG filter in
 * `backdrop-filter`: a per-element displacement map is rasterised on a canvas
 * from the rounded-rect SDF (R = x offset, G = y offset), then
 * `feDisplacementMap` pushes the backdrop along the edge band. Everything is
 * driven by CSS custom properties so the settings panel can retune the
 * material live without re-injecting any stylesheet.
 */
import type { CustomThemeConfig } from '../config.ts';
import { LG_FIELDS, LG_SURFACES, type LiquidGlassConfig } from './fields.ts';
/** Apply the material to the document. */
export declare function applyLiquidGlass(config: Partial<CustomThemeConfig> | undefined): void;
/** Preview one field without persisting it (settings panel live drag).
 * Numeric knobs take a fast path that only writes the CSS variables they
 * move; the full apply (stylesheet scan, overlay sweep, alpha sync) runs only
 * for structural changes. */
export declare function previewLiquidGlass(field: keyof LiquidGlassConfig, value: unknown): void;
/** Remove the material and every trace of it. */
export declare function disableLiquidGlass(): void;
/** Fields owned by the material (re-exported for the settings panel). */
export { LG_FIELDS, LG_SURFACES };
/** Drop the cached displacement-map rasters (tests; keeps cases isolated). */
export declare function clearLensMapCache(): void;
//# sourceMappingURL=liquid-glass.d.ts.map