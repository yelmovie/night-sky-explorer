// 2026-12-27 손바닥을 댄 채 단추 톡, 저절로 골라진 카드·초록 문장 다시 누르기
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as touch from '../src/touch-drag.js';
import { bindMapCameraPointer } from '../src/map-camera.js';
import { patternRegions } from '../src/data.js';
import { composeReflection, keepRight, patternChoices } from '../src/reflection-chips.js';

globalThis.MouseEvent ??= class extends Event { constructor(type, init) { super(type, init); Object.assign(this, { detail: init.detail, clientX: init.clientX, clientY: init.clientY }); } };
function stage(button = true) {
  const doc = new EventTarget(), clicks = [];
  const target = { isConnected: true, closest: css => css.startsWith('button') ? button ? target : null : null, dispatchEvent: event => clicks.push([event.type, event.clientX]) };
  touch.bindPalmTap(doc);
  const fire = (type, at, more = {}) => { const event = new Event(type, { bubbles: true, cancelable: true }); for (const [key, value] of Object.entries({ target, pointerId: 2, isPrimary: false, pointerType: 'touch', clientX: 100, clientY: 100, timeStamp: at, ...more })) Object.defineProperty(event, key, { value }); if (more.handled) event.preventDefault(); doc.dispatchEvent(event); return event; };
  return { fire, clicks };
}

test('손바닥이 먼저 닿아 있어도 단추를 톡 누르면 한 번 눌린다', () => {
  const { fire, clicks } = stage();
  fire('pointerdown', 0); fire('pointerup', 90, { clientX: 112 });
  assert.deepEqual(clicks, [['click', 100]], '12px 밀려도 처음 누른 자리를 누른다');
  assert.equal(fire('click', 120, { isTrusted: true, detail: 1 }).defaultPrevented, true, '브라우저가 뒤늦게 보낸 click은 버린다');
  assert.equal(fire('click', 200, { isTrusted: true, detail: 1 }).defaultPrevented, false, '그다음 click은 그대로');
});

test('누른 것이 아니거나 스스로 처리하는 것은 넘기지 않는다', () => {
  for (const [name, down, up, button] of [
    ['첫 손가락은 브라우저가 누른다', { isPrimary: true }, {}],
    ['공격·방향 단추처럼 누를 때 스스로 처리', { handled: true }, {}],
    ['16px 넘게 밀림', {}, { clientX: 117 }],
    ['1초 넘게 얹힌 손바닥', {}, { timeStamp: 1100 }],
    ['단추가 아닌 그림', {}, {}, false],
  ]) { const { fire, clicks } = stage(button); fire('pointerdown', 0, down); fire('pointerup', 90, up); assert.deepEqual(clicks, [], name); }
  const { fire, clicks } = stage(); fire('pointerdown', 0); fire('pointercancel', 50); fire('pointerup', 90); assert.deepEqual(clicks, [], '끊긴 손가락');
});

test('새로 연 화면에서 초록 문장 하나를 다시 눌러도 적어 둔 문장이 남는다', () => {
  const [a, b, c] = patternRegions.cassiopeia.stars, groups = patternChoices('cassiopeia', [[a, b], [b, c]]), right = Object.fromEntries(groups.map(group => [group.key, group.options.find(option => option.ok).id])), saved = composeReflection(groups, right);
  const picks = keepRight(groups, groups, {}, saved);
  assert.deepEqual(picks, right);
  for (const group of groups) assert.equal(composeReflection(groups, { ...picks, [group.key]: right[group.key] }), saved);
  const source = readFileSync(new URL('../src/learning.js', import.meta.url), 'utf8');
  assert.match(source, /Object\.keys\(store\[key\]\|\|\{\}\)\.length\?store\[key\]:keepRight\(target\.groups,target\.groups,\{\},target\.obj\[target\.key\]\)/);
  assert.match(source, /learningUI\.piece===element\.dataset\.piece&&round\(\)===0\?null/, '「특징 묶기」에서 골라진 카드를 또 눌러도 고른 채');
});

test('지도에 손바닥이 쉬는 동안 표지를 톡 누르면 눌리고, 두 손가락으로 벌린 뒤의 click은 버린다', () => {
  const real = [globalThis.window, globalThis.document];
  Object.assign(globalThis, { window: new EventTarget(), document: new EventTarget() });
  try {
    for (const [spread, counted] of [[0, 1], [40, 0]]) {
      const surface = Object.assign(new EventTarget(), { classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ left: 0, top: 0 }) }); let clicks = 0;
      bindMapCameraPointer(surface, { camera: { x: 0, y: 0, scale: 1, mode: 'follow', world: at => at, zoomAt() {} }, player: () => null, blocked: () => false, onStart() {}, onMove() {}, signal: new AbortController().signal });
      surface.addEventListener('click', event => { if (!event.defaultPrevented) clicks++; });
      const send = (type, pointerId, clientX) => surface.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId, button: 0, detail: 1, clientX, clientY: 200 }));
      send('pointerdown', 1, 100); send('pointerdown', 2, 300); send('pointermove', 2, 304 + spread); send('click', 2, 300);
      assert.equal(clicks, counted, `${spread}px 벌림`);
    }
  } finally { [globalThis.window, globalThis.document] = real; }
});
