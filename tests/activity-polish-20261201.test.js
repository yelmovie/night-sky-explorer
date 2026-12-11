import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore, firstReady } from '../src/state.js';
import { bodies, planets, patternRegions } from '../src/data.js';
import { litWord, phase } from '../src/drawing.js';
import { moonSurfaceChoices, shapeChoices, composeReflection } from '../src/reflection-chips.js';
import { surfaceBrightness } from '../src/moon-brightness.js';
import { classificationFeedback } from '../src/learning-flow.js';
import { lightObservation } from '../src/light-trial.js';
import { shapePending, getStageAction, getLearningGuide } from '../src/progression.js';

// 2026-12-01 세부 활동 고도화(docs/ACTIVITY-POLISH-20261201.md)
test('1b: 고른 두 곳의 실제 밝기로 문장을 판정한다', () => {
  const dark = { x: 26, y: 27 }, bright = { x: 55, y: 85 };
  assert.ok(surfaceBrightness(dark) + 12 < surfaceBrightness(bright), '두 자리의 밝기 차이가 분명해야 한다');
  const pick = (spots, id) => composeReflection(moonSurfaceChoices(spots), { dark: id });
  assert.ok(pick([dark, bright], 'first'));
  assert.equal(pick([dark, bright], 'second'), '', '그림과 어긋나는 문장은 기록되지 않는다');
  assert.equal(pick([dark, bright], 'similar'), '');
  assert.ok(pick([bright, dark], 'second'));
  // 눈으로 가리기 어려운 차이는 어느 쪽을 골라도 받는다
  for (const id of ['first', 'second', 'similar']) assert.ok(pick([dark, { x: 27, y: 30 }], id), id);
});

test('2장: 밝은 부분의 크기를 백분율 없이 말한다', () => {
  assert.deepEqual([3, 7, 10, 14, 17, 21, 25].map(day => litWord(phase(day).amount)),
    ['가늘어요', '반쯤이에요', '반보다 커요', '거의 둥글어요', '반보다 커요', '반보다 커요', '가늘어요']);
  for (const amount of [0, 10, 35, 50, 80, 100]) assert.doesNotMatch(litWord(amount), /%/);
});

test('3b 선택 묶기: 예전 저장의 얼음형은 기체 무리로 옮겨 열린다', () => {
  const raw = JSON.parse(JSON.stringify({ ...freshState(), version: 2 }));
  raw.drafts.planets.groups = { earth: 'rock', jupiter: 'gas', uranus: 'ice', neptune: 'ice' };
  assert.deepEqual(restore(raw).drafts.planets.groups, { earth: 'rock', jupiter: 'gas', uranus: 'gas', neptune: 'gas' });
  assert.ok(planets.every(planet => ['rock', 'gas'].includes(planet.group)));
});

test('4a: 가림판 실험은 본 것만 말하고, 가린 채 놓아 본 뒤에야 끝난다', () => {
  const venus = bodies.find(body => body.id === 'venus'), vega = bodies.find(body => body.id === 'vega');
  assert.match(lightObservation(venus, true), /어두워졌어요/);
  assert.match(lightObservation(vega, true), /그대로 빛나요/);
  for (const body of bodies) for (const blocked of [true, false]) assert.doesNotMatch(lightObservation(body, blocked), /스스로|반사|별이|행성이에요/, '결론을 미리 말하지 않는다');
  const state = freshState(); state.scene = 's4a';
  state.drafts.classification.lightTrial = { prediction: 'darker', observations: ['covered', 'uncovered'], blocked: false };
  assert.equal(firstReady(state, 4), false);
  assert.equal(getLearningGuide(state, { round: 0 }).target, '[data-shield]', '가리지 않은 채로는 천체를 기록하지 않으니 다시 가리게 안내한다');
  state.drafts.classification.viewed = bodies.map(body => body.id);
  assert.equal(firstReady(state, 4), true);
});

test('4b: 틀릴수록 실험에서 본 것을 더 구체적으로 떠올리게 하되 이름표는 말하지 않는다', () => {
  const venus = bodies.find(body => body.id === 'venus'), wrong = { kind: 'star', reason: 'bright' };
  const texts = [1, 2, 3].map(misses => classificationFeedback(venus, wrong, misses).text);
  assert.equal(new Set(texts).size, 3);
  assert.match(texts[1], /관측 기록/);
  assert.match(texts[2], /어두워졌어/);
  for (const text of texts) assert.doesNotMatch(text, /행성이야|별이야/);
  assert.match(classificationFeedback(venus, { kind: 'planet', reason: 'reflect' }).text, /행성이야/);
});

test('5a: 별 무리를 살펴본 뒤 놓인 모양을 골라야 넘어가고, 이미 지나간 저장에는 묻지 않는다', () => {
  const state = freshState(); state.scene = 's5a';
  assert.equal(shapePending(state, 'cassiopeia'), false, '살펴보기 전에는 묻지 않는다');
  state.drafts.pattern.observed = patternRegions.cassiopeia.stars.slice(0, 3);
  assert.equal(shapePending(state, 'cassiopeia'), true);
  assert.equal(getStageAction(state, 0).disabled, true);
  assert.equal(composeReflection(shapeChoices('cassiopeia'), { shape: 'ladle' }), '');
  state.drafts.pattern.shapes.cassiopeia = composeReflection(shapeChoices('cassiopeia'), { shape: 'zigzag' });
  assert.ok(state.drafts.pattern.shapes.cassiopeia);
  assert.ok(composeReflection(shapeChoices('dipper'), { shape: 'ladle' }));
  assert.equal(shapePending(state, 'cassiopeia'), false);
  // 북극성 찾기 탭으로 먼저 가도 모양 질문은 남는다
  const skip = freshState(); skip.scene = 's5a'; skip.drafts.pattern.polaris = { pointers: ['Merak', 'Dubhe'], found: true };
  skip.drafts.pattern.observed = patternRegions.dipper.stars.slice(0, 2);
  assert.equal(shapePending(skip, 'dipper'), true);
  // 옛 저장: 모양 칸이 없고 북극성을 이미 찾았다
  const raw = JSON.parse(JSON.stringify({ ...freshState(), version: 2 }));
  raw.drafts.pattern.observed = [...patternRegions.cassiopeia.stars.slice(0, 2), ...patternRegions.dipper.stars.slice(0, 4)];
  raw.drafts.pattern.polaris = { pointers: ['Merak', 'Dubhe'], found: true }; delete raw.drafts.pattern.shapes;
  const old = restore(raw); old.scene = 's5a';
  assert.deepEqual(old.drafts.pattern.shapes, { cassiopeia: '이전 기록', dipper: '이전 기록' });
  assert.equal(shapePending(old, 'dipper'), false);
  assert.equal(firstReady(old, 5), true);
});

test('활동을 마치면 방금 본 것을 한 문장으로 되짚는다', () => {
  const state = freshState(); state.scene = 's4a';
  state.drafts.classification.viewed = bodies.map(body => body.id);
  state.drafts.classification.lightTrial = { prediction: 'same', observations: ['covered', 'uncovered'], blocked: false };
  // 2026-12-11: 실험 뒤 두 무리의 빛이 어디서 오는지 먼저 고른다.
  assert.equal(getLearningGuide(state, { round: 0 }).target, '.reflection-choices');
  state.drafts.classification.lightTrial.conclusion = '고른 문장';
  const guide = getLearningGuide(state, { round: 0 });
  assert.equal(guide.target, '#stage-next');
  assert.match(guide.text, /별/);
  assert.doesNotMatch(guide.text, /관측을 마쳤어요/);
});
