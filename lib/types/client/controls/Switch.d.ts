/** Props for one switch. */
export interface DshSwitchProps {
    /** Current state. */
    checked: boolean;
    /** Called with the next state on click / Space / Enter. */
    onChange: (checked: boolean) => void;
    /** Accessible name (and hover title). */
    label: string;
    /** Dims and disables the control. */
    disabled?: boolean;
    /** Extra class for row-specific sizing. */
    className?: string;
}
/**
 * Render one glass switch.
 * @param props - state, change callback, label and optional class.
 * @returns the switch button.
 */
export declare function DshSwitch({ checked, onChange, label, disabled, className, }: DshSwitchProps): import("react").JSX.Element;
//# sourceMappingURL=Switch.d.ts.map