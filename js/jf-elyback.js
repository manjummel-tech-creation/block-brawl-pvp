// ===== jf-elyback: the elytra is worn on the BACK =====
// The wings were attached to the front of the chest (+z is where the face and the held item are). They now hang from
// the shoulders behind the back, just outside the chestplate, and still spread open when gliding.
const _updateModelsElyBack = updateModels;
updateModels = function (alpha) {
  _updateModelsElyBack(alpha);
  for (const m of mobs) if (m._wings && m._wings.g.position.z > 0) m._wings.g.position.z = -3.2 * PX;
};
