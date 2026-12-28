// Uses every skill at its lowest and highest level and looks for trouble.
// Give a part: "up" upgrades, "powers", "secrets" or "all" together.
import { Game } from '../src/game.js';
import { POWERS, SECRETS, SPEED, TOOLS, UPGRADES } from '../src/economy.js';
import { blocked } from '../src/solid.js';

const FPS = 60;
const part = process.argv[2] || 'up';
const only = process.argv[3];
const TOP = Object.fromEntries(UPGRADES.map((u) => [u.id, u.cost.length]));
let bad = 0;

function setup(tool, change) {
  const g = new Game(3);
  g.lvl.tool = tool;
  g.lvl.bag = tool === 0 ? 0 : TOP.bag;
  change(g);
  g.lockPlates();
  g.setCrew();
  g.p.wasG = null;
  g.p.x = 2;
  g.p.z = 24;
  g.p.y = g.ground(2, 24);
  g.p.ground = true;
  return g;
}

// Walks a square, swings, jumps now and then, and uses the powers.
function play(name, g, sec, use = []) {
  const r = { drop: 0, shake: 0, under: 9, slow: 0, over: 0, frames: 0 };
  const was = [];
  let phase = 0;
  let stride = 0;
  const from = g.earned;
  g.restless = false;
  for (let i = 0; i < sec * FPS; i++) {
    const t = i / FPS;
    const a = Math.floor(t / 2.2) * 1.5708;
    const dx = Math.sin(a);
    const dz = -Math.cos(a);
    const begin = performance.now();
    const ox = g.p.x;
    const oz = g.p.z;
    const jump = t % 3 > 2.6 || (g.secrets.floor && t % 3 > 2.2 && i % 8 < 4);
    g.move(1 / FPS, dx, dz, jump);
    const d = Math.hypot(g.p.x - ox, g.p.z - oz);
    if (g.p.ground) {
      stride += d;
      g.sweep(d);
      if (stride > 1.5) {
        stride = 0;
        g.step();
      }
    }
    g.look(g.p.x, g.p.y + 1.62, g.p.z, dx * 0.85, -0.5, dz * 0.85, 1 / FPS);
    g.hands(1 / FPS, true);
    phase += 1 / FPS / g.period();
    if (phase > 1) {
      phase -= 1;
      g.swing();
    }
    for (const id of use) {
      g.use(id, dx * 0.9, id === 'arrow' ? -0.1 : 0.1, dz * 0.9);
    }
    g.update(1 / FPS);
    g.gold.dirty?.fill?.(0);
    const ms = performance.now() - begin;
    r.slow = Math.max(r.slow, i > 10 ? ms : 0);
    r.over += i > 10 && ms > 8 ? 1 : 0;
    r.frames++;
    r.under = Math.min(r.under, g.p.y + 1.62 - g.gold.at(g.p.x, g.p.z));
    if (g.p.ground) {
      was.push(g.p.y);
      const n = was.length;
      if (n > 4) {
        // How hard the view is thrown about, in cm per frame squared.
        r.shake = Math.max(r.shake, Math.abs(was[n - 1] - 2 * was[n - 2] + was[n - 3]) * 100);
        r.drop = Math.max(r.drop, Math.abs(was[n - 1] - was[n - 2]) * 100);
      }
    } else {
      was.length = 0;
    }
  }
  let holes = 0;
  let sick = 0;
  for (let k = 0; k < g.gold.h.length; k++) {
    sick += Number.isFinite(g.gold.h[k]) ? 0 : 1;
    holes += g.gold.solid[k] === 0 && g.gold.h[k] < g.gold.bed[k] - 0.01 ? 1 : 0;
  }
  const notes = [];
  if (sick > 0 || !Number.isFinite(g.earned) || !Number.isFinite(g.purse) || !Number.isFinite(g.p.y)) {
    notes.push(`BROKEN NUMBERS ${sick}`);
  }
  if (holes > 0) {
    notes.push(`${holes} squares under the floor`);
  }
  if (r.under < 0.6) {
    notes.push(`eyes ${r.under.toFixed(2)} m from the gold`);
  }
  if (r.shake > 9) {
    notes.push(`view thrown ${r.shake.toFixed(0)} cm`);
  }
  if (r.over > 2) {
    notes.push(`${r.over} slow frames`);
  }
  if (blocked(g.p.x, g.p.z, 0.2)) {
    notes.push('stuck in stone');
  }
  bad += notes.length > 0 ? 1 : 0;
  console.log(`${name.padEnd(26)} earned ${(g.earned - from + g.bagValue).toExponential(1)} drop ${r.drop.toFixed(0)} shake ${r.shake.toFixed(1)} up ${r.under.toFixed(2)} max ${r.slow.toFixed(1)} ms ${notes.length > 0 ? `<< ${notes.join(', ')}` : ''}`);
}

const pick = (id) => !only || only.split(',').includes(id);

if (part === 'up') {
  for (const u of UPGRADES.filter((q) => pick(q.id))) {
    for (const [n, tool] of [[1, 0], [TOP[u.id], 0], [TOP[u.id], 8]]) {
      const g = setup(tool, (q) => {
        q.lvl[u.id] = n;
        q.lvl[u.need || 'grip'] = Math.max(1, q.lvl[u.need || 'grip']);
      });
      play(`${u.id} ${n} tool ${g.lvl.tool}`, g, 7, u.group === 1 ? [u.need === 'keg' ? 'keg' : u.need === 'throw' ? 'throw' : u.id] : []);
    }
  }
}
if (part === 'powers') {
  for (const w of POWERS.filter((q) => pick(q.id))) {
    for (const tool of [0, 8]) {
      const g = setup(tool, (q) => {
        const n = tool === 0 ? 1 : TOP[w.id] || 1;
        q.lvl[w.id] = n;
        q.lvl.crew = tool === 0 ? 1 : TOP.crew;
        q.lvl.split = tool === 0 ? 0 : TOP.split;
        q.lvl.bounce = tool === 0 ? 0 : TOP.bounce;
        q.lvl.boots = tool === 0 ? 0 : SPEED.length - 1;
        for (const s of SECRETS) {
          q.secrets[s.id] = ['dragon', 'arrow', 'code', 'gongs'].includes(s.id) ? 1 : q.secrets[s.id];
        }
      });
      play(`${w.id} ${tool === 0 ? 'min' : 'max'}`, g, 9, [w.id]);
    }
  }
}
if (part === 'secrets') {
  for (const s of SECRETS.filter((q) => pick(q.id))) {
    for (const tool of [0, 8]) {
      const g = setup(tool, (q) => {
        q.lvl.crew = tool === 0 ? 1 : 5;
        q.lvl.boots = tool === 0 ? 0 : SPEED.length - 1;
        q.lvl.keg = 1;
        q.lvl.throw = 1;
      });
      g.reveal(s.id);
      play(`${s.id} tool ${tool}`, g, 9, s.id === 'duck' ? ['keg'] : s.id === 'lunch' ? ['throw'] : []);
    }
  }
}
if (part === 'all') {
  for (const secrets of [0, 1]) {
    const g = setup(TOOLS.length - 1, (q) => {
      for (const u of UPGRADES) {
        q.lvl[u.id] = TOP[u.id];
      }
    });
    if (secrets) {
      for (const s of SECRETS) {
        g.reveal(s.id);
      }
    }
    play(`everything, secrets ${secrets}`, g, 25, POWERS.map((q) => q.id));
  }
}
console.log(bad, 'need a look');
