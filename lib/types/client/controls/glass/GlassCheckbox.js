import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * The reference site's glass checkbox (GlassCheckbox.vue, MIT): a recessed
 * box with an accent fill and a glass cap that overhangs and bends it. The
 * cap becomes a lens while pressed, so the tick always reads as glass.
 */
import { useEffect, useRef } from 'react';
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, } from "../../liquid-glass/upstream/controls/glass/physics.js";
import { roundRect, scaleOptics } from "../../liquid-glass/upstream/controls/glass/draw.js";
import { useGlassCanvas, useGlassTheme } from "./useGlassCanvas.js";
import css from './GlassControls.module.css';
const BOX_SIZES = { sm: 18, md: 22, lg: 28 };
const BOX = 100;
const MARGIN = { x: 40, top: 40, bottom: 120 };
/** The cap overhangs the box and bends it at rest too. */
const CAP = 1.2;
const REST_BEND = 0.55;
/** The check stroke draws itself in as the fill arrives. */
function drawMark(ctx, progress, cx, cy, b) {
    if (progress <= 0.02)
        return;
    const pts = [
        [-0.27, 0.02],
        [-0.08, 0.2],
        [0.29, -0.2],
    ].map(([px, py]) => [cx + px * b, cy + py * b]);
    const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = b * 0.13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([l1 + l2, l1 + l2]);
    ctx.lineDashOffset = (l1 + l2) * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.stroke();
    ctx.restore();
}
/**
 * Render one reference glass checkbox.
 * @param props - state, change callback and shape.
 * @returns the checkbox button.
 */
export function GlassCheckbox({ checked, onChange, label, description, shape = 'rounded', size = 'md', disabled = false, required = false, name, indeterminate = false, swell = 1.18, theme: themeOverride, color, className, }) {
    const shellTheme = useGlassTheme();
    const theme = themeOverride ?? shellTheme;
    const checkedRef = useRef(checked);
    checkedRef.current = checked;
    const colorRef = useRef(color);
    colorRef.current = color;
    const simRef = useRef({ fill: { x: checked ? 1 : 0, v: 0 }, press: { x: 0, v: 0 } });
    const pressedRef = useRef(false);
    const box = BOX_SIZES[size];
    const unit = box / BOX;
    const radius = shape === 'circle' ? BOX / 2 : 30;
    const width = (BOX + MARGIN.x * 2) * unit;
    const height = (BOX + MARGIN.top + MARGIN.bottom) * unit;
    const { canvasRef, ready, invalidate } = useGlassCanvas(() => ({
        width,
        height,
        unit,
        cursorLight: true,
        step(dt, reduced) {
            const s = simRef.current;
            if (reduced) {
                s.fill = { x: checkedRef.current ? 1 : 0, v: 0 };
                s.press = { x: pressedRef.current ? 1 : 0, v: 0 };
                return false;
            }
            const fill = stepSpring(s.fill, checkedRef.current ? 1 : 0, 18, 1, dt);
            const press = stepSpring(s.press, pressedRef.current ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
            return fill || press;
        },
        draw(bg, _fg, tokens) {
            const s = simRef.current;
            const x = MARGIN.x * unit;
            const y = MARGIN.top * unit;
            const r = (radius / BOX) * box;
            roundRect(bg, x, y, box, box, r);
            bg.fillStyle = tokens.well;
            bg.fill();
            const p = saturate(s.fill.x);
            if (p > 0) {
                bg.save();
                bg.globalAlpha = p;
                roundRect(bg, x, y, box, box, r);
                bg.fillStyle = colorRef.current ?? tokens.accent;
                bg.fill();
                if (indeterminate) {
                    bg.strokeStyle = '#ffffff';
                    bg.lineWidth = box * 0.13;
                    bg.lineCap = 'round';
                    bg.beginPath();
                    bg.moveTo(x + box * 0.3, y + box / 2);
                    bg.lineTo(x + box * 0.7, y + box / 2);
                    bg.stroke();
                }
                else {
                    drawMark(bg, p, x + box / 2, y + box / 2, box);
                }
                bg.restore();
            }
            const scaled = scaleOptics(sliderOptics, (BOX * CAP * swell) / 120);
            const optics = { ...scaled, restRefraction: scaled.refraction * REST_BEND, cornerRadius: radius * CAP * swell };
            const lens = pressedLens(s.press.x, { w: BOX * CAP, h: BOX * CAP }, { w: BOX * CAP * swell, h: BOX * CAP * swell }, 0, optics);
            lens.radius = radius * (lens.hy / (BOX / 2));
            return {
                ...lens,
                x: MARGIN.x + BOX / 2,
                y: MARGIN.top + BOX / 2,
                stretchX: 1,
                stretchY: 1,
                shiftX: 0,
            };
        },
    }));
    useEffect(() => { invalidate(); }, [invalidate, theme, color, shape, size, swell, indeterminate]);
    useEffect(() => { invalidate(); }, [invalidate, checked]);
    const press = (value) => {
        pressedRef.current = value;
        invalidate();
    };
    const text = label === '' ? null : (_jsxs("span", { className: css.checkboxText, children: [_jsx("span", { className: css.switchLabel, children: label }), description !== undefined ? _jsx("span", { className: css.switchDesc, children: description }) : null] }));
    return (_jsxs("div", { className: [css.checkboxWrap, className].filter(Boolean).join(' '), "data-theme": theme, children: [_jsxs("button", { type: "button", role: "checkbox", "aria-checked": indeterminate ? 'mixed' : checked, "aria-required": required || undefined, "data-name": name, "aria-label": label, title: label, disabled: disabled, className: css.checkboxButton, style: { width: box, height: box, borderRadius: shape === 'circle' ? '50%' : `${(radius / BOX) * 100}%` }, onClick: () => { onChange(!checked); }, onPointerDown: (event) => {
                    if (event.button === 0)
                        press(true);
                }, onPointerUp: () => press(false), onPointerLeave: () => press(false), onPointerCancel: () => press(false), onKeyDown: (event) => {
                    if (event.key !== ' ' && event.key !== 'Enter')
                        return;
                    event.preventDefault();
                    onChange(!checked);
                }, children: [ready ? null : (_jsx("span", { className: checked || indeterminate ? `${css.checkboxFallback} ${css.checkboxFallbackOn}` : css.checkboxFallback, "aria-hidden": "true", children: indeterminate ? '–' : checked ? '✓' : '' })), _jsx("canvas", { ref: canvasRef, "aria-hidden": "true", className: css.checkboxCanvas, style: {
                            left: -MARGIN.x * unit,
                            top: -MARGIN.top * unit,
                            width,
                            height,
                        } })] }), text] }));
}
//# sourceMappingURL=GlassCheckbox.js.map