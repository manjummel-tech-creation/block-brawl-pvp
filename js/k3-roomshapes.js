// ===== k3-roomshapes: more shapes (not just flat boxes) =====
//  I   the crypt:     a sunken bier pit between the cover walls (stepped, 2 deep)
//  II  flooded hall:  a water moat round each island, with a stone bridge across the middle
//  IV  colonnade:     two long lane walls with gaps, so the hall splits into lanes
// (The forge dais, the colonnade galleries, the twins' pits and the throne are in the other room files.)
const _genDungeonK3 = genDungeon;
genDungeon = function (seed) {
  _genDungeonK3(seed);
  const G = DG.G, M = DG.MID, DS = B.DEEPSLATE, NB = B.NETHER_BRICK, GS = B.GLOWSTONE, WA = B.WATER;
  const air = (xa, xb, ya, yb, za, zb) => { for (let x = xa; x <= xb; x++) for (let y = ya; y <= yb; y++) for (let z = za; z <= zb; z++) rawSet(x, y, z, 0); };
  const put = (xa, xb, ya, yb, za, zb, id) => { for (let x = xa; x <= xb; x++) for (let y = ya; y <= yb; y++) for (let z = za; z <= zb; z++) rawSet(x, y, z, id); };
  { const x0 = dgWall(0) + 1;                                                     // I · sunken bier pit
    air(x0 + 16, x0 + 22, G, G, M - 3, M + 3);
    air(x0 + 17, x0 + 21, G - 1, G - 1, M - 2, M + 2); air(x0 + 18, x0 + 20, G - 2, G - 2, M - 1, M + 1);
    rawSet(x0 + 19, G - 2, M, GS);
  }
  { const x0 = dgWall(1) + 1;                                                     // II · moats + a bridge
    for (const cx of [x0 + 13, x0 + 27]) for (let x = cx - 8; x <= cx + 8; x++) for (let z = M - 8; z <= M + 8; z++) {
      const dx = Math.abs(x - cx), dz = Math.abs(z - M), ch = Math.max(dx, dz);
      if (ch >= 6 && ch <= 7 && Math.abs(z - M) > 1) rawSet(x, G, z, WA);       // the moat (3 wide stone bridge left along the middle)
    }
  }
  { const x0 = dgWall(3) + 1;                                                     // IV · lane walls
    for (const z of [15, 29]) for (let x = x0 + 8; x <= x0 + 28; x++) {
      if ((x >= x0 + 12 && x <= x0 + 15) || (x >= x0 + 21 && x <= x0 + 24)) continue;     // gaps
      put(x, x, G + 1, G + 4, z, z, DS); if ((x - x0) % 5 === 0) rawSet(x, G + 5, z, GS);
    }
  }
};
NEW_MAPS.dungeon = genDungeon;
