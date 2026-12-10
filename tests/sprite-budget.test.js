import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
test('home fox is a lightweight crop with unchanged visible pixels and alpha', async () => {
  const source = await readFile(new URL('../public/assets/fox.webp', import.meta.url));
  const output = await readFile(new URL('../public/assets/home-fox.webp', import.meta.url));
  const metadata = await sharp(output).metadata();
  assert.equal(metadata.width, 334);
  assert.equal(metadata.height, 470);
  assert.ok(output.length < source.length / 2);
  const frame = await sharp(source).extract({ left: 0, top: 0, width: 334, height: 470 }).ensureAlpha().raw().toBuffer();
  const pixels = await sharp(output).ensureAlpha().raw().toBuffer();
  assert.equal(pixels.length, frame.length);
  for (let offset = 0; offset < frame.length; offset += 4) {
    assert.equal(pixels[offset + 3], frame[offset + 3]);
    if (frame[offset + 3] > 0) assert.deepEqual(pixels.subarray(offset, offset + 3), frame.subarray(offset, offset + 3));
  }
});

// 2026-12-10: both map walkers got real walk cycles (scripts/pack-walk-sheet.mjs). The 11-10 re-encode report no longer describes these files.
for(const id of ['student','rabbit-walk'])test(`${id} walk atlas keeps sixteen safe frames whose legs really move`,async()=>{
  const image=await readFile(new URL(`../public/assets/generated/${id}.webp`,import.meta.url));
  const meta=await sharp(image).metadata();
  const atlas=JSON.parse(await readFile(new URL('../public/assets/generated/sprites.json',import.meta.url),'utf8'))[id];
  assert.equal(meta.width,1254);assert.equal(meta.height,1254);assert.equal(meta.hasAlpha,true);
  assert.equal(atlas.frames.length,16);assert.equal(atlas.unsafeCells,0);assert.ok(image.length<500000);
  const pixels=await sharp(image).ensureAlpha().raw().toBuffer();
  // Leg area of a frame: the bottom sixth of the body (the old sheets overlapped 0.8-0.98 here, the walk cycles at most 0.74), as a mask relative to the pivot.
  const legs=f=>{const [,top,,bottom]=f.alphaBounds,from=Math.round(bottom-(bottom-top)/6),mask=new Set();for(let y=from;y<=bottom;y++)for(let x=0;x<f.width;x++)if(pixels[((f.y+y)*meta.width+f.x+x)*4+3]>=128)mask.add((x-Math.round(f.pivot[0]))+':'+(y-f.pivot[1]));return mask;};
  for(const [n,f] of atlas.frames.entries()){
    assert.ok(f.x>=0&&f.y>=0&&f.x+f.width<=meta.width&&f.y+f.height<=meta.height);assert.equal(f.pivot.length,2);
    if(n%4===3)continue;
    const a=legs(f),b=legs(atlas.frames[n+1]);let same=0;for(const key of a)if(b.has(key))same++;
    assert.ok(same/Math.max(a.size,b.size)<.8,`frame ${n} and ${n+1} have the same legs`);
  }
});
