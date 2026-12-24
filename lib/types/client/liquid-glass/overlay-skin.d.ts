/**
 * Overlay skin adoption — third-party dialogs and modal overlays.
 *
 * The static surface table (`fields.ts`) only knows the Host's own roles:
 * `[role=dialog]`, `[role=menu]` and the composer. Third-party plugins ship
 * their own dialogs: some are native `<dialog>`s with no `role` attribute,
 * some put `role="dialog"` on a full-screen mask whose inner card is the
 * visible panel, and almost all of them paint an opaque background plate
 * inside (or alongside) the glass root. The material then only shows on the
 * outer 1px rim and the panel looks like a flat dark-gray box inside a glass
 * ring.
 *
 * This module makes the adoption generic instead of extending the table for
 * one class at a time:
 *
 *  1. Discover visible overlay candidates: `dialog[open]`, `[role=dialog]`,
 *     `[role=alertdialog]`, `[aria-modal="true"]`.
 *  2. Resolve each candidate to its visual panel. A full-viewport wrapper
 *     with no radius/shadow is a mask: the large painted descendant card is
 *     the panel. The wrapper is marked `data-dsu-lg-skin-host` so the static
 *     `[role=dialog]` material is cancelled on it.
 *  3. Adopt the panel with `data-dsu-lg-skin="1"` (styled by the material
 *     sheet in `liquid-glass.ts` exactly like a dialog surface).
 *  4. Flatten large structural opaque "plates" inside the panel
 *     (`data-dsu-lg-flat="1"`): neutral low-chroma fills that cover a
 *     structural share of the panel. Controls, media, code, tables and
 *     colourful content blocks are left untouched. `[data-dsu-lg-keep-bg]`
 *     opts an element and its subtree out.
 *
 * Every attribute is removed when the material is disabled or the dialog
 * surface switch is off, so the plugin leaves no residue on third-party DOM.
 */
import { type LiquidGlassConfig } from './fields.ts';
/** Marks a visual panel adopted by the liquid-glass material. */
export declare const SKIN_ATTR = "data-dsu-lg-skin";
/** Marks a full-viewport wrapper that hosts an adopted panel (material cancelled). */
export declare const SKIN_HOST_ATTR = "data-dsu-lg-skin-host";
/** Marks adopted panels whose computed position is static (needs an anchor for pseudo layers). */
export declare const SKIN_POS_ATTR = "data-dsu-lg-skin-pos";
/** One-shot entrance marker on a freshly adopted panel (removed when the rise ends). */
export declare const SKIN_ENTER_ATTR = "data-dsu-lg-enter";
/** Marks an inner opaque plate flattened to transparent so the glass face shows. */
export declare const FLAT_ATTR = "data-dsu-lg-flat";
/** Opt-out hook: this element and its subtree keep their own backgrounds. */
export declare const KEEP_ATTR = "data-dsu-lg-keep-bg";
/** Visible overlay roots that can carry a glass panel. */
export declare const SKIN_CANDIDATE_SELECTOR = "dialog[open],[role=\"dialog\"],[role=\"alertdialog\"],[aria-modal=\"true\"]";
/** A parsed CSS colour in 0..1 channels. */
export interface CssColor {
    r: number;
    g: number;
    b: number;
    a: number;
}
/** Parsed inputs for the plate heuristic (exported for unit tests). */
export interface PlateEvidence {
    bg: CssColor | null;
    backgroundImage: string;
    depth: number;
    areaRatio: number;
}
/**
 * Parse the computed colour strings Chromium produces for our surfaces:
 * `rgb(r, g, b)`, `rgba(r, g, b, a)`, `rgb(r g b / a)` and
 * `color(srgb r g b / a)`, plus the `transparent` keyword. Unknown formats
 * return `null` (treated as "not a plate", never flattened).
 */
export declare function parseCssColor(input: string): CssColor | null;
/** Max−min channel spread: 0 = neutral gray, high = a coloured content block. */
export declare function colorChroma(colour: CssColor): number;
/**
 * Should this opaque fill be flattened for the glass to show?
 *
 * A plate is a neutral, mostly opaque, solid-coloured structural background.
 * Neutral keeps it separate from coloured content blocks (treemaps, chart
 * series, accent chips); depth/area keep small controls and their scroll
 * containers intact. Thresholds are deliberately conservative — a missed
 * plate only leaves one opaque patch, while a wrong flatten can erase a
 * deliberate surface.
 */
export declare function shouldFlattenPlate(evidence: PlateEvidence): boolean;
/**
 * Resolve a semantic overlay candidate to the element that should carry the
 * glass face. A full-viewport, unrounded, shadow-less wrapper is a mask; its
 * large painted inner card wins. Everything else is its own panel.
 */
export declare function resolveOverlayPanel(candidate: HTMLElement): HTMLElement | null;
/** Remove every adoption attribute (material off / switch off / teardown). */
export declare function clearOverlaySkin(): void;
/**
 * One full adoption sweep: discover, resolve, adopt, flatten.
 *
 * Reads (layout + computed style) happen before any attribute write so a
 * sweep never interleaves style invalidation with measurements. The sweep is
 * bounded to the handful of visible overlay candidates and their subtrees.
 */
export declare function sweepOverlaySkin(lg?: LiquidGlassConfig | null): void;
/** Start discovering overlays. Idempotent; call from applyLiquidGlass. */
export declare function startOverlaySkin(): void;
/** Stop observing and strip every adoption attribute. */
export declare function stopOverlaySkin(): void;
//# sourceMappingURL=overlay-skin.d.ts.map