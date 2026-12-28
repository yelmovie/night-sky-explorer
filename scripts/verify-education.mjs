// Regression for standards, visible guidance, deliberate capture and optional extension.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { completedState } from './shot-fixture.mjs';
import { freshState, SAVE_KEY } from '../src/state.js';
import { pageConcepts } from '../src/curriculum.js';
import { solarOrder } from '../src/data.js';

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, headless: true, args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 768, height: 1024 }, hasTouch: true });
page.setDefaultNavigationTimeout(60000);
const errors = [], checks = [];
page.on('pageerror', error => errors.push(error.message));
const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
const learn = action => page.locator(`[data-learning="${action}"]`).click();
async function seed(scene, prepare = () => {}) {
  const state = completedState(Number(scene[1]) - 1);
  Object.assign(state, { scene, resume: scene, started: true, intro: true });
  Object.assign(state.settings, { muted: true, bgm: false, reducedMotion: true, adminUnlock: false });
  prepare(state);
  await page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [SAVE_KEY, state]);
  await page.reload();
  await page.locator(`[data-scene="${scene}"]`).waitFor();
}
try {
  await page.goto(process.env.TEST_URL);
  for (const [scene, lesson] of Object.entries(pageConcepts)) {
    await seed(scene);
    assert.equal(await page.locator('.learning-v2').getAttribute('data-standard'), lesson.standard);
    await page.locator('.lesson-concept').waitFor({ state: 'visible' });
    assert.equal((await page.locator('.learning-v2').innerText()).includes(lesson.concept), false);
    assert.equal(await page.locator('.is-next').count(), 1);
  }
  checks.push('10 pages retain their standard, show one current target, and avoid showing the concept as the answer');
  await seed('s2a', state => { state.drafts.phases = freshState().drafts.phases; });
  // One tap on a date observes and records that day's Moon.
  await learn('seek-day-3');
  assert.deepEqual((await stored()).drafts.phases.captures, [3]);
  assert.equal(await page.locator('[data-learning="seek-day-7"].is-next').count(), 1);
  assert.match(await page.locator('#screen-title').textContent(), /7일째/);
  assert.equal(await page.locator('#phase-moon image').getAttribute('href'), '/assets/generated/lunar-observation/near-side.webp');
  assert.match(await page.locator('.moon-caption').innerText(), /한반도.*서쪽/s);
  checks.push('Tapping a date records it, then next-date guidance and the Moon art agree');
  const firstRecord = (await stored()).drafts.phases;
  await learn('lab-mode-night');
  const sky = [];
  for (const [step, direction] of ['동쪽', '남쪽', '서쪽'].entries()) {
    await learn('lab-step-' + step);
    assert.equal(await page.locator('.moon-lab-here').innerText(), direction);
    const moon = page.locator('.moon-lab-full');
    const place = await moon.boundingBox();
    sky.push({ x: place.x + place.width / 2, y: place.y + place.height / 2, shape: await moon.locator('.moon-art').getAttribute('aria-label') });
  }
  assert.ok(sky[0].x < sky[1].x && sky[1].x < sky[2].x && sky[1].y < Math.min(sky[0].y, sky[2].y));
  assert.ok(sky[0].shape && sky.every(m => m.shape === sky[0].shape), 'same full moon across the night');
  await learn('lab-mode-light');
  for (const [step, [seen, cause]] of [[/상현달.*오른쪽/, /반사/], [/보름달.*둥글/, /월식/], [/하현달.*왼쪽/, /달의 밤/]].entries()) {
    await learn('lab-step-' + step);
    assert.match(await page.locator('.moon-lab-seen').getAttribute('aria-label'), seen);
    assert.match(await page.locator('.moon-lab-note').innerText(), cause);
  }
  await page.locator('#moon-return').click();
  assert.deepEqual((await stored()).drafts.phases, firstRecord, 'exploring time and sunlight never fills in a record');
  assert.equal(await page.locator('[data-learning="seek-day-3"].discovered').count(), 1);
  checks.push('The same full moon crosses the Korean sky, the lit side depends on orbital position, and records stay intact');
  await seed('s4a', state => { state.drafts.classification.viewed = []; });
  // 2026-12-01: 4a는 카드 읽기 대신 가림판 예상 → 실험으로 시작한다. 지금 할 곳 하나만 빛난다.
  assert.equal(await page.locator('.is-next').count(), 1);
  checks.push('4a starts from the shield experiment with one highlighted target');
  await seed('s3b', state => { state.drafts.planets.order = Array(9).fill(null); state.drafts.planets.groups = {}; });
  await learn('solar-note');
  const distanceRows = page.locator('.distance-row');
  assert.equal(await distanceRows.count(), 8);
  const distances = (await distanceRows.locator('b').allTextContents()).map(text => Number(text.replaceAll(',', '')));
  assert.notDeepEqual(distances, [...distances].sort((a, b) => a - b));
  await page.keyboard.press('Escape');
  for (const [index, id] of solarOrder.entries()) {
    if (!index) continue; // the Sun is fixed in the middle
    await page.locator(`[data-piece="${id}"]`).click();
    await page.locator(`[data-slot="${index}"]`).click();
  }
  assert.equal(await page.locator('#stage-next').isEnabled(), true);
  assert.deepEqual((await stored()).drafts.planets.groups, {});
  await page.locator('#stage-next').click();
  assert.deepEqual((await stored()).evidence[3].data.groups, {});
  await page.reload();
  assert.ok((await stored()).evidence[3]);
  checks.push('Planet placement has unsorted distance evidence, completes without optional sorting, and survives reload');
  await seed('s4b', state => { state.drafts.classification.answers = {}; });
  // 분류판: 처음엔 나눌 천체 줄이 다음 할 일이고, 까닭은 따로 묻지 않는다(12-25).
  assert.equal(await page.locator('.sort-tray.is-next').count(), 1);
  assert.equal(await page.locator('.shield-spot').count(), 1);
  await learn('sortpick-venus');
  assert.equal(await page.locator('.sort-bins.is-next').count(), 1);
  await learn('sortbin-star');
  assert.equal((await stored()).drafts.classification.answers.venus?.kind || '', '');
  await learn('body-note');
  assert.doesNotMatch(await page.locator('dialog .dialog-body').innerText(), /스스로 빛을 내는|태양빛을 반사/);
  await page.keyboard.press('Escape');
  checks.push('Sorting board guides tray then bins, a wrong bin keeps nothing, and the observation record does not name the answer');
  assert.deepEqual(errors, []);
  const output = process.env.QA_OUTPUT;
  if (!output) throw Error('QA_OUTPUT must point to the verified external SSD');
  await fs.mkdir(output, { recursive: true });
  await fs.writeFile(`${output}/report.json`, JSON.stringify({ checks, errors }, null, 2));
  console.log(JSON.stringify({ checks, errors }));
} finally { await browser.close(); }
