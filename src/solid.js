// The true shape of everything made of stone or iron, taken from the
// sizes in blender/. Walking, digging, aiming and throwing all use it.
import { ANVIL, BELL, CELL, DOOR, FORGE, GONGS, GONG_Y, HALF_X, HALF_Z, MASK, NX, NZ, ROW, SCALE, SPAWN, WELL, WING, arches, bays, byWing, guards, offBay, pillars, posts } from './world.js';

const N = NX * NZ;
const FAR = 4;
// How close a walker may come to stone.
export const BODY = 0.4;

// Distances to a shape seen from above; below zero is inside.
const box = (cx, cz, hx, hz, cut = 0) => ({
  at: [cx - hx, cx + hx, cz - hz, cz + hz],
  d(x, z) {
    const a = Math.abs(x - cx) - hx;
    const b = Math.abs(z - cz) - hz;
    const side = a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b);
    return cut === 0 ? side : Math.max(side, (a + b + cut) * 0.7071);
  },
});
const disc = (cx, cz, r) => ({
  at: [cx - r, cx + r, cz - r, cz + r],
  d: (x, z) => Math.hypot(x - cx, z - cz) - r,
});
const ring = (cx, cz, r0, r1) => ({
  at: [cx - r1, cx + r1, cz - r1, cz + r1],
  d: (x, z) => Math.abs(Math.hypot(x - cx, z - cz) - (r0 + r1) / 2) - (r1 - r0) / 2,
});
const oval = (cx, cz, rx, rz) => ({
  at: [cx - rx, cx + rx, cz - rz, cz + rz],
  d: (x, z) => (Math.hypot((x - cx) / rx, (z - cz) / rz) - 1) * Math.min(rx, rz),
});
// A long thin block from one point to another.
const bar = (x0, z0, x1, z1, r) => ({
  at: [Math.min(x0, x1) - r, Math.max(x0, x1) + r, Math.min(z0, z1) - r, Math.max(z0, z1) + r],
  d(x, z) {
    const ex = x1 - x0;
    const ez = z1 - z0;
    const t = Math.max(0, Math.min(1, ((x - x0) * ex + (z - z0) * ez) / (ex * ex + ez * ez)));
    return Math.hypot(x - x0 - ex * t, z - z0 - ez * t) - r;
  },
});

// Every body: its shape, its lowest and highest point, what it is.
export const bodies = [];
const ground = [];
const add = (shape, y0, y1, kind = 'stone', id = 0) => {
  bodies.push({ ...shape, y0, y1, kind, id });
};
// The foot of a thing also stops walkers and gold.
const foot = (shape, y1, kind, id) => {
  add(shape, -1, y1, kind, id);
  ground.push(shape);
};

for (const p of pillars) {
  foot(box(p.x, p.z, 3.3, 3.3, 0.9), 4.3);
  add(box(p.x, p.z, 3, 3, 0.88), 4.3, 4.75);
  add(box(p.x, p.z, 2.42, 2.42, 0.7), 4.7, 44);
  add(box(p.x, p.z, 3, 3, 0.86), 16.2, 20.6);
  add(disc(p.x - Math.sign(p.x) * 4.6, p.z, 1.1), 13.7, 14.9, 'bowl');
}
for (const [x, z] of posts) {
  foot(box(x, z, 1.25, 1.25, 0.36), 10);
  add(box(x, z, 1, 1, 0.3), 10, 13.8);
  add(disc(x, z, 1.15), 13.7, 14.9, 'bowl');
}

// The long walls, with a pier between every two bays.
for (const s of [-1, 1]) {
  for (let z = -64; z <= 64; z += 16) {
    const wing = byWing(s, z);
    foot(box(s * (wing ? 32.9 : 31.2), z, wing ? 3.6 : 1.9, 2.3, 0.4), 44);
  }
}
for (const b of bays) {
  foot(box(b.s * 34.2, b.z, 2, 8.1), 44);
  foot(box(b.s * 30.75, b.z, 1.65, 3.75), 4.14);
  add(box(b.s * 31.95, b.z, 0.35, 8.1), 18.5, 44);
}
for (const b of arches) {
  // Beside the opening, then the stone above its round top.
  foot(box(b.s * 33.75, b.z - 6.9, 1.35, 1.4), 44);
  foot(box(b.s * 33.75, b.z + 6.9, 1.35, 1.4), 44);
}
for (const g of guards) {
  add(box(g.x, g.z, 2.2, 2.7), 4.1, 5.45);
  add(box(g.x, g.z, 1.35, 1.9, 0.5), 5.45, 12.2);
  add(box(g.x, g.z, 1, 1, 0.3), 12.2, 14.8);
}
add(box(DOOR.x, DOOR.z, 0.45, 2.3), 3.4, 7.4);
add(box(DOOR.x, DOOR.z, 0.25, 1.65), 7.4, 13.4, 'door');
add(box(DOOR.x, DOOR.z - 1.95, 0.35, 0.3), 7.4, 13.4);
add(box(DOOR.x, DOOR.z + 1.95, 0.35, 0.3), 7.4, 13.4);
add(box(DOOR.x, DOOR.z, 0.39, 2.35), 13.4, 14.15);

// The king's end: his robe, his hammer, and the columns beside him.
foot(oval(0, -55.6, 8.85, 6.95), 14);
foot(box(0, -47.5, 4.85, 2.35), 4.7);
add(oval(0, -55.6, 6.4, 4.9), 14, 36);
foot(box(0, -66, 70, 2.5), 44);
for (const s of [-1, 1]) {
  foot(box(s * 15.5, -62.8, 1.5, 1.2, 0.4), 44);
  foot(box(s * 21.5, -62.8, 1.5, 1.2, 0.4), 44);
  // The gate: wall, frame, parapet, stone post and the open leaf.
  foot(box(s * 9.05, 63.6, 2.05, 1.4), 44);
  foot(box(s * 8.9, 57, 0.42, 7), 4.85);
  foot(box(s * 12.6, 57, 0.52, 0.52), 6);
  foot(bar(s * 7.5, 62.2, s * 10.5, 57, 0.4), 19.6);
}
foot(box(0, 65.6, 70, 2.1), 44);

// The scale on its landing.
foot(box(SCALE.x, SCALE.z, 2, 2), 2.44);
add(box(SCALE.x, SCALE.z, 1.3, 1.3, 0.4), 2.44, 3.3);
add(disc(SCALE.x, SCALE.z, 0.4), 3.3, 8.6);

// The side halls: three walls, and the ribs of the far one.
for (const s of [-1, 1]) {
  const mid = s * 24;
  foot(box(s * 63, mid, 1.5, 26), 44);
  for (const e of [-1, 1]) {
    foot(box(s * 48, mid + e * 24.6, 15, 1.55), 44);
  }
  for (const z of [-23, -16, -8, 8, 16, 23]) {
    foot(box(s * 61.4, mid + s * z, 0.85, 1.25, 0.3), 4.8);
    add(box(s * 61.4, mid + s * z, 0.5, 0.8, 0.2), 4.8, 44);
  }
}

// The forge: a sill, two cheeks and a brow round the mouth.
const MOUTH = 3;
foot(box(58.8, FORGE.z, 3.25, 6.7, 0.9), FORGE.y, 'forge');
for (const s of [-1, 1]) {
  add(box(59, FORGE.z + s * 4.6, 3.1, 1.55), FORGE.y, 16.1, 'forge');
  add(box(57.2, FORGE.z + s * 6.8, 1.35, 0.85), 5, 8.3, 'forge');
}
add(box(59, FORGE.z, 3.1, 4.6), FORGE.y + 7, 16.1, 'forge');
add(box(59.8, FORGE.z, 1.8, 3.4), 16.1, 44, 'forge');

// The anvil: its block, waist and face, the horn, and the hammer on it.
foot(box(ANVIL.x, ANVIL.z, 2.55, 3.55, 0.5), 3.35);
add(box(ANVIL.x, ANVIL.z, 1.7, 2.6, 0.4), 3.35, 4.2, 'anvil');
add(box(ANVIL.x, ANVIL.z, 1.05, 1.8, 0.3), 4.2, 5.4, 'anvil');
add(box(ANVIL.x, ANVIL.z, 1.48, 3.12, 0.2), 5.4, 7.42, 'anvil');
add(bar(ANVIL.x, ANVIL.z - 3, ANVIL.x, ANVIL.z - 4.6, 0.75), 6.2, 7.3, 'anvil');
add(bar(ANVIL.x, ANVIL.z - 4.6, ANVIL.x, ANVIL.z - 6.3, 0.35), 6.6, 7.3, 'anvil');
add(bar(ANVIL.x - 0.05, ANVIL.z + 0.23, ANVIL.x + 0.45, ANVIL.z + 1.17, 0.8), 7.42, 8.95, 'anvil');
add(bar(ANVIL.x + 0.8, ANVIL.z + 0.4, ANVIL.x + 4.9, ANVIL.z - 1.8, 0.25), 7.4, 8.4, 'anvil');

// The well: a ring of stone you can fall into, and the frame over it.
ground.push(disc(WELL.x, WELL.z, 3.6));
add(ring(WELL.x, WELL.z, WELL.hole, 3.62), -1, WELL.y, 'well');
for (const s of [-1, 1]) {
  add(box(WELL.x, WELL.z + s * 3.2, 0.42, 0.42, 0.12), 5.2, 12.9);
}
add(box(WELL.x, WELL.z, 0.3, 3.9), 11.1, 11.7);

// Gongs: two posts and a beam each. The plates are tested apart.
for (const q of GONGS) {
  for (const s of [-1, 1]) {
    foot(box(-60.7, q.z + s * (q.r + 0.8), 0.4, 0.4, 0.1), GONG_Y + q.r + 1.4);
  }
  add(box(-60.7, q.z, 0.35, q.r + 1.4), GONG_Y + q.r + 0.9, GONG_Y + q.r + 1.6);
}

// The noon bell, wider towards its lip.
add(disc(BELL.x, BELL.z, 1.3), 18.4, 20.6, 'bell');
add(disc(BELL.x, BELL.z, 1.75), 17.4, 18.4, 'bell');
add(disc(BELL.x, BELL.z, 2.35), 16.5, 17.4, 'bell');
// The bridge, and the galleries along both walls.
add(box(0, 0, 26.2, 2.6), 29.6, 31.2);
for (const s of [-1, 1]) {
  add(box(s * 29, 0, 3.4, 64), 23.8, 24.8);
}

// How far every 25 cm square is from a list of shapes.
function field(shapes) {
  const f = new Float32Array(N).fill(FAR);
  for (const g of shapes) {
    const i0 = Math.max(0, Math.floor((g.at[0] - FAR + HALF_X) / CELL));
    const i1 = Math.min(NX - 1, Math.ceil((g.at[1] + FAR + HALF_X) / CELL));
    const j0 = Math.max(0, Math.floor((g.at[2] - FAR + HALF_Z) / CELL));
    const j1 = Math.min(NZ - 1, Math.ceil((g.at[3] + FAR + HALF_Z) / CELL));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const d = g.d((i + 0.5) * CELL - HALF_X, (j + 0.5) * CELL - HALF_Z);
        const k = j * NX + i;
        f[k] = d < f[k] ? d : f[k];
      }
    }
  }
  return f;
}
export const near = field(ground);
// The same for all that is high enough to hold back firelight.
export const shades = () => field(bodies.filter((b) => b.y0 < 10 && b.y1 >= 14));

// Metres of free room around a point; below zero is inside stone.
export function room(x, z) {
  const u = (x + HALF_X) / CELL - 0.5;
  const v = (z + HALF_Z) / CELL - 0.5;
  if (u < 0 || v < 0 || u >= NX - 1 || v >= NZ - 1) {
    return -1;
  }
  const i = u | 0;
  const j = v | 0;
  const fx = u - i;
  const fz = v - j;
  const k = j * NX + i;
  const a = near[k] + (near[k + 1] - near[k]) * fx;
  const b = near[k + NX] + (near[k + NX + 1] - near[k + NX]) * fx;
  return a + (b - a) * fz;
}

// True when nothing but air lies between two points on the floor.
function clear(x0, z0, x1, z1) {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.1);
  for (let k = 0; k < n; k++) {
    if (room(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n) <= 0) {
      return false;
    }
  }
  return true;
}

// Walks through the whole hall once. A corner no walker can get close
// to is filled with stone, so no coin can ever hide there.
const seen = new Uint8Array(N);
const px = (k) => ((k & MASK) + 0.5) * CELL - HALF_X;
const pz = (k) => ((k >> ROW) + 0.5) * CELL - HALF_Z;
{
  const list = [Math.floor((SPAWN.z + HALF_Z) / CELL) * NX + Math.floor((SPAWN.x + HALF_X) / CELL)];
  seen[list[0]] = 1;
  while (list.length > 0) {
    const k = list.pop();
    for (const q of [k - 1, k + 1, k - NX, k + NX]) {
      if (seen[q] === 0 && near[q] > BODY + 0.02) {
        seen[q] = 1;
        list.push(q);
      }
    }
  }
  const shut = [];
  for (let k = 0; k < N; k++) {
    if (seen[k] === 0 && near[k] > 0 && standBy(k) < 0) {
      shut.push(k);
    }
  }
  for (const k of shut) {
    near[k] = -0.05;
  }
}

// The nearest square to stand on that sees this one, or -1.
export function standBy(k, most = 5) {
  if (seen[k] === 1) {
    return k;
  }
  let best = 1e9;
  let at = -1;
  for (let j = -most; j <= most; j++) {
    for (let i = -most; i <= most; i++) {
      const q = k + j * NX + i;
      const d = i * i + j * j;
      if (seen[q] === 1 && d < best && clear(px(k), pz(k), px(q), pz(q))) {
        best = d;
        at = q;
      }
    }
  }
  return at;
}

export const stoneAt = (x, z) => room(x, z) <= 0;
export const blocked = (x, z, pad) => room(x, z) < pad;

// The way out of the nearest stone, as a direction on the floor.
export function away(x, z) {
  const gx = room(x + 0.2, z) - room(x - 0.2, z);
  const gz = room(x, z + 0.2) - room(x, z - 0.2);
  const l = Math.hypot(gx, gz) || 1;
  return [gx / l, gz / l];
}

// How high the arch of a side hall is, this far from its middle.
const archTop = (m) => 10.68 + Math.sqrt(Math.max(0, 1 - (m / 5.5) ** 2)) * 6.32;

// The forge mouth: a round arch over the sill.
export function inMouth(y, z, r) {
  const w = MOUTH - r;
  const dz = Math.abs(z - FORGE.z);
  const up = y - FORGE.y;
  if (dz > w || up < r * 0.5) {
    return false;
  }
  return up < 3.15 || (dz / w) ** 2 + ((up - 3.15) / (3.45 - r)) ** 2 < 1;
}

// Reports what a ball touches: what it is and which way it bounces.
const HIT = { kind: '', id: 0, x: 0, y: 0, z: 0, deep: 0 };
export function touch(x, y, z, r) {
  let best = r;
  HIT.kind = '';
  const set = (kind, id, nx, ny, nz, d) => {
    best = d;
    Object.assign(HIT, { kind, id, x: nx, y: ny, z: nz, deep: r - d });
  };
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const q = b.at;
    if (x < q[0] - r || x > q[1] + r || z < q[2] - r || z > q[3] + r || y > b.y1 + r || y < b.y0 - r) {
      continue;
    }
    const side = b.d(x, z);
    const over = Math.max(b.y0 - y, y - b.y1);
    const d = side > 0 && over > 0 ? Math.hypot(side, over) : Math.max(side, over);
    if (d >= best) {
      continue;
    }
    if (over > side) {
      set(b.kind, b.id, 0, y > b.y1 - 0.5 ? 1 : -1, 0, d);
      continue;
    }
    const gx = b.d(x + 0.05, z) - b.d(x - 0.05, z);
    const gz = b.d(x, z + 0.05) - b.d(x, z - 0.05);
    const l = Math.hypot(gx, gz) || 1;
    set(b.kind, b.id, gx / l, 0, gz / l, d);
  }
  // The forge face between its cheeks is open only in the mouth.
  if (x > 55.9 - r && x < 57 && Math.abs(z - FORGE.z) < 3.1 && y > FORGE.y && y < FORGE.y + 7 && 55.9 - x < best) {
    set(inMouth(y, z, r * 0.7) ? 'mouth' : 'forge', 0, -1, 0, 0, 55.9 - x);
  }
  for (let i = 0; i < GONGS.length && x < -60; i++) {
    const g = GONGS[i];
    const off = Math.hypot(z - g.z, y - GONG_Y) - g.r;
    const d = Math.max(off, Math.abs(x + 60.45) - 0.2);
    if (d < best) {
      set('gong', i, 1, 0, 0, d);
    }
  }
  const ax = Math.abs(x);
  if (ax > 31.4 - r && ax < 35.1 + r && y > 10 && byWing(x, z) && y > archTop(offBay(z)) - r) {
    const out = ax < 33.2 ? ax - 31.4 : 35.1 - ax;
    set('stone', 0, (ax < 33.2 ? -1 : 1) * Math.sign(x), 0, 0, -out);
  }
  return HIT.kind === '' ? null : HIT;
}
