// @vitest-environment jsdom
/**
 * Settings write robustness (the "有个参数没能写入设置，请重试。" banner):
 * concurrent optimistic writes used to share one Host revision, the loser
 * was refused with SETTINGS_CONFLICT, and the scope then gave up on every
 * later write until reload. The scope now serializes operations and retries
 * conflicts by re-reading the Host revision.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSettingsScope } from '../src/client/settings-scope.ts'

interface FakeState {
  rev: number
  value: Record<string, unknown>
  accept: boolean
  latency: number
  calls: { rev: number | undefined; ops: readonly unknown[] }[]
}

const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

function fakeRemote(state: FakeState) {
  return {
    describe: async () => ({
      ok: true as const,
      value: { namespaces: [{ ns: 'ui-custom', revision: state.rev, value: state.value }] },
    }),
    mutate: async (ns: string, ops: readonly { op: string; path: string[]; value?: unknown }[], rev?: number) => {
      state.calls.push({ rev, ops })
      if (state.latency > 0) await wait(state.latency)
      if (!state.accept) throw new Error('settings/rejected')
      if (rev !== undefined && rev !== state.rev) {
        const error = Object.assign(
          new Error(`settings namespace "${ns}" changed since it was read (expected revision ${rev}, now ${state.rev})`),
          { code: 'settings/conflict' },
        )
        throw error
      }
      for (const op of ops) {
        const key = op.path[0]!
        if (op.op === 'set') state.value = { ...state.value, [key]: op.value }
        else {
          const next = { ...state.value }
          delete next[key]
          state.value = next
        }
      }
      state.rev += 1
      return { ns, revision: state.rev, value: state.value }
    },
  }
}

const freshState = (): FakeState => ({ rev: 1, value: {}, accept: true, latency: 10, calls: [] })

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('settings-scope — serialized, retrying writes', () => {
  it('serializes concurrent optimistic writes so no two mutate calls share a revision', async () => {
    const state = freshState()
    const scope = createSettingsScope(fakeRemote(state) as never, undefined)
    await wait(0)

    const results = await Promise.all([
      scope.set('accent', '#ff0000'),
      scope.set('gradient', 'linear-gradient(#111, #222)'),
      scope.set('surfaceOpacity', 55),
    ])

    expect(results).toEqual([true, true, true])
    expect(state.calls).toHaveLength(3)
    expect(state.calls.map(call => call.rev)).toEqual([1, 2, 3])
    const value = scope.getSnapshot().value as unknown as Record<string, unknown>
    expect(value.accent).toBe('#ff0000')
    expect(value.gradient).toBe('linear-gradient(#111, #222)')
    expect(value.surfaceOpacity).toBe(55)
  })

  it('re-reads the Host revision and retries when an external writer bumped it', async () => {
    const state = freshState()
    const scope = createSettingsScope(fakeRemote(state) as never, undefined)
    await wait(0)

    state.rev = 7
    await expect(scope.set('accent', '#00ff00')).resolves.toBe(true)
    expect(state.calls).toHaveLength(2)
    expect(state.calls[0]!.rev).toBe(1)
    expect(state.calls[1]!.rev).toBe(7)
  })

  it('does not permanently stop writing after a transient rejection', async () => {
    const state = freshState()
    const scope = createSettingsScope(fakeRemote(state) as never, undefined)
    await wait(0)
    const before = (scope.getSnapshot().value as unknown as Record<string, unknown>).accent

    state.accept = false
    await expect(scope.set('accent', '#112233')).resolves.toBe(false)
    // Rejected write rolled the optimistic value back.
    expect((scope.getSnapshot().value as unknown as Record<string, unknown>).accent).toBe(before)

    state.accept = true
    await expect(scope.set('accent', '#112233')).resolves.toBe(true)
    expect((scope.getSnapshot().value as unknown as Record<string, unknown>).accent).toBe('#112233')
  })

  it('keeps setMany ordered behind in-flight single writes', async () => {
    const state = freshState()
    const scope = createSettingsScope(fakeRemote(state) as never, undefined)
    await wait(0)

    const first = scope.set('accent', '#abcabc')
    const many = scope.setMany([['gradient', 'linear-gradient(#000, #fff)'], ['surfaceOpacity', 40]])
    await expect(Promise.all([first, many])).resolves.toEqual([true, true])
    // One mutate for the single set, then one bundled mutate for setMany —
    // serialized, never racing on the same revision.
    expect(state.calls).toHaveLength(2)
    expect(state.calls.map(call => call.rev)).toEqual([1, 2])
    expect(state.calls[1]!.ops).toHaveLength(2)
  })
})
