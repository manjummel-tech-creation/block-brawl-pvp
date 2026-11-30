// ===== je-teamtrim: team armour trims in team fights =====
// In Team fight every armour set gets a trim in its team's colour: red trim for the red team (yours), blue for the
// blue team. The trim is a pattern on the armour (vertical side stripes + a V chevron on the chest), so the armour still
// looks like diamond / netherite / iron etc. and you can tell friend from foe at a glance. Settings -> "Team armour trims".
// No trims in other modes. Not in Mafia (it has its own trims).
if (CFG.teamTrims === undefined) CFG.teamTrims = true; DEF.teamTrims = true;
const TEAM_TRIM = { red: 0xd83a3a, blue: 0x1c3ad8 };
const teamTrimCache = {};  // v2 pattern
function teamTrimTex(base, trim, piece) {
  const key = base + '|' + trim + '|' + piece; if (teamTrimCache[key]) return teamTrimCache[key];
  const c = cv(16), g = c.getContext('2d'), b = new THREE.Color(base), t = new THREE.Color(trim);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let k = 0.82 + Math.random() * 0.18; if (x === 0 || y === 0 || x === 15 || y === 15) k *= 0.75;
    let col = b;
    // vertical side stripes + a V chevron on the chest (an earlier design with horizontal stripes and a diamond looked like a flag)
    const stripe = x === 1 || x === 2 || x === 13 || x === 14;
    const cy = 3 + Math.abs(x - 7.5) * 0.9, emblem = piece === 'chest' && x > 2 && x < 13 && y >= cy && y < cy + 2.2;
    const side = piece !== 'chest' && (y === 7 || y === 8) && x > 2 && x < 13;
    if (stripe || emblem || side) { col = t; k = 0.88 + Math.random() * 0.12; }
    g.fillStyle = `rgb(${(col.r * 255 * k) | 0},${(col.g * 255 * k) | 0},${(col.b * 255 * k) | 0})`; g.fillRect(x, y, 1, 1);
  }
  const tx = new THREE.CanvasTexture(c); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
  return (teamTrimCache[key] = tx);
}
function applyTeamTrim(m) {
  if (!m || !m.armorMat || !m.parts) return;
  const A = ARMOR[m.armorBase || m.armor], trim = TEAM_TRIM[m.team];
  if (!A || !A.col || trim === undefined) return;
  const am = m.armorMat;
  // the chest plate gets its own material (with the emblem); everything else keeps sharing the armour material
  if (!m._trimChest) {
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: am.emissive ? am.emissive.getHex() : 0 });
    m.parts.body.children.forEach(o => { if (o.isMesh && o.material === am) o.material = cm; });
    m.mats.push(cm); m._trimChest = cm;
  }
  am.color.setHex(0xffffff); am.map = teamTrimTex(A.col, trim, 'rest'); am.needsUpdate = true;
  m._trimChest.map = teamTrimTex(A.col, trim, 'chest'); m._trimChest.needsUpdate = true;
}
const _startGameTrim = startGame;
startGame = function (...a) {
  const r = _startGameTrim(...a);
  if (game && !game.mafia && CFG.mode === 'teams' && CFG.teamTrims) for (const m of mobs) applyTeamTrim(m);
  return r;
};
G.startGame = startGame;
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'friendlyFire'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['teamTrims', 'Team armour trims (red / blue trim on everyone\'s armour in team fights)', 'tg']); return; } } })();
buildMenu();
