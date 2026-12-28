import { lunarPhaseSVG, observedMoonSVG } from './drawing.js';
import { conceptArt } from './concept-assets.js';

const times = ['저녁', '한밤중', '새벽'];
const directions = ['동쪽', '남쪽', '서쪽'];
const phases = [
  { name: '상현달', light: 50, side: 'right', x: 100, y: 33,
    note: '달은 햇빛을 받는 반쪽에서 빛을 반사해요. 지금은 오른쪽 반이 밝게 보여요.' },
  { name: '보름달', light: 100, side: 'right', x: 22, y: 62,
    note: '보름달은 보통 지구 그림자를 비껴가요. 달이 지구 그림자에 들어가면 월식이에요.' },
  { name: '하현달', light: 50, side: 'left', x: 100, y: 179,
    note: '달이 지구를 돌면 밝게 보이는 부분이 달라져요. 어두운 쪽은 달의 밤이에요.' },
];

function nightSky(step) {
  const where = directions[step];
  return `<div class="moon-lab-night" data-time="${step}" role="img" aria-label="한반도에서 남쪽을 바라본 하늘 예시. ${times[step]}에는 보름달이 ${where}에 보여요.">
    <b>한반도에서 남쪽을 바라본 하늘</b>
    <div class="moon-lab-sky" aria-hidden="true">
      <svg class="moon-lab-track" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M16 63 Q50 -11 84 63" stroke="#ffe098" stroke-dasharray="4 6" stroke-linecap="round" stroke-width="2" vector-effect="non-scaling-stroke" fill="none"/>
        <path fill="#25365d" d="M0 87L6 75 12 85 20 88 25 81 31 83 41 72 43 73 52 90 58 82 61 80 67 70 71 77 74 79 80 92 86 86 90 87 97 76 100 82V100H0Z"/>
        <path fill="#101d39" d="M0 93L3 91 9 86 17 94 22 92 26 87 31 89 35 93 46 85 50 90 56 92 61 96 69 87 75 93 78 89 84 93 93 86 100 90V100H0Z"/>
      </svg>
      <div class="moon-lab-full" style="left:${16 + step * 34}%;top:${step === 1 ? 26 : 63}%">${observedMoonSVG(15)}</div>
    </div>
    <div class="moon-lab-directions">${directions.map(place => `<span class="${where === place ? 'moon-lab-here' : ''}">${place}</span>`).join('')}</div>
  </div>`;
}

function sunlight(step) {
  const { name, light, side, x, y } = phases[step];
  // 위에서 보는 위치 모형. 궤도의 기울기는 크게 나타내어 보름달이 지구 그림자를 비껴가는 것을 보여 준다.
  const rays = phases.map(({ y: row }) => {
    const end = row === y ? x + 26 : 150;
    return `<path d="M215 ${row} H${end} m8 -6 l-8 6 8 6" opacity="${row === y ? 1 : .48}"/>`;
  }).join('');
  const angle = Math.atan2(106 - y, 100 - x) * 180 / Math.PI;
  const end = Math.hypot(100 - x, 106 - y) - 26;
  return `<div class="moon-lab-space">
    <b>우주에서 본 모형</b><b>지구에서 본 달</b>
    <svg class="moon-lab-orbit" viewBox="0 0 284 212" role="img" aria-label="달이 지구 둘레를 돌아요. 오른쪽에서 햇빛이 와서 달의 오른쪽 반을 비춰요. 달에서 반사된 빛이 지구에 닿아요.">
      <ellipse cx="100" cy="106" rx="78" ry="73" transform="matrix(1 .5641 0 1 0 -56.41)" fill="none" stroke="#9db2cf" stroke-width="2.2" stroke-dasharray="4 6"/>
      <path d="M49 18l-10 8 10 4" stroke="#c6d6ec" stroke-width="3" fill="none" stroke-linejoin="round"/>
      <image href="${conceptArt.sun.src}" x="204" y="68" width="78" height="78"/>
      <text x="241" y="60" text-anchor="middle" font-size="23" font-weight="700" fill="#ffe098">햇빛</text>
      <g stroke="#ffe098" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">${rays}</g>
      <circle cx="100" cy="106" r="22" fill="#386da4"/>
      <image href="/assets/generated/earth.webp" x="76" y="82" width="48" height="48"/>
      <path d="M100 84a22 22 0 0 0 0 44Z" fill="#0b1d39" opacity=".55"/>
      <g transform="translate(${x} ${y})">
        <circle r="17" fill="#37465f" stroke="#eedbb6" stroke-width="1.5"/>
        <path d="M0 -17a17 17 0 0 1 0 34Z" fill="#fff2ce"/>
        <path d="M19 0 H${end} m-8 -5 l8 5 -8 5" transform="rotate(${angle})" fill="none" stroke="#93f3de" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/>
      </g>
    </svg>
    <div class="moon-lab-seen" role="img" aria-label="${name}. ${['오른쪽 반이 밝아요.', '둥글게 보여요.', '왼쪽 반이 밝아요.'][step]}">
      <div aria-hidden="true">${lunarPhaseSVG(light, side)}</div>
    </div>
  </div>`;
}

export function moonLab(mode, step = 0) {
  const light = mode === 'light';
  const labels = light ? phases.map(phase => phase.name) : times;
  const note = light ? phases[step].note : `${times[step]}에는 보름달이 ${directions[step]}에 보여요. 하룻밤 동안 위치가 달라져도 모양은 거의 같아요.`;
  return `<section class="moon-lab" aria-label="${light ? '햇빛과 달의 위치' : '보름달의 하룻밤'}">
    ${light ? sunlight(step) : nightSky(step)}
    <p class="moon-lab-note" role="status">${note}</p>
    <div class="moon-lab-steps" role="group" aria-label="${light ? '달의 위치 고르기' : '관찰 시각 고르기'}">
      ${labels.map((label, index) => `<button type="button" data-learning="lab-step-${index}" aria-pressed="${index === step}">${label}</button>`).join('')}
    </div>
  </section>`;
}
