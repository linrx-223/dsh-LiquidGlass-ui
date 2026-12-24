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
import { LG_FLAG } from "./fields.js";
/** Marks a Host element whose own menu material was adopted by the plugin. */
export const HOST_MATERIAL_ATTR = 'data-dsu-lg-host-material';
/** Root gate for the menu surface switch. */
const MENU_GATE = 'data-dsu-lg-menu';
/** Normalised host menu-material backdrop check (blur 40px + saturate 150%). */
export function isHostMenuMaterialBackdrop(value) {
    if (value === null || value === undefined || value === '')
        return false;
    const text = value.toLowerCase().replace(/\s+/g, '');
    return /blur\(40px\)/.test(text) && /saturate\((?:1\.5|150%)\)/.test(text);
}
function backdropOf(el, pseudo) {
    const style = getComputedStyle(el, pseudo);
    return style.getPropertyValue('backdrop-filter')
        || style.getPropertyValue('-webkit-backdrop-filter')
        || '';
}
/** Does the element or one of its material pseudo layers paint the host menu backdrop? */
export function hasHostMenuMaterial(el) {
    if (isHostMenuMaterialBackdrop(backdropOf(el)))
        return true;
    return isHostMenuMaterialBackdrop(backdropOf(el, '::before'))
        || isHostMenuMaterialBackdrop(backdropOf(el, '::after'));
}
/**
 * Elements that can carry a translucent Host surface. Kept broad on purpose:
 * module class hashes change between builds, the suffix tokens do not. Every
 * hit still has to pass the computed-style check before it is marked.
 */
const CANDIDATE_SELECTOR = [
    '[class*="panel"]', '[class*="bar"]', '[class*="card"]', '[class*="menu"]',
    '[class*="popover"]', '[class*="popup"]', '[class*="editor"]', '[class*="dock"]',
    '[class*="media"]', '[class*="list"]', '[class*="surface"]', '[class*="dialog"]',
    '[class*="overlay"]', '[class*="timeline-"]', '[role="listbox"]',
    '[role="alert"]', '[role="status"]', '[data-testid]', '[data-quote-popover]',
].join(',');
/** Surfaces the material sheet already owns (or must leave alone). */
const COVERED_SELECTOR = [
    '[data-menu-material]',
    '[role="dialog"]', '[role="alertdialog"]', '[aria-modal="true"]', 'dialog[open]',
    '[role="menu"]',
    "[class*='_composerSeat'] [class*='_card']",
    "[class*='_sidebarCol']",
    "[class*='_centerCol'] header",
    "[class*='_fenceSeat'] [class*='_block']",
].join(',');
/** Controls and embedded content are never material surfaces themselves. */
const SKIP_SELECTOR = [
    'button, a, input, textarea, select, option, label',
    'img, picture, svg, canvas, video, audio, iframe, object, embed',
    'pre, code, kbd, samp, table, thead, tbody, tfoot, tr, td, th',
    '[contenteditable="true"]',
    '[role="menuitem"], [role="option"], [role="checkbox"]',
    '[role="switch"], [role="slider"], [role="textbox"], [role="combobox"]',
].join(',');
function isShownBox(el) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 16)
        return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse')
        return false;
    const opacity = parseFloat(style.opacity || '1');
    if (Number.isFinite(opacity) && opacity <= 0.01)
        return false;
    return true;
}
function isEligible(el) {
    if (!el.isConnected || el.matches(SKIP_SELECTOR))
        return false;
    if (el.closest('[data-dsu-lg-keep-bg]') !== null)
        return false;
    if (el.closest(COVERED_SELECTOR) !== null)
        return false;
    return isShownBox(el);
}
function collectCandidates(root, out) {
    if (root instanceof HTMLElement && root.matches(CANDIDATE_SELECTOR))
        out.add(root);
    for (const el of root.querySelectorAll(CANDIDATE_SELECTOR)) {
        if (el instanceof HTMLElement)
            out.add(el);
    }
}
/** Apply the current adoption set, keeping existing markers sticky while connected. */
function adoptFrom(candidates) {
    const chosen = new Set();
    for (const el of document.querySelectorAll(`[${HOST_MATERIAL_ATTR}]`)) {
        if (el instanceof HTMLElement && el.isConnected)
            chosen.add(el);
    }
    for (const el of candidates) {
        if (chosen.has(el) || !isEligible(el))
            continue;
        if (hasHostMenuMaterial(el))
            chosen.add(el);
    }
    // A nested candidate inside an adopted surface is content: keep the outermost.
    for (const el of [...chosen]) {
        for (const other of chosen) {
            if (other !== el && other.contains(el)) {
                chosen.delete(el);
                break;
            }
        }
    }
    for (const el of document.querySelectorAll(`[${HOST_MATERIAL_ATTR}]`)) {
        if (!(el instanceof HTMLElement) || !chosen.has(el))
            el.removeAttribute?.(HOST_MATERIAL_ATTR);
    }
    for (const el of chosen) {
        if (el.getAttribute(HOST_MATERIAL_ATTR) !== '1')
            el.setAttribute(HOST_MATERIAL_ATTR, '1');
    }
}
function gateOn(lg) {
    const root = document.documentElement;
    if (root.getAttribute(LG_FLAG) !== '1')
        return false;
    if (lg === undefined)
        return root.getAttribute(MENU_GATE) === '1';
    return lg !== null && lg.liquidGlassEnabled && lg.liquidGlassSurfaceMenu;
}
/** One full adoption sweep over the current document. */
export function sweepHostMaterial(lg) {
    if (typeof document === 'undefined')
        return;
    if (!gateOn(lg)) {
        clearHostMaterial();
        return;
    }
    const candidates = new Set();
    collectCandidates(document, candidates);
    adoptFrom(candidates);
}
/** Remove every host-material marker. */
export function clearHostMaterial() {
    if (typeof document === 'undefined')
        return;
    for (const el of document.querySelectorAll(`[${HOST_MATERIAL_ATTR}]`))
        el.removeAttribute(HOST_MATERIAL_ATTR);
}
// ---------------------------------------------------------------------------
// Observers: catch newly mounted popovers in the next frame, re-check opened
// surfaces on a slow interval (hidden -> visible transitions).
// ---------------------------------------------------------------------------
let hostObserver = null;
let hostInterval = null;
let hostRaf = 0;
let hostRafIsTimeout = false;
const hostPending = new Set();
function scheduleHostFlush() {
    if (typeof window === 'undefined' || hostRaf !== 0)
        return;
    if (typeof window.requestAnimationFrame === 'function') {
        hostRafIsTimeout = false;
        hostRaf = window.requestAnimationFrame(() => {
            hostRaf = 0;
            flushHostPending();
        });
    }
    else {
        hostRafIsTimeout = true;
        hostRaf = window.setTimeout(() => {
            hostRaf = 0;
            flushHostPending();
        }, 16);
    }
}
function flushHostPending() {
    if (!gateOn()) {
        hostPending.clear();
        clearHostMaterial();
        return;
    }
    const batch = [...hostPending];
    hostPending.clear();
    if (batch.length > 0)
        adoptFrom(batch);
}
function onHostMutations(records) {
    for (const record of records) {
        if (record.type === 'attributes') {
            if (record.target instanceof HTMLElement && record.target.matches(CANDIDATE_SELECTOR)) {
                hostPending.add(record.target);
            }
            continue;
        }
        for (const added of record.addedNodes) {
            if (added instanceof Element)
                collectCandidates(added, hostPending);
        }
    }
    if (hostPending.size > 0)
        scheduleHostFlush();
}
/** Start watching the shell for host material surfaces. Idempotent. */
export function startHostMaterial() {
    if (typeof document === 'undefined' || typeof window === 'undefined')
        return;
    if (hostObserver === null && typeof MutationObserver !== 'undefined') {
        hostObserver = new MutationObserver(onHostMutations);
        hostObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['hidden', 'open', 'aria-hidden', 'class'],
        });
    }
    if (hostInterval === null) {
        hostInterval = window.setInterval(() => {
            if (document.visibilityState === 'visible')
                sweepHostMaterial();
        }, 5000);
    }
}
/** Stop observing and strip every host-material marker. */
export function stopHostMaterial() {
    hostObserver?.disconnect();
    hostObserver = null;
    if (typeof window !== 'undefined') {
        if (hostInterval !== null)
            window.clearInterval(hostInterval);
        if (hostRaf !== 0) {
            if (hostRafIsTimeout || typeof window.cancelAnimationFrame !== 'function')
                window.clearTimeout(hostRaf);
            else
                window.cancelAnimationFrame(hostRaf);
        }
    }
    hostInterval = null;
    hostRaf = 0;
    hostPending.clear();
    clearHostMaterial();
}
//# sourceMappingURL=host-material.js.map