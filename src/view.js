import * as THREE from 'three';
import * as S from './shaders.js';
import * as M from './models.js';
import { LM, Light, bakeLight } from './light.js';
import { CELL, NX, NZ, HALF_X, HALF_Z, TILE, TX, TZ, DRAGON, WING, SIDES, SCALE } from './world.js';
import { MAX_CREW, alePace } from './economy.js';
import { PX, PZ } from './gold.js';

const FLY = 3072;
const MID_R = 23;
const PATCH = 2;
const MAX_PATCH = 2400;
const TILE_M = TILE * CELL;
// The plane the arches of the side halls stand in.
const ARCH_X = 32.5;
const LW = NX / 8;
const CREW_ROWS = Math.ceil(MAX_CREW / 64);
// Dwarf detail ends at these distances, squared.
const DWARF_FAR = [9 * 9, 28 * 28];
// No more than this many dwarves may be detailed at once.
const DWARF_MAX = [20, 140];
const LOOT_FAR = 13 * 13;
const NEAR_CROWD = 38 * 38;
const LOOT = ['loot0', 'loot1', 'loot2', 'loot3', 'loot4', 'loot5', 'loot6', 'loot7', 'idol', 'lunch', 'keg', 'duck', 'mimic'];
const KEG = 10;
const DUCK = 11;
const PET = 12;
// Points on the sleeper that show him first: x, y, z from his chin.
const BONES = [[0, 4, -4.5], [1.6, 4.3, -3], [-1.6, 4.3, -3], [1.3, 2.7, 1.8], [-1.3, 2.7, 1.8], [0, 2, 4.5], [0, 3.6, -1], [-0.5, 4.3, -8.2], [0.5, 4.4, -11.2], [1.4, 4.2, -14.4], [2.5, 3.2, -17.8], [7.8, 1.7, -22], [12, 1, -16.6], [11.8, 0.8, -12.4], [8.4, 0.6, -5.4], [-2.8, 4, -13], [5, 4, -13]];

export class View {
  constructor(canvas, models) {
    this.models = models;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    const r = this.renderer;
    r.info.autoReset = false;
    this.screen = null;
    // Edge samples in our own buffer, which can change while playing.
    this.samples = 2;
    this.sendTurn = 0;
    this.sentOnce = false;
    // Part of the flying coins shown, and whether far dwarves are drawn.
    this.bits = 1;
    this.crowd = 1;
    this.baseFov = 72;
    this.most = 1;
    // The smallest the picture may get, as a part of the full size.
    this.least = 0.75;
    this.lod = 1;
    this.defs = { SHADOWS: 0, SHAFTS: 0 };
    this.mats = [];
    // Counts the changes, and tells whether the game already draws.
    this.shadeNo = 0;
    this.ready = false;
    this.makeScreen();
    r.sortObjects = false;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.gl = r.getContext();
    this.gl.getExtension('OES_texture_float_linear');
    this.timer = this.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.queries = [];
    this.gpuMs = 0;
    this.gpuFive = [];
    this.gpuLast = 0;
    this.frame = 0;
    this.flags = { cull: true, hide: true, lod: true, partial: true, dynres: true };
    this.scale = 1;
    this.stats = { coins: 0, calls: 0, tris: 0, upload: 0, fresh: 0, hidden: 0, dwarves: 0 };
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = false;
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.08, 240);
    this.camera.matrixAutoUpdate = false;
    this.planes = new Float32Array(24);
    this.vp = new THREE.Matrix4();
    this.camM = new THREE.Matrix4();
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.eye = new THREE.Vector3();
    this.tmp = new THREE.Matrix4();
    this.toolM = new THREE.Matrix4();
    this.flyNext = 0;
    this.flyDirtyA = -1;
    this.flyDirtyN = 0;
    this.makeTextures();
    this.makeUniforms();
    this.light = new Light(this);
    this.selfShadow = true;
    this.makeMeshes();
  }

  data(w, h, format, type, array) {
    const t = new THREE.DataTexture(array, w, h, format, type);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  }

  makeTextures() {
    this.texH = this.data(NX, NZ, THREE.RedFormat, THREE.FloatType, new Float32Array(NX * NZ));
    this.low = new Float32Array(LW * (NZ / 8));
    this.lowMin = new Float32Array(LW * (NZ / 8));
    this.texK = this.data(NX, NZ, THREE.RedFormat, THREE.FloatType, new Float32Array(NX * NZ));
    this.texB = this.data(NX, NZ, THREE.RedFormat, THREE.FloatType, new Float32Array(NX * NZ));
    this.texP = this.data(PX, PZ, THREE.RGBAFormat, THREE.FloatType, new Float32Array(PX * PZ * 4));
    this.texP.minFilter = THREE.NearestFilter;
    this.texP.magFilter = THREE.NearestFilter;
    this.texD = this.data(128, CREW_ROWS, THREE.RGBAFormat, THREE.FloatType, new Float32Array(128 * CREW_ROWS * 4));
    this.texD.minFilter = THREE.NearestFilter;
    this.texD.magFilter = THREE.NearestFilter;
    this.crewRows = new Uint8Array(CREW_ROWS);
    this.crewReach = [1, 1];
    this.texHL = this.data(NX / 8, NZ / 8, THREE.RedFormat, THREE.FloatType, this.low);
    this.texLM = this.data(LM, LM, THREE.RGBAFormat, THREE.HalfFloatType, new Uint16Array(LM * LM * 4));
  }

  makeUniforms() {
    this.u = {
      uH: { value: this.texH },
      uHL: { value: this.texHL },
      uK: { value: this.texK },
      uBedH: { value: this.texB },
      uLM: { value: this.texLM },
      uVP: { value: this.vp },
      uCam: { value: this.eye },
      uLamp: { value: new THREE.Vector3() },
      uStone: { value: new THREE.Vector4(0, 0, 0, 0) },
      uWave: { value: new THREE.Vector3(0, 0, 0) },
      uTime: { value: 0 },
      uLod: { value: 1 },
    };
  }

  material(vs, fs, extra = {}, side = THREE.FrontSide) {
    const m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      defines: { ...this.defs },
      vertexShader: vs,
      fragmentShader: fs,
      uniforms: { ...this.u, ...extra },
      side,
    });
    this.mats.push(m);
    return m;
  }

  mesh(geo, mat, order) {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = order;
    this.scene.add(m);
    return m;
  }

  dynamic(geo, name, size, count) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(size * count), size);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    geo.instanceCount = 0;
    return a;
  }

  // Added front to back, so hidden pixels are never shaded.
  makeMeshes() {
    const D = this.models;
    this.toolGeos = [];
    for (let i = 0; i < 9; i++) {
      this.toolGeos.push(D[`tool${i}`].lods[0]);
    }
    this.spin = { value: 0 };
    this.hot = { value: 0 };
    this.uTool = { uSpin: this.spin, uHot: this.hot, uTool: { value: this.toolM }, uProj: { value: this.camera.projectionMatrix }, uCamR: { value: new THREE.Matrix3() } };
    this.tool = this.mesh(this.toolGeos[0], this.material(S.toolVS, S.toolFS, this.uTool), 0);

    this.flyG = M.flyGeo();
    this.flyFrom = this.dynamic(this.flyG, 'aFrom', 4, FLY);
    this.flyVel = this.dynamic(this.flyG, 'aVel', 4, FLY);
    this.flyTo = this.dynamic(this.flyG, 'aTo', 4, FLY);
    this.flyG.instanceCount = FLY;
    this.flyFrom.array.fill(-1e4);
    this.flyVel.array.fill(1);
    this.fly = this.mesh(this.flyG, this.material(S.flyVS, S.flyFS, {}, THREE.DoubleSide), 1);
    this.fly.visible = false;
    this.flyEnd = 0;

    this.makeCache();
    // Sides, rim, how many are skipped, and how far each level reaches.
    const near = this.material(S.coinVS, S.coinFS, this.cacheU);
    const far = this.material(S.coinFarVS, S.coinFarFS, this.cacheU);
    this.rings = [[12, true, 0, 5, 10], [7, true, 1, 9.5, 10], [6, false, 1, 13.5, 20], [6, false, 2, MID_R, 20]].map((q, i) => {
      const g = M.patchGeo(q[0], q[1], q[2], q[4]);
      return { g, reach: q[3] * q[3], n: 0, a: this.dynamic(g, 'aPatch', 2, MAX_PATCH), mesh: this.mesh(g, i === 0 ? near : far, i === 0 ? 2 : 5 + i) };
    });
    // Dwarves in the air, how loud the horn is, how fast the crew digs.
    this.tossed = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, -1)) };
    this.horn = { value: 0 };
    this.pace = { value: 1 };
    this.you = { value: new THREE.Vector3() };
    const du = { uD: { value: this.texD }, uTossed: this.tossed, uHorn: this.horn, uPace: this.pace, uYou: this.you };
    const dm = this.material(S.dwarfVS, S.dwarfFS, du);
    this.crew = D.dwarf.lods.map((g) => ({ g, n: 0, a: this.dynamic(g, 'aId', 1, MAX_CREW), mesh: this.mesh(g, dm, 3) }));
    const tm = this.material(S.treasureVS, S.treasureFS, {}, THREE.DoubleSide);
    this.loot = LOOT.map((name) => D[name].lods.map((g) => ({ g, n: 0, a: this.dynamic(g, 'aA', 4, name === 'keg' ? 24 : name === 'mimic' ? 1 : 200), mesh: this.mesh(g, tm, 4) })));
    this.gemU = { value: new THREE.Vector4(0, -50, 0, 0.5) };
    this.gem = this.mesh(D.stone.lods[0], this.material(S.gemVS, S.gemFS, { uGem: this.gemU }), 5);
    this.drake = { value: new THREE.Vector4(0, 0, 0, 0) };
    this.dragon = this.mesh(D.dragon.lods[0], this.material(S.dragonVS, S.dragonFS, { uDrake: this.drake, uFly: { value: new THREE.Vector4(0, 0, 1, 0) }, uBed: { value: new THREE.Vector3(DRAGON.x, DRAGON.y, DRAGON.z) } }), 5);
    this.dragon.visible = false;
    // The same beast on the wing: place, then heading and a flag.
    this.flyAt = { value: new THREE.Vector3() };
    this.flyWay = { value: new THREE.Vector4(0, 0, 1, 1) };
    this.drakeM = this.mesh(D.drake.lods[0], this.material(S.dragonVS, S.dragonFS, { uDrake: { value: new THREE.Vector4(1.2, 0, 0, 0) }, uFly: this.flyWay, uBed: this.flyAt }, THREE.DoubleSide), 5);
    this.drakeM.visible = false;

    this.heap = this.bakeHeap();
    this.spot = { value: new THREE.Vector4(0, 0, 0, 0) };
    const gm = this.material(S.terrainVS, S.terrainFS, { uHeap: { value: this.heap }, uPl: { value: this.texP }, uSpot: this.spot });
    this.lods = [32, 16, 8, 4].map((n, i) => {
      const g = M.terrainGeo(n);
      return { g, a: this.dynamic(g, 'aTile', 2, TX * TZ), n: 0, mesh: this.mesh(g, gm, 9 + i) };
    });
    // Scale tilt, bell swing, door drop, the king's eyes.
    this.move = { value: new THREE.Vector4(0, 0, 0, 0) };
    // How high the furnace burns, and the swing of each gong.
    this.forge = { value: 0 };
    this.gong = { value: new THREE.Vector3(0, 0, 0) };
    this.hallMat = this.material(S.hallVS, S.hallFS, { uMove: this.move, uForge: this.forge, uGong: this.gong });
    this.kit = [];
    this.scaleAt = [SCALE.x, 0, SCALE.z, 0];
    this.light.makeMeshes(this, du);
    // One big triangle that shows a smaller picture at full size.
    this.growM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.growVS, fragmentShader: S.growFS, uniforms: { uPic: { value: this.screen.texture }, uSize: { value: new THREE.Vector4() } }, depthTest: false, depthWrite: false });
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const big = new THREE.Mesh(tri, this.growM);
    big.frustumCulled = false;
    this.growScene = new THREE.Scene();
    this.growScene.add(big);
  }

  // Places the hall; pieces off screen or far away cost less or nothing.
  makeKit(game) {
    for (const k of this.kit) {
      for (const l of k.lods) {
        this.scene.remove(l.mesh);
      }
    }
    this.kit = M.kit(game).map((k) => {
      const m = this.models[k.name];
      const boxes = k.at.map((q) => turned(m, q));
      const lods = m.lods.map((g) => ({ g, n: 0, a: this.dynamic(g, 'aI', 4, Math.max(1, k.at.length)), mesh: this.mesh(g, this.hallMat, 13) }));
      return { ...k, boxes, lods };
    });
  }

  cullKit() {
    for (const k of this.kit) {
      for (const l of k.lods) {
        l.n = 0;
      }
      for (let i = 0; i < k.at.length; i++) {
        const b = k.boxes[i];
        if (this.flags.cull && !this.sees(b[0], b[1], b[2], b[3], b[4], b[5])) {
          continue;
        }
        if (this.walled(b[0], b[2], b[3], b[5])) {
          continue;
        }
        let d = 0;
        if (k.far && this.flags.lod) {
          const x = Math.max(b[0] - this.eye.x, 0, this.eye.x - b[3]);
          const z = Math.max(b[2] - this.eye.z, 0, this.eye.z - b[5]);
          const r = Math.hypot(x, z) * this.lod;
          while (d < k.far.length && r > k.far[d]) {
            d++;
          }
        }
        const l = k.lods[d];
        l.a.array.set(k.at[i], l.n * 4);
        l.n++;
      }
      for (const l of k.lods) {
        this.send(l, 4);
      }
    }
  }

  send(l, size) {
    l.mesh.visible = l.n > 0;
    l.g.instanceCount = l.n;
    if (l.n > 0) {
      l.a.clearUpdateRanges();
      l.a.addUpdateRange(0, l.n * size);
      l.a.needsUpdate = true;
    }
  }

  // Three textures hold every surface coin: place, tilt, light.
  makeCache() {
    const rt = new THREE.WebGLRenderTarget(1280, 1280, {
      count: 3,
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
    });
    rt.textures[2].type = THREE.UnsignedByteType;
    this.cacheRT = rt;
    this.cacheU = { uCA: { value: rt.textures[0] }, uCB: { value: rt.textures[1] }, uCC: { value: rt.textures[2] } };
    this.cacheG = M.instanced(new THREE.PlaneGeometry(2, 2));
    this.cacheG.setIndex([0, 2, 1, 2, 3, 1]);
    this.cacheA = this.dynamic(this.cacheG, 'aTile', 2, TX * TZ);
    const m = this.material(S.cacheVS, S.cacheFS);
    m.depthTest = false;
    m.depthWrite = false;
    const q = new THREE.Mesh(this.cacheG, m);
    q.frustumCulled = false;
    this.cacheScene = new THREE.Scene();
    this.cacheScene.add(q);
    this.stale = new Uint8Array(TX * TZ).fill(1);
  }

  refreshCache() {
    let n = 0;
    const all = this.flags.partial === false;
    const reach = MID_R / this.lod + TILE * CELL * 1.5 + 2;
    for (let t = 0; t < TX * TZ; t++) {
      if (this.stale[t] === 0 && all === false) {
        continue;
      }
      // Coins are only drawn close by; the rest waits until you come near.
      const dx = ((t % TX) + 0.5) * TILE * CELL - HALF_X - this.eye.x;
      const dz = (((t / TX) | 0) + 0.5) * TILE * CELL - HALF_Z - this.eye.z;
      if (all === false && dx * dx + dz * dz > reach * reach) {
        continue;
      }
      this.stale[t] = 0;
      this.cacheA.array[n * 2] = t % TX;
      this.cacheA.array[n * 2 + 1] = (t / TX) | 0;
      n++;
    }
    this.stats.fresh = n * 6400;
    if (n === 0) {
      return;
    }
    this.cacheG.instanceCount = n;
    this.cacheA.addUpdateRange(0, n * 2);
    this.cacheA.needsUpdate = true;
    this.renderer.autoClear = false;
    this.renderer.setRenderTarget(this.cacheRT);
    this.renderer.render(this.cacheScene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.autoClear = true;
  }

  // Draws the coin heap once into a mip-mapped texture at start-up.
  bakeHeap() {
    const rt = new THREE.WebGLRenderTarget(1024, 1024, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      depthBuffer: false,
      anisotropy: 4,
    });
    const s = new THREE.Scene();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material(S.heapVS, S.heapFS));
    q.frustumCulled = false;
    s.add(q);
    this.renderer.setRenderTarget(rt);
    this.renderer.render(s, this.camera);
    this.renderer.setRenderTarget(null);
    return rt.texture;
  }

  attach(game) {
    this.game = game;
    this.texH.image.data = game.gold.h;
    this.texH.needsUpdate = true;
    this.texK.image.data = game.gold.core;
    this.texK.needsUpdate = true;
    this.texB.image.data = game.gold.bed;
    this.texB.needsUpdate = true;
    this.texP.image.data = game.gold.plates;
    this.texP.needsUpdate = true;
    game.gold.coreDirty.fill(0);
    this.makeKit(game);
    for (let t = 0; t < TX * TZ; t++) {
      this.refreshLow(t);
    }
    this.stale.fill(1);
    this.light.fresh.fill(1);
    this.newEnv = true;
    game.gold.dirty.fill(0);
    const s = game.stone;
    this.u.uStone.value.set(s.x, s.y, s.z, game.found ? 0 : 1);
    this.gemU.value.set(s.x, game.found ? -50 : s.y - 0.15, s.z, s.r);
    this.u.uWave.value.set(0, 0, 0);
    this.lootNext = 0;
    this.shown = new Uint8Array(game.treasure.length);
    for (let k = 0; k * 60 < game.treasure.length; k++) {
      this.cullLoot();
    }
    this.forge.value = game.secrets.forge ? 1 : 0;
    this.hot.value = this.forge.value;
    this.gong.value.set(0, 0, 0);
    this.shine(this.forge.value === 1);
    for (let i = 0; i < game.crewN; i++) {
      this.copyDwarf(game, i);
    }
    this.texD.needsUpdate = true;
    this.crewRows.fill(0);
    game.crewDirtyList.length = 0;
    game.crewDirty.fill(0);
    this.move.value.set(0, 0, game.secrets.door ? 1 : 0, game.secrets.king ? 1 : 0);
    this.drake.value.set(game.secrets.dragon ? 1 : 0, 0, 0, 0);
  }

  copyDwarf(g, i) {
    const d = this.texD.image.data;
    for (let c = 0; c < 4; c++) {
      d[i * 8 + c] = g.crewA[i * 4 + c];
      d[i * 8 + 4 + c] = g.crewB[i * 4 + c];
    }
  }

  // Works the firelight out again when the furnace is lit.
  shine(lit) {
    const d = this.texLM.image.data;
    const f = bakeLight(lit ? [...M.braziers, M.FURNACE] : M.braziers);
    for (let i = 0; i < f.length; i++) {
      d[i] = THREE.DataUtils.toHalfFloat(f[i]);
    }
    this.texLM.needsUpdate = true;
    this.light.fresh.fill(1);
    this.newEnv = true;
  }

  hideTreasure(id) {
    this.shown[id] = 0;
  }

  // Averages 2 m blocks for soft shade, and keeps each block's lowest point.
  refreshLow(tile) {
    const h = this.game.gold.h;
    const x0 = (tile % TX) * 4;
    const z0 = ((tile / TX) | 0) * 4;
    for (let j = z0; j < z0 + 4; j++) {
      for (let i = x0; i < x0 + 4; i++) {
        let s = 0;
        let lo = 1e9;
        for (let b = 0; b < 8; b++) {
          const row = (j * 8 + b) * NX + i * 8;
          for (let c = 0; c < 8; c++) {
            const v = h[row + c];
            s += v;
            lo = v < lo ? v : lo;
          }
        }
        this.low[j * LW + i] = s / 64;
        this.lowMin[j * LW + i] = lo;
      }
    }
    this.texHL.needsUpdate = true;
  }

  // True when solid wall hides this box: every line of sight from the
  // eye to it crosses the wall of a side hall beside the arches.
  walled(x0, z0, x1, z1) {
    if (this.flags.hide === false) {
      return false;
    }
    for (const q of SIDES) {
      // Turned so that this side hall always lies towards plus x.
      const e = this.eye.x * q.s - ARCH_X;
      const a = Math.min(x0 * q.s, x1 * q.s) - ARCH_X;
      const b = Math.max(x0 * q.s, x1 * q.s) - ARCH_X;
      if (Math.abs(e) < 3.5 || !((e < 0 && a > 0) || (e > 0 && b < 0))) {
        continue;
      }
      let lo = 1e9;
      let hi = -1e9;
      for (const x of [a, b]) {
        const t = e / (e - x);
        for (const z of [z0, z1]) {
          const c = this.eye.z + (z - this.eye.z) * t;
          lo = Math.min(lo, c);
          hi = Math.max(hi, c);
        }
      }
      let open = false;
      for (let k = -1; k <= 1; k++) {
        const mid = q.z + k * 16;
        open = open || (hi > mid - WING.arch - 0.3 && lo < mid + WING.arch + 0.3);
      }
      if (!open) {
        return true;
      }
    }
    return false;
  }

  // True when a dune stands between the eye and this point for certain.
  behind(x, y, z) {
    const ex = this.eye.x;
    const ey = this.eye.y;
    const ez = this.eye.z;
    const dx = x - ex;
    const dz = z - ez;
    const n = Math.floor(Math.hypot(dx, dz) * 0.6);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const i = ((ex + dx * t + HALF_X) * 0.5) | 0;
      const j = ((ez + dz * t + HALF_Z) * 0.5) | 0;
      if (ey + (y - ey) * t + 0.1 < this.lowMin[j * LW + i]) {
        return true;
      }
    }
    return false;
  }

  // Both far corners of a square must be hidden before it is skipped.
  hidden(x0, y, z0, size) {
    if (this.flags.hide === false) {
      return false;
    }
    const cx = x0 + size / 2;
    const cz = z0 + size / 2;
    const dx = cx - this.eye.x;
    const dz = cz - this.eye.z;
    const d = Math.hypot(dx, dz);
    if (d < size * 1.5 + 2) {
      return false;
    }
    const r = (size * 0.72) / d;
    const gone = this.behind(cx - dz * r, y, cz + dx * r) && this.behind(cx + dz * r, y, cz - dx * r) && this.behind(cx, y, cz);
    this.stats.hidden += gone ? 1 : 0;
    return gone;
  }

  // Sends only the 8 m squares that changed, straight from the big array.
  uploadGold() {
    const gold = this.game.gold;
    const gl = this.gl;
    let sent = 0;
    if (this.flags.partial === false) {
      for (let t = 0; t < TX * TZ; t++) {
        if (gold.dirty[t] === 1) {
          gold.dirty[t] = 0;
          this.stale[t] = 1;
          this.light.stale(t);
          gold.bound(t);
          this.refreshLow(t);
        }
      }
      this.texH.needsUpdate = true;
      this.stats.upload = NX * NZ * 4;
      return;
    }
    this.uploadCore();
    const tex = this.renderer.properties.get(this.texH).__webglTexture;
    if (tex === undefined) {
      return;
    }
    this.sendTurn = (this.sendTurn + 1) & 7;
    for (let t = 0; t < TX * TZ; t++) {
      if (gold.dirty[t] === 0) {
        continue;
      }
      // Far heaps take turns, since nobody sees them change at once.
      if ((t & 7) !== this.sendTurn && this.sentOnce) {
        const dx = ((t % TX) + 0.5) * TILE * CELL - HALF_X - this.eye.x;
        const dz = (((t / TX) | 0) + 0.5) * TILE * CELL - HALF_Z - this.eye.z;
        if (dx * dx + dz * dz > 900) {
          continue;
        }
      }
      if (sent === 0) {
        this.renderer.state.activeTexture(gl.TEXTURE0);
        this.renderer.state.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, NX);
      }
      gold.dirty[t] = 0;
      this.stale[t] = 1;
      this.light.stale(t);
      gold.bound(t);
      this.refreshLow(t);
      const x = (t % TX) * TILE;
      const z = ((t / TX) | 0) * TILE;
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, z, TILE, TILE, gl.RED, gl.FLOAT, gold.h, z * NX + x);
      sent++;
    }
    if (sent > 0) {
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      this.renderer.state.unbindTexture();
    }
    this.sentOnce = true;
    this.stats.upload = sent * TILE * TILE * 4;
  }

  // Copies one rectangle of a big array into its texture.
  patch(texture, x, y, w, h, format, array, row, at) {
    const gl = this.gl;
    const tex = this.renderer.properties.get(texture).__webglTexture;
    if (tex === undefined) {
      return false;
    }
    this.renderer.state.activeTexture(gl.TEXTURE0);
    this.renderer.state.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, row);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, format, gl.FLOAT, array, at);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    this.renderer.state.unbindTexture();
    return true;
  }

  uploadCore() {
    const g = this.game.gold;
    if (g.plateDirty && this.patch(this.texP, 0, 0, PX, PZ, this.gl.RGBA, g.plates, 0, 0)) {
      g.plateDirty = false;
    }
    for (let t = 0; t < TX * TZ; t++) {
      if (g.coreDirty[t] === 0) {
        continue;
      }
      const x = (t % TX) * TILE;
      const z = ((t / TX) | 0) * TILE;
      if (this.patch(this.texK, x, z, TILE, TILE, this.gl.RED, g.core, NX, z * NX + x)) {
        g.coreDirty[t] = 0;
        this.stale[t] = 1;
      }
    }
  }

  uploadCrew() {
    const g = this.game;
    const list = g.crewDirtyList;
    for (let k = 0; k < list.length; k++) {
      const i = list[k];
      g.crewDirty[i] = 0;
      this.copyDwarf(g, i);
      this.crewRows[i >> 6] = 1;
    }
    if (list.length > 0) {
      list.length = 0;
      for (let y = 0; y < CREW_ROWS; y++) {
        if (this.crewRows[y] === 1 && this.patch(this.texD, 0, y, 128, 1, this.gl.RGBA, this.texD.image.data, 0, y * 512)) {
          this.crewRows[y] = 0;
        }
      }
    }
    this.cullCrew(g);
  }

  // Files each visible dwarf under one of three levels of detail.
  cullCrew(g) {
    const A = g.crewA;
    const B = g.crewB;
    const L = this.crew;
    const now = this.u.uTime.value;
    const near = DWARF_FAR[0] * this.crewReach[0];
    const mid = Math.max(near, DWARF_FAR[1] * this.crewReach[1]);
    const ex = this.eye.x;
    const ez = this.eye.z;
    for (let l = 0; l < 3; l++) {
      L[l].n = 0;
    }
    for (let i = 0; i < g.crewN; i++) {
      const o = i * 4;
      let k = (now - B[o]) / (B[o + 1] - B[o]);
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      let x = A[o] + (A[o + 2] - A[o]) * k;
      let z = A[o + 1] + (A[o + 3] - A[o + 1]) * k;
      const air = g.airborne.length > 0 ? g.airborne.find((q) => q.i === i) : undefined;
      if (air) {
        x = air.x;
        z = air.z;
      }
      const s = B[o + 3];
      if (this.crowd === 0 && !air && (x - ex) * (x - ex) + (z - ez) * (z - ez) > NEAR_CROWD) {
        continue;
      }
      if (this.flags.cull) {
        const y = air ? air.y - 1 : g.ground(x, z);
        if (!this.sees(x - s, y - 0.2, z - s, x + s, y + 1.6 * s, z + s)) {
          continue;
        }
        if (this.walled(x - s, z - s, x + s, z + s) || (this.flags.hide && this.behind(x, y + 1.6 * s, z))) {
          continue;
        }
      }
      const d = (((x - ex) * (x - ex) + (z - ez) * (z - ez)) * this.lod * this.lod) / (s * s);
      const l = L[this.flags.lod === false || d < near ? 0 : d < mid ? 1 : 2];
      l.a.array[l.n] = i;
      l.n++;
    }
    for (let l = 0; l < 3; l++) {
      this.send(L[l], 1);
    }
    // In a crowd the detailed circle shrinks until it fits the budget.
    for (let l = 0; l < 2; l++) {
      const r = this.crewReach[l];
      const over = L[l].n / DWARF_MAX[l];
      this.crewReach[l] = over > 1 ? r * Math.max(0.6, 1 / over) : over < 0.8 ? Math.min(1, r * 1.04) : r;
    }
    this.stats.dwarves = L[0].n + L[1].n + L[2].n;
  }

  // Launches one coin. After this call the processor never touches it.
  toss(x, y, z, vx, vy, vz, life, kind, tx = 0, ty = 0, tz = 0, delay = 0) {
    if (this.bits < 1 && Math.random() > this.bits) {
      return;
    }
    const i = this.flyNext;
    const t = this.u.uTime.value + delay;
    const f = this.flyFrom.array;
    const v = this.flyVel.array;
    const o = this.flyTo.array;
    f[i * 4] = x;
    f[i * 4 + 1] = y;
    f[i * 4 + 2] = z;
    f[i * 4 + 3] = t;
    v[i * 4] = vx;
    v[i * 4 + 1] = vy;
    v[i * 4 + 2] = vz;
    v[i * 4 + 3] = life;
    o[i * 4] = tx;
    o[i * 4 + 1] = ty;
    o[i * 4 + 2] = tz;
    o[i * 4 + 3] = kind + Math.random() * 0.98;
    if (this.flyDirtyN === 0) {
      this.flyDirtyA = i;
    }
    this.flyDirtyN++;
    this.flyEnd = Math.max(this.flyEnd, t + life);
    this.flyNext = (i + 1) % FLY;
  }

  uploadFly() {
    this.fly.visible = this.u.uTime.value < this.flyEnd;
    const n = Math.min(this.flyDirtyN, FLY);
    if (n === 0) {
      return;
    }
    const a = this.flyDirtyA;
    const first = Math.min(n, FLY - a);
    for (const b of [this.flyFrom, this.flyVel, this.flyTo]) {
      b.addUpdateRange(a * 4, first * 4);
      if (n > first) {
        b.addUpdateRange(0, (n - first) * 4);
      }
      b.needsUpdate = true;
    }
    this.flyDirtyN = 0;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    this.camera.aspect = w / h;
    this.setWide(0);
    this.applyScale();
  }

  // Opens the view a little in a gold rush or a great blow.
  setWide(more) {
    this.camera.fov = this.baseFov + (this.w < this.h ? 12 : 0) + more;
    this.camera.updateProjectionMatrix();
  }

  makeScreen() {
    this.screen?.dispose();
    const flat = { generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, stencilBuffer: false, resolveDepthBuffer: false };
    this.screen = new THREE.WebGLRenderTarget(8, 8, { ...flat, samples: this.samples });
    if (this.growM) {
      this.growM.uniforms.uPic.value = this.screen.texture;
    }
    this.resized = true;
  }

  // Everything the graphics settings can change, all at once.
  setQuality(q) {
    this.lod = q.lod;
    this.bits = q.bits;
    this.crowd = q.crowd;
    this.u.uLod.value = q.lod;
    this.least = q.least;
    this.scale = Math.min(q.most, Math.max(q.least, this.scale));
    this.most = q.most;
    if (q.samples !== this.samples) {
      this.samples = q.samples;
      this.makeScreen();
    }
    if (q.shadows !== this.defs.SHADOWS || q.shafts !== this.defs.SHAFTS) {
      this.reshade({ SHADOWS: q.shadows, SHAFTS: q.shafts });
    } else {
      this.shadeNo++;
    }
    this.resized = true;
  }

  // Builds the new shaders on the side, so the game never stands still.
  async reshade(defs) {
    this.shadeNo++;
    const no = this.shadeNo;
    const spare = [];
    if (this.ready) {
      const side = new THREE.Scene();
      for (const m of this.mats) {
        if (/SHADOWS|SHAFTS/.test(m.vertexShader + m.fragmentShader)) {
          const copy = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, defines: { ...m.defines, ...defs }, uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader });
          spare.push(copy);
          side.add(new THREE.Mesh(this.growScene.children[0].geometry, copy));
        }
      }
      await this.renderer.compileAsync(side, this.camera);
    }
    // Only the last choice counts if there were several.
    if (no === this.shadeNo) {
      Object.assign(this.defs, defs);
      for (const m of this.mats) {
        Object.assign(m.defines, defs);
        m.needsUpdate = true;
      }
    }
    // The spares go once the real ones have taken over their programs.
    setTimeout(() => spare.forEach((m) => m.dispose()), 2000);
  }

  // The new size waits for the next drawn frame.
  applyScale() {
    this.resized = true;
    this.gpuFive = [];
  }

  sizeNow() {
    if (!this.resized) {
      return;
    }
    this.resized = false;
    const base = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.floor(this.w * base);
    const h = Math.floor(this.h * base);
    const el = this.renderer.domElement;
    if (el.width !== w || el.height !== h) {
      this.renderer.setPixelRatio(base);
      this.renderer.setSize(this.w, this.h, false);
    }
    this.screen.setSize(Math.round(w * this.scale), Math.round(h * this.scale));
  }

  // Draws the scene, then brings the smoothed picture to the canvas.
  draw() {
    this.renderer.setRenderTarget(this.screen);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    const gl = this.gl;
    const w = this.screen.width;
    const h = this.screen.height;
    if (w !== gl.drawingBufferWidth || h !== gl.drawingBufferHeight) {
      this.growM.uniforms.uSize.value.set(w, h, w / gl.drawingBufferWidth, h / gl.drawingBufferHeight);
      this.renderer.autoClear = false;
      this.renderer.render(this.growScene, this.camera);
      this.renderer.autoClear = true;
      return;
    }
    const from = this.renderer.properties.get(this.screen).__webglFramebuffer;
    this.renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    this.renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    this.renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  }

  setCamera(x, y, z, yaw, pitch, roll) {
    this.eye.set(x, y, z);
    this.camM.makeRotationFromEuler(this.euler.set(pitch, yaw, roll, 'YXZ'));
    this.uTool.uCamR.value.setFromMatrix4(this.camM);
    this.camM.setPosition(x, y, z);
    this.tmp.copy(this.camM).invert();
    this.vp.multiplyMatrices(this.camera.projectionMatrix, this.tmp);
    this.setPlanes();
  }

  setPlanes() {
    const e = this.vp.elements;
    const p = this.planes;
    for (let i = 0; i < 3; i++) {
      for (let c = 0; c < 4; c++) {
        p[i * 8 + c] = e[c * 4 + 3] + e[c * 4 + i];
        p[i * 8 + 4 + c] = e[c * 4 + 3] - e[c * 4 + i];
      }
    }
  }

  sees(x0, y0, z0, x1, y1, z1) {
    const p = this.planes;
    for (let i = 0; i < 24; i += 4) {
      const a = p[i];
      const b = p[i + 1];
      const c = p[i + 2];
      const d = a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + p[i + 3];
      if (d < 0) {
        return false;
      }
    }
    return true;
  }

  cullTiles() {
    const gold = this.game.gold;
    const L = this.lods;
    for (let i = 0; i < 4; i++) {
      L[i].n = 0;
    }
    for (let t = 0; t < TX * TZ; t++) {
      const x = (t % TX) * TILE_M - HALF_X;
      const z = ((t / TX) | 0) * TILE_M - HALF_Z;
      if (gold.tileMax[t] < 0.02) {
        continue;
      }
      if (this.flags.cull && !this.sees(x, gold.tileMin[t] - 0.7, z, x + TILE_M, gold.tileMax[t], z + TILE_M)) {
        continue;
      }
      if (this.walled(x, z, x + TILE_M, z + TILE_M) || this.hidden(x, gold.tileMax[t], z, TILE_M)) {
        continue;
      }
      const dx = Math.max(x - this.eye.x, 0, this.eye.x - x - TILE_M);
      const dz = Math.max(z - this.eye.z, 0, this.eye.z - z - TILE_M);
      const d = Math.hypot(dx, dz);
      const l = this.flags.lod === false ? 0 : d < 14 ? 0 : d < 34 ? 1 : d < 70 ? 2 : 3;
      const b = L[l];
      b.a.array[b.n * 2] = x;
      b.a.array[b.n * 2 + 1] = z;
      b.n++;
    }
    for (let i = 0; i < 4; i++) {
      this.commit(L[i].g, L[i].a, L[i].mesh, L[i].n);
    }
  }

  commit(geo, attr, mesh, n) {
    mesh.visible = n > 0;
    geo.instanceCount = n;
    if (n > 0) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, n * 2);
      attr.needsUpdate = true;
    }
  }

  cullPatches() {
    const gold = this.game.gold;
    const ex = this.eye.x;
    const ez = this.eye.z;
    const R = this.rings;
    const far = MID_R / this.lod;
    for (let k = 0; k < 4; k++) {
      R[k].n = 0;
    }
    const i0 = Math.max(-HALF_X / PATCH, Math.floor((ex - far) / PATCH));
    const i1 = Math.min(HALF_X / PATCH - 1, Math.floor((ex + far) / PATCH));
    const j0 = Math.max(-HALF_Z / PATCH, Math.floor((ez - far) / PATCH));
    const j1 = Math.min(HALF_Z / PATCH - 1, Math.floor((ez + far) / PATCH));
    for (let j = j0; j <= j1; j++) {
      const z = j * PATCH;
      const dz = Math.max(z - ez, 0, ez - z - PATCH);
      for (let i = i0; i <= i1; i++) {
        const x = i * PATCH;
        const dx = Math.max(x - ex, 0, ex - x - PATCH);
        const d2 = dx * dx + dz * dz;
        if (d2 > far * far) {
          continue;
        }
        if (this.flags.lod && d2 * this.lod * this.lod < R[1].reach) {
          for (let k = 0; k < 4; k++) {
            this.addPatch(x + (k & 1), z + (k >> 1), 1, 0, 1);
          }
        } else if (this.flags.lod) {
          this.addPatch(x, z, 2, 2, 3);
        } else {
          for (let k = 0; k < 4; k++) {
            this.addPatch(x + (k & 1), z + (k >> 1), 1, 0, 0);
          }
        }
      }
    }
    let coins = 0;
    for (let k = 0; k < 4; k++) {
      this.commit(R[k].g, R[k].a, R[k].mesh, R[k].n);
      coins += R[k].n * R[k].g.userData.coins;
    }
    this.stats.coins = coins;
  }

  // True when no coin at all lies on this square.
  empty(x, z, size) {
    const g = this.game.gold;
    const i0 = Math.max(0, Math.floor((x + HALF_X) / CELL) - 1);
    const j0 = Math.max(0, Math.floor((z + HALF_Z) / CELL) - 1);
    const n = Math.round(size / CELL) + 2;
    for (let j = j0; j < Math.min(NZ, j0 + n); j++) {
      for (let i = i0; i < Math.min(NX, i0 + n); i++) {
        if (g.h[j * NX + i] - g.bed[j * NX + i] > 0.05) {
          return false;
        }
      }
    }
    return true;
  }

  // Tests one square and files it under the right level of detail.
  addPatch(x, z, size, near, far) {
    const h = this.game.gold.at(x + size / 2, z + size / 2);
    const slack = size * 0.75 + 0.2;
    if (this.flags.cull && !this.sees(x, h - slack, z, x + size, h + slack, z + size)) {
      return;
    }
    if ((h < 0.4 && this.empty(x, z, size)) || this.walled(x, z, x + size, z + size) || this.hidden(x, h + slack, z, size)) {
      return;
    }
    const dx = Math.max(x - this.eye.x, 0, this.eye.x - x - size);
    const dz = Math.max(z - this.eye.z, 0, this.eye.z - z - size);
    const q = this.rings[(dx * dx + dz * dz) * this.lod * this.lod < this.rings[near].reach ? near : far];
    if (q.n >= MAX_PATCH) {
      return;
    }
    q.a.array[q.n * 2] = x;
    q.a.array[q.n * 2 + 1] = z;
    q.n++;
  }

  // Buried treasure is skipped here, so it costs the card nothing.
  cullLoot() {
    const g = this.game;
    const T = g.treasure;
    for (let k = 0; k < 60; k++) {
      const i = this.lootNext;
      this.lootNext = (i + 1) % T.length;
      const t = T[i];
      this.shown[i] = t.taken === false && g.gold.at(t.x, t.z) < t.y + t.size * 1.4 ? 1 : 0;
    }
    for (const t of this.loot) {
      for (const l of t) {
        l.n = 0;
      }
    }
    for (let i = 0; i < T.length; i++) {
      if (this.shown[i] === 0) {
        continue;
      }
      const t = T[i];
      const s = t.size * 1.2;
      const lift = t.type === KEG ? 0.34 : t.type > 7 ? 0 : t.size * 0.1;
      const y = Math.min(t.y, g.ground(t.x, t.z) + lift);
      const dx = t.x - this.eye.x;
      const dz = t.z - this.eye.z;
      const d = dx * dx + dz * dz;
      if (d > 3900 || !this.sees(t.x - s, y - s, t.z - s, t.x + s, y + s, t.z + s)) {
        continue;
      }
      if (this.flags.hide && d > 30 && this.behind(t.x, y + s, t.z)) {
        continue;
      }
      if (this.walled(t.x - s, t.z - s, t.x + s, t.z + s)) {
        continue;
      }
      const duck = t.type === KEG;
      this.addLoot(duck ? 12 : t.type, duck ? DUCK : t.type, t.x, y, t.z, t.seed, d);
    }
    const ducks = g.secrets.duck === 1;
    for (const k of g.kegs) {
      if (ducks) {
        this.addLoot(k.small ? 14 : 13, DUCK, k.x, k.y, k.z, heading(k.vx, k.vz), 0);
      } else {
        this.addLoot(k.small ? 11 : 10, KEG, k.x, k.y, k.z, 0.4, 0);
      }
    }
    this.addPet(g);
    for (const t of this.loot) {
      for (const l of t) {
        this.send(l, 4);
      }
    }
  }

  // The chest: asleep in its corner, or hopping along after you.
  addPet(g) {
    const q = g.pet;
    const up = g.secrets.mimic ? Math.abs(Math.sin(q.hop * 3.1416)) * 0.45 : 0;
    const y = q.y + 0.56 + up;
    const d = (q.x - this.eye.x) ** 2 + (q.z - this.eye.z) ** 2;
    if (this.sees(q.x - 1, y - 1, q.z - 1, q.x + 1, y + 1, q.z + 1)) {
      this.addLoot(g.secrets.mimic ? 16 : 15, PET, q.x, y, q.z, heading(Math.sin(q.turn), Math.cos(q.turn)), d);
    }
  }

  // kind: how the painter moves it. model: which mesh it is.
  addLoot(kind, model, x, y, z, seed, d) {
    const t = this.loot[model];
    const l = t[t.length > 1 && d > LOOT_FAR && this.flags.lod ? 1 : 0];
    if (l.n * 4 >= l.a.array.length) {
      return;
    }
    const o = l.n * 4;
    l.a.array[o] = x;
    l.a.array[o + 1] = y;
    l.a.array[o + 2] = z;
    l.a.array[o + 3] = kind + seed * 0.98;
    l.n++;
  }

  // The sleeper is drawn only once part of him sticks out.
  checkDragon() {
    const g = this.game;
    const f = g.fire;
    const D = DRAGON;
    this.drakeM.visible = f !== null && Math.abs(f.z + f.way * (f.t * 16 - 16)) < 56;
    if (f) {
      const go = f.t * 16 - 16;
      this.flyAt.value.set(Math.sin(f.t * 1.4) * 1.2, 14.4 + Math.max(0, f.t - 3) ** 2 * 5, f.z + f.way * go);
      this.flyWay.value.z = f.way;
    }
    this.dragon.visible = f === null
      && BONES.some((b) => g.gold.at(D.x + b[0], D.z + b[2]) < D.y + b[1])
      && this.sees(D.x - 5, D.y - 1.5, D.z - 24, D.x + 14, D.y + 5.4, D.z + 6);
  }

  // Shows the soft spot of the plate you are looking at.
  // True once the mark has been out of clear view for a moment.
  lostSpot(g, s) {
    const e = this.vp.elements;
    const y = g.gold.at(s.x, s.z);
    const w = e[3] * s.x + e[7] * y + e[11] * s.z + e[15];
    const sx = (e[0] * s.x + e[4] * y + e[8] * s.z + e[12]) / w;
    const sy = (e[1] * s.x + e[5] * y + e[9] * s.z + e[13]) / w;
    if (w > 0.3 && Math.abs(sx) < 0.7 && sy > -0.5 && sy < 0.85) {
      this.spotLost = g.time;
    }
    return g.time - (this.spotLost || 0) > 0.4;
  }

  aimSpot(g) {
    const s = g.spot;
    const a = g.aim;
    const p = a.hit ? g.plateAt(a.x, a.z) : -1;
    if (p >= 0 && (p !== s.p || this.lostSpot(g, s))) {
      g.moveSpot(p);
      this.spotLost = g.time;
    }
    this.spot.value.set(s.x, g.gold.at(s.x, s.z), s.z, p >= 0 && !g.locked(p) ? 1 : 0);
    this.tossed.value.forEach((q, n) => {
      const k = g.airborne[n];
      q.set(k ? k.x : 0, k ? k.y : 0, k ? k.z : 0, k ? k.i : -1);
    });
    this.pace.value = alePace(g.lvl.ale);
    this.you.value.set(g.p.x, g.p.y, g.p.z);
    const horn = g.time < g.partyEnd ? 2.1 : g.time < Math.max(g.hornEnd, g.noonEnd) ? 1 : 0;
    this.horn.value += (horn - this.horn.value) * 0.08;
  }

  readTimers() {
    const gl = this.gl;
    while (this.queries.length > 0) {
      const q = this.queries[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
        return;
      }
      this.queries.shift();
      if (!gl.getParameter(this.timer.GPU_DISJOINT_EXT)) {
        const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        // The middle of the last five, so one slow start does not count.
        this.gpuFive.push(ms);
        this.gpuFive = this.gpuFive.slice(-5);
        this.gpuMs = this.gpuFive.length < 3 ? 0 : this.gpuFive.slice().sort((a, b) => a - b)[this.gpuFive.length >> 1];
        this.gpuLast = ms;
      }
      gl.deleteQuery(q);
    }
  }

  render(time) {
    this.sizeNow();
    this.u.uTime.value = time;
    this.aimSpot(this.game);
    this.uploadGold();
    this.stats.hidden = 0;
    this.uploadCrew();
    this.uploadFly();
    this.cullKit();
    this.checkDragon();
    this.cullTiles();
    this.cullPatches();
    this.cullLoot();
    let q = null;
    if (this.timer) {
      // Asked seldom: every question makes the card wait a little.
      this.frame = (this.frame + 1) % 24;
      if (this.frame === 0) {
        this.readTimers();
      }
      if (this.frame === 1 && this.queries.length < 2) {
        q = this.gl.createQuery();
        this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT, q);
      }
    }
    this.renderer.info.reset();
    this.refreshCache();
    this.light.update(this.game, time);
    if (this.newEnv) {
      this.newEnv = false;
      this.mirror();
    }
    this.draw();
    if (q) {
      this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);
      this.queries.push(q);
    }
    this.stats.calls = this.renderer.info.render.calls;
    this.stats.tris = this.renderer.info.render.triangles;
  }

  // Six small views from the middle of the hall, once per hall.
  mirror() {
    const eye = this.eye.clone();
    const vp = this.vp.clone();
    const c = new THREE.PerspectiveCamera(-90, 1, 0.1, 240);
    const shown = [this.tool, this.fly, this.gem, ...this.rings.map((q) => q.mesh), ...this.crew.map((q) => q.mesh), ...this.loot.flat().map((q) => q.mesh)];
    const was = shown.map((m) => m.visible);
    shown.forEach((m) => { m.visible = false; });
    this.light.capture((target, face, w) => {
      c.position.set(0, 13.5, 12);
      c.up.set(w[3], w[4], w[5]);
      c.lookAt(w[0], 13.5 + w[1], 12 + w[2]);
      c.updateMatrixWorld();
      this.eye.copy(c.position);
      this.tmp.copy(c.matrixWorld).invert();
      this.vp.multiplyMatrices(c.projectionMatrix, this.tmp);
      this.setPlanes();
      this.cullKit();
      this.cullTiles();
      this.renderer.setRenderTarget(target, face);
      this.renderer.render(this.scene, this.camera);
      this.renderer.setRenderTarget(null);
    });
    shown.forEach((m, i) => { m.visible = was[i]; });
    this.eye.copy(eye);
    this.vp.copy(vp);
    this.setPlanes();
    this.cullKit();
    this.cullTiles();
  }

  // Builds every shader before play, so the first swing never stalls.
  warm() {
    for (const m of this.scene.children) {
      m.visible = true;
    }
    this.renderer.setRenderTarget(this.screen);
    this.renderer.compile(this.scene, this.camera);
    // Drivers finish a shader on its first draw, so draw it all once.
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.ready = true;
  }
}

// A direction as a share of a full turn, 0 to 1.
function heading(x, z) {
  return (Math.atan2(x, z) / 6.2832 + 1) % 1 / 0.98 % 1;
}

// Bounds of a kit piece after it is turned and placed.
function turned(m, q) {
  const c = Math.cos(q[3]);
  const s = Math.sin(q[3]);
  const b = [1e9, m.lo[1] + q[1], 1e9, -1e9, m.hi[1] + q[1], -1e9];
  for (const x of [m.lo[0], m.hi[0]]) {
    for (const z of [m.lo[2], m.hi[2]]) {
      const u = c * x + s * z + q[0];
      const v = c * z - s * x + q[2];
      b[0] = Math.min(b[0], u);
      b[2] = Math.min(b[2], v);
      b[3] = Math.max(b[3], u);
      b[5] = Math.max(b[5], v);
    }
  }
  return b;
}
