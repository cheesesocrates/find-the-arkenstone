// Adds up sub-frames in true light, then grades the finished picture.
const VS = `#version 300 es
in vec2 p;
out vec2 v;
void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

// Undoes the game's tone curve, so bright streaks stay bright in the blur.
const ADD = `#version 300 es
precision highp float;
uniform sampler2D t;
in vec2 v;
out vec4 o;
void main() {
  vec3 c = texture(t, v).rgb;
  c = min(c * c, vec3(.985));
  o = vec4(-log(1. - c) / 1.15, 1.);
}`;

const GRADE = `#version 300 es
precision highp float;
uniform sampler2D t;
uniform vec4 shock;
uniform vec4 fx;
uniform vec3 tint;
uniform float seed;
in vec2 v;
out vec4 o;
vec3 get(vec2 p) { vec4 c = texture(t, p); return c.rgb / max(c.a, 1.); }
void main() {
  vec2 a = vec2(1.7778, 1.);
  vec2 q = (v - shock.xy) * a;
  float d = length(q);
  // A ring of pressed air runs over the picture.
  float w = d - shock.z;
  vec2 push = q / max(d, .001) * exp(-w * w * 90.) * shock.w / a;
  vec2 p = v - push;
  vec2 c = v - .5;
  float r2 = dot(c, c);
  float ab = fx.x * (.35 + r2 * 3.);
  vec3 s = vec3(get(p - c * ab).r, get(p).g, get(p + c * ab).b);
  s *= fx.y * tint;
  s *= 1. - fx.z * smoothstep(.12, .75, r2 * 1.5);
  s = 1. - exp(-s * 1.15);
  s = sqrt(s);
  // A touch more bite: deep shadows, clean lights.
  float l = dot(s, vec3(.3, .59, .11));
  s = mix(vec3(l), s, 1.08);
  s = mix(s, s * s * (3. - 2. * s), .32);
  s = mix(s, vec3(1., .97, .9), fx.w);
  float n = fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(s + (n - .5) * .012, 1.);
}`;

export class Lens {
  constructor(from) {
    this.from = from;
    this.w = from.width;
    this.h = from.height;
    this.canvas = new OffscreenCanvas(this.w, this.h);
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    this.gl = gl;
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    this.addP = this.make(ADD);
    this.gradeP = this.make(GRADE);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.src = this.tex();
    this.sum = this.tex();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.w, this.h, 0, gl.RGBA, gl.FLOAT, null);
    this.fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sum, 0);
    gl.getExtension('EXT_float_blend');
    gl.viewport(0, 0, this.w, this.h);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }

  tex() {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
      gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    }
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    }
    return t;
  }

  make(fs) {
    const gl = this.gl;
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(s));
      }
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    return p;
  }

  clear() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  add() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.bindTexture(gl.TEXTURE_2D, this.src);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.from);
    gl.useProgram(this.addP);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  }

  shoot(f, look) {
    const gl = this.gl;
    const p = this.gradeP;
    const s = f.shock ?? [0.5, 0.5, 0, 0];
    const tint = f.tint ?? look.tint ?? [1, 1, 1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, this.sum);
    gl.useProgram(p);
    gl.uniform4f(gl.getUniformLocation(p, 'shock'), ...s);
    gl.uniform4f(gl.getUniformLocation(p, 'fx'), f.split ?? 0.0016, f.light, look.edge ?? 0.45, f.white ?? 0);
    gl.uniform3f(gl.getUniformLocation(p, 'tint'), ...tint);
    gl.uniform1f(gl.getUniformLocation(p, 'seed'), f.n % 97);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.canvas.convertToBlob({ type: 'image/jpeg', quality: 0.95 });
  }
}
