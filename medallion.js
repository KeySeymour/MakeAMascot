// The "MaM" medallion: a window in the bottom-right corner, shown during full screen. Clicking the
// medallion opens it and the artist climbs out (see medallion-scene.js).
const { BrowserWindow, screen } = require('electron');
const path = require('path');
const { applyMacOverlaySettings } = require('./platform/mac/overlay');
const { cornerPosition } = require('./corner');

const SIZE = 120; // room for the standing artist; medallion.html places the 70px artwork inside
const MARGIN = 0; // the page keeps its own distance from the screen edges
const FADE_MS = 400; // matches the fade in medallion.html

function createMedallion() {
  const win = new BrowserWindow({
    width: SIZE,
    height: SIZE,
    show: false,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    focusable: false,
    type: 'panel', // clicking it does not take focus from the full-screen app
    acceptFirstMouse: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  // Click-through except over the medallion or the artist; the page says when (mascot:set-capture).
  const ignoreMouse = () => win.setIgnoreMouseEvents(true, { forward: true });
  ignoreMouse();
  applyMacOverlaySettings(win);

  let visible = false;
  let hideTimer = null;
  const send = () => win.webContents.send('medallion:visible', visible);
  win.webContents.on('did-finish-load', send);
  win.loadFile(path.join(__dirname, 'medallion.html'));

  return {
    show() {
      clearTimeout(hideTimer);
      visible = true;
      const { x, y } = cornerPosition(screen.getPrimaryDisplay().bounds, SIZE, MARGIN);
      win.showInactive();
      win.setPosition(x, y); // after showing: macOS moves a window clear of the Dock when it appears
      send();
    },
    hide() {
      clearTimeout(hideTimer);
      visible = false;
      ignoreMouse();
      send();
      hideTimer = setTimeout(() => win.hide(), FADE_MS);
    },
    destroy() {
      clearTimeout(hideTimer);
      if (!win.isDestroyed()) win.destroy();
    },
  };
}

module.exports = { createMedallion };
