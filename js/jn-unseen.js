// ===== jn-unseen: mace divers nobody is looking at stay unseen =====
// Bots used to see every mace diver coming and side-step / shield / run. Now a bot only reacts to a diver it could
// actually notice. A bot that is busy fighting someone else (or a guard on watch that isn't on alert) notices a diver
// only if:
//   - the diver is in front of where it's looking (within ~50 degrees of its view, so not straight above it),
//   - or the diver is right beside it at head height (a dive from straight above stays unseen),
//   - or the diver hit it in the last 3 s.
// A bot that's free (no fight) and on alert keeps reacting like before. Same rule for dodging, shielding and running.
function botNoticesDiver(b, o) {
  if (b.lastAttacker === o && tick - (b.lastAttackT || -999) < 60) return true;
  const busy = b.ai && b.ai.t && !b.ai.t.dead && b.ai.t !== o;
  const sg = b._sg && b._sg.site, calm = sg && !(b._sg.site.alert > tick);
  if (!busy && !calm) return true;
  const dx = o.x - b.x, dy = o.y - (b.y + b.eyeH), dz = o.z - b.z, hd = Math.hypot(dx, dz);
  if (hd < 2.5 && dy < 1) return true;                                    // right beside it at head height (not from above)
  const cp = Math.cos(b.pitch * DEG), fx = -Math.sin(b.yaw * DEG) * cp, fy = -Math.sin(b.pitch * DEG), fz = Math.cos(b.yaw * DEG) * cp;
  const L = Math.hypot(dx, dy, dz) || 1;
  return (fx * dx + fy * dy + fz * dz) / L > Math.cos(50 * DEG);
}
const UNSEEN = new Set();                // divers the bot thinking right now hasn't noticed (the shield-block code checks it too)
const _botTickUnseen = botTick;
botTick = function (b) {
  if (typeof DIVERS === 'undefined' || !DIVERS.length || !b || b.isPlayer || !b.ai) return _botTickUnseen(b);
  const all = DIVERS.slice(), seen = all.filter(o => o.team === b.team || botNoticesDiver(b, o));
  if (seen.length === all.length) return _botTickUnseen(b);
  DIVERS.length = 0; DIVERS.push(...seen);
  for (const o of all) if (!seen.includes(o)) UNSEEN.add(o);
  const t0 = b.ai.t, yaw0 = b.yaw, pitch0 = b.pitch;
  try { return _botTickUnseen(b); }
  finally {
    if (b.ai.t && UNSEEN.has(b.ai.t)) { b.ai.t = t0 && !t0.dead ? t0 : null; b.yaw = yaw0; b.pitch = pitch0; }   // can't go for someone it hasn't noticed
    DIVERS.length = 0; DIVERS.push(...all); UNSEEN.clear();
  }
};
