// ===== j3-macebait: bots aren't fooled by "holding a sword, swap to mace at the last second" =====
// i0p-macedodge only counted someone as a mace diver if the mace was IN HAND, so you could glide or drop in
// holding something else, switch to the mace at the last moment and get a free smash.
// Now anyone who CARRIES a mace (any slot) counts as a diver while gliding in, or once they've fallen more than
// 2 blocks (so a normal jump crit with a mace in your bag doesn't make bots dodge every hop).
const hasMaceAnywhere = m => !!(m.inv && m.inv.some(it => it && it.k === 'mace')) || !!(m.offArr && m.offArr.some(it => it && it.k === 'mace'));   // hotbar or offhand
const _gameTickMaceBait = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickMaceBait();
  if (tick === t0 || !CFG.botDodge) return;
  for (const o of mobs) {
    if (o.dead || o.onGround || o.inWater || o.inWeb || DIVERS.includes(o)) continue;
    if (o.held && o.held.k === 'mace') continue;                     // already handled by i0p
    if (!hasMaceAnywhere(o)) continue;
    if ((o.gliding && o.vy < 0.3) || (o.vy < -0.12 && (o.fallDistance || 0) > 2)) DIVERS.push(o);
  }
};
