// ===== jx-webexit: a webbed bot commits to ONE way out =====
// A webbed bot used to crawl straight away from you, re-aimed every tick, so if you walked to its other side it turned
// around and crawled back the other way, and you could keep it in the web for ever by switching sides. Now when it gets
// webbed it picks the nearest web-free square (a little extra cost for squares near you, so it prefers the far side if two
// are about equally close), and crawls toward THAT at the same speed as before until it's out. Your position no longer
// steers it. If it stops making progress for a second (a wall, a web in the way) it marks that exit bad and picks another.
// Settings: none (always on, not in Mafia).
const WEXIT = { search: 3, stall: 20, minMove: 0.12 };
function webExitPick(b, foe) {
  const bx = Math.floor(b.x), by = Math.floor(b.y + 0.01), bz = Math.floor(b.z), bad = (b._wexit && b._wexit.bad) || {};
  let best = null;
  for (let dx = -WEXIT.search; dx <= WEXIT.search; dx++) for (let dz = -WEXIT.search; dz <= WEXIT.search; dz++) {
    const cx = bx + dx, cz = bz + dz, key = cx + ',' + cz;
    if (dx === 0 && dz === 0) continue;
    if (isSolid(getB(cx, by, cz)) || isSolid(getB(cx, by + 1, cz)) || getB(cx, by, cz) === B.WEB || getB(cx, by + 1, cz) === B.WEB) continue;
    const fl = getB(cx, by - 1, cz); if (!isSolid(fl) || (B.LAVA && fl === B.LAVA)) continue;
    let cost = Math.hypot(dx, dz);
    // something solid / webbed in the straight line costs more
    const mx = bx + Math.round(dx / 2), mz = bz + Math.round(dz / 2);
    if (isSolid(getB(mx, by, mz)) || isSolid(getB(mx, by + 1, mz))) cost += 3;
    if (foe && !foe.dead && Math.hypot(foe.x - (cx + 0.5), foe.z - (cz + 0.5)) < 2.2) cost += 1;      // slightly prefer not walking into them
    if (bad[key]) cost += 50;
    if (!best || cost < best.cost) best = { cost, cx, cz, key };
  }
  return best;
}
const _botTickWebExit = botTick;
botTick = function (b) {
  if (!b || b.dead || !b.ai || !b.inWeb || !game || game.mafia || game.countdown > 0 || CFG.botWebExit === false) { if (b && b._wexit) b._wexit = null; return _botTickWebExit(b); }
  const x0 = b.x, z0 = b.z;
  const r = _botTickWebExit(b);
  const dx = b.x - x0, dz = b.z - z0, step = Math.hypot(dx, dz);
  if (!b.inWeb || step < 0.004 || step > 0.12) return r;                       // no crawl step this tick (still reacting / eating) or something else moved it
  const { e: foe } = typeof nearestEnemy === 'function' ? nearestEnemy(b) : { e: null };
  let E = b._wexit;
  if (!E || !E.cell) { E = b._wexit = { cell: null, t0: tick, last: [x0, z0], lastT: tick, bad: (E && E.bad) || {} }; E.cell = webExitPick(b, foe); }
  if (tick - E.lastT >= WEXIT.stall) {                                         // stuck for a second: that way is blocked, try another
    if (Math.hypot(b.x - E.last[0], b.z - E.last[1]) < WEXIT.minMove && E.cell) { E.bad[E.cell.key] = 1; E.cell = webExitPick(b, foe); }
    E.last = [b.x, b.z]; E.lastT = tick;
  }
  if (!E.cell) return r;
  let ux = E.cell.cx + 0.5 - x0, uz = E.cell.cz + 0.5 - z0; const L = Math.hypot(ux, uz) || 1; ux /= L; uz /= L;
  b.x = x0; b.z = z0;                                                          // undo the crawl it just made (that one pointed away from you)...
  b.inWeb = false; try { move(b, ux * step, 0, uz * step); } finally { b.inWeb = true; }   // ...and crawl toward the chosen exit instead, same speed
  return r;
};
