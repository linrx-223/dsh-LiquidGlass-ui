/**
 * The "液态玻璃" block of the 外观 settings section: master switch, material
 * presets, every material knob as a slider, and per-surface switches. Slider
 * drags preview through `previewLiquid` (CSS variables only) and persist
 * through `setLiquid` on a short debounce, so dragging stays smooth and the
 * remote settings service is not spammed.
 *
 * Moved here from 动效 (the material is a look, not a motion): it writes the
 * material fields straight to the settings scope, while the rest of this page
 * edits a draft — the controller keeps a draft preview on screen across those
 * writes (see controller.sync).
 */
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import {
  LG_NUMBERS, LG_PRESETS, LG_SURFACES,
  type LiquidGlassConfig, type LiquidGlassNumberField,
} from '../liquid-glass/fields.ts'
import type { LiquidGlassKey } from './appearance-locales.ts'
import { DshDropdown } from '../controls/Dropdown.tsx'
import { DshSwitch } from '../controls/Switch.tsx'
import { GlassSlider } from '../controls/glass/GlassSlider.tsx'
import { GlassAccordion, GlassButton } from '../controls/glass/GlassPrimitives.tsx'
import { HoldButton } from '../controls/glass/HoldButton.tsx'
import css from './LiquidGlassPanel.module.css'

/** Props supplied by the appearance section (the scope actions live in index.ts). */
export interface LiquidGlassPanelProps {
  /** The live settings value (material fields included). */
  liquid: Partial<LiquidGlassConfig> | undefined
  /** Persist one material field; resolves false when the Host rejected it. */
  setLiquid: (field: string, value: boolean | number) => Promise<unknown> | void
  /** Preview one material field without persisting it. */
  previewLiquid: (field: string, value: boolean | number) => void
  /** Reset every material field to its default (material switches off). */
  resetLiquid: () => Promise<unknown> | void
  /** Apply one material preset bundle. */
  applyLiquidPreset: (presetId: string) => Promise<unknown> | void
  /** The appearance section's translator. */
  t: (key: LiquidGlassKey) => string
}

/** Slider rows, in display order. */
const LG_SLIDERS: readonly {
  field: LiquidGlassNumberField
  min: number
  max: number
  step: number
  unit: string
  title: LiquidGlassKey
  desc: LiquidGlassKey
}[] = [
  { field: 'liquidGlassBase', min: 0, max: 100, step: 1, unit: '%', title: 'lgBaseTitle', desc: 'lgBaseDesc' },
  { field: 'liquidGlassFill', min: 0, max: 60, step: 1, unit: '%', title: 'lgFillTitle', desc: 'lgFillDesc' },
  { field: 'liquidGlassBlur', min: 0, max: 60, step: 1, unit: 'px', title: 'lgBlurTitle', desc: 'lgBlurDesc' },
  { field: 'liquidGlassSaturate', min: 100, max: 300, step: 5, unit: '%', title: 'lgSatTitle', desc: 'lgSatDesc' },
  { field: 'liquidGlassBrightness', min: 80, max: 140, step: 1, unit: '%', title: 'lgBrightTitle', desc: 'lgBrightDesc' },
  { field: 'liquidGlassRefractionHeight', min: 0, max: 48, step: 1, unit: 'px', title: 'lgRhTitle', desc: 'lgRhDesc' },
  { field: 'liquidGlassRefractionAmount', min: 0, max: 40, step: 1, unit: 'px', title: 'lgRaTitle', desc: 'lgRaDesc' },
  { field: 'liquidGlassDispersion', min: 0, max: 10, step: 1, unit: '', title: 'lgDispTitle', desc: 'lgDispDesc' },
  { field: 'liquidGlassRim', min: 0, max: 100, step: 1, unit: '%', title: 'lgRimTitle', desc: 'lgRimDesc' },
  { field: 'liquidGlassSheen', min: 0, max: 100, step: 1, unit: '%', title: 'lgSheenTitle', desc: 'lgSheenDesc' },
  { field: 'liquidGlassSheenSpeed', min: 4, max: 30, step: 1, unit: 's', title: 'lgSpeedTitle', desc: 'lgSpeedDesc' },
  { field: 'liquidGlassRadius', min: 8, max: 40, step: 1, unit: 'px', title: 'lgRadiusTitle', desc: 'lgRadiusDesc' },
  { field: 'liquidGlassShadow', min: 0, max: 100, step: 1, unit: '%', title: 'lgShadowTitle', desc: 'lgShadowDesc' },
]

/** Three display groups: material / edge / light (13 knobs no longer read as a debug table). */
const LG_GROUPS: readonly {
  key: string
  title: LiquidGlassKey
  fields: readonly LiquidGlassNumberField[]
}[] = [
  { key: 'material', title: 'lgGroupMaterial', fields: ['liquidGlassBase', 'liquidGlassFill', 'liquidGlassBlur', 'liquidGlassSaturate', 'liquidGlassBrightness'] },
  { key: 'edge', title: 'lgGroupEdge', fields: ['liquidGlassRefractionHeight', 'liquidGlassRefractionAmount', 'liquidGlassDispersion', 'liquidGlassRadius'] },
  { key: 'light', title: 'lgGroupLight', fields: ['liquidGlassRim', 'liquidGlassSheen', 'liquidGlassSheenSpeed', 'liquidGlassShadow'] },
]

const SLIDER_BY_FIELD = new Map(LG_SLIDERS.map(slider => [slider.field, slider]))

/** Preset label / description locale keys. */
const LG_PRESET_META: Readonly<Record<string, { label: LiquidGlassKey; desc: LiquidGlassKey }>> = {
  clear: { label: 'lgPresetClear', desc: 'lgPresetClearDesc' },
  frosted: { label: 'lgPresetFrosted', desc: 'lgPresetFrostedDesc' },
  thick: { label: 'lgPresetThick', desc: 'lgPresetThickDesc' },
}

/** Render the liquid-glass settings block. */
export function LiquidGlassPanel({
  liquid, setLiquid, previewLiquid, resetLiquid, applyLiquidPreset, t,
}: LiquidGlassPanelProps) {
  const [draft, setDraft] = useState<Record<string, number | boolean>>({})
  const [failed, setFailed] = useState(false)
  const draftRef = useRef(draft)
  draftRef.current = draft
  const timers = useRef<Record<string, number>>({})

  /** Persist through the injected action and surface a rejected write. */
  const persist = (field: string, next: number | boolean): void => {
    Promise.resolve(setLiquid(field, next)).then((ok) => {
      // A later accepted write clears an earlier transient rejection banner.
      setFailed(ok === false)
    }).catch(() => setFailed(true))
  }
  const runBulk = (task: Promise<unknown> | void): void => {
    Promise.resolve(task).then((ok) => {
      setFailed(ok === false)
    }).catch(() => setFailed(true))
  }
  /** Drop every pending debounce + staged override (reset / preset bundle). */
  const clearPending = (): void => {
    for (const timer of Object.values(timers.current)) window.clearTimeout(timer)
    timers.current = {}
    setDraft({})
  }

  useEffect(() => () => {
    // Unmount flush: persist any debounced drag instead of losing it.
    const pending = { ...timers.current }
    timers.current = {}
    for (const [field, timer] of Object.entries(pending)) {
      window.clearTimeout(timer)
      const next = draftRef.current[field]
      if (next !== undefined) void Promise.resolve(setLiquid(field, next)).catch(() => {})
    }
  }, [])

  // External values changed (reset / preset / settings reload): drop stale
  // staged values once the external field matches what was last written.
  useEffect(() => {
    setDraft((current) => {
      let changed = false
      const next = { ...current }
      for (const field of Object.keys(current)) {
        const external = (liquid as Record<string, unknown> | undefined)?.[field]
        if (external === current[field] && !(field in timers.current)) {
          delete next[field]
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [liquid])

  const value = (field: string, fallback: number | boolean): number | boolean => {
    if (field in draft) return draft[field]!
    const current = (liquid as Record<string, unknown> | undefined)?.[field]
    return current === undefined || current === null ? fallback : current as number | boolean
  }
  const push = (field: string, next: number | boolean, immediate = false): void => {
    setDraft((current) => {
      return { ...current, [field]: next }
    })
    previewLiquid(field, next)
    const pending = timers.current[field]
    if (pending !== undefined) window.clearTimeout(pending)
    timers.current[field] = window.setTimeout(() => {
      delete timers.current[field]
      persist(field, next)
    }, immediate ? 0 : 240)
  }
  const enabled = value('liquidGlassEnabled', false) === true
  const row = (className: string, title: LiquidGlassKey, desc: LiquidGlassKey, control: ReactNode, key?: string): ReactElement => (
    <div className={className} key={key}>
      <div className={css.rowText}>
        <div className={css.title}>{t(title)}</div>
        <div className={css.desc}>{t(desc)}</div>
      </div>
      {control}
    </div>
  )
  return (
    <GlassAccordion title={t('lgTitle')} defaultOpen className={css.lgSection}>
      <p className={css.intro}>{t('lgIntro')}</p>
      {failed ? <p className={css.lgError} role="alert">{t('lgSaveFailed')}</p> : null}
      {row(`${css.row} ${css.rowDivider}`, 'lgToggleTitle', 'lgToggleDesc', (
        <DshSwitch
          checked={enabled}
          onChange={next => push('liquidGlassEnabled', next, true)}
          label={t('lgToggleTitle')}
        />
      ))}
      {row(`${css.row} ${css.rowDivider} ${enabled ? '' : css.rowDisabled}`, 'lgPresetTitle', 'lgPresetDesc', (
        <div className={css.presets} role="group" aria-label={t('lgPresetTitle')}>
          {LG_PRESETS.map((preset) => {
            const meta = LG_PRESET_META[preset.id]
            return (
              <GlassButton
                key={preset.id}
                size="sm"
                variant="quiet"
                disabled={!enabled}
                title={t(meta.desc)}
                onClick={() => { clearPending(); runBulk(applyLiquidPreset(preset.id)) }}
              >
                <span className={css.lgSwatch} data-preset={preset.id} aria-hidden />
                {t(meta.label)}
              </GlassButton>
            )
          })}
        </div>
      ))}
      <div className={enabled ? '' : css.lgDim}>
        {LG_GROUPS.map((group) => (
          <div key={group.key} className={css.lgGroup}>
            <div className={css.lgGroupTitle}>{t(group.title)}</div>
            {group.fields.map((field) => {
              const slider = SLIDER_BY_FIELD.get(field)
              if (slider === undefined) return null
              const current = Number(value(slider.field, LG_NUMBERS[slider.field][2]))
              return row(css.lgSliderRow, slider.title, slider.desc, (
                <div className={css.lgControl}>
                  <GlassSlider
                    className={css.lgRange}
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    disabled={!enabled}
                    showValue={false}
                    ariaLabel={t(slider.title)}
                    value={current}
                    onChange={next => push(slider.field, next)}
                  />
                  <span className={css.lgValue}>{current}</span>
                  {slider.unit !== '' ? <span className={css.lgUnit}>{slider.unit}</span> : null}
                </div>
              ), slider.field)
            })}
            {group.key === 'light' ? row(css.lgSliderRow, 'lgDepthTitle', 'lgDepthDesc', (
              <DshSwitch
                checked={value('liquidGlassDepth', true) !== false}
                onChange={next => push('liquidGlassDepth', next, true)}
                label={t('lgDepthTitle')}
                disabled={!enabled}
              />
            ), 'depth') : null}
          </div>
        ))}
        {row(css.lgSliderRow, 'lgSurfacesTitle', 'lgSurfacesDesc', (
          <DshDropdown
            multiple
            label={t('lgSurfacesTitle')}
            values={LG_SURFACES.filter(surface => value(surface.field, surface.defaultOn) === true).map(surface => surface.key)}
            options={LG_SURFACES.map(surface => ({
              id: surface.key,
              label: t(`lgSurface_${surface.key}` as LiquidGlassKey),
            }))}
            onToggle={(key) => {
              const surface = LG_SURFACES.find(entry => entry.key === key)
              if (surface === undefined) return
              push(surface.field, value(surface.field, surface.defaultOn) !== true, true)
            }}
            disabled={!enabled}
            className={css.surfaceSelect}
          />
        ))}
        <p className={css.lgNote}>{t('lgNote')}</p>
      </div>
      {row(`${css.row} ${css.rowDivider}`, 'lgResetTitle', 'lgResetDesc', (
        <HoldButton
          size="sm"
          variant="ghost"
          holdLabel={t('holdToConfirm')}
          onConfirm={() => { clearPending(); runBulk(resetLiquid()) }}
        >
          {t('lgReset')}
        </HoldButton>
      ))}
    </GlassAccordion>
  )
}
