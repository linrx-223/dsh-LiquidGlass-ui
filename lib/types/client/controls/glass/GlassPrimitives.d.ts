/**
 * CSS-side members of the reference glass kit (LiquidGlass-Vue, MIT): the
 * tinted-glass button, segmented control, input, card, badge, accordion and
 * toast. The canvas controls (switch / checkbox / slider) live in their own
 * files; these share the site's tint, rim and spring motion without a lens.
 */
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
export type GlassButtonVariant = 'default' | 'primary' | 'quiet' | 'ghost' | 'danger';
export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: GlassButtonVariant;
    size?: 'sm' | 'md';
    /** Square 32/28px trigger with only an icon. */
    iconOnly?: boolean;
}
/**
 * Render one tinted-glass button.
 * @param props - variant, size, icon-only flag and native button props.
 * @returns the button.
 */
export declare function GlassButton({ variant, size, iconOnly, className, type, ...rest }: GlassButtonProps): import("react").JSX.Element;
export interface GlassSegmentOption<T extends string> {
    value: T;
    label: ReactNode;
    disabled?: boolean;
}
export interface GlassSegmentedProps<T extends string> {
    options: readonly GlassSegmentOption<T>[];
    value: T;
    onChange: (value: T) => void;
    label: string;
    className?: string;
    /** Id per item (keeps a `aria-labelledby` panel working). */
    idOf?: (value: T) => string;
    /** Panel the tabs control. */
    panelId?: string;
}
/**
 * Render a segmented control with a sliding glass highlight.
 * @param props - options, current value and callback.
 * @returns the segmented control.
 */
export declare function GlassSegmented<T extends string>({ options, value, onChange, label, className, idOf, panelId, }: GlassSegmentedProps<T>): import("react").JSX.Element;
export interface GlassInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
    /** Show the site's clear droplet when the field has a value. */
    clearable?: boolean;
    /** Accessible name for that droplet. */
    clearLabel?: string;
    /** `sm` is DSH's 32px control height (the site's own sm); `md` is 40px. */
    size?: 'sm' | 'md';
    /** Optional leading icon/text. */
    leading?: ReactNode;
}
/**
 * A reference-glass text field (GlassInput sm/md): a pill body with an inset
 * top highlight, a focus ring on the whole field and the site's clear
 * droplet. DSH uses the site's 32px `sm` tier so settings rows keep their
 * height.
 */
export declare const GlassInput: import("react").ForwardRefExoticComponent<GlassInputProps & import("react").RefAttributes<HTMLInputElement>>;
export interface GlassSearchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
    /** Accessible name for the clear droplet. */
    clearLabel?: string;
    /** `sm` is DSH's 32px control height; `md` is 40px. */
    size?: 'sm' | 'md';
    /** Called after the droplet empties the field. */
    onClear?: () => void;
    /** Optional key hint rendered on the right (e.g. ⌘K). */
    shortcut?: string;
}
/**
 * The reference glass search field (GlassSearch at DSH scale): a magnifier, a
 * transparent native search input, the site's clear droplet and an optional
 * keycap hint. Shares the pill body/focus ring with {@link GlassInput}.
 */
export declare const GlassSearch: import("react").ForwardRefExoticComponent<GlassSearchProps & import("react").RefAttributes<HTMLInputElement>>;
export interface GlassSelectTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /** Visible current label ('' renders a non-breaking space like `<select>`). */
    text: string;
    open?: boolean;
    /** `sm` matches the marketplace toolbar's 28px controls. */
    size?: 'md' | 'sm';
    /** Render the text in the placeholder ink. */
    placeholder?: boolean;
}
/**
 * The reference glass select trigger (GlassSelect, adapted to DSH's 32px
 * control height): a glass pill, a muted chevron that turns on open, and the
 * accent focus ring. The popup stays the host's glass Menu.
 */
export declare const GlassSelectTrigger: import("react").ForwardRefExoticComponent<GlassSelectTriggerProps & import("react").RefAttributes<HTMLButtonElement>>;
export interface GlassSelectOption {
    id: string;
    label: string;
    /** Optional leading glyph. */
    icon?: ReactNode;
    disabled?: boolean;
}
/** The kit's two tempos: `quick` shortens open/close/stagger without changing shape. */
export type GlassTempo = 'default' | 'quick';
export interface GlassSelectProps {
    /** Field label: accessible name for the trigger and the popup list; rendered visibly when `showLabel`. */
    label: string;
    /** Current value (single-select). */
    value?: string;
    /** Current values (multiple). */
    values?: readonly string[];
    /** Allow several rows to stay selected; the list stays open. */
    multiple?: boolean;
    options: readonly GlassSelectOption[];
    /** Single-select callback (ignored when `multiple`). */
    onChange?: (id: string) => void;
    /** Multi-select callback (ignored without `multiple`). */
    onToggle?: (id: string) => void;
    /** Shown when nothing is selected. */
    placeholder?: string;
    disabled?: boolean;
    /** Form field name: renders a hidden native `<select>` carrying the value for form submission. */
    name?: string;
    /** Form required flag (mirrors `required` onto the hidden select and `aria-required` onto the trigger). */
    required?: boolean;
    /** Glass motion tempo (default = the kit's timings; quick = shortened). */
    tempo?: GlassTempo;
    /** Render `label` as a visible caption above the trigger (standalone field use). */
    showLabel?: boolean;
    /** Id for the trigger (keeps a `<label for>` working). */
    id?: string;
    /** Which edge the popup aligns to. */
    align?: 'start' | 'end';
    /** `sm` matches the marketplace toolbar's 28px controls. */
    size?: 'md' | 'sm';
    className?: string;
}
/**
 * The reference GlassSelect: a glass trigger pill that expands its own glass
 * option list (the site's GlassSelect popup) instead of the host Menu. The
 * popup is portaled, placed under the trigger (flips above when short on
 * space), closes on outside press / scroll / resize / Escape, and supports
 * arrow keys, Home/End, Enter and multi-select checkboxes.
 */
export declare function GlassSelect({ label, value, values, multiple, options, onChange, onToggle, placeholder, disabled, name, required, tempo, showLabel, id, align, size, className, }: GlassSelectProps): import("react").JSX.Element;
export interface GlassCardProps {
    children: ReactNode;
    className?: string;
}
/** A translucent glass card surface. */
export declare function GlassCard({ children, className }: GlassCardProps): import("react").JSX.Element;
export interface GlassBadgeProps {
    children: ReactNode;
    accent?: boolean;
    className?: string;
}
/** A small glass pill (tags such as 当前 / 预览 / 新功能). */
export declare function GlassBadge({ children, accent, className }: GlassBadgeProps): import("react").JSX.Element;
export interface GlassAccordionProps {
    title: ReactNode;
    children: ReactNode;
    defaultOpen?: boolean;
    /** Optional trailing pill (e.g. a status). */
    badge?: ReactNode;
    className?: string;
}
/**
 * Render a collapsible glass card.
 * @param props - title, body, initial state and optional badge.
 * @returns the accordion.
 */
export declare function GlassAccordion({ title, children, defaultOpen, badge, className }: GlassAccordionProps): import("react").JSX.Element;
/** Append one glass toast to the shell (used for copy / save feedback). */
export declare function showToast(message: string, options?: {
    error?: boolean;
    duration?: number;
}): void;
//# sourceMappingURL=GlassPrimitives.d.ts.map