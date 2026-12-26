// 2026-12-26 개념을 몰라도 지나가던 여섯 곳 막기. 지침: _shared/PASS-BLOCK-20261226.md
// 틀린 뒤 바로 다음 것을 누르는 아이는 멈추고, 처음에 맞힌 아이와 근거를 다시 본 아이는 그대로 간다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { labBodies, patternRegions, bodies } from '../src/data.js';
import { freshState, restore } from '../src/state.js';
import { getLearningGuide, getStageAction, lockOf, questionLock, entryScene, predictionTouched } from '../src/progression.js';
import { phaseChoices, patternChoices, composeReflection, zoomChoices, moonSurfaceChoices, numberSpots, cloudChoices, phaseChangeChoices, lightChoices, shapeChoices, keepRight, offPicture } from '../src/reflection-chips.js';
import { coreClaims, claimHint, claimMarkup } from '../src/core-claims.js';
import { nextTask, hints } from '../src/companion.js';
import { learningUI } from '../src/learning-ui.js';
import { completedState } from '../scripts/shot-fixture.mjs';

const at = (scene, fill) => { const s = freshState(); s.scene = scene; fill(s.drafts, s); return s; };
const spots = [{ x: 26, y: 27 }, { x: 69, y: 65 }];
const photos = [{ x: 0, y: 0, zoom: 1.4, focus: 72 }, { x: 0, y: 0, zoom: 2.4, focus: 72 }];
const sixDays = d => { d.phases.captures = [3, 7, 10, 17, 21, 25]; d.phases.cloudy = [13]; };
const trial = d => { d.classification.viewed = labBodies.map(body => body.id); d.classification.lightTrial = { prediction: 'same', observations: ['covered', 'uncovered'], blocked: false }; };
const lines = region => { const [a, b, c] = patternRegions[region].stars; return [[a, b], [b, c]]; };
const regions = ['cassiopeia', 'dipper'];
// 묻는 자리마다: 화면 상태, 묶음 번호, 다시 볼 곳, 맞는 보기의 글(다시 볼 곳 안내에 들어 있으면 안 된다)
const questions = {
  '1장 배율 문장': [at('s1a', d => { d.moon.photos = photos; }), 1, '.zoom-compare', zoomChoices()],
  '1장 비교 하나': [at('s1b', d => { d.moon.comparisons[0].spots = spots; }), 0, '.comparison-grid', moonSurfaceChoices(spots)],
  '1장 비교 둘': [at('s1b', d => { d.moon.comparisons[1].spots = spots; }), 1, '.comparison-grid', moonSurfaceChoices(spots)],
  '2장 흐린 날': [at('s2a', d => { d.phases.captures = [3, 7, 10]; d.phases.day = 13; }), 0, '#phase-moon', cloudChoices()],
  '2장 달라진 모습': [at('s2a', d => { sixDays(d); d.phases.day = 25; }), 0, '#capture-strip', phaseChangeChoices()],
  '2장 14일째': [at('s2b', d => { sixDays(d); Object.assign(d.phases.predictions[14], { original: { amount: 50, side: 'right' }, revealed: true, overlay: true }); }), 0, '[data-learning="overlay-phase"]', phaseChoices(14, { amount: 50, side: 'right' })],
  '2장 24일째': [at('s2b', d => { sixDays(d); Object.assign(d.phases.predictions[24], { original: { amount: 50, side: 'left' }, revealed: true, overlay: true }); }), 1, '[data-learning="overlay-phase"]', phaseChoices(24, { amount: 50, side: 'left' })],
  '3장 태양계 만들기': [at('s3b', () => {}), 0, '[data-learning="solar-note"]', []],
  '4장 빛 문장': [at('s4a', trial), 0, '[data-shield]', lightChoices()],
  '5장 위쪽 모양': [at('s5a', d => { d.pattern.observed = [...patternRegions.cassiopeia.stars]; }), 0, '#star-view', shapeChoices('cassiopeia')],
  '5장 아래쪽 모양': [at('s5a', d => { d.pattern.observed = [...patternRegions.dipper.stars]; }), 1, '#star-view', shapeChoices('dipper')],
  ...Object.fromEntries(regions.map((region, round) => [`5장 ${region} 비교`, [at('s5b', d => { Object.assign(d.pattern.cases[region], { lines: lines(region), original: lines(region), compared: true, showReference: true }); }), round, '[data-learning="toggle-reference"]', patternChoices(region, lines(region))]])),
};

test('문장과 자리 고르기: 틀리면 잠기고, 정해진 그림을 다시 봐야 열린다', () => {
  for (const [name, [s, round, target, groups]] of Object.entries(questions)) {
    const ui = { round }, lock = questionLock(s, round), before = getLearningGuide(s, ui);
    assert.equal(lock.locked, false, `${name}: 틀리기 전에는 잠기지 않는다`);
    assert.notEqual(before.target, target, name);
    assert.equal(lock.press('pick', { missed: true }), 'lock', name);
    assert.equal(questionLock(s, round).press('pick'), 'block', `${name}: 바로 다음 보기는 받지 않는다`);
    const guide = getLearningGuide(s, ui);
    assert.equal(guide.target, target, `${name}: 다시 볼 곳을 비춘다`);
    assert.match(guide.text, /요\.$/, name);
    assert.ok(guide.text.replace(/\s/g, '').length <= 30, `${name}: ${guide.text}`);
    for (const option of groups.flatMap(group => group.options).filter(option => option.ok)) assert.ok(!guide.text.includes(option.label || option.text), `${name}: 답을 말하지 않는다`);
    // 지도로 나갔다 와도 그대로다.
    const { scene } = s; s.scene = 'map'; getLearningGuide(s, ui); s.scene = scene;
    assert.equal(questionLock(s, round).locked, true, `${name}: 나갔다 와도 풀리지 않는다`);
    assert.equal(lock.press('look'), 'open', name);
    assert.deepEqual(getLearningGuide(s, ui), before, `${name}: 다시 보면 하던 데로 돌아간다`);
  }
});

test('잠금은 저장하지 않고, 기록이 새로 시작되면(새로 시작·다시 도전·이어 하기) 남지 않는다', () => {
  const [s, round] = questions['1장 배율 문장'], saved = JSON.stringify(s);
  questionLock(s, round).press('pick', { missed: true });
  assert.equal(JSON.stringify(s), saved);
  assert.equal(questionLock(restore(JSON.parse(saved)), round).locked, false);
  // 1장 배율 문장은 위쪽 탭을 바꿔도 같은 물음이다.
  assert.equal(questionLock(s, 0).locked, true);
  questionLock(s, round).press('look');
});

test('다 마친 뒤 복습, 북극성 찾기, 선택 탐구에는 잠금을 걸지 않는다', () => {
  for (const [name, [s, round]] of Object.entries(questions)) {
    s.evidence[+s.scene[1]] = { data: {} };
    assert.equal(questionLock(s, round), null, name);
    delete s.evidence[+s.scene[1]];
  }
  assert.equal(questionLock(at('s5a', () => {}), 2), null);
  assert.equal(questionLock(at('s3b', () => {}), 1), null);
  assert.equal(questionLock(at('map', () => {}), 0), null);
});

test('지도에서 다시 들어갈 때도 「다음」 단추가 열려 있어야 둘째 활동으로 간다', () => {
  const note = '문장을 골랐어요.';
  const one = at('map', d => { d.moon.photos = photos; });
  assert.equal(entryScene(one, 1), 's1a'); one.drafts.moon.zoomNote = note; assert.equal(entryScene(one, 1), 's1b');
  const two = at('map', sixDays);
  assert.equal(entryScene(two, 2), 's2a'); two.drafts.phases.changeNote = note; assert.equal(entryScene(two, 2), 's2b');
  const four = at('map', trial);
  assert.equal(entryScene(four, 4), 's4a'); four.drafts.classification.lightTrial.conclusion = note; assert.equal(entryScene(four, 4), 's4b');
  const five = at('map', d => { d.pattern.observed = regions.flatMap(region => patternRegions[region].stars); d.pattern.polaris = { pointers: ['Merak', 'Dubhe'], found: true }; });
  assert.equal(entryScene(five, 5), 's5a');
  five.drafts.pattern.shapes = { cassiopeia: note };
  assert.equal(entryScene(five, 5), 's5a', '한 묶음만 끝난 것은 첫 활동을 마친 것이 아니다');
  five.drafts.pattern.shapes.dipper = note; assert.equal(entryScene(five, 5), 's5b');
  assert.equal(entryScene(freshState(), 3), 's3a');
  assert.equal(entryScene(at('s2a', () => {}), 1), 's1a', '지금 화면이 어디든 같다');
});

test('둘째 활동을 이미 시작한 옛 저장은 지도에서 그대로 이어진다', () => {
  const started = {
    1: at('map', d => { d.moon.photos = photos; d.moon.comparisons[0].spots = spots; }),
    2: at('map', d => { sixDays(d); d.phases.predictions[14].revealed = true; }),
    4: at('map', d => { trial(d); d.classification.answers.venus = { kind: 'planet', reason: 'reflected' }; }),
    5: at('map', d => { d.pattern.observed = regions.flatMap(region => patternRegions[region].stars); d.pattern.polaris.found = true; d.pattern.cases.dipper.original = lines('dipper'); }),
  };
  for (const [n, s] of Object.entries(started)) assert.equal(entryScene(s, +n), `s${n}b`);
  const old = at('map', trial); old.drafts.classification.lightTrial = null;
  assert.equal(entryScene(old, 4), 's4b');
});

test('4장 나누기: 방금 틀린 천체는 가림판 자리에 다시 놓아야 칸이 열린다', () => {
  const s = at('s4b', trial), ui = { round: 0, sortPick: 'venus' };
  assert.equal(getLearningGuide(s, ui).target, '.sort-bins');
  assert.equal(lockOf(s, 's4b-venus').press('pick', { missed: true }), 'lock');
  assert.deepEqual(getLearningGuide(s, ui), { target: '.shield-spot', text: '가림판 자리를 눌러 다시 가려 봐요.' });
  assert.equal(getLearningGuide(s, { ...ui, sortPick: 'sun' }).target, '.sort-bins', '다른 천체는 그대로 넣을 수 있다');
  lockOf(s, 's4b-venus').press('look');
  assert.equal(getLearningGuide(s, ui).target, '.sort-bins');
  // 처음 보는 빛은 예전처럼 한 번 가려 본 뒤에, 틀리면 다시 가려 본다.
  const mystery = bodies.find(body => body.mystery).id;
  assert.match(getLearningGuide(s, { round: 0, sortPick: mystery }).text, /처음 보는 빛/);
});

test('2장 달 모양 예상: 막대나 밝은 쪽을 한 번 만진 뒤에 저장한다. 새로고침해도 고친 예상은 만진 것이다', () => {
  const s = at('s2b', sixDays);
  for (const round of [0, 1]) {
    assert.equal(predictionTouched(s, {}, round), false);
    assert.equal(getLearningGuide(s, { round }).target, '.prediction-adjust');
    assert.equal(predictionTouched(s, { predictionAdjusted: { [round]: true } }, round), true, '처음 모양 그대로가 내 예상이면 한 번 누르기만 해도 된다');
    const again = at('s2b', sixDays), mine = again.drafts.phases.predictions[round ? 24 : 14];
    mine.amount += 5;
    assert.equal(predictionTouched(again, {}, round), true);
    assert.equal(getLearningGuide(again, { round }).target, '[data-learning="reveal-phase"]');
  }
});

test('맞는 보기가 늘 첫 자리에 있지 않다', () => {
  const first = groups => composeReflection(groups, Object.fromEntries(groups.map(group => [group.key, group.options[0].id])));
  // 14일째는 거의 보름이라 웬만한 예상은 「더 커요」가 맞는다.
  for (let amount = 0; amount <= 85; amount += 5) assert.equal(first(phaseChoices(14, { amount, side: 'right' })), '', `${amount}%`);
  for (const region of regions) assert.equal(first(patternChoices(region, lines(region))), '', region);
});

test('1장 비교: 네 자리를 어떤 차례로 눌러도 늘 같은 보기로는 두 장을 다 맞힐 수 없다', () => {
  const source = readFileSync(new URL('../src/moon-stages.js', import.meta.url), 'utf8').match(/spotChoices = (\[\[.*?\]\]);/)[1];
  const places = JSON.parse(source.replaceAll("'", '"')).map(([x, y]) => ({ x, y }));
  const orders = places.flatMap(a => places.flatMap(b => places.flatMap(c => places.map(d => [a, b, c, d])))).filter(order => new Set(order).size === 4);
  assert.equal(orders.length, 24);
  for (const [a, b, c, d] of orders) {
    const blank = { spots: [], observation: '' }, one = numberSpots([a, b], blank), two = numberSpots([c, d], { ...blank, spots: one });
    assert.deepEqual(one, [a, b], '첫 비교는 누른 차례 그대로다');
    assert.deepEqual(new Set(two), new Set([c, d]), '고른 곳은 바뀌지 않는다');
    const [first, second] = [one, two].map(pair => moonSurfaceChoices(pair)[0].options), name = JSON.stringify([a, b, c, d]);
    first.forEach((option, index) => assert.ok(!(option.ok && second[index].ok), `늘 ${option.label}: ${name}`));
    assert.ok(second.some(option => option.ok), name);
  }
  assert.deepEqual(numberSpots([places[0]], { spots: places.slice(2), observation: '' }), [places[0]], '한 곳만 고른 동안에는 그대로다');
  // 달을 아무 데나 누르면 눈으로 못 가리는 두 곳이 나온다. 셋 다 맞는 답이니 아이가 고른 번호를 기준으로 둘째 번호를 정한다.
  const alike = [{ x: 42, y: 30 }, { x: 30, y: 30 }], answers = moonSurfaceChoices(alike)[0].options;
  assert.ok(answers.every(option => option.ok));
  for (const pair of [[places[2], places[3]], [places[3], places[2]]]) for (const index of [0, 1])
    assert.equal(moonSurfaceChoices(numberSpots(pair, { spots: alike, observation: answers[index].text }))[0].options[index].ok, false, `늘 ${answers[index].label}`);
});

test('코어: 틀린 기록을 지우지 않고, 그 기록을 크게 펴 본 뒤에 다시 고른다', () => {
  const s = completedState(5), claim = coreClaims[1], core = { connections: { 2: 2 } };
  const cards = turn => [...claimMarkup(claim, core, s.evidence, { missed: [1, 5], solved: 0, ...turn }).matchAll(/<button class="btn proof-card ([^"]*)" data-action="proof-(\d)" ([^>]*)>/g)].map(([, cls, n, attrs]) => ({ n: +n, cls: cls.trim(), off: attrs.includes('aria-disabled="true"') }));
  const looking = cards({ look: 5 });
  assert.deepEqual(looking.filter(card => !card.off).map(card => [card.n, card.cls]), [[5, 'is-look']], '방금 고른 기록 하나만 펴 보게 한다');
  assert.deepEqual(cards({ look: 0 }).filter(card => card.off).map(card => card.n), [2], '펴 본 뒤에는 아니었던 기록도 처음처럼 고를 수 있다(이미 쓴 기록만 빠진다)');
  assert.ok(cards({ look: 0 }).every(card => !/is-look|is-missed/.test(card.cls)));
  // 잠긴 동안에는 안내 글도 빛나는 기록을 가리키고, 무엇을 견줄지는 펴 본 뒤에 말한다.
  const said = look => claimMarkup(claim, core, s.evidence, { missed: [1, 5], solved: 0, look }).match(/id="claim-status"[^>]*>([^<]*)</)[1];
  assert.match(said(5), /빛나는 기록을 눌러 크게 봐요\.$/);
  assert.equal(said(0), claimHint(claim, 5, 2));
});

test('틀린 뒤에 갇히지 않는다: 잠긴 「다음」도 빛나는 곳을 말하고, 풀리면 틀리기 전과 같다', () => {
  for (const [name, [s, round]] of Object.entries(questions)) {
    const lock = questionLock(s, round), before = getStageAction(s, round);
    assert.equal(before.disabled, true, name);
    lock.press('pick', { missed: true });
    assert.equal(getStageAction(s, round).reason, getLearningGuide(s, { round }).text, name);
    lock.press('look');
    assert.deepEqual(getStageAction(s, round), before, `${name}: 「다음」이 저절로 켜지지 않는다`);
  }
});

test('루미의 힌트: 잠긴 동안에는 다시 볼 곳을 말하고, 문장을 고르기 전에는 준비됐다고 하지 않는다', () => {
  for (const [name, [s, round]] of Object.entries(questions)) {
    learningUI.round = round;
    assert.doesNotMatch(nextTask(s), /준비됐어요|완성됐어요/, name);
    questionLock(s, round).press('pick', { missed: true });
    assert.equal(hints(s)[0], getLearningGuide(s, learningUI).text, name);
    questionLock(s, round).press('look');
  }
  learningUI.round = 0;
});

// 조사 채팅이 찾은 것: 맞힌 뒤에 선이나 곳을 바꾸면 ✓와 문장이 남아, 기록장에 서로 어긋난 그림과 문장이 나란히 실렸다.
const same = [['Caph', 'Schedar'], ['Schedar', 'Cih']], mixed = [...same, ['Caph', 'Cih']], stay = '선이 달라도 별의 위치는 그대로예요.';
const [dark, middle, light] = [{ x: 26, y: 27 }, { x: 67, y: 29 }, { x: 69, y: 65 }]; // 밝기 48 · 55 · 67
test('맞힌 뒤에 선이나 고른 곳을 바꾸면 답이 달라진 물음만 다시 묻는다', () => {
  const drawn = (...sets) => sets.map(set => patternChoices('cassiopeia', set)), chosen = (...pairs) => pairs.map(moonSurfaceChoices);
  const both = { match: 'all', idea: 'stay' }, all = `내 선이 기준선과 모두 같았어요. ${stay}`;
  for (const [name, [before, after], picks, saved, kept, off] of [
    ['기준선에 있는 선을 더 이으면 그대로다', drawn(same, [...same, ['Cih', 'Ruchbah']]), both, all, both, false],
    ['기준선에 없는 선을 더 이으면 선을 견준 답만 다시 묻는다', drawn(same, mixed), both, all, { idea: 'stay' }, true],
    ['새로 연 저장에서도 같다', drawn(same, mixed), undefined, all, { idea: 'stay' }, true],
    ['다시 답하기 전에 선을 또 이어도 별의 위치는 다시 묻지 않는다', drawn(mixed, [...mixed, ['Cih', 'Segin']]), { idea: 'stay' }, '', { idea: 'stay' }, false],
    ['되돌려서 하나만 남아도 답이 같으면 그대로다', drawn(same, same.slice(0, 1)), both, all, both, false],
    ['선이 하나도 없으면 견준 답이 없다', drawn(same.slice(0, 1), []), both, all, { idea: 'stay' }, true],
    ['달랐던 선을 되돌리면 다시 묻는다', drawn(mixed, same), { match: 'some', idea: 'stay' }, `일부 선은 같고 일부는 달랐어요. ${stay}`, { idea: 'stay' }, true],
    ['틀렸던 보기는 선을 되돌려도 저절로 맞지 않는다', drawn(mixed, same), { match: 'all' }, '', {}, false],
    ['더 어두운 번호가 그대로면 그대로다', chosen([dark, light], [middle, light]), { dark: 'first' }, '①번 쪽이 더 어두웠어요.', { dark: 'first' }, false],
    ['더 어두운 번호가 바뀌면 다시 묻는다', chosen([dark, light], [light, middle]), { dark: 'first' }, '①번 쪽이 더 어두웠어요.', {}, true],
    ['비슷했던 두 곳이 달라지면 다시 묻는다', chosen([middle, { x: 32, y: 68 }], [{ x: 32, y: 68 }, dark]), undefined, '두 곳의 밝기가 비슷했어요.', {}, true],
    ['손으로 적던 옛 문장은 판정하지 않는다', chosen([dark, light], [light, middle]), undefined, '밝은 곳과 어두운 곳의 색이 달라요.', {}, false],
  ]) {
    assert.deepEqual(keepRight(before, after, picks, saved), kept, name);
    assert.equal(offPicture(after, saved), off, name);
  }
});

test('고치기 전의 저장: 하다 만 장의 어긋난 문장은 다시 묻고, 마친 장은 그대로 둔다', () => {
  const moon = { spots: [dark, light], observation: '두 곳의 밝기가 비슷했어요.' }, card = { lines: mixed, original: same, compared: true, showReference: true, reflection: `내 선이 기준선과 모두 같았어요. ${stay}` };
  const saved = count => { const s = completedState(count); s.drafts.moon.comparisons[1] = structuredClone(moon); s.drafts.pattern.cases.cassiopeia = structuredClone(card);
    if (s.evidence[1]) s.evidence[1].data.comparisons[1] = structuredClone(moon); if (s.evidence[5]) s.evidence[5].data.cases.cassiopeia = structuredClone(card); return restore(JSON.parse(JSON.stringify(s))); };
  const begun = saved(0), done = saved(5);
  assert.deepEqual(begun.drafts.moon.comparisons.map(item => item.observation), ['밝은 곳과 어두운 곳의 색이 달라요.', '']);
  assert.deepEqual(regions.map(region => begun.drafts.pattern.cases[region].reflection), ['', '기준선과 한 곳이 달랐어요.']);
  assert.deepEqual(begun.drafts.pattern.cases.cassiopeia.lines, mixed, '그린 선은 지우지 않는다');
  assert.deepEqual(Object.keys(done.evidence), ['1', '2', '3', '4', '5'], '마친 장을 잃지 않는다');
  for (const data of [done.evidence[1].data, done.drafts.moon]) assert.deepEqual(data.comparisons[1], moon);
  for (const data of [done.evidence[5].data, done.drafts.pattern]) assert.deepEqual(data.cases.cassiopeia, card);
});

test('다음 단추와 완료 조건은 그대로다', () => {
  assert.equal(getStageAction(questions['1장 배율 문장'][0], 1).disabled, true);
  assert.equal(getStageAction(at('s2a', d => { sixDays(d); d.phases.changeNote = '커졌다가 작아졌어요.'; }), 0).action, 'next');
});
