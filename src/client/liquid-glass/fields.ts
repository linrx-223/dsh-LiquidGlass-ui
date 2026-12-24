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
] as const

/** One selectable surface descriptor (see {@link LG_SURFACES}). */
export type LiquidGlassSurface = typeof LG_SURFACES[number]
/** One surface key ('dialog' | 'menu' | …). */
export type LiquidGlassSurfaceKey = LiquidGlassSurface['key']
/** One surface settings field. */
export type LiquidGlassSurfaceField = LiquidGlassSurface['field']

/** Numeric knobs: field → [min, max, fallback].
 * Fallbacks follow the reference library's `lens(12dp, 24dp)` and its
 * `blur(2dp) + saturate(1.5)` vibrancy. */
export const LG_NUMBERS = {
  liquidGlassBase: [0, 100, 0],
  liquidGlassBlur: [0, 30, 2],
  liquidGlassRefractionAmount: [0, 40, 24],
  liquidGlassRadius: [8, 32, 24],
  liquidGlassShadow: [0, 100, 60],
} as const satisfies Record<string, readonly [number, number, number]>

/** One numeric material field (see {@link LG_NUMBERS}). */
export type LiquidGlassNumberField = keyof typeof LG_NUMBERS

/** The full material configuration (normalized). */
export type LiquidGlassConfig = {
  liquidGlassEnabled: boolean
} & { [K in LiquidGlassNumberField]: number } & { [K in LiquidGlassSurfaceField]: boolean }

/** Every settings field the material owns (drives reset + host preservation). */
export const LG_FIELDS = [
  'liquidGlassEnabled',
  ...Object.keys(LG_NUMBERS),
  ...LG_SURFACES.map(surface => surface.field),
] as readonly (keyof LiquidGlassConfig)[]

/** Shipped material defaults (the master switch is off until the user opts in). */
export const LIQUID_GLASS_DEFAULTS = {
  liquidGlassEnabled: false,
  liquidGlassBase: 0,
  liquidGlassBlur: 2,
  liquidGlassRefractionAmount: 24,
  liquidGlassRadius: 24,
  liquidGlassShadow: 60,
  liquidGlassSurfaceDialog: true,
  liquidGlassSurfaceMenu: true,
  liquidGlassSurfaceComposer: true,
  liquidGlassSurfaceSidebar: false,
  liquidGlassSurfaceHeader: false,
} as const satisfies LiquidGlassConfig

const clampPercent = (value: number): number => Math.min(100, Math.max(0, value))

/**
 * Glass body fill derived from 通透度 (0–100). Higher transparency thins the
 * glass body: 0 → 10% (the old default), 100 → 5%.
 */
export const liquidGlassFillOf = (base: number): number =>
  0.05 + 0.05 * (1 - clampPercent(base) / 100)

/**
 * Underlying surface alpha derived from 通透度 (0–100). Higher transparency
 * lets more of the backdrop through: 0 → 100%, 100 → 10%.
 */
export const liquidGlassSurfaceAlphaOf = (base: number): number =>
  1 - 0.9 * clampPercent(base) / 100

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
  for (const [field, range] of Object.entries(LG_NUMBERS)) {
    out[field] = clamp(source[field], range[0], range[1], range[2])
  }
  for (const surface of LG_SURFACES) {
    out[surface.field] = typeof source[surface.field] === 'boolean' ? source[surface.field] : surface.defaultOn
  }
  return out as unknown as LiquidGlassConfig
}
