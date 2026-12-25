// Detects whether a full-screen app covers a display. Electron's workArea does not change when
// another app goes full screen, so this looks at which system windows are on screen.
const { execFile } = require('child_process');
const { systemPreferences } = require('electron');

const MENU_BAR_LAYER = 24;
const DOCK_LAYER = 20;
const DESKTOP_ICON_LAYER = -2147483603; // Finder's desktop; not part of full-screen spaces
const TOP_GAP_PX = 50; // full-screen windows may start below a camera notch or a revealed menu bar
const SETTLE_MS = 1000; // look again once the space-change animation is over
const SAFETY_POLL_MS = 5000; // catches anything that does not announce a space change

// Runs in osascript. Reads window layers and sizes only, never titles, owners or contents.
const READ_SCRIPT = `
  ObjC.import('CoreGraphics');
  ObjC.import('Foundation');
  const info = $.CGWindowListCopyWindowInfo($.kCGWindowListOptionOnScreenOnly, 0);
  const windows = ObjC.deepUnwrap(ObjC.castRefToObject(info));
  JSON.stringify(windows.map((w) => ({
    layer: w.kCGWindowLayer,
    x: w.kCGWindowBounds.X,
    y: w.kCGWindowBounds.Y,
    width: w.kCGWindowBounds.Width,
    height: w.kCGWindowBounds.Height,
  })));
`;

// Resolves to the on-screen windows, or null if they cannot be read.
function readWindows() {
  return new Promise((resolve) => {
    const args = ['-l', 'JavaScript', '-e', READ_SCRIPT];
    execFile('/usr/bin/osascript', args, { timeout: 2000 }, (err, stdout) => {
      if (err) return resolve(null);
      try {
        resolve(JSON.parse(stdout));
      } catch {
        resolve(null);
      }
    });
  });
}

// True when the windows, taken together, fill the display from top to bottom. Some apps build
// their full-screen view from several stacked windows: Chrome uses one each for tabs, toolbar and page.
function fillsHeight(windows, display) {
  let filledTo = display.y + TOP_GAP_PX;
  for (const w of [...windows].sort((a, b) => a.y - b.y)) {
    if (w.y > filledTo) return false;
    filledTo = Math.max(filledTo, w.y + w.height);
  }
  return filledTo >= display.y + display.height;
}

function isFullScreen(windows, display) {
  const bottom = display.y + display.height;
  const right = display.x + display.width;
  const onDisplay = windows.filter((w) => w.x < right && w.x + w.width > display.x
    && w.y < bottom && w.y + w.height > display.y);
  const has = (layer) => onDisplay.some((w) => w.layer === layer);

  if (has(DESKTOP_ICON_LAYER)) return false;
  // Pointing at a screen edge reveals the menu bar or the Dock over a full-screen app, so one of
  // them may be showing. Both together mean a normal desktop, even with desktop icons turned off.
  if (has(MENU_BAR_LAYER) && has(DOCK_LAYER)) return false;
  return fillsHeight(onDisplay.filter((w) => w.layer === 0), display);
}

// Calls onChange(boolean) whenever full screen starts or ends. Returns a function that stops it.
function watchFullScreen(getDisplayBounds, onChange) {
  let current = false;
  let stopped = false;
  let settleTimer = null;
  let latest = 0;

  async function check() {
    const id = ++latest;
    const windows = await readWindows();
    if (stopped || !windows || id !== latest) return; // a newer check is on its way
    const next = isFullScreen(windows, getDisplayBounds());
    if (next === current) return;
    current = next;
    onChange(next);
  }

  const subscription = systemPreferences.subscribeWorkspaceNotification(
    'NSWorkspaceActiveSpaceDidChangeNotification',
    () => {
      check();
      clearTimeout(settleTimer);
      settleTimer = setTimeout(check, SETTLE_MS);
    },
  );
  const poll = setInterval(check, SAFETY_POLL_MS);
  check();

  return () => {
    stopped = true;
    clearTimeout(settleTimer);
    clearInterval(poll);
    systemPreferences.unsubscribeWorkspaceNotification(subscription);
  };
}

module.exports = { isFullScreen, watchFullScreen };
