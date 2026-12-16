// ===== jzzf-playerskin: YOU get a skin too (not default Steve) =====
// "Dark King": black jacket with a gold trim, black mask + hood, glowing red eyes, a gold crown, black cape with flames, gold boots.
// You see it in third person (F5), the kill cam and replays, and everyone else sees it. Setting: CFG.playerSkin (default on).
if (CFG.playerSkin === undefined) CFG.playerSkin = true; DEF.playerSkin = true;
const PLAYER_LOOK = { seed: 'you', tone: '#caa07a', hair: 'beanie', hatCol: '#0b0b0e', hairCol: '#0b0b0e', mask: true, maskCol: '#0b0b0e', shades: false, beard: false, eye: '#ff2a2a',
  shirt: '#0b0b0e', outfit: 'jacket', accent: '#ffd23a', emblem: 'diamond', pants: '#0b0b0e', shoes: '#ffd23a', cape: '#0b0b0e', capeDesign: 3 };
const _makeModelPS = makeModel;
makeModel = function (e) {
  _makeModelPS(e);
  if (!e.isPlayer || !CFG.playerSkin || !e.parts || e._look) return;
  const L = e._look = Object.assign({}, PLAYER_LOOK), pr = e.parts, [skin, shirt, pants, shoe] = e.mats;
  try {
    if (skin) { skin.color.set(L.tone); skin.needsUpdate = true; }
    if (pants) pants.color.set(L.pants);
    if (shoe) shoe.color.set(L.shoes);
    const hm = pr.head.children.find(c => c.isMesh && Array.isArray(c.material));
    if (hm) { hm.material = lkHead(L); e.mats.push(...hm.material); }
    if (shirt) { shirt.map = lkCloth(L); shirt.color.set(0xffffff); shirt.needsUpdate = true; }
    const torso = pr.body.children.find(c => c.isMesh && c.material === shirt && c.geometry.parameters && Math.abs(c.geometry.parameters.height - 12 * PX) < 1e-4);
    if (torso) { const fm = new THREE.MeshLambertMaterial({ map: lkFront(L) }); e.mats.push(fm); torso.material = [shirt, shirt, shirt, shirt, fm, shirt]; }
    const cm = new THREE.MeshLambertMaterial({ map: lkCapeTex(L), side: THREE.DoubleSide }); e.mats.push(cm);
    const pivot = new THREE.Group(); pivot.position.set(0, 24 * PX, -2.8 * PX);
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(10 * PX, 16 * PX), cm); cape.position.y = -8 * PX; cape.rotation.y = Math.PI;
    pivot.add(cape); pr.body.add(pivot); pr.cape = pivot;
    // gold crown
    const g = new THREE.MeshLambertMaterial({ color: 0xf0c020 }); e.mats.push(g);
    const add = (w, h, d, x, y, z) => { const m = bx(w, h, d, g); m.position.set(x * PX, y * PX, z * PX); pr.head.add(m); };
    add(9.4, 2, 9.4, 0, 9.6, 0);
    for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6], [0, 0]]) add(1.6, 2.8, 1.6, x, 11.8, z);
  } catch (err) { /* never let a look break the player */ }
};
const _updateModelsPS = updateModels;
updateModels = function (alpha) {
  _updateModelsPS(alpha);
  const m = player; if (!m || !m.parts || !m.parts.cape || !m._look) return;
  const sp = Math.hypot(m.vx, m.vz), pr = m.parts, now = performance.now();
  pr.cape.visible = !m.gliding && !m.dead;
  pr.cape.rotation.x = lerp(pr.cape.rotation.x, 0.08 + Math.min(0.9, sp * 3.2) + (m.vy < -0.2 ? 0.3 : 0) + Math.sin(now / 260) * 0.04, 0.15);
};
