// ===== jzzb-macepro: bots are much better at the wind-charge + mace combo =====
// Before: a bot started a mace combo only every few seconds, and a good chunk of its dives were scripted misses.
// Now: they start combos far more often (more when you're low), at longer range, their dives almost always connect (good bots ~98%),
// and a bot with a mace + wind charges also goes for it right after it knocks you away. They still need a wind charge and 8+ HP.
// Setting: CFG.botMacePro (default on).
if (CFG.botMacePro === undefined) CFG.botMacePro = true; DEF.botMacePro = true;
const _rollDivePro = rollDive;
rollDive = function (b, t) {
  if (!CFG.botMacePro) return _rollDivePro(b, t);
  const p = t.inWeb ? 1 : 0.85 + 0.13 * (b.skill || 0.5);
  if (Math.random() < p) b._diveMiss = null;
  else { const a = Math.random() * 6.283, r = 1.4 + Math.random(); b._diveMiss = [Math.cos(a) * r, Math.sin(a) * r]; }
};
const _botTickMacePro = botTick;
botTick = function (b) {
  _botTickMacePro(b);
  if (!CFG.botMacePro || b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client || game.prep) return;
  if (b._macePh || !b.onGround || b.inWeb || b.using || (b.stunT || 0) > tick || b.gliding || b._bsp || b._wp || b._ely) return;
  const t = b.ai.t; if (!t || t.dead || b.team === t.team || b.ai.mode === 'heal') return;
  if (tick < (b._mpCD || 0)) return;
  if (!b.inv.some(i => i && i.k === 'mace') || !b.inv.some(i => i && i.k === 'wind' && i.n > 0)) return;
  const d = Math.hypot(t.x - b.x, t.z - b.z), dy = t.y - b.y, sk = b.skill || 0.5, hp = b.health + b.absorption;
  if (hp < 8 || d < 1.5 || d > 6 || Math.abs(dy) > 2.2) return;
  const low = t.health + (t.absorption || 0) < 12, comboAir = (t.comboAir || 0) && tick - (t.comboAirT || 0) < 12;
  const p = 0.05 + 0.1 * sk + (low ? 0.06 : 0) + (comboAir ? 0.05 : 0);
  b._mpCD = tick + 6;
  if (Math.random() > p) return;
  if (typeof botThrowWind === 'function' && botThrowWind(b, 89)) { b._macePh = 'dive'; b._maceCD = tick + 60; b._mpCD = tick + 90 + ((Math.random() * 90) | 0); b.windCD = 10; rollDive(b, t); }
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botMace')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botMace');
  sec.rows.splice(i + 1, 0, ['botMacePro', 'Bots are much better with the mace (more combos, rarely miss)', 'tg']);
})();
buildMenu();

// ===== less web spam: a bot places a web at most every 4-8 s (human pace), whatever the reason =====
const _botPlaceHum = botPlace;
botPlace = function (b, x, y, z, web) {
  if (!web || !b || b.isPlayer) return _botPlaceHum(b, x, y, z, web);
  if (tick < (b._webHum || 0)) return false;
  const r = _botPlaceHum(b, x, y, z, web);
  if (r) b._webHum = tick + 260 + ((Math.random() * 260) | 0);
  return r;
};
