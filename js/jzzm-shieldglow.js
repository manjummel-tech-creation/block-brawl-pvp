// ===== jzzm-shieldglow: shields stay readable at night =====
// The night in jzzl-sky dims all the lighting, which made shields (held by bots and the one in your hand) nearly black.
// Shields now get a self-lit glow that grows as it gets darker, so you can always see the pattern. Setting: CFG.shieldGlow (default on).
if (CFG.shieldGlow === undefined) CFG.shieldGlow = true; DEF.shieldGlow = true;
const _updateCameraSG = updateCamera;
updateCamera = function (alpha, dt) {
  _updateCameraSG(alpha, dt);
  const n = CFG.shieldGlow && typeof SKC !== "undefined" ? SKC.night || 0 : 0;
  const set = mt => { if (!mt || !mt.emissive) return; if (!mt.emissiveMap) { mt.emissiveMap = shieldTex; mt.needsUpdate = true; } mt.emissive.setScalar(CFG.shieldGlow ? 0.3 + 0.5 * n : 0); };
  set(vmShield.material);
  for (const m of mobs) { if (!m.mats || !m.parts || !m.parts.shieldPivot) continue; for (const mt of m.mats) if (mt && mt.map === shieldTex) set(mt); }
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'skyCycle')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'skyCycle');
  sec.rows.splice(i + 1, 0, ['shieldGlow', 'Shields glow a bit at night so they stay visible', 'tg']);
})();
buildMenu();
