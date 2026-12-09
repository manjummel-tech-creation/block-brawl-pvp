// ===== jw-learnme: bots learn how YOU play (kept in this browser between matches) and counter it =====
// (not in Mafia; Settings -> "Bots learn my style" turns it off, "Forget me now" wipes what they know)
// 1) THE MODEL. While you play, the game counts how you fight: how much you use the sword / axe / mace, how often you hit
//    a raised shield with an axe, and per minute how many cobwebs you place, lava you pour, water you pour, arrows you shoot,
//    wind charges you throw and mace dives you do. After every match (and every 10 s of play) it's blended into a saved
//    model in this browser, so the next match the bots already know your habits.
// 2) COUNTERS the bots pick from that model:
//      - you use the axe a lot: they stop turtling behind a shield when you hold one (it would just get broken)
//      - you web people a lot: when you're holding webs and near, they hold a full water bucket ready so the web washes out at once
//      - you pour lava a lot: same, with the water bucket ready for the lava
//      - you mace-dive a lot: they read dives better (sharper, earlier dodges)
// 3) WEBBED BOTS ARE NO LONGER PREDICTABLE. They used to raise their shield and hold it, so you could hit it nonstop. Now
//    a webbed bot picks a stance for 1-3.5 s, never the same one twice in a row: GUARD (shield up), FLICKER (shield up/down on
//    random short beats), COUNTER (shield down, swings back if you're in reach), OPEN (shield down while it eats / pours / cuts).
//    If you're holding an axe it almost never guards: it fights back instead.
if (CFG.botLearnMe === undefined) CFG.botLearnMe = true; DEF.botLearnMe = true;
if (CFG.botForget === undefined) CFG.botForget = 'keep'; DEF.botForget = 'keep';
const LMKEY = 'bbPlayerModel';
let LMS = {}; try { LMS = JSON.parse(localStorage.getItem(LMKEY) || '{}') || {}; } catch (e) { LMS = {}; }
const LMN = { t0: 0, sw: { sword: 0, axe: 0, mace: 0, other: 0 }, webs: 0, lava: 0, water: 0, bow: 0, wind: 0, dives: 0, axeShield: 0 };
const lmOn = () => !!(CFG.botLearnMe && game && !game.mafia && player);
function lmMinutes() { return Math.max(0.5, (tick - LMN.t0) / 1200); }
function lmLive() {                                                   // what this match shows so far
  const m = lmMinutes(), n = LMN.sw.sword + LMN.sw.axe + LMN.sw.mace + LMN.sw.other;
  return { n, minutes: m, axe: n >= 6 ? LMN.sw.axe / n : null, mace: n >= 6 ? LMN.sw.mace / n : null, webRate: LMN.webs / m, lavaRate: LMN.lava / m, waterRate: LMN.water / m,
    bowRate: LMN.bow / m, windRate: LMN.wind / m, diveRate: LMN.dives / m, axeShield: LMN.axeShield };
}
function lmModel() {                                                  // saved habits blended with what this match shows
  const L = lmLive(), S = LMS, w = Math.min(1, L.minutes / 3), g = (k, dflt) => { const s = S[k] !== undefined ? S[k] : dflt, l = L[k]; return l === null || l === undefined ? s : s * (1 - w) + l * w; };
  return { axe: g('axe', 0), mace: g('mace', 0), webRate: g('webRate', 0), lavaRate: g('lavaRate', 0), waterRate: g('waterRate', 0), bowRate: g('bowRate', 0), windRate: g('windRate', 0),
    diveRate: g('diveRate', 0), axeShield: Math.max(L.axeShield, (S.axeShield || 0) * 0.5) };
}
function lmSave() {
  if (!lmOn() || (tick - LMN.t0) < 600) return;                       // at least 30 s of play
  const L = lmLive(), S = LMS, a = 0.4, mix = (k) => { if (L[k] === null || L[k] === undefined) return; S[k] = S[k] === undefined ? L[k] : S[k] * (1 - a) + L[k] * a; };
  for (const k of ['axe', 'mace', 'webRate', 'lavaRate', 'waterRate', 'bowRate', 'windRate', 'diveRate']) mix(k);
  S.axeShield = (S.axeShield || 0) * 0.6 + L.axeShield * 0.4; S.matches = (S.matches || 0) + 0;   // matches counted at match end only
  try { localStorage.setItem(LMKEY, JSON.stringify(S)); } catch (e) {}
}
function lmForget() { LMS = {}; try { localStorage.removeItem(LMKEY); localStorage.removeItem('bbPlayerHabits'); } catch (e) {} if (typeof MEM_PRIOR !== 'undefined') MEM_PRIOR = null; for (const k in LMN.sw) LMN.sw[k] = 0; LMN.webs = LMN.lava = LMN.water = LMN.bow = LMN.wind = LMN.dives = LMN.axeShield = 0; LMN.t0 = tick; }
// ---- watching you ----
const _attackLM = attack;
attack = function (a, t, reach) {
  if (a === player && lmOn() && t && t !== player) {
    const h = a.held, k = h && (h.k === 'sword' || h.k === 'axe' || h.k === 'mace') ? h.k : 'other';
    LMN.sw[k]++;
    if (k === 'axe' && t.shieldUp) LMN.axeShield++;
    if (k === 'mace' && !a.onGround && a.fallDistance > 1.5) LMN.dives++;
  }
  return _attackLM(a, t, reach);
};
const _releaseBowLM = releaseBow;
releaseBow = function (e) { if (e === player && lmOn()) LMN.bow++; return _releaseBowLM.apply(this, arguments); };
const _throwWindLM = throwWind;
throwWind = function (e) { const r = _throwWindLM.apply(this, arguments); if (r && e === player && lmOn()) LMN.wind++; return r; };
const _tryPlaceLM = tryPlace;
tryPlace = function (e) {
  const h = e && e.held, web = e === player && h && h.k === 'block' && h.id === B.WEB, n0 = web ? h.n : 0;
  const r = _tryPlaceLM.apply(this, arguments);
  if (web && lmOn() && h.n < n0) LMN.webs++;
  return r;
};
const _placeLavaLM = placeLava;
placeLava = function (x, y, z, owner) { const r = _placeLavaLM(x, y, z, owner); if (r && owner === player && lmOn()) LMN.lava++; return r; };
const _useBucketLM = useBucket;
useBucket = function (e) {
  const h = e && e.held, full = e === player && h && h.k === 'bucket' && h.full;
  const r = _useBucketLM.apply(this, arguments);
  if (r && full && lmOn()) LMN.water++;
  return r;
};
// ---- the bots' turn: counters ----
function lmStanceWeights(b, foe, M) {
  const held = foe.held && foe.held.k, w = { guard: 0.3, flicker: 0.25, counter: 0.3, open: 0.15 };
  if (held === 'axe') { w.guard = 0.04; w.flicker = 0.06; w.counter = 0.5; w.open = 0.4; }                 // an axe breaks shields: don't hide behind one
  else if (foe.isPlayer && M && M.axe > 0.25) { w.guard *= 0.4; w.counter += 0.1; w.open += 0.05; }
  else if (held === 'mace') { w.guard = 0.45; w.flicker = 0.2; w.counter = 0.2; w.open = 0.15; }
  return w;
}
function lmWebStance(b, foe) {
  const S = b._ws || (b._ws = { kind: 'open', until: 0, last: null, up: true, flip: 0 }), M = foe.isPlayer ? lmModel() : null;
  if (tick >= S.until) {
    const w = lmStanceWeights(b, foe, M), kinds = Object.keys(w);
    let pick = null;
    for (let tries = 0; tries < 3; tries++) {
      let r = Math.random() * kinds.reduce((s, k) => s + w[k], 0);
      for (const k of kinds) { r -= w[k]; if (r <= 0) { pick = k; break; } }
      if (pick && pick !== S.last) break;
    }
    S.last = S.kind = pick || 'open'; S.until = tick + 20 + ((Math.random() * 50) | 0); S.flip = 0; S.up = Math.random() < 0.5;
  }
  const d = Math.hypot(foe.x - b.x, foe.z - b.z);
  if (S.kind === 'guard') return;                                                            // the shield the web logic raised stays up
  if (S.kind === 'flicker') { if (tick >= S.flip) { S.up = !S.up; S.flip = tick + 3 + ((Math.random() * 9) | 0); } if (!S.up) lowerShield(b); return; }
  lowerShield(b);                                                                            // counter / open: shield down
  if (S.kind === 'counter' && d < 3.1 && b.using !== 'eat' && cooldown(b) >= 0.9 && b.stunT <= tick) { b.swings = (b.swings || 0) + 1; swing(b); attack(b, foe, d); }
}
const _botTickLM = botTick;
botTick = function (b) {
  if (!lmOn() || !b || b.isPlayer || !b.ai || b.dead) return _botTickLM(b);
  const t = b.ai.t && !b.ai.t.dead ? b.ai.t : null, M = t && t.isPlayer ? lmModel() : null;
  let skill0 = null, ws0 = null;
  if (M && t) {
    const h = t.held, d = Math.hypot(t.x - b.x, t.z - b.z);
    // you dive a lot: read dives better
    if (M.diveRate > 0.15 && typeof DIVERS !== 'undefined' && DIVERS.includes(t)) { skill0 = b.skill; b.skill = Math.min(1, (b.skill || 0.5) + 0.25 * Math.min(1, M.diveRate)); }
    // you web / lava a lot and you're holding the stuff: keep the water bucket ready
    const web = h && h.k === 'block' && h.id === B.WEB && M.webRate > 0.5, lava = h && h.k === 'lavaBucket' && M.lavaRate > 0.3;
    if ((web || lava) && d > 3.2 && d < 10 && !b.inWeb && !b.using) {
      const full = slotWhere(b, it => it.k === 'bucket' && it.full);
      if (full >= 0) { ws0 = b.ai.weaponSlot; b.ai.weaponSlot = full; }
    }
  }
  const r = _botTickLM(b);
  if (skill0 !== null) b.skill = skill0;
  if (ws0 !== null) b.ai.weaponSlot = ws0;
  if (!t) return r;
  // webbed: an unpredictable stance instead of always shielding
  if (b.inWeb && b.shield && !b.dead) lmWebStance(b, t);
  // you use the axe a lot: no turtling behind a shield you'd just break
  else if (M && b.shieldUp && t.held && t.held.k === 'axe' && M.axe > 0.25 && b.health + b.absorption > 8) { lowerShield(b); b._shHold = 0; }
  return r;
};
// ---- saving / forgetting / settings ----
const _startGameLM = startGame;
startGame = function (...a) { const r = _startGameLM(...a); LMN.t0 = tick; for (const k in LMN.sw) LMN.sw[k] = 0; LMN.webs = LMN.lava = LMN.water = LMN.bow = LMN.wind = LMN.dives = LMN.axeShield = 0; return r; };
G.startGame = startGame;
const _gameTickLM = gameTick;
gameTick = function (...a) { const t0 = tick, r = _gameTickLM(...a); if (tick !== t0 && game && !game.mafia && tick % 200 === 0) lmSave(); return r; };
const _endGameLM = endGame;
endGame = function (...a) { try { lmSave(); LMS.matches = (LMS.matches || 0) + 1; localStorage.setItem(LMKEY, JSON.stringify(LMS)); } catch (e) {} return _endGameLM(...a); };
(function () {
  for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'botSmart' || x[0] === 'botMemory'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['botLearnMe', 'Bots learn my style (remembered in this browser between matches)', 'tg'], ['botForget', 'What the bots know about me', 'ch', [['keep', 'Keep it'], ['forget', 'Forget me now']]]); return; } }
})();
const _buildMenuLM = buildMenu;
buildMenu = function () {
  if (CFG.botForget === 'forget') { lmForget(); CFG.botForget = 'keep'; saveCfg(); }
  _buildMenuLM();
  const row = [...document.querySelectorAll('#cols .row')].find(r => r.querySelector('label') && r.querySelector('label').textContent.startsWith('What the bots know'));
  if (row) { const d = document.createElement('div'); d.style.cssText = 'width:100%;font-size:14px;color:#ffff70'; const s = LMS, pc = v => Math.round((v || 0) * 100) + '%';
    d.textContent = s.matches ? `Learned from ${s.matches} match${s.matches === 1 ? '' : 'es'}: axe ${pc(s.axe)} of swings, webs ${(s.webRate || 0).toFixed(1)}/min, lava ${(s.lavaRate || 0).toFixed(1)}/min, mace dives ${(s.diveRate || 0).toFixed(1)}/min, arrows ${(s.bowRate || 0).toFixed(1)}/min` : 'Nothing learned yet — play a match.';
    row.appendChild(d); }
};
buildMenu();
