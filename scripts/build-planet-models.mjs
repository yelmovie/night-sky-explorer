// NASA 행성 GLB의 내장 PNG를 웹용 JPEG로 줄여 다시 묶는다. 출처는 public/assets/CREDITS.md.
// node scripts/build-planet-models.mjs <NASA 원본 폴더> <출력 폴더>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const [, , src, out] = process.argv;
// mesh: 형태를 가져올 GLB, swap: 0번 그림을 바꿀 정거원통도법 지도(금성 GLB의 구가 같은 도법이다), width: 그림 너비
const jobs = {
  mercury: { mesh: 'Mercury_1_4878.glb', width: 2048 },
  venus: { mesh: 'Venus_1_12103.glb', width: 1440 },
  earth: { mesh: 'Venus_1_12103.glb', swap: 'Earth_clouds.jpg', width: 2048 },
  mars: { mesh: 'Venus_1_12103.glb', swap: 'Mars.jpg', width: 1440 },
  jupiter: { mesh: 'Jupiter_1_142984.glb', width: 2048 },
  saturn: { mesh: 'Saturn_1_120536.glb', width: 2048 },
  uranus: { mesh: 'Uranus_1_51118.glb', width: 1024 },
  neptune: { mesh: 'Neptune_1_49528.glb', width: 1024 },
};
mkdirSync(out, { recursive: true });
for (const [id, job] of Object.entries(jobs)) {
  const glb = readFileSync(join(src, job.mesh));
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8'));
  const bin = glb.subarray(20 + jsonLength + 8);
  const used = new Set(json.materials.map(m => json.textures[m.pbrMetallicRoughness.baseColorTexture.index].source));
  for (const material of json.materials) { delete material.normalTexture; material.pbrMetallicRoughness.metallicFactor = 0; material.pbrMetallicRoughness.roughnessFactor = 1; }
  const replaced = new Map();
  for (const [index, image] of json.images.entries()) {
    const view = json.bufferViews[image.bufferView];
    const original = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    const meta = await sharp(original).metadata();
    if (!used.has(index)) replaced.set(image.bufferView, await sharp({ create: { width: 1, height: 1, channels: 3, background: '#808080' } }).jpeg().toBuffer());
    else if (meta.height <= 16) { replaced.set(image.bufferView, original); continue; } // 토성 고리 띠: 투명도가 필요해 PNG 그대로
    else replaced.set(image.bufferView, await sharp(index === 0 && job.swap ? readFileSync(join(src, job.swap)) : original).removeAlpha().resize({ width: job.width }).jpeg({ quality: 84, mozjpeg: true }).toBuffer());
    image.mimeType = 'image/jpeg';
  }
  const parts = [];
  let offset = 0;
  for (const [index, view] of json.bufferViews.entries()) {
    const data = replaced.get(index) ?? bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    view.byteOffset = offset; view.byteLength = data.length;
    const padded = Buffer.alloc(Math.ceil(data.length / 4) * 4); data.copy(padded);
    parts.push(padded); offset += padded.length;
  }
  json.buffers = [{ byteLength: offset }];
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 0x20)]);
  const head = Buffer.alloc(12), jsonHead = Buffer.alloc(8), binHead = Buffer.alloc(8);
  head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + offset, 8);
  jsonHead.writeUInt32LE(text.length, 0); jsonHead.write('JSON', 4);
  binHead.writeUInt32LE(offset, 0); binHead.write('BIN\0', 4);
  writeFileSync(join(out, `${id}.glb`), Buffer.concat([head, jsonHead, text, binHead, ...parts]));
  console.log(id, 28 + text.length + offset);
}
