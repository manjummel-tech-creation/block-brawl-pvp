// ===== jp-perf: automatic performance governor (less lag on slower computers) =====
// Watches the real frame rate. If it stays below ~45 fps it lowers quality one notch at a time until it's smooth:
//   1 sun shadows off   2 view 150   3 resolution 85%   4 view 110   5 resolution 70%   6 view 80
//   7 view 64 + resolution 60% + players drawn within 56   8 view 48 + resolution 50% + players within 40
// It remembers the step it ended on, so the next game starts there instead of starting laggy.
// When it has been smooth (55+ fps) for a while it gives quality back one notch at a time. It never goes above what your
// own graphics setting allows. Big maps (Big Biome World, the huge maps, Explore) also stop drawing all the way to the
// horizon by default (the fog hides the edge). Settings -> "Auto performance" turns the governor off.
if (CFG.autoPerf === undefined) CFG.autoPerf = true; DEF.autoPerf = true;
const GOV = { level: 0, ema: 16.7, last: 0, lastAdj: 0, good: 0, bad: 0,
  steps: [{}, { shadows: false }, { shadows: false, view: 150 }, { shadows: false, view: 150, scale: 0.85 }, { shadows: false, view: 110, scale: 0.85 },
    { shadows: false, view: 110, scale: 0.7 }, { shadows: false, view: 80, scale: 0.7 }, { shadows: false, view: 64, scale: 0.6, mobs: 56 },
    { shadows: false, view: 48, scale: 0.5, mobs: 40 }] };
const BIG_VIEW = 128;                                               // default draw distance on big maps
try { GOV.level = clamp(+localStorage.getItem('bbGovLevel') || 0, 0, GOV.steps.length - 1); } catch (e) {}   // start where it ended last time
function govSave() { try { localStorage.setItem('bbGovLevel', String(GOV.level)); } catch (e) {} }
function govApply() {
  const S = GOV.steps[GOV.level] || {};
  // resolution
  const want = S.scale || 1;
  if (typeof applyScale === 'function' && CFG.gfx !== 'fast' && Math.abs((PERF.scale || 1) - want) > 0.01 && (CFG.gfx !== 'auto' || want < PERF.scale)) applyScale(want);
  // shadows
  if (typeof shdSetLevel === 'function' && CFG.shader) shdSetLevel(S.shadows === false ? 2 : 0);
}
function govView() {                                                // the view distance the governor allows right now
  const S = GOV.steps[GOV.level] || {};
  let v = S.view || 999;
  if (WX > 128 || WZ > 128) v = Math.min(v, BIG_VIEW);
  return v;
}
const _cullChunksGov = cullChunks;
cullChunks = function (...a) {
  if (!CFG.autoPerf && !(WX > 128 || WZ > 128)) return _cullChunksGov(...a);
  const v = PERF.view; PERF.view = Math.min(v, CFG.autoPerf ? govView() : BIG_VIEW);
  try { return _cullChunksGov(...a); } finally { PERF.view = v; }
};
const _updateModelsGov = updateModels;
updateModels = function (alpha) {
  _updateModelsGov(alpha);
  const MV = CFG.autoPerf && (GOV.steps[GOV.level] || {}).mobs;
  if (MV && camera) { const cx = camera.position.x, cz = camera.position.z; for (const m of mobs) if (m.parts && !m.dead && m !== player && m.parts.root.visible && (Math.abs(m.x - cx) > MV || Math.abs(m.z - cz) > MV)) m.parts.root.visible = false; }
  const now = performance.now(), ft = now - (GOV.last || now); GOV.last = now;
  if (!CFG.autoPerf || state !== 'play' || paused || ft <= 0 || ft > 250 || document.hidden) return;
  GOV.ema = GOV.ema * 0.92 + ft * 0.08;
  if (now - GOV.lastAdj < 1000) return;
  if (GOV.ema > 22 && GOV.level < GOV.steps.length - 1) {           // under ~45 fps
    if (++GOV.bad >= 25) { GOV.level++; GOV.bad = 0; GOV.good = 0; GOV.lastAdj = now; govApply(); govSave(); }
  } else if (GOV.ema < 18 && GOV.level > 0) {                       // 55+ fps
    GOV.bad = 0; if (++GOV.good >= 600) { GOV.level--; GOV.good = 0; GOV.lastAdj = now; govApply(); govSave(); }
  } else { GOV.bad = Math.max(0, GOV.bad - 2); }
};
const _startGameGov = startGame;
startGame = function (...a) { const r = _startGameGov(...a); GOV.ema = 16.7; GOV.bad = 0; GOV.good = 0; if (GOV.level) govApply(); return r; };
G.startGame = startGame;
// a tiny note in the FPS line when the governor has stepped in
const _drawHUDGov = drawHUD;
drawHUD = function (a) {
  _drawHUDGov(a);
  if (CFG.showFps && CFG.autoPerf && GOV.level && state === 'play') txt(`auto performance: step ${GOV.level}/${GOV.steps.length - 1}`, W / 2, 34, 13, 'rgba(160,232,160,0.85)', 'center');
};
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'gfx'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['autoPerf', 'Auto performance (lowers shadows / view distance / resolution when the game lags)', 'tg']); return; } } })();
buildMenu();
