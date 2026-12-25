import { bodies, labBodies, chapters, patternRegions, solarOrder, unnamedPlanets } from './data.js';
import { freshState, firstReady, stageReady, photoReady, validCaptureDays } from './state.js';
import { createChoiceLock } from './choice-lock.js';
import { planetSpots, spotsLeft } from './planet-spots.js';
import { cloudyDays, isCloudy, discoveryProgress } from './discovery-route.js';
import { needsShield } from './learning-flow.js';

const regions = ['cassiopeia', 'dipper'];
const hasFinal = word => (word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0;
const hasText = value => typeof value === 'string' && value.trim().length >= 3;
const comparisonReady = card => hasText(card.observation) && new Set(card.spots
  .filter(spot => Number.isFinite(spot.x) && Number.isFinite(spot.y) && Math.hypot(spot.x - 50, spot.y - 50) < 49)
  .map(spot => `${spot.x}:${spot.y}`)).size >= 2;
const predictionReady = value => value.original && Number.isFinite(value.original.amount) &&
  value.original.amount >= 0 && value.original.amount <= 100 && ['left', 'right'].includes(value.original.side) &&
  value.revealed && value.overlay && hasText(value.reflection);
const lineCount = (lines, stars) => new Set((lines || []).filter(line => line.length === 2 &&
  line[0] !== line[1] && line.every(id => stars.includes(id))).map(line => [...line].sort().join(':'))).size;

// This only chooses the next useful UI action. State remains the authority for completion.
const lockedReasons = {
  s1a: '배율을 바꿔 사진 2장을 담으면 열려요.',
  s1b: '서로 다른 두 곳을 눌러 비교하고, 맞는 문장을 고르면 열려요.',
  s2b: '달 모양을 예상하고, 관측과 비교한 문장을 고르면 열려요.',
  s3a: '여섯 행성의 특징을 모두 찾아 기록하면 열려요.',
  s3b: '행성을 태양에서 가까운 순서대로 모두 놓으면 열려요.',
  s4a: '태양빛을 가린 채 여섯 천체를 모두 놓아 보고, 가림판을 치우면 열려요.',
  s4b: '여덟 천체를 별·행성 칸에 모두 나누면 열려요.',
  s5b: '선을 두 개 이상 이어 저장하고, 기준선과 비교하면 열려요.',
};
// 2a: 몇 번 더 담으면 되는지, 어느 쪽 날이 빠졌는지 지금 기록으로 말한다(state.js firstReady와 같은 조건).
const moonReason = captures => {
  const days = validCaptureDays(captures);
  return days.length < 6 ? `달을 ${6 - days.length}번 더 담으면 열려요.` : `15일째 ${days.some(day => day < 15) ? '뒤' : '앞'}의 날도 담으면 열려요.`;
};
// 두 배율 사진을 담은 뒤 「달 자체가 커졌을까」 문장을 아직 고르지 않았는지.
// 이미 표면 비교를 시작했거나 1장을 마친 옛 저장에는 다시 묻지 않는다(저장한 진행 유지).
export const zoomNotePending = state => firstReady(state, 1) && !hasText(state.drafts.moon.zoomNote) &&
  !state.evidence[1] && !state.drafts.moon.comparisons.some(card => card.spots.length);
// 2a(12-22): 흐린 날을 「관측 못함」으로 아직 적지 않았는지. 달라진 모습을 골랐거나 2b 예상을 시작했거나 2장을 마친 옛 저장에는 다시 묻지 않는다.
// 흐린 날을 모두 달 그림으로 담아 둔 옛 저장은 적을 날이 없으므로 막지 않는다.
export const cloudPending = state => {
  const p = state.drafts.phases;
  return !p.cloudy.length && cloudyDays.some(day => isCloudy(p, day)) && !hasText(p.changeNote) && !state.evidence[2] &&
    !Object.values(p.predictions).some(item => item?.revealed || hasText(item?.reflection));
};
// 2a: 지금 보는 날이 흐린 날이고 아직 한 번도 「관측 못함」을 적어 보지 않았는지(처음 만난 흐린 날에만 어떻게 적을지 묻는다).
export const cloudAsking = phases => isCloudy(phases, phases.day) && !phases.cloudy.length;
// 2a: 여섯 날을 다 담은 뒤 달라진 모습을 아직 고르지 않았는지. 2장을 마쳤거나 2b 예상을 시작한 저장은 다시 묻지 않는다.
export const changeNotePending = state => firstReady(state, 2) && !cloudPending(state) && !hasText(state.drafts.phases.changeNote) && !state.evidence[2] &&
  !Object.values(state.drafts.phases.predictions).some(p => p?.revealed || hasText(p?.reflection));
// 4a: 가림판을 치운 뒤 두 무리의 빛이 어디서 오는지 아직 고르지 않았는지.
// 이미 이름표 붙이기를 시작했거나 4장을 마친 옛 저장에는 다시 묻지 않는다(저장한 진행 유지).
export const lightConclusionPending = state => {
  const trial = state.drafts.classification.lightTrial;
  return !!trial && firstReady(state, 4) && !hasText(trial.conclusion) && !state.evidence[4] &&
    !Object.values(state.drafts.classification.answers).some(answer => answer?.kind || answer?.reason); // 저장 정리는 여덟 칸을 빈 값으로 채운다
};
// 5a: 두 별 무리 가운데 놓인 모양을 아직 고르지 않은 곳이 있는지. 5장을 마쳤거나 별 잇기를 시작한 저장은 다시 묻지 않는다.
const shapesPending = state => Object.keys(patternRegions).some(region => shapePending(state, region)) &&
  !state.evidence[5] && !Object.values(state.drafts.pattern.cases).some(card => card?.original);
// 5a: 별 무리를 살펴본 뒤 「놓인 모양」 문장을 아직 고르지 않았는지.
// 그 단계를 이미 지난 옛 저장은 복원할 때 「이전 기록」으로 채워져 다시 묻지 않는다(state.js LEGACY_SHAPE).
export function shapePending(state, region) {
  const p = state.drafts.pattern;
  return !hasText(p.shapes?.[region]) && patternRegions[region].stars.filter(id => p.observed.includes(id)).length >= 2;
}
// 틀리면 잠그고 근거를 한 번 다시 보면 여는 자리(12-26). 저장하지 않고 횟수도 세지 않는다.
// 기록(state)마다 따로 두어서, 지도로 나갔다 와도 풀리지 않고 새로 시작·다시 도전·교사 시연에는 넘어가지 않는다.
const locks = new WeakMap();
export function lockOf(state, key) {
  if (!locks.has(state)) locks.set(state, {});
  return locks.get(state)[key] ||= createChoiceLock({ pick: ['pick'], look: ['look'] });
}
// 물음마다 다시 볼 곳. 답은 말하지 않는다. still: 눌러도 바뀌는 것이 없는 그림이라 learning.js가 잠긴 동안만 누를 수 있게 만든다.
const lookAgain = {
  s1a: { target: '.zoom-compare', text: '두 사진을 눌러 달의 무늬를 다시 견주어 봐요.', still: true },
  s1b: { target: '.comparison-grid', text: '확대 그림을 눌러 두 곳을 다시 견주어 봐요.', still: true },
  cloud: { target: '#phase-moon', text: '하늘 그림을 눌러 무엇이 보이는지 다시 봐요.', still: true },
  s2a: { target: '#capture-strip', text: '모은 달 그림을 눌러 처음부터 차례로 다시 봐요.', still: true },
  s2b: { target: '[data-learning="overlay-phase"]', text: '‘겹쳐서 비교’를 눌러 두 달을 다시 견주어 봐요.' },
  s3b: { target: '[data-learning="solar-note"]', text: '‘조사 자료’를 열어 태양까지 거리를 다시 봐요.' },
  s4a: { target: '[data-shield]', text: '가림판을 다시 움직여 천체가 어떻게 되는지 봐요.' },
  s5a: { target: '#star-view', text: '별을 눌러 어떻게 놓여 있는지 다시 봐요.' },
  s5b: { target: '[data-learning="toggle-reference"]', text: '‘기준선 보기’를 눌러 선과 별을 다시 봐요.' },
};
// 다 마친 뒤 복습(evidence), 북극성 찾기, 선택 탐구에는 걸지 않는다.
const questionKey = (state, round) => state.evidence[+state.scene[1]] || state.scene === 's3b' && round === 1 || state.scene === 's5a' && round === 2 ? ''
  : state.scene === 's2a' && cloudAsking(state.drafts.phases) ? 'cloud' : lookAgain[state.scene] ? state.scene : '';
export function questionLock(state, round = 0) {
  const key = questionKey(state, round);
  return key ? lockOf(state, ['s1b', 's2b', 's5a', 's5b'].includes(key) ? `${key}-${round}` : key) : null; // 묶음이 둘인 활동은 묶음마다 따로
}
// 2b: 예상을 한 번이라도 만졌는지. 새로고침하면 만진 표시는 사라지므로 처음 모양과 달라졌는지도 본다.
export function predictionTouched(state, ui, round) {
  const [mine, start] = [state, freshState()].map(s => s.drafts.phases.predictions[round ? 24 : 14]);
  return !!ui.predictionAdjusted?.[round] || mine.amount !== start.amount || mine.side !== start.side;
}
// 활동을 마쳤을 때, 방금 본 것을 한 문장으로 되짚는다.
// 12-12 T1(조작 화면 80자): 2a·3b·4a는 화면에 남은 그림·이름표와 겹치는 말을 빼고 짧게 둔다.
const recaps = {
  s1a: '배율을 높이니 같은 달이 더 크게 보였어요.',
  s1b: '달 표면에는 밝은 곳과 어두운 곳, 둥근 구덩이가 있어요.',
  s2a: '달의 모양은 날마다 달라 보여요.',
  s2b: '달은 오른쪽부터 차올랐다가 왼쪽만 남았어요.',
  s3a: '행성마다 표면, 구름, 고리의 모습이 달랐어요.',
  s3b: '수성이 가장 가깝고 해왕성이 가장 멀어요.',
  s4a: '가리면 별만 계속 빛나요.',
  s4b: '별은 스스로 빛나고, 행성은 태양빛을 반사해요.',
  s5b: '선은 사람이 이은 것이고, 별은 제자리에 있어요.',
};
// 1·3·5장에 들어가기 전에 먼저 예상한다(2·4장은 활동 안에 예상이 있다). 맞고 틀림이 없고, 장을 마치면 확인한 것과 나란히 보여 준다.
export const stageGuesses = {
  1: { question: '망원경 배율을 높이면 달은 어떻게 보일까요?', options: ['더 크고 자세하게 보일 거예요.', '그대로 똑같이 보일 거예요.'], found: '배율을 높이니 같은 달이 더 크게, 표면 무늬가 더 자세히 보였어요.' },
  3: { question: '태양계의 행성들은 모두 비슷하게 생겼을까요?', options: ['저마다 모습이 다를 거예요.', '모두 비슷하게 생겼을 거예요.'], found: '행성마다 표면, 구름, 고리의 모습이 달랐어요.' },
  5: { question: '북쪽 하늘의 별들은 어떻게 놓여 있을까요?', options: ['어떤 모양을 이루며 놓여 있을 거예요.', '아무렇게나 흩어져 있을 거예요.'], found: '별들이 지그재그와 국자 모양으로 놓여 있었고, 그 모양으로 북극성을 찾았어요.' },
};
export function getStageAction(state, round = 0) {
  if (!/^s[1-5][ab]$/.test(state.scene)) return null;
  const number = +state.scene[1], first = state.scene.endsWith('a'), drafts = state.drafts;
  const cloud = state.scene === 's2a' && cloudPending(state);
  const ask = cloud || state.scene === 's1a' && zoomNotePending(state) || state.scene === 's2a' && changeNotePending(state) || state.scene === 's4a' && lightConclusionPending(state) || state.scene === 's5a' && shapesPending(state);
  const ready = (first ? firstReady(state, number) : stageReady(state, number)) && !ask;
  // 「다음」 대신 갈 곳의 이름(T3): 달 표면 비교로, 태양계 만들기로 … 잠겨 있을 때도 같은 이름을 보여 준다.
  const nextStep = chapters[number - 1].steps[1], toward = !hasFinal(nextStep) || (nextStep.charCodeAt(nextStep.length - 1) - 0xac00) % 28 === 8 ? '로' : '으로'; // ㄹ 받침도 「로」
  // 12-22 3차: 2장은 예상·비교를 마친 뒤 달빛 길(날짜에 맞는 달을 들고 문 여섯 개 열기)을 달려야 기록이 완성된다. 이미 기록을 받은 옛 저장은 그대로.
  const run = state.scene === 's2b' && state.bonus?.path !== 'done' && !state.evidence[2];
  const result = { label: first ? nextStep + toward : run ? '달빛 길 달리기' : '연구 기록 완성', action: first ? 'next' : run && ready ? 'bonus-path' : 'complete', disabled: !ready };
  if (ready) return result;
  // 잠긴 단추를 누르면 알려 주는 여는 방법 한 줄(application.js tellLock).
  if (cloud && firstReady(state, 2)) result.reason = '흐린 날도 살펴보고 기록하면 열려요.';
  else if (ask && !cloud) result.reason = { s2a: '여섯 날의 달이 어떻게 달라졌는지 고르면 열려요.', s4a: '두 무리의 빛이 어디서 오는지 고르면 열려요.', s5a: '별 무리가 놓인 모양을 고르면 열려요.' }[state.scene] || '두 사진을 비교한 문장을 고르면 열려요.';
  else if (state.scene === 's2a') result.reason = moonReason(drafts.phases.captures);
  else if (state.scene === 's5a') result.reason = round === 2 ? '북극성을 찾으면 열려요.' : '별을 하나씩 눌러 살펴보면 열려요.';
  else result.reason = lockedReasons[state.scene];
  if (questionLock(state, round)?.locked) result.reason = lookAgain[questionKey(state, round)].text; // 잠긴 동안에는 빛나는 곳과 같은 말(12-26)
  let done, labels;
  switch (state.scene) {
    case 's1b':
      done = drafts.moon.comparisons.map(comparisonReady);
      labels = ['첫 비교 카드로', '다음 비교 카드로'];
      break;
    case 's2b':
      done = [14, 24].map(day => predictionReady(drafts.phases.predictions[day]));
      labels = ['14일째 예상으로', '24일째 예상으로'];
      break;
    case 's3b':
      done = [solarOrder.every((id, index) => drafts.planets.order[index] === id), true];
      labels = ['행성 순서 맞추기', '선택 탐구'];
      break;
    case 's5a':
    {
      // 두 무리에서 각각 2개 이상, 모두 6개를 채웠으면 남은 북극성 찾기로 바로 안내한다.
      const counts = regions.map(region => patternRegions[region].stars.filter(id => drafts.pattern.observed.includes(id)).length);
      const enough = counts.every(count => count >= 2) && counts[0] + counts[1] >= 6;
      done = [(enough || counts[0] >= 3) && !shapePending(state, 'cassiopeia'), (enough || counts[1] >= 3) && !shapePending(state, 'dipper'), !!drafts.pattern.polaris?.found];
    }
      labels = ['위쪽 별 무리로', '아래쪽 별 무리로', '북극성 찾기로'];
      break;
    case 's5b':
      done = regions.map(region => {
        const value = drafts.pattern.cases[region], stars = patternRegions[region].stars;
        return lineCount(value.original, stars) >= 2 && lineCount(value.lines, stars) >= 2 && value.compared && hasText(value.reflection);
      });
      labels = ['위쪽 별 패턴으로', '아래쪽 별 패턴으로'];
      break;
    default: return result;
  }
  const current = Math.max(0, Math.min(done.length - 1, round || 0)), other = done.findIndex((value, index) => !value && index !== current);
  if (done[current] && other >= 0) return { label: labels[other], action: `activity-round-${other}`, disabled: false, round: other };
  if (other >= 0) result.label = labels[other];
  return result;
}

// 지도에서 장에 들어갈 화면. 첫 활동의 「다음」이 열려 있을 때만 둘째 활동으로 간다(문장을 고르지 않고 지도로 나갔다 와서 넘어가지 않게).
export function entryScene(state, number) {
  const next = getStageAction({ ...state, scene: `s${number}a` });
  return `s${number}${next.action === 'next' && !next.disabled ? 'b' : 'a'}`;
}

// 화면의 「다음」 단추. 인증서의 「달 다시 관측」으로 들어온 2a에서는 인증서로 돌아가는 단추가 된다.
export const stageNext = (state, ui) => ui.moonAgain && state.scene === 's2a' ? { label: '인증서로 돌아가기', action: 'results', disabled: false } : getStageAction(state, ui.round);

export function getLearningGuide(state, ui) {
  const round = ui.round || 0, d = state.drafts;
  if (questionLock(state, round)?.locked) return lookAgain[questionKey(state, round)];
  const next = getStageAction(state, round);
  if (state.scene === 's2a') {
    // 흐린 날 질문은 2장을 이미 마친 저장에서도 먼저 안내한다(다음 단추가 열려 있어도).
    const p = d.phases, day = discoveryProgress(p.captures, p.cloudy).next;
    if (cloudAsking(p)) return { target: '.reflection-choices', text: '관측일지에 어떻게 적을까요?' };
    // 인증서의 「달 다시 관측」: 완료 안내 대신 흐린 날 → 두 날 비교 → 다른 날 살펴보기 차례로 안내한다.
    if (ui.moonAgain) {
      if (isCloudy(p, p.day) && !p.cloudy.includes(p.day)) return { target: '#capture-phase', text: '구름에 가린 날이에요. 관측 못함으로 적어요.' };
      if (day !== undefined) return { target: `[data-learning="seek-day-${day}"]`, text: '날짜를 눌러 그날의 달을 살펴봐요.' };
      return p.compare.note ? { target: '#phase-day', text: '막대로 다른 날의 달도 살펴보고 담아 봐요.' } : { target: '#phase-compare', text: '날짜가 다른 두 달 그림을 골라 비교해요.' };
    }
  }
  if (state.scene === 's5a' && round === 2) {
    const p = d.pattern.polaris;
    if (p.found) return { target: next.disabled ? '#star-view' : '#stage-next', text: '두 별 간격의 약 5배! 북극성은 북쪽을 알려 줘요.' };
    if (ui.polarisHint) return { target: '#star-view', text: ui.polarisHint };
    if (p.pointers.length < 2) return { target: '#star-view', text: ui.polarisFirst || p.pointers.length ? '국자 끝의 나머지 별 하나도 눌러요.' : '국자 모양에서 손잡이 반대쪽 끝의 두 별을 눌러요.' };
    if (!ui.polarisGuess) return { target: '#star-view', text: '이 두 별을 이어 쭉 가면 북극성이에요. 어디쯤일지 깃발을 꽂아요.' };
    return { target: '#star-view', text: '노란 손잡이를 끌어 한 칸씩 늘여 봐요.' };
  }
  if (state.scene === 's3b' && round === 1 && !['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].every(id => d.planets.groups[id]))
    return ui.piece ? { target: '.group-targets', text: '겉모습이 닮은 무리를 골라요. (선택 탐구)' } : { target: '.piece-tray', text: '선택 탐구예요. 행성을 골라 닮은 무리에 넣어 봐요.' };
  if (next?.action === 'bonus-path') return { target: '#stage-next', text: '날짜에 맞는 달을 들고, 달빛 길의 문을 차례로 열어요.' };
  if (next && !next.disabled) return { target: '#stage-next', text: next.round === undefined ? recaps[state.scene] || '관측을 마쳤어요.' : '기록했어요. 다음으로 넘어가요.' };
  switch (state.scene) {
    case 's1a': {
      const m = d.moon;
      if (zoomNotePending(state)) return { target: '.reflection-choices', text: '두 사진을 비교하고 맞는 문장을 골라요.' };
      if (Math.abs(m.x) > 12 || Math.abs(m.y) > 12) return { target: '#scope-drag', text: '달을 손가락으로 끌어 가운데 원에 놓아요.' };
      if (Math.abs(m.focus - 72) > 12) return { target: '#moon-focus', text: '초점 막대로 달을 선명하게 맞춰요.' };
      const sameZoom = m.photos.some((p, index) => index !== round && Math.abs(p.zoom - m.zoom) < .09);
      if (!photoReady(m) || sameZoom) return { target: '#moon-zoom', text: '배율 막대를 움직여 크기를 바꿔요.' };
      if (round === 1 && !m.photos[0]) return { target: '[data-learning="round-0"]', text: '‘전체 모습’에서 첫 사진을 담아요.' };
      return { target: '#capture-moon', text: '선명해진 달을 사진으로 남겨요.' };
    }
    case 's1b':
      return d.moon.comparisons[round].spots.length < 2
        ? { target: '#surface-moon', text: '달 표면에서 서로 다른 두 곳을 눌러요.' }
        : { target: '.reflection-choices', text: '두 확대 그림을 비교하고 맞는 문장을 골라요.' };
    case 's2a': {
      const day = discoveryProgress(d.phases.captures, d.phases.cloudy).next;
      if (changeNotePending(state)) return { target: '.reflection-choices', text: '여섯 날의 달을 보고 맞는 문장을 골라요.' };
      if (isCloudy(d.phases, d.phases.day) && !d.phases.cloudy.includes(d.phases.day)) return { target: '#capture-phase', text: '구름에 가린 날이에요. 관측 못함으로 적어요.' };
      if (day === undefined) return { target: '#capture-phase', text: '막대로 다른 날도 살펴보고 담아 봐요.' };
      return { target: `[data-learning="seek-day-${day}"]`, text: `${day}일째를 눌러 달을 담아요.` };
    }
    case 's2b':
      return d.phases.predictions[round ? 24 : 14].revealed
        ? { target: '.reflection-choices', text: '두 그림을 비교해 맞는 문장을 골라요.' }
        : predictionTouched(state, ui, round) ? { target: '[data-learning="reveal-phase"]', text: '예상을 저장하고 관측 자료와 비교해요.' }
          : { target: '.prediction-adjust', text: `${round ? 24 : 14}일째 달은 어떤 모양일까요? 앞의 기록을 보고 만들어요.` };
    case 's3a':
      if (!ui.three && !d.planets.records[d.planets.selected] && !ui.revealed?.[d.planets.selected]) return { target: '.planet-fog', text: '구름을 문질러 행성을 드러내요.' };
      if (unnamedPlanets.includes(d.planets.selected)) {
        const found = ui.spots?.[d.planets.selected] || [];
        if (d.planets.records[d.planets.selected]) return { target: '#planet-names', text: '이 행성의 이름을 찾았어요.' };
        return found.some(index => planetSpots[d.planets.selected][index].proof) ? { target: '#planet-names', text: '찾은 특징과 맞는 이름을 골라요.' }
          : ui.three ? { target: '#planet-viewer', text: '이리저리 돌려 반짝이는 곳을 찾아요.' } : { target: '.planet-marks', text: '반짝이는 곳을 눌러 특징을 찾아요.' };
      }
      if (ui.three && !d.planets.records[d.planets.selected] && spotsLeft(d.planets.selected, ui.spots?.[d.planets.selected]) > 0) return { target: '#planet-viewer', text: '옆으로, 위아래로 돌려 반짝이는 곳 세 군데를 찾아요.' };
      return { target: '#planet-feature', text: '행성 그림에서 보이는 특징을 골라요.' };
    case 's3b':
      if (round === 0 && d.planets.order.every(Boolean) && !ui.piece)
        return { target: '.orbit-board', text: '다시 살펴볼 자리를 눌러 행성을 꺼내요.' };
      return ui.piece
        ? { target: round ? '.group-targets' : '.orbit-board', text: round ? '어울리는 무리를 골라요.' : '태양과의 거리를 비교해 놓을 자리를 골라요.' }
        : { target: '.piece-tray', text: '아래에서 놓을 행성을 골라요.' };
    case 's4a': {
      // 예상 → 가림판으로 가리기 → 가린 채 여섯 천체를 하나씩 → 가림판 치우기
      const trial = d.classification.lightTrial, blocked = trial?.blocked ?? !!ui.lightBlocked;
      if (lightConclusionPending(state)) return { target: '.reflection-choices', text: '두 무리는 빛이 어디서 올까요? 골라 봐요.' };
      if (trial && !trial.prediction) return { target: '.light-predictions', text: '가림판으로 태양빛을 막으면 어떻게 될까요? 먼저 예상해요.' };
      const body = labBodies.find(item => !d.classification.viewed.includes(item.id));
      if (body && !blocked) return { target: '[data-shield]', text: '가림판을 끌어 태양빛이 가는 길을 막아요.' };
      if (body) return { target: `[data-learning="body-${body.id}"]`, text: '가린 채로 천체를 하나씩 눌러요. 빛나나요, 어두워지나요?' };
      return { target: '[data-shield]', text: blocked ? '이제 가림판을 치워요. 행성은 어떻게 될까요?' : '가림판으로 한 번 가렸다가 치워 봐요.' };
    }
    case 's4b': {
      const c = d.classification, left = bodies.filter(body => c.answers[body.id]?.kind !== body.kind), picked = left.find(body => body.id === ui.sortPick);
      if (needsShield(c, picked)) return { target: '.shield-spot', text: '처음 보는 빛이에요. 가림판 자리에 먼저 놓아 봐요.' };
      // 방금 틀린 천체는 가림판 자리에서 다시 가려 본 뒤에 칸 고르기로 돌아간다.
      if (picked && lockOf(state, 's4b-' + picked.id).locked) return { target: '.shield-spot', text: '가림판 자리를 눌러 다시 가려 봐요.' };
      if (picked) return { target: '.sort-bins', text: '별일까요, 행성일까요? 칸을 골라요.' };
      return { target: '.sort-tray', text: left.every(body => body.mystery) ? '처음 보는 빛이 남았어요. 하나를 골라요.' : '천체를 별·행성 칸에 끌어 놓아요.' };
    }
    case 's5a':
      return shapePending(state, regions[round])
        ? { target: '.reflection-choices', text: '별들이 어떤 모양으로 놓여 있나요? 맞는 문장을 골라요.' }
        : { target: '#star-view', text: '별을 하나씩 눌러 살펴봐요. 어떤 모양으로 놓여 있을까요?' };
    case 's5b': {
      const card = d.pattern.cases[regions[round]];
      if (card.lines.length < 2) return { target: '#star-view', text: '별을 차례로 눌러 나만의 선 두 개를 이어요.' };
      if (card.original) return { target: '.reflection-choices', text: '내 선과 노란 기준선을 비교하고 맞는 문장을 골라요.' };
      return { target: '[data-learning="compare-pattern"]', text: '내 패턴을 저장하고, 옛사람들이 이은 기준선과 비교해요.' };
    }
    default: return null;
  }
}
