# ADR 0002: Draw the pixel art in code

- Status: accepted
- Date: 2026-12-24

## Context

The mascot should look similar to CraftPix's "Free Graffiti Artist" pack. It also needs a pose for sitting on the Dock's edge, and we had not confirmed that the pack includes one.

## Decision

Draw an original character in `sprite.js`. The head, torso, backpack and can are small text grids. Arms and legs are computed per frame. The renderer plays the frames on a canvas.

## Alternatives considered

- **Use the pack's sprite sheets.** The art is more detailed, but it adds third-party files and license terms, and might still need a matching sit pose.
- **Animate an SVG with CSS.** Used for the cowboy. It moves whole shapes smoothly, which does not look like pixel art.

## Consequences

- Colors and poses can be changed in one file, and tests can check every frame.
- Detailed redraws are harder than in a pixel editor. If the art grows much, move to sprite sheets; only `sprite.js` and `play()` in `index.html` would change.
