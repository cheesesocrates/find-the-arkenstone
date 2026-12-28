// Takes the same pictures of any build: node look.mjs <site> <out> [names]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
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
const go = async () => { await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?seed=1` }); await run('new Promise((ok) => { const f = () => window.ark ? ok(1) : setTimeout(f, 50); f(); })'); };
await go(); await rest(500); await shot('title');
await key('Escape', 'Escape', 27); await rest(600);
console.log('title Esc opens', await run('ark.settings.open')); await shot('titlemenu');
await key('Escape', 'Escape', 27); await rest(400); console.log('closed', await run('!ark.settings.open'));
const click = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
const spot = await run("(() => { const r = document.getElementById('start').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
await click(...spot); await rest(3500);
console.log('state', await run('ark.state()'), 'locked', await run('!!document.pointerLockElement'));
await run('document.exitPointerLock()'); await rest(600);
console.log('losing the mouse opens', await run('ark.settings.open')); await shot('menu');
await run(`document.querySelector('[data-k="shadows"][data-v="2"]').click()`); await rest(2500);
console.log('shadows', await run('ark.view.defs.SHADOWS'), 'quality', await run('ark.settings.quality'));
await run(`(() => { const i = document.querySelector('[data-s="fov"]'); i.value = 90; i.dispatchEvent(new Event('input', { bubbles: true })); const m = document.querySelector('[data-s="sound"]'); m.value = 30; m.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await rest(300); console.log('fov', await run('ark.view.camera.fov'), 'gain', await run('ark.sound.out?.gain.value')); await shot('menu2');
await key('Escape', 'Escape', 27); await rest(1600);
console.log('Esc closes', await run('!ark.settings.open'), 'locked again', await run('!!document.pointerLockElement'));
await key('e', 'KeyE', 69); await rest(300);
console.log('shop far away', await run('ark.shop.open'), await run("document.getElementById('hint').textContent")); await shot('far');
await run('ark.app.game.p.x = -3; ark.app.game.p.z = 45; ark.app.game.p.y = ark.app.game.ground(-3, 45)'); await rest(400);
await key('e', 'KeyE', 69); await rest(700); console.log('shop at the scale', await run('ark.shop.open')); 
await key('e', 'KeyE', 69); await rest(700); console.log('menu stays shut after shop', await run('!ark.settings.open && !ark.shop.open'));
await run('ark.app.game.p.x = 0; ark.app.game.p.z = 33; ark.app.game.p.y = ark.app.game.ground(0, 33); ark.look(0, -.6); ark.app.game.bag = 600; ark.hold(true)'); await rest(1500);
console.log('full:', await run("document.getElementById('hint').textContent"), '|', await run("document.getElementById('bagText').textContent"), 'dug', await run('ark.app.game.gold.dug')); await shot('full');
await go(); console.log('kept after reload', await run('JSON.stringify([ark.settings.now, ark.settings.own, ark.settings.quality])'));
await send('Browser.close');
sock.close();
server.close();
setTimeout(() => process.exit(0), 300);
