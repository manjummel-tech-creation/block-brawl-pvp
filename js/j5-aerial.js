// ===== j5-aerial: bots take the fight into the air =====
// - Dogfights: when you're gliding with an elytra (or way up in the air), a bot that has an elytra launches with a rocket
//   and chases you: it steers after where you're heading, climbs when you're above it, rockets to catch up,
//   and swings its sword when it gets in reach. If it ends up above you while you're grounded, it folds its wings and
//   drops on you with the mace. Bots get 8 rockets instead of 4 for this.
// - Intercepts: when you're launched/jumping high near a bot (wind charge, pillar drop...), a bot with wind charges
//   launches itself straight up to meet you, then fights you mid-air (sword, or mace if it ends up above you).
// Not in Mafia. Settings -> "Bots fight in the air" turns it off.
if (CFG.botAerial === undefined) CFG.botAerial = true; DEF.botAerial = true;
const AIR = { rockets: 8, dogMax: 400, boostCD: 26, interceptCD: 160 };
const airHeight = m => m.y - groundBelowY(m);
const inAirFight = t => t && !t.dead && !t.inWater && (t.gliding || (!t.onGround && airHeight(t) > 4));
const _startGameAerial = startGame;
startGame = function (...a) {
  const r = _startGameAerial(...a);
  if (game && CFG.botAerial) for (const m of mobs) { m._dog = null; if (m._botEly) m._elyRk = Math.max(m._elyRk || 0, AIR.rockets); }
  return r;
};
G.startGame = startGame;
function dogEnd(b) { b._dog = null; b.gliding = false; b.boostUntil = 0; if (b.ai && b.ai.weaponSlot >= 0) holdSlot(b, b.ai.weaponSlot); }
function dogFly(b, t) {
  const D = b._dog, age = tick - D.t0;
  if (!t || t.dead || b.inWater || b.inWeb || b.stunT > tick || age > AIR.dogMax || (b.onGround && age > 8)) return dogEnd(b);
  if (b.using) { b.using = null; b.useT = 0; }
  if (b.shieldUp) lowerShield(b);
  b.in = { f: 0, s: 0, jump: false }; b.sprinting = false;
  if (!b.gliding && !b.onGround) { b.gliding = true; b.glideT = 0; }
  // target landed a while ago and we're above them: fold the wings and smash
  if (!inAirFight(t)) { D.calm = (D.calm || 0) + 1; } else D.calm = 0;
  const lead = clamp(Math.hypot(t.x - b.x, t.z - b.z) / 2.2, 2, 12);
  const px = t.x + t.vx * lead, py = t.y + t.vy * lead * 0.5, pz = t.z + t.vz * lead;
  const dx = px - b.x, dy = py + 0.9 - (b.y + b.eyeH), dz = pz - b.z, hd = Math.hypot(dx, dz);
  const mi = b.inv.findIndex(i => i && i.k === 'mace');
  if (D.calm > 10 && b.y - t.y > 3.5 && hd < 3 + Math.hypot(b.vx, b.vz) * 3 && mi >= 0) {
    b.gliding = false; b.boostUntil = 0; b.vx *= 0.3; b.vz *= 0.3; b.vy = Math.min(b.vy, -0.1);
    b.apexY = b.y; b.fallDistance = 0; b._dog = null; b._elyDrop = true;
    if (typeof rollDive === 'function') { b._macePh = 'dive'; rollDive(b, t); }
    return;
  }
  if (D.calm > 60) return dogEnd(b);                                       // they're not coming back up: glide down
  // steer: yaw after the lead point, pitch to match their height (climb if below, dive to close in if above)
  const yawTo = Math.atan2(-dx, dz) / DEG, pitchTo = clamp(-Math.atan2(dy, Math.max(hd, 0.5)) / DEG, -50, 45);
  b.yaw += clamp(wrapDeg(yawTo - b.yaw), -10 - 8 * (b.skill || 0.5), 10 + 8 * (b.skill || 0.5));
  b.pitch += clamp(pitchTo - b.pitch, -7, 7);
  const sp = Math.hypot(b.vx, b.vy, b.vz), dist = Math.hypot(t.x - b.x, t.y - b.y, t.z - b.z);
  if (b._elyRk > 0 && tick >= (D.boostCD || 0) && tick >= (b.boostUntil || 0) && ((dist > 7 && sp < 1.1) || (t.y - b.y > 4 && b.vy < 0.2))) {
    elyBoost(b); D.boostCD = tick + AIR.boostCD;
  }
  // in reach: hit them (sword normally, mace if we're dropping onto them)
  if (dist < 3.6) {
    const wantMace = mi >= 0 && b.y - t.y > 2 && b.vy < -0.3;
    const slot = wantMace ? mi : b.ai.weaponSlot; if (slot >= 0 && b.sel !== slot) holdSlot(b, slot);
    const ex = t.x - b.x, ey = t.y + 0.9 - (b.y + b.eyeH), ez = t.z - b.z;
    b.yaw = Math.atan2(-ex, ez) / DEG; b.pitch = clamp(-Math.atan2(ey, Math.hypot(ex, ez)) / DEG, -90, 90);
    const hit = pickEntity(b, 3.0);
    if (hit && hit.m === t && cooldown(b) >= 0.85) { swing(b); b.swings++; attack(b, t, hit.dist); }
  } else if (b.ai.weaponSlot >= 0 && b.sel !== b.ai.weaponSlot) holdSlot(b, b.ai.weaponSlot);
}
const _botTickAerial = botTick;
botTick = function (b) {
  if (!CFG.botAerial || !game || game.mafia || b.dead || !b.ai || game.countdown > 0) { if (b._dog && b.dead) b._dog = null; return _botTickAerial(b); }
  const t = b.ai.t;
  if (b._dog) return dogFly(b, t);
  _botTickAerial(b);
  if (!t || t.dead || b._ely || b._macePh || b.using || b.inWeb || b.inWater || b.stunT > tick || (b.ai.x && b.ai.x.plan && b.ai.x.plan !== 'fight')) return;
  const hp = b.health + b.absorption; if (hp < 7) return;
  const sk = b.skill || 0.5, d = Math.hypot(t.x - b.x, t.z - b.z), up = t.y - b.y;
  // ---- dogfight: they're flying ----
  if (b._botEly && b._elyRk > 0 && b.onGround && inAirFight(t) && d < 40 && tick >= (b._dogCD || 0)) {
    if (Math.random() < 0.04 + 0.06 * sk && elySkyClear(b.x, b.y, b.z, 6)) {
      b._dog = { t0: tick, boostCD: 0 }; b._dogCD = tick + 200 + ((Math.random() * 200) | 0);
      b.y += 0.6; b.vy = 0.3; b.onGround = false; b.pitch = -50; b.yaw = Math.atan2(-(t.x - b.x), t.z - b.z) / DEG;
      elyBoost(b); return;
    }
  }
  // ---- intercept: they're up in the air close by: wind-charge up to meet them ----
  if (b.onGround && !t.gliding && !t.onGround && up > 2.5 && up < 11 && d < 5 && t.vy < 0.35 && tick >= (b._icCD || 0) &&
      b.inv.some(i => i && i.k === 'wind' && i.n > 0) && typeof botThrowWind === 'function' && Math.random() < 0.15 + 0.35 * sk) {
    b._icCD = tick + AIR.interceptCD;
    if (botThrowWind(b, 89)) { b._icUntil = tick + 40; }
    return;
  }
  // ---- mid-air after an intercept: keep facing them and swing when in reach (mace if we're the one above and falling) ----
  if (b._icUntil > tick && !b.onGround) {
    const mi = b.inv.findIndex(i => i && i.k === 'mace');
    const wantMace = mi >= 0 && b.y - t.y > 1.5 && b.vy < -0.1 && maceHeight(b) > 1.5;
    const slot = wantMace ? mi : b.ai.weaponSlot; if (slot >= 0 && b.sel !== slot) holdSlot(b, slot);
    aimAt(b, t.x + t.vx, t.y + 0.9, t.z + t.vz, true);
    b.in = Object.assign({}, b.in, { f: d > 0.8 ? 1 : 0 });
    const hit = pickEntity(b, 3.0);
    if (hit && hit.m === t && cooldown(b) >= 0.85 && b.swingT <= 0) { swing(b); b.swings++; attack(b, t, hit.dist); }
  }
};
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botElytra'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['botAerial', 'Bots fight in the air (elytra dogfights, wind-charge intercepts)', 'tg']); break; } } })();
