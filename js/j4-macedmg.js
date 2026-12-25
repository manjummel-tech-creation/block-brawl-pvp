// ===== j4-macedmg: mace smash damage done the Minecraft way =====
// Replaces the old "0.6 hearts per block, armour ignored, bots x2, teams x2" smash.
//  1. Base: 6 HP for a full swing (scaled by the attack bar like any hit).
//  2. Smash only when you've fallen MORE than 1.5 blocks (otherwise it's a normal 6-damage hit, no Density).
//  3. Fall bonus: +4 HP per block for the first 3 blocks, +2 HP per block for blocks 4-8, +1 HP per block after that (no cap).
//  4. Enchantments (one or the other): Density I-V = +0.5 HP x level x blocks fallen;
//     Breach I-IV = the target's armour points count 15% less per level (Breach IV = 60% less). Toughness is unchanged.
//  5. Crit: a falling smash is a crit; it multiplies Base + Fall + Density by the game's crit multiplier (x1.3 here,
//     since crits were made weaker on request; vanilla is x1.5).
//  6. Armour: standard MC defense/toughness formula, reduction = min(20, max(def/5, def - 4*dmg/(toughness+8))) / 25,
//     then Protection as usual.
// Settings -> "Mace enchant" picks the enchant for every mace (yours and the bots'). Bot elytra drops are still capped
// at 7 blocks (i0m). The shield still blocks a smash from above (i0w).
if (CFG.maceEnch === undefined) CFG.maceEnch = 'none'; DEF.maceEnch = 'none';
const MACE_CRIT = 1.3;
const MACE_BOOST = 1.3;                      // asked for LESS mace damage: was +35% (1.35), now -10% on the whole smash (before armour)
function maceEnchOf(a) {
  const s = (a && a.held && a.held.ench) || CFG.maceEnch || 'none';
  return { density: s[0] === 'd' ? +s[1] : 0, breach: s[0] === 'b' ? +s[1] : 0 };
}
function maceFallBonus(f) { if (f <= 1.5) return 0; return Math.min(f, 3) * 4 + clamp(f - 3, 0, 5) * 2 + Math.max(0, f - 8); }
function maceSmashCalc(a, t, fall, cd, crit) {
  const E = maceEnchOf(a), smash = fall > 1.5;
  const base = 6 * (0.2 + cd * cd * 0.8);
  const fb = smash ? maceFallBonus(fall) * 0.9 : 0, dens = smash ? 0.5 * E.density * fall : 0;
  const pre = (base + fb + dens) * (crit ? MACE_CRIT : 1) * MACE_BOOST;
  let red = 0, fin = pre;
  const A = t && ARMOR[t.armor];
  if (A && A.pts > 0) {
    const def = A.pts * (1 - 0.15 * E.breach);
    red = Math.min(20, Math.max(def / 5, def - 4 * pre / (A.tough + 8))) / 25;
    fin = afterProt(pre * (1 - red), t.prot * 4);
  }
  return { base, fb, dens, crit, pre, red, fin, density: E.density, breach: E.breach };
}
let _maceCtx = null;
const _attackMaceDmg = attack;
attack = function (a, t, reach) {
  if (!(a && a.held && a.held.k === 'mace' && !a.onGround && a.fallDistance > 1.5)) return _attackMaceDmg(a, t, reach);
  const cd = cooldown(a), crit = isCrit(a, cd > 0.9) || (CFG.crits && a.fallDistance > 1.5 && !a.inWater);
  const prev = _maceCtx; _maceCtx = { a, t, cd, crit };
  try { return _attackMaceDmg(a, t, reach); } finally { _maceCtx = prev; }
};
// 90-v3 tops the hit up to smashTotal(fall) (as damage AFTER armour), so this is where the formula plugs in
smashTotal = function (fall) {
  if (_maceCtx) { const C = maceSmashCalc(_maceCtx.a, _maceCtx.t, fall, _maceCtx.cd, _maceCtx.crit); _maceCtx.last = C; return C.fin; }
  // HUD "Smash ready": the same numbers the hit will use, against the enemy you're about to land on (their armour counts)
  const t = player ? maceAimTarget() : null;
  return maceSmashCalc(player, t, fall, player ? cooldown(player) : 1, maceCritNow(player)).fin;
};
const maceCritNow = a => !!a && (isCrit(a, cooldown(a) > 0.9) || (CFG.crits && a.fallDistance > 1.5 && !a.inWater));
// who the smash will land on: the enemy below / closest under you, else the one under your crosshair
function maceAimTarget() {
  const p = player; let best = null, bd = 1e9;
  for (const m of mobs) {
    if (m === p || m.dead || (m.team === p.team && !CFG.friendlyFire) || m.team === p.team) continue;
    const h = Math.hypot(m.x - p.x, m.z - p.z); if (h < 6 && m.y < p.y + 0.5 && h < bd) { bd = h; best = m; }
  }
  if (best) return best;
  const d = p.look(); let ba = 0.12;
  for (const m of mobs) {
    if (m === p || m.dead || m.team === p.team) continue;
    const vx = m.x - p.x, vy = m.y + 0.9 - p.y - p.eyeH, vz = m.z - p.z, L = Math.hypot(vx, vy, vz); if (L > 60) continue;
    const ang = Math.acos(clamp((vx * d[0] + vy * d[1] + vz * d[2]) / L, -1, 1)); if (ang < ba) { ba = ang; best = m; }
  }
  return best;
}
const _drawHUDMaceDmg = drawHUD;
drawHUD = function (a) {
  _drawHUDMaceDmg(a);
  if (state !== 'play' || !game || !player || player.dead || !(player.held && player.held.k === 'mace') || player.onGround || maceHeight(player) <= 1.5) return;
  const t = maceAimTarget();
  txt(t ? `on ${t.name}${ARMOR[t.armor] && ARMOR[t.armor].pts > 0 ? ' (after their armour)' : ''}` : 'no armour (no target)', W / 2, H / 2 + 66, 15, 'rgba(255,200,140,0.85)', 'center');
};
// settings row: Mace enchant
(function () {
  const opts = [['none', 'None'], ['d1', 'Density I'], ['d2', 'Density II'], ['d3', 'Density III'], ['d4', 'Density IV'], ['d5', 'Density V'],
    ['b1', 'Breach I'], ['b2', 'Breach II'], ['b3', 'Breach III'], ['b4', 'Breach IV']];
  for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botMace' || x[0] === 'mace'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['maceEnch', 'Mace enchant (Density = more per block fallen, Breach = ignores armour)', 'ch', opts]); break; } }
})();
// the crit streak bonus (f8) is for sword combos: it doesn't stack on a smash (strength potions still do)
const _dealDamageMaceDmg = dealDamage;
dealDamage = function (t, amt, src) {
  if (!_maceCtx || !src || src.att !== _maceCtx.a || !(src.att._streakMul > 1)) return _dealDamageMaceDmg(t, amt, src);
  const m = src.att._streakMul; src.att._streakMul = 1;
  try { return _dealDamageMaceDmg(t, amt, src); } finally { src.att._streakMul = m; }
};
