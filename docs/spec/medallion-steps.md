# Spec: Medallion steps

The medallion page moves through these steps. `medallion-scene.js` holds the order and timing, and `medallion.html` styles each one through `<body data-step="...">`.

| Step | Lasts | Then | What happens |
|------|-------|------|--------------|
| `badge` | Until clicked | `slam` | Closed medallion |
| `slam` | 550 ms | `merged` | The Ms wind up, squash the "a" and blend into one M |
| `merged` | 350 ms | `crack` | The single M is the only letter left; shake and paint puff |
| `crack` | 300 ms | `open` | A crack runs down the middle of the M |
| `open` | 450 ms | `crawl` | The halves, each with half the M, swing out over a dark doorway |
| `crawl` | 1200 ms | `rise` | The artist crawls out toward the viewer: head, hands, then body |
| `rise` | 600 ms | `stand` | He stands up on the spot, facing the viewer, while the doors fade |
| `stand` | Until clicked | `spray` | Turns side-on; idle breathing, no walking |
| `spray` | 1600 ms | `stand` | Sprays paint |

## Rules

- Clicks only count in `badge` and `stand`.
- Entering full screen always resets to `badge` and cancels any step in progress.
- With Reduce Motion on, a click in `badge` goes straight to `stand`.
- `crawl`, `rise` and `spray` must last exactly as long as their animations in `sprite.js`. A test checks this.
- Both Ms become exactly the same outline. Their corner lists must match in length and order. A test checks the length.
- The artist and the medallion share the same vertical center line. A test checks this.
