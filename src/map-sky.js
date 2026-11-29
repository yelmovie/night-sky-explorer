// 2학기 지도 고도화(2026-11-30): 별자리 노드·살아 있는 밤하늘·별 3개·타이밍 공격.
// 새 저장 값은 없다. 모두 기존 기록(evidence, core.restored, mapHits, mapRepairs, drafts.phases.captures)에서 파생한다.
import { discoveryDays } from './discovery-route.js';
import { observedMoonSVG } from './drawing.js';
import { nodes, siteNodes, WORLD } from './world-path.js';

// 깬 순서대로 이어지는 별자리: 관측소 1~5, 마지막에 중앙 코어. 코어를 복구하면 코어→1로 고리가 닫힌다.
const CHAIN = [1, 2, 3, 4, 5, 0];
// 점은 문 위 공중에 뜬다(세계 좌표). 선과 점이 같은 자리를 쓴다.
export const pinPoint = id => { const [x, y] = nodes[siteNodes[id]]; return [x, y - 80]; };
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

const starPath = 'M12 2.6l2.8 6.2 6.7.6-5.1 4.4 1.6 6.6L12 16.9l-6 3.5 1.6-6.6-5.1-4.4 6.7-.6z';
export const starRow = count => `<span class="world-pin-stars" data-stars="${count}" aria-hidden="true">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < count ? 'on' : ''}"><path d="${starPath}"/></svg>`).join('')}</span>`;

/** 지도 층(세계 좌표) 안의 밤 덮개와 별자리 선. fresh는 방금 기록된 시설 id(연출용). */
export function skyLayerMarkup(state, fresh = []) {
  const p = id => pinPoint(id).join(' ');
  const lines = constellationLinks(state).map(({ a, b, lit }) => {
    const [x1, y1] = pinPoint(a), [x2, y2] = pinPoint(b), isNew = lit && (fresh.includes(a) || fresh.includes(b));
    const mid = `<circle cx="${(x1 + x2) / 2}" cy="${(y1 + y2) / 2}" r="5" class="sky-mid"/>`;
    return `<g class="sky-link ${lit ? 'is-lit' : ''}${isNew ? ' is-new' : ''}" data-link="${a}-${b}"><path d="M${p(a)}L${p(b)}" pathLength="1" class="sky-glow"/><path d="M${p(a)}L${p(b)}" pathLength="1" class="sky-line"/>${lit ? mid : ''}</g>`;
  }).join('');
  return `<div class="sky-veil" aria-hidden="true"></div><svg class="sky-lines" viewBox="0 0 ${WORLD.width} ${WORLD.height}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
}

/** 위쪽 달 모양 띠: 2장에서 실제로 관측해 담은 날의 달만 그 모양(관측 모형 그대로)으로, 나머지는 빈 동그라미. */
export function moonBandMarkup(state) {
  const seen = state.drafts?.phases?.captures || [];
  const count = discoveryDays.filter(day => seen.includes(day)).length;
  return `<div class="sky-band map-label" role="img" aria-label="달 모양 관측 기록 ${count}/${discoveryDays.length}">${discoveryDays.map(day => seen.includes(day)
    ? `<span class="sky-moon is-seen" title="${day}일째 달">${observedMoonSVG(day)}</span>`
    : `<span class="sky-moon" title="${day}일째 · 아직 관측 전"></span>`).join('')}</div>`;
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

  const meteor = doc.createElement('span'); meteor.className = 'sky-meteor'; meteor.setAttribute('aria-hidden', 'true'); viewport.append(meteor);
  function shoot() {
    later(shoot, 9000 + Math.random() * 7000);
    if (reduced() || blocked()) return;
    meteor.style.left = `${45 + Math.random() * 45}%`; meteor.style.top = `${8 + Math.random() * 24}%`;
    meteor.classList.remove('go'); void meteor.offsetWidth; meteor.classList.add('go');
  }
  later(shoot, 2500 + Math.random() * 3000);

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
    syncStars();
    if (!attack?.isConnected) { attack = doc.querySelector('.map-encounter-attack'); ring = null; }
    if (!attack) return;
    if (!ring || !attack.contains(ring)) { ring = doc.createElement('span'); ring.className = 'sky-timing'; ring.setAttribute('aria-hidden', 'true'); attack.append(ring); }
    const on = !attack.hidden && !reduced();
    if (!on) { shownAt = 0; ring.hidden = true; return; }
    shownAt ||= time; ring.hidden = false;
    const phase = ((time - shownAt) % RING) / RING;
    ringScale = 2.3 - 1.5 * phase;
    ring.style.transform = `scale(${ringScale.toFixed(3)})`;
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
    burst.innerHTML = '<b>완벽!</b>' + Array.from({ length: 8 }, (_, i) => `<i style="--a:${i * 45}deg"></i>`).join('');
    viewport.append(burst); later(() => burst.remove(), 1000);
    live.textContent = '완벽한 타이밍!';
    tone('openSparkle');
    return true;
  }
  return { frame, judge, dispose() { for (const t of timers) clearTimeout(t); meteor.remove(); live.remove(); ring?.remove(); } };
}
