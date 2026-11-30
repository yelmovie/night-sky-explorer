import test from 'node:test';
import assert from 'node:assert/strict';
import { planets } from '../src/data.js';
import { planetSpots, spotsLeft } from '../src/planet-spots.js';
import { freshState } from '../src/state.js';
import { getLearningGuide } from '../src/progression.js';

test('모든 행성에 그림 안 좌표와 설명을 가진 관찰 지점이 세 곳 있다', () => {
  for (const planet of planets) {
    const spots = planetSpots[planet.id];
    assert.equal(spots.length, 3, planet.id);
    for (const spot of spots) {
      assert.ok(spot.title && spot.text.length > 10, planet.id);
      assert.ok(spot.at ? spot.at.length === 3 : spot.u >= 0 && spot.u <= 1 && spot.v >= 0 && spot.v <= 1, planet.id);
    }
  }
});

test('입체 모형에서는 관찰 지점을 다 찾은 뒤에 특징 고르기로 안내한다', () => {
  const s = freshState();
  s.scene = 's3a';
  const id = s.drafts.planets.selected;
  assert.equal(getLearningGuide(s, { three: true, spots: {} }).target, '#planet-viewer');
  assert.equal(spotsLeft(id, [0, 1, 2]), 0);
  assert.equal(getLearningGuide(s, { three: true, spots: { [id]: [0, 1, 2] } }).target, '#planet-feature');
});
