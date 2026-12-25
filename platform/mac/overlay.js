// macOS-specific overlay behavior. Keep Windows variants in platform/windows/ later.
const { app } = require('electron');

// Call before creating any window. Only an "accessory" app (one with no Dock icon) may show its
// windows over another app's full-screen space, and only windows created afterwards qualify.
function prepareMacOverlayApp() {
  app.setActivationPolicy('accessory');
}

function applyMacOverlaySettings(win) {
  // Float above normal windows, including the menu bar level.
  win.setAlwaysOnTop(true, 'screen-saver');

  // Show on every Space and above full-screen apps.
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
}

module.exports = { prepareMacOverlayApp, applyMacOverlaySettings };
