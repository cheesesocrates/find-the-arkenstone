// Takes the same pictures of any build: node look.mjs <site> <out> [names]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join } from 'node:path';

let [site, out, only] = process.argv.slice(2);
const next = only;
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
  '--headless=new', '--remote-debugging-port=0', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', process.env.LOW ? '--force_low_power_gpu' : '--force_high_performance_gpu', '--disable-frame-rate-limit', '--disable-gpu-vsync',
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

const shot = async (n) => { const pic = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(out, n + '.png'), Buffer.from(pic.data, 'base64')); };
const rest = (ms) => new Promise((k) => setTimeout(k, ms));
const key = async (k, code, n) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: n }); };
const go = async () => { await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` }); await run('new Promise((ok) => { const f = () => window.ark ? ok(1) : setTimeout(f, 50); f(); })'); };

await go(); await rest(500);
await run("document.getElementById('start').click()"); await rest(3500);
await run(`(async () => { const g = ark.app.game; g.earn(5e6); g.lvl.tool = 5; g.lvl.crew = 4; g.lvl.bag = 3; g.setCrew(); g.lockPlates(); g.reveal('forge'); for (let i = 0; i < 60; i++) g.gold.dig(-5 + i % 10, 30 - i / 8, 2, 3); ark.look(0, -.6); ark.hold(true); await new Promise((k) => setTimeout(k, 4000)); ark.hold(false); })()`);
const tell = 'JSON.stringify({ v: !!ark.settings, purse: Math.round(ark.app.game.purse), lvl: ark.app.game.lvl, crew: ark.app.game.crewN, dug: ark.app.game.gold.dug.toFixed(1), secrets: ark.app.game.secrets, stone: ark.app.game.stone, start: document.getElementById("start").textContent })';
console.log('old', await run(tell));
await run("dispatchEvent(new Event('pagehide')); dispatchEvent(new Event('beforeunload')); document.dispatchEvent(new Event('visibilitychange'))"); await rest(30500); await rest(1500);
site = next;
await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` }); await rest(3000);
await run('new Promise((ok) => { const f = () => window.ark ? ok(1) : setTimeout(f, 50); f(); })');
console.log('new', await run(tell));
await run("document.getElementById('start').click()"); await rest(3500);
await run("ark.look(0, -.6); ark.hold(true)"); await rest(3000);
console.log('playing', await run(tell)); await shot('oldsave');
await send('Browser.close');
sock.close();
server.close();
setTimeout(() => process.exit(0), 300);
