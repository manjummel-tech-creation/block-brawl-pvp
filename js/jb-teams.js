// ===== jb-teams: team fight setup, loyal teammates, third-partying, more golden apples =====
// 1) Team fight setup: instead of "number of bots" + "how many are allies", the menu shows
//      Your team:  You + [-] N [+]        Enemy team: [-] M [+]        and quick buttons 1v1 2v2 3v3 4v4 5v5 8v8
//    (max 15 bots in total).
// 2) Your teammates never turn on you, even if you hit one by accident (friendly fire still hurts THEM if it's on).
// 3) (removed on request: enemies fighting a teammate now turn on you when you hit them, like anyone else)
// 4) You get extra golden apples in every kit (Settings -> "Extra golden apples for you", default 3, also in kits
//    that normally have none). Refilled on respawn. Bots' apples are unchanged.
// Not in Mafia.
const TEAMS = { maxBots: 15, engR: 7, engDrop: 9, spread: 1.6 };

// ---------- 1) menu ----------
const _buildMenuTeams = buildMenu;
buildMenu = function () {
  _buildMenuTeams();
  if (CFG.mode !== 'teams') return;
  const rows = [...document.querySelectorAll('#cols .row')];
  const lab = s => rows.find(r => r.querySelector('label') && r.querySelector('label').textContent.startsWith(s));
  const br = lab('Number of bots'), ar = lab('Team fight:');
  if (!br) return;
  const mine = () => clamp(CFG.allies | 0, 0, Math.max(0, CFG.bots - 1)), foes = () => Math.max(1, CFG.bots - mine());
  const set = (n, m) => {
    m = clamp(m | 0, 1, TEAMS.maxBots); n = clamp(n | 0, 0, TEAMS.maxBots - m);
    CFG.allies = n; CFG.bots = n + m; saveCfg(); buildMenu(); SND.click(1);
  };
  const box = document.createElement('div'); box.className = 'row';
  box.style.cssText = 'flex-wrap:wrap;gap:6px;align-items:center';
  const btn = (t, fn, on) => { const b = document.createElement('button'); b.className = 'mc' + (on ? ' on' : ''); b.textContent = t; b.onclick = fn; return b; };
  const span = (t, css) => { const s = document.createElement('span'); s.textContent = t; s.style.cssText = 'font-size:15px;font-weight:600;' + (css || ''); return s; };
  const l = document.createElement('label'); l.textContent = 'Team sizes'; l.style.width = '100%'; box.appendChild(l);
  const line1 = document.createElement('div'); line1.style.cssText = 'display:flex;gap:6px;align-items:center;width:100%';
  line1.append(span('Your team: You +', 'color:#ff8080'), btn('−', () => set(mine() - 1, foes())), span(String(mine()), 'min-width:28px;text-align:center;color:#ffff70'),
    btn('+', () => set(mine() + 1, foes())), span(mine() === 1 ? 'bot' : 'bots', 'color:#ff8080'));
  const line2 = document.createElement('div'); line2.style.cssText = 'display:flex;gap:6px;align-items:center;width:100%';
  line2.append(span('Enemy team:', 'color:#8fa8ff'), btn('−', () => set(mine(), foes() - 1)), span(String(foes()), 'min-width:28px;text-align:center;color:#ffff70'),
    btn('+', () => set(mine(), foes() + 1)), span(foes() === 1 ? 'bot' : 'bots', 'color:#8fa8ff'));
  const line3 = document.createElement('div'); line3.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;width:100%';
  line3.append(span('Quick:'));
  for (const k of [1, 2, 3, 4, 5, 8]) line3.append(btn(`${k}v${k}`, () => set(k - 1, k), mine() === k - 1 && foes() === k));
  const sum = span(`= ${mine() + 1} vs ${foes()}`, 'color:#ffff70;width:100%');
  box.append(line1, line2, line3, sum);
  br.parentNode.insertBefore(box, br);
  br.style.display = 'none'; if (ar) ar.style.display = 'none';
};
buildMenu();

// ---------- 2) your teammates never turn on you ----------
// (Before this, bumping a teammate with a swing could make it chase you: some "fight back" code ignored teams.)
// A teammate you hit by accident still takes the damage if friendly fire is on, but it never targets you and can't hurt you
// (sword, arrows, mace, lava...).
const inTeams = () => game && !game.mafia && CFG.mode === 'teams' && player;
const _hurtLoyal = hurt;
hurt = function (t, amount, src) {
  if (inTeams() && t === player && src && src.att && src.att !== player && !src.att.isPlayer && src.att.team === player.team) return false;
  return _hurtLoyal(t, amount, src);
};
const _botTickTeams = botTick;
botTick = function (b) {
  if (!inTeams() || !b || b.dead || !b.ai || player.dead) { if (b) b._engT = null; return _botTickTeams(b); }
  const keep = player.team;
  if (b.team === keep) {
    if (b.ai.t === player) { b.ai.t = null; b.ai.retarget = 0; if (b.ai.x) b.ai.x.rt = 0; }
    try { return _botTickTeams(b); }
    finally { if (b.ai.t === player) { b.ai.t = null; b.ai.retarget = 0; if (b.ai.x) b.ai.x.rt = 0; } }
  }
  return _botTickTeams(b);
};
// any "fight back" logic that runs when you hit it (outside its think) is undone next think by the code above;
// this also stops it from swinging back at you in the same tick
const _attackTeams = attack;
attack = function (a, t, reach) {
  if (inTeams() && t === player && a && !a.isPlayer && a.team === player.team) return false;
  return _attackTeams(a, t, reach);
};

// ---------- 4) more golden apples for you ----------
if (CFG.extraGapples === undefined) CFG.extraGapples = 3; DEF.extraGapples = 3;
function gapTotal(p) { let n = 0; for (const s of [...p.inv, ...(p.bag || [])]) if (s && s.k === 'gapple') n += s.n | 0; return n; }
function gapGive(p, n) {
  if (n <= 0) return;
  const st = [...p.inv, ...(p.bag || [])].find(s => s && s.k === 'gapple');
  if (st) { st.n += n; return; }
  const k = p.inv.findIndex(s => !s);
  if (k >= 0) { p.inv[k] = { k: 'gapple', n }; return; }
  if (!p.bag) p.bag = new Array(27).fill(null);
  const j = p.bag.findIndex(s => !s); if (j >= 0) p.bag[j] = { k: 'gapple', n };
}
const _startGameGaps = startGame;
startGame = function (...a) {
  const r = _startGameGaps(...a);
  if (!game || game.mafia || !player || !player.inv || !(CFG.extraGapples > 0)) return r;
  gapGive(player, CFG.extraGapples | 0);
  if (typeof applyLayout === 'function') applyLayout(player);
  else player.kitProto = JSON.parse(JSON.stringify({ inv: player.inv, arrows: player.arrows }));
  player._gapKit = gapTotal(player);
  if (game.prep && typeof prepRender === 'function') prepRender();
  return r;
};
G.startGame = startGame;
const _respawnGaps = respawn;
respawn = function (m, ...rest) {
  const r = _respawnGaps(m, ...rest);
  if (m === player && game && !game.mafia && player._gapKit) gapGive(player, player._gapKit - gapTotal(player));
  return r;
};
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'gapples'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['extraGapples', 'Extra golden apples for you (on top of every kit)', 'rng', [0, 16, 1]]); break; } } })();
buildMenu();

// ---------- 5) more cobwebs for you ----------
// Settings -> "Extra cobwebs for you" (default 8) on top of every kit, also kits that have none. Refilled on respawn.
if (CFG.extraWebs === undefined) CFG.extraWebs = 8; DEF.extraWebs = 8;
const isWebIt = s => s && s.k === 'block' && s.id === B.WEB;
function webTotal(p) { let n = 0; for (const s of [...p.inv, ...(p.bag || [])]) if (isWebIt(s)) n += s.n | 0; return n; }
function webGive(p, n) {
  if (n <= 0) return;
  const st = [...p.inv, ...(p.bag || [])].find(isWebIt);
  if (st) { st.n += n; return; }
  const k = p.inv.findIndex(s => !s);
  if (k >= 0) { p.inv[k] = { k: 'block', id: B.WEB, n }; return; }
  if (!p.bag) p.bag = new Array(27).fill(null);
  const j = p.bag.findIndex(s => !s); if (j >= 0) p.bag[j] = { k: 'block', id: B.WEB, n };
}
const _startGameWebs = startGame;
startGame = function (...a) {
  const r = _startGameWebs(...a);
  if (!game || game.mafia || !player || !player.inv || !(CFG.extraWebs > 0)) return r;
  webGive(player, CFG.extraWebs | 0);
  if (typeof applyLayout === 'function') applyLayout(player);
  else player.kitProto = JSON.parse(JSON.stringify({ inv: player.inv, arrows: player.arrows }));
  player._webKit = webTotal(player);
  if (game.prep && typeof prepRender === 'function') prepRender();
  return r;
};
G.startGame = startGame;
const _respawnWebs = respawn;
respawn = function (m, ...rest) {
  const r = _respawnWebs(m, ...rest);
  if (m === player && game && !game.mafia && player._webKit) webGive(player, player._webKit - webTotal(player));
  return r;
};
(function () { for (const sec of MENU) { const i = sec.rows.findIndex(x => x[0] === 'webs'); if (i >= 0) { sec.rows.splice(i + 1, 0, ['extraWebs', 'Extra cobwebs for you (on top of every kit)', 'rng', [0, 32, 1]]); break; } } })();
buildMenu();

// ---------- 6) each team spawns together, the two teams at opposite ends ----------
// Before, teammates were spread around the spawn ring (6-18 blocks apart, enemies only ~25 away). Now your team stands in a
// tight group around one spawn and the enemy team around the spawn farthest from it. Sky Bridges keeps its team islands.
function teamGroupSpot(base, k) {
  if (k === 0) return base;
  const ring = Math.ceil(k / 6), a = (k % 6) / 6 * Math.PI * 2 + ring * 0.5, r = ring * TEAMS.spread;
  return [base[0] + Math.cos(a) * r, base[1], base[2] + Math.sin(a) * r];
}
function teamSpotOK(p) {
  const x = Math.floor(p[0]), z = Math.floor(p[2]);
  return hasGroundBelow(p[0], p[1] + 0.01, p[2], 4) && !isSolid(getB(x, Math.floor(p[1] + 0.1), z)) && !isSolid(getB(x, Math.floor(p[1] + 1.1), z)) &&
    getB(x, Math.floor(p[1] - 0.5), z) !== (B.LAVA || -1);
}
const _startGameTeamSpawn = startGame;
startGame = function (...a) {
  const r = _startGameTeamSpawn(...a);
  if (!game || game.mafia || CFG.mode !== 'teams' || CFG.map === 'bridges' || !spawns || spawns.length < 2 || (typeof NET !== 'undefined' && NET.role === 'client')) return r;
  const red = spawns[0]; let blue = spawns[1], bd = -1;
  for (const sp of spawns) { const d = Math.hypot(sp[0] - red[0], sp[2] - red[2]); if (d > bd) { bd = d; blue = sp; } }
  const base = { red, blue };
  const n = { red: 0, blue: 0 };
  const order = mobs.slice().sort((x, y) => (y.isPlayer ? 1 : 0) - (x.isPlayer ? 1 : 0));        // you stand on the team's spawn itself
  for (const m of order) {
    const b0 = base[m.team]; if (!b0) continue;
    let spot = null;
    for (let tries = 0; tries < 12 && !spot; tries++) { const p = teamGroupSpot(b0, n[m.team]++); if (teamSpotOK(p)) spot = p; }
    spawnPoint(m, spot || b0);
    const other = base[m.team === 'red' ? 'blue' : 'red'];                                         // face the other team
    m.yaw = m.pyaw = Math.atan2(-(other[0] - m.x), other[2] - m.z) / DEG;
  }
  return r;
};
G.startGame = startGame;
