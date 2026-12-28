import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { freshState, SAVE_KEY } from '../src/state.js';
import { planets, unnamedPlanets, bodies, labBodies, solarOrder, patternRegions } from '../src/data.js';
import { planetSpots, suspects } from '../src/planet-spots.js';
import { phase } from '../src/drawing.js';
import { pathDays } from '../src/moon-path.js';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
console.log('Starting browser playthrough');
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--mute-audio', ...(process.env.WEBGL_DISABLED==='1'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader'])] });
const [width,height]=(process.env.TEST_SIZE||'1280x800').split('x').map(Number);
const context = await browser.newContext({ viewport: { width, height }, hasTouch: true });
const page = await context.newPage();
const touch = await context.newCDPSession(page);
const errors = [], passed = [];
const pass = message => { passed.push(message); console.log('PASS: ' + message); };
page.on('pageerror', error => errors.push(error.message));
page.setDefaultTimeout(12000);
page.setDefaultNavigationTimeout(60000);
const base = process.env.TEST_URL || 'http://127.0.0.1:4183';
const click = action => page.locator(`[data-action="${action}"]`).click();
const learn = action => page.locator(`[data-learning="${action}"]`).click();
const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
const scene = name => page.locator(`[data-scene="${name}"]`).waitFor();
const nextActivity = () => page.locator('#stage-next').click();
const roundOpens = number => page.waitForFunction(n => document.querySelector(`[data-learning="round-${n}"]`)?.getAttribute('aria-pressed') === 'true', number);
async function tapMoon(point) {
  // 화면 크기를 바꾼 바로 뒤에는 달이 아직 자리를 옮기는 중이라, 자리가 멈춘 뒤에 누른다.
  const [x, y] = point.split('-').map(Number), box = await page.locator('#surface-moon').evaluate(async moon => {
    let last = '', now;
    for (;;) { const r = moon.getBoundingClientRect(); now = { x: r.x, y: r.y, width: r.width, height: r.height }; if (JSON.stringify(now) === last) return now; last = JSON.stringify(now); await new Promise(done => setTimeout(done, 120)); }
  });
  await page.mouse.click(box.x + box.width * x / 100, box.y + box.height * y / 100);
}
async function wipeFog() {
  const fog = page.locator('.planet-fog:not(.is-cleared)');
  if (!await fog.count()) return;
  assert.equal(await page.locator('.feature-choices button:not([disabled])').count(), 0, 'features wait until the planet is uncovered');
  const box = await fog.boundingBox();
  for (const row of [.25, .4, .55, .7]) {
    await page.mouse.move(box.x + box.width * .2, box.y + box.height * row); await page.mouse.down();
    await page.mouse.move(box.x + box.width * .8, box.y + box.height * (row + .05), { steps: 14 }); await page.mouse.up();
  }
  await page.locator('.feature-choices button:not([disabled])').first().waitFor();
}
async function centerMoon() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { x, y } = (await stored()).drafts.moon;
    if (Math.abs(x) <= 12 && Math.abs(y) <= 12) return;
    const box = await page.locator('#scope-drag').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy); await page.mouse.down();
    await page.mouse.move(cx - x * box.width / 100, cy - y * box.height / 100, { steps: 10 }); await page.mouse.up();
  }
  throw new Error('moon was not centred by dragging');
}
async function setRange(id, value) { await page.locator('#' + id).evaluate((element, value) => { element.value = value; element.dispatchEvent(new Event('input', { bubbles: true })); }, value); }
async function drag(source, target, touchscreen = false) {
  const first = await source.boundingBox(), last = await target.boundingBox();
  if (touchscreen) {
    const start = { x: first.x + first.width / 2, y: first.y + first.height / 2 };
    const finish = { x: last.x + last.width / 2, y: last.y + last.height / 2 };
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    for (let step = 1; step <= 12; step++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x + (finish.x - start.x) * step / 12, y: start.y + (finish.y - start.y) * step / 12 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(90); return;
  }
  await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
  await page.mouse.down(); await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, { steps: 12 }); await page.mouse.up();
  await page.waitForTimeout(90);
}
// 12-26: 틀리면 보기가 잠긴다. 다음 보기를 눌러도 아무 일도 없고, 근거를 다시 보면 열린다.
async function lookAgain(next, evidence) {
  const chip = page.locator(`[data-learning="${next}"]`), before = JSON.stringify((await stored()).drafts);
  assert.equal(await chip.getAttribute('aria-disabled'), 'true', `${next} waits until the evidence is seen again`);
  await chip.click({ force: true });
  assert.equal(JSON.stringify((await stored()).drafts), before, `${next} does nothing while locked`);
  assert.equal(await page.locator('#toast').textContent(), await page.locator('.activity-instruction').innerText(), 'the notice says where to look');
  if (evidence === '[data-shield]') { await page.locator(evidence).focus(); await page.keyboard.press('Enter'); } else await page.locator(evidence).click();
  await page.locator(`[data-learning="${next}"]:not([disabled], [aria-disabled="true"])`).waitFor();
}
// 2026-12-01: 1·3·5장은 처음 들어갈 때 「먼저 예상해 봐요」 창이 뜬다(맞고 틀림 없음). 고르면 저장되고 바로 들어간다.
async function guess(number) {
  await page.locator('.guess-option').first().waitFor({ timeout: 20000 }); await page.locator('.guess-option').first().click();
  assert.equal((await stored()).guesses[number], 0); pass('Stage ' + number + ': prediction before entering is saved');
}
async function complete(number) {
  await nextActivity(); await page.locator('[data-action="reward-video-' + number + '"]').waitFor();
  await click('reward-video-' + number); await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
  await page.keyboard.press('Escape'); await page.locator('[data-action="reward-video-' + number + '"]').waitFor();
  await click('continue-stage-' + number);
  // Completion shows the restored map first; the next destination is one obvious button.
  await page.locator('#next-destination, .core-v3').first().waitFor();
  if (await page.locator('#next-destination').count()) await page.locator('#next-destination').click();
  if (number < 5) { if ((number + 1) % 2) await guess(number + 1); await scene(`s${number + 1}a`); } else await page.locator('.core-v3').waitFor();
  if (number === 5) { await page.locator('.final-report').waitFor(); await page.locator('.dialog-footer [data-action="close-modal"]').click(); }
  pass('Stage ' + number + ': real completion, optional concept, direct continuation');
}
const output=resolve(process.env.PLAYTHROUGH_QA_DIR||'.cache/classroom-qa');
await mkdir(output,{recursive:true});
try {
  await page.goto(base);
  const initial = freshState(); initial.settings.reducedMotion = true; initial.settings.muted = true;
  await page.evaluate(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key: SAVE_KEY, state: initial });
  await page.reload(); await click('new-start');
  await page.locator('.story-dialog').waitFor(); await click('story-next-1-0'); await click('story-next-2-0'); await click('story-done');
  assert.equal((await stored()).intro, true);
  pass('Incident intro plays once before the first mission and is saved');
  await page.locator('#next-destination').click(); await guess(1); await scene('s1a');
  assert.equal(await page.locator('#enter-room').count(), 0);
  pass('Unfinished map destination enters directly without an entry confirmation');
  assert.equal(await page.locator('[data-learning^="pan-"]').count(), 0);
  await centerMoon();
  await setRange('moon-focus', 72); await setRange('moon-zoom', 1.5); await learn('capture-moon');
  await setRange('moon-zoom', 2); await learn('capture-moon');
  // 2026-11-30: 두 사진을 담으면 「달 자체가 커졌을까」를 먼저 고른다. 틀린 문장은 저장되지 않고 다음 활동도 열리지 않는다.
  assert.equal(await page.locator('#scope-drag.is-aligned').count(), 1);
  await learn('pick-zoom-grow');
  assert.equal((await stored()).drafts.moon.zoomNote, '');
  assert.equal(await page.locator('#stage-next').isDisabled(), true);
  await lookAgain('pick-zoom-look', '.zoom-compare');
  await learn('pick-zoom-look');
  assert.equal((await stored()).drafts.moon.zoomNote, '달은 그대로이고, 더 크게 보였어요.');
  assert.equal(await page.locator('[data-learning="pick-zoom-look"]').count(), 0);
  assert.equal(await page.locator('#stage-next').isEnabled(), true);
  pass('Two zoom photos are followed by a judged size-versus-appearance sentence');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await nextActivity(); await scene('s1b');
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  pass('A new mobile activity starts at the top after continuing from the bottom');
  await page.setViewportSize({ width, height });
  // 2026-12-01: 왼쪽 위(어두움)와 오른쪽 아래(밝음)는 밝기 차이가 분명해서, 그림과 어긋나는 문장은 기록되지 않는다.
  for (const point of ['26-27', '69-65']) await tapMoon(point);
  await learn('pick-dark-second');
  assert.equal((await stored()).drafts.moon.comparisons[0].observation, '', 'a wrong sentence is not recorded');
  await lookAgain('pick-dark-first', '.comparison-grid');
  await learn('pick-dark-first');
  const firstComparison = (await stored()).drafts.moon.comparisons[0];
  await page.reload(); await scene('s1b');
  assert.deepEqual((await stored()).drafts.moon.comparisons[0], firstComparison);
  await roundOpens(1);
  for (const point of ['32-68', '67-29']) await tapMoon(point);
  await learn('pick-dark-similar');
  pass('Partial observations survive reload; primary action opens the unfinished comparison');
  await complete(1);
  assert.equal(await page.locator('[data-learning="play-time"]').count(), 0);
  pass('No automatic playback can observe on the student\'s behalf');
  // 기록이 없는 상태에서 다음 단계를 누르면 남은 관찰 횟수를 안내한다.
  await page.locator('#stage-next').click({ force: true });
  assert.match(await page.locator('#toast.show').textContent(), /6/);
  await scene('s2a');
  // 날짜 순서와 관계없이 한 번에 한 장만 기록하며, 같은 날을 다시 눌러도 중복되지 않는다.
  await learn('seek-day-17');
  assert.deepEqual((await stored()).drafts.phases.captures, [17]);
  assert.equal(await page.locator('[data-learning="seek-day-3"]').isEnabled(), true);
  await learn('seek-day-17');
  assert.deepEqual((await stored()).drafts.phases.captures, [17]);
  for (const day of [3, 7, 10, 13, 21, 25]) {
    const before = (await stored()).drafts.phases.captures;
    await learn('seek-day-' + day);
    if (day === 13) {
      assert.equal(await page.locator('#phase-moon.is-cloudy').count(), 1, 'Clouds hide the moon on day 13');
      await learn('pick-cloud-gone');
      assert.deepEqual((await stored()).drafts.phases.cloudy, []);
      assert.equal(await page.locator('[data-learning="pick-cloud-none"]').isEnabled(), true);
      await learn('pick-cloud-none');
      const phases = (await stored()).drafts.phases;
      assert.deepEqual(phases.cloudy, [13]);
      assert.deepEqual(phases.captures, before, 'A cloudy day leaves no moon picture');
    } else {
      const ordered = days => [...days].sort((a, b) => a - b);
      assert.deepEqual(ordered((await stored()).drafts.phases.captures), ordered([...before, day]), 'One tap records one moon');
    }
  }
  const phaseCaptures = (await stored()).drafts.phases.captures;
  assert.deepEqual([...phaseCaptures].sort((a, b) => a - b), [3, 7, 10, 17, 21, 25]);
  assert.equal(await page.locator('#stage-next').isDisabled(), true);
  await learn('pick-change-grow');
  assert.equal((await stored()).drafts.phases.changeNote, '', 'a wrong sentence is not recorded');
  assert.equal(await page.locator('[data-learning="pick-change-wax-wane"]').isEnabled(), true);
  await learn('pick-change-wax-wane');
  assert.match((await stored()).drafts.phases.changeNote, /커졌다가 작아졌어요/);
  await learn('seek-day-3');
  assert.equal(await page.locator('#capture-phase').isDisabled(), true);
  assert.deepEqual((await stored()).drafts.phases.captures, phaseCaptures);
  await nextActivity(); await scene('s2b');
  for (const round of [0, 1]) {
    const day = round ? 24 : 14, correct = round ? 'pick-shape-left' : 'pick-shape-round';
    assert.equal(await page.locator('[data-learning^="guess-"]').count(), 3);
    assert.equal((await stored()).drafts.phases.predictions[day].original, null);
    // 일부러 관찰과 다른 모양을 예상한다. 관찰 결과를 맞혀도 내 예상은 보존돼야 한다.
    await learn(round ? 'guess-1' : 'guess-0');
    const first = (await stored()).drafts.phases.predictions[day];
    assert.ok(first.revealed && first.overlay);
    assert.equal(first.original.side, 'right');
    assert.equal(Math.round(first.original.amount), round ? 31 : 50);
    assert.equal(await page.locator('#prediction-moon').isVisible(), true);
    assert.equal(await page.locator('.prediction-evidence').isVisible(), true);
    await learn(round ? 'pick-shape-right' : 'pick-shape-half');
    assert.equal((await stored()).drafts.phases.predictions[day].reflection, '');
    assert.equal(await page.locator(`[data-learning="${correct}"]`).isEnabled(), true);
    await learn(correct);
    const recorded = (await stored()).drafts.phases.predictions[day];
    assert.ok(recorded.reflection.length >= 3);
    assert.deepEqual(recorded.original, first.original);
    assert.equal(await page.locator(`[data-learning="${correct}"]`).getAttribute('aria-pressed'), 'true');
    if (!round) {
      await page.waitForTimeout(1700);
      assert.equal(await page.locator('[data-learning="round-0"]').getAttribute('aria-pressed'), 'true');
      await nextActivity(); await roundOpens(1);
    }
  }
  pass('Out-of-order dates, immediate retries and both saved predictions with their observed shapes');
  // 3차(12-22): 2장 기록 완성 전에 달빛 길을 지난다(여기서는 달 카드 길, 3D 길은 verify-moon-path.mjs).
  assert.equal(await page.locator('#stage-next').textContent(), '달빛 길 달리기');
  await page.locator('#stage-next').click();
  await page.locator('[data-run-start="cards"]').click();
  for (const day of pathDays) {
    const answer = phase(day), want = `밝은 부분 ${Math.round(answer.amount)}%, ${answer.side === 'right' ? '오른쪽' : '왼쪽'}`;
    await page.locator(`.moon-run-door[data-day="${day}"]:not(.is-open)`).waitFor();
    const labels = await page.locator('.moon-run-lantern svg.moon-art').evaluateAll(items => items.map(item => item.getAttribute('aria-label')));
    await page.locator('.moon-run-lantern').nth(labels.findIndex(text => text.includes(want))).click();
    await page.locator('.moon-run-door').click();
  }
  await page.locator('.moon-run-done [data-action="close-modal"]').click();
  assert.equal((await stored()).bonus.path, 'done');
  await page.waitForFunction(() => document.querySelector('#stage-next')?.textContent === '연구 기록 완성', null, { timeout: 3000 });
  pass('Stage 2 runs the moonlit path: the right moon is carried to each of six doors before the record');
  await complete(2);
  // 2026-11-30부터 입체 모형이 기본 화면이다. 구름 닦기 흐름은 그림 보기로 바꿔서 확인하고, 입체 관찰 지점 찾기는 아래에서 따로 확인한다.
  assert.equal((await stored()).drafts.planets.selected, 'mercury', 'the survey starts from Mercury');
  await learn('toggle-three');
  await learn('planet-mercury');
  await wipeFog();
  await learn('feature-1');
  assert.equal((await stored()).drafts.planets.records.mercury, undefined);
  // Leave in the same browser turn, before the delayed advance can fire.
  // Separate protocol calls can exceed the 900ms delay on a busy QA machine.
  await page.evaluate(() => {
    document.querySelector('[data-learning="feature-0"]').click();
    document.querySelector('[data-action="home"]').click();
  });
  await page.locator('.home-v2').waitFor(); await page.waitForTimeout(1200);
  assert.equal((await stored()).drafts.planets.records.mercury.feature, planets[0].feature);
  assert.equal((await stored()).scene, 'home');
  assert.equal((await stored()).drafts.planets.selected, 'mercury');
  await click('home-continue'); await scene('s3a');
  for (const planet of planets.slice(1, 3)) {
    await learn('planet-' + planet.id);
    await wipeFog();
    await learn('feature-' + planets.indexOf(planet));
    await page.waitForTimeout(1200);
    assert.equal((await stored()).drafts.planets.records[planet.id].feature, planet.feature);
    if (planet.id === 'venus') await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).drafts.planets.selected === 'earth', SAVE_KEY);
  }
  // 뒤의 세 행성은 이름표 없이 나온다(12-25). 특징이 모자라면 맞는 이름을 눌러도 기록되지 않고, 이름은 화면 어디에도 먼저 나오지 않는다.
  for (const id of unnamedPlanets) {
    const planet = planets.find(item => item.id === id), spots = planetSpots[id], proof = spots.findIndex(spot => spot.proof), other = spots.findIndex(spot => spot.xy && !spot.proof);
    await page.waitForFunction(([key, id]) => JSON.parse(localStorage.getItem(key)).drafts.planets.selected === id, [SAVE_KEY, id]);
    await wipeFog();
    const exhibit = await page.locator('.planet-exhibit').evaluate(el => el.innerText + [...el.querySelectorAll('[alt],[aria-label]')].map(node => node.alt || node.getAttribute('aria-label')));
    assert.ok(!exhibit.includes(planet.name), `${id}: the name is not given away`);
    await learn('find-' + other); await learn('name-' + id);
    assert.match(await page.locator('#planet-feedback').innerText(), /하나 더 찾아봐요/);
    await learn('find-' + proof); await learn('name-' + suspects(id, [other, proof]).find(name => name !== id));
    assert.match(await page.locator('#planet-feedback').innerText(), /견주어/);
    assert.equal((await stored()).drafts.planets.records[id], undefined);
    await learn('name-' + id);
    assert.deepEqual(Object.keys((await stored()).drafts.planets.records[id]).sort(), ['candidate', 'feature', 'mode', 'view']);
    assert.equal((await stored()).drafts.planets.records[id].feature, planet.feature);
    assert.equal(await page.locator('.planet-plate').innerText(), planet.name);
  }
  pass('Three unnamed planets: clues narrow the names, too few clues is not a mistake, and the record keeps its shape');
  assert.equal(Object.keys((await stored()).drafts.planets.records).length, 6);
  assert.equal(await page.locator('#planet-candidate').count(), 0);
  pass('Planet feature mistakes remain editable; correct evidence records once and advances; leaving cancels advance');
  await learn('toggle-three');
  if(process.env.WEBGL_DISABLED==='1'){ await page.locator('.planet-viewport .planet-portrait').waitFor(); await setRange('planet-zoom',1.3); await setRange('planet-rotation',25); pass('WebGL disabled: same-planet 2D view keeps zoom, rotation and records'); }
  else {
    // 입체 모형: 아직 기록하지 않은 천왕성을 돌려 관찰 지점 세 곳을 찾아야 특징 보기가 열린다.
    await learn('planet-uranus');
    const canvas = page.locator('#planet-viewer canvas'); await canvas.waitFor(); await page.locator('#planet-viewer.is-ready').waitFor({ timeout: 30000 });
    assert.notEqual(await page.locator('#planet-feature').getAttribute('hidden'), null, 'features wait until the spots are found');
    const box = await canvas.boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const pull = async (dx, dy) => { await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + dx, cy + dy, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(60); };
    const open = async () => await page.locator('#planet-feature').getAttribute('hidden') === null;
    search: for (const tilt of [0, 110, -220, 110]) { if (tilt) await pull(0, tilt); for (let turn = 0; turn < 9; turn++) { if (await open()) break search; await pull(55, 0); } }
    assert.equal(await open(), true, 'turning the model finds all three spots');
    pass('3D planet model: turning it finds three observation spots before the feature choices open');
    await learn('toggle-three');
  } await nextActivity(); await scene('s3b');
  for (const [index, id] of solarOrder.entries()) if (index) await drag(page.locator(`[data-piece="${id}"]`), page.locator(`[data-slot="${index}"]`), index === 1); // the Sun is fixed in the middle
  assert.equal(await page.locator('#stage-next').isEnabled(), true);
  await learn('round-1'); assert.equal(await page.locator('[data-learning="round-1"]').getAttribute('aria-pressed'), 'true');
  await page.locator('[data-piece="earth"]').click();
  await page.locator('[data-group="gas"]').focus(); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.group), 'gas');
  assert.ok((await page.locator('#solar-feedback').textContent()).includes('지구'));
  await page.locator('[data-group="rock"]').click();
  assert.equal(await page.locator('[data-piece="mercury"]').getAttribute('aria-pressed'), 'true');
  const savedGroups = (await stored()).drafts.planets.groups;
  const status = page.locator('#solar-feedback');
  assert.match(await status.innerText(), /선택: 수성$/);
  for (const id of ['mars', 'mars', 'mercury']) {
    await page.locator(`[data-piece="${id}"]`).tap();
    assert.equal(await page.locator('[data-piece][aria-pressed="true"]').getAttribute('data-piece'), id);
    assert.ok((await status.innerText()).endsWith('선택: ' + planets.find(p => p.id === id).name));
    assert.deepEqual((await stored()).drafts.planets.groups, savedGroups);
  }
  pass('Keyboard placement keeps focus, wrong groups identify the planet, and grouping selects the next piece');
  for (const planet of planets) await drag(page.locator(`[data-piece="${planet.id}"]`), page.locator(`[data-group="${planet.group}"]`));
  assert.deepEqual((await stored()).drafts.planets.order, solarOrder);
  assert.deepEqual((await stored()).drafts.planets.groups, Object.fromEntries(planets.map(planet => [planet.id, planet.group])));
  pass('All nine solar pieces and eight groups use pointer drag, including a touch drag');
  await complete(3);
  // 2026-12-01: 예상 → 가림판으로 가리기 → 가린 채 여섯 천체를 하나씩 → 가림판 치우기
  await learn('body-jupiter');
  assert.deepEqual((await stored()).drafts.classification.viewed, [], 'a body is recorded only while the sunlight is blocked');
  assert.doesNotMatch(await page.locator('.light-observation').innerText(), /스스로|반사/, 'the observation line does not give the conclusion away');
  await learn('predict-light-same');
  {
    const art = await page.locator('.light-lab-art').boundingBox(), shield = await page.locator('[data-shield] image').boundingBox();
    await page.mouse.move(shield.x + shield.width / 2, shield.y + shield.height / 2); await page.mouse.down();
    await page.mouse.move(art.x + art.width * 182 / 360, art.y + art.height * 78 / 218, { steps: 10 }); await page.mouse.up();
    await page.locator('[data-shield].is-blocking').waitFor();
    assert.equal(await page.locator('[data-shield]').getAttribute('aria-pressed'), 'true');
  }
  assert.deepEqual((await stored()).drafts.classification.lightTrial.observations,['covered']);
  assert.deepEqual((await stored()).drafts.classification.viewed, ['jupiter'], 'the body in the light path is recorded when the shield goes in');
  assert.match(await page.locator('.light-observation').innerText(), /목성이 어두워졌어요/);
  assert.equal(await page.locator('.lab-body').count(), 6);
  for (const body of labBodies) {
    await learn('body-' + body.id);
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.ok((await stored()).drafts.classification.viewed.includes(body.id));
    assert.match(await page.locator('.light-observation').innerText(), body.kind === 'star' ? /빛나요/ : /어두워졌어요/);
  }
  assert.equal(await page.locator('#stage-next').isDisabled(), true);
  await page.locator('[data-shield]').focus();await page.keyboard.press('Enter');
  assert.deepEqual((await stored()).drafts.classification.lightTrial.observations,['covered','uncovered']);
  assert.equal((await stored()).drafts.classification.lightTrial.prediction,'same');
  // 2026-12-11: 치운 뒤에는 이름 대신 두 무리 빛의 출처를 먼저 고른다. 틀린 짝은 문장이 되지 않는다.
  assert.equal(await page.locator('#stage-next').isDisabled(), true);
  assert.equal(await page.locator('.light-conclusion').count(), 0);
  assert.doesNotMatch(await page.locator('.light-lab .reflection-choices').innerText(), /별|행성/);
  await learn('pick-lit-sun');
  assert.equal(await page.locator('#reflection-feedback').isVisible(), true);
  await lookAgain('pick-lit-self', '[data-shield]');
  await learn('pick-lit-self'); await learn('pick-dim-sun');
  assert.ok((await stored()).drafts.classification.lightTrial.conclusion.length > 5);
  assert.match(await page.locator('.light-conclusion').innerText(), /반사/);
  assert.equal(await page.locator('#stage-next').textContent(), '별·행성 나누기로');
  await nextActivity();
  await scene('s4b');
  // 2차(12-22) 분류판: 틀린 칸에 놓으면 돌아오고, 맞는 칸이면 남는다. 12-25: 처음 보는 빛 둘은 가림판 자리에 먼저 놓아 봐야 칸에 들어간다.
  const firstBody = bodies[0];
  await drag(page.locator(`[data-sort-body="${firstBody.id}"]`), page.locator(`[data-sort-bin="${firstBody.kind === 'star' ? 'planet' : 'star'}"]`), true);
  assert.ok(!(await stored()).drafts.classification.answers[firstBody.id]?.kind, 'a wrong bin keeps nothing');
  assert.match(await page.locator('#classification-feedback').innerText(), /어\?/);
  await click('settings'); await page.waitForTimeout(1200);
  assert.equal(await page.locator('dialog[open]').count(), 1);
  await page.keyboard.press('Escape');
  // 12-26: 방금 틀린 천체는 가림판 자리에 다시 놓아 봐야 칸이 열린다.
  await learn('sortpick-' + firstBody.id); await learn('sortbin-' + firstBody.kind);
  assert.ok(!(await stored()).drafts.classification.answers[firstBody.id]?.kind, 'the other bin stays shut until the shield is used again');
  await learn('sortbin-shield'); await page.waitForTimeout(400);
  for (const [index, body] of bodies.entries()) {
    if (body.mystery) {
      assert.doesNotMatch(await page.locator(`[data-sort-body="${body.id}"]`).innerText(), new RegExp(body.name));
      await learn('sortpick-' + body.id); await learn('sortbin-' + body.kind);
      assert.ok(!(await stored()).drafts.classification.answers[body.id]?.kind, 'an unknown light needs the shield first');
      if (index % 2) await drag(page.locator(`[data-sort-body="${body.id}"]`), page.locator('[data-sort-bin="shield"]'), true); else await learn('sortbin-shield');
      assert.match(await page.locator('.spot-result').innerText(), body.kind === 'star' ? /빛나요/ : /어두워졌어요/);
      await page.waitForTimeout(400);
    }
    if (index % 2) await drag(page.locator(`[data-sort-body="${body.id}"]`), page.locator(`[data-sort-bin="${body.kind}"]`), true);
    else { await learn('sortpick-' + body.id); await learn('sortbin-' + body.kind); }
    await page.waitForTimeout(150);
    assert.equal((await stored()).drafts.classification.answers[body.id].kind, body.kind);
  }
  for (const body of bodies) assert.deepEqual((await stored()).drafts.classification.answers[body.id], { kind: body.kind, reason: body.evidence });
  pass('Dragging the screen into the sunbeam blocks reflected light');
  pass('Correction after a wrong bin, no advance behind settings, two unknown lights checked with the shield, all eight sorted');
  await complete(4);
  for (const [round, region] of Object.values(patternRegions).entries()) {
    for (const [index, id] of region.stars.slice(0, 3).entries()) {
      const star = page.locator(`[data-star="${id}"]`);
      if (!round && !index) { await star.focus(); await page.keyboard.press('Enter'); } else await star.click();
    }
    // 2026-12-01: 살펴본 별 무리의 놓인 모양을 골라야 다음으로 넘어간다. 틀린 문장은 기록되지 않는다.
    const key = Object.keys(patternRegions)[round];
    await learn('pick-shape-line');
    assert.equal((await stored()).drafts.pattern.shapes[key], '');
    await lookAgain(round ? 'pick-shape-ladle' : 'pick-shape-zigzag', `[data-star="${region.stars[0]}"]`);
    await learn(round ? 'pick-shape-ladle' : 'pick-shape-zigzag');
    assert.ok((await stored()).drafts.pattern.shapes[key].length > 3);
    if (!round) await roundOpens(1);
  }
  // 북극성 찾기(2026-11-21): 여섯 별을 채우면 세 번째 묶음으로 넘어가고, 국자 끝 두 별 → 북극성을 눌러야 다음 활동이 열린다.
  await roundOpens(2);
  assert.equal(await page.locator('#stage-next').isDisabled(), true);
  // 국자 끝 두 별은 이름표 없이 스스로 찾고, 어느 쪽부터 눌러도 된다.
  assert.equal(await page.locator('.star-label').evaluateAll(labels => labels.map(label => label.textContent).join('')), '', 'no star is labelled before Polaris is found');
  await page.locator('[data-star="Alkaid"]').click();
  assert.deepEqual((await stored()).drafts.pattern.polaris.pointers, []);
  for (const id of ['Dubhe', 'Merak']) await page.locator(`[data-star="${id}"]`).click();
  assert.deepEqual((await stored()).drafts.pattern.polaris.pointers, ['Merak', 'Dubhe']);
  // 12-25: 어디쯤일지 깃발을 먼저 꽂아야 자가 나온다. 어디에 꽂아도 되고, 별 위에 꽂아도 바로 찾은 것이 되지 않는다.
  assert.match(await page.locator('#star-observation').textContent(), /깃발을 꽂아요/);
  assert.equal(await page.locator('#polaris-handle').count(), 0);
  await page.locator('[data-star="Kochab"]').click();
  assert.equal(await page.locator('.guess-flag').count(), 1);
  assert.equal((await stored()).drafts.pattern.polaris.found, false);
  assert.match(await page.locator('#star-observation').textContent(), /노란 손잡이/);
  assert.match(await page.locator('[data-star="Polaris"]').getAttribute('aria-label'), /^\d+번 별 관찰$/);
  await page.locator('[data-star="Caph"]').click();
  assert.match(await page.locator('#star-observation').textContent(), /점선이 가리키는 쪽/);
  assert.equal(await page.locator('#stage-next').isDisabled(), true);
  // 2차(12-22): 점선 끝 손잡이를 끌어 늘이고, 손을 뗀 곳의 별로 판정한다.
  await drag(page.locator('#polaris-handle'), page.locator('[data-star="Polaris"] circle').first(), true);
  await page.waitForTimeout(200); // 손을 뗀 뒤 따라오는 클릭 한 번은 120ms 동안 무시한다
  assert.deepEqual((await stored()).drafts.pattern.polaris, { pointers: ['Merak', 'Dubhe'], found: true });
  assert.match(await page.locator('.gap-count').textContent(), /^\d+칸 차이$/);
  pass('A flag is planted first; then Polaris is found by extending the two pointer stars about five times, and the gap to the flag is shown');
  await nextActivity();
  await scene('s5b');
  for (const [round, region] of Object.values(patternRegions).entries()) {
    await drag(page.locator(`[data-star="${region.stars[0]}"]`), page.locator(`[data-star="${region.stars[1]}"]`));
    // The drag's own click is swallowed for 100 ms; a person never taps the next star that fast.
    await page.waitForTimeout(150);
    await page.locator(`[data-star="${region.stars[2]}"]`).click();
    const key = Object.keys(patternRegions)[round];
    assert.equal((await stored()).drafts.pattern.cases[key].lines.length, 2);
    await learn('compare-pattern');
    await learn('pick-idea-move'); assert.equal((await stored()).drafts.pattern.cases[key].reflection, '');
    await lookAgain('pick-match-all', '[data-learning="toggle-reference"]');
    await learn('pick-match-all'); await learn('pick-idea-stay');
    if (!round) await roundOpens(1);
  }
  pass('Keyboard star observation and continuous star lines without reselecting the shared endpoint');
  await complete(5);
  assert.equal((await stored()).core.reportSeen, true);
  // 12-25: 보고서를 닫으면 코어가 하는 틀린 말 세 개를 내 기록으로 바로잡는다. 다 바로잡으면 다섯 기록이 이어지고 북극성 맞추기로 간다.
  if (await page.locator('dialog[open]').count()) await page.locator('dialog[open] .dialog-footer [data-action="close-modal"]').click();
  await page.locator('.core-claim').waitFor();
  assert.equal(await page.locator('.proof-card').count(), 5);
  // 12-26: 아니었던 기록은 지워지지 않는다. 그 기록만 눌러 크게 펴 볼 수 있고, 본 뒤에 다시 고른다.
  const claimLine = () => page.locator('#claim-status').innerText();
  const lookBig = async record => {
    assert.match(await claimLine(), /빛나는 기록을 눌러 크게 봐요/);
    assert.deepEqual(await page.locator('.proof-card:not([aria-disabled="true"])').evaluateAll(cards => cards.map(card => card.dataset.action)), [`proof-${record}`]);
    await page.locator('[data-action="proof-2"]').click({ force: true });
    assert.deepEqual((await stored()).core.connections, {});
    await click(`proof-${record}`); await page.locator('dialog[open] .proof-shots.is-large svg, dialog[open] .proof-shots.is-large img').first().waitFor();
    await page.screenshot({ path: resolve(output, `core-look-${record}.png`) });
    await page.locator('dialog[open] .dialog-footer [data-action="close-modal"]').click();
    assert.equal(await page.locator('.proof-card[aria-disabled="true"]').count(), 0);
  };
  await click('proof-1');
  await lookBig(1); assert.match(await claimLine(), /알 수 없어요/);
  await click('proof-5');
  await lookBig(5); assert.match(await claimLine(), /날짜가 다른 달을 견준 기록/);
  assert.deepEqual((await stored()).core.connections, {});
  for (const record of [2, 3, 4]) {
    await click(`proof-${record}`);
    await page.locator('.core-claim.is-fixed .claim-proof').waitFor();
    assert.equal((await stored()).core.connections[record], record);
    await page.screenshot({ path: resolve(output, `core-claim-${record}.png`) });
    await click('claim-next');
  }
  await page.locator('#calibration').waitFor();
  assert.deepEqual((await stored()).core.connections, { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 });
  pass('Final report opens once; three wrong statements are corrected with the player\'s own records, then all five records join the core');
  const dial = await page.locator('#calibration').boundingBox(), centre = { x: dial.x + dial.width / 2, y: dial.y + dial.height / 2 }, radius = dial.width * .35;
  await page.mouse.move(centre.x, centre.y - radius); await page.mouse.down();
  for (let degree = 0; degree <= 165; degree += 15) await page.mouse.move(centre.x + Math.sin(degree * Math.PI / 180) * radius, centre.y - Math.cos(degree * Math.PI / 180) * radius, { steps: 3 });
  await page.mouse.up();
  assert.ok(Math.abs((await stored()).core.angle - 180) <= 10, 'ring turned by dragging');
  pass('Calibration ring turns by dragging around the dial');
  const beforeStep=(await stored()).core.angle;
  await page.locator('[data-core-step="-5"]').click();
  await page.locator('#calibration').focus();await page.keyboard.press('ArrowRight');
  assert.equal((await stored()).core.angle,beforeStep);
  pass('One-press ring controls and arrow keys share the drag calibration');
  await click('settings');await page.locator('#setting-motion').uncheck();await click('close-modal');
  await click('restore');await page.locator('.film-dialog video').waitFor();
  assert.equal(await page.locator('dialog[open]').count(),1);
  await page.waitForFunction(()=>document.querySelector('.film-dialog video')?.ended,null,{timeout:45000});
  assert.equal(await page.locator('#movie-skip').count(),0);
  await page.screenshot({path:resolve(output,'ending-natural.png')});
  await page.locator('#movie-done').click();
  assert.equal(await page.locator('.certificate').count(),1);
  const finalState=await stored();
  assert.equal(finalState.core.restored,true);assert.equal(Object.keys(finalState.evidence).length,5);assert.equal(finalState.settings.adminUnlock,false);
  assert.equal(await page.locator('.certificate input').count(),0,'latest certificate uses handwriting blanks');
  await click('movie');await page.locator('.film-dialog video').waitFor();
  await page.waitForFunction(()=>document.querySelector('.film-dialog video')?.currentTime>0);
  await page.locator('#movie-skip').click();await page.locator('#movie-done').click();
  assert.deepEqual((await stored()).evidence,finalState.evidence);
  const download=page.waitForEvent('download');await click('certificate-png');
  await (await download).saveAs(resolve(output,'certificate.png'));
  await page.evaluate(()=>document.body.classList.add('print-certificate'));
  await page.pdf({path:resolve(output,'certificate.pdf'),format:'A4',landscape:true,printBackground:true});
  await page.evaluate(()=>document.body.classList.remove('print-certificate'));
  await page.screenshot({path:resolve(output,'certificate-screen.png')});
  await page.reload();await page.locator('.certificate').waitFor();
  assert.equal(await page.locator('dialog[open]').count(),0,'reload does not automatically replay the ending');
  assert.equal(await page.locator('.certificate input').count(),0);
  pass('Fresh five-stage completion, one natural ending, manual replay, PNG/PDF and reload persistence');
  assert.deepEqual(errors, []);
  await writeFile(resolve(output,'playthrough.json'), JSON.stringify({ passed, errors }, null, 2));
  console.log(JSON.stringify({ passed, errors }, null, 2));
} catch (error) {
  await page.screenshot({ path: resolve(output,'playthrough-failure.png') });
  throw error;
} finally { await browser.close(); }
