// ===== jzzr-cutscenes: short cinematic camera scenes (black bars, title card, press any key / click to skip) =====
//  - MATCH INTRO: right after the "get ready" screen, the camera sweeps over the arena in an orbit, swoops down and settles behind you, with a title card
//    (map, mode, who you're up against). In the Dungeon it's a slow circle round you in the first chamber instead.
//  - DUNGEON GATE: when a trial is beaten the camera cuts to the gate as it grinds open, then returns to you.
//  - THE WARDEN: when the boss wakes, the game freezes for a low camera push-in on it, with its aura flaring (and a title card).
//  - THE WARDEN FALLS: a slow orbit round the boss when it dies.
// Setting: Match -> "Cutscenes" (default on). Offline only (not in online matches).
if (CFG.cutscenes === undefined) CFG.cutscenes = true; DEF.cutscenes = true;
const CUT = { on: false, t0: 0, dur: 0, pose: null, freeze: false, canSkip: true, bars: null, cap: null, hint: null, hidden: [], done: null };
const cutEase = u => u * u * (3 - 2 * u), cutLerp = (a, b, u) => a + (b - a) * u;
(function () {
  const st = document.createElement('style');
  st.textContent = 'body.cut #hud,body.cut #feed,body.cut #center,body.cut #dbg{visibility:hidden}';
  document.head.appendChild(st);
  const mk = css => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;pointer-events:none;z-index:8;' + css; document.body.appendChild(d); return d; };
  CUT.barT = mk('top:0;height:0;background:#000;transition:height .45s ease-out');
  CUT.barB = mk('bottom:0;height:0;background:#000;transition:height .45s ease-out');
  CUT.cap = mk('bottom:15vh;text-align:center;color:#fff;font:700 34px/1.15 system-ui,sans-serif;letter-spacing:4px;text-shadow:0 2px 12px #000;opacity:0;transition:opacity .6s');
  CUT.hint = mk('bottom:2vh;right:16px;left:auto;color:#aaa;font:13px system-ui,sans-serif;opacity:0;transition:opacity .4s');
  CUT.hint.textContent = 'click or press any key to skip';
})();
function cutStart(o) {
  if (!CFG.cutscenes || !game || game.over || (typeof NET !== 'undefined' && NET.role)) return false;
  if (CUT.on) cutEnd(true);
  Object.assign(CUT, { on: true, t0: performance.now(), dur: o.dur * 1000, pose: o.pose, freeze: !!o.freeze, canSkip: o.skip !== false, done: o.done || null, grace: performance.now() + 500, from: null });
  document.body.classList.add('cut');
  CUT.barT.style.height = CUT.barB.style.height = '11vh';
  CUT.cap.innerHTML = o.caption || ''; setTimeout(() => { if (CUT.on) CUT.cap.style.opacity = o.caption ? '1' : '0'; }, 500);
  CUT.hint.style.opacity = CUT.canSkip ? '0.8' : '0';
  if (typeof SKC !== 'undefined' && SKC.clock) { SKC.clock.style.visibility = 'hidden'; CUT.hidden.push(SKC.clock); }
  if (document.exitPointerLock && o.freeze) { /* keep the pointer lock: the scene is short */ }
  return true;
}
function cutEnd(quiet) {
  if (!CUT.on) return;
  CUT.on = false; CUT.freeze = false;
  document.body.classList.remove('cut');
  CUT.barT.style.height = CUT.barB.style.height = '0'; CUT.cap.style.opacity = '0'; CUT.hint.style.opacity = '0';
  for (const e of CUT.hidden) e.style.visibility = ''; CUT.hidden.length = 0;
  camera.fov = CFG.fov; camera.updateProjectionMatrix();
  const d = CUT.done; CUT.done = null; if (d && !quiet) try { d(); } catch (e) { /* never let a cutscene break the game */ }
}
const cutSkip = e => { if (!CUT.on || !CUT.canSkip || performance.now() < CUT.grace) return; if (e.type === 'keydown' && e.repeat) return; cutEnd(); e.stopImmediatePropagation(); e.preventDefault(); };
window.addEventListener('keydown', cutSkip, true); window.addEventListener('mousedown', cutSkip, true);
// frozen scenes stop the whole game; all scenes lock your controls
const _gameTickCUT = gameTick;
gameTick = function () { if (CUT.on && CUT.freeze) return; return _gameTickCUT(); };
const _playerControlCUT = playerControl;
playerControl = function (p) { if (CUT.on) { p.in = { f: 0, s: 0, jump: false }; p.sprinting = false; return; } return _playerControlCUT(p); };
const _updateCameraCUT = updateCamera;
updateCamera = function (alpha, dt) {
  _updateCameraCUT(alpha, dt);
  if (!CUT.on) return;
  const u = (performance.now() - CUT.t0) / CUT.dur;
  if (u >= 1) { cutEnd(); return; }
  const P = CUT.pose(clamp(u, 0, 1)); if (!P) { cutEnd(); return; }
  camera.position.set(P.x, P.y, P.z); camera.lookAt(P.lx, P.ly, P.lz);
  if (P.fov && Math.abs(camera.fov - P.fov) > 0.01) { camera.fov = P.fov; camera.updateProjectionMatrix(); }
  if (P.roll) camera.rotateZ(P.roll);
  vm.visible = false;
  if (player && player.parts && !player.dead) player.parts.root.visible = true;
};

// ---------- poses ----------
const cutEye = e => ({ x: e.x, y: e.y + (e.eyeH || 1.62), z: e.z });
function poseIntro() {
  const cx = WX / 2, cz = WZ / 2, big = Math.max(WX, WZ), surf = (typeof topY === 'function' ? topY(Math.floor(cx), Math.floor(cz)) : 8) || 8;
  const R0 = big * 0.46, a0 = Math.random() * 6.28, dir = (player.yaw || 0) * DEG, px = player.x, py = player.y, pz = player.z;
  const fx = Math.sin(dir) * -1, fz = Math.cos(dir);                                      // where you face (x,z), see aimAt: yaw = atan2(-dx, dz)
  const endX = px - fx * 3.4, endY = py + 2.1, endZ = pz - fz * 3.4;
  return u => {
    if (u < 0.72) {                                                                       // high orbit, tightening and sinking
      const k = cutEase(u / 0.72), a = a0 + k * 2.6, R = cutLerp(R0, R0 * 0.62, k), h = cutLerp(surf + big * 0.42, surf + big * 0.2, k);
      return { x: cx + Math.cos(a) * R, y: h, z: cz + Math.sin(a) * R, lx: cx, ly: surf + 2, lz: cz, fov: 62 };
    }
    const k = cutEase((u - 0.72) / 0.28), a = a0 + 2.6, R = R0 * 0.62, sx = cx + Math.cos(a) * R, sy = surf + big * 0.2, sz = cz + Math.sin(a) * R;
    return { x: cutLerp(sx, endX, k), y: cutLerp(sy, endY, k), z: cutLerp(sz, endZ, k), lx: cutLerp(cx, px, k), ly: cutLerp(surf + 2, py + 1.5, k), lz: cutLerp(cz, pz, k), fov: cutLerp(62, 70, k) };
  };
}
function poseDungeonIntro() {
  const px = player.x, py = player.y, pz = player.z;
  return u => {
    const k = cutEase(u), a = cutLerp(2.6, 5.1, k), R = cutLerp(8.5, 4.2, k), h = cutLerp(5.2, 2.2, k);
    return { x: px + Math.cos(a) * R, y: py + h, z: pz + Math.sin(a) * R, lx: px + 2 * (1 - k), ly: py + 1.4, lz: pz, fov: 68 };
  };
}
function poseGate(k) {
  const gx = dgWall(k), eye = cutEye(player);
  const vx = gx - 10, vy = 9, vz = DG.MID - 6;                                              // a spot in front of the gate, off to the side and up
  return u => {
    let a;
    if (u < 0.22) a = cutEase(u / 0.22); else if (u > 0.8) a = 1 - cutEase((u - 0.8) / 0.2); else a = 1;
    const sh = (u > 0.3 && u < 0.7) ? Math.sin(performance.now() / 25) * 0.04 : 0;
    return { x: cutLerp(eye.x, vx, a), y: cutLerp(eye.y, vy, a) + sh, z: cutLerp(eye.z, vz, a), lx: cutLerp(eye.x + Math.sin(-player.yaw * DEG) * 5, gx, a), ly: cutLerp(eye.y, 7, a), lz: cutLerp(eye.z + Math.cos(player.yaw * DEG) * 5, DG.MID, a), fov: cutLerp(CFG.fov, 58, a) };
  };
}
function poseBoss(b) {
  return u => {
    const k = cutEase(u), dx = player.x - b.x, dz = player.z - b.z, dl = Math.hypot(dx, dz) || 1, fx = dx / dl, fz = dz / dl;   // on the side it's facing (towards you)
    const d = cutLerp(7.2, 3.6, k), h = cutLerp(0.7, 1.5, k);
    const sh = u > 0.55 && u < 0.75 ? Math.sin(performance.now() / 18) * 0.06 : 0;
    return { x: b.x + fx * d - fz * 0.6, y: b.y + h + sh, z: b.z + fz * d + fx * 0.6, lx: b.x, ly: b.y + cutLerp(1.9, 2.5, k), lz: b.z, fov: cutLerp(66, 52, k) };
  };
}
function poseOrbit(x, y, z, r0, r1, h0, h1, a0, sw) {
  return u => { const k = cutEase(u), a = a0 + sw * k, r = cutLerp(r0, r1, k), h = cutLerp(h0, h1, k); return { x: x + Math.cos(a) * r, y: y + h, z: z + Math.sin(a) * r, lx: x, ly: y + 1.6, lz: z, fov: 60 }; };
}

// ---------- hooks ----------
const _prepEndCUT = prepEnd;
prepEnd = function () {
  const wasPrep = !!(game && game.prep); _prepEndCUT();
  if (!wasPrep || !game || game.prep || !player || player.dead) return;
  if (typeof DNG !== 'undefined' && DNG) cutStart({ dur: 4.2, freeze: true, pose: poseDungeonIntro(), caption: 'THE DUNGEON<br><span style="font-size:18px;font-weight:400;letter-spacing:2px;color:#ffb0a0">five trials. one warden.</span>' });
  else {
    const mp = ({ arena: 'THE ARENA', plains: 'SUNFLOWER PLAINS', cave: 'THE CAVE', nether: 'THE NETHER', snow: 'SNOWY PEAKS', canyon: 'DESERT CANYON', bridges: 'SKY BRIDGES', house: 'THE BIG HOUSE', world: 'THE WORLD', forest: 'THE FOREST', swamp: 'THE SWAMP', end: 'THE END' })[CFG.map] || 'THE ARENA';
    const foes = mobs.filter(m => !m.isPlayer).length, md = ({ duel: 'DUEL', ffa: 'FREE FOR ALL', teams: 'TEAM FIGHT', jugg: 'JUGGERNAUT' })[CFG.mode] || '';
    cutStart({ dur: 5, freeze: true, pose: poseIntro(), caption: `${mp}<br><span style="font-size:18px;font-weight:400;letter-spacing:2px;color:#ffe0a0">${md}${md ? ' · ' : ''}${foes} ${foes === 1 ? 'opponent' : 'opponents'}</span>` });
  }
};
$('#prepGo').onclick = prepEnd;                                                    // the button held the old function
const _dgOpenGateCUT = typeof dgOpenGate === 'function' ? dgOpenGate : null;
if (_dgOpenGateCUT) dgOpenGate = function (k) { _dgOpenGateCUT(k); if (player && !player.dead) cutStart({ dur: 3.4, freeze: false, pose: poseGate(k), caption: 'THE GATE OPENS', skip: true }); };
let cutBossSeen = false;
const _gameTickCUT2 = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickCUT2();
  if (tick === t0 || typeof DNG === 'undefined' || !DNG || !game) return;
  const bo = mobs.find(m => m.boss);
  if (bo && !cutBossSeen && !bo.dead && bo._dg && !bo._dg.wait) {
    cutBossSeen = true;
    cutStart({ dur: 3.6, freeze: true, pose: poseBoss(bo), caption: 'THE WARDEN<br><span style="font-size:18px;font-weight:400;letter-spacing:2px;color:#ff9a8a">guardian of the fifth trial</span>',
      done: () => { if (DNG) { DNG.pulseAt = tick + 20; } } });
    DNG.ringT = 0; DNG.ringAt = [bo.x, bo.y + 0.15, bo.z]; sfx('death', bo.x, bo.y, bo.z);
  }
};
const _dieCUT = die;
die = function (t, src) {
  _dieCUT(t, src);
  if (t && t.dead && t.boss && typeof DNG !== 'undefined' && DNG && game && !t.isPlayer) cutStart({ dur: 3.2, freeze: false, skip: true, pose: poseOrbit(t.x, t.y, t.z, 6, 4, 2.2, 1.2, Math.random() * 6, 1.6), caption: 'THE WARDEN HAS FALLEN' });
};
const _startGameCUT = startGame;
startGame = function (...a) { cutEnd(true); cutBossSeen = false; return _startGameCUT(...a); };
G.startGame = startGame;
const _toMenuCUT = toMenu;
toMenu = function () { cutEnd(true); _toMenuCUT(); };
(function () {
  const rows = MENU[0].rows, i = rows.findIndex(x => x[0] === 'arenaSize');
  if (!rows.some(x => x[0] === 'cutscenes')) rows.splice(i + 1, 0, ['cutscenes', 'Cutscenes (match intro, dungeon gates, boss)', 'tg']);
})();
buildMenu();
