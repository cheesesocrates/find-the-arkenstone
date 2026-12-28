// How exact the secrets are: real hits must count, near misses must not.
import { Game } from '../src/game.js';
import { blocked } from '../src/solid.js';
import { TARGETS } from '../src/flight.js';
import { rng } from '../src/world.js';

const EYE = 1.62;
const g = new Game(Number(process.argv[2] || 1));
const only = process.argv[3];
const r = rng(5);
g.setCrew();
g.lvl.crew = 1;
g.lvl.throw = 1;
g.lvl.keg = 1;
g.setCrew();
const NAME = { well: 'well', mouth: 'forge', bell: 'bell', fire: 'megacook' };

// Throws once and says what was struck first.
function shoot(what, from, at) {
  const p = g.p;
  p.x = from[0];
  p.z = from[1];
  p.y = g.ground(p.x, p.z);
  g.secrets = {};
  g.kegs = [];
  g.airborne = [];
  g.ready = {};
  g.rung = 0;
  g.rungAt = -99;
  let rang = -1;
  let raps = 0;
  g.on.gong = (i) => {
    rang = rang < 0 ? i : rang;
  };
  g.on.knock = () => {
    raps++;
  };
  const e = p.y + EYE;
  const d = Math.hypot(at[0] - p.x, at[1] - e, at[2] - p.z);
  g.use(what, (at[0] - p.x) / d, (at[1] - e) / d, (at[2] - p.z) / d);
  for (let t = 0; t < 6 && (g.kegs.length > 0 || g.airborne.length > 0); t += 1 / 60) {
    g.time += 1 / 60;
    g.stepKeg();
    g.stepGreg();
  }
  return { rang, raps, won: Object.keys(g.secrets) };
}

function counts(q, s) {
  return q.kind === 'gong' ? s.rang === q.id : q.kind === 'door' ? s.raps > 0 : s.won.includes(NAME[q.kind]);
}

for (const kind of ['well', 'mouth', 'bell', 'door', 'gong', 'fire']) {
  if (only && only !== kind) {
    continue;
  }
  for (const what of ['throw', 'keg']) {
    // The forge wants powder, the well wants a dwarf.
    if ((kind === 'mouth' && what === 'throw') || (kind === 'well' && what === 'keg')) {
      continue;
    }
    let hit = 0;
    let seen = 0;
    let wrong = 0;
    let wide = 0;
    const list = TARGETS.filter((q) => q.kind === kind);
    for (let n = 0; n < 4000 && seen < 120; n++) {
      const q = list[n % list.length];
      const a = r() * 6.283;
      const d = 5 + r() * 17;
      const x = q.x + Math.cos(a) * d;
      const z = q.z + Math.sin(a) * d;
      const y = g.ground(x, z) + EYE;
      const mid = (q.low + q.high) / 2;
      if (Math.abs(x) > 60 || Math.abs(z) > 60 || blocked(x, z, 0.4) || !g.sees(x, y, z, q.x, mid, q.z, q.r + 0.6)) {
        continue;
      }
      seen++;
      // Anywhere on the thing itself, not only its very middle.
      const side = (r() - 0.5) * 1.4 * q.r;
      const at = [q.x - Math.sin(a) * side, mid, q.z + Math.cos(a) * side];
      hit += counts(q, shoot(what, [x, z], at)) ? 1 : 0;
      // Looking two and a half widths beside it must do nothing.
      const far = 2.5 * q.r + 1.5;
      const off = [q.x - Math.sin(a) * far, mid, q.z + Math.cos(a) * far];
      wide++;
      wrong += counts(q, shoot(what, [x, z], off)) ? 1 : 0;
    }
    console.log(kind.padEnd(6), what.padEnd(6), `hits ${hit} of ${seen}`.padEnd(18), `| counted a miss ${wrong} of ${wide}`);
  }
}
