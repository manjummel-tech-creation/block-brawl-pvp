

// ================= SMARTER BOT CRITS =================
// Bots used to swing at full charge but mostly on the ground or on the way UP a jump, so only ~1 in 5 hits was a crit.
// Now they fight like a good player: when the bar is ~60% charged and you're in reach they jump on purpose (better
// bots more often), and while rising they hold the swing and strike on the way DOWN, so the hit is a crit.
const CRIT_WEAPON = { sword: 1, axe: 1 };
const critBot = b => b && !b.isPlayer && b.ai && !b.remote && !COMBAT18 && CFG.crits && b.held && CRIT_WEAPON[b.held.k];
// while a bot is rising in the air, its bar reads "not ready" so none of the AI's swing paths fire until it falls
const _cooldownCrit = cooldown;
cooldown = function (e) {
  const c = _cooldownCrit(e);
  if (critBot(e) && !e.onGround && !e.inWater && !e.inWeb && !e.gliding && e.vy >= 0 && !(e.hitStun > 0)) return Math.min(c, 0.5);
  return c;
};
const _botTickCrit = botTick;
botTick = function (b) {
  _botTickCrit(b);
  if (!critBot(b) || b.dead || !game || game.countdown > 0 || b.using || b.inWeb || b.inWater || (b.stunT || 0) > tick) return;
  const t = b.ai && b.ai.t; if (!t || t.dead) return;
  const charge = _cooldownCrit(b);
  if (charge < 0.3) b._critDecided = false;                       // a new charge cycle: decide again
  if (!b.onGround || b._critDecided || charge < 0.58) return;  // also with a full bar: hop and crit instead of a plain hit
  const d = Math.hypot(t.x - b.x, t.z - b.z);
  if (d > 3.6 || Math.abs(t.y - b.y) > 1.2) return;
  b._critDecided = true;
  const sk = b.skill || 0.5;
  if (Math.random() < 0.12 + 0.78 * sk) {                         // ~35% for weak bots, ~80% for the best
    b.in = Object.assign({}, b.in, { jump: true });
    b._critJumpT = tick;
  }
};