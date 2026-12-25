// "달빛 길 따라가기": plays the 3D hill path to the end with the keyboard and with two fingers on the on-screen
// buttons. Lumi takes a moon lantern first and carries it to the door; bumping doors alone must never open one.
// Then it checks wrong moons, leaving and coming back, the saved record, the card way, no WebGL and old saves.
// Usage: PLAYWRIGHT_MODULE=<playwright-core/index.mjs> BROWSER_EXECUTABLE=<chrome> TEST_URL=http://127.0.0.1:5183 node scripts/verify-moon-path.mjs
// TEST_ONLY=live skips everything that needs local fixtures except the two full runs. SHOT_DIR keeps screenshots.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdir, readdir } from 'node:fs/promises';
import { SAVE_KEY } from '../src/state.js';
import { phase } from '../src/drawing.js';
import { pathDays } from '../src/moon-path.js';
import { gateS, lanternXs, LANTERN_GAP, slabAt, stones } from '../src/moon-run-course.js';
import { completedState } from './shot-fixture.mjs';

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = process.env.TEST_URL || 'http://127.0.0.1:5183';
const shots = process.env.SHOT_DIR || '';
if (shots) await mkdir(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, headless: true, args: ['--mute-audio', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function finished(change = () => {}) {
  const s = completedState(5);
  Object.assign(s, { scene: 'results', resume: 'results' });
  s.settings.bgm = false;
  Object.assign(s.core, { connections: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 }, angle: 180, restored: true, reportSeen: true });
  change(s);
  return s;
}
async function open(save, { width = 1280, height = 800, hasTouch = false, init = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  // Without WebGL three.js logs that it could not make a context; that one line is the expected outcome there.
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text()) && !(init && /Error creating WebGL context/.test(message.text()))) errors.push(message.text()); });
  await page.addInitScript(([key, value]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, value); sessionStorage.setItem('seeded', '1'); } }, [SAVE_KEY, JSON.stringify(save)]);
  if (init) await page.addInitScript(init);
  await page.goto(base);
  await page.locator('[data-action="bonus-path"]').waitFor();
  return page;
}
const stored = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const view = page => page.locator('.moon-run').getAttribute('data-view');
// Two drawings with the same clip id would show a wrong moon shape, so ids must stay unique.
const repeatedIds = page => page.evaluate(() => { const ids = [...document.querySelectorAll('#dialog [id]')].map(item => item.id); return ids.filter((id, index) => ids.indexOf(id) !== index); });
const tipText = page => page.locator('.moon-run-tip').textContent();
async function startRun(page, button = '[data-run-start="run"]') {
  await page.click('[data-action="bonus-path"]');
  await page.click(button);
  await page.locator('.moon-run-stage[data-ready="true"]').waitFor({ timeout: 20000 });
}
/** Reads which moon of the next gate shows phase(day), the same way a learner compares them. */
async function moonsOf(page, gate) {
  const labels = await page.evaluate(() => [...document.querySelectorAll('.moon-run-labels > .moon-run-moon svg.moon-art, .moon-run-lantern svg.moon-art')].map(svg => svg.getAttribute('aria-label')));
  const counts = [2, 2, 2, 2, 3, 3], from = labels.length > 3 ? counts.slice(0, gate).reduce((a, b) => a + b, 0) : 0;
  const answer = phase(pathDays[gate]), mine = labels.slice(from, from + counts[gate]);
  const right = mine.findIndex(text => text.includes(`밝은 부분 ${Math.round(answer.amount)}%`) && text.includes(answer.side === 'right' ? '오른쪽' : '왼쪽'));
  assert.ok(right >= 0, `${pathDays[gate]}일째 달이 화면에 있다`);
  return { right, wrong: (right + 1) % counts[gate], xs: lanternXs(counts[gate]) };
}
/** After a wrong moon no lantern can be taken until the record of the six moons was opened again (12-26). */
async function lookAtRecord(page) {
  await page.click('.moon-run-look summary');
  await page.locator('.moon-run:not([data-locked])').waitFor({ timeout: 5000 });
}
/** Card way: waits for that gate, takes its right moon and presses the door. */
async function openGate(page, gate) {
  await page.locator(`.moon-run-door[data-day="${pathDays[gate]}"]:not(.is-open)`).waitFor({ timeout: 5000 });
  await page.click(`[data-moon="${(await moonsOf(page, gate)).right}"]`);
  await page.click('.moon-run-door');
}
const ground = s => slabAt(s) || stones.find(stone => s >= stone.s0 && s <= stone.s1);
/** Drives Lumi from the current place. `hands` presses and releases; decisions come from the stage state only.
    bump: runs straight into the door without ever taking a moon. */
async function drive(page, hands, { until = state => state.arrived, wrongAt = -1, wrongTimes = 0, bump = false, limit = 240000 } = {}) {
  const started = Date.now(), tips = new Set();
  let misses = 0, last = null, lockedAt = 0;
  while (Date.now() - started < limit) {
    const state = await page.evaluate(() => window.__moonRun?.state || null);
    if (!state) break;
    last = state;
    if (until(state, tips)) break;
    const gate = state.passed;
    let targetX = 0, targetS = Infinity;
    // On the last stretch before a gate, after the stream is behind: fetch a moon, then go to the door.
    if (!bump && gate < gateS.length && gateS[gate] - state.s < 5.5) {
      const moons = await moonsOf(page, gate), row = gateS[gate] - LANTERN_GAP;
      const want = gate === wrongAt && misses < wrongTimes ? moons.wrong : moons.right, lined = Math.abs(state.x - moons.xs[want]) < 0.3;
      // She lines up in front of the row and steps up to one moon, so no other lantern is touched on the way.
      if (state.held !== want && !lined && state.s > row - 1) { targetX = state.x; targetS = row - 1.4; }
      else if (state.held !== want) { targetX = moons.xs[want]; targetS = lined ? row : row - 1.4; }
      else if (state.s < row + 1) { targetX = state.x; targetS = row + 1.2; }
      else targetS = Math.abs(state.x) < 0.6 ? Infinity : row + 1.2;
    }
    const stone = stones.find(item => item.s0 - state.s < 3 && item.s1 > state.s);
    if (stone) targetX = stone.x;
    const here = ground(state.s), next = ground(state.s + 0.55);
    const up = targetS - state.s > 0.25;
    await hands.steer({ left: state.x - targetX > 0.25, right: targetX - state.x > 0.25, up, down: state.s - targetS > 0.25 });
    if (up && state.onFloor && here && (!next || next.top > here.top + 0.1)) await hands.jump();
    tips.add(await tipText(page));
    // 12-26: a wrong moon locks the lanterns. She keeps walking into them and gets none, then opens the record of the six moons.
    const locked = await page.evaluate(() => (document.querySelector('.moon-run')?.hasAttribute('data-locked') && window.__moonRun ? window.__moonRun.state.held : null));
    if (locked !== null) {
      assert.equal(locked, -1, '잠긴 동안에는 등불을 들 수 없다');
      lockedAt ||= Date.now();
      if (Date.now() - lockedAt > 3000) {
        await hands.steer({}); await shot(page, `locked-${misses}-1280x800`);
        assert.equal(await tipText(page), '‘내가 관측한 달’을 먼저 펴 봐요.', '잠긴 동안 안내 줄은 빛나는 기록을 말한다');
        await lookAtRecord(page); await shot(page, `record-${misses}-1280x800`);
        // Standing still afterwards moves nothing and locks nothing, and the line keeps saying what to compare.
        const place = () => page.evaluate(() => { const { s, passed } = window.__moonRun.state; return [Math.round(s * 5), passed, document.querySelector('.moon-run').hasAttribute('data-locked')]; });
        await sleep(600); const stood = await place(); await sleep(5000);
        assert.deepEqual(await place(), [...stood.slice(0, 2), false], '다시 연 뒤 가만히 있으면 그대로다');
        assert.match(await tipText(page), /어느 쪽이 밝았는지|보름 전후|커졌는지|밝은 부분만 비교/);
        lockedAt = 0;
      }
    }
    // Each wrong moon shows a new hint line, so the hint lines seen so far count the misses.
    if (gate === wrongAt) misses = [...tips].filter(text => /어느 쪽이 밝았는지|보름 전후|커졌는지|밝은 부분만 비교/.test(text)).length;
    await sleep(25);
  }
  await hands.steer({});
  return { state: last, tips: [...tips], seconds: (Date.now() - started) / 1000 };
}
function keyboard(page) {
  const held = new Set(), keys = { left: 'ArrowLeft', right: 'KeyD', up: 'KeyW', down: 'ArrowDown' };
  return {
    async steer(want) { for (const [name, key] of Object.entries(keys)) { if (want[name] && !held.has(key)) { held.add(key); await page.keyboard.down(key); } if (!want[name] && held.has(key)) { held.delete(key); await page.keyboard.up(key); } } },
    async jump() { await page.keyboard.press('Space'); },
  };
}
/** Finger 1 stays on the direction pad and slides between arrows; finger 2 taps jump. */
async function fingers(page) {
  const client = await page.context().newCDPSession(page);
  const center = async selector => { const box = await page.locator(selector).boundingBox(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
  const pad = { up: await center('[data-run-dir="up"]'), down: await center('[data-run-dir="down"]'), left: await center('[data-run-dir="left"]'), right: await center('[data-run-dir="right"]') }, jumpAt = await center('.moon-run-jump');
  let on = null;
  const send = (type, points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(point => ({ x: Math.round(point.x), y: Math.round(point.y), id: point.id, radiusX: 8, radiusY: 8, force: 1 })) });
  return {
    async steer(want) {
      // One finger gives one direction at a time: line up first, then run forward.
      const next = want.left ? 'left' : want.right ? 'right' : want.up ? 'up' : want.down ? 'down' : null;
      if (next === on) return;
      if (!next) await send('touchEnd', []);
      else if (!on) await send('touchStart', [{ ...pad[next], id: 1 }]);
      else await send('touchMove', [{ ...pad[next], id: 1 }]);
      on = next;
    },
    async jump() {
      const first = on ? [{ ...pad[on], id: 1 }] : [];
      await send('touchStart', [...first, { ...jumpAt, id: 2 }]);
      await sleep(40);
      // This input channel can only lift every finger at once, so the pad finger goes straight back down.
      await send('touchEnd', []);
      if (on) await send('touchStart', first);
    },
  };
}

// 1. Keyboard, 1280x800: empty hands and two wrong moons first, then two gates, out and back in, then the rest.
{
  const page = await open(finished());
  assert.equal(await page.locator('.bonus-card').count(), 3);
  await page.click('[data-action="bonus-path"]');
  assert.equal(await view(page), 'intro');
  assert.equal(await page.locator('.moon-run-intro .moon-run-record figure').count(), 6);
  assert.deepEqual(await repeatedIds(page), []);
  await shot(page, 'intro-1280x800');
  await page.click('[data-run-start="run"]');
  await page.locator('.moon-run-stage[data-ready="true"]').waitFor({ timeout: 20000 });
  // Every painted file in the project is served; a missing one would silently fall back to the code-drawn look.
  const art = (await readdir(new URL('../public/assets/generated/run-stage/', import.meta.url)).catch(() => [])).filter(name => name.endsWith('.webp') && !name.startsWith('.'));
  assert.deepEqual(await page.evaluate(names => Promise.all(names.map(name => fetch(`/assets/generated/run-stage/${name}`).then(response => response.ok && /image\/webp/.test(response.headers.get('content-type'))))), art), art.map(() => true), `그림 ${art.length}장이 열린다`);
  const before = (await stored(page)).stats.retries;
  await shot(page, 'start-1280x800');
  const hands = keyboard(page);
  await drive(page, hands, { bump: true, until: (state, tips) => state.passed > 0 || [...tips].some(text => /먼저 달 등불/.test(text)) });
  const bumped = await drive(page, hands, { bump: true, until: state => state.passed > 0, limit: 5000 });
  assert.equal(bumped.state.passed, 0, '문에 부딪히기만 하면 첫 문도 열리지 않는다');
  assert.equal((await stored(page)).stats.retries, before, '빈손은 다시 생각한 횟수로 세지 않는다');
  const tried = await drive(page, hands, { wrongAt: 0, wrongTimes: 2, until: state => state.passed >= 1 });
  assert.ok(tried.tips.some(text => /어느 쪽이 밝았는지/.test(text)), '첫 힌트는 밝은 쪽을 묻는다');
  assert.ok(tried.tips.some(text => /보름 전후/.test(text)), '두 번째 힌트는 달 모양 변화를 떠올리게 한다');
  assert.equal(await page.locator('.moon-run-moon.is-lit').count(), 0);
  const saved = await stored(page);
  assert.equal(saved.stats.retries, before + 2, '다른 달은 다시 생각한 횟수로 남는다');
  assert.equal(saved.bonus.path, '', '문 하나로는 완료가 기록되지 않는다');
  assert.equal(saved.pathPassed, 1);
  await shot(page, 'gate-1-open-1280x800');
  await drive(page, hands, { until: state => state.passed >= 2 });
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('[data-action="bonus-path"]');
  assert.match(await page.locator('.bonus-lead').textContent(), /문을 2개 열었어요/);
  await page.click('[data-run-start="run"]');
  await page.locator('.moon-run-stage[data-ready="true"]').waitFor({ timeout: 20000 });
  const back = await page.evaluate(() => window.__moonRun.state);
  assert.ok(back.passed === 2 && back.s > gateS[1] && back.s < gateS[1] + 3, `나갔다 오면 마지막으로 연 문 앞에서 시작한다 (${JSON.stringify(back)})`);
  await shot(page, 'back-1280x800');
  const run = await drive(page, hands);
  assert.equal(run.state.arrived, true, `키보드로 관측소에 도착 (${JSON.stringify(run.state)})`);
  assert.equal(run.state.passed, 6);
  await page.locator('.moon-run[data-view="done"]').waitFor({ timeout: 5000 });
  await shot(page, 'done-1280x800');
  assert.deepEqual(await repeatedIds(page), []);
  assert.deepEqual(await page.locator('.moon-run-done .moon-run-record svg.moon-art').evaluateAll(items => items.map(item => item.getAttribute('aria-label').replace(/ 달 학습 모형/, ''))), pathDays.map(day => `밝은 부분 ${Math.round(phase(day).amount)}%, ${phase(day).side === 'right' ? '오른쪽' : '왼쪽'}`));
  assert.equal((await stored(page)).bonus.path, 'done');
  assert.equal((await stored(page)).pathPassed, 0, '끝까지 간 뒤에는 첫 문부터 다시 한다');
  assert.match(await page.locator('.moon-run-reward').textContent(), /달빛 길잡이 카드를 연구 키트에 담았어요/);
  assert.equal(await page.locator('.moon-run-canvas').count(), 0, '도착하면 3D 화면을 해제한다');
  await page.click('.moon-run-done [data-action="close-modal"]');
  assert.match(await page.locator('[data-action="bonus-path"]').textContent(), /달빛 길잡이 카드 획득/);
  await page.reload();
  await page.locator('[data-action="bonus-path"]').waitFor();
  const again = await stored(page);
  assert.equal(again.bonus.path, 'done', '새로고침 뒤에도 기록이 남는다');
  assert.equal(again.core.restored, true);
  assert.equal(Object.keys(again.evidence).length, 5);
  console.log(`PASS keyboard 1280x800: empty hands, wrong moons, out and back in, six gates, saved (${Math.round(tried.seconds + run.seconds)}s)`);
  await page.context().close();
}

// 2. On-screen buttons with two fingers, 1024x768.
{
  const page = await open(finished(), { width: 1024, height: 768, hasTouch: true });
  await startRun(page);
  for (const selector of ['.moon-run-pad button', '.moon-run-jump']) for (const box of await page.locator(selector).evaluateAll(items => items.map(item => { const r = item.getBoundingClientRect(); return [r.width, r.height, r.right, r.bottom]; }))) {
    assert.ok(box[0] >= 52 && box[1] >= 52, `${selector} 52px 이상`);
    assert.ok(box[2] <= 1024 && box[3] <= 768, `${selector} 화면 안`);
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await shot(page, 'start-1024x768');
  const run = await drive(page, await fingers(page));
  assert.equal(run.state.arrived, true, `화면 버튼으로 관측소에 도착 (${JSON.stringify(run.state)})`);
  await page.locator('.moon-run[data-view="done"]').waitFor({ timeout: 5000 });
  assert.equal((await stored(page)).bonus.path, 'done');
  await shot(page, 'done-1024x768');
  console.log(`PASS touch buttons 1024x768: six gates, saved (${Math.round(run.seconds)}s)`);
  await page.context().close();
}

if (process.env.TEST_ONLY !== 'live') {
  // 3. Card way (shown first when motion is reduced): take a moon, press the door. Three misses without a marked answer, then all six.
  {
    const page = await open(finished(s => { s.settings.reducedMotion = true; }));
    await page.click('[data-action="bonus-path"]');
    assert.match(await page.locator('.moon-run-intro .btn.primary').textContent(), /달 카드로 문 열기/);
    await page.click('[data-run-start="cards"]');
    assert.equal(await view(page), 'cards');
    assert.equal(await page.locator('.moon-run-canvas').count(), 0);
    const first = await moonsOf(page, 0);
    await page.click('.moon-run-door');
    assert.match(await tipText(page), /먼저 달 등불/);
    for (let i = 0; i < 3; i++) {
      await page.click(`[data-moon="${first.wrong}"]`); assert.equal(await page.locator('[data-moon][aria-pressed="true"]').count(), 1); await page.click('.moon-run-door');
      assert.match(await tipText(page), /‘내가 관측한 달’을 먼저/);
      await page.locator(`[data-moon="${first.right}"]`).click({ force: true });
      assert.equal(await page.locator('[data-moon][aria-pressed="true"]').count(), 0, '잠긴 동안에는 등불을 들 수 없다');
      if (!i) await shot(page, 'cards-locked-1280x800');
      await lookAtRecord(page);
      assert.match(await tipText(page), i ? /보름 전후/ : /어느 쪽이 밝았는지/); // 무엇을 견줄지는 기록을 펴 본 뒤에 말한다
    }
    assert.equal(await page.locator('[data-moon][aria-pressed="true"]').count(), 0, '틀린 달은 손에서 내려놓는다');
    assert.equal(await page.locator(`[data-moon="${first.right}"]`).getAttribute('class'), 'moon-run-lantern', '맞는 달을 따로 표시하지 않는다');
    assert.equal((await stored(page)).bonus.path, '');
    await shot(page, 'cards-1280x800');
    // 창을 닫았다 열어도, 기록을 펴자마자 닫아도 잠금은 그대로다.
    await page.click(`[data-moon="${first.wrong}"]`); await page.click('.moon-run-door');
    for (const flash of [false, true]) {
      if (flash) await page.click('.moon-run-look summary');
      await page.click('.dialog-heading [data-action="close-modal"]'); await sleep(1500);
      await page.click('[data-action="bonus-path"]'); await page.click('[data-run-start="cards"]');
      assert.equal(await page.locator('.moon-run[data-locked]').count(), 1, flash ? '기록을 펴자마자 닫으면 잠긴 채' : '창을 닫았다 열어도 잠긴 채');
      assert.match(await tipText(page), /‘내가 관측한 달’을 먼저/);
    }
    await lookAtRecord(page);
    for (let gate = 0; gate < 6; gate++) await openGate(page, gate);
    await page.locator('.moon-run[data-view="done"]').waitFor({ timeout: 5000 });
    assert.equal((await stored(page)).bonus.path, 'done');
    console.log('PASS cards (reduced motion): neutral hints, six gates, saved');
    await page.context().close();
  }
  // 4. No WebGL: the bonus falls back to cards, and the other bonuses and the rest of the page still work.
  {
    const page = await open(finished(), { init: () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; } });
    await page.click('[data-action="bonus-path"]');
    await page.click('[data-run-start="run"]');
    await page.locator('.moon-run[data-view="cards"]').waitFor({ timeout: 20000 });
    assert.match(await tipText(page), /이 기기에서는 3D 길을 열 수 없어요/);
    await openGate(page, 0);
    assert.match(await tipText(page), /3일째 달의 문이 열렸어요/);
    assert.equal((await stored(page)).pathPassed, 1);
    await page.click('.dialog-heading [data-action="close-modal"]');
    await page.click('[data-action="bonus-cloudy"]');
    assert.equal(await page.locator('#cloudy-check').count(), 1);
    await page.click('.dialog-footer [data-action="close-modal"]');
    await page.click('[data-action="bonus-planet"]');
    assert.equal(await page.locator('#planet-check').count(), 1);
    await page.click('.dialog-footer [data-action="close-modal"]');
    await page.click('[data-action="map"]');
    await page.locator('#world').waitFor({ timeout: 20000 });
    console.log('PASS no WebGL: card fallback, other bonuses and the map open');
    await page.context().close();
  }
  // 5. A save written before this bonus existed keeps its other rewards; closing mid-run frees the scene.
  {
    const page = await open(finished(s => { s.bonus = { cloudy: 'done', planet: '' }; delete s.pathPassed; }));
    assert.match(await page.locator('[data-action="bonus-cloudy"]').textContent(), /획득/);
    assert.doesNotMatch(await page.locator('[data-action="bonus-path"]').textContent(), /획득/);
    await startRun(page);
    assert.equal(await page.evaluate(() => window.__moonRun.state.passed), 0, '이어서 할 자리가 없는 옛 저장은 첫 문부터');
    await page.keyboard.press('Escape');
    await sleep(300);
    assert.equal(await page.locator('.moon-run-canvas').count(), 0);
    assert.equal(await page.evaluate(() => window.__moonRun), undefined);
    await page.click('[data-action="bonus-cloudy"]');
    await page.click('.dialog-footer [data-action="close-modal"]');
    await page.click('[data-action="map"]');
    await page.locator('#world').waitFor({ timeout: 20000 });
    const save = await stored(page);
    assert.deepEqual(save.bonus, { cloudy: 'done', planet: '', path: '' });
    console.log('PASS old save: rewards kept, scene freed on close');
    await page.context().close();
  }
}
await browser.close();
assert.deepEqual(errors, [], 'no page or console errors');
console.log('PASS no page or console errors');
