/**
 * Applier: turns a normalized `CustomThemeConfig` into DOM effects.
 *
 * - Writes `--dsu-*` custom properties on <html> (consumed by
 *   custom.module.css and global-ui.module.css).
 * - Injects a `<style id="dsu-custom">` with the user's `customCss` escape
 *   hatch (kept in sync on re-apply).
 * - Writes `customVars` as extra custom properties.
 *
 * The theme override set (accent ramp, fonts) is gated behind
 * `html[data-dsu-active]`; the gate is removed when the config is fully
 * neutral (stock accent, stock fonts, no liquid glass), so an unconfigured
 * profile is byte-for-byte identical to the stock UI.
 */
import type { CustomThemeConfig } from './config.ts';
/**
 * Apply the normalized config to the document.
 * @param config - normalized config from normalizeConfig().
 */
export declare function applyConfig(config: CustomThemeConfig): void;
//# sourceMappingURL=apply.d.ts.map