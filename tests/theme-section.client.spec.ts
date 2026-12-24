// @vitest-environment node
/**
 * ui-custom theme-section mapping: settings section → effective config.
 */
import { describe, expect, it } from 'vitest'
import { DEFAULTS, normalizeConfig } from '../src/client/config.ts'
import { configFromThemeSection } from '../src/client/theme-section.ts'
import type { ThemeSection } from '../src/shared.ts'

const normalized = normalizeConfig(undefined, undefined)

describe('configFromThemeSection', () => {
  it('returns the normalized config when the section is absent', () => {
    expect(configFromThemeSection(normalized, undefined)).toBe(normalized)
  })

  it('overlays accent, fonts and material fields over the loader defaults', () => {
    const config = configFromThemeSection(normalized, {
      accent: '#ff7fb2',
      fontFamily: 'MiSans',
      codeFontFamily: 'JetBrains Mono',
      fontScale: 1.05,
      liquidGlassEnabled: true,
      liquidGlassBase: 60,
      liquidGlassBlur: 6,
      liquidGlassRefractionAmount: 30,
      liquidGlassRadius: 28,
      liquidGlassShadow: 45,
      liquidGlassSurfaceSidebar: true,
    })
    expect(config.accent).toBe('#ff7fb2')
    expect(config.fontFamily).toBe('MiSans')
    expect(config.codeFontFamily).toBe('JetBrains Mono')
    expect(config.fontScale).toBe(1.05)
    expect(config.liquidGlassEnabled).toBe(true)
    expect(config.liquidGlassBase).toBe(60)
    expect(config.liquidGlassBlur).toBe(6)
    expect(config.liquidGlassRefractionAmount).toBe(30)
    expect(config.liquidGlassRadius).toBe(28)
    expect(config.liquidGlassShadow).toBe(45)
    expect(config.liquidGlassSurfaceSidebar).toBe(true)
    // Untouched fields keep loader defaults.
    expect(config.preset).toBe(normalized.preset)
  })

  it('falls back per field when the section leaves it undefined', () => {
    const config = configFromThemeSection(normalized, {
      accent: undefined,
      fontFamily: undefined,
      codeFontFamily: undefined,
      fontScale: undefined,
      liquidGlassBase: undefined,
      liquidGlassEnabled: undefined,
    })
    expect(config).toEqual(normalized)
  })

  it('treats empty string knobs as "no override" (falls back to the loader)', () => {
    const config = configFromThemeSection(normalized, {
      accent: '',
      fontFamily: '',
      codeFontFamily: '',
    })
    expect(config.accent).toBe(normalized.accent)
    expect(config.fontFamily).toBe(normalized.fontFamily)
    expect(config.codeFontFamily).toBe(normalized.codeFontFamily)
  })

  it('ignores retired theme fields that an old section may still carry', () => {
    const legacy = {
      accent: '#123456',
      wallpaper: '/wall.jpg',
      glass: 'light',
      surfaceOpacity: 30,
      gradient: 'linear-gradient(red, blue)',
      darkScrim: 40,
      scrollbarAccent: true,
      vignette: true,
      cornerRadius: 'lg',
      darkAccent: '#000000',
    } as unknown as ThemeSection
    const config = configFromThemeSection(normalized, legacy) as unknown as Record<string, unknown>
    expect(config.accent).toBe('#123456')
    for (const key of ['wallpaper', 'glass', 'surfaceOpacity', 'gradient', 'darkScrim', 'scrollbarAccent', 'vignette', 'cornerRadius', 'darkAccent']) {
      expect(config[key], key).toBeUndefined()
    }
  })

  it('respects DEFAULTS as the section seed', () => {
    expect(configFromThemeSection(DEFAULTS, undefined)).toEqual(DEFAULTS)
  })
})

describe('configFromThemeSection — material knobs fall back to the loader layer', () => {
  const materialLoader = normalizeConfig(
    { liquidGlassEnabled: true, liquidGlassBase: 20, liquidGlassBlur: 3, liquidGlassSurfaceSidebar: true },
    undefined,
  )

  it('keeps the liquid-glass material for a section that carries no material fields', () => {
    const config = configFromThemeSection(materialLoader, { accent: '#123456' } as ThemeSection)
    expect(config.accent).toBe('#123456')
    expect(config.liquidGlassEnabled).toBe(true)
    expect(config.liquidGlassBase).toBe(20)
    expect(config.liquidGlassBlur).toBe(3)
    expect(config.liquidGlassSurfaceSidebar).toBe(true)
  })

  it('lets a material field the section does carry win', () => {
    expect(configFromThemeSection(materialLoader, { liquidGlassEnabled: false } as ThemeSection).liquidGlassEnabled).toBe(false)
    expect(configFromThemeSection(materialLoader, { liquidGlassBase: 35 } as ThemeSection).liquidGlassBase).toBe(35)
    expect(configFromThemeSection(materialLoader, { liquidGlassSurfaceSidebar: false } as ThemeSection).liquidGlassSurfaceSidebar).toBe(false)
    // An undefined value is "absent", not an override.
    expect(configFromThemeSection(materialLoader, { liquidGlassSurfaceSidebar: undefined } as ThemeSection).liquidGlassSurfaceSidebar).toBe(true)
  })

  it('leaves the material off for a loader layer that never enabled it', () => {
    expect(configFromThemeSection(normalized, { accent: '#123456' } as ThemeSection).liquidGlassEnabled).toBe(false)
  })
})
