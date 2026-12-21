import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, firstReady, stageReady } from '../src/state.js';
import { bodies, patternRegions, planets, solarOrder } from '../src/data.js';
import { getStageAction } from '../src/progression.js';

const comparison = () => ({ spots: [{ x: 25, y: 25 }, { x: 70, y: 35 }], observation: '밝은 곳과 어두운 곳이 보여요.' });
const prediction = () => ({ amount: 40, side: 'right', original: { amount: 40, side: 'right' }, revealed: true, overlay: true, reflection: '밝은 부분이 달라졌어요.' });

test('완료한 비교 카드에서 아직 쓰지 않은 카드로 안내하고 학습 기록은 변경하지 않는다', () => {
  const state = freshState();
  state.scene = 's1b';
  assert.equal(getStageAction(state, 0).disabled, true);
  state.drafts.moon.comparisons[0] = comparison();
  const before = structuredClone(state);
  assert.deepEqual(getStageAction(state, 0), { label: '다음 비교 카드로', action: 'activity-round-1', disabled: false, round: 1 });
  assert.equal(getStageAction(state, 1).disabled, true);
  assert.deepEqual(state, before);
  assert.equal(stageReady(state, 1), false);
});

test('두 번째 활동부터 해도 미완료 첫 활동으로 안내한다', () => {
  const state = freshState();
  state.scene = 's2b';
  state.drafts.phases.predictions[24] = prediction();
  assert.equal(getStageAction(state, 1).round, 0);
  state.drafts.phases.predictions[24].overlay = false;
  assert.equal(getStageAction(state, 1).disabled, true);
  state.drafts.phases.predictions[24] = prediction();
  state.drafts.phases.predictions[14] = prediction();
  // 비교 두 개만으로 앞 단계의 여섯 관찰 기록을 생략할 수 없다.
  assert.equal(getStageAction(state, 1).disabled, true);
  state.drafts.phases.captures = [3, 7, 10, 17, 21, 25];
  // 3차(12-22): 예상·비교를 마치면 달빛 길을 먼저 달리고, 다 지나면 기록 완성이 열린다.
  assert.equal(getStageAction(state, 1).action, 'bonus-path');
  state.bonus.path = 'done';
  assert.equal(getStageAction(state, 1).action, 'complete');
  assert.equal(getStageAction(state, 1).disabled, false);
});

test('핵심 조사와 순서가 맞아야 완료되고 선택 탐구에서 순서 활동으로 돌아갈 수 있다', () => {
  const state = freshState();
  state.scene = 's3b';
  state.drafts.planets.order = [...solarOrder];
  assert.equal(getStageAction(state, 0).disabled, true);
  state.drafts.planets.groups = Object.fromEntries(planets.map(planet => [planet.id, planet.group]));
  assert.equal(getStageAction(state, 0).disabled, true);
  for (const planet of planets) state.drafts.planets.records[planet.id] = { feature: planet.feature, candidate: planet.id };
  assert.equal(getStageAction(state, 0).action, 'complete');
  assert.equal(getStageAction(state, 0).disabled, false);
  state.drafts.planets.order[1] = 'venus';
  assert.equal(getStageAction(state, 1).round, 0);
});

test('천체 자료 여덟 개를 한 화면에서 모두 읽어야 다음 활동으로 안내한다', () => {
  const state = freshState();
  state.scene = 's4a';
  state.drafts.classification.viewed = bodies.slice(4).map(body => body.id);
  assert.equal(getStageAction(state, 1).round, undefined);
  assert.equal(getStageAction(state, 1).disabled, true);
  state.drafts.classification.lightTrial = { prediction: 'darker', observations: ['covered', 'uncovered'], blocked: false };
  state.drafts.classification.viewed = bodies.map(body => body.id);
  assert.equal(getStageAction(state, 1).disabled, true);
  state.drafts.classification.lightTrial.conclusion = '고른 문장';
  assert.equal(getStageAction(state, 1).action, 'next');
  assert.equal(getStageAction(state, 1).disabled, false);
});

test('별 관찰은 세 별에서 구역 이동을 권하지만 기존 두 별과 네 별 완료도 유지한다', () => {
  const state = freshState();
  state.scene = 's5a';
  state.drafts.pattern.observed = patternRegions.cassiopeia.stars.slice(0, 3);
  // 2026-12-01: 살펴본 별 무리의 놓인 모양을 골라야 다음 무리를 권한다.
  assert.equal(getStageAction(state, 0).round, undefined);
  state.drafts.pattern.shapes = { cassiopeia: '별들이 지그재그로 꺾여 놓여 있어요.', dipper: '별들이 국자 모양으로 놓여 있어요.' };
  assert.equal(getStageAction(state, 0).round, 1);
  state.drafts.pattern.observed = [...patternRegions.cassiopeia.stars.slice(0, 2), ...patternRegions.dipper.stars.slice(0, 4)];
  // 2026-11-21: 여섯 별을 채우면 북극성 찾기(세 번째 묶음)로 안내하고, 찾은 뒤에 다음 활동이 열린다.
  assert.equal(firstReady(state, 5), false);
  assert.equal(getStageAction(state, 1).round, 2);
  state.drafts.pattern.polaris = { pointers: ['Merak', 'Dubhe'], found: true };
  assert.equal(firstReady(state, 5), true);
  assert.equal(getStageAction(state, 1).action, 'next');
  assert.equal(getStageAction(state, 1).disabled, false);
});

test('별 패턴은 원래 선, 현재 선, 비교와 설명을 모두 마쳐야 다른 패턴을 안내한다', () => {
  const state = freshState();
  state.scene = 's5b';
  const stars = patternRegions.cassiopeia.stars, lines = [[stars[0], stars[1]], [stars[1], stars[2]]];
  state.drafts.pattern.cases.cassiopeia = { lines, original: structuredClone(lines), compared: true, reflection: '기준과 연결 모양이 달라요.' };
  assert.equal(getStageAction(state, 0).round, 1);
  state.drafts.pattern.cases.cassiopeia.lines = [lines[0], [...lines[0]].reverse()];
  assert.equal(getStageAction(state, 0).disabled, true);
});

test('교사 해금은 미완료 활동의 완료 버튼을 열지 않는다', () => {
  const state = freshState();
  state.settings.adminUnlock = true;
  for (const scene of ['s1a', 's1b', 's2a', 's2b', 's3a', 's3b', 's4a', 's4b', 's5a', 's5b']) {
    state.scene = scene;
    assert.equal(getStageAction(state, 0).disabled, true, scene);
  }
  state.scene = 'map';
  assert.equal(getStageAction(state), null);
});

test('이미 2장 기록을 받은 옛 저장은 달빛 길 없이 그대로 완료된다', () => {
  const state = freshState();
  state.scene = 's2b';
  state.drafts.phases.predictions[14] = prediction(); state.drafts.phases.predictions[24] = prediction();
  state.drafts.phases.captures = [3, 7, 10, 17, 21, 25];
  state.evidence[2] = { data: {}, date: '', schemaVersion: 2, challengeAnswer: '' };
  assert.equal(getStageAction(state, 1).action, 'complete');
});
