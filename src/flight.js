// How thrown dwarves and kegs fly, bounce, and find what you look at.
import { BELL, DOOR, FORGE, GONGS, GONG_Y, WELL, braziers } from './world.js';
import { room, touch } from './solid.js';

export const PULL = 14;
// How big a thrown dwarf and a keg are when they hit something.
export const GIRTH = 0.45;
export const BARREL = 0.3;
const STEP = 1 / 60;
const FIRES = braziers();
// Flames stand this high over a bowl, and this wide.
const FLAME = { low: 14.9, high: 17.7, r: 1.3 };

// Things you may want to hit: middle, how tall, how wide, where to land.
export const TARGETS = [
  { kind: 'well', id: 0, x: WELL.x, z: WELL.z, low: 4, high: 9.6, r: 3.5, y: 6, lob: true },
  { kind: 'mouth', id: 0, x: 56.2, z: FORGE.z, low: 5.6, high: 9, r: 2.7, y: 7.2 },
  { kind: 'bell', id: 0, x: BELL.x, z: BELL.z, low: 16.8, high: 20.2, r: 2.2, y: 18 },
  { kind: 'door', id: 0, x: DOOR.x, z: DOOR.z, low: 8.4, high: 12.6, r: 1.65, y: 10 },
  ...GONGS.map((q, i) => ({ kind: 'gong', id: i, x: -60.3, z: q.z, low: GONG_Y, high: GONG_Y, r: q.r, y: GONG_Y })),
  ...FIRES.map((q, i) => ({ kind: 'fire', id: i, x: q[0], z: q[1], low: 14.4, high: 17.4, r: 1.7, y: 15.9, lob: true })),
];

export function inFlame(x, y, z, r) {
  if (y < FLAME.low || y > FLAME.high) {
    return false;
  }
  return FIRES.some((q) => Math.hypot(x - q[0], z - q[1]) < FLAME.r + r * 0.6);
}

// True inside the round opening of the well.
export const overWell = (x, z) => Math.hypot(x - WELL.x, z - WELL.z) < WELL.hole;
export const inShaft = (k) => k.y < WELL.y - 0.4 && overWell(k.x, k.z);

// Moves a thing one step and reports what it struck, if anything.
export function fly(k, r, soft) {
  k.vy -= PULL * STEP;
  k.t += STEP;
  k.x += k.vx * STEP;
  k.y += k.vy * STEP;
  k.z += k.vz * STEP;
  const hit = touch(k.x, k.y, k.z, r);
  if (hit === null) {
    return null;
  }
  // Out of the stone first, then back the way it came.
  k.x += hit.x * hit.deep;
  k.y += hit.y * hit.deep;
  k.z += hit.z * hit.deep;
  const into = k.vx * hit.x + k.vy * hit.y + k.vz * hit.z;
  if (into < 0) {
    k.vx -= hit.x * into * (1 + soft);
    k.vy -= hit.y * into * (1 + soft);
    k.vz -= hit.z * into * (1 + soft);
  }
  if (hit.y > 0) {
    slideOff(k);
  }
  return hit;
}

// Nothing rests on a ledge: it hops down on the side that is closer.
function slideOff(k) {
  const x = room(k.x + 0.5, k.z) - room(k.x - 0.5, k.z);
  const z = room(k.x, k.z + 0.5) - room(k.x, k.z - 0.5);
  const well = Math.hypot(k.x - WELL.x, k.z - WELL.z);
  k.vy = Math.max(k.vy, 2.5);
  if (well < 4.2) {
    // The rim of the well tips inwards on its inner half.
    const way = well < (WELL.hole + 3.62) / 2 ? -1 : 1;
    k.vx = ((k.x - WELL.x) / well) * way * 2.4;
    k.vz = ((k.z - WELL.z) / well) * way * 2.4;
    return;
  }
  const l = Math.hypot(x, z);
  if (l > 0.05) {
    k.vx += (x / l) * 1.5;
    k.vz += (z / l) * 1.5;
  }
}

// The target you look at, or null: the ray must cross the thing itself.
export function targetOf(x, y, z, dx, dy, dz) {
  const flat = dx * dx + dz * dz;
  let best = 1;
  let found = null;
  for (const q of TARGETS) {
    const t = ((q.x - x) * dx + (q.z - z) * dz) / flat;
    if (flat < 0.01 || t < 1 || t > 48) {
      continue;
    }
    const h = y + dy * t;
    const over = Math.max(0, q.low - h, h - q.high);
    const miss = Math.hypot(x + dx * t - q.x, z + dz * t - q.z, over) / q.r;
    if (miss < best) {
      best = miss;
      found = q;
    }
  }
  return found;
}

// Tries a few arcs in thought and returns the first that truly hits.
export function solve(from, q, r, gold) {
  const dx = q.x - from.x;
  const dz = q.z - from.z;
  const d = Math.hypot(dx, dz);
  // First the middle, then other parts of the same thing.
  const e = q.r * 0.55;
  const spots = q.lob ? [[0, 0], [1.25, 0], [-1.25, 0]] : [[0, 0], [0, e], [e, 0], [-e, 0], [0, -e]];
  for (const [aside, up] of spots) {
    const tx = q.x - (dz / d) * aside;
    const tz = q.z + (dx / d) * aside;
    for (const pace of q.lob ? [10, 8, 12, 6.5, 14, 5] : [18, 14, 22, 11, 26, 8.5]) {
      const time = d / pace;
      const v = {
        vx: (tx - from.x) / time,
        vy: (q.y + up - from.y) / time + (PULL * (time + STEP)) / 2,
        vz: (tz - from.z) / time,
      };
      if (time < 4.5 && lands(from, v, q, r, gold)) {
        return v;
      }
    }
  }
  return null;
}

function lands(from, v, q, r, gold) {
  const k = { x: from.x, y: from.y, z: from.z, ...v, t: 0 };
  while (k.t < 5) {
    const hit = fly(k, r, 0.3);
    if (q.kind === 'fire' ? inFlame(k.x, k.y, k.z, r) : q.kind === 'well' && inShaft(k)) {
      return true;
    }
    if (hit !== null) {
      return hit.kind === q.kind && hit.id === q.id;
    }
    if (!overWell(k.x, k.z) && k.y < gold.at(k.x, k.z)) {
      return false;
    }
  }
  return false;
}
