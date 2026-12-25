import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coreClaims, currentClaim, claimHint, evidenceCard, claimMarkup } from '../src/core-claims.js';
import { chapters } from '../src/data.js';
import { npc } from '../src/quest.js';
import { voiceLines } from '../src/voice-lines.js';
import { completedState } from '../scripts/shot-fixture.mjs';

test('코어의 틀린 말은 세 개를 넘지 않고, 저마다 다른 기록 하나로 바로잡는다', () => {
  assert.ok(coreClaims.length <= 3);
  assert.equal(new Set(coreClaims.map(claim => claim.record)).size, coreClaims.length);
  for (const claim of coreClaims) assert.ok(chapters.some(chapter => chapter.id === claim.record));
  assert.ok(coreClaims.some(claim => claim.wrong === '별은 스스로 빛나지 않아.'));
});

test('지금 물을 말은 저장된 연결에서 정해진다: 새 저장은 첫 말부터, 옛 저장(다섯 연결)은 바로 바늘로', () => {
  const all = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };
  assert.equal(currentClaim({ connections: {} }), coreClaims[0]);
  assert.equal(currentClaim({ connections: { [coreClaims[0].record]: coreClaims[0].record } }), coreClaims[1]);
  assert.equal(currentClaim({ connections: all }), undefined);
  // 짝 맞추기가 있던 때의 저장: 1·2·3번만 이어진 채 멈췄다면 남은 말만 묻는다.
  assert.equal(currentClaim({ connections: { 1: 1, 2: 2, 3: 3 } }).record, 4);
});

test('되묻기는 정답을 말하지 않는다: 처음엔 그 기록으로 알 수 없는 까닭, 다음엔 견줄 것', () => {
  for (const claim of coreClaims) for (const { id } of chapters.filter(chapter => chapter.id !== claim.record)) {
    const first = claimHint(claim, id, 1), second = claimHint(claim, id, 2);
    assert.match(first, /알 수 없어요\.$/);
    assert.ok(second.endsWith(claim.look));
    for (const text of [first, second]) {
      assert.ok(!text.includes(claim.right) && !text.includes(chapters[claim.record - 1].record), text);
      assert.ok(text.replace(/\s/g, '').length <= 45, text);
    }
  }
});

test('기록 카드에는 내가 본 값이 들어 있다', () => {
  const s = completedState(5), card = n => evidenceCard(n, s.evidence[n].data);
  assert.match(card(1), /1\.5배/); assert.match(card(1), /2\.2배/);
  assert.match(card(2), /3일째/); assert.match(card(2), /25일째/);
  assert.match(card(3), /jupiter/); assert.match(card(3), /saturn/);
  assert.match(card(4), /그대로/); assert.match(card(4), /어두워짐/);
  assert.equal(card(5).match(/선 3개/g).length, 2);
});

test('옛 기록과 교사 시연(기록 없음)에서도 카드 그림이 나온다', () => {
  assert.match(evidenceCard(1, { photo: { zoom: 2 }, spots: [] }), /2배/);
  assert.match(evidenceCard(5, { lines: [['Caph', 'Schedar']] }), /선 1개/);
  for (const n of [1, 2, 3, 4, 5]) { const html = evidenceCard(n); assert.match(html, /<(svg|img)/); assert.doesNotMatch(html, /undefined|NaN|0개/); }
});

test('화면: 다섯 기록 가운데 고르고, 바로잡기 전에는 맞는 말이 보이지 않는다', () => {
  const s = completedState(5), claim = coreClaims[1], core = { connections: { 2: 2 } };
  const asking = claimMarkup(claim, core, s.evidence, { missed: [5], solved: 0 });
  assert.equal(asking.match(/data-action="proof-\d"/g).length, 5);
  assert.equal(asking.match(/aria-disabled="true"/g).length, 1); // 이미 쓴 2번만. 아니었던 5번은 크게 펴 본 뒤에 다시 고를 수 있다(pass-block-20261226.test.js)
  assert.ok(asking.includes(claim.wrong) && asking.includes(claimHint(claim, 5, 1)));
  assert.ok(!asking.includes(claim.right));
  core.connections[3] = 3;
  const fixed = claimMarkup(claim, core, s.evidence, { missed: [], solved: 3 });
  assert.ok(fixed.indexOf(`<s>${claim.wrong}</s>`) < fixed.indexOf(claim.right)); // 전은 왼쪽, 후는 오른쪽
  assert.match(fixed, /core-screen-fixed/); assert.match(fixed, /data-action="claim-next"/); assert.match(fixed, /class="proof-cards"[^>]* inert>/);
});

test('안내 문장과 실제 할 일이 같다', () => {
  assert.match(npc.report, /틀린 말/); assert.match(npc.report, /기록으로 바로잡아/);
  assert.doesNotMatch(npc.report, /연결해야/);
  assert.equal(voiceLines.find(line => line.id === 'report').text, npc.report);
  const guide = readFileSync(new URL('../src/settingsContent.js', import.meta.url), 'utf8');
  assert.match(guide, /틀린 말 세 개/);
  assert.doesNotMatch(readFileSync(new URL('../src/application.js', import.meta.url), 'utf8'), /기록을 장치에 연결/);
});
