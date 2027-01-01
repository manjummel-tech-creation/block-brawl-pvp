// ===== jzr-webbounce: you bounce off cobwebs instead of getting stuck =====
// When a player touches a cobweb they get flung back out of it: up about 1.5 blocks and away from the web
// (back the way they came if they ran straight in). For half a second after a bounce webs can't grab you, so
// you fly clear. The web stays where it is. Bots still get stuck in webs like before.
// Setting: CFG.webBounce (menu: "You bounce off cobwebs"). Not in Mafia.
if (CFG.webBounce === undefined) CFG.webBounce = true;
const WB = { up: 0.5, side: 0.42, immune: 10 };
const _updateFluidFlagsBounce = updateFluidFlags;
updateFluidFlags = function (e) {
  _updateFluidFlagsBounce(e);
  if (!e || !e.isPlayer || !CFG.webBounce || (game && game.mafia)) return;
  if (e._wbUntil && tick < e._wbUntil) { e.inWeb = false; return; }      // still flying clear of the last bounce
  if (!e.inWeb) return;
  // centre of the web cells we're touching
  const b = e.box(); let cx = 0, cz = 0, n = 0;
  for (let x = Math.floor(b[0] + 0.001); x <= Math.floor(b[3] - 0.001); x++) for (let y = Math.floor(b[1] + 0.001); y <= Math.floor(b[4] - 0.001); y++) for (let z = Math.floor(b[2] + 0.001); z <= Math.floor(b[5] - 0.001); z++)
    if (getB(x, y, z) === B.WEB) { cx += x + 0.5; cz += z + 0.5; n++; }
  let dx = 0, dz = 0;
  if (n) { dx = e.x - cx / n; dz = e.z - cz / n; }
  const hv = Math.hypot(e.vx || 0, e.vz || 0);
  if (Math.hypot(dx, dz) < 0.15) {                                        // dead centre: go back the way you came, else backwards from your look
    if (hv > 0.02) { dx = -e.vx; dz = -e.vz; } else { const yw = (e.yaw || 0) * DEG; dx = Math.sin(yw); dz = -Math.cos(yw); }
  }
  const l = Math.hypot(dx, dz) || 1;
  e.vx = dx / l * WB.side; e.vz = dz / l * WB.side;
  e.vy = WB.up;
  e.onGround = false; e.fallDistance = 0; e.inWeb = false;
  e._wbUntil = tick + WB.immune;
  if (e._kbAirT) e._kbAirT = 0;                                           // a bounce isn't an enemy knock-up, you can still hit
  sfx('step', e.x, e.y, e.z, 1);
  burst(e.x, e.y + 0.6, e.z, 8, '#eeeeee', 2, 0.4, 0.06, 8);
};
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botLandWeb')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botLandWeb');
  sec.rows.splice(i + 1, 0, ['webBounce', 'You bounce off cobwebs (bots still get stuck)', 'tg']);
})();
buildMenu();
