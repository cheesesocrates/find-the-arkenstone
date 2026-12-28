// Films shots in a hidden Chrome: node run.mjs <still|film> <shot> [times]
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join } from 'node:path';

const HERE = import.meta.dirname;
const SITE = process.env.FILM_OUT;
const WORK = process.env.FILM_WORK;
const [mode, name, ...rest] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp4': 'video/mp4' };
const wide = process.env.W || '1920';
const tall = process.env.H || '1080';
const kids = [];

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0]);
  if (req.method === 'POST') {
    const bits = [];
    for await (const b of req) {
      bits.push(b);
    }
    const to = join(WORK, path);
    await mkdir(join(to, '..'), { recursive: true });
    await writeFile(to, Buffer.concat(bits));
    res.end('ok');
    return;
  }
  const from = path === '/cut.edl' ? join(HERE, 'edl.json') : /^\/(src|node_modules)\//.test(path) ? join(HERE, '../..', path) : path === '/clock.js' || path.startsWith('/cut') ? join(HERE, path) : path.startsWith('/work/') ? join(WORK, path.slice(5)) : join(SITE, path === '/' ? 'index.html' : path);
  try {
    const body = await readFile(from);
    res.setHeader('content-type', TYPES[extname(from)] || 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=0', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu',
  `--user-data-dir=${join(WORK, `chrome-${process.pid}`)}`, `--window-size=${wide},${tall}`, '--force-device-scale-factor=1', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
kids.push(chrome);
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
const wait = new Map();
sock.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id) {
    wait.get(m.id)?.(m.result ?? { error: m.error });
    wait.delete(m.id);
  } else if (m.method === 'Runtime.consoleAPICalled') {
    console.log(...m.params.args.map((a) => a.value ?? a.description));
  } else if (m.method === 'Runtime.exceptionThrown') {
    console.log('ERROR', m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  }
});
let session;
const send = (method, params = {}) => new Promise((ok) => {
  n++;
  wait.set(n, ok);
  sock.send(JSON.stringify({ id: n, method, params, sessionId: session }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
session = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: Number(wide), height: Number(tall), deviceScaleFactor: 1, mobile: false });
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails || r.error) {
    console.log('ERROR', r.exceptionDetails?.exception?.description ?? JSON.stringify(r.error ?? r));
  }
  return r.result?.value;
};
const began = Date.now();
if (mode === 'play') {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/cut-play.html` });
  await run(`new Promise((ok) => { const s = document.createElement('script'); s.src = '/cut-play.js'; s.onload = ok; document.head.append(s); })`);
  console.log(await run(`watch('/work/${name}', ${JSON.stringify(rest.map(Number))})`));
} else if (mode === 'cut' || mode === 'sound') {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/${mode === 'cut' ? 'cut.html' : `?seed=1`}` });
  await run(`new Promise((ok) => { const f = () => window.${mode === 'cut' ? 'cutReady' : 'film'} ? ok(1) : setTimeout(f, 50); f(); })`);
  console.log(await run(mode === 'cut' ? `cut(${JSON.stringify(rest.map(Number))}, ${JSON.stringify(name)})` : 'film.sounds()'));
} else {
  for (const shot of name.split(',')) {
    const [id, seed] = shot.split('@');
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/?aa=${process.env.AA || 4}&seed=${seed ?? 1}&shot=${id}` });
    await run('new Promise((ok) => { const f = () => window.film ? ok(1) : setTimeout(f, 50); f(); })');
    console.log(shot, await run(`film.run(${JSON.stringify(id)}, ${mode === 'still' ? JSON.stringify(rest.map(Number)) : 'null'}, ${process.env.SUB || (mode === 'still' ? 6 : 10)})`));
  }
}
console.log(`${((Date.now() - began) / 1000).toFixed(1)} s`);
await send('Browser.close');
sock.close();
server.close();
setTimeout(() => process.exit(0), 300);
