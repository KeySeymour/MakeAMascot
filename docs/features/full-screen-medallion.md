# Feature: Full-screen medallion

While an app is full screen on the main display, the graffiti artist disappears and a "MaM" graffiti medallion sprays on in the bottom-right corner. Leaving full screen fades it out and the artist walks on from where he was.

## Behavior

- About 120 px wide in a 140 px window, 16 px from the screen's corner. The extra room is for drips and splatter.
- Clicks pass straight through it.
- Split View counts as full screen. A maximized window does not.
- Stays put when the menu bar or Dock is briefly revealed by pointing at a screen edge.
- Going full screen during a drag ends the drag.
- With macOS's Reduce Motion setting on, it appears without the spray effect.

## Where it lives

- `platform/mac/fullscreen.js`: detects full screen.
- `platform/mac/overlay.js`: lets overlay windows appear over full-screen apps.
- `medallion.js` and `corner.js`: the medallion's window and position.
- `medallion.html`: the artwork (original SVG) and its animation.
- `main.js`: `setFullScreen` swaps the two.
- `tests/fullscreen.test.js`: detection and position tests.

See [ADR 0004](../adr/0004-detect-full-screen.md).

## Known limits

- Only the main display is watched.
- The swap follows the macOS space animation, so it can take about a second.
- A game that covers the screen without using macOS full screen may not be detected.

## Manual checks

Run `npm start`, make an app full screen, and confirm: the medallion appears bottom right, clicks beneath it work, and the artist returns on the Dock afterwards. Repeat with a video and with Split View.
