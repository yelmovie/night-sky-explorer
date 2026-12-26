// Tap-to-choose observation sentences replace free typing on tablets.
// Every choice is checked against the student's own data, so the concept is still judged, not skipped.
import { phase } from './drawing.js';
import { patternRegions, referenceLines } from './data.js';
import { surfaceBrightness } from './moon-brightness.js';

const lineKey = line => [...line].sort().join(':');

// 1b: 학생이 고른 두 곳의 실제 그림 밝기(moon-brightness.js)로 판정한다.
// 눈으로 가리기 어려운 차이(8 미만)는 어느 쪽을 골라도 받아 주고, 그림과 분명히 어긋나는 문장만 돌려보낸다.
export function moonSurfaceChoices(spots = []) {
  const [first, second] = spots.map(surfaceBrightness), gap = (first ?? 0) - (second ?? 0), same = Math.abs(gap) < 2;
  const hint = '두 확대 그림을 나란히 봐요. 짙은 회색이 더 넓은 쪽은 어디일까요?';
  return [{
    key: 'dark',
    title: '더 어두운 곳은 어디인가요?',
    options: [
      // 2026-12-11: 반대쪽이 더 밝은데도 「더 어두웠어요」를 받아 주던 여유를 없앴다. 차이가 작으면 「비슷해요」도 맞고, 눈으로 못 가릴 만큼(2 미만)이면 셋 다 받는다.
      { id: 'first', label: '①번', text: '①번 쪽이 더 어두웠어요.', ok: gap <= -4 || same, hint },
      { id: 'second', label: '②번', text: '②번 쪽이 더 어두웠어요.', ok: gap >= 4 || same, hint },
      { id: 'similar', label: '비슷해요', text: '두 곳의 밝기가 비슷했어요.', ok: Math.abs(gap) < 8, hint: '두 확대 그림의 회색이 정말 비슷할까요? 밝은 쪽과 어두운 쪽을 찾아봐요.' },
    ],
  }];
}

// 누른 차례로만 번호를 붙이면 늘 ①번(또는 늘 ②번)만 골라도 두 비교를 다 지나가는 차례가 넷씩 남는다(12-26). 더 어두운 쪽의 번호를 다른 비교의 답과 반대로 둔다.
export function numberSpots(spots, other) {
  const gap = ([a, b]) => b ? surfaceBrightness(a) - surfaceBrightness(b) : 0;
  const before = { '①': -1, '②': 1 }[other.observation[0]] ?? gap(other.spots); // 눈으로 못 가리는 두 곳은 셋 다 맞으니 아이가 고른 번호가 답이다
  return gap(spots) * before > 0 ? [...spots].reverse() : spots;
}

// 5a: 별 무리를 살펴본 뒤 별들이 놓인 모양을 고른다(북극성 주변 별자리 관찰).
export function shapeChoices(region) {
  const upper = region === 'cassiopeia';
  return [{
    key: 'shape',
    title: `별 ${upper ? '다섯' : '일곱'} 개가 놓인 모양은?`,
    options: [
      { id: 'zigzag', label: '지그재그', text: '별들이 지그재그로 꺾여 놓여 있어요.', ok: upper, hint: '별을 번호 순서대로 눈으로 따라가 봐요. 계속 꺾일까요, 한쪽이 길게 뻗을까요?' },
      { id: 'ladle', label: '국자 모양', text: '별들이 국자 모양으로 놓여 있어요.', ok: !upper, hint: '별을 번호 순서대로 눈으로 따라가 봐요. 네모난 그릇과 긴 손잡이가 보일까요?' },
      { id: 'line', label: '곧은 한 줄', text: '별들이 한 줄로 곧게 놓여 있어요.', ok: false, hint: '별들이 정말 한 줄로 곧게 서 있을까요? 꺾이는 곳을 찾아봐요.' },
    ],
  }];
}

// 거의 삭이거나 보름이면 그림에서 밝은 쪽을 가릴 수 없다. 볼 수 없는 것은 묻거나 판정하지 않는다.
const sideVisible = moon => moon.amount > 5 && moon.amount < 95;

// 2a: 여섯 날의 달을 다 담은 뒤 밝은 부분이 어떻게 달라졌는지 학생이 고른다(2026-12-11). 맞는 문장을 가운데에 둔다.
export function phaseChangeChoices() {
  return [{
    key: 'change',
    title: '여섯 날 동안 밝은 부분은?',
    options: [
      { id: 'grow', text: '밝은 부분이 계속 커지기만 했어요.', ok: false, hint: '달 그림을 끝까지 차례로 봐요. 마지막까지 계속 커졌을까요?' },
      { id: 'wax-wane', text: '밝은 부분이 커졌다가 작아졌어요.', ok: true },
      { id: 'same', text: '밝은 부분이 날마다 같았어요.', ok: false, hint: '달 그림을 처음부터 차례로 봐요. 밝은 부분이 모두 같을까요?' },
    ],
  }];
}

// 2a: 구름이 달을 가린 날, 관측일지에 어떻게 적을지 고른다(2026-12-22). 보지 못한 것은 지어 그리지 않고 「관측 못함」으로 적는다.
export function cloudChoices() {
  return [{
    key: 'cloud',
    title: '구름이 달을 가렸어요.', quiet: true, // 위 읽기 줄 「구름에 가려 안 보여요」와 같은 뜻이라 화면에는 쓰지 않는다(12-22 중복 안내)
    options: [
      { id: 'guess', text: '어제 본 달과 같게 그려요.', ok: false, hint: '보지 못한 달을 그리면 관측 기록이 아니에요. 본 것만 적어야 해요.' },
      { id: 'none', text: '관측 못함으로 적어요.', ok: true },
      { id: 'gone', text: '달이 없어졌다고 적어요.', ok: false, hint: '달은 구름 뒤에 그대로 있어요. 구름에 가려 보지 못했을 뿐이에요.' },
    ],
  }];
}

// 1장 첫 활동: 배율을 바꾼 두 사진을 비교한다(달 자체의 크기와 커 보이는 모습 구분). 맞는 문장이 늘 첫 줄이면 읽지 않고 누르므로 순서를 섞어 둔다.
export function zoomChoices() {
  return [{
    key: 'zoom',
    title: '배율을 높여 찍은 사진에서 달은?',
    options: [
      { id: 'grow', text: '달 자체가 더 커졌어요.', ok: false, hint: '같은 달을 배율만 바꿔서 봤어요. 달이 정말 커졌을까요?' },
      { id: 'look', text: '달은 그대로이고, 더 크게 보였어요.', ok: true },
    ],
  }];
}

// 4a: 가림판 실험을 마친 뒤 두 무리의 빛이 어디서 오는지 학생이 고른다. 「별」「행성」 이름은 고른 뒤에 붙인다.
export function lightChoices() {
  return [
    { key: 'lit', title: '가려도 그대로 빛난 천체는?', options: [
      { id: 'self', text: '스스로 빛을 내요.', ok: true },
      { id: 'sun', text: '다른 천체의 빛을 받아 밝게 보여요.', ok: false, hint: '빛을 받아야 보인다면 가렸을 때 어두워졌을 거예요. 이 천체들은 어떻게 됐나요?' }, // 이 무리에 태양이 있어 「태양빛을 받아」라고 쓰지 않는다
    ] },
    { key: 'dim', title: '가리면 어두워진 천체는?', options: [
      { id: 'self', text: '스스로 빛을 내요.', ok: false, hint: '스스로 빛난다면 가려도 그대로 빛났을 거예요. 가렸을 때 어떻게 됐나요?' },
      { id: 'sun', text: '태양빛을 받아 밝게 보여요.', ok: true },
    ] },
  ];
}

// 선택 활동: 날짜가 다른 달 그림(학습 모형) 두 장에서 같은 점과 달라진 점을 하나씩 고른다. 두 그림의 값으로 판정한다.
export function dayCompareChoices([first, second]) {
  const a = phase(first), b = phase(second), gap = Math.abs(a.amount - b.amount);
  const flipped = a.side !== b.side && sideVisible(a) && sideVisible(b);
  return [{
    key: 'same',
    title: '두 날의 같은 점은?',
    options: [
      { id: 'shape', label: '밝은 모양이 같음', text: '두 날의 밝은 부분 모양이 같아요.', ok: gap <= 5 && !flipped, hint: '두 그림의 밝은 부분을 나란히 놓고 다시 봐요.' },
      { id: 'moon', label: '같은 둥근 달', text: '두 날 모두 같은 둥근 달이에요.', ok: true },
    ],
  }, {
    key: 'changed',
    title: '달라진 점은?',
    options: [
      { id: 'size', label: '밝은 부분의 크기', text: '밝은 부분의 크기가 달라졌어요.', ok: gap > 5, hint: '이 두 날은 밝은 부분의 크기가 거의 같아요. 날짜가 더 떨어진 두 장을 골라도 돼요.' },
      { id: 'side', label: '밝은 쪽', text: '밝은 쪽이 반대가 됐어요.', ok: flipped, hint: '두 그림에서 오른쪽과 왼쪽 중 어디가 밝은지 다시 봐요.' },
      { id: 'moon', label: '달의 크기', text: '달 자체의 크기가 달라졌어요.', ok: false, hint: '달의 크기는 그대로예요. 밝게 보이는 부분이 달라졌는지 봐요.' },
    ],
  }];
}

// 2026-12-11: 「비슷해요」 여유 15 → 10, 「더 커요/작아요」는 6 넘게 차이 날 때. 두 크기 문장이 함께 맞는 구간을 좁혀 아무거나 골라 넘어가지 않게.
export function phaseChoices(day, original) {
  const actual = phase(day), diff = actual.amount - (original?.amount ?? 0);
  const inTurn = options => day === 14 ? options.reverse() : options; // 14일째는 거의 보름이라 늘 「더 커요」가 맞는다. 첫 자리에 두지 않는다
  return [{
    key: 'size',
    title: '관측 자료의 밝은 부분은 내 예상보다?',
    options: inTurn([
      { id: 'bigger', label: '더 커요', text: '밝은 부분이 내 예상보다 컸어요.', ok: diff > 6, hint: '두 그림을 다시 봐요. 관측 자료의 밝은 부분이 정말 더 클까요?' },
      { id: 'similar', label: '비슷해요', text: '밝은 부분의 크기가 예상과 비슷했어요.', ok: Math.abs(diff) <= 10, hint: '두 그림의 밝은 부분 넓이를 다시 비교해 봐요.' },
      { id: 'smaller', label: '더 작아요', text: '밝은 부분이 내 예상보다 작았어요.', ok: diff < -6, hint: '두 그림을 다시 봐요. 관측 자료의 밝은 부분이 정말 더 작을까요?' },
    ]),
  }, {
    key: 'side',
    title: '밝은 쪽 방향은 내 예상과?',
    options: [
      { id: 'same-side', label: '같아요', text: '밝은 쪽 방향이 예상과 같았어요.', ok: original?.side === actual.side, hint: '관측 자료에서 오른쪽과 왼쪽 중 어디가 밝은지 다시 봐요.' },
      { id: 'other-side', label: '반대예요', text: '밝은 쪽 방향이 예상과 반대였어요.', ok: original?.side !== actual.side, hint: '관측 자료에서 오른쪽과 왼쪽 중 어디가 밝은지 다시 봐요.' },
    ],
  }].slice(0, sideVisible(actual) ? 2 : 1);
}

export function patternChoices(region, lines = []) {
  const stars = patternRegions[region].stars;
  const reference = new Set(referenceLines.filter(line => line.every(id => stars.includes(id))).map(lineKey));
  const mine = [...new Set(lines.map(lineKey))], same = mine.filter(key => reference.has(key)).length;
  return [{
    key: 'match',
    title: '내 선과 기준선은?',
    options: [
      { id: 'all', label: '모두 같아요', text: '내 선이 기준선과 모두 같았어요.', ok: mine.length > 0 && same === mine.length, hint: '노란 점선과 내 선을 하나씩 겹쳐 봐요.' },
      { id: 'some', label: '일부만 같아요', text: '일부 선은 같고 일부는 달랐어요.', ok: same > 0 && same < mine.length, hint: '노란 점선과 내 선을 하나씩 겹쳐 봐요.' },
      { id: 'none', label: '모두 달라요', text: '내 선은 기준선과 모두 달랐어요.', ok: mine.length > 0 && same === 0, hint: '노란 점선과 내 선을 하나씩 겹쳐 봐요.' },
    ],
  }, {
    key: 'idea',
    title: '선을 다르게 이으면?',
    options: [
      { id: 'move', label: '별이 옮겨져요', text: '선을 다르게 이으면 별의 위치도 바뀌어요.', ok: false, hint: '선을 지워도 별은 같은 자리에 있었어요. 다시 생각해 봐요.' },
      { id: 'stay', label: '별은 그대로예요', text: '선이 달라도 별의 위치는 그대로예요.', ok: true },
    ],
  }];
}

// picks: { [groupKey]: optionId }. Returns the sentence once every group has a correct pick.
export function composeReflection(groups, picks = {}) {
  const chosen = groups.map(group => group.options.find(option => option.id === picks[group.key]));
  if (chosen.some(option => !option?.ok)) return '';
  return chosen.map(option => option.text).join(' ');
}

// 지금 눌려 있는 보기: 막 누른 것이 있으면 그것, 없으면(새로 연 저장) 적어 둔 문장에 든 맞는 답.
const pressed = (group, picks, saved) => group.options.find(option => Object.keys(picks).length ? picks[group.key] === option.id : option.ok && saved.includes(option.text));
// 고른 곳이나 이은 선이 바뀐 뒤에도 맞는 답만 남긴다(12-26). 답이 달라진 물음은 비워서 다시 묻고, 틀렸던 보기는 그림이 바뀌어 저절로 초록색으로 켜지지 않게 지운다.
export const keepRight = (before, after, picks = {}, saved = '') => Object.fromEntries(before.flatMap((group, index) => {
  const option = pressed(group, picks, saved);
  return option?.ok && after[index].options.find(item => item.id === option.id).ok ? [[group.key, option.id]] : [];
}));
// 적어 둔 문장에 지금 그림과 어긋나는 답이 들어 있는지. 손으로 적던 옛 문장은 판정하지 않는다.
export const offPicture = (groups, saved) => groups.some(group => group.options.some(option => !option.ok && saved.includes(option.text)));

export function choiceFeedback(groups, picks = {}) {
  for (const group of groups) {
    const option = group.options.find(item => item.id === picks[group.key]);
    if (option && !option.ok) return { tone: 'hint', text: option.hint };
  }
  if (groups.every(group => group.options.find(item => item.id === picks[group.key])?.ok)) return { tone: 'success', text: '자료와 맞는 관찰이에요! 기록에 담았어요.' };
  return { tone: 'hint', text: groups.length > 1 ? '두 줄에서 하나씩 골라요.' : '알맞은 문장을 골라요.' };
}

export function choiceMarkup(groups, picks = {}, saved = '', { compact = false } = {}) {
  const incorrect = groups.some(group => group.options.some(option => option.id === picks[group.key] && !option.ok));
  const message = incorrect ? choiceFeedback(groups, picks).text : '';
  return `<div class="reflection-choices${compact ? ' compact-choices' : ''}" role="group" aria-label="관찰 문장 고르기">${groups.map(group => `<fieldset class="choice-row"${group.quiet ? ` aria-label="${group.title}"` : ''}>${group.quiet ? '' : `<legend>${group.title}</legend>`}${group.options.map(option => {
    const picked = option === pressed(group, picks, saved);
    return `<button type="button" class="btn sentence-chip ${picked ? option.ok ? 'is-right' : 'is-wrong' : ''}" data-learning="pick-${group.key}-${option.id}" aria-pressed="${picked}">${option.label || option.text}</button>`;
  }).join('')}</fieldset>`).join('')}<p id="reflection-feedback" class="inline-feedback" role="status" data-tone="hint" ${message?'':'hidden'}>${message}</p></div>`;
}
