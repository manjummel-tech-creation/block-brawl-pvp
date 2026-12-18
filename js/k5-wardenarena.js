// ===== k5-wardenarena: the Warden's throne hall is 40 blocks longer (77 long total): the dais + colossus move to the new far end, and the
//  new stretch is open floor with tall pillars to hide behind, low cover and two more diving perches. =====
const _genDungeonK5 = genDungeon;
genDungeon = function (seed) {
  _genDungeonK5(seed);
  const G = DG.G, TOP = G + DG.H, M = DG.MID, XT = DG.XTRA, x1 = dgWall(DG.N) - 1;
  const NB = B.NETHER_BRICK, OB = B.OBSIDIAN, GS = B.GLOWSTONE, DS = B.DEEPSLATE, WZ_ = WZ;
  const keep = [];                                                                // the dais + colossus (x1-14..x1), copied then moved east
  for (let x = x1 - 14; x <= x1; x++) for (let y = G + 1; y <= G + 27; y++) for (let z = 0; z < WZ_; z++) { const id = getB(x, y, z); if (id) keep.push([x, y, z, id]); }
  for (let x = x1 - 14; x <= x1 + XT; x++) for (let y = G + 1; y <= TOP; y++) for (let z = 2; z <= WZ_ - 3; z++) rawSet(x, y, z, 0);
  for (const [x, y, z, id] of keep) if (z < 2 || z > WZ_ - 3) rawSet(x, y, z, id);        // anything that was buried in the side walls stays
  const cx2 = x1 + 20;
  for (let x = x1 + 1; x <= x1 + XT; x++) for (let z = 2; z <= WZ_ - 3; z++) {          // floor: nether-brick border, a ritual ring, checker bands
    const d = Math.hypot(x - cx2, z - M);
    let id = NB;
    if (x === x1 + XT || z === 2 || z === WZ_ - 3) id = NB;
    else if ((d > 10 && d < 11.2) || (d > 5 && d < 6)) id = OB;
    else if (d < 5) id = ((Math.floor(d) % 2) ? B.WOOL_R : NB);
    rawSet(x, G, z, id);
  }
  for (const [x, y, z, id] of keep) if (z >= 2 && z <= WZ_ - 3) rawSet(x + XT, y, z, id);   // dais + colossus at the new end
  for (let x = x1 - 14 + XT; x <= x1 + XT; x++) for (let z = 2; z <= WZ_ - 3; z++) if (getB(x, G, z) !== NB && getB(x, G, z) !== OB) rawSet(x, G, z, NB);
  const pillar = (px, pz) => { for (let y = G + 1; y <= TOP - 1; y++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) rawSet(px + a, y, pz + b, y % 8 === 0 ? GS : OB); };
  for (const px of [x1 + 8, x1 + 20, x1 + 32]) for (const pz of [M - 10, M + 9]) pillar(px, pz);   // tall cover
  for (const [cx, cz] of [[x1 + 14, M - 3], [x1 + 14, M + 3], [x1 + 26, M - 3], [x1 + 26, M + 3]]) { rawSet(cx, G + 1, cz, NB); rawSet(cx, G + 2, cz, NB); }   // low blocks
  for (const x of [x1 + 6, x1 + 18, x1 + 30]) for (const z of [M - 14, M, M + 14]) for (let y = TOP - 2; y <= TOP; y++) rawSet(x, y, z, GS);   // light
  for (const [tx, tz] of [[x1 + 12, 7], [x1 + 12, WZ_ - 8], [x1 + 28, 7], [x1 + 28, WZ_ - 8]]) {   // perches (same shape as the old ones)
    const PH = G + 7; DG.perches.push([tx + 0.5, PH + 1, tz + 0.5]);
    for (let x = tx - 1; x <= tx + 1; x++) for (let y = G + 1; y < PH; y++) for (let z = tz - 1; z <= tz + 1; z++) rawSet(x, y, z, OB);
    for (let x = tx - 3; x <= tx + 3; x++) for (let z = tz - 3; z <= tz + 3; z++) rawSet(x, PH, z, NB);
    for (let i = 0; i < 7; i++) { const sx = tx - 4 - i; for (let y = G + 1; y <= PH - i; y++) { rawSet(sx, y, tz, NB); rawSet(sx, y, tz + (tz < M ? 1 : -1), NB); } }
  }
  DG.hallLen = x1 + XT;
};
NEW_MAPS.dungeon = genDungeon;
