/**
 * Rasterize animation frames and encode GIF89a (2-color OLED or multi-color preview).
 */

import { Scene } from '../model/schema';
import { resolveObjects, TransitionState, findState } from './../runtime/engine';
import { renderScene } from './../runtime/render';

export const OLED_W = 128;
export const OLED_H = 64;
export const MAX_FRAMES = 48;
export const MAX_OUTPUT_BYTES = 115 * 1024;

function luma(r: number, g: number, b: number) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function rgbaToOledIndexed(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  threshold = 128,
  invert = false,
  dither = false,
): Uint8Array {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    gray[i] = data[o + 3] < 16 ? 0 : luma(data[o], data[o + 1], data[o + 2]);
  }
  const out = new Uint8Array(w * h);
  if (!dither) {
    for (let i = 0; i < w * h; i++) {
      let bit = gray[i] >= threshold ? 1 : 0;
      if (invert) bit ^= 1;
      out[i] = bit;
    }
    return out;
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const old = gray[i];
      const neu = old >= threshold ? 255 : 0;
      let bit = neu ? 1 : 0;
      if (invert) bit ^= 1;
      out[i] = bit;
      const err = old - neu;
      if (x + 1 < w) gray[i + 1] += (err * 7) / 16;
      if (y + 1 < h) {
        if (x > 0) gray[i + w - 1] += (err * 3) / 16;
        gray[i + w] += (err * 5) / 16;
        if (x + 1 < w) gray[i + w + 1] += (err * 1) / 16;
      }
    }
  }
  return out;
}

/** Minimal GIF89a encoder for indexed frames */
export function encodeGif(
  width: number,
  height: number,
  frames: { indices: Uint8Array; delayCs: number }[],
  palette: number[], // RGB triplets flattened, length = colors*3, power-of-2 colors
): Uint8Array {
  const colorCount = palette.length / 3;
  let gctSize = 0;
  while (1 << (gctSize + 1) < colorCount) gctSize++;
  const parts: number[] = [];

  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i));
  };
  const push16 = (n: number) => {
    parts.push(n & 255, (n >> 8) & 255);
  };

  pushStr('GIF89a');
  push16(width);
  push16(height);
  parts.push(0x80 | gctSize); // GCT present
  parts.push(0); // bg
  parts.push(0); // pixel aspect
  for (let i = 0; i < (2 << gctSize) * 3; i++) {
    parts.push(palette[i] ?? 0);
  }

  // Netscape loop
  parts.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  parts.push(0x03, 0x01, 0x00, 0x00, 0x00);

  const minCodeSize = Math.max(2, gctSize + 1);

  for (const frame of frames) {
    parts.push(0x21, 0xf9, 0x04, 0x00);
    push16(Math.max(2, frame.delayCs));
    parts.push(0x00, 0x00); // transparent index unused, block end

    parts.push(0x2c);
    push16(0);
    push16(0);
    push16(width);
    push16(height);
    parts.push(0x00); // no local color table

    const compressed = lzwEncode(frame.indices, minCodeSize);
    parts.push(minCodeSize);
    let offset = 0;
    while (offset < compressed.length) {
      const size = Math.min(255, compressed.length - offset);
      parts.push(size);
      for (let i = 0; i < size; i++) parts.push(compressed[offset + i]);
      offset += size;
    }
    parts.push(0x00);
  }
  parts.push(0x3b);
  return new Uint8Array(parts);
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
  const clear = 1 << minCodeSize;
  const end = clear + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = end + 1;
  const maxCode = () => 1 << codeSize;

  const dict = new Map<string, number>();
  const resetDict = () => {
    dict.clear();
    for (let i = 0; i < clear; i++) dict.set(String.fromCharCode(i), i);
    nextCode = end + 1;
    codeSize = minCodeSize + 1;
  };
  resetDict();

  const outBits: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;
  const writeCode = (code: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      outBits.push(bitBuffer & 255);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  writeCode(clear);
  let w = String.fromCharCode(indices[0]);
  for (let i = 1; i < indices.length; i++) {
    const k = String.fromCharCode(indices[i]);
    const wk = w + k;
    if (dict.has(wk)) {
      w = wk;
    } else {
      writeCode(dict.get(w)!);
      if (nextCode < 4096) {
        dict.set(wk, nextCode++);
        if (nextCode === maxCode() + 1 && codeSize < 12) codeSize++;
      } else {
        writeCode(clear);
        resetDict();
      }
      w = k;
    }
  }
  writeCode(dict.get(w)!);
  writeCode(end);
  if (bitCount > 0) outBits.push(bitBuffer & 255);
  return outBits;
}

export interface ExportOptions {
  mode: 'oled' | 'preview';
  fps?: number;
  durationSec?: number;
  threshold?: number;
  dither?: boolean;
  invert?: boolean;
  stateId?: string;
}

export function exportSceneGif(scene: Scene, options: ExportOptions): Uint8Array {
  const fps = options.fps ?? 12;
  const state = findState(scene, options.stateId || scene.activeStateId) || scene.states[0];
  if (!state) throw new Error('没有可导出的状态');

  const duration = options.durationSec ?? state.duration;
  const frameCount = Math.min(MAX_FRAMES, Math.max(1, Math.round(duration * fps)));
  const delayCs = Math.max(2, Math.round(100 / fps));

  const srcW = scene.canvas.w;
  const srcH = scene.canvas.h;
  const outW = options.mode === 'oled' ? OLED_W : srcW;
  const outH = options.mode === 'oled' ? OLED_H : srcH;

  const off = document.createElement('canvas');
  off.width = srcW;
  off.height = srcH;
  const ctx = off.getContext('2d', { willReadFrequently: true })!;

  const scaleCanvas = document.createElement('canvas');
  scaleCanvas.width = outW;
  scaleCanvas.height = outH;
  const sctx = scaleCanvas.getContext('2d', { willReadFrequently: true })!;

  const frames: { indices: Uint8Array; delayCs: number }[] = [];

  for (let i = 0; i < frameCount; i++) {
    const t = (i / frameCount) * duration;
    const resolved = resolveObjects(state, t, scene.look, null);
    renderScene(ctx, srcW, srcH, resolved, {
      showHandles: false,
      showMotionPaths: false,
      background: '#000000',
    });

    // Smooth downscale, then threshold. Nearest-neighbour at ~0.5x drops every
    // other row/column outright, so thin strokes vanish instead of going grey —
    // averaging first lets them survive as mid-tones the threshold can judge.
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, outW, outH);
    // preserve aspect ratio: letterbox rather than stretch the artwork
    const fit = Math.min(outW / srcW, outH / srcH);
    const dw = Math.max(1, Math.round(srcW * fit));
    const dh = Math.max(1, Math.round(srcH * fit));
    sctx.drawImage(off, Math.floor((outW - dw) / 2), Math.floor((outH - dh) / 2), dw, dh);
    const img = sctx.getImageData(0, 0, outW, outH);

    if (options.mode === 'oled') {
      const indices = rgbaToOledIndexed(
        img.data,
        outW,
        outH,
        options.threshold ?? 128,
        options.invert ?? false,
        options.dither ?? false,
      );
      frames.push({ indices, delayCs });
    } else {
      // 16-color quantized preview (simple)
      const indices = new Uint8Array(outW * outH);
      for (let p = 0; p < outW * outH; p++) {
        const o = p * 4;
        const r = img.data[o] >> 4;
        const g = img.data[o + 1] >> 4;
        const b = img.data[o + 2] >> 4;
        // map to palette index 0..15 by brightness buckets if mostly mono
        indices[p] = Math.min(15, Math.floor(luma(img.data[o], img.data[o + 1], img.data[o + 2]) / 16));
      }
      frames.push({ indices, delayCs });
    }
  }

  if (options.mode === 'oled') {
    const palette = [0, 0, 0, 255, 255, 255];
    let gif = encodeGif(outW, outH, frames, palette);
    // shrink frames if too large
    while (gif.byteLength > MAX_OUTPUT_BYTES && frames.length > 4) {
      const half: typeof frames = [];
      for (let i = 0; i < frames.length; i += 2) {
        half.push({ ...frames[i], delayCs: frames[i].delayCs * 2 });
      }
      frames.length = 0;
      frames.push(...half);
      gif = encodeGif(outW, outH, frames, palette);
    }
    return gif;
  }

  const palette: number[] = [];
  for (let i = 0; i < 16; i++) {
    const v = Math.round((i / 15) * 255);
    palette.push(v, v, v);
  }
  return encodeGif(outW, outH, frames, palette);
}

export async function renderTransitionPreviewFrames(
  scene: Scene,
  fromId: string,
  toId: string,
  seconds = 0.5,
  fps = 20,
): Promise<ImageData[]> {
  const from = findState(scene, fromId);
  const to = findState(scene, toId);
  if (!from || !to) return [];
  const off = document.createElement('canvas');
  off.width = scene.canvas.w;
  off.height = scene.canvas.h;
  const ctx = off.getContext('2d')!;
  const n = Math.max(2, Math.round(seconds * fps));
  const out: ImageData[] = [];
  for (let i = 0; i < n; i++) {
    const progress = i / (n - 1);
    const transition: TransitionState = {
      from,
      to,
      progress,
      duration: to.transition.duration || seconds,
      curve: to.transition.curve,
    };
    const resolved = resolveObjects(to, 0, scene.look, transition);
    renderScene(ctx, scene.canvas.w, scene.canvas.h, resolved, {
      showHandles: false,
      showMotionPaths: false,
    });
    out.push(ctx.getImageData(0, 0, scene.canvas.w, scene.canvas.h));
  }
  return out;
}
