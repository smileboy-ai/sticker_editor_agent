/**
 * Generates docs/AI-TEMPLATE-GUIDE.md — the document you paste into an AI so it
 * can author expression templates.
 *
 * The enumerations (shapes, animatable props, easing curves) are read out of the
 * source rather than typed by hand: a hand-written list silently rots the moment
 * someone adds a shape, and the AI would then emit values the loader rejects.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf-8');

/** shapes come from the single registry in pathMorph.ts */
function shapes() {
  const src = read('src/runtime/pathMorph.ts');
  const block = src.slice(src.indexOf('export const SHAPE_PRESETS'), src.indexOf('const BY_TYPE'));
  return [...block.matchAll(/type: '([^']+)', label: '([^']+)'/g)].map((m) => ({ type: m[1], label: m[2] }));
}

/** animatable props are enumerated in template.ts's validator */
function props() {
  const src = read('src/model/template.ts');
  const block = src.slice(src.indexOf('const ANIMATABLE: AnimatableProp[] = ['), src.indexOf('];', src.indexOf('const ANIMATABLE')));
  return [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

/**
 * Easing presets from the editor's curve picker. `value` is either a quoted
 * preset name or a formatBezier(...) call — the latter contains commas, so the
 * value pattern must be an explicit alternation rather than "anything up to the
 * next comma".
 */
function curves() {
  const src = read('src/ui/EaseEditor.tsx');
  const block = src.slice(src.indexOf('const PRESETS'), src.indexOf('];', src.indexOf('const PRESETS')));
  const re = /label: '([^']+)', value: (formatBezier\([^)]*\)|'[^']*'), hint: '([^']+)'/g;
  return [...block.matchAll(re)].map((m) => {
    const raw = m[2];
    const bez = raw.match(/formatBezier\(([^)]*)\)/);
    return {
      label: m[1],
      // normalise both forms into what a template author would actually write
      value: bez
        ? `cubic-bezier(${bez[1].split(',').map((n) => n.trim()).join(',')})`
        : raw.replace(/'/g, ''),
      hint: m[3],
    };
  });
}

const SHAPES = shapes();
const PROPS = props();
const CURVES = curves();

const propNotes = {
  opacity: '0..1。注意：设备是 1-bit，低于阈值的半透明会直接消失，不要依赖淡入淡出',
  color: '十六进制串如 "#ffffff"。导出时按 luma>=128 二值化，所以只有"亮"和"灭"两种结果',
  'frame.x': '左上角 X（画布单位）',
  'frame.y': '左上角 Y',
  'frame.w': '宽度',
  'frame.h': '高度',
  'scale.x': '横向缩放，1 = 原始。0.5 压扁一半，2 放大一倍',
  'scale.y': '纵向缩放',
  'translation.x': '相对原位的横向偏移（比改 frame.x 更适合做动画）',
  'translation.y': '纵向偏移',
  'rotation.angle': '旋转角度（度），绕物体中心',
  'transform3D.angle': '伪 3D 倾斜角度',
  'transform3D.pivotX': '伪 3D 绕 X 轴比重 0..1',
  'transform3D.pivotY': '伪 3D 绕 Y 轴比重 0..1',
  path: '路径形变。值可以直接写形状名（如 "star"），加载时自动展开为路径点',
};

const md = `# 给 AI 的表情模板生成指南

> 本文件由 \`npm run ai-guide\` 从源码生成，请勿手改。
> 枚举值直接读自代码，因此不会与实现脱节。

把**这一整个文件**粘贴给 AI，然后描述你想要的表情。AI 输出的 JSON 存成 \`.json\`
文件，在编辑器里用「文件 → 导入模板」即可直接播放。

---

## 你的任务（给 AI 看的部分）

你要为一台**机器狗的脸**生成动画模板。这块屏幕的物理特性决定了一切：

- **128×64 像素，单色**（只有亮和灭，没有灰，没有颜色）
- 编辑画布是 **256×128**，导出时精确减半。所以**画布上小于 6px 的东西，在设备上不足 3px，会断裂或消失**
- 导出上限约 **48 帧**，帧率约 10~12fps。动作太快会糊成一团

输出必须是**单个 JSON 对象**，不要包裹在 markdown 代码块之外的解释文字里。

---

## 格式

\`\`\`json
{
  "format": "lark-template",
  "version": 1,
  "name": "表情名称",
  "canvas": { "w": 256, "h": 128 },
  "stateName": "状态名",
  "duration": 2.0,
  "objects": [
    { "name": "eye_l", "shape": "ellipse", "at": [58, 32], "size": [62, 55] },
    { "name": "eye_r", "shape": "ellipse", "at": [136, 32], "size": [62, 55] }
  ],
  "tracks": [
    { "on": ["eye_l", "eye_r"], "prop": "scale.y",
      "keys": [[0, 1], [1.0, 0.15], [1.2, 1], [2.0, 1]] }
  ]
}
\`\`\`

### objects 字段

| 字段 | 必填 | 说明 |
|---|---|---|
| \`name\` | ✅ | 唯一名称。以 \`eye_\` / \`pupil_\` / \`glint_\` 开头会自动跟随视线 |
| \`at\` | ✅ | \`[x, y]\` 左上角坐标 |
| \`size\` | ✅ | \`[w, h]\` 宽高，必须为正 |
| \`shape\` | | 见下方形状表，默认 \`ellipse\` |
| \`color\` | | 默认 \`"#ffffff"\`。黑色 \`"#000000"\` 用于在白色上"挖洞"（例如瞳孔） |
| \`opacity\` | | 0..1，默认 1 |
| \`path\` | | \`true\` 时把形状转为可形变路径。**只有这样才能用 \`prop: "path"\` 做形变** |
| \`rotate\` | | 初始旋转角度（度） |
| \`flipH\` / \`flipV\` | | 水平/垂直翻转 |
| \`hidden\` | | \`true\` 则不渲染也不导出 |

**图层顺序 = 数组顺序，后面的画在上面。** 眼睛的经典三层写法：白色椭圆 → 黑色瞳孔 → 白色小高光。

### tracks 字段

| 字段 | 必填 | 说明 |
|---|---|---|
| \`on\` | ✅ | 物体名，或名称数组（同一条轨道应用到多个物体） |
| \`prop\` | ✅ | 见下方属性表 |
| \`keys\` | ✅ | \`[[时间, 数值], ...]\` 或 \`[[时间, 数值, 曲线], ...]\` |
| \`curve\` | | 该轨道未指定曲线的关键帧的默认值，默认 \`easeInOut\` |

---

## 形状（${SHAPES.length} 种）

${SHAPES.map((s) => `- \`${s.type}\` — ${s.label}`).join('\n')}

---

## 可动画属性（${PROPS.length} 种）

${PROPS.map((p) => `- \`${p}\` — ${propNotes[p] ?? ''}`).join('\n')}

---

## 缓动曲线

编辑器内置 ${CURVES.length} 个预设，直接把 \`value\` 里的字符串写进 \`curve\` 或关键帧第三项即可：

| 写什么 | 名称 | 效果 |
|---|---|---|
${CURVES.map((c) => `| \`"${c.value}"\` | ${c.label} | ${c.hint} |`).join('\n')}

也可以自己写任意 \`cubic-bezier(x1,y1,x2,y2)\`。**Y 值允许超出 0~1**，这正是过冲和回弹的来源。

\`"linear"\` 有特殊用途：**闪烁和硬切必须用它**，否则会被插值成渐变，而渐变在 1-bit 屏上会被阈值吃掉。

---

## 硬性规则（违反会被加载器拒绝）

1. ⚠️ **没有 \`scale\` 这个属性，只有 \`scale.x\` 和 \`scale.y\`。**
   同理没有 \`translation\`（写 \`translation.x\` / \`translation.y\`）、
   没有 \`position\`、没有 \`size\`。
   想等比缩放就写两条轨道、keys 内容相同。
   *（\`rotation\` → \`rotation.angle\`、\`alpha\` → \`opacity\` 这类一对一的简写是接受的）*

2. ⚠️ **同一个物体的同一个属性只能有一条轨道。** 这是最常犯的错误，且有两种典型表现：

   **表现 A —— 混用 \`scale\` 和 \`scale.x\`：**
   \`\`\`json
   { "on": "eye_l", "prop": "scale",   "keys": [[0,1],[0.45,1.18],[2,1]] }
   { "on": "eye_l", "prop": "scale.x", "keys": [[0,1],[0.6,1.25],[2,1]] }
   \`\`\`
   两条都想控制横向缩放。**必须自己决定横向到底怎么变，只写一条 \`scale.x\`。**

   **表现 B —— 同一属性承载两个意图：**
   想让眼睛既"整体弹跳"又"眨眼"，于是写了两条 \`scale.y\`。
   **正确做法是合并进同一条时间线**：
   \`\`\`json
   { "on": "eye_l", "prop": "scale.y",
     "keys": [[0,1],[0.4,1.18],[0.8,1],[0.9,1],[1.0,0.18],[1.1,1],[1.6,1]] }
   \`\`\`
   前半是弹跳、后半是眨眼，依次发生互不冲突。

3. ⚠️ **\`shape\` 只能用下方形状表里的名字。**
   \`circle\` / \`square\` / \`blob\` / \`lightning\` 这些**都不存在**，会被拒绝。
   圆是 \`ellipse\`，方是 \`rect\`，闪电是 \`bolt\`。
4. **每条轨道至少 2 个关键帧。** 只有 1 个关键帧不会产生任何动画
5. **同一轨道内时间必须严格递增**，不能有重复时间戳
6. 时间必须落在 \`0 .. duration\` 之间
7. \`on\` 引用的物体名必须存在于 \`objects\` 里
8. 物体名不能重复
9. \`size\` 必须为正数
10. \`prop: "path"\` 要求该物体带 \`"path": true\`
11. **画布请用 \`{ "w": 256, "h": 128 }\`**。这是设备 128×64 的整两倍，导出时精确减半；
    用 240×135 之类的 16:9 尺寸会因长宽比不符而被压变形

## 让动画好看的经验规则

1. **首尾一致才能无缝循环**：\`keys\` 的第一个和最后一个数值应当相同，且最后一个时间等于 \`duration\`
2. **预备 + 过冲**：想要有力的动作，先反向一点（预备），冲过目标（过冲），再回落。比直接到位生动得多
3. **留白是表演**：长时间保持不动，然后突然动一下，比一直动更有戏。参考"二次反应"——小反应、停顿、大爆发
4. **不要对称到底**：左右眼完全同步会显得机械。错开 0.02~0.05 秒，或让一只眼幅度略小
5. **1-bit 屏上不要用淡入淡出**：低于阈值直接消失。要表现"闪"就用 \`linear\` 硬切 \`[[0,1],[0.1,1],[0.12,0],[0.2,0],[0.22,1]]\`
6. **元素别太细**：线条至少 8px 高，点至少 12px 直径，否则设备上看不清
7. **动作幅度要够**：\`scale\` 从 1 到 1.05 在 128×64 上几乎看不出来。要么 1→1.3 以上，要么别做

---

## 完整示例：眨眼 + 呼吸

\`\`\`json
{
  "format": "lark-template",
  "version": 1,
  "name": "待机眨眼",
  "canvas": { "w": 256, "h": 128 },
  "stateName": "待机",
  "duration": 3.0,
  "objects": [
    { "name": "eye_l", "shape": "ellipse", "at": [58, 34], "size": [62, 55] },
    { "name": "eye_r", "shape": "ellipse", "at": [136, 34], "size": [62, 55] },
    { "name": "pupil_l", "shape": "ellipse", "at": [78, 50], "size": [22, 22], "color": "#000000" },
    { "name": "pupil_r", "shape": "ellipse", "at": [156, 50], "size": [22, 22], "color": "#000000" },
    { "name": "glint_l", "shape": "ellipse", "at": [88, 52], "size": [9, 9] },
    { "name": "glint_r", "shape": "ellipse", "at": [166, 52], "size": [9, 9] }
  ],
  "tracks": [
    { "on": ["eye_l", "eye_r"], "prop": "scale.y",
      "keys": [[0, 1], [1.6, 1], [1.72, 0.12], [1.86, 1, "cubic-bezier(0.34,1.56,0.64,1)"], [3.0, 1]] },
    { "on": ["pupil_l", "pupil_r"], "prop": "scale.y",
      "keys": [[0, 1], [1.6, 1], [1.72, 0.1], [1.86, 1], [3.0, 1]] },
    { "on": ["glint_l", "glint_r"], "prop": "opacity", "curve": "linear",
      "keys": [[0, 1], [1.68, 1], [1.7, 0], [1.88, 1], [3.0, 1]] },
    { "on": ["eye_l", "eye_r"], "prop": "scale.x",
      "keys": [[0, 1], [1.5, 1.03], [3.0, 1]] }
  ]
}
\`\`\`

注意这个例子里：眨眼只占 0.26 秒（快），前面有 1.6 秒静止（留白）；高光用
\`linear\` 硬切消失而不是淡出；首尾数值一致所以循环无缝。

---

## 极简几何风格（没有脸）

如果要"不幼稚"的风格，就别画眼睛。用点、线、环、条，靠位置和节奏表达状态：

\`\`\`json
{
  "format": "lark-template",
  "version": 1,
  "name": "思考",
  "canvas": { "w": 256, "h": 128 },
  "duration": 1.5,
  "objects": [
    { "name": "dot_1", "at": [75, 55], "size": [18, 18] },
    { "name": "dot_2", "at": [119, 55], "size": [18, 18] },
    { "name": "dot_3", "at": [163, 55], "size": [18, 18] }
  ],
  "tracks": [
    { "on": "dot_1", "prop": "opacity", "curve": "linear",
      "keys": [[0, 0.25], [0.12, 1], [0.4, 0.25], [1.5, 0.25]] },
    { "on": "dot_2", "prop": "opacity", "curve": "linear",
      "keys": [[0, 0.25], [0.25, 0.25], [0.37, 1], [0.65, 0.25], [1.5, 0.25]] },
    { "on": "dot_3", "prop": "opacity", "curve": "linear",
      "keys": [[0, 0.25], [0.5, 0.25], [0.62, 1], [0.9, 0.25], [1.5, 0.25]] },
    { "on": "dot_1", "prop": "translation.y", "keys": [[0, 0], [0.12, -7], [0.4, 0], [1.5, 0]] },
    { "on": "dot_2", "prop": "translation.y", "keys": [[0, 0], [0.25, 0], [0.37, -7], [0.65, 0], [1.5, 0]] },
    { "on": "dot_3", "prop": "translation.y", "keys": [[0, 0], [0.5, 0], [0.62, -7], [0.9, 0], [1.5, 0]] }
  ]
}
\`\`\`

---

## 多状态（可切换的表情组）

需要一个文件里放多个表情、并利用状态间过渡时，改用 \`states\` 数组：

\`\`\`json
{
  "format": "lark-template",
  "version": 1,
  "name": "开心与生气",
  "canvas": { "w": 256, "h": 128 },
  "states": [
    {
      "name": "开心",
      "duration": 2.0,
      "objects": [{ "name": "eye_l", "at": [58, 34], "size": [62, 40] }],
      "tracks": [{ "on": "eye_l", "prop": "scale.y", "keys": [[0, 1], [1.0, 1.2], [2.0, 1]] }]
    },
    {
      "name": "生气",
      "duration": 1.5,
      "objects": [{ "name": "eye_l", "at": [58, 40], "size": [62, 30] }],
      "tracks": [{ "on": "eye_l", "prop": "rotation.angle", "keys": [[0, 0], [0.7, 12], [1.5, 0]] }]
    }
  ]
}
\`\`\`

**同名物体会在状态间插值**，只在一侧存在的物体走出现/消失动画。所以两个状态里
都叫 \`eye_l\` 的话，切换时会平滑变形过去。

---

## 如果导入报错

加载器的报错会指出**具体位置**，例如：

\`\`\`
states[0].tracks[2]: keys 至少需要 2 个关键帧，否则不会产生任何动画（当前 1 个）
states[0].tracks[5]: keys[3] 时间 0.4 未严格递增（上一个是 0.4）
states[0].tracks[1]: 找不到物体 "eye_R"。已定义: eye_l, eye_r, pupil_l
\`\`\`

把报错原文发回给 AI，它能直接定位并修好。
`;

mkdirSync(join(root, 'docs'), { recursive: true });
writeFileSync(join(root, 'docs/AI-TEMPLATE-GUIDE.md'), md);
console.log(
  `docs/AI-TEMPLATE-GUIDE.md written: ${md.length} chars, ` +
    `${SHAPES.length} shapes / ${PROPS.length} props / ${CURVES.length} curve presets (all read from source)`,
);
