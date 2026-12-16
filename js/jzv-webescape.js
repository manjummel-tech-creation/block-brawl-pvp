// ===== jzv-webescape: you can walk / back out of a cobweb almost at full speed =====
// In a web you used to move at 1/4 speed. Now YOU move at ~85% speed in any direction (so you can reverse straight out) and can jump
// out upward a lot faster. Bots are unchanged (they still get stuck). Setting: CFG.webEscape (default on).
if (CFG.webEscape === undefined) CFG.webEscape = true; DEF.webEscape = true;
const _moveWebEsc = move;
move = function (e, dx, dy, dz) {
  if (e && e.isPlayer && e.inWeb && CFG.webEscape && !(game && game.mafia)) { dx *= 3.4; dz *= 3.4; dy *= 8; }
  return _moveWebEsc(e, dx, dy, dz);
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'webBounce')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'webBounce');
  sec.rows.splice(i + 1, 0, ['webEscape', 'Walk out of cobwebs fast (you, not bots)', 'tg']);
})();
buildMenu();
