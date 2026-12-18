// ===== jzw-punish: bots punish YOUR mistakes harder =====
// A "mistake" is: you're stuck in a cobweb, eating or drawing a bow close to them, you just whiffed a swing (or a mace smash), you're
// low on health (they go for the kill), or you landed from a big fall / dive and are still recovering.
// When a bot sees one (good bots notice instantly, weak ones after up to ~0.4 s) it rushes you at full sprint and for the next ~1.2 s
// its melee hits do +35% (+50% if you're webbed/eating/low), and every punish hit in a row adds a little more (up to +80% total).
// Settings: "Bots punish your mistakes" (default on).
if (CFG.botPunish === undefined) CFG.botPunish = true; DEF.botPunish = true;
function playerMistake(t, b, d) {
  if (!t || t.dead) return 0;
  if (t.inWeb && !t._wbUntil) return 2;
  if (t.using === 'eat') return 2;
  if (t.using === 'bow' && d < 8) return 1.5;
  if (t.health + (t.absorption || 0) < 7) return 2;
  if (typeof cooldown === 'function' && cooldown(t) < 0.35 && (t.swingT || 0) > 0) return 1;     // you just swung: whiff window
  if ((t._landT || 0) > tick - 14 && (t._landFall || 0) > 4) return 1.5;                          // recovering from a big landing
  return 0;
}
const _botTickPun = botTick;
botTick = function (b) {
  _botTickPun(b);
  if (!CFG.botPunish || b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client || game.prep) return;
  const t = b.ai.t; if (!t || t.dead || b.team === t.team || b.ai.mode === 'heal') return;
  const d = Math.hypot(t.x - b.x, t.z - b.z), sk = b.skill || 0.5;
  if (d > 14 || Math.abs(t.y - b.y) > 4) return;
  const m = playerMistake(t, b, d);
  if (m > 0) {
    if (!b._punSeen) b._punSeen = tick + Math.round((1 - sk) * 8);            // reaction time
    if (tick >= b._punSeen) { b._punUntil = tick + 24; b._punM = Math.max(b._punM || 0, m); }
  } else b._punSeen = 0;
  if (tick >= (b._punUntil || 0)) { b._punM = 0; b._punChain = 0; return; }
  if (b.inWeb || b.using === 'bow' || b.using === 'eat' || (b.stunT || 0) > tick || b.hitStun > 0 || b.gliding || b._bsp || b._wp || b._ely || (b._macePh && b._macePh !== 'done')) return;
  if (d > 2.3 && Math.abs(t.y - b.y) < 3) {                                     // run them down
    b.yaw += clamp(wrapDeg(Math.atan2(-(t.x - b.x), t.z - b.z) / DEG - b.yaw), -40, 40);
    b.in = { f: 1, s: 0, jump: b.in.jump }; b.sprinting = true;
  }
  b.ai.thr = Math.min(b.ai.thr || 1, 0.85);
};
const _hurtPun = hurt;
hurt = function (t, amount, src) {
  if (CFG.botPunish && t && t.isPlayer && src && src.kind === 'melee' && src.att && !src.att.isPlayer && !(src.att.held && src.att.held.k === 'mace') && tick < (src.att._punUntil || 0)) {
    const a = src.att, big = (a._punM || 0) >= 2;
    a._punChain = Math.min(0.3, (tick - (a._punHitT || -99) < 40 ? (a._punChain || 0) + 0.1 : 0));
    a._punHitT = tick;
    amount *= 1 + (big ? 0.5 : 0.35) + a._punChain;
  }
  return _hurtPun(t, amount, src);
};
const _startGamePun = startGame;
startGame = function (...a) { const r = _startGamePun(...a); for (const m of mobs) { m._punUntil = 0; m._punSeen = 0; m._punChain = 0; } return r; };
G.startGame = startGame;
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botBrain')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botBrain');
  sec.rows.splice(i + 1, 0, ['botPunish', 'Bots punish your mistakes (webbed, eating, whiffing, low HP)', 'tg']);
})();
buildMenu();
