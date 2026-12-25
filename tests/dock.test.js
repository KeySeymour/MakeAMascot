const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateDockSpan } = require('../platform/mac/dock');

const display = { x: 0, y: 0, width: 1440, height: 900 };
const settings = { tileSize: 40, apps: 10, recents: 3, others: 1 };
const width = (s, d = display) => {
  const span = estimateDockSpan(s, d);
  return span.right - span.left;
};

test('the span is centered on the display, including one with an offset', () => {
  for (const d of [display, { ...display, x: -1440 }]) {
    const span = estimateDockSpan(settings, d);
    assert.equal((span.left + span.right) / 2, d.x + 720);
  }
});

test('the span grows with icon size and item count', () => {
  assert.ok(width({ ...settings, tileSize: 60 }) > width(settings));
  assert.ok(width({ ...settings, apps: 12 }) > width(settings));
});

test('recents count unless they are switched off', () => {
  assert.ok(width({ ...settings, showRecents: false }) < width(settings));
  assert.equal(width({ ...settings, showRecents: true }), width(settings));
});

test('the span never exceeds the display', () => {
  assert.equal(width({ ...settings, apps: 200 }), display.width);
});

test('a missing icon size falls back to the default', () => {
  assert.ok(width({ ...settings, tileSize: undefined }) > 0);
});

test('there is no span without a visible bottom Dock or readable settings', () => {
  assert.equal(estimateDockSpan(null, display), null);
  assert.equal(estimateDockSpan({ ...settings, autohide: true }, display), null);
  assert.equal(estimateDockSpan({ ...settings, orientation: 'left' }, display), null);
  assert.ok(estimateDockSpan({ ...settings, orientation: 'bottom' }, display));
});
