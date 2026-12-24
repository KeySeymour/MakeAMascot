// macOS-specific overlay behavior. Keep Windows variants in platform/windows/ later.
const { app } = require('electron');

function applyMacOverlaySettings(win) {
  // Float above normal windows, including the menu bar level.
  win.setAlwaysOnTop(true, 'screen-saver');

  // Show on every Space and above full-screen apps.
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });

  // No Dock icon for the overlay. Remove this line if you want the Dock icon while developing.
  if (app.dock) app.dock.hide();
}

module.exports = { applyMacOverlaySettings };
