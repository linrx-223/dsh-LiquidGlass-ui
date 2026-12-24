/**
 * Settings scope backed by the Host settings service (DSH 0.2.x).
 *
 * Vendored because the 0.2.2 desktop Host does not expose the newer
 * `settingsScope` service: field writes go through `ctx.remote.settings` and
 * land in the profile configuration document. Reads start from the loader
 * config and adopt the Host's layered value once the describe call settles; a
 * localStorage mirror keeps the last known state for the moment that service
 * is unavailable.
 *
 * Only fields that differ from the schema defaults count as explicit, so a
 * defaulted field never masks the preset it would otherwise override.
 */
import { DEFAULTS, normalizeConfig } from "./config.js";
import { LG_FIELDS } from "./liquid-glass/fields.js";
import { resolvePreset } from "./presets.js";
import { UI_CUSTOM_SETTINGS_NS } from "../shared.js";
const isSame = (left, right) => JSON.stringify(left) === JSON.stringify(right);
/**
 * Retired keys from earlier versions (wallpaper / glass levels / per-surface
 * opacity / material presets / switch style / thinking orb). They stay
 * readable in old settings documents but never enter the explicit layer.
 */
const LEGACY_FIELDS = new Set([
    'wallpaper', 'glass', 'autoAccent', 'surfaceOpacity', 'sidebarOpacity', 'chatSurfaceOpacity',
    'inputOpacity', 'codeBlockOpacity', 'darkSurfaceOpacity', 'gradient', 'darkScrim', 'scrollbarAccent',
    'vignette', 'cornerRadius', 'surfaceShadow', 'focusGlow', 'wallpaperTone', 'darkAccent', 'myPresets',
    'switchStyle', 'thinkingOrbEnabled',
    'liquidGlassFill', 'liquidGlassSaturate', 'liquidGlassBrightness', 'liquidGlassRefractionHeight',
    'liquidGlassDispersion', 'liquidGlassRim', 'liquidGlassSheen', 'liquidGlassSheenSpeed',
    'liquidGlassDepth', 'liquidGlassSurfaceCode',
]);
const defaultOf = (field) => DEFAULTS[field];
/** Slice a raw settings object down to the fields that differ from defaults. */
const explicitFrom = (source) => {
    const out = {};
    if (source === undefined || source === null || typeof source !== 'object')
        return out;
    for (const [key, next] of Object.entries(source)) {
        if (key === 'preset' || LEGACY_FIELDS.has(key))
            continue;
        if (next === undefined)
            continue;
        if (isSame(defaultOf(key), next))
            continue;
        out[key] = next;
    }
    return out;
};
/**
 * Create the settings scope over the Host settings remote.
 * @param remote - the `ctx.remote.settings` face.
 * @param config - the loader-layer config (initial explicit values).
 * @returns the scope handle.
 */
export function createSettingsScope(remote, config) {
    const KEY = 'dsu:ui-custom';
    const NS = UI_CUSTOM_SETTINGS_NS;
    const presetOf = (source) => {
        const id = typeof source === 'object' && source !== null
            ? source.preset
            : undefined;
        return resolvePreset(typeof id === 'string' ? id : '');
    };
    let explicit = explicitFrom(config);
    let preset = presetOf(config);
    /**
     * Build the resolved section: theme fields go through normalizeConfig, every
     * other settings field (motion / history / marketplace / features …) passes
     * through from the explicit layer. Dropping them would freeze those sections
     * on their fallback defaults.
     */
    const buildValue = () => {
        const normalized = normalizeConfig(explicit, preset);
        const out = { ...normalized };
        for (const [key, next] of Object.entries(explicit)) {
            if (!(key in out))
                out[key] = next;
        }
        return out;
    };
    let value = buildValue();
    let revision;
    /**
     * Every optimistic edit + its Host write runs through one queue. Two
     * concurrent mutate() calls would carry the same revision and the Host
     * refuses the second with SETTINGS_CONFLICT (which used to leave the panel
     * showing "有个参数没能写入设置" and, worse, stop all later writes).
     */
    let queue = Promise.resolve();
    const enqueue = (task) => {
        const run = queue.then(task, task);
        queue = run.then(() => undefined, () => undefined);
        return run;
    };
    let snap = { status: 'ready', value, writable: true };
    const listeners = new Set();
    /** Snapshot identity is stable between changes (React's useSyncExternalStore contract). */
    const snapshot = () => snap;
    const emit = () => {
        snap = { status: 'ready', value, writable: true };
        for (const listener of [...listeners]) {
            try {
                listener(snap);
            }
            catch { /* listener failure is not ours */ }
        }
    };
    const mirror = () => {
        try {
            window.localStorage.setItem(KEY, JSON.stringify({ preset, explicit }));
        }
        catch { /* storage may be unavailable */ }
    };
    const adopt = (view) => {
        if (view === undefined || view === null || typeof view !== 'object')
            return;
        const settingsView = view;
        if (typeof settingsView.revision === 'number') {
            /* A delayed describe() that was read before a write we already made
             * must not rewind the revision (the next mutate would conflict). */
            if (revision !== undefined && settingsView.revision < revision)
                return;
            revision = settingsView.revision;
        }
        const incoming = settingsView.value;
        if (incoming === undefined || incoming === null || typeof incoming !== 'object')
            return;
        preset = presetOf(incoming);
        const fromLoader = explicitFrom(config);
        const fromHost = explicitFrom(incoming);
        /* Fields the Host never projects (the customCss escape hatch among them) stay
         * with their loader value instead of being dropped by the Host snapshot. */
        for (const key of Object.keys(fromLoader)) {
            if (!(key in fromHost))
                fromHost[key] = fromLoader[key];
        }
        /* The Host only projects its form-backed fields. Material knobs live in
         * the browser scope, so preserve them when a remote snapshot is adopted
         * (otherwise the first mutate() response silently switches them off). */
        for (const key of LG_FIELDS) {
            if (!(key in explicit))
                continue;
            if (!(key in fromHost) || fromHost[key] === DEFAULTS[key]) {
                fromHost[key] = explicit[key];
            }
        }
        explicit = fromHost;
        value = buildValue();
        mirror();
        emit();
    };
    /**
     * Host revision refusal (`SETTINGS_CONFLICT`) — the write should be re-read
     * and retried, not treated as a permanent failure. The RPC error may carry
     * the code on the object or only in its message (`settings namespace "…"
     * changed since it was read (expected revision N, now M)`).
     */
    const isConflict = (error) => {
        if (error !== null && typeof error === 'object') {
            const record = error;
            if (/settings\/conflict|conflict|stale/i.test(String(record.code ?? '')))
                return true;
            return /changed since it was read|settings\/conflict|revision conflict/i.test(String(record.message ?? ''));
        }
        return /changed since it was read|settings\/conflict|revision conflict/i.test(String(error));
    };
    const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    /**
     * Push ops through the Host. Resolves true when accepted, false when the
     * remote service rejected/unavailable; callers revert their optimistic
     * local change on false so the UI never shows a phantom write.
     *
     * Conflict refusals re-read the namespace revision and retry a few times;
     * other refusals fail this write only, never disables later writes (a
     * transient rejection used to poison the whole session until reload).
     */
    const write = async (ops) => {
        let lastError;
        const maxAttempts = 4;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                const answer = await remote.mutate(NS, ops, revision);
                if (answer !== null && typeof answer === 'object' && answer.ok === false) {
                    throw answer.error ?? new Error('settings/rejected');
                }
                const view = (answer !== null && typeof answer === 'object' && answer.ok === true)
                    ? answer.value
                    : answer;
                /* Only the revision is taken from the mutate response: adopting its
                 * value would race local edits (and drop fields the Host does not
                 * project) right after every successful write. */
                if (view !== null && view !== undefined && typeof view.revision === 'number')
                    revision = view.revision;
                return true;
            }
            catch (error) {
                lastError = error;
                if (!isConflict(error) || attempt === maxAttempts - 1)
                    break;
                try {
                    const view = await fetchView();
                    if (view?.revision !== undefined)
                        revision = view.revision;
                    else
                        await wait(40 * (attempt + 1));
                }
                catch {
                    await wait(40 * (attempt + 1));
                }
            }
        }
        console.warn('ui-custom: settings write rejected; the optimistic change was reverted', lastError);
        return false;
    };
    /** Read this namespace's Host view (value + revision). */
    const fetchView = async () => {
        const described = await remote.describe();
        const namespaces = described?.ok === true
            ? described.value?.namespaces ?? []
            : described?.namespaces ?? [];
        return namespaces.find(entry => entry.ns === NS);
    };
    const refresh = async () => {
        try {
            const view = await fetchView();
            /* An absent namespace stays writable: the first write reports whether the
             * Host accepts it, which is a better probe than the describe snapshot. */
            if (view !== undefined)
                adopt(view);
        }
        catch (error) {
            console.warn('ui-custom: settings service unavailable, using the loader config', error);
        }
    };
    try {
        const raw = window.localStorage.getItem(KEY);
        if (raw !== null) {
            const cached = JSON.parse(raw);
            if (cached?.explicit !== undefined) {
                explicit = { ...explicitFrom(cached.explicit), ...explicit };
            }
            if (typeof cached?.preset === 'string' && cached.preset !== '')
                preset = resolvePreset(cached.preset);
            value = buildValue();
        }
    }
    catch { /* corrupt mirror: keep the loader config */ }
    void refresh();
    return {
        get value() {
            return value;
        },
        getSnapshot: snapshot,
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        set(field, next) {
            return enqueue(async () => {
                const previous = { ...explicit };
                const reverted = isSame(defaultOf(field), next);
                if (reverted)
                    delete explicit[field];
                else
                    explicit[field] = next;
                value = buildValue();
                mirror();
                emit();
                const ok = await write([{ op: reverted ? 'unset' : 'set', path: [field], value: next }]);
                if (!ok) {
                    explicit = previous;
                    value = buildValue();
                    mirror();
                    emit();
                }
                return ok;
            });
        },
        unset(field) {
            return enqueue(async () => {
                const previous = { ...explicit };
                delete explicit[field];
                value = buildValue();
                mirror();
                emit();
                const ok = await write([{ op: 'unset', path: [field] }]);
                if (!ok) {
                    explicit = previous;
                    value = buildValue();
                    mirror();
                    emit();
                }
                return ok;
            });
        },
        /* One mutate() for a whole batch, serialized behind any single-field
         * writes still in flight so no two calls share a revision. */
        setMany(entries) {
            return enqueue(async () => {
                const previous = { ...explicit };
                const ops = [];
                for (const [field, next] of entries) {
                    const reverted = isSame(defaultOf(field), next);
                    if (reverted)
                        delete explicit[field];
                    else
                        explicit[field] = next;
                    ops.push({ op: reverted ? 'unset' : 'set', path: [field], value: next });
                }
                value = buildValue();
                mirror();
                emit();
                const ok = await write(ops);
                if (!ok) {
                    explicit = previous;
                    value = buildValue();
                    mirror();
                    emit();
                }
                return ok;
            });
        },
        unsetMany(fields) {
            return enqueue(async () => {
                const previous = { ...explicit };
                for (const field of fields)
                    delete explicit[field];
                value = buildValue();
                mirror();
                emit();
                const ok = await write(fields.map(field => ({ op: 'unset', path: [field] })));
                if (!ok) {
                    explicit = previous;
                    value = buildValue();
                    mirror();
                    emit();
                }
                return ok;
            });
        },
    };
}
//# sourceMappingURL=settings-scope.js.map