/** Registration-side face injected into the appearance settings section. */
import type { SettingsScope } from '@deepseek-ai/dsh-client-runtime/client';
import type { UiCustomSection } from '../../shared.ts';
export interface AppearanceInjected {
    hooks: {
        /** The ui-custom settings scope (reads the live section, writes persist). */
        settings: SettingsScope<UiCustomSection>;
    };
    /** Persist one field immediately (switches, swatches, selects). */
    setField(field: string, value: unknown): Promise<unknown> | void;
    /** Persist several fields in one mutate (font pairing, motion style). */
    setFields(entries: readonly (readonly [string, unknown])[]): Promise<unknown> | void;
    /** Remove fields so they fall back to loader / shipped defaults. */
    unsetFields(fields: readonly string[]): Promise<unknown> | void;
    /** Preview one field locally before its debounced write lands. */
    previewField(field: string, value: unknown): void;
    /** Persist one liquid-glass material field. */
    setLiquid(field: string, value: boolean | number): Promise<unknown> | void;
    /** Preview one liquid-glass material field without persisting it. */
    previewLiquid(field: string, value: boolean | number): void;
    /** True when the `motion` feature is mounted (shows the 动效 card). */
    motionAvailable: boolean;
}
//# sourceMappingURL=contract.d.ts.map