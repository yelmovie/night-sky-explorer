import { discoveryRoute, isCloudy } from './discovery-route.js';
import './discovery-route.css';
import { representativeDays, moonRecordStrip } from './observation-records.js';
import { lunarModelVoice } from './lunar-model.js';
import { moonSVG, lunarPhaseSVG, observedMoonSVG, phase, litWord } from './drawing.js';
import { learnButton as b, range, imageFor, icon, foldNote } from './ui.js';
import './moon-stages.css';
import { moonSurfaceChoices, phaseChoices, zoomChoices, phaseChangeChoices, cloudChoices, choiceMarkup } from './reflection-chips.js';
import { zoomNotePending, changeNotePending, cloudAsking } from './progression.js';

// 12-22 글자 양: 모형 안내는 처음(아직 아무 날도 적지 않았을 때)만 펼쳐 두고, 그 뒤에는 접는다(ui.js foldNote).
const modelScope = (seen = true) => `<aside class="phase-model-scope">${seen ? foldNote(lunarModelVoice.text) : `<p>${lunarModelVoice.text}</p>`}<span data-phase-model-voice></span></aside>`;

const comparisonReady = card => card.spots.length >= 2 && card.observation.trim().length >= 3;
const spotChoices = [[26, 27, '왼쪽 위'], [67, 29, '오른쪽 위'], [32, 68, '왼쪽 아래'], [69, 65, '오른쪽 아래']];

// Center the selected surface coordinate in the magnifier, rather than enlarging
// the whole disk around a transform origin that leaves the target off-center.
function surfaceDetail(point) {
  return moonSVG().replace('viewBox="0 0 100 100"', `viewBox="${point.x - 17} ${point.y - 17} 34 34"`);
}

export const phaseRecordStrip = moonRecordStrip;
export const phaseRecordCollection = (days, cloudy = []) => `<section class="lunar-records" aria-label="날짜순 달 관측 기록">${moonRecordStrip(representativeDays(days), cloudy)}</section>`;
export const cloudReadout = '구름에 가려 안 보여요';
export const captureLabel = cloudy => cloudy ? '관측 못함 기록' : '이 모습 기록';
export const phaseIllumination = day => `밝은 부분이 ${litWord(phase(day).amount)}`;

export function renderMoonStage(s, scene, i, ui, helpers) {
  const { tabs } = helpers;
  const d = s.drafts;
  let main, tools, instruction;

  switch (scene) {
    case 's1a': {
      const m = d.moon;
      instruction = i === 0 ? '달을 선명하게 맞춰 촬영해요.' : '배율을 바꿔 한 장 더 촬영해요.';
      // 두 장을 담으면 망원경 대신 두 사진을 찍은 배율 그대로 나란히 보여 준다(비교할 근거).
      const asking = zoomNotePending(s);
      const album = asking ? `<div class="zoom-compare" role="group" aria-label="배율이 다른 두 사진">${m.photos.map(photo => `<figure><div class="zoom-photo"><div style="transform:scale(${photo.zoom * .65})">${moonSVG()}</div></div><figcaption>${photo.zoom}× 사진</figcaption></figure>`).join('')}</div>` : '';
      main = `${tabs(['전체 모습', '다른 배율'], m.photos.map(Boolean))}${album}
        <div class="scope-stage" ${asking ? 'hidden' : ''}><div class="scope-v2" id="scope-drag" tabindex="0" aria-label="망원경 시야: 드래그나 방향키로 달 이동, 누르면 누른 곳이 가운데로">
          <div class="scope-lens"><div id="scope-moon">${moonSVG()}</div><div class="crosshair"></div></div>
          <img class="scope-housing" src="${imageFor('telescope-frame')}" alt="" draggable="false"/>
        </div></div>
        <span class="scope-gesture" aria-hidden="true">${icon('hand', 28)}</span>
`;
      // 두 장을 담은 직후에는 조작 막대 자리에 비교 질문을 둔다(칸 높이를 늘리지 않는다). 답하면 막대가 돌아온다.
      tools = `
        ${asking ? choiceMarkup(zoomChoices(), ui.picks?.['s1a-' + i], m.zoomNote) : `${range('배율', 'moon-zoom', 1, 3, m.zoom, .1, '×')}${range('초점', 'moon-focus', 0, 100, m.focus)}
        ${b(`${icon('camera')} <span>사진 담기</span>`, 'capture-moon', 'secondary', 'id="capture-moon"')}`}
        <div class="photo-grid">${[0, 1].map(j => {
          const photo = m.photos[j];
          return `<div class="photo-mini ${photo ? 'is-recorded' : 'is-empty'}" aria-label="${j + 1}번 사진 ${photo ? '저장됨' : '촬영 전'}">${photo ? moonSVG() : `<span class="photo-placeholder" aria-hidden="true">${icon('camera', 24)}</span>`}<b>${photo ? photo.zoom + '×' : j + 1}</b></div>`;
        }).join('')}</div>
`;
      break;
    }
    case 's1b': {
      const card = d.moon.comparisons[i];
      // 다른 카드의 비교가 끝나면 그 카드가 쓴 위치 버튼은 지운다. 중복 방지(learning.js spot)는 그대로라, 눌러도 안내만 뜨던 버튼이 남지 않는다.
      const used = d.moon.comparisons.filter((other, j) => j !== i && comparisonReady(other)).flatMap(other => other.spots);
      const freeChoices = spotChoices.filter(([x, y]) => !used.some(point => Math.hypot(x - point.x, y - point.y) < 10));
      instruction = '두 곳의 무늬와 밝기를 비교해요.';
      main = `${tabs(['비교 카드 하나', '비교 카드 둘'], d.moon.comparisons.map(comparisonReady))}
        <div class="lunar-surface-stage"><div class="surface-v2" id="surface-moon" aria-label="달 표면의 관찰 위치. 아래 위치 버튼으로도 고를 수 있어요.">${moonSVG()}${card.spots.map((point, j) => `<span class="spot-marker lunar-spot-${j + 1}" style="left:${point.x}%;top:${point.y}%">${j + 1}</span>`).join('')}</div></div>
        <div class="surface-targets" role="group" aria-label="달 표면 관찰 위치">${freeChoices.map(([x, y, label]) => b(label, `spot-${x}-${y}`, 'chip')).join('')}</div>
`;
      tools = `
        <div class="comparison-grid">${[0, 1].map(j => {
          const point = card.spots[j];
          return `<div class="observation-card lunar-detail lunar-detail-${j + 1}"><span class="lunar-detail-label" aria-label="${j+1}번 확대"><b>${j + 1}</b></span><div class="surface-crop ${point ? '' : 'is-empty'}">${point ? surfaceDetail(point) : icon('fit', 28)}</div></div>`;
        }).join('')}</div>
        ${card.spots.length >= 2 ? choiceMarkup(moonSurfaceChoices(card.spots), ui.picks?.['s1b-' + i], card.observation) : ''}
`;
      break;
    }
    case 's2a': {
      const p = d.phases;
      instruction = '여러 날의 달 모습을 모아요.';
      // 12-22: 흐린 날은 달 대신 구름을 보여 준다. 처음 만난 흐린 날에는 도구 자리에 「어떻게 적을까요?」가 나오고, 그다음부터는 기록 단추로 바로 적는다.
      const cloudy = isCloudy(p, p.day);
      main = `<div class="phase-display">
        <header class="lunar-readout"><span class="date-tag" id="day-label">${p.day}일째</span><span id="phase-count">${cloudy ? cloudReadout : phaseIllumination(p.day)}</span></header>
        <div id="phase-moon" class="${cloudy ? 'is-cloudy' : ''}"><div id="phase-moon-image">${observedMoonSVG(p.day)}</div><span id="phase-cloud" class="cloud-mark" aria-hidden="true"></span></div>
        </div>
        <div id="capture-strip">${phaseRecordCollection(p.captures, p.cloudy)}</div>
        ${modelScope(p.captures.length + p.cloudy.length > 0)}`;
      // 「두 날 비교」는 선택 활동이라 완료 조건과 무관하다. 기록 버튼과 한 줄에 두어 칸 높이를 늘리지 않는다.
      // 여섯 날을 다 담으면 담는 도구 대신 달라진 모습을 고르는 문장이 나온다(담은 그림 띠가 근거).
      tools = cloudAsking(p) ? choiceMarkup(cloudChoices(), ui.picks?.['s2a-' + i], '', { compact: true })
        : changeNotePending(s) ? choiceMarkup(phaseChangeChoices(), ui.picks?.['s2a-' + i], p.changeNote, { compact: true }) : `${discoveryRoute(p.captures, p.day, p.cloudy)}${range('관찰 시점', 'phase-day', 0, 29, p.day, 1, '일째')}
        <div class="phase-comparison-actions">${b(`${icon('camera')} <span>${captureLabel(cloudy)}</span>`, 'capture-phase', 'secondary', `id="capture-phase" ${p.captures.includes(p.day) || p.cloudy.includes(p.day) ? 'disabled' : ''}`)}
        ${b(`+1 두 날 비교${p.compare.note ? ' ✓' : ''}`, 'phase-compare', 'secondary', `id="phase-compare" ${p.captures.length < 2 ? 'disabled' : ''}`)}</div>`;
      break;
    }
    case 's2b': {
      const day = i === 0 ? 14 : 24, p = d.phases.predictions[day];
      instruction = `${day}일째 달을 예상하고 비교해요.`;
      main = `${tabs(['14일째 예상', '24일째 예상'], [14, 24].map(day => {
        const prediction = d.phases.predictions[day];
        return prediction.revealed && prediction.overlay && prediction.reflection.trim().length >= 3;
      }))}
        <div class="prediction-board ${ui.overlayVisible ? 'is-overlay' : ''} ${p.revealed ? '' : 'is-predicting'}">
          <figure class="prediction-card prediction-mine"><h3><i aria-hidden="true"></i>내 예상</h3><div class="prediction-visual" id="prediction-moon">${lunarPhaseSVG(p.amount, p.side)}</div></figure>
          ${p.revealed ? `<figure class="prediction-card prediction-evidence"><h3><i aria-hidden="true"></i>관측 자료</h3><div class="prediction-visual">${observedMoonSVG(day)}</div></figure>` : ''}
        </div>${modelScope()}
`;
      const adjust = `<div class="prediction-adjust">${range('밝은 부분', 'prediction-amount', 0, 100, p.amount, 1).replace(/(<output[^>]*>)[^<]*/, '$1' + litWord(p.amount))}
        <div class="choice-grid two" role="group" aria-label="밝은 쪽 고르기">${['left','right'].map(side => {
          const label = side === 'left' ? '왼쪽' : '오른쪽';
          return b(`${lunarPhaseSVG(50, side)} ${label}`, 'side-' + side, p.side === side ? 'choice-card selected' : 'choice-card', `aria-pressed="${p.side === side}" aria-label="${label}이 밝은 달"`);
        }).join('')}</div></div>`;
      const reference = b(`${icon('book')} 관측 기록`, 'phase-note', 'secondary');
      const choices = choiceMarkup(phaseChoices(day, p.original), ui.picks?.['s2b-' + i], p.reflection, {compact: true});
      // 12-12 T1(조작 화면 80자): 고른 뒤에도 문장 단추를 그대로 두고 고른 단추만 표시한다(결과 글·「다시 비교하기」 접기 없앰).
      tools = p.revealed
        ? `${choices}
          <div class="phase-comparison-actions">${b(ui.overlayVisible ? '나란히 보기' : '겹쳐서 비교', 'overlay-phase', 'secondary')}${reference}</div>
          <details class="prediction-disclosure"><summary>모형 조절</summary>${adjust}</details>`
        : `${adjust}${b('예상 저장 · 관측', 'reveal-phase', 'secondary')}${reference}`;
      break;
    }
    default: return null;
  }
  return { main, tools, instruction };
}
