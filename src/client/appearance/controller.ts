/**
 * Appearance settings controller: a staged draft over the theme fields of the
 * ui-custom settings scope, projected into a snapshot store the section
 * renders. Values = the scope's resolved theme (user overrides over the
 * loader base); save writes changed fields, reset-all unsets them (reverting
 * to the loader defaults).
 *
 * Edits are rendered to the document as they happen — a preset click or a
 * slider drag must show its effect at once — without touching the scope: the
 * document then shows the draft, 保存 persists it, and 取消预览 re-applies the
 * saved values. Nothing is written until the user saves.
 */
import { createSnapshotStore, type SnapshotStore } from '../snapshot-store.ts'
import type { SettingsScope } from '@deepseek-ai/dsh-client-runtime/client'
import type { HostObservable } from '@deepseek-ai/dsh-client-ui-slots'
import type { CustomThemeConfig } from '../config.ts'
import { DEFAULTS, normalizeConfig } from '../config.ts'
import { PRESETS, PRESET_MAP } from '../presets.ts'
import { resolveFontPreset } from '../font-presets.ts'
import { randomInspirationConfig } from '../color.ts'
import { previewBar } from '../preview-bar.ts'
import type { ThemeSection } from '../../shared.ts'
import { configFromThemeSection, type ThemeOverlay } from '../theme-section.ts'
import { LG_FIELDS } from '../liquid-glass/fields.ts'

/** The theme fields the form edits. */
export type ThemeField =
  | 'wallpaper' | 'glass' | 'accent' | 'autoAccent'
  | 'surfaceOpacity' | 'sidebarOpacity' | 'chatSurfaceOpacity' | 'inputOpacity' | 'codeBlockOpacity' | 'darkSurfaceOpacity'
  | 'gradient' | 'darkScrim' | 'fontFamily' | 'codeFontFamily' | 'fontScale' | 'scrollbarAccent' | 'vignette'
  | 'cornerRadius' | 'surfaceShadow' | 'focusGlow' | 'wallpaperTone' | 'darkAccent'

const THEME_FIELDS: readonly ThemeField[] = [
  'wallpaper', 'glass', 'accent', 'autoAccent',
  'surfaceOpacity', 'sidebarOpacity', 'chatSurfaceOpacity', 'inputOpacity', 'codeBlockOpacity', 'darkSurfaceOpacity',
  'gradient', 'darkScrim', 'fontFamily', 'codeFontFamily', 'fontScale', 'scrollbarAccent', 'vignette',
  'cornerRadius', 'surfaceShadow', 'focusGlow', 'wallpaperTone', 'darkAccent',
]

/** The parameter groups the appearance page shows as cards (each has a
 * "恢复本组默认" reset). */
export type ParamGroup = 'background' | 'color' | 'surface' | 'typography' | 'refine'

/** Field list per group — drives the group reset. */
const GROUP_FIELDS: Readonly<Record<ParamGroup, readonly ThemeField[]>> = {
  background: ['wallpaper', 'glass', 'gradient', 'darkScrim', 'wallpaperTone'],
  color: ['accent', 'autoAccent', 'darkAccent'],
  surface: ['surfaceOpacity', 'sidebarOpacity', 'chatSurfaceOpacity', 'inputOpacity', 'codeBlockOpacity', 'darkSurfaceOpacity'],
  typography: ['fontFamily', 'codeFontFamily', 'fontScale'],
  refine: ['cornerRadius', 'surfaceShadow', 'focusGlow', 'scrollbarAccent', 'vignette'],
}

/** Neutral (stock-look) value per group field — what 恢复本组默认 writes. */
const GROUP_NEUTRALS: Readonly<Record<ParamGroup, Partial<ThemeSection>>> = {
  background: {
    wallpaper: DEFAULTS.wallpaper, glass: DEFAULTS.glass, gradient: DEFAULTS.gradient,
    darkScrim: DEFAULTS.darkScrim, wallpaperTone: DEFAULTS.wallpaperTone,
  },
  color: { accent: DEFAULTS.accent, autoAccent: DEFAULTS.autoAccent, darkAccent: DEFAULTS.darkAccent },
  surface: {
    surfaceOpacity: DEFAULTS.surfaceOpacity, sidebarOpacity: DEFAULTS.sidebarOpacity,
    chatSurfaceOpacity: DEFAULTS.chatSurfaceOpacity, inputOpacity: DEFAULTS.inputOpacity,
    codeBlockOpacity: DEFAULTS.codeBlockOpacity, darkSurfaceOpacity: 100,
  },
  typography: { fontFamily: DEFAULTS.fontFamily, codeFontFamily: DEFAULTS.codeFontFamily, fontScale: DEFAULTS.fontScale },
  refine: {
    cornerRadius: DEFAULTS.cornerRadius, surfaceShadow: DEFAULTS.surfaceShadow, focusGlow: DEFAULTS.focusGlow,
    scrollbarAccent: DEFAULTS.scrollbarAccent, vignette: DEFAULTS.vignette,
  },
}

/** One user-saved preset ("另存为我的预设"). */
export interface MyPreset {
  id: string
  name: string
  config: Partial<CustomThemeConfig>
}

/** The preset (shipped or user) the staged theme currently matches. */
export interface ActivePreset {
  kind: 'shipped' | 'my'
  id: string
}

/** What the section renders. */
export interface AppearanceSettingsState {
  status: 'loading' | 'ready' | 'unavailable'
  writable: boolean
  /** Effective theme values (settings over loader defaults). */
  values: ThemeSection
  /** Staged draft the user is editing. */
  draft: ThemeSection
  /** The draft as a full config — what the mini UI paints. */
  draftConfig: CustomThemeConfig
  /**
   * The config the document shows right now: the draft while a preview is on,
   * the saved theme otherwise. The gallery's「当前」card is painted from it,
   * so the thumbnail, the badge and the interface can never disagree.
   */
  shown: CustomThemeConfig
  dirty: boolean
  saving: boolean
  /** Non-null when the last write was rejected by the Host (the change was reverted). */
  error: 'write' | null
  /** Whether the draft is currently rendered to the document (preview mode). */
  previewing: boolean
  /** The user's own presets (parsed from the settings document). */
  myPresets: readonly MyPreset[]
  /** The preset (shipped or user) the theme on screen currently matches, framed in the gallery (null = none). */
  activePreset: ActivePreset | null
  /**
   * The scope's resolved section as-is (theme fields AND the liquid-glass
   * material). The material block renders from this — the draft/values above
   * hold theme fields only.
   */
  section: ThemeSection | undefined
}

/** The settings-section registration face. */
export interface AppearanceInjected {
  hooks: {
    appearance: HostObservable<AppearanceSettingsState>
  }
  setField(field: ThemeField, value: string | number | boolean): void
  /** Load a font pairing (ui + code stacks) into the draft. */
  applyFontPreset(id: string): void
  /** Generate a harmonious random theme from the palette algorithm. */
  randomInspiration(): void
  /** Reset one parameter group (background / color / …) to neutral defaults. */
  resetGroup(group: ParamGroup): void
  /** Render the staged draft to the document without saving. */
  preview(): void
  /** Load a shipped preset into the draft and preview it immediately. */
  applyPreset(id: string): void
  /** Save the current draft as a user preset (name shown in the gallery). */
  saveMyPreset(name: string): void
  /** Remove one user preset. */
  removeMyPreset(id: string): void
  /** Load a user preset into the draft and preview it immediately. */
  applyMyPreset(id: string): void
  /** Revert the document to the saved theme (leaves the draft intact). */
  cancelPreview(): void
  save(): void
  resetAll(): void
  /** Persist one liquid-glass material field (material block of this page). */
  setLiquid(field: string, value: boolean | number): Promise<unknown> | void
  /** Preview one liquid-glass material field without persisting it. */
  previewLiquid(field: string, value: boolean | number): void
  /** Reset every liquid-glass material field to its default. */
  resetLiquid(): Promise<unknown> | void
  /** Apply one liquid-glass material preset bundle. */
  applyLiquidPreset(presetId: string): Promise<unknown> | void
}

/** Serialize a user preset record for the settings document. */
const serializeMyPreset = (name: string, config: Partial<CustomThemeConfig>): string =>
  JSON.stringify({ name, config })

/** Map a theme section to a partial config, dropping undefined fields. */
function themeSectionToPartial(section: ThemeSection): Partial<CustomThemeConfig> {
  const out: Partial<CustomThemeConfig> = {}
  for (const field of THEME_FIELDS) {
    const value = section[field]
    if (value !== undefined) (out as Record<string, unknown>)[field] = value
  }
  return out
}

/** Parse the settings document's myPresets dict into records (lenient). */
function parseMyPresets(raw: unknown): MyPreset[] {
  if (typeof raw !== 'object' || raw === null) return []
  const out: MyPreset[] = []
  for (const [id, value] of Object.entries(raw)) {
    if (typeof value !== 'string') continue
    try {
      const parsed = JSON.parse(value) as { name?: unknown; config?: unknown }
      const name = typeof parsed.name === 'string' && parsed.name !== '' ? parsed.name : id
      if (typeof parsed.config !== 'object' || parsed.config === null) continue
      out.push({ id, name, config: parsed.config as Partial<CustomThemeConfig> })
    } catch {
      // malformed record — skip
    }
  }
  return out
}

const themeOf = (config: CustomThemeConfig): ThemeSection => ({
  wallpaper: config.wallpaper,
  glass: config.glass,
  accent: config.accent,
  autoAccent: config.autoAccent,
  surfaceOpacity: config.surfaceOpacity,
  sidebarOpacity: config.sidebarOpacity,
  chatSurfaceOpacity: config.chatSurfaceOpacity,
  inputOpacity: config.inputOpacity,
  codeBlockOpacity: config.codeBlockOpacity,
  darkSurfaceOpacity: config.darkSurfaceOpacity,
  gradient: config.gradient,
  darkScrim: config.darkScrim,
  fontFamily: config.fontFamily,
  codeFontFamily: config.codeFontFamily,
  fontScale: config.fontScale,
  scrollbarAccent: config.scrollbarAccent,
  vignette: config.vignette,
  cornerRadius: config.cornerRadius,
  surfaceShadow: config.surfaceShadow,
  focusGlow: config.focusGlow,
  wallpaperTone: config.wallpaperTone,
  darkAccent: config.darkAccent,
})

/** The batch write forms the plugin's own settings scope adds on top of the
 * runtime interface (the appearance controller only holds that interface). */
type BatchSettingsScope<T> = SettingsScope<T> & {
  setMany?: (entries: readonly (readonly [string, unknown])[]) => Promise<boolean | void>
  unsetMany?: (fields: readonly string[]) => Promise<boolean | void>
}

/** Shipped preset configs normalized to theme sections once: the active-preset
 * check runs on every publish (each slider tick) and used to normalize all six
 * presets on every call. */
const PRESET_SECTIONS: readonly ThemeSection[] = PRESETS.map(preset => themeOf(normalizeConfig(undefined, preset.config)))

/** True when every theme field of two sections is equal. */
const sameThemeSection = (left: ThemeSection, right: ThemeSection): boolean =>
  THEME_FIELDS.every(field => left[field] === right[field])

/** Bridges the ui-custom settings scope onto the appearance form. */
export class AppearanceSettingsController {
  readonly store: SnapshotStore<AppearanceSettingsState>
  private values: ThemeSection
  private draft: ThemeSection
  /** The saved theme and the draft as full configs (see AppearanceSettingsState.shown). */
  private valuesConfig: CustomThemeConfig
  private draftConfig: CustomThemeConfig
  private shown: CustomThemeConfig
  /**
   * The scope's resolved section as last seen. It carries what the draft does
   * not — the liquid-glass material and the other non-theme settings — so a
   * draft rendered to the document keeps everything the saved theme has.
   */
  private savedSection: ThemeSection | undefined
  /** Whether the user staged a field edit; the draft follows the scope until then. */
  private touched = false
  private saving = false
  private previewing = false
  /**
   * The gallery card the previewed theme was loaded from. Equality alone
   * cannot keep a card current: the first slider tick after a preset click
   * makes the theme equal to no preset, and the「当前」marker would vanish
   * exactly when the user starts tuning (see recomputeActivePreset).
   */
  private source: ActivePreset | null = null
  private error: 'write' | null = null

  /**
   * @param scope - the bound settings scope for the ui-custom namespace.
   * @param defaults - the normalized loader config (fallback for absent fields).
   * @param onPreview - applies a merged config to the document (preview/cancel).
   * @param overlay - what the loader layer pins regardless of the section.
   */
  constructor(
    private readonly scope: BatchSettingsScope<ThemeSection>,
    private readonly defaults: CustomThemeConfig,
    private readonly onPreview: (config: CustomThemeConfig) => void,
    private readonly overlay: ThemeOverlay = {},
  ) {
    // Seed the draft from the scope's current resolved section (schema
    // defaults when it has not loaded yet). Seeding from `defaults` alone
    // left the form permanently "dirty" against the real document: the first
    // sync that brought real values in would refuse to adopt them into the
    // draft, so the form showed defaults and a save would overwrite the real
    // config with them.
    this.valuesConfig = configFromThemeSection(this.defaults, scope.getSnapshot().value, overlay)
    this.savedSection = scope.getSnapshot().value
    this.values = themeOf(this.valuesConfig)
    this.draft = { ...this.values }
    this.draftConfig = this.valuesConfig
    this.shown = this.valuesConfig
    this.store = createSnapshotStore<AppearanceSettingsState>({
      status: 'loading', writable: false,
      values: this.values, draft: this.draft, draftConfig: this.draftConfig, shown: this.shown,
      dirty: false, saving: false, error: null, previewing: false, myPresets: [],
      activePreset: null, section: this.savedSection,
    })
    this.sync()
  }

  private sync(): void {
    const snapshot = this.scope.getSnapshot()
    // What the scope carried before this notification: only a THEME change
    // invalidates a draft preview. The liquid-glass block (part of this page)
    // writes material fields straight to the scope; those must leave the
    // preview on screen instead of snapping back to the saved theme.
    const previousSection = this.savedSection
    const previousTheme = previousSection === undefined
      ? undefined
      : themeOf(configFromThemeSection(this.defaults, previousSection, this.overlay))
    this.savedSection = snapshot.value
    this.valuesConfig = configFromThemeSection(this.defaults, snapshot.value, this.overlay)
    this.values = themeOf(this.valuesConfig)
    // Follow the scope (the first load, an external document reload) until the
    // user stages an edit; an in-progress draft must not be clobbered.
    if (!this.touched) {
      this.draft = { ...this.values }
      this.draftConfig = this.valuesConfig
      // The draft is the saved theme again, whatever card it was loaded from before.
      this.source = null
    }
    const themeChanged = previousTheme === undefined
      || THEME_FIELDS.some((field) => previousTheme[field] !== this.values[field])
    /* Which raw section keys moved. A write that touches only material fields
     * is the liquid-glass block persisting a knob — everything else (myPresets,
     * motion toggles, a theme field) keeps the old contract: the preview ends
     * and the saved theme goes back on the document. Arrays/objects are
     * compared by content: the Host rebuilds `myPresets`/`customVars` on every
     * notification, and identity alone would read that as a real edit. */
    const equal = (a: unknown, b: unknown): boolean => {
      if (a === b) return true
      if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
      return JSON.stringify(a) === JSON.stringify(b)
    }
    const before = (previousSection ?? {}) as Record<string, unknown>
    const after = (snapshot.value ?? {}) as Record<string, unknown>
    const changedKeys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .filter((key) => !equal(before[key], after[key]))
    const materialOnly = changedKeys.length > 0
      && changedKeys.every((key) => (LG_FIELDS as readonly string[]).includes(key))
    if (changedKeys.length === 0) {
      // The Host echoed the same section (optimistic write, revision echo).
      // Nothing to adopt — but applyTheme already repainted the saved theme,
      // so put a live preview back on the document.
      if (this.previewing && this.touched) {
        this.shown = this.draftConfig
        this.onPreview(this.shown)
      } else {
        this.shown = this.valuesConfig
      }
    } else if (!themeChanged && this.previewing && this.touched && materialOnly) {
      // Keep the draft on screen, re-merged with the new material.
      this.draftConfig = configFromThemeSection(this.defaults, { ...this.savedSection, ...this.draft }, this.overlay)
      this.shown = this.draftConfig
      this.onPreview(this.draftConfig)
    } else {
      // Any external setting change re-applies the SAVED theme (index.ts
      // applyTheme); a transient preview no longer represents the document.
      this.previewing = false
      this.shown = this.valuesConfig
      previewBar.hide()
    }
    const myPresets = parseMyPresets(snapshot.value?.myPresets)
    this.store.update((state) => {
      state.status = snapshot.status
      state.writable = snapshot.writable
      state.values = this.values
      state.draft = this.draft
      state.draftConfig = this.draftConfig
      state.shown = this.shown
      state.dirty = this.dirty()
      state.saving = this.saving
      state.error = this.error
      state.previewing = this.previewing
      state.myPresets = myPresets
      state.activePreset = this.recomputeActivePreset(myPresets)
      state.section = this.savedSection
    })
  }

  private dirty(): boolean {
    return THEME_FIELDS.some((field) => this.draft[field] !== this.values[field])
  }

  private publish(): void {
    this.store.update((state) => {
      state.values = this.values
      state.draft = this.draft
      state.draftConfig = this.draftConfig
      state.shown = this.shown
      state.dirty = this.dirty()
      state.saving = this.saving
      state.error = this.error
      state.previewing = this.previewing
      state.activePreset = this.recomputeActivePreset(state.myPresets)
      state.section = this.savedSection
    })
  }

  /**
   * The preset (shipped or user) whose card is current — framed in the
   * gallery, painting the theme on screen. That is the preset the theme
   * equals outright; while a preview is on and the user has tuned the theme
   * past any preset, it is the card the theme was loaded from, which keeps
   * mirroring the draft (a slider tick must not blank the marker). Once the
   * preview is cancelled the document shows the saved theme again, so the
   * badge follows it (the draft stays staged, but it is no longer what the
   * user is looking at).
   */
  private recomputeActivePreset(myPresets: readonly MyPreset[]): ActivePreset | null {
    const onScreen = this.previewing ? this.draft : this.values
    const equal = this.matchingPreset(onScreen, myPresets)
    if (equal !== null) return equal
    const { source } = this
    if (!this.previewing || source === null) return null
    // A user preset can be removed while its theme is still being previewed.
    const known = source.kind === 'shipped' ? PRESET_MAP.has(source.id) : myPresets.some((preset) => preset.id === source.id)
    return known ? source : null
  }

  /** The preset whose every theme field equals the section's, if there is one. */
  private matchingPreset(section: ThemeSection, myPresets: readonly MyPreset[]): ActivePreset | null {
    for (let index = 0; index < PRESETS.length; index++) {
      if (sameThemeSection(PRESET_SECTIONS[index]!, section)) return { kind: 'shipped', id: PRESETS[index]!.id }
    }
    for (const preset of myPresets) {
      if (this.matchesPreset(preset.config, section)) return { kind: 'my', id: preset.id }
    }
    return null
  }

  /** True when every theme field of the section equals the preset's. */
  private matchesPreset(config: Partial<CustomThemeConfig>, section: ThemeSection): boolean {
    const presetSection = themeOf(normalizeConfig(undefined, config))
    return THEME_FIELDS.every((field) => presetSection[field] === section[field])
  }

  /**
   * Render the staged draft to the document immediately and enter preview
   * mode on the first edit — editing a control must have a visible effect
   * without hunting for the 预览 button (保存 still owns persistence, and
   * 取消预览 restores the saved theme). The draft is layered over the saved
   * section: it holds theme fields only, so the liquid-glass material and the
   * other settings survive exactly as a scope write would leave them.
   */
  private applyDraftLive(): void {
    this.draftConfig = configFromThemeSection(this.defaults, { ...this.savedSection, ...this.draft }, this.overlay)
    this.shown = this.draftConfig
    if (!this.previewing) {
      this.previewing = true
      previewBar.show()
    }
    this.onPreview(this.draftConfig)
  }

  /** Stage one field edit and render it live. */
  setField(field: ThemeField, value: string | number | boolean): void {
    // The computed key defeats per-field narrowing; the stored draft is read
    // back through per-field accessors, so the cast is type-only.
    this.touched = true
    this.draft = { ...this.draft, [field]: value } as ThemeSection
    this.applyDraftLive()
    this.publish()
  }

  /** Render the staged draft to the document WITHOUT saving (the scope is untouched). */
  preview(): void {
    if (!this.dirty()) return
    // Back on screen without a card click: a preset the draft equals is
    // current, else the card it was loaded from stays its origin.
    this.source = this.matchingPreset(this.draft, this.store.getSnapshot().myPresets) ?? this.source
    this.applyDraftLive()
    this.publish()
  }

  /**
   * Load a preset config into the draft and render it at once. Shipped
   * presets are pure color-gradient themes and ship no wallpaper — the
   * gradient IS the background, so loading one clears the wallpaper instead
   * of letting it dilute the gradient (the saved wallpaper is untouched;
   * cancelPreview restores it, and the 壁纸 field re-adds it).
   * @param config - the preset's partial config.
   * @param source - the gallery card this config comes from (null = no card: a random inspiration).
   */
  private loadPresetConfig(config: Partial<CustomThemeConfig>, source: ActivePreset | null = null): void {
    const presetTheme = themeOf(configFromThemeSection(this.defaults, config as ThemeSection, this.overlay))
    const wallpaper = typeof config.wallpaper === 'string' && config.wallpaper !== ''
      ? config.wallpaper
      : ''
    this.touched = true
    this.draft = { ...presetTheme, wallpaper }
    this.source = source
    this.applyDraftLive()
    this.publish()
  }

  /** Load a shipped preset into the draft and preview it immediately. */
  applyPreset(id: string): void {
    const preset = PRESET_MAP.get(id)?.config
    if (preset === undefined) return
    this.loadPresetConfig(preset, { kind: 'shipped', id })
  }

  /** Save the current draft as a user preset (name shown in the gallery). */
  async saveMyPreset(name: string): Promise<void> {
    const clean = name.trim()
    if (clean === '') return
    const config = themeSectionToPartial(this.draft)
    const record = serializeMyPreset(clean, config)
    const current = this.scope.getSnapshot().value?.myPresets ?? {}
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const ok = await (this.scope.set('myPresets', { ...current, [id]: record }) as Promise<unknown>)
    this.error = ok === false ? 'write' : null
    this.sync()
  }

  /** Remove one user preset. */
  async removeMyPreset(id: string): Promise<void> {
    const current = this.scope.getSnapshot().value?.myPresets ?? {}
    if (!(id in current)) return
    const next = { ...current }
    delete next[id]
    const ok = Object.keys(next).length === 0
      ? await (this.scope.unset('myPresets') as Promise<unknown>)
      : await (this.scope.set('myPresets', next) as Promise<unknown>)
    this.error = ok === false ? 'write' : null
    this.sync()
  }

  /** Load a user preset into the draft and preview it immediately. */
  applyMyPreset(id: string): void {
    const preset = this.store.getSnapshot().myPresets.find((entry) => entry.id === id)
    if (preset === undefined) return
    this.loadPresetConfig(preset.config, { kind: 'my', id })
  }

  /** Load a font pairing (ui + code stacks) into the draft. */
  applyFontPreset(id: string): void {
    const fields = resolveFontPreset(id)
    this.touched = true
    this.draft = { ...this.draft, fontFamily: fields.fontFamily, codeFontFamily: fields.codeFontFamily } as ThemeSection
    this.applyDraftLive()
    this.publish()
  }

  /** Generate a harmonious random theme from the palette algorithm and preview it. */
  randomInspiration(): void {
    this.loadPresetConfig(randomInspirationConfig())
  }

  /** Reset one parameter group to the neutral (stock) defaults. */
  resetGroup(group: ParamGroup): void {
    const neutral = GROUP_NEUTRALS[group]
    let next = this.draft
    for (const field of GROUP_FIELDS[group]) {
      next = { ...next, [field]: neutral[field] } as ThemeSection
    }
    this.touched = true
    this.draft = next
    this.applyDraftLive()
    this.publish()
  }

  /** Revert the document to the saved theme (leaves the staged draft for further edits). */
  cancelPreview(): void {
    if (!this.previewing) return
    this.previewing = false
    previewBar.hide()
    this.shown = this.valuesConfig
    this.onPreview(this.valuesConfig)
    this.publish()
  }

  /** Restore every field to the loader defaults (unsets the user overrides). */
  async resetAll(): Promise<void> {
    if (this.saving) return
    this.saving = true
    this.error = null
    this.publish()
    let failed = false
    try {
      const unsetMany = this.scope.unsetMany
      if (unsetMany !== undefined) {
        /* One mutate carries all 22 unsets: a per-field loop used to fan out
         * into 22 full scope publications and document applies. */
        const ok = await unsetMany.call(this.scope, THEME_FIELDS)
        if (ok === false) failed = true
      } else {
        for (const field of THEME_FIELDS) {
          const ok = await (this.scope.unset(field) as Promise<unknown>)
          if (ok === false) { failed = true; break }
        }
      }
    } finally {
      this.saving = false
      this.touched = false
      if (failed) this.error = 'write'
      this.sync()
    }
  }

  /** Write every changed field through the scope (live re-apply on publish). */
  async save(): Promise<void> {
    if (!this.dirty() || this.saving) return
    this.saving = true
    this.error = null
    this.publish()
    let failed = false
    try {
      const entries = THEME_FIELDS
        .filter(field => this.draft[field] !== this.values[field])
        .map(field => [field, this.draft[field]] as const)
      if (entries.length > 0) {
        const setMany = this.scope.setMany
        if (setMany !== undefined) {
          /* One mutate carries every changed field: a per-field loop used to
           * fan out into one full scope publication and document apply each. */
          const ok = await setMany.call(this.scope, entries)
          if (ok === false) failed = true
        } else {
          for (const [field, next] of entries) {
            const ok = await (this.scope.set(field, next) as Promise<unknown>)
            if (ok === false) { failed = true; break }
          }
        }
      }
    } finally {
      this.saving = false
      this.touched = false
      if (failed) this.error = 'write'
      this.sync()
    }
  }

  /** Wire the controller: subscribe the scope and expose the form actions. */
  mount(): { dispose: () => void; actions: Pick<AppearanceInjected, 'setField' | 'applyFontPreset' | 'randomInspiration' | 'resetGroup' | 'preview' | 'applyPreset' | 'saveMyPreset' | 'removeMyPreset' | 'applyMyPreset' | 'cancelPreview' | 'save' | 'resetAll'> } {
    const dispose = this.scope.subscribe(() => this.sync())
    return {
      dispose,
      actions: {
        setField: (field, value) => this.setField(field, value),
        applyFontPreset: (id) => this.applyFontPreset(id),
        randomInspiration: () => this.randomInspiration(),
        resetGroup: (group) => this.resetGroup(group),
        preview: () => this.preview(),
        applyPreset: (id) => this.applyPreset(id),
        saveMyPreset: (name) => { void this.saveMyPreset(name) },
        removeMyPreset: (id) => { void this.removeMyPreset(id) },
        applyMyPreset: (id) => this.applyMyPreset(id),
        cancelPreview: () => this.cancelPreview(),
        save: () => { void this.save() },
        resetAll: () => { void this.resetAll() },
      },
    }
  }
}
