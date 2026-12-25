# ADR 0001: Walk the mascot along the Dock's top edge with a main-process timer

- Status: accepted
- Date: 2026-12-24

## Context

The mascot must walk across the screen on top of the Dock. The window already moves during drag through a 16 ms timer in the main process, and the renderer handles pointer input.

## Decision

- Walking logic lives in a pure module, `walker.js`, that does not import Electron. It is unit-tested with Node's built-in test runner.
- The main process owns movement. It runs a 16 ms timer and calls `setPosition`, the same approach as the drag loop.
- The renderer only shows state. Main sends `{ state, dir }` over `mascot:state`, and the preload exposes it as `window.mascot.onState`.
- The Dock line comes from `screen.getPrimaryDisplay().workArea`. Its bottom edge is the Dock's top edge when the Dock sits at the bottom.

## Alternatives considered

- **Renderer-driven walking.** Would need the renderer to know screen geometry and to move the window through IPC on every frame. Rejected because it adds IPC traffic and splits position logic across processes.
- **Measuring the Dock through native APIs.** Not available cleanly in Electron. `workArea` already excludes the Dock and menu bar.
- **Using `requestAnimationFrame` for the walk.** Not used: the window's renderer frame rate isn't tied to window movement, and the main timer matches the existing drag code.

## Consequences

- Movement is testable without a display.
- Position only changes in one place, which keeps drag and walk consistent.
- The horizontal limits come from [ADR 0003](0003-estimate-dock-width.md).
- The work area is re-read every 500 ms, so the line follows Dock changes.
- Dock position is assumed to be at the bottom. Supporting a side Dock means reading the Dock's side and a vertical walk; that is a later decision.
