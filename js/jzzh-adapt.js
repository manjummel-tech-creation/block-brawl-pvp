// ===== jzzh-adapt: bots get better the more you win, until it's a fair match; and they're tougher + more punishing overall =====
// A difficulty level (saved in this browser, survives refresh/updates) goes UP when you win a match and DOWN when you lose, so it settles
// where you win about half the time: a fair, good fight. At level L:
//   - every bot's skill is raised by +0.10 (base) + 0.30 * L, up to the max (reaction, aim, combos, mace/web use all scale with skill; if it's
//     already maxed in your settings this part does nothing),
//   - bots hit you for +10% (base) + 18% * L extra damage on melee hits (a punishing edge on top of the "punish your mistakes" bonus),
//   - bots take up to 16% less damage from you at high levels (skill is often already maxed, so this is what keeps scaling).
// L ranges -0.3 .. 1.0 (starts at 0.2). Win: +0.10 (+0.03 per win in a row, up to +0.2). Loss: -0.08. The level is shown in the kill feed at
// the start of every match. Not in Mafia / online. "Forget me now" resets it. Setting: CFG.botAdapt (default on).
if (CFG.botAdapt === undefined) CFG.botAdapt = true; DEF.botAdapt = true;
const DK = 'bbDifficulty';
let DIFF = { L: 0.2, w: 0, l: 0, streak: 0 };
try { const d = JSON.parse(localStorage.getItem(DK) || 'null'); if (d && typeof d.L === 'number') DIFF = d; } catch (e) {}
const diffSave = () => { try { localStorage.setItem(DK, JSON.stringify(DIFF)); } catch (e) {} };
const diffOn = () => !!(CFG.botAdapt && game && !game.mafia && !(typeof NET !== 'undefined' && NET.role && NET.role !== 'none'));
const diffName = L => L < 0 ? 'Easier' : L < 0.3 ? 'Even' : L < 0.6 ? 'Tough' : L < 0.85 ? 'Brutal' : 'Nightmare';
const _startGameAdapt = startGame;
startGame = function (...a) {
  const r = _startGameAdapt.apply(this, arguments);
  if (!diffOn()) return r;
  for (const m of mobs) if (!m.isPlayer && m.ai && !m._adapted) { m.skill = clamp(m.skill + 0.10 + 0.30 * DIFF.L, 0, 1); m._adapted = true; }
  if (typeof feed === 'function') feed(`Bot level: ${diffName(DIFF.L)} (${Math.round(DIFF.L * 100)}) · record ${DIFF.w}W ${DIFF.l}L`, '#ffb060');
  return r;
};
G.startGame = startGame;
const _endGameAdapt = endGame;
endGame = function (team) {
  if (diffOn() && player && !(game && game.over)) {
    const won = team === player.team;
    if (won) { DIFF.w++; DIFF.streak = Math.max(0, DIFF.streak) + 1; DIFF.L = clamp(DIFF.L + 0.10 + Math.min(0.1, 0.03 * (DIFF.streak - 1)), -0.3, 1); }
    else { DIFF.l++; DIFF.streak = 0; DIFF.L = clamp(DIFF.L - 0.08, -0.3, 1); }
    diffSave();
  }
  return _endGameAdapt.apply(this, arguments);
};
const _hurtAdapt = hurt;
hurt = function (t, amount, src) {
  if (t && t.isPlayer && src && src.kind === 'melee' && src.att && !src.att.isPlayer && !(src.att.held && src.att.held.k === 'mace') && diffOn()) amount *= 1.10 + 0.18 * Math.max(0, DIFF.L);
  else if (t && !t.isPlayer && src && src.att && src.att.isPlayer && diffOn() && DIFF.L > 0) amount *= 1 - 0.16 * Math.min(1, DIFF.L);   // sturdier bots (-16% damage taken at max level)
  return _hurtAdapt(t, amount, src);
};
const _lmForgetAdapt = lmForget;
lmForget = function () { DIFF = { L: 0.2, w: 0, l: 0, streak: 0 }; diffSave(); return _lmForgetAdapt.apply(this, arguments); };
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botLearnMe')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botLearnMe');
  sec.rows.splice(i + 1, 0, ['botAdapt', 'Bots get tougher the more you win (until it is a fair match)', 'tg']);
})();
buildMenu();
