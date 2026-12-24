type Values = Record<string, unknown>;
export interface DebouncedWritesOptions {
    /** Persisted values from the settings scope. */
    values: Values;
    /** Persist one field; resolves false when the Host rejected it. */
    persist: (field: string, value: unknown) => Promise<unknown> | void;
    /** Apply one field locally (CSS vars) before persistence. */
    preview?: (field: string, value: unknown) => void;
    /** Called after each write settles (false = rejected). */
    onResult?: (ok: boolean) => void;
    /** Debounce for drag-style controls (default 240ms). */
    delay?: number;
}
export interface DebouncedWrites {
    /** Draft value when present, else the persisted value (or fallback). */
    valueOf<T>(field: string, fallback: T): T;
    /** Stage a change; immediate writes persist right away. */
    push(field: string, value: unknown, immediate?: boolean): void;
    /** Drop a pending draft without persisting (e.g. a swatch click replaces it). */
    discard(field: string): void;
    /** Drop every pending draft (used before a reset / bundle write). */
    clear(): void;
    /** True while at least one draft field is staged. */
    pending: boolean;
}
/** Draft + debounce helper for appearance controls. */
export declare function useDebouncedWrites({ values, persist, preview, onResult, delay, }: DebouncedWritesOptions): DebouncedWrites;
export {};
//# sourceMappingURL=useDebouncedWrites.d.ts.map