const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { prepareMacOverlayApp, applyMacOverlaySettings } = require('./platform/mac/overlay');
const { readDockSettings, estimateDockSpan } = require('./platform/mac/dock');
const { watchFullScreen } = require('./platform/mac/fullscreen');
const { createMedallion } = require('./medallion');
const walker = require('./walker');

const SPRITE_SIZE = 120;
const WALK_TICK_MS = 16;
const BOUNDS_CHECK_MS = 500; // how often to look for a moved, resized or hidden Dock
const DOCK_READ_MS = 5000; // how often to re-read the Dock's settings for its width
let win = null;
let dragTimer = null;
let dragOffset = null;
let walkTimer = null;
let walk = null; // walker state, see walker.js
let lastSentState = null;
let dockSettings = null; // see platform/mac/dock.js
let dockTimer = null;
let medallion = null; // stands in for the mascot while an app is full screen
let fullScreen = false;
let stopWatching = null;

function currentBounds() {
  const { bounds, workArea } = screen.getPrimaryDisplay();
  return walker.walkBounds(workArea, SPRITE_SIZE, estimateDockSpan(dockSettings, bounds));
}

async function refreshDockSettings() {
  // Keep the last good reading if this one fails.
  dockSettings = (await readDockSettings()) || dockSettings;
}

function createMascotWindow() {
  const bounds = currentBounds();
  lastSentState = null;

  win = new BrowserWindow({
    width: SPRITE_SIZE,
    height: SPRITE_SIZE,
    x: Math.round(bounds.minX) + Math.round((bounds.maxX - bounds.minX) * 0.85),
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

  dockTimer = setInterval(refreshDockSettings, DOCK_READ_MS);

  fullScreen = false;
  medallion = createMedallion();
  stopWatching = watchFullScreen(() => screen.getPrimaryDisplay().bounds, setFullScreen);

  // Stop all timers so none touches a destroyed window.
  win.on('closed', () => {
    pauseWalking();
    clearInterval(dockTimer);
    stopDragging();
    stopWatching();
    medallion.destroy();
    medallion = null;
    walk = null;
    win = null;
  });
}

// Full screen: swap the mascot for the medallion, and back again.
function setFullScreen(on) {
  fullScreen = on;
  if (on) {
    pauseWalking();
    stopDragging();
    win.setIgnoreMouseEvents(true, { forward: true });
    win.hide();
    medallion.show();
  } else {
    medallion.hide();
    win.showInactive();
    if (walk) returnToDock(); // after showing: macOS moves a window clear of the Dock when it appears
  }
}

// Walking: a timer moves the window along the Dock's top edge and tells the renderer its state.
function startWalking(bounds) {
  const [wx] = win.getPosition();
  walk = walker.createWalker(bounds, wx);
  win.setPosition(Math.round(walk.x), bounds.y);
  if (!fullScreen) resumeWalkTimer();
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

// Put the mascot on the Dock line at its current x and carry on walking.
function returnToDock() {
  const [wx] = win.getPosition();
  walk = walker.reanchor(walk || walker.createWalker(currentBounds(), wx), currentBounds(), wx);
  win.setPosition(Math.round(walk.x), walk.bounds.y);
  lastSentState = null;
  sendStateIfChanged();
  resumeWalkTimer();
}

function stopDragging() {
  clearInterval(dragTimer);
  dragTimer = null;
  dragOffset = null;
}

function pauseWalking() {
  clearInterval(walkTimer);
  walkTimer = null;
}

// Renderer asks to capture or release mouse events (hover over the sprite).
// Both the mascot and the medallion send this, so act on whichever window asked.
ipcMain.on('mascot:set-capture', (event, capture) => {
  const sender = BrowserWindow.fromWebContents(event.sender);
  if (!sender) return;
  if (capture) {
    sender.setIgnoreMouseEvents(false);
  } else {
    sender.setIgnoreMouseEvents(true, { forward: true });
  }
});

// Drag: keep the window glued to the cursor while the mouse is held down.
// Using the global cursor position means the sprite follows the pointer even when it
// moves faster than the window can keep up, and across monitors. Walking pauses during a drag.
ipcMain.on('mascot:drag-start', () => {
  if (!win || fullScreen) return;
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
  stopDragging();
  if (win && !fullScreen) returnToDock();
});

ipcMain.on('mascot:clicked', () => {
  // Later this is where chat, reminders and check-ins hook in.
  console.log('mascot clicked');
  if (walk) walk = walker.spray(walk);
});

prepareMacOverlayApp();

app.whenReady().then(async () => {
  await refreshDockSettings();
  createMascotWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMascotWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
