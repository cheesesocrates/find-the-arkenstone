import * as THREE from 'three';
import { ARROW_TURN, BELL, DOOR, SCALE, WELL, arches, bays, guards, pillars, posts } from './world.js';

export const braziers = [];
for (const p of pillars) {
  braziers.push({ x: p.x - Math.sign(p.x) * 4.6, z: p.z, a: 0.85 });
}
for (const [x, z] of posts) {
  braziers.push({ x, z, a: Math.abs(x) < 20 || Math.abs(x) > 40 ? 1 : 0.7 });
}
// The furnace shines like three fires once it is lit.
export const FURNACE = { x: 53, z: 24, a: 2.4 };

// Where every piece of the hall stands, and how far each detail reaches.
export function kit(game) {
  const PI = Math.PI;
  const a = game.arrow;
  return [
    { name: 'king', at: [[0, 0, 0, 0]], far: [34] },
    { name: 'bridge', at: [[0, 0, 0, 0]] },
    { name: 'bell', at: [[BELL.x, BELL.y, BELL.z, 0]] },
    { name: 'scale', at: [[SCALE.x, 0, SCALE.z, 0]] },
    { name: 'arrow', at: game.secrets.arrow ? [] : [[a.x, a.y, a.z, ARROW_TURN]] },
    { name: 'guard', at: guards.map((g) => [g.x, 4.1, g.z, (-g.s * PI) / 2]), far: [10, 28] },
    { name: 'pillar', at: pillars.map((p) => [p.x, 0, p.z, p.x > 0 ? PI : 0]), far: [17] },
    { name: 'post', at: posts.map((p) => [p[0], 0, p[1], 0]) },
    { name: 'door', at: [[DOOR.x, DOOR.y, DOOR.z, 0]] },
    { name: 'bay', at: bays.map((b) => [0, 0, b.z, b.s > 0 ? 0 : PI]), far: [19] },
    { name: 'arcade', at: arches.map((b) => [0, 0, b.z, b.s > 0 ? 0 : PI]), far: [19] },
    { name: 'forge', at: [[0, 0, 24, 0]] },
    { name: 'gongs', at: [[0, 0, -24, PI]] },
    { name: 'well', at: [[WELL.x, 0, WELL.z, 0]] },
    { name: 'wing', at: [[0, 0, 24, 0], [0, 0, -24, PI]] },
    { name: 'throne', at: [[0, 0, 0, 0]] },
    { name: 'gate', at: [[0, 0, 0, 0]] },
    { name: 'floor', at: [[0, 0, 0, 0]] },
  ];
}

export function terrainGeo(n) {
  const s = 32 / n;
  const v = [];
  const idx = [];
  const row = n + 1;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      v.push(i * s, j * s, 0, 0);
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * row + i;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const edge = [];
  for (let i = 0; i < n; i++) {
    edge.push([i, 0]);
  }
  for (let j = 0; j < n; j++) {
    edge.push([n, j]);
  }
  for (let i = n; i > 0; i--) {
    edge.push([i, n]);
  }
  for (let j = n; j > 0; j--) {
    edge.push([0, j]);
  }
  const base = v.length / 4;
  for (const e of edge) {
    v.push(e[0] * s, e[1] * s, 1, 0);
  }
  for (let k = 0; k < edge.length; k++) {
    const m = (k + 1) % edge.length;
    const a = edge[k][1] * row + edge[k][0];
    const b = edge[m][1] * row + edge[m][0];
    idx.push(a, b, base + k, b, base + m, base + k);
  }
  return raw({ aGrid: [new Uint8Array(v), 4, false] }, idx);
}

function raw(attrs, idx) {
  const g = new THREE.InstancedBufferGeometry();
  for (const k in attrs) {
    g.setAttribute(k, new THREE.BufferAttribute(...attrs[k]));
  }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return g;
}

function coinShape(sides, rim) {
  const v = [];
  const idx = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    v.push([Math.cos(a), 0.5, Math.sin(a), 0]);
  }
  for (let i = 1; i < sides - 1; i++) {
    idx.push(0, i + 1, i);
  }
  if (rim) {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      v.push([Math.cos(a), 0.5, Math.sin(a), 1], [Math.cos(a), -0.5, Math.sin(a), 1]);
    }
    for (let i = 0; i < sides; i++) {
      const a = sides + i * 2;
      const b = sides + ((i + 1) % sides) * 2;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { v, idx };
}

// A patch of coins welded into one mesh, so one instance draws hundreds.
export function patchGeo(sides, rim, thin, wide) {
  const pos = [];
  const cell = [];
  const idx = [];
  let n = 0;
  let coins = 0;
  for (let j = 0; j < wide; j++) {
    for (let i = 0; i < wide; i++) {
      if ((thin > 0 && ((i + j) & 1) === 1) || (thin > 1 && (i & 1) === 1)) {
        continue;
      }
      coins++;
      for (let k = 0; k < sides * (rim ? 2 : 1); k++) {
        const a = ((k % sides) / sides) * Math.PI * 2;
        const y = k < sides ? 64 : -64;
        pos.push(Math.round(Math.cos(a) * 127), y, Math.round(Math.sin(a) * 127), 0);
        cell.push(i, j, 0, 0);
      }
      for (let k = 1; k < sides - 1; k++) {
        idx.push(n, n + k + 1, n + k);
      }
      for (let k = 0; rim && k < sides; k++) {
        const b = (k + 1) % sides;
        idx.push(n + k, n + b, n + k + sides, n + b, n + b + sides, n + k + sides);
      }
      n += sides * (rim ? 2 : 1);
    }
  }
  const g = raw({ aPos: [new Int8Array(pos), 4, true], aCell: [new Uint8Array(cell), 4, false] }, idx);
  g.userData.coins = coins;
  return g;
}

export function flyGeo() {
  const c = coinShape(8, true);
  const pos = [];
  for (const p of c.v) {
    pos.push(...p.map((q) => Math.round(q * 127)));
  }
  return raw({ aPos: [new Int8Array(pos), 4, true] }, c.idx);
}

export function instanced(geo) {
  const g = new THREE.InstancedBufferGeometry();
  for (const k in geo.attributes) {
    g.setAttribute(k, geo.attributes[k]);
  }
  return g;
}

