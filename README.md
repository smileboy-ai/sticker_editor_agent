<div align="center">

# Lark Editor

**给机器狗做表情的矢量动画编辑器** — 在电脑上画，导出成 128×64 单色 OLED 能播的 GIF

[![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#-想参与从这里开始)

<table>
<tr>
<td align="center"><img src="public/gif/甜笑_preview.gif" width="230"><br><sub><b>甜笑</b></sub></td>
<td align="center"><img src="public/gif/撒娇_preview.gif" width="230"><br><sub><b>撒娇</b></sub></td>
</tr>
<tr>
<td align="center"><img src="public/gif/偷看_preview.gif" width="230"><br><sub><b>偷看</b></sub></td>
<td align="center"><img src="public/gif/委屈巴巴_preview.gif" width="230"><br><sub><b>委屈巴巴</b></sub></td>
</tr>
</table>

**106 个内置动画** · 极简几何 / 可爱 / 夸张卡通三套风格 · 路径形变 · 贝塞尔缓动 · 洋葱皮 · 对称编辑 · 表情组合器

</div>

---

## 这是什么

机器狗的脸是一块 **128×64 的单色 OLED**，只能播 GIF。手写 GIF 帧太痛苦，于是有了这个工具：

**你在电脑上编辑矢量图形和关键帧 → 导出成设备能直接播的 1-bit GIF → 通过 WiFi 推到狗上。**

设备端不需要任何矢量运行时，仍然只播 GIF。所有复杂度留在编辑器里。

功能对齐 [Lil Guy Lark](https://hesjustalittleguy.com/lark/)：States / Objects / Keyframes / 状态过渡 / LOOK 视线跟随 / 伪 3D。

### 为什么不用 AE 或 GIF 编辑器

因为 **1-bit 屏是另一套规则**，通用工具帮不上：

| 通用工具的问题 | 这里怎么做 |
|---|---|
| 渐变、羽化、抗锯齿在 128 阈值处会被一刀切成噪点 | 颜色选择器**实时显示这个颜色导出后是亮还是灭**，贴近阈值会警告 |
| 不知道 128×64 上一个 2px 的细节还看不看得见 | 画布 1:1 编辑 + 像素网格 + 可缩放放大 |
| 表情要成对（左右眼），改一个手动同步另一个 | **对称编辑**：改 `eye_l` 自动镜像到 `eye_r`，关键帧一起写 |
| 想不出下一个表情长什么样 | **表情组合器**：选眼型/眉毛/嘴/动作/节奏，实时生成 |

---

## 更多效果

<table>
<tr>
<td align="center"><img src="public/gif/好奇_preview.gif" width="185"><br><sub>好奇</sub></td>
<td align="center"><img src="public/gif/傻笑_preview.gif" width="185"><br><sub>傻笑</sub></td>
<td align="center"><img src="public/gif/犯困_preview.gif" width="185"><br><sub>犯困</sub></td>
</tr>
<tr>
<td align="center"><img src="public/gif/流汗_preview.gif" width="185"><br><sub>流汗</sub></td>
<td align="center" colspan="2"><sub>还有 100 个在「示例」菜单里<br>极简几何 · 可爱风 · 夸张卡通 · 情绪 · 行为 · 状态</sub></td>
</tr>
</table>

> [!IMPORTANT]
> 上面这些是**编辑器的灰度预览**（`导出预览 GIF`，画布分辨率 256×128）。**设备上的实际效果不是这样** —— 到了 128×64 单色屏，每个像素会按 `luma >= 128` 压成纯亮或纯灭，没有灰阶。要看真实效果请用 `导出 OLED GIF`。
>
> 另外 `流汗` 是画布尺寸修正前导出的（240×135），与其余 256×128 的不一致，重新导出即可统一。

---

## 快速开始

需要 Node.js 18+。

```bash
npm install
npm run dev          # Vite + 自动打开 Electron 窗口
```

国内网络若 Electron 二进制下载失败，先设镜像：

```bash
# PowerShell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
```

打成单文件便携版 exe（发给别人用，对方双击即可，不需要装 Node）：

```bash
npm run dist         # 产物在 release/Lark-Editor-*-portable.exe，约 70MB
```

> 在 VSCode 内置终端跑 `npm run dev` 会崩（`Cannot read properties of undefined (reading 'whenReady')`）。原因是 VSCode 自身是 Electron 应用，会给子进程注入 `ELECTRON_RUN_AS_NODE=1`，导致 `require('electron')` 返回可执行文件路径而不是 API 对象。`unset ELECTRON_RUN_AS_NODE` 即可。

---

## 功能一览

| 区域 | 能做什么 |
|---|---|
| **状态** | 表情/情绪列表，播放时点击可预览状态间过渡（同名物体插值，单侧存在的走 Appear/Disappear） |
| **图层** | 18 种形状，可见性开关，拖拽排序（首行为最上层，PS 约定），隐藏的图层不参与导出 |
| **画布** | 滚轮以光标为锚点缩放 · 中键平移 · 空白处拖拽框选 · 像素网格 · 吸附到网格/画布中心/其他物体边缘（含参考线，Alt 临时关闭）· 洋葱皮（红=前帧 / 绿=后帧） |
| **属性** | 数值/滑块 · ◆ 打关键帧 · 路径形变（端点+控制柄，Alt 镜像，双击切平滑/直角）· 出现/消失动画 · 视线权重 |
| **时间轴** | 按物体分组可折叠 · 折叠后仍显示关键帧分布 · 拖动关键帧 · 右键删除 · 「只看选中」 |
| **缓动** | 8 个预设 + **可拖控制点的贝塞尔曲线编辑器**，Y 轴允许超出 0~1 所以能做过冲回弹 |
| **导出** | 128×64 二色 GIF89a（≤115KB / 48 帧，可直接放 SD 卡 `/custom_emo/`）· 灰度预览 GIF · GIF→WebM · **Floyd-Steinberg 抖动开关** |
| **上传** | 填设备 IP，POST 到 `/sdcard/upload`，自动 `reload` + `play` |

**106 个内置示例**，「示例」菜单里按组分子菜单：极简几何(22) · 可爱风(32) · 夸张卡通(9) · 基础情绪(6) · 更多情绪(10) · 强表现(4) · 行为动作(5) · 状态提示(10) · 动效示例(7)。

### 三套风格，按场合选

| 风格 | 数量 | 特征 | 适合 |
|---|---|---|---|
| **极简几何** | 22 | **没有脸**。点/线/环/条，靠位置、节奏、数量表达状态 | 产品化设备、系统状态指示、不想显得幼稚 |
| **可爱 / 夸张卡通** | 41 | 拟人五官，大幅 squash&stretch，腮红星星心跳 | 玩具、陪伴型机器人、面向儿童 |
| **情绪 / 行为 / 状态** | 42 | 折中：有眼睛但克制，偏功能表达 | 通用 |

极简那套的两条硬约束写在 [`minimal.ts`](src/examples/minimal.ts) 文件头：最细笔画 6px（设备上 3px，再细就断），以及**没有灰色可用**——低于 128 阈值的淡入淡出等于直接消失，所以状态变化只能靠运动和硬切承载。

快捷键：`空格` 播放 · `Ctrl+S` 保存 · `Ctrl+Z` 撤销 · `Ctrl+D` 复制 · `方向键` 微调 · `Delete` 删除（支持框选后批量）

### 表情组合器

顶栏「组合器」按钮。选 **眼型**(10) × **眼睛构造**(10) × **眉毛**(6) × **嘴**(7) × **附加**(7) × **动作**(8) × **节奏**(4) × **强度**(1-5)，改任意一项画布立即预览，取消则恢复原样。

生成的是普通 objects + tracks，**完全可编辑**，不是黑盒。强度不只放大幅度，还会切换缓动曲线（低强度平滑 / 高强度过冲）。

### 10 种眼睛构造

单色屏上没有色相可用，能拉开差异的是**结构**——层数、相对尺寸、瞳孔轮廓：

| 样式 | 图层数 | 观感 |
|---|---|---|
| 经典 | 6（眼/瞳/高光） | 最有神 |
| 大瞳 | 6（瞳占 66%） | 只剩白细边，更呆萌 |
| 环形 | 4（瞳占 78%） | 白色圆环，机械感 |
| 靶心 | 8（白/黑/白/黑四层同心） | 最复杂 |
| 双高光 | 8 | 最润，最 kawaii |
| 纯白 | 2（无瞳） | 配笑眼/星星眼/爱心眼 |
| 猫眼 | 6（竖长瞳） | 警觉 |
| 十字瞳 | 4 | 机械 / 发晕 |
| 像素方瞳 | 6（矩形眼+方瞳） | 复古机器人 |
| 灰瞳 | 6（`#808080`） | **配合抖动出网点**，见下 |

### 抖动（唯一有意义的"灰"）

导出时颜色按 `luma >= 128` 二值化，所以**做不出彩色，也做不出灰**——除非开抖动。

「导出」菜单里的**抖动开关**启用 Floyd-Steinberg 误差扩散：中间调会变成网点纹理，在 1-bit 屏上模拟出第三种明暗。配合「灰瞳」样式（亮度正好压在 128 阈值上）可以做出半透明瞳孔的观感。

---

## 用 AI 生成表情

场景不必写 TypeScript。有一层**人类/AI 可写的模板格式**（JSON），导入即播放。

```bash
npm run ai-guide     # 生成 docs/AI-TEMPLATE-GUIDE.md
```

把 [`docs/AI-TEMPLATE-GUIDE.md`](docs/AI-TEMPLATE-GUIDE.md) **整个粘给 AI**，然后描述你想要的表情。AI 输出的 JSON 存成文件，编辑器里「文件 → 导入模板」（或直接用「打开」，会自动识别格式）。

那份文档里的形状名、可动画属性、缓动曲线**全部由 `npm run ai-guide` 从源码提取**，不是手写的——否则加一个形状就会和实现脱节，AI 会生成加载器拒绝的值。

### 为什么不直接让 AI 写 `.lark`

`.lark` 是机器格式：完整、带 id、不省略默认值。同一个「思考」场景：

| 格式 | 行数 | 字节 |
|---|---|---|
| `.lark` | 348 | 7857 |
| 模板 | **97** | **1554** |

单个物体在 `.lark` 里占 45 行，其中 40 行是 `transform3D` / `appear` / `disappear` 这类默认值。模板用名字引用物体、关键帧写成 `[时间, 数值]` 元组、省略一切默认值。

示例模板见 [`templates/`](templates/)，都是从内置场景导出的，可以直接改：

```json
{
  "format": "lark-template",
  "name": "眨眼",
  "duration": 3.0,
  "objects": [
    { "name": "eye_l", "at": [58, 34], "size": [62, 55] },
    { "name": "eye_r", "at": [136, 34], "size": [62, 55] }
  ],
  "tracks": [
    { "on": ["eye_l", "eye_r"], "prop": "scale.y",
      "keys": [[0, 1], [1.6, 1], [1.72, 0.12], [1.86, 1, "cubic-bezier(0.34,1.56,0.64,1)"], [3.0, 1]] }
  ]
}
```

### 反向：编辑器 → 模板

「导出为模板 JSON」把当前场景转成模板，方便**先可视化调好、再交给 AI 改**，或者作为 few-shot 示例喂给 AI。106 个内置场景全部通过了 `场景 → 模板 → 场景` 的往返一致性测试。

> [!TIP]
> 导入报错会指出**精确位置**，例如 `states[0].tracks[2]: keys 至少需要 2 个关键帧`。把报错原文发回给 AI，它能直接定位修好。

---

## 🙋 想参与？从这里开始

下面每一项都标了**具体文件**和**难度**，不用先读懂整个项目。挑一个感兴趣的开 issue 说一声就行。

### 好上手（改动集中，不需要理解引擎）

| 任务 | 在哪改 | 说明 |
|---|---|---|
| **补更多表情 GIF 到 README** | `public/gif/` | 现在只有 8 个，且全是可爱风、缺极简几何与 OLED 二值版的对比图 |
| **加新形状** | [`src/runtime/pathMorph.ts`](src/runtime/pathMorph.ts) | 写一个返回 `PathPoint[]`（0..1 归一化）的函数，加进 `SHAPE_PRESETS` 就好。图标/名称/渲染全部自动派生 |
| **加新眼型** | [`src/examples/eyeShapes.ts`](src/examples/eyeShapes.ts) | 用同样 8 个锚点定义一种新眼形，形变就能平滑过渡 |
| **加新眼睛构造** | [`src/examples/builder.ts`](src/examples/builder.ts) | `eyeStack` 里加一个 case，组合器下拉自动出现 |
| **加新示例场景** | [`src/examples/`](src/examples/) | 用 [`builder.ts`](src/examples/builder.ts) 的 `buildScene`/`track`/`morph` 助手，一个场景约 20 行 |
| **状态列表支持拖拽排序** | [`src/editor/StateList.tsx`](src/editor/StateList.tsx) | 图层面板已经实现了同样的交互，可以照搬 |
| **未保存退出时提醒** | [`electron/main.ts`](electron/main.ts) | 监听 `close`，脏标记存在渲染进程，需要一次 IPC 往返 |

### 有意思的中等任务

| 任务 | 在哪改 | 说明 |
|---|---|---|
| **OLED 整帧实时预览** | 新组件 + [`src/export/oledGif.ts`](src/export/oledGif.ts) | 画布旁开一个 128×64 二值化小窗，实时显示导出后的样子。**目前最有价值的一项** —— 现在只有颜色级的亮/灭提示，整体效果仍需导出才知道 |
| **对齐 / 分布工具** | [`src/App.tsx`](src/App.tsx) + 新面板 | 左对齐、水平居中、等间距、关于画布中心镜像。框选多选已经做好了，缺的是操作 |
| **多选整组拖动** | [`src/editor/CanvasView.tsx`](src/editor/CanvasView.tsx) | 现在框选后只能批量删除，不能整组移动。需要把 delta 应用到 `selectionIds` 全部成员 |
| **时间轴框选关键帧** | [`src/editor/Timeline.tsx`](src/editor/Timeline.tsx) | 框选多个关键帧后整体平移 / 缩放节奏，做动画调整时很需要 |
| **图层组 / 父子层级** | schema + 渲染 + UI | 移动"脸"能带动所有五官。目前每个场景的五官都是平铺的独立物体 |
| **内置场景批量导出为模板** | [`src/model/template.ts`](src/model/template.ts) | 模板格式已就绪，缺一个"把 106 个场景一次导出到 templates/"的入口 |

### 硬骨头

| 任务 | 说明 |
|---|---|
| **多子路径 / 挖洞形状** | `PathPoint[]` 是单一闭合路径，表示不了真正的圆环（现在的「环形」眼是靠叠一个黑圆实现的）。需要引擎支持 even-odd 填充，牵动 [`render.ts`](src/runtime/render.ts) / [`pathMorph.ts`](src/runtime/pathMorph.ts) / schema |
| **Electron 33 → 39 升级** | 当前版本有已知 CVE（advisory 要求 ≥39.8.9，含 ASAR 完整性绕过）。跨 6 个大版本，需要逐项验证 IPC、文件对话框、打包链路 |
| **macOS / Linux 打包** | 现在只配了 Windows portable。[`package.json`](package.json) 的 `build` 字段需要加 mac/linux target，注意 `electronDist` 那个绕过 EPERM 的技巧是 Windows 特有的 |
| **导出体积优化** | 48 帧 115KB 是设备侧的硬限制。当前是均匀采样，可以做**帧间差分 + 自适应帧率**，把预算花在动作快的段落 |

### 提 PR 前

```bash
npx tsc --noEmit     # 必须零错误
npm run build        # 必须通过
```

动了 `src/examples/` 或 `src/model/compose.ts` 的话，请跑场景校验（见下方「自动校验」）——它能抓出**类型检查抓不到**的问题。

---

## 架构地图

```
electron/          Electron 主进程 + preload（原生文件对话框的 IPC）
src/
  model/
    schema.ts      场景数据结构（.lark 文件格式）、贝塞尔解析
    template.ts    人类/AI 可写的模板格式（展开 + 反向提取）
    compose.ts     表情组合器（配方 -> 场景，纯函数）
    symmetry.ts    对称编辑的镜像规则
    history.ts     撤销栈（含连续编辑合并）
  runtime/
    engine.ts      关键帧插值、状态过渡、缓动求值
    render.ts      canvas 渲染（形状/选中框/网格/洋葱皮）
    pathMorph.ts   形状注册表 + 路径插值（形变的核心）
    pathEdit.ts    路径端点/控制柄编辑
  editor/          各面板 UI（画布、时间轴、图层、属性、组合器）
  ui/              通用组件（菜单、Tooltip、取色器、缓动曲线编辑器）
  export/
    oledGif.ts     手写的 GIF89a 1-bit 编码器 + Floyd-Steinberg 抖动
    upload.ts      推送到设备
  examples/
    builder.ts     场景构造助手 + eyeStack（写新场景从这里开始）
    eyeShapes.ts   12 种眼型
    minimal.ts     极简几何（无五官）
    *.ts           106 个内置场景
public/gif/        README 用的效果预览
docs/
  AI-TEMPLATE-GUIDE.md  粘给 AI 的模板规格（由脚本从源码生成）
templates/         示例模板 JSON
scripts/
  make-icon.mjs    零依赖生成应用图标
  gen-ai-guide.mjs 从源码提取枚举生成 AI 指南
```

**`.lark` 工程文件**是 JSON（`version: 1`），含 `canvas` / `states` / `objects` / `tracks` / `look`。

> [!NOTE]
> `public/` 是 Vite 的静态资源目录，里面的内容**会被复制进 `dist/`，也就是会打进 exe**（当前 337KB）。如果只作文档用，更规范的做法是移到 `docs/` 并改 README 的图片路径。

---

## 技术上有意思的地方

如果你想找点不那么常规的代码读：

- **[`export/oledGif.ts`](src/export/oledGif.ts) — 手写 GIF89a 编码器**。1-bit 输出、LZW 压缩、Floyd-Steinberg 抖动，控制在 115KB / 48 帧的设备预算内。二值化阈值 `luma = 0.299R+0.587G+0.114B >= 128`，编辑器里的颜色提示读的是同一套逻辑。
- **[`scripts/make-icon.mjs`](scripts/make-icon.mjs) — 零依赖生成应用图标**。手写 PNG 编码器（IHDR/IDAT/IEND + CRC32 + zlib）再包成多尺寸 ICO 容器，不引入任何图像库。
- **[`runtime/engine.ts`](src/runtime/engine.ts) 的 `bezierEase`** — 给定 x 求三次贝塞尔的 y，牛顿迭代 + 二分兜底。这是缓动曲线能支持过冲（y 超出 0~1）的原因。
- **[`runtime/pathMorph.ts`](src/runtime/pathMorph.ts) 的 `lerpPath`** — 两个路径点数不同也能插值（内部自动重采样对齐），所以形变不要求作者手动统一点数。
- **[`model/history.ts`](src/model/history.ts) 的合并机制** — 拖一次滑块会触发上百次 `onChange`，每次都深拷贝整个场景压栈。用 coalesce key 把同一手势内的编辑折成一条撤销记录。
- **形状单一数据源** — 加一个形状只需在 `SHAPE_PRESETS` 加一行，调色板、类型图标、名称、默认渲染路径全部派生。

### 自动校验

`src/examples/` 的 106 个场景和组合器都有校验脚本，检查每条轨道 ≥2 个关键帧（**只有 1 个关键帧的轨道不会产生任何动画**，这是最容易犯的错）、时间严格递增且在时长内、属性可动画、物体引用存在、物体不在画布外、路径关键帧合法。

它抓到过几个 `tsc` 完全放过的错误：

- `o.wave_.id` 拼错 key —— `Record<string, T>` 的索引签名不返回 `undefined`，TS 认为合法，运行时才炸
- 把 `flipV` 当动画属性 —— 它不在 `AnimatableProp` 里，被 `as` 强转绕过了类型检查
- 眼睛构造为 `solid`/`ring` 时不生成 `pupil`/`glint` 图层，而轨道仍在引用它们（样式 × 眼型 × 动作 1600 组合穷举才能覆盖）

---

## 打包分发

`lark.bat` **不能单独发给别人** —— 它只是启动器，[`lark.vbs`](lark.vbs) 指向 `node_modules/electron/dist/electron.exe`，而 `node_modules` 有 392MB。

```bash
npm run dist
```

产物 `release/Lark-Editor-1.0.0-portable.exe`（约 70MB），双击即用。

踩过的坑，都已经写进配置：

- **`electronDist` 指向本地 `node_modules/electron/dist`**。不只是省一次下载：让 electron-builder 自己下载解压时，新落盘的 `electron.exe` 会被杀软实时扫描占住句柄，导致它紧接着的目录改名失败（`EPERM: rename 'win-unpacked.tmp' -> 'win-unpacked'`）。指向已解压好的本地发行版可完全绕开该路径。
- **`files` 排除 `node_modules`**。Vite 已把 React/Radix/lucide 全 bundle 进 `dist/assets/*.js`，主进程只用 `electron`/`path`/`fs`，运行期不需要任何 node_modules。不排除的话 asar 会白带 15MB（2618 个文件，含第三方包自己的 `.tsx` 源码）。
- exe **未做代码签名**，SmartScreen 会提示"未知发布者"，需点「更多信息 → 仍要运行」。
- 重新打包前若上次失败过，先 `rm -rf release`，残留的 `win-unpacked.tmp` 会干扰。

也可以只把 `dist/` 当静态网页发（约 800KB），但需先把 [`vite.config.ts`](vite.config.ts) 的 `base` 设为 `'./'`，否则 `file://` 打开是白屏；且**「上传到设备」在浏览器里会被拦**（https 页面发 http 请求属混合内容，file:// 则需设备返回 CORS 头），存档会降级为下载。

---

## 已知限制

- 路径编辑是简化版：创建 path 物体后主要靠端点/控制柄 + frame/scale 变换
- 不做 ESP 端矢量运行时，设备仍然只播 GIF
- 单一闭合路径，表示不了真正的挖洞形状（见「硬骨头」）
- 没有图层组 / 父子层级，五官都是平铺的独立物体
- 当前只打包 Windows
- 内含 Electron 33，有已知 CVE（见「硬骨头」）

## 许可

[MIT](LICENSE) — 可自由使用、修改、商用，只需保留版权声明。

全部 17 个依赖均为宽松许可（MIT / ISC / Apache-2.0），因此打包分发 exe 不存在许可冲突。
