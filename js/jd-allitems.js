// ===== jd-allitems: every item on one page =====
// A new menu tab "All items" shows every item you and the bots get, side by side in two compact columns, so you can
// turn things on/off and set amounts without scrolling through the long settings pages. Same settings as the other
// tabs (changing one here changes it there). If a Game mode / kit preset is picked, it overrides these for the match:
// the page says so and has a button to switch to Custom.
const ALLIT = {
  you: [['armor', 'Armour'], ['prot', 'Protection'], ['wtype', 'Weapon'], ['tier', 'Material'], ['sharp', 'Sharpness'], ['kitAxe', 'Axe'],
    ['bow', 'Bow'], ['arrows', 'Arrows'], ['power', 'Power'], ['gapples', 'Apples'], ['extraGapples', 'Apples +'], ['pots', 'Heal pots'],
    ['strPots', 'Str. pots'], ['totems', 'Totems'], ['blocks', 'Blocks'], ['webs', 'Webs'], ['extraWebs', 'Webs +'], ['bucket', 'Water'],
    ['shield', 'Shield'], ['mace', 'Mace'], ['maceEnch', 'Enchant'], ['windCharges', 'Wind'], ['elytra', 'Elytra'], ['duelRockets', 'Rockets'], ['pick', 'Pickaxe'],
    ['unlimited', 'Unlimited']],
  bots: [['botArmor', 'Armour'], ['botWeapon', 'Weapon'], ['botItems', 'Bow + apples'], ['botGapples', 'Apples'], ['botPots', 'Heal pots'],
    ['botStrPots', 'Str. pots'], ['botTotems', 'Totems'], ['botWebs', 'Webs'], ['botWind', 'Wind'], ['botShields', 'Shields'],
    ['botMace', 'Mace'], ['botElytra', 'Elytra-mace'], ['botAerial', 'Air fights'], ['botBuild', 'Build / bucket'], ['botUnlimited', 'Unlimited'],
    ['botSmart', 'Smarter bots']]
};
(function () { const i = MENU.findIndex(s => s.t === 'Your kit'); MENU.splice(i >= 0 ? i : 1, 0, { t: 'All items', rows: [] }); })();
function allitRow(k) { for (const s of MENU) { const r = s.rows.find(x => x[0] === k); if (r) return r; } return null; }
function allitCell(k, short) {
  const R = allitRow(k); if (!R) return null;
  const [, , type, arg] = R;
  const cell = document.createElement('div'); cell.className = 'aiCell'; cell.title = R[1];
  const lab = document.createElement('span'); lab.className = 'aiLab'; lab.textContent = short; cell.appendChild(lab);
  const done = () => { saveCfg(); buildMenu(); if (SND && SND.click) SND.click(1); };
  if (type === 'tg') {
    const b = document.createElement('button'); b.className = 'mc aiTg' + (CFG[k] ? ' on' : ''); b.textContent = CFG[k] ? 'ON' : 'OFF';
    b.onclick = () => { CFG[k] = !CFG[k]; done(); }; cell.appendChild(b);
  } else if (type === 'rng') {
    const [mn, mx, st] = arg, v = CFG[k] === undefined ? mn : CFG[k];
    const mk = (t, d) => { const b = document.createElement('button'); b.className = 'mc aiPm'; b.textContent = t;
      b.onclick = e => { const step = e.shiftKey ? st * 5 : st; CFG[k] = clamp(Math.round(((CFG[k] || 0) + d * step) / st) * st, mn, mx); done(); }; return b; };
    const val = document.createElement('span'); val.className = 'aiVal'; val.textContent = v + (arg[3] || '');
    cell.append(mk('−', -1), val, mk('+', 1));
  } else if (type === 'ch') {
    const s = document.createElement('select'); s.className = 'aiSel';
    for (const [v, t] of arg) { const o = document.createElement('option'); o.value = String(v); o.textContent = t; if (String(CFG[k]) === String(v)) o.selected = true; s.appendChild(o); }
    s.onchange = () => { const o = arg.find(a => String(a[0]) === s.value); CFG[k] = o ? o[0] : s.value; done(); };
    cell.appendChild(s);
  }
  return cell;
}
(function () {
  const st = document.createElement('style');
  st.textContent = `.aiWrap{display:flex;flex-direction:column;gap:10px;width:100%}
.aiCol h3{margin:0 0 5px;font-size:16px;letter-spacing:.5px}
.aiGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(172px,1fr));gap:5px}
.aiCell{display:flex;align-items:center;gap:4px;background:rgba(255,255,255,.05);border-radius:8px;padding:2px 6px;min-height:30px}
.aiLab{flex:1;font-size:13px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aiTg{min-width:54px;padding:2px 6px!important;font-size:13px!important;min-height:26px!important}
.aiPm{padding:0 8px!important;min-height:26px!important;font-size:15px!important}
.aiVal{min-width:30px;text-align:center;font-size:14px;font-weight:700;color:#ffff70}
.aiSel{max-width:100px;font-size:12px;background:#222;color:#eee;border:1px solid #555;border-radius:6px;padding:2px}
.aiNote{width:100%;font-size:14px;color:#ffc36a;margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}`;
  document.head.appendChild(st);
})();
const _buildMenuAllIt = buildMenu;
buildMenu = function () {
  _buildMenuAllIt();
  const cols = $('#cols'); if (!cols) return;
  const panel = [...cols.children].find(p => p.classList.contains('panel') && p.querySelector('h2') && p.querySelector('h2').textContent.trim().startsWith('All items'));
  if (!panel) return;
  const km = typeof KIT_MODES !== 'undefined' && KIT_MODES[CFG.kitMode];
  if (km && km.set) {
    const n = document.createElement('div'); n.className = 'aiNote';
    n.append(`The "${km.n}" kit is picked, so it decides the items in a match.`);
    const b = document.createElement('button'); b.className = 'mc'; b.textContent = 'Use these instead (Custom)';
    b.onclick = () => { CFG.kitMode = 'custom'; saveCfg(); buildMenu(); };
    n.appendChild(b); panel.appendChild(n);
  }
  const wrap = document.createElement('div'); wrap.className = 'aiWrap';
  for (const [key, title, col] of [['you', 'YOU', '#ffff70'], ['bots', 'BOTS', '#8fd0ff']]) {
    const c = document.createElement('div'); c.className = 'aiCol';
    const h = document.createElement('h3'); h.textContent = title; h.style.color = col; c.appendChild(h);
    const g = document.createElement('div'); g.className = 'aiGrid';
    for (const [k, s] of ALLIT[key]) { const cell = allitCell(k, s); if (cell) g.appendChild(cell); }
    c.appendChild(g); wrap.appendChild(c);
  }
  panel.appendChild(wrap);
};
buildMenu();
