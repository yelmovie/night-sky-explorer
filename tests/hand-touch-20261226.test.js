// 태블릿을 가로로 놓고 서툰 손으로 눌러도 되는 것(12-26 손 조작 점검). 화면 요소는 시험에 필요한 만큼만 흉내 낸다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { mountMapEncounters } from '../src/map-encounters.js';
import * as touch from '../src/touch-drag.js';
import { bindMapCameraPointer } from '../src/map-camera.js';
register('data:text/javascript,' + encodeURIComponent('export const load = (url, context, next) => url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);')); // 화면 코드가 부르는 스타일 파일은 건너뛴다
const { orbitPoint } = await import('../src/space-stages.js'), { leadFinger, mountTouchDrag, nearestSlot } = touch;

// 악당 하나 앞에 선 지도
function village() {
  const clock = { now: 1000 }, made = [];
  class El extends EventTarget {
    constructor(doc) { super(); Object.assign(this, { ownerDocument: doc, dataset: {}, style: { setProperty() {} }, classList: { add() {} }, hidden: false, isConnected: true, clientWidth: 1280, clientHeight: 800 }); made.push(this); }
    append() {} after() {} remove() {} setAttribute() {} removeAttribute() {} getAttribute() { return null; } querySelector() { return null; } closest() { return null; } matches() { return false; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  }
  const doc = { hidden: false, defaultView: Object.assign(new EventTarget(), { performance: { now: () => clock.now }, HTMLElement: El, setTimeout() {} }), createElement: () => new El(doc), createElementNS: () => new El(doc) };
  const hand = Object.assign(new El(doc), { parentElement: { dataset: {} } });
  doc.head = new El(doc); doc.querySelector = css => css === '[data-world-hand]' ? hand : null; doc.querySelectorAll = () => [];
  const saves = [], map = mountMapEncounters({ host: new El(doc), stages: [{ id: '1', name: '달 관측소', x: 10, y: 0 }], art: { left: 'a.webp' }, onSave: saved => saves.push(saved[1]), reduced: () => true });
  map.update({ hero: { x: 0, y: 0 }, project: p => ({ x: p.x + 100, y: p.y + 100 }) });
  const attack = made.find(el => el.className === 'map-encounter-attack');
  const send = (type, id, x = 20) => attack.dispatchEvent(Object.assign(new Event(type), { pointerId: id, isPrimary: id === 1, pointerType: 'touch', button: 0, clientX: x, clientY: 20 }));
  return { saves, send, attack, wait: ms => { clock.now += ms; } };
}

test('손바닥이 지도에 먼저 닿아 있어도 다른 손가락으로 누른 공격이 한 번씩 먹는다', () => {
  const { saves, send, wait } = village(); // 손바닥(1번)은 지도 위에 있어 단추에는 아무 일도 보내지 않고, 브라우저는 2번 손가락의 click을 만들지 않는다
  send('pointerdown', 2); send('pointerup', 2); assert.deepEqual(saves, [1]);
  wait(500); send('pointerdown', 2); send('pointerup', 2); assert.deepEqual(saves, [1, 2]);
});

test('한 손가락 공격은 뒤따라 click이 와도 한 번이고, 단추 밖으로 끌고 나가거나 끊긴 손가락은 공격이 아니다', () => {
  const { saves, send, attack, wait } = village();
  send('pointerdown', 1); send('pointerup', 1); attack.dispatchEvent(new Event('click')); assert.deepEqual(saves, [1]);
  wait(500); send('pointerdown', 2); send('pointerup', 2, 60); send('pointerdown', 2); send('pointercancel', 2); send('pointerup', 2); assert.deepEqual(saves, [1]);
  send('pointerdown', 1); send('pointerdown', 2); send('pointercancel', 1); send('pointerup', 2); assert.deepEqual(saves, [1, 2], '다른 손가락이 끊겨도 누르던 손가락은 남는다');
});

// 태양계 만들기의 판 크기(1280×800, 1180×746, 1024×768, 낮은 화면 1024×600에서 잰 값)
const board = (w, h) => Array.from({ length: 8 }, (_, i) => { const [x, y] = orbitPoint(i + 1), at = { x: x * w / 100, y: y * h / 100 }; return { ...at, n: i + 1, getBoundingClientRect: () => ({ left: at.x - 29, top: at.y - 29, width: 58, height: 58 }) }; });
const around = Array.from({ length: 24 }, (_, i) => i * Math.PI / 12), finger = (slot, r, a) => ({ clientX: slot.x + r * Math.cos(a), clientY: slot.y + r * Math.sin(a) });
test('태양계 자리는 가운데에서 52px 벗어나도 붙고, 이웃한 자리로 잘못 가지 않는다', () => {
  for (const [w, h] of [[1244, 435], [1144, 383], [988, 406]]) for (const slot of board(w, h)) for (const a of around) {
    for (const r of [0, 30, 52]) assert.equal(nearestSlot(board(w, h), finger(slot, r, a))?.n, slot.n, `${w}×${h} ${slot.n}번 자리에서 ${r}px`);
  }
  for (const slot of board(988, 228)) for (const a of around) for (const r of [30, 52]) { // 낮은 화면에서는 두 자리의 둘레가 겹친다. 더 가까운 쪽으로 간다.
    const at = finger(slot, r, a), gaps = board(988, 228).map(s => Math.hypot(s.x - at.clientX, s.y - at.clientY));
    assert.equal(nearestSlot(board(988, 228), at).n, gaps.indexOf(Math.min(...gaps)) + 1);
  }
});

test('자리에서 멀거나 놓을 자리가 없으면 아무 데도 붙지 않는다', () => {
  const [first] = board(1244, 435);
  assert.equal(nearestSlot([first], finger(first, 62, 0)), undefined);
  assert.equal(nearestSlot([], finger(first, 0, 0)), undefined);
});

// 화면 요소 흉내. 진짜 화면처럼 문서가 먼저 보고(capture), 문서가 막은 것은 요소에 닿지 않는다.
const spot = more => {
  const el = Object.assign(new EventTarget(), { classList: { add() {}, remove() {} }, closest: () => null, click: () => el.dispatchEvent(new Event('click')), ...more }), send = el.dispatchEvent.bind(el);
  el.dispatchEvent = event => { const seen = new Event(event.type, { cancelable: true }); document.dispatchEvent(seen); return !seen.defaultPrevented && send(event); };
  return el;
};
const screen = more => Object.assign(globalThis, { document: Object.assign(new EventTarget(), more), MouseEvent: class extends Event { constructor(type, more) { super(type, more); Object.assign(this, { clientX: more.clientX, clientY: more.clientY }); } } }).document;
const listen = (el, type, fn) => el.addEventListener(type, fn);

// 카드 두 장(x 0~99, 100~199)과 놓을 칸 하나(y 500부터)가 있는 판. 잡은 손가락의 움직임은 끝까지 잡은 카드로 온다.
function table() {
  const ghosts = new Set(), dropped = [], picked = [], held = new Map();
  screen({ body: { append: ghost => ghosts.add(ghost) }, createElement: () => { const ghost = { style: {}, remove: () => ghosts.delete(ghost) }; return ghost; }, elementFromPoint: (x, y) => y >= 500 ? bin : null });
  const bin = spot({ closest: () => bin }), cards = ['가', '나'].map(name => { const card = spot({ name, innerHTML: name, setPointerCapture: id => held.set(id, card) }); listen(card, 'click', () => picked.push(name)); return card; });
  const stop = mountTouchDrag({ querySelectorAll: () => cards }, { sources: '카드', targets: '칸', on: listen, onDrop: card => dropped.push(card.name) });
  let first; // 아무도 닿아 있지 않을 때 닿은 손가락만 브라우저가 첫 손가락(isPrimary)으로 친다
  const send = (type, id, x, y) => { if (type === 'pointerdown' && !held.size) first = id; const card = held.get(id) ?? cards[Math.floor(x / 100)]; card.dispatchEvent(Object.assign(new Event(type), { pointerId: id, isPrimary: id === first, button: 0, clientX: x, clientY: y })); if (/up|cancel/.test(type)) { card.dispatchEvent(Object.assign(new Event('lostpointercapture'), { pointerId: id })); held.delete(id); } };
  return { send, click: n => cards[n].dispatchEvent(new Event('click')), dropped, picked, ghosts, stop };
}
const [가, 나] = [50, 150];

test('끌던 카드는 나중에 다른 카드나 같은 카드에 닿은 손가락이 움직이거나 떨어져도 끝까지 놓인다', () => {
  for (const [name, x, late] of [
    ['다른 카드에 닿아 있음', 나, []], ['다른 카드에서 살짝 밀렸다 떨어짐', 나, ['slip', 'pointerup']], ['다른 카드에서 떨어짐', 나, ['pointerup']], ['다른 카드에서 끊김', 나, ['pointercancel']], ['다른 카드에서 밀림', 나, ['pointermove']], ['같은 카드에서 밀렸다 떨어짐', 가, ['pointermove', 'pointerup']],
  ]) for (const early of [true, false]) { // 끌기 전에 닿는 손가락과 끄는 중에 닿는 손가락
    const { send, dropped, picked, ghosts, stop } = table();
    send('pointerdown', 1, 가, 10); if (!early) send('pointermove', 1, 가, 200);
    send('pointerdown', 2, x, 10); send('pointermove', 1, 가, 300); for (const type of late) type === 'slip' ? send('pointermove', 2, x + 7, 17) : send(type, 2, x + (late[0] === 'slip' ? 7 : 30), late[0] === 'slip' ? 17 : 40);
    send('pointermove', 1, 가, 520); send('pointerup', 1, 가, 520);
    assert.deepEqual(dropped, ['가'], `${name}, ${early ? '끌기 전' : '끄는 중'}`);
    if (late.at(-1) !== 'pointerup') send('pointerup', 2, x + 30, 40);
    assert.equal(ghosts.size, 0, `${name}: 남는 그림`); assert.deepEqual([dropped, picked], [['가'], []], name); stop();
  }
});

test('손바닥이 카드에 먼저 닿아 있어도 다른 손가락으로 끌어 놓을 수 있다', () => {
  for (const [name, palm] of [['그대로', []], ['끄는 중에 떨어짐', ['pointerup']], ['같이 밀림', ['pointermove']]]) {
    const { send, dropped, ghosts, stop } = table();
    send('pointerdown', 1, 나, 10); send('pointerdown', 2, 가, 10); send('pointermove', 2, 가, 300); for (const type of palm) send(type, 1, 나 + 20, 25);
    send('pointermove', 2, 가, 520); send('pointerup', 2, 가, 520); assert.deepEqual(dropped, ['가'], name);
    if (!palm.includes('pointerup')) send('pointerup', 1, 나 + 20, 25); assert.equal(ghosts.size, 0, name); assert.deepEqual(dropped, ['가'], name); stop();
  }
});

test('카드를 누르다 14px까지 밀려도 한 번 고른 것이고, 그 아래 칸에 놓이지 않는다. 더 끌면 끌기다', () => {
  for (const px of [9, 14]) for (const natural of [true, false]) { // 브라우저가 뒤따라 click을 보낼 때와 안드로이드처럼 안 보낼 때
    const { send, click, picked, dropped, ghosts, stop } = table();
    send('pointerdown', 1, 가, 490); send('pointermove', 1, 가, 490 + px); send('pointerup', 1, 가, 490 + px); if (natural) click(0);
    assert.deepEqual([picked, dropped, ghosts.size], [['가'], [], 0], `${px}px, click ${natural ? '옴' : '안 옴'}`); stop();
  }
  const { send, click, picked, dropped, stop } = table();
  send('pointerdown', 1, 가, 480); send('pointermove', 1, 가, 505); send('pointerup', 1, 가, 505); click(0); assert.deepEqual([picked, dropped], [[], ['가']]);
  stop();
});

test('끌던 중에 뗀 것을 놓쳐도, 다시 누르면 앞의 그림이 남지 않는다', () => {
  const { send, dropped, ghosts, stop } = table();
  for (let i = 0; i < 2; i++) { send('pointerdown', 1, 가, 10); send('pointermove', 1, 가, 300); }
  send('pointerup', 1, 가, 520); assert.deepEqual([dropped, ghosts.size], [['가'], 0]); stop();
});

test('밀린 탭 바로 뒤의 탭도 버려지지 않는다', () => {
  const { send, click, picked, stop } = table(), slip = x => { send('pointerdown', 1, x, 10); send('pointermove', 1, x, 22); send('pointerup', 1, x, 22); };
  slip(가); slip(나); assert.deepEqual(picked, ['가', '나'], '이어서 또 밀린 탭');
  slip(가); send('pointerdown', 1, 나, 10); send('pointerup', 1, 나, 10); click(1); assert.deepEqual(picked, ['가', '나', '가', '나'], '안드로이드: 밀린 탭에는 click이 안 오고, 반듯한 탭에만 온다'); stop();
});

// 별 그림과 달 그림: 그림 위 어느 자리를 눌렀는지가 답이 된다.
test('그림을 누르다 14px까지 밀리면 처음 누른 자리를 한 번 누른 것이고, 더 끌거나 얹어 둔 손바닥이면 누른 것이 아니다', () => {
  const press = steps => {
    screen(); const clicks = [], view = spot(), touching = new Set(); let first; listen(view, 'click', event => clicks.push(event.clientX)); touch.mountSlipTap([view], listen);
    for (const [type, x, id = 1, { at = 0, primary = !touching.size } = {}] of steps) { // at: 손짓이 온 때(ms)
      if (type === 'pointerdown') { touching.add(id); if (primary) first = id; } else if (type !== 'pointermove') touching.delete(id);
      view.dispatchEvent(Object.defineProperty(Object.assign(new Event(type), { pointerId: id, isPrimary: id === first, button: 0, clientX: x, clientY: 0 }), 'timeStamp', { value: at }));
    }
    return clicks;
  };
  const down = ['pointerdown', 100], by = px => [['pointermove', 100 + px], ['pointerup', 100 + px]];
  for (const px of [9, 14]) { assert.deepEqual(press([down, ...by(px)]), [100], `${px}px, click 안 옴`); assert.deepEqual(press([down, ...by(px), ['click', 100 + px]]), [100], `${px}px, click 옴`); }
  assert.deepEqual(press([down, ['pointermove', 112], ...by(2)]), [100], '밀렸다 되돌아와도 안드로이드는 click을 안 보낸다');
  assert.deepEqual(press([down, ...by(4), ['click', 104]]), [104], '8px 안쪽은 브라우저가 보내는 click 그대로');
  assert.deepEqual(press([down, ...by(30)]), []); assert.deepEqual(press([down, ['pointermove', 130], ...by(3)]), [], '멀리 끌고 갔다 온 것');
  assert.deepEqual(press([['pointerdown', 300, 2], ['pointermove', 310, 2], down, ['pointerup', 100], ['pointerup', 310, 2]]), [], '나중에 떨어지는 손바닥');
  assert.deepEqual(press([down, ['pointermove', 110], ['pointercancel', 110], ['pointerup', 110]]), [], '끊긴 손가락');
  assert.deepEqual(press([['pointerdown', 300, 2], ['pointerdown', 100, 3, { primary: true }], ...by(9).map(step => [...step, 3])]), [100], '떨어진 것을 놓친 손가락이 있어도 새 첫 손가락은 먹는다');
  assert.deepEqual(press([down, ['pointermove', 110, 1, { at: 3000 }], ['pointerup', 110, 1, { at: 3050 }]]), [], '3초 얹어 둔 손바닥이 밀리며 떨어진 것');
  assert.deepEqual(press([['pointerdown', 100, 2, { primary: false }], ...by(9).map(step => [...step, 2])]), [], '다른 손가락이 딴 곳을 끄는 사이 그림에 스친 손바닥');
});

test('지도를 누르다 14px까지 밀리면 처음 누른 곳을 한 번 누른 것이고, 더 끌 때만 지도가 끌린다', () => {
  const press = (px, natural, mode) => {
    screen(); Object.assign(globalThis, { Node: EventTarget, window: new EventTarget() });
    const clicks = [], pans = [], surface = spot({ contains: el => el === surface, getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture() {} });
    bindMapCameraPointer(surface, { camera: { x: 0, y: 0, mode, pan: (_, dx) => pans.push(dx) }, player: () => null, blocked: () => false, onStart() {}, onMove() {}, signal: new AbortController().signal });
    surface.addEventListener('click', event => { if (!event.defaultPrevented) clicks.push([event.clientX, event.clientY]); });
    const send = (on, type, x, more) => on.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: 1, isPrimary: true, button: 0, pointerType: 'touch', clientX: x, clientY: 200, ...more }));
    const up = Object.defineProperty(new Event('pointerup'), 'target', { value: surface }); // 지도를 지나 창까지 올라간다
    send(surface, 'pointerdown', 100); send(surface, 'pointermove', 100 + px); send(surface, 'pointerup', 100 + px); window.dispatchEvent(Object.assign(up, { pointerId: 1, pointerType: 'touch', clientX: 100 + px, clientY: 200 }));
    if (natural) send(surface, 'click', 100 + px, { detail: 1 });
    return { clicks, pans };
  };
  for (const px of [9, 14]) for (const natural of [true, false]) assert.deepEqual(press(px, natural), { clicks: [[100, 200]], pans: [] }, `${px}px, click ${natural ? '옴' : '안 옴'}`);
  assert.deepEqual(press(4, true), { clicks: [[104, 200]], pans: [] }, '8px 안쪽은 브라우저가 보내는 click 그대로');
  assert.deepEqual(press(30, true), { clicks: [], pans: [30] });
  assert.deepEqual([press(14, false, 'overview'), press(30, false, 'overview')], [{ clicks: [[100, 200]], pans: [] }, { clicks: [], pans: [] }], '전체 보기');
});

// 손끝은 처음 닿은 안쪽 그림이 잡고 있다가 지도로 넘어온다. 그때 브라우저가 안쪽 그림에서 lostpointercapture를 보낸다.
test('지도를 한 손가락으로 끝까지 밀고, 두 손가락 확대도 이어진다. 지도가 손끝을 정말 놓치면 그만 끌린다', () => {
  const map = () => {
    screen(); Object.assign(globalThis, { Node: EventTarget, window: new EventTarget() });
    const pans = [], zooms = [], taken = [], held = new Set(), inner = spot(), surface = spot({ classList: { add: name => held.add(name), remove: name => held.delete(name) }, contains: () => true, getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture: id => taken.push(id) });
    bindMapCameraPointer(surface, { camera: { x: 0, y: 0, scale: 1, mode: 'follow', world: at => at, pan: (_, dx) => pans.push(dx), zoomAt: scale => zooms.push(Math.round(scale * 100) / 100) }, player: () => null, blocked: () => false, onStart() {}, onMove() {}, signal: new AbortController().signal });
    const event = (type, id, x, target) => Object.defineProperty(Object.assign(new Event(type, { cancelable: true }), { pointerId: id, isPrimary: id === 1, button: 0, clientX: x, clientY: 200 }), 'target', { value: target });
    const lost = (id, target) => window.dispatchEvent(event('lostpointercapture', id, 0, target));
    return { pans, zooms, surface, held, lost, move: (id, x) => { for (const got of taken.splice(0)) lost(got, inner); surface.dispatchEvent(event('pointermove', id, x, inner)); }, down: (id, x) => surface.dispatchEvent(event('pointerdown', id, x, inner)), up: (id, x) => window.dispatchEvent(event('pointerup', id, x, surface)) };
  };
  const one = map(); one.down(1, 100); for (const x of [115, 130, 180, 250]) one.move(1, x);
  assert.deepEqual([one.pans, one.held.has('grabbing')], [[30, 80, 150], true]);
  one.lost(1, one.surface); one.move(1, 300); assert.deepEqual([one.pans, one.held.has('grabbing')], [[30, 80, 150], false], '지도가 놓침');
  one.down(1, 100); one.move(1, 160); one.up(1, 160); one.move(1, 220); assert.deepEqual([one.pans, one.held.has('grabbing')], [[30, 80, 150, 60], false], '다시 밀고 뗌');
  const two = map(); two.down(1, 100); two.move(1, 103); two.down(2, 203); two.move(1, 78); two.move(2, 228); two.move(2, 253); assert.deepEqual(two.zooms, [1.25, 1.5, 1.75], '첫 손가락이 조금 움직인 뒤 벌리기');
});

// 망원경과 돌림판: 닿은 손가락이 여럿이어도 끄는 한 손가락만 따라간다. 손짓을 차례로 보내고 따라간 거리와 뗄 때의 판정을 모은다.
function follow(steps) {
  const hand = leadFinger(), ends = [], sum = [0, 0];
  for (const [type, id, x, y] of steps) {
    const event = { pointerId: id, clientX: x, clientY: y }, result = hand[type](event);
    if (type === 'up') ends.push(result); else if (type === 'move' && result) { sum[0] += x - result.clientX; sum[1] += y - result.clientY; }
  }
  return { sum, ends };
}
const go = (id, from, to, n = 6) => Array.from({ length: n }, (_, i) => ['move', id, from + (to - from) * (i + 1) / n, 0]); // 옆으로 여섯 번에 나눠 끈다
const weave = (a, b) => a.flatMap((step, i) => [b[i], step]);

test('한 손가락이면 1px부터 그대로 따라가고, 8px 안에서 떼면 누른 것이다', () => {
  assert.deepEqual(follow([['down', 1, 0, 0], ['move', 1, 1, 2], ['up', 1, 1, 2]]), { sum: [1, 2], ends: ['tap'] });
  assert.deepEqual(follow([['down', 1, 0, 0], ...go(1, 0, 60), ['up', 1, 60, 0]]), { sum: [60, 0], ends: ['drag'] });
});

test('손바닥이 먼저 닿아 있거나 끄는 중에 닿고 밀리고 떨어져도 끄는 손가락만큼만 움직인다', () => {
  const palm = [['down', 2, 300, 0]], away = [['up', 2, 300, 0]], rolls = [...go(2, 300, 330), ['up', 2, 330, 0]], start = [['down', 1, 0, 0]], end = [['up', 1, 60, 0]];
  for (const [name, steps, ends] of [
    ['먼저 닿아 있음', [...palm, ...start, ...go(1, 0, 60), ...end, ...away], ['drag', '']],
    ['먼저 닿았다 끄는 중에 떨어짐', [...palm, ...start, ...go(1, 0, 30), ...away, ...go(1, 30, 60), ...end], ['', 'drag']],
    ['끄는 중에 닿음', [...start, ...go(1, 0, 30), ...palm, ...go(1, 30, 60), ...end, ...away], ['drag', '']],
    ['끄는 중에 닿자마자 떨어짐', [...start, ...go(1, 0, 30), ...palm, ...away, ...go(1, 30, 60), ...end], ['', 'drag']],
    ['움직이기 전에 닿았다 끄는 중에 떨어짐', [...start, ...palm, ...go(1, 0, 30), ...away, ...go(1, 30, 60), ...end], ['', 'drag']],
    ['같이 밀림', [...palm, ...start, ...weave(go(1, 0, 60), go(2, 300, 330)), ...end, ['up', 2, 330, 0]], ['drag', '']],
    ['손가락을 뗀 뒤 손바닥이 밀림', [...palm, ...start, ...go(1, 0, 60), ...end, ...rolls], ['drag', '']],
    ['끄는 중에 닿은 손바닥이 손가락을 뗀 뒤 밀림', [...start, ...go(1, 0, 30), ...palm, ...go(1, 30, 60), ...end, ...rolls], ['drag', '']],
    ['떼기 직전에 닿음', [...start, ...go(1, 0, 60), ...palm, ...end, ...away], ['drag', '']],
  ]) assert.deepEqual(follow(steps), { sum: [60, 0], ends }, name);
});

test('끌던 손가락이 멈춘 사이 손바닥이 밀려도, 다시 움직이면 끌던 손가락을 따라간다', () => {
  const start = [['down', 1, 0, 0], ...go(1, 0, 30), ['down', 2, 300, 0]], on = [...go(1, 30, 60), ['up', 1, 60, 0]];
  assert.deepEqual(follow([...start, ...go(2, 300, 312), ...on, ['up', 2, 312, 0]]), { sum: [60 + 12, 0], ends: ['drag', ''] }, '손바닥이 닿으며 12px 밀리고 그대로 있음'); // 멈춘 사이라 12px은 가를 수 없다
  assert.deepEqual(follow([...start, ...go(2, 300, 330), ['up', 2, 330, 0], ...go(1, 30, 90), ['up', 1, 90, 0]]), { sum: [90 + 30, 0], ends: ['drag', 'drag'] }, '손바닥이 스쳐 감');
  assert.deepEqual(follow([...start, ['up', 1, 30, 0], ...go(2, 300, 360), ['up', 2, 360, 0]]), { sum: [30 + 60, 0], ends: ['drag', 'drag'] }, '두 손으로 번갈아 끌기');
});

test('손바닥이 손가락과 함께 밀려도 움직임이 겹쳐 더해지지 않는다', () => {
  const together = palm => Array.from({ length: 50 }, (_, i) => [['move', 1, 2 * (i + 1), 0], ['move', 2, 300 + palm(2 * (i + 1), i), 0]]).flat(); // 손가락은 2px씩 100px 간다
  for (const [name, palm] of [['1px씩 앞서거니 뒤서거니', (x, i) => x + (i % 2 ? 1 : -1)], ['손바닥이 조금 더 감', x => x * 1.1], ['손바닥이 조금 덜 감', x => x * .9]])
    for (const [order, down] of [['손바닥 먼저', [['down', 2, 300, 0], ['down', 1, 0, 0]]], ['손가락 먼저', [['down', 1, 0, 0], ['down', 2, 300, 0]]]]) {
      const { sum: [went], ends } = follow([...down, ...together(palm), ['up', 1, 100, 0], ['up', 2, 300 + palm(100, 49), 0]]);
      assert.ok(Math.abs(went - 100) <= 12 && ends.includes('drag'), `${name}, ${order}: ${went}`);
    }
});

test('손 전체를 빠르게 밀어도 두 배로 움직이지 않고, 덜 가는 손바닥이 아니라 손가락만큼 간다', () => {
  const step = 22; // 한 번에 16px 넘게 간다
  for (const part of [.6, 1, 1.1]) for (const palmLands of [0, 1]) for (const palmTells of [0, 1]) {
    const down = [['down', 1, 0, 0], ['down', 2, 300, 0]], turn = Array.from({ length: 8 }, (_, i) => { const both = [['move', 1, step * (i + 1), 0], ['move', 2, 300 + part * step * (i + 1), 0]]; return palmTells ? both.reverse() : both; }).flat();
    const { sum: [went], ends } = follow([...(palmLands ? down.reverse() : down), ...turn, ['up', 1, 176, 0], ['up', 2, 300 + part * 176, 0]]);
    assert.ok(Math.abs(went - 176) <= step && ends[part > .8 && !palmLands ? 1 : 0] === 'drag', `손바닥이 ${part}배, ${palmLands ? '먼저' : '나중에'} 닿고 ${palmTells ? '먼저' : '나중에'} 알림: ${went} ${ends}`);
  }
});

// 손 전체가 step씩 간다. 손바닥은 그 part배를 가고, tells면 손바닥이 먼저 알린다. 손가락은 x, 손바닥은 p에서 시작한다.
const hand = (step, part, tells, x = 0, p = 300, n = Math.ceil(120 / step)) => Array.from({ length: n }, (_, i) => { const both = [['move', 1, x + step * (i + 1), 0], ['move', 2, p + part * step * (i + 1), 0]]; return tells ? both.reverse() : both; }).flat();

test('손바닥과 비슷하게 함께 가면, 끌던 손가락을 따라가고 끌던 것이 없으면 나중에 닿은 손가락을 따라간다', () => {
  for (const step of [2, 4, 22]) for (const part of [.9, 1, 1.1]) for (const tells of [0, 1]) for (const [name, from, before] of [
    ['끄는 중에 손바닥이 닿음', 40, [['down', 1, 0, 0], ...go(1, 0, 40), ['down', 2, 300, 0]]],
    ['쉬며 3px 흔들리던 손바닥', 0, [['down', 2, 297, 0], ['move', 2, 300, 0], ['down', 1, 0, 0]]],
  ]) {
    const moves = hand(step, part, tells, from), end = from + step * moves.length / 2, { sum: [went], ends } = follow([...before, ...moves, ['up', 1, end, 0]]);
    assert.ok(ends[0] === 'drag' && Math.abs(went - end) <= step + 3, `${name}, ${step}px씩, 손바닥이 ${part}배, 손바닥이 ${tells ? '먼저' : '나중에'} 알림: ${went}/${end} ${ends}`);
  }
});

test('손바닥이 닿으며 12px 자리를 잡아 끌기를 가져가도, 손 전체가 가면 손가락이 곧 넘겨받는다', () => {
  for (const [step, part] of [[30, .3], [4, .7], [4, .9], [2, .9], [22, .9]]) for (const tells of [0, 1]) {
    const moves = hand(step, part, tells, 0, 312), end = step * moves.length / 2, { sum: [went], ends } = follow([['down', 2, 300, 0], ['down', 1, 0, 0], ...go(2, 300, 312, 3), ...moves, ['up', 1, end, 0]]);
    assert.ok(ends[0] === 'drag' && went <= end + 12 && went >= end + 12 - 32, `${step}px씩, 손바닥이 ${part}배, 손바닥이 ${tells ? '먼저' : '나중에'} 알림: ${went}/${end + 12} ${ends}`);
  }
});

test('손이 바뀌는 고비마다 간 만큼만 더한다', () => {
  const turns = Array.from({ length: 8 }, (_, i) => [['move', 2, 322 + 22 * i + (i % 2 ? 0 : 2), 0], ['move', 1, 22 + 22 * i + (i % 2 ? 2 : 0), 0]]).flat();
  for (const [name, went, steps] of [
    ['손을 다 뗀 뒤 한 번에 40px 튕김', 40, [['down', 1, 0, 0], ['down', 2, 300, 0], ['up', 1, 0, 0], ['move', 2, 305, 0], ['up', 2, 305, 0], ['down', 1, 0, 0], ['move', 1, 40, 0], ['up', 1, 40, 0]]],
    ['손바닥이 3px 밀리고 떨어진 뒤 한 번에 40px 튕김', 40, [['down', 2, 300, 0], ['down', 1, 0, 0], ['move', 2, 303, 0], ['up', 2, 303, 0], ['move', 1, 40, 0], ['up', 1, 40, 0]]],
    ['손 전체가 22px씩 가며 서로 2px 앞섬', 176, [['down', 2, 300, 0], ['down', 1, 0, 0], ...turns, ['up', 1, 176, 0], ['up', 2, 476, 0]]],
    ['멈춘 사이 손바닥이 12px 밀림', 120, [['down', 1, 0, 0], ['down', 2, 300, 0], ...go(1, 0, 60), ...go(2, 300, 312), ...go(1, 60, 120), ['up', 1, 120, 0], ['up', 2, 312, 0]]],
    ['함께 가다 손가락을 뗀 뒤 손바닥이 30px 밀리며 떨어짐', 100, [['down', 2, 300, 0], ['down', 1, 0, 0], ...weave(go(1, 0, 100, 50), go(2, 300, 380, 50)), ['up', 1, 100, 0], ...go(2, 380, 410, 15), ['up', 2, 410, 0]]],
  ]) assert.ok(Math.abs(follow(steps).sum[0] - went) <= 2, `${name}: ${follow(steps).sum[0]}/${went}`);
  assert.deepEqual(follow([['down', 1, 0, 0], ...go(1, 0, 10), ['down', 2, 300, 0], ['down', 3, 340, 0], ['up', 1, 10, 0], ['up', 2, 300, 0], ['up', 3, 340, 0]]).ends, ['drag', '', ''], '손바닥 둘이 잇달아 닿은 뒤 뗌');
});

test('손바닥이 밀리다 먼저 떨어져도 남은 손가락이 이어서 끈다', () => {
  const both = [['down', 2, 300, 0], ['down', 1, 0, 0]], lift = x => ['up', 2, x, 0], on = from => [...go(1, from, 100), ['up', 1, 100, 0]];
  for (const [name, steps] of [
    ['손가락이 움직이기 전에 10px 밀리고 떨어짐', [...both, ...go(2, 300, 310), lift(310), ...on(0)]],
    ['손가락이 10px 간 뒤에 닿아 10px 밀리고 떨어짐', [['down', 1, 0, 0], ...go(1, 0, 10), ['down', 2, 300, 0], ...go(2, 300, 310), lift(310), ...on(10)]],
    ['손바닥이 20px 밀리고 떨어짐', [...both, ...go(2, 300, 320), lift(320), ...on(0)]],
    ['함께 30px 밀리다 손바닥만 떨어짐', [...both, ...weave(go(1, 0, 30), go(2, 300, 336)), lift(336), ...on(30)]],
  ]) { const { sum: [went], ends } = follow(steps); assert.ok(went >= 90 && went <= 120 && ends.at(-1) === 'drag', `${name}: ${went} ${ends}`); }
});

test('밀렸다 쉬는 손바닥을 두고 끌어도, 뗀 뒤 손바닥이 조금 밀리며 떨어지는 것은 따라가지 않는다', () => {
  const slid = [['down', 2, 300, 0], ...go(2, 300, 340)], pull = [['down', 1, 0, 0], ...go(1, 0, 60), ['up', 1, 60, 0]];
  assert.deepEqual(follow([...slid, ...pull, ...go(2, 340, 365), ['up', 2, 365, 0]]), { sum: [40 + 60, 0], ends: ['drag', ''] }); // 40: 손바닥 혼자 닿아 밀린 것은 손가락과 가를 수 없다
  for (const part of [.7, .9]) { // 먼저 20px 밀린 손바닥이 손가락보다 덜 가며 함께 간다
    const { sum: [went], ends } = follow([['down', 2, 300, 0], ...go(2, 300, 320), ['down', 1, 0, 0], ...Array.from({ length: 50 }, (_, i) => [['move', 1, 2 * i + 2, 0], ['move', 2, 320 + part * (2 * i + 2), 0]]).flat(), ['up', 1, 100, 0]]);
    assert.ok(Math.abs(went - 20 - 100) <= 12 && (part > .8 || ends[0] === 'drag'), `손바닥이 ${part}배로 함께 감: ${went - 20} ${ends}`); // 0.8배가 넘으면 먼저 끌던 손바닥과 가를 수 없다
  }
});

test('조금 끌다가 떼기 직전에 손바닥이 닿아도 끈 것으로 끝난다(돌림판은 이때 저장한다)', () => {
  assert.deepEqual(follow([['down', 1, 0, 0], ...go(1, 0, 10), ['down', 2, 300, 0], ['up', 1, 10, 0], ['up', 2, 300, 0]]), { sum: [10, 0], ends: ['drag', ''] });
});

test('손바닥이 닿아 있어도 다른 손가락으로 누른 것은 누른 것이고, 뒤에 떨어지는 손바닥은 아니다', () => {
  const tap = [['down', 1, 0, 0], ['up', 1, 3, 0]];
  assert.deepEqual(follow([['down', 2, 300, 0], ...tap, ...tap, ['up', 2, 300, 0]]).ends, ['tap', 'tap', '']);
  assert.deepEqual(follow([['down', 2, 300, 0], ['move', 2, 310, 0], ...tap, ['up', 2, 310, 0]]).ends, ['tap', ''], '손바닥이 닿으며 조금 밀린 뒤');
  assert.deepEqual(follow([['down', 2, 300, 0], ...tap, ...go(2, 300, 330), ['up', 2, 330, 0]]), { sum: [0, 0], ends: ['tap', ''] }, '누르고 난 뒤 손바닥이 밀림');
});

test('넘길 것이 없는 화면과 칸에서만 화면 밀기를 끈다. 글이 길어져 넘치면 다시 넘길 수 있다', () => {
  const real = [globalThis.ResizeObserver, globalThis.document], watching = [], stop = new AbortController();
  globalThis.ResizeObserver = class { constructor(run) { Object.assign(this, { run, on: new Set() }); watching.push(this); } observe(box) { this.on.add(box); } disconnect() { this.on.clear(); } };
  const box = (inner, ...children) => ({ style: {}, clientHeight: 500, scrollHeight: inner, children, querySelectorAll: () => children });
  const words = box(300), tools = box(480, words), zone = box(500), screen = box(900, tools, zone); // screen: 넘친 그림은 가려질 뿐 넘겨지지 않는다. 화면을 넘기는 것은 문서다
  globalThis.document = { scrollingElement: { clientHeight: 800, scrollHeight: 800 } };
  const look = resized => { watching.filter(w => w.on.has(resized)).forEach(w => w.run()); return [screen, tools, zone].map(b => b.style.touchAction); };
  try {
    touch.holdStill(screen, stop.signal);
    assert.deepEqual(look(screen), ['pinch-zoom', 'pinch-zoom', 'pinch-zoom']);
    tools.scrollHeight = 540; assert.deepEqual(look(words), ['pinch-zoom', '', 'pinch-zoom'], '도구 상자의 글이 길어졌다');
    document.scrollingElement.scrollHeight = 1200; assert.deepEqual(look(screen), ['', '', 'pinch-zoom'], '작은 화면이라 화면째 넘긴다');
    stop.abort(); assert.equal(watching.every(w => !w.on.size), true, '화면을 떠나면 그만 본다');
  } finally { [globalThis.ResizeObserver, globalThis.document] = real; }
  assert.match(readFileSync(new URL('../src/application.js', import.meta.url), 'utf8'), /\(learning \|\| map \|\| scene === 'core'\)\) holdStill\(/, '끌기가 있는 활동·지도·중앙 코어에서 부른다');
});
