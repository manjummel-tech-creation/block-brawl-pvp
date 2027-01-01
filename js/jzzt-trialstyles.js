// ===== jzzt-trialstyles: every dungeon champion has its own fight style, voice and entrance =====
//  Rotgut (Brawler)    : relentless sprint + jump-crit spam, goes berserk (faster) at half health.
//  Voss (Hunter)       : waits above the gate, mace-dives you, then keeps wind-charge + mace combos coming.
//  Dyna (Demolitionist): kites at range, lays rail + a TNT MINECART on your path, then shoots it with an arrow when you're next to it. Shoot a cart yourself from range, or hit it with your sword to defuse it. Stepping on one sets it off.
//  Kage (Trapper)      : ambush from above, then webs your feet and pounces (in a cobweb you take double damage from everyone).
//  The Warden          : see jzzs-wardenai.js.
// Plus: speech bubbles (intro / taunts / death), entrance cutscenes, death bursts, and everyone is a bit faster.
const TS = { carts: [], sayEl: null, sayT: 0 };
const DG_LINES = {
  Rotgut: { intro: ['Fresh meat! Come here!', 'Another one for the pit!'], hit: ['That all you got?!', 'Hah! Tickles!'], land: ['Squish!', 'Stay down!'], half: ['NOW I\'M ANGRY!'], low: ['No... not like this...'], die: ['Tell Voss... he\'s next...'] },
  Voss:   { intro: ['Look up.'], hit: ['Nice reflexes.', 'You\'ll tire.'], land: ['From above, always.', 'Never look down.'], half: ['Time to climb again.'], low: ['Impossible...'], die: ['The gate... holds nothing for you...'] },
  Dyna:   { intro: ['Lit the fuse before you walked in!', 'Hope you like fireworks.'], hit: ['Careful, I\'m flammable!', 'Ow! Okay, bigger boom.'], land: ['BOOM!', 'Kaboom, baby.'], half: ['Ohh, the good stuff now!'], low: ['Last cart...'], die: ['Should\'ve... packed more TNT...'] },
  Kage:   { intro: ['Shh.'], hit: ['Hm. Not bad.', 'You bleed like the rest.'], land: ['Caught.', 'Stuck. Perfect.'], half: ['Enough games.'], low: ['You can\'t... see me...'], die: ['The Warden... sees everything...'] },
  'THE WARDEN': { intro: ['I have waited a long time for someone worth killing.'], hit: ['Good.', 'Again.', 'Finally.'], land: ['Too slow.', 'You were mine the moment you walked in.'], half: ['You are better than the others.', 'Impressive. Now stop playing.'], low: ['I will not fall to you!'], die: ['Well... fought...'] }
};
const tsPick = a => a[(Math.random() * a.length) | 0];
function dgSay(b, text) {
  if (!game || game.over || !b) return;
  let el = TS.sayEl;
  if (!el) {
    el = TS.sayEl = document.createElement('div'); el.id = 'dgSay';
    el.style.cssText = 'position:fixed;left:50%;bottom:19%;transform:translateX(-50%);max-width:70vw;padding:9px 20px;background:rgba(10,4,6,.72);border:1px solid rgba(255,110,80,.45);border-radius:4px;color:#f2e6dc;font:italic 600 19px/1.3 Georgia,serif;text-align:center;letter-spacing:.3px;pointer-events:none;opacity:0;transition:opacity .25s;z-index:30;text-shadow:0 1px 3px #000';
    document.body.appendChild(el);
  }
  el.innerHTML = `<span style="font:700 13px sans-serif;letter-spacing:2px;color:${b.boss ? '#ff5a3a' : '#ffb04a'};text-transform:uppercase;display:block;margin-bottom:2px">${b.name}</span>“${text}”`;
  el.style.opacity = '1'; TS.sayT = performance.now() + 3200 + text.length * 35;
  sfx('place', b.x, b.y, b.z, 0.3);
}
function dgLine(b, key, chance) {
  const L = DG_LINES[b.name]; if (!L || !L[key]) return;
  if (chance !== undefined && Math.random() > chance) return;
  dgSay(b, tsPick(L[key]));
}
setInterval(() => { if (TS.sayEl && TS.sayEl.style.opacity === '1' && performance.now() > TS.sayT) TS.sayEl.style.opacity = '0'; }, 250);

// ---------- TNT minecarts: the real way. Place a rail, place a TNT minecart on it, then shoot it with an arrow when you're next to it. ----------
const railMat = new THREE.MeshLambertMaterial({ color: 0x8a8a92 }), tieMat = new THREE.MeshLambertMaterial({ color: 0x6a4a2a }), cartBody = new THREE.MeshLambertMaterial({ color: 0x3a3a42 }), cartBand = new THREE.MeshLambertMaterial({ color: 0xf0f0f0 });
function tsFloorY(x, z, y0) { for (let y = Math.floor(y0) + 2; y > y0 - 6; y--) if (isSolid(getB(Math.floor(x), y - 1, Math.floor(z))) && !isSolid(getB(Math.floor(x), y, Math.floor(z)))) return y; return null; }
function placeCart(b, x, z, y0) {
  const y = tsFloorY(x, z, y0); if (y === null) return false;
  const g = new THREE.Group(), tm = new THREE.MeshLambertMaterial({ color: 0xc02020 }), rot = Math.random() < 0.5 ? 0 : Math.PI / 2;
  for (const sx of [-0.38, 0.38]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 3.2), railMat); r.position.set(sx, 0.04, 0); g.add(r); }
  for (let k = -1.4; k <= 1.41; k += 0.7) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.14), tieMat); t.position.set(0, 0.025, k); g.add(t); }
  const bd = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 1.3), cartBody); bd.position.y = 0.32; g.add(bd);
  const tn = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.76), tm); tn.position.y = 0.8; g.add(tn);
  const bn = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.8), cartBand); bn.position.y = 0.8; g.add(bn);
  g.rotation.y = rot; g.position.set(x, y, z); scene.add(g);
  const c = { x, y, z, owner: b, age: 0, g, tm };
  TS.carts.push(c); sfx('place', x, y, z, 0.9); burst(x, y + 0.5, z, 8, ['#888888', '#c8a060'], 1.2, 0.4, 0.08, 1);
  return true;
}
function cartDetonate(c) {
  if (TS.carts.indexOf(c) < 0) return;
  scene.remove(c.g); TS.carts.splice(TS.carts.indexOf(c), 1);
  if (!player.dead) {                                                               // the blast goes straight through armour: up to ~9 damage point-blank (hit before the normal blast so i-frames don't eat it)
    const d = Math.hypot(player.x - c.x, player.y + 0.9 - (c.y + 0.5), player.z - c.z);
    if (d < 4.6) { player.invul = 0; hurt(player, 2.5 + 6.5 * (1 - d / 4.6), { kind: 'explosion', att: c.owner, bypass: true }); knockback(player, 1.0, player.x - c.x, player.z - c.z); }
  }
  for (const m of mobs) {                                                           // ...and it hurts the champions too (Dyna included) if they're too close
    if (m.isPlayer || m.dead) continue;
    const d = Math.hypot(m.x - c.x, m.y + 0.9 - (c.y + 0.5), m.z - c.z);
    if (d < 4.6) { m.invul = 0; hurt(m, 2.5 + 6.5 * (1 - d / 4.6), { kind: 'explosion', att: null, bypass: true }); knockback(m, 1.0, m.x - c.x, m.z - c.z); }
  }
  explode(c.x, c.y + 0.5, c.z, c.owner, 4.4);
  for (const o of TS.carts.slice()) if (Math.hypot(o.x - c.x, o.z - c.z) < 5.5) setTimeout(() => { if (DNG && game && !game.over) cartDetonate(o); }, 120);   // chain reaction
}
function cartsClear() { for (const c of TS.carts) scene.remove(c.g); TS.carts.length = 0; }
function cartsTick() {
  for (const c of TS.carts.slice()) {
    c.age++;
    const flash = c.age > 480 ? (c.age >> 2) % 2 : (c.age > 330 ? (c.age >> 3) % 2 : 0);
    c.tm.color.setHex(flash ? 0xffffff : 0xc02020);
    if (c.age > 560) { cartDetonate(c); continue; }                                    // it just goes off eventually
    if (!player.dead && Math.hypot(player.x - c.x, player.z - c.z) < 1.1 && Math.abs(player.y - c.y) < 1.6) cartDetonate(c);   // stepping on it sets it off
    else if (tick % 4 === 0) burst(c.x, c.y + 1.2, c.z, 1, ['#ffcc66', '#ff8833'], 0.5, 0.35, 0.04, 1);
  }
}
// Dyna shoots a cart with an arrow
function bsSeesSafe(b) { return typeof bsSees !== 'function' || bsSees(b); }
function dynaShoot(b, c) {
  const sx = b.x, sy = b.y + b.eyeH - 0.1, sz = b.z, tx = c.x, ty = c.y + 0.6, tz = c.z, dx = tx - sx, dy = ty - sy, dz = tz - sz, d = Math.hypot(dx, dy, dz) || 1, v = 3;
  const a = { x: sx, y: sy, z: sz, vx: dx / d * v, vy: dy / d * v + 0.03 * d / v, vz: dz / d * v, shooter: b, crit: true, base: 2, inGround: false, life: 200, age: 0, ts: true };
  a.mesh = new THREE.Mesh(arrowGeo, arrowCritMat); scene.add(a.mesh); a.px = a.x; a.py = a.y; a.pz = a.z; arrows.push(a);
  b.swingT = 6; sfx('bow', b.x, b.y, b.z);
}
// any arrow that flies through a cart sets it off (so you can shoot them from a distance too)
const _tickArrowTS = tickArrow;
tickArrow = function (a) {
  if (TS.carts.length && !a.inGround && !a.dead) {
    const sp = Math.hypot(a.vx, a.vy, a.vz) || 1, dx = a.vx / sp, dy = a.vy / sp, dz = a.vz / sp;
    for (const c of TS.carts.slice()) { const t = rayBox(a.x, a.y, a.z, dx, dy, dz, [c.x - 0.8, c.y, c.z - 0.8, c.x + 0.8, c.y + 1.2, c.z + 0.8]); if (t >= 0 && t <= sp + 0.3) { a.dead = true; cartDetonate(c); return; } }
  }
  return _tickArrowTS(a);
};
// hitting a cart with your sword defuses it
const _playerControlTS = playerControl;
playerControl = function (p) {
  if (TS.carts.length && typeof clickQ !== 'undefined' && clickQ > 0 && !p.dead && p === player) {
    const d = p.look(), ex = p.x, ey = p.y + p.eyeH, ez = p.z;
    for (const c of TS.carts) {
      const t = rayBox(ex, ey, ez, d[0], d[1], d[2], [c.x - 0.7, c.y, c.z - 0.8, c.x + 0.7, c.y + 1.2, c.z + 0.8]);
      if (t >= 0 && t <= 4.2) { scene.remove(c.g); TS.carts.splice(TS.carts.indexOf(c), 1); sfx('hit', c.x, c.y, c.z); burst(c.x, c.y + 0.8, c.z, 12, ['#ffffff', '#888888'], 2, 0.5, 0.1, 2); feed('You defused the TNT cart!', '#ffd23a'); break; }
    }
  }
  return _playerControlTS(p);
};

// ---------- the fight styles ----------
const _botTickTS = botTick;
botTick = function (b) {
  _botTickTS(b);
  if (!DNG || !b._dg || b.boss || b._dg.wait || b.dead || !game || game.over || game.countdown > 0 || (typeof CUT !== 'undefined' && CUT.on)) return;
  const t = b.ai && b.ai.t; if (!t || t.dead || b.inWeb || (b.stunT || 0) > tick || b.gliding) return;
  if (b._macePh === 'dive' && !b.onGround && b.y > t.y + 1.5) {                       // in the air: lead the target and close in fast
    const h = b.y - t.y, tr = Math.max(3, Math.sqrt(2 * h / 0.08)), lx = t.x + (t.vx || 0) * tr, lz = t.z + (t.vz || 0) * tr, ld = Math.hypot(lx - b.x, lz - b.z) || 1, sp = Math.min(0.45, ld / tr + 0.05);
    aimAt(b, lx, t.y + 1, lz, true); b.in = { f: ld > 0.5 ? 1 : 0, s: 0, jump: false }; b.sprinting = true; b._tsSp = sp;
    if (b.vy < 0 && Math.hypot(t.x - b.x, t.z - b.z) < 2 && h < 4 && !b._smash) { b._smash = 1; swing(b); attack(b, t, 2.6); b._macePh = 'done'; }
  } else if (b.onGround) b._smash = 0;
  const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz), dy = t.y - b.y, st = b._dg.spec.style, hp = b.health + b.absorption, hasWind = b.inv.some(i => i && i.k === 'wind' && i.n > 0), hasMace = b.inv.some(i => i && i.k === 'mace');
  if (st === 'brawler') {
    if (d < 3.4 && b.onGround && tick >= (b._jc || 0) && !b._macePh) { b.in = Object.assign({}, b.in || {}, { f: 1, jump: true }); b._jc = tick + 12 + ((Math.random() * 8) | 0); }
    if (hp < 12) b.sprinting = true;
  } else if (st === 'hunter' || st === 'trapper' || st === 'demo') {
    if (hasMace && hasWind && !b._macePh && b.onGround && hp >= 7 && d > 1.5 && d < 6.5 && Math.abs(dy) < 2.2 && tick >= (b._tsCombo || 0) && typeof botThrowWind === 'function') {
      b._tsCombo = tick + 8;
      if (Math.random() < (st === 'hunter' ? 0.12 : st === 'demo' ? 0.1 : 0.07) + (t.inWeb ? 0.15 : 0) + (tick - (b._ambushAt || -999) < 220 ? 0.3 : 0) && botThrowWind(b, 89)) { b._macePh = 'dive'; b._maceCD = tick + 60; b._mpCD = tick + 100; b._tsCombo = tick + 90 + ((Math.random() * 50) | 0); b.windCD = 10; if (typeof rollDive === 'function') rollDive(b, t); }
    }
    if (st === 'trapper') {
      b._webHum = 0;
      if (d < 7 && d > 1.8 && b.onGround && tick >= (b._webAt || 0) && !b._macePh && typeof botPlace === 'function' && Math.random() < 0.06) {
        if (botPlace(b, Math.floor(t.x), Math.floor(t.y), Math.floor(t.z), true)) { b._webAt = tick + 150; if (Math.random() < 0.5) dgLine(b, 'land'); }
      }
      const pi = b.inv.findIndex(i => i && i.k === 'pearl' && i.n > 0);
      if (pi >= 0 && d > 14 && d < 30 && b.onGround && tick >= (b._pearlAt || 0) && Math.random() < 0.03) {
        b._pearlAt = tick + 300; b.select(pi); aimAt(b, t.x, t.y + 1, t.z, true); b.pitch = clamp(b.pitch - 6 - d * 0.35, -89, 89); b.inv[pi].n--; if (b.inv[pi].n <= 0) b.inv[pi] = null; throwPearl(b); b._reslot = tick + 4;
      }
    }
  }
  if (st === 'demo') {
    // Dyna fights like a real duelist (sword, crits, mace + wind-charge dives from the combo block above) and uses the carts as a trick, not as his whole game:
    // he only lays one when you're 6-13 blocks away, never more than two, and he never gets within 3 of his own cart
    if (b.onGround && !b._macePh && d < 3.2 && tick >= (b._jc || 0)) { b.in = Object.assign({}, b.in || {}, { f: 1, jump: true }); b._jc = tick + 14 + ((Math.random() * 8) | 0); }   // jump-crits
    const mine = TS.carts.filter(c => c.owner === b);
    // he lays a rail + TNT cart right next to himself, on the line towards you (he has to be close to place it: no placing from 20 blocks away)
    if (mine.length < 2 && d > 6 && d < 13 && tick >= (b._cartAt || 0) && b.onGround && bsSeesSafe(b)) {
      const ux = dx / d, uz = dz / d, off = 3.2 + Math.random() * 1.8, jit = (Math.random() - 0.5) * 3, cx = b.x + ux * off - uz * jit, cz = b.z + uz * off + ux * jit;
      if (placeCart(b, cx, cz, b.y)) { b._cartAt = tick + 260 + ((Math.random() * 120) | 0); swing(b); if (Math.random() < 0.4) dgLine(b, 'land'); }
      else b._cartAt = tick + 15;
    }
    if (tick >= (b._shootAt || 0)) {
      for (const c of mine) {
        const cd = Math.hypot(t.x - c.x, t.z - c.z), approaching = cd < Math.hypot(t.x - (t.vx || 0) * 3 - c.x, t.z - (t.vz || 0) * 3 - c.z);
        if (cd < 3.8 && Math.abs(t.y - c.y) < 2.5 && (approaching || cd < 2.2) && Math.hypot(c.x - b.x, c.z - b.z) < 32) { dynaShoot(b, c); b._shootAt = tick + 14; break; }
      }
    }
    if (b._reslot && tick >= b._reslot) { b._reslot = 0; b.select(b.ai.weaponSlot >= 0 ? b.ai.weaponSlot : 0); }
  }
  if (b._reslot && tick >= b._reslot) { b._reslot = 0; if (!b._macePh) b.select(b.ai.weaponSlot >= 0 ? b.ai.weaponSlot : 0); }
};
// ---------- everyone in the dungeon is a bit quicker ----------
const _moveRelTS = moveRelative;
moveRelative = function (e, strafe, forward, factor) {
  if (e._dg && !e.boss && DNG) { if (e._macePh === 'dive' && !e.onGround) { e.vy = Math.max(e.vy - 0.02, -1.1); factor *= 1.8; } else if (e.onGround) factor *= e._dg.spec.style === 'brawler' && e.health < 10 ? 1.22 : 1.08; }
  return _moveRelTS(e, strafe, forward, factor);
};

// ---------- dialogue, entrances, death ----------
const _dealDamageTS = dealDamage;
dealDamage = function (t, amt, src) {
  const hpB = t.health + (t.absorption || 0), r = _dealDamageTS(t, amt, src);
  if (DNG && game && !game.over) {
    const ch = t._dg ? t : (src && src.att && src.att._dg ? src.att : null);
    if (ch && !ch.dead && (t === player || t._dg)) {
      const hpA = ch.health + (ch.absorption || 0);
      if (tick >= (ch._sayCD || 0)) {
        if (t === ch) { if (hpA < 20 * 0.5 && !ch._saidHalf) { ch._saidHalf = 1; dgLine(ch, 'half'); ch._sayCD = tick + 120; } else if (hpA < 6 && !ch._saidLow) { ch._saidLow = 1; dgLine(ch, 'low'); ch._sayCD = tick + 120; } else if (Math.random() < 0.18) { dgLine(ch, 'hit'); ch._sayCD = tick + 240; } }
        else if (t === player && Math.random() < 0.22) { dgLine(ch, 'land'); ch._sayCD = tick + 240; }
      }
    }
  }
  return r;
};
const _dieTS = die;
die = function (t, src) {
  _dieTS(t, src);
  if (!DNG || !t || !t._dg || t.isPlayer || !game || !t.dead) return;      // (a popped totem is not a death)
  burst(t.x, t.y + 1, t.z, 40, ['#ffffff', '#ffb04a', '#ff4a2a', '#222222'], 5, 1.2, 0.14, -0.5, 1); sfx('death', t.x, t.y, t.z, 0.8);
  dgLine(t, 'die');
};
const _gameTickTS = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickTS();
  if (tick === t0 || !DNG || !game || game.over) return;
  cartsTick();
  for (const b of dgBots()) {
    if (b.dead || b._dg.wait || b._dg.entered) continue;
    b._dg.entered = true;
    if (b._dg.ambush) { dgLine(b, 'intro'); burst(b.x, b.y + 0.5, b.z, 14, ['#222222', '#555555'], 1.5, 0.6, 0.1, 1); continue; }
    if (b.boss) { setTimeout(() => { if (DNG && game && !game.over && !b.dead) dgLine(b, 'intro'); }, 3200); continue; }   // after the boss cutscene
    const line = () => dgLine(b, 'intro');
    const ok = typeof cutStart === 'function' && cutStart({ dur: 3.0, freeze: true, pose: poseBoss(b), caption: `${b.name.toUpperCase()}<br><span style="font-size:18px;font-weight:400;letter-spacing:2px;color:#ffc89a">${b._dg.spec.title}</span>`, done: line });
    if (ok) { sfx(b._dg.spec.style === 'demo' ? 'boom' : 'death', b.x, b.y, b.z, 0.6); burst(b.x, b.y + 1, b.z, 30, b._dg.spec.style === 'demo' ? ['#ffcc66', '#ff8833', '#888888'] : ['#ff4a2a', '#ffb04a'], 3, 1, 0.12, 0, 1); } else line();
  }
};
const _startGameTS = startGame;
startGame = function (...a) { cartsClear(); if (TS.sayEl) TS.sayEl.style.opacity = '0'; return _startGameTS(...a); };
G.startGame = startGame;
const _toMenuTS = toMenu;
toMenu = function () { cartsClear(); if (TS.sayEl) TS.sayEl.style.opacity = '0'; _toMenuTS(); };

// ambushers are completely invisible (model, name tag, held item) until they leap
const _updateModelsTS = updateModels;
updateModels = function (alpha) {
  _updateModelsTS(alpha);
  if (!DNG) return;
  for (const b of dgBots()) if (b._dg.ambush && !b._dg.sprung && !b.dead && b.parts) { b.parts.root.visible = false; if (b.parts.tag) b.parts.tag.visible = false; }
};
