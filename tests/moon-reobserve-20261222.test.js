// 12-22: 흐린 날은 「관측 못함」으로 적기, 인증서 뒤 「달 다시 관측」에서도 처음 기록 보존, 위상 원인은 묻지 않기.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore, completeStage, clone } from '../src/state.js';
import { cloudyDays, isCloudy, discoveryProgress, discoveryRoute } from '../src/discovery-route.js';
import { recordPhase, recordCloudy } from '../src/learning-flow.js';
import { cloudPending, cloudAsking, changeNotePending, getStageAction, getLearningGuide, stageNext } from '../src/progression.js';
import { moonRecordStrip } from '../src/observation-records.js';
import { cloudChoices, phaseChangeChoices, phaseChoices, dayCompareChoices } from '../src/reflection-chips.js';
import { hints } from '../src/companion.js';
import { learningUI } from '../src/learning-ui.js';
import { voiceForText } from '../src/voice-lines.js';
import { readFileSync } from 'node:fs';

const at = (scene, edit = () => {}) => { const s = freshState(); s.scene = scene; edit(s); return s; };

test('날짜 길은 10일째 다음에 흐린 날(13일째)을 지난다. 옛 호출(달만 세기)은 그대로다', () => {
  assert.deepEqual(cloudyDays, [13, 27]);
  assert.equal(discoveryProgress([3, 7, 10]).next, 17, '흐린 날 기록을 넘기지 않으면 예전처럼 달만 센다');
  assert.equal(discoveryProgress([3, 7, 10], []).next, 13);
  assert.equal(discoveryProgress([3, 7, 10], [13]).next, 17);
  assert.equal(discoveryProgress([3, 7, 10, 13], []).next, 17, '13일째를 달 그림으로 담아 둔 옛 저장은 그 기록을 그대로 쓴다');
  assert.match(discoveryRoute([3, 7, 10], 13, [13]), /13일째 · 관측 못함으로 기록/);
});

test('흐린 날은 달 그림을 담지 않고 관측 못함으로만 적는다', () => {
  const p = freshState().drafts.phases;
  assert.equal(isCloudy(p, 13), true);
  assert.equal(isCloudy(p, 10), false);
  assert.equal(recordCloudy(p, 10), false, '맑은 날은 관측 못함으로 적지 않는다');
  assert.equal(recordCloudy(p, 13), true);
  assert.equal(recordCloudy(p, 13), false, '연타해도 한 번만 적힌다');
  assert.deepEqual(p.cloudy, [13]);
  assert.deepEqual(p.captures, [], '보지 못한 날의 달 그림은 생기지 않는다');
  assert.equal(recordPhase(p, 13), false, '흐린 날은 달 그림으로 담을 수 없다');
  assert.deepEqual(p.captures, []);
});

test('저장: 흐린 날 기록이 남고, 옛 저장은 빈 값으로 열리며 옛 달 그림은 그대로다', () => {
  const s = freshState(); s.started = true;
  s.drafts.phases.captures = [3, 7, 10]; s.drafts.phases.cloudy = [13, 13, 5, 'x', 99];
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))).drafts.phases.cloudy, [13]);
  const old = JSON.parse(JSON.stringify(s)); delete old.drafts.phases.cloudy; old.drafts.phases.captures = [3, 13];
  const opened = restore(old);
  assert.deepEqual(opened.drafts.phases.cloudy, []);
  assert.deepEqual(opened.drafts.phases.captures, [3, 13], '13일째를 달 그림으로 담아 둔 옛 기록을 지우지 않는다');
  assert.equal(isCloudy(opened.drafts.phases, 13), false);
});

test('2a 흐름: 10일째 다음에 흐린 날을 만나고, 관측 못함으로 적어야 다음 날짜로 간다', () => {
  const s = at('s2a', state => { state.drafts.phases.captures = [3, 7, 10]; state.drafts.phases.day = 10; });
  assert.equal(getLearningGuide(s, { round: 0 }).target, '[data-learning="seek-day-13"]');
  s.drafts.phases.day = 13;
  assert.equal(cloudAsking(s.drafts.phases), true);
  const guide = getLearningGuide(s, { round: 0 });
  assert.equal(guide.target, '.reflection-choices');
  assert.match(guide.text, /관측일지/); assert.doesNotMatch(guide.text, /관측 못함/); // 제목은 묻기만 하고, 구름 이야기는 고르기 칸 머리말이 한다
  assert.match(cloudChoices()[0].title, /구름/);
  assert.ok(hints(s).every(text => text.includes('구름') || text.includes('보지 못')), '힌트는 흐린 날을 다룬다');
  assert.ok(hints(s).every(text => !text.includes('관측 못함')), '힌트가 답(관측 못함)을 먼저 말하지 않는다');
  recordCloudy(s.drafts.phases, 13);
  assert.equal(cloudAsking(s.drafts.phases), false);
  assert.equal(getLearningGuide(s, { round: 0 }).target, '[data-learning="seek-day-17"]');
});

test('여섯 날을 담아도 흐린 날을 적기 전에는 다음으로 넘어가지 않는다(새 저장만)', () => {
  const s = at('s2a', state => { state.drafts.phases.captures = [3, 7, 10, 17, 21, 25]; });
  assert.equal(cloudPending(s), true);
  assert.equal(changeNotePending(s), false, '흐린 날 기록이 먼저다');
  const next = getStageAction(s, 0);
  assert.equal(next.disabled, true);
  assert.match(next.reason, /흐린 날/);
  assert.equal(getLearningGuide(s, { round: 0 }).target, '[data-learning="seek-day-13"]');
  recordCloudy(s.drafts.phases, 13);
  assert.equal(cloudPending(s), false);
  assert.equal(changeNotePending(s), true);
});

test('옛 저장: 이미 2a를 지난 기록에는 흐린 날을 다시 묻지 않는다', () => {
  const six = [3, 7, 10, 17, 21, 25];
  const noted = at('s2a', state => { state.drafts.phases.captures = six; state.drafts.phases.changeNote = '밝은 부분이 커졌다가 작아졌어요.'; });
  assert.equal(cloudPending(noted), false);
  assert.equal(getStageAction(noted, 0).disabled, false);
  const predicted = at('s2a', state => { state.drafts.phases.captures = six; state.drafts.phases.predictions[14].revealed = true; });
  assert.equal(cloudPending(predicted), false);
  const done = at('s2a', state => { state.drafts.phases.captures = six; state.evidence[2] = { data: {}, date: new Date().toISOString(), schemaVersion: 2 }; });
  assert.equal(cloudPending(done), false);
  const both = at('s2a', state => { state.drafts.phases.captures = [3, 7, 10, 13, 17, 21, 25, 27]; });
  assert.equal(cloudPending(both), false, '흐린 날을 모두 달 그림으로 담아 둔 옛 저장은 막지 않는다');
});

test('흐린 날 질문: 관측 못함만 맞고, 지어 그리기와 「달이 없어졌다」는 돌려보낸다', () => {
  const [group] = cloudChoices();
  assert.deepEqual(group.options.filter(option => option.ok).map(option => option.id), ['none']);
  assert.match(group.options.find(option => option.ok).text, /관측 못함/);
  for (const option of group.options.filter(item => !item.ok)) assert.ok(option.hint.length > 5, option.id);
});

test('달 다시 관측: 처음 완성한 기록(evidence)은 다시 관측해도 바뀌지 않는다', () => {
  const s = freshState(); s.started = true; s.scene = 's2a';
  s.drafts.phases.captures = [3, 7, 10, 17, 21, 25]; s.drafts.phases.cloudy = [13];
  for (const day of [14, 24]) Object.assign(s.drafts.phases.predictions[day], { original: { amount: 90, side: 'right' }, revealed: true, overlay: true, reflection: '밝은 부분의 크기가 예상과 비슷했어요.' });
  assert.equal(completeStage(s, 2), true);
  const first = clone(s.evidence[2]);
  assert.deepEqual(first.data.cloudy, [13], '처음 기록에 관측 못함도 함께 남는다');
  assert.equal(recordPhase(s.drafts.phases, 5), true);
  assert.equal(recordCloudy(s.drafts.phases, 27), true);
  assert.equal(completeStage(s, 2), true);
  assert.deepEqual(s.evidence[2], first);
  const reopened = restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(reopened.evidence[2].data.captures, first.data.captures);
  assert.deepEqual(reopened.evidence[2].data.cloudy, [13]);
  assert.deepEqual(reopened.drafts.phases.captures, [3, 7, 10, 17, 21, 25, 5], '다시 관측한 날은 지금 기록에 더해진다');
  assert.deepEqual(reopened.drafts.phases.cloudy, [13, 27]);
});

test('달 단계는 위상이 바뀌는 원인을 묻거나 외우게 하지 않는다', () => {
  const cause = /까닭|원인|때문|공전|그림자|왜\s/;
  const texts = [
    ...[cloudChoices(), phaseChangeChoices(), phaseChoices(14, { amount: 50, side: 'right' }), phaseChoices(24, { amount: 50, side: 'left' }), dayCompareChoices([3, 17])]
      .flat().flatMap(group => [group.title, ...group.options.flatMap(option => [option.text, option.label || '', option.hint || ''])]),
    ...['s2a', 's2b'].flatMap(scene => hints(at(scene))),
    readFileSync(new URL('../src/settingsContent.js', import.meta.url), 'utf8').split('\n').find(line => line.includes('달의 모양 변화를 기록')),
  ];
  for (const text of texts) assert.doesNotMatch(text, cause, text);
});

test('달 다시 관측 화면: 다음 단추는 인증서로 돌아가고, 흐린 날 → 두 날 비교 차례로 안내한다', () => {
  const s = at('s2a', state => { state.drafts.phases.captures = [3, 7, 10, 17, 21, 25]; state.drafts.phases.changeNote = '밝은 부분이 커졌다가 작아졌어요.'; state.evidence[2] = { data: {}, date: new Date().toISOString(), schemaVersion: 2 }; });
  assert.equal(stageNext(s, { round: 0 }).action, 'next', '평소 2a는 그대로다');
  const ui = { round: 0, moonAgain: true };
  assert.deepEqual(stageNext(s, ui), { label: '인증서로 돌아가기', action: 'results', disabled: false });
  assert.equal(getLearningGuide(s, ui).target, '[data-learning="seek-day-13"]');
  s.drafts.phases.day = 13;
  assert.equal(getLearningGuide(s, ui).target, '.reflection-choices');
  recordCloudy(s.drafts.phases, 13);
  assert.equal(getLearningGuide(s, ui).target, '#phase-compare');
  s.drafts.phases.day = 27;
  assert.equal(getLearningGuide(s, ui).target, '#capture-phase', '두 번째 흐린 날은 기록 단추로 바로 적는다');
  learningUI.moonAgain = true;
  try { assert.match(hints(s)[0], /인증서로 돌아가요/, '힌트도 다음 활동이 아니라 인증서로 돌아간다고 말한다'); } finally { learningUI.moonAgain = false; }
  assert.doesNotMatch(hints(s)[0], /인증서/);
  s.scene = 's2b';
  assert.equal(stageNext(s, ui).action, getStageAction(s, 0).action, '다른 화면의 다음 단추는 바꾸지 않는다');
});

test('기록 띠: 관측 못한 날은 날짜 차례에 구름 칸으로 끼워 보여 준다', () => {
  const strip = moonRecordStrip([3, 17, 10], [13]);
  const order = [...strip.matchAll(/(\d+)일째/g)].map(match => +match[1]);
  assert.deepEqual(order, [3, 10, 13, 17]);
  assert.match(strip, /13일째<b>관측 못함<\/b>/);
  assert.equal(strip.match(/cloud-mark/g).length, 1);
  assert.doesNotMatch(moonRecordStrip([3, 10]), /관측 못함/, '흐린 날 기록이 없는 옛 기록은 그대로 보인다');
});

test('흐린 날 힌트 세 단계와 달 다시 관측 안내에는 루미 음성이 붙는다', () => {
  const cloudy = at('s2a', s => { s.drafts.phases.captures = [3, 7, 10]; s.drafts.phases.day = 13; });
  assert.deepEqual(hints(cloudy).map(text => voiceForText(text)?.id), ['task-s2a-cloud', 'hint-s2a-cloud', 'hint-s2a-cloud-2']);
  learningUI.moonAgain = true;
  try { assert.equal(voiceForText(hints(at('s2a'))[0])?.id, 'task-s2a-again'); } finally { learningUI.moonAgain = false; }
});
