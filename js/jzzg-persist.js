// ===== jzzg-persist: bots keep what they learned about YOU, even after you refresh / get a new update =====
// Already saved before: your habits (jump / sprint / shield / bow / circling / distance) and your weapon / web / lava habits.
// NOW ALSO saved in this browser and loaded the next time you open the game:
//   - which fight STYLE works best against you (pressure / patient / evasive / ranged / balanced): a new bot starts with that knowledge
//     instead of re-testing everything, and tests new styles less (less wasted time),
//   - how readable you are: your strafe rhythm and how much the bots trust their reads of you (so they "read" you from the first fight),
//   - how many matches they've seen you in.
// It's updated every ~10 s while you play and after every match, blended with older knowledge so it adapts if you change your style.
// "Forget me now" (settings) wipes all of it. Stored under bbStylePrior / bbMindPrior (survive game updates; only clearing site data removes them).
// Setting: CFG.botPersist (default on).
if (CFG.botPersist === undefined) CFG.botPersist = true; DEF.botPersist = true;
const PK_STYLE = 'bbStylePrior', PK_MIND = 'bbMindPrior';
let STYLE_PRIOR = null, MIND_PRIOR = null;
try { STYLE_PRIOR = JSON.parse(localStorage.getItem(PK_STYLE) || 'null'); } catch (e) {}
try { MIND_PRIOR = JSON.parse(localStorage.getItem(PK_MIND) || 'null'); } catch (e) {}
const _memNewPers = memNew;
memNew = function (opp) {
  const P = _memNewPers(opp);
  if (CFG.botPersist && opp && opp.isPlayer && STYLE_PRIOR && STYLE_PRIOR.q) for (const k in STYLE_PRIOR.q) if (P.q[k] === undefined) P.q[k] = STYLE_PRIOR.q[k] * 0.8;
  return P;
};
const _mindOfPers = mindOf;
mindOf = function (b, t) {
  const first = !b._mind || b._mind.t !== t, M = _mindOfPers(b, t);
  if (first && CFG.botPersist && t && t.isPlayer && MIND_PRIOR) {
    if (typeof MIND_PRIOR.trust === 'number') M.trust = Math.max(M.trust, Math.min(0.8, MIND_PRIOR.trust));
    if (Array.isArray(MIND_PRIOR.seg)) M.seg = MIND_PRIOR.seg.slice(-6);
  }
  return M;
};
function persistSave() {
  if (!CFG.botPersist || !player || !game || game.mafia) return;
  try {
    // styles: pool every bot's q for you, weighted by how long they fought you
    const sum = {}, w = {};
    for (const [, M] of BMEM) { const P = M.get(player.id); if (!P || P.n < 40) continue; for (const k in P.q) { sum[k] = (sum[k] || 0) + P.q[k] * P.n; w[k] = (w[k] || 0) + P.n; } }
    const ks = Object.keys(sum);
    if (ks.length) {
      const q = {}, old = (STYLE_PRIOR && STYLE_PRIOR.q) || {};
      for (const k of ks) q[k] = old[k] === undefined ? sum[k] / w[k] : old[k] * 0.4 + (sum[k] / w[k]) * 0.6;
      STYLE_PRIOR = { q, matches: (STYLE_PRIOR && STYLE_PRIOR.matches) || 0 }; localStorage.setItem(PK_STYLE, JSON.stringify(STYLE_PRIOR));
    }
    // reads: trust + strafe rhythm
    let tr = 0, n = 0, seg = [];
    for (const m of mobs) { const M = m._mind; if (!m.isPlayer && M && M.t === player) { tr += M.trust; n++; seg = seg.concat(M.seg || []); } }
    if (n) {
      const old = MIND_PRIOR || {}, trust = old.trust === undefined ? tr / n : old.trust * 0.4 + (tr / n) * 0.6;
      MIND_PRIOR = { trust, seg: seg.slice(-8) }; localStorage.setItem(PK_MIND, JSON.stringify(MIND_PRIOR));
    }
  } catch (e) {}
}
const _gameTickPers = gameTick;
gameTick = function () { const t0 = tick, r = _gameTickPers.apply(this, arguments); if (tick !== t0 && tick % 600 === 300) persistSave(); return r; };
const _endGamePers = endGame;
endGame = function (...a) {
  persistSave();
  try { if (STYLE_PRIOR) { STYLE_PRIOR.matches = (STYLE_PRIOR.matches || 0) + 1; localStorage.setItem(PK_STYLE, JSON.stringify(STYLE_PRIOR)); } } catch (e) {}
  return _endGamePers.apply(this, arguments);
};
const _startGamePers = startGame;
startGame = function (...a) {
  const r = _startGamePers.apply(this, arguments);
  if (CFG.botPersist && STYLE_PRIOR && STYLE_PRIOR.q && Object.keys(STYLE_PRIOR.q).length) { MEM.eps0 = 0.1; MEM.epsMin = 0.04; }     // already know you: test new styles less
  return r;
};
G.startGame = startGame;
const _lmForgetPers = lmForget;
lmForget = function () { STYLE_PRIOR = null; MIND_PRIOR = null; try { localStorage.removeItem(PK_STYLE); localStorage.removeItem(PK_MIND); } catch (e) {} return _lmForgetPers.apply(this, arguments); };
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botLearnMe')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botLearnMe');
  sec.rows.splice(i + 1, 0, ['botPersist', 'Bots keep what they learned about you after refresh / updates (styles + reads)', 'tg']);
})();
buildMenu();
