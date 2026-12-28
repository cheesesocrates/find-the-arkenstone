// With a full bag you still dig, but no coin is kept or paid.
import { Game } from '../src/game.js';
import { BAGS } from '../src/economy.js';

const g = new Game(Number(process.argv[2] || 1));
let digs = 0;
let finds = 0;
let bad = 0;
let kept = 0;
g.on.dig = (a, coins, got) => {
  digs += coins > 0 ? 1 : 0;
  kept += got;
};
g.on.treasure = () => {
  finds++;
};
const spots = g.treasure.filter((t) => t.type < 8 && t.z < 40).slice(0, 200);
for (const tool of [0, 3, 8]) {
  for (const bag of [0, 3, 7]) {
    g.lvl.tool = tool;
    g.lvl.bag = bag;
    g.lockPlates();
    for (const t of spots) {
      g.bag = BAGS[bag];
      g.bagValue = 5;
      g.p.x = t.x;
      g.p.z = t.z + 1.5;
      Object.assign(g.aim, { hit: true, x: t.x, y: g.gold.at(t.x, t.z), z: t.z, who: -1, pet: false, arrow: false });
      g.swing();
      bad += g.bag !== BAGS[bag] || g.bagValue !== 5 ? 1 : 0;
      g.bag = BAGS[bag] - 7;
      g.swing();
      bad += g.bag > BAGS[bag] ? 1 : 0;
    }
  }
}
console.log('digs', digs, '| coins kept', kept, '| treasure found', finds, '| rule broken', bad);
