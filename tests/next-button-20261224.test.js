// 12-24: 잠긴 「다음」 단추도 또렷이 보이고 눌러 볼 수 있으며, 무엇을 하면 열리는지 말한다. 되풀이하던 「실제가 아니다」 안내는 설정에만 둔다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { freshState } from '../src/state.js';
import { getStageAction, getLearningGuide } from '../src/progression.js';
import { nextLabel } from '../src/ui.js';

const source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const scenes = [1, 2, 3, 4, 5].flatMap(number => [`s${number}a`, `s${number}b`]);
const at = scene => Object.assign(freshState(), { scene });

test('잠긴 단추에는 바로 다음에 갈 곳의 이름과 여는 방법이 있다', () => {
  const labels = {
    s1a: '달 표면 비교로', s1b: '다음 비교 카드로', s2a: '달 모양 예상으로', s2b: '24일째 예상으로', s3a: '태양계 만들기로',
    s3b: '연구 기록 완성', s4a: '별·행성 나누기로', s4b: '연구 기록 완성', s5a: '아래쪽 별 무리로', s5b: '아래쪽 별 패턴으로',
  };
  for (const scene of scenes) {
    const next = getStageAction(at(scene), 0);
    assert.equal(next.disabled, true, scene);
    assert.equal(next.label, labels[scene], scene);
  }
  assert.equal(getStageAction(at('s2b'), 1).label, '14일째 예상으로');
  for (const scene of scenes) for (const round of [0, 1, 2]) {
    const next = getStageAction(at(scene), round);
    if (next.disabled) assert.match(next.reason, /열려요\.$/, `${scene} ${round}`);
  }
});

test('2b를 마치면 달빛 길로 이어지고, 잠겨 있을 때도 그 이름을 보여 준다', () => {
  const s = at('s2b');
  s.drafts.phases.predictions[14] = { ...s.drafts.phases.predictions[14], original: { amount: 90, side: 'right' }, revealed: true, overlay: true, reflection: '비슷했어요.' };
  const next = getStageAction(s, 1);
  assert.deepEqual([next.label, next.disabled], ['달빛 길 달리기', true]);
  assert.notEqual(next.action, 'bonus-path', '잠긴 동안에는 달빛 길을 열지 않는다');
  s.bonus = { ...s.bonus, path: 'done' };
  assert.equal(getStageAction(s, 1).label, '연구 기록 완성');
});

test('2a: 몇 번 더 담으면 되는지, 어느 쪽 날이 빠졌는지 지금 기록으로 말한다', () => {
  const s = at('s2a'), reason = days => { s.drafts.phases.captures = days; return getStageAction(s, 0).reason; };
  assert.equal(reason([]), '달을 6번 더 담으면 열려요.');
  assert.equal(reason([15, 29]), '달을 4번 더 담으면 열려요.');
  assert.equal(reason([0, 1, 2, 4, 5, 6]), '15일째 뒤의 날도 담으면 열려요.');
  assert.equal(reason([15, 16, 18, 19, 20, 22]), '15일째 앞의 날도 담으면 열려요.');
  s.drafts.phases.captures = [15, 29];
  assert.equal(getLearningGuide(s, { round: 0 }).text, '3일째를 눌러 달을 담아요.', '어느 날을 누를지 제목이 말한다');
  assert.match(source('moon-stages.js'), /class="flow-progress">담은 달 \$\{Math\.min\(days\.length, 6\)\}\/6</, '담은 수가 기록 띠와 함께 바뀐다');
});

test('잠긴 단추는 꺼 두지 않고 눌러 볼 수 있다', () => {
  const strip = html => html.replace(/<[^>]+>/g, '');
  for (const disabled of [true, false]) assert.equal(strip(nextLabel({ label: '달 표면 비교로', disabled })), '달 표면 비교로', '글자는 그대로다');
  assert.notEqual(nextLabel({ label: '가', disabled: true }), nextLabel({ label: '가', disabled: false }));
  assert.match(source('learning.js'), /id="stage-next" aria-disabled="\$\{next\.disabled\}"/);
  assert.doesNotMatch(source('application.js'), /nextButton\.disabled/);
  assert.match(source('application.js'), /getAttribute\('aria-disabled'\) === 'true' \? tellLock\(\) : action\(/);
});

test('4b는 까닭을 고르기 전에도 나눈 천체를 센다', () => {
  assert.match(source('space-stages.js'), /나눈 천체 \$\{bodies\.length - left\.length\}\/8/);
});

test('「실제가 아니다」·「학습 모형」 안내는 설정에만 있다', () => {
  const settings = new Set(['settingsContent.js', 'curriculum.js']); // 설정 창의 학생·교사 안내
  for (const name of readdirSync(new URL('../src/', import.meta.url)).filter(name => name.endsWith('.js') && !name.startsWith('._') && !settings.has(name))) {
    const lines = source(name).split('\n').filter(line => !/^\s*(\/\/|\*)/.test(line) && !line.includes('data-science-settings'));
    assert.deepEqual(lines.filter(line => /실제 [^'"`<]*(아니|달라)|학습용 (모형|날짜)|날짜는 연습용|· 학습 모형|거리는 모형/.test(line)).map(line => line.trim().slice(0, 120)), [], name);
  }
  assert.match(source('settingsContent.js'), /달은 우리나라에서 본 모습이고, 날짜는 연습용이라 실제 달력과 달라요/);
  assert.match(source('space-stages.js'), /<p class="model-note">태양을 직접 보지 않아요<\/p>/, '4a 안전 안내는 남긴다');
});
