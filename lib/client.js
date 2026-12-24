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
const state$1 = {
	visible: false,
	listeners: new Set()
};
const notify$1 = () => {
	for (const listener of [...state$1.listeners]) listener();
};
/** HostObservable<boolean> face the overlay entry binds. */
const usageOverlay = {
	getSnapshot: () => state$1.visible,
	subscribe: (listener) => {
		state$1.listeners.add(listener);
		return () => state$1.listeners.delete(listener);
	},
	toggle: () => {
		state$1.visible = !state$1.visible;
		notify$1();
	},
	close: () => {
		if (!state$1.visible) return;
		state$1.visible = false;
		notify$1();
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
* displacement), chromatic dispersion, specular rim, moving sheen and a
* depth darkening.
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
	},
	{
		key: "code",
		field: "liquidGlassSurfaceCode",
		sel: ["[class*='_fenceSeat'] [class*='_block']"],
		pseudo: false,
		lens: false,
		defaultOn: false
	}
];
/** Numeric knobs: field → [min, max, fallback].
* Fallbacks follow the reference library's `lens(12dp, 24dp)`, its
* `blur(2dp) + saturate(1.5)` vibrancy and its absence of a brightness pass;
* the band:displacement ratio of 1:2 is what compresses the edge. */
const LG_NUMBERS = {
	liquidGlassBase: [
		0,
		100,
		0
	],
	liquidGlassFill: [
		0,
		60,
		10
	],
	liquidGlassBlur: [
		0,
		60,
		2
	],
	liquidGlassSaturate: [
		100,
		300,
		150
	],
	liquidGlassBrightness: [
		80,
		140,
		100
	],
	liquidGlassRefractionHeight: [
		0,
		48,
		12
	],
	liquidGlassRefractionAmount: [
		0,
		40,
		24
	],
	liquidGlassDispersion: [
		0,
		10,
		0
	],
	liquidGlassRim: [
		0,
		100,
		60
	],
	liquidGlassSheen: [
		0,
		100,
		0
	],
	liquidGlassSheenSpeed: [
		4,
		30,
		22
	],
	liquidGlassRadius: [
		8,
		40,
		24
	],
	liquidGlassShadow: [
		0,
		100,
		60
	]
};
/** Every settings field the material owns (drives reset + host preservation). */
const LG_FIELDS = [
	"liquidGlassEnabled",
	"liquidGlassDepth",
	...Object.keys(LG_NUMBERS),
	...LG_SURFACES.map((surface) => surface.field)
];
/** Shipped material defaults (the master switch is off until the user opts in). */
const LIQUID_GLASS_DEFAULTS = {
	liquidGlassEnabled: false,
	liquidGlassDepth: true,
	liquidGlassBase: 0,
	liquidGlassFill: 10,
	liquidGlassBlur: 2,
	liquidGlassSaturate: 150,
	liquidGlassBrightness: 100,
	liquidGlassRefractionHeight: 12,
	liquidGlassRefractionAmount: 24,
	liquidGlassDispersion: 0,
	liquidGlassRim: 60,
	liquidGlassSheen: 0,
	liquidGlassSheenSpeed: 22,
	liquidGlassRadius: 24,
	liquidGlassShadow: 60,
	liquidGlassSurfaceDialog: true,
	liquidGlassSurfaceMenu: true,
	liquidGlassSurfaceComposer: true,
	liquidGlassSurfaceSidebar: false,
	liquidGlassSurfaceHeader: false,
	liquidGlassSurfaceCode: false
};
/** Material presets: one click applies a coherent bundle. Every bundle keeps
* the reference band:displacement ratio of 1:2 — a band wider than the
* displacement is what turns the fold back into a smear. */
const LG_PRESETS = [
	{
		id: "clear",
		values: {
			liquidGlassBase: 0,
			liquidGlassFill: 6,
			liquidGlassBlur: 2,
			liquidGlassSaturate: 160,
			liquidGlassBrightness: 100,
			liquidGlassRefractionHeight: 12,
			liquidGlassRefractionAmount: 24,
			liquidGlassDispersion: 0,
			liquidGlassRim: 75,
			liquidGlassSheen: 45,
			liquidGlassSheenSpeed: 9,
			liquidGlassRadius: 26,
			liquidGlassShadow: 45
		}
	},
	{
		id: "frosted",
		values: {
			liquidGlassBase: 20,
			liquidGlassFill: 10,
			liquidGlassBlur: 3,
			liquidGlassSaturate: 150,
			liquidGlassBrightness: 100,
			liquidGlassRefractionHeight: 12,
			liquidGlassRefractionAmount: 20,
			liquidGlassDispersion: 0,
			liquidGlassRim: 60,
			liquidGlassSheen: 25,
			liquidGlassSheenSpeed: 22,
			liquidGlassRadius: 24,
			liquidGlassShadow: 60
		}
	},
	{
		id: "thick",
		values: {
			liquidGlassBase: 35,
			liquidGlassFill: 16,
			liquidGlassBlur: 6,
			liquidGlassSaturate: 170,
			liquidGlassBrightness: 100,
			liquidGlassRefractionHeight: 14,
			liquidGlassRefractionAmount: 28,
			liquidGlassDispersion: 6,
			liquidGlassRim: 85,
			liquidGlassSheen: 35,
			liquidGlassSheenSpeed: 16,
			liquidGlassRadius: 30,
			liquidGlassShadow: 80
		}
	}
];
/** Clamp a number into [lo, hi], falling back when absent/non-finite. */
const clamp$1 = (value, lo, hi, fallback) => {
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
	out.liquidGlassDepth = source.liquidGlassDepth !== false;
	for (const [field, range] of Object.entries(LG_NUMBERS)) out[field] = clamp$1(source[field], range[0], range[1], range[2]);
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
/**
* Legacy ids from the first port: the ink switch was renamed to `standard`
* (same ink-drop animation, host-standard geometry). Reading an old value
* falls back to `standard` instead of clearing the user's choice.
*/
const SWITCH_STYLE_ALIASES = { ink: "standard" };
/** Guard for a current SwitchStyle value (legacy ids are not accepted). */
const isSwitchStyle = (value) => typeof value === "string" && SWITCH_STYLES.includes(value);
/** Normalize a stored switch style, mapping the legacy `ink` id to `standard`. */
const normalizeSwitchStyle = (value) => {
	if (isSwitchStyle(value)) return value;
	if (typeof value === "string" && value in SWITCH_STYLE_ALIASES) return SWITCH_STYLE_ALIASES[value];
	return DEFAULT_SWITCH_STYLE;
};
/**
* The three curated motion presets, in display order. Personality:
* fluid — a lively cascade (rise-scale rows, sliding sidebar, everything on);
* elegant — a quiet high-end feel (soft blur, plain sidebar fade, bloom);
* minimal — barely-there fades with the selection box and settings motion off.
*/
const MOTION_PRESETS = [
	{
		id: "fluid",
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
	},
	{
		id: "elegant",
		config: {
			motionEnabled: true,
			motionStyle: "blur-in",
			sidebarMotionEnabled: true,
			sidebarMotionStyle: "fade",
			selectionMotionEnabled: true,
			newChatMotionEnabled: true,
			newChatMotionStyle: "bloom",
			settingsMotionEnabled: true
		}
	},
	{
		id: "minimal",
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
	}
];
/** Guard for a MotionPresetId value. */
const isMotionPresetId = (value) => typeof value === "string" && MOTION_PRESETS.some((preset) => preset.id === value);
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
/** Valid corner-radius values (in UI order). */
const CORNER_RADIUS_LEVELS = [
	"inherit",
	"sm",
	"md",
	"lg",
	"xl"
];
/** Valid surface-shadow values (in UI order). */
const SURFACE_SHADOW_LEVELS = [
	"inherit",
	"none",
	"soft",
	"medium",
	"strong"
];
/** Valid focus-glow values. */
const FOCUS_GLOW_LEVELS = ["inherit", "on"];
/** Valid wallpaper-tone values (in UI order). */
const WALLPAPER_TONE_LEVELS = [
	"inherit",
	"soft",
	"dim",
	"bright"
];
const isOneOf = (value, options, fallback) => typeof value === "string" && options.includes(value) ? value : fallback;
const isCornerRadius = (value) => typeof value === "string" && CORNER_RADIUS_LEVELS.includes(value);
const isSurfaceShadow = (value) => typeof value === "string" && SURFACE_SHADOW_LEVELS.includes(value);
const isFocusGlow = (value) => typeof value === "string" && FOCUS_GLOW_LEVELS.includes(value);
const isWallpaperTone = (value) => typeof value === "string" && WALLPAPER_TONE_LEVELS.includes(value);
/** Corner radius px per level ('inherit' keeps the stock look and is handled by the caller). */
const CORNER_RADIUS_PX = {
	sm: 6,
	md: 10,
	lg: 14,
	xl: 18
};
/**
* Surface-shadow recipe per level ('inherit' keeps the stock look and is
* handled by the caller). Shared by the applier (full size) and the previews
* (scaled geometry, same ink).
*/
const SURFACE_SHADOW_RECIPE = {
	none: {
		y: 0,
		blur: 0,
		alpha: 0
	},
	soft: {
		y: 8,
		blur: 24,
		alpha: 10
	},
	medium: {
		y: 14,
		blur: 36,
		alpha: 16
	},
	strong: {
		y: 24,
		blur: 56,
		alpha: 26
	}
};
/**
* Box-shadow for one surface-shadow recipe. Previews pass a scale below 1 to
* shrink the geometry for their smaller canvas while keeping the real ink.
* @param recipe - the level's offset / blur / alpha.
* @param scale - geometry multiplier (1 = the real interface).
* @returns a CSS box-shadow value ('none' for the shadowless recipe).
*/
function surfaceShadowCss(recipe, scale = 1) {
	if (recipe.y === 0) return "none";
	const px = (value) => String(Math.round(value * scale * 100) / 100);
	return `0 ${px(recipe.y)}px ${px(recipe.blur)}px color-mix(in srgb, var(--dsw-static-neutral-bluish-950) ${recipe.alpha}%, transparent)`;
}
/**
* Tone-overlay layer per wallpaper-tone level ('inherit' is handled by the
* caller). Must be a valid `background-image` layer — a solid gradient, since
* a bare color would invalidate the whole background-image declaration.
*/
const WALLPAPER_TONE_CSS = {
	soft: "linear-gradient(color-mix(in srgb, var(--dsw-static-neutral-bluish-950) 16%, transparent), color-mix(in srgb, var(--dsw-static-neutral-bluish-950) 16%, transparent))",
	dim: "linear-gradient(color-mix(in srgb, var(--dsw-static-neutral-bluish-950) 34%, transparent), color-mix(in srgb, var(--dsw-static-neutral-bluish-950) 34%, transparent))",
	bright: "linear-gradient(color-mix(in srgb, var(--dsw-static-neutral-bluish-00) 12%, transparent), color-mix(in srgb, var(--dsw-static-neutral-bluish-00) 12%, transparent))"
};
/** Blur radius + saturation per glass level (mica ≈ subtle static tint, frosted ≈ strong acrylic). */
const GLASS_LEVELS$1 = {
	off: {
		blur: 0,
		saturate: 1
	},
	light: {
		blur: 6,
		saturate: 1.15
	},
	frosted: {
		blur: 14,
		saturate: 1.25
	},
	mica: {
		blur: 22,
		saturate: 1.1
	}
};
const isGlassLevel$1 = (value) => typeof value === "string" && Object.hasOwn(GLASS_LEVELS$1, value);
/**
* Resolve the effective blur radius: an explicitly set `wallpaperBlur` always
* wins; otherwise the glass level's default blur applies. The saturation
* factor always comes from the level.
* @param raw - the user's raw config (explicitness is judged against it).
* @returns the effective { blur, saturate } pair.
*/
function resolveGlass(raw) {
	const level = isGlassLevel$1(raw?.glass) ? raw.glass : DEFAULTS.glass;
	const base = GLASS_LEVELS$1[level];
	const explicit = typeof raw?.wallpaperBlur === "number" ? clampNumber(raw.wallpaperBlur, 0, 60, base.blur) : base.blur;
	return {
		blur: explicit,
		saturate: base.saturate
	};
}
/**
* Whether the loader layers pin the blur radius: a `wallpaperBlur` set
* explicitly by the raw layer or by the preset outranks every glass level's
* default radius, including one chosen later in the settings section.
* @param raw - the profile-level plugin config.
* @param preset - the resolved preset partial (undefined when none matched).
* @returns true when an explicit radius must survive section overlays.
*/
const hasExplicitBlur = (raw, preset) => typeof raw?.wallpaperBlur === "number" || typeof preset?.wallpaperBlur === "number";
/**
* Shipped defaults: deliberately neutral — no wallpaper, stock blue accent,
* opaque surfaces. Out of the box the plugin changes nothing; users compose
* their own look with a preset and/or explicit fields in their profile row.
*/
const DEFAULTS = {
	...LIQUID_GLASS_DEFAULTS,
	preset: "",
	wallpaper: "",
	wallpaperBlur: 14,
	glass: "frosted",
	accent: "#4176e6",
	autoAccent: false,
	surfaceOpacity: 100,
	sidebarOpacity: 100,
	chatSurfaceOpacity: 100,
	inputOpacity: 100,
	codeBlockOpacity: 100,
	gradient: "",
	darkScrim: 0,
	fontFamily: "",
	codeFontFamily: "",
	fontScale: 1,
	scrollbarAccent: false,
	vignette: false,
	cornerRadius: "inherit",
	surfaceShadow: "inherit",
	focusGlow: "inherit",
	wallpaperTone: "inherit",
	darkAccent: "",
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
const toBoolean = (value, fallback) => typeof value === "boolean" ? value : fallback;
const toPercent = (value, fallback) => clampNumber(value, 0, 100, fallback);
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
function normalizeConfig(raw, preset) {
	const merged = {
		...DEFAULTS,
		...preset,
		...raw
	};
	const surfaceOpacity = toPercent(merged.surfaceOpacity, DEFAULTS.surfaceOpacity);
	const darkSurfaceOpacity = merged.darkSurfaceOpacity === void 0 ? surfaceOpacity : toPercent(merged.darkSurfaceOpacity, surfaceOpacity);
	const glass = isGlassLevel$1(merged.glass) ? merged.glass : DEFAULTS.glass;
	const { blur } = resolveGlass(typeof raw?.wallpaperBlur === "number" ? raw : typeof preset?.wallpaperBlur === "number" ? preset : { glass });
	return {
		preset: cleanString(merged.preset, DEFAULTS.preset),
		wallpaper: cleanString(merged.wallpaper, DEFAULTS.wallpaper),
		wallpaperBlur: blur,
		glass,
		accent: cleanString(merged.accent, DEFAULTS.accent),
		autoAccent: toBoolean(merged.autoAccent, DEFAULTS.autoAccent),
		surfaceOpacity,
		sidebarOpacity: toPercent(merged.sidebarOpacity, DEFAULTS.sidebarOpacity),
		chatSurfaceOpacity: toPercent(merged.chatSurfaceOpacity, DEFAULTS.chatSurfaceOpacity),
		inputOpacity: toPercent(merged.inputOpacity, DEFAULTS.inputOpacity),
		codeBlockOpacity: toPercent(merged.codeBlockOpacity, DEFAULTS.codeBlockOpacity),
		darkSurfaceOpacity,
		gradient: typeof merged.gradient === "string" && merged.gradient.trim() !== "" ? merged.gradient.trim() : "",
		darkScrim: toPercent(merged.darkScrim, DEFAULTS.darkScrim),
		fontFamily: typeof merged.fontFamily === "string" ? merged.fontFamily.trim() : "",
		codeFontFamily: typeof merged.codeFontFamily === "string" ? merged.codeFontFamily.trim() : "",
		fontScale: Math.round(clampNumber(merged.fontScale, .9, 1.1, DEFAULTS.fontScale) * 20) / 20,
		scrollbarAccent: toBoolean(merged.scrollbarAccent, DEFAULTS.scrollbarAccent),
		vignette: toBoolean(merged.vignette, DEFAULTS.vignette),
		cornerRadius: isOneOf(merged.cornerRadius, CORNER_RADIUS_LEVELS, DEFAULTS.cornerRadius),
		surfaceShadow: isOneOf(merged.surfaceShadow, SURFACE_SHADOW_LEVELS, DEFAULTS.surfaceShadow),
		focusGlow: isOneOf(merged.focusGlow, FOCUS_GLOW_LEVELS, DEFAULTS.focusGlow),
		wallpaperTone: isOneOf(merged.wallpaperTone, WALLPAPER_TONE_LEVELS, DEFAULTS.wallpaperTone),
		darkAccent: cleanString(merged.darkAccent, DEFAULTS.darkAccent),
		customCss: typeof merged.customCss === "string" ? merged.customCss : "",
		customVars: toVars(merged.customVars),
		...normalizeLiquidGlass(merged),
		shortcuts: normalizeShortcuts(merged.shortcuts)
	};
}
/** All supported knob names (drives docs and future settings UI). */
const CONFIG_KEYS = [
	"preset",
	"wallpaper",
	"wallpaperBlur",
	"glass",
	"accent",
	"autoAccent",
	"surfaceOpacity",
	"sidebarOpacity",
	"chatSurfaceOpacity",
	"inputOpacity",
	"codeBlockOpacity",
	"darkSurfaceOpacity",
	"gradient",
	"darkScrim",
	"fontFamily",
	"codeFontFamily",
	"fontScale",
	"scrollbarAccent",
	"vignette",
	"cornerRadius",
	"surfaceShadow",
	"focusGlow",
	"wallpaperTone",
	"darkAccent",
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
//#region src/client/liquid-glass/upstream/engine.ts
/** A frosted face catches colour from this far round it (CSS px, with room for the softness it is read with). */
const FACE_REACH = 84;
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
		const cos$1 = Math.cos(wd * dt);
		const sin$1 = Math.sin(wd * dt);
		const x = (d * cos$1 + b * sin$1) * e;
		s.x = target + x;
		s.v = e * wd * (b * cos$1 - d * sin$1) - zeta * omega * x;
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

* What the rim mirrors of the page around the glass. Each point of the rim looks outwards and

* takes the colour of what it faces, where that differs from the surface the glass sits on: an

* orange button above a control shows as an orange edge along its top. Only clear glass

* mirrors: glass in its own colour (tinted, or a lens frosted over at rest) shows nothing.

* These values are the look.

*/
const MIRROR = {
	line: 1,
	band: .7,
	depth: .58,
	fall: 1,
	soft: 1,
	gain: 1.8,
	dim: .65,
	under: .08,
	underFull: .24,
	reach: .55,
	reachMin: 24,
	reachMax: 96,
	near: .25,
	mid: .35,
	far: .4,
	bounce: .6,
	tint: 1,
	fade: 600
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
/**

* The light of a glass lit once by itself and briefly (`light(view, { brief: true })`): the Tabs

* lens as it lands, a Slide to Confirm thumb that has ended in success. It peaks at once, holds

* barely and fades fast; these replace GLOW's timing for that one light, whatever the glass's size.

*/
const GLOW_BRIEF = {
	hold: .05,
	riseSpeed: 90,
	fadeSpeed: 11,
	spreadSpeed: 10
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

* Glass that a held pointer pulls after itself: press it, drag away, and it follows a little way

* through a rubber band, stretches along the pull and thins across it, then swings back like gel

* when let go. It is for buttons: the engine does it for glass whose view says `pull: true`

* (GlassLayer does, so Button, Action Button and Button Group; `pull={false}` there keeps one in

* its place), the innermost one under the press, by moving and stretching its host (CSS

* `translate` and `scale`, content included). The control of a surface that opens (GlassPopup:

* Select, Dropdown Menu, Popover, Menu) is a button too while it is shut, and opens when the press

* is let go on it. No other glass is pulled, and `on: false` here turns it off everywhere. The motion and its numbers are those of Glass HQ's liquid-glass 0.0.2 (MIT,

* https://github.com/Glass-HQ/liquid-glass). Read on every frame: do not tune them casually.

*/
const PULL = {
	on: true,
	smallUntil: 72,
	smallReach: 4,
	smallReachPerPx: .15,
	reach: 3,
	reachPerPx: .04,
	reachMax: 10,
	resistance: .55,
	follow: .18,
	followPerPx: 5e-4,
	release: .5,
	releaseBounce: .42,
	stretch: .5,
	stretchPerSpeed: 7e-5,
	stretchPerDrift: 5e-5,
	smallStretchMax: .2,
	stretchMax: .12,
	driftIn: 12,
	driftOut: 10
};
/**

* Cohesion: the glass of two buttons that come near each other melts into one body, as two drops

* of liquid do. Within reach the sides that face each other lean out, nearer still a bridge forms

* between them, and it thins and lets go as they part, whatever brings them together: a pull, a

* swell, the layout. It is for buttons: the engine does it for glass whose view says

* `button: true` (GlassLayer's, so Button, Action Button and Button Group). A surface (a card, a

* menu, a lens) never melts, and a button never melts into glass it sits inside. Each canvas

* draws its own side of the bridge, up to the line where the two glasses are as near, and across

* the bridge they share their looks (bevel, bend, tint, shadow), so the line does not show (one

* over the other, each casts its own shadow whole instead: the upper one's falls across the line). Joined,

* the light of a press on one runs on into the other (`light` says how much of it), as far as it

* reaches (GLOW and LIGHT, measured from where the press landed). The shape is a smooth union of

* the glasses' distance fields, the fusion of Liquid Glass Studio (MIT,

* https://github.com/iyinchao/liquid-glass-studio). `on: false` turns it off everywhere. Read on

* every frame: do not tune them casually.

*/
const COHESION = {
	on: true,
	reach: 1.2,
	reachMin: 2,
	reachMax: 6,
	light: .07,
	lightFade: 1
};
/** The bridge's softness between glass of this height (px) and glass as tall or taller (COHESION); 0 while it is off. */
function cohesionSoftness(height) {
	if (!COHESION.on) return 0;
	return Math.min(Math.max(COHESION.reach * height, COHESION.reachMin), Math.max(COHESION.reachMin, COHESION.reachMax));
}
/**

* Presses the kit sends itself: GlassPopup keeps a press that would open its surface and hands it

* on when it is let go. Such a press is no pointer holding the glass: nothing is pulled or lit by

* it, and no release follows it. Whoever dispatches one adds it here first.

*/
const HANDED_ON = new WeakSet();
/** A rubber band: a short pull follows almost one to one, a long one nears `limit` and never reaches it. */
function rubberBand(offset, limit, resistance = .55) {
	if (!(limit > 0)) return 0;
	return Math.sign(offset) * limit * (1 - 1 / (Math.abs(offset) * resistance / limit + 1));
}
const lerp$1 = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
	const t = clamp((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const isVisibleColor$1 = (c) => !!c && c !== "transparent" && !/rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c);
/** The colour an element sits on: the first ancestor with a painted background. */
function surfaceColorOf(el) {
	for (let a = el; a; a = a.parentElement) {
		const c = getComputedStyle(a).backgroundColor;
		if (isVisibleColor$1(c)) return c;
	}
	return getComputedStyle(document.documentElement).colorScheme.includes("dark") ? "black" : "white";
}
/** The lens is designed 120 units tall; every optic below is in those units. */
const DESIGN_HEIGHT = 120;
/** The shader's uniforms for a row of droplets (GlassLens.droplets): four at most. */
const DROP_NAMES = [
	"uDrops[0]",
	"uDrops[1]",
	"uDrops[2]",
	"uDrops[3]"
];
const VERTEX$1 = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;
const MIX = `#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`;
const FRAGMENT$1 = `#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir, uRoom;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
#ifdef FACE
uniform vec4 uTab;
uniform vec4 uFace, uFaceBend, uFaceLight, uFaceCast;
// How much its light leans to the pointer's side; under 0, the light is the kit's own.
uniform float uFaceAim;
// How much of the glass is the face (under 1: laid over the lens's own), how far its frost gathers,
// and how far past the body it fades out over a blob.
uniform vec3 uFaceMore;
// Coloured glass: its colour and how much of it. How far the rim parts the colours; 1 = corners that ease into the edges.
uniform vec4 uFaceTint;
uniform vec2 uFaceMade;
// The frame of a Card on another glass (GlassLens.frame): its light, its dark line; how much of it the body takes; 1 = there is one.
uniform vec4 uFrame;
uniform vec2 uFrameOn;
#endif
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, × this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (× its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
#ifdef FACE
// The lifted lens of a tab bar (GlassTabBar): the optics of github.com/unzoid/liquid-glass (MIT,
// notice in glass-tab-bar-motion.ts), its numbers as they stand, in CSS px. Two rays per point:
// the bar and the page behind it pass round the lens, not magnified, pushed out past the rim
// they were near (so the bar's own edge bends in towards the middle), while the labels on the
// front layer are magnified and curl in at the rim.
// uTab: how far the lens is up, its size with it, the magnification, 1 = dark glass.
float tabProfile(float within, float band) {
  float t = clamp(within / max(band, 1e-4), 0.0, 1.0);
  return 1.0 - sqrt(t * (2.0 - t));
}
float faceCover(float d, float px) {
  return 1.0 - smoothstep(-0.8 * px, 0.8 * px, d);
}
// A thin line that fades out from the edge towards positive d.
float faceLine(float d, float width, float px) {
  float line = 7.0 * (faceCover(d - width * 0.173, px) + faceCover(d - width * 0.827, px)) + 16.0 * faceCover(d - width * 0.5, px);
  return max(line / 30.0 - faceCover(d, px), 0.0);
}
// A gaussian edge: 0 far below x, 1 far above it.
float faceEdge(float x) {
  float a = abs(x) * 0.70710678;
  float t = 1.0 + a * (0.278393 + a * (0.230389 + a * (0.000972 + a * 0.078108)));
  float t2 = t * t;
  return 0.5 * (1.0 + sign(x) * (1.0 - 1.0 / (t2 * t2)));
}
float faceLuma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// The light on a frosted face, from straight above: a faint shade inside the lit edge and along
// the flanks, a sheen just inside the top and the bottom, and a thin line of light on the rim.
vec3 faceFinish(vec3 seen, vec2 n, float d, float px, vec2 light, float follow) {
  // (Below 0: the kit's own light is laid on it instead, in main.)
  if (d <= -18.0 || follow < 0.0) return seen;
  float depth = max(-d, 0.0);
  // (follow: how much of it comes from the pointer's side, on the glass that asks for it.)
  vec2 from = normalize(mix(vec2(0.0, -1.0), uLightDir, follow) + vec2(1e-4, 0.0));
  float facing = follow > 0.0 ? dot(n, from) : -n.y;
  float flank = 1.0 - abs(facing);
  float bump = depth < 7.0 ? smoothstep(0.0, 7.0, depth) : 1.0 - smoothstep(7.0, 18.0, depth);
  seen *= 1.0 - 0.019 * (max(facing, 0.0) * bump + flank * (1.0 - smoothstep(5.0, 17.0, depth)));
  float shine = abs(facing * facing * facing);
  // The side the pointer is on is the lit one, the far side only answers it.
  shine *= mix(1.0, facing > 0.0 ? 2.8 : 0.6, follow);
  seen += (1.0 - seen) * light.y * shine * max(1.0 - depth / 6.0, 0.0);
  return min(seen + light.x * shine * faceLine(-d, 1.02, px) / max(faceCover(d, px), 1e-4), vec3(1.0));
}
// The dark line just outside the rim, over what lies there: darkest on the flanks.
float faceHairline(vec3 page, vec2 n, float d, float px, vec2 dark) {
  return faceLine(d, 0.85, px) * min(dark.x * mix(dark.y, 1.0, 1.0 - abs(n.y)) / max(faceLuma(page), 0.35), 0.9);
}
// A capsule: the way out at a point, and how far out it is.
vec3 tabField(vec2 p, vec2 h) {
  float r = min(h.x, h.y);
  vec2 v = p - clamp(p, r - h, h - r);
  float l = length(v);
  return vec3(l > 1e-4 ? v / l : vec2(0.0, -1.0), l - r);
}
vec2 tabUv(vec2 p) {
  return toUv(uCenter + vec2(uBodyX, 0.0) + p * uCssPx * uFaceCast.w);
}
vec3 tabSeen(vec2 p, vec2 h) {
  vec3 f = tabField(p, h);
  if (f.z >= 0.0) return backdrop(tabUv(p), 0.0);
  float within = -f.z;
  float size = 2.0 * min(h.x, h.y);
  float inner = min(60.0, 0.15 * size) * uTab.x * tabProfile(within, min(0.1 * size, 20.0) * uTab.x);
  float below = 9.0 * uTab.y * tabProfile(within + inner, 36.0);
  vec3 ground = backdrop(tabUv(p + f.xy * (below * uTab.x - inner)), 0.0);
  float material = 0.2 * size * uTab.x * tabProfile(within, 0.16 * size);
  float content = 17.5 * uTab.x * tabProfile(within + material, 11.2);
  vec4 label = textureLod(uFront, tabUv((p - f.xy * (material + content)) / max(uTab.z, 1e-3)), 0.0);
  // (On dark glass the ink takes some of the light behind it.)
  label.rgb = min(label.rgb + label.a * uTab.w * 0.62 * max(ground - 0.06, 0.0), vec3(label.a));
  return label.rgb + ground * (1.0 - label.a);
}
// What the lens shows at a point. (Its light, rim and shadow are the kit's own, or tabFace's.)
vec3 tabLens(vec2 p) {
  vec2 h = uHalf / (uCssPx * uFaceCast.w);
  float px = uDevicePx / (uCssPx * uFaceCast.w);
  vec3 f = tabField(p, h);
  vec2 n = f.xy;
  float depth = max(-f.z, 0.0);
  vec3 seen = tabSeen(p, h);
  // The colours part along the rim: seven images, each in its share of the spectrum.
  if (depth < 14.0) {
    vec2 way = mat2(-0.258819, 0.965926, 0.965926, 0.258819) * n * (2.0 * min(h.x, h.y) * uTab.x / 57.0);
    vec3 w1 = tabSeen(p + way, h);
    vec3 c1 = tabSeen(p - way, h);
    vec3 w2 = tabSeen(p + 2.0 * way, h);
    vec3 c2 = tabSeen(p - 2.0 * way, h);
    vec3 w3 = tabSeen(p + 3.0 * way, h);
    vec3 c3 = tabSeen(p - 3.0 * way, h);
    vec3 parted = vec3(
      (w1.r + 2.0 * w2.r + 3.0 * w3.r) / 6.0,
      (3.0 * seen.g + 2.0 * (w1.g + c1.g) + w2.g + c2.g) / 9.0,
      (c1.b + 2.0 * c2.b + 3.0 * c3.b) / 6.0);
    seen = mix(seen, parted, (1.0 - depth / 14.0) * smoothstep(0.0, px, depth) * uTab.x);
  }
  return seen;
}
// The lens over a bar with a frosted face: its light goes with the bar's. Outside it, a soft ring
// of shadow just past its lower edge, and a hairline round it.
vec4 tabFace(vec2 p) {
  vec2 h = uHalf / uCssPx;
  float px = uDevicePx / uCssPx;
  vec3 f = tabField(p, h);
  vec2 n = f.xy;
  float d = f.z;
  float cover = faceCover(d, px);
  float dark = 0.0;
  if (cover < 1.0) {
    float sigma = mix(1.0, 3.0, uTab.x);
    float drop = tabField(p - vec2(0.0, 8.0), h).z;
    dark = 0.1 * uTab.x * (faceEdge((drop + 4.0) / sigma) - faceEdge(drop / sigma));
    dark += min((1.45 + 0.6 * abs(n.y)) * faceHairline(backdrop(toUv(uCenter + vec2(uBodyX, 0.0) + p * uCssPx), 0.0), n, d, px, uFaceLight.zw), 0.95) * uTab.x * (1.0 - dark);
  }
  if (cover <= 0.0) return vec4(0.0, 0.0, 0.0, dark);
  vec3 seen = tabLens(p / uFaceCast.w);
  float depth = max(-d, 0.0);
  float weight = uTab.x * (1.0 - smoothstep(0.16, 0.4, depth / min(h.x, h.y)));
  if (weight > 0.0) {
    vec3 lit = faceFinish(seen, n, d, px, uFaceLight.xy, uFaceAim);
    lit *= 1.0 - min(faceLine(-d, px * 0.9, px) / max(cover, 1e-4), 1.0) * mix(0.16, 0.07 * (1.0 - abs(n.y)), uTab.w);
    seen = mix(seen, lit, weight);
  }
  return vec4(seen * cover, cover + dark * (1.0 - cover));
}
#endif
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
#ifdef FACE
// Corners that ease into the edges: a squircle at smoothing 0.8125, that of
// github.com/unzoid/liquid-glass (corners.glsl, MIT, notice in glass-surface.tsx), its fit as it
// stands. A corner of radius r keeps a circular arc in its middle and leaves it over a stretch that
// reaches (1 + s) r along each edge; a side too short for that eases in less (s). psi: the angle
// round the arc's centre from the edge's own axis. Returns rho / r and its slope.
vec2 squircleTurn(float s, float psi) {
  float from = 1.5707963 - 0.7853982 * s;
  if (s < 1e-3 || psi <= from) return vec2(1.0, 0.0);
  float span = 1.5707963 + atan(s) - from;
  float root = sqrt(1.0 + s * s);
  float m1 = s * root * span;
  float k1 = s * s * (-0.76417 + s * (0.00658 + s * (1.63745 - 0.77474 * s)));
  float k2 = s * s * (0.29963 + s * (-0.15395 + s * (0.60184 + 0.57503 * s)));
  float u = clamp((psi - from) / span, 0.0, 1.0);
  float v = 1.0 - u;
  float bump = u * u * v * v;
  float bumps = 2.0 * u * v * v - 2.0 * u * u * v;
  float at = 1.0 + u * u * ((3.0 - 2.0 * u) * (root - 1.0) + (u - 1.0) * m1) + k1 * bump + k2 * bump * u;
  float slope = u * (6.0 * v * (root - 1.0) + (3.0 * u - 2.0) * m1) + k1 * bumps + k2 * (bumps * u + bump);
  return vec2(at, slope / span);
}
float squircle(vec2 p, vec2 b, float r, float much) {
  r = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + r;
  float edge = max(q.x, q.y) - r;
  if (r < 1e-3) return edge;
  vec2 s = clamp(b / r - 1.0, 0.0, 0.8125 * much);
  float span = length(q);
  // The corner lies between the rays (1, -s.y) and (-s.x, 1).
  if (span < 1e-4 || q.y < -s.y * q.x || q.x < -s.x * q.y) return edge;
  float phi = atan(q.y, q.x);
  bool top = phi > 0.7853982;
  vec2 turn = squircleTurn(top ? s.x : s.y, top ? phi : 1.5707963 - phi);
  float slope = turn.y / turn.x;
  return max((span - r * turn.x) * inversesqrt(1.0 + slope * slope), edge);
}
#endif
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
#ifdef FACE
  if (uFaceMade.y > 0.0) return squircle(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z), uFaceMade.y);
#endif
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
float blobRect(vec2 p) {
#ifdef FACE
  if (uFrameOn.y > 0.0) return squircle(p - uBlob.xy, uBlob.zw, uBlobShape.x, 1.0);
#endif
  return roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x);
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(blobRect(p), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(blobRect(p), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

#ifdef FACE
// The frost of a frosted face: as frosted, averaged as colour^gamma (uFaceBend.w).
vec3 faceFrost(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += pow(max(backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod), vec3(0.0)), vec3(uFaceBend.w)) * w;
    total += w;
  }
  return pow(sum / total, vec3(1.0 / uFaceBend.w));
}
// A frosted face at a point (design units) d from the rim, n the way out there. frost: what lies behind,
// already bent and blurred. The tone, the colour around it caught by the rim, and the light.
vec3 faceGlass(vec3 frost, vec2 local, vec2 n, float d) {
  float px = uDevicePx / uCssPx;
  float dist = d / uCssPx;
  float within = max(-dist, 0.0);
  float halfMin = min(uHalf.x, uHalf.y) / uCssPx;
  float luma = faceLuma(frost);
  float most = max(max(frost.r, frost.g), frost.b);
  float chroma = most - min(min(frost.r, frost.g), frost.b);
  float saturation = uFace.w * (1.0 - 0.38 * smoothstep(0.12, 0.72, chroma));
  // (No lift: clear glass, which has no tone of its own.)
  vec3 seen = uFace.x > 0.0 ? clamp(vec3(uFace.x + luma * (uFace.y - uFace.z * luma)) + (frost - luma) * saturation, 0.0, 1.0) : frost;
  // The outermost point sees both sides of the edge.
  if (within < 1.0 && uFace.x > 0.0) {
    float outer = max(16.0, halfMin * 0.5) * tabProfile(within, max(16.0, halfMin * 0.4));
    seen = mix(seen, faceFrost(uCenter + local + n * outer * uCssPx, uFaceMore.y), 0.6 * (1.0 - within));
  }
  if (uFaceTint.a > 0.0) seen = mix(seen, clamp(uFaceTint.rgb * (0.75 + 0.5 * faceLuma(seen)), 0.0, 1.0), uFaceTint.a);
  vec3 lit = faceFinish(seen, n, dist, px, uFaceLight.xy, uFaceAim);
  // Colour brighter than what is under the rim, up to 60px off, spills onto it.
  bool crisp = uFaceMore.y <= 0.0;
  float reach = min(crisp ? 5.0 : 12.0, 0.6 * halfMin);
  if (within < reach && uFaceAim >= 0.0) {
    float wash = 1.0 - within / reach;
    vec2 edge = uCenter + local - n * d;
    vec2 ray = n * 60.0 * uCssPx;
    // (Read from the picture of the surroundings: the glass's own ends well before that.)
    float soft = uFaceMore.y * 1.6;
    vec3 nearby;
    if (crisp) {
      // Sharp glass: a narrow fan of points, so that one stroke counts for little.
      vec2 side = vec2(-ray.y, ray.x) * 0.1;
      nearby = 0.24 * around(edge + ray * 0.24 - side, 0.0) + 0.22 * around(edge + ray * 0.4 + side, 0.0) + 0.2 * around(edge + ray * 0.57, 0.0) + 0.18 * around(edge + ray * 0.76 - side, 0.0) + 0.16 * around(edge + ray * 0.98 + side, 0.0);
    } else {
      vec3 far = around(edge + ray, soft);
      nearby = max(0.42 * around(edge + ray * 0.33, soft) + 0.34 * around(edge + ray * 0.66, soft) + 0.24 * far, 0.62 * far);
    }
    float hue = max(max(nearby.r, nearby.g), nearby.b) - min(min(nearby.r, nearby.g), nearby.b);
    if (hue > 0.008) {
      vec3 delta = max(nearby - around(edge, soft), vec3(0.0));
      float peak = max(max(delta.r, delta.g), delta.b);
      if (peak > 0.0) {
        float bevel = faceLine(-dist, 1.2, px) / max(faceCover(dist, px), 1e-4);
        vec2 off = (local - n * d - vec2(uBodyX, 0.0)) / uHalf;
        float glint = 1.0 - smoothstep(0.0, 0.75, abs(dot(off, vec2(-n.y, n.x))));
        lit += (1.0 - lit) * delta * (crisp ? 0.55 : inversesqrt(0.05 + peak)) * smoothstep(0.008, 0.075, hue) * (0.3 * wash * wash + (0.66 + 0.2 * glint) * bevel);
      }
    }
  }
  return lit;
}
#endif
void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);
#ifdef FACE
  bool faced = uFaceBend.x > 0.0;
  // Laid over the lens's own glass: that one is drawn too, and has the frost's own pass to itself.
  bool blends = faced && uFaceMore.x < 1.0;
  if (faced && uTab.x > 0.0) {
    outColor = pre ? vec4(0.0) : tabFace((local - vec2(uBodyX, 0.0)) / uCssPx);
    return;
  }
#endif

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + Σ r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  // (uRoom: what the canvas keeps at its sides and top for the glass alone. The shadow ends before it.)
  float border = min(min(px.x - uRoom.x, px.y - uRoom.y), min(uSize.x - px.x - uRoom.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  // One glass over the other, the upper one's shadow falls across the line between the two, onto
  // the lower one's side, and the shared place (ny) there says "above my middle: no shadow": the
  // shadow would stop at the line. So stacked glasses each cast their own shadow whole, on both
  // sides of the line, as two that have not melted do (see share below). stacked: 0 for glasses
  // side by side, where nothing of this is done, to 1 for one right over the other.
  float stacked = 0.0;
  if (uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));
#ifdef FACE
  if (faced) {
    float shade = uFaceCast.z * (1.0 - faceEdge(caster(local - vec2(0.0, uFaceCast.x * uCssPx)) / (uFaceCast.y * uCssPx)));
    float d = dist / uCssPx;
    if (d < 2.5) {
      float e = 0.5 * uCssPx;
      vec2 n = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);
      shade += (1.0 - shade) * faceHairline(backdrop(toUv(uCenter + local), 0.0), n, d, uDevicePx / uCssPx, uFaceLight.zw);
    }
    outsideCol = mix(outsideCol, vec4(0.0, 0.0, 0.0, shade), uFaceMore.x);
  }
  // Where the frame of a Card goes: all of the shape, or what came out of the body.
  float frameHere = uFrameOn.y > 0.0 ? max(uFrameOn.x, uBlobShape.y > 0.0 ? smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners)) : 0.0) : 0.0;
  vec2 frameOut = vec2(0.0, -1.0);
  if (frameHere > 0.0 && dist > -18.0 * uCssPx && dist < 2.5 * uCssPx) {
    float e = 0.5 * uCssPx;
    frameOut = normalize(vec2(shape(local + vec2(e, 0.0)) - shape(local - vec2(e, 0.0)), shape(local + vec2(0.0, e)) - shape(local - vec2(0.0, e))) + 1e-6);
    float line = frameHere * faceHairline(backdrop(toUv(uCenter + local), 0.0), frameOut, dist / uCssPx, uDevicePx / uCssPx, uFrame.zw);
    outsideCol = vec4(0.0, 0.0, 0.0, line) + outsideCol * (1.0 - line);
  }
#endif

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
#ifdef FACE
  if (faced && !blends) aa = 0.8 * uDevicePx;
#endif
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    // (Stacked, each casts its own shadow on both sides: see stacked above.)
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

#ifdef FACE
  vec3 faceBody = vec3(0.0);
  float faceShare = blends ? uFaceMore.x * (uBlobShape.y > 0.0 ? 1.0 - smoothstep(-2.0, uFaceMore.z, bodyRect(local - vec2(uBodyX, 0.0), uCorners)) : 1.0) : 1.0;
  if (faced && faceShare > 0.0 && !(pre && blends)) {
    float e = 0.5 * uCssPx;
    vec2 n = normalize(vec2(shape(local + vec2(e, 0.0)) - shape(local - vec2(e, 0.0)), shape(local + vec2(0.0, e)) - shape(local - vec2(0.0, e))) + 1e-6);
    float halfMin = min(uHalf.x, uHalf.y);
    float pull = halfMin * uFaceBend.y * tabProfile(max(-dist, 0.0), clamp(uFaceBend.x * uCssPx, uCssPx, halfMin));
    float deep = pre || blends ? 0.0 : frostDeep(dist);
    vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
    if (deep < 1.0) {
      vec2 at = uCenter + local;
      vec3 here = uFaceMore.y > 0.0 ? faceFrost(at - n * pull, uFaceMore.y) : backdrop(toUv(at - n * pull), 0.0);
      float parted = uFaceMade.x * pull / max(halfMin * uFaceBend.y, 1e-3);
      if (parted > 0.001) {
        vec2 red = at - n * pull * (1.0 - parted);
        vec2 blue = at - n * pull * (1.0 + parted);
        here.r = uFaceMore.y > 0.0 ? faceFrost(red, uFaceMore.y).r : backdrop(toUv(red), 0.0).r;
        here.b = uFaceMore.y > 0.0 ? faceFrost(blue, uFaceMore.y).b : backdrop(toUv(blue), 0.0).b;
      }
      frost = mix(here, frost, deep);
    }
    if (pre) {
      outColor = vec4(frost, 1.0);
      return;
    }
    vec3 face = faceGlass(frost * (1.0 - uFaceBend.z), local, n, dist);
    faceBody = face;
    if (uFaceAim >= 0.0) {
      // The light of a press is the kit's own (GLOW, LIGHT).
      float glow = glowAt;
      if (uNearCount > 0.0) glow = glow * ownLight + glowNear;
      float faceL = max(faceLuma(face), 1e-4);
      face *= pow(faceL, 1.0 / (1.0 + glow)) / faceL;
      float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
      if (uNearCount > 0.0) white = white * ownLight + lightNear;
      face = mix(face, vec3(1.0), min(white, 1.0));
      if (!blends) {
        outColor = mix(outsideCol, vec4(clamp(face, 0.0, 1.0), 1.0), mask * cover);
        return;
      }
      faceBody = face;
    }
  }
#endif

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
#ifdef FACE
  if (faced && !blends) {
    // Under the kit's own light: everything below is what liquid glass gets.
    glass = faceBody;
  } else if (uTab.x > 0.0) {
    glass = tabLens((local - vec2(uBodyX, 0.0)) / (uCssPx * uFaceCast.w));
  } else
#endif
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
#ifdef FACE
  if (blends && uFaceAim < 0.0) glass = mix(glass, faceBody, faceShare);
#endif
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
#ifdef FACE
  if (frameHere > 0.0 && dist > -18.0 * uCssPx) {
    float px = uDevicePx / uCssPx;
    float d = dist / uCssPx;
    vec3 framed = faceFinish(clamp(glass, 0.0, 1.0), frameOut, d, px, uFrame.xy, 0.0);
    // Colour brighter than what is under the rim spills onto it, as on the Card. (It is read from
    // the glass's own picture of the page, so from no further off than that has room for.)
    if (d > -12.0) {
      float wash = 1.0 + min(d, 0.0) / 12.0;
      vec2 edge = uCenter + local - frameOut * dist;
      vec2 ray = frameOut * 24.0 * uCssPx;
      float lod = log2(max(12.0 * uCssPx * uUnit, 1.0));
      vec3 nearby = 0.4 * backdrop(toUv(edge + ray * 0.33), lod) + 0.35 * backdrop(toUv(edge + ray * 0.66), lod) + 0.25 * backdrop(toUv(edge + ray), lod);
      vec3 delta = max(nearby - backdrop(toUv(edge), lod), vec3(0.0));
      float peak = max(max(delta.r, delta.g), delta.b);
      float hue = max(max(nearby.r, nearby.g), nearby.b) - min(min(nearby.r, nearby.g), nearby.b);
      if (peak > 0.0 && hue > 0.008) {
        float bevel = faceLine(-d, 1.2, px) / max(faceCover(d, px), 1e-4);
        framed += (1.0 - framed) * delta * inversesqrt(0.05 + peak) * smoothstep(0.008, 0.075, hue) * (0.3 * wash * wash + 0.76 * bevel);
      }
    }
    glass = mix(glass, framed, frameHere);
  }
  if (blends && uFaceAim >= 0.0) glass = mix(glass, faceBody, faceShare);
#endif
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;
function createEngine() {
	const glCanvas = document.createElement("canvas");
	const gl = glCanvas.getContext("webgl2", {
		alpha: true,
		premultipliedAlpha: true,
		antialias: false,
		depth: false,
		stencil: false
	});
	if (!gl) return null;
	const compile = (type, src) => {
		const s = gl.createShader(type);
		if (!s) return null;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		return s;
	};
	const vs = compile(gl.VERTEX_SHADER, VERTEX$1);
	const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT$1);
	const program = gl.createProgram();
	if (!vs || !fs || !program) return null;
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		for (const s of [vs, fs]) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("[liquid-glass] shader failed to compile", gl.getShaderInfoLog(s));
		return null;
	}
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
		-1,
		-1,
		3,
		-1,
		-1,
		3
	]), gl.STATIC_DRAW);
	const attr = gl.getAttribLocation(program, "a");
	gl.enableVertexAttribArray(attr);
	gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
	const layer = () => {
		const canvas = document.createElement("canvas");
		return {
			canvas,
			ctx: canvas.getContext("2d")
		};
	};
	const filters = (mipmapped) => {
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmapped ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
	};
	const texture = (mipmapped) => {
		const tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
		filters(mipmapped);
		if (mipmapped) gl.generateMipmap(gl.TEXTURE_2D);
		return tex;
	};
	/** The part to upload, copied out of its canvas pixel for pixel (see `upload`). */
	const strip = layer();
	/** Binds a picture on the texture unit that is active, with storage for this size: true when that storage is new (and empty). */
	const room = (to, w, h, mipmapped) => {
		if (to.tex && to.w === w && to.h === h) {
			gl.bindTexture(gl.TEXTURE_2D, to.tex);
			return false;
		}
		if (to.tex) gl.deleteTexture(to.tex);
		to.tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, to.tex);
		filters(mipmapped);
		gl.texStorage2D(gl.TEXTURE_2D, mipmapped ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h);
		to.w = w;
		to.h = h;
		return true;
	};
	/**
	
	* Puts a canvas into a picture, on the texture unit that is active. Its storage is made once
	
	* for a size (with every mip level, where the picture is seen blurred) and a canvas of that size
	
	* is then written into it in place: asking for a new image on every upload makes the GPU give
	
	* the texture new storage each time.
	
	* With `part`, only that part of the canvas is written, once the storage is there: the part it
	
	* wrote is returned, null for all of it. (The part is copied into a canvas of its own size and
	
	* that one is uploaded: browsers do not agree on which part of a canvas a sub-rectangle upload
	
	* takes once it is flipped, as these are.)
	
	*/
	const upload = (to, from, mipmapped, part) => {
		const w = from.width;
		const h = from.height;
		if (room(to, w, h, mipmapped)) part = null;
		if (part && strip.ctx) {
			const sw = Math.min(w, Math.max(strip.canvas.width, part.w));
			const sh = Math.min(h, Math.max(strip.canvas.height, part.h));
			if (strip.canvas.width !== sw || strip.canvas.height !== sh) {
				strip.canvas.width = sw;
				strip.canvas.height = sh;
			}
			part = {
				x: Math.min(part.x, w - sw),
				y: Math.min(part.y, h - sh),
				w: sw,
				h: sh
			};
			const c = strip.ctx;
			c.globalCompositeOperation = "copy";
			c.imageSmoothingEnabled = false;
			c.drawImage(from, part.x, part.y, part.w, part.h, 0, 0, part.w, part.h);
			gl.texSubImage2D(gl.TEXTURE_2D, 0, part.x, h - part.y - part.h, gl.RGBA, gl.UNSIGNED_BYTE, strip.canvas);
		} else {
			part = null;
			gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, from);
		}
		if (mipmapped) gl.generateMipmap(gl.TEXTURE_2D);
		return part ?? null;
	};
	const back = layer();
	const front = layer();
	if (!back.ctx || !front.ctx) return null;
	const LAYER_SIZES = 12;
	const layersOf = new Map();
	let layerUse = 0;
	const sized = (w, h) => {
		const l = layer();
		l.canvas.width = w;
		l.canvas.height = h;
		return l;
	};
	const layersFor = (w, h, fw, fh) => {
		const key$1 = `${w}x${h}|${fw}x${fh}`;
		let l = layersOf.get(key$1);
		if (!l) {
			if (layersOf.size >= LAYER_SIZES) {
				let oldest = "";
				let least = Infinity;
				for (const [k, o] of layersOf) if (o.used < least) [oldest, least] = [k, o.used];
				const gone = layersOf.get(oldest);
				for (const o of gone ? [gone.back, gone.front] : []) if (o) o.canvas.width = o.canvas.height = 0;
				layersOf.delete(oldest);
			}
			layersOf.set(key$1, l = {
				back: sized(w, h),
				front: null,
				used: 0
			});
		}
		if (fw && !l.front) l.front = sized(fw, fh);
		l.used = ++layerUse;
		return l;
	};
	/**
	
	* Glass frosted all over shows nothing of the page sharper than its frost: every reading of the
	
	* page is at mip level log2(0.8 × the frost's softness in device px) − 0.5 or above (frosted in
	
	* FRAGMENT). The levels beneath that are never read. So the page is painted that many halvings
	
	* smaller to begin with, `most` at most, and the shader reads it that many levels lower
	
	* (uBackSkip): a quarter or a sixteenth of the pixels to paint, upload and build mipmaps from,
	
	* on every frame of live glass. Glass that shows the page sharp anywhere (no frost, a frost
	
	* mixed with the sharp bend, a blob with a glass of its own) keeps the full picture.
	
	*/
	const BACK_SKIP = { most: 2 };
	const backSkipOf = (m, dpr) => {
		const r = m.refraction;
		if (!r || m.blob?.material || clamp(r.blurMix ?? 1) < 1) return 0;
		const soft = Math.max(0, r.blur ?? 0) * Math.min(1, Math.max(.05, m.tune?.frostEdge ?? 1)) * dpr;
		return soft > 0 ? clamp(Math.floor(Math.log2(soft * .8) - .5), 0, BACK_SKIP.most) : 0;
	};
	const painted = new Map();
	const around = layer();
	if (!around.ctx) return null;
	/** The pictures of the surroundings taken on this frame. */
	const pictured = [];
	const mirrored = new Map();
	/** Texels per CSS px of that picture: it is only ever seen blurred. */
	const AROUND_SCALE = .5;
	/** The views whose picture of the surroundings is going over to a new one: each is drawn on every frame until it has. */
	const turning = new Set();
	/**
	
	* A picture at a glance: a quarter of its size each way, which is still finer than the glass
	
	* ever sees it (the rim reads it blurred over its reach). Two pictures alike at a glance, to
	
	* within `GLANCE_APART` levels of 255, show the same on the rim: the new one starts no fade.
	
	* The canvas only grows, and is read on the CPU (it is never drawn on the GPU).
	
	*/
	const GLANCE = .25;
	const GLANCE_APART = 2;
	const glance = document.createElement("canvas");
	const glanceCtx = glance.getContext("2d", { willReadFrequently: true });
	const glanceOf = (from) => {
		if (!glanceCtx) return null;
		const w = Math.max(1, Math.round(from.width * GLANCE));
		const h = Math.max(1, Math.round(from.height * GLANCE));
		if (glance.width < w || glance.height < h) {
			glance.width = Math.max(glance.width, w);
			glance.height = Math.max(glance.height, h);
		}
		glanceCtx.globalCompositeOperation = "copy";
		glanceCtx.imageSmoothingQuality = "high";
		glanceCtx.drawImage(from, 0, 0, from.width, from.height, 0, 0, w, h);
		return glanceCtx.getImageData(0, 0, w, h).data;
	};
	const unlike = (a, b) => {
		if (a.length !== b.length) return true;
		for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > GLANCE_APART) return true;
		return false;
	};
	/**
	
	* What mixes two pictures of the surroundings into a third (MIX), made when glass first takes
	
	* such a picture: a program of a few lines and the framebuffer it draws through. null = it could not be
	
	* made, and a new picture takes the old one's place at once, as it did.
	
	*/
	let mixer;
	const mixerOf = () => {
		if (mixer !== void 0) return mixer;
		mixer = null;
		const shader = compile(gl.FRAGMENT_SHADER, MIX);
		const mixing = gl.createProgram();
		const fbo = gl.createFramebuffer();
		if (!shader || !mixing || !fbo) return null;
		gl.attachShader(mixing, vs);
		gl.attachShader(mixing, shader);
		gl.bindAttribLocation(mixing, attr, "a");
		gl.linkProgram(mixing);
		if (!gl.getProgramParameter(mixing, gl.LINK_STATUS)) return null;
		gl.useProgram(mixing);
		gl.uniform1i(gl.getUniformLocation(mixing, "uWas"), 4);
		gl.uniform1i(gl.getUniformLocation(mixing, "uNext"), 5);
		gl.useProgram(drawing.program);
		return mixer = {
			program: mixing,
			at: gl.getUniformLocation(mixing, "uMix"),
			fbo,
			sure: false
		};
	};
	/** A fade that has run its time: the new picture is the one the glass reads. */
	const settle = (a) => {
		[a.pic, a.next] = [a.next, a.pic];
		a.since = 0;
	};
	/**
	
	* Draws the picture the glass reads as its two mixed, `share` of the new one in it, and leaves
	
	* it bound on the texture unit of the surroundings. The pictures are a few thousand texels:
	
	* this is the whole cost of a frame of the fade, whatever the size of the glass.
	
	*/
	const mix = (a, share, devW, devH) => {
		const m = mixerOf();
		if (!m) return settle(a);
		gl.activeTexture(gl.TEXTURE4);
		gl.bindTexture(gl.TEXTURE_2D, a.was.tex);
		gl.activeTexture(gl.TEXTURE5);
		gl.bindTexture(gl.TEXTURE_2D, a.next.tex);
		gl.activeTexture(gl.TEXTURE2);
		room(a.pic, a.w, a.h, true);
		gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a.pic.tex, 0);
		if (!m.sure) {
			m.sure = true;
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
				mixer = null;
				return settle(a);
			}
		}
		gl.viewport(0, 0, a.w, a.h);
		gl.useProgram(m.program);
		gl.uniform4f(m.at, a.dx, a.dy, share, 0);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.useProgram(drawing.program);
		gl.viewport(0, 0, devW, devH);
		gl.generateMipmap(gl.TEXTURE_2D);
	};
	/** It is taken again this often, at most (ms). */
	const AROUND_EVERY = 400;
	/**
	
	* While something on the page moves or is lit, a picture already taken is kept, at most this long
	
	* (ms), and taken again once all is still: taken half way, it would keep a neighbour lit by a
	
	* press after its light has gone (until something took it again). `live` glass does not wait.
	
	*/
	const AROUND_WAIT = 2e3;
	/** Something on the page moved or was lit on the last frame, or so far on this one. */
	let busy = false;
	let ranLast = false;
	const blank = {
		back: texture(true),
		front: texture(false)
	};
	gl.activeTexture(gl.TEXTURE3);
	gl.bindTexture(gl.TEXTURE_2D, blank.front);
	gl.activeTexture(gl.TEXTURE0);
	/** The page behind a still lens is read again this often while only the light moves (ms). */
	const REPAINT_EVERY = 120;
	/**
	
	* While only the light moves, that is for what the pointer changes on the page (a hover under it,
	
	* and the hover it leaves behind): glass the pointer is not near reads nothing new, so it keeps the
	
	* picture it has. Near is within this much of the glass's canvas (CSS px), or there this recently
	
	* (ms: a hover's way out, once the pointer has gone).
	
	*/
	const POINTER_NEAR = {
		reach: 48,
		after: 600
	};
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	/**
	
	* The frost's own pass. Frost is 32 readings of the page for every pixel of the glass, most of
	
	* what the GPU does for a frosted card. From `area` device px of glass up, and where the frost
	
	* is at least `sigma` device px soft, it is first worked out into a picture a fraction of the
	
	* size: one texel for every (its softness ÷ `texel`) px each way, `most` at most, since a frost
	
	* that soft has nothing finer to show. The glass then reads that picture, except along its rim
	
	* (frostDeep in FRAGMENT). Smaller glass gains nothing from a second pass and keeps the one.
	
	* Measured on the same cards drawn both ways, the two pictures differ by 5 levels in 255 at
	
	* most, and by more than 1 on fewer than one pixel in a thousand. A blob with a glass of its own (a surface that opens)
	
	* frosts by a different amount at every point, and keeps the one pass too.
	
	*/
	const FROST_PASS = {
		area: 15e4,
		sigma: 5,
		texel: 2.5,
		most: 3
	};
	const frostPic = {
		tex: null,
		fbo: null,
		w: 0,
		h: 0,
		broken: false
	};
	/** Makes room in the frost's picture for w × h texels (it only grows). False where this GPU cannot draw into it. */
	const frostRoom = (w, h) => {
		if (frostPic.broken) return false;
		if (frostPic.tex && frostPic.w >= w && frostPic.h >= h) return true;
		const tw = Math.max(frostPic.w, w);
		const th = Math.max(frostPic.h, h);
		if (frostPic.tex) gl.deleteTexture(frostPic.tex);
		frostPic.tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE3);
		gl.bindTexture(gl.TEXTURE_2D, frostPic.tex);
		filters(false);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, tw, th);
		frostPic.fbo ??= gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, frostPic.fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, frostPic.tex, 0);
		frostPic.broken = gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE;
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		frostPic.w = tw;
		frostPic.h = th;
		return !frostPic.broken;
	};
	/** Puts a program that has linked in use, and tells it once which texture unit holds what. */
	const drawingOf = (of) => {
		gl.useProgram(of);
		gl.uniform1i(gl.getUniformLocation(of, "uBack"), 0);
		gl.uniform1i(gl.getUniformLocation(of, "uFront"), 1);
		gl.uniform1i(gl.getUniformLocation(of, "uAround"), 2);
		gl.uniform1i(gl.getUniformLocation(of, "uFrostPic"), 3);
		return {
			program: of,
			at: new Map(),
			held: new Map(),
			frostPassAt: gl.getUniformLocation(of, "uFrostPass"),
			frostPassHeld: 0
		};
	};
	/** The kit's own glass, and the one in use now (it, or the one below). */
	const plain = drawingOf(program);
	let drawing = plain;
	/**
	
	* The program with the frosted face and the tab bar's lens in it (FACE in FRAGMENT): a page with
	
	* neither never compiles it. `prepare` starts on it ahead of its first frame, off the main thread
	
	* where the browser can; asked for its state before then, it would hold that thread up.
	
	*/
	let faced;
	const prepare = () => {
		if (faced !== void 0) return;
		faced = null;
		const shader = compile(gl.FRAGMENT_SHADER, FRAGMENT$1.replace("\n", "\n#define FACE\n"));
		const started = gl.createProgram();
		if (!shader || !started) return;
		gl.attachShader(started, vs);
		gl.attachShader(started, shader);
		gl.bindAttribLocation(started, attr, "a");
		gl.linkProgram(started);
		faced = { started };
	};
	const facedOf = () => {
		prepare();
		if (!faced) return plain;
		if (faced.ready) return faced.ready;
		if (gl.getProgramParameter(faced.started, gl.LINK_STATUS)) return faced.ready = drawing = drawingOf(faced.started);
		console.warn("[liquid-glass] the frosted surface failed to compile", gl.getAttachedShaders(faced.started)?.map((s) => gl.getShaderInfoLog(s)).join(" "));
		faced = null;
		return plain;
	};
	const u = (name) => {
		const { at } = drawing;
		if (!at.has(name)) at.set(name, gl.getUniformLocation(drawing.program, name));
		return at.get(name) ?? null;
	};
	const sent = [];
	const names = [];
	const sizes = [];
	const set = (name, a, b, c, d) => {
		names.push(name);
		sizes.push(b === void 0 ? 1 : c === void 0 ? 2 : d === void 0 ? 3 : 4);
		sent.push(a, b ?? 0, c ?? 0, d ?? 0);
	};
	const send = () => {
		const { held } = drawing;
		for (let i = 0; i < names.length; i++) {
			const at = i * 4;
			const a = sent[at];
			const b = sent[at + 1];
			const c = sent[at + 2];
			const d = sent[at + 3];
			let h = held.get(names[i]);
			if (h && h[0] === a && h[1] === b && h[2] === c && h[3] === d) continue;
			if (!h) held.set(names[i], h = [
				a,
				b,
				c,
				d
			]);
			else [h[0], h[1], h[2], h[3]] = [
				a,
				b,
				c,
				d
			];
			const to = u(names[i]);
			if (sizes[i] === 1) gl.uniform1f(to, a);
			else if (sizes[i] === 2) gl.uniform2f(to, a, b);
			else if (sizes[i] === 3) gl.uniform3f(to, a, b, c);
			else gl.uniform4f(to, a, b, c, d);
		}
	};
	/** What a view's canvas shows now: its uniforms (empty = nothing usable) and its CSS box. */
	const shown = new WeakMap();
	const views = new Set();
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
	let dead = false;
	const probeCanvas = document.createElement("canvas");
	probeCanvas.width = probeCanvas.height = 1;
	const probe = probeCanvas.getContext("2d", { willReadFrequently: true });
	const ABSOLUTE = /^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i;
	const resolved = new Map();
	const resolveColor = (css$22) => {
		if (!probe) return [
			1,
			1,
			1,
			1
		];
		const fixed = ABSOLUTE.test(css$22) && !/currentcolor/i.test(css$22);
		const known = fixed ? resolved.get(css$22) : void 0;
		if (known) return [
			known[0],
			known[1],
			known[2],
			known[3]
		];
		const span = document.createElement("span");
		span.style.color = css$22;
		document.body.appendChild(span);
		const computed = getComputedStyle(span).color;
		span.remove();
		probe.clearRect(0, 0, 1, 1);
		probe.fillStyle = computed;
		probe.fillRect(0, 0, 1, 1);
		const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
		if (fixed) {
			if (resolved.size > 400) resolved.clear();
			resolved.set(css$22, [
				r / 255,
				g / 255,
				b / 255,
				a / 255
			]);
		}
		return [
			r / 255,
			g / 255,
			b / 255,
			a / 255
		];
	};
	const pointer = {
		x: 0,
		y: 0,
		active: false,
		moved: false,
		mix: 0
	};
	const beam = {
		x: 0,
		y: 0,
		over: null,
		id: -1
	};
	const lights = new Map();
	let relit = false;
	const hostOf = (v) => v.canvas.parentElement;
	/** The pointer is on this glass: inside its body, and on its host (not on something lying over it). */
	const onBlob = (s) => !!s.blob && Math.abs(beam.x - (s.sx - s.bodyX + s.blob.x)) <= s.blob.hx && Math.abs(beam.y - (s.sy + s.blob.y)) <= s.blob.hy;
	const under = (v, s) => {
		if ((Math.abs(beam.x - s.sx) > s.hx || Math.abs(beam.y - s.sy) > s.hy) && !onBlob(s)) return false;
		if (s.free) return true;
		const host = hostOf(v);
		return !!host && beam.over instanceof Node && host.contains(beam.over) && !host.matches(":disabled, [data-disabled], [aria-disabled=\"true\"]");
	};
	/** A press belongs to the innermost glass under it: a button on a card lights up, the card does not. */
	const innermost = (v) => {
		const host = hostOf(v);
		for (const [other, s] of lights) {
			const inner = hostOf(other);
			if (other !== v && !s.free && other.visible && host && inner && inner !== host && host.contains(inner) && under(other, s)) return false;
		}
		return true;
	};
	/** Advances a view's light; true while it still changes. */
	const stepLight = (v, dt, still) => {
		const s = lights.get(v);
		if (!s) return false;
		const held = s.press || s.key;
		const target = LIGHT.on && held ? LIGHT.press : 0;
		if (still) {
			const changed = s.glow.x !== target;
			s.glow.x = target;
			s.glow.v = 0;
			return changed;
		}
		return stepSpring$1(s.glow, target, held ? {
			omega: 2 * Math.PI / Math.max(LIGHT.rise, .01),
			zeta: clamp(1 - LIGHT.riseBounce, .05, 1)
		} : {
			omega: 2 * Math.PI / Math.max(LIGHT.fade, .01),
			zeta: 1
		}, dt);
	};
	/** What counts as a choice inside a surface. */
	const CHOICES = ":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])";
	const flashes = new Map();
	const flashTune = (small, brief = false) => {
		if (brief) return {
			...flashTune(small),
			...GLOW_BRIEF
		};
		if (small <= 0) return GLOW;
		if (small >= 1) return GLOW_SMALL;
		const mixed = { ...GLOW };
		for (const name of Object.keys(mixed)) mixed[name] = lerp$1(GLOW[name], GLOW_SMALL[name], small);
		return mixed;
	};
	/**
	
	* Light on this glass at this point (viewport px), or at its centre. Presses that land before
	
	* the last has faded add up. `choice`: the element chosen inside a surface, whose light it is.
	
	*/
	const flash = (v, x, y, choice, on, halo = false, brief = false) => {
		const host = hostOf(v);
		if (!host) return null;
		let f = flashes.get(v);
		if (!f) flashes.set(v, f = {
			glow: {
				x: 0,
				v: 0
			},
			spread: {
				x: 0,
				v: 0
			},
			x: 0,
			y: 0,
			hold: 0,
			level: 0,
			small: 0,
			height: 0,
			by: -1,
			key: false,
			choice: false,
			halo: false,
			brief: false
		});
		const r = host.getBoundingClientRect();
		if (f.glow.x < .08) f.spread.x = f.spread.v = 0;
		f.x = x === void 0 ? 0 : clamp(x - (r.left + r.width / 2), -r.width / 2, r.width / 2);
		f.y = y === void 0 ? 0 : clamp(y - (r.top + r.height / 2), -r.height / 2, r.height / 2);
		f.choice = !!choice;
		f.halo = halo;
		f.brief = brief;
		f.height = (choice ?? on ?? host).offsetHeight;
		f.small = choice ? 0 : 1 - smooth(2, 2.4, (on ?? host).offsetWidth / Math.max(f.height, 1));
		const tune = flashTune(f.small, f.brief);
		const share = v.button === true ? 1 : v.flash ?? 1;
		f.level = Math.min(Math.max(f.glow.x, 0) + (choice ? tune.select : share), tune.stack * share);
		f.hold = tune.hold;
		wake();
		return f;
	};
	/** Advances a button's flash; true while it still changes. */
	const stepFlash = (v, dt, still) => {
		const f = flashes.get(v);
		if (!f) return false;
		if (still) {
			const changed = f.glow.x !== 0;
			f.glow.x = f.glow.v = f.spread.x = f.spread.v = f.hold = 0;
			return changed;
		}
		const lit = f.by !== -1 || f.key || f.hold > 0;
		const holding = f.hold > 0;
		f.hold = Math.max(0, f.hold - dt);
		const tune = flashTune(f.small, f.brief);
		const a = stepSpring$1(f.glow, lit ? f.level : 0, {
			omega: lit ? tune.riseSpeed : tune.fadeSpeed,
			zeta: 1
		}, dt);
		const b = stepSpring$1(f.spread, lit || f.glow.x > .004 ? 1 : 0, {
			omega: tune.spreadSpeed,
			zeta: 1
		}, dt);
		return holding || a || b && f.glow.x > .004;
	};
	/** The flash as a lens's `glow`, for a lens that brings none of its own. (The canvas is scaled with the host: the light is measured on the page, so it is divided by that scale.) */
	const flashOf = (v) => {
		const f = flashes.get(v);
		if (!f || f.glow.x <= .004) return void 0;
		const tune = flashTune(f.small, f.brief);
		const k = Math.max(.5, v.grow ?? 1);
		const far = clamp(f.spread.x);
		const reach = f.choice ? tune.selectReach + tune.selectSpread * far : tune.reach + tune.spread * far;
		return {
			x: f.x / k,
			y: f.y / k,
			r: f.height * reach,
			amount: Math.max(0, f.glow.x) * tune.amount,
			blob: 1,
			halo: f.halo ? {
				around: "body",
				amount: tune.halo
			} : void 0
		};
	};
	const pulls = new Map();
	const pulledOf = (v) => {
		let p = pulls.get(v);
		if (!p) pulls.set(v, p = {
			x: {
				x: 0,
				v: 0
			},
			y: {
				x: 0,
				v: 0
			},
			by: null,
			driftX: 0,
			driftY: 0,
			own: null,
			moved: "",
			scaled: ""
		});
		return p;
	};
	/** The centre of the glass on screen where it rests, without the pull. */
	const restOf = (host, p) => {
		const r = host.getBoundingClientRect();
		return {
			x: r.left + r.width / 2 - p.x.x,
			y: r.top + r.height / 2 - p.y.x
		};
	};
	const letGo = (v, p) => {
		p.by = null;
		v.held = false;
	};
	/** Advances a view's pull and writes its host's `translate` and `scale`; true while it still moves. */
	const stepPull = (v, dt, still) => {
		const p = pulls.get(v);
		if (!p && v.grow === void 0) return false;
		const host = hostOf(v);
		if (!host) return false;
		const s = p ?? pulledOf(v);
		if (s.by && (v.pull !== true || !PULL.on)) letGo(v, s);
		let sx = 1;
		let sy = 1;
		let moving = false;
		if (still) s.x.x = s.x.v = s.y.x = s.y.v = s.driftX = s.driftY = 0;
		else if (s.by || s.x.x !== 0 || s.y.x !== 0 || s.x.v !== 0 || s.y.v !== 0 || s.driftX !== 0 || s.driftY !== 0) {
			const w = Math.max(host.offsetWidth, 1);
			const h = Math.max(host.offsetHeight, 1);
			const size = Math.max(w, h);
			const small = size <= PULL.smallUntil;
			let tx = 0;
			let ty = 0;
			const by = s.by;
			if (by) {
				const at$1 = restOf(host, s);
				const dx = small ? by.nowX - by.x - (at$1.x - by.cx) : by.nowX - clamp(by.nowX, at$1.x - w / 2, at$1.x + w / 2);
				const dy = small ? by.nowY - by.y - (at$1.y - by.cy) : by.nowY - clamp(by.nowY, at$1.y - h / 2, at$1.y + h / 2);
				const limit = small ? PULL.smallReach + PULL.smallReachPerPx * size : Math.min(PULL.reachMax, PULL.reach + PULL.reachPerPx * size);
				tx = rubberBand(dx, limit, PULL.resistance);
				ty = rubberBand(dy, limit, PULL.resistance);
				if (dt > 0) {
					s.driftX += ((at$1.x - by.lastX) / dt - s.driftX) * Math.min(1, dt * PULL.driftIn);
					s.driftY += ((at$1.y - by.lastY) / dt - s.driftY) * Math.min(1, dt * PULL.driftIn);
				}
				by.lastX = at$1.x;
				by.lastY = at$1.y;
			} else {
				s.driftX = Math.abs(s.driftX) < 1 ? 0 : s.driftX * Math.exp(-dt * PULL.driftOut);
				s.driftY = Math.abs(s.driftY) < 1 ? 0 : s.driftY * Math.exp(-dt * PULL.driftOut);
			}
			const spring = by ? {
				omega: 2 * Math.PI / (PULL.follow + PULL.followPerPx * by.size),
				zeta: 1
			} : {
				omega: 2 * Math.PI / PULL.release,
				zeta: 1 - PULL.releaseBounce
			};
			const mx = stepSpring$1(s.x, tx, spring, dt);
			const my = stepSpring$1(s.y, ty, spring, dt);
			const most = small ? PULL.smallStretchMax : PULL.stretchMax;
			const along$1 = (pull, length, drift) => Math.min(most, PULL.stretch * Math.abs(pull.x) / length + PULL.stretchPerSpeed * Math.abs(pull.v) + PULL.stretchPerDrift * Math.abs(drift));
			const kx = along$1(s.x, w, s.driftX);
			const ky = along$1(s.y, h, s.driftY);
			sx = (1 + kx) / Math.sqrt(1 + ky);
			sy = (1 + ky) / Math.sqrt(1 + kx);
			moving = !!by || mx || my || s.driftX !== 0 || s.driftY !== 0;
		}
		const on = Math.abs(s.x.x) > .01 || Math.abs(s.y.x) > .01;
		const px = `${s.x.x.toFixed(3)}px`;
		const py = `${s.y.x.toFixed(3)}px`;
		const moved = !on ? "" : s.own ? `calc(${s.own[0]} + ${px}) calc(${s.own[1] ?? "0px"} + ${py})` : `${px} ${py}`;
		const grow = v.grow ?? 1;
		const even = Math.abs(sx - 1) < 1e-4 && Math.abs(sy - 1) < 1e-4;
		const scaled = even ? grow === 1 ? "" : grow.toFixed(4) : `${(grow * sx).toFixed(5)} ${(grow * sy).toFixed(5)}`;
		if (moved !== s.moved || scaled !== s.scaled) moving = true;
		if (moved !== s.moved) host.style.translate = s.moved = moved;
		if (scaled !== s.scaled) host.style.scale = s.scaled = scaled;
		const at = v.pulled ?? (v.pulled = {
			x: 0,
			y: 0,
			sx: 1,
			sy: 1
		});
		at.x = on ? s.x.x : 0;
		at.y = on ? s.y.x : 0;
		at.sx = even ? 1 : sx;
		at.sy = even ? 1 : sy;
		return moving;
	};
	/** The way the cursor light comes from for a lens (uLightDir, as an angle), and how much the rim leans to it (uLightMix). */
	const aimOf = (m) => {
		const dx = pointer.x - m.screenX;
		const dy = pointer.y - m.screenY;
		const d = Math.hypot(dx, dy);
		const mix$1 = m.cursorLight || m.face?.follow ? pointer.mix : 0;
		const aim = mix$1 > 0 && d > .5 ? Math.round(Math.atan2(dy, dx) * (360 / Math.PI)) * Math.PI / 360 : -Math.PI / 2;
		return {
			aim,
			mix: mix$1
		};
	};
	/** A glass's light of a press (LIGHT) as its shader takes it (uLight): centre and radius (canvas px, from the lens centre) and how white; null while it is out. */
	const shineOf = (lit, m) => {
		const shine = LIGHT.on && m.pointerLight !== false ? clamp(lit.glow.x) : 0;
		if (shine <= 0) return null;
		const pageL = .2126 * m.surface[0] + .7152 * m.surface[1] + .0722 * m.surface[2];
		const side = lit.onBlob && lit.blob ? Math.max(lit.blob.hx, lit.blob.hy) : Math.max(m.hx, m.hy);
		const span = clamp(LIGHT.size * 2 * side, LIGHT.sizeMin, Math.max(LIGHT.sizeMin, LIGHT.sizeMax));
		return [
			lit.x,
			lit.y,
			span,
			shine * clamp(lerp$1(LIGHT.strengthDark, LIGHT.strength, smooth(.25, .6, pageL)))
		];
	};
	const NEAR = 4;
	const NEAR_NAMES = Array.from({ length: NEAR }, (_, i) => [
		"uNear",
		"uNearShape",
		"uNearTint",
		"uNearLine",
		"uNearLook",
		"uNearShade",
		"uNearMirror",
		"uNearGlow",
		"uNearLight"
	].map((name) => `${name}[${i}]`));
	const NEAR_PAIR = Array.from({ length: NEAR }, (_, i) => `uNearPair[${i}]`);
	/** Per neighbour: its vec4s, then whether its canvas lies over this one's and how joined the two are. */
	const NEAR_VALUES = NEAR_NAMES[0].length * 4 + 2;
	/** How much a lens mirrors of its surroundings (see `mirror` in `draw`): only clear glass does. */
	const mirrorOf = (m) => m.refraction ? m.strength * Math.max(0, m.tune?.mirror ?? 1) * clamp((1 - (m.face?.kitLight ?? m.refraction.frost)) / .4) : 0;
	/** How far into the glass the mirrored band goes, how far the rim looks, and how soft the picture is (CSS px; see uMirror.z, uReach and uSoft). */
	const mirrorShapeOf = (m) => {
		const reached = m.reflection ? clamp(m.reflection.height * MIRROR.reach, MIRROR.reachMin, Math.max(MIRROR.reachMin, MIRROR.reachMax)) : 0;
		const deep = Math.max(.01, MIRROR.depth) * Math.max(1, Math.min(m.hx, m.hy, reached || Infinity));
		return {
			deep,
			reach: mirrorOf(m) > 0 && m.reflection ? reached : 0,
			soft: Math.max(0, MIRROR.soft) * reached
		};
	};
	const nears = new Map();
	/** The buttons that were on screen when they were last measured: one that comes or goes changes its neighbours. */
	let shownButtons = new Set();
	let meltsChanged = false;
	const measure = (v, m) => {
		const host = hostOf(v);
		if (!host || !m || m.width < 2 || m.height < 2) return null;
		const g = m.scale && m.scale > 0 ? m.scale : 1;
		const radius = Math.max(0, Math.min(m.radius, m.hx - .5, m.hy - .5));
		const band = m.refraction ? (m.band ?? 0) * m.unit : 0;
		return {
			v,
			m,
			host,
			dialog: host.closest("dialog, [role=\"dialog\"], [role=\"alertdialog\"]"),
			g,
			sx: m.screenX,
			sy: m.screenY,
			x: m.screenX + m.bodyX * g,
			y: m.screenY,
			hx: Math.max(m.hx, .5 * m.unit) * g,
			hy: Math.max(m.hy, .5 * m.unit) * g,
			r: radius * g,
			fr: Math.min(Math.max(radius, band), Math.max(0, Math.min(m.hx, m.hy) - .5)) * g,
			rest: DESIGN_HEIGHT * m.unit * g,
			du: m.unit * g
		};
	};
	/** A host's own z-index (0 when it has none): read for the glasses that melt only, two a pair. */
	const stackOf = (host) => Number.parseInt(getComputedStyle(host).zIndex) || 0;
	/**
	
	* What glass `a` takes for its neighbour `b` (see uNear… in FRAGMENT), in a's design units, at
	
	* bridge softness `k` (screen px), the two `join`ed this much (0 = apart, 1 = one body for the light).
	
	*/
	const nearValues = (a, b, k, join, out) => {
		const to = 1 / a.du;
		const m = b.m;
		const r = m.refraction;
		const width = m.border ? Math.max(0, m.borderWidth ?? 1) : 0;
		const line = m.border ?? m.color;
		out.push((b.x - a.sx) * to, (b.y - a.sy) * to, b.hx * to, b.hy * to);
		out.push(b.r * to, b.fr * to, Math.max(k * to, .001), Math.max(m.bevel, 2) * b.du * to);
		out.push(m.color[0], m.color[1], m.color[2], r ? clamp(r.frost) : 0);
		out.push(line[0], line[1], line[2], width > 0 ? clamp(m.borderAlpha ?? 1) : 0);
		out.push((r?.refract ?? 0) * b.du * to, r ? 1 : 0, width * b.g * to, aimOf(m).aim);
		out.push(m.shadow * m.strength, m.shadowSoftness * b.du * to, m.shadowOffset * b.du * to, b.du * to);
		const shapeB = mirrorShapeOf(m);
		const mine = mirrorOf(a.m);
		out.push(shapeB.deep * b.g * to, shapeB.reach * b.g * to, shapeB.soft * b.g * to, mine > 0 ? mirrorOf(m) / mine : 0);
		const glow = m.glow ?? flashOf(b.v);
		if (glow) out.push((b.sx + glow.x * b.g - a.sx) * to, (b.sy + glow.y * b.g - a.sy) * to, glow.r * b.g * to, Math.max(0, glow.amount));
		else out.push(0, 0, 1, 0);
		const lit = lights.get(b.v);
		const light = lit ? shineOf(lit, m) : null;
		if (light) out.push((b.sx + light[0] * b.g - a.sx) * to, (b.sy + light[1] * b.g - a.sy) * to, light[2] * b.g * to, light[3]);
		else out.push(0, 0, 1, 0);
		const [under$1, over] = [stackOf(a.host), stackOf(b.host)];
		out.push((under$1 !== over ? over > under$1 : a.host.compareDocumentPosition(b.host) & Node.DOCUMENT_POSITION_FOLLOWING) ? 1 : 0, join);
	};
	/**
	
	* Measures every button on screen and works out each one's neighbours. `lensOf` holds the lenses
	
	* already read this frame; any other is read now. Returns the views whose neighbours (as their
	
	* shaders take them) changed, and those whose `near` changed, which must paint what lies behind again.
	
	*/
	const cohere = (lensOf) => {
		const pool = [];
		const showing = new Set();
		for (const v of views) {
			if (v.button !== true || !v.visible) continue;
			showing.add(v);
			let m = lensOf.get(v);
			if (m === void 0) lensOf.set(v, m = v.lens(false));
			const at = measure(v, m);
			if (at) pool.push(at);
		}
		shownButtons = showing;
		const changed = new Set();
		const regrouped = new Set();
		const melted = new Set();
		for (const a of pool) {
			const found = [];
			for (const b of pool) {
				if (b === a || a.dialog !== b.dialog || a.host.contains(b.host) || b.host.contains(a.host)) continue;
				const soft = cohesionSoftness(Math.min(a.rest, b.rest));
				if (soft <= 0) continue;
				const gap = Math.max(Math.abs(b.x - a.x) - a.hx - b.hx, Math.abs(b.y - a.y) - a.hy - b.hy);
				const k = soft * (1 - smooth(.5, 1, gap / soft));
				if (k > .05) found.push({
					b,
					gap,
					k,
					join: (1 - smooth(soft / 4, soft / 2, gap)) * clamp(COHESION.light)
				});
			}
			found.sort((p, q) => p.gap - q.gap);
			const values = [];
			const hosts = [];
			for (const { b, k, join } of found.slice(0, NEAR)) {
				nearValues(a, b, k, join, values);
				hosts.push(b.host);
			}
			const was = nears.get(a.v);
			if ((was?.length ?? 0) !== values.length || values.some((x, i) => x !== was[i])) changed.add(a.v);
			if (values.length) {
				nears.set(a.v, values);
				melted.add(a.v);
			} else nears.delete(a.v);
			const before = a.v.near ?? [];
			if (before.length !== hosts.length || hosts.some((h) => !before.includes(h))) {
				a.v.near = hosts.length ? hosts : void 0;
				regrouped.add(a.v);
			}
		}
		for (const v of [...nears.keys()]) {
			if (melted.has(v)) continue;
			nears.delete(v);
			changed.add(v);
		}
		return {
			changed,
			regrouped
		};
	};
	/**
	
	* Where glass with `refraction.part` reads its picture of the page, in device px of its canvas:
	
	* null where that is not bounded (see `part`), or is most of the canvas anyway.
	
	* The shader reads the page (`bent` in FRAGMENT) only where the glass covers the pixel, within
	
	* under 1.5 CSS px of its edge, at `uCenter + local / (uMag·h + 1)`, pushed `refract·(1 + 0.35
	
	* uDisp)` design units at most, and down the mip levels to max(blurCenter, blurEdge) +
	
	* uBlurShift: a reading of level k and its neighbours come from within 2^(k+2) px of level 0,
	
	* on canvases of odd sizes too. The part is rounded out to PART.grain px, so that the canvas it
	
	* is copied into (which only grows) reaches its size in a few steps.
	
	*/
	const PART = {
		grain: 32,
		most: .85
	};
	const partOf = (v, m, dpr, devW, devH, skip) => {
		const r = m.refraction;
		if (!r?.part || skip || m.face || (r.blur ?? 0) > 0 || (r.radial ?? 0) > 0 || r.bezel && r.bezel.depth > 0 || r.magnify <= -1) return null;
		if (m.blob || m.droplet && m.droplet.r > 0 || m.droplets?.length) return null;
		if (v.button === true && COHESION.on && nears.get(v)?.length) return null;
		const unit = m.unit;
		const s = r.magnify >= 0 ? 1 : 1 / (1 + r.magnify);
		const hx = Math.max(m.hx, unit / 2) + 2;
		const hy = Math.max(m.hy, unit / 2) + 2;
		const push = Math.abs(r.refract) * (1 + .35 * Math.abs(r.dispersion)) * unit;
		const lod = Math.max(r.blurCenter, r.blurEdge) + Math.log2(Math.max(unit * dpr / 2.27, .001));
		const reach = 2 ** (Math.ceil(Math.max(lod, 0)) + 2) + 4;
		const span = (lo, hi, size) => {
			const from = Math.max(0, Math.floor(clamp(lo * dpr, 0, size) - reach));
			const to = Math.min(size, Math.ceil(clamp(hi * dpr, 0, size) + reach));
			const length = Math.min(size, Math.ceil((to - from) / PART.grain) * PART.grain);
			return [Math.max(0, Math.min(from, size - length)), length];
		};
		const [x, w] = span(m.cx + Math.min(0, s * (m.bodyX - hx)) - push, m.cx + Math.max(0, s * (m.bodyX + hx)) + push, devW);
		const [y, h] = span(m.cy - s * hy - push, m.cy + s * hy + push, devH);
		return w * h < PART.most * devW * devH ? {
			x,
			y,
			w,
			h
		} : null;
	};
	/** The texture holds all of what the glass reads (a part of the picture, or all of it). */
	const holds = (held, part) => !held || !!part && held.x <= part.x && held.y <= part.y && held.x + held.w >= part.x + part.w && held.y + held.h >= part.y + part.h;
	/**
	
	* Where a frame of the glass is anything but empty, in device px of its canvas (the top row
	
	* first): the body and the shadow it casts. Null: all of the canvas, or most of it anyway.
	
	* Past the body's edge (under two device px of it, where the edge is smoothed) the shader writes
	
	* the shadow alone, and the shadow is nothing where the body is further off than it reaches: its
	
	* near part ends `shadowSoftness` design units from the body moved down by `shadowOffset`, its
	
	* far part 1.5 × that from the body moved down by 1.6 × that (`near` and `far` in FRAGMENT; a
	
	* rounded box is never nearer than the box around it). So only that much of the canvas is asked
	
	* of the GPU and copied out: on a canvas much larger than its glass (a thumb that travels along
	
	* a track) the rest was worked out pixel by pixel to come out empty.
	
	* Not bounded this way: a halo (light past the edge), a blob or droplets (more than the body),
	
	* glass melted into another.
	
	*/
	const SHOWN = {
		pad: 3,
		most: .85
	};
	const shownOf = (m, dpr, devW, devH, melted, halo) => {
		if (melted || halo || m.blob || m.droplet && m.droplet.r > 0 || m.droplets?.length) return null;
		const unit = m.unit;
		const hx = Math.max(m.hx / unit, .5);
		const hy = Math.max(m.hy / unit, .5);
		let side = hx;
		let up = hy;
		let down = hy;
		if (m.face) {
			const reach = (2.6 * m.face.shadow.sigma + m.face.shadow.y + 3) / unit;
			side = hx + reach;
			up = hy + reach;
			down = hy + reach;
		}
		if ((!m.face || (m.face.share ?? 1) < 1) && m.shadow * m.strength > 0) {
			const soft = m.shadowSoftness;
			const off = m.shadowOffset;
			if (!(soft > 0) || !Number.isFinite(off)) return null;
			side = Math.max(side, hx + 1.5 * soft);
			up = Math.max(up, hy + Math.max(0, soft - off, 1.5 * soft - 1.6 * off));
			down = Math.max(down, hy + Math.max(0, soft + off, 1.5 * soft + 1.6 * off));
		}
		const k = unit * dpr;
		const cx = (m.cx + m.bodyX) / unit;
		const cy = m.cy / unit;
		const x0 = Math.max(0, Math.floor((cx - side) * k) - SHOWN.pad);
		const x1 = Math.min(devW, Math.ceil((cx + side) * k) + SHOWN.pad);
		const y0 = Math.max(0, Math.floor((cy - up) * k) - SHOWN.pad);
		const y1 = Math.min(devH, Math.ceil((cy + down) * k) + SHOWN.pad);
		if (!(x1 > x0 && y1 > y0)) return null;
		return (x1 - x0) * (y1 - y0) < SHOWN.most * devW * devH ? {
			x: x0,
			y: y0,
			w: x1 - x0,
			h: y1 - y0
		} : null;
	};
	/**
	
	* `kept`: nothing asked for this frame but a picture of the surroundings on its way to the next: the page's picture is kept, whatever its age.
	
	* `lightOnly`: only the light moved; the page's picture is kept too while the pointer is not near (POINTER_NEAR).
	
	*/
	const draw = (v, refresh, repaint, read, kept = false, lightOnly = false) => {
		const m = read !== void 0 ? read : v.lens(refresh);
		let on = shown.get(v);
		if (!on) shown.set(v, on = {
			sent: [],
			box: ""
		});
		if (!m || m.width < 2 || m.height < 2) {
			v.ctx.clearRect(0, 0, v.canvas.width, v.canvas.height);
			on.sent.length = 0;
			return;
		}
		const box = `${m.left}|${m.top}|${m.width}|${m.height}`;
		if (box !== on.box) {
			on.box = box;
			const st = v.canvas.style;
			st.left = `${m.left}px`;
			st.top = `${m.top}px`;
			st.width = `${m.width}px`;
			st.height = `${m.height}px`;
		}
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const devW = Math.max(2, Math.round(m.width * dpr));
		const devH = Math.max(2, Math.round(m.height * dpr));
		if (v.canvas.width !== devW || v.canvas.height !== devH) {
			v.canvas.width = devW;
			v.canvas.height = devH;
			on.sent.length = 0;
		}
		const unit = m.unit;
		const r = m.refraction;
		/** The layers are the ones this view was last drawn with. */
		let fresh = true;
		let p;
		/** The layers painted on this frame, to upload. */
		let layers;
		const fronted = !!r && r.paint.length > 1;
		const skip = backSkipOf(m, dpr);
		/** What of the page's picture the glass reads (`refraction.part`): null = all of it. */
		const part = r?.part ? partOf(v, m, dpr, devW, devH, skip) : null;
		if (r) {
			p = painted.get(v);
			if (!p) painted.set(v, p = {
				back: {
					tex: null,
					w: 0,
					h: 0
				},
				front: {
					tex: null,
					w: 0,
					h: 0
				},
				w: 0,
				h: 0,
				skip: 0,
				at: 0,
				held: null,
				near: -Infinity
			});
			const now = performance.now();
			const sized$1 = p.w === devW && p.h === devH && p.skip === skip;
			const held = holds(p.held, part);
			if (pointer.active && Math.abs(pointer.x - m.screenX) <= m.width / 2 + POINTER_NEAR.reach && Math.abs(pointer.y - m.screenY) <= m.height / 2 + POINTER_NEAR.reach) p.near = now;
			const away = lightOnly && now - p.near > POINTER_NEAR.after;
			fresh = !repaint && sized$1 && held && (kept || away || now - p.at < REPAINT_EVERY);
			if (!fresh) {
				const bw = skip ? Math.max(2, Math.ceil(devW / 2 ** skip)) : devW;
				const bh = skip ? Math.max(2, Math.ceil(devH / 2 ** skip)) : devH;
				const l = layersFor(bw, bh, fronted ? devW : 0, fronted ? devH : 0);
				l.back.ctx.setTransform(1, 0, 0, 1, 0, 0);
				l.back.ctx.clearRect(0, 0, bw, bh);
				if (skip) l.back.ctx.setTransform(bw / m.width, 0, 0, bh / m.height, 0, 0);
				else l.back.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				if (fronted && l.front) {
					l.front.ctx.setTransform(1, 0, 0, 1, 0, 0);
					l.front.ctx.clearRect(0, 0, devW, devH);
					l.front.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				}
				fresh = r.paint(l.back.ctx, (l.front ?? front).ctx) === false && sized$1 && held;
				if (!fresh) {
					layers = l;
					p.w = devW;
					p.h = devH;
					p.skip = skip;
					p.at = now;
				}
			}
		}
		sent.length = names.length = sizes.length = 0;
		const clear = r ? clamp((1 - (m.face?.kitLight ?? r.frost)) / .4) : 0;
		const mirror = m.strength * Math.max(0, m.tune?.mirror ?? 1) * clear;
		/** The face's own light reads the surroundings, further out than the kit's. */
		const faceLit = !!m.face && m.face.kitLight === void 0;
		const f = faceLit || mirror > .001 ? m.reflection : void 0;
		if (refresh && m.reflection && !f) {
			const idle = mirrored.get(v);
			if (idle) idle.due = true;
		}
		/** A picture of the surroundings taken on this frame, to upload. */
		let picture;
		/** That picture shows something new: the rim goes over to it from this frame on (MIRROR.fade). */
		let begun = false;
		/** The surroundings this view has, and how much of the new picture is in them on this frame (-1 = all of it, as ever). */
		let seen;
		let share = -1;
		if (f) {
			let a = mirrored.get(v);
			if (!a) {
				if (MIRROR.fade > 0) mixerOf();
				mirrored.set(v, a = {
					pic: {
						tex: null,
						w: 0,
						h: 0
					},
					was: {
						tex: null,
						w: 0,
						h: 0
					},
					next: {
						tex: null,
						w: 0,
						h: 0
					},
					since: 0,
					over: 0,
					even: false,
					dx: 0,
					dy: 0,
					glance: null,
					w: 0,
					h: 0,
					at: 0,
					left: 0,
					top: 0,
					reach: 0,
					due: true,
					timer: 0,
					busy: false
				});
			}
			seen = a;
			const taken = a;
			const reach = clamp(f.height * MIRROR.reach, faceLit ? FACE_REACH : MIRROR.reachMin, Math.max(MIRROR.reachMin, MIRROR.reachMax, faceLit ? FACE_REACH : 0));
			const aw = Math.max(2, Math.ceil((m.width + 2 * reach) * AROUND_SCALE));
			const ah = Math.max(2, Math.ceil((m.height + 2 * reach) * AROUND_SCALE));
			const now = performance.now();
			if (refresh || f.live && repaint || a.w !== aw || a.h !== ah || a.reach !== reach) a.due = true;
			if (a.due && a.w && v.around === "moving" && !f.live) {} else if (a.due && a.w && busy && !f.live && now - a.at < AROUND_WAIT) a.busy = true;
			else if (a.due && a.w && now - a.at < AROUND_EVERY) {
				if (!a.timer) a.timer = window.setTimeout(() => {
					taken.timer = 0;
					if (mirrored.get(v) !== taken) return;
					v.repaint = true;
					wake();
				}, AROUND_EVERY - (now - a.at));
			} else if (a.due) {
				a.due = false;
				if (around.canvas.width !== aw || around.canvas.height !== ah) {
					around.canvas.width = aw;
					around.canvas.height = ah;
				}
				const c = around.ctx;
				c.setTransform(1, 0, 0, 1, 0, 0);
				c.clearRect(0, 0, aw, ah);
				c.setTransform(AROUND_SCALE, 0, 0, AROUND_SCALE, reach * AROUND_SCALE, reach * AROUND_SCALE);
				f.paint(c, reach);
				picture = a;
				if (a.since && now - a.since >= a.over) settle(a);
				const over = Math.max(0, f.live ? Math.min(MIRROR.fade, AROUND_EVERY) : MIRROR.fade);
				const same = a.pic.tex !== null && a.w === aw && a.h === ah && a.reach === reach;
				const glanced = over > 0 ? glanceOf(around.canvas) : null;
				if (same && glanced && a.glance && unlike(glanced, a.glance) && mixerOf()) {
					begun = true;
					a.since = now;
					a.over = over;
					a.even = !!f.live;
					a.dx = (m.left - a.left) * AROUND_SCALE / aw;
					a.dy = -(m.top - a.top) * AROUND_SCALE / ah;
				} else if (!same) a.since = 0;
				a.glance = glanced;
				a.w = aw;
				a.h = ah;
				a.at = now;
				a.left = m.left;
				a.top = m.top;
				a.reach = reach;
				pictured.push(a);
				fresh = false;
			}
			if (a.since) {
				fresh = false;
				const t = (now - a.since) / a.over;
				share = t >= 1 ? 1 : a.even ? t : .5 - .5 * Math.cos(Math.PI * t);
				if (t < 1) turning.add(v);
			}
			set("uAroundBox", (a.left - m.left - a.reach) / unit, (a.top - m.top - a.reach) / unit, a.w / AROUND_SCALE / unit, a.h / AROUND_SCALE / unit);
			set("uAroundScale", AROUND_SCALE * unit);
			set("uReach", reach / unit);
		} else {
			set("uAroundBox", 0, 0, 1, 1);
			set("uAroundScale", 1);
			set("uReach", 0);
		}
		set("uTextured", r ? 1 : 0);
		set("uRefract", r?.refract ?? 0);
		set("uMag", r?.magnify ?? 0);
		set("uDisp", r?.dispersion ?? 0);
		set("uBlurCenter", r?.blurCenter ?? 0);
		set("uBlurEdge", r?.blurEdge ?? 0);
		set("uBlurShift", Math.log2(Math.max(unit * dpr / 2.27, .001)));
		set("uFrost", r?.frost ?? 0);
		set("uBackSkip", skip);
		set("uFrostBlur", Math.max(0, r?.blur ?? 0) / unit);
		set("uFrostMix", clamp(r?.blurMix ?? 1));
		const radial = Math.max(0, r?.radial ?? 0);
		set("uRadial", radial * window.innerWidth / unit, radial * window.innerHeight / unit);
		const bezel = r?.bezel && r.bezel.depth > 0 ? r.bezel : void 0;
		set("uBezel", bezel ? bezel.depth / unit : 0, bezel ? bezel.bend / unit : 0, bezel ? clamp(bezel.zoom ?? 1, .25, 8) : 1, bezel ? Math.max(0, bezel.split ?? 0) : 0);
		set("uBezelShine", bezel ? clamp(bezel.shine ?? 0) : 0);
		const face = m.face;
		if (face || r?.tab || m.frame) {
			const frame$2 = m.frame;
			set("uFrame", frame$2?.shine ?? 0, frame$2?.sheen ?? 0, frame$2?.hairline ?? 0, frame$2?.hairlineCap ?? 0);
			set("uFrameOn", clamp(frame$2?.body ?? 0), frame$2 ? 1 : 0);
			set("uTab", r?.tab?.lift ?? 0, r?.tab?.size ?? 0, r?.tab?.zoom ?? 1, r?.tab?.dark ? 1 : 0);
			set("uFace", face?.lift ?? 0, face?.gain ?? 0, face?.curve ?? 0, face?.saturation ?? 0);
			set("uFaceBend", face?.bezel ?? 0, face?.pull ?? 0, clamp(face?.dim ?? 0), face?.gamma ?? 1);
			set("uFaceLight", face?.shine ?? 0, face?.sheen ?? 0, face?.hairline ?? 0, face?.hairlineCap ?? 0);
			set("uFaceMore", clamp(face?.share ?? 1), Math.max(0, face?.frost ?? r?.blur ?? 0) / unit, Math.max(1, face?.spread ?? 3) / unit);
			const dye = face?.tint;
			set("uFaceTint", dye?.color[0] ?? 0, dye?.color[1] ?? 0, dye?.color[2] ?? 0, clamp(dye?.alpha ?? 0));
			set("uFaceMade", face?.split ?? 0, face?.squircle ? 1 : clamp(frame$2?.body ?? 0));
			set("uFaceAim", face?.kitLight !== void 0 ? -1 : (face?.follow ?? 0) * aimOf(m).mix);
			set("uFaceCast", face?.shadow.y ?? 0, face?.shadow.sigma ?? 1, face?.shadow.alpha ?? 0, r?.tab?.px ?? 1);
		}
		set("uCssPx", 1 / unit);
		set("uSize", devW, devH);
		set("uRoom", Math.max(0, m.room?.x ?? 0) * dpr, Math.max(0, m.room?.top ?? 0) * dpr);
		set("uUnit", unit * dpr);
		set("uDevicePx", 1 / (unit * dpr));
		set("uCenter", m.cx / unit, m.cy / unit);
		set("uHalf", Math.max(m.hx / unit, .5), Math.max(m.hy / unit, .5));
		const radius = Math.max(0, Math.min(m.radius, m.hx - .5, m.hy - .5) / unit);
		set("uRadius", radius);
		const band = r ? bezel ? bezel.depth / unit : m.band ?? 0 : 0;
		set("uBand", band);
		const field = (corner) => Math.min(Math.max(corner, band), Math.max(0, (Math.min(m.hx, m.hy) - .5) / unit));
		set("uFieldRadius", field(radius));
		const [tl, tr, br, bl] = m.corners ? m.corners.map((corner) => Math.max(0, Math.min(corner, m.hx - .5, m.hy - .5) / unit)) : [
			radius,
			radius,
			radius,
			radius
		];
		set("uCorners", tl, tr, br, bl);
		set("uFieldCorners", field(tl), field(tr), field(br), field(bl));
		set("uBodyX", m.bodyX / unit);
		set("uDrop", (m.droplet?.x ?? 0) / unit, (m.droplet?.r ?? 0) / unit, (m.droplet?.k ?? 0) / unit);
		const drops = m.droplets;
		const dropCount = drops ? Math.min(DROP_NAMES.length, drops.length) : 0;
		set("uDropCount", dropCount);
		for (let i = 0; i < dropCount; i++) set(DROP_NAMES[i], drops[i].x / unit, drops[i].y / unit, drops[i].r / unit, drops[i].k / unit);
		const blob = m.blob;
		set("uBlob", (blob?.x ?? 0) / unit, (blob?.y ?? 0) / unit, (blob?.hx ?? 0) / unit, (blob?.hy ?? 0) / unit);
		set("uBlobShape", (blob?.r ?? 0) / unit, (blob?.k ?? 0) / unit);
		set("uBlobNeck", (blob?.neck?.x ?? 0) / unit, (blob?.neck?.w ?? 0) / unit);
		set("uBlobFade", blob?.fade?.amount ?? 0, blob?.fade?.reach ?? .5);
		const mat = blob?.material;
		set("uBlobMat", clamp(mat?.frost ?? 0), Math.max(0, mat?.blur ?? 0) / unit, Math.max(.05, mat?.bendCurve ?? 1.6), .35 * Math.max(.05, mat?.bendDepth ?? 1));
		set("uBlobLine", Math.max(0, mat?.borderWidth ?? 0) / unit, clamp(mat?.borderAlpha ?? 0), mat ? 1 : 0, clamp(mat?.borderShade ?? 1));
		const look = mat?.color ?? m.color;
		set("uBlobLook", look[0], look[1], look[2], Math.max(0, mat?.saturation ?? m.tune?.saturation ?? 1));
		set("uBevel", Math.max(m.bevel, 2));
		const k = m.tune ?? {};
		set("uRim", .55 * m.strength * (k.rim ?? 1));
		set("uCaustic", .08 * m.strength * (k.caustic ?? 1));
		set("uInner", .1 * m.strength * (k.inner ?? 1));
		set("uTopRefl", .3 * m.strength * (k.reflection ?? 1));
		set("uTopBase", .02 * m.strength * (k.reflection ?? 1));
		set("uRimWidth", Math.max(.05, k.rimWidth ?? 1));
		set("uFresnel", .02 * (k.fresnel ?? 1));
		const reached = m.reflection ? clamp(m.reflection.height * MIRROR.reach, MIRROR.reachMin, Math.max(MIRROR.reachMin, MIRROR.reachMax)) : 0;
		const deep = Math.max(.01, MIRROR.depth) * Math.max(1, Math.min(m.hx, m.hy, reached || Infinity)) / unit;
		set("uMirror", clamp(MIRROR.line) * mirror, MIRROR.band * mirror, deep, clamp(MIRROR.dim));
		set("uSoft", Math.max(0, MIRROR.soft) * reached / unit);
		const shares = Math.max(MIRROR.near + MIRROR.mid + MIRROR.far, .001);
		set("uSeen", MIRROR.near / shares, MIRROR.mid / shares, MIRROR.far / shares, Math.max(0, MIRROR.gain));
		set("uBounce", Math.max(0, MIRROR.bounce), clamp(MIRROR.tint) * clear);
		set("uFall", Math.max(.05, MIRROR.fall));
		set("uUnder", Math.max(0, MIRROR.under), Math.max(MIRROR.under + .001, MIRROR.underFull));
		set("uBendCurve", Math.max(.05, k.bendCurve ?? 1.6));
		set("uEdgeBand", .35 * Math.max(.05, k.bendDepth ?? 1));
		set("uSaturation", Math.max(0, k.saturation ?? 1));
		set("uFrostEdge", Math.max(.05, k.frostEdge ?? 1));
		set("uShadow", m.shadow * m.strength);
		set("uShadowSoft", m.shadowSoftness);
		set("uShadowOffset", m.shadowOffset);
		set("uShadowFlush", m.shadowFlush ? 1 : 0);
		set("uSurface", ...m.surface);
		set("uColor", ...m.color);
		set("uEdgeClear", m.edgeClear);
		set("uBorder", ...m.border ?? m.color);
		const outlined = m.outline && m.outline.alpha > 0 ? Math.max(0, m.outline.width) : 0;
		set("uBorderWidth", m.border ? (Math.max(0, m.borderWidth ?? 1) + outlined) / unit : 0);
		set("uOutline", ...m.outline?.color ?? m.color, outlined ? clamp(m.outline.alpha) : 0);
		set("uOutlineWidth", outlined / unit);
		set("uBorderAlpha", clamp(m.borderAlpha ?? 1));
		const { aim, mix: lightMix } = aimOf(m);
		set("uLightDir", Math.cos(aim), Math.sin(aim));
		set("uLightMix", lightMix);
		const glow = m.glow ?? flashOf(v);
		set("uGlow", (glow?.x ?? 0) / unit, (glow?.y ?? 0) / unit, (glow?.r ?? 0) / unit, Math.max(0, glow?.amount ?? 0));
		set("uGlowHalo", glow?.halo ? glow.halo.around === "blob" && blob ? 2 : 1 : 0, clamp(glow?.halo?.amount ?? 0));
		set("uGlowBlob", clamp(glow?.blob ?? 1));
		let lit = lights.get(v);
		const shared = m.lightOf && m.lightOf !== v ? lights.get(m.lightOf) : void 0;
		if (shared) lit = {
			...shared,
			x: shared.x + shared.sx - shared.bodyX - m.screenX,
			y: shared.y + shared.sy - m.screenY
		};
		else if (LIGHT.on && m.pointerLight !== false) {
			if (!lit) {
				const host = hostOf(v);
				lit = {
					glow: {
						x: 0,
						v: 0
					},
					x: 0,
					y: 0,
					press: false,
					key: false,
					free: !!host && getComputedStyle(host).pointerEvents === "none",
					sx: 0,
					sy: 0,
					hx: 0,
					hy: 0,
					bodyX: 0,
					blob: null,
					onBlob: false
				};
				lights.set(v, lit);
			}
			lit.sx = m.screenX + m.bodyX;
			lit.sy = m.screenY;
			lit.hx = m.hx;
			lit.hy = m.hy;
			lit.bodyX = m.bodyX;
			lit.blob = blob ? {
				x: blob.x,
				y: blob.y,
				hx: blob.hx,
				hy: blob.hy
			} : null;
			const press = lit.press || beam.id !== -1 && under(v, lit) && innermost(v);
			if (press !== lit.press) {
				relit = true;
				if (press) {
					lit.x = beam.x - m.screenX;
					lit.y = beam.y - m.screenY;
					lit.onBlob = onBlob(lit) && (Math.abs(beam.x - lit.sx) > lit.hx || Math.abs(beam.y - lit.sy) > lit.hy);
				}
			}
			lit.press = press;
		}
		const light = lit ? shineOf(lit, m) : null;
		if (light) set("uLight", light[0] / unit, light[1] / unit, light[2] / unit, light[3]);
		else set("uLight", 0, 0, 1, 0);
		const near = v.button === true && COHESION.on ? nears.get(v) : void 0;
		const count = near ? Math.min(NEAR, near.length / NEAR_VALUES) : 0;
		set("uNearCount", count);
		if (count) set("uNearFade", Math.max(.01, COHESION.lightFade));
		for (let i = 0; i < count; i++) {
			const names$1 = NEAR_NAMES[i];
			for (let j = 0; j < names$1.length; j++) {
				const at = i * NEAR_VALUES + j * 4;
				set(names$1[j], near[at], near[at + 1], near[at + 2], near[at + 3]);
			}
			set(NEAR_PAIR[i], near[i * NEAR_VALUES + NEAR_VALUES - 2], near[i * NEAR_VALUES + NEAR_VALUES - 1]);
		}
		if (fresh && on.sent.length === sent.length && sent.every((value, i) => value === on.sent[i])) return;
		on.sent = sent.slice();
		if (glCanvas.width < devW || glCanvas.height < devH) {
			glCanvas.width = Math.max(glCanvas.width, devW);
			glCanvas.height = Math.max(glCanvas.height, devH);
		}
		gl.viewport(0, 0, devW, devH);
		gl.activeTexture(gl.TEXTURE0);
		if (p && layers) p.held = upload(p.back, layers.back.canvas, true, part);
		else gl.bindTexture(gl.TEXTURE_2D, p?.back.tex ?? blank.back);
		gl.activeTexture(gl.TEXTURE1);
		if (p && layers?.front && fronted) upload(p.front, layers.front.canvas, false);
		else gl.bindTexture(gl.TEXTURE_2D, fronted && p?.front.tex || blank.front);
		if (picture && begun) {
			[picture.pic, picture.was] = [picture.was, picture.pic];
			gl.activeTexture(gl.TEXTURE5);
			upload(picture.next, around.canvas, true);
		} else if (picture) {
			gl.activeTexture(picture.since ? gl.TEXTURE5 : gl.TEXTURE2);
			upload(picture.since ? picture.next : picture.pic, around.canvas, true);
		}
		if (seen?.since) if (share >= 1) settle(seen);
		else mix(seen, share, devW, devH);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, seen?.pic.tex || blank.back);
		const wanted = face || r?.tab || m.frame ? facedOf() : plain;
		if (drawing !== wanted) {
			drawing = wanted;
			gl.useProgram(wanted.program);
		}
		send();
		const sigma = r && !blob?.material ? Math.max(0, r.blur ?? 0) * Math.min(1, Math.max(.05, k.frostEdge ?? 1)) * dpr : 0;
		const texel = sigma >= FROST_PASS.sigma && 4 * m.hx * m.hy * dpr * dpr >= FROST_PASS.area ? Math.min(FROST_PASS.most, Math.floor(sigma / FROST_PASS.texel)) : 0;
		const fw = texel >= 2 ? Math.ceil(devW / texel) + 1 : 0;
		const fh = texel >= 2 ? Math.ceil(devH / texel) + 1 : 0;
		if (texel >= 2 && frostRoom(fw, fh)) {
			const sx = 1 / (texel * frostPic.w);
			const sy = 1 / (texel * frostPic.h);
			gl.activeTexture(gl.TEXTURE3);
			gl.bindTexture(gl.TEXTURE_2D, blank.front);
			gl.bindFramebuffer(gl.FRAMEBUFFER, frostPic.fbo);
			gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
			gl.viewport(0, 0, fw, fh);
			gl.uniform4f(drawing.frostPassAt, 1, texel, sx, sy);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, devW, devH);
			gl.bindTexture(gl.TEXTURE_2D, frostPic.tex);
			gl.uniform4f(drawing.frostPassAt, 2, texel, sx, sy);
			drawing.frostPassHeld = 2;
		} else if (drawing.frostPassHeld) {
			gl.uniform4f(drawing.frostPassAt, 0, 1, 0, 0);
			drawing.frostPassHeld = 0;
		}
		const only = shownOf(m, dpr, devW, devH, count, !!glow?.halo);
		if (only) {
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(only.x, devH - only.y - only.h, only.w, only.h);
		}
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		v.ctx.clearRect(0, 0, devW, devH);
		if (only) {
			gl.disable(gl.SCISSOR_TEST);
			v.ctx.drawImage(glCanvas, only.x, glCanvas.height - devH + only.y, only.w, only.h, only.x, only.y, only.w, only.h);
		} else v.ctx.drawImage(glCanvas, 0, glCanvas.height - devH, devW, devH, 0, 0, devW, devH);
		v.drawn?.();
	};
	/** Motion handed over from outside (see `drive` on GlassEngine): stepped first on every frame, until it rests. */
	const drivers = new Set();
	const stepDrivers = (dt) => {
		let moving = false;
		for (const step of [...drivers]) if (step(dt)) moving = true;
		else drivers.delete(step);
		return moving;
	};
	let coasting = false;
	let coastedAt = 0;
	const coast = (now) => {
		const dt = coastedAt ? Math.min((now - coastedAt) / 1e3, 1 / 30) : 1 / 60;
		coastedAt = now;
		coasting = stepDrivers(dt);
		if (coasting) requestAnimationFrame(coast);
		else coastedAt = 0;
	};
	const startCoast = () => {
		if (coasting || !drivers.size) return;
		coasting = true;
		requestAnimationFrame(coast);
	};
	let raf = 0;
	let last = 0;
	const frame$1 = (now) => {
		raf = 0;
		if (dead) return;
		const dt = last ? Math.min((now - last) / 1e3, 1 / 30) : 1 / 60;
		last = now;
		const still = reduced.matches;
		const target = pointer.active && !still ? 1 : 0;
		const before = pointer.mix;
		pointer.mix += (target - pointer.mix) * Math.min(1, dt * 6);
		if (Math.abs(pointer.mix - target) < .002) pointer.mix = target;
		const relight = pointer.moved || pointer.mix !== before;
		pointer.moved = false;
		let running = pointer.mix !== target;
		busy = ranLast || running;
		if (stepDrivers(dt)) running = busy = true;
		const melting = COHESION.on;
		if (!melting && nears.size) {
			for (const v of nears.keys()) {
				v.near = void 0;
				v.dirty = true;
			}
			nears.clear();
		}
		const due = [];
		/** A picture of the surroundings was asked for on this frame (`around`), and other glass waits for the next frame to ask for its own. */
		let walked = false;
		let waiting$1 = false;
		let regroup = meltsChanged;
		meltsChanged = false;
		for (const v of views) {
			const stepped = v.step(dt, still);
			const pulled = stepPull(v, dt, still);
			const moving = stepped || pulled;
			const lit = stepLight(v, dt, still);
			const flashing = stepFlash(v, dt, still);
			const glowing = lit || flashing;
			if (moving || glowing) running = busy = true;
			const melts = melting && v.button === true;
			if (melts && v.visible !== shownButtons.has(v)) regroup = true;
			let fading = turning.delete(v);
			if (!v.visible) continue;
			const again = v.repaint === true;
			if (v.around === "changed") {
				const a = mirrored.get(v);
				if (a && walked) waiting$1 = true;
				else {
					v.around = void 0;
					if (a) walked = fading = a.due = true;
				}
			}
			if (moving || glowing || v.dirty || again || relight || fading) {
				const kept = !(moving || glowing || v.dirty || again || relight);
				const refresh = v.dirty;
				v.dirty = false;
				v.repaint = false;
				const lightOnly = !(moving || glowing || refresh || again);
				if (melts) due.push({
					v,
					refresh,
					repaint: moving || refresh || again,
					kept,
					lightOnly
				});
				else draw(v, refresh, moving || refresh || again, void 0, kept, lightOnly);
			}
		}
		if (melting && (due.length || regroup)) {
			const lensOf = new Map();
			for (const d of due) lensOf.set(d.v, d.v.lens(d.refresh));
			const { changed, regrouped } = cohere(lensOf);
			for (const d of due) draw(d.v, d.refresh, d.repaint || regrouped.has(d.v), lensOf.get(d.v), d.kept, d.lightOnly && !changed.has(d.v) && !regrouped.has(d.v));
			for (const v of changed) if (v.visible && !due.some((d) => d.v === v)) draw(v, false, regrouped.has(v), lensOf.get(v));
		}
		if (relit) running = true;
		relit = false;
		if (running) for (const a of pictured) a.busy = true;
		pictured.length = 0;
		ranLast = running;
		if (running) wake();
		else {
			if (!raf) last = 0;
			let again = false;
			for (const [v, a] of mirrored) {
				if (!a.busy) continue;
				a.busy = false;
				a.due = true;
				a.at = 0;
				v.repaint = true;
				again = true;
			}
			if (again) wake();
		}
		if (turning.size || waiting$1) wake();
	};
	const wake = () => {
		if (!raf && !dead) raf = requestAnimationFrame(frame$1);
	};
	const invalidateAll = () => {
		for (const v of views) v.dirty = true;
		wake();
	};
	const AROUND_REST = 120;
	const scrolling = {
		at: 0,
		timer: 0,
		boxes: new Set(),
		beside: new Set()
	};
	const rested = () => {
		const left = AROUND_REST - (performance.now() - scrolling.at);
		if (left > 1) {
			scrolling.timer = window.setTimeout(rested, left);
			return;
		}
		scrolling.timer = 0;
		scrolling.boxes.clear();
		let any = false;
		for (const v of scrolling.beside) {
			if (!views.has(v)) continue;
			v.around = "changed";
			any = true;
		}
		scrolling.beside.clear();
		if (any) wake();
	};
	window.addEventListener("scroll", (e) => {
		const box = e.target instanceof Element ? e.target : null;
		if (!box || !mirrored.size) return;
		if (!scrolling.boxes.has(box)) {
			scrolling.boxes.add(box);
			let b;
			for (const [v, a] of mirrored) {
				if (!v.visible || !a.w || scrolling.beside.has(v) || box.contains(v.canvas)) continue;
				b ??= box.getBoundingClientRect();
				const c = v.canvas.getBoundingClientRect();
				if (!(b.right > c.left - a.reach && b.left < c.right + a.reach && b.bottom > c.top - a.reach && b.top < c.bottom + a.reach)) continue;
				scrolling.beside.add(v);
				v.around = "moving";
			}
		}
		scrolling.at = e.timeStamp;
		if (!scrolling.timer) scrolling.timer = window.setTimeout(rested, AROUND_REST);
	}, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointermove", (e) => {
		if (e.pointerType !== "mouse") return;
		pointer.x = e.clientX;
		pointer.y = e.clientY;
		pointer.active = true;
		pointer.moved = true;
		wake();
	}, { passive: true });
	document.documentElement.addEventListener("pointerleave", () => {
		pointer.active = false;
		pointer.moved = true;
		wake();
	});
	window.addEventListener("pointerdown", (e) => {
		if (!PULL.on || e.button !== 0 || reduced.matches || !(e.target instanceof Node) || HANDED_ON.has(e)) return;
		let held = null;
		let heldHost = null;
		for (const v of views) {
			const host = hostOf(v);
			if (v.pull !== true || !host || !host.contains(e.target) || host.matches(":disabled, [data-disabled], [aria-disabled=\"true\"]")) continue;
			if (pulls.get(v)?.by) return;
			if (!heldHost || heldHost.contains(host)) {
				held = v;
				heldHost = host;
			}
		}
		if (!held || !heldHost) return;
		const p = pulledOf(held);
		if (!p.moved) {
			const own = getComputedStyle(heldHost).translate;
			p.own = !own || own === "none" ? null : own.split(" ");
		}
		const at = restOf(heldHost, p);
		p.by = {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY,
			nowX: e.clientX,
			nowY: e.clientY,
			cx: at.x,
			cy: at.y,
			lastX: at.x,
			lastY: at.y,
			size: Math.max(heldHost.offsetWidth, heldHost.offsetHeight)
		};
		p.driftX = p.driftY = 0;
		held.held = true;
		wake();
	}, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointermove", (e) => {
		for (const p of pulls.values()) {
			if (p.by?.id !== e.pointerId) continue;
			p.by.nowX = e.clientX;
			p.by.nowY = e.clientY;
			wake();
		}
	}, {
		passive: true,
		capture: true
	});
	const unhold = (e) => {
		for (const [v, p] of pulls) {
			if (p.by?.id !== e.pointerId) continue;
			letGo(v, p);
			wake();
		}
	};
	window.addEventListener("pointerup", unhold, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointercancel", unhold, {
		passive: true,
		capture: true
	});
	const lightMoved = () => {
		pointer.moved = true;
		wake();
	};
	window.addEventListener("pointermove", (e) => {
		if (!LIGHT.on || e.pointerId !== beam.id) return;
		beam.x = e.clientX;
		beam.y = e.clientY;
		beam.over = e.target;
		lightMoved();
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
		lightMoved();
	}, {
		passive: true,
		capture: true
	});
	const lift = (e) => {
		if (e.pointerId !== beam.id) return;
		beam.id = -1;
		for (const s of lights.values()) s.press = false;
		lightMoved();
	};
	window.addEventListener("pointerup", lift, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointercancel", lift, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointerdown", (e) => {
		if (e.button !== 0 || HANDED_ON.has(e) || !(e.target instanceof Node)) return;
		const choice = e.target instanceof Element ? e.target.closest(CHOICES) : null;
		const chosen = choice && !choice.matches("[data-disabled], [aria-disabled=\"true\"]") ? choice : null;
		let hit = null;
		let hitHost = null;
		for (const v of views) {
			const host = hostOf(v);
			if (!host || host.matches(":disabled, [data-disabled], [aria-disabled=\"true\"]")) continue;
			const button = v.button === true || !!v.flash;
			if (button ? !(v.pressArea ?? host).contains(e.target) : !chosen || v.choices === false || !v.visible || !host.contains(chosen)) continue;
			if (!hitHost || hitHost.contains(host)) {
				hit = v;
				hitHost = host;
			}
		}
		const f = hit && flash(hit, e.clientX, e.clientY, hit.button === true || hit.flash ? void 0 : chosen ?? void 0);
		if (f) f.by = e.pointerId;
	}, {
		passive: true,
		capture: true
	});
	const unflash = (e) => {
		for (const f of flashes.values()) {
			if (f.by !== e.pointerId) continue;
			f.by = -1;
			wake();
		}
	};
	window.addEventListener("pointerup", unflash, {
		passive: true,
		capture: true
	});
	window.addEventListener("pointercancel", unflash, {
		passive: true,
		capture: true
	});
	const flashKey = (e) => {
		if (e.key !== " " && e.key !== "Enter") return;
		const down = e.type === "keydown";
		if (down && e.repeat) return;
		if (!down) {
			for (const f of flashes.values()) f.key = false;
			return wake();
		}
		const focused = document.activeElement;
		if (!focused) return;
		const choice = focused.closest(CHOICES);
		const chosen = choice && !choice.matches("[data-disabled], [aria-disabled=\"true\"]") ? choice : null;
		let surface = null;
		let surfaceHost = null;
		for (const v of views) {
			const host = hostOf(v);
			if (!host || host.matches(":disabled, [data-disabled], [aria-disabled=\"true\"]")) continue;
			if (v.button === true) {
				if (!focused.contains(v.canvas)) continue;
				const f = flash(v);
				if (f) f.key = true;
			} else if (chosen && v.choices !== false && v.visible && host.contains(chosen) && (!surfaceHost || surfaceHost.contains(host))) {
				surface = v;
				surfaceHost = host;
			}
		}
		if (surface && chosen) {
			const r = chosen.getBoundingClientRect();
			const f = flash(surface, r.left + r.width / 2, r.top + r.height / 2, chosen);
			if (f) f.key = true;
		}
		wake();
	};
	window.addEventListener("keydown", flashKey, true);
	window.addEventListener("keyup", flashKey, true);
	window.addEventListener("focusout", () => {
		for (const f of flashes.values()) f.key = false;
		wake();
	}, true);
	const key = (e) => {
		if (e.key !== " " && e.key !== "Enter") return;
		const down = e.type === "keydown";
		if (down && (!LIGHT.on || e.repeat)) return;
		const focused = document.activeElement;
		for (const [v, s] of lights) {
			const held = down && !s.free && !!focused && focused.contains(v.canvas);
			if (held && !s.key && !s.press) {
				s.x = s.bodyX;
				s.y = 0;
			}
			s.key = held;
		}
		wake();
	};
	window.addEventListener("keydown", key, true);
	window.addEventListener("keyup", key, true);
	window.addEventListener("focusout", () => {
		for (const s of lights.values()) s.key = false;
		wake();
	}, true);
	new MutationObserver(invalidateAll).observe(document.documentElement, {
		attributes: true,
		attributeFilter: [
			"class",
			"data-theme",
			"style"
		]
	});
	new MutationObserver(invalidateAll).observe(document.body, {
		attributes: true,
		attributeFilter: ["data-theme"],
		subtree: true
	});
	window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", invalidateAll);
	window.addEventListener("resize", invalidateAll, { passive: true });
	glCanvas.addEventListener("webglcontextlost", () => {
		dead = true;
		for (const v of views) {
			v.lost();
			v.ctx.clearRect(0, 0, v.canvas.width, v.canvas.height);
		}
		for (const [v, p] of pulls) {
			const host = hostOf(v);
			v.held = false;
			if (host && p.moved) host.style.translate = "";
			if (host && p.scaled) host.style.scale = "";
		}
		pulls.clear();
		startCoast();
		engine = void 0;
	});
	return {
		prepare,
		add: (v) => {
			views.add(v);
			meltsChanged = true;
			wake();
		},
		remove: (v) => {
			views.delete(v);
			lights.delete(v);
			flashes.delete(v);
			if (v.button === true) {
				meltsChanged = true;
				wake();
			}
			nears.delete(v);
			shownButtons.delete(v);
			v.near = void 0;
			const pulled = pulls.get(v);
			if (pulled) {
				pulls.delete(v);
				v.held = false;
				const host = hostOf(v);
				if (host && pulled.moved) host.style.translate = "";
				if (host && pulled.scaled) host.style.scale = "";
			}
			const a = mirrored.get(v);
			if (a) {
				mirrored.delete(v);
				turning.delete(v);
				clearTimeout(a.timer);
				gl.deleteTexture(a.pic.tex);
				gl.deleteTexture(a.was.tex);
				gl.deleteTexture(a.next.tex);
			}
			const p = painted.get(v);
			if (!p) return;
			painted.delete(v);
			gl.deleteTexture(p.back.tex);
			gl.deleteTexture(p.front.tex);
		},
		wake,
		light: (v, how) => {
			if (v.button === true || how?.press) flash(v, void 0, void 0, void 0, how?.on, how?.press === true && v.button !== true, how?.brief);
			else flash(v, void 0, void 0, how?.on ?? hostOf(v) ?? void 0, void 0, false, how?.brief);
		},
		lit: (v) => (flashes.get(v)?.glow.x ?? 0) > .004 || (lights.get(v)?.glow.x ?? 0) > .004,
		drive: (step) => {
			drivers.add(step);
			if (dead) startCoast();
			else wake();
			return () => void drivers.delete(step);
		},
		resolveColor
	};
}
let engine;
/** The shared engine (created on first use, client only). `null` = no WebGL2: use the CSS look. */
function getGlassEngine() {
	if (typeof window === "undefined") return null;
	if (engine === void 0) engine = createEngine();
	return engine;
}

//#endregion
//#region src/client/liquid-glass/upstream/dom-snapshot.ts
const CORNERS = [
	"TopLeft",
	"TopRight",
	"BottomRight",
	"BottomLeft"
];
/**

* The corners of a box as the page rounds them. Four corners alike, in px, are one length, as

* they always were; a box rounded on one side only (a dome, a bowl) or by a share of its size has

* each corner's own two radii, which the canvas fits to the box as CSS does.

*/
function radiusOf(style, w, h) {
	const all = style.borderRadius;
	if (all && !all.includes("%") && !all.includes(" ") && !all.includes("/")) return Math.min(parseFloat(all) || 0, w / 2, h / 2);
	const first = style.borderTopLeftRadius;
	if (!first.includes("%") && !first.includes(" ") && first === style.borderTopRightRadius && first === style.borderBottomRightRadius && first === style.borderBottomLeftRadius) return Math.min(parseFloat(first) || 0, w / 2, h / 2);
	return CORNERS.map((corner) => {
		const [rx = "0", ry = rx] = style[`border${corner}Radius`].split(" ");
		return {
			x: Math.max(0, lengthOf(rx, w)),
			y: Math.max(0, lengthOf(ry, h))
		};
	});
}
const isRounded = (radius) => typeof radius === "number" ? radius > 0 : radius.some((corner) => corner.x > 0 && corner.y > 0);
/** The corners of a box `by` px inside this one. */
const insetRadius = (radius, by) => typeof radius === "number" ? Math.max(0, radius - by) : radius.map((corner) => ({
	x: Math.max(0, corner.x - by),
	y: Math.max(0, corner.y - by)
}));
const isVisibleColor = (color) => !!color && color !== "transparent" && !/rgba\(.*,\s*0\)$/.test(color) && !/\/\s*0\)$/.test(color);
/** Splits on a separator that is not inside parentheses: "a(1, 2), b" → ["a(1, 2)", "b"]. */
function splitTop(text, separator) {
	const parts = [];
	let depth = 0;
	let start$1 = 0;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (ch === "(") depth++;
		else if (ch === ")") depth--;
		else if (ch === separator && depth === 0) {
			parts.push(text.slice(start$1, i));
			start$1 = i + 1;
		}
	}
	parts.push(text.slice(start$1));
	return parts.map((part) => part.trim()).filter(Boolean);
}
/** "40%" or "12px" of a span. */
const lengthOf = (token, span) => token.endsWith("%") ? span * parseFloat(token) / 100 : parseFloat(token) || 0;
/** One axis of a CSS position ("25%", "12px", "right", "calc(100% - 8px)") inside `free` px of room. */
function along(token, free) {
	if (!token) return free / 2;
	const calc = /^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(token);
	if (calc) return free * Number(calc[1]) / 100 + (calc[2] === "-" ? -1 : 1) * Number(calc[3]);
	if (/^-?[\d.]/.test(token)) return lengthOf(token, free);
	return token === "left" || token === "top" ? 0 : token === "right" || token === "bottom" ? free : free / 2;
}
/** `background-position`, `object-position` and a gradient's `at …` as an offset into the free room. */
function placeOf(position$2, freeX, freeY) {
	let [a, b, c, d] = splitTop(position$2, " ");
	if (d) return [a === "right" ? freeX - along(b, freeX) : along(b, freeX), c === "bottom" ? freeY - along(d, freeY) : along(d, freeY)];
	if (a === "top" || a === "bottom" || b === "left" || b === "right") [a, b] = [b, a];
	return [along(a, freeX), along(b, freeY)];
}
const verdicts = new WeakMap();
/**

* Is this source safe to draw? One image without CORS (or an SVG, in some browsers)

* taints the whole canvas and WebGL can then no longer read it, so each source is

* tried once on a 1×1 canvas first. `key` is whatever makes it a different picture.

*/
function isClean(source, key = "") {
	const known = verdicts.get(source);
	if (known && known.key === key) return known.ok;
	let ok = false;
	try {
		const probe = document.createElement("canvas");
		probe.width = probe.height = 1;
		const ctx = probe.getContext("2d", { willReadFrequently: true });
		if (ctx) {
			ctx.drawImage(source, 0, 0, 1, 1);
			ctx.getImageData(0, 0, 1, 1);
			ok = true;
		}
	} catch {}
	verdicts.set(source, {
		key,
		ok
	});
	return ok;
}
const waiting = new WeakMap();
/** True once the image can be drawn. Until then `onStale` is called when it arrives. */
function isLoaded(image, onStale) {
	if (image.complete) return image.naturalWidth > 0;
	if (!onStale) return false;
	let callbacks = waiting.get(image);
	if (!callbacks) {
		const pending = callbacks = new Set();
		waiting.set(image, pending);
		image.addEventListener("load", () => {
			waiting.delete(image);
			pending.forEach((notify$2) => notify$2());
		}, { once: true });
	}
	callbacks.add(onStale);
	return false;
}
const isSameOrigin = (src) => {
	try {
		const url = new URL(src, location.href);
		return url.protocol === "data:" || url.protocol === "blob:" || url.origin === location.origin;
	} catch {
		return false;
	}
};
const copies = new Map();
/** Our own copy of an image by URL: a CSS background, or an <img> the page loaded without CORS. */
function imageCopy(src) {
	let image = copies.get(src);
	if (!image) {
		if (copies.size > 200) copies.clear();
		image = new Image();
		if (!isSameOrigin(src)) image.crossOrigin = "anonymous";
		image.decoding = "async";
		image.src = src;
		copies.set(src, image);
	}
	return image;
}
/** Draws an image or a video frame into its box the way `object-fit` and `object-position` place it. */
function drawFitted(ctx, source, sw, sh, box, radius, style) {
	const fit = style.objectFit;
	let w = box.w;
	let h = box.h;
	if (fit !== "fill") {
		const contain = Math.min(box.w / sw, box.h / sh);
		const k = fit === "cover" ? Math.max(box.w / sw, box.h / sh) : fit === "none" ? 1 : fit === "scale-down" ? Math.min(1, contain) : contain;
		w = sw * k;
		h = sh * k;
	}
	const [ox, oy] = placeOf(style.objectPosition, box.w - w, box.h - h);
	const clips = isRounded(radius) || w > box.w + .5 || h > box.h + .5;
	if (clips) {
		ctx.save();
		ctx.beginPath();
		ctx.roundRect(box.x, box.y, box.w, box.h, radius);
		ctx.clip();
	}
	ctx.drawImage(source, box.x + ox, box.y + oy, w, h);
	if (clips) ctx.restore();
}
const svgCache = new WeakMap();
/** Set when this browser treats an SVG image as unreadable: icons are then left out. */
let svgTaints = false;
/**

* Draws an inline SVG as an image. Colours that come from classes are inlined first.

* Built once per element and rebuilt when the colour, the cache key or the size

* changes, so an animated SVG keeps its first frame instead of rebuilding every call.

*/
function drawSvg(ctx, svg, color, box, onStale, cacheKey) {
	if (svgTaints) return;
	const key = `${color}|${cacheKey}|${Math.round(box.w)}x${Math.round(box.h)}`;
	let entry = svgCache.get(svg);
	if (!entry || entry.key !== key) {
		const clone = svg.cloneNode(true);
		const originals = [svg, ...svg.querySelectorAll("*")];
		const clones = [clone, ...clone.querySelectorAll("*")];
		originals.forEach((original, i) => {
			const style = getComputedStyle(original);
			const target = clones[i];
			target.removeAttribute("class");
			target.style.fill = style.fill;
			target.style.stroke = style.stroke;
			target.style.animation = "none";
		});
		clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
		clone.setAttribute("width", String(box.w));
		clone.setAttribute("height", String(box.h));
		clone.style.color = color;
		const image = new Image();
		image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
		entry = {
			key,
			image
		};
		svgCache.set(svg, entry);
	}
	if (!isLoaded(entry.image, onStale)) return;
	if (isClean(entry.image)) ctx.drawImage(entry.image, box.x, box.y, box.w, box.h);
	else svgTaints = true;
}
function parseStops(args, currentColor) {
	const stops = [];
	for (const arg of args) {
		const tokens = splitTop(arg, " ");
		const positions = [];
		while (tokens.length && /^-?[\d.]+(%|px)$/.test(tokens[tokens.length - 1])) positions.unshift(tokens.pop());
		if (!tokens.length) continue;
		const color = tokens.join(" ").replace(/currentcolor/gi, currentColor);
		if (!positions.length) stops.push({
			color,
			at: null,
			px: false
		});
		for (const position$2 of positions) stops.push({
			color,
			at: parseFloat(position$2),
			px: position$2.endsWith("px")
		});
	}
	return stops.length > 1 ? stops : null;
}
/** One layer of a computed `background-image`; null for what is not supported (conic gradients, image-set…). */
function parseImage(text, currentColor) {
	const url = /^url\((['"]?)(.*)\1\)$/.exec(text);
	if (url) return {
		kind: "url",
		src: url[2]
	};
	const gradient = /^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(text);
	if (!gradient) return null;
	const repeating = !!gradient[1];
	const args = splitTop(gradient[3], ",");
	const first = args[0] ?? "";
	const head = first.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i, "").trim();
	const spaceOnly = head === "" && first !== "";
	if (gradient[2] === "linear") {
		let angle = Math.PI;
		let corner = "";
		let isDirection = spaceOnly;
		if (/^to\s/.test(head)) {
			const v = /top/.test(head) ? "t" : /bottom/.test(head) ? "b" : "";
			const hz = /left/.test(head) ? "l" : /right/.test(head) ? "r" : "";
			if (v && hz) corner = v + hz;
			else angle = {
				t: 0,
				r: Math.PI / 2,
				b: Math.PI,
				l: Math.PI * 1.5
			}[v || hz] ?? Math.PI;
			isDirection = true;
		} else if (/^-?[\d.]+(deg|grad|rad|turn)$/.test(head)) {
			const n = parseFloat(head);
			angle = head.endsWith("turn") ? n * Math.PI * 2 : head.endsWith("grad") ? n * Math.PI / 200 : head.endsWith("rad") ? n : n * Math.PI / 180;
			isDirection = true;
		}
		const stops$1 = parseStops(isDirection ? args.slice(1) : args, currentColor);
		return stops$1 && {
			kind: "linear",
			repeating,
			stops: stops$1,
			angle,
			corner
		};
	}
	const isShape = spaceOnly || /^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(head);
	const [shape = "", at = "center"] = isShape ? head.split(/\s*\bat\s+/) : [];
	const size = shape.match(/-?[\d.]+(px|%)/g) ?? [];
	const stops = parseStops(isShape ? args.slice(1) : args, currentColor);
	return stops && {
		kind: "radial",
		repeating,
		stops,
		circle: /circle/.test(shape) || size.length === 1,
		extent: /(closest|farthest)-(side|corner)/.exec(shape)?.[0] ?? "farthest-corner",
		size,
		at
	};
}
const parsed = new Map();
function imagesOf(style) {
	const value = style.backgroundImage;
	const key = /currentcolor/i.test(value) ? `${value}|${style.color}` : value;
	let images = parsed.get(key);
	if (!images) {
		if (parsed.size > 300) parsed.clear();
		images = splitTop(value, ",").map((image) => parseImage(image, style.color));
		parsed.set(key, images);
	}
	return images;
}
/** A stop's colour at zero alpha. CSS fades in premultiplied colour, canvas does not, so "transparent" has to keep the hue next to it. */
function clearOf(color) {
	const legacy = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(color);
	if (legacy) return `rgba(${legacy[1]}, ${legacy[2]}, ${legacy[3]}, 0)`;
	const modern = /^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(color);
	return modern ? `${modern[1]} / 0)` : color;
}
/**

* Resolves stop positions along a gradient line `length` px long. Returns the part of

* the line the stops span (`from`..`to`, as fractions of it) and each stop inside that

* part (0..1). `reach`: how far along the line the box extends (repeats cover it).

*/
function rampOf(stops, length, repeating, reach = 1) {
	const at = stops.map((stop$1) => stop$1.at === null ? null : stop$1.px ? stop$1.at / Math.max(length, 1e-6) : stop$1.at / 100);
	if (at[0] === null) at[0] = 0;
	if (at[at.length - 1] === null) at[at.length - 1] = 1;
	for (let i = 1; i < at.length; i++) {
		if (at[i] === null) {
			let j = i;
			while (at[j] === null) j++;
			const a = at[i - 1];
			const b = Math.max(at[j], a);
			for (let k = i; k < j; k++) at[k] = a + (b - a) * (k - i + 1) / (j - i + 1);
		}
		at[i] = Math.max(at[i], at[i - 1]);
	}
	let list = [];
	stops.forEach((stop$1, i) => {
		const p = at[i];
		const before = stops[i - 1];
		const after = stops[i + 1];
		const fades = !isVisibleColor(stop$1.color);
		const fromBefore = fades && !!before && isVisibleColor(before.color);
		const toAfter = fades && !!after && isVisibleColor(after.color);
		if (fromBefore) list.push([p, clearOf(before.color)]);
		if (toAfter) list.push([p, clearOf(after.color)]);
		if (!fromBefore && !toAfter) list.push([p, stop$1.color]);
	});
	let from = list[0][0];
	let to = list[list.length - 1][0];
	const period = to - from;
	if (repeating && period > 1e-4) {
		const first = Math.floor(-from / period);
		const count = Math.ceil((reach - from) / period) - first;
		if (count > 200) return null;
		const one = list;
		list = [];
		for (let k = first; k < first + count; k++) for (const [p, color] of one) list.push([p + k * period, color]);
		from += first * period;
		to = from + count * period;
	}
	const span = Math.max(to - from, .02 / Math.max(length, 1e-6));
	return {
		from,
		to: from + span,
		stops: list.map(([p, color]) => [Math.min(1, Math.max(0, (p - from) / span)), color])
	};
}
/** Fills (0, 0, w, h) with a CSS gradient. */
function fillGradient(ctx, gradient, w, h) {
	if (gradient.kind === "linear") {
		let angle = gradient.angle;
		if (gradient.corner) {
			const base = Math.atan2(h, w);
			angle = {
				tr: base,
				br: Math.PI - base,
				bl: Math.PI + base,
				tl: -base
			}[gradient.corner] ?? base;
		}
		const sin$1 = Math.sin(angle);
		const cos$1 = Math.cos(angle);
		const length = Math.abs(w * sin$1) + Math.abs(h * cos$1);
		const ramp$1 = rampOf(gradient.stops, length, gradient.repeating);
		if (!ramp$1) return;
		const x = (t) => w / 2 + sin$1 * length * (t - .5);
		const y = (t) => h / 2 - cos$1 * length * (t - .5);
		const fill$1 = ctx.createLinearGradient(x(ramp$1.from), y(ramp$1.from), x(ramp$1.to), y(ramp$1.to));
		for (const [p, color] of ramp$1.stops) fill$1.addColorStop(p, color);
		ctx.fillStyle = fill$1;
		ctx.fillRect(0, 0, w, h);
		return;
	}
	const [cx, cy] = placeOf(gradient.at, w, h);
	const dx = [Math.abs(cx), Math.abs(w - cx)];
	const dy = [Math.abs(cy), Math.abs(h - cy)];
	const pick$1 = gradient.extent.startsWith("closest") ? Math.min : Math.max;
	let rx = pick$1(...dx);
	let ry = pick$1(...dy);
	if (gradient.size.length) {
		rx = lengthOf(gradient.size[0], w);
		ry = gradient.size[1] ? lengthOf(gradient.size[1], h) : rx;
	} else if (gradient.circle) rx = ry = gradient.extent.endsWith("corner") ? Math.hypot(rx, ry) : pick$1(rx, ry);
	else if (gradient.extent.endsWith("corner")) {
		rx *= Math.SQRT2;
		ry *= Math.SQRT2;
	}
	if (rx < .01 || ry < .01) return;
	const ramp = rampOf(gradient.stops, rx, gradient.repeating, Math.hypot(Math.max(...dx) / rx, Math.max(...dy) / ry));
	if (!ramp) return;
	const inner = Math.max(0, rx * ramp.from);
	const fill = ctx.createRadialGradient(0, 0, inner, 0, 0, Math.max(rx * ramp.to, inner + .001));
	for (const [p, color] of ramp.stops) fill.addColorStop(p, color);
	ctx.save();
	ctx.translate(cx, cy);
	ctx.scale(1, ry / rx);
	ctx.fillStyle = fill;
	ctx.fillRect(-cx, -cy * rx / ry, w, h * rx / ry);
	ctx.restore();
}
/**

* Paints an element's `background-image` layers. `area` is the box they are sized and

* positioned in, `bounds` the part of it worth painting. The caller has clipped to the box.

*/
function paintBackgrounds(ctx, style, area, bounds, onStale) {
	const images = imagesOf(style);
	const sizes = splitTop(style.backgroundSize, ",");
	const positions = splitTop(style.backgroundPosition, ",");
	const repeats = splitTop(style.backgroundRepeat, ",");
	for (let n = images.length - 1; n >= 0; n--) {
		const image = images[n];
		if (!image) continue;
		let source = null;
		let tw = area.w;
		let th = area.h;
		if (image.kind === "url") {
			source = imageCopy(image.src);
			if (!isLoaded(source, onStale) || !isClean(source)) continue;
			tw = source.naturalWidth;
			th = source.naturalHeight;
		}
		const size = sizes[n % sizes.length] ?? "auto";
		if (size === "cover" || size === "contain") {
			const k = (size === "cover" ? Math.max : Math.min)(area.w / tw, area.h / th);
			tw *= k;
			th *= k;
		} else {
			const [sw = "auto", sh = "auto"] = splitTop(size, " ");
			const ratio = tw / th;
			if (sw !== "auto") tw = lengthOf(sw, area.w);
			if (sh !== "auto") th = lengthOf(sh, area.h);
			if (source && sw !== "auto" && sh === "auto") th = tw / ratio;
			if (source && sw === "auto" && sh !== "auto") tw = th * ratio;
		}
		if (!(tw >= .5 && th >= .5)) continue;
		const [ox, oy] = placeOf(positions[n % positions.length] ?? "0% 0%", area.w - tw, area.h - th);
		const repeat = repeats[n % repeats.length] ?? "repeat";
		const [repeatX, repeatY = repeatX] = repeat.split(" ");
		const tilesX = repeat !== "repeat-y" && repeatX !== "no-repeat";
		const tilesY = repeat !== "repeat-x" && repeatY !== "no-repeat";
		const x0 = area.x + ox;
		const y0 = area.y + oy;
		const i0 = tilesX ? Math.floor((bounds.x - x0) / tw) : 0;
		const i1 = tilesX ? Math.floor((bounds.x + bounds.w - x0 - .01) / tw) : 0;
		const j0 = tilesY ? Math.floor((bounds.y - y0) / th) : 0;
		const j1 = tilesY ? Math.floor((bounds.y + bounds.h - y0 - .01) / th) : 0;
		if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) continue;
		try {
			for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
				ctx.save();
				ctx.translate(x0 + i * tw, y0 + j * th);
				if (source) ctx.drawImage(source, 0, 0, tw, th);
				else fillGradient(ctx, image, tw, th);
				ctx.restore();
			}
		} catch {
			ctx.restore();
		}
	}
}
/** Draws one text node line by line, where the page laid it out and in its own font. */
function drawText(ctx, node, style, originX, originY, lang, isVisible, range) {
	const raw = node.textContent ?? "";
	let text = raw.replace(/\s+/g, " ").trim();
	if (!text) return;
	range.selectNodeContents(node);
	const lines = [...range.getClientRects()].filter((rect) => rect.width > .5);
	if (!lines.some(isVisible)) return;
	const transform = style.textTransform;
	if (transform === "uppercase") text = text.toLocaleUpperCase(lang);
	else if (transform === "lowercase") text = text.toLocaleLowerCase(lang);
	else if (transform === "capitalize") text = text.replace(/(^|\s)(\S)/g, (_, gap, letter) => gap + letter.toUpperCase());
	const rtl = style.direction === "rtl";
	ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
	if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
	ctx.direction = rtl ? "rtl" : "ltr";
	ctx.textAlign = "left";
	ctx.fillStyle = style.color;
	ctx.textBaseline = "alphabetic";
	const metrics = ctx.measureText("Hgİş");
	const ascent = metrics.fontBoundingBoxAscent;
	const descent = metrics.fontBoundingBoxDescent;
	const space = ctx.measureText(" ").width;
	const words = text.split(" ");
	let next = 0;
	lines.forEach((rect, i) => {
		let line = "";
		if (i === lines.length - 1) line = words.slice(next).join(" ");
		else while (next < words.length) {
			const candidate = line ? `${line} ${words[next]}` : words[next];
			if (line && ctx.measureText(candidate).width > rect.width + 1) break;
			line = candidate;
			next++;
		}
		if (!line || !isVisible(rect)) return;
		const lead = i === 0 && !rtl && /^\s/.test(raw) && rect.width - ctx.measureText(line).width > space * .5 ? space : 0;
		const baseline = rect.top - originY + (rect.height - (ascent + descent)) / 2 + ascent;
		ctx.fillText(line, rect.left - originX + lead, baseline);
	});
	return lines;
}
let scratch;
/**

* Blurs a box of the canvas in place (the counterpart of `backdrop-filter: blur()`).

* Like CSS, only what is inside the box is blurred and its edge pixels repeat outwards,

* so content next to a frosted bar does not bleed into it.

*/
function blurBackdrop(ctx, box, radius, blurPx) {
	const matrix = ctx.getTransform();
	const scale = matrix.a;
	const scaleY = matrix.d;
	const left = Math.max(0, Math.floor(box.x * scale + matrix.e));
	const top = Math.max(0, Math.floor(box.y * scaleY + matrix.f));
	const w = Math.min(ctx.canvas.width, Math.ceil((box.x + box.w) * scale + matrix.e)) - left;
	const h = Math.min(ctx.canvas.height, Math.ceil((box.y + box.h) * scaleY + matrix.f)) - top;
	if (w < 1 || h < 1) return;
	const pad = Math.ceil(blurPx * scale * 3);
	scratch ??= document.createElement("canvas");
	scratch.width = w + 2 * pad;
	scratch.height = h + 2 * pad;
	const copy = scratch.getContext("2d");
	if (!copy) return;
	copy.imageSmoothingEnabled = false;
	copy.drawImage(ctx.canvas, left, top, w, h, pad, pad, w, h);
	copy.drawImage(scratch, pad, pad, 1, h, 0, pad, pad, h);
	copy.drawImage(scratch, pad + w - 1, pad, 1, h, pad + w, pad, pad, h);
	copy.drawImage(scratch, 0, pad, w + 2 * pad, 1, 0, 0, w + 2 * pad, pad);
	copy.drawImage(scratch, 0, pad + h - 1, w + 2 * pad, 1, 0, pad + h, w + 2 * pad, pad);
	ctx.save();
	ctx.beginPath();
	ctx.roundRect(box.x, box.y, box.w, box.h, radius);
	ctx.clip();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.globalAlpha = 1;
	ctx.clearRect(left, top, w, h);
	ctx.filter = `blur(${blurPx * scale}px)`;
	ctx.drawImage(scratch, left - pad, top - pad);
	ctx.restore();
}
/**

* An element's mask when it is one gradient laid over its whole box (`mask-image` with the size,

* place and repeat it has unless told otherwise): a fade at an edge, a band of a progressive

* blur. Null for no mask and for every other kind, which is left unseen as before.

*/
function maskOf(style, box) {
	const value = style.maskImage || style.webkitMaskImage;
	if (!value || value === "none" || !value.includes("gradient(")) return null;
	if (splitTop(value, ",").length !== 1) return null;
	const size = style.maskSize || "auto";
	const place = style.maskPosition || "0% 0%";
	if (size !== "auto" && size !== "auto auto" || !/^(0%|0px) (0%|0px)$/.test(place)) return null;
	const sideways = /gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(value);
	const span = sideways ? box.w : box.h;
	const text = value.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g, (_, share, sign, px) => `${span * Number(share) / 100 + (sign === "-" ? -1 : 1) * Number(px)}px`);
	if (text.includes("calc(")) return null;
	const image = parseImage(text, style.color);
	return image && image.kind !== "url" ? image : null;
}
/** Two canvases for each mask inside another: what was there before the element, and the element. */
const maskScratch = [];
let maskDepth = 0;
/**

* Paints an element through its mask: what `paint` draws shows as much as the mask says, and what

* was there before it shows through the rest. As on the page, nothing of the element shows

* outside its box. The two are weighed pixel by pixel (before × (1 − mask) + after × mask), so a

* backdrop blur under a mask blurs only where its mask lets it.

*/
function paintMasked(ctx, box, mask, paint) {
	const matrix = ctx.getTransform();
	const left = Math.max(0, Math.floor(box.x * matrix.a + matrix.e));
	const top = Math.max(0, Math.floor(box.y * matrix.d + matrix.f));
	const w = Math.min(ctx.canvas.width, Math.ceil((box.x + box.w) * matrix.a + matrix.e)) - left;
	const h = Math.min(ctx.canvas.height, Math.ceil((box.y + box.h) * matrix.d + matrix.f)) - top;
	if (w < 1 || h < 1) return;
	const pair = maskScratch[maskDepth] ??= [document.createElement("canvas"), document.createElement("canvas")];
	const contexts = pair.map((canvas) => {
		canvas.width = w;
		canvas.height = h;
		return canvas.getContext("2d");
	});
	const [before, after] = contexts;
	if (!before || !after) return void paint();
	before.drawImage(ctx.canvas, left, top, w, h, 0, 0, w, h);
	ctx.save();
	ctx.beginPath();
	ctx.rect(box.x, box.y, box.w, box.h);
	ctx.clip();
	maskDepth++;
	try {
		paint();
	} finally {
		maskDepth--;
		ctx.restore();
	}
	after.drawImage(ctx.canvas, left, top, w, h, 0, 0, w, h);
	try {
		for (const [side, mode] of [[before, "destination-out"], [after, "destination-in"]]) {
			side.globalCompositeOperation = mode;
			side.setTransform(matrix.a, 0, 0, matrix.d, matrix.e - left + box.x * matrix.a, matrix.f - top + box.y * matrix.d);
			fillGradient(side, mask, box.w, box.h);
			side.setTransform(1, 0, 0, 1, 0, 0);
			side.globalCompositeOperation = "source-over";
		}
	} catch {
		return;
	}
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.globalAlpha = 1;
	ctx.filter = "none";
	ctx.clearRect(left, top, w, h);
	ctx.drawImage(pair[0], left, top);
	ctx.globalCompositeOperation = "lighter";
	ctx.drawImage(pair[1], left, top);
	ctx.restore();
}
/**

* Where a child paints among its siblings (CSS 2.1 appendix E, per parent):

* 0 negative z-index, 1 content in the flow, 2 positioned and stacking boxes, 3 positive z-index.

*/
function layerOf(style, inFlexOrGrid) {
	const positioned = style.position !== "static";
	const z = (positioned || inFlexOrGrid) && style.zIndex !== "auto" ? parseInt(style.zIndex, 10) || 0 : 0;
	if (z) return [z < 0 ? 0 : 3, z];
	const stacks = positioned || style.opacity !== "1" || style.transform !== "none" || style.filter !== "none" || style.isolation === "isolate" || (style.backdropFilter || "none") !== "none";
	return [stacks ? 2 : 1, 0];
}
/**

* Paints `root` and everything inside it into `ctx`. The context must already be

* scaled so that one unit is one CSS px. Boxes that clip their overflow clip their

* children; fixed and sticky elements are painted last, on top.

*/
/** A computed `clip-path` of the `inset()` or `path()` kind as a canvas path; anything else is not clipped. */
function clipShape(value, box) {
	if (!value || value === "none") return null;
	const path = /^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(value);
	if (path) {
		const shape$1 = new Path2D();
		shape$1.addPath(new Path2D(path[1]), new DOMMatrix().translate(box.x, box.y));
		return shape$1;
	}
	const inset = /^inset\((.*)\)$/s.exec(value);
	if (!inset) return null;
	const [sides, round = ""] = inset[1].split(/\s+round\s+/);
	const length = (token, of) => token.endsWith("%") ? parseFloat(token) / 100 * of : parseFloat(token) || 0;
	const t = sides.trim().split(/\s+/);
	const top = length(t[0], box.h);
	const right = length(t[1] ?? t[0], box.w);
	const bottom = length(t[2] ?? t[0], box.h);
	const left = length(t[3] ?? t[1] ?? t[0], box.w);
	const w = Math.max(0, box.w - left - right);
	const h = Math.max(0, box.h - top - bottom);
	const shape = new Path2D();
	shape.roundRect(box.x + left, box.y + top, w, h, Math.min(round ? length(round.trim().split(/\s+/)[0], Math.min(w, h)) : 0, w / 2, h / 2));
	return shape;
}
const SIDES = [
	"Top",
	"Right",
	"Bottom",
	"Left"
];
/** The point as far past `p` as `q` is before it. */
const past = (p, q) => [2 * p[0] - q[0], 2 * p[1] - q[1]];
/** Screen-reader-only text (a 1 px square) and empty boxes: never painted. */
const isEmpty = (rect) => rect.width <= 0 || rect.height <= 0 || rect.width <= 1 && rect.height <= 1;
let locale;
/** The page's language as a locale, worked out once for each value of `lang`. */
function localeOf(lang) {
	if (locale?.of === lang) return locale.is;
	let is;
	try {
		is = Intl.getCanonicalLocales(lang)[0];
	} catch {}
	locale = {
		of: lang,
		is
	};
	return is;
}
/** A line of text counts as inside a rectangle from this many px of it, each way. */
const TEXT_IN = 4;
function drawDom(ctx, root, options) {
	const { origin, region, pinnedIn, skip, onStale, cacheKey = document.documentElement.className, found } = options;
	const originX = origin.left;
	const originY = origin.top;
	const deferred = [];
	const intersects = (rect) => !region || rect.right > region.left && rect.left < region.right && rect.bottom > region.top && rect.top < region.bottom;
	const lang = localeOf(document.documentElement.lang);
	const range = document.createRange();
	const walk = (element, parentOpacity, isDeferred = false, style = getComputedStyle(element), measured) => {
		if (skip?.(element)) return;
		const display = style.display;
		if (display === "none" || style.visibility === "hidden") return;
		const opacity = parentOpacity * Number(style.opacity);
		if (opacity < .01) return;
		const position$2 = isDeferred || element === root ? "" : style.position;
		if (position$2 === "fixed" || position$2 === "sticky") {
			deferred.push({
				element,
				opacity: parentOpacity
			});
			found?.pinned.push(element);
			return;
		}
		const drawChildren = () => {
			const inFlexOrGrid = /flex|grid/.test(display);
			const children = [];
			if (style.contentVisibility === "hidden") return;
			const summary = element instanceof HTMLDetailsElement && !element.open ? element.querySelector(":scope > summary") : void 0;
			for (const node of element.childNodes) {
				if (summary !== void 0 && node !== summary) continue;
				if (!(node instanceof Element)) {
					children.push({
						node,
						childStyle: null,
						layer: 1,
						z: 0
					});
					continue;
				}
				const childStyle = getComputedStyle(node);
				let rect$1;
				const position$3 = childStyle.position;
				if (position$3 !== "fixed" && position$3 !== "sticky" && childStyle.display !== "contents") {
					rect$1 = node.getBoundingClientRect();
					if (isEmpty(rect$1) || !intersects(rect$1)) continue;
				}
				const [layer, z] = layerOf(childStyle, inFlexOrGrid);
				children.push({
					node,
					childStyle,
					layer,
					z,
					rect: rect$1
				});
			}
			children.sort((a, b) => a.layer - b.layer || a.z - b.z);
			for (const { node, childStyle, rect: rect$1 } of children) if (childStyle) walk(node, opacity, false, childStyle, rect$1);
			else if (node.nodeType === Node.TEXT_NODE) {
				ctx.globalAlpha = opacity;
				const lines = drawText(ctx, node, style, originX, originY, lang, intersects, range);
				const area = found?.within;
				if (area && !found.text && lines && isVisibleColor(style.color)) found.text = lines.some((l) => Math.min(l.right, area.right) - Math.max(l.left, area.left) > TEXT_IN && Math.min(l.bottom, area.bottom) - Math.max(l.top, area.top) > TEXT_IN);
			}
		};
		if (display === "contents") {
			drawChildren();
			return;
		}
		const rect = measured ?? element.getBoundingClientRect();
		if (isEmpty(rect) || !intersects(rect)) return;
		if (found) {
			if (isDeferred) found.touched = true;
			else if (!found.loose) {
				const inline = element.style;
				found.loose = style.animationName !== "none" || style.backgroundImage !== "none" && style.backgroundAttachment.includes("fixed") || !!inline && !!(inline.transform || inline.translate || inline.rotate || inline.scale);
			}
		}
		const box = {
			x: rect.left - originX,
			y: rect.top - originY,
			w: rect.width,
			h: rect.height
		};
		const shape = clipShape(style.clipPath, box);
		if (shape) {
			ctx.save();
			ctx.clip(shape);
		}
		try {
			const mask = maskOf(style, box);
			if (mask) paintMasked(ctx, box, mask, () => paintBox(element, style, rect, box, opacity, drawChildren, display === "inline"));
			else paintBox(element, style, rect, box, opacity, drawChildren, display === "inline");
		} finally {
			if (shape) ctx.restore();
		}
	};
	/** A box's fill, its background images and its border. */
	const paintFrame = (style, box, rounded) => {
		const hasBox = style.backgroundClip !== "text";
		const fill = hasBox ? style.backgroundColor : "";
		if (hasBox && isVisibleColor(fill)) {
			ctx.beginPath();
			ctx.roundRect(box.x, box.y, box.w, box.h, rounded());
			ctx.fillStyle = fill;
			ctx.fill();
		}
		if (hasBox && style.backgroundImage !== "none") {
			const bounds = { ...box };
			if (region) {
				bounds.x = Math.max(box.x, region.left - originX);
				bounds.y = Math.max(box.y, region.top - originY);
				bounds.w = Math.min(box.x + box.w, region.right - originX) - bounds.x;
				bounds.h = Math.min(box.y + box.h, region.bottom - originY) - bounds.y;
			}
			const area = style.backgroundAttachment.includes("fixed") ? {
				x: -originX,
				y: -originY,
				w: innerWidth,
				h: innerHeight
			} : box;
			ctx.save();
			ctx.beginPath();
			ctx.roundRect(box.x, box.y, box.w, box.h, rounded());
			ctx.clip();
			paintBackgrounds(ctx, style, area, bounds, onStale);
			ctx.restore();
		}
		if (style.borderWidth !== "0px") {
			const sides = SIDES.map((side) => ({
				width: parseFloat(style[`border${side}Width`]) || 0,
				line: style[`border${side}Style`],
				color: style[`border${side}Color`]
			}));
			const [top, right, bottom, left] = sides.map((side) => side.width);
			const even = sides.every((side) => side.width === top && side.line === sides[0].line && side.color === sides[0].color);
			const outer = [
				[box.x, box.y],
				[box.x + box.w, box.y],
				[box.x + box.w, box.y + box.h],
				[box.x, box.y + box.h]
			];
			const inner = [
				[box.x + left, box.y + top],
				[box.x + box.w - right, box.y + top],
				[box.x + box.w - right, box.y + box.h - bottom],
				[box.x + left, box.y + box.h - bottom]
			];
			sides.forEach(({ width, line, color }, i) => {
				if (!(width > 0) || line === "none" || !isVisibleColor(color) || even && i > 0) return;
				ctx.save();
				ctx.beginPath();
				if (even) ctx.roundRect(box.x + width / 2, box.y + width / 2, box.w - width, box.h - width, insetRadius(rounded(), width / 2));
				else {
					const [a, b, c, d] = [
						outer[i],
						outer[(i + 1) % 4],
						inner[(i + 1) % 4],
						inner[i]
					];
					if (isRounded(rounded())) {
						ctx.roundRect(box.x, box.y, box.w, box.h, rounded());
						ctx.clip();
						ctx.beginPath();
					}
					for (const [x, y] of [
						past(a, d),
						past(b, c),
						past(c, b),
						past(d, a)
					]) ctx.lineTo(x, y);
					ctx.clip();
					ctx.beginPath();
					const from = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2];
					const to = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
					ctx.moveTo(...past(from, to));
					ctx.lineTo(...past(to, from));
				}
				ctx.lineWidth = width;
				ctx.strokeStyle = color;
				ctx.setLineDash(line === "dashed" ? [4, 3] : []);
				ctx.stroke();
				ctx.restore();
			});
		}
	};
	const paintBox = (element, style, rect, box, opacity, drawChildren, inline) => {
		let corners;
		const rounded = () => corners ??= radiusOf(style, rect.width, rect.height);
		const backdropBlur = /blur\(([\d.]+)px\)/.exec(style.backdropFilter);
		if (backdropBlur) blurBackdrop(ctx, box, rounded(), Number(backdropBlur[1]));
		ctx.globalAlpha = opacity;
		const lines = inline ? element.getClientRects() : void 0;
		if (lines && lines.length > 1) {
			const whole = (style.boxDecorationBreak || style.getPropertyValue("-webkit-box-decoration-break")) === "clone";
			const rtl = style.direction === "rtl";
			let length = 0;
			for (const line of lines) length += line.width;
			let done = 0;
			for (const line of lines) {
				const part = {
					x: line.left - originX,
					y: line.top - originY,
					w: line.width,
					h: line.height
				};
				ctx.save();
				ctx.beginPath();
				ctx.rect(part.x, part.y, part.w, part.h);
				ctx.clip();
				if (!whole) {
					part.x -= rtl ? length - done - line.width : done;
					part.w = length;
				}
				done += line.width;
				let own;
				paintFrame(style, part, () => own ??= radiusOf(style, part.w, part.h));
				ctx.restore();
			}
		} else paintFrame(style, box, rounded);
		if (element instanceof SVGSVGElement) {
			drawSvg(ctx, element, style.color, box, onStale, cacheKey);
			return;
		}
		if (element instanceof HTMLCanvasElement) {
			if (element.width && element.height && isClean(element)) ctx.drawImage(element, box.x, box.y, box.w, box.h);
			return;
		}
		if (element instanceof HTMLImageElement) {
			const src = element.currentSrc || element.src;
			if (!src) return;
			const image = element.complete && element.naturalWidth && isClean(element, src) ? element : imageCopy(src);
			if (isLoaded(image, onStale) && isClean(image, src)) drawFitted(ctx, image, image.naturalWidth, image.naturalHeight, box, rounded(), style);
			return;
		}
		if (element instanceof HTMLVideoElement) {
			if (element.readyState >= 2 && element.videoWidth && isClean(element, element.currentSrc)) drawFitted(ctx, element, element.videoWidth, element.videoHeight, box, rounded(), style);
			return;
		}
		const clips = element !== root && style.overflow !== "visible" && element !== document.body && element !== document.documentElement;
		if (clips) {
			ctx.save();
			ctx.beginPath();
			ctx.roundRect(box.x, box.y, box.w, box.h, rounded());
			ctx.clip();
		}
		drawChildren();
		if (clips) ctx.restore();
	};
	walk(root, 1);
	for (let i = 0; i < deferred.length; i++) {
		if (pinnedIn) {
			const rect = deferred[i].element.getBoundingClientRect();
			if (!(rect.right > pinnedIn.left && rect.left < pinnedIn.right && rect.bottom > pinnedIn.top && rect.top < pinnedIn.bottom)) continue;
		}
		walk(deferred[i].element, deferred[i].opacity, true);
	}
	ctx.globalAlpha = 1;
}
/**

* Paints what surrounds a box of the viewport, `reach` px past it on every side, with the box's

* top-left on the context's origin: what a glass rim mirrors (`GlassLens.reflection`).

*/
function drawAround(ctx, root, box, reach, options) {
	drawDom(ctx, root, {
		...options,
		origin: box,
		region: {
			left: box.left - reach,
			top: box.top - reach,
			right: box.left + box.width + reach,
			bottom: box.top + box.height + reach
		}
	});
}

//#endregion
//#region src/client/liquid-glass/webgl-layer.ts
/** Root gate: the CSS material stands down while this is on. */
const WEBGL_FLAG = "data-dsu-lg-engine";
/** Marks one surface that currently carries a WebGL overlay. */
const SURFACE_FLAG = "data-dsu-lg-gl-surface";
/** The overlay host that holds the glass canvas (a sibling of the surface's content). */
const OVERLAY_FLAG = "data-dsu-lg-gl";
/** GlassDialog.vue PANE + PANE_DARK: 60% tint, 10.25px frost, a 0.3px line, a bend close to the edge. */
const PANE = {
	tint: .6,
	darkTintColor: "#000000",
	lightTintColor: "#ffffff",
	blur: 10.25,
	frostMix: .89,
	frostEdge: 1.15,
	saturation: 1.5,
	bend: "edge",
	bendDepth: .7,
	bendCurve: 12,
	refraction: 1,
	dispersion: .12,
	rim: .55,
	rimWidth: 1,
	inner: 1,
	reflection: 1,
	caustic: 1,
	mirror: 1,
	light: 1,
	borderAlphaDark: .79,
	borderAlphaLight: .08,
	borderColorDark: "#ffffff",
	borderColorLight: "#000000",
	borderWidth: .3,
	outlineAlpha: 0,
	outlineWidth: 1
};
/** GlassInput / GlassSearch: 74% tint, 3.5px frost, a hairline outline, vivid colour. */
const FIELD = {
	tint: .74,
	darkTintColor: "#000000",
	lightTintColor: "#ffffff",
	blur: 3.5,
	frostMix: 1,
	frostEdge: 1,
	saturation: 2,
	bend: "edge",
	bendDepth: 1,
	bendCurve: 1.6,
	refraction: 1,
	dispersion: .12,
	rim: .75,
	rimWidth: 1,
	inner: .25,
	reflection: .25,
	caustic: .25,
	mirror: .25,
	light: 1,
	borderAlphaDark: 0,
	borderAlphaLight: 0,
	borderColorDark: "#ffffff",
	borderColorLight: "#000000",
	borderWidth: 0,
	outlineAlpha: .13,
	outlineWidth: .85
};
/** GlassCard.vue CARD_OPTICS + DARK: 62/64% tint, 3px frost, a bezel bend, a 0.95px line. */
const CARD = {
	tint: .62,
	darkTintColor: "#20232b",
	lightTintColor: "#ffffff",
	blur: 3,
	frostMix: 1,
	frostEdge: 1,
	saturation: 1.5,
	bend: "bezel",
	bendDepth: .34,
	bendCurve: 12,
	refraction: 2.15,
	dispersion: .32,
	rim: .85,
	rimWidth: 1,
	inner: .55,
	reflection: 1,
	caustic: 1,
	mirror: 1.15,
	light: .55,
	borderAlphaDark: .45,
	borderAlphaLight: .32,
	borderColorDark: "#ffffff",
	borderColorLight: "#ffffff",
	borderWidth: .95,
	outlineAlpha: .17,
	outlineWidth: .1,
	bezelShine: .74
};
/** Surface kind → reference recipe (dialog / popup panes, fields, compact blocks). */
function recipeFor(surface) {
	if (surface.key === "composer") return FIELD;
	if (surface.key === "code") return CARD;
	return PANE;
}
/** Canvas room around the glass body, in CSS px (the reference's card pads). */
const PAD_X = 8;
const PAD_TOP = 10;
const PAD_BOTTOM = 10;
/** Repaint at most this often after a scroll gesture settles, ms. */
const SCROLL_REPAINT_DELAY = 90;
/** Upper bound on live lenses (the CSS material capped its filters at 24 too). */
const MAX_SURFACES = 24;
/** Mounted surfaces, one per live element. */
const mounts = new Map();
/** Whether the last engine attempt reported a usable WebGL2 context. */
let engineUsable = true;
/** Whether the root gate is currently on. */
let gateOn$1 = false;
/** Theme the mounted lenses last read colours for. */
let darkTheme = null;
/** Theme observer (dark/light + attribute flips that change the surface colour). */
let themeObserver = null;
/** Safety net: re-mounts a lens the host's renderer dropped, and clears stale surfaces. */
let sweepTimer = null;
/** Watches for surfaces that mount after the material was applied (menus, dialogs). */
let domObserver = null;
/** Coalesced DOM-triggered sync (0 = none scheduled). */
let domRaf = 0;
/** The material the mounted lenses were built for (re-read by the sweep). */
let lastConfig = null;
const isDarkNow = () => typeof document !== "undefined" && document.body?.hasAttribute("data-ds-dark-theme") === true;
/** Small helper: resolve a CSS colour into the engine's 0..1 RGB triple. */
function rgbOf(engine$1, css$22, fallback) {
	try {
		const rgba = engine$1.resolveColor(css$22);
		return [
			rgba[0],
			rgba[1],
			rgba[2]
		];
	} catch {
		return fallback;
	}
}
/** The reference's two-layer card shadow, scaled by the material's 投影 knob. */
function shadowCss(strength) {
	const s = Math.max(0, Math.min(1, strength / 100));
	if (s === 0) return "none";
	return `0 16.5px 36px rgba(0, 0, 0, ${(.28 * s).toFixed(3)}), 0 26.4px 55.9px rgba(0, 0, 0, ${(.22 * s).toFixed(3)})`;
}
/**
* Mount the WebGL lens on one surface element.
* @param element - the host surface (dialog, menu, composer, …).
* @param surface - its descriptor from LG_SURFACES.
* @param lg - the current material config (blur / shadow scale only).
* @returns the mount handle, or null when the engine cannot run.
*/
function mountSurface(element, surface, lg) {
	const engine$1 = getGlassEngine();
	if (engine$1 === null) {
		engineUsable = false;
		return null;
	}
	const overlay = document.createElement("div");
	overlay.className = "dsu-lg-gl";
	overlay.setAttribute("aria-hidden", "true");
	overlay.setAttribute(OVERLAY_FLAG, "1");
	overlay.style.cssText = [
		"position:absolute",
		"inset:0",
		"z-index:-1",
		"pointer-events:none",
		"border-radius:inherit",
		"isolation:isolate"
	].join(";");
	const wasStatic = getComputedStyle(element).position === "static";
	if (wasStatic) element.style.position = "relative";
	element.style.isolation = "isolate";
	element.insertBefore(overlay, element.firstChild);
	element.setAttribute(SURFACE_FLAG, "1");
	const canvas = document.createElement("canvas");
	canvas.setAttribute("aria-hidden", "true");
	canvas.style.cssText = "position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0";
	overlay.appendChild(canvas);
	const ctx = canvas.getContext("2d");
	if (ctx === null) {
		overlay.remove();
		element.removeAttribute(SURFACE_FLAG);
		if (wasStatic) element.style.position = "";
		element.style.isolation = "";
		return null;
	}
	const recipe = recipeFor(surface);
	let w = 0;
	let h = 0;
	let radius = 0;
	let surfaceColor = [
		.07,
		.07,
		.08
	];
	let dark = isDarkNow();
	let tintColor = rgbOf(engine$1, dark ? recipe.darkTintColor : recipe.lightTintColor, [
		0,
		0,
		0
	]);
	let borderColor = rgbOf(engine$1, dark ? recipe.borderColorDark : recipe.borderColorLight, [
		1,
		1,
		1
	]);
	let current$1 = lg;
	let disposed = false;
	let scrollTimer = null;
	const readLook = () => {
		w = overlay.offsetWidth;
		h = overlay.offsetHeight;
		const st = getComputedStyle(overlay);
		const px = parseFloat(st.borderTopLeftRadius) || 0;
		radius = px >= Math.min(w, h) / 2 - .5 ? 999 : px;
		dark = isDarkNow();
		surfaceColor = rgbOf(engine$1, surfaceColorOf(element), [
			.07,
			.07,
			.08
		]);
		tintColor = rgbOf(engine$1, dark ? recipe.darkTintColor : recipe.lightTintColor, tintColor);
		borderColor = rgbOf(engine$1, dark ? recipe.borderColorDark : recipe.borderColorLight, borderColor);
	};
	const view = {
		canvas,
		ctx,
		dirty: true,
		visible: true,
		step: () => false,
		lens: (refresh) => {
			if (refresh) readLook();
			if (w < 2 || h < 2) return null;
			const rect = overlay.getBoundingClientRect();
			if (rect.width < 1 || rect.height < 1) return null;
			const unit = h / DESIGN_HEIGHT;
			const blur = Math.max(0, recipe.blur * (.6 + current$1.liquidGlassBlur / 5));
			const bevelWidth = recipe.bend === "bezel" ? recipe.bendDepth * Math.min(w, h) / 2 : 0;
			const bevel = Math.min(DESIGN_HEIGHT * .42, radius === 999 ? DESIGN_HEIGHT * .42 : radius / unit * 1.2);
			const lens = {
				left: -PAD_X,
				top: -PAD_TOP,
				width: w + 2 * PAD_X,
				height: h + PAD_TOP + PAD_BOTTOM,
				unit,
				cx: PAD_X + w / 2,
				cy: PAD_TOP + h / 2,
				hx: w / 2,
				hy: h / 2,
				radius,
				bodyX: 0,
				bevel,
				band: radius === 999 ? void 0 : bevel * .35 * recipe.bendDepth,
				shadow: 0,
				shadowSoftness: 34,
				shadowOffset: 22,
				strength: recipe.light,
				color: tintColor,
				border: borderColor,
				borderAlpha: dark ? recipe.borderAlphaDark : recipe.borderAlphaLight,
				borderWidth: recipe.borderWidth,
				outline: recipe.outlineAlpha > 0 ? {
					color: [
						0,
						0,
						0
					],
					alpha: recipe.outlineAlpha,
					width: recipe.outlineWidth
				} : void 0,
				surface: surfaceColor,
				edgeClear: .2,
				cursorLight: false,
				pointerLight: false,
				screenX: rect.left + rect.width / 2,
				screenY: rect.top + rect.height / 2,
				tune: {
					rim: recipe.rim,
					rimWidth: recipe.rimWidth,
					fresnel: 1,
					inner: recipe.inner,
					reflection: recipe.reflection,
					caustic: recipe.caustic,
					mirror: recipe.mirror,
					bendCurve: recipe.bendCurve,
					bendDepth: recipe.bendDepth,
					saturation: recipe.saturation,
					frostEdge: recipe.frostEdge
				},
				reflection: {
					height: h,
					live: false,
					paint: (around, reach) => {
						const r = overlay.getBoundingClientRect();
						drawAround(around, document.body, {
							left: r.left - PAD_X,
							top: r.top - PAD_TOP,
							width: w + 2 * PAD_X,
							height: h + PAD_TOP + PAD_BOTTOM
						}, reach, { skip: (el) => el === element });
					}
				},
				refraction: {
					paint: (back) => {
						back.translate(PAD_X, PAD_TOP);
						back.fillStyle = `rgb(${Math.round(surfaceColor[0] * 255)} ${Math.round(surfaceColor[1] * 255)} ${Math.round(surfaceColor[2] * 255)})`;
						back.fillRect(-PAD_X, -PAD_TOP, w + 2 * PAD_X, h + PAD_TOP + PAD_BOTTOM);
						const r = overlay.getBoundingClientRect();
						drawDom(back, document.body, {
							origin: {
								left: r.left,
								top: r.top
							},
							region: {
								left: r.left - PAD_X,
								top: r.top - PAD_TOP,
								right: r.left + w + PAD_X,
								bottom: r.top + h + PAD_BOTTOM
							},
							skip: (el) => el === element || el === overlay || el === canvas
						});
					},
					refract: recipe.bend === "edge" ? 44 * recipe.refraction : 0,
					magnify: 0,
					dispersion: recipe.dispersion,
					blurCenter: .35,
					blurEdge: 2.2,
					frost: recipe.tint,
					blur,
					blurMix: recipe.frostMix,
					bezel: recipe.bend === "bezel" ? {
						depth: bevelWidth,
						bend: recipe.refraction * .5 * bevelWidth,
						split: .2 * recipe.dispersion,
						shine: recipe.bezelShine
					} : void 0
				}
			};
			return lens;
		},
		lost: () => {
			stopWebglGlass();
		}
	};
	engine$1.add(view);
	const ro = new ResizeObserver(() => {
		view.dirty = true;
		engine$1.wake();
	});
	ro.observe(overlay);
	const io = new IntersectionObserver(([entry]) => {
		view.visible = entry.isIntersecting;
		if (view.visible) {
			view.dirty = true;
			engine$1.wake();
		}
	});
	io.observe(overlay);
	const onScroll = (event) => {
		const box = event.target instanceof Element ? event.target : null;
		if (box !== null && box !== document.documentElement && box !== document.body) {
			const a = box.getBoundingClientRect();
			const b = overlay.getBoundingClientRect();
			if (!(a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom)) return;
		}
		if (scrollTimer !== null) window.clearTimeout(scrollTimer);
		scrollTimer = window.setTimeout(() => {
			scrollTimer = null;
			if (disposed) return;
			view.repaint = true;
			engine$1.wake();
		}, SCROLL_REPAINT_DELAY);
	};
	window.addEventListener("scroll", onScroll, {
		capture: true,
		passive: true
	});
	return {
		surface,
		overlay,
		refresh: () => {
			view.dirty = true;
			engine$1.wake();
		},
		update: (next) => {
			current$1 = next;
			document.documentElement.style.setProperty("--dsu-lg-engine-shadow", shadowCss(next.liquidGlassShadow));
			view.dirty = true;
			engine$1.wake();
		},
		dispose: () => {
			disposed = true;
			if (scrollTimer !== null) window.clearTimeout(scrollTimer);
			window.removeEventListener("scroll", onScroll, { capture: true });
			ro.disconnect();
			io.disconnect();
			engine$1.remove(view);
			overlay.remove();
			element.removeAttribute(SURFACE_FLAG);
			if (wasStatic) element.style.position = "";
			element.style.isolation = "";
		}
	};
}
/**
* Mount/refresh/remove the WebGL lenses to match the current material.
* @param lg - the normalized material config.
* @returns true when at least one surface is rendered by the engine.
*/
function syncWebglGlass(lg) {
	if (typeof document === "undefined") return false;
	const engine$1 = getGlassEngine();
	if (engine$1 === null || !engineUsable) {
		stopWebglGlass();
		return false;
	}
	if (themeObserver === null) {
		themeObserver = new MutationObserver(() => {
			const dark = isDarkNow();
			if (dark === darkTheme) return;
			darkTheme = dark;
			for (const [, mount] of mounts) mount.refresh();
		});
		themeObserver.observe(document.body, {
			attributes: true,
			attributeFilter: ["data-ds-dark-theme"]
		});
	}
	const seen = new Set();
	const configChanged = lastConfig !== lg;
	for (const surface of LG_SURFACES) {
		if (!lg[surface.field]) continue;
		for (const selector of surface.sel) {
			let nodes;
			try {
				nodes = document.querySelectorAll(selector);
			} catch {
				continue;
			}
			for (const node of nodes) {
				if (!(node instanceof HTMLElement) || seen.has(node)) continue;
				seen.add(node);
				const existing = mounts.get(node);
				if (existing !== void 0) {
					const alive = existing.overlay.parentElement === node;
					if (existing.surface === surface && alive) {
						if (configChanged) existing.update(lg);
						continue;
					}
					existing.dispose();
					mounts.delete(node);
				}
				if (mounts.size >= MAX_SURFACES) continue;
				const mount = mountSurface(node, surface, lg);
				if (mount !== null) mounts.set(node, mount);
			}
		}
	}
	for (const [element, mount] of [...mounts]) {
		if (seen.has(element) && element.isConnected) continue;
		mount.dispose();
		mounts.delete(element);
	}
	const on = mounts.size > 0;
	if (on !== gateOn$1) {
		gateOn$1 = on;
		if (on) {
			document.documentElement.setAttribute(WEBGL_FLAG, "1");
			document.documentElement.style.setProperty("--dsu-lg-engine-shadow", shadowCss(lg.liquidGlassShadow));
			darkTheme = isDarkNow();
		} else {
			document.documentElement.removeAttribute(WEBGL_FLAG);
			document.documentElement.style.removeProperty("--dsu-lg-engine-shadow");
			darkTheme = null;
		}
	}
	lastConfig = lg;
	if (domObserver === null && typeof MutationObserver !== "undefined") {
		domObserver = new MutationObserver(() => {
			if (lastConfig === null || mounts.size === 0 || domRaf !== 0) return;
			domRaf = window.requestAnimationFrame(() => {
				domRaf = 0;
				if (lastConfig !== null) syncWebglGlass(lastConfig);
			});
		});
		domObserver.observe(document.body, {
			childList: true,
			subtree: true
		});
	}
	if (mounts.size > 0 && sweepTimer === null && typeof window !== "undefined") sweepTimer = window.setInterval(() => {
		if (lastConfig !== null) syncWebglGlass(lastConfig);
	}, 5e3);
	return on;
}
/** Remove every lens and the root gate (material off / not light glass / GPU lost). */
function stopWebglGlass() {
	if (typeof document === "undefined") return;
	for (const [, mount] of [...mounts]) mount.dispose();
	mounts.clear();
	if (sweepTimer !== null && typeof window !== "undefined") window.clearInterval(sweepTimer);
	sweepTimer = null;
	if (domRaf !== 0 && typeof window !== "undefined") window.cancelAnimationFrame(domRaf);
	domRaf = 0;
	domObserver?.disconnect();
	domObserver = null;
	lastConfig = null;
	themeObserver?.disconnect();
	themeObserver = null;
	darkTheme = null;
	gateOn$1 = false;
	document.documentElement.removeAttribute(WEBGL_FLAG);
	document.documentElement.style.removeProperty("--dsu-lg-engine-shadow");
	engineUsable = true;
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
const SVG_NS = "http://www.w3.org/2000/svg";
/** Set while a scroll gesture is in flight (see startLgScroll). */
const LG_SCROLL_FLAG = "data-dsu-lg-scrolling";
/** Longest side of a rasterised displacement map, in device-independent px.
* The map is stretched back to the surface by feImage, so its resolution only
* has to describe the edge band, not the surface (a 800×702 dialog used to
* rasterise 562k pixels on every refraction change). */
const LENS_MAP_MAX = 512;
/** How long after the last scroll event the material goes back to full cost. */
const LG_SCROLL_TAIL = 220;
/** Last applied (already normalized) material config; also drives live preview. */
let lgState = null;
/** Glass level from the last full theme config (light = WebGL reference glass). */
let lgGlassLevel = "frosted";
/** Debounce for the preset-only material transition (see flashLiquidPresetTransition). */
let lgAnimTimer = null;
/** The stylesheet: the shared material + rim/sheen layers (all gated). */
function liquidGlassCss() {
	const gate = (surface, extra = "") => surface.sel.map((sel) => `html[${LG_FLAG}='1']${extra}[data-dsu-lg-${surface.key}='1'] ${sel}`).join(",");
	const surfaceOf = (key) => LG_SURFACES.find((surface) => surface.key === key);
	const dialogSurface = surfaceOf("dialog");
	const menuSurface = surfaceOf("menu");
	const dialogGate = gate(dialogSurface);
	const menuGate = gate(menuSurface);
	const hostMaterialGate = `html[${LG_FLAG}='1'][data-dsu-lg-menu='1'] [${HOST_MATERIAL_ATTR}='1']`;
	const hostMaterialSheenGate = `html[${LG_FLAG}='1'][data-dsu-lg-sheen='1'][data-dsu-lg-menu='1'] [${HOST_MATERIAL_ATTR}='1']`;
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
	const pseudoAfter = [
		...pseudoParts.map((sel) => `${sel}::after`),
		`${hostMaterialGate}::after`,
		`${skinSel}::after`
	].join(",");
	const pseudoOf = (selectors, pseudo) => selectors.split(",").map((sel) => `${sel}${pseudo}`).join(",");
	const pseudoAfterRun = [...pseudoSurfaces.filter((surface) => surface.key !== "dialog").flatMap((surface) => gate(surface, `[data-dsu-lg-sheen='1']`).split(",")), hostMaterialSheenGate].map((sel) => `${sel}::after`).join(",");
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
	const ringMask = "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude";
	const shadow = "0 var(--dsu-lg-shadow-y, 0px) var(--dsu-lg-shadow-b, 0px) color-mix(in srgb, var(--dsu-lg-depth) calc(var(--dsu-lg-shadow-a, 0) * 100%), transparent)";
	const material = `background-color:color-mix(in srgb, var(--dsu-lg-surface) max(var(--dsu-lg-fill-floor, 0%), calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 100%)), transparent)!important;background-image:linear-gradient(180deg, color-mix(in srgb, white calc(var(--dsu-lg-face, 0) * 100%), transparent), transparent 60%),linear-gradient(180deg, color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 125%), transparent), color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 50%), transparent) 55%, color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 100%), transparent))!important;backdrop-filter:${backdrop}!important;-webkit-backdrop-filter:${backdrop}!important;box-shadow:var(--dsu-lg-shadow),inset 0 calc(var(--dsu-lg-rh) * -.5) var(--dsu-lg-rh) color-mix(in srgb, var(--dsu-lg-depth) calc(var(--dsu-lg-depth-a) * 100%), transparent)`;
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
	const scrolledMenuAfter = pseudoOf(`${scrolledMenu},${scrolledHostMaterial}`, "::after");
	return `@property --dsu-lg-fill{syntax:'<number>';inherits:true;initial-value:.1}
@property --dsu-lg-rim-a{syntax:'<number>';inherits:true;initial-value:.6}
@property --dsu-lg-sheen-a{syntax:'<number>';inherits:true;initial-value:.3}
html[${LG_FLAG}='1'] body{--dsu-lg-surface:var(--dsw-static-neutral-bluish-00);--dsu-lg-rim-color:var(--dsw-static-neutral-bluish-00);--dsu-lg-edge:var(--dsw-static-neutral-bluish-950);--dsu-lg-depth:var(--dsw-static-neutral-bluish-950);--dsu-lg-shadow:${shadow}}
html[${LG_FLAG}='1'] body[data-ds-dark-theme]{--dsu-lg-surface:var(--dsw-static-neutral-bluish-850);--dsu-lg-edge:var(--dsw-static-neutral-bluish-00);--dsu-lg-depth:var(--dsw-static-neutral-bluish-1000, black)}
${body}{${material}}
${layeredRules}
/* Light glass renders with the reference WebGL engine: its canvas carries the
   whole material (frosted body, bent rim, specular line, shadow), so the CSS
   material and its rim/sheen layers stand down on those surfaces. The rules
   stay gated by the engine flag, i.e. only while a lens is actually mounted
   (WebGL2 unavailable → the CSS material below keeps working). */
html[data-dsu-lg-engine='1'] [data-dsu-lg-gl-surface='1'][data-dsu-lg-gl-surface='1']{background:transparent!important;background-image:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:var(--dsu-lg-engine-shadow,none)!important;border-color:transparent!important;isolation:isolate}
html[data-dsu-lg-engine='1'] [data-dsu-lg-gl-surface='1'][data-dsu-lg-gl-surface='1']::before,
html[data-dsu-lg-engine='1'] [data-dsu-lg-gl-surface='1'][data-dsu-lg-gl-surface='1']::after{content:none!important}
/* Surface tiers: small menus read denser and lighter; the composer sits
   between the menu and the dialog. The shadow is no longer scaled per tier.
   Menus also carry a fill floor: they are text surfaces sitting right on top
   of page rows, and at 玻璃厚度 0..53 whatever is behind (an accent-filled
   slider track) reads through the body. The menu has no lens (fields.ts), so
   the only remaining backdrop effect is its blur. */
${dialogGate},${skinSel}{--dsu-lg-blur-mul:2;--dsu-lg-bright-mul:1.05;--dsu-lg-face:.06}
/* The dialog face sits on a dimmed dark page: the stock dark surface tint is
   itself gray, so a low-fill pane reads as a flat gray slab under the rim.
   A wider frost (2× the user's blur), a slight backdrop lift and a faint
   white top-face wash give the pane a frosted-glass read without turning it
   opaque; menus keep their own denser tier above. */
${menuGate},${hostMaterialGate}{--dsu-lg-fill-mul:1.6;--dsu-lg-blur-mul:2.4;--dsu-lg-face:.065;--dsu-lg-bright-mul:1.04;--dsu-lg-fill-floor:58%;/* A menu is a text surface sitting right on page rows. It used to keep a
   96% floor and a 3.5px blur, which read as a flat opaque slab with a rim
   (the same symptom the dialog plates had); a bright accent slider behind
   showed through as a blue band. At 58% floor + 2.4× blur (≈12px) + a top
   wash the backdrop melts into frosted colour instead of readable bands,
   and labels still hold on white/coloured strips. The host portals menus
   inside the settings dialog, so the dialog's inline lens variable is
   inherited by a card-sized element wearing the dialog-sized refraction
   lens — that bent the slider into a band along the rim. Gate it off here
   (the same knob the scroll gate uses); fields.ts marks menus lens:false. */
--dsu-lg-lens-gate:blur(0px)}
html[${LG_FLAG}='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']{--dsu-lg-fill-mul:1.25}
html[${LG_FLAG}='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']:focus-within{--dsu-lg-rim-boost:1.4}
/* Preset clicks fade the material values for 200ms; slider drags never get the
   attribute, so live previewing stays immediate. */
html[${LG_FLAG}='1'][data-dsu-lg-anim='1'] body{transition:--dsu-lg-fill .18s ease,--dsu-lg-rim-a .18s ease}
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
${pseudoAfter}{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;z-index:3;border:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:radial-gradient(90% 60% at 18% 6%, color-mix(in srgb, var(--dsu-lg-rim-color) calc(var(--dsu-lg-sheen-a) * 85%), transparent), transparent 68%),radial-gradient(80% 55% at 82% 94%, color-mix(in srgb, var(--dsu-lg-rim-color) calc(var(--dsu-lg-sheen-a) * 45%), transparent), transparent 66%);${ringMask};mix-blend-mode:plus-lighter;animation:dsuLgSheen var(--dsu-lg-sheen-dur) ease-in-out infinite alternate;animation-play-state:paused}
${pseudoAfterRun}{animation-play-state:running}
/* Overlay skin adoption (overlay-skin.ts): a mask that hosts an adopted
   panel gives its static role=dialog material back to the page, and opaque
   plates inside an adopted panel turn transparent so the glass face shows. */
${skinCancel}
${skinFlat}
${menuMaterialChild}
/* While a scroll gesture is in flight the dialog drops its refraction lens and
   freezes its sheen: scrolling turns the backdrop into new damage on every
   frame, and this is the one element whose filter chain (feImage + three
   displacement passes + blends) is measured per frame rather than once. A
   frame of the settings dialog costs ≈63ms of GPU time with the lens and the
   animated sheen, ≈11ms with both off; the edge band is not legible while the
   content moves anyway, and both come back ≈220ms after the wheel stops. */
${scrolledDialog},${scrolledSkin}{--dsu-lg-lens-gate:blur(0px)}
${scrolledDialog}::after,${scrolledSkin}::after{animation-play-state:paused!important}
/* A menu keeps its backdrop-filter while the page scrolls underneath, and the
   compositor freezes that snapshot until the gesture ends — the pre-scroll
   content (an accent slider) stayed painted inside the card, which reads as the
   page piercing it. The body is ~solid already, so dropping the filter for the
   duration of the gesture costs nothing visible. */
${scrolledMenu},${scrolledHostMaterial}{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
${scrolledMenuAfter}{animation-play-state:paused!important}
/* Press glow (the reference kit's GLOW): a soft light blooms at the press
   point of a control inside an enabled surface. The layer is fixed over the
   control's rect (clipped to its border radius) and removed when the
   animation ends (see pressLgGlow). Menu choices take the lighter, wider
   selection light (GLOW.select). */
.dsu-lg-glow{position:fixed;pointer-events:none;z-index:2147483000;overflow:hidden;border-radius:var(--dsu-lg-glow-r,12px);mix-blend-mode:screen}
.dsu-lg-glow i{position:absolute;left:var(--dsu-lg-glow-x,50%);top:var(--dsu-lg-glow-y,50%);width:var(--dsu-lg-glow-d,120px);height:var(--dsu-lg-glow-d,120px);margin:calc(var(--dsu-lg-glow-d,120px) / -2) 0 0 calc(var(--dsu-lg-glow-d,120px) / -2);border-radius:50%;background:radial-gradient(circle closest-side, rgb(255 255 255 / var(--dsu-lg-glow-a,.42)), rgb(255 255 255 / 0) 100%);animation:dsuLgGlow var(--dsu-lg-glow-t,.62s) cubic-bezier(.22,.9,.24,1) both}
@keyframes dsuLgGlow{0%{opacity:0;scale:.3}18%{opacity:1}42%{opacity:1}100%{opacity:0;scale:1.5}}
@keyframes dsuLgGlowFade{0%{opacity:0}20%{opacity:1}100%{opacity:0}}
/* Panel entrance (overlay-skin adoption): a one-shot rise, its attribute
   removed on animationend / timeout (see markSkinEnter). */
html[${LG_FLAG}='1'] [${SKIN_ATTR}='1'][${SKIN_ENTER_ATTR}='1']{animation:dsuLgRise .26s cubic-bezier(.2,.8,.2,1) both}
@keyframes dsuLgRise{from{opacity:0;translate:0 10px;scale:.985;filter:blur(6px)}}
@keyframes dsuLgRiseFade{from{opacity:0}}
@keyframes dsuLgSheen{from{background-position:0% 0%,100% 100%}to{background-position:18% 6%,82% 94%}}
@media (prefers-reduced-motion: reduce){${pseudoAfter}{animation:none}.dsu-lg-glow i{animation-name:dsuLgGlowFade}html[${LG_FLAG}='1'] [${SKIN_ATTR}='1'][${SKIN_ENTER_ATTR}='1']{animation-name:dsuLgRiseFade}}`;
}
const LG_CSS_START = "/* dsu-liquid-glass:start */";
const LG_CSS_END = "/* dsu-liquid-glass:end */";
const LG_HOST_STYLE = "style[data-plugin-css$=\"/custom.module.css\"]";
/** The material stylesheet, built once: it depends on nothing but the surface
* table, yet every settings-slider tick used to rebuild the whole ~6KB string. */
let lgCssCache = null;
const materialCss = () => lgCssCache ??= liquidGlassCss();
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
const LG_LENS_FIELDS = new Set([
	"liquidGlassRefractionHeight",
	"liquidGlassRefractionAmount",
	"liquidGlassDispersion",
	"liquidGlassDepth"
]);
const LG_SURFACE_FIELDS = new Set(LG_SURFACES.map((surface) => surface.field));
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
	const current$1 = tag.textContent ?? "";
	const start$1 = current$1.indexOf(LG_CSS_START);
	if (start$1 === -1 || current$1.indexOf(LG_CSS_END, start$1) === -1) tag.textContent = `${current$1}\n${block}`;
	else {
		const end = current$1.indexOf(LG_CSS_END, start$1) + LG_CSS_END.length;
		const next = current$1.slice(0, start$1) + block + current$1.slice(end);
		if (next !== current$1) tag.textContent = next;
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
	set("--dsu-lg-fill", String(lg.liquidGlassFill / 100));
	set("--dsu-lg-blur", `${lg.liquidGlassBlur}px`);
	set("--dsu-lg-sat", String(lg.liquidGlassSaturate / 100));
	set("--dsu-lg-bright", String(lg.liquidGlassBrightness / 100));
	set("--dsu-lg-rh", `${lg.liquidGlassRefractionHeight}px`);
	set("--dsu-lg-rim-a", String(Math.min(1, lg.liquidGlassRim / 100)));
	set("--dsu-lg-sheen-a", String(Math.min(1, lg.liquidGlassSheen / 100)));
	set("--dsu-lg-sheen-dur", `${lg.liquidGlassSheenSpeed}s`);
	set("--dsu-lg-radius", `${lg.liquidGlassRadius}px`);
	set("--dsu-lg-depth-a", lg.liquidGlassDepth ? ".22" : "0");
	set("--dsu-lg-shadow-y", `${Math.round(lg.liquidGlassShadow / 15)}px`);
	set("--dsu-lg-shadow-b", `${Math.round(lg.liquidGlassShadow * .4)}px`);
	set("--dsu-lg-shadow-a", lg.liquidGlassShadow > 0 ? (lg.liquidGlassShadow * .0017).toFixed(3) : "0");
}
/** Apply the material to the document. */
function applyLiquidGlass(config) {
	if (typeof document === "undefined") return;
	if (typeof config?.glass === "string") lgGlassLevel = config.glass;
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
	const sheenOn = lg.liquidGlassSheen > 0;
	if (sheenOn !== (root.getAttribute("data-dsu-lg-sheen") === "1")) if (sheenOn) root.setAttribute("data-dsu-lg-sheen", "1");
	else root.removeAttribute("data-dsu-lg-sheen");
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
	const factor = Math.min(100, Math.max(0, 100 - lg.liquidGlassBase)) / 100;
	const alphaOf = (percent) => `${Math.round(Math.min(100, Math.max(0, percent ?? 100)) * factor)}%`;
	const setAlpha = (name, value) => {
		if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
	};
	setAlpha("--dsu-surface-alpha", alphaOf(config?.surfaceOpacity));
	setAlpha("--dsu-dark-alpha", alphaOf(config?.darkSurfaceOpacity ?? config?.surfaceOpacity));
	setAlpha("--dsu-sidebar-alpha", alphaOf(config?.sidebarOpacity));
	setAlpha("--dsu-chat-alpha", alphaOf(config?.chatSurfaceOpacity));
	setAlpha("--dsu-input-alpha", alphaOf(config?.inputOpacity));
	const webgl = lgGlassLevel === "light" && syncWebglGlass(lg);
	if (!webgl) {
		if (lgGlassLevel !== "light") stopWebglGlass();
		if (lg.liquidGlassRefractionAmount > 0 && lg.liquidGlassRefractionHeight > 0) {
			startLiquidLens();
			if (lgLensPrimed) scheduleLgSweep();
			else {
				lgLensPrimed = true;
				sweepLiquidLens(lgState);
			}
		} else stopLiquidLens();
	} else stopLiquidLens();
}
/** Preview one field without persisting it (settings panel live drag).
* Numeric knobs take a fast path that only writes the CSS variables they
* move; the full apply (stylesheet scan, overlay sweep, alpha/WebGL sync)
* runs only for structural changes or on the WebGL glass level. */
function previewLiquidGlass(field, value) {
	if (lgState === null) return;
	const next = normalizeLiquidGlass({
		...lgState,
		[field]: value
	});
	const structural = field === "liquidGlassEnabled" || LG_SURFACE_FIELDS.has(field);
	if (structural || lgGlassLevel === "light" || typeof document === "undefined") {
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
	if (field === "liquidGlassSheen") {
		const sheenOn = next.liquidGlassSheen > 0;
		if (sheenOn !== (root.getAttribute("data-dsu-lg-sheen") === "1")) if (sheenOn) root.setAttribute("data-dsu-lg-sheen", "1");
		else root.removeAttribute("data-dsu-lg-sheen");
	}
	writeLiquidVars(root, next);
	if (field === "liquidGlassBase") {
		const factor = Math.min(100, Math.max(0, 100 - next.liquidGlassBase)) / 100;
		const alpha = `${Math.round(factor * 100)}%`;
		for (const name of [
			"--dsu-surface-alpha",
			"--dsu-dark-alpha",
			"--dsu-sidebar-alpha",
			"--dsu-chat-alpha",
			"--dsu-input-alpha"
		]) if (root.style.getPropertyValue(name) !== alpha) root.style.setProperty(name, alpha);
	}
	if (LG_LENS_FIELDS.has(field)) if (next.liquidGlassRefractionAmount > 0 && next.liquidGlassRefractionHeight > 0) {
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
	root.removeAttribute("data-dsu-lg-sheen");
	root.removeAttribute("data-dsu-lg-anim");
	root.removeAttribute(LG_SCROLL_FLAG);
	if (lgAnimTimer !== null && typeof window !== "undefined") window.clearTimeout(lgAnimTimer);
	lgAnimTimer = null;
	if (lgSkinRaf !== 0 && typeof window !== "undefined") window.cancelAnimationFrame(lgSkinRaf);
	lgSkinRaf = 0;
	lgSkinPrimed = false;
	lgHostPrimed = false;
	lgStyleReady = false;
	if (lgPointerRaf !== 0 && typeof window !== "undefined") window.cancelAnimationFrame(lgPointerRaf);
	lgPointerRaf = 0;
	for (const surface of LG_SURFACES) root.removeAttribute(`data-dsu-lg-${surface.key}`);
	stopOverlaySkin();
	stopHostMaterial();
	stopLgPointer();
	stopLgScroll();
	stopLiquidLens();
	stopWebglGlass();
	lgState = null;
}
/** Fade the material values while one preset bundle lands. Slider drags go
* through previewLiquidGlass and never turn this on, so dragging stays
* immediate instead of queueing 180ms transitions. */
function flashLiquidPresetTransition() {
	if (typeof document === "undefined" || typeof window === "undefined") return;
	document.documentElement.setAttribute("data-dsu-lg-anim", "1");
	if (lgAnimTimer !== null) window.clearTimeout(lgAnimTimer);
	lgAnimTimer = window.setTimeout(() => {
		lgAnimTimer = null;
		document.documentElement.removeAttribute("data-dsu-lg-anim");
	}, 200);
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
* Rasterise the displacement maps for one rounded rectangle: R = x offset,
* G = y offset, 128 = neutral, alpha opaque (a map with a translucent alpha
* loses channel precision on its way through the filter, so one map carries
* one vector). Five details follow the library's shader and are what make
* the edge read as a folded lens rather than a smear: the profile is
* `circleMap(x) = 1 - sqrt(1 - x²)` (infinite slope at the border), the
* normal is the SDF gradient of the rounded rect with an inflated corner
* radius, `dome` folds the radial direction into that normal (the depth
* effect), the offsets point inward (the caller negates the displacement
* scale), so the band samples backdrop that lies inside the border box
* instead of the clamped pixels beyond it, and the dispersion scales with
* `(x·y)/(hx·hy)` — zero on the axes, whole in the corners — which is where
* the library's fringes live.
*
* `ratio` is dispersion ÷ refraction. Zero yields the plain map alone.
* Otherwise the plain map carries the green field and the red map the red
* one, both divided by 1 + ratio so the widest field still fits a channel;
* blue is 2·green − red and is derived from the two in the filter.
*/
function buildLensMaps(width, height, radius, band, dome, ratio) {
	const cw = Math.max(2, Math.round(width));
	const ch = Math.max(2, Math.round(height));
	const cacheKey = `${cw}x${ch}:${radius.toFixed(2)}:${band.toFixed(2)}:${dome ? "D" : "N"}:${ratio.toFixed(3)}`;
	const cached = lgLensMapCache.get(cacheKey);
	if (cached !== void 0) {
		lgLensMapCache.delete(cacheKey);
		lgLensMapCache.set(cacheKey, cached);
		return cached;
	}
	const raster = () => {
		const canvas = document.createElement("canvas");
		canvas.width = cw;
		canvas.height = ch;
		return [canvas, canvas.getContext("2d")?.createImageData(cw, ch) ?? null];
	};
	const split = ratio > 0;
	const [plainCanvas, plainRaster] = raster();
	const redPair = split ? raster() : null;
	if (plainRaster === null || redPair !== null && redPair[1] === null) return {
		plain: "",
		red: ""
	};
	const plain = plainRaster.data;
	const red = redPair !== null && redPair[1] !== null ? redPair[1].data : plain;
	const r = Math.max(0, Math.min(radius, cw / 2, ch / 2));
	const halfW = cw / 2;
	const halfH = ch / 2;
	const bandPx = Math.max(1, Math.min(band, Math.min(cw, ch) / 2));
	const gr = Math.min(r * 1.5, Math.min(halfW, halfH));
	const span = 1 + ratio;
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
			red[i] = 128;
			red[i + 1] = 128;
			red[i + 2] = 128;
			red[i + 3] = 255;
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
			if (dome) {
				const radial = Math.hypot(cx, cy) || 1;
				nx += cx / radial;
				ny += cy / radial;
			}
			const finalLength = Math.hypot(nx, ny) || 1;
			nx /= finalLength;
			ny /= finalLength;
			plain[i] = channel(nx * t / span);
			plain[i + 1] = channel(ny * t / span);
			if (split) {
				const spread = t * Math.max(0, 1 + ratio * (cx * cy / (halfW * halfH))) / span;
				red[i] = channel(nx * spread);
				red[i + 1] = channel(ny * spread);
			}
		}
	}
	const encode = (canvas, image) => {
		canvas.getContext("2d")?.putImageData(image, 0, 0);
		return canvas.toDataURL("image/png");
	};
	const result = {
		plain: encode(plainCanvas, plainRaster),
		red: redPair !== null && redPair[1] !== null ? encode(redPair[0], redPair[1]) : ""
	};
	if (result.plain !== "") {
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
	const band = lg.liquidGlassRefractionHeight;
	const amount = lg.liquidGlassRefractionAmount;
	const dispersion = lg.liquidGlassDispersion;
	const dome = lg.liquidGlassDepth;
	const signature = `${Math.round(rect.width)}x${Math.round(rect.height)}r${Math.round(radius)}b${band}a${amount}d${dispersion}${dome ? "D" : ""}`;
	if (lgLensSignatures.get(el) === signature) return;
	lgLensSignatures.set(el, signature);
	const rasterScale = Math.min(1, LENS_MAP_MAX / Math.max(rect.width, rect.height));
	const maps = buildLensMaps(rect.width * rasterScale, rect.height * rasterScale, radius * rasterScale, band * rasterScale, dome, amount > 0 ? dispersion / amount : 0);
	if (maps.plain === "") return;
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
	const scale = -(amount + dispersion) * 2;
	const image = (href, result) => `<feImage href="${href}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="${result}"/>`;
	const bend = (map, result) => `<feDisplacementMap in="SourceGraphic" in2="${map}" scale="${scale.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="${result}"/>`;
	filter.innerHTML = dispersion > 0 ? `${image(maps.plain, "mg")}${image(maps.red, "mr")}<feComposite in="mg" in2="mr" operator="arithmetic" k1="0" k2="2" k3="-1" k4="0" result="mb"/>${bend("mr", "dr")}${bend("mg", "dg")}${bend("mb", "db")}<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/><feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/><feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/><feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>` : `${image(maps.plain, "map")}<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale.toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/>`;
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
let lgPointerBound = false;
/** Pending drag offset, written once per frame (pointermove fires faster than the display refreshes). */
let lgPointerRaf = 0;
let lgPointerDX = 0;
let lgPointerDY = 0;
function cancelLgPointerFrame() {
	if (lgPointerRaf !== 0 && typeof window !== "undefined") window.cancelAnimationFrame(lgPointerRaf);
	lgPointerRaf = 0;
	lgPointerDX = 0;
	lgPointerDY = 0;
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
/**
* Flag a scroll gesture for `LG_SCROLL_TAIL` ms after its last event. The
* stylesheet answers by dropping the dialog's refraction lens and freezing its
* sheen — the two things that turn "new backdrop damage" into a 60ms frame.
* Scroll events do not bubble, so this is a capture-phase listener on the
* document (any scroller in the shell counts).
*/
function noteLgScroll() {
	if (lgState === null || typeof document === "undefined" || typeof window === "undefined") return;
	const root = document.documentElement;
	if (root.getAttribute(LG_FLAG) !== "1") return;
	if (root.getAttribute(LG_SCROLL_FLAG) !== "1") root.setAttribute(LG_SCROLL_FLAG, "1");
	if (lgScrollTimer !== null) window.clearTimeout(lgScrollTimer);
	lgScrollTimer = window.setTimeout(() => {
		lgScrollTimer = null;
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
	if (!lgScrollBound) return;
	lgScrollBound = false;
	document.removeEventListener("scroll", noteLgScroll, { capture: true });
}

//#endregion
//#region src/client/color.ts
/**
* Pure color math for the wallpaper auto-accent feature (Material-You style).
* DOM-free so it is unit-testable: feed it RGBA pixel data, get a hex color.
*
* Strategy: bucket pixels by hue, ignore washed-out samples (near-white,
* near-black, low saturation), score each bucket by saturation-weighted
* population, and average the winning bucket's RGB into a hex color.
*/
/** Number of hue buckets around the wheel. */
const HUE_BUCKETS = 24;
/** Ignore pixels this close to white, black, or neutral gray. */
const MIN_SATURATION = .18;
const MIN_LIGHTNESS = .14;
const MAX_LIGHTNESS = .86;
const rgbToHsl = (r, g, b) => {
	const rf = r / 255;
	const gf = g / 255;
	const bf = b / 255;
	const max = Math.max(rf, gf, bf);
	const min = Math.min(rf, gf, bf);
	const l = (max + min) / 2;
	if (max === min) return {
		h: 0,
		s: 0,
		l
	};
	const d = max - min;
	const s = l > .5 ? d / (2 - max - min) : d / (max + min);
	let h = 0;
	if (max === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) / 6;
	else if (max === gf) h = ((bf - rf) / d + 2) / 6;
	else h = ((rf - gf) / d + 4) / 6;
	return {
		h,
		s,
		l
	};
};
/** Format an RGB triple as '#rrggbb'. */
const rgbToHex = (r, g, b) => {
	const hex = (n) => Math.round(n).toString(16).padStart(2, "0");
	return `#${hex(r)}${hex(g)}${hex(b)}`;
};
/** Parse a '#rrggbb' (or '#rgb') hex color into an RGB triple. */
const hexToRgb$1 = (hex) => {
	const match = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim());
	if (match === null) return null;
	const group = match[1] ?? "";
	const text = group.length === 3 ? group.split("").map((c) => c + c).join("") : group;
	const value = Number.parseInt(text, 16);
	return {
		r: value >> 16 & 255,
		g: value >> 8 & 255,
		b: value & 255
	};
};
/** Format an HSL triple as '#rrggbb'. */
const hslToHex = (h, s, l) => {
	const f = (n) => {
		const k = (n + h * 12) % 12;
		const a = s * Math.min(l, 1 - l);
		return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
	};
	return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
};
/**
* Derive a harmonious accent palette from one hex color (Material-You style):
* the base, two analogous neighbors, the complementary, two triadic partners,
* and one darkened tint — seven swatches the appearance page offers as
* one-click accent alternatives. Pure and DOM-free.
* @param hex - a '#rrggbb' accent color.
* @returns '#rrggbb' swatches (the base first); an invalid hex yields [].
*/ function harmonySwatches(hex) {
	const rgb = hexToRgb$1(hex);
	if (rgb === null) return [];
	const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
	if (s === 0) return [rgbToHex(rgb.r, rgb.g, rgb.b)];
	const hue = h * 360;
	const wrap = (deg) => (deg % 360 + 360) % 360;
	const at = (deg, sat, light) => hslToHex(wrap(deg) / 360, sat, light);
	return [
		rgbToHex(rgb.r, rgb.g, rgb.b),
		at(hue + 30, s, l),
		at(hue - 30, s, l),
		at(hue + 180, s, l),
		at(hue + 120, s, l),
		at(hue - 120, s, l),
		at(hue, Math.min(1, s * 1.1), Math.max(.12, l * .62))
	];
}
/**
* Extract the dominant saturated color from RGBA pixel data (as produced by
* canvas getImageData). Returns null when no usable color is found.
* @param data - RGBA byte quadruples.
* @returns '#rrggbb' or null.
*/
function dominantColorFromRgba(data) {
	const buckets = new Array(HUE_BUCKETS);
	for (let i = 0; i + 3 < data.length; i += 4) {
		const a = data[i + 3];
		if (a === void 0 || a < 125) continue;
		const r = data[i] ?? 0;
		const g = data[i + 1] ?? 0;
		const b = data[i + 2] ?? 0;
		const { h, s, l } = rgbToHsl(r, g, b);
		if (s < MIN_SATURATION || l < MIN_LIGHTNESS || l > MAX_LIGHTNESS) continue;
		const index = Math.min(HUE_BUCKETS - 1, Math.floor(h * HUE_BUCKETS));
		const bucket = buckets[index] ??= {
			count: 0,
			satSum: 0,
			r: 0,
			g: 0,
			b: 0
		};
		bucket.count += 1;
		bucket.satSum += s;
		bucket.r += r;
		bucket.g += g;
		bucket.b += b;
	}
	let best;
	let bestScore = 0;
	for (const bucket of buckets) {
		if (bucket === void 0 || bucket.count === 0) continue;
		const score = bucket.count * (bucket.satSum / bucket.count);
		if (score > bestScore) {
			bestScore = score;
			best = bucket;
		}
	}
	if (best === void 0) return null;
	return rgbToHex(best.r / best.count, best.g / best.count, best.b / best.count);
}
/** A curated set of muted hues (degrees) for the "随机灵感" button — warm to
* cool, all low-key enough to read as 高级 rather than neon. */
const INSPIRATION_HUES = [
	0,
	10,
	20,
	32,
	46,
	62,
	82,
	104,
	124,
	148,
	172,
	196,
	220,
	244,
	264,
	286,
	306,
	328
];
const pick = (rng, options) => options[Math.min(options.length - 1, Math.floor(rng() * options.length))] ?? options[0] ?? void 0;
const between = (rng, lo, hi) => lo + rng() * (hi - lo);
/**
* Generate one harmonious "random inspiration" theme from the color palette
* algorithm: a muted accent sampled from a curated hue pool, a gradient built
* from the accent + its analogous neighbor + a neutral end, and a coherent
* glass/opacity/scrim recipe. Pure and DOM-free; the RNG is injectable so the
* output is deterministic in tests.
* @param rng - random source (default Math.random).
* @returns a partial theme config (wallpaper cleared; fonts untouched).
*/
function randomInspirationConfig(rng = Math.random) {
	const hue = pick(rng, INSPIRATION_HUES) + between(rng, -6, 6);
	const sat = between(rng, .3, .46);
	const light = between(rng, .52, .64);
	const dark = rng() < .35;
	const accent = hslToHex(hue / 360, sat, light);
	const accentRgb = hexToRgb$1(accent) ?? {
		r: 128,
		g: 128,
		b: 128
	};
	const mid = hslToHex((hue + 16) % 360 / 360, Math.min(.9, sat * .75), Math.min(.92, light * .8 + .28));
	const midRgb = hexToRgb$1(mid) ?? accentRgb;
	const end = hexToRgb$1(dark ? hslToHex(0, 0, .07) : hslToHex(0, 0, .97)) ?? accentRgb;
	const gradient = dark ? `linear-gradient(160deg, rgb(${accentRgb.r} ${accentRgb.g} ${accentRgb.b} / 0.38) 0%, rgb(${midRgb.r} ${midRgb.g} ${midRgb.b} / 0.34) 55%, rgb(${end.r} ${end.g} ${end.b} / 0.52) 100%)` : `linear-gradient(160deg, rgb(${accentRgb.r} ${accentRgb.g} ${accentRgb.b} / 0.42) 0%, rgb(${midRgb.r} ${midRgb.g} ${midRgb.b} / 0.26) 55%, rgb(${end.r} ${end.g} ${end.b} / 0.32) 100%)`;
	const surface = Math.round(between(rng, 30, 46));
	const glass = pick(rng, [
		"light",
		"frosted",
		"mica"
	]);
	const radius = pick(rng, ["md", "lg"]);
	const shadow = pick(rng, ["soft", "medium"]);
	return {
		wallpaper: "",
		glass,
		accent,
		autoAccent: false,
		surfaceOpacity: surface,
		sidebarOpacity: surface,
		chatSurfaceOpacity: Math.min(100, surface + 22),
		inputOpacity: Math.min(100, surface + 28),
		codeBlockOpacity: Math.min(100, surface + 12),
		darkSurfaceOpacity: surface,
		gradient,
		darkScrim: dark ? Math.round(between(rng, 26, 40)) : Math.round(between(rng, 10, 24)),
		fontFamily: "",
		codeFontFamily: "",
		fontScale: 1,
		scrollbarAccent: rng() < .7,
		vignette: dark,
		cornerRadius: radius,
		surfaceShadow: shadow,
		focusGlow: rng() < .6 ? "on" : "inherit",
		wallpaperTone: "inherit",
		darkAccent: dark ? accent : ""
	};
}

//#endregion
//#region src/client/apply.ts
const CUSTOM_STYLE_ID = "dsh-ui-custom-css";
/** Box-shadow string per surface-shadow level ('inherit' is handled by the caller). */
const SURFACE_SHADOW_CSS = Object.fromEntries(Object.entries(SURFACE_SHADOW_RECIPE).map(([level, recipe]) => [level, surfaceShadowCss(recipe)]));
/** Escapes a wallpaper string for embedding inside `url("…")`. */
const escapeUrl$1 = (text) => text.replaceAll("\"", "\\\"");
/**
* Load the wallpaper into an offscreen canvas and extract its dominant
* saturated color (Material-You style). Resolves null on any failure —
* CORS-tainted canvases, decode errors, missing 2D context.
* @param url - the wallpaper URL.
* @returns '#rrggbb' or null.
*/
async function extractWallpaperAccent(url) {
	try {
		const image = new Image();
		image.crossOrigin = "anonymous";
		await new Promise((resolve, reject) => {
			image.onload = () => resolve();
			image.onerror = () => reject(new Error("wallpaper decode failed"));
			image.src = url;
		});
		const size = 64;
		const canvas = document.createElement("canvas");
		canvas.width = size;
		canvas.height = size;
		const context = canvas.getContext("2d", { willReadFrequently: true });
		if (context === null) return null;
		context.drawImage(image, 0, 0, size, size);
		const pixels = context.getImageData(0, 0, size, size).data;
		return dominantColorFromRgba(pixels);
	} catch {
		return null;
	}
}
/**
* True when the normalized config overrides nothing — the exact stock look.
* The applier drops the theme gate then, so an unconfigured profile is
* byte-for-byte identical to the stock UI (the "zero changes out of the box"
* contract). Every knob the user turns (including a gradient-only theme with
* no wallpaper) makes the config non-neutral and activates the theme.
* Derived from DEFAULTS so a default-value change can never silently flip the
* gate; darkSurfaceOpacity derives from surfaceOpacity, so 100 is the neutral.
*/
const isNeutralConfig = (config) => config.wallpaper === DEFAULTS.wallpaper && config.gradient === DEFAULTS.gradient && config.accent === DEFAULTS.accent && config.autoAccent === DEFAULTS.autoAccent && config.glass === DEFAULTS.glass && config.surfaceOpacity === DEFAULTS.surfaceOpacity && config.sidebarOpacity === DEFAULTS.sidebarOpacity && config.chatSurfaceOpacity === DEFAULTS.chatSurfaceOpacity && config.inputOpacity === DEFAULTS.inputOpacity && config.codeBlockOpacity === DEFAULTS.codeBlockOpacity && config.darkSurfaceOpacity === 100 && config.darkScrim === DEFAULTS.darkScrim && config.fontFamily === DEFAULTS.fontFamily && config.codeFontFamily === DEFAULTS.codeFontFamily && config.fontScale === DEFAULTS.fontScale && config.scrollbarAccent === DEFAULTS.scrollbarAccent && config.vignette === DEFAULTS.vignette && config.cornerRadius === DEFAULTS.cornerRadius && config.surfaceShadow === DEFAULTS.surfaceShadow && config.focusGlow === DEFAULTS.focusGlow && config.wallpaperTone === DEFAULTS.wallpaperTone && config.darkAccent === DEFAULTS.darkAccent && config.customCss === DEFAULTS.customCss && Object.keys(config.customVars).length === 0 && config.liquidGlassEnabled === DEFAULTS.liquidGlassEnabled;
/** Wallpaper accent extraction memo: the same URL decodes and samples once,
* not on every applyConfig tick (the appearance preview applies per edit). */
const accentCache = new Map();
function cachedWallpaperAccent(url) {
	let pending = accentCache.get(url);
	if (pending === void 0) {
		pending = extractWallpaperAccent(url);
		accentCache.set(url, pending);
	}
	return pending;
}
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
		if (root.style.getPropertyValue(name) === value) return;
		root.style.setProperty(name, value);
	};
	const remove = (name) => {
		if (root.style.getPropertyValue(name) === "") return;
		root.style.removeProperty(name);
	};
	const wallpaper = cleanString(config.wallpaper, "");
	if (wallpaper === "") remove("--dsu-wallpaper");
	else set("--dsu-wallpaper", `url("${escapeUrl$1(wallpaper)}")`);
	set("--dsu-blur", `${clampNumber(config.wallpaperBlur, 0, 60, 14)}px`);
	set("--dsu-saturate", String(GLASS_LEVELS$1[config.glass]?.saturate ?? 1.25));
	set("--dsu-accent", cleanString(config.accent, "#4176e6"));
	set("--dsu-surface-alpha", `${clampNumber(config.surfaceOpacity, 0, 100, 50)}%`);
	set("--dsu-sidebar-alpha", `${clampNumber(config.sidebarOpacity, 0, 100, 50)}%`);
	set("--dsu-chat-alpha", `${clampNumber(config.chatSurfaceOpacity, 0, 100, 80)}%`);
	set("--dsu-input-alpha", `${clampNumber(config.inputOpacity, 0, 100, 82)}%`);
	set("--dsu-code-alpha", `${clampNumber(config.codeBlockOpacity, 0, 100, 45)}%`);
	set("--dsu-dark-alpha", `${clampNumber(config.darkSurfaceOpacity, 0, 100, config.surfaceOpacity)}%`);
	set("--dsu-scrim", `rgb(15 17 21 / ${clampNumber(config.darkScrim, 0, 100, 22) / 100})`);
	set("--dsu-gradient", config.gradient !== "" ? config.gradient : "none");
	const font = cleanString(config.fontFamily, "");
	if (font !== "") set("--dsu-font", font);
	else remove("--dsu-font");
	const codeFont = cleanString(config.codeFontFamily, "");
	if (codeFont !== "") set("--dsu-code-font", codeFont);
	else remove("--dsu-code-font");
	if (config.fontScale !== 1) set("--dsu-font-scale", `${clampNumber(config.fontScale, .9, 1.1, 1)}`);
	else remove("--dsu-font-scale");
	set("--dsu-scrollbar", config.scrollbarAccent ? "1" : "0");
	set("--dsu-vignette", config.vignette ? "1" : "0");
	if (config.cornerRadius !== "inherit") set("--dsu-radius", `${CORNER_RADIUS_PX[config.cornerRadius] ?? 10}px`);
	else remove("--dsu-radius");
	if (config.surfaceShadow !== "inherit") set("--dsu-shadow", SURFACE_SHADOW_CSS[config.surfaceShadow] ?? "none");
	else remove("--dsu-shadow");
	set("--dsu-focus-glow", config.focusGlow === "on" ? "1" : "0");
	if (config.wallpaperTone !== "inherit") set("--dsu-tone", WALLPAPER_TONE_CSS[config.wallpaperTone] ?? "none");
	else remove("--dsu-tone");
	const darkAccent = cleanString(config.darkAccent, "");
	if (darkAccent !== "") set("--dsu-dark-accent", darkAccent);
	else remove("--dsu-dark-accent");
	if (config.autoAccent && wallpaper !== "") cachedWallpaperAccent(wallpaper).then((color) => {
		if (color !== null) set("--dsu-accent", color);
	});
	for (const [key, value] of Object.entries(config.customVars)) if (value === "") remove(key);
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
const listeners$1 = new Set();
let timer;
let visibilityBound = false;
function onVisibilityChange() {
	if (typeof document !== "undefined" && !document.hidden) tick();
}
function tick() {
	if (typeof document !== "undefined" && document.hidden) return;
	for (const listener of [...listeners$1]) try {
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
	listeners$1.add(listener);
	start();
	return () => {
		listeners$1.delete(listener);
		if (listeners$1.size === 0) stop();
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
function themeOf$1(el) {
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
		const strength = themeOf$1(v.canvas) === "dark" ? LIGHT.strengthDark : LIGHT.strength;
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
		const theme = themeOf$1(v.canvas);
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
		const cos$1 = Math.cos(wd * dt);
		const sin$1 = Math.sin(wd * dt);
		const x = (d * cos$1 + b * sin$1) * e;
		s.x = target + x;
		s.v = e * wd * (b * cos$1 - d * sin$1) - zeta * omega * x;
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
	const css$22 = getComputedStyle(parent);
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
	const parentPositioned = css$22.position === "static";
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
	const css$22 = getComputedStyle(parent);
	const borderLeft = parseFloat(css$22.borderLeftWidth) || 0;
	const borderTop = parseFloat(css$22.borderTopWidth) || 0;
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
	const css$22 = getComputedStyle(parent);
	const borderLeft = parseFloat(css$22.borderLeftWidth) || 0;
	const borderTop = parseFloat(css$22.borderTopWidth) || 0;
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
	const current$1 = index >= 0 ? inst.rows[index] : void 0;
	const empty = current$1 === void 0 || current$1.value === "" && placeholder !== "" && current$1.label === placeholder;
	const text = empty ? placeholder : current$1?.label ?? "";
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
	const css$22 = getComputedStyle(parent);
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
	const parentPositioned = css$22.position === "static";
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
/** 黛青 — ink-teal jade, quiet and deep. */
const INK_TEAL = {
	id: "ink-teal",
	nameKey: "preset.ink-teal.name",
	descriptionKey: "preset.ink-teal.desc",
	config: {
		wallpaper: "",
		glass: "light",
		accent: "#1e8f7e",
		autoAccent: false,
		surfaceOpacity: 40,
		sidebarOpacity: 40,
		chatSurfaceOpacity: 64,
		inputOpacity: 70,
		codeBlockOpacity: 50,
		darkSurfaceOpacity: 40,
		gradient: "linear-gradient(160deg, rgb(30 143 126 / 0.42) 0%, rgb(103 197 178 / 0.26) 55%, rgb(243 250 247 / 0.34) 100%)",
		darkScrim: 18,
		fontFamily: "",
		scrollbarAccent: true,
		vignette: false,
		cornerRadius: "lg",
		surfaceShadow: "soft",
		focusGlow: "on",
		wallpaperTone: "inherit",
		darkAccent: ""
	}
};
/** 黛蓝 — deep ink blue, restrained. */
const INK_BLUE = {
	id: "ink-blue",
	nameKey: "preset.ink-blue.name",
	descriptionKey: "preset.ink-blue.desc",
	config: {
		wallpaper: "",
		glass: "light",
		accent: "#3f63d8",
		autoAccent: false,
		surfaceOpacity: 38,
		sidebarOpacity: 38,
		chatSurfaceOpacity: 62,
		inputOpacity: 68,
		codeBlockOpacity: 48,
		darkSurfaceOpacity: 38,
		gradient: "linear-gradient(160deg, rgb(63 99 216 / 0.40) 0%, rgb(129 158 233 / 0.24) 55%, rgb(246 248 253 / 0.34) 100%)",
		darkScrim: 18,
		fontFamily: "",
		scrollbarAccent: true,
		vignette: false,
		cornerRadius: "md",
		surfaceShadow: "soft",
		focusGlow: "on",
		wallpaperTone: "inherit",
		darkAccent: ""
	}
};
/** 藕荷 — dusty lotus rose, warm and gentle. */
const DUSTY_ROSE = {
	id: "dusty-rose",
	nameKey: "preset.dusty-rose.name",
	descriptionKey: "preset.dusty-rose.desc",
	config: {
		wallpaper: "",
		glass: "light",
		accent: "#c2788f",
		autoAccent: false,
		surfaceOpacity: 42,
		sidebarOpacity: 42,
		chatSurfaceOpacity: 66,
		inputOpacity: 70,
		codeBlockOpacity: 52,
		darkSurfaceOpacity: 42,
		gradient: "linear-gradient(160deg, rgb(194 120 143 / 0.36) 0%, rgb(224 168 186 / 0.22) 55%, rgb(252 246 248 / 0.32) 100%)",
		darkScrim: 16,
		fontFamily: "",
		scrollbarAccent: true,
		vignette: false,
		cornerRadius: "md",
		surfaceShadow: "soft",
		focusGlow: "inherit",
		wallpaperTone: "inherit",
		darkAccent: ""
	}
};
/** 杏金 — apricot gold, understated warmth. */
const APRICOT_GOLD = {
	id: "apricot-gold",
	nameKey: "preset.apricot-gold.name",
	descriptionKey: "preset.apricot-gold.desc",
	config: {
		wallpaper: "",
		glass: "light",
		accent: "#c0863c",
		autoAccent: false,
		surfaceOpacity: 42,
		sidebarOpacity: 42,
		chatSurfaceOpacity: 66,
		inputOpacity: 72,
		codeBlockOpacity: 52,
		darkSurfaceOpacity: 42,
		gradient: "linear-gradient(160deg, rgb(192 134 60 / 0.36) 0%, rgb(224 184 122 / 0.22) 55%, rgb(250 246 238 / 0.32) 100%)",
		darkScrim: 16,
		fontFamily: "",
		scrollbarAccent: true,
		vignette: false,
		cornerRadius: "md",
		surfaceShadow: "soft",
		focusGlow: "inherit",
		wallpaperTone: "inherit",
		darkAccent: ""
	}
};
/** 雾灰 — cool slate mist, calm and quiet. */
const MIST_GRAY = {
	id: "mist-gray",
	nameKey: "preset.mist-gray.name",
	descriptionKey: "preset.mist-gray.desc",
	config: {
		wallpaper: "",
		glass: "frosted",
		accent: "#64728e",
		autoAccent: false,
		surfaceOpacity: 30,
		sidebarOpacity: 30,
		chatSurfaceOpacity: 52,
		inputOpacity: 60,
		codeBlockOpacity: 40,
		darkSurfaceOpacity: 30,
		gradient: "linear-gradient(160deg, rgb(100 114 142 / 0.34) 0%, rgb(44 52 72 / 0.38) 55%, rgb(16 19 27 / 0.48) 100%)",
		darkScrim: 26,
		fontFamily: "",
		scrollbarAccent: false,
		vignette: true,
		cornerRadius: "md",
		surfaceShadow: "medium",
		focusGlow: "inherit",
		wallpaperTone: "inherit",
		darkAccent: ""
	}
};
/** 墨紫 — ink violet, quiet mystery for dark mode. */
const INK_VIOLET = {
	id: "ink-violet",
	nameKey: "preset.ink-violet.name",
	descriptionKey: "preset.ink-violet.desc",
	config: {
		wallpaper: "",
		glass: "frosted",
		accent: "#8268c4",
		autoAccent: false,
		surfaceOpacity: 28,
		sidebarOpacity: 28,
		chatSurfaceOpacity: 50,
		inputOpacity: 60,
		codeBlockOpacity: 40,
		darkSurfaceOpacity: 28,
		gradient: "linear-gradient(160deg, rgb(130 104 196 / 0.36) 0%, rgb(76 62 122 / 0.42) 55%, rgb(22 18 38 / 0.52) 100%)",
		darkScrim: 30,
		fontFamily: "",
		scrollbarAccent: true,
		vignette: true,
		cornerRadius: "lg",
		surfaceShadow: "medium",
		focusGlow: "on",
		wallpaperTone: "inherit",
		darkAccent: "#8268c4"
	}
};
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
const PRESET_MAP = new Map(PRESETS.map((preset) => [preset.id, preset]));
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
const zh$7 = {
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
const en$7 = {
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
const zh$6 = {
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
const en$6 = {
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
/** Locale dictionaries for the appearance settings section (主题定制 + 外观偏好). */
/** Dictionary namespace owned by the appearance surface. */
const APPEARANCE_NS = "ui-custom.appearance";
/** Simplified Chinese copy. */
const zh$5 = {
	nav: "外观",
	title: "外观",
	intro: "主题偏好与美术定制：渐变底色、壁纸、强调色、表面不透明度与暗色遮罩，以及液态玻璃材质。改动即时预览，保存后持久化。",
	save: "保存",
	saving: "保存中…",
	reset: "恢复默认",
	clearInput: "清空",
	dirty: "有未保存的修改",
	unavailable: "外观设置当前不可用",
	unavailableHint: "连接处于内存模式或该命名空间未对浏览器暴露。",
	wallpaper: "壁纸",
	wallpaperHint: "URL 或 Web 可访问路径；留空 = 关闭壁纸。",
	"glass.off": "不透明",
	"glass.light": "轻玻璃",
	"glass.frosted": "毛玻璃",
	"glass.mica": "Mica",
	accent: "强调色",
	autoAccent: "从壁纸自动取色",
	surfaceOpacity: "主表面不透明度",
	sidebarOpacity: "侧栏不透明度",
	chatSurfaceOpacity: "聊天列不透明度",
	inputOpacity: "输入框不透明度",
	codeBlockOpacity: "代码块不透明度",
	darkSurfaceOpacity: "暗色表面不透明度",
	gradient: "色调渐变",
	gradientHint: "CSS 渐变，作为主题底色；叠加在壁纸上（如有）。留空 = 无。",
	darkScrim: "暗色遮罩",
	fontFamily: "字体",
	codeFontFamily: "代码字体",
	fontScale: "字号缩放",
	fontScaleHint: "整体界面 0.9–1.1 倍缩放。",
	scrollbarAccent: "主题色滚动条",
	vignette: "内嵌晕影",
	preview: "预览",
	previewing: "预览中——满意后点「保存」，不满意点「取消预览」",
	cancelPreview: "取消预览",
	refineTitle: "质感",
	wallpaperTone: "壁纸调性",
	"tone.inherit": "原样",
	"tone.soft": "柔化",
	"tone.dim": "压暗",
	"tone.bright": "提亮",
	darkAccent: "暗色强调色",
	darkAccentHint: "留空 = 暗色模式跟随主强调色；设置后仅暗色模式使用该颜色。",
	darkAccentPlaceholder: "留空 = 跟随主强调色",
	focusGlow: "焦点光晕",
	accentPalette: "和谐色板",
	accentPaletteHint: "从当前强调色派生的一组邻近/互补/三角色，点击即可选用。",
	presetTitle: "一键预设",
	presetHint: "点击预设即刻应用到整个界面，并载入下方设置项（壁纸清空，由渐变作为底色）；满意点「保存」持久化，不满意点「取消预览」还原。",
	myPresetName: "给这个外观起个名字，存为我的预设",
	saveMyPreset: "另存为我的预设",
	removeMyPreset: "删除该预设",
	searchPresets: "搜索预设（名称或描述）",
	noPresetMatch: "没有匹配的预设，换个关键词试试。",
	activePreset: "当前",
	previewBadge: "预览",
	writeFailed: "保存失败：设置未写入，已还原本次修改。",
	loading: "加载中…",
	"preset.ink-teal.name": "黛青",
	"preset.ink-teal.desc": "青玉色渐变，静谧沉稳。",
	"preset.ink-blue.name": "黛蓝",
	"preset.ink-blue.desc": "黛蓝渐变，深邃克制的蓝。",
	"preset.dusty-rose.name": "藕荷",
	"preset.dusty-rose.desc": "藕荷色渐变，温润柔和的粉。",
	"preset.apricot-gold.name": "杏金",
	"preset.apricot-gold.desc": "杏金色渐变，温雅低调的金。",
	"preset.mist-gray.name": "雾灰",
	"preset.mist-gray.desc": "雾灰色渐变，清冷安静的灰蓝。",
	"preset.ink-violet.name": "墨紫",
	"preset.ink-violet.desc": "墨紫色渐变，沉静神秘。",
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
	previewTitle: "实时预览",
	previewHint: "迷你界面随下方参数实时变化；点「随机灵感」可生成一套和谐配色。",
	randomInspiration: "随机灵感",
	groupBackground: "背景",
	groupColor: "色彩",
	groupSurface: "表面",
	groupTypography: "排版",
	groupReset: "恢复本组默认",
	fontPreset: "字体搭配",
	fontPresetHint: "一键套用「界面字体 + 代码字体」组合；字体栈内已含中文字体建议，未安装的字体自动回退。",
	fontCustom: "自定义",
	previewingBar: "按 F2 退出预览",
	lgTitle: "液态玻璃",
	lgIntro: "把界面换成液态玻璃材质：边缘折射、色散、镜面高光与流动光泽，可逐项调节。背景保持原版深色。",
	lgToggleTitle: "启用液态玻璃",
	lgToggleDesc: "开启后接管所选界面的材质；关闭即恢复原样。",
	lgPresetTitle: "材质预设",
	lgPresetDesc: "一键套用一组参数，之后仍可逐项微调。",
	lgPresetClear: "清透",
	lgPresetClearDesc: "薄而通透，折射明显。",
	lgPresetFrosted: "磨砂",
	lgPresetFrostedDesc: "均衡的日常质感。",
	lgPresetThick: "厚重",
	lgPresetThickDesc: "厚玻璃，强折射与色散。",
	lgSurfacesTitle: "应用界面",
	lgSurfacesDesc: "选择哪些界面使用液态玻璃材质。",
	lgSurface_dialog: "弹窗",
	lgSurface_menu: "菜单",
	lgSurface_composer: "输入框",
	lgSurface_sidebar: "侧边栏",
	lgSurface_header: "顶栏",
	lgSurface_code: "代码块",
	lgResetTitle: "恢复默认",
	lgResetDesc: "把液态玻璃的全部参数还原为默认值。",
	lgReset: "恢复默认",
	lgNote: "折射与色散只作用于弹窗、菜单、输入框、侧边栏、顶栏；其余界面只做分层玻璃。容器圆角保持圆润，底图始终为原版深色。",
	lgBaseTitle: "通透度",
	lgBaseDesc: "0 = 保持原版深色底色；数值越大，界面底层越通透，玻璃后的内容越明显。",
	lgFillTitle: "玻璃厚度",
	lgFillDesc: "玻璃本体的填充浓度。",
	lgBlurTitle: "模糊",
	lgBlurDesc: "背景虚化半径。",
	lgSatTitle: "饱和度",
	lgSatDesc: "背景颜色被玻璃提纯的程度。",
	lgBrightTitle: "亮度",
	lgBrightDesc: "玻璃整体的明暗。",
	lgRhTitle: "折射高度",
	lgRhDesc: "边缘折射带的宽度，对应参考库的 refractionHeight。",
	lgRaTitle: "折射强度",
	lgRaDesc: "边缘把背景推开多远，对应参考库的 refractionAmount。",
	lgDispTitle: "色散",
	lgDispDesc: "红蓝通道分离强度，对应参考库的 chromaticAberration。",
	lgDepthTitle: "深度效应",
	lgDepthDesc: "底部内阴影，模拟玻璃厚度。",
	lgRimTitle: "镜面高光",
	lgRimDesc: "边缘高光强度。",
	lgSheenTitle: "流动光泽",
	lgSheenDesc: "液面高光强度。",
	lgSpeedTitle: "流动速度",
	lgSpeedDesc: "液面高光移动一周的秒数，越小越快。",
	lgRadiusTitle: "圆角",
	lgRadiusDesc: "弹窗、菜单、输入框的玻璃圆角半径；24px 接近原版观感。",
	lgShadowTitle: "投影",
	lgShadowDesc: "容器在背景上的投影强度。",
	lgSaveFailed: "有个参数没能写入设置，请重试。",
	holdToConfirm: "按住约 0.6 秒确认，提前松手取消",
	holdDeletePreset: "按住约 0.6 秒删除该预设，提前松手取消",
	lgGroupMaterial: "材质",
	lgGroupEdge: "边缘",
	lgGroupLight: "光影"
};
/** English copy. */
const en$5 = {
	nav: "Appearance",
	title: "Appearance",
	intro: "Theme preference and art customization: wallpaper, accent, surface opacity, dark scrim and the liquid-glass material. Changes preview immediately and persist on save.",
	save: "Save",
	saving: "Saving…",
	reset: "Reset to defaults",
	clearInput: "Clear",
	dirty: "Unsaved changes",
	unavailable: "Appearance settings are unavailable",
	unavailableHint: "The connection is in memory mode, or the namespace is not exposed to the browser.",
	wallpaper: "Wallpaper",
	wallpaperHint: "URL or web-served path; empty disables the wallpaper.",
	"glass.off": "Opaque",
	"glass.light": "Light",
	"glass.frosted": "Frosted",
	"glass.mica": "Mica",
	accent: "Accent color",
	autoAccent: "Auto accent from wallpaper",
	surfaceOpacity: "Main surface opacity",
	sidebarOpacity: "Sidebar opacity",
	chatSurfaceOpacity: "Chat column opacity",
	inputOpacity: "Input opacity",
	codeBlockOpacity: "Code block opacity",
	darkSurfaceOpacity: "Dark surface opacity",
	gradient: "Tone gradient",
	gradientHint: "CSS gradient wash as the theme base; layered over the wallpaper (if any). Empty = none.",
	darkScrim: "Dark scrim",
	fontFamily: "Font family",
	codeFontFamily: "Code font",
	fontScale: "Font scale",
	fontScaleHint: "Scales the whole UI from 0.9× to 1.1×.",
	scrollbarAccent: "Accent scrollbar",
	vignette: "Vignette",
	preview: "Preview",
	previewing: "Previewing — click Save to keep, or Cancel preview to revert",
	cancelPreview: "Cancel preview",
	refineTitle: "Refinement (optional — nothing changes by default)",
	wallpaperTone: "Wallpaper tone",
	"tone.inherit": "Original",
	"tone.soft": "Soft",
	"tone.dim": "Dim",
	"tone.bright": "Bright",
	darkAccent: "Dark-mode accent",
	darkAccentHint: "Empty inherits the main accent in dark mode; set to override it there only.",
	darkAccentPlaceholder: "Empty = follow main accent",
	focusGlow: "Focus glow",
	accentPalette: "Harmony palette",
	accentPaletteHint: "Neighboring / complementary / triadic shades derived from the accent — click to pick.",
	presetTitle: "One-click presets",
	presetHint: "Clicking a preset applies its scheme to the whole interface at once and loads it into the form below (the wallpaper clears so the gradient becomes the base); press Save to keep it, or Cancel preview to revert.",
	myPresetName: "Name this look and save it as my preset",
	saveMyPreset: "Save as my preset",
	removeMyPreset: "Remove this preset",
	searchPresets: "Search presets (name or description)",
	noPresetMatch: "No preset matches — try another keyword.",
	activePreset: "Current",
	previewBadge: "Preview",
	writeFailed: "Save failed: the settings were not written; this change was reverted.",
	loading: "Loading…",
	"preset.ink-teal.name": "Ink Teal",
	"preset.ink-teal.desc": "Teal-jade gradient — quiet and deep.",
	"preset.ink-blue.name": "Ink Blue",
	"preset.ink-blue.desc": "Deep ink-blue gradient — restrained.",
	"preset.dusty-rose.name": "Dusty Rose",
	"preset.dusty-rose.desc": "Dusty-lotus rose gradient — warm and gentle.",
	"preset.apricot-gold.name": "Apricot Gold",
	"preset.apricot-gold.desc": "Apricot-gold gradient — understated warmth.",
	"preset.mist-gray.name": "Mist Gray",
	"preset.mist-gray.desc": "Slate-mist gradient — cool and quiet.",
	"preset.ink-violet.name": "Ink Violet",
	"preset.ink-violet.desc": "Ink-violet gradient — quiet mystery.",
	"font.default.name": "Default",
	"font.default.desc": "Follow the system and theme fonts; no substitution.",
	"font.harmony.name": "Harmony",
	"font.harmony.desc": "HarmonyOS Sans UI + HarmonyOS Mono code — crisp and restrained.",
	"font.misans.name": "MiSans",
	"font.misans.desc": "MiSans UI + JetBrains Mono code — modern and clean.",
	"font.lxgw.name": "WenKai",
	"font.lxgw.desc": "LXGW WenKai UI (decorative kai) + WenKai Mono code — warm and literary.",
	"font.source-han.name": "Source Han",
	"font.source-han.desc": "Source Han Sans (Noto Sans SC) UI + Fira Code — steady and clear.",
	previewTitle: "Live preview",
	previewHint: "A mini UI that follows every parameter below in real time; hit Random inspiration for a harmonious palette.",
	randomInspiration: "Random inspiration",
	groupBackground: "Background",
	groupColor: "Color",
	groupSurface: "Surfaces",
	groupTypography: "Typography",
	groupReset: "Reset group",
	fontPreset: "Font pairing",
	fontPresetHint: "Apply a ui + code font pairing in one click; CJK stacks are built in, missing faces fall back automatically.",
	fontCustom: "Custom",
	previewingBar: "Press F2 to exit preview",
	lgTitle: "Liquid glass",
	lgIntro: "Swap surfaces for a liquid-glass material: edge refraction, dispersion, specular rim and a moving sheen. The stock dark background is kept.",
	lgToggleTitle: "Enable liquid glass",
	lgToggleDesc: "Takes over the selected surfaces; off restores the stock look.",
	lgPresetTitle: "Material presets",
	lgPresetDesc: "Apply a full set of values in one click; every value stays editable.",
	lgPresetClear: "Clear",
	lgPresetClearDesc: "Thin and transparent, pronounced refraction.",
	lgPresetFrosted: "Frosted",
	lgPresetFrostedDesc: "Balanced everyday material.",
	lgPresetThick: "Thick",
	lgPresetThickDesc: "Heavy glass, strong refraction and dispersion.",
	lgSurfacesTitle: "Surfaces",
	lgSurfacesDesc: "Choose which surfaces use the liquid-glass material.",
	lgSurface_dialog: "Dialogs",
	lgSurface_menu: "Menus",
	lgSurface_composer: "Composer",
	lgSurface_sidebar: "Sidebar",
	lgSurface_header: "Header",
	lgSurface_code: "Code blocks",
	lgResetTitle: "Reset",
	lgResetDesc: "Restore every liquid-glass value to its default.",
	lgReset: "Reset",
	lgNote: "Refraction and dispersion apply to dialogs, menus, the composer, the sidebar and the header only. The backdrop stays the stock dark one.",
	lgBaseTitle: "Translucency",
	lgBaseDesc: "0 keeps the stock dark base; higher values let more of the underlying content through the glass.",
	lgFillTitle: "Glass thickness",
	lgFillDesc: "Opacity of the glass body itself.",
	lgBlurTitle: "Blur",
	lgBlurDesc: "Backdrop blur radius.",
	lgSatTitle: "Saturation",
	lgSatDesc: "How strongly the backdrop colour is enriched.",
	lgBrightTitle: "Brightness",
	lgBrightDesc: "Overall lightness of the glass.",
	lgRhTitle: "Refraction height",
	lgRhDesc: "Width of the edge refraction band (refractionHeight in the reference library).",
	lgRaTitle: "Refraction amount",
	lgRaDesc: "How far the edge pushes the backdrop (refractionAmount in the reference library).",
	lgDispTitle: "Dispersion",
	lgDispDesc: "Red/blue channel split (chromaticAberration in the reference library).",
	lgDepthTitle: "Depth effect",
	lgDepthDesc: "Inner bottom shadow that suggests glass thickness.",
	lgRimTitle: "Specular rim",
	lgRimDesc: "Strength of the bright edge highlight.",
	lgSheenTitle: "Sheen",
	lgSheenDesc: "Strength of the moving liquid highlight.",
	lgSpeedTitle: "Sheen speed",
	lgSpeedDesc: "Seconds per sheen cycle; smaller is faster.",
	lgRadiusTitle: "Corner radius",
	lgRadiusDesc: "Corner radius of the dialog, menu and composer glass; 24px is close to stock.",
	lgShadowTitle: "Drop shadow",
	lgShadowDesc: "Strength of the shadow cast on the backdrop.",
	lgSaveFailed: "A value was not written to the settings. Please try again.",
	holdToConfirm: "Hold for about 0.6 s to confirm; release early to cancel",
	holdDeletePreset: "Hold for about 0.6 s to delete this preset; release early to cancel",
	lgGroupMaterial: "Material",
	lgGroupEdge: "Edge",
	lgGroupLight: "Light"
};

//#endregion
//#region src/client/snapshot-store.ts
function createSnapshotStore(init) {
	let state$2 = init;
	const listeners$2 = new Set();
	const publish = (next) => {
		const prev = state$2;
		state$2 = next;
		if (prev !== next) for (const fn of [...listeners$2]) fn(next, prev);
	};
	return {
		getSnapshot: () => state$2,
		subscribe: (listener) => {
			listeners$2.add(listener);
			return () => {
				listeners$2.delete(listener);
			};
		},
		update: (recipe) => publish(produce(state$2, recipe)),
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
		this.store.update((state$2) => {
			state$2.status = snapshot.status;
			state$2.writable = snapshot.writable;
			state$2.values = values;
			state$2.draft = this.draft;
			state$2.dirty = this.dirty();
			state$2.saving = this.saving;
			state$2.error = this.error;
		});
	}
	dirty() {
		return SHORTCUT_FIELDS.some((field) => this.draft[field] !== this.values[field]) || this.draft.defaultWorkspace !== this.values.defaultWorkspace || !sameModelShortcuts(this.draft.modelShortcuts, this.values.modelShortcuts);
	}
	publish() {
		this.store.update((state$2) => {
			state$2.values = this.values;
			state$2.draft = this.draft;
			state$2.dirty = this.dirty();
			state$2.saving = this.saving;
			state$2.error = this.error;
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
		this.models.update((state$2) => {
			state$2.status = "loading";
		});
		try {
			const options = await this.loadModels();
			if (!this.alive) return;
			this.models.update((state$2) => {
				state$2.status = "ready";
				state$2.options = options;
			});
		} catch {
			if (!this.alive) return;
			this.models.update((state$2) => {
				state$2.status = "error";
				state$2.options = [];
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\settings\ShortcutsSection.module.css.mjs
const css$21 = ".ShortcutsSection_section{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.ShortcutsSection_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.ShortcutsSection_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.ShortcutsSection_rows{display:flex;flex-direction:column;gap:var(--dsu-space-2, 8px)}.ShortcutsSection_row{display:flex;align-items:center;gap:10px}.ShortcutsSection_label{flex:none;width:var(--dsu-label-col, 140px);font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.ShortcutsSection_capture{flex:0 1 220px;min-width:120px;height:var(--dsu-control-h, 32px);padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-markdown-code-block, var(--ds-font-family-code, monospace));font-size:12px;line-height:20px;text-align:left;cursor:pointer}.ShortcutsSection_capture:hover:not(:disabled){border-color:var(--dsw-alias-border-l3)}.ShortcutsSection_captureRecording{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 25%,transparent)}.ShortcutsSection_capture:disabled{cursor:default;opacity:.6}.ShortcutsSection_reset{height:28px;padding:0 10px;border:none;border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:28px;cursor:pointer}.ShortcutsSection_reset:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.ShortcutsSection_reset:disabled{cursor:default;opacity:.5}.ShortcutsSection_footer{display:flex;align-items:center;justify-content:flex-end;gap:12px}.ShortcutsSection_dirty{font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.ShortcutsSection_save{height:30px;padding:0 14px;border:none;border-radius:6px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:13px;line-height:30px;cursor:pointer}.ShortcutsSection_save:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}.ShortcutsSection_save:disabled{cursor:default;opacity:.5}.ShortcutsSection_unavailable{padding:12px 0}.ShortcutsSection_unavailable p{margin:0}.ShortcutsSection_unavailableHint{margin-top:4px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.ShortcutsSection_rowDesc{margin:-6px 0 0 calc(var(--dsu-label-col, 140px) + 10px);font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.ShortcutsSection_modelBlock{display:flex;flex-direction:column;gap:8px;margin-top:6px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent)}.ShortcutsSection_modelTitle{font-size:13px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}.ShortcutsSection_modelDesc,.ShortcutsSection_modelEmpty{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.ShortcutsSection_modelList{display:flex;flex-direction:column;gap:8px}.ShortcutsSection_modelRow{display:flex;align-items:center;gap:8px}.ShortcutsSection_modelRow .ShortcutsSection_capture{flex:0 1 200px}.ShortcutsSection_modelRemove{flex:none;width:28px;height:28px;border:none;border-radius:6px;background:none;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:28px;cursor:pointer}.ShortcutsSection_modelRemove:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.ShortcutsSection_modelRemove:disabled{cursor:default;opacity:.5}.ShortcutsSection_modelAdd{align-self:flex-start;height:28px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:26px;cursor:pointer}.ShortcutsSection_modelAdd:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.ShortcutsSection_modelAdd:disabled{cursor:default;opacity:.5}.ShortcutsSection_skeleton{display:flex;flex-direction:column;gap:10px;padding:12px 0}.ShortcutsSection_skeletonRow{height:32px;border-radius:var(--dsu-radius, 8px);background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:ShortcutsSection_dsuSkeleton 1.4s ease-in-out infinite}@keyframes ShortcutsSection_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.ShortcutsSection_skeletonRow{animation:none}}.ShortcutsSection_writeError{margin:0;padding:8px 10px;border-radius:var(--dsu-control-radius, 6px);border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.ShortcutsSection_srOnly{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}@media(max-width:560px){.ShortcutsSection_row{flex-wrap:wrap}.ShortcutsSection_label{width:100%}.ShortcutsSection_rowDesc{margin-left:0}.ShortcutsSection_capture{flex:1 1 auto;min-width:0}}";
const tagId$21 = "@linrx-223/dsh-LiquidGlass-ui/ShortcutsSection.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$21) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$21;
	tag.textContent = css$21;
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\controls\glass\GlassControls.module.css.mjs
const css$20 = ".GlassControls_switchWrap{display:inline-flex;align-items:center;gap:10px}.GlassControls_switchButton{position:relative;flex:none;padding:0;border:0;background:none;border-radius:999px;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}.GlassControls_switchButton:disabled{cursor:default;opacity:.4}.GlassControls_switchButton:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_switchCanvas,.GlassControls_checkboxCanvas,.GlassControls_sliderCanvas{position:absolute;max-width:none;pointer-events:none}.GlassControls_switchFallback{position:absolute;inset:0;border-radius:inherit;background:#34353b;overflow:hidden}.GlassControls_switchFallbackOn{background:var(--dsu-accent, #3291ff)}.GlassControls_switchFallbackKnob{position:absolute;top:7.5%;left:3.3%;width:59%;height:85%;border-radius:999px;background:#fff;box-shadow:0 1px 3px #0000004d;transition:left .18s cubic-bezier(.3,1.2,.5,1)}.GlassControls_switchFallbackOn .GlassControls_switchFallbackKnob{left:auto;right:3.3%}.GlassControls_switchText{display:flex;flex-direction:column;gap:1px;min-width:0;cursor:pointer;user-select:none}.GlassControls_switchLabel{font-size:var(--dsu-font-md, 13px);font-weight:500;line-height:18px;color:var(--dsw-alias-label-primary)}.GlassControls_switchDesc{font-size:var(--dsu-font-xs, 11px);line-height:15px;color:var(--dsw-alias-label-tertiary)}.GlassControls_checkboxWrap{display:inline-flex;align-items:flex-start;gap:10px}.GlassControls_checkboxButton{position:relative;flex:none;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}.GlassControls_checkboxButton:disabled{cursor:default;opacity:.4}.GlassControls_checkboxButton:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_checkboxFallback{position:absolute;inset:0;display:grid;place-items:center;border-radius:inherit;background:#4b4d55;color:#fff;font-size:12px;font-weight:700}.GlassControls_checkboxFallbackOn{background:var(--dsu-accent, #3291ff)}.GlassControls_checkboxText{display:flex;flex-direction:column;justify-content:center;gap:1px;min-height:22px;cursor:pointer;user-select:none}.GlassControls_slider{display:flex;flex-direction:column;gap:6px;width:100%}.GlassControls_sliderHead{display:flex;align-items:center;justify-content:space-between;padding:0 2px;font-size:var(--dsu-font-sm, 12px);font-weight:500;color:var(--dsw-alias-label-primary)}.GlassControls_sliderValue{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}.GlassControls_sliderTrack{position:relative;width:100%;border-radius:999px;cursor:grab;touch-action:pan-y;user-select:none;-webkit-tap-highlight-color:transparent}.GlassControls_sliderTrack:active{cursor:grabbing}.GlassControls_sliderTrack:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:4px}.GlassControls_sliderFallback{position:absolute;inset-inline:0;top:50%;height:12px;border-radius:999px;background:#34353b;translate:0 -50%;overflow:hidden}.GlassControls_sliderFallbackFill{position:absolute;inset-block:0;left:0;border-radius:999px;background:var(--dsu-accent, #3291ff)}.GlassControls_sliderFallbackKnob{position:absolute;top:50%;width:36px;height:20px;border-radius:999px;background:#fff;box-shadow:0 1px 4px #0000004d;translate:-50% -50%}.GlassControls_glassButton{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:34px;padding:0 16px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-850) 78%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 26%,transparent),0 4px 12px #00000038;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);font-weight:600;line-height:1;white-space:nowrap;cursor:pointer;transition:transform .15s cubic-bezier(.2,.8,.2,1),border-color .2s cubic-bezier(.22,1,.36,1),background-color .2s cubic-bezier(.22,1,.36,1),box-shadow .2s cubic-bezier(.22,1,.36,1)}.GlassControls_glassButton:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 34%,transparent)}.GlassControls_glassButton:active:not(:disabled){transform:scale(.97)}.GlassControls_glassButton:disabled{cursor:default;opacity:.4}.GlassControls_glassButton:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_primary{border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 55%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .22),transparent 62%),color-mix(in srgb,var(--dsu-accent, #3291ff) 82%,#000);color:#fff}.GlassControls_quiet{background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent)}.GlassControls_ghost{border-color:transparent;background:transparent;box-shadow:none;color:var(--dsw-alias-label-secondary)}.GlassControls_ghost:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 8%,transparent)}.GlassControls_danger{color:#ff6b6b}.GlassControls_small{height:28px;padding:0 12px;font-size:var(--dsu-font-sm, 12px)}.GlassControls_iconOnly{width:32px;padding:0}.GlassControls_iconOnly.GlassControls_small{width:28px}.GlassControls_segment{position:relative;display:inline-flex;align-items:center;gap:4px;padding:4px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);background:color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 42%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 10%,transparent)}.GlassControls_segmentGlider{position:absolute;top:4px;bottom:4px;border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 30%,transparent),0 2px 8px #0000003d;will-change:left,width}.GlassControls_segment[data-moving=\"1\"] .GlassControls_segmentItem{transition:none}.GlassControls_segment[data-moving=\"1\"] .GlassControls_segmentItemOn{color:var(--dsw-alias-label-secondary)}.GlassControls_segmentItem{position:relative;z-index:1;height:26px;padding:0 13px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:var(--dsu-font-sm, 12px);font-weight:600;white-space:nowrap;cursor:pointer;transition:color .2s ease}.GlassControls_segmentItem:hover{color:var(--dsw-alias-label-secondary)}.GlassControls_segmentItemOn{color:var(--dsw-alias-label-primary)}.GlassControls_segmentItem:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:1px}.GlassControls_glassField{box-sizing:border-box;display:inline-flex;flex:1 1 auto;align-items:center;gap:8px;width:100%;min-width:0;height:var(--dsu-control-h, 32px);padding:0 12px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 15%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 9%,transparent),transparent 60%),color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 34%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 14%,transparent);transition:border-color .16s ease,box-shadow .16s ease}.GlassControls_glassFieldMd{height:40px;padding:0 16px}.GlassControls_glassField:focus-within{border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 62%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsu-accent, #3291ff) 16%,transparent),inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 18%,transparent)}.GlassControls_glassFieldDisabled{opacity:.5;cursor:not-allowed}.GlassControls_glassFieldInput{flex:1 1 auto;min-width:0;height:100%;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);font-weight:500;outline:none}.GlassControls_glassFieldInput::placeholder{color:var(--dsw-alias-label-tertiary);font-weight:400}.GlassControls_glassField:focus-within .GlassControls_glassFieldInput:focus-visible{outline:none;box-shadow:none}.GlassControls_glassFieldInput:disabled{cursor:not-allowed}.GlassControls_glassFieldClear{flex:none;display:grid;place-items:center;width:20px;height:20px;margin-right:-4px;padding:0;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 18%,transparent);border-radius:50%;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent);color:var(--dsw-alias-label-secondary);opacity:0;transform:scale(.4);filter:blur(6px);pointer-events:none;cursor:pointer;transition:opacity .15s cubic-bezier(.2,.8,.2,1),transform .15s cubic-bezier(.2,.8,.2,1),filter .15s cubic-bezier(.2,.8,.2,1)}.GlassControls_glassFieldClearOn{opacity:.72;transform:none;filter:none;pointer-events:auto;transition-duration:.3s;transition-delay:.15s}.GlassControls_glassFieldClear:hover{opacity:1}.GlassControls_glassFieldClear svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2.25;stroke-linecap:round}@keyframes GlassControls_glassFieldShake{0%,to{translate:0}20%{translate:-2px}40%{translate:2px}60%{translate:-2px}80%{translate:2px}}.GlassControls_glassField:has(input[aria-invalid=true]){animation:GlassControls_glassFieldShake .2s cubic-bezier(.42,0,1,1)}.GlassControls_selectTrigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;max-width:320px;height:var(--dsu-control-h, 32px);padding:0 12px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 15%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 9%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 38%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);font-weight:500;text-align:left;cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease}.GlassControls_selectTrigger:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 28%,transparent)}.GlassControls_selectTrigger:disabled{opacity:.5;cursor:default}.GlassControls_selectTrigger:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.GlassControls_selectOpen,.GlassControls_selectOpen:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 62%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsu-accent, #3291ff) 16%,transparent),inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 20%,transparent)}.GlassControls_selectTriggerWide{width:100%;max-width:none}.GlassControls_selectField{display:flex;flex-direction:column;gap:6px;min-width:0;width:100%;max-width:320px}.GlassControls_selectFieldLabel{font-size:13px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-primary)}.GlassControls_selectSmall{height:28px;padding:0 10px;font-size:var(--dsu-font-sm, 12px)}.GlassControls_selectText{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.GlassControls_selectPlaceholder{color:var(--dsw-alias-label-tertiary)}.GlassControls_selectChevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .2s cubic-bezier(.2,.8,.2,1),color .2s ease}.GlassControls_selectOpen .GlassControls_selectChevron{color:var(--dsu-accent, var(--dsw-alias-brand-primary));transform:rotate(180deg)}.GlassControls_selectPanel{position:fixed;z-index:1200;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;padding:5px;overflow-y:auto;overscroll-behavior:contain;border-radius:14px;background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .8),rgb(255 255 255 / .1)),transparent 55%),light-dark(rgb(255 255 255 / .96),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 94%,transparent));backdrop-filter:blur(14px) saturate(150%);-webkit-backdrop-filter:blur(14px) saturate(150%);box-shadow:inset 0 0 0 1px light-dark(rgb(15 23 42 / .1),rgb(255 255 255 / .16)),inset 0 1px 0 light-dark(rgb(255 255 255 / .9),rgb(255 255 255 / .22)),0 18px 44px light-dark(rgb(15 23 42 / .18),color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 46%,transparent));outline:none;transform-origin:top center}.GlassControls_selectPanel[data-closing=\"1\"]{pointer-events:none}.GlassControls_selectPanelRowIn{animation:GlassControls_selectRowIn .16s cubic-bezier(.2,.8,.2,1) both}@keyframes GlassControls_selectRowIn{0%{opacity:0;translate:0 6px}}.GlassControls_selectPanel:focus-visible{outline:none}.GlassControls_selectPanelRow{display:flex;flex:none;align-items:center;gap:8px;width:100%;min-height:32px;padding:0 10px;border:0;border-radius:9px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);line-height:20px;text-align:left;cursor:pointer;transition:background .14s ease-out,color .14s ease-out}.GlassControls_selectPanelRow:hover:not(:disabled),.GlassControls_selectPanelRow[data-active=\"1\"]{background:linear-gradient(180deg,light-dark(rgb(255 255 255 / .7),rgb(255 255 255 / .09)),transparent 70%),color-mix(in srgb,var(--dsu-accent, #3291ff) 16%,transparent)}.GlassControls_selectPanelRow:disabled{opacity:.45;cursor:default}.GlassControls_selectPanelRowSelected{color:color-mix(in srgb,var(--dsu-accent, #3291ff) 42%,var(--dsw-alias-label-primary))}.GlassControls_selectPanelIcon{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary)}.GlassControls_selectPanelLabel{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.GlassControls_selectPanelCheck{flex:none;width:14px;height:14px;color:var(--dsu-accent, #3291ff)}.GlassControls_selectPanelBox{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:5px;background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 6%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 26%,transparent);color:#fff}.GlassControls_selectPanelBox svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:0}.GlassControls_selectPanelBoxOn{background:linear-gradient(180deg,rgb(255 255 255 / .26),transparent 62%),var(--dsu-accent, #3291ff);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsu-accent, #3291ff) 70%,transparent)}.GlassControls_selectPanelBoxOn svg{opacity:1}.GlassControls_glassSearch{gap:7px;padding-left:10px;animation:GlassControls_glassSearchIn .149s cubic-bezier(.2,.9,.3,1.12) both}@keyframes GlassControls_glassSearchIn{0%{opacity:0;scale:1.1;filter:blur(4px)}}.GlassControls_searchIcon{flex:none;width:14px;height:14px;color:var(--dsw-alias-label-tertiary)}.GlassControls_searchKbd{flex:none;padding:0 5px;border-radius:5px;background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 8%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 14%,transparent);color:var(--dsw-alias-label-tertiary);font-family:inherit;font-size:10px;line-height:16px}.GlassControls_glassFieldInput::-webkit-search-cancel-button,.GlassControls_glassFieldInput::-webkit-search-decoration{appearance:none;display:none}.GlassControls_glassCard{position:relative;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);border-radius:18px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent),transparent 55%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 34%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent),0 10px 28px #00000042}.GlassControls_glassBadge{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 8px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 18%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 8%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 26%,transparent);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:600;letter-spacing:.02em;white-space:nowrap}.GlassControls_badgeAccent{border-color:color-mix(in srgb,var(--dsu-accent, #3291ff) 46%,transparent);background:linear-gradient(180deg,rgb(255 255 255 / .2),transparent 70%),color-mix(in srgb,var(--dsu-accent, #3291ff) 26%,transparent);color:color-mix(in srgb,var(--dsu-accent, #3291ff) 70%,white)}.GlassControls_accordion{overflow:hidden}.GlassControls_accordionHead{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:12px 14px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);font-weight:600;text-align:left;cursor:pointer}.GlassControls_accordionHead:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:-2px}.GlassControls_accordionChevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .45s cubic-bezier(.645,.045,.355,1)}.GlassControls_accordionOpen .GlassControls_accordionChevron{transform:rotate(180deg)}.GlassControls_accordionBody{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s cubic-bezier(.645,.045,.355,1)}.GlassControls_accordionOpen .GlassControls_accordionBody{grid-template-rows:1fr}.GlassControls_accordionInner{min-height:0;overflow:hidden}.GlassControls_accordionContent{padding:0 14px 14px;opacity:0;translate:0 8px;transition:opacity .15s ease-out,translate .15s ease-out}.GlassControls_accordionOpen .GlassControls_accordionContent{opacity:1;translate:0;transition:opacity .4s ease-out .15s,translate .4s ease-out .15s}.GlassControls_toaster{position:fixed;right:18px;bottom:18px;z-index:2147483000;display:flex;flex-direction:column;gap:8px;pointer-events:none}.GlassControls_toast{min-width:180px;max-width:320px;padding:10px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 10%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 82%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 20%,transparent),0 14px 34px #00000057;color:var(--dsw-alias-label-primary);font-size:var(--dsu-font-sm, 12px);font-weight:500;line-height:1.5;pointer-events:auto}.GlassControls_toastError{border-color:color-mix(in srgb,#ff6b6b 46%,transparent)}@media(prefers-reduced-motion:reduce){.GlassControls_glassButton,.GlassControls_accordionBody,.GlassControls_accordionChevron,.GlassControls_accordionContent,.GlassControls_switchFallbackKnob,.GlassControls_glassFieldClear{transition:none}.GlassControls_glassSearch{animation:GlassControls_glassSearchFade .15s ease-out}.GlassControls_selectPanelRowIn{animation:none}}@keyframes GlassControls_glassSearchFade{0%{opacity:0}}.GlassControls_srOnly{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}[data-glass-letter]{display:inline-block;white-space:pre;animation:GlassControls_dsuGlassLetter .4s cubic-bezier(.23,1,.32,1) both;animation-delay:calc(var(--glass-c, 0) * 10ms)}@keyframes GlassControls_dsuGlassLetter{0%{opacity:0;filter:blur(10px) brightness(0)}}@keyframes GlassControls_dsuGlassLetterFade{0%{opacity:0}}@media(prefers-reduced-motion:reduce){[data-glass-letter]{animation-name:GlassControls_dsuGlassLetterFade}}";
const tagId$20 = "@linrx-223/dsh-LiquidGlass-ui/GlassControls.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$20) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$20;
	tag.textContent = css$20;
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
	accordion: "GlassControls_accordion",
	accordionHead: "GlassControls_accordionHead",
	accordionChevron: "GlassControls_accordionChevron",
	accordionOpen: "GlassControls_accordionOpen",
	accordionBody: "GlassControls_accordionBody",
	accordionInner: "GlassControls_accordionInner",
	accordionContent: "GlassControls_accordionContent",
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

* Text that blurs and clears in letter by letter when it changes in place

* (the reference kit's GlassSwap): each character is a span with a 10 ms

* staggered `glass-letter` animation (GlassControls.module.css). The first

* render is plain text; the swap only plays when the value actually moves.

* The animated copy is aria-hidden, with a screen-reader copy beside it.

*/
function GlassSwapText({ text }) {
	const [shown, setShown] = (0, react.useState)({
		text,
		turn: 0
	});
	if (shown.text !== text) setShown({
		text,
		turn: shown.turn + 1
	});
	if (shown.turn === 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: text });
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		"aria-hidden": "true",
		children: Array.from(text, (char, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			"data-glass-letter": "",
			style: { "--glass-c": index },
			children: char
		}, index))
	}, shown.turn), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		className: GlassControls_default.srOnly,
		children: text
	})] });
}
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
			children: text === "" ? "\xA0" : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSwapText, { text })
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
/**

* Render a collapsible glass card.

* @param props - title, body, initial state and optional badge.

* @returns the accordion.

*/
function GlassAccordion({ title, children, defaultOpen = true, badge, className }) {
	const [open, setOpen] = (0, react.useState)(defaultOpen);
	const id = (0, react.useId)();
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: [
			GlassControls_default.glassCard,
			GlassControls_default.accordion,
			open ? GlassControls_default.accordionOpen : "",
			className
		].filter(Boolean).join(" "),
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
			type: "button",
			className: GlassControls_default.accordionHead,
			"aria-expanded": open,
			"aria-controls": id,
			onClick: () => {
				setOpen((current$1) => !current$1);
			},
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: title }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				style: {
					display: "inline-flex",
					alignItems: "center",
					gap: 8
				},
				children: [badge, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
					className: GlassControls_default.accordionChevron,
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
			})]
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			className: GlassControls_default.accordionBody,
			id,
			"aria-hidden": !open,
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: GlassControls_default.accordionInner,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: GlassControls_default.accordionContent,
					children
				})
			})
		})]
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
	const state$2 = useShortcuts((value) => value);
	const workspaces = useWorkspaces((value) => value);
	const models = useModels((value) => value);
	const editable = state$2.writable && !state$2.saving;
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
			state$2.status === "loading" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ShortcutsSection_default.skeleton,
				"aria-busy": "true",
				"aria-label": t("loading"),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: ShortcutsSection_default.skeletonRow }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: ShortcutsSection_default.skeletonRow }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: ShortcutsSection_default.skeletonRow })
				]
			}) : state$2.status === "unavailable" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ShortcutsSection_default.unavailable,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("unavailable") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: ShortcutsSection_default.unavailableHint,
					children: t("unavailableHint")
				})]
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: ShortcutsSection_default.rows,
				children: [
					state$2.error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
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
								value: state$2.draft[row.field],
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
							value: state$2.draft.defaultWorkspace,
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
							state$2.draft.modelShortcuts.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: ShortcutsSection_default.modelEmpty,
								children: t("modelShortcutEmpty")
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: ShortcutsSection_default.modelList,
								children: state$2.draft.modelShortcuts.map((entry, index) => {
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
												disabled: !state$2.writable || models.options.length === 0,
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
				children: [state$2.dirty ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: ShortcutsSection_default.dirty,
					children: t("dirty")
				}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
					variant: "primary",
					size: "sm",
					disabled: !state$2.dirty || !editable,
					onClick: save,
					children: state$2.saving ? t("saving") : t("save")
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
const FONT_PRESET_MAP = new Map(FONT_PRESETS.map((preset) => [preset.id, preset]));
/**
* Resolve a font pairing to its theme fields.
* @param id - preset id ('' / unknown / 'default' resolve to the neutral pair).
* @returns the partial config fields for `fontFamily` / `codeFontFamily`.
*/
function resolveFontPreset(id) {
	const preset = (id === void 0 || id === "" ? void 0 : FONT_PRESET_MAP.get(id)) ?? DEFAULT_PRESET;
	return {
		fontFamily: preset.uiFont,
		codeFontFamily: preset.codeFont
	};
}

//#endregion
//#region src/client/preview-bar.ts
/**
* Preview-mode visibility store: a tiny module-level HostObservable so the
* floating preview bar (shell.overlay) can appear when the appearance draft is
* previewed on the document. The bar is shown by the appearance controller on
* preview / preset-apply and hidden when the preview is saved, cancelled, or
* invalidated — independent from the controller's `previewing` flag, because
* "back to settings" keeps the draft staged while the bar itself disappears.
*/
const state = {
	visible: false,
	listeners: new Set()
};
const notify = () => {
	for (const listener of [...state.listeners]) listener();
};
/** HostObservable<boolean> face the preview bar entry binds. */
const previewBar = {
	getSnapshot: () => state.visible,
	subscribe: (listener) => {
		state.listeners.add(listener);
		return () => state.listeners.delete(listener);
	},
	show: () => {
		state.visible = true;
		notify();
	},
	hide: () => {
		if (!state.visible) return;
		state.visible = false;
		notify();
	}
};

//#endregion
//#region src/client/theme-section.ts
const GLASS_LEVELS = [
	"off",
	"light",
	"frosted",
	"mica"
];
const isGlassLevel = (value) => typeof value === "string" && GLASS_LEVELS.includes(value);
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
* @param overlay - what the loader layer pins regardless of the section.
* @returns the effective config the applier should render.
*/
function configFromThemeSection(normalized, section, overlay = {}) {
	if (section === void 0) return normalized;
	const { darkSurfaceOpacity,...rest } = normalized;
	const stringField = (value, fallback) => value !== void 0 && value !== "" ? value : fallback;
	const glass = isGlassLevel(section.glass) ? section.glass : normalized.glass;
	return {
		...rest,
		wallpaperBlur: resolveGlass({
			glass,
			wallpaperBlur: overlay.pinnedBlur ? normalized.wallpaperBlur : void 0
		}).blur,
		glass,
		darkSurfaceOpacity: section.darkSurfaceOpacity ?? section.surfaceOpacity ?? darkSurfaceOpacity ?? 100,
		wallpaper: stringField(section.wallpaper, normalized.wallpaper),
		accent: stringField(section.accent, normalized.accent),
		autoAccent: section.autoAccent ?? normalized.autoAccent,
		surfaceOpacity: section.surfaceOpacity ?? normalized.surfaceOpacity,
		sidebarOpacity: section.sidebarOpacity ?? normalized.sidebarOpacity,
		chatSurfaceOpacity: section.chatSurfaceOpacity ?? normalized.chatSurfaceOpacity,
		inputOpacity: section.inputOpacity ?? normalized.inputOpacity,
		codeBlockOpacity: section.codeBlockOpacity ?? normalized.codeBlockOpacity,
		gradient: stringField(section.gradient, normalized.gradient),
		darkScrim: section.darkScrim ?? normalized.darkScrim,
		fontFamily: stringField(section.fontFamily, normalized.fontFamily),
		codeFontFamily: stringField(section.codeFontFamily, normalized.codeFontFamily),
		fontScale: section.fontScale ?? normalized.fontScale,
		scrollbarAccent: section.scrollbarAccent ?? normalized.scrollbarAccent,
		vignette: section.vignette ?? normalized.vignette,
		cornerRadius: isCornerRadius(section.cornerRadius) ? section.cornerRadius : normalized.cornerRadius,
		surfaceShadow: isSurfaceShadow(section.surfaceShadow) ? section.surfaceShadow : normalized.surfaceShadow,
		focusGlow: isFocusGlow(section.focusGlow) ? section.focusGlow : normalized.focusGlow,
		wallpaperTone: isWallpaperTone(section.wallpaperTone) ? section.wallpaperTone : normalized.wallpaperTone,
		darkAccent: stringField(section.darkAccent, normalized.darkAccent),
		...normalizeLiquidGlass({
			...normalized,
			...presentLiquidGlass(section)
		})
	};
}

//#endregion
//#region src/client/appearance/controller.ts
const THEME_FIELDS = [
	"wallpaper",
	"glass",
	"accent",
	"autoAccent",
	"surfaceOpacity",
	"sidebarOpacity",
	"chatSurfaceOpacity",
	"inputOpacity",
	"codeBlockOpacity",
	"darkSurfaceOpacity",
	"gradient",
	"darkScrim",
	"fontFamily",
	"codeFontFamily",
	"fontScale",
	"scrollbarAccent",
	"vignette",
	"cornerRadius",
	"surfaceShadow",
	"focusGlow",
	"wallpaperTone",
	"darkAccent"
];
/** Field list per group — drives the group reset. */
const GROUP_FIELDS = {
	background: [
		"wallpaper",
		"glass",
		"gradient",
		"darkScrim",
		"wallpaperTone"
	],
	color: [
		"accent",
		"autoAccent",
		"darkAccent"
	],
	surface: [
		"surfaceOpacity",
		"sidebarOpacity",
		"chatSurfaceOpacity",
		"inputOpacity",
		"codeBlockOpacity",
		"darkSurfaceOpacity"
	],
	typography: [
		"fontFamily",
		"codeFontFamily",
		"fontScale"
	],
	refine: [
		"cornerRadius",
		"surfaceShadow",
		"focusGlow",
		"scrollbarAccent",
		"vignette"
	]
};
/** Neutral (stock-look) value per group field — what 恢复本组默认 writes. */
const GROUP_NEUTRALS = {
	background: {
		wallpaper: DEFAULTS.wallpaper,
		glass: DEFAULTS.glass,
		gradient: DEFAULTS.gradient,
		darkScrim: DEFAULTS.darkScrim,
		wallpaperTone: DEFAULTS.wallpaperTone
	},
	color: {
		accent: DEFAULTS.accent,
		autoAccent: DEFAULTS.autoAccent,
		darkAccent: DEFAULTS.darkAccent
	},
	surface: {
		surfaceOpacity: DEFAULTS.surfaceOpacity,
		sidebarOpacity: DEFAULTS.sidebarOpacity,
		chatSurfaceOpacity: DEFAULTS.chatSurfaceOpacity,
		inputOpacity: DEFAULTS.inputOpacity,
		codeBlockOpacity: DEFAULTS.codeBlockOpacity,
		darkSurfaceOpacity: 100
	},
	typography: {
		fontFamily: DEFAULTS.fontFamily,
		codeFontFamily: DEFAULTS.codeFontFamily,
		fontScale: DEFAULTS.fontScale
	},
	refine: {
		cornerRadius: DEFAULTS.cornerRadius,
		surfaceShadow: DEFAULTS.surfaceShadow,
		focusGlow: DEFAULTS.focusGlow,
		scrollbarAccent: DEFAULTS.scrollbarAccent,
		vignette: DEFAULTS.vignette
	}
};
/** Serialize a user preset record for the settings document. */
const serializeMyPreset = (name, config) => JSON.stringify({
	name,
	config
});
/** Map a theme section to a partial config, dropping undefined fields. */
function themeSectionToPartial(section) {
	const out = {};
	for (const field of THEME_FIELDS) {
		const value = section[field];
		if (value !== void 0) out[field] = value;
	}
	return out;
}
/** Parse the settings document's myPresets dict into records (lenient). */
function parseMyPresets(raw) {
	if (typeof raw !== "object" || raw === null) return [];
	const out = [];
	for (const [id, value] of Object.entries(raw)) {
		if (typeof value !== "string") continue;
		try {
			const parsed$1 = JSON.parse(value);
			const name = typeof parsed$1.name === "string" && parsed$1.name !== "" ? parsed$1.name : id;
			if (typeof parsed$1.config !== "object" || parsed$1.config === null) continue;
			out.push({
				id,
				name,
				config: parsed$1.config
			});
		} catch {}
	}
	return out;
}
const themeOf = (config) => ({
	wallpaper: config.wallpaper,
	glass: config.glass,
	accent: config.accent,
	autoAccent: config.autoAccent,
	surfaceOpacity: config.surfaceOpacity,
	sidebarOpacity: config.sidebarOpacity,
	chatSurfaceOpacity: config.chatSurfaceOpacity,
	inputOpacity: config.inputOpacity,
	codeBlockOpacity: config.codeBlockOpacity,
	darkSurfaceOpacity: config.darkSurfaceOpacity,
	gradient: config.gradient,
	darkScrim: config.darkScrim,
	fontFamily: config.fontFamily,
	codeFontFamily: config.codeFontFamily,
	fontScale: config.fontScale,
	scrollbarAccent: config.scrollbarAccent,
	vignette: config.vignette,
	cornerRadius: config.cornerRadius,
	surfaceShadow: config.surfaceShadow,
	focusGlow: config.focusGlow,
	wallpaperTone: config.wallpaperTone,
	darkAccent: config.darkAccent
});
/** Shipped preset configs normalized to theme sections once: the active-preset
* check runs on every publish (each slider tick) and used to normalize all six
* presets on every call. */
const PRESET_SECTIONS = PRESETS.map((preset) => themeOf(normalizeConfig(void 0, preset.config)));
/** True when every theme field of two sections is equal. */
const sameThemeSection = (left, right) => THEME_FIELDS.every((field) => left[field] === right[field]);
/** Bridges the ui-custom settings scope onto the appearance form. */
var AppearanceSettingsController = class {
	store;
	values;
	draft;
	/** The saved theme and the draft as full configs (see AppearanceSettingsState.shown). */
	valuesConfig;
	draftConfig;
	shown;
	/**
	* The scope's resolved section as last seen. It carries what the draft does
	* not — the liquid-glass material and the other non-theme settings — so a
	* draft rendered to the document keeps everything the saved theme has.
	*/
	savedSection;
	/** Whether the user staged a field edit; the draft follows the scope until then. */
	touched = false;
	saving = false;
	previewing = false;
	/**
	* The gallery card the previewed theme was loaded from. Equality alone
	* cannot keep a card current: the first slider tick after a preset click
	* makes the theme equal to no preset, and the「当前」marker would vanish
	* exactly when the user starts tuning (see recomputeActivePreset).
	*/
	source = null;
	error = null;
	/**
	* @param scope - the bound settings scope for the ui-custom namespace.
	* @param defaults - the normalized loader config (fallback for absent fields).
	* @param onPreview - applies a merged config to the document (preview/cancel).
	* @param overlay - what the loader layer pins regardless of the section.
	*/
	constructor(scope, defaults, onPreview, overlay = {}) {
		this.scope = scope;
		this.defaults = defaults;
		this.onPreview = onPreview;
		this.overlay = overlay;
		this.valuesConfig = configFromThemeSection(this.defaults, scope.getSnapshot().value, overlay);
		this.savedSection = scope.getSnapshot().value;
		this.values = themeOf(this.valuesConfig);
		this.draft = { ...this.values };
		this.draftConfig = this.valuesConfig;
		this.shown = this.valuesConfig;
		this.store = createSnapshotStore({
			status: "loading",
			writable: false,
			values: this.values,
			draft: this.draft,
			draftConfig: this.draftConfig,
			shown: this.shown,
			dirty: false,
			saving: false,
			error: null,
			previewing: false,
			myPresets: [],
			activePreset: null,
			section: this.savedSection
		});
		this.sync();
	}
	sync() {
		const snapshot = this.scope.getSnapshot();
		const previousSection = this.savedSection;
		const previousTheme = previousSection === void 0 ? void 0 : themeOf(configFromThemeSection(this.defaults, previousSection, this.overlay));
		this.savedSection = snapshot.value;
		this.valuesConfig = configFromThemeSection(this.defaults, snapshot.value, this.overlay);
		this.values = themeOf(this.valuesConfig);
		if (!this.touched) {
			this.draft = { ...this.values };
			this.draftConfig = this.valuesConfig;
			this.source = null;
		}
		const themeChanged = previousTheme === void 0 || THEME_FIELDS.some((field) => previousTheme[field] !== this.values[field]);
		const equal = (a, b) => {
			if (a === b) return true;
			if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
			return JSON.stringify(a) === JSON.stringify(b);
		};
		const before = previousSection ?? {};
		const after = snapshot.value ?? {};
		const changedKeys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((key) => !equal(before[key], after[key]));
		const materialOnly = changedKeys.length > 0 && changedKeys.every((key) => LG_FIELDS.includes(key));
		if (changedKeys.length === 0) if (this.previewing && this.touched) {
			this.shown = this.draftConfig;
			this.onPreview(this.shown);
		} else this.shown = this.valuesConfig;
		else if (!themeChanged && this.previewing && this.touched && materialOnly) {
			this.draftConfig = configFromThemeSection(this.defaults, {
				...this.savedSection,
				...this.draft
			}, this.overlay);
			this.shown = this.draftConfig;
			this.onPreview(this.draftConfig);
		} else {
			this.previewing = false;
			this.shown = this.valuesConfig;
			previewBar.hide();
		}
		const myPresets = parseMyPresets(snapshot.value?.myPresets);
		this.store.update((state$2) => {
			state$2.status = snapshot.status;
			state$2.writable = snapshot.writable;
			state$2.values = this.values;
			state$2.draft = this.draft;
			state$2.draftConfig = this.draftConfig;
			state$2.shown = this.shown;
			state$2.dirty = this.dirty();
			state$2.saving = this.saving;
			state$2.error = this.error;
			state$2.previewing = this.previewing;
			state$2.myPresets = myPresets;
			state$2.activePreset = this.recomputeActivePreset(myPresets);
			state$2.section = this.savedSection;
		});
	}
	dirty() {
		return THEME_FIELDS.some((field) => this.draft[field] !== this.values[field]);
	}
	publish() {
		this.store.update((state$2) => {
			state$2.values = this.values;
			state$2.draft = this.draft;
			state$2.draftConfig = this.draftConfig;
			state$2.shown = this.shown;
			state$2.dirty = this.dirty();
			state$2.saving = this.saving;
			state$2.error = this.error;
			state$2.previewing = this.previewing;
			state$2.activePreset = this.recomputeActivePreset(state$2.myPresets);
			state$2.section = this.savedSection;
		});
	}
	/**
	* The preset (shipped or user) whose card is current — framed in the
	* gallery, painting the theme on screen. That is the preset the theme
	* equals outright; while a preview is on and the user has tuned the theme
	* past any preset, it is the card the theme was loaded from, which keeps
	* mirroring the draft (a slider tick must not blank the marker). Once the
	* preview is cancelled the document shows the saved theme again, so the
	* badge follows it (the draft stays staged, but it is no longer what the
	* user is looking at).
	*/
	recomputeActivePreset(myPresets) {
		const onScreen = this.previewing ? this.draft : this.values;
		const equal = this.matchingPreset(onScreen, myPresets);
		if (equal !== null) return equal;
		const { source } = this;
		if (!this.previewing || source === null) return null;
		const known = source.kind === "shipped" ? PRESET_MAP.has(source.id) : myPresets.some((preset) => preset.id === source.id);
		return known ? source : null;
	}
	/** The preset whose every theme field equals the section's, if there is one. */
	matchingPreset(section, myPresets) {
		for (let index = 0; index < PRESETS.length; index++) if (sameThemeSection(PRESET_SECTIONS[index], section)) return {
			kind: "shipped",
			id: PRESETS[index].id
		};
		for (const preset of myPresets) if (this.matchesPreset(preset.config, section)) return {
			kind: "my",
			id: preset.id
		};
		return null;
	}
	/** True when every theme field of the section equals the preset's. */
	matchesPreset(config, section) {
		const presetSection = themeOf(normalizeConfig(void 0, config));
		return THEME_FIELDS.every((field) => presetSection[field] === section[field]);
	}
	/**
	* Render the staged draft to the document immediately and enter preview
	* mode on the first edit — editing a control must have a visible effect
	* without hunting for the 预览 button (保存 still owns persistence, and
	* 取消预览 restores the saved theme). The draft is layered over the saved
	* section: it holds theme fields only, so the liquid-glass material and the
	* other settings survive exactly as a scope write would leave them.
	*/
	applyDraftLive() {
		this.draftConfig = configFromThemeSection(this.defaults, {
			...this.savedSection,
			...this.draft
		}, this.overlay);
		this.shown = this.draftConfig;
		if (!this.previewing) {
			this.previewing = true;
			previewBar.show();
		}
		this.onPreview(this.draftConfig);
	}
	/** Stage one field edit and render it live. */
	setField(field, value) {
		this.touched = true;
		this.draft = {
			...this.draft,
			[field]: value
		};
		this.applyDraftLive();
		this.publish();
	}
	/** Render the staged draft to the document WITHOUT saving (the scope is untouched). */
	preview() {
		if (!this.dirty()) return;
		this.source = this.matchingPreset(this.draft, this.store.getSnapshot().myPresets) ?? this.source;
		this.applyDraftLive();
		this.publish();
	}
	/**
	* Load a preset config into the draft and render it at once. Shipped
	* presets are pure color-gradient themes and ship no wallpaper — the
	* gradient IS the background, so loading one clears the wallpaper instead
	* of letting it dilute the gradient (the saved wallpaper is untouched;
	* cancelPreview restores it, and the 壁纸 field re-adds it).
	* @param config - the preset's partial config.
	* @param source - the gallery card this config comes from (null = no card: a random inspiration).
	*/
	loadPresetConfig(config, source = null) {
		const presetTheme = themeOf(configFromThemeSection(this.defaults, config, this.overlay));
		const wallpaper = typeof config.wallpaper === "string" && config.wallpaper !== "" ? config.wallpaper : "";
		this.touched = true;
		this.draft = {
			...presetTheme,
			wallpaper
		};
		this.source = source;
		this.applyDraftLive();
		this.publish();
	}
	/** Load a shipped preset into the draft and preview it immediately. */
	applyPreset(id) {
		const preset = PRESET_MAP.get(id)?.config;
		if (preset === void 0) return;
		this.loadPresetConfig(preset, {
			kind: "shipped",
			id
		});
	}
	/** Save the current draft as a user preset (name shown in the gallery). */
	async saveMyPreset(name) {
		const clean = name.trim();
		if (clean === "") return;
		const config = themeSectionToPartial(this.draft);
		const record = serializeMyPreset(clean, config);
		const current$1 = this.scope.getSnapshot().value?.myPresets ?? {};
		const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
		const ok = await this.scope.set("myPresets", {
			...current$1,
			[id]: record
		});
		this.error = ok === false ? "write" : null;
		this.sync();
	}
	/** Remove one user preset. */
	async removeMyPreset(id) {
		const current$1 = this.scope.getSnapshot().value?.myPresets ?? {};
		if (!(id in current$1)) return;
		const next = { ...current$1 };
		delete next[id];
		const ok = Object.keys(next).length === 0 ? await this.scope.unset("myPresets") : await this.scope.set("myPresets", next);
		this.error = ok === false ? "write" : null;
		this.sync();
	}
	/** Load a user preset into the draft and preview it immediately. */
	applyMyPreset(id) {
		const preset = this.store.getSnapshot().myPresets.find((entry) => entry.id === id);
		if (preset === void 0) return;
		this.loadPresetConfig(preset.config, {
			kind: "my",
			id
		});
	}
	/** Load a font pairing (ui + code stacks) into the draft. */
	applyFontPreset(id) {
		const fields = resolveFontPreset(id);
		this.touched = true;
		this.draft = {
			...this.draft,
			fontFamily: fields.fontFamily,
			codeFontFamily: fields.codeFontFamily
		};
		this.applyDraftLive();
		this.publish();
	}
	/** Generate a harmonious random theme from the palette algorithm and preview it. */
	randomInspiration() {
		this.loadPresetConfig(randomInspirationConfig());
	}
	/** Reset one parameter group to the neutral (stock) defaults. */
	resetGroup(group) {
		const neutral = GROUP_NEUTRALS[group];
		let next = this.draft;
		for (const field of GROUP_FIELDS[group]) next = {
			...next,
			[field]: neutral[field]
		};
		this.touched = true;
		this.draft = next;
		this.applyDraftLive();
		this.publish();
	}
	/** Revert the document to the saved theme (leaves the staged draft for further edits). */
	cancelPreview() {
		if (!this.previewing) return;
		this.previewing = false;
		previewBar.hide();
		this.shown = this.valuesConfig;
		this.onPreview(this.valuesConfig);
		this.publish();
	}
	/** Restore every field to the loader defaults (unsets the user overrides). */
	async resetAll() {
		if (this.saving) return;
		this.saving = true;
		this.error = null;
		this.publish();
		let failed = false;
		try {
			const unsetMany = this.scope.unsetMany;
			if (unsetMany !== void 0) {
				const ok = await unsetMany.call(this.scope, THEME_FIELDS);
				if (ok === false) failed = true;
			} else for (const field of THEME_FIELDS) {
				const ok = await this.scope.unset(field);
				if (ok === false) {
					failed = true;
					break;
				}
			}
		} finally {
			this.saving = false;
			this.touched = false;
			if (failed) this.error = "write";
			this.sync();
		}
	}
	/** Write every changed field through the scope (live re-apply on publish). */
	async save() {
		if (!this.dirty() || this.saving) return;
		this.saving = true;
		this.error = null;
		this.publish();
		let failed = false;
		try {
			const entries = THEME_FIELDS.filter((field) => this.draft[field] !== this.values[field]).map((field) => [field, this.draft[field]]);
			if (entries.length > 0) {
				const setMany = this.scope.setMany;
				if (setMany !== void 0) {
					const ok = await setMany.call(this.scope, entries);
					if (ok === false) failed = true;
				} else for (const [field, next] of entries) {
					const ok = await this.scope.set(field, next);
					if (ok === false) {
						failed = true;
						break;
					}
				}
			}
		} finally {
			this.saving = false;
			this.touched = false;
			if (failed) this.error = "write";
			this.sync();
		}
	}
	/** Wire the controller: subscribe the scope and expose the form actions. */
	mount() {
		const dispose = this.scope.subscribe(() => this.sync());
		return {
			dispose,
			actions: {
				setField: (field, value) => this.setField(field, value),
				applyFontPreset: (id) => this.applyFontPreset(id),
				randomInspiration: () => this.randomInspiration(),
				resetGroup: (group) => this.resetGroup(group),
				preview: () => this.preview(),
				applyPreset: (id) => this.applyPreset(id),
				saveMyPreset: (name) => {
					this.saveMyPreset(name);
				},
				removeMyPreset: (id) => {
					this.removeMyPreset(id);
				},
				applyMyPreset: (id) => this.applyMyPreset(id),
				cancelPreview: () => this.cancelPreview(),
				save: () => {
					this.save();
				},
				resetAll: () => {
					this.resetAll();
				}
			}
		};
	}
};

//#endregion
//#region src/client/preset-preview.ts
const TRUSTING = {
	color: () => true,
	image: () => true
};
/** Every surface at full opacity (the material is off). */
const NO_MATERIAL = { alphaScale: 1 };
/** A box-shadow layer that paints nothing (for the shadowless level inside a shadow list). */
const NO_SHADOW = "0 0 0 transparent";
/** The engine's own value checks; environments without CSS.supports trust every value. */
const cssSupports = typeof CSS !== "undefined" && typeof CSS.supports === "function" ? {
	color: (value) => CSS.supports("color", value),
	image: (value) => CSS.supports("background-image", value)
} : TRUSTING;
/**
* The material context a preview is painted in. While the liquid-glass
* material owns the surfaces it scales the five surface alphas by the
* remaining transparency (see alphaOf in liquid-glass.ts); a preview painted
* without that scale would show more surface than the interface does.
* @param config - the effective config the theme runs in (undefined = off).
* @returns the alpha multiplier to paint with.
*/
function previewMaterialOf(config) {
	if (config === void 0 || !config.liquidGlassEnabled) return NO_MATERIAL;
	const base = clampNumber(config.liquidGlassBase, 0, 100, 0);
	return base === 0 ? NO_MATERIAL : { alphaScale: (100 - base) / 100 };
}
const escapeUrl = (text) => text.replaceAll("\"", "\\\"");
/**
* Paint one theme. Mirrors applyConfig value-for-value: every alpha is the
* one the applier would write, the dark brand colour is the one the dark
* theme's ramp resolves to, and an invalid free-text knob degrades the same
* way the interface does (an unusable gradient paints nothing) instead of
* blanking the whole preview.
* @param config - a normalized config.
* @param options - material context, shadow scale and value checks.
* @returns the `--pv-*` custom properties for the preview stylesheets.
*/
function themePreviewVars(config, options = {}) {
	const { material = NO_MATERIAL, shadowScale = 1, supports = TRUSTING } = options;
	const percent = (value) => `${Math.round(Math.min(100, Math.max(0, value)) * material.alphaScale)}%`;
	const ink = (token, alpha) => `color-mix(in srgb, ${token} ${percent(alpha)}, transparent)`;
	const scrim = (value) => `${Math.round(Math.min(100, Math.max(0, value)))}%`;
	const accent = supports.color(config.accent) ? config.accent : "var(--dsw-alias-brand-primary)";
	const darkAccent = config.darkAccent !== "" && supports.color(config.darkAccent) ? config.darkAccent : `color-mix(in srgb, ${accent} 78%, white)`;
	const wallpaperUrl = config.wallpaper === "" ? "none" : `url("${escapeUrl(config.wallpaper)}")`;
	const wash = config.gradient === "" ? `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 33%, transparent))` : config.gradient;
	const radius = CORNER_RADIUS_PX[config.cornerRadius] ?? 10;
	const scaled = config.surfaceShadow === "inherit" ? void 0 : surfaceShadowCss(SURFACE_SHADOW_RECIPE[config.surfaceShadow], shadowScale);
	const shadow = scaled === void 0 ? "var(--dsw-shadow-lv2)" : scaled === "none" ? NO_SHADOW : scaled;
	return {
		"--pv-wallpaper": wallpaperUrl !== "none" && supports.image(wallpaperUrl) ? wallpaperUrl : "none",
		"--pv-tone": config.wallpaperTone === "inherit" ? "none" : WALLPAPER_TONE_CSS[config.wallpaperTone] ?? "none",
		"--pv-wash": supports.image(wash) ? wash : "none",
		"--pv-scrim": `light-dark(transparent, color-mix(in srgb, var(--dsu-pv-ink) ${scrim(config.darkScrim)}, transparent))`,
		"--pv-main-fill": `light-dark(${ink("var(--dsu-pv-base)", config.surfaceOpacity)}, ${ink("var(--dsu-pv-base)", config.darkSurfaceOpacity ?? config.surfaceOpacity)})`,
		"--pv-side-fill": ink("var(--dsu-pv-side)", config.sidebarOpacity),
		"--pv-chat-fill": ink("var(--dsu-pv-base)", config.chatSurfaceOpacity),
		"--pv-input-fill": ink("var(--dsu-pv-input)", config.inputOpacity),
		"--pv-accent": accent,
		"--pv-brand": `light-dark(${accent}, ${darkAccent})`,
		"--pv-radius": `${radius}px`,
		"--pv-shadow": shadow,
		"--pv-blur": `${clampNumber(config.wallpaperBlur, 0, 60, 0)}px`,
		"--pv-saturate": String(GLASS_LEVELS$1[config.glass]?.saturate ?? 1.25),
		"--pv-vignette": config.vignette ? "1" : "0",
		"--pv-scrollbar": config.scrollbarAccent ? "0.3" : "0"
	};
}
/**
* Paint a preset for the gallery: its partial config over the shipped
* defaults, in the material context the app currently runs in (clicking the
* preset keeps that material, so its thumbnail must too).
* @param preset - a preset's partial config.
* @param material - the running app's material context.
* @param shadowScale - shadow geometry multiplier for the thumbnail.
* @param supports - value checks for free-text knobs.
* @returns the `--pv-*` custom properties for the preset's thumbnail.
*/
function presetPreviewVars(preset, material, shadowScale, supports = TRUSTING) {
	return themePreviewVars(normalizeConfig(void 0, preset), {
		material,
		shadowScale,
		supports
	});
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\appearance\AppearancePreview.module.css.mjs
const css$19 = ".AppearancePreview_mock{--pv-side-w: 22%;position:relative;height:128px;overflow:hidden;contain:layout paint;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--pv-radius, 12px);background-color:var(--dsu-pv-canvas);background-image:var(--dsu-pv-grain),linear-gradient(var(--pv-scrim) 0 0),var(--pv-wash),var(--pv-tone),var(--pv-wallpaper),linear-gradient(var(--pv-main-fill) 0 0);background-position:0 0,0 0,0 0,0 0,center,0 0;background-size:160px 160px,auto,auto,auto,cover,auto;background-repeat:repeat,no-repeat,no-repeat,no-repeat,no-repeat,no-repeat;background-blend-mode:overlay,normal,normal,normal,normal,normal;box-shadow:var(--pv-shadow),inset 0 0 18px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) calc(var(--pv-vignette, 0) * 10%),transparent)}.AppearancePreview_window{position:absolute;inset:0;display:flex;line-height:1.4;font-family:var(--dsw-font-family, system-ui, sans-serif);background:var(--pv-side-fill)}.AppearancePreview_sidebar{flex:none;width:var(--pv-side-w);padding:8px 7px;display:flex;flex-direction:column;gap:5px;border-right:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 60%,transparent);background-image:linear-gradient(var(--pv-side-fill) 0 0),linear-gradient(var(--pv-side-fill) 0 0)}.AppearancePreview_navDot{width:10px;height:10px;border-radius:50%;margin-bottom:2px;background:var(--pv-brand)}.AppearancePreview_line{height:3px;border-radius:2px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 55%,transparent)}.AppearancePreview_navActive{height:10px;border-radius:3px;opacity:.85;background:var(--pv-brand)}.AppearancePreview_main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:9px 0 0;background-image:linear-gradient(var(--pv-main-fill) 0 0),linear-gradient(var(--pv-main-fill) 0 0)}.AppearancePreview_topbar{display:flex;align-items:center;justify-content:space-between;gap:6px}.AppearancePreview_title{font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.AppearancePreview_badge{flex:none;padding:1px 6px;border-radius:999px;font-size:.8em;font-weight:600;background:var(--pv-brand);color:var(--dsw-alias-label-primary-foreground)}.AppearancePreview_chat{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px;padding:6px;border-radius:calc(var(--pv-radius, 12px) * .7);border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 55%,transparent);background:var(--pv-chat-fill);-webkit-backdrop-filter:var(--pv-glass, none);backdrop-filter:var(--pv-glass, none);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 45%,transparent),inset 0 -1px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 18%,transparent)}.AppearancePreview_bubbleLeft{width:78%;height:7px;border-radius:4px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 32%,transparent)}.AppearancePreview_bubbleRight{align-self:flex-end;width:55%;height:7px;border-radius:4px;border:1px solid var(--pv-brand);opacity:.85}.AppearancePreview_inputRow{display:flex;align-items:center;gap:6px}.AppearancePreview_inputField{flex:1 1 auto;height:14px;border-radius:calc(var(--pv-radius, 12px) * .45);border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 60%,transparent);background:var(--pv-input-fill)}.AppearancePreview_send{flex:none;width:14px;height:14px;border-radius:50%;background:var(--pv-brand)}";
const tagId$19 = "@linrx-223/dsh-LiquidGlass-ui/AppearancePreview.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$19) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$19;
	tag.textContent = css$19;
	document.head.appendChild(tag);
}
var AppearancePreview_default = {
	mock: "AppearancePreview_mock",
	window: "AppearancePreview_window",
	sidebar: "AppearancePreview_sidebar",
	navDot: "AppearancePreview_navDot",
	line: "AppearancePreview_line",
	navActive: "AppearancePreview_navActive",
	main: "AppearancePreview_main",
	topbar: "AppearancePreview_topbar",
	title: "AppearancePreview_title",
	badge: "AppearancePreview_badge",
	chat: "AppearancePreview_chat",
	bubbleLeft: "AppearancePreview_bubbleLeft",
	bubbleRight: "AppearancePreview_bubbleRight",
	inputRow: "AppearancePreview_inputRow",
	inputField: "AppearancePreview_inputField",
	send: "AppearancePreview_send"
};

//#endregion
//#region src/client/appearance/AppearancePreview.tsx
/** Shadow geometry multiplier for the mini UI (a fraction of the real window). */
const SHADOW_SCALE = .5;
/** Blur multiplier for the mini's glass: the real radius on a canvas this
* small would be sub-pixel, so it is kept legible instead of literal. */
const GLASS_BLUR_SCALE = .5;
const cleanString$1 = (value, fallback) => typeof value === "string" && value !== "" ? value : fallback;
const toNumber = (value, fallback) => typeof value === "number" ? value : fallback;
/** The draft fields the mini mock actually paints (see themePreviewVars and
* the component body): material knobs, code opacity, focus glow, custom CSS
* and vars must not re-render it. */
const PREVIEW_FIELDS = [
	"accent",
	"darkAccent",
	"wallpaper",
	"gradient",
	"cornerRadius",
	"surfaceShadow",
	"wallpaperTone",
	"darkScrim",
	"surfaceOpacity",
	"darkSurfaceOpacity",
	"sidebarOpacity",
	"chatSurfaceOpacity",
	"inputOpacity",
	"fontFamily",
	"codeFontFamily",
	"fontScale",
	"glass",
	"wallpaperBlur",
	"vignette",
	"scrollbarAccent",
	"liquidGlassEnabled",
	"liquidGlassBase"
];
/** Mini interface mock reflecting the staged draft. */
function AppearancePreviewImpl({ config, badgeLabel }) {
	const fontFamily = cleanString$1(config.fontFamily, "");
	const codeFont = cleanString$1(config.codeFontFamily, "");
	const scale = toNumber(config.fontScale, 1);
	const px = (n) => `${Math.round(n * scale)}px`;
	const glass = config.glass === "off" ? "none" : `blur(${Math.round(config.wallpaperBlur * GLASS_BLUR_SCALE * 10) / 10}px) saturate(${GLASS_LEVELS$1[config.glass].saturate})`;
	const previewStyle = themePreviewVars(config, {
		material: previewMaterialOf(config),
		shadowScale: SHADOW_SCALE,
		supports: cssSupports
	});
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		className: AppearancePreview_default.mock,
		style: {
			...previewStyle,
			["--pv-glass"]: glass,
			fontFamily: fontFamily !== "" ? fontFamily : void 0
		},
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: AppearancePreview_default.window,
			style: { fontSize: px(10) },
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: AppearancePreview_default.sidebar,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearancePreview_default.navDot }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearancePreview_default.line }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: AppearancePreview_default.line,
						style: { width: "70%" }
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearancePreview_default.navActive })
				]
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: AppearancePreview_default.main,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearancePreview_default.topbar,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: AppearancePreview_default.title,
							style: { fontFamily: codeFont !== "" ? codeFont : void 0 },
							children: "ui-custom"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: AppearancePreview_default.badge,
							children: badgeLabel
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearancePreview_default.chat,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: AppearancePreview_default.bubbleLeft }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: AppearancePreview_default.bubbleRight }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: AppearancePreview_default.bubbleLeft,
								style: { width: "62%" }
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearancePreview_default.inputRow,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearancePreview_default.inputField }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearancePreview_default.send })]
					})
				]
			})]
		})
	});
}
/** Memoized over only the fields the mock paints, so dragging a slider in a
* section the preview ignores (material, opacity, refine) does not re-render
* the whole thumbnail subtree on every tick. */
const AppearancePreview = (0, react.memo)(AppearancePreviewImpl, (previous, next) => previous.badgeLabel === next.badgeLabel && PREVIEW_FIELDS.every((field) => previous.config[field] === next.config[field]));

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\appearance\AppearanceSection.module.css.mjs
const css$18 = ".AppearanceSection_section{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.AppearanceSection_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.AppearanceSection_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.AppearanceSection_preference{padding:12px 14px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-bg-base) 78%,transparent)}.AppearanceSection_card{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px);padding:var(--dsu-space-3, 12px);border-radius:18px}.AppearanceSection_row{display:grid;grid-template-columns:var(--dsu-label-col, 140px) minmax(0,1fr);gap:var(--dsu-space-2, 8px);align-items:center}.AppearanceSection_groupHeader{display:flex;align-items:center;justify-content:space-between;gap:10px}.AppearanceSection_groupReset{flex:none;height:24px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:22px;white-space:nowrap;cursor:pointer;transition:border-color .12s ease,color .12s ease}.AppearanceSection_groupReset:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}.AppearanceSection_groupReset:disabled{cursor:default;opacity:.5}.AppearanceSection_inspire{flex:none;height:24px;padding:0 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);color:var(--dsw-alias-brand-primary);font-size:11px;line-height:22px;white-space:nowrap;cursor:pointer;transition:background .12s ease}.AppearanceSection_inspire:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}.AppearanceSection_inspire:disabled{cursor:default;opacity:.5}.AppearanceSection_label{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.AppearanceSection_hint{grid-column:2;margin:-4px 0 0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.AppearanceSection_slider{display:flex;align-items:center;gap:10px}.AppearanceSection_text{box-sizing:border-box;height:var(--dsu-control-h, 32px);padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);color:var(--dsw-alias-label-primary);font-size:var(--dsu-font-md, 13px);line-height:30px;font-family:var(--dsw-font-family, system-ui, sans-serif)}.AppearanceSection_select:focus-visible{outline-offset:-2px!important;box-shadow:var(--select-shadow, none)!important}.AppearanceSection_select[aria-expanded=true]:focus-visible{outline:none}.AppearanceSection_select{box-sizing:border-box;width:100%;display:inline-flex;align-items:center;gap:10px;height:var(--dsu-control-h, 32px);padding:0 10px 0 12px;border:1px solid var(--select-border, var(--dsw-alias-border-l2));border-radius:var(--select-radius, var(--dsu-control-radius, 6px));background:var(--select-bg, var(--dsw-specific-input-major));box-shadow:var(--select-shadow, none);color:var(--dsw-alias-label-primary);font:inherit;font-size:var(--dsu-font-md, 13px);line-height:20px;text-align:left;cursor:pointer;transition:background .16s ease,border-color .16s ease,box-shadow .16s ease}.AppearanceSection_select:hover:not(:disabled){--select-bg: var(--dsw-alias-interactive-bg-hover)}.AppearanceSection_select:disabled{cursor:default;color:var(--dsw-alias-label-tertiary)}.AppearanceSection_selectLabel{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.AppearanceSection_selectChevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .16s ease}.AppearanceSection_selectOpen .AppearanceSection_selectChevron{transform:rotate(180deg)}.AppearanceSection_selectAnchor{width:100%;min-width:0}.AppearanceSection_selectWide{width:100%;max-width:none}html[data-dsu-lg=\"1\"] .AppearanceSection_select{--select-bg: color-mix(in srgb, var(--dsu-lg-surface, var(--dsw-static-neutral-bluish-00)) calc(var(--dsu-lg-fill, .1) * 190%), transparent);--select-border: color-mix(in srgb, var(--dsu-lg-rim-color, var(--dsw-static-neutral-bluish-00)) calc(var(--dsu-lg-rim-a, .6) * 34%), transparent);--select-radius: calc(var(--dsu-lg-radius, 24px) * .5);--select-shadow: inset 0 1px 0 color-mix(in srgb, var(--dsu-lg-rim-color, var(--dsw-static-neutral-bluish-00)) calc(var(--dsu-lg-rim-a, .6) * 55%), transparent), inset 0 -1px 0 color-mix(in srgb, var(--dsu-lg-edge, var(--dsw-static-neutral-bluish-950)) 16%, transparent), 0 2px 10px color-mix(in srgb, var(--dsu-lg-depth, var(--dsw-static-neutral-bluish-950)) 14%, transparent)}html[data-dsu-lg=\"1\"] .AppearanceSection_select:hover:not(:disabled),html[data-dsu-lg=\"1\"] .AppearanceSection_select.AppearanceSection_selectOpen{--select-bg: color-mix(in srgb, var(--dsu-lg-surface, var(--dsw-static-neutral-bluish-00)) calc(var(--dsu-lg-fill, .1) * 260%), transparent);--select-border: color-mix(in srgb, var(--dsu-lg-rim-color, var(--dsw-static-neutral-bluish-00)) calc(var(--dsu-lg-rim-a, .6) * 55%), transparent)}.AppearanceSection_color{box-sizing:border-box;width:40px;height:var(--dsu-control-h, 32px);padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:none;cursor:pointer}.AppearanceSection_color::-webkit-color-swatch-wrapper{padding:0}.AppearanceSection_color::-webkit-color-swatch{border:none}.AppearanceSection_range{flex:1 1 auto;min-width:0;height:16px;-webkit-appearance:none;appearance:none;background:transparent;cursor:pointer}.AppearanceSection_range::-webkit-slider-runnable-track{height:4px;border-radius:999px;background:linear-gradient(to right,var(--dsw-alias-brand-primary) var(--fill, 0%),var(--dsw-static-neutral-bluish-300) var(--fill, 0%));box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l1)}.AppearanceSection_range::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border-radius:50%;background:var(--dsw-alias-brand-primary);border:2px solid var(--dsw-static-neutral-bluish-00);box-shadow:var(--dsw-shadow-lv1);transition:transform .12s ease,box-shadow .12s ease}.AppearanceSection_range:hover::-webkit-slider-thumb,.AppearanceSection_range:focus-visible::-webkit-slider-thumb{transform:scale(1.18);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 22%,transparent),var(--dsw-shadow-lv2)}.AppearanceSection_range::-moz-range-track{height:4px;border-radius:999px;background:var(--dsw-static-neutral-bluish-300)}.AppearanceSection_range::-moz-range-progress{height:4px;border-radius:999px;background:var(--dsw-alias-brand-primary)}.AppearanceSection_range::-moz-range-thumb{width:12px;height:12px;border:2px solid var(--dsw-static-neutral-bluish-00);border-radius:50%;background:var(--dsw-alias-brand-primary);box-shadow:var(--dsw-shadow-lv1)}body[data-ds-dark-theme] .AppearanceSection_range::-webkit-slider-runnable-track{background:linear-gradient(to right,var(--dsw-alias-brand-primary) var(--fill, 0%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 24%,transparent) var(--fill, 0%));box-shadow:none}body[data-ds-dark-theme] .AppearanceSection_range::-moz-range-track{background:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 24%,transparent)}body[data-ds-dark-theme] .AppearanceSection_range::-webkit-slider-thumb,body[data-ds-dark-theme] .AppearanceSection_range::-moz-range-thumb{border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 90%,transparent);box-shadow:0 0 6px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent),var(--dsw-shadow-lv1)}.AppearanceSection_rangeValue{flex:none;width:44px;text-align:right;font-size:12px;color:var(--dsw-alias-label-secondary)}.AppearanceSection_footer{display:flex;align-items:center;justify-content:flex-end;gap:12px}.AppearanceSection_dirty{font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.AppearanceSection_save{height:30px;padding:0 14px;border:none;border-radius:6px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:13px;line-height:30px;white-space:nowrap;flex:none;cursor:pointer}.AppearanceSection_save:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}.AppearanceSection_save:disabled{cursor:default;opacity:.5}.AppearanceSection_reset{height:28px;padding:0 10px;border:none;border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:28px;white-space:nowrap;flex:none;cursor:pointer}.AppearanceSection_reset:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.AppearanceSection_reset:disabled{cursor:default;opacity:.5}.AppearanceSection_cardTitle{margin:0 0 2px;font-size:14px;line-height:22px;font-weight:600;color:var(--dsw-alias-label-primary)}.AppearanceSection_presetSearch{max-width:320px;margin:4px 0 2px}.AppearanceSection_presetGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));grid-auto-rows:1fr;gap:10px;margin-top:10px}.AppearanceSection_presetItem{position:relative;display:flex;min-width:0}.AppearanceSection_presetItem .AppearanceSection_presetCard{flex:1 1 auto}.AppearanceSection_presetCard{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:0 0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-radius, 10px);background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);cursor:pointer;overflow:hidden;text-align:left;transition:transform .12s ease,border-color .12s ease,box-shadow .12s ease}.AppearanceSection_presetCard:hover:not(:disabled){transform:translateY(-2px);border-color:var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));box-shadow:var(--dsw-shadow-lv2)}.AppearanceSection_presetCardActive,.AppearanceSection_presetCardActive:hover:not(:disabled){transform:none;border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px var(--dsw-alias-brand-primary),0 6px 18px color-mix(in srgb,var(--dsw-alias-brand-primary) 22%,transparent)}.AppearanceSection_presetCard:hover:not(:disabled) .AppearanceSection_presetPreview{filter:saturate(1.05) brightness(1.02)}.AppearanceSection_presetCardActive .AppearanceSection_presetPreview{filter:saturate(1.06) contrast(1.02)}.AppearanceSection_presetBadge{position:absolute;top:6px;left:6px;padding:1px 8px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground);font-size:10px;line-height:16px;font-weight:600;pointer-events:none;z-index:1}.AppearanceSection_presetCard:disabled{cursor:default;opacity:.6}.AppearanceSection_presetPreview{--pv-side-w: 22%;position:relative;display:block;height:64px;flex:none;overflow:hidden;background-color:var(--dsu-pv-canvas);background-image:linear-gradient(var(--pv-side-fill) 0 0),linear-gradient(var(--pv-scrim) 0 0),var(--dsu-pv-noise),var(--pv-wash),var(--pv-tone),var(--pv-wallpaper),linear-gradient(var(--pv-main-fill) 0 0);background-position:0 0,0 0,0 0,0 0,0 0,center,0 0;background-size:auto,auto,96px 96px,auto,auto,cover,auto;background-repeat:no-repeat,no-repeat,repeat,no-repeat,no-repeat,no-repeat,no-repeat;background-blend-mode:normal,normal,overlay,normal,normal,normal,normal;box-shadow:inset 0 0 10px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) calc(var(--pv-vignette, 0) * 10%),transparent);transition:filter .12s ease}.AppearanceSection_presetWindow{position:absolute;inset:9px 11px;display:flex;overflow:hidden;border-radius:calc(var(--pv-radius, 10px) * .8);border:1px solid color-mix(in srgb,var(--dsw-alias-border-l3, var(--dsw-alias-border-l2)) 60%,transparent);box-shadow:var(--pv-shadow),inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 30%,transparent);background-image:linear-gradient(to right,var(--pv-side-fill) 0 var(--pv-side-w),transparent 0),linear-gradient(to right,var(--pv-side-fill) 0 var(--pv-side-w),transparent 0),linear-gradient(to right,transparent 0 var(--pv-side-w),var(--pv-main-fill) 0),linear-gradient(to right,transparent 0 var(--pv-side-w),var(--pv-main-fill) 0)}.AppearanceSection_presetSide{flex:none;width:var(--pv-side-w);box-sizing:border-box;display:flex;flex-direction:column;gap:4px;padding:7px 5px}.AppearanceSection_presetNavLine,.AppearanceSection_presetText{display:block;height:3px;border-radius:2px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 45%,transparent)}.AppearanceSection_presetNavActive{display:block;height:6px;border-radius:3px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 32%,transparent)}.AppearanceSection_presetMain{position:relative;flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px;padding:8px 9px 6px}.AppearanceSection_presetTextShort{width:64%}.AppearanceSection_presetComposer{display:flex;align-items:center;justify-content:flex-end;height:12px;margin-top:auto;padding:0 3px;box-sizing:border-box;border-radius:6px;border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 70%,transparent);background:var(--pv-input-fill)}.AppearanceSection_presetSend{width:7px;height:7px;border-radius:50%;background:var(--pv-brand)}.AppearanceSection_presetThumb{position:absolute;top:18%;right:2px;width:2px;height:36%;border-radius:1px;background:var(--pv-accent);opacity:var(--pv-scrollbar, 0)}.AppearanceSection_presetHeading{display:flex;align-items:center;gap:6px;min-width:0;padding:1px 10px 0}.AppearanceSection_presetName{min-width:0;font-size:12px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.AppearanceSection_presetGlass{flex:none;padding:0 6px;border-radius:var(--dsu-pill-radius, 999px);font-size:10px;line-height:15px;color:var(--pv-brand);background:color-mix(in srgb,var(--pv-brand) 12%,transparent)}.AppearanceSection_presetDesc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;min-height:32px;padding:0 10px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.AppearanceSection_presetSaveRow{display:flex;align-items:center;gap:8px;margin-top:12px}.AppearanceSection_presetNameInput{box-sizing:border-box;flex:1 1 auto;min-width:0;height:28px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);color:var(--dsw-alias-label-primary);font-size:12px;line-height:28px}.AppearanceSection_presetSave{flex:none;height:28px;padding:0 12px;border:none;border-radius:6px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:12px;line-height:28px;white-space:nowrap;cursor:pointer}.AppearanceSection_presetSave:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}.AppearanceSection_presetSave:disabled{cursor:default;opacity:.5}.AppearanceSection_presetRemove{position:absolute;top:6px;right:6px;width:20px;height:20px;padding:0;border:none;border-radius:50%;background:color-mix(in srgb,var(--dsw-alias-bg-overlay) 85%,transparent);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:20px;cursor:pointer;opacity:0;transition:opacity .12s ease}.AppearanceSection_presetItem:hover .AppearanceSection_presetRemove,.AppearanceSection_presetItem:focus-within .AppearanceSection_presetRemove{opacity:1}.AppearanceSection_presetRemove:disabled{cursor:default;opacity:0}.AppearanceSection_presetRemove:hover{color:var(--dsw-alias-label-primary)}.AppearanceSection_swatches{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.AppearanceSection_swatch{width:24px;height:24px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:50%;cursor:pointer;transition:transform .12s ease,box-shadow .12s ease}.AppearanceSection_swatch:hover:not(:disabled){transform:scale(1.15);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,transparent)}.AppearanceSection_swatch:disabled{cursor:default;opacity:.6}.AppearanceSection_previewing{font-size:12px;line-height:18px;color:var(--dsw-alias-state-success-primary)}.AppearanceSection_preview{box-sizing:border-box;height:30px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:none;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:28px;white-space:nowrap;flex:none;cursor:pointer}.AppearanceSection_preview:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.AppearanceSection_preview:disabled{cursor:default;opacity:.5}.AppearanceSection_cancel{height:30px;padding:0 14px;border:1px solid var(--dsw-alias-state-warn-primary);border-radius:6px;background:none;color:var(--dsw-alias-state-warn-primary);font-size:13px;line-height:28px;white-space:nowrap;flex:none;cursor:pointer}.AppearanceSection_cancel:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}.AppearanceSection_cancel:disabled{cursor:default;opacity:.5}.AppearanceSection_writeError{margin:0;padding:8px 10px;border-radius:var(--dsu-control-radius, 6px);border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.AppearanceSection_skeleton{display:flex;flex-direction:column;gap:10px;padding:12px 0}.AppearanceSection_skeletonRow{height:32px;border-radius:var(--dsu-radius, 8px);background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:AppearanceSection_dsuSkeleton 1.4s ease-in-out infinite}@keyframes AppearanceSection_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.AppearanceSection_skeletonRow{animation:none}}@media(max-width:560px){.AppearanceSection_row{grid-template-columns:minmax(0,1fr)}.AppearanceSection_hint{grid-column:1;margin-top:0}.AppearanceSection_presetGrid{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}}";
const tagId$18 = "@linrx-223/dsh-LiquidGlass-ui/AppearanceSection.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$18) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$18;
	tag.textContent = css$18;
	document.head.appendChild(tag);
}
var AppearanceSection_default = {
	section: "AppearanceSection_section",
	heading: "AppearanceSection_heading",
	intro: "AppearanceSection_intro",
	preference: "AppearanceSection_preference",
	card: "AppearanceSection_card",
	row: "AppearanceSection_row",
	groupHeader: "AppearanceSection_groupHeader",
	groupReset: "AppearanceSection_groupReset",
	inspire: "AppearanceSection_inspire",
	label: "AppearanceSection_label",
	hint: "AppearanceSection_hint",
	slider: "AppearanceSection_slider",
	text: "AppearanceSection_text",
	select: "AppearanceSection_select",
	selectLabel: "AppearanceSection_selectLabel",
	selectChevron: "AppearanceSection_selectChevron",
	selectOpen: "AppearanceSection_selectOpen",
	selectAnchor: "AppearanceSection_selectAnchor",
	selectWide: "AppearanceSection_selectWide",
	color: "AppearanceSection_color",
	range: "AppearanceSection_range",
	rangeValue: "AppearanceSection_rangeValue",
	footer: "AppearanceSection_footer",
	dirty: "AppearanceSection_dirty",
	save: "AppearanceSection_save",
	reset: "AppearanceSection_reset",
	cardTitle: "AppearanceSection_cardTitle",
	presetSearch: "AppearanceSection_presetSearch",
	presetGrid: "AppearanceSection_presetGrid",
	presetItem: "AppearanceSection_presetItem",
	presetCard: "AppearanceSection_presetCard",
	presetCardActive: "AppearanceSection_presetCardActive",
	presetPreview: "AppearanceSection_presetPreview",
	presetBadge: "AppearanceSection_presetBadge",
	presetWindow: "AppearanceSection_presetWindow",
	presetSide: "AppearanceSection_presetSide",
	presetNavLine: "AppearanceSection_presetNavLine",
	presetText: "AppearanceSection_presetText",
	presetNavActive: "AppearanceSection_presetNavActive",
	presetMain: "AppearanceSection_presetMain",
	presetTextShort: "AppearanceSection_presetTextShort",
	presetComposer: "AppearanceSection_presetComposer",
	presetSend: "AppearanceSection_presetSend",
	presetThumb: "AppearanceSection_presetThumb",
	presetHeading: "AppearanceSection_presetHeading",
	presetName: "AppearanceSection_presetName",
	presetGlass: "AppearanceSection_presetGlass",
	presetDesc: "AppearanceSection_presetDesc",
	presetSaveRow: "AppearanceSection_presetSaveRow",
	presetNameInput: "AppearanceSection_presetNameInput",
	presetSave: "AppearanceSection_presetSave",
	presetRemove: "AppearanceSection_presetRemove",
	swatches: "AppearanceSection_swatches",
	swatch: "AppearanceSection_swatch",
	previewing: "AppearanceSection_previewing",
	preview: "AppearanceSection_preview",
	cancel: "AppearanceSection_cancel",
	writeError: "AppearanceSection_writeError",
	skeleton: "AppearanceSection_skeleton",
	skeletonRow: "AppearanceSection_skeletonRow",
	dsuSkeleton: "AppearanceSection_dsuSkeleton"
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
			setTheme((current$1) => current$1 === next ? current$1 : next);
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
			setWidth((current$1) => current$1 === track.clientWidth ? current$1 : track.clientWidth);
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\controls\glass\HoldButton.module.css.mjs
const css$17 = ".HoldButton_hold{position:relative;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}.HoldButton_label{position:relative;z-index:1;display:inline-flex;align-items:center;gap:inherit}.HoldButton_progress{position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(90deg,color-mix(in srgb,var(--dsw-alias-brand-primary, #4176e6) 40%,transparent),color-mix(in srgb,var(--dsw-alias-brand-primary, #4176e6) 66%,transparent));transform:scaleX(0);transform-origin:left center;opacity:0}.HoldButton_hold[data-holding=\"1\"] .HoldButton_progress{opacity:1;transform:scaleX(1);transition:transform var(--dsu-hold-ms, .65s) linear,opacity 60ms linear}.HoldButton_hint{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}";
const tagId$17 = "@linrx-223/dsh-LiquidGlass-ui/HoldButton.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$17) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$17;
	tag.textContent = css$17;
	document.head.appendChild(tag);
}
var HoldButton_default = {
	hold: "HoldButton_hold",
	label: "HoldButton_label",
	progress: "HoldButton_progress",
	hint: "HoldButton_hint"
};

//#endregion
//#region src/client/controls/glass/HoldButton.tsx
/**
* One button that fires `onConfirm` after a sustained press or key hold.
* @param props - see HoldButtonProps.
* @returns the button element.
*/
function HoldButton({ onConfirm, holdMs = 650, holdLabel, variant = "ghost", size = "sm", plain = false, className, disabled, children, style, title, "aria-describedby": describedBy,...rest }) {
	const [holding, setHolding] = (0, react.useState)(false);
	const timer$1 = (0, react.useRef)(void 0);
	const confirmed = (0, react.useRef)(false);
	const hintId = (0, react.useId)();
	const cancel = (0, react.useCallback)(() => {
		if (timer$1.current !== void 0) {
			window.clearTimeout(timer$1.current);
			timer$1.current = void 0;
		}
		setHolding(false);
	}, []);
	const start$1 = (0, react.useCallback)(() => {
		if (disabled === true || timer$1.current !== void 0) return;
		confirmed.current = false;
		setHolding(true);
		timer$1.current = window.setTimeout(() => {
			timer$1.current = void 0;
			confirmed.current = true;
			setHolding(false);
			onConfirm();
		}, holdMs);
	}, [
		disabled,
		holdMs,
		onConfirm
	]);
	(0, react.useEffect)(() => () => {
		if (timer$1.current !== void 0) window.clearTimeout(timer$1.current);
	}, []);
	const onPointerDown = (event) => {
		if (event.button !== 0 || disabled === true) return;
		start$1();
	};
	const onKeyDown = (event) => {
		if (event.key !== " " && event.key !== "Enter") return;
		event.preventDefault();
		if (!event.repeat) start$1();
	};
	const onKeyUp = (event) => {
		if (event.key !== " " && event.key !== "Enter") return;
		event.preventDefault();
		if (confirmed.current) {
			confirmed.current = false;
			return;
		}
		cancel();
	};
	const content = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		className: HoldButton_default.label,
		children
	}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		className: HoldButton_default.progress,
		"aria-hidden": "true"
	})] });
	const triggerProps = {
		...rest,
		type: rest.type ?? "button",
		disabled,
		className: [HoldButton_default.hold, className ?? ""].filter(Boolean).join(" "),
		style: {
			...style,
			["--dsu-hold-ms"]: `${holdMs}ms`
		},
		"data-holding": holding ? "1" : void 0,
		title: holdLabel ?? title,
		"aria-describedby": holdLabel !== void 0 ? hintId : describedBy,
		onClick: (event) => {
			event.preventDefault();
		},
		onPointerDown,
		onPointerUp: cancel,
		onPointerCancel: cancel,
		onPointerLeave: cancel,
		onContextMenu: cancel,
		onKeyDown,
		onKeyUp,
		onBlur: cancel
	};
	if (plain) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
		...triggerProps,
		children: content
	}), holdLabel !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		id: hintId,
		className: HoldButton_default.hint,
		children: holdLabel
	}) : null] });
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
		...triggerProps,
		variant,
		size,
		children: content
	}), holdLabel !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		id: hintId,
		className: HoldButton_default.hint,
		children: holdLabel
	}) : null] });
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\appearance\LiquidGlassPanel.module.css.mjs
const css$16 = ".LiquidGlassPanel_lgSection{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.LiquidGlassPanel_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.LiquidGlassPanel_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.LiquidGlassPanel_row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 0}.LiquidGlassPanel_rowDivider{border-top:1px solid var(--dsw-alias-border-l2)}.LiquidGlassPanel_rowDisabled{opacity:.5}.LiquidGlassPanel_rowText{min-width:0}.LiquidGlassPanel_title{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.LiquidGlassPanel_desc{margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.LiquidGlassPanel_surfaceSelect{flex:none;max-width:100%}.LiquidGlassPanel_presets{display:inline-flex;gap:6px;flex:none}.LiquidGlassPanel_preset{display:inline-flex;align-items:center;gap:6px;height:var(--dsu-control-h, 32px);padding:0 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-pill-radius, 999px);background:transparent;font:inherit;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);cursor:pointer;transition:background-color .16s ease,border-color .16s ease,color .16s ease}.LiquidGlassPanel_preset:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}.LiquidGlassPanel_preset:disabled{cursor:default;color:var(--dsw-alias-label-tertiary)}.LiquidGlassPanel_selector{display:inline-flex;align-items:center;gap:12px;height:var(--dsu-control-h, 32px);padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);font:inherit;font-size:var(--dsu-font-md, 13px);line-height:20px;color:var(--dsw-alias-label-primary);cursor:pointer}.LiquidGlassPanel_selector:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}.LiquidGlassPanel_lgGroup{padding:10px 0;border-top:1px solid var(--dsw-alias-border-l2)}.LiquidGlassPanel_lgGroupTitle{margin-bottom:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.LiquidGlassPanel_lgSliderRow{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:9px 0}.LiquidGlassPanel_lgControl{flex:none;min-width:0;display:inline-flex;align-items:center;gap:8px;box-sizing:border-box;padding-inline:6px 14px}.LiquidGlassPanel_lgControl .LiquidGlassPanel_lgRange{flex:none;width:160px;min-width:0}.LiquidGlassPanel_lgValue{flex:none;min-width:3ch;text-align:right;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}.LiquidGlassPanel_lgUnit{flex:none;min-width:2ch;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.LiquidGlassPanel_lgDim{opacity:.5;pointer-events:none}.LiquidGlassPanel_lgSwatch{flex:none;width:18px;height:18px;border-radius:6px;border:1px solid color-mix(in srgb,var(--dsu-lg-edge, var(--dsw-alias-border-l3)) 55%,transparent)}.LiquidGlassPanel_lgSwatch[data-preset=clear]{background:color-mix(in srgb,var(--dsu-lg-edge, var(--dsw-alias-border-l3)) 30%,transparent)}.LiquidGlassPanel_lgSwatch[data-preset=frosted]{background:color-mix(in srgb,var(--dsu-lg-edge, var(--dsw-alias-border-l3)) 50%,transparent)}.LiquidGlassPanel_lgSwatch[data-preset=thick]{background:color-mix(in srgb,var(--dsu-lg-edge, var(--dsw-alias-border-l3)) 70%,transparent)}.LiquidGlassPanel_lgError{margin:0;padding:8px 10px;border-radius:var(--dsu-control-radius, 6px);border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.LiquidGlassPanel_lgNote{margin:4px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}@media(max-width:560px){.LiquidGlassPanel_row,.LiquidGlassPanel_lgSliderRow{flex-wrap:wrap}.LiquidGlassPanel_lgControl{width:100%}.LiquidGlassPanel_lgControl .LiquidGlassPanel_lgRange{flex:1 1 auto;width:auto}.LiquidGlassPanel_presets{flex-wrap:wrap}}";
const tagId$16 = "@linrx-223/dsh-LiquidGlass-ui/LiquidGlassPanel.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$16) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$16;
	tag.textContent = css$16;
	document.head.appendChild(tag);
}
var LiquidGlassPanel_default = {
	lgSection: "LiquidGlassPanel_lgSection",
	heading: "LiquidGlassPanel_heading",
	intro: "LiquidGlassPanel_intro",
	row: "LiquidGlassPanel_row",
	rowDivider: "LiquidGlassPanel_rowDivider",
	rowDisabled: "LiquidGlassPanel_rowDisabled",
	rowText: "LiquidGlassPanel_rowText",
	title: "LiquidGlassPanel_title",
	desc: "LiquidGlassPanel_desc",
	surfaceSelect: "LiquidGlassPanel_surfaceSelect",
	presets: "LiquidGlassPanel_presets",
	preset: "LiquidGlassPanel_preset",
	selector: "LiquidGlassPanel_selector",
	lgGroup: "LiquidGlassPanel_lgGroup",
	lgGroupTitle: "LiquidGlassPanel_lgGroupTitle",
	lgSliderRow: "LiquidGlassPanel_lgSliderRow",
	lgControl: "LiquidGlassPanel_lgControl",
	lgRange: "LiquidGlassPanel_lgRange",
	lgValue: "LiquidGlassPanel_lgValue",
	lgUnit: "LiquidGlassPanel_lgUnit",
	lgDim: "LiquidGlassPanel_lgDim",
	lgSwatch: "LiquidGlassPanel_lgSwatch",
	lgError: "LiquidGlassPanel_lgError",
	lgNote: "LiquidGlassPanel_lgNote"
};

//#endregion
//#region src/client/appearance/LiquidGlassPanel.tsx
/** Slider rows, in display order. */
const LG_SLIDERS = [
	{
		field: "liquidGlassBase",
		min: 0,
		max: 100,
		step: 1,
		unit: "%",
		title: "lgBaseTitle",
		desc: "lgBaseDesc"
	},
	{
		field: "liquidGlassFill",
		min: 0,
		max: 60,
		step: 1,
		unit: "%",
		title: "lgFillTitle",
		desc: "lgFillDesc"
	},
	{
		field: "liquidGlassBlur",
		min: 0,
		max: 60,
		step: 1,
		unit: "px",
		title: "lgBlurTitle",
		desc: "lgBlurDesc"
	},
	{
		field: "liquidGlassSaturate",
		min: 100,
		max: 300,
		step: 5,
		unit: "%",
		title: "lgSatTitle",
		desc: "lgSatDesc"
	},
	{
		field: "liquidGlassBrightness",
		min: 80,
		max: 140,
		step: 1,
		unit: "%",
		title: "lgBrightTitle",
		desc: "lgBrightDesc"
	},
	{
		field: "liquidGlassRefractionHeight",
		min: 0,
		max: 48,
		step: 1,
		unit: "px",
		title: "lgRhTitle",
		desc: "lgRhDesc"
	},
	{
		field: "liquidGlassRefractionAmount",
		min: 0,
		max: 40,
		step: 1,
		unit: "px",
		title: "lgRaTitle",
		desc: "lgRaDesc"
	},
	{
		field: "liquidGlassDispersion",
		min: 0,
		max: 10,
		step: 1,
		unit: "",
		title: "lgDispTitle",
		desc: "lgDispDesc"
	},
	{
		field: "liquidGlassRim",
		min: 0,
		max: 100,
		step: 1,
		unit: "%",
		title: "lgRimTitle",
		desc: "lgRimDesc"
	},
	{
		field: "liquidGlassSheen",
		min: 0,
		max: 100,
		step: 1,
		unit: "%",
		title: "lgSheenTitle",
		desc: "lgSheenDesc"
	},
	{
		field: "liquidGlassSheenSpeed",
		min: 4,
		max: 30,
		step: 1,
		unit: "s",
		title: "lgSpeedTitle",
		desc: "lgSpeedDesc"
	},
	{
		field: "liquidGlassRadius",
		min: 8,
		max: 40,
		step: 1,
		unit: "px",
		title: "lgRadiusTitle",
		desc: "lgRadiusDesc"
	},
	{
		field: "liquidGlassShadow",
		min: 0,
		max: 100,
		step: 1,
		unit: "%",
		title: "lgShadowTitle",
		desc: "lgShadowDesc"
	}
];
/** Three display groups: material / edge / light (13 knobs no longer read as a debug table). */
const LG_GROUPS = [
	{
		key: "material",
		title: "lgGroupMaterial",
		fields: [
			"liquidGlassBase",
			"liquidGlassFill",
			"liquidGlassBlur",
			"liquidGlassSaturate",
			"liquidGlassBrightness"
		]
	},
	{
		key: "edge",
		title: "lgGroupEdge",
		fields: [
			"liquidGlassRefractionHeight",
			"liquidGlassRefractionAmount",
			"liquidGlassDispersion",
			"liquidGlassRadius"
		]
	},
	{
		key: "light",
		title: "lgGroupLight",
		fields: [
			"liquidGlassRim",
			"liquidGlassSheen",
			"liquidGlassSheenSpeed",
			"liquidGlassShadow"
		]
	}
];
const SLIDER_BY_FIELD = new Map(LG_SLIDERS.map((slider) => [slider.field, slider]));
/** Preset label / description locale keys. */
const LG_PRESET_META = {
	clear: {
		label: "lgPresetClear",
		desc: "lgPresetClearDesc"
	},
	frosted: {
		label: "lgPresetFrosted",
		desc: "lgPresetFrostedDesc"
	},
	thick: {
		label: "lgPresetThick",
		desc: "lgPresetThickDesc"
	}
};
/** Render the liquid-glass settings block. */
function LiquidGlassPanel({ liquid, setLiquid, previewLiquid, resetLiquid, applyLiquidPreset, t }) {
	const [draft, setDraft] = (0, react.useState)({});
	const [failed, setFailed] = (0, react.useState)(false);
	const draftRef = (0, react.useRef)(draft);
	draftRef.current = draft;
	const timers = (0, react.useRef)({});
	/** Persist through the injected action and surface a rejected write. */
	const persist = (field, next) => {
		Promise.resolve(setLiquid(field, next)).then((ok) => {
			setFailed(ok === false);
		}).catch(() => setFailed(true));
	};
	const runBulk = (task) => {
		Promise.resolve(task).then((ok) => {
			setFailed(ok === false);
		}).catch(() => setFailed(true));
	};
	/** Drop every pending debounce + staged override (reset / preset bundle). */
	const clearPending = () => {
		for (const timer$1 of Object.values(timers.current)) window.clearTimeout(timer$1);
		timers.current = {};
		setDraft({});
	};
	(0, react.useEffect)(() => () => {
		const pending = { ...timers.current };
		timers.current = {};
		for (const [field, timer$1] of Object.entries(pending)) {
			window.clearTimeout(timer$1);
			const next = draftRef.current[field];
			if (next !== void 0) Promise.resolve(setLiquid(field, next)).catch(() => {});
		}
	}, []);
	(0, react.useEffect)(() => {
		setDraft((current$1) => {
			let changed = false;
			const next = { ...current$1 };
			for (const field of Object.keys(current$1)) {
				const external = liquid?.[field];
				if (external === current$1[field] && !(field in timers.current)) {
					delete next[field];
					changed = true;
				}
			}
			return changed ? next : current$1;
		});
	}, [liquid]);
	const value = (field, fallback) => {
		if (field in draft) return draft[field];
		const current$1 = liquid?.[field];
		return current$1 === void 0 || current$1 === null ? fallback : current$1;
	};
	const push = (field, next, immediate = false) => {
		setDraft((current$1) => {
			return {
				...current$1,
				[field]: next
			};
		});
		previewLiquid(field, next);
		const pending = timers.current[field];
		if (pending !== void 0) window.clearTimeout(pending);
		timers.current[field] = window.setTimeout(() => {
			delete timers.current[field];
			persist(field, next);
		}, immediate ? 0 : 240);
	};
	const enabled = value("liquidGlassEnabled", false) === true;
	const row = (className, title, desc, control, key) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: LiquidGlassPanel_default.rowText,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: LiquidGlassPanel_default.title,
				children: t(title)
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: LiquidGlassPanel_default.desc,
				children: t(desc)
			})]
		}), control]
	}, key);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassAccordion, {
		title: t("lgTitle"),
		defaultOpen: true,
		className: LiquidGlassPanel_default.lgSection,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: LiquidGlassPanel_default.intro,
				children: t("lgIntro")
			}),
			failed ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: LiquidGlassPanel_default.lgError,
				role: "alert",
				children: t("lgSaveFailed")
			}) : null,
			row(`${LiquidGlassPanel_default.row} ${LiquidGlassPanel_default.rowDivider}`, "lgToggleTitle", "lgToggleDesc", /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
				checked: enabled,
				onChange: (next) => push("liquidGlassEnabled", next, true),
				label: t("lgToggleTitle")
			})),
			row(`${LiquidGlassPanel_default.row} ${LiquidGlassPanel_default.rowDivider} ${enabled ? "" : LiquidGlassPanel_default.rowDisabled}`, "lgPresetTitle", "lgPresetDesc", /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: LiquidGlassPanel_default.presets,
				role: "group",
				"aria-label": t("lgPresetTitle"),
				children: LG_PRESETS.map((preset) => {
					const meta = LG_PRESET_META[preset.id];
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassButton, {
						size: "sm",
						variant: "quiet",
						disabled: !enabled,
						title: t(meta.desc),
						onClick: () => {
							clearPending();
							runBulk(applyLiquidPreset(preset.id));
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: LiquidGlassPanel_default.lgSwatch,
							"data-preset": preset.id,
							"aria-hidden": true
						}), t(meta.label)]
					}, preset.id);
				})
			})),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: enabled ? "" : LiquidGlassPanel_default.lgDim,
				children: [
					LG_GROUPS.map((group) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: LiquidGlassPanel_default.lgGroup,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: LiquidGlassPanel_default.lgGroupTitle,
								children: t(group.title)
							}),
							group.fields.map((field) => {
								const slider = SLIDER_BY_FIELD.get(field);
								if (slider === void 0) return null;
								const current$1 = Number(value(slider.field, LG_NUMBERS[slider.field][2]));
								return row(LiquidGlassPanel_default.lgSliderRow, slider.title, slider.desc, /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: LiquidGlassPanel_default.lgControl,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSlider, {
											className: LiquidGlassPanel_default.lgRange,
											min: slider.min,
											max: slider.max,
											step: slider.step,
											disabled: !enabled,
											showValue: false,
											ariaLabel: t(slider.title),
											value: current$1,
											onChange: (next) => push(slider.field, next)
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: LiquidGlassPanel_default.lgValue,
											children: current$1
										}),
										slider.unit !== "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: LiquidGlassPanel_default.lgUnit,
											children: slider.unit
										}) : null
									]
								}), slider.field);
							}),
							group.key === "light" ? row(LiquidGlassPanel_default.lgSliderRow, "lgDepthTitle", "lgDepthDesc", /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
								checked: value("liquidGlassDepth", true) !== false,
								onChange: (next) => push("liquidGlassDepth", next, true),
								label: t("lgDepthTitle"),
								disabled: !enabled
							}), "depth") : null
						]
					}, group.key)),
					row(LiquidGlassPanel_default.lgSliderRow, "lgSurfacesTitle", "lgSurfacesDesc", /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
						multiple: true,
						label: t("lgSurfacesTitle"),
						values: LG_SURFACES.filter((surface) => value(surface.field, surface.defaultOn) === true).map((surface) => surface.key),
						options: LG_SURFACES.map((surface) => ({
							id: surface.key,
							label: t(`lgSurface_${surface.key}`)
						})),
						onToggle: (key) => {
							const surface = LG_SURFACES.find((entry) => entry.key === key);
							if (surface === void 0) return;
							push(surface.field, value(surface.field, surface.defaultOn) !== true, true);
						},
						disabled: !enabled,
						className: LiquidGlassPanel_default.surfaceSelect
					})),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: LiquidGlassPanel_default.lgNote,
						children: t("lgNote")
					})
				]
			}),
			row(`${LiquidGlassPanel_default.row} ${LiquidGlassPanel_default.rowDivider}`, "lgResetTitle", "lgResetDesc", /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HoldButton, {
				size: "sm",
				variant: "ghost",
				holdLabel: t("holdToConfirm"),
				onConfirm: () => {
					clearPending();
					runBulk(resetLiquid());
				},
				children: t("lgReset")
			}))
		]
	});
}

//#endregion
//#region src/client/appearance/AppearanceSection.tsx
const GLASS_OPTIONS = [
	{
		id: "off",
		label: "glass.off"
	},
	{
		id: "light",
		label: "glass.light"
	},
	{
		id: "frosted",
		label: "glass.frosted"
	},
	{
		id: "mica",
		label: "glass.mica"
	}
];
const SLIDERS = [
	{
		field: "surfaceOpacity",
		label: "surfaceOpacity"
	},
	{
		field: "sidebarOpacity",
		label: "sidebarOpacity"
	},
	{
		field: "chatSurfaceOpacity",
		label: "chatSurfaceOpacity"
	},
	{
		field: "inputOpacity",
		label: "inputOpacity"
	},
	{
		field: "codeBlockOpacity",
		label: "codeBlockOpacity"
	},
	{
		field: "darkSurfaceOpacity",
		label: "darkSurfaceOpacity"
	}
];
const TONE_OPTIONS = [
	{
		id: "inherit",
		label: "tone.inherit"
	},
	{
		id: "soft",
		label: "tone.soft"
	},
	{
		id: "dim",
		label: "tone.dim"
	},
	{
		id: "bright",
		label: "tone.bright"
	}
];
/** Shadow geometry multiplier for the gallery thumbnails (the real window is several times wider). */
const THUMB_SHADOW_SCALE = .25;
/** Label of the default glass level (an unknown level reads as the default one). */
const DEFAULT_GLASS_LABEL = GLASS_OPTIONS.find((option) => option.id === DEFAULTS.glass)?.label ?? "glass.frosted";
/** Locale key of a preset's glass level. */
const glassLabelKey = (glass) => GLASS_OPTIONS.find((option) => option.id === glass)?.label ?? DEFAULT_GLASS_LABEL;
const previewStyleOf = (vars) => vars;
/** One parameter-group card with a "恢复本组默认" action. */
function GroupCard({ title, resetLabel, group, writable, onReset, children }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassCard, {
		className: AppearanceSection_default.card,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: AppearanceSection_default.groupHeader,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
				className: AppearanceSection_default.cardTitle,
				children: title
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
				size: "sm",
				variant: "ghost",
				disabled: !writable,
				onClick: () => onReset(group),
				children: resetLabel
			})]
		}), children]
	});
}
/**
* One preset-card: a real button (keyboard Enter/Space) with an optional
* remove action rendered as a sibling — never nested inside the button. The
* thumbnail is a miniature of the real window: the strip is the wallpaper
* under the frame (canvas → body surface → gradient → dark scrim → frame
* fill), the inset window stacks the columns' translucent fills over it, so
* lightness, hue, radius, shadow and accent read the same here as after the
* click (see preset-preview.ts).
* Memoized: a slider drag re-renders the section on every tick, and only the
* card whose paint model changed needs to re-render.
*/
const PresetCard = (0, react.memo)(function PresetCard$1({ id, name, description, glassLabel, active, badge, disabled, previewStyle, onSelect, onRemove, removeLabel, removeHoldLabel }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: AppearanceSection_default.presetItem,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
			type: "button",
			className: `${AppearanceSection_default.presetCard}${active ? ` ${AppearanceSection_default.presetCardActive}` : ""}`,
			style: previewStyle,
			disabled,
			"aria-pressed": active,
			onClick: () => onSelect(id),
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: AppearanceSection_default.presetPreview,
					"aria-hidden": "true",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: AppearanceSection_default.presetWindow,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: AppearanceSection_default.presetSide,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.presetNavActive }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.presetNavLine })]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: AppearanceSection_default.presetMain,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.presetText }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: `${AppearanceSection_default.presetText} ${AppearanceSection_default.presetTextShort}` }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.presetThumb }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: AppearanceSection_default.presetComposer,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.presetSend })
								})
							]
						})]
					})
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
					className: AppearanceSection_default.presetHeading,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: AppearanceSection_default.presetName,
						children: name
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: AppearanceSection_default.presetGlass,
						children: glassLabel
					})]
				}),
				active ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassBadge, {
					accent: true,
					className: AppearanceSection_default.presetBadge,
					children: badge
				}) : null,
				description !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: AppearanceSection_default.presetDesc,
					children: description
				}) : null
			]
		}), onRemove !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HoldButton, {
			plain: true,
			className: AppearanceSection_default.presetRemove,
			"aria-label": removeLabel,
			disabled,
			holdLabel: removeHoldLabel,
			onConfirm: () => onRemove(id),
			children: "✕"
		}) : null]
	});
});
/**
* Render the appearance section content.
* @param props - composed slot props + injected controller face.
* @returns the section element tree.
*/
function AppearanceSection({ t, useAppearance, setField, applyFontPreset, randomInspiration, resetGroup, preview, applyPreset, saveMyPreset, removeMyPreset, applyMyPreset, cancelPreview, save, resetAll, renderSlot, close, setLiquid, previewLiquid, resetLiquid, applyLiquidPreset }) {
	const state$2 = useAppearance((value) => value);
	const translator = t;
	const draft = state$2.draft;
	const [presetName, setPresetName] = (0, react.useState)("");
	const [presetQuery, setPresetQuery] = (0, react.useState)("");
	const num$1 = (field, fallback) => typeof draft[field] === "number" ? draft[field] : fallback;
	const str = (field, fallback) => typeof draft[field] === "string" ? draft[field] : fallback;
	const bool = (field, fallback) => typeof draft[field] === "boolean" ? draft[field] : fallback;
	const accent = str("accent", DEFAULTS.accent);
	const swatches = (0, react.useMemo)(() => harmonySwatches(accent), [accent]);
	const handlePreset = (0, react.useCallback)((id) => {
		applyPreset(id);
	}, [applyPreset]);
	const handleMyPreset = (0, react.useCallback)((id) => {
		applyMyPreset(id);
	}, [applyMyPreset]);
	const handleRemoveMyPreset = (0, react.useCallback)((id) => {
		removeMyPreset(id);
	}, [removeMyPreset]);
	const handleSaveMyPreset = () => {
		saveMyPreset(presetName);
		setPresetName("");
	};
	const handlePreview = () => {
		preview();
		close();
	};
	const alphaScale = previewMaterialOf(state$2.shown).alphaScale;
	const presetThumbs = (0, react.useMemo)(() => Object.fromEntries(PRESETS.map((preset) => [preset.id, previewStyleOf(presetPreviewVars(preset.config, { alphaScale }, THUMB_SHADOW_SCALE, cssSupports))])), [alphaScale]);
	const myThumbs = (0, react.useMemo)(() => Object.fromEntries(state$2.myPresets.map((preset) => [preset.id, previewStyleOf(presetPreviewVars(preset.config, { alphaScale }, THUMB_SHADOW_SCALE, cssSupports))])), [state$2.myPresets, alphaScale]);
	const activeStyle = (0, react.useMemo)(() => previewStyleOf(themePreviewVars(state$2.shown, {
		material: previewMaterialOf(state$2.shown),
		shadowScale: THUMB_SHADOW_SCALE,
		supports: cssSupports
	})), [state$2.shown]);
	const presetMatches = (0, react.useMemo)(() => {
		const query = presetQuery.trim().toLowerCase();
		if (query === "") return {
			shipped: PRESETS,
			mine: state$2.myPresets
		};
		return {
			shipped: PRESETS.filter((preset) => `${translator(preset.nameKey)} ${translator(preset.descriptionKey)}`.toLowerCase().includes(query)),
			mine: state$2.myPresets.filter((preset) => preset.name.toLowerCase().includes(query))
		};
	}, [
		presetQuery,
		state$2.myPresets,
		translator
	]);
	const fontPresetId = FONT_PRESETS.find((preset) => preset.uiFont === str("fontFamily", "") && preset.codeFont === str("codeFontFamily", ""))?.id ?? "__custom__";
	const toneOptionRows = (0, react.useMemo)(() => TONE_OPTIONS.map((option) => ({
		id: option.id,
		label: translator(option.label)
	})), [translator]);
	const fontOptionRows = (0, react.useMemo)(() => [...FONT_PRESETS.map((preset) => ({
		id: preset.id,
		label: translator(preset.nameKey)
	})), {
		id: "__custom__",
		label: translator("fontCustom")
	}], [translator]);
	const editable = state$2.writable && !state$2.saving;
	if (state$2.status === "loading") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: AppearanceSection_default.section,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
			className: AppearanceSection_default.heading,
			children: translator("title")
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: AppearanceSection_default.skeleton,
			"aria-busy": "true",
			"aria-label": translator("loading"),
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.skeletonRow }),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.skeletonRow }),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: AppearanceSection_default.skeletonRow })
			]
		})]
	});
	if (state$2.status === "unavailable") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: AppearanceSection_default.section,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
				className: AppearanceSection_default.heading,
				children: translator("title")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: AppearanceSection_default.intro,
				children: translator("unavailable")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: AppearanceSection_default.hint,
				children: translator("unavailableHint")
			})
		]
	});
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: AppearanceSection_default.section,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
				className: AppearanceSection_default.heading,
				children: translator("title")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: AppearanceSection_default.intro,
				children: translator("intro")
			}),
			state$2.error !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: AppearanceSection_default.writeError,
				role: "alert",
				children: translator("writeFailed")
			}) : null,
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: AppearanceSection_default.preference,
				children: renderSlot("settings.appearance.item", {})
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassCard, {
				className: AppearanceSection_default.card,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.groupHeader,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
							className: AppearanceSection_default.cardTitle,
							children: translator("previewTitle")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
							size: "sm",
							variant: "quiet",
							disabled: !editable,
							onClick: randomInspiration,
							children: translator("randomInspiration")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AppearancePreview, {
						config: state$2.draftConfig,
						badgeLabel: translator("previewBadge")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: AppearanceSection_default.hint,
						children: translator("previewHint")
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GlassCard, {
				className: AppearanceSection_default.card,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
						className: AppearanceSection_default.cardTitle,
						children: translator("presetTitle")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: AppearanceSection_default.hint,
						children: translator("presetHint")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: AppearanceSection_default.presetSearch,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSearch, {
							value: presetQuery,
							placeholder: translator("searchPresets"),
							clearLabel: translator("clearInput"),
							"aria-label": translator("searchPresets"),
							onChange: (event) => setPresetQuery(event.target.value)
						})
					}),
					presetMatches.shipped.length === 0 && presetMatches.mine.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: AppearanceSection_default.hint,
						children: translator("noPresetMatch")
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: AppearanceSection_default.presetGrid,
						children: presetMatches.shipped.map((preset) => {
							const active = state$2.activePreset?.kind === "shipped" && state$2.activePreset.id === preset.id;
							return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PresetCard, {
								id: preset.id,
								name: translator(preset.nameKey),
								description: translator(preset.descriptionKey),
								glassLabel: translator(glassLabelKey(preset.config.glass)),
								active,
								badge: translator("activePreset"),
								disabled: !editable,
								previewStyle: active ? activeStyle : presetThumbs[preset.id],
								onSelect: handlePreset
							}, preset.id);
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.presetSaveRow,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassInput, {
							type: "text",
							value: presetName,
							placeholder: translator("myPresetName"),
							disabled: !editable,
							clearable: true,
							clearLabel: translator("clearInput"),
							onChange: (event) => setPresetName(event.target.value),
							onKeyDown: (event) => {
								if (event.key === "Enter") handleSaveMyPreset();
							}
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
							size: "sm",
							variant: "quiet",
							disabled: !editable || presetName.trim() === "",
							onClick: handleSaveMyPreset,
							children: translator("saveMyPreset")
						})]
					}),
					presetMatches.mine.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: AppearanceSection_default.presetGrid,
						children: presetMatches.mine.map((preset) => {
							const active = state$2.activePreset?.kind === "my" && state$2.activePreset.id === preset.id;
							return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PresetCard, {
								id: preset.id,
								name: preset.name,
								glassLabel: translator(glassLabelKey(preset.config.glass)),
								active,
								badge: translator("activePreset"),
								disabled: !editable,
								previewStyle: active ? activeStyle : myThumbs[preset.id],
								onSelect: handleMyPreset,
								removeLabel: translator("removeMyPreset"),
								removeHoldLabel: translator("holdDeletePreset"),
								onRemove: handleRemoveMyPreset
							}, preset.id);
						})
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GroupCard, {
				title: translator("groupBackground"),
				resetLabel: translator("groupReset"),
				group: "background",
				writable: editable,
				onReset: resetGroup,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: AppearanceSection_default.label,
								htmlFor: "appearance-wallpaper",
								children: translator("wallpaper")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassInput, {
								id: "appearance-wallpaper",
								type: "text",
								value: str("wallpaper", ""),
								disabled: !editable,
								clearable: true,
								clearLabel: translator("clearInput"),
								onChange: (event) => setField("wallpaper", event.target.value)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: translator("wallpaperHint")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: AppearanceSection_default.label,
								htmlFor: "appearance-gradient",
								children: translator("gradient")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassInput, {
								id: "appearance-gradient",
								type: "text",
								value: str("gradient", ""),
								disabled: !editable,
								clearable: true,
								clearLabel: translator("clearInput"),
								onChange: (event) => setField("gradient", event.target.value)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: translator("gradientHint")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: AppearanceSection_default.label,
							htmlFor: "appearance-darkScrim",
							children: translator("darkScrim")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: AppearanceSection_default.slider,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSlider, {
								id: "appearance-darkScrim",
								value: num$1("darkScrim", 0),
								min: 0,
								max: 100,
								disabled: !editable,
								showValue: false,
								ariaLabel: translator("darkScrim"),
								onChange: (next) => setField("darkScrim", next)
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: AppearanceSection_default.rangeValue,
								children: [num$1("darkScrim", 0), "%"]
							})]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: AppearanceSection_default.label,
							htmlFor: "appearance-wallpaperTone",
							children: translator("wallpaperTone")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AppearanceSelect, {
							id: "appearance-wallpaperTone",
							label: translator("wallpaperTone"),
							value: str("wallpaperTone", "inherit"),
							disabled: !editable,
							options: toneOptionRows,
							onSelect: (value) => setField("wallpaperTone", value)
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GroupCard, {
				title: translator("groupColor"),
				resetLabel: translator("groupReset"),
				group: "color",
				writable: editable,
				onReset: resetGroup,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: AppearanceSection_default.label,
							htmlFor: "appearance-accent",
							children: translator("accent")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: AppearanceSection_default.slider,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								id: "appearance-accent",
								className: AppearanceSection_default.color,
								type: "color",
								value: accent,
								disabled: !editable,
								onChange: (event) => setField("accent", event.target.value)
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassInput, {
								type: "text",
								value: accent,
								disabled: !editable,
								clearable: true,
								clearLabel: translator("clearInput"),
								onChange: (event) => setField("accent", event.target.value)
							})]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: AppearanceSection_default.label,
								children: translator("accentPalette")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: AppearanceSection_default.swatches,
								children: swatches.map((color) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: AppearanceSection_default.swatch,
									style: { background: color },
									title: color,
									"aria-label": color,
									disabled: !editable,
									onClick: () => setField("accent", color)
								}, color))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: translator("accentPaletteHint")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: AppearanceSection_default.label,
							children: translator("autoAccent")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
							checked: bool("autoAccent", false),
							disabled: !editable,
							onChange: (next) => setField("autoAccent", next),
							label: translator("autoAccent")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: AppearanceSection_default.label,
								htmlFor: "appearance-darkAccent",
								children: translator("darkAccent")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: AppearanceSection_default.slider,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									id: "appearance-darkAccent",
									className: AppearanceSection_default.color,
									type: "color",
									value: str("darkAccent", "") || DEFAULTS.accent,
									disabled: !editable,
									onChange: (event) => setField("darkAccent", event.target.value)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassInput, {
									type: "text",
									value: str("darkAccent", ""),
									placeholder: translator("darkAccentPlaceholder"),
									disabled: !editable,
									clearable: true,
									clearLabel: translator("clearInput"),
									onChange: (event) => setField("darkAccent", event.target.value)
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: translator("darkAccentHint")
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GroupCard, {
				title: translator("groupSurface"),
				resetLabel: translator("groupReset"),
				group: "surface",
				writable: editable,
				onReset: resetGroup,
				children: SLIDERS.map((slider) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: AppearanceSection_default.row,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
						className: AppearanceSection_default.label,
						htmlFor: `appearance-${slider.field}`,
						children: translator(slider.label)
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: AppearanceSection_default.slider,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSlider, {
							id: `appearance-${slider.field}`,
							value: num$1(slider.field, 100),
							min: 0,
							max: 100,
							disabled: !editable,
							showValue: false,
							ariaLabel: translator(slider.label),
							onChange: (next) => setField(slider.field, next)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: AppearanceSection_default.rangeValue,
							children: [num$1(slider.field, 100), "%"]
						})]
					})]
				}, slider.field))
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GroupCard, {
				title: translator("groupTypography"),
				resetLabel: translator("groupReset"),
				group: "typography",
				writable: editable,
				onReset: resetGroup,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: AppearanceSection_default.label,
								htmlFor: "appearance-fontPreset",
								children: translator("fontPreset")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AppearanceSelect, {
								id: "appearance-fontPreset",
								label: translator("fontPreset"),
								value: fontPresetId,
								disabled: !editable,
								options: fontOptionRows,
								onSelect: (id) => {
									if (id !== "__custom__") applyFontPreset(id);
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: translator("fontPresetHint")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: AppearanceSection_default.label,
							htmlFor: "appearance-font",
							children: translator("fontFamily")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassInput, {
							id: "appearance-font",
							type: "text",
							value: str("fontFamily", ""),
							disabled: !editable,
							clearable: true,
							clearLabel: translator("clearInput"),
							onChange: (event) => setField("fontFamily", event.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: AppearanceSection_default.label,
							htmlFor: "appearance-codeFont",
							children: translator("codeFontFamily")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassInput, {
							id: "appearance-codeFont",
							type: "text",
							value: str("codeFontFamily", ""),
							disabled: !editable,
							clearable: true,
							clearLabel: translator("clearInput"),
							onChange: (event) => setField("codeFontFamily", event.target.value)
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: AppearanceSection_default.row,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
								className: AppearanceSection_default.label,
								htmlFor: "appearance-fontScale",
								children: translator("fontScale")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: AppearanceSection_default.slider,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassSlider, {
									id: "appearance-fontScale",
									value: num$1("fontScale", 1),
									min: .9,
									max: 1.1,
									step: .05,
									disabled: !editable,
									showValue: false,
									ariaLabel: translator("fontScale"),
									onChange: (next) => setField("fontScale", next)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: AppearanceSection_default.rangeValue,
									children: ["×", num$1("fontScale", 1).toFixed(2)]
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: AppearanceSection_default.hint,
								children: translator("fontScaleHint")
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(GroupCard, {
				title: translator("refineTitle"),
				resetLabel: translator("groupReset"),
				group: "refine",
				writable: editable,
				onReset: resetGroup,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: AppearanceSection_default.row,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: AppearanceSection_default.label,
						children: translator("focusGlow")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
						checked: str("focusGlow", "inherit") === "on",
						disabled: !editable,
						onChange: (next) => setField("focusGlow", next ? "on" : "inherit"),
						label: translator("focusGlow")
					})]
				}), ["scrollbarAccent", "vignette"].map((field) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: AppearanceSection_default.row,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: AppearanceSection_default.label,
						children: translator(field)
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
						checked: bool(field, false),
						disabled: !editable,
						onChange: (next) => setField(field, next),
						label: translator(field)
					})]
				}, field))]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)(LiquidGlassPanel, {
				liquid: state$2.section,
				setLiquid,
				previewLiquid,
				resetLiquid,
				applyLiquidPreset,
				t: translator
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: AppearanceSection_default.footer,
				children: [
					state$2.dirty ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: AppearanceSection_default.dirty,
						children: translator("dirty")
					}) : null,
					state$2.previewing ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: AppearanceSection_default.previewing,
						children: translator("previewing")
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
						variant: "ghost",
						size: "sm",
						disabled: !editable,
						onClick: resetAll,
						children: translator("reset")
					}),
					state$2.previewing ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
						variant: "quiet",
						size: "sm",
						disabled: !editable,
						onClick: cancelPreview,
						children: translator("cancelPreview")
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
						variant: "quiet",
						size: "sm",
						disabled: !state$2.dirty || !state$2.writable || state$2.saving,
						onClick: handlePreview,
						children: translator("preview")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
						variant: "primary",
						size: "sm",
						disabled: !state$2.dirty || !state$2.writable || state$2.saving,
						onClick: save,
						children: state$2.saving ? translator("saving") : translator("save")
					})
				]
			})
		]
	});
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\appearance\PreviewBar.module.css.mjs
const css$15 = ".PreviewBar_hint{position:fixed;bottom:20px;left:50%;transform:translate(-50%);z-index:70;padding:6px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-overlay) 92%,transparent);box-shadow:var(--dsw-shadow-lv3);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);pointer-events:auto;cursor:pointer}.PreviewBar_hint:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-overlay)}";
const tagId$15 = "@linrx-223/dsh-LiquidGlass-ui/PreviewBar.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$15) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$15;
	tag.textContent = css$15;
	document.head.appendChild(tag);
}
var PreviewBar_default = { hint: "PreviewBar_hint" };

//#endregion
//#region src/client/appearance/PreviewBar.tsx
/** The exit key shown in the hint and listened for. */
const EXIT_KEY = "F2";
/**
* Render the clean preview hint (null while not previewing).
* @param props - composed slot props + injected exit action.
* @returns the hint element tree, or null.
*/
function PreviewBar({ t, usePreviewVisible, onExit }) {
	const visible = usePreviewVisible((value) => value);
	const translator = t;
	(0, react.useEffect)(() => {
		if (!visible) return;
		const onKey = (event) => {
			if (event.key === EXIT_KEY) {
				event.preventDefault();
				onExit();
			}
		};
		window.addEventListener("keydown", onKey, true);
		return () => window.removeEventListener("keydown", onKey, true);
	}, [visible, onExit]);
	if (!visible) return null;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
		type: "button",
		className: PreviewBar_default.hint,
		role: "status",
		onClick: onExit,
		children: translator("previewingBar")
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\usage\UsagePanel.module.css.mjs
const css$14 = ".UsagePanel_section{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.UsagePanel_toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px}.UsagePanel_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.UsagePanel_tabs{display:inline-flex;gap:4px;padding:4px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);background:color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 40%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 10%,transparent);width:fit-content}.UsagePanel_tab{height:26px;padding:0 13px;border:none;border-radius:999px;background:none;color:var(--dsw-alias-label-tertiary);font-size:12px;font-weight:600;line-height:26px;cursor:pointer;transition:color .2s ease,background-color .2s ease,box-shadow .2s ease}.UsagePanel_tab:hover{color:var(--dsw-alias-label-secondary)}.UsagePanel_tabActive{color:var(--dsw-alias-label-primary);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 11%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 30%,transparent),0 2px 8px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 34%,transparent)}.UsagePanel_kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.UsagePanel_kpi{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:16px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 12%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 7%,transparent),transparent 58%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 34%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent),0 8px 22px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) 30%,transparent)}.UsagePanel_kpiLabel{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.UsagePanel_kpiValue{font-size:18px;line-height:24px;font-weight:600;color:var(--dsw-alias-label-primary)}.UsagePanel_kpiSub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.UsagePanel_breakdown{display:flex;flex-direction:column;gap:8px}.UsagePanel_breakdownLabel{font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}.UsagePanel_bars{display:flex;align-items:flex-end;gap:6px;height:90px;padding:10px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-bg-base) 78%,transparent)}.UsagePanel_barWrap{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end}.UsagePanel_bar{width:70%;min-height:2px;border-radius:4px 4px 2px 2px;background:linear-gradient(180deg,var(--dsw-alias-brand-primary),color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,var(--dsw-static-neutral-bluish-00)));opacity:.9}.UsagePanel_barLabel{font-size:10px;line-height:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;max-width:100%;text-overflow:ellipsis}.UsagePanel_top{display:flex;flex-direction:column;gap:6px}.UsagePanel_topRow{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);font-size:13px;line-height:20px}.UsagePanel_topRank{flex:none;width:20px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:12px}.UsagePanel_topTitle{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}.UsagePanel_topTokens{flex:none;font-weight:600;color:var(--dsw-alias-label-primary)}.UsagePanel_empty{padding:16px 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary)}.UsagePanel_skeleton{display:flex;flex-direction:column;gap:10px;padding:12px 0}.UsagePanel_skeletonRow{height:32px;border-radius:var(--dsu-radius, 8px);background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:UsagePanel_dsuSkeleton 1.4s ease-in-out infinite}@keyframes UsagePanel_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.UsagePanel_skeletonRow{animation:none}}@media(max-width:560px){.UsagePanel_toolbar{flex-wrap:wrap}.UsagePanel_tabs{max-width:100%}}";
const tagId$14 = "@linrx-223/dsh-LiquidGlass-ui/UsagePanel.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$14) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$14;
	tag.textContent = css$14;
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\usage\UsageOverlay.module.css.mjs
const css$13 = ".UsageOverlay_backdrop{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:32px;background:var(--dsw-alias-bg-mask-1)}.UsageOverlay_panel{width:min(680px,100%);max-height:calc(100vh - 64px);display:flex;flex-direction:column;border-radius:16px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-shadow-lv3);overflow:hidden}.UsageOverlay_header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid var(--dsw-alias-border-l2)}.UsageOverlay_title{margin:0;font-size:15px;line-height:22px;font-weight:600}.UsageOverlay_close{flex:none;width:28px;height:28px;border:none;border-radius:7px;background:none;color:var(--dsw-alias-label-secondary);font-size:16px;line-height:28px;cursor:pointer}.UsageOverlay_close:hover{background:var(--dsw-alias-interactive-bg-hover)}.UsageOverlay_body{padding:16px 18px 18px;overflow-y:auto}";
const tagId$13 = "@linrx-223/dsh-LiquidGlass-ui/UsageOverlay.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$13) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$13;
	tag.textContent = css$13;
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
const zh$4 = {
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
const en$4 = {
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
		this.store.update((state$2) => {
			state$2.refreshing = true;
			state$2.error = null;
			state$2.sort = sort;
			state$2.limit = limit;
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
		this.store.update((state$2) => {
			state$2.entries = merged.length > 0 ? merged : BUNDLED_MARKETPLACE;
			state$2.source = merged.length > 0 ? "remote" : "bundled";
			state$2.refreshing = false;
			state$2.loading = false;
			state$2.discoveredTotal = discoveredTotal;
			if (merged.length === 0) {
				if (discoveryFailure !== null) attempts.push({
					url: "GitHub 发现 (topic:dsh-plugin)",
					failure: discoveryFailure
				});
				state$2.error = attempts.length > 0 ? { attempts } : null;
			} else state$2.error = null;
		});
	}
	/** Re-project the Host inventory's installed package names. */
	async refreshInstalled() {
		const installed = new Set(await this.listInstalled());
		this.store.update((state$2) => {
			state$2.installed = installed;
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
		this.store.update((state$2) => {
			state$2.copiedId = copied ? entry.id : null;
			state$2.copyFailedId = copied ? null : entry.id;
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\controls\ActionMenu.module.css.mjs
const css$12 = ".ActionMenu_trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:28px;padding:0 11px;border:1px solid color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);border-radius:999px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 9%,transparent),transparent 62%),color-mix(in srgb,var(--dsw-static-neutral-bluish-900) 36%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 16%,transparent);font:inherit;font-size:12px;line-height:26px;color:var(--dsw-alias-label-secondary);cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease,transform .12s ease}.ActionMenu_trigger:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 30%,transparent)}.ActionMenu_trigger:active:not(:disabled){transform:scale(.96)}.ActionMenu_trigger:disabled{cursor:default;opacity:.5}.ActionMenu_iconOnly{width:28px;padding:0}.ActionMenu_glyph{flex:none;display:inline-flex;width:16px;height:16px}.ActionMenu_glyph svg{width:100%;height:100%;fill:currentColor}.ActionMenu_text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ActionMenu_action{display:flex;flex-direction:column;gap:1px;min-width:200px;max-width:260px}.ActionMenu_actionLabel{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:18px;color:var(--dsw-alias-label-primary)}.ActionMenu_actionDesc{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}@media(max-width:560px){.ActionMenu_trigger{max-width:100%}}";
const tagId$12 = "@linrx-223/dsh-LiquidGlass-ui/ActionMenu.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$12) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$12;
	tag.textContent = css$12;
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
				setOpen((current$1) => !current$1);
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\marketplace\MarketplaceTab.module.css.mjs
const css$11 = ".MarketplaceTab_section{display:flex;flex-direction:column;gap:12px}.MarketplaceTab_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.MarketplaceTab_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px}.MarketplaceTab_source{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_toolbarRight{display:flex;align-items:center;gap:8px}.MarketplaceTab_refresh{height:28px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:28px;cursor:pointer}.MarketplaceTab_refresh:hover{background:var(--dsw-alias-interactive-bg-hover)}.MarketplaceTab_list{display:flex;flex-direction:column;gap:10px}.MarketplaceTab_card{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border-radius:18px}.MarketplaceTab_body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}.MarketplaceTab_nameRow{display:flex;align-items:center;gap:8px}.MarketplaceTab_name{font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}.MarketplaceTab_badge{flex:none;padding:1px 8px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 34%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 14%,transparent),transparent 70%),color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent);box-shadow:inset 0 1px color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 22%,transparent);font-size:11px;line-height:18px;color:var(--dsw-alias-state-success-primary)}.MarketplaceTab_pkg{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_description{font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_menuGlyph{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.MarketplaceTab_actions{flex:none;display:flex;flex-direction:column;align-items:stretch;gap:6px}.MarketplaceTab_install{height:28px;padding:0 14px;border:none;border-radius:7px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:12px;line-height:28px;cursor:pointer}.MarketplaceTab_install:hover{background:var(--dsw-alias-button-primary-hover)}.MarketplaceTab_installInstalled{background:none;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-state-success-primary);cursor:default}.MarketplaceTab_copied{color:var(--dsw-alias-state-success-primary)}.MarketplaceTab_error{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border:1px solid var(--dsw-alias-state-warn-primary);border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent)}.MarketplaceTab_errorTitle{margin:0;font-size:13px;line-height:20px;font-weight:600;color:var(--dsw-alias-state-warn-primary)}.MarketplaceTab_errorHint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_errorList{margin:2px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px}.MarketplaceTab_errorItem{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:11px;line-height:16px}.MarketplaceTab_errorUrl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary)}.MarketplaceTab_errorCode{flex:none;color:var(--dsw-alias-label-secondary)}.MarketplaceTab_installFallback{display:flex;flex-direction:column;gap:4px}.MarketplaceTab_copyFailed{color:var(--dsw-alias-state-warn-primary)}.MarketplaceTab_installYaml{box-sizing:border-box;width:100%;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code, monospace);font-size:11px;line-height:16px;resize:vertical}.MarketplaceTab_skeleton{display:flex;flex-direction:column;gap:10px}.MarketplaceTab_skeletonRow{height:72px;border-radius:var(--dsu-radius, 12px);background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:MarketplaceTab_dsuSkeleton 1.4s ease-in-out infinite}@keyframes MarketplaceTab_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.MarketplaceTab_skeletonRow{animation:none}}@media(max-width:560px){.MarketplaceTab_toolbar{flex-wrap:wrap}.MarketplaceTab_card{flex-direction:column}.MarketplaceTab_actions{flex-direction:row;align-self:stretch}}";
const tagId$11 = "@linrx-223/dsh-LiquidGlass-ui/MarketplaceTab.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$11) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$11;
	tag.textContent = css$11;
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
	const state$2 = useMarketplace((value) => value);
	const translator = t;
	const [flash, setFlash] = (0, react.useState)(null);
	(0, react.useEffect)(() => {
		if (state$2.copiedId === null) return;
		setFlash(state$2.copiedId);
		const timer$1 = setTimeout(() => setFlash(null), 2500);
		return () => clearTimeout(timer$1);
	}, [state$2.copiedId]);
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
						translator(state$2.source === "remote" ? "source.remote" : "source.bundled"),
						state$2.discoveredTotal !== null && ` · ${translator("totalLabel")}${state$2.discoveredTotal}`
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MarketplaceTab_default.toolbarRight,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
							label: translator("sort"),
							value: state$2.sort,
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
							value: String(state$2.limit),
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
							disabled: state$2.refreshing,
							children: state$2.refreshing ? translator("refreshing") : translator("refresh")
						})
					]
				})]
			}),
			state$2.error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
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
					state$2.error.attempts.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: MarketplaceTab_default.errorList,
						children: state$2.error.attempts.map((attempt, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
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
				children: state$2.loading ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MarketplaceTab_default.skeleton,
					"aria-busy": "true",
					"aria-label": translator("loading"),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: MarketplaceTab_default.skeletonRow }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: MarketplaceTab_default.skeletonRow }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: MarketplaceTab_default.skeletonRow })
					]
				}) : state$2.entries.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: MarketplaceTab_default.intro,
					children: translator("empty")
				}) : state$2.entries.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MarketplaceCard, {
					entry,
					installed: state$2.installed.has(entry.package),
					copied: flash === entry.id,
					copyFailed: state$2.copyFailedId === entry.id,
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
//#region src/client/history/history-locales.ts
/** Copy for the conversation-history strip, its toggle, and the General-settings row. */
/** Dictionary namespace owned by the history surface. */
const HISTORY_NS = "ui-custom.history";
/** Simplified Chinese copy. */
const zh$3 = {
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
const en$3 = {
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
	const location$1 = node.location;
	if (typeof location$1 !== "object" || location$1 === null) return void 0;
	const loc = location$1;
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
	let current$1 = null;
	let topmost = null;
	for (const key of keys) {
		const row = byKey.get(key);
		if (row === void 0) continue;
		const top = row.getBoundingClientRect().top;
		if (topmost === null || top < topmost.top) topmost = {
			key,
			top
		};
		if (top <= OFFSET) current$1 = key;
	}
	return current$1 ?? topmost?.key ?? null;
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\history\HistoryStrip.module.css.mjs
const css$10 = ".HistoryStrip_strip{position:fixed;top:50%;translate:0 -50%;z-index:50;display:flex;flex-direction:column;gap:5px;padding:8px 2px;pointer-events:none;background:transparent;border:none;box-shadow:none;max-height:calc(100vh - 32px);overflow-y:auto;overflow-x:hidden;scrollbar-width:none}.HistoryStrip_strip::-webkit-scrollbar{display:none}.HistoryStrip_stripRight{right:12px;align-items:flex-end}.HistoryStrip_stripLeft{left:12px;align-items:flex-start}.HistoryStrip_bar{flex:none;height:5px;border:none;border-radius:3px;background:var(--dsw-alias-border-l2);cursor:pointer;pointer-events:auto;transition:width .2s cubic-bezier(.2,.7,.3,1.1),background .2s ease}.HistoryStrip_bar:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}.HistoryStrip_barPinned{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 25%,transparent);box-shadow:inset 0 0 0 1.5px var(--dsu-accent, var(--dsw-alias-brand-primary))}.HistoryStrip_barActive{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 55%,transparent)}.HistoryStrip_barPeak{background:var(--dsu-accent, var(--dsw-alias-brand-primary))}.HistoryStrip_barNear{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 50%,transparent)}.HistoryStrip_barFar{background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 28%,transparent)}.HistoryStrip_tooltip{position:fixed;right:64px;transform:translateY(-50%);z-index:60;display:flex;align-items:center;gap:7px;width:220px;padding:7px 11px;border-radius:8px;background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 6%,var(--dsw-alias-bg-overlay));border:1px solid var(--dsw-alias-border-l2);box-shadow:var(--dsw-shadow-lv3);pointer-events:none;animation:HistoryStrip_dshTooltipInRight .16s ease}.HistoryStrip_tooltipLeft{right:auto;animation:HistoryStrip_dshTooltipInLeft .16s ease}@keyframes HistoryStrip_dshTooltipInRight{0%{opacity:0;transform:translateY(-50%) translate(4px)}to{opacity:1;transform:translateY(-50%) translate(0)}}@keyframes HistoryStrip_dshTooltipInLeft{0%{opacity:0;transform:translateY(-50%) translate(-4px)}to{opacity:1;transform:translateY(-50%) translate(0)}}.HistoryStrip_tooltipDot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsu-accent, var(--dsw-alias-brand-primary))}.HistoryStrip_tooltipText{flex:1;min-width:0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}.HistoryStrip_tooltipQuestion{display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical}.HistoryStrip_tooltipTime{display:block;margin-top:2px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}@media(max-height:640px){.HistoryStrip_strip{gap:3px;padding:4px 2px}.HistoryStrip_bar{height:4px}}";
const tagId$10 = "@linrx-223/dsh-LiquidGlass-ui/HistoryStrip.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$10) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$10;
	tag.textContent = css$10;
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
		let frame$1 = el;
		while (frame$1 !== null && frame$1.style.gridTemplateColumns === "") frame$1 = frame$1.parentElement;
		if (frame$1 === null) return;
		const measure = () => {
			const sidebar = frame$1?.children[0];
			if (sidebar === void 0) return;
			const width = sidebar.getBoundingClientRect().width;
			setConversationLeft((previous) => previous !== null && Math.abs(previous - width) <= 1 ? previous : width);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(frame$1);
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\settings\SettingsRow.module.css.mjs
const css$9 = ".SettingsRow_row{display:flex;align-items:center;gap:8px;padding:16px 0;border-bottom:1px solid var(--dsw-alias-border-l2)}.SettingsRow_rowText{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding-right:48px}.SettingsRow_title{font-size:14px;font-weight:400;line-height:22px;color:var(--dsw-alias-label-primary)}.SettingsRow_desc{font-size:12px;font-weight:400;line-height:18px;color:var(--dsw-alias-label-tertiary)}.SettingsRow_selector{display:inline-flex;align-items:center;gap:12px;height:var(--dsu-control-h, 32px);padding:0 14px;border:none;border-radius:var(--dsu-pill-radius, 999px);background:var(--dsw-alias-bg-module-platform);font:inherit;font-size:var(--dsu-font-md, 13px);line-height:22px;color:var(--dsw-alias-label-primary);cursor:pointer}.SettingsRow_selector:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.SettingsRow_selector:disabled{cursor:default;color:var(--dsw-alias-label-tertiary)}.SettingsRow_chevron{flex:none}.SettingsRow_skeleton{display:flex;flex-direction:column;gap:10px;padding:12px 0}.SettingsRow_skeletonRow{height:32px;border-radius:8px;background:linear-gradient(90deg,var(--dsw-alias-bg-module-platform) 25%,color-mix(in srgb,var(--dsw-alias-bg-module-platform) 60%,var(--dsw-alias-bg-base)) 50%,var(--dsw-alias-bg-module-platform) 75%);background-size:200% 100%;animation:SettingsRow_dsuSkeleton 1.4s ease-in-out infinite}@keyframes SettingsRow_dsuSkeleton{0%{background-position:200% 0}to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.SettingsRow_skeletonRow{animation:none}}.SettingsRow_writeError{margin:0;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}.SettingsRow_srOnly{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}";
const tagId$9 = "@linrx-223/dsh-LiquidGlass-ui/SettingsRow.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$9) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$9;
	tag.textContent = css$9;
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
const zh$2 = {
	pin: "悬挂该段对话",
	pinActive: "取消悬挂"
};
/** English copy. */
const en$2 = {
	pin: "Pin this segment",
	pinActive: "Unpin"
};

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\pin\PinTurnAction.module.css.mjs
const css$8 = ".PinTurnAction_action{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:6px;border:none;border-radius:28px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}.PinTurnAction_action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.PinTurnAction_action[data-active]{color:var(--dsu-accent, var(--dsw-alias-brand-primary))}";
const tagId$8 = "@linrx-223/dsh-LiquidGlass-ui/PinTurnAction.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$8) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$8;
	tag.textContent = css$8;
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
const zh$1 = {
	renderTitle: "Markdown 渲染",
	renderDesc: "你发送的消息以 Markdown 格式渲染（标题、列表、代码块等）；关闭后按纯文本显示。",
	imageAlt: "你发送的图片",
	imageError: "图片加载失败"
};
/** English copy. */
const en$1 = {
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\markdown\MarkdownRender.module.css.mjs
const css$7 = ".MarkdownRender_userRow{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.MarkdownRender_userStack{display:flex;flex-direction:column;align-items:flex-end;gap:8px;min-width:0;max-width:min(525px,82%)}.MarkdownRender_bubble{max-width:100%;background:var(--dsw-specific-bubble-user, var(--dsw-specific-bubble));border-radius:var(--dsu-radius, 22px);box-shadow:var(--dsw-shadow-lv1);padding:10px 16px;font-size:16px;line-height:24px;color:var(--dsw-alias-label-primary)}.MarkdownRender_refChip{display:inline-block;margin:0 2px;padding:0 8px;border-radius:6px;background:color-mix(in srgb,var(--dsu-accent, var(--dsw-alias-brand-primary)) 16%,transparent);color:var(--dsw-alias-label-primary);font-size:.85em;line-height:1.6;white-space:nowrap;vertical-align:baseline}.MarkdownRender_imageGrid{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;max-width:100%}.MarkdownRender_imageItem{display:block;width:160px;height:120px;border-radius:var(--dsu-radius, 12px);object-fit:cover;background:var(--dsw-alias-bg-module-platform)}.MarkdownRender_imageLoading{opacity:.55}.MarkdownRender_imageError{display:flex;align-items:center;justify-content:center;padding:8px;border:1px dashed var(--dsw-alias-border-l3);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;text-align:center;box-sizing:border-box}.MarkdownRender_actions{display:flex;align-items:center;gap:10px;height:28px}.MarkdownRender_timeStart{padding-right:12px;font-size:14px;line-height:24px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}@media(hover:hover){[data-time-hover-root] .MarkdownRender_timeStart{opacity:0;transition:opacity 80ms ease}[data-time-hover-root]:hover .MarkdownRender_timeStart,[data-time-hover-root]:focus-within .MarkdownRender_timeStart{opacity:1}}.MarkdownRender_action{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:6px;border:none;border-radius:28px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}.MarkdownRender_action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}@media(max-width:560px){.MarkdownRender_userStack{max-width:100%}.MarkdownRender_imageItem{width:120px;height:90px}}";
const tagId$7 = "@linrx-223/dsh-LiquidGlass-ui/MarkdownRender.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$7) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$7;
	tag.textContent = css$7;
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
	const [state$2, setState] = (0, react.useState)(url != null ? "loading" : "error");
	(0, react.useEffect)(() => {
		setState(url != null ? "loading" : "error");
	}, [url]);
	if (url == null || state$2 === "error") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
		className: `${MarkdownRender_default.imageItem} ${MarkdownRender_default.imageError}`,
		role: "img",
		"aria-label": errorLabel,
		children: errorLabel
	}, `missing-${index}`);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
		className: `${MarkdownRender_default.imageItem}${state$2 === "loading" ? ` ${MarkdownRender_default.imageLoading}` : ""}`,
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
//#region src/client/motion/motion-locales.ts
/** Copy for the 动效 (Motion) settings section. */
/** Dictionary namespace owned by the motion surface. */
const MOTION_NS = "ui-custom.motion";
/** Simplified Chinese copy. */
const zh = {
	nav: "动效",
	title: "动效",
	intro: "对话内容的入场动效。",
	presetTitle: "预设方案",
	presetDesc: "一键应用整套动效组合，无需逐项调试；应用后仍可自由微调。",
	presetFluid: "流畅",
	presetFluidDesc: "层叠上浮与滑动，明快活泼。",
	presetElegant: "优雅",
	presetElegantDesc: "柔和模糊与绽放，安静高级。",
	presetMinimal: "极简",
	presetMinimalDesc: "仅保留轻微淡入，近乎无感。",
	toggleTitle: "对话入场动效",
	toggleDesc: "载入或切换对话时，消息以动效出现，而不是瞬间跳出；关闭后恢复原生表现。",
	styleTitle: "动效样式",
	styleDesc: "选择对话内容出现的方式（关闭入场动效时不可用）。",
	styleFadeUp: "淡入上浮",
	styleFade: "轻柔淡入",
	styleRiseScale: "上浮放大",
	styleSlideIn: "右侧滑入",
	styleBlurIn: "模糊显影",
	styleScaleIn: "轻盈缩放",
	sidebarToggleTitle: "侧边栏动效",
	sidebarToggleDesc: "打开 Web 时侧边栏树逐项出现，展开工作区时对话框浮现。",
	sidebarStyleTitle: "侧边栏动效样式",
	sidebarStyleDesc: "侧边栏会话树的出现方式，与对话动效独立选择。",
	styleSlideLeft: "左侧滑入",
	styleExpand: "纵向展开",
	styleSlideDown: "自上而下",
	selectionToggleTitle: "选中框动效",
	selectionToggleDesc: "切换对话时，当前会话行描出常驻的选中框。",
	newChatToggleTitle: "新建对话动效",
	newChatToggleDesc: "新建对话时，欢迎界面和输入区淡入出现。",
	newChatStyleTitle: "新建对话动效样式",
	newChatStyleDesc: "新建对话时欢迎界面的出现方式。",
	styleReveal: "轻柔显影",
	styleBloom: "柔和绽放",
	styleZoom: "柔和缩放",
	settingsToggleTitle: "设置界面动效",
	settingsToggleDesc: "打开设置时面板从左下角向中间扩张，切换左侧标签时高亮与页面内容淡入；关闭后立即出现。",
	orbToggleTitle: "思考光球",
	orbToggleDesc: "运行对话时，用随阶段变形的粒子球（聆听 / 思考 / 计划 / 检索 / 连接 / 执行 / 推理解题 / 撰写）替换状态行的鲸尾图标与文字；关闭后恢复原样，下方可预览九种状态。",
	orbPreview: "正在思考",
	switchStyleTitle: "开关款式",
	switchStyleDesc: "设置页里所有开关的外观与点击动效；选一款后立即全局生效。常规沿用 DSH 原生开关外观与滑动动效，翘板、花朵为额外款式。",
	switchStyleStandard: "常规",
	switchStyleRocker: "翘板",
	switchStyleBloom: "花朵",
	switchPreview: "试一下开关"
};
/** English copy. */
const en = {
	nav: "Motion",
	title: "Motion",
	intro: "Entrance motion for conversation content.",
	presetTitle: "Presets",
	presetDesc: "Apply a complete motion combo in one click — no per-option tuning; every value stays editable afterwards.",
	presetFluid: "Fluid",
	presetFluidDesc: "Cascading rise and slide — bright and lively.",
	presetElegant: "Elegant",
	presetElegantDesc: "Soft blur and bloom — quiet and refined.",
	presetMinimal: "Minimal",
	presetMinimalDesc: "Barely-there fades only — almost imperceptible.",
	toggleTitle: "Conversation entrance motion",
	toggleDesc: "Messages arrive with a motion effect when a conversation loads or switches, instead of popping in at once; off = stock behavior.",
	styleTitle: "Motion style",
	styleDesc: "How conversation content arrives (unavailable while entrance motion is off).",
	styleFadeUp: "Fade up",
	styleFade: "Gentle fade",
	styleRiseScale: "Rise & scale",
	styleSlideIn: "Slide in",
	styleBlurIn: "Blur in",
	styleScaleIn: "Gentle scale",
	sidebarToggleTitle: "Sidebar motion",
	sidebarToggleDesc: "The sidebar tree cascades in on web load; workspace rows fade in when their group expands.",
	sidebarStyleTitle: "Sidebar motion style",
	sidebarStyleDesc: "How the sidebar session tree arrives — independent of the transcript style.",
	styleSlideLeft: "Slide in from left",
	styleExpand: "Expand",
	styleSlideDown: "Drop in",
	selectionToggleTitle: "Selection box",
	selectionToggleDesc: "Trace a persistent selection box on the active conversation row when switching.",
	newChatToggleTitle: "New conversation motion",
	newChatToggleDesc: "A brand-new conversation's welcome dialog and composer fade in.",
	newChatStyleTitle: "New conversation style",
	newChatStyleDesc: "How the welcome dialog of a brand-new conversation arrives.",
	styleReveal: "Soft reveal",
	styleBloom: "Gentle bloom",
	styleZoom: "Soft zoom",
	settingsToggleTitle: "Settings motion",
	settingsToggleDesc: "The settings dialog expands from the lower-left, nav highlight and page content fade in on switch; off = instant appearance.",
	orbToggleTitle: "Thinking orb",
	orbToggleDesc: "While a conversation runs, a particle orb that morphs with the phase (listening / thinking / planning / searching / connecting / working / solving / writing) replaces the whale-tail status icon and text; off restores the stock row. Preview all nine states below.",
	orbPreview: "Thinking",
	switchStyleTitle: "Switch style",
	switchStyleDesc: "The look and click motion of every switch in Settings; picking one applies it everywhere immediately. Standard keeps the stock DSH switch look and slide; rocker and bloom are extras.",
	switchStyleStandard: "Standard",
	switchStyleRocker: "Rocker",
	switchStyleBloom: "Bloom",
	switchPreview: "Try the switch"
};

//#endregion
//#region src/client/controls/glass/thinking-orbs.ts
/** All states in display order. */
const THINKING_ORB_STATES = [
	"idle",
	"listening",
	"thinking",
	"planning",
	"searching",
	"connecting",
	"working",
	"solving",
	"writing"
];
const tau = Math.PI * 2;
const { sin, cos, sqrt } = Math;
const textWidths = [
	.72,
	.94,
	.82,
	.96,
	.52
];
const activeOrbs = new Set();
let frame = 0;
const interval = 1e3 / 60;
let nextFrame = 0;
function advance(now) {
	frame = requestAnimationFrame(advance);
	if (now + .5 < nextFrame) return;
	nextFrame = (now - nextFrame >= interval ? now : nextFrame) + interval;
	activeOrbs.forEach((draw) => draw(now));
}
/** Register / unregister one orb's frame callback on the shared 60 fps ticker. */
function scheduleOrb(draw, running) {
	if (running) {
		activeOrbs.add(draw);
		if (!frame) frame = requestAnimationFrame(advance);
	} else {
		activeOrbs.delete(draw);
		if (!activeOrbs.size && frame) {
			cancelAnimationFrame(frame);
			frame = 0;
			nextFrame = 0;
		}
	}
}
/** Build a renderer closed over one 2D context + logical size (CSS px). */
function createOrbRenderer(ctx, size) {
	const rows = size < 28 ? 6 : size < 48 ? 9 : 13;
	const columns = rows * 2;
	const count = rows * columns;
	const latitudes = Array.from({ length: rows }, (_, row) => {
		const v = (row + .5) / rows;
		const y = 2 * v - 1;
		return {
			v,
			y,
			radius: sqrt(1 - y * y)
		};
	});
	const points = new Float32Array(count * 3);
	const from = new Float32Array(points.length);
	const lineDots = Math.floor(columns * .8);
	const nodes = rows + 3;
	const bars = new Float64Array(9);
	let lastCursor = -1;
	let nextChange = 0;
	let lastInk;
	let previous;
	let drawn = 0;
	let blend = 1;
	return (state$2, time, delta, still) => {
		const cursor = (time * 1.55 + 2.4) % 6;
		if (state$2 === "writing" && previous === state$2 && blend === 1 && cursor >= lastCursor && cursor < nextChange && ctx.fillStyle === lastInk) return;
		if (state$2 === "writing") {
			lastCursor = cursor;
			nextChange = 6;
			lastInk = ctx.fillStyle;
		}
		if (previous && previous !== state$2) {
			from.set(points.subarray(0, drawn * 3));
			from.fill(0, drawn * 3);
			blend = 0;
		}
		previous = state$2;
		blend = still ? 1 : Math.min(1, blend + delta / .45);
		const mix = blend * blend * (3 - 2 * blend);
		const half = ctx.canvas.width / 2;
		ctx.setTransform(half, 0, 0, half, half, half);
		ctx.clearRect(-1, -1, 2, 2);
		ctx.lineWidth = .018;
		const tilt = .35 + .28 * sin(time * .85);
		const ct = cos(tilt), st = sin(tilt);
		const scan = time * 2.3 - Math.PI / 2;
		const breath = state$2 === "idle" ? .5 + .5 * sin(time * 1.8) : 0;
		const spacing = state$2 === "planning" ? .46 + .1 * sin(time * 2) : 0;
		if (state$2 === "listening") for (let bar = 0; bar < bars.length; bar++) {
			const x = (bar - 4) / 4;
			bars[bar] = .14 + (.9 - .75 * x * x) * (.58 + .42 * sin(time * 5 + bar * 2.3));
		}
		let twist = 0;
		const active = state$2 === "idle" ? columns * 2 + 1 : state$2 === "listening" ? 9 * rows : state$2 === "planning" ? columns * 3 : state$2 === "solving" ? nodes : state$2 === "writing" ? lineDots * textWidths.length : state$2 === "working" ? rows * 3 : count;
		drawn = mix < 1 ? count : active;
		for (let i = 0; i < drawn; i++) {
			const u = i % columns / columns;
			const latitude = latitudes[Math.floor(i / columns)];
			const v = latitude.v;
			const phase = tau * u;
			let a = phase + time * .68;
			let { y, radius } = latitude;
			let light = 1;
			let flat = false;
			let weight = 1;
			switch (state$2) {
				case "idle": {
					flat = true;
					a = 0;
					const angle = i * Math.PI / columns;
					const ring = i === 0 ? 0 : .62 + .25 * breath;
					radius = ring * cos(angle);
					y = ring * sin(angle);
					light = i === 0 ? 1 : .8 - .4 * breath;
					weight = i === 0 ? 2 + breath : 1;
					break;
				}
				case "listening": {
					flat = true;
					const bar = i % 9;
					const x$1 = (bar - 4) / 4;
					a = 0;
					radius = x$1;
					y = (Math.floor(i / 9) % rows * 2 / (rows - 1) - 1) * bars[bar];
					weight = 1.35;
					break;
				}
				case "thinking":
					if (u === 0) twist = v * 2 + .4 * sin(time + v * tau);
					a += twist;
					y += .24 * radius * sin(a * 2 + time * 1.6 + v * 3);
					light = .72 + .28 * cos(a + v * 4);
					break;
				case "planning": {
					flat = true;
					a = 0;
					const level = Math.floor(i / columns) % 3;
					const x$1 = 1 - 4 * Math.abs(u - .5);
					radius = x$1;
					y = (level - 1) * spacing + (u < .5 ? -.36 : .36) * (1 - Math.abs(x$1));
					light = .7 + .3 * cos(time * 3 - level * 2);
					weight = 1.36;
					break;
				}
				case "searching": {
					flat = true;
					a = 0;
					const angle = phase + Math.floor(i / columns) % 2 * Math.PI / columns;
					const distance = v + .5 / rows;
					const lag = ((scan - angle) % tau + tau) % tau;
					radius = distance * cos(angle);
					y = distance * sin(angle);
					light = (distance > .99 ? .58 : .1) + .77 * Math.exp(-lag * 1.55);
					if (i < rows) {
						radius = cos(scan) * i / rows;
						y = sin(scan) * i / rows;
						light = 1;
					} else if (i % columns === 0 && Math.floor(i / columns) % 2 === 1) {
						const bearing = i / columns * 2.4;
						radius = distance * cos(bearing);
						y = distance * sin(bearing);
						const age = ((scan - bearing) % tau + tau) % tau;
						light = .28 + .72 * Math.exp(-age);
						weight = 1.8;
					}
					break;
				}
				case "connecting":
					a = tau * i / count * 2 + time * 1.4 + i % 2 * Math.PI;
					y = 2 * i / count - 1;
					radius = .82 * sqrt(1 - y * y);
					light = i % 3 === 0 ? 1 : .24;
					break;
				case "working": {
					flat = true;
					const progress = Math.floor(i / 3) % rows / (rows - 1);
					const angle = i % 3 * tau / 3 + time * 2.6 - progress * 2.75;
					const r = .15 + .82 * progress;
					a = 0;
					radius = r * cos(angle);
					y = r * sin(angle);
					light = 1 - progress * .48;
					weight = 1.55;
					break;
				}
				case "solving":
					a = i * 2.4 + time * .84;
					y = (i % nodes + .5) * 2 / nodes - 1;
					radius = sqrt(1 - y * y);
					weight = 1.85;
					break;
				case "writing": {
					flat = true;
					a = 0;
					const line = Math.floor(i / lineDots);
					const column = i % lineDots / (lineDots - 1);
					const width = textWidths[line] ?? 0;
					y = (Math.min(4, line) - 2) * .35;
					radius = (column * 2 - 1) * .93 + y * y * .42;
					const age = cursor - line - column;
					if (column <= width && age < .12) nextChange = Math.min(nextChange, line + column + (age < 0 ? 0 : .12));
					light = column > width ? 0 : age < 0 ? .16 : age < .12 ? 1 : .72;
					weight = age >= 0 && age < .12 ? 1.9 : 1.25;
					break;
				}
			}
			if (i >= active) light = 0;
			const x = flat ? radius : radius * cos(a), z = flat ? 0 : radius * sin(a);
			const k = i * 3;
			const depth = flat ? 1 : (z * ct + y * st + 1) / 2;
			const px = points[k] = from[k] * (1 - mix) + x * .86 * mix;
			const py = points[k + 1] = from[k + 1] * (1 - mix) + (flat ? y : y * ct - z * st) * .86 * mix;
			const alpha = points[k + 2] = from[k + 2] * (1 - mix) + (.26 + .74 * depth) * light * mix;
			if (alpha < .01) continue;
			if (state$2 === "solving" && i < nodes) {
				ctx.globalAlpha = alpha * .5 * mix;
				ctx.beginPath();
				for (let j = 0; j < k; j += 3) {
					const dx = px - points[j], dy = py - points[j + 1];
					if (dx * dx + dy * dy > .84 * .84) continue;
					ctx.moveTo(points[j], points[j + 1]);
					ctx.lineTo(px, py);
				}
				ctx.stroke();
			}
			ctx.globalAlpha = Math.min(1, alpha);
			ctx.beginPath();
			ctx.arc(px, py, (.245 + .21 * alpha) * weight / rows, 0, tau);
			ctx.fill();
		}
	};
}

//#endregion
//#region src/client/controls/glass/orb-phases.ts
/** Host `data-process-activity` kinds → orb state. */
const ACTIVITY_STATE = {
	thinking: "thinking",
	plan: "planning",
	read: "searching",
	readImage: "searching",
	search: "searching",
	webSearch: "searching",
	webFetch: "searching",
	edit: "working",
	write: "working",
	commands: "working",
	code: "working",
	tools: "connecting",
	subagents: "working",
	context: "working",
	questions: "listening"
};
/** Tool-name → orb state (used by unit tests and as a future session-state hook). */
function orbStateFromActivity(activity) {
	if (typeof activity !== "string") return null;
	return ACTIVITY_STATE[activity] ?? null;
}
/** Localized label words per language (callers append the ellipsis). */
const ORB_LABELS = {
	zh: {
		idle: "等待指令",
		listening: "正在聆听",
		thinking: "正在思考",
		planning: "制定计划",
		searching: "检索资料",
		connecting: "连接工具",
		working: "执行任务",
		solving: "推理解题",
		writing: "撰写回复"
	},
	en: {
		idle: "Waiting",
		listening: "Listening",
		thinking: "Thinking",
		planning: "Planning",
		searching: "Searching",
		connecting: "Connecting",
		working: "Working",
		solving: "Solving",
		writing: "Writing"
	}
};
/** Pick zh / en from the page language (falls back to the browser locale). */
function orbLanguage(doc = typeof document === "undefined" ? void 0 : document) {
	const lang = doc?.documentElement?.lang || (typeof navigator === "undefined" ? "" : navigator.language) || "zh";
	return lang.toLowerCase().startsWith("zh") ? "zh" : "en";
}
/** Display label for one phase, e.g. `正在思考…`. */
function orbLabel(state$2, doc) {
	return `${ORB_LABELS[orbLanguage(doc)][state$2]}…`;
}
/**
* Read the live orb phase from the host DOM.
* @param root - document or a subtree holding the chat flow + running status.
* @returns the phase, or null while no visible running status is mounted.
*/
function detectOrbState(root) {
	const running = root.querySelector("[data-chat-running]:not([data-holding])");
	if (running === null) return null;
	const headers = root.querySelectorAll("[data-process-activity]");
	for (let i = headers.length - 1; i >= 0; i -= 1) {
		const header = headers[i];
		if (header === void 0 || header.querySelector("[data-shimmer]") === null) continue;
		const mapped = orbStateFromActivity(header.getAttribute("data-process-activity"));
		if (mapped !== null) return mapped;
	}
	const steps = root.querySelectorAll("[data-chat-flow-kind=\"assistant-step\"]");
	for (let i = steps.length - 1; i >= 0; i -= 1) {
		const step = steps[i];
		if (step === void 0 || step.querySelector("[data-streaming]") === null) continue;
		if (step.querySelector("[data-state=\"running\"]") !== null) return "solving";
		return "writing";
	}
	const flow = root.querySelector("[data-chat-flow]");
	if (flow !== null && flow.querySelector("[data-shimmer]") !== null) return "working";
	if (running !== null) return "thinking";
	return null;
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\controls\glass\ThinkingOrbs.module.css.mjs
const css$6 = ".ThinkingOrbs_orb{display:inline-flex;align-items:center;vertical-align:middle;line-height:1.4}.ThinkingOrbs_canvas{flex:none}.ThinkingOrbs_pill{position:relative;gap:.55em;padding:.3em 1.15em .3em .55em;border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:999px;background:linear-gradient(180deg,#ffffff2e,#fff0 55%),color-mix(in srgb,currentColor calc(var(--orb-tint, .6) * 9%),transparent);box-shadow:inset 0 1px #ffffff42,inset 0 -1px color-mix(in srgb,currentColor 8%,transparent),0 6px 16px #00000029;-webkit-backdrop-filter:blur(10px) saturate(1.45);backdrop-filter:blur(10px) saturate(1.45);font-weight:600;letter-spacing:-.015em;white-space:nowrap;isolation:isolate}.ThinkingOrbs_shimmer{--orb-base: color-mix(in srgb, currentColor 86%, transparent);--orb-light: color-mix(in srgb, currentColor 43%, white);background-color:transparent}@media(prefers-reduced-motion:no-preference)and (forced-colors:none){@supports (background-clip: text) and (-webkit-text-fill-color: transparent){.ThinkingOrbs_shimmer{background-image:linear-gradient(108deg,var(--orb-base) 38%,var(--orb-light) 50%,var(--orb-base) 62%);background-size:300% 100%;background-position:100% 50%;background-repeat:no-repeat;background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}body[data-ds-dark-theme] .ThinkingOrbs_shimmer{--orb-base: color-mix(in srgb, currentColor 58%, transparent);--orb-light: white}}}.ThinkingOrbs_stateName{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}";
const tagId$6 = "@linrx-223/dsh-LiquidGlass-ui/ThinkingOrbs.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$6) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$6;
	tag.textContent = css$6;
	document.head.appendChild(tag);
}
var ThinkingOrbs_default = {
	orb: "ThinkingOrbs_orb",
	canvas: "ThinkingOrbs_canvas",
	pill: "ThinkingOrbs_pill",
	shimmer: "ThinkingOrbs_shimmer",
	stateName: "ThinkingOrbs_stateName"
};

//#endregion
//#region src/client/controls/glass/GlassThinkingOrbs.tsx
/**
* Render one thinking orb.
* @param props - phase, size, color, motion and capsule options.
*/
function GlassThinkingOrbs({ state: state$2 = "thinking", size = 40, color, speed = 1, label, tint = .6, live: _live, shimmer = true, paused = false, "aria-hidden": ariaHidden, className }) {
	const diameter = Math.max(12, Math.min(256, size));
	const canvasRef = (0, react.useRef)(null);
	const textRef = (0, react.useRef)(null);
	const drawRef = (0, react.useRef)(void 0);
	const refreshRef = (0, react.useRef)(() => {});
	const timeRef = (0, react.useRef)(0);
	const lastRef = (0, react.useRef)(0);
	const sweepingRef = (0, react.useRef)(false);
	const visibleRef = (0, react.useRef)(true);
	const propsRef = (0, react.useRef)({
		state: state$2,
		speed,
		paused,
		shimmer,
		label
	});
	propsRef.current = {
		state: state$2,
		speed,
		paused,
		shimmer,
		label
	};
	(0, react.useEffect)(() => {
		const canvas = canvasRef.current;
		const context = canvas?.getContext("2d");
		if (canvas === null || context === null || context === void 0) return;
		canvas.width = canvas.height = Math.round(diameter * Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
		drawRef.current = createOrbRenderer(context, diameter);
		const motion = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : void 0;
		let observer;
		const tick$1 = (now) => {
			const current$1 = propsRef.current;
			const delta = Math.max(0, Math.min(.08, (now - lastRef.current) / 1e3));
			lastRef.current = now;
			timeRef.current += delta * current$1.speed;
			drawRef.current?.(current$1.state, timeRef.current, delta, false);
			if (current$1.shimmer && textRef.current !== null) {
				const progress = Math.min(1, timeRef.current % 2.2 / (2.2 * .78));
				if (progress < 1 || sweepingRef.current) textRef.current.style.backgroundPositionX = `${(100 * (1 - progress)).toFixed(2)}%`;
				sweepingRef.current = progress < 1;
			}
		};
		const refresh = () => {
			const current$1 = propsRef.current;
			const still = current$1.paused || current$1.speed <= 0 || motion?.matches === true;
			const shown = visibleRef.current && !document.hidden;
			scheduleOrb(tick$1, shown && !still);
			if (!shown) return;
			context.fillStyle = context.strokeStyle = getComputedStyle(canvas).color;
			lastRef.current = performance.now();
			if (still) drawRef.current?.(current$1.state, timeRef.current, 0, true);
		};
		refreshRef.current = refresh;
		motion?.addEventListener("change", refresh);
		document.addEventListener("visibilitychange", refresh);
		if (typeof IntersectionObserver !== "undefined") {
			observer = new IntersectionObserver(([entry]) => {
				visibleRef.current = entry?.isIntersecting ?? true;
				refresh();
			});
			observer.observe(canvas);
		}
		refresh();
		return () => {
			observer?.disconnect();
			motion?.removeEventListener("change", refresh);
			document.removeEventListener("visibilitychange", refresh);
			scheduleOrb(tick$1, false);
			drawRef.current = void 0;
			refreshRef.current = () => {};
		};
	}, [diameter]);
	(0, react.useEffect)(() => {
		refreshRef.current();
	}, [
		state$2,
		color,
		speed,
		paused,
		shimmer,
		label
	]);
	const stateName = ORB_LABELS[orbLanguage()][state$2];
	const pillStyle = { "--orb-tint": tint };
	const statusProps = ariaHidden === true ? { "aria-hidden": true } : {
		role: "status",
		"aria-atomic": true
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
		className: [
			ThinkingOrbs_default.orb,
			label !== void 0 && label !== "" ? ThinkingOrbs_default.pill : "",
			className
		].filter(Boolean).join(" "),
		style: label !== void 0 && label !== "" ? pillStyle : void 0,
		...statusProps,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("canvas", {
			ref: canvasRef,
			className: ThinkingOrbs_default.canvas,
			"aria-hidden": "true",
			style: {
				width: diameter,
				height: diameter,
				color
			}
		}), label !== void 0 && label !== "" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			ref: textRef,
			className: shimmer && !paused && speed > 0 && visibleRef.current ? ThinkingOrbs_default.shimmer : void 0,
			children: label
		}) : ariaHidden === true ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: ThinkingOrbs_default.stateName,
			children: stateName
		})]
	});
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\motion\OrbShowcase.module.css.mjs
const css$5 = ".OrbShowcase_showcase{display:grid;justify-items:center;gap:22px;padding:12px 0 10px}.OrbShowcase_stage{display:flex;justify-content:center;font-size:20px;line-height:1.4}.OrbShowcase_options{display:grid;width:min(100%,500px);grid-template-columns:repeat(3,1fr);gap:7px}.OrbShowcase_option{display:flex;align-items:center;justify-content:center;gap:8px;padding:9px 0;border:1px solid transparent;border-radius:12px;background:transparent;font:500 13px/1.4 system-ui,sans-serif;color:inherit;cursor:pointer}.OrbShowcase_option:hover{background:color-mix(in srgb,currentColor 4%,transparent)}.OrbShowcase_option[aria-pressed=true]{background:color-mix(in srgb,currentColor 8%,transparent);border-color:color-mix(in srgb,currentColor 18%,transparent)}.OrbShowcase_option:focus-visible{outline:2px solid var(--dsw-alias-brand-primary, #4d8dff);outline-offset:2px}@media(max-width:560px){.OrbShowcase_showcase{gap:16px}.OrbShowcase_option{flex-direction:column;gap:5px;font-size:12px}}";
const tagId$5 = "@linrx-223/dsh-LiquidGlass-ui/OrbShowcase.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$5) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$5;
	tag.textContent = css$5;
	document.head.appendChild(tag);
}
var OrbShowcase_default = {
	showcase: "OrbShowcase_showcase",
	stage: "OrbShowcase_stage",
	options: "OrbShowcase_options",
	option: "OrbShowcase_option"
};

//#endregion
//#region src/client/motion/OrbShowcase.tsx
/** Large preview pill + clickable grid covering all nine orb states. */
function OrbShowcase({ groupLabel, initial = "thinking" }) {
	const [state$2, setState] = (0, react.useState)(initial);
	const labels$1 = ORB_LABELS[orbLanguage()];
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: OrbShowcase_default.showcase,
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			className: OrbShowcase_default.stage,
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassThinkingOrbs, {
				state: state$2,
				size: 60,
				label: `${labels$1[state$2]}…`
			})
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			className: OrbShowcase_default.options,
			role: "group",
			"aria-label": groupLabel,
			children: THINKING_ORB_STATES.map((key) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
				type: "button",
				className: OrbShowcase_default.option,
				"aria-pressed": key === state$2,
				onClick: () => setState(key),
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassThinkingOrbs, {
					state: key,
					size: 24,
					"aria-hidden": true
				}), labels$1[key]]
			}, key))
		})]
	});
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\motion\MotionSection.module.css.mjs
const css$4 = ".MotionSection_section{display:flex;flex-direction:column;gap:var(--dsu-space-3, 12px)}.MotionSection_heading{margin:0;font-size:16px;line-height:24px;font-weight:600}.MotionSection_intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}.MotionSection_row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 0}.MotionSection_rowDivider{border-top:1px solid var(--dsw-alias-border-l2)}.MotionSection_rowDisabled{opacity:.5}.MotionSection_rowText{min-width:0}.MotionSection_title{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}.MotionSection_desc{margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.MotionSection_selector{display:inline-flex;align-items:center;gap:12px;height:var(--dsu-control-h, 32px);padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-control-radius, 6px);background:var(--dsw-specific-input-major);font:inherit;font-size:var(--dsu-font-md, 13px);line-height:20px;color:var(--dsw-alias-label-primary);cursor:pointer}.MotionSection_selector:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}.MotionSection_selector:disabled{cursor:default;color:var(--dsw-alias-label-tertiary)}.MotionSection_chevron{flex:none}.MotionSection_presets{display:inline-flex;gap:6px;flex:none}.MotionSection_preset{display:inline-flex;align-items:center;gap:6px;height:var(--dsu-control-h, 32px);padding:0 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-pill-radius, 999px);background:transparent;font:inherit;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);cursor:pointer;transition:background-color .16s ease,border-color .16s ease,color .16s ease}.MotionSection_preset:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}.MotionSection_presetActive{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-label-primary)}.MotionSection_switchStyle{flex:none;display:inline-flex;align-items:center;gap:12px}.MotionSection_stylePicker{display:inline-flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsu-pill-radius, 999px);background:var(--dsw-specific-input-major)}.MotionSection_styleOption{height:26px;padding:0 10px;border:0;border-radius:var(--dsu-pill-radius, 999px);background:none;font:inherit;font-size:12px;line-height:26px;color:var(--dsw-alias-label-secondary);cursor:pointer;transition:background-color .16s ease,color .16s ease}.MotionSection_styleOption:hover:not(:disabled){color:var(--dsw-alias-label-primary)}.MotionSection_styleOptionOn,.MotionSection_styleOptionOn:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-brand-text)}@media(max-width:560px){.MotionSection_row{flex-wrap:wrap}.MotionSection_selector{max-width:100%}.MotionSection_presets{flex-wrap:wrap}.MotionSection_switchStyle{width:100%;justify-content:flex-start;flex-wrap:wrap}}.MotionSection_orbSide{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:flex-end}";
const tagId$4 = "@linrx-223/dsh-LiquidGlass-ui/MotionSection.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$4) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$4;
	tag.textContent = css$4;
	document.head.appendChild(tag);
}
var MotionSection_default = {
	section: "MotionSection_section",
	heading: "MotionSection_heading",
	intro: "MotionSection_intro",
	row: "MotionSection_row",
	rowDivider: "MotionSection_rowDivider",
	rowDisabled: "MotionSection_rowDisabled",
	rowText: "MotionSection_rowText",
	title: "MotionSection_title",
	desc: "MotionSection_desc",
	selector: "MotionSection_selector",
	chevron: "MotionSection_chevron",
	presets: "MotionSection_presets",
	preset: "MotionSection_preset",
	presetActive: "MotionSection_presetActive",
	switchStyle: "MotionSection_switchStyle",
	stylePicker: "MotionSection_stylePicker",
	styleOption: "MotionSection_styleOption",
	styleOptionOn: "MotionSection_styleOptionOn",
	orbSide: "MotionSection_orbSide"
};

//#endregion
//#region src/client/motion/MotionSection.tsx
/** The selectable transcript styles, in display order (the default is the first). */
const STYLE_OPTIONS = [
	{
		id: "fade-up",
		label: "styleFadeUp"
	},
	{
		id: "fade",
		label: "styleFade"
	},
	{
		id: "rise-scale",
		label: "styleRiseScale"
	},
	{
		id: "slide-in",
		label: "styleSlideIn"
	},
	{
		id: "blur-in",
		label: "styleBlurIn"
	},
	{
		id: "scale-in",
		label: "styleScaleIn"
	}
];
/** The selectable sidebar styles, in display order (the default is the first). */
const SIDEBAR_OPTIONS = [
	{
		id: "slide-left",
		label: "styleSlideLeft"
	},
	{
		id: "fade",
		label: "styleFade"
	},
	{
		id: "expand",
		label: "styleExpand"
	},
	{
		id: "slide-down",
		label: "styleSlideDown"
	}
];
/** The selectable new-conversation styles (large-surface, gentle set). */
const NEW_CHAT_OPTIONS = [
	{
		id: "reveal",
		label: "styleReveal"
	},
	{
		id: "fade",
		label: "styleFade"
	},
	{
		id: "bloom",
		label: "styleBloom"
	},
	{
		id: "zoom",
		label: "styleZoom"
	}
];
/** Preset label + description locale keys, keyed by preset id (see MOTION_PRESETS). */
const PRESET_META = {
	fluid: {
		label: "presetFluid",
		desc: "presetFluidDesc"
	},
	elegant: {
		label: "presetElegant",
		desc: "presetElegantDesc"
	},
	minimal: {
		label: "presetMinimal",
		desc: "presetMinimalDesc"
	}
};
/** Whether a config bundle matches the section's current motion values. */
function matchesPreset(section, config) {
	return (section?.motionEnabled ?? true) === config.motionEnabled && (section?.motionStyle ?? DEFAULT_MOTION_STYLE) === config.motionStyle && (section?.sidebarMotionEnabled ?? true) === config.sidebarMotionEnabled && (section?.sidebarMotionStyle ?? DEFAULT_SIDEBAR_MOTION_STYLE) === config.sidebarMotionStyle && (section?.selectionMotionEnabled ?? true) === config.selectionMotionEnabled && (section?.newChatMotionEnabled ?? true) === config.newChatMotionEnabled && (section?.newChatMotionStyle ?? DEFAULT_NEW_CHAT_MOTION_STYLE) === config.newChatMotionStyle && (section?.settingsMotionEnabled ?? true) === config.settingsMotionEnabled;
}
/**

* Render the motion settings section content.

* @param props - composed Settings slot props.

*/
function MotionSection({ useMotion, setMotionEnabled, setMotionStyle, setSidebarMotionEnabled, setSidebarMotionStyle, setSelectionMotionEnabled, setNewChatMotionEnabled, setNewChatMotionStyle, setSettingsMotionEnabled, setThinkingOrbEnabled, applyMotionPreset, t }) {
	const scope = useMotion((value) => value);
	const enabled = scope?.value?.motionEnabled ?? true;
	const sidebarEnabled = scope?.value?.sidebarMotionEnabled ?? true;
	const selectionEnabled = scope?.value?.selectionMotionEnabled ?? true;
	const newChatEnabled = scope?.value?.newChatMotionEnabled ?? true;
	const settingsEnabled = scope?.value?.settingsMotionEnabled ?? true;
	const orbEnabled = scope?.value?.thinkingOrbEnabled ?? true;
	const newChatStyle = isNewChatMotionStyle(scope?.value?.newChatMotionStyle) ? scope.value.newChatMotionStyle : DEFAULT_NEW_CHAT_MOTION_STYLE;
	const style = isMotionStyle(scope?.value?.motionStyle) ? scope.value.motionStyle : DEFAULT_MOTION_STYLE;
	const sidebarStyle = isSidebarMotionStyle(scope?.value?.sidebarMotionStyle) ? scope.value.sidebarMotionStyle : DEFAULT_SIDEBAR_MOTION_STYLE;
	const translator = t;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: MotionSection_default.section,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
				className: MotionSection_default.heading,
				children: translator("title")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: MotionSection_default.intro,
				children: translator("intro")
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${MotionSection_default.rowDivider}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("presetTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("presetDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: MotionSection_default.presets,
					role: "group",
					"aria-label": translator("presetTitle"),
					children: MOTION_PRESETS.map((preset) => {
						const meta = PRESET_META[preset.id];
						if (meta === void 0) return null;
						return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GlassButton, {
							size: "sm",
							variant: matchesPreset(scope?.value, preset.config) ? "primary" : "quiet",
							"aria-pressed": matchesPreset(scope?.value, preset.config),
							title: translator(meta.desc),
							onClick: () => applyMotionPreset(preset.id),
							children: translator(meta.label)
						}, preset.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${MotionSection_default.rowDivider}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("toggleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("toggleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
					checked: enabled,
					onChange: setMotionEnabled,
					label: translator("toggleTitle")
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${enabled ? "" : MotionSection_default.rowDisabled}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("styleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("styleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
					label: translator("styleTitle"),
					value: style,
					options: STYLE_OPTIONS.map((option) => ({
						id: option.id,
						label: translator(option.label)
					})),
					disabled: !enabled,
					onChange: (id) => {
						if (isMotionStyle(id)) setMotionStyle(id);
					}
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${MotionSection_default.rowDivider}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("sidebarToggleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("sidebarToggleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
					checked: sidebarEnabled,
					onChange: setSidebarMotionEnabled,
					label: translator("sidebarToggleTitle")
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${sidebarEnabled ? "" : MotionSection_default.rowDisabled}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("sidebarStyleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("sidebarStyleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
					label: translator("sidebarStyleTitle"),
					value: sidebarStyle,
					options: SIDEBAR_OPTIONS.map((option) => ({
						id: option.id,
						label: translator(option.label)
					})),
					disabled: !sidebarEnabled,
					onChange: (id) => {
						if (isSidebarMotionStyle(id)) setSidebarMotionStyle(id);
					}
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${MotionSection_default.rowDivider}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("selectionToggleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("selectionToggleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
					checked: selectionEnabled,
					onChange: setSelectionMotionEnabled,
					label: translator("selectionToggleTitle")
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${MotionSection_default.rowDivider}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("newChatToggleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("newChatToggleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
					checked: newChatEnabled,
					onChange: setNewChatMotionEnabled,
					label: translator("newChatToggleTitle")
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${newChatEnabled ? "" : MotionSection_default.rowDisabled}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("newChatStyleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("newChatStyleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshDropdown, {
					label: translator("newChatStyleTitle"),
					value: newChatStyle,
					options: NEW_CHAT_OPTIONS.map((option) => ({
						id: option.id,
						label: translator(option.label)
					})),
					disabled: !newChatEnabled,
					onChange: (id) => {
						if (isNewChatMotionStyle(id)) setNewChatMotionStyle(id);
					}
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${MotionSection_default.rowDivider}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("settingsToggleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("settingsToggleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
					checked: settingsEnabled,
					onChange: setSettingsMotionEnabled,
					label: translator("settingsToggleTitle")
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: `${MotionSection_default.row} ${MotionSection_default.rowDivider}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: MotionSection_default.rowText,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.title,
						children: translator("orbToggleTitle")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: MotionSection_default.desc,
						children: translator("orbToggleDesc")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: MotionSection_default.orbSide,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DshSwitch, {
						checked: orbEnabled,
						onChange: setThinkingOrbEnabled,
						label: translator("orbToggleTitle")
					})
				})]
			}),
			orbEnabled ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(OrbShowcase, { groupLabel: translator("orbToggleTitle") }) : null
		]
	});
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\motion\motion.module.css.mjs
const css$3 = ".dsu-motion-fade-up{animation:motion_dsu-motion-rise .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-fade{animation:motion_dsu-motion-fade-in .24s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-rise-scale{animation:motion_dsu-motion-rise-scale .3s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-slide-in{animation:motion_dsu-motion-slide-in .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-blur-in{animation:motion_dsu-motion-blur-in .3s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-scale-in{animation:motion_dsu-motion-scale-in .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-slide-left{animation:motion_dsu-motion-slide-left .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-expand{animation:motion_dsu-motion-expand .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms);transform-origin:top}.dsu-motion-slide-down{animation:motion_dsu-motion-slide-down .28s cubic-bezier(.33,1,.68,1) both;animation-delay:var(--dsu-motion-delay, 0ms)}.dsu-motion-panel{animation:motion_dsu-motion-panel .3s cubic-bezier(.33,1,.68,1) both}.dsu-motion-reveal{animation:motion_dsu-motion-reveal .42s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-reveal{0%{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}.dsu-motion-bloom{animation:motion_dsu-motion-bloom .42s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-bloom{0%{opacity:0;transform:scale(.99)}to{opacity:1;transform:none}}.dsu-motion-zoom{animation:motion_dsu-motion-zoom .4s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-zoom{0%{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-panel{0%{opacity:.4;transform:translateY(6px)}to{opacity:1;transform:none}}.dsu-motion-select{animation:motion_dsu-motion-select .32s cubic-bezier(.33,1,.68,1) both}@keyframes motion_dsu-motion-select{0%{box-shadow:inset 0 0 0 0 transparent,inset 3px 0 0 0 transparent}to{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsu-accent, #4176e6) 45%,transparent),inset 3px 0 color-mix(in srgb,var(--dsu-accent, #4176e6) 90%,transparent)}}@keyframes motion_dsu-motion-rise{0%{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-fade-in{0%{opacity:0}to{opacity:1}}@keyframes motion_dsu-motion-rise-scale{0%{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-slide-in{0%{opacity:0;transform:translate(12px)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-slide-left{0%{opacity:0;transform:translate(-12px)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-blur-in{0%{opacity:0;filter:blur(6px);transform:translateY(4px)}to{opacity:1;filter:blur(0);transform:none}}@keyframes motion_dsu-motion-scale-in{0%{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-expand{0%{opacity:0;transform:scaleY(.8)}to{opacity:1;transform:none}}@keyframes motion_dsu-motion-slide-down{0%{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.dsu-motion-fade-up,.dsu-motion-fade,.dsu-motion-rise-scale,.dsu-motion-slide-in,.dsu-motion-blur-in,.dsu-motion-scale-in,.dsu-motion-slide-left,.dsu-motion-expand,.dsu-motion-slide-down,.dsu-motion-reveal,.dsu-motion-bloom,.dsu-motion-zoom{animation-name:motion_dsu-motion-fade-in;animation-duration:.1s;animation-delay:0ms}.dsu-motion-select,.dsu-motion-panel{animation:none}}";
const tagId$3 = "@linrx-223/dsh-LiquidGlass-ui/motion.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$3) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$3;
	tag.textContent = css$3;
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
function anyMotionEnabled(state$2) {
	return state$2.transcript || state$2.sidebar || state$2.selection || state$2.newChat;
}
/**
* Install the entrance-motion engine. Starts observing immediately (batches
* buffer while disabled) and returns the engine handle: teardown plus the
* session-switch replay signal (see {@link MotionEngine}).
* @param options - feature-state access (scope-driven).
*/
function installConversationEntrance(options) {
	let state$2 = options.getState();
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
		const styleCls = styleClass(isTree ? state$2.sidebarStyle : state$2.style);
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
		} else if (!next.selection && state$2.selection) for (const row of document.querySelectorAll(`.${SELECT_ANIMATION_CLASS}`)) row.classList.remove(SELECT_ANIMATION_CLASS);
		state$2 = next;
		if (anyMotionEnabled(state$2)) {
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
		if (disposed || !anyMotionEnabled(state$2)) return;
		const items = [...document.querySelectorAll(TREE_ITEM)].filter(isTreeItem);
		if (items.length === 0 && bootAttempts < MAX_SWITCH_RETRIES) {
			bootAttempts += 1;
			bootTimer = window.setTimeout(scanTreeBoot, SWITCH_RETRY_MS);
			return;
		}
		if (bootScanned) return;
		bootScanned = true;
		const fresh = items.filter((item) => !item.classList.contains(ROW_IN_CLASS));
		if (fresh.length > 0 && state$2.sidebar) applyBatch(fresh, true);
		const selected = items.find((item) => item.getAttribute("aria-selected") === "true");
		if (selected !== void 0) playSelectAnimation(selected);
	}
	function flush() {
		if (pending.length === 0) return;
		const now = performance.now();
		const fresh = pending.filter((batch) => now - batch.time <= FRESHNESS_WINDOW_MS);
		for (const batch of fresh) {
			const isTree = batch.rows[0] !== void 0 && isTreeItem(batch.rows[0]);
			if (isTree ? !state$2.sidebar : !state$2.transcript) continue;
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
		if (disposed || !state$2.selection) return;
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
		if (state$2.transcript || state$2.sidebar) for (const batch of batches) {
			if (batch.rows[0] !== void 0 && isTreeItem(batch.rows[0])) {
				if (!state$2.sidebar) continue;
				applyBatch(batch.rows, batch.load);
				for (const row of batch.rows) if (row.getAttribute("aria-selected") === "true") playSelectAnimation(row);
				continue;
			}
			if (state$2.transcript) applyBatch(batch.rows, batch.load);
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
		if (disposed || !anyMotionEnabled(state$2)) return;
		const rows = [...document.querySelectorAll(ANCHOR)].filter(isChatRow);
		const flow = document.querySelector("[data-chat-flow]");
		if (rows.length === 0 && flow === null && switchAttempts < MAX_SWITCH_RETRIES) {
			switchAttempts += 1;
			switchTimer = window.setTimeout(tryReplay, SWITCH_RETRY_MS);
			return;
		}
		if (rows.length > 0 && state$2.transcript) applyBatch(rows, true);
		if (flow !== null && state$2.transcript) panelEntrance(flow);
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
			const current$1 = document.querySelector("[data-composer-seat]");
			if (current$1 === null) return;
			applied = true;
			classEntrance(current$1, styleClass(style));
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\thinking-orb\orb-runtime.module.css.mjs
const css$2 = ".orb_runtime_slot{display:inline-flex;align-items:center;margin-top:4px;height:calc(28px + var(--dsh-content-font-delta, 0px));min-width:0}.orb_runtime_pill{position:relative;display:inline-flex;align-items:center;gap:.5em;padding:.12em .95em .12em .3em;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:999px;background:linear-gradient(180deg,#ffffff29,#fff0 55%),color-mix(in srgb,currentColor calc(var(--orb-tint, .6) * 9%),transparent);box-shadow:inset 0 1px #ffffff3d,inset 0 -1px color-mix(in srgb,currentColor 8%,transparent),0 6px 16px #00000024;-webkit-backdrop-filter:blur(10px) saturate(1.45);backdrop-filter:blur(10px) saturate(1.45);font-size:calc(var(--dsh-content-font-size, 14px) - 2px);font-weight:600;line-height:1.5;letter-spacing:-.01em;white-space:nowrap;isolation:isolate}.orb_runtime_canvas{flex:none;display:block}.orb_runtime_label{color:transparent;--orb-base: color-mix(in srgb, currentColor 86%, transparent);--orb-light: color-mix(in srgb, currentColor 43%, white)}@supports (background-clip: text) and (-webkit-text-fill-color: transparent){.orb_runtime_label{background-image:linear-gradient(108deg,var(--orb-base) 38%,var(--orb-light) 50%,var(--orb-base) 62%);background-size:300% 100%;background-position:100% 50%;background-repeat:no-repeat;background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent;color:transparent}body[data-ds-dark-theme] .orb_runtime_label{--orb-base: color-mix(in srgb, currentColor 62%, transparent);--orb-light: white}}@supports not ((background-clip: text) or (-webkit-text-fill-color: transparent)){.orb_runtime_label{color:inherit}}@media(prefers-reduced-motion:no-preference)and (forced-colors:none){@supports (background-clip: text) and (-webkit-text-fill-color: transparent){.orb_runtime_label{animation:orb_runtime_orbSweep 2.2s linear infinite}}}@keyframes orb_runtime_orbSweep{0%{background-position-x:100%}66%{background-position-x:0%}to{background-position-x:0%}}html[data-dsu-orb=\"1\"] [data-chat-running]:not([data-holding])>span[class*=_runningContent],html[data-dsu-orb=\"1\"] [data-chat-running]:not([data-holding])>span:has(>[data-shimmer]){display:none}";
const tagId$2 = "@linrx-223/dsh-LiquidGlass-ui/orb-runtime.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$2) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$2;
	tag.textContent = css$2;
	document.head.appendChild(tag);
}
var orb_runtime_default = {
	slot: "orb_runtime_slot",
	pill: "orb_runtime_pill",
	canvas: "orb_runtime_canvas",
	label: "orb_runtime_label",
	orbSweep: "orb_runtime_orbSweep"
};

//#endregion
//#region src/client/thinking-orb/install.ts
/** Diameter of the orb inside the running row (CSS px). */
const ORB_SIZE = 22;
/** Gap between the pill and the status row's right edge never matters; tint = upstream default. */
const ORB_TINT = .6;
/**
* Install the DOM enhancer. Idempotent per call; returns a disposer.
* @param options - enable gate + sizing override.
* @returns disposer that restores the stock running row.
*/
function installThinkingOrb(options) {
	const size = options.size ?? ORB_SIZE;
	const orbs = new Map();
	let disposed = false;
	let stopPolling;
	const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
	const makeOrb = (runningEl, initialState) => {
		const slot = document.createElement("span");
		slot.className = orb_runtime_default.slot;
		slot.setAttribute("data-dsu-orb-slot", "");
		slot.setAttribute("role", "status");
		slot.setAttribute("aria-live", "polite");
		slot.setAttribute("aria-atomic", "true");
		const pill = document.createElement("span");
		pill.className = orb_runtime_default.pill;
		pill.style.setProperty("--orb-tint", String(ORB_TINT));
		const canvas = document.createElement("canvas");
		canvas.className = orb_runtime_default.canvas;
		canvas.setAttribute("aria-hidden", "true");
		const dpr = Math.min(3, Math.max(2, typeof devicePixelRatio === "number" ? devicePixelRatio : 2));
		canvas.width = canvas.height = Math.round(size * dpr);
		canvas.style.width = canvas.style.height = `${size}px`;
		canvas.style.color = "inherit";
		const label = document.createElement("span");
		label.className = orb_runtime_default.label;
		label.textContent = orbLabel(initialState);
		const context = canvas.getContext("2d");
		if (context === null) return null;
		const draw = createOrbRenderer(context, size);
		pill.append(canvas, label);
		slot.append(pill);
		runningEl.append(slot);
		const orb = {
			slot,
			canvas,
			label,
			draw,
			tick: () => {},
			state: initialState,
			labelText: label.textContent,
			ink: "",
			time: 0,
			last: performance.now(),
			visible: true,
			observer: void 0,
			running: false
		};
		const tick$1 = (now) => {
			const delta = Math.max(0, Math.min(.08, (now - orb.last) / 1e3));
			orb.last = now;
			orb.time += delta;
			orb.draw(orb.state, orb.time, delta, false);
		};
		orb.tick = tick$1;
		if (typeof IntersectionObserver !== "undefined") {
			orb.observer = new IntersectionObserver(([entry]) => {
				orb.visible = entry?.isIntersecting ?? true;
				updateSchedule(orb);
			});
			orb.observer.observe(slot);
		}
		return orb;
	};
	const updateSchedule = (orb) => {
		const live = !disposed && orb.slot.isConnected && orb.visible && !document.hidden;
		const animate = live && !reducedMotion();
		if (animate === orb.running) {
			if (live && !animate) drawStill(orb);
			return;
		}
		orb.running = animate;
		orb.last = performance.now();
		scheduleOrb(orb.tick, animate);
		if (!animate && live) drawStill(orb);
	};
	const drawStill = (orb) => {
		syncInk(orb);
		orb.draw(orb.state, orb.time, 0, true);
	};
	const syncInk = (orb) => {
		const ink = getComputedStyle(orb.canvas).color;
		if (ink === orb.ink) return;
		orb.ink = ink;
		const context = orb.canvas.getContext("2d");
		if (context !== null) context.fillStyle = context.strokeStyle = ink;
	};
	const destroyOrb = (orb) => {
		orb.observer?.disconnect();
		scheduleOrb(orb.tick, false);
		orb.slot.remove();
	};
	const sync = () => {
		if (disposed) return;
		const enabled = options.getEnabled();
		const doc = document.documentElement;
		if (!enabled) {
			if (doc.getAttribute("data-dsu-orb") !== null) doc.removeAttribute("data-dsu-orb");
			for (const orb of orbs.values()) destroyOrb(orb);
			orbs.clear();
			return;
		}
		let state$2;
		try {
			state$2 = detectOrbState(document);
		} catch {
			state$2 = null;
		}
		const runningEls = [...document.querySelectorAll("[data-chat-running]:not([data-holding])")];
		for (const [el, orb] of orbs) {
			if (runningEls.includes(el) && orb.slot.isConnected) continue;
			destroyOrb(orb);
			orbs.delete(el);
		}
		if (runningEls.length === 0 || state$2 === null) {
			doc.removeAttribute("data-dsu-orb");
			return;
		}
		doc.setAttribute("data-dsu-orb", "1");
		for (const el of runningEls) {
			let orb = orbs.get(el);
			if (orb === void 0) {
				const created = makeOrb(el, state$2);
				if (created === null) continue;
				orbs.set(el, created);
				orb = created;
			} else if (!orb.slot.isConnected) el.append(orb.slot);
			if (orb.state !== state$2) {
				orb.state = state$2;
				if (!orb.running) drawStill(orb);
			}
			const nextLabel = orbLabel(state$2);
			if (orb.labelText !== nextLabel) {
				orb.labelText = nextLabel;
				orb.label.textContent = nextLabel;
			}
			syncInk(orb);
			updateSchedule(orb);
		}
	};
	stopPolling = pollEvery(sync);
	if (typeof document !== "undefined" && document.readyState === "complete") sync();
	else if (typeof window !== "undefined") window.addEventListener("load", sync, { once: true });
	return () => {
		disposed = true;
		stopPolling?.();
		if (typeof window !== "undefined") window.removeEventListener("load", sync);
		for (const orb of orbs.values()) destroyOrb(orb);
		orbs.clear();
		document.documentElement.removeAttribute("data-dsu-orb");
	};
}

//#endregion
//#region src/client/controls/switch-style.ts
let current = DEFAULT_SWITCH_STYLE;
const listeners = new Set();
/**
* Update the store; unknown values fall back to the shipped default.
* @param next - the value read from the settings scope.
*/
function setSwitchStyle(next) {
	const style = normalizeSwitchStyle(next);
	if (style === current) return;
	current = style;
	for (const listener of [...listeners]) try {
		listener();
	} catch {}
}
/**
* Mirror the scope's `switchStyle` into the store.
* @param source - the plugin settings scope.
* @returns an unsubscribe function for the scope subscription.
*/
function bindSwitchStyle(source) {
	const apply$1 = (snapshot) => {
		setSwitchStyle(snapshot.value?.switchStyle);
	};
	apply$1(source.getSnapshot());
	return source.subscribe(apply$1);
}

//#endregion
//#region src/client/settings-scope.ts
const isSame = (left, right) => JSON.stringify(left) === JSON.stringify(right);
/**
* Non-theme settings that still need a "default = remove the explicit layer"
* comparison. Theme knobs read DEFAULTS; these live beside it so a fresh
* default value never becomes an explicit override.
*/
const SETTINGS_DEFAULTS = { switchStyle: DEFAULT_SWITCH_STYLE };
const defaultOf = (field) => field in SETTINGS_DEFAULTS ? SETTINGS_DEFAULTS[field] : DEFAULTS[field];
/** Slice a raw settings object down to the fields that differ from defaults. */
const explicitFrom = (source) => {
	const out = {};
	if (source === void 0 || source === null || typeof source !== "object") return out;
	for (const [key, next] of Object.entries(source)) {
		if (key === "preset") continue;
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
	let preset = presetOf(config);
	/**
	* Build the resolved section: theme fields go through normalizeConfig, every
	* other settings field (motion / history / marketplace / features …) passes
	* through from the explicit layer. Dropping them would freeze those sections
	* on their fallback defaults.
	*/
	const buildValue = () => {
		const normalized = normalizeConfig(explicit, preset);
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
	const listeners$2 = new Set();
	/** Snapshot identity is stable between changes (React's useSyncExternalStore contract). */
	const snapshot = () => snap;
	const emit = () => {
		snap = {
			status: "ready",
			value,
			writable: true
		};
		for (const listener of [...listeners$2]) try {
			listener(snap);
		} catch {}
	};
	const mirror = () => {
		try {
			window.localStorage.setItem(KEY, JSON.stringify({
				preset,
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
		preset = presetOf(incoming);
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
			if (typeof cached?.preset === "string" && cached.preset !== "") preset = resolvePreset(cached.preset);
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
			listeners$2.add(listener);
			return () => {
				listeners$2.delete(listener);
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
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\custom.module.css.mjs
const css$1 = "html[data-dsu-active=\"1\"] body{background-image:var(--dsu-gradient, none),var(--dsu-tone, none),var(--dsu-wallpaper, none);background-size:cover;background-position:center;background-attachment:fixed;background-repeat:no-repeat;zoom:var(--dsu-font-scale, 1);--dsw-font-family: var(--dsu-font);--ds-font-family-code: var(--dsu-code-font);font-family:var(--dsw-font-family);--dsw-static-deepseek-50: color-mix(in srgb, var(--dsu-accent, #4176e6) 15%, white);--dsw-static-deepseek-100: color-mix(in srgb, var(--dsu-accent, #4176e6) 30%, white);--dsw-static-deepseek-200: color-mix(in srgb, var(--dsu-accent, #4176e6) 45%, white);--dsw-static-deepseek-300: color-mix(in srgb, var(--dsu-accent, #4176e6) 62%, white);--dsw-static-deepseek-400: color-mix(in srgb, var(--dsu-accent, #4176e6) 78%, white);--dsw-static-deepseek-450: color-mix(in srgb, var(--dsu-accent, #4176e6) 92%, white);--dsw-static-deepseek-500: var(--dsu-accent, #4176e6);--dsw-static-deepseek-600: color-mix(in srgb, var(--dsu-accent, #4176e6) 85%, black);--dsw-static-deepseek-700-delete: color-mix(in srgb, var(--dsu-accent, #4176e6) 75%, black);--dsw-static-deepseek-800: color-mix(in srgb, var(--dsu-accent, #4176e6) 60%, black);--dsw-static-deepseek-900: color-mix(in srgb, var(--dsu-accent, #4176e6) 45%, black);--dsw-alias-brand-primary: var(--dsw-static-deepseek-500);--dsw-alias-brand-primary-new-colorprimary-new-color: var(--dsw-static-deepseek-450);--dsw-alias-brand-text: var(--dsw-static-deepseek-600);--dsw-alias-button-primary-fill: var(--dsw-alias-brand-primary);--dsw-alias-button-primary-hover: var(--dsw-static-deepseek-600);--dsw-alias-interactive-bg-active: color-mix(in srgb, var(--dsu-accent, #4176e6) 16%, transparent);--dsw-alias-interactive-bg-hover-accent: color-mix(in srgb, var(--dsu-accent, #4176e6) 14%, transparent);--dsw-alias-bg-base: color-mix(in srgb, var(--dsw-static-neutral-bluish-00) var(--dsu-surface-alpha, 50%), transparent);--dsw-specific-sidebar-fill: color-mix(in srgb, var(--dsw-static-neutral-bluish-50) var(--dsu-sidebar-alpha, 50%), transparent);--dsw-chat-surface: color-mix(in srgb, var(--dsw-static-neutral-bluish-00) var(--dsu-chat-alpha, 80%), transparent);--dsw-specific-input-major: color-mix(in srgb, var(--dsw-static-neutral-bluish-00) var(--dsu-input-alpha, 82%), transparent);--dsw-alias-markdown-code-block: color-mix(in srgb, var(--dsw-static-deepseek-50) var(--dsu-code-alpha, 45%), transparent);--dsw-alias-markdown-code-block-banner: color-mix(in srgb, var(--dsw-static-deepseek-100) calc(var(--dsu-code-alpha, 45%) + 10%), transparent);--dsw-alias-markdown-inline-code: color-mix(in srgb, var(--dsw-static-deepseek-100) calc(var(--dsu-code-alpha, 45%) + 15%), transparent);--dsw-alias-scrollbar-bg-l1: color-mix(in srgb, var(--dsu-accent, #4176e6) calc(var(--dsu-scrollbar, 0) * 30%), transparent);--dsw-alias-scrollbar-bg-l2: color-mix(in srgb, var(--dsu-accent, #4176e6) calc(var(--dsu-scrollbar, 0) * 30%), transparent);--dsw-alias-scrollbar-hover-l1: color-mix(in srgb, var(--dsu-accent, #4176e6) calc(var(--dsu-scrollbar, 0) * 55%), transparent);--dsw-alias-scrollbar-hover-l2: color-mix(in srgb, var(--dsu-accent, #4176e6) calc(var(--dsu-scrollbar, 0) * 55%), transparent)}html[data-dsu-active=\"1\"] body[data-ds-dark-theme]{background-image:linear-gradient(180deg,var(--dsu-scrim, rgb(15 17 21 / .22)),var(--dsu-scrim, rgb(15 17 21 / .22))),var(--dsu-gradient, none),var(--dsu-tone, none),var(--dsu-wallpaper, none);--dsw-alias-brand-primary: var(--dsu-dark-accent, var(--dsw-static-deepseek-400));--dsw-alias-button-primary-fill: var(--dsu-dark-accent, var(--dsw-static-deepseek-400));--dsw-alias-button-primary-hover: var(--dsu-dark-accent, var(--dsw-static-deepseek-400));--dsw-alias-brand-text: var(--dsw-static-deepseek-300);--dsw-alias-bg-base: color-mix(in srgb, var(--dsw-static-neutral-bluish-950) var(--dsu-dark-alpha, var(--dsu-surface-alpha, 50%)), transparent);--dsw-specific-sidebar-fill: color-mix(in srgb, var(--dsw-static-neutral-bluish-950) var(--dsu-sidebar-alpha, var(--dsu-dark-alpha, 50%)), transparent);--dsw-chat-surface: color-mix(in srgb, var(--dsw-static-neutral-bluish-950) var(--dsu-chat-alpha, var(--dsu-dark-alpha, 50%)), transparent);--dsw-specific-input-major: color-mix(in srgb, var(--dsw-static-neutral-bluish-850) var(--dsu-input-alpha, var(--dsu-dark-alpha, 50%)), transparent);--dsw-alias-markdown-code-block: color-mix(in srgb, var(--dsw-static-neutral-bluish-900) var(--dsu-code-alpha, var(--dsu-dark-alpha, 50%)), transparent);--dsw-alias-markdown-code-block-banner: color-mix(in srgb, var(--dsw-static-neutral-bluish-850) calc(var(--dsu-code-alpha, var(--dsu-dark-alpha, 50%)) + 10%), transparent);--dsw-alias-markdown-inline-code: color-mix(in srgb, var(--dsw-static-deepseek-900) calc(var(--dsu-code-alpha, var(--dsu-dark-alpha, 50%)) + 15%), transparent)}html[data-dsu-active=\"1\"] #custom_root{backdrop-filter:blur(var(--dsu-blur, 0px)) saturate(var(--dsu-saturate, 1.25));-webkit-backdrop-filter:blur(var(--dsu-blur, 0px)) saturate(var(--dsu-saturate, 1.25));box-shadow:inset 0 0 40px color-mix(in srgb,var(--dsw-static-neutral-bluish-950) calc(var(--dsu-vignette, 0) * 10%),transparent)}html[data-dsu-lg=\"1\"] #custom_root{backdrop-filter:none;-webkit-backdrop-filter:none}html[data-dsu-lg=\"1\"] body{background-attachment:scroll}:root{--dsu-control-h: 32px;--dsu-control-radius: 6px;--dsu-pill-radius: 999px;--dsu-label-col: 140px;--dsu-font-xs: 11px;--dsu-font-sm: 12px;--dsu-font-md: 13px;--dsu-font-lg: 16px;--dsu-space-1: 4px;--dsu-space-2: 8px;--dsu-space-3: 12px;--dsu-space-4: 16px}body{--dsu-pv-canvas: light-dark(var(--dsw-static-neutral-bluish-00), #121212);--dsu-pv-base: light-dark(var(--dsw-static-neutral-bluish-00), var(--dsw-static-neutral-bluish-950));--dsu-pv-side: light-dark(var(--dsw-static-neutral-bluish-50), var(--dsw-static-neutral-bluish-950));--dsu-pv-input: light-dark(var(--dsw-static-neutral-bluish-00), var(--dsw-static-neutral-bluish-850));--dsu-pv-ink: var(--dsw-static-neutral-bluish-1000, var(--dsw-static-neutral-bluish-950));--dsu-pv-noise: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cfilter id='n' x='0' y='0' width='1' height='1' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type='linear' slope='.05' intercept='.475'/%3E%3CfeFuncG type='linear' slope='.05' intercept='.475'/%3E%3CfeFuncB type='linear' slope='.05' intercept='.475'/%3E%3CfeFuncA type='linear' slope='0' intercept='1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='96' height='96' filter='url(%23n)'/%3E%3C/svg%3E\");--dsu-pv-grain: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n' x='0' y='0' width='1' height='1' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.06' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type='linear' slope='.2' intercept='.4'/%3E%3CfeFuncG type='linear' slope='.2' intercept='.4'/%3E%3CfeFuncB type='linear' slope='.2' intercept='.4'/%3E%3CfeFuncA type='linear' slope='0' intercept='1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")}html[data-dsu-active=\"1\"] [data-chat-anchor-key],html[data-dsu-active=\"1\"] input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),html[data-dsu-active=\"1\"] textarea,html[data-dsu-active=\"1\"] [role=dialog],html[data-dsu-active=\"1\"] [role=menu]{border-radius:var(--dsu-radius)}html[data-dsu-active=\"1\"] [role=dialog],html[data-dsu-active=\"1\"] [role=menu]{box-shadow:var(--dsu-shadow)}:is(button,[role=button],a[href],input,select,textarea,[role=tab],[role=menuitem]):focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary));outline-offset:2px}html[data-dsu-active=\"1\"] input:focus-visible,html[data-dsu-active=\"1\"] textarea:focus-visible,html[data-dsu-active=\"1\"] button:not([class*=_navCell]):focus-visible,html[data-dsu-active=\"1\"] [role=button]:focus-visible{box-shadow:0 0 12px 2px color-mix(in srgb,var(--dsu-accent, #4176e6) calc(var(--dsu-focus-glow, 0) * 45%),transparent)}[class*=_navCell]:focus-visible{outline:2px solid var(--dsu-accent, var(--dsw-alias-brand-primary))!important;outline-offset:-2px!important}";
const tagId$1 = "@linrx-223/dsh-LiquidGlass-ui/custom.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
	const tag = document.createElement("style");
	tag.dataset.plugin = "@linrx-223/dsh-LiquidGlass-ui";
	tag.dataset.pluginCss = tagId$1;
	tag.textContent = css$1;
	document.head.appendChild(tag);
}

//#endregion
//#region \0dsh-css:C:\Users\97532\.dsh\plugins\dsh-client-ui-custom\src\client\global-ui.module.css.mjs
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
	ctx.effect(() => bindSwitchStyle(scope), "ui-custom: switch appearance sync");
	const presetId = typeof config?.preset === "string" ? config.preset : "";
	const presetConfig = resolvePreset(presetId);
	const normalized = normalizeConfig(config, presetConfig);
	const overlay = { pinnedBlur: hasExplicitBlur(config, presetConfig) };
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
				return {
					transcript: motionOn && (value.motionEnabled ?? true),
					sidebar: motionOn && (value.sidebarMotionEnabled ?? true),
					selection: motionOn && (value.selectionMotionEnabled ?? true),
					newChat: motionOn && (value.newChatMotionEnabled ?? true),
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
		const on = snapshot.status === "ready" && snapshot.value !== void 0 ? resolveFeatures(snapshot.value).has("motion") && (snapshot.value.settingsMotionEnabled ?? true) : true;
		document.documentElement.dataset.dsuSettingsMotion = on ? "on" : "off";
	};
	syncSettingsMotion();
	ctx.effect(() => scope.subscribe(syncSettingsMotion), "ui-custom: settings-motion gate sync");
	let lastSessionId;
	const syncSession = () => {
		const current$1 = ctx.sessions.list.getSnapshot().current;
		if (current$1 === lastSessionId) return;
		lastSessionId = current$1;
		if (current$1 !== void 0) motionEngine.notifySessionSwitch();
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
			zh: zh$7,
			en: en$7
		}), "ui-custom: section dictionaries");
		if (enabled("usage")) ctx.effect(() => ctx.locale.register(USAGE_NS, {
			zh: zh$6,
			en: en$6
		}), "ui-custom: usage dictionaries");
		if (enabled("appearance")) ctx.effect(() => ctx.locale.register(APPEARANCE_NS, {
			zh: zh$5,
			en: en$5
		}), "ui-custom: appearance dictionaries");
		if (enabled("marketplace")) ctx.effect(() => ctx.locale.register(MARKETPLACE_NS, {
			zh: zh$4,
			en: en$4
		}), "ui-custom: marketplace dictionaries");
		if (enabled("history")) {
			ctx.effect(() => ctx.locale.register(HISTORY_NS, {
				zh: zh$3,
				en: en$3
			}), "ui-custom: history dictionaries");
			ctx.effect(() => ctx.locale.register(PIN_NS, {
				zh: zh$2,
				en: en$2
			}), "ui-custom: pin dictionaries");
		}
		if (enabled("markdown")) ctx.effect(() => ctx.locale.register(MARKDOWN_NS, {
			zh: zh$1,
			en: en$1
		}), "ui-custom: markdown dictionaries");
		if (enabled("appearance")) {
			const appearanceT = ctx.locale.bind(APPEARANCE_NS);
			const applyTheme = () => {
				const snapshot$1 = scope.getSnapshot();
				const user = snapshot$1.user;
				const explicitDark = typeof user === "object" && user !== null && "darkSurfaceOpacity" in user;
				let effective;
				if (snapshot$1.value === void 0) effective = void 0;
				else if (explicitDark) effective = snapshot$1.value;
				else {
					const { darkSurfaceOpacity: _inherited,...rest } = snapshot$1.value;
					effective = {
						...rest,
						darkSurfaceOpacity: void 0
					};
				}
				applyConfig(configFromThemeSection(normalized, effective, overlay));
			};
			applyTheme();
			ctx.effect(() => scope.subscribe(applyTheme), "ui-custom: theme settings sync");
			const appearance = new AppearanceSettingsController(scope, normalized, (config$1) => applyConfig(config$1), overlay);
			const { dispose: disposeAppearance, actions: appearanceActions } = appearance.mount();
			ctx.effect(() => () => disposeAppearance(), "ui-custom: appearance settings scope");
			ctx.effect(() => installComposerClear(), "ui-custom: composer clear droplet");
			ctx.effect(() => installSendAction(), "ui-custom: send action states");
			ctx.effect(() => installGlassCheckbox(), "ui-custom: glass checkbox skin");
			ctx.effect(() => installGlassSelect(), "ui-custom: glass select skin");
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "appearance",
				order: 10,
				label: () => appearanceT("nav"),
				locale: APPEARANCE_NS,
				children: { "settings.appearance.item": {
					kind: "list",
					scope: "root"
				} },
				inject: () => ({
					hooks: { appearance: appearance.store },
					...appearanceActions,
					setLiquid: (field, value) => scope.set(field, value),
					previewLiquid: (field, value) => {
						previewLiquidGlass(field, value);
					},
					resetLiquid: () => scope.unsetMany(LG_FIELDS),
					applyLiquidPreset: (presetId$1) => {
						const preset = LG_PRESETS.find((entry) => entry.id === presetId$1);
						if (preset === void 0) return;
						flashLiquidPresetTransition();
						return scope.setMany(Object.entries(preset.values));
					}
				})
			}, AppearanceSection));
			const reopenSettings = () => {
				const account = [...document.querySelectorAll("button")].find((el) => {
					const label = el.getAttribute("aria-label") ?? "";
					return label.includes("账号") || label.toLowerCase().includes("account");
				});
				account?.click();
				window.setTimeout(() => {
					const items = [...document.querySelectorAll("[role=menu] [role=menuitem]")];
					const settingsItem = items.find((el) => /^(设置|Settings|設定)/.test((el.textContent ?? "").trim())) ?? items[0];
					settingsItem?.click();
					window.setTimeout(() => {
						const label = appearanceT("nav");
						for (const row of document.querySelectorAll("button")) if ((row.textContent ?? "").trim() === label) {
							row.click();
							return;
						}
					}, 120);
				}, 120);
			};
			ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name: "shell.overlay",
				id: "ui-custom-preview",
				order: 90,
				locale: APPEARANCE_NS,
				inject: () => ({
					hooks: { previewVisible: previewBar },
					onExit: () => {
						previewBar.hide();
						reopenSettings();
					}
				})
			}, PreviewBar));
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
						const current$1 = record[sessionId] ?? [];
						const next = current$1.includes(turn) ? current$1.filter((n) => n !== turn) : [...current$1, turn].sort((a, b) => a - b);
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
		if (enabled("motion")) {
			ctx.effect(() => installThinkingOrb({ getEnabled: () => scope.getSnapshot().value?.thinkingOrbEnabled ?? true }), "ui-custom: thinking orb");
			ctx.effect(() => ctx.locale.register(MOTION_NS, {
				zh,
				en
			}), "ui-custom: motion dictionaries");
			const motionT = ctx.locale.bind(MOTION_NS);
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "motion",
				order: 30,
				label: () => motionT("nav"),
				locale: MOTION_NS,
				inject: () => ({
					hooks: { motion: scope },
					setMotionEnabled: (value) => {
						scope.set("motionEnabled", value);
					},
					setMotionStyle: (style) => {
						scope.set("motionStyle", style);
					},
					setSidebarMotionEnabled: (value) => {
						scope.set("sidebarMotionEnabled", value);
					},
					setSidebarMotionStyle: (style) => {
						scope.set("sidebarMotionStyle", style);
					},
					setSelectionMotionEnabled: (value) => {
						scope.set("selectionMotionEnabled", value);
					},
					setNewChatMotionEnabled: (value) => {
						scope.set("newChatMotionEnabled", value);
					},
					setNewChatMotionStyle: (style) => {
						scope.set("newChatMotionStyle", style);
					},
					setSettingsMotionEnabled: (value) => {
						scope.set("settingsMotionEnabled", value);
					},
					setThinkingOrbEnabled: (value) => {
						scope.set("thinkingOrbEnabled", value);
					},
					setSwitchStyle: (style) => {
						if (isSwitchStyle(style)) scope.set("switchStyle", style);
					},
					applyMotionPreset: (presetId$1) => {
						if (!isMotionPresetId(presetId$1)) return;
						const config$1 = MOTION_PRESETS.find((preset) => preset.id === presetId$1)?.config;
						if (config$1 === void 0) return;
						scope.setMany([
							["motionEnabled", config$1.motionEnabled],
							["motionStyle", config$1.motionStyle],
							["sidebarMotionEnabled", config$1.sidebarMotionEnabled],
							["sidebarMotionStyle", config$1.sidebarMotionStyle],
							["selectionMotionEnabled", config$1.selectionMotionEnabled],
							["newChatMotionEnabled", config$1.newChatMotionEnabled],
							["newChatMotionStyle", config$1.newChatMotionStyle],
							["settingsMotionEnabled", config$1.settingsMotionEnabled]
						]);
					}
				})
			}, MotionSection));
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
