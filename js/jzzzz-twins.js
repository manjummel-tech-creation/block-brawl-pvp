// ===== jzzzz-twins: room V, two champions whose styles work together =====
//  SILK the Weaver (trapper): webs you more often while Maul is near you, and from further away.
//  MAUL the Breaker (hunter): the moment you're stuck in a web (or one was just placed) he wind-charges up and mace-dives on you (double damage in a web).
//  If one twin dies the other goes berserk: +25% damage and he sprints.
Object.assign(DG_LINES, {
  Silk: { intro: ['Hold still, little fly.'], hit: ['Struggle. It only tightens.', 'Oh, you can bite.'], land: ['Caught.', 'Maul! Now!'], half: ['Maul, don\'t let him up!'], low: ['Brother...'], die: ['Finish... him...'] },
  Maul: { intro: ['Silk sets the table. I eat.'], hit: ['Is that all?', 'More!'], land: ['CRUSHED!', 'Right on the mark!'], half: ['Silk! Keep him pinned!'], low: ['Not... yet...'], die: ['Silk... I\'m sorry...'] }
});
const twinsOf = b => dgBots().filter(m => m._dg && m._dg.room === 4 && m !== b && !m.dead);
const _botTickTW = botTick;
botTick = function (b) {
  if (DNG && game && b._dg && b._dg.room === 4 && !b.dead && !b._dg.wait && player && !player.dead && (b._dg.spec.label === 'Weaver' || b._dg.spec.label === 'Breaker')) {
    const t = player, d = Math.hypot(t.x - b.x, t.z - b.z), dy = t.y - b.y, mate = twinsOf(b)[0];
    if (!mate) { b._twRage = true; b.sprinting = true; }
    if (b._dg.spec.label === 'Weaver') {
      const near = mate && Math.hypot(mate.x - t.x, mate.z - t.z) < 9;
      if (d < (near ? 12 : 7) && d > 1.8 && b.onGround && !t.inWeb && tick >= (b._webAt || 0) && !b._macePh && typeof botPlace === 'function' && Math.random() < (near ? 0.14 : 0.04)) {
        if (botPlace(b, Math.floor(t.x), Math.floor(t.y), Math.floor(t.z), true)) { b._webAt = tick + (near ? 110 : 150); if (Math.random() < 0.4) dgLine(b, 'land'); }
      }
    } else {
      const webbed = t.inWeb || (twinsOf(b).some(m => m._webAt && m._webAt > tick && m._webAt - tick > 40));          // stuck, or a web was just placed
      const hasMace = b.inv.some(i => i && i.k === 'mace'), hasWind = b.inv.some(i => i && i.k === 'wind' && i.n > 0);
      if (webbed && hasMace && hasWind && !b._macePh && b.onGround && b.health + b.absorption >= 6 && d > 1.5 && d < 10 && Math.abs(dy) < 2.5 && tick >= (b._twDive || 0) && typeof botThrowWind === 'function') {
        b._twDive = tick + 10;
        if (Math.random() < 0.4 && botThrowWind(b, 89)) { b._macePh = 'dive'; b._maceCD = tick + 60; b._mpCD = tick + 100; b._tsCombo = tick + 80; b.windCD = 10; if (typeof rollDive === 'function') rollDive(b, t); if (Math.random() < 0.5) dgLine(b, 'land'); }
      }
    }
  }
  return _botTickTW(b);
};
const _dealDamageTW = dealDamage;
dealDamage = function (t, amt, src) {
  if (t === player && src && src.att && src.att._twRage) amt *= 1.25;
  return _dealDamageTW(t, amt, src);
};
