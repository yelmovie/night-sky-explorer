import { discoveryRoute, isCloudy } from './discovery-route.js';
import './discovery-route.css';
import { representativeDays, moonRecordStrip } from './observation-records.js';
import { moonSVG, lunarPhaseSVG, observedMoonSVG } from './drawing.js';
import { learnButton as b, range, imageFor, icon } from './ui.js';
import './moon-stages.css';
import { moonDay, moonOptions, comparisonText, clueDays, observedShapeChoices } from './moon-observation.js';
import { moonLab } from './moon-lab.js';
import './moon-lab.css';
import { moonSurfaceChoices, zoomChoices, phaseChangeChoices, cloudChoices, choiceMarkup } from './reflection-chips.js';
import { zoomNotePending, changeNotePending, cloudAsking } from './progression.js';

const comparisonReady = card => card.spots.length >= 2 && card.observation.trim().length >= 3;
const spotChoices = [[26, 27, '왼쪽 위'], [67, 29, '오른쪽 위'], [69, 65, '오른쪽 아래'], [32, 68, '왼쪽 아래']];

// Center the selected surface coordinate in the magnifier, rather than enlarging
// the whole disk around a transform origin that leaves the target off-center.
function surfaceDetail(point) {
  return moonSVG().replace('viewBox="0 0 100 100"', `viewBox="${point.x - 17} ${point.y - 17} 34 34"`);
}

export const phaseRecordStrip = moonRecordStrip;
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
        <div class="moon-shot-row">${b(i === 1 && m.photos[0] ? '배율 바꾸기' : '자동 맞춤', 'fit-moon', 'secondary', 'id="fit-moon"')}
        ${b(`${icon('camera')} <span>사진 담기</span>`, 'capture-moon', 'secondary', 'id="capture-moon"')}</div>`}
        <div class="photo-grid">${[0, 1].map(j => {
          const photo = m.photos[j];
          return `<div class="photo-mini ${photo ? 'is-recorded' : 'is-empty'}" aria-label="${j + 1}번 사진 ${photo ? '저장됨' : '촬영 전'}">${photo ? moonSVG() : `<span class="photo-placeholder" aria-hidden="true">${icon('camera', 24)}</span>`}<b>${photo ? photo.zoom + '×' : j + 1}</b></div>`;
        }).join('')}</div>
`;
      break;
    }
    case 's1b': {
      const card = d.moon.comparisons[i], paired = card.spots.length >= 2; // 번호와 확대 그림은 두 곳을 다 고른 뒤에 함께 나온다(reflection-chips.js numberSpots)
      // 다른 카드의 비교가 끝나면 그 카드가 쓴 위치 버튼은 지운다. 중복 방지(learning.js spot)는 그대로라, 눌러도 안내만 뜨던 버튼이 남지 않는다.
      const used = d.moon.comparisons.filter((other, j) => j !== i && comparisonReady(other)).flatMap(other => other.spots);
      const freeChoices = spotChoices.filter(([x, y]) => !used.some(point => Math.hypot(x - point.x, y - point.y) < 10));
      instruction = '두 곳의 무늬와 밝기를 비교해요.';
      main = `${tabs(['비교 카드 하나', '비교 카드 둘'], d.moon.comparisons.map(comparisonReady))}
        <div class="lunar-surface-stage"><div class="surface-v2" id="surface-moon" aria-label="달 표면의 관찰 위치. 아래 위치 버튼으로도 고를 수 있어요.">${moonSVG()}${card.spots.map((point, j) => `<span class="spot-marker ${paired ? `lunar-spot-${j + 1}` : ''}" style="left:${point.x}%;top:${point.y}%">${paired ? j + 1 : ''}</span>`).join('')}</div></div>
        <div class="surface-targets" role="group" aria-label="달 표면 관찰 위치">${freeChoices.map(([x, y, label]) => b(label, `spot-${x}-${y}`, 'chip')).join('')}</div>
`;
      tools = `
        <div class="comparison-grid">${[0, 1].map(j => {
          const point = paired && card.spots[j];
          return `<div class="observation-card lunar-detail lunar-detail-${j + 1}"><span class="lunar-detail-label" aria-label="${j+1}번 확대"><b>${j + 1}</b></span><div class="surface-crop ${point ? '' : 'is-empty'}">${point ? surfaceDetail(point) : icon('fit', 28)}</div></div>`;
        }).join('')}</div>
        ${paired ? choiceMarkup(moonSurfaceChoices(card.spots), ui.picks?.['s1b-' + i], card.observation) : ''}
`;
      break;
    }
    case 's2a': return observationStage(s, ui);
    case 's2b': return predictionStage(d.phases, i, ui, tabs);
    default: return null;
  }
  return { main, tools, instruction };
}

function observationStage(state, ui) {
  const p = state.drafts.phases, day = p.day, cloudy = isCloudy(p, day);
  const askCloud = cloudAsking(p), askChange = changeNotePending(state);
  const mode = ui.moonMode || 'days';
  const tabs = [['days', '날짜별 달'], ['night', '보름달의 하룻밤'], ['light', '햇빛과 달']];
  const nav = `<div class="moon-modes" role="group" aria-label="달 살펴보기">${tabs.map(([id, title]) =>
    `<button type="button" aria-pressed="${mode === id}" data-learning="lab-mode-${id}">${title}</button>`).join('')}</div>`;
  if (mode !== 'days') {
    const light = mode === 'light';
    const instruction = light ? '달의 위치를 바꿔 지구에서 보이는 모양을 살펴봐요.' : '시각을 바꿔 보름달을 찾아봐요.';
    return {
      instruction,
      main: `${nav}<div class="moon-window">${moonLab(mode, ui.moonStep || 0)}</div>`,
      tools: `<div class="moon-explain"><h2>${light ? '달 모양은 왜 바뀔까요?' : '같은 날에 본 보름달'}</h2>
        ${light ? '<p><b>노란 화살표</b>는 햇빛이에요. 달은 태양을 향한 반쪽이 밝아요.</p><p><b>초록 화살표</b>는 달에서 반사되어 지구로 오는 빛이에요.</p><p>달이 지구 둘레를 돌면 밝은 반쪽 중 우리가 보는 부분이 달라져요.</p>'
        : '<p>남쪽을 보고 서면 왼쪽은 동쪽, 오른쪽은 서쪽이에요.</p><p>하룻밤에는 달의 <b>자리</b>가 바뀌어요. 여러 날을 비교하면 달의 <b>모양</b>도 달라 보여요.</p><p>계절에 따라 뜨는 곳과 높이는 달라져요.</p>'}
        ${b('날짜별 달로 돌아가기', 'lab-mode-days', 'secondary', 'id="moon-return"')}</div>`,
    };
  }
  const { name, sky, shape } = moonDay(day);
  const saved = p.captures.includes(day) || p.cloudy.includes(day);
  const explore = !askCloud && !askChange && (p.changeNote || state.evidence[2] || ui.moonAgain || Object.values(p.predictions).some(q => q.revealed));
  const arrows = delta => explore ? `<button type="button" class="moon-shift" data-learning="day-${day + delta}" aria-label="${delta < 0 ? '하루 전' : '하루 뒤'}" ${day + delta < 0 || day + delta > 29 ? 'disabled' : ''}>${icon(delta < 0 ? 'back' : 'arrow', 26)}</button>` : '';
  const main = `${nav}<div class="moon-window moon-observe">
    <h2 id="day-label">${day}일째 · ${cloudy ? '흐린 날' : name}</h2>
    <div class="moon-focus">${arrows(-1)}
      <div id="phase-moon" class="${cloudy ? 'is-cloudy' : ''}">
        ${cloudy ? '<span id="phase-cloud" class="cloud-mark" role="img" aria-label="구름이 가린 하늘"></span>' : `<div id="phase-moon-image">${observedMoonSVG(day)}</div>`}
      </div>${arrows(1)}
    </div>
    <div class="moon-caption" aria-live="polite"><b id="phase-count">${cloudy ? '구름에 가려 보이지 않아요.' : shape}</b>
      <span>${cloudy ? '달을 보지 못한 날도 기록해요.' : '한반도 관찰 예시 · ' + sky}</span>
    </div>
    ${askChange ? `<div id="capture-strip" class="lunar-records">${moonRecordStrip(representativeDays(p.captures), p.cloudy)}</div>` : ''}
  </div>`;
  let tools;
  if (askCloud || askChange) {
    const groups = askCloud ? cloudChoices() : phaseChangeChoices();
    tools = choiceMarkup(groups, ui.picks?.['s2a-0'], '', { compact: true });
  } else {
    tools = `<div class="moon-journal">
      <h2>나의 달 관찰 기록 <b>${p.captures.length < 6 ? p.captures.length + ' / 6' : p.captures.length + '장 ✓'}</b></h2>
      <div id="capture-strip">${discoveryRoute(p.captures, day, p.cloudy)}</div>
      <p>달이 거의 안 보이는 삭을 0일째로 잡았어요.</p>
      ${explore ? `<div class="moon-extras">${b(saved ? '기록했어요 ✓' : cloudy ? '관측 못함 기록' : '이 날 기록', 'capture-phase', 'secondary', `id="capture-phase" ${saved ? 'disabled' : ''}`)}
        ${b('두 날 비교' + (p.compare.note ? ' ✓' : ''), 'phase-compare', 'secondary', `id="phase-compare" ${p.captures.length < 2 ? 'disabled' : ''}`)}</div>` : ''}
    </div>`;
  }
  return { main, tools, instruction: '날짜를 눌러 여러 날의 달을 기록해요.' };
}

function predictionStage(phases, index, ui, tabs) {
  const day = index ? 24 : 14, p = phases.predictions[day];
  const nav = tabs(['14일째 예상', '24일째 예상'], [14, 24].map(d => {
    const q = phases.predictions[d];
    return q.original && q.revealed && q.overlay && q.reflection.trim().length >= 3;
  }));
  const reference = b(`${icon('book')} 관찰 기록 보기`, 'phase-note', 'secondary');
  const instruction = `${day}일째 달을 예상하고 비교해요.`;
  if (!p.revealed || !p.original) {
    const clues = [...clueDays(phases.captures, day), day].sort((a,b) => a-b);
    const main = `${nav}<div class="moon-window moon-puzzle"><h2>물음표 자리에 어떤 달이 올까요?</h2>
      <div class="moon-clues">${clues.map(d => `<figure class="${d === day ? 'moon-missing' : ''}"><div>${d === day ? '?' : observedMoonSVG(d)}</div><figcaption>${d}일째</figcaption></figure>`).join('')}</div>
      <p>${day === 14 ? '보름달이 될 때까지 밝은 부분이 점점 커져요.' : '보름달이 지나면 밝은 부분이 점점 작아져요.'}</p></div>`;
    const tools = `<h2 class="moon-prompt">${day}일째 달을 골라요.</h2>
      <div class="moon-options" role="group" aria-label="예상할 달 고르기">${moonOptions[day].map(({ amount, side, label }, i) =>
        `<button type="button" data-learning="guess-${i}" aria-label="${label}"><span aria-hidden="true">${lunarPhaseSVG(amount, side)}</span>${label}</button>`).join('')}</div>${reference}`;
    return { main, tools, instruction };
  }
  const mine = p.original;
  const main = `${nav}<div class="moon-window moon-review">
    <div class="prediction-board">
      <figure class="prediction-card prediction-mine"><h3>내 예상</h3><div class="prediction-visual" id="prediction-moon">${lunarPhaseSVG(mine.amount, mine.side)}</div></figure>
      <figure class="prediction-card prediction-evidence"><h3>${day}일째 관찰한 달</h3><div class="prediction-visual">${observedMoonSVG(day)}</div></figure>
    </div>
    <p role="status">${comparisonText(day, mine)}</p></div>`;
  const groups = observedShapeChoices(day);
  const choice = choiceMarkup(groups, ui.picks?.['s2b-' + index], p.reflection, { compact: true });
  const oldNote = p.reflection && !groups[0].options.some(option => option.ok && p.reflection.includes(option.text));
  const tools = `${oldNote ? '<p class="moon-saved">이전에 관찰한 내용이 기록에 있어요.</p>' : p.reflection ? choice.replaceAll('<button ', '<button disabled ') : choice}
    ${p.reflection && !oldNote ? '<p class="moon-saved">✓ 관찰 기록에 담았어요.</p>' : ''}${reference}`;
  return { main, tools, instruction };
}
