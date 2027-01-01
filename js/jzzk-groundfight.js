// ===== jzzk-groundfight: bots fight better on the ground, and learn which micro-moves work on YOU =====
// A melee bot (sword/axe) close to you on the ground now runs short "episodes" (about 0.6 to 1 second), each with one micro-tactic:
//   pressure  - stay in your face, strafe, trade hits on cooldown
//   hitrun    - dart in when charged, hit, get out of reach while you recharge (jump-crit on the way in)
//   circle    - orbit you at the edge of reach with irregular strafe changes
//   jumpcrit  - jump into every swing so each hit is a crit, back off when landing
//   bait      - hang just out of reach, and lunge the moment you whiff or swing late
// After each episode the bot scores it (damage it dealt to you minus damage you dealt to it). If it lands 2+ hits without being hit
// back (a combo), it REPEATS that tactic for the next episodes to see if it keeps working; a tactic that keeps losing gets picked less.
// Scores are shared by all bots, split by whether you were standing still or moving, and saved in localStorage ("bbMicro"),
// so they remember what worked on you across rounds and refreshes. Setting: CFG.groundFight (default on). Console: GF (the scores).
if (CFG.groundFight === undefined) CFG.groundFight = true; DEF.groundFight = true;
const GF_KEY = 'bbMicro', GF_T = ['pressure', 'hitrun', 'circle', 'jumpcrit', 'bait'];
const GF = { q: {}, n: {}, combo: {} };
try { const s = JSON.parse(localStorage.getItem(GF_KEY) || 'null'); if (s && s.q) { GF.q = s.q; GF.n = s.n || {}; GF.combo = s.combo || {}; } } catch (e) { /* fresh start */ }
const gfSave = () => { try { localStorage.setItem(GF_KEY, JSON.stringify(GF)); } catch (e) { /* storage full or blocked */ } };
const gfK = (ctx, t) => ctx + ':' + t;
function gfPick(ctx, F) {
  if (F.stick > 0 && F.last && Math.random() < 0.85) { F.stick--; return F.last; }           // a combo just worked: run it back
  if (Math.random() < 0.12) return GF_T[(Math.random() * GF_T.length) | 0];                   // sometimes try something else
  const ws = GF_T.map(t => Math.exp(1.6 * (GF.q[gfK(ctx, t)] || 0)) + 0.25), sum = ws.reduce((a, c) => a + c, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < ws.length; i++) if ((r -= ws[i]) <= 0) return GF_T[i];
  return GF_T[0];
}
function gfEnd(F) {
  let sc = clamp((F.dealt - 1.1 * F.taken) / 5, -1.5, 1.5);
  if (F.hits >= 2 && F.taken < 0.01) { sc += 0.5; F.stick = 2; GF.combo[gfK(F.ctx, F.tac)] = (GF.combo[gfK(F.ctx, F.tac)] || 0) + 1; }   // a clean combo
  else if (F.hits === 0 && F.taken < 0.01) sc -= 0.1;                                                                                     // nothing happened
  const k = gfK(F.ctx, F.tac);
  GF.q[k] = (GF.q[k] || 0) + 0.25 * (sc - (GF.q[k] || 0)); GF.n[k] = (GF.n[k] || 0) + 1;
}
const _dealDamageGF = dealDamage;
dealDamage = function (t, amt, src) {
  const h0 = t.health + (t.absorption || 0);
  const r = _dealDamageGF(t, amt, src);
  try {
    if (CFG.groundFight && src && src.kind === 'melee' && src.att) {
      const real = Math.max(0, h0 - (t.health + (t.absorption || 0))), a = src.att;
      if (a !== player && a._gf && a._gf.tac && t === player) { a._gf.dealt += real; a._gf.hits++; }
      else if (a === player && t._gf && t._gf.tac) t._gf.taken += real;
    }
  } catch (e) { /* tracking must never break combat */ }
  return r;
};
const _botTickGF = botTick;
botTick = function (b) {
  _botTickGF(b);
  if (!CFG.groundFight || b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client || game.prep) return;
  if (!b.ai.t) return;
  const t = b.ai.t, F = b._gf || (b._gf = { tac: null, until: 0, dealt: 0, taken: 0, hits: 0, stick: 0, last: null, ctx: 's', sdir: 1, sT: 0, lunge: 0, hitN: 0 });
  const held = b.held;
  const ok = t === player && !t.dead && b.team !== t.team && !!held && (held.k === 'sword' || held.k === 'axe') && b.onGround &&
    !b.inWeb && !t.inWeb && !t.gliding && !b.gliding && !b.using && !b.shieldUp && b.ai.mode !== 'heal' &&
    !((b.stunT || 0) > tick) && !(b.hitStun > 0) && !b._bsp && !b._ely && !b._wp && !(b._macePh && b._macePh !== 'done') && Math.abs(t.y - b.y) < 1.6;
  const d = Math.hypot(t.x - b.x, t.z - b.z);
  if (!ok || d > 5.5) { if (F.tac) F.until++; return; }                                     // pause the episode clock while it doesn't apply
  if (!F.tac || tick >= F.until) {
    if (F.tac) gfEnd(F);
    F.ctx = Math.hypot(t.vx, t.vz) > 0.08 ? 'm' : 's';
    F.tac = gfPick(F.ctx, F); F.last = F.tac; F.until = tick + 34 + ((Math.random() * 16) | 0); F.dealt = F.taken = 0; F.hits = 0; F.ext = 0;
  }
  if (F.hits >= 2 && F.taken < 0.01 && F.until - tick < 12 && F.ext < 2) { F.until += 18; F.ext++; }                   // it's working: keep going
  if (tick >= F.sT) { F.sdir = -F.sdir; F.sT = tick + (F.tac === 'circle' ? 6 + ((Math.random() * 12) | 0) : 10 + ((Math.random() * 18) | 0)); }
  const sk = b.skill || 0.5, cd = cooldown(b), tcd = cooldown(t), hitN = b.swingT > 0;
  if (hitN) F.hitN = tick;
  const justHit = tick - F.hitN < 8;
  let f = 0, s = F.sdir, jump = false;
  switch (F.tac) {
    case 'pressure':
      f = d > 2.2 ? 1 : d < 1.4 ? -0.5 : 0.25; s = F.sdir * 0.5;
      if (justHit && tick - F.hitN < 3) f = -0.2;                                            // tiny w-tap after a swing
      break;
    case 'hitrun':
      if (justHit) f = -1;
      else if (cd >= 0.85 && d > 2.3) f = 1;
      else if (cd >= 0.85) f = 0.2;
      else if (d < 3.4 && tcd > 0.75) f = -1;
      else if (d > 3.8) f = 1;
      if (cd >= 0.8 && d < 4 && Math.random() < 0.5 + 0.4 * sk) jump = true;
      break;
    case 'circle':
      f = clamp((d - 2.5) * 1.2, -1, 1); s = F.sdir;
      if (Math.random() < 0.03) jump = true;
      break;
    case 'jumpcrit':
      f = d > 2.6 ? 1 : 0.3; s = F.sdir * 0.35;
      if (cd >= 0.85 && d < 4) jump = true;
      if (justHit && d < 2) f = -0.6;
      break;
    case 'bait':
      if (tick < F.lunge) { f = 1; s = 0; if (d < 3.2) jump = true; }
      else {
        f = clamp((d - 3.4) * 1.0, -1, 1); s = F.sdir * 0.7;
        if (cd >= 0.8 && ((t.swingT > 0 && tcd < 0.5) || (d < 3 && tcd < 0.3))) F.lunge = tick + 8;     // they whiffed or swung late: go
      }
      break;
  }
  if (typeof brainSafe === 'function' && !brainSafe(b, f, s)) s = -s;
  b.in = { f, s, jump: jump && b.onGround }; b.sprinting = f > 0 && d > 2.2;
};
const _endGameGF = endGame;
endGame = function (...a) { gfSave(); return _endGameGF(...a); };
G.endGame = endGame;
const _gameTickGF = gameTick;
gameTick = function (...a) { const r = _gameTickGF(...a); if (tick % 900 === 450) gfSave(); return r; };
const _startGameGF = startGame;
startGame = function (...a) { const r = _startGameGF(...a); for (const m of mobs) m._gf = null; return r; };
G.startGame = startGame;
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'webBreak' || x[0] === 'botPunish')) || MENU[2];
  let i = sec.rows.findIndex(x => x[0] === 'webBreak'); if (i < 0) i = sec.rows.findIndex(x => x[0] === 'botPunish');
  sec.rows.splice(i + 1, 0, ['groundFight', 'Bots fight better on the ground and learn which combos work on you', 'tg']);
})();
buildMenu();
