/** 实时预览：迷你界面缩略图，随外观草稿即时变化（壁纸与渐变、暗色遮罩、各表面
 * 不透明度、玻璃档位、圆角与阴影、强调色、字体与字号缩放）。纯展示组件 —— 与预设
 * 缩略图共用同一套绘制模型（见 preset-preview.ts），所以两者与真实界面只会是同一
 * 种明暗与色相。 */

import { memo, type CSSProperties } from 'react'
import type { CustomThemeConfig } from '../config.ts'
import { GLASS_LEVELS } from '../config.ts'
import { cssSupports, previewMaterialOf, themePreviewVars } from '../preset-preview.ts'
import css from './AppearancePreview.module.css'

/** Shadow geometry multiplier for the mini UI (a fraction of the real window). */
const SHADOW_SCALE = 0.5

/** Blur multiplier for the mini's glass: the real radius on a canvas this
 * small would be sub-pixel, so it is kept legible instead of literal. */
const GLASS_BLUR_SCALE = 0.5

const cleanString = (value: string | undefined, fallback: string): string =>
  typeof value === 'string' && value !== '' ? value : fallback
const toNumber = (value: number | undefined, fallback: number): number =>
  typeof value === 'number' ? value : fallback

/** The draft fields the mini mock actually paints (see themePreviewVars and
 * the component body): material knobs, code opacity, focus glow, custom CSS
 * and vars must not re-render it. */
const PREVIEW_FIELDS = [
  'accent', 'darkAccent', 'wallpaper', 'gradient', 'cornerRadius', 'surfaceShadow', 'wallpaperTone', 'darkScrim',
  'surfaceOpacity', 'darkSurfaceOpacity', 'sidebarOpacity', 'chatSurfaceOpacity', 'inputOpacity',
  'fontFamily', 'codeFontFamily', 'fontScale', 'glass', 'wallpaperBlur', 'vignette', 'scrollbarAccent',
  'liquidGlassEnabled', 'liquidGlassBase',
] as const

interface AppearancePreviewProps {
  config: CustomThemeConfig
  badgeLabel: string
}

/** Mini interface mock reflecting the staged draft. */
function AppearancePreviewImpl({ config, badgeLabel }: AppearancePreviewProps) {
  const fontFamily = cleanString(config.fontFamily, '')
  const codeFont = cleanString(config.codeFontFamily, '')
  const scale = toNumber(config.fontScale, 1)

  // Font sizes scale with the 字号缩放 knob so the mock shows the effect.
  const px = (n: number): string => `${Math.round(n * scale)}px`

  // The one backdrop-filter in the previews: the chat glass samples the mock's
  // own wallpaper. 'off' drops the layer entirely instead of blurring by zero.
  const glass = config.glass === 'off'
    ? 'none'
    : `blur(${Math.round(config.wallpaperBlur * GLASS_BLUR_SCALE * 10) / 10}px) saturate(${GLASS_LEVELS[config.glass].saturate})`

  const previewStyle = themePreviewVars(config, {
    material: previewMaterialOf(config),
    shadowScale: SHADOW_SCALE,
    supports: cssSupports,
  }) as CSSProperties

  return (
    <div
      className={css.mock}
      style={{
        ...previewStyle,
        ['--pv-glass' as string]: glass,
        fontFamily: fontFamily !== '' ? fontFamily : undefined,
      }}
    >
      <div className={css.window} style={{ fontSize: px(10) }}>
        {/* sidebar */}
        <div className={css.sidebar}>
          <span className={css.navDot} />
          <span className={css.line} />
          <span className={css.line} style={{ width: '70%' }} />
          <span className={css.navActive} />
        </div>
        {/* main */}
        <div className={css.main}>
          <div className={css.topbar}>
            <span className={css.title} style={{ fontFamily: codeFont !== '' ? codeFont : undefined }}>ui-custom</span>
            <span className={css.badge}>{badgeLabel}</span>
          </div>
          <div className={css.chat}>
            <div className={css.bubbleLeft} />
            <div className={css.bubbleRight} />
            <div className={css.bubbleLeft} style={{ width: '62%' }} />
          </div>
          <div className={css.inputRow}>
            <span className={css.inputField} />
            <span className={css.send} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Memoized over only the fields the mock paints, so dragging a slider in a
 * section the preview ignores (material, opacity, refine) does not re-render
 * the whole thumbnail subtree on every tick. */
export const AppearancePreview = memo(AppearancePreviewImpl, (previous, next) =>
  previous.badgeLabel === next.badgeLabel
  && PREVIEW_FIELDS.every(field => previous.config[field] === next.config[field]))
