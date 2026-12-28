// Digs up the whole hoard: every last coin must be within reach.
import { Game } from '../src/game.js';
import { room, standBy } from '../src/solid.js';
import { CELL, HALF_X, HALF_Z, MASK, ROW } from '../src/world.js';

const seed = Number(process.argv[2] || 1);
const g = new Game(seed);
const G = g.gold;
const cx = (k) => ((k & MASK) + 0.5) * CELL - HALF_X;
const cz = (k) => ((k >> ROW) + 0.5) * CELL - HALF_Z;

// 1. Every open square has a place to stand that sees it.
let open = 0;
let lost = 0;
for (let k = 0; k < G.h.length; k++) {
  if (G.solid[k] === 0) {
    open++;
    lost += standBy(k) < 0 ? 1 : 0;
  }
}
console.log('seed', seed, '| open squares', open, '| out of reach', lost);

function tick() {
  g.update(1 / 60);
  G.dirty.fill(0);
  G.coreDirty.fill(0);
}

// 2. Clears the hall in rough, leaving a hundredth part in heaps.
g.lvl.tool = 8;
g.lvl.bag = 7;
g.lockPlates();
for (let k = 0; k < G.h.length; k++) {
  if (G.solid[k] === 0) {
    const keep = Math.sin(k * 0.013) + Math.sin((k >> ROW) * 0.11) > 1.7 || room(cx(k), cz(k)) < 0.3 ? 0.5 : 0.02;
    const to = Math.min(G.h[k], G.bed[k] + keep);
    const got = (G.h[k] - to) * CELL * CELL;
    G.core[k] = G.bed[k];
    G.h[k] = to;
    G.dug += got;
    G.removed += got;
  }
}
G.touchAll();
G.meetWalls();
for (let i = 0; i < 90; i++) {
  tick();
}
console.log('rough:', g.dugPart().toFixed(2), '% dug,', Math.round(G.rest * 2000).toLocaleString('en'), 'coins left');

if (process.argv[3] === 'crew') {
  // 3a. The crew alone must finish it, corners and all.
  g.lvl.crew = 7;
  g.lvl.ale = 5;
  g.setCrew();
  const t0 = g.time;
  while (G.rest > 0 && g.time - t0 < 1200) {
    tick();
  }
  console.log('crew of 75:', g.dugPart(), '% after', Math.round((g.time - t0) / 60), 'min, squares left', G.rest > 0 ? G.spots.length : 0);
} else {
  // 3b. By hand, with real aiming and the first tool.
  g.lvl.tool = 0;
  g.lockPlates();
  let swings = 0;
  let missed = 0;
  while (G.rest > 0 && swings < 60000) {
    const list = G.spots.filter((k) => G.h[k] - G.bed[k] > 0.05);
    if (list.length === 0) {
      tick();
      swings++;
      continue;
    }
    for (const k of list) {
      const at = standBy(k);
      const p = g.p;
      p.x = cx(at);
      p.z = cz(at);
      p.y = g.ground(p.x, p.z);
      p.wasG = null;
      // Looks at the square, or at a hand's width beside it.
      for (const [ox, oz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
        const x = cx(k) + ox;
        const z = cz(k) + oz;
        const y = G.at(x, z);
        const e = p.y + 1.62;
        const d = Math.hypot(x - p.x, y - e, z - p.z) || 1;
        g.look(p.x, e, p.z, (x - p.x) / d, (y - e) / d, (z - p.z) / d);
        if (g.aim.hit) {
          break;
        }
      }
      missed += g.aim.hit ? 0 : 1;
      g.bag = 0;
      g.swing();
      swings++;
      if (swings % 3 === 0) {
        tick();
      }
    }
  }
  console.log('by hand:', g.dugPart(), '% after', swings, 'swings,', missed, 'could not be aimed at');
}
