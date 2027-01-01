// ===== jzzc-webfight: bots fight smarter when you're webbed =====
// 1) You're in a web (hittable): bots no longer stand still next to you. They hop around you (strafing, jumping so every hit is a jump crit),
//    dart in to hit when your swing is on cooldown, and back off + strafe out of reach right after, so you can't hit them back easily.
// 2) You've boxed yourself in with a DOUBLE web (web at your feet and at your head = they can't hit you): a bot walks up, aims at the
//    BOTTOM web, breaks it (so you're only in one web again and can be hit) and goes for you. It also breaks any web that's in the way.
// Better bots do both quicker. Settings: "Bots hop / dodge around you in a web" (webFight) and "Bots break your double web" (webBreak).
if (CFG.webFight === undefined) CFG.webFight = true; DEF.webFight = true;
if (CFG.webBreak === undefined) CFG.webBreak = true; DEF.webBreak = true;
const wfMelee = it => !!it && (it.k === 'sword' || it.k === 'axe');
function wfBoxedIn(t) {                       // web at feet AND head
  const x = Math.floor(t.x), z = Math.floor(t.z), y = Math.floor(t.y + 0.01);
  return getB(x, y, z) === B.WEB && getB(x, y + 1, z) === B.WEB;
}
const _botTickWF = botTick;
botTick = function (b) {
  _botTickWF(b);
  if (b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client || game.prep) return;
  const t = b.ai.t; if (!t || t.dead || b.team === t.team || !t.inWeb) { if (b._wbk) b._wbk = null; return; }
  if (b.inWeb || b.using === 'eat' || b.gliding || (b.stunT || 0) > tick || b.hitStun > 0 || b._bsp || b._ely || (b._macePh && b._macePh !== 'done')) return;
  const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz), sk = b.skill || 0.5;
  if (d > 9 || Math.abs(t.y - b.y) > 3) return;
  const face = () => { b.yaw += clamp(wrapDeg(Math.atan2(-dx, dz) / DEG - b.yaw), -45, 45); };
  // ---- 2) double web: break the bottom one ----
  if (CFG.webBreak && wfBoxedIn(t)) {
    b._wp = null;                                                              // forget the "crit them in the web" plan: it can't hit a boxed-in player
    const W = b._wbk || (b._wbk = { at: tick + Math.round((1 - sk) * 12), n: 0 });
    if (tick < W.at) { face(); return; }
    const cx = Math.floor(t.x), cy = Math.floor(t.y + 0.01), cz = Math.floor(t.z);
    // the web to break: the first web on the line from my eyes to their feet (webs around them first), else their bottom web
    const ex = b.x, ey = b.y + b.eyeH, ez = b.z, tx = cx + 0.5 - ex, ty = cy + 0.3 - ey, tz = cz + 0.5 - ez, tl = Math.hypot(tx, ty, tz) || 1;
    const h = rayBlocks(ex, ey, ez, tx / tl, ty / tl, tz / tl, 5);
    let X = cx, Y = cy, Z = cz;
    if (h && getB(h.x, h.y, h.z) === B.WEB && !(h.x === cx && h.z === cz)) { X = h.x; Y = h.y; Z = h.z; }   // a web in the way (not their own column)
    const reach = Math.hypot(X + 0.5 - ex, Y + 0.5 - ey, Z + 0.5 - ez);
    if (reach > 3.4) { face(); b.in = { f: 1, s: 0, jump: false }; b.sprinting = reach > 5; return; }      // walk up to it
    aimAt(b, X + 0.5, Y + 0.5, Z + 0.5, true);
    b.in = { f: 0, s: 0, jump: false };
    if (b.shieldUp) lowerShield(b);
    if (b.ai.weaponSlot >= 0 && b.sel !== b.ai.weaponSlot) holdSlot(b, b.ai.weaponSlot);
    if (tick % 4 === 0) { swing(b); sfx('swing', b.x, b.y, b.z, 0.6); }
    if (++W.n >= 4) { W.n = 0; setB(X, Y, Z, 0); sfx('place', X, Y, Z, 0.4); burst(X + 0.5, Y + 0.5, Z + 0.5, 8, ['#eeeeee', '#cccccc'], 2, 0.4, 0.06, 6); }
    return;
  } else if (b._wbk) b._wbk = null;
  // ---- 1) hop around a webbed player ----
  if (!CFG.webFight || !wfMelee(b.held) || b.using) return;
  const F = b._wf || (b._wf = { sdir: 1, sT: 0, hitT: 0 });
  if (tick >= F.sT) { F.sdir = -F.sdir; F.sT = tick + 8 + ((Math.random() * 14) | 0); }
  const cd = typeof cooldown === 'function' ? cooldown(b) : 1, tcd = typeof cooldown === 'function' ? cooldown(t) : 1;
  let f = 0, s = F.sdir, jump = false;
  const justHit = b.swingT > 0 || tick - F.hitT < 8;
  if (b.swingT > 0) F.hitT = tick;
  if (justHit) { f = -1; }                                                        // hit and get out of reach
  else if (cd >= 0.85 && d > 2.3) f = 1;                                          // charged: dart in
  else if (cd >= 0.85 && d <= 2.3) f = 0.2;
  else if (d < 3.4 && tcd > 0.75) f = -1;                                         // they can swing: stay out of reach
  else if (d > 3.8) f = 1;
  if (b.onGround && ((cd >= 0.8 && d < 4.2) || (justHit && sk > 0.4)) && Math.random() < 0.55 + 0.4 * sk) jump = true;      // every attack from a hop = jump crit
  if (b.onGround && !jump && d < 5 && Math.random() < 0.08) jump = true;                                                   // bunny-hop around
  face();
  if (typeof brainSafe === 'function' && !brainSafe(b, f, s)) s = -s;
  b.in = { f, s, jump }; b.sprinting = f > 0 && d > 3;
};
const _startGameWF = startGame;
startGame = function (...a) { const r = _startGameWF(...a); for (const m of mobs) { m._wf = null; m._wbk = null; } return r; };
G.startGame = startGame;
(function () {
  const sec = MENU.find(s => s.rows.some(x => x[0] === 'botPunish')) || MENU[2];
  const i = sec.rows.findIndex(x => x[0] === 'botPunish');
  sec.rows.splice(i + 1, 0, ['webFight', 'Bots hop / dodge around you while you are in a web', 'tg'], ['webBreak', 'Bots break your double web (bottom one) to hit you', 'tg']);
})();
buildMenu();
