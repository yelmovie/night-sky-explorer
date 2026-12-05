// 나의 성취 기록(2026-12-01 120점 고도화). 저장은 활동마다 틀린 횟수(tries)와 가장 높이 쓴 도움 단계(help)뿐이고,
// 성취기준별 단계는 저장하지 않고 여기서 계산한다. 벌점·순위·실패 표시는 없다.
import { getStageAction } from './progression.js';
import { pageConcepts, standards, learningObjectives } from './curriculum.js';
import { esc } from './drawing.js';
import { chapters } from './data.js';
import { freshState, stageKeys } from './state.js';

export const activityIds = Object.keys(pageConcepts);
export const levelText = { self: '혼자 해냈어요', helped: '도움받아 해냈어요', done: '해냈어요', trying: '아직 도전 중' };
const isActivity = id => activityIds.includes(id);

// 첫 활동은 화면의 「다음 활동으로」가 열린 때(1a 비교 문장까지), 둘째 활동은 연구 기록을 완성한 때 마친 것으로 본다.
export function activityDone(s, id) {
  const n = Number(id[1]);
  return !!s.evidence[n] || (id.endsWith('a') && getStageAction({ ...s, scene: id })?.disabled === false);
}
// 아직 끝내지 않은 활동에 들어오면 빈 기록을 만든다(기록이 있어야 「혼자 해냈어요」를 말할 수 있다).
export function startActivity(s, id = s.scene) {
  if (isActivity(id) && !activityDone(s, id)) s.achievement[id] ??= { tries: 0, help: 0 };
}
export function noteTry(s, id = s.scene) {
  if (!isActivity(id) || activityDone(s, id)) return;
  const r = (s.achievement[id] ??= { tries: 0, help: 0 }); r.tries = Math.min(999, r.tries + 1);
}
export function noteHelp(s, step, id = s.scene) {
  if (!isActivity(id) || activityDone(s, id)) return;
  const r = (s.achievement[id] ??= { tries: 0, help: 0 }); r.help = Math.max(r.help, Math.min(3, step));
}
// 다시 도전(F5): 끝낸 장을 처음 상태로 다시 하는 연습용 복사본. 원래 기록은 부르는 쪽이 따로 보관했다가 되돌린다.
export function replaySandbox(s, n) {
  const t = structuredClone(s);
  t.drafts[stageKeys[n]] = freshState().drafts[stageKeys[n]];
  delete t.evidence[n];
  for (const id of [`s${n}a`, `s${n}b`]) delete t.achievement[id];
  return t;
}
// 두 활동 모두 틀린 도움(1~3단계)도 힌트 창도 쓰지 않고 마쳤는지.
export const replaySolo = (s, n) => [`s${n}a`, `s${n}b`].every(id => s.achievement[id] && !s.achievement[id].help);
export function normalizeAchievement(raw) {
  const out = {};
  for (const id of activityIds) {
    const r = raw?.[id]; if (!r || typeof r !== 'object') continue;
    const n = (v, max) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.round(+v))) : 0;
    out[id] = { tries: n(r.tries, 999), help: n(r.help, 3) };
  }
  return out;
}
// 성취기준 하나에 묶인 활동을 모아: 미완료 있음 → 아직 도전 중 / 3단계 도움을 쓴 활동 있음 → 도움받아 / 기록 없는 옛 완료 → 해냈어요 / 그 밖 → 혼자.
export function standardLevels(s) {
  return standards.map(([code, text]) => {
    const rows = activityIds.filter(id => pageConcepts[id].standard === code).map(id => ({ id, done: activityDone(s, id), record: s.achievement?.[id] || null }));
    const level = rows.some(r => !r.done) ? 'trying' : rows.some(r => r.record?.help > 2) ? 'helped' : rows.some(r => !r.record) ? 'done' : 'self';
    const goals = learningObjectives.filter(o => o.standardCodes.includes(code)).map(o => o.objective);
    return { code, text, goals, rows, level };
  });
}

// 화면: 연구 키트 안 「나의 성취 기록」. 상태는 그림(별) + 글로 함께 보인다(색만으로 구분하지 않음).
const activityName = id => chapters[Number(id[1]) - 1].steps[id.endsWith('a') ? 0 : 1];
const helpText = r => !r ? '기록 전에 마침' : r.help ? `${r.help}단계까지` : '안 씀';
export function achievementMarkup(s) {
  const rows = standardLevels(s);
  return `<section class="achv" aria-labelledby="achv-title"><h3 id="achv-title">나의 성취 기록</h3><ul class="achv-list">${rows.map(row => `<li class="achv-row is-${row.level}"><img class="achv-star" src="/assets/map-sky/${row.level === 'trying' ? 'star-off' : 'star-on'}.webp" alt="" width="44" height="44"/><div class="achv-text"><span class="achv-goal">${row.goals.map(esc).join(' ')}</span><span class="achv-code">${esc(row.code)} · ${row.rows.map(r => esc(activityName(r.id))).join(', ')}</span></div><strong class="achv-level">${levelText[row.level]}</strong></li>`).join('')}</ul>${replayLine(s)}<details class="achv-teacher"><summary>선생님용 요약 보기</summary>${teacherTable(s)}<button type="button" class="btn secondary" data-action="achv-print">이 요약 인쇄하기</button></details></section>`;
}
function replayLine(s) {
  const stars = Object.keys(s.replayStars || {}).length;
  return `<p class="achv-replay"><img src="/assets/map-sky/${stars ? 'star-on' : 'star-off'}.webp" alt="" width="28" height="28"/>다시 도전 별 ${stars}/5 · 끝낸 관측을 지도에서 다시 열고 도움 없이 마치면 별이 생겨요.</p>`;
}
export function teacherTable(s) {
  const levels = standardLevels(s);
  return `<table class="achv-table"><caption>활동별 기록 · 이 기기에만 저장되고 밖으로 보내지 않아요</caption><thead><tr><th scope="col">성취기준</th><th scope="col">활동</th><th scope="col">마침</th><th scope="col">틀린 횟수</th><th scope="col">도움</th><th scope="col">단계</th></tr></thead><tbody>${levels.map(row => row.rows.map((r, i) => `<tr>${i ? '' : `<th scope="row" rowspan="${row.rows.length}">${esc(row.code)}</th>`}<td>${esc(activityName(r.id))}</td><td>${r.done ? '마침' : '아직'}</td><td>${r.record ? r.record.tries : '-'}</td><td>${helpText(r.record)}</td>${i ? '' : `<td rowspan="${row.rows.length}">${levelText[row.level]}</td>`}</tr>`).join('')).join('')}</tbody></table>`;
}
export function printSheet(s) {
  return `<h1>별빛 관측 연구소 · 성취 기록 요약</h1><p>도움 단계: 1 다시 볼 곳 · 2 비교할 단서 · 3 절반을 함께 풀기. 「혼자 해냈어요」는 모든 활동을 2단계 이하 도움으로 마친 경우예요. 「해냈어요」는 기록을 남기기 전에 마친 활동이 있는 경우예요. 이름·개인정보는 담지 않아요.</p>${teacherTable(s)}`;
}
