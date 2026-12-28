// Plays the whole game without graphics to check balance and speed.
// It gets no hint: it clears a grid until it sees the stone's shimmer.
import { Game } from '../src/game.js';
import { BAGS, CREW, SPEED, UPGRADES } from '../src/economy.js';
import { SCALE, SPIRES, bedAt } from '../src/world.js';
import { blocked } from '../src/solid.js';

// From this tool on the bot goes looking for the stone.
const HARD_TOOL = 7;
const SKILL = 0.5;
const seed = Number(process.argv[2] || 1);
const limit = Number(process.argv[3] || 200) * 60;
const g = new Game(seed);
let found = 0;
g.on.found = () => {
  found = g.time;
};
const log = [];
let bursts = 0;
let burstPay = 0;
let first = 0;
let crewBursts = 0;
g.on.burst = (at, pay, combo, own) => {
  first = first || g.time;
  crewBursts += own === 'crew' ? 1 : 0;
  bursts++;
  burstPay += pay;
};
// Who earned what, to see which part of the game carries it.
const from = { powers: 0, crew: 0, finds: 0 };
const smash = g.smash.bind(g);
g.smash = (...q) => {
  const was = g.earned;
  const v = smash(...q);
  from.powers += g.earned - was;
  return v;
};
const dwarf = g.dwarfDig.bind(g);
g.dwarfDig = (...q) => {
  const was = g.earned;
  dwarf(...q);
  from.crew += g.earned - was;
};
g.on.treasure = (id, t, v) => {
  from.finds += v;
};
const share = (v) => `${((v / g.earned) * 100).toFixed(0)}%`;
const used = {};
g.on.power = (id) => {
  used[id] = (used[id] || 0) + 1;
};
const marks = [];
g.on.mark = (m) => marks.push(`${m}% ${(g.time / 60).toFixed(0)}m`);
let maxStep = 0;
let sumStep = 0;
let steps = 0;
let slow = 0;
const begin = performance.now();

function wait(sec) {
  for (let t = 0; t < sec; t += 1 / 60) {
    const a = performance.now();
    g.update(1 / 60);
    // The page clears these when it sends the gold to the screen.
    g.gold.dirty.fill(0);
    g.gold.coreDirty.fill(0);
    const ms = performance.now() - a;
    slow += ms > 6 ? 1 : 0;
    maxStep = Math.max(maxStep, ms);
    sumStep += ms;
    steps++;
  }
}

function walk(x, z) {
  g.slam = 0;
  const d = Math.hypot(g.p.x - x, g.p.z - z);
  wait((d * 1.15) / SPEED[g.lvl.boots]);
  g.p.x = x;
  g.p.z = z;
  g.p.y = g.ground(x, z);
  wait(1 / 60);
}

let lastPower = -9;

function swingAt(x, z, spread) {
  g.aim.hit = true;
  g.aim.x = x + (Math.random() - 0.5) * spread;
  g.aim.z = z + (Math.random() - 0.5) * spread;
  // Half the time it hits the soft spot, like a decent player.
  if (g.plateAt(g.aim.x, g.aim.z) === g.spot.p && Math.random() < SKILL) {
    g.aim.x = g.spot.x;
    g.aim.z = g.spot.z;
  }
  const on = g.plateAt(g.aim.x, g.aim.z);
  const plate = on >= 0 && !g.locked(on);
  const before = bursts;
  const c = g.swing();
  // A person needs a moment between two powers.
  if (g.time - lastPower > 3) {
    for (const id of ['keg', 'slam', 'throw', 'rush', 'horn', 'dragon', 'arrow', 'rain']) {
      if (g.use(id, 0, -0.6, -0.8)) {
        lastPower = g.time;
        break;
      }
    }
  }
  if (g.slam) {
    g.landSlam();
  }
  wait(g.period());
  return plate || bursts > before ? 9999 : c;
}

const cheapest = () => {
  const open = UPGRADES.filter((u) => g.open(u) && g.cost(u.id) < Infinity);
  open.sort((a, b) => g.cost(a.id) - g.cost(b.id));
  return open[0];
};

function shop() {
  walk(SCALE.x + 3, SCALE.z);
  let u = cheapest();
  while (u && g.cost(u.id) <= g.purse) {
    g.buy(u.id);
    if (u.id === 'tool' || u.id === 'crew') {
      log.push(`${(g.time / 60).toFixed(1).padStart(5)}m  ${u.label(g.lvl[u.id]).padEnd(18)} plates ${share(burstPay)} powers ${share(from.powers)} crew ${share(from.crew)} treasure ${share(from.finds)}`);
      console.log(log.at(-1));
    }
    u = cheapest();
  }
  wait(1.5);
}

// Grid over the deep part of the hall, nearest rows first.
const grid = [];
for (let z = 10; z >= -46; z -= 5) {
  for (let x = -25; x <= 25; x += 5) {
    // The stone is never under the sleeper or a spire.
    if (!blocked(x, z, 0.5) && bedAt(x, z) < 0.1 && g.gold.core[g.gold.index(x, z)] < 5) {
      grid.push([x, z]);
    }
  }
}
// Then the side halls and the front, where the stone may lie too.
const more = (x0, x1, z0, z1) => {
  for (let z = z1; z >= z0; z -= 5) {
    for (let x = x1; x >= x0; x -= 5) {
      const k = g.gold.index(x, z);
      if (!blocked(x, z, 0.5) && bedAt(x, z) < 0.1 && g.gold.core[k] < 5 && g.gold.core[k] > 1.2) {
        grid.push([x, z]);
      }
    }
  }
};
more(-25, 25, 11, 34);
more(38, 60, 2, 46);
more(-60, -38, -46, -4);
for (const q of g.gold.lumps) {
  grid.push(q);
}
// It goes for the spires first when it can break them in good time.
const spires = SPIRES.map((q) => [q[0], q[1]]);
let spot = 0;
let cell = 0;
let swings = 0;
let sweepAt = 0;
while (!g.found && g.time < limit && performance.now() - begin < 70000) {
  const hard = g.lvl.tool >= HARD_TOOL;
  let x = 0;
  let z = 0;
  if (hard) {
    sweepAt = sweepAt || g.time;
    [x, z] = grid[cell % grid.length];
  } else {
    // Digs near the scale first and goes deeper as that runs out.
    let tries = 0;
    do {
      spot++;
      tries++;
      const wide = Math.min(1, tries / 400);
      x = Math.sin(spot * 1.7) * (11 + 16 * wide);
      z = 34 - ((spot * 1.3) % (30 + 50 * wide));
    } while (tries < 4000 && (blocked(x, z, 1) || (g.gold.loose(x, z) < 0.5 && (g.plateAt(x, z) < 0 || g.locked(g.plateAt(x, z))))));
  }
  if (!hard && spires.length > 0 && spot % 3 === 0) {
    [x, z] = spires[0];
    if (g.plateAt(x, z) < 0) {
      spires.shift();
    }
  }
  walk(x + 2, z + 2);
  let dry = 0;
  while (!g.found && dry < 5) {
    if (hard) {
      const near = Math.hypot(x - g.stone.x, z - g.stone.z) < 3.4;
      if (g.gold.at(x, z) < 2.1 && near) {
        x = g.stone.x;
        z = g.stone.z;
      } else if (g.gold.at(x, z) < 2.1) {
        cell++;
        break;
      }
    }
    const c = swingAt(x, z, hard ? 0.6 : 1);
    swings++;
    dry = c < 20 ? dry + 1 : 0;
    const full = g.bag >= BAGS[g.lvl.bag];
    const next = cheapest();
    if (full || (g.lvl.ravens > 0 && next && g.purse > g.cost(next.id) * 1.5)) {
      break;
    }
  }
  if (g.bag >= BAGS[g.lvl.bag] * 0.8 || (cheapest() && g.purse > g.cost(cheapest().id) * 1.5)) {
    shop();
  }
}

const coins = (v) => Math.round(v * 2000).toLocaleString('en');
console.log('seed', seed, 'coins at start', coins(g.startVolume), 'moved', coins(g.gold.removed), 'swings', swings);
console.log('found at', (found / 60).toFixed(1), 'min, search began', (sweepAt / 60).toFixed(1), 'earned', g.earned.toExponential(2), 'crew', CREW[g.lvl.crew]);
console.log('stone', g.stone.x.toFixed(1), g.stone.z.toFixed(1), 'gold over it', g.gold.at(g.stone.x, g.stone.z).toFixed(2), 'grid cell', cell, 'of', grid.length);
console.log('left to buy', UPGRADES.filter((u) => g.cost(u.id) < Infinity).map((u) => `${u.id}${g.lvl[u.id]}/${u.cost.length}`).join(' '));
console.log('plates', bursts, 'paid', ((burstPay / g.earned) * 100).toFixed(0) + '%', '| powers', share(from.powers), 'crew', share(from.crew), '| dug', g.dugPart().toFixed(1) + '%', '| rewards', marks.join(', '), '| powers', JSON.stringify(used));
console.log('first burst', (first / 60).toFixed(1), 'min, crew broke', crewBursts, 'plates');
console.log('secrets on the way', Object.keys(g.secrets).join(' ') || 'none', '| idols', g.idols);
console.log('step avg ms', (sumStep / steps).toFixed(3), 'max', maxStep.toFixed(2), 'over 6 ms', slow, 'of', steps, 'wall s', ((performance.now() - begin) / 1000).toFixed(1));
