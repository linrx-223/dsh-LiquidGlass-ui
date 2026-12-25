/**
 * The 液态玻璃 card of the appearance page: master switch, one 通透度 slider
 * and a collapsed 高级调节 disclosure (blur, refraction, radius, shadow and
 * the five surfaces). Slider drags preview through `previewLiquid` (CSS
 * variables only) and persist through `setLiquid` after a short debounce, so
 * dragging stays smooth and the remote settings service is not spammed.
 */
import { useEffect, useMemo, useState, type ReactElement } from 'react'
import {
  LG_NUMBERS, LG_SURFACES,
  type LiquidGlassConfig, type LiquidGlassMaterial, type LiquidGlassNumberField,
} from '../liquid-glass/fields.ts'
import type { LiquidGlassKey } from './appearance-locales.ts'
import { DshSwitch } from '../controls/Switch.tsx'
import { GlassSlider } from '../controls/glass/GlassSlider.tsx'
import { GlassCard, GlassSegmented, type GlassSegmentOption } from '../controls/glass/GlassPrimitives.tsx'
import { useDebouncedWrites } from './useDebouncedWrites.ts'
import css from './LiquidGlassPanel.module.css'

/** Props supplied by the appearance section (the scope actions live in index.ts). */
export interface LiquidGlassPanelProps {
  /** The live settings value (material fields included). */
  liquid: Partial<LiquidGlassConfig> | undefined
  /** Persist one material field; resolves false when the Host rejected it. */
  setLiquid: (field: string, value: boolean | number) => Promise<unknown> | void
  /** Preview one material field without persisting it. */
  previewLiquid: (field: string, value: boolean | number) => void
  /** False while the settings document is read-only. */
  writable: boolean
  /** Called after each write settles (false = rejected). */
  onResult: (ok: boolean) => void
  /** Incremented by the page reset to cancel staged drafts/timers. */
  resetSignal?: number
  /** The appearance section's translator. */
  t: (key: LiquidGlassKey) => string
}

interface SliderSpec {
  field: LiquidGlassNumberField
  title: LiquidGlassKey
  desc?: LiquidGlassKey
  min: number
  max: number
  step: number
  unit: string
}

const TRANSPARENCY: SliderSpec = {
  field: 'liquidGlassBase',
  title: 'lgTransparencyTitle',
  desc: 'lgTransparencyDesc',
  min: LG_NUMBERS.liquidGlassBase[0],
  max: LG_NUMBERS.liquidGlassBase[1],
  step: 1,
  unit: '%',
}

const ADVANCED_SLIDERS: readonly SliderSpec[] = [
  { field: 'liquidGlassBlur', title: 'lgBlurTitle', desc: 'lgBlurDesc', min: LG_NUMBERS.liquidGlassBlur[0], max: LG_NUMBERS.liquidGlassBlur[1], step: 1, unit: 'px' },
  { field: 'liquidGlassRefractionAmount', title: 'lgRefractionTitle', desc: 'lgRefractionDesc', min: LG_NUMBERS.liquidGlassRefractionAmount[0], max: LG_NUMBERS.liquidGlassRefractionAmount[1], step: 1, unit: '' },
  { field: 'liquidGlassRadius', title: 'lgRadiusTitle', desc: 'lgRadiusDesc', min: LG_NUMBERS.liquidGlassRadius[0], max: LG_NUMBERS.liquidGlassRadius[1], step: 1, unit: 'px' },
  { field: 'liquidGlassShadow', title: 'lgShadowTitle', desc: 'lgShadowDesc', min: LG_NUMBERS.liquidGlassShadow[0], max: LG_NUMBERS.liquidGlassShadow[1], step: 1, unit: '%' },
]

const EMPTY: Partial<LiquidGlassConfig> = {}

/** The 玻璃材质 switch order matches the reference home page: 磨砂 / 液态 / 混合. */
const MATERIAL_ORDER: readonly LiquidGlassMaterial[] = ['frosted', 'liquid', 'hybrid']
const MATERIAL_LABEL: Readonly<Record<LiquidGlassMaterial, LiquidGlassKey>> = {
  liquid: 'lgMaterialLiquid',
  frosted: 'lgMaterialFrosted',
  hybrid: 'lgMaterialHybrid',
}

/** Render the liquid-glass settings card. */
export function LiquidGlassPanel({
  liquid, setLiquid, previewLiquid, writable, onResult, resetSignal = 0, t,
}: LiquidGlassPanelProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const values = useMemo(() => (liquid ?? EMPTY) as Record<string, unknown>, [liquid])
  const writes = useDebouncedWrites({
    values,
    persist: (field, next) => setLiquid(field, next as boolean | number),
    preview: (field, next) => { previewLiquid(field, next as boolean | number) },
    onResult,
  })
  // Page reset: cancel any staged drag/timer so it cannot overwrite defaults.
  useEffect(() => { writes.clear() }, [resetSignal])
  const enabled = writes.valueOf<boolean>('liquidGlassEnabled', false) === true
  const active = enabled && writable
  const material = writes.valueOf<LiquidGlassMaterial>('liquidGlassMaterial', 'liquid')
  const materialOptions: readonly GlassSegmentOption<LiquidGlassMaterial>[] = MATERIAL_ORDER.map(value => ({
    value,
    label: t(MATERIAL_LABEL[value]),
    disabled: !active,
  }))

  const slider = (spec: SliderSpec): ReactElement => {
    const fallback = LG_NUMBERS[spec.field][2]
    const value = Number(writes.valueOf(spec.field, fallback))
    return (
      <div key={spec.field} className={css.sliderRow}>
        <GlassSlider
          id={`lg-${spec.field}`}
          label={t(spec.title)}
          value={value}
          min={spec.min}
          max={spec.max}
          step={spec.step}
          disabled={!active}
          showValue
          formatValue={(next) => `${next}${spec.unit}`}
          ariaLabel={t(spec.title)}
          onChange={(next) => writes.push(spec.field, next)}
        />
        {spec.desc !== undefined ? <p className={css.hint}>{t(spec.desc)}</p> : null}
      </div>
    )
  }

  return (
    <GlassCard className={css.card}>
      <div>
        <h3 className={css.cardTitle}>{t('lgTitle')}</h3>
        <p className={css.cardDesc}>{t('lgIntro')}</p>
      </div>

      <div className={css.switchRow}>
        <div className={css.rowText}>
          <div className={css.rowTitle}>{t('lgToggleTitle')}</div>
          <div className={css.rowDesc}>{t('lgToggleDesc')}</div>
        </div>
        <DshSwitch
          checked={enabled}
          disabled={!writable}
          onChange={(next) => writes.push('liquidGlassEnabled', next, true)}
          label={t('lgToggleTitle')}
        />
      </div>

      <div className={enabled ? css.controls : `${css.controls} ${css.dim}`}>
        <div className={css.materialRow}>
          <div className={css.rowTitle}>{t('lgMaterialTitle')}</div>
          <p className={css.hint}>{t('lgMaterialDesc')}</p>
          <GlassSegmented
            options={materialOptions}
            value={material}
            onChange={(next) => { writes.push('liquidGlassMaterial', next, true) }}
            label={t('lgMaterialTitle')}
            className={css.materialSegmented}
          />
        </div>

        <div className={css.transparency}>
          {slider(TRANSPARENCY)}
          <div className={css.scaleEnds} aria-hidden="true">
            <span>{t('lgTransparencySolid')}</span>
            <span>{t('lgTransparencyClear')}</span>
          </div>
        </div>

        <button
          type="button"
          className={css.advancedToggle}
          aria-expanded={advancedOpen}
          aria-controls="lg-advanced"
          disabled={!active}
          onClick={() => { setAdvancedOpen((open) => !open) }}
        >
          <span>{t('lgAdvanced')}</span>
          <svg
            className={advancedOpen ? `${css.chevron} ${css.chevronOpen}` : css.chevron}
            width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"
          >
            <path d="M4 6.5 8 10.5 12 6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {advancedOpen ? (
          <div id="lg-advanced" className={css.advancedBody}>
            {ADVANCED_SLIDERS.map(slider)}
            <div className={css.surfaces}>
              <div className={css.rowTitle}>{t('lgSurfacesTitle')}</div>
              <p className={css.hint}>{t('lgSurfacesDesc')}</p>
              <div className={css.surfacePills} role="group" aria-label={t('lgSurfacesTitle')}>
                {LG_SURFACES.map((surface) => {
                  const on = writes.valueOf<boolean>(surface.field, surface.defaultOn) === true
                  return (
                    <button
                      key={surface.key}
                      type="button"
                      className={on ? `${css.pill} ${css.pillOn}` : css.pill}
                      aria-pressed={on}
                      disabled={!active}
                      onClick={() => { writes.push(surface.field, !on, true) }}
                    >
                      {t(`lgSurface_${surface.key}` as LiquidGlassKey)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </GlassCard>
  )
}
