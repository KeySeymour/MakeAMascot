// Original pixel-art graffiti artist, drawn in code. No DOM or Electron use, so it can be unit-tested.
// Every frame is a SIZE x SIZE grid of color strings (null = transparent), facing right.
// Works as a <script> (window.Sprite) and as a CommonJS module (tests).
(function (root) {
  const SIZE = 52;
  const GROUND = 40; // first row below the shoes; the Dock line. Rows under it are for dangling legs.
  const CX = 26; // body center, also the mirror axis when facing left

  const OUTLINE = '#17121f';
  const PALETTE = {
    o: OUTLINE,
    h: '#a48be8', // hoodie light
    H: '#7f62cf', // hoodie
    d: '#5a4299', // hoodie shade
    k: '#2a2030', // hair
    K: '#4a3a55', // hair shine
    s: '#f0bd98', // skin
    S: '#c98a6c', // skin shade
    w: '#f7f4ff', // white
    e: '#2b4a6b', // iris
    r: '#d8413f', // backpack
    R: '#9c2a35', // backpack shade
    j: '#2c3250', // jeans
    J: '#1f2338', // jeans shade
    c: '#ff8a2b', // spray can
    C: '#c95d12', // spray can shade
    g: '#c9ced8', // metal
    p: '#ff4fa3', // paint
    P: '#ffd23f',
    q: '#3fe0d0',
  };

  const HEAD = [
    '....HHHHHH....',
    '..HHhhhHHHkk..',
    '.HHhhHHHHkkkk.',
    '.HhhHHHHkkkKkk',
    'HHhHHHHdkkkkkk',
    'HHhHHHHdkkkssk',
    'HHhHHHddkksssk',
    'HHHHHHddksswe.',
    'HHHHHHddssswe.',
    'dHHHHHddssssss',
    '.dHHHHddssssS.',
    '.dHHHHHdSssSS.',
    '..ddHHHHdSSs..',
    '...dddHHHdd...',
  ];

  const HEAD_FRONT = [
    '....HHHHHH....',
    '..HHhhhhHHHH..',
    '.HHhkkkkkkHHd.',
    '.HhkkkkKKkkHd.',
    'HHhkkkkkkkkHHd',
    'HHdkkkssskkdHd',
    'HHdkssssssskHd',
    'HHdkwesssweHHd',
    'HHddwessswedHd',
    'dHHdssssssSdHd',
    '.dHdssSSssSdd.',
    '.dHHdSsssSdHd.',
    '..dHHdSSSdHd..',
    '...ddHHHHdd...',
  ];

  const TORSO = [
    '...hHHHHH..',
    '..hhHHHHHH.',
    '.dHhhHHHHH.',
    '.dHHhHHHwHH',
    '.dHHHHHHwHH',
    '.dHHHHHHwHH',
    '.ddHHHHHHHH',
    '..dHHdddddH',
    '..dHdHHHHHd',
    '..dHdHHHHHd',
    '..dddddddd.',
    '..dHdHdHdH.',
  ];

  const TORSO_FRONT = [
    '..hHHHHHHd..',
    '.hHHHHHHHHd.',
    'hHHrHHHHrHHd',
    'hHdrHwHwrdHd',
    'hHdrHwHwrdHd',
    'hHdrHHHHrdHd',
    'hHdHHHHHHdHd',
    'hHdHddddHdHd',
    'sSddHHHHddsS',
    'sSdHHHHHHdsS',
    '..dddddddd..',
    '..dHdHdHdH..',
  ];

  const PACK = [
    '.rrrr',
    'rrrrr',
    'rrrRr',
    'rRRRr',
    'rrrrr',
    'rrrrr',
    'RrrrR',
    'RRRRR',
    '.RRRR',
  ];

  const CAN = [
    '.g.',
    'ggg',
    'ccC',
    'wwC',
    'ccC',
    'ccC',
  ];

  const makeGrid = () => Array.from({ length: SIZE }, () => new Array(SIZE).fill(null));

  function plot(grid, x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[y][x] = color;
  }

  function stamp(grid, rows, x, y) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== '.') plot(grid, x + i, y + j, PALETTE[ch]);
    }));
  }

  // A limb segment `width` pixels thick; its trailing column is shaded.
  function limb(grid, a, b, width, color, shade) {
    const steps = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))) * 2 || 1;
    const flat = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(a.x + ((b.x - a.x) * i) / steps);
        const y = Math.round(a.y + ((b.y - a.y) * i) / steps);
        for (let n = 0; n < width; n++) {
          const edge = flat ? n === width - 1 : n === 0;
          if (edge !== (pass === 0)) continue;
          plot(grid, flat ? x : x + n - 1, flat ? y + n - 1 : y, edge ? shade : color);
        }
      }
    }
  }

  // Draw a part on its own layer, outline it, and put it over what is already there.
  function part(grid, draw) {
    const layer = makeGrid();
    draw(layer);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (layer[y][x]) {
          grid[y][x] = layer[y][x];
        } else if (layer[y - 1]?.[x] || layer[y + 1]?.[x] || layer[y][x - 1] || layer[y][x + 1]) {
          grid[y][x] = OUTLINE;
        }
      }
    }
  }

  // Knee position for a leg of two equal segments, bending forward.
  function kneeOf(hip, ankle, length) {
    const dx = ankle.x - hip.x;
    const dy = ankle.y - hip.y;
    const dist = Math.hypot(dx, dy) || 1;
    const bend = Math.sqrt(Math.max(0, length * length - (dist * dist) / 4));
    return { x: hip.x + dx / 2 + (dy / dist) * bend, y: hip.y + dy / 2 - (dx / dist) * bend };
  }

  function drawLeg(grid, hip, knee, ankle, far) {
    const color = far ? PALETTE.J : PALETTE.j;
    part(grid, (l) => {
      const x = Math.round(ankle.x);
      const y = Math.round(ankle.y);
      stamp(l, far ? ['dd...', 'dddd.', 'wwwww'] : ['HH...', 'hHHH.', 'wwwww'], x - 2, y);
    });
    part(grid, (l) => {
      limb(l, hip, knee, 4, color, PALETTE.J);
      limb(l, knee, { x: ankle.x, y: ankle.y - 1 }, 3, color, PALETTE.J);
    });
  }

  function drawArm(grid, shoulder, elbow, hand, far, can) {
    part(grid, (l) => {
      stamp(l, ['ss', 'sS'], Math.round(hand.x) - 1, Math.round(hand.y));
      limb(l, shoulder, elbow, 3, far ? PALETTE.d : PALETTE.H, PALETTE.d);
      limb(l, elbow, { x: hand.x, y: hand.y - 1 }, 3, far ? PALETTE.d : PALETTE.H, PALETTE.d);
    });
    if (can) {
      // The can goes in front of the sleeve, with fingers wrapped around it.
      const x = Math.round(hand.x);
      const y = Math.round(hand.y);
      part(grid, (l) => stamp(l, CAN, x, y - 3));
      stamp(grid, ['ss', 'sS'], x - 1, y);
    }
  }

  // pose: { dy, headDy, legs: [far, near], arms: [far, near] } with joints in grid coordinates.
  function drawSide(pose) {
    const grid = makeGrid();
    const { dy } = pose;
    const [farLeg, nearLeg] = pose.legs;
    const [farArm, nearArm] = pose.arms;
    const farShoulder = { x: CX + 2, y: 17 + dy };
    const nearShoulder = { x: CX - 1, y: 17 + dy };

    drawArm(grid, farShoulder, farArm.elbow, farArm.hand, true, false);
    drawLeg(grid, farLeg.hip, farLeg.knee, farLeg.ankle, true);
    drawLeg(grid, nearLeg.hip, nearLeg.knee, nearLeg.ankle, false);
    part(grid, (l) => stamp(l, PACK, CX - 9, 16 + dy));
    part(grid, (l) => stamp(l, TORSO, CX - 6, 15 + dy));
    part(grid, (l) => stamp(l, HEAD, CX - 7, 2 + dy + (pose.headDy || 0)));
    drawArm(grid, nearShoulder, nearArm.elbow, nearArm.hand, false, true);
    return grid;
  }

  const LEG = 5.4;
  const ANKLE_Y = GROUND - 3;

  function standingLeg(x, lift, dy, hipX) {
    const hip = { x: hipX, y: 27 + dy };
    const ankle = { x, y: ANKLE_Y - lift };
    return { hip, ankle, knee: kneeOf(hip, ankle, LEG) };
  }

  function walkFrame(i, count) {
    const t = i / count;
    // Planted foot slides back at body speed for half the cycle, then lifts and swings forward.
    const foot = (p) => (p < 0.5
      ? { x: 5 - 20 * p, lift: 0 }
      : { x: -5 + 20 * (p - 0.5), lift: Math.sin((p - 0.5) * 2 * Math.PI) * 3 });
    const near = foot(t);
    const far = foot((t + 0.5) % 1);
    const dy = i % (count / 2) === 0 ? 1 : 0;
    const swing = Math.cos(t * 2 * Math.PI);
    const arm = (sx, s) => ({
      elbow: { x: sx - 1 + s * 2, y: 22 + dy },
      hand: { x: sx + 1 + s * 5, y: 26 + dy - Math.abs(s) },
    });
    return drawSide({
      dy,
      legs: [standingLeg(CX + far.x, far.lift, dy, CX + 1), standingLeg(CX + near.x, near.lift, dy, CX - 1)],
      arms: [arm(CX + 2, swing), arm(CX - 1, -swing * 0.6)],
    });
  }

  function idleFrame(i) {
    const headDy = i === 1 || i === 2 ? 1 : 0; // slow breath
    return drawSide({
      dy: 0,
      headDy,
      legs: [standingLeg(CX + 3, 0, 0, CX + 1), standingLeg(CX - 2, 0, 0, CX - 1)],
      arms: [
        { elbow: { x: CX + 3, y: 22 }, hand: { x: CX + 5, y: 25 + headDy } },
        { elbow: { x: CX - 3, y: 22 }, hand: { x: CX, y: 26 + headDy } },
      ],
    });
  }

  // Seated on the Dock's edge: thighs along the ground line, shins swinging below it.
  function sitFrame(i, count) {
    const dy = 11;
    const kick = Math.sin((i / count) * 2 * Math.PI) * 2;
    const leg = (hipX, k) => ({
      hip: { x: hipX, y: 27 + dy },
      knee: { x: hipX + 7, y: 28 + dy },
      ankle: { x: hipX + 7 + k, y: GROUND + 7 },
    });
    return drawSide({
      dy,
      legs: [leg(CX + 1, -kick), leg(CX - 1, kick)],
      arms: [
        { elbow: { x: CX + 4, y: 22 + dy }, hand: { x: CX + 7, y: 25 + dy } },
        { elbow: { x: CX - 2, y: 22 + dy }, hand: { x: CX + 3, y: 24 + dy } },
      ],
    });
  }

  // Facing the viewer. dy lowers the body into a crouch, with the knees pushed outward.
  function frontFrame(dy) {
    const grid = makeGrid();
    part(grid, (l) => {
      const spread = Math.min(3, Math.ceil(dy / 2));
      for (const [x, side] of [[CX - 4, -1], [CX + 1, 1]]) {
        const rows = ANKLE_Y - 27 - dy;
        for (let j = 0; j < rows; j++) {
          const bulge = Math.round(Math.sin(((j + 1) / (rows + 1)) * Math.PI) * spread);
          stamp(l, ['jjjJ'], x + side * bulge, 27 + dy + j);
        }
        stamp(l, ['HHHH', 'hHHd', 'wwww'], x, ANKLE_Y);
      }
    });
    part(grid, (l) => stamp(l, TORSO_FRONT, CX - 6, 15 + dy));
    part(grid, (l) => stamp(l, HEAD_FRONT, CX - 7, 2 + dy));
    return grid;
  }

  // First half: shake the can. Second half: spray a growing burst of paint.
  function sprayFrame(i, count) {
    const half = count / 2;
    const spraying = i >= half;
    const hand = spraying
      ? { x: CX + 9, y: 19 }
      : { x: CX + 8, y: i % 2 ? 18 : 22 };
    const grid = drawSide({
      dy: 0,
      legs: [standingLeg(CX + 4, 0, 0, CX + 1), standingLeg(CX - 3, 0, 0, CX - 1)],
      arms: [
        { elbow: { x: CX + 3, y: 22 }, hand: { x: CX + 5, y: 25 } },
        { elbow: { x: CX + 3, y: 21 }, hand },
      ],
    });
    if (spraying) {
      const age = i - half + 1;
      const colors = [PALETTE.p, PALETTE.p, PALETTE.P, PALETTE.q];
      // Fixed pseudo-random scatter, so a given frame always looks the same.
      const noise = (n) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;
      const radius = Math.min(6, 1.5 + age * 0.7);
      for (let n = 0; n < age * 12; n++) {
        const angle = noise(n) * 2 * Math.PI;
        const spread = Math.sqrt(noise(n + 500)) * radius;
        const color = colors[Math.floor(noise(n + 900) * colors.length)];
        const x = CX + 13 + radius + Math.cos(angle) * spread;
        const y = 16 + Math.sin(angle) * spread;
        plot(grid, x, y, color);
        plot(grid, x + 1, y, color);
      }
    }
    return grid;
  }

  // The medallion's dark doorway in grid cells; medallion.html draws it at the same place.
  const DOORWAY = { x: 26, y: 26, radius: 12.4 };

  // Hides what is still inside the doorway and darkens it; light runs from 0 (dark) to 1.
  function insideDoorway(grid, light) {
    const fade = (color) => '#' + [1, 3, 5].map((i) => (
      Math.round(parseInt(color.slice(i, i + 2), 16) * light).toString(16).padStart(2, '0'))).join('');
    return grid.map((row, y) => row.map((color, x) => (
      color && Math.hypot(x - DOORWAY.x, y - DOORWAY.y) < DOORWAY.radius ? fade(color) : null)));
  }

  // Crawling out toward the viewer, head first. headY: top of the hood. hands: [left, right] rows.
  // inside: how lit he is while the doorway still hides part of him; omitted once he is out.
  const CRAWL = [
    { headY: 31, inside: 0.45 },
    { headY: 27, inside: 0.7 },
    { headY: 24, inside: 0.9, hands: [36, null] },
    { headY: 22, inside: 1, hands: [36, 36] },
    { headY: 20, inside: 1, hands: [36, 36], body: true },
    { headY: 21, hands: [38, 36], body: true },
    { headY: 22, hands: [38, 38], body: true, knees: true },
    { headY: 21, hands: [38, 38], body: true, knees: true },
  ];

  function crawlFrame(i) {
    const { headY, inside, hands = [], body, knees } = CRAWL[i];
    let grid = makeGrid();
    if (knees) {
      part(grid, (l) => {
        stamp(l, ['.jjjj', 'jjjjJ', 'jjjjJ', 'jjjJJ'], CX - 7, GROUND - 4);
        stamp(l, ['jjjj.', 'jjjjJ', 'jjjjJ', 'jjjJJ'], CX + 2, GROUND - 4);
      });
    }
    if (body) {
      part(grid, (l) => stamp(l, ['.rrrrrrrr.', 'rrrrrrrrrR', 'rrRRRRRRrR', 'rrrrrrrrrR'], CX - 5, headY - 3));
      part(grid, (l) => stamp(l, [
        '...HHHHHHHHHHHH...', '.hHHHHHHHHHHHHHHd.', 'hHHHHHHHHHHHHHHHHd', 'hHHHHHHHHHHHHHHHHd',
        'hHHHHHHHHHHHHHHHdd', '.HHHHHHHHHHHHHHdd.', '..dHHHHHHHHHHHdd..', '...dddddddddddd...',
      ], CX - 9, headY + 5));
    }
    part(grid, (l) => stamp(l, HEAD_FRONT, CX - 7, headY));
    if (inside) grid = insideDoorway(grid, inside);

    // Hands grip the doorway's edge, then the ground; always in front of everything.
    hands.forEach((y, n) => {
      if (y === null) return;
      const side = n === 0 ? -1 : 1;
      const x = CX + side * 10;
      part(grid, (l) => {
        if (body) limb(l, { x: CX + side * 8, y: headY + 9 }, { x, y: y - 1 }, 4, PALETTE.H, PALETTE.d);
        else stamp(l, ['HHHd', 'dddd'], x - 1, y - 2);
        stamp(l, ['ssss', 'sSsS'], x - 1, y);
      });
    });
    return grid;
  }

  const build = (count, draw) => Array.from({ length: count }, (_, i) => draw(i, count));

  // once: hold the last frame instead of looping.
  // frameMs * frames.length for 'spray' must equal SPRAY_MS in walker.js (checked by the tests).
  const ANIMATIONS = {
    walk: { frameMs: 125, frames: build(8, walkFrame) },
    idle: { frameMs: 350, frames: build(4, idleFrame) },
    sit: { frameMs: 160, frames: build(8, sitFrame) },
    turn: { frameMs: 250, frames: [frontFrame(0)] },
    spray: { once: true, frameMs: 100, frames: build(16, sprayFrame) },
    // Used only when he climbs out of the medallion.
    crawl: { once: true, frameMs: 150, frames: build(CRAWL.length, crawlFrame) },
    rise: { once: true, frameMs: 150, frames: [6, 4, 2, 0].map(frontFrame) },
  };

  const api = { SIZE, GROUND, DOORWAY, ANIMATIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sprite = api;
})(typeof window === 'undefined' ? globalThis : window);
