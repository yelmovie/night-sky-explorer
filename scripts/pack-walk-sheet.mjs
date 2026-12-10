// Repack a generated 4x4 walk sheet onto the game's fixed 1254px grid:
//   node scripts/pack-walk-sheet.mjs <student|rabbit-walk> <raw.png>
// The generator never hits the cell borders exactly, so each of the 16 characters is cut out by
// its own pixels, scaled to the height the game already uses, and placed with the head on the cell's
// centre line and the standing feet on one ground line, so the body stays still and only the legs move.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const [id, rawPath] = process.argv.slice(2);
if (!['student', 'rabbit-walk'].includes(id) || !rawPath) throw new Error('usage: pack-walk-sheet.mjs <student|rabbit-walk> <raw.png>');
const root = path.resolve(import.meta.dirname, '..');
const SIZE = 1254, GRID = 4, MARGIN = 3;
const atlasPath = path.join(root, 'public/assets/generated/sprites.json');
const manifestPath = path.join(root, 'references/generated/manifest.json');
const atlas = JSON.parse(await readFile(atlasPath, 'utf8'));
const median = values => values.toSorted((a, b) => a - b)[values.length >> 1];
// Keep the size and ground line the map and the moon run were tuned for.
const targetHeight = median(atlas[id].frames.map(f => f.alphaBounds[3] - f.alphaBounds[1] + 1));

const { data, info } = await sharp(rawPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info, solid = i => data[i * 4 + 3] >= 128;
const label = new Int32Array(W * H).fill(-1), parts = [];
for (let start = 0; start < W * H; start++) {
  if (!solid(start) || label[start] >= 0) continue;
  const n = parts.length, part = { n, area: 0, minX: W, minY: H, maxX: 0, maxY: 0, sumX: 0, sumY: 0 }, stack = [start];
  label[start] = n;
  while (stack.length) {
    const i = stack.pop(), x = i % W, y = (i - x) / W;
    part.area++; part.sumX += x; part.sumY += y;
    part.minX = Math.min(part.minX, x); part.maxX = Math.max(part.maxX, x); part.minY = Math.min(part.minY, y); part.maxY = Math.max(part.maxY, y);
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && solid(j) && label[j] < 0) { label[j] = n; stack.push(j); }
  }
  parts.push(part);
}
const bodies = parts.toSorted((a, b) => b.area - a.area).slice(0, GRID * GRID);
if (bodies.length < GRID * GRID || bodies.at(-1).area < bodies[0].area / 4) throw new Error(`expected 16 characters, found ${bodies.filter(b => b.area >= bodies[0].area / 4).length}`);
// A detached bit (a strap end, a toe) belongs to the body whose box it sits in; loose specks are dropped.
const owner = new Map(bodies.map((b, i) => [b.n, i]));
for (const p of parts) {
  if (owner.has(p.n) || p.area < 12) continue;
  const i = bodies.findIndex(b => p.minX >= b.minX - 6 && p.maxX <= b.maxX + 6 && p.minY >= b.minY - 6 && p.maxY <= b.maxY + 6);
  if (i >= 0) owner.set(p.n, i);
}
const order = bodies.map((b, i) => ({ i, cx: b.sumX / b.area, cy: b.sumY / b.area })).sort((a, b) => a.cy - b.cy);
const cells = [];
for (let row = 0; row < GRID; row++) cells.push(...order.slice(row * GRID, row * GRID + GRID).sort((a, b) => a.cx - b.cx).map(o => o.i));

const cut = cells.map(body => {
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let i = 0; i < W * H; i++) if (owner.get(label[i]) === body) { const x = i % W, y = (i - x) / W; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const w = maxX - minX + 1, h = maxY - minY + 1, pixels = Buffer.alloc(w * h * 4);
  let headX = 0, headCount = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (minY + y) * W + minX + x;
    if (owner.get(label[i]) !== body) continue;
    data.copy(pixels, (y * w + x) * 4, i * 4, i * 4 + 4);
    if (y < h * .35) { headX += x; headCount++; }
  }
  return { w, h, pixels, headX: headX / headCount };
});
const cell = n => Math.floor(n * SIZE / GRID), cellSize = cell(1);
// The old sheets stood on the very last pixel row of a cell; stay a few pixels inside it.
const baseline = Math.min(median(atlas[id].frames.map(f => f.alphaBounds[3])), cellSize - 2 - MARGIN);
let scale = targetHeight / median(cut.map(c => c.h));
// Columns 2 and 4 stand with both feet level: their height sets the row's head line. A striding frame that is
// taller reaches below the ground line with its front boot; a shorter one keeps its feet down and dips its head.
for (let row = 0; row < GRID; row++) { const frames = cut.slice(row * GRID, row * GRID + GRID), standing = Math.max(frames[1].h, frames[3].h); for (const c of frames) { c.rise = Math.min(c.h, standing); c.dip = c.h - c.rise; } }
const dip = Math.max(...cut.map(c => c.dip));
for (const c of cut) scale = Math.min(scale, (baseline - MARGIN) / (c.rise + dip), (cellSize / 2 - MARGIN) / Math.max(c.headX, c.w - c.headX));
const ground = baseline - Math.ceil(dip * scale);
const layers = [], pivots = [];
for (const [n, c] of cut.entries()) {
  const w = Math.round(c.w * scale), h = Math.round(c.h * scale), col = n % GRID, row = (n - col) / GRID;
  const left = Math.round(cellSize / 2 - c.headX * scale), top = ground + 1 - Math.round(c.rise * scale);
  layers.push({ input: await sharp(c.pixels, { raw: { width: c.w, height: c.h, channels: 4 } }).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer(), left: cell(col) + left, top: cell(row) + top });
  pivots.push(left + c.headX * scale);
}
const sheet = await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers).png().toBuffer();
const packed = await sharp(sheet).raw().toBuffer();
const frames = [];
let unsafe = 0;
for (let n = 0; n < GRID * GRID; n++) {
  const col = n % GRID, row = (n - col) / GRID, x = cell(col), y = cell(row), width = cell(col + 1) - x, height = cell(row + 1) - y;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let py = 0; py < height; py++) for (let px = 0; px < width; px++) if (packed[((y + py) * SIZE + x + px) * 4 + 3] >= 128) { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); }
  if (minX === 0 || minY === 0 || maxX >= width - 1 || maxY >= height - 1) unsafe++;
  frames.push({ x, y, width, height, alphaBounds: [minX, minY, maxX, maxY], pivot: [Math.round(pivots[n] * 2) / 2, ground] });
}
if (unsafe) throw new Error(`${unsafe} frames touch their cell border`);
atlas[id] = { columns: GRID, rows: GRID, frames, unsafeCells: 0 };
const target = `public/assets/generated/${id}.webp`;
await writeFile(path.join(root, 'references/generated', id + '.png'), sheet);
await sharp(sheet).webp({ quality: 88, alphaQuality: 100, effort: 6 }).toFile(path.join(root, target));
await writeFile(atlasPath, JSON.stringify(atlas, null, 2));
const manifest = JSON.parse(await readFile(manifestPath, 'utf8')), entry = manifest.find(asset => asset.id === id);
Object.assign(entry, { source: path.relative(root, path.resolve(rawPath)), generatedAt: new Date().toISOString().slice(0, 10), width: SIZE, height: SIZE, hasAlpha: true, sha256: crypto.createHash('sha256').update(sheet).digest('hex'), bytes: (await readFile(path.join(root, target))).length });
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`${id}: scale ${scale.toFixed(3)}, height ${targetHeight}, ground ${ground}, ${Math.round(entry.bytes / 1024)} KiB`);
