const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { STEPS, createScene } = require('../medallion-scene');
const { SIZE, GROUND, DOORWAY, ANIMATIONS } = require('../sprite');

function record(options) {
  const seen = [];
  return { seen, scene: createScene((name) => seen.push(name), options) };
}

test('a click opens the medallion and the artist ends up standing', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { seen, scene } = record();
  scene.reset();
  t.mock.timers.tick(60000);
  assert.deepEqual(seen, ['badge'], 'nothing happens without a click');
  scene.click();
  for (let i = 0; i < 100; i++) t.mock.timers.tick(100);
  assert.deepEqual(seen, ['badge', 'slam', 'merged', 'crack', 'open', 'crawl', 'rise', 'stand']);
});

test('extra clicks while things are moving are ignored', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { seen, scene } = record();
  scene.reset();
  for (let i = 0; i < 30; i++) {
    scene.click();
    t.mock.timers.tick(100);
  }
  assert.deepEqual(seen, ['badge', 'slam', 'merged', 'crack', 'open', 'crawl', 'rise']);
});

test('clicking the standing artist sprays, then he stands again', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { seen, scene } = record({ skipToStand: true });
  scene.reset();
  scene.click();
  scene.click();
  t.mock.timers.tick(STEPS.spray.ms);
  assert.deepEqual(seen, ['badge', 'stand', 'spray', 'stand'], 'reduced motion skips the opening');
});

test('a reset halfway through returns to the medallion and cancels the rest', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { seen, scene } = record();
  scene.reset();
  scene.click();
  t.mock.timers.tick(STEPS.slam.ms);
  scene.reset();
  t.mock.timers.tick(60000);
  assert.deepEqual(seen, ['badge', 'slam', 'merged', 'badge']);
});

test('every step leads to a real step and names a real animation', () => {
  for (const [name, step] of Object.entries(STEPS)) {
    const target = step.ms ? step.next : step.clickTo;
    assert.ok(STEPS[target], name);
    if (step.sprite) assert.ok(ANIMATIONS[step.sprite], name);
  }
});

test('one-shot sprites last as long as their step', () => {
  for (const name of ['crawl', 'rise', 'spray']) {
    const { frames, frameMs } = ANIMATIONS[STEPS[name].sprite];
    assert.equal(frames.length * frameMs, STEPS[name].ms, name);
  }
});

test('the artist and the medallion fit in the window and share a center line', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const windowSize = Number(read('medallion.js').match(/const SIZE = (\d+)/)[1]);
  const css = (selector) => read('medallion.html').match(new RegExp(`${selector} \\{([^}]*)\\}`))[1];
  const px = (rule, prop) => Number(rule.match(new RegExp(`\\b${prop}: ([\\d.]+)px`))[1]);
  const plate = css('#plate');
  const artist = css('#artist');
  const plateCenter = windowSize - px(plate, 'right') - px(plate, 'width') / 2;
  assert.equal(px(artist, 'left') + px(artist, 'width') / 2, plateCenter);
  assert.ok(px(artist, 'top') + GROUND * (px(artist, 'width') / SIZE) < windowSize);
});

test('the three M outlines have matching corners, so they blend into one shape', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'medallion.html'), 'utf8');
  const corners = ['LEFT_M', 'RIGHT_M', 'MERGED_M'].map((name) => (
    html.match(new RegExp(`const ${name} = \\[([^;]*)\\];`))[1].match(/\[\d+, \d+\]/g).length));
  assert.equal(corners[0], corners[2]);
  assert.equal(corners[1], corners[2]);
});

test('he comes out head first and inside the doorway, then ends up on the ground', () => {
  const { frames } = ANIMATIONS.crawl;
  const cells = (frame) => frame.flatMap((row, y) => row.flatMap((c, x) => (c ? [[x, y]] : [])));
  for (const [x, y] of cells(frames[0])) {
    assert.ok(Math.hypot(x - DOORWAY.x, y - DOORWAY.y) < DOORWAY.radius);
  }
  assert.ok(cells(frames[0]).length < cells(frames[2]).length);
  assert.ok(cells(frames[2]).length < cells(frames.at(-1)).length);
  assert.ok(frames.at(-1)[GROUND].some(Boolean));
});
