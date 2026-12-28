// Turns Blender's raw triangles into small, cache-friendly game meshes.
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const DIR = 'blender/out';
const OUT = 'public/models.bin';
// Detail levels as shares of the full triangle count.
const LEVELS = {
  king: [1, 0.3],
  guard: [0.75, 0.24, 0.07],
  dwarf: [0.62, 0.17, 0.045],
  pillar: [1, 0.3],
  bay: [1, 0.35],
  arcade: [1, 0.35],
  mimic: [0.8, 0.25],
  duck: [0.7, 0.2],
  loot0: [0.7, 0.2],
  loot1: [0.6, 0.18],
  loot3: [0.7, 0.2],
  loot4: [0.8, 0.25],
  loot5: [1, 0.35],
  loot6: [1, 0.35],
  loot7: [0.8, 0.25],
  idol: [0.7, 0.2],
  dragon: [0.75, 0.25],
  drake: [0.6],
};
const BIG = new Set(['king', 'pillar', 'bay', 'gate', 'throne', 'bridge', 'floor', 'guard', 'post', 'door', 'scale', 'bell', 'arrow', 'arcade', 'wing', 'forge', 'well', 'gongs']);
const MID = new Set(['dragon', 'drake']);
// The keg is coloured with the treasure paints.
const PAINT = { keg: { 0: 4, 1: 3, 2: 1, 4: 6 } };

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

function weld(raw) {
  const n = raw.length / 9;
  const map = new Map();
  const index = new Uint32Array(n);
  const v = [];
  for (let i = 0; i < n; i++) {
    const r = raw.subarray(i * 9, i * 9 + 9);
    const k = [
      Math.round(r[0] * 5000), Math.round(r[1] * 5000), Math.round(r[2] * 5000),
      Math.round(r[3] * 60), Math.round(r[4] * 60), Math.round(r[5] * 60),
      r[6], r[7],
    ].join();
    let j = map.get(k);
    if (j === undefined) {
      j = v.length / 9;
      map.set(k, j);
      v.push(...r);
    }
    index[i] = j;
  }
  return { v: new Float32Array(v), index };
}

function reduce(m, share, name) {
  const count = m.v.length / 9;
  const pos = new Float32Array(count * 3);
  const att = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    pos.set(m.v.subarray(i * 9, i * 9 + 3), i * 3);
    att.set(m.v.subarray(i * 9 + 3, i * 9 + 9), i * 6);
  }
  if (share >= 1) {
    return m.index;
  }
  const want = Math.floor((m.index.length * share) / 3) * 3;
  // Materials and limbs weigh a lot, so colours never bleed.
  const w = [0.12, 0.12, 0.12, 0.6, 2, 0.1];
  const [idx, err] = MeshoptSimplifier.simplifyWithAttributes(m.index, pos, 3, att, 6, w, null, want, 0.2, ['Permissive', 'Prune']);
  if (idx.length > want * 1.5) {
    console.log('  ', name, share, 'stopped at', idx.length / 3, 'of', want / 3, err.toFixed(3));
  }
  return idx;
}

const head = {};
const parts = [];
let at = 0;
function put(a) {
  const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength);
  const start = at;
  parts.push(b);
  at += b.length;
  const pad = (4 - (at % 4)) % 4;
  parts.push(Buffer.alloc(pad));
  at += pad;
  return start;
}

let total = 0;
for (const f of fs.readdirSync(DIR).filter((q) => q.endsWith('.f32')).sort()) {
  const name = f.slice(0, -4);
  const b = fs.readFileSync(path.join(DIR, f));
  const m = weld(new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4));
  const unit = BIG.has(name) ? 400 : MID.has(name) ? 1000 : 16000;
  head[name] = { unit, lods: [] };
  for (const share of LEVELS[name] || [1]) {
    const idx = Uint32Array.from(reduce(m, share, name));
    const [remap, used] = MeshoptEncoder.reorderMesh(idx, true, false);
    const pos = new Int16Array(used * 4);
    const nor = new Int8Array(used * 4);
    const lo = [1e9, 1e9, 1e9];
    const hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < remap.length; i++) {
      const j = remap[i];
      if (j === 0xffffffff) {
        continue;
      }
      const r = m.v.subarray(i * 9, i * 9 + 9);
      for (let c = 0; c < 3; c++) {
        pos[j * 4 + c] = Math.round(r[c] * unit);
        nor[j * 4 + c] = Math.round(Math.max(-1, Math.min(1, r[3 + c])) * 127);
        lo[c] = Math.min(lo[c], r[c]);
        hi[c] = Math.max(hi[c], r[c]);
      }
      // Baked shade rides along in the spare slot; material and limb share one.
      pos[j * 4 + 3] = Math.round(Math.min(1, r[8]) * 32767);
      const paint = PAINT[name] ? PAINT[name][r[6]] : r[6];
      nor[j * 4 + 3] = paint + r[7] * 16;
    }
    const small = used < 65536 ? Uint16Array.from(idx) : idx;
    head[name].lods.push({ v: used, i: idx.length, p: put(pos), n: put(nor), x: put(small), w: used < 65536 ? 2 : 4 });
    head[name].lo = head[name].lo || lo.map((q) => +q.toFixed(3));
    head[name].hi = head[name].hi || hi.map((q) => +q.toFixed(3));
  }
  total += head[name].lods[0].i / 3;
  console.log(name.padEnd(8), head[name].lods.map((l) => `${l.i / 3} tris ${l.v} pts`).join(' | '));
}
const json = Buffer.from(JSON.stringify(head));
const pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
const len = Buffer.alloc(4);
len.writeUInt32LE(json.length + pad.length);
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([len, json, pad, ...parts]));
console.log('models', Object.keys(head).length, 'full detail', total, 'triangles', (fs.statSync(OUT).size / 1024).toFixed(0), 'KB');
