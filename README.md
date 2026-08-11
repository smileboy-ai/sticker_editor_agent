# Lark – Vector Animation Editor

面向机器狗 **128×64 单色 OLED** 的桌面矢量动画编辑器（功能对齐 [Lil Guy Lark](https://hesjustalittleguy.com/lark/)：States / Objects / Keyframes / 状态过渡 / LOOK / 伪 3D）。

设备端仍播放 GIF；本工具在电脑上编辑矢量，再导出 OLED GIF 或上传到狗。

## 环境

- Node.js 18+
- Windows / macOS / Linux（推荐 Electron 桌面壳）

## 安装与启动

若 Electron 二进制下载失败（常见于国内网络），先设置镜像再安装：

```bash
# PowerShell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
cd tools/lark-editor
npm install
npm run dev
```

`npm run dev` 会启动 Vite，并由 `vite-plugin-electron` 自动打开 Electron 窗口。

仅浏览器预览（无原生文件对话框时会降级为下载）：

```bash
npx vite
```

生产构建：

```bash
npm run build
npm start
```

## 打包分发（发给别人用）

`lark.bat` **不能单独发给别人** —— 它只是启动器，[lark.vbs](lark.vbs) 指向 `node_modules/electron/dist/electron.exe`，而 `node_modules` 有 392MB。

打成单文件便携版 exe：

```bash
npm run dist
```

产物在 `release/Lark-Editor-1.0.0-portable.exe`，对方**双击即用**，不需要装 Node、不需要安装。

图标由 [scripts/make-icon.mjs](scripts/make-icon.mjs) 现场生成（纯 Node 手写 PNG/ICO，无图像库依赖），`npm run dist` 会自动先跑它。

几点注意：

- exe **未做代码签名**，Windows SmartScreen 可能提示"未知发布者"，需点「更多信息 → 仍要运行」
- 首次 `npm run dist` 会下载 electron-builder 自己的二进制（`.npmrc` 已配 npmmirror 镜像）
- 配置里 `electronDist` 指向本地 `node_modules/electron/dist`。这不只是省一次下载：让 electron-builder 自己下载并解压时，新落盘的 `electron.exe` 会被杀软实时扫描占用句柄，导致它紧接着的目录改名失败（`EPERM: rename 'win-unpacked.tmp' -> 'win-unpacked'`）。指向已解压好的本地发行版可完全绕开该路径
- `files` 里排除了 `node_modules`。Vite 已把 React/Radix/lucide 全部 bundle 进 `dist/assets/*.js`，主进程只用 `electron`/`path`/`fs`，因此运行期不需要任何 node_modules。不排除的话 asar 会白带 15MB（2618 个文件，含第三方包自己的 .tsx 源码）
- 重新打包前若上次失败过，先 `rm -rf release`，残留的 `win-unpacked.tmp` 会干扰
- 如果只想让人看看效果，也可以把 `dist/` 当静态网页发（仅 469KB），但**「上传到设备」在浏览器里会被拦**（http 混合内容 / CORS），且存档会降级为下载。用网页版需先把 [vite.config.ts](vite.config.ts) 的 `base` 设为 `'./'`，否则 `file://` 打开是白屏

# 怎么使用

1. 双击 `lark.bat` 启动（只弹出编辑器窗口，无黑色命令行、无开发者工具）
2. 点顶栏 **使用帮助** 可随时查看说明
3. 推荐先试 **示例：眨眼** / **示例：开心/生气**
4. **播放** 后点左侧不同状态，看过渡；拖动 **视线 LOOK** 看眼睛跟随
5. 做好后点 **导出 OLED GIF**，或填设备 IP 后 **上传到设备**

开发调试（会显示终端）可用：`npm run dev`

## 界面说明

| 区域 | 作用 |
|------|------|
| 状态 | 表情/情绪列表；播放中点击可预览过渡 |
| 物体 | 椭圆/矩形/路径；右键复制、删除、翻转 |
| 画布 | 拖拽移动，右下角缩放（Shift 等比） |
| 属性 | 改数值、◆ 打关键帧、出现/消失、过渡时长 |
| 时间轴 | 播放头与关键帧；空格播放/暂停 |

快捷键：`Ctrl+S` 保存，`Ctrl+Z` 撤销，`空格` 播放，`Delete` 删除选中物体。

眼睛物体请命名为 `eye_` 开头（或把「视线权重」设为大于 0），才会跟随 LOOK。

## 工程文件

`.lark` 为 JSON（`version: 1`），包含 `canvas`、`states`、`objects`、`tracks`、`look`。

内置示例：

- **Example: Blink** — 双眼 `scale.y` 眨眼
- **Example: Happy/Angry** — 同名 `eye_*` 过渡 + 眉毛 Appear

同名物体跨状态会插值；仅一侧存在的物体走 Appear / Disappear。

命名建议：眼睛使用 `eye_` 前缀（或设置 Look weight），才会响应 LOOK。

## 导出与上传

1. **Export OLED GIF** — 128×64 二色 GIF89a（≤约 115KB / 48 帧），可直接用于 SD `/custom_emo/`
2. **Export Preview GIF** — 画布分辨率灰度预览
3. **Upload to Device** — 填写狗的 IP，POST 到 `/sdcard/upload`，路径 `/custom_emo/<state>.gif`，并尝试 `reload` + `play`

与固件 web_control 自定义表情管线一致。

## 目录

```
tools/lark-editor/
  electron/     # Electron main + preload
  src/
    model/      # Scene schema + undo
    runtime/    # 插值 / 过渡 / 渲染
    editor/     # UI 面板
    export/     # OLED GIF + HTTP 上传
    examples/   # 内置场景
```

## 说明

- 不做 ESP 端矢量运行时
- 路径编辑为简化版（创建 path 物体后主要靠 frame/scale 变换）
- 颜色在编辑器为 RGB；导出 OLED 时按亮度阈值成黑白
