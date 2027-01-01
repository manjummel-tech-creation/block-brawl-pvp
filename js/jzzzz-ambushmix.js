// ===== jzzzz-ambushmix: ambushers are no longer predictable =====
// Each ambusher secretly picks HOW he hunts, per match:
//   gate  (40%): springs as you walk under him (the old way)      early (20%): springs as you approach the doorway
//   late  (40%): lets you walk past, then drops on you once you're 5-9 blocks into the hall
// and every one of them waits a random beat (0 - 0.7 s) after his trigger before he moves, so you can't time him.
// (Looking up at him from close by, or hitting him, still wakes him at once.)
dgAmbushWatch = function () {
  for (const b of dgBots()) {
    if (b._dg.ambush && !b._dg.wait && !b._dg.sprung && !b.dead && !player.dead) { dgAmbush(b); continue; }
    if (!b._dg.ambush || !b._dg.wait || b.dead || player.dead) continue;
    if (!b._ambP) { const r = Math.random(); b._ambP = r < 0.4 ? 'gate' : r < 0.6 ? 'early' : 'late'; b._ambDepth = 5 + Math.random() * 4; }
    const gx = dgWall(b._dg.room), T = 15, px = player.x + (player.vx || 0) * T, inGate = player.z >= DG.GZ0 - 1 && player.z <= DG.GZ1 + 1;
    const spotted = player.pitch > 28 && player.x > gx - 3 && player.x < gx + 4 && inGate;
    if (spotted) { b._dg.wait = false; dgAmbush(b); continue; }
    if (b._ambGo === undefined) {
      let go = false;
      if (b._ambP === 'gate') go = inGate && player.y < 9 && ((px > gx + 0.6 && px < gx + 3.2 && player.x > gx - 5.5 && player.x < gx + 3) || player.x > gx - 1.2);
      else if (b._ambP === 'early') go = inGate && player.y < 9 && player.x > gx - 4.5 && player.x < gx + 3;
      else go = player.y < 9 && player.x > gx + b._ambDepth && player.x < gx + b._ambDepth + 6;
      if (go) b._ambGo = tick + ((Math.random() * 14) | 0);
    }
    if (b._ambGo !== undefined && tick >= b._ambGo) { b._dg.wait = false; dgAmbush(b); }
  }
};
