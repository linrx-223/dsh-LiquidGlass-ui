/**
 * Small optimistic-draft + debounced-persist helper for settings sliders and
 * color pickers. The draft value renders and previews immediately; the write
 * lands after `delay` ms (or at once with `immediate`), and a rejected write
 * reverts the draft so the UI never shows a phantom value.
 */
import { useEffect, useRef, useState } from 'react';
/** Draft + debounce helper for appearance controls. */
export function useDebouncedWrites({ values, persist, preview, onResult, delay = 240, }) {
    const [draft, setDraft] = useState({});
    const draftRef = useRef(draft);
    draftRef.current = draft;
    const timers = useRef({});
    const persistRef = useRef(persist);
    persistRef.current = persist;
    const previewRef = useRef(preview);
    previewRef.current = preview;
    const onResultRef = useRef(onResult);
    onResultRef.current = onResult;
    const delayRef = useRef(delay);
    delayRef.current = delay;
    // External values changed (scope echo / reset / reload): drop drafts that
    // already match the persisted value and have no pending timer.
    useEffect(() => {
        setDraft((current) => {
            let changed = false;
            const next = { ...current };
            for (const field of Object.keys(current)) {
                if (values[field] === current[field] && !(field in timers.current)) {
                    delete next[field];
                    changed = true;
                }
            }
            return changed ? next : current;
        });
    }, [values]);
    // Unmount flush: persist any debounced drag instead of losing it.
    useEffect(() => () => {
        const pending = { ...timers.current };
        timers.current = {};
        for (const [field, timer] of Object.entries(pending)) {
            window.clearTimeout(timer);
            const next = draftRef.current[field];
            if (next !== undefined)
                void Promise.resolve(persistRef.current(field, next)).catch(() => { });
        }
    }, []);
    const valueOf = (field, fallback) => {
        if (field in draft)
            return draft[field];
        const current = values[field];
        return current === undefined || current === null ? fallback : current;
    };
    const revert = (field, expected) => {
        setDraft((current) => {
            if (!(field in current) || current[field] !== expected)
                return current;
            const next = { ...current };
            delete next[field];
            return next;
        });
    };
    const commit = (field, next) => {
        delete timers.current[field];
        Promise.resolve(persistRef.current(field, next)).then((ok) => {
            const accepted = ok !== false;
            onResultRef.current?.(accepted);
            if (!accepted)
                revert(field, next);
        }).catch(() => {
            onResultRef.current?.(false);
            revert(field, next);
        });
    };
    const push = (field, next, immediate = false) => {
        setDraft((current) => ({ ...current, [field]: next }));
        previewRef.current?.(field, next);
        const pending = timers.current[field];
        if (pending !== undefined)
            window.clearTimeout(pending);
        if (immediate)
            commit(field, next);
        else
            timers.current[field] = window.setTimeout(() => { commit(field, next); }, delayRef.current);
    };
    const discard = (field) => {
        const pending = timers.current[field];
        if (pending !== undefined) {
            window.clearTimeout(pending);
            delete timers.current[field];
        }
        setDraft((current) => {
            if (!(field in current))
                return current;
            const next = { ...current };
            delete next[field];
            return next;
        });
    };
    const clear = () => {
        for (const timer of Object.values(timers.current))
            window.clearTimeout(timer);
        timers.current = {};
        setDraft({});
    };
    return { valueOf, push, discard, clear, pending: Object.keys(draft).length > 0 };
}
//# sourceMappingURL=useDebouncedWrites.js.map