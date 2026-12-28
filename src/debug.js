import css from './debug.css?inline';
import { GIFTS, POWERS, SECRETS, UPGRADES } from './economy.js';

const $ = (id) => document.getElementById(id);

// Cheats for trying things out. The key under Escape opens the list.
const CHEATS = [
  ['1 million gold', (g) => g.earn(1e6)],
  ['1 billion gold', (g) => g.earn(1e9)],
  ['1 trillion gold', (g) => g.earn(1e12)],
  ['Next tool', (g) => free(g, 'tool')],
  ['More dwarves', (g) => free(g, 'crew')],
  ['All powers', (g) => powers(g)],
  ['All secrets', (g) => SECRETS.forEach((s) => g.reveal(s.id))],
  ['Everything in the shop', (g) => stock(g)],
  ['No waiting for powers', (g) => rest(g)],
];

// Buys one level without taking the gold.
function free(g, id) {
  const c = g.cost(id);
  if (c === Infinity) {
    return false;
  }
  g.earn(c);
  g.earned = Math.max(g.earned, c);
  return g.buy(id);
}

function fill(g, id) {
  while (free(g, id)) {
    // Keeps buying until the list ends.
  }
}

// Some rows open only after others, so it goes round three times.
function stock(g) {
  for (let n = 0; n < 3; n++) {
    UPGRADES.forEach((u) => fill(g, u.id));
  }
}

function powers(g) {
  if (g.lvl.crew === 0) {
    free(g, 'crew');
  }
  for (const p of POWERS) {
    if (GIFTS[p.id]) {
      g.reveal(GIFTS[p.id]);
    } else if (g.lvl[p.id] === 0) {
      free(g, p.id);
    }
  }
}

function rest(g) {
  g.restless = !g.restless;
  g.ready = {};
}

export class Debug {
  constructor(app) {
    this.app = app;
    this.open = false;
    // Only the test build has this list, so it brings its own box.
    const style = document.createElement('style');
    style.textContent = css;
    this.el = document.createElement('aside');
    this.el.id = 'debug';
    this.el.hidden = true;
    $('perf').before(style, this.el);
    const rows = CHEATS.map((c, i) => `<li><b>${i + 1}</b> ${c[0]}</li>`).join('');
    this.el.innerHTML = `<h2>Debug</h2><ol>${rows}</ol>`;
  }

  // True when the key was meant for this menu.
  key(e) {
    if (e.code === 'Backquote') {
      this.open = !this.open;
      this.el.hidden = !this.open;
      return true;
    }
    const n = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (!this.open || !n) {
      return false;
    }
    CHEATS[Number(n[2]) - 1][1](this.app.game);
    return true;
  }
}
