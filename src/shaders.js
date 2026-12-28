// Every material shares this block: one light model, no dynamic lights.
export const COMMON = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
uniform sampler2D uH;
uniform sampler2D uHL;
uniform sampler2D uK;
uniform sampler2D uBedH;
uniform sampler2D uLM;
uniform sampler2D uAO;
uniform sampler2D uFeet;
uniform highp sampler2D uSun;
uniform samplerCube uEnv;
uniform float uEnvOn;
uniform float uRaw;
uniform vec3 uFeetAt;
uniform mat4 uVP;
uniform vec3 uCam;
uniform vec3 uLamp;
uniform vec4 uStone;
uniform vec3 uWave;
uniform float uTime;
// How soon things get simpler with distance; 1 is the finest.
uniform float uLod;
const vec2 HALF = vec2(64.);
const vec2 SIZE = vec2(128.);
const vec3 SUN = vec3(.0995, -.2388, -.966);
float K(vec2 p) { return textureLod(uK, (p + HALF) / SIZE, 0.).r; }
float bed(vec2 p) { return textureLod(uBedH, (p + HALF) / SIZE, 0.).r; }
float H(vec2 p) { return textureLod(uH, (p + HALF) / SIZE, 0.).r; }
vec3 HN(vec2 p) {
  float e = .25;
  float a = H(p + vec2(e, 0.)) - H(p - vec2(e, 0.));
  float b = H(p + vec2(0., e)) - H(p - vec2(0., e));
  return normalize(vec3(-a, 2. * e, -b));
}
uvec2 pcg(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  return v ^ (v >> 16u);
}
vec2 rnd(uvec2 v) { return vec2(pcg(v) & 65535u) / 65535.; }
`;

export const LIGHT = /* glsl */ `
// The sunbeam seen from the sun: x and y across it, z along it.
vec3 sunSpace(vec3 p) {
  float t = (p.z - 64.) / SUN.z;
  vec2 g = p.xy - SUN.xy * t;
  return vec3(g.x, g.y - 3.4, t);
}
const vec2 SUNMAP = vec2(640., 1024.);
float sunTap(ivec2 q, float z) {
  return step(z, texelFetch(uSun, clamp(q, ivec2(0), ivec2(SUNMAP) - 1), 0).r);
}
// One look for a far coin, blended over four points.
float sunHit(vec3 p) {
#if SHADOWS == 0
  return 1.;
#endif
  vec3 g = sunSpace(p);
  vec2 q = vec2(g.x / 14.4 + .5, g.y / 24.4) * SUNMAP - .5;
  float z = g.z / 112. - .0013;
  ivec2 i = ivec2(floor(q));
  vec2 f = q - floor(q);
  float a = mix(sunTap(i, z), sunTap(i + ivec2(1, 0), z), f.x);
  float b = mix(sunTap(i + ivec2(0, 1), z), sunTap(i + ivec2(1, 1), z), f.x);
  return mix(a, b, f.y);
}
// A wider, softer look for what is close.
float sunLit(vec3 p) {
#if SHADOWS == 0
  return 1.;
#endif
  float s = 0.;
  if (SHADOWS < 2 || distance(p, uCam) > 26.) {
    s = sunHit(p);
  } else {
    vec3 g = sunSpace(p);
    vec2 q = vec2(g.x / 14.4 + .5, g.y / 24.4) * SUNMAP - .5;
    float z = g.z / 112. - .0013;
    ivec2 i = ivec2(floor(q));
    vec2 f = q - floor(q);
    vec3 wx = vec3(1. - f.x, 1., f.x);
    vec3 wy = vec3(1. - f.y, 1., f.y);
    for (int y = 0; y < 3; y++) {
      for (int x = 0; x < 3; x++) {
        s += wx[x] * wy[y] * sunTap(i + ivec2(x, y), z);
      }
    }
    s *= .25;
  }
  return s;
}
float beam(vec3 p) {
  float t = (p.z - 64.) / SUN.z;
  vec2 g = p.xy - SUN.xy * t;
  g.y -= 3.4;
  float b = 0.;
  if (abs(g.x) < 8. && g.y > -1. && g.y < 25.) {
    float s = .06 + t * .006;
    float top = 24. - max(abs(g.x) - 3.5, 0.) * 2.2;
    b = smoothstep(-s, s, 7. - abs(g.x)) * smoothstep(-s, s, top - g.y) * smoothstep(-s, s, g.y);
    b *= smoothstep(-s, s, abs(abs(g.x) - 3.5) - .35) * smoothstep(-s, s, abs(g.y - 13.) - .4);
  }
  return b;
}
float sun(vec3 p) {
  float b = beam(p);
  if (b > .01) {
    b *= sunLit(p);
  }
  return b;
}
vec3 envGold(vec3 r) {
  // The hall itself, pictured once when it is built.
  return textureLod(uEnv, r, 1.).rgb * uEnvOn + vec3(.2, .11, .05) * (1. - uEnvOn);
}
vec3 prism(float t) { return vec3(.84, .88, .95) + .13 * cos(6.283 * (t + vec3(0., .33, .67))); }
// Under feet and things: x how dark it is close by, y out of the fire.
vec2 feet(vec2 p) {
#if SHADOWS == 0
  return vec2(1.);
#endif
  vec2 q = (p - uFeetAt.xy) * uFeetAt.z;
  vec2 f = textureLod(uFeet, q + .5, 0.).rg;
  vec2 e = abs(q);
  return mix(f, vec2(1.), smoothstep(.42, .5, max(e.x, e.y)));
}
// What the last look at the light map also told: shade, and height
// above the gold.
float gAO = 1.;
float gUp = 9.;
vec4 lightOn(vec2 p) {
  vec2 a = textureLod(uAO, (p + HALF) / SIZE, 0.).rg;
  vec4 L = textureLod(uLM, (p + HALF) / SIZE, 0.);
  L.w *= a.y;
  gAO = a.x * 1.12;
  return L;
}
// The same for things that stand up out of the gold.
vec4 lightAt(vec3 p) {
  vec4 L = textureLod(uLM, (p.xz + HALF) / SIZE, 0.);
  gUp = 9.;
  if (p.y < 14.) {
    gUp = p.y - H(p.xz);
    float a = textureLod(uAO, (p.xz + HALF) / SIZE, 0.).g;
    L.w *= mix(a, 1., smoothstep(.2, 4., gUp));
  }
  return L;
}
// Sun on a surface: slanted ground catches a lot, nothing burns out.
float sunOn(vec3 n) {
  float k = max(dot(n, -SUN), 0.);
  return k / (k + .4);
}
vec3 metalL(vec3 p, vec3 n, vec3 base, float ao, vec4 L, float b) {
  vec3 v = normalize(uCam - p);
  vec3 r = reflect(-v, n);
  float w = L.w * (1. + .05 * sin(uTime * 7. + p.z * .2));
  vec3 ld = normalize(vec3(L.x, (15. - p.y) * .06 * L.w, L.y) + vec3(0., .001, 0.));
  float s = max(dot(r, ld), 0.);
  s *= s;
  s *= s;
  vec3 c = envGold(r) * (.22 + w * .7);
  c += vec3(1., .6, .27) * w * (.5 * max(dot(n, ld), 0.) + 1.9 * s * s);
  vec3 l = uLamp - p;
  float d2 = dot(l, l);
  l *= inversesqrt(d2);
  float k = max(dot(r, l), 0.);
  k *= k;
  k *= k;
  c += vec3(1., .82, .58) * (5. / (5. + d2)) * (.32 * max(dot(n, l), 0.) + 1.3 * k * k);
  float q = max(dot(r, -SUN), 0.);
  q *= q;
  q *= q;
  c += vec3(1., .97, .92) * b * (1.9 * sunOn(n) + .22 + 3.2 * q * q);
  if (uWave.y < .5 && distance(p.xz, uStone.xz) > 3.6) return c * base * ao;
  float ds = distance(p.xz, uStone.xz);
  float leak = smoothstep(3.6, .3, ds) * smoothstep(1.7, .5, p.y - uStone.y) * uStone.w;
  float front = uWave.x - ds;
  float lit = uWave.y * step(0., front);
  float edge = uWave.y * step(0., front) * exp(-front * .13);
  vec3 pr = prism(ds * .035 + dot(n, v) * .9 + base.b);
  base = mix(base, pr * 1.05, clamp(max(leak * .85, edge * 1.1), 0., 1.));
  c += pr * (edge * 1.5 + leak * .5) + envGold(r) * lit * uWave.z;
  c *= base * ao;
  // Close to the stone the gold turns to bands of its colours.
  vec3 band = prism(ds * .42 - uTime * .12 + dot(n, v) * .5);
  return mix(c, band * band * (.55 + .8 * max(n.y, 0.)), leak * .8);
}
vec3 metal(vec3 p, vec3 n, vec3 base, float ao) {
  return metalL(p, n, base, ao, lightAt(p), sun(p));
}
vec3 stoneLit(vec3 p, vec3 n) {
  vec4 L = lightAt(vec3(clamp(p.x, -63., 63.), p.y, clamp(p.z, -63., 63.)));
  // Darker right where a thing meets the gold.
  float foot = mix(.5, 1., smoothstep(-.1, 1.1, gUp));
  float v = exp(-abs(p.y - 15.) * .085);
  vec3 ld = normalize(vec3(L.x, (15. - p.y) * .05 * L.w, L.y) + 1e-4);
  vec3 c = vec3(1., .5, .19) * L.w * v * (.28 + 1.15 * max(dot(n, ld), 0.));
  float g = exp(-max(p.y - 6., 0.) * .075);
  c += vec3(.62, .33, .085) * g * (.42 - .36 * n.y) * (.35 + L.w * .6);
  c += vec3(.045, .05, .105) * (.75 + .35 * n.y);
  vec3 l = uLamp - p;
  float d2 = dot(l, l);
  c += vec3(1., .75, .48) * (3. / (8. + d2)) * max(dot(n, l * inversesqrt(d2)), 0.);
  c += vec3(2.5, 2.45, 2.4) * sun(p) * sunOn(n);
  c *= foot;
  float front = uWave.x - distance(p.xz, uStone.xz);
  c += prism(p.y * .03 + front * .02) * uWave.y * step(0., front) * (.1 * uWave.z + .5 * exp(-front * .13));
  return c;
}
`;

const TONE = /* glsl */ `
vec2 span(float a, float d, float lo, float hi) {
  float i = 1. / (abs(d) < 1e-4 ? 1e-4 : d);
  float u = (lo - a) * i;
  float v = (hi - a) * i;
  return vec2(min(u, v), max(u, v));
}
float pane(vec2 s, float a, float d, float lo, float hi) {
  vec2 q = span(a, d, lo, hi);
  return max(0., min(s.y, q.y) - max(s.x, q.x));
}
// How many metres of daylight lie between the eye and p.
float shaft(vec3 p) {
  float at = (uCam.z - 64.) / SUN.z;
  float bt = (p.z - 64.) / SUN.z;
  vec3 a = vec3(uCam.xy - SUN.xy * at, at);
  vec3 d = vec3(p.xy - SUN.xy * bt, bt) - a;
  // Most of the hall never looks through the light at all.
  if (min(a.x, a.x + d.x) > 7. || max(a.x, a.x + d.x) < -7.) return 0.;
  vec2 y = span(a.y, d.y, 3.4, 25.4);
  vec2 z = span(a.z, d.z, 0., 112.);
  vec2 s = vec2(max(max(y.x, z.x), 0.), min(min(y.y, z.y), 1.));
  float m = pane(s, a.x, d.x, -7., -3.8) + pane(s, a.x, d.x, -3.2, 3.2) + pane(s, a.x, d.x, 3.8, 7.);
  return m * distance(p, uCam);
}
vec3 tone(vec3 c, vec3 p) {
  float d = distance(p, uCam);
  vec3 fog = mix(vec3(.075, .036, .012), vec3(.014, .014, .036), smoothstep(4., 30., p.y));
  c = mix(fog, c, exp(-d * .0085));
  if (uRaw > .5) return min(c, vec3(6.));
#if SHAFTS == 1
  float to = max(dot((p - uCam) / max(d, .01), -SUN), 0.);
  c += vec3(.5, .5, .56) * (1. - exp(-shaft(p) * .011)) * (.2 + .8 * to * to * to);
#endif
  c = 1. - exp(-max(c, 0.) * 1.2);
  c = sqrt(c);
  // Deeper darks, and lights that keep their colour.
  return mix(c, c * c * (3. - 2. * c), .45);
}
`;

const FIN = TONE + /* glsl */ `
vec3 fin(vec3 c, vec3 p) {
  float n = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  return tone(c, p) + (n - .5) / 255.;
}
`;

const OUT = 'layout(location = 0) out vec4 o;\n';

export const heapVS = `in vec3 position;
out vec2 v;
void main() { v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

// Baked once: a tiling heap of coins (normal, shade, tint).
export const heapFS = COMMON + OUT + /* glsl */ `
in vec2 v;
void main() {
  const float G = 36.;
  vec2 u = v * G;
  float best = -9.;
  vec4 res = vec4(0., 0., .2, .5);
  for (int k = 0; k < 4; k++) {
    vec2 off = vec2(float(k) * .37, float(k) * .61);
    vec2 b = floor(u + off);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = b + vec2(i, j);
      uvec2 id = uvec2(ivec2(mod(c, G)) + ivec2(k * 97, k * 31));
      vec2 r1 = rnd(id);
      vec2 r2 = rnd(id + 913u);
      vec2 q = u + off - c - .5 - (r1 - .5) * .8;
      float d = length(q);
      float R = .66 + .1 * r2.x;
      if (d > R) continue;
      vec2 tilt = (r2 - .5) * 1.25;
      float z = float(k) * .3 + r1.x * .7 + dot(q, tilt) * .6;
      if (z < best) continue;
      best = z;
      float rim = smoothstep(R * .74, R * .8, d) - smoothstep(R * .9, R, d) * 2.;
      vec2 n = -tilt * .62 - q / max(d, .01) * rim * -.3;
      res = vec4(n, clamp(.34 + z * .5, 0., 1.) * (d > R * .95 ? .45 : 1.), r1.y);
    }
  }
  o = vec4(res.xy * .5 + .5, res.zw);
}`;

export const terrainVS = COMMON + /* glsl */ `
in vec3 aGrid;
in vec2 aTile;
out vec3 vP;
out vec3 vN;
out float vH;
out float vB;
void main() {
  vec2 p = aTile + aGrid.xy * .25 + .125;
  float h = H(p);
  vN = HN(p);
  vH = h;
  // Where the gold is gone, the sheet drops right under the floor.
  vB = bed(p);
  h = h - vB < .06 ? min(h, 0.) - .12 : h;
  vP = vec3(p.x, h - aGrid.z * .7, p.y);
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const terrainFS = COMMON + LIGHT + FIN + OUT + /* glsl */ `
uniform sampler2D uHeap;
in vec3 vP;
in vec3 vN;
in float vH;
in float vB;
uniform highp sampler2D uPl;
uniform vec4 uSpot;
const vec2 GRID = vec2(43.);
vec3 gold(vec3 p, vec3 n, vec3 base) {
  vec2 fe = feet(p.xz);
  vec4 L = lightOn(p.xz);
  L.w *= fe.y;
  float b = beam(p);
  if (b > .01) {
    b *= sunLit(p + vec3(0., .08, 0.));
  }
  return metalL(p, n, base, gAO * fe.x, L, b);
}
// The two nearest plate centres: which plate this is, and how near its edge.
vec4 plate(vec2 p, out float edge, out vec2 to) {
  vec2 c = floor((p + HALF) / 3.);
  float a = 99.;
  float b = 99.;
  vec4 best = vec4(0.);
  vec2 ta = vec2(0.);
  vec2 tb = vec2(0.);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 q = clamp(c + vec2(i, j), vec2(0.), GRID - 1.);
    vec4 t = texelFetch(uPl, ivec2(q), 0);
    vec2 v = p - t.xy;
    float d = dot(v, v);
    if (d < a) { b = a; tb = ta; a = d; best = t; ta = v; }
    else if (d < b && distance(t.xy, best.xy) > .01) { b = d; tb = v; }
  }
  edge = (b - a) / (2. * max(length(tb - ta), .01));
  to = ta;
  return best;
}
void main() {
  float d = distance(vP, uCam);
  vec3 dark = vec3(.1, .034, .004);
  float steep = max(0., .8 - normalize(vN).y) * 3.;
  float fus = 1. - smoothstep(.02 + steep, .09 + steep, vH - K(vP.xz));
  fus *= smoothstep(.02, .1, K(vP.xz) - vB);
  if (fus > .01) {
    // Once-molten gold: smooth ripples, half-sunk coins, dark seams.
    vec2 q = vP.xz;
    // On broken sides the pattern is laid along the wall, not from above.
    vec2 side = vN.y > .5 ? q : abs(vN.x) > abs(vN.z) ? vP.zy : vP.xy;
    vec4 t = texture(uHeap, side * .25);
    float sunk = step(.62, t.w) * smoothstep(-.3, .6, sin(side.x * .7 + 1.) * sin(side.y * .6));
    vec2 wave = sin(side.yx * .8 + sin(side * 1.1) * 1.4) * .16 + sin(side.yx * 2.1 + side * .9) * .07;
    // Steep sides stay calm, or the ripples read as wood grain.
    float calm = mix(.12, 1., smoothstep(.45, .88, normalize(vN).y));
    wave *= calm;
    sunk *= calm;
    vec3 n = normalize(vN + vec3(wave.x, 0., wave.y) + vec3(t.x - .5, 0., t.y - .5) * sunk * .9);
    float edge;
    vec2 to;
    // Rough seams on the flat, clean ones down the sides.
    vec4 pl = plate(q + (t.xy - .5) * .12 * smoothstep(.55, .9, vN.y), edge, to);
    float px = fwidth(q.x) + fwidth(q.y);
    float seam = 1. - smoothstep(.035, .055 + px, edge);
    n = normalize(n - vec3(to.x, 0., to.y) * smoothstep(.34, .0, edge) * .5);
    vec3 base = mix(vec3(1., .57, .16), vec3(1., .74, .34), sunk * t.z);
    base *= .82 + .32 * fract(pl.x * 7.3 + pl.y * 3.1);
    // Too hard for your tool: scorched dark, with a cold sheen.
    float shut = step(pl.z, -.5);
    base = mix(base, base.r * vec3(.34, .15, .1), shut);
    base *= 1. - seam * .8;
    // Cracks run out from the middle as the plate takes damage.
    float dmg = max(pl.z, 0.);
    float hot = 0.;
    float burnt = 0.;
    if (dmg > .001) {
      float an = atan(to.y, to.x) + pl.x;
      float rad = length(to);
      float bend = sin(rad * 5. + pl.y) * .22 + sin(rad * 13. + pl.x) * .1;
      float rays = 9.;
      float u = (an + bend) * rays / 6.283;
      float id = floor(u + .5);
      float len = (.35 + .65 * fract(sin(id * 12.9 + pl.x) * 43.7)) * (dmg * 2.6 + .35);
      float line = abs(u - id) * 6.283 / rays * max(rad, .05);
      float w = .022 + .035 * dmg;
      burnt = (1. - smoothstep(w * 2., w * 4.5 + px, line)) * smoothstep(len + .1, len - .1, rad);
      hot = (1. - smoothstep(w, w + px, line)) * step(rad, len);
      float ring = abs(rad - (.55 + .28 * sin(an * 4. + pl.y * 9.)) - .5 * step(.55, dmg));
      hot = max(hot, (1. - smoothstep(w * .7, w * .7 + px, ring)) * step(.3, dmg) * step(.35, fract(an * 1.3)));
      hot = max(hot, (1. - smoothstep(.05, .06 + px, edge)) * smoothstep(.7, .9, dmg));
    }
    vec3 c = gold(vP, n, base);
    float blow = exp(-max(uTime - pl.w, 0.) * 9.);
    c *= 1. - burnt * .72;
    c = mix(c, mix(vec3(2.1, .24, .015), vec3(3., 1.7, .5), blow), hot);
    c += vec3(1., .72, .36) * blow * .5;
    // The soft spot: a hard-edged mark that turns and closes in.
    if (uSpot.w > .5) {
      // Laid flat on the surface, so it keeps its shape on a steep side.
      vec3 up = normalize(vN);
      vec3 t1 = normalize(cross(up, vec3(.02, .05, 1.)));
      vec3 to3 = vP - uSpot.xyz;
      vec2 g = vec2(dot(to3, t1), dot(to3, cross(up, t1)));
      float off = abs(dot(to3, up));
      float sa = uTime * 1.6;
      g = mat2(cos(sa), sin(sa), -sin(sa), cos(sa)) * g;
      float di = abs(g.x) + abs(g.y);
      float beat = .5 + .06 * sin(uTime * 9.);
      float mk = (1. - smoothstep(.045, .045 + px, abs(di - beat))) + (1. - smoothstep(.15, .15 + px, di));
      float rim = (1. - smoothstep(.09, .09 + px, abs(di - beat))) + (1. - smoothstep(.21, .21 + px, di));
      c = mix(c, vec3(.05, .03, .07), clamp(rim, 0., 1.) * step(off, .7));
      c = mix(c, vec3(4.), clamp(mk, 0., 1.) * step(off, .7));
    }
    o = vec4(fin(mix(dark, c, fus), vP), 1.);
    return;
  }
  vec4 t = texture(uHeap, vP.xz * .25);
  vec4 b = texture(uHeap, vec2(vP.x * .8 - vP.z * .6, vP.x * .6 + vP.z * .8) * .043);
  vec2 bump = (t.xy - .5) * 1.7 + (b.xy - .5) * .5;
  vec3 n = normalize(vN + vec3(bump.x, 0., bump.y));
  vec3 base = mix(vec3(1., .47, .07), vec3(1., .62, .17), t.w * .6 + b.w * .4);
  base *= .5 + .75 * t.z;
  vec3 c = gold(vP, n, base);
  float s = exp2(floor(log2(max(d, 4.) * .12)));
  vec2 cell = floor(vP.xz / (.05 * s));
  vec2 r = rnd(uvec2(ivec2(cell) + 4096));
  vec3 gn = normalize(vN + vec3(r.x - .5, 0., r.y - .5) * 1.7);
  vec3 g = envGold(reflect(normalize(vP - uCam), gn));
  c += base * step(1.05, g.r) * step(.72, fract(r.x * 37.)) * (1.2 + 2. * sun(vP)) * smoothstep(5., 14., d);
  // Between the near coins lie more coins, deep in their shade.
  o = vec4(fin(c * mix(.34, 1., smoothstep(11., 18., d * uLod)), vP), 1.);
}`;

// Works out each coin once; reruns only where the gold has moved.
export const cacheVS = /* glsl */ `
precision highp float;
in vec3 position;
in vec2 aTile;
void main() {
  vec2 cell = aTile * 80. + 40. + position.xy * 43.;
  gl_Position = vec4(cell / 640. - 1., 0., 1.);
}`;

export const cacheFS = COMMON + LIGHT + /* glsl */ `
// The height of the sheet as it is drawn, with its edge tucked away.
float sheet(ivec2 k) {
  k = clamp(k, ivec2(0), ivec2(511));
  float h = texelFetch(uH, k, 0).r;
  return h - texelFetch(uBedH, k, 0).r < .06 ? min(h, 0.) - .12 : h;
}
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;
layout(location = 2) out vec4 oC;
void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  uvec2 u = uvec2(id + 3000);
  vec2 r0 = rnd(u);
  vec2 cell = (vec2(id) + .5) * .1 - HALF;
  float h0 = H(cell);
  uint layer = uint(h0 / .11 + r0.x * 7.);
  vec2 r1 = rnd(u + uvec2(layer * 7919u, layer * 104729u));
  vec2 r2 = rnd(uvec2(r1 * 65535.) + layer);
  vec2 c = cell + (r1 - .5) * .13;
  float h = H(c);
  // Coins at the edge of the heap lie on its slope, down to the floor.
  vec2 g = (c + HALF) * 4. - .5;
  ivec2 gi = ivec2(floor(g));
  vec2 gf = g - floor(g);
  float s00 = sheet(gi);
  float s10 = sheet(gi + ivec2(1, 0));
  float s01 = sheet(gi + ivec2(0, 1));
  float s11 = sheet(gi + ivec2(1, 1));
  float low = mix(mix(s00, s10, gf.x), mix(s01, s11, gf.x), gf.y);
  bool lip = low < h - .004;
  vec3 lie = lip ? normalize(vec3(s00 + s01 - s10 - s11, .5, s00 + s10 - s01 - s11)) : HN(c);
  vec3 up = normalize(lie + vec3(r2.x - .5, 0., r2.y - .5) * (lip ? .7 : 1.15));
  float seen = lip ? step(bed(c) - .015, low) : step(.05, h - K(c));
  h = lip ? low : h;
  vec3 p = vec3(c.x, h, c.y);
  oA = vec4(c.x - cell.x, h + .012 + r1.y * .03, c.y - cell.y, r1.x * 6.283);
  oB = vec4(up, seen * (.068 + .02 * r2.x));
  oC = vec4(beam(p), 0., r2.y, fract(r1.y * 17.));
}`;

export const COIN_FACE = /* glsl */ `
vec3 coinBase(float a, float b) {
  vec3 c = mix(vec3(1., .45, .06), vec3(1., .64, .18), a);
  return b > .955 ? vec3(.82, .85, .92) : b < .03 ? vec3(1., .42, .2) : c;
}
float face(vec2 q, float w) {
  float r = length(q);
  vec2 a = abs(q);
  float rim = smoothstep(.8 - w, .84 + w, r);
  float dia = abs(a.x + a.y - .5);
  float mark = 1. - smoothstep(.05 - w, .09 + w, dia);
  mark = max(mark, (1. - smoothstep(.04 - w, .08 + w, a.x)) * step(a.y, .5));
  return rim * .25 - mark * .32;
}
`;

// One instance is a whole 2 m patch of coins, not one coin.
const COIN_PLACE = /* glsl */ `
in vec4 aPos;
in vec2 aCell;
in vec2 aPatch;
uniform sampler2D uCA;
uniform sampler2D uCB;
uniform sampler2D uCC;
OUTS
void main() {
  ivec2 id = ivec2(aPatch) * 10 + ivec2(aCell) + 640;
  vec4 A = texelFetch(uCA, id, 0);
  vec4 B = texelFetch(uCB, id, 0);
  A.xz += (vec2(id) + .5) * .1 - HALF;
  float d = distance(A.xyz, uCam);
  d *= uLod;
  float size = B.w * smoothstep(23., 18.5, d);
  bool half1 = ((id.x + id.y) & 1) == 0;
  bool half2 = half1 && (id.x & 1) == 0;
  size *= half1 ? 1. + .3 * smoothstep(3.6, 5., d) : smoothstep(5., 3.6, d);
  if (half1) size *= half2 ? 1. + .32 * smoothstep(11., 13.5, d) : smoothstep(13.5, 11., d);
  if (size < .004) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec3 up = B.xyz;
  vec3 tx = normalize(cross(up, vec3(cos(A.w), .13, sin(A.w))));
  vec3 tz = cross(tx, up);
  vec3 q = aPos.xyz;
  vP = A.xyz + (tx * q.x + tz * q.z + up * q.y * .24) * size;
  if (uWave.y > .5) {
    float front = uWave.x - distance(A.xz, uStone.xz);
    vP.y += step(0., front) * exp(-front * .5) * sin(min(front * .55, 3.14)) * (.5 + fract(A.w));
  }
TAIL
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const coinVS = COMMON + LIGHT + COIN_PLACE
  .replace('OUTS', `out vec3 vP;
out vec3 vR;
out vec3 vC;
flat out vec3 vN;
flat out vec2 vT;
flat out vec4 vL;
flat out vec2 vB;`)
  .replace('TAIL', `
  vN = up;
  vR = tx * q.x + tz * q.z;
  vC = vec3(q.xz, q.y);
  vec4 C = texelFetch(uCC, id, 0);
  vec2 fe = feet(A.xz);
  vL = lightOn(A.xz);
  vL.w *= fe.y;
  vB = vec2(C.x < .01 ? 0. : C.x * sunLit(A.xyz + vec3(0., .05, 0.)), gAO * fe.x);
  vT = C.zw;
`);

export const coinFS = COMMON + LIGHT + FIN + COIN_FACE + OUT + /* glsl */ `
in vec3 vP;
in vec3 vR;
in vec3 vC;
flat in vec3 vN;
flat in vec2 vT;
flat in vec4 vL;
flat in vec2 vB;
void main() {
  bool side = vC.z < .495;
  vec3 n = side ? normalize(vR) : vN;
  float d = distance(vP, uCam);
  float f = side ? -.2 : d < 9. ? face(vC.xy, fwidth(vC.x) * .5 + fwidth(vC.y) * .5) * smoothstep(9., 3., d) : 0.;
  vec3 base = coinBase(vT.x, vT.y) * (1. + f);
  o = vec4(fin(metalL(vP, n, base, vB.y, vL, vB.x), vP), 1.);
}`;


// Past 5 m a coin is a few pixels, so its light is worked out per corner.
export const coinFarVS = COMMON + LIGHT + TONE + COIN_FACE + COIN_PLACE
  .replace('OUTS', 'vec3 vP;\nout vec3 vC;\nout vec2 vQ;\nflat out float vF;')
  .replace('TAIL', /* glsl */ `
  vec4 C = texelFetch(uCC, id, 0);
  vec2 fe = feet(A.xz);
  vec4 L = lightOn(A.xz);
  L.w *= fe.y;
  float lit = C.x < .01 ? 0. : C.x * sunHit(A.xyz + vec3(0., .05, 0.));
  vec3 n = up;
  vec3 base = coinBase(C.z, C.w);
  if (q.y < 0.) {
    n = normalize(tx * q.x + tz * q.z);
    base *= .7;
  }
  vC = tone(metalL(vP, n, base, gAO * fe.x, L, lit), vP);
  vQ = q.xz;
  vF = smoothstep(9.5, 4., distance(A.xyz, uCam)) * .55;`);

export const coinFarFS = /* glsl */ `
precision mediump float;
layout(location = 0) out vec4 o;
in vec3 vC;
in vec2 vQ;
flat in float vF;
void main() {
  vec3 c = vC;
  if (vF > .01) {
    float r = dot(vQ, vQ);
    vec2 a = abs(vQ);
    float mark = 1. - smoothstep(.05, .11, abs(a.x + a.y - .5));
    c *= 1. + vF * (smoothstep(.62, .72, r) * .2 - mark * .28);
  }
  o = vec4(c, 1.);
}`;

// Coins in the air: the whole flight is a formula of launch time.
export const flyVS = COMMON + /* glsl */ `
in vec4 aPos;
in vec4 aFrom;
in vec4 aVel;
in vec4 aTo;
out vec3 vP;
out vec3 vN;
out vec3 vC;
flat out vec4 vT;
void main() {
  float t = uTime - aFrom.w;
  float k = t / aVel.w;
  if (k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec3 p = aFrom.xyz + aVel.xyz * t - vec3(0., 7. * t * t, 0.);
  float kind = floor(aTo.w);
  float seed = fract(aTo.w);
  bool chunk = kind > 3.5;
  if (kind > .5 && kind < 3.5 || kind > 4.5) p = mix(p, aTo.xyz, k * k * k);
  if (kind < .5 || kind > 3.5 && kind < 4.5) {
    // Pieces hop once or twice before they come to rest.
    float g = H(p.xz) + (chunk ? .12 : .03);
    p.y = p.y < g ? g + abs(sin((g - p.y) * 1.1)) * .5 * (1. - k) : p.y;
  }
  if (kind > 2.5 && kind < 3.5) {
    float s2 = fract(seed * 57.);
    float an = seed * 6.283 + t * (3.2 - s2 * 1.4);
    float rr = (1.6 + s2 * 7.) * smoothstep(0., .18, k) * (1. + .2 * sin(t * 3. + seed * 30.));
    p = aTo.xyz + vec3(cos(an) * rr, 1.2 + s2 * 5.5 * smoothstep(0., .3, k) + sin(t * 2.4 + seed * 50.) * .6, sin(an) * rr);
  }
  float a = seed * 40. + t * (9. + seed * 9.);
  float b = seed * 17. + t * 6.;
  vec3 up = vec3(sin(a) * cos(b), cos(a), sin(a) * sin(b));
  vec3 tx = normalize(cross(up, vec3(.31, .2, .93)));
  vec3 tz = cross(tx, up);
  float size = kind > 1.5 && kind < 2.5 ? .05 + .75 * k * (1. - k) : .075;
  // Fire thins out right in front of your eyes.
  if (kind > 1.5 && kind < 2.5) size *= smoothstep(.8, 4.5, distance(p, uCam));
  if (chunk) size = (.14 + .28 * fract(seed * 23.)) * smoothstep(.7, 4., distance(p, uCam));
  size *= smoothstep(1., .86, k);
  vec3 q = aPos.xyz;
  // Broken slabs are thick and uneven, not round.
  if (chunk) q *= vec3(.7 + .6 * fract(seed * 71.) * step(0., q.x), 2.6, .75 + .5 * fract(seed * 131.) * step(0., q.z));
  vP = p + (tx * q.x + tz * q.z + up * q.y * .24) * size;
  vN = aPos.w > .5 ? normalize(tx * q.x + tz * q.z) : up;
  vC = vec3(q.xz, aPos.w);
  vT = vec4(kind > 1.5 && kind < 2.5 ? 9. : seed, fract(seed * 91.), chunk ? 1. : 0., 0.);
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const flyFS = COMMON + LIGHT + FIN + COIN_FACE + OUT + /* glsl */ `
in vec3 vP;
in vec3 vN;
in vec3 vC;
flat in vec4 vT;
void main() {
  if (vT.x > 8.) {
    o = vec4(mix(vec3(1., .33, .06), vec3(1., .86, .5), vT.y), 1.);
    return;
  }
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 base = vT.z > .5 ? vec3(1., .62, .22) * (vC.z > .5 ? .78 : 1.) : coinBase(vT.x, vT.y) * (1. + (vC.z > .5 ? -.2 : face(vC.xy, fwidth(vC.x) * .5 + fwidth(vC.y) * .5)));
  o = vec4(fin(metal(vP, n, base, 1.), vP), 1.);
}`;


// Packed corner: position and baked shade, then normal and paint + limb.
const PACKED = /* glsl */ `
in vec4 aP;
in vec4 aN;
float shade(float a) { return mix(.3, 1.08, smoothstep(0., .8, a)); }
`;
const EMISSIVE = /* glsl */ `
vec3 burn(vec3 c) { return sqrt(1. - exp(-c * 1.15)); }
`;

// The whole hall is a kit; each piece is placed by (x, y, z, turn).
export const hallVS = COMMON + PACKED + /* glsl */ `
in vec4 aI;
uniform vec4 uMove;
uniform float uForge;
uniform vec3 uGong;
out vec3 vP;
out vec3 vN;
out float vA;
flat out float vM;
void main() {
  vec3 p = aP.xyz / 400.;
  float code = aN.w;
  float limb = floor(code / 16. + .01);
  vM = code - limb * 16.;
  vec3 n = aN.xyz / 127.;
  if (limb > .5) {
    if (limb < 3.5) {
      float side = limb < 1.5 ? p.x / 2.6 : limb < 2.5 ? -1. : 1.;
      p.y += side * sin(uMove.x) * 2.6;
    } else if (limb < 4.5) {
      float c = cos(uMove.y), s = sin(uMove.y);
      p.xy = mat2(c, s, -s, c) * p.xy;
      n.xy = mat2(c, s, -s, c) * n.xy;
    } else if (limb > 6.5) {
      // Each gong swings from its own beam.
      float r = p.z > 7. ? 2.2 : p.z > -7. ? 3. : 1.5;
      float a = p.z > 7. ? uGong.x : p.z > -7. ? uGong.y : uGong.z;
      vec2 top = vec2(60.5, 10.6 + r);
      a = min(a, .1);
      float c = cos(a), s = sin(a);
      p.xy = mat2(c, s, -s, c) * (p.xy - top) + top;
      n.xy = mat2(c, s, -s, c) * n.xy;
    } else if (limb > 5.5) {
      // The furnace burns only once it has been fed.
      if (uForge < .02) {
        gl_Position = vec4(2., 2., 2., 1.);
        return;
      }
      p.y = p.y < 11. ? 4.3 + (p.y - 4.3) * uForge : p.y;
    } else {
      p.y -= uMove.z * 6.05;
      p.x += sin(uTime * 40.) * .02 * step(.001, uMove.z) * step(uMove.z, .999);
    }
  }
  float c = cos(aI.w), s = sin(aI.w);
  p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) + aI.xyz;
  n = vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x);
  if (vM > 2.5 && vM < 3.5 && p.y < 20.) {
    float up = limb > 5.5 ? (p.y < 11. ? (p.y - 4.3) * .4 : 0.) : max(p.y - 15., 0.);
    p.x += sin(uTime * 9. + p.z * 3. + up * 2.) * up * .14;
    p.z += sin(uTime * 7. + p.x * 2. + up * 3.) * up * .08;
    p.y += sin(uTime * 13. + p.x) * up * .11;
  }
  vP = p;
  vN = n;
  vA = aP.w / 32767.;
  gl_Position = uVP * vec4(p, 1.);
}`;

export const hallFS = COMMON + LIGHT + FIN + EMISSIVE + PACKED.slice(PACKED.indexOf('float shade')) + OUT + /* glsl */ `
uniform vec4 uMove;
in vec3 vP;
in vec3 vN;
in float vA;
flat in float vM;
float line(float x, float w) {
  float f = fwidth(x);
  float d = abs(fract(x - .5) - .5);
  return (1. - smoothstep(w, w + f, d)) * clamp(1.4 - f * 5., 0., 1.);
}
void main() {
  vec3 n = normalize(vN);
  float ao = shade(vA);
  if (vM < .5 || (vM > 3.5 && vM < 4.5)) {
    vec3 base = vec3(.3, .29, .4);
    if (vM < .5) {
      vec3 a = abs(n);
      vec2 u = a.y > .72 ? vP.xz : a.x > a.z ? vP.zy : vP.xy;
      float row = floor(u.y / 1.9);
      float bx = u.x / 3.6 + row * .37;
      vec2 r = rnd(uvec2(ivec2(floor(bx), row) + 512));
      float seam = max(line(u.y / 1.9, .016), line(bx, .009));
      base = mix(vec3(.19, .2, .31), vec3(.275, .265, .375), r.x) * (1. - seam * .6);
    }
    // Firelight from below picks the king out of the dark.
    float king = smoothstep(13., 9., abs(vP.x)) * smoothstep(-43., -47., vP.z) * step(-62., vP.z);
    vec3 warm = vec3(1., .62, .3) * king * (.35 + max(n.z, 0.) * .75) * smoothstep(40., 12., vP.y);
    o = vec4(fin(base * (stoneLit(vP, n) * 1.4 + warm) * ao, vP), 1.);
    return;
  }
  if (vM < 1.5) {
    o = vec4(fin(metal(vP, n, vec3(1., .6, .2), ao), vP), 1.);
    return;
  }
  if (vM < 2.5) {
    float ridge = 8. + 5. * abs(fract(vP.x * .06) - .5) + 3. * abs(fract(vP.x * .17 + .3) - .5);
    vec3 sky = mix(vec3(.93, .95, .97), vec3(.66, .78, .92), smoothstep(6., 27., vP.y));
    o = vec4(vP.y < ridge ? vec3(.5, .58, .7) : sky, 1.);
    return;
  }
  if (vM < 3.5) {
    if (vP.y > 20.) {
      float up = clamp((vP.y - 24.7) / 7.7, 0., 1.);
      o = vec4(mix(vec3(1., .74, .34), vec3(.86, .36, .1), up), 1.);
      return;
    }
    float up = (vP.y - 15.) * .4;
    if (vP.x > 50. && vP.y < 14.) up = vP.y < 11. ? (vP.y - 4.6) * .24 : .3;
    o = vec4(mix(vec3(1., .82, .42), vec3(1., .34, .07), clamp(up, 0., 1.)), 1.);
    return;
  }
  if (vM < 5.5) {
    vec3 c = vec3(.3, .29, .4) * stoneLit(vP, n) * 1.4;
    c = mix(c, vec3(1.7, 1.1, .35), uMove.w);
    o = vec4(fin(c, vP), 1.);
    return;
  }
  if (vM < 6.5) {
    vec3 c = metal(vP, n, vec3(1., .07, .1), 1.) * 1.3 + vec3(.1, .004, .01);
    o = vec4(fin(c, vP), 1.);
    return;
  }
  o = vec4(fin(vec3(.03, .025, .035) * (stoneLit(vP, n) + .3), vP), 1.);
}`;

// Only dwarves in view are sent, as a row number into uD.
export const dwarfVS = COMMON + PACKED + /* glsl */ `
in float aId;
uniform highp sampler2D uD;
uniform vec4 uTossed[8];
uniform float uHorn;
uniform float uPace;
uniform vec3 uYou;
out vec3 vP;
out vec3 vN;
out float vA;
flat out vec2 vM;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main() {
  int id = int(aId + .5);
  ivec2 at = ivec2((id & 63) * 2, id >> 6);
  vec4 A = texelFetch(uD, at, 0);
  vec4 B = texelFetch(uD, at + ivec2(1, 0), 0);
  float code = aN.w;
  float limb = floor(code / 16. + .01);
  // Whole part of B.z: 0 plain, 1 tiny, 2 golden.
  float sort = floor(B.z);
  vM = vec2(code - limb * 16., B.z);
  float hat = B.w > 1.15 ? 6. : 4. + floor(fract(B.z * 11.3) * 3.);
  if (limb > 3.5 && abs(limb - hat) > .5) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  float k = clamp((uTime - B.x) / (B.y - B.x), 0., 1.);
  vec2 g = mix(A.xy, A.zw, k);
  // Your body pushes him aside: the same sum as shove() in game.js.
  vec2 off = g - uYou.xz;
  float gap = length(off);
  float room = .55 + B.w * .42;
  bool air = false;
  vec3 sky = vec3(0.);
  for (int q = 0; q < 8; q++) {
    if (abs(float(id) - uTossed[q].w) < .5) { air = true; sky = uTossed[q].xyz; }
  }
  float pace = uPace * (sort > .5 && sort < 1.5 ? 1.6 : 1.);
  if (!air) g += off / max(gap, .05) * max(0., room - gap) * clamp(3. - abs(uYou.y - H(g)), 0., 1.);
  vec2 dir = A.zw - A.xy;
  dir = dot(dir, dir) < 1e-4 ? vec2(0., -1.) : normalize(dir);
  // At a party nobody faces the same way for long.
  if (uHorn > 1.05) dir = rot(sin(uTime * 3.5 + B.z * 6.283) * 1.8 * (uHorn - 1.)) * dir;
  float h = max(H(g), g.y > 38. ? clamp(3.4 - (50. - g.y) * .55, 0., 3.4) * step(abs(g.x), 8.5) : 0.);
  bool walk = k < 1. && !air;
  float ph = B.z * 6.283;
  float s = sin(uTime * 9. * pace + ph);
  vec3 p = aP.xyz / 16000.;
  vec3 n = aN.xyz / 127.;
  if (limb > .5 && limb < 2.5) {
    float side = limb < 1.5 ? 1. : -1.;
    mat2 m = rot(walk ? s * side * .7 : 0.);
    p.yz = m * (p.yz - vec2(.46, 0.)) + vec2(.46, 0.);
    n.yz = m * n.yz;
  }
  if (limb > 2.5 && limb < 3.5) {
    float c = fract((uTime - B.y) * pace / 1.2 + .5);
    float hit = c < .55 ? smoothstep(0., .55, c) * -1.5 : mix(-1.5, .75, pow((c - .55) / .45, 3.));
    mat2 m = rot(walk ? -.35 + s * .12 : hit * smoothstep(0., .05, uTime - B.y));
    p.yz = m * (p.yz - vec2(.86, 0.)) + vec2(.86, 0.);
    n.yz = m * n.yz;
  }
  p.y += walk ? abs(s) * .07 : 0.;
  // While the horn sounds, everyone hops.
  p.y += uHorn * abs(sin(uTime * 7. + ph)) * .22;
  if (air) {
    // Head over heels.
    mat2 m = rot(uTime * 13.);
    p.y -= .7;
    p.yz = m * p.yz;
    n.yz = m * n.yz;
  }
  p *= B.w;
  vec2 rt = vec2(dir.y, -dir.x);
  p.xz = rt * p.x + dir * p.z;
  n.xz = rt * n.x + dir * n.z;
  vP = air ? sky + p : vec3(g.x, h - .04, g.y) + p;
  vN = n;
  vA = aP.w / 32767.;
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const dwarfFS = COMMON + LIGHT + FIN + PACKED.slice(PACKED.indexOf('float shade')) + OUT + /* glsl */ `
in vec3 vP;
in vec3 vN;
in float vA;
flat in vec2 vM;
void main() {
  vec3 n = normalize(vN);
  float ao = shade(vA);
  bool gold = vM.y >= 2.;
  if (gold || (vM.x > .5 && vM.x < 1.5) || vM.x > 4.5) {
    vec3 b = vM.x > .5 && vM.x < 1.5 ? vec3(.66, .7, .78) : gold ? vec3(1.25, .82, .34) : vec3(1., .6, .2);
    o = vec4(fin(metal(vP, n, b, ao), vP), 1.);
    return;
  }
  vec3 c;
  if (vM.x < .5) {
    float k = fract(vM.y) * 6.;
    c = k < 1. ? vec3(.5, .08, .06) : k < 2. ? vec3(.08, .2, .42) : k < 3. ? vec3(.1, .3, .15) : k < 4. ? vec3(.42, .16, .3) : k < 5. ? vec3(.55, .28, .05) : vec3(.1, .28, .32);
  } else if (vM.x < 2.5) c = vec3(.72, .4, .27);
  else if (vM.x < 3.5) {
    float k = fract(vM.y * 7.);
    c = k < .4 ? vec3(.62, .2, .05) : k < .65 ? vec3(.2, .11, .06) : k < .85 ? vec3(.72, .5, .2) : vec3(.72, .7, .66);
  } else c = vec3(.16, .085, .05);
  o = vec4(fin(c * stoneLit(vP, n) * 1.75 * ao, vP), 1.);
}`;

// aA.w holds the kind in its whole part and a random seed after it.
export const treasureVS = COMMON + PACKED + /* glsl */ `
in vec4 aA;
out vec3 vP;
out vec3 vN;
out float vA;
flat out vec2 vM;
// 10 and 11 are kegs, 12 the duck, 13 and 14 duck kegs, 15 and 16 the pet.
const float SIZES[17] = float[17](.42, .4, .26, .62, .7, .75, .7, .42, .62, .9, .8, .45, .8, .95, .55, 1.05, 1.05);
void main() {
  int kind = int(aA.w);
  float seed = fract(aA.w);
  float a = seed * 6.283;
  float t = kind > 7 ? 0. : (fract(seed * 13.) - .5) * 1.5;
  if (kind > 9) t = kind > 14 ? 0. : kind > 12 ? sin(uTime * 15.) * .3 : kind > 11 ? 0. : uTime * (kind > 10 ? 13. : 7.);
  float ca = cos(a), sa = sin(a), ct = cos(t), st = sin(t);
  mat3 m = mat3(ca, 0., -sa, 0., 1., 0., sa, 0., ca) * mat3(ct, st, 0., -st, ct, 0., 0., 0., 1.);
  vec3 p = aP.xyz / 16000.;
  vec3 n = aN.xyz / 127.;
  float limb = floor(aN.w / 16. + .01);
  if (limb > .5) {
    // The lid: a slow breath in its sleep, then it chews.
    float open = kind > 15 ? .12 + abs(sin(uTime * 7.)) * .75 : .07 + .07 * sin(uTime * 1.7);
    float c = cos(open), s = sin(open);
    p.yz = mat2(c, -s, s, c) * (p.yz - vec2(.1, -.38)) + vec2(.1, -.38);
    n.yz = mat2(c, -s, s, c) * n.yz;
  }
  vP = aA.xyz + m * (p * SIZES[kind]);
  vN = m * n;
  // Tongue and eyes stay red, whichever way the chest turns.
  vM = vec2(aN.w - limb * 16., kind > 14 ? 0. : seed);
  vA = aP.w / 32767.;
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const treasureFS = COMMON + LIGHT + FIN + PACKED.slice(PACKED.indexOf('float shade')) + OUT + /* glsl */ `
in vec3 vP;
in vec3 vN;
in float vA;
flat in vec2 vM;
void main() {
  vec3 n = normalize(vN);
  float ao = shade(vA);
  vec3 c;
  if (vM.x > 3.5 && vM.x < 4.5) c = vec3(.3, .13, .05) * (stoneLit(vP, n) * 1.7 + .05) * ao;
  else if (vM.x > 4.5 && vM.x < 5.5) c = vec3(.95, .62, .16) * (stoneLit(vP, n) * 1.7 + .06) * ao;
  else if (vM.x > 5.5) c = vec3(3., 1.2, .2);
  else {
    float k = fract(vM.y * 5.);
    vec3 jewel = k < .4 ? vec3(1., .06, .1) : k < .75 ? vec3(.05, .75, .35) : vec3(.12, .3, 1.);
    vec3 base = vM.x < 1.5 ? vec3(1., .68, .25) : vM.x < 2.5 ? jewel : vec3(.72, .77, .86);
    c = metal(vP, n, base, ao) * 1.3;
    if (vM.x > 1.5 && vM.x < 2.5) c += jewel * .14;
  }
  o = vec4(fin(c, vP), 1.);
}`;

// The sleeper. uDrake: x lids, y breath, z anger.
export const dragonVS = COMMON + PACKED + /* glsl */ `
uniform vec3 uBed;
uniform vec4 uDrake;
uniform vec4 uFly;
out vec3 vP;
out vec3 vN;
out vec3 vE;
out float vA;
flat out float vM;
void main() {
  vec3 p = aP.xyz / 1000.;
  vec3 n = aN.xyz / 127.;
  float code = aN.w;
  float limb = floor(code / 16. + .01);
  vM = code - limb * 16.;
  float side = p.x < 0. ? -1. : 1.;
  vec3 c = vec3(side * 1.26, 2.34, 1.76);
  float a = side * 1.12;
  float ca = cos(a), sa = sin(a);
  vec3 q = p - c;
  vec3 e = vec3(ca * q.x - sa * q.z, q.y, sa * q.x + ca * q.z);
  if (limb > 2.5) {
    // Wings beat from the shoulder and bend again at the wrist.
    float beat = sin(uTime * 5.2);
    float late = sin(uTime * 5.2 - .9);
    float r1 = max(abs(p.x) - 1.4, 0.);
    float r2 = max(abs(p.x) - 6.5, 0.);
    p.y += r1 * beat * .42 + r2 * late * .5;
    p.x -= side * r1 * beat * beat * .1;
    n = normalize(n + vec3(-side * (beat * .42 + step(.01, r2) * late * .5), 0., 0.));
  } else if (limb > .5) {
    float t = (limb < 1.5 ? -1. : .8) * uDrake.x;
    float ct = cos(t), st = sin(t);
    e.yz = vec2(ct * e.y - st * e.z, st * e.y + ct * e.z);
    p = c + vec3(ca * e.x + sa * e.z, e.y, ca * e.z - sa * e.x);
  }
  vE = e;
  p.y += sin(uTime * .9) * .045 * smoothstep(6., 0., p.z) * smoothstep(-26., -4., p.z) * (1. - uFly.w);
  p.xz += vec2(sin(uTime * 31.), cos(uTime * 27.)) * .05 * uDrake.z;
  if (uFly.w > .5) {
    // The tail trails behind in a slow wave.
    p.x += sin(p.z * .22 + uTime * 3.) * smoothstep(-8., -30., p.z) * 1.6;
    p.xz *= uFly.z;
    n.xz *= uFly.z;
  }
  vP = p + uBed;
  vN = n;
  vA = aP.w / 32767.;
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const dragonFS = COMMON + LIGHT + FIN + PACKED.slice(PACKED.indexOf('float shade')) + OUT + /* glsl */ `
uniform vec4 uDrake;
in vec3 vP;
in vec3 vN;
in vec3 vE;
in float vA;
flat in float vM;
void main() {
  vec3 n = normalize(vN);
  float ao = shade(vA);
  if (vM > 4.5) {
    float r = length(vE.xy);
    float slit = smoothstep(.03, .05, abs(vE.x) + abs(vE.y) * .12);
    vec3 iris = mix(vec3(1., .82, .2), vec3(.9, .22, .02), smoothstep(.04, .24, r));
    iris *= .8 + .2 * sin(atan(vE.y, vE.x) * 26.);
    vec3 c = iris * slit * smoothstep(.3, .24, r) * 1.7;
    o = vec4(fin(c, vP), 1.);
    return;
  }
  if (vM > 1.5) {
    // Wing skin, with veins and firelight through it.
    float vein = abs(sin(atan(vN.x, vN.z) * 3. + vP.x * 2.1 + vP.z * 1.7));
    vec3 skin = mix(vec3(.3, .035, .02), vec3(.5, .09, .03), smoothstep(.0, .5, vein));
    vec3 lit = max(stoneLit(vP, n), stoneLit(vP, -n) * .7);
    o = vec4(fin(skin * lit * 1.9 * ao, vP), 1.);
    return;
  }
  if (vM > .5) {
    o = vec4(fin(vec3(.62, .5, .33) * stoneLit(vP, n) * 1.8 * ao, vP), 1.);
    return;
  }
  // Rows of overlapping scales, drawn from the side they face.
  vec2 u = (abs(n.x) > .72 ? vP.zy : vP.zx) * vec2(2.7, 3.4);
  float row = floor(u.y);
  vec2 f = vec2(fract(u.x + row * .5) - .5, fract(u.y));
  float edge = smoothstep(.36, .56, length(f * vec2(1., .62)));
  float near = smoothstep(40., 14., distance(vP, uCam));
  vec3 skin = mix(vec3(.13, .012, .014), vec3(.36, .035, .02), smoothstep(-.4, .9, n.y));
  skin *= 1. - edge * .6 * near + (1. - f.y) * .3 * near;
  vec3 c = skin * stoneLit(vP, n) * 1.7 * ao;
  c += metal(vP, n, skin, ao) * .4;
  c += vec3(1., .35, .05) * uDrake.z * max(-n.y, 0.) * .8;
  o = vec4(fin(c, vP), 1.);
}`;

export const gemVS = COMMON + PACKED + /* glsl */ `
uniform vec4 uGem;
out vec3 vP;
out vec3 vN;
void main() {
  float c = cos(uTime * .5), s = sin(uTime * .5);
  mat3 m = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  vN = m * aN.xyz / 127.;
  vP = uGem.xyz + m * aP.xyz / 16000. * uGem.w;
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const gemFS = COMMON + LIGHT + FIN + OUT + /* glsl */ `
in vec3 vP;
in vec3 vN;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(uCam - vP);
  float k = dot(n, vec3(.53, .31, -.42)) * 1.7 + dot(v, n) * .8 + uTime * .05;
  float inner = floor(fract(dot(refract(-v, n, .6), vec3(1.7, .9, 1.3)) + k) * 3.) / 3.;
  vec3 tint = .5 + .5 * cos(6.283 * (k * .8 + vec3(0., .3, .62)));
  vec3 c = mix(vec3(.5, .62, 1.), tint, .42) * (.42 + inner * .5);
  float s = max(dot(reflect(-v, n), normalize(vec3(.25, .9, .35))), 0.);
  c += vec3(1., .98, .95) * (smoothstep(.55, .95, s) * .55 + smoothstep(.45, 1., n.y) * .4);
  o = vec4(pow(min(c, 1.), vec3(.4545)), 1.);
}`;

export const toolVS = COMMON + PACKED + /* glsl */ `
uniform mat4 uTool;
uniform mat4 uProj;
uniform mat3 uCamR;
uniform float uSpin;
out vec3 vP;
out vec3 vN;
out float vA;
flat out float vM;
void main() {
  vec3 q = aP.xyz / 16000.;
  vec3 n = aN.xyz / 127.;
  float code = aN.w;
  float limb = floor(code / 16. + .01);
  vM = code - limb * 16.;
  if (limb > .5) {
    float c = cos(uSpin), s = sin(uSpin);
    q.xz = mat2(c, s, -s, c) * q.xz;
    n.xz = mat2(c, s, -s, c) * n.xz;
  }
  vec4 p = uTool * vec4(q, 1.);
  vN = uCamR * (mat3(uTool) * n);
  vP = uCam + uCamR * p.xyz;
  vA = aP.w / 32767.;
  gl_Position = uProj * p;
  gl_Position.z = gl_Position.z * .04 - gl_Position.w * .95;
}`;

export const toolFS = COMMON + LIGHT + FIN + PACKED.slice(PACKED.indexOf('float shade')) + OUT + /* glsl */ `
in vec3 vP;
in vec3 vN;
in float vA;
flat in float vM;
uniform float uHot;
void main() {
  vec3 n = normalize(vN);
  float ao = shade(vA);
  vec3 c;
  if (vM < .5) c = vec3(.24, .1, .04) * (stoneLit(vP, n) * 1.4 + .22) * ao;
  else if (vM < 1.5) c = metal(vP, n, vec3(.46, .5, .59), ao) + .012;
  else if (vM < 2.5) c = metal(vP, n, vec3(1., .66, .24), ao);
  else if (vM < 3.5) c = vec3(.2, .03, .045) * (stoneLit(vP, n) * 1.4 + .22) * ao;
  else if (vM < 4.5) c = vec3(1., .42, .08) * 1.4;
  else if (vM < 5.5) c = vec3(.13, .07, .04) * (stoneLit(vP, n) * 1.5 + .25) * ao;
  else c = metal(vP, n, vec3(1., .08, .12), 1.) * 1.4 + vec3(.1, 0., .01);
  // Once the forge burns, the steel never cools down again.
  if (vM > .5 && vM < 1.5) c = c * (1. - .72 * uHot) + vec3(.62, .07, .004) * uHot * (.75 + .25 * sin(uTime * 2.6)) * ao;
  o = vec4(fin(c, vP), 1.);
}`;

// Only depth is wanted here: what the sun sees first.
export const depthFS = 'precision highp float;\nvoid main() {}';

export const aoVS = /* glsl */ `
precision highp float;
in vec3 position;
in vec2 aTile;
void main() {
  vec2 cell = aTile * 32. + 16. + position.xy * 16.;
  gl_Position = vec4(cell / 256. - 1., 0., 1.);
}`;

// Worked out once per square of ground, again only when gold moves.
// x: how much of the sky it sees. y: how much of the nearest fire.
export const aoFS = COMMON + OUT + /* glsl */ `
uniform sampler2D uWall;
void main() {
  vec2 p = (gl_FragCoord.xy * .25) - HALF;
  float h = H(p);
  float open = 0.;
  for (int i = 0; i < 10; i++) {
    float a = float(i) * .6283 + .3;
    vec2 d = vec2(cos(a), sin(a));
    float up = 0.;
    up = max(up, (H(p + d * .4) - h) / .55);
    up = max(up, (H(p + d * 1.) - h) / 1.1);
    up = max(up, (H(p + d * 2.1) - h) / 2.2);
    up = max(up, (H(p + d * 4.2) - h) / 4.4);
    up = max(up, (H(p + d * 7.5) - h) / 8.);
    open += 1. - up / sqrt(1. + up * up);
  }
  open *= .1;
  float wall = textureLod(uWall, (p + HALF) / SIZE, 0.).r;
  float ao = mix(.12, 1., open * open) * mix(.5, 1., smoothstep(-.1, 2.2, wall));
  // A ray climbs from the ground to where most of the light is.
  vec4 L = textureLod(uLM, (p + HALF) / SIZE, 0.);
  float sure = clamp(length(L.xy) / max(L.w, .01), 0., 1.);
  vec2 to = L.xy / max(length(L.xy), .001);
  float rise = max(15. - h, 1.) / max(L.z, 3.);
  float see = 1.;
  for (int i = 1; i < 18; i++) {
    float s = float(i * i) * .035 + float(i) * .1;
    if (s > L.z) break;
    float clear = h + .06 + s * rise - H(p + to * s);
    see = min(see, .5 + clear * 2.6 / (s + .4));
  }
  see = smoothstep(0., 1., see);
  o = vec4(ao, mix(1., see, sure * .92), 0., 1.);
}`;

// A dark spot under each thing, and its long shadow away from the fire.
export const feetVS = COMMON + /* glsl */ `
in vec3 position;
in vec4 aFoot;
out vec2 v;
flat out vec3 vS;
void main() {
  vec4 L = textureLod(uLM, (aFoot.xy + HALF) / SIZE, 0.);
  float m = length(L.xy);
  vec2 d = m > .001 ? -L.xy / m : vec2(0., 1.);
  float size = aFoot.z;
  float sure = clamp(m / max(L.w, .01), 0., 1.);
  float far = clamp(L.z / max(15. - H(aFoot.xy), 3.), .5, 2.4) * 1.45 * size;
  float r = .95 * size;
  vec2 q = vec2(position.x * r, mix(-r, far + r * .7, position.y * .5 + .5));
  v = q / size;
  vS = vec3(far / size, sure, aFoot.w);
  vec2 p = aFoot.xy + vec2(d.y, -d.x) * q.x + d * q.y;
  gl_Position = vec4((p - uFeetAt.xy) * uFeetAt.z * 2., 0., 1.);
}`;

export const feetFS = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 o;
in vec2 v;
flat in vec3 vS;
void main() {
  float d = length(v);
  float under = 1. - .8 * smoothstep(.85, .1, d) * vS.z;
  // The shadow starts sharp at the boots and blurs further out.
  float s = clamp(v.y / vS.x, 0., 1.);
  float soft = .05 + .3 * s;
  float wide = mix(.27, .33, smoothstep(0., .4, s)) * (s > .72 ? sqrt(max(0., 1. - pow((s - .72) / .34, 2.))) : 1.);
  float in1 = 1. - smoothstep(wide - soft * .6, wide + soft, abs(v.x));
  in1 *= smoothstep(-.12, .06, v.y) * (1. - smoothstep(vS.x * .86, vS.x + .3, v.y));
  o = vec4(under, 1. - in1 * vS.y * vS.z * .85, 1., 1.);
}`;

// Grows a smaller picture to full size along its edges, not across them.
// After AMD FidelityFX Super Resolution 1 (MIT licence).
export const growVS = `in vec3 position;
void main() { gl_Position = vec4(position.xy, 0., 1.); }`;

export const growFS = /* glsl */ `
precision highp float;
precision highp sampler2D;
layout(location = 0) out vec4 o;
uniform sampler2D uPic;
uniform vec4 uSize;
void turn(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e) {
  float x = d - b;
  float y = e - a;
  dir += vec2(x, y) * w;
  float lx = clamp(abs(x) / max(max(abs(d - c), abs(c - b)), 1e-5), 0., 1.);
  float ly = clamp(abs(y) / max(max(abs(e - c), abs(c - a)), 1e-5), 0., 1.);
  len += (lx * lx + ly * ly) * w;
}
vec3 sum = vec3(0.);
float all = 0.;
void tap(vec2 off, vec2 dir, vec2 len, float lob, float clp, vec3 c) {
  vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len;
  float d2 = min(dot(v, v), clp);
  float wb = .4 * d2 - 1.;
  float wa = lob * d2 - 1.;
  wb = 1.5625 * wb * wb - .5625;
  float w = wb * wa * wa;
  sum += c * w;
  all += w;
}
vec3 at(ivec2 p, int x, int y) {
  return texelFetch(uPic, clamp(p + ivec2(x, y), ivec2(0), ivec2(uSize.xy) - 1), 0).rgb;
}
float lum(vec3 c) { return c.g + .5 * (c.r + c.b); }
void main() {
  vec2 q = gl_FragCoord.xy * uSize.zw - .5;
  ivec2 p = ivec2(floor(q));
  vec2 f = q - floor(q);
  vec3 b = at(p, 0, -1);
  vec3 c = at(p, 1, -1);
  vec3 e = at(p, -1, 0);
  vec3 m = at(p, 0, 0);
  vec3 g = at(p, 1, 0);
  vec3 h = at(p, 2, 0);
  vec3 i = at(p, -1, 1);
  vec3 j = at(p, 0, 1);
  vec3 k = at(p, 1, 1);
  vec3 l = at(p, 2, 1);
  vec3 n = at(p, 0, 2);
  vec3 r = at(p, 1, 2);
  float lm = lum(m);
  float lg = lum(g);
  float lj = lum(j);
  float lk = lum(k);
  vec2 dir = vec2(0.);
  float len = 0.;
  turn(dir, len, (1. - f.x) * (1. - f.y), lum(b), lum(e), lm, lg, lj);
  turn(dir, len, f.x * (1. - f.y), lum(c), lm, lg, lum(h), lk);
  turn(dir, len, (1. - f.x) * f.y, lm, lum(i), lj, lk, lum(n));
  turn(dir, len, f.x * f.y, lg, lj, lk, lum(l), lum(r));
  float d2 = dot(dir, dir);
  dir = d2 < 3e-5 ? vec2(1., 0.) : dir * inversesqrt(d2);
  len *= .5;
  len *= len;
  float wide = 1. / max(abs(dir.x), abs(dir.y));
  vec2 l2 = vec2(1. + (wide - 1.) * len, 1. - .5 * len);
  float lob = .5 - .29 * len;
  float clp = 1. / lob;
  tap(vec2(0., -1.) - f, dir, l2, lob, clp, b);
  tap(vec2(1., -1.) - f, dir, l2, lob, clp, c);
  tap(vec2(-1., 0.) - f, dir, l2, lob, clp, e);
  tap(-f, dir, l2, lob, clp, m);
  tap(vec2(1., 0.) - f, dir, l2, lob, clp, g);
  tap(vec2(2., 0.) - f, dir, l2, lob, clp, h);
  tap(vec2(-1., 1.) - f, dir, l2, lob, clp, i);
  tap(vec2(0., 1.) - f, dir, l2, lob, clp, j);
  tap(vec2(1., 1.) - f, dir, l2, lob, clp, k);
  tap(vec2(2., 1.) - f, dir, l2, lob, clp, l);
  tap(vec2(0., 2.) - f, dir, l2, lob, clp, n);
  tap(vec2(1., 2.) - f, dir, l2, lob, clp, r);
  vec3 lo = min(min(m, g), min(j, k));
  vec3 hi = max(max(m, g), max(j, k));
  o = vec4(clamp(sum / all, lo, hi), 1.);
}`;
