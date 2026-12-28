// 0일째는 삭. 날짜와 밝은 쪽은 drawing.js의 한 달 모형(북쪽을 위로 둔 그림)을 따른다.
// 관찰 시각과 방향은 한반도 중위도에서의 대표 예시이며, 달력 날짜나 뜨고 지는 시각의 예보가 아니다.
// https://science.nasa.gov/moon/moon-phases/  https://science.nasa.gov/moon/top-moon-questions/
import { phase } from './drawing.js';
import { phaseChoices } from './reflection-chips.js';

export function moonDay(day) {
  const { amount, side } = phase(day);
  const right = side === 'right';
  const direction = right ? '오른쪽' : '왼쪽';
  const shape = amount < 3 ? '거의 보이지 않아요'
    : amount >= 95 ? '둥글게 보여요'
    : direction + (amount < 25 ? '이 가늘게 보여요' : amount < 45 ? '이 반보다 작게 보여요'
      : amount <= 57 ? ' 반이 밝게 보여요' : '이 반보다 넓게 보여요');
  if (amount < 3) return { name: '삭 무렵', shape, sky: '태양과 같은 쪽에 있어요' };
  if (amount >= 95) return { name: '보름달 무렵', shape, sky: '초저녁 · 동쪽 하늘' };
  if (right) {
    if (day <= 5) return { name: '초승달 무렵', shape, sky: '해 진 뒤 · 서쪽 하늘' };
    if (day <= 8) return { name: '상현달 무렵', shape, sky: '초저녁 · 남쪽 하늘' };
    return { name: '차오르는 달', shape, sky: '초저녁 · 남동쪽 하늘' };
  }
  if (day <= 20) return { name: '기우는 달', shape, sky: '한밤중 · 남동쪽 하늘' };
  if (day <= 23) return { name: '하현달 무렵', shape, sky: '해 뜰 무렵 · 남쪽 하늘' };
  return { name: day < 25 ? '기우는 달' : '그믐달 무렵', shape, sky: day < 26 ? '해 뜨기 전 · 남동쪽 하늘' : '해 뜨기 전 · 동쪽 하늘' };
}

const round = { amount: 100, side: 'right', label: '둥근 달' };
export const moonOptions = {
  14: [{ amount: 50, side: 'right', label: '오른쪽 반달' }, round, { amount: 50, side: 'left', label: '왼쪽 반달' }],
  24: [{ amount: 31, side: 'left', label: '왼쪽이 밝은 달' }, { amount: 31, side: 'right', label: '오른쪽이 밝은 달' }, round],
};

// A tap saves the original and reveals the pair together. Keep the old save format:
// overlay means both pictures were shown. They no longer occupy the same space.
export function chooseMoon(prediction, day, index) {
  const option = moonOptions[day]?.[index];
  if (!option || prediction.revealed && prediction.original) return false;
  const { amount, side } = option;
  Object.assign(prediction, { amount, side, original: { amount, side }, revealed: true, overlay: true, reflection: '' });
  return true;
}

export function comparisonText(day, original) {
  const [area, direction] = phaseChoices(day, original);
  const match = area.options.find(x => x.id === 'similar' && x.ok) || area.options.find(x => x.ok);
  // A round disk or an invisible sliver has no obvious bright side to compare.
  const side = direction && original.amount > 5 && original.amount < 95
    ? direction.options.find(x => x.ok).text : '';
  return [match.text, side].filter(Boolean).join(' ');
}

// 예상은 채점하지 않는다. 관찰한 달에서 직접 찾을 수 있는 특징 하나만 확인한다.
export function observedShapeChoices(day) {
  return [day === 14 ? {
    key: 'shape', title: '14일째에 본 달은 어떤 모양인가요?',
    options: [
      { id: 'half', label: '반달이에요', text: '반달로 보였어요.', ok: false, hint: '관찰한 달의 양쪽 끝까지 밝은지 봐요.' },
      { id: 'round', label: '거의 둥글어요', text: '보름달처럼 거의 둥글게 보였어요.', ok: true },
    ],
  } : {
    key: 'shape', title: '24일째에 본 달은 어느 쪽이 밝나요?',
    options: [
      { id: 'left', label: '왼쪽', text: '왼쪽이 밝고 반달보다 가늘었어요.', ok: true },
      { id: 'right', label: '오른쪽', text: '오른쪽이 밝았어요.', ok: false, hint: '관찰한 달에서 하얗게 빛나는 쪽을 찾아봐요.' },
    ],
  }];
}

// The two photos surrounding the missing day must come from this learner's log.
export function clueDays(captures, day) {
  const ordered = [...new Set(captures)].filter(d => d !== day).sort((a,b) => a-b);
  const before = ordered.filter(d => d < day), after = ordered.filter(d => d > day);
  if (!before.length) return after.slice(0, 2);
  if (!after.length) return before.slice(-2);
  return [before.at(-1), after[0]];
}
