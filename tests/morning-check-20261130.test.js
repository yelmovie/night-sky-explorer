// 2026-11-30 아침 점검: 배율 비교 질문, 관찰 조건에 맞는 달 방향 판정, 두 날 비교(+1), 지도 표시 구분.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore, canAccess, firstReady } from '../src/state.js';
import { getStageAction, getLearningGuide, zoomNotePending } from '../src/progression.js';
import { zoomChoices, phaseChoices, dayCompareChoices, composeReflection } from '../src/reflection-chips.js';
import { worldMarkup } from '../src/world.js';

const photo = zoom => ({ x: 0, y: 0, zoom, focus: 72 });
const twoPhotos = () => { const s = freshState(); s.scene = 's1a'; s.drafts.moon.photos = [photo(1.5), photo(2.2)]; return s; };

test('두 배율 사진을 담으면 달 자체의 크기와 커 보이는 모습을 구분하는 문장을 골라야 다음 활동이 열린다', () => {
  const s = twoPhotos();
  assert.equal(firstReady(s, 1), true);
  assert.equal(zoomNotePending(s), true);
  assert.equal(getStageAction(s, 1).disabled, true);
  assert.match(getStageAction(s, 1).reason, /두 사진/);
  assert.equal(getLearningGuide(s, { round: 1 }).target, '.reflection-choices');
  assert.equal(composeReflection(zoomChoices(), { zoom: 'grow' }), '');
  s.drafts.moon.zoomNote = composeReflection(zoomChoices(), { zoom: 'look' });
  assert.ok(s.drafts.moon.zoomNote.includes('그대로'));
  assert.deepEqual(getStageAction(s, 1), { label: '달 표면 비교로', action: 'next', disabled: false });
  assert.equal(restore(JSON.parse(JSON.stringify(s))).drafts.moon.zoomNote, s.drafts.moon.zoomNote);
});

test('질문이 생기기 전에 저장한 진행은 다시 잠기지 않는다', () => {
  const started = twoPhotos();
  // 저장 판정(firstReady·canAccess)은 그대로라 새로고침해도 표면 비교 화면에 남는다.
  assert.equal(canAccess(started, 's1b'), true);
  started.drafts.moon.comparisons[0].spots = [{ x: 26, y: 27 }];
  assert.equal(zoomNotePending(started), false);
  assert.equal(getStageAction(started, 0).disabled, false);
  const done = twoPhotos();
  done.evidence[1] = { data: {}, date: new Date().toISOString(), schemaVersion: 2 };
  assert.equal(zoomNotePending(done), false);
  assert.equal(zoomNotePending(freshState()), false);
});

test('거의 보름인 14일째는 그림에서 가릴 수 없는 밝은 쪽 방향을 묻지 않고, 24일째는 묻는다', () => {
  assert.deepEqual(phaseChoices(14, { amount: 95, side: 'left' }).map(group => group.key), ['size']);
  assert.ok(composeReflection(phaseChoices(14, { amount: 95, side: 'left' }), { size: 'similar' }));
  assert.deepEqual(phaseChoices(24, { amount: 40, side: 'left' }).map(group => group.key), ['size', 'side']);
  assert.equal(composeReflection(phaseChoices(24, { amount: 40, side: 'left' }), { size: 'similar' }), '');
});

test('두 날 비교는 같은 점과 달라진 점을 하나씩, 고른 두 그림의 값으로 판정한다', () => {
  const pick = (days, same, changed) => composeReflection(dayCompareChoices(days), { same, changed });
  // 3·10일째: 둘 다 오른쪽이 밝고 크기만 다르다.
  assert.ok(pick([3, 10], 'moon', 'size'));
  assert.equal(pick([3, 10], 'moon', 'side'), '');
  assert.equal(pick([3, 10], 'shape', 'size'), '');
  assert.equal(pick([3, 10], 'moon', 'moon'), '', '달 자체의 크기가 달라졌다는 문장은 언제나 틀리다');
  assert.equal(composeReflection(dayCompareChoices([3, 10]), { same: 'moon' }), '', '하나씩 모두 골라야 남는다');
  // 7·21일째: 밝은 쪽이 반대다. 순서를 바꿔 골라도 같다.
  assert.ok(pick([7, 21], 'moon', 'side'));
  assert.equal(pick([21, 7], 'moon', 'side'), pick([7, 21], 'moon', 'side'));
  // 14·15일째: 거의 같은 보름달이라 달라진 점으로 남길 것이 없다(더 떨어진 날을 고르라는 힌트).
  for (const changed of ['size', 'side', 'moon']) assert.equal(pick([14, 15], 'moon', changed), '');
  assert.match(dayCompareChoices([14, 15])[1].options[0].hint, /더 떨어진/);
});

test('두 날 비교 기록은 담아 둔 서로 다른 두 날일 때만 복구되고 완료 조건을 바꾸지 않는다', () => {
  const s = freshState();
  s.drafts.phases.captures = [3, 10];
  s.drafts.phases.compare = { days: [3, 10, 99], note: '두 날 모두 같은 둥근 달이에요. 밝은 부분의 크기가 달라졌어요.' };
  const kept = restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(kept.drafts.phases.compare, { days: [3, 10], note: s.drafts.phases.compare.note });
  s.drafts.phases.compare.days = [3, 5];
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))).drafts.phases.compare, { days: [3], note: '' });
  const old = JSON.parse(JSON.stringify(freshState()));
  delete old.drafts.phases.compare; delete old.drafts.moon.zoomNote;
  assert.deepEqual(restore(old).drafts.phases.compare, { days: [], note: '' });
  assert.equal(restore(old).drafts.moon.zoomNote, '');
  assert.equal(firstReady(kept, 2), false);
});

test('지도는 금빛 선이 실제 별자리가 아님을 밝히고 메달을 별이라고 부르지 않는다', () => {
  const markup = worldMarkup(freshState());
  assert.ok(markup.includes('class="sky-note"') && markup.includes('실제 별자리가 아니에요'));
  assert.ok(!markup.includes('별 모양 점'));
});
