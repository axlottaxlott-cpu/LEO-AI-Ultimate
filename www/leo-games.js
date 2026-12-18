/* Leo 3D games: coin collect, dodge and maze. Plain canvas, no libraries, works offline. */
(() => {
'use strict';
const HALF = 7, PITCH = .9, DIST = 25;
const cp = Math.cos(PITCH), sp = Math.sin(PITCH);
const rgb = hexRGB;
const BOX = mBox();
const box = (x, y, z, w, h, d, color) => {
  const t = BOX.slice();
  for (let i = 0; i < t.length; i += 3) { t[i] = t[i] * w + x; t[i + 1] = t[i + 1] * h + y; t[i + 2] = t[i + 2] * d + z; }
  return [t, rgb(color)];
};
const DEFAULT_HERO = [box(0, .45, 0, .7, .9, .5, '#2b3a67'), box(0, 1.2, 0, .6, .6, .6, '#f2a33a'), box(-.14, 1.25, .31, .12, .12, .05, '#222222'), box(.14, 1.25, .31, .12, .12, .05, '#222222')];

/* Shrink the player's own 3D model to game size. Fewer segments keep it fast. */
function heroFrom(model) {
  const m = model && sanitizeModel(model);
  if (!m) return DEFAULT_HERO;
  const parts = m.parts.map(p => [partTris({ ...p, seg: 6 }), rgb(p.color)]);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const [t] of parts) t.forEach((v, i) => { const k = i % 3; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
  const s = 1.5 / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], .01);
  for (const [t] of parts) for (let i = 0; i < t.length; i += 3) {
    t[i] = (t[i] - (lo[0] + hi[0]) / 2) * s; t[i + 1] = (t[i + 1] - lo[1]) * s; t[i + 2] = (t[i + 2] - (lo[2] + hi[2]) / 2) * s;
  }
  return parts;
}

function draw(ctx, W, H, objects) {
  const f = W * 1.45, faces = [];
  const project = (x, y, z) => { // camera above and in front, looking towards -z
    const Z = -z, yy = y * cp + Z * sp, zz = -y * sp + Z * cp + DIST;
    return [-x, yy, zz];
  };
  const screen = v => [W / 2 - f * v[0] / v[2], H * .5 - f * v[1] / v[2]];
  ctx.fillStyle = '#10192b'; ctx.fillRect(0, 0, W, H);
  ctx.beginPath();
  [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]].forEach(([x, z], i) => { const p = screen(project(x, 0, z)); i ? ctx.lineTo(...p) : ctx.moveTo(...p); });
  ctx.fillStyle = '#4f7a52'; ctx.fill();
  for (const o of objects) {
    const c = Math.cos(o.angle || 0), s = Math.sin(o.angle || 0);
    for (const [t, col] of o.mesh) for (let i = 0; i < t.length; i += 9) {
      const v = [];
      for (let k = 0; k < 9; k += 3) {
        const x = t[i + k], y = t[i + k + 1], z = t[i + k + 2];
        v.push(project(x * c + z * s + o.x, y, -x * s + z * c + o.z));
      }
      const [a, b, d] = v;
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      if (n[0] * a[0] + n[1] * a[1] + n[2] * a[2] >= 0) continue;
      const len = Math.hypot(...n); if (!len) continue;
      const shade = .45 + .65 * Math.max(0, (n[0] * .4 + n[1] * .7 - n[2] * .6) / len / 1.005);
      faces.push({ depth: a[2] + b[2] + d[2], points: v.map(screen), color: `rgb(${col.map(q => Math.min(255, q * 255 * shade) | 0).join(',')})` });
    }
  }
  faces.sort((a, b) => b.depth - a.depth);
  for (const face of faces) {
    ctx.fillStyle = ctx.strokeStyle = face.color; ctx.beginPath();
    ctx.moveTo(...face.points[0]); ctx.lineTo(...face.points[1]); ctx.lineTo(...face.points[2]); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

/* A perfect maze (every open cell is reachable) carved on an odd-sized grid. */
function makeMaze(n) {
  const wall = Array.from({ length: n }, () => Array(n).fill(true)), stack = [[1, 1]];
  wall[1][1] = false;
  while (stack.length) {
    const [x, z] = stack[stack.length - 1];
    const next = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dz]) => wall[z + dz]?.[x + dx] && z + dz > 0 && x + dx > 0);
    if (!next.length) { stack.pop(); continue; }
    const [dx, dz] = next[Math.floor(Math.random() * next.length)];
    wall[z + dz / 2][x + dx / 2] = wall[z + dz][x + dx] = false;
    stack.push([x + dx, z + dz]);
  }
  return wall;
}

function newGame(kind, hero) {
  const g = { kind, time: 0, score: 0, over: '', player: { x: 0, z: 0, angle: 0, mesh: hero }, items: [], walls: [], radius: .5 };
  const rand = () => (Math.random() * 2 - 1) * (HALF - .8);
  if (kind === 'coins') {
    const coin = [box(0, .5, 0, .6, .6, .2, '#ffd45c')];
    const place = c => { do { c.x = rand(); c.z = rand(); } while (Math.hypot(c.x - g.player.x, c.z - g.player.z) < 3); };
    for (let i = 0; i < 5; i++) { const c = { mesh: coin, angle: i }; place(c); g.items.push(c); }
    g.step = dt => {
      for (const c of g.items) { c.angle += dt * 3; if (Math.hypot(c.x - g.player.x, c.z - g.player.z) < .9) { g.score++; place(c); } }
      if (g.time >= 45) g.over = 'Time up! You got ' + g.score + ' coins.';
    };
    g.status = () => 'Coins ' + g.score + ' · ' + Math.ceil(45 - g.time) + 's left';
  } else if (kind === 'dodge') {
    g.player.z = 5;
    const block = [box(0, .6, 0, 1.2, 1.2, 1.2, '#d6403a')];
    let wait = 0;
    g.step = dt => {
      if ((wait -= dt) <= 0) { g.items.push({ x: rand(), z: -HALF, mesh: block }); wait = Math.max(.25, .8 - g.time * .012); }
      for (const b of g.items) {
        b.z += (5 + g.time * .15) * dt;
        if (Math.abs(b.x - g.player.x) < .95 && Math.abs(b.z - g.player.z) < .95) g.over = 'Hit! You lasted ' + Math.floor(g.time) + ' seconds.';
      }
      g.items = g.items.filter(b => b.z < HALF);
      g.score = Math.floor(g.time);
    };
    g.status = () => 'Survived ' + Math.floor(g.time) + 's';
  } else {
    const n = 9, size = HALF * 2 / n, at = i => -HALF + size * (i + .5), maze = makeMaze(n);
    maze.forEach((row, z) => row.forEach((isWall, x) => { if (isWall) g.walls.push({ x: at(x), z: at(z), mesh: [box(0, .5, 0, size, 1, size, '#7a6a9b')], half: size / 2 }); }));
    g.player.x = at(1); g.player.z = at(n - 2); g.radius = .42;
    g.player.mesh = hero.map(([t, c]) => [t.map(v => v * .65), c]);
    g.items.push({ x: at(n - 2), z: at(1), mesh: [box(0, .4, 0, .7, .8, .7, '#3ee089')] });
    g.step = () => {
      if (Math.hypot(g.items[0].x - g.player.x, g.items[0].z - g.player.z) < .8) { g.score = Math.ceil(g.time); g.over = 'You escaped in ' + g.score + ' seconds!'; }
    };
    g.status = () => 'Find the green box · ' + Math.floor(g.time) + 's';
  }
  g.move = (dx, dz, dt) => {
    const p = g.player, speed = 6 * dt, edge = HALF - g.radius;
    const blocked = (x, z) => g.walls.some(w => Math.abs(x - w.x) < w.half + g.radius && Math.abs(z - w.z) < w.half + g.radius);
    const x = Math.max(-edge, Math.min(edge, p.x + dx * speed)); if (!blocked(x, p.z)) p.x = x;
    const z = Math.max(-edge, Math.min(edge, p.z + dz * speed)); if (!blocked(p.x, z)) p.z = z;
    if (dx || dz) p.angle = Math.atan2(dx, dz);
  };
  return g;
}

const KEYS = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
let stop = () => {};

function build(root) {
  stop();
  root.appendChild(el('p', 'n2', 'Drag on the game to move, or use arrow keys. Make a model in the 3D tab to play as it.'));
  const row = el('div', 'row'), info = el('div', 'lesson', 'Pick a game.');
  const cv = el('canvas'); cv.width = 640; cv.height = 560;
  cv.style.cssText = 'width:100%;border-radius:14px;touch-action:none;display:block';
  cv.setAttribute('aria-label', '3D game area');
  const ctx = cv.getContext('2d');
  const hero = S.model ? heroFrom(S.model) : DEFAULT_HERO;
  let game = null, frame = 0, last = 0, drag = null;
  const held = new Set();

  const record = () => { // higher is better, except the maze where it is a time
    const key = 'leo.x.best.' + game.kind, old = Number(localStorage.getItem(key)) || 0;
    const better = !old || (game.kind === 'maze' ? game.score < old : game.score > old);
    if (better && game.score) localStorage.setItem(key, game.score);
    return better && game.score ? ' New best!' : ' Best: ' + old;
  };
  const scene = () => [...game.walls, ...game.items, game.player];
  function tick(now) {
    if (!cv.isConnected || sheet.hidden) return stop();
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    let dx = 0, dz = 0;
    for (const k of held) { dx += KEYS[k][0]; dz += KEYS[k][1]; }
    if (drag) { dx = drag.dx / 30; dz = drag.dy / 30; }
    const len = Math.hypot(dx, dz); if (len > 1) { dx /= len; dz /= len; }
    game.time += dt; game.move(dx, dz, dt); game.step(dt);
    draw(ctx, cv.width, cv.height, scene());
    info.textContent = game.over ? game.over + record() + ' Tap a game to play again.' : game.status();
    if (!game.over) frame = requestAnimationFrame(tick);
  }
  function start(kind) {
    cancelAnimationFrame(frame); held.clear(); drag = null;
    game = newGame(kind, hero); window.__leoGame = game;
    last = performance.now(); frame = requestAnimationFrame(tick);
    cv.scrollIntoView({ block: 'nearest' });
  }
  for (const [kind, label] of [['coins', '🪙 Coin collect'], ['dodge', '🧱 Dodge'], ['maze', '🌀 Maze']]) {
    const b = el('button', 'btn', label); b.type = 'button'; b.addEventListener('click', () => start(kind)); row.appendChild(b);
  }
  root.append(row, info, cv);
  draw(ctx, cv.width, cv.height, [{ x: 0, z: 0, mesh: hero }]);

  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; });
  cv.addEventListener('pointermove', e => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { drag = null; });
  const key = e => {
    const k = e.key.toLowerCase();
    if (!KEYS[k] || !cv.isConnected || sheet.hidden) return;
    e.preventDefault(); e.stopImmediatePropagation();
    e.type === 'keydown' ? held.add(k) : held.delete(k);
  };
  addEventListener('keydown', key, true); addEventListener('keyup', key, true);
  stop = () => { cancelAnimationFrame(frame); removeEventListener('keydown', key, true); removeEventListener('keyup', key, true); };
}
window.LeoGames = { build, makeMaze };
})();
