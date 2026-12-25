// Estimates how much of the screen the macOS Dock spans. macOS has no public API for the Dock's
// width, and measuring it needs Accessibility permission, so this works from the Dock's settings.
const { execFile } = require('child_process');

const TILE_PITCH = 1.1; // width of one Dock slot, as a multiple of the icon size
const DIVIDER_PX = 12;
const FIXED_ITEMS = 2; // Finder and Trash are always there but not in the settings
const DEFAULT_TILE_SIZE = 48;

// Runs in osascript. Reads counts and sizes only, never the names of Dock items.
const READ_SCRIPT = `
  ObjC.import('Foundation');
  const d = $.NSUserDefaults.standardUserDefaults.persistentDomainForName('com.apple.dock');
  const get = (key) => ObjC.unwrap(d.objectForKey(key));
  const count = (key) => (get(key) || []).length;
  JSON.stringify({
    tileSize: get('tilesize'),
    orientation: get('orientation'),
    autohide: get('autohide'),
    showRecents: get('show-recents'),
    apps: count('persistent-apps'),
    recents: count('recent-apps'),
    others: count('persistent-others'),
  });
`;

// Resolves to the settings above, or null if they cannot be read.
function readDockSettings() {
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

// Returns the Dock's { left, right } edges in screen pixels, or null when there is no visible
// bottom Dock to stay on. Leans short: unpinned running apps are not counted.
function estimateDockSpan(settings, displayBounds) {
  if (!settings || settings.autohide) return null;
  if (settings.orientation && settings.orientation !== 'bottom') return null;

  const recents = settings.showRecents === false ? 0 : settings.recents;
  const items = FIXED_ITEMS + settings.apps + recents + settings.others;
  const dividers = recents > 0 ? 2 : 1;
  const tile = settings.tileSize || DEFAULT_TILE_SIZE;
  const width = Math.min(items * tile * TILE_PITCH + dividers * DIVIDER_PX, displayBounds.width);

  const center = displayBounds.x + displayBounds.width / 2;
  return { left: center - width / 2, right: center + width / 2 };
}

module.exports = { readDockSettings, estimateDockSpan };
