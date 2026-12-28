import { CELL, NX, NZ, HALF_X, HALF_Z, MASK, ROW, TILE, TROW, TX, TZ, SCALE, WELL, SPIRES, braziersAt, bedAt, clearAt, floorAt, fuseAt, rng } from './world.js';
import { stoneAt } from './solid.js';

const N = NX * NZ;
const AREA = CELL * CELL;
const TALUS = CELL * 0.58;
const TALUS_D = TALUS * Math.SQRT2;
const EPS = 0.024;
const RATE = 0.2;
// Fused gold comes in plates about 3 m wide, broken off in layers.
export const PLATE = 3;
export const PX = Math.ceil((HALF_X * 2) / PLATE);
export const PZ = Math.ceil((HALF_Z * 2) / PLATE);
export const LAYER = 1.1;
// Hard lumps under the front of the hoard.
const KNOTS = 10;
// Thinner than this no coin is drawn, so it counts as dug.
const DUST = 0.06;
// Cubic metres that are left when the hall counts as clear.
const HANDFUL = 0.05;
// A blow takes a layer this thin along whole.
const CRUMB = 0.11;
// Rows of squares swept per frame.
const BROOM = 16;
// How far a bulge sinks each time it bursts.
const DROP = 0.9;
// How softly one plate runs into the next: smaller is rounder.
const SOFT = 0.55;
// Most a fused wall may rise over one square, in metres.
const STEEP = 0.4;
const AROUND = Int32Array.of(-1, 1, -NX, NX, -NX - 1, -NX + 1, NX - 1, NX + 1);

// The hoard: one height per 25 cm square, stored flat in typed arrays.
export class Gold {
  constructor(seed) {
    this.h = new Float32Array(N);
    this.h0 = new Float32Array(N);
    this.core = new Float32Array(N);
    this.core0 = new Float32Array(N);
    this.slab = new Float32Array(N);
    // How many times each bulge has burst and sunk.
    this.sunk = new Uint8Array(SPIRES.length);
    this.coreDirty = new Uint8Array(TX * TZ);
    this.bed = new Float32Array(N);
    this.solid = new Uint8Array(N);
    this.dug = 0;
    this.poured = 0;
    this.tileMin = new Float32Array(TX * TZ);
    this.tileMax = new Float32Array(TX * TZ);
    this.dirty = new Uint8Array(TX * TZ);
    this.queued = new Uint8Array(N);
    this.queueA = new Int32Array(N);
    this.queueB = new Int32Array(N);
    this.count = 0;
    this.moved = 0;
    this.removed = 0;
    this.lastDepth = 0;
    // What the broom found: metres left, and squares that hold gold.
    this.row = 0;
    this.sum = 0;
    this.rest = 1e9;
    this.spots = [];
    this.found = [];
    this.shape();
    this.build(seed);
    this.core0.set(this.core);
    this.makePlates(seed);
  }

  // Marks stone, and pairs each hidden square with the open one beside it.
  shape() {
    const from = new Int32Array(N).fill(-1);
    let edge = [];
    for (let k = 0; k < N; k++) {
      const x = ((k & MASK) + 0.5) * CELL - HALF_X;
      const z = ((k >> ROW) + 0.5) * CELL - HALF_Z;
      this.solid[k] = stoneAt(x, z) ? 1 : 0;
      this.bed[k] = this.solid[k] ? 0 : bedAt(x, z);
      if (this.solid[k] === 0) {
        from[k] = k;
        edge.push(k);
      }
    }
    const pairs = [];
    for (let deep = 0; deep < 15; deep++) {
      const next = [];
      for (const k of edge) {
        for (const d of [-1, 1, -NX, NX]) {
          const q = k + d;
          const side = Math.abs((q & MASK) - (k & MASK)) > 1;
          if (q < 0 || q >= N || side || from[q] >= 0) {
            continue;
          }
          const wall = Math.abs((q & MASK) - NX / 2 + 0.5) > 114;
          if (deep > 6 && !wall) {
            continue;
          }
          // The well stays empty, all the way down.
          const wx = ((q & MASK) + 0.5) * CELL - HALF_X - WELL.x;
          const wz = ((q >> ROW) + 0.5) * CELL - HALF_Z - WELL.z;
          if (wx * wx + wz * wz < 9) {
            continue;
          }
          from[q] = from[k];
          this.bed[q] = this.bed[from[k]];
          pairs.push([q, from[k]]);
          next.push(q);
        }
      }
      edge = next;
    }
    const tile = (k) => (k >> TROW) * TX + ((k & MASK) >> 5);
    pairs.sort((a, b) => tile(a[1]) - tile(b[1]));
    this.twin = Int32Array.from(pairs.flat());
    this.twinAt = new Int32Array(TX * TZ + 1);
    for (const p of pairs) {
      this.twinAt[tile(p[1]) + 1]++;
    }
    for (let t = 0; t < TX * TZ; t++) {
      this.twinAt[t + 1] += this.twinAt[t];
    }
  }

  // Lets the gold meet the stone without a gap. These coins do not count.
  meetWalls() {
    const w = this.twin;
    for (let t = 0; t < TX * TZ; t++) {
      if (this.dirty[t] === 0 && this.coreDirty[t] === 0) {
        continue;
      }
      for (let a = this.twinAt[t]; a < this.twinAt[t + 1]; a++) {
        const k = w[a * 2];
        const s = w[a * 2 + 1];
        if (this.h[k] !== this.h[s] || this.core[k] !== this.core[s]) {
          this.h[k] = this.h[s];
          this.core[k] = this.core[s];
          this.mark(k);
          this.coreDirty[(k >> TROW) * TX + ((k & MASK) >> 5)] = 1;
        }
      }
    }
  }

  // Sweeps a few rows at a time: clears dust and notes what is left.
  sweep(rows = BROOM) {
    for (let n = 0; n < rows; n++) {
      const j = this.row;
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        const over = this.solid[k] === 1 ? 0 : this.h[k] - this.bed[k];
        if (over <= 0) {
          continue;
        }
        // The very last handful of coins in the hall goes on its own.
        if (over < DUST || this.rest < HANDFUL) {
          this.wipe(k);
          continue;
        }
        this.sum += over;
        // Only a handful is needed, and only once little is left.
        if (this.found.length < 400 && (this.rest < 900 || (k & 1023) === 7)) {
          this.found.push(k);
        }
      }
      this.row = (j + 1) % NZ;
      if (this.row === 0) {
        this.rest = this.sum * AREA;
        this.spots = this.found;
        this.sum = 0;
        this.found = [];
      }
    }
  }

  // Takes the last film of coins off a square.
  wipe(k) {
    const got = (this.h[k] - this.bed[k]) * AREA;
    if (this.core[k] > this.bed[k]) {
      this.core[k] = this.bed[k];
      this.coreDirty[(k >> TROW) * TX + ((k & MASK) >> 5)] = 1;
    }
    this.h[k] = this.bed[k];
    this.mark(k);
    this.removed += got;
    this.dug += got;
  }

  // Splits the fused gold into plates around scattered centres.
  makePlates(seed) {
    const r = rng(seed ^ 0x77);
    const n = PX * PZ;
    this.plates = new Float32Array(n * 4);
    for (let p = 0; p < n; p++) {
      this.plates[p * 4] = ((p % PX) + 0.12 + r() * 0.76) * PLATE - HALF_X;
      this.plates[p * 4 + 1] = (((p / PX) | 0) + 0.12 + r() * 0.76) * PLATE - HALF_Z;
      this.plates[p * 4 + 3] = -99;
    }
    this.plateOf = new Uint16Array(N);
    const lists = Array.from({ length: n }, () => []);
    const mid = new Float32Array(n * 2);
    for (let k = 0; k < N; k++) {
      const x = ((k & MASK) + 0.5) * CELL - HALF_X;
      const z = ((k >> ROW) + 0.5) * CELL - HALF_Z;
      const p = this.nearest(x, z);
      this.plateOf[k] = p;
      if (this.solid[k] === 0) {
        lists[p].push(k);
        mid[p * 2] += x;
        mid[p * 2 + 1] += z;
      }
    }
    this.cells = lists.map((l) => Int32Array.from(l));
    this.layer = new Uint8Array(n);
    this.home = new Int32Array(n).fill(-1);
    for (let p = 0; p < n; p++) {
      const l = this.cells[p];
      let best = 1e9;
      for (const k of l) {
        const x = ((k & MASK) + 0.5) * CELL - HALF_X - mid[p * 2] / l.length;
        const z = ((k >> ROW) + 0.5) * CELL - HALF_Z - mid[p * 2 + 1] / l.length;
        if (x * x + z * z < best) {
          best = x * x + z * z;
          this.home[p] = k;
        }
      }
    }
    this.plateDirty = true;
    this.findBulges();
  }

  // Which plates lie on which bulge, and how high it stands on each.
  findBulges() {
    const n = PX * PZ;
    this.rise = new Float32Array(n);
    this.bulge = new Int8Array(n).fill(-1);
    this.top = [];
    this.group = [];
    SPIRES.forEach((s, i) => {
      let high = 0;
      let at = 0;
      for (let k = 0; k < N; k++) {
        const up = this.core0[k] - this.slab[k];
        const x = ((k & MASK) + 0.5) * CELL - HALF_X - s[0];
        const z = ((k >> ROW) + 0.5) * CELL - HALF_Z - s[1];
        if (up < 0.3 || x * x + z * z > 49 || this.solid[k] === 1) {
          continue;
        }
        // Where two bulges meet, a plate goes with the taller one.
        const p = this.plateOf[k];
        if (up > this.rise[p]) {
          this.rise[p] = up;
          this.bulge[p] = i;
        }
        if (up > high) {
          high = up;
          at = k;
        }
      }
      this.top.push({ k: at, high });
      this.group.push([]);
    });
    this.top.forEach((t, i) => {
      this.bulge[this.plateOf[t.k]] = i;
    });
    for (let p = 0; p < n; p++) {
      if (this.bulge[p] >= 0) {
        this.group[this.bulge[p]].push(p);
      }
    }
  }

  // The bulge this plate still lies on, or -1 once it has sunk away.
  bulgeOf(p) {
    const b = this.bulge[p];
    return b >= 0 && this.rise[p] - this.sunk[b] * DROP > 0.3 ? b : -1;
  }

  // A bulge that bursts sinks as one, and stays round.
  sinkBulge(b) {
    this.sunk[b]++;
    if (this.top[b].high - this.sunk[b] * DROP < 0.7) {
      this.sunk[b] = 99;
    }
    const [i0, i1, j0, j1] = this.box(this.plateOf[this.top[b].k], 34);
    let sum = 0;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = j * NX + i;
        if (this.solid[k] === 1 || this.bulge[this.plateOf[k]] !== b || this.core0[k] <= this.slab[k]) {
          continue;
        }
        const to = this.bed[k] + this.leftAt(k);
        if (this.core[k] <= to) {
          continue;
        }
        // Under loose coins it only crumbles, so the coins stay put.
        const over = this.h[k] - this.core[k];
        const fell = this.sink(k, to);
        const back = fell * Math.min(1, over * 5);
        this.h[k] += back;
        sum += fell - back;
      }
    }
    for (const p of this.group[b]) {
      this.plates[p * 4 + 2] = 0;
    }
    this.plateDirty = true;
    this.removed += sum * AREA;
    this.dug += sum * AREA;
    return sum * AREA;
  }

  // Fused gold that should be left here: the floor, and a bulge on top.
  leftAt(k) {
    const x = ((k & MASK) + 0.5) * CELL - HALF_X;
    const z = ((k >> ROW) + 0.5) * CELL - HALF_Z;
    let left = this.slab[k] - this.bed[k] - this.goneAt(x, z) * LAYER;
    // The last thin crust goes with the layer above it.
    left = left > 0.6 ? left : Math.max(0, (left - 0.3) * 2);
    const b = this.bulge[this.plateOf[k]];
    const up = b < 0 ? 0 : this.core0[k] - this.slab[k] - this.sunk[b] * DROP;
    return left + Math.max(0, up);
  }

  nearest(x, z) {
    const a = Math.floor((x + HALF_X) / PLATE);
    const b = Math.floor((z + HALF_Z) / PLATE);
    let best = 1e9;
    let at = 0;
    for (let j = Math.max(0, b - 1); j <= Math.min(PZ - 1, b + 1); j++) {
      for (let i = Math.max(0, a - 1); i <= Math.min(PX - 1, a + 1); i++) {
        const p = j * PX + i;
        const d = (x - this.plates[p * 4]) ** 2 + (z - this.plates[p * 4 + 1]) ** 2;
        if (d < best) {
          best = d;
          at = p;
        }
      }
    }
    return at;
  }

  index(x, z) {
    const i = Math.max(0, Math.min(NX - 1, Math.floor((x + HALF_X) / CELL)));
    const j = Math.max(0, Math.min(NZ - 1, Math.floor((z + HALF_Z) / CELL)));
    return j * NX + i;
  }

  // Fused gold still left at this square.
  left(k) {
    return this.core[k] - this.bed[k];
  }

  // A plate can be cracked once most of the loose gold on it is gone.
  bare(p) {
    const b = this.bulgeOf(p);
    const k = b >= 0 ? this.top[b].k : this.home[p];
    return k >= 0 && this.left(k) > 0.05 && this.h[k] - this.core[k] < 0.4;
  }

  // How many layers are gone at a point, blended from the plates around.
  // Shares always add up to one, so whole layers leave a flat floor.
  goneAt(x, z) {
    const a = Math.floor((x + HALF_X) / PLATE);
    const b = Math.floor((z + HALF_Z) / PLATE);
    let near = 1e9;
    for (let j = Math.max(0, b - 1); j <= Math.min(PZ - 1, b + 1); j++) {
      for (let i = Math.max(0, a - 1); i <= Math.min(PX - 1, a + 1); i++) {
        const o = (j * PX + i) * 4;
        near = Math.min(near, (x - this.plates[o]) ** 2 + (z - this.plates[o + 1]) ** 2);
      }
    }
    let sum = 0;
    let all = 0;
    for (let j = Math.max(0, b - 2); j <= Math.min(PZ - 1, b + 2); j++) {
      for (let i = Math.max(0, a - 2); i <= Math.min(PX - 1, a + 2); i++) {
        const p = j * PX + i;
        const d = (x - this.plates[p * 4]) ** 2 + (z - this.plates[p * 4 + 1]) ** 2;
        if (d - near > 14) {
          continue;
        }
        const w = Math.exp((near - d) * SOFT);
        all += w;
        sum += w * this.layer[p];
      }
    }
    return sum / all;
  }

  // Lowers the fused gold here. Loose coins on top ride down with it.
  sink(k, to) {
    const drop = this.core[k] - to;
    this.core[k] = to;
    this.h[k] -= drop;
    this.coreDirty[(k >> TROW) * TX + ((k & MASK) >> 5)] = 1;
    this.mark(k);
    this.wakeAround(k & MASK, k >> ROW, k);
    return drop;
  }

  // The squares a broken plate can change: first and last column and row.
  box(p, n) {
    const ci = Math.floor((this.plates[p * 4] + HALF_X) / CELL);
    const cj = Math.floor((this.plates[p * 4 + 1] + HALF_Z) / CELL);
    return [Math.max(1, ci - n), Math.min(NX - 2, ci + n), Math.max(1, cj - n), Math.min(NZ - 2, cj + n)];
  }

  // Wears walls that are too steep down into round slopes.
  crumble(p) {
    const [i0, i1, j0, j1] = this.box(p, 20);
    const c = this.core;
    let sum = 0;
    let busy = true;
    for (let turn = 0; turn < 4 && busy; turn++) {
      busy = false;
      const back = turn % 2 === 1;
      for (let b = 0; b <= j1 - j0; b++) {
        const j = back ? j1 - b : j0 + b;
        for (let a = 0; a <= i1 - i0; a++) {
          const k = j * NX + (back ? i1 - a : i0 + a);
          if (this.solid[k] === 1 || c[k] - this.bed[k] < STEEP) {
            continue;
          }
          let most = c[k];
          for (let n = 0; n < 8; n++) {
            const q = k + AROUND[n];
            const lim = c[q] + (n < 4 ? STEEP : STEEP * 1.4);
            most = lim < most && this.solid[q] === 0 ? lim : most;
          }
          most = Math.max(this.bed[k], most);
          if (c[k] > most) {
            sum += this.sink(k, most);
            busy = true;
          }
        }
      }
    }
    return sum;
  }

  // Takes one layer off a plate and leaves a round hollow.
  shatter(p) {
    this.layer[p]++;
    const [i0, i1, j0, j1] = this.box(p, 17);
    let sum = 0;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = j * NX + i;
        if (this.solid[k] === 1 || this.left(k) <= 0) {
          continue;
        }
        const left = this.leftAt(k);
        if (this.left(k) > left) {
          sum += this.sink(k, this.bed[k] + left);
        }
      }
    }
    sum += this.crumble(p);
    this.plates[p * 4 + 2] = 0;
    this.plateDirty = true;
    this.removed += sum * AREA;
    this.dug += sum * AREA;
    return sum * AREA;
  }

  build(seed) {
    const r = rng(seed);
    const h = this.h;
    const bumps = [];
    for (let i = 0; i < 46; i++) {
      const z = -60 + r() * 104;
      const wide = 5 + r() * 9;
      bumps.push([-29 + r() * 58, z, wide, wide * (0.12 + r() * 0.27) * (1 - (z + 60) / 170)]);
    }
    // The side halls get dunes of their own.
    const r2 = rng(seed ^ 0x3131);
    for (let i = 0; i < 22; i++) {
      const s = i % 2 ? 1 : -1;
      const wide = 4 + r2() * 6;
      bumps.push([s * (37 + r2() * 24), s * (2 + r2() * 44), wide, wide * (0.1 + r2() * 0.22)]);
    }
    const waves = [];
    for (let i = 0; i < 5; i++) {
      waves.push([(r() - 0.5) * 0.5, (r() - 0.5) * 0.5, r() * 6.28, 0.2 + r() * 0.3]);
    }
    for (let j = 0; j < NZ; j++) {
      const z = (j + 0.5) * CELL - HALF_Z;
      const t = Math.min(1, Math.max(0, (48 - z) / 92));
      const rise = 2 + 6.6 * t * t * (3 - 2 * t);
      for (let i = 0; i < NX; i++) {
        if (this.solid[j * NX + i] === 1) {
          continue;
        }
        const x = (i + 0.5) * CELL - HALF_X;
        let y = rise + 0.0022 * Math.min(1024, x * x);
        for (let b = 0; b < bumps.length; b++) {
          const q = bumps[b];
          const dx = x - q[0];
          const dz = z - q[1];
          const d = (dx * dx + dz * dz) / (q[2] * q[2]);
          if (d < 6) {
            y += q[3] * Math.exp(-d);
          }
        }
        for (let w = 0; w < waves.length; w++) {
          const q = waves[w];
          y += q[3] * Math.sin(x * q[0] + z * q[1] + q[2]);
        }
        const ds = Math.hypot(x - SCALE.x, z - SCALE.z);
        const clear = Math.min(1, Math.max(0, (ds - 6) / 7));
        const low = floorAt(x, z) - 0.6;
        y = low + (y - low) * clear;
        // Keeps the dunes low in front of the king, so he can be seen.
        const by = Math.max(0, Math.abs(x) - 11) + Math.max(0, z + 34);
        y = Math.min(y, 10.5 + by * 0.42);
        const k = j * NX + i;
        // Nor may they swallow the fire bowls.
        y = Math.min(y, braziersAt(x, z), clearAt(x, z));
        h[k] = y < this.bed[k] + DUST ? this.bed[k] : y;
        this.core[k] = this.bed[k];
      }
    }
    for (let i = 0; i < N; i++) {
      this.wake(i);
    }
    for (let s = 0; s < 2500 && this.count > 0; s++) {
      this.step(N);
    }
    this.h0.set(h);
    this.moved = 0;
    this.fuse(seed);
    this.touchAll();
    this.meetWalls();
  }

  // Marks the bottom of the hoard as one solid slab.
  fuse(seed) {
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        const f = Math.max(this.bed[k], fuseAt((i + 0.5) * CELL - HALF_X, (j + 0.5) * CELL - HALF_Z));
        this.core[k] = Math.min(this.h[k], f);
      }
    }
    this.knots(seed);
    this.slab.set(this.core);
    for (const s of SPIRES) {
      this.spire(...s);
    }
  }

  // Hard lumps under the front dunes, where the slab does not reach.
  // One of them may hold the stone, and they all look the same.
  knots(seed) {
    const r = rng(seed ^ 0x3b0d);
    this.lumps = [];
    for (let n = 0; n < 9000 && this.lumps.length < KNOTS; n++) {
      const x = -26 + r() * 86;
      const z = 33 + r() * 27;
      const far = this.lumps.every((q) => Math.hypot(q[0] - x, q[1] - z) > 8);
      const free = SPIRES.every((q) => Math.hypot(q[0] - x, q[1] - z) > 6);
      if (far && free && this.deep(x, z, 2, 3)) {
        this.lumps.push([x, z]);
      }
    }
    for (const [cx, cz] of this.lumps) {
      for (let k = 0; k < N; k++) {
        const d = Math.hypot(((k & MASK) + 0.5) * CELL - HALF_X - cx, ((k >> ROW) + 0.5) * CELL - HALF_Z - cz);
        if (d < 3.6 && this.solid[k] === 0) {
          const y = 2.25 * Math.min(1, (3.6 - d) / 1.6);
          this.core[k] = Math.max(this.core[k], Math.min(this.h[k] - 0.4, this.bed[k] + y));
        }
      }
    }
  }

  // True when open gold at least this deep lies all around a point.
  deep(x, z, r, depth) {
    for (let a = 0; a < 9; a++) {
      const k = this.index(x + (a < 8 ? Math.cos(a * 0.785) * r : 0), z + (a < 8 ? Math.sin(a * 0.785) * r : 0));
      if (this.solid[k] === 1 || this.bed[k] > 0.1 || this.h[k] < depth) {
        return false;
      }
    }
    return true;
  }

  // A lump of fused gold that rises a man's height out of the coins.
  spire(sx, sz, r) {
    const top = this.at(sx, sz) + 1.7;
    for (let k = 0; k < N; k++) {
      const x = ((k & MASK) + 0.5) * CELL - HALF_X - sx;
      const z = ((k >> ROW) + 0.5) * CELL - HALF_Z - sz;
      const a = Math.atan2(z, x);
      const d = Math.hypot(x, z) / (r * (1 + 0.14 * Math.sin(a * 3 + sx) + 0.08 * Math.sin(a * 7 + sz)));
      if (d > 1.7 || this.solid[k] === 1) {
        continue;
      }
      const y = top - d * d * 1.1 - Math.max(0, d - 0.85) * 5 + 0.12 * Math.sin(x * 2.3) * Math.sin(z * 2.1);
      this.core[k] = Math.max(this.core[k], Math.min(y, Math.max(this.h[k], y)));
      this.h[k] = Math.max(this.h[k], this.core[k]);
    }
  }

  // Older saves had gold inside the stone; that part is dropped here.
  load(h, h0, core, plates, layer, sunk) {
    this.h.set(h);
    this.h0.set(h0);
    this.core.set(core);
    for (let k = 0; k < N; k++) {
      const s = this.solid[k];
      this.core[k] = s ? 0 : Math.max(this.bed[k], this.core[k]);
      this.h[k] = s ? 0 : Math.max(this.core[k], this.h[k]);
    }
    if (plates) {
      this.plates.set(plates);
      this.layer.set(layer);
    }
    // Saves from before bulges sank whole: count from their height.
    this.top.forEach((t, b) => {
      const now = this.core[t.k] - this.slab[t.k];
      const n = Math.max(0, Math.ceil((t.high - now) / DROP - 0.1));
      this.sunk[b] = sunk ? sunk[b] : t.high - n * DROP < 0.7 ? 99 : n;
    });
    this.plateDirty = true;
    this.touchAll();
    this.meetWalls();
  }

  touchAll() {
    for (let t = 0; t < TX * TZ; t++) {
      this.dirty[t] = 1;
      this.coreDirty[t] = 1;
      this.bound(t);
    }
  }

  bound(t) {
    const tx = t % TX;
    const tz = (t / TX) | 0;
    let lo = 1e9;
    let hi = -1e9;
    for (let j = tz * TILE; j < (tz + 1) * TILE; j++) {
      const row = j * NX;
      for (let i = tx * TILE; i < (tx + 1) * TILE; i++) {
        const v = this.h[row + i];
        lo = v < lo ? v : lo;
        hi = v > hi ? v : hi;
      }
    }
    this.tileMin[t] = lo;
    this.tileMax[t] = hi;
  }

  wake(i) {
    if (this.queued[i] === 0 && this.solid[i] === 0) {
      this.queued[i] = 1;
      this.queueA[this.count] = i;
      this.count++;
    }
  }

  mark(i) {
    this.dirty[(i >> TROW) * TX + ((i & MASK) >> 5)] = 1;
  }

  // Bilinear, matching how the graphics card reads the height texture.
  at(x, z) {
    let u = (x + HALF_X) / CELL - 0.5;
    let v = (z + HALF_Z) / CELL - 0.5;
    u = u < 0 ? 0 : u > NX - 1.001 ? NX - 1.001 : u;
    v = v < 0 ? 0 : v > NZ - 1.001 ? NZ - 1.001 : v;
    const i = u | 0;
    const j = v | 0;
    const fx = u - i;
    const fz = v - j;
    const k = j * NX + i;
    const h = this.h;
    const a = h[k] + (h[k + 1] - h[k]) * fx;
    const b = h[k + NX] + (h[k + NX + 1] - h[k + NX]) * fx;
    return a + (b - a) * fz;
  }

  // How deep the loose coins lie over the fused slab here.
  loose(x, z) {
    const k = this.index(x, z);
    return this.h[k] - this.core[k];
  }

  // Adds gold from outside, such as through the hidden door.
  pour(x, z, radius, height) {
    const n = Math.ceil(radius / CELL);
    const ci = Math.floor((x + HALF_X) / CELL);
    const cj = Math.floor((z + HALF_Z) / CELL);
    for (let j = Math.max(0, cj - n); j <= Math.min(NZ - 1, cj + n); j++) {
      for (let i = Math.max(0, ci - n); i <= Math.min(NX - 1, ci + n); i++) {
        if (Math.hypot(i - ci, j - cj) > n) {
          continue;
        }
        const k = j * NX + i;
        if (this.solid[k] === 1) {
          continue;
        }
        this.h[k] += height;
        this.removed -= height * AREA;
        this.poured += height * AREA;
        this.wakeAround(i, j, k);
        this.mark(k);
      }
    }
  }

  // Scoops a bowl of loose gold; fused gold stays put. Returns cubic metres.
  dig(x, z, radius, volume) {
    const i0 = Math.max(0, Math.floor((x - radius + HALF_X) / CELL));
    const i1 = Math.min(NX - 1, Math.ceil((x + radius + HALF_X) / CELL));
    const j0 = Math.max(0, Math.floor((z - radius + HALF_Z) / CELL));
    const j1 = Math.min(NZ - 1, Math.ceil((z + radius + HALF_Z) / CELL));
    const depth = (2 * volume) / (Math.PI * radius * radius);
    const inv = 1 / (radius * radius);
    let sum = 0;
    let deep = 0;
    for (let j = j0; j <= j1; j++) {
      const dz = (j + 0.5) * CELL - HALF_Z - z;
      for (let i = i0; i <= i1; i++) {
        const dx = (i + 0.5) * CELL - HALF_X - x;
        const w = 1 - (dx * dx + dz * dz) * inv;
        const k = j * NX + i;
        if (w <= 0 || this.solid[k] === 1) {
          continue;
        }
        const was = this.h[k];
        const loose = was - this.core[k];
        const thin = was - this.bed[k] < CRUMB;
        const take = thin ? was - this.bed[k] : Math.min(loose, depth * w);
        if (thin && this.core[k] > this.bed[k]) {
          this.core[k] = this.bed[k];
          this.coreDirty[(k >> TROW) * TX + ((k & MASK) >> 5)] = 1;
        }
        if (take <= 0) {
          continue;
        }
        this.h[k] = was - take;
        sum += take;
        deep += take * Math.max(0, this.h0[k] - was);
        this.wakeAround(i, j, k);
        this.mark(k);
      }
    }
    this.lastDepth = sum > 0 ? deep / sum : 0;
    const got = sum * AREA;
    this.removed += got;
    this.dug += got;
    return got;
  }

  wakeAround(i, j, k) {
    this.wake(k);
    if (i > 0) {
      this.wake(k - 1);
    }
    if (i < NX - 1) {
      this.wake(k + 1);
    }
    if (j > 0) {
      this.wake(k - NX);
    }
    if (j < NZ - 1) {
      this.wake(k + NX);
    }
  }

  // Lets steep gold slide. Only squares that may still move are visited.
  step(budget) {
    const n = Math.min(this.count, budget);
    if (n === 0) {
      return 0;
    }
    const q = this.queueA;
    const next = this.queueB;
    const left = this.count - n;
    for (let a = 0; a < left; a++) {
      next[a] = q[n + a];
    }
    this.queueA = next;
    this.queueB = q;
    this.count = left;
    for (let a = 0; a < n; a++) {
      this.queued[q[a]] = 0;
    }
    let moved = 0;
    for (let a = 0; a < n; a++) {
      moved += this.slide(q[a]);
    }
    this.moved += moved * AREA;
    return n;
  }

  slide(k) {
    const x = k & MASK;
    const z = k >> ROW;
    let sum = 0;
    if (x > 0) {
      sum += this.flow(k, k - 1, TALUS);
      if (z > 0) {
        sum += this.flow(k, k - 1 - NX, TALUS_D);
      }
      if (z < NZ - 1) {
        sum += this.flow(k, k - 1 + NX, TALUS_D);
      }
    }
    if (x < NX - 1) {
      sum += this.flow(k, k + 1, TALUS);
      if (z > 0) {
        sum += this.flow(k, k + 1 - NX, TALUS_D);
      }
      if (z < NZ - 1) {
        sum += this.flow(k, k + 1 + NX, TALUS_D);
      }
    }
    if (z > 0) {
      sum += this.flow(k, k - NX, TALUS);
    }
    if (z < NZ - 1) {
      sum += this.flow(k, k + NX, TALUS);
    }
    if (sum > 0) {
      this.wakeAround(x, z, k);
      this.mark(k);
    }
    return sum;
  }

  flow(a, b, talus) {
    if (this.solid[b] === 1) {
      return 0;
    }
    const over = this.h[a] - this.h[b] - talus;
    if (over < EPS) {
      return 0;
    }
    const m = Math.min(over * RATE, this.h[a] - this.core[a]);
    if (m < 0.0005) {
      return 0;
    }
    this.h[a] -= m;
    this.h[b] += m;
    this.wakeAround(b & MASK, b >> ROW, b);
    this.mark(b);
    return m;
  }

  volume() {
    let s = 0;
    for (let i = 0; i < N; i++) {
      s += this.solid[i] ? 0 : this.h[i] - this.bed[i];
    }
    return s * AREA;
  }
}
