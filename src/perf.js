import { COINS_PER_M3 } from './world.js';

const KEYS = [
  ['cull', 'Z', 'Skip what is off screen'],
  ['hide', 'H', 'Skip what a dune hides'],
  ['lod', 'X', 'Less detail far away'],
  ['partial', 'C', 'Send only changed gold'],
  ['dynres', 'V', 'Adaptive resolution'],
];

// Live numbers plus switches, so each trick can be turned off and felt.
export class Perf {
  constructor(app) {
    this.app = app;
    this.el = document.getElementById('perf');
    this.open = false;
    this.times = new Float32Array(512);
    this.sorted = new Float32Array(512);
    this.n = 0;
    this.i = 0;
    this.cpu = 0;
    this.next = 0;
    this.period = 16.7;
    this.wait = 0;
    this.run = null;
    this.fields = {};
    this.build();
  }

  build() {
    const rows = ['1% low', 'CPU per frame', 'GPU per frame', 'Draw calls', 'Triangles', 'Coins drawn', 'Coins in the hall', 'Dwarves', 'Gold sent', 'Coins recomputed', 'Resolution', 'Squares behind dunes'];
    let h = '<div class="big"><span id="pFps">0</span> fps</div><dl>';
    rows.forEach((r, i) => {
      h += `<dt>${r}</dt><dd id="p${i}"></dd>`;
    });
    h += '</dl>';
    for (const [id, k, label] of KEYS) {
      h += `<button type="button" data-f="${id}"><span>${k}  ${label}</span><b id="f-${id}">on</b></button>`;
    }
    h += '<button type="button" data-f="bench"><span>N  Benchmark, 12 seconds</span><b>run</b></button>';
    h += '<p id="bench"></p>';
    this.el.innerHTML = h;
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) {
        this.act(b.dataset.f);
      }
    });
    for (let i = 0; i < rows.length; i++) {
      this.fields[i] = document.getElementById(`p${i}`);
    }
    this.fps = document.getElementById('pFps');
    this.out = document.getElementById('bench');
  }

  toggle() {
    this.open = !this.open;
    this.el.hidden = !this.open;
  }

  key(k) {
    if (!this.open) {
      return false;
    }
    const f = KEYS.find((q) => q[1].toLowerCase() === k);
    const id = f ? f[0] : k === 'n' ? 'bench' : '';
    if (id) {
      this.act(id);
    }
    return id !== '';
  }

  act(id) {
    const { view } = this.app;
    if (id === 'bench') {
      this.bench();
      return;
    }
    this.set(id, !view.flags[id]);
  }

  set(id, on) {
    const { view } = this.app;
    view.flags[id] = on;
    document.getElementById(`f-${id}`).textContent = on ? 'on' : 'off';
    if (id === 'dynres' && !on) {
      view.scale = view.most;
      view.applyScale();
    }
  }

  // Flies the same path twice: every trick on, then every trick off.
  bench() {
    if (this.run) {
      return;
    }
    this.keep = { ...this.app.view.flags };
    this.run = { t: 0, phase: 0, res: [], times: [], gpu: [], cpu: [] };
    for (const k of KEYS) {
      this.set(k[0], true);
    }
    this.out.textContent = 'Everything on...';
  }

  stepBench(dt, cpu) {
    const r = this.run;
    r.t += dt;
    if (r.t > 0.7) {
      r.times.push(dt * 1000);
      r.gpu.push(this.app.view.gpuLast || 0);
      r.cpu.push(cpu);
    }
    if (r.t < 6) {
      return;
    }
    r.res.push(summary(r));
    r.t = 0;
    r.times = [];
    r.gpu = [];
    r.cpu = [];
    r.phase++;
    if (r.phase === 1) {
      for (const k of KEYS) {
        this.set(k[0], false);
      }
      this.out.textContent = 'Everything off...';
      return;
    }
    for (const k of KEYS) {
      this.set(k[0], this.keep[k[0]]);
    }
    this.out.textContent = `On: ${r.res[0].text}\nOff: ${r.res[1].text}`;
    this.result = r.res;
    this.run = null;
  }

  sample(dt, cpu) {
    this.times[this.i] = dt * 1000;
    this.i = (this.i + 1) % 512;
    this.n = Math.min(512, this.n + 1);
    this.cpu += (cpu - this.cpu) * 0.06;
    if (this.run) {
      this.stepBench(dt, cpu);
    }
  }

  update(now) {
    if (now < this.next) {
      return;
    }
    this.next = now + 0.4;
    const n = this.n;
    this.sorted.fill(1e9);
    this.sorted.set(this.times.subarray(0, n));
    this.sorted.sort();
    this.period = Math.max(6.9, Math.min(16.8, this.sorted[(n * 0.2) | 0]));
    const mid = this.sorted[(n * 0.5) | 0];
    const slow = this.sorted[Math.min(n - 1, (n * 0.99) | 0)];
    this.adapt(mid);
    this.app.settings.tell(Math.round(1000 / mid));
    if (!this.open) {
      return;
    }
    const { view, game } = this.app;
    const s = view.stats;
    const f = this.fields;
    this.fps.textContent = Math.round(1000 / mid);
    f[0].textContent = `${Math.round(1000 / slow)} fps`;
    f[1].textContent = `${this.cpu.toFixed(2)} ms`;
    f[2].textContent = view.timer ? `${view.gpuMs.toFixed(1)} ms` : 'not reported';
    f[3].textContent = s.calls;
    f[4].textContent = s.tris.toLocaleString('en');
    f[5].textContent = s.coins.toLocaleString('en');
    const coins = (game.startVolume - game.gold.removed) * COINS_PER_M3;
    f[6].textContent = Math.round(coins).toLocaleString('en');
    f[7].textContent = `${s.dwarves.toLocaleString('en')} of ${game.crewN.toLocaleString('en')}`;
    f[8].textContent = `${(s.upload / 1024).toFixed(0)} KB`;
    f[9].textContent = s.fresh.toLocaleString('en');
    f[10].textContent = `${Math.round(view.scale * 100)}%`;
    f[11].textContent = s.hidden;
  }

  // Trades sharpness for speed in small steps, with a pause between.
  adapt(mid) {
    const { view } = this.app;
    if (!view.flags.dynres || this.n < 60 || !document.hasFocus()) {
      return;
    }
    this.wait -= 0.4;
    if (this.wait > 0) {
      return;
    }
    // Without an answer from the card yet, wait for one.
    if (view.timer && view.gpuFive.length < 3) {
      return;
    }
    const cost = view.timer ? view.gpuMs : mid;
    const budget = this.app.settings.budget(this.period);
    if (cost > budget * 0.95) {
      if (view.scale > view.least + 0.01) {
        view.scale = Math.max(view.least, view.scale - 0.1);
        view.applyScale();
        this.wait = 0.8;
      } else {
        // Sharp enough no more: simpler light and fewer coins come first.
        this.wait = this.app.settings.easier() ? 2 : 0.8;
      }
      return;
    }
    if (view.scale > view.most - 0.01 && view.timer) {
      this.app.settings.finer(cost);
    }
    const grow = ((view.scale + 0.1) / view.scale) ** 2;
    if (view.scale < view.most - 0.001 && cost * grow < budget * 0.75) {
      view.scale = Math.min(view.most, view.scale + 0.1);
      view.applyScale();
      this.wait = 3;
    }
  }
}

function summary(r) {
  const t = r.times.slice().sort((a, b) => a - b);
  const avg = t.reduce((a, b) => a + b, 0) / t.length;
  const low = t[Math.floor(t.length * 0.99)];
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const gpu = mean(r.gpu);
  const cpu = mean(r.cpu);
  return {
    fps: 1000 / avg,
    low: 1000 / low,
    gpu,
    cpu,
    text: `${Math.round(1000 / avg)} fps, 1% low ${Math.round(1000 / low)}, GPU ${gpu.toFixed(1)} ms`,
  };
}
