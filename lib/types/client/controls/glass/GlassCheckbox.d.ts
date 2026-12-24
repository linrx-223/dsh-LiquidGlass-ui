declare const BOX_SIZES: {
    readonly sm: 18;
    readonly md: 22;
    readonly lg: 28;
};
export interface GlassCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    description?: string;
    shape?: 'rounded' | 'circle';
    size?: keyof typeof BOX_SIZES;
    disabled?: boolean;
    /** Form-field hooks (reference API parity; the control is a role=checkbox button). */
    required?: boolean;
    name?: string;
    /** Mixed state: shows a dash while keeping the checked fill. */
    indeterminate?: boolean;
    /** Cap swell factor (default 1.18, reference `swell`). */
    swell?: number;
    /** Force a glass theme; omitted follows the shell (body[data-ds-dark-theme]). */
    theme?: 'light' | 'dark';
    color?: string;
    className?: string;
}
/**
 * Render one reference glass checkbox.
 * @param props - state, change callback and shape.
 * @returns the checkbox button.
 */
export declare function GlassCheckbox({ checked, onChange, label, description, shape, size, disabled, required, name, indeterminate, swell, theme: themeOverride, color, className, }: GlassCheckboxProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=GlassCheckbox.d.ts.map