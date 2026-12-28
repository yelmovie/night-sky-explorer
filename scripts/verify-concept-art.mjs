import { pathToFileURL, fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { SAVE_KEY } from '../src/state.js';
import { conceptArt } from '../src/concept-assets.js';
import { completedState } from './shot-fixture.mjs';

// These fixtures inspect art and controls. They are not evidence of a real playthrough.
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = process.env.TEST_URL || 'http://127.0.0.1:5183';
const output = new URL('../.cache/concept-art-qa/', import.meta.url);
const sizes = process.env.TEST_SIZES
  ? process.env.TEST_SIZES.split(',').map(value => value.split('x').map(Number))
  : [[1280, 800], [1024, 600], [375, 812]];
const scenes = process.env.TEST_FOCUS ? process.env.TEST_FOCUS.split(',')
  : [...[1, 2, 3, 4, 5].flatMap(number => [`s${number}a`, `s${number}b`]), 'core', 'results'];
const generatedPaths = Object.values(conceptArt).map(asset => asset.src);
const errors = [], layouts = [], phases = [], lights = [], screenshots = [], decoded = new Set(), responses = new Set();
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
const page = await context.newPage();
page.setDefaultTimeout(12000);
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => {
  if (response.status() >= 400) errors.push(`${response.status()}: ${response.url()}`);
  if (response.ok()) responses.add(new URL(response.url()).pathname);
});
page.on('requestfailed', request => {
  // Scene changes may cancel an old document; failed art requests must still be reported.
  if (request.resourceType() === 'image') errors.push(`${request.failure()?.errorText}: ${request.url()}`);
});

function fixture(scene) {
  const state = completedState(5);
  Object.assign(state, { scene, resume: scene });
  Object.assign(state.settings, { adminUnlock: true, muted: true, reducedMotion: true });
  state.core = { connections: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 }, angle: 180, restored: scene === 'results' };
  return state;
}

async function openScene(scene, state = fixture(scene)) {
  await page.evaluate(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key: SAVE_KEY, state });
  await page.reload();
  await page.locator('main').waitFor();
  // Completing all fixture records opens the final-report dialog. Close it before auditing the underlying scene.
  const close = page.locator('dialog[open] [data-action="close-modal"]');
  if (await close.count()) await close.first().click();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function verifyImages(label) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(image => image.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const urls = await page.evaluate(() => [...new Set([
    ...[...document.querySelectorAll('img')].map(image => image.currentSrc || image.src),
    ...[...document.querySelectorAll('svg image')].map(image => image.href?.baseVal || image.getAttribute('href')),
  ].filter(Boolean))].map(value => new URL(value, document.baseURI).href));
  for (const url of urls.filter(url => !decoded.has(url))) {
    const result = await page.evaluate(src => new Promise(resolve => {
      const image = new Image();
      const timer = setTimeout(() => resolve({ ok: false, error: 'decode timeout' }), 10000);
      image.onload = () => { clearTimeout(timer); resolve({ ok: image.naturalWidth > 0, width: image.naturalWidth, height: image.naturalHeight }); };
      image.onerror = () => { clearTimeout(timer); resolve({ ok: false, error: 'image load failed' }); };
      image.src = src;
    }), url);
    assert.ok(result.ok, `${label}: ${url} (${result.error || 'invalid dimensions'})`);
    decoded.add(url);
  }
}

async function layout(label) {
  const result = await page.evaluate(label => {
    const clipped = (element, x, y) => {
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent), box = parent.getBoundingClientRect();
        if (/(auto|scroll|hidden|clip)/.test(style.overflowX) && (x < box.left || x > box.right)) return true;
        if (/(auto|scroll|hidden|clip)/.test(style.overflowY) && (y < box.top || y > box.bottom)) return true;
      }
      return false;
    };
    const controls = [...document.querySelectorAll('main button, main input, main select, main textarea, main [data-star]')]
      .filter(element => element.checkVisibility() && !element.closest('details:not([open])'));
    const outside = [], blocked = [];
    for (const element of controls) {
      // SVG group bounds include decorative star images and labels; the hit circle defines its pointer target.
      const target = element.matches('[data-star]') ? element.querySelector('circle') : element;
      const box = target.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
      const name = element.getAttribute('aria-label') || element.textContent.trim().slice(0, 55) || element.id;
      if (box.left < -1 || box.right > innerWidth + 1) outside.push(name);
      if (element.disabled || !box.width || !box.height || x < 0 || x >= innerWidth || y < 0 || y >= innerHeight || clipped(element, x, y)) continue;
      const top = document.elementFromPoint(x, y);
      if (top && top !== element && !element.contains(top) && !(element.matches('[data-star]') && top.closest('[data-star]'))) blocked.push({ control: name, by: top.className?.baseVal || top.className || top.tagName });
    }
    return { label, width: innerWidth, height: innerHeight, horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1, outside, blocked };
  }, label);
  layouts.push(result);
  assert.equal(result.horizontalOverflow, false, label + ': horizontal overflow');
  assert.deepEqual(result.outside, [], label + ': offscreen controls');
  assert.deepEqual(result.blocked, [], label + ': pointer targets covered');
}

async function shot(label, locator = page) {
  const filename = `${page.viewportSize().width}-${label}.png`;
  await locator.screenshot({ path: fileURLToPath(new URL(filename, output)), animations: 'disabled', timeout: 30000, ...(locator === page ? { fullPage: page.viewportSize().width < 700 } : {}) });
  screenshots.push(filename);
}

async function lightState(label) {
  const value = await page.locator('.light-lab-art').evaluate(svg => {
    const shown = element => element && !element.closest('[hidden]') && getComputedStyle(element).display !== 'none' && Number(getComputedStyle(element).opacity) !== 0;
    return { label: svg.getAttribute('aria-label'), incoming: shown(svg.querySelector('[data-light-ray="incoming"]')), reflected: shown(svg.querySelector('[data-light-ray="reflected"]')) };
  });
  assert.ok(value.label, 'light experiment needs an accessible explanation');
  lights.push({ state: label, ...value });
  assert.equal(value.incoming, true, 'sunlight still reaches the blocker');
  assert.equal(value.reflected, label === 'open', 'blocking sunlight removes the reflected ray');
}

try {
  await page.goto(base);
  await page.locator('.home-v2').waitFor();
  await page.waitForLoadState('networkidle');
  const homeNewImages = generatedPaths.filter(path => responses.has(path));
  assert.deepEqual(homeNewImages, [], 'new stage illustrations should not preload on home');
  console.log('PASS: new concept art is not requested on home');

  for (const [width, height] of sizes) {
    console.log(`Concept art screens ${width}×${height}`);
    await page.setViewportSize({ width, height });
    for (const scene of scenes) {
      await openScene(scene);
      if (scene === 's4a') await page.locator('[data-learning="body-sun"]').click();
      if (scene === 's5a') assert.match(await page.locator('.chart-legend').textContent(), /살펴본 별 12개/);
      await verifyImages(scene); await layout(scene); await shot(scene);
      if (scene === 's4a') {
        await lightState('open');
        await page.locator('[data-shield]').click();
        await verifyImages('light-blocked'); await lightState('blocked'); await layout('light-blocked'); await shot('light-blocked');
      }
      if (scene === 's5a' || scene === 's5b') {
        const nodes = await page.locator('[data-star]').evaluateAll(elements => elements.map(element => {
          const hit = element.querySelector('circle'), image = element.querySelector('use, image');
          return { id: element.dataset.star, x: +hit?.getAttribute('cx'), y: +hit?.getAttribute('cy'), hitRadius: +hit?.getAttribute('r'), dx: image ? +image.getAttribute('x') + +image.getAttribute('width') / 2 - +hit.getAttribute('cx') : null, dy: image ? +image.getAttribute('y') + +image.getAttribute('height') / 2 - +hit.getAttribute('cy') : null };
        }));
        assert.ok(nodes.length > 0);
        // 누르는 원은 이웃 별의 원과 겹치지 않는 만큼만 크다(2026-12-22, src/learning.js starResize).
        for (const [index, node] of nodes.entries()) for (const other of nodes.slice(index + 1)) assert.ok(Math.hypot(other.x - node.x, other.y - node.y) >= node.hitRadius + other.hitRadius - .01, `${node.id}·${other.id} hit areas overlap`);
        for (const node of nodes) { assert.ok(node.hitRadius > 0, node.id + ' hit area'); assert.ok(node.dx !== null && Math.abs(node.dx) < .01 && Math.abs(node.dy) < .01, node.id + ' art center matches catalog center'); }
      }
      if (scene === 's5a') {
        // Overlapping enlarged targets must still select the intended star by pointer position.
        for (const id of await page.locator('[data-star]').evaluateAll(nodes=>nodes.map(n=>n.dataset.star))) {
          const r=await page.locator(`[data-star="${id}"] circle`).first().boundingBox();
          await page.mouse.click(r.x+r.width/2,r.y+r.height/2);
          assert.equal(await page.locator('[data-star].selected').getAttribute('data-star'),id,`${width}: center click selects ${id}`);
        }
      }
      if (scene === 'core') assert.equal(await page.locator('.calibration-art').getAttribute('src'), conceptArt.coreDial.src);
    }
  }

  // 이전 버전의 임의 밝기로 저장된 예상을 복원한다. 달 표면은 그대로 두고 밝은 부분만 바뀌어야 한다.
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const side of ['right', 'left']) {
    for (const amount of [0, 25, 50, 75, 100]) {
      const state = fixture('s2b');
      // 옛 조절 막대의 마지막 값이 최초 예상과 달라도, 비교 그림에는 처음 고른 모습을 그린다.
      Object.assign(state.drafts.phases.predictions[14], {
        original: { amount, side }, amount: 60, side: side === 'right' ? 'left' : 'right',
      });
      await openScene('s2b', state);
      await verifyImages(`moon-${side}-${amount}`);
      const texture = await page.locator('#prediction-moon svg image, .prediction-evidence svg image').evaluateAll(images => images.map(image => {
        const transforms = [];
        for (let node = image; node && node.tagName.toLowerCase() !== 'figure'; node = node.parentElement) transforms.push(node.getAttribute('transform') || '');
        return { href: image.href.baseVal, transforms, predicted: !!image.closest('#prediction-moon') };
      }));
      assert.ok(texture.some(image => image.predicted) && texture.some(image => !image.predicted), 'both moon textures are present');
      for (const image of texture) {
        assert.ok(image.href.endsWith('/lunar-observation/near-side.webp'), image.href);
        assert.ok(image.transforms.every(value => !/scale\(\s*-/.test(value)), 'phase switch must not mirror lunar markings');
      }
      const mask = page.locator('#prediction-moon .moon-art clipPath path');
      assert.equal((await mask.getAttribute('transform') || '').includes('scale(-1'), side === 'left', 'only the mask is mirrored');
      const points = (await mask.getAttribute('d')).match(/-?\d+(?:\.\d+)?/g).map(Number);
      const edges = [];
      for (let i = 0; i < points.length; i += 2) if (points[i + 1] === 50) edges.push(points[i]);
      assert.equal(edges.length, 2);
      assert.ok(Math.abs((edges[0] - edges[1]) / 96 * 100 - amount) < .01, 'the saved prediction sets the lit width');
      phases.push({ side, amount, textureCount: texture.length });
      await shot(`moon-${side}-${amount}`, page.locator('#prediction-moon'));
    }
  }
  for (const path of generatedPaths) assert.ok([...decoded].some(url => new URL(url).pathname === path), path + ' was displayed and decoded');
  assert.deepEqual(errors, []);
  await writeFile(new URL('report.json', output), JSON.stringify({ kind: 'fixture-based art and layout inspection, not real completion', homePreload: false, layouts, phases, lights, decoded: [...decoded], screenshots, errors }, null, 2));
  console.log(JSON.stringify({ layoutChecks: layouts.length, phaseChecks: phases.length, decodedImages: decoded.size, screenshots: screenshots.length, errors }, null, 2));
} catch (error) {
  await writeFile(new URL('failure.json', output), JSON.stringify({ error: String(error), layouts, phases, lights, errors }, null, 2));
  await page.screenshot({ path: fileURLToPath(new URL('failure.png', output)), timeout: 10000 }).catch(() => {});
  throw error;
}
// 크롬이 닫히기를 기다리지 않는다. 크롬이 켜고 20초쯤 뒤에 띄우는 업데이트 프로그램이 출력 통로를 쥐고 있으면 browser.close()가 몇 분씩 안 끝난다(2026-12-24). 크롬은 나갈 때 Playwright가 끈다.
process.exit();
