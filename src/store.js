import gsap from 'gsap';
import { ICONS, WIDE } from './icons.js';
import { BY_ID, GROUPS, MARK_PAY, SECRETS, SECRET_PAY, UPGRADES } from './economy.js';
import { short } from './text.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const times = (v) => `×${v < 100 ? Number(v.toFixed(2)) : short(v)}`;
const price = (v) => short(v).replace(/\.?0+(?=[MBT])/, '');
const say = (q, n) => (typeof q === 'function' ? q(n) : q);

// Points an element at one picture on the sheet.
export function icon(el, name) {
  const i = ICONS.indexOf(name);
  el.style.setProperty('--x', i % WIDE);
  el.style.setProperty('--y', Math.floor(i / WIDE));
}

// The whole shop: every thing on a shelf, and one of them up close.
export class Store {
  constructor(onBuy) {
    this.open = false;
    this.pick = 'tool';
    this.tiles = {};
    this.seen = {};
    this.game = null;
    for (let i = 0; i < GROUPS.length; i++) {
      const s = document.createElement('section');
      const h = document.createElement('h2');
      const shelf = document.createElement('div');
      h.textContent = GROUPS[i];
      shelf.className = 'shelf';
      for (const u of UPGRADES.filter((q) => q.group === i)) {
        shelf.append(this.makeTile(u, onBuy));
      }
      s.append(h, shelf);
      $('shelves').append(s);
    }
    $('buy').addEventListener('click', () => onBuy(this.pick));
  }

  makeTile(u, onBuy) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile';
    b.innerHTML = '<i class="ic"></i><span class="n"></span><span class="c"></span>';
    const t = { b, ic: b.children[0], n: b.children[1], c: b.children[2] };
    b.addEventListener('pointerenter', () => this.choose(u.id));
    b.addEventListener('focus', () => this.choose(u.id));
    b.addEventListener('click', () => onBuy(u.id));
    this.tiles[u.id] = t;
    return b;
  }

  // Brings one thing up close and lifts it on its shelf.
  choose(id) {
    if (id === this.pick || !this.game) {
      return;
    }
    const old = this.tiles[this.pick];
    gsap.to(old.ic, { y: 0, scale: 1, duration: 0.2, ease: 'power2.out', overwrite: true });
    this.pick = id;
    gsap.to(this.tiles[id].ic, { y: -5, scale: 1.14, duration: 0.3, ease: 'back.out(3)', overwrite: true });
    this.drawPick();
    if (!calm) {
      gsap.fromTo('#pickIcon', { scale: 0.82, x: -18 }, { scale: 1, x: 0, duration: 0.35, ease: 'back.out(2)', overwrite: true });
      gsap.fromTo('#pickText', { x: -10 }, { x: 0, duration: 0.25, ease: 'power3.out', overwrite: true });
    }
  }

  // Arrow keys walk along the shelves.
  walk(dx, dy) {
    const u = BY_ID[this.pick];
    const row = UPGRADES.filter((q) => q.group === u.group);
    let next = row[(row.indexOf(u) + dx + row.length) % row.length];
    if (dy !== 0) {
      const to = UPGRADES.filter((q) => q.group === (u.group + dy + GROUPS.length) % GROUPS.length);
      next = to[Math.min(row.indexOf(u), to.length - 1)];
    }
    this.tiles[next.id].b.focus({ focusVisible: true });
  }

  toggle(on, g) {
    this.open = on;
    $('store').hidden = !on;
    if (!on) {
      return;
    }
    this.game = g;
    // Opens on the best thing you can pay for right now.
    const can = UPGRADES.filter((u) => g.open(u) && g.cost(u.id) <= g.purse);
    can.sort((a, b) => g.cost(b.id) - g.cost(a.id));
    const first = can.some((u) => u.id === 'tool') || can.length === 0 ? 'tool' : can[0].id;
    this.choose(first);
    this.draw(g);
    if (!calm) {
      gsap.fromTo('.tile', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.32, ease: 'back.out(1.6)', stagger: 0.012, overwrite: true });
      gsap.fromTo('#pick', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: 'power3.out', overwrite: true });
    }
  }

  // The picture a tile shows: tools change with every level.
  face(u, n) {
    return u.id === 'tool' ? `tool${Math.min(n + 1, u.cost.length)}` : u.id;
  }

  put(el, key, v) {
    if (this.seen[key] !== v) {
      this.seen[key] = v;
      el.textContent = v;
    }
  }

  draw(g) {
    this.game = g;
    for (const u of UPGRADES) {
      const t = this.tiles[u.id];
      const n = g.lvl[u.id];
      const done = n >= u.cost.length;
      const open = g.open(u);
      icon(t.ic, this.face(u, n));
      this.put(t.n, `n${u.id}`, open ? u.label(done ? n : n + 1) : '?');
      this.put(t.c, `c${u.id}`, !open ? '' : done ? 'Full' : price(u.cost[n]));
      t.b.classList.toggle('ok', open && !done && g.purse >= u.cost[n]);
      t.b.classList.toggle('shut', !open);
      t.b.classList.toggle('done', done);
    }
    const all = [['haggling', 1.2 ** g.lvl.haggle], ['secrets', g.secretPay()], ['gold dug up', 1 + g.marks * MARK_PAY], ['earlier hoards', 1 + g.renown]];
    const parts = all.filter((q) => q[1] > 1).map((q) => `${q[0]} ${times(q[1])}`);
    this.put($('storeSum'), 'sum', parts.length > 0 ? `All gold pays ${times(g.worth())}: ${parts.join(', ')}.` : '');
    this.put($('storeSecrets'), 'sec', `L  Secrets ${Object.keys(g.secrets).length} of ${SECRETS.length}`);
    this.put($('storeGold'), 'gold', short(g.purse));
    this.drawPick();
  }

  // Everything about the thing up close, in plain words.
  drawPick() {
    const g = this.game;
    const u = BY_ID[this.pick];
    const n = g.lvl[u.id];
    const max = u.cost.length;
    const done = n >= max;
    const open = g.open(u);
    const cost = u.cost[n];
    const lack = cost - g.purse;
    icon($('pickIcon'), this.face(u, n));
    $('pick').classList.toggle('shut', !open);
    this.put($('pickName'), 'pn', open ? u.label(done ? n : n + 1) : 'Not yet');
    this.put($('pickLevel'), 'pl', open && max > 1 ? `Level ${n} of ${max}` : '');
    let text = say(u.text, done ? n : n + 1);
    if (!open) {
      const first = u.need && g.lvl[u.need] === 0;
      text = first ? `You need ${u.need === 'crew' ? 'Greg' : BY_ID[u.need].label(1)} first.` : `Dig up ${price(u.cost[0] * 0.3)} gold in all to see this.`;
    }
    this.put($('pickText'), 'pt', text);
    this.put($('pickKey'), 'pk', open && u.key ? `Press ${u.key} to use it.` : '');
    const show = open && u.stat;
    const now = show ? u.v(n) : '';
    const next = show && !done ? u.v(n + 1) : '';
    this.put($('pickStat'), 'ps', show ? u.stat : '');
    this.put($('pickNow'), 'pw', now && next ? `${now} →` : '');
    this.put($('pickNext'), 'px', next || now);
    const b = $('buy');
    b.hidden = !open;
    b.classList.toggle('ok', !done && lack <= 0);
    this.put(b, 'pb', done ? 'You have it all' : lack <= 0 ? `Buy for ${price(cost)}` : `${price(cost)}`);
    this.put($('pickLack'), 'pc', open && !done && lack > 0 ? `${short(Math.ceil(lack))} more to go` : '');
  }

  // The thing you just bought jumps, on the shelf and up close.
  bought(id) {
    const t = this.tiles[id];
    gsap.fromTo(t.ic, { scale: 1.7, y: -16 }, { scale: id === this.pick ? 1.14 : 1, y: id === this.pick ? -5 : 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: true });
    if (id === this.pick) {
      gsap.fromTo('#pickIcon', { scale: 1.3 }, { scale: 1, x: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: true });
      gsap.fromTo('#pickNext', { scale: 1.5 }, { scale: 1, duration: 0.5, ease: 'back.out(2.4)', transformOrigin: 'left center', overwrite: true });
    }
  }

  refuse(id) {
    gsap.fromTo([this.tiles[id].c, '#buy'], { x: -9 }, { x: 0, duration: 0.45, ease: 'elastic.out(1.2, 0.25)', overwrite: true });
  }

  // What each secret gives, word for word, or a riddle about it.
  ledger(g) {
    const el = $('ledger');
    const open = el.hidden;
    el.hidden = !open;
    if (!open) {
      return false;
    }
    const n = Object.keys(g.secrets).length;
    const each = Math.round(SECRET_PAY * 100);
    $('tally').textContent = `${n} of ${SECRETS.length} secrets`;
    $('ledgerSum').textContent = `Each one gives you something no shop sells, and all gold pays ${each}% more.`;
    $('riddles').replaceChildren(...SECRETS.map((q) => {
      const li = document.createElement('li');
      if (g.secrets[q.id]) {
        const b = document.createElement('b');
        b.textContent = q.name;
        li.append(b, q.gift);
        li.className = 'done';
      } else {
        li.textContent = q.riddle;
      }
      return li;
    }));
    if (!calm) {
      gsap.from($('riddles').children, { x: -30, opacity: 0, duration: 0.4, ease: 'power3.out', stagger: 0.02 });
    }
    return true;
  }
}
