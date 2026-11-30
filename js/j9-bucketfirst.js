// ===== j9-bucketfirst: bots take the bucket out BEFORE they use it =====
// Before, a bot poured / scooped water (and lava) with whatever it was holding (sword in hand, water appears) and
// only switched to the bucket in the same tick, so you never saw it coming.
// Now a bot first switches to the right bucket, holds it for a moment (BKF.ready ticks), and only then pours or
// scoops. While it's getting the bucket out it doesn't switch away to its sword (gapples still allowed).
// A bot falling toward the ground with a full water bucket pulls it out early, so the water clutch still works.
const BKF = { ready: 3, lock: 10, after: 4 };
let _bkfBot = null;
const _botTickBkf = botTick;
botTick = function (b) {
  const prev = _bkfBot; _bkfBot = b;
  try {
    if (b && !b.dead && !b.isPlayer && !b.onGround && b.vy < -0.3 && b.fallDistance > 1.2 && !b._macePh && !b.gliding && b.y - groundBelowY(b) > 2.5) {
      const full = slotWhere(b, it => it.k === 'bucket' && it.full);
      if (full >= 0 && groundBelowY(b) > b.y - 12) bkfHold(b, full);          // water clutch: get the bucket ready on the way down
    }
    return _botTickBkf(b);
  } finally {
    _bkfBot = prev;
    const P = b && b._bkfPend;                                                // a scoop was refused this tick: keep it on the to-do list
    if (P) { b._bkfPend = null; if (b.ai && b.ai.x && !b.ai.x.water && !b.dead) b.ai.x.water = { x: P.x, y: P.y, z: P.z, at: tick + 1 }; }
  }
};
function bkfHold(b, slot) {
  if (!b._bkf || b._bkf.slot !== slot || b.sel !== slot) { b._bkf = null; holdSlot(b, slot); b._bkf = { slot, since: b.sel === slot ? tick : 1e9 }; }
  b._bkf.until = tick + BKF.lock;
}
// true = the bot has had this bucket in its hand long enough
function bkfReady(b, want) {
  const slot = slotWhere(b, want);
  if (slot < 0) return true;                                                   // no such bucket: let the caller decide (it'll fail anyway)
  if (b.sel === slot && b._bkf && b._bkf.slot === slot && tick - b._bkf.since >= BKF.ready) return true;
  bkfHold(b, slot);
  return false;
}
const _holdSlotBkf = holdSlot;
holdSlot = function (b, i) {
  const L = b && b._bkf;
  if (L && L.until > tick && i !== L.slot && b.inv[i] && b.inv[i].k !== 'gapple' && b.inv[i].k !== 'bucket' && b.inv[i].k !== 'lavaBucket') return;
  if (L && i !== L.slot) b._bkf = null;
  return _holdSlotBkf(b, i);
};
// the main bot AI snaps back to its weapon through Mob.select every tick: same lock there
const _selectBkf = Mob.prototype.select;
Mob.prototype.select = function (i) {
  const L = this._bkf;
  if (L && !this.isPlayer && L.until > tick && i !== L.slot && this.inv[i] && !['gapple', 'bucket', 'lavaBucket'].includes(this.inv[i].k)) return;
  if (L && i !== L.slot) this._bkf = null;
  return _selectBkf.call(this, i);
};
const bkfDone = b => { if (b._bkf) b._bkf.until = tick + BKF.after; };
const isFullWater = it => it.k === 'bucket' && it.full, isEmptyBkt = it => it.k === 'bucket' && !it.full;
const _placeWaterBkf = placeWater;
placeWater = function (x, y, z) {
  const b = _bkfBot;
  if (!b || b.isPlayer || !b.inv || (tick < (b._waterSpamCD || 0))) return _placeWaterBkf(x, y, z);
  if (!bkfReady(b, isFullWater)) return false;
  const r = _placeWaterBkf(x, y, z); if (r) bkfDone(b); return r;
};
const _pickupWaterBkf = pickupWater;
pickupWater = function (x, y, z) {
  const b = _bkfBot;
  if (!b || b.isPlayer || !b.inv) return _pickupWaterBkf(x, y, z);
  if (!isWaterSource(x, y, z)) return _pickupWaterBkf(x, y, z);
  if (!bkfReady(b, isEmptyBkt)) { b._bkfPend = { x, y, z }; return false; }
  const r = _pickupWaterBkf(x, y, z);
  if (r) { const e = slotWhere(b, isEmptyBkt); if (e >= 0) holdSlot(b, e); bkfDone(b); }
  return r;
};
const _placeLavaBkf = placeLava;
placeLava = function (x, y, z, owner) {
  const b = _bkfBot;
  if (!b || b.isPlayer || !b.inv) return _placeLavaBkf(x, y, z, owner);
  if (!bkfReady(b, it => it.k === 'lavaBucket')) return false;
  const r = _placeLavaBkf(x, y, z, owner); if (r) bkfDone(b); return r;
};
const _pickupLavaBkf = pickupLava;
pickupLava = function (x, y, z) {
  const b = _bkfBot;
  if (!b || b.isPlayer || !b.inv || !isLavaSource(x, y, z)) return _pickupLavaBkf(x, y, z);
  if (!bkfReady(b, isEmptyBkt)) return false;                                 // X.lava stays set, so it tries again next tick
  const r = _pickupLavaBkf(x, y, z); if (r) bkfDone(b); return r;
};
// the lava pour on a target is a rare random roll (i3): once the bot has the lava bucket out, it finishes the pour
// itself if the target is still standing on that spot
const _placeLavaBkf2 = placeLava;
placeLava = function (x, y, z, owner) {
  const b = _bkfBot, r = _placeLavaBkf2(x, y, z, owner);
  if (!r && b && b._bkf && b.inv[b._bkf.slot] && b.inv[b._bkf.slot].k === 'lavaBucket') b._bkfLava = { x, y, z, until: tick + BKF.lock };
  return r;
};
const _botTickBkfLava = botTick;
botTick = function (b) {
  const r = _botTickBkfLava(b);
  const L = b && b._bkfLava;
  if (!L || b.dead || !b.ai || !b.ai.x) return r;
  if (tick > L.until || b.ai.x.lava) { b._bkfLava = null; return r; }
  const t = b.ai.t, ls = slotWhere(b, it => it.k === 'lavaBucket');
  if (ls < 0 || !t || t.dead || Math.hypot(t.x - (L.x + 0.5), t.z - (L.z + 0.5)) > 1 || Math.abs(t.y - L.y) > 1.5) { b._bkfLava = null; return r; }
  if (b.sel !== ls || !b._bkf || tick - b._bkf.since < BKF.ready) return r;
  const prev = _bkfBot; _bkfBot = b;
  try {
    lookAt(b, L.x + 0.5, L.y, L.z + 0.5, 180);
    if (_placeLavaBkf(L.x, L.y, L.z, b)) {
      b._bkfLava = null; b.inv[ls].k = 'bucket'; b.inv[ls].full = false; setHeldVisual(b); swing(b);
      b.ai.x.lava = { x: L.x, y: L.y, z: L.z, at: tick + 50 }; b.lavaCD = tick + 200 + ((Math.random() * 120) | 0);
    }
  } finally { _bkfBot = prev; }
  return r;
};
// ---- water clutch that works ----
// Landing damage only looked at "were you in water LAST tick", so falling fast you went through the poured water and hit
// the floor in the same tick and still took the damage (bots AND you). Like vanilla, landing in water now counts.
const _hurtClutch = hurt;
hurt = function (t, amount, src) {
  if (src && src.kind === 'fall' && t) {
    const bx = t.box ? t.box() : [t.x - 0.3, t.y, t.z - 0.3, t.x + 0.3, t.y + 1.8, t.z + 0.3], fy = Math.floor(t.y + 0.01);
    for (let x = Math.floor(bx[0] + 0.001); x <= Math.floor(bx[3] - 0.001); x++) for (let z = Math.floor(bx[2] + 0.001); z <= Math.floor(bx[5] - 0.001); z++)
      if (getB(x, fy, z) === B.WATER || getB(x, fy + 1, z) === B.WATER) { t.fallDistance = 0; return false; }
  }
  return _hurtClutch(t, amount, src);
};
// bots pour when they'll hit the ground within the next 2 ticks (before: only in a narrow height window they often skipped)
const _botTickClutch = botTick;
botTick = function (b) {
  const r = _botTickClutch(b);
  if (!b || b.dead || b.isPlayer || !b.ai || b.onGround || b.inWater || b.gliding || b._macePh || b.vy > -0.5 || b.fallDistance < 3) return r;
  if (!CFG.bucket && CFG.bucket !== undefined) return r;
  const full = slotWhere(b, isFullWater); if (full < 0) return r;
  const gy = groundBelowY(b), v1 = (b.vy - 0.08) * 0.98, v2 = (v1 - 0.08) * 0.98;
  if (b.y + v1 + v2 > gy + 0.2 || b.y - gy > 5) return r;                     // not about to land yet / out of reach
  if (b.fallDistance + (b.y - gy) <= 3.5) return r;                           // wouldn't hurt anyway
  const n = b.y + v1 > gy + 0.2 ? 2 : 1;                                       // where it'll actually come down (it drifts sideways)
  const fx = Math.floor(b.x + b.vx * n), fz = Math.floor(b.z + b.vz * n), c = getB(fx, gy, fz);
  if (!isSolid(getB(fx, gy - 1, fz))) return r;
  if (c !== 0 && c !== B.WEB) return r;
  const prev = _bkfBot; _bkfBot = b;
  try {
    b.pitch = 90;
    const cd = b._waterSpamCD; b._waterSpamCD = 0;                            // the shared pour cooldown never blocks a clutch
    const ok = placeWater(fx, gy, fz); if (!ok || cd > tick) b._waterSpamCD = Math.max(cd || 0, b._waterSpamCD || 0);
    if (ok) {
      b.inv[full].full = false; setHeldVisual(b); swing(b); b.in = { f: 0, s: 0, jump: false };
      if (b.ai.x) b.ai.x.water = { x: fx, y: gy, z: fz, at: tick + 12 };
    }
  } finally { _bkfBot = prev; }
  return r;
};
