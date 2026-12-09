// ===== i9-mind: bots that read you, predict you, and think about the small stuff =====
// Each bot keeps a little model of YOU while it fights you (melee range, not Mafia):
//  - your strafe rhythm (how long you go one way before switching), your jump rhythm,
//    and what you do right after you swing (back off? keep pushing?)
//  - how much it TRUSTS that model (goes up when its reads land, down when you fool it)
// With it, a bot sometimes "reads" you: it aims where it believes you'll be, not where you are,
// and commits a swing at that belief. Be predictable and it hits you on your switch;
// break your rhythm and it swings at air — its bar resets and it hesitates for a moment.
// Keep fooling it and it stops trusting its reads; go back to a pattern and it picks it up again.
// It also makes small decisions with a human reaction delay:
//  - punish: you just swung at air → it steps in and hits while your bar is empty
//  - space:  your bar is full and its isn't → it backs out of your reach so you whiff
//  - bait:   both bars full → it hovers at the edge of reach waiting for you to commit
//  - crit read: you're falling at it with a full bar → it side-steps your landing
// CFG.botMind (default on) turns it all off.
if (CFG.botMind === undefined) CFG.botMind = true;
const MIND = { strafeMin: 0.05, maxSeg: 8, react: [7, 3] /* ticks at skill 0 → 1 */ };

function mindOf(b, t) {
  let M = b._mind;
  if (!M || M.t !== t) M = b._mind = { t, seg: [], segDir: 0, segAge: 0, jumps: [], lastJumpT: -999, wasGround: true,
    afterSwing: 0, trust: 0.45, reading: false, readT: 0, surprisedUntil: 0, intent: null, intentT: 0, decideT: 0,
    pSw: t.swings || 0, pHit: t.mhits || 0, pWhiffT: -999, pSwingT: -999, belief: null, predRev: false, hitsRead: 0, fooled: 0,
    spaceCD: 0, baitCD: 0, st: { belief: 0, rev: 0, commit: 0 } };
  return M;
}
function mindStats(arr) {
  if (arr.length < 3) return null;
  const m = arr.reduce((a, v) => a + v, 0) / arr.length;
  const sd = Math.sqrt(arr.reduce((a, v) => a + (v - m) * (v - m), 0) / arr.length);
  return { m, sd, cv: sd / Math.max(1, m) };
}
// watch the target every tick: strafe segments, jumps, swings and whiffs
function mindObserve(b, M, t) {
  const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  const vl = t.vx * -uz + t.vz * ux, vf = t.vx * ux + t.vz * uz;
  M.ux = ux; M.uz = uz; M.vl = vl; M.vf = vf;
  const dir = vl > MIND.strafeMin ? 1 : vl < -MIND.strafeMin ? -1 : 0;
  if (dir !== 0 && dir !== M.segDir) {
    if (M.segDir !== 0 && M.segAge >= 2) { M.seg.push(M.segAge); if (M.seg.length > MIND.maxSeg) M.seg.shift(); }
    M.segDir = dir; M.segAge = 0;
  } else M.segAge++;
  if (M.wasGround && !t.onGround && t.vy > 0.2) { if (M.lastJumpT > 0 && tick - M.lastJumpT < 60) { M.jumps.push(tick - M.lastJumpT); if (M.jumps.length > 6) M.jumps.shift(); } M.lastJumpT = tick; }
  M.wasGround = t.onGround;
  const sw = t.swings || 0, hit = t.mhits || 0;
  if (sw > M.pSw) { if (hit === M.pHit) M.pWhiffT = tick; M.pSwingT = tick; }
  M.pSw = sw; M.pHit = hit;
  if (tick - (M.pSwingT || -99) <= 6) M.afterSwing = M.afterSwing * 0.9 + vf * 0.1;   // + = you back off after swinging
}
// where it believes you'll be in h ticks
function mindPredict(M, t, h) {
  const S = mindStats(M.seg);
  let lat = M.vl * h, fwd = M.vf * h;
  M.predRev = false;
  if (S && S.cv < 0.4 && M.segDir !== 0) {
    const left = S.m - M.segAge;                                   // ticks until it thinks you switch
    if (left < h && left > -S.sd) { const m = Math.max(0, left); lat = M.vl * m - M.vl * (h - m) * 0.9; M.predRev = true; }
  }
  if (tick - (M.pSwingT || -99) <= 6 && Math.abs(M.afterSwing) > 0.05) fwd = M.afterSwing * h;
  return { x: t.x - M.uz * lat + M.ux * fwd, z: t.z + M.ux * lat + M.uz * fwd };   // lateral axis = (-uz, ux)
}

const _aimAtMind = aimAt;
aimAt = function (b, tx, ty, tz, precise) {
  const M = b._mind;
  if (M && M.belief && M.t && Math.hypot(tx - M.t.x, tz - M.t.z) < 3) { tx = M.belief.x; tz = M.belief.z; }
  return _aimAtMind(b, tx, ty, tz, precise);
};
// a surprised bot doesn't swing for a moment
const _attackMind = attack;
attack = function (a, t, reach) {
  if (!a.isPlayer && a._mind && a._mind.surprisedUntil > tick) return false;
  return _attackMind(a, t, reach);
};

function mindSkip(b, t) {
  if (!CFG.botMind || !game || game.mafia || game.countdown > 0 || b.dead || !b.ai || !t || t.dead || !t.isPlayer) return true;
  if (b.using || b.inWeb || b._macePh || b._ely || b._elyDrop || (b.stunT || 0) > tick) return true;
  if (b.ai.x && b.ai.x.plan && b.ai.x.plan !== 'fight') return true;
  const k = b.held && b.held.k; if (k !== 'sword' && k !== 'axe') return true;
  return false;
}

const _botTickMind = botTick;
botTick = function (b) {
  const t = b.ai && b.ai.t;
  if (mindSkip(b, t)) { if (b._mind) b._mind.belief = null; return _botTickMind(b); }
  const M = mindOf(b, t), sk = b.skill || 0.5;
  mindObserve(b, M, t);
  const dist = Math.hypot(t.x - b.x, t.z - b.z);
  const react = Math.round(MIND.react[0] + (MIND.react[1] - MIND.react[0]) * sk);
  // ---- should it try to read you right now? (re-thinks every 1-2 s) ----
  if (--M.readT <= 0) {
    const S = mindStats(M.seg), rhythmic = S && S.cv < 0.35;
    M.reading = Math.random() < sk * (0.3 + 0.7 * M.trust) * (rhythmic ? 1 : 0.35);
    M.readT = 20 + ((Math.random() * 20) | 0);
  }
  const surprised = M.surprisedUntil > tick;
  M.belief = (M.reading && !surprised && dist < 5) ? mindPredict(M, t, react) : null;
  if (M.belief && !M.predRev) M.belief = null;                       // only steer the aim when it expects you to switch; otherwise its normal aim
  if (M.belief) { M.st.belief++; if (M.predRev) M.st.rev++; }
  const swingsBefore = b.ticksSinceSwing;
  _botTickMind(b);
  if (b.dead || !b.in) return;
  const swungNow = b.ticksSinceSwing === 0 && swingsBefore !== 0;
  // ---- it read a switch and the hit landed: trust goes up ----
  if (swungNow && M.belief && M.predRev && t.hurtTime >= 9) { M.trust = Math.min(0.95, M.trust + 0.08); M.hitsRead++; }
  // ---- commit a swing at its belief (the real hit test still uses where you ACTUALLY are) ----
  const cd = cooldown(b);
  if (M.belief && M.predRev && !swungNow && cd >= 0.9 && Math.hypot(M.belief.x - b.x, M.belief.z - b.z) <= 3.0 && tick >= (M.commitCD || 0)) {
    const L = b.look(), bx = [M.belief.x - 0.4, t.y, M.belief.z - 0.4, M.belief.x + 0.4, t.y + 1.9, M.belief.z + 0.4];
    const r = rayBox(b.x, b.y + b.eyeH, b.z, L[0], L[1], L[2], bx);
    if (r >= 0 && r <= 3.0 && Math.random() < 0.35 + 0.5 * sk) {
      M.commitCD = tick + 10;
      const hit = pickEntity(b, 3.0);
      M.st.commit++;
      if (hit && hit.m === t) { swing(b); b.swings++; if (attack(b, t, hit.dist)) { M.trust = Math.min(0.95, M.trust + 0.08); M.hitsRead++; } }           // you went where it thought: it lands
      else {                                                                              // you fooled it: swings at air
        swing(b); b.swings++; if (!COMBAT18) b.ticksSinceSwing = 0;
        M.trust = Math.max(0.1, M.trust - 0.12); M.fooled++;
        M.surprisedUntil = tick + 4 + ((Math.random() * 5) | 0);
        M.reading = false; M.readT = 15 + ((Math.random() * 25) | 0);
      }
    }
  }
  if (surprised) { b.in = Object.assign({}, b.in, { f: b.in.f * 0.3, s: 0, jump: false }); b.sprinting = false; if (b.ai) { b.ai.ex += gauss() * 3; } return; }
  // ---- micro decisions (re-decided with a reaction delay) ----
  if (dist > 4.6) { M.intent = null; return; }
  if (tick >= M.decideT) {
    M.decideT = tick + react + ((Math.random() * 3) | 0);
    const pcd = cooldown(t), roll = Math.random(), think = 0.25 + 0.7 * sk, activeFoe = tick - M.pSwingT < 60;   // only play spacing games with someone who's swinging
    M.intent = null;
    if (tick - M.pWhiffT <= react + 4 && pcd < 0.6 && cd >= 0.75 && roll < think) M.intent = 'punish';
    else if (!t.onGround && tick - M.lastJumpT <= 14 && t.fallDistance > 0.3 && pcd > 0.9 && dist < 3.6 && roll < think * 0.8) M.intent = 'critread';
    else if (activeFoe && tick >= M.spaceCD && pcd > 0.9 && cd < 0.7 && dist < 3.5 && roll < think * 0.7) { M.intent = 'space'; M.spaceCD = tick + 30 + ((Math.random() * 30) | 0); }
    else if (activeFoe && tick >= M.baitCD && pcd > 0.9 && cd > 0.9 && dist > 2.7 && dist < 3.8 && roll < think * 0.35) { M.intent = 'bait'; M.baitCD = tick + 60 + ((Math.random() * 60) | 0); }
    M.intentT = tick + (M.intent === 'bait' ? 10 + ((Math.random() * 12) | 0) : M.intent === 'punish' ? 8 : 6);
    M.side = Math.random() < 0.5 ? -1 : 1;
  }
  if (!M.intent || tick > M.intentT) return;
  const inp = b.in, prevIn = b.in, prevSpr = b.sprinting;
  switch (M.intent) {
    case 'punish': b.in = Object.assign({}, inp, { f: 1, s: inp.s * 0.4, jump: false }); b.sprinting = true; break;
    case 'space':  b.in = Object.assign({}, inp, { f: dist < 3.3 ? -1 : 0, s: M.side * 0.8, jump: false }); b.sprinting = false; break;
    case 'bait':   b.in = Object.assign({}, inp, { f: dist < 3.0 ? -0.6 : dist > 3.5 ? 0.5 : 0, s: M.side, jump: false }); b.sprinting = false; if (tick % 7 === 0) M.side = -M.side; break;
    case 'critread': b.in = Object.assign({}, inp, { f: -0.5, s: M.side, jump: false }); b.sprinting = false; break;
  }
  if (!mindSafe(b, b.in.f, b.in.s)) { b.in = prevIn; b.sprinting = prevSpr; M.intent = null; }   // never step off an edge for a mind game
};
function mindSafe(b, f, s) {
  if (!b.onGround || (f === 0 && s === 0)) return true;
  const yr = b.yaw * DEG, mx = s * Math.cos(yr) - f * Math.sin(yr), mz = f * Math.cos(yr) + s * Math.sin(yr), ml = Math.hypot(mx, mz);
  if (ml < 0.01) return true;
  const look = 0.7 + Math.hypot(b.vx, b.vz) * 5;
  return hasGroundBelow(b.x + mx / ml * look, b.y, b.z + mz / ml * look, 4) && !isLavaNear(b.x + mx / ml * look, b.y, b.z + mz / ml * look);
}
function isLavaNear(x, y, z) { return typeof B.LAVA !== 'undefined' && (getB(x, y, z) === B.LAVA || getB(x, y - 1, z) === B.LAVA); }
