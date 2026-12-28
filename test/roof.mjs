// Holds the roof the game believes in against the real models.
import { readFileSync } from 'node:fs';
import { Game } from '../src/game.js';
import { HALF_X, HALF_Z } from '../src/world.js';
import { blocked } from '../src/solid.js';
import * as M from '../src/models.js';

const buf = readFileSync(new URL('../public/models.bin', import.meta.url));
const raw = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
const n = new DataView(raw).getUint32(0, true);
const head = JSON.parse(buf.subarray(4, 4 + n).toString());
const g = new Game(1);
const W = HALF_X * 2;
const D = HALF_Z * 2;
// The lowest thing hanging over every square metre, from 17 m up.
const low = new Float32Array(W * D).fill(99);
const mark = (x, y, z) => {
  const i = Math.floor(x + HALF_X);
  const j = Math.floor(z + HALF_Z);
  if (i >= 0 && j >= 0 && i < W && j < D && y > (Number(process.env.FROM) || 17)) {
    low[j * W + i] = Math.min(low[j * W + i], y);
  }
};
for (const k of M.kit(g)) {
  const l = head[k.name]?.lods[0];
  if (!l || k.name === 'pillar' || k.name === 'king') {
    continue;
  }
  const P = new Int16Array(raw, 4 + n + l.p, l.v * 4);
  const X = l.w === 2 ? new Uint16Array(raw, 4 + n + l.x, l.i) : new Uint32Array(raw, 4 + n + l.x, l.i);
  for (const [ax, ay, az, turn] of k.at) {
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const at = (v) => {
      const x = P[v * 4] / 400;
      const z = P[v * 4 + 2] / 400;
      return [x * c + z * s + ax, P[v * 4 + 1] / 400 + ay, z * c - x * s + az];
    };
    for (let t = 0; t < X.length; t += 3) {
      const [a, b, d] = [at(X[t]), at(X[t + 1]), at(X[t + 2])];
      const m = Math.min(60, Math.ceil(Math.max(Math.hypot(a[0] - b[0], a[2] - b[2]), Math.hypot(a[0] - d[0], a[2] - d[2]), Math.hypot(b[0] - d[0], b[2] - d[2])) * 1.5) + 1);
      for (let u = 0; u <= m; u++) {
        for (let v = 0; v <= m - u; v++) {
          const p = u / m;
          const q = v / m;
          const r = 1 - p - q;
          mark(a[0] * r + b[0] * p + d[0] * q, a[1] * r + b[1] * p + d[1] * q, a[2] * r + b[2] * p + d[2] * q);
        }
      }
    }
  }
}
export { low, W, D };
if (process.argv[2] === 'map') {
  for (const z of [-60, -45, -24, -8, 0, 8, 24, 45, 56, 62]) {
    let s = '';
    for (let x = -62; x <= 62; x += 4) {
      const v = low[(z + HALF_Z) * W + x + HALF_X];
      s += (blocked(x, z, 0.1) ? '#' : '') + (v > 90 ? '--' : v.toFixed(0)) + ' ';
    }
    console.log(String(z).padStart(4), s);
  }
}
if (process.argv[2] === 'edge') {
  for (let x = 0; x <= 37; x++) {
    let a = 99;
    let b = 99;
    for (let z = -60; z < 60; z++) {
      if (Math.abs(z) > 5) {
        a = Math.min(a, low[(z + HALF_Z) * W + x + HALF_X]);
        b = Math.min(b, low[(z + HALF_Z) * W - x - 1 + HALF_X]);
      }
    }
    console.log(x, a.toFixed(1), b.toFixed(1));
  }
}
if (process.argv[2] === 'arch') {
  for (const x of [29, 30, 31, 32, 33, 34, 35, 36]) {
    console.log(x, [...Array(16)].map((q, z) => low[(16 + z + HALF_Z) * W + x + HALF_X].toFixed(0)).join(' '));
  }
}
if (!process.argv[2]) {
  // The roof line may never lie above real stone.
  const { roofAt } = await import('../src/world.js');
  const over = new Map();
  for (let j = 0; j < D; j++) {
    for (let i = 0; i < W; i++) {
      const x = i + 0.5 - HALF_X;
      const z = j + 0.5 - HALF_Z;
      if (!blocked(x, z, 0.4) && low[j * W + i] < 90 && roofAt(x, z) - 0.35 > low[j * W + i]) {
        const k = `${low[j * W + i].toFixed(0)} m`;
        over.set(k, [...(over.get(k) || []), `${x},${z}`]);
      }
    }
  }
  for (const [k, v] of [...over].sort()) {
    console.log('stone at', k, 'under the line', v.length, v.slice(0, 6).join(' '));
  }
  // Someone who jumps all the time, everywhere, for ten minutes.
  let worst = -9;
  g.secrets.floor = 1;
  g.lvl.boots = 4;
  g.lvl.cloak = 1;
  let a = 0;
  for (let t = 0; t < 36000; t++) {
    if (t % 120 === 0) {
      a = (t * 7.13) % 6.283;
    }
    g.move(1 / 60, Math.sin(a), Math.cos(a), t % 12 < 6);
    if (!g.p.ground) {
      worst = Math.max(worst, g.p.y + 1.62 - roofAt(g.p.x, g.p.z));
    }
    if (blocked(g.p.x, g.p.z, 0)) {
      console.log('in stone', g.p.x, g.p.z);
      break;
    }
  }
  console.log('eyes at most', worst.toFixed(2), 'm over the roof line; must stay below 0. top', g.p.y.toFixed(1));
}
