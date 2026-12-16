// ================= POLISH: armour pieces · calm bot looks · pearl+wind arc · self-webs · air control · real fleeing =================
// 1) Armour covers the bot's whole body (helmet incl. forehead, chest, arms, legs down to the boots); only the face is left open. No purple "enchant glow".
// 2) Bot auras (big glowing sprite, ground ring, rising sparks) are gone. The bot's skill is shown quietly as the colour of its name tag.
// 3) Pearl grab: a wind charge that passes near a flying pearl bursts on it and kicks it up ~10 blocks; the pearl teleports you at the top, mid-air.
// 4) Bots that are getting hit and are low can web themselves in (feet + head) so they can't be hit, and heal inside.
// 5) In the air you steer a lot less (everyone), so you can't air-strafe onto an enemy.
// 6) Fleeing bots pick a real destination far away and run to it (no more circling), and they only throw up a wall behind them after a
//    longer run and only rarely - never the instant you chase them.
// 7) Bots don't web you when you're standing on a tree (logs / leaves).
if (CFG.botSelfWeb === undefined) CFG.botSelfWeb = true; DEF.botSelfWeb = true;
if (CFG.botTagTier === undefined) CFG.botTagTier = true; DEF.botTagTier = true;
CFG.botAura = false; DEF.botAura = false;

// ---------- 1) armour: covers the whole body, only the face is left open ----------
const _makeModelPieces = makeModel;
makeModel = function (e) {
  _makeModelPieces(e);
  const am = e.armorMat, P = e.parts; if (!am || !P) return;
  am.emissive.setHex(0);
  const brow = bx(9, 2.6, 0.6, am); brow.position.set(0, 7.5 * PX, 4.6 * PX); P.head.add(brow);      // the helmet's front covers the forehead: only the face shows
  P.root.traverse(o => {
    if (!o.isMesh || o.material !== am) return;
    const par = o.parent;
    if ((par === P.legR || par === P.legL) && o.position.y > -7 * PX) { o.scale.y = 1.1; o.position.y = -3.7 * PX; }   // leggings run right down to the boots
  });
};
const _updateModelsPieces = updateModels;
updateModels = function (alpha) {
  _updateModelsPieces(alpha);
  for (const m of mobs) if (m.armorMat && m.armorMat.emissive && m.armorMat.emissive.getHex() === 0x2a1040) m.armorMat.emissive.setHex(0);
  for (const m of mobs) if (m._aura) m._aura.s.visible = m._aura.ring.visible = false;
};

// ---------- 2) quiet skill colour on the name tag instead of an aura ----------
const _drawTagTier = drawTag;
drawTag = function (e) {
  const had = e.teamCol;
  if (CFG.botTagTier && !e.isPlayer && !had && typeof botAuraTier === 'function') e.teamCol = botAuraTier(e)[1];
  try { _drawTagTier(e); } finally { e.teamCol = had; }
};
(function () {
  for (const sec of MENU) {
    const i = sec.rows.findIndex(x => x[0] === 'botAura');
    if (i >= 0) { sec.rows.splice(i, 1, ['botTagTier', 'Bot skill colour on name tags (white = beginner ... red = elite)', 'tg'], ['botSelfWeb', 'Bots web themselves in to stop taking damage', 'tg']); break; }
  }
})();
buildMenu();

// ---------- 3) wind charge + pearl: the PEARL GRAB is easy ----------
// A wind charge that flies within ~1.4 blocks of a flying pearl bursts on it (the pearl isn't a solid thing, so before it only worked if the
// burst happened to be right beside it). The burst kicks the pearl up (moderately: ~10 blocks, not 25), and the pearl teleports you at the top
// of its climb, mid-air - so you're high up and falling for a mace smash.
const PEARL_WIND_KICK = 0.6, PEARL_HIT_R = 1.4;
const _windBurstPF = windBurst;
windBurst = function (x, y, z, owner) {
  const pre = new Map(); for (const q of PEARLS) pre.set(q, [q.vx, q.vy, q.vz]);
  _windBurstPF(x, y, z, owner);
  for (const q of PEARLS) {
    const v = pre.get(q); if (!v) continue;
    const dx = q.vx - v[0], dy = q.vy - v[1], dz = q.vz - v[2]; if (!dx && !dy && !dz) continue;
    q.vx = v[0] + dx * PEARL_WIND_KICK; q.vy = v[1] + dy * PEARL_WIND_KICK; q.vz = v[2] + dz * PEARL_WIND_KICK;
  }
};
function segDist(ax, ay, az, bx, by, bz, px, py, pz) {
  const vx = bx - ax, vy = by - ay, vz = bz - az, l2 = vx * vx + vy * vy + vz * vz || 1e-6;
  const t = clamp(((px - ax) * vx + (py - ay) * vy + (pz - az) * vz) / l2, 0, 1);
  return Math.hypot(ax + vx * t - px, ay + vy * t - py, az + vz * t - pz);
}
const _tickWindPF = tickWind;
tickWind = function () {
  for (const w of windProj) {
    if (w.dead) continue;
    for (const q of PEARLS) {
      const near = Math.min(segDist(w.x, w.y, w.z, w.x + w.vx, w.y + w.vy, w.z + w.vz, q.x, q.y, q.z), segDist(w.x, w.y, w.z, w.x + w.vx, w.y + w.vy, w.z + w.vz, q.x + q.vx, q.y + q.vy, q.z + q.vz));
      if (near <= PEARL_HIT_R) { windBurst(q.x, q.y, q.z, w.owner); w.dead = true; break; }
    }
  }
  return _tickWindPF();
};

// ---------- 5) less steering in the air ----------
const AIR_STEER = 0.4;
const _travelAir = travel;
travel = function (e, strafe, forward) {
  if (!e.onGround && !e.inWater && !e.gliding) { strafe *= AIR_STEER; forward *= AIR_STEER; }
  return _travelAir(e, strafe, forward);
};

// ---------- 7) no webs on someone standing on a tree ----------
function onTreeCell(x, y, z) {
  for (let k = 1; k <= 4; k++) { const id = getB(x, y - k, z); if (id === B.LEAVES || id === B.LOG) return true; if (isSolid(id)) return false; }
  return false;
}
const _botPlaceTree = botPlace;
botPlace = function (b, x, y, z, web) {
  if (web && onTreeCell(x, y, z)) return false;
  return _botPlaceTree(b, x, y, z, web);
};

// ---------- 6) real fleeing: pick a far destination and run there ----------
function fleePathLen(b, ang, maxL) {                          // how far can we run along this direction (ground under us, head room)
  let ok = 0;
  for (let L = 2; L <= maxL; L += 2) {
    const x = b.x - Math.sin(ang) * L, z = b.z + Math.cos(ang) * L;
    if (!hasGroundBelow(x, b.y, z, 3) || isSolid(getB(x, b.y + 0.5, z)) || isSolid(getB(x, b.y + 1.5, z))) break;
    ok = L;
  }
  return ok;
}
doFlee = function (b, t, X) {
  X.fleeT = (X.fleeT || 0) + 1;
  const T2 = BOT_TYPES[b.type];
  if (!X.hitRun && (b.health + b.absorption >= 15 || X.fleeT > 200)) { X.fleeT = 0; X.planT = 0; X.plan = 'fight'; X.fgoal = null; return false; }
  const dx = b.x - t.x, dz = b.z - t.z, d = Math.hypot(dx, dz) || 1;
  let G = X.fgoal;
  if (!G || X.fleeT === 1 || Math.hypot(G.x - b.x, G.z - b.z) < 2.5 || tick > G.until) {
    const away = Math.atan2(-dx, dz);                           // yaw (rad) that points straight away from the chaser
    let best = null, bs = -1e9;
    for (const off of [0, 25, -25, 50, -50, 75, -75, 105, -105]) {
      const a = away + off * DEG, L = fleePathLen(b, a, 24);
      if (L < 6) continue;
      const ex = b.x - Math.sin(a) * L, ez = b.z + Math.cos(a) * L;
      let sc = L * 1.2 + Math.hypot(ex - t.x, ez - t.z) * 1.5 - Math.abs(off) * 0.12;
      if (G && Math.sign(off) === G.side && off) sc += 3;      // keep going the way we were turning: no zig-zag / circling
      if (sc > bs) { bs = sc; best = { x: ex, z: ez, side: Math.sign(off), until: tick + 70 + ((Math.random() * 40) | 0) }; }
    }
    if (!best) { X.fgoal = null; X.plan = 'fight'; X.planT = 0; return false; }   // cornered: stop running and fight
    X.fgoal = G = best;
  }
  const ang = Math.atan2(-(G.x - b.x), G.z - b.z) / DEG;
  if (b.using && b.using !== 'eat') { b.using = null; b.useT = 0; }
  b.yaw += clamp(wrapDeg(ang - b.yaw), -28, 28); b.pitch = lerp(b.pitch, 0, 0.2);
  // a wall behind us only after a real run, and rarely
  X.wallCD = (X.wallCD || 0) - 1;
  if (T2.build && CFG.botBuild && d < 3 && X.fleeT > 70 && X.wallCD <= 0 && Math.random() < 0.03) {
    const wx = Math.floor(b.x - Math.sin(ang * DEG) * -1.2 + 0), wz = Math.floor(b.z + Math.cos(ang * DEG) * -1.2), wy = ffloor(b.y);
    if (botPlace(b, wx, wy, wz)) { botPlace(b, wx, wy + 1, wz); X.wallCD = 300; }
  } else if (X.wallCD < 5 && X.fleeT <= 70) X.wallCD = 60;
  if (T2.webs && d < 3 && X.webCD <= 0 && t.onGround && botPlace(b, Math.floor(t.x), ffloor(t.y), Math.floor(t.z), true)) X.webCD = 120;
  setIn(b, 1, 0, (b.hc && b.onGround) || (b.onGround && Math.random() < 0.03), true);
  return true;
};

// ---------- 4) bots web themselves in when low and getting hit ----------
const _botTickSelfWeb = botTick;
botTick = function (b) {
  _botTickSelfWeb(b);
  if (!CFG.botSelfWeb || b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client || game.prep) return;
  if (b.inWeb || b.inWater || b.gliding || !b.onGround || tick < (b._swCD || 0) || (b.stunT || 0) > tick) return;
  const hp = b.health + b.absorption, a = b.lastAttacker;
  if (hp >= 9 || !a || a.dead || tick - b.lastAttackT > 25 || Math.hypot(a.x - b.x, a.z - b.z) > 5 || a.team === b.team) { b._swAt = 0; return; }
  const slot = slotWhere(b, it => it.k === 'block' && it.id === B.WEB && it.n > 0);
  if (slot < 0) return;
  if (!b._swAt) { b._swAt = tick + 3 + ((Math.random() * 8) | 0); b._swGo = Math.random() < 0.3 + 0.5 * (b.skill || 0.5); if (!b._swGo) b._swCD = tick + 200; return; }
  if (tick < b._swAt || !b._swGo) return;
  b._swAt = 0;
  const x = Math.floor(b.x), y = ffloor(b.y), z = Math.floor(b.z), it = b.inv[slot];
  if (getB(x, y, z) !== 0 || getB(x, y + 1, z) !== 0) { b._swCD = tick + 100; return; }
  setB(x, y, z, B.WEB); setB(x, y + 1, z, B.WEB); it.n = Math.max(0, it.n - 2);
  swing(b); sfx('place', x + 0.5, y + 0.5, z + 0.5); b._swCD = tick + 500;
  b.vx = b.vz = 0; b.inWeb = true;
};
