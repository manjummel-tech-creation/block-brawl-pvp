// ===== jzzq-caverns: rooms I-V are natural CAVES, not boxes: "the road to the forge" =====
// Each chamber is re-carved as an irregular cavern: wavy walls, rolling ground (hills in gentle 1-block steps), a ragged ceiling with stalactites, glowing crystal veins,
// and its own landmark:
//   I   the Catacombs:   bone-pale rock, crypt slabs and boulders, webs in the dark corners, a stepped hollow
//   II  the Grotto:      glittering pools and a stream you wade through, mossy mounds
//   III the Forge Road:  two lava RIVERS crossing your road: you cross on narrow stone bridges (knock them in!), hot rock outcrops
//   IV  the Pillar Cave: a forest of fat stalagmite columns reaching the roof, webs between them
//   V   the Chessboard:  a wide black bowl with a rim of rock, two bottomless pits in the floor
// Gate lanes, the entry strips next to the gates and the shrine pad stay flat so you can always get in and out. The Warden's throne is unchanged.
const _genDungeonCV = genDungeon;
genDungeon = function (seed) {
  _genDungeonCV(seed);
  const G = DG.G, H = DG.H, TOP = G + H, M = DG.MID, WZ_ = DG.WZ;
  const DS = B.DEEPSLATE, NB = B.NETHER_BRICK, OB = B.OBSIDIAN, GS = B.GLOWSTONE, CB = B.COBBLE, WA = B.WATER, LV = B.LAVA || B.OBSIDIAN, WB = B.WEB, ST = B.STONE, BR = B.BRICK;
  const lp = (a, b, t) => a + (b - a) * t;
  const hash = (a, b, s) => { const n = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
  const vn = (x, z, s) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); return lp(lp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v); };
  for (let r = 0; r < DG.N - 1; r++) {
    const x0 = dgWall(r) + 1, x1 = dgWall(r + 1) - 1, W = x1 - x0 + 1, s = r * 17 + (seed % 97 | 0), pal = [[CB, DS, CB], [DS, ST, DS], [NB, OB, NB], [DS, CB, DS], [OB, NB, OB]][r];
    // ---- wipe the interior (keep the entry columns x0 and x1: the ambush shutters live there), refill with rock ----
    for (let x = x0 + 1; x <= x1 - 1; x++) for (let z = 0; z < WZ_; z++) for (let y = G; y <= TOP + 1; y++) rawSet(x, y, z, DS);
    // ---- shape: wavy side walls, ground height, ceiling ----
    const lo = lx => 3 + Math.round(5 * vn(lx / 6, 0, s)), hi = lx => 40 - Math.round(5 * vn(lx / 6, 9, s + 5));
    const hts = []; for (let lx = 0; lx < W; lx++) { hts[lx] = []; for (let z = 0; z < WZ_; z++) hts[lx][z] = 0; }
    const flat = (lx, z) => { const e = Math.min(lx, W - 1 - lx); return e < 6 || (e < 12 && z >= 14 && z <= 30) || (lx >= 2 && lx <= 7 && z >= 12 && z <= 32); };   // entrances & the shrine pad stay level
    for (let lx = 0; lx < W; lx++) for (let z = 0; z < WZ_; z++) {
      let h = Math.round(Math.max(0, 5.2 * vn(lx / 8, z / 8, s + 20) - 1.4));
      if (r === 4) { const dd = Math.hypot(lx - W / 2, z - M); h = dd > 13 ? Math.min(4, Math.round((dd - 13) / 2.2)) : 0; }          // the chessboard: a flat bowl with a rim
      hts[lx][z] = flat(lx, z) ? 0 : Math.min(4, h);
    }
    for (let pass = 0; pass < 6; pass++) for (let lx = 0; lx < W; lx++) for (let z = 0; z < WZ_; z++) {                                  // gentle slopes: never a step taller than one block
      let h = hts[lx][z]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = lx + dx, nz = z + dz; if (nx >= 0 && nx < W && nz >= 0 && nz < WZ_) h = Math.min(h, hts[nx][nz] + 1); } hts[lx][z] = h;
    }
    const open = (lx, z) => lx >= 0 && lx < W && z >= lo(lx) && z <= hi(lx);
    const roof = (lx, z) => TOP - Math.round(6 * vn(lx / 6, z / 6, s + 40));
    const carved = {};
    for (let lx = 1; lx < W - 1; lx++) for (let z = 0; z < WZ_; z++) {
      if (!open(lx, z)) continue;
      const x = x0 + lx, h = hts[lx][z], top = roof(lx, z);
      for (let y = G + 1 + h; y <= top; y++) rawSet(x, y, z, 0);
      for (let y = G; y <= G + h; y++) rawSet(x, y, z, y === G + h ? pal[((lx >> 2) + (z >> 2)) & 1 ? 0 : 2] : pal[1]);
      carved[lx + ',' + z] = h;
    }
    const cellOpen = (lx, z) => carved[lx + ',' + z] !== undefined;
    const put = (lx, y, z, id) => rawSet(x0 + lx, y, z, id);
    const floorY = (lx, z) => G + carved[lx + ',' + z];
    // ---- stalactites, crystal veins, a few glowing roof stones ----
    for (let lx = 2; lx < W - 2; lx++) for (let z = 3; z < WZ_ - 3; z++) {
      if (!cellOpen(lx, z)) continue;
      const hh = hash(lx, z, s + 60);
      if (hh < 0.035) { const len = 2 + ((hash(lx, z, s + 61) * 4) | 0); for (let k = 0; k < len; k++) { const y = roof(lx, z) - k; if (y > floorY(lx, z) + 6) put(lx, y, z, DS); } }
      else if (hh < 0.05) { put(lx, roof(lx, z) + 1, z, GS); }                                                        // glowing roof stone
      else if (hh > 0.985) { const y = floorY(lx, z) + 1; put(lx, y, z, GS); if (hash(lx, z, s + 62) < 0.5) put(lx, y + 1, z, GS); }        // crystal on the ground
    }
    for (let lx = 1; lx < W - 1; lx++) for (let z = 2; z < WZ_ - 2; z += 1) {                                           // veins of glowstone in the walls
      if (!open(lx, z) && (open(lx, z + 1) || open(lx, z - 1)) && hash(lx, z, s + 70) < 0.07) put(lx, G + 2 + ((hash(lx, z, s + 71) * 8) | 0), z, GS);
    }
    // ---- landmarks ----
    const lane = z => z >= 16 && z <= 28, setTop = (lx, z, id) => { if (cellOpen(lx, z)) put(lx, floorY(lx, z), z, id); };
    if (r === 0) {                                                                                                   // I · the Catacombs: slabs, boulders, webs
      for (let k = 0; k < 9; k++) { const lx = 10 + ((hash(k, 1, s) * 22) | 0), z = 6 + ((hash(k, 2, s) * 30) | 0); if (lane(z) && lx < 12) continue; if (!cellOpen(lx, z) || !cellOpen(lx + 2, z)) continue; const y = floorY(lx, z) + 1; for (let d = 0; d < 3; d++) { put(lx + d, y, z, DS); } put(lx + 1, y + 1, z, CB); }
      for (let k = 0; k < 6; k++) { const lx = 8 + ((hash(k, 3, s) * 24) | 0), z = 5 + ((hash(k, 4, s) * 32) | 0); if (!cellOpen(lx, z) || (lane(z) && lx < 14)) continue; const y = floorY(lx, z) + 1; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2 - (a & b); c++) if (cellOpen(lx + a, z + b)) put(lx + a, floorY(lx + a, z + b) + 1 + c, z + b, CB); }
      for (const [lx, z] of [[4, 4], [W - 5, 4], [4, WZ_ - 5], [W - 5, WZ_ - 5]]) if (cellOpen(lx, z)) for (let y = roof(lx, z); y > roof(lx, z) - 6; y--) put(lx, y, z, WB);
    } else if (r === 1) {                                                                                            // II · the Grotto: pools & a wading stream
      for (let lx = 8; lx < W - 8; lx++) for (let z = 3; z < WZ_ - 3; z++) {
        if (!cellOpen(lx, z)) continue;
        const sx = 12 + 4 * Math.sin(z / 5.5), stream = Math.abs(lx - sx) < 1.7 && !(z >= 19 && z <= 25 && false), pool = vn(lx / 5, z / 5, s + 80) > 0.68 && (z < 15 || z > 29);
        if (hts[lx][z] <= 1 && (stream || pool)) { for (let y = G; y <= G + hts[lx][z] + 1; y++) put(lx, y, z, y === G ? WA : (y === G + 1 && hts[lx][z] === 1 ? WA : 0)); }
      }
    } else if (r === 2) {                                                                                            // III · the Forge Road: lava rivers & bridges
      for (const rc of [W * 0.34, W * 0.68]) for (let z = 2; z < WZ_ - 2; z++) {
        const cx = rc + 2.2 * Math.sin(z / 4.2 + rc);
        for (let lx = Math.floor(cx - 2); lx <= Math.ceil(cx + 2); lx++) {
          if (!cellOpen(lx, z) || Math.abs(lx - cx) > 1.7) continue;
          const bridge = z >= 19 && z <= 25;
          if (bridge) { for (let y = G + 1; y <= G + 2; y++) put(lx, y, z, 0); put(lx, G, z, OB); if (z === 19 || z === 25) put(lx, G + 1, z, OB); }   // the bridge (low kerb on both sides)
          else { for (let y = G + 1; y <= G + 8; y++) if (y > G) put(lx, y, z, 0); put(lx, G, z, LV); put(lx, G - 1, z, OB); }
          hts[lx][z] = 0;
        }
      }
      for (let k = 0; k < 10; k++) { const lx = 8 + ((hash(k, 5, s) * 22) | 0), z = 5 + ((hash(k, 6, s) * 32) | 0); if (cellOpen(lx, z) && !lane(z)) { const y = floorY(lx, z) + 1; put(lx, y, z, OB); put(lx, y + 1, z, NB); if (hash(k, 7, s) < 0.5) put(lx, y + 2, z, GS); } }
    } else if (r === 3) {                                                                                            // IV · the Pillar Cave: fat stalagmite columns + webs
      for (let k = 0; k < 15; k++) {
        const lx = 7 + ((hash(k, 8, s) * 24) | 0), z = 4 + ((hash(k, 9, s) * 36) | 0); if (lane(z) && (lx < 10 || lx > W - 10)) continue;
        if (!cellOpen(lx, z) || !cellOpen(lx + 1, z + 1) || !cellOpen(lx - 1, z - 1)) continue;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (Math.abs(a) + Math.abs(b) === 2 && hash(a, b, k) < 0.5) continue; if (!cellOpen(lx + a, z + b)) continue; for (let y = floorY(lx + a, z + b) + 1; y <= roof(lx + a, z + b); y++) put(lx + a, y, z + b, (y + k) % 7 === 0 ? CB : DS); }
      }
      for (let k = 0; k < 14; k++) { const lx = 8 + ((hash(k, 10, s) * 22) | 0), z = 6 + ((hash(k, 11, s) * 30) | 0); if (cellOpen(lx, z) && !getB(x0 + lx, floorY(lx, z) + 2, z)) { put(lx, floorY(lx, z) + 2, z, WB); put(lx, floorY(lx, z) + 3, z, WB); } }
    } else {                                                                                                         // V · the Chessboard: black & red squares in the bowl
      for (let lx = 1; lx < W - 1; lx++) for (let z = 3; z < WZ_ - 3; z++) if (cellOpen(lx, z) && hts[lx][z] === 0) put(lx, G, z, ((((lx / 3) | 0) + ((z / 3) | 0)) & 1) ? OB : NB);
      for (const [lx, z] of [[W / 2 | 0, M - 12], [W / 2 | 0, M + 12], [(W / 2 | 0) - 11, M], [(W / 2 | 0) + 11, M]]) if (cellOpen(lx, z)) { const y = floorY(lx, z) + 1; for (let k = 0; k < 6; k++) put(lx, y + k, z, k === 5 ? GS : OB); }   // four lit obelisks
    }
    // ---- keep the entry strips and the gate lane tidy: air above the lane right at the gates ----
    for (const x of [x0 + 1, x0 + 2, x1 - 1, x1 - 2]) for (let z = DG.GZ0; z <= DG.GZ1; z++) for (let y = G + 1; y <= DG.GY1; y++) rawSet(x, y, z, 0);
  }
};
NEW_MAPS.dungeon = genDungeon;
