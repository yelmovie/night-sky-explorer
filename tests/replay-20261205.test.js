import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore, track, completeStage, canAccess } from '../src/state.js';
import { replaySandbox, replaySolo, startActivity, noteHelp, achievementMarkup } from '../src/achievement.js';
import { completedState } from '../scripts/shot-fixture.mjs';

// 다시 도전(F5, 2026-12-05): 끝낸 장을 복사본에서 처음부터 다시 하고, 도움 없이 마치면 별 하나. 원래 기록은 건드리지 않는다.
test('복사본은 그 장의 활동 자료·완료·기록만 비우고 원래 상태는 그대로 둔다', () => {
  const s = completedState(3); s.achievement.s2a = { tries: 4, help: 3 };
  const before = structuredClone(s), t = replaySandbox(s, 2);
  assert.deepEqual(s, before);
  assert.equal(t.evidence[2], undefined); assert.ok(t.evidence[1] && t.evidence[3]);
  assert.deepEqual(t.drafts.phases, freshState().drafts.phases);
  assert.equal(t.achievement.s2a, undefined);
  assert.ok(canAccess(t, 's2a'));
});

test('두 활동 모두 도움 없이 마치면 별, 한 번이라도 틀리거나 힌트를 쓰면 별 없음', () => {
  const t = replaySandbox(completedState(1), 1);
  t.scene = 's1a'; startActivity(t); t.scene = 's1b'; startActivity(t);
  assert.equal(replaySolo(t, 1), true);
  t.scene = 's1b'; track(t, 'retries'); noteHelp(t, 1);
  assert.equal(replaySolo(t, 1), false);
  assert.equal(replaySolo(replaySandbox(completedState(1), 1), 1), false); // 시작 기록이 없으면 별 없음
});

test('별은 저장·복원되고, 끝내지 않은 장이나 잘못된 값은 버린다', () => {
  const s = completedState(2); s.replayStars = { 1: true, 2: 'yes', 4: true };
  const r = restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(r.replayStars, { 1: true });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(completedState(1)))).replayStars, {}); // 옛 저장
  assert.match(achievementMarkup(r), /다시 도전 별 1\/5/);
});

test('다시 한 장을 마쳐도 처음 증거는 원래 상태에 남는다(보상 두 번 없음)', () => {
  const s = completedState(1), first = structuredClone(s.evidence[1]);
  const t = replaySandbox(s, 1); t.drafts.moon = structuredClone(first.data);
  assert.ok(completeStage(t, 1));
  assert.deepEqual(s.evidence[1], first);
});

// 배경음 통일 기준(2026-12-05): 옛 기본값 25%로 저장된 기록은 50%로 옮기고, 학생이 바꾼 값과 이미 옮긴 기록은 그대로 둔다.
test('배경음 기본값 옮기기: 옛 25% → 50%, 다른 값·옮긴 기록은 그대로', () => {
  const save = (bgmVolume, mix) => { const s = completedState(1); s.settings.bgmVolume = bgmVolume; if (mix) s.settings.mix = mix; else delete s.settings.mix; return restore(JSON.parse(JSON.stringify(s))).settings; };
  assert.equal(save(25).bgmVolume, 50);
  assert.equal(save(40).bgmVolume, 40);
  assert.equal(save(25, 1).bgmVolume, 25);
  assert.equal(save(25).mix, 1);
  assert.equal(freshState().settings.bgmVolume, 50);
});
