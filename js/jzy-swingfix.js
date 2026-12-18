// ===== jzy-swingfix: your swing animation no longer snaps back to the start =====
// Clicking while the last swing was still in its first half restarted the arm from zero (a visible jerk, "the swing feels weird").
// Now, like Minecraft, a new swing can only start once the current one is more than halfway done (or finished); clicks in between
// still attack, they just don't rewind the animation. Only affects your own view. Setting: CFG.swingFix (default on).
if (CFG.swingFix === undefined) CFG.swingFix = true; DEF.swingFix = true;
const _swingFix = swing;
swing = function (e) {
  if (CFG.swingFix && e && e.isPlayer && e.swingT > 3) return;
  return _swingFix(e);
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'slowFall')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'slowFall');
  sec.rows.splice(i + 1, 0, ['swingFix', 'Smooth sword swing (no restarting mid-swing)', 'tg']);
})();
buildMenu();
