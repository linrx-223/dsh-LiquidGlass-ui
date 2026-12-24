/** The 外观 settings section: 液态玻璃 + 配色与字体 + 动效, saved live. */

import { useEffect, useMemo, useRef, useState } from 'react'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { AppearanceInjected } from './contract.ts'
import {
  DEFAULT_MOTION_STYLE, DEFAULT_NEW_CHAT_MOTION_STYLE, DEFAULT_SIDEBAR_MOTION_STYLE,
  MOTION_PRESETS, isMotionPresetId,
  type MotionPresetConfig, type MotionPresetId, type UiCustomSection,
} from '../../shared.ts'
import { DEFAULTS } from '../config.ts'
import { PRESETS } from '../presets.ts'
import { FONT_PRESETS, resolveFontPreset } from '../font-presets.ts'
import { LG_FIELDS } from '../liquid-glass/fields.ts'
import { AppearanceSelect } from './AppearanceSelect.tsx'
import { LiquidGlassPanel } from './LiquidGlassPanel.tsx'
import { DshSwitch } from '../controls/Switch.tsx'
import { GlassSlider } from '../controls/glass/GlassSlider.tsx'
import { GlassButton, GlassCard, GlassSegmented, type GlassSegmentOption } from '../controls/glass/GlassPrimitives.tsx'
import { useDebouncedWrites } from './useDebouncedWrites.ts'
import css from './AppearanceSection.module.css'

/** Props the renderer binds for the section. */
export type AppearanceSectionProps =
  PropsRuntime<'settings.section'>
  & PropsLocale<'ui-custom.appearance'>
  & InjectFace<AppearanceInjected>

/** Fields the footer 恢复默认 unsets (motion keeps its own switch). */
const RESET_FIELDS: readonly string[] = [
  'accent', 'fontFamily', 'codeFontFamily', 'fontScale',
  ...LG_FIELDS,
]

type MotionChoice = MotionPresetId | 'custom'

/** Whether the section's motion values match one curated preset (master switch excluded). */
function matchesMotion(section: UiCustomSection | undefined, config: MotionPresetConfig): boolean {
  if (section === undefined) return false
  return (section.motionStyle ?? DEFAULT_MOTION_STYLE) === config.motionStyle
    && (section.sidebarMotionStyle ?? DEFAULT_SIDEBAR_MOTION_STYLE) === config.sidebarMotionStyle
    && (section.sidebarMotionEnabled ?? true) === config.sidebarMotionEnabled
    && (section.selectionMotionEnabled ?? true) === config.selectionMotionEnabled
    && (section.newChatMotionEnabled ?? true) === config.newChatMotionEnabled
    && (section.newChatMotionStyle ?? DEFAULT_NEW_CHAT_MOTION_STYLE) === config.newChatMotionStyle
    && (section.settingsMotionEnabled ?? true) === config.settingsMotionEnabled
}

const MOTION_DESC: Readonly<Record<MotionPresetId, 'motionStandardDesc' | 'motionSoftDesc' | 'motionVividDesc'>> = {
  standard: 'motionStandardDesc',
  soft: 'motionSoftDesc',
  vivid: 'motionVividDesc',
}

/**
 * Render the appearance section content.
 * @param props - composed slot props + injected scope actions.
 * @returns the section element tree.
 */
export function AppearanceSection({
  t, useSettings, setField, setFields, unsetFields, previewField, setLiquid, previewLiquid, motionAvailable,
}: AppearanceSectionProps) {
  const snapshot = useSettings((value) => value)
  const section = snapshot?.value
  const writable = snapshot?.writable !== false
  const [writeError, setWriteError] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  const [confirmReset, setConfirmReset] = useState(false)
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => {
    if (resetTimer.current !== undefined) window.clearTimeout(resetTimer.current)
  }, [])

  /** Track one immediate write's outcome (false = rejected). */
  const runWrite = (task: Promise<unknown> | void): void => {
    Promise.resolve(task).then((ok) => { setWriteError(ok === false) }).catch(() => { setWriteError(true) })
  }

  const accent = section?.accent ?? DEFAULTS.accent
  const fontScale = section?.fontScale ?? DEFAULTS.fontScale
  const themeValues = useMemo(() => ({ accent, fontScale }), [accent, fontScale])
  const themeWrites = useDebouncedWrites({
    values: themeValues,
    persist: setField,
    preview: previewField,
    onResult: (ok) => { setWriteError(!ok) },
  })

  const fontFamily = section?.fontFamily ?? ''
  const codeFontFamily = section?.codeFontFamily ?? ''
  const fontPreset = FONT_PRESETS.find((preset) => preset.uiFont === fontFamily && preset.codeFont === codeFontFamily)
  const fontOptionRows = useMemo(() => [
    ...FONT_PRESETS.map((preset) => ({ id: preset.id, label: t(preset.nameKey) })),
    { id: '__custom__', label: t('fontCustom') },
  ], [t])

  const motionOn = section?.motionEnabled ?? true
  const activeMotion = MOTION_PRESETS.find((preset) => matchesMotion(section, preset.config))?.id
  const motionOptions = useMemo<readonly GlassSegmentOption<MotionChoice>[]>(() => [
    { value: 'standard', label: t('motionStandard'), disabled: !motionOn || !writable },
    { value: 'soft', label: t('motionSoft'), disabled: !motionOn || !writable },
    { value: 'vivid', label: t('motionVivid'), disabled: !motionOn || !writable },
  ], [motionOn, writable, t])

  const handleAccentSwatch = (hex: string): void => {
    themeWrites.discard('accent')
    runWrite(setField('accent', hex))
  }

  const handleFontPreset = (id: string): void => {
    if (id === '__custom__') return
    const fields = resolveFontPreset(id)
    runWrite(setFields([
      ['fontFamily', fields.fontFamily ?? ''],
      ['codeFontFamily', fields.codeFontFamily ?? ''],
    ]))
  }

  const handleMotionStyle = (choice: MotionChoice): void => {
    if (!isMotionPresetId(choice)) return
    const preset = MOTION_PRESETS.find((entry) => entry.id === choice)
    if (preset === undefined) return
    runWrite(setFields([
      ['motionEnabled', true],
      ['motionStyle', preset.config.motionStyle],
      ['sidebarMotionEnabled', preset.config.sidebarMotionEnabled],
      ['sidebarMotionStyle', preset.config.sidebarMotionStyle],
      ['selectionMotionEnabled', preset.config.selectionMotionEnabled],
      ['newChatMotionEnabled', preset.config.newChatMotionEnabled],
      ['newChatMotionStyle', preset.config.newChatMotionStyle],
      ['settingsMotionEnabled', preset.config.settingsMotionEnabled],
    ]))
  }

  const handleReset = (): void => {
    if (!confirmReset) {
      setConfirmReset(true)
      resetTimer.current = window.setTimeout(() => { setConfirmReset(false) }, 3000)
      return
    }
    if (resetTimer.current !== undefined) window.clearTimeout(resetTimer.current)
    setConfirmReset(false)
    themeWrites.clear()
    setResetSignal((value) => value + 1)
    runWrite(unsetFields(RESET_FIELDS))
  }

  const shownAccent = themeWrites.valueOf('accent', DEFAULTS.accent)
  const shownFontScale = themeWrites.valueOf('fontScale', DEFAULTS.fontScale)
  const activeFontPreset = FONT_PRESETS.find((preset) => preset.id === (fontPreset?.id ?? '__custom__'))

  return (
    <div className={css.section}>
      <h2 className={css.heading}>{t('title')}</h2>
      <p className={css.intro}>{t('intro')}</p>
      {writeError ? <p className={css.writeError} role="alert">{t('writeFailed')}</p> : null}

      <LiquidGlassPanel
        liquid={section}
        setLiquid={setLiquid}
        previewLiquid={previewLiquid}
        writable={writable}
        onResult={(ok) => { setWriteError(!ok) }}
        resetSignal={resetSignal}
        t={t}
      />

      <GlassCard className={css.card}>
        <h3 className={css.cardTitle}>{t('paletteTitle')}</h3>

        <div className={css.fieldRow}>
          <div className={css.fieldHead}>
            <span className={css.label}>{t('accent')}</span>
            <span className={css.valueText}>{shownAccent}</span>
          </div>
          <div className={css.accentRow}>
            <div className={css.swatches} role="group" aria-label={t('accent')}>
              {PRESETS.map((preset) => {
                const active = shownAccent.toLowerCase() === preset.accent.toLowerCase()
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={active ? `${css.swatch} ${css.swatchActive}` : css.swatch}
                    style={{ background: preset.accent }}
                    title={t(preset.nameKey)}
                    aria-label={t(preset.nameKey)}
                    aria-pressed={active}
                    disabled={!writable}
                    onClick={() => { handleAccentSwatch(preset.accent) }}
                  />
                )
              })}
            </div>
            <label className={css.colorPick} title={t('accentCustom')}>
              <input
                type="color"
                className={css.colorInput}
                value={shownAccent}
                disabled={!writable}
                aria-label={t('accentCustom')}
                onChange={(event) => { themeWrites.push('accent', event.target.value) }}
              />
              <span className={css.colorPickLabel}>{t('accentCustom')}</span>
            </label>
          </div>
        </div>

        <div className={css.fieldRow}>
          <label className={css.label} htmlFor="appearance-fontPreset">{t('fontPreset')}</label>
          <AppearanceSelect
            id="appearance-fontPreset"
            label={t('fontPreset')}
            value={fontPreset?.id ?? '__custom__'}
            disabled={!writable}
            options={fontOptionRows}
            onSelect={handleFontPreset}
          />
          <p className={css.hint}>
            {activeFontPreset !== undefined ? t(activeFontPreset.descriptionKey) : t('fontPresetHint')}
          </p>
        </div>

        <div className={css.fieldRow}>
          <GlassSlider
            id="appearance-fontScale"
            label={t('fontScale')}
            value={shownFontScale}
            min={0.9}
            max={1.1}
            step={0.05}
            disabled={!writable}
            showValue
            formatValue={(value) => `×${value.toFixed(2)}`}
            ariaLabel={t('fontScale')}
            onChange={(next) => { themeWrites.push('fontScale', next) }}
          />
          <p className={css.hint}>{t('fontScaleHint')}</p>
        </div>
      </GlassCard>

      {motionAvailable ? (
        <GlassCard className={css.card}>
          <div>
            <h3 className={css.cardTitle}>{t('motionTitle')}</h3>
            <p className={css.cardDesc}>{t('motionIntro')}</p>
          </div>

          <div className={css.switchRow}>
            <div>
              <div className={css.rowTitle}>{t('motionToggleTitle')}</div>
              <div className={css.rowDesc}>{t('motionToggleDesc')}</div>
            </div>
            <DshSwitch
              checked={motionOn}
              disabled={!writable}
              onChange={(next) => { runWrite(setField('motionEnabled', next)) }}
              label={t('motionToggleTitle')}
            />
          </div>

          <div className={css.fieldRow}>
            <span className={css.label}>{t('motionStyleTitle')}</span>
            <GlassSegmented
              options={motionOptions}
              value={activeMotion ?? 'custom'}
              onChange={handleMotionStyle}
              label={t('motionStyleTitle')}
              className={css.segmented}
            />
            {activeMotion !== undefined ? <p className={css.hint}>{t(MOTION_DESC[activeMotion])}</p> : null}
          </div>
        </GlassCard>
      ) : null}

      <div className={css.footer}>
        <GlassButton
          variant="ghost"
          size="sm"
          disabled={!writable}
          onClick={handleReset}
        >
          {confirmReset ? t('resetConfirm') : t('reset')}
        </GlassButton>
      </div>
    </div>
  )
}
