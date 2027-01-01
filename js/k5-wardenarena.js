// ===== k5-wardenarena: the Warden's throne hall is 18 blocks longer (55 long total): the dais + colossus move to the new far end, and the
//  new stretch is open floor with a little cover. =====
const _genDungeonK5 = genDungeon;
genDungeon = function (seed) {
  _genDungeonK5(seed);
  if (!(DG.XTRA > 0)) return;                                                     // XTRA = 0: the throne hall keeps its original size
  const G = DG.G, TOP = G + DG.H, M = DG.MID, XT = DG.XTRA, x1 = dgWall(DG.N) - 1;
  const NB = B.NETHER_BRICK, OB = B.OBSIDIAN, GS = B.GLOWSTONE, DS = B.DEEPSLATE, WZ_ = WZ;
  const keep = [];                                                                // the dais + colossus (x1-14..x1), copied then moved east
  for (let x = x1 - 14; x <= x1; x++) for (let y = G + 1; y <= G + 27; y++) for (let z = 0; z < WZ_; z++) { const id = getB(x, y, z); if (id) keep.push([x, y, z, id]); }
  for (let x = x1 - 14; x <= x1 + XT; x++) for (let y = G + 1; y <= TOP; y++) for (let z = 2; z <= WZ_ - 3; z++) rawSet(x, y, z, 0);
  for (const [x, y, z, id] of keep) if (z < 2 || z > WZ_ - 3) rawSet(x, y, z, id);        // anything that was buried in the side walls stays
  const cx2 = x1 + 8;
  for (let x = x1 + 1; x <= x1 + XT; x++) for (let z = 2; z <= WZ_ - 3; z++) {          // floor: nether-brick border, a ritual ring, checker bands
    const d = Math.hypot(x - cx2, z - M);
    let id = NB;
    if (x === x1 + XT || z === 2 || z === WZ_ - 3) id = NB;
    else if ((d > 7 && d < 8) || (d > 4 && d < 5)) id = OB;
    else if (d < 4) id = ((Math.floor(d) % 2) ? B.WOOL_R : NB);
    rawSet(x, G, z, id);
  }
  for (const [x, y, z, id] of keep) if (z >= 2 && z <= WZ_ - 3) rawSet(x + XT, y, z, id);   // dais + colossus at the new end
  for (let x = x1 - 14 + XT; x <= x1 + XT; x++) for (let z = 2; z <= WZ_ - 3; z++) if (getB(x, G, z) !== NB && getB(x, G, z) !== OB) rawSet(x, G, z, NB);
  for (const [cx, cz] of [[x1 + 2, M - 6], [x1 + 2, M + 6]]) { rawSet(cx, G + 1, cz, NB); rawSet(cx, G + 2, cz, NB); }   // a couple of low blocks
  for (const x of [x1 + 3, x1 + 12]) for (const z of [M - 12, M + 12]) for (let y = TOP - 2; y <= TOP; y++) rawSet(x, y, z, GS);   // light
  DG.hallLen = x1 + XT;
};
NEW_MAPS.dungeon = genDungeon;
