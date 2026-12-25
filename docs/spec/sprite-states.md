# Spec: Sprite states

Main sends `{ state, dir }` over `mascot:state` whenever either value changes. `dir` is `1` (right) or `-1` (left, mirrored with the `left` class on `#art`).

| State | Starts when | Lasts | Frames |
|-------|-------------|-------|--------|
| `walk` | Default, and after every other state | Until interrupted | 8 at 125 ms |
| `idle` | 10% chance per second of walking | 1500 to 3000 ms | 4 at 350 ms |
| `sit` | 15% chance per second of walking | 2000 to 4000 ms | 8 at 160 ms |
| `turn` | Reaching an end of the Dock; `dir` flips at the start | 250 ms | 1 |
| `spray` | Click, from any state | 1600 ms | 16 at 100 ms |

## Rules

- x only changes during `walk` or a drag.
- A drop always resumes in `walk`, between the ends of the Dock.
- Walking speed must match the stride (45 px/s), so feet do not slide. A test checks this.
- Entering full screen cancels a drag and stops the walk. Leaving it resumes in `walk` from the same x.
- A work-area change moves the walk line without changing the state.
- `spray` frames times frame length must equal `SPRAY_MS` in `walker.js`. A test checks this.

## Geometry

- Window: 120 x 120 px. Art: 52 x 52 grid at 2.25x, 1 px from the window's top and 1.5 px from its left.
- Ground line: grid row 40, which is 91 px from the window top. `FOOT_INSET` in `walker.js` is the 29 px left below it, where seated legs dangle.
- Grab area: 48 x 87 px, ending at the ground line.
- Walk ends: the character's center stops `BODY_HALF` (24 px) inside each end of the Dock. With no visible bottom Dock, the walk covers the whole work area.
- A test checks that these sizes agree across `main.js`, `index.html` and `walker.js`.
