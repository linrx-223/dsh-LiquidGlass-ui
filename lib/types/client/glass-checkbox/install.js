/**
 * GlassCheckbox skin for DSH's native `<input type="checkbox">` controls.
 *
 * The reference GlassCheckbox (LiquidGlass-Vue, MIT) is a 100-unit recessed
 * well with an accent fill, a self-drawing tick and a glass cap that bends
 * over it and turns into a lens while pressed. Here the same scene runs on
 * the site's shared glass-control runtime and is laid over any visible native
 * checkbox in DSH — the host's checkbox primitive, dialog acknowledgements,
 * third-party settings rows. Conversation transcript markdown task lists
 * (`[data-chat-flow]` / `[data-chat-anchor-key]`) keep the host's own
 * rendering instead of getting the glass box.
 *
 * Form semantics stay native: the real `<input>` is only made transparent
 * (`input[data-dsu-gcb-input]`), keeps its hit area, focus, keyboard
 * (Tab + Space), `name` / `required` / `disabled` / `indeterminate`, and the
 * canvas layer has `pointer-events: none`.
 */
import { getGlassRuntime, } from "../liquid-glass/upstream/controls/glass/runtime.js";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, } from "../liquid-glass/upstream/controls/glass/physics.js";
import { roundRect, scaleOptics } from "../liquid-glass/upstream/controls/glass/draw.js";
/** Poll cadence for state / theme / position sync (same family as the other enhancers). */
const POLL_MS = 180;
const UNITS = 100;
const MARGIN = { x: 40, top: 40, bottom: 120 };
/** The cap overhangs the box and bends it at rest too, so the glass always reads as glass. */
const CAP = 1.2;
const REST_BEND = 0.55;
const SWELL = 1.18;
/** The glass renders at least this big (reference `sm`) even over 13–16px host boxes. */
const MIN_BOX = 18;
const MAX_BOX = 28;
/** The check stroke draws itself in as the fill arrives. */
function drawMark(ctx, progress, cx, cy, b) {
    if (progress <= 0.02)
        return;
    const pts = [
        [-0.27, 0.02],
        [-0.08, 0.2],
        [0.29, -0.2],
    ].map(([px, py]) => [cx + (px ?? 0) * b, cy + (py ?? 0) * b]);
    const p0 = pts[0], p1 = pts[1], p2 = pts[2];
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = b * 0.13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([l1 + l2, l1 + l2]);
    ctx.lineDashOffset = (l1 + l2) * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
    ctx.restore();
}
/** Mixed state: the host's indeterminate checkbox (e.g. a partly selected group). */
function drawDash(ctx, progress, cx, cy, b) {
    if (progress <= 0.02)
        return;
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = b * 0.13;
    ctx.lineCap = 'round';
    ctx.globalAlpha *= Math.min(1, progress * 1.4);
    ctx.beginPath();
    ctx.moveTo(cx - b * 0.2, cy);
    ctx.lineTo(cx + b * 0.2, cy);
    ctx.stroke();
    ctx.restore();
}
function currentTheme() {
    return document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light';
}
function accentOf(input) {
    const value = getComputedStyle(input).getPropertyValue('--dsu-accent').trim();
    return value === '' ? null : value;
}
function buildSpec(inst) {
    const unit = inst.boxPx / UNITS;
    return {
        width: (UNITS + MARGIN.x * 2) * unit,
        height: (UNITS + MARGIN.top + MARGIN.bottom) * unit,
        unit,
        cursorLight: true,
        step(dt, reduced) {
            const target = inst.input.indeterminate || inst.input.checked ? 1 : 0;
            if (reduced) {
                inst.fill = { x: target, v: 0 };
                inst.press = { x: inst.pressed ? 1 : 0, v: 0 };
                return false;
            }
            const fill = stepSpring(inst.fill, target, 18, 1, dt);
            const press = stepSpring(inst.press, inst.pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
            return fill || press;
        },
        draw(bg, _fg, tokens) {
            const boxPx = inst.boxPx;
            const x = MARGIN.x * unit;
            const y = MARGIN.top * unit;
            const r = inst.radiusDesign * unit;
            // Recessed box, accent fill, then the mark — all beneath the glass.
            roundRect(bg, x, y, boxPx, boxPx, r);
            bg.fillStyle = tokens.well;
            bg.fill();
            const p = saturate(inst.fill.x);
            if (p > 0) {
                bg.save();
                bg.globalAlpha = p;
                roundRect(bg, x, y, boxPx, boxPx, r);
                bg.fillStyle = inst.accent ?? tokens.accent;
                bg.fill();
                if (inst.input.indeterminate)
                    drawDash(bg, p, x + boxPx / 2, y + boxPx / 2, boxPx);
                else
                    drawMark(bg, p, x + boxPx / 2, y + boxPx / 2, boxPx);
                bg.restore();
            }
            const scaled = scaleOptics(sliderOptics, (UNITS * CAP * SWELL) / 120);
            const optics = {
                ...scaled,
                restRefraction: scaled.refraction * REST_BEND,
                cornerRadius: inst.radiusDesign * CAP * SWELL,
            };
            const lens = pressedLens(inst.press.x, { w: UNITS * CAP, h: UNITS * CAP }, { w: UNITS * CAP * SWELL, h: UNITS * CAP * SWELL }, 0, optics);
            lens.radius = inst.radiusDesign * (lens.hy / (UNITS / 2));
            return { ...lens, x: MARGIN.x + UNITS / 2, y: MARGIN.top + UNITS / 2, stretchX: 1, stretchY: 1, shiftX: 0 };
        },
    };
}
function eligible(input, allowEnhanced = false) {
    if (input.type !== 'checkbox')
        return false;
    if (!allowEnhanced && input.hasAttribute('data-dsu-gcb-input'))
        return false;
    // Code-editor search panels and the chat composer keep their own chrome.
    if (input.closest('.cm-editor, .cm-panel, .cm-search, [data-composer-card]'))
        return false;
    // Conversation messages (markdown task lists, chat cards) keep the native box.
    if (input.closest('[data-chat-flow], [data-chat-anchor-key]'))
        return false;
    if (input.closest('[hidden]') !== null)
        return false;
    const rect = input.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10)
        return false;
    if (rect.width > 30 || rect.height > 30)
        return false;
    if (Math.abs(rect.width - rect.height) > 7)
        return false;
    return true;
}
function createInstance(input) {
    const parent = input.parentElement;
    if (parent === null)
        return null;
    const rect = input.getBoundingClientRect();
    const css = getComputedStyle(parent);
    const nativeCss = getComputedStyle(input);
    const nativeSize = Math.max(rect.width, rect.height);
    // Keep writing direction / layout out of it: the wrapper never participates in layout.
    const boxPx = Math.max(MIN_BOX, Math.min(MAX_BOX, Math.round(nativeSize)));
    const nativeRadius = parseFloat(nativeCss.borderTopLeftRadius) || 0;
    const circle = nativeRadius >= nativeSize * 0.45;
    const radiusDesign = circle ? UNITS / 2 : 30;
    const box = document.createElement('span');
    box.setAttribute('data-dsu-gcb-box', '');
    box.style.width = `${boxPx}px`;
    box.style.height = `${boxPx}px`;
    box.style.borderRadius = circle ? '50%' : `${(radiusDesign / UNITS) * 100}%`;
    box.style.pointerEvents = 'none';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.width = `${(UNITS + MARGIN.x * 2) * (boxPx / UNITS)}px`;
    canvas.style.height = `${(UNITS + MARGIN.top + MARGIN.bottom) * (boxPx / UNITS)}px`;
    canvas.style.left = `${-MARGIN.x * (boxPx / UNITS)}px`;
    canvas.style.top = `${-MARGIN.top * (boxPx / UNITS)}px`;
    box.append(canvas);
    // Hide small, empty decorative siblings (the host's tick mark / dash, a custom box span).
    const hidSiblings = [];
    for (const child of Array.from(parent.children)) {
        if (child === input || child === box)
            continue;
        if (child.getAttribute('data-dsu-gcb-hide') !== null) {
            hidSiblings.push(child);
            continue;
        }
        const tag = child.tagName;
        if (tag !== 'SPAN' && tag !== 'SVG' && tag !== 'I' && tag !== 'IMG')
            continue;
        if ((child.textContent ?? '').trim() !== '')
            continue;
        const r = child.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0 || r.width > 40 || r.height > 40)
            continue;
        child.setAttribute('data-dsu-gcb-hide', '');
        hidSiblings.push(child);
    }
    const parentPositioned = css.position === 'static';
    if (parentPositioned)
        parent.style.position = 'relative';
    input.setAttribute('data-dsu-gcb-input', '');
    parent.append(box);
    const theme = currentTheme();
    box.setAttribute('data-theme', theme);
    const abort = new AbortController();
    const signal = abort.signal;
    const inst = {
        input, parent, box, canvas, boxPx, radiusDesign, hidSiblings, parentPositioned, abort,
        view: null, disposed: false,
        fill: { x: input.checked || input.indeterminate ? 1 : 0, v: 0 },
        press: { x: 0, v: 0 },
        pressed: false,
        accent: accentOf(input),
        theme,
        disabled: input.disabled,
        lastLeft: Number.NaN,
        lastTop: Number.NaN,
    };
    if (input.disabled)
        box.style.opacity = '0.45';
    const press = (value) => {
        inst.pressed = value;
        inst.view?.invalidate();
    };
    input.addEventListener('pointerdown', () => { press(true); }, { signal });
    input.addEventListener('pointerup', () => { press(false); }, { signal });
    input.addEventListener('pointerleave', () => { press(false); }, { signal });
    input.addEventListener('pointercancel', () => { press(false); }, { signal });
    input.addEventListener('change', () => { inst.view?.invalidate(); }, { signal });
    input.addEventListener('input', () => { inst.view?.invalidate(); }, { signal });
    const spec = buildSpec(inst);
    void getGlassRuntime()
        .then(runtime => runtime.createView(canvas, () => spec))
        .then((view) => {
        if (inst.disposed) {
            view.dispose();
            return;
        }
        inst.view = view;
        view.invalidate();
    })
        .catch(() => { });
    return inst;
}
function position(inst) {
    const { input, parent, box, boxPx } = inst;
    const rect = input.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    const css = getComputedStyle(parent);
    const borderLeft = parseFloat(css.borderLeftWidth) || 0;
    const borderTop = parseFloat(css.borderTopWidth) || 0;
    const left = rect.left - parentRect.left - borderLeft + parent.scrollLeft + rect.width / 2 - boxPx / 2;
    const top = rect.top - parentRect.top - borderTop + parent.scrollTop + rect.height / 2 - boxPx / 2;
    if (!(Math.abs(left - inst.lastLeft) <= 0.25)) {
        inst.lastLeft = left;
        box.style.left = `${left}px`;
    }
    if (!(Math.abs(top - inst.lastTop) <= 0.25)) {
        inst.lastTop = top;
        box.style.top = `${top}px`;
    }
}
function destroy(inst) {
    inst.disposed = true;
    inst.abort.abort();
    inst.view?.dispose();
    inst.view = null;
    inst.box.remove();
    inst.input.removeAttribute('data-dsu-gcb-input');
    for (const el of inst.hidSiblings)
        el.removeAttribute('data-dsu-gcb-hide');
    if (inst.parentPositioned)
        inst.parent.style.position = '';
}
/**
 * Install the global checkbox skin. Returns a disposer.
 * @param options - enable gate.
 * @returns disposer restoring every native checkbox.
 */
export function installGlassCheckbox(options = {}) {
    const getEnabled = options.getEnabled ?? (() => true);
    const instances = new Map();
    let disposed = false;
    const sync = () => {
        if (disposed)
            return;
        const enabled = getEnabled() && document.documentElement.getAttribute('data-dsu-active') === '1';
        // Drop instances whose input vanished or the gate closed.
        for (const [input, inst] of instances) {
            if (!enabled || !input.isConnected || !eligible(input, true)) {
                destroy(inst);
                instances.delete(input);
            }
        }
        if (!enabled)
            return;
        for (const input of document.querySelectorAll('input[type="checkbox"]')) {
            let inst = instances.get(input);
            if (inst === undefined) {
                if (!eligible(input))
                    continue;
                const created = createInstance(input);
                if (created === null)
                    continue;
                instances.set(input, created);
                inst = created;
            }
            position(inst);
            const theme = currentTheme();
            if (theme !== inst.theme) {
                inst.theme = theme;
                inst.box.setAttribute('data-theme', theme);
                inst.view?.invalidate();
            }
            const accent = accentOf(input);
            if (accent !== inst.accent) {
                inst.accent = accent;
                inst.view?.invalidate();
            }
            if (input.disabled !== inst.disabled) {
                inst.disabled = input.disabled;
                inst.box.style.opacity = input.disabled ? '0.45' : '';
            }
            // Re-hide decorative siblings React may re-create on a re-render of its Checkbox.
            for (const child of Array.from(inst.parent.children)) {
                if (child === input || child === inst.box)
                    continue;
                if (child.getAttribute('data-dsu-gcb-hide') !== null)
                    continue;
                const tag = child.tagName;
                if (tag !== 'SPAN' && tag !== 'SVG' && tag !== 'I' && tag !== 'IMG')
                    continue;
                if ((child.textContent ?? '').trim() !== '')
                    continue;
                const r = child.getBoundingClientRect();
                if (r.width > 0 && r.height > 0 && r.width <= 40 && r.height <= 40)
                    child.setAttribute('data-dsu-gcb-hide', '');
            }
        }
    };
    const timer = setInterval(sync, POLL_MS);
    if (document.readyState === 'complete')
        sync();
    else if (typeof window !== 'undefined')
        window.addEventListener('load', sync, { once: true });
    return () => {
        disposed = true;
        clearInterval(timer);
        if (typeof window !== 'undefined')
            window.removeEventListener('load', sync);
        for (const inst of instances.values())
            destroy(inst);
        instances.clear();
    };
}
//# sourceMappingURL=install.js.map