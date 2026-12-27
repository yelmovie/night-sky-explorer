import { bodies, planets, surveyOrder, solarOrder } from './data.js';
import { isCloudy } from './discovery-route.js';

export function recordPhase(phases, day) {
  if (!Number.isInteger(day) || day < 0 || day > 29) return false;
  phases.day = day;
  if (phases.captures.includes(day) || isCloudy(phases, day)) return false; // 흐린 날은 보지 못한 달을 그림으로 남기지 않는다
  phases.captures.push(day);
  return true;
}
// 12-22: 구름에 가린 날은 「관측 못함」으로 적는다. 달 그림(captures)과 처음 완성한 기록(evidence)은 건드리지 않는다.
export function recordCloudy(phases, day) {
  if (!isCloudy(phases, day) || phases.cloudy.includes(day)) return false;
  phases.day = day;
  phases.cloudy.push(day);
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
  return surveyOrder.find(id => draft.records[id]?.feature !== planets.find(p => p.id === id).feature || draft.records[id]?.candidate !== id);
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

export function solarFeedback(draft, round, selectedId = null) {
  // The Sun (order[0]) is fixed on the board, so only the eight planets are counted.
  const items = planets.map(p => p.id);
  const placed = items.filter((id, index) => round === 0 ? draft.order[index + 1] : draft.groups[id]);
  const correct = items.filter((id, index) => round === 0 ? draft.order[index + 1] === id : draft.groups[id] === planets.find(p => p.id === id).group);
  const misplaced = planets.find(planet => draft.groups[planet.id] && draft.groups[planet.id] !== planet.group);
  const retry = round === 0 ? '주황색 테두리의 행성을 자료와 다시 비교해 봐요.' : `${misplaced?.name}의 겉모습을 조사 자료에서 다시 봐요.`;
  const progress = correct.length === items.length ? '모두 연결했어요!' : `${correct.length}/${items.length} 연결 완료${placed.length > correct.length ? ' · ' + retry : ''}`;
  const selected = round === 1 && planets.find(planet => planet.id === selectedId);
  return {
    tone: placed.length === correct.length && correct.length ? 'success' : 'hint',
    text: selected ? `${progress} · 선택: ${selected.name}` : progress,
  };
}

export function connectStars(pattern, from, to) {
  if (!from || from === to || pattern.lines.some(line => line.includes(from) && line.includes(to))) return false;
  pattern.lines.push([from, to]);
  return true;
}

// 4b 분류판(12-22): 이름표가 맞게 붙은 천체만 칸에 들어간다. 예전 저장에서 틀린 이름표는 다시 나눌 천체로 돌아온다.
export function sortedKinds(answers = {}) {
  return Object.fromEntries(bodies.filter(body => answers[body.id]?.kind === body.kind).map(body => [body.id, body.kind]));
}
// 처음 보는 빛(12-25): 맞는 칸에 들어가기 전에는 이름을 말하지 않고, 가림판 자리에 놓아 봐야 칸에 넣을 수 있다.
export const bodyName = (body, answers = {}) => body.mystery && answers[body.id]?.kind !== body.kind ? body.mystery : body.name;
export const needsShield = (classification, body) => !!body?.mystery && !classification.viewed.includes(body.id);
// 천체를 칸에 놓는다. 맞으면 이름표를 남기고, 틀리면 아무것도 바꾸지 않는다(바로 다시 하기, 벌점 없음).
export function sortBody(answers, id, kind) {
  const body = bodies.find(item => item.id === id);
  if (!body) return null;
  const ok = body.kind === kind;
  if (ok) answers[id] = { kind, reason: body.evidence };
  return { ok, body };
}
// 맞는 칸이면 가림판으로 본 것을 말한다. 틀린 칸이면 답도 규칙도 말하지 않고 다시 볼 곳만 묻는다(misses: 이 판에서 틀린 횟수).
const hasFinal = word => (word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0;
export function sortFeedback(body, kind, ok, misses = 0) {
  const name = body.mystery ? '이 빛' : body.name, topic = name + (hasFinal(name) ? '은' : '는');
  if (!ok) return { tone: 'hint', text: misses >= 2 ? '가림판을 다시 끼워 볼까요?' : `어? 가림판 실험에서 ${topic} 어땠나요?` };
  const seen = body.id === 'sun' ? '태양은 그대로 빛나요' : body.kind === 'star' ? `${topic} 가려도 그대로 빛나요` : `${topic} 태양빛을 가리니 어두워졌어요`;
  return { tone: 'success', text: `${seen}. ${kind === 'star' ? '별' : '행성'} 칸이 맞아요!${body.mystery ? ` 알고 보니 ${body.name}${hasFinal(body.name) ? '이에요' : '예요'}!` : ''}` };
}
