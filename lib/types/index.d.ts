/**
 * Web-surface theme plugin, node half: registers the runtime-editable
 * settings section (theme "外观" + shortcuts "快捷键" pages) so the browser
 * scope can read/write it. The theme itself is pure browser work.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ShortcutConfig } from './client/config.ts';
import type { HistoryPosition, MotionStyle, NewChatMotionStyle, PluginFeature, SidebarMotionStyle, ThemeSection } from './shared.ts';
/** Plugin config shape accepted at the loader layer (flat theme + nested shortcuts). */
interface UiCustomConfig extends Partial<ThemeSection> {
    /**
     * Feature whitelist: which independently selectable features to mount
     * (history / markdown / appearance / marketplace / shortcuts / usage /
     * motion). Absent or empty = every feature (backward compatible); present =
     * only the listed features register on the web client.
     */
    features?: readonly PluginFeature[];
    shortcuts?: Partial<ShortcutConfig>;
    /** History strip recent-turns limit (0 = show all). */
    historyLimit?: number;
    /** History strip side ('left' / 'right') or hidden ('off'). */
    historyPosition?: HistoryPosition;
    /** Pinned turn numbers per session (ignore the strip's count limit). */
    pinnedTurns?: Record<string, number[]>;
    /** Conversation entrance motion (default true). */
    motionEnabled?: boolean;
    /** Conversation entrance-motion style (default 'fade-up'). */
    motionStyle?: MotionStyle;
    /** Sidebar entrance-motion style (default 'slide-left'). */
    sidebarMotionStyle?: SidebarMotionStyle;
    /** Sidebar motion (initial tree + group expand), default true. */
    sidebarMotionEnabled?: boolean;
    /** Persistent selection-box trace on the active row, default true. */
    selectionMotionEnabled?: boolean;
    /** Blank-session (new conversation) entrance, default true. */
    newChatMotionEnabled?: boolean;
    /** Blank-session entrance style (default 'reveal'). */
    newChatMotionStyle?: NewChatMotionStyle;
    /** Settings-panel motion (dialog expansion, nav highlight, page switch), default true. */
    settingsMotionEnabled?: boolean;
    /**
     * Marketplace catalog source(s): raw manifest JSON URL(s) and/or GitHub
     * repo URL(s), comma/newline separated. Seeded into the settings namespace
     * so the browser scope can read it.
     */
    marketplaceUrl?: string;
    /** Auto-discover `dsh-plugin` topic repos from GitHub (default true). */
    discoverGitHub?: boolean;
    /** Discovery sort: 'stars' (default) or 'date' (publish date, recent first). */
    discoverSort?: 'stars' | 'date';
    /** How many discovered entries to show (default 30). */
    discoverLimit?: number;
}
/**
 * Host plugin body (0.2.x shim). DSH 0.2 derives every settings section from
 * the plugin's own Config, so the former `settings.register(...)` call no
 * longer exists: the ui-custom section is provided by the client-side local
 * scope instead, which layers user edits over this loader config.
 * @param _ctx - Host context (unused).
 * @param _config - the plugin's loader-layer config.
 */
declare const Config: unknown;
declare function apply(_ctx: Context, _config?: UiCustomConfig): void;
export { Config, apply };
//# sourceMappingURL=index.d.ts.map