// ================= PEARLS FOR EVERYONE · WIND-CHARGE PEARLS =================
// 1) Every human fighter gets 8 ender pearls in every kit (right-click to throw, you teleport where it lands).
// 2) Wind charges launch pearls: a wind burst near a flying pearl blasts it away from the burst, with a big upward kick.
//    The trick: throw a pearl straight up, then throw a wind charge at it (or at your feet as it leaves) and the
//    pearl rockets up, and a wind-boosted pearl teleports you at the TOP of its flight, mid-air (up to 18 blocks above
//    where the wind hit it), so you end up high in the air (great before a mace smash).
const PEARL_GIFT = 8, PEARL_WIND_R = 3.2;
function givePearls(m) {
  if (!m || !m.inv) return;
  if (!m.bag) m.bag = new Array(27).fill(null);
  const have = m.inv.find(i => i && i.k === 'pearl') || m.bag.find(i => i && i.k === 'pearl');
  if (have) { have.n = Math.max(have.n || 0, PEARL_GIFT); return; }
  let i = m.inv.findIndex(s => !s);
  if (i < 0) {                       // hotbar full: the smallest block stack (or the last item) moves to the backpack
    const blocks = m.inv.map((s, k) => [s, k]).filter(([s]) => s && s.k === 'block');
    i = blocks.length ? blocks.sort((a, b) => (a[0].n || 0) - (b[0].n || 0))[0][1] : -1;
    if (i < 0) { const j = m.bag.findIndex(s => !s); if (j >= 0) m.bag[j] = { k: 'pearl', n: PEARL_GIFT }; return; }
    const j = m.bag.findIndex(s => !s); if (j >= 0) m.bag[j] = m.inv[i];
  }
  m.inv[i] = { k: 'pearl', n: PEARL_GIFT };
  m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows }));
  if (m === player && typeof loadLayout === 'function') { const L = loadLayout(); if (L && L.includes('pearl')) applyLayout(m); }
  setHeldVisual(m);
}
const _startGamePearls = startGame;
startGame = function () {
  _startGamePearls();
  if (!game || game.client) return;
  for (const m of mobs) if (m.isPlayer) givePearls(m);
};
G.startGame = startGame;
const _windBurstPearl = windBurst;
windBurst = function (x, y, z, owner) {
  _windBurstPearl(x, y, z, owner);
  for (const q of PEARLS) {
    let dx = q.x - x, dy = q.y - y, dz = q.z - z; const d = Math.hypot(dx, dy, dz);
    if (d > PEARL_WIND_R) continue;
    if (d < 0.01) { dx = 0; dy = 1; dz = 0; } else { dx /= d; dy /= d; dz /= d; }
    const s = 1 - d / PEARL_WIND_R * 0.6;                 // strong even near the edge
    q.vx += dx * s * 0.9; q.vz += dz * s * 0.9;
    q.vy = Math.max(q.vy, 0) + Math.max(0, dy) * s * 0.5 + s * 0.45;
    if (!q.wind) { q.wind = true; q.windY = q.y; }
    burst(q.x, q.y, q.z, 10, ['#ffffff', '#7fe7d0', '#2fa58f'], 3, 0.4, 0.07, 0);
  }
};

const PEARL_WIND_MAXUP = 18;
const _gameTickWindPearl = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickWindPearl(...a);
  if (tick === t0 || !game) return r;
  for (let i = PEARLS.length - 1; i >= 0; i--) {
    const q = PEARLS[i];
    if (!q.wind || !(q.vy <= 0.05 || q.y - q.windY >= PEARL_WIND_MAXUP)) continue;
    const o = q.o; scene.remove(q.m); PEARLS.splice(i, 1);
    if (o.dead || game.over) continue;
    burst(o.x, o.y + 1, o.z, 16, ['#2fa58f', '#7fe7d0', '#0b3b36'], 2, 0.6, 0.06, 2);
    let y = Math.max(0, q.y - 0.9);
    while (y < WY && !boxFree([q.x - 0.3, y, q.z - 0.3, q.x + 0.3, y + 1.8, q.z + 0.3])) y += 0.5;
    o.x = o.px = q.x; o.z = o.pz = q.z; o.y = o.py = y;
    o.vx = o.vz = 0; o.vy = 0; o.fallDistance = 0; o.gliding = false; o.onGround = false;
    burst(o.x, o.y + 1, o.z, 20, ['#2fa58f', '#7fe7d0', '#ffffff'], 2.5, 0.6, 0.06, 2);
    sfx('tele', o.x, o.y, o.z);
    hurt(o, 5, { kind: 'fall', bypass: true });
  }
  return r;
};
