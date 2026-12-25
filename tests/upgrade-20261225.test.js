import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { bodies, labBodies, planets, requiredPlanets, unnamedPlanets, surveyOrder, solarOrder, planetGroups } from '../src/data.js';
import { freshState, firstReady, stageReady, restore } from '../src/state.js';
import { getLearningGuide, getStageAction, stageGuesses } from '../src/progression.js';
import { sortBody, sortFeedback, needsShield, bodyName, nextPlanet, recordPlanet, solarFeedback } from '../src/learning-flow.js';
import { zoomChoices, moonSurfaceChoices, phaseChangeChoices, cloudChoices, dayCompareChoices, phaseChoices, lightChoices, shapeChoices, patternChoices, choiceFeedback } from '../src/reflection-chips.js';
import { planetSpots, isUnnamed, planetTabs, suspects, judgeName } from '../src/planet-spots.js';
import { nextTask, hints } from '../src/companion.js';
import { voiceForText, voiceLines } from '../src/voice-lines.js';
import { starChart, projectedStars, polarisGap, plantFlag } from '../src/drawing.js';

// 2026-12-25 고도화. 할 일: _shared/cross-analysis-prompts/13.md
const source = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
const saved = state => restore(JSON.parse(JSON.stringify(state)));
const mysteries = bodies.filter(body => body.mystery);
const tested = () => {
  const s = freshState(); s.scene = 's4b';
  s.drafts.classification.viewed = labBodies.map(body => body.id);
  s.drafts.classification.lightTrial = { prediction: 'darker', observations: ['covered', 'uncovered'], blocked: false, conclusion: '고른 문장' };
  return s;
};

test('4장: 가림판 실험은 여섯 천체, 분류판에는 처음 보는 빛 둘(별 하나·행성 하나)이 섞인다', () => {
  assert.equal(labBodies.length, 6);
  assert.deepEqual(mysteries.map(body => body.kind).sort(), ['planet', 'star']);
  assert.equal(firstReady(tested(), 4), true, '처음 보는 빛은 4a에서 보지 않아도 4b가 열린다');
  // 이름표는 칸에 들어간 뒤에만 나온다.
  for (const body of mysteries) {
    assert.equal(bodyName(body, {}), body.mystery);
    assert.doesNotMatch(body.mystery, new RegExp(`${body.name}|별|행성`));
    assert.equal(bodyName(body, { [body.id]: { kind: body.kind, reason: body.evidence } }), body.name);
  }
});

test('4b: 처음 보는 빛은 가림판에 놓아 본 뒤에야 칸에 넣을 수 있고, 칸에 넣은 것만 저장에 남는다', () => {
  const s = tested(), c = s.drafts.classification, [body] = mysteries;
  assert.equal(needsShield(c, body), true);
  assert.equal(getLearningGuide(s, { round: 0, sortPick: body.id }).target, '.shield-spot');
  c.viewed.push(body.id);
  assert.equal(needsShield(c, body), false);
  assert.equal(getLearningGuide(s, { round: 0, sortPick: body.id }).target, '.sort-bins');
  // 칸에 넣기 전에 닫으면 다시 가려 본다. 넣은 뒤에는 그대로 남는다.
  assert.equal(needsShield(saved(s).drafts.classification, body), true);
  sortBody(c.answers, body.id, body.kind);
  assert.equal(needsShield(saved(s).drafts.classification, body), false);
  for (const known of labBodies) assert.equal(needsShield({ viewed: [] }, known), false);
});

test('4b: 까닭을 따로 묻지 않는다. 여덟을 다 나누면 바로 끝나고 저장 모양은 예전과 같다', () => {
  const s = tested(), answers = s.drafts.classification.answers;
  for (const body of bodies) {
    assert.equal(stageReady(s, 4), false);
    assert.equal(sortBody(answers, body.id, body.kind === 'star' ? 'planet' : 'star').ok, false);
    assert.ok(!answers[body.id]?.kind, '틀린 칸은 아무것도 남기지 않는다');
    assert.equal(sortBody(answers, body.id, body.kind).ok, true);
    assert.deepEqual(answers[body.id], { kind: body.kind, reason: body.evidence });
  }
  assert.equal(stageReady(s, 4), true);
  assert.equal(getStageAction(s, 0).disabled, false);
  assert.doesNotMatch(source('space-stages.js') + source('learning.js'), /binreason/);
});

test('4b: 되묻는 말은 답도 규칙도 말하지 않고, 두 번째에는 가림판을 다시 끼워 보게 한다', () => {
  for (const body of bodies) {
    const wrong = body.kind === 'star' ? 'planet' : 'star';
    for (const misses of [1, 2, 3]) {
      const { text, tone } = sortFeedback(body, wrong, false, misses);
      assert.equal(tone, 'hint');
      assert.doesNotMatch(text, /별|행성|스스로|반사|빛나요|어두워/, `${body.name} ${misses}: ${text}`);
      if (body.mystery) assert.doesNotMatch(text, new RegExp(body.name));
      if (misses >= 2) assert.equal(text, '가림판을 다시 끼워 볼까요?');
    }
    assert.match(sortFeedback(body, body.kind, true).text, new RegExp(body.name), '맞힌 뒤에는 이름을 알려 준다');
  }
  assert.equal(voiceForText('가림판을 다시 끼워 볼까요?')?.id, 'retry-light');
  const s = tested(), ui = { round: 0, sortPick: 'venus', sortTest: { id: 'venus', ok: false }, misses: { sort: 2 } };
  assert.equal(getLearningGuide(s, ui).target, '.shield-spot');
  assert.equal(getLearningGuide(s, { ...ui, shieldTest: 'venus' }).target, '.sort-bins', '다시 가려 본 뒤에는 칸으로 돌아간다');
});

test('예전 저장: 여덟을 다 가려 보고 나누기 전에 멈춘 기록은 처음 보는 빛 둘만 다시 가려 본다', () => {
  const s = tested(), [first, second] = mysteries;
  s.drafts.classification.viewed = bodies.map(body => body.id);
  assert.deepEqual(saved(s).drafts.classification.viewed, labBodies.map(body => body.id));
  assert.equal(firstReady(saved(s), 4), true, '4a는 끝난 그대로다');
  sortBody(s.drafts.classification.answers, first.id, first.kind);
  const back = saved(s).drafts.classification;
  assert.deepEqual([needsShield(back, first), needsShield(back, second)], [false, true]);
  // 틀린 칸에 있던 것은 나눈 것이 아니다.
  s.drafts.classification.answers[second.id] = { kind: second.kind === 'star' ? 'planet' : 'star', reason: '' };
  assert.equal(needsShield(saved(s).drafts.classification, second), true);
});

test('예전 저장: 까닭을 고르던 중에 멈춘 기록도 다시 묻지 않고 이어진다', () => {
  const s = tested();
  s.drafts.classification.viewed = bodies.map(body => body.id);
  s.drafts.classification.answers = Object.fromEntries(bodies.map(body => [body.id, { kind: body.kind, reason: '' }]));
  const back = saved(s);
  assert.equal(stageReady(back, 4), true);
  // 이름표가 틀린 천체는 여전히 다시 나눈다.
  s.drafts.classification.answers.venus = { kind: 'star', reason: 'bright' };
  assert.equal(stageReady(saved(s), 4), false);
});

// --- 할 일 5: 북극성 찾기, 어디쯤일지 먼저 짐작하기 ---
const pole = projectedStars.find(star => star.id === 'Polaris');
const unit = (() => { const [a, b] = ['Merak', 'Dubhe'].map(id => projectedStars.find(star => star.id === id)); return Math.hypot(a.x - b.x, a.y - b.y); })();

test('깃발을 꽂기 전에는 늘이는 손잡이가 없고, 어디에 꽂아도 손잡이가 나온다', () => {
  const chart = guess => starChart({ pointers: ['Merak', 'Dubhe'], guess });
  assert.doesNotMatch(chart(null), /polaris-handle|pointer-extend/, '짐작하기 전에는 자도, 방향을 보여 주는 점선도 없다');
  assert.doesNotMatch(chart(null), /r="100"/, '북극성이 한가운데인 원은 찾은 뒤에만 그린다');
  assert.match(starChart({ pointers: ['Merak', 'Dubhe'], polarisFound: true }), /r="100"/);
  for (const guess of [{ x: 160, y: 380 }, { x: 440, y: 60 }, { x: pole.x, y: pole.y }]) {
    assert.match(chart(guess), /id="polaris-handle"/);
    assert.match(chart(guess), /class="guess-flag"/);
  }
});

test('깃발은 하늘판 어디를 눌러도 그 자리에 꽂히고, 그림은 판 밖으로 나가지 않는다', () => {
  const sky = { top: 32, right: 719 }; // 1280×800에서 보이는 하늘판의 위·오른쪽 끝(지도 좌표)
  for (const [x, y] of [[-89, 219], [300, 220], [140, 40], [400, 60], [700, 45], [715, 400]]) {
    const flag = plantFlag(x, y, sky), turn = flag.lean * Math.PI / 180;
    assert.deepEqual([flag.x, flag.y], [x, y]);
    for (const [px, py] of [[0, -50], [25.6, -50], [25.6, -30]]) { // 깃대 끝과 깃발 천의 모서리
      const cx = x + (flag.flip ? -1 : 1) * (px * Math.cos(turn) - py * Math.sin(turn)), cy = y + px * Math.sin(turn) + py * Math.cos(turn);
      assert.ok(cx <= sky.right && cy >= sky.top, `${x},${y}에 꽂은 깃발이 판 밖(${Math.round(cx)},${Math.round(cy)})으로 나간다`);
    }
  }
  assert.deepEqual(plantFlag(300, 220, sky), { x: 300, y: 220, lean: 0, flip: false }, '가운데에서는 똑바로 선다');
});

test('찾은 뒤에는 내 깃발과 북극성이 몇 칸 차이인지 보인다', () => {
  assert.equal(polarisGap({ x: pole.x, y: pole.y }), 0);
  assert.equal(polarisGap({ x: pole.x + unit * 2.1, y: pole.y }), 2);
  assert.equal(polarisGap({ x: pole.x, y: pole.y - unit * 3.4 }), 3);
  const chart = starChart({ pointers: ['Merak', 'Dubhe'], polarisFound: true, guess: { x: pole.x + unit * 2.1, y: pole.y } });
  assert.match(chart, /class="guess-flag"/);
  assert.match(chart, />2칸 차이</);
  assert.equal((chart.match(/class="gap-step"/g) || []).length, 2, '차이 나는 칸마다 눈금이 하나씩');
  assert.doesNotMatch(starChart({ pointers: ['Merak', 'Dubhe'], polarisFound: true, guess: { x: pole.x, y: pole.y } }), /칸 차이/, '딱 맞으면 차이를 그리지 않는다');
  assert.doesNotMatch(starChart({ pointers: ['Merak', 'Dubhe'], polarisFound: true }), /guess-flag/, '깃발 없이 찾은 옛 기록은 그대로');
});

test('찾은 북극성의 이름은 고리와 깃발 점선에 가리지 않는다', () => {
  const label = guess => { const [, x, anchor] = starChart({ pointers: ['Merak', 'Dubhe'], polarisFound: true, guess }).match(/<text x="([\d.]+)"[^>]*class="star-label"[^>]*text-anchor="(\w+)"[^>]*>북극성</); return [+x - pole.x, anchor]; };
  assert.deepEqual(label({ x: pole.x - 80, y: pole.y }).map(v => typeof v === 'number' ? v > 18 : v), [true, 'start'], '깃발이 왼쪽이면 이름은 오른쪽');
  assert.deepEqual(label({ x: pole.x + 80, y: pole.y }).map(v => typeof v === 'number' ? v < -18 : v), [true, 'end'], '깃발이 오른쪽이면 이름은 왼쪽');
});

test('짐작하기 전과 늘이는 동안의 안내는 「다섯 배」를 말하지 않는다', () => {
  const s = freshState(); s.scene = 's5a';
  s.drafts.pattern.shapes = { cassiopeia: '별들이 지그재그로 꺾여 놓여 있어요.', dipper: '별들이 국자 모양으로 놓여 있어요.' };
  s.drafts.pattern.polaris = { pointers: ['Merak', 'Dubhe'], found: false };
  const guide = ui => getLearningGuide(s, { round: 2, ...ui }).text;
  assert.match(guide({}), /깃발/);
  assert.match(guide({ polarisGuess: { x: 200, y: 200 } }), /손잡이/);
  for (const text of [guide({}), guide({ polarisGuess: { x: 200, y: 200 } })]) assert.doesNotMatch(text, /5배|다섯/);
});

// 3장: 앞의 세 행성은 조사하고, 뒤의 세 행성은 이름표 없이 나온다.
const planetNames = /수성|금성|화성|목성|토성|천왕성|해왕성/;
const surveyed = (...ids) => {
  const s = freshState(), d = s.drafts.planets; s.scene = 's3a';
  for (const id of ids) { d.selected = id; recordPlanet(d, planets.find(planet => planet.id === id).feature, { rotation: 0, zoom: 1 }, '3d'); }
  d.selected = nextPlanet(d) || d.selected;
  return s;
};

test('3a: 조사하는 여섯은 그대로이고, 이름표 없는 셋은 태양계 순서로 나오지 않아 자리로 답이 새지 않는다', () => {
  assert.deepEqual([...surveyOrder].sort(), [...requiredPlanets].sort());
  assert.deepEqual(surveyOrder.slice(0, 3), requiredPlanets.slice(0, 3));
  assert.notDeepEqual(unnamedPlanets, requiredPlanets.slice(3));
  const tabs = records => planetTabs(records).map(planet => planet.id);
  assert.deepEqual(tabs({}), ['mercury', 'venus', 'earth', ...unnamedPlanets, 'uranus', 'neptune']);
  // 이름을 찾은 행성은 태양계 순서의 제자리로 간다. 다 찾으면 여덟이 모두 실제 순서다.
  assert.deepEqual(tabs({ jupiter: {} }), ['mercury', 'venus', 'earth', 'jupiter', 'mars', 'saturn', 'uranus', 'neptune']);
  assert.deepEqual(tabs({ jupiter: {}, mars: {} }), ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']);
  assert.deepEqual(tabs({ jupiter: {}, mars: {}, saturn: {} }), planets.map(planet => planet.id));
  const s = surveyed('mercury', 'venus', 'earth');
  assert.equal(isUnnamed(s.drafts.planets.selected, s.drafts.planets.records), true);
  assert.equal(isUnnamed('earth', s.drafts.planets.records), false);
  assert.equal(isUnnamed('uranus', {}), false);
});

test('3a: 특징을 찾을 때마다 후보가 줄고, 마지막 둘은 아이가 정한다', () => {
  for (const id of unnamedPlanets) {
    const spots = planetSpots[id], all = spots.map((_, index) => index);
    assert.equal(suspects(id).length, 8);
    for (const index of all) {
      const left = suspects(id, [index]);
      assert.ok(left.includes(id) && left.length >= 2 && left.length < 8, `${id} ${index}`);
      for (const more of all) assert.ok(suspects(id, [index, more]).length <= left.length);
    }
    assert.equal(suspects(id, all).length, 2, '게임이 답 하나만 남겨 보여 주지 않는다');
    assert.equal(spots.filter(spot => spot.proof).length, 1);
    // 「그림 보기」에서도 마지막 둘을 가를 수 있다.
    assert.ok(spots.find(spot => spot.proof).xy);
    for (const spot of spots) assert.doesNotMatch(spot.title + spot.text, planetNames);
  }
  // 토성은 마지막에 맞힌다. 남는 상대가 이미 조사한 행성이면 특징을 보지 않고도 하나만 남는다.
  assert.deepEqual(suspects('saturn', [0, 1, 2]).filter(id => surveyOrder.includes(id)), ['saturn']);
});

test('3a: 아직 모르는 것과 틀린 것을 다르게 말하고, 어느 쪽도 답을 말하지 않는다', () => {
  for (const id of unnamedPlanets) {
    const proof = planetSpots[id].findIndex(spot => spot.proof), rest = [0, 1, 2].filter(index => index !== proof);
    const other = suspects(id, [0, 1, 2]).find(name => name !== id);
    // 특징이 모자라면 맞는 이름을 눌러도 틀린 이름을 눌러도 같은 말을 한다.
    for (const found of [[], rest]) assert.deepEqual(judgeName(id, id, found), judgeName(id, other, found));
    assert.match(judgeName(id, id, rest).text, /하나 더 찾아봐요/);
    assert.equal(judgeName(id, id, rest).waiting, true);
    assert.equal(judgeName(id, id, [proof]).correct, true);
    const wrong = judgeName(id, other, [proof]);
    assert.ok(!wrong.correct && !wrong.waiting);
    for (const said of [judgeName(id, id, []), judgeName(id, id, rest), wrong]) assert.doesNotMatch(said.text, planetNames);
  }
});

test('3a: 이름을 맞히면 여섯 기록의 저장 모양이 예전과 같고, 옛 저장도 이어진다', () => {
  const s = surveyed(...surveyOrder);
  assert.equal(firstReady(s, 3), true);
  for (const id of requiredPlanets) assert.deepEqual(s.drafts.planets.records[id], { feature: planets.find(planet => planet.id === id).feature, candidate: id, view: { rotation: 0, zoom: 1 }, mode: '3d' });
  // 예전 순서로 화성까지만 조사한 저장: 화성은 이름이 남고, 다음은 이름표 없는 행성이다.
  const old = saved(surveyed('mercury', 'venus', 'earth', 'mars'));
  assert.equal(isUnnamed('mars', old.drafts.planets.records), false);
  assert.equal(nextPlanet(old.drafts.planets), 'jupiter');
});

test('3a: 이름표 없는 행성의 이름은 안내·힌트·화면 어디에도 나오지 않고, 쓴 카드에 그림이 붙지 않는다', () => {
  const s = surveyed('mercury', 'venus', 'earth'), id = s.drafts.planets.selected, proof = planetSpots[id].findIndex(spot => spot.proof);
  for (const text of [nextTask(s), ...hints(s)]) assert.doesNotMatch(text, planetNames);
  for (const [ui, target] of [
    [{ three: true, spots: {} }, '#planet-viewer'],
    [{ three: false, spots: {} }, '.planet-fog'],
    [{ three: false, spots: {}, revealed: { [id]: true } }, '.planet-marks'],
    [{ three: true, spots: { [id]: [proof] } }, '#planet-names'],
  ]) {
    const guide = getLearningGuide(s, ui);
    assert.equal(guide.target, target);
    assert.doesNotMatch(guide.text, planetNames);
  }
  assert.doesNotMatch(source('space-stages.js') + source('space-stages.css'), /card-planet|is-used/);
  for (const text of ['아직 정할 수 없어요. 하나 더 찾아봐요.', ...hints(s).slice(1)]) assert.ok(voiceForText(text), text);
});

test('활동 화면의 되묻는 말과 참고 자료는 모두 존댓말이다', () => {
  const groups = [zoomChoices(), moonSurfaceChoices([{ x: 30, y: 30 }, { x: 60, y: 60 }]), phaseChangeChoices(), cloudChoices(), dayCompareChoices([3, 14]),
    phaseChoices(14, { amount: 50, side: 'right' }), lightChoices(), shapeChoices('cassiopeia'), shapeChoices('dipper'), patternChoices('cassiopeia')].flat();
  const order = [...solarOrder]; [order[1], order[2]] = [order[2], order[1]];
  const said = [...groups.flatMap(group => group.options.map(option => option.hint).filter(Boolean)), choiceFeedback([]).text, ...planetGroups.map(group => group.info),
    solarFeedback({ order, groups: {} }, 0).text, solarFeedback({ order: solarOrder, groups: {} }, 0).text, solarFeedback({ order: [], groups: { mars: 'gas' } }, 1).text, ...Object.values(stageGuesses).flatMap(guess => [guess.question, ...guess.options, guess.found])];
  assert.ok(said.length > 40);
  for (const text of said) for (const sentence of text.split(/(?<=[.?!])\s+/)) assert.match(sentence, /요[.?!]$/, text);
  // 코드 안에 바로 적은 말도 같다.
  assert.doesNotMatch(source('learning.js'), /[^'`]*(봐|줘|야|었어|았어|있어|까워)[.!?]['`]/);
});

test('화면 글을 바꾸면 녹음도 함께 바꾼다', () => {
  const flat = text => text.replace(/\s+/g, ' ');
  const screen = flat(readdirSync(new URL('../src/', import.meta.url)).filter(file => /^[^.].*\.js$/.test(file) && file !== 'voice-lines.js').map(source).join(' '));
  // 화면 글이 없는 환영 음성과 이제 쓰지 않는 도입 대사만 뺀다.
  assert.deepEqual(voiceLines.filter(line => !screen.includes(flat(line.text))).map(line => line.id), ['welcome', 'intro-alert']);
});
