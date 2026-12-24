/**
 * Shared poll scheduler for the DOM-enhancement installers.
 *
 * Five hooks (composer clear droplet, send action states, checkbox skin,
 * select skin, thinking orb) each ran their own setInterval at 120–180 ms
 * around the clock, scanning the DOM on five unrelated clocks even while the
 * window was hidden. They now share one 160 ms ticker: started on the first
 * subscriber, stopped on the last, and skipped while the document is hidden
 * (a `visibilitychange` tick catches up as soon as it becomes visible again).
 */
/** One shared tick cadence (close to the former 120–180 ms family). */
export declare const POLL_INTERVAL_MS = 160;
type PollListener = () => void;
/**
 * Run `listener` on every shared tick.
 * @param listener - the installer's sync pass.
 * @returns unsubscribe function (stops the ticker when the last one leaves).
 */
export declare function pollEvery(listener: PollListener): () => void;
export {};
//# sourceMappingURL=poll.d.ts.map