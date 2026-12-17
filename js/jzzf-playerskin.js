// ===== jzzf-playerskin: YOU get a skin too (not default Steve) =====
// "Reaper": all-black hooded warlord. Black mask + hood with a glowing red visor, back spikes, spiked shoulder pads, a red-trimmed black jacket,
// black boots with red soles and a tattered black flame cape. (No crown any more: tougher, not royal.)
// You see it in third person (F5), the kill cam and replays, and everyone else sees it. Setting: CFG.playerSkin (default on).
if (CFG.playerSkin === undefined) CFG.playerSkin = true; DEF.playerSkin = true;
const PLAYER_LOOK = { seed: 'you', tone: '#caa07a', hair: 'beanie', hatCol: '#0b0b0e', hairCol: '#0b0b0e', mask: true, maskCol: '#0b0b0e', shades: false, beard: false, eye: '#ff2a2a',
  shirt: '#0b0b0e', outfit: 'jacket', accent: '#d01020', emblem: 'diamond', pants: '#0b0b0e', shoes: '#16161a', cape: '#0b0b0e', capeDesign: 3 };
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
    // reaper gear: glowing red visor, spikes down the back of the hood, spiked shoulder pads
    const blk = new THREE.MeshLambertMaterial({ color: 0x0a0a0d }), red = new THREE.MeshBasicMaterial({ color: 0xff1a1a }), steel = new THREE.MeshLambertMaterial({ color: 0x2a2a30 });
    e.mats.push(blk, red, steel);
    const hadd = (w, h, d, m, x, y, z, rx) => { const o = bx(w, h, d, m); o.position.set(x * PX, y * PX, z * PX); if (rx) o.rotation.x = rx; pr.head.add(o); return o; };
    hadd(8.4, 1.1, 0.5, red, 0, 0.6, 4.15);                                     // visor glow across the eyes (front of the face)
    for (let i = 0; i < 3; i++) hadd(1.2, 2.6 - i * 0.5, 1.2, blk, 0, 8.6 - i * 1.7, -(4.3 + i * 0.3), -0.5);   // spikes down the back of the hood
    for (const x of [-3.4, 3.4]) hadd(1, 2.2, 1, red, x, 9.8, 0);                // two short red horn-tips on the hood
    for (const [arm, sx] of [[pr.armL, -1], [pr.armR, 1]]) {
      if (!arm) continue;
      const pad = bx(5.2, 2.2, 5.2, steel); pad.position.set(0, 1.2 * PX, 0); arm.add(pad);
      for (const [x, z] of [[-1.4, -1.4], [1.4, 1.4]]) { const sp = bx(1.2, 3, 1.2, blk); sp.position.set(x * PX, 3 * PX, z * PX); arm.add(sp); }
      const tip = bx(0.9, 1, 0.9, red); tip.position.set(0, 4.8 * PX, 0); arm.add(tip);
    }
    const plate = bx(8.4, 3.2, 0.6, steel); plate.position.set(0, 20.2 * PX, 2.5 * PX); pr.body.add(plate);   // chest plate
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
