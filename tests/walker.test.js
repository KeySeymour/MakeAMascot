const test = require('node:test');
const assert = require('node:assert/strict');
const walker = require('../walker');

const SIZE = 120;
const workArea = { x: 0, y: 25, width: 1440, height: 800 };

// Deterministic random source for tests.
const never = () => 0.999; // never triggers a sit
const always = () => 0; // always triggers a sit when the sit check runs

test('walkBounds puts feet on the Dock line at the bottom of workArea', () => {
  const b = walker.walkBounds(workArea, SIZE);
  assert.equal(b.y, workArea.y + workArea.height - SIZE + walker.FOOT_INSET);
  assert.equal(b.minX, 0);
  assert.equal(b.maxX, 1440 - SIZE);
});

test('walkBounds never produces maxX below minX on a tiny screen', () => {
  const b = walker.walkBounds({ x: 0, y: 0, width: 100, height: 100 }, SIZE);
  assert.equal(b.maxX, b.minX);
});

test('walkBounds respects a non-zero workArea origin (second display)', () => {
  const b = walker.walkBounds({ x: -1920, y: 0, width: 1920, height: 1080 }, SIZE);
  assert.equal(b.minX, -1920);
  assert.equal(b.maxX, -1920 + 1920 - SIZE);
});

test('clampX keeps values inside bounds', () => {
  const b = { minX: 10, maxX: 100 };
  assert.equal(walker.clampX(-5, b), 10);
  assert.equal(walker.clampX(50, b), 50);
  assert.equal(walker.clampX(500, b), 100);
});

test('createWalker clamps the start position', () => {
  const b = walker.walkBounds(workArea, SIZE);
  const w = walker.createWalker(b, 99999, never);
  assert.equal(w.x, b.maxX);
});

test('step moves right at WALK_SPEED when not sitting', () => {
  const b = walker.walkBounds(workArea, SIZE);
  let w = walker.createWalker(b, 500, never);
  w = walker.step(w, 1000);
  assert.equal(w.x, 500 + walker.WALK_SPEED);
  assert.equal(w.dir, 1);
});

test('step reverses at the right edge and at the left edge', () => {
  const b = { minX: 0, maxX: 200, y: 0 };
  let w = walker.createWalker(b, 199, never);
  w = walker.step(w, 1000);
  assert.equal(w.x, 200);
  assert.equal(w.dir, -1);
  assert.equal(w.state, 'turn');

  w = { ...w, x: 1, state: 'walk' };
  w = walker.step(w, 1000);
  assert.equal(w.x, 0);
  assert.equal(w.dir, 1);
});

test('step never leaves bounds even with a huge dt', () => {
  const b = { minX: 0, maxX: 200, y: 0 };
  let w = walker.createWalker(b, 100, never);
  w = walker.step(w, 1e9);
  assert.ok(w.x >= b.minX && w.x <= b.maxX);
});

test('step starts sitting when the random roll says so', () => {
  const b = walker.walkBounds(workArea, SIZE);
  let w = walker.createWalker(b, 500, always);
  w = walker.step(w, 16);
  assert.equal(w.state, 'sit');
  assert.ok(w.remainingMs >= 2000 && w.remainingMs <= 4000);
});

test('sitting holds x still and returns to walking after the timer', () => {
  const b = walker.walkBounds(workArea, SIZE);
  let w = { ...walker.createWalker(b, 500, never), state: 'sit', remainingMs: 100 };
  w = walker.step(w, 50);
  assert.equal(w.state, 'sit');
  assert.equal(w.x, 500);
  w = walker.step(w, 60);
  assert.equal(w.state, 'walk');
});

test('step is pure: the input walker is not mutated', () => {
  const b = walker.walkBounds(workArea, SIZE);
  const before = walker.createWalker(b, 500, never);
  const snapshot = { ...before };
  walker.step(before, 1000);
  assert.deepEqual(before, snapshot);
});

test('reanchor keeps the dropped x and resets to walking', () => {
  const b = walker.walkBounds(workArea, SIZE);
  const w = { ...walker.createWalker(b, 0, never), state: 'sit', remainingMs: 999 };
  const r = walker.reanchor(w, b, 300);
  assert.equal(r.x, 300);
  assert.equal(r.state, 'walk');
  assert.equal(r.remainingMs, 0);
});

test('reanchor clamps a drop that landed off the Dock line horizontally', () => {
  const b = walker.walkBounds(workArea, SIZE);
  const r = walker.reanchor(walker.createWalker(b, 0, never), b, 99999);
  assert.equal(r.x, b.maxX);
});

test('turning at an edge ends in a walk away from that edge', () => {
  const b = { minX: 0, maxX: 200, y: 0 };
  let w = walker.step(walker.createWalker(b, 199, never), 1000);
  w = walker.step(w, walker.TURN_MS);
  assert.equal(w.state, 'walk');
  w = walker.step(w, 100);
  assert.equal(w.state, 'walk');
  assert.ok(w.x < 200);
});

test('idle is chosen when the roll lands just past the sit range, and holds x still', () => {
  const b = walker.walkBounds(workArea, SIZE);
  // Over one second the sit range is [0, 0.15) and the idle range is [0.15, 0.25).
  let w = walker.step(walker.createWalker(b, 500, () => 0.2), 1000);
  assert.equal(w.state, 'idle');
  w = walker.step(w, 100);
  assert.equal(w.state, 'idle');
  assert.equal(w.x, 500);
  assert.equal(walker.step(w, 5000).state, 'walk');
});

test('spray interrupts any state, holds x still, then walks on', () => {
  const b = walker.walkBounds(workArea, SIZE);
  let w = walker.spray({ ...walker.createWalker(b, 500, never), state: 'sit', remainingMs: 999 });
  assert.equal(w.state, 'spray');
  w = walker.step(w, walker.SPRAY_MS - 1);
  assert.equal(w.state, 'spray');
  assert.equal(w.x, 500);
  assert.equal(walker.step(w, 1).state, 'walk');
});

test('rebound follows a Dock change without interrupting the current state', () => {
  const b = walker.walkBounds(workArea, SIZE);
  const w = { ...walker.createWalker(b, 1200, never), state: 'sit', remainingMs: 700 };
  const next = walker.walkBounds({ x: 0, y: 25, width: 1000, height: 760 }, SIZE);
  const r = walker.rebound(w, next);
  assert.equal(r.bounds.y, b.y - 40);
  assert.equal(r.x, next.maxX);
  assert.equal(r.state, 'sit');
  assert.equal(r.remainingMs, 700);
});

test('walkBounds keeps the body between the ends of the Dock', () => {
  const b = walker.walkBounds(workArea, SIZE, { left: 100, right: 1340 });
  assert.equal(b.minX + SIZE / 2 - walker.BODY_HALF, 100);
  assert.equal(b.maxX + SIZE / 2 + walker.BODY_HALF, 1340);
});

test('walkBounds stays on screen when the Dock is as wide as the display', () => {
  const b = walker.walkBounds(workArea, SIZE, { left: 0, right: 1440 });
  assert.equal(b.minX, 0);
  assert.equal(b.maxX, 1440 - SIZE);
});

test('a drop past the end of the Dock snaps back to the nearest end', () => {
  const b = walker.walkBounds(workArea, SIZE, { left: 300, right: 1100 });
  const w = walker.createWalker(b, 600, never);
  assert.equal(walker.reanchor(w, b, 0).x, b.minX);
  assert.equal(walker.reanchor(w, b, 1400).x, b.maxX);
});
