// ===== jg-teamcmd: far-apart team bases, pick your moment, and give your team orders =====
// Team fight only (not Mafia / online):
// - The two teams start FAR apart, at opposite corners of the map (each team grouped at its own base), and respawn there.
// - About a third of the enemy team patrols a loop out from their base toward the middle at walking pace, stopping to look
//   around at each point. A patrol that sees one of you (16 blocks, line of sight) fights and the whole enemy team comes.
// - When they do come they don't come as one blob: about a quarter stay home to guard the base, the rest split into two
//   squads that swing round different sides of the map, the second one a few seconds later.
// - Nobody rushes at the start. The enemy team holds its base until someone from your team comes close (about 22 blocks),
//   somebody hits one of them, or 90 s pass, so you can get ready and jump them when you want.
// - Your teammates follow you by default and fight anything that comes near you.
// - Orders: press + (the =/+ key, changeable in Controls) to open the order menu, then a number (your hotbar doesn't change):
//     1  Follow me      stick with you, fight whatever comes close to you
//     2  Attack         go fight; if your crosshair is on an enemy (any distance) everyone focuses THAT enemy
//     3  Hold here      guard the spot you're standing on
//     4  Help me        everyone goes for whoever is near / hitting you
//     5  Regroup        fall back to base (only fight what's in the way)
//   The menu closes after 4 s, on + again, or Esc.
//   The current order is shown at the top of the screen and a teammate answers in the chat.
const TCMD = { holdR: 13, followR: 10, wakeR: 22, wakeAfter: 1800, near: 5, patrolSee: 16, patrolWait: 50 };
const TC_ORDERS = { follow: 'FOLLOW ME', attack: 'ATTACK', hold: 'HOLD HERE', help: 'HELP ME', regroup: 'REGROUP' };
const TC_REPLY = { follow: ['right behind you', 'with you', 'on you'], attack: ['going in!', 'let\'s go', 'sending it'],
  hold: ['holding', 'got this spot', 'guarding'], help: ['coming!', 'on my way', 'I got you'], regroup: ['falling back', 'back to base', 'regrouping'] };
// orders go through a menu so a stray key never sends one: press + (the =/+ key) to open it, then 1-5
KB_ACTIONS.push(['cmdMenu', 'Team orders menu (then 1-5)', 'Equal']); KB_DEF.cmdMenu = 'Equal'; if (!KB.cmdMenu) KB.cmdMenu = 'Equal';
for (const a of ['cmdFollow', 'cmdAttack', 'cmdHold', 'cmdHelp', 'cmdRegroup']) delete KB[a];      // the old one-key orders
const TC_MENU = ['follow', 'attack', 'hold', 'help', 'regroup'];
let tcMenuT = 0;                                                                                   // performance.now() when opened, 0 = closed
let TEAMCMD = null;                         // { bases: {red, blue}, ord: 'follow', focus, anchor:[x,z], t0, enemyAwake, hintT, ordT }
const tcOn = () => TEAMCMD && game && !game.mafia && CFG.mode === 'teams' && player && !(typeof NET !== 'undefined' && NET.role === 'client');

// ---------- bases far apart ----------
function tcFindSpot(px, pz, maxY) {
  for (let r = 0; r <= 20; r++) for (let k = 0; k < Math.max(1, r * 6); k++) {
    const a = k / Math.max(1, r * 6) * Math.PI * 2, x = Math.floor(px + Math.cos(a) * r), z = Math.floor(pz + Math.sin(a) * r);
    if (x < 2 || z < 2 || x >= WX - 2 || z >= WZ - 2) continue;
    for (let y = Math.min(maxY, WY - 3); y > -YOFF + 1; y--) {
      const id = getB(x, y - 1, z);
      if (id && id !== 255 && isSolid(id)) { if ((typeof standable === 'function' ? standable(x, y, z) : (!isSolid(getB(x, y, z)) && !isSolid(getB(x, y + 1, z)))) && tcOpenGround(x, y, z, maxY)) return [x + 0.5, y + 0.01, z + 0.5]; break; }
    }
  }
  return null;
}
// no ravines, pits, holes or ledges: the ground around (2-4 blocks out) must be about the same height, no lava / water close by,
// and on open maps nothing solid overhead (not inside a cave or under an overhang)
let tcLoose = false;
function tcOpenGround(x, y, z, maxY) {
  if (tcLoose) return true;
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = -2; dy <= 1; dy++) {
    const id = getB(x + dx, y + dy, z + dz); if (id === B.WATER || (B.LAVA && id === B.LAVA)) return false;
  }
  let walls = 0, drops = 0;
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2;
    for (const r of [2, 4]) {
      const xx = Math.floor(x + 0.5 + Math.cos(a) * r), zz = Math.floor(z + 0.5 + Math.sin(a) * r);
      let gy = null; for (let yy = Math.min(maxY, y + 8); yy > y - 8; yy--) { const id = getB(xx, yy - 1, zz); if (id && id !== 255 && isSolid(id) && id !== B.LEAVES && id !== B.LOG) { gy = yy; break; } }
      if (gy === null || gy < y - 2) drops++;
      else if (gy > y + 2) walls++;
    }
  }
  if (walls > 4 || drops > 4) return false;
  if (maxY >= WY - 3) for (let yy = y + 2; yy < WY - 1; yy++) { const id = getB(x, yy, z); if (id && id !== 255 && isSolid(id) && id !== B.LEAVES && id !== B.LOG) return false; }
  return true;
}
let tcMaxY = 99;
function tcBases() {
  const s0 = spawns[0];
  let roof = false; for (let y = Math.floor(s0[1]) + 3; y < Math.min(WY, s0[1] + 14); y++) if (isSolid(getB(Math.floor(s0[0]), y, Math.floor(s0[2])))) { roof = true; break; }
  const maxY = roof ? Math.floor(s0[1]) + 4 : WY - 3; tcMaxY = maxY;
  const cx = WX / 2, cz = WZ / 2, half = Math.min(WX, WZ) / 2;
  const D = Math.min(Math.max(half - 4.5, 8), 75) / Math.SQRT2;                // along a diagonal: as far apart as the map allows
  const a = Math.random() < 0.5 ? 1 : -1;
  for (const loose of [false, true]) {
    tcLoose = loose;
    for (let shrink = 1; shrink > 0.3; shrink -= 0.15) {
      const r = tcFindSpot(cx - D * shrink, cz - a * D * shrink, maxY), b = tcFindSpot(cx + D * shrink, cz + a * D * shrink, maxY);
      if (r && b && Math.hypot(r[0] - b[0], r[2] - b[2]) > 18) { tcLoose = false; return { red: r, blue: b }; }
    }
  }
  tcLoose = false;
  return null;
}
function tcPlace(m, base, k) {
  for (let tries = 0; tries < 14; tries++) {
    const p = typeof teamGroupSpot === 'function' ? teamGroupSpot(base, k + tries) : base;
    if ((typeof teamSpotOK !== 'function' || teamSpotOK(p)) && tcOpenGround(Math.floor(p[0]), Math.floor(p[1] + 0.01), Math.floor(p[2]), tcMaxY)) { spawnPoint(m, p); if (Math.abs(m.y - base[1]) < 2.5) return; }
  }
  spawnPoint(m, base);
}
const _startGameTC = startGame;
startGame = function (...a) {
  const r = _startGameTC(...a);
  TEAMCMD = null;
  if (!game || game.mafia || CFG.mode !== 'teams' || CFG.map === 'bridges' || !player || !spawns || !spawns.length || (typeof NET !== 'undefined' && NET.role === 'client')) return r;
  const bases = tcBases(); if (!bases) return r;
  TEAMCMD = { bases, ord: 'follow', focus: null, anchor: null, t0: tick, enemyAwake: false, hintT: performance.now(), ordT: performance.now() };
  // patrols: about a third of the enemy team (at least one if they have 2+) walks a loop out from their base toward the middle
  for (const m of mobs) { m._patrol = null; m._wave = null; m._sg = null; }
  const foesT = mobs.filter(m => !m.isPlayer && m.ai && m.team !== player.team);
  const nPat = foesT.length >= 2 ? Math.max(1, Math.floor(foesT.length / 3)) : 0;
  const eb = bases.blue, rb = bases.red, ux0 = rb[0] - eb[0], uz0 = rb[2] - eb[2], ul = Math.hypot(ux0, uz0) || 1, ux = ux0 / ul, uz = uz0 / ul, px = -uz, pz = ux;
  const R = Math.min(ul * 0.38, 32);
  for (let i = 0; i < nPat; i++) {
    const side = i % 2 ? -1 : 1, pts = [];
    for (const [f, sd] of [[0.45, 0.55], [1, 0.15], [0.55, -0.45], [0.15, 0]]) {
      const sp = tcFindSpot(eb[0] + ux * R * f + px * R * sd * side, eb[2] + uz * R * f + pz * R * sd * side, tcMaxY); if (sp) pts.push(sp);
    }
    if (pts.length >= 2) { foesT[i]._patrol = { pts, i: 0, wait: 0 }; }
  }
  const n = { red: 0, blue: 0 };
  const order = mobs.slice().sort((x, y) => (y.isPlayer ? 1 : 0) - (x.isPlayer ? 1 : 0));
  for (const m of order) {
    const b = bases[m.team]; if (!b) continue;
    tcPlace(m, b, n[m.team]++);
    const o = bases[m.team === 'red' ? 'blue' : 'red']; m.yaw = m.pyaw = Math.atan2(-(o[0] - m.x), o[2] - m.z) / DEG;
  }
  return r;
};
G.startGame = startGame;
// respawn at your own base
const _respawnTC = respawn;
respawn = function (m, ...rest) {
  const r = _respawnTC(m, ...rest);
  if (tcOn() && TEAMCMD.bases[m.team]) tcPlace(m, TEAMCMD.bases[m.team], 1 + ((Math.random() * 6) | 0));
  return r;
};

// ---------- what each bot is allowed to fight right now ----------
const mine = b => b.team === player.team;
function tcOrderOf(b) {
  if (mine(b)) return TEAMCMD.ord;
  if (b._sg) return b._sg.ord;                                                                  // a mode with its own rules decides for itself
  if (!TEAMCMD.enemyAwake) return b._patrol ? 'patrol' : 'camp';
  const w = b._wave; if (!w) return 'attack';
  if (w.role === 'guard') return 'guard';
  if (tick < w.go) return 'camp';
  return w.done ? 'attack' : 'flank';
}
// once the enemy team wakes up it doesn't come as one blob: ~a quarter stay to guard the base, the rest split into two squads
// that come round different sides, the second one later
function tcAssignWaves() {
  TEAMCMD.waves = true;
  const foes = mobs.filter(m => !m.dead && !m.isPlayer && m.ai && m.team !== player.team && !m._sg).sort(() => Math.random() - 0.5);
  const eb = TEAMCMD.bases.blue, rb = TEAMCMD.bases.red; if (!eb || !rb) return;
  const ux = rb[0] - eb[0], uz = rb[2] - eb[2], L = Math.hypot(ux, uz) || 1, px = -uz / L, pz = ux / L;
  const via = side => tcFindSpot(eb[0] + ux * 0.55 + px * L * 0.32 * side, eb[2] + uz * 0.55 + pz * L * 0.32 * side, tcMaxY);
  const vA = via(1), vB = via(-1);
  const nG = foes.length >= 3 ? Math.max(1, Math.round(foes.length * 0.25)) : 0;
  foes.forEach((m, i) => {
    if (i < nG) { m._wave = { role: 'guard' }; return; }
    const A = (i - nG) % 2 === 0, v = A ? vA : vB;
    m._wave = { role: A ? 'A' : 'B', go: tick + (A ? 0 : 160 + ((Math.random() * 80) | 0)), via: v ? [v[0], v[2]] : null, done: !v };
  });
}
function tcAnchor(b, ord) {
  if (ord === 'follow' || ord === 'help') return [player.x, player.z];
  if (ord === 'hold') return TEAMCMD.anchor || [player.x, player.z];
  if (ord === 'patrol') { const P = b._patrol, q = P.pts[P.i]; return [q[0], q[2]]; }
  if (ord === 'flank' && b._wave && b._wave.via) return b._wave.via;
  if (ord === 'guard' && b._sg && b._sg.anchor) return b._sg.anchor;
  return TEAMCMD.bases[b.team] ? [TEAMCMD.bases[b.team][0], TEAMCMD.bases[b.team][2]] : [b.x, b.z];   // camp / regroup
}
function tcMayFight(b, m, ord) {
  if (!m || m.dead || m.team === b.team) return false;
  if (b._sg && typeof siegeMayFight === 'function') { const v = siegeMayFight(b, m, ord); if (v !== undefined) return v; }   // mode-specific stealth rules
  const dB = Math.hypot(m.x - b.x, m.z - b.z);
  if (ord === 'attack') return true;
  if (dB < TCMD.near) return true;                                                            // always defend yourself
  if (ord === 'regroup') return false;
  if (ord === 'patrol') return dB < TCMD.patrolSee && (typeof hasLOS !== 'function' || hasLOS(b, m));
  const A = tcAnchor(b, ord), dA = Math.hypot(m.x - A[0], m.z - A[1]);
  if (ord === 'help') return dA < 30;
  if (ord === 'flank') return dB < 10;
  if (ord === 'guard') { const R = b._sg ? b._sg.r : TCMD.holdR + 3; return dA < R || (dB < 14 && (typeof hasLOS !== 'function' || hasLOS(b, m))); }
  if (ord === 'follow') return dA < TCMD.followR;
  return dA < TCMD.holdR;                                                                       // hold / camp
}
const _pickTargetTC = pickTarget;
pickTarget = function (b) {
  if (!tcOn() || !b || b.isPlayer || !b.ai) return _pickTargetTC(b);
  const ord = tcOrderOf(b);
  if (ord === 'attack') {
    if (mine(b) && TEAMCMD.focus && !TEAMCMD.focus.dead) return TEAMCMD.focus;
    return _pickTargetTC(b);
  }
  if (ord === 'help' && mine(b)) {                                                                // whoever is on you
    let best = null, bd = 1e9;
    for (const m of mobs) {
      if (m.dead || m.team === b.team) continue;
      let d = Math.hypot(m.x - player.x, m.z - player.z);
      if (player.lastAttacker === m && tick - player.lastAttackT < 100) d -= 8;
      if (d < bd && d < 30) { bd = d; best = m; }
    }
    if (best) return best;
  }
  let best = null, bd = 1e9;
  for (const m of mobs) {
    if (!tcMayFight(b, m, ord)) continue;
    let d = Math.hypot(m.x - b.x, m.z - b.z);
    for (const o of mobs) if (o !== b && !o.dead && o.ai && o.ai.t === m && o.team === b.team) d += 3.5;   // spread out
    if (d < bd) { bd = d; best = m; }
  }
  return best;
};
// walk (sprint) to a point; stop at an edge
function tcWalkTo(b, x, z, stopAt) {
  const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz);
  if (d < stopAt) { b.in = { f: 0, s: 0, jump: false }; b.sprinting = false; return true; }
  const ty = b.y + b.eyeH;
  lookAt(b, x, ty, z, 25);
  const ux = dx / d, uz = dz / d;
  if (!hasGroundBelow(b.x + ux * 0.9, b.y, b.z + uz * 0.9, 4)) { b.in = { f: 0, s: 0, jump: false }; b.sprinting = false; return false; }
  b.in = { f: 1, s: 0, jump: !!(b.hc && b.onGround) }; b.sprinting = d > 4;
  return false;
}
const _botTickTC = botTick;
botTick = function (b) {
  if (!tcOn() || !b || b.dead || !b.ai || b.isPlayer || game.countdown > 0 || game.over) return _botTickTC(b);
  // wake the enemy team
  if (TEAMCMD.enemyAwake && !TEAMCMD.waves && !TEAMCMD.siege) tcAssignWaves();
  if (!mine(b) && !TEAMCMD.enemyAwake && !TEAMCMD.siege) {
    const B0 = TEAMCMD.bases[b.team];
    if (tick - TEAMCMD.t0 > TCMD.wakeAfter || (b.lastAttacker && b.lastAttacker.team !== b.team && tick - b.lastAttackT < 40) ||
        mobs.some(m => !m.dead && m.team !== b.team && B0 && Math.hypot(m.x - B0[0], m.z - B0[2]) < TCMD.wakeR)) TEAMCMD.enemyAwake = true;
  }
  const ord = tcOrderOf(b);
  if (mine(b) && ord !== 'attack') tcObey(b);
  const charge = mine(b) && ord === 'attack' && !(b.ai.t && b.ai.t.gliding);     // Attack = charge in with melee, no bow
  if (charge) tcCharge(b);
  if (mine(b) && tcUnstuckUnder(b, ord)) return;
  if (b.ai.t && !(ord === 'attack' && mine(b) && b.ai.t === TEAMCMD.focus) && !tcMayFight(b, b.ai.t, ord) && !(ord === 'help' && mine(b))) { b.ai.t = null; b.ai.retarget = 0; if (b.ai.x) b.ai.x.rt = 0; }
  if (ord === 'attack' && mine(b) && TEAMCMD.focus && !TEAMCMD.focus.dead && b.ai.t !== TEAMCMD.focus) { b.ai.t = TEAMCMD.focus; b.ai.retarget = 30; if (b.ai.x) b.ai.x.rt = 30; }
  b._noBow = charge;
  let r; try { r = _botTickTC(b); } finally { b._noBow = false; }
  // a patrol that has found someone to fight raises the alarm: the whole enemy team comes
  if (ord === 'flank' && b._wave && b._wave.via && Math.hypot(b.x - b._wave.via[0], b.z - b._wave.via[1]) < 6) b._wave.done = true;
  if (ord === 'patrol' && b.ai.t && !b.ai.t.dead && TEAMCMD.siege && typeof siegeAlarm === 'function') siegeAlarm(b, b.ai.t);
  else if (ord === 'patrol' && b.ai.t && !b.ai.t.dead && !TEAMCMD.enemyAwake) {
    TEAMCMD.enemyAwake = true;
    feed(`${b.name}'s patrol spotted ${b.ai.t === player ? 'you' : b.ai.t.name} — their team is coming`, '#ff9a5a');
  }
  // nothing to fight: go where the order says
  const busy = b.using || b.inWeb || b._macePh || b._ely || b._dog || b.stunT > tick || (b.ai.x && b.ai.x.plan && b.ai.x.plan !== 'fight');
  if (busy || (b.ai.t && !b.ai.t.dead) || ord === 'attack') return r;
  if (ord === 'patrol') {
    const P = b._patrol, q = P.pts[P.i];
    if (P.wait > 0) { P.wait--; b.in = { f: 0, s: 0, jump: false }; b.sprinting = false; if (P.wait % 15 === 0) b.yaw += (Math.random() - 0.5) * 120; return r; }
    if (tcWalkTo(b, q[0], q[2], 1.6)) { P.i = (P.i + 1) % P.pts.length; P.wait = TCMD.patrolWait + ((Math.random() * 40) | 0); }
    b.sprinting = false;
    return r;
  }
  if (ord === 'follow' && mine(b) && tcFollowStuck(b)) return r;
  if (ord === 'follow' && mine(b) && tcTrailWalk(b)) return r;
  else b._trI = undefined;
  const A = tcAnchor(b, ord);
  const stop = ord === 'follow' || ord === 'help' ? 3 + (b.id % 3) : ord === 'hold' ? 2.5 + (b.id % 3) * 0.8 : ord === 'guard' && b._sg ? (b._sg.stop || 1.5) : 4;
  // spread out a little around the anchor instead of stacking on one block
  const ang = (b.id * 2.399) % (Math.PI * 2), off = ord === 'guard' && b._sg ? 0 : ord === 'camp' || ord === 'regroup' ? 2.5 : 1.2;
  const done = tcWalkTo(b, A[0] + Math.cos(ang) * off, A[1] + Math.sin(ang) * off, stop);
  if (done && ord === 'regroup') { /* stay at base until told otherwise */ }
  return r;
};

// ---------- giving orders ----------
function tcAimedEnemy() {
  const d = player.look(), ox = player.x, oy = player.y + player.eyeH, oz = player.z;
  let best = null, ba = 0.07;                                                                       // ~4 degrees
  for (const m of mobs) {
    if (m.dead || m.team === player.team) continue;
    const vx = m.x - ox, vy = m.y + 0.9 - oy, vz = m.z - oz, L = Math.hypot(vx, vy, vz); if (L > 120) continue;
    const c = (vx * d[0] + vy * d[1] + vz * d[2]) / L, ang = Math.acos(clamp(c, -1, 1)) - Math.atan(0.5 / L);
    if (ang < ba) { ba = ang; best = m; }
  }
  return best;
}
function teamOrder(o) {
  if (!tcOn() || player.dead) return;
  TEAMCMD.ord = o; TEAMCMD.ordT = performance.now(); TEAMCMD.focus = null; TEAMCMD.anchor = null;
  let extra = '';
  if (o === 'attack') { const f = tcAimedEnemy(); if (f) { TEAMCMD.focus = f; extra = ` → focus ${f.name}`; } }
  if (o === 'hold') TEAMCMD.anchor = [player.x, player.z];
  const mates = mobs.filter(m => !m.dead && !m.isPlayer && m.team === player.team);
  for (const m of mates) { m.ai.t = null; m.ai.retarget = 0; if (m.ai.x) m.ai.x.rt = 0; }
  feed(`Order: ${TC_ORDERS[o]}${extra}`, '#ffff70');
  if (mates.length) { const m = mates[(Math.random() * mates.length) | 0], R = TC_REPLY[o]; feed(`${m.name}: ${R[(Math.random() * R.length) | 0]}`, '#ff9090'); }
  if (typeof sfx === 'function') sfx('click', player.x, player.y, player.z, 0.6);
}
const _pressTC = press;
press = function (code) {
  if (tcOn() && inGame() && player && !player.dead) {
    const open = tcMenuT && performance.now() - tcMenuT < 4000;
    if (code === KB.cmdMenu || code === 'NumpadAdd') { tcMenuT = open ? 0 : performance.now(); return; }
    if (open) {
      const m = /^(Digit|Numpad)([1-5])$/.exec(code);
      if (m) { tcMenuT = 0; teamOrder(TC_MENU[+m[2] - 1]); return; }                              // doesn't change your hotbar slot
      if (code === 'Escape' || code === 'Backspace') { tcMenuT = 0; return; }
    }
  }
  _pressTC(code);
};

// ---------- HUD ----------
const _drawHUDTC = drawHUD;
drawHUD = function (a) {
  _drawHUDTC(a);
  if (state !== 'play' || !tcOn() || player.dead || (game && game.prep)) return;
  const now = performance.now(), mates = mobs.filter(m => !m.dead && !m.isPlayer && m.team === player.team).length;
  if (!mates) return;
  const fresh = now - TEAMCMD.ordT < 1500;
  let s = `TEAM: ${TC_ORDERS[TEAMCMD.ord]}`;
  if (TEAMCMD.ord === 'attack' && TEAMCMD.focus && !TEAMCMD.focus.dead) s += ` (${TEAMCMD.focus.name})`;
  if (!TEAMCMD.enemyAwake && !TEAMCMD.siege) s += '  ·  enemy is waiting at their base';
  txt(s, W / 2, 26, fresh ? 26 : 20, fresh ? '#ffff70' : 'rgba(255,255,255,0.8)', 'center');
  const key = (KB.cmdMenu || 'Equal').replace('Key', '').replace('Equal', '+');
  if (tcMenuT && now - tcMenuT < 4000) {
    const lines = ['1  Follow me', '2  Attack (aim at one = focus)', '3  Hold here', '4  Help me', '5  Regroup at base'];
    lines.forEach((l, i) => txt(l, W / 2, 60 + i * 24, 20, TC_MENU[i] === TEAMCMD.ord ? '#ffff70' : '#ffffff', 'center'));
  } else if (now - TEAMCMD.hintT < 12000) txt(`Press ${key} for team orders`, W / 2, 52, 18, 'rgba(255,255,160,0.9)', 'center');
};

// ---------- "Follow me" follows your actual path: down your tunnels, through doors, up your stairs ----------
// Your footsteps are remembered (about the last 300 blocks). When you're underground (or your teammate is, or it can't
// get to you in a straight line) a following teammate walks your exact route instead of beelining.
const TC_TRAIL = [];
const tcRoofed = m => { const x = Math.floor(m.x), y = ffloor(m.y), z = Math.floor(m.z); for (let k = 2; k <= 4; k++) if (isSolid(getB(x, y + k, z))) return true; return false; };
const _gameTickFollowTrail = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickFollowTrail(...a);
  if (tick !== t0 && tcOn() && !player.dead && tick % 2 === 0) {
    const L = TC_TRAIL[TC_TRAIL.length - 1];
    if (!L || Math.hypot(player.x - L[0], player.z - L[2]) > 0.7 || Math.abs(player.y - L[1]) > 0.6) { TC_TRAIL.push([player.x, player.y, player.z]); if (TC_TRAIL.length > 450) TC_TRAIL.splice(0, 50); for (const m of mobs) if (m._trI !== undefined) m._trI = Math.max(0, m._trI - (TC_TRAIL.length === 400 ? 50 : 0)); }
  }
  return r;
};
const _startGameTrail = startGame;
startGame = function (...a) { TC_TRAIL.length = 0; return _startGameTrail(...a); };
G.startGame = startGame;
const _respawnTrail = respawn;
respawn = function (m, ...rest) { if (m === player) TC_TRAIL.length = 0; return _respawnTrail(m, ...rest); };
function tcTrailWalk(b) {
  const d = Math.hypot(player.x - b.x, player.z - b.z), dy = player.y - b.y;
  if (d < 3 && Math.abs(dy) < 2) { b._trI = undefined; return false; }
  const need = tcRoofed(player) || tcRoofed(b) || Math.abs(dy) > 3.5;
  if (!need || TC_TRAIL.length < 2) { b._trI = undefined; return false; }
  if (b._trI === undefined || b._trI >= TC_TRAIL.length) {                                  // join the trail at the nearest point
    let bi = TC_TRAIL.length - 1, bd = 1e9;
    for (let i = TC_TRAIL.length - 1; i >= 0; i--) { const q = TC_TRAIL[i], e = Math.hypot(q[0] - b.x, (q[1] - b.y) * 2, q[2] - b.z); if (e < bd) { bd = e; bi = i; } }
    if (bd > 60) { b._trI = undefined; return false; }
    b._trI = bi;
  }
  // skip ahead to the furthest point of your path (within the next 25) that it's already standing near
  for (let i = Math.min(TC_TRAIL.length - 1, b._trI + 25); i > b._trI; i--) { const p = TC_TRAIL[i]; if (Math.hypot(p[0] - b.x, p[2] - b.z) < 1.6 && Math.abs(p[1] - b.y) < 1.3) { b._trI = i; break; } }
  let q = TC_TRAIL[b._trI];
  while (b._trI < TC_TRAIL.length - 1 && Math.hypot(q[0] - b.x, q[2] - b.z) < 1.1 && Math.abs(q[1] - b.y) < 1.3) { b._trI++; q = TC_TRAIL[b._trI]; }
  const dx = q[0] - b.x, dz = q[2] - b.z, dd = Math.hypot(dx, dz);
  lookAt(b, q[0], b.y + b.eyeH + (q[1] - b.y) * 0.5, q[2], 30);
  b.in = { f: dd > 0.25 ? 1 : 0, s: 0, jump: !!(b.onGround && (q[1] > b.y + 0.5 || b.hc)) };
  b.sprinting = d > 5 && !tcRoofed(b);
  b.sneaking = false;
  return true;
}

// ---------- a following teammate that's stuck: climb first, then build, dig only as a last resort ----------
// Every 2 s it checks whether it got closer to you (or further along your trail). Stuck once -> CLIMB: it keeps walking at
// you, jumps up steps, pillars up with blocks where the way up is a wall or you're above it, and bridges gaps. Still stuck
// 4 s later -> DIG: it mines toward you (or toward the next point of your tunnel if you're underground) and steps up.
// As soon as it's moving again it goes back to just walking / following your path.
function tcFollowTarget(b) {
  if (b._trI !== undefined && TC_TRAIL.length) { const q = TC_TRAIL[Math.min(b._trI, TC_TRAIL.length - 1)]; return { x: q[0], y: q[1], z: q[2], dead: false, team: '__trail', box: player.box ? () => [q[0] - 0.3, q[1], q[2] - 0.3, q[0] + 0.3, q[1] + 1.8, q[2] + 0.3] : undefined }; }
  return player;
}
function tcClimb(b, t) {
  const fx = Math.floor(b.x), fy = ffloor(b.y), fz = Math.floor(b.z);
  const dx = t.x - b.x, dz = t.z - b.z, hd = Math.hypot(dx, dz) || 1, dy = t.y - b.y, ux = dx / hd, uz = dz / hd;
  lookAt(b, t.x, b.y + b.eyeH, t.z, 30);
  const ax = Math.floor(b.x + ux * 0.8), az = Math.floor(b.z + uz * 0.8);
  const wall = isSolid(getB(ax, fy, az)) || isSolid(getB(ax, fy + 1, az));
  const tall = wall && isSolid(getB(ax, fy + 1, az));
  const hasBlk = b.inv.some(i => i && i.k === 'block' && i.n > 0);
  if (!hasBlk) { const k = b.inv.findIndex(x => !x); if (k >= 0) b.inv[k] = { k: 'block', id: B.COBBLE, n: 32 }; }
  // a gap in front: bridge it
  if (!wall && dy > -2 && !hasGroundBelow(b.x + ux * 1.0, b.y, b.z + uz * 1.0, 3) && b.onGround) {
    if (typeof botPlace === 'function') botPlace(b, ax, fy - 1, az);
    b.in = { f: 0.4, s: 0, jump: false }; b.sneaking = true; return true;
  }
  // a wall two high, or you're well above: pillar up (jump and put a block under its feet)
  if ((tall || (dy > 1.5 && hd < 3)) && fy < t.y + 0.5) {
    if (!b.onGround && getB(fx, Math.floor(b.y) - 1, fz) === 0 && b.y - Math.floor(b.y) < 0.9 && typeof botPlace === 'function') botPlace(b, fx, Math.floor(b.y) - 1, fz);
    b.pitch = lerp(b.pitch, 80, 0.3);
    b.vx += (fx + 0.5 - b.x) * 0.1; b.vz += (fz + 0.5 - b.z) * 0.1;               // stay centred on its own column
    if (b.onGround && fy >= t.y - 0.5) { b.in = { f: 1, s: 0, jump: true }; return true; }   // high enough: step across to you
    b.in = { f: 0, s: 0, jump: true }; b.sneaking = false; return true;
  }
  // a single step: walk into it and jump
  b.in = { f: 1, s: 0, jump: !!(b.onGround && (wall || dy > 0.6)) }; b.sneaking = false;
  return true;
}
function tcFollowStuck(b) {
  const X = b.ai && b.ai.x; if (!X) return false;
  const d = Math.hypot(player.x - b.x, player.y - b.y, player.z - b.z), up = player.y - b.y, under = tcRoofed(player);
  let F = b._fst;
  if (!F || F.under !== under) { if (F && F.stage === 2) X.seek = null; F = b._fst = { d, t: tick, n: 0, stage: 0, tri: b._trI || 0, px: b.x, py: b.y, pz: b.z, under }; }   // you went down / came up: start fresh
  if (b.onGround && d < 3.2 && up < 1.5) { if (F.stage === 2) X.seek = null; F.stage = 0; F.n = 0; F.d = d; return false; }
  if (tick - F.t >= 40) {
    const toward = d < F.d - 1 || (b._trI !== undefined && b._trI > F.tri + 1);
    const went = Math.hypot(b.x - F.px, b.z - F.pz) + Math.max(0, b.y - F.py);
    if (F.stage === 0) {
      F.n = toward || went > 1.6 ? 0 : F.n + 1;
      if (F.n >= 1 && (d > 4.5 || up > 1.5)) { F.stage = 1; F.st = tick; F.best = d; }
    } else if (F.stage === 1) {
      if (d < F.best - 1 || b.y > F.py + 0.9) { F.best = Math.min(F.best, d); F.st = tick; }       // still getting somewhere (closer, or higher)
      else if (tick - F.st >= 60) { F.stage = 2; F.dig = tick; F.best = d; X.seek = { t: 0 }; }    // 3 s without headway: dig (they mine instantly)
    } else if (F.stage === 2) {
      if (d < F.best - 2) { F.stage = 1; F.st = tick; F.best = d; X.seek = null; }                  // the way is open again
    }
    F.d = d; F.t = tick; F.tri = b._trI || 0; F.px = b.x; F.py = b.y; F.pz = b.z;
  }
  if (F.stage === 1) return tcClimb(b, tcFollowTarget(b));
  if (F.stage === 2) {
    if (tick - F.dig > 500 || typeof doSeek !== 'function') { F.stage = 0; F.n = 0; X.seek = null; return false; }
    if (!X.seek) X.seek = { t: 0 };
    if (!doSeek(b, tcFollowTarget(b), X)) { F.stage = 1; F.st = tick; X.seek = null; }
    return true;
  }
  return false;
}

// ---------- teammates obey your order over their own plans ----------
// Their own survival / movement plans used to take over whatever you'd ordered: running off to heal, digging a deep
// hideout and sealing themselves in (that's how they got stuck underground), tunnelling, pillaring, bridging, kiting with
// a bow, elytra flights and dogfights. Under any order except Attack those are cancelled: they heal by eating while they
// do what you said. (Under Attack they're free to fight their own way.)
function tcObey(b) {
  const X = b.ai && b.ai.x;
  if (X && X.plan && X.plan !== 'fight' && !(X.plan === 'seek' && b._fst && b._fst.stage === 2)) {
    X.plan = 'fight'; X.planT = 0; X.hide = null; X.dig = null; X.fleeT = 0; X.hitRun = false; if (!(b._fst && b._fst.stage === 2)) X.seek = null;
  }
  if (b._ely && typeof elyEnd === 'function') elyEnd(b);
  if (b._dog && typeof dogEnd === 'function') dogEnd(b);
  b._elyCD = Math.max(b._elyCD || 0, tick + 100); b._dogCD = Math.max(b._dogCD || 0, tick + 100);
}
// ---------- never left stuck underground ----------
// A teammate that is underground when you aren't (and it isn't on its way to you through your tunnel) climbs out:
// it digs up through the roof and pillars to the surface. Teammates carry 32 cobblestone for this.
function tcUnstuckUnder(b, ord) {
  if (b.ai.t && !b.ai.t.dead) return false;
  if (!tcRoofed(b) || tcRoofed(player) || (b._fst && b._fst.stage === 2) || b._trI !== undefined) { b._upT = 0; return false; }
  // really buried: at least 3 solid blocks in the 6 above its head (a roof or a ceiling is 1-2), and below the ground line
  const fx = Math.floor(b.x), fz = Math.floor(b.z), fy = ffloor(b.y);
  let solid = 0; for (let k = 2; k <= 7; k++) if (isSolid(getB(fx, fy + k, fz))) solid++;
  const surf = spawns && spawns.H ? spawns.H[clamp(fx, 0, WX - 1) * WZ + clamp(fz, 0, WZ - 1)] + 1 : fy + 8;
  if (b.y >= surf - 0.6 || (solid < 3 && !(b._upT >= 30))) { b._upT = 0; return false; }   // once it starts climbing out it keeps going
  b._upT = (b._upT || 0) + 1;
  if (b._upT < 30) return false;                                                    // give it a moment to walk out by itself
  if (!b.inv.some(i => i && i.k === 'block' && i.n > 0)) { const k = b.inv.findIndex(x => !x); if (k >= 0) b.inv[k] = { k: 'block', id: B.COBBLE, n: 32 }; }
  const X = b.ai.x || {};
  if (typeof digUp === 'function' && digUp(b, X, surf)) return true;
  b._upT = 0; return false;
}
const _startGameMateBlocks = startGame;
startGame = function (...a) {
  const r = _startGameMateBlocks(...a);
  if (game && !game.mafia && CFG.mode === 'teams' && player) for (const m of mobs) {
    if (m.isPlayer || m.team !== player.team || m.inv.some(i => i && i.k === 'block')) continue;
    const k = m.inv.findIndex(x => !x); if (k >= 0) { m.inv[k] = { k: 'block', id: B.COBBLE, n: 32 }; m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows })); }
  }
  return r;
};
G.startGame = startGame;

// ---------- Attack = charge: teammates go in with sword / axe / mace instead of standing back with a bow ----------
// While the order is Attack they can't draw a bow (unless the enemy is flying with an elytra) and don't kite; a drawn
// bow is put away and they sprint straight at their target.
function tcCharge(b) {
  const X = b.ai && b.ai.x;
  if (X && X.plan === 'kite') { X.plan = 'fight'; X.planT = 0; X.kiteT = 0; }
  if (b.using === 'bow') { b.using = null; b.useT = 0; if (b.ai.weaponSlot >= 0) holdSlot(b, b.ai.weaponSlot); }
  if (b.held && b.held.k === 'bow' && b.ai.weaponSlot >= 0) holdSlot(b, b.ai.weaponSlot);
}
const _slotOfCharge = Mob.prototype.slotOf;
Mob.prototype.slotOf = function (k) { if (k === 'bow' && this._noBow) return -1; return _slotOfCharge.call(this, k); };

// ---------- under your orders teammates don't go digging after enemies ----------
// Their own "dig / tunnel / pillar / bridge / kite / hide / flee to reach the target" plans were picked again inside their
// think, after the order check, so underground they'd dig off to the next enemy instead of coming back to you. Under any
// order except Attack those plans are refused right where they're chosen (their own stuck-digging toward you still works).
const _choosePlanObey = choosePlan;
choosePlan = function (b, t, X) {
  const p = _choosePlanObey(b, t, X);
  if (!tcOn() || !b || b.isPlayer || b.team !== player.team || TEAMCMD.ord === 'attack') return p;
  if (p === 'fight' || (p === 'seek' && b._fst && b._fst.stage === 2)) return p;
  if (['seek', 'tunnel', 'pillar', 'bridge', 'kite', 'hide', 'flee', 'tower'].includes(p)) {
    X.seek = (b._fst && b._fst.stage === 2) ? X.seek : null; X.dig = null; X.hide = null; X.plan = 'fight';
    return 'fight';
  }
  return p;
};
