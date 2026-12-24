/**
 * GlassSelect skin for DSH's native `<select>` controls (single-select).
 *
 * Reference GlassSelect (LiquidGlass-Vue, MIT): a glass pill trigger that
 * opens its own glass option list under it (flips above when short on
 * space), with a muted chevron that rotates on open, the accent focus ring,
 * single-select check marks, disabled options and full keyboard support
 * (Enter/Space to open, arrows/Home/End to move, Enter to confirm, Esc/Tab to
 * close).
 *
 * Native semantics stay: the real `<select>` keeps its value, `name`,
 * `required` and form participation. It is only made transparent
 * (`select[data-dsu-gsel-select]`, removed from tab order), and choosing a row
 * writes back through the native `HTMLSelectElement.prototype.value` setter
 * and dispatches bubbling `input` + `change` events, so React / host handlers
 * see an ordinary user change.
 */
export interface GlassSelectOptions {
    /** Master gate (defaults to true; the caller passes the appearance feature state). */
    getEnabled?: () => boolean;
}
/**
 * Install the global select skin. Returns a disposer.
 * @param options - enable gate.
 * @returns disposer restoring every native select and closing the popup.
 */
export declare function installGlassSelect(options?: GlassSelectOptions): () => void;
//# sourceMappingURL=install.d.ts.map