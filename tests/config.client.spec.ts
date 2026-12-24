// @vitest-environment node
/**
 * Theme config model: accent presets, font presets, normalization pipeline,
 * feature whitelist. Legacy fields (glass levels, wallpaper, surface opacity,
 * material presets) must not survive normalization.
 */
import { describe, expect, it } from 'vitest'
import {
  CONFIG_KEYS, DEFAULTS, SHORTCUT_DEFAULTS, clampNumber, cleanString, normalizeConfig, normalizeShortcuts, resolveFeatures,
} from '../src/client/config.ts'
import { PRESETS, PRESET_MAP, resolvePreset } from '../src/client/presets.ts'
import { FONT_PRESETS, FONT_PRESET_MAP, resolveFontPreset } from '../src/client/font-presets.ts'
import { FEATURES } from '../src/shared.ts'

describe('presets', () => {
  it('registers the shipped accent presets with unique ids and hex accents', () => {
    expect(PRESETS).toHaveLength(6)
    expect(new Set(PRESETS.map(preset => preset.id)).size).toBe(6)
    for (const preset of PRESETS) {
      expect(preset.accent, preset.id).toMatch(/^#[0-9a-f]{6}$/i)
      expect(preset.config).toEqual({ accent: preset.accent })
      expect(PRESET_MAP.get(preset.id)).toBe(preset)
    }
  })

  it('resolves known presets and rejects unknown/empty ids', () => {
    expect(resolvePreset('ink-teal')).toEqual({ accent: '#1e8f7e' })
    expect(resolvePreset('')).toBeUndefined()
    expect(resolvePreset('nope')).toBeUndefined()
    expect(resolvePreset(undefined)).toBeUndefined()
  })
})

describe('normalizeConfig', () => {
  it('returns neutral defaults when nothing is provided', () => {
    const config = normalizeConfig(undefined, undefined)
    expect(config).toEqual(DEFAULTS)
    expect(config.accent).toBe('#4176e6')
    expect(config.fontFamily).toBe('')
    expect(config.codeFontFamily).toBe('')
    expect(config.fontScale).toBe(1)
    expect(config.liquidGlassEnabled).toBe(false)
    expect(config.liquidGlassBase).toBe(0)
    expect(config.shortcuts).toEqual(SHORTCUT_DEFAULTS)
  })

  it('merges preset under explicit config (explicit wins)', () => {
    const preset = resolvePreset('ink-teal')
    expect(normalizeConfig(undefined, preset).accent).toBe('#1e8f7e')
    expect(normalizeConfig({ accent: '#123456' }, preset).accent).toBe('#123456')
  })

  it('clamps and snaps the font scale to 0.9–1.1 in 0.05 steps', () => {
    expect(normalizeConfig({ fontScale: 1.03 }, undefined).fontScale).toBe(1.05)
    expect(normalizeConfig({ fontScale: 2 }, undefined).fontScale).toBe(1.1)
    expect(normalizeConfig({ fontScale: 0.1 }, undefined).fontScale).toBe(0.9)
    expect(normalizeConfig({ fontScale: Number.NaN }, undefined).fontScale).toBe(1)
  })

  it('trims font stacks and falls back on garbage', () => {
    const config = normalizeConfig({ fontFamily: '  MiSans  ', codeFontFamily: '  JetBrains Mono ', accent: '  ' }, undefined)
    expect(config.fontFamily).toBe('MiSans')
    expect(config.codeFontFamily).toBe('JetBrains Mono')
    expect(config.accent).toBe(DEFAULTS.accent)
    expect(normalizeConfig({ fontFamily: 42 as unknown as string }, undefined).fontFamily).toBe('')
  })

  it('keeps customCss as a string and customVars as a string map', () => {
    const config = normalizeConfig({ customCss: '.x{}', customVars: { '--a': '#fff', '--b': 12, bad: {} as never } }, undefined)
    expect(config.customCss).toBe('.x{}')
    expect(config.customVars).toEqual({ '--a': '#fff', '--b': '12' })
    expect(normalizeConfig({ customVars: [] as never }, undefined).customVars).toEqual({})
  })

  it('normalizes liquid glass fields and drops retired material fields', () => {
    const raw = {
      liquidGlassEnabled: true,
      liquidGlassBase: 150,
      liquidGlassBlur: 99,
      liquidGlassRefractionAmount: -5,
      liquidGlassRadius: 4,
      liquidGlassShadow: 70,
      liquidGlassSurfaceCode: true,
      liquidGlassFill: 40,
      liquidGlassSaturate: 300,
      liquidGlassSheen: 80,
      liquidGlassDepth: false,
    } as unknown as Parameters<typeof normalizeConfig>[0]
    const config = normalizeConfig(raw, undefined) as unknown as Record<string, unknown>
    expect(config.liquidGlassEnabled).toBe(true)
    expect(config.liquidGlassBase).toBe(100)
    expect(config.liquidGlassBlur).toBe(30)
    expect(config.liquidGlassRefractionAmount).toBe(0)
    expect(config.liquidGlassRadius).toBe(8)
    expect(config.liquidGlassShadow).toBe(70)
    expect(config.liquidGlassSurfaceDialog).toBe(true)
    for (const key of ['liquidGlassSurfaceCode', 'liquidGlassFill', 'liquidGlassSaturate', 'liquidGlassSheen', 'liquidGlassDepth']) {
      expect(config[key], key).toBeUndefined()
    }
  })

  it('drops retired theme fields even when an old loader config carries them', () => {
    const raw = {
      accent: '#123456',
      wallpaper: '/wall.jpg',
      glass: 'light',
      surfaceOpacity: 20,
      gradient: 'linear-gradient(red, blue)',
      scrollbarAccent: true,
      vignette: true,
      cornerRadius: 'lg',
      darkAccent: '#000000',
      autoAccent: true,
      myPresets: { a: '{}' },
    } as unknown as Parameters<typeof normalizeConfig>[0]
    const config = normalizeConfig(raw, undefined) as unknown as Record<string, unknown>
    expect(config.accent).toBe('#123456')
    for (const key of ['wallpaper', 'glass', 'surfaceOpacity', 'gradient', 'scrollbarAccent', 'vignette', 'cornerRadius', 'darkAccent', 'autoAccent', 'myPresets']) {
      expect(config[key], key).toBeUndefined()
    }
  })

  it('normalizes shortcuts (trimmed strings, unknown dropped, missing → defaults)', () => {
    const out = normalizeShortcuts({
      newConversation: '  Mod+N  ',
      switchModel: 'Mod+Shift+M',
      bogus: 'x',
      modelShortcuts: [
        { combo: ' Mod+1 ', provider: ' p ', model: ' m ' },
        { combo: '', provider: 'p', model: 'm' },
        { combo: 'Mod+2', provider: 3, model: 'm' },
      ],
    })
    expect(out.newConversation).toBe('Mod+N')
    expect(out.switchModel).toBe('Mod+Shift+M')
    expect(out.cycleThinking).toBe('')
    expect(out.modelShortcuts).toEqual([{ combo: 'Mod+1', provider: 'p', model: 'm' }])
    expect(normalizeShortcuts({ defaultWorkspace: '  ws  ' }).defaultWorkspace).toBe('ws')
  })

  it('stays pure: normalization never mutates its inputs', () => {
    const raw = { accent: '#abcdef', customVars: { '--x': '1' }, shortcuts: { sendMessage: 'Mod+Enter' } }
    const snapshot = JSON.stringify(raw)
    const out = normalizeConfig(raw, resolvePreset('ink-blue'))
    expect(JSON.stringify(raw)).toBe(snapshot)
    expect(out.accent).toBe('#abcdef')
  })

  it('exposes the trimmed knob list and helpers', () => {
    expect(CONFIG_KEYS).toEqual(['preset', 'accent', 'fontFamily', 'codeFontFamily', 'fontScale', 'customCss', 'customVars', 'shortcuts'])
    expect(clampNumber(200, 0, 100, 50)).toBe(100)
    expect(clampNumber('x', 0, 100, 50)).toBe(50)
    expect(cleanString('  a ', 'b')).toBe('a')
    expect(cleanString('', 'b')).toBe('b')
  })
})

describe('font presets', () => {
  it('registers the shipped pairings with unique ids', () => {
    expect(FONT_PRESETS.map(preset => preset.id)).toEqual(['default', 'harmony', 'misans', 'lxgw', 'source-han'])
    expect(FONT_PRESET_MAP.size).toBe(FONT_PRESETS.length)
  })

  it('resolves pairings into ui + code stacks (default = keep stock)', () => {
    expect(resolveFontPreset('default')).toEqual({ fontFamily: '', codeFontFamily: '' })
    expect(resolveFontPreset('unknown')).toEqual({ fontFamily: '', codeFontFamily: '' })
    const harmony = resolveFontPreset('harmony')
    expect(harmony.fontFamily).toContain('HarmonyOS Sans SC')
    expect(harmony.codeFontFamily).toContain('HarmonyOS Sans Mono')
  })
})

describe('resolveFeatures', () => {
  it('defaults to every feature when the config is absent or has no whitelist', () => {
    expect([...resolveFeatures(undefined)]).toEqual([...FEATURES])
    expect([...resolveFeatures({ features: [] })]).toEqual([...FEATURES])
  })

  it('whitelists only the listed features and drops unknown ids', () => {
    const enabled = resolveFeatures({ features: ['appearance', 'motion', 'bogus' as never, 'appearance'] })
    expect([...enabled]).toEqual(['appearance', 'motion'])
  })
})
