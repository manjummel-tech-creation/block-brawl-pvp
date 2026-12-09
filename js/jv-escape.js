// ===== jv-escape: bots think their way out of traps (head web -> box in -> lava / crits) =====
// (not in Mafia; Settings -> "Bots escape traps" turns it off)
// A bot now checks, every tick, whether it's being trapped:
//   - BOXED IN: walls on all four sides (feet or head height), or three walls and a roof, with an enemy close or after taking damage
//   - LAVA: lava touching it, or it's standing in lava (and burning)
// and works out a way out after a short human reaction (4-12 ticks; lava is immediate):
//   1. standing in lava: throw a wind charge straight up if the sky above is open, else swim/jump to the nearest safe floor
//   2. lava right next to it: pour its water bucket onto that lava (hardens it to cobblestone), else dig away from it
//   3. boxed in: throw a wind charge up if the top is open, else DIG OUT: it scores each of the four directions by how many
//      blocks are in the way (hard blocks, unbreakable ones and lava beside the path count against), picks the cheapest, sticks
//      with it, mines the head and feet blocks (bots mine fast) and walks out; if a direction turns out unbreakable it switches
//   While webbed the usual web escape (water / gapple / cut) still runs; this adds what to do about the box and the lava.
// Bots that dug a hideout on purpose (hiding to heal, tunnelling, hunting you underground, siege sappers) are left alone.
if (CFG.botEscape === undefined) CFG.botEscape = true; DEF.botEscape = true;
const ESC = { react: 4, dirHold: 100 };
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const escOn = b => !!(CFG.botEscape && game && !game.mafia && b && !b.isPlayer && b.ai && !b.dead);
function trapInfo(b) {
  const x = Math.floor(b.x), y = ffloor(b.y), z = Math.floor(b.z);
  let walls = 0;
  for (const [dx, dz] of D4) if (isSolid(getB(x + dx, y, z + dz)) || isSolid(getB(x + dx, y + 1, z + dz))) walls++;
  const roof = isSolid(getB(x, y + 2, z));
  let lavaAdj = null;
  if (B.LAVA) for (let dx = -1; dx <= 1 && !lavaAdj; dx++) for (let dz = -1; dz <= 1 && !lavaAdj; dz++) for (let dy = -1; dy <= 2; dy++) {
    if (getB(x + dx, y + dy, z + dz) === B.LAVA && !(dx === 0 && dz === 0 && dy >= 0 && dy <= 1)) { lavaAdj = [x + dx, y + dy, z + dz]; break; }
  }
  return { x, y, z, walls, roof, boxed: walls === 4 || (walls >= 3 && roof), lavaAdj, inLava: !!b.inLava, web: getB(x, y, z) === B.WEB || getB(x, y + 1, z) === B.WEB };
}
const skyOpen = (st, n) => { for (let k = 2; k <= n; k++) if (isSolid(getB(st.x, st.y + k, st.z))) return false; return true; };
function hostileNear(b) {
  const t = b.ai.t; if (t && !t.dead && Math.hypot(t.x - b.x, t.z - b.z) < 12) return true;
  return b.lastAttacker && !b.lastAttacker.dead && tick - (b.lastAttackT || -999) < 80;
}
// ---- the plans ----
function escLeaveLava(b, st) {
  let best = null, bd = 1e9;
  for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = -2; dy <= 2; dy++) {
    const cx = st.x + dx, cy = st.y + dy, cz = st.z + dz;
    if (isSolid(getB(cx, cy, cz)) || isSolid(getB(cx, cy + 1, cz)) || getB(cx, cy, cz) === B.LAVA || getB(cx, cy + 1, cz) === B.LAVA) continue;
    const fl = getB(cx, cy - 1, cz); if (!isSolid(fl) || fl === B.LAVA) continue;
    const d = Math.hypot(dx, dz) + Math.abs(dy) * 0.7; if (d < bd) { bd = d; best = [cx + 0.5, cy, cz + 0.5]; }
  }
  if (!best) return false;
  lookAt(b, best[0], b.y + b.eyeH, best[2], 70); setIn(b, 1, 0, true, true);
  return true;
}
function escPour(b, cell) {                                             // water onto an adjacent lava block: it hardens
  const full = slotWhere(b, it => it.k === 'bucket' && it.full); if (full < 0) return false;
  const E = b._escPour || (b._escPour = { t: tick, cell: null });
  if (b.sel !== full) { holdSlot(b, full); E.t = tick; return true; }    // take the bucket out first (3 ticks), like any bot
  lookAt(b, cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5, 90);
  if (tick - E.t < 3) return true;
  if (placeWater(cell[0], cell[1], cell[2])) { b.inv[full].full = false; setHeldVisual(b); swing(b); b._escPour = null; return true; }
  return false;
}
function escDirPlan(b, st) {
  const E = b._esc;
  if (E && E.dir && tick < E.until && !(E.bad && E.bad[E.dir.dx + ',' + E.dir.dz] > tick)) return E.dir;
  let best = null; const bad = (E && E.bad) || {};
  for (const [dx, dz] of D4) {
    let cost = 0, ok = false;
    for (let k = 1; k <= 5; k++) {
      const fx = st.x + dx * k, fz = st.z + dz * k, f = getB(fx, st.y, fz), h = getB(fx, st.y + 1, fz), sf = isSolid(f) || f === B.WEB, sh = isSolid(h) || h === B.WEB;
      if (!sf && !sh) {
        if (isSolid(getB(fx, st.y - 1, fz)) && getB(fx, st.y - 1, fz) !== B.LAVA && f !== B.LAVA && h !== B.LAVA) { ok = true; break; }
        cost += 3; continue;
      }
      for (const id of [f, h]) {
        if (!isSolid(id) && id !== B.WEB) continue;
        const bl = BL[id]; if (id === 255 || !bl || bl.hard < 0) cost += 99; else cost += 1 + (bl.hard > 3 ? bl.hard : 0);
      }
      for (const [a, c] of D4) if (B.LAVA && (getB(fx + a, st.y, fz + c) === B.LAVA || getB(fx + a, st.y + 1, fz + c) === B.LAVA)) cost += 8;
    }
    if (!ok) cost += 40;
    if (bad[dx + ',' + dz] > tick) cost += 200;
    const t = b.ai.t; if (t && !t.dead && ((t.x - b.x) * dx + (t.z - b.z) * dz) > 0) cost += 1.5;        // slight preference away from the enemy
    if (!best || cost < best.cost) best = { cost, dx, dz };
  }
  b._esc = Object.assign(E || {}, { dir: best, until: tick + ESC.dirHold, bad });
  return best;
}
function escDig(b, st) {
  const D = escDirPlan(b, st), E = b._esc, nx = st.x + D.dx, nz = st.z + D.dz;
  for (const yy of [st.y + 1, st.y]) if (getB(st.x, yy, st.z) === B.WEB) { botDig(b, st.x, yy, st.z); setIn(b, 0, 0); return true; }   // cut the web on its own square first
  for (const yy of [st.y + 1, st.y]) {
    const id = getB(nx, yy, nz);
    if (isSolid(id) || id === B.WEB) {
      const r = botDig(b, nx, yy, nz);
      if (r === 'stuck') { E.bad[D.dx + ',' + D.dz] = tick + 400; E.until = 0; }                      // can't break that: try another way next tick
      setIn(b, 0, 0); return true;
    }
  }
  b._escExit = { dx: D.dx, dz: D.dz, ox: st.x + 0.5, oz: st.z + 0.5, until: tick + 24 };            // the way is open: commit to leaving (see botTick)
  lookAt(b, nx + 0.5, b.y + b.eyeH, nz + 0.5, 60);
  setIn(b, 1, 0, !!(b.hc && b.onGround)); return true;                                                // both open: walk out
}
// ---- the bot's turn ----
const _botTickEsc = botTick;
botTick = function (b) {
  if (!escOn(b) || game.countdown > 0 || b.stunT > tick) return _botTickEsc(b);
  const X = b.ai.x;
  const EX = b._escExit;                                                                               // just got out of a box: keep walking away from it for a moment
  if (EX) {
    if (tick >= EX.until || Math.hypot(b.x - EX.ox, b.z - EX.oz) > 3.2 || b.dead) b._escExit = null;
    else { _botTickEsc(b); const tx = EX.ox + EX.dx * 4, tz = EX.oz + EX.dz * 4; lookAt(b, tx, b.y + b.eyeH, tz, 70); setIn(b, 1, 0, !!(b.hc && b.onGround)); return; }
  }
  if (X && (X.hide || X.dig || X.seek || X.plan === 'hide' || X.plan === 'tunnel' || X.plan === 'tower' || X.plan === 'seek') || b._sapper || b._macePh || b._ely || b._dog) { b._trapT = 0; return _botTickEsc(b); }
  const st = trapInfo(b);
  const boxed = st.boxed && (st.web || st.lavaAdj || hostileNear(b));
  const lava = !!(st.lavaAdj || st.inLava);
  if (!boxed && !lava) { b._trapT = Math.max(0, (b._trapT || 0) - 2); if (b._esc && !st.boxed) b._esc = null; return _botTickEsc(b); }
  b._trapT = (b._trapT || 0) + 1;
  const hp = b.health + b.absorption, sk = b.skill || 0.5;
  // low and able to eat: eat first (unless standing in lava)
  if (!st.inLava && hp < 9 && b.slotOf('gapple') >= 0 && b.absorption <= 0 && typeof eatIfPossible === 'function' && tick >= (b.gapCD || 0) - 0) { eatIfPossible(b); if (b.using === 'eat') return; }
  const react = st.inLava ? 0 : lava ? 2 : ESC.react + Math.round((1 - sk) * 8);
  if (b._trapT < react) return _botTickEsc(b);
  if (b.using && b.using !== 'eat') { b.using = null; b.useT = 0; }
  if (b.shieldUp && typeof lowerShield === 'function') lowerShield(b);
  // 1) standing in lava
  if (st.inLava) {
    if (skyOpen(st, 5) && typeof botThrowWind === 'function' && botThrowWind(b, 89)) { b._esc = null; return; }
    if (st.lavaAdj && escPour(b, st.lavaAdj)) return;
    if (!st.boxed && escLeaveLava(b, st)) return;
    if (st.boxed) { escDig(b, st); return; }
    return _botTickEsc(b);
  }
  // 2) lava touching it
  if (st.lavaAdj) {
    if (escPour(b, st.lavaAdj)) return;
    if (!st.boxed) return _botTickEsc(b);                                              // not trapped, just near lava: normal AI
  }
  // 3) boxed in
  if (boxed && st.web && (b._webEscT = (b._webEscT || 0) + 1) < 50) return _botTickEsc(b);       // webbed: let the normal web escape (water / gapple / cut) work first
  if (!st.web) b._webEscT = 0;
  if (boxed) {
    if (!st.roof && skyOpen(st, 4) && typeof botThrowWind === 'function' && botThrowWind(b, 89)) return;   // open top: blast straight up
    escDig(b, st); return;
  }
  return _botTickEsc(b);
};
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botSmart'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['botEscape', 'Bots escape traps (box-ins, lava, web combos)', 'tg']); return; } } MENU[2].rows.push(['botEscape', 'Bots escape traps (box-ins, lava, web combos)', 'tg']); })();
buildMenu();
