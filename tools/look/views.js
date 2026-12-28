// Every picture as a small script that runs inside the page.
const setUp = `
  const g = ark.app.game;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  document.getElementById('intro').hidden = true;
  document.body.classList.remove('title');
  const crew = (n) => { g.lvl.crew = n; g.setCrew(); };
  const from = (x, y, z, yaw, pitch) => Object.assign(ark.cam, { mix: 0, x, y, z, yaw, pitch });
  const tool = (t) => { g.lvl.tool = t; g.lockPlates(); ark.view.tool.geometry = ark.view.toolGeos[t]; };
  const stand = (x, z, yaw, pitch) => { g.p.x = x; g.p.z = z; g.p.y = g.ground(x, z); g.p.wasG = null; ark.cam.mix = 1; ark.look(yaw, pitch); };
  const put = (i, x, z, fx, fz) => { g.crewA.set([x, z, x + fx * .1, z + fz * .1], i * 4); g.crewB[i * 4] = g.time - 1; g.crewB[i * 4 + 1] = g.time - .9; g.crewLeft[i] = 200; g.crewTurn[i]++; g.touchDwarf(i); };
`;
const view = (body) => `async () => { ${setUp} ${body} }`;

export const VIEWS = {
  gate: view('crew(4); from(5.4, g.ground(5.4, 14) + 2.1, 14, 3.2, 0.1); for (let i = 0; i < 16; i++) put(i, -1 + (i % 5) * 2.6 + Math.sin(i * 5) * .7, 20.5 + Math.floor(i / 5) * 3.4 + Math.cos(i * 3), Math.sin(i * 2), -1); await wait(700);'),
  beam: view('crew(4); from(-12, 13, 40, -1.25, -0.08); await wait(900);'),
  hall: view('crew(6); from(0, 15.5, 47, 0, -0.1); await wait(1500);'),
  sun: view('crew(5); from(6.5, 9.4, 34, 0.55, -0.3); for (let i = 0; i < 26; i++) put(i, 3.5 - (i % 6) * 2.3 + Math.sin(i * 7) * .8, 27 - Math.floor(i / 6) * 3.1 + Math.cos(i * 5), Math.sin(i), Math.cos(i)); await wait(700);'),
  fire: view('crew(4); from(-5, g.ground(-5, 9) + 3, 9, 0.7, -0.24); for (let i = 0; i < 14; i++) put(i, -10.5 - (i % 4) * 2.1, 2 - Math.floor(i / 4) * 2.4 + Math.sin(i * 3) * .6, Math.sin(i * 2), Math.cos(i * 2)); await wait(700);'),
  first: view('crew(3); tool(3); stand(-3, 33, 0.12, -0.24); for (let i = 0; i < 7; i++) put(i, -6 + i * 1.7, 27 + Math.sin(i * 4) * 2, Math.sin(i), -1); await wait(700);'),
  forge: view('crew(4); g.reveal("forge"); tool(4); from(39.5, 10, 31, -1.2, -0.12); for (let i = 0; i < 12; i++) put(i, 47 + (i % 4) * 1.6, 17 + Math.floor(i / 4) * 5.5, 1, .2); await wait(3500);'),
  well: view('crew(4); from(-37, 11.5, -13, 0.72, -0.2); for (let i = 0; i < 10; i++) put(i, -42 - (i % 4) * 2, -30 + Math.floor(i / 4) * 4, -1, .4); await wait(700);'),
  king: view('crew(5); from(2, 15, -14, 0.03, 0.12); await wait(900);'),
  close: view('crew(3); from(1.2, 8.1, 25, 0.35, -0.28); for (let i = 0; i < 7; i++) put(i, -2.4 + (i % 4) * 1.35, 21.5 - Math.floor(i / 4) * 1.8, Math.sin(i * 2) * .6, 1); await wait(700);'),
  rim: view(`crew(1); const G = g.gold; let best = null;
    for (let z = 36; z < 58; z += .25) for (let x = -12; x < 14; x += .25) {
      const at = (a, b) => { const k = G.index(a, b); return G.solid[k] ? 9 : G.h[k] - G.bed[k]; };
      if (at(x, z) < .03 && at(x, z + 1) < .03 && at(x, z - 1) < .05 && at(x, z - 1.75) > .15 && at(x, z - 1.75) < 2) best = best || [x, z];
    }
    stand(best[0], best[1], 0.1, -0.7); await wait(900); return best.join();`),
  storm: view(`crew(10); tool(8); stand(0, 26, 0, -0.35); let n = 0;
    setInterval(() => {
      n++;
      const a = n * 1.7;
      const d = [Math.cos(a) * .8, -.2, -Math.abs(Math.sin(a))];
      g[['do_keg', 'do_throw', 'do_slam', 'do_dragon'][n % 4]](...d);
      g.swing();
    }, 180);
    await wait(2500);`),
  far: view('crew(7); from(-24, 17, -42, 3.6, -0.14); await wait(1200);'),
};
