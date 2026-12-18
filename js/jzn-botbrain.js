// ================= SMARTER BOTS: FIGHT BRAIN =================
// On top of everything the bots already do, in a plain sword/axe fight a bot now also:
//  1) spaces you: while its own hit is still recharging and you're close, it backs off out of your reach (circling);
//     once charged it steps back in. It hovers right at the edge of reach instead of walking into your hits.
//  2) punishes whiffs: when you've just swung (your bar is low) and its hit is charged, it rushes in and hits.
//  3) jukes: it switches its circling direction every 0.6-1.6 s so its strafes are harder to read.
//  4) dodges lunges: if you lunge straight at it, it sidesteps (and good bots hop).
// Better bots use it more often. It never walks off edges. Settings -> "Smarter bot fighting".
if (CFG.botBrain === undefined) CFG.botBrain = true; DEF.botBrain = true;
const brainMelee = it => !!it && (it.k === 'sword' || it.k === 'axe');
function brainSafe(b, f, s) {                      // would this move walk it off an edge?
  const yr = b.yaw * DEG, mx = s * Math.cos(yr) - f * Math.sin(yr), mz = f * Math.cos(yr) + s * Math.sin(yr), ml = Math.hypot(mx, mz);
  return ml < 0.01 || hasGroundBelow(b.x + mx / ml * 0.9, b.y, b.z + mz / ml * 0.9, 3);
}
const _botTickBrain = botTick;
botTick = function (b) {
  _botTickBrain(b);
  if (!CFG.botBrain || b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client || game.prep) return;
  const ai = b.ai, t = ai.t;
  if (!t || t.dead || ai.mode !== 'fight' || b.team === t.team) return;
  if (!brainMelee(b.held) || b.using || b.inWeb || b.inWater || b.gliding || b._bsp || b._wp || b._ely || (b._macePh && b._macePh !== 'done')) return;
  if ((b.stunT || 0) > tick || b.hitStun > 0 || (typeof UNSEEN !== 'undefined' && UNSEEN.has(b))) return;
  const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz), dy = t.y - b.y;
  if (d > 7 || Math.abs(dy) > 2.5) return;
  const sk = b.skill || 0.5;
  const B = b._brain || (b._brain = { sdir: Math.random() < 0.5 ? 1 : -1, sT: 0, dodgeT: 0, on: true, onT: 0 });
  if (tick >= B.onT) { B.on = Math.random() < 0.35 + sk * 0.65; B.onT = tick + 20; }   // weaker bots only think like this some of the time
  if (!B.on) return;
  if (tick >= B.sT) { B.sdir = -B.sdir; B.sT = tick + 12 + ((Math.random() * 20) | 0); }

  let f = b.in.f, s = b.in.s, jump = b.in.jump, sprint = b.sprinting;
  // lunge dodge
  if (t.dashT > 0 && d < 8) {
    const lx = -Math.sin(t.yaw * DEG), lz = Math.cos(t.yaw * DEG);
    if (((b.x - t.x) * lx + (b.z - t.z) * lz) / (d || 1) > 0.85 && Math.random() < 0.3 + sk * 0.6) B.dodgeT = tick + 8;
  }
  if (B.dodgeT > tick) {
    f = 0; s = B.sdir; if (!brainSafe(b, f, s)) s = -s;
    if (b.onGround && sk > 0.6 && Math.random() < 0.2) jump = true;
    b.in = { f, s, jump }; b.sprinting = true; return;
  }
  if (!COMBAT18) {
    const cd = cooldown(b), tcd = cooldown(t);
    if (tcd < 0.45 && cd >= 0.85 && d > 2.2 && d < 4.5) { f = 1; s = 0; sprint = true; ai.thr = Math.min(ai.thr || 1, 0.88); }   // punish the whiff
    else if (cd < 0.7 && d < 2.6 && tcd > 0.8) { f = -1; s = B.sdir; sprint = false; }                                       // not ready: back off
    else if (cd >= 0.9 && d > 3.2) { f = 1; sprint = true; }                                                                // ready: step in
    else if (d >= 2.6 && d <= 3.2) { s = B.sdir; }                                                                          // hover at reach, circling
  } else if (d < 3.5) s = B.sdir;                                                                                           // 1.8: circle while spamming
  if (!brainSafe(b, f, s)) { if (brainSafe(b, f, -s)) s = -s; else if (brainSafe(b, 0, s)) f = 0; else { f = b.in.f; s = b.in.s; } }
  b.in = { f, s, jump }; b.sprinting = sprint && f > 0;
};
const _startGameBrain = startGame;
startGame = function () { _startGameBrain(); for (const m of mobs) m._brain = null; };
G.startGame = startGame;
