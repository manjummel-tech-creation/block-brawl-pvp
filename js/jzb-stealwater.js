// ===== jzb-stealwater: bots take your water away =====
// Water is important (puts out fire, washes webs, hardens lava, breaks falls), so when a bot sees water YOU poured sitting
// in the open, within reach and with nothing in the way, it scoops it up with its empty bucket: it notices first
// (0.3-0.8 s), takes its bucket out, aims and scoops. Now it has the water and you don't. It only does this when it has an
// empty bucket, and never takes a teammate's water. Settings -> "Bots take your water" turns it off.
if (CFG.botStealWater === undefined) CFG.botStealWater = true; DEF.botStealWater = true;
const WATER_BY = new Map();                     // "x,y,z" -> the human who poured that water source
let _wsPourer = null;
const _useBucketWS = useBucket;
useBucket = function (e, ...rest) {
  if (!e || !e.isPlayer) return _useBucketWS(e, ...rest);
  const prev = _wsPourer; _wsPourer = e;
  try { return _useBucketWS(e, ...rest); } finally { _wsPourer = prev; }
};
const _placeWaterWS = placeWater;
placeWater = function (x, y, z, ...a) {
  const r = _placeWaterWS(x, y, z, ...a);
  if (r && _wsPourer && getB(x, y, z) === B.WATER) WATER_BY.set(x + ',' + y + ',' + z, _wsPourer);
  return r;
};
const _startGameWS = startGame;
startGame = function (...a) { WATER_BY.clear(); return _startGameWS(...a); };
G.startGame = startGame;
function wsClearPath(b, x, y, z) {                 // nothing solid between the bot's eyes and the water
  const ex = b.x, ey = b.y + b.eyeH, ez = b.z, tx = x + 0.5, ty = y + 0.5, tz = z + 0.5, d = Math.hypot(tx - ex, ty - ey, tz - ez), n = Math.ceil(d * 4);
  for (let i = 1; i < n; i++) { const f = i / n, cx = Math.floor(ex + (tx - ex) * f), cy = Math.floor(ey + (ty - ey) * f), cz = Math.floor(ez + (tz - ez) * f); if (cx === x && cy === y && cz === z) return true; if (isSolid(getB(cx, cy, cz))) return false; }
  return true;
}
function wsTarget(b) {
  let best = null, bd = 1e9;
  for (const [k, who] of WATER_BY) {
    const p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
    if (getB(x, y, z) !== B.WATER || !isWaterSource(x, y, z)) { WATER_BY.delete(k); continue; }
    if (who && inTeams() && who.team === b.team) continue;
    const d = Math.hypot(x + 0.5 - b.x, y + 0.5 - (b.y + b.eyeH), z + 0.5 - b.z);
    if (d > 4.3 || d >= bd || !wsClearPath(b, x, y, z)) continue;
    best = { x, y, z, k }; bd = d;
  }
  return best;
}
const _botTickWS = botTick;
botTick = function (b) {
  if (!b || b.isPlayer || b.dead || !CFG.botStealWater || !game || game.mafia || game.countdown > 0 || !WATER_BY.size || b.using || b.stunT > tick) { if (b) b._ws = null; return _botTickWS(b); }
  const empty = slotWhere(b, it => it.k === 'bucket' && !it.full);
  if (empty < 0) { b._ws = null; return _botTickWS(b); }
  let S = b._ws;
  if (S && (getB(S.x, S.y, S.z) !== B.WATER || !isWaterSource(S.x, S.y, S.z) || tick > S.give)) S = b._ws = null;
  if (!S) {
    if (tick % 4 !== (b.id || 0) % 4) return _botTickWS(b);
    const t = wsTarget(b); if (!t) return _botTickWS(b);
    S = b._ws = Object.assign(t, { seen: tick, react: 6 + ((Math.random() * 11) | 0), give: tick + 60 });
  }
  if (tick - S.seen < S.react) return _botTickWS(b);                          // hasn't noticed yet
  if (Math.hypot(S.x + 0.5 - b.x, S.z + 0.5 - b.z) > 4.6 || !wsClearPath(b, S.x, S.y, S.z)) { b._ws = null; return _botTickWS(b); }
  if (b.shieldUp && typeof lowerShield === 'function') lowerShield(b);
  if (b.sel !== empty) { holdSlot(b, empty); S.held = tick; }                // bucket out first
  lookAt(b, S.x + 0.5, S.y + 0.4, S.z + 0.5, 60);
  if (tick - (S.held || 0) < 3) return;
  if (pickupWater(S.x, S.y, S.z)) { b.inv[empty].full = true; setHeldVisual(b); swing(b); WATER_BY.delete(S.k); b._ws = null; }
};
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botLavaReact'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['botStealWater', 'Bots take your water (scoop up water you left in the open)', 'tg']); return; } } })();
buildMenu();
