// ===== jc-smartbots: smarter, better PvP bots (all modes except Duel PRO, which is already maxed, and Mafia) =====
// - Fewer deliberate "human" mistakes: the shaky-aim / whiff / botched jump reset layer (e4) runs about half as often, and
//   the e4 skill haircut is taken back. Still not aimbots: drift, flicks and whiffs remain, just rarer.
// - Better target choice: finishes low enemies, helps a teammate who is being hit (goes for whoever is on them),
//   spreads out over your team instead of everyone going for you,
//   fights back against whoever is actually hitting it, and doesn't chase someone far away when someone is close.
// - Doesn't fight alone against a crowd: outnumbered (2+ enemies close, no ally close) and hurt, it backs off toward
//   its nearest teammate instead of trading, then turns back in once help is there or it's healthy again.
// Settings -> "Smarter bots" turns it off.
if (CFG.botSmart === undefined) CFG.botSmart = true; DEF.botSmart = true;
const SMART = { humSkip: 0.5, help: 4, low: 3, near: 6, crowdR: 6, allyR: 9 };
const smartBot = b => CFG.botSmart && game && !game.mafia && b && !b.isPlayer && b.ai && !(typeof proBot === 'function' && proBot(b));
const _startGameSmart = startGame;
startGame = function (...a) {
  const r = _startGameSmart(...a);
  if (game && CFG.botSmart && !game.mafia) for (const m of mobs) if (smartBot(m) && m.hum) m.skill = clamp(m.skill / 0.92, 0, 1);
  return r;
};
G.startGame = startGame;
const skipHum = b => smartBot(b) && b.hum && Math.random() < SMART.humSkip;
const noHumS = (b, fn) => { const h = b.hum; b.hum = null; try { return fn(); } finally { b.hum = h; } };
const _aimAtSmart = aimAt;
aimAt = function (b, tx, ty, tz, precise) { return skipHum(b) ? noHumS(b, () => _aimAtSmart(b, tx, ty, tz, precise)) : _aimAtSmart(b, tx, ty, tz, precise); };
const _attackSmart = attack;
attack = function (a, t, reach) { return skipHum(a) ? noHumS(a, () => _attackSmart(a, t, reach)) : _attackSmart(a, t, reach); };
const _tryJumpResetSmart = tryJumpReset;
tryJumpReset = function (e) { return skipHum(e) ? noHumS(e, () => _tryJumpResetSmart(e)) : _tryJumpResetSmart(e); };

// ---------- target choice ----------
const _pickTargetSmart = pickTarget;
pickTarget = function (b) {
  if (!smartBot(b)) return _pickTargetSmart(b);
  let best = null, bs = 1e9;
  for (const m of mobs) {
    if (m === b || m.dead || m.team === b.team) continue;
    const d = Math.hypot(m.x - b.x, (m.y - b.y) * 1.5, m.z - b.z);
    if (d > 60) continue;
    const hp = m.health + m.absorption;
    let sc = d + (b.skill || 0.5) * hp * 0.25;
    if (hp < 8) sc -= SMART.low * (1 - hp / 8) * 2;                                   // finish them
    if (m === b.ai.t) sc -= 3;                                                         // don't flip-flop
    let piled = 0; for (const o of mobs) if (o !== b && !o.dead && o.ai && o.ai.t === m && o.team === b.team) piled++;
    sc += piled * 3.5 + (m.isPlayer && piled ? 2 : 0);                                // spread out: don't all dogpile one target (you)
    if (b.lastAttacker === m && tick - b.lastAttackT < 60) sc -= 4;                    // fight back
    const vt = m.ai && m.ai.t;                                                         // someone hitting my teammate
    if (m.lastAttackT !== undefined) for (const o of mobs) {
      if (o === b || o.dead || o.team !== b.team) continue;
      if ((o.lastAttacker === m && tick - o.lastAttackT < 60) || vt === o) {
        if (Math.hypot(o.x - m.x, o.z - m.z) < 5 && d < 16) { sc -= SMART.help; break; }
      }
    }
    if (sc < bs) { bs = sc; best = m; }
  }
  return best || _pickTargetSmart(b);
};

// ---------- outnumbered: fall back to a teammate ----------
const _botTickSmart = botTick;
botTick = function (b) {
  const r = _botTickSmart(b);
  if (!smartBot(b) || b.dead || !b.ai || game.countdown > 0 || game.over || b.inWeb || b.inWater || b.using || b._dog || b._macePh || b._ely || b.stunT > tick) return r;
  if (b.ai.x && b.ai.x.plan && b.ai.x.plan !== 'fight') return r;
  const hp = b.health + b.absorption;
  let foes = 0, close = 0, ally = null, ad = 1e9;
  for (const o of mobs) {
    if (o === b || o.dead) continue;
    const d = Math.hypot(o.x - b.x, o.z - b.z);
    if (o.team !== b.team) { if (d < SMART.crowdR) foes++; if (d < 3.2) close++; }
    else if (d < ad) { ad = d; ally = o; }
  }
  const S = b._smartFB;
  const want = foes >= 2 && hp < 12 && ally && ad > SMART.allyR && ad < 45;
  if (!want) { if (S) b._smartFB = null; return r; }
  if (!S) b._smartFB = { t0: tick };
  if (tick - b._smartFB.t0 > 120) return r;                                             // backing off for too long: fight
  // run toward the ally (sprint), still facing the closest foe so it can hit whoever chases it
  const ux = ally.x - b.x, uz = ally.z - b.z, ul = Math.hypot(ux, uz) || 1, yr = b.yaw * DEG;
  const sn = Math.sin(yr), cs = Math.cos(yr), mx = ux / ul, mz = uz / ul;
  let f = -mx * sn + mz * cs, s = mx * cs + mz * sn;
  if (!hasGroundBelow(b.x + mx * 0.9, b.y, b.z + mz * 0.9, 3)) return r;               // don't run off an edge
  const k = Math.max(Math.abs(f), Math.abs(s)) || 1; f /= k; s /= k;
  b.in = { f, s, jump: b.hc && b.onGround };
  b.sprinting = f > 0.5 && !close;
  return r;
};
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botAerial'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['botSmart', 'Smarter bots (fewer mistakes, team play, back off when outnumbered)', 'tg']); return; } } MENU[2].rows.push(['botSmart', 'Smarter bots (fewer mistakes, team play, back off when outnumbered)', 'tg']); })();
buildMenu();
