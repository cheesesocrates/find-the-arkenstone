// Sun shadows, soft ground shade, shadows at the feet, and reflections.
import * as THREE from 'three';
import * as S from './shaders.js';
import * as M from './models.js';
import { CELL, HALF_X, HALF_Z, NX, NZ, TILE, TX, TZ } from './world.js';
import { near, shades } from './solid.js';

// Width of the firelight map, two points per metre.
export const LM = 256;
const SUN_MAP = [640, 1024];
const FEET = 512;
const FEET_WIDE = 40;
const MAX_FEET = 160;
const ENV = 64;
const TILE_M = TILE * CELL;
// The sunbeam as a view: x, y across it, z along it. See sunSpace().
const SUN = [0.0995, -0.2388, -0.966];

export class Light {
  constructor(view) {
    // -1 makes the very first picture draw everything.
    this.turn = -1;
    this.view = view;
    this.env = null;
    this.sunM = sunMatrix();
    this.makeTargets();
    const u = view.u;
    u.uSun = { value: this.sunRT.depthTexture };
    u.uAO = { value: this.aoRT.texture };
    u.uFeet = { value: this.feetRT.texture };
    u.uFeetAt = { value: new THREE.Vector3(0, 0, 1 / FEET_WIDE) };
    u.uEnv = { value: null };
    u.uEnvOn = { value: 0 };
    u.uRaw = { value: 0 };
    this.fresh = new Uint8Array(TX * TZ).fill(1);
  }

  makeTargets() {
    const depth = new THREE.DepthTexture(SUN_MAP[0], SUN_MAP[1], THREE.UnsignedShortType);
    depth.format = THREE.DepthFormat;
    depth.minFilter = THREE.NearestFilter;
    depth.magFilter = THREE.NearestFilter;
    this.sunRT = new THREE.WebGLRenderTarget(SUN_MAP[0], SUN_MAP[1], { depthTexture: depth, generateMipmaps: false });
    const flat = { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.aoRT = new THREE.WebGLRenderTarget(NX, NZ, flat);
    this.feetRT = new THREE.WebGLRenderTarget(FEET, FEET, flat);
  }

  // Called once all the shapes that throw shadows are there.
  makeMeshes(view, crewUniforms) {
    const own = { uVP: { value: this.sunM } };
    this.sunScene = still();
    const put = (scene, geo, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      scene.add(m);
      return m;
    };
    const depth = (vs, extra) => {
      const m = view.material(vs, S.depthFS, { ...extra, ...own }, THREE.DoubleSide);
      m.colorWrite = false;
      return m;
    };
    // The dunes the beam crosses never change their place in the list.
    const g = M.terrainGeo(16);
    const list = view.dynamic(g, 'aTile', 2, TX * TZ);
    let n = 0;
    for (let z = -48; z < 64; z += TILE_M) {
      for (let x = -16; x < 24; x += TILE_M) {
        const mid = x + TILE_M / 2 - (64 - z - TILE_M / 2) * 0.103;
        if (Math.abs(mid) < 7 + TILE_M * 0.6) {
          list.array.set([x, z], n * 2);
          n++;
        }
      }
    }
    g.instanceCount = n;
    put(this.sunScene, g, depth(S.terrainVS, {}));
    const D = view.models;
    this.crewG = twin(D.dwarf.lods[1]);
    this.crewA = view.dynamic(this.crewG, 'aId', 1, 128);
    this.crewM = put(this.sunScene, this.crewG, depth(S.dwarfVS, crewUniforms));
    this.scaleG = twin(D.scale.lods[0]);
    const at = view.dynamic(this.scaleG, 'aI', 4, 1);
    at.array.set(view.scaleAt);
    this.scaleG.instanceCount = 1;
    put(this.sunScene, this.scaleG, depth(S.hallVS, { uMove: view.move, uForge: view.forge, uGong: view.gong }));

    this.aoG = M.instanced(new THREE.PlaneGeometry(2, 2));
    this.aoG.setIndex([0, 2, 1, 2, 3, 1]);
    this.aoA = view.dynamic(this.aoG, 'aTile', 2, TX * TZ);
    this.aoScene = still();
    const wall = view.data(NX, NZ, THREE.RedFormat, THREE.FloatType, near);
    put(this.aoScene, this.aoG, flatten(view.material(S.aoVS, S.aoFS, { uWall: { value: wall } })));

    this.feetG = M.instanced(new THREE.PlaneGeometry(2, 2));
    this.feetG.setIndex([0, 2, 1, 2, 3, 1]);
    this.feetA = view.dynamic(this.feetG, 'aFoot', 4, MAX_FEET);
    this.feetScene = still();
    const fm = flatten(view.material(S.feetVS, S.feetFS, {}, THREE.DoubleSide));
    // Shadows darken each other instead of adding up to black.
    fm.transparent = true;
    fm.blending = THREE.CustomBlending;
    fm.blendEquation = THREE.MinEquation;
    fm.blendSrc = THREE.OneFactor;
    fm.blendDst = THREE.OneFactor;
    put(this.feetScene, this.feetG, fm);
  }

  // Draws a small scene into one of the maps above.
  paint(target, scene, clear) {
    const r = this.view.renderer;
    const was = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(target);
    if (clear !== null) {
      r.setClearColor(clear, 1);
      r.clear(true, true, false);
      r.setClearColor(0x000000, 1);
    }
    r.render(scene, this.view.camera);
    r.setRenderTarget(null);
    r.autoClear = was;
  }

  // Where gold moved, that square and the ones around it are redone.
  stale(t) {
    const x = t % TX;
    const z = (t / TX) | 0;
    for (let j = Math.max(0, z - 1); j <= Math.min(TZ - 1, z + 1); j++) {
      for (let i = Math.max(0, x - 1); i <= Math.min(TX - 1, x + 1); i++) {
        this.fresh[j * TX + i] = 1;
      }
    }
  }

  ground() {
    let n = 0;
    for (let t = 0; t < TX * TZ; t++) {
      if (this.fresh[t] === 0) {
        continue;
      }
      this.fresh[t] = 0;
      this.aoA.array[n * 2] = t % TX;
      this.aoA.array[n * 2 + 1] = (t / TX) | 0;
      n++;
    }
    if (n === 0) {
      return;
    }
    this.aoG.instanceCount = n;
    this.aoA.clearUpdateRanges();
    this.aoA.addUpdateRange(0, n * 2);
    this.aoA.needsUpdate = true;
    this.paint(this.aoRT, this.aoScene, null);
  }

  // Everyone in the beam throws a true shadow, everyone near a soft one.
  things(g, now) {
    const A = g.crewA;
    const B = g.crewB;
    const e = this.view.eye;
    const at = this.view.u.uFeetAt.value;
    // Whole points only, or the shadows would swim as you walk.
    const grain = FEET_WIDE / FEET;
    at.x = Math.round(e.x / grain) * grain;
    at.y = Math.round(e.z / grain) * grain;
    let sun = 0;
    let n = 0;
    const foot = this.feetA.array;
    const add = (x, z, size, dark) => {
      if (n < MAX_FEET && Math.abs(x - at.x) < FEET_WIDE / 2 && Math.abs(z - at.y) < FEET_WIDE / 2) {
        foot[n * 4] = x;
        foot[n * 4 + 1] = z;
        foot[n * 4 + 2] = size;
        foot[n * 4 + 3] = dark;
        n++;
      }
    };
    for (let i = 0; i < g.crewN; i++) {
      const o = i * 4;
      let k = (now - B[o]) / (B[o + 1] - B[o]);
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      let x = A[o] + (A[o + 2] - A[o]) * k;
      let z = A[o + 1] + (A[o + 3] - A[o + 1]) * k;
      const s = B[o + 3];
      const air = g.airborne.length > 0 ? g.airborne.find((q) => q.i === i) : undefined;
      if (air) {
        x = air.x;
        z = air.z;
        // High up his shadow is faint and small.
        const up = Math.max(0, air.y - g.ground(x, z));
        add(x, z, s * Math.max(0.5, 1 - up * 0.04), Math.max(0, 1 - up * 0.09));
      } else {
        const push = g.shove(x, z, s);
        x += push * (x - g.p.x);
        z += push * (z - g.p.z);
        add(x, z, s, 1);
      }
      if (sun < 128 && Math.abs(x - (64 - z) * 0.103) < 7.5 && z > -44) {
        this.crewA.array[sun] = i;
        sun++;
      }
    }
    for (const k of g.kegs) {
      add(k.x, k.z, k.small ? 0.5 : 0.8, Math.max(0, 1 - Math.max(0, k.y - g.ground(k.x, k.z)) * 0.09));
    }
    add(g.pet.x, g.pet.z, 1.25, 1);
    // Your own shadow, so your feet stand on the ground too.
    if (this.view.selfShadow) {
      add(g.p.x, g.p.z, 1.15, Math.max(0, 1 - Math.max(0, g.p.y - g.ground(g.p.x, g.p.z)) * 0.12));
    }
    this.crewM.visible = sun > 0;
    this.crewG.instanceCount = sun;
    this.crewA.clearUpdateRanges();
    this.crewA.addUpdateRange(0, sun);
    this.crewA.needsUpdate = sun > 0;
    this.feetG.instanceCount = n;
    this.feetA.clearUpdateRanges();
    this.feetA.addUpdateRange(0, n * 4);
    this.feetA.needsUpdate = n > 0;
  }

  update(g, now) {
    this.turn = (this.turn + 1) % 12;
    // The soft shade changes slowly, so it is redrawn now and then.
    if (this.turn % 6 === 0) {
      this.ground();
    }
    const kind = this.view.defs.SHADOWS;
    if (kind === 0) {
      return;
    }
    this.things(g, now);
    if (kind === 2 || this.turn % 3 === 1) {
      this.paint(this.sunRT, this.sunScene, 0xffffff);
    }
    this.paint(this.feetRT, this.feetScene, 0xffffff);
  }

  // Takes six pictures of the hall, for the gold to mirror.
  capture(draw) {
    const u = this.view.u;
    const target = this.env ?? new THREE.WebGLCubeRenderTarget(ENV, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    u.uEnv.value = null;
    u.uEnvOn.value = 0;
    u.uRaw.value = 1;
    const ways = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]];
    const mips = target.texture.generateMipmaps;
    ways.forEach((w, i) => {
      target.texture.generateMipmaps = i === 5 && mips;
      draw(target, i, w);
    });
    target.texture.generateMipmaps = mips;
    this.env = target;
    u.uEnv.value = target.texture;
    u.uEnvOn.value = 1;
    u.uRaw.value = 0;
  }
}

function still() {
  const s = new THREE.Scene();
  s.matrixWorldAutoUpdate = false;
  return s;
}

function flatten(m) {
  m.depthTest = false;
  m.depthWrite = false;
  return m;
}

// The same shape with a list of places of its own.
function twin(geo) {
  const g = new THREE.InstancedBufferGeometry();
  for (const k in geo.attributes) {
    if (!geo.attributes[k].isInstancedBufferAttribute) {
      g.setAttribute(k, geo.attributes[k]);
    }
  }
  g.setIndex(geo.index);
  return g;
}

// Leans the world so that the sun looks straight down its own beam.
function sunMatrix() {
  const s = 1 / SUN[2];
  const m = new THREE.Matrix4();
  m.set(
    1 / 7.2, 0, (-SUN[0] * s) / 7.2, (SUN[0] * s * 64) / 7.2,
    0, 1 / 12.2, (-SUN[1] * s) / 12.2, (SUN[1] * s * 64 - 3.4) / 12.2 - 1,
    0, 0, s / 56, (-64 * s) / 56 - 1,
    0, 0, 0, 1,
  );
  return m;
}

// Firelight folded into one map: direction, distance, strength. Walls
// and pillars hold it back, with an edge that softens further away.
let high = null;
const known = new Map();
export function bakeLight(fires) {
  high = high ?? shades();
  if (known.has(fires.length)) {
    return known.get(fires.length);
  }
  const out = new Float32Array(LM * LM * 4);
  const step = (HALF_X * 2) / LM;
  const at = (x, z) => {
    const i = Math.max(0, Math.min(NX - 1, ((x + HALF_X) / CELL) | 0));
    const j = Math.max(0, Math.min(NZ - 1, ((z + HALF_Z) / CELL) | 0));
    return high[j * NX + i];
  };
  for (let j = 0; j < LM; j++) {
    for (let i = 0; i < LM; i++) {
      let x = (i + 0.5) * step - HALF_X;
      let z = (j + 0.5) * step - HALF_Z;
      // A point inside a pillar takes the light of the side it is near.
      for (let n = 0; n < 9 && at(x, z) < 0.35; n++) {
        const gx = at(x + 0.3, z) - at(x - 0.3, z);
        const gz = at(x, z + 0.3) - at(x, z - 0.3);
        const l = Math.hypot(gx, gz) || 1;
        x += (gx / l) * 0.4;
        z += (gz / l) * 0.4;
      }
      let sx = 0;
      let sz = 0;
      let w = 0;
      let far = 0;
      for (const b of fires) {
        const dx = b.x - x;
        const dz = b.z - z;
        const d2 = dx * dx + dz * dz;
        const k = b.a / (1 + d2 / 34);
        const d = Math.sqrt(d2);
        // Some light always comes round by way of the other walls.
        const see = 0.16 + 0.84 * (k < 0.012 ? 0.3 : seen(at, x, z, dx / d, dz / d, d));
        sx += (dx / (d + 2)) * k * see;
        sz += (dz / (d + 2)) * k * see;
        far += d * k * see;
        w += k * see;
      }
      const o = (j * LM + i) * 4;
      out[o] = sx * 1.22;
      out[o + 1] = sz * 1.22;
      out[o + 2] = far / w;
      out[o + 3] = Math.min(1.9, w * 1.22);
    }
  }
  known.set(fires.length, out);
  return out;
}

function seen(at, x, z, dx, dz, d) {
  let v = 1;
  let t = 0.3;
  while (t < d - 0.4) {
    const h = at(x + dx * t, z + dz * t);
    if (h < 0.02) {
      return 0;
    }
    v = Math.min(v, (h * 5) / t);
    t += Math.max(0.25, h);
  }
  return Math.min(1, v);
}
