// ===== jzzt-trialstyles: every dungeon champion has its own fight style, voice and entrance =====
//  Rotgut (Brawler)    : relentless sprint + jump-crit spam, goes berserk (faster) at half health.
//  Voss (Hunter)       : waits above the gate, mace-dives you, then keeps wind-charge + mace combos coming.
//  Dyna (Demolitionist): kites at range and sends TNT MINECARTS rolling at you. HIT A CART to knock it back at Dyna.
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

// ---------- TNT minecarts ----------
const cartBody = new THREE.MeshLambertMaterial({ color: 0x3a3a42 }), cartBand = new THREE.MeshLambertMaterial({ color: 0xf0f0f0 });
function launchCart(b, t, spread) {
  const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx) + (spread || 0), sp = 0.32;
  const g = new THREE.Group(), tm = new THREE.MeshLambertMaterial({ color: 0xc02020 });
  const bd = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 1.3), cartBody); bd.position.y = 0.25; g.add(bd);
  const tn = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.76), tm); tn.position.y = 0.74; g.add(tn);
  const bn = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.8), cartBand); bn.position.y = 0.74; g.add(bn);
  const c = { x: b.x + Math.cos(a) * 1.4, y: b.y + 0.1, z: b.z + Math.sin(a) * 1.4, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, fuse: 110, owner: b, rev: false, g, tm };
  g.position.set(c.x, c.y, c.z); scene.add(g); TS.carts.push(c);
  sfx('swing', b.x, b.y, b.z, 0.8); burst(c.x, c.y + 0.6, c.z, 6, ['#ffcc66', '#ff8833'], 1.2, 0.4, 0.08, 1);
}
function cartDetonate(c) {
  scene.remove(c.g); TS.carts.splice(TS.carts.indexOf(c), 1);
  if (!c.rev && !player.dead) {                                                     // the blast goes straight through armour: up to 18 damage point-blank (hit before the normal blast so i-frames don't eat it)
    const d = Math.hypot(player.x - c.x, player.y + 0.9 - (c.y + 0.5), player.z - c.z);
    if (d < 5.2) { player.invul = 0; hurt(player, 7 + 14 * (1 - d / 5.2), { kind: 'explosion', att: c.owner, bypass: true }); knockback(player, 1.3, player.x - c.x, player.z - c.z); }
  }
  explode(c.x, c.y + 0.5, c.z, c.rev ? player : c.owner, 5.2);
  if (c.rev && c.owner && !c.owner.dead && Math.hypot(c.owner.x - c.x, c.owner.z - c.z) < 5.2) { hurt(c.owner, 9, { kind: 'explosion', att: player, bypass: true }); dgLine(c.owner, 'hit'); }
}
function cartsClear() { for (const c of TS.carts) scene.remove(c.g); TS.carts.length = 0; }
function cartsTick() {
  for (const c of TS.carts.slice()) {
    c.fuse--;
    const tg = c.rev ? c.owner : player, dx = tg.x - c.x, dz = tg.z - c.z, d = Math.hypot(dx, dz) || 1, sp = c.rev ? 0.5 : 0.32;
    const k = c.rev ? 0.25 : 0.07; c.vx += (dx / d * sp - c.vx) * k; c.vz += (dz / d * sp - c.vz) * k;      // it steers a little toward its target
    const m = Math.hypot(c.vx, c.vz) || 1; c.vx = c.vx / m * sp; c.vz = c.vz / m * sp;
    const nx = c.x + c.vx, nz = c.z + c.vz;
    if (isSolid(getB(nx, c.y + 0.2, nz))) { if (!isSolid(getB(nx, c.y + 1.2, nz)) && !isSolid(getB(nx, c.y + 2.2, nz))) { c.y += 1; c.x = nx; c.z = nz; } else { cartDetonate(c); continue; } } else { c.x = nx; c.z = nz; }
    if (!isSolid(getB(c.x, c.y - 0.1, c.z))) c.y -= 0.3;
    c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = Math.atan2(c.vx, c.vz);
    c.tm.color.setHex(c.fuse < 40 && (c.fuse >> 2) % 2 ? 0xffffff : 0xc02020);
    if (tick % 2 === 0) burst(c.x, c.y + 1.1, c.z, 1, ['#ffcc66', '#ff8833', '#888888'], 0.6, 0.4, 0.05, 1);
    const victims = c.rev ? [c.owner] : [player];
    let near = false; for (const v of victims) if (v && !v.dead && Math.hypot(v.x - c.x, v.z - c.z) < 1.7 && Math.abs(v.y - c.y) < 2) near = true;
    if (near || c.fuse <= 0) cartDetonate(c);
  }
}
// hitting a cart knocks it back at its owner
const _playerControlTS = playerControl;
playerControl = function (p) {
  if (TS.carts.length && typeof clickQ !== 'undefined' && clickQ > 0 && !p.dead && p === player) {
    const d = p.look(), ex = p.x, ey = p.y + p.eyeH, ez = p.z;
    for (const c of TS.carts) {
      if (c.rev) continue;
      const t = rayBox(ex, ey, ez, d[0], d[1], d[2], [c.x - 0.7, c.y, c.z - 0.8, c.x + 0.7, c.y + 1.2, c.z + 0.8]);
      if (t >= 0 && t <= 4.2) { c.rev = true; c.fuse = Math.max(c.fuse, 80); sfx('hit', c.x, c.y, c.z); burst(c.x, c.y + 0.8, c.z, 10, ['#ffffff', '#ffcc66'], 2, 0.5, 0.1, 2); feed('You sent the TNT cart back!', '#ffd23a'); break; }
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
  } else if (st === 'hunter' || st === 'trapper') {
    if (hasMace && hasWind && !b._macePh && b.onGround && hp >= 7 && d > 1.5 && d < 6.5 && Math.abs(dy) < 2.2 && tick >= (b._tsCombo || 0) && typeof botThrowWind === 'function') {
      b._tsCombo = tick + 8;
      if (Math.random() < (st === 'hunter' ? 0.12 : 0.07) + (t.inWeb ? 0.15 : 0) + (tick - (b._ambushAt || -999) < 220 ? 0.3 : 0) && botThrowWind(b, 89)) { b._macePh = 'dive'; b._maceCD = tick + 60; b._mpCD = tick + 100; b._tsCombo = tick + 90 + ((Math.random() * 50) | 0); b.windCD = 10; if (typeof rollDive === 'function') rollDive(b, t); }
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
  } else if (st === 'demo') {
    // kite at range, send carts
    if (b.onGround && !b._macePh) {
      if (d < 5.5) b.in = { f: -1, s: (tick >> 4) & 1 ? 1 : -1, jump: false }; else if (d > 13) b.in = { f: 1, s: 0, jump: false };
      else b.in = { f: 0, s: (tick >> 5) & 1 ? 1 : -1, jump: false };
    }
    const need = hp < 10 ? 55 : 80;
    if (d > 3.5 && d < 28 && tick >= (b._cartAt || 0)) {
      b._cartAt = tick + need + ((Math.random() * 40) | 0);
      launchCart(b, t, 0); if (hp < 12 || Math.random() < 0.35) { launchCart(b, t, 0.5); launchCart(b, t, -0.5); }
      if (Math.random() < 0.5) dgLine(b, 'land');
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
  if (!DNG || !t || !t._dg || t.isPlayer || !game) return;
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
