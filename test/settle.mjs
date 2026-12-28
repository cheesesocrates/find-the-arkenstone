// Checks that a fresh hall comes fully to rest before play.
import { Gold } from '../src/gold.js';
for (const seed of process.argv.slice(2).map(Number)) {
  const t = performance.now();
  const g = new Gold(seed);
  const ms = performance.now() - t;
  let extra = 0;
  while (g.count > 0 && extra < 6000) {
    g.step(5000);
    extra++;
  }
  console.log('seed', seed, 'build ms', ms.toFixed(0), 'extra steps to rest', extra);
}
