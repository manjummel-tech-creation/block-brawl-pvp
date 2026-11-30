// ===== j1-combohelp: keeping a combo going is SLIGHTLY easier (for you only) =====
// Why combos kept dying: after a hit the target has i-frames, and your next hit only counts once they're down to 10.
// Your bar is full a tick or two BEFORE that, so clicking the moment it was full hit nothing AND reset your bar.
// - Hit buffer: a full-charge click on a bot whose i-frames end within 3 ticks is held and lands the moment it can
//   (as long as you're still aiming at him). Your bar is not wasted.
// - Flinch: a bot you hit can't swing back at you for a moment: 6 ticks on your first hit, 8 once you're comboing (2+).
//   That's still shorter than your own recharge (~10 ticks), so you have to keep your timing tight.
// - Combo reach: while your combo is alive (hit again within 1.25 s) your reach is 3.25 instead of 3.0.
// Your combo still breaks the moment you get hit. CFG.comboHelp = false turns it all off.
if (CFG.comboHelp === undefined) CFG.comboHelp = true;
const COMBO_HELP = { flinch1: 6, flinchCombo: 8, reach: 0.25, window: 25, buffer: 3 };
const comboAlive = p => CFG.comboHelp && p && p.combo >= 1 && tick - (p._lastComboHitT || -999) <= COMBO_HELP.window;
let comboQ = null;                                                   // { t, until } a held click on an i-framed bot
const _attackComboHelp = attack;
attack = function (a, t, reach) {
  if (!a.isPlayer && a._flinchUntil > tick && t === player) return false;          // flinching: can't swing back at you yet
  if (a === player && CFG.comboHelp && t && !t.isPlayer && !t.dead && !comboQ && t.invul > 10 && t.invul <= 10 + COMBO_HELP.buffer && cooldown(a) >= 0.9) {
    comboQ = { t, until: tick + COMBO_HELP.buffer + 1 };                            // hold it; don't burn the bar on i-frames
    return false;
  }
  const r = _attackComboHelp(a, t, reach);
  if (r && a === player && CFG.comboHelp && t && !t.isPlayer) {
    a._lastComboHitT = tick;
    t._flinchUntil = tick + (a.combo >= 2 ? COMBO_HELP.flinchCombo : COMBO_HELP.flinch1);
  }
  return r;
};
const _pickEntityComboHelp = pickEntity;
pickEntity = function (e, reach, ...rest) {
  if (e === player && reach === 3.0 && comboAlive(e)) reach += COMBO_HELP.reach;
  return _pickEntityComboHelp(e, reach, ...rest);
};
const _gameTickComboHelp = gameTick;
gameTick = function () {
  _gameTickComboHelp();
  const q = comboQ; if (!q) return;
  if (!player || player.dead || q.t.dead || tick > q.until || !game) { comboQ = null; return; }
  if (q.t.invul > 10) return;
  comboQ = null;
  const h = pickEntity(player, 3.0);
  if (h && h.m === q.t) { swing(player); attack(player, q.t, h.dist); }
};
const _startGameComboHelp = startGame;
startGame = function (...a) { comboQ = null; return _startGameComboHelp(...a); };
