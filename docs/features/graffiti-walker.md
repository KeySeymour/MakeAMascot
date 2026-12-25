# Feature: Graffiti walker

The mascot is a pixel-art graffiti artist in a purple hoodie who walks along the top edge of the macOS Dock. It replaces the earlier cowboy drawing.

## Behavior

- About 88 px tall. Walks at 45 px/s between the estimated ends of the Dock, and turns to face the viewer briefly at each end.
- Now and then stands idle (1.5 to 3 seconds) or sits on the Dock's edge with legs dangling over it (2 to 4 seconds).
- Click: shakes the can and sprays a burst of paint for 1.6 seconds, then walks on.
- Drag: walking pauses. On drop, the artist snaps back to the Dock line at the dropped x, or to the nearest end if dropped past the Dock.
- Follows the Dock line within about half a second when the reported work area changes, and within about five seconds when Dock icons are added, removed or resized.
- Hides while an app is full screen and is replaced by the [MaM medallion](full-screen-medallion.md).
- Only the character above the ground line can be grabbed. Clicks beside or below it reach the desktop and the Dock.

## Where it lives

- `walker.js`: movement and state logic. No Electron imports.
- `sprite.js`: draws every animation frame as a grid of colors. No DOM or Electron use.
- `platform/mac/dock.js`: reads Dock settings and estimates the Dock's ends.
- `main.js`: runs the timers, moves the window, sends state to the renderer.
- `preload.js`: `window.mascot.onState` receives `{ state, dir }`.
- `sprite-player.js`: plays the frames on a canvas.
- `index.html`: the mascot's page; handles the pointer.
- `tests/`: run with `npm test`.

See the [sprite states spec](../spec/sprite-states.md), [ADR 0001](../adr/0001-dock-edge-walker.md), [ADR 0002](../adr/0002-pixel-art-in-code.md) and [ADR 0003](../adr/0003-estimate-dock-width.md).

## Known limits

- The Dock's width is an estimate. Adjust `TILE_PITCH` in `platform/mac/dock.js` if he stops short of the ends or passes them.
- Running apps that are not pinned are not counted, so he may stop a little short.
- A Dock on the left or right, or a hidden Dock, puts the walk along the full bottom edge of the screen. Dangling legs are then cut off.
- Only the primary display is used.

## Manual checks

Run `npm start`, then confirm: shoes rest on the Dock, he turns just inside both ends of it, clicks on Dock icons under a seated artist work, dragging works across displays, and resizing or hiding the Dock moves the walk line.
