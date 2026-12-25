import { planets, unnamedPlanets } from './data.js';

// 행성마다 돌려서 찾는 관찰 지점. u·v는 모형 그림 위의 자리(0~1), at은 행성 반지름을 1로 둔 자리(고리처럼 표면 밖).
// 이름표 없는 행성(12-25): fits는 그 특징을 찾은 뒤에도 후보로 남는 행성, proof는 마지막 둘을 가르는 특징, xy는 「그림 보기」에서 누르는 자리(%).
// 이 셋의 제목과 설명에는 행성 이름을 쓰지 않는다. 마지막에 남는 상대는 아직 조사하지 않은 행성으로 둔다(화성만은 땅이 있는 행성이 모두 앞에 나와 지구가 남는다).
export const planetSpots = {
  mercury: [
    { u: 0.125, v: 0.5, title: '충돌 구덩이', text: '크고 작은 구덩이가 빽빽해요. 우주를 떠돌던 돌덩이가 부딪친 자국이에요.' },
    { u: 0.625, v: 0.5, title: '회색 암석 표면', text: '회색 돌로 된 땅이에요. 구덩이가 오랫동안 그대로 남아 있어요.' },
    { u: 0.625, v: 0.167, title: '달과 닮은 모습', text: '회색빛에 구덩이가 많아 달과 비슷해 보여요. 하지만 수성은 태양 둘레를 도는 행성이에요.' },
  ],
  venus: [
    { u: 0.15, v: 0.5, title: '두꺼운 구름', text: '노르스름한 구름이 행성 전체를 덮고 있어요.' },
    { u: 0.5, v: 0.3, title: '보이지 않는 땅', text: '구름이 너무 두꺼워서 우주에서는 표면이 보이지 않아요.' },
    { u: 0.85, v: 0.65, title: '뜨거운 행성', text: '두꺼운 대기가 열을 가두어 여덟 행성 가운데 가장 뜨거워요.' },
  ],
  earth: [
    { u: 0.08, v: 0.5, title: '푸른 바다', text: '표면의 약 70%가 바다예요. 그래서 우주에서 푸르게 보여요.' },
    { u: 0.556, v: 0.42, title: '육지', text: '누런 사막과 초록빛 숲이 있는 땅이 보여요.' },
    { u: 0.78, v: 0.8, title: '흰 구름', text: '작은 물방울과 얼음 알갱이가 모인 구름이 소용돌이치며 움직여요.' },
  ],
  mars: [
    { u: 0.2, v: 0.4, title: '붉은 흙', text: '땅이 온통 붉은 흙과 돌로 덮여 있어요.', fits: ['earth', 'mars'], proof: true, xy: [30, 36] },
    { u: 0.69, v: 0.47, title: '어두운 무늬', text: '어두운 곳은 검은 암석과 모래가 드러난 땅이에요.', fits: ['mercury', 'earth', 'mars'], xy: [68, 60] },
    { u: 0.5, v: 0.03, title: '극지방의 흰 얼음', text: '북극과 남극에 얼음이 하얗게 덮여 있어요.', fits: ['earth', 'mars'], xy: [51, 13] },
  ],
  jupiter: [
    { u: 0.6, v: 0.5, title: '여러 줄무늬', text: '밝은 띠와 어두운 띠가 번갈아 보여요. 빠르게 움직이는 구름이에요.', fits: ['jupiter', 'saturn'], xy: [34, 41] },
    { u: 0.156, v: 0.552, title: '커다란 소용돌이', text: '지구보다 큰 폭풍이에요. 150년 넘게 사라지지 않고 있어요.', fits: ['jupiter', 'saturn'], proof: true, xy: [61, 69] },
    { u: 0.625, v: 0.167, title: '구름뿐인 극지방', text: '땅은 보이지 않고, 크고 작은 구름 소용돌이가 모여 있어요.', fits: ['venus', 'jupiter', 'saturn', 'uranus', 'neptune'], xy: [50, 14] },
  ],
  saturn: [
    { at: [-1.8, 0, 0], title: '넓고 뚜렷한 고리', text: '수많은 얼음 조각과 돌 조각이 모여 넓은 고리를 이루어요.', fits: ['saturn', 'uranus'], proof: true, xy: [88, 64] },
    { u: 0.6, v: 0.5, title: '옅은 줄무늬', text: '줄무늬가 있지만 옅고 부드러워요.', fits: ['jupiter', 'saturn', 'uranus', 'neptune'], xy: [55, 37] },
    { u: 0.625, v: 0.167, title: '조금 납작한 모양', text: '제자리에서 아주 빠르게 돌아서 위아래가 조금 눌린 모양이에요.', fits: ['jupiter', 'saturn', 'uranus', 'neptune'] },
  ],
  uranus: [
    { u: 0.2, v: 0.5, title: '옅은 청록색', text: '행성 전체가 옅은 청록색으로 보여요.' },
    { u: 0.55, v: 0.35, title: '매끈한 겉모습', text: '줄무늬나 소용돌이가 거의 보이지 않아요.' },
    { u: 0.85, v: 0.08, title: '옆으로 누운 행성', text: '자전축이 크게 기울어 옆으로 누운 채 태양 둘레를 돌아요.' },
  ],
  neptune: [
    { u: 0.15, v: 0.3, title: '짙은 푸른색', text: '행성 전체가 짙은 푸른색으로 보여요.' },
    { u: 0.414, v: 0.594, title: '어두운 점', text: '지구만큼 큰 폭풍이었어요. 탐사선 보이저 2호가 찾아냈어요.' },
    { u: 0.75, v: 0.5, title: '빠른 바람', text: '태양계에서 가장 빠른 바람이 불어요.' },
  ],
};
export const spotsLeft = (id, found = []) => planetSpots[id].length - found.length;

export const isUnnamed = (id, records) => unnamedPlanets.includes(id) && !records[id];
// 위쪽 행성 단추의 차례. 이름을 찾은 행성은 태양계 순서의 제자리로 가고, 이름표 없는 행성은 천왕성 앞에 모여 있다.
export function planetTabs(records) {
  const named = planets.filter(planet => !isUnnamed(planet.id, records)), at = named.findIndex(planet => planet.id === 'uranus');
  return [...named.slice(0, at), ...unnamedPlanets.filter(id => isUnnamed(id, records)).map(id => planets.find(planet => planet.id === id)), ...named.slice(at)];
}
export const suspects = (id, found = []) => planets.map(planet => planet.id).filter(other => found.every(index => planetSpots[id][index].fits.includes(other)));
// 특징이 모자란 것(waiting)과 틀린 것을 다르게 말한다. 특징이 모자라면 어느 이름을 눌러도 같은 말이라 맞았는지 새지 않는다.
export function judgeName(id, pick, found = []) {
  if (!found.length) return { correct: false, waiting: true, text: '반짝이는 곳에서 특징부터 찾아봐요.' };
  if (!found.some(index => planetSpots[id][index].proof)) return { correct: false, waiting: true, text: '아직 정할 수 없어요. 하나 더 찾아봐요.' };
  return pick === id ? { correct: true, waiting: false, text: '' } : { correct: false, waiting: false, text: '찾은 특징과 맞지 않아요. 참고 자료에서 겉모습을 견주어 봐요.' };
}
