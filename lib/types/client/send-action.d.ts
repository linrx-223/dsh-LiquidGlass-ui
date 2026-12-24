/**
 * GlassActionButton's async state machine, adapted to DSH's own send key.
 *
 * The host owns the button (click → submit → sends → stop), so this module
 * only *observes* it and projects the reference action states onto it through
 * `data-dsu-send`:
 *   idle    — nothing set; the normal glass send key.
 *   pending — host is submitting / sending (draft still present + disabled, or
 *             `data-sending` / `aria-busy`): pill expands with "发送中…".
 *   success — sending finished and the draft was accepted (cleared): the key
 *             shows a drawn check + "已发送" for ~1 s, then resets (resetAfter).
 *   error   — sending finished but the draft stayed (host prompt error): the
 *             key turns retry-red with "发送失败 · 重试"; the host button stays
 *             clickable, so clicking it retries natively.
 * Visuals live in global-ui.module.css; no clicks are intercepted and no host
 * internals are touched.
 */
export interface SendActionOptions {
    /** How long the success state holds before resetting (default 1100ms). */
    successHoldMs?: number;
}
/**
 * Install the send-action observer. Returns a disposer.
 * @param options - success hold duration override (tests).
 * @returns disposer that restores the plain send key.
 */
export declare function installSendAction(options?: SendActionOptions): () => void;
//# sourceMappingURL=send-action.d.ts.map