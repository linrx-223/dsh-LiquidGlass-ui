/**
 * Settings-namespace contract shared by the Host registration (node half)
 * and the browser scope (client half). Node-safe: no DOM, no React.
 */
import type { LiquidGlassConfig } from './client/liquid-glass/fields.ts';
/** Settings namespace owned by ui-custom (runtime-editable section). */
export declare const UI_CUSTOM_SETTINGS_NS = "ui-custom";
/**
 * Individually selectable plugin features. The loader config's `features`
 * field is a whitelist: absent or empty = every feature mounts (backward
 * compatible); present = only the listed features register. Each feature
 * owns its settings rows / pages, so an unlisted feature is simply absent
 * from the Settings surface and the DOM.
 */
export declare const FEATURES: readonly ["history", "markdown", "appearance", "marketplace", "shortcuts", "usage", "motion"];
/** One opt-in plugin feature id (see {@link FEATURES}). */
export type PluginFeature = typeof FEATURES[number];
/**
 * Runtime-editable theme fields (the 外观 section). Mirrors the remaining
 * CustomThemeConfig fields. Keys are always present in the resolved section;
 * values may be undefined while the scope has not resolved yet.
 */
export interface ThemeSection extends Partial<LiquidGlassConfig> {
    /** Accent color; the whole deepseek ramp is derived from it. */
    accent: string | undefined;
    /** Interface font stack override (empty = theme default). */
    fontFamily: string | undefined;
    /** Code-font stack override ('' = theme default; pairs with fontFamily). */
    codeFontFamily: string | undefined;
    /** Whole-UI font scale, 0.9–1.1 (1 = stock size, step 0.05). */
    fontScale: number | undefined;
    /**
     * Render messages the user sends as Markdown (headings / lists / code
     * blocks). Defaults to true; the General-settings row can turn it off for
     * plain-text display.
     */
    renderUserMarkdown?: boolean;
    /**
     * Interface motion master switch: controls conversation, sidebar,
     * new-conversation, selection-box and settings-panel motion together.
     * Defaults to true; the 外观 → 动效 card turns it off.
     */
    motionEnabled?: boolean;
    /**
     * Which entrance-motion style fresh messages use ('fade-up' default;
     * see MOTION_STYLES).
     */
    motionStyle?: MotionStyle;
    /**
     * Which entrance-motion style the sidebar tree uses ('slide-left' default;
     * see SIDEBAR_MOTION_STYLES).
     */
    sidebarMotionStyle?: SidebarMotionStyle;
    /** Sidebar motion (initial tree entrance + workspace-group expand rows). */
    sidebarMotionEnabled?: boolean;
    /** The persistent selection-box trace on the active sidebar row. */
    selectionMotionEnabled?: boolean;
    /** The blank-session entrance (a brand-new conversation's welcome dialog). */
    newChatMotionEnabled?: boolean;
    /** Which entrance style the blank-session dialog uses ('reveal' default). */
    newChatMotionStyle?: NewChatMotionStyle;
    /** Settings-panel motion: dialog expansion, nav highlight, page fade. */
    settingsMotionEnabled?: boolean;
}
/** One one-to-one model shortcut: a key combo that jumps to a specific model. */
export interface ModelShortcut {
    /** Key-combo spec ('' = unbound). */
    combo: string;
    /** Catalog provider id (the group id in the model catalog). */
    provider: string;
    /** Catalog model id within the provider. */
    model: string;
}
/** The runtime-editable shortcuts section stored in the user-settings document. */
export interface ShortcutsSection {
    /** Key combo for new-conversation ('' / absent = unset). */
    newConversation?: string;
    /** Key combo for next-model cycling ('' / absent = unset). */
    switchModel?: string;
    /** Key combo for thinking-effort cycling ('' / absent = unset). */
    cycleThinking?: string;
    /** Composer send gesture (native default: Enter). */
    sendMessage?: string;
    /** Composer newline gesture (native default: Shift+Enter). */
    newline?: string;
    /** Toggle the app-usage panel (default: Mod+Alt+U). */
    usagePanel?: string;
    /** Workspace id the new-conversation shortcut opens ('' / absent = current/recent). */
    defaultWorkspace?: string;
    /** One-to-one model shortcuts (combo → a specific model). */
    modelShortcuts?: ModelShortcut[];
}
/** Where the floating history strip can sit relative to the conversation. */
export declare const HISTORY_POSITIONS: readonly ["left", "right", "off"];
/** One selectable conversation entrance-motion style. */
export declare const MOTION_STYLES: readonly ["fade-up", "fade", "rise-scale", "slide-in", "blur-in", "scale-in"];
/** One entrance-motion style id (see {@link MOTION_STYLES}). */
export type MotionStyle = typeof MOTION_STYLES[number];
/** Default entrance style when the user-settings document has no override. */
export declare const DEFAULT_MOTION_STYLE: MotionStyle;
/** Guard for a MotionStyle value (unknown ids fall back to the default). */
export declare const isMotionStyle: (value: unknown) => value is MotionStyle;
/**
 * Selectable sidebar entrance-motion styles. The sidebar is a horizontal
 * rail, so its motion is horizontal (slide from the screen edge) or a plain
 * cross-fade — deliberately distinct from the transcript's vertical styles.
 * The tree rows also suit a drop-in (slide-down) or a vertical unfold
 * (expand), both of which read as rows settling into the list.
 */
export declare const SIDEBAR_MOTION_STYLES: readonly ["slide-left", "fade", "expand", "slide-down"];
/**
 * Selectable new-conversation entrance styles. The welcome dialog is a LARGE
 * surface, so its motion is deliberately gentler than the transcript's:
 * slower (420ms), barely-there travel (4px) and no pronounced scaling or
 * sideways slides — a large block moving visibly reads as mechanical.
 * `zoom` keeps the same discipline: a whisper-quiet scale with no travel.
 */
export declare const NEW_CHAT_MOTION_STYLES: readonly ["reveal", "fade", "bloom", "zoom"];
/** One new-conversation entrance style id (see {@link NEW_CHAT_MOTION_STYLES}). */
export type NewChatMotionStyle = typeof NEW_CHAT_MOTION_STYLES[number];
/** Default new-conversation style when the user-settings document has no override. */
export declare const DEFAULT_NEW_CHAT_MOTION_STYLE: NewChatMotionStyle;
/** Guard for a NewChatMotionStyle value (unknown ids fall back to the default). */
export declare const isNewChatMotionStyle: (value: unknown) => value is NewChatMotionStyle;
/** One sidebar entrance-motion style id (see {@link SIDEBAR_MOTION_STYLES}). */
export type SidebarMotionStyle = typeof SIDEBAR_MOTION_STYLES[number];
/** Default sidebar style when the user-settings document has no override. */
export declare const DEFAULT_SIDEBAR_MOTION_STYLE: SidebarMotionStyle;
/** Guard for a SidebarMotionStyle value (unknown ids fall back to the default). */
export declare const isSidebarMotionStyle: (value: unknown) => value is SidebarMotionStyle;
/**
 * One curated motion combo: a single click applies the whole configuration
 * (every toggle + every style). Presets are pure configuration bundles —
 * they are not persisted as a field; the applied values land in the ordinary
 * settings document.
 */
export interface MotionPresetConfig {
    /** Interface motion master switch. */
    motionEnabled: boolean;
    /** Transcript entrance style. */
    motionStyle: MotionStyle;
    /** Sidebar tree entrance toggle. */
    sidebarMotionEnabled: boolean;
    /** Sidebar tree entrance style. */
    sidebarMotionStyle: SidebarMotionStyle;
    /** Persistent selection-box toggle. */
    selectionMotionEnabled: boolean;
    /** New-conversation entrance toggle. */
    newChatMotionEnabled: boolean;
    /** New-conversation entrance style. */
    newChatMotionStyle: NewChatMotionStyle;
    /** Settings-shell motion toggle. */
    settingsMotionEnabled: boolean;
}
/** One curated motion-combo preset id (see {@link MOTION_PRESETS}). */
export type MotionPresetId = 'standard' | 'soft' | 'vivid';
/** One curated motion-combo preset (see {@link MOTION_PRESETS}). */
export interface MotionPreset {
    /** Stable preset id (labels live in the appearance locales). */
    id: MotionPresetId;
    /** The full motion configuration the preset applies. */
    config: MotionPresetConfig;
}
/**
 * The three curated motion presets, in display order. Personality:
 * standard — the shipped defaults (fade-up rows, sliding sidebar, reveal);
 * soft — barely-there fades with selection box and settings motion off;
 * vivid — a lively cascade (rise-scale rows, sliding sidebar, everything on).
 */
export declare const MOTION_PRESETS: readonly MotionPreset[];
/** Guard for a MotionPresetId value. */
export declare const isMotionPresetId: (value: unknown) => value is MotionPresetId;
/** One selectable history-strip side ('off' hides the strip). */
export type HistoryPosition = typeof HISTORY_POSITIONS[number];
/** Default side when the user-settings document has no override. Off by
 * default: a fresh install shows no floating history strip until the user
 * turns it on in General settings. */
export declare const DEFAULT_HISTORY_POSITION: HistoryPosition;
/** How many recent turns the strip shows when the user has no override (0 = all). */
export declare const DEFAULT_HISTORY_LIMIT = 10;
/** History-strip preferences stored in the user-settings document. */
export interface HistorySection {
    /** How many recent turns the strip shows (0 = show all). */
    historyLimit?: number;
    /** Which side the floating strip sits on ('off' hides it). */
    historyPosition?: HistoryPosition;
    /**
     * Pinned turn numbers, keyed by session id. A pinned turn ignores the
     * strip's count limit — it always shows, marked with the theme-accent
     * frame. Only meaningful while historyPosition is not 'off'.
     */
    pinnedTurns?: Record<string, number[]>;
}
/** The plugin's full settings section: theme + shortcuts + history, flat on one namespace. */
export interface UiCustomSection extends ThemeSection, ShortcutsSection, HistorySection {
    /**
     * Feature whitelist: which independently selectable features mount on the
     * web client (history / markdown / appearance / marketplace / shortcuts /
     * usage / motion). Absent or empty = every feature; present = only the
     * listed ones register. Lives in the settings namespace (the client never
     * receives the loader config), seeded from the loader config's `features`.
     */
    features?: readonly PluginFeature[];
    /**
     * Marketplace catalog source(s): raw manifest JSON URL(s) and/or GitHub
     * repo URL(s), comma/newline separated. Each GitHub repo is probed for its
     * `marketplace.json` on the `main` and `master` branches; when neither
     * exists the repo is resolved from its GitHub metadata (name, description,
     * package.json) and listed directly. Empty reverts to the shipped default
     * URL. Seeded from the loader config (`marketplaceUrl`) so a profile row can
     * configure it; lives in the settings namespace so the browser scope can
     * read it (the client never receives the loader config).
     */
    marketplaceUrl?: string;
    /**
     * Auto-discover third-party plugins from GitHub: searches repos tagged with
     * the `dsh-plugin` topic and a `dsh-` name prefix, sorted by stars, and
     * merges them after the configured sources. Defaults to true; set false to
     * show only the configured sources.
     */
    discoverGitHub?: boolean;
    /** Discovery sort: by stars, or by publish date (recent first). */
    discoverSort?: 'stars' | 'date';
    /** How many discovered entries to show (1–100, default 30). */
    discoverLimit?: number;
}
//# sourceMappingURL=shared.d.ts.map