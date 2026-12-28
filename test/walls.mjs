// Checks that no gold sits inside stone, and lists the size of the hoard.
import { Gold } from '../src/gold.js';
import { MASK, ROW, HALF_X } from '../src/world.js';
import { stoneAt } from '../src/solid.js';
for (const seed of process.argv.slice(2).map(Number)) {
  const g = new Gold(seed);
  let inside = 0;
  let under = 0;
  for (let k = 0; k < g.h.length; k++) {
    under += g.h[k] < g.bed[k] - 1e-4 || g.core[k] > g.h[k] + 1e-4 ? 1 : 0;
    inside += g.solid[k] === 1 && !stoneAt(((k & MASK) + 0.5) / 4 - HALF_X, ((k >> ROW) + 0.5) / 4 - 64) ? 1 : 0;
  }
  let bare = 0;
  for (let p = 0; p < g.cells.length; p++) {
    bare += g.home[p] >= 0 && g.bare(p) ? 1 : 0;
  }
  const before = g.volume();
  for (let i = 0; i < 400; i++) {
    g.dig(-12.5 + (i % 5), 16 + (i % 7), 2, 2);
    g.step(9000);
    g.meetWalls();
  }
  const lost = before - g.volume() - g.dug;
  console.log('seed', seed, 'coins', Math.round(before * 2000).toLocaleString('en'), 'wrong cells', inside + under, 'bare plates', bare, 'gold lost to stone', lost.toFixed(3));
}
