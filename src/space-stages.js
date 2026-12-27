import { lightPredictions, lightTrialReady, lightObservation } from './light-trial.js';
import { planets, requiredPlanets, unnamedPlanets, solarOrder, bodies, labBodies, patternRegions, planetGroups } from './data.js';
import { starChart, polarisGap } from './drawing.js';
import { learnButton as b, range, planetImage, celestialImage, imageFor, icon } from './ui.js';
import { conceptArt } from './concept-assets.js';
import { solarFeedback, sortedKinds, bodyName } from './learning-flow.js';
import './space-stages.css';
import { patternChoices, shapeChoices, lightChoices, choiceMarkup } from './reflection-chips.js';
import { shapePending, lightConclusionPending } from './progression.js';
import { LEGACY_SHAPE } from './state.js';
import { planetSpots, spotsLeft, isUnnamed, planetTabs, suspects } from './planet-spots.js';

const featureOrder = [2, 6, 0, 4, 7, 1, 5, 3];
const featureLabels = {
  mercury: '회색·구덩이',
  venus: '두꺼운 구름',
  earth: '바다·육지·구름',
  mars: '붉은 표면',
  jupiter: '줄무늬·소용돌이',
  saturn: '넓고 뚜렷한 고리',
  uranus: '옅은 청록색',
  neptune: '푸른 대기·구름',
};
export const fogged = (p, current, ui) => !ui.three && !p.records[current.id] && !ui.revealed?.[current.id];

const regions = ['cassiopeia', 'dipper'];
const groupCues = {
  rock: '암석으로 된 땅이 있어요',
  gas: '두꺼운 기체로 덮여 있어요',
};
const bodyPicture = body => body.kind === 'planet'
  ? planetImage(body.id, `${body.name} 외형 모형`)
  : celestialImage(body.id === 'sun' ? 'sun' : 'star', body.id === 'sun' ? '태양 표면을 표현한 학습용 그림' : `${body.name}의 빛을 확대한 학습용 그림`, `star-orb ${body.id === 'sun' ? 'sun-orb' : 'star-glow'}`).replace('<img ', body.id === 'sun' ? '<img ' : `<img style="--star-color:${body.color || '#e0edff'}" `);
const planetsForTask = i => i === 0
  ? ['saturn', 'earth', 'neptune', 'mars', 'mercury', 'jupiter', 'uranus', 'venus']
  : planets.map(planet => planet.id);

// 4장 빛 실험 그림(가림판·관찰자 루미): GPT 이미지, 출처 public/assets/CREDITS.md
const labArt = { shield: '/assets/generated/light-shield.webp', observer: '/assets/generated/lumi-observer.webp' };
// 4b 처음 보는 빛(12-25): 모양이 똑같고 색만 달라 생김새로 답이 새지 않는다. 행성은 가림판을 끼우면 빛이 꺼진 그림으로 바뀐다.
const skyLight = (body, dark) => `<img class="celestial-art" src="/assets/generated/sky-light-${body.kind === 'star' ? 'blue' : dark ? 'dark' : 'yellow'}.webp" alt="" width="256" height="256" draggable="false">`;
// 태양(왼쪽) → 가림판 → 고른 천체(오른쪽) → 관찰자 루미(아래). 좌표는 stage-gestures.js BEAM_ZONE과 맞춘다.
function lightExperiment(target, inspected, blocked) {
  const star = target.kind === 'star', lit = star || !blocked, sunPicked = inspected?.id === 'sun';
  const targetArt = star
    ? `<image class="lab-target is-star" href="${conceptArt.star.src}" x="240" y="25" width="108" height="108"/>`
    : `<image class="lab-target ${lit ? '' : 'is-dark'}" href="${imageFor(target.id)}" x="250" y="35" width="88" height="88"/>`;
  const shield = blocked
    ? `<rect x="162" y="22" width="40" height="112" fill="transparent"/><image href="${labArt.shield}" x="160" y="22" width="44" height="112"/><rect class="shield-ring" x="163" y="24" width="38" height="108" rx="8" fill="none"/><text x="182" y="17" text-anchor="middle">가림판</text>`
    : `<rect x="98" y="138" width="56" height="78" fill="transparent"/><image href="${labArt.shield}" x="112" y="146" width="28" height="70"/><rect class="shield-ring" x="107" y="144" width="38" height="74" rx="8" fill="none"/><text x="126" y="140" text-anchor="middle">가림판</text>`;
  return `<svg class="light-lab-art" viewBox="0 0 360 218" role="group" aria-label="태양빛이 ${target.name}에 닿는 길에 가림판을 놓아 보는 실험. ${lightObservation(target, blocked)}" data-light-blocked="${blocked}" data-target="${target.id}" data-target-lit="${lit}">
    <defs><marker id="light-incoming-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#f5cc71"/></marker><marker id="light-reflected-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#94e1d9"/></marker></defs>
    <image class="lab-sun ${sunPicked ? 'is-picked' : ''}" href="${conceptArt.sun.src}" x="3" y="30" width="94" height="94"/>
    <path class="light-flow" data-light-ray="incoming" d="M100 78H${blocked ? 160 : 247}" fill="none" stroke="#f5cc71" stroke-width="4" marker-end="url(#light-incoming-arrow)"/>
    <text class="light-ray-label" x="${blocked ? 130 : 173}" y="64" fill="#ffe3a3" text-anchor="middle">태양빛</text>
    <g class="light-shield ${blocked ? 'is-blocking' : 'is-parked'}" data-shield role="button" tabindex="0" aria-pressed="${blocked}" aria-label="${blocked ? '가림판 치우기' : '가림판으로 태양빛 가리기'}">${shield}</g>
    ${targetArt}
    <path class="light-flow" data-light-ray="reflected" d="M272 122L226 160" fill="none" stroke="${star ? '#f5cc71' : '#94e1d9'}" stroke-width="4" marker-end="url(#light-${star ? 'incoming' : 'reflected'}-arrow)" opacity="${lit ? 1 : 0}"/>
    ${sunPicked ? '<path class="light-flow" data-light-ray="direct" d="M74 122L164 166" fill="none" stroke="#f5cc71" stroke-width="4" marker-end="url(#light-incoming-arrow)"/>' : ''}
    <image class="lab-observer" href="${labArt.observer}" x="160" y="140" width="66" height="76"/>
    <g class="lab-names" text-anchor="middle"><text x="50" y="140">태양</text><text x="294" y="140">${target.name}</text></g>
  </svg>`;
}

// 3b orbit board, in % of the board: eight tilted rings around a fixed Sun. Slots alternate left and right so neighbours never touch.
const orbitAngles = [-25, 160, 20, 205, -15, 170, 28, 198];
const orbitRadius = index => [8.5 + (index - 1) * 5.4, 11 + (index - 1) * 4.1];
export function orbitPoint(index, turn = 0) {
  const [rx, ry] = orbitRadius(index), angle = (orbitAngles[index - 1] + turn) * Math.PI / 180;
  return [50 + rx * Math.cos(angle), 50 + ry * Math.sin(angle)];
}
// Seconds for one lap. Inner planets go round faster, as in the real solar system, but the pace is not to scale.
export const orbitPeriod = index => 20 + index * 9;

export function renderSpaceStage(s, scene, i, ui, helpers) {
  const { tabs, feedback, token } = helpers;
  const d = s.drafts;
  let main = '', tools = '', instruction = '';
  switch (scene) {
    case 's3a': {
      const p = d.planets, current = planets.find(planet => planet.id === p.selected), done = !!p.records[current.id];
      // 뒤의 세 행성은 이름표 없이 나온다. 찾은 특징으로 이름을 맞히고, 맞힌 뒤에는 특징과 이름이 함께 남는다.
      const naming = unnamedPlanets.includes(current.id), unnamed = naming && !done;
      const seen = naming && done ? planetSpots[current.id].map((_, index) => index) : ui.spots?.[current.id] || [];
      const cloud = fogged(p, current, ui), turn = `transform:scale(${ui.zoom}) rotate(${ui.rotation}deg)`;
      const found = requiredPlanets.filter(id => p.records[id]).length;
      const viewerSettings = ui.three || ui.threeUnavailable ? `<div class="viewer-settings"><div class="viewer-setting">${range('확대', 'planet-zoom', .5, 2, ui.zoom, .1, '×')}</div><div class="viewer-setting">${range('회전', 'planet-rotation', -180, 180, ui.rotation, 5, '°')}</div></div>` : '';
      instruction = '행성의 특징을 찾아 기록해요.';
      main = `<div class="planet-choices" role="group" aria-label="조사할 행성">${planetTabs(p.records).map(planet => {
        const hidden = isUnnamed(planet.id, p.records), recorded = !!p.records[planet.id];
        const label = hidden ? `이름 모를 행성 ${['하나', '둘', '셋'][unnamedPlanets.indexOf(planet.id)]}` : recorded ? `${planet.name} · 기록 완료` : planet.name;
        return `<button class="planet-choice ${p.selected === planet.id ? 'selected' : ''} ${recorded ? 'is-recorded' : ''}" style="--planet:${planet.color}" data-learning="planet-${planet.id}" aria-label="${label}" aria-pressed="${p.selected === planet.id}">${hidden && !ui.revealed?.[planet.id] ? '<span class="planet-image slot-plus" aria-hidden="true">?</span>' : planetImage(planet.id, '')}<span>${hidden ? '누구?' : planet.name}</span>${recorded ? icon('check',16) : ''}</button>`;
      }).join('')}</div><div class="planet-exhibit"><div class="planet-viewport">
        ${ui.three ? '<div id="planet-viewer" class="planet-viewer"></div>' : planetImage(current.id, `${unnamed ? '이름 모를 행성' : current.name} 학습용 외형 그림`, 'planet-portrait').replace('<img ',`<img style="${turn}" `)}
        ${naming && !ui.three && !cloud ? `<div class="planet-viewer planet-marks"><div class="planet-spots" style="${turn}">${planetSpots[current.id].map((spot, index) => spot.xy ? `<button class="planet-spot ${seen.includes(index) ? 'is-found' : ''}" style="left:${spot.xy[0]}%;top:${spot.xy[1]}%" data-learning="find-${index}" aria-label="반짝이는 곳"><i></i></button>` : '').join('')}</div><p class="spot-caption" role="status"></p></div>` : ''}
        ${cloud ? `<canvas class="planet-fog" tabindex="0" role="button" aria-label="관측 구름을 문질러 행성 드러내기"></canvas><span class="fog-tip" aria-hidden="true">${icon('hand', 30)}</span>` : ''}
        <strong class="planet-plate ${ui.justNamed === current.id ? 'is-new' : ''}">${unnamed ? '누구일까요?' : current.name}</strong>
        </div><span class="model-note">행성 여섯 개를 조사해요</span></div>`;
      const searching = ui.three && !done && spotsLeft(current.id, seen) > 0, left = naming && suspects(current.id, seen);
      const slots = Math.max(seen.length, planetSpots[current.id].filter(spot => ui.three || spot.xy).length);
      const choices = naming ? `<div class="clue-row" role="group" aria-label="찾은 특징">${Array.from({ length: slots }, (_, order) => `<span class="clue-slot ${order < seen.length ? 'is-on' : ''}">${order < seen.length ? planetSpots[current.id][seen[order]].title : '?'}</span>`).join('')}</div>
        <div class="feature-choices name-choices" id="planet-names" role="group" aria-label="행성 이름">${featureOrder.map(index => {
        const planet = planets[index], right = done && planet === current;
        return b(planet.name, 'name-' + planet.id, `choice-card ${right ? 'is-right' : ''}`, `aria-pressed="${right}" ${right || !done && left.includes(planet.id) ? '' : 'disabled'}`);
      }).join('')}</div>`
        : `<p class="spot-progress" ${searching ? '' : 'hidden'}><span>찾은 곳</span>${planetSpots[current.id].map((_, index) => `<i class="${index < seen.length ? 'is-on' : ''}"></i>`).join('')}</p><div class="feature-choices" id="planet-feature" role="group" aria-label="행성의 특징" ${searching ? 'hidden' : ''}>${featureOrder.filter(index => (ui.misses?.['planet-' + current.id] || 0) < 3 || planets[index] === current || (index + planets.indexOf(current)) % 2 === 0 && planets[index].feature !== p.feature).slice(0, (ui.misses?.['planet-' + current.id] || 0) < 3 ? 8 : 4).map(index => {
        // 이미 쓴 카드에도 표시를 붙이지 않는다(12-25). 행성 그림이 붙으면 남은 카드로 답을 맞힐 수 있다.
        const planet = planets[index], selected = p.feature === planet.feature;
        return b(`<span>${featureLabels[planet.id]}</span>`, 'feature-' + index, `choice-card ${selected ? (planet.feature === current.feature ? 'is-right' : 'is-wrong') : ''}`, `aria-pressed="${selected}"`);
      }).join('')}</div>`;
      tools = `${cloud ? b(`${icon('hand')} 구름 걷기`, 'clear-cloud', 'secondary') : choices}
        ${feedback('planet-feedback', { tone: 'hint', text: '' })}
        <div class="planet-utilities">${b(ui.three ? '그림 보기' : '입체로 보기', 'toggle-three', 'chip')}${b(`${icon('book')} 참고 자료`, 'solar-note', 'secondary')}</div>
        ${viewerSettings || `<span class="flow-progress">조사 ${found}/6</span>`}`;
      break;
    }
    case 's3b': {
      const p = d.planets;
      instruction = i === 0 ? '태양에서 가까운 순서로 놓아요.' : '선택 탐구 · 겉모습이 닮은 행성끼리 묶어요.';
      // The Sun is fixed in the middle; each ring is one place. A planet on its right ring starts to travel (learning.js).
      const slots = `<div class="orbit-board"><svg class="orbit-rings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${planets.map((_, n) => { const [rx, ry] = orbitRadius(n + 1); return `<ellipse cx="50" cy="50" rx="${rx}" ry="${ry}" class="${p.order[n + 1] === solarOrder[n + 1] ? 'is-lit' : ''}"/>`; }).join('')}</svg>
        <div class="orbit-sun">${celestialImage('sun', '', 'sun-token')}<strong>태양</strong></div>${planets.map((_, n) => {
        const index = n + 1, id = p.order[index], name = planets.find(planet => planet.id === id)?.name, [x, y] = orbitPoint(index);
        const fixed = id === solarOrder[index], tag = fixed ? 'div role="img"' : 'button'; // a planet on its own orbit is scenery, not a control
        return `<${tag} class="orbit-slot ${id ? fixed ? 'is-correct' : 'needs-review' : 'is-empty'} ${ui.lastSlot === index ? 'just-placed' : ''}" data-slot="${index}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" aria-label="태양에서 ${index}번째 궤도 · ${id ? name : '비어 있음'}">${id ? `${planetImage(id, '')}<strong>${name}</strong>` : `<span>${index}</span>`}</${fixed ? 'div' : 'button'}>`;
      }).join('')}</div>`;
      const groups = `<div class="group-targets">${planetGroups.map(group => `<button class="answer-target group-target group-${group.id}" data-group="${group.id}"><strong>${group.name}</strong><span class="group-cue">${groupCues[group.id]}</span><div class="placed-planets">${planets.filter(planet => p.groups[planet.id] === group.id).map(planet => `<span>${planetImage(planet.id, '')}<span>${planet.name}</span></span>`).join('') || '<span class="slot-plus" aria-hidden="true">+</span>'}</div></button>`).join('')}</div>`;
      const available = planetsForTask(i).filter(id => i !== 0 || !p.order.includes(id));
      const tray = available.length ? `<div class="piece-tray" role="group" aria-label="놓을 행성 고르기">${available.map(id => `<button class="planet-chip ${ui.piece === id ? 'selected' : ''} ${i === 1 && p.groups[id] ? 'is-placed' : ''}" aria-pressed="${ui.piece === id}" data-piece="${id}" draggable="true">${token(id)}</button>`).join('')}</div>` : '';
      main = `${tabs(['순서 맞추기', '선택 · 특징 묶기'], [solarOrder.every((id, index) => p.order[index] === id), planets.every(planet => p.groups[planet.id] === planet.group)])}
        ${i === 0 ? slots : groups}${tray}`;
      tools = `${b(`${icon('book')} <span>조사 자료</span>`, 'solar-note', 'secondary')}${feedback('solar-feedback', solarFeedback(p, i, ui.piece))}`;
      break;
    }
    case 's4a': {
      const { viewed, lightTrial: trial } = d.classification;
      const inspected = bodies.find(body => body.id === ui.inspectedBody);
      const target = bodies.find(body => body.id === (ui.lightTarget || 'venus'));
      const blocked = trial?.blocked ?? ui.lightBlocked;
      const tested = trial ? trial.observations.includes('covered') : viewed.length > 0;
      const prediction = `<div class="light-predictions" role="group" aria-label="가림판으로 태양빛을 막으면 금성은?">${Object.entries(lightPredictions).map(([id, text]) =>
        b(text, 'predict-light-' + id, 'choice-card' + (trial?.prediction === id ? ' selected' : ''), `aria-pressed="${trial?.prediction===id}"`)
      ).join('')}</div>`;
      const allViewed = labBodies.every(body => viewed.includes(body.id)), done = allViewed && lightTrialReady(trial);
      instruction = '가림판으로 태양빛을 막고, 천체가 어떻게 보이는지 비교해요.';
      main = `<div class="light-stage">${lightExperiment(target, inspected, blocked)}
          <p class="light-observation" role="status">${lightObservation(inspected || target, blocked)}</p></div>
        <div class="light-picker" role="group" aria-label="빛의 길에 놓아 볼 천체">${labBodies.map(body => {
        const observed = viewed.includes(body.id), picked = (inspected || target) === body;
        return `<button class="lab-body ${observed ? 'viewed' : ''} ${picked ? 'selected' : ''}" data-learning="body-${body.id}" aria-label="${body.name}${observed ? body.id === 'sun' ? ' · 그대로 빛남' : body.kind === 'star' ? ' · 가려도 빛남' : ' · 가리면 어두움' : ''}" aria-pressed="${picked}">${bodyPicture(body)}<strong>${body.name}</strong><small>${observed ? body.id === 'sun' ? '그대로 빛남' : body.kind === 'star' ? '가려도 빛남' : '가리면 어두움' : '&nbsp;'}</small></button>`;
      }).join('')}</div>${done && !lightConclusionPending(s) ? '' : '<p class="model-note">태양을 직접 보지 않아요</p>'}`;
      tools = `${done && !lightConclusionPending(s) ? '' : `<p class="flow-progress">가려 본 천체 ${labBodies.filter(body => viewed.includes(body.id)).length}/6</p>`}
        <div class="light-lab">
          ${trial && !trial.observations.length ? prediction : ''}
          ${trial?.prediction && tested && !done ? `<p class="light-result">내 예상 · ${lightPredictions[trial.prediction]}</p>` : ''}
          ${allViewed && blocked && !done ? b('가림판 치우기', 'lift-shield', 'primary') : ''}
          ${done && lightConclusionPending(s) ? choiceMarkup(lightChoices(), ui.picks?.['s4a-' + i], trial.conclusion || '', { compact: true }) : ''}
          ${done && !lightConclusionPending(s) ? `<div class="light-conclusion">
            <dl>${[['star', '별', '스스로 빛을 내는 천체예요.'], ['planet', '행성', '태양 둘레를 돌며, 태양빛을 <b>반사</b>해 밝게 보여요.']].map(([kind, name, meaning]) =>
              `<div class="is-${kind}"><dt>${name}</dt><dd>${meaning}</dd></div>`).join('')}</dl>${trial?.prediction ? `<p class="light-result">${trial.prediction === 'darker' ? '내 예상대로' : '내 예상과 달리'} 행성은 가리면 어두워졌어요.</p>` : ''}</div>` : ''}
        </div>`;
      break;
    }
    case 's4b': {
      // 2차 개편(12-22): 천체를 「별」·「행성」 칸으로 끌어 놓으면 그 자리에서 가림판 실험이 다시 일어난다. 저장은 예전처럼 answers[id] = { kind, reason }.
      // 12-25: 칸마다 까닭을 고르던 물음(4장에서 세 번째 같은 물음)을 빼고, 이름을 가린 「처음 보는 빛」 둘을 섞었다.
      // 가운데 가림판 자리에 놓으면 태양빛을 가려 볼 수 있고, 처음 보는 빛은 그렇게 확인해야 칸에 들어간다.
      const answers = d.classification.answers, sorted = sortedKinds(answers), test = ui.sortTest;
      const hidden = body => bodyName(body, answers) !== body.name, picture = (body, dark = false) => hidden(body) ? skyLight(body, dark) : bodyPicture(body);
      const token = (body, cls = '') => `<button class="sort-token ${cls} ${ui.sortPick === body.id ? 'selected' : ''}" data-learning="sortpick-${body.id}" data-sort-body="${body.id}" draggable="true" aria-pressed="${ui.sortPick === body.id}" aria-label="${hidden(body) ? '처음 보는 ' : ''}${bodyName(body, answers)}">${picture(body)}<strong>${bodyName(body, answers)}</strong></button>`;
      const bin = kind => {
        const inside = bodies.filter(body => sorted[body.id] === kind), full = inside.length === bodies.filter(body => body.kind === kind).length;
        return `<div class="sort-bin bin-${kind} answer-target ${full ? 'is-full' : ''}" data-sort-bin="${kind}" data-learning="sortbin-${kind}" role="button" tabindex="0" aria-label="${kind === 'star' ? '별' : '행성'} 칸에 놓기">
          <p class="bin-title">${full ? `<img class="bin-emblem" src="/assets/generated/sort-bin-${kind}.webp" alt="" width="44" height="44" draggable="false">` : ''}<strong>${kind === 'star' ? '별' : '행성'}</strong>${full ? `<span>${kind === 'star' ? '스스로 빛나요' : '태양빛을 반사해요'}</span>` : ''}</p>
          <div class="bin-items">${inside.map(body => `<span class="sort-placed ${test?.id === body.id && test.ok ? 'just-tested' : ''} ${kind === 'planet' ? 'is-planet' : ''}" data-testing="${test?.id === body.id && test.ok ? body.id : ''}">${bodyPicture(body)}<small>${body.name}</small></span>`).join('') || '<span class="slot-plus" aria-hidden="true">+</span>'}</div>
        </div>`;
      };
      const left = bodies.filter(body => !sorted[body.id]), shaded = left.find(body => body.id === ui.shieldTest), dark = shaded?.kind === 'planet';
      const spot = `<div class="shield-spot answer-target ${dark ? 'is-dark' : ''}" data-sort-bin="shield" data-learning="sortbin-shield" role="button" tabindex="0" aria-label="가림판 자리에 놓아 보기">
          <strong>가림판</strong><span class="spot-view">${shaded ? picture(shaded, true) : ''}<img class="spot-shield" src="${labArt.shield}" alt="" width="206" height="560" draggable="false">${shaded?.id === 'sun' ? '' : `<img class="spot-sun" src="${conceptArt.sun.src}" alt="" width="640" height="640" draggable="false">`}</span>
          <span class="spot-result" role="status">${shaded ? dark ? '어두워졌어요' : '그대로 빛나요' : '여기서 가려 봐요'}</span></div>`;
      instruction = '천체를 별·행성 칸에 끌어 놓아요.';
      main = `<div class="sort-board"><div class="sort-bins ${left.length ? 'has-shield' : ''}">${bin('star')}${left.length ? spot : ''}${bin('planet')}</div>
        ${left.length ? `<div class="sort-tray" role="group" aria-label="나눌 천체">${left.map(body => token(body, test?.id === body.id && !test.ok ? 'bounced' : '')).join('')}</div>` : ''}
        </div>`;
      tools = `${feedback('classification-feedback', ui.sortFeedback || { tone: 'hint', text: '' })}${ui.sortStreak >= 2 && left.length ? `<p class="sort-streak-row" aria-live="polite"><span class="sort-streak">연속 ${ui.sortStreak}번 맞힘!</span></p>` : ''}
        <div class="body-note-row">${b(`${icon('book')} 관측 기록`, 'body-note', 'secondary')}<span class="flow-progress">나눈 천체 ${bodies.length - left.length}/8</span></div>`;
      break;
    }
    case 's5a': {
      const region = regions[i], observed = d.pattern.observed.filter(id => id !== 'Polaris').length, polaris = d.pattern.polaris;
      const roundTabs = tabs(['위쪽 별 무리', '아래쪽 별 무리', '북극성 찾기'], [...regions.map(key => patternRegions[key].stars.filter(id => d.pattern.observed.includes(id)).length >= 2 && !shapePending(s, key)), polaris.found]);
      if (i === 2) {
        // 북극성 찾기: 북두칠성 국자 끝 두 별을 이어 그 간격의 다섯 배쯤 늘이면 북극성이 있다(성취기준 [4과13-03] 북극성 주변 별자리 관찰).
        instruction = '북두칠성으로 북극성을 찾아요.';
        const picked = polaris.pointers.length === 2 ? polaris.pointers : [ui.polarisFirst || polaris.pointers[0]].filter(Boolean);
        main = `${roundTabs}<div id="star-view" class="polaris-view">${starChart({ observed: d.pattern.observed, selected: ui.selectedStar, pointers: picked, polarisFound: polaris.found, nudge: (ui.misses?.pointers || 0) >= 3, steps: (ui.misses?.polaris || 0) >= 2 ? 5 : 1, guess: ui.polarisGuess })}</div>`;
        main += `<p class="flow-progress">${polaris.found ? ui.polarisGuess ? polarisGap(ui.polarisGuess) ? `내 깃발과 ${polarisGap(ui.polarisGuess)}칸 차이` : '내 깃발이 딱 맞았어요!' : '북극성 발견' : `국자 끝 별 ${picked.length}/2`}</p>`;
        break;
      }
      instruction = '별들이 놓인 모양을 살펴봐요.';
      main = `${roundTabs}<div id="star-view">${starChart({ observed: d.pattern.observed, selected: ui.selectedStar, region })}</div>
        <div class="chart-legend"><span><i class="legend-observed" aria-hidden="true"></i>살펴본 별 ${observed}개</span>${d.pattern.shapes?.[region] && d.pattern.shapes[region] !== LEGACY_SHAPE ? `<span>${d.pattern.shapes[region]}</span>` : ''}</div>`;
      if (shapePending(s, region)) main += `<div class="shape-question">${choiceMarkup(shapeChoices(region), ui.picks?.['s5a-' + i], d.pattern.shapes?.[region] || '', { compact: true })}</div>`;
      break;
    }
    case 's5b': {
      const region = regions[i], card = d.pattern.cases[region];
      instruction = '나만의 별 패턴을 만들고 비교해요.';
      main = `${tabs(['위쪽 별 패턴', '아래쪽 별 패턴'], regions.map(key => { const item = d.pattern.cases[key]; return item.original?.length >= 2 && item.lines.length >= 2 && item.compared && item.reflection.trim().length >= 3; }))}<div id="star-view">${starChart({ lines: card.lines, reference: card.showReference, selected: ui.selectedStar, region })}</div><div class="chart-tools"><div class="chart-legend"><span><i class="legend-mine" aria-hidden="true"></i>내 선 ${card.lines.length}개</span>${card.original ? `<span>비교 문장 ${card.reflection.trim().length >= 3 ? '고름 ✓' : '고르기 전'}</span>` : ''}${card.showReference ? '<span><i class="legend-reference" aria-hidden="true"></i>기준선</span>' : ''}</div><div class="chart-actions">${b('되돌리기', 'undo-line', 'chip', `aria-label="선 하나 되돌리기" ${card.lines.length ? '' : 'disabled'}`)}${b('새 연결', 'cancel-line', 'chip', `aria-label="새 연결 시작" ${ui.selectedStar ? '' : 'disabled'}`)}</div></div>`;
      tools = !card.original ? b('패턴 저장 · 기준 비교', 'compare-pattern', 'secondary', card.lines.length < 2 ? 'disabled' : '')
        : `${choiceMarkup(patternChoices(region, card.lines), ui.picks?.['s5b-' + i], card.reflection, {compact:true})}
          ${b(card.showReference ? '기준선 숨기기' : '기준선 보기', 'toggle-reference', 'secondary')}
          <p class="reference-name">기준선(노란 점선)은 옛사람들이 이은 ${i === 0 ? '카시오페이아자리' : '북두칠성 · 큰곰자리의 일부'}예요.</p>`;
      break;
    }
    default: return null;
  }
  return { main, tools, instruction };
}
