// What a visitor sees when the game cannot start, and what they can copy.
export const SITE = 'https://find-the-arkenstone.vercel.app';

const $ = (id) => document.getElementById(id);

// A phone or tablet with nothing to walk or look around with.
export function noMouse() {
  const phone = /Android|iPhone|iPod/.test(navigator.userAgent);
  return phone || !matchMedia('(any-pointer: fine)').matches;
}

export function can3D() {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(gl);
}

function tell(text, label, act) {
  $('stuckText').textContent = text;
  $('stuckDo').textContent = label;
  $('stuckDo').onclick = act;
  $('stuck').hidden = false;
  document.body.classList.add('stuck');
}

// Says what is wrong; the game does not go on after this.
export function giveUp(text) {
  tell(text, 'Try again', () => location.reload());
  return new Promise(() => {});
}

// Waits until a real mouse or a keyboard shows up, if one ever does.
export function waitForMouse() {
  tell('This one needs a keyboard and a mouse. Open it on a computer:', 'Copy the link', async () => {
    const ok = await copy(SITE);
    $('stuckDo').textContent = ok ? 'Copied' : 'Could not copy';
  });
  $('stuckLink').hidden = false;
  return new Promise((go) => {
    const stop = new AbortController();
    const done = () => {
      stop.abort();
      $('stuck').hidden = true;
      document.body.classList.remove('stuck');
      go();
    };
    const seen = (e) => {
      if (e.pointerType === 'mouse') {
        done();
      }
    };
    addEventListener('pointermove', seen, { signal: stop.signal });
    addEventListener('keydown', done, { signal: stop.signal });
  });
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Browsers inside other apps often allow only the old way.
    const t = document.createElement('textarea');
    t.value = text;
    t.className = 'copy';
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}
