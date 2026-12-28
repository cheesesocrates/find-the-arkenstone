// Every shot of the trailer, staged in the real hall.
import { aim, at, bang, clamp, crew, eyes, f, fireball, flash, fling, game, into, mix, out, put, rail, rand, rich, showy, smooth, spray, stand } from './film.js';

const DUCK = { x: 5.6, z: 8 };
// The opening is laid out as if it looked into the hall; these turn it
// round, so it looks at the gate and the light comes from behind.
const X = (x) => x + 5.2;
const Z = (z) => 35 - z;
const BOOM = 2.4;

// How fast time runs in the opening: real, then almost frozen, then real.
function pace(t) {
  const s = t - BOOM;
  const slow = mix(1, 0.085, smooth(0.62, 0.95, s));
  return mix(slow, 1.3, into(smooth(3.0, 3.9, s), 2));
}

function swell(x, z, r, w) {
  window.ark.view.u.uSwell.value.set(x, z, r, w);
}

// Fire from the dragon's jaws down to the gold ahead.
function breathe(v, way, t, me) {
  const [x, y, z] = v.drakeAt;
  f.at = [x, y - 3, z + way * 10];
  f.lit = Math.max(f.lit, 1.2);
  while (me.last < t * 60) {
    me.last++;
    for (let i = 0; i < 16; i++) {
      const far = rand(0.75, 1.15);
      v.toss(x + rand(-0.2, 0.2), y + 0.7, z + way * 5.6, rand(-11, 11) * far, -y * rand(1.0, 1.9) * far, way * (27 + 44 * far), rand(0.35, 0.95), 6.01, 0, 0, 0, Math.random() / 60);
    }
  }
}

let blown = 0;
let lit = 0;
let since = 0;

function duck(y, spin) {
  const v = window.ark.view;
  const old = v.addPet.bind(v);
  v.addPet = (g) => {
    old(g);
    if (v.duckY !== undefined) {
      v.addLoot(13, 11, DUCK.x, v.duckY, DUCK.z, v.duckTurn, 0);
    }
  };
  v.duckY = y;
  v.duckTurn = spin;
}

// The chain of blasts runs from the duck to the far end of the hall.
const CHAIN = [];
for (let i = 0; i < 46; i++) {
  const row = i / 45;
  const side = [0, -1, 1, -0.5, 0.5][i % 5];
  CHAIN.push({ d: 0.04 + row * 0.62, x: X(side * (8 + row * 7) + ((i * 7.13) % 3) - 1.5 - row * 5), z: Z(25 - row * 38), r: 4.6 + ((i * 3.7) % 3) });
}

export const shots = {
  look: {
    len: 1,
    each() {
      aim(0, 15.5, 47, 0, 6, 0);
    },
  },

  // One take: a quiet duck, then the whole hall goes up.
  open: {
    len: 6.4,
    shutter: 0.7,
    dark: true,
    set() {
      rich();
      crew('thirteen', 'zerg', 'greg', 'duck');
      game().secrets.dragon = 1;
    },
    ready(g, v) {
      blown = 0;
      since = 0;
      lit = 0;
      duck(12, 0.5);
      // A few dwarves work quietly behind the duck.
      for (let i = 0; i < g.crewN; i++) {
        const row = i % 60;
        put(i, X(((row * 5.7) % 30) - 21), Z(-4 - (i / g.crewN) * 24 + (row % 5)), 0, 60);
      }
      for (let i = 0; i < 70; i++) {
        put(i, X(rand(-20, 8)), Z(rand(-26, -6)), 0, 60);
      }
      put(0, X(-3.4), Z(19), X(-6), Z(6), 3.2);
      put(1, X(2.6), Z(21), X(6), Z(8));
      put(2, X(-1.3), Z(22), X(-5), Z(14));
    },
    each(t, dt, g, v) {
      f.speed = pace(t);
      const s = t - BOOM;
      const gy = at(DUCK.x, DUCK.z);
      if (s < 0) {
        // It floats down like a feather, then sits.
      const land = smooth(-0.35, 1.5, t);
      const fall = t < 1.5 ? gy + 0.34 + (1 - land) * 2.3 : gy + 0.34 + Math.abs(Math.sin((t - 1.5) * 11)) * 0.05 * Math.exp(-(t - 1.5) * 7);
      v.duckY = fall;
        v.duckTurn = 0.52 + Math.sin(t * 4.4) * 0.09 * (1 - land);
        const push = smooth(0, BOOM, t);
        aim(X(1.1 - push * 0.35), gy + 0.62, Z(30.6 - push * 0.7), X(0.1), gy + 1.25 - push * 0.35, Z(20));
        f.fov = mix(58, 50, push);
        f.shake = 0.02;
        f.shock = null;
        return;
      }
      v.duckY = undefined;
      since += dt * f.speed;
      const T = since;
      // Fire, gold and dwarves, blast by blast.
      while (blown < CHAIN.length && T > CHAIN[blown].d) {
        const b = CHAIN[blown];
        blown++;
        const y = at(b.x, b.z);
        g.smash(b.x, b.z, b.r, 6, 9);
        const near = blown < 8 ? 1 : 0.7;
        fireball(b.x, y + 0.6, b.z, b.r * 2.3, Math.round(46 * near), 1.25);
        spray(b.x, y + 0.3, b.z, 1900, 23, 9, 0, 2.6, 0.08, 3.4);
        spray(b.x, y + 0.3, b.z, 150, 19, 8, 4, 2.4, 0.05, 3);
        spray(b.x, y + 0.3, b.z, 12, 20, 6, 5, 1.6, 0.05, 3);
        spray(b.x, y + 0.6, b.z, 160, 26, 15, 2, 1, 0.05, 0.9);
        f.marks.push([+f.t.toFixed(3), 'boom', 0.5, 0.6]);
        lit = 3.4;
      }
      if (blown > 0 && !v.flung) {
        v.flung = true;
        // Coins that come straight at the lens.
        for (let i = 0; i < 900; i++) {
          v.toss(X(rand(-3, 3)), gy + rand(0, 1.5), Z(rand(24, 27)), rand(-7, 7), rand(11, 21), -rand(9, 23), 3.4, i % 12 === 0 ? 4 : i % 37 === 0 ? 5 : 0, 0, 0, 0, Math.random() * 0.1);
        }
        for (let i = 0; i < 46; i++) {
          const near = i < 15;
          const x = near ? -2.6 + ((i * 5.1) % 13) - 6 : rand(-18, 6);
          const z = near ? rand(25.5, 28.5) : rand(-25, 18);
          const y = at(X(x), Z(z)) + 0.5;
          if (i === 0) {
            // Greg himself takes the middle.
            fling(0, X(-3.4), y + 1, Z(26), -0.4, 12.6, -8.5, 0);
          } else {
            fling(i, X(x), y, Z(z), x * 0.25 + rand(-1.5, 1.5), near ? rand(9, 16) : rand(12, 20), near ? -rand(5, 11.5) : rand(-6, 2), 0);
          }
        }
      }
      lit *= Math.exp(-dt * f.speed * 1.5);
      const front = 27 - T * 52;
      flash(X(0), 9, Z(Math.max(-14, front)), 0.35 + lit * 1.3);
      swell(DUCK.x, DUCK.z, T * 40, 3.6 * Math.exp(-T * 0.9) * smooth(0, 0.08, T));
      v.flags.partial = false;
      // The blast throws the camera back and up, over the whole hall.
      const k = out(s / 0.85, 4);
      const drift = clamp((s - 0.4) / 4.4);
      const x = mix(0.8, -2.2, k) - drift * 3.4;
      const y = mix(gy + 0.6, 15.5, k) - drift * 2.6;
      const z = mix(29.9, 46.5, k) - drift * 5.5;
      aim(X(x), y, Z(z), X(mix(0.1, -3, k)), mix(gy + 0.6, 9.4, k), Z(mix(20, -4, k)));
      f.fov = mix(50, 84, out(s / 0.4, 2)) - drift * 14;
      f.roll = Math.sin(clamp(s / 0.8) * 3.14) * 0.1;
      f.shake = 1.5 * Math.exp(-s * 2.2) + 0.12;
      f.white = 0.95 * Math.exp(-s * 20);
      f.shock = [0.5, 0.46, s * 2.6, 0.09 * Math.exp(-s * 2.4)];
      f.split = 0.0016 + 0.012 * Math.exp(-s * 4);
    },
  },
  // One rusty pick, one tiny clink.
  pick: {
    len: 0.8,
    settle: 170,
    set() {
      eyes();
      stand(1, 36, 0.6, at(0.6, 34), 34);
    },
    ready(g) {
      stand(1, 36, 0.6, at(0.6, 34) - 0.4, 33.6);
      window.ark.hold(true);
      f.fov = 66;
    },
    each() {
      f.shake = 0.01;
    },
  },

  // The last tool: a drill that breathes fire.
  drill: {
    len: 0.8,
    lead: 13,
    settle: 170,
    set(g, v) {
      eyes();
      rich();
      g.secrets.megacook = 1;
      g.secrets.forge = 1;
      v.tool.geometry = v.toolGeos[8];
      v.hot.value = 1;
      stand(-1, 30, -1, at(-1, 24), 24);
    },
    ready(g) {
      stand(-1, 30, -1, at(-1, 25.5) - 0.2, 25.5);
      window.ark.hold(true);
      const dig = g.on.dig;
      g.on.dig = (a, ...rest) => {
        dig(a, ...rest);
        bang(a.x, a.z, 1.7, 5, 1300);
      };
    },
    each(t) {
      f.fov = 74 + t * 8;
      f.shake = 0.35;
      f.base = 0.5;
      f.at = [f.x, f.y, f.z - 3];
    },
  },

  // Greg, alone, at work.
  greg: {
    len: 1.6,
    set() {
      rich({ crew: 3 });
      crew();
    },
    ready(g) {
      for (let i = 1; i < g.crewN; i++) {
        put(i, rand(-8, 4), rand(34, 42), 0, 60);
      }
      put(0, 8.2, 30, 9.1, 27, 1.3);
    },
    each(t) {
      const y = at(8.2, 30);
      const k = out(t / 1.6, 2);
      aim(mix(10.1, 9.1, k), y + mix(0.7, 0.9, k), mix(25.8, 27.1, k), 8.05, y + 1.15, 30);
      f.fov = 46;
      f.shake = 0.03;
    },
  },

  // Throw him, and ride along.
  throw: {
    len: 2.4,
    set() {
      rich({ bounce: 0, crew: 6 });
      crew('lunch');
    },
    ready(g) {
      for (let i = 1; i < g.crewN; i++) {
        put(i, rand(-7, 9), rand(33, 42), 0, 0);
      }
      showy(5, 34, 5200);
      put(0, 5, -4, 5, 3);
      fling(0, 5.5, at(5.5, -4) + 1.6, -4, -0.8, 11.2, 21, 0);
    },
    each(t, dt, g) {
      const k = g.airborne[0];
      f.speed = t < 0.3 ? 1 : t < 0.95 ? mix(1, 0.62, smooth(0.3, 0.5, t)) : 1.52;
      f.shake = 0.12;
      if (k) {
        this.hold = [k.x, k.y, k.z];
        this.when = t;
        const q = smooth(0, 1.2, t);
        aim(k.x + mix(-1.1, 1.7, q), k.y + mix(0.1, 1.0, q), k.z - mix(2.5, 1.9, q), k.x, k.y - 0.1, k.z + 0.5);
        f.fov = mix(66, 80, q);
        return;
      }
      // He lands; the lens is thrown back by the blast.
      const s = t - this.when;
      const [x, , z] = this.hold;
      const q = out(s / 0.6, 3);
      const y = at(x, z);
      aim(x + mix(1.7, 3.4, q), y + mix(2.2, 5.2, q), z - mix(1.9, 13, q), x, y + mix(0.6, 4.4, q), z);
      f.fov = mix(84, 72, q);
      f.white = 0.5 * Math.exp(-s * 16);
      f.shock = [0.5, 0.42, s * 2.4, 0.06 * Math.exp(-s * 4)];
      f.speed = mix(1, 0.4, smooth(0.15, 0.45, s)) + smooth(0.8, 1.2, s) * 0.6;
    },
  },

  // Everybody flies.
  salvo: {
    len: 1.6,
    set() {
      rich({ bounce: 4, throw: 6 });
      crew('lunch', 'zerg', 'thirteen', 'greg');
    },
    ready(g) {
      showy(3.4, 9, 1500);
      for (let i = 0; i < g.crewN; i++) {
        put(i, rand(-8, 11), rand(38, 46), 5, 0);
      }
      // A full throw: Greg and five friends in a fan, as in the game.
      for (let k = 0; k < 6; k++) {
        const side = Math.ceil(k / 2) * (k % 2 === 0 ? 1 : -1);
        const a = side * 0.13;
        const z = 5.5 + (k % 2) * 0.8;
        fling(k, 5 + side * 1.5, at(5, 4) + 2.4 + (k % 3) * 0.5, z, Math.sin(a) * 17, 4.4 + (k % 2) * 1.4, Math.cos(a) * 17, 4);
      }
    },
    each(t) {
      const z = 0.4 + t * 13.5;
      aim(5 - t, at(5, z + 3) + 3.4 + t * 0.7, z, 4.4, 4.2, z + 17);
      f.fov = 78;
      f.shake = 0.25;
      f.speed = 1.1;
    },
  },

  // Three hundred and fifty of them, running.
  army: {
    len: 1.6,
    set() {
      rich();
      crew('zerg', 'thirteen', 'greg');
    },
    ready(g) {
      g.hornEnd = g.time + 99;
      g.lvl.ale = 7;
      for (let i = 0; i < g.crewN; i++) {
        const row = i / g.crewN;
        const x = rand(-1, 1) * (5 + row * 6);
        const z = 22 - row * 20 - rand(0, 2);
        put(i, x + 5, 43 - z);
        g.sendTo(i, x * 1.06 + 6, -27 - z, 11 + rand(-0.8, 1.2));
      }
      put(0, 5, 22.5, 6, 0, 3.2);
      g.sendTo(0, 6.5, -48, 11.4);
    },
    each(t) {
      const z = 28.5 + t * 10.6;
      aim(3.6 + t * 2.4, at(5, 43 - z) + 2.4 - t * 0.5, 43 - z, 5.4, at(5, 54 - z) + 2.6, 54 - z);
      f.fov = 72;
      f.shake = 0.5;
      if (Math.random() < 0.9) {
        spray(5 + rand(-6, 6), at(5, 49 - z) + 0.2, 43 - z + rand(3, 14), 22, 6, 3, 0, 0.6, 0, 0.9);
      }
    },
  },

  // Down from the roof: the slam.
  slam: {
    len: 0.8,
    set() {
      rich();
    },
    ready() {
      this.done = false;
    },
    each(t, dt, g, v) {
      const y = at(0, 12);
      const hit = 0.27;
      if (t < hit) {
        const k = into(t / hit, 1.7);
        aim(0.2, mix(y + 19, y + 1.6, k), mix(15, 13.4, k), 0, y - 1, 11);
        f.roll = (1 - k) * 0.5;
        f.fov = 92;
        return;
      }
      const s = t - hit;
      if (!this.done) {
        this.done = true;
        g.smash(0, 12, 6, 9, 9);
        for (let i = 0; i < 14; i++) {
          bang(Math.cos(i * 0.449) * 6.5, 12 + Math.sin(i * 0.449) * 6.5, 2.4, 5, 1500);
        }
        f.marks.push([f.t, 'boom', 1, 0.6]);
      }
      const k = out(s / 0.5, 3);
      f.roll = 0;
      aim(0.2, y + mix(1.6, 7.5, k), mix(13.4, 27, k), 0, y + mix(-1, 2.6, k), 11);
      v.u.uSwell.value.set(0, 12, s * 34, 2.6 * Math.exp(-s * 2.4));
      v.flags.partial = false;
      f.fov = mix(96, 78, k);
      f.white = 0.45 * Math.exp(-s * 22);
      f.shock = [0.5, 0.45, s * 2.6, 0.07 * Math.exp(-s * 4)];
    },
  },

  // Behind the black arrow as it splits the hoard.
  arrow: {
    len: 0.8,
    set() {
      rich();
    },
    ready(g) {
      stand(-1, 39, -1, 5, 0);
      const shot = g.on.shot;
      g.on.shot = (x, z, r, q) => {
        shot(x, z, r, q);
        const y = at(x, z);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 520; i++) {
            v.toss(x + side * rand(0, 1), y + 0.2, z + rand(-1, 1), side * rand(3, 13), rand(5, 15), rand(-9, 3), rand(0.8, 1.9), i % 22 === 0 ? 4 : 0);
          }
        }
        fireball(x, y + 0.5, z, 3.2, 4, 0.8);
        f.at = [x, y + 3, z];
        f.lit = 1;
        f.hit = 0.5;
      };
      const v = window.ark.view;
      g.do_arrow(0, 0, -1);
    },
    each(t, dt, g) {
      const d = g.shot ? g.shot.d : 34;
      const z = Math.min(47, 39 - d + 12);
      f.speed = 0.95;
      aim(-1 + Math.sin(t * 4) * 1.1, Math.max(at(-1, Math.min(41, z)) + 5, 10), z, -1, 4, z - 15);
      f.roll = Math.sin(t * 5) * 0.06;
      f.fov = 96;
    },
  },
  // Ducks. Many ducks.
  ducks: {
    len: 2.4,
    set() {
      rich();
      crew('duck');
    },
    ready(g) {
      showy(2.6, 9, 1100);
      this.n = 0;
      this.y = at(4, 7.5);
      for (let i = 0; i < g.crewN; i++) {
        put(i, rand(-20, 10), rand(36, 43), 0, 60);
      }
      g.lvl.split = 0;
      // A whole flight of them, wing to wing.
      for (let i = 0; i < 17; i++) {
        const row = Math.floor(Math.sqrt(i));
        const x = (i - row * row - row) * 1.55;
        const z = 12.5 + row * 2.1;
        g.kegs.push({ x: x + 4, y: at(x + 4, z) + 5.2 + row * 0.9, z, vx: x * 0.05, vy: 0.5, vz: -1.6, t: 0, small: false, hops: row < 2 ? 0 : 1, up: false });
      }
    },
    each(t, dt, g) {
      const late = [1.15, 1.25, 1.35, 1.45, 1.52, 1.6, 1.68, 1.75, 1.82, 1.9];
      while (this.n < late.length && t >= late[this.n]) {
        const i = this.n++;
        const x = 4 + rand(-11, 8);
        const z = rand(18, 34);
        g.kegs.push({ x, y: at(x, z) + 9, z, vx: rand(-1.5, 1.5), vy: -12, vz: -rand(4, 8), t: 0, small: false, hops: 2, up: false });
        f.marks.push([f.t, 'quack', 0.5, rand(0.85, 1.2)]);
      }
      f.speed = mix(0.42, 1, smooth(0.75, 0.95, t));
      const y = this.y;
      const k = smooth(0, 1, t);
      // The blast lifts the camera up and back, clear of the heaps.
      const up = smooth(1.3, 2.2, t);
      aim(mix(5.2, 4.5, k), y + mix(1.2, 2.2, k) + up * 5, 9 - up * 6, 4, y + mix(3.9, 2.8, k) + up * 0.6, 16);
      f.fov = mix(64, 80, k);
      f.shake = 0.08;
    },
  },

  // The dragon comes down the hall and sets it on fire.
  dragon: {
    len: 1.6,
    set() {
      rich();
      crew('zerg');
    },
    ready(g) {
      for (let i = 0; i < g.crewN; i++) {
        put(i, rand(-10, 12), rand(16, 40), 5, -20);
        g.sendTo(i, rand(-6, 14), -22, 9);
      }
      f.base = 0.4;
      this.last = 0;
      this.row = 0;
    },
    each(t, dt, g, v) {
      const z = 5 + t * 16.5 + into(clamp((t - 1) / 0.6), 2) * 17;
      const y = mix(15.5, 11.5, smooth(0, 1.1, t)) + smooth(1.1, 1.6, t) * 2;
      v.drakeAt = [5 + Math.sin(t * 2.2) * 1.8 - 2 * (1 - t / 1.6), y, 38 - z, -1];
      // The gold under it goes up row by row.
      while (this.row < 12 && z + 4 > -4 + this.row * 3) {
        const at0 = -4 + this.row * 3;
        this.row++;
        for (const x of [rand(-4, 1), rand(2, 6), rand(7, 11)]) {
          g.smash(x, 38 - at0, 2.4, 3, 9);
          bang(x, 38 - at0, 2, 4, 420);
        }
        f.marks.push([f.t, 'boom', 0.45, 0.6]);
      }
      const x = mix(-5.5, -2.5, t / 1.6);
      aim(x + 5, at(x + 5, 1) + 4.6, -t * 2, mix(5.5, 5, t / 1.6), mix(12.5, 10.8, t / 1.6), 26);
      f.fov = mix(50, 84, smooth(0.3, 1.6, t));
      f.at = [5, 6, 30 - z];
      f.shake = 0.15 + t * 0.3;
      f.split = 0.0016 + t * 0.002;
    },
  },

  // Then from its own back, over the burning gold.
  ride: {
    len: 1.6,
    set() {
      rich();
      crew('zerg');
    },
    ready(g) {
      for (let i = 0; i < g.crewN; i++) {
        put(i, rand(-14, 14), rand(-34, 10), 0, -60);
      }
      this.last = 0;
      this.row = 0;
    },
    each(t, dt, g, v) {
      const z = 24 - t * 27;
      const y = 12 + Math.sin(t * 2.4) * 1.2;
      v.drakeAt = [Math.sin(t * 2.2) * 2.4, y, z, -1];
      f.at = [0, 7, z - 12];
      f.lit = Math.max(f.lit, 1.2);
      breathe(v, -1, t, this);
      while (this.row < 16 && z - 13 < 14 - this.row * 3) {
        const at0 = 14 - this.row * 3;
        this.row++;
        for (const x of [rand(-9, -4), rand(-3, 3), rand(4, 9)]) {
          g.smash(x, at0, 2.4, 3, 9);
          bang(x, at0, 2, 4, 420);
        }
        f.marks.push([f.t, 'boom', 0.4, 0.62]);
      }
      const k = smooth(0, 1.6, t);
      aim(mix(7.5, 3.4, k), mix(y + 2.5, y + 6.4, k), z + mix(3, 15, k), mix(-1, 0, k), mix(y - 1, y - 3.4, k), z - 12);
      f.fov = 86;
      f.roll = Math.sin(t * 2.2) * -0.12;
      f.shake = 0.22;
    },
  },

  // The gong rings and everybody dances, Greg in the middle.
  party: {
    len: 2.4,
    set() {
      rich();
      crew('zerg', 'thirteen', 'greg');
    },
    ready(g, v) {
      g.partyEnd = g.time + 99;
      v.horn.value = 2.1;
      for (let i = 1; i < g.crewN; i++) {
        const q = i * 2.399;
        const r = 2.6 + Math.sqrt(i) * 0.74;
        put(i, 4 + Math.cos(q) * r, 29.5 + Math.sin(q) * r, 5, 4);
      }
      put(0, 4, 29.5, 5, 4, 3.2);
    },
    each(t) {
      const q = -0.62 + t * 0.5;
      const y = at(4, 29.5);
      aim(4 - Math.sin(q) * 11, y + 4.4 - t * 0.5, 29.5 - Math.cos(q) * 11, 4, y + 3.1, 29.5);
      f.fov = 62;
      f.shake = 0.05;
      if (Math.random() < 0.12) {
        spray(4 + rand(-7, 7), y + 0.4, 29.5 + rand(-6, 9), 26, 9, 2, 0, 0.3, 0, 1.4);
      }
    },
  },

  // Nibbles eats.
  bite: {
    len: 0.8,
    set() {
      rich({ crew: 0 });
      crew('mimic');
    },
    ready(g) {
      stand(0, 41, 0, 5, 0);
      g.pet.x = -1.2;
      g.pet.z = 29.5;
      g.pet.hop = 0.05;
      g.pet.turn = 0.1;
    },
    each(t, dt, g) {
      const q = g.pet;
      aim(0.5, at(0.5, 33.6) + 0.9, Math.max(33.6, q.z + 2.6), q.x, q.y + 0.95, q.z);
      f.fov = 56;
      f.shake = 0.04;
      f.speed = 0.9;
    },
  },

  // Quick cuts, two beats at most.
  rain: {
    len: 0.4,
    settle: 60,
    set(g, v) {
      rich();
      for (let i = 0; i < 20000; i++) {
        const x = rand(-16, 16);
        const z = rand(8, 40);
        v.toss(x, rand(6, 24), z, rand(-0.6, 0.6), rand(-3, 0), rand(-0.6, 0.6), 4, i % 14 === 0 ? 4 : i % 60 === 0 ? 5 : 0, 0, 0, 0, Math.random() * 1.6);
      }
    },
    each(t) {
      aim(0, at(0, 41) + 2, 42 - t * 3, 0, 9, 14);
      f.fov = 74;
      f.shake = 0.05;
    },
  },

  forge: {
    len: 0.8,
    set(g, v) {
      v.forge.value = 0.03;
      rich({ crew: 5 });
    },
    ready() {
      this.lit = false;
    },
    each(t, dt, g, v) {
      if (!this.lit && t > 0.06) {
        this.lit = true;
        g.reveal('forge');
        v.shine(true);
        for (let i = 0; i < 60; i++) {
          v.toss(57, rand(4.5, 9.5), 24 + rand(-2.6, 2.6), -rand(8, 34), rand(-1, 7), rand(-6, 6), rand(0.8, 1.9), 6.01, 0, 0, 0, Math.random() * 0.3);
        }
        for (let i = 0; i < 900; i++) {
          v.toss(57, rand(4.5, 9.5), 24 + rand(-2.6, 2.6), -rand(10, 40), rand(0, 12), rand(-9, 9), rand(0.5, 1.3), 2, 57 - rand(10, 34), rand(1, 14), 24 + rand(-12, 12), Math.random() * 0.4);
        }
      }
      f.at = [54, 8, 24];
      f.base = this.lit ? 1.3 : 0;
      aim(43 - t * 3, 11.4, 30.5, 57, 7.4, 23.6);
      f.fov = 76;
      f.shake = this.lit ? 0.8 * Math.exp(-t * 4) + 0.1 : 0.02;
    },
  },

  bell: {
    len: 0.4,
    ready(g, v) {
      g.on.bell();
      this.v = v;
      for (let i = 0; i < 400; i++) {
        const q = rand(0, 6.28);
        v.toss(8.5, 17.5, 0, Math.cos(q) * rand(2, 16), rand(-4, 9), Math.sin(q) * rand(2, 16), rand(0.6, 1.4), 0);
      }
    },
    each(t) {
      aim(3.4 + t * 2, 12.5, 6.4, 8.5, 18.6, 0);
      f.fov = 72;
      f.at = [4, 14, 5];
      f.base = 0.9;
      f.shake = 0.5 * Math.exp(-t * 5);
    },
  },

  gong: {
    len: 0.4,
    ready(g) {
      g.on.gong(1, 2);
    },
    each(t, dt, g, v) {
      // Struck away from the wall, never through it.
      const s = v.gong.value;
      window.ark.gsap.killTweensOf(s);
      s.set(0, 0, 0);
      s.z = -0.5 * Math.sin(Math.min(1, t / 0.4 + 0.12) * Math.PI);
      s.y = s.z;
      s.x = s.z;
      aim(-50 + t * 3, 9, -20.5, -61, 9.6, -24);
      f.fov = 58 - t * 14;
      f.at = [-54, 10, -20];
      f.base = 0.7;
      f.shake = 0.7 * Math.exp(-t * 5);
      f.shock = [0.5, 0.5, t * 2.6, 0.03];
    },
  },

  // Every bulge in sight goes, one after the other.
  burst: {
    len: 0.8,
    set() {
      rich();
    },
    ready(g) {
      this.n = 0;
      this.m = 0;
      const P = g.gold.plates;
      this.list = [];
      for (let p = 0; p < P.length / 4; p++) {
        const x = P[p * 4];
        const z = P[p * 4 + 1];
        if (Math.abs(x) < 16 && z > 0 && z < 36 && g.gold.bare(p) && g.gold.bulgeOf(p) >= 0) {
          this.list.push([x, z]);
        }
      }
      this.list.sort((a, b) => b[1] - a[1]);
    },
    each(t, dt, g) {
      while (this.n < this.list.length && this.n < t * 60) {
        const [x, z] = this.list[this.n++];
        g.crackAll(x, z, 2.4, 9999);
        if (this.n % 3 === 1) {
          bang(x, z, 2, 3, 700);
        }
      }
      // And a chain of blasts runs away down the middle.
      while (this.m < 11 && t > this.m * 0.06) {
        const z = 32 - this.m * 4;
        for (const x of [-4.5, 4.5]) {
          g.smash(x + rand(-1, 1), z, 2.6, 4, 9);
          bang(x, z, 2.4, 6, 700);
        }
        this.m++;
        f.marks.push([f.t, 'boom', 0.4, 0.7]);
      }
      aim(-1 + t * 3, at(0, 40) + 4.6, 43 - t * 5, 0, 4.4, 18);
      f.fov = 80;
      f.shake = 0.2;
    },
  },

  fountain: {
    len: 0.4,
    ready() {
      const v = window.ark.view;
      const y = at(0, 30);
      for (let i = 0; i < 5200; i++) {
        const q = rand(0, 6.28);
        const o = rand(0, 2.6);
        v.toss(0, y, 30, Math.cos(q) * o, rand(9, 24), Math.sin(q) * o, 3, i % 10 === 0 ? 5 : i % 14 === 0 ? 4 : 0, 0, 0, 0, Math.random() * 0.4);
      }
      this.v = v;
    },
    settle: 0,
    each(t) {
      aim(1.6, at(1, 34.5) + 1.2, 34.6, 0, 8 + t * 6, 30);
      f.fov = 84;
      f.speed = 1.5;
      f.shake = 0.15;
    },
  },

  // Silence. The stone, and its light over the whole hall.
  gem: {
    len: 9.6,
    shutter: 0.5,
    set(g) {
      rich({ crew: 0 });
      g.stone.x = 0;
      g.stone.z = 20;
    },
    ready(g, v) {
      const y = at(0, 20);
      this.y = y;
      v.gemU.value.set(0, y - 1.2, 20, 0.95);
      v.u.uStone.value.set(0, y, 20, 0);
      this.n = 0;
      duck(undefined, 0.45);
      this.gone = false;
    },
    each(t, dt, g, v) {
      const y = this.y;
      const up = smooth(0.5, 3.0, t);
      const lift = mix(y - 1.1, y + 2.3, up) + Math.sin(t * 1.1) * 0.05;
      v.gemU.value.set(0, lift, 20, 0.95);
      v.u.uStone.value.set(0, Math.min(lift, y + 0.6), 20, 0.9 * smooth(0.1, 0.8, t) * (1 - smooth(4, 5, t)));
      while (this.n < 420 && t > 0.4 + this.n * 0.005) {
        this.n++;
        const q = rand(0, 6.28);
        v.toss(Math.cos(q) * rand(0.2, 0.8), y + 0.1, 20 + Math.sin(q) * rand(0.2, 0.8), Math.cos(q) * rand(0.5, 1.7), rand(1.6, 4.4), Math.sin(q) * rand(0.5, 1.7), 1.6, this.n % 40 === 0 ? 5 : 0);
      }
      const go = t - 3.2;
      const w = window.ark.wave;
      if (go > 0) {
        w.set(into(go / 3.2, 1.5) * 120, 1, 0.5);
        v.flags.partial = false;
      }
      // It ends exactly where the title keeps its letter O.
      const k = into(smooth(3.1, 4.8, t), 0.7);
      const near = mix(4.7, 3.7, smooth(0, 3, t));
      const d = mix(near, 13.75, k);
      v.gemU.value.w = mix(0.95, 0.82, k);
      const q = 0.35 - Math.min(t, 4.8) * 0.12;
      const cy = mix(y + 1.3 + up * 0.8, lift + 2.1, k);
      aim(Math.sin(q) * d, cy, 20 + Math.cos(q) * d, 0, lift - 0.06, 20);
      f.fov = 44;
      const half = Math.tan((22 * Math.PI) / 180);
      f.yaw += Math.atan(0.4002 * half * (16 / 9)) * k;
      f.pitch -= Math.atan(0.011 * half) * k;
      f.shake = go > 0 ? 0.7 * Math.exp(-go * 3.4) * (1 - smooth(4.2, 4.7, t)) : 0;
      f.white = go > 0 ? 0.5 * Math.exp(-go * 9) : 0;
      f.light = mix(mix(0.62, 1.05, smooth(3.15, 3.4, t)), 0.3, smooth(4.5, 5.1, t));
      if (t > 4.95) {
        v.gemU.value.w = 0;
      }
      // One more duck. It lands on the letters.
      if (t > 7.6) {
        const s = t - 7.6;
        const far = 5;
        const drop = s < 0.42 ? 2.6 * (1 - (s / 0.42) ** 2) : Math.abs(Math.sin((s - 0.42) * 12)) * 0.14 * Math.exp(-(s - 0.42) * 7);
        const a = -0.13 * half * (16 / 9) * far;
        const b = 0.2 * half * far + 0.36 + drop;
        const cp = Math.cos(f.pitch);
        const sp = Math.sin(f.pitch);
        const ahead = far * cp - b * sp;
        v.duckY = f.y + far * sp + b * cp;
        DUCK.x = f.x - Math.sin(f.yaw) * ahead + Math.cos(f.yaw) * a;
        DUCK.z = f.z - Math.cos(f.yaw) * ahead - Math.sin(f.yaw) * a;
        f.light = mix(0.3, 0.42, smooth(0, 0.3, s));
        f.at = [f.x, f.y + 1.5, f.z];
        f.base = 1.6 * smooth(0, 0.2, s);
        if (s > 1.45 && !this.gone) {
          this.gone = true;
          v.duckY = undefined;
          // Behind the duck, so no ball is cut by the lens.
          const bx = DUCK.x - Math.sin(f.yaw) * 4;
          const bz = DUCK.z - Math.cos(f.yaw) * 4;
          fireball(bx, f.y - 0.9, bz, 7.5, 110, 0.8);
          spray(DUCK.x, f.y + 0.4, DUCK.z, 3000, 9, 9, 0, 0.6, 0, 2);
        }
        if (this.gone) {
          v.duckY = undefined;
          f.light = 1;
          f.shake = 1;
        }
      }
    },
  },
  // The last blast before the silence, seen from the roof beams.
  last: {
    len: 0.8,
    set() {
      rich();
      crew('zerg', 'thirteen', 'greg');
    },
    ready() {
      this.n = 0;
      f.base = 0.8;
    },
    each(t, dt, g, v) {
      while (this.n < 30 && t * 60 > this.n) {
        const i = this.n++;
        const q = i * 2.399;
        const r = Math.sqrt(i) * 3.3;
        const x = Math.cos(q) * r;
        const z = 12 + Math.sin(q) * r;
        if (Math.abs(x) < 24 && z < 40) {
          g.smash(x, z, 4, 5, 9);
          bang(x, z, 3.6, 12, 1900);
        }
        const k = 10 + i;
        fling(k, x, at(x, z) + 1, z, rand(-6, 6), rand(12, 19), rand(-2, 9), 0);
      }
      v.u.uSwell.value.set(0, 12, t * 38, 3 * Math.exp(-t * 1.8));
      v.flags.partial = false;
      aim(-1.5 + t * 2, 14.5, 38 - t * 4, 0, 6.5, 10);
      f.fov = 82;
      f.white = 0.4 * Math.exp(-t * 16);
      f.shock = [0.5, 0.45, t * 2.2, 0.06 * Math.exp(-t * 3)];
    },
  },
};
