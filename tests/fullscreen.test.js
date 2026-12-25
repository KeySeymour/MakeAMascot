const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { isFullScreen } = require('../platform/mac/fullscreen');
const { cornerPosition } = require('../corner');

const display = { x: 0, y: 0, width: 1440, height: 900 };
const win = (layer, x, y, width, height) => ({ layer, x, y, width, height });
const menuBar = win(24, 0, 0, 1440, 24);
const dock = win(20, 0, 0, 1440, 900);
const desktop = win(-2147483603, 0, 0, 1440, 900);
const full = win(0, 0, 0, 1440, 900);

test('an app covering the display with no menu bar or Dock is full screen', () => {
  assert.equal(isFullScreen([full], display), true);
});

test('Split View and a window below a camera notch count as full screen', () => {
  assert.equal(isFullScreen([win(0, 0, 0, 715, 900), win(0, 725, 0, 715, 900)], display), true);
  assert.equal(isFullScreen([win(0, 0, 32, 1440, 868)], display), true);
});

test('a normal or maximized window is not full screen', () => {
  assert.equal(isFullScreen([menuBar, dock, desktop, win(0, 100, 100, 800, 600)], display), false);
  assert.equal(isFullScreen([menuBar, dock, desktop, win(0, 0, 25, 1440, 817)], display), false);
  // Desktop icons turned off.
  assert.equal(isFullScreen([menuBar, dock, win(0, 0, 0, 1440, 900)], display), false);
});

test('a maximized window with a hidden Dock is not full screen', () => {
  assert.equal(isFullScreen([menuBar, desktop, win(0, 0, 25, 1440, 875)], display), false);
});

test('an empty desktop is not full screen, even with the menu bar and Dock hidden', () => {
  assert.equal(isFullScreen([], display), false);
});

test('revealing the menu bar or the Dock over a full-screen app does not end full screen', () => {
  assert.equal(isFullScreen([full, menuBar], display), true);
  assert.equal(isFullScreen([full, dock], display), true);
});

test('a full-screen app on another display is ignored', () => {
  const other = win(0, 1440, 0, 1920, 1080);
  assert.equal(isFullScreen([menuBar, dock, other], display), false);
  assert.equal(isFullScreen([other], display), false);
});

test('the medallion sits in the bottom-right corner, including on an offset display', () => {
  assert.deepEqual(cornerPosition(display, 70, 16), { x: 1354, y: 814 });
  assert.deepEqual(cornerPosition({ ...display, x: -1440, y: 100 }, 70, 16), { x: -86, y: 914 });
});

// Recorded from real Chrome: tab strip, toolbar, a combined top strip, then the page.
const chrome = [win(0, 0, 0, 1440, 41), win(0, 0, 41, 1440, 47), win(0, 0, 0, 1440, 132), win(0, 0, 88, 1440, 812)];

test('Chrome, which stacks several windows, counts as full screen', () => {
  assert.equal(isFullScreen(chrome, display), true);
  assert.equal(isFullScreen([...chrome].reverse(), display), true);
  // With the bookmarks bar showing, the page starts lower.
  assert.equal(isFullScreen([win(0, 0, 0, 1440, 41), win(0, 0, 41, 1440, 81), win(0, 0, 122, 1440, 778)], display), true);
});

test('Chrome stays full screen while the menu bar pushes its windows down', () => {
  const pushed = chrome.map((w) => ({ ...w, y: w.y + 24 }));
  assert.equal(isFullScreen([menuBar, ...pushed], display), true);
});

test('stacked windows with a gap between them are not full screen', () => {
  assert.equal(isFullScreen([win(0, 0, 0, 1440, 100), win(0, 0, 200, 1440, 700)], display), false);
});

test('the medallion artwork is the same size as its window', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const size = read('medallion.js').match(/const SIZE = (\d+)/)[1];
  assert.ok(read('medallion.html').includes(`width: ${size}px; height: ${size}px;`));
});
