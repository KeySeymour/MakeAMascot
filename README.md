# MakeAMascot: milestone 1

A transparent, always-on-top desktop mascot. Milestone 1 covers only the overlay:
click-through, click reaction, and dragging across windows and displays.

## Run it on your Mac

1. Install Node.js 20+ (`node -v` to check).
2. Install Xcode Command Line Tools if you don't have them: `xcode-select --install`
3. From this folder:

   ```sh
   npm install
   npm start
   ```

The mascot appears in the bottom-right of your main display.

## Try it

- **Click-through:** click on empty desktop around the mascot. It should pass through to the app below.
- **Click:** a single click bounces the mascot and logs `mascot clicked` in the terminal.
- **Drag:** press and hold the mascot, then move it anywhere, including onto other windows and other displays.
- **Spaces and full screen:** switch Spaces or open a full-screen app. The mascot should stay visible.
- **Quit:** close it from the terminal with Ctrl+C.

## Layout

- `main.js`: window creation, click-through control, drag handling (main process).
- `preload.js`: safe bridge from the page to the main process.
- `index.html`: placeholder sprite, pointer handling, and click animation.
- `platform/mac/overlay.js`: macOS-specific window level, Spaces, and Dock settings.

## Known limits in this milestone

- Plain JavaScript for now. Move to TypeScript once the shape settles.
- The Dock icon is hidden, so Quit is via the terminal (or add a menu-bar item later).
- Drag follows the cursor with a 16 ms timer; it's simple and fine for a prototype.
- Nothing yet reads other windows' positions or talks to a chatbot or scheduler.

## Next steps

1. Confirm the overlay behaves on your Mac (click-through, drag, Spaces, full screen).
2. Add a menu-bar item with Quit and a show/hide toggle.
3. Add the chat panel and the agent core.
