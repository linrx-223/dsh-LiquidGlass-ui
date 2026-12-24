/**
 * React port of LiquidGlass-Vue's `GlassThinkingOrbs.vue` (MIT): a canvas
 * particle orb + optional glass capsule label driven by one of nine Agent
 * phases. Dependencies on the reference site's Vue runtime and its WebGL
 * `GlassLayer` are replaced by React hooks and a CSS glass capsule (the DSH
 * WebGL engine only skins host surfaces, not free-standing pills).
 */
import { useEffect, useRef, type CSSProperties } from 'react'
import { createOrbRenderer, scheduleOrb, type ThinkingOrbState } from './thinking-orbs.ts'
import { ORB_LABELS, orbLanguage } from './orb-phases.ts'
import css from './ThinkingOrbs.module.css'

export type { ThinkingOrbState } from './thinking-orbs.ts'

export interface GlassThinkingOrbsProps {
  /** Agent phase; defaults to `thinking`. */
  state?: ThinkingOrbState
  /** Diameter in CSS px (clamped 12–256); defaults to 40. */
  size?: number
  /** Particle color; defaults to the inherited text color. */
  color?: string
  /** Playback speed multiplier (1 = normal, 0 = paused). */
  speed?: number
  /** Optional label; when present the orb sits in a glass capsule. */
  label?: string
  /** Capsule tint strength, 0–1 (default 0.6). */
  tint?: number
  /** Accepted for API parity with the reference component (CSS capsule always samples live). */
  live?: boolean
  /** Text light sweep; defaults to on. */
  shimmer?: boolean
  /** Freeze both the particles and the label sweep. */
  paused?: boolean
  /** Hide the orb from assistive tech (decorative previews beside a text label). */
  'aria-hidden'?: boolean
  className?: string
}

/**
 * Render one thinking orb.
 * @param props - phase, size, color, motion and capsule options.
 */
export function GlassThinkingOrbs({
  state = 'thinking', size = 40, color, speed = 1, label, tint = 0.6,
  live: _live, shimmer = true, paused = false, 'aria-hidden': ariaHidden, className,
}: GlassThinkingOrbsProps) {
  const diameter = Math.max(12, Math.min(256, size))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const drawRef = useRef<ReturnType<typeof createOrbRenderer> | undefined>(undefined)
  const refreshRef = useRef<() => void>(() => {})
  const timeRef = useRef(0)
  const lastRef = useRef(0)
  const sweepingRef = useRef(false)
  const visibleRef = useRef(true)
  const propsRef = useRef({ state, speed, paused, shimmer, label })
  propsRef.current = { state, speed, paused, shimmer, label }

  // Rebuild the renderer only when the pixel diameter changes; keep phase
  // changes on the same renderer so the particles morph instead of restarting.
  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (canvas === null || context === null || context === undefined) return
    canvas.width = canvas.height = Math.round(diameter * Math.min(3, Math.max(2, window.devicePixelRatio || 1)))
    drawRef.current = createOrbRenderer(context, diameter)

    const motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined
    let observer: IntersectionObserver | undefined

    const tick = (now: number): void => {
      const current = propsRef.current
      const delta = Math.max(0, Math.min(.08, (now - lastRef.current) / 1000))
      lastRef.current = now
      timeRef.current += delta * current.speed
      drawRef.current?.(current.state, timeRef.current, delta, false)
      // Sync the highlight to particle paints, including the rest at the end of each sweep.
      if (current.shimmer && textRef.current !== null) {
        const progress = Math.min(1, (timeRef.current % 2.2) / (2.2 * .78))
        if (progress < 1 || sweepingRef.current) {
          textRef.current.style.backgroundPositionX = `${(100 * (1 - progress)).toFixed(2)}%`
        }
        sweepingRef.current = progress < 1
      }
    }

    const refresh = (): void => {
      const current = propsRef.current
      const still = current.paused || current.speed <= 0 || motion?.matches === true
      const shown = visibleRef.current && !document.hidden
      scheduleOrb(tick, shown && !still)
      if (!shown) return
      context.fillStyle = context.strokeStyle = getComputedStyle(canvas).color
      lastRef.current = performance.now()
      // A static frame (paused / reduced motion / parked) paints once right away.
      if (still) drawRef.current?.(current.state, timeRef.current, 0, true)
    }
    refreshRef.current = refresh

    motion?.addEventListener('change', refresh)
    document.addEventListener('visibilitychange', refresh)
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => {
        visibleRef.current = entry?.isIntersecting ?? true
        refresh()
      })
      observer.observe(canvas)
    }
    refresh()

    return () => {
      observer?.disconnect()
      motion?.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
      scheduleOrb(tick, false)
      drawRef.current = undefined
      refreshRef.current = () => {}
    }
  }, [diameter])

  // Phase / ink / speed / label changes refresh the ink and ticker without
  // rebuilding the renderer (the renderer morphs between phases).
  useEffect(() => {
    refreshRef.current()
  }, [state, color, speed, paused, shimmer, label])

  const stateName = ORB_LABELS[orbLanguage()][state]
  const pillStyle = { '--orb-tint': tint } as CSSProperties
  const statusProps = ariaHidden === true
    ? { 'aria-hidden': true as const }
    : { role: 'status' as const, 'aria-atomic': true as const }

  return (
    <span
      className={[css.orb, label !== undefined && label !== '' ? css.pill : '', className].filter(Boolean).join(' ')}
      style={label !== undefined && label !== '' ? pillStyle : undefined}
      {...statusProps}
    >
      <canvas
        ref={canvasRef}
        className={css.canvas}
        aria-hidden="true"
        style={{ width: diameter, height: diameter, color }}
      />
      {label !== undefined && label !== '' ? (
        <span
          ref={textRef}
          className={shimmer && !paused && speed > 0 && visibleRef.current ? css.shimmer : undefined}
        >
          {label}
        </span>
      ) : ariaHidden === true ? null : (
        <span className={css.stateName}>{stateName}</span>
      )}
    </span>
  )
}
