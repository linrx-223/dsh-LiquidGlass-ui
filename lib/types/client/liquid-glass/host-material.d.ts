/**
 * Host menu-material adoption — DSH 0.3 translucent surfaces outside MenuSurface.
 *
 * The Host paints its own menu-material recipe (`background: var(--dsw-specific-menu)`
 * plus `backdrop-filter: var(--dsw-menu-backdrop-filter)` = blur(40px) saturate(150%))
 * on a growing family of popovers and dock cards that are not semantic
 * `role=menu` / `role=dialog` elements: the composer's todo/queue/goal/worktree
 * cards, the timeline dock, the cordis panel, the schedule catalog, HoverCard
 * media previews and some third-party panels. Left alone they keep a different
 * frosted look from the plugin's liquid glass; the static MenuSurface menus are
 * handled directly by the material sheet (`data-menu-material`).
 *
 * This module discovers the remaining surfaces by their computed backdrop
 * filter (on the element itself or on its `::before` / `::after` material
 * layer), marks them `data-dsu-lg-host-material="1"` and lets the material
 * sheet paint them with the menu tier. Marks stay sticky while the element is
 * connected because the marker CSS replaces the very backdrop filter that the
 * discovery reads; they are removed when the material or menu switch turns off.
 */
import { type LiquidGlassConfig } from './fields.ts';
/** Marks a Host element whose own menu material was adopted by the plugin. */
export declare const HOST_MATERIAL_ATTR = "data-dsu-lg-host-material";
/** Normalised host menu-material backdrop check (blur 40px + saturate 150%). */
export declare function isHostMenuMaterialBackdrop(value: string | null | undefined): boolean;
/** Does the element or one of its material pseudo layers paint the host menu backdrop? */
export declare function hasHostMenuMaterial(el: HTMLElement): boolean;
/** One full adoption sweep over the current document. */
export declare function sweepHostMaterial(lg?: LiquidGlassConfig | null): void;
/** Remove every host-material marker. */
export declare function clearHostMaterial(): void;
/** Start watching the shell for host material surfaces. Idempotent. */
export declare function startHostMaterial(): void;
/** Stop observing and strip every host-material marker. */
export declare function stopHostMaterial(): void;
//# sourceMappingURL=host-material.d.ts.map