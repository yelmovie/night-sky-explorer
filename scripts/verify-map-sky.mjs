// 2학기 지도 고도화(2026-11-30) 헤드리스 검증: 저장 3상태 × 화면 크기, 별자리 점 탭 이동·입장, 악당 3타(타이밍 원), 카드, 404·콘솔.
// PLAYWRIGHT_MODULE, BROWSER_EXECUTABLE, TEST_URL(기본 http://127.0.0.1:4183), OUT(스크린샷 폴더)
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { freshState, SAVE_KEY } from '../src/state.js';
import { completedState } from './shot-fixture.mjs';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = process.env.TEST_URL || 'http://127.0.0.1:4183', out = process.env.OUT || '.tmp/map-upgrade-20261130';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, headless: true, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ready = s => Object.assign(s, { started: true, intro: true, introFilm: true, scene: 'map', resume: 'map' });
const saves = {
  fresh: () => ready(freshState()),
  mid: () => ready(completedState(2)),
  foes: () => { const s = ready(completedState(5)); s.core.reportSeen = true; return s; },
  done: () => { const s = ready(completedState(5)); s.core = { connections: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 }, angle: 180, restored: true, reportSeen: true }; s.mapHits = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }; s.mapRepairs = [0, 1, 2, 3, 4]; return s; },
};
const problems = [], audio = new Set(), log = m => console.log('PASS: ' + m);
async function open(name, { width = 1280, height = 800, reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage(), tag = `${name}@${width}x${height}${reduced ? '-rm' : ''}`;
  page.on('pageerror', e => problems.push(`${tag} pageerror ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') problems.push(`${tag} console ${m.text()}`); });
  page.on('response', r => { if (r.status() >= 400) problems.push(`${tag} ${r.status()} ${r.url()}`); if (/\.(mp3|m4a|ogg)$/.test(r.url())) audio.add(r.url().replace(base, '')); });
  const state = saves[name](); state.settings.muted = false;
  await page.addInitScript(([key, value]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, value); sessionStorage.setItem('seeded', '1'); } }, [SAVE_KEY, JSON.stringify(state)]);
  await page.goto(base + '/');
  await page.locator('#world').waitFor();
  await page.waitForFunction(() => !document.querySelector('#world-loading'), null, { timeout: 20000 });
  await page.waitForTimeout(700);
  return { page, context, tag };
}
const shot = (page, file) => page.screenshot({ path: `${out}/${file}.png` });
// 겹침·잘림: 점·버튼이 화면 안에 있고 가장 위에 보이는지(덮인 이름표 가드와, 악당·말풍선이 지나는 동안 잠깐 비켜 흐려진 표시는 제외).
const covered = page => page.evaluate(() => [...document.querySelectorAll('#world .world-pin, .floating-controls button, #next-destination, .sky-band')].filter(el => {
  const r = el.getBoundingClientRect(); if (!r.width || el.matches('[data-map-label-covered], [data-sky-yield]') || getComputedStyle(el).opacity === '0') return false;
  if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return false;
  // 지도가 밀려 가운데가 화면 밖에 있는 건물 표시는 재지 않는다. 표시가 흔들려서 끝점은 순간마다 다르게 나온다.
  if (el.matches('.world-pin') && (r.left + r.width / 2 < 0 || r.top + r.height / 2 < 0 || r.left + r.width / 2 > innerWidth || r.top + r.height / 2 > innerHeight)) return false;
  const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)), top = document.elementFromPoint(x, y);
  return el.matches('.sky-band') ? false : !(top && (el === top || el.contains(top)));
}).map(el => el.getAttribute('aria-label') || el.className));

// 12-3 겹침 검사: 말풍선·공격 칸·메달·별·대화 아이콘·HUD의 사각형이 서로 겹치면 안 된다(비킨 요소는 제외).
const overlaps = page => page.evaluate(() => {
  const away = ':not([data-sky-yield]):not([data-map-label-covered])';
  const groups = {
    speech: '.map-encounter-say, .map-encounter-clear', meter: '.map-encounter-meter',
    medal: `#world .world-pin${away} .sky-medal`, stars: `#world .world-pin${away} .world-pin-stars:not([data-sky-yield])`,
    chat: `#map-companion${away}`, hud: '.floating-controls button, #world .sky-band, #next-destination, .world-map-tools button, .map-repair summary',
  };
  const items = Object.entries(groups).flatMap(([kind, selector]) => [...document.querySelectorAll(selector)].filter(el => (el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true)).map(el => ({ kind, el, r: el.getBoundingClientRect() })))
    .filter(({ r }) => r.width > 2 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight);
  const found = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.el.contains(b.el) || b.el.contains(a.el) || a.el.closest('.world-pin') && a.el.closest('.world-pin') === b.el.closest('.world-pin')) continue;
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 4 && h > 4) found.push(`${a.kind}(${a.el.getAttribute('aria-label') || a.el.className})×${b.kind}(${b.el.getAttribute('aria-label') || b.el.className}) ${Math.round(w)}x${Math.round(h)}`);
  }
  return found;
});
const tidyCheck = async (page, tag) => { await page.waitForTimeout(260); for (const o of await overlaps(page)) problems.push(`${tag} overlap ${o}`); };

// SKIP_GRID=1이면 저장×화면 크기 표를 건너뛰고 조작 흐름만 본다(운영 주소는 느려서 둘로 나눠 돌린다).
for (const [width, height] of process.env.SKIP_GRID ? [] : [[1280, 800], [1024, 768], [844, 390]]) {
  for (const name of ['fresh', 'mid', 'done']) {
    const { page, context, tag } = await open(name, { width, height });
    assert.equal(await page.locator('[data-direction]').count(), 0, tag + ' no direction pad');
    assert.equal(await page.locator('#world .world-pin').count(), 6, tag);
    const lit = await page.locator('.sky-link.is-lit').count(), seen = await page.locator('.sky-moon.is-seen').count(), stars = await page.locator('.world-pin-stars img[src*="star-on"]').count();
    const expect = { fresh: [0, 0, 0], mid: [1, 6, 2], done: [6, 6, 15] }[name];
    assert.deepEqual([lit, seen, stars], expect, `${tag} lines/moons/stars`);
    const bad = await covered(page); if (bad.length) problems.push(`${tag} covered ${bad.join(', ')}`);
    await tidyCheck(page, tag);
    await page.locator('[data-world-overview]').click(); await tidyCheck(page, tag + ' overview');
    if (width === 1280) await shot(page, `${name}-overview`);
    await page.locator('[data-world-overview]').click();
    if (width !== 1024) await shot(page, `${name}-${width}`);
    log(`${tag}: ${lit} lines, ${seen} moons, ${stars} stars, nothing covered`);
    await context.close();
  }
}

// 악당 다섯이 모두 서 있는 지도: 한 바퀴 오가는 동안에도, 움직임을 줄여 멈춰 서 있어도, 한 손가락으로 지도를 미는 동안에도 표지와 별 줄이 흐려지지 않고 표지를 누르면 시설 창이 뜬다.
await Promise.all([[1280, 800], [1024, 768]].flatMap(([width, height]) => [false, true].map(async reduced => {
  const { page, context, tag } = await open('foes', { width, height, reduced });
  assert.equal(await page.locator('.map-encounter-foe').count(), 5, tag + ' five villains');
  await page.addStyleTag({ content: '#world .sky-medal { scale: 1.32 !important; }' }); // 방금 깬 메달이 가장 크게 튀어 오른 순간(sky-land)에도
  const cdp = await context.newCDPSession(page), touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: height * .62 }] : [] });
  const pan = async () => { for (const way of [-1, 1, -1, 1]) { await touch('touchStart', width / 2); for (let i = 1; i <= 20; i++) { await touch('touchMove', width / 2 + way * i * 12); await page.waitForTimeout(8); } await touch('touchEnd'); await page.waitForTimeout(120); } };
  const [dim] = await Promise.all([page.evaluate(async () => {
    const seen = new Set(), end = performance.now() + 4400;
    while (performance.now() < end) { document.querySelectorAll('#world .world-pin[data-sky-yield], #world .world-pin-stars[data-sky-yield]').forEach(el => seen.add(el.closest('.world-pin').dataset.site)); await new Promise(next => setTimeout(next, 100)); }
    return [...seen].sort();
  }), pan()]);
  assert.deepEqual(dim, [], tag + ' villains stay off the markers');
  await page.locator('[data-world-overview]').click(); await page.waitForTimeout(400);
  const foe = await page.locator('.map-encounter-foe[data-encounter="5"] .map-encounter-body').boundingBox();
  await page.touchscreen.tap(foe.x + foe.width / 2, foe.y + foe.height / 2);
  await page.locator('.map-encounter-attack[aria-label^="북쪽 전망대"]:not([hidden])').waitFor({ timeout: 45000 }); // 전체 보기에서 비켜 그린 악당을 눌러도 그 앞까지 걸어간다. 여기는 초당 8장면쯤이라 걷는 데 15초가 걸린다
  await page.locator('#world .world-pin[data-site="5"]').tap();
  await page.locator('dialog[open] #enter-room').waitFor({ timeout: 15000 }); // 마친 시설은 시설 창이 먼저 뜬다
  log(`${tag}: five villains keep off the markers, a tapped villain can be attacked, tap opens the site`);
  await context.close();
})));

// 새로 시작: 현재 점(달 관측대) 탭 → 자동 걷기 → 입장.
{
  const { page, context, tag } = await open('fresh');
  await page.locator('#world .world-pin[data-site="2"]').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#world').count(), 1, 'locked pin keeps map');
  await page.locator('#world .world-pin[data-site="1"]').click();
  await page.waitForTimeout(400);
  await page.locator('#world .world-pin[data-site="3"]').click({ force: true }); // 이동 중 다른(잠긴) 점 탭
  await page.locator('#world .world-pin[data-site="1"]').click();
  // 2026-12-01: 1장은 처음 들어갈 때 「먼저 예상해 봐요」 창에서 하나를 고르면 들어간다.
  await page.locator('.guess-option').first().click({ timeout: 15000 });
  await page.waitForFunction(() => !document.querySelector('#world'), null, { timeout: 15000 });
  const scene = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).scene, SAVE_KEY);
  assert.equal(scene, 's1a', tag + ' tap walks in');
  log(`${tag}: star tap walks and enters ${scene}`);
  await context.close();
}

// 중간 저장: 1번 악당에게 다가가 타이밍 원으로 "완벽" → 3번 만에 격퇴 → 카드 → 별 2개.
{
  const { page, context, tag } = await open('mid');
  await page.locator('#world .world-pin[data-site="1"]').click();
  await page.locator('.map-encounter-attack:not([hidden])').waitFor({ timeout: 15000 });
  await page.keyboard.down('ArrowRight'); await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(300);
  await shot(page, 'villain-ring');
  await tidyCheck(page, tag + ' villain bubble');
  for (let n = 1; n <= 3; n++) {
    if (n === 1) await page.evaluate(() => new Promise(done => { const t = () => { if (document.querySelector('.sky-timing.is-zone')) { document.querySelector('.map-encounter-attack').click(); done(); } else requestAnimationFrame(t); }; t(); }));
    else { await page.waitForTimeout(450); await page.locator('.map-encounter-attack').click(); }
    if (n === 1) { await page.locator('.sky-perfect b').waitFor({ timeout: 2000 }); await page.waitForTimeout(280); await shot(page, 'villain-perfect'); await tidyCheck(page, tag + ' villain hit'); }
  }
  const hits = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).mapHits, SAVE_KEY);
  assert.equal(hits['1'], 3, tag + ' three presses defeat');
  await page.locator('.rc-take').waitFor({ timeout: 15000 });
  await shot(page, 'card');
  await page.locator('.rc-take').click();
  await page.waitForFunction(() => document.querySelectorAll('.world-pin[data-site="1"] .world-pin-stars img[src*="star-on"]').length === 2, null, { timeout: 8000 });
  assert.ok(await page.locator('#world').count(), 'still on map');
  log(`${tag}: perfect burst, 3-hit defeat, card, star row 2`);
  // 타이밍을 일부러 놓쳐도 3번이면 격퇴(2번 악당).
  await page.waitForFunction(() => !document.querySelector('#app').inert, null, { timeout: 8000 }); await page.waitForTimeout(400);
  await page.locator('#world .world-pin[data-site="2"]').evaluate(el => el.click());
  await page.locator('.map-encounter-attack:not([hidden])').waitFor({ timeout: 15000 });
  await page.keyboard.down('ArrowLeft'); await page.keyboard.up('ArrowLeft');
  for (let n = 1; n <= 3; n++) { await page.waitForFunction(() => document.querySelector('.sky-timing') && !document.querySelector('.sky-timing.is-zone')); await page.locator('.map-encounter-attack').click(); await page.waitForTimeout(420); }
  assert.equal((await page.evaluate(k => JSON.parse(localStorage.getItem(k)).mapHits, SAVE_KEY))['2'], 3, 'missed timing still defeats');
  log(`${tag}: missed timing still defeats in 3`);
  await context.close();
}

// 동작 줄이기: 원 없이도 3번에 격퇴, 점 탭은 바로 입장.
{
  const { page, context, tag } = await open('mid', { reduced: true });
  await page.locator('#world .world-pin[data-site="3"]').evaluate(el => el.click());
  await page.waitForFunction(() => !document.querySelector('#world'), null, { timeout: 8000 });
  assert.match(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).scene, SAVE_KEY), /^s3[ab]$/);
  log(`${tag}: reduced motion enters at once`);
  await context.close();
}

console.log('AUDIO ' + [...audio].sort().join(' '));
await browser.close();
if (problems.length) { console.log('PROBLEMS\n' + problems.join('\n')); process.exit(1); }
console.log('ALL OK');
