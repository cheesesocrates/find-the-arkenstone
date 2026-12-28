// Takes the same pictures of any build: node look.mjs <site> <out> [names]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join } from 'node:path';
import { VIEWS } from './views.js';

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
for (const name of Object.keys(VIEWS)) {
  if (only && !only.split(',').includes(name)) {
    continue;
  }
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?seed=${process.env.SEED || 1}` });
  const up = await run('new Promise((ok) => { let n = 0; const f = () => window.ark ? ok(1) : n++ > 200 ? ok(0) : setTimeout(f, 50); f(); })');
  if (!up) {
    console.log('The page never started.');
    break;
  }
  // SET=low picks a graphics preset before the picture.
  if (process.env.SET) {
    await run(`ark.settings.pick('quality', '${process.env.SET}')`);
  }
  const said = await run(`(${VIEWS[name]})(window.ark).then((v) => v)`);
  // Lets the picture settle, then reads how long the card needs for it.
  const cost = await run(`new Promise((ok) => {
    const v = ark.view;
    v.flags.dynres = false;
    v.scale = v.most || 1;
    v.applyScale();
    const ms = [];
    const t0 = performance.now();
    let frames = 0;
    const gaps = [];
    let last = t0;
    const f = () => {
      frames++;
      const now = performance.now();
      gaps.push(now - last);
      last = now;
      if (v.gpuLast && ms.at(-1) !== v.gpuLast) ms.push(v.gpuLast);
      if (performance.now() - t0 < 1500) requestAnimationFrame(f);
      else { ms.sort((a, b) => a - b); gaps.sort((a, b) => a - b); ok({ slow: gaps[Math.floor(gaps.length * .99)], gpu: ms[ms.length >> 1], fps: frames / 1.5, calls: v.stats.calls, tris: v.stats.tris }); }
    };
    f();
  })`);
  const pic = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(out, `${name}.png`), Buffer.from(pic.data, 'base64'));
  console.log(name.padEnd(9), 'gpu ms', cost?.gpu?.toFixed(2), 'fps', cost?.fps?.toFixed(0), 'slowest', cost?.slow?.toFixed(1), 'calls', cost?.calls, 'tris', cost?.tris, said ?? '');
}
await send('Browser.close');
sock.close();
server.close();
setTimeout(() => process.exit(0), 300);
