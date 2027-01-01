// ================= LUNGE GLITCH (swap items = lunge again) =================
// Like an attribute swap: lunge (R, or right-click the spear), then swap to ANY other hotbar slot while the lunge is still going
// (or within 0.5 s after it ends) and the lunge cooldown is wiped on the spot, air-lunge included. Lunge again straight away,
// swap again, lunge again... as many in a row as you can keep up. One reset per lunge (a swap with no lunge in flight does nothing).
// It stacks with the spear-mace swap: lunge -> swap to the mace for the smash -> that same swap resets the lunge -> lunge again.
// Settings -> "Lunge glitch".
if (CFG.lungeGlitch === undefined) CFG.lungeGlitch = true; DEF.lungeGlitch = true;
const LG_WINDOW = 10;                                          // ticks after the 9-tick lunge in which a swap still resets it
let lgFlashT = -1e9;
const _startDashGlitch = startDash;
startDash = function (p) {
  const cd0 = p.dashCD;
  _startDashGlitch(p);
  if (p.dashCD !== cd0) {                                      // a lunge really started
    p._lgUntil = tick + 9 + LG_WINDOW; p._lgUsed = false;
    if (tick - (p._lgLast || -999) > 90) p._lgChain = 0;
    p._lgLast = tick;
  }
};
const _playerControlGlitch = playerControl;
playerControl = function (p) {
  _playerControlGlitch(p);
  if (p._lgSel === undefined) p._lgSel = p.sel;
  if (p.sel !== p._lgSel) {                                    // you swapped hotbar slots
    if (CFG.lungeGlitch && !p.dead && p._lgUntil >= tick && !p._lgUsed && (p.dashCD || 0) > tick) {
      p._lgUsed = true; p.dashCD = 0; p.airDashed = false;
      p._lgChain = (p._lgChain || 0) + 1; lgFlashT = performance.now();
      sfx('ding', p.x, p.y, p.z, 0.5);
      burst(p.x, p.y + 1, p.z, 10, ['#ffffff', '#9fc0ff', '#ffd23a'], 2.2, 0.35, 0.06, 2);
    }
    p._lgSel = p.sel;
  }
};
const _drawHUDGlitch = drawHUD;
drawHUD = function (a) {
  _drawHUDGlitch(a);
  const p = player; if (state !== 'play' || !p || p.dead || !CFG.lungeGlitch) return;
  if (performance.now() - lgFlashT < 700) txt(`LUNGE RESET${p._lgChain > 1 ? '  x' + p._lgChain : ''}`, W / 2, H / 2 + 134, 22, '#9fffd0', 'center');
  else if (p._lgUntil >= tick && !p._lgUsed) txt('swap items = lunge again', W / 2, H / 2 + 134, 14, '#9fc0ff', 'center');
};
const _startGameGlitch = startGame;
startGame = function () { _startGameGlitch(); for (const m of mobs) { m._lgUntil = 0; m._lgUsed = false; m._lgChain = 0; m._lgSel = undefined; } };
G.startGame = startGame;
(function () {
  for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'shield'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['lungeGlitch', 'Lunge glitch (swap items right after a lunge = lunge again)', 'tg']); break; } }
})();
buildMenu();
