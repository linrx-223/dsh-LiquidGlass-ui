import z from "@deepseek-ai/schemastery";

//#region src/shared.ts
/**
* Individually selectable plugin features. The loader config's `features`
* field is a whitelist: absent or empty = every feature mounts (backward
* compatible); present = only the listed features register. Each feature
* owns its settings rows / pages, so an unlisted feature is simply absent
* from the Settings surface and the DOM.
*/
const FEATURES = [
	"history",
	"markdown",
	"appearance",
	"marketplace",
	"shortcuts",
	"usage",
	"motion"
];
/** Where the floating history strip can sit relative to the conversation. */
const HISTORY_POSITIONS = [
	"left",
	"right",
	"off"
];
/** One selectable conversation entrance-motion style. */
const MOTION_STYLES = [
	"fade-up",
	"fade",
	"rise-scale",
	"slide-in",
	"blur-in",
	"scale-in"
];
/** Default entrance style when the user-settings document has no override. */
const DEFAULT_MOTION_STYLE = "fade-up";
/**
* Selectable sidebar entrance-motion styles. The sidebar is a horizontal
* rail, so its motion is horizontal (slide from the screen edge) or a plain
* cross-fade — deliberately distinct from the transcript's vertical styles.
* The tree rows also suit a drop-in (slide-down) or a vertical unfold
* (expand), both of which read as rows settling into the list.
*/
const SIDEBAR_MOTION_STYLES = [
	"slide-left",
	"fade",
	"expand",
	"slide-down"
];
/**
* Selectable new-conversation entrance styles. The welcome dialog is a LARGE
* surface, so its motion is deliberately gentler than the transcript's:
* slower (420ms), barely-there travel (4px) and no pronounced scaling or
* sideways slides — a large block moving visibly reads as mechanical.
* `zoom` keeps the same discipline: a whisper-quiet scale with no travel.
*/
const NEW_CHAT_MOTION_STYLES = [
	"reveal",
	"fade",
	"bloom",
	"zoom"
];
/** Default new-conversation style when the user-settings document has no override. */
const DEFAULT_NEW_CHAT_MOTION_STYLE = "reveal";
/** Default sidebar style when the user-settings document has no override. */
const DEFAULT_SIDEBAR_MOTION_STYLE = "slide-left";
/**
* Settings-page switch appearances: `standard` (the host's own 36×20 switch,
* with the ink-drop animation), `rocker` (a wall switch tilts in perspective)
* and `bloom` (six petals unfold around the hub). All three keep the checkbox
* semantics: a button with role="switch" and aria-checked.
*/
const SWITCH_STYLES = [
	"standard",
	"rocker",
	"bloom"
];
/** Shipped switch appearance (the host-standard switch). */
const DEFAULT_SWITCH_STYLE = "standard";
/** Default side when the user-settings document has no override. Off by
* default: a fresh install shows no floating history strip until the user
* turns it on in General settings. */
const DEFAULT_HISTORY_POSITION = "off";
/** How many recent turns the strip shows when the user has no override (0 = all). */
const DEFAULT_HISTORY_LIMIT = 10;

//#endregion
//#region src/index.ts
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
	liquidGlassSurfaceCode: z.boolean().default(false)
};
/** The full ui-custom section schema (schemastery defaults = the plugin's neutral defaults). */
const UiCustomSectionSchema = z.object({
	wallpaper: z.string().default(""),
	glass: z.string().default("frosted"),
	accent: z.string().default("#4176e6"),
	autoAccent: z.boolean().default(false),
	surfaceOpacity: z.number().default(100),
	sidebarOpacity: z.number().default(100),
	chatSurfaceOpacity: z.number().default(100),
	inputOpacity: z.number().default(100),
	codeBlockOpacity: z.number().default(100),
	darkSurfaceOpacity: z.number().default(100),
	gradient: z.string().default(""),
	darkScrim: z.number().default(0),
	fontFamily: z.string().default(""),
	codeFontFamily: z.string().default(""),
	fontScale: z.number().default(1),
	scrollbarAccent: z.boolean().default(false),
	vignette: z.boolean().default(false),
	cornerRadius: z.string().default("inherit"),
	surfaceShadow: z.string().default("inherit"),
	focusGlow: z.string().default("inherit"),
	wallpaperTone: z.string().default("inherit"),
	darkAccent: z.string().default(""),
	myPresets: z.dict(z.string()).default({}),
	renderUserMarkdown: z.boolean().default(false),
	motionEnabled: z.boolean().default(true),
	motionStyle: z.union([...MOTION_STYLES]).default(DEFAULT_MOTION_STYLE),
	sidebarMotionStyle: z.union([...SIDEBAR_MOTION_STYLES]).default(DEFAULT_SIDEBAR_MOTION_STYLE),
	sidebarMotionEnabled: z.boolean().default(true),
	selectionMotionEnabled: z.boolean().default(true),
	newChatMotionEnabled: z.boolean().default(true),
	newChatMotionStyle: z.union([...NEW_CHAT_MOTION_STYLES]).default(DEFAULT_NEW_CHAT_MOTION_STYLE),
	settingsMotionEnabled: z.boolean().default(true),
	thinkingOrbEnabled: z.boolean().default(true),
	switchStyle: z.union([...SWITCH_STYLES, "ink"]).default(DEFAULT_SWITCH_STYLE),
	...LiquidGlassSchema,
	newConversation: z.string().default(""),
	switchModel: z.string().default(""),
	cycleThinking: z.string().default(""),
	sendMessage: z.string().default("Enter"),
	newline: z.string().default("Shift+Enter"),
	usagePanel: z.string().default(""),
	defaultWorkspace: z.string().default(""),
	modelShortcuts: z.array(z.object({
		combo: z.string().default(""),
		provider: z.string().default(""),
		model: z.string().default("")
	})).default([]),
	historyLimit: z.number().default(DEFAULT_HISTORY_LIMIT),
	historyPosition: z.union([...HISTORY_POSITIONS]).default(DEFAULT_HISTORY_POSITION),
	pinnedTurns: z.dict(z.array(z.number())).default({}),
	marketplaceUrl: z.string().default(""),
	discoverGitHub: z.boolean().default(false),
	discoverSort: z.union(["stars", "date"]).default("stars"),
	discoverLimit: z.number().default(30),
	features: z.array(z.union([...FEATURES])).default([]),
	shortcuts: z.object({
		newConversation: z.string().default(""),
		switchModel: z.string().default(""),
		cycleThinking: z.string().default(""),
		sendMessage: z.string().default("Enter"),
		newline: z.string().default("Shift+Enter"),
		usagePanel: z.string().default(""),
		defaultWorkspace: z.string().default(""),
		modelShortcuts: z.array(z.object({
			combo: z.string().default(""),
			provider: z.string().default(""),
			model: z.string().default("")
		})).default([])
	}).default({})
}).volatile();
/**
* Host plugin body (0.2.x shim). DSH 0.2 derives every settings section from
* the plugin's own Config, so the former `settings.register(...)` call no
* longer exists: the ui-custom section is provided by the client-side local
* scope instead, which layers user edits over this loader config.
* @param _ctx - Host context (unused).
* @param _config - the plugin's loader-layer config.
*/
const Config = UiCustomSectionSchema;
function apply(_ctx, _config) {}

//#endregion
export { Config, apply };