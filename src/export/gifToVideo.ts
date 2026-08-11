/** GIF → WebM（Electron/Chromium ImageDecoder + MediaRecorder） */

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

function pickMime(): string {
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (const m of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  }
  return 'video/webm';
}

export interface GifToVideoResult {
  data: Uint8Array;
  width: number;
  height: number;
  frameCount: number;
  mime: string;
}

/**
 * 把 GIF 按原始帧延迟录成 WebM 视频，便于预览/分享。
 * 说明：这是「GIF→视频」转码，不是反向还原成可编辑的 Lark 矢量工程。
 */
export async function convertGifToWebm(
  gifData: ArrayBuffer,
  onProgress?: (ratio: number, tip: string) => void,
): Promise<GifToVideoResult> {
  if (typeof ImageDecoder === 'undefined') {
    throw new Error('当前环境不支持 ImageDecoder，请用 Electron / Chrome 打开');
  }
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('当前环境不支持 MediaRecorder');
  }

  const decoder = new ImageDecoder({ data: gifData, type: 'image/gif' });
  await decoder.tracks.ready;
  const track = decoder.tracks.selectedTrack;
  if (!track || track.frameCount < 1) throw new Error('无法读取 GIF 帧');

  const frameCount = track.frameCount;
  const first = await decoder.decode({ frameIndex: 0 });
  const width = first.image.displayWidth;
  const height = first.image.displayHeight;
  first.image.close();

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, width);
  canvas.height = Math.max(2, height);
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('无法创建画布');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const stream = canvas.captureStream(0);
  const videoTrack = stream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };
  const mime = pickMime();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: Math.max(800_000, width * height * 4),
  });
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    recorder.onerror = () => reject(new Error('录制视频失败'));
  });

  recorder.start(50);
  onProgress?.(0, `解码中 0/${frameCount}`);

  for (let i = 0; i < frameCount; i++) {
    const { image } = await decoder.decode({ frameIndex: i });
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    const delayMs = Math.max(20, (image.duration ?? 100_000) / 1000);
    image.close();
    videoTrack.requestFrame?.();
    // 给 captureStream 一点时间吃到这一帧
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
    await sleep(delayMs);
    onProgress?.((i + 1) / frameCount, `转码 ${i + 1}/${frameCount}`);
  }

  await sleep(80);
  if (recorder.state !== 'inactive') recorder.stop();
  const blob = await stopped;
  videoTrack.stop();
  decoder.close();

  const buf = new Uint8Array(await blob.arrayBuffer());
  if (!buf.byteLength) throw new Error('生成的视频为空，请换一张 GIF 重试');
  onProgress?.(1, '完成');
  return { data: buf, width, height, frameCount, mime };
}

export function downloadBlob(data: Uint8Array, filename: string, mime = 'video/webm') {
  const blob = new Blob([toArrayBuffer(data)], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return copy.buffer;
}
