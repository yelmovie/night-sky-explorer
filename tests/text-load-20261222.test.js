// 12-22 글자 양·소리 겹침 점검에서 고친 것: 같은 뜻 안내를 두 번 쓰지 않고, 같은 순간 효과음·대사를 겹쳐 내지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cloudChoices, phaseChangeChoices, choiceMarkup } from '../src/reflection-chips.js';

const source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('흐린 날 질문은 위 읽기 줄과 같은 뜻인 머리글을 화면에 쓰지 않는다(이름은 남긴다)', () => {
  const cloud = choiceMarkup(cloudChoices(), {}, '', { compact: true });
  assert.doesNotMatch(cloud, /<legend>/);
  assert.match(cloud, /<fieldset class="choice-row" aria-label="구름이 달을 가렸어요\.">/);
  assert.equal((cloud.match(/data-learning="pick-cloud-/g) || []).length, 3, '고를 문장 셋은 그대로');
  assert.match(choiceMarkup(phaseChangeChoices()), /<legend>[^<]+<\/legend>/, '다른 문항의 머리글은 그대로');
});

test('4a는 머리글과 같은 뜻의 예상 질문을 한 번 더 쓰지 않는다', () => {
  assert.doesNotMatch(source('space-stages.js'), /<p>가림판으로 태양빛을 막으면 금성은\?<\/p>/);
});

test('같은 순간에 효과음이나 대사를 겹쳐 내지 않는다', () => {
  const learning = source('learning.js');
  assert.match(learning, /writeCloudy\(d\.phases\.day,true\)/, '맞는 문장을 고르면 정답 차임만 난다');
  assert.match(learning, /function writeCloudy\(day,chimed=false\)\{if\(!recordCloudy\(d\.phases,day\)\)return;if\(!chimed\)sound\?\.play\('capture'\);/);
  assert.match(source('application.js'), /showConcept\(number, \(\) => \{ reward\(number\); narration\.stop\(\); \}, '완료 화면으로'\)/, '영상에서 돌아오면 보상 대사를 다시 틀지 않는다');
});

test('4b 근거 묻기: 제목이 어느 칸인지 말하고, 고르기 상자에는 같은 질문을 또 쓰지 않는다', async () => {
  const { freshState } = await import('../src/state.js');
  const { bodies } = await import('../src/data.js');
  const { getLearningGuide } = await import('../src/progression.js');
  const s = freshState(); s.scene = 's4b';
  s.drafts.classification.answers = Object.fromEntries(bodies.map(body => [body.id, { kind: body.kind }]));
  assert.equal(getLearningGuide(s, { round: 0 }).text, '별 칸의 천체들은 왜 밝게 보일까요?');
  for (const body of bodies.filter(body => body.kind === 'star')) s.drafts.classification.answers[body.id].reason = body.evidence;
  assert.equal(getLearningGuide(s, { round: 0 }).text, '행성 칸의 천체들은 왜 밝게 보일까요?');
  assert.doesNotMatch(source('space-stages.js'), /칸의 천체들은 왜 밝게 보일까요\?<\/p>/);
});
