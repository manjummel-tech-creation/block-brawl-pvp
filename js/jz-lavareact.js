// ===== jz-lavareact: bots react to lava like a person, not instantly =====
// Before, a bot that got lava poured on / next to it had water down on it 0-2 ticks later (0.1 s), every time.
// Now each time lava reaches a bot (it's standing in it, lava is touching it, or it's on fire) it first has to "notice":
// 0.4-1.2 s depending on bot skill plus a random part, before it may pour water, blast out with a wind charge or place
// blocks to wall the lava off. It can still walk/jump out on its own during that time, like a person would.
// Settings -> "Bots react to lava like humans" turns it off.
if (CFG.botLavaReact === undefined) CFG.botLavaReact = true; DEF.botLavaReact = true;
const LREACT = { base: 8, skill: 8, rand: 8, forget: 30 };
let _lrBot = null;
function lavaThreat(b) {
  if (b.inLava || (b.fireT || 0) > 0) return true;
  if (!B.LAVA) return false;
  const x = Math.floor(b.x), y = Math.floor(b.y), z = Math.floor(b.z);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 2; dy++) if (getB(x + dx, y + dy, z + dz) === B.LAVA) return true;
  return false;
}
const _botTickLR = botTick;
botTick = function (b) {
  if (!b || b.isPlayer || b.dead || !CFG.botLavaReact || !game || game.mafia) return _botTickLR(b);
  if (lavaThreat(b)) {
    if (!b._lr) b._lr = { t0: tick, react: LREACT.base + Math.round((1 - (b.skill || 0.5)) * LREACT.skill) + ((Math.random() * (LREACT.rand + 1)) | 0) };
    b._lr.last = tick;
  } else if (b._lr && tick - b._lr.last > LREACT.forget) b._lr = null;
  const prev = _lrBot; _lrBot = b._lr && tick < b._lr.t0 + b._lr.react ? b : null;
  try { return _botTickLR(b); } finally { _lrBot = prev; }
};
const _placeWaterLR = placeWater;
placeWater = function (...a) { if (_lrBot) return false; return _placeWaterLR(...a); };
const _botThrowWindLR = botThrowWind;
botThrowWind = function (b, ...a) { if (_lrBot === b) return false; return _botThrowWindLR(b, ...a); };
const _botPlaceLR = typeof botPlace === 'function' ? botPlace : null;
if (_botPlaceLR) botPlace = function (b, ...a) { if (_lrBot === b) return false; return _botPlaceLR(b, ...a); };
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botEscape'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['botLavaReact', 'Bots react to lava like humans (short delay before they water / block it)', 'tg']); return; } } })();
buildMenu();
