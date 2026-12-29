import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { Game } from './game.js';
import { BAGS, MARK_PAY, POWERS, SECRETS, TOOLS, UPGRADES } from './economy.js';
import { loadModels } from './assets.js';
import { View } from './view.js';
import { Hud } from './hud.js';
import { Store } from './store.js';
import { short } from './text.js';
import { Sound } from './audio.js';
import { Perf } from './perf.js';
import { Debug } from './debug.js';
import { Settings } from './settings.js';
import { mark } from './mark.js';
import { load, loadOld, store } from './save.js';
import { SITE, can3D, copy, giveUp, noMouse, waitForMouse } from './welcome.js';
import { COINS_PER_M3, DOOR, DRAGON, FORGE, GONGS, SCALE, SPAWN, floorAt } from './world.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('c');
const EYE = 1.62;
const IMPACT = 0.38;
const OFFER = 'Press E to shop.';
const FULL = 'Storage full! Coins are not being collected. Sell at the scale.';

$('mark').innerHTML = mark('FIND THE', 'small') + mark('ARKENSTONE', 'big');
$('mark2').innerHTML = mark('ARKENSTONE', 'big');

// The live game is built without cheats or console access.
const TEST = import.meta.env.MODE !== 'production';
if (!TEST) {
  countVisit();
}
const NO_3D = 'This browser cannot show 3D right now. Turn on hardware acceleration in its settings, or try another browser.';
if (noMouse()) {
  await waitForMouse();
}
if (!can3D()) {
  await giveUp(NO_3D);
}
const models = await loadModels('/models.bin').catch(() => giveUp('The hoard did not load. Check your connection.'));
const app = { game: null, view: null };
try {
  app.view = new View(canvas, models);
} catch (e) {
  console.error(e);
  await giveUp(NO_3D);
}
const view = app.view;
const sound = new Sound();
const hud = new Hud();
const shop = new Store(buy);
app.sound = sound;
const settings = new Settings(app);
app.settings = settings;
const perf = new Perf(app);
const debug = TEST ? new Debug(app) : null;

let state = 'title';
let yaw = SPAWN.yaw;
let pitch = -0.12;
let held = false;
let phase = 0;
let fired = false;
let swingK = 0;
let kick = 0;
let kickV = 0;
let bob = 0;
let stride = 0;
let toolDrop = 0;
let spinV = 0;
let lastSave = 0;
let slideRate = 0;
let stirAt = -9;
let otherAt = 0;
let lockSaid = '';
let shakes = 0;
let stop = 0;
let wide = 0;
let fov = 0;
let streakUp = 0;
let spree = 0;
let lootN = 0;
let lootV = 0;
let lootAt = 0;
let chainN = 0;
let chainV = 0;
let chainAt = 0;
let spreeAt = 0;
let bites = 0;
let bitten = 0;
let lookWas = 0;
let pressed = false;
let moved = false;
const keys = { w: 0, a: 0, s: 0, d: 0, jump: 0 };
const cam = { mix: 0, x: 0, y: 15.5, z: 47, yaw: 0, pitch: -0.1 };
const end = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, k: 0 };
const dir = new THREE.Vector3();
const toolE = new THREE.Euler();
const toolS = new THREE.Vector3();
const lamp = view.u.uLamp.value;
const wave = view.u.uWave.value;

function begin(save) {
  const pick = TEST ? Number(new URLSearchParams(location.search).get('seed')) : 0;
  const seed = save ? save.seed : pick || (Math.random() * 1e9) | 0;
  const g = new Game(seed, save);
  app.game = g;
  g.on.dig = onDig;
  g.on.sell = onSell;
  g.on.buy = onBuy;
  g.on.treasure = onTreasure;
  g.on.secret = onSecret;
  g.on.blast = onBlast;
  g.on.clang = onClang;
  g.on.locked = onLocked;
  g.on.shot = onShot;
  g.on.shotend = (x, z, v) => {
    sound.play(sound.anvil, 0.4, 0.5);
    hud.pop(`Black arrow +${short(v)}`, '#ffc64a', 60);
  };
  g.on.rain = onRain;
  g.on.stomp = (p, r, v) => {
    sound.play(sound.thud, 0.45, 0.6);
    stirAt = g.time;
    shakes = Math.max(shakes, 0.02);
    ring(p.x, p.y, p.z, r, 26);
    sayPay(v, p.x - Math.sin(yaw) * 2, p.y + 0.6, p.z - Math.cos(yaw) * 2);
  };
  g.on.noon = () => {
    sound.play(sound.noon, 0.3);
    hud.pop('Noon! The crew earns ×3', '#ffc64a', 52);
  };
  g.on.swarm = onSwarm;
  g.on.crack = onCrack;
  g.on.burst = onBurst;
  g.on.power = onPower;
  g.on.slam = onSlam;
  g.on.gregland = onGregLand;
  g.on.gregfind = onGregFind;
  g.on.bonk = onBonk;
  g.on.burn = onBurn;
  g.on.fireend = (v) => hud.pop(`Dragonfire +${short(v)}`, '#ffc64a', 60);
  g.on.bark = (i, name, words) => {
    hud.bark(i, name, words, view);
    sound.mumble(i, Math.min(7, 2 + Math.floor(words.length / 7)));
  };
  g.on.mark = (m, n) => {
    hud.mark(m, 1 + n * MARK_PAY);
    sound.play(sound.star, 0.4, 1.2);
  };
  g.on.bell = ringBell;
  g.on.gong = onGong;
  g.on.bite = onBite;
  g.on.quack = () => sound.play(sound.quack, 0.8, 0.9 + Math.random() * 0.25);
  g.on.drop = () => sound.play(sound.fall, 0.5);
  g.on.splash = () => {
    sound.play(sound.fall, 0.8, 0.7);
    sound.play(sound.boom, 0.5, 0.5, 1.8);
  };
  g.on.spit = (k) => {
    sound.play(sound.boom, 0.6, 1.3);
    ring(k.x, k.y + 4, k.z, 1.4, 30);
  };
  g.on.cook = (k) => {
    sound.play(sound.boom, 0.5, 1.2);
    burst({ x: k.x, y: k.y, z: k.z, small: true }, 0.8);
  };
  g.on.knock = (n) => {
    sound.play(sound.thud, 0.7, 0.6 + n * 0.1);
    hud.hint(n < 3 ? `Something behind it is hollow. ${n} of 3 knocks.` : '');
  };
  g.on.idol = (n) => hud.hint(`${n} of 13 gold dwarves`);
  g.on.found = onFound;
  g.on.land = (v) => {
    kickV -= Math.min(2.2, -v * 0.16);
    sound.clink(4, 0.1);
  };
  view.attach(g);
  view.u.uTime.value = g.time;
  view.flyFrom.array.fill(-1e4);
  view.flyFrom.needsUpdate = true;
  view.flyEnd = 0;
  hud.game = g;
  hud.cache = {};
  view.tool.geometry = view.toolGeos[g.lvl.tool];
  hud.shown = g.purse;
}

function onDig(a, coins, got, how) {
  const g = app.game;
  const t = g.lvl.tool;
  stirAt = g.time;
  if (how.plate && coins < 40) {
    return;
  }
  // Every swing in a row rings a little higher.
  streakUp = Math.min(12, streakUp + 1);
  sound.dig(t, 1 + streakUp * 0.03);
  if (got > 0) {
    hud.num(view, how.value, a.x, a.y, a.z, how.lucky || how.big);
  }
  hud.punch();
  kickV += 0.9 + t * 0.22;
  shakes = 0.006 + t * 0.003;
  const n = 12 + t * 9;
  const r = TOOLS[t].r;
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  for (let i = 0; i < n; i++) {
    const q = Math.random() * 6.283;
    const s = Math.sqrt(Math.random()) * r * 0.8;
    const x = a.x + Math.cos(q) * s;
    const z = a.z + Math.sin(q) * s;
    const up = 2.6 + Math.random() * (2.4 + t * 0.5);
    const out = 0.8 + Math.random() * (1.4 + t * 0.35);
    if (got > 0 && i % 2 === 0) {
      view.toss(x, a.y, z, Math.cos(q) * out, up, Math.sin(q) * out, 0.38 + Math.random() * 0.25, 1, g.p.x + rx * 0.3, g.p.y + 0.8, g.p.z + rz * 0.3);
    } else {
      view.toss(x, a.y, z, Math.cos(q) * out * 1.3, up, Math.sin(q) * out * 1.3, 0.7 + Math.random() * 0.45, 0);
    }
  }
  if (how.big) {
    bigBlow(a, r);
  }
  if (t > 6 || g.secrets.megacook) {
    flames(a, rx, rz);
  }
  if (how.lucky) {
    hud.pop('Lucky strike ×10', '#ffffff');
    sound.play(sound.anvil, 0.35, 2.1);
    fountain(a);
  }
  const full = g.bag >= BAGS[g.lvl.bag];
  if (full && g.lvl.ravens === 0) {
    hud.hint(FULL);
    hud.fullBag();
  } else {
    hud.hint('');
  }
}

function onClang(a) {
  // The great anvil rings out; plain stone only clacks.
  const great = a.kind === 'anvil';
  sound.play(sound.anvil, great ? 0.6 : 0.22, (great ? 0.95 : 0.62) + Math.random() * 0.08);
  if (great) {
    sound.play(sound.noon, 0.3, 2.8);
  }
  shakes = great ? 0.012 : 0.004;
  for (let i = 0; i < (great ? 26 : 9); i++) {
    const q = Math.random() * 6.283;
    view.toss(a.x - dir.x * 0.1, a.y, a.z - dir.z * 0.1, Math.cos(q) * 2 - dir.x * 2, 1 + Math.random() * 2, Math.sin(q) * 2 - dir.z * 2, 0.22, 2, a.x, a.y, a.z);
  }
}

// The fifth swing: a ring of gold jumps up around the blow.
function bigBlow(a, r) {
  sound.play(sound.boom, 0.5, 1.15);
  shakes = Math.max(shakes, 0.022);
  kickV += 1.4;
  wide = Math.max(wide, 3);
  ring(a.x, a.y, a.z, r * 1.1, 36);
}

// A lucky strike sends a column of coins to the roof.
function fountain(a) {
  for (let i = 0; i < 110; i++) {
    const q = Math.random() * 6.283;
    const out = Math.random() * 1.6;
    view.toss(a.x, a.y, a.z, Math.cos(q) * out, 7 + Math.random() * 8, Math.sin(q) * out, 1.5 + Math.random() * 0.9, i % 9 === 0 ? 5 : 0, 0, 0, 0, i * 0.006);
  }
}

// This gold is too hard: the tool jumps back and says what would do it.
function onLocked(a, name) {
  sound.play(sound.anvil, 0.3, 0.5 + Math.random() * 0.06);
  shakes = Math.max(shakes, 0.008);
  kickV -= 1.6;
  for (let i = 0; i < 7; i++) {
    const q = Math.random() * 6.283;
    view.toss(a.x, a.y + 0.05, a.z, Math.cos(q) * 2.4, 2 + Math.random() * 2, Math.sin(q) * 2.4, 0.24, 2, a.x, a.y, a.z);
  }
  if (lockSaid !== name || hud.hintNow === '') {
    lockSaid = name;
    hud.hint(`Fused gold, too hard for now. You need the ${name}.`);
  }
}

function onShot(x, z, r, f) {
  const y = app.game.ground(x, z);
  stirAt = app.game.time;
  shakes = Math.max(shakes, 0.018);
  sound.play(sound.crunch, 0.45, 0.6 + Math.random() * 0.2);
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const out = 2 + Math.random() * 3.5;
    view.toss(x, y + 0.2, z, -f.dz * side * out + f.dx * 2, 3 + Math.random() * 4, f.dx * side * out + f.dz * 2, 0.8 + Math.random() * 0.5, i % 5 === 0 ? 4 : 0);
  }
  // The arrow itself: a streak of black fire over the trench.
  for (let i = 0; i < 9; i++) {
    const life = 0.12 + i * 0.012;
    view.toss(x, y + 1, z, f.dx * 46, 7 * life, f.dz * 46, life, 2, x + f.dx * 46 * life, y + 1, z + f.dz * 46 * life);
  }
}

function onRain(x, z, v) {
  const y = app.game.ground(x, z);
  // Thick pieces: thin coins would vanish against the hoard.
  for (let i = 0; i < 46; i++) {
    const q = Math.random() * 6.283;
    const d = Math.sqrt(Math.random()) * 1.2;
    view.toss(x + Math.cos(q) * d, y + 11, z + Math.sin(q) * d, 0, -1, 0, 1.7, 4, 0, y, 0, Math.random() * 0.5);
  }
  // More of them all around, so the whole air is gold.
  for (let i = 0; i < 46; i++) {
    const a = yaw + 3.1416 + (Math.random() - 0.5) * 2.2;
    const d = 2 + Math.random() * 9;
    const cx = app.game.p.x + Math.sin(a) * d;
    const cz = app.game.p.z + Math.cos(a) * d;
    const g = app.game.ground(cx, cz);
    view.toss(cx, g + 9 + Math.random() * 3, cz, 0, -1, 0, 1.7, i % 9 === 0 ? 0 : 4, 0, g, 0, Math.random() * 0.4);
  }
  sound.clink(2, 0.07);
  sayPay(v, x, y + 0.5, z);
}

// Coins hop up from the heap and into the bag as you walk.
function onSwarm(n, r) {
  const p = app.game.p;
  if (n === 0) {
    return;
  }
  for (let i = 0; i < 9; i++) {
    const q = Math.random() * 6.283;
    const d = 0.8 + Math.random() * (r - 0.6);
    const x = p.x + Math.cos(q) * d;
    const z = p.z + Math.sin(q) * d;
    view.toss(x, app.game.gold.at(x, z), z, 0, 3, 0, 0.4 + Math.random() * 0.2, 1, p.x, p.y + 0.8, p.z);
  }
}

// A blow on fused gold: a snap, sparks, and the mark moves on.
function onCrack(a, sharp, combo) {
  const g = app.game;
  hud.streak(combo);
  hud.punch();
  kickV += 0.7;
  shakes = Math.max(shakes, sharp ? 0.012 : 0.005);
  sound.play(sound.snap, sharp ? 0.75 : 0.4, sharp ? 1 + combo * 0.045 : 0.72);
  if (sharp) {
    sound.play(sound.anvil, 0.26, 1.2 * 1.0595 ** Math.min(19, combo));
  }
  for (let i = 0; i < (sharp ? 18 : 6); i++) {
    const q = Math.random() * 6.283;
    const out = 1.5 + Math.random() * 3;
    view.toss(a.x, a.y + 0.05, a.z, Math.cos(q) * out, 2 + Math.random() * 4, Math.sin(q) * out, 0.35 + Math.random() * 0.3, i % 3 === 0 ? 4 : 0);
  }
  if (g.crackHints !== 3) {
    g.crackHints = (g.crackHints || 0) + (sharp ? 1 : 0);
    hud.hint(sharp ? '' : 'Fused gold. Hit the white mark: it counts three times.');
  }
}

// The plate gives way: slabs fly up, some come home as pay.
function onBurst(at, pay, combo, own) {
  const g = app.game;
  const d = Math.hypot(at.x - g.p.x, at.z - g.p.z);
  const near = 1 / (1 + d * 0.09);
  const t0 = performance.now();
  const mine = own === true;
  const crew = own === 'crew';
  // What others break is only heard close by, and never all at once.
  if (mine || (t0 - otherAt > 180 && d < 26)) {
    otherAt = t0;
    sound.play(sound.shatter, mine ? 0.8 : 0.4 * near, 0.9 + combo * 0.02 + Math.random() * 0.14);
  }
  stirAt = crew ? stirAt : g.time;
  shakes = Math.max(shakes, crew ? 0 : 0.03 * near);
  if (mine) {
    sound.play(sound.boom, 0.4, 0.8);
    stop = calm ? 0 : 0.055;
    wide = 5;
    kickV += 1.6;
    hud.streak(combo);
  }
  if (crew && d > 14) {
    return;
  }
  if (mine || crew) {
    hud.num(view, pay, at.x, at.y + 0.6, at.z, mine);
  } else {
    // Bursts within a moment of each other are added up.
    const t = performance.now();
    chainN = t - chainAt < 700 ? chainN + 1 : 1;
    chainV = chainN > 1 ? chainV + pay : pay;
    chainAt = t;
    hud.chain(chainN, chainV);
  }
  const big = (mine ? 34 : 10) * (at.great ? 2 : 1);
  const wideR = at.great ? 3 : 1.4;
  if (at.great) {
    ring(at.x, at.y, at.z, 3.4, 70);
    shakes = Math.max(shakes, 0.05 * near);
    sound.play(sound.boom, 0.7 * near, 0.55);
  }
  for (let i = 0; i < big; i++) {
    const q = Math.random() * 6.283;
    const s = Math.sqrt(Math.random()) * wideR;
    const out = 1 + Math.random() * 3.6;
    view.toss(at.x + Math.cos(q) * s, at.y + 0.1, at.z + Math.sin(q) * s, Math.cos(q) * out, 4.5 + Math.random() * 5, Math.sin(q) * out, 1.1 + Math.random() * 0.8, 4);
  }
  for (let i = 0; i < big * 2; i++) {
    const q = Math.random() * 6.283;
    const s = Math.sqrt(Math.random()) * wideR;
    const home = mine && i % 2 === 0;
    view.toss(at.x + Math.cos(q) * s, at.y + 0.2, at.z + Math.sin(q) * s, Math.cos(q) * 3, 5 + Math.random() * 5, Math.sin(q) * 3, 0.55 + Math.random() * 0.4, home ? (i % 8 === 0 ? 5 : 1) : 0, g.p.x, g.p.y + 0.9, g.p.z, home ? Math.random() * 0.15 : 0);
  }
}

function ring(x, y, z, r, n) {
  for (let i = 0; i < n; i++) {
    const q = (i / n) * 6.283;
    const out = r * (1.3 + Math.random() * 0.8);
    view.toss(x + Math.cos(q) * 0.6, y + 0.1, z + Math.sin(q) * 0.6, Math.cos(q) * out, 3 + Math.random() * 3.5, Math.sin(q) * out, 0.7 + Math.random() * 0.5, i % 7 === 0 ? 4 : 0);
  }
}

function onPower(id) {
  const g = app.game;
  if (id === 'slam') {
    sound.play(sound.thud, 0.5, 1.4);
  }
  if (id === 'throw') {
    sound.play(sound.thud, 0.6, 0.8);
    kickV += 1.2;
    g.bark(g.airborne[0].i, g.airborne.length > 1 ? 'Everybody flies!' : 'Wheeeeee!');
  }
  if (id === 'arrow') {
    sound.play(sound.snap, 0.8, 0.6);
    sound.play(sound.thud, 0.6, 1.6);
    kickV += 2;
    wide = 5;
  }
  if (id === 'rain') {
    sound.play(sound.star, 0.4, 1.4);
    hud.pop('It rains gold!', '#ffc64a', 70);
  }
  if (id === 'keg') {
    sound.play(sound.thud, 0.5, 0.7);
    kickV += 0.8;
  }
  if (id === 'rush') {
    sound.play(sound.star, 0.45, 2);
    hud.pop('Gold rush!', '#ffc64a', 90);
    wide = 9;
  }
  if (id === 'horn') {
    sound.play(sound.warHorn, 0.8);
    hud.pop('Everyone, dig here!', '#ffc64a', 60);
  }
  if (id === 'dragon') {
    sound.play(sound.roar, 0.9, 1.1);
  }
  if (id === 'party') {
    sound.jig();
    hud.pop('Everybody dance!', '#ffc64a', 90);
    wide = 6;
  }
}

// Small gongs ring high, great ones low. Which: the place on the wall.
function onGong(i, rung) {
  const n = GONGS[i].n;
  const s = view.gong.value;
  const axis = ['x', 'y', 'z'][i];
  sound.play(sound.noon, 0.85, [2.4, 1.7, 1.1][n]);
  sound.play(sound.anvil, 0.3, [0.8, 0.6, 0.42][n]);
  shakes = Math.max(shakes, 0.012 * (n + 1));
  gsap.killTweensOf(s, axis);
  // It swings into the room, never into the wall behind it.
  gsap.fromTo(s, { [axis]: -0.42 }, { [axis]: 0, duration: 4.5, ease: 'elastic.out(1.2, 0.14)' });
  if (rung === 0) {
    hud.hint('That one was out of turn.');
  } else if (rung < 3) {
    hud.hint(`${rung} of 3 gongs`);
  }
}

// The chest chews. Now and then it shows what it has earned.
function onBite(q, v) {
  bites++;
  bitten += v;
  const near = Math.hypot(q.x - app.game.p.x, q.z - app.game.p.z);
  sound.clink(2, 0.05 / (1 + near * 0.1));
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * 6.283;
    view.toss(q.x + Math.sin(q.turn) * 0.5, q.y + 0.4, q.z + Math.cos(q.turn) * 0.5, Math.cos(a) * 1.6, 3 + Math.random() * 2, Math.sin(a) * 1.6, 0.7, 0);
  }
  if (bites % 8 === 0) {
    hud.num(view, bitten, q.x, q.y + 1.3, q.z, true, 'Nibbles');
    bitten = 0;
  }
}

function onSlam(p, r, v) {
  stirAt = app.game.time;
  sound.play(sound.boom, 0.8, 0.75);
  sound.play(sound.crunch, 0.6, 0.7);
  shakes = Math.max(shakes, 0.045);
  kickV += 3;
  stop = calm ? 0 : 0.04;
  ring(p.x, p.y, p.z, r, 110);
  sayPay(v, p.x - Math.sin(yaw) * 2, p.y + 0.6, p.z - Math.cos(yaw) * 2);
}

function onGregLand(k, r, v, beans) {
  stirAt = app.game.time;
  const d = Math.hypot(k.x - app.game.p.x, k.z - app.game.p.z);
  sound.play(sound.boom, Math.max(0.2, 0.8 - d * 0.02), 0.95);
  shakes = Math.max(shakes, 0.04 / (1 + d * 0.12));
  ring(k.x, k.y, k.z, r, 60);
  if (beans) {
    burst(k, r);
  }
  sayPay(v, k.x, k.y + 0.6, k.z);
}

function onGregFind(i, v) {
  const at = app.game.dwarfAt(i);
  const y = app.game.ground(at.x, at.z);
  sound.play(sound.anvil, 0.3, 1.9);
  ring(at.x, y + 0.6, at.z, 1.2, 16);
  sayPay(v, at.x, y + 1.2, at.z);
}

function onBonk(i, at, count) {
  const g = app.game;
  const y = g.ground(at.x, at.z);
  sound.play(sound.anvil, 0.5, 0.8);
  sound.play(sound.thud, 0.5, 1.3);
  hud.punch();
  hud.pop(count > 0 && count < 7 ? `${count} of 7` : `${g.name(i)} digs ×3`, '#ffffff');
  kickV += 0.8;
  ring(at.x, y + 1, at.z, 1, 22);
}

// Where the dragon's breath lands: hard-edged flames, then flying slabs.
function onBurn(x, z, r) {
  stirAt = app.game.time;
  const g = app.game;
  const y = g.ground(x, z);
  const m = view.flyAt.value;
  const way = view.flyWay.value.z;
  shakes = Math.max(shakes, 0.02);
  sound.play(sound.boom, 0.35, 0.55 + Math.random() * 0.15);
  for (let i = 0; i < 34; i++) {
    const life = 0.22 + Math.random() * 0.3;
    const tx = x + (Math.random() - 0.5) * r * 1.8;
    const tz = z + (Math.random() - 0.5) * r * 1.8;
    const ty = y + Math.random() * 1.6;
    const mx = m.x;
    const my = m.y + 1;
    const mz = m.z + way * 5.4;
    view.toss(mx, my, mz, (tx - mx) / life, (ty - my) / life + 7 * life, (tz - mz) / life, life, 2, tx, ty, tz, Math.random() * 0.1);
  }
  ring(x, y, z, r * 0.8, 12);
}

function sayPay(v, x, y, z) {
  if (v > 0) {
    hud.num(view, v, x, y, z, true);
    hud.bump();
  }
}

function onBlast(k, r, v) {
  const g = app.game;
  const d = Math.hypot(k.x - g.p.x, k.z - g.p.z);
  const loud = k.small ? 0.5 : 0.9;
  stirAt = g.time;
  sound.play(sound.boom, Math.max(0.12, loud - d * 0.02), k.small ? 0.95 : 0.62);
  shakes = Math.max(shakes, (0.055 * loud) / (1 + d * 0.16));
  burst(k, r);
  sayPay(v, k.x, k.y + 1, k.z);
}

// Hard-edged fire and flying coins, for anything that blows up.
function burst(k, r) {
  const many = k.small ? 60 : 150;
  for (let i = 0; i < many; i++) {
    const q = Math.random() * 6.283;
    const s = Math.random() * r;
    const out = 2 + Math.random() * 7;
    const up = 4 + Math.random() * 9;
    if (i % 3 === 0) {
      const life = 0.25 + Math.random() * 0.4;
      view.toss(k.x, k.y, k.z, Math.cos(q) * out * 1.4, up, Math.sin(q) * out * 1.4, life, 2, k.x + Math.cos(q) * out * life * 1.4, k.y + 1 + Math.random() * 2, k.z + Math.sin(q) * out * life * 1.4);
    } else {
      view.toss(k.x + Math.cos(q) * s, k.y, k.z + Math.sin(q) * s, Math.cos(q) * out, up, Math.sin(q) * out, 1 + Math.random() * 0.7, 0);
    }
  }
}

function ringBell() {
  const m = view.move.value;
  sound.play(sound.noon, 0.9);
  sound.play(sound.noon, 0.7, 1, 1.9);
  sound.play(sound.noon, 0.5, 1, 3.8);
  gsap.killTweensOf(m, 'y');
  gsap.fromTo(m, { y: 0.55 }, { y: 0, duration: 7, ease: 'elastic.out(1.2, 0.16)' });
}

// Every secret has its own show, then its name and its gift.
function onSecret(q) {
  const g = app.game;
  const p = g.p;
  hud.secret(q, Object.keys(g.secrets).length);
  sound.play(sound.star, 0.35, 1.5);
  if (q.id === 'dragon') {
    wakeDragon();
  }
  if (q.id === 'door') {
    sound.play(sound.boom, 0.6, 0.4);
    gsap.to(view.move.value, { z: 1, duration: 3.4, ease: 'power2.in' });
  }
  if (q.id === 'king') {
    gsap.to(view.move.value, { w: 1, duration: 1.6, ease: 'power2.inOut' });
    sound.play(sound.noon, 0.5, 0.5);
  }
  if (q.id === 'arrow') {
    view.makeKit(g);
  }
  if (q.id === 'forge') {
    lightForge();
  }
  if (q.id === 'duck') {
    sound.play(sound.quack, 1);
    sound.play(sound.quack, 0.8, 1.2, 0.35);
    sound.play(sound.quack, 1, 0.8, 0.8);
  }
  if (q.id === 'mimic') {
    sound.play(sound.crunch, 0.8, 0.6);
    sound.play(sound.roar, 0.45, 2.6);
  }
  if (q.id === 'swarm') {
    for (let i = 0; i < 1500; i++) {
      view.toss(p.x, p.y, p.z, 0, 0, 0, 9 + Math.random() * 4, 3, p.x, p.y, p.z, Math.random() * 0.8);
    }
  }
  if (q.id === 'code') {
    for (let i = 0; i < 1800; i++) {
      const x = p.x + (Math.random() - 0.5) * 34;
      const z = p.z + (Math.random() - 0.5) * 34;
      view.toss(x, p.y + 22, z, 0, 0, 0, 1.75, 0, 0, 0, 0, Math.random() * 3);
    }
  }
  save();
}

// The furnace takes a breath, then lights the whole side hall.
function lightForge() {
  sound.play(sound.boom, 0.9, 0.45);
  sound.play(sound.roar, 0.5, 0.6, 0.2);
  shakes = Math.max(shakes, 0.04);
  gsap.fromTo(view.forge, { value: 0.03 }, { value: 1, duration: 1.5, ease: 'elastic.out(1, 0.5)', delay: 0.25 });
  gsap.to(view.hot, { value: 1, duration: 3, delay: 0.6 });
  gsap.delayedCall(0.35, () => view.shine(true));
  for (let i = 0; i < 160; i++) {
    const z = FORGE.z + (Math.random() - 0.5) * 6;
    const life = 0.5 + Math.random() * 0.7;
    const y = FORGE.y + 1 + Math.random() * 4;
    const vx = -6 - Math.random() * 12;
    const vy = 2 + Math.random() * 6;
    view.toss(FORGE.x - 0.4, y, z, vx, vy, 0, life, 2, FORGE.x - 0.4 + vx * life, y + vy * life, z, 0.2 + Math.random() * 0.5);
  }
}

function wakeDragon() {
  const d = view.drake.value;
  const g = app.game;
  sound.play(sound.roar, 1);
  const tl = gsap.timeline();
  tl.to(d, { x: 1.25, duration: 0.7, ease: 'back.out(1.6)' }, 0.25);
  tl.to(d, { z: 1, duration: 0.3, ease: 'power2.out' }, 0.9);
  tl.call(() => { shakes = 0.05; }, null, 0.95);
  tl.to(d, { z: 0, duration: 1.8, ease: 'power2.in' }, 1.6);
  const mx = DRAGON.x;
  const my = DRAGON.y + 1.2;
  const mz = DRAGON.z + 5.5;
  for (let i = 0; i < 700; i++) {
    const life = 0.6 + Math.random() * 0.7;
    const a = (Math.random() - 0.5) * 0.9;
    const far = 6 + Math.random() * 12;
    const tx = mx + Math.sin(a) * far;
    const tz = mz + Math.cos(a) * far;
    const ty = g.gold.at(tx, tz) + 0.5 + Math.random() * 3;
    view.toss(mx, my, mz, (tx - mx) / life, (ty - my) / life + 7 * life, (tz - mz) / life, life, 2, tx, ty, tz, 0.9 + Math.random() * 1.4);
  }
}

// Megacook breathes hard-edged shards of dragonfire.
function flames(a, rx, rz) {
  const g = app.game;
  const mx = g.p.x + rx * 0.35 + dir.x * 1.2;
  const my = view.eye.y - 0.35 + dir.y * 1.2;
  const mz = g.p.z + rz * 0.35 + dir.z * 1.2;
  for (let i = 0; i < 46; i++) {
    const life = 0.2 + Math.random() * 0.26;
    const tx = a.x + (Math.random() - 0.5) * 4.6;
    const ty = a.y + Math.random() * 0.7;
    const tz = a.z + (Math.random() - 0.5) * 4.6;
    view.toss(mx, my, mz, (tx - mx) / life, (ty - my) / life + 7 * life, (tz - mz) / life, life, 2, tx, ty, tz, Math.random() * 0.12);
  }
}

// The sale: coins stream to the pan, the beam tips, the purse counts up.
function onSell(v, n, far, full) {
  const g = app.game;
  const c = Math.min(150, 20 + Math.floor(n ** 0.42 * 2));
  const s = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < c; i++) {
    const y = far ? g.p.y + 14 : 6;
    const tx = far ? g.p.x : SCALE.x + s * 2.6;
    const tz = far ? g.p.z - 9 : SCALE.z;
    view.toss(g.p.x + (Math.random() - 0.5), g.p.y + 0.8, g.p.z + (Math.random() - 0.5), (Math.random() - 0.5) * 3, 4 + Math.random() * 3, (Math.random() - 0.5) * 3, 0.5 + Math.random() * 0.3, i % 10 === 0 && full ? 5 : 1, tx, y, tz, i * 0.007);
  }
  const steps = Math.min(14, 5 + Math.floor(n ** 0.25));
  for (let i = 0; i < steps; i++) {
    sound.play(sound.clinks?.[(i * 3) % 8], 0.2, 0.7 + i * 0.07, i * 0.055);
  }
  sound.play(sound.anvil, 0.35, full ? 1.5 : 1.1, steps * 0.055);
  hud.pop(`+${short(v)}`, '#ffc64a', full ? 84 : 60);
  hud.bump();
  if (!far) {
    const m = view.move.value;
    gsap.killTweensOf(m, 'x');
    gsap.timeline()
      .to(m, { x: s * 0.3, duration: 0.28, ease: 'power2.in', delay: 0.35 })
      .to(m, { x: 0, duration: 2.2, ease: 'elastic.out(1, 0.28)' });
    hud.hint(canBuy() ? OFFER : '');
  }
}

function canBuy() {
  const g = app.game;
  return UPGRADES.some((u) => g.open(u) && g.cost(u.id) <= g.purse);
}

function buy(id) {
  const g = app.game;
  if (state !== 'play' || g.buy(id)) {
    return;
  }
  if (shop.open) {
    shop.refuse(id);
  }
  sound.play(sound.thud, 0.3, 0.6);
}

function buyCheapest() {
  const g = app.game;
  if (!g.atScale()) {
    farShop();
    return;
  }
  const can = UPGRADES.filter((u) => g.open(u) && g.cost(u.id) <= g.purse);
  can.sort((a, b) => g.cost(a.id) - g.cost(b.id));
  if (can.length > 0) {
    buy(can[0].id);
  } else {
    hud.hint('Nothing you can pay for yet.');
  }
}

// The shop stands at the scale and nowhere else.
function farShop() {
  hud.hint('The shop is at the scale.');
  hud.point(4);
  sound.play(sound.thud, 0.3, 0.8);
}

// Offers the shop as you step up to the scale, and stops as you leave.
let wasAt = false;
function greet(g) {
  const at = g.atScale();
  if (at === wasAt) {
    return;
  }
  wasAt = at;
  if (at && canBuy()) {
    hud.hint(OFFER);
  } else if (!at && hud.hintNow === OFFER) {
    hud.hint('');
  }
}

function openGraphics(on) {
  settings.toggle(on);
  held = false;
  if (settings.open) {
    for (const k in keys) {
      keys[k] = 0;
    }
    document.exitPointerLock?.();
  } else if (state === 'play') {
    lock();
  }
  $('graphicsOut').textContent = state === 'title' ? 'Esc  Back' : 'Esc  Back to digging';
}

function openLedger() {
  const on = shop.ledger(app.game);
  gsap.to('#hud', { opacity: on || shop.open ? 0 : 1, duration: 0.15 });
}

function openStore(on) {
  if (state !== 'play' || on === shop.open) {
    return;
  }
  if (on && !app.game.atScale()) {
    farShop();
    return;
  }
  held = false;
  shop.toggle(on, app.game);
  gsap.to('#hud', { opacity: on ? 0 : 1, duration: 0.15 });
  if (on) {
    for (const k in keys) {
      keys[k] = 0;
    }
    document.exitPointerLock?.();
  } else {
    lock();
  }
}

const FIRST = {
  keg: 'F throws a keg where you look.',
  slam: 'R leaps and slams the gold.',
  throw: 'G throws Greg where you look.',
  rush: 'C starts a gold rush.',
  horn: 'H calls the whole crew to you.',
  grip: 'Every fifth swing is a giant one.',
  split: 'Your keg now bursts into small ones.',
  bounce: 'Thrown dwarves now bounce.',
  cloak: 'Hold Space in the air to glide.',
};

const BREAKS = {
  3: 'The bulges can be broken now',
  4: 'The fused floor can be broken now',
  6: 'It bites a layer deeper now',
  7: 'Nothing is too hard now',
};

function onBuy(id) {
  const g = app.game;
  // Buying several things in a row climbs the scale.
  const t = performance.now();
  spree = t - spreeAt < 1600 ? Math.min(14, spree + 1) : 0;
  spreeAt = t;
  sound.play(sound.anvil, 0.5, 0.84 * 1.0595 ** (spree * 2));
  sound.clink(4, 0.12);
  hud.hint(g.lvl[id] === 1 && FIRST[id] ? FIRST[id] : '');
  if (shop.open) {
    shop.draw(g);
    shop.bought(id);
  }
  if (id === 'tool') {
    const d = { v: 0 };
    hud.banner('New tool', TOOLS[g.lvl.tool].name, BREAKS[g.lvl.tool] ?? `${TOOLS[g.lvl.tool].coins.toLocaleString('en')} coins a swing`, 2);
    gsap.timeline({ onUpdate: () => { toolDrop = d.v; } })
      .to(d, { v: 1, duration: 0.18, ease: 'power2.in' })
      .call(() => { view.tool.geometry = view.toolGeos[g.lvl.tool]; })
      .to(d, { v: 0, duration: 0.55, ease: 'back.out(1.5)' });
  }
  save();
}

const LOOT_NAMES = ['Goblet', 'Crown', 'Jewel', 'Vase', 'Chest', 'Sword', 'Harp', 'Helm', 'Gold dwarf', 'Greg\'s lunch', 'Duck'];

function onTreasure(id, t, v) {
  view.hideTreasure(id);
  const now = performance.now();
  lootN = now - lootAt < 700 ? lootN + 1 : 1;
  lootV = lootN > 1 ? lootV + v : v;
  lootAt = now;
  hud.num(view, lootV, t.x, t.y + 0.5, t.z, true, lootN > 1 ? `${lootN} treasures` : LOOT_NAMES[t.type], 9);
  hud.bump();
  sound.play(sound.anvil, 0.28, 1.5 + t.type * 0.09);
  sound.play(sound.anvil, 0.2, 2 + t.type * 0.12, 0.09);
  for (let i = 0; i < 10; i++) {
    const q = (i / 10) * 6.283;
    view.toss(t.x, t.y + 0.3, t.z, Math.cos(q) * 2, 4, Math.sin(q) * 2, 0.8, 0);
  }
}

// The signature moment: the stone lights every coin in the hall.
function onFound() {
  const g = app.game;
  const s = g.stone;
  state = 'found';
  held = false;
  if (shop.open) {
    shop.toggle(false);
  }
  document.getElementById('ledger').hidden = true;
  hud.hint('');
  save();
  const top = g.gold.at(s.x, s.z);
  const dx = g.p.x - s.x;
  const dz = g.p.z - s.z;
  const d = Math.max(0.01, Math.hypot(dx, dz));
  const px = s.x + (dx / d) * 5.2;
  const pz = s.z + (dz / d) * 5.2;
  const lift = Math.max(top, s.y) + 2.6;
  const gem = view.gemU.value;
  end.x = px;
  end.z = pz;
  end.y = Math.max(g.ground(px, pz) + 1.5, lift + 0.4);
  end.yaw = nearest(Math.atan2(dx, dz), yaw);
  end.pitch = Math.atan2(lift - end.y, 5.2) + 0.12;
  sound.play(sound.star, 0.6);
  gsap.to('#hud', { opacity: 0, duration: 0.3 });
  const tl = gsap.timeline();
  tl.to(end, { k: 1, duration: 1.7, ease: 'power3.inOut' }, 0);
  tl.to(gem, { y: lift, duration: 2.2, ease: 'power3.inOut' }, 0.3);
  tl.to(gem, { w: 0.95, duration: 1.6, ease: 'back.out(1.6)' }, 1.4);
  tl.call(() => { wave.set(0, 1, 0.5); }, null, 1.9);
  tl.to(wave, { x: 135, duration: calm ? 0.1 : 4.6, ease: 'power2.in' }, 1.9);
  tl.to(view.u.uStone.value, { w: 0, duration: 1 }, 3);
  tl.call(showEnd, null, 3.6);
}

function nearest(a, b) {
  while (a - b > Math.PI) {
    a -= Math.PI * 2;
  }
  while (b - a > Math.PI) {
    a += Math.PI * 2;
  }
  return a;
}

function showEnd() {
  const g = app.game;
  document.exitPointerLock?.();
  const moved = Math.round(g.gold.dug * COINS_PER_M3);
  const min = Math.max(1, Math.round(g.time / 60));
  $('endText').textContent = `${moved.toLocaleString('en')} coins dug up in ${min} minute${min === 1 ? '' : 's'}. ${Object.keys(g.secrets).length} of ${SECRETS.length} secrets.`;
  $('again').textContent = `Next hoard, gold worth ${g.renown + 2} times`;
  $('copy').textContent = 'Copy my result';
  $('end').hidden = false;
  if (calm) {
    return;
  }
  gsap.from('#mark2 .ch', { y: -160, opacity: 0, duration: 0.9, ease: 'back.out(1.3)', stagger: 0.045 });
  gsap.from('#endText, #more, #again, #copy', { opacity: 0, y: 24, duration: 0.6, ease: 'power3.out', stagger: 0.09, delay: 0.7 });
}

$('more').addEventListener('click', () => {
  $('end').hidden = true;
  gsap.to(end, { k: 0, duration: 1.2, ease: 'power3.inOut' });
  gsap.to(wave, { z: 0, duration: 2.5 });
  gsap.to('#hud', { opacity: 1, duration: 0.4 });
  state = 'play';
  lock();
});
$('again').addEventListener('click', () => restart(true));
$('copy').addEventListener('click', async () => {
  const ok = await copy(`I found the Arkenstone! ${$('endText').textContent} ${SITE}`);
  $('copy').textContent = ok ? 'Copied' : 'Could not copy';
});

// A save is only thrown away after a second, separate yes.
function askWipe(on) {
  const g = app.game;
  const n = Object.keys(g.secrets).length;
  $('sureText').textContent = `Start over? You lose your gold, tools, crew and ${n === 1 ? '1 secret' : `${n} secrets`} for good.`;
  $('sure').hidden = !on;
  $('start').hidden = on;
  $('fresh').hidden = on;
  $(on ? 'keep' : 'start').focus({ focusVisible: false });
}
$('fresh').addEventListener('click', () => askWipe(true));
$('keep').addEventListener('click', () => askWipe(false));
$('wipe').addEventListener('click', () => {
  if (state !== 'title') {
    return;
  }
  moved = false;
  restart();
  play();
});

// The next hoard starts from nothing, but every coin pays more.
function restart(next) {
  const old = app.game;
  begin(null);
  hud.hint('');
  if (next) {
    app.game.renown = old.renown + 1;
  }
  $('end').hidden = true;
  end.k = 0;
  yaw = SPAWN.yaw;
  pitch = -0.12;
  gsap.to('#hud', { opacity: 1, duration: 0.4 });
  save();
  if (state === 'found') {
    state = 'play';
    lock();
  }
}

function play() {
  if (state !== 'title') {
    return;
  }
  state = 'enter';
  sound.start();
  lock();
  const go = () => {
    $('intro').hidden = true;
    document.body.classList.remove('title');
  };
  const tl = gsap.timeline();
  if (!calm) {
    tl.to('#mark .big .ch', { y: () => innerHeight * 1.1, duration: 0.75, ease: 'power3.in', stagger: { each: 0.035, from: 'random' } }, 0);
  }
  tl.to('#mark .small, .lead, #start, #fresh, #sure, #gear, .keys, .by', { opacity: 0, duration: 0.25 }, 0);
  tl.to(cam, { mix: 1, duration: calm ? 0.01 : 1.9, ease: 'power3.inOut' }, calm ? 0 : 0.25);
  tl.call(go);
  tl.to('#hud', { opacity: 1, duration: 0.5 });
  tl.call(() => {
    state = 'play';
    if (app.game.earned === 0) {
      hud.hint('Hold click to dig.');
    }
    if (moved) {
      hud.hint('Two new side halls are open. You kept your tools, crew and secrets.');
      moved = false;
    }
    if (app.game.away > 1) {
      hud.hint(`The crew earned ${short(app.game.away)} while you were away.`);
    }
  });
}

function lock() {
  sound.start();
  const p = canvas.requestPointerLock?.({ unadjustedMovement: true });
  p?.catch?.(() => canvas.requestPointerLock?.()?.catch?.(() => {}));
}

function save() {
  lastSave = performance.now();
  store(app.game.save());
}

$('start').addEventListener('click', play);
for (const b of document.querySelectorAll('#start, #fresh, #keep, #wipe, #more, #again, #copy')) {
  b.addEventListener('pointerenter', () => gsap.to(b, { x: 6, duration: 0.3, ease: 'back.out(2.4)' }));
  b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, duration: 0.3, ease: 'power2.out' }));
}

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || state !== 'play' || shop.open) {
    return;
  }
  if (settings.open) {
    openGraphics(false);
    return;
  }
  if (document.pointerLockElement !== canvas) {
    lock();
  }
  held = true;
});
addEventListener('mouseup', () => {
  held = false;
});
// Browsers can report one huge jump as the pointer is captured.
let calmUntil = 0;
document.addEventListener('pointerlockchange', () => {
  calmUntil = performance.now() + 120;
  // The browser keeps Esc to itself and only lets the mouse go.
  const free = document.pointerLockElement !== canvas;
  if (free && state === 'play' && !shop.open && !settings.open && $('ledger').hidden) {
    openGraphics(true);
  }
});
addEventListener('mousemove', (e) => {
  const free = document.pointerLockElement !== canvas;
  if (state !== 'play' || shop.open || settings.open || (free && e.buttons === 0)) {
    return;
  }
  if (performance.now() < calmUntil || Math.abs(e.movementX) + Math.abs(e.movementY) > 420) {
    return;
  }
  const turn = 0.0022 * (settings.own.mouse / 100);
  yaw -= e.movementX * turn;
  pitch = Math.max(-1.45, Math.min(1.3, pitch - e.movementY * turn));
});
const MAP = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', Space: 'jump' };
addEventListener('keydown', (e) => {
  if (MAP[e.code]) {
    keys[MAP[e.code]] = shop.open ? 0 : 1;
    if (state === 'play') {
      e.preventDefault();
    }
  }
  if (e.repeat) {
    return;
  }
  const k = e.key.toLowerCase();
  if (TEST && state === 'play' && debug.key(e)) {
    return;
  }
  if (perf.key(k)) {
    return;
  }
  if (k === 'tab' && !settings.open) {
    e.preventDefault();
  }
  if ((k === 'o' && !shop.open && $('ledger').hidden) || (k === 'escape' && settings.open)) {
    openGraphics();
    return;
  }
  if (settings.open) {
    return;
  }
  if (k === 'escape' && !$('sure').hidden && state === 'title') {
    askWipe(false);
    return;
  }
  if (k === 'escape' || k === 'e') {
    if (!$('ledger').hidden) {
      openLedger();
    } else if (shop.open || k === 'e') {
      openStore(!shop.open);
    } else {
      openGraphics(true);
    }
    return;
  }
  const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
  if (way && shop.open) {
    e.preventDefault();
    shop.walk(...way);
    return;
  }
  pressed = true;
  const power = POWERS.find((q) => q.key.toLowerCase() === k);
  if (k === 'p') {
    perf.toggle();
  } else if (k === 'm') {
    sound.muted = !sound.muted;
  } else if (state !== 'play') {
    return;
  } else if (k === 'l') {
    openLedger();
  } else if (k === 'b') {
    buyCheapest();
  } else if (power && !shop.open) {
    app.game.use(power.id, dir.x, dir.y, dir.z);
  }
});


$('gear').addEventListener('click', () => openGraphics(true));
$('graphicsOut').addEventListener('click', () => openGraphics(false));
$('storeOut').addEventListener('click', () => openStore(false));
$('storeSecrets').addEventListener('click', openLedger);
$('ledger').addEventListener('click', openLedger);

addEventListener('keyup', (e) => {
  if (MAP[e.code]) {
    keys[MAP[e.code]] = 0;
  }
});
addEventListener('blur', () => {
  held = false;
  for (const k in keys) {
    keys[k] = 0;
  }
});
addEventListener('resize', () => view.resize(innerWidth, innerHeight));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && app.game && state !== 'title') {
    save();
  }
});

function control(g, dt) {
  const f = keys.w - keys.s;
  const r = keys.d - keys.a;
  const l = f !== 0 && r !== 0 ? 0.7071 : 1;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const ox = g.p.x;
  const oz = g.p.z;
  g.move(dt, (-sin * f + cos * r) * l, (-cos * f - sin * r) * l, keys.jump === 1);
  const d = Math.hypot(g.p.x - ox, g.p.z - oz);
  if (g.p.ground) {
    bob += d * 1.9;
    stride += d;
    g.sweep(d);
  }
  if (stride > 1.5) {
    stride = 0;
    g.step();
    if (g.gold.at(g.p.x, g.p.z) > floorAt(g.p.x, g.p.z)) {
      sound.clink(2, 0.05);
    }
  }
}

// After a good rest the tool works alone while you stand still.
function alone(g) {
  // A full bag stops it, or it would throw good gold away.
  if (!g.secrets.idle || g.still < 1.2 || !g.aim.hit || g.bag >= BAGS[g.lvl.bag]) {
    return false;
  }
  const p = g.plateAt(g.aim.x, g.aim.z);
  return p < 0 || !g.locked(p);
}

function swing(g, dt) {
  const seen = yaw + pitch * 7;
  g.hands(dt, held || pressed || shop.open || seen !== lookWas || keys.w + keys.a + keys.s + keys.d + keys.jump > 0);
  lookWas = seen;
  pressed = false;
  const on = held || alone(g);
  if (on || phase > 0) {
    phase += dt / g.period();
    if (phase >= IMPACT && fired === false) {
      fired = true;
      g.swing();
    }
    if (phase >= 1) {
      phase = on ? phase - 1 : 0;
      fired = false;
    }
  }
  swingK = phase;
}

// Where each tool sits and how big it is: right, down, away, size.
const POSE = [
  [0.42, 0.4, 0.62, 0.92],
  [0.42, 0.4, 0.62, 1],
  [0.43, 0.41, 0.64, 1.08],
  [0.5, 0.47, 0.68, 1.08],
  [0.5, 0.48, 0.86, 0.74],
  [0.52, 0.5, 0.92, 0.81],
  [0.5, 0.48, 1.04, 0.87],
  [0.52, 0.5, 1.08, 0.94],
  [0.55, 0.52, 1.12, 1],
];

function poseTool(g, now) {
  const t = g.lvl.tool;
  const p = swingK;
  let th = -1.22;
  let push = 0;
  if (p > 0) {
    if (p < IMPACT * 0.55) {
      const k = p / (IMPACT * 0.55);
      th += 0.42 * k * (2 - k);
      push = 0.1 * k;
    } else if (p < IMPACT) {
      const k = (p - IMPACT * 0.55) / (IMPACT * 0.45);
      th += 0.42 - 1.12 * k * k;
      push = 0.1 - 0.3 * k * k;
    } else {
      const k = (p - IMPACT) / (1 - IMPACT);
      const e = 1 - (1 - k) * (1 - k) * (1 - k);
      th += -0.7 * (1 - e);
      push = -0.2 * (1 - e);
    }
  }
  const drill = t > 3;
  if (drill) {
    th = -1.52 + (th + 1.22) * 0.18;
    push *= t > 6 ? -1.1 : 1;
    if (p > 0) {
      th += Math.sin(now * 90) * 0.012;
    }
  }
  const sway = Math.sin(bob) * 0.012;
  toolE.set(th, 0.12, 0.2, 'YXZ');
  view.toolM.makeRotationFromEuler(toolE);
  view.spin.value += ((p > 0 ? 24 : 0) - spinV) * 0.004 + spinV * 0.016;
  spinV += ((p > 0 ? 24 : 0) - spinV) * 0.08;
  const q = POSE[t];
  const size = q[3];
  view.toolM.scale(toolS.set(size, size, size));
  view.toolM.setPosition(q[0] + sway, -q[1] - Math.abs(Math.cos(bob)) * 0.012 - toolDrop * 0.9 - (1 - cam.mix) * 1.5 - end.k * 1.5, -q[2] + push);
}

function placeCamera(g, now) {
  let x = g.p.x;
  let y = g.p.y + EYE + Math.abs(Math.sin(bob)) * 0.035;
  let z = g.p.z;
  let a = yaw;
  let b = pitch - kick * 0.03;
  let roll = 0;
  if (shakes > 0.0005 && !calm) {
    roll = Math.sin(now * 61) * shakes;
    b += Math.sin(now * 47) * shakes * 0.6;
  }
  if (cam.mix < 1) {
    const k = 1 - cam.mix;
    const sway = calm ? 0 : Math.sin(now * 0.14);
    x += (cam.x + sway * 3.5 - x) * k;
    y += (cam.y - y) * k;
    z += (cam.z - z) * k;
    a += (cam.yaw + sway * 0.05 - a) * k;
    b += (cam.pitch - b) * k;
  }
  if (end.k > 0) {
    x += (end.x - x) * end.k;
    y += (end.y - y) * end.k;
    z += (end.z - z) * end.k;
    a += (end.yaw - a) * end.k;
    b += (end.pitch - b) * end.k;
  }
  if (perf.run) {
    const t = perf.run.t / 6;
    x = Math.sin(t * 6.283) * 9;
    z = 44 - t * 84;
    y = g.ground(x, z) + 1.7 + Math.sin(t * 3.1416) * 2.5;
    a = Math.sin(t * 12.566) * 0.9;
    b = -0.22;
  }
  const want = (g.time < g.rushEnd ? 7 : 0) + wide;
  if (Math.abs(want - fov) > 0.05) {
    fov = want;
    view.setWide(fov);
  }
  view.setCamera(x, y, z, a, b, roll);
  dir.set(-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b));
  lamp.set(x + Math.cos(a) * 0.4, y + 0.3, z - Math.sin(a) * 0.4);
}

// Keeps the stone and the camera above gold that slides back in.
function holdStone(g) {
  const s = g.stone;
  const gem = view.gemU.value;
  if (gem.w > 0.55) {
    gem.y = Math.max(gem.y, g.gold.at(s.x, s.z) + 1.9);
  }
  const floor = g.ground(end.x, end.z) + 1.5;
  end.y = Math.max(end.y, floor, gem.y + 0.3);
  end.pitch = Math.atan2(gem.y - end.y, 5.2) + 0.06;
}

// Coins that fly out of the hidden door while the second hoard pours.
function flood(g) {
  if (g.flood <= 0 || g.flood > 14) {
    return;
  }
  for (let i = 0; i < 7; i++) {
    const w = (Math.random() - 0.5) * 2.6;
    view.toss(DOOR.x + 0.4, DOOR.y + 0.6 + Math.random() * 4, DOOR.z + w, 3 + Math.random() * 4, 1 + Math.random() * 2, w * 0.8, 1.1, 0);
  }
  if (Math.random() < 0.2) {
    sound.clink(5, 0.12);
  }
}

let prev = performance.now();
let focused = true;
// When the next picture is due, if the frame rate is limited.
let due = 0;
addEventListener('focus', () => {
  focused = true;
});
addEventListener('blur', () => {
  focused = false;
});
function frame() {
  const t0 = performance.now();
  if (!focused && !perf.run && t0 - prev < 32) {
    return;
  }
  const gap = settings.now.cap > 0 ? 1000 / settings.now.cap : 0;
  if (gap > 0 && !perf.run) {
    if (t0 < due - 1.5) {
      return;
    }
    due = Math.max(due + gap, t0);
  }
  const raw = (t0 - prev) / 1000;
  prev = t0;
  // A burst holds the picture still for a blink.
  stop = Math.max(0, stop - raw);
  const dt = stop > 0 ? 0.0005 : Math.min(raw, 0.05);
  wide *= Math.exp(-Math.min(raw, 0.05) * 5);
  streakUp = held ? streakUp : 0;
  const now = t0 / 1000;
  const g = app.game;
  if (state === 'play' && !perf.run) {
    control(g, dt);
    swing(g, dt);
  }
  kickV += (-kick * 210 - kickV * 17) * dt;
  kick += kickV * dt;
  shakes *= Math.exp(-dt * 11);
  g.update(dt);
  slideRate += (g.gold.moved / Math.max(dt, 0.001) - slideRate) * 0.2;
  g.gold.moved = 0;
  // Only gold you moved yourself is heard, never the crew's steady digging.
  sound.setSlide(slideRate * Math.exp((stirAt - g.time) * 1.6));
  if (state === 'found') {
    holdStone(g);
  }
  placeCamera(g, now);
  poseTool(g, now);
  if (state === 'play') {
    g.look(view.eye.x, view.eye.y, view.eye.z, dir.x, dir.y, dir.z, dt);
    flood(g);
    greet(g);
  }
  view.render(g.time + g.acc);
  hud.update(g, view, now, dt);
  if (shop.open && Math.floor(now * 4) !== Math.floor((now - raw) * 4)) {
    shop.draw(g);
  }
  perf.sample(raw, performance.now() - t0);
  perf.update(now);
  if (state === 'play' && t0 - lastSave > 30000) {
    save();
  }
}

// Vercel Web Analytics: page visits only, no cookies, live site only.
function countVisit() {
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    return;
  }
  window.va = window.va || ((...a) => (window.vaq = window.vaq || []).push(a));
  const s = document.createElement('script');
  s.src = '/_vercel/insights/script.js';
  s.defer = true;
  document.head.append(s);
}

async function boot() {
  const saved = await load();
  begin(saved);
  // An older kind of save keeps its tools, crew and secrets in a new hall.
  const old = saved ? null : await loadOld();
  if (old && old.earned > 0) {
    app.game.carry(old);
    moved = true;
    view.attach(app.game);
    view.tool.geometry = view.toolGeos[app.game.lvl.tool];
    hud.shown = app.game.purse;
  }
  $('start').textContent = 'Start digging';
  $('start').disabled = false;
  document.body.classList.remove('wait');
  if (app.game.earned > 0) {
    $('start').textContent = 'Keep digging';
    $('fresh').hidden = false;
  }
  view.resize(innerWidth, innerHeight);
  view.warm();
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(frame);
  if (!TEST) {
    return;
  }
  window.ark = { POSE, settings, shop, openStore, app, view, perf, hud, sound, cam, end, look: (y, p) => { yaw = y; pitch = p; }, hold: (v) => { held = v; }, state: () => state };
}

boot();
