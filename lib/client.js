window.__ModuleLoader__.load({
	id: "@linrx-223/dsh-LiquidGlass-ui",
	factory: (require) => {
var module = { exports: {} };
var exports = module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
//#region rolldown:runtime
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
		key = keys[i];
		if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
			get: ((k) => from[k]).bind(null, key),
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));

//#endregion
const react = __toESM(require("react"));
const react_jsx_runtime = __toESM(require("react/jsx-runtime"));
const react_dom = __toESM(require("react-dom"));
const __deepseek_ai_dsh_client_ui_primitives = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"));

//#region src/client/usage-overlay.ts
const state = {
	visible: false,
	listeners: new Set()
};
const notify = () => {
	for (const listener of [...state.listeners]) listener();
};
/** HostObservable<boolean> face the overlay entry binds. */
const usageOverlay = {
	getSnapshot: () => state.visible,
	subscribe: (listener) => {
		state.listeners.add(listener);
		return () => state.listeners.delete(listener);
	},
	toggle: () => {
		state.visible = !state.visible;
		notify();
	},
	close: () => {
		if (!state.visible) return;
		state.visible = false;
		notify();
	}
};

//#endregion
//#region src/client/actions.ts
const faces = (ctx) => ctx;
/** Resolve the current session's advisory model directory; null when unusable. */
async function currentSessionModels(ctx) {
	const sessionId = ctx.sessions.list.getSnapshot().current;
	if (sessionId === void 0) return null;
	if (ctx.sessions.subagentAddress(sessionId) !== void 0) return null;
	const api = faces(ctx).connection?.api.sessions;
	if (api === void 0) return null;
	const { result } = await api.models({ sessionId });
	if (!result.ok) return null;
	return {
		sessionId,
		api,
		current: result.value.current,
		groups: result.value.groups
	};
}
/**
* Cycle to the next model in the session's catalog (wraps around; new model
* starts at its own default reasoning effort).
* @param ctx - client context with connection/sessions services.
*/
async function switchModel(ctx) {
	const models = await currentSessionModels(ctx);
	if (models === null) return;
	const flat = models.groups.flatMap((group) => group.models.map((model) => ({
		provider: group.id,
		model: model.id,
		defaultEffort: model.reasoning?.defaultEffort
	})));
	if (flat.length === 0) return;
	const index = flat.findIndex((entry) => entry.provider === models.current.provider && entry.model === models.current.model);
	const next = flat[(index + 1) % flat.length];
	await models.api.selectModel({
		sessionId: models.sessionId,
		provider: next.provider,
		model: next.model,
		...next.defaultEffort === void 0 ? {} : { reasoningEffort: next.defaultEffort }
	});
}
/**
* Cycle the current model's reasoning effort through its advertised efforts
* (off → … → max, wrapping; a model without efforts is left untouched).
* @param ctx - client context with connection/sessions services.
*/
async function cycleThinking(ctx) {
	const models = await currentSessionModels(ctx);
	if (models === null) return;
	for (const group of models.groups) for (const model of group.models) {
		if (model.id !== models.current.model || group.id !== models.current.provider) continue;
		const efforts = model.reasoning?.efforts ?? [];
		if (efforts.length === 0) return;
		const ids = efforts.map((effort) => effort.id);
		const currentIndex = ids.indexOf(models.current.reasoningEffort ?? model.reasoning?.defaultEffort ?? "");
		const nextId = ids[(currentIndex + 1) % ids.length];
		await models.api.selectModel({
			sessionId: models.sessionId,
			provider: models.current.provider,
			model: models.current.model,
			reasoningEffort: nextId
		});
		return;
	}
}
/**
* The current session's model catalog as flat selectable options (empty when
* there is no session, no connection, or the catalog is unavailable).
* @param ctx - client context with connection/sessions services.
* @returns provider/model options for the settings UI.
*/
async function modelCatalogOptions(ctx) {
	const models = await currentSessionModels(ctx);
	if (models === null) return [];
	return models.groups.flatMap((group) => group.models.map((model) => ({
		provider: group.id,
		model: model.id,
		label: `${group.id} / ${model.id}`
	})));
}
/**
* Jump to a specific model in the session's catalog (one-to-one model
* shortcut). The model's advertised default reasoning effort rides along when
* the catalog declares one.
* @param ctx - client context with connection/sessions services.
* @param provider - catalog provider (group) id.
* @param model - catalog model id within the provider.
*/
async function selectModelDirect(ctx, provider, model) {
	const models = await currentSessionModels(ctx);
	if (models === null) return;
	const entry = models.groups.find((group) => group.id === provider)?.models.find((candidate) => candidate.id === model);
	if (entry === void 0) return;
	await models.api.selectModel({
		sessionId: models.sessionId,
		provider,
		model,
		...entry.reasoning?.defaultEffort === void 0 ? {} : { reasoningEffort: entry.reasoning.defaultEffort }
	});
}
/**
* Start a new conversation (same action as the sidebar's New Session button).
* The optional default-workspace shortcut target routes the new conversation
* into that workspace; without one the workspaces service inherits the
* current session's workspace / recency projection.
* @param ctx - client context with the workspaces service.
* @param shortcuts - the active shortcut config (for the default workspace).
*/
function newConversation(ctx, shortcuts) {
	faces(ctx).workspaces?.startSession(shortcuts?.defaultWorkspace || void 0);
}
/** All dispatcher actions (sendMessage/newline are composer remaps, not dispatcher actions). */
const SHORTCUT_HANDLERS = {
	newConversation,
	switchModel,
	cycleThinking,
	usagePanel: () => {
		usageOverlay.toggle();
	}
};

//#endregion
//#region src/client/shortcuts.ts
/**
* All actions, in config/settings order. `sendMessage` / `newline` are
* composer-input remaps (handled by the composer listener), not dispatcher
* actions — the dispatcher iterates SHORTCUT_HANDLERS' keys instead.
*/
const SHORTCUT_ACTIONS = [
	"newConversation",
	"switchModel",
	"cycleThinking",
	"sendMessage",
	"newline",
	"usagePanel"
];
/** Named key tokens → the `event.key` value they represent. */
const NAMED_KEYS = {
	space: " ",
	enter: "Enter",
	esc: "Escape",
	escape: "Escape",
	tab: "Tab",
	backspace: "Backspace",
	delete: "Delete",
	up: "ArrowUp",
	down: "ArrowDown",
	left: "ArrowLeft",
	right: "ArrowRight",
	arrowup: "ArrowUp",
	arrowdown: "ArrowDown",
	arrowleft: "ArrowLeft",
	arrowright: "ArrowRight",
	home: "Home",
	end: "End",
	pageup: "PageUp",
	pagedown: "PageDown",
	insert: "Insert"
};
const MODIFIER_TOKENS = new Set([
	"mod",
	"cmd",
	"ctrl",
	"control",
	"meta",
	"super",
	"win"
]);
const ALT_TOKENS = new Set(["alt", "option"]);
const SHIFT_TOKENS = new Set(["shift"]);
/**
* Parse a key-combo spec into a normalized {@link KeyCombo}.
* @param spec - e.g. 'Mod+Shift+N'; '' / undefined / malformed → null (disabled).
* @returns the parsed combo, or null.
*/
function parseKeyCombo(spec) {
	if (spec === void 0) return null;
	const tokens = spec.split("+").map((token) => token.trim().toLowerCase()).filter((token) => token !== "");
	if (tokens.length === 0) return null;
	let mod = false;
	let alt = false;
	let shift = false;
	let keyToken;
	for (const token of tokens) {
		if (MODIFIER_TOKENS.has(token)) {
			mod = true;
			continue;
		}
		if (ALT_TOKENS.has(token)) {
			alt = true;
			continue;
		}
		if (SHIFT_TOKENS.has(token)) {
			shift = true;
			continue;
		}
		if (keyToken !== void 0) return null;
		keyToken = token;
	}
	if (keyToken === void 0) return null;
	if (keyToken.length === 1) {
		const key = keyToken.toLowerCase();
		if (!/^[a-z0-9]$/.test(key)) return null;
		return {
			mod,
			alt,
			shift,
			key
		};
	}
	const named = NAMED_KEYS[keyToken];
	if (named !== void 0) return {
		mod,
		alt,
		shift,
		key: named
	};
	if (/^f([1-9]|1[0-9]|2[0-4])$/.test(keyToken)) return {
		mod,
		alt,
		shift,
		key: keyToken.toUpperCase()
	};
	return null;
}
/**
* Whether a keyboard event matches a parsed combo. Modifier matching is
* strict: unspecified modifiers must be released (Mod matches Ctrl or Meta).
* @param combo - parsed combo.
* @param event - the keyboard event (minimal structural type for tests).
*/
function matchesKeyCombo(combo, event) {
	const modPressed = event.ctrlKey || event.metaKey;
	if (combo.mod ? !modPressed : modPressed) return false;
	if (combo.alt !== event.altKey) return false;
	if (combo.shift !== event.shiftKey) return false;
	return event.key === combo.key;
}
/** Build the action → parsed-combo lookup for a normalized shortcuts config. */
function buildShortcutMap(shortcuts) {
	return {
		newConversation: parseKeyCombo(shortcuts.newConversation),
		switchModel: parseKeyCombo(shortcuts.switchModel),
		cycleThinking: parseKeyCombo(shortcuts.cycleThinking),
		sendMessage: parseKeyCombo(shortcuts.sendMessage),
		newline: parseKeyCombo(shortcuts.newline),
		usagePanel: parseKeyCombo(shortcuts.usagePanel)
	};
}
/** Whether the combo is non-null (i.e. the action is enabled). */
function comboEnabled(combo) {
	return combo !== null;
}
/**
* Whether a keydown target is an editable field (input/textarea/contenteditable).
* Plain-letter combos are suppressed there so typing is never hijacked; combos
* carrying Mod (Ctrl/Meta) still fire (standard editor behavior).
*/
function isEditableTarget(target) {
	if (target === null || !(target instanceof HTMLElement)) return false;
	const element = target;
	return element.isContentEditable || element.tagName === "INPUT" || element.tagName === "TEXTAREA" || element.tagName === "SELECT";
}
/** Modifier-only event.key values (a lone press records nothing). */
const MODIFIER_EVENT_KEYS = new Set([
	"Control",
	"Shift",
	"Alt",
	"Meta"
]);
/**
* Map a pressed `event.key` to its combo token ('n', 'space', 'arrowup',
* 'f5', …). Returns null for modifier-only or unknown keys.
* @param eventKey - the keyboard event's key value.
*/
function keyToToken(eventKey) {
	if (MODIFIER_EVENT_KEYS.has(eventKey)) return null;
	if (eventKey === " ") return "space";
	if (eventKey.length === 1) return eventKey.toLowerCase();
	const lower = eventKey.toLowerCase();
	for (const [token, key] of Object.entries(NAMED_KEYS)) if (key === eventKey) return token;
	if (/^f([1-9]|1[0-9]|2[0-4])$/i.test(eventKey)) return lower;
	return null;
}
/**
* Build a combo spec from a keydown event (for the settings recorder).
* Modifier-only presses (e.g. pressing Ctrl alone) return null — the recorder
* waits for the actual key.
* @param event - the keyboard event.
* @returns a combo spec like 'Mod+Alt+N', or null.
*/
function specFromEvent(event) {
	const key = keyToToken(event.key);
	if (key === null) return null;
	return `${event.ctrlKey || event.metaKey ? "Mod+" : ""}${event.altKey ? "Alt+" : ""}${event.shiftKey ? "Shift+" : ""}${key}`;
}
/**
* Decide how an Enter keydown in the composer textarea should be handled
* given the user's send/newline bindings.
*
* The composer's native behavior is: plain Enter (no Shift/Alt) submits,
* Shift+Enter (no Ctrl/Meta/Alt) inserts a newline. The remapper only acts
* when the user rebinds one of those gestures away from its native form:
*   - a user send combo that isn't native Enter → remap to native send;
*   - a user newline combo that isn't native Shift+Enter → remap to newline;
*   - a native gesture whose default was rebound → suppress it;
*   - otherwise → null (let the composer handle it natively).
* Send wins over newline when both bindings match one gesture. Compositions
* (IME) are never remapped.
* @param sendCombo - parsed sendMessage combo (null = default).
* @param newlineCombo - parsed newline combo (null = default).
* @param event - the Enter keydown (structural type for tests).
* @returns the remap decision.
*/
function composerRemapDecision(sendCombo, newlineCombo, event) {
	if (event.isComposing) return null;
	if (event.key !== "Enter") return null;
	const nativeSend = !event.shiftKey && !event.altKey;
	const nativeNewline = event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey;
	const sendIsNative = sendCombo !== null && !sendCombo.mod && !sendCombo.shift && !sendCombo.alt && sendCombo.key === "Enter";
	const newlineIsNative = newlineCombo !== null && newlineCombo.key === "Enter" && newlineCombo.shift && !newlineCombo.mod && !newlineCombo.alt;
	const isUserSend = sendCombo !== null && matchesKeyCombo(sendCombo, event);
	const isUserNewline = newlineCombo !== null && matchesKeyCombo(newlineCombo, event);
	if (isUserSend) return sendIsNative ? null : "send";
	if (isUserNewline && !newlineIsNative) return "newline";
	if (nativeSend && sendCombo !== null && !sendIsNative) return "suppress";
	if (nativeNewline && newlineCombo !== null && !newlineIsNative) return "suppress";
	return null;
}

//#endregion
//#region src/client/liquid-glass/fields.ts
/**
* Liquid-glass material: field contract + defaults.
*
* Pure (no DOM, no React) so both the host schema defaults, the client
* normalizer, the DOM applier and the settings panel share one source of
* truth. Visual language ported from Kyant0/AndroidLiquidGlass: a rounded
* glass body with blurred/saturated backdrop, edge refraction (SDF
* displacement), specular rim and depth darkening.
*/
/** Root attribute that gates the whole material. */
const LG_FLAG = "data-dsu-lg";
/** Every surface that can take the material. `lens` marks the surfaces that
* also get real edge refraction (they are static, so the per-element filter
* cost is bounded); the others only get the layered CSS material. `layer`
* paints the material on a z-index:-1 ::before layer instead of the element
* itself — a `backdrop-filter` on the element becomes the containing block for
* its `position: fixed` descendants (the sidebar's collapse toggle rides on
* that and must stay viewport-fixed). */
const LG_SURFACES = [
	{
		key: "dialog",
		field: "liquidGlassSurfaceDialog",
		sel: ["[role=dialog]:not([data-menu-material])"],
		pseudo: true,
		lens: true,
		defaultOn: true
	},
	{
		key: "menu",
		field: "liquidGlassSurfaceMenu",
		sel: ["[data-menu-material]", "[role=menu]:not([data-menu-material] *)"],
		pseudo: true,
		lens: false,
		defaultOn: true
	},
	{
		key: "composer",
		field: "liquidGlassSurfaceComposer",
		sel: ["[class*='_composerSeat'] [class*='_card']"],
		pseudo: true,
		lens: true,
		defaultOn: true
	},
	{
		key: "sidebar",
		field: "liquidGlassSurfaceSidebar",
		sel: ["[class*='_sidebarCol']"],
		pseudo: false,
		lens: true,
		defaultOn: false,
		layer: true
	},
	{
		key: "header",
		field: "liquidGlassSurfaceHeader",
		sel: ["[class*='_centerCol'] header"],
		pseudo: false,
		lens: true,
		defaultOn: false
	}
];
/** Numeric knobs: field → [min, max, fallback].
* Fallbacks follow the reference library's `lens(12dp, 24dp)` and its
* `blur(2dp) + saturate(1.5)` vibrancy. */
const LG_NUMBERS = {
	liquidGlassBase: [
		0,
		100,
		0
	],
	liquidGlassBlur: [
		0,
		30,
		2
	],
	liquidGlassRefractionAmount: [
		0,
		40,
		24
	],
	liquidGlassRadius: [
		8,
		32,
		24
	],
	liquidGlassShadow: [
		0,
		100,
		60
	]
};
/**
* The three glass materials the 「玻璃材质」 switch offers (LiquidGlass-Vue
* v0.8.0 `GlassSurface`): `liquid` is the classic clear lens glass, `frosted`
* is the milky soft-focus glass and `hybrid` is frosted with a brighter rim.
*/
const LG_MATERIALS = [
	"liquid",
	"frosted",
	"hybrid"
];
/** Whether a settings value names one of the supported materials. */
const isLiquidGlassMaterial = (value) => typeof value === "string" && LG_MATERIALS.includes(value);
/**
* Per-material scaling of the CSS material tokens.
*
* The frosted / hybrid numbers follow LiquidGlass-Vue v0.8.0 `faceOf()`
* (`FROSTED` / `HYBRID` in glass-surface.ts): a frosted face blurs about 5×
* as far as the liquid lens, drops its saturation to 1.2, lifts its tone
* toward the page's paper (white on a light page, near-black on a dark one —
* our `--dsu-lg-surface` already is that paper) and dims its rim to ≈1/3.
* Hybrid is the same face with the rim light ×1.5. `refraction` keeps a small
* edge bend (the frosted face's bezel/pull) instead of the liquid lens.
*/
const LG_MATERIAL_TUNING = {
	liquid: {
		blur: 1,
		fill: 1,
		sat: 1.5,
		rim: .6,
		face: 1,
		refraction: 1
	},
	frosted: {
		blur: 5,
		fill: 2.4,
		sat: 1.2,
		rim: .42,
		face: 1.8,
		refraction: .3
	},
	hybrid: {
		blur: 4.5,
		fill: 2.2,
		sat: 1.3,
		rim: .95,
		face: 1.5,
		refraction: .3
	}
};
/** Every settings field the material owns (drives reset + host preservation). */
const LG_FIELDS = [
	"liquidGlassEnabled",
	"liquidGlassMaterial",
	...Object.keys(LG_NUMBERS),
	...LG_SURFACES.map((surface) => surface.field)
];
/** Shipped material defaults (the master switch is off until the user opts in). */
const LIQUID_GLASS_DEFAULTS = {
	liquidGlassEnabled: false,
	liquidGlassMaterial: "liquid",
	liquidGlassBase: 0,
	liquidGlassBlur: 2,
	liquidGlassRefractionAmount: 24,
	liquidGlassRadius: 24,
	liquidGlassShadow: 60,
	liquidGlassSurfaceDialog: true,
	liquidGlassSurfaceMenu: true,
	liquidGlassSurfaceComposer: true,
	liquidGlassSurfaceSidebar: false,
	liquidGlassSurfaceHeader: false
};
const clampPercent = (value) => Math.min(100, Math.max(0, value));
/**
* Glass body fill derived from 通透度 (0–100). Higher transparency thins the
* glass body: 0 → 10% (the old default), 100 → 5%.
*/
const liquidGlassFillOf = (base) => .05 + .05 * (1 - clampPercent(base) / 100);
/**
* Underlying surface alpha derived from 通透度 (0–100). Higher transparency
* lets more of the backdrop through: 0 → 100%, 100 → 10%.
*/
const liquidGlassSurfaceAlphaOf = (base) => 1 - .9 * clampPercent(base) / 100;
/** Clamp a number into [lo, hi], falling back when absent/non-finite. */
const clamp = (value, lo, hi, fallback) => {
	const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
	return Math.min(hi, Math.max(lo, n));
};
/**
* Coerce/clamp every material field. Pure.
* @param raw - any settings-shaped object (missing fields take the defaults).
* @returns a normalized material config.
*/
function normalizeLiquidGlass(raw) {
	const source = typeof raw === "object" && raw !== null ? raw : {};
	const out = { ...LIQUID_GLASS_DEFAULTS };
	out.liquidGlassEnabled = source.liquidGlassEnabled === true;
	out.liquidGlassMaterial = isLiquidGlassMaterial(source.liquidGlassMaterial) ? source.liquidGlassMaterial : "liquid";
	for (const [field, range] of Object.entries(LG_NUMBERS)) out[field] = clamp(source[field], range[0], range[1], range[2]);
	for (const surface of LG_SURFACES) out[surface.field] = typeof source[surface.field] === "boolean" ? source[surface.field] : surface.defaultOn;
	return out;
}

//#endregion
//#region src/shared.ts
/** Settings namespace owned by ui-custom (runtime-editable section). */
const UI_CUSTOM_SETTINGS_NS = "ui-custom";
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
/** Guard for a MotionStyle value (unknown ids fall back to the default). */
const isMotionStyle = (value) => typeof value === "string" && MOTION_STYLES.includes(value);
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
/** Guard for a NewChatMotionStyle value (unknown ids fall back to the default). */
const isNewChatMotionStyle = (value) => typeof value === "string" && NEW_CHAT_MOTION_STYLES.includes(value);
/** Default sidebar style when the user-settings document has no override. */
const DEFAULT_SIDEBAR_MOTION_STYLE = "slide-left";
/** Guard for a SidebarMotionStyle value (unknown ids fall back to the default). */
const isSidebarMotionStyle = (value) => typeof value === "string" && SIDEBAR_MOTION_STYLES.includes(value);
/**
* The three curated motion presets, in display order. Personality:
* standard — the shipped defaults (fade-up rows, sliding sidebar, reveal);
* soft — barely-there fades with selection box and settings motion off;
* vivid — a lively cascade (rise-scale rows, sliding sidebar, everything on).
*/
const MOTION_PRESETS = [
	{
		id: "standard",
		config: {
			motionEnabled: true,
			motionStyle: "fade-up",
			sidebarMotionEnabled: true,
			sidebarMotionStyle: "slide-left",
			selectionMotionEnabled: true,
			newChatMotionEnabled: true,
			newChatMotionStyle: "reveal",
			settingsMotionEnabled: true
		}
	},
	{
		id: "soft",
		config: {
			motionEnabled: true,
			motionStyle: "fade",
			sidebarMotionEnabled: true,
			sidebarMotionStyle: "fade",
			selectionMotionEnabled: false,
			newChatMotionEnabled: true,
			newChatMotionStyle: "fade",
			settingsMotionEnabled: false
		}
	},
	{
		id: "vivid",
		config: {
			motionEnabled: true,
			motionStyle: "rise-scale",
			sidebarMotionEnabled: true,
			sidebarMotionStyle: "slide-left",
			selectionMotionEnabled: true,
			newChatMotionEnabled: true,
			newChatMotionStyle: "reveal",
			settingsMotionEnabled: true
		}
	}
];
/** Guard for a MotionPresetId value. */
const isMotionPresetId = (value) => typeof value === "string" && MOTION_PRESETS.some((preset$1) => preset$1.id === value);
/** Default side when the user-settings document has no override. Off by
* default: a fresh install shows no floating history strip until the user
* turns it on in General settings. */
const DEFAULT_HISTORY_POSITION = "off";
/** How many recent turns the strip shows when the user has no override (0 = all). */
const DEFAULT_HISTORY_LIMIT = 10;

//#endregion
//#region src/client/config.ts
const SHORTCUT_DEFAULTS = {
	newConversation: "",
	switchModel: "",
	cycleThinking: "",
	sendMessage: "Enter",
	newline: "Shift+Enter",
	usagePanel: "",
	defaultWorkspace: "",
	modelShortcuts: []
};
/** Shipped defaults: deliberately neutral — stock blue accent, stock fonts,
* liquid glass off. Out of the box the plugin changes nothing. */
const DEFAULTS = {
	...LIQUID_GLASS_DEFAULTS,
	preset: "",
	accent: "#4176e6",
	fontFamily: "",
	codeFontFamily: "",
	fontScale: 1,
	customCss: "",
	customVars: {},
	shortcuts: { ...SHORTCUT_DEFAULTS }
};
/** Clamp a number into [lo, hi], falling back when absent/non-finite. */
const clampNumber = (value, lo, hi, fallback) => {
	const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
	return Math.min(hi, Math.max(lo, n));
};
/** Trim a string, returning the fallback when empty/non-string. */
const cleanString = (value, fallback) => typeof value === "string" && value.trim() !== "" ? value.trim() : fallback;
const toVars = (value) => {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
	const out = {};
	for (const [key, raw] of Object.entries(value)) if (typeof raw === "string" || typeof raw === "number") out[key] = String(raw);
	return out;
};
/** Coerce a shortcuts config: unknown entries dropped, strings trimmed, missing → defaults. */
function normalizeShortcuts(value) {
	const raw = typeof value === "object" && value !== null ? value : {};
	const out = { ...SHORTCUT_DEFAULTS };
	for (const action of SHORTCUT_ACTIONS) out[action] = typeof raw[action] === "string" ? raw[action].trim() : out[action];
	out.defaultWorkspace = typeof raw.defaultWorkspace === "string" ? raw.defaultWorkspace.trim() : "";
	const modelShortcuts = Array.isArray(raw.modelShortcuts) ? raw.modelShortcuts : [];
	out.modelShortcuts = modelShortcuts.filter((entry) => typeof entry === "object" && entry !== null && typeof entry.combo === "string" && typeof entry.provider === "string" && typeof entry.model === "string").map((entry) => ({
		combo: entry.combo.trim(),
		provider: entry.provider.trim(),
		model: entry.model.trim()
	})).filter((entry) => entry.combo !== "" && entry.provider !== "" && entry.model !== "");
	return out;
}
/**
* Resolve the enabled feature set from the loader config. The `features`
* field is a whitelist: absent or empty means every feature mounts (backward
* compatible); present means only the listed features register. Unknown ids
* are dropped. Pure: no DOM access, fully unit-testable.
* @param raw - the profile-level plugin config.
* @returns the set of features to mount.
*/
function resolveFeatures(raw) {
	const list = raw?.features;
	if (!Array.isArray(list) || list.length === 0) return new Set([...FEATURES]);
	return new Set(list.filter((id) => FEATURES.includes(id)));
}
/**
* Merge DEFAULTS ← preset ← explicit config, then coerce/clamp every field.
* Pure: no DOM access, fully unit-testable.
* @param raw - profile-level plugin config (may be partial / malformed).
* @param preset - resolved preset partial (undefined when no preset matched).
* @returns a normalized config ready for the applier.
*/
function normalizeConfig(raw, preset$1) {
	const merged = {
		...DEFAULTS,
		...preset$1,
		...raw
	};
	return {
		preset: cleanString(merged.preset, DEFAULTS.preset),
		accent: cleanString(merged.accent, DEFAULTS.accent),
		fontFamily: typeof merged.fontFamily === "string" ? merged.fontFamily.trim() : "",
		codeFontFamily: typeof merged.codeFontFamily === "string" ? merged.codeFontFamily.trim() : "",
		fontScale: Math.round(clampNumber(merged.fontScale, .9, 1.1, DEFAULTS.fontScale) * 20) / 20,
		customCss: typeof merged.customCss === "string" ? merged.customCss : "",
		customVars: toVars(merged.customVars),
		...normalizeLiquidGlass(merged),
		shortcuts: normalizeShortcuts(merged.shortcuts)
	};
}
/** All supported knob names (drives docs and future settings UI). */
const CONFIG_KEYS = [
	"preset",
	"accent",
	"fontFamily",
	"codeFontFamily",
	"fontScale",
	"customCss",
	"customVars",
	"shortcuts"
];

//#endregion
//#region src/client/liquid-glass/overlay-skin.ts
/** Marks a visual panel adopted by the liquid-glass material. */
const SKIN_ATTR = "data-dsu-lg-skin";
/** Marks a full-viewport wrapper that hosts an adopted panel (material cancelled). */
const SKIN_HOST_ATTR = "data-dsu-lg-skin-host";
/** Marks adopted panels whose computed position is static (needs an anchor for pseudo layers). */
const SKIN_POS_ATTR = "data-dsu-lg-skin-pos";
/** One-shot entrance marker on a freshly adopted panel (removed when the rise ends). */
const SKIN_ENTER_ATTR = "data-dsu-lg-enter";
/** Marks an inner opaque plate flattened to transparent so the glass face shows. */
const FLAT_ATTR = "data-dsu-lg-flat";
/** Opt-out hook: this element and its subtree keep their own backgrounds. */
const KEEP_ATTR = "data-dsu-lg-keep-bg";
/** Host gate attribute for the dialog surface switch. */
const DIALOG_GATE = "data-dsu-lg-dialog";
/** Visible overlay roots that can carry a glass panel. */
const SKIN_CANDIDATE_SELECTOR = "dialog[open],[role=\"dialog\"],[role=\"alertdialog\"],[aria-modal=\"true\"]";
const clamp01 = (value) => value < 0 ? 0 : value > 1 ? 1 : value;
/**
* Parse the computed colour strings Chromium produces for our surfaces:
* `rgb(r, g, b)`, `rgba(r, g, b, a)`, `rgb(r g b / a)` and
* `color(srgb r g b / a)`, plus the `transparent` keyword. Unknown formats
* return `null` (treated as "not a plate", never flattened).
*/
function parseCssColor(input) {
	const text = input.trim().toLowerCase();
	if (text === "") return null;
	if (text === "transparent") return {
		r: 0,
		g: 0,
		b: 0,
		a: 0
	};
	if (text === "white") return {
		r: 1,
		g: 1,
		b: 1,
		a: 1
	};
	if (text === "black") return {
		r: 0,
		g: 0,
		b: 0,
		a: 1
	};
	const legacy = /^rgba?\((.+)\)$/.exec(text);
	if (legacy !== null) {
		const body = legacy[1];
		let parts;
		let alphaText;
		if (body.includes("/")) {
			const [colourPart, alphaPart] = body.split("/");
			parts = colourPart.trim().split(/\s+/);
			alphaText = alphaPart.trim();
		} else {
			parts = body.split(",").map((part) => part.trim());
			if (parts.length === 4) alphaText = parts.pop();
		}
		if (parts.length < 3) return null;
		const channel = (token) => token.endsWith("%") ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token) / 255);
		const alphaOf = (token) => token === void 0 ? 1 : token.endsWith("%") ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token));
		const r = channel(parts[0]);
		const g = channel(parts[1]);
		const b = channel(parts[2]);
		const a = alphaOf(alphaText);
		if ([
			r,
			g,
			b,
			a
		].some((value) => Number.isNaN(value))) return null;
		return {
			r,
			g,
			b,
			a
		};
	}
	const srgb = /^color\(srgb\s+([^)]+)\)$/.exec(text);
	if (srgb !== null) {
		const body = srgb[1];
		let parts;
		let alphaText;
		if (body.includes("/")) {
			const [colourPart, alphaPart] = body.split("/");
			parts = colourPart.trim().split(/\s+/);
			alphaText = alphaPart.trim();
		} else parts = body.trim().split(/\s+/);
		if (parts.length < 3) return null;
		const channel = (token) => token.endsWith("%") ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token));
		const alphaOf = (token) => token === void 0 ? 1 : token.endsWith("%") ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token));
		const r = channel(parts[0]);
		const g = channel(parts[1]);
		const b = channel(parts[2]);
		const a = alphaOf(alphaText);
		if ([
			r,
			g,
			b,
			a
		].some((value) => Number.isNaN(value))) return null;
		return {
			r,
			g,
			b,
			a
		};
	}
	return null;
}
/** Max−min channel spread: 0 = neutral gray, high = a coloured content block. */
function colorChroma(colour) {
	return Math.max(colour.r, colour.g, colour.b) - Math.min(colour.r, colour.g, colour.b);
}
/**
* Should this opaque fill be flattened for the glass to show?
*
* A plate is a neutral, mostly opaque, solid-coloured structural background.
* Neutral keeps it separate from coloured content blocks (treemaps, chart
* series, accent chips); depth/area keep small controls and their scroll
* containers intact. Thresholds are deliberately conservative — a missed
* plate only leaves one opaque patch, while a wrong flatten can erase a
* deliberate surface.
*/
function shouldFlattenPlate(evidence) {
	const { bg, backgroundImage, depth, areaRatio } = evidence;
	if (bg === null) return false;
	if (bg.a < .35) return false;
	if (colorChroma(bg) > .09) return false;
	if (backgroundImage !== "" && backgroundImage !== "none") return false;
	if (areaRatio < .03) return false;
	if (depth > 3 && areaRatio < .2) return false;
	return true;
}
/** Subtrees never treated as plates: controls, media, code, tables. */
const SKIP_SUBTREE = [
	"input",
	"textarea",
	"select",
	"option",
	"button",
	"a",
	"label",
	"img",
	"picture",
	"svg",
	"canvas",
	"video",
	"audio",
	"iframe",
	"object",
	"embed",
	"pre",
	"code",
	"kbd",
	"samp",
	"table",
	"thead",
	"tbody",
	"tfoot",
	"tr",
	"td",
	"th",
	"[contenteditable=\"true\"]",
	"[role=\"button\"]",
	"[role=\"tab\"]",
	"[role=\"menuitem\"]",
	"[role=\"option\"]",
	"[role=\"checkbox\"]",
	"[role=\"switch\"]",
	"[role=\"slider\"]",
	"[role=\"textbox\"]",
	"[role=\"combobox\"]",
	"[role=\"listbox\"]"
].join(",");
function isShown(el, rect) {
	if (rect.width < 2 || rect.height < 2) return false;
	const style = getComputedStyle(el);
	if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false;
	const opacity = parseFloat(style.opacity || "1");
	if (Number.isFinite(opacity) && opacity <= .01) return false;
	return true;
}
/** Find the largest painted card inside a full-viewport wrapper/mask. */
function findPanelInWrapper(wrapper, viewportW, viewportH) {
	const viewportArea = viewportW * viewportH;
	if (viewportArea <= 0) return null;
	const minArea = viewportArea * .03;
	const maxArea = viewportArea * .8;
	let best = null;
	let bestArea = 0;
	let inspected = 0;
	const walk = (parent, depth) => {
		for (const child of parent.children) {
			if (inspected >= 400) return;
			if (!(child instanceof HTMLElement)) continue;
			inspected++;
			if (child.tagName === "SCRIPT" || child.tagName === "STYLE" || child.tagName === "SVG") continue;
			const style = getComputedStyle(child);
			if (style.display === "none" || style.visibility === "hidden") continue;
			const rect = child.getBoundingClientRect();
			if (rect.width >= 140 && rect.height >= 80) {
				const area = rect.width * rect.height;
				const bg = parseCssColor(style.backgroundColor);
				const radius = parseFloat(style.borderTopLeftRadius) || 0;
				const shadowed = style.boxShadow !== "" && style.boxShadow !== "none";
				const painted = bg !== null && bg.a >= .5 || radius >= 6 || shadowed;
				const inside = rect.left >= -1 && rect.top >= -1 && rect.right <= viewportW + 1 && rect.bottom <= viewportH + 1;
				if (painted && inside && area >= minArea && area <= maxArea && area > bestArea) {
					best = child;
					bestArea = area;
				}
			}
			if (depth < 6) walk(child, depth + 1);
		}
	};
	walk(wrapper, 1);
	return best;
}
/**
* Resolve a semantic overlay candidate to the element that should carry the
* glass face. A full-viewport, unrounded, shadow-less wrapper is a mask; its
* large painted inner card wins. Everything else is its own panel.
*/
function resolveOverlayPanel(candidate) {
	if (typeof window === "undefined") return null;
	const rect = candidate.getBoundingClientRect();
	if (rect.width < 80 || rect.height < 48) return null;
	if (!isShown(candidate, rect)) return null;
	const viewportW = window.innerWidth || 0;
	const viewportH = window.innerHeight || 0;
	if (viewportW <= 0 || viewportH <= 0) return candidate;
	const coversViewport = rect.width >= viewportW * .86 && rect.height >= viewportH * .86;
	if (!coversViewport) return candidate;
	const inner = findPanelInWrapper(candidate, viewportW, viewportH);
	if (inner !== null && inner !== candidate) return inner;
	return candidate;
}
/** Collect large opaque plates inside one adopted panel. */
function collectPlateTargets(root, out) {
	const rootRect = root.getBoundingClientRect();
	const rootArea = rootRect.width * rootRect.height;
	if (rootArea <= 0) return;
	const walk = (parent, depth) => {
		for (const child of parent.children) {
			if (!(child instanceof HTMLElement)) continue;
			if (child.hasAttribute(SKIN_ATTR) || child.hasAttribute(SKIN_HOST_ATTR) || child.hasAttribute(KEEP_ATTR)) continue;
			if (child.matches(SKIP_SUBTREE)) continue;
			const rect = child.getBoundingClientRect();
			const areaRatio = rect.width * rect.height / rootArea;
			if (child.getAttribute(FLAT_ATTR) === "1") out.add(child);
			else if (rect.width > 0 && rect.height > 0 && (areaRatio >= .02 || depth <= 3)) {
				const style = getComputedStyle(child);
				const evidence = {
					bg: parseCssColor(style.backgroundColor),
					backgroundImage: style.backgroundImage || "none",
					depth,
					areaRatio
				};
				if (shouldFlattenPlate(evidence)) out.add(child);
			}
			if (depth < 8) walk(child, depth + 1);
		}
	};
	walk(root, 1);
}
/** Remove every adoption attribute (material off / switch off / teardown). */
function clearOverlaySkin() {
	if (typeof document === "undefined") return;
	for (const attr of [
		SKIN_ATTR,
		SKIN_HOST_ATTR,
		SKIN_POS_ATTR,
		SKIN_ENTER_ATTR,
		FLAT_ATTR
	]) for (const el of document.querySelectorAll(`[${attr}]`)) el.removeAttribute(attr);
}
/** Pending entrance-timeout timers per adopted panel. */
const skinEnterTimers = new WeakMap();
/** Play the rise entrance once on a freshly adopted panel, then clear the flag. */
function markSkinEnter(panel$1) {
	const previous = skinEnterTimers.get(panel$1);
	if (previous !== void 0 && typeof window !== "undefined") window.clearTimeout(previous);
	panel$1.setAttribute(SKIN_ENTER_ATTR, "1");
	const clear = () => {
		const timer$1 = skinEnterTimers.get(panel$1);
		if (timer$1 !== void 0 && typeof window !== "undefined") window.clearTimeout(timer$1);
		skinEnterTimers.delete(panel$1);
		if (panel$1.getAttribute(SKIN_ENTER_ATTR) === "1") panel$1.removeAttribute(SKIN_ENTER_ATTR);
	};
	panel$1.addEventListener("animationend", (event) => {
		if (event.target === panel$1) clear();
	}, { once: true });
	if (typeof window !== "undefined") skinEnterTimers.set(panel$1, window.setTimeout(clear, 450));
}
/**
* One full adoption sweep: discover, resolve, adopt, flatten.
*
* Reads (layout + computed style) happen before any attribute write so a
* sweep never interleaves style invalidation with measurements. The sweep is
* bounded to the handful of visible overlay candidates and their subtrees.
*/
function sweepOverlaySkin(lg) {
	if (typeof document === "undefined") return;
	const root = document.documentElement;
	const gate = lg === void 0 ? root.getAttribute(LG_FLAG) === "1" && root.getAttribute(DIALOG_GATE) === "1" : lg !== null && lg.liquidGlassEnabled && lg.liquidGlassSurfaceDialog && root.getAttribute(LG_FLAG) === "1";
	if (!gate) {
		clearOverlaySkin();
		return;
	}
	const chosen = new Set();
	const hosts = new Set();
	for (const node of document.querySelectorAll(SKIN_CANDIDATE_SELECTOR)) {
		if (!(node instanceof HTMLElement)) continue;
		if (node.closest("[data-menu-material]") !== null) continue;
		const panel$1 = resolveOverlayPanel(node);
		if (panel$1 === null) continue;
		chosen.add(panel$1);
		if (panel$1 !== node) hosts.add(node);
	}
	for (const panel$1 of [...chosen]) for (const other of chosen) if (panel$1 !== other && other.contains(panel$1)) {
		chosen.delete(panel$1);
		break;
	}
	for (const panel$1 of chosen) hosts.delete(panel$1);
	const needsAnchor = new Set();
	for (const panel$1 of chosen) if (getComputedStyle(panel$1).position === "static") needsAnchor.add(panel$1);
	const nextFlat = new Set();
	for (const panel$1 of chosen) collectPlateTargets(panel$1, nextFlat);
	for (const el of document.querySelectorAll(`[${SKIN_ATTR}]`)) if (!(el instanceof HTMLElement) || !chosen.has(el)) {
		el.removeAttribute(SKIN_ATTR);
		el.removeAttribute(SKIN_POS_ATTR);
	}
	for (const el of document.querySelectorAll(`[${SKIN_HOST_ATTR}]`)) if (!(el instanceof HTMLElement) || !hosts.has(el)) el.removeAttribute(SKIN_HOST_ATTR);
	for (const el of document.querySelectorAll(`[${FLAT_ATTR}]`)) if (!(el instanceof HTMLElement) || !nextFlat.has(el)) el.removeAttribute(FLAT_ATTR);
	for (const panel$1 of chosen) {
		if (panel$1.getAttribute(SKIN_ATTR) !== "1") {
			panel$1.setAttribute(SKIN_ATTR, "1");
			markSkinEnter(panel$1);
		}
		if (needsAnchor.has(panel$1)) {
			if (panel$1.getAttribute(SKIN_POS_ATTR) !== "1") panel$1.setAttribute(SKIN_POS_ATTR, "1");
		} else if (panel$1.hasAttribute(SKIN_POS_ATTR)) panel$1.removeAttribute(SKIN_POS_ATTR);
		if (panel$1.hasAttribute(SKIN_HOST_ATTR)) panel$1.removeAttribute(SKIN_HOST_ATTR);
	}
	for (const host of hosts) {
		if (host.getAttribute(SKIN_HOST_ATTR) !== "1") host.setAttribute(SKIN_HOST_ATTR, "1");
		if (host.hasAttribute(SKIN_ATTR)) host.removeAttribute(SKIN_ATTR);
		if (host.style.getPropertyValue("--dsu-lg-lens") !== "") host.style.removeProperty("--dsu-lg-lens");
	}
	for (const el of nextFlat) if (el.getAttribute(FLAT_ATTR) !== "1") el.setAttribute(FLAT_ATTR, "1");
}
let skinObserver = null;
let skinRaf = 0;
let skinRafIsTimeout = false;
let skinDelay = null;
let skinInterval = null;
function scheduleSkinSweepNow() {
	if (typeof window === "undefined" || skinRaf !== 0) return;
	if (typeof window.requestAnimationFrame === "function") {
		skinRafIsTimeout = false;
		skinRaf = window.requestAnimationFrame(() => {
			skinRaf = 0;
			sweepOverlaySkin();
		});
	} else {
		skinRafIsTimeout = true;
		skinRaf = window.setTimeout(() => {
			skinRaf = 0;
			sweepOverlaySkin();
		}, 16);
	}
}
/** Coalesce bulk mutations (streaming transcripts, list re-renders). */
function scheduleSkinSweepSoon() {
	if (typeof window === "undefined" || skinDelay !== null) return;
	skinDelay = window.setTimeout(() => {
		skinDelay = null;
		scheduleSkinSweepNow();
	}, 140);
}
/** Start discovering overlays. Idempotent; call from applyLiquidGlass. */
function startOverlaySkin() {
	if (typeof document === "undefined" || typeof window === "undefined" || typeof MutationObserver === "undefined") return;
	if (skinObserver === null) {
		skinObserver = new MutationObserver((records) => {
			let urgent = false;
			let hasElementChange = false;
			for (const record of records) {
				if (record.type === "attributes") {
					urgent = true;
					break;
				}
				if (record.type !== "childList") continue;
				for (const added of record.addedNodes) {
					if (added.nodeType !== 1) continue;
					hasElementChange = true;
					const el = added;
					if (el.matches(SKIN_CANDIDATE_SELECTOR) || el.querySelector(SKIN_CANDIDATE_SELECTOR) !== null) {
						urgent = true;
						break;
					}
				}
				if (urgent) break;
			}
			if (urgent) scheduleSkinSweepNow();
			else if (hasElementChange) scheduleSkinSweepSoon();
		});
		skinObserver.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["open"]
		});
	}
	if (skinInterval === null) skinInterval = window.setInterval(() => {
		if (document.visibilityState === "visible") scheduleSkinSweepNow();
	}, 5e3);
}
/** Stop observing and strip every adoption attribute. */
function stopOverlaySkin() {
	skinObserver?.disconnect();
	skinObserver = null;
	if (typeof window !== "undefined") {
		if (skinInterval !== null) window.clearInterval(skinInterval);
		if (skinDelay !== null) window.clearTimeout(skinDelay);
	}
	skinInterval = null;
	skinDelay = null;
	if (skinRaf !== 0 && typeof window !== "undefined") if (skinRafIsTimeout || typeof window.cancelAnimationFrame !== "function") window.clearTimeout(skinRaf);
	else window.cancelAnimationFrame(skinRaf);
	skinRaf = 0;
	clearOverlaySkin();
}

//#endregion
//#region src/client/liquid-glass/host-material.ts
/** Marks a Host element whose own menu material was adopted by the plugin. */
const HOST_MATERIAL_ATTR = "data-dsu-lg-host-material";
/** Root gate for the menu surface switch. */
const MENU_GATE = "data-dsu-lg-menu";
/** Normalised host menu-material backdrop check (blur 40px + saturate 150%). */
function isHostMenuMaterialBackdrop(value) {
	if (value === null || value === void 0 || value === "") return false;
	const text = value.toLowerCase().replace(/\s+/g, "");
	return /blur\(40px\)/.test(text) && /saturate\((?:1\.5|150%)\)/.test(text);
}
function backdropOf(el, pseudo) {
	const style = getComputedStyle(el, pseudo);
	return style.getPropertyValue("backdrop-filter") || style.getPropertyValue("-webkit-backdrop-filter") || "";
}
/** Does the element or one of its material pseudo layers paint the host menu backdrop? */
function hasHostMenuMaterial(el) {
	if (isHostMenuMaterialBackdrop(backdropOf(el))) return true;
	return isHostMenuMaterialBackdrop(backdropOf(el, "::before")) || isHostMenuMaterialBackdrop(backdropOf(el, "::after"));
}
/**
* Elements that can carry a translucent Host surface. Kept broad on purpose:
* module class hashes change between builds, the suffix tokens do not. Every
* hit still has to pass the computed-style check before it is marked.
*/
const CANDIDATE_SELECTOR = [
	"[class*=\"panel\"]",
	"[class*=\"bar\"]",
	"[class*=\"card\"]",
	"[class*=\"menu\"]",
	"[class*=\"popover\"]",
	"[class*=\"popup\"]",
	"[class*=\"editor\"]",
	"[class*=\"dock\"]",
	"[class*=\"media\"]",
	"[class*=\"list\"]",
	"[class*=\"surface\"]",
	"[class*=\"dialog\"]",
	"[class*=\"overlay\"]",
	"[class*=\"timeline-\"]",
	"[role=\"listbox\"]",
	"[role=\"alert\"]",
	"[role=\"status\"]",
	"[data-testid]",
	"[data-quote-popover]"
].join(",");
/** Surfaces the material sheet already owns (or must leave alone). */
const COVERED_SELECTOR = [
	"[data-menu-material]",
	"[role=\"dialog\"]",
	"[role=\"alertdialog\"]",
	"[aria-modal=\"true\"]",
	"dialog[open]",
	"[role=\"menu\"]",
	"[class*='_composerSeat'] [class*='_card']",
	"[class*='_sidebarCol']",
	"[class*='_centerCol'] header",
	"[class*='_fenceSeat'] [class*='_block']"
].join(",");
/** Controls and embedded content are never material surfaces themselves. */
const SKIP_SELECTOR = [
	"button, a, input, textarea, select, option, label",
	"img, picture, svg, canvas, video, audio, iframe, object, embed",
	"pre, code, kbd, samp, table, thead, tbody, tfoot, tr, td, th",
	"[contenteditable=\"true\"]",
	"[role=\"menuitem\"], [role=\"option\"], [role=\"checkbox\"]",
	"[role=\"switch\"], [role=\"slider\"], [role=\"textbox\"], [role=\"combobox\"]"
].join(",");
function isShownBox(el) {
	const rect = el.getBoundingClientRect();
	if (rect.width < 24 || rect.height < 16) return false;
	const style = getComputedStyle(el);
	if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false;
	const opacity = parseFloat(style.opacity || "1");
	if (Number.isFinite(opacity) && opacity <= .01) return false;
	return true;
}
function isEligible(el) {
	if (!el.isConnected || el.matches(SKIP_SELECTOR)) return false;
	if (el.closest("[data-dsu-lg-keep-bg]") !== null) return false;
	if (el.closest(COVERED_SELECTOR) !== null) return false;
	return isShownBox(el);
}
function collectCandidates(root, out) {
	if (root instanceof HTMLElement && root.matches(CANDIDATE_SELECTOR)) out.add(root);
	for (const el of root.querySelectorAll(CANDIDATE_SELECTOR)) if (el instanceof HTMLElement) out.add(el);
}
/** Apply the current adoption set, keeping existing markers sticky while connected. */
function adoptFrom(candidates) {
	const chosen = new Set();
	for (const el of document.querySelectorAll(`[${HOST_MATERIAL_ATTR}]`)) if (el instanceof HTMLElement && el.isConnected) chosen.add(el);
	for (const el of candidates) {
		if (chosen.has(el) || !isEligible(el)) continue;
		if (hasHostMenuMaterial(el)) chosen.add(el);
	}
	for (const el of [...chosen]) for (const other of chosen) if (other !== el && other.contains(el)) {
		chosen.delete(el);
		break;
	}
	for (const el of document.querySelectorAll(`[${HOST_MATERIAL_ATTR}]`)) if (!(el instanceof HTMLElement) || !chosen.has(el)) el.removeAttribute?.(HOST_MATERIAL_ATTR);
	for (const el of chosen) if (el.getAttribute(HOST_MATERIAL_ATTR) !== "1") el.setAttribute(HOST_MATERIAL_ATTR, "1");
}
function gateOn(lg) {
	const root = document.documentElement;
	if (root.getAttribute(LG_FLAG) !== "1") return false;
	if (lg === void 0) return root.getAttribute(MENU_GATE) === "1";
	return lg !== null && lg.liquidGlassEnabled && lg.liquidGlassSurfaceMenu;
}
/** One full adoption sweep over the current document. */
function sweepHostMaterial(lg) {
	if (typeof document === "undefined") return;
	if (!gateOn(lg)) {
		clearHostMaterial();
		return;
	}
	const candidates = new Set();
	collectCandidates(document, candidates);
	adoptFrom(candidates);
}
/** Remove every host-material marker. */
function clearHostMaterial() {
	if (typeof document === "undefined") return;
	for (const el of document.querySelectorAll(`[${HOST_MATERIAL_ATTR}]`)) el.removeAttribute(HOST_MATERIAL_ATTR);
}
let hostObserver = null;
let hostInterval = null;
let hostRaf = 0;
let hostRafIsTimeout = false;
const hostPending = new Set();
function scheduleHostFlush() {
	if (typeof window === "undefined" || hostRaf !== 0) return;
	if (typeof window.requestAnimationFrame === "function") {
		hostRafIsTimeout = false;
		hostRaf = window.requestAnimationFrame(() => {
			hostRaf = 0;
			flushHostPending();
		});
	} else {
		hostRafIsTimeout = true;
		hostRaf = window.setTimeout(() => {
			hostRaf = 0;
			flushHostPending();
		}, 16);
	}
}
function flushHostPending() {
	if (!gateOn()) {
		hostPending.clear();
		clearHostMaterial();
		return;
	}
	const batch = [...hostPending];
	hostPending.clear();
	if (batch.length > 0) adoptFrom(batch);
}
function onHostMutations(records) {
	for (const record of records) {
		if (record.type === "attributes") {
			if (record.target instanceof HTMLElement && record.target.matches(CANDIDATE_SELECTOR)) hostPending.add(record.target);
			continue;
		}
		for (const added of record.addedNodes) if (added instanceof Element) collectCandidates(added, hostPending);
	}
	if (hostPending.size > 0) scheduleHostFlush();
}
/** Start watching the shell for host material surfaces. Idempotent. */
function startHostMaterial() {
	if (typeof document === "undefined" || typeof window === "undefined") return;
	if (hostObserver === null && typeof MutationObserver !== "undefined") {
		hostObserver = new MutationObserver(onHostMutations);
		hostObserver.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: [
				"hidden",
				"open",
				"aria-hidden",
				"class"
			]
		});
	}
	if (hostInterval === null) hostInterval = window.setInterval(() => {
		if (document.visibilityState === "visible") sweepHostMaterial();
	}, 5e3);
}
/** Stop observing and strip every host-material marker. */
function stopHostMaterial() {
	hostObserver?.disconnect();
	hostObserver = null;
	if (typeof window !== "undefined") {
		if (hostInterval !== null) window.clearInterval(hostInterval);
		if (hostRaf !== 0) if (hostRafIsTimeout || typeof window.cancelAnimationFrame !== "function") window.clearTimeout(hostRaf);
		else window.cancelAnimationFrame(hostRaf);
	}
	hostInterval = null;
	hostRaf = 0;
	hostPending.clear();
	clearHostMaterial();
}

//#endregion
//#region src/client/liquid-glass/liquid-glass.ts
/** Style element id (fallback host for the material rules). */
const LG_STYLE_ID = "dsu-liquid-glass-style";
/** SVG host for the per-element refraction filters. */
const LG_SVG_ID = "dsu-liquid-glass-svg";
/** Root attribute carrying the selected 玻璃材质 (liquid | frosted | hybrid). */
const LG_MATERIAL_ATTR = "data-dsu-lg-material";
const SVG_NS = "http://www.w3.org/2000/svg";
/** Set while a scroll gesture is in flight (see startLgScroll). */
const LG_SCROLL_FLAG = "data-dsu-lg-scrolling";
/** Repeated scroll events on one target within this window form a gesture. */
const LG_SCROLL_BURST_MS = 120;
/** Scroll containers inside these surfaces move their own content, not the
* backdrop behind the glass, so the material must keep its blur and lens. */
const LG_SCROLL_INSIDE_SELECTOR = [
	"[role=\"dialog\"]",
	"[role=\"alertdialog\"]",
	"[aria-modal=\"true\"]",
	"dialog[open]",
	`[${SKIN_ATTR}='1']`,
	"[data-menu-material]",
	"[role=\"menu\"]",
	"[role=\"listbox\"]",
	"[data-dsu-gsel-panel]",
	`[${HOST_MATERIAL_ATTR}='1']`
].join(",");
/** Longest side of a rasterised displacement map, in device-independent px.
* The map is stretched back to the surface by feImage, so its resolution only
* has to describe the edge band, not the surface (a 800×702 dialog used to
* rasterise 562k pixels on every refraction change). */
const LENS_MAP_MAX = 512;
/** How long after the last scroll event the material goes back to full cost. */
const LG_SCROLL_TAIL = 220;
/** Legacy surface-alpha properties from the removed per-surface opacity knobs. */
const LEGACY_ALPHA_VARS = [
	"--dsu-sidebar-alpha",
	"--dsu-chat-alpha",
	"--dsu-input-alpha",
	"--dsu-code-alpha",
	"--dsu-dark-alpha"
];
/** Last applied (already normalized) material config; also drives live preview. */
let lgState = null;
/** The material block is known to be in a style tag (set by ensure, cleared
* when the material is disabled; sweep still re-checks after host rebuilds). */
let lgStyleReady = false;
/** Whether the first synchronous overlay-skin sweep already ran; later applies
* coalesce into one sweep per frame (lgSkinRaf). */
let lgSkinPrimed = false;
let lgSkinRaf = 0;
/** Whether the host menu-material sweep already primed for this material session. */
let lgHostPrimed = false;
/** Material knobs that change the lens raster: they need a filter rebuild.
* The rest of the numeric knobs only move CSS custom properties. */
const LG_LENS_FIELDS = new Set(["liquidGlassRefractionAmount", "liquidGlassRadius"]);
const LG_SURFACE_FIELDS = new Set(LG_SURFACES.map((surface) => surface.field));
/** The stylesheet: the shared material + specular rim layers (all gated). */
function liquidGlassCss() {
	const gate = (surface, extra = "") => surface.sel.map((sel) => `html[${LG_FLAG}='1']${extra}[data-dsu-lg-${surface.key}='1'] ${sel}`).join(",");
	const surfaceOf = (key) => LG_SURFACES.find((surface) => surface.key === key);
	const dialogSurface = surfaceOf("dialog");
	const menuSurface = surfaceOf("menu");
	const dialogGate = gate(dialogSurface);
	const menuGate = gate(menuSurface);
	const hostMaterialGate = `html[${LG_FLAG}='1'][data-dsu-lg-menu='1'] [${HOST_MATERIAL_ATTR}='1']`;
	const isLayered = (surface) => "layer" in surface && surface.layer === true;
	const directSurfaces = LG_SURFACES.filter((surface) => !isLayered(surface));
	const layeredSurfaces = LG_SURFACES.filter(isLayered);
	const skinSel = `html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_ATTR}='1']`;
	const body = [
		...directSurfaces.map((surface) => gate(surface)),
		hostMaterialGate,
		skinSel
	].join(",");
	const pseudoSurfaces = LG_SURFACES.filter((surface) => surface.pseudo);
	const pseudoParts = pseudoSurfaces.flatMap((surface) => gate(surface).split(","));
	const backdrop = "blur(calc(var(--dsu-lg-blur) * var(--dsu-lg-blur-mul, 1))) saturate(var(--dsu-lg-sat)) brightness(calc(var(--dsu-lg-bright) * var(--dsu-lg-bright-mul, 1))) var(--dsu-lg-lens-gate, var(--dsu-lg-lens, ))";
	const menuRadiusSel = `${menuGate},${hostMaterialGate}`;
	const radiusRules = [...LG_SURFACES.filter((surface) => surface.pseudo).map((surface) => {
		const factor = surface.key === "menu" ? ".67" : surface.key === "composer" ? "1.17" : "1";
		const sel = surface.key === "menu" ? menuRadiusSel : gate(surface);
		return `${sel}{--dsu-lg-r:calc(var(--dsu-lg-radius, 24px) * ${factor})}\n${sel}{border-radius:calc(var(--dsu-lg-radius, 24px) * ${factor})!important}`;
	}), `${skinSel}{--dsu-lg-r:calc(var(--dsu-lg-radius, 24px) * 1)}\n${skinSel}{border-radius:calc(var(--dsu-lg-radius, 24px) * 1)!important}`].join("\n");
	const anchorRule = pseudoParts.length === 0 ? "" : `@layer{${[...pseudoParts, hostMaterialGate].join(",")}{position:relative}}`;
	const skinAnchorRule = `@layer{${skinSel}[${SKIN_POS_ATTR}='1']{position:relative}}`;
	const RIM_ARC = "var(--dsu-lg-r, 24px)";
	const rimArc = (notch) => {
		const steps = 13;
		return Array.from({ length: steps }, (_, i) => {
			const degree = (notch ? 45 : 135) + i * 90 / (steps - 1);
			const strength = Math.abs(Math.cos(degree * Math.PI / 180));
			return `color-mix(in srgb, black, var(--dsu-lg-rim-color) ${(strength * 100).toFixed(1)}%) ${(i * 90 / (steps - 1)).toFixed(1)}deg`;
		}).join(",");
	};
	const rimRule = () => {
		const parts = [
			...pseudoSurfaces.flatMap((surface) => gate(surface).split(",")),
			hostMaterialGate,
			skinSel
		].map((sel) => `${sel}::before`);
		if (parts.length === 0) return "";
		return `${parts.join(",")}{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;z-index:3;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:0!important;background:conic-gradient(from 270deg at 100% 100%,${rimArc(false)}) 0 0/${RIM_ARC} ${RIM_ARC} no-repeat,conic-gradient(from 0deg at 0 100%,${rimArc(true)}) 100% 0/${RIM_ARC} ${RIM_ARC} no-repeat,conic-gradient(from 90deg at 0 0,${rimArc(false)}) 100% 100%/${RIM_ARC} ${RIM_ARC} no-repeat,conic-gradient(from 180deg at 100% 0,${rimArc(true)}) 0 100%/${RIM_ARC} ${RIM_ARC} no-repeat,color-mix(in srgb, var(--dsu-lg-rim-color) 70.7%, transparent);background-origin:border-box;opacity:calc(var(--dsu-lg-rim-a) * var(--dsu-lg-rim-boost, 1) * .8333);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;mix-blend-mode:plus-lighter}`;
	};
	const shadow = "0 var(--dsu-lg-shadow-y, 0px) var(--dsu-lg-shadow-b, 0px) color-mix(in srgb, var(--dsu-lg-depth) calc(var(--dsu-lg-shadow-a, 0) * 100%), transparent)";
	const material = `background-color:color-mix(in srgb, var(--dsu-lg-surface) max(var(--dsu-lg-fill-floor, 0%), calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 100%)), transparent)!important;background-image:linear-gradient(180deg, color-mix(in srgb, white calc(var(--dsu-lg-face, 0) * var(--dsu-lg-face-mul, 1) * 100%), transparent), transparent 60%),linear-gradient(180deg, color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 125%), transparent), color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 50%), transparent) 55%, color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 100%), transparent))!important;backdrop-filter:${backdrop}!important;-webkit-backdrop-filter:${backdrop}!important;box-shadow:var(--dsu-lg-shadow),inset 0 calc(var(--dsu-lg-rh) * -.5) var(--dsu-lg-rh) color-mix(in srgb, var(--dsu-lg-depth) calc(var(--dsu-lg-depth-a) * 100%), transparent)`;
	const layeredRules = layeredSurfaces.map((surface) => {
		const sels = gate(surface).split(",");
		return `${sels.join(",")}{position:relative;isolation:isolate;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}\n${sels.map((sel) => `${sel}::before`).join(",")}{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;${material}}`;
	}).join("\n");
	const skinCancel = `html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_HOST_ATTR}='1']{background-color:var(--dsu-lg-host-scrim, rgb(0 0 0 / .46))!important;background-image:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;border-radius:0!important;--dsu-lg-lens-gate:blur(0px)}\nhtml[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_HOST_ATTR}='1']::before,\nhtml[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_HOST_ATTR}='1']::after{content:none!important;display:none!important}`;
	const skinFlat = `html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${FLAT_ATTR}='1']{background-color:transparent!important;background-image:none!important}`;
	const menuMaterialChild = `html[${LG_FLAG}='1'][data-dsu-lg-menu='1'] [data-menu-material] > [class*='_material']{display:none!important}`;
	const scrolledDialog = gate(dialogSurface, `[${LG_SCROLL_FLAG}='1']`);
	const scrolledSkin = `html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_ATTR}='1']`;
	const scrolledMenu = gate(menuSurface, `[${LG_SCROLL_FLAG}='1']`);
	const scrolledHostMaterial = `html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-menu='1'] [${HOST_MATERIAL_ATTR}='1']`;
	return `@property --dsu-lg-fill{syntax:'<number>';inherits:true;initial-value:.1}
@property --dsu-lg-rim-a{syntax:'<number>';inherits:true;initial-value:.6}
html[${LG_FLAG}='1'] body{--dsu-lg-surface:var(--dsw-static-neutral-bluish-00);--dsu-lg-rim-color:var(--dsw-static-neutral-bluish-00);--dsu-lg-edge:var(--dsw-static-neutral-bluish-950);--dsu-lg-depth:var(--dsw-static-neutral-bluish-950);--dsu-lg-shadow:${shadow}}
html[${LG_FLAG}='1'] body[data-ds-dark-theme]{--dsu-lg-surface:var(--dsw-static-neutral-bluish-850);--dsu-lg-edge:var(--dsw-static-neutral-bluish-00);--dsu-lg-depth:var(--dsw-static-neutral-bluish-1000, black)}
${body}{${material}}
${layeredRules}
/* Surface tiers: small menus read denser and lighter; the composer sits
   between the menu and the dialog. The shadow is no longer scaled per tier.
   Menus also carry a fill floor: they are text surfaces sitting right on top
   of page rows, and at high 通透度 whatever is behind (an accent-filled
   slider track) reads through the body. The menu has no lens (fields.ts), so
   the only remaining backdrop effect is its blur. */
${dialogGate},${skinSel}{--dsu-lg-blur-mul:2;--dsu-lg-bright-mul:1.05;--dsu-lg-face:.06}
/* The dialog face sits on a dimmed dark page: the stock dark surface tint is
   itself gray, so a low-fill pane reads as a flat gray slab under the rim.
   A wider frost (2× the user's blur), a slight backdrop lift and a faint
   white top-face wash give the pane a soft glass read without turning it
   opaque; menus keep their own denser tier above. */
${menuGate},${hostMaterialGate}{--dsu-lg-fill-mul:1.6;--dsu-lg-blur-mul:2.4;--dsu-lg-face:.065;--dsu-lg-bright-mul:1.04;--dsu-lg-fill-floor:58%;/* A menu is a text surface sitting right on page rows. It used to keep a
   96% floor and a 3.5px blur, which read as a flat opaque slab with a rim
   (the same symptom the dialog plates had); a bright accent slider behind
   showed through as a blue band. At 58% floor + 2.4× blur (≈12px) + a top
   wash the backdrop melts into soft colour instead of readable bands,
   and labels still hold on white/coloured strips. The host portals menus
   inside the settings dialog, so the dialog's inline lens variable is
   inherited by a card-sized element wearing the dialog-sized refraction
   lens — that bent the slider into a band along the rim. Gate it off here
   (the same knob the scroll gate uses); fields.ts marks menus lens:false. */
--dsu-lg-lens-gate:blur(0px)}
html[${LG_FLAG}='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']{--dsu-lg-fill-mul:1.25}
html[${LG_FLAG}='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']:focus-within{--dsu-lg-rim-boost:1.4}
/* Press/drag response (the library's layerBlock, linearised for CSS): scale
   +2% while pressed and 5% of the drag offset, both written by the pointer
   tracker. Anisotropic scaleX/scaleY would need two more variables and is
   left out. */
${menuGate},
html[${LG_FLAG}='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']{transition:transform .18s cubic-bezier(.2,.9,.2,1.2);transform:translate(calc(var(--dsu-lg-drag-x, 0px) * .05),calc(var(--dsu-lg-drag-y, 0px) * .05)) scale(calc(1 + var(--dsu-lg-press, 0) * .02))}
html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] body:not([data-ds-dark-theme]) [role='dialog']:not([data-menu-material]){text-shadow:0 1px 0 color-mix(in srgb, var(--dsu-lg-edge) 12%, transparent)}
html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] body:not([data-ds-dark-theme]) [${SKIN_ATTR}='1']{text-shadow:0 1px 0 color-mix(in srgb, var(--dsu-lg-edge) 12%, transparent)}
${radiusRules}
${anchorRule}
${skinAnchorRule}
${rimRule()}
/* Overlay skin adoption (overlay-skin.ts): a mask that hosts an adopted
   panel gives its static role=dialog material back to the page, and opaque
   plates inside an adopted panel turn transparent so the glass face shows. */
${skinCancel}
${skinFlat}
${menuMaterialChild}
/* While a scroll gesture is in flight the dialog drops its refraction lens:
   scrolling turns the backdrop into new damage on every frame, and this is
   the one element whose filter chain (feImage + displacement) is measured per
   frame rather than once. The edge band is not legible while the content
   moves anyway, and the lens comes back ≈220ms after the wheel stops. */
${scrolledDialog},${scrolledSkin}{--dsu-lg-lens-gate:blur(0px)}
/* A menu keeps its backdrop-filter while the page scrolls underneath, and the
   compositor freezes that snapshot until the gesture ends — the pre-scroll
   content (an accent slider) stayed painted inside the card, which reads as the
   page piercing it. The body is ~solid already, so dropping the filter for the
   duration of the gesture costs nothing visible. */
${scrolledMenu},${scrolledHostMaterial}{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
/* Press glow (the reference kit's GLOW): a soft light blooms at the press
   point of a control inside an enabled surface. The layer is fixed over the
   control's rect (clipped to its border radius) and removed when the
   animation ends (see pressLgGlow). Menu choices take the lighter, wider
   selection light (GLOW.select). Plain alpha on purpose: a screen-blended
   (mix-blend-mode) layer on body makes Chromium 152 drop every dialog's
   backdrop-filter while the layer exists (the glass flattens sharp on each
   press); white-on-dark alpha already lands on the same additive tone. */
.dsu-lg-glow{position:fixed;pointer-events:none;z-index:2147483000;overflow:hidden;border-radius:var(--dsu-lg-glow-r,12px)}
.dsu-lg-glow i{position:absolute;left:var(--dsu-lg-glow-x,50%);top:var(--dsu-lg-glow-y,50%);width:var(--dsu-lg-glow-d,120px);height:var(--dsu-lg-glow-d,120px);margin:calc(var(--dsu-lg-glow-d,120px) / -2) 0 0 calc(var(--dsu-lg-glow-d,120px) / -2);border-radius:50%;background:radial-gradient(circle closest-side, rgb(255 255 255 / var(--dsu-lg-glow-a,.42)), rgb(255 255 255 / 0) 100%);animation:dsuLgGlow var(--dsu-lg-glow-t,.62s) cubic-bezier(.22,.9,.24,1) both}
@keyframes dsuLgGlow{0%{opacity:0;scale:.3}18%{opacity:1}42%{opacity:1}100%{opacity:0;scale:1.5}}
@keyframes dsuLgGlowFade{0%{opacity:0}20%{opacity:1}100%{opacity:0}}
/* Panel entrance (overlay-skin adoption): a one-shot rise, its attribute
   removed on animationend / timeout (see markSkinEnter). */
html[${LG_FLAG}='1'] [${SKIN_ATTR}='1'][${SKIN_ENTER_ATTR}='1']{animation:dsuLgRise .26s cubic-bezier(.2,.8,.2,1) both}
@keyframes dsuLgRise{from{opacity:0;translate:0 10px;scale:.985;filter:blur(6px)}}
@keyframes dsuLgRiseFade{from{opacity:0}}
@media (prefers-reduced-motion: reduce){.dsu-lg-glow i{animation-name:dsuLgGlowFade}html[${LG_FLAG}='1'] [${SKIN_ATTR}='1'][${SKIN_ENTER_ATTR}='1']{animation-name:dsuLgRiseFade}}`;
}
const LG_CSS_START = "/* dsu-liquid-glass:start */";
const LG_CSS_END = "/* dsu-liquid-glass:end */";
const LG_HOST_STYLE = "style[data-plugin-css$=\"/custom.module.css\"]";
/** The material stylesheet, built once: it depends on nothing but the surface
* table, yet every settings-slider tick used to rebuild the whole ~6KB string. */
let lgCssCache = null;
const materialCss = () => lgCssCache ??= liquidGlassCss();
/** Append the material rules to the style tag the host already manages.
* A standalone <style> is periodically swept away by the host, so the rules
* must live with the plugin's own CSS module. They are all gated by
* `html[data-dsu-lg='1']`, so leaving them in place while the material is off
* is harmless. */
function ensureLiquidGlassStyle() {
	if (typeof document === "undefined") return;
	const block = `${LG_CSS_START}\n${materialCss()}\n${LG_CSS_END}`;
	let tag = document.querySelector(LG_HOST_STYLE);
	if (tag === null) {
		tag = document.getElementById(LG_STYLE_ID);
		if (tag === null) {
			tag = document.createElement("style");
			tag.id = LG_STYLE_ID;
			tag.dataset.plugin = "dsh-LiquidGlass-ui";
			document.head.appendChild(tag);
		}
	}
	const current = tag.textContent ?? "";
	const start$1 = current.indexOf(LG_CSS_START);
	if (start$1 === -1 || current.indexOf(LG_CSS_END, start$1) === -1) tag.textContent = `${current}\n${block}`;
	else {
		const end = current.indexOf(LG_CSS_END, start$1) + LG_CSS_END.length;
		const next = current.slice(0, start$1) + block + current.slice(end);
		if (next !== current) tag.textContent = next;
	}
	lgStyleReady = true;
}
function hasLiquidGlassStyle() {
	if (typeof document === "undefined") return false;
	const tag = document.querySelector(LG_HOST_STYLE) ?? document.getElementById(LG_STYLE_ID);
	return tag !== null && (tag.textContent ?? "").includes(LG_CSS_START);
}
/** Write every material knob as a CSS custom property. Unchanged values are
* skipped: a write on <html> invalidates style for the whole document, and a
* slider tick only ever moves one knob. */
function writeLiquidVars(root, lg) {
	const set = (name, value) => {
		if (root.style.getPropertyValue(name) === value) return;
		root.style.setProperty(name, value);
	};
	const tuning = LG_MATERIAL_TUNING[lg.liquidGlassMaterial] ?? LG_MATERIAL_TUNING.liquid;
	set("--dsu-lg-fill", (liquidGlassFillOf(lg.liquidGlassBase) * tuning.fill).toFixed(3));
	set("--dsu-lg-blur", `${lg.liquidGlassBlur * tuning.blur}px`);
	set("--dsu-lg-sat", String(tuning.sat));
	set("--dsu-lg-bright", "1");
	set("--dsu-lg-rh", `${lg.liquidGlassRefractionAmount / 2}px`);
	set("--dsu-lg-rim-a", String(tuning.rim));
	set("--dsu-lg-face-mul", String(tuning.face));
	set("--dsu-lg-radius", `${lg.liquidGlassRadius}px`);
	set("--dsu-lg-depth-a", ".22");
	set("--dsu-lg-shadow-y", `${Math.round(lg.liquidGlassShadow / 15)}px`);
	set("--dsu-lg-shadow-b", `${Math.round(lg.liquidGlassShadow * .4)}px`);
	set("--dsu-lg-shadow-a", lg.liquidGlassShadow > 0 ? (lg.liquidGlassShadow * .0017).toFixed(3) : "0");
}
/** Apply the material to the document. */
function applyLiquidGlass(config) {
	if (typeof document === "undefined") return;
	const source = config !== null && typeof config === "object" && config.liquidGlassEnabled === void 0 && lgState !== null ? {
		...lgState,
		...config
	} : config;
	const lg = normalizeLiquidGlass(source);
	lgState = lg;
	const root = document.documentElement;
	if (!lg.liquidGlassEnabled) {
		disableLiquidGlass();
		return;
	}
	ensureLiquidGlassStyle();
	root.setAttribute(LG_FLAG, "1");
	if (root.getAttribute(LG_MATERIAL_ATTR) !== lg.liquidGlassMaterial) root.setAttribute(LG_MATERIAL_ATTR, lg.liquidGlassMaterial);
	for (const surface of LG_SURFACES) {
		const on = lg[surface.field];
		if (on !== (root.getAttribute(`data-dsu-lg-${surface.key}`) === "1")) if (on) root.setAttribute(`data-dsu-lg-${surface.key}`, "1");
		else root.removeAttribute(`data-dsu-lg-${surface.key}`);
	}
	writeLiquidVars(root, lg);
	if (lg.liquidGlassSurfaceDialog) {
		startOverlaySkin();
		if (!lgSkinPrimed) {
			lgSkinPrimed = true;
			sweepOverlaySkin(lg);
		} else scheduleOverlaySweep();
	} else {
		lgSkinPrimed = false;
		sweepOverlaySkin(null);
	}
	if (lg.liquidGlassSurfaceMenu) {
		startHostMaterial();
		if (!lgHostPrimed) {
			lgHostPrimed = true;
			sweepHostMaterial(lg);
		}
	} else {
		lgHostPrimed = false;
		stopHostMaterial();
	}
	startLgPointer();
	startLgScroll();
	const alpha = `${Math.round(liquidGlassSurfaceAlphaOf(lg.liquidGlassBase) * 100)}%`;
	if (root.style.getPropertyValue("--dsu-surface-alpha") !== alpha) root.style.setProperty("--dsu-surface-alpha", alpha);
	for (const name of LEGACY_ALPHA_VARS) root.style.removeProperty(name);
	if (lg.liquidGlassRefractionAmount > 0) {
		startLiquidLens();
		if (lgLensPrimed) scheduleLgSweep();
		else {
			lgLensPrimed = true;
			sweepLiquidLens(lgState);
		}
	} else stopLiquidLens();
}
/** Preview one field without persisting it (settings panel live drag).
* Numeric knobs take a fast path that only writes the CSS variables they
* move; the full apply (stylesheet scan, overlay sweep, alpha sync) runs only
* for structural changes. */
function previewLiquidGlass(field, value) {
	if (lgState === null) return;
	const next = normalizeLiquidGlass({
		...lgState,
		[field]: value
	});
	const structural = field === "liquidGlassEnabled" || field === "liquidGlassMaterial" || LG_SURFACE_FIELDS.has(field);
	if (structural || typeof document === "undefined") {
		applyLiquidGlass(next);
		return;
	}
	lgState = next;
	const root = document.documentElement;
	if (!next.liquidGlassEnabled) {
		disableLiquidGlass();
		return;
	}
	if (!lgStyleReady) ensureLiquidGlassStyle();
	writeLiquidVars(root, next);
	if (field === "liquidGlassBase") {
		const alpha = `${Math.round(liquidGlassSurfaceAlphaOf(next.liquidGlassBase) * 100)}%`;
		if (root.style.getPropertyValue("--dsu-surface-alpha") !== alpha) root.style.setProperty("--dsu-surface-alpha", alpha);
	}
	if (LG_LENS_FIELDS.has(field)) if (next.liquidGlassRefractionAmount > 0) {
		startLiquidLens();
		if (lgLensPrimed) scheduleLgSweep();
		else {
			lgLensPrimed = true;
			sweepLiquidLens(next);
		}
	} else stopLiquidLens();
}
/** Coalesce overlay-skin sweeps into the next frame. */
function scheduleOverlaySweep() {
	if (typeof window === "undefined" || lgSkinRaf !== 0) return;
	lgSkinRaf = window.requestAnimationFrame(() => {
		lgSkinRaf = 0;
		if (lgState !== null && lgState.liquidGlassSurfaceDialog) sweepOverlaySkin(lgState);
	});
}
/** Remove the material and every trace of it. */
function disableLiquidGlass() {
	if (typeof document === "undefined") return;
	const root = document.documentElement;
	root.removeAttribute(LG_FLAG);
	root.removeAttribute(LG_SCROLL_FLAG);
	root.removeAttribute(LG_MATERIAL_ATTR);
	if (lgSkinRaf !== 0 && typeof window !== "undefined") window.cancelAnimationFrame(lgSkinRaf);
	lgSkinRaf = 0;
	lgSkinPrimed = false;
	lgHostPrimed = false;
	lgStyleReady = false;
	for (const surface of LG_SURFACES) root.removeAttribute(`data-dsu-lg-${surface.key}`);
	stopOverlaySkin();
	stopHostMaterial();
	stopLgPointer();
	stopLgScroll();
	stopLiquidLens();
	root.style.removeProperty("--dsu-surface-alpha");
	for (const name of LEGACY_ALPHA_VARS) root.style.removeProperty(name);
	lgState = null;
}
/** Elements that currently own a refraction filter. */
const lgLensElements = new Set();
let lgLensTimer = null;
let lgLensSweepTimer = null;
let lgLensMutation = null;
let lgLensResize = null;
/** Coalesced sweep for the current frame (0 = none scheduled). */
let lgSweepRaf = 0;
/** Whether the synchronous first sweep already ran for this material session. */
let lgLensPrimed = false;
/** Sweep at most once per frame. A slider drag or a burst of host mutations
* used to run a full synchronous sweep — six querySelectorAll passes plus a
* getBoundingClientRect/getComputedStyle per surface — on every event. */
function scheduleLgSweep() {
	if (typeof window === "undefined" || lgSweepRaf !== 0) return;
	lgSweepRaf = window.requestAnimationFrame(() => {
		lgSweepRaf = 0;
		sweepLiquidLens(lgState);
	});
}
/** Per-element generated filter id + last rasterized-map signature. */
const lgLensIds = new WeakMap();
const lgLensSignatures = new WeakMap();
/** LRU cache of rasterised displacement maps (data URLs). */
const lgLensMapCache = new Map();
const LG_LENS_MAP_CACHE_MAX = 12;
/** The SVG host that carries every generated filter. */
function liquidLensDefs() {
	let svg = document.getElementById(LG_SVG_ID);
	if (svg === null) {
		const created = document.createElementNS(SVG_NS, "svg");
		created.id = LG_SVG_ID;
		created.setAttribute("width", "0");
		created.setAttribute("height", "0");
		created.style.position = "absolute";
		created.style.pointerEvents = "none";
		created.appendChild(document.createElementNS(SVG_NS, "defs"));
		document.body.appendChild(created);
		svg = created;
	}
	return svg.firstElementChild ?? svg;
}
/**
* Rasterise the displacement map for one rounded rectangle: R = x offset,
* G = y offset, 128 = neutral, alpha opaque (a map with a translucent alpha
* loses channel precision on its way through the filter, so one map carries
* one vector). Four details follow the library's shader and are what make
* the edge read as a folded lens rather than a smear: the profile is
* `circleMap(x) = 1 - sqrt(1 - x²)` (infinite slope at the border), the
* normal is the SDF gradient of the rounded rect with an inflated corner
* radius, `dome` folds the radial direction into that normal (the depth
* effect), and the offsets point inward (the caller negates the displacement
* scale), so the band samples backdrop that lies inside the border box
* instead of the clamped pixels beyond it.
*/
function buildLensMap(width, height, radius, band) {
	const cw = Math.max(2, Math.round(width));
	const ch = Math.max(2, Math.round(height));
	const cacheKey = `${cw}x${ch}:${radius.toFixed(2)}:${band.toFixed(2)}`;
	const cached = lgLensMapCache.get(cacheKey);
	if (cached !== void 0) {
		lgLensMapCache.delete(cacheKey);
		lgLensMapCache.set(cacheKey, cached);
		return cached;
	}
	const canvas = document.createElement("canvas");
	canvas.width = cw;
	canvas.height = ch;
	const context = canvas.getContext("2d");
	const raster = context?.createImageData(cw, ch) ?? null;
	if (context === null || raster === null) return "";
	const plain = raster.data;
	const r = Math.max(0, Math.min(radius, cw / 2, ch / 2));
	const halfW = cw / 2;
	const halfH = ch / 2;
	const bandPx = Math.max(1, Math.min(band, Math.min(cw, ch) / 2));
	const gr = Math.min(r * 1.5, Math.min(halfW, halfH));
	const channel = (value) => Math.max(0, Math.min(255, Math.round(128 + value * 127)));
	for (let y = 0; y < ch; y++) {
		const cy = y + .5 - halfH;
		const py = Math.abs(cy) - (halfH - r);
		const qy = Math.abs(cy) - (halfH - gr);
		const sy = cy < 0 ? -1 : 1;
		for (let x = 0; x < cw; x++) {
			const i = (y * cw + x) * 4;
			plain[i] = 128;
			plain[i + 1] = 128;
			plain[i + 2] = 128;
			plain[i + 3] = 255;
			const cx = x + .5 - halfW;
			const px = Math.abs(cx) - (halfW - r);
			const depth = -(Math.hypot(Math.max(px, 0), Math.max(py, 0)) + Math.min(Math.max(px, py), 0) - r);
			if (depth < 0 || depth >= bandPx) continue;
			const u = 1 - depth / bandPx;
			const t = 1 - Math.sqrt(1 - u * u);
			const qx = Math.abs(cx) - (halfW - gr);
			const sx = cx < 0 ? -1 : 1;
			let nx;
			let ny;
			if (qx >= 0 || qy >= 0) {
				const length = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) || 1;
				nx = sx * Math.max(qx, 0) / length;
				ny = sy * Math.max(qy, 0) / length;
			} else if (qx >= qy) {
				nx = sx;
				ny = 0;
			} else {
				nx = 0;
				ny = sy;
			}
			const radial = Math.hypot(cx, cy) || 1;
			nx += cx / radial;
			ny += cy / radial;
			const finalLength = Math.hypot(nx, ny) || 1;
			nx /= finalLength;
			ny /= finalLength;
			plain[i] = channel(nx * t);
			plain[i + 1] = channel(ny * t);
		}
	}
	context.putImageData(raster, 0, 0);
	const result = canvas.toDataURL("image/png");
	if (result !== "") {
		lgLensMapCache.set(cacheKey, result);
		if (lgLensMapCache.size > LG_LENS_MAP_CACHE_MAX) {
			const oldest = lgLensMapCache.keys().next().value;
			if (oldest !== void 0) lgLensMapCache.delete(oldest);
		}
	}
	return result;
}
/** (Re)build the refraction filter for one element. */
function applyLensTo(el, lg) {
	const rect = el.getBoundingClientRect();
	if (rect.width < 32 || rect.height < 32 || rect.width > 2400 || rect.height > 1800) return;
	const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 16;
	const amount = Math.round(lg.liquidGlassRefractionAmount * (LG_MATERIAL_TUNING[lg.liquidGlassMaterial] ?? LG_MATERIAL_TUNING.liquid).refraction);
	if (amount <= 0) {
		el.style.removeProperty("--dsu-lg-lens");
		return;
	}
	const band = Math.max(1, amount / 2);
	const signature = `${Math.round(rect.width)}x${Math.round(rect.height)}r${Math.round(radius)}b${band}a${amount}`;
	if (lgLensSignatures.get(el) === signature) return;
	lgLensSignatures.set(el, signature);
	const rasterScale = Math.min(1, LENS_MAP_MAX / Math.max(rect.width, rect.height));
	const map = buildLensMap(rect.width * rasterScale, rect.height * rasterScale, radius * rasterScale, band * rasterScale);
	if (map === "") return;
	const w = Math.round(rect.width);
	const h = Math.round(rect.height);
	let id = lgLensIds.get(el);
	if (id === void 0) {
		id = `dsu-lg-f${Math.random().toString(36).slice(2, 9)}`;
		lgLensIds.set(el, id);
	}
	const defs = liquidLensDefs();
	let filter = document.getElementById(id);
	if (filter === null) {
		filter = document.createElementNS(SVG_NS, "filter");
		filter.id = id;
		filter.setAttribute("x", "0");
		filter.setAttribute("y", "0");
		filter.setAttribute("width", "100%");
		filter.setAttribute("height", "100%");
		filter.setAttribute("color-interpolation-filters", "sRGB");
		defs.appendChild(filter);
	}
	const scale = -amount * 2;
	filter.innerHTML = `<feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${scale.toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/>`;
	el.style.setProperty("--dsu-lg-lens", `url(#${id})`);
}
/** Attach/refresh refraction filters for every enabled lens surface. */
function sweepLiquidLens(lg) {
	if (lg === null || typeof document === "undefined") return;
	if (!hasLiquidGlassStyle()) ensureLiquidGlassStyle();
	const seen = new Set();
	for (const surface of LG_SURFACES) {
		if (!surface.lens || !lg[surface.field]) continue;
		for (const selector of surface.sel) {
			let nodes;
			try {
				nodes = document.querySelectorAll(selector);
			} catch {
				continue;
			}
			for (const node of nodes) {
				if (!(node instanceof HTMLElement)) continue;
				if (node.hasAttribute(SKIN_HOST_ATTR)) continue;
				if (lgLensElements.size >= 24 && !lgLensElements.has(node)) continue;
				seen.add(node);
				if (!lgLensElements.has(node)) {
					lgLensElements.add(node);
					lgLensResize?.observe(node);
				}
				applyLensTo(node, lg);
			}
		}
	}
	if (lg.liquidGlassSurfaceDialog) for (const node of document.querySelectorAll(`[${SKIN_ATTR}='1']`)) {
		if (!(node instanceof HTMLElement)) continue;
		if (node.hasAttribute(SKIN_HOST_ATTR) || seen.has(node)) continue;
		if (lgLensElements.size >= 24 && !lgLensElements.has(node)) continue;
		seen.add(node);
		if (!lgLensElements.has(node)) {
			lgLensElements.add(node);
			lgLensResize?.observe(node);
		}
		applyLensTo(node, lg);
	}
	for (const el of [...lgLensElements]) {
		if (seen.has(el) && el.isConnected) continue;
		lgLensResize?.unobserve(el);
		lgLensElements.delete(el);
		const id = lgLensIds.get(el);
		if (id !== void 0) document.getElementById(id)?.remove();
		el.style.removeProperty("--dsu-lg-lens");
		lgLensSignatures.delete(el);
	}
}
/** Debounced sweep (DOM mutations fire constantly while streaming). */
function scheduleLiquidSweep() {
	if (typeof window === "undefined") return;
	if (lgLensSweepTimer !== null) window.clearTimeout(lgLensSweepTimer);
	lgLensSweepTimer = window.setTimeout(() => {
		lgLensSweepTimer = null;
		sweepLiquidLens(lgState);
	}, 220);
}
/**
* First-sight pass: attach the refraction filter to newly mounted surfaces
* synchronously, so the lens arrives in the same frame as the dialog's
* entrance instead of 220ms later (the "flat then refract" jump).
*/
function sweepNewLensNodes() {
	const lg = lgState;
	if (lg === null || typeof document === "undefined") return;
	for (const surface of LG_SURFACES) {
		if (!surface.lens || !lg[surface.field]) continue;
		for (const selector of surface.sel) {
			let nodes;
			try {
				nodes = document.querySelectorAll(selector);
			} catch {
				continue;
			}
			for (const node of nodes) {
				if (!(node instanceof HTMLElement)) continue;
				if (node.hasAttribute(SKIN_HOST_ATTR)) continue;
				if (lgLensElements.has(node)) continue;
				if (lgLensElements.size >= 24) continue;
				lgLensElements.add(node);
				lgLensResize?.observe(node);
				applyLensTo(node, lg);
			}
		}
	}
	if (lg.liquidGlassSurfaceDialog) for (const node of document.querySelectorAll(`[${SKIN_ATTR}='1']`)) {
		if (!(node instanceof HTMLElement)) continue;
		if (node.hasAttribute(SKIN_HOST_ATTR) || lgLensElements.has(node)) continue;
		if (lgLensElements.size >= 24) continue;
		lgLensElements.add(node);
		lgLensResize?.observe(node);
		applyLensTo(node, lg);
	}
}
/** Start watching the shell for glass surfaces. */
function startLiquidLens() {
	if (typeof document === "undefined" || lgState === null) return;
	if (lgLensResize === null && typeof ResizeObserver !== "undefined") lgLensResize = new ResizeObserver(scheduleLiquidSweep);
	if (lgLensMutation === null && typeof MutationObserver !== "undefined") {
		lgLensMutation = new MutationObserver(() => {
			if (lgState === null || lgSweepRaf !== 0) return;
			lgSweepRaf = window.requestAnimationFrame(() => {
				lgSweepRaf = 0;
				sweepNewLensNodes();
				scheduleLiquidSweep();
			});
		});
		lgLensMutation.observe(document.body, {
			childList: true,
			subtree: true
		});
	}
	if (lgLensTimer === null && typeof window !== "undefined") lgLensTimer = window.setInterval(() => {
		if (document.visibilityState === "visible") sweepLiquidLens(lgState);
	}, 5e3);
}
/** Stop watching and drop every generated filter. */
function stopLiquidLens() {
	if (lgLensTimer !== null && typeof window !== "undefined") window.clearInterval(lgLensTimer);
	if (lgLensSweepTimer !== null && typeof window !== "undefined") window.clearTimeout(lgLensSweepTimer);
	if (lgSweepRaf !== 0 && typeof window !== "undefined") window.cancelAnimationFrame(lgSweepRaf);
	lgLensTimer = null;
	lgLensSweepTimer = null;
	lgSweepRaf = 0;
	lgLensPrimed = false;
	lgLensMutation?.disconnect();
	lgLensMutation = null;
	lgLensResize?.disconnect();
	lgLensResize = null;
	for (const el of [...lgLensElements]) {
		const id = lgLensIds.get(el);
		if (id !== void 0) document.getElementById(id)?.remove();
		el.style.removeProperty("--dsu-lg-lens");
		lgLensSignatures.delete(el);
	}
	lgLensElements.clear();
	if (typeof document !== "undefined") document.getElementById(LG_SVG_ID)?.remove();
}
/** Surfaces that react to a press; the reference scales its interactive bodies. */
const LG_PRESS_SURFACES = LG_SURFACES.filter((surface) => surface.key === "menu" || surface.key === "composer");
const LG_PRESS_SELECTOR = LG_PRESS_SURFACES.flatMap((surface) => surface.sel).join(",");
let lgPointerEl = null;
let lgPointerX = 0;
let lgPointerY = 0;
let lgPointerDX = 0;
let lgPointerDY = 0;
let lgPointerRaf = 0;
let lgPointerBound = false;
function cancelLgPointerFrame() {
	if (lgPointerRaf !== 0 && typeof window !== "undefined") window.cancelAnimationFrame(lgPointerRaf);
	lgPointerRaf = 0;
}
/** Is this element covered by an enabled press surface? */
function isPressSurface(el) {
	const root = document.documentElement;
	return LG_PRESS_SURFACES.some((surface) => root.getAttribute(`data-dsu-lg-${surface.key}`) === "1" && surface.sel.some((sel) => el.matches(sel)));
}
/** Controls inside an enabled glass surface that take the press light. */
const LG_GLOW_TARGETS = "button, a, [role=\"button\"], [role=\"menuitem\"], [role=\"menuitemradio\"], [role=\"menuitemcheckbox\"], [role=\"option\"], [role=\"tab\"]";
/** Surfaces whose controls take the light (dialogs include adopted skin panels). */
const LG_GLOW_SURFACES = LG_SURFACES.filter((surface) => surface.key === "dialog" || surface.key === "menu" || surface.key === "composer");
/** Live glow layers (cleared on disable / teardown). */
const lgGlowLayers = new Set();
function inGlowSurface(el) {
	const root = document.documentElement;
	if (root.getAttribute(LG_FLAG) !== "1") return false;
	return LG_GLOW_SURFACES.some((surface) => {
		if (root.getAttribute(`data-dsu-lg-${surface.key}`) !== "1") return false;
		if (surface.sel.some((sel) => el.closest(sel) !== null)) return true;
		return surface.key === "dialog" && el.closest(`[${SKIN_ATTR}='1']`) !== null;
	});
}
function clearLgGlows() {
	for (const layer of lgGlowLayers) layer.remove();
	lgGlowLayers.clear();
}
/**
* One press → one light: a fixed layer laid over the pressed control's rect
* (clipped to its border radius, screen-blended) with a radial disc centred on
* the press point; it rises, holds and spreads out, then removes itself.
* The layer lives on <body>, so the host's React-owned DOM is never mutated.
*/
function pressLgGlow(event) {
	if (lgState === null || typeof document === "undefined" || typeof window === "undefined") return;
	if (event.button !== 0 || !(event.target instanceof Element)) return;
	const target = event.target.closest(LG_GLOW_TARGETS);
	if (!(target instanceof HTMLElement)) return;
	if (target.hasAttribute("disabled") || target.getAttribute("aria-disabled") === "true") return;
	if (!inGlowSurface(target)) return;
	const rect = target.getBoundingClientRect();
	if (rect.width < 8 || rect.height < 8) return;
	const select = target.closest("[role=\"menu\"], [role=\"listbox\"]") !== null || target.matches("[role=\"menuitem\"], [role=\"menuitemradio\"], [role=\"menuitemcheckbox\"], [role=\"option\"]");
	const radius = getComputedStyle(target).borderTopLeftRadius;
	const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
	const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
	const layer = document.createElement("span");
	layer.className = "dsu-lg-glow";
	layer.setAttribute("aria-hidden", "true");
	layer.style.setProperty("--dsu-lg-glow-r", radius !== "" ? radius : "12px");
	layer.style.setProperty("--dsu-lg-glow-x", `${x}px`);
	layer.style.setProperty("--dsu-lg-glow-y", `${y}px`);
	layer.style.setProperty("--dsu-lg-glow-d", `${Math.round(Math.max(rect.width, rect.height) * (select ? 2.6 : 2))}px`);
	layer.style.setProperty("--dsu-lg-glow-a", select ? ".24" : ".42");
	layer.style.setProperty("--dsu-lg-glow-t", select ? ".7s" : ".62s");
	layer.style.setProperty("left", `${rect.left}px`);
	layer.style.setProperty("top", `${rect.top}px`);
	layer.style.setProperty("width", `${rect.width}px`);
	layer.style.setProperty("height", `${rect.height}px`);
	const ball = document.createElement("i");
	layer.appendChild(ball);
	const cleanup = () => {
		lgGlowLayers.delete(layer);
		layer.remove();
	};
	ball.addEventListener("animationend", cleanup, { once: true });
	window.setTimeout(cleanup, 900);
	lgGlowLayers.add(layer);
	document.body.appendChild(layer);
}
/** Press ended: the CSS transition springs the surface back. */
function releaseLgPointer() {
	const el = lgPointerEl;
	lgPointerEl = null;
	cancelLgPointerFrame();
	if (el !== null) {
		el.style.setProperty("--dsu-lg-press", "0");
		el.style.setProperty("--dsu-lg-drag-x", "0px");
		el.style.setProperty("--dsu-lg-drag-y", "0px");
	}
	if (typeof window === "undefined") return;
	window.removeEventListener("pointermove", moveLgPointer);
	window.removeEventListener("pointerup", releaseLgPointer);
	window.removeEventListener("pointercancel", releaseLgPointer);
}
function moveLgPointer(event) {
	if (lgPointerEl === null) return;
	lgPointerDX = Math.round(event.clientX - lgPointerX);
	lgPointerDY = Math.round(event.clientY - lgPointerY);
	if (lgPointerRaf !== 0 || typeof window === "undefined") return;
	lgPointerRaf = window.requestAnimationFrame(() => {
		lgPointerRaf = 0;
		const el = lgPointerEl;
		if (el === null) return;
		el.style.setProperty("--dsu-lg-drag-x", `${lgPointerDX}px`);
		el.style.setProperty("--dsu-lg-drag-y", `${lgPointerDY}px`);
	});
}
function pressLgPointer(event) {
	if (lgState === null || typeof window === "undefined" || !(event.target instanceof Element)) return;
	const el = event.target.closest(LG_PRESS_SELECTOR);
	if (!(el instanceof HTMLElement) || !isPressSurface(el)) return;
	releaseLgPointer();
	lgPointerEl = el;
	lgPointerX = event.clientX;
	lgPointerY = event.clientY;
	el.style.setProperty("--dsu-lg-press", "1");
	el.style.setProperty("--dsu-lg-drag-x", "0px");
	el.style.setProperty("--dsu-lg-drag-y", "0px");
	window.addEventListener("pointermove", moveLgPointer);
	window.addEventListener("pointerup", releaseLgPointer);
	window.addEventListener("pointercancel", releaseLgPointer);
}
/** Listen once, in the capture phase, so a stopped propagation cannot hide a press. */
function startLgPointer() {
	if (lgPointerBound || typeof document === "undefined") return;
	lgPointerBound = true;
	document.addEventListener("pointerdown", pressLgPointer, true);
	document.addEventListener("pointerdown", pressLgGlow, true);
}
function stopLgPointer() {
	if (!lgPointerBound) return;
	lgPointerBound = false;
	document.removeEventListener("pointerdown", pressLgPointer, true);
	document.removeEventListener("pointerdown", pressLgGlow, true);
	releaseLgPointer();
	clearLgGlows();
}
let lgScrollBound = false;
let lgScrollTimer = null;
let lgScrollTarget = null;
let lgScrollLast = 0;
let lgScrollStreak = 0;
/**
* Flag a scroll gesture for `LG_SCROLL_TAIL` ms after its last event. The
* stylesheet answers by dropping the dialog's refraction lens — the thing that
* turns "new backdrop damage" into a 60ms frame.
* Scroll events do not bubble, so this is a capture-phase listener on the
* document. Only real gestures count: scrolls inside a glass surface move its
* own content (backdrop unchanged), and an isolated scroll event is a
* programmatic `scrollIntoView` / `scrollTop` reset (menu open, tab switch),
* not a gesture — either must leave the material untouched.
*/
function noteLgScroll(event) {
	if (lgState === null || typeof document === "undefined" || typeof window === "undefined") return;
	const root = document.documentElement;
	if (root.getAttribute(LG_FLAG) !== "1") return;
	const target = event.target;
	if (target instanceof Element && target.closest(LG_SCROLL_INSIDE_SELECTOR) !== null) return;
	const now = Date.now();
	const gap = now - lgScrollLast;
	const sameTarget = target === lgScrollTarget;
	if (!sameTarget || gap > LG_SCROLL_BURST_MS) {
		lgScrollTarget = target;
		lgScrollStreak = 0;
	}
	lgScrollLast = now;
	lgScrollStreak += 1;
	const active = root.getAttribute(LG_SCROLL_FLAG) === "1";
	if (lgScrollStreak < 2 && !(active && sameTarget && gap <= LG_SCROLL_BURST_MS)) return;
	if (!active) root.setAttribute(LG_SCROLL_FLAG, "1");
	if (lgScrollTimer !== null) window.clearTimeout(lgScrollTimer);
	lgScrollTimer = window.setTimeout(() => {
		lgScrollTimer = null;
		lgScrollTarget = null;
		lgScrollLast = 0;
		lgScrollStreak = 0;
		document.documentElement.removeAttribute(LG_SCROLL_FLAG);
	}, LG_SCROLL_TAIL);
}
function startLgScroll() {
	if (lgScrollBound || typeof document === "undefined") return;
	lgScrollBound = true;
	document.addEventListener("scroll", noteLgScroll, {
		capture: true,
		passive: true
	});
}
function stopLgScroll() {
	if (lgScrollTimer !== null && typeof window !== "undefined") window.clearTimeout(lgScrollTimer);
	lgScrollTimer = null;
	lgScrollTarget = null;
	lgScrollLast = 0;
	lgScrollStreak = 0;
	if (!lgScrollBound) return;
	lgScrollBound = false;
	document.removeEventListener("scroll", noteLgScroll, { capture: true });
}

//#endregion
//#region src/client/apply.ts
const CUSTOM_STYLE_ID = "dsh-ui-custom-css";
/**
* True when the normalized config overrides nothing — the exact stock look.
* The applier drops the theme gate then, so an unconfigured profile is
* byte-for-byte identical to the stock UI (the "zero changes out of the box"
* contract).
*/
const isNeutralConfig = (config) => config.accent === DEFAULTS.accent && config.fontFamily === DEFAULTS.fontFamily && config.codeFontFamily === DEFAULTS.codeFontFamily && config.fontScale === DEFAULTS.fontScale && config.customCss === DEFAULTS.customCss && Object.keys(config.customVars).length === 0 && config.liquidGlassEnabled === DEFAULTS.liquidGlassEnabled;
/**
* Apply the normalized config to the document.
* @param config - normalized config from normalizeConfig().
*/
function applyConfig(config) {
	const root = document.documentElement;
	if (isNeutralConfig(config)) {
		root.removeAttribute("data-dsu-active");
		document.getElementById(CUSTOM_STYLE_ID)?.remove();
		disableLiquidGlass();
		return;
	}
	root.setAttribute("data-dsu-active", "1");
	const set = (name, value) => {
		if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
	};
	set("--dsu-accent", cleanString(config.accent, "#4176e6"));
	const font = cleanString(config.fontFamily, "");
	if (font !== "") set("--dsu-font", font);
	else root.style.removeProperty("--dsu-font");
	const codeFont = cleanString(config.codeFontFamily, "");
	if (codeFont !== "") set("--dsu-code-font", codeFont);
	else root.style.removeProperty("--dsu-code-font");
	if (config.fontScale !== 1) set("--dsu-font-scale", String(config.fontScale));
	else root.style.removeProperty("--dsu-font-scale");
	for (const [key, value] of Object.entries(config.customVars)) if (value === "") root.style.removeProperty(key);
	else set(key, value);
	applyLiquidGlass(config);
	let style = document.getElementById(CUSTOM_STYLE_ID);
	if (config.customCss !== "") {
		if (style === null) {
			style = document.createElement("style");
			style.id = CUSTOM_STYLE_ID;
			style.dataset.plugin = "dsh-LiquidGlass-ui";
			document.head.appendChild(style);
		}
		style.textContent = config.customCss;
	} else style?.remove();
}

//#endregion
//#region src/client/composer.ts
/** Marker placed on remapped events so the listener ignores its own echoes. */
const REMAPPED = "__dsuRemapped";
function insertNewline(target) {
	const start$1 = target.selectionStart ?? target.value.length;
	const end = target.selectionEnd ?? start$1;
	target.setRangeText("\n", start$1, end, "end");
	target.dispatchEvent(new InputEvent("input", {
		bubbles: true,
		inputType: "insertLineBreak",
		data: "\n"
	}));
}
function dispatchNativeSend(target) {
	const event = new KeyboardEvent("keydown", {
		key: "Enter",
		code: "Enter",
		keyCode: 13,
		which: 13,
		bubbles: true,
		cancelable: true
	});
	event[REMAPPED] = true;
	target.dispatchEvent(event);
}
/**
* Install the composer remapper for one shortcuts config. Re-installable:
* returns the disposer.
* @param shortcuts - normalized shortcut config.
* @returns the disposer removing the listener.
*/
function installComposerInput(shortcuts) {
	const sendCombo = parseKeyCombo(shortcuts.sendMessage);
	const newlineCombo = parseKeyCombo(shortcuts.newline);
	if (sendCombo === null && newlineCombo === null) return () => {};
	const handler = (event) => {
		if (event[REMAPPED] === true) return;
		const target = event.target;
		if (!(target instanceof HTMLTextAreaElement)) return;
		if (event.isComposing || event.keyCode === 229) return;
		const decision = composerRemapDecision(sendCombo, newlineCombo, event);
		if (decision === null) return;
		event.preventDefault();
		event.stopPropagation();
		if (decision === "send") dispatchNativeSend(target);
		else if (decision === "newline") insertNewline(target);
	};
	window.addEventListener("keydown", handler, true);
	return () => window.removeEventListener("keydown", handler, true);
}

//#endregion
//#region src/client/poll.ts
/**
* Shared poll scheduler for the DOM-enhancement installers.
*
* Five hooks (composer clear droplet, send action states, checkbox skin,
* select skin, thinking orb) each ran their own setInterval at 120–180 ms
* around the clock, scanning the DOM on five unrelated clocks even while the
* window was hidden. They now share one 160 ms ticker: started on the first
* subscriber, stopped on the last, and skipped while the document is hidden
* (a `visibilitychange` tick catches up as soon as it becomes visible again).
*/
/** One shared tick cadence (close to the former 120–180 ms family). */
const POLL_INTERVAL_MS = 160;
const listeners = new Set();
let timer;
let visibilityBound = false;
function onVisibilityChange() {
	if (typeof document !== "undefined" && !document.hidden) tick();
}
function tick() {
	if (typeof document !== "undefined" && document.hidden) return;
	for (const listener of [...listeners]) try {
		listener();
	} catch {}
}
function start() {
	if (timer === void 0) timer = setInterval(tick, POLL_INTERVAL_MS);
	if (!visibilityBound && typeof document !== "undefined") {
		visibilityBound = true;
		document.addEventListener("visibilitychange", onVisibilityChange);
	}
}
function stop() {
	if (timer !== void 0) clearInterval(timer);
	timer = void 0;
	if (visibilityBound && typeof document !== "undefined") {
		visibilityBound = false;
		document.removeEventListener("visibilitychange", onVisibilityChange);
	}
}
/**
* Run `listener` on every shared tick.
* @param listener - the installer's sync pass.
* @returns unsubscribe function (stops the ticker when the last one leaves).
*/
function pollEvery(listener) {
	listeners.add(listener);
	start();
	return () => {
		listeners.delete(listener);
		if (listeners.size === 0) stop();
	};
}

//#endregion
//#region src/client/composer-clear.ts
function labels() {
	const lang = (document.documentElement.lang || navigator.language || "zh").toLowerCase();
	return lang.startsWith("zh") ? { clear: "清空输入" } : { clear: "Clear input" };
}
/** Draft text without zero-width placeholder characters. */
function draftText(editor) {
	return (editor.textContent ?? "").replace(/\u200b/g, "").trim();
}
/**

* Empty the draft through the Lexical instance attached to the contenteditable

* (`__lexicalEditor`). execCommand writes straight to the DOM and Lexical's

* reconciler immediately restores its own state, so the editor's own update

* API is the reliable path; it also keeps the draft machine (placeholder,

* send-button enablement) in sync. Returns false when unavailable.

*/
function clearWithLexical(editor) {
	const lexical = editor.__lexicalEditor;
	if (lexical === void 0 || typeof lexical.update !== "function" || typeof lexical.getEditorState !== "function") return false;
	try {
		lexical.update(() => {
			const root = lexical.getEditorState?.()?._nodeMap?.get("root");
			if (typeof root?.clear !== "function" || typeof root.append !== "function") return;
			root.clear();
			const Paragraph = lexical._nodes?.get("paragraph")?.klass;
			if (typeof Paragraph === "function") root.append(new Paragraph());
		});
		return draftText(editor) === "";
	} catch {
		return false;
	}
}
/**

* Empty one contenteditable draft: Lexical's update API first, browser editing

* commands as a fallback (plain contenteditable / tests).

* @param editor - the composer's contenteditable element.

* @returns whether the visible draft is empty afterwards.

*/
function clearDraft(editor) {
	editor.focus({ preventScroll: true });
	if (clearWithLexical(editor)) {
		editor.focus({ preventScroll: true });
		return true;
	}
	const selection = window.getSelection();
	if (selection === null) return false;
	const range = document.createRange();
	range.selectNodeContents(editor);
	selection.removeAllRanges();
	selection.addRange(range);
	try {
		document.execCommand("delete");
	} catch {}
	if (draftText(editor) !== "") try {
		document.execCommand("selectAll", false);
		document.execCommand("delete");
	} catch {}
	editor.focus({ preventScroll: true });
	return draftText(editor) === "";
}
function createButton() {
	const button = document.createElement("button");
	button.type = "button";
	button.setAttribute("data-dsu-clear", "");
	button.setAttribute("aria-hidden", "true");
	button.tabIndex = -1;
	button.innerHTML = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 7l10 10M17 7 7 17\"/></svg>";
	button.addEventListener("mousedown", (event) => {
		event.preventDefault();
	});
	button.addEventListener("click", () => {
		const card = button.closest("[data-composer-card]");
		if (card === null) return;
		const editor = card.querySelector("[contenteditable=\"true\"][role=\"textbox\"]");
		if (editor === null) return;
		clearDraft(editor);
		syncCard(card);
	});
	return button;
}
/**

* Sync one composer card: make sure the droplet exists in the right place and

* matches the current draft emptiness.

* @param card - the `[data-composer-card]` element.

*/
function syncCard(card) {
	const primary = card.querySelector("button[class*='_primary']");
	const trailing = primary?.parentElement ?? card.querySelector("[class*='_trailing']");
	if (trailing === null || trailing === void 0) return;
	let button = card.querySelector("button[data-dsu-clear]");
	if (button === null) button = createButton();
	if (button.parentElement !== trailing || primary !== null && button.nextElementSibling !== primary) if (primary !== null && primary.parentElement === trailing) trailing.insertBefore(button, primary);
	else trailing.append(button);
	const { clear } = labels();
	if (button.getAttribute("aria-label") !== clear) {
		button.setAttribute("aria-label", clear);
		button.title = clear;
	}
	const editor = card.querySelector("[contenteditable=\"true\"][role=\"textbox\"]");
	const filled = editor !== null && draftText(editor) !== "";
	const on = filled ? "1" : "0";
	if (button.dataset.on !== on) button.dataset.on = on;
	button.tabIndex = filled ? 0 : -1;
	button.setAttribute("aria-hidden", filled ? "false" : "true");
}
/**

* Install the composer clear droplet. Returns a disposer.

* @returns disposer that removes every injected droplet.

*/
function installComposerClear() {
	let disposed = false;
	const sync = () => {
		if (disposed) return;
		for (const card of document.querySelectorAll("[data-composer-card]")) syncCard(card);
		for (const orphan of document.querySelectorAll("button[data-dsu-clear]")) if (!orphan.closest("[data-composer-card]")) orphan.remove();
	};
	const stopPolling = pollEvery(sync);
	sync();
	return () => {
		disposed = true;
		stopPolling();
		for (const button of document.querySelectorAll("button[data-dsu-clear]")) button.remove();
	};
}

//#endregion
//#region src/client/send-action.ts
const SUCCESS_HOLD_MS = 1100;
function isZh() {
	const lang = (document.documentElement.lang || navigator.language || "zh").toLowerCase();
	return lang.startsWith("zh");
}
function labelFor(phase) {
	if (isZh()) return phase === "pending" ? "发送中…" : phase === "success" ? "已发送" : "发送失败 · 重试";
	return phase === "pending" ? "Sending…" : phase === "success" ? "Sent" : "Failed · Retry";
}
function draftOf(card) {
	const editor = card.querySelector("[contenteditable=\"true\"][role=\"textbox\"]");
	return (editor?.textContent ?? "").replace(/\u200b/g, "").trim();
}
function applyPhase(button, phase) {
	if (phase === "idle") {
		if (button.hasAttribute("data-dsu-send")) button.removeAttribute("data-dsu-send");
		if (button.hasAttribute("data-dsu-send-label")) button.removeAttribute("data-dsu-send-label");
		return;
	}
	if (button.getAttribute("data-dsu-send") !== phase) button.setAttribute("data-dsu-send", phase);
	const label = labelFor(phase);
	if (button.getAttribute("data-dsu-send-label") !== label) button.setAttribute("data-dsu-send-label", label);
}
/**

* Install the send-action observer. Returns a disposer.

* @param options - success hold duration override (tests).

* @returns disposer that restores the plain send key.

*/
function installSendAction(options = {}) {
	const holdMs = options.successHoldMs ?? SUCCESS_HOLD_MS;
	const records = new WeakMap();
	let disposed = false;
	const syncButton = (card, button) => {
		const sending = button.hasAttribute("data-sending") || button.getAttribute("aria-busy") === "true";
		const disabled = button.disabled;
		const isStop = !sending && button.querySelector("svg rect") !== null;
		const draft = draftOf(card);
		const hasDraft = draft !== "";
		const busy = !isStop && (sending || disabled && hasDraft && records.get(button)?.prevDisabled === false);
		let record = records.get(button);
		if (record === void 0) {
			record = {
				phase: "idle",
				prevDisabled: disabled,
				prevDraft: draft,
				timer: void 0,
				lang: ""
			};
			records.set(button, record);
		}
		if (record.phase === "idle" && sending) record.phase = "pending";
		switch (record.phase) {
			case "idle":
				if (busy) record.phase = "pending";
				break;
			case "pending":
				if (sending || disabled && hasDraft && !isStop) break;
				if (isStop) record.phase = "idle";
				else if (!hasDraft) {
					record.phase = "success";
					record.timer = setTimeout(() => {
						if (record?.phase === "success") {
							record.phase = "idle";
							applyPhase(button, "idle");
						}
					}, holdMs);
				} else if (!disabled) record.phase = "error";
				else record.phase = "idle";
				break;
			case "success":
				if (busy) {
					if (record.timer !== void 0) clearTimeout(record.timer);
					record.timer = void 0;
					record.phase = "pending";
				}
				break;
			case "error":
				if (busy) record.phase = "pending";
				else if (!hasDraft) record.phase = "idle";
				break;
		}
		record.prevDisabled = disabled;
		record.prevDraft = draft;
		applyPhase(button, record.phase);
	};
	const sync = () => {
		if (disposed) return;
		for (const card of document.querySelectorAll("[data-composer-card]")) {
			const primary = card.querySelector("button[class*='_primary']");
			if (primary === null) continue;
			syncButton(card, primary);
		}
	};
	const stopPolling = pollEvery(sync);
	sync();
	return () => {
		disposed = true;
		stopPolling();
		for (const button of document.querySelectorAll("button[class*='_primary']")) applyPhase(button, "idle");
	};
}

//#endregion
//#region src/client/liquid-glass/upstream/engine.ts
function stepSpring$1(s, target, { omega, zeta }, dt) {
	const d = s.x - target;
	if (zeta > .9995) {
		const b = s.v + omega * d;
		const e = Math.exp(-omega * dt);
		s.x = target + (d + b * dt) * e;
		s.v = (s.v - omega * b * dt) * e;
	} else {
		const wd = omega * Math.sqrt(1 - zeta * zeta);
		const b = (s.v + zeta * omega * d) / wd;
		const e = Math.exp(-zeta * omega * dt);
		const cos = Math.cos(wd * dt);
		const sin = Math.sin(wd * dt);
		const x = (d * cos + b * sin) * e;
		s.x = target + x;
		s.v = e * wd * (b * cos - d * sin) - zeta * omega * x;
	}
	const scale = Math.max(1, Math.abs(target));
	const settled = Math.abs(s.x - target) < 5e-4 * scale && Math.abs(s.v) < .005 * scale;
	if (settled) {
		s.x = target;
		s.v = 0;
	}
	return !settled;
}
/**

* The light of a press. The rule, kept here and applied by the engine:

*

* - A button is lit by GLOW: a press lets light in where it lands, the light holds a moment and

*   fades as it spreads. A view says `button: true` and the engine does the rest (Button, Action

*   Button and Button Group, through GlassLayer). The control of a surface that opens (GlassPopup)

*   is a button too and brings the same light itself (`glow` on its lens), because there it goes

*   on to open the surface.

* - A surface is lit by LIGHT alone: a soft white light where the press lands, for as long as it

*   is held. Every glass that is not a button is a surface: a card, a menu or a list that has

*   opened, a lens, a thumb, a badge. Nothing asks for it; `pointerLight: false` on a lens opts out.

* - A surface that holds choices also lights up around a choice pressed in it, with GLOW's

*   `select` values: a wide, soft light that stays inside the glass. A choice is an option, a

*   menu item, or anything marked `data-glass-item` or `data-glass-pick`. The engine does it for

*   every surface (a menu, a submenu, a card with rows); the lists of a Select, a Dropdown Menu

*   and a Popover bring the same light themselves (theirs leaves with the surface) and say

*   `choices: false`.

* - A surface pressed as one control takes a share of a button's GLOW too, and says how much (`flash`): the bar of

*   a GlassTabBar, whose tabs have no glass of their own.

* - A button takes LIGHT too, beneath its GLOW. No light follows the pointer, and a pointer that

*   only rests on the glass lights nothing.

* - A button that swells by itself at the end of something (GlassLayer's `pulse`: an action that

*   has succeeded) takes the same GLOW at its centre, as if pressed there once: the swell is a

*   press nobody made, and it is lit as one. So is the thumb of a slide that has ended in a

*   success. A surface that lands by itself (a lens arriving on an option, an accordion's item

*   that opens) takes the soft light of a choice at its centre. The engine does all of it

*   (`light`); a component says when it has landed, and never draws the light.

*

* A new component follows the rule by saying what it is: it never draws a light of its own.

*

* GLOW: a press lets light into the glass where it lands. The light paints nothing: it brightens what

* is already there, keeping its colour (luminance L becomes L^(1 / (1 + amount)) at the centre,

* so black stays black and white stays white). These are

* the values for wider controls; GLOW_SMALL, below, holds the same set for small ones.

*/
const GLOW = {
	amount: 3.55,
	stack: 3,
	select: .45,
	selectReach: 1.6,
	selectSpread: 1.2,
	selectLeave: .5,
	reach: 1.65,
	spread: 3,
	hold: .2,
	riseSpeed: 60,
	fadeSpeed: 5.5,
	spreadSpeed: 5,
	cover: .9,
	coverUntil: .1,
	coverFadeSpeed: 10,
	halo: .35
};
/**

* The same light on a small control: a single icon, or a label of about five letters (up to

* roughly twice as wide as it is tall, as in GOOEY). In between the two sets are blended. The

* light stays close to the press there, comes up slower and holds until the surface is half open.

*/
const GLOW_SMALL = {
	...GLOW,
	reach: .7,
	spread: .7,
	riseSpeed: 24,
	coverUntil: .5
};
/** The light on a morphing control (Popover): GLOW's, staying longer and adding up a little further. */
const MORPH_GLOW = {
	...GLOW,
	stack: 3.5,
	hold: .5
};
const MORPH_GLOW_SMALL = {
	...GLOW_SMALL,
	stack: MORPH_GLOW.stack,
	hold: MORPH_GLOW.hold
};
/**

* LIGHT, the light every glass takes under a press and the only one a surface takes (the rule is

* above GLOW): glass lit from within, beginning where the press landed. A press (any

* pointer, or Space / Enter on the focused control) brings it up, and it stays at that point of

* the glass for as long as the press is held, wherever the pointer goes; let go, it sinks back.

* It follows nothing, and a pointer that only rests on the glass lights nothing. It is white laid over the

* glass: strongest at that point, falling off evenly to nothing at its radius, and it never

* leaves the glass. Every glass takes it: the kit's controls, and a surface that opens

* (GlassPopup), on top of its own light (GLOW). A lens that says `pointerLight: false` does not,

* and `on: false` turns it off everywhere. The light and its numbers are those of Glass HQ's liquid-glass 0.0.2 (MIT,

* https://github.com/Glass-HQ/liquid-glass). Read on every frame: do not tune them casually.

*/
const LIGHT = {
	on: true,
	strength: .3,
	strengthDark: .16,
	press: 1,
	size: .9,
	sizeMin: 36,
	sizeMax: 180,
	rise: .24,
	riseBounce: .2,
	fade: .42
};
/**

* Presses the kit sends itself: GlassPopup keeps a press that would open its surface and hands it

* on when it is let go. Such a press is no pointer holding the glass: nothing is pulled or lit by

* it, and no release follows it. Whoever dispatches one adds it here first.

*/
const HANDED_ON = new WeakSet();

//#endregion
//#region src/client/liquid-glass/upstream/controls/glass/tokens.ts
const glassTokens = {
	light: {
		surface: "#dedfe2",
		track: "#c6c5c9",
		accent: "#3291FF",
		accentDeep: "#02458f",
		frostCenter: "#f9fafc",
		frostEdge: "#e2e4e9",
		text: "#1d1d1f",
		textMuted: "#6e6e75",
		well: "rgba(0, 0, 0, 0.055)"
	},
	dark: {
		surface: "#17181c",
		track: "#34353b",
		accent: "#3291FF",
		accentDeep: "#02458f",
		frostCenter: "#2a2c31",
		frostEdge: "#1c1d21",
		text: "#f5f5f7",
		textMuted: "#8d8d95",
		well: "rgba(255, 255, 255, 0.06)"
	}
};
function hexToRgb(hex) {
	const h = hex.replace("#", "");
	const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h.slice(0, 6), 16);
	return [
		(n >> 16 & 255) / 255,
		(n >> 8 & 255) / 255,
		(n & 255) / 255
	];
}

//#endregion
//#region src/client/liquid-glass/upstream/controls/glass/runtime.ts
const SHADER_DPR_REF = 2.27;
/** What a view last asked the shader for. Lengths are in design units unless they say otherwise. */
function createUniforms() {
	return {
		size: [1, 1],
		unit: 1,
		devicePx: 1,
		blurShift: 0,
		center: [0, 0],
		half: [1, 1],
		radius: 1,
		bevel: 1,
		refract: 0,
		mag: 0,
		disp: 0,
		blurC: .35,
		blurE: 2.2,
		frost: 0,
		rim: .55,
		caustic: .08,
		inner: .1,
		topRefl: .3,
		shOp: .12,
		shSoft: 34,
		shOff: 22,
		stretch: [1, 1],
		shift: [0, 0],
		frostCenter: [
			.98,
			.98,
			.99
		],
		frostEdge: [
			.89,
			.89,
			.91
		],
		surface: [
			.87,
			.87,
			.89
		],
		lensOn: 1,
		lightDir: [0, -1],
		lightMix: 0,
		light: [
			0,
			0,
			1,
			0
		],
		fgHide: 0
	};
}
const QUAD = new Float32Array([
	-1,
	1,
	0,
	1,
	-1,
	-1,
	0,
	0,
	1,
	1,
	1,
	1,
	-1,
	-1,
	0,
	0,
	1,
	-1,
	1,
	0,
	1,
	1,
	1,
	1
]);
const VERTEX = `#version 300 es
in vec2 aPos;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;
const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

layout( std140 ) uniform Lens {
  vec2 uSize;
  float uUnit;
  vec2 uCenter;
  vec2 uStretch;
  vec2 uHalf;
  float uRadius;
  float uBevel;
  float uRefract;
  vec2 uShift;
  float uMag;
  float uDisp;
  float uBlurC;
  float uBlurE;
  float uBlurShift;
  vec3 uSurface;
  float uTopRefl;
  vec3 uFrostCenter;
  vec3 uFrostEdge;
  float uFrost;
  float uInner;
  vec2 uLightDir;
  float uLightMix;
  float uDevicePx;
  float uRim;
  float uCaustic;
  vec4 uLight;
  float uLensOn;
  float uFgHide;
  float uShSoft;
  float uShOff;
  float uShOp;
};
uniform sampler2D uBack;
uniform sampler2D uFront;

in vec2 vUv;
out vec4 outColor;

vec2 px;
vec2 p;
vec2 st;
vec2 stBack;
vec4 baseTexel;
vec4 base;
vec2 local;
vec2 q;
float dist;
vec2 qH;
float h;
vec2 qHx;
vec2 qHy;
vec3 normal;
float depth;
float edge;
vec2 qDx;
vec2 qDy;
vec2 sdfSlope;
vec2 sdfDir;
vec2 refr;
vec2 origin;
vec2 magnified;
vec2 atG;
vec2 uvG;
float disp;
vec2 atR;
vec2 uvR;
vec2 stR;
float lod;
vec4 texelR;
vec2 uvGreen;
vec2 stG;
vec4 texelG;
vec2 atB;
vec2 uvB;
vec2 stB;
vec4 texelB;
vec3 glass;
float nx;
float up;
float left;
float right;
float down;
float lightCos;
float facing;
vec3 rimCol;
float away;
float lean;
float rimW;
float aa;
float mask;
vec2 stFg;
vec2 stFront;
vec4 fgTexel;
vec4 fg;
vec2 qNear;
vec2 qFar;
float keep;
vec4 col;

void main() {
  px = ( vec2( vUv.x, ( 1.0 - vUv.y ) ) * uSize );
  p = ( px / vec2( uUnit ) );
  st = vec2( vUv.x, vUv.y );
  stBack = st;
  baseTexel = texture( uBack, stBack );
  base = baseTexel;

  // The lens: this pixel from its centre, and how far outside its edge (negative inside)
  local = ( ( p - uCenter ) / uStretch );
  q = ( ( abs( local ) - uHalf ) + vec2( uRadius ) );
  dist = ( ( length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) ) - uRadius );

  // Surface normal from the bevel height field (0 at the rim, 1 across the flat middle)
  qH = ( ( abs( local ) - uHalf ) + vec2( uRadius ) );
  h = sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qH, 0.0 ) ) + min( max( qH.x, qH.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) );
  qHx = ( ( abs( ( local + vec2( 1.25, 0.0 ) ) ) - uHalf ) + vec2( uRadius ) );
  qHy = ( ( abs( ( local + vec2( 0.0, 1.25 ) ) ) - uHalf ) + vec2( uRadius ) );
  normal = normalize( vec3( ( - ( ( vec2( ( sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qHx, 0.0 ) ) + min( max( qHx.x, qHx.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) ) - h ), ( sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qHy, 0.0 ) ) + min( max( qHy.x, qHy.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) ) - h ) ) / vec2( 1.25 ) ) * vec2( 42.0 ) ) ), 1.0 ) );
  depth = clamp( ( 1.0 - h ), 0.0, 1.0 );
  edge = smoothstep( ( uBevel * 0.35 ), 0.0, ( - dist ) );
  qDx = ( ( abs( ( local + vec2( 1.25, 0.0 ) ) ) - uHalf ) + vec2( uRadius ) );
  qDy = ( ( abs( ( local + vec2( 0.0, 1.25 ) ) ) - uHalf ) + vec2( uRadius ) );
  // On the diagonal of a box's flat middle a step to either side leaves the distance as it was:
  // the slope is ( 0, 0 ), and normalize() of that is not a number, which some GPUs draw as a
  // stray pixel. There the glass is flat, so it faces nowhere. Every other pixel is as it was.
  sdfSlope = vec2( ( ( ( length( max( qDx, 0.0 ) ) + min( max( qDx.x, qDx.y ), 0.0 ) ) - uRadius ) - dist ), ( ( ( length( max( qDy, 0.0 ) ) + min( max( qDy.x, qDy.y ), 0.0 ) ) - uRadius ) - dist ) );
  sdfDir = ( dot( sdfSlope, sdfSlope ) > 0.0 ) ? normalize( sdfSlope ) : vec2( 0.0 );

  // Refraction with chromatic dispersion; the layers are read where nothing was drawn as the
  // surface the control sits on
  refr = ( - ( ( sdfDir * vec2( uRefract ) ) * vec2( pow( edge, 1.6 ) ) ) );
  origin = ( uCenter + uShift );
  magnified = ( local * vec2( ( 1.0 / ( ( uMag * h ) + 1.0 ) ) ) );
  atG = ( ( ( origin + magnified ) + refr ) * vec2( uUnit ) );
  uvG = clamp( vec2( ( atG.x / uSize.x ), ( 1.0 - ( atG.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  disp = ( uDisp * 0.35 );
  atR = ( ( ( origin + magnified ) + ( refr * vec2( ( disp + 1.0 ) ) ) ) * vec2( uUnit ) );
  uvR = clamp( vec2( ( atR.x / uSize.x ), ( 1.0 - ( atR.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  stR = uvR;
  lod = max( ( mix( uBlurC, uBlurE, pow( edge, 1.3 ) ) + uBlurShift ), 0.0 );
  texelR = textureLod( uBack, stR, lod );
  uvGreen = uvG;
  stG = uvGreen;
  texelG = textureLod( uBack, stG, lod );
  atB = ( ( ( origin + magnified ) + ( refr * vec2( ( 1.0 - disp ) ) ) ) * vec2( uUnit ) );
  uvB = clamp( vec2( ( atB.x / uSize.x ), ( 1.0 - ( atB.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  stB = uvB;
  texelB = textureLod( uBack, stB, lod );
  glass = vec3( ( texelR.xyz + ( vec3( ( 1.0 - texelR.w ) ) * uSurface ) ).x, ( texelG.xyz + ( vec3( ( 1.0 - texelG.w ) ) * uSurface ) ).y, ( texelB.xyz + ( vec3( ( 1.0 - texelB.w ) ) * uSurface ) ).z );

  // Top reflection
  nx = ( local.x / uHalf.x );
  glass = ( glass * pow( clamp( ( vec3( 1.0 ) - ( vec3( 1.0, 1.0, 0.72 ) * vec3( ( ( ( ( smoothstep( 0.75, -0.05, ( local.y / uHalf.y ) ) * ( ( nx * -0.12 ) + 1.0 ) ) * uTopRefl ) * 0.6 ) + 0.02 ) ) ) ), vec3( 0.0 ), vec3( 1.0 ) ), vec3( 0.45454545454545453 ) ) );

  // Frosted resting state
  glass = mix( glass, mix( uFrostCenter, uFrostEdge, pow( depth, 1.6 ) ), uFrost );

  // Inner shading
  up = clamp( ( - sdfDir.y ), 0.0, 1.0 );
  left = clamp( ( - sdfDir.x ), 0.0, 1.0 );
  right = clamp( sdfDir.x, 0.0, 1.0 );
  down = clamp( sdfDir.y, 0.0, 1.0 );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( smoothstep( ( uBevel * -0.19 ), ( uBevel * -0.024 ), dist ) * ( ( ( up + ( left * 0.6 ) ) + ( right * 0.3 ) ) + ( down * 0.15 ) ) ) * uInner ) * 2.2 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( smoothstep( ( uBevel * -0.73 ), ( uBevel * -0.13 ), dist ) * left ) * uInner ) * 2.0 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( exp( ( - pow( abs( ( ( dist + ( uBevel * 0.45 ) ) / ( uBevel * 0.26 ) ) ), 2.0 ) ) ) * ( ( ( ( right * 0.9 ) + ( up * 0.5 ) ) + ( left * 0.4 ) ) + ( down * 0.3 ) ) ) * uInner ) * 1.5 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );

  // Rim light + fresnel. With a pointer on the page the rim faces the cursor instead: a bright
  // lit side and a faint cool bounce on the far side, so the highlight drifts a little as the
  // cursor moves. Only lean the fixed studio lighting toward the cursor (0.4): a full swing
  // reads as fake.
  lightCos = dot( sdfDir, uLightDir );
  facing = clamp( lightCos, 0.0, 1.0 );
  rimCol = mix( vec3( 1.0, 1.0, 1.0 ), mix( vec3( 0.82, 0.9, 1.08 ), vec3( 1.2, 0.95, 0.78 ), smoothstep( 0.1, -0.5, nx ) ), ( down * 0.6 ) );
  away = clamp( ( - lightCos ), 0.0, 1.0 );
  lean = ( uLightMix * 0.4 );
  rimCol = mix( rimCol, vec3( 0.12, 0.6, 1.2 ), ( mix( left, away, lean ) * 0.85 ) );
  rimW = max( ( uDevicePx * 1.1 ), 1.0 );
  glass = ( glass + ( rimCol * vec3( ( ( ( smoothstep( ( rimW * 1.6 ), 0.0, abs( ( dist + ( rimW * 1.8 ) ) ) ) * mix( ( ( ( ( pow( right, 2.0 ) * exp( ( - pow( abs( ( local.y / 30.0 ) ), 2.0 ) ) ) ) * 0.9 ) + ( pow( down, 2.0 ) * 0.2 ) ) + ( pow( left, 2.0 ) * 0.55 ) ), ( ( pow( facing, 2.0 ) * 0.9 ) + ( pow( away, 2.0 ) * 0.55 ) ), lean ) ) * uRim ) + ( ( pow( clamp( ( 1.0 - normal.z ), 0.0, 1.0 ), 6.0 ) * mix( right, facing, lean ) ) * 0.02 ) ) ) ) );

  // Caustic
  glass = ( glass + ( vec3( 1.0, 0.92, 0.86 ) * vec3( ( ( smoothstep( 0.72, 0.98, depth ) * down ) * uCaustic ) ) ) );

  // Pointer light (LIGHT in engine.ts): white laid over the glass, strongest under the
  // pointer and falling off evenly to nothing at its radius.
  glass = mix( glass, vec3( 1.0, 1.0, 1.0 ), ( uLight.w * max( ( 1.0 - ( length( ( ( p - uCenter ) - uLight.xy ) ) / max( uLight.z, 0.001 ) ) ), 0.0 ) ) );

  // The edge of the lens, one pixel soft
  aa = max( fwidth( dist ), 0.0001 );
  mask = ( smoothstep( aa, ( - aa ), dist ) * uLensOn );

  // Foreground layer on top (optionally hidden inside the clear lens)
  stFg = vec2( vUv.x, vUv.y );
  stFront = stFg;
  fgTexel = texture( uFront, stFront );
  fg = ( fgTexel * vec4( ( 1.0 - ( ( mask * ( 1.0 - uFrost ) ) * uFgHide ) ) ) );

  // Glass drop shadow (tight + ambient), kept close to the glass and faded at the canvas border
  qNear = ( ( abs( ( local - vec2( 0.0, uShOff ) ) ) - uHalf ) + vec2( uRadius ) );
  qFar = ( ( abs( ( local - vec2( 0.0, ( uShOff * 1.6 ) ) ) ) - uHalf ) + vec2( uRadius ) );
  keep = pow( clamp( ( 1.0 - ( ( clamp( ( ( ( ( ( 1.0 - smoothstep( -6.0, uShSoft, ( ( length( max( qNear, 0.0 ) ) + min( max( qNear.x, qNear.y ), 0.0 ) ) - uRadius ) ) ) * uShOp ) + ( ( 1.0 - smoothstep( -10.0, ( uShSoft * 1.5 ), ( ( length( max( qFar, 0.0 ) ) + min( max( qFar.x, qFar.y ), 0.0 ) ) - uRadius ) ) ) * uShOp ) ) * ( ( smoothstep( -0.1, 0.9, ( local.y / uHalf.y ) ) * 0.92 ) + 0.08 ) ) * smoothstep( -4.0, 14.0, dist ) ), 0.0, 0.85 ) * smoothstep( 0.0, 14.0, min( min( px.x, px.y ), min( ( uSize.x - px.x ), ( uSize.y - px.y ) ) ) ) ) * uLensOn ) ), 0.0, 1.0 ), 0.45454545454545453 );

  // Outside the lens the backdrop under its shadow, inside it the glass, and the foreground over both
  col = ( fg + ( mix( vec4( ( base.xyz * vec3( keep ) ), ( base.w + ( ( 1.0 - base.w ) * ( 1.0 - keep ) ) ) ), vec4( clamp( glass, vec3( 0.0 ), vec3( 1.0 ) ), 1.0 ), mask ) * vec4( ( 1.0 - fg.w ) ) ) );
  outColor = max( vec4( col.xyz, col.w ), 0.0 );
}
`;
/** The members of the shader's Lens block, as createUniforms() names them. */
const UNIFORMS = [
	"uSize",
	"uUnit",
	"uCenter",
	"uStretch",
	"uHalf",
	"uRadius",
	"uBevel",
	"uRefract",
	"uShift",
	"uMag",
	"uDisp",
	"uBlurC",
	"uBlurE",
	"uBlurShift",
	"uSurface",
	"uTopRefl",
	"uFrostCenter",
	"uFrostEdge",
	"uFrost",
	"uInner",
	"uLightDir",
	"uLightMix",
	"uDevicePx",
	"uRim",
	"uCaustic",
	"uLight",
	"uLensOn",
	"uFgHide",
	"uShSoft",
	"uShOff",
	"uShOp"
];
function makeLayer() {
	const canvas = document.createElement("canvas");
	canvas.width = 2;
	canvas.height = 2;
	return canvas;
}
function themeOf(el) {
	const scoped = el.closest("[data-theme]")?.getAttribute("data-theme");
	if (scoped) return scoped === "dark" ? "dark" : "light";
	return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function setVec3(u, hex) {
	const [r, g, b] = hexToRgb(hex);
	u[0] = r;
	u[1] = g;
	u[2] = b;
}
async function createRuntime() {
	const glCanvas = document.createElement("canvas");
	const context = glCanvas.getContext("webgl2", {
		alpha: true,
		premultipliedAlpha: true,
		antialias: false,
		depth: false,
		stencil: false
	});
	if (!context) throw new Error("WebGL2 is not available");
	const gl = context;
	let glW = 0;
	let glH = 0;
	/** Where each member of the Lens block starts, in floats, and the block as it is sent. */
	let at;
	let block = new Float32Array(0);
	/** False between a lost context and its return: nothing is drawn. */
	let alive = false;
	/** The program, the quad and the state every draw shares. Again after a lost context comes back. */
	function setUp() {
		const compile = (type, src) => {
			const sh = gl.createShader(type);
			gl.shaderSource(sh, src);
			gl.compileShader(sh);
			return sh;
		};
		const vs = compile(gl.VERTEX_SHADER, VERTEX);
		const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
		const program = gl.createProgram();
		gl.attachShader(program, vs);
		gl.attachShader(program, fs);
		gl.bindAttribLocation(program, 0, "aPos");
		gl.bindAttribLocation(program, 1, "aUv");
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			if (gl.isContextLost()) return false;
			for (const sh of [vs, fs]) if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn("[liquid-glass] control shader failed to compile", gl.getShaderInfoLog(sh));
			throw new Error("The glass shader did not link");
		}
		gl.useProgram(program);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
		gl.enableVertexAttribArray(1);
		gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
		const lens = gl.getUniformBlockIndex(program, "Lens");
		gl.uniformBlockBinding(program, lens, 0);
		const offsets = gl.getActiveUniforms(program, gl.getUniformIndices(program, [...UNIFORMS]), gl.UNIFORM_OFFSET);
		at = Object.fromEntries(UNIFORMS.map((name, i) => [name, offsets[i] / 4]));
		block = new Float32Array(gl.getActiveUniformBlockParameter(program, lens, gl.UNIFORM_BLOCK_DATA_SIZE) / 4);
		gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, gl.createBuffer());
		gl.bufferData(gl.UNIFORM_BUFFER, block.byteLength, gl.DYNAMIC_DRAW);
		gl.uniform1i(gl.getUniformLocation(program, "uBack"), 0);
		gl.uniform1i(gl.getUniformLocation(program, "uFront"), 1);
		gl.disable(gl.BLEND);
		gl.disable(gl.DEPTH_TEST);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
		return true;
	}
	alive = setUp();
	/** Uploads a layer into its texture (made on first use), the backdrop with its mipmaps for the blur. */
	function upload(tex, unit, layer, mipmapped) {
		gl.activeTexture(gl.TEXTURE0 + unit);
		if (!tex) {
			tex = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmapped ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
		} else gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, layer);
		if (mipmapped) gl.generateMipmap(gl.TEXTURE_2D);
		return tex;
	}
	const views = new Set();
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	let raf = 0;
	const wake = () => {
		if (!raf) raf = requestAnimationFrame(tick$1);
	};
	glCanvas.addEventListener("webglcontextlost", (e) => {
		e.preventDefault();
		alive = false;
	});
	glCanvas.addEventListener("webglcontextrestored", () => {
		for (const v of views) {
			v.bgTex = v.fgTex = null;
			v.dirty = true;
		}
		glW = glCanvas.width;
		glH = glCanvas.height;
		alive = setUp();
		wake();
	});
	const io = new IntersectionObserver((entries) => {
		for (const entry of entries) for (const v of views) if (v.canvas === entry.target) {
			v.visible = entry.isIntersecting;
			if (v.visible) v.dirty = true;
		}
		wake();
	});
	const themeChanged = () => {
		views.forEach((v) => v.dirty = true);
		wake();
	};
	new MutationObserver(themeChanged).observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["data-theme"],
		subtree: true
	});
	new MutationObserver(themeChanged).observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["class"]
	});
	function resizeLayers(v, spec) {
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const devW = Math.max(2, Math.round(spec.width * dpr));
		const devH = Math.max(2, Math.round(spec.height * dpr));
		if (devW === v.devW && devH === v.devH && dpr === v.dpr) return;
		v.devW = devW;
		v.devH = devH;
		v.dpr = dpr;
		v.canvas.width = devW;
		v.canvas.height = devH;
		for (const c of [v.bgCanvas, v.fgCanvas]) {
			c.width = devW;
			c.height = devH;
		}
	}
	const pointer = {
		x: 0,
		y: 0,
		active: false,
		moved: false,
		mix: 0
	};
	window.addEventListener("pointermove", (e) => {
		pointer.x = e.clientX;
		pointer.y = e.clientY;
		pointer.active = true;
		pointer.moved = true;
		wake();
	}, { passive: true });
	window.addEventListener("scroll", () => {
		pointer.moved = true;
		wake();
	}, {
		passive: true,
		capture: true
	});
	document.documentElement.addEventListener("pointerleave", () => {
		pointer.active = false;
		pointer.moved = true;
		wake();
	});
	for (const type of [
		"pointerdown",
		"pointerup",
		"pointercancel",
		"pointerout"
	]) window.addEventListener(type, wake, {
		passive: true,
		capture: true
	});
	const beam = {
		x: 0,
		y: 0,
		over: null,
		id: -1
	};
	window.addEventListener("pointermove", (e) => {
		if (!LIGHT.on || e.pointerId !== beam.id) return;
		beam.x = e.clientX;
		beam.y = e.clientY;
		beam.over = e.target;
	}, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointerdown", (e) => {
		if (!LIGHT.on || e.button !== 0 || HANDED_ON.has(e)) return;
		beam.x = e.clientX;
		beam.y = e.clientY;
		beam.over = e.target;
		beam.id = e.pointerId;
	}, {
		passive: true,
		capture: true
	});
	const lift = (e) => {
		if (e.pointerId !== beam.id) return;
		beam.id = -1;
		for (const v of views) v.light.press = false;
	};
	window.addEventListener("pointerup", lift, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointercancel", lift, {
		passive: true,
		capture: true
	});
	const key = (e) => {
		if (e.key !== " " && e.key !== "Enter") return;
		const down = e.type === "keydown";
		if (down && (!LIGHT.on || e.repeat)) return;
		const focused = document.activeElement;
		for (const v of views) {
			const host = v.canvas.parentElement;
			const held = down && !!focused && !!host && (host.contains(focused) || focused.contains(host));
			if (held && !v.light.key && !v.light.press) v.light.x = v.light.y = 0;
			v.light.key = held;
		}
		wake();
	};
	window.addEventListener("keydown", key, true);
	window.addEventListener("keyup", key, true);
	window.addEventListener("focusout", () => {
		for (const v of views) v.light.key = false;
		wake();
	}, true);
	/** Works out and advances a view's pointer light. `changed`: it must be drawn again; `moving`: it still changes. */
	function pointerLight(v, spec, dt, still) {
		const l = v.light;
		const u = v.u.light;
		if (!LIGHT.on && l.glow.x === 0 && u[3] === 0) return {
			changed: false,
			moving: false
		};
		if (LIGHT.on && v.lensHx > 0 && beam.id !== -1 && !l.press) {
			const rect = v.canvas.getBoundingClientRect();
			const cx = rect.left + v.lensX * spec.unit;
			const cy = rect.top + v.lensY * spec.unit;
			const host = v.canvas.parentElement;
			const over = Math.abs(beam.x - cx) <= v.lensHx * spec.unit && Math.abs(beam.y - cy) <= v.lensHy * spec.unit && !!host && beam.over instanceof Node && host.contains(beam.over) && !host.matches(":disabled, [data-disabled], [aria-disabled=\"true\"]");
			if (over) {
				l.press = true;
				l.x = beam.x - cx;
				l.y = beam.y - cy;
			}
		}
		const held = l.press || l.key;
		const target = LIGHT.on && held ? LIGHT.press : 0;
		let moving = false;
		if (still) {
			l.glow.x = target;
			l.glow.v = 0;
		} else moving = stepSpring$1(l.glow, target, held ? {
			omega: 2 * Math.PI / Math.max(LIGHT.rise, .01),
			zeta: Math.min(1, Math.max(.05, 1 - LIGHT.riseBounce))
		} : {
			omega: 2 * Math.PI / Math.max(LIGHT.fade, .01),
			zeta: 1
		}, dt);
		const shine = Math.min(1, Math.max(0, l.glow.x));
		const strength = themeOf(v.canvas) === "dark" ? LIGHT.strengthDark : LIGHT.strength;
		const span = Math.min(Math.max(LIGHT.sizeMin, LIGHT.sizeMax), Math.max(LIGHT.sizeMin, LIGHT.size * 2 * Math.max(v.lensHx, v.lensHy) * spec.unit));
		const next = shine > 0 ? [
			l.x / spec.unit,
			l.y / spec.unit,
			span / spec.unit,
			shine * Math.min(1, Math.max(0, strength))
		] : [
			0,
			0,
			1,
			0
		];
		const changed = next[0] !== u[0] || next[1] !== u[1] || next[2] !== u[2] || next[3] !== u[3];
		if (changed) for (let i = 0; i < 4; i++) u[i] = next[i];
		return {
			changed,
			moving
		};
	}
	/** Aims the cursor light. False when it lands where it already was: nothing to draw again. */
	function aimLight(v, spec) {
		const rect = v.canvas.getBoundingClientRect();
		const dx = pointer.x - (rect.left + v.lensX * spec.unit);
		const dy = pointer.y - (rect.top + v.lensY * spec.unit);
		const d = Math.hypot(dx, dy);
		const aim = d > .5 ? Math.round(Math.atan2(dy, dx) * (360 / Math.PI)) : v.aim;
		const mix = spec.cursorLight ? pointer.mix : 0;
		const same = mix === v.u.lightMix && (mix === 0 || aim === v.aim);
		if (aim !== v.aim) {
			v.aim = aim;
			v.u.lightDir[0] = Math.cos(aim * Math.PI / 360);
			v.u.lightDir[1] = Math.sin(aim * Math.PI / 360);
		}
		v.u.lightMix = mix;
		return !same;
	}
	function present(v) {
		if (!alive || !v.bgTex || !v.fgTex) return;
		if (glW < v.devW || glH < v.devH) {
			glW = glCanvas.width = Math.max(glW, v.devW);
			glH = glCanvas.height = Math.max(glH, v.devH);
		}
		gl.viewport(0, glH - v.devH, v.devW, v.devH);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, v.bgTex);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, v.fgTex);
		const u = v.u;
		block.set(u.size, at.uSize);
		block[at.uUnit] = u.unit;
		block[at.uDevicePx] = u.devicePx;
		block[at.uBlurShift] = u.blurShift;
		block.set(u.center, at.uCenter);
		block.set(u.half, at.uHalf);
		block[at.uRadius] = u.radius;
		block[at.uBevel] = u.bevel;
		block[at.uRefract] = u.refract;
		block[at.uMag] = u.mag;
		block[at.uDisp] = u.disp;
		block[at.uBlurC] = u.blurC;
		block[at.uBlurE] = u.blurE;
		block[at.uFrost] = u.frost;
		block[at.uRim] = u.rim;
		block[at.uCaustic] = u.caustic;
		block[at.uInner] = u.inner;
		block[at.uTopRefl] = u.topRefl;
		block[at.uShOp] = u.shOp;
		block[at.uShSoft] = u.shSoft;
		block[at.uShOff] = u.shOff;
		block.set(u.stretch, at.uStretch);
		block.set(u.shift, at.uShift);
		block.set(u.frostCenter, at.uFrostCenter);
		block.set(u.frostEdge, at.uFrostEdge);
		block.set(u.surface, at.uSurface);
		block[at.uLensOn] = u.lensOn;
		block.set(u.lightDir, at.uLightDir);
		block[at.uLightMix] = u.lightMix;
		block.set(u.light, at.uLight);
		block[at.uFgHide] = u.fgHide;
		gl.bufferSubData(gl.UNIFORM_BUFFER, 0, block);
		gl.drawArrays(gl.TRIANGLES, 0, 6);
		v.ctx.clearRect(0, 0, v.devW, v.devH);
		v.ctx.drawImage(glCanvas, 0, 0, v.devW, v.devH, 0, 0, v.devW, v.devH);
	}
	function render(v, refresh) {
		const t0 = performance.now();
		const spec = v.spec();
		resizeLayers(v, spec);
		const theme = themeOf(v.canvas);
		const tokens = glassTokens[theme];
		const bg = v.bgCanvas.getContext("2d");
		const fg = v.fgCanvas.getContext("2d");
		for (const ctx of [bg, fg]) {
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, v.devW, v.devH);
			ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
		}
		const lens = spec.draw(bg, fg, tokens, theme);
		if (alive) {
			v.bgTex = upload(v.bgTex, 0, v.bgCanvas, true);
			v.fgTex = upload(v.fgTex, 1, v.fgCanvas, false);
		}
		const u = v.u;
		u.size[0] = v.devW;
		u.size[1] = v.devH;
		u.unit = spec.unit * v.dpr;
		u.devicePx = 1 / (spec.unit * v.dpr);
		u.blurShift = Math.log2(Math.max(spec.unit * v.dpr / SHADER_DPR_REF, .001));
		u.center[0] = lens.x;
		u.center[1] = lens.y;
		u.half[0] = Math.max(lens.hx, .5);
		u.half[1] = Math.max(lens.hy, .5);
		u.radius = Math.max(0, Math.min(lens.radius, Math.min(lens.hx, lens.hy) - .5));
		u.bevel = Math.max(lens.bevel, 1);
		u.refract = lens.refract;
		u.mag = lens.mag;
		u.disp = lens.disp;
		u.blurC = lens.blurCenter;
		u.blurE = lens.blurEdge;
		u.frost = lens.frost;
		u.rim = lens.rim;
		u.caustic = lens.caustic;
		u.inner = lens.inner;
		u.topRefl = lens.topRefl;
		u.shOp = lens.shadowOpacity;
		u.shSoft = lens.shadowSoftness;
		u.shOff = lens.shadowOffset;
		u.stretch[0] = lens.stretchX;
		u.stretch[1] = lens.stretchY;
		u.shift[0] = lens.shiftX;
		u.shift[1] = 0;
		setVec3(u.frostCenter, lens.frostCenter ?? tokens.frostCenter);
		setVec3(u.frostEdge, lens.frostEdge ?? tokens.frostEdge);
		if (refresh || !v.surface) v.surface = getComputedStyle(v.canvas).getPropertyValue("--glass-surface").trim() || tokens.surface;
		setVec3(u.surface, v.surface.startsWith("#") ? v.surface : tokens.surface);
		u.lensOn = lens.visible === false ? 0 : 1;
		u.fgHide = spec.fgUnderLens ?? 0;
		v.lensX = lens.x;
		v.lensY = lens.y;
		v.lensHx = lens.visible === false ? 0 : lens.hx * lens.stretchX;
		v.lensHy = lens.visible === false ? 0 : lens.hy * lens.stretchY;
		aimLight(v, spec);
		present(v);
		v.renders++;
		v.renderMs += performance.now() - t0;
	}
	let last = 0;
	function tick$1(now) {
		raf = 0;
		const dt = last ? Math.min((now - last) / 1e3, 1 / 30) : 1 / 60;
		last = now;
		const mixTarget = pointer.active ? 1 : 0;
		const mixBefore = pointer.mix;
		pointer.mix = reducedMotion.matches ? mixTarget : pointer.mix + (mixTarget - pointer.mix) * Math.min(1, dt * 6);
		if (Math.abs(pointer.mix - mixTarget) < .002) pointer.mix = mixTarget;
		const relight = pointer.moved || pointer.mix !== mixBefore;
		pointer.moved = false;
		let running = pointer.mix !== mixTarget;
		for (const v of views) {
			const spec = v.spec();
			const moving = spec.step?.(dt, reducedMotion.matches) ?? false;
			if (moving) running = true;
			if (!v.visible) continue;
			const lit = pointerLight(v, spec, dt, reducedMotion.matches);
			if (lit.moving) running = true;
			if (moving || v.dirty || spec.alwaysRender) {
				const refresh = v.dirty;
				v.dirty = false;
				render(v, refresh);
				if (spec.alwaysRender) running = true;
			} else if (relight && v.devW > 0) {
				const spec$1 = v.spec();
				if (spec$1.cursorLight && aimLight(v, spec$1) || lit.changed) present(v);
			} else if (lit.changed && v.devW > 0) present(v);
		}
		if (running) raf = requestAnimationFrame(tick$1);
		else last = 0;
	}
	wake();
	return { async createView(canvas, spec) {
		const view = {
			canvas,
			ctx: canvas.getContext("2d", { willReadFrequently: false }),
			spec,
			bgCanvas: makeLayer(),
			fgCanvas: makeLayer(),
			bgTex: null,
			fgTex: null,
			u: createUniforms(),
			devW: 0,
			devH: 0,
			dpr: 0,
			dirty: true,
			visible: true,
			surface: "",
			lensX: 0,
			lensY: 0,
			aim: 9999,
			lensHx: 0,
			lensHy: 0,
			light: {
				glow: {
					x: 0,
					v: 0
				},
				x: 0,
				y: 0,
				press: false,
				key: false
			},
			renders: 0,
			renderMs: 0
		};
		views.add(view);
		io.observe(canvas);
		resizeLayers(view, spec());
		wake();
		return {
			invalidate: () => {
				view.dirty = true;
				wake();
			},
			stats: () => ({
				renders: view.renders,
				ms: view.renderMs
			}),
			dispose: () => {
				views.delete(view);
				io.unobserve(canvas);
				gl.deleteTexture(view.bgTex);
				gl.deleteTexture(view.fgTex);
			}
		};
	} };
}
let runtime = null;
/** Lazily creates the shared renderer (client only). */
function getGlassRuntime() {
	runtime ??= createRuntime();
	return runtime;
}

//#endregion
//#region src/client/liquid-glass/upstream/controls/glass/physics.ts
/** Damped spring toward `target` (omega = speed, zeta = damping ratio; 1 = critical). */
function stepSpring(s, target, omega, zeta, dt) {
	const d = s.x - target;
	if (zeta > .9995) {
		const b = s.v + omega * d;
		const e = Math.exp(-omega * dt);
		s.x = target + (d + b * dt) * e;
		s.v = (s.v - omega * b * dt) * e;
	} else {
		const wd = omega * Math.sqrt(1 - zeta * zeta);
		const b = (s.v + zeta * omega * d) / wd;
		const e = Math.exp(-zeta * omega * dt);
		const cos = Math.cos(wd * dt);
		const sin = Math.sin(wd * dt);
		const x = (d * cos + b * sin) * e;
		s.x = target + x;
		s.v = e * wd * (b * cos - d * sin) - zeta * omega * x;
	}
	const settled = Math.abs(s.x - target) < 5e-4 * Math.max(1, Math.abs(target)) && Math.abs(s.v) < .005;
	if (settled) {
		s.x = target;
		s.v = 0;
	}
	return !settled;
}
/** The slider's press spring: pressSpeed 16, pressBounce 0.4. */
const PRESS = {
	omega: 16,
	zeta: .6
};
const lerp = (a, b, t) => a + (b - a) * t;
const saturate = (v) => Math.max(0, Math.min(1, v));
/** Defaults of the hero slider (params.ts). */
const sliderOptics = {
	refraction: 37,
	restRefraction: 6,
	bevelWidth: 62,
	cornerRadius: 126,
	magnification: 0,
	dispersion: .12,
	blurCenter: .35,
	blurEdge: 2.2,
	frostBlur: 4,
	rimIntensity: .55,
	topReflection: .3,
	innerShading: .1,
	causticStrength: .08,
	shadowOpacity: .12,
	shadowSoftness: 34,
	shadowOffset: 22
};
/**
* Morph between a small resting pill and the big pressed lens (engine applyPress).
* `press` may overshoot 0…1 with the spring; `frost` is the resting frost amount.
*/
function pressedLens(press, rest, lens, frostAtRest, o = sliderOptics) {
	const p = Math.max(-.12, Math.min(1.15, press));
	const pc = saturate(press);
	const hx = lerp(rest.w / 2, lens.w / 2, p);
	const hy = lerp(rest.h / 2, lens.h / 2, p);
	const frost = frostAtRest * (1 - pc);
	const clear = 1 - frost;
	return {
		hx,
		hy,
		radius: Math.min(lerp(rest.h / 2, o.cornerRadius, pc), Math.min(hx, hy) - 1),
		bevel: Math.max(lerp(rest.h * .42, o.bevelWidth, pc), 2),
		refract: lerp(o.restRefraction, o.refraction, pc) * lerp(.06, 1, clear),
		mag: o.magnification * pc,
		disp: o.dispersion * clear,
		blurCenter: lerp(o.blurCenter, o.frostBlur, frost),
		blurEdge: lerp(o.blurEdge, o.frostBlur, frost),
		frost,
		rim: o.rimIntensity * lerp(.04, 1, clear),
		caustic: o.causticStrength * clear,
		inner: o.innerShading * clear,
		topRefl: o.topReflection * clear,
		shadowOpacity: o.shadowOpacity * lerp(.55, 1, pc) * clear,
		shadowSoftness: o.shadowSoftness * lerp(.6, 1, pc),
		shadowOffset: o.shadowOffset * lerp(.5, 1, pc)
	};
}

//#endregion
//#region src/client/liquid-glass/upstream/controls/glass/draw.ts
function roundRect(ctx, x, y, w, h, r) {
	const rr = Math.max(0, Math.min(r, w / 2, h / 2));
	ctx.beginPath();
	ctx.roundRect(x, y, Math.max(w, 0), Math.max(h, 0), rr);
}
/** Slider-style track: flat inactive pill plus a flat accent fill ending at `fillEnd`. */
function drawTrack(ctx, o) {
	const { x, y, length, height, fillEnd } = o;
	roundRect(ctx, x, y - height / 2, length, height, height / 2);
	ctx.fillStyle = o.track;
	ctx.fill();
	const end = Math.max(x + height, fillEnd);
	if (fillEnd <= x || (o.fillOpacity ?? 1) <= 0) return;
	ctx.save();
	ctx.globalAlpha = o.fillOpacity ?? 1;
	roundRect(ctx, x, y - height / 2, end - x, height, height / 2);
	ctx.fillStyle = o.accent;
	ctx.fill();
	ctx.restore();
}
/** Scales the slider's spatial optics (designed for a 120-unit lens) to another lens height. */
function scaleOptics(o, k) {
	return {
		...o,
		refraction: o.refraction * k,
		restRefraction: o.restRefraction * k,
		bevelWidth: o.bevelWidth * k,
		shadowSoftness: o.shadowSoftness * k,
		shadowOffset: o.shadowOffset * k
	};
}

//#endregion
//#region src/client/glass-checkbox/install.ts
const UNITS = 100;
const MARGIN$2 = {
	x: 40,
	top: 40,
	bottom: 120
};
/** The cap overhangs the box and bends it at rest too, so the glass always reads as glass. */
const CAP = 1.2;
const REST_BEND = .55;
const SWELL = 1.18;
/** The glass renders at least this big (reference `sm`) even over 13–16px host boxes. */
const MIN_BOX = 18;
const MAX_BOX = 28;
/** The check stroke draws itself in as the fill arrives. */
function drawMark(ctx, progress, cx, cy, b) {
	if (progress <= .02) return;
	const pts = [
		[-.27, .02],
		[-.08, .2],
		[.29, -.2]
	].map(([px, py]) => [cx + (px ?? 0) * b, cy + (py ?? 0) * b]);
	const p0 = pts[0], p1 = pts[1], p2 = pts[2];
	const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
	const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
	ctx.save();
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = b * .13;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.setLineDash([l1 + l2, l1 + l2]);
	ctx.lineDashOffset = (l1 + l2) * (1 - progress);
	ctx.beginPath();
	ctx.moveTo(p0[0], p0[1]);
	ctx.lineTo(p1[0], p1[1]);
	ctx.lineTo(p2[0], p2[1]);
	ctx.stroke();
	ctx.restore();
}
/** Mixed state: the host's indeterminate checkbox (e.g. a partly selected group). */
function drawDash(ctx, progress, cx, cy, b) {
	if (progress <= .02) return;
	ctx.save();
	ctx.strokeStyle = "#ffffff";
	ctx.lineWidth = b * .13;
	ctx.lineCap = "round";
	ctx.globalAlpha *= Math.min(1, progress * 1.4);
	ctx.beginPath();
	ctx.moveTo(cx - b * .2, cy);
	ctx.lineTo(cx + b * .2, cy);
	ctx.stroke();
	ctx.restore();
}
function currentTheme$1() {
	return document.body.hasAttribute("data-ds-dark-theme") ? "dark" : "light";
}
function accentOf(input) {
	const value = getComputedStyle(input).getPropertyValue("--dsu-accent").trim();
	return value === "" ? null : value;
}
function buildSpec(inst) {
	const unit = inst.boxPx / UNITS;
	return {
		width: (UNITS + MARGIN$2.x * 2) * unit,
		height: (UNITS + MARGIN$2.top + MARGIN$2.bottom) * unit,
		unit,
		cursorLight: true,
		step(dt, reduced) {
			const target = inst.input.indeterminate || inst.input.checked ? 1 : 0;
			if (reduced) {
				inst.fill = {
					x: target,
					v: 0
				};
				inst.press = {
					x: inst.pressed ? 1 : 0,
					v: 0
				};
				return false;
			}
			const fill = stepSpring(inst.fill, target, 18, 1, dt);
			const press = stepSpring(inst.press, inst.pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
			return fill || press;
		},
		draw(bg, _fg, tokens) {
			const boxPx = inst.boxPx;
			const x = MARGIN$2.x * unit;
			const y = MARGIN$2.top * unit;
			const r = inst.radiusDesign * unit;
			roundRect(bg, x, y, boxPx, boxPx, r);
			bg.fillStyle = tokens.well;
			bg.fill();
			const p = saturate(inst.fill.x);
			if (p > 0) {
				bg.save();
				bg.globalAlpha = p;
				roundRect(bg, x, y, boxPx, boxPx, r);
				bg.fillStyle = inst.accent ?? tokens.accent;
				bg.fill();
				if (inst.input.indeterminate) drawDash(bg, p, x + boxPx / 2, y + boxPx / 2, boxPx);
				else drawMark(bg, p, x + boxPx / 2, y + boxPx / 2, boxPx);
				bg.restore();
			}
			const scaled = scaleOptics(sliderOptics, UNITS * CAP * SWELL / 120);
			const optics = {
				...scaled,
				restRefraction: scaled.refraction * REST_BEND,
				cornerRadius: inst.radiusDesign * CAP * SWELL
			};
			const lens = pressedLens(inst.press.x, {
				w: UNITS * CAP,
				h: UNITS * CAP
			}, {
				w: UNITS * CAP * SWELL,
				h: UNITS * CAP * SWELL
			}, 0, optics);
			lens.radius = inst.radiusDesign * (lens.hy / (UNITS / 2));
			return {
				...lens,
				x: MARGIN$2.x + UNITS / 2,
				y: MARGIN$2.top + UNITS / 2,
				stretchX: 1,
				stretchY: 1,
				shiftX: 0
			};
		}
	};
}
function eligible$1(input, allowEnhanced = false) {
	if (input.type !== "checkbox") return false;
	if (!allowEnhanced && input.hasAttribute("data-dsu-gcb-input")) return false;
	if (input.closest(".cm-editor, .cm-panel, .cm-search, [data-composer-card]")) return false;
	if (input.closest("[data-chat-flow], [data-chat-anchor-key]")) return false;
	if (input.closest("[hidden]") !== null) return false;
	const rect = input.getBoundingClientRect();
	if (rect.width < 10 || rect.height < 10) return false;
	if (rect.width > 30 || rect.height > 30) return false;
	if (Math.abs(rect.width - rect.height) > 7) return false;
	return true;
}
function createInstance$1(input) {
	const parent = input.parentElement;
	if (parent === null) return null;
	const rect = input.getBoundingClientRect();
	const css$15 = getComputedStyle(parent);
	const nativeCss = getComputedStyle(input);
	const nativeSize = Math.max(rect.width, rect.height);
	const boxPx = Math.max(MIN_BOX, Math.min(MAX_BOX, Math.round(nativeSize)));
	const nativeRadius = parseFloat(nativeCss.borderTopLeftRadius) || 0;
	const circle = nativeRadius >= nativeSize * .45;
	const radiusDesign = circle ? UNITS / 2 : 30;
	const box = document.createElement("span");
	box.setAttribute("data-dsu-gcb-box", "");
	box.style.width = `${boxPx}px`;
	box.style.height = `${boxPx}px`;
	box.style.borderRadius = circle ? "50%" : `${radiusDesign / UNITS * 100}%`;
	box.style.pointerEvents = "none";
	const canvas = document.createElement("canvas");
	canvas.setAttribute("aria-hidden", "true");
	canvas.style.width = `${(UNITS + MARGIN$2.x * 2) * (boxPx / UNITS)}px`;
	canvas.style.height = `${(UNITS + MARGIN$2.top + MARGIN$2.bottom) * (boxPx / UNITS)}px`;
	canvas.style.left = `${-MARGIN$2.x * (boxPx / UNITS)}px`;
	canvas.style.top = `${-MARGIN$2.top * (boxPx / UNITS)}px`;
	box.append(canvas);
	const hidSiblings = [];
	for (const child of Array.from(parent.children)) {
		if (child === input || child === box) continue;
		if (child.getAttribute("data-dsu-gcb-hide") !== null) {
			hidSiblings.push(child);
			continue;
		}
		const tag = child.tagName;
		if (tag !== "SPAN" && tag !== "SVG" && tag !== "I" && tag !== "IMG") continue;
		if ((child.textContent ?? "").trim() !== "") continue;
		const r = child.getBoundingClientRect();
		if (r.width <= 0 || r.height <= 0 || r.width > 40 || r.height > 40) continue;
		child.setAttribute("data-dsu-gcb-hide", "");
		hidSiblings.push(child);
	}
	const parentPositioned = css$15.position === "static";
	if (parentPositioned) parent.style.position = "relative";
	input.setAttribute("data-dsu-gcb-input", "");
	parent.append(box);
	const theme = currentTheme$1();
	box.setAttribute("data-theme", theme);
	const abort = new AbortController();
	const signal = abort.signal;
	const inst = {
		input,
		parent,
		box,
		canvas,
		boxPx,
		radiusDesign,
		hidSiblings,
		parentPositioned,
		abort,
		view: null,
		disposed: false,
		fill: {
			x: input.checked || input.indeterminate ? 1 : 0,
			v: 0
		},
		press: {
			x: 0,
			v: 0
		},
		pressed: false,
		accent: accentOf(input),
		theme,
		disabled: input.disabled,
		lastLeft: Number.NaN,
		lastTop: Number.NaN
	};
	if (input.disabled) box.style.opacity = "0.45";
	const press = (value) => {
		inst.pressed = value;
		inst.view?.invalidate();
	};
	input.addEventListener("pointerdown", () => {
		press(true);
	}, { signal });
	input.addEventListener("pointerup", () => {
		press(false);
	}, { signal });
	input.addEventListener("pointerleave", () => {
		press(false);
	}, { signal });
	input.addEventListener("pointercancel", () => {
		press(false);
	}, { signal });
	input.addEventListener("change", () => {
		inst.view?.invalidate();
	}, { signal });
	input.addEventListener("input", () => {
		inst.view?.invalidate();
	}, { signal });
	const spec = buildSpec(inst);
	getGlassRuntime().then((runtime$1) => runtime$1.createView(canvas, () => spec)).then((view) => {
		if (inst.disposed) {
			view.dispose();
			return;
		}
		inst.view = view;
		view.invalidate();
	}).catch(() => {});
	return inst;
}
function position$1(inst) {
	const { input, parent, box, boxPx } = inst;
	const rect = input.getBoundingClientRect();
	const parentRect = parent.getBoundingClientRect();
	const css$15 = getComputedStyle(parent);
	const borderLeft = parseFloat(css$15.borderLeftWidth) || 0;
	const borderTop = parseFloat(css$15.borderTopWidth) || 0;
	const left = rect.left - parentRect.left - borderLeft + parent.scrollLeft + rect.width / 2 - boxPx / 2;
	const top = rect.top - parentRect.top - borderTop + parent.scrollTop + rect.height / 2 - boxPx / 2;
	if (!(Math.abs(left - inst.lastLeft) <= .25)) {
		inst.lastLeft = left;
		box.style.left = `${left}px`;
	}
	if (!(Math.abs(top - inst.lastTop) <= .25)) {
		inst.lastTop = top;
		box.style.top = `${top}px`;
	}
}
function destroy$1(inst) {
	inst.disposed = true;
	inst.abort.abort();
	inst.view?.dispose();
	inst.view = null;
	inst.box.remove();
	inst.input.removeAttribute("data-dsu-gcb-input");
	for (const el of inst.hidSiblings) el.removeAttribute("data-dsu-gcb-hide");
	if (inst.parentPositioned) inst.parent.style.position = "";
}
/**

* Install the global checkbox skin. Returns a disposer.

* @param options - enable gate.

* @returns disposer restoring every native checkbox.

*/
function installGlassCheckbox(options = {}) {
	const getEnabled = options.getEnabled ?? (() => true);
	const instances = new Map();
	let disposed = false;
	const sync = () => {
		if (disposed) return;
		const enabled = getEnabled() && document.documentElement.getAttribute("data-dsu-active") === "1";
		for (const [input, inst] of instances) if (!enabled || !input.isConnected || !eligible$1(input, true)) {
			destroy$1(inst);
			instances.delete(input);
		}
		if (!enabled) return;
		for (const input of document.querySelectorAll("input[type=\"checkbox\"]")) {
			let inst = instances.get(input);
			if (inst === void 0) {
				if (!eligible$1(input)) continue;
				const created = createInstance$1(input);
				if (created === null) continue;
				instances.set(input, created);
				inst = created;
			}
			position$1(inst);
			const theme = currentTheme$1();
			if (theme !== inst.theme) {
				inst.theme = theme;
				inst.box.setAttribute("data-theme", theme);
				inst.view?.invalidate();
			}
			const accent = accentOf(input);
			if (accent !== inst.accent) {
				inst.accent = accent;
				inst.view?.invalidate();
			}
			if (input.disabled !== inst.disabled) {
				inst.disabled = input.disabled;
				inst.box.style.opacity = input.disabled ? "0.45" : "";
			}
			for (const child of Array.from(inst.parent.children)) {
				if (child === input || child === inst.box) continue;
				if (child.getAttribute("data-dsu-gcb-hide") !== null) continue;
				const tag = child.tagName;
				if (tag !== "SPAN" && tag !== "SVG" && tag !== "I" && tag !== "IMG") continue;
				if ((child.textContent ?? "").trim() !== "") continue;
				const r = child.getBoundingClientRect();
				if (r.width > 0 && r.height > 0 && r.width <= 40 && r.height <= 40) child.setAttribute("data-dsu-gcb-hide", "");
			}
		}
	};
	const stopPolling = pollEvery(sync);
	if (document.readyState === "complete") sync();
	else if (typeof window !== "undefined") window.addEventListener("load", sync, { once: true });
	return () => {
		disposed = true;
		stopPolling();
		if (typeof window !== "undefined") window.removeEventListener("load", sync);
		for (const inst of instances.values()) destroy$1(inst);
		instances.clear();
	};
}

//#endregion
//#region src/client/glass-select/install.ts
let uid = 0;
function currentTheme() {
	return document.body.hasAttribute("data-ds-dark-theme") ? "dark" : "light";
}
function selectOptions(select) {
	return Array.from(select.options).map((option) => ({
		value: option.value,
		label: (option.label || option.textContent || option.value || "").trim(),
		disabled: option.disabled
	}));
}
function associatedLabel(select) {
	const aria = select.getAttribute("aria-label");
	if (aria !== null && aria.trim() !== "") return aria.trim();
	const labelledBy = select.getAttribute("aria-labelledby");
	if (labelledBy !== null) {
		const text$1 = labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
		if (text$1 !== "") return text$1;
	}
	if (select.id !== "") {
		const label = document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
		const text$1 = label?.textContent?.trim() ?? "";
		if (text$1 !== "") return text$1;
	}
	const wrapping = select.closest("label");
	const text = wrapping?.textContent?.trim() ?? "";
	if (text !== "") return text;
	return select.getAttribute("title") ?? select.getAttribute("name") ?? "选择";
}
function optionsKey(rows) {
	return rows.map((row) => `${row.value}\u0001${row.label}\u0001${row.disabled ? 1 : 0}`).join("");
}
function placeholderOf(select, rows) {
	const explicit = select.getAttribute("data-placeholder");
	if (explicit !== null && explicit.trim() !== "") return explicit.trim();
	const empty = rows.find((row) => row.value === "");
	return empty !== void 0 && empty.label !== "" ? empty.label : "请选择";
}
function eligible(select, allowEnhanced = false) {
	if (select.tagName !== "SELECT" || select.multiple) return false;
	if (select.size > 1) return false;
	if (!allowEnhanced && select.hasAttribute("data-dsu-gsel-select")) return false;
	if (select.closest(".cm-editor, .cm-panel, [data-composer-card]")) return false;
	const rect = select.getBoundingClientRect();
	if (rect.width < 40 || rect.height < 16) return false;
	return true;
}
function position(inst) {
	const { select, parent, box } = inst;
	const rect = select.getBoundingClientRect();
	const parentRect = parent.getBoundingClientRect();
	const css$15 = getComputedStyle(parent);
	const borderLeft = parseFloat(css$15.borderLeftWidth) || 0;
	const borderTop = parseFloat(css$15.borderTopWidth) || 0;
	const left = rect.left - parentRect.left - borderLeft + parent.scrollLeft;
	const top = rect.top - parentRect.top - borderTop + parent.scrollTop;
	if (!(Math.abs(left - inst.lastLeft) <= .25)) {
		inst.lastLeft = left;
		box.style.left = `${left}px`;
	}
	if (!(Math.abs(top - inst.lastTop) <= .25)) {
		inst.lastTop = top;
		box.style.top = `${top}px`;
	}
	if (!(Math.abs(rect.width - inst.lastWidth) <= .25)) {
		inst.lastWidth = rect.width;
		box.style.width = `${rect.width}px`;
	}
	if (!(Math.abs(rect.height - inst.lastHeight) <= .25)) {
		inst.lastHeight = rect.height;
		box.style.height = `${rect.height}px`;
	}
}
let panel = null;
let openInstance = null;
let activeIndex = -1;
let openRows = [];
let globalAbort = null;
function ensurePanel() {
	if (panel !== null && panel.isConnected) return panel;
	panel = document.createElement("div");
	panel.setAttribute("data-dsu-gsel-panel", "");
	panel.setAttribute("role", "listbox");
	panel.setAttribute("tabindex", "-1");
	panel.addEventListener("pointerdown", (event) => {
		event.preventDefault();
	});
	document.body.append(panel);
	return panel;
}
function selectedIndex(inst) {
	const select = inst.select;
	if (select.selectedIndex < 0) return -1;
	return select.selectedIndex;
}
function setActive(index) {
	if (openInstance === null) return;
	const rows = openRows;
	if (rows.length === 0) return;
	const clamped = Math.max(0, Math.min(rows.length - 1, index));
	activeIndex = clamped;
	rows.forEach((row, i) => {
		if (i === clamped) row.setAttribute("data-active", "1");
		else row.removeAttribute("data-active");
	});
	const active = rows[clamped];
	if (active !== void 0) {
		openInstance.trigger.setAttribute("aria-activedescendant", active.id);
		if (typeof active.scrollIntoView === "function") active.scrollIntoView({ block: "nearest" });
	}
}
function moveActive(delta) {
	const rows = openRows;
	if (rows.length === 0) return;
	let index = activeIndex;
	for (let step = 0; step < rows.length; step += 1) {
		index = ((index + delta) % rows.length + rows.length) % rows.length;
		if (!rows[index].disabled) break;
	}
	setActive(index);
}
function positionPanel(inst) {
	if (panel === null) return;
	const rect = inst.trigger.getBoundingClientRect();
	const gap = 6;
	const natural = inst.rows.length * 38 + 10;
	const maxHeight = Math.max(120, Math.min(320, window.innerHeight - 24));
	const height = Math.min(natural, maxHeight);
	const below = window.innerHeight - rect.bottom - gap - 8;
	const above = rect.top - gap - 8;
	const placeAbove = below < height && above > below;
	const top = placeAbove ? rect.top - gap - Math.min(height, Math.max(0, above)) : rect.bottom + gap;
	const width = Math.max(rect.width, 150);
	const left = Math.min(rect.left, window.innerWidth - width - 8);
	panel.style.left = `${Math.max(8, left)}px`;
	panel.style.top = `${Math.max(8, top)}px`;
	panel.style.width = `${width}px`;
	panel.style.maxHeight = `${Math.min(height, placeAbove ? Math.max(0, above) : Math.max(0, below))}px`;
	panel.setAttribute("data-side", placeAbove ? "top" : "bottom");
}
function closePopup(refocus) {
	if (openInstance === null && panel === null) return;
	const inst = openInstance;
	openInstance = null;
	activeIndex = -1;
	openRows = [];
	globalAbort?.abort();
	globalAbort = null;
	if (inst !== null) {
		inst.trigger.setAttribute("aria-expanded", "false");
		inst.trigger.removeAttribute("aria-activedescendant");
		const id = panel?.id ?? "";
		if (id !== "") inst.trigger.removeAttribute("aria-controls");
		if (refocus) inst.trigger.focus({ preventScroll: true });
	}
	panel?.remove();
	panel = null;
}
function commit(inst, index) {
	const row = inst.rows[index];
	if (row === void 0 || row.disabled) return;
	const select = inst.select;
	const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
	if (setter !== void 0) setter.call(select, row.value);
	else select.value = row.value;
	select.dispatchEvent(new Event("input", { bubbles: true }));
	select.dispatchEvent(new Event("change", { bubbles: true }));
	syncText(inst);
	closePopup(true);
}
function openPopup(inst) {
	if (inst.select.disabled) return;
	if (openInstance === inst) {
		closePopup(true);
		return;
	}
	closePopup(false);
	openInstance = inst;
	activeIndex = -1;
	inst.rows = selectOptions(inst.select);
	inst.renderedKey = optionsKey(inst.rows);
	const el = ensurePanel();
	el.id = `dsu-gsel-list-${++uid}`;
	el.setAttribute("data-theme", currentTheme());
	el.setAttribute("aria-label", inst.ariaLabel);
	el.textContent = "";
	openRows = inst.rows.map((row, index) => {
		const button = document.createElement("button");
		button.type = "button";
		button.setAttribute("data-dsu-gsel-row", "");
		button.setAttribute("role", "option");
		button.id = `${el.id}-${index}`;
		button.disabled = row.disabled;
		button.setAttribute("aria-selected", index === selectedIndex(inst) ? "true" : "false");
		const label = document.createElement("span");
		label.setAttribute("data-dsu-gsel-lab", "");
		label.textContent = row.label;
		const check = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		check.setAttribute("data-dsu-gsel-check", "");
		check.setAttribute("viewBox", "0 0 16 16");
		check.setAttribute("aria-hidden", "true");
		const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
		path.setAttribute("d", "M3.5 8.5 6.5 11.5 12.5 4.5");
		path.setAttribute("fill", "none");
		path.setAttribute("stroke", "currentColor");
		path.setAttribute("stroke-width", "1.8");
		path.setAttribute("stroke-linecap", "round");
		path.setAttribute("stroke-linejoin", "round");
		check.append(path);
		button.append(label, check);
		button.addEventListener("pointermove", () => {
			if (activeIndex !== index && !row.disabled) setActive(index);
		});
		button.addEventListener("click", (event) => {
			event.preventDefault();
			commit(inst, index);
		});
		el.append(button);
		return button;
	});
	inst.trigger.setAttribute("aria-expanded", "true");
	inst.trigger.setAttribute("aria-controls", el.id);
	positionPanel(inst);
	const start$1 = selectedIndex(inst);
	const firstEnabled = inst.rows.findIndex((row) => !row.disabled);
	setActive(start$1 >= 0 && !(inst.rows[start$1]?.disabled ?? false) ? start$1 : Math.max(0, firstEnabled));
	globalAbort = new AbortController();
	const signal = globalAbort.signal;
	document.addEventListener("pointerdown", (event) => {
		const target = event.target;
		if (target === null) return;
		if (inst.box.contains(target) || el.contains(target)) return;
		closePopup(false);
	}, {
		capture: true,
		signal
	});
	window.addEventListener("resize", () => {
		closePopup(false);
	}, { signal });
	window.addEventListener("scroll", (event) => {
		const target = event.target;
		if (target !== null && el.contains(target)) return;
		closePopup(false);
	}, {
		capture: true,
		signal
	});
}
function onTriggerKey(inst, event) {
	const isOpen = openInstance === inst;
	if (!isOpen) {
		if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			openPopup(inst);
		}
		return;
	}
	switch (event.key) {
		case "ArrowDown":
			event.preventDefault();
			moveActive(1);
			break;
		case "ArrowUp":
			event.preventDefault();
			moveActive(-1);
			break;
		case "Home": {
			event.preventDefault();
			const first = inst.rows.findIndex((row) => !row.disabled);
			if (first >= 0) setActive(first);
			break;
		}
		case "End": {
			event.preventDefault();
			let last = inst.rows.length - 1;
			while (last >= 0 && inst.rows[last]?.disabled === true) last -= 1;
			if (last >= 0) setActive(last);
			break;
		}
		case "Enter":
		case " ":
			event.preventDefault();
			if (activeIndex >= 0) commit(inst, activeIndex);
			break;
		case "Escape":
			event.preventDefault();
			closePopup(true);
			break;
		case "Tab":
			closePopup(false);
			break;
		default: break;
	}
}
/** Write the trigger text. The first fill is plain; a later change swaps in

* letter spans so the GlassSwap blur entrance (data-glass-letter) plays. */
function setSelectText(el, text) {
	if (el.textContent === text) return;
	if (text === "" || el.dataset.dsuGselTextReady !== "1") {
		el.dataset.dsuGselTextReady = "1";
		el.textContent = text;
		return;
	}
	const fragment = document.createDocumentFragment();
	Array.from(text).forEach((char, index) => {
		const span = document.createElement("span");
		span.setAttribute("data-glass-letter", "");
		span.style.setProperty("--glass-c", String(index));
		span.textContent = char;
		fragment.appendChild(span);
	});
	el.replaceChildren(fragment);
}
function syncText(inst) {
	const { select, trigger, textEl } = inst;
	inst.rows = selectOptions(select);
	const placeholder = placeholderOf(select, inst.rows);
	const index = select.selectedIndex;
	const current = index >= 0 ? inst.rows[index] : void 0;
	const empty = current === void 0 || current.value === "" && placeholder !== "" && current.label === placeholder;
	const text = empty ? placeholder : current?.label ?? "";
	setSelectText(textEl, text);
	const isPlaceholder = empty ? "1" : "0";
	if (textEl.getAttribute("data-placeholder") !== isPlaceholder) textEl.setAttribute("data-placeholder", isPlaceholder);
	if (trigger.getAttribute("aria-label") !== inst.ariaLabel) trigger.setAttribute("aria-label", inst.ariaLabel);
	const disabledNow = select.disabled ? "1" : "0";
	if (trigger.getAttribute("data-disabled") !== disabledNow) {
		trigger.setAttribute("data-disabled", disabledNow);
		trigger.disabled = select.disabled;
		trigger.tabIndex = select.disabled ? -1 : 0;
	}
	trigger.setAttribute("aria-disabled", select.disabled ? "true" : "false");
}
function createInstance(select) {
	const parent = select.parentElement;
	if (parent === null) return null;
	const css$15 = getComputedStyle(parent);
	const box = document.createElement("span");
	box.setAttribute("data-dsu-gsel-box", "");
	const trigger = document.createElement("button");
	trigger.type = "button";
	trigger.setAttribute("data-dsu-gsel-trigger", "");
	trigger.setAttribute("role", "combobox");
	trigger.setAttribute("aria-haspopup", "listbox");
	trigger.setAttribute("aria-expanded", "false");
	trigger.setAttribute("data-theme", currentTheme());
	const textEl = document.createElement("span");
	textEl.setAttribute("data-dsu-gsel-text", "");
	const chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	chevron.setAttribute("data-dsu-gsel-chevron", "");
	chevron.setAttribute("viewBox", "0 0 24 24");
	chevron.setAttribute("aria-hidden", "true");
	const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
	path.setAttribute("d", "m6 9 6 6 6-6");
	path.setAttribute("fill", "none");
	path.setAttribute("stroke", "currentColor");
	path.setAttribute("stroke-width", "2");
	path.setAttribute("stroke-linecap", "round");
	path.setAttribute("stroke-linejoin", "round");
	chevron.append(path);
	trigger.append(textEl, chevron);
	box.append(trigger);
	const parentPositioned = css$15.position === "static";
	if (parentPositioned) parent.style.position = "relative";
	select.setAttribute("data-dsu-gsel-select", "");
	const originalTabIndex = select.tabIndex;
	select.tabIndex = -1;
	select.setAttribute("aria-hidden", "true");
	parent.append(box);
	const abort = new AbortController();
	const signal = abort.signal;
	const inst = {
		select,
		parent,
		box,
		trigger,
		textEl,
		abort,
		parentPositioned,
		originalTabIndex,
		rows: [],
		renderedKey: "",
		ariaLabel: associatedLabel(select),
		lastLeft: Number.NaN,
		lastTop: Number.NaN,
		lastWidth: Number.NaN,
		lastHeight: Number.NaN
	};
	trigger.addEventListener("click", (event) => {
		event.stopPropagation();
		if (openInstance === inst) closePopup(true);
		else openPopup(inst);
	}, { signal });
	trigger.addEventListener("keydown", (event) => {
		onTriggerKey(inst, event);
	}, { signal });
	trigger.addEventListener("pointerdown", (event) => {
		event.preventDefault();
		trigger.focus({ preventScroll: true });
	}, { signal });
	syncText(inst);
	return inst;
}
function destroy(inst) {
	if (openInstance === inst) closePopup(false);
	inst.abort.abort();
	inst.box.remove();
	const { select } = inst;
	select.removeAttribute("data-dsu-gsel-select");
	select.removeAttribute("aria-hidden");
	select.tabIndex = inst.originalTabIndex;
	if (inst.parentPositioned) inst.parent.style.position = "";
}
/**

* Install the global select skin. Returns a disposer.

* @param options - enable gate.

* @returns disposer restoring every native select and closing the popup.

*/
function installGlassSelect(options = {}) {
	const getEnabled = options.getEnabled ?? (() => true);
	const instances = new Map();
	let disposed = false;
	const sync = () => {
		if (disposed) return;
		const enabled = getEnabled() && document.documentElement.getAttribute("data-dsu-active") === "1";
		for (const [select, inst] of instances) if (!enabled || !select.isConnected || !eligible(select, true)) {
			destroy(inst);
			instances.delete(select);
		}
		if (!enabled) return;
		for (const select of document.querySelectorAll("select")) {
			let inst = instances.get(select);
			if (inst === void 0) {
				if (!eligible(select)) continue;
				const created = createInstance(select);
				if (created === null) continue;
				instances.set(select, created);
				inst = created;
			}
			position(inst);
			inst.ariaLabel = associatedLabel(select);
			syncText(inst);
			const theme = currentTheme();
			if (inst.trigger.getAttribute("data-theme") !== theme) inst.trigger.setAttribute("data-theme", theme);
			if (openInstance === inst) if (optionsKey(inst.rows) !== inst.renderedKey) openPopup(inst);
			else positionPanel(inst);
		}
	};
	const stopPolling = pollEvery(sync);
	if (document.readyState === "complete") sync();
	else if (typeof window !== "undefined") window.addEventListener("load", sync, { once: true });
	return () => {
		disposed = true;
		stopPolling();
		if (typeof window !== "undefined") window.removeEventListener("load", sync);
		closePopup(false);
		for (const inst of instances.values()) destroy(inst);
		instances.clear();
	};
}

//#endregion
//#region src/client/presets.ts
const preset = (id, accent) => ({
	id,
	nameKey: `preset.${id}.name`,
	accent,
	config: { accent }
});
/** 黛青 — jade teal. */
const INK_TEAL = preset("ink-teal", "#1e8f7e");
/** 黛蓝 — deep ink blue. */
const INK_BLUE = preset("ink-blue", "#3f63d8");
/** 藕荷 — dusty lotus rose. */
const DUSTY_ROSE = preset("dusty-rose", "#c2788f");
/** 杏金 — apricot gold. */
const APRICOT_GOLD = preset("apricot-gold", "#c0863c");
/** 雾灰 — cool slate mist. */
const MIST_GRAY = preset("mist-gray", "#64728e");
/** 墨紫 — ink violet. */
const INK_VIOLET = preset("ink-violet", "#8268c4");
/** All shipped presets, in display order. */
const PRESETS = [
	INK_TEAL,
	INK_BLUE,
	DUSTY_ROSE,
	APRICOT_GOLD,
	MIST_GRAY,
	INK_VIOLET
];
/** Id → preset lookup. */
const PRESET_MAP = new Map(PRESETS.map((entry) => [entry.id, entry]));
/**
* Resolve a preset id to its partial config.
* @param id - preset id ('' or unknown ids resolve to undefined).
* @returns the preset's partial config, or undefined.
*/
function resolvePreset(id) {
	if (id === void 0 || id === "") return void 0;
	return PRESET_MAP.get(id)?.config;
}

//#endregion
//#region src/client/locales.ts
/** Locale dictionaries for the shortcuts settings section. */
/** Dictionary namespace owned by ui-custom's settings section. */
const NS = "ui-custom.shortcuts";
/** Simplified Chinese copy. */
const zh$6 = {
	nav: "快捷键",
	title: "快捷键",
	intro: "自定义键盘快捷键：新建对话、切换模型、切换思考强度、呼出应用用量面板，以及聊天输入框的发送与换行手势。组合键语法：Mod 代表 Ctrl 或 Meta（Mac 的 Command），例如 Mod+Alt+N。发送默认 Enter、换行默认 Shift+Enter——习惯 Enter 换行的可以把发送改为 Mod+Enter、换行改为 Enter。",
	newConversation: "新建对话",
	switchModel: "切换模型",
	cycleThinking: "切换思考强度",
	sendMessage: "发送消息",
	newline: "换行",
	usagePanel: "呼出用量",
	defaultWorkspaceTitle: "默认工作区",
	defaultWorkspaceDesc: "「新建对话」快捷键在此工作区创建会话；不指定则沿用当前会话的工作区。",
	defaultWorkspaceNone: "不指定",
	modelShortcutTitle: "模型快捷键",
	modelShortcutDesc: "为特定模型绑定快捷键，按下即切换过去（每个快捷键对应一个模型）。",
	modelShortcutEmpty: "尚未添加模型快捷键。点击「添加模型快捷键」后，录制组合键并选择目标模型。",
	modelShortcutAdd: "添加模型快捷键",
	modelShortcutRemove: "删除该绑定",
	modelShortcutPickTarget: "选择目标模型",
	modelCatalogEmpty: "当前会话没有可用的模型目录，无法选择目标模型。",
	modelCatalogUnavailable: "模型目录加载失败。",
	comboHint: "点击后按下组合键…",
	record: "录制快捷键",
	reset: "恢复默认",
	save: "保存",
	saving: "保存中…",
	dirty: "有未保存的修改",
	saveFailed: "保存失败：设置未写入，已还原本次修改。",
	recording: "正在录制快捷键…",
	loading: "加载中…",
	unavailable: "快捷键设置当前不可用",
	unavailableHint: "连接处于内存模式或该命名空间未对浏览器暴露。"
};
/** English copy. */
const en$6 = {
	nav: "Shortcuts",
	title: "Keyboard Shortcuts",
	intro: "Custom keyboard shortcuts: new conversation, next model, thinking-effort cycling, the app-usage panel, plus the composer send/newline gestures. Combo syntax: Mod means Ctrl or Meta (Cmd on macOS), e.g. Mod+Alt+N. Send defaults to Enter and newline to Shift+Enter — if you prefer Enter to insert a newline, set send to Mod+Enter and newline to Enter.",
	newConversation: "New conversation",
	switchModel: "Switch model",
	cycleThinking: "Cycle thinking effort",
	sendMessage: "Send message",
	newline: "Newline",
	usagePanel: "Open usage",
	defaultWorkspaceTitle: "Default workspace",
	defaultWorkspaceDesc: "The \"new conversation\" shortcut opens a session in this workspace; unset inherits the current session's workspace.",
	defaultWorkspaceNone: "Unset",
	modelShortcutTitle: "Model shortcuts",
	modelShortcutDesc: "Bind a key combo to a specific model; pressing it switches to that model directly.",
	modelShortcutEmpty: "No model shortcuts yet. Click \"Add model shortcut\", record a combo, and pick the target model.",
	modelShortcutAdd: "Add model shortcut",
	modelShortcutRemove: "Remove this binding",
	modelShortcutPickTarget: "Pick a target model",
	modelCatalogEmpty: "The current session has no model catalog to pick from.",
	modelCatalogUnavailable: "The model catalog failed to load.",
	comboHint: "Click, then press the combination…",
	record: "Record shortcut",
	reset: "Reset",
	save: "Save",
	saving: "Saving…",
	dirty: "Unsaved changes",
	saveFailed: "Save failed: the settings were not written; this change was reverted.",
	recording: "Recording shortcut…",
	loading: "Loading…",
	unavailable: "Shortcut settings are unavailable",
	unavailableHint: "The connection is in memory mode, or the namespace is not exposed to the browser."
};

//#endregion
//#region src/client/usage/usage-locales.ts
/** Locale dictionaries for the app-usage surface (settings section + overlay). */
/** Dictionary namespace owned by the usage surface. */
const USAGE_NS = "ui-custom.usage";
/** Simplified Chinese copy. */
const zh$5 = {
	nav: "用量",
	title: "用量",
	intro: "按时间窗口查看所用模型的 Token 用量、缓存命中与使用时长，也可切换查看具体某个模型的用量。数据来自各会话的用量投影（token-meter / session-stats）。",
	close: "关闭",
	empty: "该时间范围内暂无用量数据。",
	loading: "正在读取会话用量…",
	error: "用量数据读取失败，请稍后重试。",
	"model.all": "全部模型",
	"range.year": "近一年",
	"range.month": "近一月",
	"range.week": "近一周",
	"range.days3": "近三天",
	rangeAria: "用量时间范围",
	"kpi.total": "总 Token",
	"kpi.input": "输入 Token",
	"kpi.output": "输出 Token",
	"kpi.cache": "缓存命中",
	"kpi.cacheRate": "缓存命中率",
	"kpi.time": "使用时长",
	"kpi.sessions": "会话数",
	"kpi.steps": "执行步数",
	"kpi.write": "写入",
	"kpi.tool": "工具",
	breakdown: "用量趋势",
	topSessions: "会话用量排行",
	topEmpty: "暂无会话用量。"
};
/** English copy. */
const en$5 = {
	nav: "Usage",
	title: "Usage",
	intro: "Token usage, cache hits, and model time across your sessions, filtered by time window or by a specific model. Data comes from each session's usage projections (token-meter / session-stats).",
	close: "Close",
	empty: "No usage data in this range yet.",
	loading: "Reading session usage…",
	error: "Usage data failed to load. Please try again.",
	"model.all": "All models",
	"range.year": "Last year",
	"range.month": "Last month",
	"range.week": "Last week",
	"range.days3": "Last 3 days",
	rangeAria: "Usage time range",
	"kpi.total": "Total tokens",
	"kpi.input": "Input tokens",
	"kpi.output": "Output tokens",
	"kpi.cache": "Cache hits",
	"kpi.cacheRate": "Cache hit rate",
	"kpi.time": "Model time",
	"kpi.sessions": "Sessions",
	"kpi.steps": "Steps",
	"kpi.write": "write",
	"kpi.tool": "tool",
	breakdown: "Usage trend",
	topSessions: "Top sessions",
	topEmpty: "No session usage yet."
};

//#endregion
//#region src/client/appearance/appearance-locales.ts
/** Locale dictionaries for the appearance settings section (液态玻璃 + 配色与字体 + 动效). */
/** Dictionary namespace owned by the appearance surface. */
const APPEARANCE_NS = "ui-custom.appearance";
/** Simplified Chinese copy. */
const zh$4 = {
	nav: "外观",
	title: "外观",
	intro: "液态玻璃、配色、字体与动效，改动即时生效并自动保存。",
	reset: "恢复默认外观",
	resetConfirm: "再次点击确认恢复",
	writeFailed: "有改动未能写入设置，已还原，请重试。",
	paletteTitle: "配色与字体",
	accent: "强调色",
	accentCustom: "自定义颜色",
	fontPreset: "字体搭配",
	fontPresetHint: "同时切换界面字体与代码字体。",
	fontCustom: "自定义",
	fontScale: "字号缩放",
	fontScaleHint: "整体界面缩放，1.00 为原始大小。",
	motionTitle: "动效",
	motionIntro: "控制对话、侧栏、新建对话与设置面板的入场方式。",
	motionToggleTitle: "界面动效",
	motionToggleDesc: "关闭后界面元素直接出现。",
	motionStyleTitle: "动效风格",
	motionStandard: "标准",
	motionSoft: "轻柔",
	motionVivid: "灵动",
	motionStandardDesc: "上浮淡入与侧栏滑入，自然均衡。",
	motionSoftDesc: "只保留轻微淡入，安静克制。",
	motionVividDesc: "上浮放大与层叠出现，明快活泼。",
	"preset.ink-teal.name": "黛青",
	"preset.ink-blue.name": "黛蓝",
	"preset.dusty-rose.name": "藕荷",
	"preset.apricot-gold.name": "杏金",
	"preset.mist-gray.name": "雾灰",
	"preset.ink-violet.name": "墨紫",
	"font.default.name": "默认",
	"font.default.desc": "跟随系统与主题默认字体，不做替换。",
	"font.harmony.name": "鸿蒙",
	"font.harmony.desc": "HarmonyOS Sans 界面 + 鸿蒙等宽代码，清爽克制。",
	"font.misans.name": "米思",
	"font.misans.desc": "MiSans 界面 + JetBrains Mono 代码，现代利落。",
	"font.lxgw.name": "文楷",
	"font.lxgw.desc": "霞鹜文楷界面（楷体装饰风）+ 文楷等宽代码，温润书卷气。",
	"font.source-han.name": "思源",
	"font.source-han.desc": "思源黑体（Noto Sans SC）界面 + Fira Code 代码，稳重清晰。",
	lgTitle: "液态玻璃",
	lgIntro: "把界面换成玻璃材质：可选液态、磨砂或混合，并调节透明度。",
	lgToggleTitle: "启用液态玻璃",
	lgToggleDesc: "关闭后恢复系统原本的界面。",
	lgMaterialTitle: "玻璃材质",
	lgMaterialDesc: "液态通透带边缘折射；磨砂柔和细腻；混合在磨砂上多一层亮边。",
	lgMaterialLiquid: "液态",
	lgMaterialFrosted: "磨砂",
	lgMaterialHybrid: "混合",
	lgTransparencyTitle: "透明度",
	lgTransparencyDesc: "越高，玻璃后的界面内容越明显。",
	lgTransparencySolid: "更实",
	lgTransparencyClear: "更透",
	lgAdvanced: "高级调节",
	lgBlurTitle: "模糊",
	lgBlurDesc: "背景虚化的半径。",
	lgRefractionTitle: "折射",
	lgRefractionDesc: "边缘折射的强度。",
	lgRadiusTitle: "圆角",
	lgRadiusDesc: "弹窗、菜单与输入框的圆角。",
	lgShadowTitle: "投影",
	lgShadowDesc: "玻璃表面的投影强度。",
	lgSurfacesTitle: "应用范围",
	lgSurfacesDesc: "选择使用液态玻璃的界面。",
	lgSurface_dialog: "弹窗",
	lgSurface_menu: "菜单",
	lgSurface_composer: "输入框",
	lgSurface_sidebar: "侧边栏",
	lgSurface_header: "顶栏"
};
/** English copy. */
const en$4 = {
	nav: "Appearance",
	title: "Appearance",
	intro: "Liquid glass, accent color, fonts and motion — changes apply live and save automatically.",
	reset: "Reset appearance",
	resetConfirm: "Click again to confirm",
	writeFailed: "A change could not be saved and was reverted. Please try again.",
	paletteTitle: "Color & typography",
	accent: "Accent color",
	accentCustom: "Custom color",
	fontPreset: "Font pairing",
	fontPresetHint: "Switches the interface and code fonts together.",
	fontCustom: "Custom",
	fontScale: "Font scale",
	fontScaleHint: "Scales the whole interface; 1.00 is the original size.",
	motionTitle: "Motion",
	motionIntro: "Controls how conversations, the sidebar, new chats and the settings panel enter.",
	motionToggleTitle: "Interface motion",
	motionToggleDesc: "Off: interface elements appear immediately.",
	motionStyleTitle: "Motion style",
	motionStandard: "Standard",
	motionSoft: "Soft",
	motionVivid: "Vivid",
	motionStandardDesc: "Fade-up rows and a sliding sidebar — natural and balanced.",
	motionSoftDesc: "Barely-there fades only — quiet and restrained.",
	motionVividDesc: "Rise & scale with a livelier cascade.",
	"preset.ink-teal.name": "Teal",
	"preset.ink-blue.name": "Ink blue",
	"preset.dusty-rose.name": "Dusty rose",
	"preset.apricot-gold.name": "Apricot gold",
	"preset.mist-gray.name": "Mist gray",
	"preset.ink-violet.name": "Ink violet",
	"font.default.name": "Default",
	"font.default.desc": "Follows the system and theme fonts.",
	"font.harmony.name": "HarmonyOS",
	"font.harmony.desc": "HarmonyOS Sans UI + HarmonyOS Mono code.",
	"font.misans.name": "MiSans",
	"font.misans.desc": "MiSans UI + JetBrains Mono code.",
	"font.lxgw.name": "LXGW WenKai",
	"font.lxgw.desc": "LXGW WenKai UI + LXGW WenKai Mono code.",
	"font.source-han.name": "Source Han",
	"font.source-han.desc": "Source Han Sans (Noto Sans SC) UI + Fira Code.",
	lgTitle: "Liquid glass",
	lgIntro: "Turns the interface surfaces into glass — pick liquid, frosted or hybrid and adjust transparency.",
	lgToggleTitle: "Enable liquid glass",
	lgToggleDesc: "Off restores the stock interface.",
	lgMaterialTitle: "Glass material",
	lgMaterialDesc: "Liquid is clear with an edge lens; frosted is soft and milky; hybrid adds a brighter rim.",
	lgMaterialLiquid: "Liquid",
	lgMaterialFrosted: "Frosted",
	lgMaterialHybrid: "Hybrid",
	lgTransparencyTitle: "Transparency",
	lgTransparencyDesc: "Higher values let more of the content behind the glass show through.",
	lgTransparencySolid: "Solid",
	lgTransparencyClear: "Clear",
	lgAdvanced: "Advanced",
	lgBlurTitle: "Blur",
	lgBlurDesc: "How much the backdrop is blurred.",
	lgRefractionTitle: "Refraction",
	lgRefractionDesc: "Strength of the edge lens.",
	lgRadiusTitle: "Corner radius",
	lgRadiusDesc: "Rounding of dialogs, menus and the composer.",
	lgShadowTitle: "Shadow",
	lgShadowDesc: "Shadow strength under glass surfaces.",
	lgSurfacesTitle: "Surfaces",
	lgSurfacesDesc: "Which surfaces use liquid glass.",
	lgSurface_dialog: "Dialogs",
	lgSurface_menu: "Menus",
	lgSurface_composer: "Composer",
	lgSurface_sidebar: "Sidebar",
	lgSurface_header: "Header"
};

//#endregion
//#region src/client/snapshot-store.ts
function createSnapshotStore(init) {
	let state$1 = init;
	const listeners$1 = new Set();
	const publish = (next) => {
		const prev = state$1;
		state$1 = next;
		if (prev !== next) for (const fn of [...listeners$1]) fn(next, prev);
	};
	return {
		getSnapshot: () => state$1,
		subscribe: (listener) => {
			listeners$1.add(listener);
			return () => {
				listeners$1.delete(listener);
			};
		},
		update: (recipe) => publish(produce(state$1, recipe)),
		set: publish
	};
}
function produce(base, recipe) {
	const nodes = new Map();
	const byProxy = new Map();
	const written = new Set();
	let changed = false;
	const draftOf$1 = (node, parent, key) => {
		const existing = nodes.get(node);
		if (existing !== void 0) return existing.proxy;
		const draft = {
			original: node,
			copy: shallowCopy(node),
			proxy: null,
			parent,
			key
		};
		draft.proxy = new Proxy(draft.copy, handler(draft));
		nodes.set(node, draft);
		byProxy.set(draft.proxy, draft);
		return draft.proxy;
	};
	/** Writing a node invalidates every ancestor snapshot on the path to the root. */
	const markChanged = (draft) => {
		let node = draft;
		while (node !== null) {
			written.add(node);
			if (node.parent !== null) node.parent.copy[node.key] = node.proxy;
			node = node.parent;
		}
	};
	const handler = (draft) => ({
		get(target, prop, receiver) {
			const value = Reflect.get(target, prop, receiver);
			if (isDraftable(value)) return draftOf$1(value, draft, prop);
			return value;
		},
		set(target, prop, value, receiver) {
			changed = true;
			markChanged(draft);
			return Reflect.set(target, prop, value, receiver);
		},
		deleteProperty(target, prop) {
			changed = true;
			markChanged(draft);
			return Reflect.deleteProperty(target, prop);
		}
	});
	const finalize = (draft) => {
		if (!written.has(draft)) return draft.original;
		for (const key of Reflect.ownKeys(draft.copy)) {
			const child = draft.copy[key];
			const childDraft = typeof child === "object" && child !== null ? byProxy.get(child) : void 0;
			if (childDraft !== void 0) draft.copy[key] = finalize(childDraft);
		}
		return draft.copy;
	};
	recipe(draftOf$1(base, null, ""));
	return changed ? finalize(nodes.get(base)) : base;
}
const isDraftable = (value) => typeof value === "object" && value !== null && (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const shallowCopy = (node) => Array.isArray(node) ? [...node] : { ...node };

//#endregion
//#region src/client/settings/contract.ts
const SHORTCUT_FIELDS = [
	"newConversation",
	"switchModel",
	"cycleThinking",
	"sendMessage",
	"newline",
	"usagePanel"
];
/** Structural equality for the model-shortcut list. */
const sameModelShortcuts = (a, b) => a.length === b.length && a.every((entry, index) => entry.combo === b[index]?.combo && entry.provider === b[index]?.provider && entry.model === b[index]?.model);
/** Bridges the ui-custom settings scope onto the section's staged form. */
var ShortcutsSettingsController = class {
	/** The projected snapshot store the section renders. */
	store;
	/** The current session's model catalog store. */
	models;
	values;
	draft;
	saving = false;
	error = null;
	alive = true;
	/**
	* @param scope - the bound settings scope for the ui-custom namespace.
	* @param defaults - loader-config shortcuts (fallback per unset field).
	* @param loadModels - loads the current session's model catalog ('' when none).
	*/
	constructor(scope, defaults, loadModels) {
		this.scope = scope;
		this.loadModels = loadModels;
		this.values = {
			...defaults,
			modelShortcuts: [...defaults.modelShortcuts]
		};
		this.draft = {
			...defaults,
			modelShortcuts: [...defaults.modelShortcuts]
		};
		this.models = createSnapshotStore({
			status: "idle",
			options: []
		});
		this.store = createSnapshotStore({
			status: "loading",
			writable: false,
			values: this.values,
			draft: this.draft,
			dirty: false,
			saving: false,
			error: null
		});
		this.sync();
	}
	/** Re-project from the scope snapshot (called on construction and scope changes). */
	sync() {
		const snapshot = this.scope.getSnapshot();
		const section = snapshot.value;
		const values = { ...this.values };
		for (const field of SHORTCUT_FIELDS) {
			const override = section?.[field];
			values[field] = override === void 0 ? this.values[field] : override;
		}
		values.defaultWorkspace = section?.defaultWorkspace ?? this.values.defaultWorkspace;
		values.modelShortcuts = section?.modelShortcuts ?? this.values.modelShortcuts;
		this.values = values;
		if (!this.dirty()) this.draft = {
			...values,
			modelShortcuts: [...values.modelShortcuts]
		};
		this.store.update((state$1) => {
			state$1.status = snapshot.status;
			state$1.writable = snapshot.writable;
			state$1.values = values;
			state$1.draft = this.draft;
			state$1.dirty = this.dirty();
			state$1.saving = this.saving;
			state$1.error = this.error;
		});
	}
	dirty() {
		return SHORTCUT_FIELDS.some((field) => this.draft[field] !== this.values[field]) || this.draft.defaultWorkspace !== this.values.defaultWorkspace || !sameModelShortcuts(this.draft.modelShortcuts, this.values.modelShortcuts);
	}
	publish() {
		this.store.update((state$1) => {
			state$1.values = this.values;
			state$1.draft = this.draft;
			state$1.dirty = this.dirty();
			state$1.saving = this.saving;
			state$1.error = this.error;
		});
	}
	/** Stage one standard field edit. */
	setDraft(field, spec) {
		this.draft = {
			...this.draft,
			[field]: spec.trim()
		};
		this.publish();
	}
	/** Stage the default workspace for the new-conversation shortcut. */
	setDefaultWorkspace(workspaceId) {
		this.draft = {
			...this.draft,
			defaultWorkspace: workspaceId
		};
		this.publish();
	}
	/** Stage a new (unbound) model shortcut row. */
	addModelShortcut() {
		this.draft = {
			...this.draft,
			modelShortcuts: [...this.draft.modelShortcuts, {
				combo: "",
				provider: "",
				model: ""
			}]
		};
		this.publish();
	}
	/** Stage removal of one model shortcut row. */
	removeModelShortcut(index) {
		const next = [...this.draft.modelShortcuts];
		next.splice(index, 1);
		this.draft = {
			...this.draft,
			modelShortcuts: next
		};
		this.publish();
	}
	/** Stage one model shortcut's key combo. */
	setModelShortcutCombo(index, combo) {
		this.draft = {
			...this.draft,
			modelShortcuts: this.draft.modelShortcuts.map((entry, i) => i === index ? {
				...entry,
				combo: combo.trim()
			} : entry)
		};
		this.publish();
	}
	/** Stage one model shortcut's target model. */
	setModelShortcutTarget(index, provider, model) {
		this.draft = {
			...this.draft,
			modelShortcuts: this.draft.modelShortcuts.map((entry, i) => i === index ? {
				...entry,
				provider,
				model
			} : entry)
		};
		this.publish();
	}
	/** Stage the field back to its effective value (clears the edit). */
	resetField(field) {
		this.setDraft(field, this.values[field]);
	}
	/** Write every changed field through the scope ('' → unset). */
	async save() {
		if (!this.dirty() || this.saving) return;
		this.saving = true;
		this.error = null;
		this.publish();
		let failed = false;
		try {
			for (const field of SHORTCUT_FIELDS) {
				const next = this.draft[field];
				if (next === this.values[field]) continue;
				const ok = next === "" ? await this.scope.unset(field) : await this.scope.set(field, next);
				if (ok === false) {
					failed = true;
					break;
				}
			}
			if (!failed) {
				const nextWorkspace = this.draft.defaultWorkspace;
				if (nextWorkspace !== this.values.defaultWorkspace) {
					const ok = nextWorkspace === "" ? await this.scope.unset("defaultWorkspace") : await this.scope.set("defaultWorkspace", nextWorkspace);
					if (ok === false) failed = true;
				}
			}
			if (!failed) {
				const nextModels = this.draft.modelShortcuts;
				if (!sameModelShortcuts(nextModels, this.values.modelShortcuts)) {
					const ok = nextModels.length === 0 ? await this.scope.unset("modelShortcuts") : await this.scope.set("modelShortcuts", nextModels.map((entry) => ({ ...entry })));
					if (ok === false) failed = true;
				}
			}
		} finally {
			this.saving = false;
			if (failed) {
				this.error = "write";
				this.draft = {
					...this.values,
					modelShortcuts: [...this.values.modelShortcuts]
				};
			}
			this.sync();
		}
	}
	/** Load the current session's model catalog into {@link models}. */
	async refreshModels() {
		if (!this.alive) return;
		this.models.update((state$1) => {
			state$1.status = "loading";
		});
		try {
			const options = await this.loadModels();
			if (!this.alive) return;
			this.models.update((state$1) => {
				state$1.status = "ready";
				state$1.options = options;
			});
		} catch {
			if (!this.alive) return;
			this.models.update((state$1) => {
				state$1.status = "error";
				state$1.options = [];
			});
		}
	}
	/** Wire the controller: subscribe the scope and expose the form actions. */
	mount() {
		const dispose = this.scope.subscribe(() => this.sync());
		return {
			dispose: () => {
				this.alive = false;
				dispose();
			},
			actions: {
				setDraft: (field, spec) => this.setDraft(field, spec),
				setDefaultWorkspace: (workspaceId) => this.setDefaultWorkspace(workspaceId),
				addModelShortcut: () => this.addModelShortcut(),
				removeModelShortcut: (index) => this.removeModelShortcut(index),
				setModelShortcutCombo: (index, combo) => this.setModelShortcutCombo(index, combo),
				setModelShortcutTarget: (index, provider, model) => this.setModelShortcutTarget(index, provider, model),
				save: () => {
					this.save();
				},
				resetField: (field) => this.resetField(field)
			}
		};
	}
};

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\settings\ShortcutsSection.module.css.mjs
const css$14 = ".ShortcutsSection_section{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.ShortcutsSection_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.ShortcutsSection_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.ShortcutsSection_rows{display:flex;flex-direction:column;gap:var(--dsu-space-2, 8px)}.ShortcutsSection_row{display:flex;align-items:center;gap:10px}.ShortcutsSection_label{flex:none;width:var(--dsu-label-col, 140px);font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.ShortcutsSection_capture{flex:0 1 220px;min-width:120px;height:var(--dsu-control-h, 32px);padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-markdown-code-block, var(--ds-font-family-code, monospace));font-size:12px;line-height:20px;text-align:left;cursor:pointer}.ShortcutsSection_capture:hover:not(:disabled){border-color:var(--dsw-alias-border-l3)}.ShortcutsSection_captureRecording{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 25%,transparent)}.ShortcutsSection_capture:disabled{cursor:default;opacity:.6}.ShortcutsSection_reset{height:28px;padding:0 10px;border:none;border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:28px;cursor:pointer}.ShortcutsSection_reset:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.ShortcutsSection_reset:disabled{cursor:default;opacity:.5}.ShortcutsSection_footer{display:flex;align-items:center;justify-content:flex-end;gap:12px}.ShortcutsSection_dirty{font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.ShortcutsSection_save{height:30px;padding:0 14px;border:none;border-radius:6px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:13px;line-height:30px;cursor:pointer}.ShortcutsSection_save:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}.ShortcutsSection_save:disabled{cursor:default;opacity:.5}.ShortcutsSection_unavailable{padding:12px 0}.ShortcutsSection_unavailable p{margin:0}.ShortcutsSection_unavailableHint{margin-top:4px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.ShortcutsSection_rowDesc{margin:-6px 0 0 calc(var(--dsu-label-col, 140px) + 10px);font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.ShortcutsSection_modelBlock{display:flex;flex-direction:column;gap:8px;margin-top:6px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent)}.ShortcutsSection_modelTitle{font-size:13px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}.ShortcutsSection_modelDesc,.ShortcutsSection_modelEmpty{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.ShortcutsSection_modelList{display:flex;flex-direction:column;gap:8px}.ShortcutsSection_modelRow{display:flex;align-items:center;gap:8px}.ShortcutsSection_modelRow .ShortcutsSection_capture{flex:0 1 200px}.ShortcutsSection_modelRemove{flex:none;width:28px;height:28px;border:none;border-radius:6px;background:none;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:28px;cursor:pointer}.ShortcutsSection_modelRemove:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.ShortcutsSection_modelRemove:disabled{cursor:default;opacity:.5}.ShortcutsSection_modelAdd{align-self:flex-start;height:28px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:26px;cursor:pointer}.ShortcutsSection_modelAdd:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.ShortcutsSection_modelAdd:disabled{cursor:default;opacity:.5}.ShortcutsSection_skeleton{display:flex;flex-direction:column;gap:10px;padding:12px 0}.ShortcutsSection_skeletonRow{height:32px;border-radius:var(--dsu-radius, 8px);background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:ShortcutsSection_dsuSkeleton 1.4s ease-in-out infinite}@keyframes ShortcutsSection_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.ShortcutsSection_skeletonRow{animation:none}}.ShortcutsSection_writeError{margin:0;padding:8px 10px;border-radius:var(--dsu-control-radius, 6px);border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.ShortcutsSection_srOnly{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}@media(max-width:560px){.ShortcutsSection_row{flex-wrap:wrap}.ShortcutsSection_label{width:100%}.ShortcutsSection_rowDesc{margin-left:0}.ShortcutsSection_capture{flex:1 1 auto;min-width:0}}";
const tagId$14 = "@linrx-223/dsh-LiquidGlass-ui/ShortcutsSection.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$14) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$14;
	tag.textContent = css$14;
	document.head.appendChild(tag);
}
var ShortcutsSection_default = {
	section: "ShortcutsSection_section",
	heading: "ShortcutsSection_heading",
	intro: "ShortcutsSection_intro",
	rows: "ShortcutsSection_rows",
	row: "ShortcutsSection_row",
	label: "ShortcutsSection_label",
	capture: "ShortcutsSection_capture",
	captureRecording: "ShortcutsSection_captureRecording",
	reset: "ShortcutsSection_reset",
	footer: "ShortcutsSection_footer",
	dirty: "ShortcutsSection_dirty",
	save: "ShortcutsSection_save",
	unavailable: "ShortcutsSection_unavailable",
	unavailableHint: "ShortcutsSection_unavailableHint",
	rowDesc: "ShortcutsSection_rowDesc",
	modelBlock: "ShortcutsSection_modelBlock",
	modelTitle: "ShortcutsSection_modelTitle",
	modelDesc: "ShortcutsSection_modelDesc",
	modelEmpty: "ShortcutsSection_modelEmpty",
	modelList: "ShortcutsSection_modelList",
	modelRow: "ShortcutsSection_modelRow",
	modelRemove: "ShortcutsSection_modelRemove",
	modelAdd: "ShortcutsSection_modelAdd",
	skeleton: "ShortcutsSection_skeleton",
	skeletonRow: "ShortcutsSection_skeletonRow",
	dsuSkeleton: "ShortcutsSection_dsuSkeleton",
	writeError: "ShortcutsSection_writeError",
	srOnly: "ShortcutsSection_srOnly"
};

//#endregion
//#region src/client/settings/KeyCapture.tsx
/** Modifier keys never form a combo on their own (the real key comes next). */
const MODIFIER_KEYS = new Set([
	"Shift",
	"Control",
	"Alt",
	"Meta",
	"CapsLock"
]);
/**
* Render the recorder button.
* @param props - recorder props.
* @returns the button element.
*/
function KeyCapture({ value, onChange, t, disabled, id }) {
	const [recording, setRecording] = (0, react.useState)(false);
	const onChangeRef = (0, react.useRef)(onChange);
	onChangeRef.current = onChange;
	(0, react.useEffect)(() => {
		if (!recording) return;
		const onKeyDown = (event) => {
			if (event.key === "Tab") return;
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				setRecording(false);
				return;
			}
			if (MODIFIER_KEYS.has(event.key)) return;
			event.preventDefault();
			event.stopPropagation();
			const spec = specFromEvent(event);
			if (spec !== null) {
				onChangeRef.current(spec);
				setRecording(false);
			}
		};
		window.addEventListener("keydown", onKeyDown, true);
		return () => window.removeEventListener("keydown", onKeyDown, true);
	}, [recording]);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
		type: "button",
		id,
		className: recording ? `${ShortcutsSection_default.capture} ${ShortcutsSection_default.captureRecording}` : ShortcutsSection_default.capture,
		disabled,
		"aria-label": t("record"),
		"aria-pressed": recording,
		onClick: () => setRecording(true),
		children: recording ? t("comboHint") : value === "" ? t("comboHint") : value
	}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		className: ShortcutsSection_default.srOnly,
		role: "status",
		children: recording ? t("recording") : ""
	})] });
}

//#endregion
//#region src/client/controls/glass/motion.ts
/**
* 把弹簧参数转成 Web Animations / CSS 可用的 `linear()` 缓动。
* @param spec - ω（越大越快）与 ζ（<1 回弹，1 临界阻尼）。
* @param ms - 可选的总时长；给出时按该时长采样（参考站为快速节奏写死的 250/200ms），
*             否则按千分之一余量自动收敛。
* @returns 总时长（ms）与 linear() 缓动字符串。
*/
function springEasing({ omega, zeta }, ms) {
	const safeOmega = Math.max(.01, omega);
	const safeZeta = Math.min(1, Math.max(.05, zeta));
	const damped = safeOmega * Math.sqrt(Math.max(1e-6, 1 - safeZeta * safeZeta));
	const left = (t) => Math.exp(-safeZeta * safeOmega * t) * (Math.cos(damped * t) + safeZeta * safeOmega / damped * Math.sin(damped * t));
	const seconds = ms !== void 0 ? ms / 1e3 : Math.log(1e3 * Math.hypot(1, safeZeta * safeOmega / damped)) / (safeZeta * safeOmega);
	const steps = 48;
	const points = Array.from({ length: steps + 1 }, (_, index) => (index === steps ? 1 : 1 - left(seconds * index / steps)).toFixed(4));
	return {
		ms: Math.round(seconds * 1e3),
		easing: `linear(${points.join(", ")})`
	};
}
/** 参考站 engine.ts 的 SPRINGS（只保留我们 CSS 控件用得到的几项）。 */
const SPRINGS = {
	press: {
		omega: 16,
		zeta: .6
	},
	hoverX: {
		omega: 17,
		zeta: .42
	},
	hoverY: {
		omega: 12,
		zeta: .34
	},
	dropletOut: {
		omega: 5,
		zeta: .72
	},
	dropletIn: {
		omega: 13,
		zeta: .7
	},
	slide: {
		omega: 14,
		zeta: .75
	}
};
/**
* 参考站 search-motion.ts 的 SEARCH_QUICK：Emil Kowalski 的列表预算，
* 临界阻尼下 250ms 内到位、200ms 内收起。
* `stiffness` → ω = √stiffness；ζ = 1。
*/
const QUICK = {
	open: {
		omega: Math.sqrt(545),
		zeta: 1
	},
	close: {
		omega: Math.sqrt(841),
		zeta: 1
	}
};
/** 参考站 toast-motion.ts 的 ARRIVE（质量 1、刚度 256、阻尼 19.2 → ω16 ζ0.6）。 */
const TOAST_SPRING = {
	omega: 16,
	zeta: .6
};
/** 预生成的弹簧缓动（模块加载时算一次）。 */
const MOTION = {
	popupOpen: springEasing(QUICK.open, 250),
	popupClose: springEasing(QUICK.close, 200),
	slide: springEasing(SPRINGS.slide, 420),
	press: springEasing(SPRINGS.press, 260),
	toastIn: springEasing(TOAST_SPRING, 600),
	swap: "cubic-bezier(.2,.8,.2,1)",
	ease: "cubic-bezier(.2,.8,.2,1)",
	morphMs: 450,
	morphEase: "cubic-bezier(.645,.045,.355,1)",
	highlightFadeMs: 140,
	rowFadeMs: 160,
	rowStaggerMs: 20,
	shakeMs: 200,
	shakeSteps: [
		0,
		-2,
		2,
		-2,
		2,
		0
	],
	shakeEase: "cubic-bezier(.42,0,1,1)",
	dropletInMs: 300,
	dropletOutMs: 150,
	dropletDelayMs: 150,
	dropletScale: .4,
	dropletBlur: 6,
	searchArriveMs: 149,
	searchArriveScale: 1.1,
	searchArriveBlur: 4,
	searchArriveEase: "cubic-bezier(.2,.9,.3,1.12)",
	toastOutMs: 150,
	toastOutScale: 1.03,
	pressScale: .97
};

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\controls\glass\GlassControls.module.css.mjs
const css$13 = ".GlassControls_switchWrap{display:inline-flex;align-items:center;gap:10px}.GlassControls_switchButton{position:relative;flex:none;padding:0;border:0;background:none;border-radius:999px;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}.GlassControls_switchButton:disabled{cursor:default;opacity:.4}.GlassControls_switchButton:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_switchCanvas,.GlassControls_checkboxCanvas,.GlassControls_sliderCanvas{position:absolute;max-width:none;pointer-events:none}.GlassControls_switchFallback{position:absolute;inset:0;border-radius:inherit;background:#34353b;overflow:hidden}.GlassControls_switchFallbackOn{background:var(--dsu-accent, #3291ff)}.GlassControls_switchFallbackKnob{position:absolute;top:7.5%;left:3.3%;width:59%;height:85%;border-radius:999px;background:#fff;box-shadow:0 1px 3px #0000004d;transition:left .18s cubic-bezier(.3,1.2,.5,1)}.GlassControls_switchFallbackOn .GlassControls_switchFallbackKnob{left:auto;right:3.3%}.GlassControls_switchText{display:flex;flex-direction:column;gap:1px;min-width:0;cursor:pointer;user-select:none}.GlassControls_switchLabel{font-size:var(--dsu-font-md, 13px);font-weight:500;line-height:18px;color:var(--dsw-alias-label-primary)}.GlassControls_switchDesc{font-size:var(--dsu-font-xs, 11px);line-height:15px;color:var(--dsw-alias-label-tertiary)}.GlassControls_checkboxWrap{display:inline-flex;align-items:flex-start;gap:10px}.GlassControls_checkboxButton{position:relative;flex:none;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}.GlassControls_checkboxButton:disabled{cursor:default;opacity:.4}.GlassControls_checkboxButton:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_checkboxFallback{position:absolute;inset:0;display:grid;place-items:center;border-radius:inherit;background:#4b4d55;color:#fff;font-size:12px;font-weight:700}.GlassControls_checkboxFallbackOn{background:var(--dsu-accent, #3291ff)}.GlassControls_checkboxText{display:flex;flex-direction:column;justify-content:center;gap:1px;min-height:22px;cursor:pointer;user-select:none}.GlassControls_slider{display:flex;flex-direction:column;gap:6px;width:100%}.GlassControls_sliderHead{display:flex;align-items:center;justify-content:space-between;padding:0 2px;font-size:var(--dsu-font-sm, 12px);font-weight:500;color:var(--dsw-alias-label-primary)}.GlassControls_sliderValue{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}.GlassControls_sliderTrack{position:relative;width:100%;border-radius:999px;cursor:grab;touch-action:pan-y;user-select:none;-webkit-tap-highlight-color:transparent}.GlassControls_sliderTrack:active{cursor:grabbing}.GlassControls_sliderTrack:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:4px}.GlassControls_sliderFallback{position:absolute;inset-inline:0;top:50%;height:12px;border-radius:999px;background:#34353b;translate:0 -50%;overflow:hidden}.GlassControls_sliderFallbackFill{position:absolute;inset-block:0;left:0;border-radius:999px;background:var(--dsu-accent, #3291ff)}.GlassControls_sliderFallbackKnob{position:absolute;top:50%;width:36px;height:20px;border-radius:999px;background:#fff;box-shadow:0 1px 4px #0000004d;translate:-50% -50%}.GlassControls_glassButton{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:34px;padding:0 16px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-850) 78%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 26%,transparent),0 4px 12px #00000038;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);font-weight:600;line-height:1;white-space:nowrap;cursor:pointer;transition:transform .15s cubic-bezier(.2,.8,.2,1),border-color .2s cubic-bezier(.22,1,.36,1),background-color .2s cubic-bezier(.22,1,.36,1),box-shadow .2s cubic-bezier(.22,1,.36,1)}.GlassControls_glassButton:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 34%,transparent)}.GlassControls_glassButton:active:not(:disabled){transform:scale(.97)}.GlassControls_glassButton:disabled{cursor:default;opacity:.4}.GlassControls_glassButton:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_primary{border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 55%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .22),transparent 62%),color-mix(in srgb,var(--dsu-accent, #3291ff) 82%,#000);color:#fff}.GlassControls_quiet{background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent)}.GlassControls_ghost{border-color:transparent;background:transparent;box-shadow:none;color:var(--dsw-alias-label-secondary)}.GlassControls_ghost:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 8%,transparent)}.GlassControls_danger{color:#ff6b6b}.GlassControls_small{height:28px;padding:0 12px;font-size:var(--dsu-font-sm, 12px)}.GlassControls_iconOnly{width:32px;padding:0}.GlassControls_iconOnly.GlassControls_small{width:28px}.GlassControls_segment{position:relative;display:inline-flex;align-items:center;gap:4px;padding:4px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);background:color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 42%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 10%,transparent)}.GlassControls_segmentGlider{position:absolute;top:4px;bottom:4px;border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 30%,transparent),0 2px 8px #0000003d;will-change:left,width}.GlassControls_segment[data-moving=\"1\"] .GlassControls_segmentItem{transition:none}.GlassControls_segment[data-moving=\"1\"] .GlassControls_segmentItemOn{color:var(--dsw-alias-label-secondary)}.GlassControls_segmentItem{position:relative;z-index:1;height:26px;padding:0 13px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:var(--dsu-font-sm, 12px);font-weight:600;white-space:nowrap;cursor:pointer;transition:color .2s ease}.GlassControls_segmentItem:hover{color:var(--dsw-alias-label-secondary)}.GlassControls_segmentItemOn{color:var(--dsw-alias-label-primary)}.GlassControls_segmentItem:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:1px}.GlassControls_glassField{box-sizing:border-box;display:inline-flex;flex:1 1 auto;align-items:center;gap:8px;width:100%;min-width:0;height:var(--dsu-control-h, 32px);padding:0 12px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 15%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 9%,transparent),transparent 60%),color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 34%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 14%,transparent);transition:border-color .16s ease,box-shadow .16s ease}.GlassControls_glassFieldMd{height:40px;padding:0 16px}.GlassControls_glassField:focus-within{border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 62%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsu-accent, #3291ff) 16%,transparent),inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 18%,transparent)}.GlassControls_glassFieldDisabled{opacity:.5;cursor:not-allowed}.GlassControls_glassFieldInput{flex:1 1 auto;min-width:0;height:100%;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);font-weight:500;outline:none}.GlassControls_glassFieldInput::placeholder{color:var(--dsw-alias-label-tertiary);font-weight:400}.GlassControls_glassField:focus-within .GlassControls_glassFieldInput:focus-visible{outline:none;box-shadow:none}.GlassControls_glassFieldInput:disabled{cursor:not-allowed}.GlassControls_glassFieldClear{flex:none;display:grid;place-items:center;width:20px;height:20px;margin-right:-4px;padding:0;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 18%,transparent);border-radius:50%;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent);color:var(--dsw-alias-label-secondary);opacity:0;transform:scale(.4);filter:blur(6px);pointer-events:none;cursor:pointer;transition:opacity .15s cubic-bezier(.2,.8,.2,1),transform .15s cubic-bezier(.2,.8,.2,1),filter .15s cubic-bezier(.2,.8,.2,1)}.GlassControls_glassFieldClearOn{opacity:.72;transform:none;filter:none;pointer-events:auto;transition-duration:.3s;transition-delay:.15s}.GlassControls_glassFieldClear:hover{opacity:1}.GlassControls_glassFieldClear svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2.25;stroke-linecap:round}@keyframes GlassControls_glassFieldShake{0%,to{translate:0}20%{translate:-2px}40%{translate:2px}60%{translate:-2px}80%{translate:2px}}.GlassControls_glassField:has(input[aria-invalid=true]){animation:GlassControls_glassFieldShake .2s cubic-bezier(.42,0,1,1)}.GlassControls_selectTrigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;max-width:320px;height:var(--dsu-control-h, 32px);padding:0 12px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 15%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 9%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 38%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);font-weight:500;text-align:left;cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease}.GlassControls_selectTrigger:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 28%,transparent)}.GlassControls_selectTrigger:disabled{opacity:.5;cursor:default}.GlassControls_selectTrigger:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_selectOpen,.GlassControls_selectOpen:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 62%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsu-accent, #3291ff) 16%,transparent),inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 20%,transparent)}.GlassControls_selectTriggerWide{width:100%;max-width:none}.GlassControls_selectField{display:flex;flex-direction:column;gap:6px;min-width:0;width:100%;max-width:320px}.GlassControls_selectFieldLabel{font-size:13px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-primary)}.GlassControls_selectSmall{height:28px;padding:0 10px;font-size:var(--dsu-font-sm, 12px)}.GlassControls_selectText{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.GlassControls_selectPlaceholder{color:var(--dsw-alias-label-tertiary)}.GlassControls_selectChevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .2s cubic-bezier(.2,.8,.2,1),color .2s ease}.GlassControls_selectOpen .GlassControls_selectChevron{color:var(--dsu-accent, var(--dsw-alias-brand-primary));transform:rotate(180deg)}.GlassControls_selectPanel{position:fixed;z-index:1200;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;padding:5px;overflow-y:auto;overscroll-behavior:contain;border-radius:14px;background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .8),rgb(255 255 255 / .1)),transparent 55%),light-dark(rgb(255 255 255 / .96),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 94%,transparent));backdrop-filter:blur(14px) saturate(150%);-webkit-backdrop-filter:blur(14px) saturate(150%);box-shadow:inset 0 0 0 1px light-dark(rgb(15 23 42 / .1),rgb(255 255 255 / .16)),inset 0 1px 0 light-dark(rgb(255 255 255 / .9),rgb(255 255 255 / .22)),0 18px 44px light-dark(rgb(15 23 42 / .18),color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 46%,transparent));outline:none;transform-origin:top center}.GlassControls_selectPanel[data-closing=\"1\"]{pointer-events:none}.GlassControls_selectPanelRowIn{animation:GlassControls_selectRowIn .16s cubic-bezier(.2,.8,.2,1) both}@keyframes GlassControls_selectRowIn{0%{opacity:0;translate:0 6px}}.GlassControls_selectPanel:focus-visible{outline:none}.GlassControls_selectPanelRow{display:flex;flex:none;align-items:center;gap:8px;width:100%;min-height:32px;padding:0 10px;border:0;border-radius:9px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);line-height:20px;text-align:left;cursor:pointer;transition:background .14s ease-out,color .14s ease-out}.GlassControls_selectPanelRow:hover:not(:disabled),.GlassControls_selectPanelRow[data-active=\"1\"]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .7),rgb(255 255 255 / .09)),transparent 70%),color-mix(in srgb,var(--dsu-accent, #3291ff) 16%,transparent)}.GlassControls_selectPanelRow:disabled{opacity:.45;cursor:default}.GlassControls_selectPanelRowSelected{color:color-mix(in srgb,var(--dsu-accent, #3291ff) 42%,var(--dsw-alias-label-primary))}.GlassControls_selectPanelIcon{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary)}.GlassControls_selectPanelLabel{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.GlassControls_selectPanelCheck{flex:none;width:14px;height:14px;color:var(--dsu-accent, #3291ff)}.GlassControls_selectPanelBox{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:5px;background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 6%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 26%,transparent);color:#fff}.GlassControls_selectPanelBox svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:0}.GlassControls_selectPanelBoxOn{background:linear-gradient(180deg,rgb(255 255 255 / .26),transparent 62%),var(--dsu-accent, #3291ff);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsu-accent, #3291ff) 70%,transparent)}.GlassControls_selectPanelBoxOn svg{opacity:1}.GlassControls_glassSearch{gap:7px;padding-left:10px;animation:GlassControls_glassSearchIn .149s cubic-bezier(.2,.9,.3,1.12) both}@keyframes GlassControls_glassSearchIn{0%{opacity:0;scale:1.1;filter:blur(4px)}}.GlassControls_searchIcon{flex:none;width:14px;height:14px;color:var(--dsw-alias-label-tertiary)}.GlassControls_searchKbd{flex:none;padding:0 5px;border-radius:5px;background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 8%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 14%,transparent);color:var(--dsw-alias-label-tertiary);font-family:inherit;font-size:10px;line-height:16px}.GlassControls_glassFieldInput::-webkit-search-cancel-button,.GlassControls_glassFieldInput::-webkit-search-decoration{appearance:none;display:none}.GlassControls_glassCard{position:relative;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);border-radius:18px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent),transparent 55%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 34%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent),0 10px 28px #00000042}.GlassControls_glassBadge{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 8px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 18%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 8%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 26%,transparent);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:600;letter-spacing:.02em;white-space:nowrap}.GlassControls_badgeAccent{border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 46%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .2),transparent 70%),color-mix(in srgb,var(--dsu-accent, #3291ff) 26%,transparent);color:color-mix(in srgb,var(--dsu-accent, #3291ff) 70%,white)}.GlassControls_toaster{position:fixed;right:18px;bottom:18px;z-index:2147483000;display:flex;flex-direction:column;gap:8px;pointer-events:none}.GlassControls_toast{min-width:180px;max-width:320px;padding:10px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 10%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 82%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 20%,transparent),0 14px 34px #00000057;color:var(--dsw-alias-label-primary);font-size:var(--dsu-font-sm, 12px);font-weight:500;line-height:1.5;pointer-events:auto}.GlassControls_toastError{border-color:color-mix(in srgb,#ff6b6b 46%,transparent)}@media(prefers-reduced-motion:reduce){.GlassControls_glassButton,.GlassControls_switchFallbackKnob,.GlassControls_glassFieldClear{transition:none}.GlassControls_glassSearch{animation:GlassControls_glassSearchFade .15s ease-out}.GlassControls_selectPanelRowIn{animation:none}}@keyframes GlassControls_glassSearchFade{0%{opacity:0}}.GlassControls_srOnly{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}[data-glass-letter]{display:inline-block;white-space:pre;animation:GlassControls_dsuGlassLetter .4s cubic-bezier(.23,1,.32,1) both;animation-delay:calc(var(--glass-c, 0) * 10ms)}@keyframes GlassControls_dsuGlassLetter{0%{opacity:0;filter:blur(10px) brightness(0)}}@keyframes GlassControls_dsuGlassLetterFade{0%{opacity:0}}@media(prefers-reduced-motion:reduce){[data-glass-letter]{animation-name:GlassControls_dsuGlassLetterFade}}";
const tagId$13 = "@linrx-223/dsh-LiquidGlass-ui/GlassControls.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$13) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$13;
	tag.textContent = css$13;
	document.head.appendChild(tag);
}
var GlassControls_default = {
	switchWrap: "GlassControls_switchWrap",
	switchButton: "GlassControls_switchButton",
	switchCanvas: "GlassControls_switchCanvas",
	checkboxCanvas: "GlassControls_checkboxCanvas",
	sliderCanvas: "GlassControls_sliderCanvas",
	switchFallback: "GlassControls_switchFallback",
	switchFallbackOn: "GlassControls_switchFallbackOn",
	switchFallbackKnob: "GlassControls_switchFallbackKnob",
	switchText: "GlassControls_switchText",
	switchLabel: "GlassControls_switchLabel",
	switchDesc: "GlassControls_switchDesc",
	checkboxWrap: "GlassControls_checkboxWrap",
	checkboxButton: "GlassControls_checkboxButton",
	checkboxFallback: "GlassControls_checkboxFallback",
	checkboxFallbackOn: "GlassControls_checkboxFallbackOn",
	checkboxText: "GlassControls_checkboxText",
	slider: "GlassControls_slider",
	sliderHead: "GlassControls_sliderHead",
	sliderValue: "GlassControls_sliderValue",
	sliderTrack: "GlassControls_sliderTrack",
	sliderFallback: "GlassControls_sliderFallback",
	sliderFallbackFill: "GlassControls_sliderFallbackFill",
	sliderFallbackKnob: "GlassControls_sliderFallbackKnob",
	glassButton: "GlassControls_glassButton",
	primary: "GlassControls_primary",
	quiet: "GlassControls_quiet",
	ghost: "GlassControls_ghost",
	danger: "GlassControls_danger",
	small: "GlassControls_small",
	iconOnly: "GlassControls_iconOnly",
	segment: "GlassControls_segment",
	segmentGlider: "GlassControls_segmentGlider",
	segmentItem: "GlassControls_segmentItem",
	segmentItemOn: "GlassControls_segmentItemOn",
	glassField: "GlassControls_glassField",
	glassFieldMd: "GlassControls_glassFieldMd",
	glassFieldDisabled: "GlassControls_glassFieldDisabled",
	glassFieldInput: "GlassControls_glassFieldInput",
	glassFieldClear: "GlassControls_glassFieldClear",
	glassFieldClearOn: "GlassControls_glassFieldClearOn",
	glassFieldShake: "GlassControls_glassFieldShake",
	selectTrigger: "GlassControls_selectTrigger",
	selectOpen: "GlassControls_selectOpen",
	selectTriggerWide: "GlassControls_selectTriggerWide",
	selectField: "GlassControls_selectField",
	selectFieldLabel: "GlassControls_selectFieldLabel",
	selectSmall: "GlassControls_selectSmall",
	selectText: "GlassControls_selectText",
	selectPlaceholder: "GlassControls_selectPlaceholder",
	selectChevron: "GlassControls_selectChevron",
	selectPanel: "GlassControls_selectPanel",
	selectPanelRowIn: "GlassControls_selectPanelRowIn",
	selectRowIn: "GlassControls_selectRowIn",
	selectPanelRow: "GlassControls_selectPanelRow",
	selectPanelRowSelected: "GlassControls_selectPanelRowSelected",
	selectPanelIcon: "GlassControls_selectPanelIcon",
	selectPanelLabel: "GlassControls_selectPanelLabel",
	selectPanelCheck: "GlassControls_selectPanelCheck",
	selectPanelBox: "GlassControls_selectPanelBox",
	selectPanelBoxOn: "GlassControls_selectPanelBoxOn",
	glassSearch: "GlassControls_glassSearch",
	glassSearchIn: "GlassControls_glassSearchIn",
	searchIcon: "GlassControls_searchIcon",
	searchKbd: "GlassControls_searchKbd",
	glassCard: "GlassControls_glassCard",
	glassBadge: "GlassControls_glassBadge",
	badgeAccent: "GlassControls_badgeAccent",
	toaster: "GlassControls_toaster",
	toast: "GlassControls_toast",
	toastError: "GlassControls_toastError",
	glassSearchFade: "GlassControls_glassSearchFade",
	srOnly: "GlassControls_srOnly",
	dsuGlassLetter: "GlassControls_dsuGlassLetter",
	dsuGlassLetterFade: "GlassControls_dsuGlassLetterFade"
};

//#endregion
//#region src/client/controls/glass/GlassPrimitives.tsx
/**
* Render one tinted-glass button.
* @param props - variant, size, icon-only flag and native button props.
* @returns the button.
*/
function GlassButton({ variant = "default", size = "md", iconOnly = false, className, type = "button",...rest }) {
	const classes = [
		GlassControls_default.glassButton,
		variant !== "default" ? GlassControls_default[variant] : "",
		size === "sm" ? GlassControls_default.small : "",
		iconOnly ? GlassControls_default.iconOnly : "",
		className ?? ""
	].filter(Boolean).join(" ");
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
		type,
		className: classes,
		...rest
	});
}
/**
* Render a segmented control with a sliding glass highlight.
* @param props - options, current value and callback.
* @returns the segmented control.
*/
function GlassSegmented({ options, value, onChange, label, className, idOf, panelId }) {
	const wrapRef = (0, react.useRef)(null);
	const gliderRef = (0, react.useRef)(null);
	const [glider, setGlider] = (0, react.useState)(null);
	const [moving, setMoving] = (0, react.useState)(false);
	const previousValue = (0, react.useRef)(value);
	const previousGlide = (0, react.useRef)(null);
	const moveTimer = (0, react.useRef)(0);
	(0, react.useLayoutEffect)(() => {
		const wrap = wrapRef.current;
		if (wrap === null) return void 0;
		const measure = () => {
			const active = wrap.querySelector("[data-on=\"1\"]");
			if (active === null) {
				setGlider(null);
				previousGlide.current = null;
				return;
			}
			const next = {
				left: active.offsetLeft,
				width: active.offsetWidth
			};
			const before = previousGlide.current;
			const valueChanged = previousValue.current !== value;
			previousValue.current = value;
			setGlider(next);
			previousGlide.current = next;
			if (!valueChanged || before === null) return;
			const node = gliderRef.current;
			if (node === null || typeof node.animate !== "function") return;
			node.animate([{
				left: `${before.left}px`,
				width: `${before.width}px`
			}, {
				left: `${next.left}px`,
				width: `${next.width}px`
			}], {
				duration: MOTION.slide.ms,
				easing: MOTION.slide.easing
			});
			setMoving(true);
			window.clearTimeout(moveTimer.current);
			moveTimer.current = window.setTimeout(() => {
				setMoving(false);
			}, MOTION.slide.ms);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return void 0;
		const observer = new ResizeObserver(measure);
		observer.observe(wrap);
		return () => {
			observer.disconnect();
			window.clearTimeout(moveTimer.current);
		};
	}, [value, options.length]);
	const onKeyDown = (event) => {
		const index = options.findIndex((option$1) => option$1.value === value);
		if (index < 0) return;
		let next = null;
		if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % options.length;
		else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
		else if (event.key === "Home") next = 0;
		else if (event.key === "End") next = options.length - 1;
		if (next === null) return;
		const option = options[next];
		if (option.disabled === true) return;
		event.preventDefault();
		onChange(option.value);
		wrapRef.current?.querySelector(`[data-value="${CSS.escape(option.value)}"]`)?.focus();
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		ref: wrapRef,
		className: [GlassControls_default.segment, className].filter(Boolean).join(" "),
		role: "tablist",
		"aria-label": label,
		"data-moving": moving ? "1" : void 0,
		onKeyDown,
		children: [glider !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			ref: gliderRef,
			className: GlassControls_default.segmentGlider,
			style: {
				left: glider.left,
				width: glider.width
			},
			"aria-hidden": "true"
		}) : null, options.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
			id: idOf?.(option.value),
			type: "button",
			role: "tab",
			"aria-selected": option.value === value,
			"aria-controls": panelId,
			tabIndex: option.value === value ? 0 : -1,
			"data-on": option.value === value ? "1" : "0",
			"data-value": option.value,
			disabled: option.disabled,
			className: option.value === value ? `${GlassControls_default.segmentItem} ${GlassControls_default.segmentItemOn}` : GlassControls_default.segmentItem,
			onClick: () => {
				if (option.value !== value) onChange(option.value);
			},
			children: option.label
		}, option.value))]
	});
}
/**
* A reference-glass text field (GlassInput sm/md): a pill body with an inset
* top highlight, a focus ring on the whole field and the site's clear
* droplet. DSH uses the site's 32px `sm` tier so settings rows keep their
* height.
*/
const GlassInput = (0, react.forwardRef)(function GlassInput$1({ className, clearable = false, clearLabel = "清空", size = "sm", leading, value, onChange, disabled,...rest }, ref) {
	const filled = value !== void 0 && value !== null && String(value) !== "";
	const clear = () => {
		onChange?.({ target: { value: "" } });
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
		className: [
			GlassControls_default.glassField,
			size === "md" ? GlassControls_default.glassFieldMd : "",
			disabled === true ? GlassControls_default.glassFieldDisabled : "",
			className ?? ""
		].filter(Boolean).join(" "),
		children: [
			leading !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				children: leading
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
				ref,
				className: GlassControls_default.glassFieldInput,
				value,
				onChange,
				disabled,
				...rest
			}),
			clearable ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: filled ? `${GlassControls_default.glassFieldClear} ${GlassControls_default.glassFieldClearOn}` : GlassControls_default.glassFieldClear,
				"aria-label": clearLabel,
				"aria-hidden": !filled || void 0,
				tabIndex: filled ? 0 : -1,
				disabled,
				onClick: clear,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
					viewBox: "0 0 24 24",
					"aria-hidden": "true",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M7 7l10 10M17 7 7 17" })
				})
			}) : null
		]
	});
});
/**
* The reference glass search field (GlassSearch at DSH scale): a magnifier, a
* transparent native search input, the site's clear droplet and an optional
* keycap hint. Shares the pill body/focus ring with {@link GlassInput}.
*/
const GlassSearch = (0, react.forwardRef)(function GlassSearch$1({ className, clearLabel = "清空", size = "sm", onClear, shortcut, value, onChange, disabled,...rest }, ref) {
	const filled = value !== void 0 && value !== null && String(value) !== "";
	const clear = () => {
		onChange?.({ target: { value: "" } });
		onClear?.();
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
		className: [
			GlassControls_default.glassField,
			GlassControls_default.glassSearch,
			size === "md" ? GlassControls_default.glassFieldMd : "",
			disabled === true ? GlassControls_default.glassFieldDisabled : "",
			className ?? ""
		].filter(Boolean).join(" "),
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				className: GlassControls_default.searchIcon,
				viewBox: "0 0 16 16",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
					cx: "7",
					cy: "7",
					r: "4.4",
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.6"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M10.4 10.4 13.4 13.4",
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.6",
					strokeLinecap: "round"
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
				ref,
				type: "search",
				className: GlassControls_default.glassFieldInput,
				value,
				onChange,
				disabled,
				...rest
			}),
			shortcut !== void 0 && !filled ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("kbd", {
				className: GlassControls_default.searchKbd,
				children: shortcut
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: filled ? `${GlassControls_default.glassFieldClear} ${GlassControls_default.glassFieldClearOn}` : GlassControls_default.glassFieldClear,
				"aria-label": clearLabel,
				"aria-hidden": !filled || void 0,
				tabIndex: filled ? 0 : -1,
				disabled,
				onClick: clear,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
					viewBox: "0 0 24 24",
					"aria-hidden": "true",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M7 7l10 10M17 7 7 17" })
				})
			})
		]
	});
});
/**
* The reference glass select trigger (GlassSelect, adapted to DSH's 32px
* control height): a glass pill, a muted chevron that turns on open, and the
* accent focus ring. The popup stays the host's glass Menu.
*/
const GlassSelectTrigger = (0, react.forwardRef)(function GlassSelectTrigger$1({ text, open = false, size = "md", placeholder = false, className,...rest }, ref) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
		ref,
		type: "button",
		"aria-haspopup": "menu",
		"aria-expanded": open,
		className: [
			GlassControls_default.selectTrigger,
			size === "sm" ? GlassControls_default.selectSmall : "",
			open ? GlassControls_default.selectOpen : "",
			className ?? ""
		].filter(Boolean).join(" "),
		...rest,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: [GlassControls_default.selectText, placeholder ? GlassControls_default.selectPlaceholder : ""].filter(Boolean).join(" "),
			children: text === "" ? "\xA0" : text
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
			className: GlassControls_default.selectChevron,
			width: "14",
			height: "14",
			viewBox: "0 0 16 16",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
				d: "M4 6.5 8 10.5 12 6.5",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.6",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			})
		})]
	});
});
/** Trigger text for the current selection. */
function selectText(options, value, values, multiple, placeholder) {
	if (!multiple) return options.find((option) => option.id === value)?.label ?? placeholder;
	const labels$1 = options.filter((option) => values?.includes(option.id) === true).map((option) => option.label);
	return labels$1.length === 0 ? placeholder : labels$1.join(" · ");
}
/**
* The reference GlassSelect: a glass trigger pill that expands its own glass
* option list (the site's GlassSelect popup) instead of the host Menu. The
* popup is portaled, placed under the trigger (flips above when short on
* space), closes on outside press / scroll / resize / Escape, and supports
* arrow keys, Home/End, Enter and multi-select checkboxes.
*/
function GlassSelect({ label, value, values, multiple = false, options, onChange, onToggle, placeholder = "", disabled = false, name, required = false, tempo = "default", showLabel = false, id, align = "start", size = "md", className }) {
	const autoId = (0, react.useId)();
	const triggerId = id ?? (showLabel ? autoId : void 0);
	const durationScale = tempo === "quick" ? .6 : 1;
	const rowStagger = tempo === "quick" ? 10 : MOTION.rowStaggerMs;
	const [open, setOpen] = (0, react.useState)(false);
	const [mounted, setMounted] = (0, react.useState)(false);
	const [active, setActive$1] = (0, react.useState)(-1);
	const [placement, setPlacement] = (0, react.useState)(null);
	const triggerRef = (0, react.useRef)(null);
	const panelRef = (0, react.useRef)(null);
	const panelId = (0, react.useId)();
	const text = selectText(options, value, values, multiple, placeholder);
	const hasSelection = multiple ? options.some((option) => values?.includes(option.id) === true) : options.some((option) => option.id === value);
	const selectedIndex$1 = options.findIndex((option) => multiple ? values?.includes(option.id) === true : option.id === value);
	const firstEnabled = options.findIndex((option) => option.disabled !== true);
	const lastEnabled = (() => {
		for (let i = options.length - 1; i >= 0; i -= 1) if (options[i]?.disabled !== true) return i;
		return -1;
	})();
	const place = (0, react.useCallback)(() => {
		const trigger$1 = triggerRef.current;
		if (trigger$1 === null) return;
		const rect = trigger$1.getBoundingClientRect();
		const width = Math.max(rect.width, 180);
		const gap = 6;
		const spaceBelow = window.innerHeight - rect.bottom - gap;
		const spaceAbove = rect.top - gap;
		const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
		const left = Math.max(8, Math.min(align === "end" ? rect.right - width : rect.left, window.innerWidth - width - 8));
		const maxHeight = Math.max(140, Math.min(320, openUp ? spaceAbove : spaceBelow));
		setPlacement(openUp ? {
			left,
			width,
			maxHeight,
			bottom: window.innerHeight - rect.top + gap
		} : {
			left,
			width,
			maxHeight,
			top: rect.bottom + gap
		});
	}, [align]);
	(0, react.useEffect)(() => {
		if (open) {
			setMounted(true);
			return void 0;
		}
		if (!mounted) return void 0;
		const node = panelRef.current;
		if (node === null || typeof node.animate !== "function") {
			setMounted(false);
			return void 0;
		}
		const animation = node.animate([{
			opacity: 1,
			transform: "none",
			filter: "blur(0px)"
		}, {
			opacity: 0,
			transform: "translateY(-4px) scale(0.98)",
			filter: "blur(4px)"
		}], {
			duration: MOTION.popupClose.ms * durationScale,
			easing: MOTION.popupClose.easing,
			fill: "both"
		});
		let settled = false;
		let timer$1 = 0;
		const finish = () => {
			if (settled) return;
			settled = true;
			window.clearTimeout(timer$1);
			setMounted(false);
		};
		animation.onfinish = finish;
		animation.oncancel = finish;
		timer$1 = window.setTimeout(finish, MOTION.popupClose.ms * durationScale + 80);
		return () => {
			window.clearTimeout(timer$1);
			animation.onfinish = null;
			animation.oncancel = null;
			animation.cancel();
		};
	}, [open, mounted]);
	(0, react.useLayoutEffect)(() => {
		if (!mounted) return;
		const node = panelRef.current;
		if (node === null || typeof node.animate !== "function") return;
		node.animate([{
			opacity: 0,
			transform: "translateY(-6px) scale(0.96)",
			filter: "blur(6px)"
		}, {
			opacity: 1,
			transform: "none",
			filter: "blur(0px)"
		}], {
			duration: MOTION.popupOpen.ms * durationScale,
			easing: MOTION.popupOpen.easing,
			fill: "both"
		});
	}, [mounted]);
	(0, react.useEffect)(() => {
		if (!open) return void 0;
		place();
		const onPointerDown = (event) => {
			const target = event.target;
			if (!(target instanceof Node)) return;
			if (triggerRef.current?.contains(target) === true) return;
			if (panelRef.current?.contains(target) === true) return;
			setOpen(false);
		};
		const onScroll = (event) => {
			const target = event.target;
			if (target instanceof Node && panelRef.current?.contains(target) === true) return;
			setOpen(false);
		};
		const onResize = () => {
			setOpen(false);
		};
		document.addEventListener("pointerdown", onPointerDown, true);
		window.addEventListener("scroll", onScroll, true);
		window.addEventListener("resize", onResize);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown, true);
			window.removeEventListener("scroll", onScroll, true);
			window.removeEventListener("resize", onResize);
		};
	}, [open, place]);
	(0, react.useEffect)(() => {
		if (!open || active < 0) return;
		const row = panelRef.current?.querySelector(`[data-index="${active}"]`);
		if (row !== null && row !== void 0 && typeof row.scrollIntoView === "function") row.scrollIntoView({ block: "nearest" });
	}, [open, active]);
	const choose = (optionId) => {
		const option = options.find((entry) => entry.id === optionId);
		if (option === void 0 || option.disabled === true) return;
		if (multiple) {
			onToggle?.(optionId);
			return;
		}
		setOpen(false);
		triggerRef.current?.focus();
		if (optionId !== value) onChange?.(optionId);
	};
	/** Next enabled row in `delta` direction (wraps). */
	const step = (from, delta) => {
		const count = options.length;
		if (count === 0) return -1;
		let index = from;
		for (let i = 0; i < count; i += 1) {
			index = (index + delta + count) % count;
			if (options[index]?.disabled !== true) return index;
		}
		return from;
	};
	const handleKey = (key, event) => {
		if (!open) {
			if (key === "ArrowDown" || key === "ArrowUp") {
				event.preventDefault();
				setActive$1(selectedIndex$1 >= 0 ? selectedIndex$1 : firstEnabled);
				setOpen(true);
			}
			return;
		}
		if (key === "Escape") {
			event.preventDefault();
			event.stopPropagation();
			setOpen(false);
			triggerRef.current?.focus();
			return;
		}
		if (key === "Tab") {
			setOpen(false);
			return;
		}
		if (key === "ArrowDown") {
			event.preventDefault();
			event.stopPropagation();
			setActive$1(step(active, 1));
			return;
		}
		if (key === "ArrowUp") {
			event.preventDefault();
			event.stopPropagation();
			setActive$1(step(active, -1));
			return;
		}
		if (key === "Home") {
			event.preventDefault();
			event.stopPropagation();
			setActive$1(firstEnabled);
			return;
		}
		if (key === "End") {
			event.preventDefault();
			event.stopPropagation();
			setActive$1(lastEnabled);
			return;
		}
		if (key === "Enter" || key === " ") {
			event.preventDefault();
			event.stopPropagation();
			const option = options[active];
			if (option !== void 0) choose(option.id);
		}
	};
	const keyRef = (0, react.useRef)(handleKey);
	keyRef.current = handleKey;
	(0, react.useEffect)(() => {
		const onKeyDown = (event) => {
			if (event.isComposing) return;
			const focused = document.activeElement;
			const onTrigger = focused === triggerRef.current;
			const inPanel = open && focused !== null && panelRef.current?.contains(focused) === true;
			if (!onTrigger && !inPanel) return;
			keyRef.current(event.key, event);
		};
		document.addEventListener("keydown", onKeyDown, true);
		return () => {
			document.removeEventListener("keydown", onKeyDown, true);
		};
	}, [open]);
	const onPanelKeyDown = (event) => {
		handleKey(event.key, event);
	};
	const trigger = /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSelectTrigger, {
		ref: triggerRef,
		id: triggerId,
		text,
		placeholder: text === "" || !hasSelection,
		open,
		size,
		disabled,
		role: "combobox",
		"aria-label": label,
		"aria-haspopup": "listbox",
		"aria-expanded": open,
		"aria-controls": open ? panelId : void 0,
		"aria-activedescendant": open && active >= 0 ? `${panelId}-${active}` : void 0,
		"aria-required": required || void 0,
		title: text,
		className: showLabel ? [className, GlassControls_default.selectTriggerWide].filter(Boolean).join(" ") : className,
		onKeyDown: onPanelKeyDown,
		onClick: () => {
			if (open) {
				setOpen(false);
				return;
			}
			setActive$1(selectedIndex$1 >= 0 ? selectedIndex$1 : firstEnabled);
			setOpen(true);
		}
	});
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
		showLabel ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: GlassControls_default.selectField,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
				className: GlassControls_default.selectFieldLabel,
				htmlFor: triggerId,
				children: label
			}), trigger]
		}) : trigger,
		name !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
			name,
			required,
			disabled,
			hidden: true,
			"aria-hidden": "true",
			tabIndex: -1,
			value: multiple ? values?.[0] ?? "" : value ?? "",
			onChange: () => {},
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
				value: "",
				disabled: required
			}), options.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
				value: option.id,
				disabled: option.disabled,
				children: option.label
			}, option.id))]
		}) : null,
		mounted && placement !== null ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			ref: panelRef,
			id: panelId,
			role: "listbox",
			"aria-label": label,
			"aria-multiselectable": multiple || void 0,
			"aria-activedescendant": active >= 0 ? `${panelId}-${active}` : void 0,
			"aria-hidden": open ? void 0 : true,
			"data-closing": open ? void 0 : "1",
			tabIndex: -1,
			className: GlassControls_default.selectPanel,
			style: {
				left: placement.left,
				width: placement.width,
				maxHeight: placement.maxHeight,
				top: placement.top,
				bottom: placement.bottom
			},
			onKeyDown: onPanelKeyDown,
			children: options.map((option, index) => {
				const selected = multiple ? values?.includes(option.id) === true : option.id === value;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					id: `${panelId}-${index}`,
					type: "button",
					role: "option",
					"aria-selected": selected,
					disabled: option.disabled,
					"data-index": index,
					"data-active": index === active ? "1" : "0",
					className: [
						GlassControls_default.selectPanelRow,
						GlassControls_default.selectPanelRowIn,
						selected ? GlassControls_default.selectPanelRowSelected : ""
					].filter(Boolean).join(" "),
					style: { animationDelay: `${Math.min(index, 8) * rowStagger}ms` },
					onPointerEnter: () => {
						setActive$1(index);
					},
					onClick: () => {
						choose(option.id);
					},
					children: [
						multiple ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							className: selected ? `${GlassControls_default.selectPanelBox} ${GlassControls_default.selectPanelBoxOn}` : GlassControls_default.selectPanelBox,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
								viewBox: "0 0 12 12",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M2 6.2 4.6 8.8 10 3.4" })
							})
						}) : null,
						option.icon !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: GlassControls_default.selectPanelIcon,
							"aria-hidden": "true",
							children: option.icon
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: GlassControls_default.selectPanelLabel,
							children: option.label
						}),
						!multiple && selected ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
							className: GlassControls_default.selectPanelCheck,
							viewBox: "0 0 16 16",
							"aria-hidden": "true",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
								d: "M3.4 8.4 6.6 11.6 12.8 4.6",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "1.8",
								strokeLinecap: "round",
								strokeLinejoin: "round"
							})
						}) : null
					]
				}, option.id);
			})
		}), document.body) : null
	] });
}
/** A translucent glass card surface. */
function GlassCard({ children, className }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		className: [GlassControls_default.glassCard, className].filter(Boolean).join(" "),
		children
	});
}
/** A small glass pill (tags such as 当前 / 预览 / 新功能). */
function GlassBadge({ children, accent = false, className }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		className: [
			GlassControls_default.glassBadge,
			accent ? GlassControls_default.badgeAccent : "",
			className
		].filter(Boolean).join(" "),
		children
	});
}
let toastHost = null;
/** Append one glass toast to the shell (used for copy / save feedback). */
function showToast(message, options = {}) {
	if (typeof document === "undefined") return;
	if (toastHost === null || !toastHost.isConnected) {
		toastHost = document.createElement("div");
		toastHost.className = GlassControls_default.toaster;
		toastHost.setAttribute("aria-live", "polite");
		document.body.appendChild(toastHost);
	}
	const item = document.createElement("div");
	item.className = options.error === true ? `${GlassControls_default.toast} ${GlassControls_default.toastError}` : GlassControls_default.toast;
	item.textContent = message;
	toastHost.appendChild(item);
	if (typeof item.animate === "function") item.animate([{
		opacity: 0,
		transform: "translateY(40px) scale(0.8)",
		filter: "blur(10px)"
	}, {
		opacity: 1,
		transform: "none",
		filter: "blur(0px)"
	}], {
		duration: MOTION.toastIn.ms,
		easing: MOTION.toastIn.easing,
		fill: "both"
	});
	const remove = () => {
		if (typeof item.animate !== "function") {
			item.remove();
			return;
		}
		const leave = item.animate([{
			opacity: 1,
			transform: "none"
		}, {
			opacity: 0,
			transform: `scale(${MOTION.toastOutScale})`
		}], {
			duration: MOTION.toastOutMs,
			easing: "ease-out",
			fill: "both"
		});
		leave.onfinish = () => {
			item.remove();
		};
	};
	window.setTimeout(remove, options.duration ?? 2400);
}

//#endregion
//#region src/client/controls/Dropdown.tsx
/**
* Render one dropdown.
* @param props - current value(s), options and selection callbacks.
* @returns the glass trigger wired to its glass option list.
*/
function DshDropdown({ label, value, values, multiple = false, options, onChange, onToggle, placeholder = "", disabled = false, id, align = "end", size = "md", className }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSelect, {
		label,
		value,
		values,
		multiple,
		options,
		onChange,
		onToggle,
		placeholder,
		disabled,
		id,
		align,
		size,
		className
	});
}

//#endregion
//#region src/client/settings/ShortcutsSection.tsx
/** The rows, in display order. */
const ROWS = [
	{
		field: "newConversation",
		label: "newConversation"
	},
	{
		field: "switchModel",
		label: "switchModel"
	},
	{
		field: "cycleThinking",
		label: "cycleThinking"
	},
	{
		field: "sendMessage",
		label: "sendMessage"
	},
	{
		field: "newline",
		label: "newline"
	},
	{
		field: "usagePanel",
		label: "usagePanel"
	}
];
/**
* Render the shortcuts section content.
* @param props - composed slot props + injected controller face.
*/
function ShortcutsSection({ t, useShortcuts, useWorkspaces, useModels, setDraft, save, resetField, setDefaultWorkspace, addModelShortcut, removeModelShortcut, setModelShortcutCombo, setModelShortcutTarget, usageAvailable }) {
	const state$1 = useShortcuts((value) => value);
	const workspaces = useWorkspaces((value) => value);
	const models = useModels((value) => value);
	const editable = state$1.writable && !state$1.saving;
	const items = workspaces?.items ?? [];
	const rows = ROWS.filter((row) => row.field !== "usagePanel" || usageAvailable);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: ShortcutsSection_default.section,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
				className: ShortcutsSection_default.heading,
				children: t("title")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: ShortcutsSection_default.intro,
				children: t("intro")
			}),
			state$1.status === "loading" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ShortcutsSection_default.skeleton,
				"aria-busy": "true",
				"aria-label": t("loading"),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: ShortcutsSection_default.skeletonRow }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: ShortcutsSection_default.skeletonRow }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: ShortcutsSection_default.skeletonRow })
				]
			}) : state$1.status === "unavailable" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ShortcutsSection_default.unavailable,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("unavailable") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: ShortcutsSection_default.unavailableHint,
					children: t("unavailableHint")
				})]
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ShortcutsSection_default.rows,
				children: [
					state$1.error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: ShortcutsSection_default.writeError,
						role: "alert",
						children: t("saveFailed")
					}) : null,
					rows.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: ShortcutsSection_default.row,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: ShortcutsSection_default.label,
								htmlFor: `shortcut-${row.field}`,
								children: t(row.label)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(KeyCapture, {
								id: `shortcut-${row.field}`,
								value: state$1.draft[row.field],
								onChange: (spec) => setDraft(row.field, spec),
								t,
								disabled: !editable
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
								size: "sm",
								variant: "ghost",
								disabled: !editable,
								onClick: () => resetField(row.field),
								children: t("reset")
							})
						]
					}, row.field)),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: ShortcutsSection_default.row,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: ShortcutsSection_default.label,
							htmlFor: "default-workspace",
							children: t("defaultWorkspaceTitle")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
							id: "default-workspace",
							label: t("defaultWorkspaceTitle"),
							value: state$1.draft.defaultWorkspace,
							options: [{
								id: "",
								label: t("defaultWorkspaceNone")
							}, ...items.map((workspace) => ({
								id: workspace.workspaceId,
								label: workspace.title
							}))],
							disabled: !editable,
							onChange: setDefaultWorkspace
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: ShortcutsSection_default.rowDesc,
						children: t("defaultWorkspaceDesc")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: ShortcutsSection_default.modelBlock,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ShortcutsSection_default.modelTitle,
								children: t("modelShortcutTitle")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: ShortcutsSection_default.modelDesc,
								children: t("modelShortcutDesc")
							}),
							state$1.draft.modelShortcuts.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: ShortcutsSection_default.modelEmpty,
								children: t("modelShortcutEmpty")
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ShortcutsSection_default.modelList,
								children: state$1.draft.modelShortcuts.map((entry, index) => {
									return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: ShortcutsSection_default.modelRow,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(KeyCapture, {
												id: `model-shortcut-${index}`,
												value: entry.combo,
												onChange: (spec) => setModelShortcutCombo(index, spec),
												t,
												disabled: !editable
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
												label: t("modelShortcutPickTarget"),
												value: entry.provider === "" || entry.model === "" ? "" : `${entry.provider}:${entry.model}`,
												placeholder: t("modelShortcutPickTarget"),
												options: models.options.map((option) => ({
													id: `${option.provider}:${option.model}`,
													label: option.label
												})),
												disabled: !state$1.writable || models.options.length === 0,
												onChange: (id) => {
													const separator = id.indexOf(":");
													if (separator > 0) setModelShortcutTarget(index, id.slice(0, separator), id.slice(separator + 1));
												}
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
												size: "sm",
												variant: "ghost",
												iconOnly: true,
												"aria-label": t("modelShortcutRemove"),
												disabled: !editable,
												onClick: () => removeModelShortcut(index),
												children: "✕"
											})
										]
									}, index);
								})
							}),
							models.status === "error" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: ShortcutsSection_default.modelDesc,
								children: t("modelCatalogUnavailable")
							}),
							models.status === "ready" && models.options.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: ShortcutsSection_default.modelDesc,
								children: t("modelCatalogEmpty")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
								size: "sm",
								variant: "quiet",
								disabled: !editable,
								onClick: addModelShortcut,
								children: t("modelShortcutAdd")
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ShortcutsSection_default.footer,
				children: [state$1.dirty ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: ShortcutsSection_default.dirty,
					children: t("dirty")
				}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
					variant: "primary",
					size: "sm",
					disabled: !state$1.dirty || !editable,
					onClick: save,
					children: state$1.saving ? t("saving") : t("save")
				})]
			})
		]
	});
}

//#endregion
//#region src/client/font-presets.ts
/** The stock look: no override, the theme's own stacks win. */
const DEFAULT_PRESET = {
	id: "default",
	nameKey: "font.default.name",
	descriptionKey: "font.default.desc",
	uiFont: "",
	codeFont: ""
};
/** HarmonyOS Sans (SC 版覆盖中文) + 鸿蒙等宽，清爽克制。 */
const HARMONY = {
	id: "harmony",
	nameKey: "font.harmony.name",
	descriptionKey: "font.harmony.desc",
	uiFont: "'HarmonyOS Sans SC', 'HarmonyOS Sans', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif",
	codeFont: "'HarmonyOS Sans Mono', 'JetBrains Mono', 'Cascadia Code', Consolas, 'PingFang SC', monospace"
};
/** 小米 MiSans（中文优化）+ JetBrains Mono，现代利落。 */
const MISANS = {
	id: "misans",
	nameKey: "font.misans.name",
	descriptionKey: "font.misans.desc",
	uiFont: "'MiSans', 'HarmonyOS Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
	codeFont: "'JetBrains Mono', 'Cascadia Code', Consolas, 'MiSans', monospace"
};
/** 霞鹜文楷：楷体装饰风界面 + 文楷等宽代码，温润书卷气。 */
const LXGW = {
	id: "lxgw",
	nameKey: "font.lxgw.name",
	descriptionKey: "font.lxgw.desc",
	uiFont: "'LXGW WenKai', '霞鹜文楷', 'Kaiti SC', 'STKaiti', 'KaiTi', serif",
	codeFont: "'LXGW WenKai Mono', 'LXGW WenKai', 'JetBrains Mono', Consolas, monospace"
};
/** 思源黑体（Noto/Source Han Sans SC）+ Fira Code，稳重清晰。 */
const SOURCE_HAN = {
	id: "source-han",
	nameKey: "font.source-han.name",
	descriptionKey: "font.source-han.desc",
	uiFont: "'Source Han Sans SC', 'Noto Sans SC', 'HarmonyOS Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
	codeFont: "'Fira Code', 'JetBrains Mono', 'Cascadia Code', Consolas, 'Noto Sans SC', monospace"
};
/** All shipped font pairings, in display order. */
const FONT_PRESETS = [
	DEFAULT_PRESET,
	HARMONY,
	MISANS,
	LXGW,
	SOURCE_HAN
];
/** Id → font-preset lookup. */
const FONT_PRESET_MAP = new Map(FONT_PRESETS.map((preset$1) => [preset$1.id, preset$1]));
/**
* Resolve a font pairing to its theme fields.
* @param id - preset id ('' / unknown / 'default' resolve to the neutral pair).
* @returns the partial config fields for `fontFamily` / `codeFontFamily`.
*/
function resolveFontPreset(id) {
	const preset$1 = (id === void 0 || id === "" ? void 0 : FONT_PRESET_MAP.get(id)) ?? DEFAULT_PRESET;
	return {
		fontFamily: preset$1.uiFont,
		codeFontFamily: preset$1.codeFont
	};
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\appearance\AppearanceSection.module.css.mjs
const css$12 = ".AppearanceSection_section{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.AppearanceSection_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.AppearanceSection_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.AppearanceSection_card{display:flex;flex-direction:column;gap:12px;padding:16px 18px;background:light-dark(color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 88%,transparent),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 78%,transparent))}.AppearanceSection_cardTitle{margin:0;font-size:14px;line-height:22px;font-weight:600;color:var(--dsw-alias-label-primary)}.AppearanceSection_cardDesc{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.AppearanceSection_switchRow{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2)}.AppearanceSection_rowTitle{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.AppearanceSection_rowDesc{margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.AppearanceSection_fieldRow{display:flex;flex-direction:column;gap:6px}.AppearanceSection_cardTitle+.AppearanceSection_fieldRow,.AppearanceSection_fieldRow+.AppearanceSection_fieldRow,.AppearanceSection_switchRow+.AppearanceSection_fieldRow{padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2)}.AppearanceSection_fieldHead{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.AppearanceSection_label{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.AppearanceSection_valueText{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}.AppearanceSection_accentRow{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}.AppearanceSection_swatches{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.AppearanceSection_swatch{box-sizing:border-box;width:24px;height:24px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:50%;cursor:pointer;transition:transform .12s ease,box-shadow .12s ease}.AppearanceSection_swatch:hover:not(:disabled){transform:scale(1.12)}.AppearanceSection_swatchActive,.AppearanceSection_swatchActive:hover:not(:disabled){transform:none;box-shadow:0 0 0 2px var(--dsw-alias-bg-base),0 0 0 4px var(--dsw-alias-brand-primary)}.AppearanceSection_swatch:disabled{cursor:default;opacity:.6}.AppearanceSection_colorPick{display:inline-flex;align-items:center;gap:6px;height:var(--dsu-control-h, 32px);padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-pill-radius, 999px);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:20px;cursor:pointer;transition:border-color .14s ease,color .14s ease}.AppearanceSection_colorPick:hover{border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}.AppearanceSection_colorInput{box-sizing:border-box;width:18px;height:18px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:50%;background:none;cursor:pointer;overflow:hidden}.AppearanceSection_colorInput::-webkit-color-swatch-wrapper{padding:0}.AppearanceSection_colorInput::-webkit-color-swatch{border:none;border-radius:50%}.AppearanceSection_colorPickLabel{white-space:nowrap}.AppearanceSection_hint{margin:0;padding:0 2px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.AppearanceSection_segmented{align-self:flex-start}.AppearanceSection_selectWide{width:100%;max-width:none}.AppearanceSection_footer{display:flex;justify-content:flex-end;padding-top:2px}.AppearanceSection_writeError{margin:0;padding:8px 10px;border-radius:var(--dsu-control-radius, 6px);border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}@media(max-width:560px){.AppearanceSection_card{padding:14px}.AppearanceSection_accentRow{align-items:flex-start}}";
const tagId$12 = "@linrx-223/dsh-LiquidGlass-ui/AppearanceSection.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$12) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$12;
	tag.textContent = css$12;
	document.head.appendChild(tag);
}
var AppearanceSection_default = {
	section: "AppearanceSection_section",
	heading: "AppearanceSection_heading",
	intro: "AppearanceSection_intro",
	card: "AppearanceSection_card",
	cardTitle: "AppearanceSection_cardTitle",
	cardDesc: "AppearanceSection_cardDesc",
	switchRow: "AppearanceSection_switchRow",
	rowTitle: "AppearanceSection_rowTitle",
	rowDesc: "AppearanceSection_rowDesc",
	fieldRow: "AppearanceSection_fieldRow",
	fieldHead: "AppearanceSection_fieldHead",
	label: "AppearanceSection_label",
	valueText: "AppearanceSection_valueText",
	accentRow: "AppearanceSection_accentRow",
	swatches: "AppearanceSection_swatches",
	swatch: "AppearanceSection_swatch",
	swatchActive: "AppearanceSection_swatchActive",
	colorPick: "AppearanceSection_colorPick",
	colorInput: "AppearanceSection_colorInput",
	colorPickLabel: "AppearanceSection_colorPickLabel",
	hint: "AppearanceSection_hint",
	segmented: "AppearanceSection_segmented",
	selectWide: "AppearanceSection_selectWide",
	footer: "AppearanceSection_footer",
	writeError: "AppearanceSection_writeError"
};

//#endregion
//#region src/client/appearance/AppearanceSelect.tsx
/**
* Render one selector: the glass trigger + its glass option list.
* @param props - label, field id, current value, options and the selection callback.
* @returns the selector.
*/
function AppearanceSelect({ label, id, value, options, disabled = false, onSelect }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSelect, {
		id,
		label,
		value,
		options,
		disabled,
		onChange: onSelect,
		className: AppearanceSection_default.selectWide
	});
}

//#endregion
//#region src/client/controls/glass/useGlassCanvas.ts
/**
* Mount the shared glass renderer on one canvas.
* @param spec - returns the scene for the current frame (sizes, draw, springs).
* @returns the canvas ref, first-frame flag and an invalidate callback.
*/
function useGlassCanvas(spec) {
	const canvasRef = (0, react.useRef)(null);
	const specRef = (0, react.useRef)(spec);
	specRef.current = spec;
	const handleRef = (0, react.useRef)(null);
	const [ready, setReady] = (0, react.useState)(false);
	(0, react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (canvas === null) return void 0;
		let disposed = false;
		getGlassRuntime().then((runtime$1) => runtime$1.createView(canvas, () => specRef.current())).then((view) => {
			if (disposed) {
				view.dispose();
				return;
			}
			handleRef.current = view;
			setReady(true);
			view.invalidate();
		}).catch(() => {
			if (!disposed) setReady(false);
		});
		return () => {
			disposed = true;
			handleRef.current?.dispose();
			handleRef.current = null;
			setReady(false);
		};
	}, []);
	const invalidate = (0, react.useCallback)(() => {
		handleRef.current?.invalidate();
	}, []);
	return {
		canvasRef,
		ready,
		invalidate
	};
}
/** Read the DSH theme attribute (the shell uses `body[data-ds-dark-theme]`). */
function currentGlassTheme() {
	if (typeof document === "undefined") return "light";
	return document.body?.hasAttribute("data-ds-dark-theme") === true ? "dark" : "light";
}
/**
* Follow the shell's theme: a canvas control is drawn once per theme, so a
* flip has to re-render its `data-theme` wrapper (the runtime reads it from
* the DOM on every draw).
*/
function useGlassTheme() {
	const [theme, setTheme] = (0, react.useState)(currentGlassTheme);
	(0, react.useEffect)(() => {
		const observer = new MutationObserver(() => {
			const next = currentGlassTheme();
			setTheme((current) => current === next ? current : next);
		});
		observer.observe(document.body, {
			attributes: true,
			attributeFilter: ["data-ds-dark-theme"]
		});
		return () => {
			observer.disconnect();
		};
	}, []);
	return theme;
}

//#endregion
//#region src/client/controls/glass/GlassSwitch.tsx
/** Track and knob in design units (iOS proportions). */
const TRACK$1 = {
	w: 137,
	h: 60
};
const KNOB = {
	w: 81,
	h: 51
};
const PAD = (TRACK$1.h - KNOB.h) / 2;
const MARGIN$1 = {
	x: 60,
	top: 50,
	bottom: 130
};
const HEIGHTS$1 = {
	sm: 22,
	md: 28,
	lg: 36
};
/** A flick: let go while the knob still moves at least this many px per ms. */
const FLICK = {
	speed: .11,
	window: 80
};
/** Read the shell accent (a CSS colour the canvas can paint with). */
function readAccent(element) {
	if (element === null) return "#4176e6";
	const value = getComputedStyle(element).getPropertyValue("--dsu-accent").trim();
	return value === "" ? "#4176e6" : value;
}
/**
* Render one reference glass switch.
* @param props - state, change callback, label and size.
* @returns the switch button.
*/
function GlassSwitch({ checked, onChange, label = "", ariaLabel, description, disabled = false, size = "md", color, className }) {
	const theme = useGlassTheme();
	const wrapRef = (0, react.useRef)(null);
	const checkedRef = (0, react.useRef)(checked);
	checkedRef.current = checked;
	const simRef = (0, react.useRef)({
		pos: {
			x: checked ? 1 : 0,
			v: 0
		},
		press: {
			x: 0,
			v: 0
		},
		pressed: false,
		dragPos: null
	});
	const dragRef = (0, react.useRef)(null);
	const unit = HEIGHTS$1[size] / TRACK$1.h;
	const width = TRACK$1.w * unit;
	const height = TRACK$1.h * unit;
	const canvasW = (TRACK$1.w + MARGIN$1.x * 2) * unit;
	const canvasH = (TRACK$1.h + MARGIN$1.top + MARGIN$1.bottom) * unit;
	const { canvasRef, ready, invalidate } = useGlassCanvas(() => {
		const accent = color ?? readAccent(wrapRef.current);
		return {
			width: canvasW,
			height: canvasH,
			unit,
			cursorLight: true,
			step(dt, reduced) {
				const s = simRef.current;
				const target = s.dragPos ?? (checkedRef.current ? 1 : 0);
				if (reduced) {
					s.pos = {
						x: target,
						v: 0
					};
					s.press = {
						x: s.pressed ? 1 : 0,
						v: 0
					};
					return false;
				}
				const travelling = s.dragPos === null && Math.abs(s.pos.x - target) > .08;
				const pos = s.dragPos !== null ? stepSpring(s.pos, target, 40, 1, dt) : stepSpring(s.pos, target, 15, .7, dt);
				const press = stepSpring(s.press, s.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
				return pos || press;
			},
			draw(bg, _fg, tokens) {
				const s = simRef.current;
				drawTrack(bg, {
					x: MARGIN$1.x * unit,
					y: (MARGIN$1.top + TRACK$1.h / 2) * unit,
					length: width,
					height,
					fillEnd: (MARGIN$1.x + TRACK$1.w) * unit,
					track: tokens.track,
					accent,
					fillOpacity: saturate(s.pos.x)
				});
				const k = KNOB.h * 1.55 / 120;
				const optics = {
					...scaleOptics(sliderOptics, k),
					refraction: 26,
					cornerRadius: 999
				};
				const lens = pressedLens(s.press.x, KNOB, {
					w: KNOB.w * 1.55,
					h: KNOB.h * 1.55
				}, 1, optics);
				return {
					...lens,
					x: MARGIN$1.x + PAD + KNOB.w / 2 + s.pos.x * (TRACK$1.w - KNOB.w - PAD * 2),
					y: MARGIN$1.top + TRACK$1.h / 2,
					stretchX: 1,
					stretchY: 1,
					shiftX: 0,
					frostCenter: "#ffffff",
					frostEdge: "#e9ebef"
				};
			}
		};
	});
	(0, react.useEffect)(() => {
		invalidate();
	}, [
		invalidate,
		theme,
		color,
		size
	]);
	(0, react.useEffect)(() => {
		invalidate();
	}, [invalidate, checked]);
	const localX = (event) => event.clientX - event.currentTarget.getBoundingClientRect().left;
	const onPointerDown = (event) => {
		if (disabled || event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		const s = simRef.current;
		s.pressed = true;
		dragRef.current = {
			id: event.pointerId,
			startX: localX(event),
			startPos: checked ? 1 : 0,
			moved: false,
			trail: [{
				x: localX(event),
				t: event.timeStamp
			}]
		};
		invalidate();
	};
	const onPointerMove = (event) => {
		const drag = dragRef.current;
		if (drag === null || event.pointerId !== drag.id) return;
		drag.trail.push({
			x: localX(event),
			t: event.timeStamp
		});
		while (drag.trail.length > 2 && event.timeStamp - drag.trail[0].t > FLICK.window) drag.trail.shift();
		const dx = localX(event) - drag.startX;
		if (!drag.moved && Math.abs(dx) < 3) return;
		drag.moved = true;
		simRef.current.dragPos = saturate(drag.startPos + dx / (TRACK$1.w - KNOB.w - PAD * 2));
		invalidate();
	};
	const onPointerUp = (event) => {
		const drag = dragRef.current;
		if (drag !== null && event.pointerId !== drag.id) return;
		dragRef.current = null;
		const s = simRef.current;
		s.pressed = false;
		invalidate();
		if (drag === null) return;
		if (event.type === "pointercancel") {
			s.dragPos = null;
			return;
		}
		const first = drag.trail[0];
		const span = event.timeStamp - first.t;
		const speed = span > 0 && span <= FLICK.window * 2 ? (localX(event) - first.x) / span : 0;
		const next = !drag.moved ? !checked : Math.abs(speed) >= FLICK.speed ? speed > 0 : (s.dragPos ?? 0) > .5;
		s.dragPos = null;
		if (next !== checked) onChange(next);
	};
	const text = label === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
		className: GlassControls_default.switchText,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: GlassControls_default.switchLabel,
			children: label
		}), description !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: GlassControls_default.switchDesc,
			children: description
		}) : null]
	});
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		ref: wrapRef,
		className: [GlassControls_default.switchWrap, className].filter(Boolean).join(" "),
		"data-theme": theme,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
			type: "button",
			role: "switch",
			"aria-checked": checked,
			"aria-label": ariaLabel ?? (label === "" ? "switch" : label),
			title: ariaLabel ?? label,
			disabled,
			className: GlassControls_default.switchButton,
			style: {
				width,
				height
			},
			onPointerDown,
			onPointerMove,
			onPointerUp,
			onPointerCancel: onPointerUp,
			onKeyDown: (event) => {
				if (event.key !== " " && event.key !== "Enter") return;
				event.preventDefault();
				onChange(!checked);
			},
			children: [ready ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: checked ? `${GlassControls_default.switchFallback} ${GlassControls_default.switchFallbackOn}` : GlassControls_default.switchFallback,
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: GlassControls_default.switchFallbackKnob })
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("canvas", {
				ref: canvasRef,
				"aria-hidden": "true",
				className: GlassControls_default.switchCanvas,
				style: {
					left: -MARGIN$1.x * unit,
					top: -MARGIN$1.top * unit,
					width: canvasW,
					height: canvasH
				}
			})]
		}), text]
	});
}

//#endregion
//#region src/client/controls/Switch.tsx
/**
* Render one glass switch.
* @param props - state, change callback, label and optional class.
* @returns the switch button.
*/
function DshSwitch({ checked, onChange, label, disabled = false, className }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSwitch, {
		checked,
		onChange,
		ariaLabel: label,
		disabled,
		size: "md",
		className
	});
}

//#endregion
//#region src/client/controls/glass/GlassSlider.tsx
const TRACK = 32;
const LENS = {
	w: 245,
	h: 120
};
const REST = {
	w: 132,
	h: 68
};
const PRESS_LEAD = 22;
const MIN_LENS = REST.h / LENS.h;
const MARGIN = {
	x: 80,
	top: 80,
	bottom: 220
};
const HEIGHTS = {
	sm: 8,
	md: 12,
	lg: 18,
	xl: 26
};
/**
* Render one reference glass slider.
* @param props - value, bounds and change callback.
* @returns the slider track and its readout.
*/
function GlassSlider({ value, onChange, min = 0, max = 100, step = 1, label, ariaLabel, disabled = false, size = "md", showValue = true, formatValue, color, className, id }) {
	const theme = useGlassTheme();
	const trackRef = (0, react.useRef)(null);
	const [width, setWidth] = (0, react.useState)(0);
	const valueRef = (0, react.useRef)(value);
	valueRef.current = value;
	const propsRef = (0, react.useRef)({
		min,
		max,
		step
	});
	propsRef.current = {
		min,
		max,
		step
	};
	const colorRef = (0, react.useRef)(color);
	colorRef.current = color;
	const outsideRef = (0, react.useRef)(onChange);
	outsideRef.current = onChange;
	const simRef = (0, react.useRef)({
		value: {
			x: 0,
			v: 0
		},
		press: {
			x: 0,
			v: 0
		},
		stretch: 0,
		pressed: false,
		started: false
	});
	const dragRef = (0, react.useRef)(null);
	const unit = HEIGHTS[size] / TRACK;
	const areaH = REST.h * unit + 8;
	const clampFraction = (v) => max > min ? saturate((v - min) / (max - min)) : 0;
	const fraction = clampFraction(value);
	const layoutRef = (0, react.useRef)({
		areaW: 0,
		length: 1,
		fraction,
		areaH,
		unit
	});
	layoutRef.current = {
		areaW: width,
		length: Math.max(width / unit, 1),
		fraction,
		areaH,
		unit
	};
	const glassCenter = () => {
		const { length } = layoutRef.current;
		const s = simRef.current;
		const lens = pressedLens(s.press.x, REST, LENS, 1, sliderOptics);
		const pc = saturate(s.press.x);
		const inset = lens.hx * (1 - .44 * pc);
		return {
			x: Math.min(length - inset, Math.max(inset, s.value.x * length - PRESS_LEAD * pc)),
			hx: lens.hx
		};
	};
	const { canvasRef, ready, invalidate } = useGlassCanvas(() => {
		const { areaW } = layoutRef.current;
		return {
			width: areaW + MARGIN.x * 2 * unit,
			height: (MARGIN.top + MARGIN.bottom) * unit,
			unit,
			cursorLight: true,
			step(dt, reduced) {
				const s = simRef.current;
				if (!s.started) {
					s.value = {
						x: clampFraction(valueRef.current),
						v: 0
					};
					s.started = true;
				}
				const target = clampFraction(valueRef.current);
				if (reduced) {
					s.value = {
						x: target,
						v: 0
					};
					s.press = {
						x: s.pressed ? 1 : 0,
						v: 0
					};
					s.stretch = 0;
					return false;
				}
				const { length } = layoutRef.current;
				const moving = stepSpring(s.value, target, 30, 1, dt);
				const speed = s.value.v * length;
				const stretch = Math.max(-.04, Math.min(.04, speed * 3e-5 * 3));
				s.stretch += (stretch - s.stretch) * Math.min(1, dt * 18);
				const pressing = stepSpring(s.press, s.pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
				return moving || pressing || Math.abs(s.stretch) > 1e-4;
			},
			draw(bg, _fg, tokens) {
				const { areaW: areaW$1, length } = layoutRef.current;
				const s = simRef.current;
				const accent = colorRef.current ?? tokens.accent;
				drawTrack(bg, {
					x: MARGIN.x * unit,
					y: MARGIN.top * unit,
					length: areaW$1,
					height: TRACK * unit,
					fillEnd: (MARGIN.x + s.value.x * length) * unit,
					track: tokens.track,
					accent
				});
				const center = glassCenter();
				const lens = pressedLens(s.press.x, REST, LENS, 1, sliderOptics);
				return {
					...lens,
					x: MARGIN.x + center.x,
					y: MARGIN.top,
					stretchX: 1 + Math.abs(s.stretch),
					stretchY: 1 - Math.abs(s.stretch) * .45,
					shiftX: s.stretch * -60,
					frostCenter: "#ffffff",
					frostEdge: "#e9ebef"
				};
			}
		};
	});
	(0, react.useLayoutEffect)(() => {
		const track = trackRef.current;
		if (track === null) return void 0;
		const measure = () => {
			setWidth((current) => current === track.clientWidth ? current : track.clientWidth);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return void 0;
		const observer = new ResizeObserver(measure);
		observer.observe(track);
		return () => {
			observer.disconnect();
		};
	}, []);
	(0, react.useEffect)(() => {
		invalidate();
	}, [
		invalidate,
		theme,
		color,
		size,
		width
	]);
	(0, react.useEffect)(() => {
		invalidate();
	}, [
		invalidate,
		value,
		min,
		max
	]);
	const setFraction = (f) => {
		const { min: lo, max: hi, step: by } = propsRef.current;
		const raw = lo + saturate(f) * (hi - lo);
		const next = Math.min(hi, Math.max(lo, Math.round(raw / by) * by));
		if (next !== valueRef.current) outsideRef.current(next);
		invalidate();
	};
	const localX = (event) => event.clientX - event.currentTarget.getBoundingClientRect().left;
	const onPointerDown = (event) => {
		if (disabled || event.button !== 0 || dragRef.current !== null) return;
		const track = event.currentTarget;
		track.setPointerCapture(event.pointerId);
		const s = simRef.current;
		s.pressed = true;
		invalidate();
		const x = localX(event);
		const { x: gx, hx } = glassCenter();
		let start$1 = clampFraction(valueRef.current);
		if (Math.abs(x / unit - gx) > hx + 8) {
			start$1 = x / Math.max(layoutRef.current.areaW, 1);
			setFraction(start$1);
		}
		dragRef.current = {
			id: event.pointerId,
			startX: x,
			startFraction: start$1,
			before: valueRef.current,
			moved: false
		};
		event.preventDefault();
	};
	const onPointerMove = (event) => {
		const drag = dragRef.current;
		if (drag === null || event.pointerId !== drag.id) return;
		const dx = localX(event) - drag.startX;
		if (Math.abs(dx) > 3) drag.moved = true;
		setFraction(drag.startFraction + dx / Math.max(layoutRef.current.areaW, 1));
	};
	const onPointerUp = (event) => {
		const drag = dragRef.current;
		if (drag !== null && event.pointerId !== drag.id) return;
		if (drag !== null && event.type === "pointercancel" && !drag.moved) outsideRef.current(drag.before);
		dragRef.current = null;
		simRef.current.pressed = false;
		invalidate();
	};
	const onKeyDown = (event) => {
		if (disabled) return;
		const { min: lo, max: hi, step: by } = propsRef.current;
		let next = null;
		if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = value - by;
		else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = value + by;
		else if (event.key === "PageDown") next = value - by * 10;
		else if (event.key === "PageUp") next = value + by * 10;
		else if (event.key === "Home") next = lo;
		else if (event.key === "End") next = hi;
		if (next === null) return;
		event.preventDefault();
		const snapped = Math.min(hi, Math.max(lo, Math.round(next / by) * by));
		if (snapped !== value) outsideRef.current(snapped);
	};
	const readout = formatValue !== void 0 ? formatValue(value) : String(Math.round(value));
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: [GlassControls_default.slider, className].filter(Boolean).join(" "),
		"data-theme": theme,
		children: [
			label !== void 0 || showValue ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: GlassControls_default.sliderHead,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
					htmlFor: id,
					children: label
				}), showValue ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: GlassControls_default.sliderValue,
					children: readout
				}) : null]
			}) : null,
			"      ",
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				id,
				ref: trackRef,
				className: GlassControls_default.sliderTrack,
				style: { height: areaH },
				role: "slider",
				tabIndex: disabled ? -1 : 0,
				"aria-label": ariaLabel ?? label,
				"aria-valuemin": min,
				"aria-valuemax": max,
				"aria-valuenow": value,
				"aria-disabled": disabled || void 0,
				onPointerDown,
				onPointerMove,
				onPointerUp,
				onPointerCancel: onPointerUp,
				onKeyDown,
				children: [ready ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
					className: GlassControls_default.sliderFallback,
					"aria-hidden": "true",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: GlassControls_default.sliderFallbackFill,
						style: { width: `${fraction * 100}%` }
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: GlassControls_default.sliderFallbackKnob,
						style: { left: `${fraction * 100}%` }
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("canvas", {
					ref: canvasRef,
					"aria-hidden": "true",
					className: GlassControls_default.sliderCanvas,
					style: {
						left: -MARGIN.x * unit,
						top: areaH / 2 - MARGIN.top * unit,
						width: Math.max(width, 1) + MARGIN.x * 2 * unit,
						height: (MARGIN.top + MARGIN.bottom) * unit
					}
				})]
			})
		]
	});
}

//#endregion
//#region src/client/appearance/useDebouncedWrites.ts
/** Draft + debounce helper for appearance controls. */
function useDebouncedWrites({ values, persist, preview, onResult, delay = 240 }) {
	const [draft, setDraft] = (0, react.useState)({});
	const draftRef = (0, react.useRef)(draft);
	draftRef.current = draft;
	const timers = (0, react.useRef)({});
	const persistRef = (0, react.useRef)(persist);
	persistRef.current = persist;
	const previewRef = (0, react.useRef)(preview);
	previewRef.current = preview;
	const onResultRef = (0, react.useRef)(onResult);
	onResultRef.current = onResult;
	const delayRef = (0, react.useRef)(delay);
	delayRef.current = delay;
	(0, react.useEffect)(() => {
		setDraft((current) => {
			let changed = false;
			const next = { ...current };
			for (const field of Object.keys(current)) if (values[field] === current[field] && !(field in timers.current)) {
				delete next[field];
				changed = true;
			}
			return changed ? next : current;
		});
	}, [values]);
	(0, react.useEffect)(() => () => {
		const pending = { ...timers.current };
		timers.current = {};
		for (const [field, timer$1] of Object.entries(pending)) {
			window.clearTimeout(timer$1);
			const next = draftRef.current[field];
			if (next !== void 0) Promise.resolve(persistRef.current(field, next)).catch(() => {});
		}
	}, []);
	const valueOf = (field, fallback) => {
		if (field in draft) return draft[field];
		const current = values[field];
		return current === void 0 || current === null ? fallback : current;
	};
	const revert = (field, expected) => {
		setDraft((current) => {
			if (!(field in current) || current[field] !== expected) return current;
			const next = { ...current };
			delete next[field];
			return next;
		});
	};
	const commit$1 = (field, next) => {
		delete timers.current[field];
		Promise.resolve(persistRef.current(field, next)).then((ok) => {
			const accepted = ok !== false;
			onResultRef.current?.(accepted);
			if (!accepted) revert(field, next);
		}).catch(() => {
			onResultRef.current?.(false);
			revert(field, next);
		});
	};
	const push = (field, next, immediate = false) => {
		setDraft((current) => ({
			...current,
			[field]: next
		}));
		previewRef.current?.(field, next);
		const pending = timers.current[field];
		if (pending !== void 0) window.clearTimeout(pending);
		if (immediate) commit$1(field, next);
		else timers.current[field] = window.setTimeout(() => {
			commit$1(field, next);
		}, delayRef.current);
	};
	const discard = (field) => {
		const pending = timers.current[field];
		if (pending !== void 0) {
			window.clearTimeout(pending);
			delete timers.current[field];
		}
		setDraft((current) => {
			if (!(field in current)) return current;
			const next = { ...current };
			delete next[field];
			return next;
		});
	};
	const clear = () => {
		for (const timer$1 of Object.values(timers.current)) window.clearTimeout(timer$1);
		timers.current = {};
		setDraft({});
	};
	return {
		valueOf,
		push,
		discard,
		clear,
		pending: Object.keys(draft).length > 0
	};
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\appearance\LiquidGlassPanel.module.css.mjs
const css$11 = ".LiquidGlassPanel_card{display:flex;flex-direction:column;gap:14px;padding:16px 18px;background:light-dark(color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 88%,transparent),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 78%,transparent))}.LiquidGlassPanel_cardTitle{margin:0;font-size:14px;line-height:22px;font-weight:600;color:var(--dsw-alias-label-primary)}.LiquidGlassPanel_cardDesc{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.LiquidGlassPanel_switchRow{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l2)}.LiquidGlassPanel_rowText{min-width:0}.LiquidGlassPanel_rowTitle{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.LiquidGlassPanel_rowDesc{margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.LiquidGlassPanel_controls{display:flex;flex-direction:column;gap:10px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l2)}.LiquidGlassPanel_dim{opacity:.5;pointer-events:none}.LiquidGlassPanel_materialRow{display:flex;flex-direction:column;gap:6px;padding-bottom:8px;border-bottom:1px solid var(--dsw-alias-border-l2)}.LiquidGlassPanel_materialSegmented{align-self:flex-start}.LiquidGlassPanel_transparency{display:flex;flex-direction:column;gap:2px}.LiquidGlassPanel_scaleEnds{display:flex;justify-content:space-between;margin-top:-6px;padding:0 2px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.LiquidGlassPanel_sliderRow{display:flex;flex-direction:column;gap:2px;padding:8px 0}.LiquidGlassPanel_hint{margin:2px 0 0;padding:0 2px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.LiquidGlassPanel_advancedToggle{display:inline-flex;align-items:center;align-self:flex-start;gap:6px;height:28px;margin-top:2px;padding:0 8px 0 2px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:20px;cursor:pointer}.LiquidGlassPanel_advancedToggle:hover:not(:disabled){color:var(--dsw-alias-label-primary)}.LiquidGlassPanel_advancedToggle:disabled{cursor:default}.LiquidGlassPanel_chevron{transition:transform .16s ease}.LiquidGlassPanel_chevronOpen{transform:rotate(180deg)}.LiquidGlassPanel_advancedBody{display:flex;flex-direction:column;gap:4px;padding-top:6px;border-top:1px solid var(--dsw-alias-border-l2)}.LiquidGlassPanel_surfaces{display:flex;flex-direction:column;gap:6px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l2)}.LiquidGlassPanel_surfacePills{display:flex;flex-wrap:wrap;gap:6px}.LiquidGlassPanel_pill{height:28px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-pill-radius, 999px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:26px;cursor:pointer;transition:background-color .14s ease,border-color .14s ease,color .14s ease}.LiquidGlassPanel_pill:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}.LiquidGlassPanel_pillOn{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 60%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent);color:var(--dsw-alias-label-primary)}.LiquidGlassPanel_pill:disabled{cursor:default}@media(max-width:560px){.LiquidGlassPanel_card{padding:14px}}";
const tagId$11 = "@linrx-223/dsh-LiquidGlass-ui/LiquidGlassPanel.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$11) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$11;
	tag.textContent = css$11;
	document.head.appendChild(tag);
}
var LiquidGlassPanel_default = {
	card: "LiquidGlassPanel_card",
	cardTitle: "LiquidGlassPanel_cardTitle",
	cardDesc: "LiquidGlassPanel_cardDesc",
	switchRow: "LiquidGlassPanel_switchRow",
	rowText: "LiquidGlassPanel_rowText",
	rowTitle: "LiquidGlassPanel_rowTitle",
	rowDesc: "LiquidGlassPanel_rowDesc",
	controls: "LiquidGlassPanel_controls",
	dim: "LiquidGlassPanel_dim",
	materialRow: "LiquidGlassPanel_materialRow",
	materialSegmented: "LiquidGlassPanel_materialSegmented",
	transparency: "LiquidGlassPanel_transparency",
	scaleEnds: "LiquidGlassPanel_scaleEnds",
	sliderRow: "LiquidGlassPanel_sliderRow",
	hint: "LiquidGlassPanel_hint",
	advancedToggle: "LiquidGlassPanel_advancedToggle",
	chevron: "LiquidGlassPanel_chevron",
	chevronOpen: "LiquidGlassPanel_chevronOpen",
	advancedBody: "LiquidGlassPanel_advancedBody",
	surfaces: "LiquidGlassPanel_surfaces",
	surfacePills: "LiquidGlassPanel_surfacePills",
	pill: "LiquidGlassPanel_pill",
	pillOn: "LiquidGlassPanel_pillOn"
};

//#endregion
//#region src/client/appearance/LiquidGlassPanel.tsx
const TRANSPARENCY = {
	field: "liquidGlassBase",
	title: "lgTransparencyTitle",
	desc: "lgTransparencyDesc",
	min: LG_NUMBERS.liquidGlassBase[0],
	max: LG_NUMBERS.liquidGlassBase[1],
	step: 1,
	unit: "%"
};
const ADVANCED_SLIDERS = [
	{
		field: "liquidGlassBlur",
		title: "lgBlurTitle",
		desc: "lgBlurDesc",
		min: LG_NUMBERS.liquidGlassBlur[0],
		max: LG_NUMBERS.liquidGlassBlur[1],
		step: 1,
		unit: "px"
	},
	{
		field: "liquidGlassRefractionAmount",
		title: "lgRefractionTitle",
		desc: "lgRefractionDesc",
		min: LG_NUMBERS.liquidGlassRefractionAmount[0],
		max: LG_NUMBERS.liquidGlassRefractionAmount[1],
		step: 1,
		unit: ""
	},
	{
		field: "liquidGlassRadius",
		title: "lgRadiusTitle",
		desc: "lgRadiusDesc",
		min: LG_NUMBERS.liquidGlassRadius[0],
		max: LG_NUMBERS.liquidGlassRadius[1],
		step: 1,
		unit: "px"
	},
	{
		field: "liquidGlassShadow",
		title: "lgShadowTitle",
		desc: "lgShadowDesc",
		min: LG_NUMBERS.liquidGlassShadow[0],
		max: LG_NUMBERS.liquidGlassShadow[1],
		step: 1,
		unit: "%"
	}
];
const EMPTY = {};
/** The 玻璃材质 switch order matches the reference home page: 磨砂 / 液态 / 混合. */
const MATERIAL_ORDER = [
	"frosted",
	"liquid",
	"hybrid"
];
const MATERIAL_LABEL = {
	liquid: "lgMaterialLiquid",
	frosted: "lgMaterialFrosted",
	hybrid: "lgMaterialHybrid"
};
/** Render the liquid-glass settings card. */
function LiquidGlassPanel({ liquid, setLiquid, previewLiquid, writable, onResult, resetSignal = 0, t }) {
	const [advancedOpen, setAdvancedOpen] = (0, react.useState)(false);
	const values = (0, react.useMemo)(() => liquid ?? EMPTY, [liquid]);
	const writes = useDebouncedWrites({
		values,
		persist: (field, next) => setLiquid(field, next),
		preview: (field, next) => {
			previewLiquid(field, next);
		},
		onResult
	});
	(0, react.useEffect)(() => {
		writes.clear();
	}, [resetSignal]);
	const enabled = writes.valueOf("liquidGlassEnabled", false) === true;
	const active = enabled && writable;
	const material = writes.valueOf("liquidGlassMaterial", "liquid");
	const materialOptions = MATERIAL_ORDER.map((value) => ({
		value,
		label: t(MATERIAL_LABEL[value]),
		disabled: !active
	}));
	const slider = (spec) => {
		const fallback = LG_NUMBERS[spec.field][2];
		const value = Number(writes.valueOf(spec.field, fallback));
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: LiquidGlassPanel_default.sliderRow,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSlider, {
				id: `lg-${spec.field}`,
				label: t(spec.title),
				value,
				min: spec.min,
				max: spec.max,
				step: spec.step,
				disabled: !active,
				showValue: true,
				formatValue: (next) => `${next}${spec.unit}`,
				ariaLabel: t(spec.title),
				onChange: (next) => writes.push(spec.field, next)
			}), spec.desc !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: LiquidGlassPanel_default.hint,
				children: t(spec.desc)
			}) : null]
		}, spec.field);
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassCard, {
		className: LiquidGlassPanel_default.card,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
				className: LiquidGlassPanel_default.cardTitle,
				children: t("lgTitle")
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: LiquidGlassPanel_default.cardDesc,
				children: t("lgIntro")
			})] }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: LiquidGlassPanel_default.switchRow,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: LiquidGlassPanel_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: LiquidGlassPanel_default.rowTitle,
						children: t("lgToggleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: LiquidGlassPanel_default.rowDesc,
						children: t("lgToggleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
					checked: enabled,
					disabled: !writable,
					onChange: (next) => writes.push("liquidGlassEnabled", next, true),
					label: t("lgToggleTitle")
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: enabled ? LiquidGlassPanel_default.controls : `${LiquidGlassPanel_default.controls} ${LiquidGlassPanel_default.dim}`,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: LiquidGlassPanel_default.materialRow,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: LiquidGlassPanel_default.rowTitle,
								children: t("lgMaterialTitle")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: LiquidGlassPanel_default.hint,
								children: t("lgMaterialDesc")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSegmented, {
								options: materialOptions,
								value: material,
								onChange: (next) => {
									writes.push("liquidGlassMaterial", next, true);
								},
								label: t("lgMaterialTitle"),
								className: LiquidGlassPanel_default.materialSegmented
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: LiquidGlassPanel_default.transparency,
						children: [slider(TRANSPARENCY), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: LiquidGlassPanel_default.scaleEnds,
							"aria-hidden": "true",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("lgTransparencySolid") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("lgTransparencyClear") })]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
						type: "button",
						className: LiquidGlassPanel_default.advancedToggle,
						"aria-expanded": advancedOpen,
						"aria-controls": "lg-advanced",
						disabled: !active,
						onClick: () => {
							setAdvancedOpen((open) => !open);
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("lgAdvanced") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
							className: advancedOpen ? `${LiquidGlassPanel_default.chevron} ${LiquidGlassPanel_default.chevronOpen}` : LiquidGlassPanel_default.chevron,
							width: "14",
							height: "14",
							viewBox: "0 0 16 16",
							"aria-hidden": "true",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
								d: "M4 6.5 8 10.5 12 6.5",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "1.6",
								strokeLinecap: "round",
								strokeLinejoin: "round"
							})
						})]
					}),
					advancedOpen ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						id: "lg-advanced",
						className: LiquidGlassPanel_default.advancedBody,
						children: [ADVANCED_SLIDERS.map(slider), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: LiquidGlassPanel_default.surfaces,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: LiquidGlassPanel_default.rowTitle,
									children: t("lgSurfacesTitle")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: LiquidGlassPanel_default.hint,
									children: t("lgSurfacesDesc")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: LiquidGlassPanel_default.surfacePills,
									role: "group",
									"aria-label": t("lgSurfacesTitle"),
									children: LG_SURFACES.map((surface) => {
										const on = writes.valueOf(surface.field, surface.defaultOn) === true;
										return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: on ? `${LiquidGlassPanel_default.pill} ${LiquidGlassPanel_default.pillOn}` : LiquidGlassPanel_default.pill,
											"aria-pressed": on,
											disabled: !active,
											onClick: () => {
												writes.push(surface.field, !on, true);
											},
											children: t(`lgSurface_${surface.key}`)
										}, surface.key);
									})
								})
							]
						})]
					}) : null
				]
			})
		]
	});
}

//#endregion
//#region src/client/appearance/AppearanceSection.tsx
/** Fields the footer 恢复默认 unsets (motion keeps its own switch). */
const RESET_FIELDS = [
	"accent",
	"fontFamily",
	"codeFontFamily",
	"fontScale",
	...LG_FIELDS
];
/** Whether the section's motion values match one curated preset (master switch excluded). */
function matchesMotion(section, config) {
	if (section === void 0) return false;
	return (section.motionStyle ?? DEFAULT_MOTION_STYLE) === config.motionStyle && (section.sidebarMotionStyle ?? DEFAULT_SIDEBAR_MOTION_STYLE) === config.sidebarMotionStyle && (section.sidebarMotionEnabled ?? true) === config.sidebarMotionEnabled && (section.selectionMotionEnabled ?? true) === config.selectionMotionEnabled && (section.newChatMotionEnabled ?? true) === config.newChatMotionEnabled && (section.newChatMotionStyle ?? DEFAULT_NEW_CHAT_MOTION_STYLE) === config.newChatMotionStyle && (section.settingsMotionEnabled ?? true) === config.settingsMotionEnabled;
}
const MOTION_DESC = {
	standard: "motionStandardDesc",
	soft: "motionSoftDesc",
	vivid: "motionVividDesc"
};
/**
* Render the appearance section content.
* @param props - composed slot props + injected scope actions.
* @returns the section element tree.
*/
function AppearanceSection({ t, useSettings, setField, setFields, unsetFields, previewField, setLiquid, previewLiquid, motionAvailable }) {
	const snapshot = useSettings((value) => value);
	const section = snapshot?.value;
	const writable = snapshot?.writable !== false;
	const [writeError, setWriteError] = (0, react.useState)(false);
	const [resetSignal, setResetSignal] = (0, react.useState)(0);
	const [confirmReset, setConfirmReset] = (0, react.useState)(false);
	const resetTimer = (0, react.useRef)(void 0);
	(0, react.useEffect)(() => () => {
		if (resetTimer.current !== void 0) window.clearTimeout(resetTimer.current);
	}, []);
	/** Track one immediate write's outcome (false = rejected). */
	const runWrite = (task) => {
		Promise.resolve(task).then((ok) => {
			setWriteError(ok === false);
		}).catch(() => {
			setWriteError(true);
		});
	};
	const accent = section?.accent ?? DEFAULTS.accent;
	const fontScale = section?.fontScale ?? DEFAULTS.fontScale;
	const themeValues = (0, react.useMemo)(() => ({
		accent,
		fontScale
	}), [accent, fontScale]);
	const themeWrites = useDebouncedWrites({
		values: themeValues,
		persist: setField,
		preview: previewField,
		onResult: (ok) => {
			setWriteError(!ok);
		}
	});
	const fontFamily = section?.fontFamily ?? "";
	const codeFontFamily = section?.codeFontFamily ?? "";
	const fontPreset = FONT_PRESETS.find((preset$1) => preset$1.uiFont === fontFamily && preset$1.codeFont === codeFontFamily);
	const fontOptionRows = (0, react.useMemo)(() => [...FONT_PRESETS.map((preset$1) => ({
		id: preset$1.id,
		label: t(preset$1.nameKey)
	})), {
		id: "__custom__",
		label: t("fontCustom")
	}], [t]);
	const motionOn = section?.motionEnabled ?? true;
	const activeMotion = MOTION_PRESETS.find((preset$1) => matchesMotion(section, preset$1.config))?.id;
	const motionOptions = (0, react.useMemo)(() => [
		{
			value: "standard",
			label: t("motionStandard"),
			disabled: !motionOn || !writable
		},
		{
			value: "soft",
			label: t("motionSoft"),
			disabled: !motionOn || !writable
		},
		{
			value: "vivid",
			label: t("motionVivid"),
			disabled: !motionOn || !writable
		}
	], [
		motionOn,
		writable,
		t
	]);
	const handleAccentSwatch = (hex) => {
		themeWrites.discard("accent");
		runWrite(setField("accent", hex));
	};
	const handleFontPreset = (id) => {
		if (id === "__custom__") return;
		const fields = resolveFontPreset(id);
		runWrite(setFields([["fontFamily", fields.fontFamily ?? ""], ["codeFontFamily", fields.codeFontFamily ?? ""]]));
	};
	const handleMotionStyle = (choice) => {
		if (!isMotionPresetId(choice)) return;
		const preset$1 = MOTION_PRESETS.find((entry) => entry.id === choice);
		if (preset$1 === void 0) return;
		runWrite(setFields([
			["motionEnabled", true],
			["motionStyle", preset$1.config.motionStyle],
			["sidebarMotionEnabled", preset$1.config.sidebarMotionEnabled],
			["sidebarMotionStyle", preset$1.config.sidebarMotionStyle],
			["selectionMotionEnabled", preset$1.config.selectionMotionEnabled],
			["newChatMotionEnabled", preset$1.config.newChatMotionEnabled],
			["newChatMotionStyle", preset$1.config.newChatMotionStyle],
			["settingsMotionEnabled", preset$1.config.settingsMotionEnabled]
		]));
	};
	const handleReset = () => {
		if (!confirmReset) {
			setConfirmReset(true);
			resetTimer.current = window.setTimeout(() => {
				setConfirmReset(false);
			}, 3e3);
			return;
		}
		if (resetTimer.current !== void 0) window.clearTimeout(resetTimer.current);
		setConfirmReset(false);
		themeWrites.clear();
		setResetSignal((value) => value + 1);
		runWrite(unsetFields(RESET_FIELDS));
	};
	const shownAccent = themeWrites.valueOf("accent", DEFAULTS.accent);
	const shownFontScale = themeWrites.valueOf("fontScale", DEFAULTS.fontScale);
	const activeFontPreset = FONT_PRESETS.find((preset$1) => preset$1.id === (fontPreset?.id ?? "__custom__"));
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: AppearanceSection_default.section,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
				className: AppearanceSection_default.heading,
				children: t("title")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: AppearanceSection_default.intro,
				children: t("intro")
			}),
			writeError ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: AppearanceSection_default.writeError,
				role: "alert",
				children: t("writeFailed")
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)(LiquidGlassPanel, {
				liquid: section,
				setLiquid,
				previewLiquid,
				writable,
				onResult: (ok) => {
					setWriteError(!ok);
				},
				resetSignal,
				t
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassCard, {
				className: AppearanceSection_default.card,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
						className: AppearanceSection_default.cardTitle,
						children: t("paletteTitle")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.fieldRow,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: AppearanceSection_default.fieldHead,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: AppearanceSection_default.label,
								children: t("accent")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: AppearanceSection_default.valueText,
								children: shownAccent
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: AppearanceSection_default.accentRow,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: AppearanceSection_default.swatches,
								role: "group",
								"aria-label": t("accent"),
								children: PRESETS.map((preset$1) => {
									const active = shownAccent.toLowerCase() === preset$1.accent.toLowerCase();
									return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: active ? `${AppearanceSection_default.swatch} ${AppearanceSection_default.swatchActive}` : AppearanceSection_default.swatch,
										style: { background: preset$1.accent },
										title: t(preset$1.nameKey),
										"aria-label": t(preset$1.nameKey),
										"aria-pressed": active,
										disabled: !writable,
										onClick: () => {
											handleAccentSwatch(preset$1.accent);
										}
									}, preset$1.id);
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: AppearanceSection_default.colorPick,
								title: t("accentCustom"),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "color",
									className: AppearanceSection_default.colorInput,
									value: shownAccent,
									disabled: !writable,
									"aria-label": t("accentCustom"),
									onChange: (event) => {
										themeWrites.push("accent", event.target.value);
									}
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: AppearanceSection_default.colorPickLabel,
									children: t("accentCustom")
								})]
							})]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.fieldRow,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: AppearanceSection_default.label,
								htmlFor: "appearance-fontPreset",
								children: t("fontPreset")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AppearanceSelect, {
								id: "appearance-fontPreset",
								label: t("fontPreset"),
								value: fontPreset?.id ?? "__custom__",
								disabled: !writable,
								options: fontOptionRows,
								onSelect: handleFontPreset
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: activeFontPreset !== void 0 ? t(activeFontPreset.descriptionKey) : t("fontPresetHint")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.fieldRow,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSlider, {
							id: "appearance-fontScale",
							label: t("fontScale"),
							value: shownFontScale,
							min: .9,
							max: 1.1,
							step: .05,
							disabled: !writable,
							showValue: true,
							formatValue: (value) => `×${value.toFixed(2)}`,
							ariaLabel: t("fontScale"),
							onChange: (next) => {
								themeWrites.push("fontScale", next);
							}
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: AppearanceSection_default.hint,
							children: t("fontScaleHint")
						})]
					})
				]
			}),
			motionAvailable ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassCard, {
				className: AppearanceSection_default.card,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
						className: AppearanceSection_default.cardTitle,
						children: t("motionTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: AppearanceSection_default.cardDesc,
						children: t("motionIntro")
					})] }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.switchRow,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: AppearanceSection_default.rowTitle,
							children: t("motionToggleTitle")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: AppearanceSection_default.rowDesc,
							children: t("motionToggleDesc")
						})] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
							checked: motionOn,
							disabled: !writable,
							onChange: (next) => {
								runWrite(setField("motionEnabled", next));
							},
							label: t("motionToggleTitle")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.fieldRow,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: AppearanceSection_default.label,
								children: t("motionStyleTitle")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSegmented, {
								options: motionOptions,
								value: activeMotion ?? "custom",
								onChange: handleMotionStyle,
								label: t("motionStyleTitle"),
								className: AppearanceSection_default.segmented
							}),
							activeMotion !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: t(MOTION_DESC[activeMotion])
							}) : null
						]
					})
				]
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: AppearanceSection_default.footer,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
					variant: "ghost",
					size: "sm",
					disabled: !writable,
					onClick: handleReset,
					children: confirmReset ? t("resetConfirm") : t("reset")
				})
			})
		]
	});
}

//#endregion
//#region src/client/usage.ts
/** All ranges, in display order. */
const USAGE_RANGES = [
	"year",
	"month",
	"week",
	"days3"
];
const DAY_MS = 864e5;
/** Window start (ms epoch); sessions updated at/after it count. */
function rangeStartMs(range, now) {
	switch (range) {
		case "year": return now - 365 * DAY_MS;
		case "month": return now - 30 * DAY_MS;
		case "week": return now - 7 * DAY_MS;
		case "days3": return now - 3 * DAY_MS;
	}
}
/** Zero aggregate. */
const EMPTY_USAGE = {
	sessions: 0,
	turns: 0,
	steps: 0,
	inputTokens: 0,
	outputTokens: 0,
	cacheReadTokens: 0,
	cacheWriteTokens: 0,
	llmMs: 0,
	toolMs: 0
};
const num = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
/**
* Decode one session row's projection values into a {@link SessionUsageRow}.
* @param updatedAt - the session's activity timestamp.
* @param projectionValues - the row's projectionValues map (may be undefined).
* @returns the leniently decoded row.
*/
function decodeUsageRow(updatedAt, projectionValues) {
	const usage = projectionValues?.["tokenUsage"];
	const stats = projectionValues?.["sessionStats"];
	const decodeBuckets = (value) => value === null || typeof value !== "object" ? null : {
		uncachedInputTokens: num(value.uncachedInputTokens),
		outputTokens: num(value.outputTokens),
		cacheReadTokens: num(value.cacheReadTokens),
		cacheWriteTokens: num(value.cacheWriteTokens)
	};
	const byModelRaw = usage !== null && typeof usage === "object" ? usage.byModel : void 0;
	let byModel = null;
	if (byModelRaw !== null && typeof byModelRaw === "object" && !Array.isArray(byModelRaw)) {
		byModel = {};
		for (const [modelKey, buckets] of Object.entries(byModelRaw)) {
			const decoded = decodeBuckets(buckets);
			if (decoded !== null) byModel[modelKey] = decoded;
		}
		if (Object.keys(byModel).length === 0) byModel = null;
	}
	return {
		updatedAt,
		usage: decodeBuckets(usage),
		byModel,
		stats: stats === null || typeof stats !== "object" ? null : {
			turns: num(stats.turns),
			steps: num(stats.steps),
			llmMs: num(stats.llmMs),
			toolMs: num(stats.toolMs)
		}
	};
}
/** Total provider tokens in one usage bucket (all four disjoint buckets). */
function usageTokens(usage) {
	return usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens + usage.outputTokens;
}
/**
* The row's usage slice for a model filter: the per-model buckets when a
* model key is selected, otherwise the row totals. Null when the slice is
* unavailable.
* @param row - a decoded session row.
* @param modelKey - selected model (`${provider}:${model}`) or null for all models.
* @returns the usage slice, or null.
*/
function usageOfRow(row, modelKey) {
	if (modelKey === null) return row.usage;
	return row.byModel?.[modelKey] ?? null;
}
/**
* The model keys (in first-seen order) any session reported usage for —
* the model-selector options.
* @param rows - decoded session rows.
* @returns `provider:model` keys, deduplicated in first-seen order.
*/
function usageModelKeys(rows) {
	const keys = [];
	const seen = new Set();
	for (const row of rows) {
		if (row.byModel === null) continue;
		for (const modelKey of Object.keys(row.byModel)) if (!seen.has(modelKey)) {
			seen.add(modelKey);
			keys.push(modelKey);
		}
	}
	return keys;
}
/**
* Aggregate session rows whose activity falls inside the range window.
* @param rows - decoded session rows.
* @param range - the time window.
* @param now - reference "now" (ms epoch).
* @param modelKey - optional model filter (`${provider}:${model}`); null aggregates all models.
* @returns summed figures.
*/
function aggregateUsage(rows, range, now, modelKey = null) {
	const cutoff = rangeStartMs(range, now);
	const total = { ...EMPTY_USAGE };
	for (const row of rows) {
		if (row.updatedAt < cutoff) continue;
		const usage = usageOfRow(row, modelKey);
		if (modelKey !== null && usage === null) continue;
		total.sessions += 1;
		if (row.stats !== null) {
			total.turns += row.stats.turns;
			total.steps += row.stats.steps;
			total.llmMs += row.stats.llmMs;
			total.toolMs += row.stats.toolMs;
		}
		if (usage !== null) {
			total.inputTokens += usage.uncachedInputTokens;
			total.outputTokens += usage.outputTokens;
			total.cacheReadTokens += usage.cacheReadTokens;
			total.cacheWriteTokens += usage.cacheWriteTokens;
		}
	}
	return total;
}
/**
* Bucket token totals for a range's bar chart. Adaptive granularity: 12
* monthly buckets for the year, 4 weekly for the month, daily for week/days3.
* @param rows - decoded session rows.
* @param range - the time window.
* @param now - reference "now".
* @param modelKey - optional model filter; null aggregates all models.
* @returns buckets from oldest to newest.
*/
function usageByBucket(rows, range, now, modelKey = null) {
	const cutoff = rangeStartMs(range, now);
	const count = range === "year" ? 12 : range === "month" ? 4 : range === "week" ? 7 : 3;
	const width = Math.max(1, (now - cutoff) / count);
	const buckets = new Array(count).fill(0).map((_, index) => ({
		start: cutoff + index * width,
		tokens: 0
	}));
	for (const row of rows) {
		if (row.updatedAt < cutoff) continue;
		const usage = usageOfRow(row, modelKey);
		if (usage === null) continue;
		const age = Math.max(0, now - row.updatedAt);
		const index = Math.max(0, Math.min(count - 1, count - 1 - Math.floor(age / width)));
		buckets[index].tokens += usageTokens(usage);
	}
	return buckets;
}
/** Compact token formatter (1.2K / 3.5M); locale pinned for stable width. */
const COMPACT_TOKENS = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1
});
/** Format a token count compactly (1.2K / 3.5M). */
function formatTokens(count) {
	if (!Number.isFinite(count) || count <= 0) return "0";
	return COMPACT_TOKENS.format(count);
}
/** Format a duration compactly (45s / 12m 30s / 3h 12m). */
function formatDuration(ms) {
	const seconds = Math.round(ms / 1e3);
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
	const hours = Math.floor(minutes / 60);
	return `${hours}h ${minutes % 60}m`;
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\usage\UsagePanel.module.css.mjs
const css$10 = ".UsagePanel_section{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.UsagePanel_toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px}.UsagePanel_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.UsagePanel_tabs{display:inline-flex;gap:4px;padding:4px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);background:color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 40%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 10%,transparent);width:fit-content}.UsagePanel_tab{height:26px;padding:0 13px;border:none;border-radius:999px;background:none;color:var(--dsw-alias-label-tertiary);font-size:12px;font-weight:600;line-height:26px;cursor:pointer;transition:color .2s ease,background-color .2s ease,box-shadow .2s ease}.UsagePanel_tab:hover{color:var(--dsw-alias-label-secondary)}.UsagePanel_tabActive{color:var(--dsw-alias-label-primary);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 11%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 30%,transparent),0 2px 8px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 34%,transparent)}.UsagePanel_kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.UsagePanel_kpi{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:16px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent),transparent 58%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 34%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent),0 8px 22px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 30%,transparent)}.UsagePanel_kpiLabel{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.UsagePanel_kpiValue{font-size:18px;line-height:24px;font-weight:600;color:var(--dsw-alias-label-primary)}.UsagePanel_kpiSub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.UsagePanel_breakdown{display:flex;flex-direction:column;gap:8px}.UsagePanel_breakdownLabel{font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}.UsagePanel_bars{display:flex;align-items:flex-end;gap:6px;height:90px;padding:10px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-bg-base) 78%,transparent)}.UsagePanel_barWrap{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end}.UsagePanel_bar{width:70%;min-height:2px;border-radius:4px 4px 2px 2px;background:linear-gradient(180deg,var(--dsw-alias-brand-primary),color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,var(--dsw-static-neutral-bluish-00)));opacity:.9}.UsagePanel_barLabel{font-size:10px;line-height:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;max-width:100%;text-overflow:ellipsis}.UsagePanel_top{display:flex;flex-direction:column;gap:6px}.UsagePanel_topRow{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);font-size:13px;line-height:20px}.UsagePanel_topRank{flex:none;width:20px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:12px}.UsagePanel_topTitle{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}.UsagePanel_topTokens{flex:none;font-weight:600;color:var(--dsw-alias-label-primary)}.UsagePanel_empty{padding:16px 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary)}.UsagePanel_skeleton{display:flex;flex-direction:column;gap:10px;padding:12px 0}.UsagePanel_skeletonRow{height:32px;border-radius:var(--dsu-radius, 8px);background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:UsagePanel_dsuSkeleton 1.4s ease-in-out infinite}@keyframes UsagePanel_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.UsagePanel_skeletonRow{animation:none}}@media(max-width:560px){.UsagePanel_toolbar{flex-wrap:wrap}.UsagePanel_tabs{max-width:100%}}";
const tagId$10 = "@linrx-223/dsh-LiquidGlass-ui/UsagePanel.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$10) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$10;
	tag.textContent = css$10;
	document.head.appendChild(tag);
}
var UsagePanel_default = {
	section: "UsagePanel_section",
	toolbar: "UsagePanel_toolbar",
	intro: "UsagePanel_intro",
	tabs: "UsagePanel_tabs",
	tab: "UsagePanel_tab",
	tabActive: "UsagePanel_tabActive",
	kpis: "UsagePanel_kpis",
	kpi: "UsagePanel_kpi",
	kpiLabel: "UsagePanel_kpiLabel",
	kpiValue: "UsagePanel_kpiValue",
	kpiSub: "UsagePanel_kpiSub",
	breakdown: "UsagePanel_breakdown",
	breakdownLabel: "UsagePanel_breakdownLabel",
	bars: "UsagePanel_bars",
	barWrap: "UsagePanel_barWrap",
	bar: "UsagePanel_bar",
	barLabel: "UsagePanel_barLabel",
	top: "UsagePanel_top",
	topRow: "UsagePanel_topRow",
	topRank: "UsagePanel_topRank",
	topTitle: "UsagePanel_topTitle",
	topTokens: "UsagePanel_topTokens",
	empty: "UsagePanel_empty",
	skeleton: "UsagePanel_skeleton",
	skeletonRow: "UsagePanel_skeletonRow",
	dsuSkeleton: "UsagePanel_dsuSkeleton"
};

//#endregion
//#region src/client/usage/UsagePanel.tsx
/** Locale-aware percent formatter (12.3%). */
const PERCENT = new Intl.NumberFormat(void 0, {
	style: "percent",
	maximumFractionDigits: 1
});
function bucketLabel(start$1, range) {
	const date = new Date(start$1);
	if (range === "year") return date.toLocaleDateString(void 0, { month: "short" });
	if (range === "month") return date.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric"
	});
	return date.toLocaleDateString(void 0, { weekday: "short" });
}
/** Display label for a `provider:model` key. */
const modelLabel = (modelKey) => modelKey.replace(":", " / ");
/**
* Render the usage panel content.
* @param props - sessions hook + translator.
* @returns the panel element tree.
*/
function UsagePanel({ useSessions, t }) {
	const list = useSessions((value) => value);
	const [range, setRange] = (0, react.useState)("week");
	const [modelKey, setModelKey] = (0, react.useState)(null);
	const tabsId = (0, react.useId)();
	const panelId = `${tabsId}-panel`;
	const tabId = (id) => `${tabsId}-${id}`;
	const now = Date.now();
	if (list.phase === "pending") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: UsagePanel_default.skeleton,
		"aria-busy": "true",
		"aria-label": t("loading"),
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: UsagePanel_default.skeletonRow }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: UsagePanel_default.skeletonRow }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: UsagePanel_default.skeletonRow })
		]
	});
	let modelKeys;
	let activeModel;
	let total;
	let buckets;
	let top;
	try {
		const summaries = Object.entries(list.byId);
		const rows = summaries.map(([, summary]) => decodeUsageRow(summary.updatedAt, summary.projectionValues));
		modelKeys = usageModelKeys(rows);
		activeModel = modelKey !== null && modelKeys.includes(modelKey) ? modelKey : null;
		total = aggregateUsage(rows, range, now, activeModel);
		buckets = usageByBucket(rows, range, now, activeModel);
		const cutoff = rangeStartMs(range, now);
		top = summaries.map(([id, summary]) => {
			const row = decodeUsageRow(summary.updatedAt, summary.projectionValues);
			const usage = usageOfRow(row, activeModel);
			return {
				id,
				title: summary.displayTitle,
				updatedAt: summary.updatedAt,
				tokens: usage === null ? 0 : usageTokens(usage),
				missing: activeModel !== null && usage === null
			};
		}).filter((entry) => !entry.missing && entry.updatedAt >= cutoff).sort((a, b) => b.tokens - a.tokens).slice(0, 5);
	} catch {
		return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
			className: UsagePanel_default.empty,
			role: "alert",
			children: t("error")
		});
	}
	const maxTokens = Math.max(1, ...buckets.map((bucket) => bucket.tokens));
	const hitTokens = total.cacheReadTokens + total.inputTokens;
	const hitRate = hitTokens === 0 ? 0 : total.cacheReadTokens / hitTokens;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: UsagePanel_default.section,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: UsagePanel_default.toolbar,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSegmented, {
				options: USAGE_RANGES.map((id) => ({
					value: id,
					label: t(`range.${id}`)
				})),
				value: range,
				onChange: setRange,
				label: t("rangeAria"),
				idOf: tabId,
				panelId
			}), modelKeys.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
				label: t("model.all"),
				value: activeModel ?? "",
				options: [{
					id: "",
					label: t("model.all")
				}, ...modelKeys.map((key) => ({
					id: key,
					label: modelLabel(key)
				}))],
				onChange: (id) => {
					setModelKey(id === "" ? null : id);
				}
			})]
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			id: panelId,
			role: "tabpanel",
			"aria-labelledby": tabId(range),
			children: total.sessions === 0 && total.inputTokens === 0 && total.outputTokens === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: UsagePanel_default.empty,
				children: t("empty")
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: UsagePanel_default.kpis,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: UsagePanel_default.kpi,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.kpiLabel,
								children: t("kpi.total")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.kpiValue,
								children: formatTokens(total.inputTokens + total.outputTokens + total.cacheReadTokens + total.cacheWriteTokens)
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: UsagePanel_default.kpi,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiLabel,
									children: t("kpi.input")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiValue,
									children: formatTokens(total.inputTokens)
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: UsagePanel_default.kpiSub,
									children: [
										formatTokens(total.cacheWriteTokens),
										" ",
										t("kpi.write")
									]
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: UsagePanel_default.kpi,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.kpiLabel,
								children: t("kpi.output")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.kpiValue,
								children: formatTokens(total.outputTokens)
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: UsagePanel_default.kpi,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiLabel,
									children: t("kpi.cache")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiValue,
									children: formatTokens(total.cacheReadTokens)
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: UsagePanel_default.kpiSub,
									children: [
										t("kpi.cacheRate"),
										" ",
										PERCENT.format(hitRate)
									]
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: UsagePanel_default.kpi,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiLabel,
									children: t("kpi.time")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiValue,
									children: formatDuration(total.llmMs)
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: UsagePanel_default.kpiSub,
									children: [
										formatDuration(total.toolMs),
										" ",
										t("kpi.tool")
									]
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: UsagePanel_default.kpi,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiLabel,
									children: t("kpi.sessions")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: UsagePanel_default.kpiValue,
									children: total.sessions
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: UsagePanel_default.kpiSub,
									children: [
										t("kpi.steps"),
										" ",
										total.steps
									]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: UsagePanel_default.breakdown,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: UsagePanel_default.breakdownLabel,
						children: t("breakdown")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: UsagePanel_default.bars,
						children: buckets.map((bucket) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: UsagePanel_default.barWrap,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: UsagePanel_default.bar,
								role: "img",
								"aria-label": `${bucketLabel(bucket.start, range)}: ${formatTokens(bucket.tokens)}`,
								title: formatTokens(bucket.tokens),
								style: { height: `${Math.max(2, Math.round(bucket.tokens / maxTokens * 100))}%` }
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.barLabel,
								children: bucketLabel(bucket.start, range)
							})]
						}, bucket.start))
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: UsagePanel_default.top,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: UsagePanel_default.breakdownLabel,
						children: t("topSessions")
					}), top.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: UsagePanel_default.empty,
						children: t("topEmpty")
					}) : top.map((entry, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: UsagePanel_default.topRow,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.topRank,
								children: index + 1
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.topTitle,
								children: entry.title
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: UsagePanel_default.topTokens,
								children: formatTokens(entry.tokens)
							})
						]
					}, entry.id))]
				})
			] })
		})]
	});
}

//#endregion
//#region src/client/usage/UsageSection.tsx
/**
* Render the usage section content.
* @param props - composed slot props + injected sessions hook.
* @returns the section element tree.
*/
function UsageSection({ t, useSessions }) {
	const translator = t;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
		className: UsagePanel_default.intro,
		children: translator("intro")
	}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(UsagePanel, {
		useSessions,
		t: translator
	})] });
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\usage\UsageOverlay.module.css.mjs
const css$9 = ".UsageOverlay_backdrop{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:32px;background:var(--dsw-alias-bg-mask-1)}.UsageOverlay_panel{width:min(680px,100%);max-height:calc(100vh - 64px);display:flex;flex-direction:column;border-radius:16px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-shadow-lv3);overflow:hidden}.UsageOverlay_header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid var(--dsw-alias-border-l2)}.UsageOverlay_title{margin:0;font-size:15px;line-height:22px;font-weight:600}.UsageOverlay_close{flex:none;width:28px;height:28px;border:none;border-radius:7px;background:none;color:var(--dsw-alias-label-secondary);font-size:16px;line-height:28px;cursor:pointer}.UsageOverlay_close:hover{background:var(--dsw-alias-interactive-bg-hover)}.UsageOverlay_body{padding:16px 18px 18px;overflow-y:auto}";
const tagId$9 = "@linrx-223/dsh-LiquidGlass-ui/UsageOverlay.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$9) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$9;
	tag.textContent = css$9;
	document.head.appendChild(tag);
}
var UsageOverlay_default = {
	backdrop: "UsageOverlay_backdrop",
	panel: "UsageOverlay_panel",
	header: "UsageOverlay_header",
	title: "UsageOverlay_title",
	close: "UsageOverlay_close",
	body: "UsageOverlay_body"
};

//#endregion
//#region src/client/usage/UsageOverlay.tsx
/** Focusable descendants of the panel (the modal's focus trap cycle). */
const FOCUSABLE = "button, [href], input, select, textarea, [tabindex]:not([tabindex=\"-1\"])";
/**
* Render the usage overlay (null while hidden; Esc / backdrop / close hides it).
* @param props - composed slot props + injected hooks.
* @returns the overlay element tree, or null.
*/
function UsageOverlay({ t, useSessions, useUsageVisible }) {
	const visible = useUsageVisible((value) => value);
	const panelRef = (0, react.useRef)(null);
	(0, react.useEffect)(() => {
		if (!visible) return;
		const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		panelRef.current?.focus();
		const onKeyDown = (event) => {
			if (event.key === "Escape") {
				usageOverlay.close();
				return;
			}
			if (event.key !== "Tab") return;
			const panel$1 = panelRef.current;
			if (panel$1 === null) return;
			const nodes = [...panel$1.querySelectorAll(FOCUSABLE)].filter((node) => !node.hasAttribute("disabled"));
			if (nodes.length === 0) {
				event.preventDefault();
				panel$1.focus();
				return;
			}
			const first = nodes[0];
			const last = nodes[nodes.length - 1];
			if (event.shiftKey && (document.activeElement === first || document.activeElement === panel$1)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			previous?.focus?.();
		};
	}, [visible]);
	if (!visible) return null;
	const translator = t;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		className: UsageOverlay_default.backdrop,
		role: "presentation",
		onClick: () => usageOverlay.close(),
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			ref: panelRef,
			className: UsageOverlay_default.panel,
			role: "dialog",
			"aria-modal": "true",
			"aria-label": translator("title"),
			tabIndex: -1,
			onClick: (event) => event.stopPropagation(),
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
				className: UsageOverlay_default.header,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
					className: UsageOverlay_default.title,
					children: translator("title")
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: UsageOverlay_default.close,
					"aria-label": translator("close"),
					onClick: () => usageOverlay.close(),
					children: "×"
				})]
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: UsageOverlay_default.body,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(UsagePanel, {
					useSessions,
					t: translator
				})
			})]
		})
	});
}

//#endregion
//#region src/client/marketplace/marketplace-locales.ts
/** Locale dictionaries for the plugin marketplace tab. */
/** Dictionary namespace owned by the marketplace surface. */
const MARKETPLACE_NS = "ui-custom.marketplace";
/** Simplified Chinese copy. */
const zh$3 = {
	tab: "插件市场",
	title: "插件市场",
	intro: "从 GitHub 发现并安装 DSH 第三方插件（DeepSeek 内置包已在 roster 中，不在此列出）。市场默认自动发现带 dsh-plugin 主题的 GitHub 插件仓库（按星标排序）；也可以在 marketplaceUrl 里配置你的清单地址，或直接填写 GitHub 仓库地址——仓库没有 marketplace.json 时会自动读取其信息生成条目。点击「安装」复制安装配置到剪贴板，粘贴到 profile 补丁文件后即自动生效（无需重启）。",
	refresh: "刷新",
	refreshing: "刷新中…",
	empty: "暂无插件。可以在 marketplaceUrl 里填写 GitHub 仓库地址（自动探测 marketplace.json，缺失时读取仓库信息），或发布 marketplace.json 清单。",
	loading: "正在加载插件清单…",
	installed: "已安装",
	install: "安装",
	copied: "已复制，请粘贴到补丁文件",
	copyFailed: "复制失败，请手动选择下方配置复制",
	installYaml: "安装配置（可手动复制）",
	source: "来源",
	"source.bundled": "内置清单",
	"source.remote": "GitHub",
	openOnGitHub: "在 GitHub 打开",
	installHint: "把复制的 YAML 追加到 ~/.dsh/profiles/web/cordis.patch.yml（该文件被实时监听，保存即生效）。",
	error: "清单加载失败",
	errorHint: "无法从任何配置的地址加载插件清单。请检查插件配置里的 marketplaceUrl：支持多个地址（用逗号或换行分隔），也可以直接填写 GitHub 仓库地址（自动探测 marketplace.json，缺失时读取仓库信息）；确认后重新点击刷新。",
	errorNetwork: "网络错误",
	errorHttp: "HTTP 错误",
	errorInvalid: "清单格式无效",
	total: "GitHub 插件总数",
	sort: "排序",
	"sort.stars": "按星标",
	"sort.date": "按发布日期",
	limit: "显示数量",
	limitOption: "{n} 个",
	sourceLabel: "来源：",
	totalLabel: "GitHub 插件总数：",
	more: "更多",
	"menu.githubDesc": "在浏览器中打开仓库",
	"menu.copyPackage": "复制包名",
	"menu.copyPackageDesc": "复制 npm 包名，便于手动配置",
	copiedPackage: "包名已复制",
	copyPackageFailed: "包名复制失败"
};
/** English copy. */
const en$3 = {
	tab: "Marketplace",
	title: "Plugin Marketplace",
	intro: "Discover and install third-party DSH plugins from GitHub (DeepSeek built-ins already ship in the roster and are not listed here). The market auto-discovers GitHub plugin repos tagged with the dsh-plugin topic (sorted by stars); you can also point marketplaceUrl at your own manifest, or paste a plain GitHub repo URL — a repo without marketplace.json is resolved from its repo metadata automatically. Click Install to copy the install snippet; paste it into the profile patch file and it applies live (no restart).",
	refresh: "Refresh",
	refreshing: "Refreshing…",
	empty: "No plugins yet. Put a GitHub repo URL in marketplaceUrl (its marketplace.json is probed, falling back to the repo metadata), or publish a marketplace.json manifest.",
	loading: "Loading the plugin catalog…",
	installed: "Installed",
	install: "Install",
	copied: "Copied — paste into the patch file",
	copyFailed: "Copy failed — select the config below to copy it manually",
	installYaml: "Install config (select to copy)",
	source: "Source",
	"source.bundled": "Bundled catalog",
	"source.remote": "GitHub",
	openOnGitHub: "Open on GitHub",
	installHint: "Append the copied YAML to ~/.dsh/profiles/web/cordis.patch.yml (the file is watched; saving applies it live).",
	error: "Catalog failed to load",
	errorHint: "None of the configured sources produced a catalog. Check marketplaceUrl in the plugin config: multiple addresses are supported (comma or newline separated), and a plain GitHub repo URL is probed for marketplace.json, falling back to the repo metadata. Fix it, then refresh again.",
	errorNetwork: "Network error",
	errorHttp: "HTTP error",
	errorInvalid: "Invalid manifest",
	total: "GitHub plugins total",
	sort: "Sort",
	"sort.stars": "By stars",
	"sort.date": "By publish date",
	limit: "Show count",
	limitOption: "{n} items",
	sourceLabel: "Source: ",
	totalLabel: "GitHub plugins total: ",
	more: "More",
	"menu.githubDesc": "Open the repository in your browser",
	"menu.copyPackage": "Copy package name",
	"menu.copyPackageDesc": "Copy the npm package name for manual setup",
	copiedPackage: "Package name copied",
	copyPackageFailed: "Could not copy the package name"
};

//#endregion
//#region src/client/marketplace/manifest.ts
/** Build the install snippet for one package. */
function installSnippet(id, pkg) {
	return [
		"- insert:",
		`    - id: ${id}`,
		`      name: '${pkg}'`
	].join("\n");
}
/**
* The bundled catalog: empty by design. Built-ins ship in the roster already;
* third-party plugins arrive through the configured sources and the GitHub
* discovery search (see deriveMarketplaceSources / discoverGitHubPlugins).
*/
const BUNDLED_MARKETPLACE = [];
/**
* Default remote manifest URL (GitHub raw; CORS-open). Points at the
* deepseek-harness `master` branch — the repo's default branch — where the
* manifest lives once published. A profile without an explicit
* `marketplaceUrl` shows this source's failure in the UI (instead of silently
* rendering an empty market), so the missing manifest is diagnosable.
*/
const DEFAULT_MARKETPLACE_URL = "https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/master/packages/client/ui-custom/marketplace.json";
/** GitHub REST API base (CORS-open; used for repo fallback + discovery). */
const GITHUB_API = "https://api.github.com";
/** Raw-manifest candidates for a GitHub repo on the usual default branches. */
const DEFAULT_BRANCHES = ["main", "master"];
/** Derive raw-manifest URL(s) from a GitHub repo path (`owner/repo`). */
function githubRepoRawCandidates(owner, repo) {
	const clean = repo.replace(/\.git$/, "").replace(/\/+$/, "");
	return DEFAULT_BRANCHES.map((branch) => `https://raw.githubusercontent.com/${owner}/${clean}/${branch}/marketplace.json`);
}
/**
* Normalize a `marketplaceUrl` settings value into a flat list of sources.
* Pure: no DOM, no fetch.
*
* Accepted shapes, separated by commas / semicolons / whitespace / newlines
* (both ASCII and full-width separators):
*   - a raw manifest URL (`https://raw.githubusercontent.com/…/marketplace.json`)
*     or any other http(s) URL — a manifest source used as-is;
*   - a GitHub repo URL (`https://github.com/owner/repo`) — a repo source,
*     probed for its `marketplace.json` on `main` then `master`, then resolved
*     from GitHub metadata;
*   - a GitHub blob URL (`…/blob/<branch>/<path>`) — mapped to the raw URL.
*
* Unknown or malformed entries are dropped; duplicates are removed (first
* occurrence wins).
* @param setting - the raw marketplaceUrl setting ('' / undefined → no sources).
* @returns sources, in configured order.
*/
function deriveMarketplaceSources(setting) {
	const out = [];
	const seen = new Set();
	const push = (source) => {
		if (seen.has(source.label)) return;
		seen.add(source.label);
		out.push(source);
	};
	if (typeof setting !== "string" || setting.trim() === "") return out;
	const parts = setting.split(/[\s,;，；]+/).map((part) => part.trim()).filter((part) => part !== "");
	for (const part of parts) {
		const blob = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s]+)\/([^/\s]+?)\/blob\/([^/\s]+)\/(.+)$/.exec(part);
		if (blob !== null && blob[1] !== void 0 && blob[2] !== void 0 && blob[3] !== void 0 && blob[4] !== void 0) {
			push({
				kind: "manifest",
				url: `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}/${blob[3]}/${blob[4]}`,
				label: part
			});
			continue;
		}
		const repo = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s]+)\/([^/\s]+?)(?:\/.*)?$/.exec(part);
		if (repo !== null && repo[1] !== void 0 && repo[2] !== void 0) {
			push({
				kind: "repo",
				owner: repo[1],
				repo: repo[2],
				probes: githubRepoRawCandidates(repo[1], repo[2]),
				label: `github.com/${repo[1]}/${repo[2]}`
			});
			continue;
		}
		if (/^https?:\/\//.test(part)) push({
			kind: "manifest",
			url: part,
			label: part
		});
	}
	return out;
}
/** Validate a raw manifest payload leniently. */
function parseMarketplaceManifest(value) {
	if (!Array.isArray(value) || value.length === 0) return null;
	const entries = [];
	for (const raw of value) {
		if (typeof raw !== "object" || raw === null) continue;
		const entry = raw;
		if (typeof entry.id !== "string" || typeof entry.package !== "string") continue;
		if (typeof entry.name !== "string" || typeof entry.description !== "string") continue;
		entries.push({
			id: entry.id,
			package: entry.package,
			name: entry.name,
			description: entry.description,
			repoUrl: typeof entry.repoUrl === "string" ? entry.repoUrl : "",
			installYaml: typeof entry.installYaml === "string" ? entry.installYaml : installSnippet(entry.id, entry.package)
		});
	}
	return entries.length === 0 ? null : entries;
}
/** Fetch one manifest URL and classify the outcome. */
async function fetchMarketplaceManifest(url) {
	let response;
	try {
		response = await fetch(url, { headers: { Accept: "application/json" } });
	} catch {
		return {
			ok: false,
			failure: { code: "network" }
		};
	}
	if (!response.ok) return {
		ok: false,
		failure: {
			code: "http",
			status: response.status
		}
	};
	let payload;
	try {
		payload = await response.json();
	} catch {
		return {
			ok: false,
			failure: { code: "invalid" }
		};
	}
	const entries = parseMarketplaceManifest(payload);
	if (entries === null) return {
		ok: false,
		failure: { code: "invalid" }
	};
	return {
		ok: true,
		entries
	};
}
/** One entry built from a GitHub repo, with a best-effort package name. */
function repoEntry(owner, repo, packageName, description, htmlUrl, stars, createdAt) {
	const clean = repo.replace(/\.git$/, "").replace(/\/+$/, "");
	const pkg = packageName !== "" ? packageName : `@${owner}/${clean}`;
	return {
		id: clean,
		package: pkg,
		name: `${owner}/${clean}`,
		description,
		repoUrl: htmlUrl,
		installYaml: installSnippet(clean, pkg),
		...stars !== void 0 ? { stars } : {},
		...createdAt !== void 0 ? { createdAt } : {}
	};
}
/**
* Resolve a GitHub repo into a marketplace entry from its metadata: the repos
* endpoint provides the description, and the contents endpoint provides the
* real npm package name (best-effort — a missing package.json degrades to
* `@owner/repo`). Fails only when the repo itself is unreachable.
* @param owner - the repo owner.
* @param repo - the repo name.
* @returns one entry, or a categorized failure.
*/
async function fetchRepoEntry(owner, repo) {
	const clean = repo.replace(/\.git$/, "").replace(/\/+$/, "");
	let metadata;
	try {
		const response = await fetch(`${GITHUB_API}/repos/${owner}/${clean}`, { headers: { Accept: "application/vnd.github+json" } });
		if (!response.ok) return {
			ok: false,
			failure: {
				code: "http",
				status: response.status
			}
		};
		metadata = await response.json();
	} catch {
		return {
			ok: false,
			failure: { code: "network" }
		};
	}
	let packageName = "";
	try {
		const response = await fetch(`${GITHUB_API}/repos/${owner}/${clean}/contents/package.json`, { headers: { Accept: "application/vnd.github+json" } });
		if (response.ok) {
			const payload = await response.json();
			if (typeof payload.content === "string") {
				const text = atob(payload.content.replace(/\s/g, ""));
				const manifest = JSON.parse(text);
				if (typeof manifest.name === "string" && manifest.name !== "") packageName = manifest.name;
			}
		}
	} catch {}
	return {
		ok: true,
		entries: [repoEntry(owner, clean, packageName, metadata.description ?? "", metadata.html_url ?? `https://github.com/${owner}/${clean}`, typeof metadata.stargazers_count === "number" ? metadata.stargazers_count : void 0, typeof metadata.created_at === "string" ? metadata.created_at : void 0)]
	};
}
/** The GitHub search query for the auto-discovery source (dsh-plugin topic + dsh- name). */
const DISCOVERY_QUERY = "topic:dsh-plugin dsh- in:name";
/**
* Repo names (lowercase) that are index / aggregator / docs pages rather than
* installable plugins. The name check also drops every `awesome` list (the
* GitHub query cannot reliably exclude them). Explicitly configured sources
* (manifest entries / repo URLs) are never filtered.
*/
const DISCOVERY_EXCLUDED_NAMES = new Set([
	"dsh-hub",
	"dsh-suite",
	"dsh-recommend",
	"dsh-plugin-marketplace",
	"dsh-plugin-hub",
	"dsh-handbook",
	"dsh-market"
]);
/** Whether a discovered repo name should be skipped (index/aggregator repos). */
function isExcludedDiscoveryRepo(name) {
	const lower = name.toLowerCase();
	if (lower.includes("awesome")) return true;
	return DISCOVERY_EXCLUDED_NAMES.has(lower);
}
/**
* Auto-discover third-party plugins from GitHub: repos tagged with the
* `dsh-plugin` topic and a `dsh-` name prefix. The GitHub search sorts
* natively by stars or by recency (`updated`); for the `date` mode the page is
* re-sorted by the repo's publish date (`created_at`, newest first) before the
* limit is applied. The response's `total_count` rides along so the tab can
* show how many plugins exist on GitHub. Classified failures keep the UI
* honest (network / HTTP status / invalid shape).
* @param sort - 'stars' (default) or 'date' (publish date, recent first).
* @param limit - how many entries to return (clamped to 1–100).
* @returns discovered entries + the GitHub total, or a categorized failure.
*/
async function discoverGitHubPlugins(sort, limit) {
	const count = Math.min(100, Math.max(1, Math.round(limit)));
	const order = sort === "date" ? "updated" : "stars";
	const url = `${GITHUB_API}/search/repositories?q=${encodeURIComponent(DISCOVERY_QUERY)}&sort=${order}&order=desc&per_page=${count}`;
	let response;
	try {
		response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
	} catch {
		return {
			ok: false,
			failure: { code: "network" }
		};
	}
	if (!response.ok) return {
		ok: false,
		failure: {
			code: "http",
			status: response.status
		}
	};
	let payload;
	try {
		payload = await response.json();
	} catch {
		return {
			ok: false,
			failure: { code: "invalid" }
		};
	}
	if (!Array.isArray(payload.items)) return {
		ok: false,
		failure: { code: "invalid" }
	};
	const total = typeof payload.total_count === "number" && Number.isFinite(payload.total_count) ? payload.total_count : 0;
	const items = payload.items.filter((raw) => typeof raw === "object" && raw !== null);
	if (sort === "date") items.sort((a, b) => (typeof b.created_at === "string" ? b.created_at : "").localeCompare(typeof a.created_at === "string" ? a.created_at : ""));
	const entries = [];
	for (const item of items.slice(0, count)) {
		const fullName = typeof item.full_name === "string" ? item.full_name : "";
		const name = typeof item.name === "string" ? item.name : "";
		if (fullName === "" || name === "") continue;
		if (isExcludedDiscoveryRepo(name)) continue;
		const separator = fullName.indexOf("/");
		const owner = separator > 0 ? fullName.slice(0, separator) : "";
		if (owner === "") continue;
		entries.push(repoEntry(owner, name, "", typeof item.description === "string" ? item.description : "", typeof item.html_url === "string" ? item.html_url : `https://github.com/${fullName}`, typeof item.stargazers_count === "number" ? item.stargazers_count : void 0, typeof item.created_at === "string" ? item.created_at : void 0));
	}
	if (entries.length === 0) return {
		ok: false,
		failure: { code: "invalid" }
	};
	return {
		ok: true,
		entries,
		total
	};
}
/** A `github.com/owner/repo` URL (the repo root form, trailing path ignored). */
const GITHUB_REPO_URL = /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s]+?)(?:\/|$)/;
/** Cap on metadata-enrichment calls per refresh (GitHub API rate-limit courtesy). */
const ENRICH_LIMIT = 8;
/**
* Best-effort: fill in `stars` / `createdAt` for entries that came from a
* plain manifest (they carry a repo URL but no sort metadata), so the whole
* merged list can be sorted by stars or by publish date. Entries already
* carrying metadata (repo sources / discovery) and non-repo URLs are skipped;
* failures are silent — the entry just sorts to the end.
* @param entries - the merged entry list (mutated in place).
*/
async function enrichEntryMetadata(entries) {
	const targets = entries.filter((entry) => entry.stars === void 0 && entry.createdAt === void 0 && GITHUB_REPO_URL.test(entry.repoUrl)).slice(0, ENRICH_LIMIT);
	await Promise.allSettled(targets.map(async (entry) => {
		const match = GITHUB_REPO_URL.exec(entry.repoUrl);
		if (match === null || match[1] === void 0 || match[2] === void 0) return;
		try {
			const response = await fetch(`${GITHUB_API}/repos/${match[1]}/${match[2]}`, { headers: { Accept: "application/vnd.github+json" } });
			if (!response.ok) return;
			const meta = await response.json();
			if (typeof meta.stargazers_count === "number") entry.stars = meta.stargazers_count;
			if (typeof meta.created_at === "string") entry.createdAt = meta.created_at;
		} catch {}
	}));
}

//#endregion
//#region src/client/marketplace/controller.ts
/** Resolve one configured source into entries (repo sources probe then fall back). */
async function resolveSource(source) {
	if (source.kind === "manifest") return fetchMarketplaceManifest(source.url);
	for (const url of source.probes) {
		const result = await fetchMarketplaceManifest(url);
		if (result.ok) return result;
	}
	return fetchRepoEntry(source.owner, source.repo);
}
/** Merge entry lists, deduping by id (first occurrence wins). */
function mergeEntries(target, extra) {
	const seen = new Set(target.map((entry) => entry.id));
	for (const entry of extra) {
		if (seen.has(entry.id)) continue;
		seen.add(entry.id);
		target.push(entry);
	}
}
/** Bridges the catalog + inventory + clipboard onto the tab. */
var MarketplaceController = class {
	store;
	/**
	* @param listInstalled - resolves installed npm package names (Host inventory).
	* @param getSources - resolves the configured sources at refresh time (read
	*   lazily so a late-resolving settings scope is picked up).
	* @param getDiscoverGitHub - whether GitHub auto-discovery is enabled.
	* @param getSort - the discovery sort ('stars' | 'date').
	* @param getLimit - how many discovered entries to show.
	*/
	constructor(listInstalled, getSources, getDiscoverGitHub, getSort, getLimit) {
		this.listInstalled = listInstalled;
		this.getSources = getSources;
		this.getDiscoverGitHub = getDiscoverGitHub;
		this.getSort = getSort;
		this.getLimit = getLimit;
		this.store = createSnapshotStore({
			entries: BUNDLED_MARKETPLACE,
			source: "bundled",
			installed: new Set(),
			copiedId: null,
			copyFailedId: null,
			loading: true,
			refreshing: false,
			error: null,
			discoveredTotal: null,
			sort: "stars",
			limit: 30
		});
		this.refreshInstalled();
		this.refreshRemote();
	}
	/** Fetch every source, merge the results, then merge GitHub discovery. */
	async refreshRemote() {
		const sources = this.getSources();
		const discover = this.getDiscoverGitHub();
		const sort = this.getSort();
		const limit = this.getLimit();
		this.store.update((state$1) => {
			state$1.refreshing = true;
			state$1.error = null;
			state$1.sort = sort;
			state$1.limit = limit;
		});
		const settled = await Promise.allSettled(sources.map((source) => resolveSource(source)));
		const merged = [];
		const attempts = [];
		for (let index = 0; index < settled.length; index += 1) {
			const source = sources[index];
			const result = settled[index];
			if (source === void 0 || result === void 0) continue;
			if (result.status === "fulfilled" && result.value.ok) mergeEntries(merged, result.value.entries);
			else if (result.status === "fulfilled" && !result.value.ok) attempts.push({
				url: source.label,
				failure: result.value.failure
			});
			else attempts.push({
				url: source.label,
				failure: { code: "network" }
			});
		}
		let discoveryFailure = null;
		let discoveredTotal = null;
		if (discover) {
			const result = await discoverGitHubPlugins(sort, limit);
			if (result.ok) {
				mergeEntries(merged, result.entries);
				discoveredTotal = result.total;
			} else discoveryFailure = result.failure;
		}
		await enrichEntryMetadata(merged);
		if (sort === "stars") merged.sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0) || a.name.localeCompare(b.name));
		else merged.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "") || a.name.localeCompare(b.name));
		this.store.update((state$1) => {
			state$1.entries = merged.length > 0 ? merged : BUNDLED_MARKETPLACE;
			state$1.source = merged.length > 0 ? "remote" : "bundled";
			state$1.refreshing = false;
			state$1.loading = false;
			state$1.discoveredTotal = discoveredTotal;
			if (merged.length === 0) {
				if (discoveryFailure !== null) attempts.push({
					url: "GitHub 发现 (topic:dsh-plugin)",
					failure: discoveryFailure
				});
				state$1.error = attempts.length > 0 ? { attempts } : null;
			} else state$1.error = null;
		});
	}
	/** Re-project the Host inventory's installed package names. */
	async refreshInstalled() {
		const installed = new Set(await this.listInstalled());
		this.store.update((state$1) => {
			state$1.installed = installed;
		});
	}
	/** Refresh both the catalog and the installed projection (the tab's button + config sync). */
	refresh() {
		this.refreshRemote();
		this.refreshInstalled();
	}
	/** One-click install: copy the insert YAML to the clipboard (paste into the watched profile patch). */
	async install(entry) {
		let copied = true;
		try {
			await navigator.clipboard.writeText(entry.installYaml);
		} catch {
			copied = false;
		}
		this.store.update((state$1) => {
			state$1.copiedId = copied ? entry.id : null;
			state$1.copyFailedId = copied ? null : entry.id;
		});
		this.refreshInstalled();
		return copied;
	}
	/** Wire the controller: expose the tab face. */
	mount() {
		return {
			hooks: { marketplace: this.store },
			install: (entry) => this.install(entry),
			refresh: () => this.refresh()
		};
	}
};

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\controls\ActionMenu.module.css.mjs
const css$8 = ".ActionMenu_trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:28px;padding:0 11px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 9%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 36%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);font:inherit;font-size:12px;line-height:26px;color:var(--dsw-alias-label-secondary);cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease,transform .12s ease}.ActionMenu_trigger:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 30%,transparent)}.ActionMenu_trigger:active:not(:disabled){transform:scale(.96)}.ActionMenu_trigger:disabled{cursor:default;opacity:.5}.ActionMenu_iconOnly{width:28px;padding:0}.ActionMenu_glyph{flex:none;display:inline-flex;width:16px;height:16px}.ActionMenu_glyph svg{width:100%;height:100%;fill:currentColor}.ActionMenu_text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ActionMenu_action{display:flex;flex-direction:column;gap:1px;min-width:200px;max-width:260px}.ActionMenu_actionLabel{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:18px;color:var(--dsw-alias-label-primary)}.ActionMenu_actionDesc{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}@media(max-width:560px){.ActionMenu_trigger{max-width:100%}}";
const tagId$8 = "@linrx-223/dsh-LiquidGlass-ui/ActionMenu.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$8) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$8;
	tag.textContent = css$8;
	document.head.appendChild(tag);
}
var ActionMenu_default = {
	trigger: "ActionMenu_trigger",
	iconOnly: "ActionMenu_iconOnly",
	glyph: "ActionMenu_glyph",
	text: "ActionMenu_text",
	action: "ActionMenu_action",
	actionLabel: "ActionMenu_actionLabel",
	actionDesc: "ActionMenu_actionDesc"
};

//#endregion
//#region src/client/controls/ActionMenu.tsx
/**
* Render an action trigger + its host menu.
* @param props - rows, selection callback and trigger styling.
* @returns the trigger wired to the menu card.
*/
function DshActionMenu({ label, items, onSelect, align = "end", disabled = false, text, className }) {
	const [open, setOpen] = (0, react.useState)(false);
	const labelNode = (item) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
		className: ActionMenu_default.action,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: ActionMenu_default.actionLabel,
			children: item.label
		}), item.description !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: ActionMenu_default.actionDesc,
			children: item.description
		}) : null]
	});
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.Menu, {
		open,
		onClose: () => {
			setOpen(false);
		},
		items: items.map((item) => ({
			id: item.id,
			label: labelNode(item),
			icon: item.icon,
			danger: item.danger,
			disabled: item.disabled
		})),
		onSelect: (id) => {
			setOpen(false);
			onSelect(id);
		},
		align,
		portal: true,
		className,
		anchor: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
			type: "button",
			className: text === void 0 ? `${ActionMenu_default.trigger} ${ActionMenu_default.iconOnly}` : ActionMenu_default.trigger,
			"aria-label": label,
			"aria-haspopup": "menu",
			"aria-expanded": open,
			title: label,
			disabled,
			onClick: () => {
				setOpen((current) => !current);
			},
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: ActionMenu_default.glyph,
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 16 16",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
							cx: "3",
							cy: "8",
							r: "1.4"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
							cx: "8",
							cy: "8",
							r: "1.4"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
							cx: "13",
							cy: "8",
							r: "1.4"
						})
					]
				})
			}), text !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: ActionMenu_default.text,
				children: text
			}) : null]
		})
	});
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\marketplace\MarketplaceTab.module.css.mjs
const css$7 = ".MarketplaceTab_section{display:flex;flex-direction:column;gap:12px}.MarketplaceTab_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.MarketplaceTab_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px}.MarketplaceTab_source{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_toolbarRight{display:flex;align-items:center;gap:8px}.MarketplaceTab_refresh{height:28px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:28px;cursor:pointer}.MarketplaceTab_refresh:hover{background:var(--dsw-alias-interactive-bg-hover)}.MarketplaceTab_list{display:flex;flex-direction:column;gap:10px}.MarketplaceTab_card{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border-radius:18px}.MarketplaceTab_body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}.MarketplaceTab_nameRow{display:flex;align-items:center;gap:8px}.MarketplaceTab_name{font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}.MarketplaceTab_badge{flex:none;padding:1px 8px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 34%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 14%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent);font-size:11px;line-height:18px;color:var(--dsw-alias-state-success-primary)}.MarketplaceTab_pkg{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_description{font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_menuGlyph{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.MarketplaceTab_actions{flex:none;display:flex;flex-direction:column;align-items:stretch;gap:6px}.MarketplaceTab_install{height:28px;padding:0 14px;border:none;border-radius:7px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:12px;line-height:28px;cursor:pointer}.MarketplaceTab_install:hover{background:var(--dsw-alias-button-primary-hover)}.MarketplaceTab_installInstalled{background:none;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-state-success-primary);cursor:default}.MarketplaceTab_copied{color:var(--dsw-alias-state-success-primary)}.MarketplaceTab_error{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border:1px solid var(--dsw-alias-state-warn-primary);border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent)}.MarketplaceTab_errorTitle{margin:0;font-size:13px;line-height:20px;font-weight:600;color:var(--dsw-alias-state-warn-primary)}.MarketplaceTab_errorHint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_errorList{margin:2px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px}.MarketplaceTab_errorItem{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:11px;line-height:16px}.MarketplaceTab_errorUrl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_errorCode{flex:none;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_installFallback{display:flex;flex-direction:column;gap:4px}.MarketplaceTab_copyFailed{color:var(--dsw-alias-state-warn-primary)}.MarketplaceTab_installYaml{box-sizing:border-box;width:100%;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code, monospace);font-size:11px;line-height:16px;resize:vertical}.MarketplaceTab_skeleton{display:flex;flex-direction:column;gap:10px}.MarketplaceTab_skeletonRow{height:72px;border-radius:var(--dsu-radius, 12px);background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:MarketplaceTab_dsuSkeleton 1.4s ease-in-out infinite}@keyframes MarketplaceTab_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.MarketplaceTab_skeletonRow{animation:none}}@media(max-width:560px){.MarketplaceTab_toolbar{flex-wrap:wrap}.MarketplaceTab_card{flex-direction:column}.MarketplaceTab_actions{flex-direction:row;align-self:stretch}}";
const tagId$7 = "@linrx-223/dsh-LiquidGlass-ui/MarketplaceTab.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$7) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$7;
	tag.textContent = css$7;
	document.head.appendChild(tag);
}
var MarketplaceTab_default = {
	section: "MarketplaceTab_section",
	heading: "MarketplaceTab_heading",
	intro: "MarketplaceTab_intro",
	toolbar: "MarketplaceTab_toolbar",
	source: "MarketplaceTab_source",
	toolbarRight: "MarketplaceTab_toolbarRight",
	refresh: "MarketplaceTab_refresh",
	list: "MarketplaceTab_list",
	card: "MarketplaceTab_card",
	body: "MarketplaceTab_body",
	nameRow: "MarketplaceTab_nameRow",
	name: "MarketplaceTab_name",
	badge: "MarketplaceTab_badge",
	pkg: "MarketplaceTab_pkg",
	description: "MarketplaceTab_description",
	hint: "MarketplaceTab_hint",
	menuGlyph: "MarketplaceTab_menuGlyph",
	actions: "MarketplaceTab_actions",
	install: "MarketplaceTab_install",
	installInstalled: "MarketplaceTab_installInstalled",
	copied: "MarketplaceTab_copied",
	error: "MarketplaceTab_error",
	errorTitle: "MarketplaceTab_errorTitle",
	errorHint: "MarketplaceTab_errorHint",
	errorList: "MarketplaceTab_errorList",
	errorItem: "MarketplaceTab_errorItem",
	errorUrl: "MarketplaceTab_errorUrl",
	errorCode: "MarketplaceTab_errorCode",
	installFallback: "MarketplaceTab_installFallback",
	copyFailed: "MarketplaceTab_copyFailed",
	installYaml: "MarketplaceTab_installYaml",
	skeleton: "MarketplaceTab_skeleton",
	skeletonRow: "MarketplaceTab_skeletonRow",
	dsuSkeleton: "MarketplaceTab_dsuSkeleton"
};

//#endregion
//#region src/client/marketplace/MarketplaceTab.tsx
/** Selectable discovery counts. */
const DISCOVER_LIMITS = [
	10,
	20,
	30,
	50
];
/**
* Render the marketplace tab content.
* @param props - composed slot props + injected controller face.
* @returns the tab element tree.
*/
function MarketplaceTab({ t, useMarketplace, install, refresh, setDiscoverSort, setDiscoverLimit }) {
	const state$1 = useMarketplace((value) => value);
	const translator = t;
	const [flash, setFlash] = (0, react.useState)(null);
	(0, react.useEffect)(() => {
		if (state$1.copiedId === null) return;
		setFlash(state$1.copiedId);
		const timer$1 = setTimeout(() => setFlash(null), 2500);
		return () => clearTimeout(timer$1);
	}, [state$1.copiedId]);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: MarketplaceTab_default.section,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
				className: MarketplaceTab_default.heading,
				children: translator("title")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: MarketplaceTab_default.intro,
				children: translator("intro")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: MarketplaceTab_default.toolbar,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
					className: MarketplaceTab_default.source,
					children: [
						translator("sourceLabel"),
						translator(state$1.source === "remote" ? "source.remote" : "source.bundled"),
						state$1.discoveredTotal !== null && ` · ${translator("totalLabel")}${state$1.discoveredTotal}`
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MarketplaceTab_default.toolbarRight,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
							label: translator("sort"),
							value: state$1.sort,
							size: "sm",
							options: [{
								id: "stars",
								label: translator("sort.stars")
							}, {
								id: "date",
								label: translator("sort.date")
							}],
							onChange: (id) => {
								if (id === "stars" || id === "date") setDiscoverSort(id);
							}
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
							label: translator("limit"),
							value: String(state$1.limit),
							size: "sm",
							options: DISCOVER_LIMITS.map((count) => ({
								id: String(count),
								label: translator("limitOption", { n: count })
							})),
							onChange: (id) => {
								const count = Number(id);
								if (Number.isFinite(count)) setDiscoverLimit(count);
							}
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
							size: "sm",
							variant: "quiet",
							onClick: refresh,
							disabled: state$1.refreshing,
							children: state$1.refreshing ? translator("refreshing") : translator("refresh")
						})
					]
				})]
			}),
			state$1.error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: MarketplaceTab_default.error,
				role: "alert",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: MarketplaceTab_default.errorTitle,
						children: translator("error")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: MarketplaceTab_default.errorHint,
						children: translator("errorHint")
					}),
					state$1.error.attempts.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: MarketplaceTab_default.errorList,
						children: state$1.error.attempts.map((attempt, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
							className: MarketplaceTab_default.errorItem,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: MarketplaceTab_default.errorUrl,
								children: attempt.url
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: MarketplaceTab_default.errorCode,
								children: [translator(attempt.failure.code === "network" ? "errorNetwork" : attempt.failure.code === "http" ? "errorHttp" : "errorInvalid"), attempt.failure.code === "http" && "status" in attempt.failure ? ` (${attempt.failure.status})` : ""]
							})]
						}, `${attempt.url}-${index}`))
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: MarketplaceTab_default.list,
				children: state$1.loading ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MarketplaceTab_default.skeleton,
					"aria-busy": "true",
					"aria-label": translator("loading"),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: MarketplaceTab_default.skeletonRow }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: MarketplaceTab_default.skeletonRow }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: MarketplaceTab_default.skeletonRow })
					]
				}) : state$1.entries.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: MarketplaceTab_default.intro,
					children: translator("empty")
				}) : state$1.entries.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MarketplaceCard, {
					entry,
					installed: state$1.installed.has(entry.package),
					copied: flash === entry.id,
					copyFailed: state$1.copyFailedId === entry.id,
					t: translator,
					onInstall: install
				}, entry.id))
			})
		]
	});
}
/** Menu glyphs are inlined: the host's icon table varies between DSH builds,
* and an undefined icon component would take the whole tab down (React #130). */
function LinkGlyph() {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
		className: MarketplaceTab_default.menuGlyph,
		viewBox: "0 0 16 16",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M6.2 9.8 9.8 6.2" }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M7.1 4.4 8.7 2.8a2.5 2.5 0 0 1 3.5 3.5l-1.6 1.6" }),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8.9 11.6 7.3 13.2a2.5 2.5 0 0 1-3.5-3.5l1.6-1.6" })
		]
	});
}
function CopyGlyph() {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
		className: MarketplaceTab_default.menuGlyph,
		viewBox: "0 0 16 16",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
			x: "5.5",
			y: "5.5",
			width: "7",
			height: "8",
			rx: "1.5"
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v6.5A1.5 1.5 0 0 0 4 12h1.5" })]
	});
}
/** One marketplace card. */
function MarketplaceCard({ entry, installed, copied, copyFailed, t, onInstall }) {
	const [menuFlash, setMenuFlash] = (0, react.useState)(null);
	(0, react.useEffect)(() => {
		if (menuFlash === null) return void 0;
		const timer$1 = setTimeout(() => {
			setMenuFlash(null);
		}, 2200);
		return () => {
			clearTimeout(timer$1);
		};
	}, [menuFlash]);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassCard, {
		className: MarketplaceTab_default.card,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: MarketplaceTab_default.body,
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MarketplaceTab_default.nameRow,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: MarketplaceTab_default.name,
						children: entry.name
					}), installed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassBadge, {
						className: MarketplaceTab_default.badge,
						children: t("installed")
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: MarketplaceTab_default.pkg,
					children: entry.package
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: MarketplaceTab_default.description,
					children: entry.description
				}),
				copied && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: `${MarketplaceTab_default.hint} ${MarketplaceTab_default.copied}`,
					children: t("copied")
				}),
				menuFlash !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: menuFlash === "package" ? `${MarketplaceTab_default.hint} ${MarketplaceTab_default.copied}` : `${MarketplaceTab_default.hint} ${MarketplaceTab_default.copyFailed}`,
					children: menuFlash === "package" ? t("copiedPackage") : t("copyPackageFailed")
				}),
				copyFailed && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MarketplaceTab_default.installFallback,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: `${MarketplaceTab_default.hint} ${MarketplaceTab_default.copyFailed}`,
						children: t("copyFailed")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
						className: MarketplaceTab_default.installYaml,
						"aria-label": t("installYaml"),
						readOnly: true,
						rows: Math.min(8, entry.installYaml.split("\n").length + 1),
						value: entry.installYaml,
						onFocus: (event) => event.currentTarget.select()
					})]
				}),
				!installed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: MarketplaceTab_default.hint,
					children: t("installHint")
				})
			]
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: MarketplaceTab_default.actions,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
				size: "sm",
				variant: installed ? "ghost" : "primary",
				disabled: installed,
				onClick: () => onInstall(entry),
				children: copied ? t("copied") : installed ? t("installed") : t("install")
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshActionMenu, {
				label: t("more"),
				text: t("more"),
				items: [{
					id: "github",
					label: t("openOnGitHub"),
					description: t("menu.githubDesc"),
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LinkGlyph, {}),
					disabled: entry.repoUrl === ""
				}, {
					id: "copyPackage",
					label: t("menu.copyPackage"),
					description: t("menu.copyPackageDesc"),
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CopyGlyph, {})
				}],
				onSelect: (id) => {
					if (id === "github") {
						if (entry.repoUrl !== "") window.open(entry.repoUrl, "_blank", "noopener,noreferrer");
						return;
					}
					if (id === "copyPackage") navigator.clipboard.writeText(entry.package).then(() => {
						setMenuFlash("package");
						showToast(t("copiedPackage"));
					}, () => {
						setMenuFlash("failed");
						showToast(t("copyPackageFailed"), { error: true });
					});
				}
			})]
		})]
	});
}

//#endregion
//#region src/client/theme-section.ts
/** The material fields the section actually carries (absent ones stay absent). */
function presentLiquidGlass(section) {
	const out = {};
	for (const field of LG_FIELDS) {
		const value = section[field];
		if (value !== void 0) out[field] = value;
	}
	return out;
}
/**
* Merge a theme section over the normalized loader config.
* @param normalized - the loader-layer normalized config (fallback).
* @param section - the settings scope's resolved theme section.
* @returns the effective config the applier should render.
*/
function configFromThemeSection(normalized, section) {
	if (section === void 0) return normalized;
	const stringField = (value, fallback) => value !== void 0 && value !== "" ? value : fallback;
	return {
		...normalized,
		accent: stringField(section.accent, normalized.accent),
		fontFamily: stringField(section.fontFamily, normalized.fontFamily),
		codeFontFamily: stringField(section.codeFontFamily, normalized.codeFontFamily),
		fontScale: section.fontScale ?? normalized.fontScale,
		...normalizeLiquidGlass({
			...normalized,
			...presentLiquidGlass(section)
		})
	};
}

//#endregion
//#region src/client/history/history-locales.ts
/** Copy for the conversation-history strip, its toggle, and the General-settings row. */
/** Dictionary namespace owned by the history surface. */
const HISTORY_NS = "ui-custom.history";
/** Simplified Chinese copy. */
const zh$2 = {
	title: "历史记录",
	open: "历史",
	close: "关闭",
	noText: "（无文本）",
	jumpSegment: "跳转到该段对话",
	positionTitle: "历史条位置",
	positionDesc: "选择侧边历史条的位置；选择「关闭」后不显示历史条。",
	positionLeft: "左侧",
	positionRight: "右侧",
	positionOff: "关闭",
	limitTitle: "历史记录条数",
	limitDesc: "侧边历史条显示最近多少条记录；「全部」显示完整历史。",
	limit5: "最近 5 条",
	limit10: "最近 10 条",
	limit20: "最近 20 条",
	limitAll: "全部",
	justNow: "刚刚",
	minutes: "{n} 分钟前",
	hours: "{n} 小时前",
	days: "{n} 天前",
	date: "{m}月{d}日"
};
/** English copy. */
const en$2 = {
	title: "History",
	open: "History",
	close: "Close",
	noText: "(no text)",
	jumpSegment: "Jump to this conversation segment",
	positionTitle: "History bar position",
	positionDesc: "Choose where the side history bar sits; \"Off\" hides it.",
	positionLeft: "Left",
	positionRight: "Right",
	positionOff: "Off",
	limitTitle: "History bar count",
	limitDesc: "How many recent records the side history bar shows; \"All\" shows the full history.",
	limit5: "Last 5",
	limit10: "Last 10",
	limit20: "Last 20",
	limitAll: "All",
	justNow: "just now",
	minutes: "{n}m ago",
	hours: "{n}h ago",
	days: "{n}d ago",
	date: "{m}/{d}"
};

//#endregion
//#region src/client/history/turns.ts
/** Preview length cap before ellipsis. */
const PREVIEW_LIMIT = 60;
/** Read a text block's text defensively. Content blocks carry `type: 'text'`,
* assistant blocks carry `kind: 'text'` — accept both shapes. */
function blockText(block) {
	if (typeof block !== "object" || block === null) return null;
	const candidate = block;
	const isText = candidate.type === "text" || candidate.kind === "text";
	return isText && typeof candidate.text === "string" ? candidate.text : null;
}
/** Join block texts into one whitespace-normalized preview, capped + ellipsized. */
function joinPreview(chunks) {
	const text = chunks.map(blockText).filter((chunk) => chunk !== null).join(" ").replace(/\s+/g, " ").trim();
	return text.length > PREVIEW_LIMIT ? `${text.slice(0, PREVIEW_LIMIT)}…` : text;
}
/**
* First text preview of a chat node payload: user/steering messages carry
* `content` blocks, assistant messages carry `blocks`. Everything else reads
* as ''. Structural narrowing only — never throws on unknown payload shapes.
*/
function previewOfNode(kind, data) {
	if (typeof data !== "object" || data === null) return "";
	const payload = data;
	if (kind === "user" || kind === "steering") return Array.isArray(payload.content) ? joinPreview(payload.content) : "";
	if (kind === "assistant") return Array.isArray(payload.blocks) ? joinPreview(payload.blocks) : "";
	return "";
}
/** The turn number a node belongs to, from its engine location ('' path = none). */
function nodeTurn(node) {
	const location = node.location;
	if (typeof location !== "object" || location === null) return void 0;
	const loc = location;
	if (loc.kind !== "turn" && loc.kind !== "step") return void 0;
	const turn = loc.turn?.turn;
	return typeof turn === "number" ? turn : void 0;
}
/**
* Build the mounted history list from a Chat snapshot. Rows open at
* user/steering messages; the turn start time (when resolvable) rides along.
* Only nodes currently mounted in the window are listed — older paginated
* history is reachable through the window pager (see HistoryStrip).
*/
function buildTurns(snapshot) {
	const turns = [];
	for (const key of snapshot.order) {
		const node = snapshot.nodes.get(key);
		if (node === void 0) continue;
		if (node.kind !== "user" && node.kind !== "steering") continue;
		const turnNumber = nodeTurn(node);
		const time = turnNumber === void 0 ? void 0 : snapshot.legacy.turnTimings.get(turnNumber)?.startTime;
		turns.push({
			key,
			index: turns.length + 1,
			question: previewOfNode(node.kind, node.data),
			time,
			turn: turnNumber
		});
	}
	return turns;
}
/**
* The strip's visible turns: the recent-turns limit applied to the
* NON-pinned turns, with every pinned turn merged back at its natural
* position (pinned turns ignore the count limit). A zero limit shows all
* turns. The result keeps the window's chronological order.
* @param turns - all mounted turns (in window order).
* @param limit - recent-turns count (0 = show all).
* @param pinned - pinned turn numbers for the current session.
* @returns the visible turns, in window order.
*/
function mergeVisibleTurns(turns, limit, pinned) {
	if (limit <= 0) return [...turns];
	const pinnedTurns = turns.filter((turn) => turn.turn !== void 0 && pinned.has(turn.turn));
	const rest = turns.filter((turn) => turn.turn === void 0 || !pinned.has(turn.turn));
	return [...pinnedTurns, ...rest.slice(-limit)].sort((a, b) => a.index - b.index);
}
/** Locate the mounted chat row for a node key (opaque engine key). */
function findAnchorRow(key) {
	for (const row of document.querySelectorAll("[data-chat-anchor-key]")) if (row.dataset.chatAnchorKey === key) return row;
	return null;
}
/**
* Smoothly scroll the conversation to a turn and flash a transient accent
* marker on its row. No-op when the row is not mounted (paged out).
* @param key - the turn's chat node key.
*/
function jumpToTurn(key) {
	const row = findAnchorRow(key);
	if (row === null) return;
	row.scrollIntoView({
		behavior: "smooth",
		block: "start"
	});
	const previousShadow = row.style.boxShadow;
	row.style.transition = "box-shadow 240ms ease";
	row.style.boxShadow = "inset 3px 0 0 0 var(--dsu-accent, var(--dsw-alias-brand-primary))";
	window.setTimeout(() => {
		row.style.boxShadow = previousShadow;
		row.style.transition = "";
	}, 1600);
}
/**
* Pick the turn the reader is currently in: the last turn whose chat row top
* has scrolled past the reading offset (below the app header). Falls back to
* the topmost mounted row when none has reached the offset, so the history
* always highlights one row while the conversation is on screen.
* @param keys - turn keys, in history order.
* @returns the current turn key, or null when no turn row is mounted.
*/
function currentTurnKey(keys) {
	const OFFSET = 120;
	const byKey = new Map();
	for (const row of document.querySelectorAll("[data-chat-anchor-key]")) {
		const key = row.dataset.chatAnchorKey;
		if (key !== void 0) byKey.set(key, row);
	}
	let current = null;
	let topmost = null;
	for (const key of keys) {
		const row = byKey.get(key);
		if (row === void 0) continue;
		const top = row.getBoundingClientRect().top;
		if (topmost === null || top < topmost.top) topmost = {
			key,
			top
		};
		if (top <= OFFSET) current = key;
	}
	return current ?? topmost?.key ?? null;
}
/** Format a turn start time as a compact relative label (locale-aware). */
function formatRelativeTime(epochMs, copy, now = Date.now()) {
	const diff = now - epochMs;
	const minute = 6e4;
	const hour = 60 * minute;
	const day = 24 * hour;
	if (diff < minute) return copy.justNow;
	if (diff < hour) return copy.minutes.replace("{n}", String(Math.max(1, Math.floor(diff / minute))));
	if (diff < day) return copy.hours.replace("{n}", String(Math.floor(diff / hour)));
	if (diff < 7 * day) return copy.days.replace("{n}", String(Math.floor(diff / day)));
	const date = new Date(epochMs);
	return copy.date.replace("{m}", String(date.getMonth() + 1)).replace("{d}", String(date.getDate()));
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\history\HistoryStrip.module.css.mjs
const css$6 = ".HistoryStrip_strip{position:fixed;top:50%;translate:0 -50%;z-index:50;display:flex;flex-direction:column;gap:5px;padding:8px 2px;pointer-events:none;background:transparent;border:none;box-shadow:none;max-height:calc(100vh - 32px);overflow-y:auto;overflow-x:hidden;scrollbar-width:none}.HistoryStrip_strip::-webkit-scrollbar{display:none}.HistoryStrip_stripRight{right:12px;align-items:flex-end}.HistoryStrip_stripLeft{left:12px;align-items:flex-start}.HistoryStrip_bar{flex:none;height:5px;border:none;border-radius:3px;background:var(--dsw-alias-border-l2);cursor:pointer;pointer-events:auto;transition:width .2s cubic-bezier(.2,.7,.3,1.1),background .2s ease}.HistoryStrip_bar:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.HistoryStrip_barPinned{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 25%,transparent);box-shadow:inset 0 0 0 1.5px var(--dsu-accent, var(--dsw-alias-brand-primary))}.HistoryStrip_barActive{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 55%,transparent)}.HistoryStrip_barPeak{background:var(--dsu-accent, var(--dsw-alias-brand-primary))}.HistoryStrip_barNear{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 50%,transparent)}.HistoryStrip_barFar{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 28%,transparent)}.HistoryStrip_tooltip{position:fixed;right:64px;transform:translateY(-50%);z-index:60;display:flex;align-items:center;gap:7px;width:220px;padding:7px 11px;border-radius:8px;background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 6%,var(--dsw-alias-bg-overlay));border:1px solid var(--dsw-alias-border-l2);box-shadow:var(--dsw-shadow-lv3);pointer-events:none;animation:HistoryStrip_dshTooltipInRight .16s ease}.HistoryStrip_tooltipLeft{right:auto;animation:HistoryStrip_dshTooltipInLeft .16s ease}@keyframes HistoryStrip_dshTooltipInRight{0%{opacity:0;transform:translateY(-50%) translate(4px)}to{opacity:1;transform:translateY(-50%) translate(0)}}@keyframes HistoryStrip_dshTooltipInLeft{0%{opacity:0;transform:translateY(-50%) translate(-4px)}to{opacity:1;transform:translateY(-50%) translate(0)}}.HistoryStrip_tooltipDot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsu-accent, var(--dsw-alias-brand-primary))}.HistoryStrip_tooltipText{flex:1;min-width:0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}.HistoryStrip_tooltipQuestion{display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical}.HistoryStrip_tooltipTime{display:block;margin-top:2px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}@media(max-height:640px){.HistoryStrip_strip{gap:3px;padding:4px 2px}.HistoryStrip_bar{height:4px}}";
const tagId$6 = "@linrx-223/dsh-LiquidGlass-ui/HistoryStrip.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$6) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$6;
	tag.textContent = css$6;
	document.head.appendChild(tag);
}
var HistoryStrip_default = {
	strip: "HistoryStrip_strip",
	stripRight: "HistoryStrip_stripRight",
	stripLeft: "HistoryStrip_stripLeft",
	bar: "HistoryStrip_bar",
	barPinned: "HistoryStrip_barPinned",
	barActive: "HistoryStrip_barActive",
	barPeak: "HistoryStrip_barPeak",
	barNear: "HistoryStrip_barNear",
	barFar: "HistoryStrip_barFar",
	tooltip: "HistoryStrip_tooltip",
	dshTooltipInRight: "HistoryStrip_dshTooltipInRight",
	tooltipLeft: "HistoryStrip_tooltipLeft",
	dshTooltipInLeft: "HistoryStrip_dshTooltipInLeft",
	tooltipDot: "HistoryStrip_tooltipDot",
	tooltipText: "HistoryStrip_tooltipText",
	tooltipQuestion: "HistoryStrip_tooltipQuestion",
	tooltipTime: "HistoryStrip_tooltipTime"
};

//#endregion
//#region src/client/history/HistoryStrip.tsx
/** Bar width % by distance from the hovered bar (the wave silhouette). */
const WAVE_WIDTH = {
	0: 100,
	1: 62,
	2: 40,
	3: 24
};
/** Idle width % — the active turn is slightly longer than the rest. */
const IDLE_CURRENT = 68;
const IDLE_REST = 34;
/** Strip width in px (bars are % of it). */
const STRIP_WIDTH = 60;
/** Edge margin from the conversation's edge (both sides). */
const EDGE_MARGIN = 12;
/** Tooltip gap from the strip's inner edge. */
const TOOLTIP_GAP = 8;
/** Tooltip width (kept in sync with the CSS) for the horizontal clamp. */
const TOOLTIP_WIDTH = 220;
/**
* Max turns the strip ever pages for: strip height ÷ bar pitch is ~100 bars
* on a tall viewport, beyond which each bar is sub-pixel (and not separately
* clickable). Capping the pager here bounds the "all" load to a handful of
* loadOlder rounds instead of the whole conversation — the startup-jank fix.
*/
const MAX_STRIP_TURNS = 120;
/** Delay between full-history pager batches (keeps a refresh smooth). */
const THROTTLE_MS = 300;
/** Max older-history batches auto-loaded per mount (safety net; the turn cap usually stops earlier). */
const MAX_BATCHES = 24;
/**
* Render the wave history strip for the current session.
* @param props - framework session hooks + injected close/pager actions + locale.
*/
function HistoryStrip({ useSession, loadOlder, sessionId, useHistoryLimit, useHistoryPosition, usePinnedTurns, t }) {
	const chat = useSession((s) => s.chat);
	const blank = useSession((s) => s.blank);
	const openState = useSession((s) => s.openState);
	const hasMore = useSession((s) => s.hasMore);
	const loadingOlder = useSession((s) => s.loadingOlder);
	const limitScope = useHistoryLimit((value) => value);
	const historyLimit = limitScope?.value?.historyLimit ?? DEFAULT_HISTORY_LIMIT;
	const positionScope = useHistoryPosition((value) => value);
	const position$2 = positionScope?.value?.historyPosition ?? DEFAULT_HISTORY_POSITION;
	const pinnedScope = usePinnedTurns((value) => value);
	const pinnedNumbers = (0, react.useMemo)(() => {
		const set = new Set();
		for (const turn of pinnedScope?.value?.pinnedTurns?.[sessionId] ?? []) set.add(turn);
		return set;
	}, [pinnedScope, sessionId]);
	const allTurns = (0, react.useMemo)(() => blank || position$2 === "off" ? [] : buildTurns(chat), [
		chat,
		blank,
		position$2
	]);
	const turns = (0, react.useMemo)(() => mergeVisibleTurns(allTurns, historyLimit, pinnedNumbers), [
		allTurns,
		historyLimit,
		pinnedNumbers
	]);
	const [activeKey, setActiveKey] = (0, react.useState)(null);
	const [hovered, setHovered] = (0, react.useState)(null);
	const [tooltipY, setTooltipY] = (0, react.useState)(0);
	const loadOlderRef = (0, react.useRef)(loadOlder);
	loadOlderRef.current = loadOlder;
	const loadedBatches = (0, react.useRef)(0);
	const stripRef = (0, react.useRef)(null);
	const [conversationLeft, setConversationLeft] = (0, react.useState)(null);
	(0, react.useLayoutEffect)(() => {
		const el = stripRef.current;
		if (el === null) return;
		let frame = el;
		while (frame !== null && frame.style.gridTemplateColumns === "") frame = frame.parentElement;
		if (frame === null) return;
		const measure = () => {
			const sidebar = frame?.children[0];
			if (sidebar === void 0) return;
			const width = sidebar.getBoundingClientRect().width;
			setConversationLeft((previous) => previous !== null && Math.abs(previous - width) <= 1 ? previous : width);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(frame);
		return () => observer.disconnect();
	}, [
		position$2,
		blank,
		turns.length === 0
	]);
	const target = historyLimit > 0 ? Math.min(historyLimit, MAX_STRIP_TURNS) : MAX_STRIP_TURNS;
	const unpinnedCount = (0, react.useMemo)(() => allTurns.filter((turn) => turn.turn === void 0 || !pinnedNumbers.has(turn.turn)).length, [allTurns, pinnedNumbers]);
	const pinnedMissing = (0, react.useMemo)(() => {
		if (pinnedNumbers.size === 0) return false;
		const loaded = new Set();
		for (const turn of allTurns) if (turn.turn !== void 0) loaded.add(turn.turn);
		for (const turn of pinnedNumbers) if (!loaded.has(turn)) return true;
		return false;
	}, [allTurns, pinnedNumbers]);
	const pagerDone = unpinnedCount >= target && !pinnedMissing;
	(0, react.useEffect)(() => {
		if (position$2 === "off") return;
		if (openState !== "open" || !hasMore || loadingOlder) return;
		if (pagerDone) return;
		if (loadedBatches.current >= MAX_BATCHES) return;
		const timer$1 = setTimeout(() => {
			loadedBatches.current += 1;
			loadOlderRef.current();
		}, THROTTLE_MS);
		return () => clearTimeout(timer$1);
	}, [
		position$2,
		openState,
		hasMore,
		loadingOlder,
		pagerDone
	]);
	(0, react.useEffect)(() => {
		if (position$2 === "off" || turns.length === 0) return;
		let raf = 0;
		const keys = turns.map((turn) => turn.key);
		const compute = () => {
			raf = 0;
			setActiveKey(currentTurnKey(keys));
		};
		const onScroll = () => {
			if (raf === 0) raf = requestAnimationFrame(compute);
		};
		compute();
		document.addEventListener("scroll", onScroll, true);
		window.addEventListener("resize", onScroll);
		return () => {
			document.removeEventListener("scroll", onScroll, true);
			window.removeEventListener("resize", onScroll);
			if (raf !== 0) cancelAnimationFrame(raf);
		};
	}, [turns, position$2]);
	if (blank || turns.length === 0 || position$2 === "off") return null;
	const translator = t;
	const clearHover = () => setHovered(null);
	const leftAnchor = (conversationLeft ?? 0) + EDGE_MARGIN;
	const hoveredTurn = hovered !== null ? turns[hovered] : void 0;
	const relativeCopy = {
		justNow: translator("justNow"),
		minutes: translator("minutes"),
		hours: translator("hours"),
		days: translator("days"),
		date: translator("date")
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		ref: stripRef,
		className: `${HistoryStrip_default.strip} ${position$2 === "left" ? HistoryStrip_default.stripLeft : HistoryStrip_default.stripRight}`,
		style: {
			width: STRIP_WIDTH,
			...position$2 === "left" && conversationLeft !== null ? { left: leftAnchor } : {}
		},
		onMouseLeave: clearHover,
		children: [hovered !== null && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: `${HistoryStrip_default.tooltip} ${position$2 === "left" ? HistoryStrip_default.tooltipLeft : ""}`,
			style: {
				top: Math.max(48, Math.min(tooltipY, window.innerHeight - 48)),
				...position$2 === "left" && conversationLeft !== null ? { left: Math.min(leftAnchor + STRIP_WIDTH + TOOLTIP_GAP, window.innerWidth - TOOLTIP_WIDTH - 8) } : {}
			},
			role: "tooltip",
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: HistoryStrip_default.tooltipDot,
				"aria-hidden": true
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: HistoryStrip_default.tooltipText,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: HistoryStrip_default.tooltipQuestion,
					children: hoveredTurn?.question || translator("noText")
				}), hoveredTurn?.time !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: HistoryStrip_default.tooltipTime,
					children: formatRelativeTime(hoveredTurn.time, relativeCopy)
				}) : null]
			})]
		}), document.body), turns.map((turn, index) => {
			const isActive = activeKey === turn.key;
			const isPinned = turn.turn !== void 0 && pinnedNumbers.has(turn.turn);
			const width = hovered === null ? isActive ? IDLE_CURRENT : IDLE_REST : WAVE_WIDTH[Math.min(3, Math.abs(index - hovered))] ?? IDLE_REST;
			const level = hovered === null ? -1 : Math.min(3, Math.abs(index - hovered));
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: [
					HistoryStrip_default.bar,
					isPinned ? HistoryStrip_default.barPinned : "",
					hovered !== null && level === 0 ? HistoryStrip_default.barPeak : "",
					hovered !== null && level === 1 ? HistoryStrip_default.barNear : "",
					hovered !== null && level === 2 ? HistoryStrip_default.barFar : "",
					isActive ? HistoryStrip_default.barActive : ""
				].filter(Boolean).join(" "),
				style: { width: `${width}%` },
				onMouseEnter: (event) => {
					setHovered(index);
					setTooltipY(event.currentTarget.getBoundingClientRect().top);
				},
				onFocus: (event) => {
					setHovered(index);
					setTooltipY(event.currentTarget.getBoundingClientRect().top);
				},
				onBlur: clearHover,
				onClick: () => jumpToTurn(turn.key),
				"aria-current": isActive ? "true" : void 0,
				"aria-label": `${translator("jumpSegment")} ${index + 1}${turn.question !== "" ? ` · ${turn.question}` : ""}`
			}, turn.key);
		})]
	});
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\settings\SettingsRow.module.css.mjs
const css$5 = ".SettingsRow_row{display:flex;align-items:center;gap:8px;padding:16px 0;border-bottom:1px solid var(--dsw-alias-border-l2)}.SettingsRow_rowText{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding-right:48px}.SettingsRow_title{font-size:14px;font-weight:400;line-height:22px;color:var(--dsw-alias-label-primary)}.SettingsRow_desc{font-size:12px;font-weight:400;line-height:18px;color:var(--dsw-alias-label-tertiary)}.SettingsRow_selector{display:inline-flex;align-items:center;gap:12px;height:var(--dsu-control-h, 32px);padding:0 14px;border:none;border-radius:var(--dsu-pill-radius, 999px);background:var(--dsw-alias-bg-module-platform);font:inherit;font-size:var(--dsu-font-md, 13px);line-height:22px;color:var(--dsw-alias-label-primary);cursor:pointer}.SettingsRow_selector:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.SettingsRow_selector:disabled{cursor:default;color:var(--dsw-alias-label-tertiary)}.SettingsRow_chevron{flex:none}.SettingsRow_skeleton{display:flex;flex-direction:column;gap:10px;padding:12px 0}.SettingsRow_skeletonRow{height:32px;border-radius:8px;background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:SettingsRow_dsuSkeleton 1.4s ease-in-out infinite}@keyframes SettingsRow_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.SettingsRow_skeletonRow{animation:none}}.SettingsRow_writeError{margin:0;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.SettingsRow_srOnly{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}";
const tagId$5 = "@linrx-223/dsh-LiquidGlass-ui/SettingsRow.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$5) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$5;
	tag.textContent = css$5;
	document.head.appendChild(tag);
}
var SettingsRow_default = {
	row: "SettingsRow_row",
	rowText: "SettingsRow_rowText",
	title: "SettingsRow_title",
	desc: "SettingsRow_desc",
	selector: "SettingsRow_selector",
	chevron: "SettingsRow_chevron",
	skeleton: "SettingsRow_skeleton",
	skeletonRow: "SettingsRow_skeletonRow",
	dsuSkeleton: "SettingsRow_dsuSkeleton",
	writeError: "SettingsRow_writeError",
	srOnly: "SettingsRow_srOnly"
};

//#endregion
//#region src/client/settings/SettingsRow.tsx
/**
* Render one settings row.
* @param props - row content.
* @returns the row element.
*/
function SettingsRow({ title, desc, children }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: SettingsRow_default.row,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: SettingsRow_default.rowText,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: SettingsRow_default.title,
				children: title
			}), desc !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: SettingsRow_default.desc,
				children: desc
			}) : null]
		}), children]
	});
}

//#endregion
//#region src/client/history/HistorySelectRow.tsx
/**
* Render one history selector row.
* @param props - row copy + options + selection.
* @returns the row element.
*/
function HistorySelectRow({ title, desc, options, value, fallbackLabel, onSelect }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SettingsRow, {
		title,
		desc,
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
			label: title,
			value,
			placeholder: fallbackLabel,
			options,
			onChange: onSelect
		})
	});
}

//#endregion
//#region src/client/history/HistoryPositionRow.tsx
/** The selectable sides, in display order (the default is the middle one). */
const OPTIONS$1 = [
	{
		id: "left",
		label: "positionLeft"
	},
	{
		id: "right",
		label: "positionRight"
	},
	{
		id: "off",
		label: "positionOff"
	}
];
/**
* Render the history bar position selector.
* @param props - composed Settings slot props.
*/
function HistoryPositionRow({ useHistoryPosition, setHistoryPosition, t }) {
	const scope = useHistoryPosition((value) => value);
	const position$2 = scope?.value?.historyPosition ?? DEFAULT_HISTORY_POSITION;
	const translator = t;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HistorySelectRow, {
		title: translator("positionTitle"),
		desc: translator("positionDesc"),
		options: OPTIONS$1.map((option) => ({
			id: option.id,
			label: translator(option.label)
		})),
		value: position$2,
		fallbackLabel: String(position$2),
		onSelect: (id) => {
			if (HISTORY_POSITIONS.includes(id)) setHistoryPosition(id);
		}
	});
}

//#endregion
//#region src/client/history/HistoryLimitRow.tsx
/** The selectable limits: 0 is the "all" sentinel. */
const OPTIONS = [
	{
		id: 5,
		label: "limit5"
	},
	{
		id: 10,
		label: "limit10"
	},
	{
		id: 20,
		label: "limit20"
	},
	{
		id: 0,
		label: "limitAll"
	}
];
/**
* Render the history bar count selector. Hidden entirely while the strip is
* turned off (historyPosition = 'off'); the hooks above stay ordered before
* the conditional return.
* @param props - composed Settings slot props.
*/
function HistoryLimitRow({ useHistoryLimit, setHistoryLimit, t }) {
	const scope = useHistoryLimit((value) => value);
	const position$2 = scope?.value?.historyPosition ?? DEFAULT_HISTORY_POSITION;
	if (position$2 === "off") return null;
	const limit = scope?.value?.historyLimit ?? DEFAULT_HISTORY_LIMIT;
	const translator = t;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HistorySelectRow, {
		title: translator("limitTitle"),
		desc: translator("limitDesc"),
		options: OPTIONS.map((option) => ({
			id: String(option.id),
			label: translator(option.label)
		})),
		value: String(limit),
		fallbackLabel: String(limit),
		onSelect: (id) => {
			const next = Number(id);
			if (Number.isFinite(next)) setHistoryLimit(next);
		}
	});
}

//#endregion
//#region src/client/pin/pin-locales.ts
/** Copy for the history-strip pin ("悬挂") action. */
/** Dictionary namespace owned by the pin entry. */
const PIN_NS = "pin";
/** Simplified Chinese copy. */
const zh$1 = {
	pin: "悬挂该段对话",
	pinActive: "取消悬挂"
};
/** English copy. */
const en$1 = {
	pin: "Pin this segment",
	pinActive: "Unpin"
};

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\pin\PinTurnAction.module.css.mjs
const css$4 = ".PinTurnAction_action{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:6px;border:none;border-radius:28px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}.PinTurnAction_action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.PinTurnAction_action[data-active]{color:var(--dsu-accent, var(--dsw-alias-brand-primary))}";
const tagId$4 = "@linrx-223/dsh-LiquidGlass-ui/PinTurnAction.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$4) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$4;
	tag.textContent = css$4;
	document.head.appendChild(tag);
}
var PinTurnAction_default = { action: "PinTurnAction_action" };

//#endregion
//#region src/client/pin/PinTurnAction.tsx
/** A location-pin glyph (filled, matches the ic_ds_* icon chrome). */
function PinIcon({ size = 16, className }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
		width: size,
		height: size,
		className,
		viewBox: "0 0 24 24",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg",
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
			fillRule: "evenodd",
			clipRule: "evenodd",
			d: "M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z",
			fill: "currentColor"
		})
	});
}
/**
* Render the pin toggle for one turn's assistant message.
* @param props - owner turn/message identity + injected scope face + locale.
*/
function PinTurnAction(props) {
	const { turn: ownerTurn, sessionId, usePosition, usePinnedTurns, togglePin, t } = props;
	const turn = typeof ownerTurn === "number" ? ownerTurn : -1;
	const positionScope = usePosition((value) => value);
	const position$2 = positionScope?.value?.historyPosition ?? DEFAULT_HISTORY_POSITION;
	const pinnedScope = usePinnedTurns((value) => value);
	const pinned = (pinnedScope?.value?.pinnedTurns?.[sessionId] ?? []).includes(turn);
	if (position$2 === "off") return null;
	const label = pinned ? t("pinActive") : t("pin");
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.Tooltip, {
		label,
		side: "bottom",
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
			type: "button",
			className: PinTurnAction_default.action,
			"aria-label": label,
			"aria-pressed": pinned,
			"data-active": pinned || void 0,
			onClick: () => {
				togglePin(turn);
			},
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PinIcon, {})
		})
	});
}

//#endregion
//#region src/client/markdown/markdown-locales.ts
/** Copy for the Markdown-rendering toggle in General settings. */
/** Dictionary namespace owned by the user-markdown surface. */
const MARKDOWN_NS = "ui-custom.markdown";
/** Simplified Chinese copy. */
const zh = {
	renderTitle: "Markdown 渲染",
	renderDesc: "你发送的消息以 Markdown 格式渲染（标题、列表、代码块等）；关闭后按纯文本显示。",
	imageAlt: "你发送的图片",
	imageError: "图片加载失败"
};
/** English copy. */
const en = {
	renderTitle: "Markdown rendering",
	renderDesc: "Render the messages you send as Markdown (headings, lists, code blocks); off = plain text.",
	imageAlt: "Image you sent",
	imageError: "Image failed to load"
};

//#endregion
//#region src/client/markdown/MarkdownRenderRow.tsx
/**
* Render the Markdown-rendering toggle row.
* @param props - composed Settings slot props.
*/
function MarkdownRenderRow({ useMdRender, setRenderUserMarkdown, t }) {
	const scope = useMdRender((value) => value);
	const enabled = scope?.value?.renderUserMarkdown ?? false;
	const translator = t;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SettingsRow, {
		title: translator("renderTitle"),
		desc: translator("renderDesc"),
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
			checked: enabled,
			onChange: setRenderUserMarkdown,
			label: translator("renderTitle")
		})
	});
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\markdown\MarkdownRender.module.css.mjs
const css$3 = ".MarkdownRender_userRow{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.MarkdownRender_userStack{display:flex;flex-direction:column;align-items:flex-end;gap:8px;min-width:0;max-width:min(525px,82%)}.MarkdownRender_bubble{max-width:100%;background:var(--dsw-specific-bubble-user, var(--dsw-specific-bubble));border-radius:var(--dsu-radius, 22px);box-shadow:var(--dsw-shadow-lv1);padding:10px 16px;font-size:16px;line-height:24px;color:var(--dsw-alias-label-primary)}.MarkdownRender_refChip{display:inline-block;margin:0 2px;padding:0 8px;border-radius:6px;background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 16%,transparent);color:var(--dsw-alias-label-primary);font-size:.85em;line-height:1.6;white-space:nowrap;vertical-align:baseline}.MarkdownRender_imageGrid{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;max-width:100%}.MarkdownRender_imageItem{display:block;width:160px;height:120px;border-radius:var(--dsu-radius, 12px);object-fit:cover;background:var(--dsw-alias-bg-module-platform)}.MarkdownRender_imageLoading{opacity:.55}.MarkdownRender_imageError{display:flex;align-items:center;justify-content:center;padding:8px;border:1px dashed var(--dsw-alias-border-l3);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;text-align:center;box-sizing:border-box}.MarkdownRender_actions{display:flex;align-items:center;gap:10px;height:28px}.MarkdownRender_timeStart{padding-right:12px;font-size:14px;line-height:24px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}@media(hover:hover){[data-time-hover-root] .MarkdownRender_timeStart{opacity:0;transition:opacity 80ms ease}[data-time-hover-root]:hover .MarkdownRender_timeStart,[data-time-hover-root]:focus-within .MarkdownRender_timeStart{opacity:1}}.MarkdownRender_action{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:6px;border:none;border-radius:28px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}.MarkdownRender_action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}@media(max-width:560px){.MarkdownRender_userStack{max-width:100%}.MarkdownRender_imageItem{width:120px;height:90px}}";
const tagId$3 = "@linrx-223/dsh-LiquidGlass-ui/MarkdownRender.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$3) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$3;
	tag.textContent = css$3;
	document.head.appendChild(tag);
}
var MarkdownRender_default = {
	userRow: "MarkdownRender_userRow",
	userStack: "MarkdownRender_userStack",
	bubble: "MarkdownRender_bubble",
	refChip: "MarkdownRender_refChip",
	imageGrid: "MarkdownRender_imageGrid",
	imageItem: "MarkdownRender_imageItem",
	imageLoading: "MarkdownRender_imageLoading",
	imageError: "MarkdownRender_imageError",
	actions: "MarkdownRender_actions",
	timeStart: "MarkdownRender_timeStart",
	action: "MarkdownRender_action"
};

//#endregion
//#region src/client/markdown/UserMarkdownNodeView.tsx
/** Split a user node's content into text / images / remaining blocks. */
function contentParts(content) {
	const texts = [];
	const images = [];
	const rest = [];
	for (const block of content) {
		const b = block;
		if (b.type === "text" && typeof b.text === "string") texts.push(b.text);
		else if (b.type === "image" && b.attachment !== void 0) images.push({ attachment: b.attachment });
		else rest.push(block);
	}
	return {
		text: texts.join(""),
		images,
		rest
	};
}
/** One image attachment with loading / ready / error states. */
function UserImageItem({ url, alt, errorLabel, index }) {
	const [state$1, setState] = (0, react.useState)(url != null ? "loading" : "error");
	(0, react.useEffect)(() => {
		setState(url != null ? "loading" : "error");
	}, [url]);
	if (url == null || state$1 === "error") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		className: `${MarkdownRender_default.imageItem} ${MarkdownRender_default.imageError}`,
		role: "img",
		"aria-label": errorLabel,
		children: errorLabel
	}, `missing-${index}`);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
		className: `${MarkdownRender_default.imageItem}${state$1 === "loading" ? ` ${MarkdownRender_default.imageLoading}` : ""}`,
		src: url,
		alt,
		onLoad: () => setState("ready"),
		onError: () => setState("error")
	}, `${url}-${index}`);
}
/** Minimal image grid: the host's ImageGallery atom is gone on this build. */
function UserImageGrid({ images, load, alt, errorLabel }) {
	const [urls, setUrls] = (0, react.useState)([]);
	(0, react.useEffect)(() => {
		let alive = true;
		Promise.all(images.map(async ({ attachment }) => {
			try {
				return await load(attachment);
			} catch {
				return null;
			}
		})).then((next) => {
			if (alive) setUrls(next);
		});
		return () => {
			alive = false;
		};
	}, [images, load]);
	if (images.length === 0) return null;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		className: MarkdownRender_default.imageGrid,
		children: images.map((_, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(UserImageItem, {
			index,
			url: urls[index],
			alt,
			errorLabel
		}, `image-${index}`))
	});
}
/** Same-day clock `HH:MM`, otherwise a locale numeric date + `HH:MM`. */
function formatClock(time, now = Date.now()) {
	if (!Number.isFinite(time)) return "";
	const d = new Date(time);
	const n = new Date(now);
	if (Number.isNaN(d.getTime()) || Number.isNaN(n.getTime())) return "";
	const clock = new Intl.DateTimeFormat(void 0, {
		hour: "2-digit",
		minute: "2-digit",
		hour12: false
	}).format(d);
	if (d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()) return clock;
	const date = new Intl.DateTimeFormat(void 0, {
		month: "numeric",
		day: "numeric"
	}).format(d);
	if (d.getFullYear() === n.getFullYear()) return `${date} ${clock}`;
	const full = new Intl.DateTimeFormat(void 0, {
		year: "numeric",
		month: "numeric",
		day: "numeric"
	}).format(d);
	return `${full} ${clock}`;
}
/** Plain-text projection with /name @name reference chips (stock look). */
function projectUserText(text) {
	const re = /(^|\s)([/@][\w-]+)(?=\s|$)/g;
	const parts = [];
	let cursor = 0;
	let m;
	while ((m = re.exec(text)) !== null) {
		const tokenStart = m.index + (m[1]?.length ?? 0);
		const label = m[2] ?? "";
		if (tokenStart > cursor) parts.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.UserTextRun, { text: text.slice(cursor, tokenStart) }, cursor));
		parts.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: MarkdownRender_default.refChip,
			"data-ref-chip": label.startsWith("@") ? "subagent" : "skill",
			children: label
		}, tokenStart));
		cursor = tokenStart + label.length;
	}
	if (parts.length === 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.UserTextRun, { text });
	if (cursor < text.length) parts.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.UserTextRun, { text: text.slice(cursor) }, cursor));
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: parts });
}
/** Copy + clock actions row (user bubble chrome). */
function UserBubbleActions({ text, time, t }) {
	const [copied, setCopied] = (0, react.useState)(false);
	const onCopy = () => {
		(0, __deepseek_ai_dsh_client_ui_primitives.writeClipboard)(text).then((ok) => {
			if (!ok) return;
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1e3);
		});
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: MarkdownRender_default.actions,
		children: [Number.isFinite(time) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: MarkdownRender_default.timeStart,
			children: formatClock(time)
		}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.Tooltip, {
			label: copied ? t("copied") : t("copy"),
			side: "bottom",
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: MarkdownRender_default.action,
				"aria-label": copied ? t("copied") : t("copy"),
				onClick: onCopy,
				children: copied ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.IconCheckOutlineRegular, {}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.IconCopyOutlineRegular, {})
			})
		})]
	});
}
/** Right-aligned bubble shared by user and steering rows. */
function UserStyleBubble({ content, imageLoader, renderMarkdown, t, actions, imageAlt, imageError }) {
	const { text, images, rest } = contentParts(content);
	const truncated = (total) => t("json.truncated", { total });
	const showBubble = text !== "" || rest.length > 0;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: MarkdownRender_default.userRow,
		"data-time-hover-root": true,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: MarkdownRender_default.userStack,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(UserImageGrid, {
				images,
				load: imageLoader,
				alt: imageAlt,
				errorLabel: imageError
			}), showBubble && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: MarkdownRender_default.bubble,
				children: [renderMarkdown ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.MarkdownText, { text }) : projectUserText(text), rest.map((block, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(__deepseek_ai_dsh_client_ui_primitives.JsonBlock, {
					label: t("message.extraBlock"),
					payload: block,
					truncatedLabel: truncated
				}, i))]
			})]
		}), actions?.(text)]
	});
}
/** User and admitted-steering keyed Chat renderer (shadow, priority -1). */
const UserMarkdownNodeView = (0, react.memo)(function UserMarkdownNodeView$1(props) {
	const { node, t, useMdRender, imageAlt, imageError } = props;
	const loadImage = props.loadImage;
	const md = useMdRender((value) => value);
	const renderMarkdown = md?.value?.renderUserMarkdown ?? false;
	const data = node.data;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(UserStyleBubble, {
		content: data.content,
		imageLoader: loadImage,
		renderMarkdown,
		t,
		imageAlt,
		imageError,
		actions: (text) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(UserBubbleActions, {
			text,
			time: data.time,
			t
		})
	});
});

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\motion\motion.module.css.mjs
const css$2 = ".dsu-motion-fade-up{animation:motion_dsu-motion-rise .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-fade{animation:motion_dsu-motion-fade-in .24s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-rise-scale{animation:motion_dsu-motion-rise-scale .3s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-slide-in{animation:motion_dsu-motion-slide-in .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-blur-in{animation:motion_dsu-motion-blur-in .3s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-scale-in{animation:motion_dsu-motion-scale-in .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-slide-left{animation:motion_dsu-motion-slide-left .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-expand{animation:motion_dsu-motion-expand .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms);transform-origin:top}.dsu-motion-slide-down{animation:motion_dsu-motion-slide-down .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-panel{animation:motion_dsu-motion-panel .3s cubic-bezier(.33,1,.68,1) both}.dsu-motion-reveal{animation:motion_dsu-motion-reveal .42s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-reveal{0%{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}.dsu-motion-bloom{animation:motion_dsu-motion-bloom .42s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-bloom{0%{opacity:0;transform:scale(.99)}to{opacity:1;transform:none}}.dsu-motion-zoom{animation:motion_dsu-motion-zoom .4s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-zoom{0%{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-panel{0%{opacity:.4;transform:translateY(6px)}to{opacity:1;transform:none}}.dsu-motion-select{animation:motion_dsu-motion-select .32s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-select{0%{box-shadow:inset 0 0 0 0 transparent,inset 3px 0 0 0 transparent}to{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsu-accent, #4176e6) 45%,transparent),inset 3px 0 color-mix(in srgb,var(--dsu-accent, #4176e6) 90%,transparent)}}@keyframes motion_dsu-motion-rise{0%{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-fade-in{0%{opacity:0}to{opacity:1}}@keyframes motion_dsu-motion-rise-scale{0%{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-slide-in{0%{opacity:0;transform:translate(12px)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-slide-left{0%{opacity:0;transform:translate(-12px)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-blur-in{0%{opacity:0;filter:blur(6px);transform:translateY(4px)}to{opacity:1;filter:blur(0);transform:none}}@keyframes motion_dsu-motion-scale-in{0%{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-expand{0%{opacity:0;transform:scaleY(.8)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-slide-down{0%{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.dsu-motion-fade-up,.dsu-motion-fade,.dsu-motion-rise-scale,.dsu-motion-slide-in,.dsu-motion-blur-in,.dsu-motion-scale-in,.dsu-motion-slide-left,.dsu-motion-expand,.dsu-motion-slide-down,.dsu-motion-reveal,.dsu-motion-bloom,.dsu-motion-zoom{animation-name:motion_dsu-motion-fade-in;animation-duration:.1s;animation-delay:0ms}.dsu-motion-select,.dsu-motion-panel{animation:none}}";
const tagId$2 = "@linrx-223/dsh-LiquidGlass-ui/motion.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$2) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$2;
	tag.textContent = css$2;
	document.head.appendChild(tag);
}

//#endregion
//#region src/client/motion/motion.ts
/** Chat-row selector: the host renders one anchored row per message. */
const ANCHOR = "[data-chat-anchor-key]";
/** Sidebar tree items: session/workspace rows inside a `role="tree"`. */
const TREE_ITEM = "[role=\"tree\"] [role=\"treeitem\"]";
/** Every tracked item on a container (rows + tree items, one kind per container). */
const ITEM_SELECTOR = `${ANCHOR}, ${TREE_ITEM}`;
/**
* Selection-box animation class: applied to a sidebar tree item the moment it
* becomes the active conversation, briefly tracing the selection box around
* it (see motion.module.css) before the host's static highlight takes over.
*/
const SELECT_ANIMATION_CLASS = "dsu-motion-select";
/**
* Panel-loading class: applied to the transcript column when a conversation
* loads or switches — the whole column fades in with a gentle drop while its
* rows stagger in (see motion.module.css).
*/
const PANEL_ANIMATION_CLASS = "dsu-motion-panel";
/**
* Entrance classes applied to marked rows. Literal (global) classes on
* purpose: the engine runs identically in the browser and in jsdom tests,
* independent of CSS-module processing (the keyframes live in
* motion.module.css). ROW_IN_CLASS is the "already animated" marker used for
* reuse detection and cleanup; the style class drives the animation.
*/
const ROW_IN_CLASS = "dsu-motion-row-in";
/**
* Every style class the engine may apply (for reuse reset + cleanup). The
* style sets share the `fade` id, so the union is deduplicated.
*/
const STYLE_CLASSES = [...new Set([
	...MOTION_STYLES,
	...SIDEBAR_MOTION_STYLES,
	...NEW_CHAT_MOTION_STYLES
])].map((style) => styleClass(style));
/** Pure: the CSS class that carries one style's entrance animation. */
function styleClass(style) {
	return `dsu-motion-${style}`;
}
/** Per-row stagger step on load batches (ms). */
const STAGGER_STEP_MS = 40;
/** Stagger cap: rows beyond this wait no longer (the tail joins together). */
const STAGGER_CAP_MS = 320;
/** Longest buffered batch queue while the feature is disabled. */
const MAX_PENDING_BATCHES = 8;
/**
* Buffered batches older than this (ms) are dropped at flush: their rows have
* been on screen long enough that replaying the entrance would read as a
* pop-in, not an arrival. Covers slow settings resolution and re-enables.
*/
const FRESHNESS_WINDOW_MS = 400;
/** Delay before the session-switch replay scans the transcript (host commit). */
const SWITCH_REPLAY_MS = 60;
/** Retry interval while the transcript rows have not mounted yet. */
const SWITCH_RETRY_MS = 80;
/** Max replay retries before giving up on an empty transcript. */
const MAX_SWITCH_RETRIES = 12;
/** Pure: the entrance delay for the i-th row of a load batch (0-based). */
function staggerDelay(index) {
	const i = Number.isFinite(index) && index > 0 ? Math.floor(index) : 0;
	return Math.min(i * STAGGER_STEP_MS, STAGGER_CAP_MS);
}
/** Pure: whether an added node is a top-level chat row (not nested in one). */
function isChatRow(node) {
	return node instanceof HTMLElement && node.matches(ANCHOR) && node.parentElement?.closest(ANCHOR) === null;
}
/**
* Pure: whether an added node is a sidebar tree item. Nested items are
* allowed: session rows live INSIDE their workspace group row (the host
* nests them), so a top-level-only check would silently drop them.
*/
function isTreeItem(node) {
	return node instanceof HTMLElement && node.matches(TREE_ITEM);
}
/** Whether any motion toggle is on (the engine stays inert only when all are off). */
function anyMotionEnabled(state$1) {
	return state$1.transcript || state$1.sidebar || state$1.selection || state$1.newChat;
}
/**
* Install the entrance-motion engine. Starts observing immediately (batches
* buffer while disabled) and returns the engine handle: teardown plus the
* session-switch replay signal (see {@link MotionEngine}).
* @param options - feature-state access (scope-driven).
*/
function installConversationEntrance(options) {
	let state$1 = options.getState();
	let pending = [];
	const marked = new Set();
	const lastCount = new Map();
	let notifyCount = 0;
	let switchTimer = 0;
	let switchAttempts = 0;
	let bootTimer = 0;
	let bootAttempts = 0;
	let disposed = false;
	let bootScanned = false;
	const clearMarked = () => {
		for (const row of marked) {
			row.classList.remove(ROW_IN_CLASS, SELECT_ANIMATION_CLASS, ...STYLE_CLASSES);
			row.style.removeProperty("--dsu-motion-delay");
		}
		marked.clear();
		for (const row of document.querySelectorAll(`.${SELECT_ANIMATION_CLASS}`)) row.classList.remove(SELECT_ANIMATION_CLASS);
	};
	function applyBatch(rows, load) {
		const ordered = [...rows].sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
		const isTree = ordered[0] !== void 0 && isTreeItem(ordered[0]);
		const styleCls = styleClass(isTree ? state$1.sidebarStyle : state$1.style);
		for (let i = 0; i < ordered.length; i++) {
			const row = ordered[i];
			row.style.setProperty("--dsu-motion-delay", load ? `${staggerDelay(i)}ms` : "0ms");
			if (row.classList.contains(ROW_IN_CLASS)) {
				row.classList.remove(ROW_IN_CLASS, ...STYLE_CLASSES);
				row.offsetWidth;
			}
			row.classList.add(ROW_IN_CLASS, styleCls);
			marked.add(row);
		}
	}
	function syncEnabled() {
		const next = options.getState();
		if (!anyMotionEnabled(next)) {
			pending = [];
			clearMarked();
		} else if (!next.selection && state$1.selection) for (const row of document.querySelectorAll(`.${SELECT_ANIMATION_CLASS}`)) row.classList.remove(SELECT_ANIMATION_CLASS);
		state$1 = next;
		if (anyMotionEnabled(state$1)) {
			flush();
			scanTreeBoot();
		}
	}
	/**
	* One-shot boot scan for the sidebar tree: the tree can mount before the
	* engine installs (page-restored session), so its items would never reach
	* the observer. Marks whatever the observer missed with the load stagger,
	* and traces the persistent selection box on the restored active item.
	* Retries briefly until the tree has mounted.
	*/
	function scanTreeBoot() {
		if (disposed || !anyMotionEnabled(state$1)) return;
		const items = [...document.querySelectorAll(TREE_ITEM)].filter(isTreeItem);
		if (items.length === 0 && bootAttempts < MAX_SWITCH_RETRIES) {
			bootAttempts += 1;
			bootTimer = window.setTimeout(scanTreeBoot, SWITCH_RETRY_MS);
			return;
		}
		if (bootScanned) return;
		bootScanned = true;
		const fresh = items.filter((item) => !item.classList.contains(ROW_IN_CLASS));
		if (fresh.length > 0 && state$1.sidebar) applyBatch(fresh, true);
		const selected = items.find((item) => item.getAttribute("aria-selected") === "true");
		if (selected !== void 0) playSelectAnimation(selected);
	}
	function flush() {
		if (pending.length === 0) return;
		const now = performance.now();
		const fresh = pending.filter((batch) => now - batch.time <= FRESHNESS_WINDOW_MS);
		for (const batch of fresh) {
			const isTree = batch.rows[0] !== void 0 && isTreeItem(batch.rows[0]);
			if (isTree ? !state$1.sidebar : !state$1.transcript) continue;
			applyBatch(batch.rows, batch.load);
			for (const row of batch.rows) if (isTreeItem(row) && row.getAttribute("aria-selected") === "true") playSelectAnimation(row);
		}
		pending = [];
	}
	/**
	* Selection-box entrance: the tree item that just became the active
	* conversation fades a selection box in and keeps it (the class stays until
	* the item loses selection). Replays on every visit (the class is
	* force-restarted), independent of row reuse.
	*/
	function playSelectAnimation(row) {
		if (disposed || !state$1.selection) return;
		row.classList.remove(SELECT_ANIMATION_CLASS);
		row.offsetWidth;
		row.classList.add(SELECT_ANIMATION_CLASS);
	}
	const observer = new MutationObserver((mutations) => {
		const byParent = new Map();
		const removedByParent = new Set();
		const touched = [];
		const seen = new Set();
		for (const mutation of mutations) {
			if (mutation.type === "attributes") {
				if (mutation.attributeName === "aria-selected") {
					const target = mutation.target;
					if (target instanceof HTMLElement && target.matches(TREE_ITEM)) if (target.getAttribute("aria-selected") === "true") playSelectAnimation(target);
					else target.classList.remove(SELECT_ANIMATION_CLASS);
				}
				continue;
			}
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) {
				if (!(node instanceof HTMLElement)) continue;
				const rows = [];
				if (node.matches(ANCHOR) || node.matches(TREE_ITEM)) rows.push(node);
				else for (const inner of node.querySelectorAll(ITEM_SELECTOR)) rows.push(inner);
				for (const row of rows) {
					if (seen.has(row)) continue;
					seen.add(row);
					const parent = row.parentElement;
					if (parent === null) continue;
					const list = byParent.get(parent);
					if (list === void 0) byParent.set(parent, [row]);
					else list.push(row);
					touched.push(parent);
				}
			}
			for (const node of mutation.removedNodes) {
				if (!(node instanceof HTMLElement)) continue;
				const hadItems = node.matches(ANCHOR) || node.querySelector(ANCHOR) !== null || node.matches(TREE_ITEM) || node.querySelector(TREE_ITEM) !== null;
				if (!hadItems) continue;
				const parent = node.matches(ANCHOR) || node.matches(TREE_ITEM) ? mutation.target : node;
				if (!(parent instanceof Element)) continue;
				removedByParent.add(parent);
				touched.push(parent);
			}
		}
		const batches = [];
		for (const [parent, rows] of byParent) {
			const wasEmpty = (lastCount.get(parent) ?? 0) === 0;
			batches.push({
				rows,
				load: removedByParent.has(parent) || wasEmpty,
				time: performance.now()
			});
		}
		for (const parent of touched) lastCount.set(parent, parent.querySelectorAll(ITEM_SELECTOR).length);
		if (state$1.transcript || state$1.sidebar) for (const batch of batches) {
			if (batch.rows[0] !== void 0 && isTreeItem(batch.rows[0])) {
				if (!state$1.sidebar) continue;
				applyBatch(batch.rows, batch.load);
				for (const row of batch.rows) if (row.getAttribute("aria-selected") === "true") playSelectAnimation(row);
				continue;
			}
			if (state$1.transcript) applyBatch(batch.rows, batch.load);
		}
		else {
			pending.push(...batches.filter((batch) => {
				if (batch.load) return true;
				return batch.rows[0] !== void 0 && !isTreeItem(batch.rows[0]);
			}));
			if (pending.length > MAX_PENDING_BATCHES) pending.splice(0, pending.length - MAX_PENDING_BATCHES);
		}
	});
	observer.observe(document.body ?? document.documentElement, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["aria-selected"]
	});
	const unsubscribe = options.subscribe(syncEnabled);
	syncEnabled();
	/**
	* Force-replay the entrance on the transcript rows (load batch:
	* document-order stagger). Retries briefly while the host is still
	* committing the new transcript, so a slow switch still animates.
	*/
	function tryReplay() {
		if (disposed || !anyMotionEnabled(state$1)) return;
		const rows = [...document.querySelectorAll(ANCHOR)].filter(isChatRow);
		const flow = document.querySelector("[data-chat-flow]");
		if (rows.length === 0 && flow === null && switchAttempts < MAX_SWITCH_RETRIES) {
			switchAttempts += 1;
			switchTimer = window.setTimeout(tryReplay, SWITCH_RETRY_MS);
			return;
		}
		if (rows.length > 0 && state$1.transcript) applyBatch(rows, true);
		if (flow !== null && state$1.transcript) panelEntrance(flow);
	}
	function panelEntrance(el) {
		classEntrance(el, PANEL_ANIMATION_CLASS);
	}
	/** Restart one animation class on an element (drop, reflow, re-add). */
	function classEntrance(el, cls) {
		el.classList.remove(cls);
		el.offsetWidth;
		el.classList.add(cls);
	}
	/**
	* Schedule the blank-session (new conversation) entrance: apply the style
	* class the moment the host renders the welcome dialog into the composer
	* seat. One-shot per signal; a same-frame fallback covers the case where
	* the content was already rendered before the signal arrived.
	*/
	function scheduleComposerEntrance(style) {
		const composer = document.querySelector("[data-composer-seat]");
		if (composer === null) return;
		let applied = false;
		const apply$1 = () => {
			if (disposed || applied) return;
			const current = document.querySelector("[data-composer-seat]");
			if (current === null) return;
			applied = true;
			classEntrance(current, styleClass(style));
		};
		const observer$1 = new MutationObserver(() => {
			observer$1.disconnect();
			const latest = options.getState();
			if (!latest.blank || !latest.newChat) return;
			apply$1();
		});
		observer$1.observe(composer, {
			childList: true,
			subtree: true
		});
		requestAnimationFrame(() => {
			observer$1.disconnect();
			const latest = options.getState();
			if (latest.blank && latest.newChat) apply$1();
		});
	}
	return {
		dispose: () => {
			disposed = true;
			observer.disconnect();
			unsubscribe();
			window.clearTimeout(switchTimer);
			window.clearTimeout(bootTimer);
			pending = [];
			clearMarked();
		},
		notifySessionSwitch: () => {
			if (disposed) return;
			notifyCount += 1;
			const latest = options.getState();
			if (latest.newChat) scheduleComposerEntrance(latest.newChatStyle);
			window.clearTimeout(switchTimer);
			switchAttempts = 0;
			switchTimer = window.setTimeout(tryReplay, SWITCH_REPLAY_MS);
		}
	};
}

//#endregion
//#region src/client/settings-scope.ts
const isSame = (left, right) => JSON.stringify(left) === JSON.stringify(right);
/**
* Retired keys from earlier versions (wallpaper / glass levels / per-surface
* opacity / material presets / switch style / thinking orb). They stay
* readable in old settings documents but never enter the explicit layer.
*/
const LEGACY_FIELDS = new Set([
	"wallpaper",
	"glass",
	"autoAccent",
	"surfaceOpacity",
	"sidebarOpacity",
	"chatSurfaceOpacity",
	"inputOpacity",
	"codeBlockOpacity",
	"darkSurfaceOpacity",
	"gradient",
	"darkScrim",
	"scrollbarAccent",
	"vignette",
	"cornerRadius",
	"surfaceShadow",
	"focusGlow",
	"wallpaperTone",
	"darkAccent",
	"myPresets",
	"switchStyle",
	"thinkingOrbEnabled",
	"liquidGlassFill",
	"liquidGlassSaturate",
	"liquidGlassBrightness",
	"liquidGlassRefractionHeight",
	"liquidGlassDispersion",
	"liquidGlassRim",
	"liquidGlassSheen",
	"liquidGlassSheenSpeed",
	"liquidGlassDepth",
	"liquidGlassSurfaceCode"
]);
const defaultOf = (field) => DEFAULTS[field];
/** Slice a raw settings object down to the fields that differ from defaults. */
const explicitFrom = (source) => {
	const out = {};
	if (source === void 0 || source === null || typeof source !== "object") return out;
	for (const [key, next] of Object.entries(source)) {
		if (key === "preset" || LEGACY_FIELDS.has(key)) continue;
		if (next === void 0) continue;
		if (isSame(defaultOf(key), next)) continue;
		out[key] = next;
	}
	return out;
};
/**
* Create the settings scope over the Host settings remote.
* @param remote - the `ctx.remote.settings` face.
* @param config - the loader-layer config (initial explicit values).
* @returns the scope handle.
*/
function createSettingsScope(remote, config) {
	const KEY = "dsu:ui-custom";
	const NS$1 = UI_CUSTOM_SETTINGS_NS;
	const presetOf = (source) => {
		const id = typeof source === "object" && source !== null ? source.preset : void 0;
		return resolvePreset(typeof id === "string" ? id : "");
	};
	let explicit = explicitFrom(config);
	let preset$1 = presetOf(config);
	/**
	* Build the resolved section: theme fields go through normalizeConfig, every
	* other settings field (motion / history / marketplace / features …) passes
	* through from the explicit layer. Dropping them would freeze those sections
	* on their fallback defaults.
	*/
	const buildValue = () => {
		const normalized = normalizeConfig(explicit, preset$1);
		const out = { ...normalized };
		for (const [key, next] of Object.entries(explicit)) if (!(key in out)) out[key] = next;
		return out;
	};
	let value = buildValue();
	let revision;
	/**
	* Every optimistic edit + its Host write runs through one queue. Two
	* concurrent mutate() calls would carry the same revision and the Host
	* refuses the second with SETTINGS_CONFLICT (which used to leave the panel
	* showing "有个参数没能写入设置" and, worse, stop all later writes).
	*/
	let queue = Promise.resolve();
	const enqueue = (task) => {
		const run = queue.then(task, task);
		queue = run.then(() => void 0, () => void 0);
		return run;
	};
	let snap = {
		status: "ready",
		value,
		writable: true
	};
	const listeners$1 = new Set();
	/** Snapshot identity is stable between changes (React's useSyncExternalStore contract). */
	const snapshot = () => snap;
	const emit = () => {
		snap = {
			status: "ready",
			value,
			writable: true
		};
		for (const listener of [...listeners$1]) try {
			listener(snap);
		} catch {}
	};
	const mirror = () => {
		try {
			window.localStorage.setItem(KEY, JSON.stringify({
				preset: preset$1,
				explicit
			}));
		} catch {}
	};
	const adopt = (view) => {
		if (view === void 0 || view === null || typeof view !== "object") return;
		const settingsView = view;
		if (typeof settingsView.revision === "number") {
			if (revision !== void 0 && settingsView.revision < revision) return;
			revision = settingsView.revision;
		}
		const incoming = settingsView.value;
		if (incoming === void 0 || incoming === null || typeof incoming !== "object") return;
		preset$1 = presetOf(incoming);
		const fromLoader = explicitFrom(config);
		const fromHost = explicitFrom(incoming);
		for (const key of Object.keys(fromLoader)) if (!(key in fromHost)) fromHost[key] = fromLoader[key];
		for (const key of LG_FIELDS) {
			if (!(key in explicit)) continue;
			if (!(key in fromHost) || fromHost[key] === DEFAULTS[key]) fromHost[key] = explicit[key];
		}
		explicit = fromHost;
		value = buildValue();
		mirror();
		emit();
	};
	/**
	* Host revision refusal (`SETTINGS_CONFLICT`) — the write should be re-read
	* and retried, not treated as a permanent failure. The RPC error may carry
	* the code on the object or only in its message (`settings namespace "…"
	* changed since it was read (expected revision N, now M)`).
	*/
	const isConflict = (error) => {
		if (error !== null && typeof error === "object") {
			const record = error;
			if (/settings\/conflict|conflict|stale/i.test(String(record.code ?? ""))) return true;
			return /changed since it was read|settings\/conflict|revision conflict/i.test(String(record.message ?? ""));
		}
		return /changed since it was read|settings\/conflict|revision conflict/i.test(String(error));
	};
	const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
	/**
	* Push ops through the Host. Resolves true when accepted, false when the
	* remote service rejected/unavailable; callers revert their optimistic
	* local change on false so the UI never shows a phantom write.
	*
	* Conflict refusals re-read the namespace revision and retry a few times;
	* other refusals fail this write only, never disables later writes (a
	* transient rejection used to poison the whole session until reload).
	*/
	const write = async (ops) => {
		let lastError;
		const maxAttempts = 4;
		for (let attempt = 0; attempt < maxAttempts; attempt++) try {
			const answer = await remote.mutate(NS$1, ops, revision);
			if (answer !== null && typeof answer === "object" && answer.ok === false) throw answer.error ?? new Error("settings/rejected");
			const view = answer !== null && typeof answer === "object" && answer.ok === true ? answer.value : answer;
			if (view !== null && view !== void 0 && typeof view.revision === "number") revision = view.revision;
			return true;
		} catch (error) {
			lastError = error;
			if (!isConflict(error) || attempt === maxAttempts - 1) break;
			try {
				const view = await fetchView();
				if (view?.revision !== void 0) revision = view.revision;
				else await wait(40 * (attempt + 1));
			} catch {
				await wait(40 * (attempt + 1));
			}
		}
		console.warn("ui-custom: settings write rejected; the optimistic change was reverted", lastError);
		return false;
	};
	/** Read this namespace's Host view (value + revision). */
	const fetchView = async () => {
		const described = await remote.describe();
		const namespaces = described?.ok === true ? described.value?.namespaces ?? [] : described?.namespaces ?? [];
		return namespaces.find((entry) => entry.ns === NS$1);
	};
	const refresh = async () => {
		try {
			const view = await fetchView();
			if (view !== void 0) adopt(view);
		} catch (error) {
			console.warn("ui-custom: settings service unavailable, using the loader config", error);
		}
	};
	try {
		const raw = window.localStorage.getItem(KEY);
		if (raw !== null) {
			const cached = JSON.parse(raw);
			if (cached?.explicit !== void 0) explicit = {
				...explicitFrom(cached.explicit),
				...explicit
			};
			if (typeof cached?.preset === "string" && cached.preset !== "") preset$1 = resolvePreset(cached.preset);
			value = buildValue();
		}
	} catch {}
	refresh();
	return {
		get value() {
			return value;
		},
		getSnapshot: snapshot,
		subscribe(listener) {
			listeners$1.add(listener);
			return () => {
				listeners$1.delete(listener);
			};
		},
		set(field, next) {
			return enqueue(async () => {
				const previous = { ...explicit };
				const reverted = isSame(defaultOf(field), next);
				if (reverted) delete explicit[field];
				else explicit[field] = next;
				value = buildValue();
				mirror();
				emit();
				const ok = await write([{
					op: reverted ? "unset" : "set",
					path: [field],
					value: next
				}]);
				if (!ok) {
					explicit = previous;
					value = buildValue();
					mirror();
					emit();
				}
				return ok;
			});
		},
		unset(field) {
			return enqueue(async () => {
				const previous = { ...explicit };
				delete explicit[field];
				value = buildValue();
				mirror();
				emit();
				const ok = await write([{
					op: "unset",
					path: [field]
				}]);
				if (!ok) {
					explicit = previous;
					value = buildValue();
					mirror();
					emit();
				}
				return ok;
			});
		},
		setMany(entries) {
			return enqueue(async () => {
				const previous = { ...explicit };
				const ops = [];
				for (const [field, next] of entries) {
					const reverted = isSame(defaultOf(field), next);
					if (reverted) delete explicit[field];
					else explicit[field] = next;
					ops.push({
						op: reverted ? "unset" : "set",
						path: [field],
						value: next
					});
				}
				value = buildValue();
				mirror();
				emit();
				const ok = await write(ops);
				if (!ok) {
					explicit = previous;
					value = buildValue();
					mirror();
					emit();
				}
				return ok;
			});
		},
		unsetMany(fields) {
			return enqueue(async () => {
				const previous = { ...explicit };
				for (const field of fields) delete explicit[field];
				value = buildValue();
				mirror();
				emit();
				const ok = await write(fields.map((field) => ({
					op: "unset",
					path: [field]
				})));
				if (!ok) {
					explicit = previous;
					value = buildValue();
					mirror();
					emit();
				}
				return ok;
			});
		}
	};
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\custom.module.css.mjs
const css$1 = "html[data-dsu-active=\"1\"] body{zoom:var(--dsu-font-scale, 1);--dsw-font-family: var(--dsu-font);--ds-font-family-code: var(--dsu-code-font);font-family:var(--dsw-font-family);--dsw-static-deepseek-50: color-mix(in srgb, var(--dsu-accent, #4176e6) 15%, white);--dsw-static-deepseek-100: color-mix(in srgb, var(--dsu-accent, #4176e6) 30%, white);--dsw-static-deepseek-200: color-mix(in srgb, var(--dsu-accent, #4176e6) 45%, white);--dsw-static-deepseek-300: color-mix(in srgb, var(--dsu-accent, #4176e6) 62%, white);--dsw-static-deepseek-400: color-mix(in srgb, var(--dsu-accent, #4176e6) 78%, white);--dsw-static-deepseek-450: color-mix(in srgb, var(--dsu-accent, #4176e6) 92%, white);--dsw-static-deepseek-500: var(--dsu-accent, #4176e6);--dsw-static-deepseek-600: color-mix(in srgb, var(--dsu-accent, #4176e6) 85%, black);--dsw-static-deepseek-700-delete: color-mix(in srgb, var(--dsu-accent, #4176e6) 75%, black);--dsw-static-deepseek-800: color-mix(in srgb, var(--dsu-accent, #4176e6) 60%, black);--dsw-static-deepseek-900: color-mix(in srgb, var(--dsu-accent, #4176e6) 45%, black);--dsw-alias-brand-primary: var(--dsw-static-deepseek-500);--dsw-alias-brand-primary-new-colorprimary-new-color: var(--dsw-static-deepseek-450);--dsw-alias-brand-text: var(--dsw-static-deepseek-600);--dsw-alias-button-primary-fill: var(--dsw-alias-brand-primary);--dsw-alias-button-primary-hover: var(--dsw-static-deepseek-600);--dsw-alias-interactive-bg-active: color-mix(in srgb, var(--dsu-accent, #4176e6) 16%, transparent);--dsw-alias-interactive-bg-hover-accent: color-mix(in srgb, var(--dsu-accent, #4176e6) 14%, transparent)}html[data-dsu-active=\"1\"] body[data-ds-dark-theme]{--dsw-alias-brand-primary: var(--dsw-static-deepseek-400);--dsw-alias-button-primary-fill: var(--dsw-static-deepseek-400);--dsw-alias-button-primary-hover: var(--dsw-static-deepseek-400);--dsw-alias-brand-text: var(--dsw-static-deepseek-300)}html[data-dsu-lg=\"1\"] body{--dsw-alias-bg-base: color-mix(in srgb, var(--dsw-static-neutral-bluish-00) var(--dsu-surface-alpha, 100%), transparent);--dsw-specific-sidebar-fill: color-mix(in srgb, var(--dsw-static-neutral-bluish-50) var(--dsu-surface-alpha, 100%), transparent);--dsw-chat-surface: color-mix(in srgb, var(--dsw-static-neutral-bluish-00) var(--dsu-surface-alpha, 100%), transparent);--dsw-specific-input-major: color-mix(in srgb, var(--dsw-static-neutral-bluish-00) var(--dsu-surface-alpha, 100%), transparent);--dsw-alias-markdown-code-block: color-mix(in srgb, var(--dsw-static-deepseek-50) var(--dsu-surface-alpha, 100%), transparent);--dsw-alias-markdown-code-block-banner: color-mix(in srgb, var(--dsw-static-deepseek-100) calc(var(--dsu-surface-alpha, 100%) + 10%), transparent);--dsw-alias-markdown-inline-code: color-mix(in srgb, var(--dsw-static-deepseek-100) calc(var(--dsu-surface-alpha, 100%) + 15%), transparent)}html[data-dsu-lg=\"1\"] body[data-ds-dark-theme]{--dsw-alias-bg-base: color-mix(in srgb, var(--dsw-static-neutral-bluish-950) var(--dsu-surface-alpha, 100%), transparent);--dsw-specific-sidebar-fill: color-mix(in srgb, var(--dsw-static-neutral-bluish-950) var(--dsu-surface-alpha, 100%), transparent);--dsw-chat-surface: color-mix(in srgb, var(--dsw-static-neutral-bluish-950) var(--dsu-surface-alpha, 100%), transparent);--dsw-specific-input-major: color-mix(in srgb, var(--dsw-static-neutral-bluish-850) var(--dsu-surface-alpha, 100%), transparent);--dsw-alias-markdown-code-block: color-mix(in srgb, var(--dsw-static-neutral-bluish-900) var(--dsu-surface-alpha, 100%), transparent);--dsw-alias-markdown-code-block-banner: color-mix(in srgb, var(--dsw-static-neutral-bluish-850) calc(var(--dsu-surface-alpha, 100%) + 10%), transparent);--dsw-alias-markdown-inline-code: color-mix(in srgb, var(--dsw-static-deepseek-900) calc(var(--dsu-surface-alpha, 100%) + 15%), transparent)}:root{--dsu-control-h: 32px;--dsu-control-radius: 6px;--dsu-pill-radius: 999px;--dsu-label-col: 140px;--dsu-font-xs: 11px;--dsu-font-sm: 12px;--dsu-font-md: 13px;--dsu-font-lg: 16px;--dsu-space-1: 4px;--dsu-space-2: 8px;--dsu-space-3: 12px;--dsu-space-4: 16px}:is(button,[role=button],a[href],input,select,textarea,[role=tab],[role=menuitem]):focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}[class*=_navCell]:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary))!important;outline-offset:-2px!important}";
const tagId$1 = "@linrx-223/dsh-LiquidGlass-ui/custom.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$1;
	tag.textContent = css$1;
	document.head.appendChild(tag);
}

//#endregion
//#region \0dsh-css:D:\前端ui\.workbuddy\dsh-messy-ui-remote\src\client\global-ui.module.css.mjs
const css = "html[data-dsu-active=\"1\"]{--dsu-ui-rim: light-dark(rgb(15 23 42 / .09), rgb(255 255 255 / .13));--dsu-ui-rim-strong: light-dark(rgb(15 23 42 / .17), rgb(255 255 255 / .24));--dsu-ui-fill-1: light-dark(rgb(255 255 255 / .44), rgb(255 255 255 / .045));--dsu-ui-fill-2: light-dark(rgb(255 255 255 / .66), rgb(255 255 255 / .075));--dsu-ui-fill-3: light-dark(rgb(255 255 255 / .86), rgb(255 255 255 / .11));--dsu-ui-inset: inset 0 1px 0 light-dark(rgb(255 255 255 / .9), rgb(255 255 255 / .08));--dsu-ui-shadow: 0 6px 18px rgb(15 23 42 / .07);--dsu-ui-shadow-lg: 0 18px 44px rgb(15 23 42 / .14);--dsu-ui-accent: var(--dsu-accent, #4176e6);--dsu-ui-accent-soft: color-mix(in srgb, var(--dsu-ui-accent) 15%, transparent);--dsu-ui-accent-strong: color-mix(in srgb, var(--dsu-ui-accent) 26%, transparent);--dsu-ui-accent-rim: color-mix(in srgb, var(--dsu-ui-accent) 38%, transparent);--dsu-ui-accent-ink: light-dark(color-mix(in srgb, var(--dsu-ui-accent) 78%, #0b1220), color-mix(in srgb, var(--dsu-ui-accent) 58%, white));--dsu-ui-ease: cubic-bezier(.22, 1, .36, 1);--dsu-ui-fast: .2s var(--dsu-ui-ease);--dsu-ui-press: .15s cubic-bezier(.2, .8, .2, 1)}html[data-dsu-active=\"1\"] body[data-ds-dark-theme]{--dsu-ui-shadow: 0 8px 22px rgb(0 0 0 / .26);--dsu-ui-shadow-lg: 0 22px 54px rgb(0 0 0 / .42)}html[data-dsu-active=\"1\"] ::selection{background:color-mix(in srgb,var(--dsu-ui-accent) 34%,transparent);color:inherit}html[data-dsu-active=\"1\"] :is(input,textarea,[contenteditable=true]){caret-color:var(--dsu-ui-accent)}html[data-dsu-active=\"1\"] ::-webkit-scrollbar{width:10px;height:10px}html[data-dsu-active=\"1\"] ::-webkit-scrollbar-track,html[data-dsu-active=\"1\"] ::-webkit-scrollbar-corner{background:transparent}html[data-dsu-active=\"1\"] ::-webkit-scrollbar-thumb{border:3px solid transparent;border-radius:999px;background:light-dark(rgb(15 23 42 / .18),rgb(255 255 255 / .16));background-clip:padding-box}html[data-dsu-active=\"1\"] ::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb,var(--dsu-ui-accent) 46%,transparent);background-clip:padding-box}html[data-dsu-active=\"1\"] [class*=_logoRow] [class*=_iconButton]{border-radius:9px;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_logoRow] [class*=_iconButton]:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] button[class*=_newSession]{border-radius:11px;background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .7),rgb(255 255 255 / .09)),transparent 64%),var(--dsu-ui-fill-1);box-shadow:var(--dsu-ui-inset),inset 0 0 0 1px var(--dsu-ui-rim),var(--dsu-ui-shadow);font-weight:600;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast),color var(--dsu-ui-fast),transform var(--dsu-ui-press)}html[data-dsu-active=\"1\"] button[class*=_newSession]:hover{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .8),rgb(255 255 255 / .14)),transparent 64%),var(--dsu-ui-accent-soft);box-shadow:var(--dsu-ui-inset),inset 0 0 0 1px var(--dsu-ui-accent-rim),var(--dsu-ui-shadow);color:var(--dsu-ui-accent-ink)}html[data-dsu-active=\"1\"] button[class*=_newSession]:active{transform:scale(.97)}html[data-dsu-active=\"1\"] [class*=_panelRow]{border-radius:10px;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_panelRow]:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [class*=_panelRow]:hover [class*=_panelGlyph]{color:var(--dsu-ui-accent);opacity:1}html[data-dsu-active=\"1\"] [class*=_panelGlyph]{opacity:.7;transition:color var(--dsu-ui-fast),opacity var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_sectionLabel]{font-size:10.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;opacity:.62}html[data-dsu-active=\"1\"] [class*=_sectionHeader] button{border-radius:8px;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_sectionHeader] button:hover{background:var(--dsu-ui-fill-2);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [class*=_projectRow],html[data-dsu-active=\"1\"] [class*=_sessionRow]{border-radius:10px;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_projectRow]:hover,html[data-dsu-active=\"1\"] [class*=_sessionRow]:hover{background:var(--dsu-ui-fill-2)}html[data-dsu-active=\"1\"] [class*=_sessionRow][aria-selected=true]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .4),rgb(255 255 255 / .07)),transparent 70%),var(--dsu-ui-accent-soft)}html[data-dsu-active=\"1\"] [class*=_sessionRow][aria-selected=true] [class*=_title]{color:var(--dsw-alias-label-primary);font-weight:600}html[data-dsu-active=\"1\"] [class*=_rowActions] [class*=_iconButton]{border-radius:7px;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_rowActions] [class*=_iconButton]:hover{background:var(--dsu-ui-fill-3);color:var(--dsu-alias-label-primary, inherit)}html[data-dsu-active=\"1\"] [class*=_timestamp]{font-variant-numeric:tabular-nums}html[data-dsu-active=\"1\"] [class*=_footArea]{box-shadow:inset 0 1px 0 var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [class*=_footArea] button{border-radius:10px;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_footArea] button:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] header[data-window-drag]{box-shadow:inset 0 -1px 0 var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] header[data-window-drag] [class*=_crumbs]{font-weight:600}html[data-dsu-active=\"1\"] [data-conversation-tabs]{gap:2px;padding:3px;border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim),var(--dsu-ui-inset)}html[data-dsu-active=\"1\"] [data-conversation-tabs] [role=tab]{border-radius:999px;margin:0;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;height:25px;min-height:25px;color:var(--dsw-alias-label-secondary);font-weight:500;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-conversation-tabs] [role=tab]:after{content:none!important;display:none!important}html[data-dsu-active=\"1\"] [data-conversation-tabs] [role=tab]:hover{background:var(--dsu-ui-fill-2);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [data-conversation-tabs] [role=tab][aria-selected=true]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .85),rgb(255 255 255 / .18)),transparent 72%),var(--dsu-ui-accent-strong);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim),inset 0 1px #ffffff38,0 1px 4px #0000002e;color:var(--dsw-alias-label-primary);font-weight:600}html[data-dsu-active=\"1\"] header[data-window-drag] button[class*=_ghost]{border-radius:9px;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] header[data-window-drag] button[class*=_ghost]:hover{background:var(--dsu-ui-fill-2)}html[data-dsu-active=\"1\"] [class*=MarkdownRender_bubble]{border-radius:20px;background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .75),rgb(255 255 255 / .11)),transparent 68%),var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim),inset 0 1px #fff3,var(--dsu-ui-shadow);transition:box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=MarkdownRender_bubble]:hover{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsu-ui-accent) 52%,transparent),inset 0 1px #ffffff42,var(--dsu-ui-shadow)}html[data-dsu-active=\"1\"] [class*=MarkdownRender_refChip]{border-radius:6px;background:var(--dsu-ui-accent-strong);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim)}html[data-dsu-active=\"1\"] [class*=MarkdownRender_imageItem]{border-radius:14px;box-shadow:inset 0 0 0 1px var(--dsu-ui-rim),var(--dsu-ui-shadow)}html[data-dsu-active=\"1\"] [class*=MarkdownRender_action]:not([class*=MarkdownRender_actions]){border-radius:999px;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=MarkdownRender_action]:not([class*=MarkdownRender_actions]):hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [data-conversation-content] :is(h1,h2,h3,h4){letter-spacing:-.01em}html[data-dsu-active=\"1\"] [data-conversation-content] :is(h1,h2){text-wrap:balance}html[data-dsu-active=\"1\"] [data-conversation-content] a{color:var(--dsu-ui-accent-ink);text-decoration-color:var(--dsu-ui-accent-rim);text-underline-offset:2px}html[data-dsu-active=\"1\"] [data-conversation-content] a:hover{text-decoration-color:var(--dsu-ui-accent)}html[data-dsu-active=\"1\"] [data-conversation-content] :is(ul,ol)>li::marker{color:var(--dsu-ui-accent)}html[data-dsu-active=\"1\"] [data-conversation-content] blockquote{padding:8px 12px;border-radius:10px;background:var(--dsu-ui-fill-1);box-shadow:inset 2px 0 0 var(--dsu-ui-accent),inset 0 0 0 1px var(--dsu-ui-rim);color:var(--dsw-alias-label-secondary)}html[data-dsu-active=\"1\"] [data-conversation-content] hr{border:0;height:1px;background:linear-gradient(90deg,transparent,var(--dsu-ui-rim-strong),transparent)}html[data-dsu-active=\"1\"] [data-conversation-content] mark{border-radius:4px;background:var(--dsu-ui-accent-strong);color:inherit}html[data-dsu-active=\"1\"] [data-conversation-content] table{border-collapse:separate;border-spacing:0;border-radius:12px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--dsu-ui-rim),var(--dsu-ui-shadow)}html[data-dsu-active=\"1\"] [data-conversation-content] thead th{background:var(--dsu-ui-fill-2);font-weight:600}html[data-dsu-active=\"1\"] [data-conversation-content] :is(th,td){border-bottom:1px solid var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [data-conversation-content] tr:last-child :is(th,td){border-bottom:0}html[data-dsu-active=\"1\"] [data-conversation-content] code:not(pre code){padding:1px 6px;border-radius:6px;background:var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim),inset 0 1px #ffffff1a;color:var(--dsu-ui-accent-ink);font-size:.9em}html[data-dsu-active=\"1\"] [class*=_fenceSeat] [class*=md-code-block]{border-radius:14px;overflow:hidden;background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .5),rgb(255 255 255 / .05)),transparent 46%),var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim),var(--dsu-ui-shadow)}html[data-dsu-active=\"1\"] [data-code-block-banner]{background:var(--dsu-ui-fill-1);box-shadow:inset 0 -1px 0 var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [data-code-block-banner] button{border-radius:7px;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-code-block-banner] button:hover{background:var(--dsu-ui-fill-2);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [data-code-block-content] pre{font-variant-ligatures:none}html[data-dsu-active=\"1\"] [data-code-block-content]::-webkit-scrollbar{height:8px}html[data-dsu-active=\"1\"] [data-chat-flow-kind=tool-call] [class*=_root_l4nv8_9]{border-radius:12px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim),inset 0 1px #ffffff0f;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-chat-flow-kind=tool-call] [class*=_root_l4nv8_9]:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim-strong),inset 0 1px #ffffff14}html[data-dsu-active=\"1\"] [data-tool][data-state=error] [class*=_root_l4nv8_9]{box-shadow:inset 0 0 0 1px color-mix(in srgb,#ff6b6b 46%,transparent)}html[data-dsu-active=\"1\"] [data-disclosure-row]{border-radius:10px;transition:background var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-disclosure-row]:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}html[data-dsu-active=\"1\"] [data-turn-process]{border-radius:999px;padding-inline:10px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-turn-process]:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim-strong);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [data-turn-tail] button{border-radius:999px;transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-turn-tail] button:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_add]{border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);color:var(--dsw-alias-label-secondary);transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast),transform var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_add]:hover{background:var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim);color:var(--dsu-ui-accent-ink)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_add]:active{transform:scale(.94)}html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.permission\"] button,html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.plan\"] button,html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.model\"] button,html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.right\"] button{border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.permission\"] button:hover,html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.plan\"] button:hover,html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.model\"] button:hover,html[data-dsu-active=\"1\"] [data-slot=\"conversation.input.right\"] button:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [data-composer-card]{outline:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 14%,transparent);outline-offset:-1px;transition:outline-color .16s ease,box-shadow .16s ease}html[data-dsu-active=\"1\"] [data-composer-card]:hover{outline-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent)}html[data-dsu-active=\"1\"] [data-composer-card]:focus-within{outline-color:color-mix(in srgb,var(--dsu-ui-accent) 62%,transparent);box-shadow:var(--dsu-lg-shadow, 0 5px 32px rgb(0 0 0 / .14)),0 0 0 3px color-mix(in srgb,var(--dsu-ui-accent) 16%,transparent),inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 20%,transparent)!important}@keyframes global_ui_dsuGlassFieldShake{0%,to{translate:0}20%{translate:-2px}40%{translate:2px}60%{translate:-2px}80%{translate:2px}}html[data-dsu-active=\"1\"] [data-composer-card]:has([aria-invalid=true]){outline-color:color-mix(in srgb,#ff5d5d 70%,transparent);animation:global_ui_dsuGlassFieldShake .2s cubic-bezier(.42,0,1,1)}html[data-dsu-active=\"1\"] [data-composer-card] button[data-dsu-clear]{flex:none;display:grid;place-items:center;width:22px;height:22px;margin-right:2px;padding:0;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 18%,transparent);border-radius:50%;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 24%,transparent);color:var(--dsw-alias-label-secondary);opacity:0;transform:scale(.4);filter:blur(6px);pointer-events:none;cursor:pointer;transition:opacity .15s cubic-bezier(.2,.8,.2,1),transform .15s cubic-bezier(.2,.8,.2,1),filter .15s cubic-bezier(.2,.8,.2,1),background .15s ease,color .15s ease}html[data-dsu-active=\"1\"] [data-composer-card] button[data-dsu-clear][data-on=\"1\"]{opacity:.72;transform:none;filter:none;pointer-events:auto;transition-duration:.3s;transition-delay:.15s}html[data-dsu-active=\"1\"] [data-composer-card] button[data-dsu-clear]:hover{opacity:1;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [data-composer-card] button[data-dsu-clear]:focus-visible{outline:2px solid var(--dsu-ui-accent);outline-offset:1px;opacity:1}html[data-dsu-active=\"1\"] [data-composer-card] button[data-dsu-clear] svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2.25;stroke-linecap:round}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary]{position:relative;border:1px solid color-mix(in srgb,var(--dsu-ui-accent) 58%,transparent);border-radius:999px;background:linear-gradient(180deg,rgb(255 255 255 / .26),transparent 62%),color-mix(in srgb,var(--dsu-ui-accent) 82%,#000);box-shadow:inset 0 1px #ffffff57,inset 0 -1px #0003,0 4px 14px color-mix(in srgb,var(--dsu-ui-accent) 34%,transparent);color:#fff;transition:transform .15s cubic-bezier(.2,.8,.2,1),border-color .2s cubic-bezier(.22,1,.36,1),background-color .2s cubic-bezier(.22,1,.36,1),box-shadow .2s cubic-bezier(.22,1,.36,1),filter .2s cubic-bezier(.22,1,.36,1)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary]:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsu-ui-accent) 78%,transparent);filter:brightness(1.07);box-shadow:inset 0 1px #fff6,inset 0 -1px #0003,0 6px 20px color-mix(in srgb,var(--dsu-ui-accent) 48%,transparent)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary]:active:not(:disabled){transform:scale(.95)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary]:focus-visible{outline:2px solid var(--dsu-ui-accent);outline-offset:2px}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary]:disabled{border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .08),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 8%,transparent);box-shadow:inset 0 1px #ffffff1f;color:color-mix(in srgb,var(--dsw-alias-label-on-color) 60%,transparent);filter:none;opacity:.5}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-sending]:disabled{border-color:color-mix(in srgb,var(--dsu-ui-accent) 58%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .26),transparent 62%),color-mix(in srgb,var(--dsu-ui-accent) 82%,#000);box-shadow:inset 0 1px #ffffff57,inset 0 -1px #0003,0 4px 14px color-mix(in srgb,var(--dsu-ui-accent) 34%,transparent);color:#fff;opacity:1}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send]{display:inline-flex;align-items:center;justify-content:center;gap:5px;width:auto;min-width:32px;padding:0 11px 0 9px;overflow:hidden}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send]:after{content:attr(data-dsu-send-label);flex:none;overflow:hidden;white-space:nowrap;font-size:12px;font-weight:600;line-height:1;letter-spacing:.01em;animation:global_ui_dsuSendLabelIn .25s cubic-bezier(.2,.8,.2,1) both}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=pending]:disabled{border-color:color-mix(in srgb,var(--dsu-ui-accent) 58%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .26),transparent 62%),color-mix(in srgb,var(--dsu-ui-accent) 82%,#000);box-shadow:inset 0 1px #ffffff57,inset 0 -1px #0003,0 4px 14px color-mix(in srgb,var(--dsu-ui-accent) 34%,transparent);color:#fff;filter:none;opacity:.94;cursor:progress}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=success]{--dsu-send-glyph: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.5 12.75l6 6 9-13.5'/%3E%3C/svg%3E\");animation:global_ui_dsuSendPulse .62s cubic-bezier(.2,.8,.2,1)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=error]{--dsu-send-glyph: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 12a8 8 0 1 1-2.34-5.66'/%3E%3Cpath d='M20 4v4h-4'/%3E%3C/svg%3E\");border-color:color-mix(in srgb,#ff6b6b 64%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .24),transparent 62%),color-mix(in srgb,#e5484d 80%,#000);box-shadow:inset 0 1px #ffffff57,inset 0 -1px #0003,0 4px 14px color-mix(in srgb,#e5484d 36%,transparent);color:#fff;opacity:1}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=success]:disabled{border-color:color-mix(in srgb,var(--dsu-ui-accent) 58%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .26),transparent 62%),color-mix(in srgb,var(--dsu-ui-accent) 82%,#000);box-shadow:inset 0 1px #ffffff57,inset 0 -1px #0003,0 4px 14px color-mix(in srgb,var(--dsu-ui-accent) 34%,transparent);color:#fff;filter:none;opacity:1}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=error]:disabled{border-color:color-mix(in srgb,#ff6b6b 64%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .24),transparent 62%),color-mix(in srgb,#e5484d 80%,#000);box-shadow:inset 0 1px #ffffff57,inset 0 -1px #0003,0 4px 14px color-mix(in srgb,#e5484d 36%,transparent);color:#fff;filter:none;opacity:1}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=error]:hover:not(:disabled){border-color:color-mix(in srgb,#ff8080 80%,transparent);box-shadow:inset 0 1px #fff6,inset 0 -1px #0003,0 6px 20px color-mix(in srgb,#e5484d 48%,transparent)}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=success]>svg,html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=error]>svg{display:none}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=success]:before,html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=error]:before{content:\"\";flex:none;width:14px;height:14px;background-color:currentColor;-webkit-mask:var(--dsu-send-glyph) center / contain no-repeat;mask:var(--dsu-send-glyph) center / contain no-repeat}@keyframes global_ui_dsuSendLabelIn{0%{max-width:0;opacity:0;margin-left:-4px;filter:blur(10px) brightness(0);transform:translateY(2px)}to{max-width:120px;opacity:1;margin-left:0;filter:blur(0) brightness(1);transform:none}}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=success]:after{animation-name:global_ui_dsuSendLabelSwap}html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send=error]:after{animation-name:global_ui_dsuSendLabelSwapError}@keyframes global_ui_dsuSendLabelSwap{0%{opacity:0;filter:blur(10px) brightness(0);transform:translateY(3px)}}@keyframes global_ui_dsuSendLabelSwapError{0%{opacity:0;filter:blur(10px) brightness(0);transform:translateY(3px)}}@keyframes global_ui_dsuSendLabelFade{0%{opacity:0}}@media(prefers-reduced-motion:reduce){html[data-dsu-active=\"1\"] [data-composer-card] button[class*=_primary][data-dsu-send]:after{animation-name:global_ui_dsuSendLabelFade}}@keyframes global_ui_dsuSendPulse{0%{transform:scale(1)}35%{transform:scale(1.08)}to{transform:scale(1)}}html[data-dsu-active=\"1\"] [data-composer-stat]>span{border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);font-variant-numeric:tabular-nums;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-composer-stat]:hover>span{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim-strong)}html[data-dsu-active=\"1\"] [data-composer-dock]>span>button{border-radius:999px;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-composer-dock]>span>button:hover{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [data-slot=\"conversation.hero.frame\"] button[class*=_ghost]{border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [data-slot=\"conversation.hero.frame\"] button[class*=_ghost]:hover{background:var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim);color:var(--dsu-ui-accent-ink)}html[data-dsu-active=\"1\"] [role=dialog] button[aria-haspopup=menu]:not([class*=selectTrigger]){border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [role=dialog] button[aria-haspopup=menu]:not([class*=selectTrigger]):hover{background:var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim);color:var(--dsu-ui-accent-ink)}html[data-dsu-active=\"1\"] [role=switch][class*=_switch]:not([class*=GlassControls]){background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [role=switch][class*=_switch]:not([class*=GlassControls])[aria-checked=true]{background:linear-gradient(180deg,rgb(255 255 255 / .26),transparent 62%),var(--dsu-ui-accent);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim),inset 0 1px #ffffff4d}html[data-dsu-active=\"1\"] [role=switch][class*=_switch]:not([class*=GlassControls])>span{background:#fff;box-shadow:0 1px 3px #00000052}html[data-dsu-active=\"1\"] [class*=_themeCube]{background:var(--dsu-ui-fill-1);border-color:var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),border-color var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=_themeCube]:hover{background:var(--dsu-ui-fill-2);border-color:var(--dsu-ui-rim-strong)}html[data-dsu-active=\"1\"] [class*=_themeCube][class*=_selected]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .7),rgb(255 255 255 / .12)),transparent 70%),var(--dsu-ui-accent-soft);border-color:var(--dsu-ui-accent-rim);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim),var(--dsu-ui-shadow)}html[data-dsu-active=\"1\"] header[data-window-drag] [class*=_headerActions] button,html[data-dsu-active=\"1\"] header[data-window-drag] [class*=_headerUtilities] button{border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast),color var(--dsu-ui-fast),transform var(--dsu-ui-press)}html[data-dsu-active=\"1\"] header[data-window-drag] [class*=_headerActions] button:active,html[data-dsu-active=\"1\"] header[data-window-drag] [class*=_headerUtilities] button:active{transform:scale(.97)}html[data-dsu-active=\"1\"] header[data-window-drag] [class*=_headerActions] button:hover,html[data-dsu-active=\"1\"] header[data-window-drag] [class*=_headerUtilities] button:hover{background:var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim);color:var(--dsu-ui-accent-ink)}html[data-dsu-active=\"1\"] button[class*=_primary_]{border-radius:999px;box-shadow:inset 0 1px #ffffff42,0 4px 14px color-mix(in srgb,var(--dsu-ui-accent) 32%,transparent);transition:filter var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast),transform var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] button[class*=_primary_]:hover:not(:disabled){filter:brightness(1.06)}html[data-dsu-active=\"1\"] button[class*=_primary_]:active:not(:disabled){transform:scale(.97)}html[data-dsu-active=\"1\"] button[class*=_outline_]{border-radius:999px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] button[class*=_outline_]:hover:not(:disabled){background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim-strong)}html[data-dsu-active=\"1\"] [role=menu] [role=menuitem]{border-radius:8px;transition:background .14s ease-out,color .14s ease-out}html[data-dsu-active=\"1\"] [role=menu] [role=menuitem]:hover,html[data-dsu-active=\"1\"] [role=menu] [role=menuitem][data-highlighted],html[data-dsu-active=\"1\"] [role=menu] [role=menuitem]:focus-visible{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .6),rgb(255 255 255 / .08)),transparent 72%),var(--dsu-ui-accent-soft);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [role=menu] [class*=_shortcut]{font-variant-numeric:tabular-nums;opacity:.55}html[data-dsu-active=\"1\"] [role=dialog] nav button{border-radius:10px;transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast),color var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [role=dialog] nav button:hover{background:var(--dsu-ui-fill-2)}html[data-dsu-active=\"1\"] [role=dialog] nav button[aria-current=true]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .7),rgb(255 255 255 / .1)),transparent 72%),var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim),inset 0 1px #ffffff2e;color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [role=dialog] nav button[aria-current=true] [class*=_navIcon]{color:var(--dsu-ui-accent)}html[data-dsu-active=\"1\"] [role=dialog] :is([class$=_card],[class*=\"_card \"]):not([class*=AppearanceSection]):not([class*=MarketplaceTab]):not([class*=GlassControls]):not([class*=LiquidGlassPanel]){border-radius:14px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim),inset 0 1px #ffffff0f}html[data-dsu-active=\"1\"] [role=dialog] [class*=_divider]{background:var(--dsu-ui-rim)}html[data-dsu-active=\"1\"] [role=dialog] button[class*=_close]{border-radius:999px;transition:background var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [role=dialog] button[class*=_close]:hover{background:var(--dsu-ui-fill-2)}html[data-dsu-active=\"1\"] [role=dialog] :is(input[type=text],input[type=search],input:not([type]),textarea):not([class*=glassFieldInput]){border-radius:10px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim);transition:background var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [role=dialog] :is(input[type=text],input[type=search],input:not([type]),textarea):not([class*=glassFieldInput]):focus{background:var(--dsu-ui-fill-2);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim),0 0 0 3px color-mix(in srgb,var(--dsu-ui-accent) 16%,transparent)}html[data-dsu-active=\"1\"] [role=tooltip]{border-radius:9px;box-shadow:inset 0 0 0 1px var(--dsu-ui-rim-strong),var(--dsu-ui-shadow)}html[data-dsu-active=\"1\"] [class*=dsh-synapse-switch]{border-radius:999px;padding:3px;background:var(--dsu-ui-fill-1);box-shadow:inset 0 0 0 1px var(--dsu-ui-rim),var(--dsu-ui-inset)}html[data-dsu-active=\"1\"] [class*=dsh-synapse-switch] button{border-radius:999px;color:var(--dsw-alias-label-secondary);transition:background var(--dsu-ui-fast),color var(--dsu-ui-fast),box-shadow var(--dsu-ui-fast)}html[data-dsu-active=\"1\"] [class*=dsh-synapse-switch] button[aria-pressed=true]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .8),rgb(255 255 255 / .16)),transparent 72%),var(--dsu-ui-accent-soft);box-shadow:inset 0 0 0 1px var(--dsu-ui-accent-rim);color:var(--dsw-alias-label-primary)}html[data-dsu-active=\"1\"] [class*=_pageBar][data-natural]{--dsw-alias-bg-base: light-dark(var(--dsw-static-neutral-bluish-00), var(--dsw-static-neutral-bluish-950))}html[data-dsu-active=\"1\"] [data-dsh-market-plugins-tab=true]{--dshm-sticky-bg: light-dark(var(--dsw-static-neutral-bluish-00), var(--dsw-static-neutral-bluish-950));--dshm-stuck-bg: var(--dshm-sticky-bg)}html[data-dsu-active=\"1\"] button[class*=_newSession],html[data-dsu-active=\"1\"] [class*=_panelRow],html[data-dsu-active=\"1\"] [class*=_sessionRow],html[data-dsu-active=\"1\"] [data-conversation-tabs] [role=tab],html[data-dsu-active=\"1\"] [data-composer-card] button,html[data-dsu-active=\"1\"] [role=menu] [role=menuitem],html[data-dsu-active=\"1\"] [role=dialog] nav button{will-change:auto}@media(prefers-reduced-motion:reduce){html[data-dsu-active=\"1\"] button[class*=_newSession],html[data-dsu-active=\"1\"] [class*=_panelRow],html[data-dsu-active=\"1\"] [class*=_sessionRow],html[data-dsu-active=\"1\"] [data-conversation-tabs] [role=tab],html[data-dsu-active=\"1\"] [data-composer-card] button,html[data-dsu-active=\"1\"] [role=menu] [role=menuitem],html[data-dsu-active=\"1\"] [role=dialog] nav button,html[data-dsu-active=\"1\"] [data-turn-process]{transition:none}}html[data-dsu-active=\"1\"] input[data-dsu-gcb-input]{opacity:0!important}html[data-dsu-active=\"1\"] input[data-dsu-gcb-input]:focus-visible{outline:none!important}html[data-dsu-active=\"1\"] [data-dsu-gcb-hide]{opacity:0!important}[data-dsu-gcb-box]{position:absolute;z-index:2;pointer-events:none}[data-dsu-gcb-box]>canvas{position:absolute;display:block;pointer-events:none}html[data-dsu-active=\"1\"] input[data-dsu-gcb-input]:focus-visible~[data-dsu-gcb-box]{outline:2px solid var(--dsu-ui-accent, #3291ff);outline-offset:2px}html[data-dsu-active=\"1\"] select[data-dsu-gsel-select]{opacity:0!important;pointer-events:none!important}[data-dsu-gsel-box]{position:absolute;z-index:3;display:block}[data-dsu-gsel-trigger]{box-sizing:border-box;position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;height:100%;padding:0 13px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 15%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 9%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 38%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:500;text-align:left;cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease,background .16s ease}[data-dsu-gsel-trigger]:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 28%,transparent)}[data-dsu-gsel-trigger][aria-expanded=true]{border-color:color-mix(in srgb,var(--dsu-ui-accent, #3291ff) 62%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsu-ui-accent, #3291ff) 16%,transparent),inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 20%,transparent)}[data-dsu-gsel-trigger]:focus-visible{outline:2px solid var(--dsu-ui-accent, #3291ff);outline-offset:2px}[data-dsu-gsel-trigger]:disabled{opacity:.5;cursor:default}[data-dsu-gsel-text]{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-dsu-gsel-text][data-placeholder=\"1\"]{color:var(--dsw-alias-label-tertiary);font-weight:400}[data-dsu-gsel-chevron]{flex:none;width:16px;height:16px;color:var(--dsw-alias-label-tertiary);transition:transform .2s cubic-bezier(.2,.8,.2,1),color .2s ease}[data-dsu-gsel-trigger][aria-expanded=true] [data-dsu-gsel-chevron]{color:var(--dsu-ui-accent, var(--dsw-alias-brand-primary));transform:rotate(180deg)}[data-dsu-gsel-panel]{position:fixed;z-index:1400;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;padding:5px;overflow-y:auto;overscroll-behavior:contain;border-radius:16px;background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .8),rgb(255 255 255 / .1)),transparent 55%),light-dark(rgb(255 255 255 / .96),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 94%,transparent));backdrop-filter:blur(16px) saturate(150%);-webkit-backdrop-filter:blur(16px) saturate(150%);box-shadow:inset 0 0 0 1px light-dark(rgb(15 23 42 / .1),rgb(255 255 255 / .16)),inset 0 1px 0 light-dark(rgb(255 255 255 / .9),rgb(255 255 255 / .22)),0 18px 44px light-dark(rgb(15 23 42 / .18),color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 46%,transparent));outline:none;animation:global_ui_dsuGselIn .16s cubic-bezier(.2,.8,.2,1) both}[data-dsu-gsel-panel][data-side=top]{transform-origin:bottom center}@keyframes global_ui_dsuGselIn{0%{opacity:0;translate:0 -4px}}[data-dsu-gsel-row]{display:flex;flex:none;align-items:center;gap:8px;width:100%;min-height:34px;padding:0 10px;border:0;border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer;transition:background .14s ease-out,color .14s ease-out}[data-dsu-gsel-row]:hover:not(:disabled),[data-dsu-gsel-row][data-active=\"1\"]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .7),rgb(255 255 255 / .09)),transparent 70%),color-mix(in srgb,var(--dsu-ui-accent, #3291ff) 16%,transparent)}[data-dsu-gsel-row]:disabled{opacity:.45;cursor:not-allowed}[data-dsu-gsel-row][aria-selected=true]{color:color-mix(in srgb,var(--dsu-ui-accent, #3291ff) 42%,var(--dsw-alias-label-primary))}[data-dsu-gsel-lab]{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-dsu-gsel-check]{flex:none;width:14px;height:14px;color:var(--dsu-ui-accent, #3291ff);opacity:0}[data-dsu-gsel-row][aria-selected=true] [data-dsu-gsel-check]{opacity:1}";
const tagId = "@linrx-223/dsh-LiquidGlass-ui/global-ui.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId;
	tag.textContent = css;
	document.head.appendChild(tag);
}

//#endregion
//#region src/client/index.ts
/** Required services: theme (none extra), shortcuts (connection/sessions/workspaces), settings UI (slots/locale/remote settings), marketplace (remote inventory), history (layout). */
const inject = [
	"slots",
	"locale",
	"connection",
	"sessions",
	"workspaces",
	"remote",
	"remote.settings",
	"remote.pluginInventory",
	"layout"
];
/**
* Install the keydown listener for the dispatcher actions. All bindings share
* one capture-phase listener; the first action whose combo matches wins and
* the event is consumed. Standard actions dispatch first, then the one-to-one
* model shortcuts (each combo jumps to its specific model). Re-installable:
* returns the disposer.
* @param ctx - client root context (for action dispatch).
* @param shortcuts - normalized shortcut config.
* @param disabledActions - actions to skip entirely (cross-feature gating: an
* action whose target feature is not mounted is never dispatched).
* @returns the disposer removing the listener.
*/
function installShortcuts(ctx, shortcuts, disabledActions = new Set()) {
	const combos = buildShortcutMap(shortcuts);
	const actions = Object.keys(SHORTCUT_HANDLERS).filter((action) => !disabledActions.has(action));
	const modelShortcuts = shortcuts.modelShortcuts.map((entry) => ({
		entry,
		combo: parseKeyCombo(entry.combo)
	})).filter((item) => item.combo !== null);
	const enabled = actions.some((action) => comboEnabled(combos[action])) || modelShortcuts.length > 0;
	if (!enabled) return () => {};
	const handler = (event) => {
		if (isEditableTarget(event.target) && !(event.ctrlKey || event.metaKey)) return;
		for (const action of actions) {
			const combo = combos[action];
			if (combo === null || !matchesKeyCombo(combo, event)) continue;
			event.preventDefault();
			event.stopPropagation();
			const handler$1 = SHORTCUT_HANDLERS[action];
			if (handler$1 === void 0) continue;
			Promise.resolve(handler$1(ctx, shortcuts)).catch(() => {});
			return;
		}
		for (const { entry, combo } of modelShortcuts) {
			if (!matchesKeyCombo(combo, event)) continue;
			event.preventDefault();
			event.stopPropagation();
			Promise.resolve(selectModelDirect(ctx, entry.provider, entry.model)).catch(() => {});
			return;
		}
	};
	window.addEventListener("keydown", handler, true);
	return () => window.removeEventListener("keydown", handler, true);
}
/**
* Client plugin body: mount each enabled feature (appearance / shortcuts /
* usage / marketplace / history / markdown). The loader config's `features`
* whitelist decides which features register; absent = everything.
* @param ctx - client root context.
* @param config - profile-level plugin config (partial over the preset).
*/
function apply(ctx, config) {
	const settingsRemote = ctx.remote.settings;
	const scope = createSettingsScope(settingsRemote, config);
	const presetId = typeof config?.preset === "string" ? config.preset : "";
	const presetConfig = resolvePreset(presetId);
	const normalized = normalizeConfig(config, presetConfig);
	ctx.effect(() => {
		const syncColorScheme = () => {
			const dark = document.body.hasAttribute("data-ds-dark-theme");
			document.documentElement.style.colorScheme = dark ? "dark" : "light";
		};
		syncColorScheme();
		const observer = new MutationObserver(syncColorScheme);
		observer.observe(document.body, {
			attributes: true,
			attributeFilter: ["data-ds-dark-theme"]
		});
		return () => {
			observer.disconnect();
		};
	}, "ui-custom: color-scheme follows the active theme");
	const motionEngine = installConversationEntrance({
		getState: () => {
			const snapshot = scope.getSnapshot();
			const sessionList = ctx.sessions.list.getSnapshot();
			const blank = sessionList.current !== void 0 && sessionList.byId[sessionList.current]?.blank === true;
			const motionOn = resolveFeatures(snapshot.value ?? {}).has("motion");
			if (snapshot.status === "ready" && snapshot.value !== void 0) {
				const value = snapshot.value;
				const master = motionOn && (value.motionEnabled ?? true);
				return {
					transcript: master,
					sidebar: master && (value.sidebarMotionEnabled ?? true),
					selection: master && (value.selectionMotionEnabled ?? true),
					newChat: master && (value.newChatMotionEnabled ?? true),
					style: isMotionStyle(value.motionStyle) ? value.motionStyle : DEFAULT_MOTION_STYLE,
					sidebarStyle: isSidebarMotionStyle(value.sidebarMotionStyle) ? value.sidebarMotionStyle : DEFAULT_SIDEBAR_MOTION_STYLE,
					newChatStyle: isNewChatMotionStyle(value.newChatMotionStyle) ? value.newChatMotionStyle : DEFAULT_NEW_CHAT_MOTION_STYLE,
					blank
				};
			}
			const fallback = snapshot.status === "unavailable";
			return {
				transcript: fallback,
				sidebar: fallback,
				selection: fallback,
				newChat: fallback,
				style: DEFAULT_MOTION_STYLE,
				sidebarStyle: DEFAULT_SIDEBAR_MOTION_STYLE,
				newChatStyle: DEFAULT_NEW_CHAT_MOTION_STYLE,
				blank
			};
		},
		subscribe: (listener) => {
			const unsubscribeScope = scope.subscribe(listener);
			const unsubscribeSessions$1 = ctx.sessions.list.subscribe(listener);
			return () => {
				unsubscribeScope();
				unsubscribeSessions$1();
			};
		}
	});
	ctx.effect(() => motionEngine.dispose, "ui-custom: motion engine teardown");
	const syncSettingsMotion = () => {
		const snapshot = scope.getSnapshot();
		const on = snapshot.status === "ready" && snapshot.value !== void 0 ? resolveFeatures(snapshot.value).has("motion") && (snapshot.value.motionEnabled ?? true) && (snapshot.value.settingsMotionEnabled ?? true) : true;
		document.documentElement.dataset.dsuSettingsMotion = on ? "on" : "off";
	};
	syncSettingsMotion();
	ctx.effect(() => scope.subscribe(syncSettingsMotion), "ui-custom: settings-motion gate sync");
	let lastSessionId;
	const syncSession = () => {
		const current = ctx.sessions.list.getSnapshot().current;
		if (current === lastSessionId) return;
		lastSessionId = current;
		if (current !== void 0) motionEngine.notifySessionSwitch();
	};
	syncSession();
	const unsubscribeSessions = ctx.sessions.list.subscribe(syncSession);
	ctx.effect(() => unsubscribeSessions, "ui-custom: session switch signal");
	let featuresRegistered = false;
	const registerFeatures = () => {
		if (featuresRegistered) return;
		const snapshot = scope.getSnapshot();
		if (snapshot.status !== "ready" || snapshot.value === void 0) return;
		featuresRegistered = true;
		const features = resolveFeatures(snapshot.value);
		const enabled = (feature) => features.has(feature);
		if (enabled("appearance")) applyConfig(normalized);
		if (enabled("shortcuts")) ctx.effect(() => ctx.locale.register(NS, {
			zh: zh$6,
			en: en$6
		}), "ui-custom: section dictionaries");
		if (enabled("usage")) ctx.effect(() => ctx.locale.register(USAGE_NS, {
			zh: zh$5,
			en: en$5
		}), "ui-custom: usage dictionaries");
		if (enabled("appearance")) ctx.effect(() => ctx.locale.register(APPEARANCE_NS, {
			zh: zh$4,
			en: en$4
		}), "ui-custom: appearance dictionaries");
		if (enabled("marketplace")) ctx.effect(() => ctx.locale.register(MARKETPLACE_NS, {
			zh: zh$3,
			en: en$3
		}), "ui-custom: marketplace dictionaries");
		if (enabled("history")) {
			ctx.effect(() => ctx.locale.register(HISTORY_NS, {
				zh: zh$2,
				en: en$2
			}), "ui-custom: history dictionaries");
			ctx.effect(() => ctx.locale.register(PIN_NS, {
				zh: zh$1,
				en: en$1
			}), "ui-custom: pin dictionaries");
		}
		if (enabled("markdown")) ctx.effect(() => ctx.locale.register(MARKDOWN_NS, {
			zh,
			en
		}), "ui-custom: markdown dictionaries");
		if (enabled("appearance")) {
			const appearanceT = ctx.locale.bind(APPEARANCE_NS);
			const applyTheme = () => {
				applyConfig(configFromThemeSection(normalized, scope.getSnapshot().value));
			};
			applyTheme();
			ctx.effect(() => scope.subscribe(applyTheme), "ui-custom: theme settings sync");
			ctx.effect(() => installComposerClear(), "ui-custom: composer clear droplet");
			ctx.effect(() => installSendAction(), "ui-custom: send action states");
			ctx.effect(() => installGlassCheckbox(), "ui-custom: glass checkbox skin");
			ctx.effect(() => installGlassSelect(), "ui-custom: glass select skin");
			const previewField = (field, value) => {
				const current = scope.getSnapshot().value;
				const draft = {
					...current ?? {},
					[field]: value
				};
				applyConfig(configFromThemeSection(normalized, draft));
			};
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "appearance",
				order: 10,
				label: () => appearanceT("nav"),
				locale: APPEARANCE_NS,
				inject: () => ({
					hooks: { settings: scope },
					setField: (field, value) => scope.set(field, value),
					setFields: (entries) => scope.setMany(entries),
					unsetFields: (fields) => scope.unsetMany(fields),
					previewField,
					setLiquid: (field, value) => scope.set(field, value),
					previewLiquid: (field, value) => {
						previewLiquidGlass(field, value);
					},
					motionAvailable: enabled("motion")
				})
			}, AppearanceSection));
		}
		if (enabled("shortcuts")) {
			const t = ctx.locale.bind(NS);
			let disposeShortcuts;
			const applyShortcuts = () => {
				disposeShortcuts?.();
				const section = scope.getSnapshot().value;
				const shortcuts = {
					newConversation: section?.newConversation ?? normalized.shortcuts.newConversation,
					switchModel: section?.switchModel ?? normalized.shortcuts.switchModel,
					cycleThinking: section?.cycleThinking ?? normalized.shortcuts.cycleThinking,
					sendMessage: section?.sendMessage ?? normalized.shortcuts.sendMessage,
					newline: section?.newline ?? normalized.shortcuts.newline,
					usagePanel: section?.usagePanel ?? normalized.shortcuts.usagePanel,
					defaultWorkspace: section?.defaultWorkspace ?? normalized.shortcuts.defaultWorkspace,
					modelShortcuts: section?.modelShortcuts ?? normalized.shortcuts.modelShortcuts
				};
				const disposeActions = installShortcuts(ctx, shortcuts, enabled("usage") ? void 0 : new Set(["usagePanel"]));
				const disposeComposer = installComposerInput(shortcuts);
				disposeShortcuts = () => {
					disposeActions();
					disposeComposer();
				};
			};
			applyShortcuts();
			ctx.effect(() => scope.subscribe(applyShortcuts), "ui-custom: shortcut settings sync");
			ctx.effect(() => () => disposeShortcuts?.(), "ui-custom: shortcut listener teardown");
			const controller = new ShortcutsSettingsController(scope, normalized.shortcuts, () => modelCatalogOptions(ctx));
			const { dispose: disposeScope, actions } = controller.mount();
			ctx.effect(() => () => disposeScope(), "ui-custom: shortcut settings scope");
			controller.refreshModels();
			const unsubscribeModels = ctx.sessions.list.subscribe(() => {
				controller.refreshModels();
			});
			ctx.effect(() => () => unsubscribeModels(), "ui-custom: model catalog sync");
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "shortcuts",
				order: 20,
				label: () => t("nav"),
				locale: NS,
				inject: () => ({
					hooks: {
						shortcuts: controller.store,
						workspaces: ctx.workspaces.list,
						models: controller.models
					},
					usageAvailable: enabled("usage"),
					...actions
				})
			}, ShortcutsSection));
		}
		if (enabled("usage")) {
			const usageT = ctx.locale.bind(USAGE_NS);
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "usage",
				order: 25,
				label: () => usageT("nav"),
				locale: USAGE_NS,
				inject: () => ({ hooks: { sessions: ctx.sessions.list } })
			}, UsageSection));
			ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name: "shell.overlay",
				id: "ui-custom-usage",
				order: 100,
				locale: USAGE_NS,
				inject: () => ({ hooks: {
					sessions: ctx.sessions.list,
					usageVisible: usageOverlay
				} })
			}, UsageOverlay));
		}
		if (enabled("marketplace")) {
			const marketplaceT = ctx.locale.bind(MARKETPLACE_NS);
			const marketplace = new MarketplaceController(async () => {
				const result = await ctx.remote.pluginInventory.list();
				if (!result.ok) return [];
				return result.value.entries.map((entry) => entry.moduleName);
			}, () => {
				const setting = scope.getSnapshot().value?.marketplaceUrl;
				return deriveMarketplaceSources(setting !== void 0 && setting.trim() !== "" ? setting : DEFAULT_MARKETPLACE_URL);
			}, () => scope.getSnapshot().value?.discoverGitHub ?? false, () => scope.getSnapshot().value?.discoverSort === "date" ? "date" : "stars", () => {
				const raw = scope.getSnapshot().value?.discoverLimit;
				return typeof raw === "number" && Number.isFinite(raw) ? Math.min(100, Math.max(1, Math.round(raw))) : 30;
			});
			let lastMarketplaceKey;
			const applyMarketplace = () => {
				const section = scope.getSnapshot().value;
				const key = `${section?.marketplaceUrl ?? ""}|${section?.discoverGitHub ?? false}|${section?.discoverSort ?? "stars"}|${section?.discoverLimit ?? 30}`;
				if (key === lastMarketplaceKey) return;
				lastMarketplaceKey = key;
				marketplace.refresh();
			};
			ctx.effect(() => scope.subscribe(applyMarketplace), "ui-custom: marketplace source sync");
			ctx.slots.inject("settings.plugins.tab", () => ctx.slots.register({
				name: "settings.plugins.tab",
				id: "marketplace",
				order: 30,
				label: () => marketplaceT("tab"),
				locale: MARKETPLACE_NS,
				inject: () => ({
					...marketplace.mount(),
					setDiscoverSort: (sort) => {
						scope.set("discoverSort", sort);
					},
					setDiscoverLimit: (limit) => {
						scope.set("discoverLimit", limit);
					}
				})
			}, MarketplaceTab));
		}
		if (enabled("history")) {
			ctx.slots.inject("details", () => ctx.slots.register({
				name: "details",
				priority: -1,
				locale: HISTORY_NS,
				inject: (sessionId) => ({
					loadOlder: () => {
						ctx.sessions.binding(sessionId)?.session.loadOlder();
					},
					sessionId,
					hooks: {
						historyLimit: scope,
						historyPosition: scope,
						pinnedTurns: scope
					}
				})
			}, HistoryStrip));
			ctx.slots.inject("conversation.chat.assistant-actions", () => ctx.slots.register({
				name: "conversation.chat.assistant-actions",
				id: "ui-custom-pin",
				order: 5,
				locale: PIN_NS,
				inject: (sessionId) => {
					const togglePin = (turn) => {
						const record = scope.getSnapshot().value?.pinnedTurns ?? {};
						const current = record[sessionId] ?? [];
						const next = current.includes(turn) ? current.filter((n) => n !== turn) : [...current, turn].sort((a, b) => a - b);
						const updated = { ...record };
						if (next.length === 0) delete updated[sessionId];
						else updated[sessionId] = next;
						if (Object.keys(updated).length === 0) scope.unset("pinnedTurns");
						else scope.set("pinnedTurns", updated);
					};
					return {
						sessionId,
						hooks: {
							position: scope,
							pinnedTurns: scope
						},
						togglePin
					};
				}
			}, PinTurnAction));
			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "ui-custom-history-position",
				order: 40,
				locale: HISTORY_NS,
				inject: () => ({
					hooks: { historyPosition: scope },
					setHistoryPosition: (position$2) => {
						scope.set("historyPosition", position$2);
					}
				})
			}, HistoryPositionRow));
			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "ui-custom-history-limit",
				order: 50,
				locale: HISTORY_NS,
				inject: () => ({
					hooks: { historyLimit: scope },
					setHistoryLimit: (limit) => {
						scope.set("historyLimit", limit);
					}
				})
			}, HistoryLimitRow));
		}
		if (enabled("markdown")) {
			const markdownT = ctx.locale.bind(MARKDOWN_NS);
			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "ui-custom-md-render",
				order: 55,
				locale: MARKDOWN_NS,
				inject: () => ({
					hooks: { mdRender: scope },
					setRenderUserMarkdown: (enabled$1) => {
						scope.set("renderUserMarkdown", enabled$1);
					}
				})
			}, MarkdownRenderRow));
			ctx.slots.inject("conversation.chat.node", () => ctx.slots.register({
				name: "conversation.chat.node",
				key: "user",
				priority: -1,
				locale: "conversation",
				inject: () => ({
					hooks: { mdRender: scope },
					imageAlt: markdownT("imageAlt"),
					imageError: markdownT("imageError")
				})
			}, UserMarkdownNodeView));
			ctx.slots.inject("conversation.chat.node", () => ctx.slots.register({
				name: "conversation.chat.node",
				key: "steering",
				priority: -1,
				locale: "conversation",
				inject: () => ({
					hooks: { mdRender: scope },
					imageAlt: markdownT("imageAlt"),
					imageError: markdownT("imageError")
				})
			}, UserMarkdownNodeView));
		}
	};
	registerFeatures();
	if (!featuresRegistered) {
		const disposeRegistration = scope.subscribe(() => {
			registerFeatures();
		});
		ctx.effect(() => disposeRegistration, "ui-custom: feature registration waiter");
	}
	ctx.get("connection");
}

//#endregion
exports.CONFIG_KEYS = CONFIG_KEYS;
exports.DEFAULTS = DEFAULTS;
exports.FEATURES = FEATURES;
exports.PRESETS = PRESETS;
exports.PRESET_MAP = PRESET_MAP;
exports.SHORTCUT_ACTIONS = SHORTCUT_ACTIONS;
exports.SHORTCUT_DEFAULTS = SHORTCUT_DEFAULTS;
exports.apply = apply;
exports.buildShortcutMap = buildShortcutMap;
exports.clampNumber = clampNumber;
exports.cleanString = cleanString;
exports.cycleThinking = cycleThinking;
exports.inject = inject;
exports.keyToToken = keyToToken;
exports.matchesKeyCombo = matchesKeyCombo;
exports.modelCatalogOptions = modelCatalogOptions;
exports.newConversation = newConversation;
exports.normalizeConfig = normalizeConfig;
exports.parseKeyCombo = parseKeyCombo;
exports.resolveFeatures = resolveFeatures;
exports.resolvePreset = resolvePreset;
exports.selectModelDirect = selectModelDirect;
exports.specFromEvent = specFromEvent;
exports.switchModel = switchModel;
//# sourceMappingURL=client.js.map
return module.exports;
	}
});
