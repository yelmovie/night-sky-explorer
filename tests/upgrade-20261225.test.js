import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bodies, labBodies } from '../src/data.js';
import { freshState, firstReady, stageReady, restore } from '../src/state.js';
import { getLearningGuide, getStageAction } from '../src/progression.js';
import { sortBody, sortFeedback, needsShield, bodyName } from '../src/learning-flow.js';
import { voiceForText } from '../src/voice-lines.js';

// 2026-12-25 고도화. 할 일: _shared/cross-analysis-prompts/13.md
const source = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
const saved = state => restore(JSON.parse(JSON.stringify(state)));
const mysteries = bodies.filter(body => body.mystery);
const tested = () => {
  const s = freshState(); s.scene = 's4b';
  s.drafts.classification.viewed = labBodies.map(body => body.id);
  s.drafts.classification.lightTrial = { prediction: 'darker', observations: ['covered', 'uncovered'], blocked: false, conclusion: '고른 문장' };
  return s;
};

test('4장: 가림판 실험은 여섯 천체, 분류판에는 처음 보는 빛 둘(별 하나·행성 하나)이 섞인다', () => {
  assert.equal(labBodies.length, 6);
  assert.deepEqual(mysteries.map(body => body.kind).sort(), ['planet', 'star']);
  assert.equal(firstReady(tested(), 4), true, '처음 보는 빛은 4a에서 보지 않아도 4b가 열린다');
  // 이름표는 칸에 들어간 뒤에만 나온다.
  for (const body of mysteries) {
    assert.equal(bodyName(body, {}), body.mystery);
    assert.doesNotMatch(body.mystery, new RegExp(`${body.name}|별|행성`));
    assert.equal(bodyName(body, { [body.id]: { kind: body.kind, reason: body.evidence } }), body.name);
  }
});

test('4b: 처음 보는 빛은 가림판에 놓아 본 뒤에야 칸에 넣을 수 있고, 본 것은 예전 저장 칸(viewed)에 남는다', () => {
  const s = tested(), c = s.drafts.classification, [body] = mysteries;
  assert.equal(needsShield(c, body), true);
  assert.equal(getLearningGuide(s, { round: 0, sortPick: body.id }).target, '.shield-spot');
  c.viewed.push(body.id);
  assert.equal(needsShield(saved(s).drafts.classification, body), false);
  assert.equal(getLearningGuide(s, { round: 0, sortPick: body.id }).target, '.sort-bins');
  for (const known of labBodies) assert.equal(needsShield({ viewed: [] }, known), false);
});

test('4b: 까닭을 따로 묻지 않는다. 여덟을 다 나누면 바로 끝나고 저장 모양은 예전과 같다', () => {
  const s = tested(), answers = s.drafts.classification.answers;
  for (const body of bodies) {
    assert.equal(stageReady(s, 4), false);
    assert.equal(sortBody(answers, body.id, body.kind === 'star' ? 'planet' : 'star').ok, false);
    assert.ok(!answers[body.id]?.kind, '틀린 칸은 아무것도 남기지 않는다');
    assert.equal(sortBody(answers, body.id, body.kind).ok, true);
    assert.deepEqual(answers[body.id], { kind: body.kind, reason: body.evidence });
  }
  assert.equal(stageReady(s, 4), true);
  assert.equal(getStageAction(s, 0).disabled, false);
  assert.doesNotMatch(source('space-stages.js') + source('learning.js'), /binreason/);
});

test('4b: 되묻는 말은 답도 규칙도 말하지 않고, 두 번째에는 가림판을 다시 끼워 보게 한다', () => {
  for (const body of bodies) {
    const wrong = body.kind === 'star' ? 'planet' : 'star';
    for (const misses of [1, 2, 3]) {
      const { text, tone } = sortFeedback(body, wrong, false, misses);
      assert.equal(tone, 'hint');
      assert.doesNotMatch(text, /별|행성|스스로|반사|빛나요|어두워/, `${body.name} ${misses}: ${text}`);
      if (body.mystery) assert.doesNotMatch(text, new RegExp(body.name));
      if (misses >= 2) assert.equal(text, '가림판을 다시 끼워 볼까요?');
    }
    assert.match(sortFeedback(body, body.kind, true).text, new RegExp(body.name), '맞힌 뒤에는 이름을 알려 준다');
  }
  assert.equal(voiceForText('가림판을 다시 끼워 볼까요?')?.id, 'retry-light');
  const s = tested(), ui = { round: 0, sortPick: 'venus', sortTest: { id: 'venus', ok: false }, misses: { sort: 2 } };
  assert.equal(getLearningGuide(s, ui).target, '.shield-spot');
  assert.equal(getLearningGuide(s, { ...ui, shieldTest: 'venus' }).target, '.sort-bins', '다시 가려 본 뒤에는 칸으로 돌아간다');
});

test('예전 저장: 까닭을 고르던 중에 멈춘 기록도 다시 묻지 않고 이어진다', () => {
  const s = tested();
  s.drafts.classification.viewed = bodies.map(body => body.id);
  s.drafts.classification.answers = Object.fromEntries(bodies.map(body => [body.id, { kind: body.kind, reason: '' }]));
  const back = saved(s);
  assert.equal(stageReady(back, 4), true);
  // 이름표가 틀린 천체는 여전히 다시 나눈다.
  s.drafts.classification.answers.venus = { kind: 'star', reason: 'bright' };
  assert.equal(stageReady(saved(s), 4), false);
});
