// ===== jzzu-xpbottles: Bottles o' Enchanting. Right-click = repair your armour (each bottle ~12 hits of wear, and a broken piece comes back once it's repaired enough) =====
// The dungeon gives you 2 stacks (128). Also usable in any mode if you have one (e.g. added to your kit).
ICON.xpb = pxArt(px => {
  for (let y = 7; y < 14; y++) for (let x = 4; x < 12; x++) if (Math.hypot(x - 7.5, y - 10.5) < 4.2) px(x, y, y < 10 ? '#b8ff6a' : '#5fd02a');
  for (let y = 3; y < 7; y++) for (let x = 6; x < 10; x++) px(x, y, x === 6 || x === 9 ? '#8a6a3a' : '#c8a060');
  px(7, 9, '#ffffff'); px(9, 11, '#e8ffc0');
});
const _itemIconXP = itemIcon;
itemIcon = function (it) { if (it && it.k === 'xp') return ICON.xpb; return _itemIconXP(it); };
const _itemNameXP = itemName;
itemName = function (it) { if (it && it.k === 'xp') return "Bottle o' Enchanting (right-click: repairs your armour)"; return _itemNameXP(it); };
function xpRepair(p) {
  if (!p.pieces) return false;
  const before = p.armorHits || 0;
  p.armorHits = Math.max(0, before - 12);
  for (let i = 0; i < 4; i++) if (p.pieces[i] === false && p.armorHits < pieceDur(p, i) - 8 && p.armorBase !== false) { p.pieces[i] = true; recomputeArmor(p); if (typeof drawTag === 'function') drawTag(p); feed('A broken armour piece is whole again!', '#9aff5a'); break; }
  return true;
}
const _playerControlXP = playerControl;
playerControl = function (p) {
  const h = p.held;
  if (h && h.k === 'xp' && h.n > 0 && (usePress || held('use')) && tick >= (p.xpCD || 0) && !p.dead) {
    xpRepair(p); h.n--; p.xpCD = tick + 5; usePress = false; swing(p);
    sfx('place', p.x, p.y, p.z, 0.6); burst(p.x, p.y + 1.2, p.z, 10, ['#b8ff6a', '#5fd02a', '#ffffff'], 1.6, 0.7, 0.09, 1);
    if (h.n <= 0) { const i = p.inv.indexOf(h); if (i >= 0) p.inv[i] = null; setHeldVisual(p); }
  }
  return _playerControlXP(p);
};
function giveWebStacks(m, stacks) {
  if (!m.bag) m.bag = new Array(27).fill(null);
  for (let s = 0; s < stacks; s++) { const i = m.inv.findIndex(x => !x); if (i >= 0) m.inv[i] = { k: 'block', id: B.WEB, n: 64 }; else { const j = m.bag.findIndex(x => !x); if (j >= 0) m.bag[j] = { k: 'block', id: B.WEB, n: 64 }; } }
  m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows }));
}
function giveDungeonKit(m) {                                                        // more golden apples + two spears
  if (!m.bag) m.bag = new Array(27).fill(null);
  const put = it => { const i = m.inv.findIndex(x => !x); if (i >= 0) { m.inv[i] = it; return; } const j = m.bag.findIndex(x => !x); if (j >= 0) m.bag[j] = it; };
  const g = m.inv.find(i => i && i.k === 'gapple'); if (g) g.n = Math.max(g.n || 0, 16); else put({ k: 'gapple', n: 16 });
  const w = m.inv.find(i => i && i.k === 'wind'); if (w) w.n = Math.max(w.n || 0, 64); else put({ k: 'wind', n: 64 });
  if (typeof countTotems === 'function') for (let k = countTotems(m); k < 2; k++) put({ k: 'totem' });      // 2 Totems of Undying as real items (a totem only works while it's in your hand or offhand)
  let sp = 0; for (const arr of [m.inv, m.bag]) for (const i of arr) if (i && i.k === 'spear') sp++;
  for (let k = sp; k < 1; k++) put({ k: 'spear' });
  if (!sp) feed('You also got 2 spears, extra golden apples and 2 stacks of wind charges and 6 totems (hold one or put it in your offhand).', '#ffd23a'); else feed('Dungeon kit: one of everything, plus 2 totems.', '#ffd23a');
  m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows }));
}
function giveXPStacks(m, stacks) {
  if (!m.bag) m.bag = new Array(27).fill(null);
  for (let s = 0; s < stacks; s++) {
    const i = m.inv.findIndex(x => !x);
    if (i >= 0) m.inv[i] = { k: 'xp', n: 64 };
    else { const j = m.bag.findIndex(x => !x); if (j >= 0) m.bag[j] = { k: 'xp', n: 64 }; }
  }
  m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows }));
  setHeldVisual(m);
}
const _startGameXP = startGame;
startGame = function (...a) {
  // the dungeon gives you the best armour: full netherite (Protection II), 4 extra absorption hearts, and it wears down ~3x slower
  const dg = CFG.mode === 'dungeon' && !(typeof NET !== 'undefined' && NET.role), keep = { armor: CFG.armor, prot: CFG.prot };
  if (dg) { CFG.armor = 'netherite'; CFG.prot = 2; }
  try { _startGameXP(...a); } finally { if (dg) { CFG.armor = keep.armor; CFG.prot = keep.prot; } }
  if (dg && game && player) { player.armorEvery = 170; player.absorption = Math.max(player.absorption || 0, 4); }
  if (game && typeof DNG !== 'undefined' && DNG && player) { giveXPStacks(player, 1); giveDungeonKit(player);  }
};
G.startGame = startGame;

// ---------- 64 cobwebs in your hotbar at the start of every match (any mode) ----------
if (CFG.webStart === undefined) CFG.webStart = true; DEF.webStart = true;
function ensureWebs(m) {
  if (!m.bag) m.bag = new Array(27).fill(null);
  const isWeb = i => i && i.k === 'block' && i.id === B.WEB;
  const have = m.inv.find(isWeb); if (have) { have.n = Math.max(have.n || 0, 64); return; }
  let i = m.inv.findIndex(s => !s);
  if (i < 0) {                                                                       // hotbar full: the smallest block stack goes to the backpack
    const blocks = m.inv.map((s, k) => [s, k]).filter(([s]) => s && s.k === 'block');
    i = blocks.length ? blocks.sort((a, b) => (a[0].n || 0) - (b[0].n || 0))[0][1] : m.inv.length - 1;
    const j = m.bag.findIndex(s => !s); if (j >= 0) m.bag[j] = m.inv[i]; else return;
  }
  m.inv[i] = { k: 'block', id: B.WEB, n: 64 };
  m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows }));
  setHeldVisual(m);
}
const _startGameWebX = startGame;
startGame = function (...a) { _startGameWebX(...a); if (game && player && CFG.webStart) ensureWebs(player); };
G.startGame = startGame;
(function () {
  const sec = MENU[1] && MENU[1].rows ? MENU[1] : MENU[0];
  if (!sec.rows.some(x => x[0] === 'webStart')) sec.rows.push(['webStart', 'Start every match with 64 cobwebs', 'tg']);
})();
buildMenu();

// ---------- dungeon hotbar: sword, mace, wind charges, golden apples, pearls, cobwebs, spear, axe, bow (everything else in the backpack) ----------
function dgHotbar(m) {
  if (!m.bag) m.bag = new Array(27).fill(null);
  const pool = [...m.inv, ...m.bag].filter(Boolean);
  const take = (pred, make) => {
    let best = -1; pool.forEach((it, i) => { if (pred(it) && (best < 0 || (it.n || 0) > (pool[best].n || 0))) best = i; });
    if (best >= 0) return pool.splice(best, 1)[0];
    return make ? make() : null;
  };
  const sword = take(i => i.k === 'sword', () => ({ k: 'sword', tier: 'netherite', sharp: 3 })); if (sword) { sword.tier = 'netherite'; sword.sharp = Math.max(sword.sharp || 0, 3); }
  const axe = take(i => i.k === 'axe', () => ({ k: 'axe', tier: 'netherite', sharp: 2 })); if (axe) { axe.tier = 'netherite'; axe.sharp = Math.max(axe.sharp || 0, 2); }
  const pearl = take(i => i.k === 'pearl', () => ({ k: 'pearl', n: 16 })); if (pearl) pearl.n = Math.max(pearl.n || 0, 16);
  const hot = [sword, take(i => i.k === 'mace', () => ({ k: 'mace' })), take(i => i.k === 'wind', () => ({ k: 'wind', n: 64 })), take(i => i.k === 'gapple'), pearl,
    take(i => i.k === 'block' && i.id === B.WEB, () => ({ k: 'block', id: B.WEB, n: 64 })), take(i => i.k === 'spear', () => ({ k: 'spear' })), axe, take(i => i.k === 'bow', () => ({ k: 'bow', power: 1 }))];
  for (let i = 0; i < m.inv.length; i++) m.inv[i] = hot[i] || null;
  const seen = new Map(), keep2 = []; let totems = 0;                                  // the backpack: only one of each kind (biggest stack), and exactly 2 totems
  pool.sort((a, b) => (b.n || 0) - (a.n || 0));
  for (const it of pool) { if (it.k === 'totem') { if (totems++ < 2) keep2.push(it); continue; } const key = it.k + (it.id !== undefined ? ':' + it.id : ''); if (seen.has(key)) continue; seen.set(key, 1); keep2.push(it); }
  m.bag.fill(null); keep2.slice(0, m.bag.length).forEach((it, i) => { m.bag[i] = it; });
  if (typeof loadLayout === 'function' && loadLayout() && typeof applyLayout === 'function') applyLayout(m);      // your own saved arrangement wins over the default one
  const off = offArr(m); if (!off[0] || off[0].k !== 'shield') { if (off[0]) { const j = m.bag.findIndex(x => !x); if (j >= 0) m.bag[j] = off[0]; } off[0] = { k: 'shield' }; }   // shield in the offhand
  if (typeof syncOffhand === 'function') syncOffhand(m);
  m.arrows = Math.max(Math.min(m.arrows || 0, 64), 32); m.sel = 0;
  m.kitProto = JSON.parse(JSON.stringify({ inv: m.inv, arrows: m.arrows }));
  setHeldVisual(m);
}
const _startGameHB = startGame;
startGame = function (...a) { _startGameHB(...a); if (game && typeof DNG !== 'undefined' && DNG && player) dgHotbar(player); };
G.startGame = startGame;
