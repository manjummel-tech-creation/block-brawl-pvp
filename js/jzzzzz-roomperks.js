// ===== jzzzzz-roomperks: every room helps YOU, and one room is a death trap for THEM =====
//  * a SHRINE in every hall, just inside the gate you came through (x0+3, z 16): stand on the glowing pad and you get Regeneration II.
//    Each shrine holds 30 s of healing, then it goes dark. Only you can use it.
//  * room V (the twins): two BOTTOMLESS PITS in the checkered floor, ringed in glowstone. Knock a twin in (mace dive, wind charge, a hit) and he's gone.
//    (They hurt you too, but only for 10 damage, and you're put back on the rim.)
const _genDungeonRP = genDungeon;
genDungeon = function (seed) {
  _genDungeonRP(seed);
  const G = DG.G, M = DG.MID, NB = B.NETHER_BRICK, GS = B.GLOWSTONE, OB = B.OBSIDIAN;
  DG.shrines = [];
  for (let r = 0; r < DG.N; r++) {
    const x0 = dgWall(r) + 1, cx = x0 + 3, cz = 16;
    for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) rawSet(x, G, z, (x === cx && z === cz) ? GS : NB);
    rawSet(cx - 1, G + 1, cz - 1, GS); rawSet(cx + 1, G + 1, cz - 1, GS); rawSet(cx - 1, G + 1, cz + 1, GS); rawSet(cx + 1, G + 1, cz + 1, GS);   // four corner lamps
    DG.shrines.push({ x: cx + 0.5, z: cz + 0.5, room: r, left: 600 });                                                                                   // 600 ticks = 30 s of healing
  }
  DG.pits = [];
  { const x0 = dgWall(4) + 1;                                                      // the twins' bottomless pits
    for (const [xa, xb, za, zb] of [[x0 + 10, x0 + 13, M - 10, M - 6], [x0 + 23, x0 + 26, M + 6, M + 10]]) {
      for (let x = xa - 1; x <= xb + 1; x++) for (let z = za - 1; z <= zb + 1; z++) {
        const edge = x < xa || x > xb || z < za || z > zb;
        if (edge) rawSet(x, G, z, GS); else for (let y = 0; y <= G; y++) rawSet(x, y, z, 0);
      }
      DG.pits.push([xa, xb + 1, za, zb + 1]);
    }
  }
};
NEW_MAPS.dungeon = genDungeon;
const _gameTickRP = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickRP();
  if (tick === t0 || !DNG || !game || game.over || !DG.shrines || !player) return;
  for (const m of mobs) {                                                          // the pits
    if (m.dead || !DG.pits) continue;
    const inPit = DG.pits.some(p => m.x >= p[0] - 0.4 && m.x <= p[1] + 0.4 && m.z >= p[2] - 0.4 && m.z <= p[3] + 0.4);
    if (!inPit && m.onGround && m.y >= DG.G + 0.5) { m._safeX = m.x; m._safeY = m.y; m._safeZ = m.z; }
    if (!inPit || m.y > DG.G - 1.5) continue;
    if (m.isPlayer) {                                                              // you: 10 damage (a totem can save you), then you're put back on the rim
      if (m._safeX === undefined) continue;
      m.x = m._safeX; m.y = m._safeY; m.z = m._safeZ; m.vx = m.vy = m.vz = 0; m.fallDistance = 0; m.invul = 0;
      hurt(m, 10, { kind: 'fall', bypass: true, att: m.lastAttacker || null }); feed('You fell into a pit!', '#ff7070');
    } else hurt(m, 999, { kind: 'void', att: m.lastAttacker || null });            // the champions: gone
  }
  if (player.dead) return;
  for (const s of DG.shrines) {
    if (s.left <= 0) continue;
    if (Math.hypot(player.x - s.x, player.z - s.z) < 1.7 && player.y < DG.G + 3) {
      s.left--; player.regenFx = Math.max(player.regenFx || 0, 40);
      if (tick % 10 === 0) burst(s.x, DG.G + 1.3, s.z, 3, ['#fff6a0', '#7ae070', '#f2c624'], 1, 0.9, 0.05, -1, 0.6);
      if (!s._said) { s._said = 1; feed('A shrine mends your wounds. (30 s of Regeneration, then it goes dark)', '#7ae070'); }
      if (s.left <= 0) { feed('The shrine goes dark.', '#aaaaaa'); }
    }
  }
};
