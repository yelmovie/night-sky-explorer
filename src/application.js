import { createNarration, mountNarrationControl } from './narration.js';
import { voiceForText, voiceLines } from './voice-lines.js';
import { mountWelcomeVoice } from './welcome-voice.js';
let welcomeCleanup = () => {};
import './styles-1.css';
import './styles-2.css';
import './styles-3.css';
import './polish.css';
import './classroom.css';
import './flow.css';
import './concept-art.css';
import { chapters, planets, solarOrder, bodies, patternRegions, referenceLines } from './data.js';
import { freshState, clone, load, save, canAccess, firstReady, stageOpen, completedCount, completeStage, coreReady, track } from './state.js';
import { esc, icon, moonSVG, observedMoonSVG, starChart, projectedStars, polarisNeighbors } from './drawing.js';
import { button, nextLabel, range, celestialImage, planetImage, token, recordBadge } from './ui.js';
import { conceptArt } from './concept-assets.js';
import { learningUI } from './learning-ui.js';
import { moonRecordStrip, predictionRecord } from './observation-records.js';
import { loadMapScreen, loadObservationScreen, waitForScreen } from './screen-loaders.js';
import './screen-loading.css';
import { createSound } from './sound.js';
import { concepts, mountConcept } from './concepts.js';
import { nextTask, hints } from './companion.js';
import { getStageAction, stageNext, stageGuesses, entryScene } from './progression.js';
import { startActivity, noteHelp, achievementMarkup, printSheet, replaySandbox, replaySolo } from './achievement.js';
import { appInfo, standards, learningObjectives, studentGuide, teacherGuide, sources, challenges } from './settingsContent.js';
import { coreClaims, currentClaim, claimMarkup, evidenceCard } from './core-claims.js';
import { bindPalmTap, holdStill, leadFinger } from './touch-drag.js';
import { evidenceTag, npc, npcLine, npcConversation, kitMeter, inquiryStyle, evidenceFact, introPanel, movieMarkup, mountMovie } from './quest.js';
import { mountNpcDialogue } from './npc-dialogue.js';
import { films, filmMarkup, mountFilm } from './films.js';
import { bonusQuests, openBonus } from './bonus.js';
import './quest.css';
import './moon-run.css';
import { createResearchSession } from './session.js';
import './responsive.css';
import './scenery-surfaces.css';
import './npc-dialogue.css';
import './flow-refresh.css';
import './design-refresh.css';
import './certificate-handwriting.css';
import './achievement.css';
import {saveCertificatePng} from './certificate-png.js';
import {mountCertificateWax} from './certificate-wax.js';

const app = document.querySelector('#app');
let storage;
try { storage = window.localStorage; } catch { storage = { getItem() { throw Error('storage'); }, setItem() { throw Error('storage'); } }; }
const session = createResearchSession(storage);
const loaded = session;
let studentSnapshot = null;
// 다시 도전 중인 장 번호. 교사 시연처럼 studentSnapshot에 학생 기록을 두고 복사본에서 하므로 자동저장되지 않는다.
let replayStage = null;
// 다른 기록으로 바꾼다(새로 시작·다시 도전·교사 시연). 앞 기록에서 고른 문장과 찾은 곳이 화면에 남으면 답이 미리 보인다(12-26).
function useRecord(next) { state = next; Object.assign(learningUI, { picks: {}, spots: {}, revealed: {} }); }
function endReplay(solo = false) {
  const n = replayStage; useRecord(studentSnapshot); studentSnapshot = null; replayStage = null;
  if (solo) state.replayStars[n] = true;
}
let pendingRestoration = [];
let state = loaded.state, cleanup = () => {}, events, modalCleanup = () => {}, modalReturn, modalBack, lastSite = null, hintLevel = 0, toastTimer;
let mapScreen, observationScreen, screenFailure = null;
const retryScene = history.state?.starlightRetryScene;
if (retryScene) {
  const { starlightRetryScene, ...rest } = history.state;
  history.replaceState(rest, '');
  if (canAccess(state, retryScene)) state.scene = retryScene;
}
let previewCore = { connections: {}, angle: 15, restored: false };
let claimTurn = { missed: [], solved: 0 }; // 코어의 틀린 말 하나를 바로잡는 동안만 쓴다. look: 방금 아니어서 크게 펴 볼 기록 번호(12-26). 저장은 바로잡은 기록(core.connections)만 한다.
const sound = createSound(() => state.settings);
// 목소리(대사·내레이션·악당 음성·개념 자막 음성)는 효과음과 따로 「목소리」 스위치를 따른다. 꺼져 있으면 글만 보이고 「음성 없음」 시간으로 돈다.
const voiceOff = () => state.settings.muted || !state.settings.voice;
// 헤더 소리 버튼은 전체 켜기·끄기다. 배경 음악·효과음·목소리 중 하나라도 들리면 「끄기」, 모두 꺼져 있으면 「켜기」.
const anyAudible = () => !state.settings.muted && (state.settings.bgm || state.settings.sfx || state.settings.voice);
const narration = createNarration({ isMuted: voiceOff, duck: value => sound.setDucked(value) });
let modalVoiceCleanup = () => {}, sceneVoiceCleanup = () => {}, previousFeedbackVoice = '';
function clearModalVoice() { modalVoiceCleanup(); modalVoiceCleanup = () => {}; narration.stop(); }
// 지도 악당 말풍선: 같은 글의 별빛 가림이 음성. 다른 인물의 음성이 나오는 중이면 끊지 않는다.
function villainVoice(text) {
  const line = voiceLines.find(item => item.id.startsWith('villain-') && item.text === text);
  const busy = ['loading', 'playing'].includes(narration.state.status) && !String(narration.state.id).startsWith('villain-');
  if (line && !busy) narration.play(line.id);
}
function syncFeedbackVoice(feedback) {
  const line = feedback && voiceForText(feedback.textContent);
  const key = line ? state.scene + ':' + line.id : '';
  narration.stop(); sceneVoiceCleanup(); sceneVoiceCleanup = () => {};
  if (line) sceneVoiceCleanup = mountNarrationControl(app.querySelector('.lesson-help') || feedback.parentElement, line.id, narration, { autoplay: key !== previousFeedbackVoice, compact: true });
  previousFeedbackVoice = key;
}
const $ = selector => app.querySelector(selector);
const on = (element, type, handler) => element?.addEventListener(type, handler, { signal: events.signal });
const reduced = () => state.settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
function persist() { if (studentSnapshot) return; if (!session.save(state)) { notify(session.warning); showSaveWarning(); } }
function showSaveWarning() { if (!session.warning || document.querySelector('#save-warning')) return; const note = document.createElement('aside'); note.id = 'save-warning'; note.setAttribute('role', 'alert'); note.innerHTML = `<span>${esc(session.warning)}</span><button class="btn" type="button">기록 파일 저장</button>`; note.querySelector('button').onclick = () => action('export'); document.body.append(note); }
function dismissNotice() { clearTimeout(toastTimer); document.querySelector('#toast').classList.remove('show'); }
function notify(message) { const toast = document.querySelector('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(dismissNotice, 3800); }
// 설정 창에서 스위치를 바꾸면 화면을 다시 그리지 않고 헤더 소리 버튼의 그림·이름만 맞춘다.
function syncSoundButton() { const toggle = app.querySelector('.floating-controls [data-action="sound"]'); if (!toggle) return; const audible = anyAudible(); toggle.innerHTML = icon(audible ? 'sound' : 'mute'); toggle.setAttribute('aria-label', audible ? '소리 끄기' : '소리 켜기'); toggle.setAttribute('aria-pressed', String(!audible)); }
function controls() {
  const nav = state.scene === 'home' ? '' : `<nav aria-label="화면 이동">${button(icon('home'), 'home', 'icon-button', 'aria-label="홈"')}${button(icon('back'), 'back', 'icon-button', 'aria-label="이전"')}${state.scene === 'map' ? '' : button(icon('map'), 'map', 'icon-button', 'aria-label="탐구 지도"')}</nav>`;
  return `<header class="floating-controls">${nav}<nav class="right" aria-label="연구 키트와 설정">${state.scene === 'map' ? button(icon('book'), 'kit', 'icon-button', 'aria-label="연구 키트 열기" title="연구 키트 열기"') : ''}${state.scene === 'map' && mapScreen ? mapScreen.rewardSlotsHtml(state.mapHits) : ''}${button(icon(anyAudible() ? 'sound' : 'mute'), 'sound', 'icon-button', `aria-label="${anyAudible() ? '소리 끄기' : '소리 켜기'}" aria-pressed="${!anyAudible()}"`)}${button(icon('settings'), 'settings', 'icon-button', 'aria-label="설정"')}</nav></header>${state.settings.adminUnlock ? '<div class="preview-ribbon">교사 시연 · 자동저장 안 함 · 설정에서 시연 종료</div>' : ''}`;
}
function home() {
  const start = state.started
    ? button(`이어 하기 ${icon('arrow')}`, 'home-continue', 'primary') + button('새로 시작', 'new-start', 'ghost')
    : button(`시작하기 ${icon('arrow')}`, 'new-start', 'primary');
  return `<main class="experience home-v2 home-title"><div class="room-bg home-background"></div><section class="hero"><h1 class="hero-title-art" id="screen-title" tabindex="-1"><img class="hero-logo" src="/assets/logo.webp" alt="별빛 관측 연구소" width="1200" height="400"/></h1><div class="home-cta">${start}</div></section><p class="home-credit">${appInfo.credit}</p></main>`;
}
function recordMarkup(number, data) {
  if (!data) return '<p>관측을 마치면 이곳에 기록이 남아요.</p>';
  if (number === 1) return `<div class="record-strip">${(data.photos || [data.photo]).filter(Boolean).map(photo => `<div>${moonSVG()}<small>${photo.zoom}배 관측</small></div>`).join('')}</div>${data.zoomNote ? `<p><b>배율 비교</b> · ${esc(data.zoomNote)}</p>` : ''}${(data.comparisons || [data]).map((card, index) => `<p><b>비교 ${index + 1}</b> · ${esc(card.observation)}</p>`).join('')}`;
  // 「두 날 비교」는 2장을 마친 뒤에도 하거나 고칠 수 있어 지금 기록을 먼저 읽고, 없으면 완료 기록에서 읽는다. 완료 기록(evidence) 자체는 바꾸지 않는다.
  const compare = number === 2 && [state.drafts.phases.compare, data.compare].find(item => item?.note && item.days?.length === 2);
  // 인증서 뒤 「달 다시 관측」으로 더 살펴본 날: 처음 완성한 기록(위 띠)은 그대로 두고 아래에 따로 보여 준다.
  const extra = number === 2 ? ['captures', 'cloudy'].map(key => state.drafts.phases[key].filter(day => !(data[key] || []).includes(day))) : [[], []];
  const again = extra.flat().length ? `<p><b>다시 관측한 날</b></p>${moonRecordStrip(...extra)}` : '';
  if (number === 2) return `${compare ? `<p><b>+1 두 날 비교</b> · ${[...compare.days].sort((first, second) => first - second).join('일째와 ')}일째 · ${esc(compare.note)}</p>` : ''}${moonRecordStrip(data.captures, data.cloudy)}${again}${predictionRecord(data)}`;
  if (number === 3) return `<p>${Object.keys(data.records).map(id => planets.find(planet => planet.id === id)?.name).join(' · ')} 조사</p><div class="record-planet-strip" aria-label="태양에서 가까운 순서">${solarOrder.map(id => `<span>${token(id)}</span>`).join('')}</div>`;
  if (number === 4) return `<p>${bodies.filter(body => data.answers[body.id]?.kind === body.kind && data.answers[body.id]?.reason === body.evidence).length}개 천체를 가림판으로 확인해 별과 행성으로 나눴어요.</p><div class="record-light-pair"><figure>${celestialImage('sun','태양 모형')}<figcaption>태양 · 별</figcaption></figure><figure>${planetImage('venus','금성 모형')}<figcaption>금성 · 행성</figcaption></figure></div><p>별은 스스로 빛나요. 달과 행성은 태양빛을 반사해요.</p>${data.lightTrial?.prediction ? `<p><b>가림판 실험</b> · 내 예상: ${data.lightTrial.prediction==='darker'?'어두워짐':'그대로 밝음'}<br>가림: ${data.lightTrial.observations.includes('covered')?'반사광이 사라짐':'미관측'} · 치움: ${data.lightTrial.observations.includes('uncovered')?'반사광이 돌아옴':'미관측'}</p>` : ''}`;
  if (!data.cases) return `<p>${esc(data.reflection)}</p>`;
  return Object.entries(patternRegions).map(([id, region]) => `<div class="pattern-report">${starChart({ lines: data.cases[id].lines, region: id, interactive: false })}<p>${esc(data.cases[id].reflection)}</p></div>`).join('');
}
const CORE_TARGET = 180;
const activeCore = () => completedCount(state) < 5 ? previewCore : state.core;
const coreConnected = core => chapters.filter(chapter => core.connections[chapter.id] === chapter.id).length;
const coreAligned = core => Math.abs(core.angle - CORE_TARGET) <= 10;
// 2차(12-22): 보정 링 안쪽은 북쪽 하늘이다. 금빛 눈금 대신 5장에서 찾은 북극성에 바늘을 맞춘다.
// 국자 끝 두 별(메라크→두베)이 위에서 아래로 북극성을 가리키도록 돌려 두어 북극성이 CORE_TARGET(180°, 아래)에 온다.
// 저장(core.angle)과 완료 기준(180° ± 10°)은 그대로다.
const coreSkyStars = (() => {
  const all = [...projectedStars.filter(star => !['Caph', 'Schedar', 'Cih', 'Ruchbah', 'Segin'].includes(star.id)), ...polarisNeighbors];
  const at = id => all.find(star => star.id === id), merak = at('Merak'), pole = at('Polaris');
  const turn = Math.PI / 2 - Math.atan2(pole.y - merak.y, pole.x - merak.x), scale = 46 / Math.hypot(pole.x - merak.x, pole.y - merak.y);
  return all.map(star => {
    const dx = star.x - pole.x, dy = star.y - pole.y;
    const x = (dx * Math.cos(turn) - dy * Math.sin(turn)) * scale, y = 27 + (dx * Math.sin(turn) + dy * Math.cos(turn)) * scale;
    return { id: star.id, x, y, r: Math.max(.8, (5.2 - star.mag) * .75), angle: ((Math.atan2(x, -y) * 180 / Math.PI) + 360) % 360 };
  }).filter(star => Math.hypot(star.x, star.y) < 31);
})();
const coreSkySvg = `<svg class="core-sky" viewBox="-50 -50 100 100" aria-hidden="true"><defs><clipPath id="core-sky-clip"><circle r="30"/></clipPath></defs><g clip-path="url(#core-sky-clip)">${referenceLines.map(([a, b]) => [coreSkyStars.find(star => star.id === a), coreSkyStars.find(star => star.id === b)]).filter(([a, b]) => a && b).map(([a, b]) => `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" class="core-dipper"/>`).join('')}${coreSkyStars.map(star => `<circle cx="${star.x.toFixed(2)}" cy="${star.y.toFixed(2)}" r="${star.r.toFixed(2)}" class="core-star"/>`).join('')}</g></svg>`;
// 바늘이 북극성이 아닌 별 쪽에 멈췄는지(별 방향 ±6°).
const coreStarAt = angle => coreSkyStars.filter(star => star.id !== 'Polaris' && Math.hypot(star.x, star.y) > 12).find(star => Math.abs(((angle - star.angle + 540) % 360) - 180) <= 6);
function calibrationStatus(core) {
  if (coreAligned(core)) return '북극성을 찾았어요! 바늘이 북쪽을 가리켜요.';
  return coreStarAt(core.angle) ? '그 별은 북극성이 아니에요. 국자 끝 두 별을 이어 늘여 봐요.' : '국자 끝 두 별로 북극성을 찾아 바늘을 맞춰요.';
}
function coreCalibration(core, preview) {
  return `<section class="toolbox calibration-panel" aria-label="보정 링">
    <div class="calibration ${coreAligned(core) ? 'is-aligned' : ''}" id="calibration" role="slider" tabindex="0" aria-label="보정 링" aria-describedby="calibration-status" aria-valuemin="0" aria-valuemax="360" aria-valuenow="${core.angle}"><img class="calibration-art" src="${conceptArt.coreDial.src}" alt=""/>${coreSkySvg}<div id="calibration-pointer" style="transform:rotate(${core.angle}deg)"></div></div>
    <div class="calibration-step-controls" role="group" aria-label="보정 링 돌리기"><button type="button" class="btn secondary" data-core-step="-5">왼쪽 5°</button><button type="button" class="btn secondary" data-core-step="5">오른쪽 5°</button></div>
    <div class="sr-only sr-only-focusable">${range('보정 링', 'core-angle', 0, 360, core.angle, 5, '°')}</div>
    <p id="calibration-status" role="status">${calibrationStatus(core)}</p>
    ${button(preview ? '복구 장면 시연' : '중앙 코어 재가동', 'restore', 'primary', `id="restore-core" ${coreAligned(core) ? '' : 'disabled'}`)}
  </section>`;
}
function coreView() {
  const preview = completedCount(state) < 5, core = activeCore();
  // 12-25: 코어가 하는 틀린 말 세 개를 내 기록으로 바로잡으면 그 기록이 이어진다(core.connections). 남은 기록은 저절로 이어지고 북극성 맞추기로 간다.
  // 옛 저장은 코어에 들어온 적이 있으면 다섯이 이미 이어져 있어 바로 북극성 맞추기부터 이어 간다.
  const claim = core.restored ? null : coreClaims.find(item => item.record === claimTurn.solved && core.connections[item.record] === item.record) || currentClaim(core);
  if (!claim && !core.restored && coreConnected(core) < 5) { for (const chapter of chapters) core.connections[chapter.id] = chapter.id; persist(); }
  const title = core.restored ? '중앙 코어가 깨어났어요' : claim ? '코어가 하는 틀린 말을 바로잡아요' : '바늘을 북극성에 맞춰요';
  const content = core.restored ? `<div class="core-finished">${button('내 인증서 보기', 'results', 'primary')}${button('엔딩 영상 다시 보기', 'movie', 'ghost')}</div>` : claim ? claimMarkup(claim, core, state.evidence, claimTurn) : coreCalibration(core, preview);
  return `<main class="experience core-v3 core-final"><div class="room-bg"></div><div class="activity-heading"><p>중앙 관측 코어 · ${claim ? `틀린 말 ${coreClaims.indexOf(claim) + 1}/${coreClaims.length}` : `${coreConnected(core)}/5 연결`}</p><h1 id="screen-title" tabindex="-1">${title}</h1></div>${content}</main>`;
}
function recordCards() {
  return chapters.map(chapter => {
    const record = state.evidence[chapter.id];
    return `<details class="report-card ${record ? 'is-done' : ''}"><summary>${recordBadge(chapter.id, 40)}<b>${chapter.record}</b>${record ? '' : '<small>기록 전</small>'}</summary><div class="report-record">${recordMarkup(chapter.id, record?.data)}${record ? button('개념영상 다시 보기', 'concept-' + chapter.id) : ''}</div></details>`;
  }).join('');
}
function resultsView() {
  const actual = state.core.restored && completedCount(state) === 5;
  if (!actual) return `<main class="report-page"><h1 id="screen-title" tabindex="-1">쌓여 가는 나의 연구 기록</h1>${kitMeter(state)}<div class="report-grid">${recordCards()}</div><div class="report-actions">${button('기록 파일 저장', 'export')}${button('탐구 지도로', 'map', 'primary')}</div></main>`;
  const style = inquiryStyle(state.stats), date = new Date(state.evidence[5].date).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
  const blank=(field,label)=>`<span class="cert-field"><span class="cert-blank" data-cert-blank="${field}" aria-label="${label} 적는 빈칸"></span><span>${label}</span></span>`;
  return `<main class="report-page results-v2"><header class="results-head"><h1 id="screen-title" tabindex="-1">너의 관측이 연구소를 밝혔어요</h1></header><div class="results-layout"><section class="certificate cert-v2 has-art cert-paper" id="starlight-certificate" aria-label="별빛 관측 연구원 인증서"><img class="cert-background" src="/assets/ui/cert-frame.webp" alt=""><div class="cert-frame cert-content"><p class="cert-kicker">과학 세상</p><h2 class="cert-title">별빛 관측 연구원 인증서</h2><div class="cert-fields"><div class="cert-school-row">${blank('school','학교')}${blank('grade','학년')}${blank('class','반')}${blank('number','번')}</div><div class="cert-name-row"><span>이름</span><span class="cert-blank" data-cert-blank="name" aria-label="이름 적는 빈칸"></span></div></div><p class="cert-text">위 연구원은 달·행성·별을 직접 관찰하고 검증했으므로<br>이 인증서를 수여함.</p><dl class="cert-stats"><div><dt>탐구 스타일</dt><dd>${style.name}</dd></div></dl><p class="cert-style">${style.text}</p><footer><span class="cert-date">${date}</span><span class="cert-stamp"></span><span class="cert-giver">별빛 관측 연구소</span><small class="cert-credit">${appInfo.credit}</small></footer></div></section><aside class="results-side" aria-label="인증서 저장과 추가 탐구"><div class="certificate-actions">${button(`${icon('download')} 인증서 이미지 저장`, 'certificate-png', 'primary')}${button('인쇄 / PDF 저장', 'print', 'secondary')}${button('닫기', 'map')}</div><p class="privacy-note">인쇄한 뒤 빈칸을 채워요.</p><div class="results-actions">${button(`${icon('book')} 내 관측 기록`, 'records')}${button(`${icon('moon')} 달 다시 관측`, 'moon-again')}${button('엔딩 다시 보기', 'movie')}</div><section class="bonus-list"><h2>추가 탐구</h2>${Object.entries(bonusQuests).map(([id, quest]) => `<button type="button" class="bonus-card ${state.bonus[id] === 'done' ? 'is-done' : ''}" data-action="bonus-${id}">${icon(quest.icon)}<b>${quest.title}</b>${state.bonus[id] === 'done' ? `<span class="sr-only">${quest.reward} 획득</span>${icon('check')}` : icon('arrow')}</button>`).join('')}</section></aside></div><section id="my-records" class="records-section" tabindex="-1"><h2>내 관측 기록</h2><div class="report-grid">${recordCards()}</div></section><div class="report-actions">${button('기록 파일 저장', 'export')}</div></main>`;
}
function refresh() {
  const next = stageNext(state, learningUI), nextButton = $('#stage-next');
  if (nextButton && next) {
    nextButton.innerHTML = nextLabel(next);
    nextButton.dataset.action = next.action;
    nextButton.setAttribute('aria-disabled', next.disabled);
  }
  if ($('#completion-hint')) $('#completion-hint').textContent = nextTask(state);
  if ($('#companion-task')) $('#companion-task').textContent = nextTask(state);
}
// 잠긴 「다음」도 눌러 볼 수 있다: 넘어가지 않고, 무엇을 하면 열리는지 알려 준다(12-24).
// 코어에서는 크게 펴 볼 기록을 두고 다른 카드를 눌렀을 때 알려 준다. 이미 쓴 카드는 알려 줄 것이 없다.
function tellLock() {
  sound.start(); sound.play('click');
  const reason = state.scene === 'core' ? claimTurn.look && '빛나는 기록을 먼저 크게 봐요.' : stageNext(state, learningUI).reason;
  if (reason) notify(reason);
}
function bindActions(root) { root.querySelectorAll('[data-action]').forEach(element => on(element, 'click', () => element.getAttribute('aria-disabled') === 'true' ? tellLock() : action(element.dataset.action))); }
function closeModal(returnToParent = true) {
  const element = $('#dialog');
  if (!element?.open) return;
  clearModalVoice();
  modalCleanup(); modalCleanup = () => {};
  const back = modalBack; modalBack = null;
  if (element?.open) element.close();
  if (modalReturn?.isConnected) modalReturn.focus({ preventScroll: true });
  if (returnToParent && back) queueMicrotask(back);
}
function dialog(title, body, after, footer = '', back = null) {
  narration.stop({ spareVillain: true }); // 지도 악당 대사는 끝까지 두고, 창의 안내 음성이 그 뒤로 미뤄진다(narration.js)
  const element = $('#dialog');
  if (element.open) closeModal(false);
  modalReturn = document.activeElement;
  modalBack = back;
  element.className = 'classroom-dialog';
  element.innerHTML = `<header class="dialog-heading"><h2 id="dialog-title">${title}</h2>${button(icon('close'), 'close-modal', 'icon-button', 'aria-label="닫기"')}</header><div class="dialog-body">${body}</div><footer class="dialog-footer">${footer || button('닫기', 'close-modal', 'primary')}</footer>`;
  bindActions(element);
  element.showModal();
  after?.(element);
  // One way out: when the footer already has a close button, the header X is the same action twice.
  // Full-screen views (concept film, moon run, ending movie) keep their X as the exit.
  const footerClose = element.querySelector('.dialog-footer [data-action="close-modal"]'), headerClose = element.querySelector('.dialog-heading [data-action="close-modal"]');
  const storyForward = element.querySelector('.story-panel') && element.querySelector('[data-action="story-done"]');
  if ((footerClose || storyForward) && headerClose && !element.matches('.concept-dialog,.moon-run-dialog,.movie-dialog')) {
    const hadFocus = document.activeElement === headerClose;
    headerClose.remove();
    if (hadFocus) (footerClose || element.querySelector('.dialog-footer .primary'))?.focus({ preventScroll: true });
  }
  // 엔딩·인트로 영상 창은 대사가 영상 안에 있으므로 「다시 듣기」를 붙이지 않는다(소리 겹침 방지).
  if (!element.matches('.movie-dialog,.film-dialog')) {
    const line = voiceForText(element.querySelector('.dialog-body').textContent);
    if (element.querySelector('.npc-conversation')) {
      element.classList.add('npc-scene-dialog');
      modalCleanup = mountNpcDialogue(element, narration, { reduced: reduced(), typewriter: element.classList.contains('story-dialog') });
    }
    if (line) modalVoiceCleanup = mountNarrationControl(element.querySelector('.dialog-footer'), line.id, narration, { compact: element.classList.contains('npc-scene-dialog') });
  }
}
function showConcept(number, back = null, returnLabel = '탐구로 돌아가기') {
  if (!state.evidence[number]) return notify('이 관측을 마친 뒤에 볼 수 있어요.');
  dialog(concepts[number].title, '<div id="concept-host"></div>', () => {
    modalCleanup = mountConcept($('#concept-host'), number, { reduced: reduced(), sound, audible: !state.settings.muted && state.settings.sfx, volume: (state.settings.sfxVolume ?? 100) / 100, narration });
    $('#dialog').classList.add('concept-dialog');
    const video=$('#concept-host video');
    if(returnLabel==='건너뛰기')video?.addEventListener('ended',()=>{if(video.isConnected)closeModal();},{once:true});
  }, button('건너뛰기', 'close-modal', 'primary'), back);
}
function kit() {
  track(state, 'reviews'); persist();
  const count = completedCount(state), bonus = Object.entries(bonusQuests).filter(([id]) => state.bonus[id] === 'done');
  const line = count === 5 ? (state.core.restored ? '연구소가 다시 밝아졌어! 네 기록은 언제든 여기서 다시 볼 수 있어.' : '다섯 기록이 모두 모였어! 중앙 관측 코어로 가져가자.') : '네가 만든 관측 기록을 여기에 보관하고 있어. 기록을 눌러 다시 볼 수 있어.';
  dialog('연구 키트', `${npcLine('rabbit', line, count === 5 ? 'cheer' : 'write')}${kitMeter(state)}<div class="kit-list">${chapters.map(chapter => { const done = !!state.evidence[chapter.id];
    const draft = chapter.id === 2 && !done && (state.drafts.phases.captures.length || state.drafts.phases.cloudy.length) ? state.drafts.phases : null;
    return `<details class="kit-item ${done ? 'is-done' : ''}"><summary><span class="kit-check">${recordBadge(chapter.id, 40)}</span><span class="kit-name">${chapter.record}</span><em>${done ? `<span class="sr-only">완료</span>${icon('check', 18)}` : draft ? '기록 중' : '기록 전'}</em></summary><div class="kit-record">${recordMarkup(chapter.id, state.evidence[chapter.id]?.data || draft)}${done ? button('개념영상 보기', 'concept-' + chapter.id) : ''}</div></details>`; }).join('')}</div>${achievementMarkup(state)}${bonus.length ? `<p class="kit-bonus">${icon('spark', 18)} 보너스 보상 · ${bonus.map(([, quest]) => quest.reward).join(' · ')}</p>` : ''}`);
}
const paragraphs = values => values.map(value => `<p>${esc(value)}</p>`).join('');
function settings(openLibrary = false) {
  const unlocked=state.core.restored||state.settings.adminUnlock;
  dialog('설정', `<div data-science-settings><div class="science-settings-body"><section class="science-settings-audio" aria-label="소리와 화면 설정"><label class="toggle-row"><b>배경 음악</b><input id="setting-bgm" type="checkbox" role="switch" ${state.settings.bgm ? 'checked' : ''}/></label><label class="settings-star-volume setting-row" for="setting-volume"><b>배경 음악 음량</b><input type="range" id="setting-volume" min="0" max="100" step="5" value="${state.settings.bgmVolume}"><output id="setting-volume-value" for="setting-volume">${state.settings.bgmVolume}%</output></label><label class="toggle-row"><b>효과음</b><input id="setting-sfx" type="checkbox" role="switch" ${state.settings.sfx ? 'checked' : ''}/></label><label class="settings-star-volume setting-row" for="setting-sfx-volume"><b>효과음 크기</b><input type="range" id="setting-sfx-volume" min="0" max="100" step="5" value="${state.settings.sfxVolume}"><output id="setting-sfx-volume-value" for="setting-sfx-volume">${state.settings.sfxVolume}%</output></label><label class="toggle-row"><b>목소리</b><input id="setting-voice" type="checkbox" role="switch" ${state.settings.voice ? 'checked' : ''}/></label><label class="toggle-row"><b>동작 줄이기</b><input id="setting-motion" type="checkbox" role="switch" ${state.settings.reducedMotion ? 'checked' : ''}/></label></section><details class="settings-shortcuts"><summary>관측 기록과 영상</summary><section class="science-settings-actions" aria-label="바로 가기">${button('연구 키트','kit','secondary')}${button('이야기 다시 보기','story-replay','secondary')}${button('엔딩 다시 보기','movie','secondary',unlocked?'':'disabled aria-describedby="star-settings-end"')}${button('탐구 결과','results','secondary',state.core.restored?'':'disabled aria-describedby="star-settings-end"')}${unlocked?'':'<p id="star-settings-end">다섯 관측 기록을 모아 중앙 코어를 복구하면 볼 수 있어요.</p>'}${button('프롤로그 영상', 'film-intro', 'secondary')}</section></details><details><summary>앱 정보</summary><p>밤하늘을 직접 관찰하고, 예상과 근거를 비교해요.</p><p>다섯 기록을 모아 연구소를 복구하고 나의 탐구 인증서를 받아요. 지도에 나타나는 악당을 모두 물리치면 지도 피날레 영상도 열려요.</p><p>처음 예상·관측한 근거·수정한 생각이 연구 노트에 남아요.</p><p>별빛 관측 연구소 v${appInfo.version} · ${appInfo.credit}</p><details><summary>완료한 개념영상 모아 보기</summary><div class="concept-library">${chapters.map(chapter => `<button class="concept-card" data-action="library-${chapter.id}" ${state.evidence[chapter.id] ? '' : 'disabled'}><img src="/assets/concepts/stage-${chapter.id}.webp" alt=""/><span>${concepts[chapter.id].title}<small>${state.evidence[chapter.id] ? `${concepts[chapter.id].seconds}초 · 다시 보기` : '관측을 마치면 열려요'}</small></span></button>`).join('')}</div></details></details><details><summary>학생용 가이드</summary>${paragraphs(studentGuide)}</details><details><summary>교사용 가이드</summary>${paragraphs(teacherGuide)}<details><summary>성취기준</summary><p>2022 개정 교육과정과 연계한 탐구 보조 활동이에요. 이 게임만으로 성취기준 전체 달성을 판단하지 않으며, 수업·토론·후속 평가와 함께 활용해 주세요.</p>${standards.map(([code, text]) => `<p>${code} ${text}</p>`).join('')}</details><details><summary>장별 학습 근거와 오개념</summary><p>교사 현장 검수 전이에요. 기록의 존재와 설명의 과학적 타당성은 구분해 확인해 주세요.</p>${learningObjectives.map(item => `<section><h3>${item.chapter}장 · ${chapters[item.chapter-1].place}</h3><p>${item.standardCodes.join(', ')} · ${item.objective}</p><p><b>살펴볼 기록</b> · ${item.evidence}</p><p><b>함께 확인해요</b> · ${item.misconception}</p><p>${item.boundary}</p></section>`).join('')}</details><details><summary>교사용 도구</summary><p>모든 단계를 임시로 체험해요. 시연 중 조작은 자동저장하지 않고, 시연 종료·새로고침 시 원래 학생 기록으로 돌아가요.</p>${button(state.settings.adminUnlock ? '시연 종료 · 학생 기록으로 돌아가기' : '모든 단계 한 번에 열기', 'unlock', 'secondary', `aria-pressed="${state.settings.adminUnlock}"`)}</details></details><details><summary>이미지·소리·저작권 고지</summary><p>배경과 캐릭터는 제공·생성된 AI 그림이며, 실제 관측사진이 아닌 학습용 모형이에요.</p><p>배경 음악은 Suno로 만든 곡이에요. 버튼을 누를 때 나는 짧은 소리는 자체 Web Audio 합성이고, 지도 전투·성취 카드·장 열림·발자국 같은 효과음은 Freesound·Kenney의 CC0 녹음이에요. 개념영상은 게임 그림과 직접 작성한 도형으로 HyperFrames에서 제작했고, 영상 효과음은 Kenney(CC0)예요. 인트로·엔딩 영상은 게임 그림을 바탕으로 Google Veo(Flow·Gemini)로 만들었어요. 캐릭터 대사와 안내 음성은 ElevenLabs로 만든 AI 생성 음성이에요.</p><p>상세 출처와 라이선스는 assets/CREDITS.md에 기록돼 있어요.</p><details><summary>자료 출처 모아 보기</summary>${sources.map(([name, source]) => `<p><b>${name}</b> · ${source}</p>`).join('')}</details><p>${appInfo.credit}</p><p>자체 제작 화면·일러스트·음원의 복제·재배포·전용·상업적 이용은 별도 이용 조건을 따라요.</p><p>외부 공개 자료의 권리는 각 원저작자에게 있으며 각 자료의 공개 라이선스와 이용 조건을 따라요.</p></details></div></div>`, element => {
    element.classList.add('science-settings-stars');
    modalCleanup = mountWelcomeVoice(element.querySelector('.science-settings-audio'), { isMuted: voiceOff, duck: value => sound.setDucked(value, 'welcome') });
    element.querySelector('.dialog-footer').classList.add('science-settings-footer');
    if (openLibrary) {
      const library=element.querySelector('.concept-library').closest('details');
      library.parentElement.closest('details').open=true;
      library.open=true;
    }
    const volume = element.querySelector('#setting-volume'), sfxVolume = element.querySelector('#setting-sfx-volume');
    const disable = () => { volume.disabled = !state.settings.bgm; sfxVolume.disabled = !state.settings.sfx; };
    disable();
    // 스위치를 끄는 순간 그 갈래의 소리가 멈춘다(목소리는 narration이 문서 change 이벤트로 멈추고 배경음 줄임도 푼다).
    for (const [id, key] of [['setting-bgm', 'bgm'], ['setting-sfx', 'sfx'], ['setting-voice', 'voice'], ['setting-motion', 'reducedMotion']]) on(element.querySelector('#' + id), 'change', event => { state.settings[key] = event.target.checked; disable(); persist(); sound.sync(); syncSoundButton(); });
    on(volume, 'input', event => { state.settings.bgmVolume = +event.target.value; $('#setting-volume-value').textContent = event.target.value + '%'; persist(); sound.sync(); });
    on(sfxVolume, 'input', event => { state.settings.sfxVolume = +event.target.value; $('#setting-sfx-volume-value').textContent = event.target.value + '%'; persist(); });
  }, `${button('연구 기록 초기화', 'reset', 'secondary')}${button('닫기', 'close-modal', 'primary')}`);
}
function showHint() {
  const sequence = hints(state), index = Math.min(hintLevel, sequence.length - 1);
  noteHelp(state, index + 1); persist();
  dialog('루미의 탐구 힌트', `<div class="hint-story"><img src="/assets/rabbit.webp" alt="달토끼 루미"/><div><p>${sequence[index]}</p></div></div>`, element => element.classList.add('hint-dialog'), `${index < sequence.length - 1 ? button('힌트 하나 더', 'more-hint') : ''}${button('직접 해 보기', 'close-modal', 'primary')}`);
}
const guessRecap = number => { const guess = stageGuesses[number], index = state.guesses[number]; return guess && index !== undefined ? `<dl class="guess-recap"><dt>내 예상</dt><dd>${guess.options[index]}</dd><dt>관찰해 보니</dt><dd>${guess.found}</dd></dl>` : ''; };
function reward(number) {
  const chapter = chapters[number - 1];
  dialog(`${evidenceTag(number)} 완성!`, `${npcConversation('fox', chapter.npc, { pose: number === 5 ? 'cheer' : 'point', emotion: number === 5 ? 'happy' : 'encouraging', lineId: 'reward-' + number })}${guessRecap(number)}<details class="dialogue-extra"><summary>${chapter.record} · 연구소의 변화</summary><div class="world-change">${recordBadge(number, 52)}<p>${chapter.worldChange}</p></div></details>`, null, `${button('개념영상 보기', 'reward-video-' + number)}${button('탐구 지도로', 'continue-stage-' + number, 'primary')}`);
  on($('#dialog .dialogue-extra'), 'toggle', event => { if (event.target.open) narration.play('change-' + number); });
}
function showIntro(step = 0, replay = false) {
  const panel = introPanel(step), last = step === 2;
  dialog(panel.title, `<div class="story-panel" data-step="${step}">${panel.body}</div><p class="story-dots" aria-label="${step + 1} / 3 장면">${[0, 1, 2].map(index => `<i class="${index === step ? 'on' : ''}"></i>`).join('')}</p>`, element => element.classList.add('story-dialog'), `${last ? '' : button('건너뛰기', replay ? 'close-modal' : 'story-done')}${button(last ? (replay ? '닫기' : '첫 관측실로 출발') : '다음', last ? (replay ? 'close-modal' : 'story-done') : `story-next-${step + 1}-${replay ? 1 : 0}`, 'primary')}`, replay ? null : finishIntro);
}
// 인트로 영상(구글 플로우 장면 + 일레븐랩스 대사 + 자막): 끝나거나 건너뛰면 지금의 이야기 화면으로 이어진다.
function filmOptions(onEnd) { return { audible: !state.settings.muted && state.settings.voice !== false, volume: (state.settings.sfxVolume ?? 100) / 100, sound, onEnd }; }
function showIntroFilm(replay = false) {
  // 첫 시작에서 한 번만 자동으로 띄운다. 설정의 「프롤로그 영상 다시 보기」는 끝나면 창만 닫는다.
  if (!replay) { state.introFilm = true; persist(); }
  dialog(films.intro.title, filmMarkup('intro'), element => {
    element.classList.add('concept-dialog', 'film-dialog');
    const film = mountFilm(element, filmOptions(() => setTimeout(() => {
      if (!$('#dialog')?.open || !$('#dialog').classList.contains('film-dialog')) return;
      if (replay) closeModal(); else showIntro(0);
    }, 600)));
    modalCleanup = () => film.dispose();
  }, replay ? button('닫기', 'close-modal') : button('건너뛰기', 'story-next-0'));
}
const resumeScene = () => state.resume !== 'home' && canAccess(state, state.resume) ? state.resume : 'map';
function finishIntro() { state.intro = true; persist(); go(resumeScene()); }
function finalReport() {
  track(state, 'reviews');
  state.core.reportSeen = true; persist();
  dialog('최종 관측 보고서', `${npcLine('fox', npc.report, 'map')}<div class="final-report">${chapters.map(chapter => `<details><summary>${recordBadge(chapter.id)}<span class="report-name">${chapter.record}</span><em class="verified" role="img" aria-label="확인">${icon('check', 16)}</em></summary><div class="report-record"><small class="report-fact">${evidenceFact(chapter.id, state.evidence[chapter.id]?.data)}</small>${recordMarkup(chapter.id, state.evidence[chapter.id]?.data)}</div></details>`).join('')}</div>`, null, button('중앙 코어로', 'close-modal', 'primary'));
}
let movie = null, mapFinaleOpen = false;
// 메인 테마는 시작부터 계속, 파이널은 엔딩·인증서·지도 피날레 창에서 나온다.
function syncMusic() { sound.setMusic(movie || mapFinaleOpen || state.scene === 'results' ? 'finale' : 'main'); }
// 엔딩 영상: 동작 줄이기를 켰을 때는 한 장면씩 넘기는 기존 엔딩을 그대로 쓴다.
function showFinalFilm() {
  const preview = !state.core.restored || completedCount(state) < 5;
  sound.play('success');
  dialog(films.final.title, filmMarkup('final'), element => {
    element.classList.add('concept-dialog', 'film-dialog');
    const skip = element.querySelector('#movie-skip');
    const done = element.querySelector('#movie-done');
    if (!preview) done.hidden = true;
    const film = mountFilm(element, filmOptions(() => {
      skip?.remove();
      if (!preview) { done.hidden = false; element.classList.add('certificate-ready'); }
      done?.focus({ preventScroll: true });
    }));
    movie = film;
    on(skip, 'click', () => film.skip());
    syncMusic();
    modalCleanup = () => { film.dispose(); movie = null; setTimeout(syncMusic); };
  }, `<button class="btn" id="movie-skip">건너뛰기</button>${preview ? button('시연 닫기', 'close-modal', 'primary', 'id="movie-done"') : button('인증서 받기', 'results', 'primary', 'id="movie-done"')}`, preview ? null : () => go('results'));
}
function showMovie() {
  if (!reduced()) return showFinalFilm();
  const preview = completedCount(state) < 5;
  sound.play('success');
  dialog('엔딩 · 연구소 복구', movieMarkup(state), element => {
    element.classList.add('movie-dialog');
    const skip = element.querySelector('#movie-skip');
    movie = mountMovie(element, {
      reduced: reduced(),
      onScene(index) {
        if (index < 4) { narration.play('movie-' + (index + 1)); return; }
        modalVoiceCleanup = mountNarrationControl(element.querySelector('.dialog-footer'), 'ending', narration);
      },
      onEnd() { skip?.remove(); element.querySelector('#movie-done')?.focus({ preventScroll: true }); },
    });
    on(skip, 'click', () => movie?.next());
    syncMusic();
    // 인증서로 넘어가면 파이널이 끊기지 않게, 닫힌 뒤 화면이 정해지면 고른다.
    modalCleanup = () => { movie?.dispose(); movie = null; setTimeout(syncMusic); };
  }, `<button class="btn" id="movie-skip">${reduced() ? '다음 장면' : '건너뛰기'}</button>${preview ? button('시연 닫기', 'close-modal', 'primary', 'id="movie-done"') : button('인증서 받기', 'results', 'primary', 'id="movie-done"')}`, preview ? null : () => go('results'));
}
function challenge(number) {
  const challenge = challenges[number];
  dialog('한 걸음 더 · 선택 도전', `<p>${challenge.question}</p><div class="challenge-choices">${challenge.options.map((option, index) => button(option, `answer-${number}-${index}`)).join('')}</div>`);
}
function go(scene, { fromHistory = false } = {}) {
  if (replayStage && scene !== `s${replayStage}a` && scene !== `s${replayStage}b`) endReplay();
  if (!canAccess(state, scene)) return notify('앞선 관측을 먼저 마쳐 주세요.');
  // 브라우저 뒤로 가기가 앱 안 앞 화면으로 가도록 화면을 옮길 때마다 기록에 쌓는다(뒤로 가기로 온 이동은 쌓지 않는다).
  if (!fromHistory && scene !== state.scene) history.pushState({ ...history.state, starlightScene: scene }, '');
  if (scene !== 's2a') learningUI.moonAgain = false;
  if (scene !== state.scene) { screenFailure = null; dismissNotice(); learningUI.misses = {}; learningUI.polarisFirst = null; if(learningUI.playback){learningUI.playback.playing=false;learningUI.playback.step=0;learningUI.playback.finished=false;} learningUI.round = 0; learningUI.enteredS1a = false; learningUI.sortPick = null; learningUI.sortTest = null; learningUI.sortFeedback = null; learningUI.sortStreak = 0; learningUI.body = 0; learningUI.selectedStar = null; learningUI.moonMode = 'days'; learningUI.moonStep = 0; learningUI.moonResume = null; learningUI.piece = null; learningUI.inspectedBody = null; learningUI.pendingAdvance = null; hintLevel = 0; }
  state.scene = scene;
  if (/^s[1-5][ab]$/.test(scene)) {
    startActivity(state, scene);
    lastSite = +scene[1];
    if (!state.visited.includes(lastSite)) state.visited.push(lastSite);
  }
  if (scene !== 'home') state.resume = scene;
  persist(); render(); window.scrollTo(0, 0); $('#screen-title')?.focus({ preventScroll: true });
}
// 기록을 지우고 처음 상태로(소리 설정은 남김). 시연 중이거나 복구용 보관에 실패하면 지우지 않는다.
function resetRecords() {
  if (studentSnapshot || !session.backup()) { showSaveWarning(); notify(session.warning || '먼저 시연을 끝내 주세요.'); return false; }
  const settings = { ...state.settings, adminUnlock: false }; useRecord(freshState()); state.settings = settings; claimTurn = { missed: [], solved: 0 }; lastSite = null; pendingRestoration = []; persist(); return true;
}
function action(name) {
  sound.start();
  if (!name.startsWith('concept-') && !name.startsWith('reward-video-')) sound.play(name === 'complete' ? 'success' : name.includes('hint') ? 'hint' : 'click');
  if (name === 'close-modal') return closeModal();
  if (replayStage && (name === 'unlock' || name === 'reset')) endReplay();
  if (name.startsWith('replay-')) { const number = +name.split('-')[1]; if (!state.evidence[number] || studentSnapshot) return; studentSnapshot = state; useRecord(replaySandbox(state, number)); replayStage = number; return go(`s${number}a`); }
  if (name === 'retry-map-assets') { screenFailure = null; return renderAndFocus(); }
  if (name === 'retry-screen-code') {
    history.replaceState({ ...history.state, starlightRetryScene: state.scene }, '');
    return location.reload();
  }
  if (name === 'continue-without-map') return enterSite(nextSite());
  if (name === 'home') return go('home');
  if (name === 'back') return go(state.scene === 'home' ? 'home' : state.scene === 'map' ? 'home' : state.scene.endsWith('b') ? state.scene.slice(0, 2) + 'a' : 'map');
  if (name === 'map' || name === 'results') return go(name);
  // 인증서 → 달 다시 관측: 처음 완성한 기록(evidence)은 그대로 두고, 더 살펴본 날만 지금 기록(drafts)에 더해진다.
  if (name === 'moon-again') { learningUI.moonAgain = true; return go('s2a'); }
  if (name === 'sound') {
    // 켜기를 눌렀는데 세 갈래가 모두 꺼져 있으면 셋 다 켠다(헤더 버튼은 전체 켜기·끄기).
    if (anyAudible()) state.settings.muted = true;
    else { state.settings.muted = false; if (!state.settings.bgm && !state.settings.sfx && !state.settings.voice) Object.assign(state.settings, { bgm: true, sfx: true, voice: true }); }
    persist(); sound.sync(); render(); return;
  }
  if (name === 'settings') return settings();
  if (name === 'new-start' && state.started) {
    if (studentSnapshot) return notify('시연을 끝낸 뒤 새로 시작할 수 있어요.');
    return dialog('기존 탐구 기록을 지우고 새로 시작할까요?', '<p>별명·진행·보상·관찰 기록이 새로 시작해요. 이전 기록은 이 브라우저에 복구용으로 보관하고 소리 설정은 남아요.</p>', element => element.querySelector('[data-action="close-modal"]').focus(), `${button('취소', 'close-modal', 'primary')}${button('기록 지우고 시작', 'confirm-new-start', 'danger')}`);
  }
  if (name === 'confirm-new-start') { if (!resetRecords()) return; render(); }
  if (name === 'new-start' || name === 'confirm-new-start' || name === 'home-continue') { state.started = true; if (!state.intro && completedCount(state) === 0) { persist(); return reduced() || state.introFilm ? showIntro(0) : showIntroFilm(); } state.intro = true; return go(resumeScene()); }
  if (name === 'kit' || name === 'notebook') return kit();
  if (name.startsWith('story-next-')) { const [, , step, replay] = name.split('-'); return showIntro(+step, replay === '1'); }
  if (name === 'story-done') return finishIntro();
  if (name === 'story-replay') return showIntro(0, true);
  if (name === 'movie') return showMovie();
  if (name === 'film-intro') return showIntroFilm(true);
  if (name === 'records') { const records = $('#my-records'); records?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }); records?.focus({ preventScroll: true }); return; }
  if (name === 'bonus-path' && state.scene === 's2b') { openBonus('path', { state, dialog, persist, sound, on, reduced: reduced() }); $('#dialog').addEventListener('close', () => render(), { once: true }); return; }
  if (name.startsWith('bonus-')) return openBonus(name.slice(6), { state, dialog, persist, sound, on, reduced: reduced() });
  if (name === 'hint') { track(state, 'hints'); persist(); return showHint(); }
  if (name === 'more-hint') { hintLevel++; track(state, 'hints'); persist(); return showHint(); }
  if (name.startsWith('activity-round-')) {
    const next = getStageAction(state, learningUI.round);
    if (!next || next.disabled || next.action !== name || next.round === undefined) return;
    if(learningUI.playback){learningUI.playback.playing=false;learningUI.playback.step=0;learningUI.playback.finished=false;}
    learningUI.round = next.round; learningUI.body = 0; learningUI.selectedStar = null; learningUI.piece = null; learningUI.inspectedBody = null; learningUI.pendingAdvance = null;
    render(); window.scrollTo(0, 0); $('#screen-title')?.focus({ preventScroll: true }); return;
  }
  if (name.startsWith('continue-stage-')) {
    const number = +name.split('-').at(-1);
    if (state.scene !== `s${number}b` || !state.evidence[number]) return;
    return go('map');
  }
  if (name === 'next') { const number = +state.scene[1]; if (firstReady(state, number)) return go(`s${number}b`); }
  if (name === 'complete' && replayStage === +state.scene[1]) {
    const number = replayStage; if (!completeStage(state, number)) return notify('루미의 안내를 보고 남은 기록을 완성해 주세요.');
    const solo = replaySolo(state, number); endReplay(solo); go('map');
    return dialog(solo ? '다시 도전 별을 얻었어요!' : '다시 도전 완료!', `<p>${solo ? `${chapters[number - 1].place}에서 도움 없이 해냈어요. 연구 키트의 「나의 성취 기록」에 별이 생겼어요.` : '이번에는 도움을 받았어요. 다음에는 도움 없이 도전해 봐요.'}</p><p>처음 남긴 관측 기록과 보상은 그대로예요.</p>`, null, button('탐구 지도로', 'close-modal', 'primary'));
  }
  if (name === 'complete') { const number = +state.scene[1], fresh = !state.evidence[number]; if (!completeStage(state, number)) return notify('루미의 안내를 보고 남은 기록을 완성해 주세요.'); if(fresh&&!studentSnapshot)pendingRestoration.push(number); persist(); return showConcept(number, () => reward(number), '건너뛰기'); }
  if (name.startsWith('reward-video-')) { const number = +name.split('-').at(-1); return showConcept(number, () => { reward(number); narration.stop(); }, '완료 화면으로'); } // 영상에서 돌아오면 이미 들은 보상 대사를 또 틀지 않는다(「다시 듣기」는 남는다)
  if (name.startsWith('library-')) return showConcept(+name.split('-')[1], () => settings(true), '영상 목록으로');
  if (name.startsWith('concept-')) return showConcept(+name.split('-')[1], state.scene === 'results' ? null : kit, state.scene === 'results' ? '내 연구 결과로' : '연구 키트로');
  if (name === 'unlock') { claimTurn = { missed: [], solved: 0 }; if (studentSnapshot) { useRecord(studentSnapshot); studentSnapshot = null; } else { studentSnapshot = state; useRecord(clone(state)); state.settings.adminUnlock = true; previewCore = { connections: {}, angle: 15, restored: false }; } if (!canAccess(state, state.scene)) state.scene = 'map'; if (!canAccess(state, state.resume)) state.resume = 'map'; persist(); render(); return settings(); }
  if (name === 'reset' && studentSnapshot) return notify('시연을 끝낸 뒤 학생 기록을 초기화할 수 있어요.');
  if (name === 'reset') return dialog('연구 기록을 초기화할까요?', '<p>별명·진행·보상·관찰 기록이 새로 시작해요. 이전 기록은 이 브라우저에 복구용으로 보관하고 소리 설정은 남아요.</p>', element => element.querySelector('[data-action="close-modal"]').focus(), `${button('취소', 'close-modal', 'primary')}${button('기록 지우기', 'confirm-reset', 'danger')}`);
  if (name === 'confirm-reset') { if (resetRecords()) render(); return; }
  if (name.startsWith('proof-')) {
    const core = activeCore(), claim = currentClaim(core), record = +name.split('-')[1], card = $(`[data-action="${name}"]`);
    if (!claim || claimTurn.solved) return;
    const redraw = () => { persist(); render(); $(`[data-action="${name}"]`).focus({ preventScroll: true }); };
    // 아니었던 기록은 지우지 않는다(남은 카드로 답이 드러나지 않게). 그 기록을 크게 펴 본 뒤에 다시 고른다(12-26).
    if (claimTurn.look) {
      claimTurn.look = 0; track(state, 'reviews'); redraw();
      return dialog(chapters[record - 1].record, `<p>코어의 말 · “${claim.wrong}”</p><div class="proof-shots is-large">${evidenceCard(record, state.evidence[record]?.data)}</div>`, null, button('다시 고르기', 'close-modal', 'primary'));
    }
    if (record !== claim.record) {
      track(state, 'retries'); claimTurn.missed.push(record); claimTurn.look = record; redraw();
      return sound.play('retry');
    }
    const from = card.getBoundingClientRect();
    core.connections[record] = record; claimTurn = { missed: [], solved: record }; persist(); renderAndFocus(); sound.play('discover');
    // 고른 카드가 코어 화면으로 들어가는 움직임.
    const proof = $('.claim-proof'), to = proof.getBoundingClientRect();
    if (!reduced()) proof.animate([{ transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height / 2 - to.y - to.height / 2}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    return;
  }
  if (name === 'claim-next') { claimTurn = { missed: [], solved: 0 }; return renderAndFocus(); }
  if (name === 'restore') {
    const core = activeCore();
    if (coreConnected(core) < 5 || !coreAligned(core)) return notify('바늘을 북극성에 맞춰 주세요.');
    if (completedCount(state) < 5) return showMovie();
    if (!coreReady(state)) return notify('바늘을 북극성에 맞춰 주세요.');
    if(!state.core.restored&&!studentSnapshot){pendingRestoration.push(0);lastSite=0;} state.core.restored = true; persist(); render();
    return showMovie();
  }
  if (name.startsWith('challenge-')) return challenge(+name.split('-')[1]);
  if (name.startsWith('guess-')) { const [, number, index] = name.split('-').map(Number); state.guesses[number] = index; persist(); closeModal(false); return go(`s${number}a`); }
  if (name.startsWith('answer-')) { const [, number, answer] = name.split('-').map((value, index) => index ? +value : value); const correct = answer === challenges[number].answer; if (correct) { state.challengeAnswers[number] = 'correct'; if (state.evidence[number]) state.evidence[number].challengeAnswer = 'correct'; persist(); sound.play('success'); } else sound.play('retry'); return dialog(correct ? '탐구 표식을 얻었어요!' : '근거를 다시 살펴봐요.', `<p>${correct ? challenges[number].takeaway : challenges[number].hint}</p>`, null, correct ? button('지도에서 확인', 'map', 'primary') : button('다시 도전', 'challenge-' + number, 'primary')); }
  if (name === 'export') { const anchor = document.createElement('a'); const url = URL.createObjectURL(new Blob([JSON.stringify(studentSnapshot || state, null, 2)], { type: 'application/json' })); anchor.href = url; anchor.download = '별빛-연구기록.json'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 500); }
  if(name==='certificate-png'){const paper=document.querySelector('#starlight-certificate');if(paper)saveCertificatePng(paper,'별빛_관측연구원_인증서.png').then(()=>notify('인증서 PNG를 저장했어요.')).catch(()=>notify('인증서 그림을 불러오지 못했어요. 연결을 확인해 주세요.'));}
  if (name === 'achv-print') { // 교사용 요약 한 장: 화면 밖 종이용 칸만 남기고 인쇄
    const sheet = document.body.appendChild(Object.assign(document.createElement('section'), { id: 'achv-sheet', innerHTML: printSheet(state) }));
    document.body.classList.add('print-achievement'); addEventListener('afterprint', () => { document.body.classList.remove('print-achievement'); sheet.remove(); }, { once: true }); return window.print();
  }
  if (name === 'print') { document.body.classList.add('print-certificate'); addEventListener('afterprint', () => document.body.classList.remove('print-certificate'), { once: true }); window.print(); }
}
const nextSite = () => chapters.find(chapter => !state.evidence[chapter.id])?.id || 0;
function enterSite(number) {
  if (number ? !stageOpen(state, number) : completedCount(state) < 5 && !state.settings.adminUnlock) return notify('앞선 관측을 마치면 이 문이 열려요.');
  lastSite = number;
  // 1·3·5장 처음 들어갈 때 먼저 예상(이미 시작한 옛 저장은 묻지 않는다).
  const guess = stageGuesses[number];
  if (guess && !state.settings.adminUnlock && !state.evidence[number] && !firstReady(state, number) && !state.visited.includes(number) && state.guesses[number] === undefined)
    return dialog('먼저 예상해 봐요', `<p class="guess-question">${guess.question}</p><p class="guess-note">맞고 틀림은 없어요. 관찰한 뒤에 내 예상과 비교해 봐요.</p>`, null, guess.options.map((text, index) => `<button class="btn secondary is-next guess-option" data-action="guess-${number}-${index}">${text}</button>`).join(''));
  if (!state.settings.adminUnlock && (!number || !state.evidence[number])) return go(number ? entryScene(state, number) : 'core');
  const chapter = chapters[number - 1];
  dialog(chapter ? chapter.place : '중앙 관측 코어', `<p>${chapter ? chapter.goal : '코어가 하는 틀린 말을 내 기록으로 바로잡고 연구소를 다시 켜요.'}</p>`, element => {
    on(element.querySelector('#enter-room'), 'click', () => { if (number && !state.visited.includes(number)) state.visited.push(number); go(number ? `s${number}a` : 'core'); });
    if (number) on(element.querySelector('#enter-second'), 'click', () => go(`s${number}b`));
  }, `${number && state.evidence[number] && !studentSnapshot ? button(state.replayStars[number] ? '다시 도전 · 별 받음' : '다시 도전', 'replay-' + number) : ''}${number && state.evidence[number] ? button('선택 도전', 'challenge-' + number) : ''}${number && state.settings.adminUnlock ? '<button class="btn secondary" id="enter-second">비교 활동 시연</button>' : ''}<button class="btn primary" id="enter-room">${chapter ? '관측 시작' : '코어 열기'}</button>`);
}
function screenLoading(map, failure) {
  const title = map ? '별빛 연구소 지도' : '관측실';
  const next = nextSite();
  const directLabel = next === 1 ? '첫 관측 시작' : next ? `${chapters[next - 1].place}로 바로 가기` : '중앙 코어로 바로 가기';
  return `<main class="screen-loading" data-screen-load="${failure || 'pending'}">
    <h1 id="screen-title" tabindex="-1">${title}</h1>
    <p role="${failure ? 'alert' : 'status'}">${failure ? `${map ? '지도를' : '관측실을'} 불러오지 못했어요. 저장한 기록은 그대로예요.` : `${map ? '숲길을' : '관측 도구를'} 준비하고 있어요.`}</p>
    ${failure ? `<div class="screen-loading-actions">${button('다시 열기', failure === 'assets' ? 'retry-map-assets' : 'retry-screen-code', map ? 'secondary' : 'primary')}${map ? button(directLabel, 'continue-without-map', 'primary') : ''}</div>` : ''}
  </main>`;
}
function renderAndFocus() {
  render();
  ($('#screen-title') || $('#world'))?.focus({ preventScroll: true });
}
function updateAfterLoad(signal) {
  if (signal.aborted) return;
  const dialog = $('#dialog');
  if (dialog.open) {
    dialog.addEventListener('close', () => updateAfterLoad(signal), { once: true, signal });
    return;
  }
  const main = app.querySelector('main');
  if (document.activeElement === document.body || main?.contains(document.activeElement)) renderAndFocus();
  else render();
}
function render() {
  startActivity(state);
  narration.stop(); sceneVoiceCleanup(); sceneVoiceCleanup = () => {};
  welcomeCleanup(); welcomeCleanup = () => {};
  closeModal(false); cleanup(); events?.abort(); events = new AbortController();
  document.body.classList.toggle('reduce-motion', reduced());
  const learning = /^s[1-5][ab]$/.test(state.scene), map = state.scene === 'map';
  sound.setCalm(learning); // 읽고 고르는 활동 화면에서는 배경음을 조금 낮춘다(2026-12-05)
  const needsCode = (map && !mapScreen) || (learning && !observationScreen);
  const failure = screenFailure?.scene === state.scene ? screenFailure.kind : null;
  const waiting = needsCode || failure;
  const scene = state.scene, signal = events.signal;
  app.innerHTML = (waiting ? controls() + screenLoading(map, failure) : learning ? observationScreen.learningView(state, controls()) : controls() + (scene === 'home' ? home() : map ? mapScreen.worldMarkup(state, studentSnapshot ? [] : pendingRestoration) : scene === 'core' ? coreView() : resultsView())) + '<dialog id="dialog" aria-labelledby="dialog-title"></dialog>';
  const certificate=app.querySelector('#starlight-certificate');if(certificate)mountCertificateWax(certificate,{label:'별빛 관측\n탐구 인증',reduced:reduced(),onImpact:()=>sound.mapCue('heavy')});
  on($('#dialog'), 'cancel', event => { event.preventDefault(); closeModal(); });
  bindActions(app);
  cleanup = () => {};
  if (needsCode && !failure) {
    waitForScreen(map ? loadMapScreen() : loadObservationScreen(), signal).then(module => {
      if (map) mapScreen = module;
      else observationScreen = module;
      updateAfterLoad(signal);
    }, () => {
      if (signal.aborted) return;
      screenFailure = { scene, kind: 'code' };
      updateAfterLoad(signal);
    });
  }
  if (scene !== 'core' && !claimTurn.look) claimTurn = { missed: [], solved: 0 };
  if (!waiting && learning) sound.preloadActivity?.();
  if (!waiting && learning) cleanup = observationScreen.mountLearning(app, { state, save: persist, render, notify, quiet: dismissNotice, dialog, on, refresh, sound, narration, onFeedback: syncFeedbackVoice });
  if (!waiting && map) {
    const restoredSites = studentSnapshot ? [] : pendingRestoration.slice();
    // 발자국·열림 소리는 늘 미리 받고, 전투 효과음은 지도에 남은 악당이 있을 때만 받는다.
    sound.preload(!state.settings.adminUnlock && chapters.some(c => state.evidence[c.id] && (state.mapHits?.[c.id] ?? 0) < 3));
    const opened = newlyOpenSites();
    const world = mapScreen.mountWorld($('#world'), state, {
      lastSite, restoredSites, save: persist, tone:(kind,hits)=>sound.mapCue(kind,hits), say: villainVoice, onStep: sound.step, onHint: showHint, onStatus: notify, onSite: enterSite,
      // 성취 카드: 악당의 세 번째 타격이 저장되면 퇴장 뒤 카드가 뜬다. 목소리 중에는 효과음이 나지 않으므로 악당의 퇴장 대사가 끝난 뒤에 뜬다.
      // 카드가 열린 동안 #app이 inert라 지도·악당·파이널 영상이 기다린다.
      onMapHits: (before, patch) => mapScreen.awardRewardCards(before, patch, { hits: () => state.mapHits, open: () => state.scene === 'map' && !!$('#world'), sound: name => sound.mapCue(name), masked: () => !['idle', 'muted', 'error'].includes(narration.state.status), reduced: reduced() }),
      onReady: () => {
        pendingRestoration.splice(0, restoredSites.length);
        if (opened) announceOpen(signal);
        if (document.activeElement === document.body) $('#world')?.focus({ preventScroll: true });
      },
      onError: () => {
        screenFailure = { scene, kind: 'assets' };
        world.dispose();
        updateAfterLoad(signal);
      },
    });
    // 지도 복구 작업대: 탐구를 마친 구역만 직접 복구(보상 상호작용, 학습 판정과 분리). 교사 시연은 저장하지 않는다.
    if (completedCount(state)>0 || state.settings.adminUnlock) mapScreen.mountRepair($('#world'), { state, save: persist, kind: 'focus', preview: state.settings.adminUnlock, available: chapters.filter(c => state.settings.adminUnlock || state.evidence[c.id]).map(c => ({ id: c.id - 1, label: c.place })) });
    cleanup = () => world.dispose();
  }
  if ($('#calibration')) mountCalibration();
  if (!waiting && (learning || map || scene === 'core')) holdStill($('main'), signal); // 끌기가 있는 화면
  syncFeedbackVoice(app.querySelector('#planet-feedback, #classification-feedback'));
  refresh(); sound.sync(); syncMusic();
  if (state.scene === 'core' && completedCount(state) === 5 && !state.core.restored && !state.core.reportSeen) finalReport();
}
// 스테이지 열림 소리: 열린 시설(관측소 1~5, 중앙 코어 0)을 메모리에 들고, 지도에 새로 열린 곳이 보이면 한 번 낸다.
// 앱을 열 때 이미 열린 곳은 알린 것으로 치므로 새로고침·재방문 때는 다시 나지 않는다. 교사 시연(전체 해금)은 알리지 않는다.
const openSites = s => [0, ...chapters.map(c => c.id)].filter(n => n ? stageOpen(s, n) : completedCount(s) === 5);
let knownOpen = new Set(openSites(state));
function newlyOpenSites() {
  if (state.settings.adminUnlock) return false;
  const now = openSites(state), fresh = now.some(n => !knownOpen.has(n));
  knownOpen = new Set(now);
  return fresh;
}
// 완료음·보상 창·대사가 끝난 뒤에 낸다: 지도가 그려지고 0.4초 뒤부터, 창이 없고 목소리가 쉬는 첫 순간(최대 8초 기다림).
function announceOpen(signal) {
  const begin = performance.now();
  const check = () => {
    if (signal.aborted) return;
    const busy = !!document.querySelector('dialog[open]') || !!app.closest('[inert]') || app.inert || !['idle', 'muted', 'error'].includes(narration.state.status);
    if (!busy) return sound.stageOpen();
    if (performance.now() - begin < 8000) setTimeout(check, 150);
  };
  setTimeout(check, 400);
}
function mountCalibration() {
  const core = activeCore(), dial = $('#calibration'), input = $('#core-angle'), locked = () => coreConnected(core) < 5 || core.restored;
  input.disabled = locked();
  const set = (angle, keep) => {
    core.angle = ((Math.round(angle / 5) * 5) % 360 + 360) % 360;
    input.value = core.angle; $('#core-angle-value').textContent = core.angle + '°';
    $('#calibration-pointer').style.transform = `rotate(${core.angle}deg)`;
    dial.setAttribute('aria-valuenow', core.angle);
    const ready = !locked() && coreAligned(core);
    dial.classList.toggle('is-aligned', ready);
    const status = $('#calibration-status'), text = calibrationStatus(core);
    if (status.textContent !== text) status.textContent = text;
    if ($('#restore-core')) $('#restore-core').disabled = !ready;
    if (keep) persist();
  };
  const pointerAngle = event => { const box = dial.getBoundingClientRect(); return Math.atan2(event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY) * 180 / Math.PI; };
  // 안내 글의 줄 수가 바뀌면 돌림판이 몇 px 옮겨진다. 그래서 각도는 손짓이 온 그때 재어 둔다.
  const hand = leadFinger(), angles = new WeakMap(), measure = event => { angles.set(event, pointerAngle(event)); return event; }; let raw = 0;
  on(input, 'input', event => set(+event.target.value, true));
  app.querySelectorAll('[data-core-step]').forEach(button=>on(button,'click',()=>{if(!locked())set(core.angle+Number(button.dataset.coreStep),true);}));
  // The ring turns by the change in finger angle, so a tap alone never jumps the needle.
  on(dial, 'pointerdown', event => { if (locked()) return notify(calibrationStatus(core)); event.preventDefault(); hand.down(measure(event)); raw = core.angle; if (event.pointerType === 'mouse') dial.setPointerCapture(event.pointerId); dial.classList.add('is-turning'); });
  on(dial, 'pointermove', event => { const last = hand.move(measure(event)); if (!last) return; let delta = angles.get(event) - angles.get(last); if (delta > 180) delta -= 360; if (delta < -180) delta += 360; raw += delta; set(raw); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(dial, type, event => { if (!hand.up(event)) return; dial.classList.remove('is-turning'); persist(); if (coreAligned(core) && !locked()) sound.play('place'); });
  on(dial, 'keydown', event => { const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[event.key]; if (step && !locked()) { event.preventDefault(); set(core.angle + step, true); } });
}
// 캡처 단계에서 받아, 지도 방향 버튼처럼 이벤트를 멈추는 곳을 처음 눌러도 배경음이 시작된다.
document.addEventListener('pointerdown', () => sound.start(), true);
document.addEventListener('keydown', () => sound.start(), true);
bindPalmTap(document);
// 파이널 창이 열리면 파이널 곡으로 넘어간다. 카드 완성 징글이 아직 울리면 끊지 않고 곡을 0에서 올린다(sound.js).
document.addEventListener('map-finale', event => { mapFinaleOpen = !!event.detail; syncMusic(); });
render();
// 브라우저 뒤로 가기: 활동 → 지도 → 시작 화면 순서로 앞 화면에 가고, 시작 화면에서 한 번 더 누르면 평소처럼 앱을 나간다.
// 처음 열 때(새로고침이 아닐 때) 시작 화면·지도를 기록 아래에 깔아 둔다. 진행 저장은 건드리지 않는다.
if (!history.state?.starlightScene) {
  const below = state.scene === 'home' ? [] : ['map', 'home'].includes(state.scene) ? ['home'] : ['home', 'map'];
  history.replaceState({ ...history.state, starlightScene: below[0] || state.scene }, '');
  for (const scene of [...below.slice(1), state.scene].slice(below.length ? 0 : 1)) history.pushState({ ...history.state, starlightScene: scene }, '');
}
addEventListener('popstate', event => {
  const target = event.state?.starlightScene;
  if (!target) return;
  // 창이 열려 있을 때의 뒤로 가기는 닫기 단추처럼 창만 닫는다(12-22). 한 칸 지나간 기록을 다시 쌓아 화면은 그대로 둔다.
  if ($('#dialog')?.open) { closeModal(); if (target !== state.scene) history.pushState({ ...history.state, starlightScene: state.scene }, ''); return; }
  if (target === state.scene) return;
  if (canAccess(state, target)) return go(target, { fromHistory: true });
  history.replaceState({ ...history.state, starlightScene: 'map' }, '');
  go('map', { fromHistory: true });
});
if (loaded.warning) { notify(loaded.warning); showSaveWarning(); }
// 오프라인 재방문: 배포 빌드에서만 서비스워커를 쓴다(public/sw.js). 자리 잡기 전에 받은 파일 목록도 넘겨 저장하게 한다.
if (import.meta.env?.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(reg => reg.active?.postMessage({ cacheUrls: performance.getEntriesByType('resource').map(entry => entry.name) })).catch(() => {}); });
}
