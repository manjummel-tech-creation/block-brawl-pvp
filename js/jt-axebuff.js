// ===== jt-axebuff: the axe hits harder than the sword =====
// A diamond axe did 9 against the sword's 7, but the sword swings about twice as often (the axe waits a full second), so
// in a fight it didn't feel stronger. The axe now gets +2 damage per hit in both combat modes: diamond 11 per hit (sword 7),
// netherite 12 (sword 8). That's well under double the sword (it was +6 for a bit and felt far too strong); each hit is a
// committed swing, but the sword still deals more per second. Change AXE_BONUS below to tune it.
const AXE_BONUS = 2;
const _weaponStatsAxe = weaponStats;
weaponStats = function (e) {
  const s = _weaponStatsAxe(e), h = e && e.held;
  if (h && h.k === 'axe') return { dmg: s.dmg + AXE_BONUS, speed: s.speed, sharp: s.sharp };
  return s;
};
