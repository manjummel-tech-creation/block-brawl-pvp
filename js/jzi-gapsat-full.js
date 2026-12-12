// ================= GOLDEN APPLE: SATURATION ONLY ONCE THE HUNGER BAR IS FULL =================
// An apple gives +4 food first. Saturation is only gained from what is left over after the bar is full
// (2.4 saturation per leftover food point, so a full bar gets the whole 9.6). Eating at 10 food just fills the bar, no saturation.
const _eatGappleFull = eatGapple;
eatGapple = function (e) {
  const it = e.held, n0 = it && it.n;
  const f0 = e.food, s0 = e.foodSat;
  _eatGappleFull(e);
  if (it && it.n < n0 && typeof hungerOn === 'function' && hungerOn(e) && f0 !== undefined) {
    const over = Math.max(0, f0 + 4 - 20);
    e.foodSat = Math.min(e.food, (s0 || 0) + over * 2.4);
  }
};
