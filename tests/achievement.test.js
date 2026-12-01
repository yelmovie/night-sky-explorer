import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore, track } from '../src/state.js';
import { standardLevels, noteHelp, startActivity, achievementMarkup, printSheet } from '../src/achievement.js';
import { completedState } from '../scripts/shot-fixture.mjs';

// 나의 성취 기록(2026-12-01): 저장은 활동별 tries·help만, 성취기준 단계는 계산한다.
const level = (s, code) => standardLevels(s).find(row => row.code === code).level;

test('새 기록: 기록 칸이 비어 있고 세 성취기준 모두 아직 도전 중', () => {
  const s = freshState();
  assert.deepEqual(s.achievement, {});
  assert.deepEqual(standardLevels(s).map(row => row.level), ['trying', 'trying', 'trying']);
});

test('틀린 횟수와 도움 단계는 지금 하는 활동에만 쌓이고, 마친 활동에는 더 쌓이지 않는다', () => {
  const s = freshState(); s.scene = 's1a'; startActivity(s);
  track(s, 'retries'); track(s, 'retries'); noteHelp(s, 2); noteHelp(s, 1);
  assert.deepEqual(s.achievement.s1a, { tries: 2, help: 2 });
  s.scene = 'map'; track(s, 'retries'); noteHelp(s, 3);
  assert.deepEqual(s.achievement.s1a, { tries: 2, help: 2 });
  const done = completedState(1); done.achievement = { s1a: { tries: 0, help: 0 } }; done.scene = 's1a';
  track(done, 'retries'); noteHelp(done, 3);
  assert.deepEqual(done.achievement.s1a, { tries: 0, help: 0 });
});

test('단계 규칙: 2단계 이하 도움 → 혼자, 3단계 도움 → 도움받아, 기록 없는 옛 완료 → 해냈어요', () => {
  const s = completedState(5);
  for (const id of ['s1a', 's1b', 's2a', 's2b', 's3a', 's3b', 's4a', 's4b', 's5a', 's5b']) s.achievement[id] = { tries: 1, help: 2 };
  assert.equal(level(s, '[4과13-01]'), 'self');
  s.achievement.s2b.help = 3;
  assert.equal(level(s, '[4과13-01]'), 'helped');
  delete s.achievement.s3a;
  assert.equal(level(s, '[4과13-02]'), 'done');
  assert.equal(level(s, '[4과13-03]'), 'self');
});

test('옛 저장(기록 칸 없음)과 깨진 값도 열리고, 지어낸 「도움받아」는 없다', () => {
  const old = JSON.parse(JSON.stringify(completedState(3))); delete old.achievement;
  const s = restore(old);
  assert.deepEqual(s.achievement, {});
  assert.deepEqual(standardLevels(s).map(row => row.level), ['done', 'done', 'trying']);
  const bad = restore({ ...JSON.parse(JSON.stringify(freshState())), achievement: { s1a: { tries: -4, help: 9 }, s9z: { tries: 1 }, s2a: 'x' } });
  assert.deepEqual(bad.achievement, { s1a: { tries: 0, help: 3 } });
});

test('화면 칸과 교사용 한 장: 쉬운 말 세 줄, 이름은 담지 않는다', () => {
  const s = completedState(1); s.name = '김별빛';
  const html = achievementMarkup(s);
  assert.equal((html.match(/class="achv-row/g) || []).length, 3);
  assert.match(html, /해냈어요|아직 도전 중/);
  assert.doesNotMatch(printSheet(s), /김별빛/);
});

test('먼저 예상(guesses): 새 키만 더하고, 옛 저장·깨진 값도 열린다', async () => {
  const { stageGuesses } = await import('../src/progression.js');
  assert.deepEqual(Object.keys(stageGuesses), ['1', '3', '5']);
  for (const guess of Object.values(stageGuesses)) assert.equal(guess.options.length, 2);
  assert.deepEqual(freshState().guesses, {});
  const old = JSON.parse(JSON.stringify(freshState())); delete old.guesses;
  assert.deepEqual(restore(old).guesses, {});
  assert.deepEqual(restore({ ...old, guesses: { 1: 0, 2: 1, 3: 7, 5: 1 } }).guesses, { 1: 0, 5: 1 });
});

test('1a는 사진 두 장을 담아도 비교 문장을 고르기 전까지는 기록이 쌓인다', () => {
  const s = freshState(); s.scene = 's1a'; s.drafts.moon.photos = [1.5, 2].map(zoom => ({ x: 0, y: 0, zoom, focus: 72 }));
  startActivity(s); track(s, 'retries'); noteHelp(s, 1);
  assert.deepEqual(s.achievement.s1a, { tries: 1, help: 1 });
});
