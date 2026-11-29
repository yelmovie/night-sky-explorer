// GPT가 만든 투명 PNG 시트를 덩어리별로 잘라 public/assets/map-sky/*.webp로 만든다(2026-11-30 지도 고도화).
// usage: node scripts/slice-map-art.mjs <sheet.png> <size|WxH> <name1,name2,...>   (이름 순서: 위→아래, 왼쪽→오른쪽. '-'는 건너뜀)
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const [sheet, sizeArg, names] = process.argv.slice(2), out = 'public/assets/map-sky';
const [tw, th = tw] = sizeArg.split('x').map(Number);
await mkdir(out, { recursive: true });
const image = sharp(sheet).ensureAlpha(), { width, height } = await image.metadata();
const alpha = await image.clone().extractChannel('alpha').raw().toBuffer();
// 4픽셀 격자로 줄여 덩어리를 찾는다. 틈이 4픽셀보다 좁으면 한 덩어리로 본다.
const S = 4, gw = Math.ceil(width / S), gh = Math.ceil(height / S), grid = new Uint8Array(gw * gh), label = new Int32Array(gw * gh);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (alpha[y * width + x] > 48) grid[(y / S | 0) * gw + (x / S | 0)] = 1;
const blobs = [];
for (let i = 0; i < grid.length; i++) {
  if (!grid[i] || label[i]) continue;
  const blob = { x0: gw, y0: gh, x1: 0, y1: 0, area: 0 }, stack = [i]; label[i] = blobs.length + 1;
  while (stack.length) {
    const j = stack.pop(), x = j % gw, y = j / gw | 0;
    blob.area++; blob.x0 = Math.min(blob.x0, x); blob.x1 = Math.max(blob.x1, x); blob.y0 = Math.min(blob.y0, y); blob.y1 = Math.max(blob.y1, y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const nx = x + dx, ny = y + dy, k = ny * gw + nx;
      if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && grid[k] && !label[k]) { label[k] = label[j]; stack.push(k); }
    }
  }
  blobs.push(blob);
}
const biggest = Math.max(...blobs.map(b => b.area)), kept = blobs.filter(b => b.area >= biggest * .03);
// 줄 단위로 묶은 뒤 왼쪽부터.
kept.sort((a, b) => a.y0 - b.y0);
const rows = [];
for (const b of kept) { const row = rows.find(r => b.y0 < r.y1); if (row) { row.items.push(b); row.y1 = Math.max(row.y1, b.y1); } else rows.push({ y1: b.y1, items: [b] }); }
const ordered = rows.flatMap(r => r.items.sort((a, b) => a.x0 - b.x0)), list = names.split(',');
if (ordered.length !== list.length) console.log(`WARN ${ordered.length} blobs for ${list.length} names`);
for (const [i, name] of list.entries()) {
  const b = ordered[i]; if (!b || name === '-') continue;
  const left = Math.max(0, b.x0 * S - 2), top = Math.max(0, b.y0 * S - 2), w = Math.min(width - left, (b.x1 - b.x0 + 1) * S + 4), h = Math.min(height - top, (b.y1 - b.y0 + 1) * S + 4);
  const info = await image.clone().extract({ left, top, width: w, height: h }).resize(tw, th, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${out}/${name}.webp`);
  console.log(`${name}.webp ${w}x${h} -> ${info.width}x${info.height} ${info.size}B`);
}
