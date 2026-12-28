// Walks over the dunes and measures how much the eyes shake, in cm.
import { Game } from '../src/game.js';
import { SPEED } from '../src/economy.js';


const FPS = 120;
const seed = Number(process.argv[2] || 1);
const BOOTS = process.argv[3] ? [Number(process.argv[3])] : [0, SPEED.length - 1];
const ROUTES = [[2, 40, 0, -1], [-10, 30, 0, -1], [10, -8, 0, 1], [-24, -30, 0, 1]];

// What is left of the path once the slow rise of the dunes is gone.
function shake(ys) {
  const half = Math.round(FPS * 0.06);
  let sum = 0;
  let top = 0;
  for (let i = half; i < ys.length - half; i++) {
    let mean = 0;
    for (let k = -half; k <= half; k++) {
      mean += ys[i + k];
    }
    const off = ys[i] - mean / (half * 2 + 1);
    sum += off * off;
    top = Math.max(top, Math.abs(off));
  }
  return [Math.sqrt(sum / (ys.length - half * 2)) * 100, top * 100];
}

function walk(tool, boots, swarm) {
  const g = new Game(seed);
  g.lvl.tool = tool;
  g.lvl.boots = boots;
  g.lvl.bag = 7;
  g.secrets.swarm = swarm;
  g.lockPlates();
  const all = [];
  let got = 0;
  let under = 9;
  g.on.swarm = (n) => {
    got += n;
  };
  for (const [x, z, dx, dz] of ROUTES) {
    g.p.x = x;
    g.p.z = z;
    g.p.y = g.ground(x, z);
    g.p.ground = true;
    g.bag = 0;
    const ys = [];
    let stride = 0;
    // There and back, so the trench of the first pass counts too.
    for (let i = 0; i < FPS * 5; i++) {
      const s = i < FPS * 2.5 ? 1 : -1;
      const ox = g.p.x;
      const oz = g.p.z;
      g.move(1 / FPS, dx * s, dz * s, false);
      const d = Math.hypot(g.p.x - ox, g.p.z - oz);
      stride += d;
      g.sweep(d);
      if (stride > 1.5) {
        stride = 0;
        g.step();
      }
      g.update(1 / FPS);
      ys.push(g.p.y);
      under = Math.min(under, g.p.y + 1.7 - g.ground(g.p.x, g.p.z));
    }
    all.push(shake(ys));
  }
  const mean = all.reduce((a, b) => a + b[0], 0) / all.length;
  const top = Math.max(...all.map((a) => a[1]));
  return `${mean.toFixed(2)} avg ${top.toFixed(1)} worst, eye at least ${under.toFixed(2)} m up, ${Math.round(got / 20)} coins/s`;
}

for (const boots of BOOTS) {
  for (const tool of [0, 4, 8]) {
    console.log(`boots ${boots} tool ${tool} | perk off ${walk(tool, boots, 0)} | on ${walk(tool, boots, 1)}`);
  }
}
