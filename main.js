const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { applyMacOverlaySettings } = require('./platform/mac/overlay');
const walker = require('./walker');

const SPRITE_SIZE = 160;
const WALK_TICK_MS = 16;
const BOUNDS_CHECK_MS = 500; // how often to look for a moved, resized or hidden Dock
let win = null;
let dragTimer = null;
let dragOffset = null;
let walkTimer = null;
let walk = null; // walker state, see walker.js
let lastSentState = null;

function currentBounds() {
  return walker.walkBounds(screen.getPrimaryDisplay().workArea, SPRITE_SIZE);
}

function createMascotWindow() {
  const bounds = currentBounds();
  lastSentState = null;

  win = new BrowserWindow({
    width: SPRITE_SIZE,
    height: SPRITE_SIZE,
    x: bounds.minX + Math.round((bounds.maxX - bounds.minX) * 0.85),
    y: bounds.y,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Start click-through; the renderer turns mouse capture on while the cursor is over the sprite.
  win.setIgnoreMouseEvents(true, { forward: true });

  applyMacOverlaySettings(win);

  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => startWalking(currentBounds()));

  // Stop both timers so neither touches a destroyed window.
  win.on('closed', () => {
    pauseWalking();
    clearInterval(dragTimer);
    dragTimer = null;
    dragOffset = null;
    walk = null;
    win = null;
  });
}

// Walking: a timer moves the window along the Dock's top edge and tells the renderer its state.
function startWalking(bounds) {
  const [wx] = win.getPosition();
  walk = walker.createWalker(bounds, wx);
  win.setPosition(Math.round(walk.x), bounds.y);
  resumeWalkTimer();
}

function resumeWalkTimer() {
  clearInterval(walkTimer);
  let last = Date.now();
  let lastBoundsCheck = last;
  walkTimer = setInterval(() => {
    if (!win || !walk) return;
    const now = Date.now();
    walk = walker.step(walk, now - last);
    last = now;
    if (now - lastBoundsCheck >= BOUNDS_CHECK_MS) {
      lastBoundsCheck = now;
      walk = walker.rebound(walk, currentBounds());
    }
    win.setPosition(Math.round(walk.x), walk.bounds.y);
    sendStateIfChanged();
  }, WALK_TICK_MS);
}

function sendStateIfChanged() {
  const next = { state: walk.state, dir: walk.dir };
  if (lastSentState && lastSentState.state === next.state && lastSentState.dir === next.dir) return;
  lastSentState = next;
  win.webContents.send('mascot:state', next);
}

function pauseWalking() {
  clearInterval(walkTimer);
  walkTimer = null;
}

// Renderer asks to capture or release mouse events (hover over the sprite).
ipcMain.on('mascot:set-capture', (_event, capture) => {
  if (!win) return;
  if (capture) {
    win.setIgnoreMouseEvents(false);
  } else {
    win.setIgnoreMouseEvents(true, { forward: true });
  }
});

// Drag: keep the window glued to the cursor while the mouse is held down.
// Using the global cursor position means the sprite follows the pointer even when it
// moves faster than the window can keep up, and across monitors. Walking pauses during a drag.
ipcMain.on('mascot:drag-start', () => {
  if (!win) return;
  pauseWalking();
  const cursor = screen.getCursorScreenPoint();
  const [wx, wy] = win.getPosition();
  dragOffset = { x: cursor.x - wx, y: cursor.y - wy };

  clearInterval(dragTimer);
  dragTimer = setInterval(() => {
    if (!win || !dragOffset) return;
    const p = screen.getCursorScreenPoint();
    win.setPosition(p.x - dragOffset.x, p.y - dragOffset.y);
  }, 16);
});

// On drop, the sprite snaps back onto the Dock line at the dropped x and resumes walking.
ipcMain.on('mascot:drag-end', () => {
  clearInterval(dragTimer);
  dragTimer = null;
  dragOffset = null;
  if (!win) return;
  const [wx] = win.getPosition();
  walk = walker.reanchor(walk || walker.createWalker(currentBounds(), wx), currentBounds(), wx);
  win.setPosition(Math.round(walk.x), walk.bounds.y);
  lastSentState = null;
  sendStateIfChanged();
  resumeWalkTimer();
});

ipcMain.on('mascot:clicked', () => {
  // Later this is where chat, reminders and check-ins hook in.
  console.log('mascot clicked');
  if (walk) walk = walker.spray(walk);
});

app.whenReady().then(() => {
  createMascotWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMascotWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
