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
import { DEFAULTS, normalizeConfig, type CustomThemeConfig } from './config.ts'
import { LG_FIELDS } from './liquid-glass/fields.ts'
import { resolvePreset } from './presets.ts'
import { UI_CUSTOM_SETTINGS_NS, type UiCustomSection } from '../shared.ts'

/** One settings mutation op (Host settings service protocol). */
export interface SettingsOp {
  op: 'set' | 'unset'
  path: [string]
  value?: unknown
}

/** A Host settings view for one namespace. */
export interface SettingsView {
  revision?: number
  value?: Record<string, unknown>
}

/** The Host settings remote face this scope needs. */
export interface SettingsRemote {
  describe(): Promise<unknown>
  mutate(ns: string, ops: readonly SettingsOp[], revision?: number): Promise<unknown>
}

/** Snapshot shape consumed by the settings-section hooks. */
export interface SettingsSnapshot {
  status: 'ready'
  value: UiCustomSection
  /** Whether the section accepts writes (the Host document is writable). */
  writable: boolean
  /** Raw explicit user layer (absent here: the Host document is the source). */
  user?: Partial<UiCustomSection>
}

/** The plugin settings scope (set / unset + the batch forms the panel needs). */
export interface PluginSettingsScope {
  readonly value: UiCustomSection
  getSnapshot(): SettingsSnapshot
  subscribe(listener: (snapshot: SettingsSnapshot) => void): () => void
  /** Resolves true when the Host accepted the write, false when it was rejected. */
  set(field: string, next: unknown): Promise<boolean>
  unset(field: string): Promise<boolean>
  setMany(entries: readonly (readonly [string, unknown])[]): Promise<boolean>
  unsetMany(fields: readonly string[]): Promise<boolean>
}

const isSame = (left: unknown, right: unknown): boolean => JSON.stringify(left) === JSON.stringify(right)

/**
 * Retired keys from earlier versions (wallpaper / glass levels / per-surface
 * opacity / material presets / switch style / thinking orb). They stay
 * readable in old settings documents but never enter the explicit layer.
 */
const LEGACY_FIELDS: ReadonlySet<string> = new Set([
  'wallpaper', 'glass', 'autoAccent', 'surfaceOpacity', 'sidebarOpacity', 'chatSurfaceOpacity',
  'inputOpacity', 'codeBlockOpacity', 'darkSurfaceOpacity', 'gradient', 'darkScrim', 'scrollbarAccent',
  'vignette', 'cornerRadius', 'surfaceShadow', 'focusGlow', 'wallpaperTone', 'darkAccent', 'myPresets',
  'switchStyle', 'thinkingOrbEnabled',
  'liquidGlassFill', 'liquidGlassSaturate', 'liquidGlassBrightness', 'liquidGlassRefractionHeight',
  'liquidGlassDispersion', 'liquidGlassRim', 'liquidGlassSheen', 'liquidGlassSheenSpeed',
  'liquidGlassDepth', 'liquidGlassSurfaceCode',
])

const defaultOf = (field: string): unknown =>
  (DEFAULTS as unknown as Record<string, unknown>)[field]

/** Slice a raw settings object down to the fields that differ from defaults. */
const explicitFrom = (source: unknown): Record<string, unknown> => {
  const out: Record<string, unknown> = {}
  if (source === undefined || source === null || typeof source !== 'object') return out
  for (const [key, next] of Object.entries(source)) {
    if (key === 'preset' || LEGACY_FIELDS.has(key)) continue
    if (next === undefined) continue
    if (isSame(defaultOf(key), next)) continue
    out[key] = next
  }
  return out
}

/**
 * Create the settings scope over the Host settings remote.
 * @param remote - the `ctx.remote.settings` face.
 * @param config - the loader-layer config (initial explicit values).
 * @returns the scope handle.
 */
export function createSettingsScope(
  remote: SettingsRemote,
  config?: Partial<CustomThemeConfig>,
): PluginSettingsScope {
  const KEY = 'dsu:ui-custom'
  const NS = UI_CUSTOM_SETTINGS_NS
  const presetOf = (source: unknown): Partial<CustomThemeConfig> | undefined => {
    const id = typeof source === 'object' && source !== null
      ? (source as { preset?: unknown }).preset
      : undefined
    return resolvePreset(typeof id === 'string' ? id : '')
  }
  let explicit = explicitFrom(config)
  let preset = presetOf(config)
  /**
   * Build the resolved section: theme fields go through normalizeConfig, every
   * other settings field (motion / history / marketplace / features …) passes
   * through from the explicit layer. Dropping them would freeze those sections
   * on their fallback defaults.
   */
  const buildValue = (): UiCustomSection => {
    const normalized = normalizeConfig(explicit as Partial<CustomThemeConfig>, preset) as unknown as Record<string, unknown>
    const out: Record<string, unknown> = { ...normalized }
    for (const [key, next] of Object.entries(explicit)) {
      if (!(key in out)) out[key] = next
    }
    return out as unknown as UiCustomSection
  }
  let value = buildValue()
  let revision: number | undefined
  /**
   * Every optimistic edit + its Host write runs through one queue. Two
   * concurrent mutate() calls would carry the same revision and the Host
   * refuses the second with SETTINGS_CONFLICT (which used to leave the panel
   * showing "有个参数没能写入设置" and, worse, stop all later writes).
   */
  let queue: Promise<unknown> = Promise.resolve()
  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const run = queue.then(task, task)
    queue = run.then(() => undefined, () => undefined)
    return run
  }
  let snap: SettingsSnapshot = { status: 'ready', value, writable: true }
  const listeners = new Set<(snapshot: SettingsSnapshot) => void>()
  /** Snapshot identity is stable between changes (React's useSyncExternalStore contract). */
  const snapshot = (): SettingsSnapshot => snap
  const emit = (): void => {
    snap = { status: 'ready', value, writable: true }
    for (const listener of [...listeners]) {
      try {
        listener(snap)
      } catch { /* listener failure is not ours */ }
    }
  }
  const mirror = (): void => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ preset, explicit }))
    } catch { /* storage may be unavailable */ }
  }
  const adopt = (view: unknown): void => {
    if (view === undefined || view === null || typeof view !== 'object') return
    const settingsView = view as SettingsView
    if (typeof settingsView.revision === 'number') {
      /* A delayed describe() that was read before a write we already made
       * must not rewind the revision (the next mutate would conflict). */
      if (revision !== undefined && settingsView.revision < revision) return
      revision = settingsView.revision
    }
    const incoming = settingsView.value
    if (incoming === undefined || incoming === null || typeof incoming !== 'object') return
    preset = presetOf(incoming)
    const fromLoader = explicitFrom(config)
    const fromHost = explicitFrom(incoming)
    /* Fields the Host never projects (the customCss escape hatch among them) stay
     * with their loader value instead of being dropped by the Host snapshot. */
    for (const key of Object.keys(fromLoader)) {
      if (!(key in fromHost)) fromHost[key] = fromLoader[key]
    }
    /* The Host only projects its form-backed fields. Material knobs live in
     * the browser scope, so preserve them when a remote snapshot is adopted
     * (otherwise the first mutate() response silently switches them off). */
    for (const key of LG_FIELDS) {
      if (!(key in explicit)) continue
      if (!(key in fromHost) || fromHost[key] === (DEFAULTS as unknown as Record<string, unknown>)[key]) {
        fromHost[key] = explicit[key]
      }
    }
    explicit = fromHost
    value = buildValue()
    mirror()
    emit()
  }
  /**
   * Host revision refusal (`SETTINGS_CONFLICT`) — the write should be re-read
   * and retried, not treated as a permanent failure. The RPC error may carry
   * the code on the object or only in its message (`settings namespace "…"
   * changed since it was read (expected revision N, now M)`).
   */
  const isConflict = (error: unknown): boolean => {
    if (error !== null && typeof error === 'object') {
      const record = error as { code?: unknown; message?: unknown }
      if (/settings\/conflict|conflict|stale/i.test(String(record.code ?? ''))) return true
      return /changed since it was read|settings\/conflict|revision conflict/i.test(String(record.message ?? ''))
    }
    return /changed since it was read|settings\/conflict|revision conflict/i.test(String(error))
  }
  const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))
  /**
   * Push ops through the Host. Resolves true when accepted, false when the
   * remote service rejected/unavailable; callers revert their optimistic
   * local change on false so the UI never shows a phantom write.
   *
   * Conflict refusals re-read the namespace revision and retry a few times;
   * other refusals fail this write only, never disables later writes (a
   * transient rejection used to poison the whole session until reload).
   */
  const write = async (ops: readonly SettingsOp[]): Promise<boolean> => {
    let lastError: unknown
    const maxAttempts = 4
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const answer = await remote.mutate(NS, ops, revision) as { ok?: boolean; value?: SettingsView; error?: unknown } | SettingsView | null | undefined
        if (answer !== null && typeof answer === 'object' && (answer as { ok?: unknown }).ok === false) {
          throw (answer as { error?: unknown }).error ?? new Error('settings/rejected')
        }
        const view = (answer !== null && typeof answer === 'object' && (answer as { ok?: unknown }).ok === true)
          ? (answer as { value?: SettingsView }).value
          : answer as SettingsView | null | undefined
        /* Only the revision is taken from the mutate response: adopting its
         * value would race local edits (and drop fields the Host does not
         * project) right after every successful write. */
        if (view !== null && view !== undefined && typeof view.revision === 'number') revision = view.revision
        return true
      } catch (error) {
        lastError = error
        if (!isConflict(error) || attempt === maxAttempts - 1) break
        try {
          const view = await fetchView()
          if (view?.revision !== undefined) revision = view.revision
          else await wait(40 * (attempt + 1))
        } catch {
          await wait(40 * (attempt + 1))
        }
      }
    }
    console.warn('ui-custom: settings write rejected; the optimistic change was reverted', lastError)
    return false
  }
  /** Read this namespace's Host view (value + revision). */
  const fetchView = async (): Promise<{ ns?: string; revision?: number; value?: Record<string, unknown> } | undefined> => {
    const described = await remote.describe() as {
      ok?: boolean
      value?: { namespaces?: { ns?: string; revision?: number; value?: Record<string, unknown> }[] }
      namespaces?: { ns?: string; revision?: number; value?: Record<string, unknown> }[]
    } | null
    const namespaces = described?.ok === true
      ? described.value?.namespaces ?? []
      : described?.namespaces ?? []
    return namespaces.find(entry => entry.ns === NS)
  }
  const refresh = async (): Promise<void> => {
    try {
      const view = await fetchView()
      /* An absent namespace stays writable: the first write reports whether the
       * Host accepts it, which is a better probe than the describe snapshot. */
      if (view !== undefined) adopt(view)
    } catch (error) {
      console.warn('ui-custom: settings service unavailable, using the loader config', error)
    }
  }
  try {
    const raw = window.localStorage.getItem(KEY)
    if (raw !== null) {
      const cached = JSON.parse(raw) as { explicit?: Record<string, unknown>; preset?: unknown } | null
      if (cached?.explicit !== undefined) {
        explicit = { ...explicitFrom(cached.explicit), ...explicit }
      }
      if (typeof cached?.preset === 'string' && cached.preset !== '') preset = resolvePreset(cached.preset)
      value = buildValue()
    }
  } catch { /* corrupt mirror: keep the loader config */ }
  void refresh()
  return {
    get value() {
      return value
    },
    getSnapshot: snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    set(field, next) {
      return enqueue(async () => {
        const previous = { ...explicit }
        const reverted = isSame(defaultOf(field), next)
        if (reverted) delete explicit[field]
        else explicit[field] = next
        value = buildValue()
        mirror()
        emit()
        const ok = await write([{ op: reverted ? 'unset' : 'set', path: [field], value: next }])
        if (!ok) {
          explicit = previous
          value = buildValue()
          mirror()
          emit()
        }
        return ok
      })
    },
    unset(field) {
      return enqueue(async () => {
        const previous = { ...explicit }
        delete explicit[field]
        value = buildValue()
        mirror()
        emit()
        const ok = await write([{ op: 'unset', path: [field] }])
        if (!ok) {
          explicit = previous
          value = buildValue()
          mirror()
          emit()
        }
        return ok
      })
    },
    /* One mutate() for a whole batch, serialized behind any single-field
     * writes still in flight so no two calls share a revision. */
    setMany(entries) {
      return enqueue(async () => {
        const previous = { ...explicit }
        const ops: SettingsOp[] = []
        for (const [field, next] of entries) {
          const reverted = isSame(defaultOf(field), next)
          if (reverted) delete explicit[field]
          else explicit[field] = next
          ops.push({ op: reverted ? 'unset' : 'set', path: [field], value: next })
        }
        value = buildValue()
        mirror()
        emit()
        const ok = await write(ops)
        if (!ok) {
          explicit = previous
          value = buildValue()
          mirror()
          emit()
        }
        return ok
      })
    },
    unsetMany(fields) {
      return enqueue(async () => {
        const previous = { ...explicit }
        for (const field of fields) delete explicit[field]
        value = buildValue()
        mirror()
        emit()
        const ok = await write(fields.map(field => ({ op: 'unset', path: [field] })))
        if (!ok) {
          explicit = previous
          value = buildValue()
          mirror()
          emit()
        }
        return ok
      })
    },
  }
}
