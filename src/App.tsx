import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatableProp,
  EaseCurve,
  Keyframe,
  LarkObject,
  LarkState,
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
import { addKeyframeAt, copyAllTracksToObject, copyTrackToObject, deleteKeyframeAt, deleteKeyframeNear, findState, moveKeyframe, updateKeyframe, TransitionState } from './runtime/engine';
import { encodePath, shapeToPath } from './runtime/pathMorph';
import { autoSmoothPath, makeCornerPoint, normalizePath } from './runtime/pathEdit';
import { CanvasView } from './editor/CanvasView';
import { StateList } from './editor/StateList';
import { ObjectList } from './editor/ObjectList';
import { Inspector } from './editor/Inspector';
import { Timeline, SelectedKeyframe } from './editor/Timeline';
import { Splitter } from './editor/Splitter';
import { exportSceneGif } from './export/oledGif';
import { convertGifToWebm, downloadBlob } from './export/gifToVideo';
import { uploadEmotionGif } from './export/upload';
import { Menu, MenuEntry } from './ui/Menu';
import { Tip, TooltipProvider } from './ui/Tooltip';
import {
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

  { key: 'cuteblink', label: '可爱眨眼', group: '可爱风', make: createCuteBlinkScene },
  { key: 'cutesmile', label: '甜笑', group: '可爱风', make: createCuteSmileScene },
  { key: 'cutestar', label: '星星眼', group: '可爱风', make: createCuteStarEyesScene },
  { key: 'cutelove', label: '心动', group: '可爱风', make: createCuteLoveScene },
  { key: 'cutecurious', label: '好奇', group: '可爱风', make: createCuteCuriousScene },
  { key: 'cutebeg', label: '撒娇', group: '可爱风', make: createCuteBegScene },
  { key: 'cutegrin', label: '傻笑', group: '可爱风', make: createCuteGrinScene },
  { key: 'cutedrowsy', label: '犯困', group: '可爱风', make: createCuteDrowsyScene },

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

const EXAMPLE_GROUPS = ['可爱风', '夸张卡通', '基础情绪', '更多情绪', '强表现', '行为动作', '状态提示', '动效示例', '新建'];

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
  const [deviceHost, setDeviceHost] = useState(() => localStorage.getItem('lark.deviceHost') || '192.168.4.1');
  const [autoKeyframe, setAutoKeyframe] = useState(true);
  const [symmetry, setSymmetry] = useState(false);
  const [leftWidth, setLeftWidth] = useState(saved?.left ?? 240);
  const [rightWidth, setRightWidth] = useState(saved?.right ?? 300);
  const [timelineHeight, setTimelineHeight] = useState(saved?.timeline ?? 200);
  const [selectedKeyframe, setSelectedKeyframe] = useState<SelectedKeyframe | null>(null);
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

  const commit = useCallback((next: Scene, record = true) => {
    if (record) history.current.push(sceneRef.current);
    setScene(next);
  }, []);

  const updateActiveState = useCallback(
    (fn: (s: LarkState) => LarkState, record = true) => {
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
      const needsPath =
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
        props: defaultProps({
          frame: { x: 70 + next.objects.length * 8, y: 40, w: 50, h: 50 },
          lookWeight: name.startsWith('eye_') ? 1 : 0,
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
    });
  };

  const changeAppear = (kind: 'appear' | 'disappear', field: string, value: string | number) => {
    if (!selectedId) return;
    updateActiveState((s) => {
      const next = cloneState(s);
      const o = next.objects.find((x) => x.id === selectedId);
      if (!o) return next;
      (o.props[kind] as unknown as Record<string, unknown>)[field] = value;
      return next;
    });
  };

  const openScene = async () => {
    if (window.larkApi) {
      const res = await window.larkApi.openLark();
      if (!res) return;
      try {
        const sc = parseScene(res.content);
        history.current.clear();
        setScene(sc);
        setFilePath(res.filePath);
        selectOnly(null);
        setStatus(`已打开 ${res.filePath}`);
      } catch (e) {
        setStatus(String(e));
      }
    } else {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.lark,.json';
      input.onchange = async () => {
        const f = input.files?.[0];
        if (!f) return;
        const text = await f.text();
        setScene(parseScene(text));
        setFilePath(f.name);
        history.current.clear();
        setStatus(`已打开 ${f.name}`);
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
      const gif = exportSceneGif(sceneRef.current, { mode, fps: mode === 'oled' ? 10 : 16 });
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
              onClearKeyframeSelection={() => setSelectedKeyframe(null)}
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
