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
export const POLL_INTERVAL_MS = 160;
const listeners = new Set();
let timer;
let visibilityBound = false;
function onVisibilityChange() {
    if (typeof document !== 'undefined' && !document.hidden)
        tick();
}
function tick() {
    if (typeof document !== 'undefined' && document.hidden)
        return;
    for (const listener of [...listeners]) {
        try {
            listener();
        }
        catch {
            // One hook failing must not stop the others.
        }
    }
}
function start() {
    if (timer === undefined)
        timer = setInterval(tick, POLL_INTERVAL_MS);
    if (!visibilityBound && typeof document !== 'undefined') {
        visibilityBound = true;
        document.addEventListener('visibilitychange', onVisibilityChange);
    }
}
function stop() {
    if (timer !== undefined)
        clearInterval(timer);
    timer = undefined;
    if (visibilityBound && typeof document !== 'undefined') {
        visibilityBound = false;
        document.removeEventListener('visibilitychange', onVisibilityChange);
    }
}
/**
 * Run `listener` on every shared tick.
 * @param listener - the installer's sync pass.
 * @returns unsubscribe function (stops the ticker when the last one leaves).
 */
export function pollEvery(listener) {
    listeners.add(listener);
    start();
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0)
            stop();
    };
}
//# sourceMappingURL=poll.js.map