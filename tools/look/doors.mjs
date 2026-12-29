// Tries every way into the game: node doors.mjs <clean build> <out>
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join } from 'node:path';

const [site, out] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
let broken = false;
let slow = 0;
const asked = [];
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  asked.push(path);
  try {
    if (path === '/models.bin') {
      await new Promise((ok) => setTimeout(ok, slow));
      if (broken) {
        throw new Error('gone');
      }
    }
    const body = await readFile(join(site, path === '/' ? 'index.html' : path));
    res.setHeader('content-type', (path === '/' ? 'text/html' : TYPES[extname(path)]) || 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
await mkdir(out, { recursive: true });
const home = `http://127.0.0.1:${server.address().port}/`;
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
let bad = 0;
const check = (name, ok, more = '') => {
  bad += ok ? 0 : 1;
  console.log(ok ? 'ok  ' : 'BAD ', name, more);
};

async function browser(name, flags) {
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--remote-debugging-port=0', '--mute-audio', '--no-first-run', ...flags,
    `--user-data-dir=${join(out, `chrome-${name}-${process.pid}`)}`, 'about:blank',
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
  let sessionId;
  const wait = new Map();
  const errors = [];
  sock.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      wait.get(m.id)?.(m.result ?? { error: m.error });
      wait.delete(m.id);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    }
  });
  const send = (method, params = {}) => new Promise((ok) => {
    n++;
    wait.set(n, ok);
    sock.send(JSON.stringify({ id: n, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  const run = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) {
      errors.push(r.exceptionDetails.exception?.description);
    }
    return r.result?.value;
  };
  return {
    send,
    run,
    errors,
    seen: (id) => run(`document.getElementById('${id}').checkVisibility({ visibilityProperty: true })`),
    size: (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }),
    shot: async (pic) => writeFile(join(out, `${pic}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64')),
    until: (test) => run(`new Promise((ok) => { let n = 0; const f = () => (${test}) ? ok(true) : n++ > 300 ? ok(false) : setTimeout(f, 50); f(); })`),
    click: async (id) => {
      const [x, y] = await run(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    },
    close: async () => {
      await send('Browser.close');
      sock.close();
    },
  };
}
const GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'];
const label = "document.getElementById('start').textContent";
const SAVE = `(change) => new Promise((ok) => {
  const r = indexedDB.open('arkenstone-4', 1);
  r.onsuccess = () => {
    const s = r.result.transaction('s', 'readwrite').objectStore('s');
    s.get('game').onsuccess = (e) => {
      const v = e.target.result;
      if (change) { change(v); s.put(v, 'game'); }
      ok({ earned: v.earned, purse: v.purse, secrets: Object.keys(v.secrets || {}).length });
    };
  };
})`;

// A phone: the message, the copy button, and no heavy download.
{
  const b = await browser('phone', GPU);
  await b.size(390, 844, true);
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await b.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' });
  asked.length = 0;
  await b.send('Page.navigate', { url: home });
  await rest(2500);
  check('phone: says it needs a computer', await b.seen('stuck'), await b.run("document.getElementById('stuck').innerText"));
  check('phone: no dead Start button', !(await b.seen('start')));
  check('phone: the models are not downloaded', !asked.includes('/models.bin'));
  check('phone: nothing sticks out sideways', await b.run('[...document.querySelectorAll("#intro *")].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)'));
  await b.shot('phone');
  const [x, y] = await b.run("(() => { const r = document.getElementById('stuckDo').getBoundingClientRect(); return [r.x + 40, r.y + 20]; })()");
  await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await rest(600);
  check('phone: a tap copies the link', (await b.run("document.getElementById('stuckDo').textContent")) === 'Copied');
  check('phone: a tap does not start the game', await b.seen('stuck'));
  await b.size(844, 390, true);
  await rest(300);
  await b.shot('phone-side');
  await b.size(1024, 768);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 300, y: 300 });
  check('tablet: a mouse brings the game back', await b.until(`${label} === 'Start digging'`));
  check('phone: no errors', b.errors.length === 0, b.errors.join(' | '));
  await b.close();
}

// No 3D at all.
{
  const b = await browser('flat', ['--disable-gpu', '--disable-3d-apis']);
  await b.size(1600, 900);
  await b.send('Page.navigate', { url: home });
  await rest(2500);
  check('no 3D: says so', await b.seen('stuck'), await b.run("document.getElementById('stuckText').textContent"));
  check('no 3D: no dead Start button', !(await b.seen('start')));
  await b.shot('no-3d');
  await b.close();
}

const b = await browser('main', GPU);
await b.size(1600, 900);
await b.send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] });

// The download fails.
broken = true;
await b.send('Page.navigate', { url: home });
await rest(2000);
check('failed download: says so', await b.seen('stuck'), await b.run("document.getElementById('stuckText').textContent"));
broken = false;
await b.click('stuckDo');
check('failed download: Try again works', await b.until(`${label} === 'Start digging'`));

// Slow line: the button says so and does nothing yet.
slow = 1500;
await b.send('Page.navigate', { url: home });
await rest(900);
check('slow line: button says Loading', (await b.run(label)) === 'Loading' && (await b.run("document.getElementById('start').disabled")));
await b.shot('loading');
slow = 0;
await b.until(`${label} === 'Start digging'`);
check('first visit: no New hoard', !(await b.seen('fresh')));
await b.shot('title');
for (const w of [1280, 1366, 1536, 1621, 1920]) {
  await b.size(w, 800);
  await rest(150);
  check(`${w} wide: the words do not touch`, await b.run("(() => { const box = (q) => { const r = document.createRange(); r.selectNodeContents(document.querySelector(q)); return r.getBoundingClientRect(); }; const k = box('.keys'); const m = box('.by'); return (k.right < m.left - 10 || k.bottom <= m.top + 14) && m.right <= innerWidth && m.bottom <= innerHeight; })()"));
}
await b.size(1600, 900);
await b.click('start');
await b.until("document.getElementById('intro').hidden");
await rest(1200);
await b.shot('play');

// A save with something to lose.
await b.send('Page.navigate', { url: 'about:blank' });
await b.send('Page.navigate', { url: home });
await b.until(`${label} !== 'Loading'`);
await b.click('start');
await b.until("document.getElementById('intro').hidden");
await rest(800);
await b.run("Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))");
await rest(500);
await b.run(`(${SAVE})((v) => { v.earned = 5000; v.purse = 4321; v.secrets = { bell: true, duck: true }; })`);
await b.send('Page.navigate', { url: home });
check('saved game: Keep digging', await b.until(`${label} === 'Keep digging'`));
await b.click('fresh');
await rest(300);
check('New hoard: asks first', await b.seen('sure'), await b.run("document.getElementById('sureText').textContent"));
await b.shot('sure');
await b.click('fresh');
const was = await b.run(`(${SAVE})()`);
check('New hoard: the save is still there', was.earned === 5000 && was.secrets === 2, JSON.stringify(was));
await b.click('keep');
check('Keep: back to the title', (await b.seen('start')) && !(await b.seen('sure')));
// A fast double click must never delete anything.
const at = await b.run("(() => { const r = document.getElementById('fresh').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
for (const count of [1, 2]) {
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: at[0], y: at[1], button: 'left', clickCount: count });
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at[0], y: at[1], button: 'left', clickCount: count });
}
await rest(400);
check('double click: nothing deleted', (await b.run(`(${SAVE})()`)).earned === 5000);
if (!(await b.seen('sure'))) {
  await b.click('fresh');
}
await b.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Escape', key: 'Escape' });
await b.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Escape', key: 'Escape' });
check('Esc: says no', (await b.seen('start')) && !(await b.seen('graphics')));
await b.click('fresh');
await b.click('wipe');
await b.until("document.getElementById('intro').hidden");
await rest(500);
const now = await b.run(`(${SAVE})()`);
check('Delete it: starts from nothing', now.earned === 0 && now.purse === 0 && now.secrets === 0, JSON.stringify(now));

// The ending's own button, without digging for an hour.
await b.run('document.exitPointerLock()');
await rest(400);
await b.run("document.getElementById('graphics').hidden = true; document.getElementById('endText').textContent = '1,234,567 coins dug up in 52 minutes. 14 of 20 secrets.'; document.getElementById('end').hidden = false");
await rest(300);
await b.shot('end');
await b.click('copy');
await rest(300);
check('result: copied', (await b.run("document.getElementById('copy').textContent")) === 'Copied', await b.run('navigator.clipboard.readText()'));
await b.run("document.getElementById('end').hidden = true; document.getElementById('graphics').hidden = false");
await b.shot('settings');
check('main: no errors', b.errors.length === 0, b.errors.join(' | '));
const head = await readFile(join(site, 'index.html'), 'utf8');
check('share picture is in the build', head.includes('og:image') && (await readFile(join(site, 'og.jpg'))).length < 300000);
await b.close();
server.close();
console.log(bad === 0 ? 'All good.' : `${bad} bad.`);
setTimeout(() => process.exit(bad === 0 ? 0 : 1), 300);
