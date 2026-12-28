// Shared layout of the hall. No DOM, no three.js, so the bot can use it.
export const CELL = 0.25;
export const NX = 512;
export const NZ = 512;
export const HALF_X = 64;
export const HALF_Z = 64;
// Column of a square is k & MASK, its row is k >> ROW.
export const MASK = NX - 1;
export const ROW = 9;
export const TILE = 32;
export const TROW = ROW + 5;
export const TX = NX / TILE;
export const TZ = NZ / TILE;
export const COINS_PER_M3 = 2000;
export const BRAZIER_Y = 15;
export const SCALE = { x: -5.4, z: 46.5, r: 4.6 };
export const DAIS = { x: 8.5, z0: 50, z1: 64, y: 3.4 };
export const SPAWN = { x: 0, z: 54, yaw: 0 };
// The low stone step the king stands on.
const PLINTH = { x: 8.3, z: -48, y: 1 };

// Two side halls behind open arches: which side, and their middle.
export const SIDES = [{ s: -1, z: -24 }, { s: 1, z: 24 }];
export const WING = { x0: 35, x1: 61, half: 24, arch: 5.5 };
export const FORGE = { x: 55.6, z: 24, y: 4.2, top: 11.4, wide: 3.4 };
export const ANVIL = { x: 45.5, z: 24 };
export const WELL = { x: -47, z: -24, y: 6.45, r: 3.6, hole: 2.62, deep: 2.9 };
// The three gongs, with their place in the right order.
export const GONGS = [{ z: -38, r: 2.2, n: 1 }, { z: -24, r: 3, n: 2 }, { z: -10, r: 1.5, n: 0 }];
export const GONG_Y = 9.6;
export const CHEST = { x: 58, z: 4.6 };
export const DUCK = { x: 52.6, z: 45.2 };

// True beside a side hall, seen from the main one.
export const byWing = (x, z) => Math.abs(z - (x < 0 ? -24 : 24)) < WING.half;

// How far a point is from the middle of its 16 m wall bay.
export const offBay = (z) => Math.abs((((z % 16) + 16) % 16) - 8);

export const pillars = [];
for (let z = -48; z <= 48; z += 16) {
  pillars.push({ x: -16, z });
  pillars.push({ x: 16, z });
}

for (const w of SIDES) {
  pillars.push({ x: w.s * 48, z: w.z - 12 });
  pillars.push({ x: w.s * 48, z: w.z + 12 });
}

// Wall bays and the guards in them; one guard has left his post.
export const bays = [];
export const arches = [];
export const guards = [];
export const DOOR = { x: -31.2, y: 7.4, z: 8 };
for (let z = -56; z <= 56; z += 16) {
  for (const s of [-1, 1]) {
    if (byWing(s, z)) {
      arches.push({ s, z });
      continue;
    }
    bays.push({ s, z });
    if (s === -1 && z === DOOR.z) {
      continue;
    }
    guards.push({ x: s * 30.2, z, s });
  }
}
export const posts = [[-10.5, -49], [10.5, -49], [-27, -47.5], [27, -47.5], [-56, -31], [-56, -17], [55, 7], [55, 41]];
export const BELL = { x: 8.5, y: 20.4, z: 0 };
export const DRAGON = { x: -3.5, y: 1.9, z: -20 };
export const KING_FACE = { x: 0, y: 29.6, z: -53.4 };

// Spires of fused gold that stand up out of the dunes: x, z, width.
export const SPIRES = [[8.5, 37, 2.6], [-9, 31, 3], [4, 25, 3.2], [23.5, 30, 3], [-23, 24, 3.2], [-6, 14, 3.4], [22, 8, 3.4], [9, 6, 3], [-24, -8, 3.4], [6, -9, 3.2], [24, -22, 3.4], [-22, -28, 3.2], [-19, -39, 3], [15, -40, 3.2], [-55, -42, 3], [-54, -5.5, 2.8], [-39.5, -8, 3], [39.5, 17, 2.8], [41, 43, 2.8]];

// The lowest stone overhead, measured on the models by test/roof.mjs.
export function roofAt(x, z) {
  const ax = Math.abs(x);
  if (z > 60) {
    return 19;
  }
  if (ax >= 36) {
    return 30.6;
  }
  if (ax >= 29.8) {
    // The round arches into the side halls.
    const d = ((((z + 64) % 16) + 16) % 16) - 8;
    return 16.4 - d * d * 0.16;
  }
  if (ax >= 24.6) {
    return 23;
  }
  return ax >= 19 ? 38 : ax >= 13 ? 36.4 : ax >= 8 ? 35 : ax >= 5 ? 37.6 : 39.4;
}

// Gold melted into one slab by dragonfire, long ago.
export function fuseAt(x, z) {
  const f = 3.3 + 0.4 * Math.sin(x * 0.31 + 1) * Math.sin(z * 0.23) + 0.16 * Math.sin(x * 0.9 + z * 0.7);
  return f * Math.min(1, Math.max(0, (34 - z) / 10));
}

// The sleeper's spine and girth, copied from blender/drake.py.
const SPINE = [[0, 1.5, 4.6, 0.9], [0, 2, 2.6, 1.3], [0, 2.35, 0.6, 1.5], [-0.5, 2.1, -2.4, 1.4], [-1, 1.7, -5.2, 1.5], [-0.5, 1.6, -8.2, 2.3], [0.5, 1.55, -11.2, 2.6], [1.4, 1.5, -14.4, 2.4], [2.5, 1.2, -17.8, 1.7], [4.6, 0.8, -20.8, 1.3], [7.8, 0.4, -22, 1], [10.8, 0.2, -20.4, 0.9], [12, 0.1, -16.6, 0.8], [11.8, 0, -12.4, 0.7], [10.4, 0, -8.6, 0.6], [8.4, 0.05, -5.4, 0.4], [6, 0.2, -3.6, 0.3]];
const WINGS = [[-3, 2.2, -11, 1.6], [-2.4, 1.6, -15, 1.7], [4, 2.2, -11, 1.6], [5, 1.6, -15, 1.7]];
const back = new Float32Array(NX * NZ);
function lump(x, y, z, r) {
  const n = Math.ceil(r / CELL);
  const ci = Math.floor((x + DRAGON.x + HALF_X) / CELL);
  const cj = Math.floor((z + DRAGON.z + HALF_Z) / CELL);
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const d = r * r - (i * i + j * j) * CELL * CELL;
      const k = (cj + j) * NX + ci + i;
      if (d > 0) {
        back[k] = Math.max(back[k], DRAGON.y + y + Math.sqrt(d) * 0.92 - 0.1);
      }
    }
  }
}
for (let i = 0; i < SPINE.length - 1; i++) {
  for (let k = 0; k < 12; k++) {
    const p = SPINE[i].map((v, c) => v + (SPINE[i + 1][c] - v) * (k / 12));
    lump(p[0], p[1], p[2], p[3]);
  }
}
for (const w of WINGS) {
  lump(...w);
}

// The sleeping dragon's back, so nobody walks or digs through him.
export function dragonTop(x, z) {
  const i = Math.floor((x + HALF_X) / CELL);
  const j = Math.floor((z + HALF_Z) / CELL);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : back[j * NX + i];
}

// Lowest height gold may have here: steps, plinth, the dragon.
export function bedAt(x, z) {
  let y = dragonTop(x, z);
  if (Math.abs(x) < DAIS.x && z > 43.6) {
    const i = Math.floor((DAIS.z0 - z) / 0.7);
    y = z >= DAIS.z0 ? DAIS.y : Math.max(0.05, DAIS.y - (i + 0.5) * 0.385);
  }
  if (Math.abs(x) < PLINTH.x && z < PLINTH.z) {
    y = Math.max(y, PLINTH.y);
  }
  return y;
}

// Where each brazier hangs, for things thrown into one.
export const braziers = () => [...pillars.map((p) => [p.x - Math.sign(p.x) * 4.6, p.z]), ...posts.map((q) => [q[0], q[1]])];

// Highest the dunes may stand near a fire bowl.
export function braziersAt(x, z) {
  let top = 99;
  for (const p of pillars) {
    const d = Math.hypot(x - p.x + Math.sign(p.x) * 4.6, z - p.z);
    top = Math.min(top, 9.2 + Math.max(0, d - 2.4) * 0.6);
  }
  for (const q of posts) {
    top = Math.min(top, 9.2 + Math.max(0, Math.hypot(x - q[0], z - q[1]) - 2.4) * 0.6);
  }
  return top;
}

// Height of the stone floor, including the gate dais and its steps.
export function floorAt(x, z) {
  const ax = Math.abs(x);
  if (ax < PLINTH.x && z < PLINTH.z) {
    return PLINTH.y;
  }
  if (ax > DAIS.x) {
    return 0;
  }
  if (z >= DAIS.z0) {
    return DAIS.y;
  }
  const down = (DAIS.z0 - z) * 0.55;
  return Math.max(0, DAIS.y - down);
}

// True on the open floor of a side hall or in one of its arches.
export function inWing(x, z, pad) {
  const ax = Math.abs(x);
  const dz = Math.abs(z - (x < 0 ? -24 : 24));
  if (ax > WING.x0 + pad) {
    return ax < WING.x1 - pad && dz < WING.half - 1.4 - pad;
  }
  return dz < WING.half && offBay(z) < WING.arch - 0.3 - pad;
}

// How high the dunes may stand near the things in the side halls.
export function clearAt(x, z) {
  if (Math.abs(x) < 34) {
    return 99;
  }
  if (x < 0) {
    // Low by the well, and low by the wall where the gongs hang.
    const well = Math.max(0, Math.hypot(x - WELL.x, z - WELL.z) - 4);
    return Math.min(5 + well * 0.5, 6 + (x + WING.x1) * 0.5);
  }
  const d = Math.hypot(Math.max(0, FORGE.x - x), Math.max(0, Math.abs(z - FORGE.z) - 4));
  const a = Math.hypot(Math.max(0, Math.abs(x - ANVIL.x) - 2.4), Math.max(0, Math.abs(z - ANVIL.z) - 3.4));
  return Math.min(3.8 + d * 0.5, 4 + a * 0.5);
}

// Small seeded generator, so a saved hall rebuilds the same way.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ARROW_TURN = 0;
