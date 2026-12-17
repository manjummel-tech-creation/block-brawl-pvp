// ===== jzzv-awareness: bots don't know exactly where you are all the time =====
// A bot only knows your position while it can SEE you (line of sight, in front of it, within ~50 blocks) or HEAR you (close by while you sprint/fight).
// Once it loses you (you pearl away, duck behind a wall, break line of sight) it goes to where it last saw you, then sweeps around that area for a few seconds.
// After you teleport every bot needs a moment to re-acquire you. Implementation: while a bot is "blind", its brain is run with your position swapped for what it last knew (restored right after).
// Bot attacks against that fake position can't hurt the real you. Setting: CFG.botSearch (default on).
if (CFG.botSearch === undefined) CFG.botSearch = true; DEF.botSearch = true;
const BS = { sw: false, lastPos: null, tele: -999 };
function bsSees(b) {
  const ex = b.x, ey = b.y + b.eyeH, ez = b.z, px = player.x, py = player.y + 1.0, pz = player.z;
  const dx = px - ex, dy = py - ey, dz = pz - ez, d = Math.hypot(dx, dy, dz); if (d > 50) return false;
  const hd = Math.hypot(dx, dz) || 1, fx = -Math.sin(b.yaw * DEG), fz = Math.cos(b.yaw * DEG);
  if (d > 7 && (dx * fx + dz * fz) / hd < -0.25) return false;                       // behind its back
  const hit = rayBlocks(ex, ey, ez, dx / d, dy / d, dz / d, d);
  return !hit || hit.dist >= d - 0.6 || hit.id === B.WEB || BL[hit.id] && !BL[hit.id].opaque;
}
function bsFloor(x, z, y0) { for (let y = Math.floor(y0) + 3; y > y0 - 8; y--) if (isSolid(getB(Math.floor(x), y - 1, Math.floor(z))) && !isSolid(getB(Math.floor(x), y, Math.floor(z)))) return y; return null; }
const _botTickAware = botTick;
botTick = function (b) {
  if (!CFG.botSearch || b.isPlayer || !b.ai || !game || game.over || game.client || !player || player.dead || BS.sw || (typeof CUT !== 'undefined' && CUT.on)) return _botTickAware(b);
  if (b.team && player.team && b.team === player.team) return _botTickAware(b);       // allies know where you are
  let s = b._bs;
  if (!s) s = b._bs = { x: player.x, y: player.y, z: player.z, vis: 99, lost: 0, next: 0 };
  // refresh sight every 3 ticks (staggered)
  if (((tick + (b.id | 0)) % 3) === 0) {
    const sees = bsSees(b);
    const dist = Math.hypot(player.x - b.x, player.z - b.z), loud = dist < 7 || (dist < 14 && (player.sprinting || player.swingT > 0));
    if (sees && tick - BS.tele > 14) { s.vis += 3; } else s.vis = 0;
    const react = 4 + (1 - (b.skill || 0.5)) * 12;
    if (s.vis >= react) { s.x = player.x; s.y = player.y; s.z = player.z; s.lost = 0; s.seenT = tick; }
    else if (loud && tick - BS.tele > 14 && Math.random() < 0.5) { s.x = player.x + (Math.random() - 0.5) * 5; s.z = player.z + (Math.random() - 0.5) * 5; s.y = player.y; s.heard = tick; }
  }
  const knows = s.vis >= 4 + (1 - (b.skill || 0.5)) * 12;
  if (knows) return _botTickAware(b);
  // blind: it only has its last-known position. When it gets there and finds nothing, it sweeps to a nearby spot.
  s.lost++;
  const d = Math.hypot(s.x - b.x, s.z - b.z);
  if ((d < 2.6 && Math.abs(s.y - b.y) < 3 && tick >= s.next) || s.lost % 160 === 159) {
    s.next = tick + 45;
    for (let k = 0; k < 6; k++) { const nx = s.x + (Math.random() - 0.5) * 18, nz = s.z + (Math.random() - 0.5) * 18, fy = bsFloor(nx, nz, s.y); if (fy !== null) { s.x = nx; s.z = nz; s.y = fy; break; } }
  }
  const sv = [player.x, player.y, player.z, player.vx, player.vy, player.vz, player.onGround, player.sprinting];
  player.x = s.x; player.y = s.y; player.z = s.z; player.vx = player.vz = 0; player.vy = 0; player.sprinting = false;
  BS.sw = true;
  try { _botTickAware(b); } finally { BS.sw = false; [player.x, player.y, player.z, player.vx, player.vy, player.vz, player.onGround, player.sprinting] = sv; }
};
// while a bot is hunting a ghost, its swings and shots at "you" can't land on the real you
const _attackAware = attack;
attack = function (a, t, r) { if (BS.sw && t === player) return false; return _attackAware(a, t, r); };
const _dealDamageAware = dealDamage;
dealDamage = function (t, amt, src) {
  if (BS.sw && t === player) return 0;
  if (CFG.botSearch && t && !t.isPlayer && t._bs && src && src.att === player) { t._bs.vis = 99; t._bs.x = player.x; t._bs.y = player.y; t._bs.z = player.z; t._bs.lost = 0; }   // you hit it: it knows
  return _dealDamageAware(t, amt, src);
};
// teleports (pearls, respawn, dungeon moves) break every bot's tracking for a moment
const _gameTickAware = gameTick;
gameTick = function () {
  const t0 = tick;
  if (player && !player.dead && BS.lastPos && Math.hypot(player.x - BS.lastPos[0], player.z - BS.lastPos[1]) > 9 && Math.abs(tick - BS.lastPos[2]) < 3) { BS.tele = tick; for (const m of mobs) if (m._bs) m._bs.vis = 0; }
  _gameTickAware();
  if (player) BS.lastPos = [player.x, player.z, tick];
};
const _startGameAware = startGame;
startGame = function (...a) { BS.tele = -999; BS.lastPos = null; BS.sw = false; return _startGameAware(...a); };
G.startGame = startGame;
(function () {
  const rows = MENU[2].rows, i = rows.findIndex(x => x[0] === 'botMace');
  if (!rows.some(x => x[0] === 'botSearch')) rows.splice(i + 1, 0, ['botSearch', "Bots don't always know where you are (they must see/hear you, then search after a pearl)", 'tg']);
})();
buildMenu();
