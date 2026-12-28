import gsap from 'gsap';

const $ = (id) => document.getElementById(id);
const KEY = 'ark-settings-2';
const ORDER = ['low', 'medium', 'high', 'ultra'];
// size 0 lets the game pick between least and most.
// The new shadows and light shafts cost the most: only Ultra has them.
const SETS = {
  low: { size: 0, least: 0.5, most: 0.75, samples: 0, shadows: 0, shafts: 0, lod: 2, crowd: 0, bits: 0.4 },
  medium: { size: 0, least: 0.6, most: 1, samples: 2, shadows: 0, shafts: 0, lod: 1.4, crowd: 1, bits: 1 },
  high: { size: 0, least: 0.75, most: 1, samples: 4, shadows: 0, shafts: 0, lod: 1, crowd: 1, bits: 1 },
  ultra: { size: 1, least: 1, most: 1, samples: 4, shadows: 2, shafts: 1, lod: 0.8, crowd: 1, bits: 1 },
};
const START = 'medium';
const QUALITY = [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']];
const ROWS = [
  ['size', 'Resolution', [[0, 'Auto'], [0.5, '50%'], [0.75, '75%'], [1, '100%']]],
  ['samples', 'Smooth edges', [[0, 'Off'], [2, '2×'], [4, '4×'], [8, '8×']]],
  ['shadows', 'Shadows', [[0, 'Off'], [1, 'Simple'], [2, 'Full']]],
  ['shafts', 'Light shafts', [[0, 'Off'], [1, 'On']]],
  ['lod', 'Coins', [[2, 'Few'], [1.4, 'Some'], [1, 'Many'], [0.8, 'Most']]],
  ['bits', 'Flying coins', [[0.2, 'Few'], [0.4, 'Some'], [1, 'All']]],
  ['crowd', 'Dwarves', [[0, 'Near ones'], [1, 'All']]],
  ['cap', 'Frame limit', [[0, 'None'], [30, '30'], [60, '60'], [120, '120']]],
];
// Sliders: least, most, step and how the number reads.
const SLIDES = [
  ['sound', 'Sound', 0, 100, 5, '%'],
  ['mouse', 'Mouse speed', 20, 300, 10, '%'],
  ['fov', 'Field of view', 55, 95, 1, '°'],
];
const OWN = { sound: 100, mouse: 100, fov: 72 };

// All settings, kept on this computer between visits.
export class Settings {
  constructor(app) {
    this.app = app;
    this.el = $('graphics');
    this.open = false;
    this.quality = 'auto';
    this.level = START;
    this.now = { ...SETS[START], cap: 0 };
    this.own = { ...OWN };
    // Auto may go up a set, but not back up after it had to go down.
    this.fell = false;
    this.spare = 0;
    this.read();
    this.build();
    this.apply();
  }

  read() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.now && SETS[s.level]) {
        this.quality = s.quality;
        this.level = s.level;
        Object.assign(this.now, SETS[s.level]);
        for (const k in this.now) {
          // A named set always means what it means today.
          if ((s.quality === 'own' || k === 'cap') && Number.isFinite(s.now[k])) {
            this.now[k] = s.now[k];
          }
        }
        for (const k in this.own) {
          this.own[k] = Number.isFinite(s.own?.[k]) ? s.own[k] : this.own[k];
        }
      }
    } catch {
      // Blocked storage only means the choice is not remembered.
    }
  }

  keep() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ quality: this.quality, level: this.level, now: this.now, own: this.own }));
    } catch {
      // Same as above.
    }
  }

  build() {
    const row = (id, name, list) => {
      const all = list.map(([v, t]) => `<button type="button" data-k="${id}" data-v="${v}">${t}</button>`).join('');
      return `<div class="set" role="group" aria-label="${name}"><span>${name}</span>${all}</div>`;
    };
    const slide = ([id, name, a, b, step]) => `<label class="set"><span>${name}</span><input type="range" data-s="${id}" min="${a}" max="${b}" step="${step}" value="${this.own[id]}"><output id="own-${id}"></output></label>`;
    $('sets').innerHTML = SLIDES.map(slide).join('') + row('quality', 'Graphics', QUALITY) + ROWS.map((r) => row(...r)).join('');
    $('sets').addEventListener('input', (e) => {
      const id = e.target.dataset.s;
      if (id) {
        this.own[id] = Number(e.target.value);
        this.applyOwn();
        this.keep();
      }
    });
    this.nameChip();
    $('sets').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) {
        this.pick(b.dataset.k, b.dataset.v);
        gsap.fromTo(b, { y: -5 }, { y: 0, duration: 0.3, ease: 'back.out(3)' });
      }
    });
  }

  pick(k, v) {
    if (k === 'quality') {
      this.quality = v;
      this.level = v === 'auto' ? START : v;
      this.fell = false;
      Object.assign(this.now, SETS[this.level]);
    } else {
      this.now[k] = Number(v);
      if (k !== 'cap') {
        this.quality = 'own';
      }
    }
    this.apply();
    this.keep();
  }

  apply() {
    const n = this.now;
    const s = SETS[this.level];
    const least = n.size || s.least;
    const most = n.size || s.most;
    this.app.view.setQuality({ ...n, least, most });
    this.applyOwn();
    for (const b of $('sets').querySelectorAll('button')) {
      const on = b.dataset.k === 'quality' ? b.dataset.v === this.quality : Number(b.dataset.v) === n[b.dataset.k];
      b.setAttribute('aria-pressed', on);
    }
    const auto = $('sets').querySelector('[data-v="auto"]');
    auto.textContent = this.quality === 'auto' ? `Auto (${this.level})` : 'Auto';
  }

  // How long one picture may take before it gets smaller, in ms.
  budget(period) {
    if (this.now.cap > 0) {
      return (1000 / this.now.cap) * 0.85;
    }
    // Leaves room to spare, so the slowest pictures stay above 60 too.
    // A fast screen gets its full speed, as before.
    return Math.min(9.5, period);
  }

  // On Auto, a computer that still cannot keep up gets the next set down.
  easier() {
    const i = ORDER.indexOf(this.level);
    if (this.quality !== 'auto' || i <= 0) {
      return false;
    }
    this.fell = true;
    this.move(ORDER[i - 1]);
    return true;
  }

  // With a lot of time to spare for a while, Auto goes one set up.
  finer(ms) {
    if (this.quality !== 'auto' || this.level !== 'medium' || this.fell || this.now.cap > 0) {
      return;
    }
    this.spare = ms < 4 ? this.spare + 1 : 0;
    if (this.spare > 8) {
      this.move('high');
    }
  }

  move(level) {
    this.level = level;
    Object.assign(this.now, SETS[level]);
    this.apply();
    this.keep();
  }

  applyOwn() {
    const { view, sound } = this.app;
    sound.setLevel(this.own.sound / 100);
    view.baseFov = this.own.fov;
    view.setWide(0);
    for (const [id, , , , , unit] of SLIDES) {
      $(`own-${id}`).textContent = `${this.own[id]}${unit}`;
    }
  }

  // Says which chip draws the game, and what to do if it is the weak one.
  nameChip() {
    const { gl } = this.app.view;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const full = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    const name = (full.match(/ANGLE \([^,]+, ([^,(]+(?:\((?:TM|R)\)[^,(]*)*)/)?.[1] ?? full).replace(/\((TM|R)\)/g, '').replace(/ Direct3D.*/, '').trim();
    const weak = /Radeon Graphics|Vega \d+ Graphics|U?HD Graphics|Iris/i.test(name);
    $('chip').textContent = name ? `Drawn by ${name}.` : '';
    $('chipHelp').hidden = !weak;
  }

  toggle(on = !this.open) {
    if (on === this.open) {
      return;
    }
    this.open = on;
    gsap.killTweensOf(this.el);
    if (on) {
      this.el.hidden = false;
      gsap.fromTo(this.el, { xPercent: -100 }, { xPercent: 0, duration: 0.35, ease: 'power3.out' });
    } else {
      gsap.to(this.el, { xPercent: -100, duration: 0.22, ease: 'power2.in', onComplete: () => { this.el.hidden = true; } });
    }
  }

  tell(fps) {
    if (this.open) {
      $('graphicsFps').textContent = `${fps} fps.`;
    }
  }
}
