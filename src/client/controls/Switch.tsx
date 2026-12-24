/**
 * Settings-page switch: the reference site's liquid-glass switch
 * (LiquidGlass-Vue GlassSwitch, MIT) — a 137×60 track with a frosted knob that
 * swells into a clear lens while it travels. One control everywhere.
 */
import { GlassSwitch } from './glass/GlassSwitch.tsx'

/** Props for one switch. */
export interface DshSwitchProps {
  /** Current state. */
  checked: boolean
  /** Called with the next state on click / Space / Enter. */
  onChange: (checked: boolean) => void
  /** Accessible name (and hover title). */
  label: string
  /** Dims and disables the control. */
  disabled?: boolean
  /** Extra class for row-specific sizing. */
  className?: string
}

/**
 * Render one glass switch.
 * @param props - state, change callback, label and optional class.
 * @returns the switch button.
 */
export function DshSwitch({
  checked, onChange, label, disabled = false, className,
}: DshSwitchProps) {
  return (
    <GlassSwitch
      checked={checked}
      onChange={onChange}
      ariaLabel={label}
      disabled={disabled}
      size="md"
      className={className}
    />
  )
}
