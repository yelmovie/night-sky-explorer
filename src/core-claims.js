import { chapters, planets } from './data.js';
import { moonSVG, dayMoon, starChart, icon } from './drawing.js';
import { button, planetImage, celestialImage } from './ui.js';

// 최종 미션(12-25): 고장 난 코어가 하는 틀린 말 세 개를 내 관측 기록으로 바로잡는다.
// record = 그 말이 틀렸다는 걸 보여 주는 기록 번호. 바로잡은 기록은 예전처럼 core.connections에 이어져 저장된다.
export const coreClaims = [
  { record: 2, wrong: '달은 날마다 똑같은 모양이야.', right: '달은 날마다 모양이 조금씩 달라요.', look: '날짜가 다른 달을 견준 기록을 찾아봐요.' },
  { record: 3, wrong: '행성은 모두 똑같이 생겼어.', right: '행성은 저마다 겉모습이 달라요.', look: '행성을 여럿 견준 기록을 찾아봐요.' },
  { record: 4, wrong: '별은 스스로 빛나지 않아.', right: '별은 스스로 빛을 내요.', look: '빛을 가려 본 기록을 찾아봐요.' },
];
export const currentClaim = core => coreClaims.find(claim => core.connections[claim.record] !== claim.record);
const shows = [null, '달 표면을 크게 본', '여러 날의 달을 본', '행성들의 겉모습을 본', '별과 행성을 나눈', '별이 놓인 자리를 그린'];
// 정답은 말하지 않는다: 먼저 빛나는 그 기록을 펴 보게 하고(12-26), 펴 본 뒤 처음엔 고른 기록으로 알 수 없는 까닭, 다음엔 무엇을 견줄지.
export const claimHint = (claim, record, misses, look) => `${shows[record]} 기록이에요. ${look ? '빛나는 기록을 눌러 크게 봐요.' : misses > 1 ? claim.look : '이 말이 틀렸는지는 알 수 없어요.'}`;

const shot = (art, text) => `<span class="proof-shot">${art}<small>${text}</small></span>`;
// 4장 가림판 실험 장면: 해 → 가림판 → 알아본 천체.
const trial = body => `<span class="proof-trial">${celestialImage('sun')}<img src="/assets/generated/light-shield.webp" alt="" draggable="false">${body}</span>`;
const list = value => Array.isArray(value) ? value : [];
// 기록 카드의 그림: 그림마다 내가 본 값을 붙인다. 옛 기록(v1)과 기록이 없는 교사 시연도 그려진다.
export function evidenceCard(n, data) {
  if (n === 1) {
    const photos = [...list(data?.photos), data?.photo].filter(Boolean);
    return (photos.length ? photos : [{ zoom: 1 }, { zoom: 2 }]).slice(0, 2).map(photo => shot(`<span class="proof-moon">${moonSVG(100, 'right', '', `style="transform:scale(${photo.zoom * .65})"`)}</span>`, `${photo.zoom}배`)).join('');
  }
  if (n === 2) {
    const days = [...list(data?.captures)].sort((a, b) => a - b);
    return (days.length >= 3 ? [days[0], days[Math.floor(days.length / 2)], days.at(-1)] : [3, 10, 21]).map(day => shot(dayMoon(day), `${day}일째`)).join('');
  }
  if (n === 3) {
    const looks = ['earth', 'mars', 'jupiter', 'saturn'], mine = looks.filter(id => data?.records?.[id]);
    return (mine.length > 1 ? mine : looks).map(id => shot(planetImage(id), planets.find(planet => planet.id === id).name)).join('');
  }
  if (n === 4) return shot(trial(celestialImage('star', '', 'is-star')), '그대로') + shot(trial(planetImage('venus', '', 'is-shaded')), '어두워짐');
  const drawn = [['cassiopeia', list(data?.cases?.cassiopeia?.lines || data?.lines)], ['dipper', list(data?.cases?.dipper?.lines)]].filter(([, lines]) => lines.length);
  return drawn.length ? drawn.map(([region, lines]) => shot(starChart({ lines, region, interactive: false, starScale: 2.6 }), `선 ${lines.length}개`)).join('') : shot(starChart({ reference: true, region: 'cassiopeia', interactive: false, starScale: 2.6 }), '별자리');
}
// turn = { missed: 이번 말에서 아니었던 기록, look: 크게 펴 봐야 다시 고를 수 있는 기록, solved: 방금 바로잡은 기록 }. 화면에만 있고 저장하지 않는다.
export function claimMarkup(claim, core, evidence, turn) {
  const solved = turn.solved === claim.record, picture = n => evidenceCard(n, evidence[n]?.data);
  const last = coreClaims.every(item => core.connections[item.record] === item.record);
  const cards = [3, 1, 5, 2, 4].map(n => {
    const used = core.connections[n] === n, look = turn.look === n;
    return button(`<span class="proof-shots">${picture(n)}</span><b>${chapters[n - 1].record}</b>${used ? `<i class="proof-used">${icon('check', 18)}</i>` : look ? '<i class="proof-look">크게 보기</i>' : ''}`, 'proof-' + n, `proof-card ${used ? 'is-used' : look ? 'is-look' : ''}`, look ? 'aria-describedby="claim-status"' : used || turn.look ? 'aria-disabled="true"' : '');
  }).join('');
  return `<section class="core-claim ${solved ? 'is-fixed' : ''}" aria-label="코어 화면">
    <div class="claim-screen"><img src="/assets/generated/core-screen-${solved ? 'fixed' : 'error'}.webp" alt="" width="1200" height="642" draggable="false">
      <div class="claim-glass">${solved ? `<s>${claim.wrong}</s>${icon('arrow', 28)}<figure class="claim-proof"><span class="proof-shots">${picture(claim.record)}</span><figcaption>${claim.right}</figcaption></figure>` : `<p>${claim.wrong}</p>`}</div>
    </div>
    <div class="claim-line"><p id="claim-status" role="status">${solved ? '내 기록으로 바로잡았어요.' : turn.missed.length ? claimHint(claim, turn.missed.at(-1), turn.missed.length, turn.look) : '이 말이 틀렸다는 걸 보여 줄 기록을 골라요.'}</p>${solved ? button(`${last ? '바늘 맞추러 가기' : '다음 말 보기'} ${icon('arrow')}`, 'claim-next', 'primary') : ''}</div>
    <div class="proof-cards" role="group" aria-label="내 관측 기록" ${solved ? 'inert' : ''}>${cards}</div>
  </section>`;
}
