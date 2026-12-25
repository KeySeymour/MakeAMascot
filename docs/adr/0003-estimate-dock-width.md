# ADR 0003: Estimate the Dock's width from its settings

- Status: accepted
- Date: 2026-12-24

## Context

The mascot walked the full screen width and went past the ends of the Dock. macOS and Electron report the Dock's height through the work area, but not its width.

## Decision

`platform/mac/dock.js` reads the icon size and item counts from the Dock's settings through `osascript`, every five seconds. It reads counts only, not the names of items. Width is items x icon size x 1.1, plus dividers, centered on the display.

The estimate leans short, because stopping early looks better than walking on air.

## Alternatives considered

- **Accessibility API.** Exact, but needs the user to grant Accessibility permission. Reconsider if the estimate is not close enough.
- **Fixed left and right limits.** Simple, but wrong as soon as the Dock changes.

## Consequences

- No permission prompt.
- The 1.1 spacing factor has not been measured against a real Dock and may need tuning.
- If the settings cannot be read, the last good reading is kept. Without any reading, the walk covers the whole work area.
