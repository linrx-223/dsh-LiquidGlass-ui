import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * CSS-side members of the reference glass kit (LiquidGlass-Vue, MIT): the
 * tinted-glass button, segmented control, input, card, badge, accordion and
 * toast. The canvas controls (switch / checkbox / slider) live in their own
 * files; these share the site's tint, rim and spring motion without a lens.
 */
import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, } from 'react';
import { createPortal } from 'react-dom';
import { MOTION } from "./motion.js";
import css from './GlassControls.module.css';
/**
 * Render one tinted-glass button.
 * @param props - variant, size, icon-only flag and native button props.
 * @returns the button.
 */
export function GlassButton({ variant = 'default', size = 'md', iconOnly = false, className, type = 'button', ...rest }) {
    const classes = [
        css.glassButton,
        variant !== 'default' ? css[variant] : '',
        size === 'sm' ? css.small : '',
        iconOnly ? css.iconOnly : '',
        className ?? '',
    ].filter(Boolean).join(' ');
    return _jsx("button", { type: type, className: classes, ...rest });
}
/**
 * Render a segmented control with a sliding glass highlight.
 * @param props - options, current value and callback.
 * @returns the segmented control.
 */
export function GlassSegmented({ options, value, onChange, label, className, idOf, panelId, }) {
    const wrapRef = useRef(null);
    const gliderRef = useRef(null);
    const [glider, setGlider] = useState(null);
    const [moving, setMoving] = useState(false);
    const previousValue = useRef(value);
    const previousGlide = useRef(null);
    const moveTimer = useRef(0);
    useLayoutEffect(() => {
        const wrap = wrapRef.current;
        if (wrap === null)
            return undefined;
        const measure = () => {
            const active = wrap.querySelector('[data-on="1"]');
            if (active === null) {
                setGlider(null);
                previousGlide.current = null;
                return;
            }
            const next = { left: active.offsetLeft, width: active.offsetWidth };
            const before = previousGlide.current;
            const valueChanged = previousValue.current !== value;
            previousValue.current = value;
            setGlider(next);
            previousGlide.current = next;
            if (!valueChanged || before === null)
                return;
            /* 参考站 GlassTravelLens：高亮先隐去，再由 SPRINGS.slide 把透镜迁到新位置
               （ω14 ζ0.75，约 460ms，带一点回弹）。CSS 过渡做不到回弹，用 WAAPI。 */
            const node = gliderRef.current;
            if (node === null || typeof node.animate !== 'function')
                return;
            node.animate([
                { left: `${before.left}px`, width: `${before.width}px` },
                { left: `${next.left}px`, width: `${next.width}px` },
            ], { duration: MOTION.slide.ms, easing: MOTION.slide.easing });
            setMoving(true);
            window.clearTimeout(moveTimer.current);
            moveTimer.current = window.setTimeout(() => { setMoving(false); }, MOTION.slide.ms);
        };
        measure();
        if (typeof ResizeObserver === 'undefined')
            return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(wrap);
        return () => {
            observer.disconnect();
            window.clearTimeout(moveTimer.current);
        };
    }, [value, options.length]);
    const onKeyDown = (event) => {
        const index = options.findIndex(option => option.value === value);
        if (index < 0)
            return;
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
            next = (index + 1) % options.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
            next = (index - 1 + options.length) % options.length;
        else if (event.key === 'Home')
            next = 0;
        else if (event.key === 'End')
            next = options.length - 1;
        if (next === null)
            return;
        const option = options[next];
        if (option.disabled === true)
            return;
        event.preventDefault();
        onChange(option.value);
        wrapRef.current?.querySelector(`[data-value="${CSS.escape(option.value)}"]`)?.focus();
    };
    return (_jsxs("div", { ref: wrapRef, className: [css.segment, className].filter(Boolean).join(' '), role: "tablist", "aria-label": label, "data-moving": moving ? '1' : undefined, onKeyDown: onKeyDown, children: [glider !== null ? (_jsx("span", { ref: gliderRef, className: css.segmentGlider, style: { left: glider.left, width: glider.width }, "aria-hidden": "true" })) : null, options.map(option => (_jsx("button", { id: idOf?.(option.value), type: "button", role: "tab", "aria-selected": option.value === value, "aria-controls": panelId, tabIndex: option.value === value ? 0 : -1, "data-on": option.value === value ? '1' : '0', "data-value": option.value, disabled: option.disabled, className: option.value === value ? `${css.segmentItem} ${css.segmentItemOn}` : css.segmentItem, onClick: () => { if (option.value !== value)
                    onChange(option.value); }, children: option.label }, option.value)))] }));
}
/**
 * A reference-glass text field (GlassInput sm/md): a pill body with an inset
 * top highlight, a focus ring on the whole field and the site's clear
 * droplet. DSH uses the site's 32px `sm` tier so settings rows keep their
 * height.
 */
export const GlassInput = forwardRef(function GlassInput({ className, clearable = false, clearLabel = '清空', size = 'sm', leading, value, onChange, disabled, ...rest }, ref) {
    const filled = value !== undefined && value !== null && String(value) !== '';
    const clear = () => {
        onChange?.({ target: { value: '' } });
    };
    return (_jsxs("span", { className: [
            css.glassField,
            size === 'md' ? css.glassFieldMd : '',
            disabled === true ? css.glassFieldDisabled : '',
            className ?? '',
        ].filter(Boolean).join(' '), children: [leading !== undefined ? _jsx("span", { "aria-hidden": "true", children: leading }) : null, _jsx("input", { ref: ref, className: css.glassFieldInput, value: value, onChange: onChange, disabled: disabled, ...rest }), clearable ? (_jsx("button", { type: "button", className: filled ? `${css.glassFieldClear} ${css.glassFieldClearOn}` : css.glassFieldClear, "aria-label": clearLabel, "aria-hidden": !filled || undefined, tabIndex: filled ? 0 : -1, disabled: disabled, onClick: clear, children: _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { d: "M7 7l10 10M17 7 7 17" }) }) })) : null] }));
});
/**
 * The reference glass search field (GlassSearch at DSH scale): a magnifier, a
 * transparent native search input, the site's clear droplet and an optional
 * keycap hint. Shares the pill body/focus ring with {@link GlassInput}.
 */
export const GlassSearch = forwardRef(function GlassSearch({ className, clearLabel = '清空', size = 'sm', onClear, shortcut, value, onChange, disabled, ...rest }, ref) {
    const filled = value !== undefined && value !== null && String(value) !== '';
    const clear = () => {
        onChange?.({ target: { value: '' } });
        onClear?.();
    };
    return (_jsxs("span", { className: [
            css.glassField,
            css.glassSearch,
            size === 'md' ? css.glassFieldMd : '',
            disabled === true ? css.glassFieldDisabled : '',
            className ?? '',
        ].filter(Boolean).join(' '), children: [_jsxs("svg", { className: css.searchIcon, viewBox: "0 0 16 16", "aria-hidden": "true", children: [_jsx("circle", { cx: "7", cy: "7", r: "4.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }), _jsx("path", { d: "M10.4 10.4 13.4 13.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" })] }), _jsx("input", { ref: ref, type: "search", className: css.glassFieldInput, value: value, onChange: onChange, disabled: disabled, ...rest }), shortcut !== undefined && !filled ? _jsx("kbd", { className: css.searchKbd, children: shortcut }) : null, _jsx("button", { type: "button", className: filled ? `${css.glassFieldClear} ${css.glassFieldClearOn}` : css.glassFieldClear, "aria-label": clearLabel, "aria-hidden": !filled || undefined, tabIndex: filled ? 0 : -1, disabled: disabled, onClick: clear, children: _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { d: "M7 7l10 10M17 7 7 17" }) }) })] }));
});
/**
 * The reference glass select trigger (GlassSelect, adapted to DSH's 32px
 * control height): a glass pill, a muted chevron that turns on open, and the
 * accent focus ring. The popup stays the host's glass Menu.
 */
export const GlassSelectTrigger = forwardRef(function GlassSelectTrigger({ text, open = false, size = 'md', placeholder = false, className, ...rest }, ref) {
    return (_jsxs("button", { ref: ref, type: "button", "aria-haspopup": "menu", "aria-expanded": open, className: [
            css.selectTrigger,
            size === 'sm' ? css.selectSmall : '',
            open ? css.selectOpen : '',
            className ?? '',
        ].filter(Boolean).join(' '), ...rest, children: [_jsx("span", { className: [css.selectText, placeholder ? css.selectPlaceholder : ''].filter(Boolean).join(' '), children: text === '' ? '\u00a0' : text }), _jsx("svg", { className: css.selectChevron, width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true", children: _jsx("path", { d: "M4 6.5 8 10.5 12 6.5", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" }) })] }));
});
/** Trigger text for the current selection. */
function selectText(options, value, values, multiple, placeholder) {
    if (!multiple)
        return options.find(option => option.id === value)?.label ?? placeholder;
    const labels = options.filter(option => values?.includes(option.id) === true).map(option => option.label);
    return labels.length === 0 ? placeholder : labels.join(' · ');
}
/**
 * The reference GlassSelect: a glass trigger pill that expands its own glass
 * option list (the site's GlassSelect popup) instead of the host Menu. The
 * popup is portaled, placed under the trigger (flips above when short on
 * space), closes on outside press / scroll / resize / Escape, and supports
 * arrow keys, Home/End, Enter and multi-select checkboxes.
 */
export function GlassSelect({ label, value, values, multiple = false, options, onChange, onToggle, placeholder = '', disabled = false, name, required = false, tempo = 'default', showLabel = false, id, align = 'start', size = 'md', className, }) {
    const autoId = useId();
    const triggerId = id ?? (showLabel ? autoId : undefined);
    const durationScale = tempo === 'quick' ? 0.6 : 1;
    const rowStagger = tempo === 'quick' ? 10 : MOTION.rowStaggerMs;
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [active, setActive] = useState(-1);
    const [placement, setPlacement] = useState(null);
    const triggerRef = useRef(null);
    const panelRef = useRef(null);
    const panelId = useId();
    const text = selectText(options, value, values, multiple, placeholder);
    const hasSelection = multiple
        ? options.some(option => values?.includes(option.id) === true)
        : options.some(option => option.id === value);
    const selectedIndex = options.findIndex(option => (multiple ? values?.includes(option.id) === true : option.id === value));
    const firstEnabled = options.findIndex(option => option.disabled !== true);
    const lastEnabled = (() => {
        for (let i = options.length - 1; i >= 0; i -= 1) {
            if (options[i]?.disabled !== true)
                return i;
        }
        return -1;
    })();
    /* Place the popup under the trigger; flip above when the space below is too
       short. The width never drops under 180px so short triggers keep a legible
       list, and the panel is clamped inside the viewport. */
    const place = useCallback(() => {
        const trigger = triggerRef.current;
        if (trigger === null)
            return;
        const rect = trigger.getBoundingClientRect();
        const width = Math.max(rect.width, 180);
        const gap = 6;
        const spaceBelow = window.innerHeight - rect.bottom - gap;
        const spaceAbove = rect.top - gap;
        const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
        const left = Math.max(8, Math.min(align === 'end' ? rect.right - width : rect.left, window.innerWidth - width - 8));
        const maxHeight = Math.max(140, Math.min(320, openUp ? spaceAbove : spaceBelow));
        setPlacement(openUp
            ? { left, width, maxHeight, bottom: window.innerHeight - rect.top + gap }
            : { left, width, maxHeight, top: rect.bottom + gap });
    }, [align]);
    useEffect(() => {
        if (open) {
            setMounted(true);
            return undefined;
        }
        if (!mounted)
            return undefined;
        /* 收起：参考站弹层的关闭弹簧（quick tempo，临界阻尼约 200ms）。面板先留在
           DOM 里播完再卸载，点击/选择不会「瞬间消失」。 */
        const node = panelRef.current;
        if (node === null || typeof node.animate !== 'function') {
            setMounted(false);
            return undefined;
        }
        const animation = node.animate([
            { opacity: 1, transform: 'none', filter: 'blur(0px)' },
            { opacity: 0, transform: 'translateY(-4px) scale(0.98)', filter: 'blur(4px)' },
        ], { duration: MOTION.popupClose.ms * durationScale, easing: MOTION.popupClose.easing, fill: 'both' });
        let settled = false;
        let timer = 0;
        const finish = () => {
            if (settled)
                return;
            settled = true;
            window.clearTimeout(timer);
            setMounted(false);
        };
        animation.onfinish = finish;
        animation.oncancel = finish;
        /* 窗口被遮挡时 document 时间线会暂停，动画可能永远不 finish；用计时器兜底。 */
        timer = window.setTimeout(finish, MOTION.popupClose.ms * durationScale + 80);
        return () => {
            /* 清理时只取消动画，不再回写 mounted：快速重新打开时旧动画的清理
               不能把刚挂载的面板再次卸载。 */
            window.clearTimeout(timer);
            animation.onfinish = null;
            animation.oncancel = null;
            animation.cancel();
        };
    }, [open, mounted]);
    /* 展开：参考站弹层的打开弹簧（开 250ms / 关 200ms，同一套 quick tempo），
       从触发条上方 6px、0.96 倍、6px 模糊处落位。 */
    useLayoutEffect(() => {
        if (!mounted)
            return;
        const node = panelRef.current;
        if (node === null || typeof node.animate !== 'function')
            return;
        node.animate([
            { opacity: 0, transform: 'translateY(-6px) scale(0.96)', filter: 'blur(6px)' },
            { opacity: 1, transform: 'none', filter: 'blur(0px)' },
        ], { duration: MOTION.popupOpen.ms * durationScale, easing: MOTION.popupOpen.easing, fill: 'both' });
    }, [mounted]);
    useEffect(() => {
        if (!open)
            return undefined;
        place();
        const onPointerDown = (event) => {
            const target = event.target;
            if (!(target instanceof Node))
                return;
            if (triggerRef.current?.contains(target) === true)
                return;
            if (panelRef.current?.contains(target) === true)
                return;
            setOpen(false);
        };
        const onScroll = (event) => {
            const target = event.target;
            if (target instanceof Node && panelRef.current?.contains(target) === true)
                return;
            setOpen(false);
        };
        const onResize = () => { setOpen(false); };
        document.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('scroll', onScroll, true);
        window.addEventListener('resize', onResize);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true);
            window.removeEventListener('scroll', onScroll, true);
            window.removeEventListener('resize', onResize);
        };
    }, [open, place]);
    /* Keep the active row visible while arrowing through a long list. */
    useEffect(() => {
        if (!open || active < 0)
            return;
        const row = panelRef.current?.querySelector(`[data-index="${active}"]`);
        if (row !== null && row !== undefined && typeof row.scrollIntoView === 'function') {
            row.scrollIntoView({ block: 'nearest' });
        }
    }, [open, active]);
    const choose = (optionId) => {
        const option = options.find(entry => entry.id === optionId);
        if (option === undefined || option.disabled === true)
            return;
        if (multiple) {
            onToggle?.(optionId);
            return;
        }
        setOpen(false);
        triggerRef.current?.focus();
        if (optionId !== value)
            onChange?.(optionId);
    };
    /** Next enabled row in `delta` direction (wraps). */
    const step = (from, delta) => {
        const count = options.length;
        if (count === 0)
            return -1;
        let index = from;
        for (let i = 0; i < count; i += 1) {
            index = (index + delta + count) % count;
            if (options[index]?.disabled !== true)
                return index;
        }
        return from;
    };
    /* 键盘统一走 handleKey：React 合成事件与文档捕获监听共用同一套逻辑，
       这样宿主弹窗的焦点管理/方向键拦截不会吞掉选项列表的按键。 */
    const handleKey = (key, event) => {
        // 关闭时只接管 ↓/↑ 打开列表；Enter/Space 留给按钮自身的点击。
        if (!open) {
            if (key === 'ArrowDown' || key === 'ArrowUp') {
                event.preventDefault();
                setActive(selectedIndex >= 0 ? selectedIndex : firstEnabled);
                setOpen(true);
            }
            return;
        }
        if (key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            triggerRef.current?.focus();
            return;
        }
        if (key === 'Tab') {
            setOpen(false);
            return;
        }
        if (key === 'ArrowDown') {
            event.preventDefault();
            event.stopPropagation();
            setActive(step(active, 1));
            return;
        }
        if (key === 'ArrowUp') {
            event.preventDefault();
            event.stopPropagation();
            setActive(step(active, -1));
            return;
        }
        if (key === 'Home') {
            event.preventDefault();
            event.stopPropagation();
            setActive(firstEnabled);
            return;
        }
        if (key === 'End') {
            event.preventDefault();
            event.stopPropagation();
            setActive(lastEnabled);
            return;
        }
        if (key === 'Enter' || key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            const option = options[active];
            if (option !== undefined)
                choose(option.id);
        }
    };
    const keyRef = useRef(handleKey);
    keyRef.current = handleKey;
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.isComposing)
                return;
            const focused = document.activeElement;
            const onTrigger = focused === triggerRef.current;
            const inPanel = open && focused !== null && panelRef.current?.contains(focused) === true;
            if (!onTrigger && !inPanel)
                return;
            keyRef.current(event.key, event);
        };
        document.addEventListener('keydown', onKeyDown, true);
        return () => { document.removeEventListener('keydown', onKeyDown, true); };
    }, [open]);
    const onPanelKeyDown = (event) => {
        handleKey(event.key, event);
    };
    const trigger = (_jsx(GlassSelectTrigger, { ref: triggerRef, id: triggerId, text: text, placeholder: text === '' || !hasSelection, open: open, size: size, disabled: disabled, role: "combobox", "aria-label": label, "aria-haspopup": "listbox", "aria-expanded": open, "aria-controls": open ? panelId : undefined, "aria-activedescendant": open && active >= 0 ? `${panelId}-${active}` : undefined, "aria-required": required || undefined, title: text, className: showLabel ? [className, css.selectTriggerWide].filter(Boolean).join(' ') : className, onKeyDown: onPanelKeyDown, onClick: () => {
            if (open) {
                setOpen(false);
                return;
            }
            setActive(selectedIndex >= 0 ? selectedIndex : firstEnabled);
            setOpen(true);
        } }));
    return (_jsxs(_Fragment, { children: [showLabel ? (_jsxs("div", { className: css.selectField, children: [_jsx("label", { className: css.selectFieldLabel, htmlFor: triggerId, children: label }), trigger] })) : trigger, name !== undefined ? (_jsxs("select", { name: name, required: required, disabled: disabled, hidden: true, "aria-hidden": "true", tabIndex: -1, value: multiple ? (values?.[0] ?? '') : (value ?? ''), onChange: () => { }, children: [_jsx("option", { value: "", disabled: required }), options.map(option => (_jsx("option", { value: option.id, disabled: option.disabled, children: option.label }, option.id)))] })) : null, mounted && placement !== null ? createPortal(_jsx("div", { ref: panelRef, id: panelId, role: "listbox", "aria-label": label, "aria-multiselectable": multiple || undefined, "aria-activedescendant": active >= 0 ? `${panelId}-${active}` : undefined, "aria-hidden": open ? undefined : true, "data-closing": open ? undefined : '1', tabIndex: -1, className: css.selectPanel, style: {
                    left: placement.left,
                    width: placement.width,
                    maxHeight: placement.maxHeight,
                    top: placement.top,
                    bottom: placement.bottom,
                }, onKeyDown: onPanelKeyDown, children: options.map((option, index) => {
                    const selected = multiple ? values?.includes(option.id) === true : option.id === value;
                    return (_jsxs("button", { id: `${panelId}-${index}`, type: "button", role: "option", "aria-selected": selected, disabled: option.disabled, "data-index": index, "data-active": index === active ? '1' : '0', className: [
                            css.selectPanelRow,
                            css.selectPanelRowIn,
                            selected ? css.selectPanelRowSelected : '',
                        ].filter(Boolean).join(' '), style: { animationDelay: `${Math.min(index, 8) * rowStagger}ms` }, onPointerEnter: () => { setActive(index); }, onClick: () => { choose(option.id); }, children: [multiple ? (_jsx("span", { "aria-hidden": "true", className: selected ? `${css.selectPanelBox} ${css.selectPanelBoxOn}` : css.selectPanelBox, children: _jsx("svg", { viewBox: "0 0 12 12", children: _jsx("path", { d: "M2 6.2 4.6 8.8 10 3.4" }) }) })) : null, option.icon !== undefined ? _jsx("span", { className: css.selectPanelIcon, "aria-hidden": "true", children: option.icon }) : null, _jsx("span", { className: css.selectPanelLabel, children: option.label }), !multiple && selected ? (_jsx("svg", { className: css.selectPanelCheck, viewBox: "0 0 16 16", "aria-hidden": "true", children: _jsx("path", { d: "M3.4 8.4 6.6 11.6 12.8 4.6", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" }) })) : null] }, option.id));
                }) }), document.body) : null] }));
}
/** A translucent glass card surface. */
export function GlassCard({ children, className }) {
    return _jsx("div", { className: [css.glassCard, className].filter(Boolean).join(' '), children: children });
}
/** A small glass pill (tags such as 当前 / 预览 / 新功能). */
export function GlassBadge({ children, accent = false, className }) {
    return (_jsx("span", { className: [css.glassBadge, accent ? css.badgeAccent : '', className].filter(Boolean).join(' '), children: children }));
}
/**
 * Render a collapsible glass card.
 * @param props - title, body, initial state and optional badge.
 * @returns the accordion.
 */
export function GlassAccordion({ title, children, defaultOpen = true, badge, className }) {
    const [open, setOpen] = useState(defaultOpen);
    const id = useId();
    return (_jsxs("div", { className: [css.glassCard, css.accordion, open ? css.accordionOpen : '', className].filter(Boolean).join(' '), children: [_jsxs("button", { type: "button", className: css.accordionHead, "aria-expanded": open, "aria-controls": id, onClick: () => { setOpen(current => !current); }, children: [_jsx("span", { children: title }), _jsxs("span", { style: { display: 'inline-flex', alignItems: 'center', gap: 8 }, children: [badge, _jsx("svg", { className: css.accordionChevron, width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true", children: _jsx("path", { d: "M4 6.5 8 10.5 12 6.5", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" }) })] })] }), _jsx("div", { className: css.accordionBody, id: id, "aria-hidden": !open, children: _jsx("div", { className: css.accordionInner, children: _jsx("div", { className: css.accordionContent, children: children }) }) })] }));
}
/* ── Toast ──────────────────────────────────────────────────────────────── */
let toastHost = null;
/** Append one glass toast to the shell (used for copy / save feedback). */
export function showToast(message, options = {}) {
    if (typeof document === 'undefined')
        return;
    if (toastHost === null || !toastHost.isConnected) {
        toastHost = document.createElement('div');
        toastHost.className = css.toaster;
        toastHost.setAttribute('aria-live', 'polite');
        document.body.appendChild(toastHost);
    }
    const item = document.createElement('div');
    item.className = options.error === true ? `${css.toast} ${css.toastError}` : css.toast;
    item.textContent = message;
    toastHost.appendChild(item);
    /* 参考站 toast-motion.ARRIVE：从下方 40px、0.8 倍、10px 模糊处弹入
       （ω16 ζ0.6，约 600ms 收敛）；离场 150ms、放大到 1.03 淡出。 */
    if (typeof item.animate === 'function') {
        item.animate([
            { opacity: 0, transform: 'translateY(40px) scale(0.8)', filter: 'blur(10px)' },
            { opacity: 1, transform: 'none', filter: 'blur(0px)' },
        ], { duration: MOTION.toastIn.ms, easing: MOTION.toastIn.easing, fill: 'both' });
    }
    const remove = () => {
        if (typeof item.animate !== 'function') {
            item.remove();
            return;
        }
        const leave = item.animate([
            { opacity: 1, transform: 'none' },
            { opacity: 0, transform: `scale(${MOTION.toastOutScale})` },
        ], { duration: MOTION.toastOutMs, easing: 'ease-out', fill: 'both' });
        leave.onfinish = () => { item.remove(); };
    };
    window.setTimeout(remove, options.duration ?? 2400);
}
//# sourceMappingURL=GlassPrimitives.js.map