// A clock that only moves when the film says so, and dice that repeat.
(() => {
  // The film always runs in Ultra, from the first picture on.
  localStorage.setItem('ark-settings-2', JSON.stringify({ quality: 'ultra', level: 'ultra', now: {}, own: {} }));
  const q = new URLSearchParams(location.search);
  let seed = Number(q.get('dice') || 7);
  const clock = { t: 1000, queue: [], real: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window) };
  window.clock = clock;
  performance.now = () => clock.t;
  Date.now = () => 1.7e12 + clock.t;
  window.requestAnimationFrame = (f) => clock.queue.push(f);
  window.cancelAnimationFrame = () => {};
  clock.tick = () => {
    const list = clock.queue;
    clock.queue = [];
    list.forEach((f) => f(clock.t));
  };
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();
