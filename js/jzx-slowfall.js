// ===== jzx-slowfall: you fall very slightly slower =====
// Your gravity is ~8% weaker while falling (a very slight difference). Only you, only when falling through air (not water/webs/gliding).
// Setting: CFG.slowFall (default on).
if (CFG.slowFall === undefined) CFG.slowFall = true; DEF.slowFall = true;
const SLOWFALL = 0.08;
const _travelSlowFall = travel;
travel = function (e) {
  const r = _travelSlowFall.apply(this, arguments);
  if (e && e.isPlayer && CFG.slowFall && e.vy < 0 && !e.onGround && !e.inWater && !e.inWeb && !e.gliding && !e.dead) e.vy += 0.08 * SLOWFALL;
  return r;
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botPunish')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botPunish');
  sec.rows.splice(i + 1, 0, ['slowFall', 'You fall very slightly slower', 'tg']);
})();
buildMenu();
