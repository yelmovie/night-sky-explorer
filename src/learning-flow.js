import { bodies, planets, requiredPlanets, solarOrder } from './data.js';

export function recordPhase(phases, day) {
  if (!Number.isInteger(day) || day < 0 || day > 29) return false;
  phases.day = day;
  if (phases.captures.includes(day)) return false;
  phases.captures.push(day);
  return true;
}

export function recordPlanet(draft, feature, view, mode) {
  const planet = planets.find(item => item.id === draft.selected);
  draft.feature = feature;
  draft.candidate = planet.id;
  if (feature !== planet.feature) return false;
  draft.records[planet.id] = { feature, candidate: planet.id, view: { ...view }, mode };
  return true;
}

export function nextPlanet(draft) {
  return requiredPlanets.find(id => draft.records[id]?.feature !== planets.find(p => p.id === id).feature || draft.records[id]?.candidate !== id);
}

// misses: 이 천체에서 틀린 횟수. 1번째 다시 볼 곳 → 2번째 비교할 단서 → 3번째부터 실험에서 본 것을 함께 떠올린다(이름표는 말하지 않는다).
export function classificationFeedback(body, answer = {}, misses = 0) {
  if (!answer.kind || !answer.reason) return { tone: 'hint', correct: false, text: '이름표와 근거를 하나씩 골라 줘.' };
  const correct = answer.kind === body.kind && answer.reason === body.evidence;
  const seen = body.kind === 'star' ? '그대로 빛났어' : '어두워졌어';
  return { correct, tone: correct ? 'success' : 'hint', text: correct
    ? body.id === 'sun' ? '태양: 스스로 빛을 내니 별이야!' : body.kind === 'star' ? `${body.name}: 가림판과 상관없이 스스로 빛났으니 별이야!` : `${body.name}: 태양빛을 받아야 밝게 보였으니 행성이야! 태양빛을 반사한 거야.`
    : misses >= 3
      ? `가림판 실험을 떠올려 봐. ${body.id === 'sun' ? '태양은 가림판과 상관없이' : `${body.name}의 빛은 태양빛을 가렸을 때`} ${seen}. 그러면 근거와 이름표는?`
      : misses === 2
        ? `가림판 실험에서 ${body.name}의 빛이 어떻게 됐는지 ‘관측 기록’에서 봐.`
        : answer.reason === 'bright' || answer.reason === 'color'
          ? answer.kind === body.kind
            ? '이름표는 맞았어. 그런데 밝기나 색만으로는 설명이 부족해. 가림판 실험을 떠올려 봐.'
            : '밝기나 색만으로는 알 수 없어. 가림판 실험에서 어떻게 됐는지 떠올려 봐.'
          : answer.reason === body.evidence
            ? `근거는 정확해! 그 근거라면 ${body.name}에 어떤 이름표가 어울릴까?`
            : `가림판 실험에서 ${body.name}의 빛이 어떻게 됐는지 다시 떠올려 봐.` };
}

export function nextBody(answers, currentId) {
  const start = bodies.findIndex(body => body.id === currentId);
  for (let offset = 1; offset <= bodies.length; offset++) {
    const index = (start + offset) % bodies.length;
    if (!classificationFeedback(bodies[index], answers[bodies[index].id]).correct) return index;
  }
  return -1;
}

export function solarFeedback(draft, round) {
  // The Sun (order[0]) is fixed on the board, so only the eight planets are counted.
  const items = planets.map(p => p.id);
  const placed = items.filter((id, index) => round === 0 ? draft.order[index + 1] : draft.groups[id]);
  const correct = items.filter((id, index) => round === 0 ? draft.order[index + 1] === id : draft.groups[id] === planets.find(p => p.id === id).group);
  const misplaced = planets.find(planet => draft.groups[planet.id] && draft.groups[planet.id] !== planet.group);
  const retry = round === 0 ? '주황색 테두리의 행성을 자료와 다시 비교해 봐.' : `${misplaced?.name}의 겉모습을 조사 자료에서 다시 봐.`;
  return { tone: placed.length === correct.length && correct.length ? 'success' : 'hint', text:
    correct.length === items.length ? '모두 연결했어!' : `${correct.length}/${items.length} 연결 완료${placed.length > correct.length ? ' · ' + retry : ''}` };
}

export function connectStars(pattern, from, to) {
  if (!from || from === to || pattern.lines.some(line => line.includes(from) && line.includes(to))) return false;
  pattern.lines.push([from, to]);
  return true;
}
