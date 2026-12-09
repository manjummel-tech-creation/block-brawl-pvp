// ===== j7-smoothmace: smooth, heavy-feeling smash; the victim gets launched =====
// User: the heavy smash "lags when hit and then jumps". That was i3's hit-stop (the whole game froze 70-170 ms),
// a springy camera slam, the attacker bouncing back up off the target's head and a rubbery squash & stretch.
// Now:
//  - no freeze, no rebound for the attacker (you land on them), gentle camera dip + short shake
//  - the person you smash FLIES UP, more the more damage it did (about 1.5 blocks for a small smash up to ~7 for a huge one),
//    pushed a little away from you; they can't hit back until they land (combo lock) and the launch never causes fall damage
//  - a new layered smash sound: deep thump, a ringing metal clang from the mace head and a dusty rumble
//  - mace head (Thor's-hammer style) drawn ~10% bigger
// The bounce mace mode (Settings) still bounces YOU up as before.
const SMOOTH = { launchMin: 0.42, launchPerHp: 0.02, launchMax: 1.2, push: 0.35 };
let _smashOn = null;                                                    // { a, t, hp0 } during a mace smash
const _heavySmashSmooth = heavySmash;
heavySmash = function (a, t, h) {
  const vy = a.vy, og = a.onGround;
  _heavySmashSmooth(a, t, h);
  HS.until = 0;                                                         // no hit-stop
  smashCam.delay = 0; smashCam.k *= 0.45;                               // softer camera
  if (a._sq) a._sq = null;                                              // no rubbery stretch on the attacker
  if (t._sq) t._sq.k *= 0.5;
  if (CFG.maceMode !== 'bounce') { a.vy = Math.min(vy, 0.05); a.onGround = og; }   // no rebound off their head
};
// replace the old smash boom (the 90-v3 'smash' sfx is muted during a smash so it isn't doubled)
smashSound = function (x, y, z, k, bounce, delaySec) {
  if (typeof tone2 !== 'function' || !player) return;
  const d = Math.hypot(player.x - x, player.y - y, player.z - z), v = clamp(1 - d / 34, 0, 1) * Math.min(1.25, 0.6 + k * 0.5);
  if (v <= 0.02) return;
  tone2('sine', 62, 28, 0.8, 1.0 * v);                                  // deep body thump
  tone2('triangle', 128, 52, 0.22, 0.45 * v);                           // punch
  noise2(0.05, 0.5 * v, 'highpass', 4200, 2600, 0.6);                   // sharp impact crack
  tone2('triangle', 930, 905, 0.55, 0.06 * v, 0.005, [['bandpass', 930, 12]]);   // metal clang of the head:
  tone2('triangle', 1412, 1390, 0.42, 0.04 * v, 0.005, [['bandpass', 1412, 14]]); //   two inharmonic partials
  tone2('sine', 2215, 2190, 0.28, 0.018 * v, 0.005);
  noise2(0.9, 0.55 * v, 'lowpass', 700, 90, 0.9);                      // ground rumble + debris
  noise2(0.35, 0.22 * v, 'bandpass', 1800, 600, 0.7, 0.06);            // gravel scatter
  if (bounce) tone2('sine', 170, 560, 0.26, 0.14 * v, 0.05);
};
const _sfxSmooth = sfx;
sfx = function (name, ...rest) { if (name === 'smash' && _smashOn) return; return _sfxSmooth(name, ...rest); };
const _attackSmooth = attack;
attack = function (a, t, reach) {
  const smash = a && a.held && a.held.k === 'mace' && !a.onGround && a.fallDistance > 1.5 && t;
  if (!smash) return _attackSmooth(a, t, reach);
  const prev = _smashOn, prevHp = t.health + t.absorption; _smashOn = { a, t, hp0: prevHp };
  let r;
  try { r = _attackSmooth(a, t, reach); } finally { _smashOn = prev; }
  if (r && !t.dead) launchVictim(a, t, prevHp - (t.health + t.absorption));
  return r;
};
function launchVictim(a, t, dmg) {
  if (dmg <= 0.5 || (t.shieldUp && typeof isBlocking === 'function' && isBlocking(t))) return;
  const up = clamp(SMOOTH.launchMin + dmg * SMOOTH.launchPerHp, SMOOTH.launchMin, SMOOTH.launchMax) * (1 - (t.kbRes || 0) * 0.5);
  const dx = t.x - a.x, dz = t.z - a.z, dd = Math.hypot(dx, dz) || 1;
  t.vy = Math.max(t.vy, up); t.onGround = false;
  t.vx += dx / dd * SMOOTH.push; t.vz += dz / dd * SMOOTH.push;
  t.comboAir = true; t.comboAirT = tick;                                // can't swing back mid-flight
  t.windSafe = true; t.windSafeT = tick;                                // the launch never causes fall damage
  if (t.stunT > tick) t.hitStun = Math.max(t.hitStun || 0, 2);
  burst(t.x, t.y + 0.4, t.z, 10, ['#ffffff', '#e8e0d0'], 2.2, 0.4, 0.06, 0, -1);
}
// aerial battles: "can't be hit high in the air" only protects you from people on the ground, not from someone
// who is up there fighting you (dogfights / intercepts)
const _hurtAirFight = hurt;
hurt = function (t, amount, src) {
  if (CFG.airImmune && t === player && src && src.att && !src.att.isPlayer && !src.att.onGround && (src.kind === 'melee') &&
      !t.onGround && Math.abs(src.att.y - t.y) < 4) {
    const keep = CFG.airImmune; CFG.airImmune = false;
    try { return _hurtAirFight(t, amount, src); } finally { CFG.airImmune = keep; }
  }
  return _hurtAirFight(t, amount, src);
};
// slightly bigger mace head: same Thor's-hammer look as g2-items, head ~10% bigger (4.6 x 2.4 -> 5.1 x 2.7 px half-sizes)
ICON.mace = pxArt(px => {
  for (let i = 0; i < 8; i++) { const x = 2 + i, y = 13 - i; px(x, y, i % 2 ? '#6b4a22' : '#4a3015'); px(x + 1, y, '#2e1c0a'); }
  px(1, 14, '#c8c8d0'); px(2, 14, '#8a8a94'); px(1, 13, '#8a8a94');
  px(0, 15, '#5a3c1a'); px(1, 15, '#5a3c1a');
  const cx = 11, cy = 4;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const a = ((x - cx) + (y - cy)) / Math.SQRT2, b = ((x - cx) - (y - cy)) / Math.SQRT2;
    if (Math.abs(a) <= 5.1 && Math.abs(b) <= 2.7) {
      const edge = Math.abs(a) > 4.3 || Math.abs(b) > 2.0;
      const rune = Math.abs(b) < 0.6 && Math.abs(a) < 2.9 && ((x + y) % 2 === 0);
      px(x, y, edge ? '#5c5c66' : rune ? '#8fd0ff' : (a < 0 ? '#e2e2ea' : '#b4b4be'));
    }
  }
});
for (const k in iconCache) if (k.startsWith('mace')) delete iconCache[k];
