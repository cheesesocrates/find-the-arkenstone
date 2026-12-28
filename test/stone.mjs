// Many rounds: the stone lies in the hardest gold, anywhere on the map,
// and can be dug free. node test/stone.mjs <first> <rounds> <dig>
import { Game } from '../src/game.js';
import { BAGS, GRADES } from '../src/economy.js';
import { blocked } from '../src/solid.js';

const first = Number(process.argv[2] || 1);
const rounds = Number(process.argv[3] || 12);
const dig = Number(process.argv[4] || 3);
const spots = [];
let bad = 0;
let dug = 0;
for (let n = 0; n < rounds; n++) {
  const g = new Game(first + n * 7919);
  const s = g.stone;
  const k = g.gold.index(s.x, s.z);
  spots.push([s.x, s.z]);
  const left = g.gold.left(k);
  const hard = left - (Math.ceil((left - 1.5) / 1.1 - 1e-6) * 1.1);
  if (blocked(s.x, s.z, 1) || left < 1.6 || g.gold.h[k] < 2.2 + s.y || hard > GRADES[0].left) {
    bad++;
    console.log('bad place', g.seed, s, left);
  }
  if (n >= dig) {
    continue;
  }
  for (const tool of process.argv[5] ? [6] : [6, 7]) {
    g.lvl.tool = tool;
    g.lockPlates();
    for (let i = 0; i < 700 && !g.found; i++) {
      g.bag = 0;
      const a = i * 2.4;
      const off = i % 4 === 0 ? 0 : 1.6;
      Object.assign(g.aim, { hit: true, x: s.x + Math.cos(a) * off, z: s.z + Math.sin(a) * off, y: 1, who: -1, pet: false, arrow: false });
      g.p.x = s.x + 2;
      g.p.z = s.z + 2;
      g.p.y = g.ground(g.p.x, g.p.z);
      g.swing();
      for (let t = 0; t < 6; t++) {
        g.update(1 / 30);
      }
    }
    if (tool === 6 && g.found) {
      bad++;
      console.log('found with too weak a tool', g.seed);
    }
  }
  dug += g.found ? 1 : 0;
  if (!g.found && !process.argv[5]) {
    bad++;
    console.log('could not be dug free', g.seed, s, g.gold.at(s.x, s.z));
  }
}
console.log('rounds', rounds, 'dug free', dug, 'of', Math.min(dig, rounds), 'wrong', bad, '|', spots.map((q) => q.map((v) => v.toFixed(0)).join(',')).join(' '));
