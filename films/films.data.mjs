// 편별 데이터와 그림. 글은 앱 자막(src/concepts.js)과 같은 내용, 그림은 게임 에셋과 앱의 과학 함수에서 온다.
// 달 위상: src/drawing.js phase()/moonSVG() (북반구, 차오를 때 오른쪽이 밝음)
// 별 위치: src/drawing.js projectedStars (HYG v4.1 좌표). 게임 지도와 같은 방향 그대로(돌리지 않음).
import { CUES, DURATION, labels, esc } from './kit/kit.mjs';
import { moonSVG, phase, projectedStars } from '../src/drawing.js';
import { referenceLines, planets } from '../src/data.js';

const [, B, C, D] = CUES;
const fadeOut = (sel, t) => `tl.to(${JSON.stringify(sel)},{opacity:0,y:-28,duration:.3,ease:'power3.in'},${t});`;
const moonArt = (day, size, id) => { const p = phase(day); return moonSVG(p.amount, p.side, '', `id="${id}" width="${size}" height="${size}"`, { moonHref: 'assets/img/moon.webp' }); };
// 3편 궤도판·결론 미니 궤도의 행성 첫 자리(도, 0 = 오른쪽). 이름표끼리 겹치지 않게 고른 값.
const ORBIT = [-30, 160, 60, 235, 15, 165, -70, 200];
// 5b에서 아이가 그은 것과 같은 '내 선' 예시(기준선과 일부만 같다).
const MINE = [['Caph', 'Cih'], ['Schedar', 'Ruchbah'], ['Cih', 'Segin']];
const planetImg = (id, size, x, y, extra = '') => `<img id="${extra || 'p-' + id}" src="assets/img/${id}.webp" alt="" style="position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px">`;

export const films = [
  {
    id: 1, title: '같은 달, 더 자세히 보기', place: '달 관측대', cast: 'rabbit', askPose: 'scope',
    question: '배율을 높이면 달이 더 커질까?',
    captions: ['배율을 높이면 달이 더 커지는 걸까요?', '같은 달을 1배와 2배로 찍어 비교해요.', '어두운 곳, 밝은 곳, 둥근 구덩이가 자세히 보여요.', '달이 커진 것이 아니라, 원래 있던 무늬가 자세히 보이는 거예요.'],
    steps: ['질문', '배율 비교', '표면의 특징', '같은 달'],
    terms: ['배율', '어두운 곳', '밝은 곳', '구덩이', '무늬', '달'],
    answer: '달은 그대로, <b>무늬</b>가 또렷해져요',
    // 결론: 1a에서 찍은 두 사진을 나란히 놓고, 같은 구덩이에 같은 고리를 친다(달은 그대로, 무늬가 또렷).
    answerArt: (() => {
      const card = (id, left, moon, ml, mt, cap) => `<div id="${id}" class="photo" style="left:${left}px;top:350px;width:340px"><div class="shot" style="height:260px"><img src="assets/img/moon.webp" alt="" style="position:absolute;left:${ml}px;top:${mt}px;width:${moon}px;height:${moon}px"></div><div class="cap">${cap}</div></div>`;
      // 구덩이 자리(.33,.40) = 2장면 이름표와 같은 곳. 카드 안쪽 원점 = left+19, top 369.
      const c1 = [219 + 86 + .33 * 130, 369 + 65 + .40 * 130], c2 = [619 + 21 + .33 * 260, 369 + .40 * 260];
      return `${card('a-p1', 200, 130, 86, 65, '1× 사진')}${card('a-p2', 600, 260, 21, 0, '2× 사진')}
<svg class="leader" viewBox="0 0 1920 1080"><circle id="a-r1" cx="${c1[0]}" cy="${c1[1]}" r="17" fill="none" stroke="#f2c66a" stroke-width="6"/><circle id="a-r2" cx="${c2[0]}" cy="${c2[1]}" r="34" fill="none" stroke="#f2c66a" stroke-width="7"/><path id="a-link" d="M${c1[0] + 20} ${c1[1]} L${c2[0] - 37} ${c2[1]}" stroke="#d3922a" stroke-width="6" stroke-dasharray="12 10" stroke-linecap="round" fill="none"/></svg>
<div id="a-same" class="tag small gold" style="left:570px;top:742px">같은 구덩이</div>`;
    })(),
    answerTweens: [`tl.fromTo('#a-p1',{opacity:0,y:40},{opacity:1,y:0,duration:.4,ease:'expo.out'},@+.75);`, `tl.fromTo('#a-p2',{opacity:0,y:40},{opacity:1,y:0,duration:.4,ease:'expo.out'},@+.95);`,
      `tl.fromTo(['#a-r1','#a-r2'],{opacity:0,scale:.3,transformOrigin:'50% 50%'},{opacity:1,scale:1,duration:.3,ease:'back.out(2)'},@+1.5);`,
      `tl.fromTo('#a-link',{opacity:0},{opacity:1,duration:.3},@+1.8);tl.fromTo('#a-same',{opacity:0,xPercent:-50},{opacity:1,xPercent:-50,duration:.3},@+1.95);`],
    reaction: '무늬가 보여!',
    scenes(film) {
      // 2. 관측 재현: 같은 망원경 창에서 1배 → 2배, 사진 두 장.
      film.clip('replay', B, C - B, `<div id="r-win" class="window" style="left:150px;top:190px;width:1000px;height:760px">
  <div style="position:absolute;left:200px;top:80px;width:600px;height:600px;border-radius:50%;overflow:hidden;background:#0b1630;border:12px solid #d3922a">
    <img id="r-moon" src="assets/img/moon.webp" alt="" style="position:absolute;left:30px;top:30px;width:540px;height:540px">
    <div style="position:absolute;left:285px;top:250px;width:6px;height:76px;background:#9fc3d6;opacity:.6"></div><div style="position:absolute;left:250px;top:285px;width:76px;height:6px;background:#9fc3d6;opacity:.6"></div>
  </div>
  <div id="r-x1" class="tag gold" style="left:40px;top:36px">배율 1×</div>
  <div id="r-x2" class="tag gold" style="left:40px;top:36px">배율 2×</div>
</div>
<div id="r-p1" class="photo" style="left:1250px;top:190px;width:500px"><div class="shot" style="height:250px"><img src="assets/img/moon.webp" alt="" style="position:absolute;left:180px;top:55px;width:140px;height:140px"></div><div class="cap">1× 사진</div></div>
<div id="r-p2" class="photo" style="left:1250px;top:580px;width:500px"><div class="shot" style="height:250px"><img src="assets/img/moon.webp" alt="" style="position:absolute;left:110px;top:-15px;width:280px;height:280px"></div><div class="cap">2× 사진</div></div>`);
      film.tl(`tl.fromTo('#r-win',{opacity:0,y:60},{opacity:1,y:0,duration:.5,ease:'expo.out'},${B + .15});`,
        `tl.fromTo('#r-moon',{scale:.5},{scale:.5,duration:.01},${B + .1});`,
        `tl.fromTo('#r-x1',{opacity:0},{opacity:1,duration:.2},${B + .45});`,
        `tl.fromTo('#r-x2',{opacity:0},{opacity:0,duration:.01},${B});`,
        `tl.fromTo('#r-p1',{opacity:0,y:-70,rotation:-4},{opacity:1,y:0,rotation:-2,duration:.45,ease:'back.out(1.5)'},${B + 1.0});`,
        `tl.to('#r-moon',{scale:1.18,duration:1.0,ease:'power2.inOut'},${B + 1.65});`,
        `tl.to('#r-x1',{opacity:0,duration:.15},${B + 2.5});tl.to('#r-x2',{opacity:1,duration:.2},${B + 2.55});`,
        `tl.fromTo('#r-p2',{opacity:0,y:-70,rotation:4},{opacity:1,y:0,rotation:2,duration:.45,ease:'back.out(1.5)'},${B + 3.0});`,
        fadeOut(['#r-win', '#r-p1', '#r-p2'], C - .42));
      film.sound('capture', B + 1.0); film.sound('capture', B + 3.0, .65);
      // 3. 확대 + 이름표: 같은 달 그림 위 실제 무늬 자리.
      const L = 580, T = 190, S = 760, at = (px, py) => [L + px * S, T + py * S];
      const [mx, my] = at(.60, .32), [cx, cy] = at(.33, .40), [hx, hy] = at(.50, .80);
      film.clip('zoom', C, D - C, `<img id="z-moon" src="assets/img/moon.webp" alt="" style="position:absolute;left:${L}px;top:${T}px;width:${S}px;height:${S}px">
${labels(film, [{ x: mx, y: my, tx: 1600, ty: 380, text: '어두운 곳' }, { x: cx, y: cy, tx: 330, ty: 500, text: '둥근 구덩이' }, { x: hx, y: hy, tx: 1580, ty: 860, text: '밝은 곳', cls: 'gold' }], 'z', C + .9, .8)}`);
      film.tl(`tl.fromTo('#z-moon',{scale:.62,opacity:0},{scale:1,opacity:1,duration:.6,ease:'expo.out'},${C + .05});`,
        fadeOut(['#z-moon', '#z0', '#z1', '#z2', '#zoom .leader'], D - .4));
    },
  },
  {
    id: 2, title: '여러 날의 달을 이어 보면', place: '시간 기록소', cast: 'rabbit', askPose: 'think',
    question: '달 모양은 날마다 어떻게 바뀔까?',
    captions: ['여러 날 관찰한 달은 어떻게 달라질까요?', '처음에는 오른쪽이 밝고, 밝은 부분이 점점 커져요.', '보름달 뒤에는 왼쪽이 밝고, 밝은 부분이 작아져요.', '달 모양은 약 30일마다 같은 순서로 바뀌어서 다음 모습을 예상할 수 있어요.'],
    steps: ['질문', '차오르는 달', '줄어드는 달', '되풀이'],
    terms: ['오른쪽', '왼쪽', '밝은 부분', '보름달', '30일', '예상'],
    answer: '약 <b>30일</b>마다 되풀이돼요',
    // 결론: 다섯 달이 고리로 이어져 처음으로 돌아온다(되풀이 → 다음 모습 예상).
    answerArt: (() => {
      const cx = 520, cy = 575, R = 170, days = [3, 7, 15, 22, 27];
      const at = (deg, r = R) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
      const chev = k => { const f = (-54 + 72 * k) * Math.PI / 180, [px, py] = at(-54 + 72 * k), d = [-Math.sin(f), Math.cos(f)], n = [Math.cos(f), Math.sin(f)];
        return `M${(px - 16 * d[0] + 13 * n[0]).toFixed(1)} ${(py - 16 * d[1] + 13 * n[1]).toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)} L${(px - 16 * d[0] - 13 * n[0]).toFixed(1)} ${(py - 16 * d[1] - 13 * n[1]).toFixed(1)}`; };
      return `<svg class="leader" viewBox="0 0 1920 1080"><circle id="c-ring" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#d3922a" stroke-width="7" stroke-dasharray="16 14"/>
<path id="c-arrows" d="${days.map((_, k) => chev(k)).join(' ')}" stroke="#d3922a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
${days.map((d, k) => { const [x, y] = at(-90 + 72 * k); return `<div id="c-m${k}" style="position:absolute;left:${(x - 60).toFixed(1)}px;top:${(y - 60).toFixed(1)}px;width:120px;height:120px">${moonArt(d, 120, 'c-svg' + k)}</div>`; }).join('\n')}`;
    })(),
    answerTweens: [`tl.fromTo('#c-ring',{opacity:0},{opacity:1,duration:.3},@+.6);tl.fromTo('#c-ring',{strokeDashoffset:0},{strokeDashoffset:-180,duration:3.2,ease:'none'},@+.6);`,
      ...[0, 1, 2, 3, 4].map(k => `tl.fromTo('#c-m${k}',{opacity:0,scale:.5},{opacity:1,scale:1,duration:.3,ease:'back.out(1.7)'},@+${(.7 + k * .14).toFixed(2)});`),
      `tl.fromTo('#c-arrows',{opacity:0},{opacity:1,duration:.3},@+1.5);`],
    reaction: '다음 모양도 알겠어!',
    scenes(film) {
      const days = [3, 7, 15, 22, 27];
      const left = 120, top = 190, gap = 336, x0 = 168;
      // 한 기록판이 2·3장면 내내 그대로 있고, 달만 날짜 순서로 놓인다.
      film.clip('strip', B, D - B, `<div id="s-win" class="window" style="left:${left}px;top:${top}px;width:1680px;height:600px">
${days.map((d, i) => `<div id="s-q${i}" style="position:absolute;left:${x0 + gap * i - 112}px;top:63px;width:224px;height:224px;border:5px dashed #7d93b8;border-radius:50%;color:#9fb3d1;font-size:110px;line-height:214px;text-align:center">?</div>
<div id="s-m${i}" style="position:absolute;left:${x0 + gap * i - 115}px;top:60px;width:230px;height:230px">${moonArt(d, 230, 's-svg' + i)}</div>
<div id="s-d${i}" class="tag small" style="left:${x0 + gap * i}px;top:320px;transform:translateX(-50%)">${d}일째</div>`).join('\n')}
<svg class="leader" style="width:1680px;height:600px" viewBox="0 0 1680 600"><path id="s-grow" d="M90 430 H 920" stroke="#d3922a" stroke-width="10" stroke-linecap="round" fill="none"/><path id="s-shrink" d="M920 430 H 1600" stroke="#7fc7bf" stroke-width="10" stroke-linecap="round" fill="none"/></svg>
<div id="s-grow-tag" class="tag gold" style="left:505px;top:470px">커져요</div>
<div id="s-shrink-tag" class="tag teal" style="left:1260px;top:470px">작아져요</div>
</div>`);
      film.tl(`tl.fromTo('#s-win',{opacity:0,y:60},{opacity:1,y:0,duration:.5,ease:'expo.out'},${B + .15});`,
        ...days.map((_, i) => { const t = i < 3 ? B + .7 + i * .7 : C + .2 + (i - 3) * .7; return `tl.fromTo('#s-m${i}',{opacity:0,scale:.6},{opacity:1,scale:1,duration:.4,ease:'back.out(1.6)'},${t});tl.to('#s-q${i}',{opacity:0,duration:.2},${t});`; }),
        `tl.fromTo('#s-grow',{opacity:0},{opacity:1,duration:.01},${B + 2.85});tl.fromTo('#s-grow',{attr:{d:'M90 430 H 92'}},{attr:{d:'M90 430 H 920'},duration:.6,ease:'power2.out'},${B + 2.85});`,
        `tl.fromTo('#s-grow-tag',{opacity:0,y:20,xPercent:-50},{opacity:1,y:0,xPercent:-50,duration:.35,ease:'expo.out'},${B + 3.1});`,
        `tl.fromTo('#s-shrink',{opacity:0},{opacity:1,duration:.01},${C + 1.6});tl.fromTo('#s-shrink',{attr:{d:'M920 430 H 922'}},{attr:{d:'M920 430 H 1600'},duration:.5,ease:'power2.out'},${C + 1.6});`,
        `tl.fromTo('#s-shrink-tag',{opacity:0,y:20,xPercent:-50},{opacity:1,y:0,xPercent:-50,duration:.35,ease:'expo.out'},${C + 1.8});`,
        fadeOut(['#s-win'], D - .42));
      film.sound('place', B + .7); film.sound('place', B + 1.4, .6); film.sound('place', B + 2.1, .7); film.sound('discover', B + 3.1, .7);
      film.sound('place', C + .2, .7); film.sound('place', C + .9, .6); film.sound('discover', C + 1.8, .7);
    },
  },
  {
    id: 3, title: '태양과 여덟 행성', place: '행성 연구실', cast: 'fox', askPose: 'think',
    question: '태양 둘레에는 무엇이 있을까?',
    // 활동 순서와 같게: 3a 행성 자료 살펴보기(특징) → 3b 궤도판에 가까운 순서대로 놓기.
    captions: ['태양 둘레에는 어떤 천체들이 있을까요?', '표면, 줄무늬, 고리처럼 행성마다 특징이 달라요.', '태양에서 가까운 순서로 여덟 행성이 있어요. 지구도 행성이에요.', '태양과 그 둘레를 도는 행성 등을 태양계라고 해요. 크기와 거리는 모형이에요.'],
    steps: ['질문', '행성의 특징', '가까운 순서', '태양계'],
    terms: ['태양', '행성', '태양계', '줄무늬', '고리', '모형'],
    answer: '태양과 행성 등 = <b>태양계</b>',
    // 결론: 3b 궤도판을 작게 줄여 여덟 행성이 태양 둘레를 돈다(안쪽이 더 빨리). 이름표는 움직이지 않게 넣지 않는다.
    answerArt: (() => {
      const cx = 560, cy = 565, mini = [18, 22, 24, 20, 44, 58, 30, 29];
      return `<svg class="leader" viewBox="0 0 1920 1080"><g fill="none" stroke="#d3922a" stroke-width="3" opacity=".55">${ORBIT.map((_, i) => `<ellipse cx="${cx}" cy="${cy}" rx="${80 + i * 30}" ry="${((80 + i * 30) * .36).toFixed(1)}"/>`).join('')}</g></svg>
<div id="m-sys"><img src="assets/img/sun.webp" alt="" style="position:absolute;left:${cx - 30}px;top:${cy - 30}px;width:60px;height:60px">
${planets.map((p, i) => { const rx = 80 + i * 30, ry = rx * .36, t0 = ORBIT[i] * Math.PI / 180; return planetImg(p.id, mini[i], +(cx + rx * Math.cos(t0)).toFixed(1), +(cy + ry * Math.sin(t0)).toFixed(1), 'm-p' + i); }).join('\n')}</div>`;
    })(),
    answerTweens: [`tl.fromTo('#m-sys',{opacity:0},{opacity:1,duration:.35},@+.6);`,
      ...planets.map((_, i) => { // 타원 위 표본점으로 공전(각도가 줄어드는 쪽 = 북쪽에서 본 시계 반대 방향).
        const rx = 80 + i * 30, ry = rx * .36, t0 = ORBIT[i] * Math.PI / 180, w = 3.2 / Math.pow(i + 1, .9), n = 32, T = 3.2;
        const keys = Array.from({ length: n }, (_, k) => { const t = t0 - w * T * (k + 1) / n; return `{x:${(rx * (Math.cos(t) - Math.cos(t0))).toFixed(1)},y:${(ry * (Math.sin(t) - Math.sin(t0))).toFixed(1)},duration:${(T / n).toFixed(3)},ease:'none'}`; });
        return `tl.to('#m-p${i}',{keyframes:[${keys.join(',')}]},@+.7);`; })],
    reaction: '지구도 행성이야!',
    scenes(film) {
      // 2. 행성 자료(3a): 지구·목성·토성 카드에 3a와 같은 특징 이름표.
      const cards = [['earth', 420, 300], ['jupiter', 960, 320], ['saturn', 1500, 420]];
      film.clip('feature', B, C - B, `${cards.map(([id, x, size], i) => `<div id="f-c${i}">${planetImg(id, size, x, 430, 'f-img' + i)}<div class="tag" style="left:${x}px;top:160px;transform:translateX(-50%)">${planets.find(p => p.id === id).name}</div></div>`).join('\n')}
${labels(film, [{ x: 420, y: 470, tx: 420, ty: 720, text: '바다·육지·구름' }, { x: 990, y: 420, tx: 960, ty: 720, text: '줄무늬', cls: 'gold' }, { x: 1680, y: 445, tx: 1520, ty: 720, text: '고리', cls: 'teal' }], 'f', B + 1.0, .75)}`);
      film.tl(...cards.map((_, i) => `tl.fromTo('#f-c${i}',{opacity:0,scale:.7},{opacity:1,scale:1,duration:.45,ease:'back.out(1.4)'},${B + .15 + i * .15});`),
        fadeOut(['#f-c0', '#f-c1', '#f-c2', '#f0', '#f1', '#f2', '#feature .leader'], C - .42));
      film.sound('place', B + .15, .7);
      // 3. 궤도판(3b): 태양 가운데, 여덟 궤도에 가까운 순서대로 행성이 놓이고 궤도가 밝아진다. 이름표는 놓인 자리에 고정.
      const W0 = 840, H0 = 320, size = [50, 62, 64, 58, 110, 140, 78, 76];
      const spot = i => { const rx = 170 + i * 82, ry = rx * .36, t = ORBIT[i] * Math.PI / 180; return [+(W0 + rx * Math.cos(t)).toFixed(1), +(H0 + ry * Math.sin(t)).toFixed(1)]; };
      film.clip('orbit', C, D - C, `<div id="o-win" class="window" style="left:120px;top:150px;width:1680px;height:640px">
  <svg class="leader" style="width:1680px;height:640px" viewBox="0 0 1680 640"><g fill="none" stroke="#f2c66a" stroke-width="4">${planets.map((_, i) => `<ellipse id="o-orb${i}" cx="${W0}" cy="${H0}" rx="${170 + i * 82}" ry="${((170 + i * 82) * .36).toFixed(1)}" opacity=".22"/>`).join('')}</g>
    <circle id="o-ring" cx="${spot(2)[0]}" cy="${spot(2)[1]}" r="50" fill="none" stroke="#ffd35c" stroke-width="7"/></svg>
  <img src="assets/img/sun.webp" alt="" style="position:absolute;left:${W0 - 55}px;top:${H0 - 55}px;width:110px;height:110px">
  <div class="tag small gold" style="left:${W0}px;top:${H0 + 58}px;transform:translateX(-50%)">태양</div>
  ${planets.map((p, i) => { const [x, y] = spot(i); return `<div id="o-p${i}">${planetImg(p.id, size[i], x, y, 'o-img' + i)}<div class="tag small" style="left:${x}px;top:${y + size[i] / 2 + 4}px;transform:translateX(-50%)">${p.name}</div></div>`; }).join('\n  ')}
</div>`);
      film.tl(`tl.fromTo('#o-win',{opacity:0,y:60},{opacity:1,y:0,duration:.5,ease:'expo.out'},${C + .1});`,
        ...planets.map((_, i) => `tl.fromTo('#o-p${i}',{opacity:0,y:-26},{opacity:1,y:0,duration:.3,ease:'back.out(1.6)'},${(C + .5 + i * .24).toFixed(2)});tl.to('#o-orb${i}',{opacity:.85,duration:.25},${(C + .5 + i * .24).toFixed(2)});`),
        `tl.fromTo('#o-ring',{opacity:0,scale:.4,transformOrigin:'50% 50%'},{opacity:1,scale:1,duration:.35,ease:'back.out(2)'},${C + 2.6});`,
        fadeOut(['#o-win'], D - .42));
      film.sound('place', C + .5, .6); film.sound('place', C + 1.46, .55); film.sound('place', C + 2.18, .55); film.sound('discover', C + 2.6, .7);
    },
  },
  {
    id: 4, title: '빛은 어디에서 올까?', place: '빛의 실험실', cast: 'rabbit', askPose: 'think', poses: ['scope'],
    question: '밝게 보이면 모두 별일까?',
    css: '#l0-line,#l1-line,#l2-line{stroke:#f6f0dd}',
    // 4a와 같은 실험대: 태양 → 태양빛 → 고른 천체, 가림판으로 태양빛을 막고 루미가 망원경으로 본다.
    captions: ['밤하늘에서 밝게 보이면 모두 별일까요?', '태양빛을 가리면 행성은 어둡고, 별은 그대로 빛나요.', '태양 같은 별은 스스로 빛을 내고, 행성은 태양빛을 반사해요.', '밝기나 색이 아니라, 스스로 빛을 내는지로 구별해요.'],
    steps: ['질문', '빛 가리기', '별과 행성', '구분 기준'],
    terms: ['별', '스스로 빛', '행성', '반사', '빛'],
    answer: '<b>스스로 빛</b>을 내면 별이에요',
    // 결론: 4a 카드처럼 별(태양·별빛)과 행성을 두 줄로 나눠 놓는다.
    answerArt: (() => {
      const card = (id, x, y, img) => `<div style="position:absolute;left:${x - 55}px;top:${y - 55}px;width:110px;height:110px;border-radius:18px;background:#15254a;border:4px solid #1c2a4a;overflow:hidden">${planetImg(id, img, 51, 51, 'a-' + id + x)}</div>`;
      return `<div id="a-row0"><div class="tag gold" style="left:250px;top:470px;transform:translate(-50%,-50%)">별</div>
${card('sun', 390, 470, 84)}${card('star', 510, 470, 250)}${card('star', 630, 470, 210)}${card('star', 750, 470, 230)}</div>
<div id="a-row1"><div class="tag teal" style="left:250px;top:650px;transform:translate(-50%,-50%)">행성</div>
${card('venus', 390, 650, 78)}${card('mars', 510, 650, 70)}${card('jupiter', 630, 650, 88)}${card('saturn', 750, 650, 100)}</div>`;
    })(),
    answerTweens: [`tl.fromTo('#a-row0',{opacity:0,x:-40},{opacity:1,x:0,duration:.4,ease:'expo.out'},@+.75);`, `tl.fromTo('#a-row1',{opacity:0,x:-40},{opacity:1,x:0,duration:.4,ease:'expo.out'},@+1.0);`],
    reaction: '금성은 행성이구나!',
    scenes(film) {
      // 실험대 하나가 2·3장면 내내 그대로. 창 안 좌표(1680×620), 창 원점 = (126, 176).
      const O = [126, 176], abs = (x, y) => [O[0] + x, O[1] + y];
      film.clip('light', B, D - B, `<div id="l-win" class="window" style="left:120px;top:170px;width:1680px;height:620px">
  <img src="assets/img/sun.webp" alt="" style="position:absolute;left:60px;top:90px;width:280px;height:280px">
  <svg class="leader" style="width:1680px;height:620px" viewBox="0 0 1680 620">
    <path d="M375 230 H 680" stroke="#f2c66a" stroke-width="10" stroke-dasharray="26 18" stroke-linecap="round" fill="none"/>
    <path id="l-in-b" d="M745 230 H 1040 M1014 210 L1040 230 L1014 250" stroke="#f2c66a" stroke-width="10" stroke-dasharray="26 18" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path id="l-out" d="M1112 318 L 1028 372 M1056 372 L1028 372 L1040 346" stroke="#7fd0c4" stroke-width="9" stroke-dasharray="20 14" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </svg>
  <div class="tag small gold" style="left:515px;top:150px;transform:translateX(-50%)">태양빛</div>
  <div class="tag small gold" style="left:200px;top:390px;transform:translateX(-50%)">태양</div>
  <img src="assets/img/rabbit-scope.webp" alt="" style="position:absolute;left:800px;top:300px;height:280px">
  <div id="l-venus" style="position:absolute;left:1090px;top:110px;width:240px;height:240px">
    <img src="assets/img/venus.webp" alt="" style="position:absolute;inset:0;width:240px;height:240px">
    <div id="l-dark" style="position:absolute;inset:2px;border-radius:50%;background:#0b142c"></div>
    <div class="tag small" style="left:120px;top:254px;transform:translateX(-50%)">금성</div>
  </div>
  <div id="l-sirius" style="position:absolute;left:1090px;top:110px;width:240px;height:240px">
    <img id="l-star" src="assets/img/star.webp" alt="" style="position:absolute;left:-60px;top:-60px;width:360px;height:360px">
    <div id="l-sirius-tag" class="tag small" style="left:120px;top:254px;transform:translateX(-50%)">시리우스</div>
  </div>
  <div id="l-board" style="position:absolute;left:684px;top:105px;width:58px;height:250px;border-radius:10px;background:#16264a;border:6px solid #d3922a"></div>
  <div id="l-board-tag" class="tag small" style="left:713px;top:372px;transform:translateX(-50%)">가림판</div>
  <div id="l-dim" class="tag teal" style="left:1210px;top:22px;transform:translateX(-50%)">가리면 어두움</div>
  <div id="l-glow" class="tag gold" style="left:1210px;top:22px;transform:translateX(-50%)">가려도 빛남</div>
</div>
${labels(film, [{ x: abs(320, 330)[0], y: abs(320, 330)[1], tx: 520, ty: 700, text: '별', cls: 'gold' }, { x: abs(1300, 280)[0], y: abs(1300, 280)[1], tx: 1460, ty: 700, text: '행성', cls: 'teal' }, { x: abs(1550, 236)[0], y: abs(1550, 236)[1], tx: 1700, ty: 470, text: '별', cls: 'gold' }], 'l', C + 1.15, .55)}`);
      film.tl(`tl.fromTo('#l-win',{opacity:0,y:60},{opacity:1,y:0,duration:.5,ease:'expo.out'},${B + .15});`,
        `tl.set('#l-dark',{opacity:0},${B});tl.set(['#l-sirius','#l-dim','#l-glow'],{opacity:0},${B});tl.set('#l-board',{y:-420},${B});tl.set('#l-board-tag',{opacity:0},${B});`,
        // 금성: 가림판이 태양빛을 막으면 어두워진다.
        `tl.to('#l-board',{y:0,duration:.4,ease:'power3.out'},${B + .7});tl.to('#l-board-tag',{opacity:1,duration:.2},${B + 1.0});tl.to('#l-in-b',{opacity:0,duration:.15},${B + 1.0});`,
        `tl.to('#l-dark',{opacity:.82,duration:.4,ease:'power2.out'},${B + 1.05});tl.to('#l-out',{opacity:0,duration:.3},${B + 1.05});`,
        `tl.fromTo('#l-dim',{opacity:0,y:-14},{opacity:1,y:0,duration:.3,ease:'expo.out'},${B + 1.4});`,
        `tl.to('#l-venus',{y:240,opacity:0,duration:.35,ease:'power3.in'},${B + 2.3});tl.to('#l-dim',{opacity:0,duration:.2},${B + 2.3});`,
        // 시리우스: 가림판이 그대로인데도 빛난다.
        `tl.fromTo('#l-sirius',{opacity:0,y:-220},{opacity:1,y:0,duration:.4,ease:'back.out(1.4)'},${B + 2.7});tl.to('#l-out',{opacity:1,duration:.3},${B + 3.0});`,
        `tl.fromTo('#l-glow',{opacity:0,y:-14},{opacity:1,y:0,duration:.3,ease:'expo.out'},${B + 3.2});`,
        // 3장면: 가림판을 치우고, 시리우스는 위로 비켜 서고 금성이 다시 빛을 받는다.
        `tl.to('#l-board',{y:-420,duration:.4,ease:'power3.in'},${C + .15});tl.to(['#l-board-tag','#l-glow','#l-sirius-tag'],{opacity:0,duration:.2},${C + .15});tl.to('#l-in-b',{opacity:1,duration:.2},${C + .45});`,
        `tl.to('#l-star',{x:340,y:-30,scale:.55,duration:.5,ease:'power2.inOut'},${C + .4});`,
        `tl.set('#l-dark',{opacity:0},${C + .5});tl.to('#l-venus',{y:0,opacity:1,duration:.4,ease:'back.out(1.3)'},${C + .6});`,
        fadeOut(['#l-win', '#l0', '#l1', '#l2', '#light .leader'], D - .42));
      film.sound('capture', B + .7); film.sound('place', B + 2.7, .6); film.sound('place', C + .15, .6);
    },
  },
  {
    id: 5, title: '같은 별, 다양한 패턴', place: '북쪽 전망대', cast: 'fox', askPose: 'map',
    question: '북극성 주변 별은 어떻게 찾을까?',
    css: '#k0-line,#k1-line,#q0-line,#q1-line{stroke:#f6f0dd}',
    // 활동 순서와 같게: 5a 국자 끝 두 별로 북극성 찾기 → 5b 내 선과 기준선(옛사람들이 이은 선) 비교.
    captions: ['북극성 주변의 별들은 어떻게 알아볼까요?', '국자 끝 두 별 사이만큼 다섯 번 가면 북극성이에요.', '내 선과 기준선이 달라도 별은 제자리에 있어요.', '선은 사람이 이어 그린 표현이에요. 별의 배열을 보고 패턴을 찾아요.'],
    steps: ['질문', '북극성 찾기', '내 선과 기준선', '사람이 이은 선'],
    terms: ['북극성', '북두칠성', '기준선', '선', '배열', '패턴'],
    answer: '선은 <b>사람이 이은 것</b>이에요',
    // 결론: 같은 카시오페이아 별 두 장, 한쪽은 내 선, 한쪽은 기준선.
    answerArt: (() => {
      const cas = projectedStars.filter(st => ['Caph', 'Schedar', 'Cih', 'Ruchbah', 'Segin'].includes(st.id)), P = Object.fromEntries(cas.map(st => [st.id, [48.7 + (st.x - 305.5) * 4.4, 24 + (st.y - 73.4) * 4.4]]));
      const seg = ([a, b], attrs) => `<line x1="${P[a][0].toFixed(1)}" y1="${P[a][1].toFixed(1)}" x2="${P[b][0].toFixed(1)}" y2="${P[b][1].toFixed(1)}" ${attrs}/>`;
      const panel = (id, left, lines, attrs) => `<div id="${id}" class="window" style="left:${left}px;top:380px;width:320px;height:240px"><svg class="leader" style="width:320px;height:240px" viewBox="0 0 320 240">${lines.map(l => seg(l, attrs)).join('')}</svg>${cas.map(st => `<img src="assets/img/star.webp" alt="" style="position:absolute;left:${(P[st.id][0] - 40).toFixed(1)}px;top:${(P[st.id][1] - 40).toFixed(1)}px;width:80px;height:80px">`).join('')}</div>`;
      return `${panel('a-mine', 190, MINE, 'stroke="#9fd8cf" stroke-width="5" stroke-linecap="round"')}${panel('a-ref', 560, referenceLines.slice(0, 4), 'stroke="#f2c66a" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 9"')}
<div id="a-mine-tag" class="tag teal" style="left:356px;top:640px;transform:translateX(-50%)">내 선</div><div id="a-ref-tag" class="tag gold" style="left:726px;top:640px;transform:translateX(-50%)">기준선</div>`;
    })(),
    answerTweens: [`tl.fromTo(['#a-mine','#a-mine-tag'],{opacity:0},{opacity:1,duration:.35},@+.75);`, `tl.fromTo(['#a-ref','#a-ref-tag'],{opacity:0},{opacity:1,duration:.35},@+1.0);`],
    reaction: '북극성 찾았다!',
    scenes(film) {
      // 게임 지도와 같은 방향(위: 카시오페이아자리, 가운데: 북극성, 아래: 북두칠성, 돌리지 않음).
      // 게임처럼 단계마다 보는 곳이 바뀐다: 2장면은 북두칠성~북극성, 3장면은 위로 옮겨 카시오페이아자리~북극성.
      const k = 3.4, pos = Object.fromEntries(projectedStars.map(st => [st.id, [700 + (st.x - 287) * k, 30 + (st.y - 73.4) * k]]));
      // 카메라: 2장면은 그대로(y만 내림), 3장면은 카시오페이아자리를 가운데로 1.8배 당긴다(원점 0 0 기준).
      const CAM2 = { x: 0, y: -448, s: 1 }, CAM3 = { x: -828, y: 142.3, s: 1.8 }, O = [266, 132], f1 = n => n.toFixed(1);
      const abs = (id, c) => [O[0] + c.x + c.s * pos[id][0], O[1] + c.y + c.s * pos[id][1]];
      const size = st => Math.round((78 - (st.mag - 1.7) * 18) * 1.5), core = st => ((9.5 - (st.mag - 1.7) * 2.2) * .8).toFixed(1);
      const line = ([a, b], id) => `<line id="${id}" x1="${f1(pos[a][0])}" y1="${f1(pos[a][1])}" x2="${f1(pos[b][0])}" y2="${f1(pos[b][1])}"/>`;
      const [mx, my] = pos.Merak, [dx0, dy0] = pos.Dubhe, d = [dx0 - mx, dy0 - my], step = n => [dx0 + d[0] * n, dy0 + d[1] * n];
      const len = ([a, b]) => f1(Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]));
      const mid = ([a, b], cam) => [(abs(a, cam)[0] + abs(b, cam)[0]) / 2, (abs(a, cam)[1] + abs(b, cam)[1]) / 2];
      film.clip('sky', B, D - B, `<div id="k-win" class="window" style="left:260px;top:126px;width:1400px;height:684px">
 <div id="k-cam" style="position:absolute;left:0;top:0;width:1400px;height:1100px">
  <svg class="leader" style="width:1400px;height:1100px" viewBox="0 0 1400 1100">
    <g id="k-guide" stroke="#f2c66a" stroke-width="6" stroke-linecap="round" fill="none">
      <circle id="k-pm" cx="${f1(mx)}" cy="${f1(my)}" r="30"/><circle id="k-pd" cx="${f1(dx0)}" cy="${f1(dy0)}" r="30"/>
      <line id="k-pl" x1="${f1(mx)}" y1="${f1(my)}" x2="${f1(dx0)}" y2="${f1(dy0)}"/>
      ${[1, 2, 3, 4, 5].map(n => `<g id="k-st${n}"><line x1="${f1(step(n - 1)[0])}" y1="${f1(step(n - 1)[1])}" x2="${f1(step(n)[0])}" y2="${f1(step(n)[1])}" stroke-dasharray="12 10"/><circle cx="${f1(step(n)[0])}" cy="${f1(step(n)[1])}" r="8" fill="#f2c66a" stroke="none"/><text x="${f1(step(n)[0] + (n === 5 ? 62 : 46))}" y="${f1(step(n)[1] + (n === 5 ? 30 : 12))}" fill="#f2c66a" stroke="none" font-size="36" font-family="NanumSquareNeo">${n}</text></g>`).join('')}
    </g>
    <g stroke="#9fd8cf" stroke-width="7" stroke-linecap="round">${MINE.map((l, i) => line(l, 'k-m' + i)).join('')}</g>
    <g stroke="#f2c66a" stroke-width="7" stroke-linecap="round" stroke-dasharray="16 13">${referenceLines.slice(0, 4).map((l, i) => line(l, 'k-r' + i)).join('')}</g>
    <g fill="#fffdf6">${projectedStars.map((st, i) => `<circle id="k-c${i}" cx="${f1(pos[st.id][0])}" cy="${f1(pos[st.id][1])}" r="${core(st)}"/>`).join('')}</g>
    <circle id="k-ring" cx="${f1(pos.Polaris[0])}" cy="${f1(pos.Polaris[1])}" r="40" fill="none" stroke="#ffd35c" stroke-width="7"/>
  </svg>
  ${projectedStars.map((st, i) => `<img id="k-s${i}" src="assets/img/star.webp" alt="" style="position:absolute;left:${f1(pos[st.id][0] - size(st) / 2)}px;top:${f1(pos[st.id][1] - size(st) / 2)}px;width:${size(st)}px;height:${size(st)}px">`).join('')}
 </div>
</div>
${labels(film, [{ x: abs('Megrez', CAM2)[0], y: abs('Megrez', CAM2)[1] - 22, tx: 620, ty: 560, text: '북두칠성' }, { x: abs('Polaris', CAM2)[0] - 46, y: abs('Polaris', CAM2)[1], tx: 720, ty: abs('Polaris', CAM2)[1], text: '북극성', cls: 'gold' }], 'k', B + .9, B + 3.4 - (B + .9))}
${labels(film, [{ x: mid(MINE[1], CAM3)[0], y: mid(MINE[1], CAM3)[1], tx: 1400, ty: 300, text: '내 선', cls: 'teal' }, { x: mid(referenceLines[0], CAM3)[0], y: mid(referenceLines[0], CAM3)[1], tx: 560, ty: 260, text: '기준선', cls: 'gold' }], 'q', C + 1.15, 1.15)}`);
      const cas = ['Caph', 'Schedar', 'Cih', 'Ruchbah', 'Segin'].map(id => projectedStars.findIndex(st => st.id === id));
      film.tl(`tl.fromTo('#k-win',{opacity:0,y:60},{opacity:1,y:0,duration:.5,ease:'expo.out'},${B + .15});`,
        `tl.set('#k-cam',{transformOrigin:'0 0',x:0,y:${CAM2.y},scale:1},${B});tl.set(['#k-pm','#k-pd','#k-pl','#k-ring',${[1, 2, 3, 4, 5].map(n => `'#k-st${n}'`).join(',')},${MINE.map((_, i) => `'#k-m${i}'`).join(',')},${[0, 1, 2, 3].map(i => `'#k-r${i}'`).join(',')}],{opacity:0},${B});`,
        ...projectedStars.map((_, i) => `tl.fromTo(['#k-s${i}','#k-c${i}'],{opacity:0},{opacity:1,duration:.3,ease:'power2.out'},${(B + .4 + i * .04).toFixed(2)});`),
        // 5a: 국자 끝 두 별 → 두 별 사이만큼 한 칸씩 다섯 번 → 북극성.
        `tl.fromTo(['#k-pm','#k-pd'],{opacity:0,scale:.3,transformOrigin:'50% 50%'},{opacity:1,scale:1,duration:.28,ease:'back.out(2)'},${B + 1.3});`,
        `tl.set('#k-pl',{opacity:1},${B + 1.6});tl.fromTo('#k-pl',{strokeDasharray:'90 90',strokeDashoffset:90},{strokeDashoffset:0,duration:.25,ease:'none'},${B + 1.6});`,
        ...[1, 2, 3, 4, 5].map(n => `tl.fromTo('#k-st${n}',{opacity:0},{opacity:1,duration:.15},${(B + 1.6 + n * .3).toFixed(2)});`),
        `tl.fromTo('#k-ring',{opacity:0,scale:.4,transformOrigin:'50% 50%'},{opacity:1,scale:1,duration:.32,ease:'back.out(2)'},${B + 3.4});`,
        // 5b: 이름표를 거두고 위쪽 별 무리로 옮겨 간다. 길잡이는 흐리게, 내 선 → 기준선. 별은 그대로.
        `tl.to(['#k0','#k0-line','#k0-dot','#k1','#k1-line','#k1-dot'],{opacity:0,duration:.2},${C + .05});tl.to('#k-guide',{opacity:.18,duration:.3},${C + .1});`,
        `tl.to('#k-cam',{x:${CAM3.x},y:${CAM3.y},scale:${CAM3.s},duration:.7,ease:'power2.inOut'},${C + .15});`,
        ...MINE.map((l, i) => `tl.set('#k-m${i}',{opacity:1},${(C + .85 + i * .2).toFixed(2)});tl.fromTo('#k-m${i}',{strokeDasharray:'${len(l)} ${len(l)}',strokeDashoffset:${len(l)}},{strokeDashoffset:0,duration:.2,ease:'none'},${(C + .85 + i * .2).toFixed(2)});`),
        ...[0, 1, 2, 3].map(i => `tl.fromTo('#k-r${i}',{opacity:0},{opacity:1,duration:.2},${(C + 1.95 + i * .15).toFixed(2)});`),
        `tl.fromTo([${cas.map(i => `'#k-s${i}'`).join(',')}],{scale:1},{scale:1.35,duration:.25,ease:'power2.out',yoyo:true,repeat:1},${C + 3.0});`,
        fadeOut(['#k-win', '#q0', '#q1', '#sky .leader'], D - .42));
      film.sound('discover', B + .4, .6); film.sound('place', B + 1.3, .6); film.sound('capture', B + 3.4, .55);
      [1, 2, 3, 4, 5].forEach(n => film.sound('place', B + 1.6 + n * .3, .35));
      film.sound('place', C + .85, .5); film.sound('place', C + 1.95, .5);
    },
  },
];

export { CUES, DURATION, esc };
