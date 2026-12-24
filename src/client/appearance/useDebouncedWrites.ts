/**
 * Small optimistic-draft + debounced-persist helper for settings sliders and
 * color pickers. The draft value renders and previews immediately; the write
 * lands after `delay` ms (or at once with `immediate`), and a rejected write
 * reverts the draft so the UI never shows a phantom value.
 */
import { useEffect, useRef, useState } from 'react'

type Values = Record<string, unknown>

export interface DebouncedWritesOptions {
  /** Persisted values from the settings scope. */
  values: Values
  /** Persist one field; resolves false when the Host rejected it. */
  persist: (field: string, value: unknown) => Promise<unknown> | void
  /** Apply one field locally (CSS vars) before persistence. */
  preview?: (field: string, value: unknown) => void
  /** Called after each write settles (false = rejected). */
  onResult?: (ok: boolean) => void
  /** Debounce for drag-style controls (default 240ms). */
  delay?: number
}

export interface DebouncedWrites {
  /** Draft value when present, else the persisted value (or fallback). */
  valueOf<T>(field: string, fallback: T): T
  /** Stage a change; immediate writes persist right away. */
  push(field: string, value: unknown, immediate?: boolean): void
  /** Drop a pending draft without persisting (e.g. a swatch click replaces it). */
  discard(field: string): void
  /** Drop every pending draft (used before a reset / bundle write). */
  clear(): void
  /** True while at least one draft field is staged. */
  pending: boolean
}

/** Draft + debounce helper for appearance controls. */
export function useDebouncedWrites({
  values, persist, preview, onResult, delay = 240,
}: DebouncedWritesOptions): DebouncedWrites {
  const [draft, setDraft] = useState<Values>({})
  const draftRef = useRef(draft)
  draftRef.current = draft
  const timers = useRef<Record<string, number>>({})
  const persistRef = useRef(persist)
  persistRef.current = persist
  const previewRef = useRef(preview)
  previewRef.current = preview
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  const delayRef = useRef(delay)
  delayRef.current = delay

  // External values changed (scope echo / reset / reload): drop drafts that
  // already match the persisted value and have no pending timer.
  useEffect(() => {
    setDraft((current) => {
      let changed = false
      const next = { ...current }
      for (const field of Object.keys(current)) {
        if (values[field] === current[field] && !(field in timers.current)) {
          delete next[field]
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [values])

  // Unmount flush: persist any debounced drag instead of losing it.
  useEffect(() => () => {
    const pending = { ...timers.current }
    timers.current = {}
    for (const [field, timer] of Object.entries(pending)) {
      window.clearTimeout(timer)
      const next = draftRef.current[field]
      if (next !== undefined) void Promise.resolve(persistRef.current(field, next)).catch(() => {})
    }
  }, [])

  const valueOf = <T,>(field: string, fallback: T): T => {
    if (field in draft) return draft[field] as T
    const current = values[field]
    return current === undefined || current === null ? fallback : current as T
  }

  const revert = (field: string, expected: unknown): void => {
    setDraft((current) => {
      if (!(field in current) || current[field] !== expected) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const commit = (field: string, next: unknown): void => {
    delete timers.current[field]
    Promise.resolve(persistRef.current(field, next)).then((ok) => {
      const accepted = ok !== false
      onResultRef.current?.(accepted)
      if (!accepted) revert(field, next)
    }).catch(() => {
      onResultRef.current?.(false)
      revert(field, next)
    })
  }

  const push = (field: string, next: unknown, immediate = false): void => {
    setDraft((current) => ({ ...current, [field]: next }))
    previewRef.current?.(field, next)
    const pending = timers.current[field]
    if (pending !== undefined) window.clearTimeout(pending)
    if (immediate) commit(field, next)
    else timers.current[field] = window.setTimeout(() => { commit(field, next) }, delayRef.current)
  }

  const discard = (field: string): void => {
    const pending = timers.current[field]
    if (pending !== undefined) {
      window.clearTimeout(pending)
      delete timers.current[field]
    }
    setDraft((current) => {
      if (!(field in current)) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const clear = (): void => {
    for (const timer of Object.values(timers.current)) window.clearTimeout(timer)
    timers.current = {}
    setDraft({})
  }

  return { valueOf, push, discard, clear, pending: Object.keys(draft).length > 0 }
}
