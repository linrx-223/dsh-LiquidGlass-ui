// @vitest-environment node
/**
 * ui-custom appearance controller: the staged draft over the ui-custom
 * settings scope. Regression coverage for the "form shows schema defaults and
 * a save overwrites the real config" bug: the draft must follow the scope's
 * resolved section until the user stages an edit.
 */
import { describe, expect, it } from 'vitest'
import type { SettingsScope, SettingsScopeSnapshot } from '@deepseek-ai/dsh-client-runtime/client'
import { AppearanceSettingsController } from '../src/client/appearance/controller.ts'
import { normalizeConfig, type CustomThemeConfig } from '../src/client/config.ts'
import { PRESET_MAP } from '../src/client/presets.ts'
import type { ThemeSection } from '../src/shared.ts'

const defaults = normalizeConfig(undefined, undefined)

/** Minimal fake scope: value + listeners; set/unset/batch mutate and notify. */
function fakeScope(initial: SettingsScopeSnapshot<ThemeSection>): SettingsScope<ThemeSection> & {
  batchCalls: number
  unsetBatchCalls: number
} {
  let snap = initial
  const listeners = new Set<() => void>()
  const notify = (value: ThemeSection): void => {
    snap = { ...snap, value }
    for (const listener of listeners) listener()
  }
  const scope = {
    batchCalls: 0,
    unsetBatchCalls: 0,
    getSnapshot: () => snap,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn) },
    set: async (field: string, value: unknown) => {
      notify({ ...(snap.value ?? {}), [field]: value } as ThemeSection)
    },
    unset: async (field: string) => {
      const value = { ...(snap.value ?? {}) } as ThemeSection
      delete (value as unknown as Record<string, unknown>)[field]
      notify(value)
    },
    setMany: async (entries: readonly (readonly [string, unknown])[]) => {
      scope.batchCalls += 1
      const value = { ...(snap.value ?? {}) } as Record<string, unknown>
      for (const [field, next] of entries) value[field] = next
      notify(value as ThemeSection)
      return true
    },
    unsetMany: async (fields: readonly string[]) => {
      scope.unsetBatchCalls += 1
      const value = { ...(snap.value ?? {}) } as Record<string, unknown>
      for (const field of fields) delete value[field]
      notify(value as ThemeSection)
      return true
    },
  }
  return scope
}

const loaded = (value: Partial<ThemeSection>): SettingsScopeSnapshot<ThemeSection> => ({
  status: 'ready', value: value as ThemeSection, base: undefined, user: undefined, revision: 1, writable: true, mode: 'host',
})

describe('AppearanceSettingsController', () => {
  it('seeds the draft from an already-loaded scope section, not schema defaults', () => {
    const scope = fakeScope(loaded({ wallpaper: '/wallpaper.png', surfaceOpacity: 35, accent: '#4176e6' }))
    const controller = new AppearanceSettingsController(scope, defaults)
    const state = controller.store.getSnapshot()
    expect(state.values.wallpaper).toBe('/wallpaper.png')
    expect(state.draft.wallpaper).toBe('/wallpaper.png')
    expect(state.draft.surfaceOpacity).toBe(35)
    expect(state.draft.accent).toBe('#4176e6')
    expect(state.dirty).toBe(false)
  })

  it('adopts a late-arriving section into the draft before any user edit', () => {
    const scope = fakeScope({ status: 'loading', value: undefined, base: undefined, user: undefined, revision: undefined, writable: false, mode: 'host' })
    const controller = new AppearanceSettingsController(scope, defaults)
    const { dispose } = controller.mount()
    void scope.set('wallpaper', '/wallpaper.png')
    const state = controller.store.getSnapshot()
    expect(state.draft.wallpaper).toBe('/wallpaper.png')
    expect(state.dirty).toBe(false)
    dispose()
  })

  it('keeps a user-staged edit while the scope updates elsewhere (and previews it live)', () => {
    const scope = fakeScope(loaded({ wallpaper: '/wallpaper.png', surfaceOpacity: 35 }))
    let previews = 0
    const controller = new AppearanceSettingsController(scope, defaults, () => { previews += 1 })
    const { dispose } = controller.mount()
    controller.setField('surfaceOpacity', 77)
    // First edit renders the staged draft immediately.
    expect(previews).toBeGreaterThan(0)
    void scope.set('wallpaper', '/other.png')
    const state = controller.store.getSnapshot()
    // The staged edit survives the external update; the draft is preserved
    // wholesale until the user resolves it (save/reset).
    expect(state.draft.surfaceOpacity).toBe(77)
    expect(state.draft.wallpaper).toBe('/wallpaper.png')
    expect(state.dirty).toBe(true)
    dispose()
  })

  it('save writes only the edited fields and re-syncs the draft', async () => {
    const scope = fakeScope(loaded({ wallpaper: '/wallpaper.png', surfaceOpacity: 35 }))
    const controller = new AppearanceSettingsController(scope, defaults, () => {})
    controller.setField('surfaceOpacity', 77)
    await controller.save()
    expect(scope.getSnapshot().value?.surfaceOpacity).toBe(77)
    expect(scope.getSnapshot().value?.wallpaper).toBe('/wallpaper.png')
    // One batched scope write carries every changed field (no per-field fan-out).
    expect(scope.batchCalls).toBe(1)
    const state = controller.store.getSnapshot()
    expect(state.draft.surfaceOpacity).toBe(77)
    expect(state.dirty).toBe(false)
  })

  it('resetAll unsets every field and the draft follows the composition layer', async () => {
    const scope = fakeScope(loaded({ wallpaper: '/wallpaper.png', surfaceOpacity: 35 }))
    const controller = new AppearanceSettingsController(scope, defaults)
    await controller.resetAll()
    expect(scope.getSnapshot().value).toEqual({})
    expect(scope.unsetBatchCalls).toBe(1)
    // Draft now reflects the scope (empty section → loader defaults), not stale edits.
    expect(controller.store.getSnapshot().draft.wallpaper).toBe(defaults.wallpaper)
  })
})

describe('AppearanceSettingsController — live apply', () => {
  const collect = (): { applied: CustomThemeConfig[]; onPreview: (config: CustomThemeConfig) => void } => {
    const applied: CustomThemeConfig[] = []
    return { applied, onPreview: (config) => { applied.push(config) } }
  }

  it('applies a preset the moment it is clicked, with the blur its glass level calls for', () => {
    const { applied, onPreview } = collect()
    const controller = new AppearanceSettingsController(fakeScope(loaded({})), defaults, onPreview)
    controller.applyPreset('ink-teal')
    expect(applied).toHaveLength(1)
    expect(applied[0]).toMatchObject({ accent: '#1e8f7e', glass: 'light', wallpaperBlur: 6, surfaceOpacity: 40 })
    const state = controller.store.getSnapshot()
    expect(state.previewing).toBe(true)
    expect(state.dirty).toBe(true)
    expect(state.activePreset).toEqual({ kind: 'shipped', id: 'ink-teal' })
    // The「当前」card and the mini UI are painted from what the document shows.
    expect(state.shown).toBe(applied[0])
    expect(state.draftConfig).toBe(applied[0])
  })

  it('keeps the liquid-glass material the settings scope carries', () => {
    // DSH hosts pass no loader config to the client: the material settings
    // only exist in the scope's section, which the draft (theme fields only)
    // must not drop when it is rendered to the document.
    const { applied, onPreview } = collect()
    const scope = fakeScope(loaded({ accent: '#111111', liquidGlassEnabled: true, liquidGlassBase: 20, liquidGlassSurfaceSidebar: true }))
    const controller = new AppearanceSettingsController(scope, defaults, onPreview)
    controller.setField('surfaceOpacity', 77)
    controller.applyPreset('ink-teal')
    controller.cancelPreview()
    expect(applied).toHaveLength(3)
    expect(applied.every((config) => config.liquidGlassEnabled && config.liquidGlassBase === 20 && config.liquidGlassSurfaceSidebar)).toBe(true)
    // The theme fields still come from the edit, the preset and the saved theme.
    expect(applied[0]?.surfaceOpacity).toBe(77)
    expect(applied[1]?.accent).toBe('#1e8f7e')
    expect(applied[2]?.accent).toBe('#111111')
  })

  it('keeps a liquid-glass material the loader layer carries', () => {
    const materialDefaults = normalizeConfig({ liquidGlassEnabled: true, liquidGlassBase: 20 }, undefined)
    const { applied, onPreview } = collect()
    const controller = new AppearanceSettingsController(fakeScope(loaded({ accent: '#111111' })), materialDefaults, onPreview)
    controller.setField('surfaceOpacity', 77)
    controller.applyPreset('ink-teal')
    controller.cancelPreview()
    expect(applied).toHaveLength(3)
    // The draft carries theme fields only; the material must not switch off.
    expect(applied.every((config) => config.liquidGlassEnabled && config.liquidGlassBase === 20)).toBe(true)
  })

  it('lets a radius the loader layer pinned outrank the preset glass level', () => {
    const { applied, onPreview } = collect()
    const controller = new AppearanceSettingsController(
      fakeScope(loaded({})),
      normalizeConfig({ wallpaperBlur: 9 }, undefined),
      onPreview,
      { pinnedBlur: true },
    )
    controller.applyPreset('ink-teal')
    expect(applied[0]).toMatchObject({ glass: 'light', wallpaperBlur: 9 })
  })

  it('moves the「当前」preset back to the saved theme once the preview is cancelled', () => {
    const { applied, onPreview } = collect()
    const controller = new AppearanceSettingsController(
      fakeScope(loaded({ ...PRESET_MAP.get('ink-blue')?.config })),
      defaults,
      onPreview,
    )
    expect(controller.store.getSnapshot().activePreset).toEqual({ kind: 'shipped', id: 'ink-blue' })
    controller.applyPreset('ink-teal')
    expect(controller.store.getSnapshot().activePreset).toEqual({ kind: 'shipped', id: 'ink-teal' })
    controller.cancelPreview()
    const state = controller.store.getSnapshot()
    // The draft stays staged, but the document — and the badge — show the saved theme again.
    expect(state.previewing).toBe(false)
    expect(state.dirty).toBe(true)
    expect(state.draft.accent).toBe('#1e8f7e')
    expect(state.shown.accent).toBe('#3f63d8')
    expect(applied.at(-1)?.accent).toBe('#3f63d8')
    expect(state.activePreset).toEqual({ kind: 'shipped', id: 'ink-blue' })
  })

  it('keeps the clicked card current while the user tunes its theme, mirroring the tweak', async () => {
    const controller = new AppearanceSettingsController(fakeScope(loaded({})), defaults, () => {})
    controller.applyPreset('ink-teal')
    controller.setField('cornerRadius', 'xl')
    let state = controller.store.getSnapshot()
    // The theme equals no preset any more: the card it was loaded from stays
    // 「当前」and paints the tweak, so marker, mini UI and document agree.
    expect(state.activePreset).toEqual({ kind: 'shipped', id: 'ink-teal' })
    expect(state.shown.cornerRadius).toBe('xl')
    controller.cancelPreview()
    expect(controller.store.getSnapshot().activePreset).toBeNull()
    // Back on screen through 预览: still the card the staged draft came from.
    controller.preview()
    state = controller.store.getSnapshot()
    expect(state.previewing).toBe(true)
    expect(state.activePreset).toEqual({ kind: 'shipped', id: 'ink-teal' })
    // Saved, the tuned theme is its own thing: no card claims it.
    await controller.save()
    expect(controller.store.getSnapshot().activePreset).toBeNull()
    // And a later edit starts from the saved theme, not from that card.
    controller.setField('cornerRadius', 'md')
    expect(controller.store.getSnapshot().activePreset).toBeNull()
  })

  it('lets a random inspiration, not a card, be the current theme', () => {
    const controller = new AppearanceSettingsController(fakeScope(loaded({})), defaults, () => {})
    controller.applyPreset('ink-teal')
    controller.randomInspiration()
    const state = controller.store.getSnapshot()
    expect(state.previewing).toBe(true)
    expect(state.activePreset).toBeNull()
  })

  it('tracks a user preset the same way, and lets go of it once it is removed', async () => {
    const scope = fakeScope(loaded({}))
    const controller = new AppearanceSettingsController(scope, defaults, () => {})
    controller.applyPreset('ink-teal')
    controller.setField('cornerRadius', 'sm')
    await controller.saveMyPreset('mine')
    // Saving a preset re-syncs: the saved theme is on screen and no card claims it.
    expect(controller.store.getSnapshot().activePreset).toBeNull()
    const id = controller.store.getSnapshot().myPresets[0]?.id ?? expect.unreachable('preset not stored')
    controller.applyMyPreset(id)
    // xl equals no shipped preset (ink-teal ships lg), so the source card wins.
    controller.setField('cornerRadius', 'xl')
    expect(controller.store.getSnapshot().activePreset).toEqual({ kind: 'my', id })
    await controller.removeMyPreset(id)
    expect(controller.store.getSnapshot().activePreset).toBeNull()
  })

  it('publishes the shown theme so the gallery never paints the factory values for the active card', () => {
    const controller = new AppearanceSettingsController(fakeScope(loaded({ accent: '#abc123' })), defaults, () => {})
    const state = controller.store.getSnapshot()
    expect(state.shown.accent).toBe('#abc123')
    expect(state.draftConfig).toBe(state.shown)
  })

  it('keeps the draft preview on screen when the material block writes to the scope', () => {
    // The 液态玻璃 block lives on this page but persists straight to the scope:
    // its writes are material fields, not theme edits, so they must not cancel
    // the draft preview (the page would snap back to the saved theme).
    const { applied, onPreview } = collect()
    const scope = fakeScope(loaded({ accent: '#111111' }))
    const controller = new AppearanceSettingsController(scope, defaults, onPreview)
    const { dispose } = controller.mount()
    controller.setField('surfaceOpacity', 77)
    expect(controller.store.getSnapshot().previewing).toBe(true)
    void scope.set('liquidGlassBlur', 6)
    // The Host echoes the same section after an optimistic write: no field
    // moved, so the preview must survive that notification too.
    void scope.set('liquidGlassBlur', 6)
    const state = controller.store.getSnapshot()
    expect(state.previewing).toBe(true)
    // The draft is still what the document shows, now carrying the new material.
    expect(state.shown.surfaceOpacity).toBe(77)
    expect(state.shown.liquidGlassBlur).toBe(6)
    expect(applied.at(-1)).toMatchObject({ surfaceOpacity: 77, liquidGlassBlur: 6 })
    dispose()
  })

  it('drops the preview when an external THEME edit lands', () => {
    const scope = fakeScope(loaded({ accent: '#111111' }))
    const controller = new AppearanceSettingsController(scope, defaults, () => {})
    const { dispose } = controller.mount()
    controller.setField('surfaceOpacity', 77)
    void scope.set('accent', '#00aa66')
    const state = controller.store.getSnapshot()
    expect(state.previewing).toBe(false)
    expect(state.shown.accent).toBe('#00aa66')
    dispose()
  })
})
