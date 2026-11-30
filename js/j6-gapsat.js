// ===== j6-gapsat: golden apple hearts stack up to 4 apples, and saturation is shown =====
// - Each golden apple still adds 2 extra (gold) hearts on top of what you have, but only the first 4 apples stack:
//   once you have 8 apple hearts, eating more gives no more extra hearts (it still heals and feeds you).
//   A totem's hearts don't count toward the 4 (i0zd keeps those separate). Applies to bots too.
// - Saturation (the hidden food buffer that drains before your shanks, golden apple = +9.6) is drawn as a gold outline
//   over the hunger shanks, one shank per 2 saturation, so you can see how long until you start getting hungry.
const GAP_STACK = { apples: 4, perApple: 4 };
const _eatGappleCap = eatGapple;
eatGapple = function (e, ...rest) {
  const a0 = e.absorption || 0, tot = e._totemAmt || 0, appleBefore = Math.max(0, a0 - tot);
  const r = _eatGappleCap(e, ...rest);
  const room = Math.max(0, GAP_STACK.apples * GAP_STACK.perApple - appleBefore);
  if ((e.absorption || 0) > a0 + room) e.absorption = a0 + room;
  return r;
};
const _drawHUDSat = drawHUD;
drawHUD = function (a) {
  _drawHUDSat(a);
  const p = player;
  if (state !== 'play' || !p || p.dead || CFG.hunger === false || p.foodSat === undefined || p.foodSat <= 0 || (game && game.prep)) return;
  const g = hctx;
  if (!g) return;
  const gs = clamp(Math.floor(Math.min(W / 300, H / 230)), 2, 4);
  const hw = 182 * gs, hh = 22 * gs, hx = Math.round((W - hw) / 2), hy = H - hh - 4, hpY = hy - 11 * gs;
  const sat = Math.ceil(p.foodSat);
  g.save();
  g.strokeStyle = 'rgba(255,214,64,0.95)'; g.lineWidth = Math.max(1, gs * 0.75);
  for (let i = 0; i < 10; i++) {
    const v = sat - i * 2; if (v <= 0) break;
    const x = hx + hw - (i + 1) * 8 * gs - gs, w = (v >= 2 ? 9 : 5) * gs;
    g.strokeRect(x + (v >= 2 ? 0 : 4 * gs) + gs * 0.4, hpY + gs * 0.4, w - gs * 0.8, 8 * gs - gs * 0.8);
  }
  g.restore();
};
