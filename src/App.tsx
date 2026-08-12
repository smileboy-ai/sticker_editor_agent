import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatableProp,
  EaseCurve,
  Keyframe,
  LarkObject,
  LarkState,
  MotionPath,
  ObjType,
  PathPoint,
  Scene,
  Vec2,
  cloneScene,
  defaultProps,
  getActiveState,
  getPropValue,
  parseScene,
  setPropValue,
  stringifyScene,
  uid,
} from './model/schema';
import { HistoryStack } from './model/history';
import { applyMirror, findMirror, mirrorNameOf } from './model/symmetry';
import {
  createBlinkScene,
  createBouncyBallScene,
  createCartoonBlinkScene,
  createEmptyScene,
  createHappyAngryScene,
  createShapeMorphScene,
  createSweatScene,
} from './examples/scenes';
import {
  createAngryScene,
  createChargingScene,
  createDizzyScene,
  createEyeRollScene,
  createLoadingScene,
  createLoveScene,
  createLowBatteryScene,
  createMusicScene,
  createQuestionScene,
  createSadScene,
  createSleepyScene,
  createSurprisedScene,
} from './examples/emotions';
import {
  createCryingScene,
  createDashScene,
  createErrorScene,
  createExcitedScene,
  createIdleBreathScene,
  createLaughingScene,
  createLookAroundScene,
  createMischiefScene,
  createMorphCycleScene,
  createMuteScene,
  createNodScene,
  createOverheatScene,
  createPoutyScene,
  createScanScene,
  createScaredScene,
  createShakeScene,
  createShyScene,
  createSmugScene,
  createSpeechlessScene,
  createSuccessScene,
  createTalkingScene,
  createWifiScene,
  createWinkScene,
  createYawnScene,
} from './examples/expressions';
import {
  createBawlScene,
  createCuteBegScene,
  createCuteBlinkScene,
  createCuteCuriousScene,
  createCuteDrowsyScene,
  createCuteGrinScene,
  createCuteLoveScene,
  createCuteSmileScene,
  createCuteStarEyesScene,
  createDoubleTakeScene,
  createEyeballPopScene,
  createJawDropScene,
  createPopEyesScene,
  createRageScene,
  createSmugFloatScene,
  createSquashBounceScene,
  createVibrateScene,
} from './examples/cute';
import {
  createBashfulScene,
  createContentScene,
  createPraisedScene,
  createPeekScene,
  createEagerScene,
  createSpotScene,
  createGreetScene,
  createPuzzledScene,
  createDelightScene,
  createFrolicScene,
  createActCuteScene,
  createGaspScene,
  createWhimperScene,
  createDozeScene,
  createHungryScene,
  createFocusScene,
  createTsundereScene,
  createSmirkScene,
  createFlinchScene,
  createBlankScene,
  createComfortedScene,
  createHmphScene,
  createGrooveScene,
  createBlinkTwiceScene,
} from './examples/cuteExtra';
import {
  createIdlePulseScene,
  createWakeScene,
  createSleepScene,
  createBootScene,
  createThinkingScene,
  createComputingScene,
  createProgressScene,
  createSpinnerScene,
  createListeningScene,
  createSpeakingScene,
  createConfirmScene,
  createRejectScene,
  createInquireScene,
  createScanLineScene,
  createTargetingScene,
  createTrackingScene,
  createDetectedScene,
  createErrorFlashScene,
  createWarningScene,
  createOverloadScene,
  createLowPowerScene,
  createLinkScene,
} from './examples/minimal';
import {
  addKeyframeAt,
  applyTracks,
  copyAllTracksToObject,
  copyTrackToObject,
  deleteKeyframeAt,
  deleteKeyframeNear,
  deleteTrack,
  earliestContentTime,
  findState,
  moveKeyframe,
  moveLeadingTimeToEnd,
  updateKeyframe,
  TransitionState,
} from './runtime/engine';
import { applyCornerRadiusToObject, encodePath, isStrokeType, shapeToPath } from './runtime/pathMorph';
import { autoSmoothPath, makeCornerPoint, normalizePath } from './runtime/pathEdit';
import { fromDisplayCoords, setObjectCenter } from './runtime/render';
import { morphObjectToObject } from './runtime/objectMorph';
import { MultiAlignOp, applyMultiLayout } from './runtime/multiLayout';
import { CanvasView } from './editor/CanvasView';
import { StateList } from './editor/StateList';
import { ObjectList } from './editor/ObjectList';
import { Inspector } from './editor/Inspector';
import { Timeline, SelectedKeyframe } from './editor/Timeline';
import { Splitter } from './editor/Splitter';
import { Composer } from './editor/Composer';
import { Recipe, composeExpression, composeState } from './model/compose';
import {
  TEMPLATE_FORMAT,
  TemplateError,
  expandTemplate,
  sceneToTemplate,
  stringifyTemplate,
} from './model/template';
import { exportSceneGif } from './export/oledGif';
import { convertGifToWebm, downloadBlob } from './export/gifToVideo';
import { uploadEmotionGif } from './export/upload';
import { Menu, MenuEntry } from './ui/Menu';
import { Tip, TooltipProvider } from './ui/Tooltip';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  ArrowDownToLine,
  ArrowUpToLine,
  Ban,
  BatteryCharging,
  BatteryLow,
  BoxSelect,
  Circle,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipHorizontal2,
  FlipVertical,
  Activity,
  Check,
  Frown,
  Gauge,
  Radar,
  Crosshair,
  AudioLines,
  Grid2x2,
  Power,
  Grid2x2Check,
  Grid2x2X,
  Heart,
  LoaderCircle,
  type LucideIcon,
  MessageCircle,
  Minus,
  Moon,
  MousePointerSquareDashed,
  Music,
  ScanEye,
  ScanLine,
  Sparkle,
  Thermometer,
  Trash2,
  TriangleAlert,
  VolumeX,
  Waves,
  Wifi,
  X,
  Zap,
  Droplet,
  FileDown,
  FileJson,
  FilePlus,
  Film,
  FolderOpen,
  HelpCircle,
  Image as ImageIcon,
  Monitor,
  Pause,
  Play,
  Redo2,
  Save,
  SaveAll,
  Shapes,
  Smile,
  Sparkles,
  Undo2,
  UploadCloud,
} from 'lucide-react';
import './styles.css';
function loadLayout() {
  try {
    const raw = localStorage.getItem('lark.layout');
    if (!raw) return null;
    return JSON.parse(raw) as { left: number; right: number; timeline: number };
  } catch {
    return null;
  }
}

interface ExampleDef {
  key: string;
  label: string;
  group: string;
  make: () => Scene;
  /** transition demos start paused so the state switch is visible */
  autoplay?: boolean;
}

const EXAMPLES: ExampleDef[] = [
  { key: 'sweat', label: '流汗', group: '基础情绪', make: createSweatScene },
  { key: 'happy', label: '开心 / 生气', group: '基础情绪', make: createHappyAngryScene, autoplay: false },
  { key: 'sad', label: '难过', group: '基础情绪', make: createSadScene },
  { key: 'surprised', label: '惊讶', group: '基础情绪', make: createSurprisedScene },
  { key: 'sleepy', label: '困', group: '基础情绪', make: createSleepyScene },
  { key: 'question', label: '疑问', group: '基础情绪', make: createQuestionScene },

  { key: 'love', label: '爱心眼', group: '强表现', make: createLoveScene },
  { key: 'dizzy', label: '晕', group: '强表现', make: createDizzyScene },
  { key: 'angry', label: '生气', group: '强表现', make: createAngryScene },
  { key: 'eyeroll', label: '白眼', group: '强表现', make: createEyeRollScene },

  { key: 'charging', label: '充电', group: '状态提示', make: createChargingScene },
  { key: 'lowbattery', label: '低电量', group: '状态提示', make: createLowBatteryScene },
  { key: 'music', label: '听音乐', group: '状态提示', make: createMusicScene },
  { key: 'loading', label: '加载中', group: '状态提示', make: createLoadingScene },

  { key: 'cartoon', label: '卡通眨眼', group: '动效示例', make: createCartoonBlinkScene },
  { key: 'blink', label: '简单眨眼', group: '动效示例', make: createBlinkScene },
  { key: 'morph', label: '圆形 → 不规则形变', group: '动效示例', make: createShapeMorphScene },
  { key: 'ball', label: '弹力球', group: '动效示例', make: createBouncyBallScene },

  { key: 'm_idlepulse', label: '待机脉冲', group: '极简几何', make: createIdlePulseScene },
  { key: 'm_wake', label: '唤醒', group: '极简几何', make: createWakeScene },
  { key: 'm_sleep', label: '休眠', group: '极简几何', make: createSleepScene },
  { key: 'm_boot', label: '启动', group: '极简几何', make: createBootScene },
  { key: 'm_thinking', label: '思考', group: '极简几何', make: createThinkingScene },
  { key: 'm_computing', label: '运算', group: '极简几何', make: createComputingScene },
  { key: 'm_progress', label: '进度', group: '极简几何', make: createProgressScene },
  { key: 'm_spinner', label: '载入', group: '极简几何', make: createSpinnerScene },
  { key: 'm_listening', label: '监听', group: '极简几何', make: createListeningScene },
  { key: 'm_speaking', label: '应答', group: '极简几何', make: createSpeakingScene },
  { key: 'm_confirm', label: '确认', group: '极简几何', make: createConfirmScene },
  { key: 'm_reject', label: '否定', group: '极简几何', make: createRejectScene },
  { key: 'm_inquire', label: '询问', group: '极简几何', make: createInquireScene },
  { key: 'm_scanline', label: '扫描线', group: '极简几何', make: createScanLineScene },
  { key: 'm_targeting', label: '定位', group: '极简几何', make: createTargetingScene },
  { key: 'm_tracking', label: '追踪', group: '极简几何', make: createTrackingScene },
  { key: 'm_detected', label: '检出', group: '极简几何', make: createDetectedScene },
  { key: 'm_errorflash', label: '故障', group: '极简几何', make: createErrorFlashScene },
  { key: 'm_warning', label: '警告', group: '极简几何', make: createWarningScene },
  { key: 'm_overload', label: '过载', group: '极简几何', make: createOverloadScene },
  { key: 'm_lowpower', label: '低电', group: '极简几何', make: createLowPowerScene },
  { key: 'm_link', label: '连接', group: '极简几何', make: createLinkScene },

  { key: 'cuteblink', label: '可爱眨眼', group: '可爱风', make: createCuteBlinkScene },
  { key: 'cutesmile', label: '甜笑', group: '可爱风', make: createCuteSmileScene },
  { key: 'cutestar', label: '星星眼', group: '可爱风', make: createCuteStarEyesScene },
  { key: 'cutelove', label: '心动', group: '可爱风', make: createCuteLoveScene },
  { key: 'cutecurious', label: '好奇', group: '可爱风', make: createCuteCuriousScene },
  { key: 'cutebeg', label: '撒娇', group: '可爱风', make: createCuteBegScene },
  { key: 'cutegrin', label: '傻笑', group: '可爱风', make: createCuteGrinScene },
  { key: 'cutedrowsy', label: '犯困', group: '可爱风', make: createCuteDrowsyScene },

  { key: 'bashful', label: '捂脸羞', group: '可爱风', make: createBashfulScene },
  { key: 'content', label: '满足', group: '可爱风', make: createContentScene },
  { key: 'praised', label: '被夸奖', group: '可爱风', make: createPraisedScene },
  { key: 'peek', label: '偷看', group: '可爱风', make: createPeekScene },
  { key: 'eager', label: '期待', group: '可爱风', make: createEagerScene },
  { key: 'spot', label: '发现', group: '可爱风', make: createSpotScene },
  { key: 'greet', label: '打招呼', group: '可爱风', make: createGreetScene },
  { key: 'puzzled', label: '困惑', group: '可爱风', make: createPuzzledScene },
  { key: 'delight', label: '惊喜', group: '可爱风', make: createDelightScene },
  { key: 'frolic', label: '撒欢', group: '可爱风', make: createFrolicScene },
  { key: 'actcute', label: '卖萌', group: '可爱风', make: createActCuteScene },
  { key: 'gasp', label: '抽气', group: '可爱风', make: createGaspScene },
  { key: 'whimper', label: '委屈巴巴', group: '可爱风', make: createWhimperScene },
  { key: 'doze', label: '打瞌睡', group: '可爱风', make: createDozeScene },
  { key: 'hungry', label: '饿了', group: '可爱风', make: createHungryScene },
  { key: 'focus', label: '专注', group: '可爱风', make: createFocusScene },
  { key: 'tsundere', label: '傲娇', group: '可爱风', make: createTsundereScene },
  { key: 'smirk', label: '得瑟', group: '可爱风', make: createSmirkScene },
  { key: 'flinch', label: '躲避', group: '可爱风', make: createFlinchScene },
  { key: 'blank', label: '呆住', group: '可爱风', make: createBlankScene },
  { key: 'comforted', label: '被安慰', group: '可爱风', make: createComfortedScene },
  { key: 'hmph', label: '哼哼', group: '可爱风', make: createHmphScene },
  { key: 'groove', label: '摇头晃脑', group: '可爱风', make: createGrooveScene },
  { key: 'blinktwice', label: '眨巴眨巴', group: '可爱风', make: createBlinkTwiceScene },

  { key: 'popeyes', label: '爆睁', group: '夸张卡通', make: createPopEyesScene },
  { key: 'jawdrop', label: '下巴掉了', group: '夸张卡通', make: createJawDropScene },
  { key: 'doubletake', label: '二次反应', group: '夸张卡通', make: createDoubleTakeScene },
  { key: 'squashbounce', label: '弹跳压扁', group: '夸张卡通', make: createSquashBounceScene },
  { key: 'eyeballpop', label: '眼珠飞出', group: '夸张卡通', make: createEyeballPopScene },
  { key: 'vibrate', label: '抖成残影', group: '夸张卡通', make: createVibrateScene },
  { key: 'rage', label: '怒气冲天', group: '夸张卡通', make: createRageScene },
  { key: 'bawl', label: '爆哭', group: '夸张卡通', make: createBawlScene },
  { key: 'smugfloat', label: '得意飞起', group: '夸张卡通', make: createSmugFloatScene },

  { key: 'smug', label: '得意', group: '更多情绪', make: createSmugScene },
  { key: 'pouty', label: '委屈', group: '更多情绪', make: createPoutyScene },
  { key: 'shy', label: '害羞', group: '更多情绪', make: createShyScene },
  { key: 'excited', label: '兴奋', group: '更多情绪', make: createExcitedScene },
  { key: 'speechless', label: '无语', group: '更多情绪', make: createSpeechlessScene },
  { key: 'mischief', label: '坏笑', group: '更多情绪', make: createMischiefScene },
  { key: 'crying', label: '哭', group: '更多情绪', make: createCryingScene },
  { key: 'laughing', label: '大笑', group: '更多情绪', make: createLaughingScene },
  { key: 'scared', label: '害怕', group: '更多情绪', make: createScaredScene },
  { key: 'wink', label: '眨单眼', group: '更多情绪', make: createWinkScene },

  { key: 'lookaround', label: '左右张望', group: '行为动作', make: createLookAroundScene },
  { key: 'nod', label: '点头', group: '行为动作', make: createNodScene },
  { key: 'shake', label: '摇头', group: '行为动作', make: createShakeScene },
  { key: 'talking', label: '说话', group: '行为动作', make: createTalkingScene },
  { key: 'yawn', label: '打哈欠', group: '行为动作', make: createYawnScene },

  { key: 'wifi', label: 'WiFi 连接', group: '状态提示', make: createWifiScene },
  { key: 'success', label: '成功', group: '状态提示', make: createSuccessScene },
  { key: 'error', label: '错误', group: '状态提示', make: createErrorScene },
  { key: 'overheat', label: '温度过高', group: '状态提示', make: createOverheatScene },
  { key: 'mute', label: '静音', group: '状态提示', make: createMuteScene },
  { key: 'idle', label: '待机呼吸', group: '状态提示', make: createIdleBreathScene },

  { key: 'dash', label: '冲刺', group: '动效示例', make: createDashScene },
  { key: 'scan', label: '扫描', group: '动效示例', make: createScanScene },
  { key: 'morphcycle', label: '形变循环', group: '动效示例', make: createMorphCycleScene },

  { key: 'empty', label: '空白场景', group: '新建', make: createEmptyScene, autoplay: false },
];

const EXAMPLE_GROUPS = ['极简几何', '可爱风', '夸张卡通', '基础情绪', '更多情绪', '强表现', '行为动作', '状态提示', '动效示例', '新建'];

const EXAMPLE_ICON: Record<string, LucideIcon> = {
  sweat: Droplet,
  happy: Smile,
  sad: Frown,
  surprised: Sparkle,
  sleepy: Moon,
  question: HelpCircle,
  love: Heart,
  dizzy: X,
  angry: Zap,
  eyeroll: EyeOff,
  charging: BatteryCharging,
  lowbattery: BatteryLow,
  music: Music,
  loading: LoaderCircle,
  cartoon: Eye,
  blink: Eye,
  morph: Shapes,
  ball: Circle,
  empty: FilePlus,

  m_idlepulse: Circle,
  m_wake: Sparkles,
  m_sleep: Moon,
  m_boot: Power,
  m_thinking: LoaderCircle,
  m_computing: Grid2x2,
  m_progress: Minus,
  m_spinner: LoaderCircle,
  m_listening: AudioLines,
  m_speaking: AudioLines,
  m_confirm: Check,
  m_reject: X,
  m_inquire: HelpCircle,
  m_scanline: ScanLine,
  m_targeting: Crosshair,
  m_tracking: ScanEye,
  m_detected: Radar,
  m_errorflash: TriangleAlert,
  m_warning: TriangleAlert,
  m_overload: Activity,
  m_lowpower: BatteryLow,
  m_link: Wifi,

  smug: Smile,
  pouty: Frown,
  shy: Heart,
  excited: Sparkles,
  speechless: Minus,
  mischief: Smile,
  crying: Droplet,
  laughing: Smile,
  scared: Waves,
  wink: Eye,

  lookaround: ScanEye,
  nod: ArrowDownToLine,
  shake: FlipHorizontal,
  talking: MessageCircle,
  yawn: Moon,

  wifi: Wifi,
  success: Check,
  error: TriangleAlert,
  overheat: Thermometer,
  mute: VolumeX,
  idle: Activity,

  dash: Gauge,
  scan: ScanLine,
  morphcycle: Shapes,
};

const GROUP_ICON: Record<string, LucideIcon> = {
  极简几何: Circle,
  可爱风: Heart,
  夸张卡通: Sparkles,
  基础情绪: Smile,
  更多情绪: Heart,
  强表现: Sparkles,
  行为动作: MessageCircle,
  状态提示: Activity,
  动效示例: Film,
  新建: FilePlus,
};

export default function App() {
  const saved = loadLayout();
  const [scene, setScene] = useState<Scene>(() => createSweatScene());
  const [filePath, setFilePath] = useState<string | undefined>();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** marquee selection; the primary selectedId stays the one the inspector edits */
  const [selectionIds, setSelectionIds] = useState<string[]>([]);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [transition, setTransition] = useState<TransitionState | null>(null);
  const [status, setStatus] = useState('已加载示例：流汗（自动播放）');
  /** import failures need to be impossible to miss — the status bar is too quiet */
  const [banner, setBanner] = useState<{ title: string; detail: string } | null>(null);
  const [deviceHost, setDeviceHost] = useState(() => localStorage.getItem('lark.deviceHost') || '192.168.4.1');
  const [autoKeyframe, setAutoKeyframe] = useState(true);
  const [symmetry, setSymmetry] = useState(false);
  /** Floyd-Steinberg dithering was implemented in the exporter but never exposed */
  const [dither, setDither] = useState(false);
  const [leftWidth, setLeftWidth] = useState(saved?.left ?? 240);
  const [rightWidth, setRightWidth] = useState(saved?.right ?? 300);
  const [timelineHeight, setTimelineHeight] = useState(saved?.timeline ?? 200);
  const [selectedKeyframe, setSelectedKeyframe] = useState<SelectedKeyframe | null>(null);
  /** 记住当前工程路径，下次启动自动打开 */
  useEffect(() => {
    if (filePath) localStorage.setItem('lark.lastFile', filePath);
  }, [filePath]);

  /** 启动时恢复上次关闭的工程 */
  useEffect(() => {
    const last = localStorage.getItem('lark.lastFile');
    if (!last || !window.larkApi?.readLark) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await window.larkApi!.readLark!(last);
        if (cancelled) return;
        if (!res) {
          localStorage.removeItem('lark.lastFile');
          setStatus('上次工程文件不存在，已保留当前示例');
          return;
        }
        const parsed = parseAnyScene(res.content);
        history.current.clear();
        setScene(parsed);
        setFilePath(res.filePath);
        setSelectedId(null);
        setSelectionIds([]);
        setSelectedKeyframe(null);
        setPlayhead(0);
        setStatus(`已恢复上次工程 ${res.filePath}`);
      } catch (e) {
        if (!cancelled) setStatus(`恢复上次工程失败：${e instanceof Error ? e.message : String(e)}`);
      }
    })();
    return () => {
      cancelled = true;
    };
    // 只在挂载时跑一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [motionDrawing, setMotionDrawing] = useState(false);
  const [motionSelectedSeg, setMotionSelectedSeg] = useState<number | null>(null);
  const [selectedKeyframes, setSelectedKeyframes] = useState<SelectedKeyframe[]>([]);
  const keyframeClip = useRef<{ prop: string; dt: number; keyframe: Keyframe }[]>([]);
  const autoKfRef = useRef(true);
  autoKfRef.current = autoKeyframe;
  const symmetryRef = useRef(false);
  symmetryRef.current = symmetry;
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedId;
  const selectionRef = useRef<string[]>([]);
  selectionRef.current = selectionIds;
  const playheadRef = useRef(0);
  playheadRef.current = playhead;
  const history = useRef(new HistoryStack());
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const raf = useRef<number>(0);
  const lastTs = useRef<number>(0);

  useEffect(() => {
    localStorage.setItem(
      'lark.layout',
      JSON.stringify({ left: leftWidth, right: rightWidth, timeline: timelineHeight }),
    );
  }, [leftWidth, rightWidth, timelineHeight]);

  const commit = useCallback((next: Scene, record: boolean | string = true) => {
    // a string acts as a coalesce key: continuous edits collapse into one undo step
    if (record !== false) {
      history.current.push(sceneRef.current, typeof record === 'string' ? record : undefined);
    }
    setScene(next);
  }, []);

  const updateActiveState = useCallback(
    (fn: (s: LarkState) => LarkState, record: boolean | string = true) => {
      const cur = sceneRef.current;
      const st = getActiveState(cur);
      if (!st) return;
      const nextState = fn(st);
      const next = cloneScene(cur);
      next.states = next.states.map((s) => (s.id === nextState.id ? nextState : s));
      commit(next, record);
    },
    [commit],
  );

  // playback loop
  useEffect(() => {
    if (!playing && !transition) return;
    lastTs.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTs.current) / 1000;
      lastTs.current = now;
      setPlayhead((t) => {
        const st = getActiveState(sceneRef.current);
        const dur = st?.duration || 1;
        return (t + dt) % dur;
      });
      setTransition((tr) => {
        if (!tr) return null;
        const nextP = tr.progress + dt / Math.max(0.05, tr.duration);
        if (nextP >= 1) {
          setScene((sc) => ({ ...sc, activeStateId: tr.to.id }));
          return null;
        }
        return { ...tr, progress: nextP };
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, !!transition]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      const meta = e.ctrlKey || e.metaKey;
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          const next = history.current.redo(sceneRef.current);
          if (next) setScene(next);
        } else {
          const prev = history.current.undo(sceneRef.current);
          if (prev) setScene(prev);
        }
      }
      if (meta && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveScene(false);
      }
      if (meta && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (selectedRef.current) duplicateObject(selectedRef.current);
      }
      if (e.key === ' ' && !typing) {
        e.preventDefault();
        setPlaying((p) => !p);
      }
      if (meta && e.key.toLowerCase() === 'c' && !typing && selectedKeyframes.length) {
        e.preventDefault();
        copySelectedKeyframes();
      }
      if (meta && e.key.toLowerCase() === 'v' && !typing && keyframeClip.current.length) {
        e.preventDefault();
        pasteKeyframesAtPlayhead();
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !typing) {
        const ids = selectionRef.current.length
          ? selectionRef.current
          : selectedRef.current
            ? [selectedRef.current]
            : [];
        if (ids.length) deleteObjects(ids);
      }
      if (!typing && selectedRef.current && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const id = selectedRef.current;
        updateActiveState((st) => {
          let next = cloneState(st);
          const o = next.objects.find((x) => x.id === id);
          if (!o) return next;
          if (e.key === 'ArrowLeft') o.props.frame.x -= step;
          if (e.key === 'ArrowRight') o.props.frame.x += step;
          if (e.key === 'ArrowUp') o.props.frame.y -= step;
          if (e.key === 'ArrowDown') o.props.frame.y += step;
          if (autoKfRef.current) {
            next = addKeyframeAt(next, id, 'frame.x', playheadRef.current, o.props.frame.x);
            next = addKeyframeAt(next, id, 'frame.y', playheadRef.current, o.props.frame.y);
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const selectState = (id: string) => {
    const cur = sceneRef.current;
    const from = getActiveState(cur);
    const to = findState(cur, id);
    if (!from || !to || from.id === to.id) {
      setScene({ ...cur, activeStateId: id });
      selectOnly(null);
      return;
    }
    if (playing) {
      setTransition({
        from,
        to,
        progress: 0,
        duration: to.transition.duration,
        curve: to.transition.curve,
      });
    } else {
      setScene({ ...cur, activeStateId: id });
      selectOnly(null);
      setPlayhead(0);
    }
  };

  const addState = () => {
    const cur = cloneScene(sceneRef.current);
    const base = getActiveState(cur)!;
    const id = uid('state');
    cur.states.push({
      ...JSON.parse(JSON.stringify(base)),
      id,
      name: `状态_${cur.states.length + 1}`,
      objects: base.objects.map((o) => ({ ...JSON.parse(JSON.stringify(o)), id: uid('obj') })),
      tracks: [],
    });
    cur.activeStateId = id;
    commit(cur);
  };

  const duplicateState = (id: string) => {
    const cur = cloneScene(sceneRef.current);
    const st = findState(cur, id);
    if (!st) return;
    const nid = uid('state');
    cur.states.push({
      ...JSON.parse(JSON.stringify(st)),
      id: nid,
      name: `${st.name}_copy`,
      objects: st.objects.map((o) => ({ ...JSON.parse(JSON.stringify(o)), id: uid('obj') })),
    });
    commit(cur);
  };

  const deleteState = (id: string) => {
    const cur = cloneScene(sceneRef.current);
    if (cur.states.length <= 1) return;
    cur.states = cur.states.filter((s) => s.id !== id);
    if (cur.activeStateId === id) cur.activeStateId = cur.states[0].id;
    commit(cur);
  };

  const addObject = (type: ObjType) => {
    updateActiveState((st) => {
      const next = cloneState(st);
      const id = uid('obj');
      const name =
        type === 'ellipse' || type === 'crescent'
          ? `eye_${next.objects.length + 1}`
          : `${type}_${next.objects.length + 1}`;
      const stroke = isStrokeType(type);
      const needsPath =
        stroke ||
        type === 'path' ||
        type === 'triangle' ||
        type === 'diamond' ||
        type === 'star' ||
        type === 'heart' ||
        type === 'crescent';
      const obj: LarkObject = {
        id,
        name,
        type,
        path: needsPath ? shapeToPath(type) : undefined,
        closed: stroke ? false : undefined,
        props: defaultProps({
          frame: { x: 70 + next.objects.length * 8, y: 40, w: 50, h: 50 },
          lookWeight: name.startsWith('eye_') ? 1 : 0,
          // 线条类默认描边不填充，否则开放路径会被填成实心块
          fill: !stroke,
          strokeWidth: stroke ? 2 : 0,
        }),
      };
      next.objects.push(obj);
      selectOnly(id);
      return next;
    });
  };

  const deleteObjects = (ids: string[]) => {
    if (!ids.length) return;
    const set = new Set(ids);
    // read through the ref so a stale keyboard-handler closure still reports right
    const names = getActiveState(sceneRef.current)?.objects.filter((o) => set.has(o.id)).map((o) => o.name) ?? [];
    updateActiveState((st) => {
      const next = cloneState(st);
      next.objects = next.objects.filter((o) => !set.has(o.id));
      next.tracks = next.tracks.filter((t) => !set.has(t.objectId));
      return next;
    });
    setSelectedId(null);
    setSelectionIds([]);
    setSelectedKeyframe(null);
    setStatus(names.length > 1 ? `已删除 ${names.length} 个图层` : `已删除「${names[0] ?? ''}」`);
  };

  const deleteObject = (id: string) => deleteObjects([id]);

  /** keep the primary selection and the marquee set in sync */
  const selectOnly = (id: string | null) => {
    setSelectedId(id);
    setSelectionIds(id ? [id] : []);
  };

  const duplicateObject = (id: string) => {
    updateActiveState((st) => {
      const next = cloneState(st);
      const src = next.objects.find((o) => o.id === id);
      if (!src) return next;
      const copy = cloneObject(src);
      copy.id = uid('obj');
      copy.name = `${src.name}_copy`;
      copy.props.frame.x += 10;
      copy.props.frame.y += 10;
      next.objects.push(copy);
      selectOnly(copy.id);
      return next;
    });
  };

  const flipObject = (id: string, axis: 'h' | 'v') => {
    updateActiveState((st) => {
      const next = cloneState(st);
      const o = next.objects.find((x) => x.id === id);
      if (!o) return next;
      if (axis === 'h') o.props.flipH = !o.props.flipH;
      else o.props.flipV = !o.props.flipV;
      return next;
    });
  };

  /** snapshot of the active state taken when the composer opens */
  const composerSnapshot = useRef<LarkState | null>(null);

  const previewRecipe = (recipe: Recipe) => {
    const cur = sceneRef.current;
    const st = getActiveState(cur);
    if (!st) return;
    if (!composerSnapshot.current) composerSnapshot.current = JSON.parse(JSON.stringify(st)) as LarkState;
    const { objects, tracks, duration, summary } = composeExpression(recipe, cur.canvas);
    const next = cloneScene(cur);
    next.states = next.states.map((s) =>
      s.id === st.id ? { ...s, objects, tracks, duration } : s,
    );
    // one coalesce key for the whole session so previews collapse into a single undo step
    commit(next, 'composer:preview');
    selectOnly(null);
    setSelectedKeyframe(null);
    setStatus(`组合预览：${summary}`);
  };

  const applyRecipe = (recipe: Recipe) => {
    composerSnapshot.current = null;
    history.current.breakCoalescing();
    const { summary } = composeExpression(recipe, sceneRef.current.canvas);
    setStatus(`已应用组合：${summary}`);
  };

  const cancelRecipe = () => {
    const snap = composerSnapshot.current;
    composerSnapshot.current = null;
    history.current.breakCoalescing();
    if (!snap) return;
    const next = cloneScene(sceneRef.current);
    next.states = next.states.map((s) => (s.id === snap.id ? snap : s));
    commit(next, false);
    selectOnly(null);
    setSelectedKeyframe(null);
    setStatus('已取消组合，恢复原状态');
  };

  const addRecipeAsState = (recipe: Recipe) => {
    // restore what the preview overwrote, then append a fresh state
    const snap = composerSnapshot.current;
    const cur = cloneScene(sceneRef.current);
    if (snap) cur.states = cur.states.map((s) => (s.id === snap.id ? snap : s));
    composerSnapshot.current = null;
    history.current.breakCoalescing();
    const st = composeState(recipe, cur.canvas);
    cur.states.push(st);
    cur.activeStateId = st.id;
    commit(cur);
    selectOnly(null);
    setSelectedKeyframe(null);
    setPlayhead(0);
    setStatus(`已添加新状态「${st.name}」`);
  };

  const toggleObjectHidden = (id: string) => {
    updateActiveState((st) => {
      const next = cloneState(st);
      const o = next.objects.find((x) => x.id === id);
      if (o) o.hidden = !o.hidden;
      return next;
    });
  };

  const reorderObject = (from: number, to: number) => {
    updateActiveState((st) => {
      const next = cloneState(st);
      if (from < 0 || from >= next.objects.length || to < 0 || to >= next.objects.length) return next;
      const [moved] = next.objects.splice(from, 1);
      next.objects.splice(to, 0, moved);
      return next;
    });
  };

  const handleDeleteKeyframeAt = (objectId: string, prop: string, index: number) => {
    updateActiveState((st) => deleteKeyframeAt(st, objectId, prop, index));
    setSelectedKeyframe(null);
  };

  const handleUpdateKeyframe = (
    objectId: string,
    prop: string,
    index: number,
    patch: Partial<Keyframe>,
  ) => {
    updateActiveState((st) => {
      const { state: next, index: newIndex } = updateKeyframe(st, objectId, prop, index, patch);
      const track = next.tracks.find((t) => t.objectId === objectId && t.prop === prop);
      const kf = track?.keyframes[newIndex];
      if (kf) {
        const name = next.objects.find((o) => o.id === objectId)?.name || objectId;
        setSelectedKeyframe({ objectId, objectName: name, prop, index: newIndex, keyframe: { ...kf } });
      }
      return next;
    });
  };

  const onObjectMove = (id: string, frame: { x: number; y: number; w: number; h: number }) => {
    updateActiveState((st) => {
      let next = cloneState(st);
      const o = next.objects.find((x) => x.id === id);
      if (!o) return next;
      o.props.frame = frame;
      if (autoKfRef.current) {
        const t = playheadRef.current;
        next = addKeyframeAt(next, id, 'frame.x', t, frame.x);
        next = addKeyframeAt(next, id, 'frame.y', t, frame.y);
        next = addKeyframeAt(next, id, 'frame.w', t, frame.w);
        next = addKeyframeAt(next, id, 'frame.h', t, frame.h);
      }
      next = syncSymmetry(next, o, 'frame.x');
      return next;
    }, false);
  };

  /** mirror one property onto the twin object, keyframes included */
  const syncSymmetry = (state: LarkState, src: LarkObject, prop: string): LarkState => {
    if (!symmetryRef.current) return state;
    // addKeyframeAt clones the state, so re-resolve both ends against `state`
    const source = state.objects.find((o) => o.id === src.id) ?? src;
    const twin = findMirror(state.objects, source);
    if (!twin) return state;
    const changed = applyMirror(source, twin, prop, sceneRef.current.canvas.w);
    if (!autoKfRef.current) return state;
    let next = state;
    for (const p of changed) {
      if (!isAnimatable(p)) continue;
      next = addKeyframeAt(next, twin.id, p, playheadRef.current, getPropValue(twin, p));
    }
    return next;
  };

  const onPathChange = (id: string, path: PathPoint[]) => {
    updateActiveState((st) => {
      let next = cloneState(st);
      const o = next.objects.find((x) => x.id === id);
      if (!o) return next;
      o.type = 'path';
      o.path = normalizePath(path);
      if (autoKfRef.current) {
        next = addKeyframeAt(next, id, 'path', playheadRef.current, encodePath(o.path));
      }
      next = syncSymmetry(next, o, 'path');
      return next;
    }, false);
  };

  const convertSelectedToPath = () => {
    if (!selectedId) return;
    updateActiveState((st) => {
      const next = cloneState(st);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      const sourceType = o.type === 'path' ? 'ellipse' : o.type;
      o.type = 'path';
      o.path = shapeToPath(sourceType);
      return next;
    });
    setStatus('已转为可形变路径：点选端点后拖黄柄调曲线');
  };

  const applyShapePath = (type: ObjType) => {
    if (!selectedId) return;
    updateActiveState((st) => {
      const next = cloneState(st);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      o.type = 'path';
      o.path = shapeToPath(type);
      return next;
    });
    setStatus(`已应用「${type}」路径，可拖端点/控制柄或打路径关键帧`);
  };

  const smoothAllPath = () => {
    if (!selectedId) return;
    updateActiveState((st) => {
      const next = cloneState(st);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o?.path?.length) return next;
      o.type = 'path';
      o.path = autoSmoothPath(o.path);
      return next;
    });
    setStatus('已全部转为平滑曲线');
  };

  const cornerAllPath = () => {
    if (!selectedId) return;
    updateActiveState((st) => {
      const next = cloneState(st);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o?.path?.length) return next;
      let path = normalizePath(o.path);
      for (let i = 0; i < path.length; i++) path = makeCornerPoint(path, i);
      o.type = 'path';
      o.path = path;
      return next;
    });
    setStatus('已全部转为直角折线');
  };

  const addPathKeyframe = () => {
    if (!selectedId) return;
    updateActiveState((s) => {
      const next = cloneState(s);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      if (o.type !== 'path' || !o.path?.length) {
        const sourceType = o.type === 'path' ? 'ellipse' : o.type;
        o.type = 'path';
        o.path = shapeToPath(sourceType);
      }
      return addKeyframeAt(next, selectedId, 'path', playhead, encodePath(o.path!));
    });
    setStatus(`已在 ${playhead.toFixed(2)}s 打路径关键帧`);
  };

  const changeProp = (prop: AnimatableProp | string, value: number | string | boolean, keyframe?: boolean) => {
    const st = getActiveState(sceneRef.current);
    if (!st) return;

    if (prop.startsWith('__state.')) {
      updateActiveState((s) => {
        const next = cloneState(s);
        if (prop === '__state.duration') next.duration = Number(value);
        if (prop === '__state.transition.duration') next.transition.duration = Number(value);
        if (prop === '__state.transition.curve') next.transition.curve = value as EaseCurve;
        return next;
      });
      return;
    }

    if (!selectedId) return;
    updateActiveState((s) => {
      let next = cloneState(s);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      if (prop === 'color') o.props.color = String(value);
      else if (prop === 'lookWeight') o.props.lookWeight = Number(value);
      else if (prop === 'rotation.anchorX') o.props.rotation.anchorX = Number(value);
      else if (prop === 'rotation.anchorY') o.props.rotation.anchorY = Number(value);
      else setPropValue(o, prop as AnimatableProp, value as number | string);

      if (keyframe && isAnimatable(prop)) {
        next = addKeyframeAt(next, selectedId, prop as AnimatableProp, playhead, getPropValue(o, prop as AnimatableProp));
      }
      next = syncSymmetry(next, o, prop);
      return next;
    }, `prop:${selectedId}:${prop}`);
  };

  const toggleKeyframeMultiSelect = (sel: SelectedKeyframe, additive: boolean) => {
    setSelectedKeyframes((prev) => {
      if (!additive) return [sel];
      const key = `${sel.objectId}:${sel.prop}:${sel.index}`;
      const hit = prev.some((s) => `${s.objectId}:${s.prop}:${s.index}` === key);
      return hit
        ? prev.filter((s) => `${s.objectId}:${s.prop}:${s.index}` !== key)
        : [...prev, sel];
    });
  };

  /** 以最早关键帧为基准记录相对时间，粘贴时整体落到播放头 */
  const copySelectedKeyframes = () => {
    const sels = selectedKeyframes;
    if (!sels.length) return;
    const base = Math.min(...sels.map((s) => s.keyframe.t));
    keyframeClip.current = sels.map((s) => ({
      prop: s.prop,
      dt: s.keyframe.t - base,
      keyframe: { ...s.keyframe },
    }));
    setStatus(`已复制 ${sels.length} 个关键帧（Ctrl+V 粘贴到当前物体的播放头）`);
  };

  const pasteKeyframesAtPlayhead = () => {
    const clips = keyframeClip.current;
    const targetId = selectedRef.current;
    if (!clips.length || !targetId) return;
    const t0 = playheadRef.current;
    updateActiveState((s) => {
      let next = cloneState(s);
      for (const c of clips) {
        if (!isAnimatable(c.prop)) continue;
        next = addKeyframeAt(
          next,
          targetId,
          c.prop as AnimatableProp,
          t0 + c.dt,
          c.keyframe.value,
          c.keyframe.curve,
        );
      }
      return next;
    }, 'paste-kf');
    setStatus(`已粘贴 ${clips.length} 个关键帧到播放头 ${t0.toFixed(2)}s`);
  };

  /** 圆角：烘焙成可编辑路径（保留尖角底稿），而不是只改数值 */
  const changeCornerRadius = (r: number) => {
    if (!selectedId) return;
    updateActiveState((s) => {
      const next = cloneState(s);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      applyCornerRadiusToObject(o, r);
      return next;
    }, `corner:${selectedId}`);
  };

  /**
   * 按显示坐标（左下角原点，Y 向上）设置中心。
   * 已有位置轨道时写入播放头关键帧，否则改静态 base——否则轨道插值会把编辑盖回去。
   */
  const setSelectedCenter = (dispX: number, dispY: number) => {
    if (!selectedId) return;
    updateActiveState((s) => {
      let next = cloneState(s);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      const canvasPt = fromDisplayCoords(dispX, dispY, sceneRef.current.canvas.h);
      const live = applyTracks(o, next.tracks, playhead);
      setObjectCenter(live, canvasPt.x, canvasPt.y);
      const nx = live.props.frame.x;
      const ny = live.props.frame.y;
      o.props.frame.x = nx;
      o.props.frame.y = ny;
      for (const [prop, v] of [
        ['frame.x', nx],
        ['frame.y', ny],
      ] as const) {
        const hasTrack = next.tracks.some((tr) => tr.objectId === selectedId && tr.prop === prop);
        if (hasTrack || autoKeyframe) {
          next = addKeyframeAt(next, selectedId, prop, playhead, v);
        }
      }
      return next;
    }, `center:${selectedId}`);
  };

  const morphSelectedTo = (toId: string, t0: number, t1: number, curve: EaseCurve) => {
    if (!selectedId) return;
    const toName = getActiveState(sceneRef.current)?.objects.find((o) => o.id === toId)?.name ?? toId;
    updateActiveState((s) => morphObjectToObject(s, selectedId, toId, { t0, t1, curve }));
    setStatus(`已生成变形：${t0.toFixed(2)}s → ${t1.toFixed(2)}s 变成「${toName}」（尺寸对齐，位置不变）`);
  };

  const setSelectedMotionPath = (mp: MotionPath | undefined) => {
    if (!selectedId) return;
    updateActiveState((s) => {
      const next = cloneState(s);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      // 清除或停用时把播放头上的视觉位置写回 frame，避免跳回创建时的坐标
      if (!mp || !mp.enabled) {
        const live = applyTracks(o, next.tracks, playhead);
        o.props.frame.x = live.props.frame.x;
        o.props.frame.y = live.props.frame.y;
      }
      if (mp) o.motionPath = mp;
      else delete o.motionPath;
      return next;
    }, `motion:${selectedId}`);
    setStatus(mp ? '已更新运动轨迹' : '已清除运动轨迹');
    if (!mp) setMotionSelectedSeg(null);
  };

  const applyLayoutToSelection = (op: MultiAlignOp) => {
    const ids = selectionIds.length > 1 ? selectionIds : [];
    if (ids.length < 2) {
      setStatus('对齐/分布需要先多选两个以上物体（Ctrl+点击）');
      return;
    }
    updateActiveState((s) => {
      const next = cloneState(s);
      const targets = ids
        .map((id) => next.objects.find((o) => o.id === id))
        .filter((o): o is NonNullable<typeof o> => !!o);
      applyMultiLayout(targets, op);
      return next;
    }, `layout:${op}`);
    setStatus(`已对 ${ids.length} 个物体执行「${op}」`);
  };

  /** 把前面的空白时间挪到末尾；cut 为空则自动检测最早内容 */
  const packLeadingEmpty = (cut?: number) => {
    const st = getActiveState(sceneRef.current);
    if (!st) return;
    const lead = cut ?? earliestContentTime(st);
    if (lead < 1e-3) {
      setStatus('前面没有可收紧的空白（最早关键帧/轨迹已在 0 附近）');
      return;
    }
    const preview = moveLeadingTimeToEnd(st, lead);
    const msg =
      preview.removed > 0
        ? `将把 0～${lead.toFixed(2)}s 挪到末尾。\n播放头之前有 ${preview.removed} 个关键帧会被删除，其余整体前移。\n总时长 ${st.duration.toFixed(2)}s 不变。继续？`
        : `将把 0～${lead.toFixed(2)}s 空白挪到末尾。\n所有关键帧前移 ${lead.toFixed(2)}s，总时长不变。继续？`;
    if (!window.confirm(msg)) return;
    updateActiveState((s) => moveLeadingTimeToEnd(s, lead).state, 'pack-leading');
    setStatus(
      preview.removed > 0
        ? `已挪走 ${lead.toFixed(2)}s（删除 ${preview.removed} 个前置关键帧）→ 末尾可用`
        : `已挪走 ${lead.toFixed(2)}s 空白 → 末尾可用`,
    );
  };

  const changeAppear =(kind: 'appear' | 'disappear', field: string, value: string | number) => {
    if (!selectedId) return;
    updateActiveState((s) => {
      const next = cloneState(s);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      (o.props[kind] as unknown as Record<string, unknown>)[field] = value;
      return next;
    });
  };

  const reportImportError = (e: unknown, file: string) => {
    const isTpl = e instanceof TemplateError;
    setBanner({
      title: isTpl ? `模板加载失败：${file}` : `打开失败：${file}`,
      detail: e instanceof Error ? e.message : String(e),
    });
    setStatus(isTpl ? '模板有问题，见上方提示' : '打开失败，见上方提示');
  };

  /**
   * Accepts either a full .lark scene or a hand/AI-authored template. Templates
   * are recognised by their `format` marker, or by states lacking ids (the
   * machine format always has them).
   */
  const parseAnyScene = (text: string): Scene => {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error(`不是合法的 JSON：${(e as Error).message}`);
    }
    const d = data as Record<string, unknown>;
    const looksLikeTemplate =
      d.format === TEMPLATE_FORMAT ||
      (Array.isArray(d.objects) && !d.states) ||
      (Array.isArray(d.states) && !(d.states[0] as Record<string, unknown>)?.id);
    return looksLikeTemplate ? expandTemplate(data) : parseScene(text);
  };

  const exportTemplate = async () => {
    try {
      const tpl = sceneToTemplate(sceneRef.current);
      const text = stringifyTemplate(tpl);
      const name = `${sceneRef.current.name || 'template'}.json`;
      if (window.larkApi?.saveJson) {
        const res = await window.larkApi.saveJson(text, name);
        setStatus(res ? `已导出模板 ${res.filePath}（${text.length} 字节）` : '已取消导出');
      } else {
        const blob = new Blob([text], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setStatus(`已下载模板 ${name}`);
      }
    } catch (e) {
      setStatus(`导出模板失败：${String(e)}`);
    }
  };

  const openScene = async () => {
    if (window.larkApi) {
      const res = await window.larkApi.openLark();
      if (!res) return;
      try {
        const sc = parseAnyScene(res.content);
        history.current.clear();
        setScene(sc);
        setFilePath(res.filePath);
        selectOnly(null);
        setSelectedKeyframe(null);
        setPlayhead(0);
        setStatus(`已打开 ${res.filePath}`);
      } catch (e) {
        // TemplateError carries the exact path, e.g. states[0].tracks[2]
        reportImportError(e, res.filePath);
      }
    } else {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.lark,.json';
      input.onchange = async () => {
        const f = input.files?.[0];
        if (!f) return;
        const text = await f.text();
        try {
          setScene(parseAnyScene(text));
          setFilePath(f.name);
          history.current.clear();
          selectOnly(null);
          setSelectedKeyframe(null);
          setPlayhead(0);
          setStatus(`已打开 ${f.name}`);
        } catch (e) {
          reportImportError(e, f.name);
        }
      };
      input.click();
    }
  };

  const saveScene = async (saveAs: boolean) => {
    const content = stringifyScene(sceneRef.current);
    if (window.larkApi) {
      const res = await window.larkApi.saveLark(content, saveAs ? undefined : filePath);
      if (res) {
        setFilePath(res.filePath);
        setStatus(`已保存 ${res.filePath}`);
      }
    } else {
      const blob = new Blob([content], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${sceneRef.current.name || 'scene'}.lark`;
      a.click();
      setStatus('已下载 .lark 工程');
    }
  };

  const exportGif = async (mode: 'oled' | 'preview') => {
    try {
      setStatus('正在导出 GIF…');
      const gif = exportSceneGif(sceneRef.current, { mode, fps: mode === 'oled' ? 10 : 16, dither });
      const name = `${sceneRef.current.name || 'emotion'}_${mode}.gif`;
      const buf = toArrayBuffer(gif);
      if (window.larkApi) {
        const res = await window.larkApi.saveGif(buf, name);
        setStatus(res ? `已导出 ${res.filePath}（${gif.byteLength} 字节）` : '已取消导出');
      } else {
        const blob = new Blob([buf], { type: 'image/gif' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setStatus(`已下载 ${name}（${gif.byteLength} 字节）`);
      }
    } catch (e) {
      setStatus(String(e));
    }
  };

  const gifToVideo = async () => {
    try {
      let buffer: ArrayBuffer | null = null;
      let baseName = 'emotion';
      if (window.larkApi?.openGif) {
        const res = await window.larkApi.openGif();
        if (!res) return;
        buffer = res.buffer;
        baseName = res.name.replace(/\.gif$/i, '') || 'emotion';
      } else {
        buffer = await new Promise<ArrayBuffer | null>((resolve) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/gif,.gif';
          input.onchange = async () => {
            const f = input.files?.[0];
            if (!f) {
              resolve(null);
              return;
            }
            baseName = f.name.replace(/\.gif$/i, '') || 'emotion';
            resolve(await f.arrayBuffer());
          };
          input.click();
        });
        if (!buffer) return;
      }

      setStatus('正在把 GIF 转成视频…');
      const result = await convertGifToWebm(buffer, (_r, tip) => setStatus(tip));
      const outName = `${baseName}.webm`;
      const ab = toArrayBuffer(result.data);
      if (window.larkApi?.saveVideo) {
        const saved = await window.larkApi.saveVideo(ab, outName);
        setStatus(
          saved
            ? `已生成视频 ${saved.filePath}（${result.frameCount} 帧 · ${result.width}×${result.height}）`
            : '已取消保存',
        );
      } else {
        downloadBlob(result.data, outName);
        setStatus(`已下载 ${outName}（${result.frameCount} 帧）`);
      }
    } catch (e) {
      setStatus(String(e));
    }
  };

  const uploadToDevice = async () => {
    localStorage.setItem('lark.deviceHost', deviceHost);
    try {
      setStatus('正在导出并上传…');
      const gif = exportSceneGif(sceneRef.current, { mode: 'oled', fps: 10 });
      const name = getActiveState(sceneRef.current)?.name || 'custom';
      const res = await uploadEmotionGif({ host: deviceHost, name, gif, play: true });
      setStatus(res.message);
    } catch (e) {
      setStatus(String(e));
    }
  };

  const showHelp = () => {
    window.alert(
      [
        '【Lark 使用说明】',
        '',
        '1. 左侧加状态/物体，点「复制」「删」管理',
        '2. 勾选右侧「自动关键帧」后：拖动物体或改属性会自动打点',
        '3. 时间轴可拖关键帧；右键关键帧删除',
        '4. 播放时点其他状态可看过渡；LOOK 控制视线',
        '5. 形状形变：椭圆「转为可形变路径」→ 两端改形并「打路径关键帧」',
        '6. 导出 OLED GIF 给机器狗，或填 IP 上传',
        '',
        '快捷键：空格播放 | Ctrl+S 保存 | Ctrl+Z 撤销 | Ctrl+D 复制',
        '方向键微调（Shift=10px）| Delete 删除物体',
      ].join('\n'),
    );
  };

  const loadExample = (kind: string) => {
    const example = EXAMPLES.find((e) => e.key === kind);
    if (!example) return;
    history.current.clear();
    selectOnly(null);
    setPlayhead(0);
    setSelectedKeyframe(null);
    setScene(example.make());
    setPlaying(example.autoplay !== false);
    setStatus(example.key === 'empty' ? '已新建空白场景' : `已加载示例：${example.label}`);
  };

  const active = getActiveState(scene);
  const selected = active?.objects.find((o) => o.id === selectedId) || null;
  // name of the twin the current selection would mirror onto, for the tooltip
  const symmetryHint = selected
    ? (findMirror(active?.objects ?? [], selected)?.name ?? mirrorNameOf(selected.name) ?? null)
    : null;

  const canvasMenuItems: MenuEntry[] = (() => {
    const multi = selectionIds.length > 1;
    if (multi) {
      return [
        { kind: 'label', label: `已选中 ${selectionIds.length} 个图层` },
        { label: '左对齐', icon: AlignStartVertical, onClick: () => applyLayoutToSelection('align-left') },
        { label: '右对齐', icon: AlignEndVertical, onClick: () => applyLayoutToSelection('align-right') },
        { label: '顶对齐', icon: AlignStartHorizontal, onClick: () => applyLayoutToSelection('align-top') },
        { label: '底对齐', icon: AlignEndHorizontal, onClick: () => applyLayoutToSelection('align-bottom') },
        {
          label: '水平居中',
          icon: AlignCenterVertical,
          onClick: () => applyLayoutToSelection('align-center-h'),
        },
        {
          label: '垂直居中',
          icon: AlignCenterHorizontal,
          onClick: () => applyLayoutToSelection('align-center-v'),
        },
        { kind: 'divider' },
        {
          label: '水平等距分布（按中心）',
          icon: AlignHorizontalSpaceAround,
          disabled: selectionIds.length < 3,
          onClick: () => applyLayoutToSelection('distribute-h'),
        },
        {
          label: '垂直等距分布（按中心）',
          icon: AlignVerticalSpaceAround,
          disabled: selectionIds.length < 3,
          onClick: () => applyLayoutToSelection('distribute-v'),
        },
        { kind: 'divider' },
        {
          label: `删除这 ${selectionIds.length} 个`,
          icon: Trash2,
          shortcut: 'Del',
          danger: true,
          onClick: () => deleteObjects(selectionIds),
        },
        { kind: 'divider' },
        { label: '取消选择', icon: Ban, onClick: () => selectOnly(null) },
      ];
    }
    if (!selected) {
      return [
        { kind: 'label', label: '空白处' },
        {
          label: '全选图层',
          icon: BoxSelect,
          disabled: !active?.objects.length,
          onClick: () => {
            const ids = (active?.objects ?? []).map((o) => o.id);
            setSelectionIds(ids);
            setSelectedId(ids[0] ?? null);
          },
        },
        { kind: 'divider' },
        { kind: 'label', label: '提示' },
        { label: '拖拽框选可多选，Delete 批量删除', icon: MousePointerSquareDashed, onClick: () => {} },
      ];
    }
    const idx = active?.objects.findIndex((o) => o.id === selected.id) ?? -1;
    const top = (active?.objects.length ?? 1) - 1;
    return [
      { kind: 'label', label: selected.name },
      { label: '复制', icon: Copy, shortcut: 'Ctrl+D', onClick: () => duplicateObject(selected.id) },
      {
        label: selected.hidden ? '显示' : '隐藏',
        icon: selected.hidden ? Eye : EyeOff,
        onClick: () => toggleObjectHidden(selected.id),
      },
      { kind: 'divider' },
      { label: '水平翻转', icon: FlipHorizontal, onClick: () => flipObject(selected.id, 'h') },
      { label: '垂直翻转', icon: FlipVertical, onClick: () => flipObject(selected.id, 'v') },
      { kind: 'divider' },
      {
        label: '移到顶层',
        icon: ArrowUpToLine,
        disabled: idx === top,
        onClick: () => reorderObject(idx, top),
      },
      {
        label: '移到底层',
        icon: ArrowDownToLine,
        disabled: idx === 0,
        onClick: () => reorderObject(idx, 0),
      },
      { kind: 'divider' },
      {
        label: '删除',
        icon: Trash2,
        shortcut: 'Del',
        danger: true,
        onClick: () => deleteObject(selected.id),
      },
    ];
  })();

  return (
    <TooltipProvider>
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Sparkles size={13} />
          </span>
          Lark
        </div>

        <div className="topbar-group">
          <Menu
            label="文件"
            items={[
              { label: '打开…', icon: FolderOpen, shortcut: 'Ctrl+O', onClick: () => void openScene() },
              { label: '保存', icon: Save, shortcut: 'Ctrl+S', onClick: () => void saveScene(false) },
              { label: '另存为…', icon: SaveAll, onClick: () => void saveScene(true) },
              { kind: 'divider' },
              { kind: 'label', label: 'AI 模板' },
              {
                label: '导入模板…（同「打开」）',
                icon: FileJson,
                onClick: () => void openScene(),
              },
              { label: '导出为模板 JSON…', icon: FileDown, onClick: () => void exportTemplate() },
              { kind: 'divider' },
              { label: '新建空白场景', icon: FilePlus, onClick: () => loadExample('empty') },
            ]}
          />
          <Menu
            label="示例"
            items={EXAMPLE_GROUPS.flatMap<MenuEntry>((group) => {
              const inGroup = EXAMPLES.filter((e) => e.group === group);
              if (!inGroup.length) return [];
              const items = inGroup.map<MenuEntry>((e) => ({
                label: e.label,
                icon: EXAMPLE_ICON[e.key] ?? Circle,
                onClick: () => loadExample(e.key),
              }));
              // single-entry groups don't deserve a submenu
              if (items.length === 1) return items;
              return [{ kind: 'sub', label: group, icon: GROUP_ICON[group], items }];
            })}
          />
          <Menu
            label="编辑"
            items={[
              {
                label: '撤销',
                icon: Undo2,
                shortcut: 'Ctrl+Z',
                onClick: () => {
                  const prev = history.current.undo(sceneRef.current);
                  if (prev) setScene(prev);
                },
              },
              {
                label: '重做',
                icon: Redo2,
                shortcut: 'Ctrl+Shift+Z',
                onClick: () => {
                  const next = history.current.redo(sceneRef.current);
                  if (next) setScene(next);
                },
              },
            ]}
          />
          <Menu
            label="导出"
            items={[
              { kind: 'label', label: '设备用' },
              { label: '导出 OLED GIF', icon: Monitor, onClick: () => void exportGif('oled') },
              {
                label: dither ? '抖动：开（灰色出网点）' : '抖动：关（硬阈值）',
                icon: dither ? Grid2x2Check : Grid2x2X,
                onClick: () => {
                  setDither((v) => !v);
                  setStatus(
                    dither
                      ? '已关闭抖动：每个像素按亮度硬判亮/灭'
                      : '已开启抖动：中间灰会变成网点，可表现第三种明暗',
                  );
                },
              },
              { kind: 'divider' },
              { kind: 'label', label: '预览用' },
              { label: '导出预览 GIF', icon: ImageIcon, onClick: () => void exportGif('preview') },
              { label: 'GIF 转 WebM 视频…', icon: Film, onClick: () => void gifToVideo() },
            ]}
          />
        </div>

        <div className="topbar-spacer" />

        <div className="transport">
          <Tip content={playing ? '暂停' : '播放'} shortcut="空格">
            <button
              type="button"
              className={`play-btn${playing ? ' is-playing' : ''}`}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? '暂停' : '播放'}
            </button>
          </Tip>
          <Tip content="开启后：拖动物体或改属性会自动在播放头写入关键帧">
            <button
              type="button"
              className={`toggle-chip${autoKeyframe ? ' on' : ''}`}
              onClick={() => setAutoKeyframe((v) => !v)}
            >
              <span className="dot" />
              自动关键帧
            </button>
          </Tip>
          <Tip
            content={
              symmetryHint
                ? `对称编辑：改动会镜像同步到「${symmetryHint}」`
                : '对称编辑：改动自动镜像到成对图层（命名如 eye_l ↔ eye_r）'
            }
          >
            <button
              type="button"
              className={`toggle-chip${symmetry ? ' on' : ''}`}
              onClick={() => setSymmetry((v) => !v)}
            >
              <FlipHorizontal2 size={12} />
              对称
            </button>
          </Tip>
          <Composer
            onPreview={previewRecipe}
            onApply={applyRecipe}
            onCancel={cancelRecipe}
            onAddAsState={addRecipeAsState}
          />
        </div>

        <div className="topbar-spacer" />

        <div className="topbar-group">
          <input
            className="host-input"
            value={deviceHost}
            onChange={(e) => setDeviceHost(e.target.value)}
            placeholder="设备 IP"
            title="机器狗的 IP 地址"
          />
          <Tip content="导出当前状态并上传到设备的 /custom_emo/">
            <button type="button" className="primary" onClick={() => void uploadToDevice()}>
              <UploadCloud size={14} />
              上传
            </button>
          </Tip>
          <div className="sep" />
          <Tip content="使用帮助">
            <button type="button" className="ghost icon-btn" onClick={showHelp}>
              <HelpCircle size={15} />
            </button>
          </Tip>
        </div>
      </header>

      {banner && (
        <div className="import-banner" role="alert">
          <TriangleAlert size={16} />
          <div className="import-banner-body">
            <strong>{banner.title}</strong>
            <pre>{banner.detail}</pre>
            <span className="import-banner-tip">
              把上面这段报错原文发给 AI，它能直接定位并修好。
            </span>
          </div>
          <button type="button" className="ghost sm icon-btn" onClick={() => setBanner(null)} title="关闭">
            <X size={14} />
          </button>
        </div>
      )}

      <div
        className="main"
        style={{
          gridTemplateColumns: `${leftWidth}px 5px minmax(200px, 1fr) 5px ${rightWidth}px`,
        }}
      >
        <aside className="left">
          <StateList
            states={scene.states}
            activeId={scene.activeStateId}
            onSelect={selectState}
            onAdd={addState}
            onDuplicate={duplicateState}
            onDelete={deleteState}
            onRename={(id, name) => {
              const next = cloneScene(scene);
              const st = next.states.find((s) => s.id === id);
              if (st) st.name = name;
              commit(next);
            }}
          />
          <ObjectList
            objects={active?.objects || []}
            selectedId={selectedId}
            selectionIds={selectionIds}
            onSelect={selectOnly}
            onAdd={addObject}
            onDuplicate={duplicateObject}
            onDelete={deleteObject}
            onRename={(id, name) => {
              updateActiveState((st) => {
                const next = cloneState(st);
                const o = next.objects.find((x) => x.id === id);
                if (o) o.name = name;
                return next;
              });
            }}
            onFlip={flipObject}
            onToggleHidden={toggleObjectHidden}
            onReorder={reorderObject}
          />
        </aside>

        <Splitter
          direction="horizontal"
          onDrag={(dx) => setLeftWidth((w) => Math.max(160, Math.min(480, w + dx)))}
        />

        <section className="center">
          <div className="center-canvas-wrap">
            <CanvasView
              scene={scene}
              selectedId={selectedId}
              playhead={playhead}
              playing={playing}
              transition={transition}
              onSelect={selectOnly}
              onLookChange={(look: Vec2) => setScene({ ...scene, look })}
              onObjectMove={onObjectMove}
              onPathChange={onPathChange}
              onCommit={() => {}}
              onDragStart={() => history.current.push(sceneRef.current)}
              selectionIds={selectionIds}
              onSelectionChange={setSelectionIds}
              contextMenuItems={canvasMenuItems}
              motionDrawing={motionDrawing}
              onMotionDrawingChange={setMotionDrawing}
              motionSelectedSeg={motionSelectedSeg}
              onMotionSelectSeg={setMotionSelectedSeg}
              onMotionPathChange={setSelectedMotionPath}
              onSetCenterCanvas={(x, y) => setSelectedCenter(x, scene.canvas.h - y)}
            />
          </div>
          <Splitter
            direction="vertical"
            onDrag={(dy) => setTimelineHeight((h) => Math.max(100, Math.min(420, h - dy)))}
          />
          <div className="center-timeline-wrap" style={{ height: timelineHeight }}>
            <Timeline
              state={active || null}
              playhead={playhead}
              playing={playing}
              selectedId={selectedId}
              selectedKeyframe={selectedKeyframe}
              onSeek={setPlayhead}
              onTogglePlay={() => setPlaying((p) => !p)}
              onSelectObject={selectOnly}
              onSelectKeyframe={(sel) => {
                selectOnly(sel.objectId);
                setSelectedKeyframe(sel);
                setPlayhead(sel.keyframe.t);
                setPlaying(false);
              }}
              onClearKeyframeSelection={() => {
                setSelectedKeyframe(null);
                setSelectedKeyframes([]);
              }}
              multiSelected={selectedKeyframes}
              onToggleMultiSelect={toggleKeyframeMultiSelect}
              onDeleteTrack={(objectId, prop) => {
                updateActiveState((st) => deleteTrack(st, objectId, prop), `deltrack:${objectId}:${prop}`);
                setSelectedKeyframes([]);
                setStatus(`已删除属性「${prop}」的全部关键帧`);
              }}
              onPackLeadingEmpty={packLeadingEmpty}
              onMoveKeyframe={(objectId, prop, index, newT) => {
                updateActiveState((st) => {
                  const { state: next, index: newIndex } = moveKeyframe(st, objectId, prop, index, newT);
                  const track = next.tracks.find((t) => t.objectId === objectId && t.prop === prop);
                  const kf = track?.keyframes[newIndex];
                  if (kf) {
                    const name = next.objects.find((o) => o.id === objectId)?.name || objectId;
                    setSelectedKeyframe({
                      objectId,
                      objectName: name,
                      prop,
                      index: newIndex,
                      keyframe: { ...kf },
                    });
                  }
                  return next;
                }, false);
              }}
              onDeleteKeyframeAt={handleDeleteKeyframeAt}
            />
          </div>
        </section>

        <Splitter
          direction="horizontal"
          onDrag={(dx) => setRightWidth((w) => Math.max(220, Math.min(520, w - dx)))}
        />

        <aside className="right">
          <Inspector
            object={selected}
            state={active || null}
            playhead={playhead}
            canvas={scene.canvas}
            onCanvasSizeChange={(w, h) => {
              const next = cloneScene(sceneRef.current);
              next.canvas = { w, h };
              commit(next);
              setStatus(`画布尺寸已设为 ${w}×${h}`);
            }}
            selectedKeyframe={selectedKeyframe}
            onSeek={setPlayhead}
            onUpdateKeyframe={handleUpdateKeyframe}
            onDeleteKeyframeAt={handleDeleteKeyframeAt}
            onClearKeyframeSelection={() => setSelectedKeyframe(null)}
            autoKeyframe={autoKeyframe}
            onAutoKeyframeChange={setAutoKeyframe}
            allObjects={active?.objects || []}
            onChangeProp={changeProp}
            onAddKeyframe={(prop) => {
              if (!selectedId || !active) return;
              const o = active.objects.find((x) => x.id === selectedId);
              if (!o) return;
              updateActiveState((st) => addKeyframeAt(st!, selectedId, prop, playhead, getPropValue(o, prop)));
            }}
            onDeleteKeyframe={(prop) => {
              if (!selectedId) return;
              updateActiveState((st) => deleteKeyframeNear(st!, selectedId, prop, playhead));
            }}
            onCopyTrack={(prop, toId) => {
              updateActiveState((st) => copyTrackToObject(st!, selectedId!, prop, toId));
              const name = active?.objects.find((o) => o.id === toId)?.name || toId;
              setStatus(`已复制「${prop}」关键帧到 ${name}`);
            }}
            onCopyAllTracks={(toId) => {
              if (!selectedId) return;
              const fromName = active?.objects.find((o) => o.id === selectedId)?.name || selectedId;
              const toName = active?.objects.find((o) => o.id === toId)?.name || toId;
              updateActiveState((st) => copyAllTracksToObject(st!, selectedId, toId));
              setStatus(`已复制 ${fromName} 的全部关键帧到 ${toName}`);
            }}
            onChangeAppear={changeAppear}
            onConvertToPath={convertSelectedToPath}
            onAddPathKeyframe={addPathKeyframe}
            onApplyShapePath={applyShapePath}
            onSmoothAllPath={smoothAllPath}
            onCornerAllPath={cornerAllPath}
            onChangeCornerRadius={changeCornerRadius}
            onSetCenter={setSelectedCenter}
            onMorphTo={morphSelectedTo}
            onMotionPathChange={setSelectedMotionPath}
            motionDrawing={motionDrawing}
            onToggleMotionDrawing={setMotionDrawing}
            motionSelectedSeg={motionSelectedSeg}
            onSelectMotionSeg={setMotionSelectedSeg}
          />
        </aside>
      </div>

      <footer className="statusbar">
        <span className="status">
          <span className="status-dot" />
          {status}
        </span>
        <div className="statusbar-spacer" />
        <div className="status-hints">
          <span>
            <kbd>空格</kbd>播放
          </span>
          <span>
            <kbd>Ctrl+S</kbd>保存
          </span>
          <span>
            <kbd>Ctrl+Z</kbd>撤销
          </span>
          <span>
            <kbd>Ctrl+D</kbd>复制
          </span>
          <span>
            <kbd>方向键</kbd>微调
          </span>
          <span>
            <kbd>Delete</kbd>删除
          </span>
        </div>
      </footer>
    </div>
    </TooltipProvider>
  );
}

function cloneState(st: LarkState): LarkState {
  return JSON.parse(JSON.stringify(st)) as LarkState;
}

function cloneObject(o: LarkObject): LarkObject {
  return JSON.parse(JSON.stringify(o)) as LarkObject;
}

function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return copy.buffer;
}

function isAnimatable(prop: string): prop is AnimatableProp {
  return [
    'opacity',
    'color',
    'frame.x',
    'frame.y',
    'frame.w',
    'frame.h',
    'scale.x',
    'scale.y',
    'translation.x',
    'translation.y',
    'rotation.angle',
    'transform3D.angle',
    'transform3D.pivotX',
    'transform3D.pivotY',
    'path',
  ].includes(prop);
}
