# ADR 0004: Detect full screen from the on-screen window list

- Status: accepted
- Date: 2026-12-24

## Context

The medallion must appear when another app goes full screen. In testing, Electron's `workArea` did not change when that happened. The existing overlay also turned out to be hidden over full-screen apps, although the README says it stays visible.

## Decision

- When macOS announces a space change, read the on-screen window list through `osascript`, and again one second later. A five-second poll is a safety net.
- Full screen means the app's windows together fill the display's height, and Finder's desktop icon layer is absent. Chrome builds its full-screen view from stacked windows, so no single window is expected to fill the height.
- The menu bar (layer 24) or the Dock (layer 20) may be showing, because pointing at an edge reveals them, but not both.
- Only window layers and sizes are read. No extra macOS permission is needed.
- Register as an accessory app before creating windows, instead of hiding the Dock icon afterwards. Only then does macOS show the overlay over full-screen apps.

## Alternatives considered

- **`workArea` changes.** Does not work for other apps.
- **Accessibility API.** Needs the user to grant permission.
- **A native module.** Faster, but adds a compiler step to installation.
- **Polling every second.** Starts a process each second for something that rarely changes.

## Consequences

- The layer numbers are long-standing macOS conventions, but a future release could change them.
- Windows must be positioned after they are shown. On showing, macOS moves them clear of the Dock.
