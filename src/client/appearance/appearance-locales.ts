/** Locale dictionaries for the appearance settings section (主题定制 + 外观偏好). */

/** Dictionary namespace owned by the appearance surface. */
export const APPEARANCE_NS = 'ui-custom.appearance'

/** All appearance copy keys. */
export type AppearanceKey =
  | 'nav' | 'title' | 'intro' | 'save' | 'saving' | 'reset' | 'dirty' | 'unavailable' | 'unavailableHint' | 'clearInput'
  | 'preview' | 'previewing' | 'cancelPreview'
  | 'wallpaper' | 'wallpaperHint' | 'glass.off' | 'glass.light' | 'glass.frosted' | 'glass.mica'
  | 'accent' | 'accentPalette' | 'accentPaletteHint' | 'autoAccent'
  | 'surfaceOpacity' | 'sidebarOpacity' | 'chatSurfaceOpacity' | 'inputOpacity' | 'codeBlockOpacity' | 'darkSurfaceOpacity'
  | 'gradient' | 'gradientHint' | 'darkScrim' | 'fontFamily' | 'codeFontFamily' | 'fontScale' | 'fontScaleHint' | 'scrollbarAccent' | 'vignette'
  | 'refineTitle'
  | 'wallpaperTone' | 'tone.inherit' | 'tone.soft' | 'tone.dim' | 'tone.bright'
  | 'darkAccent' | 'darkAccentHint' | 'darkAccentPlaceholder' | 'focusGlow'
  | 'presetTitle' | 'presetHint' | 'myPresetName' | 'saveMyPreset' | 'removeMyPreset'
  | 'searchPresets' | 'noPresetMatch'
  | 'activePreset' | 'previewBadge' | 'writeFailed' | 'loading'
  | 'preset.ink-teal.name' | 'preset.ink-teal.desc'
  | 'preset.ink-blue.name' | 'preset.ink-blue.desc'
  | 'preset.dusty-rose.name' | 'preset.dusty-rose.desc'
  | 'preset.apricot-gold.name' | 'preset.apricot-gold.desc'
  | 'preset.mist-gray.name' | 'preset.mist-gray.desc'
  | 'preset.ink-violet.name' | 'preset.ink-violet.desc'
  | 'font.default.name' | 'font.default.desc'
  | 'font.harmony.name' | 'font.harmony.desc'
  | 'font.misans.name' | 'font.misans.desc'
  | 'font.lxgw.name' | 'font.lxgw.desc'
  | 'font.source-han.name' | 'font.source-han.desc'
  | 'previewTitle' | 'previewHint' | 'randomInspiration'
  | 'groupBackground' | 'groupColor' | 'groupSurface' | 'groupTypography' | 'groupReset'
  | 'fontPreset' | 'fontPresetHint' | 'fontCustom'
  | 'previewingBar'
  | LiquidGlassKey

/** Copy owned by the liquid-glass block (rendered at the end of this section). */
export type LiquidGlassKey =
  | 'lgTitle' | 'lgIntro'
  | 'lgToggleTitle' | 'lgToggleDesc'
  | 'lgPresetTitle' | 'lgPresetDesc'
  | 'lgPresetClear' | 'lgPresetClearDesc'
  | 'lgPresetFrosted' | 'lgPresetFrostedDesc'
  | 'lgPresetThick' | 'lgPresetThickDesc'
  | 'lgSurfacesTitle' | 'lgSurfacesDesc'
  | 'lgSurface_dialog' | 'lgSurface_menu' | 'lgSurface_composer'
  | 'lgSurface_sidebar' | 'lgSurface_header' | 'lgSurface_code'
  | 'lgResetTitle' | 'lgResetDesc' | 'lgReset' | 'lgNote'
  | 'lgBaseTitle' | 'lgBaseDesc'
  | 'lgFillTitle' | 'lgFillDesc'
  | 'lgBlurTitle' | 'lgBlurDesc'
  | 'lgSatTitle' | 'lgSatDesc'
  | 'lgBrightTitle' | 'lgBrightDesc'
  | 'lgRhTitle' | 'lgRhDesc'
  | 'lgRaTitle' | 'lgRaDesc'
  | 'lgDispTitle' | 'lgDispDesc'
  | 'lgDepthTitle' | 'lgDepthDesc'
  | 'lgRimTitle' | 'lgRimDesc'
  | 'lgSheenTitle' | 'lgSheenDesc'
  | 'lgSpeedTitle' | 'lgSpeedDesc'
  | 'lgRadiusTitle' | 'lgRadiusDesc'
  | 'lgShadowTitle' | 'lgShadowDesc'
  | 'lgSaveFailed' | 'lgGroupMaterial' | 'lgGroupEdge' | 'lgGroupLight'
  | 'holdToConfirm' | 'holdDeletePreset'

/** Simplified Chinese copy. */
export const zh: Record<AppearanceKey, string> = {
  nav: '外观',
  title: '外观',
  intro: '主题偏好与美术定制：渐变底色、壁纸、强调色、表面不透明度与暗色遮罩，以及液态玻璃材质。改动即时预览，保存后持久化。',
  save: '保存',
  saving: '保存中…',
  reset: '恢复默认',
  clearInput: '清空',
  dirty: '有未保存的修改',
  unavailable: '外观设置当前不可用',
  unavailableHint: '连接处于内存模式或该命名空间未对浏览器暴露。',
  wallpaper: '壁纸',
  wallpaperHint: 'URL 或 Web 可访问路径；留空 = 关闭壁纸。',
  'glass.off': '不透明',
  'glass.light': '轻玻璃',
  'glass.frosted': '毛玻璃',
  'glass.mica': 'Mica',
  accent: '强调色',
  autoAccent: '从壁纸自动取色',
  surfaceOpacity: '主表面不透明度',
  sidebarOpacity: '侧栏不透明度',
  chatSurfaceOpacity: '聊天列不透明度',
  inputOpacity: '输入框不透明度',
  codeBlockOpacity: '代码块不透明度',
  darkSurfaceOpacity: '暗色表面不透明度',
  gradient: '色调渐变',
  gradientHint: 'CSS 渐变，作为主题底色；叠加在壁纸上（如有）。留空 = 无。',
  darkScrim: '暗色遮罩',
  fontFamily: '字体',
  codeFontFamily: '代码字体',
  fontScale: '字号缩放',
  fontScaleHint: '整体界面 0.9–1.1 倍缩放。',
  scrollbarAccent: '主题色滚动条',
  vignette: '内嵌晕影',
  preview: '预览',
  previewing: '预览中——满意后点「保存」，不满意点「取消预览」',
  cancelPreview: '取消预览',
  refineTitle: '质感',
  wallpaperTone: '壁纸调性',
  'tone.inherit': '原样',
  'tone.soft': '柔化',
  'tone.dim': '压暗',
  'tone.bright': '提亮',
  darkAccent: '暗色强调色',
  darkAccentHint: '留空 = 暗色模式跟随主强调色；设置后仅暗色模式使用该颜色。',
  darkAccentPlaceholder: '留空 = 跟随主强调色',
  focusGlow: '焦点光晕',
  accentPalette: '和谐色板',
  accentPaletteHint: '从当前强调色派生的一组邻近/互补/三角色，点击即可选用。',
  presetTitle: '一键预设',
  presetHint: '点击预设即刻应用到整个界面，并载入下方设置项（壁纸清空，由渐变作为底色）；满意点「保存」持久化，不满意点「取消预览」还原。',
  myPresetName: '给这个外观起个名字，存为我的预设',
  saveMyPreset: '另存为我的预设',
  removeMyPreset: '删除该预设',
  searchPresets: '搜索预设（名称或描述）',
  noPresetMatch: '没有匹配的预设，换个关键词试试。',
  activePreset: '当前',
  previewBadge: '预览',
  writeFailed: '保存失败：设置未写入，已还原本次修改。',
  loading: '加载中…',
  'preset.ink-teal.name': '黛青',
  'preset.ink-teal.desc': '青玉色渐变，静谧沉稳。',
  'preset.ink-blue.name': '黛蓝',
  'preset.ink-blue.desc': '黛蓝渐变，深邃克制的蓝。',
  'preset.dusty-rose.name': '藕荷',
  'preset.dusty-rose.desc': '藕荷色渐变，温润柔和的粉。',
  'preset.apricot-gold.name': '杏金',
  'preset.apricot-gold.desc': '杏金色渐变，温雅低调的金。',
  'preset.mist-gray.name': '雾灰',
  'preset.mist-gray.desc': '雾灰色渐变，清冷安静的灰蓝。',
  'preset.ink-violet.name': '墨紫',
  'preset.ink-violet.desc': '墨紫色渐变，沉静神秘。',
  'font.default.name': '默认',
  'font.default.desc': '跟随系统与主题默认字体，不做替换。',
  'font.harmony.name': '鸿蒙',
  'font.harmony.desc': 'HarmonyOS Sans 界面 + 鸿蒙等宽代码，清爽克制。',
  'font.misans.name': '米思',
  'font.misans.desc': 'MiSans 界面 + JetBrains Mono 代码，现代利落。',
  'font.lxgw.name': '文楷',
  'font.lxgw.desc': '霞鹜文楷界面（楷体装饰风）+ 文楷等宽代码，温润书卷气。',
  'font.source-han.name': '思源',
  'font.source-han.desc': '思源黑体（Noto Sans SC）界面 + Fira Code 代码，稳重清晰。',
  previewTitle: '实时预览',
  previewHint: '迷你界面随下方参数实时变化；点「随机灵感」可生成一套和谐配色。',
  randomInspiration: '随机灵感',
  groupBackground: '背景',
  groupColor: '色彩',
  groupSurface: '表面',
  groupTypography: '排版',
  groupReset: '恢复本组默认',
  fontPreset: '字体搭配',
  fontPresetHint: '一键套用「界面字体 + 代码字体」组合；字体栈内已含中文字体建议，未安装的字体自动回退。',
  fontCustom: '自定义',
  previewingBar: '按 F2 退出预览',
  lgTitle: '液态玻璃',
  lgIntro: '把界面换成液态玻璃材质：边缘折射、色散、镜面高光与流动光泽，可逐项调节。背景保持原版深色。',
  lgToggleTitle: '启用液态玻璃',
  lgToggleDesc: '开启后接管所选界面的材质；关闭即恢复原样。',
  lgPresetTitle: '材质预设',
  lgPresetDesc: '一键套用一组参数，之后仍可逐项微调。',
  lgPresetClear: '清透',
  lgPresetClearDesc: '薄而通透，折射明显。',
  lgPresetFrosted: '磨砂',
  lgPresetFrostedDesc: '均衡的日常质感。',
  lgPresetThick: '厚重',
  lgPresetThickDesc: '厚玻璃，强折射与色散。',
  lgSurfacesTitle: '应用界面',
  lgSurfacesDesc: '选择哪些界面使用液态玻璃材质。',
  lgSurface_dialog: '弹窗',
  lgSurface_menu: '菜单',
  lgSurface_composer: '输入框',
  lgSurface_sidebar: '侧边栏',
  lgSurface_header: '顶栏',
  lgSurface_code: '代码块',
  lgResetTitle: '恢复默认',
  lgResetDesc: '把液态玻璃的全部参数还原为默认值。',
  lgReset: '恢复默认',
  lgNote: '折射与色散只作用于弹窗、菜单、输入框、侧边栏、顶栏；其余界面只做分层玻璃。容器圆角保持圆润，底图始终为原版深色。',
  lgBaseTitle: '通透度',
  lgBaseDesc: '0 = 保持原版深色底色；数值越大，界面底层越通透，玻璃后的内容越明显。',
  lgFillTitle: '玻璃厚度',
  lgFillDesc: '玻璃本体的填充浓度。',
  lgBlurTitle: '模糊',
  lgBlurDesc: '背景虚化半径。',
  lgSatTitle: '饱和度',
  lgSatDesc: '背景颜色被玻璃提纯的程度。',
  lgBrightTitle: '亮度',
  lgBrightDesc: '玻璃整体的明暗。',
  lgRhTitle: '折射高度',
  lgRhDesc: '边缘折射带的宽度，对应参考库的 refractionHeight。',
  lgRaTitle: '折射强度',
  lgRaDesc: '边缘把背景推开多远，对应参考库的 refractionAmount。',
  lgDispTitle: '色散',
  lgDispDesc: '红蓝通道分离强度，对应参考库的 chromaticAberration。',
  lgDepthTitle: '深度效应',
  lgDepthDesc: '底部内阴影，模拟玻璃厚度。',
  lgRimTitle: '镜面高光',
  lgRimDesc: '边缘高光强度。',
  lgSheenTitle: '流动光泽',
  lgSheenDesc: '液面高光强度。',
  lgSpeedTitle: '流动速度',
  lgSpeedDesc: '液面高光移动一周的秒数，越小越快。',
  lgRadiusTitle: '圆角',
  lgRadiusDesc: '弹窗、菜单、输入框的玻璃圆角半径；24px 接近原版观感。',
  lgShadowTitle: '投影',
  lgShadowDesc: '容器在背景上的投影强度。',
  lgSaveFailed: '有个参数没能写入设置，请重试。',
  holdToConfirm: '按住约 0.6 秒确认，提前松手取消',
  holdDeletePreset: '按住约 0.6 秒删除该预设，提前松手取消',
  lgGroupMaterial: '材质',
  lgGroupEdge: '边缘',
  lgGroupLight: '光影',
}

/** English copy. */
export const en: Record<AppearanceKey, string> = {
  nav: 'Appearance',
  title: 'Appearance',
  intro: 'Theme preference and art customization: wallpaper, accent, surface opacity, dark scrim and the liquid-glass material. Changes preview immediately and persist on save.',
  save: 'Save',
  saving: 'Saving…',
  reset: 'Reset to defaults',
  clearInput: 'Clear',
  dirty: 'Unsaved changes',
  unavailable: 'Appearance settings are unavailable',
  unavailableHint: 'The connection is in memory mode, or the namespace is not exposed to the browser.',
  wallpaper: 'Wallpaper',
  wallpaperHint: 'URL or web-served path; empty disables the wallpaper.',
  'glass.off': 'Opaque',
  'glass.light': 'Light',
  'glass.frosted': 'Frosted',
  'glass.mica': 'Mica',
  accent: 'Accent color',
  autoAccent: 'Auto accent from wallpaper',
  surfaceOpacity: 'Main surface opacity',
  sidebarOpacity: 'Sidebar opacity',
  chatSurfaceOpacity: 'Chat column opacity',
  inputOpacity: 'Input opacity',
  codeBlockOpacity: 'Code block opacity',
  darkSurfaceOpacity: 'Dark surface opacity',
  gradient: 'Tone gradient',
  gradientHint: 'CSS gradient wash as the theme base; layered over the wallpaper (if any). Empty = none.',
  darkScrim: 'Dark scrim',
  fontFamily: 'Font family',
  codeFontFamily: 'Code font',
  fontScale: 'Font scale',
  fontScaleHint: 'Scales the whole UI from 0.9× to 1.1×.',
  scrollbarAccent: 'Accent scrollbar',
  vignette: 'Vignette',
  preview: 'Preview',
  previewing: 'Previewing — click Save to keep, or Cancel preview to revert',
  cancelPreview: 'Cancel preview',
  refineTitle: 'Refinement (optional — nothing changes by default)',
  wallpaperTone: 'Wallpaper tone',
  'tone.inherit': 'Original',
  'tone.soft': 'Soft',
  'tone.dim': 'Dim',
  'tone.bright': 'Bright',
  darkAccent: 'Dark-mode accent',
  darkAccentHint: 'Empty inherits the main accent in dark mode; set to override it there only.',
  darkAccentPlaceholder: 'Empty = follow main accent',
  focusGlow: 'Focus glow',
  accentPalette: 'Harmony palette',
  accentPaletteHint: 'Neighboring / complementary / triadic shades derived from the accent — click to pick.',
  presetTitle: 'One-click presets',
  presetHint: 'Clicking a preset applies its scheme to the whole interface at once and loads it into the form below (the wallpaper clears so the gradient becomes the base); press Save to keep it, or Cancel preview to revert.',
  myPresetName: 'Name this look and save it as my preset',
  saveMyPreset: 'Save as my preset',
  removeMyPreset: 'Remove this preset',
  searchPresets: 'Search presets (name or description)',
  noPresetMatch: 'No preset matches — try another keyword.',
  activePreset: 'Current',
  previewBadge: 'Preview',
  writeFailed: 'Save failed: the settings were not written; this change was reverted.',
  loading: 'Loading…',
  'preset.ink-teal.name': 'Ink Teal',
  'preset.ink-teal.desc': 'Teal-jade gradient — quiet and deep.',
  'preset.ink-blue.name': 'Ink Blue',
  'preset.ink-blue.desc': 'Deep ink-blue gradient — restrained.',
  'preset.dusty-rose.name': 'Dusty Rose',
  'preset.dusty-rose.desc': 'Dusty-lotus rose gradient — warm and gentle.',
  'preset.apricot-gold.name': 'Apricot Gold',
  'preset.apricot-gold.desc': 'Apricot-gold gradient — understated warmth.',
  'preset.mist-gray.name': 'Mist Gray',
  'preset.mist-gray.desc': 'Slate-mist gradient — cool and quiet.',
  'preset.ink-violet.name': 'Ink Violet',
  'preset.ink-violet.desc': 'Ink-violet gradient — quiet mystery.',
  'font.default.name': 'Default',
  'font.default.desc': 'Follow the system and theme fonts; no substitution.',
  'font.harmony.name': 'Harmony',
  'font.harmony.desc': 'HarmonyOS Sans UI + HarmonyOS Mono code — crisp and restrained.',
  'font.misans.name': 'MiSans',
  'font.misans.desc': 'MiSans UI + JetBrains Mono code — modern and clean.',
  'font.lxgw.name': 'WenKai',
  'font.lxgw.desc': 'LXGW WenKai UI (decorative kai) + WenKai Mono code — warm and literary.',
  'font.source-han.name': 'Source Han',
  'font.source-han.desc': 'Source Han Sans (Noto Sans SC) UI + Fira Code — steady and clear.',
  previewTitle: 'Live preview',
  previewHint: 'A mini UI that follows every parameter below in real time; hit Random inspiration for a harmonious palette.',
  randomInspiration: 'Random inspiration',
  groupBackground: 'Background',
  groupColor: 'Color',
  groupSurface: 'Surfaces',
  groupTypography: 'Typography',
  groupReset: 'Reset group',
  fontPreset: 'Font pairing',
  fontPresetHint: 'Apply a ui + code font pairing in one click; CJK stacks are built in, missing faces fall back automatically.',
  fontCustom: 'Custom',
  previewingBar: 'Press F2 to exit preview',
  lgTitle: 'Liquid glass',
  lgIntro: 'Swap surfaces for a liquid-glass material: edge refraction, dispersion, specular rim and a moving sheen. The stock dark background is kept.',
  lgToggleTitle: 'Enable liquid glass',
  lgToggleDesc: 'Takes over the selected surfaces; off restores the stock look.',
  lgPresetTitle: 'Material presets',
  lgPresetDesc: 'Apply a full set of values in one click; every value stays editable.',
  lgPresetClear: 'Clear',
  lgPresetClearDesc: 'Thin and transparent, pronounced refraction.',
  lgPresetFrosted: 'Frosted',
  lgPresetFrostedDesc: 'Balanced everyday material.',
  lgPresetThick: 'Thick',
  lgPresetThickDesc: 'Heavy glass, strong refraction and dispersion.',
  lgSurfacesTitle: 'Surfaces',
  lgSurfacesDesc: 'Choose which surfaces use the liquid-glass material.',
  lgSurface_dialog: 'Dialogs',
  lgSurface_menu: 'Menus',
  lgSurface_composer: 'Composer',
  lgSurface_sidebar: 'Sidebar',
  lgSurface_header: 'Header',
  lgSurface_code: 'Code blocks',
  lgResetTitle: 'Reset',
  lgResetDesc: 'Restore every liquid-glass value to its default.',
  lgReset: 'Reset',
  lgNote: 'Refraction and dispersion apply to dialogs, menus, the composer, the sidebar and the header only. The backdrop stays the stock dark one.',
  lgBaseTitle: 'Translucency',
  lgBaseDesc: '0 keeps the stock dark base; higher values let more of the underlying content through the glass.',
  lgFillTitle: 'Glass thickness',
  lgFillDesc: 'Opacity of the glass body itself.',
  lgBlurTitle: 'Blur',
  lgBlurDesc: 'Backdrop blur radius.',
  lgSatTitle: 'Saturation',
  lgSatDesc: 'How strongly the backdrop colour is enriched.',
  lgBrightTitle: 'Brightness',
  lgBrightDesc: 'Overall lightness of the glass.',
  lgRhTitle: 'Refraction height',
  lgRhDesc: 'Width of the edge refraction band (refractionHeight in the reference library).',
  lgRaTitle: 'Refraction amount',
  lgRaDesc: 'How far the edge pushes the backdrop (refractionAmount in the reference library).',
  lgDispTitle: 'Dispersion',
  lgDispDesc: 'Red/blue channel split (chromaticAberration in the reference library).',
  lgDepthTitle: 'Depth effect',
  lgDepthDesc: 'Inner bottom shadow that suggests glass thickness.',
  lgRimTitle: 'Specular rim',
  lgRimDesc: 'Strength of the bright edge highlight.',
  lgSheenTitle: 'Sheen',
  lgSheenDesc: 'Strength of the moving liquid highlight.',
  lgSpeedTitle: 'Sheen speed',
  lgSpeedDesc: 'Seconds per sheen cycle; smaller is faster.',
  lgRadiusTitle: 'Corner radius',
  lgRadiusDesc: 'Corner radius of the dialog, menu and composer glass; 24px is close to stock.',
  lgShadowTitle: 'Drop shadow',
  lgShadowDesc: 'Strength of the shadow cast on the backdrop.',
  lgSaveFailed: 'A value was not written to the settings. Please try again.',
  holdToConfirm: 'Hold for about 0.6 s to confirm; release early to cancel',
  holdDeletePreset: 'Hold for about 0.6 s to delete this preset; release early to cancel',
  lgGroupMaterial: 'Material',
  lgGroupEdge: 'Edge',
  lgGroupLight: 'Light',
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The appearance section copy. */
    appearance: AppearanceKey
    /** The registered (collision-free) namespace string. */
    'ui-custom.appearance': AppearanceKey
  }
}
