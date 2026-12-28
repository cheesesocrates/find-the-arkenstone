import { CHEST, GONG_Y, COINS_PER_M3, CELL, DUCK, GONGS, HALF_X, HALF_Z, MASK, NX, ROW, WELL, SCALE, SPAWN, DOOR, DRAGON, KING_FACE, bedAt, dragonTop, floorAt, rng, roofAt } from './world.js';
import { away, blocked, room, standBy, stoneAt, touch } from './solid.js';
import { LAYER, Gold } from './gold.js';
import { AWAY, BAGS, BULGE, BY_ID, CREW, DROP_WAIT, FIND_PAY, GIFTS, GONE, GRADES, GREGS, HOPS, HORN_TIME, JUMP, MARKS, MARK_PAY, MAX_CREW, NOON, PARTY, POWER, RAVEN, REST, SECRETS, SECRET_PAY, SPEED, THROW_HITS, TOOLS, UPGRADES, ZERG, alePace, bigSwing, chainPart, fusedPay, fusedSpeed, hammerHits, hornPay, kegHits, picksPay, reach, rushPay, rushTime, slamHits } from './economy.js';
import { PLATE, PX, PZ } from './gold.js';
import { nameOf } from './names.js';
import { BARREL, GIRTH, fly, inFlame, inShaft, overWell, solve, targetOf } from './flight.js';

// Goblet, crown, jewel, vase, chest, sword, harp, helm, idol, lunch.
const TREASURE = [
  { size: 0.42, value: 600, odds: 0.3 },
  { size: 0.4, value: 9000, odds: 0.08 },
  { size: 0.26, value: 3000, odds: 0.16 },
  { size: 0.62, value: 1600, odds: 0.18 },
  { size: 0.7, value: 14000, odds: 0.06 },
  { size: 0.75, value: 2400, odds: 0.1 },
  { size: 0.7, value: 5200, odds: 0.05 },
  { size: 0.42, value: 2000, odds: 0.07 },
  { size: 0.62, value: 25000, odds: 0 },
  { size: 0.9, value: 100, odds: 0 },
  { size: 0.55, value: 1000, odds: 0 },
];
const IDOL = 8;
// Room a head needs under the roof, counted from the feet.
const HEAD = 2.1;
const LUNCH = 9;
const DUCKY = 10;
const COUNT = 1200;
const WHEEL = 64;
const TICK = 0.1;
const SPOT = 0.62;
const HYPE = 12;
// Three sorts of dwarf: plain, tiny and golden.
const PLAIN = 0;
const TINY = 1;
const GOLDEN = 2;
const BLOW = 0.03;
const OUCH = ['Ow! Fine, digging faster!', 'I was resting my eyes!', 'That was my good helmet!', 'Yes boss! Fast boss!', 'You hit like a goblin!'];
const FINDS = ['I found a crown! It fits!', 'Look at the size of this one!', 'Mine! No wait. Yours.', 'This goblet still has wine in it!', 'I licked it. It is gold.', 'Found a boot. And 400 rubies.'];
const DROPS = ['AAAAAAAA!', 'WHO DUG THIS HOLE?', 'I CAN FLY! No. No I cannot.', 'LOOK OUT BELOW!', 'It was a very deep well!'];
// Heights of the balls that make up a dwarf, for one of size 1.
const BODY_AT = [0.3, 0.7, 1.1];
// How much room you and a dwarf need. shaders.js uses the same.
export const SHOVE = { you: 0.55, him: 0.42, high: 3 };
// How long a Greg stands still and sulks after a hit.
const SULK = 6;
// From how far a tool still reaches a dwarf.
const ARM = 3.4;
// Steeper than this a keg goes straight up.
const UP = 0.93;
// The eyes, above the feet.
const EYE = 1.62;
// Seconds a dwarf needs to fall down the well and be shot out again.
const DOWN = 1.6;
// Coins skimmed per metre walked, as a part of one swing.
const SWEEP = { every: 0.25, part: 0.15 };
// How far the feet may sink into a slope, and how softly they follow.
const SINK = 0.45;
const SOFT = 0.1;
// How the feet drop when the gold under them is gone.
const FALL = { speedup: 22, brake: 6 };
const LANDED = ['Again! Again!', 'Nobody tosses a Greg!', 'I can see my house from here!', 'Tell the elf nothing!', 'Bones? Fine. Beard? Fine.'];
const IDOL_SPOTS = [[6.6, 61.7], [-6.6, 61.7], [-29.6, 61.5], [29.6, 61.5], [29.4, -61.8], [-29.4, -61.8], [59.6, 1.8], [-59.6, -45.8]];

// Hits on Greg and dwarves thrown before their secrets give in.
const HITS = 7;
const THROWN = 30;
const COUNTS = ['One! Ow!', 'Two! I am counting!', 'Three. Stop it.', 'Four! My good helmet!', 'Five. Last warning.', 'SIX!', 'SEVEN!'];
const HOT = ['HOT! HOT! HOT!', 'My beard is on fire!', 'I smell bacon. It is me!'];
const GRUNTS = ['Hey! Watch it!', 'I am on your side!', 'Hit the gold, not me!', 'Greg is over there!', 'My mother gave me that helmet!'];
const COLD = ['Cold in there! It wants powder!', 'I am not coal!'];
// Below this much gold, in cubic metres, the crew hunts leftovers.
const LEFTOVERS = 900;
export class Game {
  constructor(seed, save) {
    this.seed = seed;
    this.on = {};
    this.time = 0;
    this.acc = 0;
    this.gold = new Gold(seed);
    this.purse = 0;
    this.bag = 0;
    this.bagValue = 0;
    this.earned = 0;
    this.found = false;
    // Counts for the secrets that take several tries.
    this.tries = { hit: 0, thrown: 0 };
    this.hornSpot = null;
    this.renown = 0;
    this.lvl = {};
    for (const u of UPGRADES) {
      this.lvl[u.id] = 0;
    }
    this.secrets = {};
    this.idols = 0;
    this.kegs = [];
    this.swings = 0;
    this.ready = {};
    this.spot = { p: -1, x: 0, z: 0 };
    this.combo = 0;
    this.comboAt = -9;
    this.quake = [];
    this.breaking = [];
    this.slam = 0;
    this.rushEnd = 0;
    this.hornEnd = 0;
    this.noonAt = 0;
    this.noonEnd = 0;
    this.shot = null;
    this.shower = null;
    this.fire = null;
    this.airborne = [];
    this.nextGreg = 0;
    this.hype = new Float32Array(GREGS.length).fill(-1);
    this.findAt = 40;
    this.marks = 0;
    this.flood = 0;
    this.partyEnd = 0;
    this.swept = 0;
    this.sweptN = 0;
    this.sweptAt = 0;
    // The gongs struck so far, and when the last one rang.
    this.rung = 0;
    this.rungAt = -99;
    this.rungWas = -1;
    this.hitAt = 0;
    this.dropAt = 0;
    this.still = 0;
    this.stare = 0;
    this.knocks = 0;
    this.knockAt = -9;
    this.jumps = [];
    this.p = { x: SPAWN.x, z: SPAWN.z, y: floorAt(SPAWN.x, SPAWN.z), vy: 0, sink: 0, gap: 0, gapV: 0, wasG: null, wasX: 0, wasZ: 0, vx: 0, vz: 0, ground: true };
    this.aim = { hit: false, wall: false, x: 0, y: 0, z: 0, dx: 0, dz: -1, t: 99, kind: '', id: 0, who: -1, whoT: 99, pet: false, arrow: false };
    this.simCells = 0;
    this.crewIncome = 0;
    this.crewRate = 0;
    this.away = 0;
    this.placeStone();
    this.placeTreasure();
    this.placeArrow();
    this.pet = { x: CHEST.x, z: CHEST.z, y: 0, turn: -0.8, hop: 0, bite: 0, sum: 0 };
    this.pet.y = this.ground(CHEST.x, CHEST.z);
    this.initCrew();
    if (save) {
      this.restore(save);
    }
    this.lockPlates();
    // Counted again on every load, so an old save can still reach 100.
    this.startVolume = this.gold.volume() + this.gold.dug - this.gold.poured;
  }

  emit(name, a, b, c, d) {
    const f = this.on[name];
    if (f) {
      f(a, b, c, d);
    }
  }

  // Somewhere in the hall, always in the last and hardest layer.
  // First a random part of the map, so no corner is ever ruled out.
  placeStone() {
    const r = rng(this.seed ^ 0x51ab);
    const parts = new Map();
    for (let z = -63; z < 63; z += 0.5) {
      for (let x = -63; x < 63; x += 0.5) {
        if (this.stoneFits(x, z)) {
          const key = Math.floor(x / 12) * 100 + Math.floor(z / 12);
          if (!parts.has(key)) {
            parts.set(key, []);
          }
          parts.get(key).push([x, z]);
        }
      }
    }
    const all = [...parts.values()].filter((p) => p.length > 5);
    const part = all[Math.floor(r() * all.length)];
    const [x, z] = part[Math.floor(r() * part.length)];
    this.stone = { x, z, y: 0.42, r: 0.5 };
  }

  // Deep enough that no gleam gets out, and nothing in the way.
  stoneFits(x, z) {
    const g = this.gold;
    const k = g.index(x, z);
    const left = g.core[k] - g.bed[k];
    // Never in an archway: that would be too mean.
    if (left < 2 || left > 4.5 || (Math.abs(x) > 27 && Math.abs(x) < 37)) {
      return false;
    }
    if (blocked(x, z, 2) || !g.deep(x, z, 1, 2.9)) {
      return false;
    }
    for (let a = 0; a < 6.28; a += 0.785) {
      if (dragonTop(x + Math.cos(a) * 3, z + Math.sin(a) * 3) > 0) {
        return false;
      }
    }
    return dragonTop(x, z) === 0 && this.sealed(x, z, left);
  }

  // Weaker tools can take the upper layers of every plate around here.
  // What they leave over the stone must still be a whole layer.
  sealed(x, z, left) {
    const g = this.gold;
    const hardest = GRADES[0].left;
    let most = 0;
    for (let b = -2; b <= 2; b++) {
      for (let a = -2; a <= 2; a++) {
        const p = g.plateOf[g.index(x + a * 2, z + b * 2)];
        const over = g.home[p] < 0 ? 0 : g.left(g.home[p]) - hardest;
        most = Math.max(most, Math.ceil(over / LAYER + 0.02));
      }
    }
    return left - most * LAYER > 1;
  }

  placeTreasure() {
    const r = rng(this.seed ^ 0x9e37);
    this.treasure = [];
    this.grid = new Map();
    while (this.treasure.length < COUNT) {
      const x = -61 + r() * 122;
      const z = -61 + r() * 107;
      if (blocked(x, z, 0.4) || stoneAt(x, z) || bedAt(x, z) > 0.1) {
        continue;
      }
      const top = this.gold.at(x, z);
      if (top < 1.6) {
        continue;
      }
      let roll = r();
      let type = 0;
      while (type < 7 && roll > TREASURE[type].odds) {
        roll -= TREASURE[type].odds;
        type++;
      }
      const surface = r() < 0.2;
      this.addTreasure(type, x, surface ? top + TREASURE[type].size * 0.25 : 0.4 + r() * (top - 0.8), z, r());
    }
    for (const s of IDOL_SPOTS) {
      this.addTreasure(IDOL, s[0], Math.max(this.gold.at(s[0], s[1]), floorAt(s[0], s[1])), s[1], r());
    }
    while (this.treasure.length < COUNT + 13) {
      const x = -26 + r() * 52;
      const z = -44 + r() * 70;
      if (!blocked(x, z, 1) && bedAt(x, z) < 0.1 && this.gold.loose(x, z) > 2.5) {
        this.addTreasure(IDOL, x, this.gold.at(x, z) - 0.8 - r() * 0.9, z, r());
      }
    }
    this.addTreasure(LUNCH, -20.4, this.gold.at(-20.4, 33) + 0.02, 33, 0.3);
    this.addTreasure(DUCKY, DUCK.x, this.gold.at(DUCK.x, DUCK.z) + 0.34, DUCK.z, 0.62);
  }

  addTreasure(type, x, y, z, seed) {
    const t = TREASURE[type];
    const id = this.treasure.length;
    this.treasure.push({ x, z, y, type, size: t.size, value: t.value, taken: false, seed });
    const key = ((z + HALF_Z) >> 2) * 64 + ((x + HALF_X) >> 2);
    if (!this.grid.has(key)) {
      this.grid.set(key, []);
    }
    this.grid.get(key).push(id);
  }

  placeArrow() {
    const x = 16.4;
    const z = -32 + 2.35;
    this.arrow = { x, y: this.gold.at(x, z + 1.5) + 2.1, z };
  }

  // Each dwarf is a row of numbers that only changes when he decides.
  initCrew() {
    this.crewN = 0;
    this.crewA = new Float32Array(MAX_CREW * 4);
    this.crewB = new Float32Array(MAX_CREW * 4);
    this.crewLeft = new Uint8Array(MAX_CREW);
    this.crewTurn = new Uint8Array(MAX_CREW);
    this.crewDirty = new Uint8Array(MAX_CREW);
    this.crewKind = new Uint8Array(MAX_CREW);
    // Which Greg each dwarf is, and where each Greg stands in the list.
    this.gregNo = new Int8Array(MAX_CREW).fill(-1);
    this.gregs = [];
    // Place among his own sort, which gives each dwarf his name.
    this.crewNo = new Int16Array(MAX_CREW);
    // Until when a dwarf minds being hit again.
    this.sore = new Float32Array(MAX_CREW);
    this.kinds = [0, 0, 0];
    this.crewDirtyList = [];
    this.wheel = [];
    for (let i = 0; i < WHEEL; i++) {
      this.wheel.push([]);
    }
    this.tick = 0;
    this.crewRand = rng(this.seed ^ 77);
  }

  // Hires until every sort of dwarf is up to its number.
  setCrew() {
    const s = this.secrets;
    const want = [CREW[this.lvl.crew], s.zerg ? ZERG : 0, s.thirteen ? 13 : 0];
    for (let kind = 0; kind < 3; kind++) {
      while (this.kinds[kind] < want[kind] && this.crewN < MAX_CREW) {
        this.hire(kind);
      }
    }
  }

  hire(kind) {
    const i = this.crewN;
    const r = this.crewRand;
    this.crewN++;
    this.crewNo[i] = this.kinds[kind];
    this.kinds[kind]++;
    this.crewKind[i] = kind;
    if (kind === PLAIN && this.gregs.length < GREGS.length) {
      this.gregNo[i] = this.gregs.length;
      this.gregs.push(i);
    }
    // A big crew arrives spread out, not in one heap.
    const wide = 10 + Math.min(26, this.crewN * 0.2);
    const deep = 3 + Math.min(12, this.crewN * 0.08);
    let x = 0;
    let z = 43;
    for (let n = 0; n < 8; n++) {
      x = (r() - 0.5) * wide;
      z = 43 - r() * deep;
      if (!blocked(x, z, 0.4) && Math.hypot(x - this.p.x, z - this.p.z) > 2.5) {
        break;
      }
    }
    this.crewA[i * 4 + 2] = x;
    this.crewA[i * 4 + 3] = z;
    // The whole part of this number tells the painter his sort.
    this.crewB[i * 4 + 2] = r() * 0.99 + kind;
    this.crewB[i * 4 + 3] = this.sizeOf(i);
    this.sendDwarf(i);
  }

  isGreg(i) {
    return this.gregNo[i] >= 0;
  }

  name(i) {
    return nameOf(this.crewKind[i], this.crewNo[i]);
  }

  // The Greg who took the seventh hit is the one who grew.
  isGiant(i) {
    return this.secrets.greg !== undefined && this.gregNo[i] === (this.tries.giant || 0);
  }

  sizeOf(i) {
    if (this.crewKind[i] === TINY) {
      return 0.5 + this.crewRand() * 0.12;
    }
    if (this.isGiant(i)) {
      return 3.2;
    }
    return this.isGreg(i) ? 1.22 + (i % 3) * 0.12 : 0.92 + this.crewRand() * 0.26;
  }

  // What one dwarf digs next to a plain one.
  dwarfPay(i) {
    const kind = this.crewKind[i];
    const giant = this.isGiant(i) ? 25 : 1;
    const hot = this.isGreg(i) && this.time < this.hype[this.gregNo[i]] ? 3 : 1;
    return (kind === GOLDEN ? 10 : 1) * giant * hot;
  }

  // How fast this dwarf runs and digs.
  pace(i) {
    return alePace(this.lvl.ale) * (this.crewKind[i] === TINY ? 1.6 : 1);
  }

  // Where a dwarf is right now, half way along his walk or not.
  dwarfAt(i) {
    const a = this.crewA;
    const b = this.crewB;
    const o = i * 4;
    const k = Math.min(1, Math.max(0, (this.time - b[o]) / (b[o + 1] - b[o])));
    const x = a[o] + (a[o + 2] - a[o]) * k;
    const z = a[o + 1] + (a[o + 3] - a[o + 1]) * k;
    const s = this.shove(x, z, b[o + 3]);
    return { x: x + s * (x - this.p.x), z: z + s * (z - this.p.z) };
  }

  // Your body pushes a dwarf aside. The painter uses the same sum.
  shove(x, z, size) {
    const p = this.p;
    const gap = Math.hypot(x - p.x, z - p.z);
    const wide = SHOVE.you + SHOVE.him * size;
    if (gap >= wide) {
      return 0;
    }
    const over = Math.abs(p.y - this.ground(x, z));
    const near = Math.min(1, Math.max(0, SHOVE.high - over));
    return ((wide - gap) / Math.max(0.05, gap)) * near;
  }

  // Makes a dwarf run to a place from wherever he is.
  sendTo(i, x, z, pace) {
    const at = this.dwarfAt(i);
    const o = i * 4;
    const walk = Math.hypot(x - at.x, z - at.z) / pace;
    this.crewA[o] = at.x;
    this.crewA[o + 1] = at.z;
    this.crewA[o + 2] = x;
    this.crewA[o + 3] = z;
    this.crewB[o] = this.time;
    this.crewB[o + 1] = this.time + walk + 0.01;
    this.crewLeft[i] = 12;
    this.crewTurn[i]++;
    this.touchDwarf(i);
    this.book(i, walk + 0.3 + this.crewRand() * 0.6);
  }

  sendDwarf(i) {
    const r = this.crewRand;
    const a = this.crewA;
    const x = a[i * 4 + 2];
    const z = a[i * 4 + 3];
    let tx = x;
    let tz = z;
    const last = this.gold.rest < LEFTOVERS;
    if (last) {
      [tx, tz] = this.leftover(x, z);
    }
    for (let k = 0; k < 12 && !last; k++) {
      const reach = z > 30 ? 34 : 13;
      const nx = x + (r() - 0.5) * reach * 1.4;
      const nz = z + (r() - (z > 30 ? 0.95 : 0.5)) * reach;
      if (nz > 40 || this.wallBetween(x, z, nx, nz)) {
        continue;
      }
      if (this.gold.loose(nx, nz) < 0.4 && !this.canHammer(nx, nz)) {
        continue;
      }
      tx = nx;
      tz = nz;
      break;
    }
    const pace = this.pace(i);
    const walk = Math.hypot(tx - x, tz - z) / (2.6 * pace * (this.crewKind[i] === TINY ? 1.5 : 1));
    a[i * 4] = x;
    a[i * 4 + 1] = z;
    a[i * 4 + 2] = tx;
    a[i * 4 + 3] = tz;
    this.crewB[i * 4] = this.time;
    this.crewB[i * 4 + 1] = this.time + walk + 0.01;
    this.crewLeft[i] = 4 + ((r() * 9) | 0);
    this.touchDwarf(i);
    this.book(i, walk + (0.6 + r() * 0.6) / pace);
  }

  // Near the end the crew looks for the last coins, corners included.
  leftover(x, z) {
    const r = this.crewRand;
    const list = this.gold.spots;
    for (let n = 0; n < 24 && list.length > 0; n++) {
      const k = list[(r() * list.length) | 0];
      const at = this.gold.h[k] - this.gold.bed[k] > 0.06 ? standBy(k) : -1;
      if (at < 0) {
        continue;
      }
      const nx = ((at & MASK) + 0.5) * CELL - HALF_X;
      const nz = ((at >> ROW) + 0.5) * CELL - HALF_Z;
      if (!this.wallBetween(x, z, nx, nz)) {
        return [nx, nz];
      }
    }
    // Sees none from here, so he strolls on and looks again.
    for (let n = 0; n < 12; n++) {
      const a = r() * 6.283;
      const d = 5 + r() * 25;
      const nx = x + Math.cos(a) * d;
      const nz = z + Math.sin(a) * d;
      if (!this.wallBetween(x, z, nx, nz)) {
        return [nx, nz];
      }
    }
    return [x, z];
  }

  touchDwarf(i) {
    if (this.crewDirty[i] === 0) {
      this.crewDirty[i] = 1;
      this.crewDirtyList.push(i);
    }
  }

  wallBetween(x0, z0, x1, z1) {
    const n = Math.max(8, Math.ceil(Math.hypot(x1 - x0, z1 - z0)));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      if (blocked(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.41)) {
        return true;
      }
    }
    return false;
  }

  book(i, delay) {
    const n = Math.min(WHEEL * 8 - 1, Math.max(1, Math.round(delay / TICK)));
    this.wheel[(this.tick + n) % WHEEL].push(i, this.tick + n, this.crewTurn[i]);
  }

  stepCrew() {
    this.tick++;
    const slot = this.wheel[this.tick % WHEEL];
    if (slot.length === 0) {
      return;
    }
    const jobs = slot.splice(0);
    const pay = this.crewPay() * this.blowCoins();
    for (let k = 0; k < jobs.length; k += 3) {
      const i = jobs[k];
      // A dwarf who was called away drops the job he had.
      if (jobs[k + 2] !== this.crewTurn[i]) {
        continue;
      }
      if (jobs[k + 1] > this.tick) {
        slot.push(i, jobs[k + 1], jobs[k + 2]);
        continue;
      }
      if (this.crewLeft[i] === 0) {
        this.sendDwarf(i);
        continue;
      }
      this.crewLeft[i]--;
      this.dwarfDig(i, pay);
      this.book(i, 1.2 / this.pace(i));
    }
  }

  // Coins one plain dwarf brings with one blow, before trade.
  blowCoins() {
    return 45 * (TOOLS[this.lvl.tool].coins / 120) ** 0.5 * picksPay(this.lvl.picks);
  }

  // True where the crew may break fused gold for you.
  canHammer(x, z) {
    if (this.lvl.hammers === 0) {
      return false;
    }
    const p = this.plateAt(x, z);
    return p >= 0 && !this.locked(p);
  }

  // The crew never breaks what your own tool cannot break.
  dwarfDig(i, pay) {
    const a = this.crewA;
    const dx = a[i * 4 + 2] - a[i * 4];
    const dz = a[i * 4 + 3] - a[i * 4 + 1];
    const d = Math.hypot(dx, dz) || 1;
    // Among the last coins he sweeps all around himself.
    const last = this.gold.rest < LEFTOVERS;
    const far = last ? 0.3 : 0.75;
    const x = a[i * 4 + 2] + (dx / d) * far;
    const z = a[i * 4 + 3] + (dz / d) * far;
    const part = this.gold.dig(x, z, last ? 1.7 : 0.7, BLOW) / BLOW;
    const v = part * pay * this.dwarfPay(i) * this.depthPay();
    this.earn(v);
    this.crewIncome += v;
    if (part < 0.3 && this.canHammer(x, z)) {
      const p = this.plateAt(x, z);
      this.hurt(p, (hammerHits(this.lvl.hammers) * this.force()) / this.tough(p), 'crew');
    }
  }

  crewPay() {
    const horn = this.time < this.hornEnd ? hornPay(this.lvl.horn) : 1;
    const noon = this.time < this.noonEnd ? NOON.pay : 1;
    const party = this.time < this.partyEnd ? PARTY.crew / PARTY.pay : 1;
    return horn * noon * party * this.worth();
  }

  secretPay() {
    return (1 + SECRET_PAY) ** Object.keys(this.secrets).length;
  }

  worth() {
    return (this.time < this.partyEnd ? PARTY.pay : 1) * 1.2 ** this.lvl.haggle * this.secretPay() * (1 + this.marks * MARK_PAY) * (1 + this.renown);
  }

  // How much of the hoard has been dug up, in percent.
  dugPart() {
    if (this.gold.rest === 0) {
      return 100;
    }
    return Math.min(99.99, (this.gold.dug / (this.startVolume + this.gold.poured)) * 100);
  }

  checkMarks() {
    if (this.marks < MARKS.length && this.dugPart() >= MARKS[this.marks]) {
      this.marks++;
      this.emit('mark', MARKS[this.marks - 1], this.marks);
    }
  }

  depthPay() {
    return 1 + this.gold.lastDepth * 0.25;
  }

  earn(n) {
    this.purse += n;
    this.earned += n;
  }

  cost(id) {
    const c = BY_ID[id].cost[this.lvl[id]];
    return c === undefined ? Infinity : c;
  }

  // A row shows once you have earned a fair part of its price.
  open(u) {
    if (u.need && this.lvl[u.need] === 0) {
      return false;
    }
    return this.lvl[u.id] > 0 || this.earned >= u.cost[0] * 0.3 || u.id === 'tool' || u.id === 'bag';
  }

  atScale() {
    return Math.hypot(this.p.x - SCALE.x, this.p.z - SCALE.z) < SCALE.r;
  }

  buy(id) {
    const c = this.cost(id);
    if (this.purse < c || !this.open(BY_ID[id])) {
      return false;
    }
    this.purse -= c;
    this.lvl[id]++;
    if (id === 'crew') {
      this.setCrew();
    }
    if (id === 'tool') {
      this.lockPlates();
    }
    this.emit('buy', id);
    return true;
  }

  sell(far) {
    if (this.bag === 0) {
      return 0;
    }
    const n = this.bag;
    // A bag filled to the brim sells for a tenth more.
    const full = n >= BAGS[this.lvl.bag];
    const v = Math.round(this.bagValue * (full ? 1.1 : 1) * (far ? RAVEN[this.lvl.ravens] : 1));
    this.bag = 0;
    this.bagValue = 0;
    this.earn(v);
    this.emit('sell', v, n, far, full);
    return v;
  }

  // Walks a ray to the first thing it meets: gold, stone or a gong.
  look(ox, oy, oz, dx, dy, dz, dt = 0) {
    const reach = this.armLength();
    const a = this.aim;
    const flat = Math.max(0.01, Math.hypot(dx, dz));
    a.dx = dx / flat;
    a.dz = dz / flat;
    a.hit = false;
    a.wall = false;
    a.kind = '';
    a.t = 99;
    this.watchKing(ox, oy, oz, dx, dy, dz, dt);
    let t = 0.25;
    let was = 0;
    while (t < reach) {
      const x = ox + dx * t;
      const y = oy + dy * t;
      const z = oz + dz * t;
      const top = this.gold.at(x, z);
      const stone = touch(x, y, z, 0.02);
      const under = y < top && !stone && !blocked(x, z, 0);
      if (!stone && !under) {
        was = t;
        t += Math.max(0.04, Math.min(0.24, (y - top) * 0.5));
        continue;
      }
      // Steps back until the point sits on the surface.
      if (t - was > 0.02) {
        t = was + (t - was) * 0.4;
        continue;
      }
      a.t = t;
      a.x = x;
      a.y = stone ? y : top;
      a.z = z;
      a.wall = stone !== null;
      a.kind = stone ? stone.kind : 'gold';
      a.id = stone ? stone.id : 0;
      a.hit = !stone && this.gold.bed[this.gold.index(x, z)] + 0.02 < top;
      break;
    }
    this.lookAtFolk(ox, oy, oz, dx, dy, dz, reach);
    return a;
  }

  armLength() {
    return 4.6 + this.lvl.tool * 1.1;
  }

  // Finds the dwarf, the chest or the arrow right under your sight.
  lookAtFolk(ox, oy, oz, dx, dy, dz, reach) {
    const a = this.aim;
    // Where the ray enters a ball, or 99 when it goes past.
    const ball = (x, y, z, r) => {
      const t = (x - ox) * dx + (y - oy) * dy + (z - oz) * dz;
      const m2 = (ox + dx * t - x) ** 2 + (oy + dy * t - y) ** 2 + (oz + dz * t - z) ** 2;
      return t > 0 && m2 < r * r ? Math.max(0, t - Math.sqrt(r * r - m2)) : 99;
    };
    a.who = -1;
    a.whoT = 99;
    const far = Math.min(a.t + 0.4, 11);
    for (let i = 0; i < this.crewN; i++) {
      const s = this.crewB[i * 4 + 3];
      const o = i * 4;
      const A = this.crewA;
      // Too far whichever end of his walk he is at: no need to look.
      const lo = Math.min(Math.abs(A[o] - ox), Math.abs(A[o + 2] - ox));
      if (lo > 13 && (A[o] - ox) * (A[o + 2] - ox) > 0) {
        continue;
      }
      const g = this.dwarfAt(i);
      const ahead = (g.x - ox) * dx + (g.z - oz) * dz;
      if (Math.abs(g.x - ox) > 13 || Math.abs(g.z - oz) > 13 || ahead < -s) {
        continue;
      }
      const y = this.ground(g.x, g.z);
      for (const up of BODY_AT) {
        const t = ball(g.x, y + up * s, g.z, 0.47 * s);
        if (t < a.whoT && t < far && !this.flying(i)) {
          a.whoT = t;
          a.who = i;
        }
      }
    }
    const near = Math.min(reach, 6, a.t + 0.4);
    const q = this.pet;
    a.pet = ball(q.x, q.y + 0.55, q.z, 0.72) < near;
    a.arrow = false;
    for (let k = 0; k < 6 && !this.secrets.arrow; k++) {
      a.arrow = a.arrow || ball(this.arrow.x, this.arrow.y, this.arrow.z + k * 0.4, 0.34) < Math.min(reach, a.t + 0.4);
    }
  }

  flying(i) {
    return this.airborne.length > 0 && this.airborne.some((q) => q.i === i);
  }

  // True when neither dune nor stone stands between two points.
  sees(x0, y0, z0, x1, y1, z1, stop = 1) {
    const d = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    for (let t = 0.6; t < d - stop; t += 0.4) {
      const k = t / d;
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k;
      const z = z0 + (z1 - z0) * k;
      if (y < this.gold.at(x, z) || touch(x, y, z, 0.02)) {
        return false;
      }
    }
    return true;
  }

  // He notices only if you look at his face and he can see you.
  watchKing(ox, oy, oz, dx, dy, dz, dt) {
    if (this.secrets.king) {
      return;
    }
    const kx = KING_FACE.x - ox;
    const ky = KING_FACE.y - oy;
    const kz = KING_FACE.z - oz;
    const d = Math.hypot(kx, ky, kz);
    const t = kx * dx + ky * dy + kz * dz;
    const miss = Math.hypot(ox + dx * t - KING_FACE.x, oy + dy * t - KING_FACE.y, oz + dz * t - KING_FACE.z);
    const near = t > 0 && d < 48 && miss < 2.5;
    const seen = near && (this.stare > 0 || this.sees(ox, oy, oz, KING_FACE.x, KING_FACE.y, KING_FACE.z, 4));
    this.stare = seen ? this.stare + dt : 0;
    if (this.stare > 5) {
      this.reveal('king');
    }
  }

  toolCoins() {
    return TOOLS[this.lvl.tool].coins;
  }

  force() {
    return TOOLS[this.lvl.tool].force * fusedSpeed(this.lvl.wedge);
  }

  period() {
    return TOOLS[this.lvl.tool].period * (this.time < this.rushEnd ? 0.5 : 1);
  }

  luck() {
    return this.lvl.luck * 0.02;
  }

  rush() {
    return this.time < this.rushEnd ? rushPay(this.lvl.rush) : 1;
  }

  swing() {
    const at = this.aim;
    if (at.arrow && this.reveal('arrow')) {
      return 0;
    }
    if (at.pet && this.reveal('mimic')) {
      return 0;
    }
    if (at.who >= 0 && at.whoT < ARM + this.crewB[at.who * 4 + 3] * 0.5 && this.bonk(at.who)) {
      return 0;
    }
    if (this.aim.hit === false) {
      this.knock();
      return 0;
    }
    const t = TOOLS[this.lvl.tool];
    const a = this.aim;
    this.swings++;
    const big = this.lvl.grip > 0 && this.swings % 5 === 0 ? bigSwing(this.lvl.grip) : 1;
    const wide = big > 1 ? 1.45 : 1;
    const plate = this.plateAt(a.x, a.z);
    if (plate >= 0) {
      this.crack(plate, a, big);
    }
    let vol = this.gold.dig(a.x, a.z, t.r * wide, (this.toolCoins() * big) / COINS_PER_M3);
    if (this.secrets.megacook) {
      // The fire goes on past the blow and burns a second hole.
      const far = t.r * wide + 1.6;
      vol += this.gold.dig(a.x + a.dx * far, a.z + a.dz * far, t.r, (this.toolCoins() * 0.6) / COINS_PER_M3);
      this.pickTreasure(a.x + a.dx * far, a.z + a.dz * far, t.r + 0.5);
    }
    const coins = Math.round(vol * COINS_PER_M3);
    const lucky = coins > 0 && Math.random() < this.luck();
    const [got, value] = this.fill(coins, this.depthPay() * this.rush() * (lucky ? 10 : 1));
    this.pickTreasure(a.x, a.z, t.r * wide + 0.5);
    this.emit('dig', a, coins, got, { lucky, value, plate: plate >= 0, big: big > 1 });
    this.afterDig(a.x, a.z);
    return coins;
  }

  // How many more coins the bag can hold.
  room() {
    return Math.max(0, BAGS[this.lvl.bag] - this.bag);
  }

  // Puts coins in the bag as far as they fit.
  fill(coins, pay) {
    const got = Math.min(this.room(), coins);
    const value = got * this.worth() * pay;
    this.bag += got;
    this.bagValue += value;
    return [got, value];
  }

  // One step on foot leaves a small print.
  step() {
    const p = this.p;
    if (!this.secrets.swarm && this.gold.at(p.x, p.z) > floorAt(p.x, p.z)) {
      this.gold.dig(p.x, p.z, 0.4, 0.004);
    }
  }

  // With the swarm, walking skims coins off a wide disc around you.
  // Wide, thin and often: a deep hole under your feet shakes the view.
  sweep(d) {
    const p = this.p;
    this.swept += d;
    if (!this.secrets.swarm || this.swept < SWEEP.every) {
      return;
    }
    const far = Math.min(1, this.swept);
    this.swept = 0;
    // A full bag takes nothing, so no gold is wasted.
    const want = Math.min(this.room(), this.toolCoins() * SWEEP.part * far);
    if (want < 1 || this.gold.at(p.x, p.z) <= floorAt(p.x, p.z)) {
      return;
    }
    const r = 1.4 + TOOLS[this.lvl.tool].r * 0.8;
    const vol = this.gold.dig(p.x, p.z, r, want / COINS_PER_M3);
    this.sweptN += this.fill(vol * COINS_PER_M3, 1)[0];
    this.sweptAt += far;
    if (this.sweptAt > 1.5) {
      this.emit('swarm', this.sweptN, r);
      this.sweptN = 0;
      this.sweptAt = 0;
    }
  }

  // The bare plate of fused gold under this point, or -1.
  plateAt(x, z) {
    const k = this.gold.index(x, z);
    const p = this.gold.plateOf[k];
    const open = this.gold.left(k) > 0.05 && this.gold.h[k] - this.gold.core[k] < 0.25;
    return open && this.gold.home[p] >= 0 ? p : -1;
  }

  // How hard this plate is: the tool it needs, its blows and its pay.
  grade(p) {
    if (this.gold.bulgeOf(p) >= 0) {
      return BULGE;
    }
    const left = Math.max(0.05, this.gold.left(this.gold.home[p]));
    return GRADES.find((q) => left < q.left);
  }

  tough(p) {
    return this.grade(p).tough;
  }

  // Fused gold laughs at any tool below its grade.
  locked(p) {
    return this.grade(p).tool > this.lvl.tool + (this.secrets.forge ? 1 : 0);
  }

  // Tells the painter which plates are still too hard: damage below 0.
  lockPlates() {
    const g = this.gold;
    for (let p = 0; p < g.home.length; p++) {
      const o = p * 4 + 2;
      if (g.home[p] < 0) {
        continue;
      }
      if (this.locked(p)) {
        g.plates[o] = -1;
      } else if (g.plates[o] < 0) {
        g.plates[o] = 0;
      }
    }
    g.plateDirty = true;
  }

  // Picks a new soft spot on the plate, near where you already look.
  moveSpot(p) {
    const s = this.spot;
    const l = this.gold.cells[p];
    s.p = p;
    let best = 1e9;
    // Seen from the eye: how far to the side and how steep you look.
    const eye = this.p.y + 1.6;
    const side = Math.atan2(this.aim.x - this.p.x, this.aim.z - this.p.z);
    const flat = Math.hypot(this.aim.x - this.p.x, this.aim.z - this.p.z);
    const down = Math.atan2(this.gold.at(this.aim.x, this.aim.z) - eye, flat);
    for (let i = 0; i < 24; i++) {
      const k = l[(Math.random() * l.length) | 0];
      const x = ((k & MASK) + 0.5) * CELL - HALF_X;
      const z = ((k >> ROW) + 0.5) * CELL - HALF_Z;
      const reach = Math.hypot(x - this.p.x, z - this.p.z);
      const bare = this.gold.left(k) > 0.05 && this.gold.h[k] - this.gold.core[k] < 0.25;
      let turn = Math.atan2(x - this.p.x, z - this.p.z) - side;
      turn = Math.abs(turn - Math.round(turn / 6.2832) * 6.2832);
      const tilt = Math.atan2(this.gold.h[k] - eye, reach) - down;
      // A short flick away, never at your feet or behind the tool.
      const flick = Math.abs(Math.hypot(turn, tilt) - 0.2) * 6;
      const cost = flick + (tilt < -0.12 ? 8 : 0) + (reach < 1.7 ? 20 : 0) + (reach > 4.4 ? reach : 0) + (bare ? 0 : 50);
      if (cost < best) {
        best = cost;
        s.x = x;
        s.z = z;
      }
    }
  }

  // One blow. Hitting the soft spot counts three times and builds a streak.
  crack(p, a, big = 1) {
    const s = this.spot;
    if (this.locked(p)) {
      this.combo = 0;
      this.emit('locked', a, TOOLS[this.grade(p).tool].name);
      return;
    }
    const sharp = s.p === p && Math.hypot(a.x - s.x, a.z - s.z) < SPOT + TOOLS[this.lvl.tool].r * 0.08;
    if (this.time - this.comboAt > 5) {
      this.combo = 0;
    }
    this.comboAt = this.time;
    this.combo = sharp ? Math.min(20, this.combo + 1) : Math.max(0, this.combo - 2);
    const hit = (this.force() * (sharp ? 3 : 1) * big) / this.tough(p);
    const broke = this.hurt(p, hit, true);
    if (!broke) {
      this.emit('crack', a, sharp, this.combo);
    }
    this.moveSpot(p);
  }

  // Adds damage to a plate, or to the whole bulge it lies on.
  // Your own blow breaks it at once; all others wait their turn.
  hurt(p, part, own) {
    const g = this.gold;
    if (this.locked(p)) {
      return false;
    }
    const b = g.bulgeOf(p);
    const sum = Math.max(0, g.plates[p * 4 + 2]) + part;
    for (const q of b >= 0 ? g.group[b] : [p]) {
      g.plates[q * 4 + 2] = sum;
      g.plates[q * 4 + 3] = this.time;
    }
    g.plateDirty = true;
    if (g.plates[p * 4 + 2] < 1) {
      return false;
    }
    if (own === true) {
      this.burst(p, own);
    } else {
      this.breaking.push(p, own === 'crew' ? 1 : 0);
    }
    return true;
  }

  // Lets one waiting plate burst per step, so chains ripple outward.
  stepBreaking() {
    while (this.breaking.length > 0) {
      const p = this.breaking.shift();
      const crew = this.breaking.shift() === 1;
      if (this.gold.plates[p * 4 + 2] >= 1 && !this.locked(p)) {
        this.burst(p, crew ? 'crew' : false);
        return;
      }
    }
  }

  // Fused gold gives way: it pays by how hard it was to break.
  burst(p, own) {
    const g = this.gold;
    const b = g.bulgeOf(p);
    const k = b >= 0 ? g.top[b].k : g.home[p];
    const x = ((k & MASK) + 0.5) * CELL - HALF_X;
    const z = ((k >> ROW) + 0.5) * CELL - HALF_Z;
    const y = g.h[k];
    const swings = this.grade(p).pay;
    if (b >= 0) {
      g.sinkBulge(b);
    } else {
      g.shatter(p);
    }
    this.lockPlates();
    const pay = swings * this.toolCoins() * fusedPay(this.lvl.wedge) * this.worth() * this.rush() * (own === true ? 1 + this.combo * 0.1 : 1);
    this.earn(pay);
    if (own === 'crew') {
      this.crewIncome += pay;
    }
    this.emit('burst', { x, y, z, great: b >= 0 }, pay, this.combo, own);
    this.pickTreasure(x, z, b >= 0 ? PLATE * 1.4 : PLATE);
    this.afterDig(x, z);
    if (this.lvl.chain > 0) {
      this.quake.push({ at: this.time + 0.16, x, z, p, part: chainPart(this.lvl.chain) });
    }
  }

  // Cracks run on from a burst plate to the ones beside it.
  stepQuake() {
    while (this.quake.length > 0 && this.quake[0].at <= this.time) {
      const q = this.quake.shift();
      this.crackAll(q.x, q.z, PLATE * 1.35, 0, q.part, q.p);
    }
  }

  // Hurts every bare plate in a circle, by blows or by a plain share.
  crackAll(x, z, r, blows, part = 0, skip = -1) {
    const a = Math.floor((x + HALF_X) / PLATE);
    const b = Math.floor((z + HALF_Z) / PLATE);
    const n = Math.ceil(r / PLATE) + 1;
    let hits = 0;
    // A bulge covers many plates but takes each blast only once.
    const seen = skip >= 0 ? [this.gold.bulge[skip]] : [];
    for (let j = Math.max(0, b - n); j <= Math.min(PZ - 1, b + n); j++) {
      for (let i = Math.max(0, a - n); i <= Math.min(PX - 1, a + n); i++) {
        const p = j * PX + i;
        const d = Math.hypot(this.gold.plates[p * 4] - x, this.gold.plates[p * 4 + 1] - z);
        if (p === skip || d > r || !this.gold.bare(p)) {
          continue;
        }
        const b = this.gold.bulgeOf(p);
        if (this.locked(p) || (b >= 0 && seen.includes(b))) {
          continue;
        }
        seen.push(b);
        hits++;
        this.hurt(p, part + (blows * this.force()) / this.tough(p), false);
      }
    }
    return hits;
  }

  // One great blow somewhere: digs, cracks plates, pays into the purse.
  smash(x, z, r, blows, hard = 1) {
    const vol = this.gold.dig(x, z, r, (this.toolCoins() * blows) / COINS_PER_M3);
    const v = vol * COINS_PER_M3 * this.worth() * this.depthPay() * this.rush();
    this.earn(v);
    this.pickTreasure(x, z, r + 0.5);
    this.crackAll(x, z, Math.max(2.4, r), blows * hard);
    this.afterDig(x, z);
    return v;
  }

  // Hitting a Greg wakes him up: he digs three times as much for a while.
  // Until he has counted to seven he stops, sulks, and takes the next.
  bonk(i) {
    const n = this.gregNo[i];
    const g = this.dwarfAt(i);
    const angry = this.secrets.greg === undefined;
    if (n < 0) {
      // Anyone else grumbles once, and your swing goes on.
      if (this.time > this.sore[i]) {
        this.sore[i] = this.time + 12;
        this.bark(i, GRUNTS[(Math.random() * GRUNTS.length) | 0]);
      }
      return false;
    }
    if (!angry && this.hype[n] > this.time + HYPE - 2) {
      return false;
    }
    if (this.time < this.hitAt) {
      return true;
    }
    this.hitAt = this.time + 0.15;
    this.hype[n] = this.time + HYPE;
    if (!angry) {
      this.emit('bonk', i, g, 0);
      this.bark(i, OUCH[(Math.random() * OUCH.length) | 0]);
      return true;
    }
    this.tries.hit++;
    this.emit('bonk', i, g, this.tries.hit);
    this.root(i, g);
    this.bark(i, COUNTS[Math.min(HITS, this.tries.hit) - 1]);
    if (this.tries.hit >= HITS) {
      this.tries.giant = n;
      this.reveal('greg');
    }
    return true;
  }

  // He stops on the spot, turns to you and stays there a while.
  root(i, g) {
    const dx = this.p.x - g.x;
    const dz = this.p.z - g.z;
    const d = Math.hypot(dx, dz) || 1;
    this.crewA.set([g.x, g.z, g.x + (dx / d) * 0.05, g.z + (dz / d) * 0.05], i * 4);
    this.crewB[i * 4] = this.time - 1;
    this.crewB[i * 4 + 1] = this.time - 0.9;
    this.sore[i] = this.time + SULK;
    this.crewLeft[i] = 0;
    this.crewTurn[i]++;
    this.touchDwarf(i);
    this.book(i, SULK);
  }

  bark(i, words) {
    this.emit('bark', i, this.name(i), words);
  }

  // Now and then a Greg digs up something good, and says so.
  stepGregs() {
    if (this.gregs.length === 0 || this.time < this.findAt) {
      return;
    }
    this.findAt = this.time + 45;
    const i = this.gregs[(Math.random() * this.gregs.length) | 0];
    const v = Math.max(400 * this.worth(), this.crewRate * 12);
    this.earn(v);
    this.emit('gregfind', i, v);
    this.bark(i, FINDS[(Math.random() * FINDS.length) | 0]);
  }

  // Hitting stone does nothing, except on a gong or the thrush door.
  knock() {
    const a = this.aim;
    if (a.wall === false) {
      return;
    }
    if (a.kind === 'gong') {
      this.strikeGong(a.id);
      return;
    }
    this.emit('clang', a);
    if (a.kind === 'door') {
      this.rap();
    }
  }

  // Three knocks on the door itself, none more than 6 s apart.
  rap() {
    if (this.secrets.door) {
      return;
    }
    this.knocks = this.time - this.knockAt < 6 ? this.knocks + 1 : 1;
    this.knockAt = this.time;
    this.emit('knock', this.knocks);
    if (this.knocks >= 3) {
      this.flood = 17;
      this.reveal('door');
    }
  }

  // The gongs want to be rung from small to great.
  strikeGong(i) {
    // One blow rings a plate once, however long it stays in touch.
    if (this.time - this.rungAt < 0.35 && this.rungWas === i) {
      return;
    }
    this.rungWas = i;
    const n = GONGS[i].n;
    const late = this.time - this.rungAt > 20;
    this.rung = n === (late ? 0 : this.rung) ? n + 1 : n === 0 ? 1 : 0;
    this.rungAt = this.time;
    this.emit('gong', i, this.rung);
    if (this.rung === 3) {
      this.rung = 0;
      this.reveal('gongs');
    }
  }

  // What happens when a thing in the air hits something of the hall.
  struck(hit, k, powder) {
    if (hit.kind === 'bell' && this.time > (k.rang || 0)) {
      k.rang = this.time + 0.5;
      this.emit('bell');
      this.reveal('bell');
    }
    if (hit.kind === 'gong') {
      this.strikeGong(hit.id);
    }
    if (hit.kind === 'door' && this.time - this.knockAt > 0.3) {
      this.rap();
    }
    if (hit.kind === 'mouth' && powder) {
      this.reveal('forge');
    } else if (hit.kind === 'mouth' && !this.secrets.forge) {
      this.bark(k.i, COLD[(Math.random() * COLD.length) | 0]);
    }
  }

  // The way a throw must go to hit what you look at, or null.
  aimed(from, dx, dy, dz, r) {
    const q = targetOf(this.p.x, this.p.y + EYE, this.p.z, dx, dy, dz);
    return q === null ? null : solve(from, q, r, this.gold);
  }

  // The chest hops after you and takes a bite of gold at every stop.
  stepPet(dt) {
    const q = this.pet;
    const g = this.ground(q.x, q.z);
    if (!this.secrets.mimic) {
      q.y = g;
      return;
    }
    const p = this.p;
    const dx = p.x - q.x;
    const dz = p.z - q.z;
    const d = Math.hypot(dx, dz);
    q.hop = (q.hop + dt * 2.6) % 1;
    q.y = g;
    // Lost far behind or stuck by a wall, it pops up next to you.
    if (d > 30) {
      const back = Math.atan2(-this.aim.dz, -this.aim.dx);
      for (let k = 0; k < 8; k++) {
        const x = p.x + Math.cos(back + k) * 3;
        const z = p.z + Math.sin(back + k) * 3;
        if (!blocked(x, z, 0.6)) {
          q.x = x;
          q.z = z;
          break;
        }
      }
      return;
    }
    const want = Math.atan2(dx, dz);
    const off = want - q.turn;
    q.turn += (off - Math.round(off / 6.2832) * 6.2832) * Math.min(1, dt * 7);
    if (d > 3.4) {
      const v = Math.min(14, 3 + (d - 3) * 1.6) * dt;
      const nx = q.x + (dx / d) * v;
      const nz = q.z + (dz / d) * v;
      q.x = blocked(nx, q.z, 0.5) ? q.x : nx;
      q.z = blocked(q.x, nz, 0.5) ? q.z : nz;
    }
    q.bite -= dt;
    if (q.bite > 0) {
      return;
    }
    q.bite = 0.8;
    const vol = this.gold.dig(q.x, q.z, 0.6 + TOOLS[this.lvl.tool].r * 0.4, (this.toolCoins() * 0.5) / COINS_PER_M3);
    const v = vol * COINS_PER_M3 * this.worth() * this.depthPay();
    if (v > 0) {
      this.earn(v);
      this.afterDig(q.x, q.z);
      this.pickTreasure(q.x, q.z, 1.6);
      this.emit('bite', q, v);
    }
  }

  // Called with true whenever the player does anything at all.
  hands(dt, busy) {
    this.still = busy ? 0 : this.still + dt;
    if (this.still >= REST && !this.secrets.idle) {
      this.reveal('idle');
    }
  }

  // Now and then a Greg comes out of the ceiling, right in front of you.
  stepDrop() {
    if (!this.secrets.well || this.time < this.dropAt || this.airborne.length > 0 || this.crewN === 0) {
      return;
    }
    this.dropAt = this.time + DROP_WAIT;
    const p = this.p;
    for (let k = 0; k < 20; k++) {
      const a = Math.atan2(this.aim.dz, this.aim.dx) + (Math.random() - 0.5) * 1.2;
      const d = 5 + Math.random() * 5;
      const x = p.x + Math.cos(a) * d;
      const z = p.z + Math.sin(a) * d;
      if (blocked(x, z, 1.2) || this.gold.at(x, z) < 0.3) {
        continue;
      }
      const i = this.gregs[(Math.random() * this.gregs.length) | 0];
      if (this.time < this.sore[i]) {
        continue;
      }
      this.airborne.push({ i, x, y: this.ground(x, z) + 24, z, vx: 0, vy: -3, vz: 0, t: 0, left: this.lvl.bounce, drop: true });
      this.emit('drop', i);
      this.bark(i, DROPS[(Math.random() * DROPS.length) | 0]);
      return;
    }
  }

  do_party() {
    this.partyEnd = this.time + PARTY.last;
    return true;
  }

  // The bare floor counts where the hoard once lay deep.
  checkFloor(x, z) {
    const k = Math.floor((z + HALF_Z) / CELL) * NX + Math.floor((x + HALF_X) / CELL);
    if (!this.secrets.floor && z < 20 && this.gold.h[k] < 0.04 && this.gold.h0[k] > 1 && this.gold.solid[k] === 0) {
      this.reveal('floor');
    }
  }

  // Things that only come to light when enough gold is gone.
  afterDig(x, z) {
    this.checkStone();
    if (!this.secrets.dragon) {
      for (const s of [-1, 1]) {
        if (this.gold.at(DRAGON.x + s * 2.2, DRAGON.z + 1.8) < DRAGON.y + 2.2) {
          this.reveal('dragon');
        }
      }
    }
    this.checkFloor(x, z);
  }

  reveal(id) {
    if (this.secrets[id]) {
      return false;
    }
    this.secrets[id] = 1;
    if (id === 'code') {
      this.rain();
    }
    if (id === 'zerg' || id === 'thirteen') {
      this.setCrew();
    }
    if (id === 'bell') {
      this.noonAt = this.time;
    }
    if (id === 'forge') {
      this.lockPlates();
    }
    if (id === 'greg' && this.gregs.length > 0) {
      const i = this.gregs[this.tries.giant || 0] ?? this.gregs[0];
      this.crewB[i * 4 + 3] = this.sizeOf(i);
      this.touchDwarf(i);
    }
    this.emit('secret', SECRETS.find((s) => s.id === id));
    return true;
  }

  rain() {
    const r = rng((this.time * 1000) | 0);
    for (let i = 0; i < 90; i++) {
      const x = -28 + r() * 56;
      const z = -46 + r() * 86;
      if (!blocked(x, z, 1.5)) {
        this.gold.pour(x, z, 1 + r() * 1.4, 0.25 + r() * 0.3);
      }
    }
  }

  // How strong a power is; 0 while you do not have it yet.
  power(id) {
    if (GIFTS[id]) {
      return this.secrets[GIFTS[id]] ? 1 : 0;
    }
    return this.lvl[id];
  }

  waitOf(id) {
    return POWER[id].wait(this.power(id));
  }

  // Seconds until a power is back; 0 when it can be used.
  left(id) {
    return Math.max(0, (this.ready[id] || 0) - this.time);
  }

  use(id, dx, dy, dz) {
    if (this.power(id) === 0 || this.left(id) > 0) {
      return false;
    }
    if (!this[`do_${id}`](dx, dy, dz)) {
      return false;
    }
    this.ready[id] = this.time + (this.restless ? 0 : this.waitOf(id));
    this.emit('power', id);
    return true;
  }

  do_keg(dx, dy, dz) {
    const p = this.p;
    // Looking up as far as you can means straight up.
    const up = dy > UP;
    const k = { x: p.x + dx * 0.6, y: p.y + 1.5, z: p.z + dz * 0.6, vx: dx * 17, vy: dy * 17 + 4, vz: dz * 17, t: 0, small: false, hops: 1, up };
    if (up) {
      Object.assign(k, { x: p.x, z: p.z, vx: 0, vy: 20, vz: 0 });
    } else {
      Object.assign(k, this.aimed(k, dx, dy, dz, BARREL));
    }
    this.kegs.push(k);
    return true;
  }

  do_slam() {
    const p = this.p;
    if (p.ground) {
      p.vy = 8.5;
    }
    p.ground = false;
    this.slam = 1;
    return true;
  }

  landSlam() {
    const p = this.p;
    const n = this.lvl.slam;
    this.slam = 0;
    const r = Math.min(7, 2 + n * 0.35 + TOOLS[this.lvl.tool].r * 0.8);
    const v = this.smash(p.x, p.z, r, slamHits(n), 2);
    this.emit('slam', p, r, v);
  }

  // Throws one dwarf for every level, side by side. Gregs go first.
  do_throw(dx, dy, dz) {
    const n = Math.min(this.crewN, this.lvl.throw);
    if (n === 0 || this.airborne.some((q) => !q.drop)) {
      return false;
    }
    const p = this.p;
    const up = this.airborne.map((q) => q.i);
    const list = this.gregs.map((_, k) => this.gregs[(this.nextGreg + k) % this.gregs.length]).filter((i) => !up.includes(i));
    for (let i = 0; i < this.crewN && list.length < n; i++) {
      if (!this.isGreg(i)) {
        list.push(i);
      }
    }
    if (list.length === 0) {
      return false;
    }
    const many = Math.min(n, list.length);
    const from = { x: p.x + dx * 0.76, y: p.y + 1.3, z: p.z + dz * 0.76 };
    const sure = this.aimed(from, dx, dy, dz, GIRTH);
    const v = sure || { vx: dx * 19, vy: dy * 19 + 5, vz: dz * 19 };
    for (let k = 0; k < many; k++) {
      // At a target the first one flies true and the rest fan out.
      const side = sure ? Math.ceil(k / 2) * (k % 2 === 0 ? 1 : -1) : k - (many - 1) / 2;
      const c = Math.cos(side * 0.15);
      const s = Math.sin(side * 0.15);
      this.airborne.push({ i: list[k], x: from.x, y: from.y, z: from.z, vx: v.vx * c - v.vz * s, vy: v.vy + (sure ? 0 : (k % 2) * 1.4), vz: v.vz * c + v.vx * s, t: 0, left: this.lvl.bounce });
    }
    this.nextGreg += many;
    this.tries.thrown += many;
    if (this.tries.thrown >= THROWN) {
      this.reveal('zerg');
    }
    return true;
  }

  stepGreg() {
    const list = this.airborne;
    for (let n = list.length - 1; n >= 0; n--) {
      const k = list[n];
      if (k.down > 0) {
        this.climbOut(k);
        continue;
      }
      const hit = fly(k, GIRTH, 0.35);
      // Shot out of the well he slips past its frame.
      if (hit !== null && !k.out) {
        this.struck(hit, k, false);
      }
      if (inShaft(k) && !k.out) {
        if (k.y < WELL.deep) {
          this.fallIn(k);
        }
        continue;
      }
      if (!k.hot && inFlame(k.x, k.y, k.z, GIRTH)) {
        this.cook(k);
      }
      if (overWell(k.x, k.z) || (k.y > this.ground(k.x, k.z) && k.t < 9)) {
        continue;
      }
      this.landGreg(k);
      if (k.left > 0) {
        k.left--;
        k.y = this.ground(k.x, k.z) + 0.1;
        k.vy = 7.5;
        k.vx *= 0.75;
        k.vz *= 0.75;
        continue;
      }
      list.splice(n, 1);
      this.standUp(k);
    }
  }

  // He jumps off a hot stove as fast as he can.
  cook(k) {
    k.hot = true;
    k.vy = 6;
    this.reveal('megacook');
    this.emit('cook', k);
    this.bark(k.i, HOT[(Math.random() * HOT.length) | 0]);
  }

  // Down he goes. The secret counts once he has hit the bottom.
  fallIn(k) {
    Object.assign(k, { down: DOWN, x: WELL.x, y: -6, z: WELL.z });
    this.emit('splash', k.i);
    this.reveal('well');
    this.dropAt = this.time + 4;
  }

  // After a while the well spits him out again.
  climbOut(k) {
    k.down -= 1 / 60;
    if (k.down > 0) {
      return;
    }
    const way = this.p.x > WELL.x ? 1 : -1;
    Object.assign(k, { down: 0, out: true, y: WELL.deep, vx: way * 4.4, vy: 14.5, vz: 0, t: 0, left: 0 });
    this.emit('spit', k);
  }

  // The crater a thrown dwarf makes. After the beans, he explodes.
  landGreg(k) {
    const beans = this.secrets.lunch ? 1 : 0;
    const giant = this.crewB[k.i * 4 + 3] > 3 ? 1 : 0;
    const r = Math.min(7, 1.5 + TOOLS[this.lvl.tool].r * (1 + beans * 0.3) + giant * 1.5);
    const v = this.smash(k.x, k.z, r, THROW_HITS * (1 + beans) * (1 + giant), 2);
    this.emit('gregland', k, r, v, beans === 1);
  }

  // Back on his feet, right where he fell, and digging like mad.
  standUp(k) {
    const o = k.i * 4;
    // Never inside a wall, and never too close to one to walk away.
    for (let n = 0; n < 12 && room(k.x, k.z) < 0.5; n++) {
      const [ax, az] = away(k.x, k.z);
      k.x += ax * 0.3;
      k.z += az * 0.3;
    }
    this.crewA.set([k.x, k.z, k.x, k.z - 0.1], o);
    this.crewB[o] = this.time - 1;
    this.crewB[o + 1] = this.time - 0.9;
    if (this.isGreg(k.i)) {
      this.hype[this.gregNo[k.i]] = this.time + HYPE;
    }
    this.crewLeft[k.i] = 9;
    this.crewTurn[k.i]++;
    this.touchDwarf(k.i);
    this.book(k.i, 0.7);
    if (this.airborne.length === 0) {
      this.bark(k.i, LANDED[(Math.random() * LANDED.length) | 0]);
    }
  }

  do_rush() {
    this.rushEnd = this.time + rushTime(this.lvl.rush);
    return true;
  }

  // The horn brings everyone near, in rings around you.
  do_horn() {
    if (this.crewN === 0) {
      return false;
    }
    this.hornEnd = this.time + HORN_TIME;
    this.hornSpot = { x: this.p.x, z: this.p.z };
    const r = this.crewRand;
    const p = this.p;
    const wide = 5 + Math.sqrt(this.crewN) * 0.42;
    for (let i = 0; i < this.crewN; i++) {
      for (let k = 0; k < 5; k++) {
        const a = r() * 6.283;
        const d = 2.5 + Math.sqrt(r()) * wide;
        const x = p.x + Math.cos(a) * d;
        const z = Math.min(40, p.z + Math.sin(a) * d);
        if (!blocked(x, z, 0.5) && this.gold.loose(x, z) > 0.3) {
          this.sendTo(i, x, z, 9);
          break;
        }
      }
    }
    return true;
  }

  // He flies down the hall and burns a line from you to where you look.
  do_dragon(dx, dy, dz) {
    const flat = Math.max(0.01, Math.hypot(dx, dz));
    this.fire = { t: 0, x: this.p.x, z: this.p.z, dx: dx / flat, dz: dz / flat, way: dz <= 0 ? -1 : 1, next: 0, sum: 0 };
    return true;
  }

  stepFire(dt) {
    const f = this.fire;
    f.t += dt;
    // The dragon grows bolder with every secret you find.
    const hits = 2 + Object.keys(this.secrets).length * 0.3;
    while (f.next < 26 && f.t > 1.15 + f.next * 0.07) {
      const d = 4 + f.next * 1.15;
      f.next++;
      const x = f.x + f.dx * d;
      const z = f.z + f.dz * d;
      if (blocked(x, z, 0.3)) {
        continue;
      }
      const r = Math.min(6, 2.2 + TOOLS[this.lvl.tool].r * 0.7);
      f.sum += this.smash(x, z, r, hits, 1);
      this.emit('burn', x, z, r);
    }
    if (f.t > 4.6) {
      this.fire = null;
      this.emit('fireend', f.sum);
    }
  }

  // Stay where you blew the horn until it stops.
  stepHorn() {
    const s = this.hornSpot;
    if (s === null) {
      return;
    }
    if (Math.hypot(this.p.x - s.x, this.p.z - s.z) > 4) {
      this.hornSpot = null;
    } else if (this.time >= this.hornEnd) {
      this.hornSpot = null;
      this.reveal('swarm');
    }
  }

  stepKeg() {
    for (let n = this.kegs.length - 1; n >= 0; n--) {
      const k = this.kegs[n];
      const hit = fly(k, BARREL, 0.6);
      if (hit !== null) {
        this.struck(hit, k, true);
      }
      const cooked = inFlame(k.x, k.y, k.z, BARREL);
      if (cooked) {
        this.reveal('megacook');
      }
      const deep = overWell(k.x, k.z) ? WELL.deep : this.ground(k.x, k.z) + 0.2;
      const down = k.y < deep;
      if (hit === null && !cooked && !down && k.t < 5) {
        continue;
      }
      const hop = this.secrets.duck && !k.small && k.hops < HOPS && !cooked && k.t < 5 && hit?.kind !== 'mouth';
      // What went straight up came down on your own head.
      const own = k.up && down && Math.hypot(k.x - this.p.x, k.z - this.p.z) < 3;
      if (hop) {
        this.hop(k, down);
      } else {
        this.kegs.splice(n, 1);
      }
      this.blast(k, hop);
      if (own) {
        this.reveal('code');
      }
    }
  }

  // A duck does not mind walls or the ground. It bounces off both.
  hop(k, down) {
    k.hops++;
    k.t = 0;
    k.up = false;
    if (down) {
      k.y = Math.max(k.y, this.ground(k.x, k.z) + 0.3);
    }
    k.vy = 7.5;
    k.vx *= 0.7;
    k.vz *= 0.7;
    this.emit('quack', k);
  }

  blast(k, again = false) {
    const n = this.lvl.keg;
    const size = k.small ? 0.65 : 1;
    const r = Math.min(8, TOOLS[this.lvl.tool].r * 1.5 + 0.8 + n * 0.25) * size;
    const high = k.y - this.ground(k.x, k.z);
    const v = high < 2 ? this.smash(k.x, k.z, r, kegHits(n) * (k.small ? 0.45 : 1), 3) : 0;
    this.emit('blast', k, r, v);
    if (k.small || again || this.lvl.split === 0) {
      return;
    }
    const many = this.lvl.split + 1;
    for (let i = 0; i < many; i++) {
      const a = (i / many) * 6.283 + this.time;
      this.kegs.push({ x: k.x - k.vx * 0.03, y: Math.max(k.y, this.ground(k.x, k.z)) + 0.6, z: k.z - k.vz * 0.03, vx: Math.cos(a) * 4.5, vy: 7 + (i % 3), vz: Math.sin(a) * 4.5, t: 0, small: true });
    }
  }

  // The black arrow flies flat over the gold and rips it open.
  do_arrow(dx, dy, dz) {
    const flat = Math.max(0.01, Math.hypot(dx, dz));
    this.shot = { x: this.p.x, z: this.p.z, dx: dx / flat, dz: dz / flat, d: 1.5, next: 3, sum: 0 };
    return true;
  }

  stepShot(dt) {
    const f = this.shot;
    f.d += 46 * dt;
    while (f.next < f.d && this.shot) {
      const x = f.x + f.dx * f.next;
      const z = f.z + f.dz * f.next;
      const r = Math.min(3.6, 1.2 + TOOLS[this.lvl.tool].r * 0.5);
      f.next += Math.max(1.6, r * 0.8);
      if (f.next > 34 || blocked(x, z, 0.3)) {
        this.shot = null;
        this.emit('shotend', x, z, f.sum);
        return;
      }
      f.sum += this.smash(x, z, r, 1.6, 2);
      this.emit('shot', x, z, r, f);
    }
  }

  // Gold falls around you for a while, some of it straight to the purse.
  do_rain() {
    this.shower = { end: this.time + 6, next: this.time + 0.5 };
    return true;
  }

  stepShower() {
    const w = this.shower;
    if (this.time > w.end) {
      this.shower = null;
      return;
    }
    if (this.time < w.next) {
      return;
    }
    w.next += 0.25;
    // Falls mostly where you look, so you see it.
    const front = Math.atan2(this.aim.z - this.p.z, this.aim.x - this.p.x);
    const a = front + (Math.random() - 0.5) * 2.4;
    const d = 4 + Math.random() * 9;
    const x = this.p.x + Math.cos(a) * d;
    const z = this.p.z + Math.sin(a) * d;
    if (blocked(x, z, 1.4) || z > 40) {
      return;
    }
    this.gold.pour(x, z, 1.2, 0.18);
    const v = this.toolCoins() * 0.8 * this.worth();
    this.earn(v);
    this.emit('rain', x, z, v);
  }

  // Noon comes once a minute, and the crew goes wild.
  stepNoon() {
    if (!this.secrets.bell || this.time < this.noonAt) {
      return;
    }
    this.noonAt = this.time + NOON.every;
    this.noonEnd = this.time + NOON.last;
    this.emit('noon');
  }

  // deep: also takes what is still buried.
  pickTreasure(x, z, r, deep = false) {
    const c = Math.ceil(r / 4);
    const gx = (x + HALF_X) >> 2;
    const gz = (z + HALF_Z) >> 2;
    for (let j = gz - c; j <= gz + c; j++) {
      for (let i = gx - c; i <= gx + c; i++) {
        const list = this.grid.get(j * 64 + i);
        if (list === undefined) {
          continue;
        }
        for (let k = 0; k < list.length; k++) {
          const id = list[k];
          const t = this.treasure[id];
          const near = Math.hypot(t.x - x, t.z - z) < r;
          if (t.taken || !near || (!deep && this.gold.at(t.x, t.z) > t.y + t.size * 0.6)) {
            continue;
          }
          this.take(id, t);
        }
      }
    }
  }

  take(id, t) {
    t.taken = true;
    const v = t.value * FIND_PAY[this.lvl.tool] * 2 ** this.lvl.hunter * this.worth();
    this.earn(v);
    this.emit('treasure', id, t, v);
    if (t.type === IDOL) {
      this.idols++;
      this.emit('idol', this.idols);
      if (this.idols >= 13) {
        this.reveal('thirteen');
      }
    }
    if (t.type === LUNCH) {
      this.reveal('lunch');
    }
    if (t.type === DUCKY) {
      this.reveal('duck');
    }
  }

  checkStone() {
    const s = this.stone;
    if (this.found === false && this.gold.at(s.x, s.z) < s.y + 0.15) {
      this.found = true;
      this.emit('found');
    }
  }

  ground(x, z) {
    return Math.max(this.gold.at(x, z), floorAt(x, z), dragonTop(x, z));
  }

  // The ground under both feet, so single coins do not shake the view.
  footing(x, z) {
    let sum = this.ground(x, z) * 2;
    for (let k = 0; k < 6; k++) {
      sum += this.ground(x + Math.cos(k * 1.047) * 0.5, z + Math.sin(k * 1.047) * 0.5);
    }
    return sum / 8;
  }

  // Gold dug away under the feet since the last frame opens a gap. The
  // feet fall through it at their own pace, so no blast yanks the view.
  fall(dt) {
    const p = this.p;
    if (p.wasG !== null) {
      p.gap += p.wasG - this.footing(p.wasX, p.wasZ);
    }
    const want = p.gap * FALL.brake;
    const most = FALL.speedup * dt;
    p.gapV += Math.max(-most, Math.min(most, want - p.gapV));
    const go = p.gapV * dt;
    if (Math.abs(go) >= Math.abs(p.gap)) {
      p.gap = 0;
      p.gapV = 0;
    } else {
      p.gap -= go;
    }
  }

  // Follows the ground like a soft spring that never swings past it.
  follow(dt) {
    const p = this.p;
    // Looks a moment ahead, so the climb starts before the wall is here.
    p.wasX = p.x + p.vx * SOFT;
    p.wasZ = p.z + p.vz * SOFT;
    const g = this.footing(p.wasX, p.wasZ);
    p.wasG = g;
    const to = g + p.gap;
    const w = 2 / SOFT;
    const e = Math.exp(-w * dt);
    const off = p.y - to;
    const t = (p.sink + w * off) * dt;
    p.sink = (p.sink - w * t) * e;
    p.y = to + (off + t) * e;
    const low = this.ground(p.x, p.z) - SINK;
    if (p.y < low) {
      p.y = low;
      p.gap = Math.max(p.gap, 0);
      p.sink = Math.max(0, p.sink);
    }
  }

  // Steep walls slow you down: 1 on easy slopes, less on a crater side.
  climb(wx, wz) {
    const p = this.p;
    if (!p.ground || wx * wx + wz * wz < 0.01) {
      return 1;
    }
    const up = (this.ground(p.x + wx, p.z + wz) - this.ground(p.x, p.z)) / Math.hypot(wx, wz);
    return 1 / (1 + Math.max(0, up - 0.4) * 0.9);
  }

  // In the air you cannot fly into stone that hangs lower than here.
  headroom(x, z) {
    const p = this.p;
    const roof = roofAt(x, z);
    return p.ground || p.y + HEAD <= roof || roof >= roofAt(p.x, p.z);
  }

  move(dt, wx, wz, jump) {
    const p = this.p;
    if (p.ground) {
      this.fall(dt);
    }
    const speed = SPEED[this.lvl.boots];
    const glide = this.lvl.cloak > 0 && jump && p.vy < 0 && p.ground === false;
    const k = 1 - Math.exp(-dt * (p.ground ? 12 : 3));
    const fast = glide ? speed * 1.5 : speed * this.climb(wx, wz);
    p.vx += (wx * fast - p.vx) * k;
    p.vz += (wz * fast - p.vz) * k;
    const nx = p.x + p.vx * dt;
    if (!blocked(nx, p.z, 0.4) && this.headroom(nx, p.z)) {
      p.x = nx;
    }
    const nz = p.z + p.vz * dt;
    if (!blocked(p.x, nz, 0.4) && this.headroom(p.x, nz)) {
      p.z = nz;
    }
    const g = this.ground(p.x, p.z);
    // Holding the key glides; a fresh press in the air jumps again.
    const fresh = jump && !p.held;
    p.held = jump;
    if (!p.ground && fresh && this.secrets.floor && !this.slam) {
      p.vy = JUMP[this.lvl.boots] * 1.15;
      this.emit('jump');
    }
    if (p.ground && jump) {
      p.vy = JUMP[this.lvl.boots];
      p.ground = false;
      this.weigh();
      this.emit('jump');
    }
    if (p.ground) {
      this.follow(dt);
      this.checkFloor(p.x, p.z);
      return;
    }
    p.vy -= (this.slam && p.vy < 2 ? 60 : 14) * dt;
    if (glide && !this.slam) {
      p.vy = Math.max(p.vy, -1.5);
    }
    p.y += p.vy * dt;
    // The roof stops you, however often you jump.
    const top = Math.max(g, roofAt(p.x, p.z) - HEAD);
    if (p.y > top) {
      p.y = top;
      p.vy = Math.min(p.vy, 0);
    }
    // On the way up a steep dune may still be higher than the feet.
    if (p.vy > 0) {
      p.y = Math.max(p.y, g - SINK);
      return;
    }
    if (p.y <= g) {
      p.sink = p.vy * 0.35;
      p.gap = 0;
      p.gapV = 0;
      p.wasX = p.x + p.vx * SOFT;
      p.wasZ = p.z + p.vz * SOFT;
      p.wasG = this.footing(p.wasX, p.wasZ);
      p.ground = true;
      this.emit('land', p.vy);
      const hard = -p.vy;
      p.vy = 0;
      if (this.secrets.weight && hard > 4 && !this.slam) {
        const r = 1 + TOOLS[this.lvl.tool].r * 0.6;
        this.emit('stomp', p, r, this.smash(p.x, p.z, r, Math.min(3, hard * 0.16), 1));
      }
      if (this.slam) {
        this.landSlam();
      }
    }
  }

  weigh() {
    if (!this.atScale()) {
      return;
    }
    this.jumps.push(this.time);
    this.jumps = this.jumps.slice(-3);
    if (this.jumps.length === 3 && this.time - this.jumps[0] < 4) {
      this.reveal('weight');
    }
  }

  // Fixed 60 Hz world step, whatever the screen's refresh rate is.
  update(dt) {
    this.acc = Math.min(this.acc + dt, 0.05);
    let cells = 0;
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      this.time += 1 / 60;
      cells += this.gold.step(5000);
      this.gold.sweep();
      if (this.kegs.length > 0) {
        this.stepKeg();
      }
      if (this.shot) {
        this.stepShot(1 / 60);
      }
      if (this.shower) {
        this.stepShower();
      }
      this.stepNoon();
      this.stepDrop();
      this.stepPet(1 / 60);
      this.stepHorn();
      if (this.airborne.length > 0) {
        this.stepGreg();
      }
      if (this.fire) {
        this.stepFire(1 / 60);
      }
      this.stepQuake();
      this.stepBreaking();
      if (this.flood > 0) {
        this.flood -= 1 / 60;
        if (this.flood < 14) {
          this.gold.pour(-26.8, DOOR.z, 1.3, 0.11);
        }
      }
      while (this.tick * TICK < this.time) {
        this.stepCrew();
      }
    }
    this.gold.meetWalls();
    this.checkMarks();
    this.stepGregs();
    this.simCells = cells;
    this.crewRate += (this.crewIncome - this.crewRate * dt) * Math.min(1, 0.08);
    this.crewIncome = 0;
    this.pickNear();
    if (this.bag > 0 && this.atScale()) {
      this.sell(false);
    }
    if (this.lvl.ravens > 0 && this.bag >= BAGS[this.lvl.bag]) {
      this.sell(true);
    }
  }

  // Idols and lunch are picked up by walking into them.
  pickNear() {
    const wide = Math.max(reach(this.lvl.hunter), this.secrets.king ? 2.5 : 0);
    if (wide > 0) {
      this.pickTreasure(this.p.x, this.p.z, wide, this.secrets.king === 1);
    }
    for (let i = COUNT; i < this.treasure.length; i++) {
      const t = this.treasure[i];
      const far = Math.hypot(t.x - this.p.x, t.z - this.p.z) > 1.3;
      if (t.taken || far || this.p.y - this.ground(t.x, t.z) > 2.5) {
        continue;
      }
      if (this.gold.at(t.x, t.z) < t.y + t.size * 0.6) {
        this.take(i, t);
      }
    }
  }

  save() {
    return {
      v: 5,
      seed: this.seed,
      time: this.time,
      when: Date.now(),
      crewRate: this.crewRate,
      startVolume: this.startVolume,
      purse: this.purse,
      earned: this.earned,
      bag: this.bag,
      bagValue: this.bagValue,
      found: this.found,
      tries: { ...this.tries },
      renown: this.renown,
      secrets: { ...this.secrets },
      lvl: { ...this.lvl },
      taken: this.treasure.map((t) => (t.taken ? 1 : 0)),
      h: this.gold.h,
      h0: this.gold.h0,
      core: this.gold.core,
      plates: this.gold.plates,
      layer: this.gold.layer,
      sunk: this.gold.sunk,
      dug: this.gold.dug,
      poured: this.gold.poured,
      marks: this.marks,
      pet: this.secrets.mimic ? [this.pet.x, this.pet.z] : null,
      stone: { ...this.stone },
    };
  }

  restore(s) {
    this.time = s.time;
    this.tick = Math.floor(s.time / TICK);
    this.purse = s.purse;
    this.earned = s.earned;
    this.bag = s.bag;
    this.bagValue = s.bagValue;
    this.found = s.found;
    Object.assign(this.tries, s.tries);
    this.renown = s.renown;
    this.crewRate = s.crewRate;
    Object.assign(this.secrets, s.secrets);
    this.learn(s);
    this.gold.load(s.h, s.h0, s.core, s.plates, s.layer, s.sunk);
    this.gold.dug = s.dug;
    this.gold.poured = s.poured;
    this.marks = s.marks;
    this.findAt = s.time + 30;
    this.dropAt = s.time + DROP_WAIT;
    if (s.pet) {
      [this.pet.x, this.pet.z] = s.pet;
    }
    Object.assign(this.stone, s.stone);
    for (let i = 0; i < this.treasure.length; i++) {
      this.treasure[i].taken = s.taken[i] === 1;
    }
    this.idols = this.treasure.filter((t) => t.type === IDOL && t.taken).length;
    this.lockPlates();
    this.setCrew();
    const gone = Math.min(8 * 3600, Math.max(0, (Date.now() - s.when) / 1000));
    this.away = gone > 60 ? s.crewRate * gone * AWAY : 0;
    this.earn(this.away);
  }

  // Brings tools, crew and secrets over from an older kind of save.
  carry(s) {
    // What was still in the bag counts as sold.
    this.purse = s.purse + (s.bagValue || 0);
    this.earned = s.earned;
    this.renown = s.renown;
    Object.assign(this.secrets, s.secrets);
    Object.assign(this.tries, s.tries);
    this.learn(s);
    this.lockPlates();
    this.setCrew();
  }

  // Takes over levels. What is no longer sold is paid back in gold.
  learn(s) {
    for (const u of UPGRADES) {
      this.lvl[u.id] = Math.min(s.lvl[u.id] || 0, u.cost.length);
    }
    if (s.v >= 4) {
      return;
    }
    // Never hands back more than was ever earned.
    let back = 0;
    for (const id in GONE) {
      for (let n = 0; n < Math.min(s.lvl[id] || 0, GONE[id].length); n++) {
        back += GONE[id][n];
      }
    }
    this.purse += Math.min(back, s.earned);
  }
}
