// ===== jy-bucketcd: a slight cooldown on YOUR water bucket =====
// After you pour or pick up water, the bucket can't be used again for 0.15 s (3 ticks), so instant pour -> pickup -> pour
// spam is a touch slower. Bots are unchanged. A click during the cooldown is remembered and goes through when it ends.
const BUCKET_CD = 3;
const _useBucketCD = useBucket;
useBucket = function (e, ...rest) {
  if (!e || !e.isPlayer || !game) return _useBucketCD(e, ...rest);
  if (tick < (e._bkCD || 0)) { e._bkQueued = true; return false; }
  e._bkQueued = false;
  const r = _useBucketCD(e, ...rest);
  if (r) e._bkCD = tick + BUCKET_CD;
  return r;
};
const _playerControlBkCD = playerControl;
playerControl = function (p) {
  _playerControlBkCD(p);
  if (p && p._bkQueued && tick >= (p._bkCD || 0)) { p._bkQueued = false; if (p.held && (p.held.k === 'bucket' || p.held.k === 'lavaBucket')) useBucket(p); }
};
