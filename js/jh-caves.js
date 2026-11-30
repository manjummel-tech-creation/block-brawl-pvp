// ===== jh-caves: a big cave network in the Big Biome World (and Forest / Snowy Peaks / Desert Canyon) =====
// After the terrain is built, a cave network is carved through the rock: ~150 long winding tunnels at every depth that keep
// splitting into side branches (so they join up into one big system), ~40 wide cave mouths that start on the surface and
// slope down into it, and ~16 big caverns where tunnels pass. Caves never cut into bedrock, never open under lakes / rivers / the sea (no flooding) and leave the start
// area in the middle alone. Some cave floors get gravel, and the deepest caverns may have a small lava pool.
const CAVES = { worms: 150, mouths: 40, branch: 0.035, caverns: 16, startClear: 16 };
const _genWorldCaves = NEW_MAPS.world;
NEW_MAPS.world = function (seed) {
  _genWorldCaves(seed);
  carveCaves(seed);
  fillUnderLava();
};
// lava never floats on nothing: any air under a lava block becomes lava down to the floor (up to 4 deep), then stone
function fillUnderLava() {
  if (!B.LAVA) return;
  for (let x = 1; x < WX - 1; x++) for (let z = 1; z < WZ - 1; z++) for (let y = WY - 2; y > 1; y--) {
    if (getB(x, y, z) !== B.LAVA || getB(x, y - 1, z)) continue;
    let yy = y - 1, n = 0;
    while (yy > 1 && !getB(x, yy, z) && n < 4) { rawSet(x, yy, z, B.LAVA); yy--; n++; }
    if (yy > 1 && !getB(x, yy, z)) rawSet(x, yy, z, B.STONE);
    y = yy;                                                     // don't re-fill below what was just filled
  }
}
// the other big overworld maps get the same cave network (not the swamp: it's mostly water)
for (const k of ['forest', 'peaks', 'canyon']) if (NEW_MAPS[k]) { const g = NEW_MAPS[k]; NEW_MAPS[k] = function (seed) { g(seed); carveCaves(seed); fillUnderLava(); }; }
function carveCaves(seed) {
  srand(seed + 909);
  const H = spawns && spawns.H, SEA = 15;
  const topAt = (x, z) => H ? H[x * WZ + z] : topY(x, z);
  const cx = WX / 2, cz = WZ / 2;
  const carveable = id => id === B.STONE || id === B.DIRT || id === B.SANDSTONE || id === B.GRASS || id === B.SAND || id === B.SNOW || id === B.GRAVEL || id === B.COBBLE;
  const wet = (x, y, z) => { for (const [a, b, c] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 2, 0]]) { const id = getB(x + a, y + b, z + c); if (id === B.WATER || id === B.ICE || (B.LAVA && id === B.LAVA)) return true; } return false; };
  function blob(px, py, pz, r) {
    if (Math.hypot(px - cx, pz - cz) < CAVES.startClear + r) return;
    const R = Math.ceil(r);
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
      if (dx * dx + dy * dy * 1.6 + dz * dz > r * r) continue;                               // a bit flattened: walkable floors
      const x = Math.floor(px + dx), y = Math.floor(py + dy), z = Math.floor(pz + dz);
      if (x < 2 || z < 2 || x >= WX - 2 || z >= WZ - 2 || y < 2 || y >= WY - 2) continue;
      if (!carveable(getB(x, y, z)) || wet(x, y, z)) continue;
      if (topAt(x, z) <= SEA && y >= topAt(x, z) - 3) continue;                              // never open under water
      rawSet(x, y, z, 0);
      // anything that was standing on the carved block (flowers, grass) would float: clear it too
      const up = getB(x, y + 1, z); if (up && BL[up] && !BL[up].solid && up !== B.WATER && up !== B.LAVA) rawSet(x, y + 1, z, 0);
    }
  }
  const floorTouch = [];
  // a queue of worms: deep tunnels, plus wide cave mouths that start on the surface and dig down into the network;
  // every tunnel sometimes splits into a side branch, so they join up into one big system
  const Q = [];
  for (let tries = 0, w = 0; w < CAVES.worms + CAVES.mouths && tries < (CAVES.worms + CAVES.mouths) * 8; tries++) {
    const x = 6 + rnd() * (WX - 12), z = 6 + rnd() * (WZ - 12), top = topAt(Math.floor(x), Math.floor(z));
    if (top <= SEA + 1 || Math.hypot(x - cx, z - cz) < CAVES.startClear + 6) continue;
    const mouth = w >= CAVES.worms;
    Q.push(mouth ? { x, z, y: top + 1, yaw: rnd() * Math.PI * 2, pitch: -0.5 - rnd() * 0.2, r: 2.4 + rnd() * 0.8, len: 70 + ((rnd() * 70) | 0), mouth: true }
                 : { x, z, y: 3 + rnd() * Math.max(2, top - 8), yaw: rnd() * Math.PI * 2, pitch: (rnd() - 0.5) * 0.3, r: 1.5 + rnd() * 0.9, len: 90 + ((rnd() * 130) | 0) });
    w++;
  }
  let budget = 900;                                                                                   // max side branches
  while (Q.length) {
    const Wm = Q.pop(); let { x, y, z, yaw, pitch, r } = Wm;
    for (let i = 0; i < Wm.len; i++) {
      blob(x, y, z, r);
      x += Math.cos(yaw) * Math.cos(pitch); z += Math.sin(yaw) * Math.cos(pitch); y += Math.sin(pitch);
      yaw += (rnd() - 0.5) * 0.35; pitch = pitch * 0.9 + (rnd() - 0.5) * 0.16;
      if (Wm.mouth) { if (i < 14) pitch = Math.min(pitch, -0.35); else pitch = Math.max(pitch, -0.3); r = Math.max(1.6, r - 0.03); }
      if (y < 3) { y = 3; pitch = Math.abs(pitch) * 0.5; }
      const t = topAt(clamp(Math.floor(x), 0, WX - 1), clamp(Math.floor(z), 0, WZ - 1));
      if ((!Wm.mouth || i > 14) && y > t - 4) { y = t - 4; pitch = -Math.abs(pitch) - 0.05; }     // stay underground once in
      r = clamp(r + (rnd() - 0.5) * 0.25, 1.3, Wm.mouth && i < 14 ? 3.2 : 2.7);
      if (x < 4 || z < 4 || x > WX - 4 || z > WZ - 4) break;
      if (i % 25 === 24) floorTouch.push([x, y, z]);
      if (budget > 0 && i > 8 && rnd() < CAVES.branch) {
        budget--;
        Q.push({ x, y, z, yaw: yaw + (rnd() < 0.5 ? 1 : -1) * (0.8 + rnd() * 0.9), pitch: (rnd() - 0.5) * 0.5, r: Math.max(1.3, r * (0.7 + rnd() * 0.3)), len: 30 + ((rnd() * 70) | 0) });
      }
    }
  }
  // big caverns where tunnels pass
  for (let c = 0; c < CAVES.caverns && floorTouch.length; c++) {
    const [x, y, z] = floorTouch[(rnd() * floorTouch.length) | 0];
    const r = 4 + rnd() * 4;
    blob(x, y + 1, z, r);
    // small lava pool on the floor of a deep cavern
    if (B.LAVA && y < 9 && rnd() < 0.5) {
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        const xx = Math.floor(x + dx), zz = Math.floor(z + dz); let yy = Math.floor(y + 1);
        while (yy > 2 && !getB(xx, yy - 1, zz)) yy--;
        if (Math.hypot(dx, dz) < 1.8 && !getB(xx, yy, zz) && isSolid(getB(xx, yy - 1, zz))) rawSet(xx, yy - 1, zz, B.LAVA);
      }
    }
  }
  // gravel patches on cave floors
  if (B.GRAVEL) for (let i = 0; i < 400; i++) {
    const x = 3 + ((rnd() * (WX - 6)) | 0), z = 3 + ((rnd() * (WZ - 6)) | 0), t = topAt(x, z);
    for (let y = 3; y < t - 2; y++) if (!getB(x, y, z) && getB(x, y - 1, z) === B.STONE) { rawSet(x, y - 1, z, B.GRAVEL); break; }
  }
}
