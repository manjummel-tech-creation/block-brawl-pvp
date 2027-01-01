// ===== jzzw-loadout: your loadout is remembered in every kit and game mode =====
// The hotbar + backpack arrangement is already remembered (i0-layout.js: where each item sits). This adds your OFFHAND (shield / totem) and your selected hotbar slot.
// Saved in this browser every couple of seconds and put back at the start of every match (dungeon included).
const LO_KEY = 'bbLoadout';
function loSave() {
  if (!player || player.dead || !player.inv) return;
  const o = offArr(player)[0], sel = player.sel >= 0 ? player.sel : 0;
  try { localStorage.setItem(LO_KEY, JSON.stringify({ off: o ? o.k : 'none', sel })); } catch (e) {}
}
function loApply(p) {
  let L = null; try { L = JSON.parse(localStorage.getItem(LO_KEY) || 'null'); } catch (e) {}
  if (!L || !p || !p.inv) return;
  if (!p.bag) p.bag = new Array(27).fill(null);
  const off = offArr(p);
  if (L.off && L.off !== 'none' && (!off[0] || off[0].k !== L.off)) {                // want a different offhand item and we own one
    for (const arr of [p.inv, p.bag]) { const i = arr.findIndex(it => it && it.k === L.off); if (i >= 0) { swapOffhand(arr, i); break; } }
  } else if (L.off === 'none' && off[0] && off[0].k === 'shield') { const j = p.bag.findIndex(x => !x); if (j >= 0) { p.bag[j] = off[0]; off[0] = null; syncOffhand(p); } }
  if (typeof L.sel === 'number' && L.sel >= 0 && L.sel < 9) { p.sel = -1; p.select(L.sel); setHeldVisual(p); }
}
const _startGameLO = startGame;
startGame = function (...a) { _startGameLO(...a); if (game && player && !(typeof NET !== 'undefined' && NET.role === 'client')) loApply(player); };
G.startGame = startGame;
const _gameTickLO = gameTick;
gameTick = function () { const t0 = tick; _gameTickLO(); if (tick !== t0 && tick % 60 === 0) loSave(); };
