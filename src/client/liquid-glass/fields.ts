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
export const LG_FLAG = 'data-dsu-lg'

/** Every surface that can take the material. `lens` marks the surfaces that
 * also get real edge refraction (they are static, so the per-element filter
 * cost is bounded); the others only get the layered CSS material. `layer`
 * paints the material on a z-index:-1 ::before layer instead of the element
 * itself — a `backdrop-filter` on the element becomes the containing block for
 * its `position: fixed` descendants (the sidebar's collapse toggle rides on
 * that and must stay viewport-fixed). */
export const LG_SURFACES = [
  { key: 'dialog', field: 'liquidGlassSurfaceDialog', sel: ['[role=dialog]:not([data-menu-material])'], pseudo: true, lens: true, defaultOn: true },
  // DSH 0.3 menus are MenuSurface popovers: the surface carries
  // `data-menu-material` and paints the Host's own translucent fill in an
  // inner `_material` layer, whether its role is menu/dialog/group or absent.
  // The bare `[role=menu]` fallback stays for older Hosts and raw menus, but
  // skips the inner `searchRows` role=menu of a MenuSurface (a menu with a
  // search field puts the role on that inner scroll box).
  { key: 'menu', field: 'liquidGlassSurfaceMenu', sel: ['[data-menu-material]', '[role=menu]:not([data-menu-material] *)'], pseudo: true, lens: false, defaultOn: true },
  { key: 'composer', field: 'liquidGlassSurfaceComposer', sel: ["[class*='_composerSeat'] [class*='_card']"], pseudo: true, lens: true, defaultOn: true },
  { key: 'sidebar', field: 'liquidGlassSurfaceSidebar', sel: ["[class*='_sidebarCol']"], pseudo: false, lens: true, defaultOn: false, layer: true },
  { key: 'header', field: 'liquidGlassSurfaceHeader', sel: ["[class*='_centerCol'] header"], pseudo: false, lens: true, defaultOn: false },
  { key: 'code', field: 'liquidGlassSurfaceCode', sel: ["[class*='_fenceSeat'] [class*='_block']"], pseudo: false, lens: false, defaultOn: false },
] as const

/** One selectable surface descriptor (see {@link LG_SURFACES}). */
export type LiquidGlassSurface = typeof LG_SURFACES[number]
/** One surface key ('dialog' | 'menu' | …). */
export type LiquidGlassSurfaceKey = LiquidGlassSurface['key']
/** One surface settings field. */
export type LiquidGlassSurfaceField = LiquidGlassSurface['field']

/** Numeric knobs: field → [min, max, fallback].
 * Fallbacks follow the reference library's `lens(12dp, 24dp)`, its
 * `blur(2dp) + saturate(1.5)` vibrancy and its absence of a brightness pass;
 * the band:displacement ratio of 1:2 is what compresses the edge. */
export const LG_NUMBERS = {
  liquidGlassBase: [0, 100, 0],
  liquidGlassFill: [0, 60, 10],
  liquidGlassBlur: [0, 60, 2],
  liquidGlassSaturate: [100, 300, 150],
  liquidGlassBrightness: [80, 140, 100],
  liquidGlassRefractionHeight: [0, 48, 12],
  liquidGlassRefractionAmount: [0, 40, 24],
  liquidGlassDispersion: [0, 10, 0],
  liquidGlassRim: [0, 100, 60],
  liquidGlassSheen: [0, 100, 0],
  liquidGlassSheenSpeed: [4, 30, 22],
  liquidGlassRadius: [8, 40, 24],
  liquidGlassShadow: [0, 100, 60],
} as const satisfies Record<string, readonly [number, number, number]>

/** One numeric material field (see {@link LG_NUMBERS}). */
export type LiquidGlassNumberField = keyof typeof LG_NUMBERS

/** The full material configuration (normalized). */
export type LiquidGlassConfig = {
  liquidGlassEnabled: boolean
  liquidGlassDepth: boolean
} & { [K in LiquidGlassNumberField]: number } & { [K in LiquidGlassSurfaceField]: boolean }

/** Every settings field the material owns (drives reset + host preservation). */
export const LG_FIELDS = [
  'liquidGlassEnabled',
  'liquidGlassDepth',
  ...Object.keys(LG_NUMBERS),
  ...LG_SURFACES.map(surface => surface.field),
] as readonly (keyof LiquidGlassConfig)[]

/** Shipped material defaults (the master switch is off until the user opts in). */
export const LIQUID_GLASS_DEFAULTS = {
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
  liquidGlassSurfaceCode: false,
} as const satisfies LiquidGlassConfig

/** Material presets: one click applies a coherent bundle. Every bundle keeps
 * the reference band:displacement ratio of 1:2 — a band wider than the
 * displacement is what turns the fold back into a smear. */
export const LG_PRESETS: readonly { id: string; values: Partial<LiquidGlassConfig> }[] = [
  {
    id: 'clear',
    values: { liquidGlassBase: 0, liquidGlassFill: 6, liquidGlassBlur: 2, liquidGlassSaturate: 160, liquidGlassBrightness: 100, liquidGlassRefractionHeight: 12, liquidGlassRefractionAmount: 24, liquidGlassDispersion: 0, liquidGlassRim: 75, liquidGlassSheen: 45, liquidGlassSheenSpeed: 9, liquidGlassRadius: 26, liquidGlassShadow: 45 },
  },
  {
    id: 'frosted',
    values: { liquidGlassBase: 20, liquidGlassFill: 10, liquidGlassBlur: 3, liquidGlassSaturate: 150, liquidGlassBrightness: 100, liquidGlassRefractionHeight: 12, liquidGlassRefractionAmount: 20, liquidGlassDispersion: 0, liquidGlassRim: 60, liquidGlassSheen: 25, liquidGlassSheenSpeed: 22, liquidGlassRadius: 24, liquidGlassShadow: 60 },
  },
  {
    id: 'thick',
    values: { liquidGlassBase: 35, liquidGlassFill: 16, liquidGlassBlur: 6, liquidGlassSaturate: 170, liquidGlassBrightness: 100, liquidGlassRefractionHeight: 14, liquidGlassRefractionAmount: 28, liquidGlassDispersion: 6, liquidGlassRim: 85, liquidGlassSheen: 35, liquidGlassSheenSpeed: 16, liquidGlassRadius: 30, liquidGlassShadow: 80 },
  },
]

/** Clamp a number into [lo, hi], falling back when absent/non-finite. */
const clamp = (value: unknown, lo: number, hi: number, fallback: number): number => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback
  return Math.min(hi, Math.max(lo, n))
}

/**
 * Coerce/clamp every material field. Pure.
 * @param raw - any settings-shaped object (missing fields take the defaults).
 * @returns a normalized material config.
 */
export function normalizeLiquidGlass(raw: unknown): LiquidGlassConfig {
  const source = typeof raw === 'object' && raw !== null ? raw as Record<string, unknown> : {}
  const out = { ...LIQUID_GLASS_DEFAULTS } as Record<string, unknown>
  out.liquidGlassEnabled = source.liquidGlassEnabled === true
  out.liquidGlassDepth = source.liquidGlassDepth !== false
  for (const [field, range] of Object.entries(LG_NUMBERS)) {
    out[field] = clamp(source[field], range[0], range[1], range[2])
  }
  for (const surface of LG_SURFACES) {
    out[surface.field] = typeof source[surface.field] === 'boolean' ? source[surface.field] : surface.defaultOn
  }
  return out as unknown as LiquidGlassConfig
}
