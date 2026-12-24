/**
 * GlassInput's clear droplet, adapted to DSH's composer (a Lexical
 * contenteditable, not a native <input>).
 *
 * The droplet is injected as a plain DOM button inside the composer's
 * trailing row, just left of the send key, and only appears while the draft
 * has text (same fade / scale / blur entrance as the reference GlassInput,
 * driven by `data-on` in global-ui.module.css). Clicking clears the draft
 * through a real selection + `execCommand('delete')`, which Lexical observes
 * exactly like a user deleting the text — no host internals are touched.
 */
/**
 * Empty one contenteditable draft: Lexical's update API first, browser editing
 * commands as a fallback (plain contenteditable / tests).
 * @param editor - the composer's contenteditable element.
 * @returns whether the visible draft is empty afterwards.
 */
export declare function clearDraft(editor: HTMLElement): boolean;
/**
 * Install the composer clear droplet. Returns a disposer.
 * @returns disposer that removes every injected droplet.
 */
export declare function installComposerClear(): () => void;
//# sourceMappingURL=composer-clear.d.ts.map