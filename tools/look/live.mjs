// Plays a live build like a stranger would: node live.mjs <address or folder> <picture folder>
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join } from 'node:path';

const [site, out] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  try {
    const body = await readFile(join(site, path === '/' ? 'index.html' : path));
    res.setHeader('content-type', TYPES[extname(path === '/' ? '.html' : path)] || TYPES['.html'].replace('text/html', path === '/' ? 'text/html' : 'application/octet-stream'));
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
let url = site;
if (!site.startsWith('https://')) {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  url = `http://127.0.0.1:${server.address().port}/`;
}
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=0', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu',
  `--user-data-dir=${join(out, `chrome-${process.pid}`)}`, '--window-size=1600,900', '--mute-audio', '--no-first-run', 'about:blank',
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
let wrong = 0;
const wait = new Map();
sock.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id) {
    wait.get(m.id)?.(m.result ?? { error: m.error });
    wait.delete(m.id);
  } else if (m.method === 'Runtime.exceptionThrown') {
    wrong++;
    console.log('ERROR', m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    wrong++;
    console.log('console', ...m.params.args.map((a) => a.value ?? a.description));
  }
});
const send = (method, params = {}) => new Promise((ok) => {
  n++;
  wait.set(n, ok);
  sock.send(JSON.stringify({ id: n, method, params, sessionId: session }));
});
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
const key = async (code, k) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k });
};
const shot = async (name) => writeFile(join(out, `${name}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
session = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await rest(5000);
await shot('title');
const [x, y] = await run("(() => { const r = document.getElementById('start').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
await mouse('mousePressed', x, y);
await mouse('mouseReleased', x, y);
await rest(4500);
console.log('console handle:', await run('typeof window.ark'), '| cheat list:', await run("String(document.getElementById('debug'))"));
const before = await run("document.getElementById('gold').textContent");
await key('Backquote', '`');
await key('Digit1', '1');
await key('Digit2', '2');
await rest(1500);
console.log('gold before and after the cheat keys:', before, await run("document.getElementById('gold').textContent"));
// Around the scale, out onto the gold, eyes on the ground.
const walk = async (code, ms) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: code.slice(3).toLowerCase() });
  await rest(ms);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: code.slice(3).toLowerCase() });
};
await walk('KeyD', 1500);
await walk('KeyW', 3500);
for (let i = 1; i <= 8; i++) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 800, y: 450 + i * 30 });
  await rest(40);
}
// The first mouse move turns the view by chance, so look around for gold.
for (let turn = 0; turn < 7; turn++) {
  await mouse('mousePressed', 800, 450);
  await rest(1800);
  await mouse('mouseReleased', 800, 450);
  if (!(await run("document.getElementById('hud').innerText")).includes('0 / 600')) {
    break;
  }
  for (let i = 0; i < 6; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 800 + i * 40, y: 450 + i * 12 });
    await rest(30);
  }
  await walk('KeyW', 900);
}
console.log('bag after digging:', await run("document.getElementById('hud').innerText.replace(/\\s+/g, ' ').slice(0, 160)"));
await shot('play');
await key('KeyP', 'p');
await rest(900);
console.log('P panel:', await run("document.getElementById('perf').innerText.replace(/\\s+/g, ' ').slice(-190)"));
await key('KeyP', 'p');
console.log('errors', wrong);
await send('Browser.close');
sock.close();
server.close();
setTimeout(() => process.exit(0), 300);
