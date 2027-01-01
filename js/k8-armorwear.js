// ===== k8-armorwear: armour wears out faster, and TNT minecart blasts chew through it =====
//  * every piece has 60% of its old durability (CFG.armorDurMul, all modes: duels, FFA, teams, juggernaut, dungeon; you and the bots).
//  * a TNT cart that goes off within 4.6 blocks of someone wears their armour by up to CART_WEAR extra "hits" (full at point-blank, less further out);
//    pieces that run out break on the spot, just like from normal wear.
if (CFG.armorDurMul === undefined) CFG.armorDurMul = 0.6;
const CART_WEAR = 12;
const _startGameAW = startGame;
startGame = function (...a) {
  const r = _startGameAW.apply(this, a);
  if (game && CFG.armorDurMul !== 1) for (const m of mobs) if (m.armorEvery) m.armorEvery = Math.max(8, Math.round(m.armorEvery * CFG.armorDurMul));
  return r;
};
G.startGame = startGame;
const _cartDetonateAW = cartDetonate;
cartDetonate = function (c) {
  const had = TS.carts.indexOf(c) >= 0, res = _cartDetonateAW.apply(this, arguments);
  if (had) for (const m of mobs) {
    if (m.dead || !m.pieces) continue;
    const d = Math.hypot(m.x - c.x, m.y + 0.9 - (c.y + 0.5), m.z - c.z);
    if (d >= 4.6) continue;
    m.armorHits = (m.armorHits || 0) + Math.ceil(CART_WEAR * (1 - d / 4.6));
    for (let i = 0; i < 4; i++) if (m.pieces[i] && m.armorHits >= pieceDur(m, i)) breakPieceAt(m, i);
  }
  return res;
};
