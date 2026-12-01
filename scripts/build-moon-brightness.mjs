// 달 표면 그림(moon-surface-v4.webp)의 밝기를 25×25칸으로 재어 src/moon-brightness.js를 만든다.
// 1b 「달 표면 비교」가 학생이 고른 두 곳의 실제 밝기로 문장을 판정하는 데 쓴다. 실행: node scripts/build-moon-brightness.mjs
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { conceptArt } from '../src/concept-assets.js';
const N = 25, [vx, vy, vw, vh] = conceptArt.moon.viewBox.split(' ').map(Number);
const { data, info } = await sharp('public' + conceptArt.moon.src).greyscale().raw().toBuffer({ resolveWithObject: true });
const cells = [];
for (let row = 0; row < N; row++) for (let col = 0; col < N; col++) {
  // 화면 좌표(0~100)의 칸 → moonSVG가 그림을 놓는 자리(2~98) → 그림 픽셀
  const px = u => Math.round(vx + (u - 2) / 96 * vw), py = v => Math.round(vy + (v - 2) / 96 * vh);
  let sum = 0, count = 0;
  for (let y = py(row * 4); y < py(row * 4 + 4); y += 2) for (let x = px(col * 4); x < px(col * 4 + 4); x += 2) {
    if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
    sum += data[y * info.width + x]; count++;
  }
  cells.push(count ? Math.round(sum / count / 255 * 99) : 0);
}
await writeFile('src/moon-brightness.js', `// scripts/build-moon-brightness.mjs가 만든 파일. 달 표면 그림의 밝기(0 어두움 ~ 99 밝음), 25×25칸(한 칸 = 화면 좌표 4).\nexport const moonBrightness = '${cells.map(v => String(v).padStart(2, '0')).join('')}';\n// 확대 그림에 보이는 범위(반지름 15)의 평균 밝기. 달 원반 밖은 뺀다.\nexport function surfaceBrightness({ x, y }) {\n  let sum = 0, count = 0;\n  for (let row = 0; row < 25; row++) for (let col = 0; col < 25; col++) {\n    const cx = col * 4 + 2, cy = row * 4 + 2;\n    if (Math.hypot(cx - x, cy - y) > 15 || Math.hypot(cx - 50, cy - 50) > 46) continue;\n    sum += +moonBrightness.slice((row * 25 + col) * 2, (row * 25 + col) * 2 + 2); count++;\n  }\n  return count ? sum / count : 0;\n}\n`);
console.log('ok');
