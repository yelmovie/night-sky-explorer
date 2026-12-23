// 2026-12-11 직관 흐름: 4a 가림판 실험 뒤 학생이 두 무리 빛의 출처를 먼저 고르고, 그다음 「별」「행성」 이름을 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore, firstReady } from '../src/state.js';
import { getStageAction, getLearningGuide, lightConclusionPending } from '../src/progression.js';
import { lightChoices, composeReflection } from '../src/reflection-chips.js';
import { bodies, patternRegions, reasonsFor } from '../src/data.js';
import { moonSurfaceChoices, phaseChangeChoices, composeReflection as compose } from '../src/reflection-chips.js';
import { changeNotePending } from '../src/progression.js';

const finishedTrial = () => {
  const s = freshState(); s.scene = 's4a';
  s.drafts.classification.viewed = bodies.map(body => body.id);
  s.drafts.classification.lightTrial = { prediction: 'darker', observations: ['covered', 'uncovered'], blocked: false };
  return s;
};

test('가림판 실험을 마치면 빛의 출처를 골라야 다음 활동이 열리고, 고르기 전에는 별·행성 이름을 말하지 않는다', () => {
  const s = finishedTrial();
  assert.equal(firstReady(s, 4), true);
  assert.equal(lightConclusionPending(s), true);
  // 저장·복원하면 이름표 여덟 칸이 빈 값으로 채워져도 그대로 묻는다.
  assert.equal(lightConclusionPending(restore(JSON.parse(JSON.stringify(s)))), true);
  assert.equal(getStageAction(s, 1).disabled, true);
  assert.match(getStageAction(s, 1).reason, /빛이 어디서/);
  const guide = getLearningGuide(s, { round: 0 });
  assert.equal(guide.target, '.reflection-choices');
  assert.doesNotMatch(guide.text, /별|행성/);
  for (const group of lightChoices()) for (const option of group.options) assert.doesNotMatch(option.text, /별|행성/);
  // 틀린 짝은 문장이 되지 않는다.
  assert.equal(composeReflection(lightChoices(), { lit: 'sun', dim: 'sun' }), '');
  s.drafts.classification.lightTrial.conclusion = composeReflection(lightChoices(), { lit: 'self', dim: 'sun' });
  assert.ok(s.drafts.classification.lightTrial.conclusion.length > 0);
  assert.equal(lightConclusionPending(s), false);
  assert.deepEqual(getStageAction(s, 1), { label: '별·행성 나누기로', action: 'next', disabled: false });
  assert.equal(restore(JSON.parse(JSON.stringify(s))).drafts.classification.lightTrial.conclusion, s.drafts.classification.lightTrial.conclusion);
});

test('결론 단계 전에 4장을 마쳤거나 이름표를 붙이기 시작한 옛 저장은 다시 잠기지 않는다', () => {
  const started = finishedTrial();
  started.drafts.classification.answers = { sun: { kind: 'star', reason: '' }, venus: { kind: '', reason: '' } };
  assert.equal(lightConclusionPending(started), false);
  const done = finishedTrial();
  done.evidence[4] = { data: {}, date: new Date().toISOString(), schemaVersion: 2 };
  assert.equal(lightConclusionPending(done), false);
  assert.equal(lightConclusionPending(freshState()), false);
});

test('치우기 관찰 전의 결론 문장은 저장에서 되살리지 않는다', () => {
  const s = freshState();
  s.drafts.classification.lightTrial = { prediction: 'same', observations: ['covered'], blocked: true, conclusion: '미리 쓴 문장' };
  assert.equal(restore(JSON.parse(JSON.stringify(s))).drafts.classification.lightTrial.conclusion, undefined);
});

test('다음 버튼은 다음 활동 이름을 받침에 맞춰 부른다', () => {
  const s = freshState(); s.scene = 's1a';
  s.drafts.moon.photos = [{ x: 0, y: 0, zoom: 1.5, focus: 72 }, { x: 0, y: 0, zoom: 2.2, focus: 72 }];
  s.drafts.moon.zoomNote = '고른 문장';
  assert.equal(getStageAction(s, 1).label, '달 표면 비교로');
});

test('5a는 두 별 무리의 놓인 모양을 고른 뒤에 다음 활동이 열리고, 빠진 무리로 먼저 안내한다', () => {
  const s = freshState(); s.scene = 's5a';
  s.drafts.pattern.observed = [...patternRegions.cassiopeia.stars.slice(0, 3), ...patternRegions.dipper.stars.slice(0, 3)];
  s.drafts.pattern.polaris = { pointers: ['Merak', 'Dubhe'], found: true };
  s.drafts.pattern.shapes = { cassiopeia: '', dipper: '별들이 국자 모양으로 놓여 있어요.' };
  assert.equal(firstReady(s, 5), true);
  const toUpper = getStageAction(s, 2);
  assert.equal(toUpper.action, 'activity-round-0');
  assert.equal(getStageAction(s, 0).disabled, true);
  assert.match(getStageAction(s, 0).reason, /모양/);
  s.drafts.pattern.shapes.cassiopeia = '별들이 지그재그로 꺾여 놓여 있어요.';
  assert.equal(getStageAction(s, 2).action, 'next');
  // 별 잇기를 이미 시작한 저장은 다시 잠그지 않는다.
  const started = freshState(); Object.assign(started, { scene: 's5a' });
  Object.assign(started.drafts.pattern, { observed: s.drafts.pattern.observed, polaris: s.drafts.pattern.polaris, shapes: { cassiopeia: '', dipper: '' } });
  started.drafts.pattern.cases.cassiopeia.original = [['a', 'b']];
  assert.equal(getStageAction(started, 2).disabled, false);
});

test('1b는 더 밝은 쪽을 「더 어두웠어요」로 고르면 기록하지 않는다(가까운 두 곳은 「비슷해요」도 맞다)', () => {
  const ok = (a, b) => moonSurfaceChoices([a, b])[0].options.filter(o => o.ok).map(o => o.id);
  const dark = { x: 26, y: 27 }, mid = { x: 67, y: 29 }, light = { x: 69, y: 65 }, near = { x: 32, y: 68 };
  assert.deepEqual(ok(dark, mid), ['first', 'similar']);
  assert.deepEqual(ok(mid, dark), ['second', 'similar']);
  assert.deepEqual(ok(dark, light), ['first']);
  assert.deepEqual(ok(near, mid), ['similar']);
});

test('2a는 여섯 날을 다 담은 뒤 달라진 모습을 고르면 열리고, 2b를 시작한 옛 저장은 다시 묻지 않는다', () => {
  const s = freshState(); s.scene = 's2a'; s.drafts.phases.captures = [3, 7, 10, 17, 21, 25];
  s.drafts.phases.cloudy = [13]; // 12-22: 날짜 길의 흐린 날(13일째)을 관측 못함으로 적은 뒤에 달라진 모습을 묻는다
  assert.equal(changeNotePending(s), true);
  assert.equal(getStageAction(s, 0).disabled, true);
  assert.equal(compose(phaseChangeChoices(), { change: 'grow' }), '');
  s.drafts.phases.changeNote = compose(phaseChangeChoices(), { change: 'wax-wane' });
  assert.equal(getStageAction(s, 0).disabled, false);
  assert.equal(restore(JSON.parse(JSON.stringify(s))).drafts.phases.changeNote, s.drafts.phases.changeNote);
  const old = freshState(); old.scene = 's2a'; old.drafts.phases.captures = [3, 7, 10, 17, 21, 25];
  delete old.drafts.phases.changeNote; old.drafts.phases.predictions[14].revealed = true;
  const back = restore(JSON.parse(JSON.stringify(old)));
  assert.equal(back.drafts.phases.changeNote, '');
  assert.equal(changeNotePending(back), false);
});

test('태양에는 「태양빛을 받아」라는 말을 붙이지 않는다(4b 근거 보기, 4a 태양이 든 무리)', () => {
  for (const body of bodies) {
    const labels = reasonsFor(body);
    assert.deepEqual(labels.map(([id]) => id), ['own', 'reflect', 'bright', 'color'], body.id);
    assert.equal(labels.some(([, text]) => text.includes('태양빛')), body.id !== 'sun', body.id);
  }
  const [lit, dim] = lightChoices();
  assert.ok(lit.options.every(option => !option.text.includes('태양빛')));
  assert.ok(dim.options.find(option => option.ok).text.includes('태양빛'));
});
