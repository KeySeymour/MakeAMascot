const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SIZE, GROUND, ANIMATIONS } = require('../sprite');
const walker = require('../walker');

const lowestRow = (frame) => frame.findLastIndex((row) => row.some(Boolean));

test('every walker state and medallion step has an animation', () => {
  assert.deepEqual(Object.keys(ANIMATIONS).sort(), ['crawl', 'idle', 'rise', 'sit', 'spray', 'turn', 'walk']);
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
  for (const name of ['walk', 'idle', 'turn', 'spray', 'rise']) {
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

test('window size, art size, grab area and foot offset agree', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const windowSize = Number(read('main.js').match(/SPRITE_SIZE = (\d+)/)[1]);
  const box = (id) => {
    const css = read('index.html').match(new RegExp(`#${id} \\{([^}]*)\\}`))[1];
    const px = (prop) => Number(css.match(new RegExp(`\\b${prop}: ([\\d.]+)px`))[1]);
    return { left: px('left'), top: px('top'), width: px('width'), height: px('height') };
  };
  const art = box('art');
  const grab = box('sprite');
  const ground = art.top + GROUND * (art.height / SIZE);
  assert.equal(windowSize - ground, walker.FOOT_INSET);
  assert.equal(grab.top + grab.height, ground);
  assert.equal(art.left * 2 + art.width, windowSize); // centered, so turning does not shift him
});

test('walking speed matches the stride, so feet do not slide', () => {
  // One cycle covers two 10-cell steps at 2.25px per cell.
  const { frames, frameMs } = ANIMATIONS.walk;
  const pxPerSec = (2 * 10 * 2.25) / ((frames.length * frameMs) / 1000);
  assert.equal(pxPerSec, walker.WALK_SPEED);
});
