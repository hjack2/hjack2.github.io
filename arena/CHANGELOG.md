# Gabbo Arena changelog

Newest updates first. Each heading lists the commit(s) it covers.

## Akane α: Plate Storm

- **New E ability for Akane Blade α, Plate Storm (11s cooldown):** her sword's plates break loose and fly out to whirl around her for 4 seconds.
  - Half the plates fly an outer ring about 6.5m out and half an inner ring about 4m out. The rings rock between flat and a steep diagonal, so they sweep high and low.
  - Every plate that passes through an enemy cuts for 10, at most about three times a second per enemy.
  - When time's up, the plates fly home and lock back into the blade.
  - While the plates are out, her sword is just the hilt and glowing wire, but she can still slash.
- It replaces Parry Stance, which was a straight copy of the original Akane's. The original Akane still has Parry.

## The shrine gets its great bell, and the waterfall moves beside it

- **The centre stage is now the main shrine:** four lacquered posts hold up a gabled tiled roof with crossed rafters and logs on the ridge. A sacred straw rope (shimenawa) with zigzag paper streamers hangs across the front, under a name plaque.
- **The great shrine bell:** a huge golden suzu hangs over the stairs on a thick red, white and purple braided rope with a tassel. An offering box sits on the stage behind it.
  - **Ring it:** run through the rope and the bell swings and jingles, with a burst of golden sparkles.
  - The little rope bell and box in the east hall are gone; the west hall keeps its bronze temple bell.
- **The waterfall is now a water feature beside the shrine:** a rocky spring tumbles off the stage's west side into a koi pond ringed with stones and irises. The big north-wall waterfall is gone.
- **Starlight Corridor gets them too:** the hilltop pavilion now has its own great bell, rope and offering box, plus a waterfall and koi pond on each side of the shrine.
  - Two spawn points beside the pavilion moved a few metres to make room.
- **Solid:** the shrine posts, offering boxes and spring rocks can all be used as cover.

## Sakura Shrine makeover, and chain-sword Akane (alpha test)

- **Sakura Shrine** has been redressed as a proper Japanese shrine garden:
  - Real cherry trees with branching trunks and clouds of blossom, plus a ring of big ones around the outside of the arena.
  - Two raked-sand zen gardens with mossy rocks, raked rings around each rock, and pebble borders.
  - Tiled roofs over both halls, red paper lanterns, shoji screens and timber posts along the walls.
  - A big bronze temple bell with its striker log at the west hall.
  - Stone lanterns, flower hedges and irises.
  - A waterfall pouring into a koi pond, with spray and mist (since moved beside the shrine; see above).
  - Gameplay is unchanged: the old pillars are now invisible tree-trunk colliders in the same spots. The new rocks and lanterns are solid cover.
- **Akane Blade α (alpha test):** a second version of Akane whose katana is a string of blade plates on a glowing wire. The original Akane is untouched.
  - **Left click:** the plates lock together into a normal katana.
  - **Right click, Whip Lash (2.8s):** the blade unlocks into a chain whip and sweeps a wide horizontal arc, 11m out, hitting everyone it passes for 32. Swings alternate left-to-right and right-to-left.
  - **E, Parry Stance:** the same as Akane's (since replaced by Plate Storm; see above).
  - **R, Chain Snare (7s):** flings the chain straight ahead up to 20m. The first enemy it bites takes 28 and is yanked to your feet.
  - **Q, Serpent Storm (ult):** whirls the fully extended chain around you for about three laps, 13m out, 34 per hit.
  - **Passives:** Bloodthirst and Unshakeable, like Akane, plus Sweet Spot: whip hits with the outer third of the chain deal 40% more.
  - She has an ALPHA TEST badge on the character select. Bots don't pick her.

## Melee overhaul

- **Fair reach:** melee range is now measured to the enemy's body, not its centre, with a little extra reach.
  - The swing is judged on the flat, so looking slightly up or down no longer makes you whiff.
  - The arc is wider, and anything right in front of you at point-blank range gets hit.
- **Lunge:** swing at someone just out of reach and you dash in and connect.
- **You can see every swing:**
  - A bright crescent of light sweeps across your view in your weapon's colour, on a diagonal that alternates left and right each swing.
  - Swords and scythes wind up, whip across and follow through, and your arm leans into the cut.
  - Enemy swings show the same crescent, so you can see them coming.
- **Clear hit or miss:**
  - **Hit:** a brief hit-stop freeze, a meaty thud, a glowing cut across the target, a spray of sparks along the swing, a hit-star, a camera jolt and the weapon recoiling. Kills freeze a little longer.
  - **Miss into a wall:** sparks and a clink.
  - **Miss into air:** a whoosh.
- **Reach indicator:** the crosshair turns into ⟨ ✦ ⟩ when an enemy is close enough to hit.
- The hit now lands at the peak of the swing instead of the instant you click.
- **Fix:** old damage numbers no longer get stuck on screen when a new match starts.

## Phone support

- **Touch controls**, turned on automatically on phones and tablets:
  - **Left thumb:** a floating joystick appears wherever you touch. It's analog, so a light push walks.
  - **Right thumb:** swipe anywhere to aim.
  - **✦ Fire button:** hold to attack, and drag it to aim while you fire.
  - **Buttons:** jump, plus round Skill / Guard / Special / Ult buttons that show their cooldowns. ❚❚ pauses and ☰ opens the scoreboard.
  - **Gentle aim assist** while firing, because thumbs aren't mice.
- **Phone-sized layout:** a compact HUD that respects notches and rounded corners, a smaller cut-in banner and damage numbers, and a tighter character select. A "turn your phone sideways" screen appears in portrait.
- **Fullscreen** opens automatically where the browser allows it. On iPhone, use Share → **Add to Home Screen** for fullscreen.
- **Foldables (like the iPhone Duo):**
  - The game plays on the near-square inner screen. The "turn sideways" prompt only appears on clearly tall screens.
  - Folding or unfolding mid-match resizes the game on the fly.
  - On big touch screens, the buttons and joystick are larger.
- **Lighter by default on phones:** a lower render resolution, and Classic effects to start with. Flashy is one tap away in the menu.

## The great cull: 16 girls, a fourth ability each, and far flashier magic

- **Roster cut from 40 to 16**, keeping the most distinct girls: Aiko (love), Marina (water), Raiko (lightning), Noir (guns), Akane (sword), Stella (cosmos), Momo (familiars), Homura (fire), Yuki (ice), Kanon (song), Sora (wind), Rin (strength), Ageha (twilight butterflies), MIRAI-07 (android), Shion (sniper) and Iyashi (medicine).
  - The other 24 are benched, not deleted. Their best tricks live on as the survivors' new abilities. The rival coven and Hikari are unchanged.
- **New R (or C, or middle-click) Special for every girl.** Each one is inherited from a benched sister with a matching theme:
  - Aiko: **Love Wink** (charm). Marina: **After the Rain** (team heal and cleanse). Raiko: **Focus Lance** (piercing beam). Noir: **Draw Fate** (random tarot card).
  - Akane: **Crimson Volley** (portal swords, now in crimson). Stella: **Shooting Star** (ricochets through 5 enemies). Momo: **Fairy Ring** (launches enemies). Homura: **Wing Rush** (flaming dash).
  - Yuki: **Crystal Prison** (freezes one target solid). Kanon: **Spotlight** (burning, slowing zone). Sora: **Crane Flock** (homing cranes). Rin: **Meteor Pound** (leap and slam).
  - Ageha: **Shadow Step** (teleport behind and strike). MIRAI-07: **Quantum Leap** (teleport). Shion: **Javelin** (piercing spear). Iyashi: **Blooming Garden** (healing zone).
  - Bots use their Specials too.
- **New third passive for every girl:**
  - Heartquake (Aiko), Healing Rain (Marina), Overcharge (Raiko), Ricochet (Noir), Crimson Arc (Akane), Orbiting Stars (Stella), Spring Breeze (Momo), Combustion (Homura).
  - Frost Armor (Yuki), Fever Pitch (Kanon), Updraft (Sora), Haymaker (Rin), Reaper's Toll (Ageha), Target Lock (MIRAI-07), Marked for Death (Shion), Overheal (Iyashi).
  - Full details are on the character select screen.
- **Much flashier effects:**
  - Bloom glow: bright magic, beams and explosions now glow.
  - Every skill draws a spinning magic circle under the caster.
  - Ultimates add a giant double circle, a pillar of light, shockwaves, a screen flash and shake. Yours also get an anime-style cut-in banner.
  - 1.5× more particles, and glowing halos on projectiles.
  - Big explosions throw out a shockwave ring and rumble the screen.
  - Your hits show star-shaped hit sparks and floating damage numbers. Big hits are gold.
- **New Effects setting:** *Flashy (glow)* or *Classic (faster)*, for slower computers.

## Gloria becomes the Holy Paladin

- **Dame Gloria Ironvow is now a holy knight:** the coven's zealous leader on wave 14. She's convinced the shrine is heresy.
  - **Look:** gleaming white plate trimmed in gold, a white-and-gold lance, and a glow of zealous light instead of darkness.
  - **Lance of Heaven:** locks onto a magical girl and dashes straight through her, hitting anyone else on the way.
  - **Holy Tornado:** a whirling column of light marches forward, dragging enemies in and lifting them, and wards her.
  - **Divine Judgement** (ult): she flashes through up to 8 enemies in range one after another, like a teleport. Then a giant column of light erupts where she lands and fires smaller rays at everyone nearby for 3 seconds.
- **Phase 2, Ascension** (replaces Oathbreaker): her helm shatters, revealing golden wings and a halo, and holy smites rain on the girls nearest her.
- **Balance:** slightly lower HP and lance damage, so she doesn't flatten deathmatch.

## Hikari cheat button, OP Hikari and a hungrier darkness

- **Cheat button:** the secret code is gone. A **☀ Cheat: play as Hikari** button on the main menu now toggles Hikari Dawnstar on or off.
- **Playable Hikari is much stronger:**
  - 400 HP and faster movement.
  - Three-lance fan with bigger bursts.
  - Judgment every 4s and Sanctuary every 8s.
- **New passive, The First Magical Girl** (when you're the one playing her):
  - 50% more damage.
  - 40% less damage taken.
  - 8 HP/s regen.
  - Skills and ultimate recharge far faster.
- **The darkness advances faster and further:**
  - It takes most of its ground in the early waves.
  - It creeps forward the longer each wave drags on.
  - It eats more light as the crystal cracks.
  - On the Starlight Corridor it now reaches up the shrine hill.

## The shrine hill (425101f)

- **Starlight Corridor:** the shrine now sits on top of a hill.
  - Two grand staircases and a landing lead up to a wide plateau. The plateau is wider than the hallway and has a pavilion, torii gates and stone lanterns.
  - Nightmares have to climb all the way up.
- **More defences on this map:** 12 Star Towers instead of 6. They are thickest around the shrine and thin out down the corridor toward the dark. Three shrine bells guard the top of the stairs and the landing.
- **Far more nightmares:**
  - Waves are about 1.7× bigger and spawn faster.
  - Up to 34 can be out at once, and more on Hard and Nightmare.
- **Enemy roles:**
  - **Rushers** (Brutes, Shadow Knights, some Gloomlings) charge straight at the crystal.
  - **Hunters** (Stalkers, Bats, some Gloomlings and Wisps) stalk magical girls, going for the hurt and lonely first.
  - **Sappers** (Bombers, Spitters, some Gloomlings and Wisps) go for the towers.
- **Commander:** she never leaves the shrine dais. She only fights nightmares that reach the shrine itself, and only weakly (a last resort).
- **Fix:** Nightmare Totems now rise inside the light. One spawned far down the dark end of the corridor, and the wave never ended.

## Harder Shrine Defense and Nightmare difficulty (e3f72f3)

- **Difficulty now scales the nightmares themselves:** health, damage, numbers, elite rate, spawn speed and the cap on how many can be out at once. Before, it only changed bot aim, which also made your allies better.
- **Normal is tougher than before**, and enemies get stronger faster from wave to wave.
- **New Nightmare difficulty** above Hard. In deathmatch it also gives the sharpest bots.

## Character select fix (6605c86)

- **Fix:** the menu couldn't scroll to its top once it grew taller than the screen, so most of the girls couldn't be selected.
- The menu is wider and fits 8 girls per row on a laptop.

## Tsurugi, Nanami and the Commander's orders (943a648)

- **Tsurugi Kagerou** (illusion blades):
  - Phantom swords fly out of portals behind her. Every 4th shot fires two extra.
  - Blade Volley.
  - Mirage Veil (invisibility and a ward).
  - Armoury of Illusions: a wall of portals rains endless swords.
  - 15% of projectiles pass straight through her.
- **Nanami Nijiiro** (rainbow):
  - Seven-colour Spectrum Shot. Hit one enemy with all seven colours within 5s and they take a Full Spectrum burst.
  - Rainbow Bridge leap with a shockwave landing.
  - After the Rain: team heal that also clears slows.
  - Double Rainbow ult.
  - Silver Lining: an emergency ward when she drops low.
- **Commander orders:**
  - Girls focus the enemy she marks.
  - She orders a fall-back when the crystal cracks.
  - She sends a named girl to rebuild a fallen tower.
  - She gives a battle cry against rivals and bosses.
  - She throws a ward on a girl about to die.

## The Black Paladin, events, boons, shop, raid supplies and kill squads (f626aa0)

- **Dame Gloria Ironvow, the Black Paladin:** a leader-tier rival in full plate with a massive lance. She arrives on wave 14.
  - Her kit: Lance Charge, Aegis of Night and the Judgement Spire ult.
  - Break her armour and she becomes the **Oathbreaker**: faster, with Unholy Smite.
- **New shrine events:** Meteor Shower, Silence, Frenzy, Dark Tide, Reinforcements and Life Drain. Events happen on more waves.
- **Eight new blessings:** Lucky Stars (crits), Briar Ward (thorns), Bounty Board, Morning Dew (regen), Radiant Ward, Merciful End (execute), Vanguard's Oath and Commander's Banner.
- **Five new shop items:** Shrine Supplies, Holy Mines, War Banner, Saboteur's Charm and Scroll of Haste.
- **Raid supplies:** the Commander spends Shrine Supplies to equip strike teams with Blessed Armaments, Protective Ofuda, Swift Charms or Healing Draughts. Supplies also let her plan deeper raids.
- **Kill squads:** when the defence is strong, the nightmares send a marked squad to hunt a tower, the Commander, a lone girl or you. The Commander sends interceptors, and wiping the squad pays coins.
- **Fix:** safety guards so a stray NaN can't break movement or sound.

## Seven new girls and Valka (ea6aa1d)

- **New girls:**
  - Fubuki: blizzard.
  - Kohaku: gemstones.
  - Iro: paint.
  - Rika: magical science.
  - Mitsuki: spear.
  - Reina: duelist.
  - Hoshimi: wishing stars.
- **New rival Valka Blitzguard:** a lightning-fast knight whose shield blocks hits from the front.
- **Balance:** water and lightning toned down. Beast, venom, nurse, dragon, science and spear buffed. Star nerfed.

## Commander-led raids and Akubi (28bf22c)

- **Commander-led raids:** the Commander plans construct raids.
  - She weighs how safe the shrine is.
  - She picks a team sized to the job and names who stays home to guard the crystal.
  - She waits for a safe moment, then recalls or pushes the team as things change.
- **New rival Akubi Sumaho:** a bored magical girl who fights with her phone (notification spam, flash photos, Do Not Disturb, Gone Viral).

## Five new girls and three rivals (9b40d5a)

- **New girls:**
  - Iwa: earth.
  - Shiori: origami.
  - Ruri: gravity.
  - Iyashi: medicine.
  - Ryuko: dragon.
- **New rivals:**
  - Hebiko: poison witch.
  - Narcissa: mirror witch.
  - Ragna: werewolf.
- **Fix:** Nightmare Forges only feed a wave that's still going.

## Darkness constructs and raids (209fdea)

- **Constructs:** the darkness builds siege engines out in the dark: Shadow Mortar, Gloom Beacon, Nightmare Forge and Void Obelisk.
- **Raids:** idle allies form strike teams to destroy constructs when it's safe.
- **Five new nightmares:** Shade Stalker, Shadow Knight, Hex Weaver, Void Spitter and Night Bat swarms.

## Eight new girls, second passives and the coven leader (1eb171e)

- **New girls:**
  - Ageha: twilight butterfly.
  - Kirara: lasers.
  - Koharu: lucky cat.
  - MIRAI-07: android.
  - Riri: stage idol.
  - Shion: sniper.
  - Shinobu: assassin.
  - Fiora: fairies.
- **Every girl gets a second passive.**
- **Rival darkness auras:** rivals carry a darkness aura that hurts and weakens nearby girls.
- **Morgana Eclipse:** the leader of the rival coven, with a second phase.

## Three-phase Queen and the beam struggle (2b435f5)

- **The Shadow Queen has three phases** and an abyssal beam at the crystal.
- **Hikari vs the Queen:** Hikari and the Queen clash beams.
- **Hunter hunters stay:** Akane and Noir stay on as defenders after the rival fight.

## Starlight Corridor, the Commander and more (49965dc, 4661f78)

- **New map, Starlight Corridor:** a space hallway where the darkness advances from the far end, with portals riding its edge.
- **Flying Queen:** the Nightmare Queen soars overhead and dives to slam.
- **Shrine sentinels:** star sentinels orbit and guard the crystal.
- **Commander Reiko:** aura, rallies and focus marks.
- **Hunter hunters:** Akane and Noir hunt rival magical girls.
- **New girl Rin Starfist:** a brawler.
- **Playable rivals:** rivals can be played and join Deathmatch and Royale.
- **Secret code:** HIKARI unlocks a playable Hikari Dawnstar.

## Giant Queen and Hikari's visits (7dadd7b)

- **A towering Nightmare Queen:** she rises from the abyss.
- **Hikari's sky visits:** Hikari swoops in to cast big spells from the sky.

## Permadeath, guards, blessings and the coin shop (1b630e9)

- **Permadeath:** fallen girls stay down. The player is revived at a cost to the crystal.
- **Shrine guards:** weak shrine folk (miko, temple guards, archers) help defend.
- **Between waves:** choose a blessing and spend coins in the shop.

## Rival villains (a194722, 463fa1e)

- **Five original rival villains**, each with her own kit:
  - Noctia: thorns.
  - Lilith: vampire.
  - Marionette: puppeteer.
  - Seraphine: fallen angel.
  - Kurumi: clockwork.
- **Five new girls:**
  - Hana: flowers.
  - Usagi: moon bunny.
  - Kokoro: tarot.
  - Mimi: cat.
  - Yume: dreams.

## The final stand (c48ada3, a560393, 78cbe7b)

- **A final stand:** you start alone and the other girls join over time.
- **The shrinking light:** a circle of light shrinks each wave.
- **Evil events** happen every other wave.
- **Hikari helps from afar** through the run.
- **20 waves**, with minibosses (Colossus, Matriarch, Wyrm) and rival magical girls.
- **The final wave:** a tougher Nightmare Queen, and Hikari Dawnstar as a legendary ally.

## Early updates (4a9b853 to 84b6f52)

- **Launch:** the arena shooter, with Deathmatch and Royale.
- **Themed magical girls:** each girl has her own skills and an Ultimate Form.
- **Shrine Defense** becomes a mode.
- **Passives for every girl.**
- **Star Towers** in Shrine Defense.
- **Five more girls:**
  - Homura: fire.
  - Yuki: ice.
  - Kanon: song.
  - Mochi: sweets.
  - Sora: wind.
