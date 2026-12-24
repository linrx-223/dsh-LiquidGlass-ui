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
import { LG_FLAG } from "./fields.js";
/** Marks a visual panel adopted by the liquid-glass material. */
export const SKIN_ATTR = 'data-dsu-lg-skin';
/** Marks a full-viewport wrapper that hosts an adopted panel (material cancelled). */
export const SKIN_HOST_ATTR = 'data-dsu-lg-skin-host';
/** Marks adopted panels whose computed position is static (needs an anchor for pseudo layers). */
export const SKIN_POS_ATTR = 'data-dsu-lg-skin-pos';
/** One-shot entrance marker on a freshly adopted panel (removed when the rise ends). */
export const SKIN_ENTER_ATTR = 'data-dsu-lg-enter';
/** Marks an inner opaque plate flattened to transparent so the glass face shows. */
export const FLAT_ATTR = 'data-dsu-lg-flat';
/** Opt-out hook: this element and its subtree keep their own backgrounds. */
export const KEEP_ATTR = 'data-dsu-lg-keep-bg';
/** Host gate attribute for the dialog surface switch. */
const DIALOG_GATE = 'data-dsu-lg-dialog';
/** Visible overlay roots that can carry a glass panel. */
export const SKIN_CANDIDATE_SELECTOR = 'dialog[open],[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
/**
 * Parse the computed colour strings Chromium produces for our surfaces:
 * `rgb(r, g, b)`, `rgba(r, g, b, a)`, `rgb(r g b / a)` and
 * `color(srgb r g b / a)`, plus the `transparent` keyword. Unknown formats
 * return `null` (treated as "not a plate", never flattened).
 */
export function parseCssColor(input) {
    const text = input.trim().toLowerCase();
    if (text === '')
        return null;
    if (text === 'transparent')
        return { r: 0, g: 0, b: 0, a: 0 };
    if (text === 'white')
        return { r: 1, g: 1, b: 1, a: 1 };
    if (text === 'black')
        return { r: 0, g: 0, b: 0, a: 1 };
    const legacy = /^rgba?\((.+)\)$/.exec(text);
    if (legacy !== null) {
        const body = legacy[1];
        let parts;
        let alphaText;
        if (body.includes('/')) {
            const [colourPart, alphaPart] = body.split('/');
            parts = colourPart.trim().split(/\s+/);
            alphaText = alphaPart.trim();
        }
        else {
            parts = body.split(',').map(part => part.trim());
            if (parts.length === 4)
                alphaText = parts.pop();
        }
        if (parts.length < 3)
            return null;
        const channel = (token) => token.endsWith('%') ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token) / 255);
        const alphaOf = (token) => token === undefined ? 1 : token.endsWith('%') ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token));
        const r = channel(parts[0]);
        const g = channel(parts[1]);
        const b = channel(parts[2]);
        const a = alphaOf(alphaText);
        if ([r, g, b, a].some(value => Number.isNaN(value)))
            return null;
        return { r, g, b, a };
    }
    const srgb = /^color\(srgb\s+([^)]+)\)$/.exec(text);
    if (srgb !== null) {
        const body = srgb[1];
        let parts;
        let alphaText;
        if (body.includes('/')) {
            const [colourPart, alphaPart] = body.split('/');
            parts = colourPart.trim().split(/\s+/);
            alphaText = alphaPart.trim();
        }
        else {
            parts = body.trim().split(/\s+/);
        }
        if (parts.length < 3)
            return null;
        const channel = (token) => token.endsWith('%') ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token));
        const alphaOf = (token) => token === undefined ? 1 : token.endsWith('%') ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token));
        const r = channel(parts[0]);
        const g = channel(parts[1]);
        const b = channel(parts[2]);
        const a = alphaOf(alphaText);
        if ([r, g, b, a].some(value => Number.isNaN(value)))
            return null;
        return { r, g, b, a };
    }
    return null;
}
/** Max−min channel spread: 0 = neutral gray, high = a coloured content block. */
export function colorChroma(colour) {
    return Math.max(colour.r, colour.g, colour.b) - Math.min(colour.r, colour.g, colour.b);
}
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
export function shouldFlattenPlate(evidence) {
    const { bg, backgroundImage, depth, areaRatio } = evidence;
    if (bg === null)
        return false;
    if (bg.a < 0.35)
        return false;
    if (colorChroma(bg) > 0.09)
        return false;
    if (backgroundImage !== '' && backgroundImage !== 'none')
        return false;
    if (areaRatio < 0.03)
        return false;
    // A deeply nested plate has to cover a content area to qualify; a
    // structural wrapper near the root may be smaller.
    if (depth > 3 && areaRatio < 0.2)
        return false;
    return true;
}
/** Subtrees never treated as plates: controls, media, code, tables. */
const SKIP_SUBTREE = [
    'input', 'textarea', 'select', 'option', 'button', 'a', 'label',
    'img', 'picture', 'svg', 'canvas', 'video', 'audio', 'iframe', 'object', 'embed',
    'pre', 'code', 'kbd', 'samp', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th',
    '[contenteditable="true"]',
    '[role="button"]', '[role="tab"]', '[role="menuitem"]', '[role="option"]',
    '[role="checkbox"]', '[role="switch"]', '[role="slider"]', '[role="textbox"]',
    '[role="combobox"]', '[role="listbox"]',
].join(',');
function isShown(el, rect) {
    if (rect.width < 2 || rect.height < 2)
        return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse')
        return false;
    const opacity = parseFloat(style.opacity || '1');
    if (Number.isFinite(opacity) && opacity <= 0.01)
        return false;
    return true;
}
/** Find the largest painted card inside a full-viewport wrapper/mask. */
function findPanelInWrapper(wrapper, viewportW, viewportH) {
    const viewportArea = viewportW * viewportH;
    if (viewportArea <= 0)
        return null;
    const minArea = viewportArea * 0.03;
    /* Leave a full-bleed panel (a dialog that legitimately fills the window)
     * to itself: only a card-sized descendant turns a wrapper into a mask. */
    const maxArea = viewportArea * 0.8;
    let best = null;
    let bestArea = 0;
    let inspected = 0;
    const walk = (parent, depth) => {
        for (const child of parent.children) {
            if (inspected >= 400)
                return;
            if (!(child instanceof HTMLElement))
                continue;
            inspected++;
            if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE' || child.tagName === 'SVG')
                continue;
            const style = getComputedStyle(child);
            if (style.display === 'none' || style.visibility === 'hidden')
                continue;
            const rect = child.getBoundingClientRect();
            if (rect.width >= 140 && rect.height >= 80) {
                const area = rect.width * rect.height;
                const bg = parseCssColor(style.backgroundColor);
                const radius = parseFloat(style.borderTopLeftRadius) || 0;
                const shadowed = style.boxShadow !== '' && style.boxShadow !== 'none';
                const painted = (bg !== null && bg.a >= 0.5) || radius >= 6 || shadowed;
                const inside = rect.left >= -1 && rect.top >= -1
                    && rect.right <= viewportW + 1 && rect.bottom <= viewportH + 1;
                if (painted && inside && area >= minArea && area <= maxArea && area > bestArea) {
                    best = child;
                    bestArea = area;
                }
            }
            if (depth < 6)
                walk(child, depth + 1);
        }
    };
    walk(wrapper, 1);
    return best;
}
/**
 * Resolve a semantic overlay candidate to the element that should carry the
 * glass face. A full-viewport, unrounded, shadow-less wrapper is a mask; its
 * large painted inner card wins. Everything else is its own panel.
 */
export function resolveOverlayPanel(candidate) {
    if (typeof window === 'undefined')
        return null;
    const rect = candidate.getBoundingClientRect();
    if (rect.width < 80 || rect.height < 48)
        return null;
    if (!isShown(candidate, rect))
        return null;
    const viewportW = window.innerWidth || 0;
    const viewportH = window.innerHeight || 0;
    if (viewportW <= 0 || viewportH <= 0)
        return candidate;
    const coversViewport = rect.width >= viewportW * 0.86 && rect.height >= viewportH * 0.86;
    if (!coversViewport)
        return candidate;
    /* A full-viewport wrapper is a mask when it centres a painted panel that
     * occupies a card share of the screen. This cannot rely on the candidate's
     * own radius/shadow: the static [role=dialog] material may already have
     * rounded and shadowed the mask, so only the descendant geometry counts. */
    const inner = findPanelInWrapper(candidate, viewportW, viewportH);
    if (inner !== null && inner !== candidate)
        return inner;
    return candidate;
}
/** Collect large opaque plates inside one adopted panel. */
function collectPlateTargets(root, out) {
    const rootRect = root.getBoundingClientRect();
    const rootArea = rootRect.width * rootRect.height;
    if (rootArea <= 0)
        return;
    const walk = (parent, depth) => {
        for (const child of parent.children) {
            if (!(child instanceof HTMLElement))
                continue;
            if (child.hasAttribute(SKIN_ATTR) || child.hasAttribute(SKIN_HOST_ATTR) || child.hasAttribute(KEEP_ATTR))
                continue;
            if (child.matches(SKIP_SUBTREE))
                continue;
            const rect = child.getBoundingClientRect();
            const areaRatio = (rect.width * rect.height) / rootArea;
            /* An already flattened plate computes as transparent (our own
             * `[data-dsu-lg-flat]` rule), so re-applying the heuristic would read
             * it as "not a plate" and strip the mark, flipping it opaque again
             * every other sweep. Keep the mark sticky while it stays inside a
             * chosen panel and still passes the control/geometry guards. */
            if (child.getAttribute(FLAT_ATTR) === '1') {
                out.add(child);
            }
            else if (rect.width > 0 && rect.height > 0 && (areaRatio >= 0.02 || depth <= 3)) {
                const style = getComputedStyle(child);
                const evidence = {
                    bg: parseCssColor(style.backgroundColor),
                    backgroundImage: style.backgroundImage || 'none',
                    depth,
                    areaRatio,
                };
                if (shouldFlattenPlate(evidence))
                    out.add(child);
            }
            if (depth < 8)
                walk(child, depth + 1);
        }
    };
    walk(root, 1);
}
/** Remove every adoption attribute (material off / switch off / teardown). */
export function clearOverlaySkin() {
    if (typeof document === 'undefined')
        return;
    for (const attr of [SKIN_ATTR, SKIN_HOST_ATTR, SKIN_POS_ATTR, SKIN_ENTER_ATTR, FLAT_ATTR]) {
        for (const el of document.querySelectorAll(`[${attr}]`))
            el.removeAttribute(attr);
    }
}
/** Pending entrance-timeout timers per adopted panel. */
const skinEnterTimers = new WeakMap();
/** Play the rise entrance once on a freshly adopted panel, then clear the flag. */
function markSkinEnter(panel) {
    const previous = skinEnterTimers.get(panel);
    if (previous !== undefined && typeof window !== 'undefined')
        window.clearTimeout(previous);
    panel.setAttribute(SKIN_ENTER_ATTR, '1');
    const clear = () => {
        const timer = skinEnterTimers.get(panel);
        if (timer !== undefined && typeof window !== 'undefined')
            window.clearTimeout(timer);
        skinEnterTimers.delete(panel);
        if (panel.getAttribute(SKIN_ENTER_ATTR) === '1')
            panel.removeAttribute(SKIN_ENTER_ATTR);
    };
    panel.addEventListener('animationend', (event) => {
        if (event.target === panel)
            clear();
    }, { once: true });
    if (typeof window !== 'undefined')
        skinEnterTimers.set(panel, window.setTimeout(clear, 450));
}
/**
 * One full adoption sweep: discover, resolve, adopt, flatten.
 *
 * Reads (layout + computed style) happen before any attribute write so a
 * sweep never interleaves style invalidation with measurements. The sweep is
 * bounded to the handful of visible overlay candidates and their subtrees.
 */
export function sweepOverlaySkin(lg) {
    if (typeof document === 'undefined')
        return;
    const root = document.documentElement;
    const gate = lg === undefined
        ? root.getAttribute(LG_FLAG) === '1' && root.getAttribute(DIALOG_GATE) === '1'
        : lg !== null && lg.liquidGlassEnabled && lg.liquidGlassSurfaceDialog && root.getAttribute(LG_FLAG) === '1';
    if (!gate) {
        clearOverlaySkin();
        return;
    }
    const chosen = new Set();
    const hosts = new Set();
    for (const node of document.querySelectorAll(SKIN_CANDIDATE_SELECTOR)) {
        if (!(node instanceof HTMLElement))
            continue;
        // DSH 0.3 MenuSurface popovers can carry role=dialog (approval warnings,
        // subagent panels). They are menu surfaces handled by the material sheet's
        // menu tier, not dialog overlays to skin and flatten.
        if (node.closest('[data-menu-material]') !== null)
            continue;
        const panel = resolveOverlayPanel(node);
        if (panel === null)
            continue;
        chosen.add(panel);
        if (panel !== node)
            hosts.add(node);
    }
    // A nested candidate inside another chosen panel is content, not a second
    // glass face: keep the outermost panel only.
    for (const panel of [...chosen]) {
        for (const other of chosen) {
            if (panel !== other && other.contains(panel)) {
                chosen.delete(panel);
                break;
            }
        }
    }
    // Hosts that are themselves chosen panels (should not happen) lose the host mark.
    for (const panel of chosen)
        hosts.delete(panel);
    const needsAnchor = new Set();
    for (const panel of chosen) {
        if (getComputedStyle(panel).position === 'static')
            needsAnchor.add(panel);
    }
    const nextFlat = new Set();
    for (const panel of chosen)
        collectPlateTargets(panel, nextFlat);
    // ---- write phase ----
    for (const el of document.querySelectorAll(`[${SKIN_ATTR}]`)) {
        if (!(el instanceof HTMLElement) || !chosen.has(el)) {
            el.removeAttribute(SKIN_ATTR);
            el.removeAttribute(SKIN_POS_ATTR);
        }
    }
    for (const el of document.querySelectorAll(`[${SKIN_HOST_ATTR}]`)) {
        if (!(el instanceof HTMLElement) || !hosts.has(el))
            el.removeAttribute(SKIN_HOST_ATTR);
    }
    for (const el of document.querySelectorAll(`[${FLAT_ATTR}]`)) {
        if (!(el instanceof HTMLElement) || !nextFlat.has(el))
            el.removeAttribute(FLAT_ATTR);
    }
    for (const panel of chosen) {
        if (panel.getAttribute(SKIN_ATTR) !== '1') {
            panel.setAttribute(SKIN_ATTR, '1');
            markSkinEnter(panel);
        }
        if (needsAnchor.has(panel)) {
            if (panel.getAttribute(SKIN_POS_ATTR) !== '1')
                panel.setAttribute(SKIN_POS_ATTR, '1');
        }
        else if (panel.hasAttribute(SKIN_POS_ATTR)) {
            panel.removeAttribute(SKIN_POS_ATTR);
        }
        if (panel.hasAttribute(SKIN_HOST_ATTR))
            panel.removeAttribute(SKIN_HOST_ATTR);
    }
    for (const host of hosts) {
        if (host.getAttribute(SKIN_HOST_ATTR) !== '1')
            host.setAttribute(SKIN_HOST_ATTR, '1');
        if (host.hasAttribute(SKIN_ATTR))
            host.removeAttribute(SKIN_ATTR);
        // A wrapper must not carry a lens generated for the static role=dialog match.
        if (host.style.getPropertyValue('--dsu-lg-lens') !== '')
            host.style.removeProperty('--dsu-lg-lens');
    }
    for (const el of nextFlat) {
        if (el.getAttribute(FLAT_ATTR) !== '1')
            el.setAttribute(FLAT_ATTR, '1');
    }
}
// ---------------------------------------------------------------------------
// Observers: first sight in the same frame; settle work is coalesced.
// ---------------------------------------------------------------------------
let skinObserver = null;
let skinRaf = 0;
let skinRafIsTimeout = false;
let skinDelay = null;
let skinInterval = null;
function scheduleSkinSweepNow() {
    if (typeof window === 'undefined' || skinRaf !== 0)
        return;
    if (typeof window.requestAnimationFrame === 'function') {
        skinRafIsTimeout = false;
        skinRaf = window.requestAnimationFrame(() => {
            skinRaf = 0;
            sweepOverlaySkin();
        });
    }
    else {
        skinRafIsTimeout = true;
        skinRaf = window.setTimeout(() => {
            skinRaf = 0;
            sweepOverlaySkin();
        }, 16);
    }
}
/** Coalesce bulk mutations (streaming transcripts, list re-renders). */
function scheduleSkinSweepSoon() {
    if (typeof window === 'undefined' || skinDelay !== null)
        return;
    skinDelay = window.setTimeout(() => {
        skinDelay = null;
        scheduleSkinSweepNow();
    }, 140);
}
/** Start discovering overlays. Idempotent; call from applyLiquidGlass. */
export function startOverlaySkin() {
    if (typeof document === 'undefined' || typeof window === 'undefined' || typeof MutationObserver === 'undefined')
        return;
    if (skinObserver === null) {
        skinObserver = new MutationObserver((records) => {
            let urgent = false;
            let hasElementChange = false;
            for (const record of records) {
                if (record.type === 'attributes') {
                    urgent = true;
                    break;
                }
                if (record.type !== 'childList')
                    continue;
                for (const added of record.addedNodes) {
                    if (added.nodeType !== 1)
                        continue;
                    hasElementChange = true;
                    const el = added;
                    if (el.matches(SKIN_CANDIDATE_SELECTOR) || el.querySelector(SKIN_CANDIDATE_SELECTOR) !== null) {
                        urgent = true;
                        break;
                    }
                }
                if (urgent)
                    break;
            }
            if (urgent)
                scheduleSkinSweepNow();
            else if (hasElementChange)
                scheduleSkinSweepSoon();
        });
        skinObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['open'],
        });
    }
    if (skinInterval === null) {
        skinInterval = window.setInterval(() => {
            if (document.visibilityState === 'visible')
                scheduleSkinSweepNow();
        }, 5000);
    }
}
/** Stop observing and strip every adoption attribute. */
export function stopOverlaySkin() {
    skinObserver?.disconnect();
    skinObserver = null;
    if (typeof window !== 'undefined') {
        if (skinInterval !== null)
            window.clearInterval(skinInterval);
        if (skinDelay !== null)
            window.clearTimeout(skinDelay);
    }
    skinInterval = null;
    skinDelay = null;
    if (skinRaf !== 0 && typeof window !== 'undefined') {
        if (skinRafIsTimeout || typeof window.cancelAnimationFrame !== 'function')
            window.clearTimeout(skinRaf);
        else
            window.cancelAnimationFrame(skinRaf);
    }
    skinRaf = 0;
    clearOverlaySkin();
}
//# sourceMappingURL=overlay-skin.js.map