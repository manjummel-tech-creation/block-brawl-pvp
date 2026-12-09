// ===== jl-totemnoimmune: short immunity after a totem pops =====
// Popping a totem used to make you (or a bot) immune for 1.5 s; then it was removed entirely; now it's 0.85 s (17 ticks).
// The half-second hit cooldown from the blow that popped it is cleared, so the 0.85 s is all there is. The 6 gold hearts
// the totem gives still soak damage after that.
const TOTEM_IMMUNE_TICKS = 17;
const _dieNoTotemImmune = die;
die = function (t, src) {
  const r = _dieNoTotemImmune(t, src);
  if (t && !t.dead && (t.totemImmuneUntil || 0) > tick) { t.totemImmuneUntil = tick + TOTEM_IMMUNE_TICKS; t.invul = 0; }
  return r;
};
