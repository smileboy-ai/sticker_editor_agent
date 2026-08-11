/** Upload exported GIF to dog device custom_emo slot */

function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return copy.buffer;
}

export async function uploadEmotionGif(opts: {
  host: string;
  name: string;
  gif: Uint8Array;
  play?: boolean;
}): Promise<{ ok: boolean; message: string }> {
  const host = opts.host.replace(/\/$/, '').replace(/^https?:\/\//, '');
  const base = `http://${host}`;
  const stem = opts.name.replace(/\.gif$/i, '').replace(/[^\w\-]+/g, '_');
  const path = `/custom_emo/${stem}.gif`;

  try {
    const blob = new Blob([toArrayBuffer(opts.gif)], { type: 'image/gif' });
    const form = new FormData();
    form.append('path', path);
    form.append('file', blob, `${stem}.gif`);

    const up = await fetch(`${base}/sdcard/upload`, { method: 'POST', body: form });
    if (!up.ok) {
      const text = await up.text().catch(() => '');
      return { ok: false, message: `上传失败：HTTP ${up.status} ${text}` };
    }

    await fetch(`${base}/custom_emo?cmd=reload`, { method: 'GET' }).catch(() => null);

    if (opts.play !== false) {
      await fetch(`${base}/custom_emo?cmd=play&name=${encodeURIComponent(stem)}`, { method: 'GET' }).catch(
        () => null,
      );
    }

    return { ok: true, message: `已上传到 ${path}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}
