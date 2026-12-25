# Postmortem: Medallion did not appear in full-screen Chrome

- Date: 2026-12-24
- Impact: with Chrome full screen, the artist walked across the page and the medallion never appeared.

## Cause

Detection looked for one app window reaching from the top of the display to the bottom. Chrome uses separate stacked windows for its tabs, toolbar and page, so none qualified. The same sprint made the artist visible over full-screen apps, so a missed detection left him walking over the page.

## Why it was missed

The app was only checked against a plain test window, and the unit tests used the same single-window layout.

## Fix

- The app's windows are now checked together, not one by one.
- The absence of Finder's desktop icon layer is used as an extra sign of a full-screen space.
- Tests use window layouts recorded from real Chrome.

## Lesson

Check features that react to other apps against the apps people really use.
