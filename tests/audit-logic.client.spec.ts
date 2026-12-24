// @vitest-environment jsdom
/**
 * Audit verification — logic layer.
 * Covers H1 (future timestamps), H2 (clipboard failure), H3 (write rejection
 * + rollback), H10 (preset copy moved into locales), M5 (chart/KPI window),
 * M6 (Intl compact formatting) and M14's data window (rangeStartMs reuse).
 */
import { describe, expect, it } from 'vitest'
import {
  aggregateUsage, decodeUsageRow, formatTokens, rangeStartMs, usageByBucket, usageTokens,
} from '../src/client/usage.ts'
import { createSettingsScope } from '../src/client/settings-scope.ts'
import { ShortcutsSettingsController } from '../src/client/settings/contract.ts'
import { MarketplaceController } from '../src/client/marketplace/controller.ts'
import { BUNDLED_MARKETPLACE } from '../src/client/marketplace/manifest.ts'
import { normalizeConfig } from '../src/client/config.ts'
import { PRESETS } from '../src/client/presets.ts'
import { FONT_PRESETS } from '../src/client/font-presets.ts'
import { zh as appearanceZh, en as appearanceEn } from '../src/client/appearance/appearance-locales.ts'
import { zh as pinZh, en as pinEn } from '../src/client/pin/pin-locales.ts'

const NOW = 1_800_000_000_000
const defaults = normalizeConfig(undefined, undefined)

const row = (updatedAt: number, tokens = 10) => decodeUsageRow(updatedAt, {
  tokenUsage: { uncachedInputTokens: tokens, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
})

describe('H1 — future timestamps never crash the bucket aggregation', () => {
  it('clamps a session timestamp later than now into the newest bucket', () => {
    const buckets = usageByBucket([row(NOW + 10 * 86_400_000, 42)], 'week', NOW)
    expect(buckets).toHaveLength(7)
    expect(buckets[6]!.tokens).toBe(42)
    expect(buckets.every(bucket => Number.isFinite(bucket.tokens))).toBe(true)
  })

  it('handles a far-future clock skew without index overflow', () => {
    expect(() => usageByBucket([row(NOW + 10 * 365 * 86_400_000, 7)], 'days3', NOW)).not.toThrow()
    const buckets = usageByBucket([row(NOW + 10 * 365 * 86_400_000, 7)], 'days3', NOW)
    expect(buckets[2]!.tokens).toBe(7)
  })
})

describe('M5 — the chart window equals the KPI window', () => {
  it.each(['year', 'month', 'week', 'days3'] as const)('%s: buckets start at rangeStartMs and end at now', (range) => {
    const buckets = usageByBucket([], range, NOW)
    const cutoff = rangeStartMs(range, NOW)
    expect(buckets[0]!.start).toBeCloseTo(cutoff, 6)
    const width = (NOW - cutoff) / buckets.length
    expect(buckets[buckets.length - 1]!.start + width).toBeCloseTo(NOW, 6)
  })

  it('chart totals match the KPI aggregate for the same window', () => {
    const rows = [
      row(NOW - 1, 100),
      row(NOW - 3 * 86_400_000, 50),
      row(NOW - 200 * 86_400_000, 999),
    ]
    const buckets = usageByBucket(rows, 'year', NOW)
    const chartTotal = buckets.reduce((sum, bucket) => sum + bucket.tokens, 0)
    const kpi = aggregateUsage(rows, 'year', NOW)
    expect(chartTotal).toBe(usageTokens({
      uncachedInputTokens: kpi.inputTokens,
      outputTokens: kpi.outputTokens,
      cacheReadTokens: kpi.cacheReadTokens,
      cacheWriteTokens: kpi.cacheWriteTokens,
    }))
  })
})

describe('M6 — Intl compact token formatting', () => {
  it('never emits 1000.0k and stays compact', () => {
    expect(formatTokens(0)).toBe('0')
    expect(formatTokens(1_234)).toBe('1.2K')
    expect(formatTokens(999_999)).toBe('1M')
    expect(formatTokens(3_456_789)).toBe('3.5M')
    expect(formatTokens(-1)).toBe('0')
    expect(formatTokens(Number.NaN)).toBe('0')
  })
})

/** Minimal Host settings remote (accept / reject). */
function fakeRemote(accept: boolean) {
  return {
    describe: async () => ({ ok: true, value: { namespaces: [{ ns: 'ui-custom', revision: 1, value: {} }] } }),
    mutate: async () => {
      if (!accept) throw new Error('settings/rejected')
      return { ok: true, value: { revision: 2 } }
    },
  }
}

const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

describe('H3 — rejected settings writes are reported and rolled back', () => {
  it('settings-scope returns false and restores the previous value', async () => {
    const scope = createSettingsScope(fakeRemote(false) as never, undefined)
    await flush()
    const before = scope.getSnapshot().value.accent
    await expect(scope.set('accent', '#ff0000')).resolves.toBe(false)
    expect(scope.getSnapshot().value.accent).toBe(before)
  })

  it('settings-scope returns true and keeps the value when the Host accepts', async () => {
    const scope = createSettingsScope(fakeRemote(true) as never, undefined)
    await flush()
    await expect(scope.set('accent', '#ff0000')).resolves.toBe(true)
    expect(scope.getSnapshot().value.accent).toBe('#ff0000')
  })

  it('shortcut save surfaces an alert state and restores the persisted draft', async () => {
    const snapshot = { status: 'ready' as const, value: {}, base: undefined, user: undefined, revision: 1, writable: true, mode: 'host' }
    const scope = {
      getSnapshot: () => snapshot,
      subscribe: () => () => {},
      set: async () => false,
      unset: async () => false,
    }
    const controller = new ShortcutsSettingsController(scope as never, defaults.shortcuts, async () => [])
    controller.setDraft('newConversation', 'Mod+N')
    await controller.save()
    const state = controller.store.getSnapshot()
    expect(state.error).toBe('write')
    expect(state.draft.newConversation).toBe(defaults.shortcuts.newConversation)
    expect(state.dirty).toBe(false)
  })
})

describe('H2 — clipboard failures are real failures, not a fake "copied"', () => {
  const entry = {
    id: 'audit-entry',
    name: 'Audit entry',
    package: 'audit-pkg',
    installYaml: 'plugins:\n  audit-pkg: {}',
  } as never

  it('install() returns false and exposes the YAML when the clipboard write fails', async () => {
    const controller = new MarketplaceController(async () => [], () => [], () => false, () => 'stars', () => 10)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('denied') } },
    })
    await expect(controller.install(entry)).resolves.toBe(false)
    const state = controller.store.getSnapshot()
    expect(state.copiedId).toBeNull()
    expect(state.copyFailedId).toBe('audit-entry')
    expect((entry as { installYaml: string }).installYaml.length).toBeGreaterThan(0)
  })

  it('install() returns true and flashes copied on success', async () => {
    const controller = new MarketplaceController(async () => [], () => [], () => false, () => 'stars', () => 10)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {} },
    })
    await expect(controller.install(entry)).resolves.toBe(true)
    expect(controller.store.getSnapshot().copiedId).toBe('audit-entry')
    expect(controller.store.getSnapshot().copyFailedId).toBeNull()
  })
})

describe('H10 — preset names live in the locale dictionaries', () => {
  it('every shipped accent preset has zh + en name keys', () => {
    for (const preset of PRESETS) {
      expect(appearanceZh[preset.nameKey], preset.nameKey).toBeTruthy()
      expect(appearanceEn[preset.nameKey], preset.nameKey).toBeTruthy()
    }
  })

  it('every font pairing has zh + en copy keys', () => {
    for (const preset of FONT_PRESETS) {
      expect(appearanceZh[preset.nameKey], preset.nameKey).toBeTruthy()
      expect(appearanceZh[preset.descriptionKey], preset.descriptionKey).toBeTruthy()
      expect(appearanceEn[preset.nameKey], preset.nameKey).toBeTruthy()
      expect(appearanceEn[preset.descriptionKey], preset.descriptionKey).toBeTruthy()
    }
  })

  it('drops the unused pinHint copy (L6)', () => {
    expect('pinHint' in pinZh).toBe(false)
    expect('pinHint' in pinEn).toBe(false)
  })
})
