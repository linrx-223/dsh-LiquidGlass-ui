/**
 * Hold-to-confirm button (the reference kit's Slide to Confirm, reduced to a
 * press-and-hold): the destructive action fires only after the button has
 * been held for `holdMs`; releasing early, leaving, cancelling or blurring
 * cancels. Works with pointer/touch and keyboard (Space / Enter held down).
 */
import {
  useCallback, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent, type ReactNode,
} from 'react'
import { GlassButton, type GlassButtonVariant } from './GlassPrimitives.tsx'
import css from './HoldButton.module.css'

export interface HoldButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  /** Fired once the button has been held for the full duration. */
  onConfirm: () => void
  /** Hold duration in ms (default 650). */
  holdMs?: number
  /** Hint shown as a tooltip and read out by assistive tech. */
  holdLabel?: string
  /** Glass button variant when rendered as a glass button. */
  variant?: GlassButtonVariant
  /** Glass button size when rendered as a glass button. */
  size?: 'sm' | 'md'
  /** Render the bare host button (keeps the caller's own classes, e.g. the preset remove ✕). */
  plain?: boolean
  children: ReactNode
}

/**
 * One button that fires `onConfirm` after a sustained press or key hold.
 * @param props - see HoldButtonProps.
 * @returns the button element.
 */
export function HoldButton({
  onConfirm, holdMs = 650, holdLabel, variant = 'ghost', size = 'sm', plain = false,
  className, disabled, children, style, title, 'aria-describedby': describedBy, ...rest
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const confirmed = useRef(false)
  const hintId = useId()

  const cancel = useCallback((): void => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current)
      timer.current = undefined
    }
    setHolding(false)
  }, [])

  const start = useCallback((): void => {
    if (disabled === true || timer.current !== undefined) return
    confirmed.current = false
    setHolding(true)
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      confirmed.current = true
      setHolding(false)
      onConfirm()
    }, holdMs)
  }, [disabled, holdMs, onConfirm])

  useEffect(() => () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current)
  }, [])

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0 || disabled === true) return
    start()
  }
  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (!event.repeat) start()
  }
  const onKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (confirmed.current) {
      confirmed.current = false
      return
    }
    cancel()
  }

  const content = (
    <>
      <span className={css.label}>{children}</span>
      <span className={css.progress} aria-hidden="true" />
    </>
  )
  const triggerProps = {
    ...rest,
    type: rest.type ?? 'button',
    disabled,
    className: [css.hold, className ?? ''].filter(Boolean).join(' '),
    style: { ...style, ['--dsu-hold-ms' as string]: `${holdMs}ms` } as CSSProperties,
    'data-holding': holding ? '1' : undefined,
    title: holdLabel ?? title,
    'aria-describedby': holdLabel !== undefined ? hintId : describedBy,
    onClick: (event: ReactMouseEvent<HTMLButtonElement>) => { event.preventDefault() },
    onPointerDown,
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onContextMenu: cancel,
    onKeyDown,
    onKeyUp,
    onBlur: cancel,
  }
  if (plain) return (
    <>
      <button {...triggerProps}>{content}</button>
      {holdLabel !== undefined ? <span id={hintId} className={css.hint}>{holdLabel}</span> : null}
    </>
  )
  return (
    <>
      <GlassButton {...triggerProps} variant={variant} size={size}>{content}</GlassButton>
      {holdLabel !== undefined ? <span id={hintId} className={css.hint}>{holdLabel}</span> : null}
    </>
  )
}
