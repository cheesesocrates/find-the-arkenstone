// Plays by itself and tells which frames were slow, and why.
// node play.mjs <site> <out> [names]   LOW=1 weak chip, SET=low preset
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join } from 'node:path';

const [site, out, only] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const wide = Number(process.env.W || 1920);
const tall = Number(process.env.H || 1080);

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0]);
  try {
    const body = await readFile(join(site, path === '/' ? 'index.html' : path));
    res.setHeader('content-type', TYPES[extname(path === '/' ? '.html' : path)] || (path === '/' ? 'text/html' : 'application/octet-stream'));
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
await mkdir(out, { recursive: true });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=0', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', process.env.LOW ? '--force_low_power_gpu' : '--force_high_performance_gpu', ...(process.env.FREE ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []),
  `--user-data-dir=${join(out, `chrome-${process.pid}`)}`, `--window-size=${wide},${tall}`, '--force-device-scale-factor=1', '--mute-audio', '--no-first-run', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((ok) => {
  let s = '';
  chrome.stderr.on('data', (d) => {
    s += d;
    const m = s.match(/ws:\/\/\S+/);
    if (m) {
      ok(m[0]);
    }
  });
});
const sock = new WebSocket(ws);
await new Promise((ok) => sock.addEventListener('open', ok));
let n = 0;
let session;
const wait = new Map();
sock.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id) {
    wait.get(m.id)?.(m.result ?? { error: m.error });
    wait.delete(m.id);
  } else if (m.method === 'Runtime.exceptionThrown') {
    console.log('ERROR', m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type !== 'debug') {
    console.log('page:', ...m.params.args.map((a) => String(a.value ?? a.description).slice(0, 1500)));
  }
});
const send = (method, params = {}) => new Promise((ok) => {
  n++;
  wait.set(n, ok);
  sock.send(JSON.stringify({ id: n, method, params, sessionId: session }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
session = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: wide, height: tall, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails || r.error) {
    console.log('ERROR', r.exceptionDetails?.exception?.description ?? JSON.stringify(r.error ?? r));
  }
  return r.result?.value;
};
const GAMES = {
  early: 'g.lvl.crew = 2; g.setCrew();',
  middle: 'g.lvl.crew = 5; g.setCrew(); tool(4); g.lvl.keg = 2; g.lvl.slam = 1;',
  late: 'g.lvl.crew = 10; g.setCrew(); tool(8); for (const k of ["keg", "slam", "throw", "rush", "horn", "dragon", "arrow", "rain", "split", "bounce"]) if (k in g.lvl) g.lvl[k] = 3; g.lvl.bag = 7; g.lvl.boots = 4;',
};
// HOLD=1 keeps the picture at one size, to compare builds.
const PLAY = `async (setup) => {
  const HOLD = ${process.env.HOLD ? 1 : 0};
  const g = ark.app.game;
  const v = ark.view;
  const tool = (t) => { g.lvl.tool = t; g.lockPlates(); v.tool.geometry = v.toolGeos[t]; };
  document.getElementById('start').click();
  await new Promise((ok) => setTimeout(ok, 1500));
  if (HOLD) v.flags.dynres = false;
  eval(setup);
  const spent = {};
  const log = [];
  const watch = (o, k, name) => {
    if (!o?.[k]) return;
    const was = o[k].bind(o);
    o[k] = (...q) => {
      const a = performance.now();
      const r = was(...q);
      spent[name] = (spent[name] || 0) + performance.now() - a;
      return r;
    };
  };
  watch(g, 'update', 'game');
  watch(g, 'swing', 'swing');
  watch(v, 'uploadGold', 'gold');
  watch(v, 'uploadCrew', 'crew');
  watch(v, 'uploadFly', 'fly');
  watch(v, 'refreshCache', 'cache');
  watch(v, 'cullPatches', 'patches');
  watch(v.light, 'update', 'light');
  watch(v, 'draw', 'draw');
  watch(v, 'render', 'render');
  watch(ark.hud, 'update', 'hud');
  watch(ark.perf, 'update', 'perf');
  // Times every picture on the card, not one in twelve.
  const cards = [];
  const render = v.render.bind(v);
  let seen = 0;
  // ASK=none never asks the card, ASK=game only as often as the game.
  const ASK = '${process.env.ASK || 'all'}';
  if (ASK === 'none') v.timer = null;
  if (ASK === 'all') v.render = (t) => {
    v.readTimers();
    if (v.gpuLast && v.gpuLast !== seen) {
      seen = v.gpuLast;
      cards.push(seen);
    }
    v.frame = 0;
    render(t);
  };
  ark.hold(true);
  const t0 = performance.now();
  let last = 0;
  let yaw = 0;
  let n = 0;
  let note = '';
  const ONLY = '${process.env.ONLY || ''}';
  return new Promise((ok) => {
    const f = (t) => {
      if (last) {
        log.push({ ms: t - last, at: (t - t0) / 1000, did: { ...spent }, more: note + ' sent ' + Math.round(v.stats.upload / 1024) + 'K coins ' + v.stats.fresh + ' dug ' + g.gold.dug.toFixed(0) + ' y ' + g.p.y.toFixed(1) + ' tris ' + v.stats.tris + ' card ' + (v.gpuLast || 0).toFixed(1) });
      }
      for (const k in spent) delete spent[k];
      last = t;
      yaw += 0.004;
      n++;
      ark.look(Math.sin(yaw) * 1.4, -0.55 + Math.sin(yaw * 2) * 0.2);
      g.bag = 0;
      g.p.x = Math.sin((t - t0) / 5000) * 9;
      g.p.z = 38 - (t - t0) / 1000 * 2;
      if (g.p.y < g.ground(g.p.x, g.p.z)) g.p.y = g.ground(g.p.x, g.p.z);
      if (n % 60 === 0) for (const id of ['keg', 'slam', 'throw', 'rush', 'horn', 'dragon', 'arrow', 'rain']) if ((!ONLY || ONLY === id) && g.use(id, 0, -0.4, -0.9)) { note = id; break; }
      if (t - t0 < 11000) { requestAnimationFrame(f); return; }
      const use = log.filter((q) => q.at > 1);
      const s = use.map((q) => q.ms).sort((a, b) => a - b);
      const slow = use.slice().sort((a, b) => b.ms - a.ms).slice(0, 9);
      const mean = {};
      for (const q of use) for (const k in q.did) mean[k] = (mean[k] || 0) + q.did[k] / use.length;
      const show = (d) => Object.entries(d).filter((q) => q[1] > 0.25).map((q) => q[0] + ' ' + q[1].toFixed(1)).join(', ');
      cards.splice(0, 20);
      cards.sort((a, b) => a - b);
      const part = (p) => (cards[Math.floor(cards.length * p)] || 0).toFixed(1) + ' ms';
      ok('middle ' + (1000 / s[s.length >> 1]).toFixed(0) + ' fps, 1% low ' + (1000 / s[Math.floor(s.length * .99)]).toFixed(0) + ', worst ' + s.at(-1).toFixed(0) + ' ms, card ' + part(.5) + ', 1% slowest ' + part(.99) + ' of ' + cards.length + ', ' + (ark.settings?.level || 'old') + ', size ' + v.scale.toFixed(2) + ', crew ' + g.crewN + '\\n   mean: ' + show(mean) + '\\n' + slow.map((q) => '   ' + q.at.toFixed(1) + 's ' + q.ms.toFixed(0) + ' ms: ' + q.more + ' | ' + show(q.did)).join('\\n'));
    };
    requestAnimationFrame(f);
  });
}`;
for (const name of Object.keys(GAMES)) {
  if (only && !only.split(',').includes(name)) {
    continue;
  }
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?seed=${process.env.SEED || 1}` });
  await run('new Promise((ok) => { const f = () => window.ark ? ok(1) : setTimeout(f, 50); f(); })');
  if (process.env.SET) {
    await run(`ark.settings.pick('quality', '${process.env.SET}')`);
  }
  console.log(name.padEnd(7), await run(`(${PLAY})(${JSON.stringify(GAMES[name])})`));
}
await send('Browser.close');
sock.close();
server.close();
setTimeout(() => process.exit(0), 300);
