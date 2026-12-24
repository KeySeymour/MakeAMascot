# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Install dependencies: `npm install` (Electron is the only devDependency)
- Run the app: `npm start` (runs `electron .`)
- No build, lint, or test scripts exist yet. Don't invent them; add them to `package.json` first if asked.
- Quit: the app has no Dock icon or menu, so stop it with Ctrl+C in the terminal that launched it.

Requires Node.js 20+ and Xcode Command Line Tools (macOS).

## Architecture

Electron app, milestone 1: a transparent, frameless, always-on-top mascot window. Plain JavaScript, no bundler, no TypeScript.

The three-process split matters for any change:

- **Main process (`main.js`)** owns the `BrowserWindow`, moves it, and toggles mouse pass-through. Drag works by a 16 ms `setInterval` that sets the window position from `screen.getCursorScreenPoint()`, so the sprite follows the cursor across displays.
- **Preload (`preload.js`)** is the only bridge. It exposes `window.mascot` via `contextBridge` (`setCapture`, `dragStart`, `dragEnd`, `clicked`), each forwarding to an `ipcRenderer.send` channel. The renderer has `contextIsolation: true` and `nodeIntegration: false`, so new renderer-to-main capabilities must go through this file and a matching `ipcMain.on` handler in `main.js`.
- **Renderer (`index.html`)** holds the SVG sprite and its pointer logic. Its inline script is the only place that decides click vs. drag.

Click-through depends on a handshake between these three files. The window starts with `setIgnoreMouseEvents(true, { forward: true })`, so the desktop below is clickable. The renderer calls `setCapture(true)` on `pointerenter` and `setCapture(false)` on `pointerleave`. A drag keeps capture on until `pointerup`, and `pointercancel` always releases it. Changing one side without the others breaks click-through or leaves the sprite stuck in capture mode.

Click vs. drag is decided in the renderer: `pointerdown` starts a drag, and `pointerup` without any `pointermove` in between counts as a click (bounce animation plus `mascot:clicked`). Keep that rule in mind when adding gestures.

`platform/mac/overlay.js` holds macOS-only window behavior (screen-saver level, all Spaces, full-screen visibility, hiding the Dock icon). It is called from `main.js` after window creation. Put Windows variants in `platform/windows/` rather than branching inside this file.

## Notes

- `README.md` lists the manual test checklist (click-through, click, drag, Spaces, full screen) and the next milestones: a menu-bar item with Quit and show/hide, then a chat panel and agent core. There is no automated test suite, so verify behavior by running the app.
- Window and drag behavior is untestable in a headless environment; verify it by running `npm start` on macOS.

Execute instruction using TEAM.md as scope