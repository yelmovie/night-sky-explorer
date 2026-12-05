import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore } from '../src/state.js';
import { createThemeEffects } from '../src/theme-effects.js';

// 2026-12-06 소리 남은 것: iPad용 GainNode 경로, 오답음(내려가는 두 음), 옛 배경음 저장값 한 번만 옮기기.
test('media volume goes through one GainNode per element once the shared context runs, else el.volume', async () => {
  globalThis.location = { href: 'https://sky.test/play' };
  const doc = new EventTarget(); doc.hidden = false; globalThis.document = doc;
  const sources = []; let contexts = 0;
  const param = value => ({ value, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(v) { this.value = v; } });
  globalThis.AudioContext = class {
    constructor() { contexts++; this.state = 'suspended'; this.currentTime = 1; this.destination = {}; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createMediaElementSource(el) { const node = { el, connect() {} }; sources.push(node); return node; }
    createGain() { return { gain: param(1), context: this, connect() {} }; }
  };
  const { setMediaLevel, mediaLevel } = await import('../src/media-gain.js');
  const media = src => ({ volume: 1, currentSrc: src, getAttribute: () => null, querySelectorAll: () => [] });
  const music = media('/assets/audio/bgm/main-theme.mp3');
  // 입력 전(멈춘 context)에는 소리가 사라지지 않게 연결하지 않고 volume을 쓴다.
  doc.hidden = true; // 처음 만들 때 바로 깨우지 않게
  assert.equal(setMediaLevel(music, .6), 'volume'); assert.equal(music.volume, .6); assert.equal(sources.length, 0);
  // 첫 입력·화면 복귀로 깨어난 뒤에는 같은 요소를 한 번만 연결하고, 크기는 gain이 맡는다.
  doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(setMediaLevel(music, .48), 'gain'); assert.equal(music.volume, 1); assert.equal(mediaLevel(music), .48);
  assert.equal(setMediaLevel(music, .6), 'gain'); assert.equal(sources.length, 1, 'one source node per element');
  // 다른 출처 파일(CORS 없음)은 연결하지 않는다.
  const remote = media('https://cdn.other.test/a.mp3');
  assert.equal(setMediaLevel(remote, .3), 'volume'); assert.equal(remote.volume, .3); assert.equal(sources.length, 1);
  assert.equal(contexts, 1, 'one shared AudioContext');
  delete globalThis.AudioContext; delete globalThis.document; delete globalThis.location;
});

test('the wrong-answer cue is two soft descending triangle notes, unlike the rising success chime', () => {
  const doc = new EventTarget(); doc.hidden = false; globalThis.document = doc;
  const made = [];
  const param = () => { const calls = []; return { calls, setValueAtTime(v) { calls.push(v); }, linearRampToValueAtTime(v, t) { calls.push(['lin', v, t]); }, exponentialRampToValueAtTime(v) { calls.push(v); } }; };
  globalThis.AudioContext = class { constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; } createGain() { return { gain: param(), connect() {}, disconnect() {} }; } createOscillator() { const o = { frequency: param(), connect() {}, disconnect() {}, start() {}, stop() {} }; made.push(o); return o; } resume() { return Promise.resolve(); } close() { return Promise.resolve(); } };
  const fx = createThemeEffects('sky', () => ({ volume: .8 }));
  fx.play('retry');
  assert.equal(made.length, 2);
  assert(made.every(o => o.type === 'triangle'));
  const [first, second] = made.map(o => o.frequency.calls);
  assert(first[0] > second[0], 'second note is lower'); assert(first[1] < first[0] && second[1] < second[0], 'each note bends down');
  made.length = 0; fx.play('success');
  assert.equal(made.length, 3); assert(made[2].frequency.calls[0] > made[0].frequency.calls[0], 'success still rises');
  fx.dispose(); delete globalThis.AudioContext; delete globalThis.document;
});

test('an untouched old default background volume moves once; changed values and later runs stay', () => {
  const old = (bgmVolume, mix) => { const s = freshState(); s.settings.bgmVolume = bgmVolume; if (mix) s.settings.mix = mix; else delete s.settings.mix; return JSON.parse(JSON.stringify(s)); };
  const once = restore(old(25));
  assert.equal(once.settings.bgmVolume, 50); assert.equal(once.settings.mix, 1);
  const twice = restore(JSON.parse(JSON.stringify(once)));
  assert.deepEqual(twice.settings, once.settings, 'second run changes nothing');
  assert.equal(restore(old(70)).settings.bgmVolume, 70, 'a student-chosen value stays');
  // 옮긴 뒤 학생이 직접 25로 내린 값은 다시 옮기지 않는다.
  const chosen = JSON.parse(JSON.stringify(once)); chosen.settings.bgmVolume = 25;
  assert.equal(restore(chosen).settings.bgmVolume, 25);
});
