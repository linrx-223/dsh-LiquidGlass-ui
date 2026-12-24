/**
 * Nine-state thinking-orb showcase for the motion settings: one large preview
 * pill above a 3×3 grid of phase buttons (mirrors the reference demo).
 */
import { useState } from 'react'
import { GlassThinkingOrbs } from '../controls/glass/GlassThinkingOrbs.tsx'
import { ORB_LABELS, orbLanguage } from '../controls/glass/orb-phases.ts'
import { THINKING_ORB_STATES, type ThinkingOrbState } from '../controls/glass/thinking-orbs.ts'
import css from './OrbShowcase.module.css'

export interface OrbShowcaseProps {
  /** Accessible name for the phase-button group. */
  groupLabel: string
  /** Phase shown in the large pill before the user picks one. */
  initial?: ThinkingOrbState
}

/** Large preview pill + clickable grid covering all nine orb states. */
export function OrbShowcase({ groupLabel, initial = 'thinking' }: OrbShowcaseProps) {
  const [state, setState] = useState<ThinkingOrbState>(initial)
  const labels = ORB_LABELS[orbLanguage()]

  return (
    <div className={css.showcase}>
      <div className={css.stage}>
        <GlassThinkingOrbs state={state} size={60} label={`${labels[state]}…`} />
      </div>
      <div className={css.options} role="group" aria-label={groupLabel}>
        {THINKING_ORB_STATES.map((key) => (
          <button
            key={key}
            type="button"
            className={css.option}
            aria-pressed={key === state}
            onClick={() => setState(key)}
          >
            <GlassThinkingOrbs state={key} size={24} aria-hidden />
            {labels[key]}
          </button>
        ))}
      </div>
    </div>
  )
}
