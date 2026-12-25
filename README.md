# DSH LiquidGlass UI · v1.44.0

DSH Web 客户端的纯前端外观与效率插件：只保留一种「液态玻璃」材质，强调色、字体与动效即时生效，附带同源玻璃控件、可自定义快捷键、用量统计、历史条、用户消息 Markdown 渲染与插件市场。全部改动通过 settings 命名空间与 `--dsu-*` 变量完成，**零 shell 源码改动**。

<div align="center">

[![Awesome DSH Plugin](https://beancookie.github.io/awesome-dsh-plugin/badge.svg)](https://beancookie.github.io/awesome-dsh-plugin)

[**中文**](#中文) · [**English**](#english)

</div>

---

## 中文

### 简介

插件由七个**相互独立**的功能模块组成：`appearance`（外观）、`shortcuts`（快捷键）、`usage`（用量）、`history`（历史条）、`markdown`（用户消息 Markdown）、`marketplace`（插件市场）、`motion`（动效引擎）。可在插件配置里用 `features` 白名单选择要安装的功能：

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage]   # 只安装外观 + 快捷键 + 用量
```

`features` 缺省或为空时七个功能全部启用；未列出的功能不会注册设置页、设置行或 DOM 效果。

**默认状态**（未做任何配置时，界面与原生一致）：

| 模块 | 默认 |
| --- | --- |
| 外观 | 中性：默认强调色与字体，液态玻璃关闭 |
| 快捷键 | 发送 `Enter`、换行 `Shift+Enter`；其余动作未绑定 |
| 用量 | 设置页可用；浮层快捷键未绑定 |
| 历史条 | 关闭（`historyPosition: 'off'`） |
| Markdown | 关闭（`renderUserMarkdown: false`） |
| 插件市场 | 设置页可用；读取默认清单源，GitHub 发现关闭 |
| 动效 | 开启（标准档：对话 / 侧栏 / 选中框 / 新建对话 / 设置面板） |

### 更新日志

#### v1.44.0

- **新增「玻璃材质」三档**：设置 → 外观 → 液态玻璃新增「玻璃材质」分段选择——**磨砂**（柔化背景的奶白磨砂）、**液态**（默认，原有的边缘折射玻璃）、**混合**（磨砂底 + 更亮的镜面边）。三档取自 LiquidGlass-Vue v0.8.0 的 `FROSTED` / `HYBRID` 配方（`faceOf`），换算成同一套 CSS 变量：磨砂把模糊 ×5、填充 ×2.4、饱和 1.2、镜面 0.42、面高光 ×1.8；混合为 ×4.5 / ×2.2 / 1.3 / 0.95 / ×1.5；磨砂与混合的边缘折射收到 30%。新增 `liquidGlassMaterial` 字段（`liquid` / `frosted` / `hybrid`，默认 `liquid`）。
- **「通透度」改名「透明度」**：滑杆语义不变（`liquidGlassBase` 0–100）。

#### v1.43.2

- **修复点击时背景模糊消失**：按压光斑（`.dsu-lg-glow`）原先在 `<body>` 上用 `mix-blend-mode: screen` 叠加；Chromium 152 下这层混合层会让同屏弹窗的 `backdrop-filter` 失效，于是每次点击玻璃表面内的按钮（设置导航、菜单项等），光斑存在的约 0.6 秒里背景会突然变清晰。光斑改为普通透明叠加的白色径向渐变，视觉不变，模糊全程保持。

#### v1.43.1

- **修复点击项目时背景模糊突变**：滚动降级只在真实滚动背景时生效（同一滚动目标在 120ms 内连续产生 `scroll` 事件）；滚动菜单 / 对话框 / 下拉列表自身内容，以及 `scrollIntoView` 这类单次程序化滚动，不再触发降级，菜单背景模糊与对话框折射保持稳定。

#### v1.43.0

- **外观页重构为三张卡片**：液态玻璃、配色与字体、动效。删除实时预览、一键预设画廊、背景 / 表面 / 质感区块、草稿 / 预览 / 保存模型、全屏 F2 预览与思考光球；所有改动即时生效并自动保存（滑杆 240ms 防抖，失败回滚并提示）。
- **只保留「液态玻璃」一种材质**：删除玻璃档位（`off` / `light` / `frosted` / `mica`）、WebGL 表面分叉、材质预设与 13 个参数；只留透明度 + 高级调节（模糊 / 折射 / 圆角 / 投影）与 5 个应用范围。透明度同时派生玻璃填充与表面不透明度。
- **动效并入外观页**：只留界面动效总开关 + 标准 / 轻柔 / 灵动三档；删除逐区动效开关、开关款式与思考光球展示。
- **保留 v1.42.x 的材质与性能修复**：DSH 0.3 宿主菜单材质统一、按压光斑、GlassSwap 逐字模糊换字、第三方浮层入场 rise、共享 DOM 轮询器、位移图 LRU 缓存与外观滑杆预览快路径；「恢复默认外观」改为两段式点击确认。
- **旧配置兼容**：旧外观 / 材质 / 动效键仍可读取，但不再产生效果。
- **升级提示**：本插件早期包名为 `@linrx-223/dsh-messy-ui`。若 profile 里仍装着旧包名，请先卸载旧插件再安装 `@linrx-223/dsh-LiquidGlass-ui` 并重启 DSH，否则插件市场更新时会同时留下新旧两个包（两张插件卡片、两条 `ui-custom` 配置与重复 loader name 警告）。

#### v1.42.1

- **DSH 0.3 材质统一**：接管 `MenuSurface`（账号菜单、模型 / 命令 / 下拉菜单等）并隐藏其内层宿主 `.material`，修复「实心灰面板 + 玻璃外圈」以及搜索菜单内层 `role=menu` 重复套壳；自动识别其余使用宿主 `--dsw-specific-menu` + `blur(40px) saturate(150%)` 材质的表面（Todo / 队列 / 目标 / Worktree 停靠卡、时间线 dock、Cordis 面板、日程目录、HoverCard 预览及第三方浮层），统一为插件菜单层玻璃。

#### v1.42.0

- **性能**：材质滑杆拖动走快路径（只写变化的 CSS 变量）；浮层 / 透镜扫描按帧合并；位移图 LRU 缓存；`applyConfig` 去重写入；5 个 DOM 增强器合并为 1 个共享轮询器（后台暂停）。
- **同款动效**：按压光斑（弹窗 / 菜单 / 输入区控件按压处亮起柔光，菜单项为轻量选择光）、GlassSwap 逐字模糊换字（玻璃下拉触发器、发送键三态标签）、第三方浮层入场 rise 一次性动画。

#### v1.41.3

- 玻璃复选框皮肤不再作用到对话记录里的 Markdown 任务清单；设置、费用页、弹窗等处的 GlassCheckbox 玻璃复选框保持不变。

### 功能模块一览

| 模块 | 设置位置 | 内容 |
| --- | --- | --- |
| `appearance` | 设置 → 外观 | 液态玻璃、配色与字体、动效三张卡片 |
| `shortcuts` | 设置 → 快捷键 | 新建对话、切换模型、切换思考强度、发送 / 换行手势、用量面板、默认工作区、模型直达 |
| `usage` | 设置 → 用量；任意界面浮层 | 时间窗口与模型筛选、KPI、用量趋势、会话排行 |
| `history` | 设置 → 通用设置；对话边缘 | 浮动历史条位置 / 条数、点击跳转、悬挂回合 |
| `markdown` | 设置 → 通用设置；用户消息 | 用户与插话消息的 Markdown 渲染 |
| `marketplace` | 设置 → 内置插件 → 插件市场 | 第三方插件清单、GitHub 发现、一键安装 YAML |
| `motion` | 设置 → 外观 · 动效卡片 | 对话 / 侧栏 / 选中框 / 新建对话 / 设置面板动效，总开关 + 三档风格 |

### 安装

方式一（推荐）：通过 DSH 插件中心或命令行安装：

```bash
dsh plugin --profile web add git+https://github.com/linrx-223/dsh-LiquidGlass-ui.git
```

方式二：手动在 Web profile 的补丁层加入浏览器 roster 行 —— `~/.dsh/profiles/web/cordis.patch.yml`（或你 profile 中对应的 `dsh.client` roster）：

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    preset: 'ink-teal'        # 选择预设；下面任意字段会覆盖它
    liquidGlassEnabled: true
    liquidGlassBase: 30
```

然后重启 `dsh web`。产物（`lib/`）随仓库分发，安装时无需构建。

> 若安装报 `pnpm: Command failed ... git ls-remote`，多为网络到 GitHub 不稳定，重试或配置代理即可；若提示需要 `allowBuilds`，按提示把对应键加入 `~/.dsh/profiles/web/pnpm-workspace.yaml` 后重跑安装命令。

> **从旧包名升级**：本插件早期以 `@linrx-223/dsh-messy-ui` 发布。若你的 profile 里仍装着这个旧包，请先在「插件」页卸载它（或从 `package.json` 与 `cordis.patch.yml` 中移除旧条目），再安装 `@linrx-223/dsh-LiquidGlass-ui` 并重启 DSH。否则插件市场更新时会同时留下新旧两个包，出现两张插件卡片、两条 `ui-custom` 配置和重复 loader name 警告。

---

### 外观（设置 → 外观）

外观页只有三张卡片，改动即时生效并自动保存（滑杆按 240ms 防抖落盘），没有草稿 / 预览 / 保存步骤：

1. **液态玻璃**——总开关、透明度主滑杆、高级调节（模糊 / 折射 / 圆角 / 投影）与应用范围；
2. **配色与字体**——强调色、字体搭配、字号缩放；
3. **动效**——界面动效总开关与标准 / 轻柔 / 灵动三档。

页脚「恢复默认外观」需要再点一次确认（3 秒内有效），会把强调色、字体、字号与全部液态玻璃字段 unset 回默认（液态玻璃回到关闭）；动效保持自己的开关。

#### 液态玻璃

液态玻璃是插件里唯一的材质体系（液态 / 磨砂 / 混合三档），渲染走同一条 CSS / SVG 路径：`backdrop-filter` 模糊与饱和 + 基于圆角 SDF 的 SVG 位移透镜（弹窗、输入框、侧边栏、顶栏）+ 1px 镜面高光 + 底部深度阴影。背景保持原版深色，材质不绘制壁纸。

- **启用液态玻璃**：总开关，默认关闭；关闭即恢复原样。
- **玻璃材质**（`liquidGlassMaterial`，默认 `liquid`）：`frosted` 磨砂（柔和奶白）、`liquid` 液态（默认，边缘折射玻璃）、`hybrid` 混合（磨砂 + 更亮镜面边）。磨砂 / 混合的模糊、填充更重，边缘折射降到 30%。
- **透明度**（`liquidGlassBase`，0–100）：唯一的透明度滑杆。它同时派生玻璃本体的填充浓度与各表面的不透明度：

| 透明度 | 玻璃填充 | 表面不透明度 |
| --- | --- | --- |
| 0（更实） | 0.10 | 100% |
| 50 | 0.075 | 55% |
| 100（更透） | 0.05 | 10% |

- **高级调节**（默认收起）：

| 键 | 范围 | 默认 | 含义 |
| --- | --- | --- | --- |
| `liquidGlassBlur` | 0–30 | 2 | 背景虚化半径 |
| `liquidGlassRefractionAmount` | 0–40 | 24 | 边缘折射强度（折射带宽度取一半，0 = 关闭透镜） |
| `liquidGlassRadius` | 8–32 | 24 | 弹窗 / 菜单 / 输入框 / 侧边栏的玻璃圆角 |
| `liquidGlassShadow` | 0–100 | 60 | 玻璃表面投影强度 |

- **应用范围**（默认开启弹窗 / 菜单 / 输入框）：

| 键 | 默认 | 界面 |
| --- | --- | --- |
| `liquidGlassSurfaceDialog` | 开 | 弹窗（`[role=dialog]` 与自动采纳的第三方浮层） |
| `liquidGlassSurfaceMenu` | 开 | 菜单（`[role=menu]` 与 DSH 0.3 宿主菜单材质表面） |
| `liquidGlassSurfaceComposer` | 开 | 输入框（会话输入区卡片） |
| `liquidGlassSurfaceSidebar` | 关 | 侧边栏 |
| `liquidGlassSurfaceHeader` | 关 | 顶栏 |

补充说明：

- **菜单与宿主材质表面**不做边缘透镜，并保留 58% 的填充下限，避免把后方的强调色滑杆折成一条蓝边、保证文字可读；DSH 0.3 的 `MenuSurface` 内层 `.material` 会被隐藏，其余宿主 `blur(40px) saturate(150%)` 表面自动并入菜单层材质。
- **侧边栏**的材质画在 `::before` 层而不是元素本身：元素上的 `backdrop-filter` 会成为 `position: fixed` 子元素的包含块，把折叠按钮顶进品牌行。
- **第三方弹窗**：自动识别 `role=dialog` / `aria-modal` / 原生 `<dialog>` 浮层，按弹窗表面处理并透明化内层实底板块；新采纳的浮层播一次入场 rise。
- **交互反馈**：弹窗 / 菜单 / 输入区内的按钮按压时出现柔光；玻璃下拉触发器与发送键标签变化时逐字模糊换字。
- 旧版材质档位、WebGL 表面分叉、材质预设与其余参数（`glass`、`wallpaperBlur`、`liquidGlassFill`、`liquidGlassSaturate`、`liquidGlassBrightness`、`liquidGlassRefractionHeight`、`liquidGlassDispersion`、`liquidGlassRim`、`liquidGlassSheen`、`liquidGlassSheenSpeed`、`liquidGlassDepth`、`liquidGlassSurfaceCode` 等）不再生效；旧配置仍可加载，会被忽略。

#### 配色与字体

- **强调色**：六枚预设色点 + 自定义取色器，整套 deepseek 色阶由它派生。

| id | 名称 | 强调色 |
| --- | --- | --- |
| `ink-teal` | 黛青 | `#1e8f7e` |
| `ink-blue` | 黛蓝 | `#3f63d8` |
| `dusty-rose` | 藕荷 | `#c2788f` |
| `apricot-gold` | 杏金 | `#c0863c` |
| `mist-gray` | 雾灰 | `#64728e` |
| `ink-violet` | 墨紫 | `#8268c4` |

- **字体搭配**：同时切换界面字体与代码字体；选「自定义」可手改字体栈（未安装的字体自动回退到下一项）。

| id | 名称 | 界面字体 | 代码字体 |
| --- | --- | --- | --- |
| `default` | 默认 | 跟随系统 / 主题 | 跟随系统 / 主题 |
| `harmony` | 鸿蒙 | HarmonyOS Sans SC | HarmonyOS Sans Mono |
| `misans` | 米思 | MiSans | JetBrains Mono |
| `lxgw` | 文楷 | 霞鹜文楷 | LXGW WenKai Mono |
| `source-han` | 思源 | 思源黑体 / Noto Sans SC | Fira Code |

- **字号缩放**：0.9–1.1，步进 0.05（×1.00 = 原生大小）。

#### 动效

- **界面动效**：总开关；关闭后对话、侧栏、选中框、新建对话与设置面板都不再播放入场动效。
- **动效风格**（三档，一键套用整套组合）：

| id | 名称 | 对话 | 侧栏 | 选中框 | 新建对话 | 设置面板 |
| --- | --- | --- | --- | --- | --- | --- |
| `standard` | 标准 | `fade-up` | `slide-left` | 开 | `reveal` | 开 |
| `soft` | 轻柔 | `fade` | `fade` | 关 | `fade` | 关 |
| `vivid` | 灵动 | `rise-scale` | `slide-left` | 开 | `reveal` | 开 |

- **对话入场**：载入或切换对话时消息逐行错峰出现，每次切换都会重放。
- **侧边栏**：会话树整树载入时逐项层叠出现，展开工作区时行项浮现。
- **选中框**：切换对话时当前会话行描出常驻选中框。
- **新建对话**：欢迎界面与输入区柔和入场。
- **设置面板**：打开时从左下角向中间扩张、关闭反向收缩，切换标签时高亮与内容淡入。
- 所有动效尊重系统「减弱动态效果」（`prefers-reduced-motion`），开启时自动降级为短暂淡入。

#### 外观配置项

所有字段均可选；显式值覆盖预设（合并顺序 `DEFAULTS ← 预设 ← 配置`），数值统一钳制。

| 键 | 类型 | 默认值 | 页面位置 | 含义 |
| --- | --- | --- | --- | --- |
| `preset` | string | `''` | 仅配置 | 预设 id（只提供强调色）；`''` = 不使用预设 |
| `accent` | string | `#4176e6` | 配色与字体 | 强调色，整套色阶由它派生 |
| `fontFamily` | string | `''` | 配色与字体 | 界面字体栈；空 = 主题默认 |
| `codeFontFamily` | string | `''` | 配色与字体 | 代码字体栈；空 = 主题默认 |
| `fontScale` | number 0.9–1.1 | `1` | 配色与字体 | 整界面字号缩放，步进 0.05 |
| `liquidGlassEnabled` | boolean | `false` | 液态玻璃 | 材质总开关 |
| `liquidGlassMaterial` | enum | `liquid` | 液态玻璃 | 玻璃材质：`liquid` 液态 / `frosted` 磨砂 / `hybrid` 混合 |
| `liquidGlassBase` | number 0–100 | `0` | 液态玻璃 | 透明度 |
| `liquidGlassBlur` | number 0–30 | `2` | 液态玻璃 · 高级 | 背景虚化半径 |
| `liquidGlassRefractionAmount` | number 0–40 | `24` | 液态玻璃 · 高级 | 边缘折射强度 |
| `liquidGlassRadius` | number 8–32 | `24` | 液态玻璃 · 高级 | 玻璃圆角 |
| `liquidGlassShadow` | number 0–100 | `60` | 液态玻璃 · 高级 | 投影强度 |
| `liquidGlassSurfaceDialog` | boolean | `true` | 液态玻璃 | 弹窗 |
| `liquidGlassSurfaceMenu` | boolean | `true` | 液态玻璃 | 菜单 |
| `liquidGlassSurfaceComposer` | boolean | `true` | 液态玻璃 | 输入框 |
| `liquidGlassSurfaceSidebar` | boolean | `false` | 液态玻璃 | 侧边栏 |
| `liquidGlassSurfaceHeader` | boolean | `false` | 液态玻璃 | 顶栏 |
| `motionEnabled` | boolean | `true` | 动效 | 界面动效总开关 |
| `motionStyle` | enum | `fade-up` | 动效（由风格写入） | `fade-up` / `fade` / `rise-scale` / `slide-in` / `blur-in` / `scale-in` |
| `sidebarMotionStyle` | enum | `slide-left` | 动效（由风格写入） | `slide-left` / `fade` / `expand` / `slide-down` |
| `sidebarMotionEnabled` | boolean | `true` | 动效（由风格写入） | 侧栏动效 |
| `selectionMotionEnabled` | boolean | `true` | 动效（由风格写入） | 选中框动效 |
| `newChatMotionEnabled` | boolean | `true` | 动效（由风格写入） | 新建对话动效 |
| `newChatMotionStyle` | enum | `reveal` | 动效（由风格写入） | `reveal` / `fade` / `bloom` / `zoom` |
| `settingsMotionEnabled` | boolean | `true` | 动效（由风格写入） | 设置面板动效 |
| `customCss` | string | `''` | 仅配置 | 原样追加的自定义 CSS（逃生舱） |
| `customVars` | object | `{}` | 仅配置 | 额外写到 `<html>` 的 CSS 自定义属性（逃生舱） |

完整示例：

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage, history, markdown, motion, marketplace]
    preset: 'ink-teal'
    accent: '#1e8f7e'
    liquidGlassEnabled: true
    liquidGlassBase: 30
    liquidGlassSurfaceSidebar: true
    customCss: |
      .some-hashed-class { border-radius: 16px; }
    customVars:
      '--my-accent-soft': 'rgb(255 127 178 / 0.3)'
```

旧版外观键（`wallpaper`、`wallpaperBlur`、`gradient`、`darkScrim`、`glass`、各 `*Opacity`、`autoAccent`、`darkAccent`、`wallpaperTone`、`cornerRadius`、`surfaceShadow`、`focusGlow`、`scrollbarAccent`、`vignette`、`myPresets`、`switchStyle`、`thinkingOrbEnabled` 等）仍可留在配置里，但不再产生效果；旧动效预设 id（`fluid` / `elegant` / `minimal`）同样不再识别。

---

### 快捷键（设置 → 快捷键）

![快捷键页：录制的动作、默认工作区与模型直达](assets/shortcuts.png)

提供可自定义的键位绑定。草稿先暂存，点 `保存` 才写入 `ui-custom` settings 并立即生效，**无需重启**；每行的「恢复默认」丢弃该行未保存的改动、回到当前已保存值，保存后空值会 unset（重新继承 loader 配置）。

| 动作 | 默认 | 作用 |
| --- | --- | --- |
| `newConversation` | 未绑定 | 新建对话（与侧栏「新建会话」按钮一致） |
| `switchModel` | 未绑定 | 循环切换到会话目录中的下一个模型（循环；新模型使用自身默认思考强度） |
| `cycleThinking` | 未绑定 | 循环切换当前模型已声明的思考强度（按目录顺序，循环；无强度档位的模型不动） |
| `sendMessage` | `Enter` | 输入框发送手势 |
| `newline` | `Shift+Enter` | 输入框换行手势 |
| `usagePanel` | 未绑定 | 呼出应用用量面板（例如设为 `Mod+Alt+U`；仅在 `usage` 功能挂载时生效） |
| `defaultWorkspace` | 未指定 | `newConversation` 打开的目标工作区（空 = 当前 / 最近） |
| `modelShortcuts` | `[]` | 一对一模型直达：每个组合键跳到指定 `provider` / `model` |

**组合键语法**：`Mod+Alt+Shift+<key>`。`Mod` 匹配 Ctrl 或 Meta（Mac 的 Command）；也可以写 `Cmd` / `Ctrl` / `Meta` / `Super` / `Win`。`<key>` 可以是单个字母 / 数字，或命名键（`space`、`enter`、`esc`、`tab`、`backspace`、`delete`、`up` / `down` / `left` / `right`、`home`、`end`、`pageup`、`pagedown`、`insert`、`f1`–`f24`）。只有修饰键、或两个非修饰键的组合视为无效（禁用该动作）。

- 不带 `Mod` 的组合键在输入框 / 文本域 / 可编辑区域聚焦时不会触发，避免劫持正常打字；带 `Mod` 的组合键仍会触发。
- 发送 / 换行是输入框手势重映射：默认 Enter 发送、Shift+Enter 换行；改绑后插件在捕获阶段拦截 Enter，发送优先于换行；输入法组合（IME）中的 Enter 不会被改写。
- 模型动作走与内置模型选择器相同的 `session.models` / `session.selectModel` RPC，输入区的模型显示会自动同步；被寻址的子代理会话会被跳过（与 UI 一致）。
- 模型快捷键的目标模型来自**当前会话的模型目录**；没有会话 / 目录不可用时，页面会提示无法选择目标模型。

示例：

```yaml
config:
  shortcuts:
    newConversation: 'Mod+Alt+N'
    switchModel: 'Mod+Alt+M'
    cycleThinking: 'Mod+Alt+T'
    usagePanel: 'Mod+Alt+U'
    defaultWorkspace: 'ws_123'
    modelShortcuts:
      - combo: 'Mod+Alt+1'
        provider: 'aliyun'
        model: 'deepseek-v4.1-flash-1017'
```

习惯 Enter 换行？把发送改为 `Mod+Enter`、换行改为 `Enter` 即可（两个手势同时命中时发送优先）：

```yaml
config:
  shortcuts:
    sendMessage: 'Mod+Enter'
    newline: 'Enter'
```

---

### 用量（设置 → 用量）

![用量页：时间范围、KPI、趋势与会话排行](assets/usage.png)

用量页从各会话的用量投影（`token-meter` + `session-stats`）**纯客户端聚合**，不额外发 RPC。支持：

- **时间窗口**：近一年 / 近一月 / 近一周（默认）/ 近三天；
- **模型筛选**：全部模型，或某个 `provider / model`（该窗口内没有该模型数据的会话不参与排行）；
- **KPI**：总 Token、输入 Token（另显示缓存写入）、输出 Token、缓存命中（含命中率）、使用时长（模型时间 + 工具时间）、会话数（含执行步数）；
- **用量趋势**：按窗口分桶的柱状图；
- **会话用量排行**：当前窗口内 Token 总量前 5 的会话。

面板也可通过快捷键在任何界面呼出（默认未绑定，可在快捷键页设置，例如 `Mod+Alt+U`）；浮层支持 Esc / 点击遮罩关闭，并有焦点陷阱。

---

### 历史条与通用设置（设置 → 通用设置）

![通用设置：历史条位置 / 条数、Markdown 渲染](assets/general-settings.png)

**历史条位置 / 历史记录条数**

| 键 | 选项 | 默认 | 说明 |
| --- | --- | --- | --- |
| `historyPosition` | `left` / `right` / `off` | `off` | 侧边历史条的位置；`off` 隐藏 |
| `historyLimit` | 5 / 10 / 20 / 全部 | 10 | 显示最近多少条；「全部」= 0 |

- 历史条是浮动在对话边缘的**波纹条**：悬停时当前条拉长、邻近条收窄成波峰；悬停显示气泡（该段问题摘要 + 相对时间）；点击平滑跳转到对应消息；当前阅读位置有一条淡淡的强调色。
- 左侧历史条会跟随侧边栏实际宽度（拖拽 / 折叠后重新锚定）；右侧锚定对话右边缘。
- 会话很长时会向后分页加载，最多画约 120 条（再多的条会变成亚像素宽度、无法单独点击）；空会话不渲染。
- **悬挂**：在消息操作行（复制 / 分支之间）可把某段对话悬挂到历史条上。被悬挂的回合忽略条数限制、始终显示，并带强调色边框；按会话存储在 `pinnedTurns`。历史条关闭时，悬挂按钮隐藏。

**用户消息 Markdown 渲染**（`renderUserMarkdown`，默认关闭）

- 开启后你发送的消息（以及插话 / steering 消息）按 Markdown 渲染：标题、列表、代码块、`@子代理` / `@技能` 引用、图片等。
- 关闭时与原生纯文本外观一致。
- 图片有 alt 与加载失败提示；不会影响助手消息的渲染。

---

### 插件市场（设置 → 内置插件 → 插件市场）

插件市场只列出**第三方** DSH 插件（DeepSeek 内置包已在 roster 中，不在此列出）。条目按以下顺序合并，同一个 id 以先出现者为准：

1. 配置的 `marketplaceUrl`：原始 JSON 清单 URL，可多个（逗号或换行分隔）；留空使用默认清单源；
2. 配置的 GitHub 仓库地址：自动探测 `main` / `master` 分支上的 `marketplace.json`；都没有时读取仓库元数据（名称、描述、`package.json`）生成条目；
3. GitHub 自动发现：搜索带 `dsh-plugin` topic、且仓库名以 `dsh-` 开头的仓库，按星标排序后追加。

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `marketplaceUrl` | 默认清单源 | 清单 URL 与 / 或 GitHub 仓库地址，逗号或换行分隔 |
| `discoverGitHub` | `false` | 是否开启 GitHub 自动发现 |
| `discoverSort` | `stars` | 发现结果排序：`stars`（星标）/ `date`（发布日期） |
| `discoverLimit` | `30` | 发现条目上限（1–100，页面提供 10 / 20 / 30 / 50 四档） |

市场页提供刷新、来源与总数、错误明细（逐个来源显示网络 / HTTP / 清单格式错误）。点「安装」会把 `- insert:` YAML 复制到剪贴板，粘贴到 `~/.dsh/profiles/web/cordis.patch.yml` 即生效（该文件被实时监听，无需重启）。已安装的包（通过插件 inventory 判断）显示「已安装」，安装按钮禁用；「更多」菜单可打开 GitHub 仓库或复制 npm 包名。

---

### 兼容性与注意事项

- **DSH 0.2.2+ 宿主**：0.2.x 不再暴露 `settingsScope` 服务，插件自带 `settings-scope.ts`，通过 `remote.settings` 读写，并实现批量写入、unset、乐观更新与失败回滚。
- **DSH 0.1.2+ 客户端 bundle 兼容**：客户端 bundle 不 `require('@deepseek-ai/dsh-client-runtime/client')`；插件内置等价的 snapshot store（`snapshot-store.ts`），行为不变。
- profile 的 `cordis.patch.yml` 改动需要重启 `dsh web` 才生效；插件自己的设置页修改**实时生效**、无需重启。
- 主题覆盖整体由 `html[data-dsu-active='1']` 门控；配置完全中性时门控会被移除，界面与原生一致。
- 全局 UI 层（`global-ui.module.css`）只改表面属性（圆角、背景、inset 描边、阴影、过渡），不改高度 / 内边距，避免布局跳动；宿主类名用属性子串选择器（CSS Modules 会哈希裸类名）。
- 液态玻璃表面不要再加 `box-shadow`，会被材质规则覆盖；需要投影时调「投影」参数。
- 液态玻璃表面渲染走 CSS + SVG 位移透镜，不依赖 WebGL；WebGL 只用于玻璃控件（开关 / 滑杆 / 选择器 / 复选框）的绘制，不可用时控件回退为 CSS 外观。
- 旧的 `switchStyle`、`thinkingOrbEnabled` 与旧材质键仍可加载，但不再产生效果；玻璃开关是唯一款式。
- 插件市场依赖网络与清单源；默认源缺失或不可达时会显示可诊断的「清单加载失败」。

---

### 开发（自行构建）

```bash
pnpm install
pnpm build      # tsc 刷新 lib/types 声明 + tsdown 打包 lib/ 产物
pnpm test       # vitest：280 项测试（26 个测试文件）
pnpm typecheck  # tsc --noEmit（对公共 registry 的 @deepseek-ai/* 版本偏差可能报错）
```

- 构建已自包含（`tsdown.config.ts` 不引用仓库外文件）。`pnpm build` 允许 `tsc` 在公共 npm 的 `@deepseek-ai/*` 版本偏差下继续产出（rolldown 转译不做类型检查）；测试与产物回归是主要验收面。
- 客户端产物必须是**单文件** `lib/client.js`；出现动态 `import()` 生成的 `usage-overlay-*.js` 之类 chunk 时，插件加载器不会加载它们。
- CSS Module 构建保持 `minifyWhitespace + minifySyntax`，不要改回 `minify: true`，否则类名会压缩成 `e` / `i` 并跨文件碰撞。
- pnpm 的 `file:` 依赖是拷贝而不是软链：重建后把 `lib/client.js`、`lib/client.js.map`、`lib/index.js` 同步到 profile 的 `node_modules/@linrx-223/dsh-LiquidGlass-ui/lib/`。
- 外观页与动效卡片已改版，对应旧截图（实时预览、预设画廊、液态玻璃面板、动效页）已从仓库移除；快捷键 / 用量 / 通用设置截图沿用上一版构建（DSH 0.2.2 桌面端、深色主题、1280×822 视口、1.5× DPR）。

---

### 工作原理

- 浏览器半区先解析 `preset`（`presets.ts`），按 `DEFAULTS ← 预设 ← 配置` 合并并对每个字段做钳制（`config.ts`），再把 `--dsu-*` 自定义属性写到 `<html>`（`apply.ts`）。runner 会把 roster 行的 `config` 作为 `apply(ctx, config)` 的第二个参数传入。
- 样式表 `custom.module.css` 消费这些变量，用比主题表更高优先级的选择器在 `body` / `body[data-ds-dark-theme]` 上重新声明主题 token，插件总是赢得级联，且不修改任何插件或 shell 源码。
- 液态玻璃只有一条渲染路径：`liquid-glass.ts` 写 `--dsu-lg-*` 变量，并生成基于圆角矩形 SDF 的位移图交给 `feDisplacementMap` 做边缘折射；`custom.module.css` 在 `html[data-dsu-lg='1']` 下为各表面启用 `backdrop-filter` 模糊 / 饱和、镜面高光与深度阴影。透明度同时派生 `--dsu-lg-fill` 与 `--dsu-surface-alpha`。
- `host-material.ts` 识别宿主 `blur(40px) saturate(150%)` 菜单材质表面并标记为菜单层；`overlay-skin.ts` 自动采纳第三方浮层并按弹窗处理；按压光斑、GlassSwap 换字、浮层入场 rise 都在同一材质层内完成。
- 玻璃控件（`controls/glass/`）与全局 UI 层（`global-ui.module.css`）共同把参考站的玻璃语汇推广到整个壳层：开关、滑杆、输入框 / 搜索、下拉 / 选择器、按钮、卡片、徽标、分段控件、多选复选框与轻提示；控件尺寸统一适配 DSH 的 32px 标准高度。控件自身的透镜绘制使用 `liquid-glass/upstream/` 的 WebGL2 引擎（不可用时回退 CSS）。
- 设置作用域（`settings-scope.ts`）基于 `remote.settings` 做乐观写入：带 revision 校验、失败回滚、批量写入与 unset；旧版字段在进入显式层前被过滤。外观页的滑杆用 `useDebouncedWrites` 先改本地 draft 与 CSS 变量，240ms 防抖后写入 settings，失败时回滚并提示。
- DOM 增强器（清空按钮、发送键状态、复选框 / 选择器玻璃皮肤）共用 `poll.ts` 的 160ms 单轮询器，页面隐藏时暂停。
- 快捷键在 document 捕获阶段统一分发：标准动作先匹配，再匹配一对一模型快捷键；不带 `Mod` 的组合键在可编辑元素聚焦时跳过。输入框的发送 / 换行手势由 `composer.ts` 在 Enter 上重映射。
- 功能注册等待 settings 作用域的第一个快照（loader 配置异步到达），然后按 `features` 白名单注册各功能的字典、设置页、设置行与 DOM 效果。

### 目录结构

```
dsh-client-ui-custom/
├── src/
│   ├── index.ts                  # Host 半区：schemastery 配置 schema
│   ├── shared.ts                 # settings 契约、feature 白名单、动效预设
│   └── client/
│       ├── index.ts              # 浏览器入口：按 features 注册
│       ├── config.ts             # CustomThemeConfig、DEFAULTS、normalizeConfig
│       ├── presets.ts            # 六套强调色预设
│       ├── font-presets.ts       # 五套字体搭配
│       ├── apply.ts              # config → DOM（--dsu-*、customCss、customVars）
│       ├── custom.module.css     # 主题 token 覆盖
│       ├── global-ui.module.css  # 壳层全局玻璃重绘
│       ├── appearance/           # 外观页（液态玻璃 / 配色与字体 / 动效）与防抖写入
│       ├── liquid-glass/         # 液态玻璃材质（CSS + SVG 位移透镜）、宿主菜单接管、浮层 skin
│       │   └── upstream/         # 玻璃控件用 WebGL2 引擎与光学参数
│       ├── controls/glass/       # 玻璃控件套件
│       ├── glass-checkbox/       # 原生 checkbox 玻璃皮肤
│       ├── glass-select/         # 原生 select 玻璃皮肤
│       ├── settings/             # 快捷键页与设置行
│       ├── usage/                # 用量页与浮层
│       ├── history/              # 历史条与通用设置行
│       ├── pin/                  # 悬挂动作
│       ├── markdown/             # 用户消息 Markdown
│       ├── marketplace/          # 插件市场
│       ├── motion/               # 动效引擎
│       ├── poll.ts               # 共享 DOM 轮询器
│       └── …                     # composer / send-action / shortcuts / actions / settings-scope / snapshot-store
├── tests/                        # 280 项 vitest 测试（26 个文件）
├── assets/                       # README 截图
├── scripts/build.mjs             # tsc + tsdown 构建驱动
└── tsdown.config.ts              # 自包含打包配置
```

### 许可

MIT。视觉语言与部分算法参考以下 MIT 项目，上游文件保留其原始版权与许可声明：

- [LiquidGlass-Vue](https://github.com/TuDouPn/LiquidGlass-Vue)（玻璃控件与页面语汇）
- [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（WebGL2 玻璃控件引擎）
- [Kyant0/AndroidLiquidGlass](https://github.com/Kyant0/AndroidLiquidGlass)（液态玻璃视觉语言）
- Glisse / Glass HQ liquid-glass / Liquid Glass Studio（引擎中的部分光学与动效参数）

---

## English

### Overview

A pure front-end appearance and productivity plugin for the DSH web client: one liquid-glass material with adjustable transparency, accent color / fonts / motion that apply live, plus a matching glass control kit, customizable keyboard shortcuts, usage statistics, a floating history strip, user-message Markdown rendering, and a plugin marketplace. Everything is applied through the settings namespace and `--dsu-*` variables — **zero shell source edits**.

The plugin is composed of seven **independent** feature modules: `appearance`, `shortcuts`, `usage`, `history`, `markdown`, `marketplace`, and `motion`. Use the `features` whitelist in the plugin config to choose which to install:

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage]   # install only appearance + shortcuts + usage
```

When `features` is absent or empty, all seven features are enabled. An unlisted feature registers no settings page, rows, or DOM effects.

**Default state** (with no configuration, the UI stays stock):

| Module | Default |
| --- | --- |
| Appearance | Neutral: stock accent and fonts, liquid glass off |
| Shortcuts | Send `Enter`, newline `Shift+Enter`; every other action unbound |
| Usage | Settings page available; the overlay shortcut is unbound |
| History | Off (`historyPosition: 'off'`) |
| Markdown | Off (`renderUserMarkdown: false`) |
| Marketplace | Settings page available; default catalog source, GitHub discovery off |
| Motion | On (standard: conversation / sidebar / selection / new conversation / settings) |

### Release notes

#### v1.44.0

- **New 「Glass material」 switch with three surfaces**: Settings → Appearance → Liquid glass gains a Glass material segmented control — **Frosted** (soft milky frost), **Liquid** (the default edge-lens glass) and **Hybrid** (frosted with a brighter rim). The three follow LiquidGlass-Vue v0.8.0's `FROSTED` / `HYBRID` recipes (`faceOf`), mapped onto the same CSS tokens: frosted scales blur ×5, fill ×2.4, saturation 1.2, rim 0.42, face wash ×1.8; hybrid ×4.5 / ×2.2 / 1.3 / 0.95 / ×1.5; frosted and hybrid keep 30% of the edge refraction. New `liquidGlassMaterial` field (`liquid` / `frosted` / `hybrid`, default `liquid`).
- **Transparency label**: the former 通透度 label is now 透明度 (Transparency); same slider, same `liquidGlassBase` 0–100.

#### v1.43.2

- **Fix background blur vanishing on press**: the press glow (`.dsu-lg-glow`) used a `mix-blend-mode: screen` layer on `<body>`; on Chromium 152 that blend layer drops the `backdrop-filter` of every dialog on screen, so each click on a control inside a glass surface (settings nav, menu items, …) flattened the background sharp for the ~0.6s the glow lived. The glow is now a plain alpha white radial gradient — same look, and the blur stays up throughout.

#### v1.43.1

- **Fix background blur jumping on item clicks**: the temporary scroll downgrade now only engages for a real backdrop scroll (repeated `scroll` events on the same target within 120ms). Scrolling a menu / dialog / listbox's own content and one-off programmatic scrolls such as `scrollIntoView` no longer trigger it, so menu backdrop blur and dialog refraction stay stable.

#### v1.43.0

- **Appearance rebuilt as three cards**: Liquid glass, Color & typography, and Motion. Live preview, the one-click preset gallery, the background / surfaces / refinement blocks, the draft-preview / Save model, fullscreen F2 preview and the thinking orb are removed; every change applies live and saves automatically (sliders debounce 240ms and roll back with a notice when a write is rejected).
- **One material only — liquid glass**: glass levels (`off` / `light` / `frosted` / `mica`), the WebGL surface branch, material presets and 13 knobs are gone. What remains is Transparency plus Advanced (blur / refraction / radius / shadow) and five surfaces. Transparency drives both the glass fill and the surface opacity.
- **Motion folded into Appearance**: one master switch plus Standard / Soft / Vivid styles; per-kind toggles, switch styles and the thinking-orb showcase are removed.
- **v1.42.x material and performance fixes kept**: DSH 0.3 host menu-material unification, press glow, GlassSwap letter-by-letter blur swap, one-shot rise for adopted overlays, the shared DOM poll ticker, the displacement-map LRU cache and the appearance-slider preview fast path; "Reset appearance" uses a two-step click confirm.
- **Legacy config**: old appearance / material / motion keys still load but have no effect.
- **Upgrade note**: the plugin was previously published as `@linrx-223/dsh-messy-ui`. If your profile still has that old package, uninstall it before installing `@linrx-223/dsh-LiquidGlass-ui` and restart DSH; otherwise a marketplace update leaves both packages behind (two plugin cards, two `ui-custom` entries and a duplicate-loader-name warning).

#### v1.42.1

- **DSH 0.3 material unification**: `MenuSurface` popovers (account menu, model / command / dropdown menus) take the plugin's menu-tier glass while their Host inner `.material` layer is hidden — fixing the solid gray slab inside the plugin rim and the double glass applied to a search menu's inner `role=menu`. Other surfaces still painting the Host recipe (`--dsw-specific-menu` + `blur(40px) saturate(150%)`: todo / queue / goal / worktree dock cards, timeline dock, cordis panel, schedule catalog, HoverCard previews and third-party panels) are discovered and unified to the same menu-tier glass.

#### v1.42.0

- **Performance**: dragging a material slider takes a fast path (only changed CSS variables are written); overlay and lens sweeps coalesce per frame; displacement maps are LRU-cached; `applyConfig` skips unchanged writes; the five DOM enhancers share one poll ticker (paused while hidden).
- **Signature motion**: press glow (a soft light blooms at the press point of controls inside dialogs, menus and the composer; menu choices take the lighter selection light), GlassSwap letter-by-letter blur swap (glass select trigger, send-key state labels), and one-shot rise for adopted overlay panels.

#### v1.41.3

- The GlassCheckbox skin no longer applies to Markdown task lists inside the conversation transcript; GlassCheckbox stays unchanged in settings, usage pages, dialogs and other surfaces.

### Feature modules

| Module | Where | What |
| --- | --- | --- |
| `appearance` | Settings → Appearance | Three cards: liquid glass, color & typography, motion |
| `shortcuts` | Settings → Shortcuts | New conversation, model switch, thinking effort, send / newline gestures, usage panel, default workspace, direct model jumps |
| `usage` | Settings → Usage; any-screen overlay | Time window and model filter, KPIs, usage trend, session ranking |
| `history` | Settings → General; conversation edge | Floating history strip position / count, click-to-jump, pinned turns |
| `markdown` | Settings → General; user messages | Markdown rendering for user and steering messages |
| `marketplace` | Settings → Plugins → Marketplace | Third-party catalog, GitHub discovery, one-click install YAML |
| `motion` | Settings → Appearance · Motion card | Conversation / sidebar / selection / new-conversation / settings motion, master switch + three styles |

### Install

Option A (recommended): via the DSH plugin hub or the CLI:

```bash
dsh plugin --profile web add git+https://github.com/linrx-223/dsh-LiquidGlass-ui.git
```

Option B: manually add a browser-roster row to your web profile's patch layer — `~/.dsh/profiles/web/cordis.patch.yml` (or the corresponding `dsh.client` roster in your profile):

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    preset: 'ink-teal'        # pick a preset; any field below overrides it
    liquidGlassEnabled: true
    liquidGlassBase: 30
```

Then restart `dsh web`. The artifacts (`lib/`) ship in the repository, so installs never need to build.

> If the install fails with `pnpm: Command failed ... git ls-remote`, that is usually flaky connectivity to GitHub — retry or configure a proxy. If it asks for `allowBuilds`, add the key it prints to `~/.dsh/profiles/web/pnpm-workspace.yaml` and re-run the install command.

> **Upgrading from the old package name**: this plugin was previously published as `@linrx-223/dsh-messy-ui`. If your profile still has that old package installed, uninstall it first on the Plugins page (or remove its entries from `package.json` and `cordis.patch.yml`), then install `@linrx-223/dsh-LiquidGlass-ui` and restart DSH. Otherwise a marketplace update leaves both the old and the new package behind — two plugin cards, two `ui-custom` entries and a duplicate-loader-name warning.

---

### Appearance (Settings → Appearance)

The page has just three cards; every change applies live and saves automatically (sliders are debounced by 240ms). There is no draft / preview / Save step:

1. **Liquid glass** — master switch, Transparency slider, Advanced (blur / refraction / radius / shadow) and Surfaces;
2. **Color & typography** — accent color, font pairing, font scale;
3. **Motion** — interface-motion master switch and Standard / Soft / Vivid styles.

The footer "Reset appearance" asks for a second click (valid for 3 seconds) and unsets the accent, fonts, font scale and every liquid-glass field (liquid glass returns to off); motion keeps its own switch.

#### Liquid glass

Liquid glass is the plugin's only material family (liquid / frosted / hybrid), rendered through one CSS / SVG path: `backdrop-filter` blur and saturation + an SVG displacement lens built from a rounded-rect SDF (dialogs, composer, sidebar, header) + a 1px specular rim + a bottom depth shadow. The background stays the stock dark one; the material never paints a wallpaper.

- **Enable liquid glass**: master switch, off by default; turning it off restores the stock look.
- **Glass material** (`liquidGlassMaterial`, default `liquid`): `frosted` Frosted (soft milky), `liquid` Liquid (the default edge-lens glass), `hybrid` Hybrid (frosted with a brighter rim). Frosted / hybrid blur and fill more and keep 30% of the edge refraction.
- **Transparency** (`liquidGlassBase`, 0–100): the only opacity slider. It derives both the glass fill and each surface's opacity:

| Transparency | Glass fill | Surface opacity |
| --- | --- | --- |
| 0 (more solid) | 0.10 | 100% |
| 50 | 0.075 | 55% |
| 100 (more clear) | 0.05 | 10% |

- **Advanced** (collapsed by default):

| Key | Range | Default | Meaning |
| --- | --- | --- | --- |
| `liquidGlassBlur` | 0–30 | 2 | Backdrop blur radius |
| `liquidGlassRefractionAmount` | 0–40 | 24 | Edge refraction strength (the refraction band is half of it; 0 disables the lens) |
| `liquidGlassRadius` | 8–32 | 24 | Corner radius of dialogs / menus / composer / sidebar |
| `liquidGlassShadow` | 0–100 | 60 | Shadow strength under glass surfaces |

- **Surfaces** (dialogs / menus / composer on by default):

| Key | Default | Surface |
| --- | --- | --- |
| `liquidGlassSurfaceDialog` | On | Dialogs (`[role=dialog]` and adopted third-party overlays) |
| `liquidGlassSurfaceMenu` | On | Menus (`[role=menu]` and DSH 0.3 host menu-material surfaces) |
| `liquidGlassSurfaceComposer` | On | Composer (the conversation input card) |
| `liquidGlassSurfaceSidebar` | Off | Sidebar |
| `liquidGlassSurfaceHeader` | Off | Header |

Notes:

- **Menus and host-material surfaces** skip the edge lens and keep a 58% fill floor, so a bright accent slider behind them cannot fold into a blue band and labels stay readable; the inner `.material` layer of a DSH 0.3 `MenuSurface` is hidden, and other host `blur(40px) saturate(150%)` surfaces join the menu tier automatically.
- **The sidebar** material paints on a `::before` layer rather than the element: a `backdrop-filter` on the element would become the containing block for its `position: fixed` descendants and push the collapse button into the brand row.
- **Third-party dialogs**: `role=dialog` / `aria-modal` / native `<dialog>` overlays are detected, treated as the dialog surface, and opaque inner plates are flattened; a freshly adopted panel plays a one-shot rise.
- **Interaction feedback**: buttons inside dialogs / menus / the composer bloom a soft press glow; the glass select trigger and send-key labels swap letter by letter with a blur.
- Legacy glass levels, the WebGL surface branch, material presets and the remaining knobs (`glass`, `wallpaperBlur`, `liquidGlassFill`, `liquidGlassSaturate`, `liquidGlassBrightness`, `liquidGlassRefractionHeight`, `liquidGlassDispersion`, `liquidGlassRim`, `liquidGlassSheen`, `liquidGlassSheenSpeed`, `liquidGlassDepth`, `liquidGlassSurfaceCode`, …) have no effect any more; old configs still load and are ignored.

#### Color & typography

- **Accent color**: six preset swatches + a custom picker; the whole deepseek ramp is derived from it.

| id | Name | Accent |
| --- | --- | --- |
| `ink-teal` | Teal | `#1e8f7e` |
| `ink-blue` | Ink blue | `#3f63d8` |
| `dusty-rose` | Dusty rose | `#c2788f` |
| `apricot-gold` | Apricot gold | `#c0863c` |
| `mist-gray` | Mist gray | `#64728e` |
| `ink-violet` | Ink violet | `#8268c4` |

- **Font pairing**: switches the UI and code stacks together; pick "Custom" to edit the stacks by hand (missing faces fall back to the next entry).

| id | Name | UI font | Code font |
| --- | --- | --- | --- |
| `default` | Default | system / theme | system / theme |
| `harmony` | HarmonyOS | HarmonyOS Sans SC | HarmonyOS Sans Mono |
| `misans` | MiSans | MiSans | JetBrains Mono |
| `lxgw` | LXGW WenKai | LXGW WenKai | LXGW WenKai Mono |
| `source-han` | Source Han | Source Han Sans / Noto Sans SC | Fira Code |

- **Font scale**: 0.9–1.1 in 0.05 steps (×1.00 = stock size).

#### Motion

- **Interface motion**: master switch; when off, conversations, the sidebar, the selection box, new conversations and the settings panel stop playing entrance motion.
- **Motion style** (three presets applying the whole combination):

| id | Name | Conversation | Sidebar | Selection | New conversation | Settings |
| --- | --- | --- | --- | --- | --- | --- |
| `standard` | Standard | `fade-up` | `slide-left` | on | `reveal` | on |
| `soft` | Soft | `fade` | `fade` | off | `fade` | off |
| `vivid` | Vivid | `rise-scale` | `slide-left` | on | `reveal` | on |

- **Conversation entrance**: messages cascade in row by row when a conversation loads or switches; it replays on every switch.
- **Sidebar**: the session tree cascades in on a wholesale load, and workspace rows appear when their group expands.
- **Selection box**: switching conversations traces a persistent selection box on the active row.
- **New conversation**: the welcome screen and composer arrive softly.
- **Settings panel**: expands from the lower-left and contracts on close; nav highlight and page content fade in on switch.
- All motion respects the system "reduce motion" preference (`prefers-reduced-motion`), degrading to a short cross-fade when enabled.

#### Appearance config keys

Every field is optional; explicit values win over the preset (merge order `DEFAULTS ← preset ← config`), and numbers are clamped.

| Key | Type | Default | Page | Meaning |
| --- | --- | --- | --- | --- |
| `preset` | string | `''` | config only | Preset id (accent only); `''` = no preset |
| `accent` | string | `#4176e6` | Color & typography | Accent color; the whole ramp is derived from it |
| `fontFamily` | string | `''` | Color & typography | UI font stack; empty = theme default |
| `codeFontFamily` | string | `''` | Color & typography | Code font stack; empty = theme default |
| `fontScale` | number 0.9–1.1 | `1` | Color & typography | Whole-UI font scale, 0.05 steps |
| `liquidGlassEnabled` | boolean | `false` | Liquid glass | Material master switch |
| `liquidGlassMaterial` | enum | `liquid` | Liquid glass | Glass material: `liquid` / `frosted` / `hybrid` |
| `liquidGlassBase` | number 0–100 | `0` | Liquid glass | Transparency |
| `liquidGlassBlur` | number 0–30 | `2` | Liquid glass · Advanced | Backdrop blur radius |
| `liquidGlassRefractionAmount` | number 0–40 | `24` | Liquid glass · Advanced | Edge refraction strength |
| `liquidGlassRadius` | number 8–32 | `24` | Liquid glass · Advanced | Glass corner radius |
| `liquidGlassShadow` | number 0–100 | `60` | Liquid glass · Advanced | Shadow strength |
| `liquidGlassSurfaceDialog` | boolean | `true` | Liquid glass | Dialogs |
| `liquidGlassSurfaceMenu` | boolean | `true` | Liquid glass | Menus |
| `liquidGlassSurfaceComposer` | boolean | `true` | Liquid glass | Composer |
| `liquidGlassSurfaceSidebar` | boolean | `false` | Liquid glass | Sidebar |
| `liquidGlassSurfaceHeader` | boolean | `false` | Liquid glass | Header |
| `motionEnabled` | boolean | `true` | Motion | Interface-motion master switch |
| `motionStyle` | enum | `fade-up` | Motion (written by a style) | `fade-up` / `fade` / `rise-scale` / `slide-in` / `blur-in` / `scale-in` |
| `sidebarMotionStyle` | enum | `slide-left` | Motion (written by a style) | `slide-left` / `fade` / `expand` / `slide-down` |
| `sidebarMotionEnabled` | boolean | `true` | Motion (written by a style) | Sidebar motion |
| `selectionMotionEnabled` | boolean | `true` | Motion (written by a style) | Selection box |
| `newChatMotionEnabled` | boolean | `true` | Motion (written by a style) | New-conversation motion |
| `newChatMotionStyle` | enum | `reveal` | Motion (written by a style) | `reveal` / `fade` / `bloom` / `zoom` |
| `settingsMotionEnabled` | boolean | `true` | Motion (written by a style) | Settings panel |
| `customCss` | string | `''` | config only | Raw custom CSS appended verbatim (escape hatch) |
| `customVars` | object | `{}` | config only | Extra CSS custom properties on `<html>` (escape hatch) |

Full example:

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage, history, markdown, motion, marketplace]
    preset: 'ink-teal'
    accent: '#1e8f7e'
    liquidGlassEnabled: true
    liquidGlassBase: 30
    liquidGlassSurfaceSidebar: true
    customCss: |
      .some-hashed-class { border-radius: 16px; }
    customVars:
      '--my-accent-soft': 'rgb(255 127 178 / 0.3)'
```

Legacy appearance keys (`wallpaper`, `wallpaperBlur`, `gradient`, `darkScrim`, `glass`, the `*Opacity` family, `autoAccent`, `darkAccent`, `wallpaperTone`, `cornerRadius`, `surfaceShadow`, `focusGlow`, `scrollbarAccent`, `vignette`, `myPresets`, `switchStyle`, `thinkingOrbEnabled`, …) may stay in the config but no longer have any effect; old motion preset ids (`fluid` / `elegant` / `minimal`) are no longer recognized.

---

### Shortcuts (Settings → Shortcuts)

![Shortcuts page: recorded actions, default workspace, and direct model jumps](assets/shortcuts.png)

A settings page for customizable keybindings. Edits are staged; `Save` writes them to the `ui-custom` settings namespace and applies them immediately, **no restart**. Each row's "Reset" discards that row's unsaved edit and returns to the currently saved value; saving an empty value unsets it (re-inheriting the loader config).

| Action | Default | What it does |
| --- | --- | --- |
| `newConversation` | unbound | Start a new conversation (same as the sidebar's New Session button) |
| `switchModel` | unbound | Cycle to the next model in the session catalog (wraps; the new model starts at its own default effort) |
| `cycleThinking` | unbound | Cycle the current model's advertised reasoning efforts (catalog order, wraps; models without efforts are untouched) |
| `sendMessage` | `Enter` | Composer send gesture |
| `newline` | `Shift+Enter` | Composer newline gesture |
| `usagePanel` | unbound | Toggle the usage panel (e.g. `Mod+Alt+U`; only fires while the `usage` feature is mounted) |
| `defaultWorkspace` | unset | Target workspace for `newConversation` (empty = current / recent) |
| `modelShortcuts` | `[]` | One-to-one model jumps: each combo goes to a specific `provider` / `model` |

**Combo syntax**: `Mod+Alt+Shift+<key>`. `Mod` matches Ctrl or Meta (Cmd on macOS); `Cmd` / `Ctrl` / `Meta` / `Super` / `Win` are accepted too. `<key>` is a single letter / digit or a named key (`space`, `enter`, `esc`, `tab`, `backspace`, `delete`, `up` / `down` / `left` / `right`, `home`, `end`, `pageup`, `pagedown`, `insert`, `f1`–`f24`). Modifier-only specs, or two non-modifier keys, are invalid (the action is disabled).

- Combos without `Mod` do not fire while an input / textarea / editable field is focused, so they never hijack typing; `Mod` combos still fire.
- Send / newline are composer gesture remaps: Enter sends and Shift+Enter newlines by default. After rebinding, the plugin intercepts Enter in the capture phase; send wins over newline; Enter during IME composition is never rewritten.
- Model actions go through the same `session.models` / `session.selectModel` RPCs as the built-in model selector, so the composer's model display stays in sync; addressed subagent sessions are skipped (same as the UI).
- Model-shortcut targets come from the **current session's model catalog**; without a session / catalog the page explains that no target can be picked.

Example:

```yaml
config:
  shortcuts:
    newConversation: 'Mod+Alt+N'
    switchModel: 'Mod+Alt+M'
    cycleThinking: 'Mod+Alt+T'
    usagePanel: 'Mod+Alt+U'
    defaultWorkspace: 'ws_123'
    modelShortcuts:
      - combo: 'Mod+Alt+1'
        provider: 'aliyun'
        model: 'deepseek-v4.1-flash-1017'
```

Prefer Enter for newlines? Set send to `Mod+Enter` and newline to `Enter` (send wins when both gestures match):

```yaml
config:
  shortcuts:
    sendMessage: 'Mod+Enter'
    newline: 'Enter'
```

---

### Usage (Settings → Usage)

![Usage page: time ranges, KPIs, trend, and session ranking](assets/usage.png)

The usage page aggregates each session's usage projections (`token-meter` + `session-stats`) **entirely client-side**, with no extra RPCs. It offers:

- **Time windows**: last year / last month / last week (default) / last 3 days;
- **Model filter**: all models, or one `provider / model` (sessions that never used it do not rank);
- **KPIs**: total tokens, input tokens (with cache writes shown separately), output tokens, cache hits (with hit rate), model time (plus tool time), sessions (plus steps);
- **Usage trend**: a bucketed bar chart for the window;
- **Top sessions**: the five sessions with the most tokens in the window.

The panel can also be popped up from any screen with a shortcut (unbound by default; set e.g. `Mod+Alt+U` in Shortcuts). The overlay closes on Esc / backdrop click and traps focus.

---

### History strip & General settings (Settings → General)

![General settings: history position / count and Markdown rendering](assets/general-settings.png)

**History bar position / count**

| Key | Options | Default | Meaning |
| --- | --- | --- | --- |
| `historyPosition` | `left` / `right` / `off` | `off` | Side of the floating history bar; `off` hides it |
| `historyLimit` | 5 / 10 / 20 / All | 10 | How many recent turns to show; "All" = 0 |

- The history bar is a **wave strip** floating on the conversation edge: hovering stretches the hovered bar and tapers its neighbors into a peak; a tooltip shows the turn's question summary and relative time; clicking smooth-scrolls to that message; the current reading position carries a subtle accent tint.
- The left strip follows the rendered sidebar width (re-anchoring after drag / collapse); the right strip anchors to the conversation's right edge.
- Long conversations page backwards; at most ~120 bars are drawn (beyond that they become sub-pixel and not individually clickable). Empty sessions render nothing.
- **Pin**: from the message action row (between copy and branch) you can pin a turn onto the strip. Pinned turns ignore the count limit, always show, and carry an accent border; pins are stored per session in `pinnedTurns`. The pin button hides while the strip is off.

**User-message Markdown rendering** (`renderUserMarkdown`, off by default)

- When enabled, your messages (and steering messages) render as Markdown: headings, lists, code blocks, `@subagent` / `@skill` references, images, etc.
- When off, they keep the stock plain-text look.
- Images carry alt text and a load-failure message; assistant messages are unaffected.

---

### Marketplace (Settings → Plugins → Marketplace)

The marketplace lists **third-party** DSH plugins only (DeepSeek built-ins already ship in the roster). Entries are merged in this order, first occurrence of an id wins:

1. Configured `marketplaceUrl`: raw JSON manifest URL(s), comma / newline separated; empty uses the default catalog source;
2. Configured GitHub repo URLs: each repo is probed for `marketplace.json` on `main` / `master`; when neither exists, its metadata (name, description, `package.json`) is used;
3. GitHub auto-discovery: repos tagged `dsh-plugin` with a `dsh-` name prefix, sorted by stars, appended after the configured sources.

| Key | Default | Meaning |
| --- | --- | --- |
| `marketplaceUrl` | default catalog source | Manifest URL(s) and / or GitHub repo URLs, comma / newline separated |
| `discoverGitHub` | `false` | Enable GitHub auto-discovery |
| `discoverSort` | `stars` | Discovery sort: `stars` / `date` |
| `discoverLimit` | `30` | Discovery limit (1–100; the UI offers 10 / 20 / 30 / 50) |

The tab provides refresh, source and total counts, and per-source error details (network / HTTP / invalid manifest). **Install** copies the `- insert:` YAML to the clipboard; paste it into `~/.dsh/profiles/web/cordis.patch.yml` and it applies live (the file is watched; no restart). Packages already installed (via the plugin inventory) show "Installed" and the install button is disabled; the "More" menu opens the GitHub repo or copies the npm package name.

---

### Compatibility and notes

- **DSH 0.2.2+ host**: 0.2.x no longer exposes `settingsScope`; the plugin vendors `settings-scope.ts`, reads/writes through `remote.settings`, and implements batch writes, unset, optimistic updates, and rollback.
- **DSH 0.1.2+ client bundle compatibility**: the client bundle does not `require` `@deepseek-ai/dsh-client-runtime/client`; an equivalent snapshot store is vendored (`snapshot-store.ts`), behavior unchanged.
- Changes to a profile's `cordis.patch.yml` need a `dsh web` restart; the plugin's own settings pages apply immediately without a restart.
- The whole theme override set is gated behind `html[data-dsu-active='1']`; a fully neutral config removes the gate, leaving the UI stock.
- The global UI layer (`global-ui.module.css`) changes surface properties only (radius, background, inset border, shadow, transition) — never height / padding — to avoid layout jumps. Host class names use attribute substring selectors because CSS Modules hash bare class names.
- Do not add `box-shadow` to liquid-glass surfaces; the material rules override it. Tune the Shadow knob instead.
- Liquid-glass surfaces render through CSS + an SVG displacement lens and do not need WebGL; WebGL is only used by the glass controls (switch / slider / select / checkbox) and falls back to CSS styling when unavailable.
- Legacy `switchStyle`, `thinkingOrbEnabled` and old material keys still load but have no effect; the glass switch is the only style.
- The marketplace depends on the network and a catalog source; a missing or unreachable default source shows a diagnosable "Catalog failed to load".

---

### Development (building yourself)

```bash
pnpm install
pnpm build      # tsc refreshes lib/types declarations + tsdown bundles lib/
pnpm test       # vitest: 280 tests across 26 files
pnpm typecheck  # tsc --noEmit (may report public-registry @deepseek-ai/* era skew)
```

- The build is self-contained (`tsdown.config.ts` imports nothing outside the repository). `pnpm build` tolerates `tsc` era-skew errors against public-registry `@deepseek-ai/*` pins (rolldown transpiles without typechecking); the test suite and bundle regression are the acceptance gates.
- The client artifact must be a **single file**, `lib/client.js`. Dynamic `import()` chunks (e.g. `usage-overlay-*.js`) are not loaded by the plugin loader.
- Keep the CSS Module build at `minifyWhitespace + minifySyntax`; do not switch back to `minify: true`, or class names collapse to `e` / `i` and collide across files.
- pnpm `file:` dependencies are copies, not symlinks: after a rebuild, sync `lib/client.js`, `lib/client.js.map`, and `lib/index.js` into the profile's `node_modules/@linrx-223/dsh-LiquidGlass-ui/lib/`.
- The Appearance page and Motion card were redesigned, so their old screenshots (live preview, preset gallery, liquid-glass panel, motion page) were removed from the repository. The Shortcuts / Usage / General settings screenshots come from the previous build (DSH 0.2.2 desktop, dark theme, 1280×822 viewport, 1.5× DPR).

---

### How it works

- The browser half first resolves `preset` (`presets.ts`), merges `DEFAULTS ← preset ← config` and clamps every field (`config.ts`), then writes the `--dsu-*` custom properties onto `<html>` (`apply.ts`). The runner passes the roster row's `config` to `apply(ctx, config)` as the second argument.
- The stylesheet (`custom.module.css`) consumes these variables and re-declares the theme tokens on `body` / `body[data-ds-dark-theme]` with selectors that out-specify the theme sheets, so the plugin always wins the cascade — no plugin or shell source is modified.
- Liquid glass has one rendering path: `liquid-glass.ts` writes the `--dsu-lg-*` variables and rasterises a rounded-rect SDF displacement map for `feDisplacementMap` edge refraction; `custom.module.css` turns on `backdrop-filter` blur / saturation, the specular rim and the depth shadow per surface under `html[data-dsu-lg='1']`. Transparency drives both `--dsu-lg-fill` and `--dsu-surface-alpha`.
- `host-material.ts` detects host surfaces painting the `blur(40px) saturate(150%)` menu recipe and marks them for the menu tier; `overlay-skin.ts` adopts third-party overlays as dialog surfaces; press glow, GlassSwap text and the overlay rise entrance all live in the same material layer.
- The glass control kit (`controls/glass/`) and the global UI layer (`global-ui.module.css`) extend the reference glass language across the shell: switch, slider, input / search, select / dropdown, button, card, badge, segmented control, multi-select checkbox, and toast. Controls are sized to DSH's 32px standard height. The controls' own lens drawing uses the WebGL2 engine in `liquid-glass/upstream/` and falls back to CSS when unavailable.
- The settings scope (`settings-scope.ts`) performs optimistic writes over `remote.settings`: revision checks, rollback on rejection, batch writes, and unset; legacy fields are filtered before entering the explicit layer. Appearance sliders use `useDebouncedWrites` to update a local draft and CSS variables first, then write to settings after a 240ms debounce, rolling back with a notice if the write is rejected.
- DOM enhancers (composer clear, send states, checkbox / select glass skins) share one 160ms poll ticker in `poll.ts`, paused while the document is hidden.
- Shortcuts dispatch from one capture-phase document listener: standard actions first, then one-to-one model shortcuts; combos without `Mod` are skipped while an editable element is focused. The composer's send / newline gestures are remapped on Enter by `composer.ts`.
- Feature registration waits for the settings scope's first snapshot (the loader config arrives asynchronously), then registers each feature's dictionaries, pages, rows, and DOM effects according to the `features` whitelist.

### Directory layout

```
dsh-client-ui-custom/
├── src/
│   ├── index.ts                  # Host half: schemastery config schema
│   ├── shared.ts                 # settings contract, feature whitelist, motion presets
│   └── client/
│       ├── index.ts              # browser entry: register by features
│       ├── config.ts             # CustomThemeConfig, DEFAULTS, normalizeConfig
│       ├── presets.ts            # six accent presets
│       ├── font-presets.ts       # five font pairings
│       ├── apply.ts              # config → DOM (--dsu-*, customCss, customVars)
│       ├── custom.module.css     # theme token overrides
│       ├── global-ui.module.css  # shell-wide glass re-skin
│       ├── appearance/           # appearance page (liquid glass / color & type / motion) and debounced writes
│       ├── liquid-glass/         # liquid-glass material (CSS + SVG displacement lens), host-material adoption, overlay skin
│       │   └── upstream/         # WebGL2 glass control engine and optics
│       ├── controls/glass/       # glass control kit
│       ├── glass-checkbox/       # native checkbox glass skin
│       ├── glass-select/         # native select glass skin
│       ├── settings/             # shortcuts page and rows
│       ├── usage/                # usage page and overlay
│       ├── history/              # history strip and General rows
│       ├── pin/                  # pin action
│       ├── markdown/             # user-message Markdown
│       ├── marketplace/          # marketplace tab
│       ├── motion/               # motion engine
│       ├── poll.ts               # shared DOM poll ticker
│       └── …                     # composer / send-action / shortcuts / actions / settings-scope / snapshot-store
├── tests/                        # 280 vitest tests across 26 files
├── assets/                       # README screenshots
├── scripts/build.mjs             # tsc + tsdown build driver
└── tsdown.config.ts              # self-contained bundle config
```

### License

MIT. The visual language and parts of the algorithms reference these MIT projects; upstream files retain their original copyright and license notices:

- [LiquidGlass-Vue](https://github.com/TuDouPn/LiquidGlass-Vue) (glass controls and page language)
- [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) (WebGL2 glass control engine)
- [Kyant0/AndroidLiquidGlass](https://github.com/Kyant0/AndroidLiquidGlass) (liquid-glass visual language)
- Glisse / Glass HQ liquid-glass / Liquid Glass Studio (some optics and motion constants in the engine)
