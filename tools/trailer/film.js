// The film crew: camera, clock, motion blur and the lens.
import * as flight from '../../src/flight.js';
import { shots } from './shots.js';
import { Lens } from './lens.js';

const FPS = 60;
export const f = { x: 0, y: 10, z: 40, yaw: 0, pitch: 0, roll: 0, fov: 72, speed: 1, shake: 0, light: 1, t: 0, n: 0, marks: [], own: false, lit: 0, hit: 0, base: 0, at: [0, 0, 0] };
const TAU = Math.PI * 2;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const out = (k, p = 3) => 1 - (1 - clamp(k)) ** p;
export const into = (k, p = 3) => clamp(k) ** p;
export const rand = (a, b) => a + Math.random() * (b - a);

// Smooth noise for hand-held shake.
function wob(t, s) {
  return Math.sin(t * 7.3 + s) * 0.5 + Math.sin(t * 17.1 + s * 2.3) * 0.32 + Math.sin(t * 31.7 + s * 4.1) * 0.18;
}

export function aim(x, y0, z, tx, ty, tz) {
  // The lens never sinks into the gold.
  const y = Math.max(y0, Math.max(at(x, z), at(x + 0.4, z), at(x - 0.4, z), at(x, z + 0.4), at(x, z - 0.4)) + 0.4);
  f.x = x;
  f.y = y;
  f.z = z;
  f.yaw = Math.atan2(x - tx, z - tz);
  f.pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z));
}

// Camera keys: [time, x, y, z, target x, y, z, fov]; a smooth curve through all.
export function rail(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) {
    i++;
  }
  const a = keys[i];
  const b = keys[i + 1];
  const p = keys[Math.max(0, i - 1)];
  const q = keys[Math.min(keys.length - 1, i + 2)];
  const k = clamp((t - a[0]) / (b[0] - a[0]));
  const v = [];
  for (let c = 1; c < a.length; c++) {
    const span = b[0] - a[0];
    const m0 = i === 0 ? 0 : ((b[c] - p[c]) / (b[0] - p[0])) * span;
    const m1 = i === keys.length - 2 ? 0 : ((q[c] - a[c]) / (q[0] - a[0])) * span;
    const k2 = k * k;
    const k3 = k2 * k;
    v.push((2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * m1);
  }
  aim(...v.slice(0, 6));
  if (v.length > 6) {
    f.fov = v[6];
  }
}

export const game = () => window.ark.app.game;
export const at = (x, z) => game().gold.at(x, z);

// Moves the player; most powers start from there.
export function stand(x, z, tx, ty, tz) {
  const g = game();
  g.p.x = x;
  g.p.z = z;
  g.p.vx = 0;
  g.p.vz = 0;
  g.p.wasG = null;
  g.p.gap = 0;
  g.p.y = g.ground(x, z);
  const dy = ty - (g.p.y + 1.7);
  window.ark.look(Math.atan2(x - tx, z - tz), Math.atan2(dy, Math.hypot(tx - x, tz - z)));
}

export function rich(more = {}) {
  const g = game();
  Object.assign(g.lvl, { tool: 8, bag: 7, grip: 6, luck: 7, hunter: 9, boots: 4, cloak: 1, slam: 6, keg: 6, split: 5, throw: 6, bounce: 4, rush: 5, horn: 5, crew: 10, picks: 9, ale: 7, hammers: 6, haggle: 13, wedge: 7, chain: 5, ravens: 3 }, more);
  g.restless = true;
  g.lockPlates();
}

export function crew(...secrets) {
  const g = game();
  secrets.forEach((id) => {
    g.secrets[id] = 1;
  });
  g.setCrew();
  g.gregs.forEach((i) => {
    g.crewB[i * 4 + 3] = g.sizeOf(i);
    g.touchDwarf(i);
  });
}

// Puts dwarf i on the spot, facing a point.
export function put(i, x, z, tx = x, tz = z + 1, size = 0) {
  const g = game();
  const d = Math.hypot(tx - x, tz - z) || 1;
  g.crewA.set([x, z, x + ((tx - x) / d) * 0.02, z + ((tz - z) / d) * 0.02], i * 4);
  g.crewB[i * 4] = g.time - 1;
  g.crewB[i * 4 + 1] = g.time - 0.9;
  if (size > 0) {
    g.crewB[i * 4 + 3] = size;
  }
  g.crewTurn[i]++;
  g.touchDwarf(i);
}

export function fling(i, x, y, z, vx, vy, vz, left = 0) {
  game().airborne.push({ i, x, y, z, vx, vy, vz, t: 0, left, drop: true });
}

export function flash(x, y, z, w) {
  window.ark.view.u.uFlash.value.set(x, y, z, w);
}

// A ball of fire: soot-cooling flakes, chunks and coins.
export function fireball(x, y, z, r, n, up = 1) {
  const v = window.ark.view;
  for (let i = 0; i < n; i++) {
    const q = Math.random() * TAU;
    const e = Math.asin(rand(-0.2, 1));
    const s = r * (0.5 + Math.random() * 1.6);
    v.toss(x + Math.cos(q) * r * 0.15, y, z + Math.sin(q) * r * 0.15, Math.cos(q) * Math.cos(e) * s, Math.sin(e) * s * 1.2 * up + r * 0.5, Math.sin(q) * Math.cos(e) * s, rand(0.9, 2.1), 6.01, 0, 0, 0, Math.random() * 0.06);
  }
}

// Coins thrown from a spot in a cone; hard is speed, wide is spread.
export function spray(x, y, z, n, hard, wide, kind = 0, r = 1, late = 0, long = 3) {
  const v = window.ark.view;
  for (let i = 0; i < n; i++) {
    const q = Math.random() * TAU;
    const s = Math.sqrt(Math.random());
    const o = s * wide;
    v.toss(x + Math.cos(q) * s * r, y, z + Math.sin(q) * s * r, Math.cos(q) * o, hard * rand(0.35, 1) * (1.1 - s * 0.5), Math.sin(q) * o, long * rand(0.6, 1), kind, 0, 0, 0, Math.random() * late);
  }
}

// One blast for the lens: fire, gold, light and a jolt.
export function bang(x, z, r = 3, fire = 12, coins = 900, y = at(x, z)) {
  const d = Math.hypot(x - f.x, z - f.z, y - f.y);
  fireball(x, y + 0.5, z, r * 2.2, fire, 1.2);
  spray(x, y + 0.3, z, coins, 17, 8, 0, r * 0.5, 0.06, 2.6);
  spray(x, y + 0.3, z, Math.round(coins / 14), 14, 7, 4, r * 0.5, 0.04, 2.4);
  spray(x, y + 0.5, z, Math.round(coins / 9), 20, 14, 2, 0.8, 0.04, 0.8);
  f.at = [x, y + 3, z];
  f.lit = Math.max(f.lit, clamp(d / 14, 0.35, 1.6));
  f.hit = Math.max(f.hit, 1.6 / (1 + d * 0.07));
}

// Real blasts and landings in the game get the full show.
export function showy(r = 3, fire = 12, coins = 900) {
  const g = game();
  const { blast, gregland } = g.on;
  g.on.blast = (k, q, v) => {
    blast(k, q, v);
    bang(k.x, k.z, k.small ? r * 0.6 : r, k.small ? Math.ceil(fire / 3) : fire, k.small ? coins / 4 : coins, k.y);
  };
  g.on.gregland = (k, q, v, b) => {
    gregland(k, q, v, b);
    bang(k.x, k.z, r, fire, coins);
  };
}

// Steps into the player's own eyes.
export function eyes() {
  f.own = true;
  window.ark.end.k = 0;
  window.ark.cam.mix = 0;
  document.getElementById('start').click();
}

// The game in fine time steps, so slow motion stays smooth.
function fine(g) {
  let left = 0;
  g.update = (dt) => {
    g.time += dt;
    g.acc = 0;
    left += dt;
    flight.pace(dt);
    if (g.kegs.length > 0) {
      g.stepKeg();
    }
    if (g.shot) {
      g.stepShot(dt);
    }
    if (g.shower) {
      g.stepShower();
    }
    if (g.airborne.length > 0) {
      g.stepGreg();
    }
    if (g.fire) {
      g.stepFire(dt);
    }
    g.stepPet(dt);
    g.stepHorn();
    g.stepQuake();
    g.stepBreaking();
    while (left >= 1 / 60) {
      left -= 1 / 60;
      g.gold.step(20000);
    }
    let guard = 0;
    while (g.tick * 0.1 < g.time && guard++ < 40) {
      g.stepCrew();
    }
    g.gold.meetWalls();
    g.pickNear();
  };
}

function rig() {
  const { view, sound, end, cam } = window.ark;
  view.flags.dynres = false;
  view.flags.cull = false;
  view.flags.hide = false;
  view.scale = 1;
  view.resize(innerWidth, innerHeight);
  const set = view.setCamera.bind(view);
  view.setWide = () => {};
  view.setCamera = (x, y, z, a, b, r) => {
    if (f.own) {
      f.x = x;
      f.y = y;
      f.z = z;
      f.yaw = a;
      f.pitch = b;
      f.roll = r;
    }
    const s = f.shake + f.hit;
    const t = f.t;
    view.tool.visible = f.own;
    view.camera.fov = f.fov;
    view.camera.updateProjectionMatrix();
    set(f.x + wob(t, 1) * s * 0.3, f.y + wob(t, 2) * s * 0.3, f.z, f.yaw + wob(t, 3) * s * 0.045, f.pitch + wob(t, 4) * s * 0.045, f.roll + wob(t, 5) * s * 0.05);
  };
  const beast = view.checkDragon.bind(view);
  view.checkDragon = () => {
    beast();
    const d = view.drakeAt;
    if (d) {
      view.drakeM.visible = true;
      view.flyAt.value.set(d[0], d[1], d[2]);
      view.flyWay.value.z = d[3];
    }
  };
  end.k = 1;
  cam.mix = 1;
  // Every sound the game would make goes on a list instead.
  const names = new Proxy({}, { get: (_, k) => k });
  sound.ctx = { currentTime: 0 };
  sound.start = () => {};
  sound.setSlide = () => {};
  sound.clinks = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `clink${i}`);
  sound.voices = [0, 1, 2, 3].map((i) => `voice${i}`);
  for (const k of ['thud', 'crunch', 'anvil', 'boom', 'noon', 'roar', 'snap', 'shatter', 'warHorn', 'star', 'quack', 'fall', 'pluck']) {
    sound[k] = names[k];
  }
  sound.jig = () => f.marks.push([f.t, 'jig', 1, 1]);
  sound.play = (b, gain, rate = 1, delay = 0) => f.marks.push([+(f.t + delay / Math.max(0.2, f.speed)).toFixed(4), b, +gain.toFixed(3), +(rate * mix(0.6, 1, clamp(f.speed))).toFixed(3)]);
  document.body.style.visibility = 'hidden';
}

function turn(dt) {
  window.clock.t += dt * 1000;
  window.clock.tick();
  window.filmFrame();
}

const film = {
  f,
  async run(id, only, sub) {
    const shot = shots[id];
    const { view } = window.ark;
    const g = game();
    fine(g);
    const draw = view.render.bind(view);
    const skip = (time) => {
      view.u.uTime.value = time;
    };
    // Only slots that were ever used are drawn.
    let used = 0;
    const toss = view.toss.bind(view);
    view.toss = (...a) => {
      used = Math.max(used, view.flyNext + 1);
      toss(...a);
    };
    const upload = view.uploadFly.bind(view);
    view.uploadFly = () => {
      view.flyG.instanceCount = Math.max(1, used);
      upload();
    };
    view.render = skip;
    const total = Math.round(shot.len * FPS);
    f.t = 0;
    await shot.set?.(g, view);
    fine(game());
    // Settle the hall, then draw a few times so every treasure is known.
    f.t = 0;
    f.speed = 1;
    for (let i = 0; i < (shot.settle ?? 20); i++) {
      turn(1 / 60);
    }
    shot.ready?.(g, view);
    shot.each?.(0, 0, g, view);
    view.render = draw;
    for (let i = 0; i < 24; i++) {
      turn(1e-6);
    }
    const lens = new Lens(view.renderer.domElement);
    // A run-up, so the first blow lands on the first frame.
    f.marks.length = 0;
    for (let i = 0; i < (shot.lead ?? 0); i++) {
      view.render = skip;
      turn(1 / 60);
    }
    f.marks.forEach((m) => {
      m[0] = 0;
    });
    view.render = draw;
    const want = only ? only.map((t) => Math.min(total - 1, Math.round(t * FPS))) : null;
    const last = want ? Math.max(...want) + 1 : total;
    let bytes = 0;
    const began = window.clock.real();
    for (let n = 0; n < last; n++) {
      const keep = !want || want.includes(n);
      f.n = n;
      // Frozen time hardly blurs, so it needs fewer sub-frames.
      const parts = !keep ? Math.min(sub, 3) : f.speed < 0.3 ? Math.ceil(sub * 0.5) : sub;
      const shut = shot.shutter ?? 0.62;
      if (keep) {
        lens.clear();
      }
      for (let s = 0; s < parts; s++) {
        const k = (s / parts) * shut;
        const step = ((s === 0 ? 1 - shut + shut / parts : shut / parts) / FPS) * f.speed;
        f.lit *= Math.exp(-step * 5);
        f.hit *= Math.exp(-step * 6);
        if (!shot.dark) {
          flash(...f.at, f.base + f.lit);
        }
        f.t = (n + k) / FPS;
        view.render = keep ? draw : skip;
        shot.each?.(f.t, (s === 0 ? 1 - shut + shut / parts : shut / parts) / FPS, game(), view);
        if (s > 0) {
          view.flags.partial = true;
        }
        turn(((s === 0 ? 1 - shut + shut / parts : shut / parts) / FPS) * f.speed);
        if (keep) {
          lens.add();
        }
      }
      if (keep) {
        const blob = await lens.shoot(f, shot.look ?? {});
        bytes += blob.size;
        await fetch(`/${want ? 'still' : 'raw'}/${id}/${String(n).padStart(4, '0')}.jpg`, { method: 'POST', body: blob });
      }
    }
    if (!want) {
      await fetch(`/raw/${id}/marks.json`, { method: 'POST', body: JSON.stringify(f.marks) });
    }
    return `${((window.clock.real() - began) / last).toFixed(0)} ms a frame, ${used} pieces, ${last} frames, ${(bytes / 1e6).toFixed(1)} MB, gl error ${view.gl.getError()}`;
  },
  // Writes the game's own sounds out as raw numbers.
  async sounds() {
    const { Sound } = await import('../../src/audio.js');
    const s = new Sound();
    const off = new OfflineAudioContext(1, 44100, 44100);
    off.createDynamicsCompressor = off.createDynamicsCompressor.bind(off);
    window.AudioContext = function () {
      return off;
    };
    s.start();
    const list = { thud: s.thud, crunch: s.crunch, anvil: s.anvil, boom: s.boom, noon: s.noon, roar: s.roar, snap: s.snap, shatter: s.shatter, warHorn: s.warHorn, star: s.star, quack: s.quack, fall: s.fall, pluck: s.pluck };
    s.clinks.forEach((b, i) => {
      list[`clink${i}`] = b;
    });
    s.voices.forEach((b, i) => {
      list[`voice${i}`] = b;
    });
    for (const [k, b] of Object.entries(list)) {
      await fetch(`/sfx/${k}.f32`, { method: 'POST', body: b.getChannelData(0).slice().buffer });
    }
    return Object.keys(list).join(' ');
  },
};

export function ready() {
  rig();
  window.film = film;
}
