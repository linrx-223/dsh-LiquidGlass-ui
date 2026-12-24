import { jsx as _jsx } from "react/jsx-runtime";
/**
 * Settings-page switch: the reference site's liquid-glass switch
 * (LiquidGlass-Vue GlassSwitch, MIT) — a 137×60 track with a frosted knob that
 * swells into a clear lens while it travels. One control everywhere.
 */
import { GlassSwitch } from "./glass/GlassSwitch.js";
/**
 * Render one glass switch.
 * @param props - state, change callback, label and optional class.
 * @returns the switch button.
 */
export function DshSwitch({ checked, onChange, label, disabled = false, className, }) {
    return (_jsx(GlassSwitch, { checked: checked, onChange: onChange, ariaLabel: label, disabled: disabled, size: "md", className: className }));
}
//# sourceMappingURL=Switch.js.map