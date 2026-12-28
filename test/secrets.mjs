// Earns each rule-based secret the way a player would, in several halls.
import { Game } from '../src/game.js';
import { SECRETS } from '../src/economy.js';
import { blocked } from '../src/solid.js';
import { BELL, DOOR, DRAGON, FORGE, GONGS, GONG_Y, KING_FACE, SCALE, WELL, braziers } from '../src/world.js';

const EYE = 1.62;

function run(g, sec) {
  for (let t = 0; t < sec; t += 1 / 60) {
    g.update(1 / 60);
  }
}

function stand(g, x, z) {
  g.p.x = x;
  g.p.z = z;
  g.p.y = g.ground(x, z);
  g.p.ground = true;
  g.p.vy = 0;
}

// The nearest place to stand that sees this point on the floor.
function beside(x, z) {
  for (let r = 1.2; r < 5; r += 0.4) {
    for (let a = 0; a < 6.28; a += 0.3) {
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      let ok = !blocked(px, pz, 0.41);
      for (let t = 0; t < 1; t += 0.05) {
        ok = ok && !blocked(x + (px - x) * t, z + (pz - z) * t, 0);
      }
      if (ok) {
        return [px, pz];
      }
    }
  }
  return [x, z];
}

function lookAt(g, x, y, z, dt = 0) {
  const e = g.p.y + EYE;
  const d = Math.hypot(x - g.p.x, y - e, z - g.p.z);
  const v = [(x - g.p.x) / d, (y - e) / d, (z - g.p.z) / d];
  g.look(g.p.x, e, g.p.z, v[0], v[1], v[2], dt);
  return v;
}

const HOW = {
  king(g) {
    stand(g, 0, -30);
    for (let i = 0; i < 400; i++) {
      lookAt(g, KING_FACE.x, KING_FACE.y, KING_FACE.z, 1 / 60);
    }
  },
  door(g) {
    stand(g, DOOR.x + 2.2, DOOR.z);
    for (let i = 0; i < 3; i++) {
      lookAt(g, DOOR.x, g.p.y + EYE + 0.4, DOOR.z);
      g.bag = 0;
      g.swing();
      run(g, 0.5);
    }
  },
  arrow(g) {
    const a = g.arrow;
    stand(g, a.x - 1.5, a.z + 2.6);
    lookAt(g, a.x, a.y, a.z + 1);
    g.bag = 0;
    g.swing();
  },
  lunch(g) {
    const t = g.treasure.find((q) => q.type === 9);
    stand(g, t.x, t.z);
    run(g, 0.2);
  },
  weight(g) {
    stand(g, SCALE.x + 3, SCALE.z);
    for (let i = 0; i < 200; i++) {
      g.move(1 / 60, 0, 0, true);
      run(g, 1 / 60);
    }
  },
  bell(g) {
    g.lvl.keg = 1;
    stand(g, BELL.x - 3, 9);
    const v = lookAt(g, BELL.x, 18, BELL.z);
    g.use('keg', v[0], v[1], v[2]);
    run(g, 5);
  },
  dragon(g) {
    g.lvl.tool = 5;
    g.lvl.bag = 7;
    g.lockPlates();
    for (let i = 0; i < 900 && !g.secrets.dragon; i++) {
      g.bag = 0;
      stand(g, DRAGON.x, DRAGON.z + 5);
      const x = DRAGON.x + (i % 2 ? 2.6 : -2.6);
      lookAt(g, x, g.gold.at(x, DRAGON.z + 2), DRAGON.z + 2);
      g.bag = 0;
      g.swing();
      run(g, 0.4);
    }
  },
  floor(g) {
    g.lvl.tool = 8;
    g.lvl.bag = 7;
    g.lockPlates();
    for (let i = 0; i < 900 && !g.secrets.floor; i++) {
      g.bag = 0;
      stand(g, 5, 15);
      lookAt(g, 5, g.gold.at(5, 12), 12);
      g.bag = 0;
      g.swing();
      run(g, 0.4);
    }
  },
  // Seven blows in a row, without ever chasing him.
  greg(g) {
    g.lvl.crew = 1;
    g.setCrew();
    const i = g.gregs[0];
    run(g, 8);
    const q = g.dwarfAt(i);
    stand(g, q.x, q.z + 2.4);
    for (let n = 0; n < 7; n++) {
      const at = g.dwarfAt(i);
      lookAt(g, at.x, g.ground(at.x, at.z) + 0.9, at.z);
      g.bag = 0;
      g.swing();
      run(g, 0.45);
    }
  },
  zerg(g) {
    g.lvl.crew = 3;
    g.lvl.throw = 3;
    g.setCrew();
    for (let i = 0; i < 12; i++) {
      stand(g, 0, 40);
      g.use('throw', 0, 0.3, -0.95);
      run(g, 15);
    }
  },
  swarm(g) {
    g.lvl.crew = 2;
    g.lvl.horn = 1;
    g.setCrew();
    stand(g, 0, 30);
    g.use('horn', 0, 0, -1);
    run(g, 16);
  },
  code(g) {
    g.lvl.keg = 1;
    stand(g, 0, 30);
    g.use('keg', 0, 1, 0);
    run(g, 6);
  },
  megacook(g) {
    g.lvl.keg = 1;
    const q = braziers()[3];
    stand(g, q[0] - Math.sign(q[0]) * 5, q[1] + 3);
    const v = lookAt(g, q[0], 16, q[1]);
    g.use('keg', v[0], v[1], v[2]);
    run(g, 5);
  },
  forge(g) {
    g.lvl.keg = 1;
    stand(g, FORGE.x - 14, FORGE.z + 6);
    const v = lookAt(g, FORGE.x, FORGE.y + 2.5, FORGE.z);
    g.use('keg', v[0], v[1], v[2]);
    run(g, 5);
  },
  gongs(g) {
    for (const n of [0, 1, 2]) {
      const q = GONGS.find((t) => t.n === n);
      stand(g, -58.6, q.z);
      lookAt(g, -60.4, GONG_Y - 0.4, q.z);
      g.bag = 0;
      g.swing();
      run(g, 1);
    }
  },
  mimic(g) {
    stand(g, g.pet.x - 2, g.pet.z + 0.5);
    lookAt(g, g.pet.x, g.pet.y, g.pet.z);
    g.bag = 0;
    g.swing();
  },
  well(g) {
    g.lvl.crew = 1;
    g.lvl.throw = 1;
    g.setCrew();
    stand(g, WELL.x + 11, WELL.z + 4);
    const v = lookAt(g, WELL.x, WELL.y, WELL.z);
    g.use('throw', v[0], v[1], v[2]);
    run(g, 8);
  },
  duck(g) {
    const t = g.treasure.find((q) => q.type === 10);
    stand(g, t.x, t.z);
    run(g, 0.2);
  },
  idle(g) {
    for (let t = 0; t < 61; t += 0.1) {
      g.hands(0.1, false);
    }
  },
  thirteen(g) {
    g.lvl.tool = 8;
    g.lvl.bag = 7;
    g.lockPlates();
    for (const t of g.treasure.filter((q) => q.type === 8)) {
      stand(g, ...beside(t.x, t.z));
      for (let i = 0; i < 90 && !t.taken; i++) {
        g.bag = 0;
        lookAt(g, t.x, g.gold.at(t.x, t.z), t.z);
        g.bag = 0;
        g.swing();
        run(g, 0.3);
        g.p.y = g.ground(g.p.x, g.p.z);
      }
    }
  },
};

for (const seed of (process.argv[2] || '1,2,3').split(',').map(Number)) {
  const bad = [];
  for (const s of SECRETS) {
    const g = new Game(seed);
    HOW[s.id](g);
    if (!g.secrets[s.id]) {
      bad.push(s.id);
    }
  }
  console.log('seed', seed, bad.length === 0 ? `all ${SECRETS.length} found` : `MISSING ${bad.join(' ')}`);
}

// The gifts must do something, and gongs out of order must not count.
{
  const g = new Game(4);
  const ring = (n) => {
    g.strikeGong(GONGS.findIndex((t) => t.n === n));
    run(g, 1);
  };
  [2, 1, 0, 0, 2, 1].forEach(ring);
  const early = g.secrets.gongs === 1;
  [0, 1, 2].forEach(ring);
  g.lvl.crew = 3;
  g.setCrew();
  const was = g.worth();
  g.use('party', 0, 0, -1);
  const party = g.worth() / was;
  g.reveal('mimic');
  stand(g, 0, 20);
  g.p.vx = 0;
  const pet = g.earned;
  run(g, 20);
  const near = Math.hypot(g.pet.x, g.pet.z - 20);
  g.reveal('well');
  let drops = 0;
  g.on.drop = () => {
    drops++;
  };
  run(g, 80);
  g.reveal('duck');
  let booms = 0;
  g.on.blast = () => {
    booms++;
  };
  g.lvl.keg = 1;
  g.ready = {};
  g.use('keg', 0, 0.1, -1);
  run(g, 12);
  g.lvl.tool = 2;
  g.lockPlates();
  const p = g.gold.group[0][0];
  const shut = g.locked(p);
  g.reveal('forge');
  console.log('wrong order counts', early, '| party pays', party, '| pet near', near.toFixed(1), 'and earned', g.earned > pet, '| drops', drops, '| duck booms', booms, '| bulge shut', shut, 'then', g.locked(p));
}
