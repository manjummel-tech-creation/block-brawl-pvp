// ================= BOT EATING NEVER GETS STUCK · BOT HIT RANGE 2.5 =================
// 1) A bot could be left in the "eating" state without actually finishing the apple (the AI moved on to another plan, or the apple slot changed
//    mid-bite): it stood there with the bite bar going nowhere and never ate. A watchdog now fixes both cases:
//      - a bite dropped at 70%+ with nobody hitting the bot is finished instead of wasted,
//      - a bite that has made no progress for 0.6 s is cancelled cleanly (it can start a new one normally),
//      - a bite that reached the end but wasn't swallowed (apple not in hand) puts the apple back in hand and finishes it.
// 2) Bots can only hit things within 2.5 blocks (you still have 3.0). Mace dives / elytra drops keep their dive reach.
const BOT_REACH = 2.5;
const gapN = b => b.inv.reduce((n, i) => n + (i && i.k === 'gapple' ? i.n : 0), 0);
const _botTickEatWatch = botTick;
botTick = function (b) {
  const pre = !b.isPlayer && !b.dead && b.using === 'eat' ? { u: b.useT, n: gapN(b) } : null;
  _botTickEatWatch(b);
  if (b.isPlayer || b.dead || !game) return;
  // a bite that was dropped late (70%+) without anyone hitting the bot is finished instead of wasted
  if (pre && b.using !== 'eat' && pre.u >= 20 && gapN(b) === pre.n && b.health + b.absorption < 18 && tick - (b.lastDmgT || -999) > 15 && b.stunT <= tick) {
    const g0 = b.inv.findIndex(i => i && i.k === 'gapple' && i.n > 0);
    if (g0 >= 0) { if (b.sel !== g0) b.select(g0); eatGapple(b); b.using = null; b.useT = 0; return; }
  }
  if (b.using !== 'eat') { b._eatChk = null; return; }
  const g = b.inv.findIndex(i => i && i.k === 'gapple' && i.n > 0);
  if (g < 0) { b.using = null; b.useT = 0; b._eatChk = null; return; }
  if (b.useT >= 33) {                                           // finished the bite but it wasn't swallowed
    if (b.sel !== g) b.select(g);
    eatGapple(b);
    if (b.using === 'eat') { b.using = null; b.useT = 0; }
    b._eatChk = null; return;
  }
  const c = b._eatChk;
  if (!c || b.useT > c.u + 0.5) { b._eatChk = { t: tick, u: b.useT }; return; }   // progressing
  if (tick - c.t >= 12) { b.using = null; b.useT = 0; b._eatChk = null; }           // no progress for 0.6 s: cancel the stuck bite
};
const _attackBotReach = attack;
attack = function (a, t, reach) {
  if (a && !a.isPlayer && typeof reach === 'number' && reach > BOT_REACH && !(a.held && a.held.k === 'mace' && !a.onGround) && !a._ely && !a._elyDrop && !a.gliding && !(a._spearUntil >= tick)) return false;
  return _attackBotReach(a, t, reach);
};
