import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountMapEncounters } from '../src/map-encounters.js';
import { freshState } from '../src/state.js';
import { worldMarkup } from '../src/world.js';
import { siteStars, constellationLinks, nightDepth, pinPoint } from '../src/map-sky.js';
import { completedState } from '../scripts/shot-fixture.mjs';
import { nodes, edges, siteNodes, routeBetween, nearestNode, nearestEdgePoint, returnPosition, doorAt } from '../src/world-path.js';

test('지도는 방향판 대신 별자리 점으로 움직이고, 점마다 이름과 별 개수를 읽어 준다', () => {
  const markup = worldMarkup(freshState());
  assert.ok(!markup.includes('data-direction'));
  assert.ok(markup.includes('data-site="1"') && markup.includes('별 0개'));
  assert.ok(markup.includes('달 모양 관측 기록 0/6'));
});

test('별 3개와 별자리 선은 기존 기록에서만 계산한다', () => {
  const s = completedState(2);
  assert.equal(siteStars(s, 1), 1);
  s.mapHits = { 1: 3 }; s.mapRepairs = [0];
  assert.equal(siteStars(s, 1), 3);
  assert.equal(siteStars(s, 2), 1);
  assert.equal(siteStars(s, 3), 0);
  assert.equal(siteStars(s, 0), 0);
  assert.deepEqual(constellationLinks(s).filter(l => l.lit).map(l => `${l.a}-${l.b}`), ['1-2']);
  assert.equal(constellationLinks(completedState(5)).filter(l => l.lit).length, 4);
  const all = completedState(5); all.core.restored = true;
  assert.ok(constellationLinks(all).every(l => l.lit));
  assert.equal(nightDepth(freshState()), 0);
  assert.equal(nightDepth(all), 1);
  assert.ok(worldMarkup(s, [2]).includes('data-link="1-2"') && worldMarkup(s, [2]).includes('is-new'));
});

test('출발점과 모든 시설 문 사이에 실제 길 간선으로 이어지는 왕복 경로가 있다', () => {
  for (const site of siteNodes) {
    const path = routeBetween('spawn', site);
    assert.equal(path[0], 'spawn');
    assert.equal(path.at(-1), site);
    for (let i = 1; i < path.length; i++)
      assert.ok(edges.some(([a, b]) => a === path[i - 1] && b === path[i] || b === path[i - 1] && a === path[i]));
    assert.deepEqual(routeBetween(site, 'spawn'), path.toReversed());
  }
  assert.deepEqual(routeBetween('invalid', 'invalid'), []);
});

test('시설에서 나오면 길 위이면서 문 자동 재입장 반경 밖에 선다', () => {
  for (const [site, id] of siteNodes.entries()) {
    const position = returnPosition(site);
    assert.ok(nearestEdgePoint(position).dist < .001, id);
    assert.equal(doorAt(position), -1, id);
    assert.equal(doorAt({ x: nodes[id][0], y: nodes[id][1] }), site);
    assert.ok(Math.hypot(position.x - nodes[id][0], position.y - nodes[id][1]) < 45);
  }
  assert.deepEqual(returnPosition(null), { x: nodes.spawn[0], y: nodes.spawn[1] });
});

test('모든 길의 중간점은 보행 영역으로 다시 투영할 때 위치가 바뀌지 않는다', () => {
  for (const [a, b] of edges) {
    const point = { x: (nodes[a][0] + nodes[b][0]) / 2, y: (nodes[a][1] + nodes[b][1]) / 2 };
    const nearest = nearestEdgePoint(point);
    assert.ok(nearest.dist < .001);
    assert.ok(Math.hypot(point.x - nearest.x, point.y - nearest.y) < .001);
  }
});

// 지도에 악당 하나를 세우고, 시각마다 화면에 그려진 칸(몸·소품·별빛 칸)과 보는 쪽을 돌려준다. 표지 단추는 메달과 별 줄을 합친 크기다.
const markers = [0, 1, 2, 3, 4, 5].map(id => { const [x, y] = pinPoint(id); return { x, y }; });
const homes = { 1: [382.9, 515.4], 2: [561.1, 226.2], 3: [1130.8, 284.8], 4: [1316.4, 470.3], 5: [1225.1, 639.5] }; // world.js가 문에서 길을 따라 86만큼 떨어뜨려 세우는 자리
function drawVillain(id, { scale, medal = 88, stars = 19, calm = false, times = [1000], hero = { x: 850, y: 820 } }) {
  const made = [];
  class El extends EventTarget {
    constructor() { super(); Object.assign(this, { dataset: {}, style: { setProperty(key, value) { this[key] = value; } }, classList: { add() {} }, hidden: false, isConnected: true, clientWidth: 9999, clientHeight: 9999 }); made.push(this); }
    append() {} after() {} remove() {} setAttribute() {} removeAttribute() {} getAttribute() { return null; } querySelector() { return null; } closest() { return null; } matches() { return false; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  }
  const doc = { hidden: false, defaultView: Object.assign(new EventTarget(), { performance, HTMLElement: El, setTimeout() {} }), querySelector: () => null, querySelectorAll: () => [] };
  Object.defineProperty(El.prototype, 'ownerDocument', { value: doc }); doc.createElement = doc.createElementNS = () => new El(); doc.head = new El();
  const [x, y] = homes[id], map = mountMapEncounters({ host: new El(), stages: [{ id: String(id), name: '시설', x, y, patrolRadius: 19 }], pins: markers, marker: { offsetWidth: medal, offsetHeight: medal + stars }, art: { left: 'a.webp' }, reduced: () => calm });
  const foe = made.find(el => el.className === 'map-encounter-foe');
  return times.map(now => {
    map.update({ hero, project: p => ({ x: p.x * scale, y: p.y * scale }), scale, now });
    const [fx, fy] = foe.style.transform.match(/-?[\d.]+(?=px)/g).map(Number), size = parseFloat(foe.style['--encounter-size']);
    const boxes = [[fx - size / 2, fy - size, fx + size / 2, fy], [fx + size * .28, fy - 4 - size * .36, fx + size * .64, fy - 4], [fx - 36, fy - size - 25, fx + 36, fy - size + 1]];
    const covers = markers.flatMap((m, n) => boxes.some(([l, t, r, b]) => l < m.x * scale + medal / 2 && r > m.x * scale - medal / 2 && t < m.y * scale + medal / 2 + stars && b > m.y * scale - medal / 2) ? [n] : []);
    // 전체 보기에서 메달 위 30px 띠에 뜨는 이름표(반쪽 너비 45~65px)를 몸이나 별빛 칸이 8% 넘게 덮는지
    const names = markers.flatMap((m, n) => { const w = [45, 45, 54, 54, 65, 54][n], x = m.x * scale, y = m.y * scale - medal / 2; return [boxes[0], boxes[2]].some(([l, t, r, b]) => Math.max(0, Math.min(r, x + w) - Math.max(l, x - w)) * Math.max(0, Math.min(b, y) - Math.max(t, y - 30)) > w * 60 * .08) ? [n] : []; });
    // 몸 가운데와 별빛 칸을 눌렀을 때 걸어갈 자리
    const goes = [fy - size / 2, fy - size - 12].map(top => map.standing({ x: fx / scale, y: top / scale }));
    return { x: fx / scale, y: fy / scale, covers, names, facing: foe.dataset.facing, goes, beside: map.standing({ x: (fx + size + 40) / scale, y: fy / scale }) };
  });
}
const loop = Array.from({ length: 60 }, (_, i) => 1000 + i * 100); // 한 바퀴(4.1초)보다 길게

test('지도 악당은 멈춰 서 있어도, 오가도 어느 표지도 가리지 않는다', () => {
  assert.match(readFileSync(new URL('../src/map-sky.css', import.meta.url), 'utf8'), /#world \.map-encounter-meter \{[^}]*width: 72px;[^}]*height: 26px;/, '별빛 칸 크기가 바뀌면 비키는 폭도 함께 고친다');
  const covered = [];
  // 태블릿(메달 88px)은 세로로 든 전체 보기 ×0.42부터 확대 ×2.2까지, 낮은 폰 화면(62px)은 667×375 전체 보기 ×0.39부터 ×0.7까지
  for (const [medal, stars, from, to] of [[88, 19, .42, 2.2], [62, 12, .39, .7]])
    for (let scale = from; scale <= to; scale += .03) for (const id of [1, 2, 3, 4, 5]) for (const calm of [true, false])
      for (const pin of new Set(drawVillain(id, { medal, stars, scale, calm, times: calm ? [1000] : loop }).flatMap(at => at.covers))) covered.push(`${id}번 악당이 ${pin}번 표지를 ×${scale.toFixed(2)} ${calm ? '멈춤' : '움직임'}`);
  assert.deepEqual(covered, []);
});

test('가로 태블릿의 전체 보기에서 비켜 서느라 옆 시설 이름표를 덮지 않는다', () => {
  const covered = new Set();
  for (let scale = .6; scale <= .82; scale += .01) for (const id of [1, 2, 3, 4, 5]) for (const calm of [true, false])
    for (const { names } of drawVillain(id, { scale, calm, times: calm ? [1000] : loop })) for (const pin of names) covered.add(`${id}번 악당이 ${pin}번 이름표를 ×${scale.toFixed(2)} ${calm ? '멈춤' : '움직임'}`);
  assert.deepEqual([...covered], []);
});

test('표지에서 떨어져 선 악당은 자리가 그대로이고, 비켜 그려진 악당은 그려진 자리에서 주인공 쪽을 본다', () => {
  const [far] = drawVillain(1, { scale: 1.72, calm: true });
  assert.ok(Math.hypot(far.x - homes[1][0], far.y - homes[1][1]) < .1);
  const [near] = drawVillain(5, { scale: .816, calm: true, hero: { x: 1206, y: 623 } }); // 5번으로 가는 길 모퉁이: 서는 자리(1225)보다 왼쪽, 그려진 자리보다 오른쪽
  assert.ok(near.x < 1200, '왼쪽으로 비켜 그려진다'); assert.equal(near.facing, 'right');
});

test('비켜 그려진 악당을 눌러도 그 악당이 선 길로 가서 공격할 수 있다', () => {
  for (const [medal, stars, scale] of [[88, 19, .612], [88, 19, .706], [88, 19, .816], [88, 19, 1.003], [62, 12, .438]])
    for (const id of [1, 2, 3, 4, 5]) for (const calm of [true, false]) for (const at of drawVillain(id, { medal, stars, scale, calm, times: calm ? [1000] : loop })) {
      for (const spot of at.goes) {
        const [x, y] = nodes[nearestNode(nearestEdgePoint(spot ?? at))]; // 지도는 누른 곳에서 가까운 길 마디까지 걷는다(world.js)
        assert.ok(Math.hypot(x - homes[id][0], y - homes[id][1]) <= 60, `${id}번 ×${scale}: 공격 거리(90) 안에 선다`);
      }
      assert.equal(at.beside, undefined, '악당 옆 빈 땅은 누른 곳 그대로 간다');
    }
});
