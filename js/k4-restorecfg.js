// ===== k4-restorecfg: the menu starts on whatever you last picked (mode, map, kit...) after a refresh =====
// Early files check the saved settings BEFORE later modes/maps (Dungeon, Mafia...) exist and reset them to a default; this puts your saved choice back once everything has loaded.
function restoreSavedCfg() {
  const sv = CFG_BOOT; if (!sv) return;
  for (const sec of MENU) for (const row of (sec.rows || [])) {
    const k = row[0], opts = row[3];
    if (k === 'arenaSize' && !sv._arenaNormal) continue;                   // the one-time reset to Normal arena size wins over an old saved Big
    if (Array.isArray(opts) && Array.isArray(opts[0]) && sv[k] !== undefined && opts.some(o => o[0] === sv[k])) CFG[k] = sv[k];
  }
  try { saveCfg(); } catch (e) {}                 // (something at startup re-saved the reset value: save the restored one over it)
  try { buildMenu(); } catch (e) {}
}
setTimeout(restoreSavedCfg, 0);
