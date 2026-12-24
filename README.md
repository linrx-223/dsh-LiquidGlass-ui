# DSH LiquidGlass UI · v1.42.1

让 DSH 网页端真正可换肤：纯前端 settings 命名空间 + --dsu-* 变量注入，带液态玻璃、快捷键、用量面板与入场动效的执行层。拒绝「改 shell 源码才能生效」。

<div align="center">

[![Awesome DSH Plugin](https://beancookie.github.io/awesome-dsh-plugin/badge.svg)](https://beancookie.github.io/awesome-dsh-plugin)

[**中文**](#中文) · [**English**](#english)

</div>

---

## 中文

### 简介

Dsh-LiquidGlass-ui 是 DSH Web 客户端的纯前端外观与效率插件：外观实时预览与一键预设画廊、液态玻璃材质与同源玻璃控件、可自定义快捷键、用量统计、动效、浮动历史条、用户消息 Markdown 渲染与插件市场。全部改动通过 settings 命名空间与 `--dsu-*` 变量完成，**零 shell 源码改动**。

插件由七个**相互独立**的功能模块组成：`appearance`（外观）、`shortcuts`（快捷键）、`usage`（用量）、`history`（历史条）、`markdown`（用户消息 Markdown）、`marketplace`（插件市场）、`motion`（动效）。可在插件配置里用 `features` 白名单选择要安装的功能：

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage]   # 只安装外观 + 快捷键 + 用量
```

`features` 缺省或为空时，七个功能全部启用；未列出的功能不会注册设置页、设置行或 DOM 效果。

**默认状态**（未做任何配置时）：

| 模块 | 默认 |
| --- | --- |
| 外观 | 中性：不改壁纸、渐变、强调色与表面透明度，界面与原版一致 |
| 快捷键 | 发送 `Enter`、换行 `Shift+Enter`；其余动作未绑定 |
| 用量 | 设置页可用；浮层快捷键未绑定 |
| 历史条 | 关闭（`historyPosition: 'off'`） |
| Markdown | 关闭（用户消息按原生纯文本显示） |
| 插件市场 | 设置页可用；需要可访问的清单源或 GitHub |
| 动效 | 开启（对话 / 侧栏 / 选中框 / 新建对话 / 设置） |

![外观页：实时预览与一键预设画廊](assets/preview-mini.png)

### 更新日志 · v1.42.1

- **DSH 0.3 材质统一**：接管 `MenuSurface`（账号菜单、模型/命令/下拉菜单等）并隐藏其内层宿主 `.material`，修复「实心灰面板 + 玻璃外圈」和搜索菜单内层 `role=menu` 重复套壳；自动识别其余使用宿主 `--dsw-specific-menu` + `blur(40px) saturate(150%)` 材质的表面（Todo / 队列 / 目标 / Worktree 停靠卡、时间线 dock、Cordis 面板、日程目录、HoverCard 预览及第三方浮层），统一为插件菜单层玻璃。

### 更新日志 · v1.42.0

- **性能**：材质滑块拖动走快路径——滑杆 tick 只写变化的 CSS 变量，不再同步重扫第三方浮层；浮层 / 透镜扫描按帧合并，位移图 LRU 缓存；保存外观改为单次批量写入（不再逐字段 22 次扇出）；预设比对预计算、实时预览缩略图 memo + containment、`applyConfig` 去重写入与壁纸取色缓存；5 个 DOM 增强器合并为 1 个共享轮询器（后台暂停）；上游 WebGL 引擎同步到 v4.0.3。
- **同款动效**：按压光斑（弹窗 / 菜单 / 输入区控件按压处亮起柔光，菜单项为轻量选择光）、GlassSwap 逐字模糊换字（玻璃下拉触发器、发送键三态标签）、第三方浮层入场 rise 一次性动画、长按确认（「恢复默认」与删除我的预设需按住约 0.6 秒，提前松手取消；支持键盘按住）。

### 更新日志 · v1.41.3

- 玻璃复选框皮肤不再作用到对话记录里的 Markdown 任务清单（`[data-chat-flow]` / `[data-chat-anchor-key]` 内的原生复选框保留宿主原样）；设置、费用页、弹窗等处的 GlassCheckbox 玻璃复选框保持不变。

### 更新日志 · v1.41.2

- **思考光球九状态预览**：设置 → 动效 的「思考光球」下方新增完整展示区——顶部大号阶段胶囊 + 3×3 九状态网格（等待指令 / 正在聆听 / 正在思考 / 制定计划 / 检索资料 / 连接工具 / 执行任务 / 推理解题 / 撰写回复），点击任一状态即可实时预览对应粒子球变形。
- 运行中状态行补齐阶段映射：通用工具调用显示「连接工具…」，流式推理显示「推理解题…」；兼容 DSH 0.3.0-rc.5。

### 更新日志 · v1.41.1

- 修复液态玻璃参数偶发「有个参数没能写入设置，请重试。」：设置写入串行化并对 Host revision 冲突自动重读重试，单次失败不再永久停写，错误提示在后续写入成功后自动消失。

### 更新日志 · v1.41.0

- **原生控件玻璃皮肤**：设置页原生 `checkbox` / `select` 自动叠上 GlassCheckbox / GlassSelect，保留原生焦点、键盘、表单语义与写回。
- **思考光球**：运行中回合显示 22px 粒子玻璃球 + 阶段胶囊（thinking / searching / working 等阶段），设置 → 动效可关。
- **输入区玻璃交互**：清空按钮（Lexical 清空）+ 发送键状态机（发送中 / 已发送 / 失败可重试）。
- **全壳浮层自动玻璃**：自动识别第三方 `role=dialog` / `aria-modal` / 原生 `<dialog>` 弹窗，解析全屏遮罩到内层卡片并透明化内层实底板块；修复费用明细等弹窗「深灰面板 + 四周玻璃圈」。菜单与弹窗改用更宽模糊 + 面高光 + 暗色提亮，深色下不再像实心灰盒。
- 修复插件市场嵌在宿主页面时吸顶标题 / 分类栏透出卡片的问题；包与仓库更名为 `@linrx-223/dsh-LiquidGlass-ui`。

### 功能模块一览

| 模块 | 设置位置 | 内容 |
| --- | --- | --- |
| `appearance` | 设置 → 外观 | 实时预览、一键预设画廊、背景 / 色彩 / 表面 / 排版 / 质感、液态玻璃 |
| `shortcuts` | 设置 → 快捷键 | 新建对话、切换模型、切换思考强度、发送 / 换行手势、用量面板、默认工作区、模型直达 |
| `usage` | 设置 → 用量；任意界面浮层 | 时间窗口与模型筛选、KPI、用量趋势、会话排行 |
| `history` | 设置 → 通用；对话边缘 | 浮动历史条位置 / 条数、点击跳转、悬挂回合 |
| `markdown` | 设置 → 通用；用户消息 | 用户与插话消息的 Markdown 渲染 |
| `marketplace` | 设置 → 内置插件 → 插件市场 | 第三方插件清单、GitHub 发现、一键安装 YAML |
| `motion` | 设置 → 动效 | 对话 / 侧栏 / 选中框 / 新建对话 / 设置动效与三套预设 |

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
    wallpaper: '/my-wall.jpg'
    wallpaperBlur: 14
```

然后重启 `dsh web`。产物（`lib/`）随仓库分发，安装时无需构建。

> 若安装报 `pnpm: Command failed ... git ls-remote`，多为网络到 GitHub 不稳定，重试或配置代理即可；若提示需要 `allowBuilds`，按提示把对应键加入
> `~/.dsh/profiles/web/pnpm-workspace.yaml` 后重跑安装命令。

---

### 外观（设置 → 外观）

外观页分成这些区块，自上而下：

1. **实时预览**——迷你界面随草稿实时变化；
2. **一键预设**——六张预设卡 + 搜索 + 「另存为我的预设」；
3. **背景**——壁纸、色调渐变、暗色遮罩、壁纸调性；
4. **色彩**——强调色、和谐色板、自动取色、暗色强调色；
5. **表面**——六个不透明度滑杆；
6. **排版**——字体搭配、界面 / 代码字体、字号缩放；
7. **质感**——焦点光晕、主题色滚动条、内嵌晕影；
8. **液态玻璃**——材质总开关、材质预设、13 个参数、应用界面、恢复默认；
9. **页脚**——恢复默认、预览、保存（预览中显示「取消预览」）。

**编辑即预览**：拖动任一控件都会立刻把草稿渲染到真实界面，并自动进入预览状态（无需先点「预览」）。`保存` 才写入 settings；`取消预览` 把界面还原为已保存主题（草稿保留，便于继续调整）；页脚 `恢复默认` 会逐个 unset 全部主题字段，回到 loader 配置（未配置时即原生中性值）。每个参数分组另有「恢复本组默认」，只把该组写回中性值。

> 外观页顶部保留了 `settings.appearance.item` 槽位供 `ui-theme` 注入「主题偏好」；当前 DSH 版本把浅色 / 深色 / 跟随系统放在「通用设置」顶部，因此该槽位在现版本不渲染内容，不影响本页参数。

#### 实时预览

「实时预览」是一张按真实绘制顺序叠层的迷你窗口：画布 → 主体表面 → 壁纸 → 色调 → 渐变 → 暗色遮罩 → 窗口框 → 两列半透明填充。它跟随草稿里的壁纸、渐变、暗色遮罩、壁纸调性、各表面不透明度、玻璃档位、圆角 / 阴影、强调色、字体与字号缩放变化；液态玻璃开启时，表面透明度还会按材质上下文同步缩放。

- **随机灵感**：用调色算法生成一套和谐主题（强调色、渐变、表面与质感随机组合），立即预览；它不属于任何预设卡，因此不会标记「当前」。
- **预览角标**：迷你窗口右上角的「预览」只是预览标识，不代表已保存。
- **全屏预览**：点页脚 `预览` 会关闭设置，把草稿直接铺到真实界面；屏幕只留一个「按 F2 退出预览」的小胶囊。按 `F2` 退出预览并重新打开设置页（回到外观），再决定 `保存` 或 `取消预览`。

#### 一键预设画廊

![一键预设画廊：点击即刻应用，当前卡标记「当前」](assets/appearance-presets.png)

六套内置预设，每套都是完整的配色与质感方案（预设本身不带壁纸，渐变就是底色；你自己的 `wallpaper` 仍会叠加在它之下）：

| id | 名称 | 玻璃档位 | 强调色 | 主要特征 |
| --- | --- | --- | --- | --- |
| `ink-teal` | 黛青 | `light` | `#1e8f7e` | 青玉渐变，大圆角、柔和阴影、焦点光晕 |
| `ink-blue` | 黛蓝 | `light` | `#3f63d8` | 黛蓝渐变，中圆角、柔和阴影、焦点光晕 |
| `dusty-rose` | 藕荷 | `light` | `#c2788f` | 藕荷渐变，温润柔和 |
| `apricot-gold` | 杏金 | `light` | `#c0863c` | 杏金渐变，温雅低调 |
| `mist-gray` | 雾灰 | `frosted` | `#64728e` | 雾灰渐变，内嵌晕影、中等阴影 |
| `ink-violet` | 墨紫 | `frosted` | `#8268c4` | 墨紫渐变，内嵌晕影、暗色强调色 |

- 每张卡都是**缩略窗口**而不是色卡：它按真实界面的绘制顺序叠层，明暗、色相、圆角与透明度与点开后的界面一致；缩略图不模拟液态玻璃的模糊 / 折射，那部分由「实时预览」和真实界面体现。
- **点击即应用**：点一张卡会立刻把该预设应用到整个界面，并把值载入下方设置项（壁纸清空，渐变成为底色）。卡片随即标记「当前」，并用**屏幕上的实际主题**绘制——拖动滑块微调时它继续跟着变，不会退回出厂值。
- `保存` 持久化；`取消预览` 还原为已保存主题（若它与某张卡完全匹配，「当前」回到那张卡，否则没有「当前」）。从某张卡进入预览后继续微调，该卡仍保持「当前」；「随机灵感」生成的主题不属于任何卡，因此没有「当前」。
- **搜索预设**：按本地化名称或描述过滤内置预设，按名称过滤「我的预设」。
- **我的预设**：在输入框命名后点「另存为我的预设」，会把当前草稿的**主题字段**（不含液态玻璃材质）存入 settings；保存的预设加入画廊，卡片右上角的 `✕` 可删除。
- 更多美术选择后续会扩展进 `src/client/presets.ts`。

#### 背景

| 行 | 说明 |
| --- | --- |
| 壁纸 | URL 或 Web 可访问路径；留空 = 关闭壁纸 |
| 色调渐变 | CSS 渐变，作为主题底色并叠加在壁纸上（如有）；留空 = 无 |
| 暗色遮罩 | 暗色模式下壁纸上的遮罩强度，0–100 |
| 壁纸调性 | `原样` / `柔化` / `压暗` / `提亮`；对壁纸叠一层色调 |

当前外观页**没有单独的玻璃档位选择器**：`glass` 由预设或 profile 配置决定，解析规则见下文「玻璃档位与模糊解析」。

#### 色彩

- **强调色**：颜色选择器 + 十六进制输入，整套 deepseek 色阶由它派生。
- **和谐色板**：从当前强调色派生邻近 / 互补 / 三角色，点击即用。
- **从壁纸自动取色**：开启后从壁纸采样主色并覆盖强调色；壁纸需允许跨域读取（CORS），失败时保留原强调色。
- **暗色强调色**：留空 = 暗色模式跟随主强调色；设置后仅暗色模式使用该颜色。

#### 表面

六个 0–100 滑杆：主表面、侧栏、聊天列、输入框、代码块、暗色表面不透明度。

- 暗色表面不透明度默认**跟随主表面**；只有单独拖动它（或配置里显式设置 `darkSurfaceOpacity`）后才成为独立值。
- 液态玻璃开启时，这些百分比仍生效：材质按 `100 - liquidGlassBase` 缩放每个表面的透明度，所以「通透度」越高，表面越透。

#### 排版

| id | 名称 | 界面字体 | 代码字体 |
| --- | --- | --- | --- |
| `default` | 默认 | 跟随系统 / 主题 | 跟随系统 / 主题 |
| `harmony` | 鸿蒙 | HarmonyOS Sans SC | HarmonyOS Sans Mono |
| `misans` | 米思 | MiSans | JetBrains Mono |
| `lxgw` | 文楷 | 霞鹜文楷 | LXGW WenKai Mono |
| `source-han` | 思源 | 思源黑体 / Noto Sans SC | Fira Code |

选择「字体搭配」会一次性写入界面字体与代码字体；也可以手动编辑两个字体栈。字体栈内已含中文字体回退，未安装的字体自动跳过。**字号缩放** 0.9–1.1，步进 0.05（×1.00 = 原生大小）。

#### 质感

- **焦点光晕**：开关，开启后为键盘焦点加一圈强调色光晕。
- **主题色滚动条**：滚动条使用强调色。
- **内嵌晕影**：应用根节点加柔和内嵌暗角。

`cornerRadius`（圆角）与 `surfaceShadow`（表面阴影）**不在本页表单里**，属于配置 / 预设级参数：预设会用它们，profile 配置也可显式覆盖。

#### 液态玻璃

![液态玻璃设置块：总开关、材质预设、材质 / 边缘 / 光影参数](assets/appearance-liquid-glass.png)

液态玻璃把所选界面换成玻璃材质：背景虚化 / 提纯、边缘折射、色散、镜面高光、流动光泽与底部厚度阴影。**背景保持原版深色**，材质不绘制自己的壁纸。

- **启用液态玻璃**：总开关；关闭即恢复原样。
- **材质预设**：一键套用一组参数，之后仍可逐项微调（切换预设带 180ms 过渡，拖滑杆不带）。

| id | 名称 | 特征 |
| --- | --- | --- |
| `clear` | 清透 | 薄而通透：通透度 0、玻璃厚度 6、模糊 2、镜面高光 75、流光 45、流速 9s、圆角 26、投影 45 |
| `frosted` | 磨砂 | 均衡日常：通透度 20、玻璃厚度 10、模糊 3、镜面高光 60、流光 25、流速 22s、圆角 24、投影 60 |
| `thick` | 厚重 | 厚玻璃：通透度 35、玻璃厚度 16、模糊 6、色散 6、镜面高光 85、流光 35、流速 16s、圆角 30、投影 80 |

**参数**（分「材质 / 边缘 / 光影」三组）：

| 键 | 范围 | 默认 | 含义 |
| --- | --- | --- | --- |
| `liquidGlassBase` | 0–100 | 0 | 通透度：0 = 保持原版深色底色；越大底层越透，玻璃后的内容越明显 |
| `liquidGlassFill` | 0–60 | 10 | 玻璃本体的填充浓度 |
| `liquidGlassBlur` | 0–60 | 2 | 背景虚化半径（材质自身的模糊，独立于 `wallpaperBlur`） |
| `liquidGlassSaturate` | 100–300 | 150 | 背景饱和度提纯程度 |
| `liquidGlassBrightness` | 80–140 | 100 | 玻璃整体明暗 |
| `liquidGlassRefractionHeight` | 0–48 | 12 | 边缘折射带宽度（参考库 `refractionHeight`） |
| `liquidGlassRefractionAmount` | 0–40 | 24 | 边缘把背景推开多远（参考库 `refractionAmount`） |
| `liquidGlassDispersion` | 0–10 | 0 | 红蓝通道分离（参考库 `chromaticAberration`） |
| `liquidGlassRadius` | 8–40 | 24 | 弹窗 / 菜单 / 输入框的玻璃圆角；24px 接近原版观感 |
| `liquidGlassRim` | 0–100 | 60 | 镜面高光强度 |
| `liquidGlassSheen` | 0–100 | 0 | 流动光泽强度（0 = 不启动动画） |
| `liquidGlassSheenSpeed` | 4–30 | 22 | 流动光泽移动一周的秒数，越小越快 |
| `liquidGlassShadow` | 0–100 | 60 | 容器在背景上的投影强度 |
| `liquidGlassDepth` | 布尔 | `true` | 深度效应：底部内阴影，模拟玻璃厚度 |

**应用界面**（多选，默认开启弹窗 / 菜单 / 输入框）：

| 键 | 默认 | 界面 |
| --- | --- | --- |
| `liquidGlassSurfaceDialog` | 开 | 弹窗（`[role=dialog]`） |
| `liquidGlassSurfaceMenu` | 开 | 菜单（`[role=menu]`） |
| `liquidGlassSurfaceComposer` | 开 | 输入框（会话输入区卡片） |
| `liquidGlassSurfaceSidebar` | 关 | 侧边栏 |
| `liquidGlassSurfaceHeader` | 关 | 顶栏 |
| `liquidGlassSurfaceCode` | 关 | 代码块 |

- **CSS 材质的边缘折射只作用于静态大表面**（弹窗、输入框、侧边栏、顶栏）；菜单与代码块只做分层玻璃（WebGL 引擎下由引擎按表面绘制）。菜单不做边缘透镜，避免把下方亮色滑杆折成一条蓝边。
- 侧边栏的材质画在 `::before` 层而不是元素本身：元素上的 `backdrop-filter` 会成为 `position: fixed` 子元素的包含块，把折叠按钮顶进品牌行。
- **参数即时持久化**：与外观草稿不同，液态玻璃的开关 / 滑杆直接写入 settings；拖动滑杆按 240ms 防抖，松手后落盘，拖拽过程只改 CSS 变量保持顺滑。`恢复默认` 会 unset 全部材质字段（材质回到关闭）。
- 页脚的「恢复默认」只重置主题字段，**不重置液态玻璃**；液态玻璃有自己的「恢复默认」。

**渲染引擎**：

- `glass: light`（四个轻玻璃预设）且 WebGL2 可用时，所选表面交给参考站的 **WebGL2 液态玻璃引擎**：真实透镜折射、磨砂、边缘色散、镜面反射与投影；每个表面一张 canvas，从实时 DOM 采样背景。
- WebGL2 不可用、上下文丢失，或档位不是 `light` 时，自动回退到 **CSS 材质**：`backdrop-filter` 模糊 / 饱和 / 亮度 + 基于圆角 SDF 的 SVG 位移透镜 + 多通道色散 + 1px 镜面高光 + 流动光泽 + 底部深度阴影。
- 材质开启时，`#root` 的全屏 `backdrop-filter` 会关闭（否则第二层全屏模糊会抹掉材质要位移的细节），每个表面自己采样背景。

#### 玻璃档位与模糊解析

`glass` 是玻璃档位；`wallpaperBlur` 是 `#root` 的模糊半径。解析顺序固定：

| 档位 | 模糊 | 饱和度 | 气质 |
| --- | --- | --- | --- |
| `off` | 0px | 1.0 | 不透明，无玻璃 |
| `light` | 6px | 1.15 | 轻微玻璃；液态玻璃开启时走 WebGL 引擎 |
| `frosted` | 14px | 1.25 | 强毛玻璃（默认） |
| `mica` | 22px | 1.1 | 柔和静态质感，保留壁纸色相 |

1. **显式 `wallpaperBlur` 永远优先**：raw config 或命中的预设里出现数值时，使用该值（钳制到 0–60），不再看档位默认半径。
2. 未显式设置时，模糊半径取档位默认值；饱和度**始终**来自档位。
3. 预设点击走同一条解析：预设若没有 `wallpaperBlur`，就按它的 `glass` 决定半径。
4. loader 层显式设置的半径会被「钉住」：预设或配置再给出 `glass` 档位，也不会悄悄重写已钉住的半径。
5. 液态玻璃另有一套 `liquidGlassBlur`（材质自身的表面模糊），与 `wallpaperBlur` 相互独立；材质开启时根节点的这层模糊关闭。

#### 外观配置项

所有字段均可选；显式值永远覆盖预设（合并顺序 `DEFAULTS ← 预设 ← 配置`），数值统一钳制。

| 键 | 类型 | 默认值 | 页面位置 | 含义 |
| --- | --- | --- | --- | --- |
| `preset` | string | `''` | 仅配置 | 预设 id；`''` = 不使用预设 |
| `wallpaper` | string | `''` | 背景 | 壁纸 URL / 路径；空 = 关闭壁纸 |
| `wallpaperBlur` | number 0–60 | 档位默认 | 仅配置 / 预设 | `#root` 模糊半径；显式值优先于档位 |
| `glass` | enum | `frosted` | 仅配置 / 预设 | `off` / `light` / `frosted` / `mica` |
| `accent` | string | `#4176e6` | 色彩 | 强调色，整套色阶由它派生 |
| `autoAccent` | boolean | `false` | 色彩 | 从壁纸自动派生强调色 |
| `surfaceOpacity` | number 0–100 | `100` | 表面 | 主表面不透明度 |
| `sidebarOpacity` | number 0–100 | `100` | 表面 | 侧栏不透明度 |
| `chatSurfaceOpacity` | number 0–100 | `100` | 表面 | 聊天列不透明度（`--dsw-chat-surface`） |
| `inputOpacity` | number 0–100 | `100` | 表面 | 输入框不透明度 |
| `codeBlockOpacity` | number 0–100 | `100` | 表面 | 代码块 / 行内代码不透明度 |
| `darkSurfaceOpacity` | number 0–100 | 跟随 `surfaceOpacity` | 表面 | 暗色模式表面不透明度 |
| `gradient` | string | `''` | 背景 | 亮色模式叠加在壁纸上的渐变；空 = 无 |
| `darkScrim` | number 0–100 | `0` | 背景 | 暗色模式壁纸遮罩强度 |
| `fontFamily` | string | `''` | 排版 | 界面字体栈；空 = 主题默认 |
| `codeFontFamily` | string | `''` | 排版 | 代码字体栈；空 = 主题默认 |
| `fontScale` | number 0.9–1.1 | `1` | 排版 | 整界面字号缩放，步进 0.05 |
| `scrollbarAccent` | boolean | `false` | 质感 | 滚动条使用强调色 |
| `vignette` | boolean | `false` | 质感 | 应用根节点内嵌晕影 |
| `cornerRadius` | enum | `inherit` | 仅配置 / 预设 | `inherit` / `sm` / `md` / `lg` / `xl` |
| `surfaceShadow` | enum | `inherit` | 仅配置 / 预设 | `inherit` / `none` / `soft` / `medium` / `strong` |
| `focusGlow` | enum | `inherit` | 质感 | `inherit` / `on` |
| `wallpaperTone` | enum | `inherit` | 背景 | `inherit` / `soft` / `dim` / `bright` |
| `darkAccent` | string | `''` | 色彩 | 暗色强调色；空 = 跟随主强调色 |
| `customCss` | string | `''` | 仅配置 | 原样追加的自定义 CSS（逃生舱） |
| `customVars` | object | `{}` | 仅配置 | 额外写到 `<html>` 的 CSS 自定义属性（逃生舱） |

完整示例：

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage, history, markdown, motion, marketplace]
    preset: 'ink-teal'
    wallpaper: 'https://example.com/wall.jpg'
    glass: 'light'             # 或显式 wallpaperBlur: 8
    autoAccent: true
    chatSurfaceOpacity: 70
    motionStyle: 'fade-up'
    historyPosition: 'right'
    historyLimit: 10
    renderUserMarkdown: true
    liquidGlassEnabled: true
    liquidGlassBase: 30
    liquidGlassSurfaceSidebar: true
    customCss: |
      .some-hashed-class { border-radius: 16px; }
    customVars:
      '--my-accent-soft': 'rgb(255 127 178 / 0.3)'
```

其余设置键（快捷键、历史条、动效、插件市场等）见对应章节的表格。

---

### 快捷键（设置 → 快捷键）

![快捷键页：录制的动作、默认工作区与模型直达](assets/shortcuts.png)

新增的设置页，提供可自定义的键位绑定。草稿先暂存，点 `保存` 才写入 `ui-custom` settings 并立即生效，**无需重启**；每行的「恢复默认」丢弃该行未保存的改动、回到当前已保存值，保存后空值会 unset（重新继承 loader 配置）。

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

### 动效（设置 → 动效）

![动效页：三套预设与各类动效开关 / 样式](assets/motion.png)

为 Web 客户端的各个界面提供 Apple 风格的入场动效。每一类动效都有**独立的开关与样式选择**，互不牵连；也可一键应用整套预设。开关与样式存于 `ui-custom` settings 命名空间，修改实时生效。

**三套一键预设**：

| id | 名称 | 组合 |
| --- | --- | --- |
| `fluid` | 流畅 | 对话 `rise-scale`、侧栏 `slide-left`、选中框开、新建对话 `reveal`、设置动效开 |
| `elegant` | 优雅 | 对话 `blur-in`、侧栏 `fade`、选中框开、新建对话 `bloom`、设置动效开 |
| `minimal` | 极简 | 对话 `fade`、侧栏 `fade`、选中框关、新建对话 `fade`、设置动效关 |

**对话入场动效**：载入或切换对话时，消息逐行错峰出现，而不是瞬间跳出；每次切换都会重放。6 种样式：`fade-up` 淡入上浮（默认）、`fade` 轻柔淡入、`rise-scale` 上浮放大、`slide-in` 右侧滑入、`blur-in` 模糊显影、`scale-in` 轻盈缩放。

**侧边栏动效**：打开 Web 时侧边栏会话树逐项层叠出现，展开工作区时行项浮现；4 种样式：`slide-left` 左侧滑入（默认）、`fade` 轻柔淡入、`expand` 纵向展开、`slide-down` 自上而下。

**选中框动效**：切换对话时，当前会话行描出**常驻的选中框**；关闭后完全移除。

**新建对话动效**：新建对话时，欢迎界面与输入区柔和入场；4 种大表面样式：`reveal` 轻柔显影（默认）、`fade` 轻柔淡入、`bloom` 柔和绽放、`zoom` 柔和缩放。

**设置界面动效**：打开设置时面板从左下角向中间扩张、关闭反向收缩；切换左侧标签时高亮与页面内容淡入。可单独关闭，关闭后设置面板立即出现 / 消失。

所有动效都尊重系统「减弱动态效果」（`prefers-reduced-motion`），开启时自动降级为短暂淡入。

> 旧版的三款开关外观（`switchStyle: standard` / `rocker` / `bloom`）已由统一的玻璃开关取代；旧配置仍可读取（`ink` 也会归一到 `standard`），但动效页不再提供款式选择。

---

### 插件市场（设置 → 内置插件 → 插件市场）

插件市场只列出**第三方** DSH 插件（DeepSeek 内置包已在 roster 中，不在此列出）。条目按以下顺序合并，同一个 id 以先出现者为准：

1. 配置的 `marketplaceUrl`：原始 JSON 清单 URL，可多个（逗号或换行分隔）；
2. 配置的 GitHub 仓库地址：自动探测 `main` / `master` 分支上的 `marketplace.json`；都没有时读取仓库元数据（名称、描述、`package.json`）生成条目；
3. GitHub 自动发现：搜索带 `dsh-plugin` topic、且仓库名以 `dsh-` 开头的仓库，按星标排序后追加。

`discoverGitHub` 默认 `false`，需要显式开启；`discoverSort` 可选 `stars`（默认）/ `date`；`discoverLimit` 默认 30（1–100，页面提供 10 / 20 / 30 / 50 四档）。市场页提供刷新、来源与总数、错误明细（逐个来源显示网络 / HTTP / 清单格式错误）。

- 点「安装」会把 `- insert:` YAML 复制到剪贴板，粘贴到 `~/.dsh/profiles/web/cordis.patch.yml` 即生效（该文件被实时监听，无需重启）。
- 已安装的包（通过插件 inventory 判断）显示「已安装」，安装按钮禁用。
- 「更多」菜单可打开 GitHub 仓库或复制 npm 包名。

> **本节没有截图**：编写时默认清单源没有返回有效清单，页面显示「清单加载失败」，因此没有沿用旧版市场截图。页面本身可正常打开；把 `marketplaceUrl` 指向自己的清单 / GitHub 仓库，或在可访问 GitHub 的网络下再验证即可。该失败状态也是可诊断的（错误列表会列出每个来源的失败原因）。

---

### 通用设置新增项

![通用设置：历史条位置 / 条数、Markdown 渲染](assets/general-settings.png)

在「设置 → 通用设置」里新增：

**历史条位置 / 历史记录条数**

| 键 | 选项 | 默认 | 说明 |
| --- | --- | --- | --- |
| `historyPosition` | `left` / `right` / `off` | `off` | 侧边历史条的位置；`off` 隐藏 |
| `historyLimit` | 5 / 10 / 20 / 全部 | 10 | 显示最近多少条；「全部」= 0 |

- 历史条是浮动在对话边缘的**波纹条**：悬停时当前条拉长、邻近条收窄成波峰；悬停显示气泡（该段问题摘要 + 相对时间）；点击平滑跳转到对应消息；当前阅读位置有一条淡淡的强调色。
- 左侧历史条会跟随侧边栏实际宽度（拖拽 / 折叠后重新锚定）；右侧锚定对话右边缘。
- 会话很长时会向后分页加载，最多画约 120 条（再多的条会变成亚像素宽度、无法单独点击）；空会话不渲染。
- **悬挂**：在消息操作行（复制 / 分支之间）可把某段对话悬挂到历史条上。被悬挂的回合忽略条数限制、始终显示，并带强调色边框；按会话存储在 `pinnedTurns`。历史条关闭时，悬挂按钮隐藏。

**用户消息 Markdown 渲染**

- 默认关闭；开启后你发送的消息（以及插话 / steering 消息）按 Markdown 渲染：标题、列表、代码块、`@子代理` / `@技能` 引用、图片等。
- 关闭时与原生纯文本外观一致。
- 图片有 alt 与加载失败提示；不会影响助手消息的渲染。

---

### 兼容性与注意事项

- **DSH 0.2.2 宿主**：0.2.x 不再暴露 `settingsScope` 服务，插件自带 `settings-scope.ts`，通过 `remote.settings` 读写，并实现批量写入、unset、乐观更新与失败回滚。
- **DSH 0.1.2+ 客户端 bundle 兼容**：客户端 bundle 不再 `require('@deepseek-ai/dsh-client-runtime/client')`；插件内置等价的 snapshot store（`snapshot-store.ts`），行为不变。
- profile 的 `cordis.patch.yml` 改动需要重启 `dsh web` 才生效；插件自己的设置页修改**实时生效**、无需重启。
- 壁纸必须能被浏览器访问（放在 Web 静态根目录下，或外部 URL）；`autoAccent` 还要求壁纸允许跨域读取。
- 主题覆盖整体由 `html[data-dsu-active='1']` 门控；配置完全中性时门控会被移除，界面与原生逐字节一致。
- 全局 UI 层（`global-ui.module.css`）只改表面属性（圆角、背景、inset 描边、阴影、过渡），不改高度 / 内边距，避免布局跳动；宿主类名用属性子串选择器（CSS Modules 会哈希裸类名）。
- 液态玻璃引擎表面不要再加 `box-shadow`，会被引擎规则覆盖；需要投影时用引擎自己的 shadow 变量。
- 轻玻璃（`glass: light`）需要 WebGL2；不可用或上下文丢失时自动回退到 CSS 材质，界面不会消失。
- 旧的 `switchStyle` 配置仍可加载（`ink` 归一到 `standard`），但界面已统一为玻璃开关。
- 插件市场依赖网络与清单源；默认源缺失或不可达时会显示可诊断的「清单加载失败」。

---

### 开发（自行构建）

```bash
pnpm install
pnpm build      # tsc 刷新 lib/types 声明 + tsdown 打包 lib/ 产物
pnpm test       # vitest：299 项测试（21 个测试文件）
pnpm typecheck  # tsc --noEmit（对公共 registry 的 @deepseek-ai/* 版本偏差可能报错）
```

- 构建已自包含（`tsdown.config.ts` 不引用仓库外文件）。`pnpm build` 允许 `tsc` 在公共 npm 的 `@deepseek-ai/*` 版本偏差下继续产出（rolldown 转译不做类型检查）；测试与产物回归是主要验收面。
- 客户端产物必须是**单文件** `lib/client.js`；出现动态 `import()` 生成的 `usage-overlay-*.js` 之类 chunk 时，插件加载器不会加载它们。
- CSS Module 构建保持 `minifyWhitespace + minifySyntax`，不要改回 `minify: true`，否则类名会压缩成 `e` / `i` 并跨文件碰撞。
- pnpm 的 `file:` 依赖是拷贝而不是软链：重建后把 `lib/client.js`、`lib/client.js.map`、`lib/index.js` 同步到 profile 的 `node_modules/@linrx-223/dsh-LiquidGlass-ui/lib/`。
- 本文截图均来自当前构建（DSH 0.2.2 桌面端、深色主题、1280×822 视口、1.5× DPR），未沿用旧版截图；预设画廊截图处于「预览中」状态，用于展示「当前」标记与即时应用效果。

---

### 工作原理

- 浏览器半区先解析 `preset`（`presets.ts`），按 `DEFAULTS ← 预设 ← 配置` 合并并对每个字段做钳制（`config.ts`），再把 `--dsu-*` 自定义属性写到 `<html>`（`apply.ts`）。runner 会把 roster 行的 `config` 作为 `apply(ctx, config)` 的第二个参数传入。
- 样式表 `custom.module.css` 消费这些变量，用比主题表更高优先级的选择器在 `body` / `body[data-ds-dark-theme]` 上重新声明主题 token，插件总是赢得级联，且不修改任何插件或 shell 源码。
- 毛玻璃给 `#root` 加 `backdrop-filter`，半透明表面透过它显示壁纸。液态玻璃开启时，`#root` 的这一层会被关闭（材质在每个表面上自己采样背景），表面透明度改由材质按 `100 - liquidGlassBase` 缩放。
- 预设缩略图与迷你预览共用一套纯绘制模型（`preset-preview.ts`）：把 `CustomThemeConfig` 变成 `--pv-*` 自定义属性，样式表据此按真实层数作画，所以预览不能与点开后的界面各说各话。
- 液态玻璃分两层实现：`liquid-glass.ts` 负责 CSS 材质（SVG 位移透镜、镜面高光、流动光泽、深度阴影）与档位解析；`webgl-layer.ts` 是参考站 WebGL2 引擎的 DSH 适配层（每表面一张 canvas，从实时 DOM 采样背景）。WebGL2 不可用时 CSS 材质接管。
- 玻璃控件（`controls/glass/`）与全局 UI 层（`global-ui.module.css`）共同把参考站的玻璃语汇推广到整个壳层：开关、滑杆、输入框 / 搜索、下拉 / 选择器、按钮、卡片、徽标、分段控件、手风琴、多选复选框与轻提示；控件尺寸统一适配 DSH 的 32px 标准高度。
- 设置作用域（`settings-scope.ts`）基于 `remote.settings` 做乐观写入：带 revision 校验、失败回滚、批量写入与 unset；外观页的草稿预览不写 settings，只有 `保存` 才落盘。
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
│       ├── presets.ts            # 六套主题预设
│       ├── font-presets.ts       # 五套字体搭配
│       ├── apply.ts              # config → DOM（--dsu-*、customCss、customVars）
│       ├── custom.module.css     # 主题 token 覆盖
│       ├── global-ui.module.css  # 壳层全局玻璃重绘
│       ├── appearance/           # 外观页、控制器、预览、液态玻璃面板
│       ├── liquid-glass/         # CSS 材质 + WebGL2 引擎适配
│       ├── controls/glass/       # 玻璃控件套件
│       ├── settings/             # 快捷键页与设置行
│       ├── usage/                # 用量页与浮层
│       ├── history/              # 历史条与通用设置行
│       ├── pin/                  # 悬挂动作
│       ├── markdown/             # 用户消息 Markdown
│       ├── marketplace/          # 插件市场
│       └── motion/               # 动效引擎与设置页
├── tests/                        # 299 项 vitest 测试
├── assets/                       # README 截图
├── scripts/build.mjs             # tsc + tsdown 构建驱动
└── tsdown.config.ts              # 自包含打包配置
```

### 许可

MIT。视觉语言与部分算法参考以下 MIT 项目，上游文件保留其原始版权与许可声明：

- [LiquidGlass-Vue](https://github.com/TuDouPn/LiquidGlass-Vue)（玻璃控件与页面语汇）
- [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（WebGL2 引擎与 DOM 快照）
- [Kyant0/AndroidLiquidGlass](https://github.com/Kyant0/AndroidLiquidGlass)（液态玻璃视觉语言）
- Glisse / Glass HQ liquid-glass / Liquid Glass Studio（引擎中的部分光学与动效参数）

---

## English

### Overview

Dsh-LiquidGlass-ui is a pure front-end appearance and productivity plugin for the DSH web client: a live appearance preview with a one-click preset gallery, a liquid-glass material with a matching glass control kit, customizable keyboard shortcuts, usage statistics, motion, a floating history strip, user-message Markdown rendering, and a plugin marketplace. Everything is applied through the settings namespace and `--dsu-*` variables — **zero shell source edits**.

The plugin is composed of seven **independent** feature modules: `appearance`, `shortcuts`, `usage`, `history`, `markdown`, `marketplace`, and `motion`. Use the `features` whitelist in the plugin config to choose which to install:

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage]   # install only appearance + shortcuts + usage
```

When `features` is absent or empty, all seven features are enabled. An unlisted feature registers no settings page, rows, or DOM effects.

**Default state** (with no configuration):

| Module | Default |
| --- | --- |
| Appearance | Neutral: no wallpaper, gradient, accent, or surface-opacity override; the UI stays stock |
| Shortcuts | Send `Enter`, newline `Shift+Enter`; every other action unbound |
| Usage | Settings page available; the overlay shortcut is unbound |
| History | Off (`historyPosition: 'off'`) |
| Markdown | Off (user messages keep the stock plain-text look) |
| Marketplace | Settings page available; needs a reachable catalog source or GitHub |
| Motion | On (conversation / sidebar / selection / new conversation / settings) |

![Appearance: live preview and the one-click preset gallery](assets/preview-mini.png)

### v1.42.1 release notes

- **DSH 0.3 material unification**: `MenuSurface` popovers (account menu, model/command/dropdown menus) now take the plugin's menu-tier glass while their Host inner `.material` layer is hidden — fixing the solid gray slab inside the plugin rim and the double glass applied to a search menu's inner `role=menu`. Other surfaces still painting the Host recipe (`--dsw-specific-menu` + `blur(40px) saturate(150%)`: todo/queue/goal/worktree dock cards, timeline dock, cordis panel, schedule catalog, HoverCard previews and third-party panels) are discovered and unified to the same menu-tier glass.

### v1.42.0 release notes

- **Performance**: dragging a material slider now takes a fast path — each tick writes only the changed CSS variables instead of re-sweeping third-party overlays; overlay and lens sweeps coalesce per frame, displacement maps are LRU-cached; saving appearance is one batched scope write (no 22-way per-field fan-out); preset matching is precomputed, the live preview thumbnail is memoized with containment, `applyConfig` skips unchanged writes and caches wallpaper accent extraction; the five DOM enhancers share one poll ticker (paused while hidden); the upstream WebGL engine is refreshed to v4.0.3.
- **Signature motion**: press glow (a soft light blooms at the press point of controls inside dialogs, menus and the composer; menu choices take the lighter selection light), GlassSwap letter-by-letter blur swap (glass select trigger, send-key state labels), one-shot rise entrance for adopted overlay panels, and hold-to-confirm (Reset and the preset remove action require a ~0.6 s hold; releasing early cancels; keyboard hold supported).

### v1.41.3 release notes

- The GlassCheckbox skin no longer applies to Markdown task lists inside the conversation transcript (`[data-chat-flow]` / `[data-chat-anchor-key]` checkboxes keep the host's native rendering); GlassCheckbox stays unchanged in settings, usage pages, dialogs and other surfaces.

### v1.41.2 release notes

- **Nine-state thinking-orb preview**: Settings → Motion now shows the full showcase under "Thinking orb" — a large phase pill above a 3×3 grid of all nine states (Waiting / Listening / Thinking / Planning / Searching / Connecting / Working / Solving / Writing); click any state to preview the particle morph live.
- Completed the live phase mapping: generic tool calls show "Connecting…" and streaming reasoning shows "Solving…"; compatible with DSH 0.3.0-rc.5.

### v1.41.1 release notes

- Fixed the intermittent "A value was not written to the settings" banner on liquid-glass knobs: settings writes are serialized and retry Host revision conflicts by re-reading the revision; one rejected write no longer disables later writes, and the banner clears after the next accepted write.

### v1.41.0 release notes

- **Native control glass skins**: stock settings `checkbox` / `select` controls are overlaid with GlassCheckbox / GlassSelect while keeping native focus, keyboard, form semantics and value write-back.
- **Thinking orbs**: running turns show a 22px particle glass orb with a phase capsule (thinking / searching / working, …), toggleable in Settings → Motion.
- **Composer glass actions**: a clear button (Lexical clear) and a send-button state machine (sending / sent / failed-retry).
- **Automatic overlay glass**: third-party `role=dialog` / `aria-modal` / native `<dialog>` overlays are detected, full-viewport masks resolve to their inner card, and opaque inner plates are flattened — fixing the "flat dark panel inside a glass ring" look on the fee dialog and others. Menus and dialogs get a wider frost, face wash and dark-mode lift so they no longer read as solid gray slabs.
- Fixed the embedded plugin-market sticky header / category bar letting cards show through; package and repository renamed to `@linrx-223/dsh-LiquidGlass-ui`.

### Feature modules

| Module | Where | What |
| --- | --- | --- |
| `appearance` | Settings → Appearance | Live preview, preset gallery, background / color / surfaces / typography / refinement, liquid glass |
| `shortcuts` | Settings → Shortcuts | New conversation, model switch, thinking effort, send / newline gestures, usage panel, default workspace, direct model jumps |
| `usage` | Settings → Usage; any-screen overlay | Time window and model filter, KPIs, usage trend, session ranking |
| `history` | Settings → General; conversation edge | Floating history strip position / count, click-to-jump, pinned turns |
| `markdown` | Settings → General; user messages | Markdown rendering for user and steering messages |
| `marketplace` | Settings → Plugins → Marketplace | Third-party catalog, GitHub discovery, one-click install YAML |
| `motion` | Settings → Motion | Conversation / sidebar / selection / new-conversation / settings motion and three presets |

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
    wallpaper: '/my-wall.jpg'
    wallpaperBlur: 14
```

Then restart `dsh web`. The artifacts (`lib/`) ship in the repository, so installs never need to build.

> If the install fails with `pnpm: Command failed ... git ls-remote`, that is usually flaky connectivity to GitHub — retry or configure a proxy. If it asks for `allowBuilds`, add the key it prints to `~/.dsh/profiles/web/pnpm-workspace.yaml` and re-run the install command.

---

### Appearance (Settings → Appearance)

The page is organized top to bottom:

1. **Live preview** — a mini UI that follows the draft;
2. **One-click presets** — six cards, a search field, and “Save as my preset”;
3. **Background** — wallpaper, tone gradient, dark scrim, wallpaper tone;
4. **Color** — accent, harmony palette, auto accent, dark accent;
5. **Surfaces** — six opacity sliders;
6. **Typography** — font pairings, UI / code stacks, font scale;
7. **Refinement** — focus glow, accent scrollbar, inset vignette;
8. **Liquid glass** — master switch, material presets, 13 knobs, surfaces, reset;
9. **Footer** — Reset, Preview, Save (Cancel preview while previewing).

**Editing previews live**: dragging any control renders the draft onto the real UI immediately and enters preview mode (no need to press Preview first). Only `Save` writes to settings; `Cancel preview` restores the saved theme (the draft stays staged so you can keep tuning); the footer `Reset` unsets every theme field, reverting to the loader config (the neutral stock look when nothing is configured). Each parameter group also has “Reset group”, which writes that group's neutral values into the draft.

> The top of the Appearance page reserves the `settings.appearance.item` slot for `ui-theme`'s theme preference. The current DSH build puts Light / Dark / System at the top of **General settings**, so the slot renders no content in this version; it does not affect this page.

#### Live preview

The preview is a miniature window painted in the real layer order: canvas → body surface → wallpaper → tone → gradient → dark scrim → window frame → the two columns' translucent fills. It follows the draft's wallpaper, gradient, dark scrim, wallpaper tone, surface opacities, glass level, radius / shadow, accent, fonts, and font scale. With liquid glass on, the surface alphas are also scaled by the material context.

- **Random inspiration** generates a harmonious theme (accent, gradient, surfaces, and refinement) and previews it immediately. It belongs to no preset card, so no card is marked “Current”.
- The “Preview” badge on the mini window is just a preview marker; it does not mean saved.
- **Fullscreen preview**: the footer `Preview` closes Settings and paints the draft onto the real app; only a small “Press F2 to exit preview” pill remains. `F2` exits preview and reopens Settings on the Appearance page, where you can `Save` or `Cancel preview`.

#### One-click preset gallery

![Preset gallery: clicking applies instantly; the current card is marked “Current”](assets/appearance-presets.png)

Six built-in presets, each a complete color and texture scheme (a preset ships no wallpaper — the gradient is the base; your own `wallpaper` still layers under it):

| id | Name | Glass level | Accent | Key traits |
| --- | --- | --- | --- | --- |
| `ink-teal` | Ink Teal | `light` | `#1e8f7e` | jade gradient, large radius, soft shadow, focus glow |
| `ink-blue` | Ink Blue | `light` | `#3f63d8` | deep blue gradient, medium radius, soft shadow, focus glow |
| `dusty-rose` | Dusty Rose | `light` | `#c2788f` | dusty-rose gradient, warm and gentle |
| `apricot-gold` | Apricot Gold | `light` | `#c0863c` | apricot-gold gradient, understated warmth |
| `mist-gray` | Mist Gray | `frosted` | `#64728e` | slate-mist gradient, vignette, medium shadow |
| `ink-violet` | Ink Violet | `frosted` | `#8268c4` | ink-violet gradient, vignette, medium shadow, dark accent |

- Every card is a **miniature window**, not a swatch: it layers the real interface's paint order, so lightness, hue, radius, and translucency match the interface after the click. The thumbnail does not model liquid-glass blur / refraction — the live preview and the real UI show that.
- **Click applies immediately**: clicking a card applies the preset to the whole interface and loads its values into the form below (the wallpaper clears so the gradient becomes the base). The card is tagged “Current” and painted from **the theme actually on screen**, so it keeps mirroring the draft while you tune the sliders instead of falling back to factory values.
- `Save` persists it; `Cancel preview` reverts to the saved theme (if it exactly matches a card, “Current” returns to that card; otherwise no card is marked). If you keep tuning after entering from a card, that card stays “Current”; a theme from “Random inspiration” belongs to no card, so no card is marked.
- **Search presets** filters shipped presets by localized name or description, and “My presets” by name.
- **My presets**: name the look and click “Save as my preset” to store the current draft's **theme fields** (not the liquid-glass material) in settings. Saved presets join the gallery; the `✕` on a card removes it.
- More art choices will extend `src/client/presets.ts`.

#### Background

| Row | Meaning |
| --- | --- |
| Wallpaper | URL or web-reachable path; empty disables the wallpaper |
| Tone gradient | CSS gradient as the theme base, layered over the wallpaper (if any); empty = none |
| Dark scrim | Scrim strength over the wallpaper in dark mode, 0–100 |
| Wallpaper tone | `Original` / `Soft` / `Dim` / `Bright`; adds a tone layer over the wallpaper |

The Appearance page currently has **no standalone glass-level selector**: `glass` comes from a preset or the profile config. See “Glass levels and blur resolution” below.

#### Color

- **Accent color**: color picker + hex input; the whole deepseek ramp is derived from it.
- **Harmony palette**: neighboring / complementary / triadic shades derived from the current accent — click to pick.
- **Auto accent from wallpaper**: samples the wallpaper's dominant color and overrides the accent. The wallpaper must allow cross-origin reads (CORS); on failure the explicit accent is kept.
- **Dark-mode accent**: empty inherits the main accent in dark mode; set it to override there only.

#### Surfaces

Six 0–100 sliders: main surface, sidebar, chat column, composer, code block, and dark surface opacity.

- Dark surface opacity **follows the main surface** by default; it becomes independent only after you drag it (or set `darkSurfaceOpacity` explicitly in config).
- With liquid glass on, these percentages still apply: the material scales each surface's transparency by `100 - liquidGlassBase`, so a higher Translucency lets more through.

#### Typography

| id | Name | UI font | Code font |
| --- | --- | --- | --- |
| `default` | Default | system / theme | system / theme |
| `harmony` | Harmony | HarmonyOS Sans SC | HarmonyOS Sans Mono |
| `misans` | MiSans | MiSans | JetBrains Mono |
| `lxgw` | WenKai | LXGW WenKai | LXGW WenKai Mono |
| `source-han` | Source Han | Source Han Sans / Noto Sans SC | Fira Code |

Picking a pairing writes both stacks; either stack can still be edited by hand. The stacks include CJK fallbacks, so missing faces are skipped automatically. **Font scale** is 0.9–1.1 in 0.05 steps (×1.00 = stock size).

#### Refinement

- **Focus glow**: adds an accent-colored ring to keyboard focus.
- **Accent scrollbar**: tints the scrollbar with the accent.
- **Inset vignette**: a soft inset vignette on the app root.

`cornerRadius` and `surfaceShadow` are **not in this form**; they are config / preset-level knobs (presets use them, and a profile config can override them).

#### Liquid glass

![Liquid-glass block: master switch, material presets, material / edge / light knobs](assets/appearance-liquid-glass.png)

Liquid glass swaps the selected surfaces for a glass material: backdrop blur / saturation, edge refraction, dispersion, specular rim, moving sheen, and a bottom depth shadow. **The background stays the stock dark one**; the material never paints its own wallpaper.

- **Enable liquid glass**: master switch; off restores the stock look.
- **Material presets**: apply a full set of values in one click; every value stays editable (preset changes fade over 180ms, slider drags do not).

| id | Name | Characteristics |
| --- | --- | --- |
| `clear` | Clear | Thin and transparent: translucency 0, fill 6, blur 2, specular rim 75, sheen 45, speed 9s, radius 26, shadow 45 |
| `frosted` | Frosted | Balanced everyday material: translucency 20, fill 10, blur 3, specular rim 60, sheen 25, speed 22s, radius 24, shadow 60 |
| `thick` | Thick | Heavy glass: translucency 35, fill 16, blur 6, dispersion 6, specular rim 85, sheen 35, speed 16s, radius 30, shadow 80 |

**Knobs** (grouped as Material / Edge / Light):

| Key | Range | Default | Meaning |
| --- | --- | --- | --- |
| `liquidGlassBase` | 0–100 | 0 | Translucency: 0 keeps the stock dark base; higher values let more of the underlying content through |
| `liquidGlassFill` | 0–60 | 10 | Opacity of the glass body itself |
| `liquidGlassBlur` | 0–60 | 2 | Surface blur radius (the material's own blur, independent of `wallpaperBlur`) |
| `liquidGlassSaturate` | 100–300 | 150 | How strongly the backdrop color is enriched |
| `liquidGlassBrightness` | 80–140 | 100 | Overall lightness of the glass |
| `liquidGlassRefractionHeight` | 0–48 | 12 | Width of the edge refraction band (`refractionHeight` in the reference library) |
| `liquidGlassRefractionAmount` | 0–40 | 24 | How far the edge pushes the backdrop (`refractionAmount`) |
| `liquidGlassDispersion` | 0–10 | 0 | Red/blue channel split (`chromaticAberration`) |
| `liquidGlassRadius` | 8–40 | 24 | Glass corner radius for dialogs / menus / the composer; 24px is close to stock |
| `liquidGlassRim` | 0–100 | 60 | Specular rim strength |
| `liquidGlassSheen` | 0–100 | 0 | Moving sheen strength (0 = no animation) |
| `liquidGlassSheenSpeed` | 4–30 | 22 | Seconds per sheen cycle; smaller is faster |
| `liquidGlassShadow` | 0–100 | 60 | Shadow cast on the backdrop |
| `liquidGlassDepth` | boolean | `true` | Depth effect: inner bottom shadow suggesting glass thickness |

**Surfaces** (multi-select; dialogs / menus / composer are on by default):

| Key | Default | Surface |
| --- | --- | --- |
| `liquidGlassSurfaceDialog` | On | Dialogs (`[role=dialog]`) |
| `liquidGlassSurfaceMenu` | On | Menus (`[role=menu]`) |
| `liquidGlassSurfaceComposer` | On | Composer (the conversation input card) |
| `liquidGlassSurfaceSidebar` | Off | Sidebar |
| `liquidGlassSurfaceHeader` | Off | Header |
| `liquidGlassSurfaceCode` | Off | Code blocks |

- **CSS edge refraction only applies to static large surfaces** (dialogs, composer, sidebar, header); menus and code blocks get the layered glass only (the WebGL engine draws each selected surface itself). Menus deliberately skip the edge lens so a bright slider behind them cannot fold into a blue band along the rim.
- The sidebar material paints on a `::before` layer rather than the element: a `backdrop-filter` on the element would become the containing block for its `position: fixed` descendants and push the collapse button into the brand row.
- **Knobs persist immediately**: unlike the theme draft, the liquid-glass switch and sliders write straight to settings; slider drags are debounced by 240ms, with CSS variables updated during the drag for smoothness. `Reset` unsets every material field (the material turns off).
- The footer `Reset` resets theme fields only, **not** liquid glass; the material has its own Reset.

**Rendering engines**:

- With `glass: light` (the four light-glass presets) and WebGL2 available, the selected surfaces are drawn by the reference site's **WebGL2 liquid-glass engine**: real lens refraction, frost, edge dispersion, specular reflection, and shadow; one canvas per surface, sampling the live DOM backdrop.
- If WebGL2 is unavailable, the context is lost, or the level is not `light`, it falls back to the **CSS material**: `backdrop-filter` blur / saturation / brightness + an SVG displacement lens rasterized from the rounded-rect SDF + multi-pass dispersion + a 1px specular rim + moving sheen + bottom depth shadow.
- With the material on, the full-screen `#root` `backdrop-filter` is switched off (a second full-screen blur would erase the detail the material displaces); each surface samples its own backdrop.

#### Glass levels and blur resolution

`glass` is the glass level; `wallpaperBlur` is the `#root` blur radius. Resolution is fixed:

| Level | Blur | Saturation | Vibe |
| --- | --- | --- | --- |
| `off` | 0px | 1.0 | opaque, no glass |
| `light` | 6px | 1.15 | subtle glass; uses the WebGL engine when liquid glass is on |
| `frosted` | 14px | 1.25 | strong frosted glass (default) |
| `mica` | 22px | 1.1 | soft static texture, keeps the wallpaper's hues |

1. **An explicit `wallpaperBlur` always wins**: when the raw config or a matched preset carries a number, that value is used (clamped to 0–60), regardless of the level's default radius.
2. Without an explicit value, the radius comes from the level; saturation **always** comes from the level.
3. A preset click resolves through the same path: a preset without `wallpaperBlur` uses its `glass` default.
4. A radius set explicitly at the loader layer is **pinned**: a preset or config that then supplies a `glass` level does not silently rewrite the pinned radius.
5. Liquid glass has its own `liquidGlassBlur` (the material's surface blur), independent of `wallpaperBlur`; the root blur is off while the material is on.

#### Appearance config keys

Every field is optional; explicit values always win over the preset (merge order `DEFAULTS ← preset ← config`), and numbers are clamped.

| Key | Type | Default | Page | Meaning |
| --- | --- | --- | --- | --- |
| `preset` | string | `''` | config only | Preset id; `''` = no preset |
| `wallpaper` | string | `''` | Background | Wallpaper URL / path; empty = off |
| `wallpaperBlur` | number 0–60 | level default | config / preset | `#root` blur radius; explicit value overrides the level |
| `glass` | enum | `frosted` | config / preset | `off` / `light` / `frosted` / `mica` |
| `accent` | string | `#4176e6` | Color | Accent color; the whole ramp is derived from it |
| `autoAccent` | boolean | `false` | Color | Derive the accent from the wallpaper |
| `surfaceOpacity` | number 0–100 | `100` | Surfaces | Main surface opacity |
| `sidebarOpacity` | number 0–100 | `100` | Surfaces | Sidebar opacity |
| `chatSurfaceOpacity` | number 0–100 | `100` | Surfaces | Chat column opacity (via `--dsw-chat-surface`) |
| `inputOpacity` | number 0–100 | `100` | Surfaces | Composer opacity |
| `codeBlockOpacity` | number 0–100 | `100` | Surfaces | Code block / inline code opacity |
| `darkSurfaceOpacity` | number 0–100 | follows `surfaceOpacity` | Surfaces | Dark-mode surface opacity |
| `gradient` | string | `''` | Background | Light-theme gradient over the wallpaper; empty = none |
| `darkScrim` | number 0–100 | `0` | Background | Dark-mode wallpaper scrim strength |
| `fontFamily` | string | `''` | Typography | UI font stack; empty = theme default |
| `codeFontFamily` | string | `''` | Typography | Code font stack; empty = theme default |
| `fontScale` | number 0.9–1.1 | `1` | Typography | Whole-UI font scale, 0.05 steps |
| `scrollbarAccent` | boolean | `false` | Refinement | Tint the scrollbar with the accent |
| `vignette` | boolean | `false` | Refinement | Inset vignette on the app root |
| `cornerRadius` | enum | `inherit` | config / preset | `inherit` / `sm` / `md` / `lg` / `xl` |
| `surfaceShadow` | enum | `inherit` | config / preset | `inherit` / `none` / `soft` / `medium` / `strong` |
| `focusGlow` | enum | `inherit` | Refinement | `inherit` / `on` |
| `wallpaperTone` | enum | `inherit` | Background | `inherit` / `soft` / `dim` / `bright` |
| `darkAccent` | string | `''` | Color | Dark-mode accent; empty = follow the main accent |
| `customCss` | string | `''` | config only | Raw custom CSS appended verbatim (escape hatch) |
| `customVars` | object | `{}` | config only | Extra CSS custom properties on `<html>` (escape hatch) |

Full example:

```yaml
- id: ui-custom
  name: '@linrx-223/dsh-LiquidGlass-ui'
  config:
    features: [appearance, shortcuts, usage, history, markdown, motion, marketplace]
    preset: 'ink-teal'
    wallpaper: 'https://example.com/wall.jpg'
    glass: 'light'             # or an explicit wallpaperBlur: 8
    autoAccent: true
    chatSurfaceOpacity: 70
    motionStyle: 'fade-up'
    historyPosition: 'right'
    historyLimit: 10
    renderUserMarkdown: true
    liquidGlassEnabled: true
    liquidGlassBase: 30
    liquidGlassSurfaceSidebar: true
    customCss: |
      .some-hashed-class { border-radius: 16px; }
    customVars:
      '--my-accent-soft': 'rgb(255 127 178 / 0.3)'
```

The remaining keys (shortcuts, history, motion, marketplace, …) are listed in their sections below.

---

### Shortcuts (Settings → Shortcuts)

![Shortcuts page: recorded actions, default workspace, and direct model jumps](assets/shortcuts.png)

A settings page for customizable keybindings. Edits are staged; `Save` writes them to the `ui-custom` settings namespace and applies them immediately, **no restart**. Each row's “Reset” discards that row's unsaved edit and returns to the currently saved value; saving an empty value unsets it (re-inheriting the loader config).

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

### Motion (Settings → Motion)

![Motion page: three presets and per-kind toggles / styles](assets/motion.png)

Apple-style entrance motion for the web client's surfaces. Every kind has its **own toggle and style picker**, independent of the others, and a one-click preset applies the whole combination. Toggles and styles live in the `ui-custom` settings namespace and apply immediately.

**Three one-click presets**:

| id | Name | Combination |
| --- | --- | --- |
| `fluid` | Fluid | Conversation `rise-scale`, sidebar `slide-left`, selection on, new conversation `reveal`, settings motion on |
| `elegant` | Elegant | Conversation `blur-in`, sidebar `fade`, selection on, new conversation `bloom`, settings motion on |
| `minimal` | Minimal | Conversation `fade`, sidebar `fade`, selection off, new conversation `fade`, settings motion off |

**Conversation entrance motion**: messages cascade in row by row when a conversation loads or switches instead of popping in at once; it replays on every switch. Six styles: `fade-up` (default), `fade`, `rise-scale`, `slide-in`, `blur-in`, `scale-in`.

**Sidebar motion**: the session tree cascades in on web load, and workspace rows fade in when their group expands. Four styles: `slide-left` (default), `fade`, `expand`, `slide-down`.

**Selection box**: switching conversations traces a **persistent selection box** on the active row; turning it off removes it entirely.

**New-conversation motion**: a brand-new conversation's welcome dialog and composer arrive softly. Four large-surface styles: `reveal` (default), `fade`, `bloom`, `zoom`.

**Settings motion**: the settings dialog expands from the lower-left and contracts on close; nav highlight and page content fade in on switch. It can be turned off on its own, in which case the panel appears and disappears instantly.

All motion respects the system “reduce motion” preference (`prefers-reduced-motion`), degrading to a short cross-fade when enabled.

> The legacy three switch appearances (`switchStyle: standard` / `rocker` / `bloom`) are superseded by one glass switch. Old configs still load (`ink` normalizes to `standard`), but the Motion page no longer offers a style row.

---

### Marketplace (Settings → Plugins → Marketplace)

The marketplace lists **third-party** DSH plugins only (DeepSeek built-ins already ship in the roster). Entries are merged in this order, first occurrence of an id wins:

1. Configured `marketplaceUrl`: raw JSON manifest URL(s), comma / newline separated;
2. Configured GitHub repo URLs: each repo is probed for `marketplace.json` on `main` / `master`; when neither exists, its metadata (name, description, `package.json`) is used;
3. GitHub auto-discovery: repos tagged `dsh-plugin` with a `dsh-` name prefix, sorted by stars, appended after the configured sources.

`discoverGitHub` defaults to `false` and must be enabled explicitly; `discoverSort` is `stars` (default) or `date`; `discoverLimit` defaults to 30 (1–100; the UI offers 10 / 20 / 30 / 50). The tab provides refresh, source and total counts, and per-source error details (network / HTTP / invalid manifest).

- **Install** copies the `- insert:` YAML to the clipboard; paste it into `~/.dsh/profiles/web/cordis.patch.yml` and it applies live (the file is watched; no restart).
- Packages already installed (via the plugin inventory) show “Installed” and the install button is disabled.
- The “More” menu opens the GitHub repo or copies the npm package name.

> **No screenshot in this section**: while writing, the default catalog source did not return a valid catalog and the page showed “Catalog failed to load”, so no old marketplace screenshot was reused. The page itself opens fine; point `marketplaceUrl` at your own manifest / GitHub repo, or verify on a network with GitHub access. The failure state is diagnosable — the error list names each source's failure reason.

---

### General settings additions

![General settings: history position / count and Markdown rendering](assets/general-settings.png)

New rows under Settings → General:

**History bar position / count**

| Key | Options | Default | Meaning |
| --- | --- | --- | --- |
| `historyPosition` | `left` / `right` / `off` | `off` | Side of the floating history bar; `off` hides it |
| `historyLimit` | 5 / 10 / 20 / All | 10 | How many recent turns to show; “All” = 0 |

- The history bar is a **wave strip** floating on the conversation edge: hovering stretches the hovered bar and tapers its neighbors into a peak; a tooltip shows the turn's question summary and relative time; clicking smooth-scrolls to that message; the current reading position carries a subtle accent tint.
- The left strip follows the rendered sidebar width (re-anchoring after drag / collapse); the right strip anchors to the conversation's right edge.
- Long conversations page backwards; at most ~120 bars are drawn (beyond that they become sub-pixel and not individually clickable). Empty sessions render nothing.
- **Pin**: from the message action row (between copy and branch) you can pin a turn onto the strip. Pinned turns ignore the count limit, always show, and carry an accent border; pins are stored per session in `pinnedTurns`. The pin button hides while the strip is off.

**User-message Markdown rendering**

- Off by default; when enabled, your messages (and steering messages) render as Markdown: headings, lists, code blocks, `@subagent` / `@skill` references, images, etc.
- When off, they keep the stock plain-text look.
- Images carry alt text and a load-failure message; assistant messages are unaffected.

---

### Compatibility and notes

- **DSH 0.2.2 host**: 0.2.x no longer exposes `settingsScope`; the plugin vendors `settings-scope.ts`, reads/writes through `remote.settings`, and implements batch writes, unset, optimistic updates, and rollback.
- **DSH 0.1.2+ client bundle compatibility**: the client bundle no longer `require`s `@deepseek-ai/dsh-client-runtime/client`; an equivalent snapshot store is vendored (`snapshot-store.ts`), behavior unchanged.
- Changes to a profile's `cordis.patch.yml` need a `dsh web` restart; the plugin's own settings pages apply immediately without a restart.
- The wallpaper must be reachable by the browser (under the web static root, or an external URL); `autoAccent` additionally needs CORS-readable wallpapers.
- The whole theme override set is gated behind `html[data-dsu-active='1']`; a fully neutral config removes the gate, leaving the UI byte-for-byte stock.
- The global UI layer (`global-ui.module.css`) changes surface properties only (radius, background, inset border, shadow, transition) — never height / padding — to avoid layout jumps. Host class names use attribute substring selectors because CSS Modules hash bare class names.
- Do not add `box-shadow` to liquid-glass engine surfaces; engine rules override it. Use the engine's own shadow variable for elevation.
- Light glass (`glass: light`) needs WebGL2; when unavailable or the context is lost, it falls back to the CSS material, and the UI does not disappear.
- The legacy `switchStyle` config still loads (`ink` normalizes to `standard`), but the UI uses one glass switch.
- The marketplace depends on the network and a catalog source; a missing or unreachable default source shows a diagnosable “Catalog failed to load”.

---

### Development (building yourself)

```bash
pnpm install
pnpm build      # tsc refreshes lib/types declarations + tsdown bundles lib/
pnpm test       # vitest: 299 tests across 21 files
pnpm typecheck  # tsc --noEmit (may report public-registry @deepseek-ai/* era skew)
```

- The build is self-contained (`tsdown.config.ts` imports nothing outside the repository). `pnpm build` tolerates `tsc` era-skew errors against public-registry `@deepseek-ai/*` pins (rolldown transpiles without typechecking); the test suite and bundle regression are the acceptance gates.
- The client artifact must be a **single file**, `lib/client.js`. Dynamic `import()` chunks (e.g. `usage-overlay-*.js`) are not loaded by the plugin loader.
- Keep the CSS Module build at `minifyWhitespace + minifySyntax`; do not switch back to `minify: true`, or class names collapse to `e` / `i` and collide across files.
- pnpm `file:` dependencies are copies, not symlinks: after a rebuild, sync `lib/client.js`, `lib/client.js.map`, and `lib/index.js` into the profile's `node_modules/@linrx-223/dsh-LiquidGlass-ui/lib/`.
- Every screenshot in this README comes from the current build (DSH 0.2.2 desktop, dark theme, 1280×822 viewport, 1.5× DPR); no old screenshots were reused. The preset-gallery shot is in preview mode to show the “Current” marker and instant apply.

---

### How it works

- The browser half first resolves `preset` (`presets.ts`), merges `DEFAULTS ← preset ← config` and clamps every field (`config.ts`), then writes the `--dsu-*` custom properties onto `<html>` (`apply.ts`). The runner passes the roster row's `config` to `apply(ctx, config)` as the second argument.
- The stylesheet (`custom.module.css`) consumes these variables and re-declares the theme tokens on `body` / `body[data-ds-dark-theme]` with selectors that out-specify the theme sheets, so the plugin always wins the cascade — no plugin or shell source is modified.
- Frosted glass adds `backdrop-filter` to `#root`, and translucent surfaces show the wallpaper through it. With liquid glass on, that `#root` layer is switched off (the material samples the backdrop per surface), and the material scales each surface opacity by `100 - liquidGlassBase`.
- The preset thumbnails and the mini preview share one pure paint model (`preset-preview.ts`): it turns a `CustomThemeConfig` into `--pv-*` custom properties and the stylesheets paint the real layer stack from them, so a preview cannot disagree with the interface after the click.
- Liquid glass is two layers: `liquid-glass.ts` owns the CSS material (SVG displacement lens, specular rim, sheen, depth shadow) and level resolution; `webgl-layer.ts` is the DSH adapter for the reference site's WebGL2 engine (one canvas per surface, sampling the live DOM backdrop). When WebGL2 is unavailable, the CSS material takes over.
- The glass control kit (`controls/glass/`) and the global UI layer (`global-ui.module.css`) extend the reference glass language across the shell: switch, slider, input / search, select / dropdown, button, card, badge, segmented control, accordion, multi-select checkbox, and toast. Controls are sized to DSH's 32px standard height.
- The settings scope (`settings-scope.ts`) performs optimistic writes over `remote.settings`: revision checks, rollback on rejection, batch writes, and unset. The Appearance draft preview never writes settings; only `Save` persists.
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
│       ├── presets.ts            # six theme presets
│       ├── font-presets.ts       # five font pairings
│       ├── apply.ts              # config → DOM (--dsu-*, customCss, customVars)
│       ├── custom.module.css     # theme token overrides
│       ├── global-ui.module.css  # shell-wide glass re-skin
│       ├── appearance/           # appearance page, controller, preview, liquid-glass panel
│       ├── liquid-glass/         # CSS material + WebGL2 engine adapter
│       ├── controls/glass/       # glass control kit
│       ├── settings/             # shortcuts page and rows
│       ├── usage/                # usage page and overlay
│       ├── history/              # history strip and General rows
│       ├── pin/                  # pin action
│       ├── markdown/             # user-message Markdown
│       ├── marketplace/          # marketplace tab
│       └── motion/               # motion engine and settings page
├── tests/                        # 339 vitest tests
├── assets/                       # README screenshots
├── scripts/build.mjs             # tsc + tsdown build driver
└── tsdown.config.ts              # self-contained bundle config
```

### License

MIT. The visual language and parts of the algorithms reference these MIT projects; upstream files retain their original copyright and license notices:

- [LiquidGlass-Vue](https://github.com/TuDouPn/LiquidGlass-Vue) (glass controls and page language)
- [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) (WebGL2 engine and DOM snapshot)
- [Kyant0/AndroidLiquidGlass](https://github.com/Kyant0/AndroidLiquidGlass) (liquid-glass visual language)
- Glisse / Glass HQ liquid-glass / Liquid Glass Studio (some optics and motion constants in the engine)
