# Spec: Sprite states

Main sends `{ state, dir }` over `mascot:state` whenever either value changes. `dir` is `1` (right) or `-1` (left, mirrored with the `left` class on `#art`).

| State | Starts when | Lasts | Frames |
|-------|-------------|-------|--------|
| `walk` | Default, and after every other state | Until interrupted | 8 at 100 ms |
| `idle` | 10% chance per second of walking | 1500 to 3000 ms | 4 at 350 ms |
| `sit` | 15% chance per second of walking | 2000 to 4000 ms | 8 at 160 ms |
| `turn` | Reaching a screen edge; `dir` flips at the start | 250 ms | 1 |
| `spray` | Click, from any state | 1600 ms | 16 at 100 ms |

## Rules

- x only changes during `walk` or a drag.
- A drop always resumes in `walk`.
- A work-area change moves the walk line without changing the state.
- `spray` frames times frame length must equal `SPRAY_MS` in `walker.js`. A test checks this.

## Geometry

- Window: 160 x 160 px. Art: 52 x 52 grid at 3x, 2 px from the window's top and left.
- Ground line: grid row 40, which is 122 px from the window top. `FOOT_INSET` in `walker.js` is the 38 px left below it, where seated legs dangle.
- Grab area: 64 x 116 px, ending at the ground line.
