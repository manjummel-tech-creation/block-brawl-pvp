# Block Brawl PvP

A Minecraft-style PvP combat game that runs in your browser. Fight smart bots or your friends online, with real Minecraft-feeling combat: attack cooldowns, crits, knockback, shields, maces, wind charges, cobwebs, totems and more.

**▶ Play it here:** https://manjummel-tech-creation.github.io/block-brawl-pvp/

## Features

- **Minecraft-accurate movement and combat:** 20-tick physics, sprinting and jump-resets, 1.9+ attack cooldown (or 1.8 spam mode), crits and crit streaks, sword sweeps, armour and Protection, shields and axes, i-frames.
- **Weapons and items:** swords, axes, a heavy Thor's-hammer mace (stun or bounce, lightning, screen-shaking smash), bows, wind charges, cobwebs, water and lava buckets (water spreads and drains like Minecraft, lava flows slower; scoop either back up, and water hardens the lava it touches into cobblestone), golden apples, splash healing and strength potions, totems of undying, and a dash/lunge.
- **Minecraft-style PvP inventory:** an offhand slot (§ swaps items into it), totems only save you from your hand or offhand, splash Healing / Strength / Fire Resistance potions you aim (look down to self-pot), hover an item + 1-9 to move it to the hotbar, the match keeps running while your inventory is open, a PvP kit with a full backpack of loot, and a side HUD with each armour piece's durability and your totems.
- **Survival rules like Minecraft:** hunger (sprinting and fighting drain food, regen needs 9 shanks), fire ticks, suffocation, vanilla fall damage, falling sand, and everyone drops their items on the ground when they die.
- **Smart bots:** pick the type and difficulty of each bot (Beginner → Godlike). Bots strafe and dodge, W-tap, block with shields, web-trap you, wind-charge + mace combo, bridge, pillar, tunnel, hide to heal, and make human mistakes. They read your movement and sometimes predict it, spread their attacks across your team, fight in the air with elytras, only notice a mace dive they can actually see, and dig out of webs and holes.
- **Team fights you command:** pick team sizes with simple buttons (1v1 up to 8v8), teams start far apart with red / blue armour trims, the enemy waits at its base, sends patrols and attacks in waves. Order your team with + then 1-5: follow me (they follow you through your tunnels), attack (they charge in), hold here, help me, regroup. Teammates never turn on you.
- **Minecraft mace damage:** the real fall-damage formula with Density / Breach, a smooth heavy smash that launches the target, and the damage shown in the air matches the hit.
- **Online multiplayer:** host a room, share the 5-letter code, and play with up to 4 friends (peer-to-peer, no server needed). The host picks the mode, map and knockback for the party.
- **Choose your knockback:** from very low to full vanilla, in the Match settings or the online party settings.
- **Modes and maps:** Duel, Free-for-all, Team fight or Juggernaut (you vs an army), with kit modes (Sword, Cobweb, Mace, Axe & Shield, Pot PvP, UHC, Full SMP, Custom). Maps: Big Biome World, Big House (fight indoors), Arena, Sky Bridges, Sunflower Plains, Cave, plus huge realistic maps: The Nether (lava sea, all five biomes, a fortress with bridges), The End (floating island, obsidian pillars with exploding end crystals, outer islands), Forest, Swamp, Snowy Peaks and Desert Canyon.
- **Elytra, firework rockets and ender pearls**, a 27-slot backpack (press E) that remembers your layout between games.
- **Kill-cam and full match replays:** scrub the timeline, change speed, and watch from anyone's eyes or with a free camera.
- **All items on one page** (a settings tab to set every item for you and the bots), and **auto performance** that lowers shadows, view distance and resolution if the game lags.
- **Fully rebindable controls.**

## Controls (defaults)

| Action | Key |
|---|---|
| Move | WASD |
| Jump | Space |
| Sprint | Ctrl, Q, or double-tap W |
| Inventory / backpack | E |
| Open elytra | Hold Space in the air (~1 s) |
| Sneak | Shift |
| Attack | Left click |
| Use / block / place | Right click |
| Raise shield | F |
| Dash / lunge | R |
| Healing potion | Y |
| Strength potion | U |
| Team orders (team fights) | + then 1-5 |
| Camera | V |
| Scoreboard | Tab |
| Pause | Esc / P |

## Running locally

Open `index.html` in a browser. To edit, change the files in `js/` and run `./build.sh`, which concatenates `head.html` + `js/*.js` into `index.html`.

Built with [three.js](https://threejs.org/) and [PeerJS](https://peerjs.com/).
