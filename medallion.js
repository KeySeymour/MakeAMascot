// The "MaM" medallion: a click-through window in the bottom-right corner, shown during full screen.
const { BrowserWindow, screen } = require('electron');
const path = require('path');
const { applyMacOverlaySettings } = require('./platform/mac/overlay');
const { cornerPosition } = require('./corner');

const SIZE = 140; // the medallion itself is about 120px; the rest is room for drips and splatter
const MARGIN = 16;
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
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.setIgnoreMouseEvents(true);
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
