// ================= BOTS WEB YOUR LANDING SPOT =================
// When you're in the air (knocked up, falling, wind-charged, or your ender pearl is flying), a bot that has cobwebs
// works out where you'll land, runs there, and drops a spread of webs on the spot before you get there.
//  - It TRIES: weaker bots guess worse (often a block off) and place fewer webs; elite bots are close to exact
//    and lay a plus-shaped spread (up to 5 webs).
//  - One trap per bot every ~7 s, and at most 2 bots trap the same landing.
// Settings -> "Bots web your landing spot".
if (CFG.botLandWeb === undefined) CFG.botLandWeb = true; DEF.botLandWeb = true;
function predictLanding(t) {
  // your pearl first: you'll arrive where it lands
  const q = typeof PEARLS !== 'undefined' && PEARLS.find(p => p.o === t && !p.wind);
  if (q) {
    let x = q.x, y = q.y, z = q.z, vx = q.vx, vy = q.vy, vz = q.vz;
    for (let k = 1; k <= 120; k++) {
      x += vx; y += vy; z += vz; vx *= 0.99; vy = vy * 0.99 - 0.03; vz *= 0.99;
      if (y < 0) return null;
      if (isSolid(getB(Math.floor(x), Math.floor(y), Math.floor(z)))) return { x: Math.floor(x), y: Math.floor(y) + 1, z: Math.floor(z), ticks: k, pearl: true };
    }
    return null;
  }
  if (t.onGround || t.inWater || t.inWeb || t.gliding) return null;
  let x = t.x, y = t.y, z = t.z, vx = t.vx, vy = t.vy, vz = t.vz;
  for (let k = 1; k <= 80; k++) {
    const ny = y + vy;
    if (vy < 0 && isSolid(getB(Math.floor(x), Math.floor(ny), Math.floor(z)))) return { x: Math.floor(x), y: Math.floor(ny) + 1, z: Math.floor(z), ticks: k };
    x += vx; y = ny; z += vz;
    vy = (vy - 0.08) * 0.98; vx *= 0.91; vz *= 0.91;
    if (y < 0) return null;
  }
  return null;
}
const LW = new Map();     // target -> { key, bots: Set }
const _botTickLandWeb = botTick;
botTick = function (b) {
  _botTickLandWeb(b);
  if (!CFG.botLandWeb || b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client || game.prep) return;
  const t = b.ai.t; if (!t || t.dead || b.team === t.team) { b._lw = null; return; }
  if (b.using === 'eat' || b.inWeb || b.gliding || (b.stunT || 0) > tick || b._bsp || (b._macePh && b._macePh !== 'done')) return;
  const webSlot = slotWhere(b, it => it.k === 'block' && it.id === B.WEB && it.n > 0);
  if (webSlot < 0) { b._lw = null; return; }
  const sk = b.skill || 0.5;
  let P = b._lw;
  if (!P) {
    if (tick < (b._lwCD || 0) || tick < (b._webGate || 0) || tick < (b._webHum || 0)) return;
    const L = predictLanding(t); if (!L || L.ticks < 4 || L.ticks > 90) return;
    if (Math.hypot(L.x + 0.5 - b.x, L.z + 0.5 - b.z) > 16) return;
    const key = L.x + ',' + L.y + ',' + L.z, G2 = LW.get(t);
    if (G2 && G2.tick > tick - 60 && G2.bots.size >= 1) return;
    if (!G2 || G2.tick <= tick - 60) LW.set(t, { tick, bots: new Set([b]) }); else G2.bots.add(b);
    if (Math.random() > 0.3 + sk * 0.35) { b._lwCD = tick + 40; return; }            // didn't spot it this time
    // the guess: weaker bots are often a block off
    let gx = L.x, gz = L.z;
    if (Math.random() < 0.18 * (1 - sk)) { if (Math.random() < 0.5) gx += Math.random() < 0.5 ? 1 : -1; else gz += Math.random() < 0.5 ? 1 : -1; }
    const n = 1 + Math.round(sk * 1.4);
    const cells = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].slice(0, n).map(([a, c]) => [gx + a, L.y, gz + c]);
    P = b._lw = { cells, until: tick + L.ticks + 10 };
    b._lwCD = tick + 360 + ((Math.random() * 300) | 0);
  }
  if (tick > P.until || !P.cells.length) { b._lw = null; return; }
  if (b.using === 'bow' || b.using === 'block') { b.using = null; b.useT = 0; setHeldVisual(b); }   // the trap comes first: lower the bow / shield
  const [cx, cy, cz] = P.cells[0];
  const dx = cx + 0.5 - b.x, dz = cz + 0.5 - b.z, d = Math.hypot(dx, dz), dy = cy + 0.5 - (b.y + b.eyeH);
  if (Math.hypot(d, dy) > 4.4) {                                         // run over there
    b.yaw = Math.atan2(-dx, dz) / DEG; setIn(b, 1, 0, false, true); return;
  }
  aimAt(b, cx + 0.5, cy + 0.2, cz + 0.5, true);
  // place (skip cells that would web itself)
  while (P.cells.length) {
    const [x, y, z] = P.cells[0];
    const bb = b.box();
    if (bb[0] < x + 1 && bb[3] > x && bb[1] < y + 1 && bb[4] > y && bb[2] < z + 1 && bb[5] > z) { P.cells.shift(); continue; }
    b.useCD = 0;
    if (typeof PLANTS !== 'undefined' && PLANTS.has(getB(x, y, z))) rawSet(x, y, z, 0);
    _botPlaceNerf(b, x, y, z, true);                                       // the landing trap skips the normal "web rarely" limit
    b._webGate = tick + 160 + ((Math.random() * 120) | 0); b._webHum = tick + 260 + ((Math.random() * 260) | 0);
    P.cells.shift();
    break;                                                                 // one web per tick
  }
  if (b.ai.weaponSlot >= 0 && !P.cells.length) holdSlot(b, b.ai.weaponSlot);
};
const _startGameLandWeb = startGame;
startGame = function () { _startGameLandWeb(); LW.clear(); for (const m of mobs) { m._lw = null; m._lwCD = 0; } };
G.startGame = startGame;
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botAura')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botAura');
  sec.rows.splice(i + 1, 0, ['botLandWeb', 'Bots web your landing spot (they predict where you land)', 'tg']);
})();
buildMenu();
