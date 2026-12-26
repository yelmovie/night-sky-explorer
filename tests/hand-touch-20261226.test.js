// 태블릿을 가로로 놓고 서툰 손으로 눌러도 되는 것(12-26 손 조작 점검). 화면 요소는 시험에 필요한 만큼만 흉내 낸다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { mountMapEncounters } from '../src/map-encounters.js';
import { nearestSlot } from '../src/touch-drag.js';
register('data:text/javascript,' + encodeURIComponent('export const load = (url, context, next) => url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);')); // 화면 코드가 부르는 스타일 파일은 건너뛴다
const { orbitPoint } = await import('../src/space-stages.js');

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
