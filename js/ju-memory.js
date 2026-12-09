// ===== ju-memory: bots that remember how you play, adapt to it, and stop being predictable =====
// (not in Mafia; Settings -> "Bots remember & adapt" turns it off)
// 1) HABIT PROFILE. Every bot keeps a notebook on each opponent for the whole match (and a rough one on YOU is kept between
//    matches): how often they jump, sprint, shield, draw a bow; which way they circle; how far they stand; whether they
//    swing at full charge; whether they run when low; how often they jump-reset; how their arrows and swings landed.
// 2) INTERACTION MEMORY. Specific things that happened change what the bot does next:
//      - its arrows keep missing you -> it stops kiting and closes in; they keep landing -> it kites more
//      - its hits keep getting shield-blocked -> it swaps to an axe (if it has one) while you hold the shield up
//      - you ran away when low before -> it chases you down (sprint + bow) when you're low again
//      - you jump-reset its hits -> it stops trying to chain a combo and plays hit-and-space
//      - you strafe a lot to one side -> it aims a little ahead on that side
//      - you shoot arrows a lot -> it zig-zags and closes the gap faster
// 3) STYLE LEARNING. Against each opponent a bot tries different fight styles for ~6 s each - pressure (always on you),
//    patient (poke and back out), evasive (jumpy, hard to read), ranged (bow poke), balanced - scores each by damage dealt
//    minus damage taken, and leans toward what works on THAT opponent while still testing the others now and then. Bots on
//    the same team share what they learned about you.
// 4) MIX-UPS. In melee a bot now and then does something out of rhythm (back-step, pause, sprint burst, orbit) and never
//    the same trick three times in a row, so there's no timer you can read.
const MEM = { win: 120, eps0: 0.2, epsMin: 0.06, styles: ['balanced', 'pressure', 'patient', 'evasive', 'ranged'] };
if (CFG.botMemory === undefined) CFG.botMemory = true; DEF.botMemory = true;
const memOn = b => !!(CFG.botMemory && game && !game.mafia && b && !b.isPlayer && b.ai);
const BMEM = new Map();                                   // bot id -> Map(opponent id -> profile)
function memNew(opp) {
  const P = { n: 0, side: 0, jump: 0, sprint: 0, shield: 0, bow: 0, near: 0, dist: 5, full: 0.5, swings: 0, lowRun: 0, lowSeen: 0, resets: 0,
    hitsOnMe: 0, hitsByMe: 0, dmgTaken: 0, dmgDealt: 0, blocksVsMe: 0, shot: 0, shotHit: 0, bowAtMe: 0, lastHitMe: -999, lastHitByMe: -999,
    q: {}, wins: 0, win: { dealt: 0, taken: 0, t0: tick }, style: 'balanced', styleN: 0, last: null };
  if (opp && opp.isPlayer && MEM_PRIOR) for (const k of ['jump', 'sprint', 'shield', 'bow', 'side', 'near', 'dist']) if (MEM_PRIOR[k] !== undefined) P[k] = MEM_PRIOR[k];
  return P;
}
function memProf(b, opp) {
  let M = BMEM.get(b.id); if (!M) BMEM.set(b.id, M = new Map());
  let P = M.get(opp.id); if (!P) M.set(opp.id, P = memNew(opp));
  return P;
}
// what the bots remember about YOU from earlier matches (averaged habits), saved in this browser
let MEM_PRIOR = null;
try { MEM_PRIOR = JSON.parse(localStorage.getItem('bbPlayerHabits') || 'null'); } catch (e) {}
function memSavePlayer() {
  if (!player) return;
  const acc = { jump: 0, sprint: 0, shield: 0, bow: 0, side: 0, near: 0, dist: 0 }; let w = 0;
  for (const [, M] of BMEM) { const P = M.get(player.id); if (!P || P.n < 20) continue; for (const k in acc) acc[k] += P[k] * P.n; w += P.n; }
  if (w < 120) return;
  for (const k in acc) acc[k] /= w;
  const old = MEM_PRIOR || acc; for (const k in acc) acc[k] = old[k] * 0.4 + acc[k] * 0.6;      // blend with what it already knew
  MEM_PRIOR = acc; try { localStorage.setItem('bbPlayerHabits', JSON.stringify(acc)); } catch (e) {}
}
const ema = (cur, v, a) => cur + (v - cur) * a;

// ---------- 1+2) watching the opponent and remembering what happened ----------
function memSample(b, opp) {
  const P = memProf(b, opp), dx = opp.x - b.x, dz = opp.z - b.z, d = Math.hypot(dx, dz);
  if (d > 12) return;
  P.n++; const a = 0.06;
  P.dist = ema(P.dist, d, 0.04); P.near = ema(P.near, d < 3.2 ? 1 : 0, a);
  if (d < 8) {
    P.jump = ema(P.jump, !opp.onGround && opp.vy > 0 ? 1 : 0, a);
    P.sprint = ema(P.sprint, opp.sprinting ? 1 : 0, a);
    P.shield = ema(P.shield, opp.shieldUp ? 1 : 0, a);
    const lat = (dx * opp.vz - dz * opp.vx) / (d || 1);                     // sideways speed around me: + / - = which way they circle
    if (Math.abs(lat) > 0.06) P.side = ema(P.side, lat > 0 ? 1 : -1, 0.05);
  }
  P.bow = ema(P.bow, opp.using === 'bow' && d > 5 ? 1 : 0, a);
  const hp = opp.health + opp.absorption;
  if (hp < 8) { P.lowSeen++; const away = (dx * (opp.vx || 0) + dz * (opp.vz || 0)) / (d || 1) > 0.08; if (away) P.lowRun++; }
}
const _hurtMem = hurt;
hurt = function (t, amount, src) {
  const b0 = t && (t.blocks || 0), hp0 = t ? t.health + t.absorption : 0;
  const r = _hurtMem(t, amount, src);
  const a = src && src.att; if (!a || !t || a === t || !game || game.mafia) return r;
  const dmg = Math.max(0, hp0 - (t.health + t.absorption));
  if (memOn(t)) {                                                          // t remembers being hit by a
    const P = memProf(t, a); P.hitsOnMe++; P.dmgTaken += dmg; P.win.taken += dmg; P.lastHitMe = tick;
    if (src.kind === 'arrow') P.bowAtMe++;
  }
  if (memOn(a)) {                                                          // a remembers hitting t
    const P = memProf(a, t); P.hitsByMe++; P.dmgDealt += dmg; P.win.dealt += dmg; P.lastHitByMe = tick;
    if (src.kind === 'arrow' && dmg > 0) P.shotHit++;
    if (r === false && (t.blocks || 0) > b0) P.blocksVsMe++;               // my hit was shield-blocked
  }
  return r;
};
const _releaseBowMem = releaseBow;
releaseBow = function (e) {
  if (memOn(e) && e.ai.t) memProf(e, e.ai.t).shot++;
  return _releaseBowMem.apply(this, arguments);
};
const _tryJumpResetMem = tryJumpReset;
tryJumpReset = function (e) {
  const r = _tryJumpResetMem.apply(this, arguments);
  if (e && e._jrHitT === tick && e.lastAttacker && memOn(e.lastAttacker)) memProf(e.lastAttacker, e).resets++;   // they jump-reset my hit
  return r;
};

// ---------- 3) style learning ----------
function memQ(b, opp, s) {
  const P = memProf(b, opp); if (P.q[s] !== undefined) return P.q[s];
  let sum = 0, n = 0;                                                      // teammates' experience with this opponent
  for (const m of mobs) if (m !== b && m.team === b.team && !m.isPlayer) { const M = BMEM.get(m.id), Q = M && M.get(opp.id); if (Q && Q.q[s] !== undefined) { sum += Q.q[s]; n++; } }
  return n ? sum / n * 0.6 : 0;
}
function memPick(b, opp) {
  const P = memProf(b, opp), sk = b.skill || 0.5;
  const prior = { balanced: 0.02, pressure: 0, patient: 0, evasive: 0, ranged: -0.05 };
  if (P.bow > 0.2) { prior.pressure += 0.15; prior.evasive += 0.1; }                                   // they shoot a lot: close in / be hard to hit
  if (P.lowSeen > 25 && P.lowRun / P.lowSeen > 0.4) prior.pressure += 0.2;                             // they run when low: chase
  if (P.resets >= 2) prior.patient += 0.2;                                                             // they jump-reset: don't chain
  if (P.shield > 0.35) prior.patient += 0.1;
  if (P.near > 0.55) prior.patient += 0.1;                                                             // they rush me: poke and back out
  if (P.shot >= 4 && P.shotHit / P.shot < 0.15) prior.ranged -= 0.4; else if (P.shot >= 3 && P.shotHit / P.shot > 0.4) prior.ranged += 0.25;
  if (!(b.inv.some(i => i && i.k === 'bow') && b.arrows > 0)) prior.ranged = -9;
  const eps = Math.max(MEM.epsMin, MEM.eps0 * Math.pow(0.88, P.styleN)) * (1.15 - 0.3 * sk);
  const ss = MEM.styles.filter(s => prior[s] > -5);
  if (Math.random() < eps) { const alt = ss.filter(s => s !== P.style); return alt[(Math.random() * alt.length) | 0]; }   // try something else for a bit
  // stays on "balanced" (its normal play) unless another style has clearly scored better against THIS opponent
  let best = 'balanced', bq = (P.q.balanced !== undefined ? P.q.balanced : 0.05) + prior.balanced + 0.08;
  for (const s of ss) { if (s === 'balanced') continue; const q = (P.q[s] !== undefined ? P.q[s] : memQ(b, opp, s)) + prior[s]; if (q > bq) { bq = q; best = s; } }
  return best;
}
function memStyleTick(b, opp) {
  const P = memProf(b, opp);
  if (tick - P.win.t0 < MEM.win) return P.style;
  const W = P.win, tot = W.dealt + W.taken;
  if (tot > 0.5) {                                                         // score the style it just tried on this opponent
    const r = clamp((W.dealt - 1.1 * W.taken) / Math.max(2, tot), -1, 1);
    P.q[P.style] = P.q[P.style] === undefined ? r : P.q[P.style] + 0.4 * (r - P.q[P.style]);
    P.wins += r > 0 ? 1 : 0;
  }
  P.win = { dealt: 0, taken: 0, t0: tick }; P.styleN++;
  const next = memPick(b, opp); P.last = P.style; P.style = next;
  return next;
}

// ---------- the bot's turn ----------
const MIX = ['backstep', 'pause', 'burst', 'orbit'];
function memMix(b, opp, d, sk) {
  let X = b._mx; if (!X) X = b._mx = { until: 0, kind: null, next: tick + 50 + ((Math.random() * 80) | 0), hist: [], dir: 1 };
  if (tick < X.until) return X;
  if (X.kind) X.kind = null;
  if (tick >= X.next && d < 4.6 && !b.using && b.onGround && cooldown(b) < 0.7 && cooldown(opp) < 0.6 && tick - (b._memLastSwing || -99) > 6) {   // only while neither can swing: it costs nothing
    const cand = MIX.filter(k => !(X.hist.length >= 2 && X.hist[X.hist.length - 1] === k && X.hist[X.hist.length - 2] === k) && k !== X.hist[X.hist.length - 1]);
    const k = cand[(Math.random() * cand.length) | 0];
    X.kind = k; X.until = tick + 5 + ((Math.random() * 5) | 0); X.dir = Math.random() < 0.5 ? -1 : 1;
    X.hist.push(k); if (X.hist.length > 6) X.hist.shift();
    X.next = X.until + Math.round((90 + Math.random() * 150) * (1.4 - 0.7 * sk));
  } else if (tick >= X.next) X.next = tick + 12;
  return X;
}
const _botTickMem = botTick;
botTick = function (b) {
  if (!memOn(b) || b.dead) return _botTickMem(b);
  const opp = b.ai.t && !b.ai.t.dead ? b.ai.t : null, X0 = b.ai.x;
  // keep watching the opponent every few ticks
  if (opp && (b.id + tick) % 4 === 0) memSample(b, opp);
  let P = null, style = 'balanced', thr0 = null, ws0 = null;
  if (opp && (!X0 || !X0.plan || X0.plan === 'fight' || X0.plan === 'kite')) {
    P = memProf(b, opp); style = memStyleTick(b, opp); b._style = style;
    if (style === 'patient' || style === 'pressure') { thr0 = b.ai.thr; b.ai.thr = style === 'patient' ? Math.max(b.ai.thr, 0.96) : Math.min(b.ai.thr, 0.82); }
    // their shield keeps blocking me: swap to the axe while it's up
    if (P.blocksVsMe >= 2 && opp.shieldUp && Math.hypot(opp.x - b.x, opp.z - b.z) < 4.5) {
      const ax = b.inv.findIndex(i => i && i.k === 'axe'); if (ax >= 0 && b.ai.weaponSlot !== ax) { ws0 = b.ai.weaponSlot; b.ai.weaponSlot = ax; }
    }
    b._memP = P;
  } else { b._memP = null; }
  const r = _botTickMem(b);
  if (thr0 !== null) b.ai.thr = thr0;
  if (ws0 !== null) b.ai.weaponSlot = ws0;
  if (!opp || !P || b.dead || b.stunT > tick || b.using || b.inWeb || b.inWater) return r;
  const X = b.ai.x; if (X && X.plan && X.plan !== 'fight') return r;
  const dx = opp.x - b.x, dz = opp.z - b.z, d = Math.hypot(dx, dz), sk = b.skill || 0.5, inn = b.in || { f: 0, s: 0, jump: false };
  const edgeSafe = (ux, uz) => hasGroundBelow(b.x + ux * 1.2, b.y, b.z + uz * 1.2, 3);
  const ux = d > 0.01 ? dx / d : 0, uz = d > 0.01 ? dz / d : 0;
  // style effects on movement
  if (style === 'pressure' && d > 2.4 && d < 14) { b.in = { f: 1, s: inn.s * 0.5, jump: inn.jump }; b.sprinting = true; }
  else if (style === 'patient' && d < 2.3 && cooldown(b) < 0.55 && edgeSafe(-ux, -uz)) { b.in = { f: -1, s: inn.s, jump: false }; b.sprinting = false; }
  else if (style === 'evasive' && d < 6) {
    const aimed = typeof lookingAt === 'function' && lookingAt(opp, b, 18);
    if (Math.random() < (aimed ? 0.07 : 0.02)) b._evDir = (b._evDir || 1) * -1;
    b.in = { f: d < 2.4 ? 0 : inn.f, s: (b._evDir || (b._evDir = 1)) * 0.9, jump: inn.jump || (aimed && b.onGround && Math.random() < 0.1) };
  }
  // they shoot me a lot: zig-zag across the gap
  if (P.bow > 0.25 && d > 6 && d < 28 && opp.using === 'bow') { if (tick % 9 === 0) b._zig = (b._zig || 1) * -1; b.in = { f: 1, s: (b._zig || 1) * 0.9, jump: false }; b.sprinting = true; }
  // they ran from me when low before: run them down
  if (P.lowSeen > 25 && P.lowRun / P.lowSeen > 0.4 && opp.health + opp.absorption < 8 && d > 2.8) { b.in = { f: 1, s: 0, jump: b.hc && b.onGround }; b.sprinting = true; }
  // mix-ups so there's no rhythm to read
  const M = memMix(b, opp, d, sk);
  if (M.kind && tick < M.until && !(b.health + b.absorption < 8)) {
    if (M.kind === 'backstep' && edgeSafe(-ux, -uz)) b.in = { f: -1, s: M.dir * 0.6, jump: false };
    else if (M.kind === 'pause') b.in = { f: 0, s: 0, jump: false };
    else if (M.kind === 'burst') { b.in = { f: 1, s: 0, jump: b.onGround && tick === M.until - 4 }; b.sprinting = true; }
    else if (M.kind === 'orbit') b.in = { f: 0.25, s: M.dir, jump: false };
  }
  return r;
};
// arrows: stop kiting someone my arrows keep missing; keep kiting someone they keep hitting
const _choosePlanMem = choosePlan;
choosePlan = function (b, t, X) {
  const p = _choosePlanMem(b, t, X);
  if (!memOn(b) || !t || t.dead) return p;
  const P = memProf(b, t);
  if (p === 'kite' && P.shot >= 4 && P.shotHit / P.shot < 0.15 && Math.hypot(t.x - b.x, t.z - b.z) < 26) return 'fight';          // arrows keep missing: close in
  if (p === 'kite' && b._style === 'pressure') return 'fight';
  if (p === 'fight' && b._style === 'ranged' && b.arrows > 0 && b.slotOf('bow') >= 0) { const d = Math.hypot(t.x - b.x, t.z - b.z); if (d > 6 && d < 24) return 'kite'; }
  return p;
};
// aim a little ahead for someone who keeps circling the same way
const _aimAtMem = aimAt;
aimAt = function (b, tx, ty, tz, precise) {
  if (memOn(b) && b.ai.t) { const P = memProf(b, b.ai.t); if (Math.abs(P.side) > 0.6 && P.n > 40) { const k = Math.sign(P.side) * Math.min(3, Math.abs(P.side) * 2.5) * (b.skill || 0.5), yr = (b.yaw + 90) * DEG; tx += -Math.sin(yr) * 0.12 * k; tz += Math.cos(yr) * 0.12 * k; } }
  return _aimAtMem(b, tx, ty, tz, precise);
};
// start / save
const _startGameMem = startGame;
startGame = function (...a) { BMEM.clear(); return _startGameMem(...a); };
G.startGame = startGame;
const _gameTickMem = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickMem(...a);
  if (tick !== t0 && game && !game.mafia && tick % 600 === 0) memSavePlayer();
  return r;
};
const _endGameMem = endGame;
endGame = function (...a) { try { memSavePlayer(); } catch (e) {} return _endGameMem(...a); };
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botSmart'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['botMemory', 'Bots remember & adapt (learn your habits, try fight styles, mix-ups)', 'tg']); return; } } MENU[2].rows.push(['botMemory', 'Bots remember & adapt (learn your habits, try fight styles, mix-ups)', 'tg']); })();
buildMenu();
const _attackMemSwing = attack;
attack = function (a, t, reach) { if (a && !a.isPlayer) a._memLastSwing = tick; return _attackMemSwing(a, t, reach); };
