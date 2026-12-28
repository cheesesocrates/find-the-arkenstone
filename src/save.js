const NAME = 'arkenstone-4';
// Halls from before the side halls no longer fit; newest first.
const OLD = ['arkenstone-3', 'arkenstone-2'];

function open(name = NAME) {
  return new Promise((ok, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}

export async function loadOld() {
  for (const name of OLD) {
    const s = await load(name);
    if (s && s.earned > 0) {
      return s;
    }
  }
  return null;
}

export async function load(name = NAME) {
  try {
    const db = await open(name);
    return await new Promise((ok) => {
      const q = db.transaction('s').objectStore('s').get('game');
      q.onsuccess = () => ok(q.result || null);
      q.onerror = () => ok(null);
    });
  } catch {
    return null;
  }
}

export async function store(data) {
  try {
    const db = await open();
    db.transaction('s', 'readwrite').objectStore('s').put(data, 'game');
  } catch {
    // Private windows can refuse storage; the game still runs.
  }
}
