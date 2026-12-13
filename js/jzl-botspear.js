// ================= BOT SPEAR-MACE + BOT REACTIONS TO YOU BEING WEBBED =================
// 1) Bots with a mace do the spear-mace: lunge at you, mace already out, and smash on the glide (a 5.5-block-fall smash from flat ground).
//    They are good at it: they steer the lunge onto you, ignore the 4.5 s mace cooldown (spear smashes always skip it) and hit the moment
//    you are in reach. They try it often when the mace is ready (or right after a sword hit = attribute swap), but every attempt has a ~4-7 s rest.
// 2) When the target (you) is stuck in a cobweb, a bot in range picks ONE plan for that web:
//      run   - low HP and has a gapple: run off and heal (the normal heal routine)
//      crit  - hop and hit on the way down again and again; each hit of the string does +15% more damage (up to +75%)
//      wm    - wind charge at its feet, then a mace smash from above (webbed people can't dodge)
if (CFG.botSpearMace === undefined) CFG.botSpearMace = true; DEF.botSpearMace = true;
if (CFG.botWebPlan === undefined) CFG.botWebPlan = true; DEF.botWebPlan = true;
const BSP_CURVE = [0.55, 0.8, 0.95, 0.95, 0.85, 0.7, 0.55, 0.4, 0.25];
const BSP_REACH = 4.0;

const maceReadyBS = b => (tick - (b._maceHitT || -999) >= 90) || (!b._asUsed && tick - (b._asHitT || -999) <= 40);
const botBusyBS = b => b.using || b.inWeb || b.inWater || b.gliding || b._ely || b._elyDrop || b._dog || (b.stunT || 0) > tick || b.hitStun > 4 ||
  (b._macePh && b._macePh !== 'done') || (typeof UNSEEN !== 'undefined' && UNSEEN.has(b));

// webbed hits can't go through pickEntity (the web soaks them), so combo/smash hits are applied directly
// (the no-airborne-hits rule for bots has one exception: the web crit string, which borrows the "spear window" pass for the single call)
function directHitBS(b, t, d, airOK) {
  swing(b);
  if (!airOK) return attack(b, t, d);
  const su = b._spearUntil; b._spearUntil = tick;
  try { return attack(b, t, d); } finally { b._spearUntil = su; }
}

function endSpearBS(b) {
  if (b._bsp && b._bsp.ws !== undefined && b.ai) b.ai.weaponSlot = b._bsp.ws;
  b._bsp = null; if (b._macePh === 'spear') b._macePh = 'done';
}
const _botTickBS = botTick;
botTick = function (b) {
  _botTickBS(b);
  if (b.isPlayer || b.dead || !b.ai || !game || game.countdown > 0 || game.client) return;
  const t = b.ai.t; if (!t || t.dead) { endSpearBS(b); b._wp = null; return; }
  if (b.onGround) b.airDashed = false;
  const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz), dy = t.y - b.y, sk = b.skill || 0.5;
  const mi = b.inv.findIndex(i => i && i.k === 'mace');

  // ---------- 1) spear-mace ----------
  if (CFG.botSpearMace && mi >= 0) {
    const S = b._bsp;
    if (S) {
      if (b.dead || b.inWeb || b.using === 'eat' || (b.stunT || 0) > tick || tick > S.end) { endSpearBS(b); }
      else {
        if (b.sel !== mi) holdSlot(b, mi);
        if (S.i < BSP_CURVE.length) {                            // the glide: steer onto the target
          const v = BSP_CURVE[S.i++], L = Math.hypot(t.x + t.vx * 2 - b.x, t.z + t.vz * 2 - b.z) || 1;
          b.vx = (t.x + t.vx * 2 - b.x) / L * v; b.vz = (t.z + t.vz * 2 - b.z) / L * v;
        }
        aimAt(b, t.x, t.y + 1, t.z, true);
        b.in = { f: 1, s: 0, jump: false };
        if (d < BSP_REACH && Math.abs(dy) < 2.2 && b.swingT <= 0 && !S.done) {
          if (directHitBS(b, t, d)) { S.done = true; b._bspCD = tick + 90 + ((Math.random() * 90) | 0); endSpearBS(b); }
        }
      }
    } else if (!botBusyBS(b) && b.onGround && tick > (b._bspCD || 0) && d > 3 && d < 7.5 && Math.abs(dy) < 1.6 && maceReadyBS(b) &&
               (b.health + b.absorption) >= 5 && !(t.shieldUp && Math.random() < 0.7) && Math.random() < 0.08 + 0.12 * sk) {
      aimAt(b, t.x + t.vx * 2, t.y + 1, t.z + t.vz * 2, true);
      holdSlot(b, mi);
      const cd0 = b.dashCD;
      startDash(b);
      if (b.dashCD !== cd0) {
        b._bsp = { i: 0, end: tick + 16, done: false, ws: b.ai.weaponSlot }; b._macePh = 'spear'; b._bspCD = tick + 70 + ((Math.random() * 60) | 0);
        b.ai.weaponSlot = mi;                                    // the normal AI keeps the mace out during the lunge (it would swap back to the sword)
        b.vy = 0;
      }
    }
  }

  // ---------- 2) you're in a cobweb ----------
  if (!CFG.botWebPlan || b.inWeb) return;
  let W = b._wp;
  if (!t.inWeb) { if (W && tick - W.last > 12) b._wp = null; return; }
  if (d > 7 || b.team === t.team) return;
  if (!W) {
    if (tick < (b._wpCD || 0) || b._bsp) return;
    const hp = b.health + b.absorption;
    const hasWind = b.inv.some(i => i && i.k === 'wind' && i.n > 0);
    const hasGap = b.inv.some(i => i && i.k === 'gapple' && i.n > 0);   // (slotOf says -1 while an enemy is close, so look at the items)
    const lowHp = hp < 8 + 5 * (1 - sk) && hasGap && b.regenFx <= 0;
    if (!lowHp && botBusyBS(b)) return;
    let plan;
    if (lowHp) plan = 'run';
    else if (mi >= 0 && hasWind && maceReadyBS(b) && Math.random() < 0.5) plan = 'wm';
    else plan = 'crit';
    W = b._wp = { plan, n: 0, since: tick, last: tick, jumpCD: 0 };
    b._wpCD = tick + 120;
  }
  W.last = tick;
  if (tick - W.since > 200) return;
  if (W.plan !== 'wm') b.windCD = Math.max(b.windCD || 0, 3);   // the chosen plan is the only plan: no surprise wind-charge dive from the old web combo
  if (W.plan === 'run') {
    // you can't be hit while stuck, so the bot gets away first (they won't eat with an enemy within 6 blocks), then the normal heal routine eats
    if (b.using === 'eat') return;
    if (d < 7.5 && tick - W.since < 90) {
      b.yaw += clamp(wrapDeg(Math.atan2(dx, -dz) / DEG - b.yaw), -40, 40); b.pitch *= 0.8;
      b.in = { f: 1, s: 0, jump: b.onGround && Math.random() < 0.04 }; b.sprinting = true;
      if (b.shieldUp) lowerShield(b);
    } else if (b.ai.mode !== 'heal') { b.ai.mode = 'heal'; b.ai.modeT = 0; b.noEatUntil = 0; }
  } else if (W.plan === 'wm') {
    if (!b._macePh && b.onGround && d < 4.2 && tick > (b._wmGo || 0)) {
      if (botThrowWind(b, 89)) { b._macePh = 'dive'; b.windCD = 10; b._maceCD = tick + 200; rollDive(b, t); b._diveMiss = null; b._wmGo = tick + 60; }
      else if (!b.inv.some(i => i && i.k === 'wind' && i.n > 0)) W.plan = 'crit';
    }
    if (b._macePh === 'dive' && !b.onGround && b.vy < -0.05 && maceHeight(b) > 1.5 && b.swingT <= 0) {
      const d3 = Math.hypot(d, dy);
      if (d3 < 3.4 && directHitBS(b, t, d3)) b._macePh = 'done';
    }
  } else if (W.plan === 'crit') {
    if (b._macePh) return;
    const ws = b.ai.weaponSlot; if (ws >= 0 && b.sel !== ws) holdSlot(b, ws);
    aimAt(b, t.x, t.y + 1.1, t.z, true);
    const jump = b.onGround && d < 3 && cooldown(b) > 0.75 && tick >= W.jumpCD;
    b.in = { f: d > 1.6 ? 1 : 0, s: 0, jump };
    if (jump) W.jumpCD = tick + 8;
    if (!b.onGround && b.vy < 0 && d < 3.2 && Math.abs(dy) < 2.2 && cooldown(b) > 0.9) {
      if (directHitBS(b, t, d, true)) W.n++;
    }
  }
};

// each hit of a crit string on a webbed target hits harder: +15% per hit, up to +75%
const _hurtBS = hurt;
hurt = function (t, amount, src) {
  const a = src && src.att;
  if (a && a._wp && a._wp.plan === 'crit' && t && t.inWeb && src.kind === 'melee') amount *= 1 + 0.15 * Math.min(a._wp.n, 5);
  return _hurtBS(t, amount, src);
};
// the web doesn't soak the crit-spammer's swings (it hits you directly), so it never stops to cut the web
const _pickEntityBS = pickEntity;
pickEntity = function (e, reach, dir) {
  const r = _pickEntityBS(e, reach, dir);
  if (!r && e && !e.isPlayer && e._wp && e._wp.plan === 'crit' && e._webBlock && e._webBlock.t === tick) e._webBlock = null;
  return r;
};
const _startGameBS = startGame;
startGame = function () { _startGameBS(); for (const m of mobs) { m._bsp = null; m._wp = null; m._bspCD = 0; m._wpCD = 0; } };
G.startGame = startGame;
(function () {
  for (const sec of MENU) {
    const i = sec.rows.findIndex(x => x[0] === 'maceSwap');
    if (i >= 0) {
      sec.rows.splice(i + 1, 0, ['botSpearMace', 'Bots spear-mace you (lunge + smash)', 'tg'], ['botWebPlan', 'Bots punish you in cobwebs (heal / crit combo / wind + mace)', 'tg']);
      break;
    }
  }
})();
buildMenu();
