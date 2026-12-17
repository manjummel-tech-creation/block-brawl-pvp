// ===== jzzp-dungeon: DUNGEON mode, five trials in a dark, menacing stone dungeon, ending with THE WARDEN =====
// Pick Mode -> "Dungeon (5 trials + boss)". You start in the first chamber. Each trial is a chamber with a gate (obsidian) in front of the
// next one. Beat everyone in the chamber and the gate grinds open (row by row) so you can walk on; the next group is waiting behind it and
// wakes up when you step through. Stronger bots every trial:
//   I   Grunts    (3)  leather, stone sword, slow
//   II  Soldiers  (4)  chain, iron sword, a gapple
//   III Knights   (4)  iron + protection, sharper iron, 2 gapples
//   IV  Elites    (5)  diamond + protection, sharpened diamond sword, 3 gapples, a totem
//   V   THE WARDEN + 2 Guards: netherite, glowing red aura, 30% faster, huge, tougher (netherite, extra hearts, 4 totems), shrugs off knockback, always hunting you,
//       and every few seconds its aura PULSES: a red ring that shoves you back and hurts if you're within 5 blocks (faster as it loses totems).
// You heal a bit between trials. The dungeon walls can't be mined. Dark fog, no sky, and you carry a flickering torch.
// Setting: just pick the mode (offline only). CFG.dungeonAura = false turns the boss pulse off.
if (CFG.dungeonAura === undefined) CFG.dungeonAura = true; DEF.dungeonAura = true;
const DG = { G: 3, RW: 18, N: 5 };                                                 // floor height, room pitch, trials
const dgWall = k => DG.RW * k;                                                    // x of wall plane k (0 .. 5)
function genDungeon(seed) {
  srand(seed); allocWorld(dgWall(5) + 1, 16, 24); VOID_Y = -30;
  const G = DG.G, DS = B.DEEPSLATE, NB = B.NETHER_BRICK, OB = B.OBSIDIAN, GS = B.GLOWSTONE;
  const fill = (x0, x1, y0, y1, z0, z1, id) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) rawSet(x, y, z, id); };
  fill(0, WX - 1, 0, 2, 0, WZ - 1, B.BEDROCK);
  fill(0, WX - 1, G, 11, 0, WZ - 1, DS);                                          // one big block of rock...
  for (let r = 0; r < DG.N; r++) {                                                // ...with five chambers carved out
    const x0 = dgWall(r) + 1, x1 = dgWall(r + 1) - 1, cx = (x0 + x1) >> 1;
    fill(x0, x1, G + 1, 9, 1, WZ - 2, 0);
    for (let x = x0; x <= x1; x++) for (let z = 1; z < WZ - 1; z++) {            // worn floor: cobble patches + a nether-brick path between the gates
      if (rnd() < 0.22) rawSet(x, G, z, B.COBBLE);
      if (z >= 10 && z <= 13 && (x + z) % 2 === 0) rawSet(x, G, z, NB);
    }
    for (let x = x0 + 3; x <= x1 - 3; x += 6) for (let z = 4; z < WZ - 2; z += 8) rawSet(x, 10, z, GS);   // dim lights in the ceiling
    const boss = r === DG.N - 1;
    for (const [px, pz] of [[cx - 4, 5], [cx - 4, 18], [cx + 4, 5], [cx + 4, 18], ...(boss ? [[cx, 8], [cx, 15]] : [])]) {
      fill(px, px, G + 1, 9, pz, pz, boss ? OB : DS); if (boss) rawSet(px, 9, pz, GS);
    }
    for (const z of [5, 18]) { rawSet(x0 - 1, 6, z, GS); rawSet(x1 + 1, 6, z, GS); }                      // wall "torches"
    if (boss) for (let x = x0; x <= x1; x++) for (let z = 1; z < WZ - 1; z++) if ((x - cx) * (x - cx) + (z - 11.5) * (z - 11.5) < 40 && rnd() < 0.6) rawSet(x, G, z, B.WOOL_R);   // blood-red ritual circle
  }
  for (let k = 1; k < DG.N; k++) { fill(dgWall(k), dgWall(k), G + 1, 7, 11, 13, OB); fill(dgWall(k), dgWall(k), 8, 8, 10, 14, GS); }   // the gates
  spawns = []; for (let r = 0; r < DG.N; r++) for (const z of [6.5, 11.5, 16.5]) spawns.push([dgWall(r) + 4.5, G + 1, z]);
}
NEW_MAPS.dungeon = genDungeon;
ATMO.dungeon = { bg: 0x040104, fog: 0x0b0408, near: 4, far: 30, sky: false, tint: 0.78, light: 0.55 };
(function () {
  const m = MENU[0].rows.find(x => x[0] === 'map'); if (m && !m[3].some(o => o[0] === 'dungeon')) m[3].push(['dungeon', 'Dungeon (dark, 5 chambers)']);
  const r = MENU[0].rows.find(x => x[0] === 'mode'); if (r && !r[3].some(o => o[0] === 'dungeon')) r[3].push(['dungeon', 'Dungeon (5 trials + boss)']);
})();

const DG_SPECS = [
  { room: 0, label: 'Grunt',   n: 3, skill: 0.25, aggro: 0.5,  armor: 'leather', prot: 0, tier: 'stone',   sharp: 0, gap: 0, totems: 0 },
  { room: 1, label: 'Soldier', n: 4, skill: 0.45, aggro: 0.65, armor: 'chain',   prot: 0, tier: 'iron',    sharp: 0, gap: 1, totems: 0 },
  { room: 2, label: 'Knight',  n: 4, skill: 0.65, aggro: 0.75, armor: 'iron',    prot: 1, tier: 'iron',    sharp: 2, gap: 2, totems: 0 },
  { room: 3, label: 'Elite',   n: 5, skill: 0.85, aggro: 0.9,  armor: 'diamond', prot: 3, tier: 'diamond', sharp: 2, gap: 3, totems: 1 },
  { room: 4, label: 'Guard',   n: 2, skill: 0.85, aggro: 0.95, armor: 'diamond', prot: 3, tier: 'diamond', sharp: 3, gap: 2, totems: 1 },
  { room: 4, label: 'THE WARDEN', n: 1, boss: true, skill: 1, aggro: 1, armor: 'netherite', prot: 0, tier: 'netherite', sharp: 5, gap: 4, totems: 4 }
];
const DG_TRIAL = ['I · THE GRUNTS', 'II · THE SOLDIERS', 'III · THE KNIGHTS', 'IV · THE ELITES', 'V · THE WARDEN'];
let DNG = null;                                                                    // { cleared:[..], pending, torch, aura..., }
const dgRoomOf = x => clamp(Math.floor(x / DG.RW), 0, DG.N - 1);
const dgBots = () => mobs.filter(m => m._dg);

const _startGameDG = startGame;
startGame = function (...a) {
  dgCleanup();
  if (CFG.mode !== 'dungeon' || (typeof NET !== 'undefined' && NET.role)) { DNG = null; return _startGameDG(...a); }
  const total = DG_SPECS.reduce((s, p) => s + p.n, 0);
  const keep = { mode: CFG.mode, bots: CFG.bots, allies: CFG.allies, win: CFG.win, map: CFG.map, killcam: CFG.killcam };
  Object.assign(CFG, { mode: 'teams', bots: total, allies: 0, win: 'last', map: 'dungeon' });
  try { _startGameDG(...a); } finally { Object.assign(CFG, keep); }
  if (!game) return;
  const bots = mobs.filter(m => !m.isPlayer);
  DNG = { opened: [], doors: {}, bossBar: null, pulseAt: 0, ring: null, aura: null, glow: null, torch: null, vig: null, started: tick, door: [], intro: 0 };
  let bi = 0;
  const G = DG.G;
  for (const sp of DG_SPECS) {
    for (let i = 0; i < sp.n; i++) {
      const b = bots[bi++]; if (!b) break;
      b._dg = { room: sp.room, spec: sp, wait: sp.room > 0, boss: !!sp.boss }; b.boss = !!sp.boss;
      b.team = 'blue'; b.teamCol = '#ff6060'; b.name = sp.boss ? sp.label : `${sp.label} ${i + 1}`;
      b.skill = sp.skill; b.aggro = sp.aggro; b.armor = sp.armor; b.prot = sp.prot; b.totemsMax = sp.totems; b.arrows = 0;
      const inv = [{ k: 'sword', tier: sp.tier, sharp: sp.sharp }]; if (sp.gap) inv.push({ k: 'gapple', n: sp.gap });
      while (inv.length < 9) inv.push(null);
      b.inv = inv; b.kitProto = JSON.parse(JSON.stringify({ inv, arrows: 0 })); b.ai.weaponSlot = 0; b.select(0);
      // model again with the right armour
      if (b.parts) scene.remove(b.parts.root); b.mats = []; makeModel(b); drawTag(b); setHeldVisual(b);
      if (typeof botTotemSetup === 'function') botTotemSetup(b);
      if (typeof botOffInit === 'function') botOffInit(b);
      // stand in its chamber (east half)
      const x0 = dgWall(sp.room) + 1;
      for (let t = 0; t < 40; t++) {
        const x = x0 + 8 + Math.random() * 8, z = 3 + Math.random() * 17;
        let clear = true; for (const [ox, oz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (getB(Math.floor(x) + ox, G + 1, Math.floor(z) + oz)) clear = false;
        if (!clear) continue;
        if (sp.boss) { spawnPoint(b, [x0 + 12, G + 1, 11.5]); break; }
        if (sp.room === 0 && Math.hypot(x - 3.5, z - 11.5) < 9) continue;
        spawnPoint(b, [x, G + 1, z]); break;
      }
      b.yaw = 90; b.pyaw = 90;
      if (sp.boss) { b.absorption = 10; b.parts.root.scale.set(1.3, 1.3, 1.3); }
    }
  }
  spawnPoint(player, [3.5, G + 1, 11.5]); player.yaw = player.pyaw = -90; player.pitch = 0;
  dgAtmosphere();
  feed('DUNGEON: beat every trial to open the next gate. Five trials. Then THE WARDEN.', '#ff6a4a');
  centerMsg('TRIAL I', 'THE GRUNTS');
  setTimeout(() => { if (game && !game.over && DNG) centerMsg('', ''); }, 2200);
};
G.startGame = startGame;

function dgAtmosphere() {
  scene.background.setHex(0x040104); scene.fog.color.setHex(0x0b0408); scene.fog.near = 4; scene.fog.far = 30;
  DNG.torch = new THREE.PointLight(0xff8a3a, 1.2, 18, 1.5); scene.add(DNG.torch);
  DNG.glow = new THREE.PointLight(0xff1a1a, 0, 22, 1.4); scene.add(DNG.glow);
  DNG.aura = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff1a1a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  DNG.aura.visible = false; scene.add(DNG.aura);
  DNG.ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  DNG.ring.rotation.x = -Math.PI / 2; DNG.ring.visible = false; scene.add(DNG.ring); DNG.ringT = 99;
  if (!document.getElementById('dgVig')) {
    const v = document.createElement('div'); v.id = 'dgVig';
    v.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 38%,rgba(0,0,0,.78) 100%);display:none';
    document.body.insertBefore(v, document.querySelector('#hud'));
  }
  document.getElementById('dgVig').style.display = 'block';
}
function dgCleanup() {
  if (DNG) for (const o of [DNG.torch, DNG.glow, DNG.aura, DNG.ring]) if (o) scene.remove(o);
  const v = document.getElementById('dgVig'); if (v) v.style.display = 'none';
}
const _toMenuDG = toMenu;
toMenu = function () { dgCleanup(); DNG = null; _toMenuDG(); };

// ---------- the walls are solid rock: only the gates can open ----------
let dgAllow = false;
const _setBDG = setB;
setB = function (x, y, z, id) {
  if (DNG && !dgAllow && id === 0) { const b = getB(x, y, z); if (b === B.DEEPSLATE || b === B.OBSIDIAN || b === B.GLOWSTONE || b === B.BEDROCK || b === B.NETHER_BRICK) return; }
  return _setBDG(x, y, z, id);
};

// ---------- gates ----------
function dgOpenGate(k) {                                                           // wall k, grind open from the top row down
  if (DNG.door[k]) return; DNG.door[k] = { y: 8, next: tick + 6 };
  feed(`The gate grinds open: trial ${DG_TRIAL[k]} waits beyond…`, '#c8a060');
}
function dgGateTick() {
  for (let k = 0; k < DNG.door.length; k++) {
    const d = DNG.door[k]; if (!d || d.y < 4 || tick < d.next) continue;
    dgAllow = true; try { for (let z = 11; z <= 13; z++) { if (getB(dgWall(k), d.y, z) === B.OBSIDIAN || (d.y === 8 && getB(dgWall(k), 8, z) === B.GLOWSTONE)) setB(dgWall(k), d.y, z, 0); } } finally { dgAllow = false; }
    burst(dgWall(k) + 0.5, d.y + 0.5, 12, 14, ['#555555', '#888888', '#3a2a4a'], 2, 0.5, 0.1, 6); sfx('place', dgWall(k), d.y, 12, 0.8);
    d.y--; d.next = tick + 6;
  }
}
const _gameTickDG = gameTick;
gameTick = function () {
  const t0 = tick; _gameTickDG();
  if (tick === t0 || !DNG || !game || game.over) return;
  dgGateTick();
  // wake the waiting groups when you walk into their chamber (or hit them)
  for (const b of dgBots()) {
    if (!b._dg.wait || b.dead) continue;
    const inRoom = !player.dead && player.x > dgWall(b._dg.room) + 0.3;
    if (inRoom || b.dmgTaken > 0) { b._dg.wait = false; if (b.boss) { centerMsg('THE WARDEN', 'awakens'); sfx('death', b.x, b.y, b.z); setTimeout(() => { if (DNG && game && !game.over) centerMsg('', ''); }, 2500); } else if (!DNG['said' + b._dg.room]) { DNG['said' + b._dg.room] = 1; centerMsg('TRIAL ' + DG_TRIAL[b._dg.room], ''); setTimeout(() => { if (DNG && game && !game.over) centerMsg('', ''); }, 1800); } }
  }
  // a trial is beaten when everyone from that chamber is dead -> the gate to the next one opens
  for (let r = 0; r < DG.N - 1; r++) {
    if (DNG.opened[r]) continue;
    const grp = mobs.filter(m => m._dg && m._dg.room === r);
    if (grp.length && grp.every(m => m.dead) && !player.dead) {
      DNG.opened[r] = true; dgOpenGate(r + 1);
      player.health = Math.min(20, player.health + 8);
      centerMsg('TRIAL BEATEN', 'the gate opens'); sfx('win');
      setTimeout(() => { if (DNG && game && !game.over) centerMsg('', ''); }, 1800);
    }
  }
  // boss: ember aura + pulsing shockwave
  const bo = mobs.find(m => m.boss && !m.dead);
  if (bo && !bo._dg.wait) {
    if (tick % 3 === 0) burst(bo.x + (Math.random() - 0.5), bo.y + 0.4 + Math.random() * 2, bo.z + (Math.random() - 0.5), 1, ['#ff2a2a', '#7a0aff', '#ffb04a'], 0.8, 0.9, 0.09, 1);
    const left = (bo.totemSpare || 0) + (offArr(bo)[0] && offArr(bo)[0].k === 'totem' ? 1 : 0), every = 36 + left * 14;
    if (CFG.dungeonAura && game.countdown <= 0 && tick >= DNG.pulseAt) {
      DNG.pulseAt = tick + every; DNG.ringT = 0; DNG.ringAt = [bo.x, bo.y + 0.15, bo.z]; sfx('death', bo.x, bo.y, bo.z, 0.6);
      const d = Math.hypot(player.x - bo.x, player.z - bo.z);
      if (!player.dead && d < 5 && Math.abs(player.y - bo.y) < 3) { hurt(player, 3.5, { kind: 'explosion', att: bo, bypass: true }); knockback(player, 1.0, bo.x - player.x, bo.z - player.z); }
    }
  }
};
// ---------- the Warden hits harder, shrugs off damage and knockback, and is faster ----------
const _dealDamageDG = dealDamage;
dealDamage = function (t, amt, src) {
  if (DNG) { if (t.boss) amt *= 0.85; else if (src && src.att && src.att.boss && src.kind === 'melee') amt *= 1.25; }
  return _dealDamageDG(t, amt, src);
};
const _knockbackDG = knockback;
knockback = function (t, s, xr, zr) { _knockbackDG(t, t.boss && DNG ? s * 0.3 : s, xr, zr); };
const _moveRelDG = moveRelative;
moveRelative = function (e, strafe, forward, factor) { _moveRelDG(e, strafe, forward, e.boss && DNG && e.onGround ? factor * 1.3 : factor); };
// bots: asleep until woken; once awake they always hunt you; the Warden never flees or hides
const _botTickDG = botTick;
botTick = function (b) {
  if (!DNG || !b._dg || b.dead) return _botTickDG(b);
  if (b._dg.wait) { b.in = { f: 0, s: 0, jump: false }; b.sprinting = false; b.sneaking = false; return; }
  if (player && !player.dead) { b.ai.t = player; b.ai.retarget = 30; if (b.ai.x) b.ai.x.rt = 30; }
  if (b.boss && b.ai.x && (b.ai.x.plan === 'flee' || b.ai.x.plan === 'hide')) b.ai.x.plan = 'fight';
  return _botTickDG(b);
};
// no kill-cam spam for the small fry
const _dieDG = die;
die = function (t, src) {
  const kc = CFG.killcam;
  if (DNG && !t.isPlayer && !t.boss) CFG.killcam = false;
  try { _dieDG(t, src); } finally { CFG.killcam = kc; }
};
// torch flicker, boss aura + ring animation, vignette strength
const _updateModelsDG = updateModels;
updateModels = function (alpha) {
  _updateModelsDG(alpha);
  if (!DNG) return;
  const now = performance.now(), cp = camera.position;
  if (DNG.torch) { DNG.torch.position.set(cp.x, cp.y + 0.3, cp.z); DNG.torch.intensity = 1.15 + Math.sin(now / 90) * 0.12 + Math.sin(now / 37) * 0.08; }
  const bo = mobs.find(m => m.boss && !m.dead);
  if (DNG.aura) {
    DNG.aura.visible = !!bo && !bo._dg.wait;
    if (bo) { DNG.aura.position.set(bo.x, bo.y + 1.2, bo.z); const s = 1 + Math.sin(now / 160) * 0.08; DNG.aura.scale.set(s, s * 1.15, s); DNG.aura.material.opacity = 0.16 + 0.07 * Math.sin(now / 130); }
  }
  if (DNG.glow) { DNG.glow.intensity = bo && !bo._dg.wait ? 1.3 + Math.sin(now / 110) * 0.3 : 0; if (bo) DNG.glow.position.set(bo.x, bo.y + 1.5, bo.z); }
  if (DNG.ring) {
    if (DNG.ringT < 16 && DNG.ringAt) { DNG.ringT += 0.9; DNG.ring.visible = true; DNG.ring.position.set(...DNG.ringAt); const r = 0.5 + DNG.ringT * 0.32; DNG.ring.scale.set(r, r, 1); DNG.ring.material.opacity = Math.max(0, 0.9 - DNG.ringT / 18); }
    else DNG.ring.visible = false;
  }
};
// HUD: which trial, who's left, the Warden's bar
const _drawHUDDG = drawHUD;
drawHUD = function (al) {
  _drawHUDDG(al);
  if (!DNG || !game || state !== 'play') return;
  const live = dgBots().filter(m => !m.dead), room = player && !player.dead ? dgRoomOf(player.x) : 0;
  const here = live.filter(m => m._dg.room === room && !m._dg.wait).length, gateOpen = room < DG.N - 1 && DNG.opened[room];
  txt(`TRIAL ${room + 1} / ${DG.N}`, W / 2, 84, 26, '#ff7a5a', 'center');
  txt(here ? `${here} left in this chamber` : gateOpen ? 'the gate is open: go on' : room >= DG.N - 1 && !live.length ? '' : 'wait…', W / 2, 106, 16, '#ffd0c0', 'center');
  const bo = mobs.find(m => m.boss && !m.dead);
  if (bo && !bo._dg.wait) {
    const g = hctx, w = 340, x = W / 2 - w / 2, y = 122, hp = clamp((bo.health + bo.absorption) / 30, 0, 1), tots = (bo.totemSpare || 0) + (offArr(bo)[0] && offArr(bo)[0].k === 'totem' ? 1 : 0);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 3, y - 3, w + 6, 16); g.fillStyle = '#7a0a0a'; g.fillRect(x, y, w, 10); g.fillStyle = '#ff2a2a'; g.fillRect(x, y, w * hp, 10);
    txt(`THE WARDEN   ${'☥'.repeat(Math.max(0, tots))}`, W / 2, y + 32, 20, '#ff9a8a', 'center');
  }
};
buildMenu();
