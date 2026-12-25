# Feature: Full-screen medallion

While an app is full screen on the main display, the graffiti artist disappears and a "MaM" graffiti medallion sprays on in the bottom-right corner. Clicking it opens it like a pair of doors, and the artist climbs out and stands in its place. Leaving full screen fades everything out, and the artist walks on along the Dock from where he was.

## Behavior

- About 60 px wide, with 70 px artwork placed 16 px from the screen's corner. The window is 120 px, to fit the standing artist.
- Click the medallion: the two Ms slide together over the "a" and become a single M, which cracks down the middle. The halves swing open, and the artist crawls out head first and stands up. This takes about three and a half seconds, and extra clicks are ignored meanwhile.
- Click the standing artist: he sprays paint. He does not walk and cannot be dragged here.
- He stays until full screen ends. The next full screen starts with the closed medallion.
- The medallion and the standing artist catch clicks, so anything directly beneath them cannot be clicked. The space around them, and the whole window during the opening, lets clicks through.
- Split View counts as full screen. A maximized window does not.
- Stays put when the menu bar or Dock is briefly revealed by pointing at a screen edge.
- Going full screen during a drag ends the drag.
- With macOS's Reduce Motion setting on, it appears without the spray effect, and a click goes straight to the standing artist.

## Where it lives

- `platform/mac/fullscreen.js`: detects full screen.
- `platform/mac/overlay.js`: lets overlay windows appear over full-screen apps.
- `medallion.js` and `corner.js`: the medallion's window and position.
- `medallion-scene.js`: the order and length of the steps.
- `medallion.html`: the artwork (original SVG), and how each step looks.
- `sprite.js` and `sprite-player.js`: the artist's frames, and the code that plays them on both pages.
- `main.js`: `setFullScreen` swaps the two.
- `tests/fullscreen.test.js` and `tests/medallion.test.js`: detection, position and step tests.
- See the [steps spec](../spec/medallion-steps.md).

See [ADR 0004](../adr/0004-detect-full-screen.md).

## Known limits

- Only the main display is watched.
- The swap follows the macOS space animation, so it can take about a second.
- A game that covers the screen without using macOS full screen may not be detected.

## Manual checks

Run `npm start`, make an app full screen, and confirm: the medallion appears bottom right, clicking it opens it without the app losing focus or leaving full screen, clicks beside it reach the app, and the artist returns on the Dock afterwards. Repeat with a video and with Split View.
