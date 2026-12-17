/**
 * Web-surface theme plugin, node half: registers the runtime-editable
 * settings section (theme "外观" + shortcuts "快捷键" pages) so the browser
 * scope can read/write it. The theme itself is pure browser work.
 */
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import {
  DEFAULT_HISTORY_LIMIT, DEFAULT_HISTORY_POSITION, DEFAULT_MOTION_STYLE, DEFAULT_NEW_CHAT_MOTION_STYLE,
  DEFAULT_SIDEBAR_MOTION_STYLE, DEFAULT_SWITCH_STYLE, FEATURES, HISTORY_POSITIONS,
  MOTION_STYLES, NEW_CHAT_MOTION_STYLES, SIDEBAR_MOTION_STYLES, SWITCH_STYLES,
} from './shared.ts'
import type { ShortcutConfig } from './client/config.ts'
import type {
  HistoryPosition, MotionStyle, NewChatMotionStyle, PluginFeature, SidebarMotionStyle, SwitchStyle, ThemeSection,
} from './shared.ts'

/** Liquid-glass material fields (设置 → 动效). Defaults live in the shared
 * material contract so the client normalizer and the host schema agree. */
const LiquidGlassSchema = {
  liquidGlassEnabled: z.boolean().default(false),
  liquidGlassDepth: z.boolean().default(true),
  liquidGlassBase: z.number().default(0),
  liquidGlassFill: z.number().default(10),
  liquidGlassBlur: z.number().default(2),
  liquidGlassSaturate: z.number().default(150),
  liquidGlassBrightness: z.number().default(100),
  liquidGlassRefractionHeight: z.number().default(12),
  liquidGlassRefractionAmount: z.number().default(24),
  liquidGlassDispersion: z.number().default(0),
  liquidGlassRim: z.number().default(60),
  liquidGlassSheen: z.number().default(0),
  liquidGlassSheenSpeed: z.number().default(22),
  liquidGlassRadius: z.number().default(24),
  liquidGlassShadow: z.number().default(60),
  liquidGlassSurfaceDialog: z.boolean().default(true),
  liquidGlassSurfaceMenu: z.boolean().default(true),
  liquidGlassSurfaceComposer: z.boolean().default(true),
  liquidGlassSurfaceSidebar: z.boolean().default(false),
  liquidGlassSurfaceHeader: z.boolean().default(false),
  liquidGlassSurfaceCode: z.boolean().default(false),
}

/** The full ui-custom section schema (schemastery defaults = the plugin's neutral defaults). */
const UiCustomSectionSchema = z.object({
  // theme
  wallpaper: z.string().default(''),
  glass: z.string().default('frosted'),
  accent: z.string().default('#4176e6'),
  autoAccent: z.boolean().default(false),
  surfaceOpacity: z.number().default(100),
  sidebarOpacity: z.number().default(100),
  chatSurfaceOpacity: z.number().default(100),
  inputOpacity: z.number().default(100),
  codeBlockOpacity: z.number().default(100),
  darkSurfaceOpacity: z.number().default(100),
  gradient: z.string().default(''),
  darkScrim: z.number().default(0),
  fontFamily: z.string().default(''),
  codeFontFamily: z.string().default(''),
  fontScale: z.number().default(1),
  scrollbarAccent: z.boolean().default(false),
  vignette: z.boolean().default(false),
  // opt-in refinement knobs (neutral defaults: the plugin changes nothing)
  cornerRadius: z.string().default('inherit'),
  surfaceShadow: z.string().default('inherit'),
  focusGlow: z.string().default('inherit'),
  wallpaperTone: z.string().default('inherit'),
  darkAccent: z.string().default(''),
  // user's own presets: id → JSON string of { name, config }
  myPresets: z.dict(z.string()).default({}),
  // render the user's own messages as Markdown (General-settings toggle)
  renderUserMarkdown: z.boolean().default(false),
  // conversation entrance motion (动效 settings-section toggle + styles)
  motionEnabled: z.boolean().default(true),
  motionStyle: z.union([...MOTION_STYLES]).default(DEFAULT_MOTION_STYLE),
  sidebarMotionStyle: z.union([...SIDEBAR_MOTION_STYLES]).default(DEFAULT_SIDEBAR_MOTION_STYLE),
  sidebarMotionEnabled: z.boolean().default(true),
  selectionMotionEnabled: z.boolean().default(true),
  newChatMotionEnabled: z.boolean().default(true),
  newChatMotionStyle: z.union([...NEW_CHAT_MOTION_STYLES]).default(DEFAULT_NEW_CHAT_MOTION_STYLE),
  settingsMotionEnabled: z.boolean().default(true),
  // thinking orb: particle status icon replacing the stock running indicator
  thinkingOrbEnabled: z.boolean().default(true),
  // settings-page switch appearance (standard / rocker / bloom; legacy `ink`
  // is still accepted by the schema so an old profile keeps loading)
  switchStyle: z.union([...SWITCH_STYLES, 'ink']).default(DEFAULT_SWITCH_STYLE),
  // liquid glass material (设置 → 动效)
  ...LiquidGlassSchema,
  // shortcuts
  newConversation: z.string().default(''),
  switchModel: z.string().default(''),
  cycleThinking: z.string().default(''),
  sendMessage: z.string().default('Enter'),
  newline: z.string().default('Shift+Enter'),
  usagePanel: z.string().default(''),
  defaultWorkspace: z.string().default(''),
  modelShortcuts: z.array(z.object({
    combo: z.string().default(''),
    provider: z.string().default(''),
    model: z.string().default(''),
  })).default([]),
  // history strip: recent-turns limit (0 = show all) + side (left/right/off)
  historyLimit: z.number().default(DEFAULT_HISTORY_LIMIT),
  historyPosition: z.union([...HISTORY_POSITIONS]).default(DEFAULT_HISTORY_POSITION),
  // pinned turns per session (turn numbers that ignore the count limit)
  pinnedTurns: z.dict(z.array(z.number())).default({}),
  // marketplace catalog source(s): raw manifest URL(s) / GitHub repo URL(s)
  marketplaceUrl: z.string().default(''),
  // auto-discover dsh-plugin topic repos from GitHub (merged after sources)
  discoverGitHub: z.boolean().default(false),
  // discovery sort (stars / publish date) and how many entries to show
  discoverSort: z.union(['stars', 'date']).default('stars'),
  discoverLimit: z.number().default(30),
  // feature whitelist: which independently selectable features mount on the
  // web client (absent/empty = all; see resolveFeatures on the client side)
  features: z.array(z.union([...FEATURES])).default([]),
  // legacy nested shortcuts shape accepted by loader patches
  shortcuts: z.object({
    newConversation: z.string().default(''),
    switchModel: z.string().default(''),
    cycleThinking: z.string().default(''),
    sendMessage: z.string().default('Enter'),
    newline: z.string().default('Shift+Enter'),
    usagePanel: z.string().default(''),
    defaultWorkspace: z.string().default(''),
    modelShortcuts: z.array(z.object({
      combo: z.string().default(''),
      provider: z.string().default(''),
      model: z.string().default(''),
    })).default([]),
  }).default({}),
}).volatile()

/** Plugin config shape accepted at the loader layer (flat theme + nested shortcuts). */
interface UiCustomConfig extends Partial<ThemeSection> {
  /**
   * Feature whitelist: which independently selectable features to mount
   * (history / markdown / appearance / marketplace / shortcuts / usage /
   * motion). Absent or empty = every feature (backward compatible); present =
   * only the listed features register on the web client.
   */
  features?: readonly PluginFeature[]
  shortcuts?: Partial<ShortcutConfig>
  /** History strip recent-turns limit (0 = show all). */
  historyLimit?: number
  /** History strip side ('left' / 'right') or hidden ('off'). */
  historyPosition?: HistoryPosition
  /** Pinned turn numbers per session (ignore the strip's count limit). */
  pinnedTurns?: Record<string, number[]>
  /** Conversation entrance motion (default true). */
  motionEnabled?: boolean
  /** Conversation entrance-motion style (default 'fade-up'). */
  motionStyle?: MotionStyle
  /** Sidebar entrance-motion style (default 'slide-left'). */
  sidebarMotionStyle?: SidebarMotionStyle
  /** Sidebar motion (initial tree + group expand), default true. */
  sidebarMotionEnabled?: boolean
  /** Persistent selection-box trace on the active row, default true. */
  selectionMotionEnabled?: boolean
  /** Blank-session (new conversation) entrance, default true. */
  newChatMotionEnabled?: boolean
  /** Blank-session entrance style (default 'reveal'). */
  newChatMotionStyle?: NewChatMotionStyle
  /** Settings-panel motion (dialog expansion, nav highlight, page switch), default true. */
  settingsMotionEnabled?: boolean
  /** Settings-page switch appearance (default 'standard'; see SWITCH_STYLES). */
  switchStyle?: SwitchStyle
  /**
   * Marketplace catalog source(s): raw manifest JSON URL(s) and/or GitHub
   * repo URL(s), comma/newline separated. Seeded into the settings namespace
   * so the browser scope can read it.
   */
  marketplaceUrl?: string
  /** Auto-discover `dsh-plugin` topic repos from GitHub (default true). */
  discoverGitHub?: boolean
  /** Discovery sort: 'stars' (default) or 'date' (publish date, recent first). */
  discoverSort?: 'stars' | 'date'
  /** How many discovered entries to show (default 30). */
  discoverLimit?: number
}

/**
 * Host plugin body (0.2.x shim). DSH 0.2 derives every settings section from
 * the plugin's own Config, so the former `settings.register(...)` call no
 * longer exists: the ui-custom section is provided by the client-side local
 * scope instead, which layers user edits over this loader config.
 * @param _ctx - Host context (unused).
 * @param _config - the plugin's loader-layer config.
 */
// `unknown` keeps declaration emit portable: the inferred Schemastery type
// references cosmokit generics TS cannot name without a direct dependency.
// The Host only consumes the object at runtime, where the schema is unchanged.
const Config: unknown = UiCustomSectionSchema
function apply(_ctx: Context, _config?: UiCustomConfig): void {}

export { Config, apply }
