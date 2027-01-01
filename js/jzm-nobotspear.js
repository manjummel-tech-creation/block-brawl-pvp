// ================= BOTS CAN'T SPEAR-MACE =================
// Only real players can do the spear-mace swap. Bots never start a spear-mace lunge, and if a bot is somehow
// inside a lunge window with a mace, its hit is a normal mace hit (no 5.5-block smash). The menu toggle is removed.
CFG.botSpearMace = false; DEF.botSpearMace = false;
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botSpearMace'); if (i >= 0) sec.rows.splice(i, 1); } })();
buildMenu();
const _spearFallNoBot = spearFall;
spearFall = function (a) { if (!a || !a.isPlayer) return 0; return _spearFallNoBot(a); };
