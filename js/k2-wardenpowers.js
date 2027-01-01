// ===== k2-wardenpowers: the Warden gets Minecraft-style powers =====
//  ORBITAL STRIKE, NO WARNING (about every 17-25 s, two in a row below 60% hp): a red beam and ring mark a spot (where you're heading); 3.5 s later the sky
//    fires: a huge blast that carves a real CRATER (3 blocks deep) into the floor and flings you. You can block the blast with a shield or just run.
//  SONIC BOOM (about every 12-16 s, only from 7-22 blocks with a clear line): he stands still and charges (blue sparks); 1.7 s later a beam that
//    ignores armour and shields. Break line of sight or sidestep it before it fires.
Object.assign(DG_LINES['THE WARDEN'], { orb: ['Look up.', 'The sky answers me.'], sonic: ['Hear that?', 'Listen.'] });
if (CFG.wardenSonic === undefined) CFG.wardenSonic = false;                      // the sonic boom beam is off: he fights with mace, wind charges and pearls like a PvP player
const WP = { orbs: [], objs: [] };
const wpMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
function wpClear() { for (const o of WP.objs) scene.remove(o); WP.objs.length = 0; WP.orbs.length = 0; }
function wpCrater(x, z) {
  const G = DG.G;
  dgAllow = true;
  try {
    for (let ax = -5; ax <= 5; ax++) for (let az = -5; az <= 5; az++) {
      const r = Math.hypot(ax, az); if (r > 4.2) continue;
      const bx = Math.floor(x) + ax, bz = Math.floor(z) + az;
      if (bz < 3 || bz > WZ - 4) continue;
      let nearGate = false; for (let k = 0; k <= DG.N; k++) if (Math.abs(bx - dgWall(k)) <= 1) nearGate = true; if (nearGate) continue;
      const depth = r <= 1.7 ? 3 : r <= 3 ? 2 : 1;                                                    // a bowl: 3 deep in the middle, stepped out
      for (let y = G + 5; y >= G - depth + 1; y--) {
        if (y > G && Math.hypot(ax, az, (y - G) * 0.8) > 4.0) continue;                                // also blows away whatever stands on the floor there
        const id = getB(bx, y, bz); if (id) setB(bx, y, bz, 0);
      }
    }
  } finally { dgAllow = false; }
}
function wpOrbital(b, x, z) {
  const G = DG.G, beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, DG.H, 14, 1, true), wpMat(0xff2a1a)), ring = new THREE.Mesh(new THREE.RingGeometry(3.3, 4.0, 40), wpMat(0xff5a2a));
  beam.position.set(x, G + DG.H / 2, z); ring.rotation.x = -Math.PI / 2; ring.position.set(x, G + 1.06, z);
  WP.orbs.push({ x, z, age: 0, at: 50, beam, ring, b });                          // NO warning: no beam, no ring, no sound, no voice line (they're never added to the scene)
}
const ORB_WEAR = 25;                                                              // extra armour 'hits' of wear at the centre of the crater
function wpFire(o) {
  const G = DG.G, x = o.x, z = o.z;
  scene.remove(o.beam); scene.remove(o.ring);
  wpCrater(x, z);
  burst(x, G + 1, z, 90, ['#ffffff', '#ffcc66', '#ff8833', '#ff3a1a'], 8, 1.4, 0.2, 2, 1); burst(x, G + 1, z, 50, ['#444444', '#666666'], 4, 2.2, 0.3, -1, 1);
  sfx('boom', x, G, z, 1.6); sfx('boom', x, G, z, 1.6);
  _blast = { x, z, t: tick };
  for (const m of mobs) {
    if (m.dead || m.boss) continue;
    const d = Math.hypot(m.x - x, m.z - z), dy = m.y - G; if (d > 6.5 || dy > 6) continue;
    const k = 1 - d / 6.5; m.invul = 0;
    const hit = hurt(m, 8 + 20 * k, { kind: 'explosion', att: o.b });
    if (hit && m.pieces) { m.armorHits = (m.armorHits || 0) + Math.ceil(ORB_WEAR * k); for (let i = 0; i < 4; i++) if (m.pieces[i] && m.armorHits >= pieceDur(m, i)) breakPieceAt(m, i); }   // it shreds armour too
    const s = (d > 0.01 ? 1 / d : 0) * 2.2 * k * (1 - (m.kbRes || 0)); m.vx += (m.x - x) * s; m.vz += (m.z - z) * s; m.vy = Math.max(m.vy, 0.7 * k + 0.25); m.onGround = false;
  }
}
const _gameTickWP2 = gameTick;
gameTick = function (...a) {
  const t0 = tick, r = _gameTickWP2(...a);
  if (tick === t0) return r;
  const boss = typeof DNG !== 'undefined' && DNG && game && !game.over ? mobs.find(m => m.boss && !m.dead) : null;
  if (!boss && (WP.orbs.length || WP.objs.length)) wpClear();
  for (let i = WP.orbs.length - 1; i >= 0; i--) {
    const o = WP.orbs[i]; o.age++;
    const k = o.age / o.at, p = 0.25 + 0.35 * Math.abs(Math.sin(o.age * (0.15 + k * 0.5)));
    o.beam.material.opacity = p; o.ring.material.opacity = p; o.ring.scale.setScalar(1.15 - 0.15 * k);
    if (o.age >= o.at) { WP.orbs.splice(i, 1); wpFire(o); }
  }
  if (boss && boss._sonic) {                                                      // sonic boom charging / firing
    const s = boss._sonic, age = tick - s.t0;
    boss.in = { f: 0, s: 0, jump: false }; boss.sprinting = false;
    aimAt(boss, player.x, player.y + 1.0, player.z, true);
    if (age % 2 === 0) burst(boss.x, boss.y + 1.6, boss.z, 2, ['#9ee8ff', '#ffffff', '#5ac8ff'], 1.2, 0.5, 0.05, 0, 0.5);
    if (age === 1) sfx('swing', boss.x, boss.y, boss.z, 1);
    if (age >= 34) {
      boss._sonic = null;
      const sx = boss.x, sy = boss.y + 1.5, sz = boss.z, dx = s.x - sx, dy = s.y - sy, dz = s.z - sz, L = Math.hypot(dx, dy, dz) || 1, ux = dx / L, uy = dy / L, uz = dz / L;
      const bh = rayBlocks(sx, sy, sz, ux, uy, uz, 24), reach = bh && isSolid(bh.id) ? bh.dist : 24;
      for (let q = 1; q < reach; q += 0.9) burst(sx + ux * q, sy + uy * q, sz + uz * q, 2, ['#9ee8ff', '#ffffff'], 0.6, 0.2, 0.04, 0, 0.3);
      sfx('boom', boss.x, boss.y, boss.z, 0.7);
      const px = player.x - sx, py = player.y + 1 - sy, pz = player.z - sz, along = px * ux + py * uy + pz * uz;
      const off = Math.hypot(px - ux * along, py - uy * along, pz - uz * along);
      if (!player.dead && along > 0 && along < reach && off < 1.4) {
        player.invul = 0; hurt(player, 12, { kind: 'magic', att: boss, bypass: true });
        knockback(player, 1.6, ux, uz); player.vy = Math.max(player.vy, 0.35); player.onGround = false;
      }
    }
  }
  return r;
};
const _botTickWP = botTick;
botTick = function (b) {
  if (b.boss && b._dg && !b._dg.wait && !b.dead && DNG && game && !game.over && player && !player.dead) {
    const d = Math.hypot(player.x - b.x, player.z - b.z), hp = b.health + b.absorption;
    if (b._orbCD === undefined) { b._orbCD = tick + 420; b._sonCD = tick + 260; }
    if (!b._sonic && !b._macePh && tick >= b._orbCD && d > 3 && d < 32 && WP.orbs.length === 0) {
      const lead = 22, tx = clamp(player.x + (player.vx || 0) * lead, dgWall(5) + 4, dgWall(6) - 4), tz = clamp(player.z + (player.vz || 0) * lead, 6, WZ - 7);
      wpOrbital(b, tx, tz);
      if (hp < 14) setTimeout(() => { if (DNG && game && !game.over && !b.dead && player && !player.dead) wpOrbital(b, player.x, player.z); }, 1100);     // below ~60%: a second one right behind it
      b._orbCD = tick + 1000 + ((Math.random() * 400) | 0);
    }
    if (CFG.wardenSonic && !b._sonic && !b._macePh && tick >= b._sonCD && d > 7 && d < 22 && b.onGround && (typeof bsSees !== 'function' || bsSees(b))) {
      b._sonCD = tick + 720 + ((Math.random() * 300) | 0); b._sonic = { t0: tick, x: player.x, y: player.y + 1, z: player.z }; dgLine(b, 'sonic', 0.7);
    }
  }
  const r = _botTickWP(b);
  if (b._sonic) { b.in = { f: 0, s: 0, jump: false }; b.sprinting = false; }          // he stands still while he charges
  return r;
};
const _startGameWP = startGame;
startGame = function (...a) { wpClear(); return _startGameWP(...a); };
G.startGame = startGame;
const _toMenuWP = toMenu;
toMenu = function () { wpClear(); _toMenuWP(); };
