// ===== jo-botextras: rocket drops, bots climb back out after underground fights, near-instant bot mining =====
// 1) Every bot drops firework rockets when it dies: 4, plus any it was carrying for its elytra.
// 2) A bot that is buried underground (3+ solid blocks above it, below the ground line) with nobody left to fight for
//    3 s climbs back to the surface: it digs up through the roof and pillars up (it gets a few blocks for that). Sappers
//    resting in their bunker stay put; your teammates under an order use their own rules (jg).
// 3) Bots mine about 8x faster: most blocks go in one or two ticks; your teammates mine instantly (one block per tick)
//    so they never get stuck in rock (cobwebs are left as they were: still slow on purpose).
const BOTX = { rockets: 4, idle: 60, mine: 8 };
// ---- 1) rockets ----
const _dieRockets = die;
die = function (t, src) {
  const was = t && !t.dead;
  const r = _dieRockets(t, src);
  if (was && t.dead && !t.isPlayer && typeof spawnDrop === 'function' && !(typeof NET !== 'undefined' && NET.role === 'client') && t._rkDropT !== tick) {
    t._rkDropT = tick;
    spawnDrop({ k: 'rocket', n: BOTX.rockets + Math.max(0, t._elyRk | 0) }, t.x, t.y + 0.8, t.z);
  }
  return r;
};
// ---- 2) climb back out ----
function botBuried(b) {
  const fx = Math.floor(b.x), fz = Math.floor(b.z), fy = ffloor(b.y);
  let solid = 0; for (let k = 2; k <= 7; k++) if (isSolid(getB(fx, fy + k, fz))) solid++;
  const surf = spawns && spawns.H ? spawns.H[clamp(fx, 0, WX - 1) * WZ + clamp(fz, 0, WZ - 1)] + 1 : fy + 8;
  return { buried: solid >= 3 && b.y < surf - 1.5, surf };
}
const _botTickResurface = botTick;
botTick = function (b) {
  if (!b || b.dead || b.isPlayer || !b.ai || !game || game.countdown > 0) return _botTickResurface(b);
  const mateUnderOrders = typeof tcOn === 'function' && tcOn() && b.team === player.team;
  const sapperHome = b._sapper && b._sg && b._sg.anchor && !b._sg.hunt && Math.hypot(b.x - b._sg.anchor[0], b.z - b._sg.anchor[1]) < 4;
  const X = b.ai.x;
  const busy = (b.ai.t && !b.ai.t.dead) || b.using || (X && X.plan && X.plan !== 'fight') || mateUnderOrders || sapperHome;
  if (busy) { b._rsT = 0; return _botTickResurface(b); }
  const B2 = botBuried(b);
  const climbing = b._rsT >= BOTX.idle && spawns && spawns.H && b.y < B2.surf - 0.6;      // once it starts it keeps going (maps with a known ground line)
  if (!B2.buried && !climbing) { b._rsT = 0; return _botTickResurface(b); }
  b._rsT = (b._rsT || 0) + 1;
  if (b._rsT < BOTX.idle) return _botTickResurface(b);
  if (!b.inv.some(i => i && i.k === 'block' && i.n > 0)) { const k = b.inv.findIndex(x => !x); if (k >= 0) b.inv[k] = { k: 'block', id: B.COBBLE, n: 16 }; }
  if (typeof digUp === 'function' && digUp(b, X || {}, B2.surf)) return;                    // climbing out
  b._rsT = 0; return _botTickResurface(b);
};
// ---- 3) near-instant mining for bots ----
const _tickMiningFast = tickMining;
tickMining = function (e, hit) {
  if (!e || e.isPlayer || !hit || !BL[hit.id] || hit.id === B.WEB) return _tickMiningFast(e, hit);
  if (e.mineDelay > 1) e.mineDelay = 1;
  const key = hit.x + ',' + hit.y + ',' + hit.z, p0 = e.mineKey === key ? (e.mineProg || 0) : 0;
  const r = _tickMiningFast(e, hit);
  if (e.mineKey === key && e.mineProg > p0) {
    const mate = typeof player !== 'undefined' && player && e.team === player.team;              // your teammates: instant
    e.mineProg += (e.mineProg - p0) * (mate ? 99 : BOTX.mine - 1);
    if (e.mineProg >= 1) { e.mineDelay = 0; _tickMiningFast(e, hit); }                          // finish it this tick
  }
  return r;
};

// ---- 4) not everyone dives into your tunnel ----
// When you're underground, only a couple of bots come down after you (plus siege sappers, whose job that is). The rest
// stay where they are (guarding their post) or pick another target, so you aren't swarmed in a 1-wide tunnel.
const UNDER = { chasers: 2 };
function bxUnder(m) {                                                // underground = well below the real ground line (even if
  if (!m) return false;                                               // someone has dug a shaft down to it since)
  const fx = Math.floor(m.x), fz = Math.floor(m.z), fy = ffloor(m.y);
  if (spawns && spawns.H) return m.y < spawns.H[clamp(fx, 0, WX - 1) * WZ + clamp(fz, 0, WZ - 1)] - 3;
  let solid = 0; for (let k = 2; k <= 6; k++) if (isSolid(getB(fx, fy + k, fz))) solid++;
  return solid >= 2;
}
const CHASE = new Map();                                            // target -> Map(bot -> last tick it was chasing)
function bxChasers(t) {
  const M = CHASE.get(t); if (!M) return 0;
  for (const [o, last] of M) if (o.dead || o.ai.t !== t || tick - last > 100) M.delete(o);
  return M.size;
}
function bxMayChase(b, t) {
  if (!t || b._sapper || !bxUnder(t)) return true;                    // not an underground chase
  if (b.lastAttacker === t && tick - (b.lastAttackT || -999) < 80 && Math.hypot(t.x - b.x, t.y - b.y, t.z - b.z) < 4) return true;   // you hit it down there: it fights back
  let M = CHASE.get(t); if (!M) CHASE.set(t, M = new Map());
  if (M.has(b)) { M.set(b, tick); return true; }                       // one of the chosen chasers
  if (bxChasers(t) < UNDER.chasers) { M.set(b, tick); return true; }  // room for one more
  return false;
}
const _choosePlanUnder = choosePlan;
choosePlan = function (b, t, X) {
  const p = _choosePlanUnder(b, t, X);
  if ((p === 'seek' || p === 'tunnel') && t && !bxMayChase(b, t)) {
    X.seek = null; X.dig = null; b._noChase = { t, until: tick + 200 };
    if (b.ai) { b.ai.t = null; b.ai.retarget = 0; if (b.ai.x) b.ai.x.rt = 0; }
    return 'fight';
  }
  return p;
};
const _pickTargetUnder = pickTarget;
pickTarget = function (b) {
  const r = _pickTargetUnder(b);
  const N = b && b._noChase;
  if (r && N && N.t === r && tick < N.until && !bxMayChase(b, r)) {   // pick someone else it can actually reach
    let best = null, bd = 1e9;
    for (const m of mobs) { if (m === r || m.dead || m.team === b.team || bxUnder(m)) continue; const d = Math.hypot(m.x - b.x, m.z - b.z); if (d < bd && d < 40) { bd = d; best = m; } }
    return best;
  }
  return r;
};

const _startGameChase = startGame;
startGame = function (...a) { CHASE.clear(); return _startGameChase(...a); };
G.startGame = startGame;
// last word, after everything else has had its say this tick: a bot that isn't one of the chosen chasers drops an
// underground target and doesn't step toward it (other code can set targets mid-tick, e.g. group fights)
const _botTickChaseGate = botTick;
botTick = function (b) {
  const r = _botTickChaseGate(b);
  if (!b || b.dead || b.isPlayer || !b.ai) return r;
  const t = b.ai.t;
  if (t && !t.dead && !bxMayChase(b, t)) {
    b.ai.t = null; b.ai.retarget = 0; if (b.ai.x) { b.ai.x.seek = null; b.ai.x.dig = null; b.ai.x.rt = 0; }
    b.in = { f: 0, s: 0, jump: false }; b.sprinting = false;
    b._noChase = { t, until: tick + 200 };
  }
  return r;
};
