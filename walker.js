// Pure walking logic for the mascot. No Electron imports, so it can be unit-tested.
// Coordinates are screen pixels. The walker moves along one horizontal line (the Dock's top edge).

const WALK_SPEED = 45; // px per second; matches the stride in sprite.js so feet do not slide
const SIT_CHANCE_PER_SEC = 0.15; // chance per second of starting to sit while walking
const SIT_MIN_MS = 2000;
const SIT_MAX_MS = 4000;
const IDLE_CHANCE_PER_SEC = 0.1; // chance per second of stopping to stand around
const IDLE_MIN_MS = 1500;
const IDLE_MAX_MS = 3000;
const TURN_MS = 250; // pause facing the viewer while turning at an edge
const SPRAY_MS = 1600; // length of the click reaction; matches the 'spray' frames in sprite.js
// Window pixels below the ground line. Seated legs dangle into this space, over the Dock.
const FOOT_INSET = 29;
const BODY_HALF = 24; // from the character's center to where it must stop short of an edge, in px

// Where the sprite window should sit so its feet rest on the Dock's top edge.
// workArea excludes the Dock and menu bar, so its bottom edge is the Dock's top when the Dock is at the bottom.
// span is the Dock's { left, right } edges. Without one, the walk covers the whole work area.
function walkBounds(workArea, spriteSize, span = null) {
  let minX = workArea.x;
  let maxX = workArea.x + workArea.width - spriteSize;
  if (span) {
    minX = Math.max(minX, span.left + BODY_HALF - spriteSize / 2);
    maxX = Math.min(maxX, span.right - BODY_HALF - spriteSize / 2);
  }
  const y = workArea.y + workArea.height - spriteSize + FOOT_INSET;
  return { minX, maxX: Math.max(minX, maxX), y };
}

// Clamp an x position into the walkable range.
function clampX(x, bounds) {
  return Math.min(Math.max(x, bounds.minX), bounds.maxX);
}

function createWalker(bounds, startX, rand = Math.random) {
  return {
    bounds,
    x: clampX(startX, bounds),
    dir: 1, // 1 = right, -1 = left
    state: 'walk', // 'walk' | 'idle' | 'sit' | 'turn' | 'spray'
    remainingMs: 0, // time left in any state other than 'walk'
    rand,
  };
}

function enter(walker, state, remainingMs) {
  return { ...walker, state, remainingMs };
}

// Advance the walker by dtMs milliseconds. Returns a new walker object (does not mutate input).
function step(walker, dtMs) {
  const w = { ...walker };
  const dt = dtMs / 1000;

  if (w.state !== 'walk') {
    w.remainingMs -= dtMs;
    return w.remainingMs > 0 ? w : enter(w, 'walk', 0);
  }

  // Maybe take a break, at a rate scaled by elapsed time. One roll picks sit, idle or neither.
  const roll = w.rand();
  const sitChance = SIT_CHANCE_PER_SEC * dt;
  if (roll < sitChance) {
    return enter(w, 'sit', SIT_MIN_MS + w.rand() * (SIT_MAX_MS - SIT_MIN_MS));
  }
  if (roll < sitChance + IDLE_CHANCE_PER_SEC * dt) {
    return enter(w, 'idle', IDLE_MIN_MS + w.rand() * (IDLE_MAX_MS - IDLE_MIN_MS));
  }

  let x = w.x + w.dir * WALK_SPEED * dt;
  if (x <= w.bounds.minX && w.dir < 0) {
    return enter({ ...w, x: w.bounds.minX, dir: 1 }, 'turn', TURN_MS);
  }
  if (x >= w.bounds.maxX && w.dir > 0) {
    return enter({ ...w, x: w.bounds.maxX, dir: -1 }, 'turn', TURN_MS);
  }
  w.x = clampX(x, w.bounds);
  return w;
}

// Click reaction: stand still and spray, then walk on.
function spray(walker) {
  return enter(walker, 'spray', SPRAY_MS);
}

// The Dock or display changed: move to the new line without interrupting the current state.
function rebound(walker, bounds) {
  return { ...walker, bounds, x: clampX(walker.x, bounds) };
}

// Re-anchor after a drag: keep the x the user dropped at and snap to the Dock line.
function reanchor(walker, bounds, x) {
  return enter({ ...walker, bounds, x: clampX(x, bounds) }, 'walk', 0);
}

module.exports = {
  WALK_SPEED,
  TURN_MS,
  SPRAY_MS,
  FOOT_INSET,
  BODY_HALF,
  walkBounds,
  clampX,
  createWalker,
  step,
  reanchor,
  rebound,
  spray,
};
