/** Locale dictionaries for the appearance settings section (液态玻璃 + 配色与字体 + 动效). */

/** Dictionary namespace owned by the appearance surface. */
export const APPEARANCE_NS = 'ui-custom.appearance'

/** Copy owned by the liquid-glass card (rendered inside the appearance page). */
export type LiquidGlassKey =
  | 'lgTitle' | 'lgIntro' | 'lgToggleTitle' | 'lgToggleDesc'
  | 'lgMaterialTitle' | 'lgMaterialDesc' | 'lgMaterialLiquid' | 'lgMaterialFrosted' | 'lgMaterialHybrid'
  | 'lgTransparencyTitle' | 'lgTransparencyDesc' | 'lgTransparencySolid' | 'lgTransparencyClear'
  | 'lgAdvanced'
  | 'lgBlurTitle' | 'lgBlurDesc' | 'lgRefractionTitle' | 'lgRefractionDesc'
  | 'lgRadiusTitle' | 'lgRadiusDesc' | 'lgShadowTitle' | 'lgShadowDesc'
  | 'lgSurfacesTitle' | 'lgSurfacesDesc'
  | 'lgSurface_dialog' | 'lgSurface_menu' | 'lgSurface_composer' | 'lgSurface_sidebar' | 'lgSurface_header'

/** All appearance copy keys. */
export type AppearanceKey =
  | 'nav' | 'title' | 'intro' | 'reset' | 'resetConfirm' | 'writeFailed'
  | 'paletteTitle' | 'accent' | 'accentCustom'
  | 'fontPreset' | 'fontPresetHint' | 'fontCustom'
  | 'fontScale' | 'fontScaleHint'
  | 'motionTitle' | 'motionIntro' | 'motionToggleTitle' | 'motionToggleDesc'
  | 'motionStyleTitle' | 'motionStandard' | 'motionSoft' | 'motionVivid'
  | 'motionStandardDesc' | 'motionSoftDesc' | 'motionVividDesc'
  | 'preset.ink-teal.name' | 'preset.ink-blue.name' | 'preset.dusty-rose.name'
  | 'preset.apricot-gold.name' | 'preset.mist-gray.name' | 'preset.ink-violet.name'
  | 'font.default.name' | 'font.default.desc'
  | 'font.harmony.name' | 'font.harmony.desc'
  | 'font.misans.name' | 'font.misans.desc'
  | 'font.lxgw.name' | 'font.lxgw.desc'
  | 'font.source-han.name' | 'font.source-han.desc'
  | LiquidGlassKey

/** Simplified Chinese copy. */
export const zh: Record<AppearanceKey, string> = {
  nav: '外观',
  title: '外观',
  intro: '液态玻璃、配色、字体与动效，改动即时生效并自动保存。',
  reset: '恢复默认外观',
  resetConfirm: '再次点击确认恢复',
  writeFailed: '有改动未能写入设置，已还原，请重试。',

  paletteTitle: '配色与字体',
  accent: '强调色',
  accentCustom: '自定义颜色',

  fontPreset: '字体搭配',
  fontPresetHint: '同时切换界面字体与代码字体。',
  fontCustom: '自定义',
  fontScale: '字号缩放',
  fontScaleHint: '整体界面缩放，1.00 为原始大小。',

  motionTitle: '动效',
  motionIntro: '控制对话、侧栏、新建对话与设置面板的入场方式。',
  motionToggleTitle: '界面动效',
  motionToggleDesc: '关闭后界面元素直接出现。',
  motionStyleTitle: '动效风格',
  motionStandard: '标准',
  motionSoft: '轻柔',
  motionVivid: '灵动',
  motionStandardDesc: '上浮淡入与侧栏滑入，自然均衡。',
  motionSoftDesc: '只保留轻微淡入，安静克制。',
  motionVividDesc: '上浮放大与层叠出现，明快活泼。',

  'preset.ink-teal.name': '黛青',
  'preset.ink-blue.name': '黛蓝',
  'preset.dusty-rose.name': '藕荷',
  'preset.apricot-gold.name': '杏金',
  'preset.mist-gray.name': '雾灰',
  'preset.ink-violet.name': '墨紫',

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

  lgTitle: '液态玻璃',
  lgIntro: '把界面换成玻璃材质：可选液态、磨砂或混合，并调节透明度。',
  lgToggleTitle: '启用液态玻璃',
  lgToggleDesc: '关闭后恢复系统原本的界面。',
  lgMaterialTitle: '玻璃材质',
  lgMaterialDesc: '液态通透带边缘折射；磨砂柔和细腻；混合在磨砂上多一层亮边。',
  lgMaterialLiquid: '液态',
  lgMaterialFrosted: '磨砂',
  lgMaterialHybrid: '混合',
  lgTransparencyTitle: '透明度',
  lgTransparencyDesc: '越高，玻璃后的界面内容越明显。',
  lgTransparencySolid: '更实',
  lgTransparencyClear: '更透',
  lgAdvanced: '高级调节',
  lgBlurTitle: '模糊',
  lgBlurDesc: '背景虚化的半径。',
  lgRefractionTitle: '折射',
  lgRefractionDesc: '边缘折射的强度。',
  lgRadiusTitle: '圆角',
  lgRadiusDesc: '弹窗、菜单与输入框的圆角。',
  lgShadowTitle: '投影',
  lgShadowDesc: '玻璃表面的投影强度。',
  lgSurfacesTitle: '应用范围',
  lgSurfacesDesc: '选择使用液态玻璃的界面。',
  lgSurface_dialog: '弹窗',
  lgSurface_menu: '菜单',
  lgSurface_composer: '输入框',
  lgSurface_sidebar: '侧边栏',
  lgSurface_header: '顶栏',
}

/** English copy. */
export const en: Record<AppearanceKey, string> = {
  nav: 'Appearance',
  title: 'Appearance',
  intro: 'Liquid glass, accent color, fonts and motion — changes apply live and save automatically.',
  reset: 'Reset appearance',
  resetConfirm: 'Click again to confirm',
  writeFailed: 'A change could not be saved and was reverted. Please try again.',

  paletteTitle: 'Color & typography',
  accent: 'Accent color',
  accentCustom: 'Custom color',

  fontPreset: 'Font pairing',
  fontPresetHint: 'Switches the interface and code fonts together.',
  fontCustom: 'Custom',
  fontScale: 'Font scale',
  fontScaleHint: 'Scales the whole interface; 1.00 is the original size.',

  motionTitle: 'Motion',
  motionIntro: 'Controls how conversations, the sidebar, new chats and the settings panel enter.',
  motionToggleTitle: 'Interface motion',
  motionToggleDesc: 'Off: interface elements appear immediately.',
  motionStyleTitle: 'Motion style',
  motionStandard: 'Standard',
  motionSoft: 'Soft',
  motionVivid: 'Vivid',
  motionStandardDesc: 'Fade-up rows and a sliding sidebar — natural and balanced.',
  motionSoftDesc: 'Barely-there fades only — quiet and restrained.',
  motionVividDesc: 'Rise & scale with a livelier cascade.',

  'preset.ink-teal.name': 'Teal',
  'preset.ink-blue.name': 'Ink blue',
  'preset.dusty-rose.name': 'Dusty rose',
  'preset.apricot-gold.name': 'Apricot gold',
  'preset.mist-gray.name': 'Mist gray',
  'preset.ink-violet.name': 'Ink violet',

  'font.default.name': 'Default',
  'font.default.desc': 'Follows the system and theme fonts.',
  'font.harmony.name': 'HarmonyOS',
  'font.harmony.desc': 'HarmonyOS Sans UI + HarmonyOS Mono code.',
  'font.misans.name': 'MiSans',
  'font.misans.desc': 'MiSans UI + JetBrains Mono code.',
  'font.lxgw.name': 'LXGW WenKai',
  'font.lxgw.desc': 'LXGW WenKai UI + LXGW WenKai Mono code.',
  'font.source-han.name': 'Source Han',
  'font.source-han.desc': 'Source Han Sans (Noto Sans SC) UI + Fira Code.',

  lgTitle: 'Liquid glass',
  lgIntro: 'Turns the interface surfaces into glass — pick liquid, frosted or hybrid and adjust transparency.',
  lgToggleTitle: 'Enable liquid glass',
  lgToggleDesc: 'Off restores the stock interface.',
  lgMaterialTitle: 'Glass material',
  lgMaterialDesc: 'Liquid is clear with an edge lens; frosted is soft and milky; hybrid adds a brighter rim.',
  lgMaterialLiquid: 'Liquid',
  lgMaterialFrosted: 'Frosted',
  lgMaterialHybrid: 'Hybrid',
  lgTransparencyTitle: 'Transparency',
  lgTransparencyDesc: 'Higher values let more of the content behind the glass show through.',
  lgTransparencySolid: 'Solid',
  lgTransparencyClear: 'Clear',
  lgAdvanced: 'Advanced',
  lgBlurTitle: 'Blur',
  lgBlurDesc: 'How much the backdrop is blurred.',
  lgRefractionTitle: 'Refraction',
  lgRefractionDesc: 'Strength of the edge lens.',
  lgRadiusTitle: 'Corner radius',
  lgRadiusDesc: 'Rounding of dialogs, menus and the composer.',
  lgShadowTitle: 'Shadow',
  lgShadowDesc: 'Shadow strength under glass surfaces.',
  lgSurfacesTitle: 'Surfaces',
  lgSurfacesDesc: 'Which surfaces use liquid glass.',
  lgSurface_dialog: 'Dialogs',
  lgSurface_menu: 'Menus',
  lgSurface_composer: 'Composer',
  lgSurface_sidebar: 'Sidebar',
  lgSurface_header: 'Header',
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The appearance section copy. */
    appearance: AppearanceKey
    /** The registered (collision-free) namespace string. */
    'ui-custom.appearance': AppearanceKey
  }
}
