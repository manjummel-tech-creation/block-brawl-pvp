// ===== jzzp-dungeon: DUNGEON mode, five trials in a dark, menacing stone dungeon, ending with THE WARDEN =====
// Pick Mode -> "Dungeon (5 trials + boss)". You start in the first chamber. Each trial is a chamber with a gate (obsidian) in front of the
// next one. Beat everyone in the chamber and the gate grinds open (row by row) so you can walk on; the next group is waiting behind it and
// wakes up when you step through. Stronger bots every trial:
//   I   Grunts    (3)  leather, stone sword, slow
//   II  Soldiers  (4)  chain, iron sword, a gapple
//   III Knights   (4)  iron + protection, sharper iron, 2 gapples
//   IV  Elites    (5)  diamond + protection, sharpened diamond sword, 3 gapples, a totem
//   V   THE WARDEN + 2 Guards: netherite, glowing red aura, 30% faster, huge, tougher (netherite, extra hearts, 4 totems), shrugs off knockback, always hunting you,
//       and every few seconds its aura PULSES: a red ring that shoves you back and hurts if you're within 5 blocks (faster as it loses totems).
// You heal a bit between trials. The dungeon walls can't be mined. Dark fog, no sky, and you carry a flickering torch.
// Setting: just pick the mode (offline only). CFG.dungeonAura = false turns the boss pulse off.
if (CFG.dungeonAura === undefined) CFG.dungeonAura = true; DEF.dungeonAura = true;
const DG = { G: 3, RW: 38, N: 6, WZ: 44, H: 28, GZ0: 19, GZ1: 25, GY1: 12, MID: 22, XTRA: 18 };   // floor, room pitch, trials, depth, interior height, gate z-range, gate top, middle z
const dgWall = k => DG.RW * k;                                                    // x of wall plane k (0 .. 5)
function genDungeon(seed) {
  srand(seed); allocWorld(dgWall(DG.N) + 1 + DG.XTRA, DG.G + DG.H + 16, DG.WZ); VOID_Y = -30;
  const G = DG.G, H = DG.H, TOP = G + H, DS = B.DEEPSLATE, NB = B.NETHER_BRICK, OB = B.OBSIDIAN, GS = B.GLOWSTONE, CB = B.COBBLE, WR = B.WOOL_R;
  const fill = (x0, x1, y0, y1, z0, z1, id) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) rawSet(x, y, z, id); };
  fill(0, WX - 1, 0, 2, 0, WZ - 1, B.BEDROCK);
  fill(0, WX - 1, G, WY - 1, 0, WZ - 1, DS);                                       // one huge block of rock...
  // statue helpers: a statue stands against a long wall (side +1 = south wall facing +z, -1 = north wall facing -z); u = sideways, f = distance from the back, y = height above the floor
  const stat = (cx, side, u, f, y, id) => rawSet(cx + u, G + y, side > 0 ? 2 + f : WZ - 3 - f, id);
  const box = (cx, side, u0, u1, f0, f1, y0, y1, id) => { for (let u = u0; u <= u1; u++) for (let f = f0; f <= f1; f++) for (let y = y0; y <= y1; y++) stat(cx, side, u, f, y, id); };
  function knight(cx, side, kind) {
    for (let z = 2; z <= 8; z++) for (let x = cx - 4; x <= cx + 4; x++) for (let y = G + 1; y <= G + 24; y++) { const zz = side > 0 ? z - 1 : WZ - z; if (z === 2 && Math.abs(x - cx) <= 3 && y <= G + 22) { rawSet(x, y, side > 0 ? 1 : WZ - 2, 0); } }   // alcove behind it
    box(cx, side, -3, 3, 0, 4, 1, 2, DS); box(cx, side, -3, 3, 0, 4, 3, 3, NB);       // plinth
    box(cx, side, -2, -1, 1, 3, 4, 9, DS); box(cx, side, 1, 2, 1, 3, 4, 9, DS);        // legs
    box(cx, side, -3, 3, 1, 3, 10, 11, CB);                                            // skirt / tabard
    box(cx, side, -3, 3, 1, 3, 12, 17, CB); box(cx, side, -1, 1, 3, 3, 13, 16, NB);   // torso with a chest plate
    box(cx, side, -5, 5, 1, 3, 16, 17, DS);                                            // shoulders
    box(cx, side, -5, -4, 1, 3, 10, 15, CB); box(cx, side, 4, 5, 1, 3, 10, 15, CB);   // arms
    box(cx, side, -2, 2, 1, 3, 18, 21, CB); box(cx, side, -2, 2, 3, 3, 19, 19, B.COBBLE);   // head / helm
    box(cx, side, -3, 3, 1, 3, 22, 22, DS); box(cx, side, 0, 0, 1, 3, 23, 25, DS);     // crest
    stat(cx, side, -1, 3, 20, GS); stat(cx, side, 1, 3, 20, GS);                       // glowing eyes
    if (kind === 'sword') { box(cx, side, 5, 5, 3, 4, 8, 24, CB); box(cx, side, 4, 6, 3, 4, 11, 11, DS); stat(cx, side, 5, 4, 12, GS); }   // great sword held in front
    else { box(cx, side, -7, -6, 3, 4, 8, 17, OB); box(cx, side, -7, -6, 3, 4, 12, 13, GS); box(cx, side, 5, 5, 3, 4, 8, 22, CB); }       // shield + spear
  }
  function demonColossus(x, cz) {                                                  // the huge horned demon behind the boss dais (east wall, facing west)
    const X = (f) => x - f, Zc = cz;
    const bx = (f0, f1, u0, u1, y0, y1, id) => { for (let f = f0; f <= f1; f++) for (let u = u0; u <= u1; u++) for (let y = y0; y <= y1; y++) rawSet(X(f), G + y, Zc + u, id); };
    bx(0, 5, -8, 8, 1, 2, DS); bx(0, 4, -4, -2, 3, 9, DS); bx(0, 4, 2, 4, 3, 9, DS);             // base + legs
    bx(0, 5, -6, 6, 10, 17, CB); bx(5, 5, -2, 2, 12, 16, NB); bx(5, 5, -1, 1, 13, 15, GS);       // torso, chest furnace
    bx(0, 5, -11, 11, 16, 19, DS);                                                               // huge shoulders
    bx(0, 4, -11, -9, 6, 15, CB); bx(0, 4, 9, 11, 6, 15, CB);                                    // arms
    bx(0, 4, -3, 3, 20, 24, CB); bx(4, 4, -3, 3, 21, 22, DS);                                    // head, brow
    bx(4, 5, -2, -1, 22, 22, GS); bx(4, 5, 1, 2, 22, 22, GS); bx(4, 4, -2, 2, 20, 20, GS);        // burning eyes + mouth
    for (let s of [-1, 1]) { for (let k = 0; k < 7; k++) bx(1, 3, s * (3 + k), s * (3 + k), 24 + k * 0.4 | 0, 25 + (k * 0.5 | 0), OB); }   // curved horns
    for (let s of [-1, 1]) for (let k = 0; k < 14; k++) bx(0, 0, s * (12 + k), s * (12 + k), 12 + (k * 0.8 | 0), 24 - (k * 0.3 | 0), k % 3 === 0 ? OB : DS);   // wings against the wall
  }
  DG.perches = [];
  const WA = B.WATER, LV = B.LAVA || B.OBSIDIAN, WB = B.WEB;
  for (let r = 0; r < DG.N; r++) {                                                // ...with five huge chambers carved out, each with its own theme
    const x0 = dgWall(r) + 1, x1 = dgWall(r + 1) - 1, boss = r === DG.N - 1, M = DG.MID;
    fill(x0, x1, G + 1, TOP, 2, WZ - 3, 0);
    for (let x = x0; x <= x1; x++) for (let z = 2; z <= WZ - 3; z++) {            // floor: big tiles, a nether-brick border and a red carpet between the gates
      rawSet(x, G, z, ((((x - x0) >> 2) + (z >> 2)) & 1) ? DS : CB);
      if (x === x0 || x === x1 || z === 2 || z === WZ - 3) rawSet(x, G, z, NB);
      if (!boss && z >= DG.GZ0 && z <= DG.GZ1) rawSet(x, G, z, (z === DG.GZ0 || z === DG.GZ1) ? NB : WR);
    }
    const pillar = (px, pz, banner) => {
      fill(px - 1, px + 1, G + 1, TOP, pz - 1, pz + 1, DS);
      fill(px - 2, px + 2, G + 1, G + 2, pz - 2, pz + 2, NB); fill(px - 2, px + 2, TOP - 1, TOP, pz - 2, pz + 2, DS);
      for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) rawSet(px + dx, TOP - 1, pz + dz, GS);
      if (banner) { const ib = pz < M ? 1 : -1; for (let y = TOP - 3; y >= G + 8; y--) { rawSet(px, y, pz + 2 * ib, WR); if (y >= G + 10) { rawSet(px - 1, y, pz + 2 * ib, WR); rawSet(px + 1, y, pz + 2 * ib, WR); } } }
    };
    const chand = (x, z, d) => { for (let y = TOP; y >= TOP - d; y--) rawSet(x, y, z, NB); const y = TOP - d - 1; for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) rawSet(x + dx, y, z + dz, GS); rawSet(x, y - 1, z, GS); };
    const pit = (xa, xb, za, zb, id, rim) => { for (let x = xa - 1; x <= xb + 1; x++) for (let z = za - 1; z <= zb + 1; z++) { const edge = x < xa || x > xb || z < za || z > zb; rawSet(x, G, z, edge ? rim : id); } };
    const arch = (px, z0, z1) => fill(px - 1, px + 1, TOP - 1, TOP, z0, z1, DS);
    const studs = () => { for (const z of [10, 17, 27, 34]) { rawSet(x0 - 1, G + 7, z, GS); rawSet(x1 + 1, G + 7, z, GS); } };
    studs();
    if (r === 0) {                                                                 // I · THE CRYPT: knight statues, sarcophagi, webs, great pillars
      for (const px of [x0 + 6, x0 + 14, x0 + 22, x0 + 30]) { for (const pz of [7, WZ - 8]) pillar(px, pz, true); arch(px, 7, WZ - 8); }
      for (const x of [x0 + 10, x0 + 18, x0 + 26]) for (const z of [M - 8, M, M + 8]) chand(x, z, 7);
      for (const x of [x0 + 10, x0 + 18, x0 + 26]) { knight(x, 1, 'sword'); knight(x, -1, 'shield'); }
      for (const x of [x0 + 8, x0 + 16, x0 + 24, x0 + 32]) for (const z of [13, WZ - 14]) { fill(x - 1, x + 1, G + 1, G + 2, z - 1, z + 1, DS); fill(x - 1, x + 1, G + 3, G + 3, z - 1, z + 1, NB); }
      for (const [x, z] of [[x0 + 2, 3], [x0 + 2, WZ - 4], [x1 - 2, 3], [x1 - 2, WZ - 4]]) for (let y = TOP - 1; y > TOP - 9; y--) { rawSet(x, y, z, WB); rawSet(x + (x < x0 + 5 ? 1 : -1), y, z, WB); }
    } else if (r === 1) {                                                          // II · THE FLOODED HALL: two big pools, slim pillars, a statue pair in the middle
      pit(x0 + 5, x1 - 5, 6, 14, WA, NB); pit(x0 + 5, x1 - 5, WZ - 15, WZ - 7, WA, NB);
      for (const px of [x0 + 9, x0 + 18, x0 + 27]) { pillar(px, 5, false); pillar(px, WZ - 6, false); arch(px, 5, WZ - 6); }
      for (const x of [x0 + 6, x0 + 14, x0 + 22, x0 + 30]) for (const z of [M - 4, M + 4]) chand(x, z, 11);
      knight(x0 + 18, 1, 'shield'); knight(x0 + 18, -1, 'sword');
      for (const x of [x0 + 11, x0 + 25]) for (const z of [17, 27]) { fill(x, x, G + 1, G + 3, z, z, DS); rawSet(x, G + 4, z, GS); }
    } else if (r === 2) {                                                          // III · THE FORGE: lava channels, chimneys, braziers, red banners
      pit(x0 + 4, x1 - 4, 8, 13, LV, OB); pit(x0 + 4, x1 - 4, WZ - 14, WZ - 9, LV, OB);
      for (const [cx, cz] of [[x0 + 8, 5], [x0 + 28, 5], [x0 + 8, WZ - 6], [x0 + 28, WZ - 6]]) { fill(cx - 2, cx + 2, G + 1, TOP, cz - 2, cz + 2, NB); fill(cx - 1, cx + 1, G + 1, G + 4, cz - 1, cz + 1, 0); rawSet(cx, G + 1, cz, GS); }
      for (const px of [x0 + 18]) { pillar(px, 16, true); pillar(px, WZ - 17, true); }
      for (const x of [x0 + 12, x0 + 24]) for (const z of [M - 6, M + 6]) { chand(x, z, 5); }
      for (const x of [x0 + 12, x0 + 18, x0 + 24]) for (const z of [M - 3, M + 3]) { fill(x, x, G + 1, G + 2, z, z, OB); rawSet(x, G + 3, z, GS); }
      knight(x0 + 18, 1, 'sword'); knight(x0 + 18, -1, 'sword');
    } else if (r === 3) {                                                          // IV · THE COLONNADE: a forest of pillars, low cover walls, webs
      for (const px of [x0 + 5, x0 + 12, x0 + 19, x0 + 26, x0 + 33]) for (const pz of [6, 12, 32, 38]) pillar(px, pz, false);
      for (const px of [x0 + 5, x0 + 12, x0 + 19, x0 + 26, x0 + 33]) { arch(px, 6, 12); arch(px, 32, 38); }
      for (const x of [x0 + 9, x0 + 16, x0 + 23, x0 + 30]) for (const z of [9, 35]) { fill(x, x, G + 1, G + 2, z - 2, z + 2, DS); }
      for (const x of [x0 + 9, x0 + 23]) for (const z of [15, 29]) { fill(x - 2, x + 2, G + 1, G + 2, z, z, NB); }
      for (const x of [x0 + 9, x0 + 16, x0 + 23, x0 + 30]) for (const z of [M - 9, M + 9]) chand(x, z, 9);
      for (const x of [x0 + 12, x0 + 19, x0 + 26]) for (let z = 17; z <= 27; z += 5) { rawSet(x, G + 2, z, WB); rawSet(x, G + 3, z, WB); }
      knight(x0 + 4, 1, 'sword'); knight(x0 + 4, -1, 'shield'); knight(x0 + 34, 1, 'shield'); knight(x0 + 34, -1, 'sword');
    } else if (r === 4) {                                                          // V · THE CHESSBOARD: a checkered floor, two twin plinths, slim pillars (the twins' room)
      for (let x = x0; x <= x1; x++) for (let z = 3; z <= WZ - 4; z++) if (!(z >= DG.GZ0 && z <= DG.GZ1 && (x < x0 + 4 || x > x1 - 4))) rawSet(x, G, z, ((((x - x0) / 3) | 0) + ((z / 3) | 0)) & 1 ? OB : NB);
      for (const pz of [M - 9, M + 9]) { fill(x0 + 14, x0 + 22, G + 1, G + 1, pz - 3, pz + 3, DS); fill(x0 + 15, x0 + 21, G + 2, G + 2, pz - 2, pz + 2, NB); rawSet(x0 + 18, G + 3, pz, GS); }
      for (const px of [x0 + 7, x0 + 29]) for (const pz of [9, WZ - 10]) pillar(px, pz, true);
      for (const px of [x0 + 7, x0 + 29]) arch(px, 9, WZ - 10);
      for (const x of [x0 + 10, x0 + 18, x0 + 26]) for (const z of [M - 4, M + 4]) chand(x, z, 9);
      knight(x0 + 18, 1, 'shield'); knight(x0 + 18, -1, 'shield');
    } else {                                                                       // VI · THE WARDEN'S THRONE: ritual circle, dais, colossus, and four high perches to dive from
      const mx = x0 + 17;
      for (let x = x0; x <= x1; x++) for (let z = 2; z <= WZ - 3; z++) {
        const d = Math.hypot(x - mx, z - M), an = Math.atan2(z - M, x - mx);
        if ((d > 12 && d < 13.2) || (d > 7.5 && d < 8.6) || (d < 14 && Math.abs(Math.sin(an * 4)) < 0.07 && d > 8.6)) rawSet(x, G, z, OB);
        else if (d < 7.5) rawSet(x, G, z, (Math.floor(d) % 2) ? WR : NB);
      }
      for (let st = 0; st < 3; st++) fill(x1 - 14 + st * 3, x1, G + 1, G + 1 + st, M - 11, M + 11, NB);
      fill(x1 - 5, x1, G + 1, G + 3, M - 11, M + 11, NB); fill(x1 - 5, x1 - 5, G + 3, G + 3, M - 11, M + 11, GS);
      for (const px of [x0 + 14, x0 + 22]) for (const pz of [14, WZ - 15]) pillar(px, pz, true);
      for (const px of [x0 + 14, x0 + 22]) arch(px, 14, WZ - 15);
      for (const [tx, tz] of [[x0 + 8, 7], [x0 + 8, WZ - 8], [x0 + 28, 7], [x0 + 28, WZ - 8]]) {     // perches: tower + platform + stairs (his dive spots)
        const PH = G + 7; DG.perches.push([tx + 0.5, PH + 1, tz + 0.5]);
        fill(tx - 1, tx + 1, G + 1, PH - 1, tz - 1, tz + 1, OB); fill(tx - 3, tx + 3, PH, PH, tz - 3, tz + 3, NB); fill(tx - 3, tx + 3, PH + 1, PH + 1, tz - 3, tz - 3, 0);
        for (const [ex, ez] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { fill(tx + ex, tx + ex, PH + 1, PH + 3, tz + ez, tz + ez, DS); rawSet(tx + ex, PH + 4, tz + ez, GS); }
        for (let i = 0; i < 7; i++) { const sx = tx + 4 + i; fill(sx, sx, G + 1, PH - i, tz, tz, NB); fill(sx, sx, G + 1, PH - i, tz + (tz < M ? 1 : -1), tz + (tz < M ? 1 : -1), NB); }
      }
      for (const x of [x0 + 11, x0 + 21, x0 + 31]) for (const z of [M - 6, M + 6]) if (Math.hypot(x - mx, z - M) > 8) chand(x, z, 13);
      knight(x0 + 18, 1, 'sword'); knight(x0 + 18, -1, 'sword');
      demonColossus(x1, M);
    }
  }
  DG.ledges = {};
  for (const r of [1, 3]) {                                                       // ambush niche: carved into the wall right above the gate (he stands on the lintel)
    const gx = dgWall(r);
    fill(gx, gx, G + 11, G + 15, DG.GZ0 - 1, DG.GZ1 + 1, 0);
    fill(gx - 1, gx - 1, G + 11, G + 15, DG.GZ0 - 1, DG.GZ1 + 1, DS); fill(gx + 1, gx + 1, G + 11, G + 15, DG.GZ0 - 1, DG.GZ1 + 1, DS);   // shutters: the niche looks like solid wall above the door
    DG.ledges[r] = [gx + 0.5, G + 11, DG.MID + 0.5];
  }
  for (let k = 0; k <= DG.N; k++) {                                                // the gates: obsidian, a glowstone arch, a lintel (k = 0 is the sealed entrance)
    const gx = dgWall(k); if (k > 0 && k < DG.N) { /* openable */ }
    fill(gx, gx, G + 1, DG.GY1, DG.GZ0, DG.GZ1, OB);
    fill(gx, gx, DG.GY1 + 1, DG.GY1 + 1, DG.GZ0 - 2, DG.GZ1 + 2, GS);
    fill(gx, gx, G + 1, DG.GY1 + 1, DG.GZ0 - 2, DG.GZ0 - 1, DS); fill(gx, gx, G + 1, DG.GY1 + 1, DG.GZ1 + 1, DG.GZ1 + 2, DS);
    if (k === DG.N) fill(gx, gx, G + 1, DG.GY1, DG.GZ0, DG.GZ1, OB);
  }
  spawns = []; for (let r = 0; r < DG.N; r++) for (const z of [10.5, DG.MID + 0.5, 34.5]) spawns.push([dgWall(r) + 5.5, G + 1, z]);
}
NEW_MAPS.dungeon = genDungeon;
ATMO.dungeon = { bg: 0x040104, fog: 0x0b0408, near: 6, far: 46, sky: false, tint: 0.8, light: 0.6 };
(function () {
  const m = MENU[0].rows.find(x => x[0] === 'map'); if (m && !m[3].some(o => o[0] === 'dungeon')) m[3].push(['dungeon', 'Dungeon (dark, 6 great halls)']);
  const r = MENU[0].rows.find(x => x[0] === 'mode'); if (r && !r[3].some(o => o[0] === 'dungeon')) r[3].push(['dungeon', 'Dungeon (5 trials + boss)']);
})();

const DG_SPECS = [
  // every champion has its own fight style (see jzzt-trialstyles.js) and hits you harder than normal (dmg)
  { room: 0, label: 'Grunt',   n: 1, skill: 0.62, aggro: 0.9,  armor: 'diamond',   prot: 2, tier: 'diamond',   sharp: 2, gap: 3, totems: 1, dmg: 1.3, style: 'brawler', title: 'the Brawler', names: ['Rotgut'],
    extra: [{ k: 'axe', tier: 'diamond', sharp: 1 }], shield: true },
  { room: 1, label: 'Soldier', n: 1, skill: 0.74, aggro: 0.95, armor: 'netherite', prot: 2, tier: 'netherite', sharp: 2, gap: 3, totems: 1, dmg: 1.5, style: 'hunter', title: 'the Hunter', names: ['Voss'], ambush: true,
    extra: [{ k: 'mace' }, { k: 'wind', n: 8 }, { k: 'pearl', n: 2 }], shield: true },
  { room: 2, label: 'Demolitionist', n: 1, skill: 0.80, aggro: 0.95, armor: 'netherite', prot: 3, tier: 'netherite', sharp: 2, gap: 4, totems: 2, dmg: 1.4, style: 'demo', title: 'the Demolitionist', names: ['Dyna'],
    extra: [{ k: 'mace' }, { k: 'wind', n: 12 }, { k: 'axe', tier: 'netherite', sharp: 2 }, { k: 'pearl', n: 2 }], shield: true },
  { room: 3, label: 'Elite',   n: 1, skill: 0.88, aggro: 1,    armor: 'netherite', prot: 3, tier: 'netherite', sharp: 3, gap: 4, totems: 2, dmg: 1.6, style: 'trapper', title: 'the Trapper', names: ['Kage'], ambush: true,
    extra: [{ k: 'mace' }, { k: 'wind', n: 8 }, { k: 'pearl', n: 4 }, { k: 'axe', tier: 'netherite', sharp: 2 }, { k: 'block', id: B.WEB, n: 14 }], shield: true },
  // the twins (room 5): two fighters whose styles work together (see jzzzz-twins.js): the Weaver webs you, the Breaker dives on you while you're stuck
  { room: 4, label: 'Weaver', n: 1, skill: 0.84, aggro: 1, armor: 'netherite', prot: 3, tier: 'netherite', sharp: 3, gap: 4, totems: 2, dmg: 1.3, style: 'trapper', title: 'the Weaver', names: ['Silk'],
    extra: [{ k: 'axe', tier: 'netherite', sharp: 2 }, { k: 'block', id: B.WEB, n: 24 }, { k: 'pearl', n: 2 }, { k: 'mace' }, { k: 'wind', n: 8 }], shield: true },
  { room: 4, label: 'Breaker', n: 1, skill: 0.86, aggro: 1, armor: 'netherite', prot: 3, tier: 'netherite', sharp: 3, gap: 4, totems: 2, dmg: 1.5, style: 'hunter', title: 'the Breaker', names: ['Maul'],
    extra: [{ k: 'mace' }, { k: 'wind', n: 16 }, { k: 'pearl', n: 2 }, { k: 'axe', tier: 'netherite', sharp: 2 }], shield: true },
  // the boss: a duel against the best player in the game
  { room: 5, label: 'THE WARDEN', n: 1, boss: true, skill: 1, aggro: 1, armor: 'netherite', prot: 3, tier: 'netherite', sharp: 4, gap: 5, totems: 4, dmg: 1.4, style: 'warden', title: 'guardian of the last trial', shield: true,
    extra: [{ k: 'mace' }, { k: 'wind', n: 24 }, { k: 'axe', tier: 'netherite', sharp: 2 }, { k: 'block', id: B.WEB, n: 10 }] }
];
// ---------- everyone is a named character with their own skin ----------
const DG_LOOKS = {
  Grunt:   [{ tone: '#7f9a6a', hair: 'bald', shirt: '#4a3a2a', outfit: 'tee', accent: '#2a2418', pants: '#2a2418', shoes: '#1a1410', eye: '#e8e8a0', cape: '#2a2418', capeDesign: 2 },
            { tone: '#9a8a6a', hair: 'short', hairCol: '#3a2a1a', shirt: '#5a4a3a', outfit: 'stripes', accent: '#3a2a1a', pants: '#2a2a22', shoes: '#1a1a14', eye: '#2a1a0a', beard: true, cape: '#3a2a1a', capeDesign: 2 },
            { tone: '#8a7a9a', hair: 'mohawk', hairCol: '#2a2a2a', shirt: '#3a3a44', outfit: 'camo', accent: '#6a2a2a', pants: '#26262e', shoes: '#16161a', eye: '#ff6a2a', cape: '#2a2a32', capeDesign: 2 }],
  Soldier: [{ tone: '#c69c7b', hair: 'cap', hatCol: '#5a5a62', shirt: '#7a2020', outfit: 'jacket', accent: '#ffd23a', pants: '#3a3a42', shoes: '#26262a', eye: '#2a1a0a', cape: '#7a2020', capeDesign: 0 },
            { tone: '#a8764f', hair: 'cap', hatCol: '#5a5a62', shirt: '#7a2020', outfit: 'jacket', accent: '#ffd23a', pants: '#3a3a42', shoes: '#26262a', eye: '#1a1a1a', beard: true, cape: '#5a1414', capeDesign: 0 },
            { tone: '#e6b893', hair: 'cap', hatCol: '#6a6a72', shirt: '#6a1a1a', outfit: 'jacket', accent: '#e8e8e8', pants: '#34343c', shoes: '#26262a', eye: '#2a5aff', cape: '#7a2020', capeDesign: 1 },
            { tone: '#8a5a3c', hair: 'cap', hatCol: '#5a5a62', shirt: '#7a2020', outfit: 'jacket', accent: '#ffd23a', pants: '#3a3a42', shoes: '#26262a', eye: '#2a1a0a', cape: '#5a1414', capeDesign: 0 }],
  Knight:  [{ tone: '#c69c7b', hair: 'short', hairCol: '#3b2414', shirt: '#8a8a95', outfit: 'jacket', accent: '#ffffff', pants: '#4a4a52', shoes: '#3a3a3a', eye: '#2a5aff', cape: '#2040b0', capeDesign: 0 },
            { tone: '#e6b893', hair: 'long', hairCol: '#d8c070', shirt: '#9a9aa5', outfit: 'jacket', accent: '#ffd23a', pants: '#4a4a52', shoes: '#3a3a3a', eye: '#2a8a4a', cape: '#a02020', capeDesign: 0 },
            { tone: '#a8764f', hair: 'buzz', hairCol: '#1a1008', shirt: '#7a7a88', outfit: 'jacket', accent: '#ffffff', pants: '#3a3a42', shoes: '#2a2a2a', eye: '#1a1a1a', beard: true, cape: '#202a60', capeDesign: 0 },
            { tone: '#c69c7b', hair: 'short', hairCol: '#6a3a1a', shirt: '#8a8a95', outfit: 'jacket', accent: '#b0202a', pants: '#4a4a52', shoes: '#3a3a3a', eye: '#2a5aff', cape: '#2a2a2a', capeDesign: 0 }],
  Demolitionist: [{ tone: '#c69c7b', hair: 'cap', hatCol: '#e8a020', shades: true, shirt: '#c05a10', outfit: 'jacket', accent: '#ffd23a', pants: '#3a2a1a', shoes: '#1a1208', eye: '#2a1a0a', beard: true, cape: '#c02020', capeDesign: 3 }],
  Elite:   [{ tone: '#c69c7b', hair: 'beanie', hatCol: '#1c3a22', mask: true, maskCol: '#1a1a1a', eye: '#8aff6a', shirt: '#15281a', outfit: 'hoodie', accent: '#8aff6a', pants: '#10180f', shoes: '#0f1a0f', cape: '#1c3a22', capeDesign: 0 },
            { tone: '#8a5a3c', hair: 'mohawk', hairCol: '#4ad8ff', shades: true, acc: 'spikes', shirt: '#101820', outfit: 'tracksuit', accent: '#4ad8ff', pants: '#101820', shoes: '#4ad8ff', cape: '#101820', capeDesign: 2 },
            { tone: '#e8e0e8', hair: 'short', hairCol: '#0a0a0a', eye: '#ff2a2a', shirt: '#14141a', outfit: 'jacket', accent: '#b0202a', pants: '#14141a', shoes: '#0a0a0a', cape: '#7a0a1a', capeDesign: 1 },
            { tone: '#e6b893', hair: 'cap', hatCol: '#b0202a', hairCol: '#1a1008', eye: '#2a1a0a', shirt: '#1a1a22', outfit: 'jacket', accent: '#b0202a', pants: '#101018', shoes: '#101018', cape: '#b0202a', capeDesign: 2 },
            { tone: '#2a2a30', hair: 'beanie', hatCol: '#0b0b0e', mask: true, maskCol: '#0b0b0e', eye: '#ff2a2a', shirt: '#0b0b0e', outfit: 'jacket', accent: '#3a0a0a', pants: '#0b0b0e', shoes: '#0b0b0e', cape: '#0b0b0e', capeDesign: 2 }],
  Weaver:  [{ tone: '#e6b893', hair: 'long', hairCol: '#d8d8e8', eye: '#8a5aff', shirt: '#2a1a4a', outfit: 'hoodie', accent: '#b08aff', pants: '#1a1230', shoes: '#120c22', cape: '#3a2a6a', capeDesign: 1 }],
  Breaker: [{ tone: '#8a5a3c', hair: 'buzz', hairCol: '#0a0a0a', eye: '#ff6a2a', beard: true, shirt: '#3a1a10', outfit: 'jacket', accent: '#ff8a2a', pants: '#1a1210', shoes: '#0e0a08', cape: '#5a2210', capeDesign: 2 }],
  'THE WARDEN': [{ tone: '#8a1414', hair: 'mohawk', hairCol: '#1a0a08', eye: '#ffd23a', acc: 'horns', shirt: '#14080a', outfit: 'jacket', accent: '#ff3a1a', pants: '#1a0808', shoes: '#0a0404', cape: '#3a0a0a', capeDesign: 3 }]
};
const _botLookDG = botLook;
botLook = function (e) {
  const L = e._dgLook;
  if (!L) return _botLookDG(e);
  return Object.assign({ seed: e.name, hairCol: '#0a0a0a', hatCol: '#101014', eye: '#2a1a0a', hair: 'short', shades: false, mask: false, maskCol: '#1a1a1a', beard: false, emblem: 'star', acc: null, look: e.name }, L);
};
const DG_TRIAL = ['I · THE BRAWLER', 'II · THE HUNTER', 'III · THE DEMOLITIONIST', 'IV · THE TRAPPER', 'V · THE TWINS', 'VI · THE WARDEN'];
let DNG = null;                                                                    // { cleared:[..], pending, torch, aura..., }
const dgRoomOf = x => clamp(Math.floor(x / DG.RW), 0, DG.N - 1);
const dgBots = () => mobs.filter(m => m._dg);

const _startGameDG = startGame;
startGame = function (...a) {
  dgCleanup();
  if (CFG.mode !== 'dungeon' || (typeof NET !== 'undefined' && NET.role)) { DNG = null; return _startGameDG(...a); }
  const total = DG_SPECS.reduce((s, p) => s + p.n, 0);
  const keep = { mode: CFG.mode, bots: CFG.bots, allies: CFG.allies, win: CFG.win, map: CFG.map, killcam: CFG.killcam };
  Object.assign(CFG, { mode: 'teams', bots: total, allies: 0, win: 'last', map: 'dungeon' });
  try { _startGameDG(...a); } finally { Object.assign(CFG, keep); }
  if (!game) return;
  const bots = mobs.filter(m => !m.isPlayer);
  DNG = { opened: [], doors: {}, bossBar: null, pulseAt: 0, ring: null, aura: null, glow: null, torch: null, vig: null, started: tick, door: [], seal: {}, intro: 0 };
  let bi = 0;
  const G = DG.G;
  for (const sp of DG_SPECS) {
    for (let i = 0; i < sp.n; i++) {
      const b = bots[bi++]; if (!b) break;
      b._dg = { room: sp.room, spec: sp, wait: sp.room > 0, boss: !!sp.boss }; b.boss = !!sp.boss;
      b.team = 'blue'; b.teamCol = '#ff6060'; b.name = sp.boss ? sp.label : (sp.names && sp.names[i]) || `${sp.label} ${i + 1}`;
      const looks = DG_LOOKS[sp.label]; b._dgLook = looks ? looks[i % looks.length] : null; b._look = null;
      b.skill = sp.skill; b.aggro = sp.aggro; b.armor = sp.armor; b.prot = sp.prot; b.totemsMax = sp.totems; b.arrows = 0;
      const inv = [{ k: 'sword', tier: sp.tier, sharp: sp.sharp }]; for (const x of (sp.extra || [])) inv.push(JSON.parse(JSON.stringify(x))); if (sp.gap) inv.push({ k: 'gapple', n: sp.gap });
      if (sp.shield) b.shield = true;
      while (inv.length < 9) inv.push(null);
      b.inv = inv; b.kitProto = JSON.parse(JSON.stringify({ inv, arrows: 0 })); b.ai.weaponSlot = 0; b.select(0);
      // model again with the right armour
      if (b.parts) scene.remove(b.parts.root); b.mats = []; makeModel(b); drawTag(b); setHeldVisual(b);
      if (typeof botTotemSetup === 'function') botTotemSetup(b);
      if (typeof botOffInit === 'function') botOffInit(b);
      // stand in its chamber (east half), away from the statues and pillars
      const x0 = dgWall(sp.room) + 1;
      if (sp.boss) spawnPoint(b, [dgWall(sp.room + 1) - 4, G + 1, DG.MID + 0.5]);
      else if (sp.ambush && DG.ledges[sp.room]) { spawnPoint(b, DG.ledges[sp.room]); b._dg.ambush = true; }
      else if (!b._dg.ambush) for (let t = 0; t < 60; t++) {
        const x = x0 + 12 + Math.random() * 22, z = (sp.room === 1 || sp.room === 2) ? 17 + Math.random() * 11 : 11 + Math.random() * 23;
        let clear = true; for (const [ox, oz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (getB(Math.floor(x) + ox, G + 1, Math.floor(z) + oz)) clear = false;
        if (!clear) continue;
        if (sp.room === 0 && Math.hypot(x - 4.5, z - DG.MID) < 14) continue;
        spawnPoint(b, [x, G + 1, z]); break;
      }
      b.yaw = 90; b.pyaw = 90;
      if (sp.boss) b.parts.root.scale.set(1.2, 1.2, 1.2);
    }
  }
  spawnPoint(player, [4.5, G + 1, DG.MID + 0.5]); player.yaw = player.pyaw = -90; player.pitch = 0;
  dgAtmosphere();
  feed('DUNGEON: four duels, a two-on-one, then the Warden. Win to open the next gate.', '#ff6a4a');
  centerMsg('TRIAL I', 'THE GRUNTS');
  setTimeout(() => { if (game && !game.over && DNG) centerMsg('', ''); }, 2200);
};
G.startGame = startGame;

function dgAtmosphere() {
  scene.background.setHex(0x040104); scene.fog.color.setHex(0x0b0408); scene.fog.near = 6; scene.fog.far = 44;
  DNG.torch = new THREE.PointLight(0xff8a3a, 1.25, 30, 1.4); scene.add(DNG.torch);
  DNG.glow = new THREE.PointLight(0xff1a1a, 0, 40, 1.3); scene.add(DNG.glow);
  DNG.aura = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff1a1a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  DNG.aura.visible = false; scene.add(DNG.aura);
  DNG.ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  DNG.ring.rotation.x = -Math.PI / 2; DNG.ring.visible = false; scene.add(DNG.ring); DNG.ringT = 99;
  if (!document.getElementById('dgVig')) {
    const v = document.createElement('div'); v.id = 'dgVig';
    v.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 38%,rgba(0,0,0,.78) 100%);display:none';
    document.body.insertBefore(v, document.querySelector('#hud'));
  }
  document.getElementById('dgVig').style.display = 'block';
}
function dgCleanup() {
  if (DNG) for (const o of [DNG.torch, DNG.glow, DNG.aura, DNG.ring]) if (o) scene.remove(o);
  const v = document.getElementById('dgVig'); if (v) v.style.display = 'none';
}
const _toMenuDG = toMenu;
toMenu = function () { dgCleanup(); DNG = null; _toMenuDG(); };

// ---------- no loot drops in the dungeon: the gear is just how hard each trial is ----------
const _spawnDropDG = spawnDrop;
spawnDrop = function (...a) { if (DNG) return; return _spawnDropDG(...a); };

// ---------- the walls are solid rock: only the gates can open ----------
let dgAllow = false;
const _setBDG = setB;
setB = function (x, y, z, id) {
  if (DNG && !dgAllow && id === 0) { const b = getB(x, y, z); if (b === B.DEEPSLATE || b === B.OBSIDIAN || b === B.GLOWSTONE || b === B.BEDROCK || b === B.NETHER_BRICK) return; }
  return _setBDG(x, y, z, id);
};

// the ambusher leaps off its ledge: mace out, steered onto you by the normal mace-dive logic
function dgAmbush(b) {
  const mi = b.inv.findIndex(i => i && i.k === 'mace'); if (mi < 0) return;
  const gx = dgWall(b._dg.room);                                                     // the shutter crumbles first
  dgAllow = true; try { for (let y = DG.G + 11; y <= DG.G + 15; y++) for (let z = DG.GZ0 - 1; z <= DG.GZ1 + 1; z++) setB(gx + 1, y, z, 0); } finally { dgAllow = false; }
  burst(gx + 1.5, DG.G + 13, DG.MID + 0.5, 24, ['#555555', '#777777', '#3a2a4a'], 2, 0.6, 0.12, 4); sfx('place', gx + 1, DG.G + 13, DG.MID, 1);
  b._dg.sprung = true; b._bs = { x: player.x, y: player.y, z: player.z, vis: 99, lost: 0, next: 0 };   // it has eyes on you from the moment it leaps
  const T = 15, px = player.x + (player.vx || 0) * T, pz = player.z + (player.vz || 0) * T;                  // where you'll be when he lands
  const dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(0.34, d / T);
  b.x = gx + 1.9; b.z = clamp(b.z + clamp(dz, -1, 1) * 0.8, DG.GZ0 + 0.5, DG.GZ1 + 0.5);   // always out into the hall (never back into the wall) b.vx = dx / d * sp; b.vz = dz / d * sp; b.vy = 0.12; b.onGround = false; b._macePh = 'dive'; b._diveMiss = null; b._ambushAt = tick; holdSlot(b, mi);
  sfx('swing', b.x, b.y, b.z, 0.9); burst(b.x, b.y + 1, b.z, 8, ['#444444', '#777777'], 1, 0.4, 0.1, 4);
}
// ambushers are patient: they watch the gate and leap when your predicted position is right under the niche
function dgAmbushWatch() {
  for (const b of dgBots()) {
    if (b._dg.ambush && !b._dg.wait && !b._dg.sprung && !b.dead && !player.dead) { dgAmbush(b); continue; }   // woken any other way (e.g. you hit it): it still leaps
    if (!b._dg.ambush || !b._dg.wait || b.dead || player.dead) continue;
    const gx = dgWall(b._dg.room), T = 15, px = player.x + (player.vx || 0) * T, inGate = player.z >= DG.GZ0 - 1 && player.z <= DG.GZ1 + 1;
    const spotted = player.pitch > 28 && player.x > gx - 3 && player.x < gx + 4 && inGate;               // you're looking right at him: no point waiting
    if (inGate && player.y < 9 && ((px > gx + 0.6 && px < gx + 3.2 && player.x > gx - 5.5 && player.x < gx + 3) || spotted || player.x > gx - 1.2)) { b._dg.wait = false; dgAmbush(b); }
  }
}

// ---------- gates ----------
function dgOpenGate(k) {                                                           // wall k, grind open from the top row down
  if (DNG.door[k]) return; DNG.door[k] = { y: DG.GY1, next: tick + 6 };
  feed(`The gate grinds open: trial ${DG_TRIAL[k]} waits beyond…`, '#c8a060');
}
function dgSealGate(k) { DNG.seal[k] = { y: DG.G + 1, next: tick + 4 }; feed('The gate slams shut behind you. No way out.', '#ff6a4a'); }
function dgGateTick() {
  const X = k => dgWall(k);
  for (let k = 0; k < DNG.door.length; k++) {
    const d = DNG.door[k]; if (!d || d.y <= DG.G || tick < d.next) continue;
    dgAllow = true; try { for (let z = DG.GZ0; z <= DG.GZ1; z++) if (getB(X(k), d.y, z) === B.OBSIDIAN) setB(X(k), d.y, z, 0); } finally { dgAllow = false; }
    burst(X(k) + 0.5, d.y + 0.5, DG.MID + 0.5, 16, ['#555555', '#888888', '#3a2a4a'], 2, 0.5, 0.1, 6); sfx('place', X(k), d.y, DG.MID, 0.8);
    d.y--; d.next = tick + 5;
  }
  for (const k in DNG.seal) {                                                    // sealing: fill the gate from the bottom up
    const d = DNG.seal[k]; if (d.y > DG.GY1 || tick < d.next) continue;
    for (let z = DG.GZ0; z <= DG.GZ1; z++) if (!getB(X(+k), d.y, z)) _setBDG(X(+k), d.y, z, B.OBSIDIAN);
    burst(X(+k) + 0.5, d.y + 0.5, DG.MID + 0.5, 12, ['#555555', '#3a2a4a'], 2, 0.5, 0.1, 6); sfx('place', X(+k), d.y, DG.MID, 0.8);
    d.y++; d.next = tick + 4;
  }
}
const _gameTickDG = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickDG();
  if (tick === t0 || !DNG || !game || game.over) return;
  dgGateTick(); dgAmbushWatch();
  // wake the waiting groups when you walk into their chamber (or hit them)
  for (const b of dgBots()) {
    if (!b._dg.wait || b.dead) continue;
    const inRoom = !player.dead && player.x > dgWall(b._dg.room) + (b.boss ? 3.5 : 0.3);
    if ((inRoom && !b._dg.ambush) || b.dmgTaken > 0) {
      b._dg.wait = false; b._bs = { x: player.x, y: player.y, z: player.z, vis: 99, lost: 0, next: 0 };   // champions notice you as soon as they wake
      if (b._dg.ambush) dgAmbush(b);
      if (b.boss) { dgSealGate(b._dg.room); sfx('death', b.x, b.y, b.z); }
      else if (!DNG['said' + b._dg.room]) { DNG['said' + b._dg.room] = 1; centerMsg('TRIAL ' + DG_TRIAL[b._dg.room], ''); setTimeout(() => { if (DNG && game && !game.over) centerMsg('', ''); }, 1800); }
    }
  }
  // a trial is beaten when everyone from that chamber is dead -> the gate to the next one opens
  for (let r = 0; r < DG.N - 1; r++) {
    if (DNG.opened[r]) continue;
    const grp = mobs.filter(m => m._dg && m._dg.room === r);
    if (grp.length && grp.every(m => m.dead) && !player.dead) {
      DNG.opened[r] = true; dgOpenGate(r + 1);
      player.health = Math.min(20, player.health + 8);
      centerMsg('TRIAL BEATEN', 'the gate opens'); sfx('win');
      setTimeout(() => { if (DNG && game && !game.over) centerMsg('', ''); }, 1800);
    }
  }
  // boss: ember aura + a shockwave you can jump
  const bo = mobs.find(m => m.boss && !m.dead);
  if (bo && !bo._dg.wait) {
    if (tick % 3 === 0) burst(bo.x + (Math.random() - 0.5), bo.y + 0.4 + Math.random() * 2, bo.z + (Math.random() - 0.5), 1, ['#ff2a2a', '#7a0aff', '#ffb04a'], 0.8, 0.9, 0.09, 1);
    const left = (bo.totemSpare || 0) + (offArr(bo)[0] && offArr(bo)[0].k === 'totem' ? 1 : 0), every = 64 - Math.min(3, 3 - left) * 8;   // 4 s, down to 2.5 s as it loses totems
    if (CFG.dungeonAura && game.countdown <= 0 && tick >= DNG.pulseAt && bo.onGround && !bo._macePh) {
      DNG.pulseAt = tick + every; DNG.wave = { t0: tick, x: bo.x, y: bo.y, z: bo.z, hit: false }; DNG.ringT = 0; DNG.ringAt = [bo.x, bo.y + 0.15, bo.z]; sfx('death', bo.x, bo.y, bo.z, 0.6);
    }
    const W = DNG.wave;
    if (W) {                                                                       // the ring is real: it hurts you only if it passes under your feet while you're on the ground
      const r = (tick - W.t0) * 0.55;
      if (r > 9) DNG.wave = null;
      else if (!W.hit && !player.dead) {
        const d = Math.hypot(player.x - W.x, player.z - W.z);
        if (Math.abs(d - r) < 0.9 && player.y - W.y < 1.2 && player.y - W.y > -2 && (player.onGround || player.y - W.y < 0.35)) { W.hit = true; hurt(player, 3.5, { kind: 'explosion', att: bo || player, bypass: true }); knockback(player, 0.8, W.x - player.x, W.z - player.z); }
      }
    }
  }
};
// ---------- the Warden is a touch quicker and a bit hard to knock around (no damage padding) ----------
const _dealDamageDG = dealDamage;
dealDamage = function (t, amt, src) {
  if (t === player && src && src.att && src.att._dg) { amt *= src.att._dg.spec.dmg || 1; if (t.inWeb) amt *= 2; if (!src.att.boss && amt > 17) amt = 17; }   // dungeon enemies hit harder, and you're done for in a cobweb   // a mace ambush hurts, but doesn't one-shot a full-health player
  return _dealDamageDG(t, amt, src);
};
const _knockbackDG = knockback;
knockback = function (t, s, xr, zr) { _knockbackDG(t, t.boss && DNG ? s * 0.7 : s, xr, zr); };
const _moveRelDG = moveRelative;
moveRelative = function (e, strafe, forward, factor) { _moveRelDG(e, strafe, forward, e.boss && DNG && e.onGround ? factor * 1.1 : factor); };
// bots: asleep until woken; once awake they always hunt you; the Warden never flees or hides
const _botTickDG = botTick;
botTick = function (b) {
  if (!DNG || !b._dg || b.dead) return _botTickDG(b);
  if (b._dg.wait) { b.in = { f: 0, s: 0, jump: false }; b.sprinting = false; b.sneaking = false; return; }
  if (player && !player.dead) { b.ai.t = player; b.ai.retarget = 30; if (b.ai.x) b.ai.x.rt = 30; }
  if (b.boss && b.ai.x && (b.ai.x.plan === 'flee' || b.ai.x.plan === 'hide')) b.ai.x.plan = 'fight';
  return _botTickDG(b);
};
// no kill-cam spam for the small fry
const _dieDG = die;
die = function (t, src) {
  const kc = CFG.killcam;
  if (DNG && !t.isPlayer && !t.boss) CFG.killcam = false;
  try { _dieDG(t, src); } finally { CFG.killcam = kc; }
};
// torch flicker, boss aura + ring animation, vignette strength
const _updateModelsDG = updateModels;
updateModels = function (alpha) {
  _updateModelsDG(alpha);
  if (!DNG) return;
  const now = performance.now(), cp = camera.position;
  if (DNG.torch) { DNG.torch.position.set(cp.x, cp.y + 0.3, cp.z); DNG.torch.intensity = 1.15 + Math.sin(now / 90) * 0.12 + Math.sin(now / 37) * 0.08; }
  const bo = mobs.find(m => m.boss && !m.dead);
  if (DNG.aura) {
    DNG.aura.visible = false;      // no force-field bubble
    if (bo) { DNG.aura.position.set(bo.x, bo.y + 1.2, bo.z); const s = 1 + Math.sin(now / 160) * 0.08; DNG.aura.scale.set(s, s * 1.15, s); DNG.aura.material.opacity = 0.16 + 0.07 * Math.sin(now / 130); }
  }
  if (DNG.glow) { DNG.glow.intensity = bo && !bo._dg.wait ? 1.3 + Math.sin(now / 110) * 0.3 : 0; if (bo) DNG.glow.position.set(bo.x, bo.y + 1.5, bo.z); }
  if (DNG.ring) {
    const W = DNG.wave;
    if (W) { const r = Math.max(0.3, (tick - W.t0 + alpha) * 0.55); DNG.ring.visible = true; DNG.ring.position.set(W.x, W.y + 0.12, W.z); DNG.ring.scale.set(r, r, 1); DNG.ring.material.opacity = Math.max(0, 0.95 - r / 10); }
    else DNG.ring.visible = false;
  }
};
// HUD: which trial, who's left, the Warden's bar
const _drawHUDDG = drawHUD;
drawHUD = function (al) {
  _drawHUDDG(al);
  if (!DNG || !game || state !== 'play') return;
  const live = dgBots().filter(m => !m.dead), room = player && !player.dead ? dgRoomOf(player.x) : 0;
  const here = live.filter(m => m._dg.room === room && !m._dg.wait).length, gateOpen = room < DG.N - 1 && DNG.opened[room];
  txt(`TRIAL ${room + 1} / ${DG.N}`, W / 2, 84, 26, '#ff7a5a', 'center');
  txt(here ? `${here} left in this chamber` : gateOpen ? 'the gate is open: go on' : room >= DG.N - 1 && !live.length ? '' : 'wait…', W / 2, 106, 16, '#ffd0c0', 'center');
  const bo = mobs.find(m => m.boss && !m.dead);
  if (bo && !bo._dg.wait) {
    const g = hctx, w = 340, x = W / 2 - w / 2, y = 122, hp = clamp((bo.health + bo.absorption) / 20, 0, 1), tots = (bo.totemSpare || 0) + (offArr(bo)[0] && offArr(bo)[0].k === 'totem' ? 1 : 0);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 3, y - 3, w + 6, 16); g.fillStyle = '#7a0a0a'; g.fillRect(x, y, w, 10); g.fillStyle = '#ff2a2a'; g.fillRect(x, y, w * hp, 10);
    txt(`THE WARDEN   ${'☥'.repeat(Math.max(0, tots))}`, W / 2, y + 32, 20, '#ff9a8a', 'center');
  }
};
buildMenu();
