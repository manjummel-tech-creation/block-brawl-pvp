// ===== j2-heavyweb: a bot webbed at feet AND head actually fights its way out =====
// Before: fully webbed bots (often against a wall) just slid sideways and got cooked.
// Now, after a short reaction (0.2-0.4 s), in this order:
//  1. water bucket → pours it on the head web, then the feet web (water washes webs away) and grabs it back after
//  2. golden apples → chugs them (up to 3 in a row) whenever it has no absorption left or is hurt; doesn't cancel mid-bite
//  3. after 1.5 s still stuck → cuts the webs with its sword (head first) at normal mining speed, visibly swinging
//  4. otherwise holds its shield up at you
// It remembers how long it's been stuck until it is fully out, and once it starts cutting it cuts the feet webs too.
// It does NOT crawl out of a full web any more (it's properly stuck). Once only the feet are webbed, the normal
// crawl takes over, and that crawl is slower now (0.03 blocks/tick, was 0.05 — set in i0q-webbed).
// Not in Mafia. CFG.heavyWeb = false turns it off.
if (CFG.heavyWeb === undefined) CFG.heavyWeb = true;
const HW = { react: [4, 8], maxApples: 3, cutAfter: 30 };
function hwCells(b) {                                   // web cells in the bot's box, head row first
  const box = b.box(), fy = Math.floor(b.y + 0.01), out = [];
  for (const y of [fy + 1, fy]) for (let x = Math.floor(box[0]); x <= Math.floor(box[3] - 0.001); x++) for (let z = Math.floor(box[2]); z <= Math.floor(box[5] - 0.001); z++) if (getB(x, y, z) === B.WEB) out.push({ x, y, z, id: B.WEB });
  return out;
}
const _botTickHeavyWeb = botTick;
botTick = function (b) {
  const on = CFG.heavyWeb && game && !game.mafia && !b.dead && b.ai && b.inWeb && game.countdown <= 0 && !(b.stunT > tick);
  const sp = on ? webSpots(b) : null;
  const cutting = on && sp.feet && b._hw2 && b._hw2.t > HW.cutAfter;      // once it's cutting, it finishes the job instead of crawling deeper
  if (!on || !(sp.feet && sp.head) && !cutting) {
    if (b._hw2 && (!on || !b.inWeb)) { if (b.using === 'eat' && b._hw2.eating) { b.using = null; b.useT = 0; } b._hw2 = null; }   // memory kept until it's out
    return _botTickHeavyWeb(b);
  }
  const H = b._hw2 || (b._hw2 = { t: 0, react: HW.react[0] + ((Math.random() * (HW.react[1] - HW.react[0] + 1)) | 0), ate: 0, wCD: 0 });
  H.t++;
  b.sprinting = false; b.sneaking = false; b.in = { f: 0, s: 0, jump: false };
  const { e: foe, d } = nearestEnemy(b), near = foe && d < 10;
  if (H.t < H.react) { if (near) aimAt(b, foe.x, foe.y + 1.2, foe.z); return; }
  // ---- keep eating: no cancelling, even if you're in its face ----
  if (b.using === 'eat') {
    const g = slotWhere(b, it => it.k === 'gapple' && it.n > 0);
    if (g < 0) { b.using = null; b.useT = 0; H.eating = false; }
    else {
      if (b.sel !== g) holdSlot(b, g);
      if (near) aimAt(b, foe.x, foe.y + 1.2, foe.z);
      b.useT++; if (b.useT % 4 === 0) sfx('eat', b.x, b.y, b.z, 0.7);
      if (b.useT >= 32) { eatGapple(b); H.ate++; if (b.using === 'eat') { b.using = null; b.useT = 0; } H.eating = false; }
      return;
    }
  }
  const drop = () => { if (b.shieldUp) lowerShield(b); };
  // ---- 1. water ----
  const full = slotWhere(b, it => it.k === 'bucket' && it.full);
  if (full >= 0 && tick >= H.wCD) {
    for (const c of hwCells(b)) {
      drop(); lookAt(b, c.x + 0.5, c.y + 0.5, c.z + 0.5, 60);
      if (placeWater(c.x, c.y, c.z)) {
        holdSlot(b, full); b.inv[full].full = false; setHeldVisual(b); swing(b);
        if (b.ai.x) b.ai.x.water = { x: c.x, y: c.y, z: c.z, at: tick + 18 };
        H.wCD = tick + 20; return;
      }
    }
    H.wCD = tick + (b._bkf && b._bkf.slot === full ? 1 : 20);   // still taking the bucket out (j9): try again next tick; couldn't pour (cooldown etc.): try the rest meanwhile
  }
  // ---- 2. chug gapples ----
  const g = slotWhere(b, it => it.k === 'gapple' && it.n > 0);
  if (g >= 0 && H.ate < HW.maxApples && (b.absorption <= 0 || b.health < 16)) {
    drop(); holdSlot(b, g); b.using = 'eat'; b.useT = 0; H.eating = true; return;
  }
  // ---- 3. cut out with the sword ----
  if (H.t > HW.cutAfter) {
    const c = hwCells(b)[0];
    if (c) {
      drop();
      const swd = slotWhere(b, it => it.k === 'sword' || it.k === 'axe'); if (swd >= 0 && b.sel !== swd) holdSlot(b, swd);
      lookAt(b, c.x + 0.5, c.y + 0.5, c.z + 0.5, 60);
      if (tick % 4 === 0) swing(b);
      _tickMiningWebRules(b, c);
      return;
    }
  }
  // ---- 4. guard ----
  if (near) aimAt(b, foe.x, foe.y + 1.2, foe.z);
  if (near && d < 7 && b.shield && tick >= (b.shieldCD || 0)) {
    if (b.ai.weaponSlot >= 0 && b.sel !== b.ai.weaponSlot) holdSlot(b, b.ai.weaponSlot);
    b.shieldUp = true; b.shieldT = (b.shieldT || 0) + 1;
  }
};
