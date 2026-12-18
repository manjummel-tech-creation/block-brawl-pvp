// ===== jzzz-roomlayouts: every dungeon room gets its OWN layout, not just its own decoration =====
//  I   crypt:      an H of tall cover walls down the middle (duck behind them, shoulder-barge round them)
//  II  flooded:    two stepped stone islands in the middle of the hall, glowstone lamps on top (high ground over the water)
//  III forge:      a raised forge dais in the middle with a lava pool in its heart, a lava moat is already at the sides
//  IV  colonnade:  upper galleries along both long walls (reached by stairs) for dives from above
//  V   throne:     unchanged (ritual circle, dais, perch towers)
// Everything stays out of the gate corridor and away from the walls the ambushers use.
const _genDungeonRL = genDungeon;
genDungeon = function (seed) {
  _genDungeonRL(seed);
  const G = DG.G, M = DG.MID, DS = B.DEEPSLATE, NB = B.NETHER_BRICK, OB = B.OBSIDIAN, GS = B.GLOWSTONE, CB = B.COBBLE, LV = B.LAVA || B.OBSIDIAN;
  const fill = (xa, xb, ya, yb, za, zb, id, airOnly) => { for (let x = xa; x <= xb; x++) for (let y = ya; y <= yb; y++) for (let z = za; z <= zb; z++) if (!airOnly || !getB(x, y, z)) rawSet(x, y, z, id); };
  const hallX0 = r => dgWall(r) + 1;
  // I · crypt: cover walls
  { const x0 = hallX0(0);
    fill(x0 + 13, x0 + 25, G + 1, G + 3, M - 6, M - 6, DS); fill(x0 + 13, x0 + 25, G + 1, G + 3, M + 6, M + 6, DS);
    fill(x0 + 13, x0 + 13, G + 1, G + 3, M - 6, M - 3, DS); fill(x0 + 13, x0 + 13, G + 1, G + 3, M + 3, M + 6, DS);
    fill(x0 + 25, x0 + 25, G + 1, G + 3, M - 6, M - 3, DS); fill(x0 + 25, x0 + 25, G + 1, G + 3, M + 3, M + 6, DS);
    for (const [x, z] of [[x0 + 13, M - 6], [x0 + 25, M - 6], [x0 + 13, M + 6], [x0 + 25, M + 6]]) rawSet(x, G + 4, z, GS);
  }
  // II · flooded: stepped islands
  { const x0 = hallX0(1);
    for (const cx of [x0 + 13, x0 + 27]) {
      fill(cx - 4, cx + 4, G + 1, G + 1, M - 4, M + 4, NB); fill(cx - 3, cx + 3, G + 2, G + 2, M - 3, M + 3, DS);
      fill(cx - 1, cx + 1, G + 3, G + 3, M - 1, M + 1, NB); rawSet(cx, G + 4, M, GS);
    }
  }
  // III · forge: raised dais with a lava pool
  { const x0 = hallX0(2), cx = x0 + 18;
    fill(cx - 6, cx + 6, G + 1, G + 1, M - 6, M + 6, NB); fill(cx - 5, cx + 5, G + 2, G + 2, M - 5, M + 5, OB);
    fill(cx - 2, cx + 2, G + 2, G + 2, M - 2, M + 2, LV);
    for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { fill(cx + dx, cx + dx, G + 3, G + 4, M + dz, M + dz, OB); rawSet(cx + dx, G + 5, M + dz, GS); }
  }
  // IV · colonnade: upper galleries (north: z 2..9, south: z 35..41), stairs in the middle
  { const x0 = hallX0(3), Y = G + 9;
    for (const [za, zb] of [[2, 9], [35, 41]]) {
      fill(x0 + 18, x0 + 34, Y, Y, za, zb, NB, true);                                                    // slab east of the stairs (all depths)
      fill(x0 + 3, x0 + 17, Y, Y, za === 2 ? 4 : 35, zb === 41 ? 40 : zb, NB, true);                    // slab west of them, leaving the stair lanes (z 2..3 / z 41) open
      fill(x0 + 3, x0 + 34, Y + 1, Y + 1, za === 2 ? 9 : 35, za === 2 ? 9 : 35, DS, true);          // low parapet on the hall side
    }
    for (let i = 0; i < 9; i++) {                                                                      // stairs in the middle (clear of the statues): north 2 wide (z 2..3), south 1 wide (z 41)
      fill(x0 + 9 + i, x0 + 9 + i, G + 1, G + 1 + i, 2, 3, NB, true);
      fill(x0 + 9 + i, x0 + 9 + i, G + 1, G + 1 + i, 41, 41, NB, true);
    }
  }
};
NEW_MAPS.dungeon = genDungeon;
