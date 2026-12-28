// All sound is synthesised once into buffers, then only replayed.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.level = 1;
    this.slideLevel = 0;
    this.last = 0;
    this.busy = 0;
    this.lately = new Map();
  }

  start() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      return;
    }
    const c = new Ctx();
    this.ctx = c;
    this.out = c.createGain();
    this.out.gain.value = 0.55 * this.level;
    const comp = c.createDynamicsCompressor();
    this.out.connect(comp);
    comp.connect(c.destination);
    this.clinks = [];
    for (let i = 0; i < 8; i++) {
      this.clinks.push(this.make(0.22, clink(3300 + i * 420 + Math.random() * 200)));
    }
    this.thud = this.make(0.3, (t) => Math.sin(420 * t * Math.exp(-t * 9)) * Math.exp(-t * 16) + (Math.random() - 0.5) * Math.exp(-t * 42) * 0.7);
    this.crunch = this.make(0.35, pour(90, 0.35, 0.1));
    this.anvil = this.make(1.4, (t) => bell(t, 880, 5) + (Math.random() - 0.5) * Math.exp(-t * 90));
    this.boom = this.make(0.8, (t) => (Math.sin(300 * t * Math.exp(-t * 5)) * 0.9 + (Math.random() - 0.5) * 0.7) * Math.exp(-t * 7));
    this.noon = this.make(5, (t) => bell(t, 98, 0.7) * 0.9 + bell(t, 147, 1.1) * 0.35);
    this.roar = this.make(3.4, roar());
    this.snap = this.make(0.25, (t) => ((Math.random() - 0.5) * Math.exp(-t * 60) * 1.6 + bell(t, 1650, 26) * 0.5) * (1 + 0.6 * Math.exp(-((t - 0.03) ** 2) * 9e4)));
    this.shatter = this.make(1.1, shatter());
    this.warHorn = this.make(2.6, horn());
    this.voices = [104, 122, 92, 137].map((f) => this.make(0.17, grunt(f)));
    this.star = this.make(6, (t) => {
      let s = 0;
      for (const [f, d] of [[261.6, 0], [392, 0.12], [523.2, 0.24], [784, 0.4], [1174.6, 0.6], [1568, 0.85]]) {
        s += t > d ? bell(t - d, f, 0.8) * 0.45 : 0;
      }
      return s * Math.min(1, (6 - t) * 0.5);
    });
    this.quack = this.make(0.3, quack());
    this.fall = this.make(1.3, fall());
    this.pluck = this.make(0.5, (t) => (Math.sin(2765 * t) + 0.55 * Math.sin(5530 * t) * Math.exp(-t * 5) + 0.35 * Math.sin(8294 * t) * Math.exp(-t * 9)) * Math.exp(-t * 7) * Math.min(1, t * 300) * 0.5);
    const loop = c.createBufferSource();
    loop.buffer = this.make(3, pour(1500, 3, 3));
    loop.loop = true;
    this.slide = c.createGain();
    this.slide.gain.value = 0;
    loop.connect(this.slide);
    this.slide.connect(this.out);
    loop.start();
  }

  make(sec, f) {
    const r = this.ctx.sampleRate;
    const b = this.ctx.createBuffer(1, Math.floor(sec * r), r);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = f(i / r);
    }
    return b;
  }

  // How loud everything is, from 0 to 1.
  setLevel(v) {
    this.level = v;
    if (this.out) {
      this.out.gain.value = 0.55 * v;
    }
  }

  play(buf, gain, rate = 1, delay = 0) {
    if (!this.ctx || this.muted) {
      return;
    }
    // The same sound twice in a blink, or too many at once, only crackles.
    const at = this.ctx.currentTime + delay;
    if (this.busy > 26 || Math.abs(at - (this.lately.get(buf) ?? -9)) < 0.028) {
      return;
    }
    this.lately.set(buf, at);
    this.busy++;
    const s = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    s.onended = () => {
      this.busy--;
      g.disconnect();
    };
    s.buffer = buf;
    s.playbackRate.value = rate;
    g.gain.value = gain;
    s.connect(g);
    g.connect(this.out);
    s.start(at);
  }

  // A jig: fiddle over drum and stamp, twelve seconds long.
  jig() {
    if (!this.ctx || this.muted) {
      return;
    }
    const at = this.ctx.currentTime + 0.05;
    const beat = 0.125;
    const note = (buf, gain, rate, step) => {
      const s = this.ctx.createBufferSource();
      const g = this.ctx.createGain();
      s.buffer = buf;
      s.playbackRate.value = rate;
      g.gain.value = gain;
      s.connect(g);
      g.connect(this.out);
      s.onended = () => g.disconnect();
      s.start(at + step * beat);
    };
    for (let i = 0; i < 96; i++) {
      const n = JIG[i % JIG.length];
      if (n !== null) {
        note(this.pluck, 0.42, 2 ** (n / 12), i);
      }
      if (i % 6 === 0) {
        note(this.thud, 0.5, 0.75, i);
        note(this.pluck, 0.34, 2 ** ((BASS[((i / 6) | 0) % BASS.length] - 12) / 12), i);
      } else if (i % 6 === 3) {
        note(this.crunch, 0.3, 1.5, i);
      }
    }
  }

  clink(n, gain) {
    if (!this.ctx) {
      return;
    }
    for (let i = 0; i < n; i++) {
      const b = this.clinks[(Math.random() * 8) | 0];
      this.play(b, gain * (0.5 + Math.random() * 0.5), 0.85 + Math.random() * 0.4, i * 0.035 + Math.random() * 0.03);
    }
  }

  dig(tool, up = 1) {
    if (!this.ctx) {
      return;
    }
    this.play(tool > 2 ? this.boom : this.thud, 0.35 + tool * 0.06, (1.15 - tool * 0.08) * up);
    this.play(this.crunch, 0.4, 0.9 + Math.random() * 0.2);
    this.clink(3 + tool, 0.13);
  }

  // Greg talks in short gruff syllables; every Greg has his own pitch.
  mumble(who, n) {
    if (!this.ctx) {
      return;
    }
    for (let i = 0; i < n; i++) {
      const v = this.voices[(Math.random() * 4) | 0];
      this.play(v, 0.42, 0.86 + ((who * 37) % 10) * 0.045 + Math.random() * 0.16, i * 0.12);
    }
  }

  // The hiss of sliding gold, for gold that you moved yourself.
  setSlide(v) {
    if (!this.ctx) {
      return;
    }
    const want = this.muted ? 0 : Math.min(0.2, Math.sqrt(v) * 0.14);
    this.slideLevel += (want - this.slideLevel) * 0.12;
    if (Math.abs(this.slideLevel - this.last) > 0.004) {
      this.last = this.slideLevel;
      this.slide.gain.setTargetAtTime(this.slideLevel, this.ctx.currentTime, 0.04);
    }
  }
}

function clink(f) {
  return (t) => {
    const e = Math.exp(-t * 34);
    return (Math.sin(6.283 * f * t) + 0.6 * Math.sin(6.283 * f * 1.52 * t) + 0.35 * Math.sin(6.283 * f * 2.31 * t)) * e * 0.5;
  };
}

function bell(t, f, d) {
  return (Math.sin(6.283 * f * t) * Math.exp(-t * d) + 0.5 * Math.sin(6.283 * f * 2.76 * t) * Math.exp(-t * d * 2) + 0.25 * Math.sin(6.283 * f * 5.4 * t) * Math.exp(-t * d * 4)) * 0.5;
}

function pour(n, len, fade) {
  const hits = [];
  for (let i = 0; i < n; i++) {
    hits.push([Math.random() * len, 2600 + Math.random() * 5200, 0.04 + Math.random() * 0.12]);
  }
  hits.sort((a, b) => a[0] - b[0]);
  let first = 0;
  return (t) => {
    while (first < n && hits[first][0] < t - 0.09) {
      first++;
    }
    let s = (Math.random() - 0.5) * 0.05;
    for (let i = first; i < n && hits[i][0] <= t; i++) {
      const d = t - hits[i][0];
      s += Math.sin(6.283 * hits[i][1] * d) * Math.exp(-d * 60) * hits[i][2];
    }
    return s * (fade < len ? Math.exp(-t / fade) : 1) * 2.4;
  };
}

// A low growl: three rough saws pushed through a slow swell of noise.
function roar() {
  let low = 0;
  let ph = 0;
  return (t) => {
    const e = Math.min(1, t * 2.2) * Math.min(1, (3.4 - t) * 0.8);
    const f = 58 + 34 * Math.sin(Math.min(1, t / 1.4) * 3.14) + 5 * Math.sin(t * 61);
    ph += f / 44100;
    const saw = ((ph % 1) * 2 - 1) * 0.5 + (((ph * 1.51) % 1) * 2 - 1) * 0.3;
    low += ((Math.random() - 0.5) * 2 - low) * 0.12;
    return Math.tanh((saw * (0.7 + 0.3 * Math.sin(t * 190)) + low * 1.4) * 1.6) * e * 0.8;
  };
}

// A slab of gold coming apart: a crack, then ringing pieces.
function shatter() {
  const bits = [];
  for (let i = 0; i < 26; i++) {
    bits.push([Math.random() ** 2 * 0.5, 700 + Math.random() * 2900, 9 + Math.random() * 16]);
  }
  return (t) => {
    let s = (Math.random() - 0.5) * Math.exp(-t * 26) * 1.5;
    s += Math.sin(230 * t * Math.exp(-t * 6)) * Math.exp(-t * 11) * 0.9;
    for (const [d, f, k] of bits) {
      s += t > d ? bell(t - d, f, k) * 0.2 : 0;
    }
    return s * 0.8;
  };
}

function horn() {
  let ph = 0;
  return (t) => {
    const e = Math.min(1, t * 7) * Math.min(1, (2.6 - t) * 2.2);
    const f = t < 0.5 ? 116 : 174 + 2 * Math.sin(t * 31);
    ph += f / 44100;
    let s = 0;
    for (let k = 1; k < 8; k++) {
      s += Math.sin(6.283 * ph * k) / k ** 1.15;
    }
    return Math.tanh(s * 0.9) * e * 0.5;
  };
}

function grunt(f) {
  return (t) => {
    const e = Math.sin(Math.min(1, t / 0.17) * 3.1416);
    const p = f * (1 + 0.16 * Math.cos(t * 19));
    let s = 0;
    for (let k = 1; k < 14; k++) {
      const hz = p * k;
      const mouth = Math.exp(-(((hz - 520) / 190) ** 2)) + 0.6 * Math.exp(-(((hz - 1080) / 260) ** 2));
      s += Math.sin(6.283 * hz * t) * (0.12 + mouth);
    }
    return s * e * 0.34;
  };
}

// Half steps above A, one for each short beat of six.
const JIG = [0, 3, 7, 12, 7, 3, 5, 8, 12, 10, 7, 5, 3, 7, 10, 15, 10, 7, 8, 7, 5, 7, null, 7, 12, 12, 10, 12, 15, 12, 10, 8, 7, 8, 5, 3, 0, 3, 7, 5, 2, -2, 0, null, 0, 0, null, null];
const BASS = [0, -4, 3, -5, 0, 3, -2, 0];

// Nose, throat and not much thought.
function quack() {
  let ph = 0;
  return (t) => {
    const f = 330 - 420 * t + 26 * Math.sin(t * 190);
    ph += f / 48000;
    const saw = (ph % 1) * 2 - 1;
    const wah = Math.sin(6.283 * 1150 * t) * 0.5 + 0.6;
    return saw * wah * Math.min(1, t * 90) * Math.exp(-((t / 0.17) ** 4)) * 0.75;
  };
}

// A long way down: a whistle that drops all the way.
function fall() {
  let ph = 0;
  return (t) => {
    ph += (1500 * Math.exp(-t * 1.25) + 18 * Math.sin(t * 40)) / 48000;
    return Math.sin(6.283 * ph) * Math.min(1, t * 12) * Math.min(1, (1.3 - t) * 6) * 0.35;
  };
}
