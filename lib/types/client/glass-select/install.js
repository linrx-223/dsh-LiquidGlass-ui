/**
 * GlassSelect skin for DSH's native `<select>` controls (single-select).
 *
 * Reference GlassSelect (LiquidGlass-Vue, MIT): a glass pill trigger that
 * opens its own glass option list under it (flips above when short on
 * space), with a muted chevron that rotates on open, the accent focus ring,
 * single-select check marks, disabled options and full keyboard support
 * (Enter/Space to open, arrows/Home/End to move, Enter to confirm, Esc/Tab to
 * close).
 *
 * Native semantics stay: the real `<select>` keeps its value, `name`,
 * `required` and form participation. It is only made transparent
 * (`select[data-dsu-gsel-select]`, removed from tab order), and choosing a row
 * writes back through the native `HTMLSelectElement.prototype.value` setter
 * and dispatches bubbling `input` + `change` events, so React / host handlers
 * see an ordinary user change.
 */
/** Shared tick (poll.ts) — one timer for every DOM enhancer. */
import { pollEvery } from "../poll.js";
let uid = 0;
function currentTheme() {
    return document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light';
}
function selectOptions(select) {
    return Array.from(select.options).map(option => ({
        value: option.value,
        label: (option.label || option.textContent || option.value || '').trim(),
        disabled: option.disabled,
    }));
}
function associatedLabel(select) {
    const aria = select.getAttribute('aria-label');
    if (aria !== null && aria.trim() !== '')
        return aria.trim();
    const labelledBy = select.getAttribute('aria-labelledby');
    if (labelledBy !== null) {
        const text = labelledBy.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? '').join(' ').trim();
        if (text !== '')
            return text;
    }
    if (select.id !== '') {
        const label = document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
        const text = label?.textContent?.trim() ?? '';
        if (text !== '')
            return text;
    }
    const wrapping = select.closest('label');
    const text = wrapping?.textContent?.trim() ?? '';
    if (text !== '')
        return text;
    return select.getAttribute('title') ?? select.getAttribute('name') ?? '选择';
}
function optionsKey(rows) {
    return rows.map(row => `${row.value}\u0001${row.label}\u0001${row.disabled ? 1 : 0}`).join('\u0002');
}
function placeholderOf(select, rows) {
    const explicit = select.getAttribute('data-placeholder');
    if (explicit !== null && explicit.trim() !== '')
        return explicit.trim();
    const empty = rows.find(row => row.value === '');
    return empty !== undefined && empty.label !== '' ? empty.label : '请选择';
}
function eligible(select, allowEnhanced = false) {
    if (select.tagName !== 'SELECT' || select.multiple)
        return false;
    if (select.size > 1)
        return false;
    if (!allowEnhanced && select.hasAttribute('data-dsu-gsel-select'))
        return false;
    if (select.closest('.cm-editor, .cm-panel, [data-composer-card]'))
        return false;
    const rect = select.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 16)
        return false;
    return true;
}
function position(inst) {
    const { select, parent, box } = inst;
    const rect = select.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    const css = getComputedStyle(parent);
    const borderLeft = parseFloat(css.borderLeftWidth) || 0;
    const borderTop = parseFloat(css.borderTopWidth) || 0;
    const left = rect.left - parentRect.left - borderLeft + parent.scrollLeft;
    const top = rect.top - parentRect.top - borderTop + parent.scrollTop;
    if (!(Math.abs(left - inst.lastLeft) <= 0.25)) {
        inst.lastLeft = left;
        box.style.left = `${left}px`;
    }
    if (!(Math.abs(top - inst.lastTop) <= 0.25)) {
        inst.lastTop = top;
        box.style.top = `${top}px`;
    }
    if (!(Math.abs(rect.width - inst.lastWidth) <= 0.25)) {
        inst.lastWidth = rect.width;
        box.style.width = `${rect.width}px`;
    }
    if (!(Math.abs(rect.height - inst.lastHeight) <= 0.25)) {
        inst.lastHeight = rect.height;
        box.style.height = `${rect.height}px`;
    }
}
/* ── Shared popup (one at a time) ─────────────────────────────────────────── */
let panel = null;
let openInstance = null;
let activeIndex = -1;
let openRows = [];
let globalAbort = null;
function ensurePanel() {
    if (panel !== null && panel.isConnected)
        return panel;
    panel = document.createElement('div');
    panel.setAttribute('data-dsu-gsel-panel', '');
    panel.setAttribute('role', 'listbox');
    panel.setAttribute('tabindex', '-1');
    panel.addEventListener('pointerdown', (event) => { event.preventDefault(); });
    document.body.append(panel);
    return panel;
}
function selectedIndex(inst) {
    const select = inst.select;
    if (select.selectedIndex < 0)
        return -1;
    return select.selectedIndex;
}
function setActive(index) {
    if (openInstance === null)
        return;
    const rows = openRows;
    if (rows.length === 0)
        return;
    const clamped = Math.max(0, Math.min(rows.length - 1, index));
    activeIndex = clamped;
    rows.forEach((row, i) => {
        if (i === clamped)
            row.setAttribute('data-active', '1');
        else
            row.removeAttribute('data-active');
    });
    const active = rows[clamped];
    if (active !== undefined) {
        openInstance.trigger.setAttribute('aria-activedescendant', active.id);
        if (typeof active.scrollIntoView === 'function')
            active.scrollIntoView({ block: 'nearest' });
    }
}
function moveActive(delta) {
    const rows = openRows;
    if (rows.length === 0)
        return;
    let index = activeIndex;
    for (let step = 0; step < rows.length; step += 1) {
        index = ((index + delta) % rows.length + rows.length) % rows.length;
        if (!rows[index].disabled)
            break;
    }
    setActive(index);
}
function positionPanel(inst) {
    if (panel === null)
        return;
    const rect = inst.trigger.getBoundingClientRect();
    const gap = 6;
    const natural = inst.rows.length * 38 + 10;
    const maxHeight = Math.max(120, Math.min(320, window.innerHeight - 24));
    const height = Math.min(natural, maxHeight);
    const below = window.innerHeight - rect.bottom - gap - 8;
    const above = rect.top - gap - 8;
    const placeAbove = below < height && above > below;
    const top = placeAbove ? rect.top - gap - Math.min(height, Math.max(0, above)) : rect.bottom + gap;
    const width = Math.max(rect.width, 150);
    const left = Math.min(rect.left, window.innerWidth - width - 8);
    panel.style.left = `${Math.max(8, left)}px`;
    panel.style.top = `${Math.max(8, top)}px`;
    panel.style.width = `${width}px`;
    panel.style.maxHeight = `${Math.min(height, placeAbove ? Math.max(0, above) : Math.max(0, below))}px`;
    panel.setAttribute('data-side', placeAbove ? 'top' : 'bottom');
}
function closePopup(refocus) {
    if (openInstance === null && panel === null)
        return;
    const inst = openInstance;
    openInstance = null;
    activeIndex = -1;
    openRows = [];
    globalAbort?.abort();
    globalAbort = null;
    if (inst !== null) {
        inst.trigger.setAttribute('aria-expanded', 'false');
        inst.trigger.removeAttribute('aria-activedescendant');
        const id = panel?.id ?? '';
        if (id !== '')
            inst.trigger.removeAttribute('aria-controls');
        if (refocus)
            inst.trigger.focus({ preventScroll: true });
    }
    panel?.remove();
    panel = null;
}
function commit(inst, index) {
    const row = inst.rows[index];
    if (row === undefined || row.disabled)
        return;
    const select = inst.select;
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
    if (setter !== undefined)
        setter.call(select, row.value);
    else
        select.value = row.value;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    syncText(inst);
    closePopup(true);
}
function openPopup(inst) {
    if (inst.select.disabled)
        return;
    if (openInstance === inst) {
        closePopup(true);
        return;
    }
    closePopup(false);
    openInstance = inst;
    activeIndex = -1;
    inst.rows = selectOptions(inst.select);
    inst.renderedKey = optionsKey(inst.rows);
    const el = ensurePanel();
    el.id = `dsu-gsel-list-${++uid}`;
    el.setAttribute('data-theme', currentTheme());
    el.setAttribute('aria-label', inst.ariaLabel);
    el.textContent = '';
    openRows = inst.rows.map((row, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('data-dsu-gsel-row', '');
        button.setAttribute('role', 'option');
        button.id = `${el.id}-${index}`;
        button.disabled = row.disabled;
        button.setAttribute('aria-selected', index === selectedIndex(inst) ? 'true' : 'false');
        const label = document.createElement('span');
        label.setAttribute('data-dsu-gsel-lab', '');
        label.textContent = row.label;
        const check = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        check.setAttribute('data-dsu-gsel-check', '');
        check.setAttribute('viewBox', '0 0 16 16');
        check.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M3.5 8.5 6.5 11.5 12.5 4.5');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', 'currentColor');
        path.setAttribute('stroke-width', '1.8');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        check.append(path);
        button.append(label, check);
        button.addEventListener('pointermove', () => {
            if (activeIndex !== index && !row.disabled)
                setActive(index);
        });
        button.addEventListener('click', (event) => {
            event.preventDefault();
            commit(inst, index);
        });
        el.append(button);
        return button;
    });
    inst.trigger.setAttribute('aria-expanded', 'true');
    inst.trigger.setAttribute('aria-controls', el.id);
    positionPanel(inst);
    const start = selectedIndex(inst);
    const firstEnabled = inst.rows.findIndex(row => !row.disabled);
    setActive(start >= 0 && !(inst.rows[start]?.disabled ?? false) ? start : Math.max(0, firstEnabled));
    globalAbort = new AbortController();
    const signal = globalAbort.signal;
    document.addEventListener('pointerdown', (event) => {
        const target = event.target;
        if (target === null)
            return;
        if (inst.box.contains(target) || el.contains(target))
            return;
        closePopup(false);
    }, { capture: true, signal });
    window.addEventListener('resize', () => { closePopup(false); }, { signal });
    window.addEventListener('scroll', (event) => {
        const target = event.target;
        if (target !== null && el.contains(target))
            return;
        closePopup(false);
    }, { capture: true, signal });
}
function onTriggerKey(inst, event) {
    const isOpen = openInstance === inst;
    if (!isOpen) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openPopup(inst);
        }
        return;
    }
    switch (event.key) {
        case 'ArrowDown':
            event.preventDefault();
            moveActive(1);
            break;
        case 'ArrowUp':
            event.preventDefault();
            moveActive(-1);
            break;
        case 'Home': {
            event.preventDefault();
            const first = inst.rows.findIndex(row => !row.disabled);
            if (first >= 0)
                setActive(first);
            break;
        }
        case 'End': {
            event.preventDefault();
            let last = inst.rows.length - 1;
            while (last >= 0 && inst.rows[last]?.disabled === true)
                last -= 1;
            if (last >= 0)
                setActive(last);
            break;
        }
        case 'Enter':
        case ' ':
            event.preventDefault();
            if (activeIndex >= 0)
                commit(inst, activeIndex);
            break;
        case 'Escape':
            event.preventDefault();
            closePopup(true);
            break;
        case 'Tab':
            closePopup(false);
            break;
        default:
            break;
    }
}
/** Write the trigger text. The first fill is plain; a later change swaps in
 * letter spans so the GlassSwap blur entrance (data-glass-letter) plays. */
function setSelectText(el, text) {
    if (el.textContent === text)
        return;
    if (text === '' || el.dataset.dsuGselTextReady !== '1') {
        el.dataset.dsuGselTextReady = '1';
        el.textContent = text;
        return;
    }
    const fragment = document.createDocumentFragment();
    Array.from(text).forEach((char, index) => {
        const span = document.createElement('span');
        span.setAttribute('data-glass-letter', '');
        span.style.setProperty('--glass-c', String(index));
        span.textContent = char;
        fragment.appendChild(span);
    });
    el.replaceChildren(fragment);
}
function syncText(inst) {
    const { select, trigger, textEl } = inst;
    inst.rows = selectOptions(select);
    const placeholder = placeholderOf(select, inst.rows);
    const index = select.selectedIndex;
    const current = index >= 0 ? inst.rows[index] : undefined;
    const empty = current === undefined || (current.value === '' && placeholder !== '' && current.label === placeholder);
    const text = empty ? placeholder : (current?.label ?? '');
    setSelectText(textEl, text);
    const isPlaceholder = empty ? '1' : '0';
    if (textEl.getAttribute('data-placeholder') !== isPlaceholder)
        textEl.setAttribute('data-placeholder', isPlaceholder);
    if (trigger.getAttribute('aria-label') !== inst.ariaLabel)
        trigger.setAttribute('aria-label', inst.ariaLabel);
    const disabledNow = select.disabled ? '1' : '0';
    if (trigger.getAttribute('data-disabled') !== disabledNow) {
        trigger.setAttribute('data-disabled', disabledNow);
        trigger.disabled = select.disabled;
        trigger.tabIndex = select.disabled ? -1 : 0;
    }
    trigger.setAttribute('aria-disabled', select.disabled ? 'true' : 'false');
}
function createInstance(select) {
    const parent = select.parentElement;
    if (parent === null)
        return null;
    const css = getComputedStyle(parent);
    const box = document.createElement('span');
    box.setAttribute('data-dsu-gsel-box', '');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.setAttribute('data-dsu-gsel-trigger', '');
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('data-theme', currentTheme());
    const textEl = document.createElement('span');
    textEl.setAttribute('data-dsu-gsel-text', '');
    const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevron.setAttribute('data-dsu-gsel-chevron', '');
    chevron.setAttribute('viewBox', '0 0 24 24');
    chevron.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'm6 9 6 6 6-6');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    chevron.append(path);
    trigger.append(textEl, chevron);
    box.append(trigger);
    const parentPositioned = css.position === 'static';
    if (parentPositioned)
        parent.style.position = 'relative';
    select.setAttribute('data-dsu-gsel-select', '');
    const originalTabIndex = select.tabIndex;
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    parent.append(box);
    const abort = new AbortController();
    const signal = abort.signal;
    const inst = {
        select, parent, box, trigger, textEl, abort, parentPositioned, originalTabIndex,
        rows: [], renderedKey: '', ariaLabel: associatedLabel(select),
        lastLeft: Number.NaN, lastTop: Number.NaN, lastWidth: Number.NaN, lastHeight: Number.NaN,
    };
    trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        if (openInstance === inst)
            closePopup(true);
        else
            openPopup(inst);
    }, { signal });
    trigger.addEventListener('keydown', (event) => { onTriggerKey(inst, event); }, { signal });
    trigger.addEventListener('pointerdown', (event) => {
        // Keep focus on the trigger and stop host outside-close handlers from racing the click.
        event.preventDefault();
        trigger.focus({ preventScroll: true });
    }, { signal });
    syncText(inst);
    return inst;
}
function destroy(inst) {
    if (openInstance === inst)
        closePopup(false);
    inst.abort.abort();
    inst.box.remove();
    const { select } = inst;
    select.removeAttribute('data-dsu-gsel-select');
    select.removeAttribute('aria-hidden');
    select.tabIndex = inst.originalTabIndex;
    if (inst.parentPositioned)
        inst.parent.style.position = '';
}
/**
 * Install the global select skin. Returns a disposer.
 * @param options - enable gate.
 * @returns disposer restoring every native select and closing the popup.
 */
export function installGlassSelect(options = {}) {
    const getEnabled = options.getEnabled ?? (() => true);
    const instances = new Map();
    let disposed = false;
    const sync = () => {
        if (disposed)
            return;
        const enabled = getEnabled() && document.documentElement.getAttribute('data-dsu-active') === '1';
        for (const [select, inst] of instances) {
            if (!enabled || !select.isConnected || !eligible(select, true)) {
                destroy(inst);
                instances.delete(select);
            }
        }
        if (!enabled)
            return;
        for (const select of document.querySelectorAll('select')) {
            let inst = instances.get(select);
            if (inst === undefined) {
                if (!eligible(select))
                    continue;
                const created = createInstance(select);
                if (created === null)
                    continue;
                instances.set(select, created);
                inst = created;
            }
            position(inst);
            inst.ariaLabel = associatedLabel(select);
            syncText(inst);
            const theme = currentTheme();
            if (inst.trigger.getAttribute('data-theme') !== theme)
                inst.trigger.setAttribute('data-theme', theme);
            if (openInstance === inst) {
                // Controlled selects can change their options while the popup is open.
                if (optionsKey(inst.rows) !== inst.renderedKey) {
                    openPopup(inst);
                }
                else {
                    positionPanel(inst);
                }
            }
        }
    };
    const stopPolling = pollEvery(sync);
    if (document.readyState === 'complete')
        sync();
    else if (typeof window !== 'undefined')
        window.addEventListener('load', sync, { once: true });
    return () => {
        disposed = true;
        stopPolling();
        if (typeof window !== 'undefined')
            window.removeEventListener('load', sync);
        closePopup(false);
        for (const inst of instances.values())
            destroy(inst);
        instances.clear();
    };
}
//# sourceMappingURL=install.js.map