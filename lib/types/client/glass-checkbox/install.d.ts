export interface GlassCheckboxOptions {
    /** Master gate (defaults to true; the caller passes the appearance feature state). */
    getEnabled?: () => boolean;
}
/**
 * Install the global checkbox skin. Returns a disposer.
 * @param options - enable gate.
 * @returns disposer restoring every native checkbox.
 */
export declare function installGlassCheckbox(options?: GlassCheckboxOptions): () => void;
//# sourceMappingURL=install.d.ts.map