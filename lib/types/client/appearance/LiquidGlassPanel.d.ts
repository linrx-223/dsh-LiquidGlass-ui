import { type LiquidGlassConfig } from '../liquid-glass/fields.ts';
import type { LiquidGlassKey } from './appearance-locales.ts';
/** Props supplied by the appearance section (the scope actions live in index.ts). */
export interface LiquidGlassPanelProps {
    /** The live settings value (material fields included). */
    liquid: Partial<LiquidGlassConfig> | undefined;
    /** Persist one material field; resolves false when the Host rejected it. */
    setLiquid: (field: string, value: boolean | number) => Promise<unknown> | void;
    /** Preview one material field without persisting it. */
    previewLiquid: (field: string, value: boolean | number) => void;
    /** False while the settings document is read-only. */
    writable: boolean;
    /** Called after each write settles (false = rejected). */
    onResult: (ok: boolean) => void;
    /** Incremented by the page reset to cancel staged drafts/timers. */
    resetSignal?: number;
    /** The appearance section's translator. */
    t: (key: LiquidGlassKey) => string;
}
/** Render the liquid-glass settings card. */
export declare function LiquidGlassPanel({ liquid, setLiquid, previewLiquid, writable, onResult, resetSignal, t, }: LiquidGlassPanelProps): import("react").JSX.Element;
//# sourceMappingURL=LiquidGlassPanel.d.ts.map