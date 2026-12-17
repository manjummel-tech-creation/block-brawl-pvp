// ===== jzzs-wardenai: THE WARDEN fights like the best player in the game =====
// (Only the dungeon boss, only when it's awake. On top of the normal bot brain, which already does web / shield / totem / gapple / learned tactics.)
//  1. It reads your mace dives and wind-charge launches: when you're falling at it from above, it works out roughly where you'll land and
//     sprints out of that spot, then punishes you when you land.
//  2. It starts wind-charge + mace combos far more often and at the right moments (you whiffed, you're low, you just got knocked back,
//     you're on the ground and can't dodge up).
//  3. It uses pearls: closes big gaps, and when you get above it with the high ground it pearls onto you.
//  4. It never stands still: if its sword is recharging it keeps moving, and it swaps back to its sword right after a pearl or wind charge.
// No stat boosts: it's good because of what it does, not how much damage it takes.
const WA = { name: 'THE WARDEN' };
const _botTickWA = botTick;
botTick = function (b) {
  _botTickWA(b);
  if (!b.boss || b.dead || !b._dg || b._dg.wait || !DNG || !game || game.countdown > 0 || game.over || (typeof CUT !== 'undefined' && CUT.on)) return;
  const t = b.ai && b.ai.t; if (!t || t.dead || b.inWeb || b.using === 'eat' || (b.stunT || 0) > tick || b.gliding) return;
  const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz), dy = t.y - b.y, hp = b.health + b.absorption;
  if (b._reslot && tick >= b._reslot) { b._reslot = 0; if (!b._macePh) b.select(b.ai.weaponSlot >= 0 ? b.ai.weaponSlot : 0); }
  // ---- 1) dodge your dive ----
  const falling = !t.onGround && !t.inWater && dy > 2.5 && t.vy < -0.12;
  if (falling && !b._macePh && b.onGround) {
    const ft = Math.min(30, 5 * Math.sqrt(Math.max(1, dy))), lx = t.x + t.vx * ft * 0.9, lz = t.z + t.vz * ft * 0.9, ld = Math.hypot(lx - b.x, lz - b.z);
    if (ld < 5.5 && (!b._dodge || tick >= b._dodge.until)) {
      const ax = b.x - lx, az = b.z - lz, al = Math.hypot(ax, az) || 1;
      b._dodge = { until: tick + 16, yaw: Math.atan2(-(ax / al), az / al) / DEG + (Math.random() - 0.5) * 50 };
    }
  }
  if (b._dodge && tick < b._dodge.until) {
    b.yaw = b._dodge.yaw; b.in = { f: 1, s: 0, jump: false }; b.sprinting = true; if (b.shieldUp && typeof lowerShield === 'function') lowerShield(b); return;
  }
  // ---- 2) wind-charge + mace combos, at the right moments ----
  const hasMace = b.inv.some(i => i && i.k === 'mace'), hasWind = b.inv.some(i => i && i.k === 'wind' && i.n > 0);
  if (hasMace && hasWind && !b._macePh && b.onGround && hp >= 7 && d > 1.5 && d < 6.5 && Math.abs(dy) < 2.2 && tick >= (b._waCombo || 0) && typeof botThrowWind === 'function') {
    const low = t.health + (t.absorption || 0) < 12, whiff = t.swingT > 0 && tick - (t.lastHitT || -99) > 6, knocked = (t.hitStun || 0) > 0 || (t.vy > 0.2 && !t.onGround);
    const p = 0.11 + (low ? 0.1 : 0) + (whiff ? 0.06 : 0) + (knocked ? 0.1 : 0) + (t.onGround ? 0.03 : -0.03);
    b._waCombo = tick + 8;
    if (Math.random() < p && botThrowWind(b, 89)) { b._macePh = 'dive'; b._maceCD = tick + 60; b._mpCD = tick + 100; b._waCombo = tick + 70 + ((Math.random() * 40) | 0); b.windCD = 10; if (typeof rollDive === 'function') rollDive(b, t); return; }
  }
  // ---- 3) pearls: close a big gap, or take the high ground back ----
  const pi = b.inv.findIndex(i => i && i.k === 'pearl' && i.n > 0);
  if (pi >= 0 && !b._macePh && b.onGround && tick >= (b._waPearl || 0) && typeof throwPearl === 'function') {
    const far = d > 17, high = dy > 6 && d < 18;
    if ((far || high) && Math.random() < 0.05) {
      b._waPearl = tick + 220; b.select(pi);
      aimAt(b, t.x, t.y + 1.0, t.z, true);
      b.pitch = clamp(b.pitch - 6 - d * 0.35, -89, 89);                              // lob it a little (pearls arc)
      b.inv[pi].n--; if (b.inv[pi].n <= 0) b.inv[pi] = null;
      throwPearl(b); b._reslot = tick + 4;
    }
  }
  // ---- 3b) the perches: pearl up onto a tower, then dive off it with the mace ----
  if (DG.perches && DG.perches.length) {
    const onPerch = b.onGround && b.y > DG.G + 6;
    if (onPerch && !b._macePh) {
      if (!b._perchT) b._perchT = tick;
      if (tick - b._perchT > 14 + ((b.id * 7) % 10) && d < 30 && hasMace) { const mi = b.inv.findIndex(i => i && i.k === 'mace'); b.vx = dx / (d || 1) * 0.2; b.vz = dz / (d || 1) * 0.2; b.vy = 0.28; b.onGround = false; b._macePh = 'dive'; b._diveMiss = null; if (typeof rollDive === 'function') rollDive(b, t); holdSlot(b, mi); b._perchT = 0; return; }
    } else if (!onPerch) b._perchT = 0;
    if (pi >= 0 && b.onGround && b.y < DG.G + 3 && !b._macePh && hp >= 9 && d > 7 && d < 30 && tick >= (b._waPerch || 0) && Math.random() < 0.014) {
      let best = null, bd = 99; for (const pp of DG.perches) { const q = Math.hypot(pp[0] - t.x, pp[2] - t.z); if (q < bd && Math.hypot(pp[0] - b.x, pp[2] - b.z) > 6) { bd = q; best = pp; } }
      if (best && bd < 22) { b._waPerch = tick + 360; b.select(pi); aimAt(b, best[0], best[1] + 0.5, best[2], true); b.pitch = clamp(b.pitch - 14 - Math.hypot(best[0] - b.x, best[2] - b.z) * 0.55, -89, 89); b.inv[pi].n--; if (b.inv[pi].n <= 0) b.inv[pi] = null; throwPearl(b); b._reslot = tick + 4; }
    }
  }
  // ---- 3c) low on health: pearl to the farthest perch to eat and reset ----
  if (hp < 7 && pi >= 0 && b.onGround && b.y < DG.G + 3 && d < 9 && tick >= (b._waFlee || 0) && DG.perches && DG.perches.length) {
    let best = null, bd = -1; for (const pp of DG.perches) { const q = Math.hypot(pp[0] - t.x, pp[2] - t.z); if (q > bd) { bd = q; best = pp; } }
    b._waFlee = tick + 500; b.select(pi); aimAt(b, best[0], best[1] + 0.5, best[2], true); b.pitch = clamp(b.pitch - 14 - Math.hypot(best[0] - b.x, best[2] - b.z) * 0.55, -89, 89);
    b.inv[pi].n--; if (b.inv[pi].n <= 0) b.inv[pi] = null; throwPearl(b); b._reslot = tick + 4; return;
  }
  // ---- 3d) you're blocking: switch to the axe and break your shield ----
  const ai = b.inv.findIndex(i => i && i.k === 'axe');
  if (ai >= 0 && t.shieldUp && d < 4 && !b._macePh) { b._axeUntil = tick + 30; if (b.sel !== ai) holdSlot(b, ai); }
  else if (b._axeUntil && tick > b._axeUntil) { b._axeUntil = 0; holdSlot(b, b.ai.weaponSlot >= 0 ? b.ai.weaponSlot : 0); }
  // ---- 3e) webs: trap you, then punish (you take double damage in a cobweb) ----
  b._webHum = 0;
  if (d < 6 && d > 1.8 && b.onGround && !b._macePh && tick >= (b._waWeb || 0) && Math.random() < 0.05 && typeof botPlace === 'function') {
    if (botPlace(b, Math.floor(t.x), Math.floor(t.y), Math.floor(t.z), true)) b._waWeb = tick + 130;
  }
  // ---- 4) never stand still while the sword recharges ----
  if (b.onGround && !b._macePh && d < 5 && cooldown(b) < 0.5 && b.in && b.in.f === 0 && b.in.s === 0) b.in = { f: -0.3, s: (tick >> 3) & 1 ? 1 : -1, jump: false };
};
