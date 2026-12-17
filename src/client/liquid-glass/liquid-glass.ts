/**
 * Liquid-glass material for the DSH desktop shell.
 *
 * Visual language ported from Kyant0/AndroidLiquidGlass (Compose Multiplatform
 * `backdrop` library): a rounded glass body that (1) blurs and saturates what
 * is behind it, (2) displaces the backdrop along its edge band — the library's
 * `lens(refractionHeight, refractionAmount)`, (3) optionally splits the
 * channels — `chromaticAberration`, (4) carries a 1px additive specular rim
 * (the library's `Highlight`, with the sheen glinting along that rim only),
 * and (5) darkens toward the bottom for thickness — `depthEffect`.
 *
 * The shell keeps its stock dark-mode background: the material never paints a
 * wallpaper of its own. Glass is visible through its specular rim, refraction
 * over the content it covers (dialogs over the transcript), and the sheen.
 * The library renders the refraction with an AGSL RuntimeShader over an SDF of
 * the shape. In a browser the same recipe is reproduced with an SVG filter in
 * `backdrop-filter`: a per-element displacement map is rasterised on a canvas
 * from the rounded-rect SDF (R = x offset, G = y offset), then
 * `feDisplacementMap` pushes the backdrop along the edge band. Dispersion is
 * three displacement passes at slightly different scales, recombined per
 * channel. Everything is driven by CSS custom properties so the settings panel
 * can retune the material live without re-injecting any stylesheet.
 */
import type { CustomThemeConfig } from '../config.ts'
import {
  LG_FIELDS, LG_FLAG, LG_SURFACES, normalizeLiquidGlass,
  type LiquidGlassConfig, type LiquidGlassSurface,
} from './fields.ts'
import {
  FLAT_ATTR, SKIN_ATTR, SKIN_HOST_ATTR, SKIN_POS_ATTR,
  startOverlaySkin, stopOverlaySkin, sweepOverlaySkin,
} from './overlay-skin.ts'
import { stopWebglGlass, syncWebglGlass } from './webgl-layer.ts'

/** Style element id (fallback host for the material rules). */
const LG_STYLE_ID = 'dsu-liquid-glass-style'
/** SVG host for the per-element refraction filters. */
const LG_SVG_ID = 'dsu-liquid-glass-svg'
const SVG_NS = 'http://www.w3.org/2000/svg'
/** Set while a scroll gesture is in flight (see startLgScroll). */
const LG_SCROLL_FLAG = 'data-dsu-lg-scrolling'
/** Longest side of a rasterised displacement map, in device-independent px.
 * The map is stretched back to the surface by feImage, so its resolution only
 * has to describe the edge band, not the surface (a 800×702 dialog used to
 * rasterise 562k pixels on every refraction change). */
const LENS_MAP_MAX = 512
/** How long after the last scroll event the material goes back to full cost. */
const LG_SCROLL_TAIL = 220

/** Last applied (already normalized) material config; also drives live preview. */
let lgState: LiquidGlassConfig | null = null

/** Glass level from the last full theme config (light = WebGL reference glass). */
let lgGlassLevel: string = 'frosted'

/** Debounce for the preset-only material transition (see flashLiquidPresetTransition). */
let lgAnimTimer: number | null = null

/** The stylesheet: the shared material + rim/sheen layers (all gated). */
function liquidGlassCss(): string {
  const gate = (surface: LiquidGlassSurface, extra = ''): string =>
    surface.sel.map(sel => `html[${LG_FLAG}='1']${extra}[data-dsu-lg-${surface.key}='1'] ${sel}`).join(',')
  /* `layer` surfaces paint the material on a ::before layer instead of the
   * element: a backdrop-filter on the element would become the containing
   * block for its `position: fixed` descendants (the sidebar's collapse
   * toggle then slides 40px into the brand mark). */
  const isLayered = (surface: LiquidGlassSurface): boolean => 'layer' in surface && surface.layer === true
  const directSurfaces = LG_SURFACES.filter(surface => !isLayered(surface))
  const layeredSurfaces = LG_SURFACES.filter(isLayered)
  /* Adopted third-party overlay panels (overlay-skin.ts). They follow the
   * dialog surface switch and share the dialog's material, rim and radius. */
  const skinSel = `html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_ATTR}='1']`
  const body = [...directSurfaces.map(surface => gate(surface)), skinSel].join(',')
  const pseudoSurfaces = LG_SURFACES.filter(surface => surface.pseudo)
  const pseudoParts = pseudoSurfaces.flatMap(surface => gate(surface).split(','))
  /* Every selector must carry its own ::before/::after. Writing
   * `${A},${B},${C}::before` would style the elements A and B themselves,
   * which is exactly the bug that used to blank the settings dialog. */
  const pseudoAfter = [...pseudoParts.map(sel => `${sel}::after`), `${skinSel}::after`].join(',')
  /* The running state adds the sheen attribute to the same gate; only a
   * non-zero sheen strength ever gets it (see writeLiquidVars). */
  /* The running state adds the sheen attribute to the same gate; only a
   * non-zero sheen strength ever gets it (see writeLiquidVars). The dialog is
   * left out: its sheen is a `background-position` animation, i.e. a paint of
   * the whole surface on every frame, and it is the largest surface in the
   * shell (and the only one whose content scrolls). Measured on the settings
   * dialog, animating that 1px rim glint cost ≈39ms of GPU time per composited
   * frame — more than the glint is worth. The small surfaces keep it. */
  const pseudoAfterRun = pseudoSurfaces
    .filter(surface => surface.key !== 'dialog')
    .flatMap(surface => gate(surface, `[data-dsu-lg-sheen='1']`).split(','))
    .map(sel => `${sel}::after`)
    .join(',')
  /* The lens (SVG displacement) runs AFTER the blur/saturate/brightness:
   * blurring the displaced backdrop erased the 14px edge displacement, which
   * is why the material used to read as fog instead of glass.
   * `--dsu-lg-lens-gate` is the one knob a stylesheet (not the element) can
   * turn the lens off with: the per-element `--dsu-lg-lens` is set inline, so
   * only a wrapper variable can lose to a rule (see the scroll rules below). */
  const backdrop = 'blur(calc(var(--dsu-lg-blur) * var(--dsu-lg-blur-mul, 1))) saturate(var(--dsu-lg-sat)) brightness(calc(var(--dsu-lg-bright) * var(--dsu-lg-bright-mul, 1))) var(--dsu-lg-lens-gate, var(--dsu-lg-lens, ))'
  /* Each surface keeps its stock corner proportion; the radius knob scales
   * all three together instead of forcing one radius on every shape. */
  const radiusRules = [...LG_SURFACES.filter(surface => surface.pseudo).map((surface) => {
    // 24px × 0.67 ≈ the stock 16px menu rounding; the slider scales it from there.
    const factor = surface.key === 'menu' ? '.67' : surface.key === 'composer' ? '1.17' : '1'
    // --dsu-lg-r also sizes the rim's corner boxes. It is a rule of its own,
    // on its own line, so the border-radius rule below stays exactly as it was.
    return `${gate(surface)}{--dsu-lg-r:calc(var(--dsu-lg-radius, 24px) * ${factor})}\n${gate(surface)}{border-radius:calc(var(--dsu-lg-radius, 24px) * ${factor})!important}`
  }),
  // Adopted overlays are dialog-shaped: same 1× radius, own anchor default.
  `${skinSel}{--dsu-lg-r:calc(var(--dsu-lg-radius, 24px) * 1)}\n${skinSel}{border-radius:calc(var(--dsu-lg-radius, 24px) * 1)!important}`,
  ].join('\n')
  /* The rim/sheen pseudo layers are absolutely positioned, so a surface needs
   * a positioned box — but only where the Host gives it none. Menus and
   * anchored popovers (the sub-agent list, the fullscreen market dialog) are
   * `position: fixed` + `position-anchor`; a cascade layer makes this a pure
   * default that loses to every unlayered host `position` rule whatever its
   * specificity. Unlayered it outranked `.rezYhW_menu`, dropped that popover
   * into normal flow at the end of <body>, and grew the document by the
   * popover's height, which scrolled the whole shell. */
  const anchorRule = pseudoParts.length === 0 ? '' : `@layer{${pseudoParts.join(',')}{position:relative}}`
  /* Adopted overlays only need the anchor when their computed position is
   * static (overlay-skin.ts checks first), so native top-layer dialogs keep
   * the UA's fixed positioning. */
  const skinAnchorRule = `@layer{${skinSel}[${SKIN_POS_ATTR}='1']{position:relative}}`
  /* Specular rim: one 1px additive hairline for every surface. The library
   * draws Highlight(width = 0.5dp, BlendMode.Plus) at White α0.5 with a
   * strength of |dot(normal, angle)| (angle = 45°, falloff = 1), stroked on
   * the outline and clipped inside it. On the ring the outward normal's
   * compass angle θ gives |cos(θ - 135°)|: every straight edge sits at
   * sin 45° (0.707), the top-left and bottom-right corners rise to 1, and
   * the other two fall to 0 in the middle of their arc. A flat ring — what
   * this was — is the one profile the library never draws.
   * Each corner box carries one conic gradient about its arc centre, which
   * is that curve exactly where the ring passes; the straight edges are the
   * flat base colour. The corner layers are opaque over black because the
   * layer blends additively: black adds no light, so a dark corner really
   * goes out instead of letting the base show through. */
  const RIM_ARC = 'var(--dsu-lg-r, 24px)'
  const rimArc = (notch: boolean): string => {
    const steps = 13
    return Array.from({ length: steps }, (_, i) => {
      const degree = (notch ? 45 : 135) + (i * 90) / (steps - 1)
      const strength = Math.abs(Math.cos((degree * Math.PI) / 180))
      return `color-mix(in srgb, black, var(--dsu-lg-rim-color) ${(strength * 100).toFixed(1)}%) ${((i * 90) / (steps - 1)).toFixed(1)}deg`
    }).join(',')
  }
  const rimRule = (): string => {
    const parts = [...pseudoSurfaces.flatMap(surface => gate(surface).split(',')), skinSel].map(sel => `${sel}::before`)
    if (parts.length === 0) return ''
    /* Rim 60 (the slider's default) is the library's α0.5, hence 5/6:
     * 60 → 35% along the edges and 50% on the lit corners. */
    return `${parts.join(',')}{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;z-index:3;`
      + `background:conic-gradient(from 270deg at 100% 100%,${rimArc(false)}) 0 0/${RIM_ARC} ${RIM_ARC} no-repeat,`
      + `conic-gradient(from 0deg at 0 100%,${rimArc(true)}) 100% 0/${RIM_ARC} ${RIM_ARC} no-repeat,`
      + `conic-gradient(from 90deg at 0 0,${rimArc(false)}) 100% 100%/${RIM_ARC} ${RIM_ARC} no-repeat,`
      + `conic-gradient(from 180deg at 100% 0,${rimArc(true)}) 0 100%/${RIM_ARC} ${RIM_ARC} no-repeat,`
      + `color-mix(in srgb, var(--dsu-lg-rim-color) 70.7%, transparent);`
      + `background-origin:border-box;opacity:calc(var(--dsu-lg-rim-a) * var(--dsu-lg-rim-boost, 1) * .8333);`
      + `-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;mix-blend-mode:plus-lighter}`
  }
  /* Mask that keeps a layer inside the 1px border ring — the rim and the
   * sheen both live there, never over the glass face. */
  const ringMask = '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude'
  /* One shadow for every shape, as in the library
   * (Shadow(radius = 24dp, offsetY = radius/6, black α0.1)): no per-surface
   * multiplier, so the string can be declared once and inherited. */
  const shadow = '0 var(--dsu-lg-shadow-y, 0px) var(--dsu-lg-shadow-b, 0px) color-mix(in srgb, var(--dsu-lg-depth) calc(var(--dsu-lg-shadow-a, 0) * 100%), transparent)'
  /* The glass body itself — one string, used by the element rule and by the
   * ::before layer of the `layer` surfaces (see isLayered). The body tint has
   * an optional floor: text surfaces (menus) must keep a readable fill even
   * when the 玻璃厚度 knob is dragged to 0, otherwise the page behind turns
   * into grey smudges under the labels. */
  const material = `background-color:color-mix(in srgb, var(--dsu-lg-surface) max(var(--dsu-lg-fill-floor, 0%), calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 100%)), transparent)!important;background-image:linear-gradient(180deg, color-mix(in srgb, white calc(var(--dsu-lg-face, 0) * 100%), transparent), transparent 60%),linear-gradient(180deg, color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 125%), transparent), color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 50%), transparent) 55%, color-mix(in srgb, var(--dsu-lg-surface) calc(var(--dsu-lg-fill) * var(--dsu-lg-fill-mul, 1) * 100%), transparent))!important;backdrop-filter:${backdrop};-webkit-backdrop-filter:${backdrop};box-shadow:var(--dsu-lg-shadow),inset 0 calc(var(--dsu-lg-rh) * -.5) var(--dsu-lg-rh) color-mix(in srgb, var(--dsu-lg-depth) calc(var(--dsu-lg-depth-a) * 100%), transparent)`
  /* `layer` surfaces: the element keeps no material of its own (no backdrop
   * containing block, so fixed descendants stay viewport-fixed); the material
   * paints on a z-index:-1 ::before, which is isolated so it sits above the
   * element's background and below its content. The element needs a positioned
   * box for that layer, and only for it — it is the one unlayered
   * `position:relative` in this sheet (all four edges are `inset:0`, so a
   * host-set `position` other than static still anchors correctly, but the
   * anchor must win over a host `static`). */
  const layeredRules = layeredSurfaces.map((surface) => {
    const sels = gate(surface).split(',')
    return `${sels.join(',')}{position:relative;isolation:isolate;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}\n`
      + `${sels.map(sel => `${sel}::before`).join(',')}{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;${material}}`
  }).join('\n')
  /* A mask's own dimming must survive: the glass only takes its shape and
   * blur away, and a neutral scrim keeps the page behind from competing. */
  const skinCancel = `html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_HOST_ATTR}='1']{background-color:var(--dsu-lg-host-scrim, rgb(0 0 0 / .46))!important;background-image:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;border-radius:0!important;--dsu-lg-lens-gate:blur(0px)}`
    + `\nhtml[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_HOST_ATTR}='1']::before,\nhtml[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_HOST_ATTR}='1']::after{content:none!important;display:none!important}`
  const skinFlat = `html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${FLAT_ATTR}='1']{background-color:transparent!important;background-image:none!important}`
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
html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [role='dialog'],
html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_ATTR}='1']{--dsu-lg-blur-mul:2;--dsu-lg-bright-mul:1.05;--dsu-lg-face:.06}
/* The dialog face sits on a dimmed dark page: the stock dark surface tint is
   itself gray, so a low-fill pane reads as a flat gray slab under the rim.
   A wider frost (2× the user's blur), a slight backdrop lift and a faint
   white top-face wash give the pane a frosted-glass read without turning it
   opaque; menus keep their own denser tier above. */
html[${LG_FLAG}='1'][data-dsu-lg-menu='1'] [role='menu']{--dsu-lg-fill-mul:1.6;--dsu-lg-blur-mul:2.4;--dsu-lg-face:.065;--dsu-lg-bright-mul:1.04;--dsu-lg-fill-floor:58%;/* A menu is a text surface sitting right on page rows. It used to keep a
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
html[${LG_FLAG}='1'][data-dsu-lg-menu='1'] [role='menu'],
html[${LG_FLAG}='1'][data-dsu-lg-composer='1'] [class*='_composerSeat'] [class*='_card']{transition:transform .18s cubic-bezier(.2,.9,.2,1.2);transform:translate(calc(var(--dsu-lg-drag-x, 0px) * .05),calc(var(--dsu-lg-drag-y, 0px) * .05)) scale(calc(1 + var(--dsu-lg-press, 0) * .02))}
html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] body:not([data-ds-dark-theme]) [role='dialog']{text-shadow:0 1px 0 color-mix(in srgb, var(--dsu-lg-edge) 12%, transparent)}
html[${LG_FLAG}='1'][data-dsu-lg-dialog='1'] body:not([data-ds-dark-theme]) [${SKIN_ATTR}='1']{text-shadow:0 1px 0 color-mix(in srgb, var(--dsu-lg-edge) 12%, transparent)}
${radiusRules}
${anchorRule}
${skinAnchorRule}
${rimRule()}
${pseudoAfter}{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;z-index:3;background:radial-gradient(90% 60% at 18% 6%, color-mix(in srgb, var(--dsu-lg-rim-color) calc(var(--dsu-lg-sheen-a) * 85%), transparent), transparent 68%),radial-gradient(80% 55% at 82% 94%, color-mix(in srgb, var(--dsu-lg-rim-color) calc(var(--dsu-lg-sheen-a) * 45%), transparent), transparent 66%);${ringMask};mix-blend-mode:plus-lighter;animation:dsuLgSheen var(--dsu-lg-sheen-dur) ease-in-out infinite alternate;animation-play-state:paused}
${pseudoAfterRun}{animation-play-state:running}
/* Overlay skin adoption (overlay-skin.ts): a mask that hosts an adopted
   panel gives its static role=dialog material back to the page, and opaque
   plates inside an adopted panel turn transparent so the glass face shows. */
${skinCancel}
${skinFlat}
/* While a scroll gesture is in flight the dialog drops its refraction lens and
   freezes its sheen: scrolling turns the backdrop into new damage on every
   frame, and this is the one element whose filter chain (feImage + three
   displacement passes + blends) is measured per frame rather than once. A
   frame of the settings dialog costs ≈63ms of GPU time with the lens and the
   animated sheen, ≈11ms with both off; the edge band is not legible while the
   content moves anyway, and both come back ≈220ms after the wheel stops. */
html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-dialog='1'] [role='dialog'],
html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_ATTR}='1']{--dsu-lg-lens-gate:blur(0px)}
html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-dialog='1'] [role='dialog']::after,
html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-dialog='1'] [${SKIN_ATTR}='1']::after{animation-play-state:paused!important}
/* A menu keeps its backdrop-filter while the page scrolls underneath, and the
   compositor freezes that snapshot until the gesture ends — the pre-scroll
   content (an accent slider) stayed painted inside the card, which reads as the
   page piercing it. The body is ~solid already, so dropping the filter for the
   duration of the gesture costs nothing visible. */
html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-menu='1'] [role='menu']{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html[${LG_FLAG}='1'][${LG_SCROLL_FLAG}='1'][data-dsu-lg-menu='1'] [role='menu']::after{animation-play-state:paused!important}
@keyframes dsuLgSheen{from{background-position:0% 0%,100% 100%}to{background-position:18% 6%,82% 94%}}
@media (prefers-reduced-motion: reduce){${pseudoAfter}{animation:none}}`
}

const LG_CSS_START = '/* dsu-liquid-glass:start */'
const LG_CSS_END = '/* dsu-liquid-glass:end */'
const LG_HOST_STYLE = 'style[data-plugin-css$="/custom.module.css"]'

/** The material stylesheet, built once: it depends on nothing but the surface
 * table, yet every settings-slider tick used to rebuild the whole ~6KB string. */
let lgCssCache: string | null = null
const materialCss = (): string => (lgCssCache ??= liquidGlassCss())

/** Append the material rules to the style tag the host already manages.
 * A standalone <style> is periodically swept away by the host, so the rules
 * must live with the plugin's own CSS module. They are all gated by
 * `html[data-dsu-lg='1']`, so leaving them in place while the material is off
 * is harmless. */
function ensureLiquidGlassStyle(): void {
  if (typeof document === 'undefined') return
  const block = `${LG_CSS_START}\n${materialCss()}\n${LG_CSS_END}`
  let tag = document.querySelector<HTMLStyleElement>(LG_HOST_STYLE)
  if (tag === null) {
    tag = document.getElementById(LG_STYLE_ID) as HTMLStyleElement | null
    if (tag === null) {
      tag = document.createElement('style')
      tag.id = LG_STYLE_ID
      tag.dataset.plugin = 'dsh-LiquidGlass-ui'
      document.head.appendChild(tag)
    }
  }
  const current = tag.textContent ?? ''
  const start = current.indexOf(LG_CSS_START)
  if (start === -1 || current.indexOf(LG_CSS_END, start) === -1) {
    tag.textContent = `${current}\n${block}`
  } else {
    const end = current.indexOf(LG_CSS_END, start) + LG_CSS_END.length
    const next = current.slice(0, start) + block + current.slice(end)
    if (next !== current) tag.textContent = next
  }
}

function hasLiquidGlassStyle(): boolean {
  if (typeof document === 'undefined') return false
  const tag = document.querySelector(LG_HOST_STYLE) ?? document.getElementById(LG_STYLE_ID)
  return tag !== null && (tag.textContent ?? '').includes(LG_CSS_START)
}

/** Write every material knob as a CSS custom property. Unchanged values are
 * skipped: a write on <html> invalidates style for the whole document, and a
 * slider tick only ever moves one knob. */
function writeLiquidVars(root: HTMLElement, lg: LiquidGlassConfig): void {
  const set = (name: string, value: string): void => {
    if (root.style.getPropertyValue(name) === value) return
    root.style.setProperty(name, value)
  }
  set('--dsu-lg-fill', String(lg.liquidGlassFill / 100))
  set('--dsu-lg-blur', `${lg.liquidGlassBlur}px`)
  set('--dsu-lg-sat', String(lg.liquidGlassSaturate / 100))
  set('--dsu-lg-bright', String(lg.liquidGlassBrightness / 100))
  set('--dsu-lg-rh', `${lg.liquidGlassRefractionHeight}px`)
  set('--dsu-lg-rim-a', String(Math.min(1, lg.liquidGlassRim / 100)))
  set('--dsu-lg-sheen-a', String(Math.min(1, lg.liquidGlassSheen / 100)))
  set('--dsu-lg-sheen-dur', `${lg.liquidGlassSheenSpeed}s`)
  set('--dsu-lg-radius', `${lg.liquidGlassRadius}px`)
  set('--dsu-lg-depth-a', lg.liquidGlassDepth ? '.22' : '0')
  /* Shadow calibrated so the slider's default (60) is the library's
   * Shadow(radius = 24dp, offsetY = radius/6, black α0.1): 4 / 24 / 10.2%.
   * The presets keep their order around it (45 / 60 / 80). */
  set('--dsu-lg-shadow-y', `${Math.round(lg.liquidGlassShadow / 15)}px`)
  set('--dsu-lg-shadow-b', `${Math.round(lg.liquidGlassShadow * 0.4)}px`)
  set('--dsu-lg-shadow-a', lg.liquidGlassShadow > 0 ? (lg.liquidGlassShadow * 0.0017).toFixed(3) : '0')
}

/** Apply the material to the document. */
export function applyLiquidGlass(config: Partial<CustomThemeConfig> | undefined): void {
  if (typeof document === 'undefined') return
  /* A partial preview (a material slider) carries no theme fields: keep the
   * glass level the last full config established. */
  if (typeof config?.glass === 'string') lgGlassLevel = config.glass
  /* Some callers (e.g. the appearance preview) apply a partial config that
   * predates this material; keep the current material in that case instead
   * of silently switching it off. */
  const source = config !== null && typeof config === 'object' && config.liquidGlassEnabled === undefined && lgState !== null
    ? { ...lgState, ...config }
    : config
  const lg = normalizeLiquidGlass(source)
  lgState = lg
  const root = document.documentElement
  if (!lg.liquidGlassEnabled) {
    disableLiquidGlass()
    return
  }
  ensureLiquidGlassStyle()
  root.setAttribute(LG_FLAG, '1')
  /* The sheen animation repaints a backdrop-filtered surface every frame;
   * keep it paused unless the strength is actually non-zero. */
  const sheenOn = lg.liquidGlassSheen > 0
  if (sheenOn !== (root.getAttribute('data-dsu-lg-sheen') === '1')) {
    if (sheenOn) root.setAttribute('data-dsu-lg-sheen', '1')
    else root.removeAttribute('data-dsu-lg-sheen')
  }
  /* Attribute writes on <html> re-match every selector in the document, so
   * only touch the ones that actually changed. */
  for (const surface of LG_SURFACES) {
    const on = lg[surface.field]
    if (on !== (root.getAttribute(`data-dsu-lg-${surface.key}`) === '1')) {
      if (on) root.setAttribute(`data-dsu-lg-${surface.key}`, '1')
      else root.removeAttribute(`data-dsu-lg-${surface.key}`)
    }
  }
  writeLiquidVars(root, lg)
  /* Third-party overlay panels: discover/adopt on every apply, clean up when
   * the dialog surface switch is off. Observers keep new mounts covered. */
  if (lg.liquidGlassSurfaceDialog) {
    startOverlaySkin()
    sweepOverlaySkin(lg)
  } else {
    sweepOverlaySkin(null)
  }
  startLgPointer()
  startLgScroll()
  /* The material is only visible when the shell stops painting an opaque
   * backdrop, so the material owns the surface alphas while it is on — but
   * the appearance page's opacity knobs still have to bite, so each surface's
   * theme opacity scales the material's transparency. */
  const factor = Math.min(100, Math.max(0, 100 - lg.liquidGlassBase)) / 100
  const alphaOf = (percent: number | undefined): string =>
    `${Math.round(Math.min(100, Math.max(0, percent ?? 100)) * factor)}%`
  const setAlpha = (name: string, value: string): void => {
    if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value)
  }
  setAlpha('--dsu-surface-alpha', alphaOf(config?.surfaceOpacity))
  setAlpha('--dsu-dark-alpha', alphaOf(config?.darkSurfaceOpacity ?? config?.surfaceOpacity))
  setAlpha('--dsu-sidebar-alpha', alphaOf(config?.sidebarOpacity))
  setAlpha('--dsu-chat-alpha', alphaOf(config?.chatSurfaceOpacity))
  setAlpha('--dsu-input-alpha', alphaOf(config?.inputOpacity))
  /* Light glass: hand the surfaces to the reference WebGL engine. It returns
   * false when WebGL2 is unavailable or no surface is on, in which case the
   * CSS lens below stays in charge (the material degrades to the old look). */
  const webgl = lgGlassLevel === 'light' && syncWebglGlass(lg)
  if (!webgl) {
    /* Back on the CSS material (another glass level, every surface off, or no
     * WebGL2): drop the lenses and their root gate. */
    if (lgGlassLevel !== 'light') stopWebglGlass()
    if (lg.liquidGlassRefractionAmount > 0 && lg.liquidGlassRefractionHeight > 0) {
      startLiquidLens()
      /* The first attachment sweeps synchronously (the lens must be on the
       * dialog in its entrance frame). Every later tick — a slider drag fires
       * this on each event — is coalesced into one sweep per frame, because a
       * sweep reads layout for every surface. */
      if (lgLensPrimed) scheduleLgSweep()
      else {
        lgLensPrimed = true
        sweepLiquidLens(lgState)
      }
    } else stopLiquidLens()
  } else stopLiquidLens()
}

/** Preview one field without persisting it (settings panel live drag). */
export function previewLiquidGlass(field: keyof LiquidGlassConfig, value: unknown): void {
  if (lgState === null) return
  applyLiquidGlass({
    ...lgState,
    [field]: value,
  } as Partial<CustomThemeConfig>)
}

/** Remove the material and every trace of it. */
export function disableLiquidGlass(): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.removeAttribute(LG_FLAG)
  root.removeAttribute('data-dsu-lg-sheen')
  root.removeAttribute('data-dsu-lg-anim')
  root.removeAttribute(LG_SCROLL_FLAG)
  if (lgAnimTimer !== null && typeof window !== 'undefined') window.clearTimeout(lgAnimTimer)
  lgAnimTimer = null
  for (const surface of LG_SURFACES) root.removeAttribute(`data-dsu-lg-${surface.key}`)
  stopOverlaySkin()
  stopLgPointer()
  stopLgScroll()
  stopLiquidLens()
  stopWebglGlass()
  lgState = null
}

/** Fade the material values while one preset bundle lands. Slider drags go
 * through previewLiquidGlass and never turn this on, so dragging stays
 * immediate instead of queueing 180ms transitions. */
export function flashLiquidPresetTransition(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return
  document.documentElement.setAttribute('data-dsu-lg-anim', '1')
  if (lgAnimTimer !== null) window.clearTimeout(lgAnimTimer)
  lgAnimTimer = window.setTimeout(() => {
    lgAnimTimer = null
    document.documentElement.removeAttribute('data-dsu-lg-anim')
  }, 200)
}

/** Fields owned by the material (re-exported for the settings panel). */
export { LG_FIELDS, LG_SURFACES }

// ---------------------------------------------------------------------------
// Edge refraction: per-element SDF displacement map + feDisplacementMap.
// ---------------------------------------------------------------------------

/** Elements that currently own a refraction filter. */
const lgLensElements = new Set<HTMLElement>()
let lgLensTimer: number | null = null
let lgLensSweepTimer: number | null = null
let lgLensMutation: MutationObserver | null = null
let lgLensResize: ResizeObserver | null = null
/** Coalesced sweep for the current frame (0 = none scheduled). */
let lgSweepRaf = 0
/** Whether the synchronous first sweep already ran for this material session. */
let lgLensPrimed = false

/** Sweep at most once per frame. A slider drag or a burst of host mutations
 * used to run a full synchronous sweep — six querySelectorAll passes plus a
 * getBoundingClientRect/getComputedStyle per surface — on every event. */
function scheduleLgSweep(): void {
  if (typeof window === 'undefined' || lgSweepRaf !== 0) return
  lgSweepRaf = window.requestAnimationFrame(() => {
    lgSweepRaf = 0
    sweepLiquidLens(lgState)
  })
}

/** Per-element generated filter id + last rasterized-map signature. */
const lgLensIds = new WeakMap<HTMLElement, string>()
const lgLensSignatures = new WeakMap<HTMLElement, string>()

/** The SVG host that carries every generated filter. */
function liquidLensDefs(): Element {
  let svg = document.getElementById(LG_SVG_ID) as SVGSVGElement | null
  if (svg === null) {
    const created = document.createElementNS(SVG_NS, 'svg')
    created.id = LG_SVG_ID
    created.setAttribute('width', '0')
    created.setAttribute('height', '0')
    created.style.position = 'absolute'
    created.style.pointerEvents = 'none'
    created.appendChild(document.createElementNS(SVG_NS, 'defs'))
    document.body.appendChild(created)
    svg = created
  }
  return svg.firstElementChild ?? svg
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
function buildLensMaps(width: number, height: number, radius: number, band: number, dome: boolean, ratio: number): { plain: string; red: string } {
  const cw = Math.max(2, Math.round(width))
  const ch = Math.max(2, Math.round(height))
  const raster = (): [HTMLCanvasElement, ImageData | null] => {
    const canvas = document.createElement('canvas')
    canvas.width = cw
    canvas.height = ch
    return [canvas, canvas.getContext('2d')?.createImageData(cw, ch) ?? null]
  }
  const split = ratio > 0
  const [plainCanvas, plainRaster] = raster()
  const redPair = split ? raster() : null
  if (plainRaster === null || (redPair !== null && redPair[1] === null)) return { plain: '', red: '' }
  const plain = plainRaster.data
  /* Without dispersion both names point at the one buffer. */
  const red = redPair !== null && redPair[1] !== null ? redPair[1].data : plain
  const r = Math.max(0, Math.min(radius, cw / 2, ch / 2))
  const halfW = cw / 2
  const halfH = ch / 2
  const bandPx = Math.max(1, Math.min(band, Math.min(cw, ch) / 2))
  /* Normal source: the SDF of a rounded rect whose corner radius is inflated
   * to min(radius * 1.5, min(halfSize)). At the true radius the normal flips
   * abruptly where two corner arcs meet; the inflated one turns it smoothly,
   * which keeps the band from pinching at the corners. */
  const gr = Math.min(r * 1.5, Math.min(halfW, halfH))
  /* Both maps are divided by the widest field, 1 + ratio. */
  const span = 1 + ratio
  const channel = (value: number): number => Math.max(0, Math.min(255, Math.round(128 + value * 127)))
  for (let y = 0; y < ch; y++) {
    const cy = y + 0.5 - halfH
    const py = Math.abs(cy) - (halfH - r)
    const qy = Math.abs(cy) - (halfH - gr)
    const sy = cy < 0 ? -1 : 1
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4
      plain[i] = 128
      plain[i + 1] = 128
      plain[i + 2] = 128
      plain[i + 3] = 255
      red[i] = 128
      red[i + 1] = 128
      red[i + 2] = 128
      red[i + 3] = 255
      const cx = x + 0.5 - halfW
      const px = Math.abs(cx) - (halfW - r)
      const depth = -(Math.hypot(Math.max(px, 0), Math.max(py, 0)) + Math.min(Math.max(px, py), 0) - r)
      /* Outside the shape, or deeper than the band: neutral. It is what the
       * full computation yields there anyway, and it lets the bulk of a large
       * surface skip the normal entirely. */
      if (depth < 0 || depth >= bandPx) continue
      /* circleMap: the slope at the border is infinite, so the outermost
       * pixels fold instead of easing in (the old smoothstep blurred the
       * fold into the band). */
      const u = 1 - depth / bandPx
      const t = 1 - Math.sqrt(1 - u * u)
      const qx = Math.abs(cx) - (halfW - gr)
      const sx = cx < 0 ? -1 : 1
      let nx: number
      let ny: number
      if (qx >= 0 || qy >= 0) {
        const length = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) || 1
        nx = sx * Math.max(qx, 0) / length
        ny = sy * Math.max(qy, 0) / length
      } else if (qx >= qy) {
        nx = sx
        ny = 0
      } else {
        nx = 0
        ny = sy
      }
      /* depthEffect: the library adds the radial direction to the SDF
       * gradient and normalises once, at the end, so the refraction points
       * further toward the centre — that is what gives the body its convex
       * thickness. The CSS depth inset only darkens the bottom edge. */
      if (dome) {
        const radial = Math.hypot(cx, cy) || 1
        nx += cx / radial
        ny += cy / radial
      }
      const finalLength = Math.hypot(nx, ny) || 1
      nx /= finalLength
      ny /= finalLength
      plain[i] = channel(nx * t / span)
      plain[i + 1] = channel(ny * t / span)
      if (split) {
        /* The split is clamped at zero so no channel ever samples outward. */
        const spread = t * Math.max(0, 1 + ratio * ((cx * cy) / (halfW * halfH))) / span
        red[i] = channel(nx * spread)
        red[i + 1] = channel(ny * spread)
      }
    }
  }
  const encode = (canvas: HTMLCanvasElement, image: ImageData): string => {
    canvas.getContext('2d')?.putImageData(image, 0, 0)
    return canvas.toDataURL('image/png')
  }
  return {
    plain: encode(plainCanvas, plainRaster),
    red: redPair !== null && redPair[1] !== null ? encode(redPair[0], redPair[1]) : '',
  }
}

/** (Re)build the refraction filter for one element. */
function applyLensTo(el: HTMLElement, lg: LiquidGlassConfig): void {
  const rect = el.getBoundingClientRect()
  if (rect.width < 32 || rect.height < 32 || rect.width > 2400 || rect.height > 1800) return
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 16
  const band = lg.liquidGlassRefractionHeight
  const amount = lg.liquidGlassRefractionAmount
  const dispersion = lg.liquidGlassDispersion
  const dome = lg.liquidGlassDepth
  const signature = `${Math.round(rect.width)}x${Math.round(rect.height)}r${Math.round(radius)}b${band}a${amount}d${dispersion}${dome ? 'D' : ''}`
  if (lgLensSignatures.get(el) === signature) return
  lgLensSignatures.set(el, signature)
  /* Rasterise a map no larger than LENS_MAP_MAX on its longest side and let
   * feImage stretch it over the surface (preserveAspectRatio="none"): the map
   * only describes the edge band, and a full-size dialog map is 500k+ pixels
   * of JS the main thread pays on every refraction change. */
  const rasterScale = Math.min(1, LENS_MAP_MAX / Math.max(rect.width, rect.height))
  const maps = buildLensMaps(
    rect.width * rasterScale,
    rect.height * rasterScale,
    radius * rasterScale,
    band * rasterScale,
    dome,
    amount > 0 ? dispersion / amount : 0,
  )
  if (maps.plain === '') return
  const w = Math.round(rect.width)
  const h = Math.round(rect.height)
  let id = lgLensIds.get(el)
  if (id === undefined) {
    id = `dsu-lg-f${Math.random().toString(36).slice(2, 9)}`
    lgLensIds.set(el, id)
  }
  const defs = liquidLensDefs()
  let filter = document.getElementById(id) as SVGFilterElement | null
  if (filter === null) {
    filter = document.createElementNS(SVG_NS, 'filter')
    filter.id = id
    filter.setAttribute('x', '0')
    filter.setAttribute('y', '0')
    filter.setAttribute('width', '100%')
    filter.setAttribute('height', '100%')
    filter.setAttribute('color-interpolation-filters', 'sRGB')
    defs.appendChild(filter)
  }
  /* Negative scale = sample inward. The library passes -refractionAmount to
   * the shader for the same reason: an outward sample reads pixels outside
   * the border box, and backdrop-filter clamps those to a smeared edge. The
   * scale spans the widest field, 1 + dispersion ÷ amount, so it is
   * -(amount + dispersion) * 2; every map was divided by the same span. */
  const scale = -(amount + dispersion) * 2
  const image = (href: string, result: string): string =>
    `<feImage href="${href}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="${result}"/>`
  const bend = (map: string, result: string): string =>
    `<feDisplacementMap in="SourceGraphic" in2="${map}" scale="${scale.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="${result}"/>`
  /* Dispersion: red, green and blue sample at +1 / 0 / -1 of the split, which
   * is baked into the red map per pixel (see buildLensMaps), so the fringes
   * sit in the four corners and vanish on the axes, as in the library. The
   * library's 7-tap shader spreads each channel over a kernel (red over
   * +1…+1/3, blue over -1/3…-1); one tap per channel keeps the same corners
   * but draws the fringes sharper. Blue is 2·green − red of the two encoded
   * maps, derived here so dispersion costs one extra image, not two. The
   * derivation needs feComposite: feBlend has no arithmetic mode in this
   * engine any more and silently falls back to normal (source-over). */
  filter.innerHTML = dispersion > 0
    ? `${image(maps.plain, 'mg')}${image(maps.red, 'mr')}<feComposite in="mg" in2="mr" operator="arithmetic" k1="0" k2="2" k3="-1" k4="0" result="mb"/>`
      + `${bend('mr', 'dr')}${bend('mg', 'dg')}${bend('mb', 'db')}`
      + '<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>'
      + '<feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>'
      + '<feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>'
      + '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>'
    : `${image(maps.plain, 'map')}<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale.toFixed(2)}" xChannelSelector="R" yChannelSelector="G"/>`
  el.style.setProperty('--dsu-lg-lens', `url(#${id})`)
}

/** Attach/refresh refraction filters for every enabled lens surface. */
function sweepLiquidLens(lg: LiquidGlassConfig | null): void {
  if (lg === null || typeof document === 'undefined') return
  /* The host may rebuild its style sheets; put the material rules back. */
  if (!hasLiquidGlassStyle()) ensureLiquidGlassStyle()
  const seen = new Set<HTMLElement>()
  for (const surface of LG_SURFACES) {
    if (!surface.lens || !lg[surface.field]) continue
    for (const selector of surface.sel) {
      let nodes: NodeListOf<Element>
      try {
        nodes = document.querySelectorAll(selector)
      } catch {
        continue
      }
      for (const node of nodes) {
        if (!(node instanceof HTMLElement)) continue
        if (node.hasAttribute(SKIN_HOST_ATTR)) continue
        if (lgLensElements.size >= 24 && !lgLensElements.has(node)) continue
        seen.add(node)
        if (!lgLensElements.has(node)) {
          lgLensElements.add(node)
          lgLensResize?.observe(node)
        }
        applyLensTo(node, lg)
      }
    }
  }
  /* Adopted third-party overlay panels follow the dialog surface switch. */
  if (lg.liquidGlassSurfaceDialog) {
    for (const node of document.querySelectorAll(`[${SKIN_ATTR}='1']`)) {
      if (!(node instanceof HTMLElement)) continue
      if (node.hasAttribute(SKIN_HOST_ATTR) || seen.has(node)) continue
      if (lgLensElements.size >= 24 && !lgLensElements.has(node)) continue
      seen.add(node)
      if (!lgLensElements.has(node)) {
        lgLensElements.add(node)
        lgLensResize?.observe(node)
      }
      applyLensTo(node, lg)
    }
  }
  for (const el of [...lgLensElements]) {
    if (seen.has(el) && el.isConnected) continue
    lgLensResize?.unobserve(el)
    lgLensElements.delete(el)
    const id = lgLensIds.get(el)
    if (id !== undefined) document.getElementById(id)?.remove()
    el.style.removeProperty('--dsu-lg-lens')
    lgLensSignatures.delete(el)
  }
}

/** Debounced sweep (DOM mutations fire constantly while streaming). */
function scheduleLiquidSweep(): void {
  if (typeof window === 'undefined') return
  if (lgLensSweepTimer !== null) window.clearTimeout(lgLensSweepTimer)
  lgLensSweepTimer = window.setTimeout(() => {
    lgLensSweepTimer = null
    sweepLiquidLens(lgState)
  }, 220)
}

/**
 * First-sight pass: attach the refraction filter to newly mounted surfaces
 * synchronously, so the lens arrives in the same frame as the dialog's
 * entrance instead of 220ms later (the "flat then refract" jump).
 */
function sweepNewLensNodes(): void {
  const lg = lgState
  if (lg === null || typeof document === 'undefined') return
  for (const surface of LG_SURFACES) {
    if (!surface.lens || !lg[surface.field]) continue
    for (const selector of surface.sel) {
      let nodes: NodeListOf<Element>
      try {
        nodes = document.querySelectorAll(selector)
      } catch {
        continue
      }
      for (const node of nodes) {
        if (!(node instanceof HTMLElement)) continue
        if (node.hasAttribute(SKIN_HOST_ATTR)) continue
        if (lgLensElements.has(node)) continue
        if (lgLensElements.size >= 24) continue
        lgLensElements.add(node)
        lgLensResize?.observe(node)
        applyLensTo(node, lg)
      }
    }
  }
  if (lg.liquidGlassSurfaceDialog) {
    for (const node of document.querySelectorAll(`[${SKIN_ATTR}='1']`)) {
      if (!(node instanceof HTMLElement)) continue
      if (node.hasAttribute(SKIN_HOST_ATTR) || lgLensElements.has(node)) continue
      if (lgLensElements.size >= 24) continue
      lgLensElements.add(node)
      lgLensResize?.observe(node)
      applyLensTo(node, lg)
    }
  }
}

/** Start watching the shell for glass surfaces. */
function startLiquidLens(): void {
  if (typeof document === 'undefined' || lgState === null) return
  if (lgLensResize === null && typeof ResizeObserver !== 'undefined') lgLensResize = new ResizeObserver(scheduleLiquidSweep)
  if (lgLensMutation === null && typeof MutationObserver !== 'undefined') {
    lgLensMutation = new MutationObserver(() => {
      /* Streaming output mutates the transcript on every token batch; the
       * first-sight pass must not run once per mutation record. */
      if (lgState === null || lgSweepRaf !== 0) return
      lgSweepRaf = window.requestAnimationFrame(() => {
        lgSweepRaf = 0
        sweepNewLensNodes()
        scheduleLiquidSweep()
      })
    })
    lgLensMutation.observe(document.body, { childList: true, subtree: true })
  }
  /* Safety net only (the host occasionally rebuilds its style sheets and
   * drops the material block): the observers cover mounts and resizes, so this
   * does not need to read layout 40 times a minute on an idle shell. */
  if (lgLensTimer === null && typeof window !== 'undefined') {
    lgLensTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') sweepLiquidLens(lgState)
    }, 5000)
  }
}

/** Stop watching and drop every generated filter. */
function stopLiquidLens(): void {
  if (lgLensTimer !== null && typeof window !== 'undefined') window.clearInterval(lgLensTimer)
  if (lgLensSweepTimer !== null && typeof window !== 'undefined') window.clearTimeout(lgLensSweepTimer)
  if (lgSweepRaf !== 0 && typeof window !== 'undefined') window.cancelAnimationFrame(lgSweepRaf)
  lgLensTimer = null
  lgLensSweepTimer = null
  lgSweepRaf = 0
  lgLensPrimed = false
  lgLensMutation?.disconnect()
  lgLensMutation = null
  lgLensResize?.disconnect()
  lgLensResize = null
  for (const el of [...lgLensElements]) {
    const id = lgLensIds.get(el)
    if (id !== undefined) document.getElementById(id)?.remove()
    el.style.removeProperty('--dsu-lg-lens')
    lgLensSignatures.delete(el)
  }
  lgLensElements.clear()
  if (typeof document !== 'undefined') document.getElementById(LG_SVG_ID)?.remove()
}

// ---------------------------------------------------------------------------
// Pointer response: press scale + drag offset (the library's layerBlock).
// ---------------------------------------------------------------------------

/** Surfaces that react to a press; the reference scales its interactive bodies. */
const LG_PRESS_SURFACES = LG_SURFACES.filter(surface => surface.key === 'menu' || surface.key === 'composer')
const LG_PRESS_SELECTOR = LG_PRESS_SURFACES.flatMap(surface => surface.sel).join(',')

let lgPointerEl: HTMLElement | null = null
let lgPointerX = 0
let lgPointerY = 0
let lgPointerBound = false

/** Is this element covered by an enabled press surface? */
function isPressSurface(el: Element): boolean {
  const root = document.documentElement
  return LG_PRESS_SURFACES.some(surface =>
    root.getAttribute(`data-dsu-lg-${surface.key}`) === '1'
    && surface.sel.some(sel => el.matches(sel)))
}

/** Press ended: the CSS transition springs the surface back. */
function releaseLgPointer(): void {
  const el = lgPointerEl
  lgPointerEl = null
  if (el !== null) {
    el.style.setProperty('--dsu-lg-press', '0')
    el.style.setProperty('--dsu-lg-drag-x', '0px')
    el.style.setProperty('--dsu-lg-drag-y', '0px')
  }
  if (typeof window === 'undefined') return
  window.removeEventListener('pointermove', moveLgPointer)
  window.removeEventListener('pointerup', releaseLgPointer)
  window.removeEventListener('pointercancel', releaseLgPointer)
}

function moveLgPointer(event: PointerEvent): void {
  const el = lgPointerEl
  if (el === null) return
  el.style.setProperty('--dsu-lg-drag-x', `${Math.round(event.clientX - lgPointerX)}px`)
  el.style.setProperty('--dsu-lg-drag-y', `${Math.round(event.clientY - lgPointerY)}px`)
}

function pressLgPointer(event: PointerEvent): void {
  if (lgState === null || typeof window === 'undefined' || !(event.target instanceof Element)) return
  const el = event.target.closest(LG_PRESS_SELECTOR)
  if (!(el instanceof HTMLElement) || !isPressSurface(el)) return
  releaseLgPointer()
  lgPointerEl = el
  lgPointerX = event.clientX
  lgPointerY = event.clientY
  el.style.setProperty('--dsu-lg-press', '1')
  el.style.setProperty('--dsu-lg-drag-x', '0px')
  el.style.setProperty('--dsu-lg-drag-y', '0px')
  window.addEventListener('pointermove', moveLgPointer)
  window.addEventListener('pointerup', releaseLgPointer)
  window.addEventListener('pointercancel', releaseLgPointer)
}

/** Listen once, in the capture phase, so a stopped propagation cannot hide a press. */
function startLgPointer(): void {
  if (lgPointerBound || typeof document === 'undefined') return
  lgPointerBound = true
  document.addEventListener('pointerdown', pressLgPointer, true)
}

function stopLgPointer(): void {
  if (!lgPointerBound) return
  lgPointerBound = false
  document.removeEventListener('pointerdown', pressLgPointer, true)
  releaseLgPointer()
}

// ---------------------------------------------------------------------------
// Scroll gestures: the material's one per-frame cost.
// ---------------------------------------------------------------------------

let lgScrollBound = false
let lgScrollTimer: number | null = null

/**
 * Flag a scroll gesture for `LG_SCROLL_TAIL` ms after its last event. The
 * stylesheet answers by dropping the dialog's refraction lens and freezing its
 * sheen — the two things that turn "new backdrop damage" into a 60ms frame.
 * Scroll events do not bubble, so this is a capture-phase listener on the
 * document (any scroller in the shell counts).
 */
function noteLgScroll(): void {
  if (lgState === null || typeof document === 'undefined' || typeof window === 'undefined') return
  const root = document.documentElement
  if (root.getAttribute(LG_FLAG) !== '1') return
  if (root.getAttribute(LG_SCROLL_FLAG) !== '1') root.setAttribute(LG_SCROLL_FLAG, '1')
  if (lgScrollTimer !== null) window.clearTimeout(lgScrollTimer)
  lgScrollTimer = window.setTimeout(() => {
    lgScrollTimer = null
    /* The element keeps its `--dsu-lg-lens`; only the stylesheet's gate var
     * held it back, so lifting the flag restores the lens with no re-raster. */
    document.documentElement.removeAttribute(LG_SCROLL_FLAG)
  }, LG_SCROLL_TAIL)
}

function startLgScroll(): void {
  if (lgScrollBound || typeof document === 'undefined') return
  lgScrollBound = true
  document.addEventListener('scroll', noteLgScroll, { capture: true, passive: true })
}

function stopLgScroll(): void {
  if (lgScrollTimer !== null && typeof window !== 'undefined') window.clearTimeout(lgScrollTimer)
  lgScrollTimer = null
  if (!lgScrollBound) return
  lgScrollBound = false
  document.removeEventListener('scroll', noteLgScroll, { capture: true })
}
