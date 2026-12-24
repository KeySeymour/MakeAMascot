# Feature: Graffiti walker

The mascot is a pixel-art graffiti artist in a purple hoodie who walks along the top edge of the macOS Dock. It replaces the earlier cowboy drawing.

## Behavior

- Walks at 60 px/s and turns to face the viewer briefly at each screen edge.
- Now and then stands idle (1.5 to 3 seconds) or sits on the Dock's edge with legs dangling over it (2 to 4 seconds).
- Click: shakes the can and sprays a burst of paint for 1.6 seconds, then walks on.
- Drag: walking pauses. On drop, the artist snaps back to the Dock line at the dropped x.
- Follows the Dock line within about half a second when the reported work area changes.
- Only the character above the ground line can be grabbed. Clicks beside or below it reach the desktop and the Dock.

## Where it lives

- `walker.js`: movement and state logic. No Electron imports.
- `sprite.js`: draws every animation frame as a grid of colors. No DOM or Electron use.
- `main.js`: runs the timers, moves the window, sends state to the renderer.
- `preload.js`: `window.mascot.onState` receives `{ state, dir }`.
- `index.html`: plays the frames on a canvas and handles the pointer.
- `tests/`: run with `npm test`.

See the [sprite states spec](../spec/sprite-states.md), [ADR 0001](../adr/0001-dock-edge-walker.md) and [ADR 0002](../adr/0002-pixel-art-in-code.md).

## Known limits

- The walk covers the full screen width. Electron does not report how wide the Dock is, so beside a short Dock the artist walks at Dock height with nothing underneath.
- A Dock on the left or right, or a hidden Dock, puts the walk along the bottom of the screen. Dangling legs are then cut off.
- Only the primary display is used.

## Manual checks

Run `npm start`, then confirm: shoes rest on the Dock, clicks on Dock icons under a seated artist work, dragging works across displays, and resizing or hiding the Dock moves the walk line.
