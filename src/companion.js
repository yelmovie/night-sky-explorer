import { firstReady, stageReady, completedCount } from './state.js';
import { icon } from './drawing.js';
import { planets, solarOrder, bodies, labBodies } from './data.js';
import { isCloudy } from './discovery-route.js';
import { isUnnamed } from './planet-spots.js';
import { learningUI } from './learning-ui.js';
import { getStageAction, getLearningGuide, questionLock } from './progression.js';

// 2a(12-22): 처음 만난 흐린 날. 달 그림 대신 「관측 못함」으로 적는 방법을 안내한다.
const cloudStep = state => state.scene === 's2a' && isCloudy(state.drafts.phases, state.drafts.phases.day) && !state.drafts.phases.cloudy.length;

// 5a 마지막 묶음(북극성 찾기): 두 별 무리의 모양을 다 고른 뒤.
const polarisPhase = state => Object.values(state.drafts.pattern.shapes || {}).filter(value => String(value).trim().length >= 3).length >= 2 && !state.drafts.pattern.polaris?.found;
export function nextTask(state) {
  const scene = state.scene, drafts = state.drafts;
  if (!/^s[1-5][ab]$/.test(scene)) return '지도에서 빛나는 다음 시설로 함께 가요.';
  const number = +scene[1], part = scene.at(-1);
  if (scene === 's2a' && ['night', 'light'].includes(learningUI.moonMode)) return getLearningGuide(state, learningUI).text;
  if (scene === 's2b' && stageReady(state, 2) && state.bonus?.path !== 'done' && !state.evidence[2]) return '날짜에 맞는 달을 들고, 달빛 길의 문을 차례로 열어요.';
  // 틀려서 잠겼거나 문장 고르기가 남아 「다음」이 닫혀 있으면 화면 제목 줄과 같은 말을 한다(12-26).
  const { round } = learningUI;
  if (questionLock(state, round)?.locked || part === 'a' && firstReady(state, number) && getStageAction(state, round).disabled) return getLearningGuide(state, learningUI).text;
  if (cloudStep(state)) return '구름에 가려 달이 보이지 않아요. 관측일지에 어떻게 적을지 골라요.';
  // 인증서의 「달 다시 관측」: 오른쪽 아래 단추가 인증서로 돌아가는 단추라 「다음 활동」이라고 하지 않는다.
  if (scene === 's2a' && learningUI.moonAgain) return '날짜가 다른 달을 다시 살펴봐요. 다 보면 오른쪽 아래에서 인증서로 돌아가요.';
  if (part === 'a' ? firstReady(state, number) : stageReady(state, number)) return part === 'a' ? '준비됐어요! 오른쪽 아래에서 다음 활동을 열어요.' : '완성됐어요! 오른쪽 아래에서 연구 기록을 받아요.';
  switch (scene) {
    case 's1a': return drafts.moon.photos.length ? '배율을 바꾸어 두 번째 사진을 담아요.' : '달을 가운데로 옮기고, 초점을 선명하게 맞춰요.';
    case 's1b': return `${drafts.moon.comparisons.filter(card => card.spots.length === 2 && card.observation.trim().length >= 3).length}/2 비교 완료 · 표면 두 곳을 고르고 어느 쪽이 더 어두운지 비교해요.`;
    case 's2a': return `${drafts.phases.captures.length}/6 기록 · 날짜를 누르면 그날의 달이 담겨요. 밝은 쪽이 어디인지 살펴봐요.`;
    case 's2b': return '내 예상을 만들어 저장해요. 그다음 관측 자료와 나란히 놓고 비교해요.';
    case 's3a': return isUnnamed(drafts.planets.selected, drafts.planets.records) ? '이름표가 없는 행성이에요. 특징을 찾아 누구인지 알아봐요.' : `${planets.find(planet => planet.id === drafts.planets.selected)?.name || '행성'}의 특징을 골라요. 근거가 맞으면 다음 행성이 이어져요.`;
    case 's3b': return solarOrder.every((id, index) => drafts.planets.order[index] === id) ? '행성을 특징별로 묶어요. 놓을 때마다 근거를 확인해 줘요.' : '행성을 끌거나, 고른 뒤 자리를 눌러요. 배치는 바로 확인돼요.';
    case 's4a': return `가려 본 천체 ${labBodies.filter(body => drafts.classification.viewed.includes(body.id)).length}/6 · 가림판으로 태양빛을 막고, 천체를 하나씩 눌러 봐요.`;
    case 's4b': return `${bodies.filter(body => drafts.classification.answers[body.id]?.kind === body.kind && drafts.classification.answers[body.id]?.reason === body.evidence).length}/8 판별 · 가림판 실험으로 별과 행성을 나눠요.`;
    case 's5a': return polarisPhase(state) ? '국자 끝 두 별로 북극성을 찾아요. 어디쯤일지 먼저 깃발을 꽂아요.' : '두 구역의 별을 하나씩 눌러 살펴보고, 별들이 놓인 모양을 골라요.';
    case 's5b': return '별을 차례로 누르면 선이 이어져요. 두 패턴을 만들고 기준과 비교해요.';
    default: return '';
  }
}

export function hints(state) {
  const common = nextTask(state);
  if (state.scene === 's2a' && learningUI.moonMode === 'night') return [common,
    '저녁과 새벽을 번갈아 눌러요. 보름달이 어느 쪽에 보이나요?',
    '하룻밤 동안 달의 자리는 바뀌어도 모양은 거의 같아요. 날짜별 달로 돌아가 여러 날을 비교해 봐요.'];
  if (state.scene === 's2a' && learningUI.moonMode === 'light') return [common,
    '노란 화살표를 따라가 보세요. 달에서 태양을 향한 쪽이 밝아요.',
    '상현달과 하현달을 번갈아 눌러요. 지구에서 보면 어느 쪽이 밝은지 살펴봐요.'];
  const details = {
    s1a: ['망원경 속 달을 손가락으로 끌어 가운데 원에 놓아요. 그다음 배율과 초점을 맞춰요.', '달이 가운데 원에 들어오면 배율과 초점을 맞춰요. 사진 둘은 배율이 달라야 해요.'],
    s1b: ['밝은 곳과 어두운 곳을 하나씩 골라요.', '확대된 두 그림을 비교하고 자료와 맞는 문장을 골라요. 두 번째 카드도 완성해요.'],
    s2a: ['날짜 버튼을 누르면 그날의 달이 사진으로 담겨요. 밝은 부분이 어떻게 변하는지 살펴봐요.', '날짜 버튼을 누르면 그날 달을 보고 사진으로 담아요. 15일 앞뒤 날짜를 모두 모아요.'],
    s2b: ['앞서 모은 사진에서 밝은 부분이 커지는지 작아지는지 봐요.', '예상을 저장하면 관측 자료가 옆에 나와요. 크기와 방향을 비교해 맞는 문장을 골라요.'],
    s3a: ['모형을 돌리고 확대해서 무늬나 고리를 살펴봐요.', '행성을 돌려 반짝이는 곳 세 군데를 찾은 뒤 맞는 특징을 골라요. 수성부터 토성까지 조사해요.'],
    s3b: ['행성을 고르고 자리를 눌러도, 끌어 놓아도 돼요. 배치 뒤 안내를 보고 수정해요.', '순서를 완성하면 연구 기록을 받을 수 있어요. 더 알아보고 싶으면 ‘선택 · 특징 묶기’를 열어요.'],
    s4a: ['먼저 예상을 고른 뒤, 가림판을 끌어 태양빛이 가는 길을 막아 봐요.', '가림판으로 태양빛을 막은 채 천체를 하나씩 눌러 봐요. 빛나는지 어두워지는지 살펴봐요.'],
    s4b: ['아주 밝게 보인다는 말만으로 별이라고 정할 수 있을까요?', '관측 기록을 열어 봐요. 가림판 실험에서 그 천체는 어떻게 됐나요?'],
    s5a: ['별을 번호 순서대로 눈으로 따라가요. 꺾이는 곳과 길게 뻗은 곳을 찾아봐요.', '위쪽과 아래쪽 별 무리 탭을 바꿔 가며 모두 관찰해요.'],
    s5b: ['별을 차례로 누르면 마지막 별에서 계속 이어져요. 새 연결 시작으로 끊을 수 있어요.', '두 선 이상 만든 뒤 패턴을 저장해요. 기준과 다른 선도 좋아요. 기준선과 비교해 맞는 문장을 골라요.'],
  };
  if (state.scene === 's2b' && stageReady(state, 2) && state.bonus?.path !== 'done' && !state.evidence[2]) return [common, '표지판에 적힌 날의 달을 떠올려요. 밝은 쪽과 밝은 부분의 크기가 같은 달을 들고 가요.', '달리기가 어려우면 달 카드로 문을 열어도 돼요.'];
  if (cloudStep(state)) return [common, '달을 보지 못했는데 달 그림을 그려도 될까요?', '달이 없어진 걸까요, 구름에 가려 안 보이는 걸까요?'];
  if (state.scene === 's3a' && isUnnamed(state.drafts.planets.selected, state.drafts.planets.records)) return [common, details.s3a[0], '특징을 찾을 때마다 아닌 이름이 흐려져요. 두 이름이 남으면 참고 자료와 견주어 봐요.'];
  if (state.scene === 's5a' && polarisPhase(state)) return [common, '국자 끝에 있는 두 별을 고르고 깃발을 꽂아요. 그다음 노란 손잡이를 끌어 봐요.', '두 별 사이만큼 한 칸씩 더 가요. 점선이 가리키는 쪽에 있는 별이에요.'];
  return [common, ...(details[state.scene] || ['빛나는 시설을 누르면 내가 뒤따라가요.', '시설마다 관찰과 비교를 마치면 불빛이 돌아와요.'])];
}

export function companionMarkup(state) {
  return `<aside class="companion-dock" aria-label="탐구 동행 루미"><button class="companion-button" data-action="hint" aria-label="달토끼 루미에게 힌트 받기"><i class="rabbit-portrait" aria-hidden="true"></i><span>루미 · 힌트</span></button><p id="companion-task" role="status">${nextTask(state)}</p><button class="kit-button" data-action="kit" aria-label="연구 키트 열기, 관측 기록 ${completedCount(state)}개 모음">${icon('book', 20)}<span>연구 키트</span><b>${completedCount(state)}/5</b></button></aside>`;
}
