import gsap from 'gsap';
import { BAGS, MARKS, POWERS, SECRETS, SECRET_PAY, TOOLS } from './economy.js';
import { COINS_PER_M3, SCALE } from './world.js';
import { icon } from './store.js';
import { short } from './text.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NUMS = 10;

// Writes to the page only when a value really changed.
export class Hud {
  constructor() {
    this.shown = 0;
    this.cache = {};
    this.next = 0;
    this.pointEnd = 0;
    this.wayOn = false;
    this.hintNow = '';
    this.el = {};
    for (const id of ['gold', 'purse', 'rate', 'fill', 'bagText', 'bag', 'dot', 'pop', 'hint', 'who', 'way', 'wayD', 'found', 'foundName', 'foundGift', 'foundCount', 'goal', 'goalIcon', 'goalName', 'goalFill', 'hoard', 'hoardText', 'hoardFill', 'hoardNext', 'powers', 'streak', 'nums', 'bark', 'barkName', 'barkText']) {
      this.el[id] = $(id);
    }
    this.fillTo = gsap.quickTo(this.el.fill, 'scaleX', { duration: 0.25, ease: 'power2.out' });
    this.goalTo = gsap.quickTo(this.el.goalFill, 'scaleX', { duration: 0.3, ease: 'power2.out' });
    this.makePowers();
    this.makeHoard();
    this.nums = Array.from({ length: NUMS }, () => {
      const i = document.createElement('i');
      this.el.nums.append(i);
      return i;
    });
    this.numAt = 0;
    this.talk = null;
    gsap.set(this.el.bark, { xPercent: -50, yPercent: -100 });
  }

  makePowers() {
    this.pw = POWERS.map((p) => {
      const d = document.createElement('div');
      d.className = 'pw';
      d.hidden = true;
      d.innerHTML = `<i class="ic dim"></i><i class="ic lit"></i><em></em><b>${p.key}</b>`;
      icon(d.children[0], p.id);
      icon(d.children[1], p.id);
      this.el.powers.append(d);
      return { p, d, lit: d.children[1], em: d.children[2], cut: -1, say: '', had: false };
    });
  }

  // The notches are the points where all gold starts to pay more.
  makeHoard() {
    const bar = this.el.hoardFill.parentElement;
    this.notches = MARKS.slice(0, -1).map((m) => {
      const u = document.createElement('u');
      u.style.left = `${along(m) * 100}%`;
      bar.append(u);
      return u;
    });
  }

  text(id, v) {
    if (this.cache[id] !== v) {
      this.cache[id] = v;
      this.el[id].textContent = v;
    }
  }

  hint(v) {
    if (v === this.hintNow) {
      // Said again: it stays up for longer.
      if (v !== '') {
        this.hintFade.restart(true);
      }
      return;
    }
    this.hintNow = v;
    gsap.killTweensOf(this.el.hint);
    if (v === '') {
      gsap.to(this.el.hint, { opacity: 0, duration: 0.2 });
      return;
    }
    this.el.hint.textContent = v;
    gsap.fromTo(this.el.hint, { opacity: 0, y: calm ? 0 : 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' });
    this.hintFade = gsap.to(this.el.hint, { opacity: 0, duration: 0.3, delay: 6, onComplete: () => { this.hintNow = ''; } });
  }

  // The bag jumps at every swing whose coins are lost.
  fullBag() {
    gsap.fromTo(this.el.bag, { scale: calm ? 1 : 1.12 }, { scale: 1, duration: 0.35, ease: 'back.out(3)', overwrite: 'auto' });
  }

  // A great name fills the screen for a moment.
  banner(top, name, below, hold = 4.2) {
    this.el.foundName.textContent = name;
    this.el.foundGift.textContent = below;
    this.el.foundCount.textContent = top;
    const f = this.el.found;
    gsap.killTweensOf([f, this.el.foundName]);
    gsap.set(f, { autoAlpha: 1 });
    gsap.fromTo(this.el.foundName, { y: calm ? 0 : -70, scale: calm ? 1 : 1.25 }, { y: 0, scale: 1, duration: 0.7, ease: 'bounce.out' });
    gsap.to(f, { autoAlpha: 0, duration: 0.5, delay: hold, ease: 'power2.in' });
  }

  secret(q, n) {
    this.banner(`Secret ${n} of ${SECRETS.length}`, q.name, `${q.gift} And all gold pays ${Math.round(SECRET_PAY * 100)}% more.`, 5.5);
  }

  mark(part, pay) {
    this.banner('You have dug up', `${part}%`, `of the hoard. All gold now pays ×${pay.toFixed(1)}.`, 2.8);
    gsap.fromTo(this.el.hoard, { scale: 1.12 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.4)', transformOrigin: 'right top' });
  }

  streak(n) {
    const s = this.el.streak;
    gsap.killTweensOf(s);
    if (n < 2) {
      gsap.to(s, { opacity: 0, duration: 0.15 });
      return;
    }
    s.textContent = `×${n}`;
    gsap.fromTo(s, { opacity: 1, scale: 1.5 }, { scale: 1, duration: 0.3, ease: 'back.out(2.5)', transformOrigin: 'left center' });
    gsap.to(s, { opacity: 0, duration: 0.3, delay: 2.4 });
  }

  // Finds where a point of the hall is on the screen, or null.
  place(view, x, y, z) {
    const e = view.vp.elements;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    if (w < 0.2) {
      return null;
    }
    const sx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
    const sy = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
    if (Math.abs(sx) > 0.94 || Math.abs(sy) > 0.9) {
      return null;
    }
    return [(sx * 0.5 + 0.5) * view.w, (0.5 - sy * 0.5) * view.h];
  }

  // A sum that jumps out of the gold where it was earned.
  num(view, v, x, y, z, big, name = '', slot = -1) {
    const at = this.place(view, x, y + 0.4, z);
    if (!at) {
      return;
    }
    // The last slot is kept for treasure, so names never pile up.
    const n = this.nums[slot < 0 ? this.numAt : slot];
    this.numAt = slot < 0 ? (this.numAt + 1) % (NUMS - 1) : this.numAt;
    n.textContent = `${name}${name ? ' ' : ''}+${short(v)}`;
    n.style.color = big ? '#ffc64a' : '#fff6e2';
    n.style.fontSize = big ? '40px' : '24px';
    const px = at[0] + (Math.random() - 0.5) * 70;
    gsap.killTweensOf(n);
    gsap.fromTo(n, { x: px, y: at[1], xPercent: -50, scale: 0.5, opacity: 1 }, { scale: 1, y: at[1] - (big ? 90 : 60), duration: big ? 0.5 : 0.35, ease: 'back.out(1.8)' });
    gsap.to(n, { opacity: 0, y: at[1] - (big ? 140 : 95), duration: 0.35, delay: big ? 0.75 : 0.3, ease: 'power2.in' });
  }

  // Plates that go off together share one growing sum.
  chain(n, v) {
    const p = this.el.pop;
    const more = n > 1 && this.chaining;
    this.chaining = true;
    if (!more) {
      this.pop('', '#ffc64a', 60);
    }
    p.textContent = `${n} more plate${n === 1 ? '' : 's'} +${short(v)}`;
    gsap.killTweensOf(p);
    gsap.set(p, { opacity: 1, y: 0 });
    gsap.fromTo(p, { scale: 1.18 }, { scale: 1, duration: 0.3, ease: 'back.out(2.2)' });
    gsap.to(p, { opacity: 0, y: -24, duration: 0.35, delay: 1.2, ease: 'power2.in', onComplete: () => { this.chaining = false; } });
  }

  // A Greg says something; the words follow him around.
  bark(i, name, words, view) {
    this.talk = { i, until: performance.now() + 3400 };
    this.el.barkName.textContent = name;
    this.el.barkText.textContent = words;
    this.follow(this.game, view);
    gsap.killTweensOf(this.el.bark);
    gsap.fromTo(this.el.bark, { opacity: 1, scale: 0.6 }, { scale: 1, duration: 0.4, ease: 'back.out(2.2)' });
    gsap.to(this.el.bark, { opacity: 0, duration: 0.3, delay: 3.1 });
  }

  follow(g, view) {
    if (!this.talk || !g || performance.now() > this.talk.until) {
      return;
    }
    const at = g.dwarfAt(this.talk.i);
    const size = g.crewB[this.talk.i * 4 + 3];
    const p = this.place(view, at.x, g.ground(at.x, at.z) + 1.6 * size, at.z);
    const x = p ? Math.max(170, Math.min(view.w - 170, p[0])) : 190;
    const y = p ? Math.max(240, Math.min(view.h - 180, p[1])) : view.h - 160;
    this.el.bark.style.left = `${Math.round(x)}px`;
    this.el.bark.style.top = `${Math.round(y)}px`;
  }

  // The name of the dwarf you look at, above his head.
  who(g, view) {
    const a = g.aim;
    const busy = this.talk && this.talk.i === a.who && performance.now() < this.talk.until;
    const i = a.who >= 0 && a.whoT < 9 && !busy ? a.who : -1;
    if (i !== this.whoI) {
      this.whoI = i;
      this.el.who.style.opacity = i < 0 ? 0 : 1;
      if (i >= 0) {
        this.el.who.textContent = g.name(i);
      }
    }
    if (i < 0) {
      return;
    }
    const at = g.dwarfAt(i);
    const p = this.place(view, at.x, g.ground(at.x, at.z) + 1.72 * g.crewB[i * 4 + 3], at.z);
    if (p) {
      this.el.who.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(Math.max(60, p[1]))}px) translate(-50%, -100%)`;
    }
  }

  // Each power you own: its key, and how long until it is back.
  drawPowers(g) {
    for (const q of this.pw) {
      const id = q.p.id;
      const has = g.power(id) > 0;
      if (has !== q.had) {
        q.had = has;
        q.d.hidden = !has;
        if (has) {
          gsap.fromTo(q.d, { scale: 2, y: -60 }, { scale: 1, y: 0, duration: 0.8, ease: 'bounce.out' });
        }
      }
      if (!has) {
        continue;
      }
      const left = g.left(id);
      const run = id === 'rush' ? g.rushEnd - g.time : id === 'horn' ? g.hornEnd - g.time : id === 'party' ? g.partyEnd - g.time : id === 'rain' && g.shower ? g.shower.end - g.time : 0;
      const cut = left > 0 ? Math.round((left / g.waitOf(id)) * 50) * 2 : 0;
      if (cut !== q.cut) {
        if (cut === 0 && q.cut > 0) {
          gsap.fromTo(q.lit, { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
        }
        q.cut = cut;
        q.lit.style.clipPath = cut === 0 ? 'none' : `inset(${cut}% 0 0 0)`;
      }
      const say = run > 0 ? `${Math.ceil(run)}` : left > 0 ? `${Math.ceil(left)}` : '';
      if (say !== q.say) {
        q.say = say;
        q.em.textContent = say;
        q.d.classList.toggle('on', run > 0);
      }
    }
  }

  // The next tool is always the thing to save for.
  drawGoal(g) {
    const n = g.lvl.tool + 1;
    const last = n >= TOOLS.length;
    if (this.cache.tool !== n) {
      this.cache.tool = n;
      this.el.goal.hidden = last;
      if (!last) {
        icon(this.el.goalIcon, `tool${n}`);
      }
    }
    if (last) {
      return;
    }
    const c = g.cost('tool');
    const f = Math.min(1, g.purse / c);
    this.text('goalName', f < 1 ? TOOLS[n].name : g.atScale() ? `${TOOLS[n].name}: press E` : `${TOOLS[n].name}: go to the scale`);
    if (this.cache.goal !== f) {
      this.cache.goal = f;
      this.goalTo(f);
      this.el.goal.classList.toggle('ready', f >= 1);
    }
  }

  drawHoard(g) {
    const part = g.dugPart();
    const v = part < 10 ? part.toFixed(2) : part.toFixed(1);
    if (this.cache.hoard === v && this.cache.marks === g.marks) {
      return;
    }
    this.cache.hoard = v;
    this.cache.marks = g.marks;
    this.text('hoardText', `${v}% of the hoard dug`);
    const next = MARKS[g.marks];
    const coins = short(g.gold.dug * COINS_PER_M3);
    this.text('hoardNext', next ? `${coins} coins. At ${next}% all gold pays more.` : `${coins} coins. That is all of it.`);
    this.el.hoardFill.style.transform = `scaleX(${along(part)})`;
    this.notches.forEach((u, i) => u.classList.toggle('done', i < g.marks));
  }

  pop(v, color, size = 44) {
    const p = this.el.pop;
    p.textContent = v;
    p.style.color = color;
    p.style.fontSize = `${size}px`;
    gsap.killTweensOf(p);
    gsap.fromTo(p, { opacity: 1, y: 26, scale: 0.7 }, { y: 0, scale: 1, duration: 0.35, ease: 'back.out(2.2)' });
    gsap.to(p, { opacity: 0, y: -24, duration: 0.35, delay: 0.95, ease: 'power2.in' });
  }

  bump() {
    gsap.fromTo(this.el.purse, { scale: 1.12 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)', overwrite: true });
  }

  punch() {
    gsap.fromTo(this.el.dot, { scale: 2.1 }, { scale: 1, duration: 0.22, ease: 'power2.out', overwrite: true });
  }

  update(g, view, now, dt) {
    this.game = g;
    const gap = g.purse - this.shown;
    this.shown = Math.abs(gap) < 1 ? g.purse : this.shown + gap * (1 - Math.exp(-dt * 9));
    this.marker(g, view);
    this.follow(g, view);
    this.who(g, view);
    if (now < this.next) {
      return;
    }
    this.next = now + 0.05;
    this.text('gold', short(this.shown));
    this.text('rate', g.crewRate > 1 ? `Crew brings ${short(g.crewRate)} a second` : '');
    const cap = BAGS[g.lvl.bag];
    const full = g.bag >= cap;
    this.text('bagText', full ? 'Storage full: sells for 10% more' : `${short(g.bag)} / ${short(cap)}`);
    const f = g.bag / cap;
    if (this.cache.f !== f) {
      this.cache.f = f;
      this.fillTo(f);
    }
    this.drawPowers(g);
    this.drawGoal(g);
    this.drawHoard(g);
  }

  // Shows where the scale is for a few seconds.
  point(sec) {
    this.pointEnd = performance.now() + sec * 1000;
  }

  // Points at the scale when the bag is full, or when you ask for it.
  marker(g, view) {
    const full = g.bag >= BAGS[g.lvl.bag] && g.lvl.ravens === 0;
    const on = (full || performance.now() < this.pointEnd) && !g.atScale();
    if (on !== this.wayOn) {
      this.wayOn = on;
      this.el.way.style.visibility = on ? 'visible' : 'hidden';
    }
    if (on === false) {
      return;
    }
    const e = view.vp.elements;
    const x = SCALE.x;
    const y = 9.4;
    const z = SCALE.z;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    let sx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / Math.abs(w);
    let sy = (e[1] * x + e[5] * y + e[9] * z + e[13]) / Math.abs(w);
    if (w < 0) {
      sx = sx < 0 ? -1 : 1;
      sy = 0;
    }
    sx = Math.max(-0.86, Math.min(0.86, sx));
    sy = Math.max(-0.4, Math.min(Math.abs(sx) > 0.5 ? 0.38 : 0.5, sy));
    const px = Math.round((sx * 0.5 + 0.5) * view.w);
    const py = Math.round((0.5 - sy * 0.5) * view.h);
    this.el.way.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
    this.text('wayD', `${Math.round(Math.hypot(g.p.x - x, g.p.z - z))} m`);
  }
}

// The first rewards come early, so the bar's start is stretched out.
function along(part) {
  return Math.sqrt(part / 100);
}
