const test = require('node:test');
const assert = require('node:assert/strict');
const { SIZE, GROUND, ANIMATIONS } = require('../sprite');
const walker = require('../walker');

const lowestRow = (frame) => frame.findLastIndex((row) => row.some(Boolean));

test('every walker state has an animation', () => {
  assert.deepEqual(Object.keys(ANIMATIONS).sort(), ['idle', 'sit', 'spray', 'turn', 'walk']);
});

test('every frame is a full grid of valid colors', () => {
  for (const [name, { frames }] of Object.entries(ANIMATIONS)) {
    frames.forEach((frame, i) => {
      assert.equal(frame.length, SIZE);
      for (const row of frame) {
        assert.equal(row.length, SIZE);
        for (const c of row) assert.ok(c === null || /^#[0-9a-f]{6}$/.test(c), `${name} ${i}: ${c}`);
      }
    });
  }
});

test('standing frames touch the ground line and only seated legs go well below it', () => {
  for (const name of ['walk', 'idle', 'turn', 'spray']) {
    ANIMATIONS[name].frames.forEach((frame, i) => {
      // Row GROUND itself is the outline under the soles.
      assert.equal(lowestRow(frame), GROUND, `${name} ${i}`);
    });
  }
  for (const frame of ANIMATIONS.sit.frames) {
    assert.ok(lowestRow(frame) > GROUND + 5);
    assert.ok(lowestRow(frame) < SIZE - 1, 'dangling feet are not cut off');
  }
});

test('the spray animation lasts exactly as long as the walker stays in that state', () => {
  const { frames, frameMs } = ANIMATIONS.spray;
  assert.equal(frames.length * frameMs, walker.SPRAY_MS);
});

test('the window offset matches where the art draws the ground line', () => {
  // index.html draws the grid at 3x, 2px from the top of the 160px window.
  assert.equal(160 - (2 + GROUND * 3), walker.FOOT_INSET);
});
