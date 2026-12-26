// 2학기 지도 고도화(2026-11-30): 별자리 노드·살아 있는 밤하늘·별 3개·타이밍 공격.
// 새 저장 값은 없다. 모두 기존 기록(evidence, core.restored, mapHits, mapRepairs, drafts.phases.captures)에서 파생한다.
import { discoveryDays } from './discovery-route.js';
import { observedMoonSVG } from './drawing.js';
import { nodes, siteNodes, WORLD } from './world-path.js';

// 깬 순서대로 이어지는 별자리: 관측소 1~5, 마지막에 중앙 코어. 코어를 복구하면 코어→1로 고리가 닫힌다.
const CHAIN = [1, 2, 3, 4, 5, 0];
// 그림은 GPT로 만든 투명 webp(public/assets/map-sky, 출처 public/assets/CREDITS.md). CSS는 배치·움직임·빛만 맡는다.
const ART = '/assets/map-sky/';
const art = (name, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${ART}${name}.webp" alt="" draggable="false">`;
// 메달은 문 위 공중에 뜬다(세계 좌표). 빛줄기와 메달이 같은 자리를 쓴다.
export const pinPoint = id => { const [x, y] = nodes[siteNodes[id]]; return [x, y - 110]; };
const done = (state, id) => id ? !!state.evidence[id] : !!state.core.restored;

/** 점 아래 별 3개: 관측 완료 · 지도 악당 격퇴(성취 카드) · 별 사진 복구(지도 복구 작업대). 코어는 별이 없다. */
export function siteStars(state, id) {
  if (!id) return 0;
  return [!!state.evidence[id], state.mapHits?.[String(id)] === 3, (state.mapRepairs || []).includes(id - 1)].filter(Boolean).length;
}
export function constellationLinks(state) {
  const pairs = CHAIN.slice(1).map((id, i) => [CHAIN[i], id]);
  pairs.push([0, 1]);
  return pairs.map(([a, b]) => ({ a, b, lit: done(state, a) && done(state, b) }));
}
/** 0 = 초저녁, 1 = 깊은 밤. 다섯 관측과 코어 복구가 같은 몫. */
export const nightDepth = state => (CHAIN.filter(id => done(state, id)).length) / CHAIN.length;

export const starRow = count => `<span class="world-pin-stars" data-stars="${count}" aria-hidden="true">${[0, 1, 2].map(i => art(i < count ? 'star-on' : 'star-off')).join('')}</span>`;
/** 시설마다 다른 금빛 별 메달. 잠긴 곳은 같은 메달을 어둡게 하고 자물쇠 배지를 얹는다. */
export const medalMarkup = (id, locked) => `<span class="sky-medal">${art('medal-' + id)}${locked ? art('badge-lock', 'sky-lock') : ''}</span>`;

/** 지도 층(세계 좌표) 안의 밤 덮개와 별자리 선. fresh는 방금 기록된 시설 id(연출용). */
export function skyLayerMarkup(state, fresh = []) {
  const links = constellationLinks(state).map(({ a, b, lit }) => {
    const isNew = lit && (fresh.includes(a) || fresh.includes(b));
    // 방금 깬 쪽으로 빛줄기가 그어진다.
    const [from, to] = fresh.includes(a) && !fresh.includes(b) ? [b, a] : [a, b];
    const [x1, y1] = pinPoint(from), [x2, y2] = pinPoint(to), length = Math.hypot(x2 - x1, y2 - y1);
    const knots = lit ? [25, 50, 75].map((at, i) => `<b class="sky-knot" style="left:${at}%;--i:${i}">${art('orb')}</b>`).join('') : '';
    return `<i class="sky-link ${lit ? 'is-lit' : ''}${isNew ? ' is-new' : ''}" data-link="${a}-${b}" style="left:${x1 / WORLD.width * 100}%;top:${y1 / WORLD.height * 100}%;width:${length / WORLD.width * 100}%;--angle:${Math.atan2(y2 - y1, x2 - x1)}rad"><span class="sky-beam"></span>${knots}</i>`;
  }).join('');
  return `<div class="sky-veil" aria-hidden="true"></div><div class="sky-links" aria-hidden="true">${links}</div>`;
}

/** 위쪽 달 모양 띠: 2장에서 실제로 관측해 담은 날의 달만 그 모양(관측 모형 그대로)으로, 나머지는 빈 동그라미. */
export function moonBandMarkup(state) {
  const seen = state.drafts?.phases?.captures || [];
  const count = discoveryDays.filter(day => seen.includes(day)).length;
  return `<div class="sky-band map-label" role="img" aria-label="달 모양 관측 기록 ${count}/${discoveryDays.length}">${discoveryDays.map(day => seen.includes(day)
    ? `<span class="sky-moon is-seen" title="${day}일째 달">${observedMoonSVG(day)}</span>`
    : `<span class="sky-moon" title="${day}일째 · 아직 관측 전">${art('moon-socket')}</span>`).join('')}</div>
    <p class="sky-note">금빛 선은 내가 관측한 순서예요</p>`;
}

const RING = 1300, ZONE = [0.85, 1.3];
/**
 * 화면 쪽 연출: 별똥별, 밤 덮개 전환, 별 갱신, 공격 버튼 타이밍 원.
 * judge()는 악당 명중이 저장되는 순간 world.js가 부른다. 원이 버튼 테두리에 겹쳐 있으면 "완벽" 연출만 한다(격퇴 횟수는 그대로).
 */
export function mountSky(root, { state, fresh = [], reduced, blocked, tone = () => {} }) {
  const viewport = root.querySelector('.world-viewport'), doc = root.ownerDocument;
  const timers = new Set(), later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const live = doc.createElement('span'); live.className = 'sky-sr'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); root.append(live);
  // 방금 깬 시설이 있으면 이전 밤 깊이에서 새 깊이로 천천히 바뀐다.
  const veil = root.querySelector('.sky-veil'), depth = nightDepth(state);
  const before = fresh.length ? nightDepth({ ...state, evidence: Object.fromEntries(Object.entries(state.evidence).filter(([id]) => !fresh.includes(+id))), core: { ...state.core, restored: state.core.restored && !fresh.includes(0) } }) : depth;
  veil?.style.setProperty('--night', String(reduced() ? depth : before));
  if (!reduced() && before !== depth) later(() => veil?.style.setProperty('--night', String(depth)), 900);
  for (const id of fresh) root.querySelector(`.world-pin[data-site="${id}"]`)?.classList.add('just-lit');

  const meteor = doc.createElement('span'); meteor.className = 'sky-meteor'; meteor.setAttribute('aria-hidden', 'true'); meteor.innerHTML = art('meteor'); viewport.append(meteor);
  function shoot() {
    later(shoot, 9000 + Math.random() * 7000);
    if (reduced() || blocked()) return;
    meteor.style.left = `${45 + Math.random() * 45}%`; meteor.style.top = `${8 + Math.random() * 24}%`;
    meteor.classList.remove('go'); void meteor.offsetWidth; meteor.classList.add('go');
  }
  later(shoot, 2500 + Math.random() * 3000);

  // 겹침 정리(말풍선 > 공격 칸 > 메달 > 별·대화 아이콘): 낮은 쪽이 잠깐 비킨다.
  const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const boxes = selector => [...viewport.querySelectorAll(selector)].filter(el => el.checkVisibility?.({ visibilityProperty: true }) ?? !el.hidden).map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
  const companion = root.querySelector('#map-companion');
  let tidiedAt = -Infinity;
  function tidy(time) {
    if (time - tidiedAt < 120) return; tidiedAt = time;
    const speech = boxes('.map-encounter-say, .map-encounter-clear'), foes = boxes('.map-encounter-meter, .map-encounter-body'), medals = [];
    for (const pin of root.querySelectorAll('.world-pin[data-site]')) {
      // 방금 깬 메달은 그림만 커졌다 돌아온다. 그림이 아니라 단추 자리로 재야 튀는 동안 흐려지지 않는다.
      const at = pin.getBoundingClientRect(), medal = { left: at.left, right: at.right, top: at.top, bottom: at.top + at.width }, stars = pin.querySelector('.world-pin-stars');
      const away = speech.some(s => hit(medal, s)) || foes.some(f => hit(medal, f));
      pin.toggleAttribute('data-sky-yield', away);
      if (!away && !pin.hasAttribute('data-map-label-covered')) medals.push(at);
      if (stars) { const box = stars.getBoundingClientRect(); stars.toggleAttribute('data-sky-yield', speech.concat(foes).some(o => hit(box, o))); }
    }
    // 고정 HUD(달 띠·위쪽 버튼) 밑으로 들어간 악당의 공격 칸은 숨긴다.
    const hud = [...doc.querySelectorAll('#world .sky-band, .floating-controls button, #world .map-repair > summary')].map(el => el.getBoundingClientRect()).filter(r => r.width);
    for (const meter of viewport.querySelectorAll('.map-encounter-meter')) { const box = meter.getBoundingClientRect(); meter.toggleAttribute('data-sky-yield', !!box.width && hud.some(h => hit(box, h))); }
    if (companion) { const box = companion.getBoundingClientRect(); companion.toggleAttribute('data-sky-yield', speech.concat(foes, medals).some(o => hit(box, o))); }
  }

  let starKey = '', attack = null, ring = null, ringScale = 2, shownAt = 0;
  function syncStars() {
    const key = JSON.stringify([state.mapHits, state.mapRepairs]);
    if (key === starKey) return; starKey = key;
    for (const pin of root.querySelectorAll('.world-pin[data-site]')) {
      const row = pin.querySelector('.world-pin-stars'), n = siteStars(state, +pin.dataset.site);
      if (row && row.dataset.stars !== String(n)) row.outerHTML = starRow(n);
    }
  }
  function frame(time) {
    syncStars(); tidy(time);
    if (!attack?.isConnected) { attack = doc.querySelector('.map-encounter-attack'); ring = null; }
    if (!attack) return;
    if (!ring || !attack.contains(ring)) { ring = doc.createElement('span'); ring.className = 'sky-timing'; ring.setAttribute('aria-hidden', 'true'); attack.append(ring); }
    const on = !attack.hidden && !reduced();
    if (!on) { shownAt = 0; ring.hidden = true; return; }
    shownAt ||= time; ring.hidden = false;
    const phase = ((time - shownAt) % RING) / RING;
    ringScale = 2.3 - 1.5 * phase;
    ring.style.transform = `scale(${ringScale.toFixed(3)}) rotate(${(phase * 90).toFixed(1)}deg)`;
    ring.style.opacity = String(Math.min(1, phase * 4, (1 - phase) * 6));
    ring.classList.toggle('is-zone', ringScale >= ZONE[0] && ringScale <= ZONE[1]);
  }
  function judge(foeId) {
    if (reduced() || !ring || ring.hidden || ringScale < ZONE[0] || ringScale > ZONE[1]) return false;
    const foe = doc.querySelector(`.map-encounter-foe[data-encounter="${foeId}"]`), view = viewport.getBoundingClientRect();
    const box = (foe && !foe.hidden ? foe.querySelector('.map-encounter-body') : attack)?.getBoundingClientRect();
    if (!box) return false;
    const burst = doc.createElement('span'); burst.className = 'sky-perfect'; burst.setAttribute('aria-hidden', 'true');
    burst.style.left = `${box.left + box.width / 2 - view.left}px`; burst.style.top = `${box.top + box.height / 2 - view.top}px`;
    burst.innerHTML = `${art('burst', 'sky-flare')}<b>완벽!</b>` + Array.from({ length: 6 }, (_, i) => `<i style="--a:${i * 60 + 20}deg">${art('sparkle')}</i>`).join('');
    viewport.append(burst); later(() => burst.remove(), 1300);
    live.textContent = '완벽한 타이밍!';
    tone('openSparkle');
    return true;
  }
  return { frame, judge, dispose() { for (const t of timers) clearTimeout(t); meteor.remove(); live.remove(); ring?.remove(); } };
}
