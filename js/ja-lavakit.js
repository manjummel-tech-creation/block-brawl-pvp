// ===== ja-lavakit: you get a lava bucket, the bots don't use lava =====
// - Every kit you spawn with has a Lava Bucket (hotbar if there's room, otherwise the inventory bag).
//   Pour it on people to set them on fire; scoop it back up with the empty bucket.
// - Bots never pour or scoop lava (before, on lava maps they could scoop a lava pool and pour it on you).
//   Exception: elite units flagged _lavaOK (Explore's Aces) may.
// Not in Mafia.
const _startGameLavaKit = startGame;
startGame = function (...a) {
  const r = _startGameLavaKit(...a);
  if (!game || game.mafia || !player || !player.inv) return r;
  const has = [...player.inv, ...(player.bag || [])].some(s => s && s.k === 'lavaBucket');
  if (!has) {
    const k = player.inv.findIndex(s => !s);
    if (k >= 0) player.inv[k] = { k: 'lavaBucket' };
    else { if (!player.bag) player.bag = new Array(27).fill(null); const b = player.bag.findIndex(s => !s); if (b >= 0) player.bag[b] = { k: 'lavaBucket' }; }
    if (typeof applyLayout === 'function') applyLayout(player);          // your saved hotbar layout places it (drag it in once)
    else if (player.kitProto) {                                              // respawns hand out the same kit
      const P = player.kitProto;
      if (!P.inv.some(s => s && s.k === 'lavaBucket')) { const j = P.inv.findIndex(s => !s); if (j >= 0) P.inv[j] = { k: 'lavaBucket' }; }
    }
  }
  return r;
};
G.startGame = startGame;
// respawning refills it (the bag isn't reset on respawn, so an emptied lava bucket there turns back into lava)
const _respawnLavaKit = respawn;
respawn = function (m, ...rest) {
  const r = _respawnLavaKit(m, ...rest);
  if (m !== player || !game || game.mafia) return r;
  const all = [...player.inv, ...(player.bag || [])];
  if (all.some(s => s && s.k === 'lavaBucket')) return r;
  const bag = player.bag || (player.bag = new Array(27).fill(null));
  const e = bag.findIndex(s => s && s.k === 'bucket' && !s.full);
  if (e >= 0) bag[e] = { k: 'lavaBucket' };
  else { const j = bag.findIndex(s => !s); if (j >= 0) bag[j] = { k: 'lavaBucket' }; }
  return r;
};
const lavaBotNow = () => typeof _bkfBot !== 'undefined' && _bkfBot && !_bkfBot.isPlayer;
const _placeLavaKit = placeLava;
placeLava = function (x, y, z, owner) { const lb = typeof _bkfBot !== 'undefined' && _bkfBot; if (((lb && lb._lavaOK) || (owner && owner._lavaOK))) return _placeLavaKit(x, y, z, owner); if (lavaBotNow() || (owner && !owner.isPlayer && owner.ai)) return false; return _placeLavaKit(x, y, z, owner); };
const _pickupLavaKit = pickupLava;
pickupLava = function (x, y, z) { if (lavaBotNow() && !_bkfBot._lavaOK) return false; return _pickupLavaKit(x, y, z); };
// ---- your empty bucket scoops lava too (any lava source block: lakes, pools, ravines, what you poured) ----
// Water still wins if the ray reaches water first; flowing lava can't be scooped, only the source.
const _useBucketLavaScoop = useBucket;
useBucket = function (e, ...rest) {
  const it = e && e.held;
  if (e === player && it && it.k === 'bucket' && !it.full) {
    const hit = rayAny(e, 4.5, (id, x, y, z) => (id === B.WATER && !flowCells.has(x + ',' + y + ',' + z)) || (B.LAVA && id === B.LAVA && isLavaSource(x, y, z)));
    if (hit && getB(hit.x, hit.y, hit.z) === B.LAVA && _pickupLavaKit(hit.x, hit.y, hit.z)) {
      it.k = 'lavaBucket'; delete it.full; swing(e); setHeldVisual(e); return true;
    }
  }
  return _useBucketLavaScoop(e, ...rest);
};
