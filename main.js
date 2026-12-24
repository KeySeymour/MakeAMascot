const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { applyMacOverlaySettings } = require('./platform/mac/overlay');

const SPRITE_SIZE = 160;
let win = null;
let dragTimer = null;
let dragOffset = null;

function createMascotWindow() {
  const { workArea } = screen.getPrimaryDisplay();

  win = new BrowserWindow({
    width: SPRITE_SIZE,
    height: SPRITE_SIZE,
    x: workArea.x + workArea.width - SPRITE_SIZE - 40,
    y: workArea.y + workArea.height - SPRITE_SIZE - 40,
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
// moves faster than the window can keep up, and across monitors.
ipcMain.on('mascot:drag-start', () => {
  if (!win) return;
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

ipcMain.on('mascot:drag-end', () => {
  clearInterval(dragTimer);
  dragTimer = null;
  dragOffset = null;
});

ipcMain.on('mascot:clicked', () => {
  // Milestone 1: just log. Later this is where chat, reminders and check-ins hook in.
  console.log('mascot clicked');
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
