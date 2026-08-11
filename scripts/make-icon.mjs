// Generates build/icon.ico from scratch — no image libraries.
// ICO (Vista+) may embed PNG directly, so we only need a PNG encoder.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SIZES = [256, 128, 64, 48, 32, 16];

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // truecolour + alpha
  // rows are filter-byte prefixed
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** rounded-rect gradient plate with two eyes — matches the in-app brand mark */
function draw(size) {
  const px = Buffer.alloc(size * size * 4);
  const s = size / 256; // design at 256 then scale
  const radius = 56 * s;
  const set = (x, y, r, g, b, a) => {
    const i = (y * size + x) * 4;
    // straight alpha-over onto whatever is there
    const sa = a / 255;
    const da = px[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    px[i] = Math.round((r * sa + px[i] * da * (1 - sa)) / oa);
    px[i + 1] = Math.round((g * sa + px[i + 1] * da * (1 - sa)) / oa);
    px[i + 2] = Math.round((b * sa + px[i + 2] * da * (1 - sa)) / oa);
    px[i + 3] = Math.round(oa * 255);
  };

  // coverage of a rounded rect, supersampled 3x3 for smooth edges
  const cover = (x, y) => {
    let hits = 0;
    for (let sy = 0; sy < 3; sy++)
      for (let sx = 0; sx < 3; sx++) {
        const fx = x + (sx + 0.5) / 3;
        const fy = y + (sy + 0.5) / 3;
        const dx = Math.max(radius - fx, fx - (size - radius), 0);
        const dy = Math.max(radius - fy, fy - (size - radius), 0);
        if (dx * dx + dy * dy <= radius * radius) hits++;
      }
    return hits / 9;
  };

  const ellipseCover = (x, y, cx, cy, rx, ry) => {
    let hits = 0;
    for (let sy = 0; sy < 3; sy++)
      for (let sx = 0; sx < 3; sx++) {
        const fx = x + (sx + 0.5) / 3 - cx;
        const fy = y + (sy + 0.5) / 3 - cy;
        if ((fx * fx) / (rx * rx) + (fy * fy) / (ry * ry) <= 1) hits++;
      }
    return hits / 9;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = cover(x, y);
      if (c <= 0) continue;
      // diagonal gradient: accent blue -> violet
      const t = (x / size) * 0.5 + (y / size) * 0.5;
      const r = Math.round(91 + (139 - 91) * t);
      const g = Math.round(124 + (108 - 124) * t);
      const b = Math.round(250 + (245 - 250) * t);
      set(x, y, r, g, b, Math.round(255 * c));
    }
  }

  // two eyes with pupils and glints.
  // rx must stay under half the centre gap (174-82)/2 = 46, or the eyes touch.
  const eyeRy = 60 * s;
  const eyeRx = 37 * s;
  const cy = 128 * s;
  for (const cx of [82 * s, 174 * s]) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const e = ellipseCover(x, y, cx, cy, eyeRx, eyeRy);
        if (e > 0) set(x, y, 255, 255, 255, Math.round(255 * e));
      }
    }
  }
  for (const cx of [82 * s, 174 * s]) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p = ellipseCover(x, y, cx, cy + 8 * s, 20 * s, 22 * s);
        if (p > 0) set(x, y, 22, 24, 30, Math.round(255 * p));
      }
    }
  }
  for (const cx of [82 * s, 174 * s]) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const gl = ellipseCover(x, y, cx + 9 * s, cy - 4 * s, 7 * s, 7 * s);
        if (gl > 0) set(x, y, 255, 255, 255, Math.round(255 * gl));
      }
    }
  }
  return px;
}

const pngs = SIZES.map((size) => ({ size, data: encodePng(size, draw(size)) }));

// ICONDIR + one ICONDIRENTRY per image, then the PNG payloads
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2); // type 1 = icon
header.writeUInt16LE(pngs.length, 4);

let offset = 6 + pngs.length * 16;
const entries = [];
for (const { size, data } of pngs) {
  const e = Buffer.alloc(16);
  e[0] = size >= 256 ? 0 : size; // 0 means 256
  e[1] = size >= 256 ? 0 : size;
  e[2] = 0; // palette
  e[3] = 0;
  e.writeUInt16LE(1, 4); // colour planes
  e.writeUInt16LE(32, 6); // bits per pixel
  e.writeUInt32LE(data.length, 8);
  e.writeUInt32LE(offset, 12);
  entries.push(e);
  offset += data.length;
}

const out = Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'build');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'icon.ico'), out);
console.log(`build/icon.ico written: ${out.length} bytes, sizes ${SIZES.join('/')}`);
