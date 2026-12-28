import * as THREE from 'three';

// Loads the packed Blender models; numbers go to the card untouched.
export async function loadModels(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const base = 4 + n;
  const out = {};
  for (const name in head) {
    const m = head[name];
    const lods = m.lods.map((l) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('aP', new THREE.BufferAttribute(new Int16Array(buf, base + l.p, l.v * 4), 4, false));
      g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(buf, base + l.n, l.v * 4), 4, false));
      const Index = l.w === 2 ? Uint16Array : Uint32Array;
      g.setIndex(new THREE.BufferAttribute(new Index(buf, base + l.x, l.i), 1));
      g.instanceCount = 1;
      return g;
    });
    out[name] = { lods, lo: m.lo, hi: m.hi };
  }
  return out;
}
