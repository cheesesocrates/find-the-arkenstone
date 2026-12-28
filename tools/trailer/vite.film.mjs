// Builds the real game with film-only extras; the game's own files stay as they are.
import { defineConfig } from 'vite';

const swaps = {
  'src/view.js': [
    ['const FLY = 3072;', 'const FLY = 160000;'],
    ['{ length: 8 }, () => new THREE.Vector4(0, 0, 0, -1)', '{ length: 48 }, () => new THREE.Vector4(0, 0, 0, -1)'],
    ['uTime: { value: 0 },', 'uTime: { value: 0 }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uSwell: { value: new THREE.Vector4(0, 0, 0, 0) },'],
  ],
  'src/main.js': [
    ['gsap.ticker.add(frame);', 'window.filmFrame = frame;'],
    ['const saved = await load();', 'const saved = null;'],
    ['\n  focused = false;', '\n  focused = true;'],
    ['window.ark = {', 'window.ark = { gsap, ring, burst, flames, fountain, begin, wave,'],
    ['\nboot();', "\nimport('../tools/trailer/film.js').then((m) => boot().then(m.ready));"],
  ],
  // Film has time to spare, so everything in Ultra goes one step further.
  'src/settings.js': [
    ['samples: 4, shadows: 2, shafts: 1, lod: 0.8', 'samples: 8, shadows: 2, shafts: 1, lod: 0.65'],
  ],
  'src/light.js': [
    ['const SUN_MAP = [640, 1024];', 'const SUN_MAP = [1920, 3072];'],
    ['const FEET = 512;', 'const FEET = 1536;'],
    ['const FEET_WIDE = 40;', 'const FEET_WIDE = 80;'],
    ['const MAX_FEET = 160;', 'const MAX_FEET = 700;'],
    ["'aId', 1, 128)", "'aId', 1, 400)"],
    ['sun < 128', 'sun < 400'],
  ],
  // Things in the air follow the film's own small steps.
  'src/flight.js': [
    ['const STEP = 1 / 60;', 'let STEP = 1 / 60;\nexport const pace = (dt) => { STEP = dt; };'],
  ],
  'src/shaders.js': [
    ['const vec2 SUNMAP = vec2(640., 1024.);', 'const vec2 SUNMAP = vec2(1920., 3072.);'],
    ['uniform float uTime;\n', 'uniform float uTime;\nuniform vec4 uFlash;\nuniform vec4 uSwell;\n'],
    ['float H(vec2 p) { return textureLod(uH, (p + HALF) / SIZE, 0.).r; }', `float swell(vec2 p) {
  float x = distance(p, uSwell.xy) - uSwell.z;
  return uSwell.w * exp(-x * x * (x > 0. ? .12 : .025));
}
float H(vec2 p) { return textureLod(uH, (p + HALF) / SIZE, 0.).r + (uSwell.w > .001 ? swell(p) : 0.); }`],
    ['  float q = max(dot(r, -SUN), 0.);', `  if (uFlash.w > .001) {
    vec3 fl = uFlash.xyz - p;
    float fd = dot(fl, fl);
    fl *= inversesqrt(fd);
    float fk = max(dot(r, fl), 0.);
    fk *= fk;
    fk *= fk;
    c += vec3(1., .45, .14) * uFlash.w * (70. / (70. + fd)) * (.34 * max(dot(n, fl), 0.) + .05 + .9 * fk);
  }
  float q = max(dot(r, -SUN), 0.);`],
    ['  float front = uWave.x - distance(p.xz, uStone.xz);\n  c += prism', `  vec3 fl = uFlash.xyz - p;
  float fd = dot(fl, fl);
  c += vec3(1., .33, .08) * uFlash.w * (200. / (200. + fd)) * (.1 + 1.0 * max(dot(n, fl * inversesqrt(fd)), 0.));
  float front = uWave.x - distance(p.xz, uStone.xz);
  c += prism`],
    ['uniform vec4 uTossed[8];', 'uniform vec4 uTossed[48];'],
    // Kind 6 is a big flake of fire that cools from white to soot.
    ['  if (chunk) size = (.14', `  bool ball = kind > 5.5;
  if (ball) {
    // Fire always faces the lens; its surface is worked out per pixel.
    size = (1.1 + 2.4 * fract(seed * 23.)) * smoothstep(-.1, .3, k) * smoothstep(1., 5., distance(p, uCam));
    up = normalize(uCam - p);
    tx = normalize(cross(vec3(0., 1., 0.), up));
    tz = cross(up, tx);
  }
  if (chunk) size = (.14`],
    ['bool chunk = kind > 3.5;', 'bool chunk = kind > 3.5 && kind < 5.5;'],
    ['if (kind > .5 && kind < 3.5 || kind > 4.5) p = mix', 'if (kind > .5 && kind < 3.5 || kind > 4.5 && kind < 5.5) p = mix'],
    ['vec3 p = aFrom.xyz + aVel.xyz * t - vec3(0., 7. * t * t, 0.);', 'vec3 p = aFrom.xyz + aVel.xyz * t - vec3(0., 7. * t * t, 0.);\n  if (aTo.w > 5.99) p = aFrom.xyz + aVel.xyz * (1. - exp(-t * 2.6)) / 2.6 + vec3(0., t * t * .6, 0.);'],
    ['vT = vec4(kind > 1.5 && kind < 2.5 ? 9. : seed,', 'vT = vec4(ball ? 10. + k : kind > 1.5 && kind < 2.5 ? 9. : seed,'],
    ['in vec3 vP;\nin vec3 vN;\nin vec3 vC;\nflat in vec4 vT;\nvoid main() {', `in vec3 vP;
in vec3 vN;
in vec3 vC;
flat in vec4 vT;
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float puff(vec3 p) {
  vec3 i = floor(p);
  vec3 g = fract(p);
  g = g * g * (3. - 2. * g);
  return mix(mix(mix(h31(i), h31(i + vec3(1., 0., 0.)), g.x), mix(h31(i + vec3(0., 1., 0.)), h31(i + vec3(1., 1., 0.)), g.x), g.y),
    mix(mix(h31(i + vec3(0., 0., 1.)), h31(i + vec3(1., 0., 1.)), g.x), mix(h31(i + vec3(0., 1., 1.)), h31(i + 1.), g.x), g.y), g.z);
}
void main() {`],
    ['  if (vT.x > 8.) {', `  if (vT.x > 9.5) {
    float k = vT.x - 10.;
    float r = length(vC.xy);
    float z = sqrt(max(0., 1. - r * r));
    vec3 s = vec3(vC.xy, z);
    vec3 w = s * 1.9 + vT.y * 91. + vec3(0., 0., k * 2.2);
    float a = puff(w) * .48 + puff(w * 2.3 + 7.) * .28 + puff(w * 5.1) * .15 + puff(w * 11.) * .09;
    if (r > .5 + a * .72 - k * k * .75 || a < k * 1.5 - .72) discard;
    // Hot in the folds and at birth, soot on the outside later.
    float h = 1.32 - k * (1.15 + .7 * vT.y) - (a - .5) * 1.7 - (1. - z) * .25;
    vec3 c = mix(vec3(.1, .066, .06) * (.5 + 2.2 * a * a + .5 * s.y), vec3(.62, .07, .012), smoothstep(.0, .3, h));
    c = mix(c, vec3(1., .33, .04), smoothstep(.22, .55, h));
    c = mix(c, vec3(1., .7, .2), smoothstep(.5, .82, h));
    c = mix(c, vec3(1., .97, .84), smoothstep(.8, 1.15, h));
    o = vec4(c, 1.);
    return;
  }
  if (vT.x > 8.) {`],
  ],
};

const film = {
  name: 'film',
  enforce: 'pre',
  transform(code, id) {
    const at = id.replaceAll('\\', '/').split('?')[0];
    const key = Object.keys(swaps).find((k) => at.endsWith(k));
    if (!key) {
      return null;
    }
    let out = code.replaceAll('\r\n', '\n');
    for (const [a, b] of swaps[key]) {
      if (!out.includes(a)) {
        throw new Error(`${key}: nothing matches ${a.slice(0, 60)}`);
      }
      out = out.replace(a, () => b);
    }
    return out;
  },
  transformIndexHtml(html) {
    return html.replace('<head>', '<head><script src="/clock.js"></script>');
  },
};

export default defineConfig({ mode: 'test', plugins: [film], build: { outDir: process.env.FILM_OUT, emptyOutDir: true, minify: false } });
