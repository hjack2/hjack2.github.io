import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ============================================================
   GABBO ARENA — a tiny magical-girl arena shooter
   ============================================================ */

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const angDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

const GRAVITY = 22, JUMP_VEL = 7.8, RUN_SPEED = 8.5;
const ACCEL_GROUND = 11, ACCEL_AIR = 1.6, FRICTION = 6, STOP_SPEED = 3;
const PR = 0.4, PH = 1.8, EYE = 1.6, STEP = 0.55, VOID_Y = -25;
const FRAG_LIMIT = 15, TIME_LIMIT = 600, ROYALE_LIVES = 3;
const ULT_IDLE_TIME = 90, FORM_TIME = 15, PRISM_FIRST = 20, PRISM_RESPAWN = 60, TRANSFORM_TIME = 1.5;

/* ---------------- the magical girls ---------------- */
const ALL_CHARS = [
  {
    id: 'love', name: 'Aiko Heartbeat', title: 'Magical Girl of Love', icon: '♥', style: 'twin',
    color: 0xff5fa8, hair: 0xff9ad0, outfit: 0xffffff, accent: 0xff3f95, hp: 100, speed: 1.0,
    main: { name: 'Cupid Blaster', desc: 'homing heart shots', kind: 'proj', rate: 0.45, dmg: 24, speed: 38, size: 0.2, splash: 8, radius: 1.6, knock: 2.5,
      homing: 2.6, life: 3, vis: 'heart', color: 0xff6fb8, sfx: 'heartShot', pref: 14, verb: 'shot down', fx: 'pop' },
    off: { name: 'Heartbreaker', cd: 8, desc: 'lob a heart bomb that charms anyone caught in it' },
    def: { name: 'Lovely Aura', cd: 14, desc: 'heal 60 HP over 2.5s' },
    ult: { name: 'Total Infatuation', desc: 'a giant heart that charms everyone it engulfs for 3s' },
    passive: { name: 'Heartthrob', desc: '+40% damage to charmed enemies; every kill heals you 25 HP' },
    quotes: {
      kill: ['Love conquers all~ ♥', 'Sorry, my heart belongs to victory!', 'That\'s what a broken heart feels like!', 'Smooch! Back to respawn with you~', 'Aww, did I break your heart?'],
      death: ['My heart... it\'s shattering...', 'Nooo, not my beautiful face!', 'This isn\'t how our love story ends!', 'I\'ll forgive you... NOT!'],
      ult: 'Fall for me! TOTAL INFATUATION!',
      transform: 'By the power of a million crushes... MAXIMUM LOVE FORM!',
    },
  },
  {
    id: 'water', name: 'Marina Tide', title: 'Magical Girl of Water', icon: '💧', style: 'long',
    color: 0x4fb8ff, hair: 0x6fc8ff, outfit: 0x1f5fb0, accent: 0x9fe8ff, hp: 110, speed: 1.0,
    main: { name: 'Tide Cannon', desc: 'rapid-fire water bolts', kind: 'proj', rate: 0.12, dmg: 7, speed: 60, size: 0.2, splash: 4, radius: 1.4, knock: 2.2,
      life: 2.5, vis: 'drop', color: 0x5fc8ff, sfx: 'water', pref: 12, verb: 'soaked', fx: 'drip' },
    off: { name: 'Riptide Wave', cd: 6, desc: 'a wide wave that blasts enemies away' },
    def: { name: 'Bubble Barrier', cd: 11, desc: 'take 75% less damage and heal 30 HP over 3.5s' },
    passive: { name: 'Tidal Flow', desc: 'Tide Cannon hits soak enemies, slowing them 25% for 1.5s' },
    ult: { name: 'Maelstrom', desc: 'a whirlpool that drags enemies in, drowns them, then crashes down as a tidal wave' },
    quotes: {
      kill: ['Washed away~', 'Go with the flow!', 'The tide always wins.', 'You\'re all wet!', 'Splash! Next!'],
      death: ['Glub... glub...', 'I\'m... evaporating...', 'The current... turned...', 'Ugh, low tide...'],
      ult: 'Ocean, swallow them whole! MAELSTROM!',
      transform: 'Tides of the deep, rise with me! OCEAN EMPRESS FORM!',
    },
  },
  {
    id: 'lightning', name: 'Raiko Volt', title: 'Magical Girl of Lightning', icon: '⚡', style: 'spiky',
    color: 0xffd23f, hair: 0xffe14d, outfit: 0x2a2a3a, accent: 0xffe14d, hp: 90, speed: 1.1,
    main: { name: 'Volt Rifle', desc: 'instant lightning bolts', kind: 'hitscan', rate: 0.2, dmg: 8.5, spread: 0.006, color: 0xffe14d, sfx: 'zap', pref: 20, verb: 'zapped', bolt: true },
    off: { name: 'Chain Lightning', cd: 8, desc: 'a bolt that arcs between up to 3 enemies' },
    def: { name: 'Flash Step', cd: 6, desc: 'blink 10m in your movement direction' },
    passive: { name: 'Static Charge', desc: 'every 4th Volt Rifle hit discharges a bonus 20-damage arc' },
    ult: { name: 'Thunder God', desc: 'for 6s, lightning strikes every enemy in sight' },
    quotes: {
      kill: ['Too slow! Way too slow!', 'Shocking, right?', 'Zap! Hahaha!', 'Charged and in charge!', 'Lightning never strikes twice. I do.'],
      death: ['Short circuit...!', 'My battery\'s... dead...', 'No fair, I was grounded!', 'Bzzt... rebooting...'],
      ult: 'Heavens, roar! THUNDER GOD!',
      transform: 'Ten thousand volts of pure cute! STORM QUEEN FORM!',
    },
  },
  {
    id: 'guns', name: 'Noir Bullet', title: 'Magical Girl of Guns', icon: '✠', style: 'hat',
    color: 0x9a7bb0, hair: 0x1a1420, outfit: 0x121016, accent: 0xff5f9a, hp: 100, speed: 1.0,
    main: { name: 'Twin Revolvers', desc: 'rapid dual pistols', kind: 'hitscan', rate: 0.13, dmg: 9, spread: 0.022, color: 0xffc0e0, sfx: 'gun', pref: 12, verb: 'gunned down', twin: true },
    off: { name: 'Black Rose Grenade', cd: 7, desc: 'an arcing grenade with a big blast' },
    def: { name: 'Smoke & Mirrors', cd: 14, desc: 'turn invisible and fast for 4s (attacking reveals you)' },
    passive: { name: 'Coup de Grâce', desc: '+35% damage to enemies below 35% health' },
    ult: { name: 'Deadeye', desc: 'lock on, then shoot every enemy in front of you for 125' },
    quotes: {
      kill: ['Bang. You\'re dead.', 'Nothing personal, darling.', 'Elegance and lead.', 'Another one for my collection.', 'Should\'ve stayed in the shadows.'],
      death: ['Tch... out of bullets...', 'How... unladylike...', 'My dress... ruined...', 'Remember me... in black...'],
      ult: 'Dance for me. DEADEYE.',
      transform: 'Midnight falls, and so will you. ROSE REQUIEM FORM.',
    },
  },
  {
    id: 'sword', name: 'Akane Blade', title: 'Magical Girl of the Sword', icon: '⚔', style: 'ponytail',
    color: 0xff3a3a, hair: 0xd8202f, outfit: 0xffffff, accent: 0xff2a3a, hp: 125, speed: 1.15,
    main: { name: 'Crimson Katana', desc: 'heavy melee slashes', kind: 'melee', rate: 0.45, dmg: 42, range: 3.3, arc: 0.45, knock: 5, color: 0xff3040, sfx: 'slash', pref: 1.6, verb: 'sliced' },
    off: { name: 'Crimson Dash', cd: 6, desc: 'dash forward, slicing through anyone in your path, and gain a 50-point Crimson Ward' },
    def: { name: 'Parry Stance', cd: 10, desc: 'block everything for 1.4s and reflect 60% back, then hold a 40-point Crimson Ward' },
    passive: { name: 'Bloodthirst', desc: 'heal 20% of all damage you deal; katana hits build a Crimson Ward shield (+10 per hit, up to 70)' },
    ult: { name: 'Blood Moon Slash', desc: 'a giant crimson crescent that cuts through everyone' },
    quotes: {
      kill: ['Your blade was too dull.', 'One cut. One victory.', 'Hmph. Unworthy.', 'The crimson blade claims another!', 'Return when you\'ve trained.'],
      death: ['My blade... broke...?', 'A worthy... opponent...', 'I have... dishonored my sword...', 'This is but a scratch!'],
      ult: 'Bloom, crimson moon! BLOOD MOON SLASH!',
      transform: 'Blade and soul become one! SCARLET SHOGUN FORM!',
    },
  },
  { // ALPHA TEST: a second take on Akane whose katana unhooks into a whip of linked blades. The original Akane is untouched.
    id: 'chainblade', alpha: true, name: 'Akane Blade α', title: 'Magical Girl of the Chain Sword', icon: '⛓', style: 'ponytail',
    color: 0xff2a4a, hair: 0xd8202f, outfit: 0x2a1a22, accent: 0xff2a3a, hp: 120, speed: 1.12,
    main: { name: 'Serpent Katana', desc: 'a segmented katana, held locked as one heavy blade', kind: 'melee', rate: 0.45, dmg: 40, range: 3.3, arc: 0.45, knock: 5, color: 0xff2a4a, sfx: 'slash', pref: 1.6, verb: 'sliced' },
    off: { name: 'Whip Lash', cd: 2.8, desc: 'the blade unlocks into a chain whip and lashes in a wide horizontal arc, 11m out, hitting everyone it sweeps through for 32' },
    def: { name: 'Plate Storm', cd: 11, desc: 'her blade plates break loose and whirl around her in a wide, tilting ring for 4s, slicing anyone within 7m for 10 a pass, then snap back into the sword' },
    sp: { name: 'Chain Snare', cd: 7, desc: 'fling the chain straight ahead up to 20m: the first enemy it bites takes 28 and is yanked to your feet' },
    ult: { name: 'Serpent Storm', desc: 'spin the fully extended chain around you three times: 13m of whirling blades, 34 per lap' },
    passive: { name: 'Bloodthirst', desc: 'heal 20% of all damage you deal; katana hits build a Crimson Ward shield (+10 per hit, up to 70)' },
    passive2: { name: 'Unshakeable', desc: 'charm and sleep last half as long on you' },
    passive3: { name: 'Sweet Spot', desc: 'whip hits with the outer third of the chain deal 40% more damage and crit-spark' },
    quotes: {
      kill: ['Too far away? Not from me.', 'The chain bites deep.', 'Hmph. You thought you were out of reach.', 'Every link is a blade.', 'Reeled in.'],
      death: ['The chain... snapped...?', 'Tangled... in my own...', 'Not... the alpha build...', 'This is but a scratch!'],
      ult: 'Unbind, crimson serpent! SERPENT STORM!',
      transform: 'Blade and soul become one! SCARLET SHOGUN FORM!',
    },
  },
  {
    id: 'cosmic', name: 'Stella Nova', title: 'Magical Girl of the Cosmos', icon: '✧', style: 'cosmic',
    color: 0xb59bff, hair: 0x2a2a7a, outfit: 0x1c1c5a, accent: 0xe8dcff, hp: 100, speed: 1.0,
    main: { name: 'Starfall Scepter', desc: 'shooting-star bolts', kind: 'proj', rate: 0.32, dmg: 18, speed: 44, size: 0.2, splash: 7, radius: 1.5, knock: 2,
      life: 3, vis: 'star', color: 0xd8ccff, sfx: 'starShot', pref: 16, verb: 'stargazed', fx: 'stardust' },
    off: { name: 'Meteor Shower', cd: 9, desc: 'meteors rain down wherever you aim' },
    def: { name: 'Astral Rewind', cd: 12, desc: 'snap back to where you were 3s ago, health and all' },
    passive: { name: 'Celestial Grace', desc: 'after 3s without taking damage, regenerate 6 HP per second' },
    ult: { name: 'Big Bang', desc: 'a black hole that drags everyone in, then goes supernova' },
    quotes: {
      kill: ['Return to stardust~', 'It was written in the stars.', 'You\'ve been eclipsed!', 'The cosmos has spoken.', 'Twinkle, twinkle... you\'re done.'],
      death: ['My light... fades...', 'Even stars... burn out...', 'Swallowed by the dark...', 'I\'ll be reborn... in a nebula...'],
      ult: 'Collapse, little star... BIG BANG!',
      transform: 'Galaxies, bow before me! CELESTIAL EMPRESS FORM!',
    },
  },
  {
    id: 'summon', name: 'Momo Flutter', title: 'Magical Girl of Familiars', icon: '❀', style: 'buns',
    color: 0x5fe0a0, hair: 0xa8f0c8, outfit: 0xfff4e4, accent: 0x2fc080, hp: 95, speed: 1.05,
    main: { name: 'Petal Baton', desc: 'homing petal shots; your familiars swarm whatever you hit', kind: 'proj', rate: 0.28, dmg: 11, speed: 46, size: 0.17, knock: 1.2,
      homing: 1.6, life: 2.5, vis: 'petal', color: 0x8ff0c0, sfx: 'petal', pref: 16, verb: 'petal-pelted', fx: 'spark' },
    off: { name: 'Call the Flock', cd: 9, desc: 'summon 2 extra familiars at once (up to 6)' },
    def: { name: 'Feather Guard', cd: 12, desc: 'your familiars huddle around you: a 20-point ward plus 20 per familiar, for 4s' },
    passive: { name: 'Flock Call', desc: 'a flying familiar joins you every 5s (up to 3) and fights by your side' },
    ult: { name: 'Phoenix Parade', desc: 'summon a giant Phoenix that rains fire for 12s, and refill your flock' },
    quotes: {
      kill: ['Good job, everyone! Treats later~', 'Never mess with my friends!', 'Peck peck peck!', 'Teamwork makes the dream work!', 'Shoo, shoo!'],
      death: ['Everyone... fly away... safely...', 'Who\'s going to feed them now...?', 'My little friends...!', 'Tweet... tweet...'],
      ult: 'Rise from the ashes! PHOENIX PARADE!',
      transform: 'All my friends, lend me your wings! SKY SANCTUARY FORM!',
    },
  },  {
    id: 'fire', name: 'Homura Blaze', title: 'Magical Girl of Fire', icon: '🔥', style: 'flame',
    color: 0xff6a2a, hair: 0xff4a1a, outfit: 0xc8202a, accent: 0xffb03a, hp: 105, speed: 1.0,
    main: { name: 'Blaze Ribbon', desc: 'a short-range stream of fire', kind: 'proj', rate: 0.09, dmg: 6, speed: 30, size: 0.26, knock: 0.6, spread: 0.05,
      life: 0.45, vis: 'fire', color: 0xff7a2a, sfx: 'flame', pref: 7, verb: 'roasted', fx: 'spark' },
    off: { name: 'Fireball', cd: 8, desc: 'a big fireball that leaves a burning patch on the ground' },
    def: { name: 'Blaze Jet', cd: 9, desc: 'rocket up and forward, blasting the ground you leave behind' },
    passive: { name: 'Kindling', desc: 'all your attacks set enemies ablaze (8 damage/s for 3s); every burn tick you deal heals you 2 HP' },
    ult: { name: 'Solar Flare', desc: 'erupt like the sun, blasting and igniting everyone within 14m and healing you 40' },
    quotes: {
      kill: ['Burn bright, burn out!', 'Too hot to handle?', 'Well done. Extra crispy~', 'Feel the heat!', 'You got roasted!'],
      death: ['My flame... flickers...', 'Doused... how embarrassing...', 'Just... smoke now...', 'I\'ll rekindle... I promise...'],
      ult: 'Shine on, little sun! SOLAR FLARE!',
      transform: 'Heart of the volcano, burst forth! CRIMSON PHOENIX FORM!',
    },
  },
  {
    id: 'ice', name: 'Yuki Frostbell', title: 'Magical Girl of Ice', icon: '❄', style: 'bob',
    color: 0x9fe0ff, hair: 0xe8f8ff, outfit: 0x3a7ad8, accent: 0xbff4ff, hp: 100, speed: 1.0,
    main: { name: 'Frost Shard', desc: 'fast, piercing-cold ice shards', kind: 'proj', rate: 0.22, dmg: 14, speed: 70, size: 0.15, knock: 1,
      life: 1.5, vis: 'shard', color: 0xbff4ff, sfx: 'ice', pref: 18, verb: 'shattered', fx: 'frost' },
    off: { name: 'Glacier Wall', cd: 10, desc: 'raise a wall of ice where you aim (up to 12m away) for 6s' },
    def: { name: 'Ice Skates', cd: 9, desc: '+45% speed and immunity to slows for 3.5s' },
    passive: { name: 'Frostbite', desc: 'shard hits stack Chill (8% slow each); at 5 stacks the target freezes solid for 1.2s' },
    ult: { name: 'Absolute Zero', desc: 'freeze every enemy within 18m solid for 2.5s and deal 40 damage' },
    quotes: {
      kill: ['Chill out~', 'Stay frozen, okay?', 'Ice to meet you. Bye!', 'Cold as ice, sweet as snow!', 'You\'re on thin ice. Were.'],
      death: ['I\'m... melting...?!', 'Too... warm...', 'Snowflakes... fall...', 'Brr... not like this...'],
      ult: 'Still, silent snow... ABSOLUTE ZERO!',
      transform: 'Winter\'s crown, rest upon me! SNOW EMPRESS FORM!',
    },
  },
  {
    id: 'idol', name: 'Kanon Melody', title: 'Magical Girl of Song', icon: '♪', style: 'idol',
    color: 0xff70e0, hair: 0x5ad0ff, outfit: 0xffffff, accent: 0xff3ac8, hp: 95, speed: 1.05,
    main: { name: 'Sound Wave', desc: 'piercing musical notes', kind: 'proj', rate: 0.28, dmg: 17, speed: 40, size: 0.35, knock: 1.5, pierce: true,
      life: 0.9, vis: 'note', color: 0xff8ae8, sfx: 'note', pref: 14, verb: 'serenaded', fx: 'spark' },
    off: { name: 'Song Swap', cd: 1.5, desc: 'switch your song: Courage (you and allies within 12m deal +20% damage) or Healing (+6 HP/s)', descDM: 'switch your song: Courage (+20% damage) or Healing (+6 HP/s)' },
    def: { name: 'Bass Drop', cd: 9, desc: 'a booming shockwave that blasts away everyone within 7m' },
    passive: { name: 'Crescendo', desc: 'hitting the same target again and again stacks +6% damage, up to +36%' },
    ult: { name: 'Live Concert', desc: 'for 8s your song reaches 24m and is twice as strong, and every beat hurts enemies in range' },
    quotes: {
      kill: ['Thank you, thank you~!', 'That\'s a wrap!', 'Encore? Nope!', 'You just got upstaged!', 'Hit the high note!'],
      death: ['My voice... is gone...', 'The show... must go on...', 'Off-key... ugh...', 'Curtain... call...'],
      ult: 'Everybody, sing with me! LIVE CONCERT!',
      transform: 'Spotlight, find me! SUPERSTAR DIVA FORM!',
    },
  },
  {
    id: 'sweets', name: 'Mochi Sugarpop', title: 'Magical Girl of Sweets', icon: '🍬', style: 'drills',
    color: 0xf8a0ff, hair: 0xffd0e8, outfit: 0x8ad8ff, accent: 0xff5f9a, hp: 105, speed: 1.0,
    main: { name: 'Gumball Popper', desc: 'bouncy gumballs that arc and ricochet twice', kind: 'proj', rate: 0.3, dmg: 18, speed: 36, size: 0.2, splash: 6, radius: 1.4, knock: 2,
      grav: 0.55, lift: 0.06, bounces: 2, life: 2.6, vis: 'gumball', color: 0xff8ac0, sfx: 'gumball', pref: 13, verb: 'gumballed', fx: 'candyPop' },
    off: { name: 'Caramel Trap', cd: 8, desc: 'lob a caramel glob that leaves a sticky puddle: enemies slowed 60% and can\'t jump' },
    def: { name: 'Sugar Rush', cd: 11, desc: 'eat a candy: heal 35 over 2s and run 30% faster for 4s' },
    passive: { name: 'Sweet Tooth', desc: 'enemies you defeat drop a candy; grabbing one heals 15 HP and gives a burst of speed' },
    ult: { name: 'Cake Avalanche', desc: 'giant cakes crash down where you aim' },
    quotes: {
      kill: ['Sweet dreams~', 'That was a piece of cake!', 'Sugar-coated victory!', 'You\'re toast. With jam!', 'Nom nom, next!'],
      death: ['My... dessert...', 'Not... sweet... at all...', 'Sugar... crash...', 'Save me a cupcake...'],
      ult: 'Let them eat cake! CAKE AVALANCHE!',
      transform: 'Sprinkles, frosting, everything nice! PÂTISSIÈRE QUEEN FORM!',
    },
  },
  {
    id: 'wind', name: 'Sora Galewind', title: 'Magical Girl of Wind', icon: '≋', style: 'wind',
    color: 0xb8f060, hair: 0xd8ff9a, outfit: 0xffffff, accent: 0x60c040, hp: 95, speed: 1.1,
    main: { name: 'Wind Blade', desc: 'piercing crescent blades of wind', kind: 'proj', rate: 0.28, dmg: 18, speed: 45, size: 0.55, knock: 3, pierce: true,
      life: 0.5, vis: 'crescent', color: 0xd8ffb0, sfx: 'wind', pref: 10, verb: 'blown away', fx: 'spark' },
    off: { name: 'Tornado', cd: 9, desc: 'send a tornado forward that lifts, spins and shreds anyone it catches' },
    def: { name: 'Gust Dash', cd: 5, desc: 'a burst of wind flings you in your movement direction and refreshes your double jump' },
    passive: { name: 'Tailwind', desc: 'double jump in midair, and hold jump to glide' },
    ult: { name: 'Hurricane', desc: 'for 6s you can fly (hold jump to rise) inside a hurricane that lifts and shreds enemies within 8m' },
    quotes: {
      kill: ['Gone with the wind~', 'Blown away!', 'Breezy!', 'Whoosh! Bye-bye!', 'You\'re a feather in the wind!'],
      death: ['The wind... stopped...', 'Grounded... ugh...', 'Just a... breeze...', 'Carry me... home...'],
      ult: 'Skies, howl for me! HURRICANE!',
      transform: 'Seven winds, lift me high! SKY SOVEREIGN FORM!',
    },
  },
  {
    id: 'flower', name: 'Hana Blossom', title: 'Magical Girl of Flowers', icon: '✿', style: 'flower',
    color: 0x8ad86a, hair: 0xffb8d0, outfit: 0xffffff, accent: 0x5ab04a, hp: 100, speed: 1.0,
    main: { name: 'Seed Burst', desc: 'arcing seeds that burst into a spray of petals', kind: 'proj', rate: 0.42, dmg: 20, speed: 34, size: 0.24, splash: 10, radius: 1.8, knock: 2,
      grav: 0.6, lift: 0.08, life: 2.6, vis: 'petal', color: 0xff9ac8, sfx: 'petal', pref: 13, verb: 'pollinated', fx: 'petalPop' },
    off: { name: 'Thorn Bind', cd: 8, desc: 'brambles erupt where you aim: 25 damage and enemies rooted for 2.5s' },
    def: { name: 'Blooming Garden', cd: 14, desc: 'plant a garden at your feet that heals you and your allies 12 HP/s for 5s', descDM: 'plant a garden at your feet that heals you 12 HP/s for 5s' },
    passive: { name: 'Photosynthesis', desc: 'regenerate 3 HP/s after 3s without taking damage' },
    ult: { name: 'Eternal Spring', desc: 'a colossal bloom: allies within 20m heal 60, enemies within 14m are rooted and take 45', descDM: 'a colossal bloom: you heal 60, enemies within 14m are rooted and take 45' },
    quotes: {
      kill: ['Back to the soil with you~', 'Nipped in the bud!', 'Pushing up daisies!', 'You wilted so fast!', 'Bloom where you\'re planted... oh wait.'],
      death: ['My petals... are falling...', 'Water me... please...', 'Wilting...', 'Spring... will come again...'],
      ult: 'Bloom, bloom, BLOOM! ETERNAL SPRING!',
      transform: 'A thousand flowers, open for me! FLORAL EMPRESS FORM!',
    },
  },
  {
    id: 'moon', name: 'Usagi Moonhop', title: 'Magical Girl of the Moon', icon: '☾', style: 'bunny',
    color: 0xffe27a, hair: 0xfff6e0, outfit: 0x2a3a7a, accent: 0xffc83a, hp: 125, speed: 1.05,
    main: { name: 'Mochi Mallet', desc: 'a big moon-mallet swing that sends enemies flying', kind: 'melee', rate: 0.55, dmg: 36, range: 3.3, arc: 0.15, knock: 6, color: 0xfff0b0, sfx: 'hit', pref: 2, verb: 'bonked' },
    off: { name: 'Moon Pound', cd: 7, desc: 'leap high, then slam down for a 45-damage shockwave where you land' },
    def: { name: 'Lunar Hop', cd: 6, desc: 'a huge bunny hop forward, and run 30% faster for 2s' },
    passive: { name: 'Low Gravity', desc: 'jump higher and fall gently, like on the moon' },
    ult: { name: 'Full Moon Crash', desc: 'drop a giant moon where you aim for 120 damage' },
    quotes: {
      kill: ['Bonk! Sweet dreams on the moon~', 'Hop along now!', 'Mochi pounded!', 'To the moon with you!', 'That\'s one small step... for you, a giant fall!'],
      death: ['My ears... are drooping...', 'Moon... take me home...', 'Not my mochi...', 'Bunny... down...'],
      ult: 'In the name of the moon! FULL MOON CRASH!',
      transform: 'Moonlight, shine on me! LUNAR PRINCESS FORM!',
    },
  },
  {
    id: 'tarot', name: 'Kokoro Arcana', title: 'Magical Girl of Fortune', icon: '♠', style: 'arcana',
    color: 0x40d0c0, hair: 0x4a2a6a, outfit: 0x22223a, accent: 0xffd76a, hp: 95, speed: 1.0,
    main: { name: 'Fortune Cards', desc: 'razor-sharp tarot cards', kind: 'proj', rate: 0.22, dmg: 13, speed: 62, size: 0.18, knock: 1, life: 1.6, vis: 'card', color: 0xffd76a, sfx: 'starShot', pref: 15, verb: 'read the fortune of', fx: 'spark' },
    off: { name: 'Draw Fate', cd: 9, desc: 'draw a random card: the Sun (heal + damage), the Tower (explosion), the Star (homing stars), the Moon (vanish) or the Lovers (charm)' },
    def: { name: 'Card Shield', cd: 11, desc: 'a whirl of cards forms a 50-point ward for 4s' },
    passive: { name: 'Lady Luck', desc: 'every hit has a 15% chance to be a critical for double damage' },
    ult: { name: 'Wheel of Fortune', desc: 'for 6s a wheel of cards spins around you shredding nearby enemies, and every hit is a critical' },
    quotes: {
      kill: ['The cards foretold this~', 'Your fortune: bad luck!', 'Reversed!', 'I saw that coming. Literally.', 'Destiny says bye-bye!'],
      death: ['I didn\'t... see that one coming...', 'The Tower card... again...', 'Bad... luck...', 'Reshuffle... please...'],
      ult: 'Spin, spin, wheel of fate! WHEEL OF FORTUNE!',
      transform: 'Major Arcana, reveal my destiny! THE WORLD FORM!',
    },
  },
  {
    id: 'cat', name: 'Mimi Pawsome', title: 'Magical Girl of Cats', icon: '🐾', style: 'cat',
    color: 0xffa040, hair: 0xffc890, outfit: 0x3a3050, accent: 0xff6a9a, hp: 110, speed: 1.15,
    main: { name: 'Kitty Claws', desc: 'lightning-fast claw swipes', kind: 'melee', rate: 0.2, dmg: 15, range: 2.7, arc: 0.15, knock: 1.5, color: 0xffc890, sfx: 'slash', pref: 1.6, verb: 'scratched' },
    off: { name: 'Pounce', cd: 6, desc: 'leap where you aim and claw anyone you land on for 40' },
    def: { name: 'Nine Lives', cd: 16, desc: 'slip out of harm: untouchable for 1.2s and heal 30 HP' },
    passive: { name: 'Feline Grace', desc: '20% chance to dodge any projectile' },
    ult: { name: 'Catnip Frenzy', desc: 'for 6s: double attack speed, +40% move speed, and every swipe steals 6 HP' },
    quotes: {
      kill: ['Nya-ha! Got you~', 'Curiosity killed YOU!', 'Purr-fect!', 'Scratch that!', 'Cat\'s out of the bag!'],
      death: ['Nyaaa... one life down...', 'I landed... wrong...', 'Meow... ouch...', 'Not the tail!'],
      ult: 'Nyaaaa! CATNIP FRENZY!',
      transform: 'Nine lives, one destiny! NEKO EMPRESS FORM!',
    },
  },
  {
    id: 'dream', name: 'Yume Nemuri', title: 'Magical Girl of Dreams', icon: '☁', style: 'sleepy',
    color: 0x8a9aff, hair: 0xe8e0ff, outfit: 0x4a4a9a, accent: 0xffe08a, hp: 100, speed: 0.95,
    main: { name: 'Dream Bubbles', desc: 'drifting dream bubbles; three hits in a row put an enemy to sleep', kind: 'proj', rate: 0.38, dmg: 17, speed: 26, size: 0.34, splash: 6, radius: 1.6, knock: 1,
      homing: 0.6, life: 3, vis: 'bubble', color: 0xc8d0ff, sfx: 'bubble', pref: 14, verb: 'lulled', fx: 'dreamPop' },
    off: { name: 'Counting Sheep', cd: 8, desc: 'three bouncing dream-sheep that put whoever they hit to sleep' },
    def: { name: 'Dream Walk', cd: 10, desc: 'slip through a dream: untouchable and drift 9m in your movement direction' },
    passive: { name: 'Sweet Dreams', desc: '+50% damage to sleeping enemies (it wakes them up)' },
    ult: { name: 'Lullaby', desc: 'everyone within 18m falls asleep for 3.5s, and your allies heal 30', descDM: 'every enemy within 18m falls asleep for 3.5s, and you heal 30' },
    quotes: {
      kill: ['Nighty-night~', 'Sweet dreams forever...', 'Shh... sleep now...', 'Counting you out. One... sheep...', 'Zzz... oh, did I win?'],
      death: ['Five more... minutes...', 'Is this... a nightmare...?', 'Zzz... ugh...', 'I\'ll wake up... soon...'],
      ult: 'Hush now, everyone... LULLABY~',
      transform: 'From the land of dreams! DREAM WEAVER FORM!',
    },
  },
  {
    id: 'brawler', name: 'Rin Starfist', title: 'Magical Girl of Strength', icon: '✊', style: 'brawler',
    color: 0xff5a3a, hair: 0xff9a5a, outfit: 0x2a2a3a, accent: 0xffd23a, hp: 140, speed: 1.12,
    main: { name: 'Star Knuckles', desc: 'a flurry of left-right punches', kind: 'melee', twin: true, rate: 0.3, dmg: 18, range: 2.7, arc: 0.36, knock: 3, color: 0xffd23a, sfx: 'hit', pref: 1.6, verb: 'punched out' },
    off: { name: 'Rising Comet', cd: 7, desc: 'rocket forward fist-first, hitting everyone in your path for 35 and launching them' },
    def: { name: 'Iron Body', cd: 13, desc: 'for 3.5s take 55% less damage, shrug off slows and charms, and gain 3 Power' },
    passive: { name: 'Power Up', desc: 'every hit builds Power (max 10): +5% damage and +2% speed each; it fades if you stop fighting' },
    ult: { name: 'Limit Break', desc: 'for 8s: max Power that never fades, 40% faster punches, and every punch fires a shockwave' },
    quotes: {
      kill: ['One punch!', 'Hah! Stay down!', 'That\'s what training looks like!', 'Next challenger!', 'Feel the burn!'],
      death: ['Heh... you hit... harder than me...', 'I need... more training...', 'Ow, ow, OW!', 'Not... my... gains...'],
      ult: 'Past my limits! LIMIT BREAK!',
      transform: 'Muscles of the stars, ignite! SUPERNOVA FIST FORM!',
    },
  },
  {
    id: 'reaper', name: 'Ageha Kurocho', title: 'Magical Girl of Twilight Butterflies', icon: '🦋', style: 'reaper',
    color: 0x7a4aff, hair: 0x1e1630, outfit: 0x1a1426, accent: 0x9a7aff, hp: 120, speed: 1.06,
    main: { name: 'Twilight Scythe', desc: 'wide, heavy scythe sweeps', kind: 'melee', rate: 0.55, dmg: 31, range: 3.3, arc: 0.0, knock: 3, color: 0x9a7aff, sfx: 'slash', pref: 2.2, verb: 'reaped' },
    off: { name: 'Butterfly Reap', cd: 7, desc: 'spin your scythe in a full circle, hitting everyone within 4.5m for 35 and dragging them in' },
    def: { name: 'Chrysalis', cd: 12, desc: 'burst into butterflies: untouchable for 1s while you flutter 10m, then run faster' },
    ult: { name: 'Black Swallowtail', desc: 'for 7s a storm of dark butterflies swirls 7m around you, shredding enemies and healing you with every bite' },
    passive: { name: 'Soul Harvest', desc: 'scythe hits deal +50% damage to enemies below 35% health' },
    passive2: { name: 'Requiem Bloom', desc: 'every takedown releases butterflies that heal you 25 HP' },
    quotes: {
      kill: ['Flutter away, little soul~', 'The twilight takes you.', 'A butterfly\'s kiss... goodnight.', 'Harvested.', 'Rest now. It\'s dusk.'],
      death: ['My wings... torn...', 'Even butterflies... fall...', 'The night... is so cold...', 'Not yet... dawn...'],
      ult: 'Dance, my children of dusk! BLACK SWALLOWTAIL!',
      transform: 'From chrysalis to twilight! MIDNIGHT MONARCH FORM!',
    },
  },
  {
    id: 'laser', name: 'Kirara Photon', title: 'Magical Girl of Lasers', icon: '✦', style: 'visor',
    color: 0x3affd8, hair: 0x9affee, outfit: 0xffffff, accent: 0xff3ad8, hp: 100, speed: 1.0,
    main: { name: 'Photon Beam', desc: 'a continuous laser beam', kind: 'hitscan', rate: 0.08, dmg: 5, spread: 0.002, color: 0x3affd8, sfx: 'laser', pref: 20, verb: 'lasered', thick: 0.05 },
    off: { name: 'Focus Lance', cd: 8, desc: 'charge for a heartbeat, then fire a huge beam that pierces everyone in a line for 70' },
    def: { name: 'Refractor', cd: 12, desc: 'bend the light around you: a 45-point prism ward and a burst of speed' },
    ult: { name: 'Orbital Ray', desc: 'for 5s a giant beam from the sky follows your crosshair, searing everything it touches' },
    passive: { name: 'Heat Up', desc: 'keeping your beam on target builds heat: up to +30% damage' },
    passive2: { name: 'Lens Flare', desc: '+15% damage to enemies more than 25m away' },
    quotes: {
      kill: ['Pew pew~ Target eliminated!', 'Focused and finished!', 'Light speed beats your speed!', 'You\'ve been highlighted!', 'Zap, sizzle, done!'],
      death: ['My lenses... cracked...', 'Overheating... shutting... down...', 'Lights... out...', 'I didn\'t see that... coming...'],
      ult: 'Satellite online! ORBITAL RAY!',
      transform: 'Refract, reflect, radiate! PRISM QUEEN FORM!',
    },
  },
  {
    id: 'neko', name: 'Koharu Nyanbell', title: 'Magical Girl of Lucky Cats', icon: '🐱', style: 'neko',
    color: 0xff6a6a, hair: 0xfff4ea, outfit: 0xff4a5a, accent: 0xffd23a, hp: 100, speed: 1.05,
    main: { name: 'Yarn Blaster', desc: 'bouncing balls of magic yarn', kind: 'proj', rate: 0.42, dmg: 20, speed: 46, size: 0.26, knock: 2, bounces: 1, life: 2.2, vis: 'yarn', color: 0xff8ab0, sfx: 'gumball', pref: 15, verb: 'tangled up', fx: 'candyPop' },
    off: { name: 'Kitty Barrage', cd: 8, desc: 'four homing spirit-kittens pounce on whoever is in front of you' },
    def: { name: 'Cat Nap', cd: 13, desc: 'curl up for 2s: take 70% less damage and heal 40 HP' },
    ult: { name: 'Neko Stampede', desc: 'a stampede of giant ghost cats charges forward, trampling everything in a wide line' },
    passive: { name: 'Lucky Cat', desc: '12% of your shots are golden: triple damage and a shower of coins' },
    passive2: { name: 'Purr', desc: 'after 3s without being hit, regenerate 4 HP per second' },
    quotes: {
      kill: ['Nyan~ Lucky me!', 'Fortune favours the fluffy!', 'Meow you see me, meow you don\'t!', 'All tangled up~', 'Lucky paw strikes again!'],
      death: ['My luck... ran out... nya...', 'Bad omen... black cat...', 'Mrrrow...', 'Somebody... pet me...'],
      ult: 'Everycat, CHAAARGE! NEKO STAMPEDE!',
      transform: 'Lucky paw, beckon fortune! GOLDEN MANEKI FORM!',
    },
  },
  {
    id: 'android', name: 'MIRAI-07', title: 'the Android Magical Girl', icon: '🤖', style: 'android',
    color: 0x5ab8ff, hair: 0xc8e0ff, outfit: 0x2a3a5a, accent: 0x3affff, hp: 130, speed: 0.95,
    main: { name: 'Plasma Arm Cannon', desc: 'rapid plasma bolts', kind: 'proj', rate: 0.15, dmg: 13, speed: 72, size: 0.15, knock: 1.2, life: 1.6, vis: 'plasma', color: 0x5ad8ff, sfx: 'laser', pref: 16, verb: 'vaporized', fx: 'spark' },
    off: { name: 'Rocket Punch', cd: 8, desc: 'launch your fist as a homing rocket that explodes for heavy damage' },
    def: { name: 'Barrier Protocol', cd: 13, desc: 'project a 70-point energy barrier and purge every slow and charm' },
    ult: { name: 'Missile Swarm', desc: 'unleash twelve homing micro-missiles' },
    passive: { name: 'Self-Repair', desc: 'after 2.5s without being hit, repair 7 HP per second' },
    passive2: { name: 'Alloy Frame', desc: 'takes 12% less damage and is hard to knock around' },
    quotes: {
      kill: ['Target neutralized.', 'Threat level: zero. ♪', 'Error 404: opponent not found.', 'Calculated~', 'Executing victory pose.'],
      death: ['System... failure...', 'Rebooting... in... ten...', 'Heart.exe... has stopped...', 'Warning... warning...'],
      ult: 'All launchers armed! MISSILE SWARM!',
      transform: 'Limiter released. Install: MAGICAL CORE! OVERDRIVE FORM!',
    },
  },
  {
    id: 'popstar', name: 'Riri Spotlight', title: 'Magical Girl of the Stage', icon: '🎤', style: 'popstar',
    color: 0xffa83a, hair: 0xffe06a, outfit: 0x8a3aff, accent: 0xff3a8a, hp: 105, speed: 1.08,
    main: { name: 'Glowstick Toss', desc: 'pairs of spinning glowsticks', kind: 'proj', fan: 2, fanSpread: 0.06, rate: 0.4, dmg: 11, speed: 50, size: 0.25, knock: 1, life: 1.8, vis: 'glowstick', color: 0xffe06a, sfx: 'starShot', pref: 15, verb: 'starstruck', fx: 'spark' },
    off: { name: 'Spotlight', cd: 9, desc: 'a stage spotlight blazes where you aim for 4s, burning and slowing enemies caught in it' },
    def: { name: 'Idol Wink', cd: 11, desc: 'wink at the enemy in front of you: they\'re charmed for 1.2s, and you dance away faster' },
    ult: { name: 'Grand Finale', desc: 'for 5s fireworks burst on every enemy within 16m' },
    passive: { name: 'Fan Club', desc: 'every takedown wins a fan (up to 5, lost on defeat): +5% damage and +3% speed each' },
    passive2: { name: 'Dance Moves', desc: 'while moving, 12% chance to dodge any projectile' },
    quotes: {
      kill: ['Thank you, thank you~!', 'And THAT\'S how you steal the show!', 'Encore? Nope, you\'re done!', 'Sign this autograph: K.O.!', 'Spotlight\'s on ME!'],
      death: ['The show... must go on...', 'Booed... off the stage...', 'My fans... I\'m sorry...', 'Cue... the curtain...'],
      ult: 'Everyone, this is our last song! GRAND FINALE!',
      transform: 'Lights! Camera! Magic! SUPERSTAR FORM!',
    },
  },
  {
    id: 'sniper', name: 'Shion Farsight', title: 'Magical Girl of the Long Shot', icon: '🎯', style: 'sniper',
    color: 0x3a6aff, hair: 0x2a3a5a, outfit: 0x1e2a4a, accent: 0x7affc8, hp: 90, speed: 1.0,
    main: { name: 'Starlight Rifle', desc: 'slow, devastating rifle shots', kind: 'hitscan', rate: 1.1, dmg: 48, spread: 0, color: 0x7affc8, sfx: 'snipe', pref: 32, verb: 'sniped', thick: 0.04, beamLife: 0.3 },
    off: { name: 'Starscope', cd: 6, desc: 'aim down the scope for 4s: zoom in, and your shots deal +40% and pierce' },
    def: { name: 'Tactical Roll', cd: 9, desc: 'roll away, untouchable, leaving a star mine that roots and blasts whoever steps near it' },
    ult: { name: 'Lock On', desc: 'mark up to four enemies you can see, then fire a guaranteed shot at each for 80' },
    passive: { name: 'Headhunter', desc: 'headshots deal +60% damage' },
    passive2: { name: 'Long Shot', desc: '+1% damage for every metre beyond 15m (up to +35%)' },
    quotes: {
      kill: ['One shot.', 'Target down.', 'You were in my sights from the start.', 'Wind: none. Distance: perfect.', 'Didn\'t even see me, did you?'],
      death: ['Spotted...', 'Should have... relocated...', 'Scope... shattered...', 'Out-aimed...? Me...?'],
      ult: 'Targets acquired. LOCK ON!',
      transform: 'Every star is a scope! CONSTELLATION MARKSMAN FORM!',
    },
  },
  {
    id: 'assassin', name: 'Shinobu Kagerou', title: 'Magical Girl of Shadows', icon: '🌙', style: 'ninja',
    color: 0x6a5aaa, hair: 0x2a2440, outfit: 0x1a1a28, accent: 0xff4a8a, hp: 95, speed: 1.15,
    main: { name: 'Twin Kunai', desc: 'quick left-right kunai slashes', kind: 'melee', twin: true, rate: 0.24, dmg: 15, range: 2.4, arc: 0.3, knock: 1, color: 0xff4a8a, sfx: 'slash', pref: 1.6, verb: 'shadow-stabbed' },
    off: { name: 'Shadow Step', cd: 7, desc: 'teleport behind the enemy you\'re aiming at and strike for 40' },
    def: { name: 'Smoke Bomb', cd: 12, desc: 'vanish in a cloud of smoke: invisible and faster for 3.5s' },
    ult: { name: 'Thousand Cuts', desc: 'flash between up to six enemies within 20m, cutting each for 45' },
    passive: { name: 'Backstab', desc: 'hits from behind deal +60% damage' },
    passive2: { name: 'Shadow Cloak', desc: 'after 3.5s without attacking or being hit, you fade invisible until you strike' },
    quotes: {
      kill: ['...Too slow.', 'Nothing personal.', 'The shadows thank you.', 'You never saw me.', 'Silent. Swift. Done.'],
      death: ['Found... me...', 'The shadows... betrayed me...', 'Hmph... sloppy...', 'Smoke... clearing...'],
      ult: 'Blink and you\'ll miss it. THOUSAND CUTS.',
      transform: 'The moon hides; the blade remains. SHADOW MOON FORM!',
    },
  },
  {
    id: 'fairy', name: 'Fiora Glimmerwing', title: 'Magical Girl of Fairies', icon: '🧚', style: 'fairy',
    color: 0x7affa0, hair: 0xb8ffe0, outfit: 0xffe0f8, accent: 0x6ad8ff, hp: 95, speed: 1.05,
    main: { name: 'Pixie Bolts', desc: 'twinkling homing pixie bolts', kind: 'proj', rate: 0.24, dmg: 11, speed: 42, size: 0.15, homing: 2, knock: 0.6, life: 2.4, vis: 'pixie', color: 0xb8ffe0, sfx: 'chirp', pref: 16, verb: 'pixie-dusted', fx: 'spark' },
    off: { name: 'Fairy Ring', cd: 9, desc: 'a ring of toadstools bursts where you aim: enemies inside take 30 and are flung into the air' },
    def: { name: 'Pixie Dust', cd: 11, desc: 'sprinkle fairy dust: heal 25 HP, float, and run faster for 3s (nearby allies heal too)', descDM: 'sprinkle fairy dust: heal 25 HP, float, and run faster for 3s' },
    ult: { name: 'Fairy Court', desc: 'six more fairies join your court for 10s, and every fairy fires twice as fast' },
    passive: { name: 'Fairy Friends', desc: 'three fairies flutter around you, zapping whatever you fight' },
    passive2: { name: 'Light as a Feather', desc: 'you drift gently down instead of falling' },
    quotes: {
      kill: ['Sprinkle, sprinkle, gone~', 'The fairies say bye-bye!', 'Pixie-perfect!', 'Away with the fairies!', 'Tee-hee~ Bonk!'],
      death: ['My wings... got wet...', 'The fairies... flew off...', 'Do you... believe in... me...?', 'Twinkle... out...'],
      ult: 'All rise for the court! FAIRY COURT!',
      transform: 'Queen of the hollow hills! TITANIA FORM!',
    },
  },
  {
    id: 'terra', name: 'Iwa Tsuchimiya', title: 'Magical Girl of the Earth', icon: '🪨', style: 'terra',
    color: 0xc88a4a, hair: 0x6a4a2a, outfit: 0x5a7a3a, accent: 0xffd27a, hp: 125, speed: 0.95,
    main: { name: 'Stone Shot', desc: 'heavy, arcing stones that shatter on impact', kind: 'proj', rate: 0.6, dmg: 22, speed: 44, size: 0.3, splash: 10, radius: 2, knock: 4, grav: 0.45, lift: 0.05, life: 2.2, vis: 'rock', color: 0xb08a5a, sfx: 'crumble', pref: 14, verb: 'stoned', fx: 'dust' },
    off: { name: 'Earthen Spike', cd: 8, desc: 'a line of stone spikes erupts in front of you, hitting for 32 and tossing enemies up' },
    def: { name: 'Stone Skin', cd: 13, desc: 'turn to living rock for 3s: take 55% less damage, plus a 30-point stone ward' },
    ult: { name: 'Earthquake', desc: 'three tremors shake everything within 14m: 28 damage each, slowing and throwing enemies' },
    passive: { name: 'Bedrock', desc: 'takes 12% less damage while standing on solid ground' },
    passive2: { name: 'Aftershock', desc: 'every 4th stone hit lands as a boulder for double damage' },
    quotes: {
      kill: ['Grounded. Permanently.', 'Rock beats you!', 'Solid work, if I say so myself.', 'Back to the dirt with you~', 'Unshakeable!'],
      death: ['The earth... cracks...', 'Just... a pebble now...', 'Crumbling...', 'I\'ll... erode... slowly...'],
      ult: 'Mother Earth, wake up! EARTHQUAKE!',
      transform: 'Mountains, lend me your strength! GAIA COLOSSUS FORM!',
    },
  },
  {
    id: 'paper', name: 'Shiori Origami', title: 'Magical Girl of Paper', icon: '🕊', style: 'origami',
    color: 0xff8a8a, hair: 0x2a2a3a, outfit: 0xfff4f0, accent: 0xff4a6a, hp: 95, speed: 1.08,
    main: { name: 'Paper Shuriken', desc: 'fast spinning paper stars that ricochet once', kind: 'proj', rate: 0.22, dmg: 12, speed: 62, size: 0.22, knock: 1, bounces: 1, life: 1.4, vis: 'shuriken', color: 0xfff4f0, sfx: 'wind', pref: 16, verb: 'paper-cut', fx: 'spark' },
    off: { name: 'Crane Flock', cd: 9, desc: 'release six homing paper cranes' },
    def: { name: 'Paper Decoy', cd: 12, desc: 'leave a paper double behind and slip away: invisible and faster for 2s' },
    ult: { name: 'Thousand Cranes', desc: 'for 6s, paper cranes rain down on every enemy within 30m' },
    passive: { name: 'Paper Cut', desc: 'shuriken hits make the target bleed: 3 damage every 0.5s for 1.5s' },
    passive2: { name: 'Folded Away', desc: '12% chance to fold out of the way of anything that isn\'t a projectile' },
    quotes: {
      kill: ['Folded and filed~', 'Paper beats everything, actually.', 'A thousand cuts!', 'Crumpled!', 'Neatly creased.'],
      death: ['Torn... in two...', 'Soggy... ugh...', 'Just... scrap paper...', 'Fold me... a crane... for luck...'],
      ult: 'A thousand wishes, take flight! THOUSAND CRANES!',
      transform: 'Fold, crease, transform! ORIGAMI EMPRESS FORM!',
    },
  },
  {
    id: 'gravity', name: 'Ruri Graviel', title: 'Magical Girl of Gravity', icon: '🪐', style: 'gravity',
    color: 0x6a5aff, hair: 0x2a2a6a, outfit: 0x1a1a3a, accent: 0xc8b8ff, hp: 105, speed: 1.0,
    main: { name: 'Graviton Orb', desc: 'slow, piercing orbs that weigh down whatever they pass through', kind: 'proj', rate: 0.5, dmg: 17, speed: 30, size: 0.35, pierce: true, knock: 0.5, life: 1.6, vis: 'graviton', color: 0xa89aff, sfx: 'prism', pref: 14, verb: 'crushed', fx: 'darkPop' },
    off: { name: 'Gravity Well', cd: 10, desc: 'open a gravity well where you aim: it drags enemies in for 1.5s, then collapses for 40' },
    def: { name: 'Zero-G', cd: 11, desc: 'shed your weight: leap high, drift down slowly and move faster for 3s' },
    ult: { name: 'Gravity Crush', desc: 'multiply gravity on every enemy within 18m: they\'re slammed down for 50 and pinned for 1.5s' },
    passive: { name: 'Heavy Hitter', desc: '+20% damage to slowed or pinned enemies' },
    passive2: { name: 'Orbital Debris', desc: 'a chunk of rock orbits you and blocks one projectile every 6s' },
    quotes: {
      kill: ['What goes up...', 'Feeling heavy?', 'Pulled under.', 'Down you go~', 'Gravity always wins.'],
      death: ['Weightless... at last...', 'Falling... forever...', 'My orbit... decays...', 'Pulled... apart...'],
      ult: 'Kneel before the weight of the cosmos! GRAVITY CRUSH!',
      transform: 'Event horizon, open! SINGULARITY QUEEN FORM!',
    },
  },
  {
    id: 'nurse', name: 'Iyashi Hakui', title: 'Magical Girl of Medicine', icon: '💉', style: 'nurse',
    color: 0xff8ac8, hair: 0xffc8e0, outfit: 0xffffff, accent: 0xff3a6a, hp: 100, speed: 1.04,
    main: { name: 'Syringe Darts', desc: 'quick, precise syringe darts', kind: 'proj', rate: 0.18, dmg: 12, speed: 80, size: 0.13, knock: 0.5, life: 1.2, vis: 'syringe', color: 0xff8ac8, sfx: 'starShot', pref: 17, verb: 'injected', fx: 'spark' },
    off: { name: 'Remedy Vial', cd: 8, desc: 'lob a vial that bursts for 26, poisoning enemies and healing allies within 5m for 30', descDM: 'lob a vial that bursts for 26 and poisons enemies in a 4m cloud' },
    def: { name: 'Adrenaline Shot', cd: 11, desc: 'heal 35, cure burns, slows and poison, and run faster for 3s' },
    ult: { name: 'Emergency Ward', desc: 'for 6s a healing field 10m wide heals you and your allies 12 HP/s and stings enemies inside', descDM: 'for 6s a field 10m wide heals you 12 HP/s and stings enemies inside' },
    passive: { name: 'Triage', desc: 'every dart that hits heals you 2 HP' },
    passive2: { name: 'Second Opinion', desc: 'once every 25s, dropping below 35% health instantly heals you 35' },
    quotes: {
      kill: ['Doctor\'s orders: lie down!', 'Bedrest. Permanent bedrest.', 'This won\'t hurt a bit~ Okay, it did.', 'Prescription: defeat!', 'Next patient, please!'],
      death: ['Physician... heal thyself...', 'I need... a nurse...', 'Code... pink...', 'My vitals... are dropping...'],
      ult: 'Everybody stay calm! EMERGENCY WARD!',
      transform: 'Heal, mend, restore! ANGEL OF MERCY FORM!',
    },
  },
  {
    id: 'dragon', name: 'Ryuko Embermaw', title: 'Magical Girl of Dragons', icon: '🐉', style: 'dragon',
    color: 0xff4a3a, hair: 0xc8202a, outfit: 0x3a1a1a, accent: 0xffc83a, hp: 120, speed: 1.0,
    main: { name: 'Dragonfire Bolt', desc: 'blazing bolts of dragonfire that burst on impact', kind: 'proj', rate: 0.5, dmg: 21, speed: 44, size: 0.3, splash: 9, radius: 2.2, knock: 3, life: 1.6, vis: 'dragonfire', color: 0xff6a2a, sfx: 'flame', pref: 15, verb: 'scorched', fx: 'fireBoom' },
    off: { name: 'Wing Rush', cd: 8, desc: 'beat your wings and rush forward, hitting everyone you pass for 30' },
    def: { name: 'Dragon Scales', cd: 12, desc: 'harden your scales: a 50-point ward, and burns and slows can\'t touch you for 4s' },
    ult: { name: 'Dragon\'s Roar', desc: 'a spectral dragon dives along your aim, scorching a long line of ground for 55 and setting it ablaze' },
    passive: { name: 'Dragon Heart', desc: 'below 50% health, deal 20% more damage' },
    passive2: { name: 'Hoard', desc: 'each takedown adds +2% damage, up to +10% (lost on defeat)' },
    quotes: {
      kill: ['Bow before the dragon!', 'Mine. Like everything else.', 'Scorched earth~', 'Rawr! Means "goodbye"!', 'Add it to the hoard!'],
      death: ['My flame... goes out...', 'A dragon... slain...?', 'Guard... my hoard...', 'Not... the tail...'],
      ult: 'Ancient one, descend! DRAGON\'S ROAR!',
      transform: 'Blood of the wyrm, awaken! ELDER DRAGON FORM!',
    },
  },
  {
    id: 'blizzard', name: 'Fubuki Shirayuki', title: 'Magical Girl of the Blizzard', icon: '🌨', style: 'blizzard',
    color: 0xd8f0ff, hair: 0xf4faff, outfit: 0x5a8ac8, accent: 0x9ad8ff, hp: 105, speed: 1.0,
    main: { name: 'Snow Squall', desc: 'a short-range gust of stinging snow that chills whatever it touches', kind: 'proj', rate: 0.1, dmg: 6, speed: 34, size: 0.3, knock: 0.8, spread: 0.07, life: 0.5, vis: 'snow', color: 0xf4faff, sfx: 'wind', pref: 8, verb: 'snowed under', fx: 'frost' },
    off: { name: 'Whiteout', cd: 10, desc: 'a raging snowstorm swirls where you aim for 5s, battering and slowing everyone inside' },
    def: { name: 'Snowdrift', cd: 12, desc: 'bury yourself in a snowdrift: a 45-point ward and 30 HP over 2s' },
    ult: { name: 'Great Blizzard', desc: 'for 8s a blizzard rages 15m around you: enemies inside take steady damage and slow to a crawl, and you move faster' },
    passive: { name: 'Windchill', desc: '+25% damage to slowed enemies, and your snow slows' },
    passive2: { name: 'Snowbound', desc: 'immune to slows and chill' },
    quotes: {
      kill: ['Snowed in~', 'Another snow angel!', 'Buried in the drifts.', 'The storm takes you.', 'Shh... let it snow.'],
      death: ['The storm... calms...', 'Just... a flurry...', 'Melting... away...', 'Spring... came too soon...'],
      ult: 'Winds of the north, howl! GREAT BLIZZARD!',
      transform: 'Whiteout, crown me! QUEEN OF THE TUNDRA FORM!',
    },
  },
  {
    id: 'gem', name: 'Kohaku Facet', title: 'Magical Girl of Gemstones', icon: '💎', style: 'gem',
    color: 0xff5ac8, hair: 0xffd27a, outfit: 0x3a2a6a, accent: 0x5affe0, hp: 110, speed: 1.0,
    main: { name: 'Gem Shards', desc: 'sparkling faceted gems that sometimes hit brilliantly', kind: 'proj', rate: 0.3, dmg: 14, speed: 66, size: 0.2, knock: 1, life: 1.4, vis: 'gem', color: 0xff5ac8, sfx: 'ice', pref: 17, verb: 'cut', fx: 'spark' },
    off: { name: 'Crystal Prison', cd: 10, desc: 'encase the enemy you aim at in crystal: frozen solid for 1.6s and 25 damage when it shatters' },
    def: { name: 'Diamond Skin', cd: 13, desc: 'harden into diamond: a 70-point ward for 4s' },
    ult: { name: 'Crystal Garden', desc: 'raise five crystal spires around you that fire gem bolts at enemies for 8s' },
    passive: { name: 'Brilliance', desc: '15% of your shots sparkle for double damage' },
    passive2: { name: 'Hardness Ten', desc: 'takes 12% less damage from melee and explosions' },
    quotes: {
      kill: ['Cut, clarity, carat, done!', 'Flawless!', 'You just got polished off~', 'A diamond is forever. You aren\'t.', 'Shiny!'],
      death: ['Cracked... and chipped...', 'Just... costume jewellery...', 'My sparkle... dims...', 'Shattered...'],
      ult: 'Bloom, my precious garden! CRYSTAL GARDEN!',
      transform: 'Facet by facet, shine! PRISMATIC EMPRESS FORM!',
    },
  },
  {
    id: 'paint', name: 'Iro Palette', title: 'Magical Girl of Art', icon: '🎨', style: 'painter',
    color: 0xff7a3a, hair: 0x3a8aff, outfit: 0xfff4e0, accent: 0xff3a8a, hp: 100, speed: 1.05,
    main: { name: 'Paint Splat', desc: 'blobs of magic paint that cycle red, blue and yellow', kind: 'proj', rate: 0.34, dmg: 15, speed: 46, size: 0.26, splash: 5, radius: 1.4, knock: 1.5, life: 1.6, vis: 'paint', color: 0xff3a3a, paintCycle: true, sfx: 'bubble', pref: 15, verb: 'painted over', fx: 'paint' },
    off: { name: 'Splash Zone', cd: 9, desc: 'hurl a bucket of paint: 30 damage, and the puddle slows enemies (and speeds up allies) for 5s' },
    def: { name: 'Brush Dash', cd: 8, desc: 'dash forward on a stroke of paint, leaving a slowing trail behind you' },
    ult: { name: 'Masterpiece', desc: 'one enormous rainbow brushstroke along your aim: 60 damage to everything it covers' },
    passive: { name: 'Colour Theory', desc: 'red paint burns, blue paint slows, yellow paint hits 30% harder' },
    passive2: { name: 'Inspiration', desc: 'every 5th hit refreshes Brush Dash' },
    quotes: {
      kill: ['A work of art!', 'Painted out of the picture~', 'That\'s a wrap... in canvas!', 'Abstract! Very abstract!', 'Signed, sealed, splattered!'],
      death: ['My palette... ran dry...', 'Unfinished... work...', 'Just... a smudge...', 'Wash me... out...'],
      ult: 'The world is my canvas! MASTERPIECE!',
      transform: 'Every colour at once! RAINBOW MUSE FORM!',
    },
  },
  {
    id: 'science', name: 'Rika Beakerwell', title: 'Magical Girl of Science', icon: '⚗', style: 'science',
    color: 0x5aff8a, hair: 0x6a3a2a, outfit: 0xffffff, accent: 0x5ad8ff, hp: 100, speed: 1.0,
    main: { name: 'Reaction Bolts', desc: 'catalyst bolts that make enemies unstable', kind: 'proj', rate: 0.22, dmg: 14, speed: 58, size: 0.18, knock: 0.8, life: 1.4, vis: 'atom', color: 0x5aff8a, sfx: 'zap', pref: 16, verb: 'catalysed', fx: 'spark' },
    off: { name: 'Experiment', cd: 8, desc: 'lob a bubbling flask with a random result: explosive, cryogenic or gravitic' },
    def: { name: 'Quantum Leap', cd: 10, desc: 'teleport 12m in the direction you\'re moving' },
    ult: { name: 'Chain Reaction', desc: 'every catalysed enemy within 30m detonates, harder the more catalyst they carry' },
    passive: { name: 'Catalyst', desc: 'your bolts stack catalyst on enemies (up to 5): each stack makes them take 5% more from you' },
    passive2: { name: 'Lab Coat', desc: 'takes 15% less damage from explosions' },
    quotes: {
      kill: ['Hypothesis confirmed!', 'For science~!', 'Results: you lose.', 'That reaction was exothermic!', 'Peer reviewed and rejected!'],
      death: ['The experiment... failed...', 'Back to... the drawing board...', 'Error... in my... calculations...', 'Not... reproducible...'],
      ult: 'Stand back, it\'s about to get exothermic! CHAIN REACTION!',
      transform: 'Theory, meet practice! GRAND ALCHEMIST FORM!',
    },
  },
  {
    id: 'spear', name: 'Mitsuki Yarizaki', title: 'Magical Girl of the Spear', icon: '🔱', style: 'lancer',
    color: 0x3a8aff, hair: 0x1a2a4a, outfit: 0xe8eef8, accent: 0xffd76a, hp: 125, speed: 1.02,
    main: { name: 'Starlance', desc: 'long-reaching spear thrusts', kind: 'melee', rate: 0.55, dmg: 28, range: 4.3, arc: 0.5, knock: 4, color: 0x9ad0ff, sfx: 'slash', pref: 3.4, verb: 'skewered' },
    off: { name: 'Javelin', cd: 7, desc: 'hurl a spear of light that pierces everyone in a line for 45' },
    def: { name: 'Pole Vault', cd: 9, desc: 'vault high into the air in your movement direction' },
    ult: { name: 'Hundred Spears', desc: 'spears of light rain down in a wide cone in front of you' },
    passive: { name: 'Reach', desc: '+25% damage to enemies at the tip of your spear (over 2.5m away)' },
    passive2: { name: 'Phalanx', desc: 'takes 15% less damage from enemies in front of you' },
    quotes: {
      kill: ['Skewered!', 'Out of reach? Not for me.', 'Point made~', 'Long arms of justice!', 'Pinned!'],
      death: ['My spear... snapped...', 'Too... close...', 'The line... breaks...', 'Hold... the... line...'],
      ult: 'Heaven\'s armoury, open! HUNDRED SPEARS!',
      transform: 'Lance of the morning star! VALKYRIE FORM!',
    },
  },
  {
    id: 'duelist', name: 'Reina Fleuret', title: 'Magical Girl of the Duel', icon: '🤺', style: 'duelist',
    color: 0xff3a5a, hair: 0xffe8a0, outfit: 0x1a1a3a, accent: 0xffffff, hp: 105, speed: 1.1,
    main: { name: 'Rapier', desc: 'quick, precise rapier thrusts', kind: 'melee', rate: 0.3, dmg: 14, range: 3.0, arc: 0.7, knock: 1.5, color: 0xffffff, sfx: 'slash', pref: 2.4, verb: 'run through' },
    off: { name: 'Flèche', cd: 6, desc: 'lunge forward up to 9m and run the first enemy through for 35' },
    def: { name: 'Riposte', cd: 9, desc: 'for 0.9s, block every hit and strike back at the attacker for 30' },
    ult: { name: 'Duel to the End', desc: 'challenge the enemy you aim at: for 8s you deal them +50% damage and heal for every hit' },
    passive: { name: 'Precision', desc: 'your first hit on an enemy every 3s is a critical: double damage' },
    passive2: { name: 'Panache', desc: 'every takedown resets Flèche' },
    quotes: {
      kill: ['Touché!', 'En garde... oh, too late.', 'A gentlewoman always wins with style.', 'Point, set, match!', 'Adieu~'],
      death: ['A worthy... opponent...', 'I yield...', 'My guard... slipped...', 'Pardon... me...'],
      ult: 'I challenge you! DUEL TO THE END!',
      transform: 'Steel and roses! CHAMPION OF THE ROSE FORM!',
    },
  },
  {
    id: 'star', name: 'Hoshimi Twinkle', title: 'Magical Girl of Wishing Stars', icon: '🌟', style: 'starry',
    color: 0xffe05a, hair: 0xff9ad8, outfit: 0x2a2a7a, accent: 0xffe05a, hp: 100, speed: 1.04,
    main: { name: 'Wishing Stars', desc: 'rapid twinkling stars that home in a little', kind: 'proj', rate: 0.2, dmg: 8, speed: 52, size: 0.22, knock: 0.5, homing: 0.8, life: 1.6, vis: 'twinkle', color: 0xffe05a, sfx: 'starShot', pref: 16, verb: 'starstruck', fx: 'stardust' },
    off: { name: 'Shooting Star', cd: 8, desc: 'a falling star that ricochets between up to five enemies for 30 each' },
    def: { name: 'Wish Upon a Star', cd: 12, desc: 'make a wish: heal 30 and gain a 20-point star ward' },
    ult: { name: 'Starry Night', desc: 'for 6s, constellations draw themselves over every enemy within 25m' },
    passive: { name: 'Constellation', desc: 'every hit adds a star to the target; at 4 stars the constellation bursts for 18' },
    passive2: { name: 'Lucky Star', desc: 'hits have a 10% chance to shave 1s off your cooldowns' },
    quotes: {
      kill: ['Make a wish~!', 'Twinkle, twinkle, you\'re done!', 'Written in the stars!', 'Starstruck!', 'Shine on!'],
      death: ['My wish... didn\'t... come true...', 'Falling... star...', 'The sky... goes dark...', 'Just... stardust...'],
      ult: 'Every star in the sky, shine for me! STARRY NIGHT!',
      transform: 'Wish upon me! MILKY WAY PRINCESS FORM!',
    },
  },
  {
    id: 'blades', name: 'Tsurugi Kagerou', title: 'Magical Girl of a Thousand Blades', icon: '🗡', style: 'blades',
    color: 0xb89aff, hair: 0xd8d0f0, outfit: 0x2a2244, accent: 0xb89aff, hp: 100, speed: 1.02,
    main: { name: 'Phantom Blades', desc: 'illusion swords flash out of little portals behind you and fly at your aim', kind: 'proj', rate: 0.24, dmg: 11, speed: 64, size: 0.22, knock: 1, life: 1.3, vis: 'phantom', color: 0xb89aff, sfx: 'slash', pref: 17, verb: 'cut down', fx: 'spark', portal: true },
    off: { name: 'Blade Volley', cd: 8, desc: 'eight portals open behind you and fire a volley of swords at your target' },
    def: { name: 'Mirage Veil', cd: 11, desc: 'fade into an illusion: invisible for 2s with a 35-point ward' },
    ult: { name: 'Armoury of Illusions', desc: 'for 5s a wall of portals opens behind you and rains endless swords on every enemy in front of you' },
    passive: { name: 'Blade Hoard', desc: 'every 4th shot fires two extra swords' },
    passive2: { name: 'Illusory Body', desc: '15% of projectiles pass straight through you' },
    quotes: {
      kill: ['Not one of my blades is real. You still lost.', 'Pick a sword, any sword~', 'A thousand cuts!', 'Did you see that coming? No? Thought not.', 'Sheathed.'],
      death: ['Just... an illusion...', 'My blades... fade...', 'The mirage... breaks...', 'Out of... swords...'],
      ult: 'Every blade I\'ve ever dreamed of, come forth! ARMOURY OF ILLUSIONS!',
      transform: 'Steel made of dreams! PHANTOM SWORD SAINT FORM!',
    },
  },
  {
    id: 'rainbow', name: 'Nanami Nijiiro', title: 'Magical Girl of the Rainbow', icon: '🌈', style: 'rainbow',
    color: 0xff5a8a, hair: 0xfff0f8, outfit: 0x5ac8ff, accent: 0xffd23a, hp: 100, speed: 1.05,
    main: { name: 'Spectrum Shot', desc: 'quick bolts that cycle through all seven colours of the rainbow', kind: 'proj', rate: 0.15, dmg: 10, speed: 62, size: 0.2, knock: 0.5, life: 1.4, vis: 'rainbow', color: 0xff3a3a, sfx: 'starShot', pref: 15, verb: 'over the rainbow\'d', fx: 'spark', rainbowCycle: true },
    off: { name: 'Rainbow Bridge', cd: 8, desc: 'leap forward on a rainbow arc and land with a prismatic shockwave for 30' },
    def: { name: 'After the Rain', cd: 12, desc: 'heal yourself for 30 and allies within 10m for 20, and wash away slows' },
    ult: { name: 'Double Rainbow', desc: 'two huge rainbows arc down along your aim: 65 damage to enemies under them, and allies beneath heal 30' },
    passive: { name: 'Full Spectrum', desc: 'hit an enemy with all seven colours within 5s and they burst for 30' },
    passive2: { name: 'Silver Lining', desc: 'dropping below 30% health grants a 40-point ward (every 20s)' },
    quotes: {
      kill: ['Every colour at once!', 'Somewhere over the rainbow~', 'Pot of gold for me!', 'Rain, rain, go away!', 'Prismatic!'],
      death: ['The colours... fade...', 'Just... grey now...', 'The rain... came back...', 'No more... rainbows...'],
      ult: 'After every storm comes... DOUBLE RAINBOW!',
      transform: 'Red, orange, yellow, green, blue, indigo, violet! SPECTRUM SOVEREIGN FORM!',
    },
  },
];
// The roster was culled to the sixteen most distinct girls. The benched girls' data and code stay in the file:
// their best tricks live on as the survivors' R-key Specials, and un-benching one is a one-line change.
const RETIRED = new Set(['assassin', 'flower', 'moon', 'tarot', 'cat', 'dream', 'laser', 'neko', 'popstar', 'fairy', 'terra', 'paper',
  'gravity', 'dragon', 'blizzard', 'gem', 'paint', 'science', 'spear', 'duelist', 'star', 'blades', 'rainbow', 'sweets']);
const CHARS = ALL_CHARS.filter((c) => !RETIRED.has(c.id));
const CHAR_BY_ID = Object.fromEntries(ALL_CHARS.map((c) => [c.id, c]));
// Each survivor gets a fourth ability on R (inherited from a benched "sister" with a matching theme) and a third passive.
// sp.from/slot names the borrowed skill; sp.fn (filled in later) overrides it with a custom version.
const KIT_PLUS = {
  love: { sp: { name: 'Love Wink', cd: 9, from: 'popstar', slot: 'def', desc: 'wink at the enemy in front of you: charmed for 1.2s, and you dance away faster' },
    passive3: { name: 'Heartquake', desc: 'every takedown bursts into a heart shockwave that charms enemies within 7m for 1s' } },
  water: { sp: { name: 'After the Rain', cd: 12, from: 'rainbow', slot: 'def', desc: 'heal yourself 30 and allies within 10m 20, and wash away slows' },
    passive3: { name: 'Healing Rain', desc: 'every 8s a little rain shower heals you (and allies within 8m) for 15' } },
  lightning: { sp: { name: 'Focus Lance', cd: 8, from: 'laser', slot: 'off', desc: 'charge for a heartbeat, then fire a huge beam that pierces everyone in a line for 70' },
    passive3: { name: 'Overcharge', desc: 'takedowns reset Flash Step and release a lightning nova (25 damage within 6m)' } },
  guns: { sp: { name: 'Draw Fate', cd: 9, from: 'tarot', slot: 'off', desc: 'a gambler\'s card: the Sun (heal + damage), the Tower (explosion), the Star (homing stars), the Moon (vanish) or the Lovers (charm)' },
    passive3: { name: 'Ricochet', desc: '20% of revolver hits bounce to another enemy within 12m for 60% damage' } },
  sword: { sp: { name: 'Crimson Volley', cd: 8, desc: 'eight crimson portals open behind you and fire a volley of swords at your target' },
    passive3: { name: 'Crimson Arc', desc: 'every 5th katana hit releases a flying crimson slash that pierces for 35' } },
  cosmic: { sp: { name: 'Shooting Star', cd: 8, from: 'star', slot: 'off', desc: 'a falling star that ricochets between up to five enemies for 30 each' },
    passive3: { name: 'Orbiting Stars', desc: 'two little stars orbit you, searing enemies within 2.5m for 15 damage a second' } },
  summon: { sp: { name: 'Fairy Ring', cd: 9, from: 'fairy', slot: 'off', desc: 'a ring of toadstools bursts where you aim: enemies inside take 30 and are flung into the air' },
    passive3: { name: 'Spring Breeze', desc: 'you (and allies within 8m) regenerate 2 HP a second' } },
  fire: { sp: { name: 'Wing Rush', cd: 8, from: 'dragon', slot: 'off', desc: 'flame wings carry you forward, hitting everyone you pass for 30' },
    passive3: { name: 'Combustion', desc: 'enemies that die while burning explode for 35 in 4m, setting others alight' } },
  ice: { sp: { name: 'Crystal Prison', cd: 10, from: 'gem', slot: 'off', desc: 'encase the enemy you aim at in ice: frozen solid for 1.6s and 25 damage when it shatters' },
    passive3: { name: 'Frost Armor', desc: 'every 10s gain a 25-point ice ward; anyone who hits you while it holds is chilled' } },
  idol: { sp: { name: 'Spotlight', cd: 9, from: 'popstar', slot: 'off', desc: 'a stage spotlight blazes where you aim for 4s, burning and slowing enemies caught in it' },
    passive3: { name: 'Fever Pitch', desc: 'while your ultimate is at least half charged, deal 12% more damage' } },
  wind: { sp: { name: 'Crane Flock', cd: 9, from: 'paper', slot: 'off', desc: 'release six homing paper cranes on the wind' },
    passive3: { name: 'Updraft', desc: 'Wind Blade hits have a 15% chance to launch the enemy into the air on a gust' } },
  brawler: { sp: { name: 'Meteor Pound', cd: 7, from: 'moon', slot: 'off', desc: 'leap high, then slam down for a 45-damage shockwave where you land' },
    passive3: { name: 'Haymaker', desc: 'every 6th punch is a haymaker: double damage, huge knockback and a shockwave' } },
  reaper: { sp: { name: 'Shadow Step', cd: 7, from: 'assassin', slot: 'off', desc: 'teleport behind the enemy you\'re aiming at and strike for 40' },
    passive3: { name: 'Reaper\'s Toll', desc: 'every takedown charges your ultimate 15% and tears out a burst of soul-light' } },
  android: { sp: { name: 'Quantum Leap', cd: 10, from: 'science', slot: 'def', desc: 'teleport 12m in the direction you\'re moving' },
    passive3: { name: 'Target Lock', desc: 'consecutive hits on the same target deal +4% each, up to +20%' } },
  sniper: { sp: { name: 'Javelin', cd: 7, from: 'spear', slot: 'off', desc: 'hurl a spear of light that pierces everyone in a line for 45' },
    passive3: { name: 'Marked for Death', desc: 'rifle hits mark the target for 4s: marked enemies take 12% more damage from everyone' } },
  nurse: { sp: { name: 'Blooming Garden', cd: 14, from: 'flower', slot: 'def', desc: 'plant a garden at your feet that heals you and your allies 12 HP/s for 5s', descDM: 'plant a garden at your feet that heals you 12 HP/s for 5s' },
    passive3: { name: 'Overheal', desc: 'healing beyond your max health becomes a ward (up to 30)' } },
};
for (const [id, k] of Object.entries(KIT_PLUS)) Object.assign(CHAR_BY_ID[id], k);

const DIFFS = {
  easy:   { react: 0.85, turn: 4,   err: 2.6, fireMul: 1.8,  speed: 0.8,  jump: 0.25, lead: 0.3, skill: 0.5 },
  normal: { react: 0.5,  turn: 6.5, err: 1.5, fireMul: 1.35, speed: 0.92, jump: 0.55, lead: 0.6, skill: 1 },
  hard:   { react: 0.3,  turn: 10,  err: 0.85, fireMul: 1.1, speed: 1.0,  jump: 0.9,  lead: 0.9, skill: 1.6 },
  nightmare: { react: 0.2, turn: 14, err: 0.55, fireMul: 1.0, speed: 1.06, jump: 1, lead: 1, skill: 2.2 },
};
// Shrine Defense: how much tougher, harder-hitting and more numerous the nightmares are
const DEF_DIFF = {
  easy:      { hp: 0.75, dmg: 0.75, crowd: 0.85, elite: 0.6, cap: 0 },
  normal:    { hp: 1.15, dmg: 1.15, crowd: 1.1,  elite: 1.15, cap: 2 },
  hard:      { hp: 1.45, dmg: 1.35, crowd: 1.25, elite: 1.6, cap: 5 },
  nightmare: { hp: 1.85, dmg: 1.6,  crowd: 1.45, elite: 2.3, cap: 9 },
};
const DD = () => DEF_DIFF[settings.diff] || DEF_DIFF.normal;
const maxMobs = () => MAX_MOBS + DD().cap;

/* ---------------- settings ---------------- */
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
const SETTINGS_KEY = 'gabboArena.settings';
const settings = { char: 'love', level: 0, mode: 'dm', bots: 4, diff: 'normal', sens: 1, vol: 0.6, fx: 'flashy' };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch { /* ignore */ }
if (IS_TOUCH && !('fxPicked' in settings)) { settings.fx = 'classic'; settings.fxPicked = true; } // phones start on the lighter effects (Flashy is one tap away)
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ } }

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.3 : 1.75)); // phones have tiny, very dense screens: save the battery
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.autoClear = false;
$('game').appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(90, innerWidth / innerHeight, 0.05, 1500);
camera.rotation.order = 'YXZ';
scene.add(camera);

const vmScene = new THREE.Scene();
const vmCamera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.01, 10);
vmScene.add(new THREE.HemisphereLight(0xffe8f4, 0x553366, 2.2));
const vmSun = new THREE.DirectionalLight(0xffffff, 2.2);
vmSun.position.set(1, 2, 1);
vmScene.add(vmSun);

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = vmCamera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  vmCamera.updateProjectionMatrix();
});

/* ---------------- audio (all synthesized) ---------------- */
let actx = null, master = null, noiseBuf = null;
function initAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain();
    master.gain.value = settings.vol;
    master.connect(actx.destination);
    const len = actx.sampleRate * 1.5;
    noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  } catch { actx = null; }
}
function tone(out, { type = 'sine', f0 = 440, f1 = f0, dur = 0.1, vol = 0.2, at = 0 }) {
  const t = actx.currentTime + at;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(out, { dur = 0.2, vol = 0.3, f0 = 2000, f1 = f0, type = 'lowpass', q = 1, at = 0 }) {
  const t = actx.currentTime + at;
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf;
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}
const chime = (o, f, at = 0, vol = 0.1, dur = 0.25) => tone(o, { type: 'triangle', f0: f, f1: f * 0.99, dur, vol, at });
const arp = (o, notes, step, vol = 0.1, dur = 0.3, at = 0) => notes.forEach((f, i) => chime(o, f, at + i * step, vol, dur));
const SFX = {
  meleeHit: (o) => { tone(o, { type: 'sine', f0: 180, f1: 55, dur: 0.16, vol: 0.32 }); noise(o, { dur: 0.09, vol: 0.28, f0: 2600, f1: 500, type: 'lowpass' }); },
  whoosh: (o) => noise(o, { dur: 0.16, vol: 0.13, f0: 700, f1: 2400, type: 'bandpass', q: 2.5 }),
  clink: (o) => { tone(o, { type: 'square', f0: 2600, f1: 2300, dur: 0.07, vol: 0.05 }); noise(o, { dur: 0.06, vol: 0.12, f0: 5000, type: 'highpass' }); },
  heartShot: (o) => { tone(o, { type: 'triangle', f0: 700, f1: 1400, dur: 0.12, vol: 0.1 }); chime(o, 1760, 0.03, 0.05, 0.12); },
  water: (o) => { tone(o, { f0: 900, f1: 300, dur: 0.07, vol: 0.09 }); noise(o, { dur: 0.06, vol: 0.06, f0: 2500, type: 'bandpass', q: 3 }); },
  zap: (o) => { noise(o, { dur: 0.09, vol: 0.14, f0: 5000, f1: 2000, type: 'highpass' }); tone(o, { type: 'square', f0: 1800, f1: 600, dur: 0.07, vol: 0.05 }); },
  gun: (o) => { noise(o, { dur: 0.12, vol: 0.32, f0: 3000, f1: 400 }); tone(o, { f0: 180, f1: 60, dur: 0.1, vol: 0.25 }); },
  slash: (o) => { noise(o, { dur: 0.18, vol: 0.3, f0: 6000, f1: 900, type: 'bandpass', q: 1.5 }); chime(o, 2637, 0.02, 0.04, 0.15); },
  heartbreak: (o) => { tone(o, { type: 'triangle', f0: 300, f1: 900, dur: 0.3, vol: 0.2 }); arp(o, [1046, 1318], 0.06, 0.08); },
  heal: (o) => arp(o, [784, 988, 1175, 1568, 1976], 0.07, 0.09, 0.4),
  wave: (o) => { noise(o, { dur: 0.7, vol: 0.4, f0: 400, f1: 2500 }); tone(o, { f0: 120, f1: 60, dur: 0.5, vol: 0.2 }); },
  bubble: (o) => { [400, 600, 800, 1100].forEach((f, i) => tone(o, { f0: f, f1: f * 1.6, dur: 0.12, vol: 0.08, at: i * 0.06 })); },
  vortex: (o) => { noise(o, { dur: 1.6, vol: 0.4, f0: 200, f1: 900 }); tone(o, { f0: 90, f1: 50, dur: 1.4, vol: 0.25 }); },
  chain: (o) => { noise(o, { dur: 0.35, vol: 0.35, f0: 8000, f1: 1500, type: 'highpass' }); tone(o, { type: 'sawtooth', f0: 2400, f1: 200, dur: 0.35, vol: 0.1 }); },
  blink: (o) => { tone(o, { f0: 400, f1: 2400, dur: 0.15, vol: 0.12 }); noise(o, { dur: 0.15, vol: 0.15, f0: 3000, f1: 8000, type: 'highpass' }); },
  thunder: (o) => { noise(o, { dur: 0.9, vol: 0.5, f0: 2000, f1: 80 }); noise(o, { dur: 0.15, vol: 0.3, f0: 7000, type: 'highpass' }); },
  grenade: (o) => { tone(o, { f0: 300, f1: 200, dur: 0.1, vol: 0.15 }); chime(o, 1568, 0.02, 0.05, 0.1); },
  smoke: (o) => noise(o, { dur: 0.8, vol: 0.35, f0: 1500, f1: 300 }),
  deadeye: (o) => { tone(o, { type: 'sine', f0: 1200, f1: 1200, dur: 0.8, vol: 0.06 }); chime(o, 1760, 0, 0.1, 0.8); },
  dash: (o) => { noise(o, { dur: 0.3, vol: 0.35, f0: 800, f1: 5000, type: 'bandpass' }); chime(o, 2093, 0.05, 0.06); },
  clang: (o) => { tone(o, { type: 'square', f0: 1900, f1: 1800, dur: 0.25, vol: 0.08 }); tone(o, { type: 'triangle', f0: 2840, f1: 2800, dur: 0.4, vol: 0.08 }); },
  parry: (o) => { tone(o, { type: 'triangle', f0: 1200, f1: 2400, dur: 0.15, vol: 0.12 }); },
  moon: (o) => { tone(o, { type: 'sawtooth', f0: 200, f1: 1200, dur: 0.4, vol: 0.12 }); noise(o, { dur: 0.6, vol: 0.4, f0: 6000, f1: 500, type: 'bandpass' }); },
  ult: (o) => { tone(o, { type: 'sawtooth', f0: 120, f1: 900, dur: 0.7, vol: 0.12 }); arp(o, [523, 659, 784, 1046, 1318], 0.06, 0.1, 0.5); },
  transform: (o) => { arp(o, [523, 659, 784, 1046, 1318, 1568, 2093, 2637], 0.12, 0.12, 0.7); tone(o, { f0: 100, f1: 400, dur: 1.5, vol: 0.18 }); noise(o, { dur: 1.5, vol: 0.12, f0: 2000, f1: 9000, type: 'highpass' }); },
  starShot: (o) => { chime(o, 2093, 0, 0.09, 0.2); chime(o, 3136, 0.03, 0.05, 0.25); tone(o, { f0: 1200, f1: 600, dur: 0.1, vol: 0.05 }); },
  meteor: (o) => { tone(o, { f0: 1600, f1: 200, dur: 0.9, vol: 0.12 }); noise(o, { dur: 0.9, vol: 0.2, f0: 4000, f1: 400, type: 'bandpass' }); },
  rewind: (o) => { [2093, 1568, 1318, 1046, 784].forEach((f, i) => chime(o, f, i * 0.04, 0.09, 0.3)); tone(o, { f0: 1500, f1: 300, dur: 0.3, vol: 0.08 }); },
  prism: (o) => arp(o, [1318, 1568, 2093, 2637], 0.09, 0.1, 0.6),
  charm: (o) => { tone(o, { f0: 500, f1: 1100, dur: 0.18, vol: 0.12 }); tone(o, { f0: 1100, f1: 700, dur: 0.18, vol: 0.1, at: 0.15 }); },
  boom: (o) => { noise(o, { dur: 0.8, vol: 0.6, f0: 1600, f1: 60 }); tone(o, { f0: 110, f1: 30, dur: 0.6, vol: 0.55 }); chime(o, 2093, 0.05, 0.05, 0.4); },
  bigBoom: (o) => { noise(o, { dur: 1.4, vol: 0.8, f0: 1400, f1: 40 }); tone(o, { f0: 80, f1: 20, dur: 1.2, vol: 0.7 }); arp(o, [1046, 1318, 1568, 2093], 0.07, 0.08, 0.6, 0.1); },
  pop: (o) => { tone(o, { type: 'triangle', f0: 1800, f1: 600, dur: 0.07, vol: 0.06 }); },
  hit: (o) => tone(o, { type: 'square', f0: 2200, f1: 2200, dur: 0.035, vol: 0.06 }),
  kill: (o) => arp(o, [1046, 1318, 1568], 0.07, 0.14, 0.2),
  hurt: (o) => { tone(o, { type: 'square', f0: 330, f1: 160, dur: 0.14, vol: 0.12 }); },
  pickup: (o) => { chime(o, 988, 0, 0.13, 0.1); chime(o, 1480, 0.06, 0.13, 0.2); },
  jump: (o) => tone(o, { f0: 360, f1: 620, dur: 0.12, vol: 0.06 }),
  pad: (o) => { tone(o, { f0: 300, f1: 1400, dur: 0.45, vol: 0.18 }); noise(o, { dur: 0.3, vol: 0.12, f0: 800, f1: 5000, type: 'bandpass' }); },
  death: (o) => arp(o, [880, 698, 587, 440], 0.08, 0.1, 0.3),
  deny: (o) => tone(o, { type: 'square', f0: 180, dur: 0.12, vol: 0.1 }),
  zone: (o) => { tone(o, { type: 'sine', f0: 140, f1: 120, dur: 0.6, vol: 0.2 }); },
  petal: (o) => { chime(o, 1568, 0, 0.07, 0.12); tone(o, { type: 'triangle', f0: 900, f1: 1300, dur: 0.08, vol: 0.06 }); },
  chirp: (o) => { tone(o, { f0: 2400, f1: 3400, dur: 0.06, vol: 0.05 }); tone(o, { f0: 2600, f1: 3800, dur: 0.06, vol: 0.05, at: 0.08 }); },
  flock: (o) => { [2200, 2600, 3000, 2400, 3300].forEach((f, i) => tone(o, { f0: f, f1: f * 1.3, dur: 0.07, vol: 0.06, at: i * 0.05 })); },
  phoenix: (o) => { tone(o, { type: 'sawtooth', f0: 300, f1: 1400, dur: 0.8, vol: 0.12 }); noise(o, { dur: 1, vol: 0.35, f0: 600, f1: 3000, type: 'bandpass' }); arp(o, [784, 988, 1318, 1568], 0.08, 0.08, 0.5, 0.3); },
  alarm: (o) => { tone(o, { type: 'square', f0: 520, f1: 520, dur: 0.18, vol: 0.08 }); tone(o, { type: 'square', f0: 390, f1: 390, dur: 0.18, vol: 0.08, at: 0.22 }); },
  crumble: (o) => { noise(o, { dur: 1.1, vol: 0.6, f0: 900, f1: 80 }); tone(o, { f0: 90, f1: 30, dur: 0.9, vol: 0.4 }); },
  build: (o) => arp(o, [523, 784, 1046, 1568], 0.08, 0.1, 0.4),
  flame: (o) => noise(o, { dur: 0.1, vol: 0.12, f0: 900, f1: 400, type: 'bandpass', q: 0.8 }),
  ice: (o) => { chime(o, 2637, 0, 0.07, 0.15); tone(o, { type: 'triangle', f0: 3200, f1: 2400, dur: 0.06, vol: 0.05 }); },
  freeze: (o) => { [3136, 2637, 2093, 3520].forEach((f, i) => chime(o, f, i * 0.04, 0.08, 0.4)); noise(o, { dur: 0.4, vol: 0.2, f0: 6000, f1: 3000, type: 'highpass' }); },
  suzu: (o) => { for (let k = 0; k < 9; k++) { const f = pick([1568, 1760, 2093, 2349, 2637]); chime(o, f, k * 0.045 + rand(0, 0.02), 0.07, 0.5); chime(o, f * 2.01, k * 0.045 + 0.01, 0.025, 0.35); } tone(o, { type: 'sine', f0: 523, f1: 520, dur: 1.2, vol: 0.05 }); },
  note: (o) => { const f = pick([784, 880, 988, 1046, 1175, 1318]); chime(o, f, 0, 0.09, 0.2); chime(o, f * 1.5, 0.05, 0.05, 0.2); },
  bass: (o) => { tone(o, { f0: 120, f1: 35, dur: 0.6, vol: 0.6 }); noise(o, { dur: 0.3, vol: 0.3, f0: 300, f1: 80 }); },
  concert: (o) => { arp(o, [523, 659, 784, 1046, 784, 1046, 1318, 1568], 0.1, 0.12, 0.4); tone(o, { f0: 65, f1: 65, dur: 1.2, vol: 0.3 }); },
  gumball: (o) => { tone(o, { f0: 300, f1: 900, dur: 0.1, vol: 0.12 }); tone(o, { f0: 600, f1: 300, dur: 0.08, vol: 0.06, at: 0.08 }); },
  wind: (o) => noise(o, { dur: 0.35, vol: 0.25, f0: 600, f1: 2400, type: 'bandpass', q: 1.2 }),
  roar: (o) => { tone(o, { type: 'sawtooth', f0: 90, f1: 55, dur: 1.2, vol: 0.3 }); noise(o, { dur: 1.2, vol: 0.4, f0: 500, f1: 150 }); },
};
SFX.laser = (o) => { tone(o, { type: 'sawtooth', f0: 1500, f1: 1100, dur: 0.05, vol: 0.035 }); tone(o, { f0: 3000, f1: 2600, dur: 0.05, vol: 0.025 }); };
SFX.snipe = (o) => { noise(o, { dur: 0.4, vol: 0.42, f0: 5000, f1: 180 }); tone(o, { f0: 240, f1: 40, dur: 0.35, vol: 0.32 }); chime(o, 3520, 0.02, 0.05, 0.3); };
function play(name, pos = null, vol = 1) {
  if (!actx || !SFX[name]) return;
  let gain = vol, pan = 0;
  const p = G.player;
  if (pos && p) {
    const dx = pos.x - p.pos.x, dy = pos.y - p.pos.y, dz = pos.z - p.pos.z;
    const d = Math.hypot(dx, dy, dz);
    gain *= 1 / (1 + d * 0.09);
    if (gain < 0.03) return;
    if (d > 0.5) pan = clamp((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / d, -1, 1) * 0.8;
  }
  if (!Number.isFinite(gain + pan)) return;
  const g = actx.createGain();
  g.gain.value = gain;
  if (actx.createStereoPanner) {
    const pn = actx.createStereoPanner();
    pn.pan.value = pan;
    g.connect(pn).connect(master);
  } else g.connect(master);
  SFX[name](g);
}
const playAt = (name, a, vol = 1) => play(name, a.isPlayer ? null : a.pos, vol);

/* ---------------- textures ---------------- */
function canvasTex(draw, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function speckle(g, s, base, amt) {
  g.fillStyle = base;
  g.fillRect(0, 0, s, s);
  const img = g.getImageData(0, 0, s, s), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
const TEX = {
  tiles: canvasTex((g, s) => {
    speckle(g, s, '#e3d6dc', 14);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,180,210' : '200,170,200'},${rand(0.05, 0.18)})`;
      g.fillRect(x * 128, y * 128, 128, 128);
    }
    g.strokeStyle = 'rgba(130,95,115,0.6)'; g.lineWidth = 5;
    for (let i = 0; i <= 2; i++) {
      g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * 128); g.lineTo(s, i * 128); g.stroke();
    }
    g.fillStyle = 'rgba(255,140,190,0.25)';
    for (let i = 0; i < 4; i++) { // tiny sakura motifs
      const cx = 64 + (i % 2) * 128, cy = 64 + ((i / 2) | 0) * 128;
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 8, 5, a, 0, 7); g.fill(); }
    }
  }),
  plaster: canvasTex((g, s) => {
    speckle(g, s, '#f6efe9', 10);
    g.fillStyle = '#b8323a'; g.fillRect(0, 0, s, 22); g.fillRect(0, s - 22, s, 22); g.fillRect(0, 0, 16, s);
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, 22, s, 4); g.fillRect(16, 0, 4, s);
    g.fillStyle = '#e8c060'; g.fillRect(0, 8, s, 3); g.fillRect(0, s - 11, s, 3);
  }),
  wood: canvasTex((g, s) => {
    for (let y = 0; y < s; y += 32) {
      const l = rand(-14, 14);
      g.fillStyle = `rgb(${190 + l},${135 + l},${92 + l})`;
      g.fillRect(0, y, s, 32);
      g.strokeStyle = 'rgba(90,50,30,0.25)'; g.lineWidth = 1;
      for (let k = 0; k < 4; k++) { g.beginPath(); const yy = y + rand(4, 28); g.moveTo(0, yy); g.bezierCurveTo(s * 0.3, yy + rand(-4, 4), s * 0.6, yy + rand(-4, 4), s, yy); g.stroke(); }
      g.fillStyle = 'rgba(70,35,20,0.5)'; g.fillRect(0, y, s, 2);
      g.fillRect(((y * 37) % s), y, 2, 32);
    }
  }),
  lacquer: canvasTex((g, s) => {
    const gr = g.createLinearGradient(0, 0, s, 0);
    gr.addColorStop(0, '#9c1f2c'); gr.addColorStop(0.45, '#e04050'); gr.addColorStop(1, '#9c1f2c');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.fillStyle = '#e8c060'; g.fillRect(0, 20, s, 10); g.fillRect(0, s - 30, s, 10);
  }),
  gift: canvasTex((g, s) => {
    g.fillStyle = '#ffb6d5'; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let y = 16; y < s; y += 32) for (let x = (y % 64 ? 16 : 32); x < s; x += 32) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    g.fillStyle = '#fff6fb'; g.fillRect(s / 2 - 18, 0, 36, s); g.fillRect(0, s / 2 - 18, s, 36);
    g.fillStyle = '#ff7ac3'; g.fillRect(s / 2 - 4, 0, 8, s); g.fillRect(0, s / 2 - 4, s, 8);
    g.strokeStyle = 'rgba(160,60,110,0.5)'; g.lineWidth = 6; g.strokeRect(3, 3, s - 6, s - 6);
  }),
  hedge: canvasTex((g, s) => {
    g.fillStyle = '#4f9a58'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const l = rand(-35, 35);
      g.fillStyle = `rgb(${70 + l},${150 + l},${80 + l})`;
      g.beginPath(); g.ellipse(rand(0, s), rand(0, s), rand(3, 7), rand(2, 4), rand(0, 3), 0, 7); g.fill();
    }
    g.fillStyle = '#ffd0e6';
    for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(rand(0, s), rand(0, s), 2.5, 0, 7); g.fill(); }
  }),
  marble: canvasTex((g, s) => {
    speckle(g, s, '#ebe3f6', 8);
    g.strokeStyle = 'rgba(170,140,220,0.35)';
    for (let i = 0; i < 7; i++) {
      g.lineWidth = rand(1, 3);
      g.beginPath(); let x = rand(0, s), y = 0; g.moveTo(x, y);
      while (y < s) { x += rand(-18, 18); y += rand(10, 30); g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(120,90,160,0.35)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, s - 3, s - 3);
  }),
  hull: canvasTex((g, s) => {
    speckle(g, s, '#c8c6dc', 10);
    g.strokeStyle = 'rgba(80,70,120,0.55)'; g.lineWidth = 3;
    g.strokeRect(2, 2, s - 4, s - 4);
    g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.moveTo(0, s / 2); g.lineTo(s / 2, s / 2); g.stroke();
    g.fillStyle = 'rgba(90,80,140,0.5)';
    for (const [x, y] of [[10, 10], [s - 10, 10], [10, s - 10], [s - 10, s - 10], [s / 2 - 8, s / 2 + 8], [s / 2 + 8, s / 2 - 8]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(120,200,255,0.35)'; g.fillRect(s * 0.6, s * 0.7, s * 0.3, 6);
    g.fillStyle = 'rgba(255,150,210,0.3)'; g.fillRect(s * 0.1, s * 0.25, 6, s * 0.18);
  }),
  crystal: canvasTex((g, s) => {
    const gr = g.createLinearGradient(0, 0, s, s);
    gr.addColorStop(0, '#a9c4ff'); gr.addColorStop(1, '#d6b8ff');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3;
    g.strokeRect(4, 4, s - 8, s - 8);
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.moveTo(s, 0); g.lineTo(0, s); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(rand(0, s), rand(0, s), rand(1, 2.5), 0, 7); g.fill(); }
  }),
  night: canvasTex((g, s) => {
    const gr = g.createLinearGradient(0, 0, s, s);
    gr.addColorStop(0, '#0c0c34'); gr.addColorStop(0.5, '#2a1a6a'); gr.addColorStop(1, '#0c1a4a');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 6; i++) { // nebula wisps
      const x = rand(0, s), y = rand(0, s), r = rand(30, 80);
      const ng = g.createRadialGradient(x, y, 0, x, y, r);
      ng.addColorStop(0, `rgba(${pick(['180,120,255', '120,160,255', '255,140,220'])},0.35)`); ng.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = ng; g.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgba(255,255,255,${rand(0.4, 1)})`;
      g.beginPath(); g.arc(rand(0, s), rand(0, s), rand(0.5, 1.8), 0, 7); g.fill();
    }
    g.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) { // a few sparkle crosses
      const x = rand(0, s), y = rand(0, s), r = rand(4, 7);
      g.fillRect(x - r, y - 0.7, r * 2, 1.4); g.fillRect(x - 0.7, y - r, 1.4, r * 2);
    }
  }),
  cloud: canvasTex((g, s) => {
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {
      const x = rand(s * 0.2, s * 0.8), y = rand(s * 0.3, s * 0.7), r = rand(20, 60);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    }
  }),
};

function surf(tex, { color = 0xffffff, rough = 0.8, metal = 0.05, tile = 2, cast = true, emissive = 0x000000, ei = 0 } = {}) {
  return { mat: new THREE.MeshStandardMaterial({ map: tex, color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei }), tile, cast };
}
const glowMat = (c, i = 2.2) => ({ mat: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: i }), tile: 1, cast: false });
const plainMat = (c, rough = 0.6, metal = 0.2) => ({ mat: new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }), tile: 1, cast: true });

/* ---------------- level definitions ---------------- */
function newLevel() {
  const L = { boxes: [], decor: [], pads: [], spawns: [], pickups: [], islands: [] };
  const mk = (x1, y1, z1, x2, y2, z2, mat, o = {}) => ({
    minX: Math.min(x1, x2), minY: Math.min(y1, y2), minZ: Math.min(z1, z2),
    maxX: Math.max(x1, x2), maxY: Math.max(y1, y2), maxZ: Math.max(z1, z2), mat, ...o,
  });
  L.add = (x1, y1, z1, x2, y2, z2, mat = 'wood', o) => L.boxes.push(mk(x1, y1, z1, x2, y2, z2, mat, o));
  L.deco = (x1, y1, z1, x2, y2, z2, mat) => L.decor.push(mk(x1, y1, z1, x2, y2, z2, mat));
  L.stairs = (axis, a1, a2, start, dir, base, top, depth, mat = 'step') => {
    const n = Math.round((top - base) / 0.5);
    for (let k = 0; k < n - 1; k++) {
      const h = top - 0.5 * (k + 1), s = start + dir * depth * k, e = start + dir * depth * (k + 1);
      if (axis === 'z') L.add(a1, base, s, a2, h, e, mat); else L.add(s, base, a1, e, h, a2, mat);
    }
  };
  L.trim = (x1, z1, x2, z2, y, mat) => {
    const o = 0.06, t = 0.16;
    L.deco(x1 - o, y - t, z1 - o, x2 + o, y, z1 + 0.02, mat);
    L.deco(x1 - o, y - t, z2 - 0.02, x2 + o, y, z2 + o, mat);
    L.deco(x1 - o, y - t, z1 - o, x1 + 0.02, y, z2 + o, mat);
    L.deco(x2 - 0.02, y - t, z1 - o, x2 + o, y, z2 + o, mat);
  };
  L.pad = (x, y, z, tx, ty, tz) => L.pads.push({ x, y, z, tx, ty, tz });
  L.spawn = (x, y, z) => L.spawns.push(new THREE.Vector3(x, y, z));
  L.item = (kind, x, y, z) => L.pickups.push({ kind, pos: new THREE.Vector3(x, y, z) });
  return L;
}

function addFallCliff(L, F) { // the solid rock behind a waterFeature (flow along an axis)
  const hw = F.w / 2 + 2.2, d0 = 0, d1 = 1.4;
  if (F.dir[0]) { const xa = F.x - F.dir[0] * d0, xb = F.x - F.dir[0] * d1; L.add(Math.min(xa, xb), F.y, F.z - hw, Math.max(xa, xb), F.y + F.h + 0.4, F.z + hw, 'rockC', { noNav: true }); }
  else { const za = F.z - F.dir[1] * d0, zb = F.z - F.dir[1] * d1; L.add(F.x - hw, F.y, Math.min(za, zb), F.x + hw, F.y + F.h + 0.4, Math.max(za, zb), 'rockC', { noNav: true }); }
}
function defShrine() {
  const L = newLevel();
  L.name = 'Sakura Shrine';
  L.theme = {
    floor: surf(TEX.tiles, { tile: 4, rough: 0.7 }),
    wall: surf(TEX.plaster, { tile: 4, rough: 0.9 }),
    wood: surf(TEX.wood, { tile: 3, rough: 0.75 }),
    step: surf(TEX.wood, { tile: 1.5, color: 0xffe2cc, rough: 0.7 }),
    pillar: surf(TEX.lacquer, { tile: 3, rough: 0.35, metal: 0.1 }),
    gift: surf(TEX.gift, { tile: 2, rough: 0.6 }),
    hedge: surf(TEX.hedge, { tile: 2, rough: 0.95 }),
    glowPink: glowMat(0xff6fb8, 2.4),
    glowLav: glowMat(0xb99bff, 2.4),
    glowGold: glowMat(0xffc060, 2.6),
    beam: plainMat(0xc4303c, 0.4, 0.1),
    sand: surf(shrineTex().sand, { tile: 3, rough: 1 }),
    shoji: { ...surf(shrineTex().shoji, { tile: 2.4, rough: 0.9, emissive: 0xffc890, ei: 0.25 }), cast: false },
    roofcap: surf(shrineTex().roof, { tile: 2, rough: 0.55, metal: 0.25 }),
  };
  L.add(-32, -1, -32, 32, 0, 32, 'floor');
  L.add(-33, 0, -33, 33, 16, -32, 'wall', { noNav: true });
  L.add(-33, 0, 32, 33, 16, 33, 'wall', { noNav: true });
  L.add(-33, 0, -32, -32, 16, 32, 'wall', { noNav: true });
  L.add(32, 0, -32, 33, 16, 32, 'wall', { noNav: true });
  L.add(-33, 16, -33, 33, 40, -32, 'barrier', { noNav: true }); L.add(-33, 16, 32, 33, 40, 33, 'barrier', { noNav: true }); // invisible walls above the real ones
  L.add(-33, 16, -32, -32, 40, 32, 'barrier', { noNav: true }); L.add(32, 16, -32, 33, 40, 32, 'barrier', { noNav: true });
  L.add(-33, 40, -33, 33, 41, 33, 'ceiling', { noNav: true }); // invisible lid
  // shrine stage
  L.add(-6, 0, -6, 6, 3, 6, 'wood');
  L.stairs('z', -2, 2, 6, 1, 0, 3, 0.8);
  L.stairs('z', -2, 2, -6, -1, 0, 3, 0.8);
  // torii gates
  for (const sz of [-1, 1]) {
    L.add(-3.1, 0, sz * 10.6 - 0.3, -2.5, 6, sz * 10.6 + 0.3, 'pillar', { noNav: true });
    L.add(2.5, 0, sz * 10.6 - 0.3, 3.1, 6, sz * 10.6 + 0.3, 'pillar', { noNav: true });
    L.deco(-4.2, 5.2, sz * 10.6 - 0.35, 4.2, 5.6, sz * 10.6 + 0.35, 'beam');
    L.deco(-4.8, 6.0, sz * 10.6 - 0.45, 4.8, 6.4, sz * 10.6 + 0.45, 'beam');
  }
  // four great sakura trees (their trunks are solid; you can still perch up in the blossom)
  L.trees = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { L.add(sx * 14 - 1.0, 0, sz * 14 - 1.0, sx * 14 + 1.0, 13, sz * 14 + 1.0, 'trunkC', { noNav: true }); L.trees.push([sx * 14, sz * 14]); }
  // verandas
  L.add(25, 0, -18, 32, 5, 18, 'wood'); L.stairs('z', 26, 31, 18, 1, 0, 5, 0.7);
  L.add(-32, 0, -18, -25, 5, 18, 'wood'); L.stairs('z', -31, -26, -18, -1, 0, 5, 0.7);
  L.pad(19, 0, 0, 28.5, 5, 0); L.pad(-19, 0, 0, -28.5, 5, 0);
  // the verandas become shrine halls: lacquered posts holding up a tiled roof, shoji screens along the back
  for (const sx of [-1, 1]) for (const z of [-17.6, -9, 9, 17.6]) L.add(sx * 25.22 - 0.22, 5, z - 0.22, sx * 25.22 + 0.22, 12.4, z + 0.22, 'pillar', { noNav: true });
  for (const sx of [-1, 1]) L.deco(Math.min(sx * 25.6, sx * 24.85), 11.95, -19.4, Math.max(sx * 25.6, sx * 24.85), 12.45, 19.4, 'beam');
  L.deco(31.8, 5, -18, 31.97, 12.2, 18, 'shoji'); L.deco(-31.97, 5, -18, -31.8, 12.2, 18, 'shoji');
  // the compound walls get a tiled roof cap and timber posts
  L.deco(-33.6, 16, -33.6, 33.6, 16.7, -31.3, 'roofcap'); L.deco(-33.6, 16, 31.3, 33.6, 16.7, 33.6, 'roofcap');
  L.deco(-33.6, 16, -31.3, -31.3, 16.7, 31.3, 'roofcap'); L.deco(31.3, 16, -31.3, 33.6, 16.7, 31.3, 'roofcap');
  for (let k = -28; k <= 28; k += 8) {
    if (Math.abs(k) > 6) { L.deco(k - 0.25, 0, -31.98, k + 0.25, 16, -31.78, 'wood'); L.deco(k - 0.25, 0, 31.78, k + 0.25, 16, 31.98, 'wood'); }
    if (Math.abs(k) > 18) { L.deco(-31.98, 0, k - 0.25, -31.78, 16, k + 0.25, 'wood'); L.deco(31.78, 0, k - 0.25, 31.98, 16, k + 0.25, 'wood'); }
  }
  // zen gardens of raked sand and boulders (x, z, _, width, height, depth)
  L.sand = [[-19.5, -31.5, -11, -23.8], [11, 23.8, 19.5, 31.5]];
  for (const [x0, z0, x1, z1] of L.sand) L.deco(x0, 0, z0, x1, 0.06, z1, 'sand');
  L.rocks = [[-16.5, -28.5, 0, 2.6, 1.9, 2.0], [-13, -26, 0, 1.3, 0.9, 1.1], [-17.8, -25.6, 0, 1.0, 0.7, 0.9], [15.5, 28, 0, 2.4, 2.1, 2.2], [12.8, 26, 0, 1.2, 0.8, 1.2], [17.6, 25.4, 0, 1.1, 1.0, 0.9]];
  for (const [x, z, , w, h, d] of L.rocks) L.add(x - w * 0.42, 0, z - d * 0.42, x + w * 0.42, h * 0.92, z + d * 0.42, 'rockC', { noNav: true });
  // stone lanterns by the torii, and a waterfall pouring into a koi pond on the north wall
  L.toro = [[-5.4, -12.6], [5.4, -12.6], [-5.4, 12.6], [5.4, 12.6]];
  for (const [x, z] of L.toro) L.add(x - 0.4, 0, z - 0.4, x + 0.4, 2.4, z + 0.4, 'rockC', { noNav: true });
  // the stage is the main shrine: four posts hold up its roof (drawn in dressShrine), and its offering box is solid
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.add(sx * 5.4 - 0.22, 3, sz * 5.4 - 0.22, sx * 5.4 + 0.22, 9.4, sz * 5.4 + 0.22, 'pillar', { noNav: true });
  L.add(-1.35, 3, 3.9, 1.35, 3.95, 4.9, 'rockC', { noNav: true });
  // a little waterfall tumbles off a rocky spring beside the shrine into a koi pond
  L.falls = [{ x: -7.4, y: 0, z: 0, dir: [-1, 0], w: 2.6, h: 5.2, pl: 4.2, pw: 6.4 }];
  for (const F of L.falls) addFallCliff(L, F);
  // hedges
  L.add(-10, 0, -22, 10, 1.3, -21, 'hedge'); L.add(-10, 0, 21, 10, 1.3, 22, 'hedge');
  L.add(-20, 0, 8, -19, 2.6, 16, 'hedge'); L.add(19, 0, -16, 20, 2.6, -8, 'hedge');
  // gift boxes
  const gift = (x, z, y = 0, s = 2) => L.add(x, y, z, x + s, y + s, z + s, 'gift');
  gift(-24, -24); gift(-22, -24); gift(-23, -24, 2); gift(20, -25, 0, 2.5); gift(22, 22); gift(20.5, 23, 0, 1.5);
  gift(-22, 18); gift(-21, 20.2); gift(8, -12, 0, 1.5); gift(-9.5, 10.5, 0, 1.5);
  // decor
  for (const y of [4.6, 10.5]) {
    L.deco(-31.97, y, -32, -31.85, y + 0.2, 32, 'glowPink'); L.deco(31.85, y, -32, 31.97, y + 0.2, 32, 'glowPink');
    L.deco(-32, y, -31.97, 32, y + 0.2, -31.85, 'glowPink'); L.deco(-32, y, 31.85, 32, y + 0.2, 31.97, 'glowPink');
  }
  L.trim(25, -18, 32, 18, 5, 'glowLav'); L.trim(-32, -18, -25, 18, 5, 'glowLav');
  L.trim(-6, -6, 6, 6, 3, 'glowGold');
  L.lanterns = [[-31, 8, -24], [-31, 8, 24], [31, 8, -24], [31, 8, 24], [0, 8, -31], [0, 8, 31], [-24, 8, -31], [24, 8, 31]];

  L.spawn(-26, 0, -26); L.spawn(26, 0, -26); L.spawn(-26, 0, 26); L.spawn(26, 0, 28); L.spawn(0, 0, -16);
  L.spawn(0, 0, -28); L.spawn(0, 0, 28); L.spawn(-14, 0, 0); L.spawn(14, 0, 0); L.spawn(28.5, 5, -4);
  L.spawn(-28.5, 5, 4); L.spawn(-8, 0, -14); L.spawn(8, 0, 14);

  L.prism = new THREE.Vector3(0, 3, 0);
  L.prismAlt = new THREE.Vector3(0, 0, -16); // where the Prism appears in Shrine Defense (the crystal takes the centre)
  L.portals = [[-28, 0, -28], [28, 0, -28], [-28, 0, 28], [28, 0, 29], [0, 0, -29], [0, 0, 29]].map((p) => new THREE.Vector3(...p));
  L.towers = [[11, 0, 7], [-11, 0, 7], [11, 0, -7], [-11, 0, -7], [29, 5, 6], [-29, 5, -6]].map((p) => new THREE.Vector3(...p));
  L.item('mega', 0, 0, -27);
  L.item('charge', -28.5, 5, 10); L.item('charge', 28.5, 5, -10);
  L.item('armor', 28.5, 5, 12); L.item('armor', -28.5, 5, -12);
  L.item('health', 14, 0, 8); L.item('health', -14, 0, -8);
  L.item('health', 0, 0, 16); L.item('health', -20, 0, -14); L.item('health', 20, 0, 14); L.item('health', 0, 0, 27);
  L.env = envShrine;
  return L;
}

function defSkyPalace() {
  const L = newLevel();
  L.name = 'Moonlit Sky Palace';
  L.theme = {
    marble: surf(TEX.marble, { tile: 4, rough: 0.45, metal: 0.05 }),
    crystal: surf(TEX.crystal, { tile: 3, rough: 0.25, metal: 0.2, emissive: 0x6a4ab0, ei: 0.25 }),
    step: surf(TEX.marble, { tile: 1.5, color: 0xf0e4ff, rough: 0.4 }),
    bridge: surf(TEX.wood, { tile: 2, color: 0xffe0f0, rough: 0.6 }),
    pillar: surf(TEX.marble, { tile: 2, color: 0xfff4d8, rough: 0.35, metal: 0.2 }),
    cover: surf(TEX.crystal, { tile: 2, color: 0xffc0e8, rough: 0.2, metal: 0.2, emissive: 0xff60b0, ei: 0.35 }),
    glowCyan: glowMat(0x7fe7ff, 2.6),
    glowPink: glowMat(0xff6fb8, 2.6),
    glowGold: glowMat(0xffd76a, 2.4),
  };
  L.add(-10, -2, -10, 10, 0, 10, 'marble'); L.islands.push([0, 0, 20, 0]);
  L.add(-2, 0, -2, 2, 4, 2, 'crystal');
  L.stairs('z', -1.5, 1.5, 2, 1, 0, 4, 0.75);
  L.add(-8, 0, -8, -6, 1.5, -4, 'cover'); L.add(6, 0, 4, 8, 1.5, 8, 'cover');
  L.add(4, 0, -8, 8, 2.5, -7, 'cover'); L.add(-8, 0, 7, -4, 2.5, 8, 'cover');
  L.add(-8, -2, -34, 8, 0, -18, 'marble'); L.islands.push([0, -26, 16, 0]);
  L.add(-1.5, -0.5, -18, 1.5, 0, -10, 'bridge');
  L.add(-8, -2, 18, 8, 0, 34, 'marble'); L.islands.push([0, 26, 16, 0]);
  L.add(-1.5, -0.5, 10, 1.5, 0, 18, 'bridge');
  L.add(-5, 0, -30, -3, 2.5, -26, 'cover'); L.add(3, 0, -24, 6, 1.5, -22, 'cover');
  L.add(3, 0, 26, 5, 2.5, 30, 'cover'); L.add(-6, 0, 22, -3, 1.5, 24, 'cover');
  for (const [x, z] of [[-8, -34], [7, -34], [-8, 33], [7, 33]]) L.add(x, 0, z, x + 1, 5, z + 1, 'pillar', { noNav: true });
  L.add(18, -2, -8, 34, 3, 8, 'marble'); L.islands.push([26, 0, 16, 3]);
  L.stairs('x', -1.5, 1.5, 18, -1, 0, 3, 1.6);
  L.add(-34, -2, -8, -18, 3, 8, 'marble'); L.islands.push([-26, 0, 16, 3]);
  L.stairs('x', -1.5, 1.5, -18, 1, 0, 3, 1.6);
  L.add(23, 3, -5, 25, 5.5, -3, 'cover'); L.add(27, 3, 0, 29, 4.5, 3, 'cover');
  L.add(-25, 3, 3, -23, 5.5, 5, 'cover'); L.add(-29, 3, -3, -27, 4.5, 0, 'cover');
  for (const [sx, sz] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
    const cx = sx * 22, cz = sz * 22;
    L.add(cx - 5, 5, cz - 5, cx + 5, 6, cz + 5, 'crystal'); L.islands.push([cx, cz, 10, 6]);
    L.add(cx + sx * 1, 6, cz + sz * 3, cx + sx * 4, 7.2, cz + sz * 4, 'cover');
    L.pad(cx - sx * 3.5, 6, cz - sz * 3.5, sx * 5, 0, sz * 5);
    L.trim(cx - 5, cz - 5, cx + 5, cz + 5, 6, 'glowPink');
  }
  L.pad(6, 0, -30, 22, 6, -22); L.pad(31, 3, 6, 22, 6, 22); L.pad(-6, 0, 30, -22, 6, 22); L.pad(-31, 3, -6, -22, 6, -22);
  L.trim(-10, -10, 10, 10, 0, 'glowCyan'); L.trim(-8, -34, 8, -18, 0, 'glowCyan'); L.trim(-8, 18, 8, 34, 0, 'glowCyan');
  L.trim(18, -8, 34, 8, 3, 'glowCyan'); L.trim(-34, -8, -18, 8, 3, 'glowCyan'); L.trim(-2, -2, 2, 2, 4, 'glowGold');

  L.spawn(0, 0, -28); L.spawn(0, 0, 28); L.spawn(28, 3, -2); L.spawn(-28, 3, 2);
  L.spawn(6, 0, 0); L.spawn(-6, 0, 0); L.spawn(22, 6, -22); L.spawn(-22, 6, 22); L.spawn(22, 6, 22); L.spawn(-22, 6, -22);

  L.prism = new THREE.Vector3(0, 4, 0);
  L.prismAlt = new THREE.Vector3(0, 0, -26);
  L.portals = [[0, 0, -31], [0, 0, 31], [31, 3, -3], [-31, 3, 3]].map((p) => new THREE.Vector3(...p));
  L.towers = [[7.5, 0, -2], [-7.5, 0, 2], [2.5, 0, -7.5], [-2.5, 0, 7.5], [0, 0, -24], [0, 0, 24]].map((p) => new THREE.Vector3(...p));
  L.item('mega', 0, 0, 8.8);
  L.item('charge', 22, 6, -22); L.item('charge', -22, 6, 22);
  L.item('armor', 22, 6, 22); L.item('armor', -22, 6, -22);
  L.item('health', 0, 0, -31); L.item('health', 0, 0, 31);
  L.item('health', 30, 3, -4); L.item('health', -30, 3, 4); L.item('health', 6, 0, -3); L.item('health', -6, 0, 3);
  L.env = envSkyPalace;
  return L;
}
const Y_UP = new THREE.Vector3(0, 1, 0);
function defStarHall() {
  const L = newLevel();
  L.name = 'Starlight Corridor';
  L.space = true;
  L.theme = {
    deck: surf(TEX.hull, { tile: 4, rough: 0.5, metal: 0.45 }),
    plate: surf(TEX.hull, { tile: 2, color: 0xd8d0ff, rough: 0.4, metal: 0.5 }),
    step: surf(TEX.hull, { tile: 1.5, color: 0xe8e4ff, rough: 0.45, metal: 0.4 }),
    rib: surf(TEX.marble, { tile: 2, color: 0xe0dcff, rough: 0.3, metal: 0.35 }),
    crate: surf(TEX.crystal, { tile: 2, color: 0xa8c8ff, rough: 0.25, metal: 0.25, emissive: 0x3050c0, ei: 0.35 }),
    shrine: surf(TEX.marble, { tile: 3, color: 0xfff2f8, rough: 0.35, metal: 0.1 }),
    torii: surf(TEX.lacquer, { tile: 3, rough: 0.35, metal: 0.1 }),
    glass: { mat: new THREE.MeshStandardMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.6, depthWrite: false }), tile: 1, cast: false },
    glowCyan: glowMat(0x7fe7ff, 2.6),
    glowPink: glowMat(0xff6fb8, 2.6),
    glowGold: glowMat(0xffd76a, 2.4),
  };
  const X0 = -44, X1 = 56, Z = 11;
  // the corridor floor
  L.add(X0, -1, -Z, X1, 0, Z, 'deck');
  L.add(X0, 0, -Z - 1, X1, 40, -Z + 0.4, 'barrier', { noNav: true }); // invisible force fields keep everyone aboard
  L.add(X0, 0, Z - 0.4, X1, 40, Z + 1, 'barrier', { noNav: true });
  L.add(X1, 0, -Z, X1 + 1, 40, Z, 'barrier', { noNav: true });
  L.add(X0 - 1, 40, -Z - 1, X1 + 1, 41, Z + 1, 'ceiling', { noNav: true });
  for (const s of [-1, 1]) { // glass railings, so the cosmos is always in view
    L.deco(X0, 0, s * (Z - 0.4) - 0.05, X1, 1.3, s * (Z - 0.4) + 0.05, 'glass');
    L.deco(X0, 1.3, s * (Z - 0.4) - 0.12, X1, 1.45, s * (Z - 0.4) + 0.12, 'glowCyan');
    L.deco(X0, 0.01, s * (Z - 1.4) - 0.1, X1, 0.04, s * (Z - 1.4) + 0.1, 'glowPink');
  }
  L.deco(X1 - 0.3, 0, -Z, X1, 12, Z, 'glass');
  // structural ribs, the bones of the corridor
  for (let x = -24; x <= 48; x += 16) {
    for (const s of [-1, 1]) L.add(x - 0.8, 0, s * 10.2, x + 0.8, 10, s * 11.4, 'rib', { noNav: true });
    L.deco(x - 0.6, 10, -Z, x + 0.6, 10.8, Z, 'rib');
    L.deco(x - 0.7, 9.8, -Z + 1, x + 0.7, 10, Z - 1, 'glowCyan');
  }
  // the shrine hill: a grand staircase, a landing, a second flight and a broad plateau wider than the corridor
  const LZ = 14, PZ = 28, PX = -100;
  L.stairs('x', -Z, Z, -44, 1, 0, 4, 0.8, 'shrine');               // first flight: corridor (y0) up to the landing (y4)
  L.add(-62, 0, -LZ, -44, 4, LZ, 'shrine');                         // the landing
  L.stairs('x', -LZ, LZ, -58, 1, 4, 8, 0.8, 'shrine');              // second flight: landing up to the plateau (y8)
  L.add(PX, 0, -PZ, -58, 8, PZ, 'shrine');                          // the plateau
  L.add(-90, 8, -9, -72, 9, 9, 'shrine');                           // the shrine dais
  L.stairs('x', -4, 4, -72, 1, 8, 9, 0.8, 'shrine');
  L.trim(-90, -9, -72, 9, 9, 'glowGold');
  L.trim(PX, -PZ, -58, PZ, 8, 'glowGold');
  L.trim(-62, -LZ, -44, LZ, 4, 'glowGold');
  // force fields round the landing and plateau
  for (const s of [-1, 1]) {
    L.add(-62, 4, s * LZ - (s > 0 ? 0 : 1), -44, 48, s * LZ + (s > 0 ? 1 : 0), 'barrier', { noNav: true });
    L.add(-44.6, 0, s > 0 ? Z : -LZ, -44, 48, s > 0 ? LZ : -Z, 'barrier', { noNav: true });
    L.add(-58.6, 8, s > 0 ? LZ : -PZ, -58, 48, s > 0 ? PZ : -LZ, 'barrier', { noNav: true }); // the plateau's front lip beside the stairs
    L.add(PX, 8, s * PZ - (s > 0 ? 0 : 1), -58, 48, s * PZ + (s > 0 ? 1 : 0), 'barrier', { noNav: true });
    L.deco(-58.5, 8, s > 0 ? LZ : -PZ, -58.1, 9.3, s > 0 ? PZ : -LZ, 'glass');
    L.deco(-58.6, 9.3, s > 0 ? LZ : -PZ, -58, 9.45, s > 0 ? PZ : -LZ, 'glowCyan');
    L.deco(PX, 8, s * (PZ - 0.3) - 0.05, -58, 9.3, s * (PZ - 0.3) + 0.05, 'glass');
    L.deco(-62, 4, s * (LZ - 0.3) - 0.05, -44, 5.3, s * (LZ - 0.3) + 0.05, 'glass');
  }
  L.add(PX - 1, 0, -PZ - 1, PX, 48, PZ + 1, 'barrier', { noNav: true });
  L.add(-44.6, 40, -LZ, -44, 48, LZ, 'barrier', { noNav: true });
  L.add(PX - 1, 48, -PZ - 1, -44, 49, PZ + 1, 'ceiling', { noNav: true });
  // torii gates: one at the foot of the hill, one at the top
  for (const [x, y, w, h] of [[-46, 4, 9, 7], [-63, 8, 10, 8]]) {
    for (const sz of [-1, 1]) L.add(x - 0.3, y, sz * w - 0.3, x + 0.3, y + h, sz * w + 0.3, 'torii', { noNav: true });
    L.deco(x - 0.4, y + h - 1, -w - 1, x + 0.4, y + h - 0.6, w + 1, 'torii'); L.deco(x - 0.5, y + h - 0.2, -w - 1.6, x + 0.5, y + h + 0.2, w + 1.6, 'torii');
  }
  // the shrine pavilion's pillars and roof beams
  for (const [x, z] of [[-88, -7.5], [-88, 7.5], [-74, -7.5], [-74, 7.5]]) L.add(x - 0.4, 9, z - 0.4, x + 0.4, 17, z + 0.4, 'torii', { noNav: true });
  L.deco(-89, 17, -8.5, -73, 17.6, 8.5, 'torii'); L.deco(-89.5, 17.6, -9.2, -72.5, 18, 9.2, 'shrine');
  // stone lanterns lining the plateau
  for (const [x, z] of [[-66, -16], [-66, 16], [-82, -22], [-82, 22], [-96, -8], [-96, 8]]) { L.add(x - 0.5, 8, z - 0.5, x + 0.5, 10, z + 0.5, 'shrine', { noNav: true }); L.deco(x - 0.35, 10, z - 0.35, x + 0.35, 10.6, z + 0.35, 'glowGold'); }
  // side galleries
  L.add(-14, 0, 6.5, -4, 3, Z - 0.4, 'plate'); L.stairs('x', 7, 10.6, -14, -1, 0, 3, 0.75);
  L.add(4, 0, -Z + 0.4, 14, 3, -6.5, 'plate'); L.stairs('x', -10.6, -7, 14, 1, 0, 3, 0.75);
  L.add(24, 0, 6.5, 32, 3, Z - 0.4, 'plate'); L.stairs('x', 7, 10.6, 24, -1, 0, 3, 0.75);
  L.trim(-14, 6.5, -4, Z - 0.4, 3, 'glowPink'); L.trim(4, -Z + 0.4, 14, -6.5, 3, 'glowPink'); L.trim(24, 6.5, 32, Z - 0.4, 3, 'glowPink');
  L.pad(-2, 0, 8.6, -8, 3, 8.6); L.pad(2, 0, -8.6, 8, 3, -8.6); L.pad(34, 0, 8.6, 28, 3, 8.6);
  // cargo cover down the corridor
  const crate = (x, z, w, d, h) => L.add(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, 'crate');
  crate(-28, -5, 2, 2, 1.4); crate(-27, 4.5, 2, 3, 1.4); crate(-20, -1, 1.6, 1.6, 2.6);
  crate(-8, -4, 2, 2, 1.4); crate(-6, 2, 1.6, 1.6, 2.6);
  crate(5, 3, 2, 2, 1.4); crate(7, 0, 1.6, 1.6, 2.6);
  crate(18, -2, 2, 4, 1.6); crate(19, 5, 1.6, 1.6, 2.6); crate(26, -7, 2, 2, 1.4); crate(34, 0, 2, 2, 2.6);
  crate(40, -6, 2, 2, 1.4); crate(41, 6, 2, 2, 1.4); crate(46, 0, 1.6, 3, 1.4);
  for (const [x, z] of [[-4, 0], [4, -3]]) L.deco(x - 0.5, 0, z - 0.5, x + 0.5, 0.05, z + 0.5, 'glowCyan');

  L.spawn(-66, 8, -6); L.spawn(-66, 8, 6); L.spawn(-75, 8, -15); L.spawn(-75, 8, 15); L.spawn(-50, 4, -9); L.spawn(-50, 4, 9);
  L.spawn(-30, 0, 0); L.spawn(-20, 0, 6); L.spawn(-9, 3, 8.6); L.spawn(9, 3, -8.6); L.spawn(0, 0, -6); L.spawn(0, 0, 7);
  L.spawn(14, 0, 0); L.spawn(25, 0, 0); L.spawn(28, 3, 8.6); L.spawn(32, 0, -8); L.spawn(45, 0, -6); L.spawn(50, 0, 5);

  L.prism = new THREE.Vector3(0, 0, 0);
  L.prismAlt = new THREE.Vector3(-22, 0, -6);
  L.shrine = new THREE.Vector3(-81, 9, 0); // where the crystal stands in Shrine Defense: atop the hill
  L.light = { axis: new THREE.Vector3(1, 0, 0), r0: 130, r1: 24, half: LZ };
  L.portals = [[52, 0, -6], [52, 0, 6], [53.5, 0, 0]].map((p) => new THREE.Vector3(...p));
  // defences are thickest round the shrine and thin out down the corridor towards the dark
  L.towers = [[-66, 8, -10], [-66, 8, 10], [-76, 8, -20], [-76, 8, 20], [-93, 8, -14], [-93, 8, 14], // the plateau
    [-50, 4, -11.5], [-50, 4, 11.5],                                                                 // the landing
    [-34, 0, -8], [-34, 0, 8], [-16, 0, -8], [-9, 3, 9.6]].map((p) => new THREE.Vector3(...p));      // the corridor
  L.bells = [[-61, 8, -4], [-61, 8, 4], [-47, 4, 0]].map((p) => new THREE.Vector3(...p));
  // the pavilion's offering box, and two little waterfalls flanking the shrine
  L.add(-75.7, 9, -1.3, -74.7, 9.95, 1.3, 'rockC', { noNav: true });
  L.falls = [{ x: -84, y: 8, z: -18.4, dir: [0, 1], w: 3, h: 6.5, pl: 4.4, pw: 7 }, { x: -84, y: 8, z: 18.4, dir: [0, -1], w: 3, h: 6.5, pl: 4.4, pw: 7 }];
  for (const F of L.falls) addFallCliff(L, F);
  L.item('mega', 46, 0, 4);
  L.item('charge', -9, 3, 7.5); L.item('charge', 28, 3, 9);
  L.item('armor', 9, 3, -7.5); L.item('armor', 30, 0, -9);
  L.item('health', -70, 8, -24); L.item('health', -70, 8, 24); L.item('health', -52, 4, 0); L.item('health', -18, 0, 4); L.item('health', 0, 0, -9);
  L.item('health', 12, 0, 5); L.item('health', 22, 0, -4); L.item('health', 38, 0, 8);
  L.env = envStarHall;
  return L;
}
function envStarHall(L, group) {
  scene.fog = new THREE.Fog(0x0a0a26, 90, 340);
  const sunDir = new THREE.Vector3(-0.7, 0.35, 0.4);
  group.add(skyDome(0x02020a, 0x0c0a2a, 0x050318, sunDir, 0xffd0f0, 400));
  group.add(new THREE.HemisphereLight(0xb8c0ff, 0x302050, 1.15));
  const star = new THREE.DirectionalLight(0xfff0ff, 2.2);
  star.position.copy(sunDir).multiplyScalar(60).add(new THREE.Vector3(0, 20, 0));
  configShadow(star, 60);
  group.add(star, star.target);
  for (let x = -40; x <= 48; x += 16) { const pl = new THREE.PointLight(x < -30 ? 0xffc0e0 : 0x80d8ff, 30, 26, 2); pl.position.set(x + 8, 8, 0); group.add(pl); }
  for (const [x, y, z, i, r] of [[-81, 20, 0, 90, 40], [-52, 14, 0, 40, 26], [-70, 16, -18, 30, 26], [-70, 16, 18, 30, 26]]) { const sh = new THREE.PointLight(0xffd6a0, i, r, 2); sh.position.set(x, y, z); group.add(sh); }
  // the cosmos: stars, nebulae, a ringed planet and a distant galaxy, all following the camera
  const sky = new THREE.Group();
  sky.userData.followCam = new THREE.Vector3();
  const n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(780);
    pos.set([v.x, v.y, v.z], i * 3);
    cc.set(pick([0xffffff, 0xffffff, 0xd8e0ff, 0xffe0f0, 0xfff0c8, 0xb8d0ff])).multiplyScalar(rand(0.5, 1));
    col.set([cc.r, cc.g, cc.b], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  sky.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false })));
  for (let i = 0; i < 9; i++) { // nebula clouds
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TEX.cloud, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: pick([0xb060ff, 0xff60b0, 0x4080ff, 0x60e0ff, 0xff8060]), opacity: rand(0.35, 0.7) }));
    const v = new THREE.Vector3(rand(-1, 1), rand(-0.5, 0.8), rand(-1, 1)).normalize().multiplyScalar(700);
    m.position.copy(v); m.lookAt(0, 0, 0); m.rotateZ(rand(0, 6)); m.scale.setScalar(rand(400, 800));
    sky.add(m);
  }
  const planet = new THREE.Mesh(new THREE.SphereGeometry(90, 40, 30), new THREE.MeshStandardMaterial({ map: TEX.night, color: 0xffa0d8, roughness: 0.9, emissive: 0x401040, emissiveIntensity: 0.4, fog: false }));
  planet.position.set(-420, 160, 380);
  const prings = new THREE.Mesh(new THREE.RingGeometry(120, 200, 64), new THREE.MeshBasicMaterial({ color: 0xffd0e8, transparent: true, opacity: 0.45, side: THREE.DoubleSide, fog: false, depthWrite: false }));
  prings.position.copy(planet.position); prings.rotation.set(1.2, 0.3, 0.2);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 18), new THREE.MeshStandardMaterial({ color: 0xc8d8ff, roughness: 1, fog: false }));
  moon.position.set(300, -120, -480);
  sky.add(planet, prings, moon);
  const gal = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: (TEX.galaxy ||= galaxyTex()), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  gal.position.set(520, 300, 260); gal.lookAt(0, 0, 0); gal.rotateZ(0.6); gal.scale.set(380, 220, 1);
  sky.add(gal);
  group.add(sky);
  // meteors tumbling past, and shooting stars streaking across the sky
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a6a8a, roughness: 0.95, flatShading: true });
  const fx = new THREE.Group();
  const rocks = [];
  for (let i = 0; i < 22; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(2, 9), 0), rockMat);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: pick([0xff9a50, 0xffc070, 0x90d0ff]), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    r.userData = { tail, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)), vel: new THREE.Vector3() };
    fx.add(r, tail);
    rocks.push(r);
    resetRock(r, true);
  }
  function resetRock(r, init) {
    const side = Math.random() < 0.5 ? -1 : 1;
    r.position.set(init ? rand(-300, 300) : -side * 340, rand(-80, 120), side * rand(70, 260) * (Math.random() < 0.5 ? 1 : -1));
    r.userData.vel.set(side * rand(12, 34), rand(-4, 2), rand(-4, 4));
    const t = r.userData.tail;
    t.scale.set(r.geometry.parameters.radius * 0.8, r.geometry.parameters.radius * rand(5, 9), r.geometry.parameters.radius * 0.8);
    t.material.opacity = rand(0.15, 0.4);
  }
  const shoots = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 1, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.userData = { t: rand(0, 4), life: 0, vel: new THREE.Vector3() };
    fx.add(s); shoots.push(s);
  }
  fx.userData.tick = (o, dt) => {
    for (const r of rocks) {
      const u = r.userData;
      r.position.addScaledVector(u.vel, dt);
      r.rotation.x += u.spin.x * dt; r.rotation.y += u.spin.y * dt; r.rotation.z += u.spin.z * dt;
      u.tail.position.copy(r.position).addScaledVector(u.vel.clone().normalize(), -u.tail.scale.y * 0.5);
      u.tail.quaternion.setFromUnitVectors(Y_UP, u.vel.clone().normalize());
      if (Math.abs(r.position.x) > 360) resetRock(r);
    }
    for (const s of shoots) {
      const u = s.userData;
      if (u.life > 0) {
        u.life -= dt;
        s.position.addScaledVector(u.vel, dt);
        s.material.opacity = Math.min(1, u.life * 2) * 0.9;
        if (u.life <= 0) { s.material.opacity = 0; u.t = rand(0.6, 3.5); }
      } else if ((u.t -= dt) <= 0) {
        const a = rand(0, Math.PI * 2), el = rand(0.15, 0.9), d = 500;
        s.position.set(Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d, Math.sin(a) * Math.cos(el) * d);
        u.vel.set(rand(-1, 1), rand(-0.6, -0.1), rand(-1, 1)).normalize().multiplyScalar(rand(260, 420));
        s.quaternion.setFromUnitVectors(Y_UP, u.vel.clone().normalize().negate());
        s.scale.set(rand(0.6, 1.4), rand(40, 90), rand(0.6, 1.4));
        s.material.color.set(pick([0xffffff, 0xffe0f8, 0xc8e8ff, 0xfff0b0]));
        u.life = rand(0.5, 0.9);
      }
    }
  };
  group.add(fx);
  // the pavilion becomes a proper shrine: sacred rope, the great bell over the offering box, and springs either side
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd27a, roughness: 0.25, metalness: 0.9, emissive: 0x6a4a10, emissiveIntensity: 0.5 });
  shimenawa(group, [-74.1, 16.4, -7.1], [-74.1, 16.4, 7.1]);
  shrineBell(group, -72.2, 17.3, 0, 9.9, 1.3, gold);
  offeringBox(group, -75.2, 9, 0, Math.PI / 2, 2.6, gold);
  for (const F of L.falls) waterFeature(group, F);
}
function galaxyTex() {
  return canvasTex((g, s) => {
    g.clearRect(0, 0, s, s);
    const cx = s / 2, cy = s / 2;
    for (let i = 0; i < 1400; i++) {
      const arm = i % 2, t = rand(0, 1), a = t * 7 + arm * Math.PI + rand(-0.35, 0.35), r = t * s * 0.46;
      g.fillStyle = `rgba(${pick(['255,220,255', '200,210,255', '255,240,220'])},${(1 - t) * 0.5 + 0.1})`;
      g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, rand(0.5, 2.2) * (1.2 - t), 0, 7); g.fill();
    }
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, s * 0.18);
    gr.addColorStop(0, 'rgba(255,240,255,0.9)'); gr.addColorStop(1, 'rgba(255,200,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  });
}
const LEVELS = [defShrine, defSkyPalace, defStarHall];

/* ---------------- environments ---------------- */
function skyDome(top, mid, bot, sunDir, sunColor, sunSize) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, bot: { value: new THREE.Color(bot) },
      sunDir: { value: sunDir.clone().normalize() }, sunColor: { value: new THREE.Color(sunColor) }, sunSize: { value: sunSize },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, mid, bot, sunColor, sunDir; uniform float sunSize; varying vec3 vP;
      void main(){
        float h = vP.y;
        vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.55)) : mix(mid, bot, pow(-h, 0.45));
        float s = max(dot(normalize(vP), sunDir), 0.0);
        c += sunColor * (pow(s, sunSize) * 1.4 + pow(s, 8.0) * 0.25);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  m.renderOrder = -10;
  m.userData.isSky = true;
  return m;
}
/* ---------------- Sakura Shrine dressing: trees, halls, bells, gardens, a waterfall ---------------- */
let SHRINE_TEX = null;
function shrineTex() {
  if (SHRINE_TEX) return SHRINE_TEX;
  SHRINE_TEX = {
    sand: canvasTex((g, s) => { // raked gravel: soft parallel furrows
      speckle(g, s, '#ece2cf', 16);
      for (let y = 0; y < s; y += 8) {
        g.fillStyle = 'rgba(150,125,95,0.22)'; g.fillRect(0, y, s, 2);
        g.fillStyle = 'rgba(255,255,245,0.35)'; g.fillRect(0, y + 3, s, 2);
      }
    }),
    roof: canvasTex((g, s) => { // rows of dark kawara tiles
      g.fillStyle = '#3d4152'; g.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 16) {
        const gr = g.createLinearGradient(x, 0, x + 16, 0);
        gr.addColorStop(0, '#2a2d3a'); gr.addColorStop(0.5, '#5d6278'); gr.addColorStop(1, '#2a2d3a');
        g.fillStyle = gr; g.fillRect(x, 0, 16, s);
      }
      for (let y = 0; y < s; y += 32) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, s, 3); }
    }),
    shoji: canvasTex((g, s) => { // glowing paper screens in a wooden lattice
      g.fillStyle = '#fff3dc'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#5a3a26';
      for (let x = 0; x <= s; x += s / 4) g.fillRect(x - 3, 0, 6, s);
      for (let y = 0; y <= s; y += s / 6) g.fillRect(0, y - 2, s, 4);
      g.fillRect(0, s * 0.83, s, s * 0.17);
      g.fillStyle = '#7a5236'; g.fillRect(0, 0, 8, s); g.fillRect(s - 8, 0, 8, s);
    }),
    bark: canvasTex((g, s) => {
      speckle(g, s, '#5a3d36', 22);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rand(20, 60)},${rand(10, 30)},${rand(10, 30)},0.5)`; g.fillRect(rand(0, s), 0, rand(1, 4), s); }
      for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(150,120,110,0.35)'; g.fillRect(0, rand(0, s), s, rand(1, 3)); }
    }),
    stone: canvasTex((g, s) => {
      speckle(g, s, '#8e8a8c', 40);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,130,70,${rand(0.1, 0.35)})`; g.beginPath(); g.arc(rand(0, s), rand(0, s), rand(4, 18), 0, Math.PI * 2); g.fill(); }
    }),
    fall: canvasTex((g, s) => { // streaks of falling water
      g.clearRect(0, 0, s, s);
      for (let i = 0; i < 140; i++) {
        const x = rand(0, s), w = rand(1, 5), l = rand(20, 120), y = rand(-l, s);
        const gr = g.createLinearGradient(0, y, 0, y + l);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(${rand(200, 255)},${rand(235, 255)},255,${rand(0.4, 0.9)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x, y, w, l); g.fillRect(x, y + s, w, l); g.fillRect(x, y - s, w, l);
      }
    }),
    pond: canvasTex((g, s) => { // shimmering caustics
      g.fillStyle = '#3aa6c8'; g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(200,250,255,0.35)'; g.lineWidth = 2;
      for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rand(0, s), rand(0, s), rand(8, 30), rand(4, 14), rand(0, 3), 0, Math.PI * 2); g.stroke(); }
    }),
  };
  return SHRINE_TEX;
}
const shrineStd = (map, o = {}) => new THREE.MeshStandardMaterial({ map, color: o.color ?? 0xffffff, roughness: o.r ?? 0.8, metalness: o.m ?? 0.05, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat, transparent: !!o.opacity, opacity: o.opacity ?? 1 });
function rockMesh(w, h, d, mat) { // a lumpy boulder that fills a w×h×d box
  const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = rand(0.82, 1.12); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(w / 2, h / 2, d / 2);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const BLOSSOM_MATS = [];
function sakuraTree(x, z, s = 1, y0 = 0) { // a gnarled trunk, spreading branches and a cloud of blossom
  const T = shrineTex();
  if (!BLOSSOM_MATS.length) for (const [c, e] of [[0xffb3d6, 0xff70b0], [0xffd0e4, 0xff8fc0], [0xfff0f6, 0xffb0d0]]) BLOSSOM_MATS.push(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: e, emissiveIntensity: 0.14, flatShading: true }));
  const g = new THREE.Group(), barkM = shrineStd(T.bark, { r: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 1.0 * s, 10 * s, 9), barkM);
  trunk.position.y = 5 * s; trunk.rotation.z = rand(-0.08, 0.08); trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 4; i++) { // branches fanning out of the crown
    const a = (i / 4) * Math.PI * 2 + rand(-0.4, 0.4), len = rand(4, 6) * s;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.45 * s, len, 7), barkM);
    br.position.set(Math.cos(a) * len * 0.35, 9.5 * s + len * 0.3, Math.sin(a) * len * 0.35);
    br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); br.castShadow = true; g.add(br);
  }
  for (let i = 0; i < 14; i++) {
    const a = rand(0, Math.PI * 2), r = rand(0, 5) * s;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(2.2, 3.6) * s, 1), pick(BLOSSOM_MATS));
    b.position.set(Math.cos(a) * r, rand(11, 15.5) * s - r * 0.25, Math.sin(a) * r);
    b.scale.y = 0.75; b.castShadow = true; g.add(b);
  }
  g.position.set(x, y0, z);
  g.rotation.y = rand(0, Math.PI * 2);
  return g;
}
function shrineRoof(group, x0, x1, z0, z1, yEave, yRidge, mat) { // a lean-to roof with upturned eaves, sloping up to the wall
  const dir = Math.sign(x1 - x0), w = Math.abs(x1 - x0);
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.25); sh.quadraticCurveTo(w * 0.15, -0.15, w * 0.45, (yRidge - yEave) * 0.42);
  sh.quadraticCurveTo(w * 0.8, (yRidge - yEave) * 0.85, w, yRidge - yEave);
  sh.lineTo(w, yRidge - yEave + 0.45); sh.quadraticCurveTo(w * 0.8, (yRidge - yEave) * 0.85 + 0.45, w * 0.45, (yRidge - yEave) * 0.42 + 0.42);
  sh.quadraticCurveTo(w * 0.15, 0.3, 0, 0.6); sh.lineTo(0, 0.25);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false, curveSegments: 10 });
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x0, yEave, z0);
  if (dir < 0) { m.scale.x = -1; m.material = mat.clone(); m.material.side = THREE.DoubleSide; }
  m.castShadow = m.receiveShadow = true;
  group.add(m);
}
function braidedRope(len, r, cols) { // three twisted strands, hanging straight down from y=0 to y=-len
  const g = new THREE.Group();
  cols.forEach((c, k) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * len * 5 + (k / cols.length) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r * 0.55, -t * len, Math.sin(a) * r * 0.55)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r * 0.55, 6), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    m.castShadow = true; g.add(m);
  });
  return g;
}
// the great shrine bell (suzu): a huge golden bell on a thick braided rope that you shake after making an offering
function shrineBell(group, x, yTop, z, yRope, size, gold) {
  const piv = new THREE.Group(); piv.position.set(x, yTop, z);
  const hang = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), gold); hang.position.y = -0.25; piv.add(hang);
  const ringT = new THREE.Mesh(new THREE.TorusGeometry(0.22 * size, 0.06 * size, 8, 18), gold); ringT.position.y = -0.5; piv.add(ringT);
  const bell = new THREE.Group(); bell.position.y = -0.55 - 0.95 * size; piv.add(bell);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(size, 28, 20), gold); shell.scale.y = 0.92; shell.castShadow = true; bell.add(shell);
  const band = new THREE.Mesh(new THREE.TorusGeometry(size * 1.0, 0.05 * size, 8, 40), gold); band.rotation.x = Math.PI / 2; bell.add(band);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(size * 1.3, 0.07 * size, size * 1.5), new THREE.MeshBasicMaterial({ color: 0x1a0e04 })); slit.position.y = -size * 0.55; bell.add(slit);
  for (const sx of [-1, 1]) { const hole = new THREE.Mesh(new THREE.CircleGeometry(0.14 * size, 12), new THREE.MeshBasicMaterial({ color: 0x1a0e04 })); hole.position.set(sx * size * 0.65, -size * 0.55, 0); hole.rotation.y = sx * Math.PI / 2; hole.scale.y = 0.35; bell.add(hole); }
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xffe9a0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  glint.scale.setScalar(size * 3.2); bell.add(glint);
  // the rope: red, white and purple, braided, with a tassel at the bottom
  const ropeTop = bell.position.y - size * 0.9, len = Math.max(1, yTop + ropeTop - yRope);
  const rope = new THREE.Group(); rope.position.y = ropeTop; piv.add(rope);
  rope.add(braidedRope(len, 0.2 * size, [0xd8202a, 0xffffff, 0x7a3ab8]));
  for (let k = 0; k < 3; k++) { // cloth streamers twisting down alongside it
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * size, len * 0.92), new THREE.MeshStandardMaterial({ color: [0xd8202a, 0xffffff, 0x7a3ab8][k], roughness: 0.9, side: THREE.DoubleSide }));
    const a = (k / 3) * Math.PI * 2; st.position.set(Math.cos(a) * 0.2 * size, -len * 0.46, Math.sin(a) * 0.2 * size); st.rotation.y = a; rope.add(st);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.26 * size, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd8202a, roughness: 0.8 })); knot.position.y = -len; rope.add(knot);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.24 * size, 0.7 * size, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd76a, roughness: 0.7, side: THREE.DoubleSide })); tassel.position.y = -len - 0.38 * size; rope.add(tassel);
  group.add(piv);
  const B = { piv, rope, x, z, yRope, yTop, sw: 0, vel: 0, cd: 0, size };
  piv.userData.tick = (o, dt, t) => {
    B.cd -= dt;
    if (B.cd <= 0 && G.actors) for (const a of G.actors) { // tug the rope as you pass through it
      if (!a.alive || Math.abs(a.pos.x - x) > 0.9 || Math.abs(a.pos.z - z) > 0.9 || a.pos.y > yRope + 2 || a.pos.y + 2 < yRope) continue;
      const sp = Math.hypot(a.vel.x, a.vel.z);
      if (sp < 1) continue;
      ringShrineBell(B, a.vel.x / sp, a.vel.z / sp);
      break;
    }
    B.vel += (-B.sw * 14 - B.vel * 1.6) * dt; B.sw += B.vel * dt; // a damped swing
    piv.rotation.x = B.sw * B.dz + Math.sin(t * 0.9) * 0.008; piv.rotation.z = -B.sw * B.dx;
    rope.rotation.x = B.sw * B.dz * 1.6; rope.rotation.z = -B.sw * B.dx * 1.6;
  };
  B.dx = 0; B.dz = 1;
  return B;
}
function ringShrineBell(B, dx, dz) {
  G.bellRings = (G.bellRings || 0) + 1;
  B.cd = 1.1; B.vel += 1.1; B.dx = dx; B.dz = dz;
  const at = tv.set(B.x, B.yTop - 0.6 - B.size, B.z);
  play('suzu', nearCam(at, 50) ? at : null, 1);
  for (let k = 0; k < 18; k++) spawnPart(at, bv.set(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(0.4, 0.8), rand(0.06, 0.12), pick([0xffe27a, 0xffffff, 0xffb0d8]));
  ring(tv.set(B.x, B.yTop - 0.6 - B.size * 1.8, B.z), 0xffe27a, 0.4, 3.2, 0.6, 0);
}
function offeringBox(group, x, y, z, rotY, w, gold) { // saisen-bako: a wooden box with a slatted lid that takes the coins
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x6a3a1e, roughness: 0.7 }), dark = new THREE.MeshStandardMaterial({ color: 0x2a160a, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 1.0), wood); body.position.y = 0.45; body.castShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.08, 1.12), dark); lid.position.y = 0.92; g.add(lid);
  for (let k = 0; k < 7; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.07, 0.07), gold); sl.position.set(0, 0.99, -0.42 + k * 0.14); sl.rotation.x = 0.5; g.add(sl); }
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 1.04), gold); c.position.set(sx * w / 2, 0.46, 0); g.add(c); }
  const crest = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), gold); crest.position.set(0, 0.5, 0.51); g.add(crest);
  g.position.set(x, y, z); g.rotation.y = rotY; group.add(g);
}
function shimenawa(group, A, B) { // the sacred straw rope, sagging between two posts, with zigzag paper streamers
  const pts = [], rotY = Math.atan2(B[0] - A[0], B[2] - A[2]) - Math.PI / 2;
  for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(A[0] + (B[0] - A[0]) * t, A[1] - Math.sin(t * Math.PI) * 0.55, A[2] + (B[2] - A[2]) * t)); }
  const straw = new THREE.MeshStandardMaterial({ color: 0xe8d29a, roughness: 0.9 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.22, 10), straw); tube.castShadow = true; group.add(tube);
  for (let i = 0; i < 3; i++) { // twisted straw tufts hanging off it
    const t = (i + 1) / 4, p = pts[Math.round(t * 20)];
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 6), straw); tuft.position.set(p.x, p.y - 0.45, p.z); tuft.rotation.x = Math.PI; group.add(tuft);
  }
  const paper = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.15 });
  for (let i = 0; i < 4; i++) { // shide: folded paper lightning
    const t = (i + 0.5) / 4, p = pts[Math.round(t * 20)], sd = new THREE.Group();
    for (let k = 0; k < 4; k++) { const pc = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.24), paper); pc.position.set((k % 2 ? 0.08 : -0.08), -0.12 - k * 0.2, 0); sd.add(pc); }
    sd.position.set(p.x, p.y - 0.15, p.z); sd.rotation.y = rotY; group.add(sd);
  }
}
function shrineHonden(group, x, y, z, post, eave, gold, lacquer, roofM) { // the stage becomes the main shrine: posts, a gabled roof and its front dressing
  const roof = new THREE.Group(); roof.position.set(x, 0, z); roof.rotation.y = -Math.PI / 2; group.add(roof); // local x -> world z
  shrineRoof(roof, eave, 0, -eave - 0.4, eave + 0.4, y + 6.6, y + 9.6, roofM);
  shrineRoof(roof, -eave, 0, -eave - 0.4, eave + 0.4, y + 6.6, y + 9.6, roofM);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry((eave + 0.6) * 2, 0.5, 0.7), roofM); ridge.position.set(x, y + 10.05, z); group.add(ridge);
  for (let k = -2; k <= 2; k++) { const kg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0xc89a5a, roughness: 0.6 })); kg.rotation.x = Math.PI / 2; kg.position.set(x + k * 2.2, y + 10.45, z); group.add(kg); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 10), gold); cap.rotation.x = Math.PI / 2; cap.position.set(x + k * 2.2, y + 10.45, z + 0.8); group.add(cap); } // katsuogi logs on the ridge
  for (const sx of [-1, 1]) { const chigi = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.3), new THREE.MeshStandardMaterial({ color: 0xc89a5a, roughness: 0.6 })); chigi.position.set(x + sx * (eave + 0.4), y + 10.6, z); chigi.rotation.z = sx * 0.5; group.add(chigi); } // crossed chigi at the gable ends
  for (const sz of [-1, 1]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(post * 2 + 1, 0.5, 0.45), lacquer); beam.position.set(x, y + 6.55, z + sz * post); beam.castShadow = true; group.add(beam); }
  for (const sx of [-1, 1]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, post * 2 + 1), lacquer); beam.position.set(x + sx * post, y + 6.55, z); group.add(beam); }
  shimenawa(group, [x - post + 0.3, y + 6.1, z + post - 0.1], [x + post - 0.3, y + 6.1, z + post - 0.1]);
  shrineBell(group, x, y + 6.9, z + post + 1.2, y + 0.9, 1.1, gold);
  offeringBox(group, x, y, z + post - 1.0, 0, 2.6, gold);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 0.1), new THREE.MeshStandardMaterial({ color: 0x2a160a, roughness: 0.6 })); sign.position.set(x, y + 7.55, z + post + 0.3); group.add(sign); // the shrine's name plaque
  const signF = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.1), gold); signF.position.set(x, y + 7.55, z + post + 0.36); group.add(signF);
}
// A rocky spring: water spills over a little cliff into a koi pond. F = { x, y, z, dir: [dx, dz] the way the water flows, w, h, pl, pw }
function waterFeature(group, F) {
  const T = shrineTex(), stone = shrineStd(T.stone, { r: 0.95, flat: true });
  const g = new THREE.Group(); g.position.set(F.x, F.y, F.z); g.rotation.y = Math.atan2(F.dir[0], F.dir[1]); group.add(g); // local +z = downstream
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  const hw = F.w / 2;
  for (const sx of [-1, 1]) for (let y = 0.5; y < F.h; y += rand(1.0, 1.4)) { // craggy rocks either side of the fall, wider at the base
    const spread = 0.8 + (1 - y / F.h) * 1.6;
    for (let x = hw + 0.4; x < hw + 0.4 + spread; x += rand(0.9, 1.3)) {
      const r = rockMesh(rand(1.2, 1.8), rand(1.1, 1.6), rand(1.0, 1.5), stone); r.rotation.set(rand(-0.3, 0.3), rand(0, 3), rand(-0.3, 0.3));
      add(r, sx * x, y, rand(-1.0, -0.6));
    }
  }
  for (let z = -1.5; z <= -0.3; z += 0.6) for (let x = -hw - 0.4; x <= hw + 0.4; x += 1.0) add(rockMesh(rand(1.2, 1.7), rand(1.0, 1.4), 1.2, stone), x, rand(0.4, F.h - 0.6), z - 0.2); // the rock face behind the water
  for (let x = -hw - 0.2; x <= hw + 0.2; x += 0.9) add(rockMesh(rand(1.1, 1.5), rand(0.7, 1.0), 1.4, stone), x, F.h + 0.1, -0.7); // the lip it pours over
  const moss = new THREE.MeshStandardMaterial({ color: 0x6aa04a, roughness: 1, flatShading: true });
  for (let k = 0; k < 10; k++) add(new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.25, 0.5), 0), moss), rand(-hw - 1.6, hw + 1.6), rand(0.3, F.h + 0.4), rand(-0.5, 0)).scale.y = 0.5;
  const fallMat = new THREE.MeshBasicMaterial({ map: T.fall.clone(), color: 0xe8fbff, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
  fallMat.map.needsUpdate = true;
  const fallMat2 = fallMat.clone(); fallMat2.map = T.fall.clone(); fallMat2.map.needsUpdate = true; fallMat2.blending = THREE.AdditiveBlending; fallMat2.opacity = 0.5;
  for (const [mat, dz, sp] of [[fallMat, 0.0, 1.3], [fallMat2, 0.1, 2.1]]) {
    mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
    mat.map.repeat.set(F.w / 4, F.h / 8);
    const sheet = add(new THREE.Mesh(new THREE.PlaneGeometry(F.w, F.h + 0.3), mat), 0, F.h / 2, dz - 0.05);
    sheet.userData.tick = (o, dt) => { mat.map.offset.y += dt * sp; };
  }
  add(new THREE.Mesh(new THREE.PlaneGeometry(F.w + 0.2, F.h + 0.3), new THREE.MeshStandardMaterial({ color: 0x5ab8d8, roughness: 0.15, metalness: 0.2, emissive: 0x1a5a78, emissiveIntensity: 0.5 })), 0, F.h / 2, -0.2);
  // the pond
  const pondTex = T.pond.clone(); pondTex.needsUpdate = true; pondTex.wrapS = pondTex.wrapT = THREE.RepeatWrapping; pondTex.repeat.set(F.pw / 6, F.pl / 4);
  const pond = add(new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: pondTex, color: 0xb8f0ff, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.92, emissive: 0x0a3a50, emissiveIntensity: 0.4 })), 0, 0.06, F.pl / 2 - 0.3);
  pond.rotation.x = -Math.PI / 2; pond.scale.set(F.pw / 2, F.pl / 2 + 0.3, 1);
  pond.userData.tick = (o, dt, t) => { pondTex.offset.x = Math.sin(t * 0.3) * 0.05; pondTex.offset.y += dt * 0.03; };
  const rim = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0), stone, 48), M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), e = new THREE.Euler();
  let rn = 0;
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    if (Math.sin(a) < -0.6) continue; // open at the back, where the fall pours in
    sc.set(rand(1, 1.5), rand(0.6, 0.9), rand(1, 1.4)); q.setFromEuler(e.set(rand(0, 3), rand(0, 3), 0));
    rim.setMatrixAt(rn++, M.compose(tv.set(Math.cos(a) * (F.pw / 2 + 0.15), 0.12, F.pl / 2 - 0.3 + Math.sin(a) * (F.pl / 2 + 0.45)), q, sc));
  }
  rim.count = rn; rim.castShadow = true; g.add(rim);
  // irises and reeds round the edge
  const iris = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true, emissive: 0x201040, emissiveIntensity: 0.4 }), 60), C = new THREE.Color();
  for (let k = 0; k < 60; k++) {
    const a = rand(-0.3, Math.PI + 0.3), r = 1.12;
    iris.setMatrixAt(k, M.makeScale(1, 1.6, 1).setPosition(Math.cos(a) * (F.pw / 2) * r, rand(0.25, 0.75), F.pl / 2 - 0.3 + Math.sin(a) * (F.pl / 2 + 0.3) * r));
    iris.setColorAt(k, C.set(pick([0x7a5aff, 0xb08aff, 0xffffff, 0xff8fc8])));
  }
  g.add(iris);
  const koi = [];
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xff7a2a : 0xffffff, roughness: 0.4 })); body.scale.set(0.6, 0.45, 1.6); f.add(body);
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xffffff : 0xff4a1a })); spot.position.set(0, 0.05, 0.08); spot.scale.set(0.9, 0.6, 1.2); f.add(spot);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), body.material); tail.rotation.x = -Math.PI / 2; tail.position.z = 0.38; f.add(tail);
    koi.push({ f, ph: rand(0, 6), sp: rand(0.35, 0.6), r: rand(0.35, 0.75) }); g.add(f);
  }
  const host = add(new THREE.Object3D(), 0, 0, 0), P = new THREE.Vector3();
  host.userData.tick = (o, dt, t) => {
    for (const K of koi) {
      const a = t * K.sp + K.ph;
      K.f.position.set(Math.cos(a) * K.r * F.pw / 2, 0.0, F.pl / 2 - 0.3 + Math.sin(a) * K.r * F.pl / 2);
      K.f.rotation.y = -a; K.f.children[2].rotation.y = Math.sin(t * 8 + K.ph) * 0.5;
    }
    if (G.state !== 'paused' && Math.random() < 0.7 && nearCam(g.position, 50)) { // spray where the fall meets the pond
      P.set(rand(-hw, hw), 0.2, 0.3); g.localToWorld(P);
      const d = F.dir;
      spawnPart(P, bv.set(d[0] * rand(0.5, 2.2) + rand(-1, 1), rand(1.5, 3.5), d[1] * rand(0.5, 2.2) + rand(-1, 1)), rand(0.4, 0.8), rand(0.06, 0.13), Math.random() < 0.7 ? 0xffffff : 0xbff4ff, 0.6);
    }
  };
  const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xe8fbff, transparent: true, opacity: 0.3, depthWrite: false }));
  mist.scale.set(F.w * 2.2, 2.4, 1); add(mist, 0, 0.9, 0.8);
}
function dressShrine(L, group) {
  const T = shrineTex();
  const stone = shrineStd(T.stone, { r: 0.95, flat: true }), lacquer = new THREE.MeshStandardMaterial({ color: 0xc4303c, roughness: 0.35 });
  const roofM = shrineStd(T.roof, { r: 0.55, m: 0.25 }), gold = new THREE.MeshStandardMaterial({ color: 0xffd27a, roughness: 0.25, metalness: 0.9, emissive: 0x6a4a10, emissiveIntensity: 0.3 });
  const add = (m, x, y, z) => { m.position.set(x, y, z); group.add(m); return m; };
  // sakura trees: the four great trunks inside, and a grove beyond the walls whose crowns spill over them
  for (const [x, z] of L.trees) group.add(sakuraTree(x, z, 1.15));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + rand(-0.08, 0.08), r = rand(36, 44);
    group.add(sakuraTree(Math.cos(a) * r, Math.sin(a) * r, rand(1.25, 1.7)));
  }
  // the two halls: roofs over the verandas, red lacquer beams, and hanging paper lanterns
  shrineRoof(group, 23.8, 33, -19.6, 19.6, 12.2, 15.6, roofM);
  shrineRoof(group, -23.8, -33, -19.6, 19.6, 12.2, 15.6, roofM);
  for (const sx of [-1, 1]) for (const z of [-13, -4.5, 4.5, 13]) {
    const lan = add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), new THREE.MeshStandardMaterial({ color: 0x3a0000, emissive: 0xff4a3a, emissiveIntensity: 2 })), sx * 25.7, 11.1, z);
    lan.scale.y = 1.35;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 4), lacquer), sx * 25.7, 11.9, z);
  }
  // west hall: a great bronze temple bell with its striking log
  const bellM = new THREE.MeshStandardMaterial({ color: 0x5a7a62, roughness: 0.45, metalness: 0.75, emissive: 0x1a2a20, emissiveIntensity: 0.3 });
  const prof = [[0, 3.3], [0.55, 3.3], [0.8, 3.1], [0.95, 2.4], [1.0, 1.2], [1.12, 0.3], [1.22, 0], [1.1, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  const bell = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), bellM); shell.castShadow = true; bell.add(shell);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, y = 2.75 - row * 0.28; const n = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), bellM); n.position.set(Math.cos(a) * 0.86, y, Math.sin(a) * 0.86); bell.add(n); }
  for (const y of [0.7, 1.9]) { const band = new THREE.Mesh(new THREE.TorusGeometry(1.03 + (y < 1 ? 0.05 : 0), 0.05, 6, 32), bellM); band.rotation.x = Math.PI / 2; band.position.y = y; bell.add(band); }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 6, 14), bellM); hook.position.y = 3.5; bell.add(hook);
  bell.position.set(-28.6, 8.9, 0); group.add(bell);
  add(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 0.45), lacquer), -28.6, 12.6, 0); // the beam it hangs from
  const log = add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3, 10), new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.8 })), -25.9, 10.3, 0);
  log.rotation.z = Math.PI / 2;
  for (const dx of [-0.9, 0.9]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0xd8202a })), -25.9 + dx, 11.4, 0);
  bell.userData.tick = (o, dt, t) => { o.rotation.z = Math.sin(t * 0.7) * 0.015; };
  // zen gardens: raked furrows ringing each rock
  for (const R of L.rocks) {
    const rm = rockMesh(R[3], R[4], R[5], stone);
    add(rm, R[0], R[4] / 2 - 0.1, R[1]);
    rm.rotation.y = rand(0, 3);
    for (let k = 1; k <= 4; k++) {
      const rr = Math.max(R[3], R[5]) / 2 + k * 0.32;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.045, 4, 40), new THREE.MeshStandardMaterial({ color: 0xd8ccb4, roughness: 1 }));
      ring.rotation.x = Math.PI / 2; ring.scale.z = 0.4;
      add(ring, R[0], 0.075, R[1]);
    }
  }
  for (const [x0, z0, x1, z1] of L.sand) { // a border of pebbles
    const peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), stone, 120);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    let n = 0;
    for (let t = 0; t < 1; t += 1 / 30) for (const [px, pz] of [[x0 + (x1 - x0) * t, z0], [x0 + (x1 - x0) * t, z1], [x0, z0 + (z1 - z0) * t], [x1, z0 + (z1 - z0) * t]]) {
      if (n >= 120) break;
      sc.setScalar(rand(0.8, 1.4)); q.setFromEuler(new THREE.Euler(rand(0, 3), rand(0, 3), 0));
      peb.setMatrixAt(n++, M.compose(new THREE.Vector3(px, 0.1, pz), q, sc));
    }
    peb.count = n; peb.castShadow = true; group.add(peb);
  }
  // stone lanterns (tōrō) by the torii
  for (const [x, z] of L.toro) {
    const tg = new THREE.Group(), at = (m, y) => { m.position.y = y; return m; };
    tg.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.35, 6), stone), 0.17))
    tg.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.0, 8), stone), 0.85))
    tg.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.35, 0.2, 6), stone), 1.45))
    tg.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffa040, emissiveIntensity: 1.6 })), 1.78))
    tg.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.55, 6), stone), 2.28))
    tg.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), stone), 2.62))
    tg.traverse((o) => { o.castShadow = true; });
    tg.position.set(x, 0, z); group.add(tg);
  }
  // gardens: blossoms tumbling over the hedges
  const flowerGeo = new THREE.IcosahedronGeometry(0.085, 0), cols = [0xff8fc8, 0xffffff, 0xd8a0ff, 0xffd76a, 0xff5a8a];
  const fl = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: 0x401020, emissiveIntensity: 0.4, flatShading: true }), 1700);
  let fn = 0; const FM = new THREE.Matrix4(), FC = new THREE.Color();
  for (const b of L.boxes) {
    if (b.mat !== 'hedge') continue;
    const area = (b.maxX - b.minX) * (b.maxZ - b.minZ) + ((b.maxX - b.minX) + (b.maxZ - b.minZ)) * 2 * b.maxY;
    for (let k = 0; k < area * 4 && fn < 1600; k++) {
      const top = Math.random() < 0.55;
      let x = rand(b.minX, b.maxX), y = b.maxY + 0.05, z = rand(b.minZ, b.maxZ);
      if (!top) { y = rand(0.3, b.maxY); if (b.maxX - b.minX > b.maxZ - b.minZ) z = Math.random() < 0.5 ? b.minZ - 0.05 : b.maxZ + 0.05; else x = Math.random() < 0.5 ? b.minX - 0.05 : b.maxX + 0.05; }
      FM.makeScale(1, 1, 1).setPosition(x, y, z); fl.setMatrixAt(fn, FM); fl.setColorAt(fn++, FC.set(pick(cols)));
    }
  }
  fl.count = fn; group.add(fl);
  // the main shrine on the stage: a tiled roof, a sacred rope, the great bell and the offering box
  shrineHonden(group, 0, 3, 0, 5.4, 7.6, gold, lacquer, roofM);
  for (const F of L.falls) waterFeature(group, F);
}

function envShrine(L, group) {
  scene.fog = new THREE.Fog(0xffc2d8, 70, 220);
  const sunDir = new THREE.Vector3(-0.6, 0.35, -0.5);
  group.add(skyDome(0x6a7bd8, 0xffb0c8, 0xffe2c4, sunDir, 0xffd2a0, 60));
  group.add(new THREE.HemisphereLight(0xffd6e8, 0x7a5a6a, 1.25));
  const sun = new THREE.DirectionalLight(0xffd0b0, 2.6);
  sun.position.copy(sunDir).multiplyScalar(60).add(new THREE.Vector3(0, 30, 0));
  configShadow(sun, 45);
  group.add(sun, sun.target);
  for (const [x, y, z] of L.lanterns) {
    const lamp = new THREE.PointLight(0xff8fc8, 40, 22, 2);
    lamp.position.set(x * 0.95, y, z * 0.95);
    group.add(lamp);
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff6080, emissiveIntensity: 2.4 }));
    lan.scale.y = 1.3;
    lan.position.set(x, y, z);
    group.add(lan);
  }
  dressShrine(L, group);
}
function envSkyPalace(L, group) {
  scene.fog = new THREE.Fog(0x2a2050, 80, 320);
  const moonDir = new THREE.Vector3(0.5, 0.45, -0.7);
  group.add(skyDome(0x070720, 0x3a2a6a, 0x120a26, moonDir, 0xc8d0ff, 900));
  group.add(new THREE.HemisphereLight(0xa8b4ff, 0x40204a, 1.0));
  const moonLight = new THREE.DirectionalLight(0xd0d8ff, 2.0);
  moonLight.position.copy(moonDir).multiplyScalar(60);
  configShadow(moonLight, 45);
  group.add(moonLight, moonLight.target);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(55, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfff6e0, fog: false }));
  moon.userData.followCam = moonDir.clone().multiplyScalar(700);
  group.add(moon);
  const n = 1500, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(rand(-1, 1), rand(-0.2, 1), rand(-1, 1)).normalize().multiplyScalar(800);
    pos.set([v.x, v.y, v.z], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false }));
  stars.userData.followCam = new THREE.Vector3();
  group.add(stars);
  const rock = new THREE.MeshStandardMaterial({ color: 0x8a7aa8, roughness: 0.9, flatShading: true });
  const gem = new THREE.MeshStandardMaterial({ color: 0x220a33, emissive: 0xc070ff, emissiveIntensity: 1.8, flatShading: true });
  for (const [x, z, size, top] of L.islands) {
    const depth = size * 0.9;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(size * 0.68, depth, 7), rock);
    cone.rotation.x = Math.PI;
    cone.position.set(x, top - (top === 6 ? 1 : 2) - depth / 2, z);
    group.add(cone);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(rand(0.6, 1.3)), gem);
      c.scale.y = 2.2;
      c.position.set(x + rand(-size * 0.3, size * 0.3), top - depth * rand(0.4, 0.8), z + rand(-size * 0.3, size * 0.3));
      group.add(c);
    }
    const pl = new THREE.PointLight(0xb070ff, 25, 18, 2);
    pl.position.set(x, top - 3, z);
    group.add(pl);
  }
  for (let i = 0; i < 26; i++) {
    const a = rand(0, Math.PI * 2), r = rand(70, 200);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(3, 12), 0), rock);
    m.position.set(Math.cos(a) * r, rand(-40, 50), Math.sin(a) * r);
    m.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
    m.userData.bob = rand(0, 6);
    group.add(m);
  }
  const cm = new THREE.MeshBasicMaterial({ map: TEX.cloud, transparent: true, depthWrite: false, color: 0xb8a0ff, opacity: 0.8 });
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), cm);
    c.rotation.x = -Math.PI / 2;
    c.position.set(rand(-150, 150), rand(-45, -30), rand(-150, 150));
    c.userData.drift = rand(0.5, 1.5);
    group.add(c);
  }
}
function configShadow(light, size) {
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  const c = light.shadow.camera;
  c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 200;
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.03;
}

/* ---------------- world (collision + nav) ---------------- */
const W = { boxes: [], nodes: [], pads: [], group: null, def: null, centerNode: 0, prismVis: null };

function boxGeo(b, tile) {
  const w = b.maxX - b.minX, h = b.maxY - b.minY, d = b.maxZ - b.minZ;
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile);
  }
  g.clearGroups();
  g.translate((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, (b.minZ + b.maxZ) / 2);
  return g;
}
function disposeGroup(g) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }

function buildWorld(idx) {
  if (W.group) { scene.remove(W.group); disposeGroup(W.group); }
  const L = LEVELS[idx]();
  W.def = L;
  W.boxes = L.boxes;
  W.pads = L.pads;
  const group = new THREE.Group();
  const byMat = {};
  for (const b of [...L.boxes, ...L.decor]) (byMat[b.mat] ||= []).push(b);
  for (const [key, list] of Object.entries(byMat)) {
    const md = L.theme[key];
    if (!md) continue; // e.g. the invisible ceiling
    const geos = list.map((b) => boxGeo(b, md.tile));
    const mesh = new THREE.Mesh(mergeGeometries(geos), md.mat);
    geos.forEach((g) => g.dispose());
    mesh.castShadow = md.cast;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  for (const p of L.pads) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
    base.position.y = 0.07;
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff7ac3, emissiveIntensity: 2.5 }));
    gl.position.y = 0.08;
    g.add(base, gl);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb6dd, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    p.rings = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 24), ringMat.clone());
      r.rotation.x = Math.PI / 2;
      r.userData.ph = i / 3;
      g.add(r);
      p.rings.push(r);
    }
    g.position.set(p.x, p.y, p.z);
    group.add(g);
  }
  W.prismVis = buildPrismVis();
  W.prismVis.group.position.copy(L.prism);
  group.add(W.prismVis.group);
  L.env(L, group);
  scene.add(group);
  W.group = group;
  buildNav();
}

function groundAt(x, z, maxY) {
  let best = -Infinity;
  for (const b of W.boxes) {
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && b.maxY <= maxY && b.maxY > best) best = b.maxY;
  }
  return best === -Infinity ? null : best;
}
function blockedAt(x, z, y, r = 0.3) {
  for (const b of W.boxes) {
    if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ && b.minY < y + 1.7 && b.maxY > y + 0.56) return true;
  }
  return false;
}
function walkable(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz);
  const n = Math.ceil(dist / 0.35);
  let y = a.y;
  for (let k = 1; k <= n; k++) {
    const t = k / n, x = a.x + dx * t, z = a.z + dz * t;
    const g = groundAt(x, z, y + 0.6);
    if (g === null || g < VOID_Y + 5) return false;
    if (blockedAt(x, z, g)) return false;
    y = g;
  }
  return Math.abs(y - b.y) < 0.05;
}
function buildNav() {
  const nodes = [];
  const tooClose = (x, y, z) => nodes.some((n) => Math.abs(n.y - y) < 0.5 && Math.hypot(n.x - x, n.z - z) < 1.2);
  for (const b of W.boxes) {
    if (b.noNav) continue;
    const w = b.maxX - b.minX, d = b.maxZ - b.minZ;
    if (w < 0.7 || d < 0.7) continue;
    const cx = Math.max(1, Math.round(w / 3.5)), cz = Math.max(1, Math.round(d / 3.5));
    for (let i = 0; i < cx; i++) for (let j = 0; j < cz; j++) {
      const x = b.minX + (w * (i + 0.5)) / cx, z = b.minZ + (d * (j + 0.5)) / cz, y = b.maxY;
      if (groundAt(x, z, y + 0.6) !== y || blockedAt(x, z, y, 0.35) || tooClose(x, y, z)) continue;
      nodes.push({ x, y, z, edges: [] });
    }
  }
  const padNodes = W.pads.map((p) => { const n = { x: p.x, y: p.y, z: p.z, edges: [], pad: p }; nodes.push(n); return n; });
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const b = nodes[j];
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d > 6.5 || b.y - a.y > 3 || b.y - a.y < -7) continue;
      if (walkable(a, b)) a.edges.push({ to: j, cost: d });
    }
  }
  W.nodes = nodes;
  padNodes.forEach((n) => {
    const p = n.pad;
    n.edges.push({ to: nearestNode({ x: p.tx, y: p.ty + 0.1, z: p.tz }), cost: Math.hypot(p.tx - p.x, p.tz - p.z) });
  });
  W.centerNode = nearestNode({ x: 0, y: 1, z: 0 });
}
function nearestNode(p) {
  let best = 0, bd = Infinity;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < W.nodes.length; i++) {
      const n = W.nodes[i];
      if (pass === 0 && n.y > p.y + 0.8) continue;
      const dy = (n.y - p.y) * 4;
      const d = (n.x - p.x) ** 2 + (n.z - p.z) ** 2 + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    if (bd < Infinity) break;
  }
  return best;
}
function findPath(from, goal) {
  const nodes = W.nodes, n = nodes.length;
  const s = nearestNode(from);
  let g = nearestNode(goal);
  const dist = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  dist[s] = 0;
  for (;;) {
    let u = -1, ud = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
    if (u < 0 || u === g) break;
    done[u] = 1;
    for (const e of nodes[u].edges) {
      const nd = ud + e.cost;
      if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; }
    }
  }
  if (dist[g] === Infinity) {
    const reach = [];
    for (let i = 0; i < n; i++) if (dist[i] < Infinity) reach.push(i);
    g = pick(reach);
  }
  const path = [];
  for (let c = g; c !== -1; c = prev[c]) path.push(c);
  return path.reverse();
}

/* ---------------- ray helpers ---------------- */
function rayAABB(o, d, minX, minY, minZ, maxX, maxY, maxZ, maxT) {
  let tmin = 0, tmax = maxT;
  const os = [o.x, o.y, o.z], ds = [d.x, d.y, d.z], mins = [minX, minY, minZ], maxs = [maxX, maxY, maxZ];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ds[i]) < 1e-9) {
      if (os[i] < mins[i] || os[i] > maxs[i]) return null;
    } else {
      let t1 = (mins[i] - os[i]) / ds[i], t2 = (maxs[i] - os[i]) / ds[i];
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}
function rayWorld(o, d, maxT) {
  let best = maxT;
  for (const b of W.boxes) {
    const t = rayAABB(o, d, b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ, best);
    if (t !== null && t < best) best = t;
  }
  return best;
}
function rayActor(o, d, a, maxT, pad = 0) {
  const r = a.hr + pad;
  return rayAABB(o, d, a.pos.x - r, a.pos.y - pad, a.pos.z - r, a.pos.x + r, a.pos.y + a.hh + pad, a.pos.z + r, maxT);
}
function trace(o, d, range, shooter, pierce) {
  const wt = rayWorld(o, d, range);
  const hits = [];
  for (const t of G.actors) {
    if (!isEnemy(shooter, t)) continue;
    const ht = rayActor(o, d, t, wt);
    if (ht !== null) hits.push({ a: t, t: ht });
  }
  hits.sort((x, y) => x.t - y.t);
  if (pierce) return { t: wt, hits };
  return { t: hits.length ? hits[0].t : wt, hits: hits.slice(0, 1) };
}
function canSee(from, a) {
  const d = new THREE.Vector3(a.pos.x - from.x, a.pos.y + 1.1 - from.y, a.pos.z - from.z);
  const len = d.length();
  d.divideScalar(len);
  return rayWorld(from, d, len) >= len - 0.3;
}
const dirFrom = (yaw, pitch, out) => {
  const cp = Math.cos(pitch);
  return out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
};
const eyeOf = (a, out) => out.set(a.pos.x, a.pos.y + EYE, a.pos.z);
const centerOf = (a, out) => out.set(a.pos.x, a.pos.y + a.hh * 0.53, a.pos.z);
function muzzleOf(a, fwd, out, side = 1) {
  eyeOf(a, out).addScaledVector(fwd, 0.7);
  const s = (a.isPlayer ? 0.22 : 0.35) * side, dn = a.isPlayer ? 0.2 : 0.25;
  out.x += Math.cos(a.yaw) * s;
  out.z -= Math.sin(a.yaw) * s;
  out.y -= dn;
  return out;
}
function spreadDir(fwd, yaw, s, out) {
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const up = new THREE.Vector3(rx, 0, rz).cross(fwd);
  const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * s;
  out.copy(fwd);
  out.x += rx * Math.cos(a) * r; out.z += rz * Math.cos(a) * r;
  out.addScaledVector(up, Math.sin(a) * r);
  return out.normalize();
}

/* ---------------- shapes ---------------- */
function starShape(r, inner = 0.45, pts = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r * inner : r;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  return s;
}
function heartShape(r) {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(r * 0.3, -r * 0.6, r * 1.15, -r * 0.2, r * 1.0, r * 0.35);
  s.bezierCurveTo(r * 0.9, r * 0.9, r * 0.2, r * 0.95, 0, r * 0.5);
  s.bezierCurveTo(-r * 0.2, r * 0.95, -r * 0.9, r * 0.9, -r * 1.0, r * 0.35);
  s.bezierCurveTo(-r * 1.15, -r * 0.2, -r * 0.3, -r * 0.6, 0, -r);
  return s;
}
function boltShape(r) {
  const s = new THREE.Shape();
  s.moveTo(0.25 * r, r); s.lineTo(-0.4 * r, -0.05 * r); s.lineTo(0.02 * r, -0.05 * r);
  s.lineTo(-0.25 * r, -r); s.lineTo(0.4 * r, 0.12 * r); s.lineTo(-0.02 * r, 0.12 * r);
  s.closePath();
  return s;
}
const extrude = (shape, depth) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.4, bevelSegments: 2 });
  g.center();
  return g;
};
const GEO = {
  star: extrude(starShape(1), 0.35),
  heart: extrude(heartShape(1), 0.4),
  bolt: extrude(boltShape(1), 0.25),
  cube: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 16, 12),
  octa: new THREE.OctahedronGeometry(1),
  arch: new THREE.TorusGeometry(1, 0.22, 8, 28, Math.PI),
  crescent: new THREE.TorusGeometry(1, 0.16, 8, 32, Math.PI * 1.1),
};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.45, metalness: o.m ?? 0.2, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide });
const glow = (c, i = 2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: i });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: !!o.opacity, opacity: o.opacity ?? 1, depthWrite: !o.opacity, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, side: o.side ?? THREE.FrontSide });
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}
const zStick = (r, len, mat, z) => { const m = mesh(new THREE.CylinderGeometry(r, r * 1.15, len, 10), mat, 0, 0, z); m.rotation.x = Math.PI / 2; return m; };
const yStick = (r, len, mat, y) => mesh(new THREE.CylinderGeometry(r, r, len, 8), mat, 0, y, 0);

/* ---------------- weapons: first-person models ---------------- */
function buildViewWeapon(id) {
  const g = new THREE.Group();
  const c = CHAR_BY_ID[id];
  const white = std(0xffffff, { r: 0.35 }), gold = std(0xffd76a, { r: 0.25, m: 0.8 }), dark = std(0x1c1a22, { r: 0.4, m: 0.6 });
  const muzzles = [];
  if (id === 'love') {
    g.add(zStick(0.022, 0.42, std(0xffb6dd), -0.05), mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 20), gold, 0, 0, -0.26));
    const h = mesh(GEO.heart, glow(c.main.color, 2.2), 0, 0, -0.36); h.scale.setScalar(0.1); g.add(h);
    const w1 = mesh(GEO.heart, white, 0.1, 0.02, -0.33); w1.scale.set(0.05, 0.035, 0.02); w1.rotation.z = -0.6;
    const w2 = w1.clone(); w2.position.x = -0.1; w2.rotation.z = 0.6;
    g.add(w1, w2);
    muzzles.push(new THREE.Vector3(0, 0, -0.42));
  } else if (id === 'water') {
    g.add(zStick(0.018, 0.5, std(0xd8f4ff), -0.1));
    const orb = mesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3fa8ff, emissive: 0x2f8fff, emissiveIntensity: 1.2, transparent: true, opacity: 0.85, roughness: 0.05 }), 0, 0, -0.42);
    g.add(orb);
    g.userData.spin = [];
    for (let k = 0; k < 2; k++) {
      const r = mesh(new THREE.TorusGeometry(0.08 + k * 0.02, 0.006, 6, 28), glow(0x9fe8ff, 2), 0, 0, -0.42);
      g.add(r); g.userData.spin.push(r);
    }
    muzzles.push(new THREE.Vector3(0, 0, -0.46));
  } else if (id === 'lightning') {
    g.add(zStick(0.02, 0.62, dark, -0.15));
    for (let k = 0; k < 3; k++) g.add(zStick(0.023, 0.03, glow(0xffe14d, 2), -0.05 - k * 0.12));
    const b = mesh(GEO.bolt, glow(c.main.color, 2.6), 0, 0.02, -0.52); b.scale.setScalar(0.085); g.add(b);
    muzzles.push(new THREE.Vector3(0, 0.02, -0.56));
  } else if (id === 'guns') {
    for (const x of [0, -0.6]) {
      const p = new THREE.Group();
      p.add(mesh(new THREE.BoxGeometry(0.055, 0.075, 0.34), dark, 0, 0, -0.12));
      p.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 8), dark, 0, -0.005, -0.02).rotateZ(Math.PI / 2));
      const grip = mesh(new THREE.BoxGeometry(0.05, 0.15, 0.07), std(0x3a1a2a, { r: 0.6 }), 0, -0.09, 0.03); grip.rotation.x = 0.25; p.add(grip);
      p.add(mesh(new THREE.BoxGeometry(0.058, 0.012, 0.3), glow(c.accent, 1.8), 0, 0.04, -0.12));
      const rose = mesh(GEO.heart, glow(c.accent, 1.5), 0.033, -0.08, 0.03); rose.scale.setScalar(0.02); rose.rotation.y = Math.PI / 2; p.add(rose);
      p.position.x = x;
      g.add(p);
      muzzles.push(new THREE.Vector3(x, 0, -0.3));
    }
  } else if (id === 'cosmic') {
    g.add(zStick(0.018, 0.5, new THREE.MeshStandardMaterial({ map: TEX.night, emissiveMap: TEX.night, emissive: 0xffffff, emissiveIntensity: 0.5 }), -0.1));
    g.add(mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 28, Math.PI * 1.4), glow(0xe8dcff, 2), 0, 0.01, -0.4).rotateZ(-0.6));
    const s = mesh(GEO.star, glow(c.main.color, 2.6), 0, 0, -0.42); s.scale.setScalar(0.06); g.add(s);
    g.userData.orbit = [];
    for (let k = 0; k < 4; k++) { const o = mesh(GEO.star, basic(k % 2 ? 0xffffff : 0xb59bff), 0, 0, -0.42); o.scale.setScalar(0.014); g.add(o); g.userData.orbit.push(o); }
    muzzles.push(new THREE.Vector3(0, 0, -0.46));
  } else if (id === 'summon') {
    g.add(zStick(0.016, 0.46, std(0xfff4e4), -0.08));
    g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), glow(0xffd76a, 2), 0, 0, -0.36));
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const pt = mesh(GEO.heart, glow(k % 2 ? 0x8ff0c0 : 0xffb6dd, 1.6), Math.cos(a) * 0.045, Math.sin(a) * 0.045, -0.36);
      pt.scale.setScalar(0.035); pt.rotation.z = a - Math.PI / 2; g.add(pt);
    }
    const leaf = mesh(GEO.heart, std(0x2fc080), 0.03, 0, -0.22); leaf.scale.set(0.03, 0.05, 0.02); leaf.rotation.z = -0.8; g.add(leaf);
    g.userData.orbit = [];
    for (let k = 0; k < 2; k++) { const o = mesh(GEO.heart, basic(k ? 0xffffff : 0x8ff0c0), 0, 0, -0.36); o.scale.setScalar(0.014); g.add(o); g.userData.orbit.push(o); }
    muzzles.push(new THREE.Vector3(0, 0, -0.4));
  } else if (id === 'fire') { // a phoenix-feather fan-staff with a living flame
    g.add(zStick(0.02, 0.4, std(0x7a1020, { r: 0.5 }), -0.05));
    g.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 18), gold, 0, 0, -0.26));
    const core = mesh(GEO.sphere, basic(0xfff0b0), 0, 0, -0.33); core.scale.setScalar(0.035); g.add(core);
    g.userData.flames = [];
    for (let k = 0; k < 5; k++) { const f = mesh(new THREE.ConeGeometry(0.03, 0.12, 6), basic(k % 2 ? 0xffb03a : 0xff5a1a, { opacity: 0.85, add: true }), Math.cos(k * 1.256) * 0.03, Math.sin(k * 1.256) * 0.03, -0.34); f.rotation.x = -Math.PI / 2; g.add(f); g.userData.flames.push(f); }
    muzzles.push(new THREE.Vector3(0, 0, -0.42));
  } else if (id === 'ice') { // a snowflake wand
    g.add(zStick(0.016, 0.48, std(0xe8f8ff, { r: 0.1, m: 0.3 }), -0.08));
    const flake = new THREE.Group();
    for (let k = 0; k < 3; k++) { const b = mesh(new THREE.BoxGeometry(0.15, 0.012, 0.012), glow(0xbff4ff, 2), 0, 0, 0); b.rotation.z = k * Math.PI / 3; flake.add(b); }
    const gem = mesh(GEO.octa, basic(0xffffff)); gem.scale.setScalar(0.025); flake.add(gem);
    flake.position.z = -0.36;
    g.add(flake);
    g.userData.spin = [flake];
    muzzles.push(new THREE.Vector3(0, 0, -0.42));
  } else if (id === 'idol') { // a sparkly microphone
    g.add(zStick(0.018, 0.3, std(0xffffff, { r: 0.3 }), -0.02));
    g.add(mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 16), glow(0xff3ac8, 1.6), 0, 0, -0.17));
    const head = mesh(new THREE.SphereGeometry(0.05, 14, 10), std(0xd8d8e8, { r: 0.3, m: 0.8 }), 0, 0, -0.22); g.add(head);
    g.userData.orbit = [];
    for (let k = 0; k < 2; k++) { const o = mesh(GEO.star, basic(k ? 0x5ad0ff : 0xff70e0), 0, 0, -0.42); o.scale.setScalar(0.014); g.add(o); g.userData.orbit.push(o); }
    muzzles.push(new THREE.Vector3(0, 0, -0.28));
  } else if (id === 'sweets') { // a lollipop popper
    g.add(zStick(0.014, 0.4, std(0xffffff, { r: 0.4 }), -0.05));
    const pop = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24), std(0xff5f9a, { r: 0.2, e: 0xff5f9a, ei: 0.25 }), 0, 0, -0.32); pop.rotation.z = Math.PI / 2; g.add(pop);
    for (let k = 0; k < 2; k++) { const sw = mesh(new THREE.TorusGeometry(0.03 + k * 0.025, 0.007, 6, 20), std(0xffffff), 0.017, 0, -0.32); sw.rotation.y = Math.PI / 2; g.add(sw); }
    g.userData.spin = [pop];
    muzzles.push(new THREE.Vector3(0, 0, -0.4));
  } else if (id === 'wind') { // a feathered fan
    g.add(zStick(0.016, 0.3, std(0x60c040, { r: 0.5 }), 0));
    for (let k = 0; k < 5; k++) { const f = mesh(GEO.heart, std(0xffffff, { e: 0xd8ffb0, ei: 0.4 }), (k - 2) * 0.035, 0.02, -0.22 - Math.abs(k - 2) * -0.01); f.scale.set(0.03, 0.08, 0.01); f.rotation.z = -(k - 2) * 0.35; f.rotation.x = -1.2; g.add(f); }
    muzzles.push(new THREE.Vector3(0, 0.03, -0.32));
  } else if (id === 'flower') { // a blooming rose wand
    g.add(zStick(0.016, 0.42, std(0x3a8a2a), -0.05));
    for (const sx of [-1, 1]) { const lf = mesh(GEO.heart, std(0x5ab04a), sx * 0.04, 0, -0.16); lf.scale.set(0.03, 0.05, 0.01); lf.rotation.z = sx * 2.2; g.add(lf); }
    const bloom = new THREE.Group();
    for (let k = 0; k < 6; k++) { const pt = mesh(GEO.heart, std(0xff9ac8, { e: 0xff9ac8, ei: 0.3 }), Math.cos(k * 1.047) * 0.04, Math.sin(k * 1.047) * 0.04, 0); pt.scale.setScalar(0.035); pt.rotation.z = k * 1.047 - Math.PI / 2; bloom.add(pt); }
    bloom.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), glow(0xfff08a, 2)));
    bloom.position.z = -0.3; g.add(bloom);
    muzzles.push(new THREE.Vector3(0, 0, -0.34));
  } else if (id === 'moon' || id === 'cat') {
    const k = new THREE.Group();
    if (id === 'moon') { // a big mochi mallet
      k.add(zStick(0.02, 0.5, std(0xc89a5a, { r: 0.7 }), -0.25));
      const hd = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 18), std(0xfff6e0, { r: 0.7 }), 0, 0, -0.55); hd.rotation.z = Math.PI / 2; k.add(hd);
      for (const sx of [-1, 1]) { const cap = mesh(new THREE.CircleGeometry(0.1, 18), glow(0xffe27a, 1.4), sx * 0.121, 0, -0.55); cap.rotation.y = sx * Math.PI / 2; k.add(cap); }
      const cr = mesh(GEO.crescent, glow(0xffc83a, 2), 0, 0.115, -0.55); cr.scale.setScalar(0.05); cr.rotation.x = -Math.PI / 2; k.add(cr);
      k.rotation.set(0.9, 0, -0.3);
    } else { // glowing cat claws on a paw glove
      k.add(mesh(new THREE.SphereGeometry(0.07, 12, 10), std(0xffc890, { r: 0.8 }), 0, 0, -0.18));
      for (let q = 0; q < 3; q++) { const cl = mesh(new THREE.ConeGeometry(0.012, 0.2, 5), glow(0xff6a9a, 2), (q - 1) * 0.035, 0.02, -0.3); cl.rotation.x = -Math.PI / 2; k.add(cl); }
      const pad = mesh(GEO.heart, std(0xff9ac8), 0, -0.05, -0.15); pad.scale.setScalar(0.03); pad.rotation.x = Math.PI / 2; k.add(pad);
      k.rotation.set(0.5, 0, -0.2);
    }
    g.add(k);
    g.userData.blade = k;
    muzzles.push(new THREE.Vector3(0, 0.2, -0.5));
  } else if (id === 'tarot') { // a fan of tarot cards
    for (let q = 0; q < 5; q++) {
      const cd = new THREE.Group();
      cd.add(mesh(new THREE.BoxGeometry(0.06, 0.1, 0.004), std(0xfff8e8)));
      cd.add(mesh(new THREE.BoxGeometry(0.045, 0.08, 0.005), std(q % 2 ? 0x40d0c0 : 0x4a2a6a, { e: q % 2 ? 0x40d0c0 : 0x4a2a6a, ei: 0.3 })));
      cd.position.set((q - 2) * 0.025, 0.04, -0.3); cd.rotation.z = -(q - 2) * 0.25; cd.rotation.x = -0.5;
      g.add(cd);
    }
    g.userData.orbit = [];
    for (let q = 0; q < 2; q++) { const o = mesh(GEO.star, basic(q ? 0xffd76a : 0x40d0c0), 0, 0, -0.42); o.scale.setScalar(0.014); g.add(o); g.userData.orbit.push(o); }
    muzzles.push(new THREE.Vector3(0, 0.05, -0.36));
  } else if (id === 'brawler') { // two star-stamped boxing gloves
    const fists = [];
    for (const sx of [1, -1]) {
      const f = new THREE.Group();
      const gl = mesh(new THREE.SphereGeometry(0.085, 14, 12), std(0xff3a2a, { r: 0.35, e: 0xff3a2a, ei: 0.12 }), 0, 0, 0); gl.scale.set(1, 0.95, 1.2); f.add(gl);
      f.add(mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.09, 12), std(0xffffff, { r: 0.5 }), 0, 0, 0.1).rotateX(Math.PI / 2));
      const st = mesh(GEO.star, glow(0xffd23a, 2), 0, 0.05, -0.06); st.scale.setScalar(0.03); st.rotation.x = -1.1; f.add(st);
      f.position.set(sx === 1 ? -0.02 : -0.5, -0.05, -0.3); f.scale.setScalar(0.85);
      f.userData.base = f.position.clone();
      g.add(f); fists.push(f);
    }
    g.userData.fists = fists;
    muzzles.push(new THREE.Vector3(0, 0, -0.3));
  } else if (id === 'reaper') { // the scythe, swept across the screen
    const k = new THREE.Group();
    k.add(zStick(0.02, 1.2, std(0x1e1630, { r: 0.5, m: 0.4 }), -0.45));
    const bl = mesh(new THREE.TorusGeometry(0.4, 0.035, 4, 24, Math.PI * 0.75), std(0xd8d0ff, { m: 0.9, r: 0.2, e: 0x7a4aff, ei: 0.5 }), 0.36, 0, -1.02); bl.rotation.set(Math.PI / 2, 0, Math.PI * 0.95); bl.scale.y = 0.4; k.add(bl);
    const bf = mesh(GEO.heart, glow(0x9a7aff, 2.4), 0, 0.02, -1.0); bf.scale.set(0.06, 0.05, 0.02); k.add(bf);
    k.rotation.set(0.9, 0, -0.3);
    g.add(k);
    g.userData.blade = k;
    muzzles.push(new THREE.Vector3(0, 0.3, -0.6));
  } else if (id === 'assassin') { // a kunai in each hand
    const fists = [];
    for (const sx of [1, -1]) {
      const f = new THREE.Group();
      f.add(zStick(0.016, 0.12, std(0x1a1a28), 0.05));
      const bl = mesh(new THREE.ConeGeometry(0.03, 0.26, 4), std(0xd8d8e8, { m: 0.95, r: 0.15 }), 0, 0, -0.14); bl.rotation.x = -Math.PI / 2; bl.scale.z = 0.35; f.add(bl);
      f.add(mesh(new THREE.BoxGeometry(0.008, 0.012, 0.22), glow(0xff4a8a, 1.6), 0, 0.006, -0.14));
      f.add(mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 10), std(0x888888, { m: 0.9 }), 0, 0, 0.13));
      f.position.set(sx === 1 ? 0 : -0.5, -0.04, -0.3);
      f.userData.base = f.position.clone();
      g.add(f); fists.push(f);
    }
    g.userData.fists = fists;
    muzzles.push(new THREE.Vector3(0, 0, -0.4));
  } else if (['thorn', 'vamp', 'puppet', 'fallen', 'clock', 'dawn', 'laser', 'neko', 'android', 'popstar', 'sniper', 'fairy', 'eclipse', 'terra', 'paper', 'gravity', 'nurse', 'dragon', 'venom', 'mirror', 'beast', 'phone', 'blizzard', 'gem', 'paint', 'science', 'spear', 'duelist', 'star', 'blitz', 'paladin', 'blades', 'rainbow'].includes(id)) { // the rivals' (and Hikari's) weapons, held out in front
    const pr = buildHandProp(id);
    pr.rotation.x = Math.PI / 2; pr.scale.setScalar(0.5); pr.position.set(0, -0.03, 0.18);
    g.add(pr);
    muzzles.push(new THREE.Vector3(0, 0, -0.62));
  } else if (id === 'dream') { // a cloud-topped pillow wand
    g.add(zStick(0.016, 0.42, std(0xe8e0ff), -0.05));
    const cloud = new THREE.Group();
    for (let q = 0; q < 5; q++) cloud.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), std(0xffffff, { r: 0.9, e: 0xc8d0ff, ei: 0.3 }), (q - 2) * 0.03, Math.abs(q - 2) * -0.01, 0));
    const mn = mesh(GEO.crescent, glow(0xffe08a, 2), 0, 0.05, 0); mn.scale.setScalar(0.03); cloud.add(mn);
    cloud.position.z = -0.32; g.add(cloud);
    g.userData.spin = [mn];
    muzzles.push(new THREE.Vector3(0, 0, -0.38));
  } else if (id === 'chainblade') { // a katana of linked plates; the links unlock when she whips it
    const k = new THREE.Group(), segs = new THREE.Group(), steel = std(0xdcdce6, { r: 0.18, m: 0.95 }), seam = glow(c.main.color, 2.6);
    for (let q = 0; q < 8; q++) {
      const z = -0.15 - q * 0.11, w = 1 - q * 0.04;
      segs.add(mesh(new THREE.BoxGeometry(0.016, 0.058 * w, 0.096), steel, 0, 0, z));
      segs.add(mesh(new THREE.BoxGeometry(0.02, 0.07 * w, 0.012), seam, 0, 0, z - 0.054)); // glowing joints between the plates
      const tooth = mesh(new THREE.ConeGeometry(0.012, 0.04, 4), steel, 0, -0.034 * w, z + 0.02); tooth.rotation.x = Math.PI; segs.add(tooth);
    }
    const tip = mesh(new THREE.ConeGeometry(0.03, 0.16, 4), steel, 0, 0, -1.07); tip.rotation.x = -Math.PI / 2; tip.scale.x = 0.5; segs.add(tip);
    segs.add(mesh(new THREE.BoxGeometry(0.006, 0.006, 0.9), seam, 0, 0.03, -0.58)); // the chain's core wire, glowing along the spine
    k.add(segs);
    k.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 6), std(0x3a3a44, { m: 0.9, r: 0.3 }), 0, 0, -0.07).rotateX(Math.PI / 2)); // the reel guard
    k.add(mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 16), glow(c.main.color, 2), 0, 0, -0.07));
    k.add(zStick(0.022, 0.22, std(0x2a1018, { r: 0.7 }), 0.06));
    k.rotation.set(0.9, 0, -0.3);
    g.add(k);
    g.userData.blade = k; g.userData.chainSegs = segs;
    muzzles.push(new THREE.Vector3(0, 0.3, -0.6));
  } else {
    const k = new THREE.Group();
    k.add(mesh(new THREE.BoxGeometry(0.014, 0.055, 0.95), std(0xeeeef4, { r: 0.15, m: 0.95 }), 0, 0, -0.55));
    k.add(mesh(new THREE.BoxGeometry(0.016, 0.012, 0.95), glow(c.main.color, 2), 0, -0.03, -0.55));
    k.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 16), gold, 0, 0, -0.06).rotateX(Math.PI / 2));
    k.add(zStick(0.022, 0.22, std(0x7a1020, { r: 0.7 }), 0.06));
    k.rotation.set(0.9, 0, -0.3);
    g.add(k);
    g.userData.blade = k;
    muzzles.push(new THREE.Vector3(0, 0.3, -0.6));
  }
  return { group: g, muzzles };
}

/* ---------------- weapons: held by bots (along the arm's -y) ---------------- */
function buildHandProp(id) {
  const c = CHAR_BY_ID[id], g = new THREE.Group();
  const white = std(0xffffff), dark = std(0x1c1a22, { r: 0.4, m: 0.6 });
  if (id === 'love') {
    g.add(yStick(0.02, 0.45, std(0xffb6dd), -0.75));
    const h = mesh(GEO.heart, glow(c.main.color, 2), 0, -1.0, 0); h.scale.setScalar(0.1); h.rotation.x = Math.PI / 2; g.add(h);
  } else if (id === 'water') {
    g.add(yStick(0.018, 0.5, white, -0.78));
    g.add(mesh(new THREE.SphereGeometry(0.07, 12, 10), glow(0x3fa8ff, 1.6), 0, -1.05, 0));
  } else if (id === 'lightning') {
    g.add(yStick(0.022, 0.6, dark, -0.82));
    const b = mesh(GEO.bolt, glow(c.main.color, 2.4), 0, -1.15, 0); b.scale.setScalar(0.1); b.rotation.x = Math.PI / 2; g.add(b);
  } else if (id === 'guns') {
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.3, 0.08), dark, 0, -0.72, 0));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.07, 0.15), std(0x3a1a2a), 0, -0.6, 0.06));
    g.add(mesh(new THREE.BoxGeometry(0.062, 0.26, 0.015), glow(c.accent, 1.6), 0, -0.72, -0.04));
  } else if (id === 'cosmic') {
    g.add(yStick(0.018, 0.5, new THREE.MeshStandardMaterial({ map: TEX.night, emissiveMap: TEX.night, emissive: 0xffffff, emissiveIntensity: 0.5 }), -0.78));
    const s = mesh(GEO.star, glow(c.main.color, 2.4), 0, -1.08, 0); s.scale.setScalar(0.1); s.rotation.x = Math.PI / 2; g.add(s);
  } else if (id === 'summon') {
    g.add(yStick(0.016, 0.45, white, -0.75));
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const pt = mesh(GEO.heart, glow(k % 2 ? 0x8ff0c0 : 0xffb6dd, 1.6), Math.cos(a) * 0.06, -1.0, Math.sin(a) * 0.06);
      pt.scale.setScalar(0.045); pt.rotation.x = Math.PI / 2; g.add(pt);
    }
  } else if (id === 'fire') {
    g.add(yStick(0.02, 0.45, std(0x7a1020), -0.75));
    g.add(mesh(new THREE.ConeGeometry(0.06, 0.2, 6), basic(0xff7a2a, { opacity: 0.85, add: true }), 0, -1.05, 0).rotateX(Math.PI));
  } else if (id === 'ice') {
    g.add(yStick(0.016, 0.5, std(0xe8f8ff, { m: 0.3 }), -0.78));
    const s = mesh(GEO.star, glow(0xbff4ff, 2.2), 0, -1.06, 0); s.scale.setScalar(0.08); s.rotation.x = Math.PI / 2; g.add(s);
  } else if (id === 'idol') {
    g.add(yStick(0.02, 0.28, std(0xffffff), -0.68));
    g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), std(0xd8d8e8, { m: 0.8 }), 0, -0.86, 0));
  } else if (id === 'sweets') {
    g.add(yStick(0.014, 0.45, std(0xffffff), -0.75));
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 20), std(0xff5f9a, { e: 0xff5f9a, ei: 0.3 }), 0, -1.06, 0).rotateX(Math.PI / 2));
  } else if (id === 'wind') {
    g.add(yStick(0.016, 0.3, std(0x60c040), -0.65));
    for (let k = 0; k < 5; k++) { const f = mesh(GEO.heart, std(0xffffff, { e: 0xd8ffb0, ei: 0.4 }), (k - 2) * 0.04, -0.88, 0); f.scale.set(0.035, 0.09, 0.01); f.rotation.z = Math.PI - (k - 2) * 0.35; g.add(f); }
  } else if (id === 'flower') {
    g.add(yStick(0.016, 0.45, std(0x3a8a2a), -0.75));
    for (let k = 0; k < 6; k++) { const pt = mesh(GEO.heart, std(0xff9ac8, { e: 0xff9ac8, ei: 0.3 }), Math.cos(k * 1.047) * 0.05, -1.02, Math.sin(k * 1.047) * 0.05); pt.scale.setScalar(0.04); pt.rotation.x = Math.PI / 2; g.add(pt); }
    g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), glow(0xfff08a, 2), 0, -1.02, 0));
  } else if (id === 'moon') {
    g.add(yStick(0.022, 0.55, std(0xc89a5a, { r: 0.7 }), -0.8));
    g.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 16), std(0xfff6e0, { r: 0.7 }), 0, -1.15, 0).rotateZ(Math.PI / 2));
    const cr = mesh(GEO.crescent, glow(0xffc83a, 2), 0, -1.0, 0); cr.scale.setScalar(0.06); g.add(cr);
  } else if (id === 'tarot') {
    for (let q = 0; q < 3; q++) { const cd = mesh(new THREE.BoxGeometry(0.1, 0.16, 0.01), std(q === 1 ? 0x40d0c0 : 0xfff8e8, { e: 0xffd76a, ei: 0.15 }), (q - 1) * 0.05, -0.72, 0); cd.rotation.y = (q - 1) * 0.3; g.add(cd); }
  } else if (id === 'cat') {
    g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), std(0xffc890, { r: 0.8 }), 0, -0.62, 0));
    for (let q = 0; q < 3; q++) g.add(mesh(new THREE.ConeGeometry(0.014, 0.2, 5), glow(0xff6a9a, 2), (q - 1) * 0.04, -0.75, 0).rotateX(Math.PI));
  } else if (id === 'dream') {
    g.add(yStick(0.016, 0.45, std(0xe8e0ff), -0.75));
    for (let q = 0; q < 5; q++) g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0xffffff, { r: 0.9, e: 0xc8d0ff, ei: 0.3 }), (q - 2) * 0.035, -1.02, 0));
  } else if (id === 'miko') { // a gohei wand with paper streamers
    g.add(yStick(0.014, 0.4, std(0xc89a5a), -0.72));
    for (let k = 0; k < 3; k++) { const pz = mesh(GEO.cube, std(0xffffff), (k - 1) * 0.04, -0.98 - (k % 2) * 0.05, 0); pz.scale.set(0.035, 0.16, 0.01); pz.rotation.z = (k - 1) * 0.3; g.add(pz); }
  } else if (id === 'guard') { // a naginata
    g.add(yStick(0.02, 0.85, std(0x5a3a1a, { r: 0.8 }), -0.5));
    const bl = mesh(new THREE.ConeGeometry(0.04, 0.45, 4), std(0xeeeef4, { m: 0.9, r: 0.2 }), 0, -1.6, 0); bl.rotation.x = Math.PI; bl.scale.z = 0.3; g.add(bl);
  } else if (id === 'brawler') { // a big star-stamped boxing glove
    const gl = mesh(new THREE.SphereGeometry(0.11, 12, 10), std(0xff3a2a, { r: 0.4, e: 0xff3a2a, ei: 0.15 }), 0, -0.62, 0); gl.scale.set(1, 1.15, 1.1); g.add(gl);
    g.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.08, 10), std(0xffffff, { r: 0.5 }), 0, -0.5, 0));
    const st = mesh(GEO.star, glow(0xffd23a, 1.8), 0, -0.64, -0.11); st.scale.setScalar(0.035); g.add(st);
  } else if (id === 'archer' || id === 'commander') { // a tall yumi bow
    const bow = mesh(new THREE.TorusGeometry(0.55, 0.015, 6, 24, Math.PI * 0.8), std(0x5a2a10, { r: 0.6 }), 0, -0.75, 0); bow.rotation.set(0, Math.PI / 2, Math.PI * 0.6); g.add(bow);
    g.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.95, 4), basic(0xffffff), 0, -0.75, 0.15));
  } else if (id === 'thorn') { // a gnarled staff crowned in thorns
    g.add(yStick(0.025, 0.7, std(0x2a1a10, { r: 0.9 }), -0.85));
    for (let k = 0; k < 6; k++) g.add(mesh(new THREE.ConeGeometry(0.02, 0.14, 4), glow(0x9aff4a, 1.4), Math.cos(k) * 0.06, -1.2 - (k % 2) * 0.05, Math.sin(k) * 0.06).rotateZ(Math.cos(k) * 1.4));
    g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0x8a0a2a, { e: 0x5a0a1a, ei: 0.6 }), 0, -1.25, 0));
  } else if (id === 'vamp') { // a frilly black parasol
    g.add(yStick(0.015, 0.8, std(0x1a0a14), -0.9));
    const top = mesh(new THREE.ConeGeometry(0.4, 0.22, 12, 1, true), std(0x1a0a14, { r: 0.6 }), 0, -1.35, 0); top.rotation.x = Math.PI; top.material.side = THREE.DoubleSide; g.add(top);
    g.add(mesh(new THREE.TorusGeometry(0.4, 0.02, 4, 24), glow(0xff2a4a, 1.2), 0, -1.25, 0).rotateX(Math.PI / 2));
  } else if (id === 'puppet') { // a puppeteer's control bar
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.03, 0.05), std(0x4a2a1a), 0, -0.68, 0), mesh(new THREE.BoxGeometry(0.05, 0.03, 0.3), std(0x4a2a1a), 0, -0.68, 0));
    for (const x of [-0.18, 0.18]) g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 4), basic(0xf0d8ff), x, -0.98, 0));
  } else if (id === 'fallen') { // a black spear
    g.add(yStick(0.02, 0.9, std(0x16161e, { m: 0.7 }), -0.95));
    const tip = mesh(new THREE.ConeGeometry(0.05, 0.3, 6), glow(0xb08aff, 1.6), 0, -1.55, 0); tip.rotation.x = Math.PI; g.add(tip);
  } else if (id === 'clock') { // a giant golden wind-up key
    g.add(yStick(0.025, 0.5, std(0xffd76a, { m: 0.9, r: 0.25 }), -0.78));
    for (const sx of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 14), std(0xffd76a, { m: 0.9, r: 0.25 }), sx * 0.11, -1.12, 0));
  } else if (id === 'reaper') { // a tall scythe with a butterfly-wing blade
    g.add(yStick(0.02, 1.3, std(0x1e1630, { r: 0.5, m: 0.4 }), -0.95));
    const bl = mesh(new THREE.TorusGeometry(0.42, 0.04, 4, 20, Math.PI * 0.75), std(0xd8d0ff, { m: 0.9, r: 0.2, e: 0x7a4aff, ei: 0.4 }), 0.38, -1.58, 0); bl.rotation.z = Math.PI * 0.95; bl.scale.z = 0.4; g.add(bl);
    const bf = mesh(GEO.heart, glow(0x9a7aff, 2), 0, -1.6, 0); bf.scale.set(0.07, 0.06, 0.02); g.add(bf);
  } else if (id === 'laser') { // a sleek photon blaster-wand
    g.add(yStick(0.025, 0.45, std(0xffffff, { m: 0.5, r: 0.2 }), -0.72));
    for (let k = 0; k < 2; k++) g.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 16), glow(k ? 0xff3ad8 : 0x3affd8, 2.2), 0, -0.82 - k * 0.1, 0).rotateX(Math.PI / 2));
    g.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), glow(0x3affd8, 3), 0, -0.98, 0));
  } else if (id === 'neko') { // a yarn-ball launcher topped with a beckoning paw
    g.add(yStick(0.02, 0.4, std(0xff4a5a), -0.72));
    g.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), std(0xff8ab0, { r: 0.9 }), 0, -0.98, 0));
    g.add(mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 16), std(0xffffff), 0, -0.98, 0));
    g.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), std(0xffd23a, { m: 0.9, r: 0.2 }), 0, -0.88, 0.07));
  } else if (id === 'android') { // a built-in plasma arm cannon
    g.add(mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.42, 12), std(0x2a3a5a, { m: 0.7, r: 0.3 }), 0, -0.62, 0));
    for (let k = 0; k < 2; k++) g.add(mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), glow(0x3affff, 2.2), 0, -0.52 - k * 0.16, 0).rotateX(Math.PI / 2));
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), glow(0x5ad8ff, 3), 0, -0.84, 0));
  } else if (id === 'popstar') { // a big star-topped glowstick
    g.add(yStick(0.025, 0.5, glow(0xffe06a, 1.8), -0.78));
    const st = mesh(GEO.star, glow(0xff3a8a, 2.2), 0, -1.08, 0); st.scale.setScalar(0.08); st.rotation.x = Math.PI / 2; g.add(st);
  } else if (id === 'sniper') { // a long star-rifle
    g.add(mesh(new THREE.BoxGeometry(0.05, 1.1, 0.07), std(0x1e2a4a, { m: 0.6, r: 0.35 }), 0, -0.95, 0));
    g.add(mesh(new THREE.BoxGeometry(0.055, 0.25, 0.1), std(0xc8c8d8, { m: 0.8 }), 0, -0.55, 0.03));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 8), std(0x111111, { m: 0.8 }), 0, -0.8, -0.07));
    g.add(mesh(new THREE.BoxGeometry(0.056, 0.9, 0.012), glow(0x7affc8, 1.6), 0, -0.98, 0.04));
  } else if (id === 'assassin') { // a kunai, reversed in her grip
    g.add(mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 10), std(0x888888, { m: 0.9 }), 0, -0.55, 0));
    g.add(yStick(0.014, 0.12, std(0x1a1a28), -0.63));
    const bl = mesh(new THREE.ConeGeometry(0.035, 0.3, 4), std(0xd8d8e8, { m: 0.95, r: 0.15 }), 0, -0.84, 0); bl.rotation.x = Math.PI; bl.scale.z = 0.35; g.add(bl);
    g.add(mesh(new THREE.BoxGeometry(0.012, 0.26, 0.015), glow(0xff4a8a, 1.4), 0, -0.84, 0));
  } else if (id === 'fairy') { // a bluebell wand
    g.add(yStick(0.014, 0.45, std(0x5ab04a), -0.75));
    const bell = mesh(new THREE.ConeGeometry(0.07, 0.12, 8, 1, true), std(0x6ad8ff, { e: 0x6ad8ff, ei: 0.4 }), 0, -1.02, 0); bell.material.side = THREE.DoubleSide; g.add(bell);
    g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), glow(0xffffff, 3), 0, -1.09, 0));
  } else if (id === 'eclipse') { // a scepter crowned with a black sun
    g.add(yStick(0.022, 0.8, std(0x2a1a3a, { m: 0.6 }), -0.9));
    g.add(mesh(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, -1.38, 0));
    g.add(mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 24), glow(0xffa83a, 2.6), 0, -1.38, 0));
  } else if (id === 'terra') { // a stone-headed staff
    g.add(yStick(0.025, 0.7, std(0x6a4a2a, { r: 0.9 }), -0.88));
    const st = mesh(new THREE.DodecahedronGeometry(0.13, 0), std(0x8a6a4a, { r: 0.9 }), 0, -1.32, 0); g.add(st);
    g.add(mesh(new THREE.OctahedronGeometry(0.06, 0), glow(0xffd27a, 2.4), 0, -1.32, -0.1));
  } else if (id === 'paper') { // a folding fan
    g.add(yStick(0.015, 0.2, std(0x2a2a3a), -0.6));
    for (let k = 0; k < 7; k++) { const r = mesh(new THREE.BoxGeometry(0.02, 0.35, 0.003), std(k % 2 ? 0xfff4f0 : 0xff8a8a, { r: 0.9 }), 0, -0.85, 0); r.geometry.translate(0, -0.17, 0); r.position.y = -0.68; r.rotation.z = (k - 3) * 0.22; g.add(r); }
  } else if (id === 'gravity') { // a rod with an orbiting dark sphere
    g.add(yStick(0.02, 0.6, std(0x1a1a3a, { m: 0.7 }), -0.85));
    g.add(mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshBasicMaterial({ color: 0x0a0a1a }), 0, -1.25, 0));
    const r = mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 24), glow(0xa89aff, 2.4), 0, -1.25, 0); r.rotation.x = 1.2; g.add(r);
  } else if (id === 'nurse') { // a giant syringe
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), basic(0xffffff, { opacity: 0.8 }), 0, -0.8, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 10), glow(0xff8ac8, 1.6), 0, -0.82, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), std(0xc8c8d8, { m: 0.9 }), 0, -1.15, 0));
    g.add(mesh(new THREE.BoxGeometry(0.14, 0.02, 0.04), std(0xff3a6a), 0, -0.55, 0));
  } else if (id === 'dragon') { // a dragon-head staff
    g.add(yStick(0.024, 0.65, std(0x3a1a1a, { m: 0.5 }), -0.88));
    const hd = mesh(new THREE.ConeGeometry(0.08, 0.25, 6), std(0xc8202a, { e: 0x5a0a0a, ei: 0.4 }), 0, -1.3, -0.04); hd.rotation.x = Math.PI / 2 + 0.6; g.add(hd);
    for (const sx of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.02, 0.12, 4), std(0xffc83a), sx * 0.05, -1.24, 0.04); h.rotation.x = -0.5; g.add(h); }
    g.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), glow(0xff6a2a, 3), 0, -1.38, -0.1));
  } else if (id === 'venom') { // a snake-coiled staff
    g.add(yStick(0.02, 0.7, std(0x1a1a14), -0.88));
    for (let k = 0; k < 8; k++) g.add(mesh(new THREE.SphereGeometry(0.03, 6, 6), std(0x6acc3a, { e: 0x2a5a1a, ei: 0.3 }), Math.cos(k * 1.2) * 0.04, -0.6 - k * 0.08, Math.sin(k * 1.2) * 0.04));
    g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), glow(0xb8ff3a, 2.4), 0, -1.3, 0));
  } else if (id === 'mirror') { // a hand mirror
    g.add(yStick(0.018, 0.3, std(0xc8c8d8, { m: 0.9 }), -0.68));
    g.add(mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 24), std(0xff8ae8, { m: 0.8 }), 0, -0.98, 0));
    g.add(mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: 1, roughness: 0.05, emissive: 0x6a8aff, emissiveIntensity: 0.4, side: THREE.DoubleSide }), 0, -0.98, 0));
  } else if (id === 'blizzard') { // a staff crowned with a big snowflake
    g.add(yStick(0.02, 0.7, std(0xe8f4ff, { m: 0.6 }), -0.88));
    for (let k = 0; k < 3; k++) { const b = mesh(new THREE.BoxGeometry(0.02, 0.3, 0.02), glow(0x9ad8ff, 2.2), 0, -1.3, 0); b.rotation.x = k * 1.047; g.add(b); }
  } else if (id === 'gem') { // a wand topped with a big pink gem
    g.add(yStick(0.018, 0.5, std(0xffd27a, { m: 0.9, r: 0.2 }), -0.78));
    const gm = mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ color: 0xff5ac8, emissive: 0xff5ac8, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.1 }), 0, -1.12, 0); gm.scale.y = 1.4; g.add(gm);
  } else if (id === 'paint') { // a giant paintbrush dripping colour
    g.add(yStick(0.022, 0.7, std(0xc8823a, { r: 0.7 }), -0.88));
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.08, 8), std(0xc8c8d8, { m: 0.9 }), 0, -1.26, 0));
    const tip = mesh(new THREE.ConeGeometry(0.06, 0.2, 8), std(0xff3a3a, { r: 0.8 }), 0, -1.4, 0); tip.rotation.x = Math.PI; g.add(tip);
  } else if (id === 'science') { // a ray gun with a bubbling flask
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.35, 10), std(0xffffff, { m: 0.5 }), 0, -0.7, 0));
    for (let k = 0; k < 3; k++) g.add(mesh(new THREE.TorusGeometry(0.06 - k * 0.008, 0.01, 6, 14), glow(0x5aff8a, 2), 0, -0.82 - k * 0.06, 0).rotateX(Math.PI / 2));
    g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), basic(0x5aff8a, { opacity: 0.8 }), 0.07, -0.58, 0));
  } else if (id === 'spear') { // a long spear of light
    g.add(yStick(0.018, 1.6, std(0xe8eef8, { m: 0.6 }), -1.1));
    const tip = mesh(new THREE.ConeGeometry(0.05, 0.3, 4), glow(0x9ad0ff, 2.4), 0, -2.05, 0); tip.rotation.x = Math.PI; g.add(tip);
    g.add(mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), std(0xffd76a, { m: 0.9 }), 0, -1.86, 0).rotateX(Math.PI / 2));
  } else if (id === 'duelist') { // a slender rapier with a swept hilt
    g.add(mesh(new THREE.TorusGeometry(0.06, 0.01, 6, 16, Math.PI), std(0xffd76a, { m: 0.9 }), 0, -0.6, 0));
    g.add(yStick(0.012, 0.1, std(0x1a1a3a), -0.55));
    g.add(mesh(new THREE.BoxGeometry(0.012, 0.95, 0.012), std(0xf0f0f8, { m: 0.95, r: 0.1 }), 0, -1.1, 0));
  } else if (id === 'star') { // a wand with a big twinkling star
    g.add(yStick(0.018, 0.55, std(0xff9ad8), -0.8));
    const st = mesh(GEO.star, glow(0xffe05a, 2.6), 0, -1.15, 0); st.scale.setScalar(0.1); st.rotation.x = Math.PI / 2; g.add(st);
  } else if (id === 'blades') { // a single glowing phantom sword
    g.add(yStick(0.02, 0.15, std(0x2a2244), -0.58));
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.03, 0.04), glow(0xb89aff, 1.8), 0, -0.67, 0));
    g.add(mesh(new THREE.BoxGeometry(0.045, 0.85, 0.012), new THREE.MeshStandardMaterial({ color: 0xf4f0ff, emissive: 0xb89aff, emissiveIntensity: 0.6, transparent: true, opacity: 0.85, metalness: 0.8, roughness: 0.1 }), 0, -1.1, 0));
  } else if (id === 'rainbow') { // a wand topped with a little rainbow and a cloud
    g.add(yStick(0.018, 0.5, std(0xffffff), -0.78));
    RAINBOW.forEach((col, k) => { if (k % 2) return; g.add(mesh(new THREE.TorusGeometry(0.13 - k * 0.012, 0.012, 6, 16, Math.PI), glow(col, 2), 0, -1.08, 0).rotateX(Math.PI / 2).rotateZ(Math.PI / 2)); });
    g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0xffffff, { r: 0.9 }), 0, -1.05, 0.05));
  } else if (id === 'paladin') { // a massive white-and-gold lance with a vamplate
    g.add(yStick(0.03, 0.4, std(0xffffff, { m: 0.5 }), -0.65));
    const vp = mesh(new THREE.ConeGeometry(0.16, 0.3, 12, 1, true), std(0xffd76a, { m: 0.45, r: 0.3, side: THREE.DoubleSide }), 0, -0.9, 0); g.add(vp);
    const ln = mesh(new THREE.ConeGeometry(0.1, 1.9, 10), std(0xf4f4ff, { m: 0.35, r: 0.25 }), 0, -2.0, 0); ln.rotation.x = Math.PI; g.add(ln);
    g.add(mesh(new THREE.BoxGeometry(0.02, 1.6, 0.02), glow(0xffd76a, 2.2), 0, -1.95, -0.06));
  } else if (id === 'blitz') { // a short sword with a crackling edge
    g.add(yStick(0.02, 0.15, std(0x2a2a3a), -0.58));
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.04), std(0xffc83a, { m: 0.8 }), 0, -0.66, 0));
    g.add(mesh(new THREE.BoxGeometry(0.04, 0.7, 0.012), std(0xe8e8f0, { m: 0.95 }), 0, -1.02, 0));
    g.add(mesh(new THREE.BoxGeometry(0.045, 0.7, 0.004), glow(0xffc83a, 1.6), 0, -1.02, 0.008));
  } else if (id === 'phone') { // a smartphone in a cute bunny case, screen glowing
    g.add(mesh(new THREE.BoxGeometry(0.17, 0.3, 0.025), std(0xff9ac8, { r: 0.5 }), 0, -0.72, 0));
    g.add(mesh(new THREE.PlaneGeometry(0.14, 0.26), basic(0xd8ccff), 0, -0.72, -0.014).rotateY(Math.PI));
    for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.03, 8, 6), std(0xff9ac8), sx * 0.05, -0.55, 0.01); e.scale.set(0.7, 2.2, 0.5); g.add(e); }
  } else if (id === 'beast') { // bare claws
    for (let k = 0; k < 3; k++) { const cl = mesh(new THREE.ConeGeometry(0.02, 0.28, 4), glow(0xff3a3a, 1.2), (k - 1) * 0.05, -0.72, 0); cl.rotation.x = Math.PI; g.add(cl); }
    g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), std(0x4a4a5a, { r: 0.9 }), 0, -0.56, 0));
  } else if (id === 'dawn') { // a golden sun-staff
    g.add(yStick(0.022, 0.7, std(0xfff4d0, { m: 0.6 }), -0.88));
    const sun = mesh(GEO.star, glow(0xffe08a, 3), 0, -1.3, 0); sun.scale.setScalar(0.13); sun.rotation.x = Math.PI / 2; g.add(sun);
    g.add(mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 24), glow(0xffffff, 2.4), 0, -1.3, 0));
  } else if (id === 'chainblade') {
    g.add(yStick(0.025, 0.22, std(0x2a1018), -0.6));
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 6), std(0x3a3a44, { m: 0.9 }), 0, -0.72, 0));
    const segs = new THREE.Group();
    for (let q = 0; q < 8; q++) {
      segs.add(mesh(new THREE.BoxGeometry(0.018, 0.11, 0.06), std(0xdcdce6, { r: 0.18, m: 0.95 }), 0, -0.8 - q * 0.122, 0));
      segs.add(mesh(new THREE.BoxGeometry(0.022, 0.012, 0.07), glow(c.main.color, 2.2), 0, -0.862 - q * 0.122, 0));
    }
    g.add(segs); g.userData.chainSegs = segs;
  } else {
    g.add(yStick(0.025, 0.22, std(0x7a1020), -0.6));
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), std(0xffd76a, { m: 0.8 }), 0, -0.72, 0));
    g.add(mesh(new THREE.BoxGeometry(0.018, 1.0, 0.06), std(0xeeeef4, { r: 0.15, m: 0.95 }), 0, -1.23, 0));
    g.add(mesh(new THREE.BoxGeometry(0.02, 1.0, 0.012), glow(c.main.color, 1.8), 0, -1.23, -0.035));
  }
  return g;
}

/* ---------------- magical-girl model ---------------- */
function makeGirl(c) {
  const g = new THREE.Group();
  const cosmic = c.id === 'cosmic';
  const starry = (col) => new THREE.MeshStandardMaterial({ color: col, map: TEX.night, emissiveMap: TEX.night, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.4 });
  const skin = std(cosmic ? (c.rival ? 0xc8b8e8 : 0xf0e8ff) : 0xffe2d2, { r: 0.8, m: 0 }), hair = cosmic ? starry(c.rival ? 0x6a3a9a : 0xc8c8ff) : std(c.hair, { r: 0.5, m: 0.05 });
  const outfit = cosmic ? starry(c.rival ? 0x5a2a6a : 0xffffff) : std(c.outfit, { r: 0.6, m: 0.05 }), white = std(c.id === 'guns' ? 0xf4f0f8 : 0xffffff, { r: 0.7, m: 0 });
  const accent = std(c.accent, { r: 0.4, m: 0.1, e: c.accent, ei: 0.35 });
  const eyeM = std(0x2a1238, { r: 0.2, m: 0 }), eyeHi = new THREE.MeshBasicMaterial({ color: c.accent });
  const flashMats = [skin, outfit, hair, white];
  const legs = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.11, 0.78, 0);
    leg.add(mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.74, 8), c.id === 'guns' ? outfit : white, 0, -0.37, 0));
    leg.add(mesh(new THREE.BoxGeometry(0.13, 0.09, 0.22), accent, 0, -0.74, -0.03));
    g.add(leg);
    legs.push(leg);
  }
  const skirtMat = outfit.clone(); skirtMat.side = THREE.DoubleSide; flashMats.push(skirtMat);
  g.add(mesh(new THREE.CylinderGeometry(0.17, isAkane(c) ? 0.38 : 0.48, 0.46, 18, 1, true), skirtMat, 0, 0.86, 0));
  const frill = mesh(new THREE.TorusGeometry(isAkane(c) ? 0.37 : 0.47, 0.04, 6, 24), c.id === 'guns' ? accent : white, 0, 0.64, 0); frill.rotation.x = Math.PI / 2;
  g.add(frill, mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.42, 12), outfit, 0, 1.28, 0));
  for (const sx of [-1, 1]) { const b = mesh(GEO.cube, accent, sx * 0.07, 1.38, -0.17); b.scale.set(0.12, 0.08, 0.04); b.rotation.z = sx * 0.4; g.add(b); }
  const emblem = c.id === 'love' ? GEO.heart : c.id === 'lightning' ? GEO.bolt : GEO.star;
  const brooch = mesh(emblem, glow(c.accent, 1.8), 0, 1.38, -0.2); brooch.scale.setScalar(0.045); g.add(brooch);
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.24, 1.44, 0);
    arm.add(mesh(new THREE.SphereGeometry(0.095, 10, 8), outfit));
    arm.add(mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.55, 8), c.id === 'guns' ? white : skin, 0, -0.29, 0));
    g.add(arm);
    arms.push(arm);
  }
  arms[1].add(buildHandProp(c.id));
  if (c.id === 'guns' || c.id === 'brawler' || c.id === 'assassin') arms[0].add(buildHandProp(c.id));
  // head
  const head = new THREE.Group();
  head.position.y = 1.68;
  head.add(mesh(new THREE.SphereGeometry(0.23, 18, 14), skin));
  head.add(mesh(new THREE.SphereGeometry(0.25, 18, 14), hair, 0, 0.06, 0.07));
  const bangs = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, 0, 0.15, -0.16); bangs.scale.set(1.6, 0.6, 0.6); head.add(bangs);
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.055, 10, 8), eyeM, sx * 0.085, -0.01, -0.2); eye.scale.set(1, 1.4, 0.5);
    head.add(eye, mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeHi, sx * 0.085 - 0.015, 0.02, -0.226));
  }
  if (c.style === 'twin') {
    for (const sx of [-1, 1]) {
      const tail = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, sx * 0.29, -0.16, 0.08); tail.scale.set(0.6, 1.7, 0.6);
      const clip = mesh(GEO.heart, accent, sx * 0.25, 0.1, 0.02); clip.scale.setScalar(0.06);
      head.add(tail, clip);
    }
    const wingMat = std(0xffffff, { e: 0xffc0e0, ei: 0.4 });
    for (const sx of [-1, 1]) { const w = mesh(GEO.heart, wingMat, sx * 0.22, -0.3, 0.28); w.scale.set(0.16, 0.12, 0.03); w.rotation.set(0, sx * 0.6, sx * -0.5); head.add(w); }
  } else if (c.style === 'long') {
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.35, 0.16); back.scale.set(1.2, 2.3, 0.6); head.add(back);
    const drop = mesh(new THREE.SphereGeometry(0.05, 10, 8), glow(0x9fe8ff, 1.5), 0.2, 0.12, -0.05); drop.scale.y = 1.5; head.add(drop);
    const shell = mesh(new THREE.SphereGeometry(0.06, 8, 6), white, -0.2, 0.14, -0.04); shell.scale.set(1, 0.6, 0.6); head.add(shell);
  } else if (c.style === 'spiky') {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const sp = mesh(new THREE.ConeGeometry(0.07, 0.26, 6), hair, Math.cos(a) * 0.2, 0.12 + Math.sin(k) * 0.04, Math.sin(a) * 0.2 + 0.06);
      sp.lookAt(sp.position.clone().multiplyScalar(3).setY(0.5)); sp.rotateX(Math.PI / 2);
      head.add(sp);
    }
    const bolt = mesh(GEO.bolt, glow(0xffe14d, 2), 0.22, 0.12, -0.06); bolt.scale.setScalar(0.07); head.add(bolt);
  } else if (c.style === 'hat') {
    for (const sx of [-1, 1]) { const side = mesh(new THREE.SphereGeometry(0.13, 10, 8), hair, sx * 0.2, -0.12, 0.02); side.scale.set(0.6, 1.1, 0.8); head.add(side); }
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), outfit, 0, 0, 0));
    hat.add(mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.2, 16), outfit, 0, 0.1, 0));
    hat.add(mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.04, 16), accent, 0, 0.03, 0));
    hat.position.set(0.06, 0.26, 0.02); hat.rotation.z = -0.25;
    head.add(hat);
    const collar = mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 20), white, 0, -0.24, 0); collar.rotation.x = Math.PI / 2; head.add(collar);
  } else if (c.style === 'cosmic') {
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.42, 0.18); back.scale.set(1.3, 2.6, 0.6); head.add(back);
    for (const sx of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.1, 10, 8), hair, sx * 0.24, -0.3, -0.02); lock.scale.set(0.5, 2, 0.5); head.add(lock); }
    const moonClip = mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 20, Math.PI * 1.3), glow(0xfff2c0, 2), 0.2, 0.16, -0.04); moonClip.rotation.y = Math.PI / 2; head.add(moonClip);
    const tiara = mesh(GEO.star, glow(0xe8dcff, 2.4), 0, 0.24, -0.16); tiara.scale.setScalar(0.06); head.add(tiara);
    for (let k = 0; k < 7; k++) { // twinkling stars caught in her hair
      const s = mesh(GEO.star, basic(0xffffff), rand(-0.25, 0.25), rand(-0.7, 0.2), rand(0.1, 0.3)); s.scale.setScalar(rand(0.015, 0.03)); head.add(s);
    }
  } else if (c.style === 'flame') {
    for (let k = 0; k < 7; k++) { // hair that flickers upward like flames
      const f = mesh(new THREE.ConeGeometry(0.09, 0.42, 6), k % 2 ? hair : std(0xffb03a, { e: 0xff6a1a, ei: 0.6 }), (k - 3) * 0.07, 0.3 + Math.cos((k - 3) * 0.5) * 0.08, 0.1 + Math.abs(k - 3) * 0.02);
      f.rotation.z = -(k - 3) * 0.22; f.rotation.x = -0.35; head.add(f);
    }
    const tail = mesh(new THREE.ConeGeometry(0.12, 0.6, 8), hair, 0, -0.15, 0.3); tail.rotation.x = 2.4; head.add(tail);
    const clip = mesh(GEO.star, glow(0xffb03a, 2), 0.22, 0.12, -0.05); clip.scale.setScalar(0.05); head.add(clip);
  } else if (c.style === 'bob') {
    const bob = mesh(new THREE.SphereGeometry(0.27, 16, 12), hair, 0, -0.02, 0.05); bob.scale.set(1.05, 0.95, 1); head.add(bob);
    const flake = mesh(GEO.star, glow(0xbff4ff, 2), 0.2, 0.16, -0.08); flake.scale.setScalar(0.06); head.add(flake);
    const earmuff = mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 20, Math.PI), std(0x3a7ad8), 0, 0.02, 0.02); head.add(earmuff);
    for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), std(0xffffff, { r: 0.9 }), sx * 0.25, 0, 0.02));
  } else if (c.style === 'idol') {
    for (const sx of [-1, 1]) { // long idol twintails
      const tail = mesh(new THREE.SphereGeometry(0.13, 12, 10), hair, sx * 0.3, -0.3, 0.1); tail.scale.set(0.55, 2.6, 0.55); tail.rotation.z = sx * 0.12; head.add(tail);
      const scrunchie = mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 12), accent, sx * 0.27, 0.08, 0.07); scrunchie.rotation.y = Math.PI / 2; head.add(scrunchie);
    }
    const mic = new THREE.Group(); // headset mic
    mic.add(mesh(new THREE.TorusGeometry(0.245, 0.015, 6, 24, Math.PI), std(0x2a2a3a), 0, 0.03, 0.0));
    const arm = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6), std(0x2a2a3a), 0.2, -0.12, -0.12); arm.rotation.x = 1.1; mic.add(arm);
    mic.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), glow(0xff3ac8, 2), 0.17, -0.18, -0.21));
    head.add(mic);
    const star = mesh(GEO.star, glow(0xff70e0, 2), -0.2, 0.18, -0.08); star.scale.setScalar(0.05); head.add(star);
  } else if (c.style === 'drills') {
    for (const sx of [-1, 1]) { // twin ringlet curls, like candy swirls
      for (let k = 0; k < 4; k++) head.add(mesh(new THREE.TorusGeometry(0.075 - k * 0.008, 0.035, 6, 14), hair, sx * 0.3, -0.05 - k * 0.12, 0.06).rotateX(Math.PI / 2));
      const bow = mesh(GEO.heart, accent, sx * 0.24, 0.17, 0.02); bow.scale.setScalar(0.055); head.add(bow);
    }
    const lolli = new THREE.Group(); // a lollipop hairpin
    lolli.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), std(0xffffff), 0, -0.09, 0));
    lolli.add(mesh(new THREE.TorusGeometry(0.045, 0.02, 6, 16), std(0xff5f9a, { e: 0xff5f9a, ei: 0.3 }), 0, 0.02, 0));
    lolli.position.set(0.18, 0.24, -0.04); lolli.rotation.z = -0.5;
    head.add(lolli);
  } else if (c.style === 'wind') {
    for (let k = 0; k < 5; k++) { // short windswept hair, flicking back
      const f = mesh(new THREE.ConeGeometry(0.07, 0.36, 6), hair, (k - 2) * 0.09, 0.08 + Math.cos(k) * 0.04, 0.24); f.rotation.x = 1.9; head.add(f);
    }
    for (const sx of [-1, 1]) { // ribbons streaming behind
      const rib = mesh(new THREE.BoxGeometry(0.05, 0.02, 0.5), accent, sx * 0.12, 0.12, 0.42); rib.rotation.set(0.3, sx * 0.25, 0); head.add(rib);
    }
    const feather = mesh(GEO.heart, std(0xffffff, { e: 0xd8ffb0, ei: 0.5 }), -0.2, 0.2, -0.05); feather.scale.set(0.035, 0.08, 0.02); feather.rotation.z = 0.6; head.add(feather);
  } else if (c.style === 'buns') {
    for (const sx of [-1, 1]) {
      head.add(mesh(new THREE.SphereGeometry(0.11, 12, 10), hair, sx * 0.17, 0.2, 0.06));
      const rib = mesh(GEO.heart, accent, sx * 0.24, 0.26, 0.06); rib.scale.setScalar(0.05); rib.rotation.z = sx * 0.6; head.add(rib);
      const lock = mesh(new THREE.SphereGeometry(0.08, 10, 8), hair, sx * 0.21, -0.2, 0.0); lock.scale.set(0.5, 1.6, 0.5); head.add(lock);
    }
    const feather = mesh(GEO.heart, std(0xffffff, { e: 0x8ff0c0, ei: 0.5 }), 0.12, 0.28, -0.1); feather.scale.set(0.04, 0.08, 0.02); feather.rotation.z = -0.5; head.add(feather);
  } else if (c.style === 'brawler') { // a wild high ponytail and a fighter's headband with flowing tails
    const tail = mesh(new THREE.ConeGeometry(0.16, 0.6, 7), hair, 0, 0.12, 0.34); tail.rotation.x = 2.1; head.add(tail);
    for (let k = 0; k < 5; k++) { const sp = mesh(new THREE.ConeGeometry(0.06, 0.22, 5), hair, (k - 2) * 0.08, 0.26, -0.1 + Math.abs(k - 2) * 0.04); sp.rotation.set(-0.5, 0, (k - 2) * -0.35); head.add(sp); }
    head.add(mesh(new THREE.TorusGeometry(0.245, 0.03, 6, 24), std(0xff3a2a, { r: 0.6 }), 0, 0.08, 0.0).rotateX(Math.PI / 2 - 0.1));
    for (const sx of [-1, 1]) { const tl = mesh(GEO.cube, std(0xff3a2a, { r: 0.6 }), sx * 0.06, 0.02, 0.32); tl.scale.set(0.06, 0.26, 0.015); tl.rotation.set(0.5, 0, sx * 0.3); head.add(tl); }
    const st = mesh(GEO.star, glow(0xffd23a, 2), 0, 0.12, -0.24); st.scale.setScalar(0.05); head.add(st);
  } else if (c.style === 'ponytail') {
    const tail = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, 0, 0.0, 0.3); tail.scale.set(0.6, 1.9, 0.6); tail.rotation.x = 0.5; head.add(tail);
    head.add(mesh(new THREE.TorusGeometry(0.235, 0.025, 6, 24), accent, 0, 0.1, 0.0).rotateX(Math.PI / 2 - 0.15));
    const bow = mesh(GEO.cube, accent, 0, 0.18, 0.22); bow.scale.set(0.22, 0.08, 0.05); head.add(bow);
  } else if (c.style === 'flower') {
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.3, 0.16); back.scale.set(1.25, 2, 0.65); head.add(back);
    for (let k = 0; k < 5; k++) { // a crown of flowers
      const a = -0.9 + k * 0.45, fl = new THREE.Group();
      for (let q = 0; q < 5; q++) { const pt = mesh(new THREE.SphereGeometry(0.035, 6, 5), std(k % 2 ? 0xffffff : 0xff9ac8, { e: k % 2 ? 0xffffff : 0xff9ac8, ei: 0.2 }), Math.cos(q * 1.256) * 0.035, Math.sin(q * 1.256) * 0.035, 0); fl.add(pt); }
      fl.add(mesh(new THREE.SphereGeometry(0.02, 6, 5), glow(0xfff08a, 1.4)));
      fl.position.set(Math.sin(a) * 0.25, 0.17 + Math.cos(a) * 0.04, -Math.cos(a) * 0.08 + 0.02); fl.lookAt(fl.position.clone().multiplyScalar(3));
      head.add(fl);
    }
    for (const sx of [-1, 1]) { const lf = mesh(GEO.heart, std(0x5ab04a), sx * 0.27, 0.05, 0.05); lf.scale.set(0.04, 0.06, 0.01); lf.rotation.z = sx * 2.4; head.add(lf); }
  } else if (c.style === 'bunny') {
    for (const sx of [-1, 1]) { // tall bunny ears + odango buns
      const ear = new THREE.Group();
      const outer = mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xffffff, { r: 0.9 }), 0, 0.2, 0); outer.scale.set(1, 3.6, 0.5); ear.add(outer);
      const inner = mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xff9ac8), 0, 0.2, -0.02); inner.scale.set(1, 4, 0.4); ear.add(inner);
      ear.position.set(sx * 0.1, 0.2, 0.02); ear.rotation.z = -sx * 0.22; ear.rotation.x = 0.15;
      head.add(ear);
      head.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), hair, sx * 0.21, 0.13, 0.08));
      const tail = mesh(new THREE.SphereGeometry(0.1, 12, 10), hair, sx * 0.27, -0.35, 0.1); tail.scale.set(0.55, 2.6, 0.55); head.add(tail);
    }
    const cr = mesh(GEO.crescent, glow(0xffc83a, 2), 0, 0.2, -0.17); cr.scale.setScalar(0.06); cr.rotation.z = Math.PI * 0.5; head.add(cr);
  } else if (c.style === 'arcana') {
    const back = mesh(new THREE.SphereGeometry(0.21, 14, 10), hair, 0, -0.3, 0.15); back.scale.set(1.2, 1.8, 0.6); head.add(back);
    const hat = new THREE.Group(); // a little fortune-teller witch hat with a veil
    hat.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 24), outfit));
    hat.add(mesh(new THREE.ConeGeometry(0.15, 0.36, 16), outfit, 0, 0.18, 0));
    hat.add(mesh(new THREE.CylinderGeometry(0.152, 0.16, 0.04, 16), accent, 0, 0.03, 0));
    const card = mesh(new THREE.BoxGeometry(0.06, 0.09, 0.01), glow(0x40d0c0, 1.2), 0.08, 0.06, -0.13); card.rotation.y = 0.4; hat.add(card);
    hat.position.set(0, 0.24, 0.02); hat.rotation.set(-0.15, 0, 0.12);
    head.add(hat);
    for (let k = 0; k < 4; k++) { const coin = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 10), std(0xffd76a, { m: 0.9, r: 0.2 }), -0.2 + k * 0.13, 0.04, -0.21); coin.rotation.x = Math.PI / 2; head.add(coin); }
  } else if (c.style === 'cat') {
    for (const sx of [-1, 1]) { // cat ears
      head.add(mesh(new THREE.ConeGeometry(0.08, 0.18, 4), hair, sx * 0.15, 0.26, 0.02).rotateZ(-sx * 0.35));
      head.add(mesh(new THREE.ConeGeometry(0.045, 0.11, 4), std(0xff9ac8), sx * 0.15, 0.25, -0.02).rotateZ(-sx * 0.35));
    }
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.2, 0.14); back.scale.set(1.25, 1.3, 0.7); head.add(back);
    const bell = mesh(new THREE.SphereGeometry(0.04, 10, 8), std(0xffd76a, { m: 0.9, r: 0.2 }), 0, -0.27, -0.14); head.add(bell);
    const collar = mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 20), accent, 0, -0.22, 0); collar.rotation.x = Math.PI / 2; head.add(collar);
    const tail = new THREE.Group(); // a curling tail
    for (let k = 0; k < 7; k++) tail.add(mesh(new THREE.SphereGeometry(0.045 - k * 0.002, 8, 6), hair, 0, k * 0.09, Math.sin(k * 0.5) * 0.12));
    tail.position.set(0, 0.85, 0.42); tail.rotation.x = -0.4;
    g.add(tail);
  } else if (c.style === 'sleepy') {
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.18, 0.12); back.scale.set(1.3, 1.5, 0.8); head.add(back);
    const cap = new THREE.Group(); // a floppy nightcap
    cap.add(mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 20), std(0xffffff, { r: 0.95 })));
    const cone = mesh(new THREE.ConeGeometry(0.22, 0.5, 16), outfit, 0.12, 0.18, 0.05); cone.rotation.z = -0.9; cap.add(cone);
    cap.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xffffff, { r: 0.95 }), 0.36, 0.06, 0.06));
    for (let k = 0; k < 4; k++) { const st = mesh(GEO.star, glow(0xffe08a, 1.4), rand(-0.05, 0.25), rand(0.05, 0.25), rand(-0.1, 0.1)); st.scale.setScalar(0.022); cap.add(st); }
    cap.position.set(0, 0.2, 0.03);
    head.add(cap);
    const pillow = mesh(new THREE.BoxGeometry(0.34, 0.22, 0.12), std(0xe8e0ff, { r: 0.95 }), 0, -0.55, 0.3); pillow.rotation.x = 0.2; head.add(pillow); // pillow on her back
  } else if (c.style === 'dawn') {
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.5, 0.17); back.scale.set(1.35, 3, 0.6); head.add(back);
    for (const sx of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.09, 10, 8), hair, sx * 0.25, -0.32, -0.02); lock.scale.set(0.5, 2.2, 0.5); head.add(lock); }
    const tiara = mesh(GEO.star, glow(0xffd76a, 3), 0, 0.22, -0.17); tiara.scale.setScalar(0.07); head.add(tiara);
    const halo = mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 32), glow(0xfff0b0, 3), 0, 0.42, 0.06); halo.rotation.x = Math.PI / 2; head.add(halo);
    const disc = mesh(new THREE.RingGeometry(0.55, 0.62, 40), basic(0xffd76a, { opacity: 0.8, add: true, side: THREE.DoubleSide }), 0, 1.5, 0.35); g.add(disc);
    for (let k = 0; k < 12; k++) { const r = mesh(new THREE.ConeGeometry(0.03, 0.3, 4), basic(0xfff0b0, { opacity: 0.8, add: true }), Math.cos(k * 0.5236) * 0.75, 1.5 + Math.sin(k * 0.5236) * 0.75, 0.36); r.rotation.z = k * 0.5236 - Math.PI / 2; g.add(r); }
    for (const sx of [-1, 1]) { // great white seraph wings, always unfurled
      const wing = new THREE.Group();
      for (let k = 0; k < 7; k++) {
        const f = mesh(GEO.sphere, std(0xffffff, { r: 0.5, e: 0xffe08a, ei: 0.6 }), sx * (0.25 + k * 0.2), 0.45 - k * 0.1, 0);
        f.scale.set(0.3, 0.08, 0.03); f.rotation.z = sx * (0.9 - k * 0.22); wing.add(f);
      }
      wing.position.set(sx * 0.1, 1.42, 0.26); wing.rotation.y = -sx * 0.45;
      g.add(wing);
    }
  } else if (c.style === 'miko') { // long hair tied low with a paper ribbon
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.42, 0.16); back.scale.set(1.1, 2.6, 0.55); head.add(back);
    const tie = mesh(GEO.cube, std(0xffffff), 0, -0.22, 0.27); tie.scale.set(0.16, 0.06, 0.04); head.add(tie);
    for (const sx of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.07, 8, 6), hair, sx * 0.22, -0.2, -0.05); lock.scale.set(0.6, 2, 0.6); head.add(lock); }
    const sash = mesh(new THREE.TorusGeometry(0.19, 0.04, 6, 20), accent, 0, 1.08, 0); sash.rotation.x = Math.PI / 2; g.add(sash);
    for (const sx of [-1, 1]) { const sl = mesh(new THREE.BoxGeometry(0.22, 0.3, 0.16), white, sx * 0.33, 1.25, 0); g.add(sl); } // wide miko sleeves
  } else if (c.style === 'witch') { // a huge crooked witch hat wrapped in thorny vines
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.45, 0.16); back.scale.set(1.3, 2.6, 0.6); head.add(back);
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 28), outfit));
    const cone = mesh(new THREE.ConeGeometry(0.2, 0.62, 16), outfit, 0, 0.3, 0); hat.add(cone);
    const tip = mesh(new THREE.ConeGeometry(0.08, 0.3, 10), outfit, 0.12, 0.66, 0.04); tip.rotation.z = -1; hat.add(tip);
    for (let k = 0; k < 10; k++) { const a = k * 0.628; const th = mesh(new THREE.ConeGeometry(0.02, 0.09, 4), accent, Math.cos(a) * 0.21, 0.06 + (k % 3) * 0.03, Math.sin(a) * 0.21); th.rotation.z = -Math.cos(a) * 1.3; th.rotation.x = Math.sin(a) * 1.3; hat.add(th); }
    hat.add(mesh(new THREE.TorusGeometry(0.205, 0.025, 6, 20), std(0x2a5a1a), 0, 0.05, 0).rotateX(Math.PI / 2));
    const rose = mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0x8a0a2a, { e: 0x5a0a1a, ei: 0.4 }), 0.16, 0.1, -0.13); hat.add(rose);
    hat.position.set(0, 0.24, 0.02); hat.rotation.z = 0.1;
    head.add(hat);
  } else if (c.style === 'vampire') { // drills, a bat-wing bow and a high collared cape
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 4; k++) head.add(mesh(new THREE.TorusGeometry(0.07 - k * 0.008, 0.035, 6, 14), hair, sx * 0.3, -0.08 - k * 0.12, 0.06).rotateX(Math.PI / 2));
      const w = mesh(GEO.heart, std(0x1a0a14, { e: 0xff2a4a, ei: 0.2 }), sx * 0.14, 0.27, 0.02); w.scale.set(0.12, 0.07, 0.02); w.rotation.z = sx * 1.9; head.add(w);
    }
    head.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), glow(0xff2a4a, 1.6), 0, 0.27, 0.02));
    const collar = new THREE.Group();
    for (const sx of [-1, 1]) { const c2 = mesh(new THREE.BoxGeometry(0.28, 0.32, 0.02), std(0x8a0a1a, { r: 0.5 }), sx * 0.2, -0.18, 0.12); c2.rotation.set(-0.3, sx * 0.6, 0); collar.add(c2); }
    head.add(collar);
    const cape = mesh(new THREE.ConeGeometry(0.55, 1.4, 16, 1, true), std(0x1a0a14, { r: 0.6 }), 0, 1.0, 0.15); cape.material.side = THREE.DoubleSide; g.add(cape);
  } else if (c.style === 'puppet') { // a giant bow, porcelain ringlets and puppet-cross strings overhead
    for (const sx of [-1, 1]) {
      const curl = mesh(new THREE.SphereGeometry(0.1, 10, 8), hair, sx * 0.27, -0.28, 0.06); curl.scale.set(0.7, 2, 0.7); head.add(curl);
      const lobe = mesh(GEO.heart, accent, sx * 0.2, 0.26, 0.1); lobe.scale.set(0.16, 0.12, 0.04); lobe.rotation.z = sx * 1.7; head.add(lobe);
    }
    head.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), accent, 0, 0.26, 0.1));
    for (const sx of [-1, 1]) { const st = mesh(new THREE.CircleGeometry(0.05, 10), basic(0xff7ae0), sx * 0.12, -0.08, -0.215); head.add(st); } // rosy doll cheeks
    const cross = new THREE.Group();
    cross.add(mesh(new THREE.BoxGeometry(0.7, 0.04, 0.06), std(0x4a2a1a), 0, 0, 0), mesh(new THREE.BoxGeometry(0.06, 0.04, 0.5), std(0x4a2a1a), 0, 0, 0));
    for (const [x, z] of [[-0.33, 0], [0.33, 0], [0, 0.24], [0, -0.24]]) { const str = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.95, 4), basic(0xf0d8ff), x * 0.8, -0.48, z * 0.8); cross.add(str); }
    cross.position.y = 1.15;
    head.add(cross);
  } else if (c.style === 'angel') { // long silver hair, a cracked black halo and great black wings
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.5, 0.17); back.scale.set(1.25, 2.9, 0.6); head.add(back);
    const halo = mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 28, Math.PI * 1.7), basic(0x16161e), 0, 0.36, 0.04); halo.rotation.x = Math.PI / 2; head.add(halo);
    const hg = mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 28, Math.PI * 1.7), basic(0xb08aff, { opacity: 0.8, add: true }), 0, 0.36, 0.04); hg.rotation.x = Math.PI / 2; head.add(hg);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      for (let k = 0; k < 6; k++) {
        const f = mesh(GEO.sphere, std(0x16161e, { r: 0.7, e: 0x2a1a4a, ei: 0.3 }), sx * (0.2 + k * 0.17), 0.3 - k * 0.12, 0);
        f.scale.set(0.24, 0.07, 0.03); f.rotation.z = sx * (0.7 - k * 0.22); wing.add(f);
      }
      wing.position.set(sx * 0.08, 1.4, 0.22); wing.rotation.y = -sx * 0.5;
      g.add(wing);
    }
  } else if (c.style === 'clock') { // twin tails with gear clips and a tiny top hat with a clock face
    for (const sx of [-1, 1]) {
      const tail = mesh(new THREE.SphereGeometry(0.13, 12, 10), hair, sx * 0.3, -0.25, 0.08); tail.scale.set(0.55, 2.1, 0.55); head.add(tail);
      const gear = mesh(new THREE.TorusGeometry(0.06, 0.02, 4, 8), std(0xffd76a, { m: 0.9, r: 0.25 }), sx * 0.27, 0.08, 0.06); gear.rotation.y = Math.PI / 2; head.add(gear);
    }
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 18), outfit), mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 16), outfit, 0, 0.1, 0));
    const face = mesh(new THREE.CircleGeometry(0.07, 16), basic(0xfff4d0), 0, 0.1, -0.101); face.rotation.y = Math.PI; hat.add(face);
    hat.add(mesh(new THREE.BoxGeometry(0.008, 0.05, 0.005), basic(0x1e1a14), 0, 0.12, -0.105));
    hat.position.set(0.1, 0.26, 0); hat.rotation.z = -0.3;
    head.add(hat);
    const key = new THREE.Group(); // a wind-up key in her back
    key.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), std(0xffd76a, { m: 0.9 }), 0, 0, 0.1).rotateX(Math.PI / 2));
    for (const sx of [-1, 1]) key.add(mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 12), std(0xffd76a, { m: 0.9 }), sx * 0.07, 0, 0.2));
    key.position.set(0, 1.3, 0.12);
    g.add(key);
    g.userData.windKey = key;
  } else if (c.style === 'reaper') { // long dark hair, a glowing butterfly ornament and great swallowtail wings
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.45, 0.16); back.scale.set(1.3, 2.7, 0.6); head.add(back);
    for (const sx of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.09, 10, 8), hair, sx * 0.24, -0.25, -0.04); lock.scale.set(0.5, 2, 0.5); head.add(lock); }
    for (const sx of [-1, 1]) { const w = mesh(GEO.heart, glow(0x9a7aff, 1.8), 0.2 + sx * 0.06, 0.17, -0.06); w.scale.set(0.05, 0.04, 0.01); w.rotation.z = sx * 1.6; head.add(w); }
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x1e1630, emissive: 0x6a3ac8, emissiveIntensity: 0.55, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) for (const [y, sc, rz] of [[1.55, 0.42, 0.5], [1.15, 0.3, 2.2]]) {
      const w = mesh(GEO.heart, wingMat, sx * 0.32, y, 0.24); w.scale.set(sc, sc * 0.85, 0.02); w.rotation.set(0, -sx * 0.35, sx * rz); g.add(w);
      const dot = mesh(new THREE.CircleGeometry(sc * 0.18, 10), basic(0x6ad8ff), sx * 0.4, y + 0.05, 0.27); dot.rotation.y = Math.PI - sx * 0.35; g.add(dot);
    }
  } else if (c.style === 'visor') { // a neat bob, a glowing laser visor and little antenna fins
    const bob = mesh(new THREE.SphereGeometry(0.265, 16, 12), hair, 0, 0.0, 0.05); bob.scale.set(1.05, 0.92, 1); head.add(bob);
    const visor = mesh(new THREE.TorusGeometry(0.235, 0.035, 6, 24, Math.PI * 0.9), basic(0x3affd8, { opacity: 0.85, add: true }), 0, 0.0, 0.0); visor.rotation.set(Math.PI / 2, 0, Math.PI * 1.05); visor.scale.z = 1.6; head.add(visor);
    for (const sx of [-1, 1]) { const fin = mesh(new THREE.ConeGeometry(0.035, 0.18, 4), std(0xffffff, { m: 0.6 }), sx * 0.26, 0.12, 0.04); fin.rotation.z = -sx * 0.6; head.add(fin); head.add(mesh(new THREE.SphereGeometry(0.02, 6, 6), glow(0xff3ad8, 2.5), sx * 0.3, 0.2, 0.04)); }
  } else if (c.style === 'neko') { // fluffy white hair, calico cat ears, a big ribbon and a golden bell
    const back = mesh(new THREE.SphereGeometry(0.21, 14, 10), hair, 0, -0.22, 0.14); back.scale.set(1.3, 1.5, 0.7); head.add(back);
    for (const sx of [-1, 1]) {
      head.add(mesh(new THREE.ConeGeometry(0.08, 0.18, 4), sx < 0 ? std(0xff9a3a) : hair, sx * 0.15, 0.26, 0.02).rotateZ(-sx * 0.35));
      head.add(mesh(new THREE.ConeGeometry(0.045, 0.11, 4), std(0xffc8d0), sx * 0.15, 0.25, -0.02).rotateZ(-sx * 0.35));
      const rib = mesh(GEO.heart, accent, sx * 0.08, -0.24, -0.16); rib.scale.set(0.06, 0.045, 0.02); rib.rotation.z = sx * 1.7; head.add(rib);
    }
    head.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), std(0xffd23a, { m: 0.9, r: 0.2 }), 0, -0.3, -0.15));
    const tail = new THREE.Group();
    for (let k = 0; k < 7; k++) tail.add(mesh(new THREE.SphereGeometry(0.045 - k * 0.002, 8, 6), k > 4 ? std(0xff9a3a) : hair, 0, k * 0.09, Math.sin(k * 0.5) * 0.12));
    tail.position.set(0, 0.85, 0.42); tail.rotation.x = -0.4; g.add(tail);
  } else if (c.style === 'android') { // sleek short hair, headphone ear-units and a little antenna
    const bob = mesh(new THREE.SphereGeometry(0.26, 16, 12), hair, 0, 0.02, 0.06); bob.scale.set(1.02, 0.9, 1); head.add(bob);
    for (const sx of [-1, 1]) {
      head.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), std(0xe8eef8, { m: 0.6, r: 0.25 }), sx * 0.25, 0, 0).rotateZ(Math.PI / 2));
      head.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16), glow(0x3affff, 2.4), sx * 0.285, 0, 0).rotateY(Math.PI / 2));
    }
    head.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4), std(0xe8eef8), 0.18, 0.28, 0.02));
    head.add(mesh(new THREE.SphereGeometry(0.025, 6, 6), glow(0x3affff, 3), 0.18, 0.39, 0.02));
    const seam = mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 24), glow(0x3affff, 2), 0, 1.1, 0); seam.rotation.x = Math.PI / 2; g.add(seam);
    const core = mesh(new THREE.CircleGeometry(0.05, 12), glow(0x3affff, 2.6), 0, 1.3, -0.165); core.rotation.y = Math.PI; g.add(core);
  } else if (c.style === 'popstar') { // a huge side ponytail, a star clip and a sparkly headset
    const tail = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, 0.28, -0.15, 0.12); tail.scale.set(0.6, 2.4, 0.6); tail.rotation.z = 0.35; head.add(tail);
    head.add(mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 12), accent, 0.24, 0.14, 0.08).rotateY(Math.PI / 2));
    const st = mesh(GEO.star, glow(0xffe06a, 2.4), -0.18, 0.2, -0.1); st.scale.setScalar(0.07); head.add(st);
    const mic = new THREE.Group();
    mic.add(mesh(new THREE.TorusGeometry(0.245, 0.012, 6, 24, Math.PI), std(0xffe06a, { m: 0.8 }), 0, 0.03, 0));
    const arm = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), std(0xffe06a, { m: 0.8 }), -0.2, -0.12, -0.12); arm.rotation.x = 1.1; mic.add(arm);
    mic.add(mesh(new THREE.SphereGeometry(0.022, 8, 6), glow(0xff3a8a, 2), -0.17, -0.18, -0.21));
    head.add(mic);
    const bow = mesh(GEO.heart, accent, 0, 1.36, -0.2); bow.scale.set(0.12, 0.08, 0.04); g.add(bow);
  } else if (c.style === 'sniper') { // a jaunty beret, a long braid and a monocle scope
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.15, 0.14); back.scale.set(1.2, 1.3, 0.7); head.add(back);
    for (let k = 0; k < 6; k++) head.add(mesh(new THREE.SphereGeometry(0.06 - k * 0.004, 8, 6), hair, 0, -0.3 - k * 0.1, 0.24 + k * 0.01));
    const beret = mesh(new THREE.SphereGeometry(0.27, 16, 10), outfit, -0.04, 0.2, 0.02); beret.scale.set(1.05, 0.35, 1.05); beret.rotation.z = 0.25; head.add(beret);
    head.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), accent, -0.1, 0.3, 0));
    const mono = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 16), std(0xc8c8d8, { m: 0.9 }), 0.085, -0.01, -0.22); head.add(mono);
    head.add(mesh(new THREE.CircleGeometry(0.045, 12), basic(0x7affc8, { opacity: 0.6, add: true }), 0.085, -0.01, -0.225).rotateY(Math.PI));
  } else if (c.style === 'ninja') { // a high ponytail, a face mask and a long scarf streaming behind
    const tail = mesh(new THREE.SphereGeometry(0.13, 12, 10), hair, 0, 0.1, 0.32); tail.scale.set(0.55, 2.2, 0.55); tail.rotation.x = 0.7; head.add(tail);
    const mask = mesh(new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.3), std(0x1a1a28, { r: 0.8 }), 0, 0, 0); head.add(mask);
    head.add(mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 24), accent, 0, 0.1, 0).rotateX(Math.PI / 2 - 0.1));
    for (const sx of [-1, 1]) { const sc = mesh(GEO.cube, accent, sx * 0.07, -0.25, 0.4); sc.scale.set(0.07, 0.03, 0.55); sc.rotation.set(0.35, sx * 0.25, 0); head.add(sc); }
  } else if (c.style === 'fairy') { // flowing mint hair, a bluebell circlet and shimmering dragonfly wings
    const back = mesh(new THREE.SphereGeometry(0.21, 14, 10), hair, 0, -0.35, 0.15); back.scale.set(1.25, 2.2, 0.6); head.add(back);
    for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.03, 0.12, 4), skin, sx * 0.24, 0.02, 0); ear.rotation.z = -sx * 1.2; head.add(ear); }
    for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45, b = mesh(new THREE.ConeGeometry(0.03, 0.06, 6, 1, true), std(k % 2 ? 0x6ad8ff : 0xffb6f0, { e: k % 2 ? 0x6ad8ff : 0xffb6f0, ei: 0.5 }), Math.sin(a) * 0.24, 0.18 + Math.cos(a) * 0.04, -Math.cos(a) * 0.1 + 0.02); b.material.side = THREE.DoubleSide; head.add(b); }
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xe8fff8, emissive: 0x6ad8ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    const wings = [];
    for (const sx of [-1, 1]) for (const [y, len, rz] of [[1.5, 0.55, 0.35], [1.25, 0.42, -0.3]]) {
      const w = mesh(GEO.sphere, wingMat, 0, 0, 0); w.scale.set(len, 0.13, 0.01);
      const piv = new THREE.Group(); piv.position.set(sx * 0.08, y, 0.2); w.position.x = sx * len * 0.9; piv.add(w); piv.rotation.set(0, -sx * 0.4, sx * rz); g.add(piv); wings.push(piv);
    }
    g.userData.fairyWings = wings;
  } else if (c.style === 'terra') { // twin buns, a leaf headband and a glowing amber crystal
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.18, 0.14); back.scale.set(1.25, 1.3, 0.7); head.add(back);
    for (const sx of [-1, 1]) { head.add(mesh(new THREE.SphereGeometry(0.11, 12, 10), hair, sx * 0.18, 0.22, 0.06)); const lf = mesh(GEO.heart, std(0x5a9a3a), sx * 0.12, 0.2, -0.16); lf.scale.set(0.05, 0.07, 0.01); lf.rotation.z = sx * 0.8; head.add(lf); }
    head.add(mesh(new THREE.TorusGeometry(0.245, 0.018, 6, 24), std(0x5a7a3a), 0, 0.1, 0).rotateX(Math.PI / 2 - 0.15));
    head.add(mesh(new THREE.OctahedronGeometry(0.045, 0), glow(0xffd27a, 2.4), 0, 0.13, -0.24));
    for (const sx of [-1, 1]) { const pl = mesh(new THREE.DodecahedronGeometry(0.12, 0), std(0x8a6a4a, { r: 0.9 }), sx * 0.3, 1.38, 0.02); pl.scale.set(1.2, 0.7, 1); g.add(pl); }
  } else if (c.style === 'origami') { // a sleek hime cut, a paper-crane hairpin and floating paper charms
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.42, 0.15); back.scale.set(1.3, 2.4, 0.6); head.add(back);
    for (const sx of [-1, 1]) { const lock = mesh(new THREE.BoxGeometry(0.07, 0.36, 0.08), hair, sx * 0.21, -0.13, -0.1); head.add(lock); }
    const bang = mesh(new THREE.BoxGeometry(0.4, 0.06, 0.1), hair, 0, 0.12, -0.2); head.add(bang);
    const cr = new THREE.Group();
    const cb = mesh(new THREE.ConeGeometry(0.04, 0.16, 4), std(0xff8a8a, { r: 0.9 })); cb.rotation.z = Math.PI / 2; cr.add(cb);
    for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(0.12, 0.06), std(0xfff4f0, { r: 0.9, side: THREE.DoubleSide }), 0, 0.02, sx * 0.06); w.rotation.x = sx * 0.7; cr.add(w); }
    cr.position.set(-0.2, 0.18, -0.04); head.add(cr);
    for (let k = 0; k < 3; k++) { const ch = mesh(new THREE.PlaneGeometry(0.1, 0.22), std(0xfff4f0, { r: 0.9, side: THREE.DoubleSide, e: 0xff8a8a, ei: 0.2 }), Math.cos(k * 2.1) * 0.5, 1.6 + k * 0.1, Math.sin(k * 2.1) * 0.5); ch.rotation.y = k; g.add(ch); }
  } else if (c.style === 'gravity') { // floating hair, a crescent clip and tilted orbit rings
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.1, 0.16); back.scale.set(1.35, 1.6, 0.7); head.add(back);
    for (let k = 0; k < 4; k++) { const fl = mesh(new THREE.SphereGeometry(0.07, 8, 6), hair, Math.cos(k * 1.6 + 0.6) * 0.26, 0.12 + (k % 2) * 0.08, 0.18); fl.scale.set(0.7, 1.8, 0.7); fl.rotation.z = (k - 1.5) * 0.6; head.add(fl); }
    head.add(mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 16, Math.PI * 1.3), glow(0xc8b8ff, 2.2), 0.2, 0.16, -0.08).rotateY(0.6));
    const orb = new THREE.Group();
    for (const [rx, rz] of [[1.2, 0.3], [1.5, -0.6]]) { const r = mesh(new THREE.TorusGeometry(0.55, 0.012, 6, 40), glow(0xa89aff, 1.8)); r.rotation.set(rx, 0, rz); orb.add(r); }
    const rock = mesh(new THREE.DodecahedronGeometry(0.07, 0), std(0x6a5aff, { e: 0x2a2a6a, ei: 0.4 }), 0.55, 0, 0); orb.add(rock);
    orb.position.y = 1.1; g.add(orb); g.userData.gravOrb = orb;
  } else if (c.style === 'nurse') { // fluffy twin tails, a nurse cap with a red cross
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.15, 0.14); back.scale.set(1.25, 1.3, 0.7); head.add(back);
    for (const sx of [-1, 1]) { const tl = mesh(new THREE.SphereGeometry(0.11, 12, 10), hair, sx * 0.3, -0.25, 0.05); tl.scale.set(0.8, 2.3, 0.8); tl.rotation.z = sx * 0.25; head.add(tl); head.add(mesh(new THREE.TorusGeometry(0.04, 0.015, 6, 12), accent, sx * 0.25, 0.02, 0.05).rotateY(Math.PI / 2)); }
    const cap = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 16), std(0xffffff, { r: 0.6 }), 0, 0.28, -0.02); cap.rotation.x = -0.2; head.add(cap);
    for (const [w, h] of [[0.09, 0.03], [0.03, 0.09]]) head.add(mesh(new THREE.BoxGeometry(w, h, 0.01), basic(0xff3a6a), 0, 0.29, -0.2));
  } else if (c.style === 'dragon') { // wild red hair, curved horns, little wings and a scaly tail
    const back = mesh(new THREE.SphereGeometry(0.23, 14, 10), hair, 0, -0.28, 0.15); back.scale.set(1.35, 2, 0.65); head.add(back);
    for (const sx of [-1, 1]) {
      const hn = mesh(new THREE.ConeGeometry(0.045, 0.3, 6), std(0xffc83a, { m: 0.4, r: 0.4 }), sx * 0.16, 0.27, 0.06); hn.rotation.set(0.6, 0, -sx * 0.5); head.add(hn);
      const w = mesh(GEO.heart, std(0xc8202a, { e: 0x5a0a0a, ei: 0.3, side: THREE.DoubleSide }), sx * 0.35, 1.45, 0.22); w.scale.set(0.28, 0.2, 0.02); w.rotation.set(0, -sx * 0.5, sx * 2); g.add(w);
    }
    const tail = new THREE.Group();
    for (let k = 0; k < 8; k++) tail.add(mesh(new THREE.SphereGeometry(0.07 - k * 0.006, 8, 6), std(k % 2 ? 0xc8202a : 0xff4a3a, { r: 0.5 }), 0, -k * 0.1, k * 0.06));
    tail.add(mesh(new THREE.ConeGeometry(0.06, 0.15, 4), std(0xffc83a), 0, -0.85, 0.5).rotateX(-1));
    tail.position.set(0, 0.8, 0.3); tail.rotation.x = -0.9; g.add(tail);
  } else if (c.style === 'venom') { // a serpent hood, long green-black hair and fangs of jade
    const back = mesh(new THREE.SphereGeometry(0.23, 14, 10), hair, 0, -0.45, 0.16); back.scale.set(1.3, 2.6, 0.6); head.add(back);
    const hood = mesh(new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), std(0x2a4a1a, { r: 0.7, e: 0x1a3a0a, ei: 0.2, side: THREE.DoubleSide }), 0, 0.02, 0.06); hood.scale.set(1.25, 1.2, 1); head.add(hood);
    for (let k = 0; k < 5; k++) { const sc = mesh(new THREE.SphereGeometry(0.03, 6, 6), glow(0xb8ff3a, 1.5), (k - 2) * 0.09, 0.3 - Math.abs(k - 2) * 0.04, -0.05); head.add(sc); }
    const snake = new THREE.Group();
    for (let k = 0; k < 10; k++) snake.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0x6acc3a, { e: 0x2a5a1a, ei: 0.3 }), Math.cos(k * 0.7) * 0.25, 1.0 + k * 0.05, Math.sin(k * 0.7) * 0.25));
    g.add(snake);
  } else if (c.style === 'mirror') { // silver-white hair, a shard tiara and floating mirror fragments
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.35, 0.15); back.scale.set(1.3, 2.2, 0.6); head.add(back);
    const glass = new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: 1, roughness: 0.05, emissive: 0x6a8aff, emissiveIntensity: 0.4 });
    for (let k = 0; k < 5; k++) { const sh = mesh(new THREE.ConeGeometry(0.03, 0.12 + (k === 2 ? 0.08 : 0), 4), glass, (k - 2) * 0.07, 0.27 + (k === 2 ? 0.04 : 0), -0.08); head.add(sh); }
    for (let k = 0; k < 4; k++) { const fr = mesh(new THREE.OctahedronGeometry(0.08, 0), glass, Math.cos(k * 1.57) * 0.55, 1.3 + (k % 2) * 0.3, Math.sin(k * 1.57) * 0.55); g.add(fr); }
  } else if (c.style === 'wolf') { // a wild grey mane, wolf ears and a bushy tail
    const back = mesh(new THREE.SphereGeometry(0.24, 14, 10), hair, 0, -0.25, 0.14); back.scale.set(1.45, 1.8, 0.75); head.add(back);
    for (let k = 0; k < 5; k++) { const sp = mesh(new THREE.ConeGeometry(0.06, 0.25, 4), hair, (k - 2) * 0.1, -0.05 + Math.abs(k - 2) * -0.05, 0.25); sp.rotation.x = 1.9; head.add(sp); }
    for (const sx of [-1, 1]) { head.add(mesh(new THREE.ConeGeometry(0.08, 0.22, 4), hair, sx * 0.15, 0.28, 0.04).rotateZ(-sx * 0.3)); head.add(mesh(new THREE.ConeGeometry(0.04, 0.12, 4), std(0xff8a8a), sx * 0.15, 0.27, 0).rotateZ(-sx * 0.3)); }
    const tail = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, 0, 0.75, 0.42); tail.scale.set(0.9, 2.6, 0.9); tail.rotation.x = -0.9; g.add(tail);
    const tip = mesh(new THREE.SphereGeometry(0.08, 10, 8), std(0xe8e8f0), 0, 0.5, 0.75); g.add(tip);
  } else if (c.style === 'blizzard') { // long white hair, a pom-pom snow hat and a scarf blowing in the wind
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.45, 0.15); back.scale.set(1.3, 2.4, 0.6); head.add(back);
    const hat = mesh(new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0x5a8ac8, { r: 0.9 }), 0, 0.06, 0.02); head.add(hat);
    head.add(mesh(new THREE.TorusGeometry(0.25, 0.04, 6, 24), std(0xffffff, { r: 0.9 }), 0, 0.06, 0.02).rotateX(Math.PI / 2));
    head.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), std(0xffffff, { r: 0.9 }), 0, 0.33, 0.02));
    const sc = mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 20), std(0x9ad8ff, { r: 0.9 }), 0, 1.33, 0); sc.rotation.x = Math.PI / 2; g.add(sc);
    const tail = mesh(GEO.cube, std(0x9ad8ff, { r: 0.9 }), 0.1, 1.2, 0.35); tail.scale.set(0.1, 0.04, 0.5); tail.rotation.set(0.4, 0.3, 0); g.add(tail);
  } else if (c.style === 'gem') { // golden curls and a jewelled tiara
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.25, 0.14); back.scale.set(1.3, 1.7, 0.7); head.add(back);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) head.add(mesh(new THREE.TorusGeometry(0.05, 0.025, 6, 10), hair, sx * 0.25, -0.15 - k * 0.1, 0.02).rotateY(Math.PI / 2));
    head.add(mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 24, Math.PI), std(0xffd27a, { m: 0.9, r: 0.2 }), 0, 0.15, -0.02).rotateX(-0.3));
    [0xff5ac8, 0x5affe0, 0x9a5aff].forEach((col, k) => { const gm = mesh(new THREE.OctahedronGeometry(0.04 + (k === 0 ? 0.02 : 0), 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.1 }), (k === 0 ? 0 : k === 1 ? -0.12 : 0.12), 0.3 - (k ? 0.04 : 0), -0.14); head.add(gm); });
  } else if (c.style === 'painter') { // a floppy beret, paint-splashed hair and a brush tucked behind her ear
    const back = mesh(new THREE.SphereGeometry(0.21, 14, 10), hair, 0, -0.18, 0.14); back.scale.set(1.25, 1.4, 0.7); head.add(back);
    const beret = mesh(new THREE.SphereGeometry(0.27, 16, 10), std(0xff3a8a, { r: 0.9 }), 0.04, 0.2, 0.02); beret.scale.set(1.1, 0.3, 1.1); beret.rotation.z = -0.3; head.add(beret);
    head.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 4), std(0x1a1a1a), 0.04, 0.29, 0.02));
    [0xff3a3a, 0xffd23a, 0x5aff8a].forEach((col, k) => { const sp = mesh(new THREE.SphereGeometry(0.035, 6, 6), std(col), -0.2 + k * 0.05, 0.05 - k * 0.07, -0.12); sp.scale.z = 0.4; head.add(sp); });
    const br = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), std(0xc8823a), 0.24, 0.05, 0.05); br.rotation.z = 0.5; head.add(br);
    const smock = mesh(new THREE.CylinderGeometry(0.33, 0.45, 0.6, 14, 1, true), std(0xfff4e0, { r: 0.9, side: THREE.DoubleSide }), 0, 0.95, 0); g.add(smock);
    [0xff3a3a, 0x3a8aff, 0xffd23a].forEach((col, k) => { const sp = mesh(new THREE.CircleGeometry(0.06, 8), std(col, { side: THREE.DoubleSide }), -0.1 + k * 0.12, 0.85 + (k % 2) * 0.12, -0.36 - k * 0.01); sp.rotation.y = Math.PI; g.add(sp); });
  } else if (c.style === 'science') { // a messy ponytail, goggles pushed up and a lab coat
    const back = mesh(new THREE.SphereGeometry(0.21, 14, 10), hair, 0, -0.15, 0.14); back.scale.set(1.25, 1.3, 0.7); head.add(back);
    const pt = mesh(new THREE.SphereGeometry(0.1, 10, 8), hair, 0, 0.05, 0.3); pt.scale.set(0.8, 2, 0.8); pt.rotation.x = 1; head.add(pt);
    head.add(mesh(new THREE.TorusGeometry(0.245, 0.02, 6, 24), std(0x3a3a3a), 0, 0.14, 0).rotateX(Math.PI / 2 - 0.2));
    for (const sx of [-1, 1]) { head.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14), std(0xc8c8d8, { m: 0.8 }), sx * 0.08, 0.2, -0.2).rotateX(1.3)); head.add(mesh(new THREE.CircleGeometry(0.05, 14), basic(0x5aff8a, { opacity: 0.6 }), sx * 0.08, 0.23, -0.225).rotateX(-0.3)); }
    const coat = mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.9, 14, 1, true), std(0xffffff, { r: 0.8, side: THREE.DoubleSide }), 0, 0.8, 0); g.add(coat);
  } else if (c.style === 'lancer') { // a high braided ponytail and a winged circlet
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.12, 0.14); back.scale.set(1.25, 1.25, 0.7); head.add(back);
    for (let k = 0; k < 7; k++) head.add(mesh(new THREE.SphereGeometry(0.06 - k * 0.004, 8, 6), hair, 0, 0.18 - k * 0.11, 0.3 + k * 0.03));
    head.add(mesh(new THREE.TorusGeometry(0.245, 0.02, 6, 24), std(0xffd76a, { m: 0.9, r: 0.2 }), 0, 0.1, 0).rotateX(Math.PI / 2 - 0.1));
    for (const sx of [-1, 1]) { const w = mesh(GEO.heart, std(0xffffff, { r: 0.5, side: THREE.DoubleSide }), sx * 0.26, 0.16, 0); w.scale.set(0.09, 0.05, 0.01); w.rotation.set(0, sx * 1.4, sx * 0.6); head.add(w); }
    for (const sx of [-1, 1]) { const pd = mesh(new THREE.SphereGeometry(0.14, 10, 8), std(0xe8eef8, { m: 0.7 }), sx * 0.3, 1.38, 0); pd.scale.set(1, 0.6, 1); g.add(pd); }
  } else if (c.style === 'duelist') { // short golden waves, a red rose and a half-cape
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.08, 0.13); back.scale.set(1.3, 1.15, 0.75); head.add(back);
    for (let k = 0; k < 4; k++) { const w = mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 10, Math.PI), hair, -0.18 + k * 0.12, -0.18, 0.12); w.rotation.y = Math.PI / 2; head.add(w); }
    head.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0xff3a5a, { r: 0.6 }), -0.2, 0.15, -0.1));
    const cape = mesh(new THREE.PlaneGeometry(0.4, 0.9), std(0xff3a5a, { r: 0.7, side: THREE.DoubleSide }), -0.22, 0.95, 0.22); cape.rotation.set(0.15, 0.4, 0.05); g.add(cape);
    const pd = mesh(new THREE.SphereGeometry(0.13, 10, 8), std(0xffffff, { m: 0.4 }), -0.3, 1.38, 0); pd.scale.set(1, 0.6, 1); g.add(pd);
  } else if (c.style === 'starry') { // pink twin tails tied with stars and a starry halo
    const back = mesh(new THREE.SphereGeometry(0.2, 14, 10), hair, 0, -0.15, 0.14); back.scale.set(1.25, 1.3, 0.7); head.add(back);
    for (const sx of [-1, 1]) {
      const tl = mesh(new THREE.SphereGeometry(0.12, 12, 10), hair, sx * 0.3, -0.25, 0.08); tl.scale.set(0.75, 2.4, 0.75); tl.rotation.z = sx * 0.3; head.add(tl);
      const st = mesh(GEO.star, glow(0xffe05a, 2.4), sx * 0.25, 0.08, 0.06); st.scale.setScalar(0.06); head.add(st);
    }
    for (let k = 0; k < 6; k++) { const st = mesh(GEO.star, glow(0xffe05a, 2.2), Math.cos(k * 1.047) * 0.28, 0.38, Math.sin(k * 1.047) * 0.28); st.scale.setScalar(0.035); st.rotation.x = -Math.PI / 2; head.add(st); }
  } else if (c.style === 'blades') { // long straight silver-lavender hair, a hime fringe, a long coat and a halo of floating swords
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.5, 0.15); back.scale.set(1.3, 2.6, 0.6); head.add(back);
    const fr = mesh(new THREE.BoxGeometry(0.44, 0.08, 0.06), hair, 0, 0.12, -0.22); head.add(fr);
    for (const sx of [-1, 1]) { const lk = mesh(new THREE.BoxGeometry(0.06, 0.4, 0.08), hair, sx * 0.22, -0.12, -0.12); head.add(lk); }
    const coat = mesh(new THREE.CylinderGeometry(0.33, 0.52, 1.0, 14, 1, true), std(0x2a2244, { r: 0.7, side: THREE.DoubleSide }), 0, 0.75, 0.02); g.add(coat);
    const trim = mesh(new THREE.TorusGeometry(0.52, 0.02, 6, 28), glow(0xb89aff, 1.6), 0, 0.26, 0.02); trim.rotation.x = Math.PI / 2; g.add(trim);
    const halo = new THREE.Group(); halo.position.set(0, 1.55, 0.35);
    for (let k = 0; k < 6; k++) { const ang = k / 6 * Math.PI * 2, sw = new THREE.Group(); sw.add(mesh(new THREE.BoxGeometry(0.04, 0.42, 0.012), glow(0xd8d0f0, 1.6), 0, 0.21, 0)); sw.add(mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), glow(0xb89aff, 2), 0, 0, 0)); sw.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0); sw.rotation.z = ang - Math.PI / 2; halo.add(sw); }
    g.add(halo); g.userData.halo = halo;
  } else if (c.style === 'rainbow') { // white hair streaked with every colour, cloud clips and a tiny rainbow over her head
    const back = mesh(new THREE.SphereGeometry(0.21, 14, 10), hair, 0, -0.2, 0.14); back.scale.set(1.25, 1.5, 0.7); head.add(back);
    RAINBOW.forEach((col, k) => { const st = mesh(new THREE.SphereGeometry(0.05, 8, 6), std(col, { r: 0.7 }), -0.18 + k * 0.06, -0.3 - Math.abs(k - 3) * 0.03, 0.27); st.scale.set(0.8, 3.2, 0.6); head.add(st); });
    for (const sx of [-1, 1]) { const tl = mesh(new THREE.SphereGeometry(0.11, 12, 10), hair, sx * 0.3, -0.2, 0.06); tl.scale.set(0.75, 2, 0.75); head.add(tl); for (let k = 0; k < 3; k++) head.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0xffffff, { r: 0.9 }), sx * (0.26 + k * 0.035), 0.08 + (k % 2) * 0.03, 0.05)); }
    const arc = new THREE.Group(); RAINBOW.forEach((col, k) => arc.add(mesh(new THREE.TorusGeometry(0.3 - k * 0.02, 0.012, 6, 20, Math.PI), glow(col, 1.8)))); arc.position.set(0, 0.28, 0.05); head.add(arc);
    const sk = mesh(new THREE.CylinderGeometry(0.3, 0.5, 0.35, 14, 1, true), std(0x5ac8ff, { r: 0.8, side: THREE.DoubleSide }), 0, 0.72, 0); g.add(sk);
    RAINBOW.forEach((col, k) => { const band = mesh(new THREE.TorusGeometry(0.5 - k * 0.004, 0.012, 4, 28), std(col), 0, 0.56 + k * 0.012, 0); band.rotation.x = Math.PI / 2; g.add(band); });
  } else if (c.style === 'paladin') { // gleaming white plate trimmed in gold, a plumed great-helm and long golden hair; wings and a halo once she ascends
    const back = mesh(new THREE.SphereGeometry(0.22, 14, 10), hair, 0, -0.5, 0.16); back.scale.set(1.3, 2.6, 0.6); head.add(back);
    const helm = new THREE.Group();
    const plate = std(0xf4f4ff, { m: 0.3, r: 0.3 }), gold = std(0xffd76a, { m: 0.45, r: 0.3 });
    const dome = mesh(new THREE.SphereGeometry(0.3, 18, 14), plate, 0, 0.02, 0); dome.scale.set(1, 1.1, 1.05); helm.add(dome);
    helm.add(mesh(new THREE.BoxGeometry(0.34, 0.035, 0.05), glow(0xffd76a, 2.4), 0, 0.02, -0.29));
    helm.add(mesh(new THREE.BoxGeometry(0.03, 0.2, 0.05), gold, 0, -0.1, -0.3));
    helm.add(mesh(new THREE.BoxGeometry(0.04, 0.12, 0.5), gold, 0, 0.33, 0.08));
    const plume = mesh(new THREE.SphereGeometry(0.1, 10, 8), std(0xffffff, { r: 0.9 }), 0, 0.3, 0.38); plume.scale.set(0.6, 0.8, 2.2); plume.rotation.x = 0.5; helm.add(plume);
    head.add(helm); g.userData.helm = helm;
    for (const sx of [-1, 1]) { const pd = mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), plate, sx * 0.33, 1.32, 0); pd.scale.set(1.2, 0.8, 1.1); g.add(pd); const tr = mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 16, Math.PI), gold, sx * 0.33, 1.33, 0); tr.rotation.y = Math.PI / 2; g.add(tr); }
    const chest = mesh(new THREE.SphereGeometry(0.3, 14, 10), plate, 0, 1.1, -0.05); chest.scale.set(1.05, 1.1, 0.75); g.add(chest);
    const tab = mesh(new THREE.PlaneGeometry(0.34, 0.75), std(0xffffff, { r: 0.8, side: THREE.DoubleSide }), 0, 0.55, -0.27); tab.rotation.y = Math.PI; g.add(tab);
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.36, 0.01), glow(0xffd76a, 2), 0, 0.62, -0.28)); g.add(mesh(new THREE.BoxGeometry(0.22, 0.05, 0.01), glow(0xffd76a, 2), 0, 0.7, -0.28));
    const cape = mesh(new THREE.ConeGeometry(0.55, 1.4, 14, 1, true), std(0xf0f0ff, { r: 0.7, side: THREE.DoubleSide }), 0, 0.95, 0.15); g.add(cape);
    const wings = new THREE.Group();
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const fe = mesh(new THREE.BoxGeometry(0.9 - k * 0.15, 0.1, 0.02), glow(k % 2 ? 0xffffff : 0xffd76a, 1.8), sx * (0.55 + k * 0.05), 1.35 - k * 0.14, 0.3); fe.rotation.z = sx * (0.5 - k * 0.12); wings.add(fe); }
    wings.visible = false; g.add(wings); g.userData.wings = wings;
    const halo = mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 28), glow(0xffd76a, 2.8), 0, 2.05, 0.05); halo.rotation.x = Math.PI / 2 - 0.3; halo.visible = false; g.add(halo); g.userData.halo = halo;
  } else if (c.style === 'blitz') { // a sharp black bob, a visor and a kite shield on her arm
    const bob = mesh(new THREE.SphereGeometry(0.26, 16, 12), hair, 0, 0.01, 0.05); bob.scale.set(1.03, 0.92, 1); head.add(bob);
    const vis = mesh(new THREE.BoxGeometry(0.42, 0.06, 0.1), glow(0xffc83a, 1.8), 0, 0.03, -0.2); head.add(vis);
    for (let k = 0; k < 3; k++) { const z = mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), glow(0xffc83a, 2), -0.22 + k * 0.03, 0.2 - k * 0.06, 0.15); z.rotation.z = k % 2 ? 0.6 : -0.6; head.add(z); }
    const sh = new THREE.Group();
    const face = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 3), std(0x2a2a3a, { m: 0.8, r: 0.3 })); face.rotation.set(Math.PI / 2, Math.PI, 0); face.scale.set(1, 1, 1.5); sh.add(face);
    const bolt = mesh(new THREE.BoxGeometry(0.06, 0.4, 0.02), glow(0xffc83a, 2.2), 0, 0, -0.04); bolt.rotation.z = 0.4; sh.add(bolt);
    sh.position.set(-0.42, 0.95, -0.1); sh.rotation.y = 0.4; g.add(sh);
    for (const sx of [-1, 1]) { const pd = mesh(new THREE.SphereGeometry(0.13, 10, 8), std(0x2a2a3a, { m: 0.8 }), sx * 0.3, 1.38, 0); pd.scale.set(1, 0.6, 1); g.add(pd); }
  } else if (c.style === 'phone') { // a messy bun, wireless earbuds, an oversized hoodie and a phone always in front of her face
    const back = mesh(new THREE.SphereGeometry(0.21, 14, 10), hair, 0, -0.12, 0.14); back.scale.set(1.25, 1.2, 0.7); head.add(back);
    const bun = mesh(new THREE.SphereGeometry(0.12, 10, 8), hair, 0.03, 0.27, 0.12); bun.scale.set(1.1, 0.9, 1); head.add(bun);
    for (let k = 0; k < 3; k++) { const st = mesh(new THREE.SphereGeometry(0.04, 6, 5), hair, rand(-0.1, 0.12), 0.32 + rand(0, 0.06), 0.12 + rand(-0.05, 0.05)); st.scale.set(0.5, 1.6, 0.5); st.rotation.z = rand(-0.8, 0.8); head.add(st); }
    head.add(mesh(new THREE.SphereGeometry(0.02, 6, 6), std(0x1a1a1a), 0.2, 0.08, -0.17));
    for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xffffff, { r: 0.2 }), sx * 0.245, 0, 0));
    const hood = mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 20, Math.PI), std(0x8a7ab8, { r: 0.9 }), 0, 1.42, 0.12); hood.rotation.set(-1.2, 0, Math.PI); g.add(hood);
    const sl = mesh(new THREE.SphereGeometry(0.4, 14, 10), std(0x8a7ab8, { r: 0.9 }), 0, 1.05, 0); sl.scale.set(1, 0.85, 0.85); g.add(sl);
    const ph = mesh(new THREE.BoxGeometry(0.13, 0.22, 0.02), std(0xff9ac8, { r: 0.5 }), -0.05, 1.45, -0.4); ph.rotation.x = 0.3; g.add(ph);
    const scr = mesh(new THREE.PlaneGeometry(0.11, 0.19), glow(0xd8ccff, 1.8), -0.05, 1.45, -0.389); scr.rotation.x = 0.3; g.add(scr);
  } else if (c.style === 'eclipse') { // waist-length black hair, a black-sun crown and a regal cape
    const back = mesh(new THREE.SphereGeometry(0.23, 14, 10), hair, 0, -0.55, 0.17); back.scale.set(1.4, 3.2, 0.6); head.add(back);
    for (const sx of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.09, 10, 8), hair, sx * 0.25, -0.35, -0.02); lock.scale.set(0.5, 2.4, 0.5); head.add(lock); }
    const sun = mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), 0, 0.3, 0.2); head.add(sun);
    const cor = mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 32), glow(0xffa83a, 3), 0, 0.3, 0.2); head.add(cor);
    for (let k = 0; k < 8; k++) { const r = mesh(new THREE.ConeGeometry(0.02, 0.14, 4), basic(0xffa83a, { opacity: 0.8, add: true }), Math.cos(k * 0.785) * 0.3, 0.3 + Math.sin(k * 0.785) * 0.3, 0.2); r.rotation.z = k * 0.785 - Math.PI / 2; head.add(r); }
    const cape = mesh(new THREE.ConeGeometry(0.6, 1.5, 16, 1, true), std(0x120a1a, { r: 0.6, e: 0x3a1a5a, ei: 0.2 }), 0, 0.95, 0.15); cape.material.side = THREE.DoubleSide; g.add(cape);
    const col = new THREE.Group();
    for (const sx of [-1, 1]) { const c2 = mesh(new THREE.BoxGeometry(0.3, 0.36, 0.02), std(0xffa83a, { r: 0.4, m: 0.5 }), sx * 0.2, -0.16, 0.12); c2.rotation.set(-0.3, sx * 0.6, 0); col.add(c2); }
    head.add(col);
  }
  g.add(head);
  // ultimate-form extras: angel wings + star crown
  const formParts = new THREE.Group();
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c.color, emissiveIntensity: 0.9, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) {
    const wing = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const f = mesh(GEO.sphere, wingMat, sx * (0.18 + k * 0.13), 0.12 - k * 0.1, 0);
      f.scale.set(0.2, 0.06, 0.02); f.rotation.z = sx * (0.5 - k * 0.25);
      wing.add(f);
    }
    wing.position.set(sx * 0.08, 1.38, 0.2);
    wing.rotation.y = -sx * 0.4;
    formParts.add(wing);
  }
  const crown = mesh(GEO.star, glow(0xffd76a, 2.6), 0, 2.08, 0); crown.scale.setScalar(0.09);
  const halo = mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 28), glow(0xffd76a, 2.6), 0, 2.02, 0.02); halo.rotation.x = Math.PI / 2;
  formParts.add(crown, halo);
  formParts.visible = false;
  g.add(formParts);
  // status visuals
  const bubble = mesh(new THREE.SphereGeometry(1.15, 20, 14), basic(0x7fd8ff, { opacity: 0.28, add: true }), 0, 0.95, 0);
  bubble.scale.y = 1.05; bubble.visible = false;
  const parry = mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 32), basic(0xff3a3a, { opacity: 0.8, add: true }), 0, 1.0, 0);
  parry.rotation.x = Math.PI / 2; parry.visible = false;
  const ward = mesh(new THREE.SphereGeometry(1.05, 18, 12), basic(isAkane(c) ? 0xff3a4a : 0xffd76a, { opacity: 0.18, add: true }), 0, 0.95, 0);
  ward.scale.y = 1.1; ward.visible = false;
  const ice = mesh(new THREE.BoxGeometry(1.1, 2.1, 1.1), new THREE.MeshStandardMaterial({ color: 0xcff4ff, emissive: 0x5ab8ff, emissiveIntensity: 0.3, roughness: 0.05, transparent: true, opacity: 0.55 }), 0, 1.0, 0);
  ice.visible = false;
  g.add(bubble, parry, ward, ice);
  g.traverse((o) => { if (o.isMesh && o !== bubble && o !== parry && o !== ward && o !== ice) o.castShadow = true; });
  return { group: g, legs, arms, head, flashMats, formParts, bubble, parry, ward, ice, wings: formParts.children.slice(0, 2) };
}

/* ---------------- effects ---------------- */
const FX = { n: 2400, parts: [], idx: 0, beams: [], booms: [], lights: [], temps: [], mtx: new THREE.Matrix4(), col: new THREE.Color() };
FX.mesh = new THREE.InstancedMesh(GEO.octa, new THREE.MeshBasicMaterial({ toneMapped: false }), FX.n);
FX.mesh.frustumCulled = false;
for (let i = 0; i < FX.n; i++) {
  FX.parts.push({ life: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0.1, grav: 0, bounce: false });
  FX.mesh.setMatrixAt(i, FX.mtx.makeScale(0, 0, 0));
  FX.mesh.setColorAt(i, FX.col.set(0xffffff));
}
scene.add(FX.mesh);
for (let i = 0; i < 140; i++) {
  const m = new THREE.Mesh(GEO.cube, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.visible = false;
  scene.add(m);
  FX.beams.push({ m, life: 0, max: 1, th: 0.05 });
}
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.visible = false;
  scene.add(m);
  FX.booms.push({ m, life: 0, max: 1, r: 1 });
}
for (let i = 0; i < 4; i++) {
  const l = new THREE.PointLight(0xff7ac3, 0, 18, 2);
  scene.add(l);
  FX.lights.push({ l, life: 0, max: 1, power: 0 });
}
const PASTELS = [0xff7ac3, 0xffb6dd, 0xb99bff, 0x7fe7ff, 0xffd76a, 0xffffff];
function spawnPart(p, v, life, s, color, grav = 0, bounce = false) {
  const i = FX.idx, q = FX.parts[i];
  FX.idx = (i + 1) % FX.n;
  q.p.copy(p); q.v.copy(v); q.life = q.max = life; q.s = s; q.grav = grav; q.bounce = bounce;
  FX.mesh.setColorAt(i, FX.col.set(color).multiplyScalar(fxGain()));
  FX.mesh.instanceColor.needsUpdate = true;
}
const tv = new THREE.Vector3(), bv = new THREE.Vector3();
function burst(p, n, speed, color, life = 0.5, s = 0.08, grav = 0) {
  if (fxOn()) n = Math.round(n * 1.5);
  for (let i = 0; i < n; i++) {
    bv.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.3, 1));
    spawnPart(p, bv, life * rand(0.6, 1.2), s * rand(0.6, 1.3), color === 'rainbow' ? pick(PASTELS) : Array.isArray(color) ? pick(color) : color, grav);
  }
}
function beam(a, b, color, th, life) {
  const B = FX.beams.find((x) => x.life <= 0) || FX.beams[(Math.random() * FX.beams.length) | 0];
  const len = a.distanceTo(b);
  if (len < 0.01) return;
  B.m.position.copy(a).add(b).multiplyScalar(0.5);
  B.m.lookAt(b);
  B.m.scale.set(th, th, len);
  B.m.material.color.set(color).multiplyScalar(fxGain());
  B.m.material.opacity = 1;
  B.m.visible = true;
  B.life = B.max = life;
  B.th = th;
}
function bolt(a, b, color, th = 0.06, life = 0.15, segs = 7, jit = 0.35) {
  const prev = a.clone(), next = new THREE.Vector3();
  for (let i = 1; i <= segs; i++) {
    next.copy(a).lerp(b, i / segs);
    if (i < segs) next.add(tv.set(rand(-jit, jit), rand(-jit, jit), rand(-jit, jit)));
    beam(prev, next, color, th, life);
    beam(prev, next, 0xffffff, th * 0.35, life * 0.8);
    prev.copy(next);
  }
}
function boom(p, r, color, life = 0.45) {
  const B = FX.booms.find((x) => x.life <= 0) || FX.booms[0];
  B.m.position.copy(p);
  B.m.material.color.set(color).multiplyScalar(fxGain());
  B.m.visible = true;
  B.life = B.max = life;
  B.r = r;
  if (fxOn() && r >= 3) { // big blasts get a shockwave, a flash of light and a rumble
    ring(p, color, r * 0.3, r * 1.5, life * 1.2, 0);
    const d = p.distanceTo(camera.position);
    if (d < r * 5) addShake(Math.min(0.5, r * 0.07) * (1 - d / (r * 5)));
  }
}
function flashLight(p, color, power, life) {
  const L = FX.lights.find((x) => x.life <= 0) || FX.lights.reduce((a, b) => (a.life < b.life ? a : b));
  L.l.position.copy(p);
  L.l.color.set(color);
  L.power = power;
  L.life = L.max = life;
}
// short-lived custom meshes (light pillars, slash arcs, rings)
function temp(m, life, update) {
  scene.add(m);
  FX.temps.push({ m, life, max: life, update });
}
const RING_GEO = new THREE.TorusGeometry(1, 0.06, 6, 40);
function ring(p, color, r0, r1, life, y = 0.1) {
  const m = mesh(RING_GEO, basic(color, { opacity: 1, add: true }), p.x, p.y + y, p.z);
  m.rotation.x = Math.PI / 2;
  temp(m, life, (m, f) => { m.scale.setScalar(r0 + (r1 - r0) * f); m.material.opacity = 1 - f; });
}
function updateFX(dt) {
  for (let i = 0; i < FX.n; i++) {
    const q = FX.parts[i];
    if (q.life <= 0) continue;
    q.life -= dt;
    if (q.life <= 0) { FX.mesh.setMatrixAt(i, FX.mtx.makeScale(0, 0, 0)); continue; }
    q.v.y -= GRAVITY * q.grav * dt;
    q.p.addScaledVector(q.v, dt);
    if (q.bounce) {
      const g = groundAt(q.p.x, q.p.z, q.p.y + 0.3);
      if (g !== null && q.p.y < g + q.s * 0.5) { q.p.y = g + q.s * 0.5; q.v.y *= -0.4; q.v.x *= 0.7; q.v.z *= 0.7; }
    }
    const s = q.s * Math.min(1, (q.life / q.max) * 2);
    FX.mtx.makeScale(s, s, s).setPosition(q.p);
    FX.mesh.setMatrixAt(i, FX.mtx);
  }
  FX.mesh.instanceMatrix.needsUpdate = true;
  for (const B of FX.beams) {
    if (B.life <= 0) continue;
    B.life -= dt;
    const f = Math.max(B.life / B.max, 0);
    B.m.material.opacity = f;
    B.m.scale.x = B.m.scale.y = B.th * (0.4 + f * 0.6);
    if (B.life <= 0) B.m.visible = false;
  }
  for (const B of FX.booms) {
    if (B.life <= 0) continue;
    B.life -= dt;
    const f = 1 - Math.max(B.life / B.max, 0);
    B.m.scale.setScalar(B.r * (0.3 + 0.7 * Math.sqrt(f)));
    B.m.material.opacity = (1 - f) * 0.85;
    if (B.life <= 0) B.m.visible = false;
  }
  for (const L of FX.lights) {
    if (L.life <= 0) { L.l.intensity = 0; continue; }
    L.life -= dt;
    L.l.intensity = L.power * Math.max(L.life / L.max, 0);
  }
  for (let i = FX.temps.length - 1; i >= 0; i--) {
    const T = FX.temps[i];
    T.life -= dt;
    if (T.life <= 0) { scene.remove(T.m); FX.temps.splice(i, 1); continue; }
    T.update(T.m, 1 - T.life / T.max, dt);
  }
}

/* ambient petals / sparkles */
const AMB = { n: 260, data: [] };
AMB.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0xffb6dd, side: THREE.DoubleSide, toneMapped: false }), AMB.n);
AMB.mesh.frustumCulled = false;
for (let i = 0; i < AMB.n; i++) AMB.data.push({ p: new THREE.Vector3(rand(-32, 32), rand(0, 16), rand(-32, 32)), ph: rand(0, 6), sp: rand(0.6, 1.3) });
scene.add(AMB.mesh);
const ambQ = new THREE.Quaternion(), ambE = new THREE.Euler(), ambS = new THREE.Vector3(1, 1, 1);
function updateAmbient(dt, t) {
  const space = W.def && W.def.space, sky = space || (W.def && W.def.name === 'Moonlit Sky Palace');
  AMB.mesh.material.color.set(space ? 0xc8f0ff : sky ? 0xd8e8ff : 0xffb6dd);
  for (let i = 0; i < AMB.n; i++) {
    const a = AMB.data[i];
    a.p.y -= dt * a.sp * (sky ? 0.3 : 1);
    a.p.x += Math.sin(t * 0.7 + a.ph) * dt * 0.8;
    a.p.z += Math.cos(t * 0.5 + a.ph) * dt * 0.5 + dt * 0.4;
    if (a.p.y < (sky ? -10 : 0)) { a.p.y = sky ? 18 : 16; a.p.x = rand(-34, 34) * (space ? 1.6 : 1); a.p.z = rand(-34, 34) * (space ? 0.33 : 1); }
    if (a.p.z > (space ? 11 : 34)) a.p.z = space ? -11 : -34;
    ambE.set(t * a.sp + a.ph, t * 0.7 + a.ph, 0);
    ambQ.setFromEuler(ambE);
    ambS.setScalar(sky ? 0.5 : 1);
    FX.mtx.compose(a.p, ambQ, ambS);
    AMB.mesh.setMatrixAt(i, FX.mtx);
  }
  AMB.mesh.instanceMatrix.needsUpdate = true;
}

/* ---------------- viewmodel ---------------- */
const VM = { root: new THREE.Group(), weapon: null, kick: 0, kickL: 0, flashT: 0, bob: 0, swing: 0, side: 1, form: null };
VM.root.position.set(0.3, -0.27, -0.5);
vmScene.add(VM.root);
VM.flash = new THREE.Mesh(GEO.star, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
VM.flash.visible = false;
VM.root.add(VM.flash);
VM.form = new THREE.Group(); // sparkles orbiting the weapon in ultimate form
for (let i = 0; i < 6; i++) { const s = mesh(GEO.star, basic(PASTELS[i]), 0, 0, 0); s.scale.setScalar(0.012); VM.form.add(s); }
VM.root.add(VM.form);
function setViewWeapon(id) {
  if (VM.weapon) VM.root.remove(VM.weapon.group);
  VM.weapon = buildViewWeapon(id);
  VM.root.add(VM.weapon.group);
}
function updateVM(dt, p) {
  const sp = Math.hypot(p.vel.x, p.vel.z);
  if (p.grounded) VM.bob += dt * sp * 1.3;
  const bf = Math.min(sp / RUN_SPEED, 1) * (p.grounded ? 1 : 0.3);
  VM.kick *= Math.exp(-dt * 12);
  VM.kickL *= Math.exp(-dt * 12);
  const t = performance.now() / 1000;
  VM.root.position.set(0.3 + Math.sin(VM.bob) * 0.014 * bf, -0.27 + Math.abs(Math.cos(VM.bob)) * 0.012 * bf, -0.5 + VM.kick * 0.09);
  VM.root.rotation.set(VM.kick * 0.18, 0, 0);
  const w = VM.weapon;
  if (p.char.id === 'guns') {
    w.group.children[0].position.z = VM.kick * 0.08;
    w.group.children[1].position.z = VM.kickL * 0.08;
    w.group.children[0].rotation.x = VM.kick * 0.3;
    w.group.children[1].rotation.x = VM.kickL * 0.3;
    VM.root.position.z = -0.5;
    VM.root.rotation.x = 0;
  }
  if (w.group.userData.flames) w.group.userData.flames.forEach((f, k) => { f.scale.setScalar(0.8 + Math.random() * 0.5 + (VM.flashT > 0 ? 0.6 : 0)); });
  if (w.group.userData.spin) w.group.userData.spin.forEach((r, k) => { r.rotation.x = t * (2 + k); r.rotation.y = t * (1.5 + k); });
  if (w.group.userData.orbit) w.group.userData.orbit.forEach((o, k) => {
    const a = t * 3 + (k * Math.PI) / 2;
    o.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.42);
  });
  if (w.group.userData.fists) { // left, right, left, right!
    VM.swing = Math.max(0, VM.swing - dt * 7);
    const s = Math.sin((1 - VM.swing) * Math.PI) * (VM.swing > 0 ? 1 : 0);
    w.group.userData.fists.forEach((f, k) => {
      const hit = (VM.side === 1 ? 0 : 1) === k ? s : 0, guard = p.st.iron > 0 ? 1 : 0;
      f.position.set(f.userData.base.x * (1 - guard * 0.35) + (k ? 0.12 : -0.05) * hit, f.userData.base.y + guard * 0.08, f.userData.base.z - hit * 0.32 + guard * -0.05);
      f.rotation.z = hit * (k ? 0.5 : -0.5);
    });
  }
  if (w.group.userData.blade) {
    VM.swing = Math.max(0, VM.swing - dt * 4.2);
    const u = VM.swing > 0 ? 1 - VM.swing : 1, d = VM.swingDir || 1;
    // wind up (0-12%), whip across (12-40%), then ease back to guard
    const sw = u < 0.12 ? -0.35 * (u / 0.12) : u < 0.4 ? -0.35 + 1.75 * (1 - Math.pow(1 - (u - 0.12) / 0.28, 3)) : 1.4 * (1 - (u - 0.4) / 0.6) * (1 - (u - 0.4) / 0.6);
    const lift = u < 0.4 ? Math.sin(Math.min(1, u / 0.4) * Math.PI) : 0;
    const parry = p.st.parry > 0 ? 1 : 0;
    VM.impact = Math.max(0, (VM.impact || 0) - dt * 6);
    const bl = w.group.userData.blade;
    if (w.group.userData.chainSegs) w.group.userData.chainSegs.visible = !(p.whipT > G.time);
    bl.rotation.set(0.9 - lift * 1.3 + parry * 0.6 - VM.impact * 0.25, d * sw * 0.9 + parry * -0.6, -0.3 - d * sw * 1.2 + parry * 1.6);
    w.group.position.x = -d * sw * 0.28 - parry * 0.2;
    w.group.position.y = lift * 0.06;
    VM.root.rotation.z = -d * sw * 0.08; // the whole arm leans into the cut
  }
  VM.form.visible = p.st.form > 0;
  if (VM.form.visible) VM.form.children.forEach((s, k) => {
    const a = t * 3 + (k * Math.PI * 2) / 6;
    s.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, -0.3);
    s.rotation.z = t * 4;
  });
  VM.flashT -= dt;
  VM.flash.visible = VM.flashT > 0 && p.char.main.kind !== 'melee';
  if (VM.flash.visible) {
    const m = w.muzzles[VM.side === 1 ? 0 : w.muzzles.length - 1];
    VM.flash.position.copy(m);
    VM.flash.scale.setScalar(rand(0.04, 0.08));
    VM.flash.rotation.z = rand(0, 6);
    VM.flash.material.color.set(p.char.main.color);
  }
}

/* ---------------- game state ---------------- */
const G = { matchId: 0, state: 'menu', actors: [], player: null, projectiles: [], pickups: [], vortices: [], meteors: [], familiars: [], telegraphs: [], fields: [], walls: [], candies: [], later: [], time: 0, matchTime: 0, over: false, mode: 'dm', zone: null, zoneMesh: null, menuT: 0, prism: null };
const input = { keys: {}, fire: false };
const HUD = { hurt: 0, hit: 0, centerT: 0, pickupT: 0, sbT: 0, targetT: 0, shake: 0 };

const newStatus = () => ({
  charm: 0, charmBy: null, heal: 0, healRate: 0, bubble: 0, invis: 0, speed: 0, parry: 0,
  thunder: 0, thunderTick: 0, deadeye: 0, dash: 0, dashDir: new THREE.Vector3(), dashHit: new Set(),
  blinkInv: 0, form: 0, transforming: 0, fxT: 0, shield: 0, shieldT: 0, soak: 0, guard: 0, empower: 0,
  burn: 0, burnTick: 0, burnBy: null, chill: 0, chillT: 0, frozen: 0, frostImm: 0, sticky: 0, skate: 0, valor: 0, valorMul: 1, concert: 0, hurricane: 0,
  sleep: 0, sleepGrace: 0, pound: 0, pounce: 0, wheel: 0, frenzy: 0, comet: 0, iron: 0, limit: 0,
  slow: 0, nap: 0, scope: 0, swallow: 0, finale: 0, court: 0, charge: 0,
  poison: 0, cranes: 0, clinic: 0, scales: 0, miasma: 0, reflect: 0, feral: 0, viral: 0, blizz: 0, riposte: 0, starry: 0, shieldWall: 0, armory: 0,
});
function makeActor(c, isPlayer, suffix = '') {
  const a = {
    char: c, name: isPlayer ? c.name : c.name + suffix, color: c.color, isPlayer, team: 0, hr: 0.45, hh: PH,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, lastWish: { x: 0, z: 0 },
    health: c.hp, armor: 0, cd: 0, cdOff: 0, cdDef: 0, cdSp: 0, ult: 0, side: 1, st: newStatus(), hist: [], histT: 0,
    alive: false, frags: 0, deaths: 0, lives: ROYALE_LIVES, eliminated: false, placement: 0,
    grounded: false, padFlight: false, padCd: 0, protect: 0, respawnT: 0,
    lastAttacker: null, lastAttackT: -99, lastHurtT: -99, zoneT: 0, decayT: 0, flash: 0, animT: 0, killer: null,
    staticN: 0, famT: 2, focus: null, focusT: 0, song: 'valor', crescT: null, crescN: 0, crescLast: -99, airJumps: 1, jumpPrev: false,
  };
  if (!isPlayer && !c.mob) {
    a.mesh = makeGirl(c);
    a.mesh.group.visible = false;
    scene.add(a.mesh.group);
    a.ai = {
      diff: DIFFS[settings.diff], target: null, visible: false, react: 0, thinkT: rand(0, 0.2), aimErr: new THREE.Vector3(), aimErrT: 0,
      strafe: 1, strafeT: 0, path: null, pi: 0, repathT: 0, stuck: 0, lastSeen: new THREE.Vector3(), lastSeenT: -99, huntLast: false, forceRandom: false,
    };
  }
  return a;
}

function chooseSpawn() {
  let pts = W.def.spawns;
  if (G.def) {
    const lim = Math.min(20, (G.def.dark ? G.def.dark.R : 20) - 2);
    const near = pts.filter((p) => p.distanceTo(G.def.crystal.pos) < lim);
    if (near.length) return pick(near);
    return G.def.crystal.pos.clone().add(tv.set(rand(-3, 3), 0.5, rand(2.5, 4)));
  }
  if (G.zone) {
    const inside = pts.filter((p) => Math.hypot(p.x, p.z) < G.zone.r - 3);
    const c = W.nodes[W.centerNode];
    pts = inside.length ? inside : [new THREE.Vector3(c.x, c.y, c.z)];
  }
  let best = pts[0], bs = -1;
  for (const sp of pts) {
    let md = 60;
    for (const o of G.actors) if (o.alive) md = Math.min(md, o.pos.distanceTo(sp));
    const s = md + rand(0, 6);
    if (s > bs) { bs = s; best = sp; }
  }
  return best;
}
function spawnActor(a) {
  a.pos.copy(chooseSpawn());
  a.vel.set(0, 0, 0);
  a.yaw = Math.atan2(a.pos.x, a.pos.z) + rand(-0.3, 0.3); // face roughly toward the centre
  a.pitch = 0;
  a.health = a.char.hp; a.armor = 0;
  a.cd = 0.3; a.cdOff = Math.min(a.cdOff, 2); a.cdDef = Math.min(a.cdDef, 2); a.cdSp = Math.min(a.cdSp || 0, 2);
  a.st = newStatus();
  a.hist = [];
  a.alive = true; a.protect = 1.2; a.padFlight = false; a.lastAttacker = null; a.killer = null; a.famT = 1.5; a.focus = null; a.powerN = 0; a.rewound = false; a.fans = 0; a.heat = 0; a.cloaked = false; a.hoard = 0; a.floatT = 0; a.batterySaved = false; a.duelFoe = null; a.spires = null; a.cata = 0; a.starN = 0; a.st.poison = 0;
  if (a.mesh) { a.mesh.group.visible = true; a.mesh.group.scale.setScalar(1); a.mesh.formParts.visible = false; }
  burst(new THREE.Vector3(a.pos.x, a.pos.y + 1, a.pos.z), 30, 5, 'rainbow', 0.8, 0.1);
  playAt('pickup', a, 0.6);
}
function isAkane(c) { return !!c && (c.id === 'sword' || c.id === 'chainblade'); }
const isEnemy = (a, b) => b.alive && a.team !== b.team;
const isFoe = (a) => !!(a.mob || a.rival); // nightmares and rival girls in Shrine Defense

/* ---------------- chat ---------------- */
function chatLine(html) {
  const box = $('chat');
  const el = document.createElement('div');
  el.innerHTML = html;
  box.append(el);
  while (box.children.length > 6) box.firstChild.remove();
  setTimeout(() => { el.style.opacity = 0; }, 8000);
  setTimeout(() => el.remove(), 8700);
}
function say(a, kind, delay = 0) {
  if (!a.char.quotes) return;
  const q = a.char.quotes[kind];
  if (!q) return;
  const text = Array.isArray(q) ? pick(q) : q;
  const id = G.matchId;
  const go = () => {
    if (id !== G.matchId) return;
    chatLine(`<b style="color:${hex(a.rival ? a.char.accent : a.color)}">${a.char.icon} ${a.name}${a.isPlayer ? ' (you)' : ''}:</b> <i>"${text}"</i>`);
  };
  if (delay) setTimeout(go, delay); else go();
}

/* ---------------- pickups ---------------- */
const PICK_RESPAWN = { health: 18, armor: 25, mega: 35, charge: 30 };
function buildPickup(kind) {
  const g = new THREE.Group(), item = new THREE.Group();
  let color;
  if (kind === 'health' || kind === 'mega') {
    color = kind === 'mega' ? 0xff3fa0 : 0xff7ac3;
    const h = mesh(GEO.heart, glow(color, 1.6));
    h.scale.setScalar(kind === 'mega' ? 0.45 : 0.28);
    item.add(h);
    if (kind === 'mega') item.add(mesh(new THREE.TorusGeometry(0.6, 0.03, 6, 32), glow(0xffd76a, 2)));
  } else if (kind === 'armor') {
    color = 0xffd76a;
    const s = mesh(GEO.star, std(0xffd76a, { r: 0.25, m: 0.7, e: 0xffa020, ei: 0.6 }));
    s.scale.setScalar(0.38);
    item.add(s);
  } else {
    color = 0xb99bff;
    const c = mesh(GEO.octa, std(0xc8b0ff, { r: 0.1, m: 0.3, e: 0x9a6aff, ei: 1.2 }));
    c.scale.set(0.22, 0.36, 0.22);
    item.add(c);
    for (let k = 0; k < 3; k++) { const s = mesh(GEO.star, basic(PASTELS[k + 1]), Math.cos(k * 2.1) * 0.4, 0, Math.sin(k * 2.1) * 0.4); s.scale.setScalar(0.06); item.add(s); }
  }
  item.position.y = 0.8;
  const r = mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 32), basic(color), 0, 0.06, 0);
  r.rotation.x = Math.PI / 2;
  g.add(item, r);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, item };
}
function setupPickups() {
  G.pickups.forEach((p) => scene.remove(p.vis.group));
  G.pickups = W.def.pickups.map((d) => {
    const vis = buildPickup(d.kind);
    vis.group.position.copy(d.pos);
    scene.add(vis.group);
    return { kind: d.kind, pos: d.pos, vis, timer: 0, ph: rand(0, 6) };
  });
}
function tryPickup(a, p) {
  const k = p.kind;
  let msg;
  if (k === 'health') {
    if (a.health >= a.char.hp) return false;
    a.health = Math.min(a.char.hp, a.health + 25);
    msg = '+25 Heart';
  } else if (k === 'mega') {
    if (a.health >= a.char.hp + 100) return false;
    a.health = Math.min(a.char.hp + 100, a.health + 100);
    msg = 'MEGA HEART +100';
  } else if (k === 'armor') {
    if (a.armor >= 150) return false;
    a.armor = Math.min(150, a.armor + 50);
    msg = '+50 Star Shield';
  } else {
    if (a.ult >= 100) return false;
    a.ult = Math.min(100, a.ult + 25);
    msg = '+25% Ultimate Charge';
  }
  if (a.isPlayer) {
    play('pickup');
    $('pickupMsg').textContent = msg;
    HUD.pickupT = 2;
  }
  return true;
}
function updatePickups(dt, t) {
  for (const p of G.pickups) {
    if (p.timer > 0) {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.vis.group.visible = true;
        burst(tv.copy(p.pos).setY(p.pos.y + 0.8), 14, 3, 'rainbow', 0.6, 0.07);
      }
      continue;
    }
    p.vis.item.rotation.y = t * 1.6 + p.ph;
    p.vis.item.position.y = 0.8 + Math.sin(t * 2.4 + p.ph) * 0.12;
    for (const a of G.actors) {
      if (!a.alive || isFoe(a) || a.st.transforming > 0) continue;
      if (Math.abs(a.pos.x - p.pos.x) < 1.1 && Math.abs(a.pos.z - p.pos.z) < 1.1 && a.pos.y - p.pos.y > -0.5 && a.pos.y - p.pos.y < 1.6) {
        if (tryPickup(a, p)) {
          p.timer = PICK_RESPAWN[p.kind];
          p.vis.group.visible = false;
          if (!a.isPlayer) play('pickup', p.pos, 0.5);
          break;
        }
      }
    }
  }
}

/* ---------------- the Prism Heart & Ultimate Form ---------------- */
function buildPrismVis() {
  const group = new THREE.Group();
  const heartMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff7ac3, emissiveIntensity: 1.6, roughness: 0.1, metalness: 0.3 });
  const heart = mesh(GEO.heart, heartMat, 0, 1.3, 0);
  heart.scale.setScalar(0.5);
  const orbit = new THREE.Group();
  for (let k = 0; k < 5; k++) {
    const s = mesh(GEO.star, basic(PASTELS[k]), Math.cos((k / 5) * Math.PI * 2) * 1.0, 0, Math.sin((k / 5) * Math.PI * 2) * 1.0);
    s.scale.setScalar(0.12);
    orbit.add(s);
  }
  orbit.position.y = 1.3;
  const pillar = mesh(new THREE.CylinderGeometry(0.35, 0.6, 40, 20, 1, true), basic(0xffd6f0, { opacity: 0.25, add: true, side: THREE.DoubleSide }), 0, 20, 0);
  const base = mesh(new THREE.TorusGeometry(1.1, 0.06, 8, 40), basic(0xffd76a), 0, 0.08, 0);
  base.rotation.x = Math.PI / 2;
  group.add(heart, orbit, pillar, base);
  return { group, heart, heartMat, orbit, pillar };
}
function updatePrism(dt, t) {
  const P = G.prism, V = W.prismVis;
  if (!V) return;
  const show = !P || P.active;
  V.group.visible = show;
  if (!show) {
    P.timer -= dt;
    if (P.timer <= 0) {
      P.active = true;
      burst(tv.copy(prismPos()).setY(prismPos().y + 1.3), 50, 8, 'rainbow', 1, 0.14);
      ring(prismPos(), 0xffd76a, 0.5, 8, 0.8);
      play('prism');
      centerMsg('✦ The Prism Heart has appeared! ✦', 2.5, 'Grab it at the centre of the stage to transform!');
    }
    return;
  }
  V.heart.rotation.y = t * 1.8;
  V.heart.position.y = 1.3 + Math.sin(t * 2) * 0.15;
  V.heartMat.emissive.setHSL((t * 0.15) % 1, 0.9, 0.55);
  V.orbit.rotation.y = -t * 1.2;
  V.pillar.material.opacity = 0.18 + Math.sin(t * 3) * 0.06;
  if (!P) return;
  if (Math.random() < dt * 20) spawnPart(tv.copy(prismPos()).add(bv.set(rand(-1, 1), rand(0.3, 2.3), rand(-1, 1))), bv.set(0, rand(0.5, 1.5), 0), 1, 0.06, pick(PASTELS));
  const pp = prismPos();
  for (const a of G.actors) {
    if (!a.alive || isFoe(a) || a.st.transforming > 0) continue;
    if (Math.hypot(a.pos.x - pp.x, a.pos.z - pp.z) < 1.4 && Math.abs(a.pos.y - pp.y) < 2) {
      P.active = false;
      P.timer = PRISM_RESPAWN;
      startTransform(a);
      break;
    }
  }
}
function startTransform(a) {
  a.st.transforming = TRANSFORM_TIME;
  a.st.charm = 0; a.st.invis = 0; a.st.dash = 0;
  a.vel.set(0, 0, 0);
  const p = a.pos.clone();
  play('transform', a.isPlayer ? null : a.pos, 1.3);
  say(a, 'transform');
  const pillar = mesh(new THREE.CylinderGeometry(1.4, 1.4, 60, 24, 1, true), basic(a.color, { opacity: 0.6, add: true, side: THREE.DoubleSide }), p.x, p.y + 30, p.z);
  temp(pillar, TRANSFORM_TIME + 0.4, (m, f) => { m.scale.set(1 + f * 0.6, 1, 1 + f * 0.6); m.material.opacity = 0.6 * (1 - f); m.position.set(a.pos.x, a.pos.y + 30, a.pos.z); });
  const inner = mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 16, 1, true), basic(0xffffff, { opacity: 0.8, add: true, side: THREE.DoubleSide }), p.x, p.y + 30, p.z);
  temp(inner, TRANSFORM_TIME, (m, f) => { m.material.opacity = 0.8 * (1 - f); m.position.set(a.pos.x, a.pos.y + 30, a.pos.z); });
  for (let k = 0; k < 5; k++) setTimeout(() => { if (a.st.transforming > 0) ring(a.pos, k % 2 ? 0xffffff : a.color, 0.3, 3.5, 0.6, 0.2 + k * 0.4); }, k * 260);
  // ribbons: spiral of particles
  for (let k = 0; k < 60; k++) {
    const ang = k * 0.5, r = 1.2;
    spawnPart(tv.set(p.x + Math.cos(ang) * r, p.y + k * 0.05, p.z + Math.sin(ang) * r), bv.set(-Math.sin(ang) * 2, 1.2, Math.cos(ang) * 2), 1.4, 0.1, k % 3 ? a.color : 0xffffff);
  }
  if (a.isPlayer) centerMsg('✦ TRANSFORMATION! ✦', TRANSFORM_TIME);
  else if (a.rival) centerMsg(`${a.name} unleashes her DARK FORM!`, 2.5, 'She hits harder and takes less damage. Focus her down!');
  else centerMsg(`${a.name} is transforming!`, 2, 'Ultimate Form incoming...');
  if (a.rival) feed(`${nameTag(a)} awakened her <b style="color:#ff2a6a">Dark Form</b>!`);
  else feed(`${nameTag(a)} grabbed the <b style="color:#ffd76a">Prism Heart</b>!`);
}
function finishTransform(a) {
  a.st.form = a.rival ? 999 : FORM_TIME; // a rival's Dark Form lasts until she falls
  a.health = Math.min(a.char.hp + 150, a.health + (a.rival ? a.char.hp * 0.1 : 100));
  if (a.rival) giveWard(a, Math.round(a.char.hp * 0.15), 8);
  a.ult = 100;
  a.cdOff = 0; a.cdDef = 0; a.cdSp = 0;
  const c = centerOf(a, new THREE.Vector3());
  burst(c, 90, 12, 'rainbow', 1.1, 0.16);
  boom(c, 5, a.color, 0.6);
  flashLight(c, a.color, 300, 0.6);
  ring(a.pos, 0xffd76a, 0.5, 10, 0.7);
  play('bigBoom', a.isPlayer ? null : a.pos, 0.6);
  if (a.isPlayer) {
    $('flash').style.transition = 'none'; $('flash').style.opacity = 0.9;
    requestAnimationFrame(() => { $('flash').style.transition = 'opacity 0.6s'; $('flash').style.opacity = 0; });
    centerMsg('✦ ULTIMATE FORM ✦', 2.5, 'More damage · faster skills · ultimate ready!');
  }
}

/* ---------------- combat ---------------- */
const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3(), tD = new THREE.Vector3();
const nameTag = (a) => `<span style="color:${hex(a.rival ? a.char.accent : a.color)}">${a.isPlayer ? 'You' : a.name}</span>`;
const canAct = (a) => a.alive && a.st.charm <= 0 && a.st.transforming <= 0 && a.st.dash <= 0 && a.st.deadeye <= 0 && a.st.frozen <= 0 && a.st.sleep <= 0;
function reveal(a) { if (a.st.invis > 0) { a.st.invis = 0; burst(centerOf(a, tA), 12, 3, [0x444444, 0xff5f9a], 0.4, 0.1); } a.protect = 0; }

function attack(a) {
  const m = a.char.main;
  const eye = eyeOf(a, new THREE.Vector3());
  const fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  a.cd = m.rate * (a.isPlayer ? 1 : a.ai.diff.fireMul) * (a.st.form > 0 ? 0.75 : 1) * (a.st.frenzy > 0 ? 0.5 : 1) * (a.st.limit > 0 ? 0.6 : 1);
  reveal(a);
  a.lastAtkT = G.time; a.cloaked = false;
  playAt(m.sfx, a, a.isPlayer ? 0.8 : 1);
  if (m.twin) a.side = -a.side;
  if (a.isPlayer) {
    if (m.twin && a.side < 0) VM.kickL = 1; else VM.kick = m.kind === 'melee' ? 0 : 1;
    VM.side = a.side;
    VM.flashT = 0.06;
    if (m.kind === 'melee') VM.swing = 1;
  }
  const muzzle = muzzleOf(a, fwd, new THREE.Vector3(), m.twin ? a.side : 1);
  if (!a.isPlayer && m.kind !== 'melee') burst(muzzle, 3, 2, m.color, 0.15, 0.06);
  if (m.kind === 'hitscan') {
    const d = spreadDir(fwd, a.yaw, m.spread, new THREE.Vector3());
    const pierce = a.st.scope > 0; // Shion's scoped shots go straight through
    const tr = trace(eye, d, 250, a, pierce);
    const end = tA.copy(eye).addScaledVector(d, pierce && tr.hits.length ? tr.hits[tr.hits.length - 1].t : tr.t);
    if (m.bolt) bolt(muzzle, end, m.color, 0.05, 0.1, 6, 0.25);
    else { beam(muzzle, end, m.color, m.thick || 0.03, m.beamLife || 0.07); if (m.thick) beam(muzzle, end, 0xffffff, m.thick * 0.35, m.beamLife || 0.07); }
    if (tr.hits.length) {
      for (const hit of tr.hits) {
        const h = hit.a, hy = eye.y + d.y * hit.t;
        burst(tB.copy(eye).addScaledVector(d, hit.t), 4, 3, m.bolt ? [0xffe14d, 0xffffff] : h.color, 0.3, 0.06);
        a.headshotNow = a.char.id === 'sniper' && !h.mob && !h.tower && hy > h.pos.y + h.hh * 0.8;
        damage(h, m.dmg, a, m, tB.copy(d).multiplyScalar(0.5));
        a.headshotNow = false;
      }
    } else burst(end, 2, 2, m.color, 0.3, 0.05);
  } else if (m.kind === 'melee') {
    melee(a, m, eye, fwd);
  } else if (m.fan) {
    const start = eye.clone().addScaledVector(fwd, 0.4);
    for (let k = 0; k < m.fan; k++) spawnProjAt(a, m, start, fwd.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, (k - (m.fan - 1) / 2) * m.fanSpread).multiplyScalar(m.speed));
  } else shoot(a, m);
  a.lastShotT = G.time;
}
// Melee: generous reach measured to the target's body (not its centre), judged on the flat so looking up or down
// doesn't make you whiff, with a short lunge onto anyone just out of reach. The hit lands at the peak of the
// visible swing, and every swing ends in clear feedback: a hit, a clink off a wall, or a whoosh through air.
function meleeTargets(a, m, eye, yaw, pitch, extra = 0) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), out = [];
  const reach = m.range + (a.isPlayer ? 0.7 : 0.4) + extra, arc = Math.min(m.arc, 0.3);
  const aimDrop = Math.tan(clamp(pitch, -1.2, 1.2));
  for (const t of G.actors) {
    if (!isEnemy(a, t) || !t.alive) continue;
    const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, fd = Math.hypot(dx, dz) || 0.001;
    const dist = fd - t.hr;
    if (dist > reach) continue;
    const dot = (dx * fx + dz * fz) / fd;
    if (dot < (dist < 1.2 ? -0.15 : arc)) continue; // point-blank: anything roughly in front
    const aimY = eye.y + aimDrop * fd; // the height you're swinging at, out at their distance
    if (aimY < t.pos.y - 1.8 || aimY > t.pos.y + t.hh + 1.8) continue;
    const c = centerOf(t, new THREE.Vector3()), d = c.clone().sub(eye), dl = d.length();
    if (rayWorld(eye, d.divideScalar(dl), dl) < dl - 0.6) continue;
    out.push({ t, dist, dot, c });
  }
  return out;
}
const SLASH_GEO = (() => {
  const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [], N = 32, span = Math.PI * 0.95;
  for (let i = 0; i <= N; i++) {
    const th = -span / 2 + (i / N) * span;
    const w = Math.pow(Math.sin((i / N) * Math.PI), 0.8); // a crescent: fat in the middle, sharp at the tips
    for (const [r, v] of [[1 - 0.42 * w, 0], [1, 1]]) { pos.push(Math.sin(th) * r, Math.cos(th) * r, 0); uv.push(i / N, v); }
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
})();
const SLASH_TEX = canvasTex((g, s) => { // bright leading edge, fading tail
  const img = g.createImageData(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const u = x / (s - 1), v = 1 - y / (s - 1);
    const edge = Math.exp(-Math.pow((v - 0.82) / 0.22, 2)), a = Math.pow(u, 1.8) * edge, core = Math.pow(u, 6) * Math.exp(-Math.pow((v - 0.85) / 0.08, 2));
    const k = (y * s + x) * 4, w = Math.min(1, a + core);
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.round(w * 255);
  }
  g.putImageData(img, 0, 0);
}, 128);
SLASH_TEX.wrapS = SLASH_TEX.wrapT = THREE.ClampToEdgeWrapping;
function slashArc(a, m, dir, reach) { // a sweeping crescent of light where the blade passes, facing whoever it's swung at
  if (!nearCam(a.pos, 60)) return;
  const fist = a.char.id === 'brawler';
  const g = new THREE.Group();
  g.position.copy(eyeOf(a, new THREE.Vector3()));
  g.rotation.set(a.pitch, a.yaw, 0, 'YXZ');
  const mat = new THREE.MeshBasicMaterial({ map: SLASH_TEX, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  mat.color.set(m.color).multiplyScalar(fxOn() ? 2.4 : 1.4);
  const arc = new THREE.Mesh(SLASH_GEO, mat), core = new THREE.Mesh(SLASH_GEO, mat.clone());
  core.material.color.set(0xffffff).multiplyScalar(fxOn() ? 1.5 : 1); core.scale.setScalar(0.96);
  const piv = new THREE.Group(); piv.add(arc, core);
  const R = fist ? 0.7 : a.isPlayer ? 1.45 : Math.max(1.2, reach * 0.45);
  piv.scale.set(R * dir, R, R);
  piv.position.set(0, fist ? -0.35 : -1.05, a.isPlayer ? (fist ? -1.1 : -1.5) : -1.3);
  g.add(piv);
  const life = fist ? 0.12 : 0.22, roll = fist ? 0.2 : 0.55;
  temp(g, life, (o, f) => {
    const e = 1 - Math.pow(1 - f, 3);
    piv.rotation.z = dir * (roll + 0.9 - e * 1.6); // sweep across, on a diagonal that alternates each swing
    const fade = f < 0.15 ? f / 0.15 : 1 - (f - 0.15) / 0.85;
    mat.opacity = fade; core.material.opacity = fade * 0.9;
  });
}
function hitStop(n) { G.hitstop = Math.max(G.hitstop || 0, n); }
function melee(a, m, eye, fwd) {
  const dir = m.twin ? -a.side : (a.swingDir = -(a.swingDir || 1));
  if (a.isPlayer) VM.swingDir = dir;
  const reach = m.range + (a.isPlayer ? 0.7 : 0.4);
  slashArc(a, m, dir, reach);
  const yaw = a.yaw, pitch = a.pitch, id = G.matchId;
  after(a.isPlayer ? 0.06 : 0.08, () => { // land the hit at the peak of the swing
    if (G.matchId !== id || !a.alive || a.st.charm > 0 || a.st.frozen > 0 || a.st.sleep > 0) return;
    const e = eyeOf(a, new THREE.Vector3());
    let hits = meleeTargets(a, m, e, yaw, pitch);
    if (!hits.length) { // just out of reach: lunge in and connect
      const far = meleeTargets(a, m, e, yaw, pitch, a.isPlayer ? 2.6 : 1.4).filter((h) => h.dot > 0.75).sort((x, y) => x.dist - y.dist)[0];
      if (far && knockMul(a) > 0 && !(a.st.sticky > 0)) {
        const dx = far.t.pos.x - a.pos.x, dz = far.t.pos.z - a.pos.z, l = Math.hypot(dx, dz) || 1;
        const need = Math.max(0, far.dist - m.range * 0.6);
        a.vel.x = dx / l * need * 9; a.vel.z = dz / l * need * 9;
        for (let k = 0; k < 8; k++) spawnPart(tC.set(a.pos.x, a.pos.y + rand(0.2, 1.4), a.pos.z), bv.set(-dx / l * 4, rand(0, 1), -dz / l * 4), 0.3, 0.07, m.color);
        hits = [far];
      }
    }
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let kill = false, heavy = m.dmg >= 30;
    for (const h of hits) {
      const t = h.t, c = h.c.copy(centerOf(t, h.c));
      const wasAlive = t.alive;
      damage(t, m.dmg, a, m, tB.set(fx, 0.25, fz).multiplyScalar(m.knock));
      if (wasAlive && !t.alive) kill = true;
      // a bright cut across their body, a spray along the swing, and a burst of light
      const p0 = tA.set(c.x + rx * 0.7 * dir, c.y + 0.45, c.z + rz * 0.7 * dir), p1 = tD.set(c.x - rx * 0.7 * dir, c.y - 0.45, c.z - rz * 0.7 * dir);
      beam(p0, p1, m.color, 0.16, 0.22); beam(p0, p1, 0xffffff, 0.05, 0.18);
      for (let k = 0; k < 18; k++) spawnPart(c, bv.set(-rx * dir * rand(3, 8) + fx * rand(1, 3), rand(0, 4), -rz * dir * rand(3, 8) + fz * rand(1, 3)), rand(0.2, 0.45), rand(0.05, 0.11), k % 3 ? m.color : 0xffffff, 0.6);
      hitSpark(c, m.color, heavy ? 2 : 1.4, true);
      t.flash = 1;
    }
    if (hits.length) {
      playAt('meleeHit', a, a.isPlayer ? 0.9 : 0.6);
      if (a.isPlayer) {
        hitStop(kill ? 0.11 : heavy ? 0.07 : 0.045);
        HUD.shake = Math.min(1, HUD.shake + (heavy ? 0.32 : 0.2));
        VM.kick = Math.max(VM.kick, 0.55); VM.impact = 1;
      }
      return;
    }
    // a miss: did the blade bounce off a wall, or just cut air?
    const f3 = dirFrom(yaw, pitch, new THREE.Vector3()), wt = rayWorld(e, f3, reach);
    if (wt < reach) {
      const at = e.clone().addScaledVector(f3, wt - 0.05);
      for (let k = 0; k < 12; k++) spawnPart(at, bv.set(rand(-1, 1), rand(0, 1.5), rand(-1, 1)).multiplyScalar(5).addScaledVector(f3, -3), 0.3, 0.05, k % 2 ? 0xffe08a : 0xffffff, 1, true);
      hitSpark(at, 0xffe08a, 0.8, true);
      playAt('clink', a, 0.7);
      if (a.isPlayer) { VM.kick = Math.max(VM.kick, 0.4); HUD.shake = Math.min(1, HUD.shake + 0.1); }
    } else if (a.isPlayer) play('whoosh', null, 0.8);
  });
}

// generic projectile
function projMesh(cfg) {
  const s = cfg.size, v = cfg.vis;
  let m;
  if (v === 'heart' || v === 'bigHeart' || v === 'giantHeart') {
    m = new THREE.Group();
    m.add(mesh(GEO.heart, basic(cfg.color)));
    if (v !== 'heart') { const h = mesh(GEO.sphere, basic(0xffb6dd, { opacity: 0.35, add: true })); h.scale.setScalar(1.6); m.add(h); }
  } else if (v === 'drop') {
    m = mesh(GEO.sphere, basic(cfg.color));
    m.scale.set(1, 1, 1.8);
  } else if (v === 'wave') {
    m = mesh(GEO.arch, basic(cfg.color, { opacity: 0.7, add: true, side: THREE.DoubleSide }));
  } else if (v === 'orb') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(0xd8f4ff)));
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.5, add: true })); h.scale.setScalar(1.7); m.add(h);
  } else if (v === 'grenade') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, std(0x141218, { r: 0.3, m: 0.6 })));
    const r = mesh(new THREE.TorusGeometry(1, 0.2, 6, 16), basic(0xff5f9a)); m.add(r);
  } else if (v === 'meteor') {
    m = new THREE.Group();
    m.add(mesh(new THREE.DodecahedronGeometry(1, 0), std(0x3a2a6a, { e: 0xb59bff, ei: 0.8 })));
    const h = mesh(GEO.sphere, basic(0xd8ccff, { opacity: 0.4, add: true })); h.scale.setScalar(1.6); m.add(h);
  } else if (v === 'dark') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(0x1a0028)));
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.6, add: true })); h.scale.setScalar(1.5); m.add(h);
  } else if (v === 'hole') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const h = mesh(GEO.sphere, basic(0x8a6aff, { opacity: 0.5, add: true })); h.scale.setScalar(1.8); m.add(h);
  } else if (v === 'crescent') {
    m = mesh(GEO.crescent, basic(cfg.color, { opacity: 0.85, add: true, side: THREE.DoubleSide }));
  } else if (v === 'bat') {
    m = new THREE.Group();
    const bd = mesh(GEO.sphere, basic(0x1a0a14)); bd.scale.set(0.5, 0.45, 0.6); m.add(bd);
    for (const sx of [-1, 1]) { const w = mesh(GEO.heart, basic(0x2a0a1a, { side: THREE.DoubleSide }), sx * 0.7, 0.1, 0); w.scale.set(0.7, 0.45, 0.1); w.rotation.set(-Math.PI / 2, 0, sx * 1.9); m.add(w); }
    for (const sx of [-1, 1]) { const e = mesh(GEO.sphere, basic(cfg.color), sx * 0.18, 0.12, -0.45); e.scale.setScalar(0.1); m.add(e); }
    m.userData.face = true;
  } else if (v === 'feather') {
    m = new THREE.Group();
    const f = mesh(GEO.heart, basic(cfg.color, { side: THREE.DoubleSide })); f.scale.set(0.45, 1.6, 0.1); f.rotation.x = -Math.PI / 2; m.add(f);
    const q = mesh(GEO.octa, basic(0xb08aff)); q.scale.set(0.08, 0.08, 1.4); m.add(q);
    m.userData.face = true;
  } else if (v === 'needle') {
    m = mesh(GEO.octa, basic(cfg.color)); m.scale.set(0.25, 0.25, 3.5);
    m.userData.face = true;
  } else if (v === 'hand') {
    m = new THREE.Group();
    const h = mesh(GEO.octa, basic(cfg.color)); h.scale.set(0.35, 0.12, 2.4); m.add(h);
    const g = mesh(new THREE.TorusGeometry(0.3, 0.08, 6, 12), basic(0xfff4d0), 0, 0, 1.0); m.add(g);
    m.userData.face = true;
  } else if (v === 'doll') {
    m = new THREE.Group();
    const hd = mesh(GEO.sphere, std(0xfff0f0, { r: 0.8 }), 0, 0.55, 0); hd.scale.setScalar(0.45); m.add(hd);
    m.add(mesh(new THREE.ConeGeometry(0.6, 0.9, 10), std(cfg.color, { e: cfg.color, ei: 0.4 }), 0, -0.2, 0));
    for (const sx of [-1, 1]) { const e = mesh(GEO.sphere, basic(0x1a0a14), sx * 0.15, 0.6, -0.4); e.scale.setScalar(0.08); m.add(e); }
    const bw = mesh(GEO.heart, basic(0xff2a6a), 0, 1.0, 0); bw.scale.setScalar(0.25); m.add(bw);
  } else if (v === 'shard') {
    m = mesh(GEO.octa, basic(cfg.color));
    m.scale.set(0.6, 0.6, 2.4);
    m.userData.face = true;
  } else if (v === 'note') {
    m = new THREE.Group();
    const head = mesh(GEO.sphere, basic(cfg.color), 0, -0.4, 0); head.scale.set(0.45, 0.35, 0.35); m.add(head);
    m.add(mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), basic(cfg.color), 0.38, 0.05, 0));
    const flag = mesh(new THREE.BoxGeometry(0.35, 0.12, 0.06), basic(cfg.color), 0.52, 0.45, 0); flag.rotation.z = -0.5; m.add(flag);
    const h = mesh(GEO.sphere, basic(0x5ad0ff, { opacity: 0.3, add: true })); h.scale.setScalar(1.1); m.add(h);
  } else if (v === 'gumball') {
    m = mesh(GEO.sphere, std(pick([0xff8ac0, 0x8ad8ff, 0xffd76a, 0xb8f060, 0xf8a0ff]), { r: 0.15, m: 0.1, e: 0x331122, ei: 0.4 }));
  } else if (v === 'caramel') {
    m = mesh(GEO.sphere, std(0xd8883a, { r: 0.1, e: 0x5a2a0a, ei: 0.4 }));
    m.scale.set(1, 0.8, 1);
  } else if (v === 'card') {
    m = new THREE.Group();
    m.add(mesh(new THREE.BoxGeometry(0.7, 1, 0.06), basic(0xfff8e8)));
    m.add(mesh(new THREE.BoxGeometry(0.5, 0.8, 0.07), basic(cfg.color)));
    m.userData.spinCard = true;
  } else if (v === 'bubble') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(cfg.color, { opacity: 0.35, add: true })));
    const hi = mesh(GEO.sphere, basic(0xffffff)); hi.scale.setScalar(0.25); hi.position.set(-0.35, 0.35, -0.3); m.add(hi);
    const st = mesh(GEO.star, basic(0xffe08a)); st.scale.setScalar(0.35); m.add(st);
  } else if (v === 'sheep') {
    m = new THREE.Group();
    for (let k = 0; k < 7; k++) { const puff = mesh(GEO.sphere, std(0xffffff, { r: 0.9 })); puff.scale.setScalar(0.55); puff.position.set(Math.cos(k) * 0.4, Math.sin(k * 2) * 0.2, Math.sin(k) * 0.4); m.add(puff); }
    const face = mesh(GEO.sphere, std(0x2a2a3a)); face.scale.set(0.35, 0.4, 0.35); face.position.set(0, 0.05, -0.6); m.add(face);
  } else if (v === 'petal') {
    m = mesh(GEO.heart, basic(cfg.color));
    m.scale.set(0.8, 1.2, 0.5);
  } else if (v === 'fire') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(0xfff0b0)));
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.6, add: true })); h.scale.setScalar(1.8); m.add(h);
  } else if (v === 'yarn') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, std(cfg.color, { r: 0.9, e: cfg.color, ei: 0.25 })));
    for (let k = 0; k < 3; k++) { const w = mesh(new THREE.TorusGeometry(1.0, 0.08, 6, 20), std(0xffffff, { r: 0.9 })); w.rotation.set(k * 1.1, k * 0.7, 0); m.add(w); }
  } else if (v === 'kitty') {
    m = new THREE.Group();
    const hd = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.85 })); m.add(hd);
    for (const sx of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.35, 0.6, 4), basic(cfg.color, { opacity: 0.85 }), sx * 0.55, 0.85, 0); ear.rotation.z = -sx * 0.4; m.add(ear);
      const eye = mesh(GEO.sphere, basic(0xffd23a), sx * 0.35, 0.15, -0.85); eye.scale.set(0.16, 0.22, 0.1); m.add(eye);
    }
    const h = mesh(GEO.sphere, basic(0xffd23a, { opacity: 0.25, add: true })); h.scale.setScalar(1.4); m.add(h);
    m.userData.face = true;
  } else if (v === 'plasma') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(0xffffff)));
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.6, add: true })); h.scale.set(1.7, 1.7, 3); m.add(h);
    m.userData.face = true;
  } else if (v === 'fist') {
    m = new THREE.Group();
    const gl = mesh(GEO.sphere, std(0xc8d8e8, { m: 0.8, r: 0.25, e: 0x3affff, ei: 0.2 })); gl.scale.set(1, 0.9, 1.2); m.add(gl);
    m.add(mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.9, 12), std(0x2a3a5a, { m: 0.7 }), 0, 0, 1.1).rotateX(Math.PI / 2));
    const fl = mesh(new THREE.ConeGeometry(0.6, 1.8, 10), basic(0x5ad8ff, { opacity: 0.8, add: true }), 0, 0, 2.3); fl.rotation.x = -Math.PI / 2; m.add(fl);
    m.userData.face = true;
  } else if (v === 'missile') {
    m = new THREE.Group();
    m.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.2, 8), std(0xe8e8f0, { m: 0.6 })).rotateX(Math.PI / 2));
    const nose = mesh(new THREE.ConeGeometry(0.4, 0.8, 8), std(0xff3a5a)); nose.rotation.x = -Math.PI / 2; nose.position.z = -1.5; m.add(nose);
    const fl = mesh(new THREE.ConeGeometry(0.4, 1.4, 8), basic(0xffb03a, { opacity: 0.85, add: true }), 0, 0, 1.8); fl.rotation.x = -Math.PI / 2; m.add(fl);
    m.userData.face = true;
  } else if (v === 'glowstick') {
    m = new THREE.Group();
    m.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 3, 8), basic(pick([0xffe06a, 0xff3a8a, 0x3affd8, 0x8a3aff]))));
    const h = mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.2, 8), basic(0xffffff, { opacity: 0.25, add: true })); m.add(h);
  } else if (v === 'pixie') {
    m = new THREE.Group();
    const st = mesh(GEO.star, basic(0xffffff)); st.scale.setScalar(0.8); m.add(st);
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.55, add: true })); h.scale.setScalar(1.6); m.add(h);
  } else if (v === 'eclipse') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const r = mesh(new THREE.TorusGeometry(1.15, 0.18, 8, 28), basic(cfg.color, { opacity: 0.9, add: true })); m.add(r);
    const h = mesh(GEO.sphere, basic(0x6a1a8a, { opacity: 0.35, add: true })); h.scale.setScalar(1.7); m.add(h);
  } else if (v === 'snow') {
    m = mesh(GEO.sphere, basic(0xf4faff, { opacity: 0.8 }));
  } else if (v === 'gem') {
    m = mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.1 })); m.scale.set(0.7, 0.7, 1.5);
    m.userData.face = true;
  } else if (v === 'paint' || v === 'bucket') {
    m = new THREE.Group();
    if (v === 'bucket') { m.add(mesh(new THREE.CylinderGeometry(0.8, 0.6, 1.2, 10), std(0xc8c8d8, { m: 0.7 }))); m.add(mesh(new THREE.CircleGeometry(0.75, 10), basic(cfg.color), 0, 0.61, 0).rotateX(-Math.PI / 2)); }
    else { const b = mesh(GEO.sphere, basic(cfg.color)); b.scale.set(1, 0.85, 1.3); m.add(b); for (let k = 0; k < 3; k++) { const d = mesh(GEO.sphere, basic(cfg.color), rand(-0.6, 0.6), rand(-0.6, 0.6), 1); d.scale.setScalar(0.3); m.add(d); } }
  } else if (v === 'atom') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(0xffffff)));
    for (let k = 0; k < 3; k++) { const r = mesh(new THREE.TorusGeometry(1.6, 0.1, 4, 20), basic(cfg.color, { opacity: 0.8, add: true })); r.rotation.set(k * 1.05, k * 0.7, 0); m.add(r); }
  } else if (v === 'flask') {
    m = new THREE.Group();
    m.add(mesh(new THREE.SphereGeometry(1, 10, 8), basic(cfg.color, { opacity: 0.8 })));
    m.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 8), basic(0xffffff, { opacity: 0.7 }), 0, 1.2, 0));
  } else if (v === 'javelin') {
    m = new THREE.Group();
    const sh = mesh(new THREE.CylinderGeometry(0.1, 0.1, 6, 6), basic(0xffffff)); sh.rotation.x = Math.PI / 2; m.add(sh);
    const tip = mesh(new THREE.ConeGeometry(0.3, 1.2, 4), basic(cfg.color)); tip.rotation.x = -Math.PI / 2; tip.position.z = -3.5; m.add(tip);
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.3, add: true })); h.scale.set(0.7, 0.7, 4); m.add(h);
    m.userData.face = true;
  } else if (v === 'phantom') { // a ghostly illusion sword, point first
    m = new THREE.Group();
    const bl = mesh(new THREE.BoxGeometry(0.22, 0.06, 3.2), basic(0xf4f0ff, { opacity: 0.9 })); bl.position.z = -0.6; m.add(bl);
    const tip = mesh(new THREE.ConeGeometry(0.16, 0.7, 4), basic(0xf4f0ff, { opacity: 0.9 })); tip.rotation.x = -Math.PI / 2; tip.position.z = -2.5; tip.scale.z = 0.35; m.add(tip);
    m.add(mesh(new THREE.BoxGeometry(1.1, 0.14, 0.18), basic(cfg.color), 0, 0, 1.0));
    const gr = mesh(new THREE.BoxGeometry(0.16, 0.16, 0.9), basic(0x2a2244)); gr.position.z = 1.5; m.add(gr);
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.3, add: true })); h.scale.set(0.5, 0.5, 2.4); h.position.z = -0.4; m.add(h);
    m.userData.face = true;
  } else if (v === 'rainbow') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(cfg.color)));
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.35, add: true })); h.scale.setScalar(1.6); m.add(h);
  } else if (v === 'twinkle') {
    m = new THREE.Group();
    m.add(mesh(GEO.star, basic(cfg.color)));
    const h = mesh(GEO.sphere, basic(0xff9ad8, { opacity: 0.35, add: true })); h.scale.setScalar(1.3); m.add(h);
  } else if (v === 'notif' || v === 'like') {
    m = new THREE.Group();
    if (v === 'notif') {
      m.add(mesh(new THREE.BoxGeometry(1.8, 1.1, 0.25), basic(0xffffff)));
      m.add(mesh(new THREE.SphereGeometry(0.42, 10, 8), basic(0xff3a5a), 0.9, 0.55, 0.1));
      m.add(mesh(new THREE.BoxGeometry(1.2, 0.12, 0.27), basic(0xb89aff), -0.1, 0.15, 0));
      m.add(mesh(new THREE.BoxGeometry(0.9, 0.12, 0.27), basic(0xd8d8e8), -0.25, -0.2, 0));
    } else { m.add(mesh(GEO.heart, basic(cfg.color))); const h = mesh(GEO.sphere, basic(0xffffff, { opacity: 0.3, add: true })); h.scale.setScalar(1.4); m.add(h); }
  } else if (v === 'rock') {
    m = mesh(new THREE.DodecahedronGeometry(1, 0), std(0x8a6a4a, { r: 0.95, e: 0x3a2a1a, ei: 0.2 }));
  } else if (v === 'shuriken') {
    m = new THREE.Group();
    for (let k = 0; k < 4; k++) { const b = mesh(new THREE.ConeGeometry(0.35, 1.4, 3), basic(k % 2 ? 0xfff4f0 : 0xff8a8a, { side: THREE.DoubleSide }), Math.cos(k * 1.571) * 0.5, 0, Math.sin(k * 1.571) * 0.5); b.rotation.set(Math.PI / 2, 0, -k * 1.571 + Math.PI / 2); b.scale.z = 0.15; m.add(b); }
    m.userData.spin = true;
  } else if (v === 'crane') {
    m = new THREE.Group();
    const b = mesh(new THREE.ConeGeometry(0.4, 1.6, 4), basic(0xfff4f0)); b.rotation.x = -Math.PI / 2; m.add(b);
    for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(1.4, 0.7), basic(cfg.color, { side: THREE.DoubleSide }), sx * 0.7, 0.15, 0.1); w.rotation.set(-Math.PI / 2, 0, sx * 0.4); m.add(w); }
    m.userData.face = true;
  } else if (v === 'graviton') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: 0x0a0a1a })));
    const r = mesh(new THREE.TorusGeometry(1.4, 0.12, 6, 24), basic(cfg.color, { opacity: 0.9, add: true })); r.rotation.x = 1.2; m.add(r);
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.3, add: true })); h.scale.setScalar(1.8); m.add(h);
  } else if (v === 'syringe') {
    m = new THREE.Group();
    const b = mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.4, 8), basic(0xffffff, { opacity: 0.85 })); b.rotation.x = Math.PI / 2; m.add(b);
    const f = mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.6, 8), basic(cfg.color)); f.rotation.x = Math.PI / 2; f.position.z = 0.3; m.add(f);
    const n = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 4), basic(0xc8c8d8)); n.rotation.x = Math.PI / 2; n.position.z = -1.8; m.add(n);
    m.userData.face = true;
  } else if (v === 'dragonfire' || v === 'venom') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(v === 'venom' ? 0xe8ffb0 : 0xffe08a)));
    const h = mesh(GEO.sphere, basic(cfg.color, { opacity: 0.55, add: true })); h.scale.set(1.6, 1.6, 2.6); h.position.z = 0.6; m.add(h);
    m.userData.face = true;
  } else if (v === 'vial') {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, basic(cfg.color, { opacity: 0.85 })));
    m.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 8), basic(0xffffff, { opacity: 0.7 }), 0, 1, 0));
    m.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 8), basic(0xff3a6a), 0, 1.5, 0));
    m.userData.spin = true;
  } else if (v === 'glass' || v === 'mirror') {
    m = mesh(v === 'mirror' ? new THREE.OctahedronGeometry(1, 0) : new THREE.TetrahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: 1, roughness: 0.05, emissive: 0x6a8aff, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }));
    if (v === 'glass') m.scale.set(0.6, 0.6, 1.6);
    m.userData.face = v === 'glass'; m.userData.spin = v === 'mirror';
  } else m = mesh(GEO.star, basic(cfg.color));
  if (v === 'wave' || v === 'crescent' || v === 'shard') m.userData.face = true;
  const wrap = new THREE.Group();
  m.scale.multiplyScalar(s);
  wrap.add(m);
  wrap.userData.inner = m;
  if (fxOn() && cfg.color !== undefined && v !== 'grenade') { const h = new THREE.Sprite(haloMat(cfg.color)); h.scale.setScalar(clamp(s * 4.5, 0.7, 4)); wrap.add(h); }
  return wrap;
}
function shoot(a, cfg) {
  if (cfg.rainbowCycle) { cfg._r ||= RAINBOW.map((col, k) => ({ ...cfg, color: col, hue: k, rainbowCycle: false })); cfg = cfg._r[a.rbN = ((a.rbN || 0) + 1) % 7]; }
  if (cfg.portal) { portalShot(a, cfg); if ((a.bladeN = (a.bladeN || 0) + 1) % 4 === 0) { portalShot(a, cfg); portalShot(a, cfg); } return; }
  if (cfg.paintCycle) { cfg._v ||= PAINT_COLS.map((col, k) => ({ ...cfg, color: col, paintKind: k, paintCycle: false })); cfg = cfg._v[a.paintN = ((a.paintN || 0) + 1) % 3]; }
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const m = projMesh(cfg);
  const start = eye.clone().addScaledVector(fwd, 0.3);
  if (cfg.flat) { fwd.y = Math.max(fwd.y, -0.05) * 0.3; fwd.normalize(); start.y -= 0.6; }
  if (cfg.grav) { fwd.y += cfg.lift ?? 0.25; fwd.normalize(); }
  if (cfg.spread) spreadDir(fwd.clone(), a.yaw, cfg.spread, fwd);
  m.position.copy(start);
  scene.add(m);
  G.projectiles.push({ owner: a, cfg, pos: start, vel: fwd.clone().multiplyScalar(cfg.speed), life: cfg.life, m, trailT: 0, hit: new Set() });
}
function updateProjectiles(dt) {
  const dir = new THREE.Vector3();
  for (let i = G.projectiles.length - 1; i >= 0; i--) {
    const p = G.projectiles[i], cfg = p.cfg;
    if (cfg.grav) p.vel.y -= GRAVITY * cfg.grav * dt;
    if (cfg.homing) {
      let best = null, bd = 35;
      dir.copy(p.vel).normalize();
      for (const a of G.actors) {
        if (!isEnemy(p.owner, a) || a.st.invis > 0) continue;
        centerOf(a, tC).sub(p.pos);
        const d = tC.length();
        if (d < bd && tC.dot(dir) / d > 0.75) { bd = d; best = a; }
      }
      if (best) {
        centerOf(best, tC).sub(p.pos).normalize();
        const sp = p.vel.length();
        p.vel.addScaledVector(tC, sp * cfg.homing * dt).setLength(sp);
      }
    }
    const len = p.vel.length() * dt;
    dir.copy(p.vel).normalize();
    let hitT = rayWorld(p.pos, dir, len), hitA = null;
    if (p.owner.mob && G.def && p.pos.distanceTo(G.def.crystal.center) < 1.6) { // nightmare shots chip the crystal
      damageCrystal(cfg.dmg);
      burst(p.pos, 10, 3, [0x9a3aff, 0x222222], 0.4, 0.08);
      scene.remove(p.m);
      G.projectiles.splice(i, 1);
      continue;
    }
    if (p.owner.mob && G.def) { // ...and batter the Star Towers
      const T = towerAt(p.pos, cfg.size + 0.25);
      if (T) {
        damage(T, cfg.dmg, p.owner, cfg);
        burst(p.pos, 8, 3, [cfg.color, 0x222222], 0.4, 0.08);
        scene.remove(p.m);
        G.projectiles.splice(i, 1);
        continue;
      }
    }
    for (const a of G.actors) {
      if (!isEnemy(p.owner, a) || p.hit.has(a)) continue;
      const t = rayActor(p.pos, dir, a, cfg.pierce ? len : hitT, cfg.size);
      if (t === null) continue;
      if (cfg.pierce) {
        if (t < hitT) {
          p.hit.add(a);
          damage(a, cfg.dmg, p.owner, cfg, tB.copy(dir).setY(0.35).multiplyScalar(cfg.knock));
          if (cfg.knock > 8) { a.grounded = false; a.padFlight = false; }
          burst(centerOf(a, tC), 14, 5, [cfg.color, 0xffffff], 0.5, 0.1);
        }
      } else if (t < hitT) { hitT = t; hitA = a; }
    }
    p.life -= dt;
    if (hitT < len && !hitA && cfg.bounces && (p.bounced || 0) < cfg.bounces && p.life > 0) { // ricochet off walls & floors
      p.bounced = (p.bounced || 0) + 1;
      p.pos.addScaledVector(dir, Math.max(hitT - 0.05, 0));
      let flipped = false;
      for (let k = 0; k < 3; k++) {
        const comp = p.vel.getComponent(k);
        if (Math.abs(comp) < 0.01) continue;
        tC.set(0, 0, 0).setComponent(k, Math.sign(comp));
        if (rayWorld(p.pos, tC, 0.35) < 0.35) { p.vel.setComponent(k, -comp * 0.8); flipped = true; }
      }
      if (!flipped) p.vel.negate().multiplyScalar(0.7);
      p.m.position.copy(p.pos);
      burst(p.pos, 5, 2, [cfg.color, 0xffffff], 0.3, 0.06);
      play('gumball', p.pos, 0.35);
      continue;
    }
    if (hitT < len || p.life <= 0) {
      const at = p.pos.clone().addScaledVector(dir, Math.max(hitT - 0.05, 0));
      impact(p, at, hitA);
      scene.remove(p.m);
      G.projectiles.splice(i, 1);
      continue;
    }
    p.pos.addScaledVector(dir, len);
    p.m.position.copy(p.pos);
    const inner = p.m.userData.inner;
    if (inner.userData.face) p.m.lookAt(tC.copy(p.pos).add(dir));
    else { inner.rotation.y += dt * 8; inner.rotation.z += dt * 5; }
    p.trailT -= dt;
    if (p.trailT <= 0) {
      const big = cfg.size > 0.4;
      p.trailT = big ? 0.012 : 0.025;
      for (let k = 0; k < (big ? 3 : 1); k++) {
        spawnPart(tC.copy(p.pos).add(bv.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(cfg.size * 0.6)),
          bv.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(big ? 1.5 : 0.4), big ? 0.6 : 0.35, big ? 0.14 : 0.07, k % 2 ? 0xffffff : cfg.color);
      }
    }
  }
}
function impact(p, at, hitA) {
  const cfg = p.cfg, owner = p.owner;
  if (hitA && cfg.dmg) {
    damage(hitA, cfg.dmg, owner, cfg, tB.copy(p.vel).normalize().multiplyScalar((cfg.knock || 0) * 0.4));
    if (cfg.charm) charm(hitA, cfg.charm, owner);
  }
  // a direct hit is excluded from the splash only when it already took direct damage
  if (cfg.splash) explode(at, owner, cfg.splash, cfg.radius, cfg.knock, cfg.dmg ? hitA : null, cfg);
  if (cfg.vortex) makeVortex(at, owner);
  if (cfg.field) makeField(cfg.field, at, owner);
  if (cfg.blackhole) makeBlackHole(at, owner);
  if (cfg.puddle) acidPuddle(at, owner);
  if (cfg.paintPool) paintPool(at, owner, cfg.paintPool);
  if (cfg.experiment) experiment(at, owner);
  if (cfg.vial) { // Iyashi's remedy: poison for her enemies, medicine for her friends
    for (const o of G.actors) if (isEnemy(owner, o) && !o.tower && o.pos.distanceTo(at) < 4.5) poison(o, owner, 3, 3);
    healAllies(owner, at, 5, 30);
    const cl = mesh(GEO.sphere, basic(0x9affc8, { opacity: 0.3, add: true }), at.x, at.y, at.z); cl.scale.setScalar(3.5);
    temp(cl, 1, (m, f) => { m.material.opacity = 0.3 * (1 - f); m.scale.setScalar(3.5 + f * 1.5); });
  }
  if (cfg.shatter) for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2; spawnProjAt(owner, SK.glassShard, at.clone().add(tv.set(Math.cos(ang) * 0.6, 0.3, Math.sin(ang) * 0.6)), new THREE.Vector3(Math.cos(ang), 0.05, Math.sin(ang)).multiplyScalar(SK.glassShard.speed)); }
  const fx = cfg.fx;
  if (fx === 'paint') { burst(at, 18, 5, [cfg.color, cfg.color, 0xffffff], 0.5, 0.11, 0.5); return; }
  if (fx === 'dust') { burst(at, 14, 4, [0xb08a5a, 0x6a4a2a, 0xd8c8a8], 0.5, 0.1, 0.5); return; }
  if (fx === 'acid') { burst(at, 20, 5, [0xb8ff3a, 0x5a8a1a, 0xffffff], 0.5, 0.1, 0.4); play('water', at, 0.6); return; }
  if (fx === 'none') return;
  if (fx === 'darkPop') { burst(at, 8, 3, [0x9a3aff, 0x1a0028], 0.4, 0.08); return; }
  if (fx === 'stardust') { burst(at, 8, 3, [0xd8ccff, 0xffffff, 0x8a9aff], 0.4, 0.07); play('pop', at, 0.5); return; }
  if (fx === 'meteorBoom') {
    boom(at, cfg.radius, 0xb59bff, 0.4);
    burst(at, 26, 7, [0xb59bff, 0xffffff, 0x3a2a6a, 0xe8dcff], 0.7, 0.13, 0.4);
    play('boom', at, 0.6);
    return;
  }
  if (fx === 'heartBoom' || fx === 'ultHeart') {
    const big = fx === 'ultHeart';
    boom(at, cfg.radius, cfg.color, big ? 0.7 : 0.45);
    boom(at, cfg.radius * 0.5, 0xffffff, 0.3);
    burst(at, big ? 120 : 45, big ? 14 : 9, [0xff3f95, 0xff9ad0, 0xffffff, 0xffd6f0], big ? 1.2 : 0.8, big ? 0.2 : 0.14, 0.3);
    if (big) ring(at, 0xff7ac3, 1, cfg.radius, 0.7, 0);
    flashLight(at, cfg.color, big ? 400 : 200, 0.5);
    play(big ? 'bigBoom' : 'boom', at);
    play('charm', at, 0.6);
  } else if (fx === 'blackBoom') {
    boom(at, cfg.radius, 0xff5f9a, 0.45);
    burst(at, 30, 8, [0x222222, 0x444444, 0xff5f9a], 0.9, 0.18, 0.2);
    flashLight(at, 0xff5f9a, 200, 0.4);
    play('boom', at);
  } else if (fx === 'splash') {
    burst(at, 30, 7, [0x5fc8ff, 0xffffff, 0x9fe8ff], 0.6, 0.12, 0.5);
    play('water', at);
  } else if (fx === 'drip') {
    burst(at, 4, 3, [0x5fc8ff, 0xffffff], 0.3, 0.06, 0.6);
  } else if (fx === 'frost') {
    burst(at, 6, 3, [0xbff4ff, 0xffffff], 0.35, 0.06, 0.5);
  } else if (fx === 'candyPop') {
    burst(at, 12, 4, [0xff8ac0, 0x8ad8ff, 0xffd76a, 0xffffff], 0.4, 0.08, 0.4);
    play('pop', at, 0.4);
  } else if (fx === 'spark') {
    burst(at, 4, 3, [cfg.color, 0xffffff], 0.3, 0.06);
  } else if (fx === 'fireBoom') {
    boom(at, cfg.radius, 0xff8a2a, 0.35);
    burst(at, 18, 6, [0xff8a2a, 0xffd23f, 0xffffff], 0.5, 0.11, 0.3);
    play('pop', at, 0.5);
  } else if (fx === 'petalPop') {
    burst(at, 16, 5, [0xff9ac8, 0xffd0e8, 0xffffff, 0x8ad86a], 0.6, 0.09, 0.2);
    play('petal', at, 0.4);
  } else if (fx === 'dreamPop') {
    burst(at, 14, 4, [0xe8e0ff, 0x8a9aff, 0xffe08a], 0.6, 0.09, -0.2);
    play('bubble', at, 0.4);
  } else if (fx === 'slashBoom') {
    burst(at, 20, 6, [0xff2a3a, 0xffffff], 0.5, 0.12);
  } else {
    burst(at, 6, 3, cfg.color, 0.3, 0.06);
    play('pop', at, 0.6);
  }
}
function explode(at, owner, dmg, radius, knock, exclude, cfg) {
  const c = new THREE.Vector3(), d = new THREE.Vector3();
  for (const a of G.actors) {
    if (!a.alive || a === exclude || (a !== owner && a.team === owner.team)) continue;
    centerOf(a, c);
    const dist = Math.max(0, at.distanceTo(c) - a.hr - 0.05);
    if (dist >= radius) continue;
    d.copy(c).sub(at);
    const dl = d.length() || 0.001;
    d.divideScalar(dl);
    if (rayWorld(at, d, dl) < dl - 0.3) continue;
    const f = 1 - dist / radius, self = a === owner;
    if (knock && knockMul(a) > 0) {
      a.vel.addScaledVector(d, knock * f * (self ? 1.15 : 0.8) * knockMul(a));
      a.vel.y += knock * f * 0.25 * knockMul(a);
      if (knock > 5) { a.grounded = false; a.padFlight = false; }
    }
    damage(a, dmg * f * (self ? 0.5 : 1), owner, cfg);
    if (cfg.charm && !self) charm(a, cfg.charm, owner);
  }
}
function charm(t, dur, by) {
  if (!t.alive || t === by || t.st.parry > 0 || t.st.blinkInv > 0 || t.st.transforming > 0 || t.st.form > 0) return;
  if (isAkane(t.char)) dur *= 0.5; // Unshakeable
  if (t.st.charm <= 0) playAt('charm', t, 0.7);
  t.st.charm = Math.max(t.st.charm, dur);
  t.st.charmBy = by;
  t.st.dash = 0;
}

const PARRY_SRC = { verb: 'parried' };
function damage(t, amt, attacker, src, push, env) {
  if (!t.alive || G.over || amt <= 0 || t.invulnWard) return 0;
  const S = t.st;
  if (S.transforming > 0) return 0;
  if (t.cocoon) { // the Queen's Dark Cocoon shrugs everything off
    if (Math.random() < 0.3) burst(centerOf(t, tC).add(tv.set(rand(-1, 1), rand(0, 2), rand(-1, 1))), 4, 3, [0x9a3aff, 0x111111], 0.3, 0.08);
    return 0;
  }
  if (t.vuln > 0) amt *= 1.5;
  if (t.ally) amt *= 0.45; // Hikari is a legend: hard to bring down
  if (t.tower && attacker && attacker.rival) return 0; // rivals hunt girls, not buildings
  if (attacker && attacker !== t) {
    if (t.protect > 0 || S.blinkInv > 0) return 0;
    if (S.parry > 0) {
      if (attacker.alive && attacker.st.parry <= 0) damage(attacker, amt * 0.6, t, PARRY_SRC);
      burst(centerOf(t, tC), 10, 5, [0xff3a3a, 0xffffff, 0xffd76a], 0.3, 0.07);
      playAt('clang', t, 0.8);
      return 0;
    }
    if (t.char.id === 'cat' && src && src.speed && Math.random() < 0.2) { // Feline Grace
      burst(centerOf(t, tC), 8, 4, [0xffa040, 0xffffff], 0.3, 0.06);
      return 0;
    }
    amt = passiveIn(t, attacker, amt, src);
    if (amt <= 0) return 0;
    p3In(t, attacker);
    if (t.mob && t.mob.shield && attacker.pos && t.st.frozen <= 0) { // the Shadow Knight's shield blocks hits from the front
      const fx = -Math.sin(t.yaw), fz = -Math.cos(t.yaw), dx = attacker.pos.x - t.pos.x, dz = attacker.pos.z - t.pos.z, l = Math.hypot(dx, dz) || 1;
      if ((fx * dx + fz * dz) / l > 0.35) { amt *= 0.3; if (Math.random() < 0.4) { burst(centerOf(t, tC), 5, 3, [0xc8c8d8, 0xffffff], 0.2, 0.05); play('clang', t.pos, 0.3); } }
    }
    if (t.mob && t.mob.stalker) t.revealT = G.time + 2;
    if (attacker.st.form > 0) amt *= 1.5;
    if (attacker.st.valor > 0) amt *= attacker.st.valorMul; // Kanon's Song of Courage
    if (attacker.rival) amt *= attacker.dmgMul * (attacker.st.empower > 0 ? 1.2 : 1);
    if (G.def && !isFoe(attacker)) amt *= attacker.tower ? modVal('towers') : modVal('power') * cmdrBoost(attacker);
    if (attacker.commander) amt *= 0.35; // she's a leader, not a fighter
    if (G.def) amt = defBonus(attacker, t, amt, src);
    if (t.cmdMarkT > G.time) amt *= 1.2; // marked by the Commander
    if (S.iron > 0) amt *= 0.45; // Iron Body
    if ((attacker.hunter || attacker.huntPerk) && t.rival) amt *= 1.4; // hunters know exactly where a hunter is weakest
    if (t.char.id === 'thorn' && src && src.kind === 'melee' && attacker.alive) damage(attacker, amt * 0.2, t, SK.thorn); // Bramble Skin
    amt = p3Out(attacker, t, passiveOut2(attacker, t, passiveOut(attacker, t, amt, src), src), src);
    if (attacker.auraT > G.time) amt *= 0.85; // weakened inside a rival's darkness
    if (S.sleep > 0 && S.sleepGrace <= 0) S.sleep = 0; // a hit wakes you up
  }
  if (S.bubble > 0) { amt *= 0.25; if (push) push.multiplyScalar(0.3); }
  if (S.form > 0) amt *= 0.75;
  const girl = G.def && !isFoe(t) && !t.tower;
  if (girl) {
    amt *= modVal('guard') * (t.isPlayer || t.guard ? 1 : 0.7); // magical girls are tough
    amt = Math.min(amt, maxHp(t) * (t.isPlayer ? 0.4 : 0.2)); // nothing one-shots a magical girl
    if (t.health - amt < maxHp(t) * 0.25 && G.time - (t.instinctT ?? -99) > (t.guard ? 30 : 15)) lastStand(t);
  }
  if (push) t.vel.addScaledVector(push, knockMul(t));
  const dealt = amt;
  if (S.shield > 0) { // wards soak damage before anything else
    const ab = Math.min(S.shield, amt);
    S.shield -= ab;
    amt -= ab;
    if (Math.random() < 0.5) burst(centerOf(t, tC), 5, 3, [isFoe(t) ? 0xb070ff : 0xffd76a, 0xffffff], 0.3, 0.06);
  }
  const save = Math.min(t.armor, Math.ceil(amt * 0.66));
  t.armor -= save;
  t.health -= amt - save;
  if (attacker && attacker !== t) {
    t.lastAttacker = attacker; t.lastAttackT = G.time;
    if (G.time > (attacker.ultLock || 0)) attacker.ult = Math.min(100, attacker.ult + dealt * 0.3 * (G.def && !isFoe(attacker) ? modVal('ult') : 1)); // an ultimate can't recharge itself
    if (G.def && G.def.mods.steal && !isFoe(attacker) && !attacker.tower && attacker.alive) attacker.health = Math.min(maxHp(attacker), attacker.health + dealt * G.def.mods.steal);
    passiveAfter(attacker, t, dealt, src);
  }
  t.lastHurtT = G.time;
  t.ult = Math.min(100, t.ult + amt * 0.15);
  if (t.isPlayer) {
    HUD.hurt = Math.min(1, HUD.hurt + amt / 45);
    play('hurt', null, 0.8);
  } else {
    t.flash = 1;
    if (attacker && attacker !== t && t.ai) botOnHurt(t, attacker);
  }
  if (attacker && attacker.isPlayer && t !== attacker) {
    HUD.hit = 0.15; play('hit');
    dmgNumber(t, dealt, dealt >= 40 ? 0xffd76a : attacker.color);
    if (dealt >= 6) hitSpark(centerOf(t, new THREE.Vector3()).add(tv.set(rand(-0.3, 0.3), rand(-0.2, 0.4), rand(-0.3, 0.3))), dealt >= 40 ? 0xffd76a : attacker.color, dealt >= 40 ? 1.6 : 0.9);
  }
  if (t.health <= 0 && t.leaderPhase === 1) { leaderAscend(t); return dealt; }
  if (t.health <= 0) killActor(t, attacker, src ? src.verb : null, env);
  return dealt;
}

/* ---------------- passives ---------------- */
// how much knockback moves someone: the Queen and totems are immovable, brutes and elites are hard to shove
const knockMul = (a) => a.mob && a.mob.construct ? 0 : a.char && a.char.id === 'paladin' ? 0.25 : a.rival ? 0.4 : a.char && a.char.id === 'android' ? 0.5 : !a.mob ? 1 : (a.mob.boss || a.mob.totem || a.mob.mini ? 0 : a.mob.charge ? 0.4 : 1) * (a.elite ? 0.6 : 1);
const maxHp = (a) => a.char.hp + (a.st.form > 0 ? 150 : 0);
function healActor(a, n) {
  if (!a.alive || n <= 0) return;
  if (a.rival) n *= 0.3; // rivals barely heal: you can always grind them down
  if (a.char.id === 'nurse' && !a.rival && a.health + n > maxHp(a)) giveWard(a, a.health + n - maxHp(a), 6, 30); // Overheal
  a.health = Math.max(a.health, Math.min(maxHp(a), a.health + n));
}
function lastStand(t) { // self-preservation: a burst of magic that shoves everything away and buys a moment
  t.instinctT = G.time;
  giveWard(t, Math.round(maxHp(t) * 0.35), 3);
  t.st.blinkInv = Math.max(t.st.blinkInv, 0.5);
  for (const o of G.actors) {
    if (!isEnemy(t, o) || o.pos.distanceTo(t.pos) > 5 || (o.mob && (o.mob.boss || o.mob.totem))) continue;
    o.vel.add(tB.copy(o.pos).sub(t.pos).setY(0).normalize().multiplyScalar(12).setY(5)); o.grounded = false;
  }
  ring(t.pos, t.color, 0.4, 5, 0.5); burst(centerOf(t, tC), 40, 7, [t.color, 0xffffff, 0xffd76a], 0.6, 0.12);
  playAt('parry', t, 0.6);
  if (t.ai) { t.ai.retreat = true; t.ai.path = null; }
  if (t.isPlayer) centerMsg('✦ Last Stand! ✦', 1.2, 'Your magic flares to protect you: get to safety!');
}
function giveWard(a, n, dur, cap = Infinity) {
  a.st.shield = Math.max(a.st.shield, Math.min(cap, a.st.shield + n));
  a.st.shieldT = Math.max(a.st.shieldT, dur);
}
function passiveOut(A, t, amt, src) {
  const id = A.char.id;
  if (id === 'love' && t.st.charm > 0) return amt * 1.4;
  if (id === 'guns' && t.health < t.char.hp * 0.35) return amt * 1.35;
  if (id === 'idol' && t === A.crescT && G.time - A.crescLast < 2.5) return amt * (1 + 0.06 * A.crescN);
  if (id === 'dream' && t.st.sleep > 0) return amt * 1.5;
  if (id === 'brawler') return amt * (1 + 0.05 * (A.powerN || 0));
  if (id === 'tarot' && (A.st.wheel > 0 || Math.random() < 0.15)) { // Lady Luck: a critical
    burst(centerOf(t, tC).setY(t.pos.y + t.hh + 0.3), 10, 4, [0xffd76a, 0xffffff, 0x40d0c0], 0.4, 0.09);
    return amt * 2;
  }
  return amt;
}
function passiveAfter(A, t, dealt, src) {
  const id = A.char.id, main = src === A.char.main;
  passiveAfter2(A, t, dealt, src);
  p3After(A, t, dealt, src);
  if (id === 'sword' || id === 'chainblade') {
    healActor(A, dealt * 0.2);
    if (main) giveWard(A, 10, 4, 70);
  } else if (id === 'water' && main) t.st.soak = 1.5;
  else if (id === 'lightning' && main && ++A.staticN % 4 === 0 && t.alive) {
    const c = centerOf(t, new THREE.Vector3());
    bolt(tC.copy(c).add(bv.set(rand(-1, 1), 3, rand(-1, 1))), c, 0xffe14d, 0.08, 0.25, 6, 0.4);
    burst(c, 10, 4, [0xffe14d, 0xffffff], 0.3, 0.07);
    damage(t, 20, A, SK.static);
  } else if (id === 'summon' && main) { A.focus = t; A.focusT = G.time + 4; }
  else if (id === 'fire' && src !== SK.burn) applyBurn(t, A, 3);
  else if (id === 'ice' && main) addChill(t);
  else if (id === 'cat' && main && A.st.frenzy > 0) healActor(A, 6);
  else if (id === 'brawler' && (main || src === SK.comet)) {
    powerUp(A, src === SK.comet ? 2 : 1);
    if (main) { burst(centerOf(t, tC), 8, 4, [0xffd23a, 0xff5a3a, 0xffffff], 0.25, 0.07); }
    if (main && A.st.limit > 0) { // each punch throws a shockwave down the line
      const fwd = dirFrom(A.yaw, 0, new THREE.Vector3());
      const at = centerOf(t, new THREE.Vector3()).addScaledVector(fwd, 1.5);
      for (const o of G.actors) if (o !== t && isEnemy(A, o) && centerOf(o, tA).distanceTo(at) < 3.2 + o.hr) damage(o, 14, A, SK.shockwave, tB.copy(fwd).multiplyScalar(6).setY(2));
      if (t.alive) damage(t, 8, A, SK.shockwave);
      ring(t.pos, 0xff5a3a, 0.3, 3.2, 0.3);
    }
  }
  else if (id === 'vamp') { A.health = Math.min(maxHp(A), A.health + dealt * 0.3); if (main && Math.random() < 0.3) beam(centerOf(t, tA), centerOf(A, tD), 0xff2a4a, 0.03, 0.25); }
  else if (id === 'puppet' && main && t.alive && !t.mob && Math.random() < 0.06) charm(t, 0.8, A);
  else if (id === 'dream' && (src === SK.sheep || (main && t.alive))) {
    if (src === SK.sheep) sleep(t, 2);
    else {
      t.drowsy = G.time - (t.drowsyT || -99) < 3 ? (t.drowsy || 0) + 1 : 1;
      t.drowsyT = G.time;
      if (t.drowsy >= 3) { t.drowsy = 0; sleep(t, 1.6); }
    }
  }
  else if (id === 'idol' && main) {
    A.crescN = t === A.crescT && G.time - A.crescLast < 2.5 ? Math.min(6, A.crescN + 1) : 0;
    A.crescT = t; A.crescLast = G.time;
  }
}
function onKill(killer, victim) {
  if (killer && killer.char && victim) { onKill2(killer, victim); p3Kill(killer, victim); }
  if (killer && killer.char && killer.char.id === 'sweets' && victim) dropCandy(victim.pos, killer);
  if (killer && killer.char && killer.char.id === 'love' && killer.alive) {
    healActor(killer, 25);
    burst(centerOf(killer, tC), 12, 3, [0xff7ac3, 0xffffff], 0.5, 0.08);
  }
}

function killActor(v, killer, verb, env) {
  if (!v.alive || G.over) return;
  if (v.tower) { towerDown(v); return; }
  if (v.leaderPhase === 1) { v.pos.copy(gatePos()); v.vel.set(0, 0, 0); leaderAscend(v); return; } // even the void can't stop her
  v.alive = false;
  if (v.mob) { mobDeath(v, killer); return; }
  if (v.rival) { rivalDeath(v, killer, env); return; }
  v.deaths++;
  v.respawnT = v.isPlayer ? (G.def ? 6 : 3) : 2.5;
  const fallen = G.def && !v.isPlayer; // in the final defence, a fallen girl is gone for good
  if ((!killer || killer === v) && env && v.lastAttacker && G.time - v.lastAttackT < 4 && v.lastAttacker !== v) {
    killer = v.lastAttacker;
    verb = env === 'void' ? 'knocked {v} into the void' : env === 'dark' ? 'dragged {v} into the darkness' : 'shoved {v} into the barrier';
  }
  if (killer && killer !== v) {
    killer.frags++;
    killer.ult = Math.min(100, killer.ult + 15);
    onKill(killer, v);
    const vb = (verb || 'defeated').includes('{v}') ? verb : `${verb || 'defeated'} {v}`;
    feed(`${nameTag(killer)} ${vb.replace('{v}', nameTag(v))}`);
    if (killer.isPlayer) {
      play('kill');
      centerMsg(`✦ You ${vb.replace('{v}', v.name)}! ✦`, 1.6);
    }
    say(killer, 'kill');
  } else {
    v.frags--;
    const how = env === 'void' ? 'fell into the void' : env === 'zone' ? 'was swallowed by the barrier' : env === 'dark' ? 'was swallowed by the darkness' : 'took themself out';
    feed(`${nameTag(v)} ${how}`);
  }
  say(v, 'death', 700);
  v.killer = killer && killer !== v ? killer : null;
  const c = new THREE.Vector3(v.pos.x, v.pos.y + 1, v.pos.z);
  for (let i = 0; i < 26; i++) {
    tv.set(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)).multiplyScalar(rand(3, 7));
    spawnPart(c, tv, rand(1.2, 2.2), rand(0.1, 0.2), pick([v.color, 0xffffff, v.char.accent, 0xffd76a]), 1, true);
  }
  burst(c, 30, 6, 'rainbow', 0.7, 0.1);
  boom(c, 1.6, v.color, 0.35);
  play('death', v.pos);
  v.st = newStatus();
  if (v.mesh) v.mesh.group.visible = false;
  if (G.mode === 'royale') {
    v.lives--;
    if (v.lives <= 0) {
      v.eliminated = true;
      v.placement = G.actors.filter((a) => !a.eliminated).length + 1;
      feed(`${nameTag(v)} has been eliminated!`);
    }
  }
  if (fallen) {
    v.eliminated = true;
    v.remove = !!(v.ally || v.guard);
    if (v.ally) G.def.dawnFallen = true;
    if (v.hunter) v.hunterDead = true;
    const msg = v.guard ? `${nameTag(v)} has fallen defending the shrine...` : `<b style="color:#ff9ad0">💔 ${nameTag(v)} has fallen... she won't be coming back.</b>`;
    setTimeout(() => feed(msg), 600);
    if (!v.guard) {
      centerMsg(`💔 ${v.name} has fallen 💔`, 2.6, v.ally ? 'The First Magical Girl is gone... it\'s all up to you now!' : 'Protect the others: they can\'t come back!');
      for (const o of G.actors) if (!isFoe(o) && o.alive && !o.guard && o !== v && Math.random() < 0.5) { setTimeout(() => { if (o.alive) chatLine(`<b style="color:${hex(o.color)}">${o.char.icon} ${o.name}:</b> <i>"${pick(GRIEF_LINES).replace('{v}', v.name.split(' ')[0])}"</i>`); }, 1500 + rand(0, 2500)); break; }
    }
    recountGirls();
  }
  if (v.isPlayer) $('deathScreen').classList.remove('hidden');
  checkWin();
}
const GRIEF_LINES = ['{v}! No...! I\'ll fight for both of us!', 'Rest now, {v}... we\'ll hold the line.', 'Th-they got {v}! Everyone, stay close together!', 'I won\'t let your light go out for nothing, {v}!', '{v}... I\'m so sorry...'];

function mobDeath(v, killer) {
  if (!killer && v.lastAttacker && G.time - v.lastAttackT < 4) killer = v.lastAttacker;
  if (v.mob.construct) constructDeath(v, killer);
  const boss = v.mob.boss, mini = v.mob.mini;
  if (G.def) earn((v.mob.totem ? 12 : mini ? 25 : boss ? 0 : v.char.id === 'gloom' ? 1 : 2 + (v.elite ? 3 : 0)) * (mini || v.elite ? modVal('bounty') : 1), centerOf(v, new THREE.Vector3()));
  if (killer && !killer.mob) {
    killer.frags++;
    killer.ult = Math.min(100, killer.ult + 3);
    onKill(killer, v);
  }
  const c = centerOf(v, new THREE.Vector3());
  burst(c, boss ? 160 : 22, boss ? 14 : 5, [v.mob.color, 0x111111, v.mob.eye, 0xffffff], boss ? 1.5 : 0.6, boss ? 0.25 : 0.12, 0.5);
  boom(c, v.hr * 2, v.mob.eye, 0.3);
  play('pop', v.pos, 0.8);
  if (boss) {
    feed(`${killer && !killer.mob ? nameTag(killer) : 'Someone'} defeated <b style="color:#ff2a6a">The Nightmare Queen</b>!`);
    centerMsg('The Nightmare Queen has fallen!', 2.5);
    play('bigBoom', v.pos);
    if (killer && !killer.mob) say(killer, 'kill');
  } else if (mini) {
    feed(`${killer && !killer.mob ? nameTag(killer) : 'The girls'} defeated the miniboss <b style="color:#ff6a9a">${v.name}</b>!`);
    G.def.crystal.hp = Math.min(G.def.crystal.max, G.def.crystal.hp + 150);
    const ruin = G.def.towers.find((T) => !T.alive);
    if (ruin) reviveTower(ruin, 0.6);
    centerMsg(`✦ ${v.name} defeated! ✦`, 2.5, ruin ? 'The crystal recovers and a Star Tower is restored!' : 'The crystal recovers a little.');
    burst(c, 90, 10, [v.mob.color, 0xffd76a, v.mob.eye, 0xffffff], 1.2, 0.2, 0.4);
    play('bigBoom', v.pos, 0.7);
    if (killer && !killer.mob) say(killer, 'kill');
  } else if (killer && !killer.mob && Math.random() < 0.12 && G.time - (G.lastQuoteT || -99) > 4) {
    G.lastQuoteT = G.time;
    say(killer, 'kill');
  }
  v.mesh.group.visible = false;
  v.remove = true;
}

function checkWin() {
  if (G.over || G.mode === 'defense') return;
  if (G.mode === 'dm') {
    const top = G.actors.find((a) => a.frags >= FRAG_LIMIT);
    if (top) endMatch(top);
  } else {
    const left = G.actors.filter((a) => !a.eliminated);
    if (G.player.eliminated) endMatch(left.length === 1 ? left[0] : null);
    else if (left.length <= 1) { G.player.placement = 1; endMatch(G.player); }
  }
}

/* ---------------- skills ---------------- */
const SK = {
  heartbreaker: { dmg: 50, splash: 45, radius: 4.2, knock: 9, speed: 26, size: 0.42, life: 4, vis: 'bigHeart', color: 0xff4f9a, charm: 1.3, verb: 'heartbroke', fx: 'heartBoom' },
  infatuation: { dmg: 0, splash: 85, radius: 9, knock: 6, speed: 22, size: 0.9, life: 5, vis: 'giantHeart', color: 0xff3f8a, charm: 3, verb: 'infatuated', fx: 'ultHeart' },
  riptide: { dmg: 60, knock: 17, speed: 30, size: 1.9, life: 0.8, vis: 'wave', color: 0x5fc8ff, pierce: true, flat: true, verb: 'swept away', fx: 'splash' },
  maelstrom: { dmg: 25, splash: 30, radius: 3.5, knock: 0, speed: 28, size: 0.5, life: 3, vis: 'orb', color: 0x3fa8ff, vortex: true, verb: 'drowned', fx: 'splash' },
  grenade: { dmg: 0, splash: 85, radius: 4.3, knock: 11, speed: 22, size: 0.22, life: 2.5, vis: 'grenade', color: 0x222222, grav: 1, verb: 'blew up', fx: 'blackBoom' },
  bloodMoon: { dmg: 130, knock: 10, speed: 38, size: 2.2, life: 1.4, vis: 'crescent', color: 0xff2a3a, pierce: true, verb: 'bisected', fx: 'slashBoom' },
  chain: { verb: 'chain-zapped' },
  thunder: { verb: 'smote' },
  deadeye: { verb: 'executed' },
  dash: { verb: 'dashed through' },
  vortex: { verb: 'drowned' },
  meteor: { dmg: 15, splash: 32, radius: 3.2, knock: 6, speed: 40, size: 0.45, life: 3, vis: 'meteor', color: 0xd8ccff, verb: 'meteor-struck', fx: 'meteorBoom' },
  blackHole: { dmg: 0, speed: 24, size: 0.45, life: 3, vis: 'hole', color: 0x8a6aff, blackhole: true, verb: 'Big Banged', fx: 'none' },
  supernova: { verb: 'Big Banged' },
  static: { verb: 'static-shocked' },
  burn: { verb: 'burned' },
  fireball: { dmg: 30, splash: 40, radius: 4, knock: 6, speed: 32, size: 0.55, life: 3, vis: 'fire', color: 0xff5a1a, field: 'fire', verb: 'fireballed', fx: 'fireBoom' },
  blazeJet: { verb: 'scorched' },
  solar: { verb: 'solar-flared' },
  zero: { verb: 'froze' },
  bass: { verb: 'bass-dropped' },
  beat: { verb: 'rocked' },
  caramelGlob: { dmg: 10, speed: 26, size: 0.35, life: 3, grav: 1, lift: 0.2, vis: 'caramel', color: 0xd8883a, field: 'caramel', verb: 'caramelized', fx: 'candyPop' },
  caramel: { verb: 'caramelized' },
  cake: { verb: 'flattened' },
  tornado: { verb: 'swept up' },
  hurricane: { verb: 'shredded' },
  famShot: { dmg: 5, speed: 42, size: 0.13, life: 1.4, vis: 'petal', color: 0xb8ffd8, homing: 0.7, verb: 'pecked', fx: 'spark' },
  phoenixFire: { dmg: 20, splash: 22, radius: 2.8, knock: 3, speed: 34, size: 0.32, life: 2.2, vis: 'fire', color: 0xff8a2a, verb: 'scorched', fx: 'fireBoom' },
};
const SKILL_FN = {
  love: {
    off(a) { shoot(a, SK.heartbreaker); playAt('heartbreak', a); },
    def(a) { a.st.heal = 2.5; a.st.healRate = 24; playAt('heal', a); ring(a.pos, 0xff7ac3, 0.3, 2.5, 0.6); },
    ult(a) { shoot(a, SK.infatuation); },
  },
  water: {
    off(a) { shoot(a, SK.riptide); playAt('wave', a); },
    def(a) { a.st.bubble = 3.5; a.st.heal = 3.5; a.st.healRate = 30 / 3.5; playAt('bubble', a); },
    ult(a) { shoot(a, SK.maelstrom); },
  },
  lightning: {
    off(a) { chainLightning(a); },
    def(a) { flashStep(a); },
    ult(a) { a.st.thunder = 6; a.st.thunderTick = 0; a.st.speed = 6; playAt('thunder', a); },
  },
  guns: {
    off(a) { shoot(a, SK.grenade); playAt('grenade', a); },
    def(a) {
      a.st.invis = 4; a.st.speed = 4;
      const c = centerOf(a, new THREE.Vector3());
      burst(c, 60, 4, [0x333333, 0x555555, 0x777777, 0xff5f9a], 1.4, 0.35, -0.05);
      playAt('smoke', a);
    },
    ult(a) { a.st.deadeye = 0.8; playAt('deadeye', a); },
  },
  sword: {
    off(a) {
      a.st.dash = 0.22;
      a.st.dashDir.set(-Math.sin(a.yaw), 0, -Math.cos(a.yaw));
      a.st.dashHit = new Set();
      giveWard(a, 50, 4, 120);
      playAt('dash', a);
    },
    def(a) { a.st.parry = 1.4; giveWard(a, 40, 5.4, 120); playAt('parry', a); },
    ult(a) { shoot(a, SK.bloodMoon); playAt('moon', a); },
  },
  cosmic: {
    off(a) { meteorShower(a); },
    def(a) { astralRewind(a); },
    ult(a) { shoot(a, SK.blackHole); playAt('vortex', a, 0.6); },
  },
  summon: {
    off(a) {
      const n = familiarsOf(a).length;
      for (let k = 0; k < Math.min(2, FAM_CAP - n); k++) summonFamiliar(a);
      for (const f of familiarsOf(a)) f.life = Math.max(f.life, FAM_LIFE);
      playAt('flock', a);
    },
    def(a) {
      const fams = familiarsOf(a);
      giveWard(a, 20 + 20 * fams.length, 4);
      a.st.guard = 4;
      ring(a.pos, 0x5fe0a0, 0.3, 2.5, 0.6);
      playAt('bubble', a);
    },
    ult(a) {
      summonFamiliar(a, true);
      for (let k = familiarsOf(a).length; k < FAM_MAX; k++) summonFamiliar(a);
      playAt('phoenix', a);
    },
  },
  fire: {
    off(a) { shoot(a, SK.fireball); playAt('flame', a, 1.4); },
    def(a) {
      const at = a.pos.clone().setY(a.pos.y + 0.4);
      explode(at, a, 25, 3.5, 7, a, SK.blazeJet);
      boom(at, 3.5, 0xff7a2a, 0.35);
      burst(at, 40, 7, [0xff5a1a, 0xffb03a, 0xffffff], 0.6, 0.12);
      const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
      a.vel.set(fx * 10, 13, fz * 10);
      a.grounded = false; a.padFlight = false;
      a.st.blinkInv = 0.25;
      playAt('boom', a, 0.7);
    },
    ult(a) {
      const c = centerOf(a, new THREE.Vector3());
      explode(c, a, 70, 14, 12, a, SK.solar);
      boom(c, 14, 0xffb03a, 0.7); boom(c, 8, 0xffffff, 0.4);
      burst(c, 140, 16, [0xff5a1a, 0xffb03a, 0xffe060, 0xffffff], 1.2, 0.2, 0.1);
      ring(a.pos, 0xff7a2a, 1, 15, 0.8);
      flashLight(c, 0xff8a2a, 500, 0.7);
      healActor(a, 40);
      playAt('bigBoom', a);
    },
  },
  ice: {
    off(a) { raiseIceWall(a); },
    def(a) { a.st.skate = 3.5; a.st.chill = 0; a.st.sticky = 0; playAt('ice', a, 1.3); ring(a.pos, 0xbff4ff, 0.3, 2.5, 0.5); },
    ult(a) {
      let n = 0;
      for (const o of G.actors) {
        if (!isEnemy(a, o) || o.pos.distanceTo(a.pos) > 18) continue;
        damage(o, 40, a, SK.zero);
        freeze(o, 2.5);
        n++;
      }
      ring(a.pos, 0xbff4ff, 1, 18, 1);
      ring(a.pos, 0xffffff, 0.5, 14, 0.8, 1);
      burst(centerOf(a, tC), 120, 14, [0xbff4ff, 0xffffff, 0x7fd8ff], 1.2, 0.16, 0.1);
      flashLight(centerOf(a, tC), 0x9fe0ff, 400, 0.6);
      playAt('freeze', a, 1.5);
    },
  },
  idol: {
    off(a) {
      a.song = a.song === 'heal' ? 'valor' : 'heal';
      a.beatT = 0;
      if (a.isPlayer) centerMsg(a.song === 'heal' ? '♪ Song of Healing ♪' : '♪ Song of Courage ♪', 1);
      playAt('note', a, 1.2);
    },
    def(a) {
      const c = centerOf(a, new THREE.Vector3());
      explode(c, a, 35, 7, 16, a, SK.bass);
      ring(a.pos, 0xff70e0, 0.5, 8, 0.5); ring(a.pos, 0x5ad0ff, 0.5, 6, 0.4, 1);
      burst(c, 50, 9, [0xff70e0, 0x5ad0ff, 0xffffff], 0.6, 0.12);
      playAt('bass', a);
    },
    ult(a) { a.st.concert = 8; a.beatT = 0; playAt('concert', a); },
  },
  sweets: {
    off(a) { shoot(a, SK.caramelGlob); playAt('gumball', a, 1.3); },
    def(a) { a.st.heal = 2; a.st.healRate = 17.5; a.st.speed = 4; burst(centerOf(a, tC), 20, 3, [0xff5f9a, 0x8ad8ff, 0xffd76a], 0.5, 0.08); playAt('pickup', a); },
    ult(a) {
      const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
      const at = eye.addScaledVector(fwd, Math.min(trace(eye.clone(), fwd, 60, a, false).t, 60));
      telegraph(at, 5, 1.1, 95, a, { color: 0xff8ac0, cake: true, src: SK.cake });
      for (let k = 0; k < 4; k++) {
        const ang = k * 1.57 + rand(-0.4, 0.4);
        telegraph(at.clone().add(tv.set(Math.cos(ang) * 6, 0, Math.sin(ang) * 6)), 3.2, 1.3 + k * 0.2, 55, a, { color: 0xffd0e8, cake: true, src: SK.cake });
      }
      playAt('ult', a);
    },
  },
  wind: {
    off(a) {
      const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
      makeField('tornado', a.pos.clone().add(tv.set(fx * 2, 0, fz * 2)), a, new THREE.Vector3(fx * 10, 0, fz * 10));
      playAt('wind', a, 1.6);
    },
    def(a) {
      let dx = a.lastWish.x, dz = a.lastWish.z;
      if (Math.hypot(dx, dz) < 0.1) { dx = -Math.sin(a.yaw); dz = -Math.cos(a.yaw); }
      const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      a.vel.x = dx * 22; a.vel.z = dz * 22; a.vel.y = Math.max(a.vel.y, 4);
      a.grounded = false; a.padFlight = false;
      a.airJumps = 1;
      burst(centerOf(a, tC), 24, 5, [0xffffff, 0xd8ffb0], 0.4, 0.08);
      playAt('wind', a);
    },
    ult(a) { a.st.hurricane = 6; a.airJumps = 1; playAt('wind', a, 2); },
  },
  flower: {
    off(a) {
      const at = aimPoint(a, 40);
      for (const o of G.actors) {
        if (!isEnemy(a, o) || flatDist(o.pos, at) > 3.5 + o.hr || Math.abs(o.pos.y - at.y) > 3) continue;
        damage(o, 25, a, SK.thorn);
        root(o, 2.5);
      }
      thornBurst(at, 3.5);
      playAt('petal', a, 1.4);
    },
    def(a) { makeField('garden', a.pos.clone(), a); playAt('heal', a, 0.8); },
    ult(a) {
      for (const o of G.actors) {
        if (!o.alive) continue;
        const d = o.pos.distanceTo(a.pos);
        if (!isEnemy(a, o) && d < 20) { healActor(o, 60); burst(centerOf(o, tC), 10, 3, [0xff9ac8, 0x8ad86a], 0.5, 0.08); }
        else if (isEnemy(a, o) && d < 14) { damage(o, 45, a, SK.thorn); root(o, 3); thornBurst(o.pos, 1.5); }
      }
      for (let k = 0; k < 12; k++) { // a ring of giant petals unfurling
        const ang = (k / 12) * Math.PI * 2, pet = mesh(GEO.heart, basic(k % 2 ? 0xff9ac8 : 0xffd0e8, { opacity: 0.8, add: true, side: THREE.DoubleSide }), a.pos.x, a.pos.y + 0.3, a.pos.z);
        pet.rotation.set(-Math.PI / 2, 0, ang);
        temp(pet, 1.6, (m, f) => { m.scale.setScalar(1 + f * 11); m.position.set(a.pos.x + Math.cos(ang) * f * 8, a.pos.y + 0.3 + f * 2, a.pos.z + Math.sin(ang) * f * 8); m.material.opacity = 0.8 * (1 - f); });
      }
      ring(a.pos, 0x8ad86a, 1, 20, 1); ring(a.pos, 0xff9ac8, 0.5, 14, 0.8, 1);
      burst(centerOf(a, tC), 140, 14, [0xff9ac8, 0xffd0e8, 0x8ad86a, 0xffffff], 1.3, 0.16);
      flashLight(centerOf(a, tC), 0xff9ac8, 400, 0.6);
      playAt('heal', a, 1.4);
    },
  },
  moon: {
    off(a) {
      const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
      a.vel.set(fx * 7, 15, fz * 7);
      a.grounded = false; a.padFlight = false;
      a.st.pound = 3; a.poundMin = 0.3;
      burst(tC.set(a.pos.x, a.pos.y + 0.2, a.pos.z), 20, 4, [0xfff0b0, 0xffffff], 0.4, 0.08);
      playAt('jump', a, 1.4);
    },
    def(a) {
      const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
      let dx = a.lastWish.x, dz = a.lastWish.z;
      if (Math.hypot(dx, dz) < 0.1) { dx = fx; dz = fz; }
      const l = Math.hypot(dx, dz);
      a.vel.set(dx / l * 15, 12, dz / l * 15);
      a.grounded = false; a.padFlight = false;
      a.st.speed = 2;
      ring(a.pos, 0xfff0b0, 0.3, 3, 0.4);
      playAt('jump', a, 1.6);
    },
    ult(a) {
      const at = aimPoint(a, 70);
      telegraph(at, 7, 1.6, 120, a, { color: 0xfff0a0, src: SK.fullMoon });
      const moonM = mesh(new THREE.SphereGeometry(4, 28, 20), new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe08a, emissiveIntensity: 0.7, roughness: 0.9 }), at.x, at.y + 45, at.z);
      for (let k = 0; k < 6; k++) moonM.add(mesh(new THREE.CircleGeometry(rand(0.4, 1), 16), basic(0xe8d8a8), 0, 0, 0).translateOnAxis(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), 4.01));
      temp(moonM, 1.6, (m, f) => { m.position.y = at.y + 45 * (1 - f * f) + 2; m.rotation.x = f * 2; if (f > 0.97) { boom(at, 9, 0xfff0a0, 0.6); burst(at, 120, 16, [0xfff0b0, 0xffffff, 0xffd76a], 1.2, 0.2, 0.3); flashLight(at, 0xfff0a0, 500, 0.6); } });
      playAt('moon', a, 1.5);
    },
  },
  tarot: {
    off(a) {
      const card = pick(['sun', 'tower', 'star', 'moon', 'lovers']);
      const names = { sun: 'The Sun', tower: 'The Tower', star: 'The Star', moon: 'The Moon', lovers: 'The Lovers' };
      if (a.isPlayer) centerMsg(`🂠 ${names[card]}! 🂠`, 1.4);
      burst(centerOf(a, tC).setY(a.pos.y + 2.4), 20, 4, [0xffd76a, 0x40d0c0, 0xffffff], 0.6, 0.08);
      if (card === 'sun') { healActor(a, 40); a.st.valor = 6; a.st.valorMul = 1.25; flashLight(centerOf(a, tC), 0xffd76a, 200, 0.4); playAt('heal', a); }
      else if (card === 'tower') {
        const at = aimPoint(a, 50);
        explode(at.clone().setY(at.y + 0.5), a, 60, 5, 10, null, SK.tower);
        boom(at, 5, 0xffd76a, 0.45); bolt(tC.copy(at).setY(at.y + 25), at, 0xffd76a, 0.25, 0.4, 8, 1); burst(at, 60, 10, [0xffd76a, 0xffffff, 0x40d0c0], 0.8, 0.14);
        playAt('thunder', a);
      } else if (card === 'star') {
        const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
        for (let k = 0; k < 5; k++) spawnProjAt(a, SK.fateStar, eye.clone().addScaledVector(fwd, 0.6), fwd.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, (k - 2) * 0.25).setY(fwd.y + 0.15).normalize().multiplyScalar(SK.fateStar.speed));
        playAt('starShot', a, 1.3);
      } else if (card === 'moon') { a.st.invis = 3; a.st.speed = 3; burst(centerOf(a, tC), 30, 5, [0x4a2a6a, 0x40d0c0], 0.6, 0.1); playAt('smoke', a); }
      else {
        for (const o of G.actors) if (isEnemy(a, o) && o.pos.distanceTo(a.pos) < 11) charm(o, o.rival ? 1 : 2, a);
        ring(a.pos, 0xff7ac3, 0.5, 11, 0.6); playAt('charm', a);
      }
    },
    def(a) { giveWard(a, 50, 4, 80); for (let k = 0; k < 3; k++) ring(a.pos, k % 2 ? 0x40d0c0 : 0xffd76a, 0.3, 1.8 + k * 0.4, 0.5, k * 0.1); playAt('clang', a, 0.8); },
    ult(a) { a.st.wheel = 6; a.wheelT = 0; playAt('prism', a); },
  },
  cat: {
    off(a) {
      const fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
      a.vel.set(fwd.x * 22, Math.max(6, fwd.y * 22 + 6), fwd.z * 22);
      a.grounded = false; a.padFlight = false;
      a.st.pounce = 0.7; a.pounceHit = new Set();
      burst(centerOf(a, tC), 16, 4, [0xffa040, 0xffffff], 0.4, 0.08);
      playAt('dash', a);
    },
    def(a) { a.st.blinkInv = 1.2; healActor(a, 30); burst(centerOf(a, tC), 30, 5, [0xffa040, 0xff6a9a, 0xffffff], 0.6, 0.1); playAt('blink', a); },
    ult(a) { a.st.frenzy = 6; ring(a.pos, 0xff6a9a, 0.5, 5, 0.5); playAt('roar', a, 0.6); },
  },
  dream: {
    off(a) {
      const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
      for (let k = 0; k < 3; k++) spawnProjAt(a, SK.sheep, eye.clone().addScaledVector(fwd, 0.6), fwd.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, (k - 1) * 0.22).setY(fwd.y + 0.3).normalize().multiplyScalar(SK.sheep.speed));
      playAt('bubble', a, 1.2);
    },
    def(a) { flashStep(a); a.st.blinkInv = 1; burst(centerOf(a, tC), 30, 5, [0x8a9aff, 0xe8e0ff, 0xffe08a], 0.6, 0.1); },
    ult(a) {
      for (const o of G.actors) {
        if (!o.alive || o.pos.distanceTo(a.pos) > 18) continue;
        if (isEnemy(a, o)) sleep(o, 3.5); else healActor(o, 30);
      }
      ring(a.pos, 0x8a9aff, 1, 18, 1.2); ring(a.pos, 0xffe08a, 0.5, 12, 1, 0.3);
      for (let k = 0; k < 40; k++) spawnPart(tC.set(a.pos.x + rand(-12, 12), a.pos.y + rand(0.5, 4), a.pos.z + rand(-12, 12)), bv.set(0, 0.8, 0), 2, 0.12, pick([0xe8e0ff, 0xffe08a, 0x8a9aff]));
      flashLight(centerOf(a, tC), 0x8a9aff, 300, 0.8);
      playAt('note', a, 1.5); playAt('concert', a, 0.5);
    },
  },
};
SKILL_FN.brawler = {
  off(a) { // Rising Comet
    const fwd = dirFrom(a.yaw, 0, new THREE.Vector3());
    a.vel.set(fwd.x * 26, 3.5, fwd.z * 26);
    a.grounded = false; a.padFlight = false;
    a.st.comet = 0.5; a.cometHit = new Set();
    burst(centerOf(a, tC), 24, 6, [0xff5a3a, 0xffd23a, 0xffffff], 0.5, 0.1);
    playAt('dash', a);
  },
  def(a) { // Iron Body
    const S = a.st;
    S.iron = 3.5; S.charm = 0; S.sticky = 0; S.chill = 0; S.soak = 0;
    powerUp(a, 3);
    ring(a.pos, 0xffd23a, 0.4, 3, 0.5); ring(a.pos, 0xff5a3a, 0.3, 2, 0.4, 0.2);
    playAt('clang', a, 0.9);
  },
  ult(a) { // Limit Break
    a.st.limit = 8; a.powerN = 10;
    ring(a.pos, 0xff5a3a, 1, 8, 0.8); ring(a.pos, 0xffd23a, 0.5, 5, 0.6, 0.3);
    boom(centerOf(a, tC), 3, 0xff5a3a, 0.35);
    flashLight(centerOf(a, tC), 0xff5a3a, 300, 0.6);
    playAt('roar', a, 0.8);
  },
};
SK.comet = { verb: 'comet-punched' };
SK.shockwave = { verb: 'shockwaved' };
function powerUp(a, n) {
  const before = a.powerN || 0;
  a.powerN = Math.min(10, before + n);
  a.powerT = G.time;
  if (a.powerN === 10 && before < 10 && a.isPlayer) centerMsg('✊ MAX POWER! ✊', 1.2);
}
const aimPoint = (a, max) => { // where the crosshair meets the world, snapped to the ground
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const at = eye.addScaledVector(fwd, Math.min(trace(eye.clone(), fwd, max, a, false).t, max));
  const g = groundAt(at.x, at.z, at.y + 0.5);
  if (g !== null) at.y = g;
  return at;
};
SK.thorn = { verb: 'tangled' };
SK.fullMoon = { verb: 'mooned' };
SK.tower = { verb: 'toppled' };
SK.moonPound = { verb: 'pounded' };
SK.pounce = { verb: 'pounced on' };
SK.wheel = { verb: 'shredded' };
SK.fateStar = { dmg: 18, speed: 30, size: 0.3, life: 3, homing: 2.4, vis: 'star', color: 0xffd76a, verb: 'starstruck', fx: 'spark' };
SK.sheep = { dmg: 20, speed: 22, size: 0.42, life: 3, grav: 0.8, bounces: 2, splash: 8, radius: 1.8, vis: 'sheep', color: 0xffffff, verb: 'counted out', fx: 'dreamPop' };
function root(o, dur) {
  if (!o.alive || o.tower) return;
  o.st.sticky = Math.max(o.st.sticky, o.rival || (o.mob && (o.mob.boss || o.mob.mini)) ? dur * 0.5 : dur);
}
function sleep(o, dur) {
  if (!o.alive || o.tower || (o.mob && (o.mob.boss || o.mob.totem || o.mob.construct)) || o.st.transforming > 0) return;
  if (o.rival || (o.mob && o.mob.mini) || isAkane(o.char)) dur *= 0.5;
  if (o.st.sleep <= 0) { burst(centerOf(o, tC), 14, 3, [0xe8e0ff, 0x8a9aff], 0.6, 0.1); playAt('bubble', o, 0.5); }
  o.st.sleep = Math.max(o.st.sleep, dur);
  o.st.sleepGrace = 0.4;
  if (o.windT !== undefined) o.windT = o.rushT = 0;
}
function thornBurst(at, r) {
  for (let k = 0; k < Math.round(r * 5); k++) {
    const ang = rand(0, Math.PI * 2), d = rand(0, r);
    const sp = mesh(new THREE.ConeGeometry(0.12, 1.4, 5), std(0x3a7a2a, { r: 0.6, e: 0x2a5a1a, ei: 0.3 }), at.x + Math.cos(ang) * d, at.y, at.z + Math.sin(ang) * d);
    sp.rotation.set(rand(-0.4, 0.4), 0, rand(-0.4, 0.4));
    temp(sp, 1.6, (m, f) => { const s = f < 0.15 ? f / 0.15 : f > 0.8 ? (1 - f) / 0.2 : 1; m.scale.set(s, s * 1.2, s); m.position.y = at.y + 0.5 * s; });
  }
  burst(at.clone().setY(at.y + 0.5), 30, 5, [0x5ab04a, 0x8ad86a, 0xff9ac8], 0.6, 0.12);
}
function charTick(a, dt) { // per-frame upkeep for the newer girls' mechanics
  const S = a.st, id = a.char.id;
  newGirlTick(a, dt);
  p3Tick(a, dt);
  if (id === 'flower' && G.time - a.lastHurtT > 3) healActor(a, 3 * dt);
  if ((id === 'fallen' || (id === 'dawn' && !a.ally)) && !a.rival && !a.grounded && a.vel.y < -3 && S.pound <= 0) a.vel.y = -3; // glide on wings
  if (id === 'dawn' && !a.ally) healActor(a, (a.isPlayer ? 8 : 2.5) * dt);
  if (id === 'dawn' && a.isPlayer && a.alive) { a.ult = Math.min(100, a.ult + 4 * dt); a.cdOff = Math.max(0, a.cdOff - 0.6 * dt); a.cdDef = Math.max(0, a.cdDef - 0.6 * dt); a.cdSp = Math.max(0, (a.cdSp || 0) - 0.6 * dt); } // the cheat: she's the real deal
  if (id === 'clock' && !a.rival && !a.rewound && a.alive && a.health < maxHp(a) * 0.3) { // Rewind, once per life
    a.rewound = true; a.health = Math.max(a.health, a.char.hp * 0.6);
    for (let k = 0; k < 3; k++) ring(a.pos, 0xffd76a, 0.3 + k, 5 + k * 2, 0.8, 0.5 + k * 0.5);
    burst(centerOf(a, tC), 60, 8, [0xffd76a, 0xffffff, 0xc8a040], 1, 0.14);
    playAt('rewind', a, 1.2);
  }
  if (S.pound > 0) {
    a.poundMin -= dt;
    if (a.vel.y < 0) a.vel.y -= 35 * dt; // slam down hard
    if (a.grounded && a.poundMin <= 0) {
      S.pound = 0;
      const c = new THREE.Vector3(a.pos.x, a.pos.y + 0.5, a.pos.z);
      const col = a.poundCol || 0xfff0b0;
      explode(c, a, a.poundDmg || 45, 6, 11, a, a.poundSrc || SK.moonPound); // the slam never hurts the girl doing it
      ring(a.pos, col, 0.5, 7, 0.5); boom(c, 4, col, 0.35);
      burst(c, 50, 9, [col, 0xffffff, a.char.accent], 0.6, 0.12, 0.3);
      playAt('boom', a, 0.8);
    }
  }
  if (S.pounce > 0) {
    for (const o of G.actors) {
      if (!isEnemy(a, o) || a.pounceHit.has(o) || o.pos.distanceTo(a.pos) > 1.6 + o.hr) continue;
      a.pounceHit.add(o);
      damage(o, 40, a, SK.pounce, tB.copy(a.vel).setY(0).normalize().multiplyScalar(5).setY(3));
      burst(centerOf(o, tC), 20, 5, [0xffa040, 0xffffff, 0xff6a9a], 0.4, 0.1);
      playAt('slash', o);
    }
  }
  if (id === 'brawler') {
    if (S.limit > 0) { a.powerN = 10; a.powerT = G.time; }
    else if (a.powerN > 0 && G.time - (a.powerT || 0) > 3) { a.powerDecay = (a.powerDecay || 0) + dt; if (a.powerDecay > 1.2) { a.powerDecay = 0; a.powerN--; } }
    if (a.powerN > 0 && Math.random() < dt * a.powerN * 1.5) spawnPart(tC.set(a.pos.x + rand(-0.4, 0.4), a.pos.y + rand(0.2, 1.6), a.pos.z + rand(-0.4, 0.4)), bv.set(0, 2, 0), 0.4, 0.06 + a.powerN * 0.006, S.limit > 0 ? pick([0xff5a3a, 0xffd23a, 0xffffff]) : pick([0xffd23a, 0xff9a5a]));
    if (S.iron > 0 && Math.random() < dt * 10) spawnPart(centerOf(a, tC).add(bv.set(rand(-0.4, 0.4), rand(-0.6, 0.6), rand(-0.4, 0.4))), bv.set(0, 0.2, 0), 0.3, 0.1, 0xc8c8d8);
    if (S.comet > 0) {
      spawnPart(centerOf(a, tC), bv.set(0, 0.5, 0), 0.4, 0.16, pick([0xff5a3a, 0xffd23a]));
      for (const o of G.actors) {
        if (!isEnemy(a, o) || a.cometHit.has(o) || o.pos.distanceTo(a.pos) > 1.9 + o.hr) continue;
        a.cometHit.add(o);
        damage(o, 35, a, SK.comet, tB.copy(a.vel).setY(0).normalize().multiplyScalar(6).setY(11));
        if (!o.mob || !(o.mob.boss || o.mob.totem)) o.grounded = false;
        boom(centerOf(o, tC), 1.6, 0xffd23a, 0.25);
        playAt('boom', o, 0.6);
      }
    }
  }
  if (S.wheel > 0) {
    a.wheelT -= dt;
    for (let k = 0; k < 2; k++) { const ang = G.time * 6 + k * Math.PI; spawnPart(tC.set(a.pos.x + Math.cos(ang) * 4, a.pos.y + 1.1, a.pos.z + Math.sin(ang) * 4), bv.set(0, 0.3, 0), 0.4, 0.14, k ? 0xffd76a : 0x40d0c0); }
    if (a.wheelT <= 0) {
      a.wheelT = 0.35;
      for (const o of G.actors) if (isEnemy(a, o) && o.pos.distanceTo(a.pos) < 6) { damage(o, 12, a, SK.wheel); burst(centerOf(o, tC), 5, 3, [0xffd76a, 0xffffff], 0.3, 0.06); }
    }
  }
  if (S.frenzy > 0 && Math.random() < dt * 15) spawnPart(centerOf(a, tC), bv.set(rand(-1, 1), 1, rand(-1, 1)), 0.4, 0.08, pick([0xff6a9a, 0xffa040]));
}
/* ---------------- the newest girls: Ageha, Kirara, Koharu, MIRAI, Riri, Shion, Shinobu, Fiora ---------------- */
SK.reap = { verb: 'reaped' };
SK.swallowtail = { verb: 'swallowed by butterflies' };
SK.lance = { verb: 'lanced' };
SK.orbital = { verb: 'orbital-struck' };
SK.kitty = { dmg: 22, speed: 26, size: 0.38, life: 3, homing: 2.6, splash: 8, radius: 1.8, knock: 3, vis: 'kitty', color: 0xffe8f0, verb: 'pounced on', fx: 'candyPop' };
SK.stampede = { dmg: 45, knock: 10, speed: 22, size: 1.3, life: 2.2, pierce: true, flat: true, vis: 'kitty', color: 0xc8f0ff, verb: 'trampled', fx: 'none' };
SK.rocketFist = { dmg: 30, splash: 40, radius: 3.5, knock: 9, speed: 34, size: 0.4, life: 3, homing: 1.4, vis: 'fist', color: 0x5ad8ff, verb: 'rocket-punched', fx: 'fireBoom' };
SK.missile = { dmg: 12, splash: 12, radius: 2.4, knock: 3, speed: 36, size: 0.2, life: 3, homing: 3.2, vis: 'missile', color: 0xff8a3a, verb: 'blown up', fx: 'fireBoom' };
SK.spotlight = { verb: 'spotlit' };
SK.firework = { verb: 'firework\'d' };
SK.starMine = { verb: 'mined' };
SK.lockOn = { verb: 'locked on to' };
SK.shadowStep = { verb: 'backstabbed' };
SK.cuts = { verb: 'cut down' };
SK.fairyRing = { verb: 'fairy-flung' };
SK.fairyBolt = { dmg: 8, speed: 40, size: 0.1, life: 1.8, homing: 2.5, vis: 'pixie', color: 0xffb6f0, verb: 'fairy-zapped', fx: 'spark' };
const fwdOf = (a) => dirFrom(a.yaw, 0, new THREE.Vector3());
const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
function aimedFoe(a, range = 25, cone = 0.85) { // whoever is under the crosshair, else the nearest enemy roughly in front
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const tr = trace(eye, fwd, range, a, false);
  if (tr.hits.length) return tr.hits[0].a;
  let best = null, bd = range;
  for (const o of G.actors) {
    if (!isEnemy(a, o) || o.tower || (o.st.invis > 0 && !o.mob)) continue;
    tA.copy(centerOf(o, tB)).sub(eye);
    const d = tA.length();
    if (d > bd || tA.dot(fwd) / d < cone || !canSee(eye, o)) continue;
    bd = d; best = o;
  }
  return best;
}
function visibleFoes(a, range) {
  const eye = eyeOf(a, new THREE.Vector3());
  return G.actors.filter((o) => isEnemy(a, o) && !o.tower && !(o.st.invis > 0 && !o.mob) && o.pos.distanceTo(a.pos) < range && canSee(eye, o))
    .sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos));
}
function fightTarget(a, r = 30) { // what a girl's helpers (fairies) should shoot at
  if (a.ai && a.ai.target && a.ai.visible && a.ai.target.alive && isEnemy(a, a.ai.target) && a.ai.target.pos.distanceTo(a.pos) < r) return a.ai.target;
  if (a.hitTgt && a.hitTgt.alive && G.time - a.hitTgtT < 3 && a.hitTgt.pos.distanceTo(a.pos) < r) return a.hitTgt;
  return aimedFoe(a, r, 0.5);
}
function blinkTo(a, o, from) { // slip in behind someone
  const f = fwdOf(o);
  let x = o.pos.x - f.x * 1.4, z = o.pos.z - f.z * 1.4;
  let g = groundAt(x, z, o.pos.y + 1.5);
  if (g === null || Math.abs(g - o.pos.y) > 1.5 || blockedAt(x, z, g + 0.5)) { // no room behind: come in from the side we're on
    const dx = from.x - o.pos.x, dz = from.z - o.pos.z, l = Math.hypot(dx, dz) || 1;
    x = o.pos.x + dx / l * 1.4; z = o.pos.z + dz / l * 1.4; g = groundAt(x, z, o.pos.y + 1.5) ?? o.pos.y;
  }
  burst(centerOf(a, tC), 20, 4, [0x1a1a28, 0x6a5aaa, 0xff4a8a], 0.5, 0.1);
  a.pos.set(x, g, z); a.vel.set(0, 0, 0);
  a.yaw = faceYaw(o.pos.x - x, o.pos.z - z); a.pitch = 0;
  burst(centerOf(a, tC), 20, 4, [0x1a1a28, 0x6a5aaa, 0xff4a8a], 0.5, 0.1);
}
function butterflies(at, n, spread, cols = [0x9a7aff, 0x1e1630, 0x6ad8ff]) {
  for (let k = 0; k < n; k++) spawnPart(tC.copy(at).add(bv.set(rand(-spread, spread), rand(-0.5, spread), rand(-spread, spread))), bv.set(rand(-1.5, 1.5), rand(0.5, 2), rand(-1.5, 1.5)), rand(0.6, 1.2), rand(0.08, 0.14), pick(cols));
}
SKILL_FN.reaper = {
  off(a) { // Butterfly Reap
    for (const o of G.actors) {
      if (!isEnemy(a, o) || flatDist(o.pos, a.pos) > 4.5 + o.hr || Math.abs(o.pos.y - a.pos.y) > 2.5) continue;
      damage(o, 35, a, SK.reap, tB.copy(a.pos).sub(o.pos).setY(0).normalize().multiplyScalar(7).setY(2));
      burst(centerOf(o, tC), 12, 4, [0x9a7aff, 0xffffff], 0.4, 0.08);
    }
    ring(a.pos, 0x9a7aff, 0.5, 4.8, 0.4, 1); ring(a.pos, 0x6ad8ff, 0.4, 4, 0.35, 0.6);
    for (let k = 0; k < 24; k++) { const ang = k / 24 * Math.PI * 2; spawnPart(tC.set(a.pos.x + Math.cos(ang) * 3.8, a.pos.y + 1, a.pos.z + Math.sin(ang) * 3.8), bv.set(-Math.sin(ang) * 6, 0.5, Math.cos(ang) * 6), 0.4, 0.12, k % 3 ? 0x9a7aff : 0xffffff); }
    if (a.isPlayer) VM.swing = 1;
    playAt('slash', a, 1.4); playAt('wind', a, 0.6);
  },
  def(a) { // Chrysalis
    let dx = a.lastWish.x, dz = a.lastWish.z;
    if (Math.hypot(dx, dz) < 0.1) { const f = fwdOf(a); dx = f.x; dz = f.z; }
    const l = Math.hypot(dx, dz);
    butterflies(centerOf(a, new THREE.Vector3()), 40, 0.6);
    a.vel.set(dx / l * 18, 5, dz / l * 18); a.grounded = false; a.padFlight = false;
    a.st.blinkInv = 1; a.st.speed = 3;
    playAt('blink', a);
  },
  ult(a) { a.st.swallow = 7; a.swallowT = 0; ring(a.pos, 0x9a7aff, 1, 7, 0.8); playAt('flock', a, 1.3); },
};
SKILL_FN.laser = {
  off(a) { // Focus Lance: charge, then fire
    a.st.charge = 0.35;
    ring(a.pos, 0x3affd8, 1.5, 0.3, 0.35, 1.2);
    playAt('prism', a, 0.6);
    const id = G.matchId;
    after(0.35, () => {
      if (G.matchId !== id || !a.alive) return;
      const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
      const tr = trace(eye, fwd, 90, a, true);
      const from = muzzleOf(a, fwd, new THREE.Vector3()), end = eye.clone().addScaledVector(fwd, tr.t);
      beam(from, end, 0x3affd8, 0.32, 0.45); beam(from, end, 0xffffff, 0.12, 0.35); beam(from, end, 0xff3ad8, 0.5, 0.2);
      for (const h of tr.hits) { damage(h.a, 70, a, SK.lance, tB.copy(fwd).multiplyScalar(6).setY(2)); burst(centerOf(h.a, tC), 16, 6, [0x3affd8, 0xffffff], 0.5, 0.1); }
      burst(end, 30, 7, [0x3affd8, 0xff3ad8, 0xffffff], 0.6, 0.12);
      flashLight(from, 0x3affd8, 300, 0.3);
      if (a.isPlayer) VM.kick = 1.5;
      playAt('thunder', a, 0.7);
    });
  },
  def(a) { giveWard(a, 45, 3, 90); a.st.speed = 2.5; for (let k = 0; k < 3; k++) ring(a.pos, k % 2 ? 0xff3ad8 : 0x3affd8, 0.3, 1.6 + k * 0.4, 0.5, k * 0.12); playAt('prism', a, 0.9); },
  ult(a) {
    const at = aimPoint(a, 90);
    const g = new THREE.Group();
    const core = mesh(new THREE.CylinderGeometry(1.2, 1.2, 80, 20, 1, true), basic(0xffffff, { opacity: 0.85, add: true, side: THREE.DoubleSide }), 0, 40, 0);
    const outer = mesh(new THREE.CylinderGeometry(3.5, 3.5, 80, 28, 1, true), basic(0x3affd8, { opacity: 0.4, add: true, side: THREE.DoubleSide }), 0, 40, 0);
    const rim = mesh(new THREE.RingGeometry(3.2, 3.6, 40), basic(0xff3ad8, { opacity: 0.8, add: true, side: THREE.DoubleSide }), 0, 0.15, 0); rim.rotation.x = -Math.PI / 2;
    g.add(core, outer, rim); g.position.copy(at);
    const id = G.matchId;
    let next = 0, lastT = G.time;
    temp(g, 5, (m) => {
      const dt = Math.max(0, G.time - lastT); lastT = G.time;
      if (G.matchId !== id) { m.visible = false; return; }
      if (a.alive) at.lerp(aimPoint(a, 90), Math.min(1, dt * 3));
      m.position.copy(at);
      outer.scale.set(1 + Math.sin(G.time * 30) * 0.06, 1, 1 + Math.sin(G.time * 30) * 0.06);
      if (Math.random() < dt * 30) spawnPart(tC.set(at.x + rand(-3, 3), at.y + 0.3, at.z + rand(-3, 3)), bv.set(0, 6, 0), 0.4, 0.14, pick([0x3affd8, 0xffffff, 0xff3ad8]));
      if (G.time < next) return;
      next = G.time + 0.25;
      for (const o of G.actors) if (isEnemy(a, o) && flatDist(o.pos, at) < 3.5 + o.hr && Math.abs(o.pos.y - at.y) < 5) damage(o, 13, a, SK.orbital);
    });
    playAt('thunder', a, 1.2);
  },
};
SKILL_FN.neko = {
  off(a) {
    const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
    for (let k = 0; k < 4; k++) spawnProjAt(a, SK.kitty, eye.clone().addScaledVector(fwd, 0.6), fwd.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, (k - 1.5) * 0.28).setY(fwd.y + 0.25).normalize().multiplyScalar(SK.kitty.speed));
    playAt('chirp', a, 1.3);
  },
  def(a) { a.st.nap = 2; a.st.heal = 2; a.st.healRate = 20; ring(a.pos, 0xffd23a, 0.3, 2.2, 0.6); burst(centerOf(a, tC), 16, 2, [0xffd23a, 0xffffff], 0.6, 0.08); playAt('bubble', a, 0.8); },
  ult(a) {
    const f = fwdOf(a), side = new THREE.Vector3(-f.z, 0, f.x);
    for (let k = 0; k < 7; k++) {
      const from = a.pos.clone().addScaledVector(side, (k - 3) * 1.6).addScaledVector(f, -1 - Math.abs(k - 3) * 0.6).setY(a.pos.y + 1);
      spawnProjAt(a, SK.stampede, from, f.clone().multiplyScalar(SK.stampede.speed));
    }
    playAt('roar', a, 0.7); playAt('flock', a, 1.2);
  },
};
SKILL_FN.android = {
  off(a) { shoot(a, SK.rocketFist); playAt('grenade', a, 1.2); },
  def(a) {
    const S = a.st;
    giveWard(a, 70, 4, 120);
    S.charm = 0; S.sticky = 0; S.chill = 0; S.soak = 0; S.slow = 0; S.sleep = 0;
    for (let k = 0; k < 3; k++) ring(a.pos, 0x3affff, 0.3, 1.4 + k * 0.5, 0.5, 0.4 + k * 0.4);
    playAt('bubble', a, 1.2);
  },
  ult(a) {
    const id = G.matchId;
    for (let k = 0; k < 12; k++) after(k * 0.1, () => {
      if (G.matchId !== id || !a.alive) return;
      const f = dirFrom(a.yaw, a.pitch, new THREE.Vector3()), side = (k % 2 ? 1 : -1);
      const from = centerOf(a, new THREE.Vector3()).add(tv.set(Math.cos(a.yaw) * side * 0.4, 0.7, -Math.sin(a.yaw) * side * 0.4));
      const v = f.clone().add(tv.set(rand(-0.4, 0.4), rand(0.3, 0.8), rand(-0.4, 0.4))).normalize().multiplyScalar(SK.missile.speed);
      spawnProjAt(a, SK.missile, from, v);
      play('pop', from, 0.4);
    });
    playAt('grenade', a, 1.4);
  },
};
SKILL_FN.popstar = {
  off(a) { // Spotlight
    const at = aimPoint(a, 50), id = G.matchId;
    const g = new THREE.Group();
    g.add(mesh(new THREE.ConeGeometry(3.5, 26, 24, 1, true), basic(0xfff0a0, { opacity: 0.22, add: true, side: THREE.DoubleSide }), 0, 13, 0));
    const disc = mesh(new THREE.CircleGeometry(3.5, 32), basic(0xffe06a, { opacity: 0.35, add: true, side: THREE.DoubleSide }), 0, 0.1, 0); disc.rotation.x = -Math.PI / 2; g.add(disc);
    g.position.copy(at); scene.add(g);
    let next = G.time;
    temp(g, 4, (m, f) => {
      m.children[1].material.opacity = 0.25 + Math.sin(G.time * 10) * 0.1;
      if (G.matchId !== id || G.time < next) return;
      next = G.time + 0.4;
      for (const o of G.actors) {
        if (!isEnemy(a, o) || flatDist(o.pos, at) > 3.5 + o.hr || Math.abs(o.pos.y - at.y) > 4) continue;
        damage(o, 10, a, SK.spotlight); o.st.slow = Math.max(o.st.slow, 0.6); o.st.invis = 0;
        spawnPart(centerOf(o, tC), bv.set(0, 2, 0), 0.4, 0.1, 0xffe06a);
      }
    });
    playAt('note', a, 1.2);
  },
  def(a) { // Idol Wink
    const o = aimedFoe(a, 15, 0.7);
    if (o) { charm(o, o.rival || (o.mob && (o.mob.boss || o.mob.mini)) ? 0.5 : 1.2, a); beam(centerOf(a, tA), centerOf(o, tD), 0xff3a8a, 0.04, 0.3); }
    a.st.speed = 2;
    const h = mesh(GEO.heart, basic(0xff3a8a), a.pos.x, a.pos.y + 2.2, a.pos.z); h.scale.setScalar(0.25);
    temp(h, 0.8, (m, f) => { m.position.y = a.pos.y + 2.2 + f; m.scale.setScalar(0.25 * (1 - f)); });
    playAt('charm', a);
  },
  ult(a) { a.st.finale = 5; a.finaleT = 0; playAt('concert', a); },
};
SKILL_FN.sniper = {
  off(a) { a.st.scope = 4; if (a.isPlayer) centerMsg('🎯 Starscope', 0.8); playAt('clang', a, 0.5); },
  def(a) { // Tactical Roll + star mine
    const at = a.pos.clone(), id = G.matchId;
    let dx = a.lastWish.x, dz = a.lastWish.z;
    if (Math.hypot(dx, dz) < 0.1) { const f = fwdOf(a); dx = -f.x; dz = -f.z; }
    const l = Math.hypot(dx, dz);
    a.vel.set(dx / l * 16, 3, dz / l * 16); a.grounded = false; a.padFlight = false;
    a.st.blinkInv = 0.45; a.st.scope = 0;
    const mine = new THREE.Group();
    const st = mesh(GEO.star, glow(0x7affc8, 2.4), 0, 0.15, 0); st.scale.setScalar(0.25); st.rotation.x = -Math.PI / 2; mine.add(st);
    const rg = mesh(new THREE.RingGeometry(2.8, 3, 32), basic(0x7affc8, { opacity: 0.35, add: true, side: THREE.DoubleSide }), 0, 0.08, 0); rg.rotation.x = -Math.PI / 2; mine.add(rg);
    mine.position.copy(at); scene.add(mine);
    let armed = G.time + 0.6;
    temp(mine, 20, (m) => {
      if (m.userData.done || G.matchId !== id) { m.visible = false; return; }
      st.rotation.z += 0.05;
      if (G.time < armed) return;
      if (!G.actors.some((o) => isEnemy(a, o) && !o.tower && flatDist(o.pos, at) < 2.8 + o.hr && Math.abs(o.pos.y - at.y) < 2.5)) return;
      m.userData.done = true; m.visible = false;
      const c = at.clone().setY(at.y + 0.5);
      for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(at) < 3.5 + o.hr) { damage(o, 50, a, SK.starMine, tB.copy(o.pos).sub(at).setY(0).normalize().multiplyScalar(5).setY(5)); root(o, 1.5); }
      boom(c, 3.5, 0x7affc8, 0.4); burst(c, 40, 8, [0x7affc8, 0xffffff, 0x3a6aff], 0.6, 0.12);
      play('boom', c, 0.8);
    });
    playAt('dash', a);
  },
  ult(a) { // Lock On
    const tg = visibleFoes(a, 80).slice(0, 4), id = G.matchId;
    for (const o of tg) {
      const mk = mesh(new THREE.TorusGeometry(0.7, 0.05, 6, 24), basic(0xff3a5a, { opacity: 0.9, add: true }), 0, 0, 0);
      temp(mk, 1, (m, f) => { m.position.copy(centerOf(o, tC)); m.scale.setScalar(2 - f); m.rotation.z = f * 6; m.lookAt(camera.position); });
    }
    if (a.isPlayer) centerMsg(tg.length ? `🎯 ${tg.length} target${tg.length > 1 ? 's' : ''} locked` : 'No targets in sight...', 1);
    after(1, () => {
      if (G.matchId !== id || !a.alive) return;
      tg.forEach((o, k) => after(k * 0.12, () => {
        if (G.matchId !== id || !a.alive || !o.alive) return;
        const from = eyeOf(a, new THREE.Vector3());
        beam(from, centerOf(o, tD), 0x7affc8, 0.08, 0.35); beam(from, centerOf(o, tD), 0xffffff, 0.03, 0.3);
        damage(o, 80, a, SK.lockOn, tB.copy(o.pos).sub(a.pos).setY(0).normalize().multiplyScalar(4));
        burst(centerOf(o, tC), 20, 6, [0x7affc8, 0xffffff], 0.5, 0.1);
        playAt('snipe', a, 0.8);
      }));
    });
    playAt('deadeye', a);
  },
};
SKILL_FN.assassin = {
  off(a) { // Shadow Step
    const o = aimedFoe(a, 22, 0.6);
    if (!o) { if (a.isPlayer) centerMsg('No one to strike...', 0.8); a.cdOff = 0.5; return; }
    blinkTo(a, o, a.pos);
    a.st.invis = 0; a.st.blinkInv = 0.2;
    damage(o, 40, a, SK.shadowStep, tB.copy(fwdOf(a)).multiplyScalar(3));
    burst(centerOf(o, tC), 16, 5, [0xff4a8a, 0xffffff], 0.4, 0.09);
    if (a.isPlayer) VM.swing = 1;
    playAt('blink', a); playAt('slash', a, 0.8);
  },
  def(a) {
    a.st.invis = 3.5; a.st.speed = 3.5;
    burst(centerOf(a, new THREE.Vector3()), 60, 4, [0x333333, 0x555555, 0x1a1a28, 0x6a5aaa], 1.4, 0.35, -0.05);
    playAt('smoke', a);
  },
  ult(a) { // Thousand Cuts
    const tg = visibleFoes(a, 20).slice(0, 6), id = G.matchId;
    if (!tg.length) return;
    a.st.blinkInv = 0.2 * tg.length + 0.4;
    tg.forEach((o, k) => after(k * 0.18, () => {
      if (G.matchId !== id || !a.alive || !o.alive) return;
      const from = centerOf(a, new THREE.Vector3());
      blinkTo(a, o, a.pos);
      beam(from, centerOf(a, tD), 0xff4a8a, 0.05, 0.25);
      damage(o, 45, a, SK.cuts, tB.copy(fwdOf(a)).multiplyScalar(3).setY(2));
      burst(centerOf(o, tC), 18, 6, [0xff4a8a, 0xffffff, 0x6a5aaa], 0.4, 0.1);
      playAt('slash', a, 1);
    }));
  },
};
SKILL_FN.fairy = {
  off(a) { // Fairy Ring
    const at = aimPoint(a, 40), id = G.matchId;
    const warn = mesh(new THREE.RingGeometry(3.7, 4, 32), basic(0xb8ffe0, { opacity: 0.6, add: true, side: THREE.DoubleSide }), at.x, at.y + 0.08, at.z); warn.rotation.x = -Math.PI / 2;
    temp(warn, 0.45, (m, f) => { m.material.opacity = 0.3 + 0.5 * Math.abs(Math.sin(f * 12)); });
    after(0.45, () => {
      if (G.matchId !== id) return;
      for (let k = 0; k < 10; k++) {
        const ang = k / 10 * Math.PI * 2, sh = new THREE.Group();
        sh.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.35, 6), std(0xfff4e0), 0, 0.17, 0));
        const cap = mesh(new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), std(k % 2 ? 0xff5a8a : 0xb8ffe0, { e: k % 2 ? 0xff5a8a : 0x6ad8ff, ei: 0.4 }), 0, 0.33, 0); sh.add(cap);
        sh.position.set(at.x + Math.cos(ang) * 4, at.y, at.z + Math.sin(ang) * 4);
        temp(sh, 2.5, (m, f) => { const s = f < 0.1 ? f / 0.1 : f > 0.8 ? (1 - f) / 0.2 : 1; m.scale.setScalar(s * 1.6); });
      }
      for (const o of G.actors) {
        if (!isEnemy(a, o) || flatDist(o.pos, at) > 4 + o.hr || Math.abs(o.pos.y - at.y) > 3) continue;
        damage(o, 30, a, SK.fairyRing);
        if (!o.tower && knockMul(o) > 0) { o.vel.y = Math.max(o.vel.y, 11 * Math.min(1, knockMul(o) + 0.3)); o.grounded = false; o.padFlight = false; }
      }
      burst(at.clone().setY(at.y + 0.5), 50, 6, [0xb8ffe0, 0xffb6f0, 0x6ad8ff, 0xffffff], 0.8, 0.1, -0.2);
      play('chirp', at, 1);
    });
    playAt('petal', a, 1.2);
  },
  def(a) {
    healActor(a, 25); a.st.speed = 3;
    a.vel.y = Math.max(a.vel.y, 7); a.grounded = false; a.padFlight = false;
    if (G.def) for (const o of G.actors) if (o !== a && !isEnemy(a, o) && !o.tower && o.alive && o.pos.distanceTo(a.pos) < 8) { healActor(o, 20); burst(centerOf(o, tC), 8, 2, [0xb8ffe0, 0xffb6f0], 0.5, 0.07); }
    burst(centerOf(a, tC), 40, 3, [0xb8ffe0, 0xffb6f0, 0xffffff, 0x6ad8ff], 1, 0.07, -0.1);
    playAt('heal', a, 0.9);
  },
  ult(a) { a.st.court = 10; ring(a.pos, 0xb8ffe0, 0.5, 6, 0.7); burst(centerOf(a, tC), 60, 5, [0xb8ffe0, 0xffb6f0, 0x6ad8ff, 0xffffff], 1, 0.1); playAt('flock', a, 1.4); },
};
const FAIRY_COLS = [0xffb6f0, 0xb8ffe0, 0x6ad8ff, 0xfff08a, 0xd8b8ff];
function fairyMesh(col) {
  const f = new THREE.Group();
  f.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), basic(0xffffff)));
  const h = mesh(GEO.sphere, basic(col, { opacity: 0.45, add: true })); h.scale.setScalar(0.17); f.add(h);
  for (const sx of [-1, 1]) { const w = mesh(GEO.heart, basic(col, { opacity: 0.7, add: true, side: THREE.DoubleSide }), sx * 0.1, 0.04, 0); w.scale.set(0.09, 0.07, 0.01); w.rotation.z = sx * 2; f.add(w); }
  return f;
}
function newGirlTick(a, dt) { // per-frame upkeep for the newest girls (and everyone's second passive)
  const S = a.st, id = a.char.id, quiet = G.time - (a.lastHurtT ?? -99);
  newGirlTick2(a, dt);
  newGirlTick3(a, dt);
  if (id === 'reaper' && S.swallow > 0) {
    for (let k = 0; k < 3; k++) { const ang = G.time * 3 + k * 2.1 + rand(-0.3, 0.3), r = rand(2, 7); spawnPart(tC.set(a.pos.x + Math.cos(ang) * r, a.pos.y + rand(0.3, 2.4), a.pos.z + Math.sin(ang) * r), bv.set(-Math.sin(ang) * 3, rand(-0.5, 0.5), Math.cos(ang) * 3), 0.5, 0.13, pick([0x9a7aff, 0x1e1630, 0x6ad8ff, 0x1e1630])); }
    if ((a.swallowT -= dt) <= 0) {
      a.swallowT = 0.5;
      for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 7 + o.hr) { if (damage(o, 14, a, SK.swallowtail) > 0) healActor(a, 3); }
    }
  }
  if (id === 'laser') {
    if (a.heat > 0 && G.time - (a.heatT || 0) > 0.6) a.heat = Math.max(0, a.heat - dt * 20);
  }
  if (id === 'neko' && quiet > 3) healActor(a, 4 * dt);
  if (id === 'android' && quiet > 2.5) healActor(a, 7 * dt);
  if (id === 'popstar' && S.finale > 0 && (a.finaleT -= dt) <= 0) {
    a.finaleT = 0.35;
    const near = G.actors.filter((o) => isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 16);
    const o = near.length ? pick(near) : null, at = o ? centerOf(o, new THREE.Vector3()) : a.pos.clone().add(tv.set(rand(-8, 8), rand(4, 8), rand(-8, 8)));
    const col = pick([0xff3a8a, 0xffe06a, 0x8a3aff, 0x3affd8, 0xffa83a]);
    if (o) explode(at, a, 24, 3, 4, a, SK.firework);
    boom(at, 2.5, col, 0.35); burst(at, 40, 9, [col, 0xffffff, pick([0xff3a8a, 0xffe06a, 0x3affd8])], 0.9, 0.1, 0.4);
    play('pop', at, 0.7);
  }
  if (id === 'assassin') { // Shadow Cloak
    if (G.time - (a.lastAtkT ?? -99) > 3.5 && quiet > 3.5 && S.invis < 0.3) { if (!a.cloaked) { a.cloaked = true; burst(centerOf(a, tC), 14, 2, [0x1a1a28, 0x6a5aaa], 0.5, 0.08); } S.invis = 0.3; }
    else if (S.invis <= 0) a.cloaked = false;
  }
  if (id === 'fairy') {
    if (!a.alive) return;
    if (!a.grounded && a.vel.y < -2.2 && S.pound <= 0) a.vel.y = -2.2; // Light as a Feather
    if (!a.fairies) { a.fairies = []; for (let k = 0; k < 9; k++) { const f = fairyMesh(FAIRY_COLS[k % 5]); (a.mesh ? a.mesh.group : scene).add(f); a.fairies.push(f); } }
    const n = S.court > 0 ? 9 : 3;
    a.fairies.forEach((f, k) => {
      f.visible = k < n;
      if (!f.visible) return;
      const ang = G.time * (2.2 + (k % 3) * 0.3) + k * (Math.PI * 2 / n), r = (k < 3 ? 0.8 : 1.4) + (a.mesh ? 0 : 0.4);
      f.position.set(Math.cos(ang) * r, (a.mesh ? 1.5 : 0.9) + Math.sin(G.time * 4 + k) * 0.25 + (k >= 3 ? 0.4 : 0), Math.sin(ang) * r);
      if (!a.mesh) f.position.add(a.pos);
      f.children[2].rotation.y = f.children[3].rotation.y = Math.sin(G.time * 30 + k) * 0.8;
    });
    if ((a.fairyT = (a.fairyT ?? 1) - dt * (S.court > 0 ? 1.5 : 1) * n) <= 0) {
      a.fairyT = 1.5;
      const t = fightTarget(a, 30);
      if (t) {
        const f = a.fairies[(a.fairyK = ((a.fairyK || 0) + 1) % n)], from = f.getWorldPosition(new THREE.Vector3());
        spawnProjAt(a, SK.fairyBolt, from, centerOf(t, tC).sub(from).normalize().multiplyScalar(SK.fairyBolt.speed));
        if (Math.random() < 0.4) play('chirp', from, 0.25);
      }
    }
  }
  // second passives on the original cast
  if (id === 'dream' && (a.drowsyAuraT = (a.drowsyAuraT || 0) - dt) <= 0) {
    a.drowsyAuraT = 0.5;
    for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 5) o.st.slow = Math.max(o.st.slow, 0.6);
  }
  if (id === 'puppet' && G.time > (a.silkT || 0)) { a.silkT = G.time + 8; giveWard(a, a.rival ? 40 : 15, 8, a.rival ? 200 : 15); }
}
// damage dealt: every girl's offensive passives in one place
function passiveOut2(A, t, amt, src) {
  amt = passiveOut3(A, t, amt, src);
  amt = passiveOut4(A, t, amt, src);
  amt = passiveOut5(A, t, amt, src);
  const id = A.char.id, S = A.st, main = src === A.char.main, d = A.pos.distanceTo(t.pos);
  const air = !A.grounded && !A.padFlight;
  if (id === 'reaper' && main && t.health < maxHp(t) * 0.35) amt *= 1.5;
  else if (id === 'laser') { amt *= 1 + 0.03 * (A.heat || 0); if (d > 25) amt *= 1.15; }
  else if (id === 'neko' && main && Math.random() < 0.12) {
    amt *= 3;
    burst(centerOf(t, tC), 16, 5, [0xffd23a, 0xfff4a0, 0xffffff], 0.6, 0.09, 0.6);
    play('pickup', t.pos, 0.5);
  } else if (id === 'popstar') amt *= 1 + 0.05 * (A.fans || 0);
  else if (id === 'sniper') {
    if (A.headshotNow) { amt *= 1.6; burst(tC.set(t.pos.x, t.pos.y + t.hh, t.pos.z), 14, 5, [0x7affc8, 0xffffff, 0xff3a5a], 0.4, 0.09); if (A.isPlayer) centerMsg('HEADSHOT!', 0.6); }
    if (main && S.scope > 0) amt *= 1.4;
    amt *= 1 + Math.min(0.35, Math.max(0, d - 15) * 0.01);
  } else if (id === 'assassin') {
    const f = fwdOf(t), dx = A.pos.x - t.pos.x, dz = A.pos.z - t.pos.z, l = Math.hypot(dx, dz) || 1;
    if ((f.x * dx + f.z * dz) / l < -0.25) { amt *= 1.6; if (Math.random() < 0.5) burst(centerOf(t, tC), 6, 3, [0xff4a8a, 0x1a1a28], 0.3, 0.07); }
  }
  else if (id === 'water' && t.st.soak > 0) amt *= 1.15;
  else if (id === 'guns' && main && G.time - (A.lastShotT ?? -99) > 1.5) amt *= 2;
  else if (id === 'cosmic' && !t.grounded && !t.mob) amt *= 1.2;
  else if (id === 'fire' && t.st.burn > 0) amt *= 1.2;
  else if (id === 'ice') amt *= (t.st.frozen > 0 ? 1.3 : 1) * (1 + 0.1 * Math.min(3, t.st.chill || 0));
  else if (id === 'moon' && air) amt *= 1.2;
  else if (id === 'cat' && t.health < maxHp(t) * 0.5) amt *= 1.2;
  else if (id === 'thorn' && t.st.sticky > 0) amt *= 1.25;
  else if (id === 'fallen') amt *= 1 + 0.02 * Math.min(9, Math.floor((1 - A.health / maxHp(A)) * 10));
  else if (id === 'eclipse') amt *= 1.1;
  return amt;
}
// damage taken: dodges, armour and the like. Returns 0 for a dodge.
function passiveIn(t, attacker, amt, src) {
  const id = t.char.id, S = t.st, proj = src && src.speed;
  amt = passiveIn3(t, attacker, amt, src);
  if (amt <= 0) return 0;
  amt = passiveIn4(t, attacker, amt, src);
  amt = passiveIn5(t, attacker, amt, src);
  if (amt <= 0) return 0;
  if (id === 'paladin') amt *= 0.8;
  if (amt <= 0) return 0;
  if (S.nap > 0) amt *= 0.3;
  if (id === 'android') amt *= 0.88;
  else if (id === 'brawler' && t.health < maxHp(t) * 0.3) amt *= 0.75;
  else if (id === 'eclipse') amt *= 0.85;
  else if (id === 'tarot' && Math.random() < 0.1) { ring(t.pos, 0x40d0c0, 0.3, 1.6, 0.3, 1); return 0; }
  else if (id === 'wind' && proj && Math.random() < 0.15) { burst(centerOf(t, tC), 8, 4, [0xffffff, 0xd8ffb0], 0.3, 0.06); return 0; }
  else if (id === 'popstar' && proj && Math.hypot(t.vel.x, t.vel.z) > 3 && Math.random() < 0.12) { burst(centerOf(t, tC), 8, 4, [0xffe06a, 0xff3a8a], 0.3, 0.06); return 0; }
  else if (id === 'love' && attacker.alive && !attacker.tower && !(attacker.mob && attacker.mob.boss) && Math.random() < 0.1) charm(attacker, 0.6, t);
  if (id === 'assassin') { S.invis = Math.min(S.invis, 0); t.cloaked = false; }
  return amt;
}
function passiveAfter2(A, t, dealt, src) {
  passiveAfter3(A, t, dealt, src);
  passiveAfter4(A, t, dealt, src);
  passiveAfter5(A, t, dealt, src);
  const id = A.char.id, main = src === A.char.main;
  A.hitTgt = t; A.hitTgtT = G.time;
  if (id === 'laser' && main) { A.heat = Math.min(10, (A.heat || 0) + 1); A.heatT = G.time; }
  else if (id === 'summon' && src === SK.famShot) healActor(A, 1.5);
  else if (id === 'flower' && main && (A.pollenN = (A.pollenN || 0) + 1) % 4 === 0) root(t, 0.6);
}
function onKill2(k, v) {
  const id = k.char.id;
  if (id === 'reaper' && k.alive) { healActor(k, 25); butterflies(centerOf(v, new THREE.Vector3()), 20, 0.5); }
  else if (id === 'popstar') { k.fans = Math.min(5, (k.fans || 0) + 1); if (k.isPlayer) centerMsg(`★ New fan! (${k.fans}/5) ★`, 0.9); }
  else if (id === 'idol') k.cdDef = 0;
  else if (id === 'sweets' && k.alive) k.st.speed = Math.max(k.st.speed, 4);
  else if (id === 'dawn' && k.alive) healActor(k, 30);
  else if (id === 'duelist') k.cdOff = 0;
  else if (id === 'dragon') { k.hoard = Math.min(5, (k.hoard || 0) + 1); if (k.isPlayer) centerMsg(`💰 Hoard +${k.hoard * 2}% 💰`, 0.9); }
}
function spawnProjAt(owner, cfg, pos, vel) {
  const m = projMesh(cfg);
  m.position.copy(pos);
  scene.add(m);
  G.projectiles.push({ owner, cfg, pos: pos.clone(), vel: vel.clone(), life: cfg.life, m, trailT: 0, hit: new Set() });
}
function meteorShower(a) {
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const tr = trace(eye, fwd, 80, a, false);
  const target = eye.clone().addScaledVector(fwd, Math.max(0, tr.t - 0.3));
  const g = groundAt(target.x, target.z, target.y + 0.5);
  if (g !== null) target.y = g;
  ring(target, 0xb59bff, 0.5, 4, 1.0);
  playAt('meteor', a);
  for (let i = 0; i < 6; i++) {
    const at = target.clone().add(tv.set(rand(-2.2, 2.2), 0, rand(-2.2, 2.2)));
    const gy = groundAt(at.x, at.z, target.y + 1);
    at.y = gy !== null ? gy : target.y;
    G.meteors.push({ owner: a, t: 0.2 + i * 0.16, at });
  }
}
function updateMeteors(dt) {
  for (let i = G.meteors.length - 1; i >= 0; i--) {
    const m = G.meteors[i];
    m.t -= dt;
    if (m.t > 0) continue;
    G.meteors.splice(i, 1);
    if (!m.owner.alive && !G.actors.includes(m.owner)) continue;
    const up = new THREE.Vector3(0, 1, 0);
    const h = Math.min(24, rayWorld(m.at.clone().setY(m.at.y + 0.1), up, 30) - 1); // stay under any ceiling
    const from = m.at.clone().add(tv.set(rand(-h * 0.2, h * 0.2), h, rand(-h * 0.2, h * 0.2)));
    spawnProjAt(m.owner, SK.meteor, from, m.at.clone().sub(from).setLength(SK.meteor.speed));
  }
}
function astralRewind(a) {
  const h = a.hist[0];
  if (!h) return;
  const from = centerOf(a, new THREE.Vector3());
  a.pos.set(h.x, h.y, h.z);
  a.vel.set(0, 0, 0);
  a.health = Math.max(a.health, h.hp);
  a.st.blinkInv = 0.3;
  a.st.charm = 0;
  const to = centerOf(a, new THREE.Vector3());
  for (let k = 0; k <= 20; k++) spawnPart(tC.copy(from).lerp(to, k / 20), bv.set(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5)), 0.8, 0.09, pick([0xb59bff, 0xffffff, 0x6a8aff]));
  burst(to, 30, 4, [0xb59bff, 0xffffff, 0xe8dcff], 0.7, 0.1);
  ring(a.pos, 0xb59bff, 2.5, 0.3, 0.5);
  playAt('rewind', a);
}
function makeBlackHole(at, owner) {
  const g = new THREE.Group();
  const core = mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  const disk = mesh(new THREE.TorusGeometry(2.2, 0.35, 8, 48), basic(0xb59bff, { opacity: 0.7, add: true }));
  disk.rotation.x = Math.PI / 2.4;
  const halo = mesh(GEO.sphere, basic(0x6a4aff, { opacity: 0.25, add: true }));
  halo.scale.setScalar(3);
  g.add(core, disk, halo);
  g.position.copy(at);
  scene.add(g);
  G.vortices.push({ hole: true, pos: at.clone(), owner, t: 2.5, r: 13, tick: 0, g, cone: disk, cone2: halo });
}
function useSkill(a, slot) {
  if (!canAct(a)) return false;
  const c = a.char;
  if (slot === 'ult') {
    if (a.ult < 100) return false;
    a.ult = 0; a.ultLock = G.time + 7;
    say(a, 'ult');
    playAt('ult', a, 0.7);
    if (a.isPlayer) centerMsg(`✦ ${c.ult.name}! ✦`, 1.4);
    burst(centerOf(a, tC), 30, 6, [a.color, 0xffffff, 0xffd76a], 0.7, 0.1);
  } else if (slot === 'sp') {
    if (!c.sp || a.cdSp > 0) return false;
    a.cdSp = c.sp.cd * (G.def && !isFoe(a) ? modVal('cdr') : 1);
  } else {
    const key = slot === 'off' ? 'cdOff' : 'cdDef';
    if (a[key] > 0) return false;
    a[key] = c[slot].cd * (G.def && !isFoe(a) ? modVal('cdr') : 1);
  }
  if (slot !== 'def' || c.id !== 'guns') reveal(a);
  castFlourish(a, slot);
  if (slot === 'sp') castSpecial(a);
  else SKILL_FN[c.id][slot](a);
  return true;
}
function castSpecial(a) { // run the inherited skill without letting it touch the girl's own cooldowns
  const sp = a.char.sp, off = a.cdOff, def = a.cdDef;
  if (sp.fn) sp.fn(a); else SKILL_FN[sp.from][sp.slot](a);
  if (a.cdOff !== off) { if (a.cdOff < off) a.cdSp = a.cdOff; a.cdOff = off; } // a fizzle (no target) refunds the Special, not the right-click
  if (a.cdDef !== def) { if (a.cdDef < def) a.cdSp = a.cdDef; a.cdDef = def; }
}
function chainLightning(a) {
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const muzzle = muzzleOf(a, fwd, new THREE.Vector3());
  const tr = trace(eye, fwd, 70, a, false);
  playAt('chain', a);
  const end = eye.clone().addScaledVector(fwd, tr.t);
  bolt(muzzle, end, 0xffe14d, 0.1, 0.35, 9, 0.5);
  if (!tr.hits.length) { burst(end, 10, 4, [0xffe14d, 0xffffff], 0.4, 0.08); return; }
  const dmgs = [55, 40, 25], hit = new Set();
  let cur = tr.hits[0].a, from = end;
  for (let i = 0; i < 3 && cur; i++) {
    hit.add(cur);
    const c = centerOf(cur, new THREE.Vector3());
    if (i > 0) bolt(from, c, 0xffe14d, 0.09, 0.35, 8, 0.5);
    burst(c, 14, 5, [0xffe14d, 0xffffff], 0.4, 0.08);
    damage(cur, dmgs[i], a, SK.chain);
    from = c;
    let next = null, nd = 11;
    for (const o of G.actors) {
      if (!isEnemy(a, o) || hit.has(o)) continue;
      const d = centerOf(o, tC).distanceTo(c);
      if (d < nd && canSee(c, o)) { nd = d; next = o; }
    }
    cur = next;
  }
}
function flashStep(a) {
  let dx = a.lastWish.x, dz = a.lastWish.z;
  if (Math.hypot(dx, dz) < 0.1) { dx = -Math.sin(a.yaw); dz = -Math.cos(a.yaw); }
  const l = Math.hypot(dx, dz); dx /= l; dz /= l;
  const start = centerOf(a, new THREE.Vector3());
  let fx = a.pos.x, fz = a.pos.z, fy = a.pos.y;
  for (let s = 0.25; s <= 10; s += 0.25) {
    const nx = a.pos.x + dx * s, nz = a.pos.z + dz * s;
    if (anyOverlap(nx, a.pos.y + 0.6, nz)) break;
    const g = groundAt(nx, nz, a.pos.y + 0.6);
    fx = nx; fz = nz; fy = g !== null && g > a.pos.y ? g : a.pos.y;
  }
  a.pos.set(fx, fy, fz);
  a.vel.x = dx * RUN_SPEED; a.vel.z = dz * RUN_SPEED;
  a.st.blinkInv = 0.35;
  const end = centerOf(a, new THREE.Vector3());
  bolt(start, end, 0xffe14d, 0.12, 0.3, 6, 0.4);
  burst(start, 16, 4, [0xffe14d, 0xffffff], 0.4, 0.08);
  burst(end, 16, 4, [0xffe14d, 0xffffff], 0.4, 0.08);
  playAt('blink', a);
}
function thunderStrike(a) {
  const eye = eyeOf(a, new THREE.Vector3());
  let any = false;
  for (const o of G.actors) {
    if (!isEnemy(a, o) || o.pos.distanceTo(a.pos) > 45 || !canSee(eye, o)) continue;
    const c = centerOf(o, new THREE.Vector3());
    bolt(tC.set(c.x + rand(-2, 2), c.y + 28, c.z + rand(-2, 2)), c, 0xffe14d, 0.18, 0.3, 10, 1.2);
    burst(c, 18, 6, [0xffe14d, 0xffffff], 0.5, 0.1);
    flashLight(c, 0xffe14d, 150, 0.25);
    damage(o, 24, a, SK.thunder);
    any = true;
  }
  if (any) play('thunder', a.isPlayer ? null : a.pos, 0.7);
}
function deadeyeFire(a) {
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const d = new THREE.Vector3();
  let n = 0;
  for (const o of G.actors) {
    if (!isEnemy(a, o)) continue;
    const c = centerOf(o, new THREE.Vector3());
    d.copy(c).sub(eye);
    const dist = d.length();
    if (dist > 70 || d.dot(fwd) / dist < 0.6 || !canSee(eye, o)) continue;
    const side = n % 2 ? -1 : 1;
    beam(muzzleOf(a, fwd, tC, side), c, 0xff5f9a, 0.08, 0.5);
    beam(muzzleOf(a, fwd, tC, side), c, 0xffffff, 0.03, 0.4);
    burst(c, 20, 6, [0xff5f9a, 0x222222, 0xffffff], 0.5, 0.1);
    damage(o, 125, a, SK.deadeye);
    n++;
  }
  for (let i = 0; i < Math.max(2, n); i++) setTimeout(() => playAt('gun', a), i * 60);
  if (a.isPlayer) { VM.kick = 1.5; VM.kickL = 1.5; VM.flashT = 0.1; }
}
function makeVortex(at, owner) {
  const g = new THREE.Group();
  const cone = mesh(new THREE.CylinderGeometry(9, 1.2, 4, 40, 1, true), basic(0x3fa8ff, { opacity: 0.25, add: true, side: THREE.DoubleSide }), 0, 1.5, 0);
  const cone2 = mesh(new THREE.CylinderGeometry(6, 0.6, 3, 32, 1, true), basic(0x9fe8ff, { opacity: 0.3, add: true, side: THREE.DoubleSide }), 0, 1.2, 0);
  g.add(cone, cone2);
  const ground = groundAt(at.x, at.z, at.y + 0.5);
  g.position.set(at.x, ground ?? at.y, at.z);
  scene.add(g);
  G.vortices.push({ pos: g.position.clone(), owner, t: 4.5, r: 9, tick: 0, g, cone, cone2 });
  play('vortex', at);
}
function updateVortices(dt) {
  for (let i = G.vortices.length - 1; i >= 0; i--) {
    const v = G.vortices[i];
    v.t -= dt;
    if (v.hole) { updateBlackHole(v, dt, i); continue; }
    v.cone.rotation.y += dt * 4; v.cone2.rotation.y -= dt * 6;
    v.cone.material.opacity = Math.min(0.25, v.t * 0.2);
    for (let k = 0; k < 4; k++) {
      const ang = rand(0, Math.PI * 2), r = rand(1, v.r);
      spawnPart(tC.set(v.pos.x + Math.cos(ang) * r, v.pos.y + rand(0.2, 2.5), v.pos.z + Math.sin(ang) * r),
        tD.set(-Math.sin(ang) * 6 - Math.cos(ang) * 2, 0.5, Math.cos(ang) * 6 - Math.sin(ang) * 2), 0.6, 0.09, pick([0x3fa8ff, 0x9fe8ff, 0xffffff]));
    }
    v.tick -= dt;
    const doTick = v.tick <= 0;
    if (doTick) v.tick = 0.25;
    for (const a of G.actors) {
      if (!isEnemy(v.owner, a)) continue;
      const dx = v.pos.x - a.pos.x, dz = v.pos.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d > v.r || Math.abs(a.pos.y - v.pos.y) > 5) continue;
      const pull = (S) => S.bubble > 0 ? 0.4 : 1;
      a.vel.x += (dx / (d || 1)) * 42 * dt * pull(a.st) * knockMul(a);
      a.vel.z += (dz / (d || 1)) * 42 * dt * pull(a.st) * knockMul(a);
      if (doTick) damage(a, 12, v.owner, SK.vortex);
    }
    if (v.t <= 0) { // the whirlpool collapses into a crashing tidal wave
      scene.remove(v.g); G.vortices.splice(i, 1);
      tC.copy(v.pos); tC.y += 1;
      explode(tC.clone(), v.owner, 70, 7, 12, null, SK.vortex);
      boom(tC, 7, 0x3fa8ff, 0.5);
      burst(tC, 80, 12, [0x3fa8ff, 0x9fe8ff, 0xffffff], 1, 0.16, 0.5);
      ring(v.pos, 0x9fe8ff, 1, 9, 0.6, 0);
      play('bigBoom', v.pos);
    }
  }
}

function updateBlackHole(v, dt, i) {
  v.cone.rotation.z += dt * 5;
  v.cone2.scale.setScalar(3 + Math.sin(G.time * 12) * 0.3);
  for (let k = 0; k < 5; k++) { // stars spiralling in
    const ang = rand(0, Math.PI * 2), r = rand(3, v.r);
    const p = tC.set(v.pos.x + Math.cos(ang) * r, v.pos.y + rand(-2, 2), v.pos.z + Math.sin(ang) * r);
    spawnPart(p, tD.copy(v.pos).sub(p).multiplyScalar(1.6).add(bv.set(-Math.sin(ang) * 4, 0, Math.cos(ang) * 4)), 0.6, 0.08, pick([0xffffff, 0xb59bff, 0x6a8aff]));
  }
  for (const a of G.actors) {
    if (!isEnemy(v.owner, a)) continue;
    const d = centerOf(a, tC).sub(v.pos), dist = d.length();
    if (dist > v.r) continue;
    const pull = 34 * (a.st.bubble > 0 ? 0.4 : 1) * (0.5 + 0.5 * (1 - dist / v.r));
    if (!knockMul(a)) continue;
    a.vel.addScaledVector(d.normalize(), -pull * dt * knockMul(a));
    a.vel.y += dt * 8;
    a.grounded = false;
  }
  if (v.t > 0) return;
  scene.remove(v.g);
  G.vortices.splice(i, 1);
  explode(v.pos, v.owner, 130, 10, 14, null, SK.supernova);
  boom(v.pos, 10, 0xffffff, 0.5);
  boom(v.pos, 7, 0xb59bff, 0.8);
  burst(v.pos, 140, 16, [0xffffff, 0xb59bff, 0x6a8aff, 0xffd76a, 0xff9ad0], 1.3, 0.2, 0.1);
  ring(v.pos, 0xe8dcff, 1, 14, 0.8, 0);
  flashLight(v.pos, 0xd8ccff, 500, 0.7);
  play('bigBoom', v.pos);
}

/* per-frame status handling */
/* ---------------- elemental effects: burn, chill & freeze ---------------- */
function applyBurn(t, by, dur = 3) {
  if (!t.alive || t.char.id === 'fire' || t.tower) return;
  if (t.st.burn <= 0) t.st.burnTick = 0.5;
  t.st.burn = Math.max(t.st.burn, dur);
  t.st.burnBy = by;
}
function freeze(t, dur) {
  if (!t.alive || t.tower || (t.mob && t.mob.totem)) return;
  if (t.rival || (t.mob && (t.mob.boss || t.mob.mini))) dur *= 0.5;
  if (t.st.frozen <= 0) { burst(centerOf(t, tC), 24, 4, [0xbff4ff, 0xffffff, 0x7fd8ff], 0.6, 0.1); play('freeze', t.isPlayer ? null : t.pos, 0.7); }
  t.st.frozen = Math.max(t.st.frozen, dur);
  t.st.chill = 0;
  t.st.charm = 0; t.st.dash = 0;
  if (t.ai) t.windT = t.rushT = 0;
}
function addChill(t) {
  const S = t.st;
  if (!t.alive || S.frozen > 0 || S.frostImm > 0 || t.tower) return;
  S.chill = Math.min(5, S.chill + 1);
  S.chillT = 3;
  if (S.chill >= 5) { freeze(t, 1.2); S.frostImm = 4; }
}

/* ---------------- ground fields: fire patches, caramel, tornadoes ---------------- */
function makeField(kind, at, owner, vel = null) {
  const y = kind === 'tornado' ? at.y : (groundAt(at.x, at.z, at.y + 1) ?? at.y);
  const pos = new THREE.Vector3(at.x, y, at.z);
  const g = new THREE.Group();
  let r = 3.5, t = 4;
  if (kind === 'fire') {
    const d = mesh(new THREE.CircleGeometry(1, 28), basic(0xff5a1a, { opacity: 0.4, add: true, side: THREE.DoubleSide })); d.rotation.x = -Math.PI / 2; d.position.y = 0.06; g.add(d);
  } else if (kind === 'caramel') {
    r = 4; t = 5;
    const d = mesh(new THREE.CircleGeometry(1, 28), std(0xc8782a, { r: 0.15, m: 0.1, e: 0x5a2a0a, ei: 0.3 })); d.rotation.x = -Math.PI / 2; d.position.y = 0.05; g.add(d);
    for (let k = 0; k < 6; k++) { const b = mesh(new THREE.SphereGeometry(0.12, 8, 6), std(0xe8a050, { r: 0.1 }), rand(-0.7, 0.7), 0.05, rand(-0.7, 0.7)); b.scale.y = 0.4; g.add(b); }
  } else if (kind === 'garden') {
    r = 6; t = 5;
    const d = mesh(new THREE.CircleGeometry(1, 32), basic(0x8ad86a, { opacity: 0.35, add: true, side: THREE.DoubleSide })); d.rotation.x = -Math.PI / 2; d.position.y = 0.06; g.add(d);
    for (let k = 0; k < 14; k++) { // little flowers
      const fl = new THREE.Group(), x = rand(-0.85, 0.85), z = rand(-0.85, 0.85);
      fl.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 5), std(0x3a8a2a), 0, 0.17, 0));
      for (let q = 0; q < 5; q++) fl.add(mesh(new THREE.SphereGeometry(0.07, 6, 5), basic(pick([0xff9ac8, 0xffd0e8, 0xfff0a0, 0xffffff])), Math.cos(q * 1.256) * 0.08, 0.36, Math.sin(q * 1.256) * 0.08));
      fl.position.set(x, 0, z);
      fl.userData.sprout = true;
      g.add(fl);
    }
  } else if (kind === 'tornado') {
    r = 2.8; t = 3.5;
    for (let k = 0; k < 3; k++) {
      const c = mesh(new THREE.CylinderGeometry(1.1 - k * 0.25, 0.25, 4.2, 16, 1, true), basic(k ? 0xffffff : 0xd8ffb0, { opacity: 0.28 - k * 0.06, add: true, side: THREE.DoubleSide }), 0, 2.1, 0);
      c.scale.setScalar(1 + k * 0.15); g.add(c);
    }
  }
  if (kind !== 'tornado') g.children.forEach((c) => { if (c.userData.sprout) c.position.multiplyScalar(r); else if (!c.geometry.type.startsWith('Sphere')) c.scale.setScalar(r); else c.position.multiplyScalar(r); });
  g.position.copy(pos);
  scene.add(g);
  G.fields.push({ kind, pos, r, t, max: t, owner, g, tick: 0, vel: vel ? vel.clone() : null, hit: new Map() });
}
function updateFields(dt) {
  for (let i = G.fields.length - 1; i >= 0; i--) {
    const F = G.fields[i];
    F.t -= dt; F.tick -= dt;
    const doTick = F.tick <= 0;
    if (doTick) F.tick = F.kind === 'tornado' ? 0.35 : 0.5;
    if (F.vel) {
      F.pos.addScaledVector(F.vel, dt);
      const g = groundAt(F.pos.x, F.pos.z, F.pos.y + 2);
      if (g !== null && g > F.pos.y - 3) F.pos.y += (g - F.pos.y) * Math.min(1, dt * 8);
      F.g.position.copy(F.pos);
      F.g.children.forEach((c, k) => { c.rotation.y += dt * (8 + k * 3); });
    }
    if (F.kind === 'fire' && Math.random() < dt * 30) spawnPart(tC.set(F.pos.x + rand(-1, 1) * F.r * 0.7, F.pos.y + 0.2, F.pos.z + rand(-1, 1) * F.r * 0.7), bv.set(0, rand(1.5, 3), 0), 0.6, 0.1, pick([0xff5a1a, 0xffb03a, 0xffe060]));
    if (F.kind === 'tornado' && Math.random() < dt * 40) { const a = rand(0, 6.28); spawnPart(tC.set(F.pos.x + Math.cos(a) * 1.2, F.pos.y + rand(0, 4), F.pos.z + Math.sin(a) * 1.2), bv.set(-Math.sin(a) * 6, 1, Math.cos(a) * 6), 0.4, 0.06, pick([0xffffff, 0xd8ffb0])); }
    if (F.kind === 'garden') {
      if (doTick) for (const a of G.actors) if (a.alive && !isEnemy(F.owner, a) && flatDist(a.pos, F.pos) < F.r && Math.abs(a.pos.y - F.pos.y) < 2.5) { healActor(a, 6); if (Math.random() < 0.5) burst(centerOf(a, tC), 4, 2, [0xff9ac8, 0x8ad86a], 0.5, 0.07); }
      if (Math.random() < dt * 20) spawnPart(tC.set(F.pos.x + rand(-1, 1) * F.r * 0.7, F.pos.y + 0.2, F.pos.z + rand(-1, 1) * F.r * 0.7), bv.set(0, 1.2, 0), 1, 0.08, pick([0xff9ac8, 0xffd0e8, 0x8ad86a]));
    }
    for (const a of G.actors) {
      if (F.kind === 'garden' || !isEnemy(F.owner, a)) continue;
      const d = flatDist(a.pos, F.pos);
      if (d > F.r + a.hr || a.pos.y - F.pos.y > (F.kind === 'tornado' ? 6 : 1.5) || a.pos.y < F.pos.y - 1.5) continue;
      if (F.kind === 'fire') { if (doTick) applyBurn(a, F.owner, 2); }
      else if (F.kind === 'caramel') { a.st.sticky = 0.3; if (doTick) damage(a, 3, F.owner, SK.caramel); }
      else if (F.kind === 'tornado') {
        const km = knockMul(a);
        if (km > 0) {
          a.vel.x += ((F.pos.x - a.pos.x) * 6 + F.vel.x * 2) * dt * km;
          a.vel.z += ((F.pos.z - a.pos.z) * 6 + F.vel.z * 2) * dt * km;
          if (a.pos.y < F.pos.y + 3.5) a.vel.y = Math.max(a.vel.y, 7 * km);
          a.grounded = false; a.padFlight = false;
        }
        if (doTick) damage(a, 9, F.owner, SK.tornado);
      }
    }
    const f = F.t / F.max;
    if (F.kind !== 'tornado') F.g.children[0].material.opacity = (F.kind === 'fire' ? 0.4 : F.kind === 'garden' ? 0.35 : 1) * Math.min(1, f * 3);
    if (F.kind === 'caramel') F.g.children[0].material.transparent = true;
    if (F.t <= 0) { scene.remove(F.g); G.fields.splice(i, 1); }
  }
}

/* ---------------- Yuki's ice walls (real, temporary collision boxes) ---------------- */
function raiseIceWall(a) {
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const tr = trace(eye, fwd, 14, a, false);
  const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
  const dist = clamp(tr.t - 1.5, 3, 12);
  const cx = a.pos.x + fx * dist, cz = a.pos.z + fz * dist;
  const y = groundAt(cx, cz, a.pos.y + 2.5) ?? a.pos.y;
  const along = Math.abs(fx) > Math.abs(fz) ? 'z' : 'x', half = 3.5, th = 0.5, h = 3.2;
  const box = along === 'x'
    ? { minX: cx - half, maxX: cx + half, minZ: cz - th, maxZ: cz + th, minY: y, maxY: y + h, mat: 'ice', temp: true }
    : { minX: cx - th, maxX: cx + th, minZ: cz - half, maxZ: cz + half, minY: y, maxY: y + h, mat: 'ice', temp: true };
  W.boxes.push(box);
  const m = mesh(new THREE.BoxGeometry(box.maxX - box.minX, h, box.maxZ - box.minZ), new THREE.MeshStandardMaterial({ color: 0xcff4ff, emissive: 0x5ab8ff, emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75 }), cx, y + h / 2, cz);
  m.castShadow = true;
  m.scale.y = 0.05;
  scene.add(m);
  G.walls.push({ box, m, t: 6 });
  burst(new THREE.Vector3(cx, y + 1, cz), 40, 6, [0xbff4ff, 0xffffff], 0.8, 0.12, 0.4);
  play('freeze', a.isPlayer ? null : new THREE.Vector3(cx, y, cz));
}
function updateWalls(dt) {
  for (let i = G.walls.length - 1; i >= 0; i--) {
    const w = G.walls[i];
    w.t -= dt;
    w.m.scale.y = Math.min(1, w.m.scale.y + dt * 6);
    if (w.t < 0.6) w.m.material.opacity = 0.75 * (w.t / 0.6);
    if (w.t <= 0) {
      const k = W.boxes.indexOf(w.box);
      if (k >= 0) W.boxes.splice(k, 1);
      burst(w.m.position, 30, 5, [0xbff4ff, 0xffffff], 0.6, 0.1, 0.8);
      scene.remove(w.m);
      G.walls.splice(i, 1);
    }
  }
}

/* ---------------- Mochi's candies ---------------- */
function dropCandy(pos, owner) {
  const g = new THREE.Group();
  const col = pick([0xff5f9a, 0x8ad8ff, 0xffd76a, 0xb8f060, 0xf8a0ff]);
  g.add(mesh(new THREE.SphereGeometry(0.22, 12, 10), std(col, { r: 0.2, e: col, ei: 0.4 })));
  for (const sx of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.14, 0.22, 8), std(col, { r: 0.2 }), sx * 0.3, 0, 0); w.rotation.z = sx * Math.PI / 2; g.add(w); }
  const y = groundAt(pos.x, pos.z, pos.y + 1) ?? pos.y;
  g.position.set(pos.x, y + 0.6, pos.z);
  scene.add(g);
  G.candies.push({ pos: g.position, g, t: 12, owner });
}
function updateCandies(dt) {
  for (let i = G.candies.length - 1; i >= 0; i--) {
    const c = G.candies[i];
    c.t -= dt;
    c.g.rotation.y += dt * 3;
    c.g.position.y += Math.sin(G.time * 4 + i) * dt * 0.3;
    c.g.visible = c.t > 2 || Math.floor(c.t * 8) % 2 === 0;
    let got = null;
    for (const a of G.actors) {
      if (!a.alive || a.mob || (a !== c.owner && !(G.def && a.team === c.owner.team))) continue;
      if (a.pos.distanceTo(tC.copy(c.pos).setY(c.pos.y - 0.6)) < 1.4) { got = a; break; }
    }
    if (got) {
      healActor(got, 15);
      got.st.speed = Math.max(got.st.speed, 1.5);
      burst(c.pos, 16, 3, [0xff5f9a, 0xffffff, 0x8ad8ff], 0.5, 0.08);
      playAt('pickup', got, 0.6);
    }
    if (got || c.t <= 0) { scene.remove(c.g); G.candies.splice(i, 1); }
  }
}

/* ---------------- Kanon's songs ---------------- */
function songTick(a, dt) {
  const S = a.st;
  a.songT = (a.songT || 0) - dt;
  if (a.songT > 0) return;
  a.songT = 0.25;
  const live = S.concert > 0, r = live ? 24 : 12, mul = live ? 2 : 1;
  for (const o of G.actors) {
    if (!o.alive || o.mob || o.team !== a.team || o.pos.distanceTo(a.pos) > r) continue;
    if (a.song === 'heal') healActor(o, 6 * 0.25 * mul);
    else { o.st.valor = 0.4; o.st.valorMul = live ? 1.4 : 1.2; }
  }
  a.beatT = (a.beatT || 0) - 0.25;
  if (a.beatT <= 0) {
    a.beatT = 1;
    ring(a.pos, a.song === 'heal' ? 0x9effa0 : 0xff70e0, r * 0.3, r, 0.7);
    if (live) { // the beat drops on every enemy in the crowd
      for (const o of G.actors) {
        if (!isEnemy(a, o) || o.pos.distanceTo(a.pos) > r) continue;
        damage(o, 10, a, SK.beat);
        burst(centerOf(o, tC), 6, 3, [0xff70e0, 0x5ad0ff], 0.4, 0.07);
      }
      playAt('note', a, 0.8);
    }
  }
  if (Math.random() < 0.6) spawnPart(tC.set(a.pos.x + rand(-1.5, 1.5), a.pos.y + rand(1, 2.4), a.pos.z + rand(-1.5, 1.5)), bv.set(0, 1.2, 0), 0.9, 0.08, a.song === 'heal' ? 0x9effa0 : pick([0xff70e0, 0x5ad0ff]));
}

/* ---------------- Sora's hurricane ---------------- */
function hurricaneTick(a, dt) {
  a.hurT = (a.hurT || 0) - dt;
  const doTick = a.hurT <= 0;
  if (doTick) a.hurT = 0.3;
  for (const o of G.actors) {
    if (!isEnemy(a, o)) continue;
    const dx = a.pos.x - o.pos.x, dz = a.pos.z - o.pos.z, d = Math.hypot(dx, dz);
    if (d > 8 || Math.abs(o.pos.y - a.pos.y) > 7) continue;
    const km = knockMul(o);
    if (km > 0) {
      o.vel.x += (dx / (d || 1) * 10 - dz / (d || 1) * 14) * dt * km;
      o.vel.z += (dz / (d || 1) * 10 + dx / (d || 1) * 14) * dt * km;
      if (o.pos.y < a.pos.y + 2) o.vel.y = Math.max(o.vel.y, 5 * km);
      o.grounded = false;
    }
    if (doTick) damage(o, 11, a, SK.hurricane);
  }
  for (let k = 0; k < 4; k++) {
    const ang = rand(0, 6.28), r = rand(1.5, 8);
    spawnPart(tC.set(a.pos.x + Math.cos(ang) * r, a.pos.y + rand(-1, 4), a.pos.z + Math.sin(ang) * r), bv.set(-Math.sin(ang) * 9, 2, Math.cos(ang) * 9), 0.5, 0.08, pick([0xffffff, 0xd8ffb0, 0xb8f060]));
  }
}

/* ---------------- Momo's familiars ---------------- */
const FAM_MAX = 3, FAM_CAP = 6, FAM_LIFE = 22, FAM_COLORS = [0x8ff0c0, 0xffb6dd, 0xb99bff, 0x7fe7ff, 0xffd76a, 0xffffff];
const familiarsOf = (a) => G.familiars.filter((f) => f.owner === a && !f.big);
function familiarMesh(color, big) {
  const g = new THREE.Group();
  const body = mesh(GEO.sphere, std(color, { r: 0.4, e: color, ei: 0.6 }), 0, 0, 0); body.scale.set(0.16, 0.15, 0.2);
  const head = mesh(GEO.sphere, std(color, { r: 0.4, e: color, ei: 0.6 }), 0, 0.08, -0.14); head.scale.setScalar(0.1);
  const beak = mesh(new THREE.ConeGeometry(0.035, 0.08, 6), basic(0xffb04a), 0, 0.07, -0.25); beak.rotation.x = -Math.PI / 2;
  g.add(body, head, beak);
  for (const sx of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.018, 6, 6), basic(0x2a1238), sx * 0.05, 0.11, -0.22));
  const wingMat = basic(big ? 0xffd23f : 0xffffff, { opacity: 0.85, side: THREE.DoubleSide });
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.1, 0.04, 0);
    const w = mesh(GEO.heart, wingMat, sx * 0.17, 0, 0.02); w.scale.set(0.16, 0.1, 0.02); w.rotation.set(Math.PI / 2, 0, sx * 1.2);
    pivot.add(w);
    g.add(pivot);
    wings.push(pivot);
  }
  const halo = mesh(GEO.sphere, basic(color, { opacity: 0.25, add: true }), 0, 0, 0); halo.scale.setScalar(0.32);
  g.add(halo);
  if (big) { // phoenix tail plumes
    for (let k = -2; k <= 2; k++) {
      const t = mesh(new THREE.ConeGeometry(0.05, 0.5, 6), basic(k % 2 ? 0xffd23f : 0xff5a2a, { opacity: 0.85, add: true }), k * 0.05, -0.02, 0.4);
      t.rotation.x = Math.PI / 2 + 0.3; t.rotation.z = k * 0.25; g.add(t);
    }
    g.scale.setScalar(4);
  }
  return { group: g, wings };
}
function summonFamiliar(owner, big = false) {
  const color = big ? 0xff8a2a : FAM_COLORS[G.familiars.length % FAM_COLORS.length];
  const m = familiarMesh(color, big);
  const pos = centerOf(owner, new THREE.Vector3()).add(tv.set(rand(-0.5, 0.5), big ? 3 : 0.8, rand(-0.5, 0.5)));
  m.group.position.copy(pos);
  scene.add(m.group);
  G.familiars.push({ owner, big, color, pos, vel: new THREE.Vector3(), life: big ? 12 : FAM_LIFE, shotT: rand(0.3, 0.8), thinkT: 0, ang: rand(0, Math.PI * 2), target: null, m, flap: rand(0, 6) });
  burst(pos, big ? 60 : 14, big ? 8 : 3, big ? [0xff8a2a, 0xffd23f, 0xffffff] : [color, 0xffffff], 0.6, big ? 0.16 : 0.07);
  if (big) { ring(owner.pos, 0xff8a2a, 0.5, 9, 0.8); flashLight(pos, 0xff8a2a, 300, 0.5); }
  else playAt('chirp', owner, 0.7);
}
function famTarget(f) {
  const o = f.owner, range = f.big ? 40 : 26;
  if (o.focus && o.focus.alive && G.time < o.focusT && o.focus.pos.distanceTo(f.pos) < range + 6 && canSee(f.pos, o.focus)) return o.focus;
  let best = null, bd = range;
  for (const a of G.actors) {
    if (!isEnemy(o, a) || a.st.invis > 0) continue;
    const d = a.pos.distanceTo(o.pos);
    if (d < bd && canSee(f.pos, a)) { bd = d; best = a; }
  }
  return best;
}
function updateFamiliars(dt) {
  const goal = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = G.familiars.length - 1; i >= 0; i--) {
    const f = G.familiars[i], o = f.owner;
    f.life -= dt;
    if (!o.alive || f.life <= 0 || !G.actors.includes(o)) {
      burst(f.pos, f.big ? 50 : 10, f.big ? 7 : 3, [f.color, 0xffffff], 0.5, f.big ? 0.14 : 0.06);
      scene.remove(f.m.group);
      G.familiars.splice(i, 1);
      continue;
    }
    f.thinkT -= dt; f.shotT -= dt;
    if (f.thinkT <= 0) { f.thinkT = rand(0.25, 0.4); f.target = famTarget(f); }
    const tgt = f.target && f.target.alive ? f.target : null;
    f.ang += dt * (f.big ? 0.9 : 1.8);
    const idx = G.familiars.indexOf(f);
    if (o.st.guard > 0 && !f.big) goal.set(o.pos.x + Math.cos(f.ang * 2 + idx) * 1.1, o.pos.y + 1.2 + Math.sin(f.ang * 3) * 0.3, o.pos.z + Math.sin(f.ang * 2 + idx) * 1.1);
    else if (tgt) {
      const r = f.big ? 8 : 3.5 + (idx % 3);
      goal.set(tgt.pos.x + Math.cos(f.ang + idx * 2.1) * r, tgt.pos.y + (f.big ? 8 : 2.6) + Math.sin(f.ang * 2) * 0.5, tgt.pos.z + Math.sin(f.ang + idx * 2.1) * r);
    } else {
      const r = f.big ? 5 : 1.4;
      goal.set(o.pos.x + Math.cos(f.ang + idx * 2.1) * r, o.pos.y + (f.big ? 6 : 2.3) + Math.sin(f.ang * 2 + idx) * 0.25, o.pos.z + Math.sin(f.ang + idx * 2.1) * r);
    }
    dir.copy(goal).sub(f.pos);
    const want = dir.multiplyScalar(4);
    if (want.length() > 22) want.setLength(22);
    f.vel.lerp(want, Math.min(1, dt * 5));
    f.pos.addScaledVector(f.vel, dt);
    if (tgt && f.shotT <= 0 && f.pos.distanceTo(tgt.pos) < (f.big ? 45 : 28)) {
      const cfg = f.big ? SK.phoenixFire : SK.famShot;
      f.shotT = (f.big ? 0.45 : 0.85) * (o.st.form > 0 ? 0.6 : 1) * rand(0.85, 1.15);
      const aim = centerOf(tgt, new THREE.Vector3()).addScaledVector(tgt.vel, f.pos.distanceTo(tgt.pos) / cfg.speed * 0.6);
      dir.copy(aim).sub(f.pos).normalize();
      spawnProjAt(o, cfg, f.pos, dir.multiplyScalar(cfg.speed));
      if (f.big) play('pop', f.pos, 0.4);
    }
    // visuals
    const G2 = f.m.group;
    G2.position.copy(f.pos);
    const look = tgt ? centerOf(tgt, tC) : tC.copy(f.pos).add(f.vel);
    if (look.distanceToSquared(f.pos) > 0.01) G2.rotation.y = Math.atan2(-(look.x - f.pos.x), -(look.z - f.pos.z));
    f.flap += dt * (f.big ? 9 : 22);
    f.m.wings[0].rotation.z = Math.sin(f.flap) * 0.7;
    f.m.wings[1].rotation.z = -Math.sin(f.flap) * 0.7;
    if (f.life < 3) G2.visible = Math.floor(f.life * 8) % 2 === 0;
    if (Math.random() < dt * (f.big ? 40 : 6)) spawnPart(f.pos, bv.set(rand(-0.3, 0.3), rand(-0.6, -0.1), rand(-0.3, 0.3)), f.big ? 0.8 : 0.4, f.big ? 0.14 : 0.04, f.big ? pick([0xff8a2a, 0xffd23f]) : f.color);
  }
}

function updateStatus(a, dt) {
  const S = a.st;
  for (const k of ['charm', 'bubble', 'invis', 'speed', 'parry', 'blinkInv', 'soak', 'guard', 'empower', 'frozen', 'frostImm', 'sticky', 'skate', 'valor', 'concert', 'hurricane', 'sleep', 'sleepGrace', 'pound', 'pounce', 'wheel', 'frenzy', 'comet', 'iron', 'limit', 'slow', 'nap', 'scope', 'swallow', 'finale', 'court', 'charge', 'cranes', 'clinic', 'scales', 'miasma', 'reflect', 'feral', 'viral', 'blizz', 'riposte', 'starry', 'shieldWall', 'armory']) if (S[k] > 0) S[k] = Math.max(0, S[k] - dt);
  if (S.poison > 0) { S.poison -= dt; poisonTick(a, dt); }
  if (a.cata > 0 && G.time > (a.cataT || 0)) a.cata = 0;
  if (S.chill > 0 && (S.chillT -= dt) <= 0) { S.chill--; S.chillT = 0.8; }
  if (S.burn > 0) {
    S.burn -= dt; S.burnTick -= dt;
    if (S.burnTick <= 0) {
      S.burnTick = 0.5;
      const by = S.burnBy;
      damage(a, 4, by && by !== a ? by : null, SK.burn);
      if (by && by.alive && by.char.id === 'fire') healActor(by, 2);
    }
  }
  if (a.char.id === 'idol' && !a.mob) songTick(a, dt);
  if (!a.mob && !a.tower) charTick(a, dt);
  if (a.st.sleep > 0 && Math.random() < dt * 3) spawnPart(tC.set(a.pos.x + 0.2, a.pos.y + a.hh + 0.4, a.pos.z), bv.set(0.3, 0.9, 0), 1.2, 0.12, 0xe8e0ff);
  if (S.hurricane > 0) hurricaneTick(a, dt);
  if (S.shieldT > 0) { S.shieldT -= dt; if (S.shieldT <= 0) S.shield = 0; }
  if (a.char.id === 'cosmic' && G.time - a.lastHurtT > 3 && a.health < a.char.hp) a.health = Math.min(a.char.hp, a.health + 6 * dt);
  if (a.char.id === 'summon') {
    a.famT -= dt * (S.form > 0 ? 2 : 1);
    if (a.famT <= 0) { a.famT = 5; if (familiarsOf(a).length < FAM_MAX) summonFamiliar(a); }
  }
  a.histT -= dt;
  if (a.histT <= 0 && a.grounded) { // breadcrumbs for Astral Rewind (only safe, grounded spots)
    a.histT = 0.1;
    a.hist.push({ x: a.pos.x, y: a.pos.y, z: a.pos.z, hp: a.health });
    if (a.hist.length > 30) a.hist.shift();
  }
  if (S.heal > 0) {
    S.heal -= dt;
    a.health = Math.min(a.char.hp + (S.form > 0 ? 150 : 0), a.health + S.healRate * dt);
  }
  if (S.thunder > 0) {
    S.thunder -= dt;
    S.thunderTick -= dt;
    if (S.thunderTick <= 0) { S.thunderTick = 0.75; thunderStrike(a); }
  }
  if (S.deadeye > 0) {
    S.deadeye -= dt;
    if (S.deadeye <= 0) deadeyeFire(a);
  }
  if (S.transforming > 0) {
    S.transforming -= dt;
    a.vel.set(0, 0, 0);
    a.yaw += dt * 9;
    if (S.transforming <= 0) finishTransform(a);
  }
  if (S.form > 0) {
    S.form -= dt;
    if (S.form <= 0) {
      if (a.isPlayer) centerMsg('Ultimate Form faded...', 1.5);
      burst(centerOf(a, tC), 30, 4, 'rainbow', 0.6, 0.08);
    }
  }
  // cooldowns (3x faster in ultimate form), passive ult charge
  const cdRate = (S.form > 0 ? 3 : 1) * (a.char.id === 'clock' ? 1.2 : 1) * (G.def && G.def.event && G.def.event.id === 'silence' && !isFoe(a) ? 0.55 : 1); // Kurumi's Haste
  a.cdOff = Math.max(0, a.cdOff - dt * cdRate);
  a.cdDef = Math.max(0, a.cdDef - dt * cdRate);
  a.cdSp = Math.max(0, (a.cdSp || 0) - dt * cdRate);
  if (S.form <= 0 && !a.guard) a.ult = Math.min(100, a.ult + (dt * 100 * (G.def && !isFoe(a) ? modVal('ult') : 1)) / ULT_IDLE_TIME);
  // little particle cues
  S.fxT -= dt;
  if (S.fxT <= 0) {
    S.fxT = 0.12;
    const c = centerOf(a, tC);
    if (S.charm > 0) spawnPart(tD.set(c.x + rand(-0.3, 0.3), c.y + 1.1, c.z + rand(-0.3, 0.3)), bv.set(0, 1, 0), 0.6, 0.1, 0xff5fa8);
    if (S.burn > 0) spawnPart(tD.set(c.x + rand(-0.4, 0.4), c.y + rand(-0.6, 0.6), c.z + rand(-0.4, 0.4)), bv.set(0, 2.5, 0), 0.5, 0.1, pick([0xff5a1a, 0xffb03a]));
    if (S.chill > 0 || S.frozen > 0) spawnPart(tD.set(c.x + rand(-0.5, 0.5), c.y + rand(-0.6, 0.8), c.z + rand(-0.5, 0.5)), bv.set(0, -0.5, 0), 0.6, 0.06, 0xbff4ff);
    if (S.soak > 0) spawnPart(tD.set(c.x + rand(-0.4, 0.4), c.y + rand(-0.5, 0.6), c.z + rand(-0.4, 0.4)), bv.set(0, -2, 0), 0.4, 0.06, 0x5fc8ff);
    if (S.heal > 0) spawnPart(tD.set(c.x + rand(-0.6, 0.6), c.y - 0.8, c.z + rand(-0.6, 0.6)), bv.set(0, 2, 0), 0.8, 0.08, pick([0xff7ac3, 0x9effa0]));
    if (S.thunder > 0) spawnPart(tD.copy(c).add(bv.set(rand(-0.6, 0.6), rand(-0.8, 0.8), rand(-0.6, 0.6))), bv.set(0, 0, 0), 0.2, 0.08, 0xffe14d);
    if (S.deadeye > 0) spawnPart(tD.copy(c).add(bv.set(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5))), bv.set(0, 0, 0), 0.3, 0.06, 0xff5f9a);
    if (S.invis > 0 && !a.isPlayer && Math.random() < 0.3) spawnPart(tD.copy(c).add(bv.set(rand(-0.4, 0.4), rand(-0.8, 0.8), rand(-0.4, 0.4))), bv.set(0, 0.3, 0), 0.4, 0.04, 0x8866aa);
    if (S.form > 0) for (let k = 0; k < 2; k++) spawnPart(tD.copy(c).add(bv.set(rand(-0.7, 0.7), rand(-1, 1), rand(-0.7, 0.7))), bv.set(0, 1.2, 0), 0.7, 0.07, pick([a.color, 0xffd76a, 0xffffff]));
  }
}

/* ---------------- movement physics ---------------- */
function overlaps(x, y, z, b) {
  return x + PR > b.minX && x - PR < b.maxX && z + PR > b.minZ && z - PR < b.maxZ && y + PH > b.minY && y < b.maxY;
}
function anyOverlap(x, y, z) {
  for (const b of W.boxes) if (overlaps(x, y, z, b)) return true;
  return false;
}
function moveActor(a, dt) {
  if (!Number.isFinite(a.vel.x + a.vel.y + a.vel.z)) a.vel.set(0, 0, 0); // never let a stray NaN fling anyone into the void
  if (a.alive && !Number.isFinite(a.health)) a.health = maxHp(a) * 0.5;
  const p = a.pos, v = a.vel, wasGrounded = a.grounded;
  p.x += v.x * dt;
  for (const b of W.boxes) {
    if (!overlaps(p.x, p.y, p.z, b)) continue;
    if (wasGrounded && b.maxY - p.y <= STEP && !anyOverlap(p.x, b.maxY + 0.001, p.z)) { p.y = b.maxY + 0.001; continue; }
    const l = p.x + PR - b.minX, r = b.maxX - (p.x - PR);
    p.x = l < r ? b.minX - PR - 1e-4 : b.maxX + PR + 1e-4;
    v.x = 0;
  }
  p.z += v.z * dt;
  for (const b of W.boxes) {
    if (!overlaps(p.x, p.y, p.z, b)) continue;
    if (wasGrounded && b.maxY - p.y <= STEP && !anyOverlap(p.x, b.maxY + 0.001, p.z)) { p.y = b.maxY + 0.001; continue; }
    const l = p.z + PR - b.minZ, r = b.maxZ - (p.z - PR);
    p.z = l < r ? b.minZ - PR - 1e-4 : b.maxZ + PR + 1e-4;
    v.z = 0;
  }
  p.y += v.y * dt;
  a.grounded = false;
  for (const b of W.boxes) {
    if (!overlaps(p.x, p.y, p.z, b)) continue;
    const up = b.maxY - p.y, down = p.y + PH - b.minY;
    if (up < down) { p.y = b.maxY; if (v.y < 0) v.y = 0; a.grounded = true; }
    else { p.y = b.minY - PH; if (v.y > 0) v.y = 0; }
  }
}
function accelerate(v, wx, wz, speed, accel, dt) {
  const cur = v.x * wx + v.z * wz, add = speed - cur;
  if (add <= 0) return;
  const acc = Math.min(accel * speed * dt, add);
  v.x += acc * wx;
  v.z += acc * wz;
}
function moveSpeed(a) {
  const S = a.st;
  return RUN_SPEED * a.char.speed * (a.ai ? a.ai.diff.speed : 1) * (S.speed > 0 ? 1.3 : 1) * (S.form > 0 ? 1.25 : 1)
    * (S.parry > 0 ? 0.5 : 1) * (S.deadeye > 0 ? 0.35 : 1) * (S.charm > 0 ? 0.35 : 1) * (S.soak > 0 ? 0.75 : 1) * (S.empower > 0 ? 1.25 : 1)
    * (S.skate > 0 ? 1.45 : (1 - 0.08 * S.chill) * (S.sticky > 0 ? 0.4 : 1)) * (S.frozen > 0 || S.sleep > 0 ? 0 : 1) * (S.hurricane > 0 ? 1.2 : 1) * (S.frenzy > 0 ? 1.4 : 1) * (1 + 0.02 * (a.powerN || 0)) * (S.limit > 0 ? 1.2 : 1) * (S.feral > 0 ? 1.25 : 1) * (S.blizz > 0 ? 1.2 : 1) * (a.oathbroken ? 1.3 : 1) * (a.raid && a.raid.buff && a.raid.buff.speed || 1) * (G.def && G.def.hasteWave === G.def.wave && !isFoe(a) ? 1.2 : 1) * (G.def && !isFoe(a) ? modVal('speed') : 1)
    * (S.slow > 0 ? 0.85 : 1) * (S.scope > 0 ? 0.55 : 1) * (S.nap > 0 ? 0.3 : 1) * (1 + 0.03 * (a.fans || 0)) * (a.char.id === 'vamp' ? (a.health < maxHp(a) * 0.5 ? 1.2 : 1.1) : a.char.id === 'lightning' ? 1.08 : 1);
}
function stepActor(a, wx, wz, jump, dt) {
  const v = a.vel, S = a.st;
  a.lastWish.x = wx; a.lastWish.z = wz;
  if (S.transforming > 0) {
    // float gently upward while transforming
    a.pos.y += dt * 0.6;
    a.grounded = false;
    return;
  }
  if (S.dash > 0) {
    S.dash -= dt;
    v.set(S.dashDir.x * 55, 0, S.dashDir.z * 55);
    const n = 8;
    for (let i = 0; i < n; i++) moveActor(a, dt / n);
    for (const o of G.actors) {
      if (!isEnemy(a, o) || S.dashHit.has(o)) continue;
      if (o.pos.distanceTo(a.pos) < 1.8) {
        S.dashHit.add(o);
        damage(o, 55, a, SK.dash, tB.copy(S.dashDir).setY(0.4).multiplyScalar(6));
        burst(centerOf(o, tC), 16, 5, [0xff2a3a, 0xffffff], 0.4, 0.1);
      }
    }
    spawnPart(centerOf(a, tC), bv.set(0, 0, 0), 0.35, 0.12, pick([0xff2a3a, 0xffffff]));
    if (S.dash <= 0) { v.x = S.dashDir.x * RUN_SPEED; v.z = S.dashDir.z * RUN_SPEED; }
    return;
  }
  const speed = moveSpeed(a);
  if (S.frozen > 0 || S.sticky > 0) jump = false;
  const pressed = jump && !a.jumpPrev;
  a.jumpPrev = jump;
  const windy = a.char.id === 'wind';
  if (a.grounded) a.airJumps = 1;
  if (jump && a.grounded && S.charm <= 0) {
    v.y = JUMP_VEL * (a.char.id === 'moon' ? 1.12 : 1);
    a.grounded = false;
    if (a.isPlayer) play('jump', null, 0.6);
  } else if (windy && pressed && !a.grounded && a.airJumps > 0 && S.charm <= 0 && S.hurricane <= 0) { // Tailwind: a double jump
    a.airJumps--;
    v.y = JUMP_VEL * 0.95;
    a.padFlight = false;
    burst(tC.set(a.pos.x, a.pos.y + 0.2, a.pos.z), 14, 3, [0xffffff, 0xd8ffb0], 0.4, 0.07);
    playAt('wind', a, 0.5);
  }
  if (a.grounded) {
    const sp = Math.hypot(v.x, v.z);
    if (sp > 0) {
      const drop = Math.max(sp, STOP_SPEED) * FRICTION * dt;
      const ns = Math.max(sp - drop, 0) / sp;
      v.x *= ns; v.z *= ns;
    }
    accelerate(v, wx, wz, speed, ACCEL_GROUND, dt);
  } else if (!a.padFlight || a.isPlayer) {
    accelerate(v, wx, wz, speed, ACCEL_AIR, dt);
  }
  v.y -= GRAVITY * dt * (a.char.id === 'moon' && S.pound <= 0 ? 0.78 : 1);
  if (windy && !a.grounded) {
    if (S.hurricane > 0) v.y = jump ? Math.min(v.y + 30 * dt, 6) : Math.max(v.y, -1.5); // fly!
    else if (jump && v.y < -2.5) v.y = -2.5; // glide
  }
  const sp = Math.hypot(v.x, v.y, v.z);
  const n = clamp(Math.ceil((sp * dt) / 0.2), 1, 10);
  for (let i = 0; i < n; i++) moveActor(a, dt / n);
  if (a.grounded) a.padFlight = false;
}
function charmWish(a) {
  const by = a.st.charmBy;
  if (!by || !by.alive) return [0, 0];
  const dx = by.pos.x - a.pos.x, dz = by.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1;
  return d < 2 ? [0, 0] : [dx / d, dz / d];
}
function checkPads(a) {
  if (a.padCd > 0 || !a.grounded) return;
  for (const p of W.pads) {
    if (Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < 1.1 && Math.abs(a.pos.y - p.y) < 0.4) {
      const apex = Math.max(p.y, p.ty) + 4;
      const vy = Math.sqrt(2 * GRAVITY * (apex - a.pos.y));
      const T = vy / GRAVITY + Math.sqrt((2 * (apex - p.ty)) / GRAVITY);
      a.vel.set((p.tx - a.pos.x) / T, vy, (p.tz - a.pos.z) / T);
      a.grounded = false;
      a.padFlight = true;
      a.padCd = 0.6;
      burst(tv.set(p.x, p.y + 0.3, p.z), 20, 4, 'rainbow', 0.6, 0.08);
      playAt('pad', a, 0.8);
      return;
    }
  }
}

/* ---------------- bots ---------------- */
function nearestPickup(b, test) {
  let best = null, bd = Infinity;
  for (const p of G.pickups) {
    if (p.timer > 0 || !test(p.kind)) continue;
    const d = p.pos.distanceTo(b.pos);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function planPath(b) {
  const ai = b.ai;
  let goal = null;
  if (ai.forceRandom) { goal = pick(W.nodes); ai.forceRandom = false; }
  else if (b.rival && G.def) { // rivals hunt the nearest magical girl, or go for the crystal
    const girls = G.actors.filter((o) => o.alive && !isFoe(o)).sort((x, y) => x.pos.distanceTo(b.pos) - y.pos.distanceTo(b.pos));
    goal = girls.length ? (Math.random() < 0.75 ? girls[0] : pick(girls)).pos : G.def.crystal.pos.clone().add(tv.set(rand(-8, 8), 0, rand(-8, 8)));
  }
  else if (b.hunter && G.def && G.actors.some((o) => o.rival && o.alive)) goal = G.actors.filter((o) => o.rival && o.alive).sort((x, y) => x.pos.distanceTo(b.pos) - y.pos.distanceTo(b.pos))[0].pos;
  else if (b.intercept && G.def) goal = squadCentre(b.intercept).add(tv.set(rand(-2, 2), 0, rand(-2, 2))); // cutting off a kill squad
  else if (b.raid && G.def) goal = b.raid.state === 'gather' ? b.raid.rally.clone().add(tv.set(rand(-2, 2), 0, rand(-2, 2))) : b.raid.target.pos.clone().add(tv.set(rand(-2.5, 2.5), 0, rand(-2.5, 2.5))); // the strike team
  else if (G.def && b.fallbackT > G.time && !b.raid) goal = G.def.crystal.pos.clone().add(tv.set(rand(-6, 6), 0, rand(-6, 6))); // the Commander's fall-back order
  else if (G.def && b.buildOrder && !b.raid) { if (b.buildOrder.alive || G.time > b.buildOrderT) b.buildOrder = null; else goal = b.buildOrder.pos.clone().add(tv.set(rand(-1, 1), 0, rand(-1, 1))); } // ordered to raise a fallen tower
  if (goal) {}
  else if (b.homeGuard && G.def && !ai.retreat) goal = G.def.crystal.pos.clone().add(tv.set(rand(-9, 9), 0, rand(-9, 9))); // held back to guard the shrine while the strike team is out
  else if (b.commander && G.def) goal = G.def.crystal.pos.clone().add(tv.set(rand(-4, 4), 0, rand(-4, 4))); // she holds the line at the shrine
  else if (G.zone && Math.hypot(b.pos.x, b.pos.z) > G.zone.r * 0.7) goal = W.nodes[W.centerNode];
  else if (G.prism && G.prism.active && b.health > 35 && Math.random() < 0.8) goal = prismPos();
  else if (G.def && ai.retreat) goal = G.def.crystal.pos.clone().add(tv.set(rand(-3, 3), 0, rand(-3, 3)));
  else if (G.def) { // defend: intercept nightmares, prioritising the ones closest to the crystal
    const mobs = G.actors.filter((o) => isFoe(o) && o.alive && !isConstruct(o)); // constructs are only hunted by a proper strike team
    const C = G.def.crystal.pos, ruin = G.def.towers.find((T) => !T.alive);
    const rival = G.actors.find((o) => o.rival && o.alive);
    const calm = !mobs.some((o) => o.mob && flatDist(o.pos, C) < 12);
    if (G.def.totem && G.def.totem.alive && Math.random() < 0.45) goal = G.def.totem.pos;
    else if (rival && Math.random() < (calm ? 0.85 : 0.6)) goal = rival.pos; // gang up on the rival girl
    else if (ruin && (G.def.state === 'break' || Math.random() < 0.15)) goal = ruin.pos.clone().add(tv.set(rand(-1, 1), 0, rand(-1, 1)));
    else if (mobs.length) {
      mobs.sort((x, y) => x.pos.distanceTo(Math.random() < 0.6 ? C : b.pos) - y.pos.distanceTo(C));
      goal = mobs[0].pos;
    } else goal = C.clone().add(tv.set(rand(-6, 6), 0, rand(-6, 6)));
  }
  else if (ai.huntLast && G.time - ai.lastSeenT < 6) { goal = ai.lastSeen; ai.huntLast = false; }
  else {
    let p = null;
    if (b.health < b.char.hp * 0.55) p = nearestPickup(b, (k) => k === 'health' || k === 'mega');
    if (!p && b.armor < 30 && Math.random() < 0.3) p = nearestPickup(b, (k) => k === 'armor');
    if (!p && b.ult < 70 && Math.random() < 0.25) p = nearestPickup(b, (k) => k === 'charge');
    if (p) goal = p.pos;
    else {
      const r = Math.random();
      const enemies = G.actors.filter((o) => isEnemy(b, o));
      if (r < 0.65 && enemies.length) {
        enemies.sort((x, y) => x.pos.distanceTo(b.pos) - y.pos.distanceTo(b.pos));
        goal = (Math.random() < 0.7 ? enemies[0] : pick(enemies)).pos;
      } else {
        const avail = G.pickups.filter((q) => q.timer <= 0);
        goal = avail.length && r < 0.85 ? pick(avail).pos : pick(W.nodes);
      }
    }
  }
  ai.path = findPath(b.pos, goal);
  ai.pi = 0;
  if (ai.path.length > 1) {
    const n0 = W.nodes[ai.path[0]], n1 = W.nodes[ai.path[1]];
    if (Math.hypot(n1.x - b.pos.x, n1.z - b.pos.z) < Math.hypot(n1.x - n0.x, n1.z - n0.z)) ai.pi = 1;
  }
  ai.repathT = ai.path.length <= 1 ? 0.6 : rand(2.5, 5);
}
function perceive(b) {
  const ai = b.ai, eye = eyeOf(b, tA);
  let best = null, bestScore = Infinity;
  for (const o of G.actors) {
    if (!isEnemy(b, o)) continue;
    tB.set(o.pos.x - eye.x, o.pos.y + 1.2 - eye.y, o.pos.z - eye.z);
    const d = tB.length();
    if (d > 85 || (o.st.invis > 0 && d > 5)) continue;
    tB.divideScalar(d);
    if (rayWorld(eye, tB, d) < d - 0.3) continue;
    let s = d;
    if (o === ai.target) s *= 0.6;
    if (o === b.lastAttacker && G.time - b.lastAttackT < 3) s *= 0.5;
    if (o.st.form > 0) s *= 1.4; // a little wary of transformed girls
    if (G.def && o.rival && !isFoe(b)) s *= 0.25; // the girls know the rival is the real threat
    if (b.commander && G.def && flatDist(o.pos, G.def.crystal.pos) > 15) continue; // she only fights what reaches the shrine itself
    if (o.cmdMarkT > G.time && !isFoe(b) && d < 45) s *= 0.4; // the Commander called this one out: focus fire
    if (G.def && b.rival && o.isPlayer) s *= 0.5; // ...and she wants the shrine's chosen one most of all
    if (o.mob && o.mob.construct && !b.raid && !b.isPlayer && d > 26) continue; // nobody wanders out alone for a construct
    if (b.raid && o === b.raid.target) s *= b.raid.state === 'strike' ? 0.1 : 0.5;
    if (b.hunter && o.rival) s *= 0.05; // the hunter hunters only have eyes for their prey
    else if (b.huntPerk && o.rival) s *= 0.3;
    if (o.qAir && b.char.main.kind !== 'melee') s *= 0.6; // shoot the Queen down while she's in the sky
    if (s < bestScore) { bestScore = s; best = o; }
  }
  if (best) {
    if (best !== ai.target || !ai.visible) ai.react = ai.diff.react * rand(0.7, 1.3);
    ai.target = best;
    ai.visible = true;
    ai.lastSeen.copy(best.pos);
    ai.lastSeenT = G.time;
  } else {
    if (ai.visible) { ai.huntLast = true; ai.path = null; }
    ai.visible = false;
  }
}
function botOnHurt(b, attacker) {
  const ai = b.ai;
  if (b.mob) { if (!attacker.mob && !b.mob.boss) ai.target = attacker; return; }
  if (!ai.visible || ai.target !== attacker) {
    ai.lastSeen.copy(attacker.pos);
    ai.lastSeenT = G.time;
    ai.huntLast = true;
    if (!ai.visible) ai.path = null;
  }
}
const BOT_SKILL = {
  love: { off: (b, d) => d > 4 && d < 28, def: (b) => b.health < b.char.hp * 0.55, ult: (b, d) => d < 30 },
  water: { off: (b, d) => d < 14, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.65, ult: (b, d) => d < 30 },
  lightning: { off: (b, d) => d < 45, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.5, ult: () => true },
  guns: { off: (b, d) => d > 5 && d < 22, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.45, ult: (b, d) => d < 40 },
  sword: { off: (b, d) => d > 4 && d < 13, def: (b, d, hurt) => hurt && d < 9, ult: (b, d) => d < 25 },
  fire: { off: (b, d) => d > 4 && d < 28, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.55, ult: (b, d) => d < 11 },
  ice: { off: (b, d) => b.health < b.char.hp * 0.5 && d > 8, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.6, ult: (b, d) => d < 16 },
  idol: { off: (b) => (b.song === 'valor') === (b.health < b.char.hp * 0.45), def: (b, d) => d < 6, ult: (b, d) => d < 20 },
  sweets: { off: (b, d) => d > 5 && d < 20, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.6, ult: (b, d) => d < 35 },
  wind: { off: (b, d) => d < 22, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.6, ult: (b, d) => d < 8 },
  flower: { off: (b, d) => d < 30, def: (b) => b.health < b.char.hp * 0.6, ult: (b, d) => d < 12 || b.health < b.char.hp * 0.4 },
  moon: { off: (b, d) => d < 9, def: (b, d) => d > 10 && d < 25, ult: (b, d) => d < 50 },
  tarot: { off: (b, d) => d < 35, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.7, ult: (b, d) => d < 7 },
  cat: { off: (b, d) => d > 4 && d < 16, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.45, ult: (b, d) => d < 6 },
  brawler: { off: (b, d) => d > 4 && d < 14, def: (b, d, hurt) => hurt && d < 12, ult: (b, d) => d < 8 },
  dream: { off: (b, d) => d < 22, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.5, ult: (b, d) => d < 14 },
  summon: { off: (b) => familiarsOf(b).length < 4, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.6 && familiarsOf(b).length > 0, ult: (b, d) => d < 40 },
  cosmic: { off: (b, d) => d > 6 && d < 45, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.4 && b.hist.length > 20 && b.hist[0].hp > b.health + 20, ult: (b, d) => d < 35 },
};
Object.assign(BOT_SKILL, {
  reaper: { off: (b, d) => d < 4.5, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.5, ult: (b, d) => d < 7 },
  laser: { off: (b, d) => d < 60, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.6, ult: (b, d) => d < 60 },
  neko: { off: (b, d) => d < 30, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.45, ult: (b, d) => d < 28 },
  android: { off: (b, d) => d > 4 && d < 40, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.65, ult: (b, d) => d < 45 },
  popstar: { off: (b, d) => d < 35, def: (b, d) => d < 14, ult: (b, d) => d < 15 },
  sniper: { off: (b, d) => d > 12, def: (b, d, hurt) => hurt && d < 12, ult: (b, d) => d < 70 },
  assassin: { off: (b, d) => d > 3 && d < 20, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.5, ult: (b, d) => d < 18 },
  fairy: { off: (b, d) => d < 35, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.6, ult: (b, d) => d < 40 },
});
function botSkills(b, dist, aimed, dt) {
  const R = BOT_SKILL[b.char.id], k = b.ai.diff.skill, hurt = G.time - b.lastHurtT < 1.2;
  if (b.ult >= 100 && aimed && R.ult(b, dist) && Math.random() < dt * 1.2 * k) return useSkill(b, 'ult');
  if (b.cdOff <= 0 && (aimed || b.char.id === 'idol') && R.off(b, dist) && Math.random() < dt * 1.5 * k) return useSkill(b, 'off');
  const sp = b.char.sp, RS = sp && sp.from && BOT_SKILL[sp.from];
  if (sp && b.cdSp <= 0 && (aimed || sp.slot === 'def') && (RS ? RS[sp.slot](b, dist, G.time - b.lastHurtT < 1.2) : dist < 25) && Math.random() < dt * 1.3 * k) return useSkill(b, 'sp');
  if (b.cdDef <= 0 && R.def(b, dist, hurt) && Math.random() < dt * 3 * k) {
    if (b.char.id === 'lightning' || b.char.id === 'wind') { // blink / gust sideways, to safe ground
      const t = b.ai.target;
      const tx = t ? t.pos.x - b.pos.x : 1, tz = t ? t.pos.z - b.pos.z : 0, l = Math.hypot(tx, tz) || 1;
      const side = Math.random() < 0.5 ? 1 : -1;
      const opts = [[-tz / l * side, tx / l * side], [tz / l * side, -tx / l * side], [-tx / l, -tz / l]];
      const ok = opts.find(([x, z]) => groundAt(b.pos.x + x * 8, b.pos.z + z * 8, b.pos.y + 0.6) !== null);
      if (!ok) return false;
      b.lastWish.x = ok[0]; b.lastWish.z = ok[1];
    }
    return useSkill(b, 'def');
  }
  return false;
}
function turnToward(b, yaw, pitch, step) {
  b.yaw += clamp(angDiff(yaw, b.yaw), -step, step);
  b.pitch += clamp(pitch - b.pitch, -step, step);
}
function isSafe(b, wx, wz) {
  const px = b.pos.x + wx * 1.2, pz = b.pos.z + wz * 1.2;
  const g = groundAt(px, pz, b.pos.y + 0.6);
  if (g === null || g < b.pos.y - 6) return false;
  if (G.zone && Math.hypot(px, pz) > G.zone.r - 1 && Math.hypot(px, pz) > Math.hypot(b.pos.x, b.pos.z)) return false;
  return true;
}
function safeDir(b, wx, wz) {
  const len = Math.hypot(wx, wz);
  if (len < 0.01) return [0, 0];
  wx /= len; wz /= len;
  if (!b.grounded || isSafe(b, wx, wz)) return [wx, wz];
  for (const a of [0.9, -0.9, 1.8, -1.8]) {
    const c = Math.cos(a), s = Math.sin(a), rx = wx * c - wz * s, rz = wx * s + wz * c;
    if (isSafe(b, rx, rz)) return [rx, rz];
  }
  return [0, 0];
}
function pathWish(b) {
  const ai = b.ai;
  if (!ai.path || ai.pi >= ai.path.length || ai.repathT <= 0) planPath(b);
  const node = ai.path && W.nodes[ai.path[ai.pi]];
  if (!node) return [0, 0];
  const dx = node.x - b.pos.x, dz = node.z - b.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.8 && Math.abs(node.y - b.pos.y) < 1.6) { ai.pi++; return [0, 0]; }
  return [dx / d, dz / d];
}
function botUpdate(b, dt) {
  const ai = b.ai, D = ai.diff, S = b.st;
  ai.thinkT -= dt; ai.aimErrT -= dt; ai.strafeT -= dt; ai.repathT -= dt;
  if (S.charm > 0 || S.transforming > 0 || S.frozen > 0 || S.sleep > 0) {
    const [wx, wz] = S.charm > 0 ? charmWish(b) : [0, 0];
    stepActor(b, wx, wz, false, dt);
    return;
  }
  if (ai.thinkT <= 0) { ai.thinkT = rand(0.12, 0.22); perceive(b); }
  if (G.def && !b.rival) { // self-preservation: fall back to the shrine when badly hurt
    const hp = b.health / maxHp(b), C = G.def.crystal.pos;
    if (!ai.retreat && hp < 0.5) { ai.retreat = true; ai.path = null; }
    else if (ai.retreat && hp > 0.85) { ai.retreat = false; ai.path = null; }
    if (ai.retreat) S.speed = Math.max(S.speed, 0.2); // adrenaline: run!
    if (ai.retreat && !b.guard && hp < 0.5 && b.cdDef <= 0 && G.time - b.lastHurtT < 1 && canAct(b)) useSkill(b, 'def');
  }
  let wx = 0, wz = 0, jump = false;
  const tgt = ai.visible && ai.target && ai.target.alive ? ai.target : null;
  const m = b.char.main;
  if (tgt) {
    const dx = tgt.pos.x - b.pos.x, dz = tgt.pos.z - b.pos.z, dist = Math.hypot(dx, dz) || 0.001;
    const aim = tA.set(tgt.pos.x, tgt.pos.y + 1.1, tgt.pos.z);
    if (m.kind === 'proj') {
      const tt = dist / m.speed;
      aim.x += tgt.vel.x * tt * D.lead;
      aim.z += tgt.vel.z * tt * D.lead;
      if (m.grav) aim.y += 0.5 * GRAVITY * m.grav * tt * tt - (m.lift || 0) * dist; // arc the shot
    }
    if (ai.aimErrT <= 0) {
      ai.aimErrT = rand(0.25, 0.5);
      const e = D.err * (0.25 + dist * 0.03);
      ai.aimErr.set(rand(-1, 1) * e, rand(-0.6, 0.6) * e, rand(-1, 1) * e);
    }
    if (m.kind !== 'melee') aim.add(ai.aimErr);
    const ex = aim.x - b.pos.x, ey = aim.y - (b.pos.y + EYE), ez = aim.z - b.pos.z;
    const dyaw = Math.atan2(-ex, -ez), dpitch = Math.atan2(ey, Math.hypot(ex, ez));
    turnToward(b, dyaw, dpitch, D.turn * dt);
    const err = Math.abs(angDiff(b.yaw, dyaw)) + Math.abs(b.pitch - dpitch);
    const aimed = err < 0.18;
    if (ai.react > 0) ai.react -= dt;
    else if (canAct(b)) {
      if (!botSkills(b, dist, aimed, dt) && b.cd <= 0) {
        if (m.kind === 'melee') { if (dist < m.range + 0.3 && err < 0.6) attack(b); }
        else if (aimed) attack(b);
      }
    }
    if (ai.strafeT <= 0) { ai.strafeT = rand(0.4, 1.4); ai.strafe = Math.random() < 0.5 ? -1 : 1; }
    const tx = dx / dist, tz = dz / dist;
    const fwd = m.kind === 'melee' ? 1 : dist > m.pref * 1.3 ? 1 : dist < m.pref * 0.6 ? -0.8 : 0;
    const str = m.kind === 'melee' ? (dist < 5 ? 0.5 : 0.25) : 0.9;
    wx = tx * fwd - tz * ai.strafe * str;
    wz = tz * fwd + tx * ai.strafe * str;
    if (b.grounded && Math.random() < D.jump * dt) jump = true;
    if (G.zone && Math.hypot(b.pos.x, b.pos.z) > G.zone.r - 2) { wx -= b.pos.x * 0.1; wz -= b.pos.z * 0.1; }
    if (ai.retreat) [wx, wz] = pathWish(b); // keep shooting, but run home
  } else {
    if (b.cdDef <= 0 && b.char.id === 'love' && b.health < b.char.hp * 0.6) useSkill(b, 'def');
    if (!ai.path || ai.pi >= ai.path.length || ai.repathT <= 0) planPath(b);
    const node = ai.path && W.nodes[ai.path[ai.pi]];
    if (node && !b.padFlight) {
      const dx = node.x - b.pos.x, dz = node.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.8 && Math.abs(node.y - b.pos.y) < 1.6) ai.pi++;
      else { wx = dx / d; wz = dz / d; }
      if (b.pos.y < node.y - 2.5 && b.grounded) ai.path = null; // fell off the route
      turnToward(b, Math.atan2(-dx, -dz), 0, D.turn * 0.6 * dt);
    }
  }
  if (b.commander && G.def) { // she never leaves the shrine: hold the dais, step back if she drifts
    const C = G.def.crystal.pos, cx = C.x - b.pos.x, cz = C.z - b.pos.z, cd = Math.hypot(cx, cz);
    if (cd > 6) { wx = cx / cd; wz = cz / cd; } else if (tgt) { wx *= 0.25; wz *= 0.25; }
  }
  if (b.padFlight) { wx = 0; wz = 0; }
  [wx, wz] = safeDir(b, wx, wz);
  const sp = Math.hypot(b.vel.x, b.vel.z);
  if ((wx || wz) && b.grounded && sp < 1.2) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
  if (ai.stuck > 0.5) jump = true;
  if (ai.stuck > 1.6) { ai.stuck = 0; ai.path = null; ai.forceRandom = true; }
  if (jump && b.grounded) { // never hop toward a drop: check where the jump would land
    const vx = b.vel.x + wx * 3, vz = b.vel.z + wz * 3, sp = Math.hypot(vx, vz) || 1;
    for (const k of [0.35, 0.7]) {
      const g = groundAt(b.pos.x + vx * k, b.pos.z + vz * k, b.pos.y + 1.2);
      if (g === null || g < b.pos.y - 2) { jump = false; break; }
    }
    if (!jump && sp > 0) { wx = -vx / sp * 0.3; wz = -vz / sp * 0.3; }
  }
  if (!b.grounded && !b.padFlight && b.st.dash <= 0) { // airborne over a drop: steer back toward solid ground
    const ahead = groundAt(b.pos.x + b.vel.x * 0.25, b.pos.z + b.vel.z * 0.25, b.pos.y + 0.5);
    if (ahead === null || ahead < b.pos.y - 3) {
      const sp = Math.hypot(b.vel.x, b.vel.z) || 1;
      wx = -b.vel.x / sp; wz = -b.vel.z / sp;
    }
  }
  stepActor(b, wx, wz, jump, dt);
}
function updateGirlMesh(b, dt) {
  const m = b.mesh, S = b.st;
  if (!b.alive) return;
  m.group.position.copy(b.pos);
  m.group.rotation.y = b.yaw;
  const sp = Math.hypot(b.vel.x, b.vel.z);
  b.animT += dt * sp * 1.5;
  const swing = b.grounded ? Math.sin(b.animT) * 0.7 * Math.min(sp / 8, 1) : 0.35;
  m.legs[0].rotation.x = swing;
  m.legs[1].rotation.x = b.grounded ? -swing : -0.2;
  if (b.char.id === 'guns') { m.arms[0].rotation.x = Math.PI / 2 + b.pitch; m.arms[0].rotation.z = 0.1; }
  else { m.arms[0].rotation.x = -swing * 0.6; m.arms[0].rotation.z = b.grounded ? -0.1 : -0.8; }
  m.arms[1].rotation.x = Math.PI / 2 + b.pitch - (isAkane(b.char) && b.cd > b.char.main.rate * 0.6 ? 1.2 : 0);
  m.arms[1].rotation.z = S.parry > 0 ? 0.9 : 0;
  m.head.rotation.x = -b.pitch * 0.4;
  if (S.transforming > 0) { m.arms[0].rotation.z = -2.6; m.arms[1].rotation.x = Math.PI; }
  if (m.group.userData.gravOrb) m.group.userData.gravOrb.rotation.y = G.time * 1.5;
  if (m.group.userData.fairyWings) m.group.userData.fairyWings.forEach((w, k) => { w.rotation.y = (k < 2 ? 0.4 : -0.4) + Math.sin(G.time * 24 + k) * 0.35 * (k < 2 ? 1 : -1); });
  if (b.clashing) { m.arms[0].rotation.set(Math.PI / 2, 0, -0.25); m.arms[1].rotation.set(Math.PI / 2, 0, 0.25); }
  b.flash = Math.max(0, b.flash - dt * 6);
  const fr = b.flash + (S.charm > 0 ? 0.3 : 0);
  for (const mat of m.flashMats) mat.emissive.setRGB(fr, fr * 0.5, fr * 0.75);
  const formOn = S.form > 0 || S.transforming > 0;
  m.formParts.visible = formOn;
  if (formOn) {
    const t = G.time;
    m.wings[0].rotation.y = 0.4 + Math.sin(t * 6) * 0.3;
    m.wings[1].rotation.y = -0.4 - Math.sin(t * 6) * 0.3;
    m.formParts.children[2].rotation.y = t * 2;
  }
  const targetScale = (S.form > 0 ? 1.2 : 1) * (S.limit > 0 ? 1.25 : 1);
  m.group.scale.setScalar(m.group.scale.x + (targetScale - m.group.scale.x) * Math.min(1, dt * 4));
  m.bubble.visible = S.bubble > 0;
  if (m.bubble.visible) m.bubble.material.opacity = 0.22 + Math.sin(G.time * 8) * 0.06;
  m.ice.visible = S.frozen > 0;
  if (S.burn > 0) for (const mat of m.flashMats) mat.emissive.lerp(tC.set(0xff5a1a), 0.35);
  m.ward.visible = S.shield > 0;
  if (m.ward.visible) m.ward.material.opacity = 0.1 + Math.min(0.15, S.shield / 600) + Math.sin(G.time * 6) * 0.03;
  m.parry.visible = S.parry > 0;
  if (m.parry.visible) m.parry.rotation.z = G.time * 10;
  const blink = b.protect > 0 && Math.floor(G.time * 12) % 2;
  m.group.visible = !blink && !(S.invis > 0);
}

/* ---------------- Shrine Defense (co-op PvE) ---------------- */
const MAX_WAVE = 20, MAX_MOBS = 34, TOTEM_WAVES = [3, 7, 11, 15, 19], TOWER_HP = 700;
const GATE_WAVES = [5, 9, 13, 17]; // an elite brute Gatekeeper leads the charge
const MINI_WAVES = { 4: ['colossus'], 8: ['matriarch'], 12: ['wyrm'], 16: ['colossus', 'matriarch'] };
const RIVAL_WAVES = { 6: 1, 10: 1, 14: 1, 18: 1, 20: 1 };
const LEADER_WAVE = 18; // the rival coven's leader comes in person
const MOBS = {
  gloom: { name: 'Gloomling', hp: 70, speed: 0.85, dmg: 12, rate: 0.85, reach: 1.2, hr: 0.5, hh: 1.0, scale: 0.75, color: 0x5a2a8a, eye: 0xff3a5a, pounce: true },
  brute: { name: 'Nightmare Brute', hp: 420, speed: 0.55, dmg: 30, rate: 1.4, reach: 1.6, hr: 0.8, hh: 1.8, scale: 1.5, color: 0x3a1a5a, eye: 0xff8a2a, spikes: true, charge: true, siege: true },
  hexer: { name: 'Hexer', hp: 110, speed: 0.62, dmg: 14, rate: 1.7, range: 18, hr: 0.5, hh: 1.8, scale: 1.0, color: 0x2a2a6a, eye: 0x6affd0, ranged: true, robe: true, ward: true, blink: true },
  bomber: { name: 'Gloom Bomber', hp: 65, speed: 1.12, dmg: 0, rate: 1, reach: 1.3, hr: 0.5, hh: 1.0, scale: 0.8, color: 0x7a1a2a, eye: 0xffd23f, bomb: true, siege: true },
  wisp: { name: 'Shade Wisp', hp: 80, speed: 0.75, dmg: 10, rate: 1.1, range: 22, hr: 0.45, hh: 0.9, scale: 0.9, color: 0x3a3a8a, eye: 0x9ad8ff, ranged: true, fly: true },
  totem: { name: 'Nightmare Totem', hp: 1300, speed: 0, dmg: 0, rate: 1, hr: 0.9, hh: 3.6, scale: 1, color: 0x2a0a3a, eye: 0xff2a6a, totem: true },
  colossus: { name: 'Gloom Colossus', hp: 1400, speed: 0.5, dmg: 38, rate: 1.6, reach: 2.0, hr: 1.25, hh: 2.8, scale: 2.3, color: 0x4a1a6a, eye: 0xff5a2a, spikes: true, charge: true, siege: true, mini: 'colossus' },
  matriarch: { name: 'Hex Matriarch', hp: 1000, speed: 0.55, dmg: 18, rate: 1.3, range: 24, hr: 0.8, hh: 2.9, scale: 1.6, color: 0x3a1a7a, eye: 0xff6ad0, ranged: true, robe: true, ward: true, blink: true, mini: 'matriarch' },
  wyrm: { name: 'Shadow Wyrm', hp: 850, speed: 0.95, dmg: 13, rate: 0.5, range: 28, hr: 1.1, hh: 2.2, scale: 2.2, color: 0x1a1a5a, eye: 0xff3a9a, ranged: true, fly: true, mini: 'wyrm' },
  boss: { name: 'The Nightmare Queen', hp: 15000, speed: 0.45, dmg: 50, rate: 2.0, reach: 4.5, range: 40, hr: 3.4, hh: 14, scale: 6, color: 0x2a0a3a, eye: 0xff2a6a, boss: true, ranged: true, queen: true },
};
SK.darkOrb = { dmg: 14, speed: 22, size: 0.3, life: 3.5, vis: 'dark', color: 0x9a3aff, verb: 'hexed', fx: 'darkPop' };
SK.wispBolt = { dmg: 10, speed: 30, size: 0.2, life: 2.5, vis: 'dark', color: 0x9ad8ff, verb: 'haunted', fx: 'darkPop' };
SK.queenOrb = { dmg: 16, speed: 20, size: 0.38, life: 4, vis: 'dark', color: 0xff2a6a, verb: 'hexed', fx: 'darkPop' };
SK.hexSeeker = { dmg: 11, speed: 15, size: 0.3, life: 5, vis: 'dark', color: 0xff6ad0, homing: 1.5, verb: 'cursed', fx: 'darkPop' };
SK.quake = { verb: 'flattened' };
SK.curse = { verb: 'cursed' };
SK.dive = { verb: 'devoured' };
const MINI_INTRO = {
  colossus: 'A towering mass of gloom. It quakes the ground and sheds gloomlings when hurt!',
  matriarch: 'Mother of hexers. Homing curse barrages and cursed ground. Watch your feet!',
  wyrm: 'A shadow serpent of the sky. It dives at girls and calls shade wisps!',
};
SK.towerBolt = { dmg: 16, speed: 55, size: 0.2, life: 1.2, vis: 'star', color: 0xffd76a, verb: 'starshot', fx: 'spark' };
SK.bite = { verb: 'mauled' };
SK.slam = { verb: 'crushed' };
SK.charge = { verb: 'trampled' };
SK.bomb = { verb: 'blew up' };
SK.meteorDark = { verb: 'obliterated' };
/* --- dark constructs: the darkness builds siege engines out past the light --- */
Object.assign(MOBS, {
  c_mortar: { name: 'Shadow Mortar', hp: 900, speed: 0, dmg: 28, rate: 1, hr: 1.3, hh: 3.2, scale: 1, color: 0x3a1a5a, eye: 0xff5a2a, construct: 'mortar' },
  c_beacon: { name: 'Gloom Beacon', hp: 750, speed: 0, dmg: 0, rate: 1, hr: 1.1, hh: 4.2, scale: 1, color: 0x2a0a4a, eye: 0xff2a9a, construct: 'beacon' },
  c_forge: { name: 'Nightmare Forge', hp: 1000, speed: 0, dmg: 0, rate: 1, hr: 1.5, hh: 3, scale: 1, color: 0x2a1a2a, eye: 0xb04aff, construct: 'forge' },
  c_obelisk: { name: 'Eclipse Obelisk', hp: 800, speed: 0, dmg: 0, rate: 1, hr: 1, hh: 5, scale: 1, color: 0x120a1a, eye: 0xffa83a, construct: 'obelisk' },
  // five new nightmares
  stalker: { name: 'Shade Stalker', hp: 95, speed: 1.15, dmg: 18, rate: 0.9, reach: 1.3, hr: 0.45, hh: 1.3, scale: 0.85, color: 0x1a1a2a, eye: 0x7affff, stalker: true, pounce: true },
  knight: { name: 'Shadow Knight', hp: 380, speed: 0.6, dmg: 26, rate: 1.3, reach: 1.7, hr: 0.7, hh: 1.9, scale: 1.3, color: 0x2a2a3a, eye: 0xff3a3a, shield: true },
  weaver: { name: 'Hex Weaver', hp: 140, speed: 0.6, dmg: 7, rate: 1.6, range: 20, hr: 0.5, hh: 1.8, scale: 1.0, color: 0x4a1a4a, eye: 0x9aff6a, ranged: true, robe: true, mend: true },
  spitter: { name: 'Void Spitter', hp: 160, speed: 0.55, dmg: 14, rate: 2.4, range: 30, hr: 0.6, hh: 1.2, scale: 1.1, color: 0x2a3a1a, eye: 0xb8ff3a, ranged: true, spit: true },
  bat: { name: 'Night Bat', hp: 35, speed: 1.4, dmg: 5, rate: 0.6, range: 14, hr: 0.35, hh: 0.6, scale: 0.55, color: 0x1a0a2a, eye: 0xff5a8a, ranged: true, fly: true, batty: true },
});
const CONSTRUCT_TYPES = ['mortar', 'beacon', 'forge', 'obelisk'];
const CONSTRUCT_DESC = {
  mortar: 'It shells girls and towers in the light from afar!',
  beacon: 'Every nightmare near the shrine fights harder while it stands!',
  forge: 'It forges a fresh nightmare every few seconds!',
  obelisk: 'It drinks the shrine\'s light: the darkness creeps closer!',
};
const NEW_MOB_INTRO = {
  stalker: 'Shade Stalkers are invisible until they pounce. Watch for the shimmer!',
  knight: 'Shadow Knights block attacks from the front with their shields. Flank them!',
  weaver: 'Hex Weavers mend the nightmares around them. Take them out first!',
  spitter: 'Void Spitters lob acid from far away that leaves slowing puddles!',
  bat: 'Night Bats swarm in flocks of three. Fragile, but fast!',
};
SK.mortar = { verb: 'shelled' };
SK.acid = { dmg: 14, splash: 10, radius: 2.4, knock: 1, speed: 20, size: 0.35, life: 4, grav: 1, lift: 0.45, vis: 'orb', color: 0xb8ff3a, verb: 'dissolved', fx: 'acid', puddle: true };
SK.batBolt = { dmg: 5, speed: 34, size: 0.12, life: 1.5, vis: 'dark', color: 0xff5a8a, verb: 'nibbled', fx: 'darkPop' };
SK.weaveBolt = { dmg: 7, speed: 24, size: 0.22, life: 3, vis: 'dark', color: 0x9aff6a, verb: 'hexed', fx: 'darkPop' };
function acidPuddle(at, owner) {
  const y = groundAt(at.x, at.z, at.y + 1) ?? at.y, c = new THREE.Vector3(at.x, y, at.z), id = G.matchId;
  const pd = mesh(new THREE.CircleGeometry(2.4, 24), basic(0x8acc2a, { opacity: 0.5, side: THREE.DoubleSide }), c.x, c.y + 0.06, c.z); pd.rotation.x = -Math.PI / 2;
  let next = 0;
  temp(pd, 5, (m, f) => {
    m.material.opacity = 0.5 * (1 - f * f);
    if (G.matchId !== id || G.time < next) return;
    next = G.time + 0.5;
    if (Math.random() < 0.6) spawnPart(tC.set(c.x + rand(-2, 2), c.y + 0.1, c.z + rand(-2, 2)), bv.set(0, 1, 0), 0.5, 0.08, 0xb8ff3a);
    for (const o of G.actors) if (o.alive && (owner.mob ? !isFoe(o) : o.team !== owner.team) && !o.tower && flatDist(o.pos, c) < 2.4 && Math.abs(o.pos.y - c.y) < 1.5) { o.st.slow = Math.max(o.st.slow, 0.6); damage(o, owner.mob ? 3 : 5, owner.alive ? owner : null, owner.mob ? SK.acid : SK.venomPool); }
  });
}
function makeConstructMesh(d) {
  const g = new THREE.Group(), body = new THREE.Group();
  const skin = std(d.color, { r: 0.5, m: 0.4, e: d.color, ei: 0.3 }), dark = std(0x0a0610, { r: 0.7, m: 0.3 }), eyeM = basic(d.eye);
  body.add(mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.5, 6), dark, 0, 0.25, 0));
  for (let k = 0; k < 6; k++) { const sp = mesh(new THREE.ConeGeometry(0.12, 0.9, 4), skin, Math.cos(k * 1.047) * 1.5, 0.7, Math.sin(k * 1.047) * 1.5); sp.rotation.z = -Math.cos(k * 1.047) * 0.4; sp.rotation.x = Math.sin(k * 1.047) * 0.4; body.add(sp); }
  const T = d.construct;
  if (T === 'mortar') {
    body.add(mesh(new THREE.SphereGeometry(0.9, 14, 10), skin, 0, 1.2, 0));
    const barrel = mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.2, 12), dark, 0, 2.2, -0.4); barrel.rotation.x = -0.5; body.add(barrel);
    const mouth = mesh(new THREE.CircleGeometry(0.42, 16), eyeM, 0, 3.15, -0.95); mouth.rotation.x = -Math.PI / 2 - 0.5; body.add(mouth);
    body.userData.mouth = mouth;
  } else if (T === 'beacon') {
    body.add(mesh(new THREE.CylinderGeometry(0.3, 0.7, 3.2, 6), skin, 0, 2.0, 0));
    const eye = mesh(new THREE.SphereGeometry(0.55, 16, 12), eyeM, 0, 4.2, 0); body.add(eye);
    body.add(mesh(new THREE.SphereGeometry(0.25, 10, 8), basic(0x05000a), 0, 4.2, -0.4));
    const halo = mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 32), basic(d.eye, { opacity: 0.8, add: true }), 0, 4.2, 0); halo.rotation.x = Math.PI / 2; body.add(halo);
    body.userData.halo = halo;
  } else if (T === 'forge') {
    const pot = mesh(new THREE.CylinderGeometry(1.2, 0.9, 1.4, 14, 1, true), dark, 0, 1.2, 0); pot.material.side = THREE.DoubleSide; body.add(pot);
    const brew = mesh(new THREE.CircleGeometry(1.15, 20), eyeM, 0, 1.75, 0); brew.rotation.x = -Math.PI / 2; body.add(brew);
    body.add(mesh(new THREE.CylinderGeometry(0.25, 0.3, 2.2, 8), skin, 0.9, 2.4, 0.6));
    body.userData.brew = brew;
  } else {
    const ob = mesh(new THREE.CylinderGeometry(0.15, 0.8, 5, 4), skin, 0, 3, 0); body.add(ob);
    for (let k = 0; k < 4; k++) { const r = mesh(new THREE.BoxGeometry(0.08, 0.5, 0.02), eyeM, Math.cos(k * 1.57 + 0.78) * 0.45, 2 + k * 0.6, Math.sin(k * 1.57 + 0.78) * 0.45); r.lookAt(0, r.position.y, 0); body.add(r); }
    const sun = mesh(new THREE.TorusGeometry(0.6, 0.08, 8, 32), basic(d.eye, { opacity: 0.9, add: true }), 0, 5.9, 0); body.add(sun);
    body.add(mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), 0, 5.9, 0));
    body.userData.sun = sun;
  }
  const marker = mesh(new THREE.CylinderGeometry(0.25, 0.25, 40, 8, 1, true), basic(d.eye, { opacity: 0.35, add: true, side: THREE.DoubleSide }), 0, 20, 0); // visible through the gloom
  g.add(marker);
  g.userData.marker = marker;
  const ward = mesh(new THREE.SphereGeometry(2, 16, 12), basic(0xb070ff, { opacity: 0.22, add: true }), 0, 1.5, 0); ward.visible = false;
  const ice = mesh(new THREE.IcosahedronGeometry(2, 0), new THREE.MeshStandardMaterial({ color: 0xcff4ff, transparent: true, opacity: 0.5, flatShading: true }), 0, 1.5, 0); ice.visible = false;
  g.add(body, ward, ice);
  g.traverse((o) => { if (o.isMesh && o !== ward && o !== ice && o !== marker) o.castShadow = true; });
  return { group: g, body, ward, ice, flashMats: [skin] };
}
const isConstruct = (a) => !!(a.mob && a.mob.construct);
const livingConstructs = () => G.actors.filter((a) => a.alive && isConstruct(a));
function constructSpot() { // somewhere out in the darkness, on walkable ground
  const D = G.def, R = D.dark.R, C = D.crystal.pos;
  const others = livingConstructs();
  let spots = W.nodes.filter((n) => { const d = lightDist(n); return d > R + 5 && d < R + 16 && !others.some((o) => flatDist(o.pos, n) < 10) && Math.abs(n.y - C.y) < 8; });
  if (!spots.length) spots = W.nodes.filter((n) => { const d = lightDist(n); return d > R + 1.5 && !others.some((o) => flatDist(o.pos, n) < 8); });
  return spots.length ? new THREE.Vector3().copy(pick(spots)) : null;
}
function buildConstruct(type) {
  const D = G.def, at = constructSpot();
  if (!at) return null;
  const m = spawnMobAt('c_' + type, at);
  m.construct = type;
  m.buildT = m.buildMax = 6;
  m.spawnT = 0;
  const d = m.mob;
  centerMsg(`⚠ ${d.name} ⚠`, 3, `The darkness is building one out past the light! ${CONSTRUCT_DESC[type]}`);
  feed(`<b style="color:#c070ff">☾ The darkness is building ${/^[AEIOU]/.test(d.name) ? 'an' : 'a'} ${d.name}!</b>`);
  play('crumble', at, 1); play('roar', null, 0.4);
  return m;
}
function constructUpdate(m, dt) {
  const D = G.def, d = m.mob, T = d.construct;
  m.vel.set(0, 0, 0); m.grounded = true; m.st.charm = 0;
  const M = m.mesh;
  M.group.userData.marker.material.opacity = 0.25 + Math.sin(G.time * 3) * 0.1;
  if (m.buildT > 0) { // still being built: scaffolding rises out of the gloom
    m.buildT -= dt;
    const f = 1 - m.buildT / m.buildMax;
    M.body.scale.set(1, Math.max(0.05, f), 1);
    if (Math.random() < dt * 20) spawnPart(tC.set(m.pos.x + rand(-1.5, 1.5), m.pos.y + rand(0, 3 * f), m.pos.z + rand(-1.5, 1.5)), bv.set(0, 1.5, 0), 0.6, 0.1, pick([0x2a0a3a, d.eye, 0x5a1a7a]));
    if (m.buildT <= 0) { M.body.scale.set(1, 1, 1); ring(m.pos, d.eye, 0.5, 5, 0.6); play('build', m.pos, 0.8); feed(`<b style="color:#ff6a9a">The ${d.name} is complete!</b>`); }
    return;
  }
  if (m.st.frozen > 0 || m.st.sleep > 0) return;
  const mul = m.dmgMul * (m.st.empower > 0 ? 1.35 : 1);
  if (T === 'mortar') {
    M.body.userData.mouth.material.color.setHSL(0.05, 1, 0.4 + Math.sin(G.time * 6) * 0.15);
    if ((m.cdA -= dt) <= 0) {
      m.cdA = rand(6, 8);
      const tg = G.actors.filter((o) => o.alive && !isFoe(o) && !o.ally && !(o.tower && o.invulnWard)).sort(() => Math.random() - 0.5).slice(0, 2);
      for (const o of tg) {
        telegraph(o.pos.clone().addScaledVector(o.vel || tv.set(0, 0, 0), 0.6), 3.2, 1.8, 28 * mul, m, { color: 0xff5a2a, meteor: true, src: SK.mortar });
        const from = m.pos.clone().setY(m.pos.y + 3.2);
        burst(from, 20, 5, [0xff5a2a, 0x2a0a3a, 0xffffff], 0.5, 0.14);
      }
      play('boom', m.pos, 0.6);
    }
  } else if (T === 'beacon') {
    M.body.userData.halo.rotation.z = G.time * 2;
    for (const o of G.actors) if (o.alive && isFoe(o) && o !== m && !isConstruct(o)) o.st.empower = Math.max(o.st.empower, 0.4);
    if ((m.cdA -= dt) <= 0) { m.cdA = 2; ring(m.pos, d.eye, 0.5, 8, 0.6); }
  } else if (T === 'forge') {
    M.body.userData.brew.rotation.z = G.time;
    if (D.state === 'fight' && (m.cdA -= dt) <= 0) {
      m.cdA = rand(8, 10);
      if (m.forgeWave !== D.wave) { m.forgeWave = D.wave; m.forgeN = 0; }
      const fueled = D.queue.length || G.actors.some((a) => isFoe(a) && a.alive && !isConstruct(a) && !a.forged); // it only feeds a wave that's still going
      if (fueled && m.forgeN < 4 + Math.floor(D.wave / 4) && G.actors.filter((a) => isFoe(a) && a.alive && !isConstruct(a)).length < maxMobs()) {
        m.forgeN++;
        const type = pick(D.wave >= 8 ? ['gloom', 'gloom', 'bomber', 'stalker', 'knight'] : ['gloom', 'gloom', 'bomber']);
        const s = spawnMobAt(type, m.pos.clone().add(tv.set(rand(-2.5, 2.5), 0.3, rand(-2.5, 2.5))));
        s.spawnT = 0.5; s.forged = true;
        beam(tC.copy(m.pos).setY(m.pos.y + 1.8), centerOf(s, tD), d.eye, 0.1, 0.5);
      }
    }
  } else if (T === 'obelisk') {
    M.body.userData.sun.rotation.z = G.time;
    if (Math.random() < dt * 8) { const C = D.crystal.pos; spawnPart(tC.copy(m.pos).setY(m.pos.y + 5.9), bv.set(0, 0.4, 0), 1, 0.12, pick([0xffa83a, 0x12001e])); }
  }
}
function constructDeath(v, killer) {
  const D = G.def;
  earn(25, centerOf(v, new THREE.Vector3()));
  D.crystal.hp = Math.min(D.crystal.max, D.crystal.hp + 150);
  const c = centerOf(v, new THREE.Vector3());
  burst(c, 100, 12, [v.mob.eye, 0x2a0a3a, 0xffffff, 0xffd76a], 1.2, 0.2, 0.4);
  boom(c, 4, v.mob.eye, 0.5);
  play('bigBoom', v.pos, 0.7);
  centerMsg(`✦ ${v.mob.name} destroyed! ✦`, 2.5, 'Its dark magic unravels · the crystal recovers a little.');
  feed(`${killer && !killer.mob ? nameTag(killer) : 'The girls'} destroyed the <b style="color:#ff6a9a">${v.mob.name}</b>!`);
}
function updateConstructs(dt) {
  const D = G.def;
  if (D.wave < 3 || D.state !== 'fight') return;
  if (D.conT === undefined) D.conT = 25;
  if ((D.conT -= dt) > 0) return;
  D.conT = Math.max(35, rand(55, 70) - D.wave * 1.5);
  const cap = 1 + Math.floor(D.wave / 7);
  if (livingConstructs().length >= cap) return;
  const have = new Set(livingConstructs().map((a) => a.construct));
  const pool = CONSTRUCT_TYPES.filter((t) => !have.has(t) && (t !== 'obelisk' || D.wave >= 6) && (t !== 'forge' || D.wave >= 5));
  if (pool.length) buildConstruct(pick(pool));
}
/* --- raids: when the shrine is quiet, the girls plan a trip into the dark to smash a construct --- */
const RAID_LINES = {
  plan: ['That {c} out in the dark is going to wreck us. {n}, with me! We go together!', 'It\'s quiet for now... {n}, let\'s go smash that {c} before the next wave!', 'Nobody goes out there alone. {n}, form up on me, we\'re taking out the {c}!'],
  go: ['Everyone here? Stay close... into the dark!', 'Together, on three! One, two... GO!', 'Stick together and don\'t look back!'],
  win: ['{c} down! Everyone back to the light, now!', 'We did it! Back to the shrine, quickly!', 'Smashed it! Let\'s get out of this gloom!'],
  abort: ['Nightmares at the shrine! Fall back, fall back!', 'This is too much, back to the light!', 'Retreat! We\'ll come back for it later!'],
  refuse: ['That {c} is way too deep in the dark... we\'d never make it back. Hold the line here.', 'Going out there now would be suicide. We wait for a better moment.', 'Not like this. We\'re too hurt to venture out that far.'],
};
function raidSay(a, kind, c) { if (a && a.alive) chatLine(`<b style="color:${hex(a.color)}">${a.char.icon} ${a.name}:</b> <i>"${pick(RAID_LINES[kind]).replace('{c}', c || 'construct').replace('{n}', (D_raidNames || 'everyone'))}"</i>`); }
let D_raidNames = '';
function raidPool() {
  return G.actors.filter((a) => a.alive && !isFoe(a) && a.ai && !a.isPlayer && !a.guard && !a.commander && !a.ally && !a.benched && !a.tower && !a.hunter && !a.intercept && a.char.hp < 500);
}
function rallyPoint(target) { // the last safe spot inside the light on the way to the construct
  const C = G.def.crystal.pos, R = G.def.dark.R;
  let best = C.clone();
  for (let k = 1; k <= 20; k++) {
    const p = C.clone().lerp(target.pos, k / 20);
    if (lightDist(p) > R - 2) break;
    best = p;
  }
  const n = nearestNode(best);
  return n !== undefined && W.nodes[n] ? new THREE.Vector3().copy(W.nodes[n]) : best;
}
const CMD_RAID = {
  plan: ['{t} is our target. {team}: you\'re the strike team, {lead} leads. {home}, you hold the crystal with me. Move out!', 'Listen up! {team} go for {t}, {lead} has point. {home} stay on the shrine. Go, go!', 'Change of plan, girls. {team}, take out {t}. {lead}, bring them all home. {home}, guard the crystal!'],
  planSolo: ['{t} is our target. {team}: strike team, {lead} leads. The towers and I will hold the shrine. Move out!'],
  hold: ['That {c} has to go, but we can\'t spare anyone right now. Hold the line, we\'ll strike when it\'s quieter.', 'Not yet. I\'m not sending anyone into the dark while the shrine\'s this hot. Wait for my signal.', 'Patience! We go for the {c} the moment it\'s safe.'],
  tooFar: ['That {c} is too deep in the dark. Nobody goes after it until we can reach it safely.', 'I won\'t throw your lives away on that {c}. We endure it, for now.'],
  short: ['That {c} needs a proper team, and I don\'t have enough healthy girls. Patch yourselves up first!'],
  recall: ['Strike team, abort! The shrine needs you, get back here NOW!', 'Recall! Recall! Everyone back to the crystal!'],
  push: ['Strike team, it\'s nearly down! Finish it, fast, then get back here!', 'Don\'t stop now, it\'s almost broken! We\'ll hold!'],
  win: ['Good work, strike team! Regroup at the crystal!', 'Target destroyed! Now get back inside the light, all of you!'],
  lost: ['The strike team is broken... everyone, fall back to the shrine!'],
};
const cmdLine = (kind, vars = {}) => pick(CMD_RAID[kind]).replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m).replace(/^./, (ch) => ch.toUpperCase());
const firstNames = (list) => list.map((m) => m.name.split(' ')[0]).join(', ').replace(/, ([^,]*)$/, ' and $1');
const CON_PRIORITY = { forge: 3, obelisk: 2.5, mortar: 2.2, beacon: 1.8 };
function shrineThreat() { // how much is pressing on the shrine right now
  const D = G.def, C = D.crystal.pos;
  let near = 0, far = 0;
  for (const a of G.actors) {
    if (!a.alive || !isFoe(a) || isConstruct(a)) continue;
    const w = a.mob && a.mob.boss ? 20 : a.rival ? 8 : a.mob && a.mob.mini ? 6 : a.elite ? 3 : 1;
    if (flatDist(a.pos, C) < 32) near += w; else far += w * 0.5;
  }
  const pending = D.state === 'fight' ? D.queue.length * 0.6 : (D.breakT < 6 ? 6 : 0);
  return { near, far, pending, total: near + far + pending };
}
function homeStrength(exclude) { // who would still be guarding the crystal
  const D = G.def, C = D.crystal.pos;
  let s = 0;
  for (const a of G.actors) {
    if (!a.alive || isFoe(a) || a.benched || (exclude && exclude.has(a)) || a.raid) continue;
    if (a.tower) { s += 0.6; continue; }
    if (lightDist(a.pos) > D.dark.R + 4) continue;
    s += a.guard || a.commander || a.isPlayer || a.ally ? 1.5 : a.health / maxHp(a);
  }
  return s;
}
function planOperation() { // the Commander decides whether, when and who
  const D = G.def, c = D.cmdr, C = D.crystal.pos;
  const cons = livingConstructs().filter((k) => !(k.buildT > 0));
  if (!cons.length) return;
  const T = shrineThreat(), crystalOk = D.crystal.hp > D.crystal.max * 0.3;
  const rate = (k) => (CON_PRIORITY[k.mob.construct] || 2) * (k.mob.construct === 'obelisk' && D.dark.R < 30 ? 1.4 : 1) * (k.mob.construct === 'forge' && D.state === 'fight' ? 1.3 : 1) - Math.max(0, lightDist(k.pos) - D.dark.R) / 12 - k.health / 3000;
  const target = cons.sort((x, y) => rate(y) - rate(x))[0];
  const depth = Math.max(0, lightDist(target.pos) - D.dark.R), name = target.mob.name;
  const say = (kind, key) => { const w = target.cmdWarn ||= {}; if (!w[key] && G.time > (c.raidTalkT || 0)) { w[key] = 1; c.raidTalkT = G.time + 30; cmdSay('raid', cmdLine(kind, { c: name })); } };
  if (depth > 26 + 8 * Math.min(2, D.supplies || 0)) { say('tooFar', 'far' + D.wave); return; }
  // team size grows with the job: deeper, tougher constructs need more girls
  const need = Math.min(5, 3 + (depth > 12 ? 1 : 0) + (target.health > 2200 ? 1 : 0));
  const pool = raidPool().filter((a) => a.health > maxHp(a) * 0.55);
  if (pool.length < need) { if (raidPool().length >= need) say('short', 'short' + D.wave); else say('hold', 'hold' + D.wave); return; }
  // the shrine has to be safe enough to spare them: it's held if what's left at home outweighs what's coming
  const score = (a) => a.health / maxHp(a) * 2 - a.pos.distanceTo(target.pos) / 40 + (a.char.main.kind === 'melee' ? 0.3 : 0) + (BOT_SKILL[a.char.id] ? 0 : -1);
  const team = pool.sort((x, y) => score(y) - score(x)).slice(0, need);
  const set = new Set(team);
  const home = homeStrength(set), pressure = T.near + T.pending * 0.6 + T.far * 0.3;
  const safe = crystalOk && home >= 3 + pressure * 0.45 && T.near < 6;
  const lull = T.near === 0 && (D.state === 'break' ? D.breakT > 6 : D.queue.length === 0 || D.spawnT > 4);
  if (!safe || !(lull || (rate(target) > 2.6 && home >= 5 + pressure * 0.5))) { say('hold', 'hold' + D.wave); return; }
  const stay = G.actors.filter((a) => a.alive && !isFoe(a) && !set.has(a) && a.ai && !a.tower && !a.isPlayer && !a.commander && !a.benched && lightDist(a.pos) < D.dark.R + 4);
  launchRaid(target, team, stay);
  const lead = team[0];
  const kit = D.raid.kit;
  if (kit.length) after(1.6, () => { cmdSay('raid', `I'm spending ${kit.length} of our supplies on you: ${kit.map((k) => RAID_KIT[k].icon + ' ' + RAID_KIT[k].name).join(' and ')}. Make them count!`); feed(`<b style="color:#ffd76a">📦 Strike team equipped: ${kit.map((k) => RAID_KIT[k].name).join(', ')}</b>`); });
  cmdSay('raid', cmdLine(stay.length ? 'plan' : 'planSolo', { t: `the ${name}`, team: firstNames(team), lead: lead.name.split(' ')[0], home: firstNames(stay.slice(0, 4)) || 'Everyone else' }));
}
function launchRaid(target, members, stay) {
  const D = G.def;
  D.raid = { target, members, rally: rallyPoint(target), state: 'gather', t: 0, home: stay || [], led: !!(D.cmdr && D.cmdr.alive) };
  for (const m of members) { m.raid = D.raid; m.ai.path = null; m.ai.repathT = 0; m.ai.retreat = false; }
  for (const h of D.raid.home) { h.homeGuard = true; if (h.ai) { h.ai.path = null; h.ai.repathT = 0; } }
  const depth = Math.max(0, lightDist(target.pos) - D.dark.R);
  if (D.raid.led) D.raid.kit = equipRaid(D.raid, depth);
  else { D.raid.buff = { dmg: D.mods.vanguard ? 1.25 : 1, guard: D.mods.vanguard ? 0.8 : 1 }; D.raid.kit = []; }
  D.objective = `⚔ Strike team (${members.length}) → ${target.mob.name}`;
  feed(`<b style="color:#ffd76a">⚔ ${members.map(nameTag).join(', ')} set out to destroy the ${target.mob.name}!</b>`);
}
function endRaid(kind) {
  const D = G.def, R = D.raid;
  if (!R) return;
  const live = R.members.filter((m) => m.alive);
  const cmd = R.led && D.cmdr && D.cmdr.alive;
  if (kind && cmd) cmdSay('raid', cmdLine(kind === 'abort' ? 'recall' : kind === 'win' ? 'win' : 'lost'));
  else if (kind) raidSay(live[0], kind === 'lost' ? 'abort' : kind, R.target.mob.name);
  for (const m of R.members) { m.raid = null; if (m.ai) { m.ai.path = null; m.ai.repathT = 0; } }
  for (const h of R.home) h.homeGuard = false;
  if (D.objective && D.objective.startsWith('⚔')) D.objective = '';
  D.raid = null;
  D.raidCheckT = kind === 'win' ? 8 : 20;
}
function updateRaid(dt) {
  const D = G.def, R = D.raid, cmd = D.cmdr && D.cmdr.alive ? D.cmdr : null;
  if (!R) {
    if ((D.raidCheckT = (D.raidCheckT ?? 6) - dt) > 0) return;
    D.raidCheckT = 3;
    if (cmd) { planOperation(); return; }
    // no commander: the girls organise themselves, more cautiously
    const busy = G.actors.some((a) => a.alive && isFoe(a) && !isConstruct(a)) || (D.state === 'fight' && D.queue.length > 0 && D.spawnT < 3);
    const cons = livingConstructs().filter((c) => !(c.buildT > 0));
    if (!cons.length || busy || D.crystal.hp < D.crystal.max * 0.2) return;
    const pool = raidPool().filter((a) => a.health > maxHp(a) * 0.6);
    const C = D.crystal.pos;
    const target = cons.sort((x, y) => flatDist(x.pos, C) - flatDist(y.pos, C))[0];
    const depth = Math.max(0, lightDist(target.pos) - D.dark.R);
    const avgHp = pool.length ? pool.reduce((s, a) => s + a.health / maxHp(a), 0) / pool.length : 0;
    const danger = depth / 9 + target.health / 1800 + D.dark.lvl * 0.8 + (avgHp < 0.8 ? 0.6 : 0) - Math.min(4, pool.length) * 0.3;
    if (pool.length < 3 || danger > 1.9) {
      if (!target.raidRefused && raidPool().length) { target.raidRefused = true; D_raidNames = ''; raidSay(pick(raidPool()), 'refuse', target.mob.name); }
      return;
    }
    pool.sort((x, y) => (y.health / maxHp(y) - x.health / maxHp(x)) || x.pos.distanceTo(target.pos) - y.pos.distanceTo(target.pos));
    const members = pool.slice(0, Math.min(4, Math.max(3, Math.ceil(pool.length / 2))));
    launchRaid(target, members, []);
    D_raidNames = firstNames(members.slice(1));
    raidSay(members[0], 'plan', target.mob.name);
    return;
  }
  R.t += dt;
  if (R.buff && R.buff.regen) for (const m of R.members) if (m.alive && m.raid) healActor(m, R.buff.regen * dt);
  for (const m of R.members) if (m.raid && m.alive && m.health < maxHp(m) * 0.3) { m.raid = null; m.ai.path = null; m.ai.retreat = true; } // too hurt: she heads home
  const live = R.members.filter((m) => m.alive && m.raid);
  if (!R.target.alive) { endRaid('win'); return; }
  if (live.length < 2 || R.t > 75) { endRaid(live.length < 2 ? 'lost' : 'abort'); return; }
  if (R.led && cmd) { // the Commander watches the shrine and calls them back only if the home guard can't cope
    const T = shrineThreat(), home = homeStrength(null);
    const nearlyDone = R.state === 'strike' && R.target.health < R.target.char.hp * 0.3;
    const danger = T.near > home * 1.6 + 2 || D.crystal.hp < D.crystal.max * 0.3 || G.actors.some((a) => a.alive && a.mob && a.mob.boss);
    if (danger && nearlyDone && !R.pushed && D.crystal.hp > D.crystal.max * 0.3) { R.pushed = true; cmdSay('raid', cmdLine('push')); }
    else if (danger && !nearlyDone) { endRaid('abort'); return; }
  } else {
    const threat = G.actors.some((a) => a.alive && isFoe(a) && !isConstruct(a) && (a.rival || flatDist(a.pos, D.crystal.pos) < 20));
    if (threat) { endRaid('abort'); return; }
  }
  if (R.state === 'gather' && (R.t > 10 || live.every((m) => flatDist(m.pos, R.rally) < 7))) {
    R.state = 'strike';
    for (const m of live) { m.ai.path = null; m.ai.repathT = 0; }
    raidSay(live[0], 'go');
  }
}
const WAVE_LINES = ['Here they come! Everyone, stay sharp!', 'Protect the crystal, girls!', 'Nightmares, you won\'t get past us!', 'Stay together, everyone!', 'Ready? Let\'s sparkle!', 'They just keep coming...!', 'Watch the towers, they\'re going for them!'];
const prismPos = () => (G.prismPos || W.def.prism);
const MOB_FLASH = new THREE.Color(0xffffff), MOB_CHARM = new THREE.Color(0xff5fa8);
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function makeQueenMesh(d) { // a towering sorceress-queen, built ~2.4 units tall and scaled up
  const g = new THREE.Group(), body = new THREE.Group();
  const gown = std(0x2a0a3a, { r: 0.5, e: 0x4a1066, ei: 0.7 }), skin = std(0xe0d0f0, { r: 0.6, e: 0x6a4a8a, ei: 0.5 });
  const dark = std(0x1a0a24, { r: 0.4, m: 0.5, e: 0x2a0a3a, ei: 0.5 }), mag = glow(0xff2a6a, 2.8), vio = glow(0x9a3aff, 2.4);
  const skirt = mesh(new THREE.ConeGeometry(0.95, 1.35, 24, 1, true), gown, 0, 0.68, 0); skirt.material.side = THREE.DoubleSide; body.add(skirt);
  for (let k = 0; k < 3; k++) body.add(mesh(new THREE.TorusGeometry(0.92 - k * 0.24, 0.025, 6, 40), k % 2 ? vio : mag, 0, 0.04 + k * 0.42, 0).rotateX(Math.PI / 2));
  for (let k = 0; k < 10; k++) { const a = k * 0.628, sp = mesh(new THREE.ConeGeometry(0.06, 0.4, 5), dark, Math.cos(a) * 0.9, 0.12, Math.sin(a) * 0.9); sp.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); body.add(sp); }
  body.add(mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.55, 14), gown, 0, 1.6, 0));
  const jewel = mesh(GEO.heart, mag, 0, 1.62, -0.21); jewel.scale.setScalar(0.07); jewel.rotation.z = Math.PI; body.add(jewel);
  for (const sx of [-1, 1]) { // spiked pauldrons and long arms
    body.add(mesh(new THREE.SphereGeometry(0.12, 12, 10), dark, sx * 0.27, 1.85, 0));
    for (let k = 0; k < 3; k++) { const sp = mesh(new THREE.ConeGeometry(0.035, 0.22, 5), mag, sx * (0.3 + k * 0.04), 1.95 + k * 0.02, (k - 1) * 0.08); sp.rotation.z = -sx * (0.5 + k * 0.2); body.add(sp); }
    const arm = mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.7, 8), gown, sx * 0.36, 1.5, -0.05); arm.rotation.z = sx * 0.35; body.add(arm);
  }
  const scepter = new THREE.Group();
  scepter.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), dark, 0, 0, 0));
  scepter.add(mesh(new THREE.SphereGeometry(0.12, 14, 10), vio, 0, 0.85, 0));
  for (let k = 0; k < 4; k++) scepter.add(mesh(new THREE.ConeGeometry(0.025, 0.2, 4), mag, Math.cos(k * 1.57) * 0.1, 0.95, Math.sin(k * 1.57) * 0.1));
  scepter.position.set(0.55, 1.35, -0.15); scepter.rotation.z = -0.12;
  body.add(scepter); body.userData.scepter = scepter;
  const head = new THREE.Group();
  head.add(mesh(new THREE.SphereGeometry(0.16, 16, 12), skin));
  const hair = mesh(new THREE.ConeGeometry(0.2, 1.0, 14), dark, 0, -0.38, 0.12); hair.rotation.x = 0.22; head.add(hair);
  head.add(mesh(new THREE.SphereGeometry(0.17, 14, 10), dark, 0, 0.05, 0.05));
  for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.03, 8, 6), basic(0xff2a6a), sx * 0.06, 0, -0.145); e.scale.set(1.4, 0.7, 0.6); head.add(e); }
  const crown = new THREE.Group();
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, tall = k % 2 ? 0.2 : 0.36; const c = mesh(new THREE.ConeGeometry(0.035, tall, 5), k % 2 ? vio : mag, Math.cos(a) * 0.15, tall / 2, Math.sin(a) * 0.15); crown.add(c); }
  crown.add(mesh(new THREE.TorusGeometry(0.155, 0.02, 6, 24), dark, 0, 0.02, 0).rotateX(Math.PI / 2));
  crown.position.y = 0.13; head.add(crown);
  head.position.set(0, 2.08, 0);
  body.add(head); body.userData.head = head;
  const wings = [];
  for (const sx of [-1, 1]) { // vast tattered bat wings
    const w = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const bone = mesh(new THREE.CylinderGeometry(0.015, 0.02, 1.3 - k * 0.12, 5), dark, 0, 0, 0);
      bone.position.set(sx * (0.25 + k * 0.28), 0.35 - k * 0.15, 0); bone.rotation.z = sx * (1.0 + k * 0.32); w.add(bone);
      const memb = mesh(new THREE.ConeGeometry(0.28, 1.25 - k * 0.12, 3), new THREE.MeshStandardMaterial({ color: 0x2a0a3a, emissive: 0xa01a5a, emissiveIntensity: 0.8, transparent: true, opacity: 0.9, side: THREE.DoubleSide }), sx * (0.3 + k * 0.28), 0.25 - k * 0.15, 0.02);
      memb.rotation.z = sx * (1.0 + k * 0.32); memb.scale.z = 0.08; w.add(memb);
    }
    w.position.set(sx * 0.15, 1.75, 0.22); w.rotation.y = -sx * 0.35;
    body.add(w); wings.push(w);
  }
  body.userData.qwings = wings;
  const orbs = new THREE.Group(); // a court of shadow orbs circling her
  for (let k = 0; k < 6; k++) { const o = mesh(new THREE.SphereGeometry(0.09, 12, 10), k % 2 ? vio : mag, 0, 0, 0); orbs.add(o); }
  g.add(orbs); g.userData.orbs = orbs;
  const aura = mesh(new THREE.RingGeometry(1.05, 1.45, 48), basic(0xff2a6a, { opacity: 0.35, add: true, side: THREE.DoubleSide }), 0, 0.03, 0); aura.rotation.x = -Math.PI / 2; g.add(aura); g.userData.aura = aura;
  const ward = mesh(new THREE.SphereGeometry(1.35, 20, 14), basic(0xb070ff, { opacity: 0.2, add: true }), 0, 1.2, 0); ward.visible = false;
  const ice = mesh(new THREE.IcosahedronGeometry(1.4, 0), new THREE.MeshStandardMaterial({ color: 0xcff4ff, emissive: 0x5ab8ff, emissiveIntensity: 0.3, transparent: true, opacity: 0.4, flatShading: true }), 0, 1.2, 0); ice.visible = false;
  g.add(body, ward, ice);
  g.scale.setScalar(d.scale);
  g.traverse((o) => { if (o.isMesh) { o.material.fog = false; if (o !== ward && o !== ice && o !== aura) o.castShadow = true; } }); // she looms out of the darkness, never hidden by it
  return { group: g, body, ward, ice, flashMats: [gown, skin] };
}
function makeMobMesh(d, elite) {
  if (d.queen) return makeQueenMesh(d);
  if (d.construct) return makeConstructMesh(d);
  const g = new THREE.Group(), body = new THREE.Group();
  const skin = std(d.color, { r: 0.6, m: 0.1, e: d.color, ei: 0.3 }), eyeM = basic(d.eye), dark = std(0x120818, { r: 0.8 });
  if (d.robe) {
    body.add(mesh(new THREE.ConeGeometry(0.5, 1.5, 10), skin, 0, 0.75, 0));
    body.add(mesh(new THREE.SphereGeometry(0.32, 12, 10), dark, 0, 1.55, 0));
    const hood = mesh(new THREE.ConeGeometry(0.38, 0.6, 10), skin, 0, 1.75, 0.05); body.add(hood);
    for (const sx of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeM, sx * 0.11, 1.55, -0.28));
    const orb = mesh(new THREE.SphereGeometry(0.16, 12, 10), basic(0x9a3aff), 0.45, 1.2, -0.35); body.add(orb);
    body.userData.orb = orb;
  } else if (d.fly) {
    const blob = mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshStandardMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }), 0, 0.5, 0);
    body.add(blob);
    const tail = mesh(new THREE.ConeGeometry(0.32, 0.9, 10), basic(d.color, { opacity: 0.5, add: true }), 0, -0.1, 0.1); tail.rotation.x = Math.PI + 0.3; body.add(tail);
    for (const sx of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.08, 8, 6), eyeM, sx * 0.15, 0.58, -0.36));
    const mouth = mesh(new THREE.SphereGeometry(0.07, 8, 6), basic(0x05000a), 0, 0.4, -0.38); mouth.scale.y = 1.6; body.add(mouth);
    g.userData.flyMat = blob.material;
    if (d.batty) for (const sx of [-1, 1]) { const w = mesh(GEO.heart, std(0x1a0a2a, { e: 0x3a0a2a, ei: 0.3 }), sx * 0.55, 0.55, 0); w.material.side = THREE.DoubleSide; w.scale.set(0.5, 0.32, 0.05); w.rotation.set(-Math.PI / 2, 0, sx * 1.9); body.add(w); (body.userData.wings ||= []).push(w); }
  } else if (d.totem) {
    const pillar = mesh(new THREE.CylinderGeometry(0.45, 0.8, 3.2, 5), skin, 0, 1.6, 0); body.add(pillar);
    for (let k = 0; k < 5; k++) {
      const sp = mesh(new THREE.ConeGeometry(0.12, 0.7, 5), dark, Math.cos(k * 1.256) * 0.7, 0.9 + (k % 2) * 0.9, Math.sin(k * 1.256) * 0.7);
      sp.lookAt(sp.position.clone().multiplyScalar(3).setY(sp.position.y + 0.5)); sp.rotateX(Math.PI / 2); body.add(sp);
    }
    const eye = mesh(new THREE.SphereGeometry(0.35, 14, 10), eyeM, 0, 3.7, 0); body.add(eye);
    const iris = mesh(new THREE.SphereGeometry(0.16, 10, 8), basic(0x05000a), 0, 3.7, -0.26); body.add(iris);
    const aura = mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), basic(0xff2a6a, { opacity: 0.6, add: true }), 0, 0.08, 0); aura.rotation.x = Math.PI / 2; aura.scale.setScalar(18);
    g.add(aura);
    body.userData.eye = eye; body.userData.iris = iris; g.userData.aura = aura;
  } else {
    const blob = mesh(new THREE.SphereGeometry(0.55, 16, 12), skin, 0, 0.58, 0); blob.scale.set(1, 0.92, 1); body.add(blob);
    for (const sx of [-1, 1]) {
      body.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), eyeM, sx * 0.19, 0.68, -0.47));
      if (!d.bomb) { const horn = mesh(new THREE.ConeGeometry(0.09, 0.32, 6), dark, sx * 0.28, 1.05, 0); horn.rotation.z = -sx * 0.35; body.add(horn); }
      body.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), dark, sx * 0.24, 0.1, -0.05));
    }
    const mouth = mesh(new THREE.BoxGeometry(0.3, 0.04, 0.04), basic(0xffffff), 0, 0.45, -0.52); body.add(mouth);
    for (let k = -1; k <= 1; k++) body.add(mesh(new THREE.BoxGeometry(0.02, 0.09, 0.05), basic(0xffffff), k * 0.1, 0.45, -0.52)); // stitched grin
    if (d.bomb) { // a lit fuse on top
      body.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), dark, 0, 1.2, 0));
      const spark = mesh(GEO.star, basic(0xffd23f), 0, 1.4, 0); spark.scale.setScalar(0.1); body.add(spark);
      body.userData.spark = spark;
      for (let k = 0; k < 4; k++) body.add(mesh(new THREE.TorusGeometry(0.56, 0.03, 4, 20), basic(0xffd23f), 0, 0.3 + k * 0.18, 0).rotateX(Math.PI / 2));
    }
    if (d.stalker) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const cl = mesh(new THREE.ConeGeometry(0.03, 0.45, 4), glow(d.eye, 1.6), sx * (0.45 + k * 0.05), 0.35, -0.35 - k * 0.06); cl.rotation.x = -1.2; body.add(cl); }
    if (d.shield) {
      const sh = mesh(new THREE.BoxGeometry(1.0, 1.1, 0.12), std(0x3a3a4a, { m: 0.8, r: 0.3, e: 0x2a0a1a, ei: 0.3 }), 0.15, 0.6, -0.72); body.add(sh);
      const em = mesh(GEO.star, glow(d.eye, 1.6), 0.15, 0.62, -0.8); em.scale.setScalar(0.16); body.add(em);
      const helm = mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x3a3a4a, { m: 0.8, r: 0.3 }), 0, 0.75, 0); body.add(helm);
      const plume = mesh(new THREE.ConeGeometry(0.08, 0.5, 6), glow(d.eye, 1.4), 0, 1.35, 0.1); plume.rotation.x = 0.4; body.add(plume);
    }
    if (d.spit) { const sac = mesh(new THREE.SphereGeometry(0.4, 12, 10), std(0x8acc2a, { e: 0x5a8a1a, ei: 0.5 }), 0, 0.85, 0.35); body.add(sac); const gape = mesh(new THREE.SphereGeometry(0.2, 10, 8), basic(0xb8ff3a), 0, 0.5, -0.5); gape.scale.set(1.2, 0.8, 0.5); body.add(gape); }
    if (d.spikes) for (let k = 0; k < 5; k++) { const sp = mesh(new THREE.ConeGeometry(0.08, 0.3, 6), dark, (k - 2) * 0.15, 0.95 - Math.abs(k - 2) * 0.08, 0.35); sp.rotation.x = 0.9; body.add(sp); }
    if (d.boss) {
      const crown = new THREE.Group();
      for (let k = 0; k < 5; k++) { const c = mesh(new THREE.ConeGeometry(0.06, 0.22, 5), glow(0xff2a6a, 2), Math.cos(k * 1.256) * 0.2, 0, Math.sin(k * 1.256) * 0.2); crown.add(c); }
      crown.position.y = 1.2; body.add(crown);
      const cape = mesh(new THREE.ConeGeometry(0.6, 0.9, 12, 1, true), std(0x7a0a2a, { r: 0.7 }), 0, 0.45, 0.1); cape.material.side = THREE.DoubleSide; body.add(cape);
    }
  }
  if (d.mini) { // a crimson crown of horns and a pulsing danger ring mark a miniboss
    const horns = new THREE.Group();
    for (let k = 0; k < 6; k++) { const h = mesh(new THREE.ConeGeometry(0.05, 0.26, 5), glow(0xff2a4a, 2.2), Math.cos(k * 1.047) * 0.18, 0, Math.sin(k * 1.047) * 0.18); h.rotation.z = Math.cos(k * 1.047) * -0.4; h.rotation.x = Math.sin(k * 1.047) * 0.4; horns.add(h); }
    horns.position.y = d.robe ? 2.1 : d.fly ? 0.95 : 1.22;
    body.add(horns);
    const halo = mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 36), basic(0xff2a4a, { opacity: 0.75, add: true }), 0, d.fly ? -0.4 : 0.05, 0); halo.rotation.x = Math.PI / 2;
    g.add(halo);
    g.userData.halo = halo;
    if (d.fly) for (const sx of [-1, 1]) { // shadowy wings
      const wing = mesh(new THREE.ConeGeometry(0.35, 1.3, 4), new THREE.MeshStandardMaterial({ color: 0x120830, emissive: d.eye, emissiveIntensity: 0.25, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), sx * 0.7, 0.55, 0.1);
      wing.rotation.z = sx * 1.25; wing.scale.z = 0.25; body.add(wing);
      (body.userData.wings ||= []).push(wing);
    }
  }
  if (elite) { // golden crown + halo ring marks an elite
    const crownG = new THREE.Group();
    for (let k = 0; k < 4; k++) crownG.add(mesh(new THREE.ConeGeometry(0.05, 0.18, 4), glow(0xffd76a, 2.2), Math.cos(k * 1.57) * 0.14, 0, Math.sin(k * 1.57) * 0.14));
    crownG.position.y = d.robe ? 2.1 : 1.22;
    body.add(crownG);
    const halo = mesh(new THREE.TorusGeometry(0.75, 0.04, 6, 32), basic(0xffd76a, { opacity: 0.7, add: true }), 0, 0.05, 0); halo.rotation.x = Math.PI / 2;
    g.add(halo);
    g.userData.halo = halo;
  }
  const ward = mesh(new THREE.SphereGeometry(d.robe ? 1.1 : 0.9, 16, 12), basic(0xb070ff, { opacity: 0.22, add: true }), 0, d.robe ? 1.0 : 0.6, 0);
  ward.visible = false;
  const ice = mesh(new THREE.IcosahedronGeometry(d.robe ? 1.2 : 0.95, 0), new THREE.MeshStandardMaterial({ color: 0xcff4ff, emissive: 0x5ab8ff, emissiveIntensity: 0.3, roughness: 0.05, transparent: true, opacity: 0.55, flatShading: true }), 0, d.robe ? 1.0 : 0.6, 0);
  ice.visible = false;
  g.add(body, ward, ice);
  g.scale.setScalar(d.scale * (elite ? 1.25 : 1));
  g.traverse((o) => { if (o.isMesh && o !== ward && o !== ice) o.castShadow = true; });
  return { group: g, body, ward, ice, flashMats: [skin] };
}
// what each nightmare goes after: rushers barrel up to the crystal, hunters stalk the magical girls,
// sappers tear down towers, and the rest fight whatever is in front of them
function mobRole(type, d) {
  if (d.boss || d.mini || d.construct || d.totem) return 'any';
  if (type === 'brute' || type === 'knight') return 'rush';
  if (type === 'stalker' || type === 'bat') return 'hunt';
  if (type === 'bomber' || type === 'spitter') return 'siege';
  if (type === 'gloom') return pick(['rush', 'rush', 'hunt', 'hunt', 'siege', 'any']);
  if (type === 'wisp') return pick(['hunt', 'siege']);
  return 'any';
}
function makeMob(type, elite = false) {
  const d = MOBS[type], D = G.def;
  const wmul = d.boss ? 1 : 1 + 0.05 * Math.max(0, D.wave - 1);
  const hp = Math.round(d.hp * D.hpMul * wmul * (elite ? 2.2 : 1) * (d.mini ? 0.5 + 0.5 * Math.min(1, D.crowd) : 1));
  const c = { id: 'mob', mob: true, name: (elite ? '★ Elite ' : '') + d.name, icon: '☠', color: elite ? 0xffd76a : d.eye, accent: d.color, hp, speed: d.speed * (elite ? 1.1 : 1), main: { kind: 'mob', rate: d.rate } };
  const a = makeActor(c, false);
  Object.assign(a, { mob: d, team: 'dark', hr: d.hr * (elite ? 1.2 : 1), hh: d.hh * (elite ? 1.2 : 1), health: c.hp, spawnT: 0.5, elite, eliteT: 3,
    dmgMul: (1 + 0.035 * Math.max(0, D.wave - 1)) * (elite ? 1.4 : 1) * DD().dmg, cdA: rand(1, 3), cdB: rand(1, 3), cdC: rand(4, 7), windT: 0, rushT: 0, fuseT: 0, enraged: false,
    isBoss: !!(d.boss || d.mini), mA: rand(4, 6), mB: rand(6, 8), splits: 0 });
  a.role = mobRole(type, d);
  a.mesh = makeMobMesh(d, elite);
  scene.add(a.mesh.group);
  a.ai = { diff: { speed: 1 }, thinkT: rand(0, 0.3), target: null, path: null, pi: 0, repathT: 0, stuck: 0, shotT: rand(0.5, 1.5) };
  return a;
}
function spawnMobAt(type, pos, elite = false) {
  const D = G.def;
  const m = makeMob(type, elite);
  m.pos.copy(pos);
  if (m.mob.fly) m.pos.y += 3;
  m.yaw = Math.atan2(m.pos.x - D.crystal.pos.x, m.pos.z - D.crystal.pos.z);
  m.alive = true;
  m.mesh.group.visible = true;
  G.actors.push(m);
  burst(centerOf(m, tA), 16, 4, [0x5a2a8a, 0x111111, m.mob.eye], 0.6, 0.12);
  if (NEW_MOB_INTRO[type] && !(D.seen ||= {})[type]) { D.seen[type] = true; centerMsg(`New nightmare: ${m.mob.name}`, 3, NEW_MOB_INTRO[type]); }
  return m;
}
function spawnMob(entry) {
  if (entry === 'rival') { spawnRival(); return; }
  if (entry === 'leader:paladin') { spawnRival(G.player.char.id === 'paladin' ? {} : { id: 'paladin', leader: true }); return; }
  if (entry === 'leader') { spawnRival(G.player.char.id === 'eclipse' ? {} : { id: 'eclipse', leader: true }); return; }
  const mini = entry.startsWith('mini:'), forced = entry.endsWith('*'), D = G.def;
  const type = mini ? entry.slice(5) : forced ? entry.slice(0, -1) : entry;
  const eliteChance = !mini && D.wave >= 3 && !['bomber', 'totem', 'boss'].includes(type) ? Math.min(0.6, (0.04 + D.wave * 0.025) * DD().elite) + (D.event && D.event.id === 'hexstorm' ? 0.25 : 0) : 0;
  const gate = D.rift && type !== 'boss' && Math.random() < 0.35 ? D.rift : gatePos();
  const m = spawnMobAt(type, gate.clone().add(tv.set(rand(-1.5, 1.5), 0.1, rand(-1.5, 1.5))), forced || Math.random() < eliteChance);
  if (forced) { feed(`<b style="color:#ffd76a">${m.name}</b> has entered the battlefield!`); play('roar', m.pos, 0.8); }
  if (mini) {
    centerMsg(`⚠ ${m.name} ⚠`, 3, MINI_INTRO[type]);
    feed(`Miniboss <b style="color:#ff6a9a">${m.name}</b> has crawled out of a portal!`);
    ring(m.pos, 0xff2a4a, 1, 9, 1);
    burst(centerOf(m, tA), 50, 8, [m.mob.color, 0xff2a4a, 0x111111], 0.9, 0.16);
    play('roar');
  }
  if (type === 'boss') {
    D.allyT = 9; // the shrine calls for help...
    m.phase = 0; m.cdC = 10; m.cdD = 14; m.cdA = 8; m.cdB = 6;
    m.spawnT = m.spawnMax = 3.5; // she rises slowly out of the portal
    m.protect = 3.5;
    const at = m.pos.clone();
    const pillar = mesh(new THREE.CylinderGeometry(5, 7, 90, 32, 1, true), basic(0x9a3aff, { opacity: 0.55, add: true, side: THREE.DoubleSide }), at.x, at.y + 40, at.z);
    temp(pillar, 3.5, (o, f) => { o.material.opacity = 0.55 * (1 - f); o.scale.set(1 + f * 0.5, 1, 1 + f * 0.5); });
    const pool = mesh(new THREE.CircleGeometry(9, 48), basic(0x12001e, { opacity: 0.85, side: THREE.DoubleSide }), at.x, at.y + 0.06, at.z); pool.rotation.x = -Math.PI / 2;
    temp(pool, 5, (o, f) => { o.scale.setScalar(Math.min(1, f * 4)); o.material.opacity = 0.85 * (f > 0.7 ? (1 - f) / 0.3 : 1); });
    for (let k = 0; k < 4; k++) ring(at, k % 2 ? 0xff2a6a : 0x9a3aff, 1, 14 + k * 5, 1.2 + k * 0.5);
    flashLight(at.clone().setY(at.y + 6), 0x9a3aff, 900, 3);
    centerMsg('☠ THE NIGHTMARE QUEEN ☠', 4, 'She rises from the abyss! Stand together, girls!');
    setTimeout(() => chatLine(`<b style="color:#ff2a6a">☠ The Nightmare Queen:</b> <i>"Little lights... I have devoured a thousand worlds. Kneel before your Queen."</i>`), 1500);
    const cocoon = mesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshStandardMaterial({ color: 0x12001e, emissive: 0x9a3aff, emissiveIntensity: 0.6, transparent: true, opacity: 0.8, flatShading: true }), 0, 1.2, 0);
    cocoon.visible = false;
    m.mesh.group.add(cocoon);
    m.cocoonMesh = cocoon;
    ring(m.pos, 0xff2a6a, 1, 12, 1.2);
    play('bigBoom', m.pos);
    play('roar');
  }
}

/* --- the crystal --- */
const towersUp = () => (G.def ? G.def.towers.filter((T) => T.alive && T.lit !== false).length : 0);
function damageCrystal(amt) {
  const C = G.def && G.def.crystal;
  if (!C || G.over) return;
  amt *= 1 - Math.min(0.6, 0.1 * towersUp()); // every standing Star Tower shields the crystal a little (up to 60%)
  C.hp -= amt;
  C.hurtT = 0.25;
  if (G.time - C.warnT > 6 && C.hp < C.max * 0.35) { C.warnT = G.time; centerMsg('The crystal is in danger!', 1.5); play('alarm'); }
  if (C.hp <= 0 && G.def.mods.phoenix === 1) { // the Phoenix Feather burns to save the shrine
    G.def.mods.phoenix = 2;
    C.hp = C.max * 0.4;
    burst(C.center, 160, 14, [0xff7a2a, 0xffd76a, 0xffffff], 1.4, 0.2, -0.3);
    flashLight(C.center, 0xff9a3a, 600, 1);
    centerMsg('🔥 PHOENIX FEATHER 🔥', 2.5, 'The crystal is reborn from its ashes!');
    play('phoenix');
    for (const a of G.actors) if (isFoe(a) && a.alive && flatDist(a.pos, C.pos) < 12) damage(a, 120, null, SK.judgment, tB.copy(a.pos).sub(C.pos).setY(0).normalize().multiplyScalar(16).setY(6));
    return;
  }
  if (C.hp <= 0) {
    C.hp = 0;
    burst(C.center, 160, 16, [0xff7ac3, 0xb99bff, 0x7fe7ff, 0xffffff], 1.6, 0.25, 0.4);
    boom(C.center, 9, 0xff7ac3, 1);
    flashLight(C.center, 0xff7ac3, 600, 1);
    play('bigBoom', C.center);
    C.vis.visible = false;
    G.def.result = 'lose';
    endMatch(null);
  }
}
function buildCrystal(pos) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffd6f0, emissive: 0xff7ac3, emissiveIntensity: 1.1, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.88, flatShading: true });
  const gem = mesh(GEO.octa, mat, 0, 0, 0); gem.scale.set(1.0, 2.0, 1.0);
  const core = mesh(GEO.octa, basic(0xffffff), 0, 0, 0); core.scale.set(0.35, 0.7, 0.35);
  const orbit = new THREE.Group();
  for (let k = 0; k < 6; k++) { const s = mesh(GEO.octa, glow(PASTELS[k], 2), Math.cos(k * 1.047) * 1.8, Math.sin(k * 2) * 0.4, Math.sin(k * 1.047) * 1.8); s.scale.set(0.12, 0.25, 0.12); orbit.add(s); }
  const ringM = mesh(new THREE.TorusGeometry(1.6, 0.06, 6, 40), basic(0xffd76a), 0, -1.6, 0); ringM.rotation.x = Math.PI / 2;
  g.add(gem, core, orbit, ringM);
  g.position.copy(pos).add(tv.set(0, 2.0, 0));
  scene.add(g);
  return { group: g, gem, mat, orbit };
}

/* --- Star Towers: they shoot nightmares, nightmares tear them down --- */
function makeTower(p) {
  const y = groundAt(p.x, p.z, p.y + 1) ?? p.y;
  const pos = new THREE.Vector3(p.x, y, p.z);
  const g = new THREE.Group(), body = new THREE.Group();
  const white = std(0xfff4f8, { r: 0.35 }), pink = std(0xff9ad0, { r: 0.4, e: 0xff7ac3, ei: 0.2 }), gold = std(0xffd76a, { r: 0.25, m: 0.8 });
  body.add(mesh(new THREE.CylinderGeometry(0.6, 0.85, 0.8, 8), white, 0, 0.4, 0));
  body.add(mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.4, 8), pink, 0, 2.0, 0));
  body.add(mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 20), gold, 0, 3.2, 0).rotateX(Math.PI / 2));
  for (let k = 0; k < 4; k++) body.add(mesh(new THREE.ConeGeometry(0.08, 0.35, 5), gold, Math.cos(k * 1.57) * 0.42, 3.4, Math.sin(k * 1.57) * 0.42));
  const starMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd76a, emissiveIntensity: 2.4 });
  const star = mesh(GEO.star, starMat, 0, 3.9, 0); star.scale.setScalar(0.32);
  body.add(star);
  const rubble = new THREE.Group();
  for (let k = 0; k < 6; k++) { const r = mesh(GEO.cube, k % 2 ? white : pink, rand(-0.8, 0.8), 0.15, rand(-0.8, 0.8)); r.scale.set(rand(0.3, 0.6), rand(0.2, 0.4), rand(0.3, 0.6)); r.rotation.set(rand(0, 1), rand(0, 3), rand(0, 1)); rubble.add(r); }
  rubble.add(mesh(new THREE.CylinderGeometry(0.6, 0.85, 0.4, 8), std(0x8a8090, { r: 0.9 }), 0, 0.2, 0));
  rubble.visible = false;
  const rebuildRing = mesh(new THREE.TorusGeometry(3, 0.06, 6, 48), basic(0xffd76a, { opacity: 0.6, add: true }), 0, 0.1, 0); rebuildRing.rotation.x = Math.PI / 2; rebuildRing.visible = false;
  // a little billboard health bar
  const bar = new THREE.Group();
  bar.add(mesh(new THREE.PlaneGeometry(1.6, 0.16), basic(0x2a1238, { opacity: 0.8 })));
  const fill = mesh(new THREE.PlaneGeometry(1.5, 0.1), basic(0xffd76a), 0, 0, 0.01);
  bar.add(fill);
  bar.position.y = 4.7;
  g.add(body, rubble, rebuildRing, bar);
  g.position.copy(pos);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(g);
  G.def.meshes.push(g);
  return {
    tower: true, name: 'Star Tower', char: { id: 'tower', hp: TOWER_HP, icon: '✦' }, color: 0xffd76a, team: 'light', isPlayer: false,
    pos, vel: new THREE.Vector3(), hr: 0.7, hh: 4.2, st: newStatus(), alive: true, health: TOWER_HP, armor: 0, ult: 0, protect: 0, frags: 0,
    flash: 0, lastHurtT: -99, lastAttacker: null, shotT: rand(0, 0.5), thinkT: 0, target: null, rebuild: 0,
    g, body, rubble, rebuildRing, bar, fill, star, starMat, top: pos.clone().add(new THREE.Vector3(0, 3.9, 0)),
  };
}
function towerDown(T) {
  if (G.def.state !== 'fight' && Math.random() < 0.6) cmdSay('tower'); // mid-fight she gives a direct rebuild order instead
  T.alive = false;
  T.health = 0;
  T.st = newStatus();
  T.body.visible = false;
  T.rubble.visible = true;
  burst(T.top, 60, 8, [0xff9ad0, 0xffd76a, 0xffffff, 0x8a8090], 1, 0.15, 0.6);
  boom(T.top, 3, 0xffd76a, 0.4);
  play('crumble', T.pos);
  centerMsg('A Star Tower has fallen!', 2, `The crystal's ward weakens · ${towersUp()} tower${towersUp() === 1 ? '' : 's'} left · stand at the ruins to rebuild`);
  feed('<b style="color:#ff5a6a">A Star Tower was destroyed!</b>');
}
function reviveTower(T, hpFrac = 0.6) {
  T.alive = true;
  T.health = TOWER_HP * hpFrac;
  T.rebuild = 0;
  T.body.visible = true;
  T.rubble.visible = false;
  T.rebuildRing.visible = false;
  burst(T.top, 50, 6, 'rainbow', 0.9, 0.12);
  ring(T.pos, 0xffd76a, 0.5, 4, 0.6);
  play('build', T.pos);
  feed('<b style="color:#ffd76a">✦ A Star Tower has been rebuilt!</b>');
}
function nearestTower(p, maxD) {
  let best = null, bd = maxD;
  if (!G.def) return null;
  for (const T of G.def.towers) {
    if (!T.alive) continue;
    const d = flatDist(T.pos, p);
    if (d < bd) { bd = d; best = T; }
  }
  return best;
}
function towerAt(p, pad = 0.3) {
  if (!G.def) return null;
  for (const T of G.def.towers) if (T.alive && flatDist(T.pos, p) < T.hr + pad && p.y > T.pos.y - 0.2 && p.y < T.pos.y + T.hh) return T;
  return null;
}
SK.shrineBolt = { dmg: 20, speed: 62, size: 0.24, life: 1.2, vis: 'star', color: 0xfff0a0, verb: 'smote', fx: 'spark', homing: 1.2 };
function buildShrineGuns() { // three star sentinels orbit the crystal and shoot anything that comes close
  const D = G.def, C = D.crystal;
  const g = new THREE.Group();
  g.position.copy(C.center);
  const gold = std(0xffd76a, { r: 0.25, m: 0.8 }), sMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff0a0, emissiveIntensity: 2.6 });
  const ring1 = mesh(new THREE.TorusGeometry(2.4, 0.05, 6, 64), basic(0xffd76a, { opacity: 0.55, add: true }));
  ring1.rotation.x = Math.PI / 2;
  g.add(ring1);
  const guns = [];
  for (let k = 0; k < 3; k++) {
    const s = new THREE.Group();
    const st = mesh(GEO.star, sMat); st.scale.setScalar(0.38);
    const hoop = mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20), gold);
    s.add(st, hoop);
    g.add(s);
    guns.push({ m: s, st, hoop, shotT: k * 0.45 });
  }
  scene.add(g); D.meshes.push(g);
  D.ward = {
    tower: true, invulnWard: true, name: 'Shrine Crystal', char: { id: 'shrine', hp: 1, icon: '💎' }, color: 0xfff0a0, team: 'light', isPlayer: false,
    pos: C.pos.clone(), vel: new THREE.Vector3(), hr: 1, hh: 4, st: newStatus(), alive: true, health: 1, armor: 0, ult: 0, protect: 0, frags: 0,
    flash: 0, lastHurtT: -99, lastAttacker: null, g, guns, thinkT: 0, target: null, spin: 0,
  };
}
function updateShrineGuns(dt) {
  const D = G.def, S = D.ward;
  if (!S) return;
  S.spin += dt * (S.target ? 1.6 : 0.6);
  S.thinkT -= dt;
  if (S.thinkT <= 0) {
    S.thinkT = 0.25;
    let best = null, bd = 24 * (D.mods.shrineR || 1);
    for (const a of G.actors) {
      if (!isFoe(a) || !a.alive || a.spawnT > 0 || a.cocoon) continue;
      const dd = a.pos.distanceTo(D.crystal.pos);
      if (dd < bd && canSee(D.crystal.center, a)) { bd = dd; best = a; }
    }
    S.target = best;
  }
  S.guns.forEach((gn, k) => {
    const a = S.spin + (k * Math.PI * 2) / 3;
    gn.m.position.set(Math.cos(a) * 2.4, 1.2 + Math.sin(G.time * 2 + k) * 0.25, Math.sin(a) * 2.4);
    gn.st.rotation.y = G.time * 3;
    gn.hoop.rotation.y = -G.time * 2;
    gn.shotT -= dt;
    const tg = S.target;
    if (tg && tg.alive && gn.shotT <= 0 && D.state !== 'break') {
      gn.shotT = 1.35;
      const from = gn.m.getWorldPosition(new THREE.Vector3());
      const aim = centerOf(tg, new THREE.Vector3()).addScaledVector(tg.vel, from.distanceTo(tg.pos) / SK.shrineBolt.speed * 0.8);
      const dir = aim.sub(from).normalize();
      spawnProjAt(S, SK.shrineBolt, from.addScaledVector(dir, 0.4), dir.multiplyScalar(SK.shrineBolt.speed));
      play('starShot', from, 0.2);
      beam(gn.m.getWorldPosition(new THREE.Vector3()), D.crystal.center, 0xfff0a0, 0.04, 0.15);
    }
  });
}
function updateTowers(dt) {
  const D = G.def;
  for (const T of D.towers) {
    T.bar.quaternion.copy(camera.quaternion);
    if (!T.alive) {
      const builders = G.actors.filter((a) => !isFoe(a) && a.alive && flatDist(a.pos, T.pos) < 3.2 && Math.abs(a.pos.y - T.pos.y) < 2.5).length;
      T.rebuildRing.visible = true;
      T.rebuildRing.rotation.z = G.time;
      T.rebuildRing.material.opacity = 0.3 + Math.sin(G.time * 4) * 0.2;
      if (builders) {
        T.rebuild += dt * (D.state === 'break' ? 0.34 : 0.17) * (1 + (builders - 1) * 0.5);
        if (Math.random() < dt * 20) spawnPart(tC.set(T.pos.x + rand(-1, 1), T.pos.y + rand(0, 3) * T.rebuild, T.pos.z + rand(-1, 1)), bv.set(0, 2, 0), 0.6, 0.07, pick(PASTELS));
        if (T.rebuild >= 1) reviveTower(T);
      } else T.rebuild = Math.max(0, T.rebuild - dt * 0.05);
      T.fill.scale.x = Math.max(0.001, T.rebuild);
      T.fill.position.x = -0.75 * (1 - T.rebuild);
      T.fill.material.color.set(0x7fe7ff);
      T.bar.visible = T.rebuild > 0;
      continue;
    }
    T.bar.visible = true;
    const f = clamp(T.health / TOWER_HP, 0, 1);
    T.fill.scale.x = Math.max(0.001, f);
    T.fill.position.x = -0.75 * (1 - f);
    T.fill.material.color.set(f > 0.5 ? 0xffd76a : f > 0.25 ? 0xff9a3a : 0xff3a4a);
    T.star.rotation.y = G.time * 2;
    T.star.position.y = 3.9 + Math.sin(G.time * 2 + T.pos.x) * 0.1;
    T.flash = Math.max(0, T.flash - dt * 5);
    T.starMat.emissive.set(T.flash > 0 ? 0xff3a4a : T.lit === false ? 0x2a1a3a : 0xffd76a);
    T.thinkT -= dt; T.shotT -= dt;
    if (T.thinkT <= 0) {
      T.thinkT = 0.3;
      let best = null, bd = 26;
      for (const a of G.actors) {
        if (!isFoe(a) || !a.alive || a.spawnT > 0) continue;
        const dd = a.pos.distanceTo(T.pos);
        if (dd < bd && canSee(T.top, a)) { bd = dd; best = a; }
      }
      T.target = best;
    }
    const tg = T.target;
    if (tg && tg.alive && T.shotT <= 0 && T.lit !== false) {
      T.shotT = 0.5;
      const aim = centerOf(tg, new THREE.Vector3()).addScaledVector(tg.vel, T.top.distanceTo(tg.pos) / SK.towerBolt.speed * 0.8);
      const dir = aim.sub(T.top).normalize();
      spawnProjAt(T, SK.towerBolt, T.top.clone().addScaledVector(dir, 0.5), dir.multiplyScalar(SK.towerBolt.speed));
      play('starShot', T.top, 0.22);
    }
  }
}

/* --- telegraphed ground blasts (warning circle, then boom) --- */
function telegraph(pos, r, delay, dmg, owner, opts = {}) {
  const y = groundAt(pos.x, pos.z, pos.y + 1.5) ?? pos.y;
  const g = new THREE.Group();
  const edge = mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), basic(opts.color || 0xff2a6a, { opacity: 0.9, add: true }));
  edge.rotation.x = Math.PI / 2;
  const fill = mesh(new THREE.CircleGeometry(1, 32), basic(opts.color || 0xff2a6a, { opacity: 0.25, add: true, side: THREE.DoubleSide }));
  fill.rotation.x = -Math.PI / 2;
  g.add(edge, fill);
  edge.scale.setScalar(r);
  g.position.set(pos.x, y + 0.08, pos.z);
  let cake = null;
  if (opts.cake) { // a giant layered cake, falling from the sky
    cake = new THREE.Group();
    const s = r * 0.55;
    cake.add(mesh(new THREE.CylinderGeometry(s, s, s * 0.6, 24), std(0xffe8f0, { r: 0.6 }), 0, s * 0.3, 0));
    cake.add(mesh(new THREE.CylinderGeometry(s * 1.02, s * 1.02, s * 0.12, 24), std(0xff8ac0, { r: 0.4 }), 0, s * 0.5, 0));
    cake.add(mesh(new THREE.CylinderGeometry(s * 0.65, s * 0.65, s * 0.45, 24), std(0xfff4e0, { r: 0.6 }), 0, s * 0.82, 0));
    cake.add(mesh(new THREE.SphereGeometry(s * 0.16, 12, 10), std(0xff2a4a, { r: 0.2, e: 0xff2a4a, ei: 0.3 }), 0, s * 1.15, 0));
    for (let k = 0; k < 8; k++) cake.add(mesh(new THREE.SphereGeometry(s * 0.09, 8, 6), std(0xffffff, { r: 0.5 }), Math.cos(k * 0.785) * s, s * 0.62, Math.sin(k * 0.785) * s));
    cake.position.y = 22;
    g.add(cake);
  }
  scene.add(g);
  G.telegraphs.push({ pos: new THREE.Vector3(pos.x, y, pos.z), r, t: delay, max: delay, dmg, owner, m: g, fill, opts, cake });
}
function updateTelegraphs(dt) {
  for (let i = G.telegraphs.length - 1; i >= 0; i--) {
    const T = G.telegraphs[i];
    T.t -= dt;
    const f = 1 - Math.max(0, T.t) / T.max;
    T.fill.scale.setScalar(T.r * f);
    if (T.cake) { T.cake.position.y = 22 * (1 - f) * (1 - f); T.cake.rotation.y += dt * 2; }
    if (T.opts.meteor) spawnPart(tC.set(T.pos.x + rand(-0.4, 0.4), T.pos.y + 14 * (1 - f) + 0.5, T.pos.z + rand(-0.4, 0.4)), bv.set(0, -6, 0), 0.4, 0.2, pick([0xff2a6a, 0x2a0a3a]));
    if (T.t > 0) continue;
    scene.remove(T.m);
    G.telegraphs.splice(i, 1);
    if (G.over) continue;
    const c = T.pos.clone().setY(T.pos.y + 0.6);
    boom(c, T.r, T.opts.color || 0xff2a6a, 0.45);
    burst(c, 40, 9, [T.opts.color || 0xff2a6a, 0x2a0a3a, 0xffffff], 0.8, 0.14, 0.4);
    play('boom', c, 0.8);
    for (const a of G.actors) {
      if (!isEnemy(T.owner, a) || flatDist(a.pos, T.pos) > T.r + a.hr || Math.abs(a.pos.y - T.pos.y) > 3) continue;
      if (T.opts.onHit) T.opts.onHit(a);
      damage(a, T.dmg, T.owner, T.opts.src || SK.meteorDark, tB.copy(a.pos).sub(T.pos).setY(0).normalize().multiplyScalar(7).setY(6));
      a.grounded = false;
    }
    if (T.owner.mob && G.def) {
      for (const Tw of G.def.towers) if (Tw.alive && flatDist(Tw.pos, T.pos) < T.r + 0.7) damage(Tw, T.dmg * 1.5, T.owner, SK.meteorDark);
      if (T.owner.mob && flatDist(G.def.crystal.pos, T.pos) < T.r + 1.2) damageCrystal(T.dmg);
    }
  }
}

function startDefense() {
  const girls = 1 + settings.bots;
  const C = { max: 4000, hp: 4000, hurtT: 0, warnT: -99, pos: (W.def.shrine || W.def.prism).clone() };
  C.center = C.pos.clone().add(new THREE.Vector3(0, 2, 0));
  const vis = buildCrystal(C.pos);
  C.vis = vis.group; C.parts = vis;
  G.def = { wave: 0, queue: [], spawnT: 0, state: 'break', breakT: 10, crystal: C, hpMul: (0.8 + girls * 0.15) * DD().hp, result: null, meshes: [vis.group], towers: [], totem: null, objective: '', rivalsUsed: [],
    event: null, eventsUsed: [], fightT: 0, aidDone: false, aidN: 0, lastAid: -99, crowd: DD().crowd };
  // the final defence: you start alone, and the others arrive as the waves go on
  const bots = G.actors.filter((a) => !a.isPlayer);
  bots.forEach((a, k) => { a.benched = true; a.eliminated = true; a.joinWave = 2 + Math.floor((k * 14) / bots.length); });
  setupHunters();
  G.def.mods = {}; G.def.coins = 0; G.def.shopN = {};
  recountGirls();
  buildDarkness();
  buildShrineGuns();
  G.def.towers = W.def.towers.map((p) => makeTower(p));
  for (const p of W.def.bells || []) makeStructure('bell', p); // the shrine's own bells
  G.def.gates = [];
  for (const p of W.def.portals) { // swirling nightmare portals
    const pg = new THREE.Group();
    const r1 = mesh(new THREE.TorusGeometry(1.4, 0.12, 8, 32), basic(0x9a3aff, { opacity: 0.8, add: true }));
    const r2 = mesh(new THREE.CircleGeometry(1.3, 32), basic(0x12001e, { opacity: 0.85, side: THREE.DoubleSide }));
    pg.add(r1, r2);
    pg.position.copy(p).add(tv.set(0, 1.5, 0));
    pg.lookAt(C.pos.x, p.y + 1.5, C.pos.z);
    pg.userData.ring = r1;
    scene.add(pg);
    G.def.meshes.push(pg);
    G.def.gates.push({ home: p.clone(), pos: p.clone(), mesh: pg });
  }
}
function gatePos() { return pick(G.def.gates).pos; }
function moveGates() { // in a corridor the portals ride the edge of the darkness as it advances
  const LC = W.def.light, D = G.def;
  for (const g of D.gates) {
    const d0 = lightDist(g.home), want = Math.min(d0, D.dark.R + 6);
    let x = g.home.x - LC.axis.x * (d0 - want), z = g.home.z - LC.axis.z * (d0 - want);
    for (let k = 0; k < 8 && blockedAt(x, z, 0.1, 0.8); k++) { x += LC.axis.x * 1.5; z += LC.axis.z * 1.5; }
    const y = groundAt(x, z, g.home.y + 10) ?? g.home.y;
    g.pos.set(x, y, z);
    g.mesh.position.set(x, y + 1.5, z);
  }
}
function waveList(n) {
  const L = [], crowd = G.def.crowd;
  const add = (type, k) => { for (let i = 0, m = Math.round(k * crowd * 1.7); i < m; i++) L.push(type); }; // fewer nightmares while you're short-handed
  if (n === MAX_WAVE) {
    add('gloom', 8);
    const rest = [];
    for (let i = 0; i < Math.round(38 * crowd); i++) rest.push(pick(['gloom', 'gloom', 'hexer', 'brute', 'bomber', 'wisp', 'stalker', 'knight', 'weaver', 'spitter', 'bat']));
    rest.sort(() => Math.random() - 0.5);
    return [...L, 'boss', ...rest.slice(0, 8), 'rival', ...rest.slice(8)];
  }
  add('gloom', Math.min(22, 6 + Math.floor(n * 1.5)));
  add('hexer', n >= 2 ? Math.min(6, 1 + Math.floor(n / 3)) : 0);
  add('brute', n >= 3 ? Math.min(5, Math.floor(n / 3)) : 0);
  add('bomber', n >= 2 ? Math.min(6, 1 + Math.floor(n / 3)) : 0);
  add('wisp', n >= 4 ? Math.min(6, Math.floor(n / 3)) : 0);
  add('stalker', n >= 5 ? Math.min(5, Math.floor((n - 3) / 3)) : 0);
  add('knight', n >= 7 ? Math.min(4, Math.floor((n - 4) / 4)) : 0);
  add('weaver', n >= 6 ? Math.min(3, Math.floor((n - 3) / 5)) : 0);
  add('spitter', n >= 8 ? Math.min(4, Math.floor((n - 5) / 4)) : 0);
  if (n >= 4) for (let k = 0, f = Math.min(3, Math.floor(n / 5)); k < f; k++) add('bat', 3);
  L.sort(() => Math.random() - 0.5);
  if (GATE_WAVES.includes(n)) L.splice(Math.floor(L.length / 3), 0, 'brute*');
  (MINI_WAVES[n] || []).forEach((t, k) => L.splice(Math.floor(L.length * (0.2 + 0.35 * k)), 0, 'mini:' + t));
  for (let k = 0; k < (RIVAL_WAVES[n] || 0); k++) L.splice(Math.floor(L.length * (0.35 + 0.3 * k)), 0, 'rival');
  if (n === LEADER_WAVE) L.splice(Math.floor(L.length * 0.6), 0, 'leader');
  if (n === PALADIN_WAVE) L.splice(Math.floor(L.length * 0.55), 0, 'leader:paladin');
  return L;
}
function startWave() {
  const D = G.def;
  D.wave++;
  const joined = G.actors.filter((a) => a.benched && a.joinWave <= D.wave);
  joined.forEach((a, k) => joinGirl(a, k));
  if (GUARD_WAVES.includes(D.wave)) { for (let k = 0; k < 2; k++) spawnGuard(); feed('<b style="color:#ffd76a">More shrine folk have rallied to the defence!</b>'); }
  recountGirls();
  D.fightT = 0; D.aidDone = false;
  D.event = null;
  if (EVENT_WAVES.includes(D.wave)) {
    let pool = Object.keys(EVENTS).filter((id) => !D.eventsUsed.includes(id));
    if (!pool.length) { D.eventsUsed = []; pool = Object.keys(EVENTS); }
    const id = pick(pool);
    D.eventsUsed.push(id);
    D.event = { id, ...EVENTS[id] };
    D.eventMsgT = 3.2;
  }
  D.queue = waveList(D.wave);
  if (D.event) startEvent(D.event.id);
  after(1.5, () => cmdSay(D.queue.includes('boss') ? 'boss' : D.queue.includes('rival') ? 'rival' : 'wave'));
  D.state = 'fight';
  D.spawnT = 0;
  D.objective = '';
  if (HIKARI_LINES[D.wave]) setTimeout(() => { if (G.def === D) hikariSays(HIKARI_LINES[D.wave]); }, 4500);
  const minis = D.queue.filter((e) => e.startsWith('mini:')).map((e) => MOBS[e.slice(5)].name);
  const rivals = D.queue.filter((e) => e === 'rival').length;
  const warn = [];
  if (minis.length) warn.push(`Miniboss: ${minis.join(' & ')}!`);
  if (joined.length) warn.unshift(`${joined.map((a) => a.name).join(' & ')} ${joined.length > 1 ? 'have' : 'has'} come to help!`);
  if (rivals) warn.push(rivals > 1 ? `${rivals} rival magical girls are coming for you!` : 'A rival magical girl is coming for you!');
  let sub = warn.length ? warn.join(' · ') : `${D.queue.length} nightmares incoming`;
  if (TOTEM_WAVES.includes(D.wave)) {
    const C = D.crystal.pos;
    let spots = W.def.spawns.filter((p) => flatDist(p, C) > 14 && lightDist(p) < D.dark.R * 0.55); // inside the light, where the girls will actually go for it
    if (!spots.length) spots = W.def.spawns.filter((p) => flatDist(p, C) > 14 && lightDist(p) < D.dark.R - 4);
    const T = spawnMobAt('totem', pick(spots.length ? spots : W.def.spawns).clone());
    T.yaw = 0;
    D.totem = T;
    D.objective = '☠ Destroy the Nightmare Totem!';
    sub = 'A Nightmare Totem has risen! It empowers nightmares near it. Destroy it!' + (warn.length ? ' · ' + warn.join(' · ') : '');
    ring(T.pos, 0xff2a6a, 1, 18, 1.2);
    play('roar');
  }
  if (D.wave === MAX_WAVE) centerMsg(`✦ FINAL WAVE ✦`, 3, 'The Nightmare Queen approaches!');
  else centerMsg(`Wave ${D.wave}`, 2.6, sub);
  play('zone');
  const girls = G.actors.filter((a) => !isFoe(a) && a.alive && !a.isPlayer);
  if (girls.length) chatLine(`<b style="color:${hex(girls[0].color)}">${girls[0].char.icon} ${girls[0].name}:</b> <i>"${D.totem && D.totem.alive ? 'A totem! Someone go smash it!' : pick(WAVE_LINES)}"</i>`);
}
function updateDefense(dt) {
  const D = G.def, C = D.crystal, t = G.time;
  C.parts.gem.rotation.y = t * 0.6;
  C.parts.orbit.rotation.y = -t * 0.9;
  C.group = C.vis;
  C.vis.position.y = C.pos.y + 2.0 + Math.sin(t * 1.5) * 0.15;
  C.hurtT -= dt;
  C.parts.mat.emissive.set(C.hurtT > 0 ? 0xff2a4a : 0xff7ac3);
  for (const m of D.meshes) if (m.userData.ring) m.userData.ring.rotation.z = t * 3;
  updateTowers(dt);
  updateShrineGuns(dt);
  updateDarkness(dt);
  updateHunters(dt);
  updateCommander(dt);
  updateClash(dt);
  if (D.eventMsgT > 0 && (D.eventMsgT -= dt) <= 0 && D.event) {
    centerMsg(`☾ ${D.event.name} ☾`, 3, D.event.desc);
    feed(`<b style="color:#c070ff">☾ Evil event: ${D.event.name}</b>`);
    play('roar', null, 0.6);
  }
  if (D.state === 'fight') { D.fightT += dt; updateEvent(dt); hikariAidCheck(); holyPulse(dt); }
  updateVisit(dt);
  for (const a of G.actors) { // the shrine's sanctuary: girls who fall back to the crystal recover
    if (!a.alive || isFoe(a) || flatDist(a.pos, C.pos) > 7 || Math.abs(a.pos.y - C.pos.y) > 4) continue;
    if (a.health < maxHp(a)) { a.health = Math.min(maxHp(a), a.health + (D.state === 'fight' ? (a.isPlayer ? 8 : 14) : 25) * modVal('sanct') * dt); if (Math.random() < dt * 4) spawnPart(centerOf(a, tC), bv.set(0, 1.2, 0), 0.8, 0.07, 0xff9ad0); }
  }
  if (D.mods.regen) for (const a of G.actors) if (a.alive && !isFoe(a) && !a.tower && a.health < maxHp(a)) a.health = Math.min(maxHp(a), a.health + D.mods.regen * dt);
  if (D.allyT > 0 && (D.allyT -= dt) <= 0) spawnDawn();
  if (D.totem && !D.totem.alive) {
    D.totem = null;
    D.objective = '';
    C.hp = Math.min(C.max, C.hp + 300);
    const ruin = D.towers.find((T) => !T.alive);
    if (ruin) reviveTower(ruin, 1);
    centerMsg('✦ Totem destroyed! ✦', 2.5, ruin ? 'The crystal recovers and a Star Tower is restored!' : 'The crystal recovers!');
    play('heal');
  }
  if (D.shopT > 0 && (D.shopT -= dt) <= 0) openIntermission();
  updateStructs(dt);
  updateConstructs(dt);
  updateRaid(dt);
  updateKillSquad(dt);
  if (D.state === 'break') {
    D.breakT -= dt;
    if (D.breakT <= 0) startWave();
    return;
  }
  const alive = G.actors.filter((a) => isFoe(a) && a.alive && !isConstruct(a)).length; // constructs don't hold up the wave
  D.spawnT -= dt;
  if (D.queue.length && D.spawnT <= 0 && alive < maxMobs()) {
    D.spawnT = (D.wave === MAX_WAVE ? 0.3 : Math.max(0.2, 0.42 - D.wave * 0.015)) / Math.sqrt(DD().crowd);
    spawnMob(D.queue.shift());
  }
  if (!D.queue.length && alive === 0) {
    if (D.wave >= MAX_WAVE) { D.result = 'win'; cmdSay('win', CMD_ORDERS.win); endMatch(G.player); return; }
    D.state = 'break';
    D.breakT = 12;
    endEvent();
    C.hp = Math.min(C.max, C.hp + 500);
    for (const T of D.towers) if (T.alive) T.health = Math.min(TOWER_HP, T.health + TOWER_HP * 0.35);
    const auto = D.towers.find((T) => !T.alive);
    if (auto) reviveTower(auto, 0.5); // the shrine's magic restores one fallen tower each wave
    const ruined = D.towers.filter((T) => !T.alive).length;
    centerMsg(`Wave ${D.wave} cleared! ✦`, 2.5, auto ? `A Star Tower was restored${ruined ? ` · ${ruined} still in ruins, stand at them to rebuild!` : '!'}` : 'The crystal and towers recover a little...');
    play('heal');
    burst(C.center, 40, 6, 'rainbow', 1, 0.12);
    earn(20 + D.wave * 3);
    D.shopT = 1.6; // a moment to enjoy the win, then the intermission
  }
}

/* --- between waves: pick a blessing, spend coins at the shrine shop --- */
const BOONS = [
  { id: 'power', icon: '⚔', name: 'Blessing of Valor', desc: 'All defenders deal +12% damage', apply: (M) => { M.power = (M.power || 1) * 1.12; } },
  { id: 'guard', icon: '🛡', name: 'Aegis of the Shrine', desc: 'All defenders take 10% less damage', apply: (M) => { M.guard = (M.guard || 1) * 0.9; } },
  { id: 'cdr', icon: '⏳', name: 'Quickened Prayers', desc: 'Skill cooldowns are 12% shorter', apply: (M) => { M.cdr = (M.cdr || 1) * 0.88; } },
  { id: 'light', icon: '☀', name: 'Steadfast Light', desc: 'The shrine\'s circle of light is 4m wider', apply: (M) => { M.lightAdd = (M.lightAdd || 0) + 4; } },
  { id: 'crystal', icon: '💎', name: 'Crystal Heart', desc: 'The crystal gains +600 max light and is mended', apply: () => { const C = G.def.crystal; C.max += 600; C.hp = Math.min(C.max, C.hp + 600); } },
  { id: 'towers', icon: '✦', name: 'Starfire Towers', desc: 'Star Towers deal +35% damage and are repaired', apply: (M) => { M.towers = (M.towers || 1) * 1.35; for (const T of G.def.towers) if (T.alive) T.health = TOWER_HP; } },
  { id: 'steal', icon: '❤', name: 'Heart Siphon', desc: 'Defenders heal for 6% of the damage they deal', apply: (M) => { M.steal = (M.steal || 0) + 0.06; } },
  { id: 'pulse', icon: '🔔', name: 'Holy Resonance', desc: 'The shrine\'s Holy Pulse hits 60% harder and fires more often', apply: (M) => { M.pulse = (M.pulse || 1) * 1.6; } },
  { id: 'greed', icon: '🪙', name: 'Offering Box', desc: '+40% coins from now on, and 30 coins right away', apply: (M) => { M.greed = (M.greed || 1) * 1.4; G.def.coins += 30; } },
  { id: 'phoenix', icon: '🔥', name: 'Phoenix Feather', desc: 'Once, when the crystal would shatter, it is reborn at 40%', once: true, apply: (M) => { M.phoenix = 1; } },
  { id: 'ult', icon: '✧', name: 'Starlit Hearts', desc: 'Ultimates charge 30% faster', apply: (M) => { M.ult = (M.ult || 1) * 1.3; } },
  { id: 'guards', icon: '⛩', name: 'Shrine Discipline', desc: 'Shrine guards get +50% health and a new recruit joins', apply: (M) => { M.guards = (M.guards || 1) * 1.5; for (const a of G.actors) if (a.guard && a.alive) { a.char = { ...a.char, hp: Math.round(a.char.hp * 1.5) }; a.health = a.char.hp; } after(0.1, () => spawnGuard()); } },
  { id: 'speed', icon: '💨', name: 'Swift Feet', desc: 'All defenders move 10% faster', apply: (M) => { M.speed = (M.speed || 1) * 1.1; } },
  { id: 'sanct', icon: '🌸', name: 'Sacred Grounds', desc: 'Resting by the crystal heals twice as fast', apply: (M) => { M.sanct = (M.sanct || 1) * 2; } },
];
const SHOP = [
  { id: 'tower', icon: '✦', name: 'Build a Star Tower', desc: 'Raise a new tower where you are standing', cost: 70 },
  { id: 'repair', icon: '🔧', name: 'Repair the Towers', desc: 'Fully restore every Star Tower, even ruined ones', cost: 40 },
  { id: 'mend', icon: '💗', name: 'Crystal Mending', desc: '+800 light for the crystal', cost: 35 },
  { id: 'lantern', icon: '🏮', name: 'Holy Lantern', desc: 'A lantern where you stand that holds back the darkness in an 8m circle', cost: 45 },
  { id: 'bell', icon: '🔔', name: 'Purifying Bell', desc: 'A bell where you stand that rings out, hurting and slowing nightmares in 7m', cost: 55 },
  { id: 'hire', icon: '⛩', name: 'Hire a Defender', desc: 'A shrine maiden, archer or guard joins you', cost: 25 },
  { id: 'ofuda', icon: '📜', name: 'Ofuda Charm', desc: 'Passive: all defenders deal +8% damage', cost: 50 },
  { id: 'omamori', icon: '🧧', name: 'Omamori Charm', desc: 'Passive: all defenders take 7% less damage', cost: 50 },
  { id: 'elixir', icon: '🧪', name: 'Starlight Elixir', desc: 'Every girl is fully healed and her ultimate charged', cost: 30 },
];
const shopCost = (it) => Math.round(it.cost * Math.pow(it.grow || 1.4, G.def.shopN[it.id] || 0));
function earn(n, at) {
  const D = G.def;
  if (!D || n <= 0) return;
  n = Math.max(1, Math.round(n * modVal('greed')));
  D.coins += n;
  if (at && n >= 10) { burst(at, 16, 4, [0xffd76a, 0xfff4c0], 0.6, 0.08); }
}
function openIntermission() {
  const D = G.def;
  const owned = new Set(D.boonsTaken || []);
  const pool = BOONS.filter((b) => !(b.once && owned.has(b.id))).sort(() => Math.random() - 0.5).slice(0, 3);
  D.offer = pool; D.picked = null;
  if (G.autopilot) { // debug runs pick for themselves
    takeBoon(pick(pool));
    for (let k = 0; k < 3; k++) { const it = pick(SHOP.filter((x) => shopCost(x) <= D.coins)); if (it) buy(it); }
    return;
  }
  G.state = 'shop';
  input.fire = false; input.keys = {};
  if (document.pointerLockElement) document.exitPointerLock();
  renderShop();
  $('shop').classList.remove('hidden');
}
function renderShop() {
  const D = G.def;
  $('shopTitle').textContent = `Wave ${D.wave} cleared!`;
  $('shopSub').innerHTML = `Next: wave ${D.wave + 1} of ${MAX_WAVE} · <b style="color:#ffd76a">🪙 ${D.coins} coins</b>`;
  $('boonCards').innerHTML = D.offer.map((b, k) => `<button class="boon${D.picked === b.id ? ' on' : ''}${D.picked && D.picked !== b.id ? ' off' : ''}" data-k="${k}"><span class="bi">${b.icon}</span><b>${b.name}</b><small>${b.desc}</small><span class="key">${k + 1}</span></button>`).join('');
  $('shopItems').innerHTML = SHOP.map((it) => { const c = shopCost(it); return `<button class="item${c > D.coins ? ' poor' : ''}" data-id="${it.id}"><span class="bi">${it.icon}</span><b>${it.name}</b><small>${it.desc}</small><span class="price">🪙 ${c}</span></button>`; }).join('');
  $('shopNote').textContent = D.picked ? 'Blessing chosen! Spend your coins, then get ready.' : 'Choose one blessing for the whole team (keys 1-3).';
}
function takeBoon(b) {
  const D = G.def;
  if (D.picked) return;
  D.picked = b.id;
  (D.boonsTaken = D.boonsTaken || []).push(b.id);
  b.apply(D.mods);
  feed(`<b style="color:#ffd76a">${b.icon} Blessing: ${b.name}</b>`);
  play('transform', null, 0.4);
}
function buy(it) {
  const D = G.def, c = shopCost(it), p = G.player;
  if (D.coins < c) { play('deny'); return false; }
  const at = p.alive ? p.pos.clone() : D.crystal.pos.clone().add(tv.set(rand(-6, 6), 0, rand(-6, 6)));
  if (flatDist(at, D.crystal.pos) < 3.5) at.add(tv.set(0, 0, 3.5));
  if (it.id === 'tower') { const T = makeTower(at); D.towers.push(T); }
  else if (it.id === 'repair') { for (const T of D.towers) { if (!T.alive) reviveTower(T, 1); T.health = TOWER_HP; } }
  else if (it.id === 'mend') D.crystal.hp = Math.min(D.crystal.max, D.crystal.hp + 800);
  else if (it.id === 'lantern' || it.id === 'bell') makeStructure(it.id, at);
  else if (it.id === 'hire') after(0.05, () => spawnGuard());
  else if (it.id === 'ofuda') D.mods.power = (D.mods.power || 1) * 1.08;
  else if (it.id === 'omamori') D.mods.guard = (D.mods.guard || 1) * 0.93;
  else if (it.id === 'elixir') { for (const a of G.actors) if (!isFoe(a) && a.alive && !a.tower) { a.health = maxHp(a); if (!a.guard) a.ult = 100; } }
  else buyExtra(it, at);
  D.coins -= c;
  D.shopN[it.id] = (D.shopN[it.id] || 0) + 1;
  feed(`<b style="color:#ffd76a">🪙 Bought: ${it.name}</b>`);
  play('build', null, 0.6);
  return true;
}
function closeIntermission() {
  if (G.state !== 'shop') return;
  $('shop').classList.add('hidden');
  G.state = 'paused';
  lockPointer();
}
function makeStructure(kind, at) {
  const D = G.def, y = groundAt(at.x, at.z, at.y + 1) ?? at.y, pos = new THREE.Vector3(at.x, y, at.z);
  const g = new THREE.Group();
  if (kind === 'lantern') { // a tall stone lantern with a warm flame
    g.add(mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.4, 6), std(0xb8b0a8, { r: 0.9 }), 0, 0.2, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.2, 6), std(0xb8b0a8, { r: 0.9 }), 0, 1.0, 0));
    g.add(mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), std(0xb8b0a8, { r: 0.9 }), 0, 1.85, 0));
    g.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), glow(0xffd08a, 3), 0, 1.85, 0));
    g.add(mesh(new THREE.ConeGeometry(0.55, 0.4, 6), std(0xa8a098, { r: 0.9 }), 0, 2.3, 0));
    const zone = mesh(new THREE.CircleGeometry(8, 40), basic(0xffe08a, { opacity: 0.12, add: true, side: THREE.DoubleSide }), 0, 0.07, 0); zone.rotation.x = -Math.PI / 2; g.add(zone);
    const rim = mesh(new THREE.TorusGeometry(8, 0.05, 6, 60), basic(0xffd76a, { opacity: 0.6, add: true }), 0, 0.1, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
  } else if (buildExtraStruct(kind, g)) { // holy mines and war banners
  } else { // a shrine bell on a little frame
    for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), std(0xa02a2a, { r: 0.7 }), sx * 0.7, 1.2, 0));
    g.add(mesh(new THREE.BoxGeometry(1.8, 0.14, 0.2), std(0xa02a2a, { r: 0.7 }), 0, 2.4, 0));
    const bell = mesh(new THREE.CylinderGeometry(0.25, 0.45, 0.7, 14), std(0xffd76a, { m: 0.9, r: 0.25 }), 0, 1.85, 0); g.add(bell);
    g.userData.bell = bell;
  }
  g.position.copy(pos);
  g.traverse((o) => { if (o.isMesh && o.material.type === 'MeshStandardMaterial') o.castShadow = true; });
  scene.add(g); D.meshes.push(g);
  (D.structs = D.structs || []).push({ kind, pos, g, t: 0 });
  ring(pos, 0xffd76a, 0.5, kind === 'lantern' ? 8 : 7, 0.7);
}
const inLantern = (p) => !!(G.def && G.def.structs && G.def.structs.some((S) => S.kind === 'lantern' && flatDist(S.pos, p) < 8));
function updateStructs(dt) {
  const D = G.def;
  for (const S of D.structs || []) {
    S.t -= dt;
    if (updateExtraStruct(S)) continue;
    if (S.kind === 'lantern') { if (Math.random() < dt * 6) spawnPart(tC.set(S.pos.x + rand(-6, 6), S.pos.y + 0.3, S.pos.z + rand(-6, 6)), bv.set(0, 0.8, 0), 1.2, 0.07, 0xffe08a); continue; }
    if (S.g.userData.bell) S.g.userData.bell.rotation.z = Math.sin(G.time * 6) * Math.max(0, S.t + 1) * 0.3;
    if (S.t > 0 || D.state !== 'fight') continue;
    const near = G.actors.filter((a) => isFoe(a) && a.alive && flatDist(a.pos, S.pos) < 7 && Math.abs(a.pos.y - S.pos.y) < 4);
    if (!near.length) { S.t = 0.3; continue; }
    S.t = 2.2;
    ring(S.pos, 0xffd76a, 0.5, 7, 0.5, 1.8);
    play('note', S.pos, 0.6);
    for (const a of near) { damage(a, 18 + D.wave * 1.5, null, SK.judgment); addChill(a); a.st.empower = 0; }
  }
  if (D.structs && D.structs.some((S) => S.dead)) D.structs = D.structs.filter((S) => !S.dead);
}
function shopKey(e) {
  if (G.state !== 'shop') return false;
  const D = G.def;
  if (/^Digit[1-3]$/.test(e.code)) { const b = D.offer[+e.code.slice(5) - 1]; if (b) { takeBoon(b); renderShop(); } }
  if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); closeIntermission(); }
  return true;
}
$('boonCards').addEventListener('click', (e) => { const el = e.target.closest('[data-k]'); if (el && G.state === 'shop') { takeBoon(G.def.offer[+el.dataset.k]); renderShop(); } });
$('shopItems').addEventListener('click', (e) => { const el = e.target.closest('[data-id]'); if (el && G.state === 'shop') { buy(SHOP.find((x) => x.id === el.dataset.id)); renderShop(); } });
$('shopReady').addEventListener('click', () => closeIntermission());

/* --- nightmare abilities --- */
function mobBlink(m, from) {
  const away = Math.atan2(m.pos.x - from.x, m.pos.z - from.z);
  for (const da of [rand(-0.8, 0.8), 1.4, -1.4, Math.PI]) {
    const a = away + da, nx = m.pos.x + Math.sin(a) * 9, nz = m.pos.z + Math.cos(a) * 9;
    const g = groundAt(nx, nz, m.pos.y + 3);
    if (g === null || Math.abs(g - m.pos.y) > 3 || anyOverlap(nx, g + 0.01, nz)) continue;
    burst(centerOf(m, tC), 20, 4, [0x6affd0, 0x2a2a6a, 0x111111], 0.5, 0.1);
    m.pos.set(nx, g + 0.01, nz);
    m.vel.set(0, 0, 0);
    burst(centerOf(m, tC), 20, 4, [0x6affd0, 0x2a2a6a, 0x111111], 0.5, 0.1);
    play('blink', m.pos, 0.6);
    return true;
  }
  return false;
}
function hexWard(m) {
  let n = 0;
  for (const o of G.actors) {
    if (!o.mob || !o.alive || o.mob.totem || n >= 4 || o.pos.distanceTo(m.pos) > 13) continue;
    giveWard(o, Math.round(40 * G.def.hpMul * m.dmgMul), 6);
    beam(centerOf(m, tC).setY(m.pos.y + 1.4), centerOf(o, tD), 0xb070ff, 0.06, 0.4);
    n++;
  }
  burst(centerOf(m, tC), 20, 4, [0xb070ff, 0xffffff], 0.5, 0.08);
  play('bubble', m.pos, 0.7);
}
function bomberBlast(m) {
  const c = centerOf(m, new THREE.Vector3());
  boom(c, 5, 0xffd23f, 0.45);
  boom(c, 3, 0xff3a2a, 0.3);
  burst(c, 50, 10, [0xffd23f, 0xff3a2a, 0x2a0a3a, 0xffffff], 0.8, 0.15, 0.3);
  flashLight(c, 0xff8a2a, 300, 0.4);
  play('boom', c);
  for (const a of G.actors) {
    if (isFoe(a) || !a.alive) continue;
    const d = a.pos.distanceTo(m.pos);
    if (d > 5) continue;
    damage(a, 55 * m.dmgMul * (1 - d / 8), m, SK.bomb, tB.copy(a.pos).sub(m.pos).setY(0).normalize().multiplyScalar(9).setY(5));
    a.grounded = false;
  }
  for (const T of G.def.towers) if (T.alive && flatDist(T.pos, m.pos) < 5) damage(T, 230 * m.dmgMul, m, SK.bomb);
  if (flatDist(G.def.crystal.pos, m.pos) < 5.5) damageCrystal(120 * m.dmgMul);
  m.alive = false;
  m.mesh.group.visible = false;
  m.remove = true;
}
function totemUpdate(m, dt) {
  m.vel.x = 0; m.vel.z = 0;
  stepActor(m, 0, 0, false, dt);
  m.st.charm = 0;
  m.cdA -= dt;
  for (const o of G.actors) if (o.mob && o.alive && o !== m && o.pos.distanceTo(m.pos) < 18) o.st.empower = 0.6;
  if (m.cdA <= 0) { // spits out a fresh gloomling now and then
    m.cdA = 7;
    if (G.actors.filter((a) => isFoe(a) && a.alive).length < maxMobs()) {
      const g = spawnMobAt('gloom', m.pos.clone().add(tv.set(rand(-2, 2), 0.2, rand(-2, 2))));
      g.spawnT = 0.4;
      beam(tC.copy(m.pos).setY(m.pos.y + 3.7), centerOf(g, tD), 0xff2a6a, 0.08, 0.4);
    }
  }
  if (Math.random() < dt * 25) {
    const a = rand(0, Math.PI * 2), r = rand(2, 18);
    spawnPart(tC.set(m.pos.x + Math.cos(a) * r, m.pos.y + 0.2, m.pos.z + Math.sin(a) * r), bv.set(0, 1.5, 0), 0.8, 0.07, pick([0xff2a6a, 0x9a3aff]));
  }
}
/* --- the encroaching darkness, evil events and Hikari's help from afar --- */
const LIGHT_R0 = 46, LIGHT_R1 = 11;
const EVENT_WAVES = [3, 5, 7, 9, 11, 13, 15, 17, 19];
const EVENTS = {
  bloodmoon: { name: 'Blood Moon', desc: 'A red moon rises. Every nightmare is empowered, even inside the light!' },
  eclipse: { name: 'Eclipse', desc: 'The shrine\'s light dims. The circle of light shrinks for this wave!' },
  swarm: { name: 'Nightmare Swarm', desc: 'The void spills over. Far more gloomlings and bombers this wave!' },
  corruption: { name: 'Corruption', desc: 'The crystal is being corrupted! Stand next to it to purify it!' },
  cursed: { name: 'Cursed Ground', desc: 'Curses bloom under your feet. Keep moving!' },
  hexstorm: { name: 'Hex Storm', desc: 'Dark crowns everywhere. Many more elites and hexers this wave!' },
  siege: { name: 'Siege', desc: 'The nightmares are hunting your Star Towers. Protect them!' },
  rift: { name: 'Void Rift', desc: 'A rift has torn open INSIDE the light! Nightmares pour out near the shrine!' },
};
const HIKARI_LINES = {
  1: 'Can anyone hear me? This is Hikari. The void is swallowing everything... hold the shrine! I\'ll get there as soon as I break through!',
  6: 'You\'re not alone anymore, I can feel more girls answering the call. Keep the light burning!',
  11: 'The darkness out here is so thick... I\'m halfway there. Don\'t you DARE give up!',
  17: 'I can see the shrine\'s light! It\'s so small now... just a little longer, everyone!',
};
const JOIN_LINES = ['Sorry I\'m late! I saw the shrine\'s light and came running!', 'I heard Hikari\'s call! Let\'s protect this place together!', 'You held out all by yourself? Leave some for me!', 'The darkness won\'t take this shrine while I\'m here!', 'Reporting in! Where do you need me?'];
const REVIVE_COST = 300;
const GUARD_WAVES = [4, 8, 12, 16];
const modVal = (k) => (G.def && G.def.mods && G.def.mods[k]) || 1;
const GUARD_NAMES = ['Sakura', 'Tsubaki', 'Kaede', 'Ayame', 'Hinata', 'Misaki', 'Natsu', 'Chiyo', 'Fuyu', 'Suzu', 'Momo', 'Yui', 'Kiku', 'Haru', 'Ren', 'Nao'];
const GUARD_DEFS = {
  miko: { id: 'miko', name: 'Shrine Maiden', title: 'Miko', icon: '⛩', style: 'miko', color: 0xff5a5a, hair: 0x1a1a22, outfit: 0xffffff, accent: 0xd8202a, hp: 70, speed: 0.95,
    main: { name: 'Ofuda', kind: 'proj', rate: 0.75, dmg: 8, speed: 40, size: 0.18, knock: 0.5, life: 1.6, homing: 0.6, vis: 'card', color: 0xfff4e0, sfx: 'petal', pref: 15, verb: 'sealed', fx: 'spark' },
    quotes: { kill: ['Begone, evil spirit!', 'Purified!'], death: ['Forgive me... great shrine...'] } },
  guard: { id: 'guard', name: 'Temple Guard', title: 'Naginata', icon: '🛡', style: 'ponytail', color: 0x5a8aff, hair: 0x3a2a1a, outfit: 0x2a3a6a, accent: 0xb0c8ff, hp: 115, speed: 1.0,
    main: { name: 'Naginata', kind: 'melee', rate: 0.75, dmg: 15, range: 3.3, arc: 0.4, knock: 4, color: 0xd0e0ff, sfx: 'slash', pref: 2, verb: 'struck down' },
    quotes: { kill: ['Hah! For the shrine!', 'Stay back!'], death: ['I held... as long as I could...'] } },
  archer: { id: 'archer', name: 'Shrine Archer', title: 'Kyudo', icon: '🏹', style: 'miko', color: 0x6ad08a, hair: 0x2a1a10, outfit: 0xffffff, accent: 0x2a8a4a, hp: 65, speed: 1.0,
    main: { name: 'Yumi', kind: 'proj', rate: 1.0, dmg: 13, speed: 75, size: 0.14, knock: 1.5, life: 1.6, grav: 0.25, lift: 0.04, vis: 'needle', color: 0xfff0c0, sfx: 'chirp', pref: 24, verb: 'shot', fx: 'spark' },
    quotes: { kill: ['Bullseye!', 'One arrow, one nightmare.'], death: ['My bowstring... snapped...'] } },
};
for (const id in GUARD_DEFS) { CHAR_BY_ID[id] = GUARD_DEFS[id]; SKILL_FN[id] = { off() {}, def() {}, ult() {} }; BOT_SKILL[id] = { off: () => false, def: () => false, ult: () => false }; }
function spawnGuard(kind, quiet) {
  const D = G.def, base = GUARD_DEFS[kind || pick(['miko', 'guard', 'guard', 'archer'])];
  const used = new Set(G.actors.filter((a) => a.guard).map((a) => a.gname));
  const gname = pick(GUARD_NAMES.filter((n) => !used.has(n))) || pick(GUARD_NAMES);
  const c = { ...base, hp: Math.round(base.hp * modVal('guards')) };
  const a = makeActor(c, false, '');
  a.name = `${gname} (${base.title})`; a.gname = gname;
  Object.assign(a, { team: 'light', guard: true, ult: 0 });
  a.ai.diff = DIFFS.easy;
  a.mesh.group.scale.setScalar(0.9);
  G.actors.push(a);
  spawnActor(a);
  a.pos.copy(D.crystal.pos).add(tv.set(rand(-5, 5), 0.5, rand(3, 6)));
  a.protect = 1.5;
  ring(a.pos, a.color, 0.4, 3, 0.5);
  if (!quiet) feed(`${nameTag(a)} <b style="color:#ffd76a">joins the shrine's defenders!</b>`);
  return a;
}
function recountGirls() {
  const D = G.def, n = G.actors.filter((a) => !isFoe(a) && !a.benched && !a.ally && !a.guard && !a.hunter && !a.eliminated).length + G.actors.filter((a) => a.guard && !a.eliminated).length * 0.3;
  D.hpMul = (0.8 + n * 0.15) * DD().hp;
  D.crowd = Math.min(1, 0.4 + 0.12 * n) * DD().crowd;
}
function joinGirl(a, k) {
  a.benched = false; a.eliminated = false;
  spawnActor(a);
  a.protect = 2;
  const p = a.pos.clone();
  const pillar = mesh(new THREE.CylinderGeometry(1, 1, 60, 20, 1, true), basic(a.color, { opacity: 0.6, add: true, side: THREE.DoubleSide }), p.x, p.y + 30, p.z);
  temp(pillar, 1.4, (m, f) => { m.material.opacity = 0.6 * (1 - f); m.scale.set(1 - f * 0.6, 1, 1 - f * 0.6); });
  ring(a.pos, a.color, 0.5, 5, 0.7);
  const C = G.def.crystal;
  C.hp = Math.min(C.max, C.hp + 200); // a new heart rekindles the shrine's light
  feed(`${nameTag(a)} <b style="color:#ffd76a">has come to defend the shrine!</b>`);
  setTimeout(() => { if (a.alive) chatLine(`<b style="color:${hex(a.color)}">${a.char.icon} ${a.name}:</b> <i>"${pick(JOIN_LINES)}"</i>`); }, 1200 + k * 900);
  play('pickup', a.pos);
}
/* --- the hunter hunters: Akane and Noir only show up when a rival magical girl comes hunting --- */
const HUNTERS = ['sword', 'guns'];
const HUNTER_LINES = {
  sword: {
    in: ['A rival magical girl preying on the shrine? Then I\'m hunting YOU.', 'You hunt magical girls? Cute. I hunt hunters.', 'Akane Blade, hunter of hunters. Draw, witch!'],
    stay: ['The hunt\'s over, but the night isn\'t. My blade is yours, shrine.', 'I came for the hunter... but I\'ll stay for all of you.'],
  },
  guns: {
    in: ['Target acquired. The bounty on your head just doubled.', 'Hunters always forget to check behind them.', 'Noir Bullet. I\'m the last thing a hunter ever sees.'],
    stay: ['...This shrine is in worse shape than I thought. Fine. I\'m staying.', 'More hunters will come. I\'ll be right here waiting for them.'],
  },
};
function setupHunters() {
  for (const id of HUNTERS) {
    if (G.player.char.id === id) continue;
    let a = G.actors.find((o) => !o.isPlayer && o.char.id === id && !o.hunter);
    if (!a) { a = makeActor(CHAR_BY_ID[id], false, ''); a.team = 'light'; G.actors.push(a); }
    Object.assign(a, { hunter: true, benched: true, eliminated: true, alive: false, joinWave: Infinity });
    a.char = { ...a.char, hp: Math.round(CHAR_BY_ID[id].hp * 1.3) }; // seasoned hunters: tougher than they look
    if (a.mesh) a.mesh.group.visible = false;
  }
}
function hunterSay(a, kind) { chatLine(`<b style="color:${hex(a.color)}">${a.char.icon} ${a.name}:</b> <i>"${pick(HUNTER_LINES[a.char.id][kind])}"</i>`); }
function updateHunters(dt) {
  const D = G.def;
  const rivals = G.actors.filter((o) => o.rival && o.alive && !(o.spawnT > 0));
  for (const a of G.actors) {
    if (!a.hunter || a.hunterDead) continue;
    if (a.benched) {
      if (rivals.length && D.state === 'fight') {
        a.hunterWait = (a.hunterWait ?? (a.char.id === 'sword' ? rand(2, 3.5) : rand(3.5, 5.5))) - dt;
        if (a.hunterWait <= 0) { a.hunterWait = undefined; hunterArrive(a, pick(rivals)); }
      } else a.hunterWait = undefined;
      continue;
    }
    if (!a.alive || a.hfly) continue;
    a.hunterIdle = rivals.length ? 0 : (a.hunterIdle || 0) + dt;
    if (a.hunterIdle > 3) hunterStay(a); // the hunt is done, but the shrine still needs her
  }
}
function hunterArrive(a, r) {
  const D = G.def, C = D.crystal.pos;
  const away = new THREE.Vector3(r.pos.x - C.x, 0, r.pos.z - C.z);
  if (away.lengthSq() < 1) away.set(1, 0, 0);
  away.normalize();
  const side = new THREE.Vector3(-away.z, 0, away.x).multiplyScalar(a.char.id === 'sword' ? 3.5 : -4.5);
  const want = r.pos.clone().addScaledVector(away, a.char.id === 'sword' ? 3.5 : 7).add(side);
  const n = W.nodes[nearestNode(want)];
  const land = new THREE.Vector3(n.x, n.y + 0.05, n.z);
  const from = land.clone().addScaledVector(away, 40).add(tv.set(0, 20, 0)); // out of the darkness beyond
  a.benched = false; a.eliminated = false; a.alive = true;
  a.health = a.char.hp; a.armor = 0; a.st = newStatus(); a.hist = []; a.cd = 0.3;
  a.cdOff = Math.min(a.cdOff, 1); a.cdDef = Math.min(a.cdDef, 2); a.ult = Math.max(a.ult, 40);
  a.padFlight = false; a.lastAttacker = null; a.killer = null; a.focus = null; a.hunterIdle = 0;
  a.pos.copy(from); a.vel.set(0, 0, 0);
  a.protect = 2.5;
  a.hfly = { t: 0, dur: 1.7, from, land, out: false, prey: r };
  if (a.mesh) { a.mesh.group.visible = true; a.mesh.group.scale.setScalar(1); a.mesh.formParts.visible = false; }
  a.ai.target = r; a.ai.path = null; a.ai.repathT = 0;
  if (!D.huntCalled || G.time - D.huntCalled > 30) { D.huntCalled = G.time; centerMsg('⚔ THE HUNTER HUNTERS ⚔', 2.5, `Someone is hunting ${r.name}...`); }
  feed(`${nameTag(a)} <b style="color:#ff9a9a">swoops out of the darkness, hunting ${r.name}!</b>`);
  hunterSay(a, 'in');
  play('wind', land, 0.8);
  recountGirls();
}
function hunterStay(a) {
  a.hunter = false; a.huntPerk = true;
  hunterSay(a, 'stay');
  feed(`${nameTag(a)} <b style="color:#ffd76a">stays to defend the shrine!</b>`);
  recountGirls();
}
function hunterFly(a, dt) {
  const H = a.hfly;
  H.t += dt;
  const f = Math.min(1, H.t / H.dur);
  const e = H.out ? f * f : 1 - (1 - f) * (1 - f);
  a.pos.lerpVectors(H.from, H.land, e);
  a.vel.set(0, 0, 0);
  a.grounded = false;
  const look = H.out ? H.land : H.prey && H.prey.alive ? H.prey.pos : H.land;
  a.yaw = Math.atan2(-(look.x - a.pos.x), -(look.z - a.pos.z));
  for (let k = 0; k < 3; k++) spawnPart(tC.copy(a.pos).add(bv.set(rand(-0.4, 0.4), rand(0.3, 1.6), rand(-0.4, 0.4))), bv.set(0, 0.5, 0), 0.6, 0.12, pick([a.color, a.char.accent, 0x1a0a1e]));
  if (f < 1) return;
  a.hfly = null;
  if (H.out) {
    a.alive = false; a.benched = true; a.eliminated = true;
    if (a.mesh) a.mesh.group.visible = false;
    recountGirls();
    return;
  }
  a.grounded = true;
  ring(a.pos, a.color, 0.4, 5, 0.5); ring(a.pos, 0xffffff, 0.3, 3, 0.4, 0.2);
  burst(centerOf(a, tC), 40, 7, [a.color, a.char.accent, 0xffffff], 0.6, 0.12);
  play(a.char.id === 'sword' ? 'slash' : 'gun', a.pos, 0.9);
  for (const o of G.actors) if (isFoe(o) && o.alive && flatDist(o.pos, a.pos) < 4.5) damage(o, 30, a, SK.dropIn, tB.copy(o.pos).sub(a.pos).setY(0).normalize().multiplyScalar(8).setY(4));
}
SK.dropIn = { verb: 'ambushed' };

/* --- the Shrine Commander: holds the line at the crystal, barks orders and rallies the defenders --- */
GUARD_DEFS.commander = { id: 'commander', name: 'Shrine Commander', title: 'Commander', icon: '🎖', style: 'ponytail', color: 0xffd76a, hair: 0xe8e8f0, outfit: 0x1a2448, accent: 0xffd76a, hp: 320, speed: 0.95,
  main: { name: 'Spirit Longbow', kind: 'proj', rate: 0.7, dmg: 20, speed: 80, size: 0.16, knock: 2, life: 1.6, grav: 0.2, lift: 0.04, homing: 0.5, vis: 'needle', color: 0xffe9a0, sfx: 'chirp', pref: 22, verb: 'struck down', fx: 'spark' },
  quotes: { kill: ['Target down! Next!', 'That\'s how it\'s done, girls!', 'Hold the line!'], death: ['Don\'t... let the light... go out...'] } };
CHAR_BY_ID.commander = GUARD_DEFS.commander; SKILL_FN.commander = SKILL_FN.miko; BOT_SKILL.commander = BOT_SKILL.miko;
const CMD_R = 14;
const CMD_ORDERS = {
  start: ['Defenders! The nightmares strike from the dark. We hold here, at the crystal!', 'Listen up! Nothing touches that crystal while I still stand!'],
  wave: ['Here they come! Stay inside the light!', 'Form up! Archers on the flanks, blades up front!', 'Steady... let them come to us!', 'Protect the towers, they\'re our eyes in the dark!', 'Pick your targets. Don\'t waste a single shot!'],
  rival: ['A rival magical girl! All of you, FOCUS HER DOWN!', 'Rival sighted! Gang up on her, don\'t let her pick us off one by one!'],
  boss: ['That\'s the Queen herself! Everything you have, NOW!', 'Hit her when she comes down! Shoot her when she\'s up!'],
  tower: ['A tower is down! Someone rebuild it when you can!', 'We lost a tower! Stand at the ruins to raise it again!'],
  crystal: ['The crystal is cracking! Fall back and defend it!', 'Pull back to the shrine, NOW!'],
  rally: ['Rally to me! You can still fight!', 'Breathe! Stand tall! We are the shrine\'s last light!', 'On your feet, girls! The dawn is coming!'],
  mark: ['Focus fire on that one!', 'Marked! Take it down!', 'That one! Hit it with everything!'],
  win: 'Victory! The light endures! I\'m... so proud of all of you.',
};
function cmdSay(kind, text) {
  const c = G.def && G.def.cmdr;
  if (!c || !c.alive) return;
  chatLine(`<b style="color:#ffd76a">🎖 ${c.name}:</b> <i>"${text || pick(CMD_ORDERS[kind])}"</i>`);
}
function spawnCommander() {
  const D = G.def;
  const a = spawnGuard('commander', true);
  a.name = 'Commander Reiko'; a.commander = true;
  a.ai.diff = DIFFS.normal;
  a.mesh.group.scale.setScalar(1.02);
  const aura = mesh(new THREE.RingGeometry(CMD_R - 0.15, CMD_R, 64), basic(0xffd76a, { opacity: 0.12, add: true, side: THREE.DoubleSide }), 0, 0.07, 0);
  aura.rotation.x = -Math.PI / 2;
  a.mesh.group.add(aura);
  const capeMat = std(0x1a2448, { r: 0.7 }); capeMat.side = THREE.DoubleSide;
  const cape = mesh(new THREE.PlaneGeometry(0.75, 1.1), capeMat, 0, 1.0, 0.2);
  cape.rotation.x = 0.15; a.mesh.group.add(cape);
  const star = mesh(GEO.star, glow(0xffd76a, 2.2), 0, 2.05, 0); star.scale.setScalar(0.09); a.mesh.group.add(star);
  a.cmdAura = aura; a.cmdStar = star;
  a.rallyT = 14; a.markT = 8; a.warned = {};
  D.cmdr = a;
  setTimeout(() => cmdSay('start'), 4200);
  return a;
}
function cmdrBoost(att) { // the commander's presence makes nearby defenders fight harder
  const c = G.def.cmdr;
  return c && c.alive && att !== c && att.pos && att.pos.distanceTo(c.pos) < CMD_R ? 1.12 : 1;
}
function cmdFallBack() { // pull everyone who isn't on a strike team back to the crystal
  const c = G.def.cmdr, n = [];
  for (const o of G.actors) if (o.alive && !isFoe(o) && o.ai && !o.isPlayer && !o.raid && !o.tower && !o.commander) { o.fallbackT = G.time + 9; o.ai.path = null; o.ai.repathT = 0; o.st.speed = Math.max(o.st.speed, 3); n.push(o); }
  if (c && n.length) for (const o of n.slice(0, 8)) beam(centerOf(c, tA), centerOf(o, tD), 0xffd76a, 0.03, 0.4);
}
const CMD_ORDERS2 = {
  build: ['{n}, get to that ruined tower and raise it!', '{n}! Rebuild that tower, I\'ll cover you!', 'We need that tower back. {n}, on it!'],
  inspire: ['For the shrine! Show them what magical girls are made of!', 'Hearts high, girls! We do NOT break!', 'Give it everything! I believe in every one of you!'],
  shield: ['{n}, hang on! I\'ve got you!', 'Stay with me, {n}!', '{n}, fall back behind me!'],
};
function cmdOrders(c, dt) { // the Commander's tactical calls on top of rallies and marks
  const D = G.def;
  // tower down mid-fight: send the nearest healthy girl to rebuild it
  const ruin = D.towers.find((T) => !T.alive && !G.actors.some((o) => o.buildOrder === T));
  if (ruin && G.time > (c.buildT || 0) && D.state === 'fight') {
    c.buildT = G.time + 15;
    const pick1 = G.actors.filter((o) => o.alive && !isFoe(o) && o.ai && !o.isPlayer && !o.raid && !o.tower && !o.commander && !o.intercept && o.health > maxHp(o) * 0.5).sort((x, y) => x.pos.distanceTo(ruin.pos) - y.pos.distanceTo(ruin.pos))[0];
    if (pick1) { pick1.buildOrder = ruin; pick1.buildOrderT = G.time + 20; pick1.ai.path = null; pick1.ai.repathT = 0; cmdSay('raid', pick(CMD_ORDERS2.build).replace('{n}', pick1.name.split(' ')[0])); }
  }
  // a rival or boss on the field: a battle cry that empowers everyone near her
  const big = G.actors.some((o) => o.alive && (o.rival || o.isBoss) && !(o.spawnT > 0));
  if (big && G.time > (c.inspireT || 0)) {
    c.inspireT = G.time + 30;
    for (const o of G.actors) if (o.alive && !isFoe(o) && !o.tower && o.pos.distanceTo(c.pos) < CMD_R * 1.5) { o.st.empower = Math.max(o.st.empower, 6); o.st.speed = Math.max(o.st.speed, 3); }
    ring(c.pos, 0xff8a3a, 0.6, CMD_R * 1.5, 0.8); burst(centerOf(c, tC), 40, 8, [0xffd76a, 0xff8a3a, 0xffffff], 0.6, 0.12);
    play('roar', c.pos, 0.5);
    cmdSay('raid', pick(CMD_ORDERS2.inspire));
  }
  // a girl about to drop close by: she throws her a ward
  if (G.time > (c.shieldT || 0)) {
    const t = G.actors.find((o) => o.alive && !isFoe(o) && !o.tower && o !== c && o.health < maxHp(o) * 0.25 && o.pos.distanceTo(c.pos) < 22 && o.lastHurtT > G.time - 1.5);
    if (t) {
      c.shieldT = G.time + 12;
      giveWard(t, 45, 4);
      beam(centerOf(c, tA), centerOf(t, tD), 0xffd76a, 0.06, 0.5); ring(t.pos, 0xffd76a, 0.4, 2, 0.5);
      if (!t.isPlayer && Math.random() < 0.5) cmdSay('raid', pick(CMD_ORDERS2.shield).replace('{n}', t.name.split(' ')[0]));
    }
  }
}
function updateCommander(dt) {
  const D = G.def, c = D.cmdr;
  if (!c) return;
  if (!c.alive) { if (c.eliminated && !c.mourned) { c.mourned = true; D.cmdr = null; centerMsg('🎖 The Commander has fallen 🎖', 2.6, 'Her orders end here... the defence is yours now.'); } return; }
  c.cmdAura.rotation.z += dt * 0.3;
  c.cmdStar.rotation.y += dt * 2;
  if (D.state !== 'fight') return;
  c.rallyT -= dt; c.markT -= dt;
  const C = D.crystal;
  if (C.hp < C.max * 0.45 && !c.warned['c' + D.wave]) { c.warned['c' + D.wave] = 1; cmdSay('crystal'); cmdFallBack(); }
  cmdOrders(c, dt);
  if (c.rallyT <= 0) { // Rally: heal and ward everyone close by
    const near = G.actors.filter((o) => !isFoe(o) && o.alive && !o.tower && o.pos.distanceTo(c.pos) < CMD_R);
    const hurt = near.filter((o) => o.health < maxHp(o) * 0.75);
    if (hurt.length || c.rallyT < -6) {
      c.rallyT = 20 / modVal('banner');
      for (const o of near) { healActor(o, (o.guard ? 35 : 25) * (modVal('banner') > 1 ? 1.5 : 1)); if (o.guard) giveWard(o, 25, 6); beam(centerOf(c, tA), centerOf(o, tD), 0xffd76a, 0.04, 0.5); }
      ring(c.pos, 0xffd76a, 0.5, CMD_R, 0.8); ring(c.pos, 0xffffff, 0.4, 6, 0.6, 0.2);
      play('heal', c.pos, 0.7);
      cmdSay('rally');
    }
  }
  if (c.markT <= 0) { // Mark: point out the most dangerous foe near the shrine
    c.markT = 11;
    const foes = G.actors.filter((o) => isFoe(o) && o.alive && !(o.spawnT > 0) && !o.cocoon && o.pos.distanceTo(c.pos) < 40);
    foes.sort((x, y) => (y.rival || y.isBoss || y.elite ? 1 : 0) - (x.rival || x.isBoss || x.elite ? 1 : 0) || flatDist(x.pos, C.pos) - flatDist(y.pos, C.pos));
    const t = foes[0];
    if (t) {
      t.cmdMarkT = G.time + 7;
      beam(centerOf(c, tA), centerOf(t, tD), 0xffd76a, 0.06, 0.6);
      ring(t.pos, 0xffd76a, 0.4, 3, 0.6);
      if (t.rival || t.isBoss || Math.random() < 0.4) cmdSay('mark');
      play('pad', t.pos, 0.5);
    }
  }
  for (const o of G.actors) if (o.cmdMarkT > G.time && o.alive && Math.random() < dt * 8) spawnPart(tC.set(o.pos.x + rand(-0.5, 0.5), o.pos.y + o.hh + 0.4, o.pos.z + rand(-0.5, 0.5)), bv.set(0, 1, 0), 0.5, 0.1, 0xffd76a);
}
const lightCfg = () => (W.def && W.def.light) || { r0: LIGHT_R0, r1: LIGHT_R1 };
function lightDist(p) { // how far into the darkness something stands: a circle round the shrine, or a line down a corridor
  const L = W.def.light, C = G.def.crystal.pos;
  return L ? (p.x - C.x) * L.axis.x + (p.z - C.z) * L.axis.z : flatDist(p, C);
}
function buildDarkness() {
  const D = G.def, C = D.crystal.pos, LC = W.def.light;
  if (LC) return buildDarkLine(LC);
  const dk = { R: LIGHT_R0, boost: 0, floor: 0, lvl: 0, fog: { c: scene.fog.color.clone(), n: scene.fog.near, f: scene.fog.far }, lights: [] };
  W.group.traverse((o) => { if (o.isLight) dk.lights.push([o, o.intensity]); });
  dk.wall = mesh(new THREE.CylinderGeometry(1, 1, 70, 72, 1, true), new THREE.MeshBasicMaterial({ color: 0x0a0014, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, fog: false }), C.x, C.y + 20, C.z);
  dk.edge = mesh(new THREE.CylinderGeometry(0.99, 0.99, 3, 72, 1, true), basic(0xffe08a, { opacity: 0.3, add: true, side: THREE.DoubleSide }), C.x, C.y + 1.5, C.z);
  dk.rim = mesh(new THREE.TorusGeometry(1, 0.008, 6, 120), basic(0xffd76a, { opacity: 0.9, add: true }), C.x, C.y + 0.15, C.z);
  dk.rim.rotation.x = Math.PI / 2;
  dk.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.MeshBasicMaterial({ color: 0x07000f, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false }));
  dk.sky.renderOrder = -9;
  for (const m of [dk.wall, dk.edge, dk.rim, dk.sky]) { scene.add(m); D.meshes.push(m); }
  D.dark = dk;
}
function buildDarkLine(LC) { // a wall of night that advances down the corridor
  const D = G.def, C = D.crystal.pos, w = LC.half * 2 + 3;
  const dk = { R: LC.r0, boost: 0, floor: 0, lvl: 0, line: true, fog: { c: scene.fog.color.clone(), n: scene.fog.near, f: scene.fog.far }, lights: [] };
  W.group.traverse((o) => { if (o.isLight) dk.lights.push([o, o.intensity]); });
  const g = new THREE.Group();
  g.position.set(C.x, C.y, C.z);
  g.rotation.y = -Math.atan2(LC.axis.z, LC.axis.x);
  const vol = new THREE.BoxGeometry(1, 60, w); vol.translate(0.5, 18, 0);
  dk.wall = new THREE.Mesh(vol, new THREE.MeshBasicMaterial({ color: 0x0a0014, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  dk.wall.scale.x = 220;
  dk.edge = mesh(new THREE.PlaneGeometry(w, 3), basic(0xffe08a, { opacity: 0.3, add: true, side: THREE.DoubleSide }), 0, -0.5, 0);
  dk.edge.rotation.y = Math.PI / 2;
  dk.rim = mesh(new THREE.BoxGeometry(0.12, 0.05, w), basic(0xffd76a, { opacity: 0.9, add: true }), 0, -C.y + 0.1, 0);
  dk.edge.position.y = -C.y + 1.5;
  g.add(dk.wall, dk.edge, dk.rim);
  dk.lineG = g;
  dk.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.MeshBasicMaterial({ color: 0x07000f, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false }));
  dk.sky.renderOrder = -9;
  for (const m of [g, dk.sky]) { scene.add(m); D.meshes.push(m); }
  D.dark = dk;
}
const FOG_DARK = new THREE.Color(0x160a26), FOG_BLOOD = new THREE.Color(0x3a0a14);
function updateDarkness(dt) {
  const D = G.def, dk = D.dark, C = D.crystal;
  const prog = Math.pow(clamp((D.wave - 1) / (MAX_WAVE - 1), 0, 1), 0.65); // it swallows the most ground early on
  const LR = lightCfg();
  let target = (LR.r0 + (LR.r1 - LR.r0) * prog) * (0.68 + 0.32 * C.hp / C.max); // the shrine falters as the crystal cracks
  if (D.state === 'fight') target -= Math.min((LR.r0 - LR.r1) * 0.14, D.fightT * 0.18); // and it creeps forward the longer each wave drags on
  if (D.event && D.event.id === 'eclipse') target *= 0.65;
  target += (D.mods && D.mods.lightAdd) || 0;
  dk.boost = Math.max(dk.floor, dk.boost - dt * 0.25);
  if (D.event && D.event.id === 'darktide' && D.state === 'fight') target -= Math.min(16, D.fightT * 0.25);
  target -= 6 * G.actors.filter((a) => a.alive && a.mob && a.mob.construct === 'obelisk' && !(a.buildT > 0)).length; // obelisks drink the light
  target += dk.boost - (dk.queenDim && G.actors.some((a) => a.mob && a.mob.boss && a.alive) ? dk.queenDim : 0);
  if (D.wave >= 15 && !dk.floor) target += Math.sin(G.time * 7.3) * 0.5 + Math.sin(G.time * 2.1) * 0.9; // the circle struggles and flickers
  target = Math.max(9, target);
  dk.R += (target - dk.R) * Math.min(1, dt * 0.7);
  const R = dk.R;
  dk.lvl = clamp((LR.r0 - R) / (LR.r0 - LR.r1 + 2), 0, 1);
  const lvl = dk.lvl, blood = D.event && D.event.id === 'bloodmoon';
  if (dk.line) { dk.wall.position.x = dk.edge.position.x = dk.rim.position.x = R; moveGates(); }
  else {
    dk.wall.scale.set(R, 1, R);
    dk.edge.scale.set(R, 1, R);
    dk.rim.scale.set(R, R, R);
  }
  const flick = D.wave >= 15 && !dk.floor ? 0.7 + Math.random() * 0.3 : 1;
  dk.wall.material.opacity = dk.line ? 0.6 + lvl * 0.3 : 0.35 + lvl * 0.4;
  dk.wall.material.color.set(blood ? 0x2a0008 : 0x0a0014);
  dk.edge.material.opacity = 0.3 * flick;
  dk.rim.material.opacity = 0.9 * flick;
  dk.sky.material.opacity = lvl * 0.78;
  dk.sky.material.color.set(blood ? 0x30000a : 0x07000f);
  scene.fog.color.copy(dk.fog.c).lerp(blood ? FOG_BLOOD : FOG_DARK, Math.min(1, lvl * 0.9 + (blood ? 0.3 : 0)));
  scene.fog.near = dk.fog.n + (8 - dk.fog.n) * lvl;
  scene.fog.far = dk.fog.f + (80 - dk.fog.f) * lvl;
  for (const [l, base] of dk.lights) l.intensity = base * (1 - 0.5 * lvl);
  if (Math.random() < dt * 30) { // wisps of darkness crawl in at the edge
    if (dk.line) {
      const LC = W.def.light, k = rand(-LC.half, LC.half), ax = LC.axis;
      spawnPart(tC.set(C.pos.x + ax.x * (R + 1) - ax.z * k, rand(0.2, 4), C.pos.z + ax.z * (R + 1) + ax.x * k), bv.set(-ax.x * 1.5, rand(0, 0.6), -ax.z * 1.5), 1.2, 0.12, pick([0x2a0a3a, 0x5a1a7a, 0x12001e]));
    } else {
      const a = rand(0, Math.PI * 2);
      spawnPart(tC.set(C.pos.x + Math.cos(a) * (R + 1), C.pos.y + rand(0.2, 4), C.pos.z + Math.sin(a) * (R + 1)), bv.set(-Math.cos(a) * 1.5, rand(0, 0.6), -Math.sin(a) * 1.5), 1.2, 0.12, pick([0x2a0a3a, 0x5a1a7a, 0x12001e]));
    }
  }
  for (const T of D.towers) T.lit = lightDist(T.pos) < R || inLantern(T.pos);
  for (const a of G.actors) {
    if (!a.alive) continue;
    const out = lightDist(a.pos) > R && !inLantern(a.pos);
    if (isFoe(a)) { if (out || blood) a.st.empower = Math.max(a.st.empower, 0.25); continue; }
    if (a.ally) continue;
    a.inDark = out;
    a.darkT = out ? (a.darkT || 0) + dt : 0;
    if (a.darkT > 1.5) { // the gloom gnaws at girls who leave the light
      a.gloomT = (a.gloomT || 0) - dt;
      if (a.gloomT <= 0) { a.gloomT = 0.5; damage(a, 2 + 3 * lvl, null, null, null, 'dark'); if (Math.random() < 0.5) burst(centerOf(a, tC), 5, 2, [0x2a0a3a, 0x7a2aaa], 0.5, 0.1); }
    }
  }
}
function startEvent(id) {
  const D = G.def;
  const add = (type, k) => { for (let i = 0; i < k; i++) D.queue.splice(Math.floor(Math.random() * (D.queue.length + 1)), 0, type); };
  const n = Math.max(1, Math.round(D.wave * D.crowd));
  if (id === 'swarm') { add('gloom', Math.round(n * 0.6)); add('bomber', Math.ceil(n / 6)); }
  if (id === 'hexstorm') add('hexer', Math.ceil(n / 4));
  if (id === 'siege') { add('bomber', Math.ceil(n / 4)); add('brute', Math.ceil(n / 6)); }
  if (id === 'rift') {
    const C = D.crystal.pos;
    const spots = W.def.spawns.filter((p) => flatDist(p, C) > 8 && flatDist(p, C) < 18);
    D.rift = (spots.length ? pick(spots) : C.clone().add(tv.set(12, 0, 0))).clone();
    const g = new THREE.Group();
    g.add(mesh(new THREE.TorusGeometry(1.6, 0.14, 8, 32), basic(0xc040ff, { opacity: 0.9, add: true })), mesh(new THREE.CircleGeometry(1.5, 32), basic(0x12001e, { opacity: 0.9, side: THREE.DoubleSide })));
    g.position.copy(D.rift).add(tv.set(0, 1.7, 0));
    g.lookAt(C.x, D.rift.y + 1.7, C.z);
    g.userData.ring = g.children[0];
    scene.add(g); D.meshes.push(g); D.riftMesh = g;
    ring(D.rift, 0xc040ff, 1, 8, 1);
  }
  D.curseT = 4; D.reinforced = false; D.meteorT = 3;
}
function endEvent() {
  const D = G.def;
  if (D.riftMesh) { scene.remove(D.riftMesh); burst(D.rift.clone().setY(D.rift.y + 1.7), 40, 6, [0xc040ff, 0xffffff], 0.6, 0.12); D.riftMesh = null; }
  D.rift = null;
  D.event = null;
  D.objective = D.totem && D.totem.alive ? D.objective : '';
}
function updateEvent(dt) {
  const D = G.def, E = D.event, C = D.crystal;
  if (!E) return;
  updateEvent2(dt);
  if (E.id === 'corruption') {
    const guarded = G.actors.some((a) => !isFoe(a) && a.alive && !a.benched && flatDist(a.pos, C.pos) < 6 && Math.abs(a.pos.y - C.pos.y) < 3);
    D.objective = guarded ? '✦ Purifying the crystal...' : '⚠ CORRUPTION! Stand next to the crystal!';
    if (!guarded) {
      C.hp -= 10 * dt; C.hurtT = 0.1;
      if (C.hp <= 0) damageCrystal(1);
      if (Math.random() < dt * 20) spawnPart(tC.copy(C.center).add(bv.set(rand(-1, 1), rand(-1.5, 1.5), rand(-1, 1))), bv.set(0, 1, 0), 0.8, 0.1, pick([0x2a0a3a, 0x7a2aaa]));
    } else if (Math.random() < dt * 10) spawnPart(tC.copy(C.center).add(bv.set(rand(-1, 1), rand(-1.5, 1.5), rand(-1, 1))), bv.set(0, 2, 0), 0.8, 0.08, pick([0xffffff, 0xffd76a]));
  }
  if (E.id === 'cursed' && (D.curseT -= dt) <= 0) {
    D.curseT = 5;
    const owner = G.actors.find((a) => a.mob && a.alive);
    if (owner) {
      const girls = G.actors.filter((a) => !isFoe(a) && a.alive && !a.ally).sort(() => Math.random() - 0.5).slice(0, 3);
      for (const g of girls) telegraph(g.pos.clone().addScaledVector(g.vel, 0.4), 3, 1.3, 22 * owner.dmgMul, owner, { color: 0xb070ff, src: SK.curse });
      play('alarm', null, 0.3);
    }
  }
  if (D.riftMesh) D.riftMesh.userData.ring.rotation.z = G.time * 4;
}
function holyPulse(dt) { // the shrine radiates light: nightmares crowding the crystal get blasted back
  const D = G.def, C = D.crystal;
  D.pulseT = (D.pulseT ?? 2) - dt;
  if (D.pulseT > 0) return;
  const PR = 6 * modVal('pulseR'), near = G.actors.filter((a) => isFoe(a) && a.alive && flatDist(a.pos, C.pos) < PR && Math.abs(a.pos.y - C.pos.y) < 4);
  if (!near.length) { D.pulseT = 0.3; return; }
  D.pulseT = D.mods.pulse ? 2.5 : 3.5;
  ring(C.pos, 0xffe08a, 0.5, PR + 1, 0.5);
  burst(C.center, 40, 8, [0xffe08a, 0xffffff], 0.5, 0.12);
  play('wave', C.pos, 0.5);
  for (const a of near) {
    damage(a, (20 + 2 * D.wave) * modVal('pulse'), null, SK.judgment, tB.copy(a.pos).sub(C.pos).setY(0).normalize().multiplyScalar(13).setY(5));
    a.grounded = false;
  }
}
function hikariSays(text) {
  chatLine(`<b style="color:#ffd76a">☀ Hikari Dawnstar (from afar):</b> <i>"${text}"</i>`);
}
function hikariSpirit() { // an unseen stand-in so Hikari's long-range magic has someone to credit
  const D = G.def;
  if (!D.spirit) {
    D.spirit = makeActor(DAWN, false);
    D.spirit.team = 'light';
    D.meshes.push(D.spirit.mesh.group);
  }
  return D.spirit;
}
const VISIT_WAVES = [6, 12, 17];
function hikariAidCheck() { // Hikari can only break through the darkness a few times before the end
  const D = G.def, C = D.crystal;
  if (D.visit || D.wave >= MAX_WAVE || G.player.char.id === 'dawn') return;
  const planned = VISIT_WAVES.includes(D.wave) && !D.aidDone && (D.fightT > 22 || (D.fightT > 8 && C.hp < C.max * 0.6));
  const rescue = !D.rescueUsed && D.wave >= 3 && C.hp < C.max * 0.22;
  if (rescue) { D.rescueUsed = true; startVisit(['bless', 'radiance'], true); }
  else if (planned) {
    D.aidDone = true;
    const hurt = C.hp < C.max * 0.55 || D.towers.filter((T) => !T.alive).length >= 3;
    const pool = ['starfall', 'prism', 'feathers', 'radiance'].sort(() => Math.random() - 0.5);
    startVisit(hurt ? ['bless', pool[0]] : pool.slice(0, 2), false);
  }
}
const VISIT_SPELL = {
  bless: ['☀ Dawn\'s Blessing ☀', 'Hikari restores the crystal, the towers and every girl!', 'Hang in there! Take my light, all of it!'],
  starfall: ['☀ Starfall ☀', 'Pillars of starlight crash down on the nightmares!', 'Shooting stars, fall! STARFALL!'],
  prism: ['☀ Prism Ray ☀', 'A colossal rainbow beam sweeps across the battlefield!', 'Seven colours of light! PRISM RAY!'],
  feathers: ['☀ Feather Storm ☀', 'A storm of golden feathers hunts down every nightmare!', 'My wings, fly! FEATHER STORM!'],
  radiance: ['☀ Radiance ☀', 'Hikari\'s light blazes and drives the darkness far back!', 'Let there be light! RADIANCE!'],
};
function startVisit(spells, rescue) {
  const D = G.def, C = D.crystal;
  const m = makeGirl(DAWN);
  m.formParts.visible = true;
  m.group.scale.setScalar(2.2);
  m.group.traverse((o) => { if (o.isMesh) o.material.fog = false; });
  scene.add(m.group); D.meshes.push(m.group);
  const LC = W.def.light, ang = LC ? Math.atan2(LC.axis.z, LC.axis.x) + rand(-0.5, 0.5) : rand(0, Math.PI * 2);
  const from = C.pos.clone().add(tv.set(Math.cos(ang) * 140, 70, Math.sin(ang) * 140));
  const hover = C.pos.clone().add(tv.set(Math.cos(ang) * 7, 11, Math.sin(ang) * 7));
  const away = C.pos.clone().add(tv.set(-Math.cos(ang + 0.6) * 160, 90, -Math.sin(ang + 0.6) * 160));
  D.visit = { t: 0, m, from, hover, away, pos: from.clone(), spells, cast: 0, rescue };
  centerMsg('☀ HIKARI DAWNSTAR ☀', 3.5, rescue ? 'The crystal is shattering... and Hikari tears through the darkness to save it!' : 'The First Magical Girl swoops in from the sky!');
  hikariSays(rescue ? 'NOT ON MY WATCH! Hold on, I\'m coming!' : pick(['I broke through! Just for a moment, let me help!', 'Did you miss me? Make way!', 'I can only stay a moment, so let\'s make it count!']));
  feed('<b style="color:#ffd76a">☀ Hikari Dawnstar breaks through the darkness!</b>');
  play('transform'); play('phoenix', null, 0.5);
}
function updateVisit(dt) {
  const D = G.def, V = D.visit;
  if (!V) return;
  V.t += dt;
  const t = V.t, m = V.m;
  const ease = (f) => 1 - Math.pow(1 - clamp(f, 0, 1), 3);
  let leaving = false;
  if (t < 2.4) V.pos.lerpVectors(V.from, V.hover, ease(t / 2.4));
  else if (t < 9) V.pos.copy(V.hover).add(tv.set(Math.sin(t * 1.3) * 1.2, Math.sin(t * 2.1) * 0.5, Math.cos(t * 1.1) * 1.2));
  else { leaving = true; const f = (t - 9) / 2.6; V.pos.lerpVectors(V.hover, V.away, f * f); }
  m.group.position.copy(V.pos);
  const look = leaving ? V.away : D.crystal.pos;
  m.group.rotation.y = Math.atan2(-(look.x - V.pos.x), -(look.z - V.pos.z)) + (leaving ? 0 : Math.PI);
  m.group.rotation.x = t < 2.4 || leaving ? -0.5 : 0;
  m.wings[0].rotation.y = 0.4 + Math.sin(t * 7) * 0.4;
  m.wings[1].rotation.y = -0.4 - Math.sin(t * 7) * 0.4;
  m.formParts.children[2].rotation.y = t * 2;
  const casting = (t > 3 && t < 4.2) || (t > 6 && t < 7.2);
  m.arms[0].rotation.set(casting ? Math.PI : 0, 0, casting ? -0.4 : -0.6);
  m.arms[1].rotation.set(casting ? Math.PI : 0.4, 0, casting ? 0.4 : 0);
  for (let k = 0; k < 3; k++) spawnPart(tC.copy(V.pos).add(bv.set(rand(-1, 1), rand(0, 3), rand(-1, 1))), bv.set(rand(-1, 1), -1.5, rand(-1, 1)), 1.2, 0.12, pick([0xffe08a, 0xffffff, 0xfff4c0, 0xff9ad0]));
  if (V.cast === 0 && t > 3.2) { V.cast = 1; visitSpell(V.spells[0], V.pos); }
  if (V.cast === 1 && t > 6.2) { V.cast = 2; visitSpell(V.spells[1], V.pos); }
  if (V.cast === 2 && t > 9) {
    V.cast = 3;
    hikariSays(pick(['The others need me out there too. You can do this, I believe in you!', 'I have to go hold back the void elsewhere... Stay strong!', 'I\'ll be back for the final battle, I promise!']));
    feed('<b style="color:#ffd76a">☀ Hikari flies back into the darkness to fight elsewhere...</b>');
    play('wind', null, 0.6);
  }
  if (t > 11.6) { scene.remove(m.group); D.visit = null; }
}
function visitSpell(kind, from) {
  const [title, sub, line] = VISIT_SPELL[kind];
  centerMsg(title, 2.6, sub);
  hikariSays(line);
  const src = hikariSpirit();
  src.pos.copy(from);
  flashLight(from, 0xffe08a, 800, 1);
  burst(from, 80, 12, [0xffe08a, 0xffffff, 0xff9ad0], 1, 0.18);
  play('ult');
  if (kind === 'bless') hikariBless(from);
  else if (kind === 'starfall') hikariStarfall(src, 14, 130);
  else if (kind === 'prism') hikariPrism(src, from, 140);
  else if (kind === 'feathers') hikariFeathers(src, from, 36);
  else hikariRadiance(src);
}
function lightPillar(at, r, dur, color = 0xffd76a) {
  const p = mesh(new THREE.CylinderGeometry(r, r, 60, 20, 1, true), basic(color, { opacity: 0.85, add: true, side: THREE.DoubleSide }), at.x, at.y + 30, at.z);
  p.material.fog = false;
  temp(p, dur, (m, f) => { m.material.opacity = 0.85 * (1 - f); m.scale.set(1 + f * 0.6, 1, 1 + f * 0.6); });
  const core = mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 60, 12, 1, true), basic(0xffffff, { opacity: 1, add: true, side: THREE.DoubleSide }), at.x, at.y + 30, at.z);
  core.material.fog = false;
  temp(core, dur * 0.6, (m, f) => { m.material.opacity = 1 - f; m.scale.set(1 - f, 1, 1 - f); });
}
function hikariBless(from) {
  const D = G.def, C = D.crystal;
  C.hp = Math.min(C.max, C.hp + 900);
  for (const T of D.towers) { if (!T.alive) reviveTower(T, 0.7); else T.health = TOWER_HP; }
  for (const a of G.actors) if (!isFoe(a) && a.alive && !a.benched) {
    healActor(a, 120); giveWard(a, 50, 10, 80);
    beam(from, centerOf(a, tD), 0xffe08a, 0.08, 0.8);
  }
  lightPillar(C.pos, 4, 2.5);
  const dome = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), basic(0xffe08a, { opacity: 0.35, add: true, side: THREE.DoubleSide }), C.pos.x, C.pos.y, C.pos.z);
  temp(dome, 2.2, (m, f) => { m.scale.setScalar(2 + f * 26); m.material.opacity = 0.35 * (1 - f); });
  play('heal', null, 1.4);
}
function hikariStarfall(src, n, dmg) {
  const D = G.def, C = D.crystal;
  const foes = G.actors.filter((a) => isFoe(a) && a.alive && !(a.spawnT > 0) && !a.cocoon).sort((x, y) => (y.isBoss ? 1 : 0) - (x.isBoss ? 1 : 0) || flatDist(x.pos, C.pos) - flatDist(y.pos, C.pos)).slice(0, n);
  foes.forEach((o, k) => {
    const at = o.pos.clone();
    telegraph(at, 3.8, 0.8 + k * 0.1, dmg, src, { color: 0xffe08a, src: SK.judgment });
    after(0.8 + k * 0.1, () => { lightPillar(at, 2.2, 0.9); play('thunder', at, 0.5); });
  });
}
function hikariPrism(src, from, dmg, aim) { // a huge rainbow beam swept across the thickest crowd
  const foes = G.actors.filter((a) => isEnemy(src, a) && !(a.spawnT > 0) && !a.cocoon);
  if (!foes.length && !aim) return;
  let best = foes[0], bn = -1;
  for (const o of foes) { const n = foes.filter((q) => q.pos.distanceTo(o.pos) < 9).length + (o.isBoss ? 3 : 0); if (n > bn) { bn = n; best = o; } }
  const c = aim ? aim.clone() : best.pos.clone(), side = tB.copy(c).sub(from).setY(0).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.PI / 2).clone();
  const a0 = c.clone().addScaledVector(side, -12), a1 = c.clone().addScaledVector(side, 12);
  const RAINBOW = [0xff5a7a, 0xffa04a, 0xffe04a, 0x7aff7a, 0x5ad0ff, 0x8a7aff, 0xff7ae0];
  const hit = new Set();
  for (let k = 0; k <= 10; k++) after(k * 0.07, () => {
    const p = a0.clone().lerp(a1, k / 10);
    for (let q = 0; q < 3; q++) beam(from, p.clone().add(tv.set(rand(-0.4, 0.4), 0.3, rand(-0.4, 0.4))), RAINBOW[(k + q * 2) % 7], 0.5 - q * 0.12, 0.45);
    burst(p.clone().setY(p.y + 0.5), 30, 10, RAINBOW, 0.6, 0.16, 0.3);
    if (k % 3 === 0) boom(p, 3.5, RAINBOW[k % 7], 0.3);
    for (const o of G.actors) if (isEnemy(src, o) && !hit.has(o) && flatDist(o.pos, p) < 3.5) { hit.add(o); damage(o, dmg, src, SK.dawnBreak); o.st.shield = 0; }
  });
  flashLight(c, 0xffffff, 700, 1);
  play('prism', null, 1.5); play('bigBoom', c, 0.7);
}
SK.featherStorm = { dmg: 30, speed: 34, size: 0.4, life: 4, homing: 5, vis: 'feather', color: 0xfff4c0, verb: 'purified', fx: 'spark' };
function hikariFeathers(src, from, n) {
  for (let k = 0; k < n; k++) after(k * 0.04, () => {
    const ang = rand(0, Math.PI * 2);
    spawnProjAt(src, SK.featherStorm, from.clone().add(tv.set(rand(-2, 2), rand(-1, 1), rand(-2, 2))), new THREE.Vector3(Math.cos(ang) * 0.8, -0.6, Math.sin(ang) * 0.8).normalize().multiplyScalar(SK.featherStorm.speed));
  });
  play('flock', null, 1.2);
}
function hikariRadiance(src) {
  const D = G.def, C = D.crystal;
  D.dark.boost = Math.max(D.dark.boost, 16);
  for (const a of G.actors) if (isFoe(a) && a.alive && lightDist(a.pos) < D.dark.R + 18) { damage(a, 55, src, SK.dawnBreak); a.st.shield = 0; a.st.empower = 0; burst(centerOf(a, tC), 8, 4, [0xffe08a, 0xffffff], 0.4, 0.08); }
  for (let k = 0; k < 4; k++) ring(C.pos, k % 2 ? 0xffffff : 0xffe08a, 1, 20 + k * 10, 1.4 + k * 0.3, 0.5 + k);
  lightPillar(C.pos, 6, 2);
  const flash = $('flash'); flash.style.transition = 'none'; flash.style.background = '#fff4c0'; flash.style.opacity = 0.6;
  requestAnimationFrame(() => { flash.style.transition = 'opacity 1.4s'; flash.style.opacity = 0; });
  play('bigBoom', C.pos, 0.6);
}
const QUEEN_PHASES = [ // [hp fraction, rivals she drags back, line] — each cocoon ends a phase
  [0.66, 2, 'Rise, my daughters! Defend your Queen!'],
  [0.33, 3, 'You think you can defeat ME? Come back, ALL of you!'],
];
const QUEEN_PHASE_INFO = [
  null,
  ['PHASE II · QUEEN OF THE ENDLESS NIGHT', 'Her wings tear wider. Shadow Lances rake the battlefield!', 'Enough games. Now you will see what a Queen of Night truly is!'],
  ['PHASE III · THE VOID EMPRESS', 'The darkness surges! She channels the Abyssal Beam!', 'I am the void itself. Your light ends HERE!'],
];
function queenNextPhase(m) { // she emerges from her cocoon transformed
  const D = G.def, n = m.phase, info = QUEEN_PHASE_INFO[n];
  if (!info) return;
  m.qStage = n;
  centerMsg(`☠ ${info[0]} ☠`, 3.5, info[1]);
  chatLine(`<b style="color:#ff2a6a">☠ The Nightmare Queen:</b> <i>"${info[2]}"</i>`);
  const w = m.mesh.body.userData.qwings;
  if (w) w.forEach((x) => x.scale.multiplyScalar(1.3));
  if (n === 1) { m.enraged = true; m.char.speed *= 1.3; m.cdF = 4; }
  if (n === 2) { m.eternal = true; m.cdE = 6; if (D.dark) D.dark.queenDim = 8; }
  ring(m.pos, 0xff2a6a, 1, 20, 1.2); flashLight(centerOf(m, tC), 0xff2a6a, 700, 1);
  play('roar'); play('bigBoom', m.pos, 0.6);
}
function shadowLances(m) { // lines of dark spears raking toward the girls
  const girls = G.actors.filter((o) => !isFoe(o) && o.alive && !o.tower && o.pos.distanceTo(m.pos) < 50).sort(() => Math.random() - 0.5).slice(0, 3);
  const from = m.pos.clone().setY(m.qBase ?? m.pos.y);
  for (const o of girls) {
    const dir = tB.copy(o.pos).sub(from).setY(0).normalize().clone();
    for (let k = 1; k <= 9; k++) after(k * 0.09, () => telegraph(from.clone().addScaledVector(dir, k * 3.2), 2.2, 1.0, 38 * m.dmgMul, m, { color: 0xff2a6a, src: SK.meteorDark }));
  }
  play('alarm', m.pos, 0.6);
}
/* --- the beam struggle: Hikari's Dawnstar Cannon against the Queen's Abyssal Beam --- */
function startClash(h, q) {
  const D = G.def;
  const mk = (c, r) => { const o = mesh(new THREE.CylinderGeometry(r, r, 1, 18, 1, true), basic(c, { opacity: 0.9, add: true, side: THREE.DoubleSide })); o.material.fog = false; scene.add(o); return o; };
  const ball = mesh(new THREE.SphereGeometry(1, 20, 14), basic(0xffffff, { opacity: 0.9, add: true })); ball.material.fog = false; scene.add(ball);
  D.clash = { h, q, t: 0, dur: 8, bal: 0, hp: q.health, gold: mk(0xffe08a, 0.9), goldCore: mk(0xffffff, 0.4), dark: mk(0x9a3aff, 1.0), darkCore: mk(0x12001e, 0.45), ball, sfxT: 0 };
  D.meshes.push(D.clash.gold, D.clash.goldCore, D.clash.dark, D.clash.darkCore, ball);
  h.clashing = true; q.clashing = true;
  centerMsg('☀ BEAM STRUGGLE ☠', 3, 'Hikari and the Queen lock beams! HIT THE QUEEN to push Hikari\'s light through!');
  chatLine(`<b style="color:#ffd76a">☀ Hikari Dawnstar:</b> <i>"${pick(['Dawnstar... CANNOOOON!', 'Take this! The light of every dawn! HAAAAA!', 'Everyone, lend me your strength! DAWNSTAR CANNON!'])}"</i>`);
  chatLine(`<b style="color:#ff2a6a">☠ The Nightmare Queen:</b> <i>"${pick(['ABYSSAL BEAM! Drown in the void!', 'Your little light against MY night? Pathetic!', 'I will snuff you out, First Girl!'])}"</i>`);
  play('ult'); play('vortex', q.pos, 0.8);
}
function updateClash(dt) {
  const D = G.def, K = D.clash;
  if (!K) return;
  const { h, q } = K;
  K.t += dt;
  const end = (win) => {
    for (const o of [K.gold, K.goldCore, K.dark, K.darkCore, K.ball]) scene.remove(o);
    h.clashing = false; q.clashing = false;
    D.clash = null;
    if (!h.alive || !q.alive) return;
    if (win) { // the golden beam swallows the Queen
      damage(q, q.char.hp * 0.05, h, SK.dawnBreak);
      q.vuln = 5; q.st.shield = 0;
      if (q.qAir) { q.qAir = false; q.qDive = true; q.qT = 9; }
      const qc = centerOf(q, new THREE.Vector3());
      boom(qc, 9, 0xffe08a, 0.6); burst(qc, 200, 16, [0xffe08a, 0xffffff, 0xfff4c0], 1.4, 0.22);
      flashLight(qc, 0xffe08a, 900, 1);
      centerMsg('☀ THE LIGHT BREAKS THROUGH! ☀', 2.5, 'The Queen is blasted out of the sky and staggered!');
      chatLine(`<b style="color:#ffd76a">☀ Hikari Dawnstar:</b> <i>"We did it! Thank you, everyone!"</i>`);
      play('bigBoom', q.pos); play('phoenix', null, 0.6);
    } else { // the void overwhelms her
      damage(h, maxHp(h) * 0.22, q, SK.meteorDark);
      h.vel.copy(tB.copy(h.pos).sub(q.pos).setY(0).normalize().multiplyScalar(14).setY(6));
      const hc = centerOf(h, new THREE.Vector3());
      boom(hc, 6, 0x9a3aff, 0.5); burst(hc, 120, 12, [0x9a3aff, 0x12001e, 0xff2a6a], 1.1, 0.2);
      for (const o of G.actors) if (!isFoe(o) && o.alive && o !== h && o.pos.distanceTo(h.pos) < 8) damage(o, 25, q, SK.meteorDark);
      centerMsg('☠ THE DARKNESS WINS... ☠', 2.5, 'Hikari is blasted back! Help her next time!');
      chatLine(`<b style="color:#ff2a6a">☠ The Nightmare Queen:</b> <i>"Ahahaha! Is that ALL the light you have left?"</i>`);
      play('bigBoom', h.pos);
    }
  };
  if (!h.alive || !q.alive || q.cocoon) { end(false); return; }
  // the balance: the Queen pushes harder each phase, Hikari pushes steadily, and every hit on the Queen helps Hikari
  const dealt = Math.max(0, K.hp - q.health); K.hp = q.health;
  K.bal += dt * (0.05 - 0.035 * (q.qStage || 0) + rand(-0.12, 0.12)) + dealt / (q.char.hp * 0.045);
  K.bal = clamp(K.bal, -1, 1);
  if (K.bal >= 1 || K.bal <= -1 || K.t >= K.dur) { end(K.bal > 0); return; }
  h.vel.set(0, 0, 0); q.vel.set(0, 0, 0);
  const a = centerOf(h, new THREE.Vector3()).setY(h.pos.y + 1.5), b = centerOf(q, new THREE.Vector3());
  h.yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
  q.yaw = Math.atan2(-(a.x - q.pos.x), -(a.z - q.pos.z));
  const P = a.clone().lerp(b, 0.5 + K.bal * 0.42);
  const place = (o, x, y, r) => { o.position.copy(x).lerp(y, 0.5); o.scale.set(r, Math.max(0.01, x.distanceTo(y)), r); o.quaternion.setFromUnitVectors(Y_UP, tB.copy(y).sub(x).normalize()); };
  const wob = 1 + Math.sin(G.time * 40) * 0.12;
  place(K.gold, a, P, wob * (1 + Math.max(0, K.bal) * 0.6)); place(K.goldCore, a, P, wob);
  place(K.dark, b, P, wob * (1.2 + Math.max(0, -K.bal) * 0.6)); place(K.darkCore, b, P, wob);
  K.ball.position.copy(P); K.ball.scale.setScalar(2.2 + Math.sin(G.time * 30) * 0.4);
  K.ball.material.color.set(K.bal >= 0 ? 0xfff4c0 : 0xd0a0ff);
  for (let k = 0; k < 4; k++) spawnPart(P, bv.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(6, 14)), 0.5, 0.18, pick([0xffe08a, 0xffffff, 0x9a3aff, 0xff2a6a]));
  if ((K.sfxT -= dt) <= 0) { K.sfxT = 0.35; play(pick(['zap', 'thunder']), P, 0.5); if (Math.random() < 0.4) flashLight(P, K.bal >= 0 ? 0xffe08a : 0x9a3aff, 300, 0.25); }
  if (h.mesh) { h.mesh.arms[0].rotation.set(Math.PI / 2, 0, -0.2); h.mesh.arms[1].rotation.set(Math.PI / 2, 0, 0.2); }
}
function abyssalBeam(m) { // with no Hikari to stop her, she blasts the crystal itself
  const D = G.def, C = D.crystal;
  const from = centerOf(m, new THREE.Vector3());
  const warn = mesh(new THREE.CylinderGeometry(0.15, 0.15, 1, 8), basic(0xff2a6a, { opacity: 0.6, add: true }));
  scene.add(warn);
  const place = (o, a, b, r) => { o.position.copy(a).lerp(b, 0.5); o.scale.set(r, a.distanceTo(b), r); o.quaternion.setFromUnitVectors(Y_UP, tB.copy(b).sub(a).normalize()); };
  place(warn, from, C.center, 1);
  temp(warn, 1.6, (o, f) => { o.material.opacity = 0.3 + 0.5 * Math.abs(Math.sin(f * 20)); });
  centerMsg('☠ ABYSSAL BEAM ☠', 1.6, 'She is aiming at the crystal!');
  play('alarm', C.center);
  after(1.6, () => {
    if (!m.alive || G.over) return;
    const b = mesh(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), basic(0x9a3aff, { opacity: 0.85, add: true, side: THREE.DoubleSide }));
    b.material.fog = false;
    const core = mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 10, 1, true), basic(0x12001e, { opacity: 0.9, side: THREE.DoubleSide }));
    scene.add(b, core);
    const f0 = centerOf(m, new THREE.Vector3());
    place(b, f0, C.center, 1.4); place(core, f0, C.center, 1);
    temp(b, 2.5, (o, f) => { o.scale.x = o.scale.z = 1.4 * (1 - f * 0.6) + Math.sin(f * 60) * 0.1; o.material.opacity = 0.85 * (1 - f * f); });
    temp(core, 2.5, (o, f) => { o.material.opacity = 0.9 * (1 - f); });
    for (let k = 0; k < 10; k++) after(k * 0.25, () => { if (m.alive && !G.over) { damageCrystal(28 * m.dmgMul); burst(C.center, 10, 6, [0x9a3aff, 0xff2a6a, 0x12001e], 0.5, 0.12); } });
    play('vortex', C.center, 1); play('bigBoom', C.center, 0.6);
  });
}
function queenCocoon(m, n, line) {
  const D = G.def;
  const alive = new Set(G.actors.filter((a) => a.rival && a.alive).map((a) => a.char.id));
  let ids = D.rivalsUsed.filter((id) => !alive.has(id));
  const fresh = Object.keys(RIVALS).filter((id) => !alive.has(id) && !ids.includes(id) && id !== G.player.char.id && !RIVALS[id].leader).sort(() => Math.random() - 0.5);
  ids = [...ids.sort(() => Math.random() - 0.5), ...fresh].slice(0, n);
  m.cocoon = true;
  m.cocoonT = 40;
  m.cocoonRivals = ids.map((id, k) => {
    const at = m.pos.clone().setY((m.qBase ?? m.pos.y) + 0.3).add(tv.set(Math.cos(k * 2.1) * 6, 0, Math.sin(k * 2.1) * 6));
    const r = spawnRival({ id, at, hpFrac: 0.6, revived: true });
    beam(centerOf(m, tC), centerOf(r, tD), 0x9a3aff, 0.15, 0.8);
    return r;
  });
  m.st.shield = 0;
  centerMsg('DARK COCOON', 3, `The Queen is invulnerable! Defeat the ${ids.length} revived rivals to break it!`);
  chatLine(`<b style="color:#ff2a6a">☠ The Nightmare Queen:</b> <i>"${line}"</i>`);
  ring(m.pos, 0x9a3aff, 1, 16, 1.2);
  burst(centerOf(m, tC), 120, 12, [0x9a3aff, 0x12001e, 0xff2a6a], 1.2, 0.2);
  play('roar'); play('bigBoom', m.pos, 0.6);
}
function breakCocoon(m, how) {
  m.cocoon = false;
  after(2.6, () => { if (m.alive) queenNextPhase(m); });
  m.vuln = 4; // staggered: she takes extra damage for a few seconds
  if (m.cocoonMesh) m.cocoonMesh.visible = false;
  burst(centerOf(m, tC), 140, 14, [0x9a3aff, 0xffffff, 0xffd76a], 1.2, 0.2, 0.3);
  boom(centerOf(m, tC), 6, 0xffd76a, 0.5);
  flashLight(centerOf(m, tC), 0xffd76a, 400, 0.6);
  play('bigBoom', m.pos);
  centerMsg('✦ The cocoon shatters! ✦', 2.5, `${how} · The Queen is staggered, hit her NOW!`);
}
function bossAbilities(m, dt) { // returns true while she is sealed in her cocoon
  const D = G.def;
  m.vuln = Math.max(0, (m.vuln || 0) - dt);
  if (m.cocoon) {
    m.cocoonT -= dt;
    m.cocoonMesh.visible = true;
    m.cocoonMesh.rotation.y += dt * 1.5;
    m.cocoonMesh.material.emissiveIntensity = 0.5 + Math.sin(G.time * 4) * 0.3;
    if (m.cocoonRivals.every((r) => !r.alive)) breakCocoon(m, 'Her daughters have fallen');
    else if (m.cocoonT <= 0) breakCocoon(m, 'The cocoon could not hold');
    m.cdB -= dt;
    if (m.cdB <= 0) { // she still rains meteors from inside
      m.cdB = 7;
      for (const o of G.actors) if (!isFoe(o) && o.alive && o.pos.distanceTo(m.pos) < 45) telegraph(o.pos.clone().addScaledVector(o.vel, 0.5), 3.5, 1.4, 40, m, { meteor: true });
      play('meteor', m.pos, 0.8);
    }
    return m.cocoon;
  }
  const ph = QUEEN_PHASES[m.phase];
  if (ph && m.health < m.char.hp * ph[0]) { m.phase++; queenCocoon(m, ph[1], ph[2]); return true; }
  if (m.qStage === 2 && !m.desperate && m.health < m.char.hp * 0.12) {
    m.desperate = true;
    centerMsg('ETERNAL NIGHT', 3, 'The Queen is desperate! Novas and meteors come faster!');
    chatLine(`<b style="color:#ff2a6a">☠ The Nightmare Queen:</b> <i>"If I cannot have this world, NO ONE WILL!"</i>`);
    play('roar');
  }
  if (m.qStage >= 1 && (m.cdF = (m.cdF ?? 6) - dt) <= 0) { m.cdF = m.qStage === 2 ? 9 : 11; shadowLances(m); }
  if (m.qStage === 2 && (m.cdE = (m.cdE ?? 6) - dt) <= 0 && !D.clash) {
    m.cdE = m.desperate ? 16 : 20;
    const h = G.actors.find((o) => o.ally && o.alive);
    if (h) startClash(h, m); else abyssalBeam(m);
  }
  m.cdC -= dt; m.cdD -= dt;
  if (m.cdC <= 0) { // Shadow Nova: a huge blast around her, run!
    m.cdC = m.eternal ? 7 : m.enraged ? 10 : 13;
    const at = m.pos.clone().setY(m.qBase ?? m.pos.y);
    telegraph(at, 10, 1.8, 55 * m.dmgMul, m, { color: 0x9a3aff, src: SK.meteorDark });
    ring(at, 0x9a3aff, 0.5, 10, 1.8);
    play('alarm', m.pos);
  }
  if (m.cdD <= 0) { // Nightmare Rain on the crystal
    m.cdD = m.eternal ? 9 : 14;
    const C = D.crystal.pos;
    for (let k = 0; k < 4; k++) telegraph(C.clone().add(tv.set(rand(-5, 5), 0, rand(-5, 5))), 3, 1.6 + k * 0.2, 35 * m.dmgMul, m, { meteor: true });
    play('meteor', C, 0.8);
  }
  if (m.qStage >= 1 && !m.courtCalled) {
    m.courtCalled = true;
    giveWard(m, Math.round(m.char.hp * 0.08), 8);
    for (let k = 0; k < 4; k++) spawnMobAt(k % 2 ? 'hexer' : 'brute', m.pos.clone().setY((m.qBase ?? m.pos.y) + 0.2).add(tv.set(Math.cos(k * 1.57) * 4, 0, Math.sin(k * 1.57) * 4)), k === 0);
  }
  m.cdA -= dt; m.cdB -= dt;
  if (m.cdA <= 0) { // summon her court
    m.cdA = m.enraged ? 10 : 14;
    if (G.actors.filter((a) => isFoe(a) && a.alive).length < maxMobs()) {
      for (let k = 0; k < 4; k++) spawnMobAt(k === 3 ? 'bomber' : 'gloom', m.pos.clone().setY((m.qBase ?? m.pos.y) + 0.2).add(tv.set(Math.cos(k * 1.57 + 0.7) * 3.5, 0, Math.sin(k * 1.57 + 0.7) * 3.5)));
      ring(m.pos, 0x9a3aff, 1, 7, 0.7);
      play('roar', m.pos, 0.6);
    }
  }
  if (m.cdB <= 0) { // nightmare meteors on every girl in sight
    m.cdB = m.eternal ? 4.5 : m.enraged ? 6 : 9;
    for (const o of G.actors) if (!isFoe(o) && o.alive && o.pos.distanceTo(m.pos) < 45) telegraph(o.pos.clone().addScaledVector(o.vel, 0.5), 3.5, 1.4, 40, m, { meteor: true });
    const T = nearestTower(m.pos, 40);
    if (T) telegraph(T.pos, 3, 1.4, 40, m, { meteor: true });
    play('meteor', m.pos, 0.8);
  }
  return false;
}
function miniAbilities(m, dt) {
  const d = m.mob, mul = m.dmgMul * (m.st.empower > 0 ? 1.35 : 1);
  m.mA -= dt; m.mB -= dt;
  const girls = G.actors.filter((o) => o.alive && !isFoe(o) && o.st.invis <= 0 && o.pos.distanceTo(m.pos) < 40);
  const crowd = () => G.actors.filter((a) => isFoe(a) && a.alive).length < maxMobs();
  if (d.mini === 'colossus') {
    const f = m.health / m.char.hp;
    if ((m.splits === 0 && f < 0.5) || (m.splits === 1 && f < 0.25)) { // sheds chunks of itself as gloomlings
      m.splits++;
      for (let k = 0; k < 4; k++) {
        const g = spawnMobAt('gloom', m.pos.clone().add(tv.set(Math.cos(k * 1.57) * 2.5, 0.3, Math.sin(k * 1.57) * 2.5)), m.splits === 2 && k === 0);
        g.spawnT = 0.3;
      }
      burst(centerOf(m, tC), 60, 8, [d.color, 0x111111, d.eye], 0.8, 0.18);
      feed(`<b style="color:#ff6a9a">${m.name}</b> sheds a swarm of gloomlings!`);
      play('roar', m.pos);
    }
    if (m.mA <= 0 && m.windT <= 0 && m.rushT <= 0 && girls.some((o) => o.pos.distanceTo(m.pos) < 11)) { // ground quake
      m.mA = m.splits ? 5.5 : 7;
      telegraph(m.pos.clone(), 7, 1.1, 36 * mul, m, { color: 0xff5a2a, src: SK.quake });
      m.windT = 0; m.cd = Math.max(m.cd, 1.1);
      play('roar', m.pos, 0.6);
    }
  } else if (d.mini === 'matriarch') {
    if (m.mA <= 0 && girls.length) { // a ring of homing curse orbs
      m.mA = 9;
      const from = centerOf(m, new THREE.Vector3()).setY(m.pos.y + 2.4);
      const cfg = { ...SK.hexSeeker, dmg: SK.hexSeeker.dmg * mul };
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        spawnProjAt(m, cfg, from.clone(), tC.set(Math.cos(a), 0.35, Math.sin(a)).normalize().multiplyScalar(cfg.speed));
      }
      ring(m.pos, 0xff6ad0, 0.5, 5, 0.6);
      play('bubble', m.pos, 0.9);
    }
    if (m.mB <= 0 && girls.length) { // cursed ground under every girl nearby
      m.mB = 8;
      for (const o of girls.slice(0, 6)) telegraph(o.pos.clone().addScaledVector(o.vel, 0.4), 3, 1.2, 28 * mul, m, { color: 0xb070ff, src: SK.curse });
      play('alarm', m.pos, 0.5);
    }
  } else if (d.mini === 'wyrm') {
    if (m.mA <= 0) { // calls shade wisps to its side
      m.mA = 11;
      if (crowd()) for (let k = 0; k < 2; k++) { const w = spawnMobAt('wisp', m.pos.clone().add(tv.set(k ? 2 : -2, -3, 0))); w.pos.y = m.pos.y; }
      play('roar', m.pos, 0.5);
    }
    if (m.mB <= 0 && girls.length) { // dives along a line of shadow fire through a girl
      m.mB = 6.5;
      const o = girls.sort((x, y) => x.pos.distanceTo(m.pos) - y.pos.distanceTo(m.pos))[0];
      const dir = tB.set(o.pos.x - m.pos.x, 0, o.pos.z - m.pos.z).normalize();
      for (let k = -1; k <= 2; k++) telegraph(o.pos.clone().addScaledVector(dir, k * 3.2), 2.6, 1.0 + (k + 1) * 0.15, 30 * mul, m, { color: 0xff3a9a, src: SK.dive });
      play('meteor', m.pos, 0.6);
    }
  }
}

/* --- rival magical girls: corrupted mirrors of the heroines, with their full kits --- */
/* --- the five rival magical girls: original villains with their own kits --- */
const RIVAL_DEFS = [
  {
    id: 'thorn', name: 'Noctia Thornveil', title: 'Witch of Thorns', icon: '❦', style: 'witch',
    color: 0x3a8a3a, hair: 0x1a2a1a, outfit: 0x1a1024, accent: 0x9aff4a, hp: 120, speed: 1.0,
    main: { name: 'Thorn Fan', kind: 'proj', fan: 3, fanSpread: 0.13, rate: 0.75, dmg: 12, speed: 52, size: 0.2, knock: 1, life: 1.4, vis: 'shard', color: 0x9aff4a, sfx: 'petal', pref: 16, verb: 'skewered', fx: 'spark' },
    off: { name: 'Bramble Snare', cd: 8 }, def: { name: 'Wither Veil', cd: 12 }, ult: { name: 'Garden of Thorns' },
    passive: { name: 'Bramble Skin', desc: 'melee attackers are pricked for 20% of the damage' },
    quotes: {
      intro: 'Every pretty flower has thorns. Mine have nothing else.',
      kill: ['Wither away~', 'Tangled up and done.', 'You look lovely in brambles.'],
      death: ['My roses... wilting...', 'The thorns... won\'t hold...'],
      ult: 'Bloom, my cursed garden! GARDEN OF THORNS!', transform: 'Thorns, crown me! DARK FORM: BRIAR QUEEN!',
    },
  },
  {
    id: 'vamp', name: 'Lilith Scarlet', title: 'Vampire Princess', icon: '🦇', style: 'vampire',
    color: 0xb0102a, hair: 0x1a0a14, outfit: 0x140810, accent: 0xff2a4a, hp: 115, speed: 1.1,
    main: { name: 'Blood Bats', kind: 'proj', rate: 0.45, dmg: 13, speed: 30, size: 0.3, knock: 1, homing: 1.6, life: 2.6, vis: 'bat', color: 0xff2a4a, sfx: 'flock', pref: 14, verb: 'drained', fx: 'darkPop' },
    off: { name: 'Mist Step', cd: 7 }, def: { name: 'Blood Mist', cd: 11 }, ult: { name: 'Crimson Rain' },
    passive: { name: 'Thirst', desc: 'every hit drinks some of the damage back as health' },
    quotes: {
      intro: 'Such sweet little magical girls... I\'m positively parched~',
      kill: ['Delicious~', 'Mmm. Vintage.', 'Thank you for the meal!'],
      death: ['The sun... it burns...!', 'Not... before dessert...'],
      ult: 'Let it pour! CRIMSON RAIN!', transform: 'The night is mine! DARK FORM: BLOODMOON PRINCESS!',
    },
  },
  {
    id: 'puppet', name: 'Marionette Mirage', title: 'the Puppeteer', icon: '🎎', style: 'puppet',
    color: 0x8a4ac8, hair: 0xf0e8ff, outfit: 0x2a1a3a, accent: 0xff7ae0, hp: 105, speed: 1.0,
    main: { name: 'Silk Needles', kind: 'proj', rate: 0.17, dmg: 8, speed: 85, size: 0.12, knock: 0.5, life: 1.1, vis: 'needle', color: 0xf0d8ff, sfx: 'starShot', pref: 18, verb: 'stitched up', fx: 'spark' },
    off: { name: 'Puppet Strings', cd: 9 }, def: { name: 'Doll Swap', cd: 11 }, ult: { name: 'Dancing Dolls' },
    passive: { name: 'Strings Attached', desc: 'her needles sometimes tangle a target into dancing toward her' },
    quotes: {
      intro: 'Dance for me, little dolls. Dance until your strings snap~',
      kill: ['Snip, snip!', 'Into the toy box you go.', 'What a broken doll.'],
      death: ['My strings... cut...', 'Who\'s... pulling... MY strings...?'],
      ult: 'Curtain up! DANCING DOLLS!', transform: 'The grand finale! DARK FORM: PUPPET MASTER!',
    },
  },
  {
    id: 'fallen', name: 'Seraphine Requiem', title: 'the Fallen Angel', icon: '⛧', style: 'angel',
    color: 0x5a5a7a, hair: 0xe8e8f0, outfit: 0x16161e, accent: 0xb08aff, hp: 125, speed: 1.0,
    main: { name: 'Black Feathers', kind: 'proj', fan: 2, fanSpread: 0.07, rate: 0.4, dmg: 12, speed: 58, size: 0.22, knock: 1, life: 1.5, vis: 'feather', color: 0x2a2a3a, sfx: 'chirp', pref: 16, verb: 'plucked', fx: 'darkPop' },
    off: { name: 'Judgement Dive', cd: 8 }, def: { name: 'Fallen Wings', cd: 12 }, ult: { name: 'Requiem Halo' },
    passive: { name: 'Fallen Grace', desc: 'glides slowly down on black wings' },
    quotes: {
      intro: 'Heaven abandoned me. Now I abandon all of you.',
      kill: ['Fall, as I did.', 'Requiescat~', 'Your wings were never real.'],
      death: ['I see... the light... again...', 'Forgive me...'],
      ult: 'Ring out the end! REQUIEM HALO!', transform: 'Black wings, unfurl! DARK FORM: FALLEN SERAPH!',
    },
  },
  {
    id: 'clock', name: 'Tick-Tock Kurumi', title: 'the Clockwork Doll', icon: '⏱', style: 'clock',
    color: 0xc8a040, hair: 0x3a2a1a, outfit: 0x1e1a14, accent: 0xffd76a, hp: 120, speed: 1.08,
    main: { name: 'Clock Hands', kind: 'proj', rate: 0.44, dmg: 19, speed: 60, size: 0.22, knock: 1.5, life: 1.4, vis: 'hand', color: 0xffd76a, sfx: 'clang', pref: 17, verb: 'clocked', fx: 'spark' },
    off: { name: 'Time Bomb', cd: 8 }, def: { name: 'Overclock', cd: 12 }, ult: { name: 'Time Stop' },
    passive: { name: 'Rewind', desc: 'once per fight, at low health she rewinds her body to 60%' },
    quotes: {
      intro: 'Tick, tock. Your time is up, shrine maiden.',
      kill: ['Time of death: now~', 'Tick... tock... stop.', 'Out of time!'],
      death: ['My gears... grinding... to a...', 'Time... runs out... for me too...?'],
      ult: 'Za... no, ahem. TIME STOP!', transform: 'Wind me up! DARK FORM: GRANDFATHER CLOCK!',
    },
  },
  {
    id: 'eclipse', leader: true, name: 'Morgana Eclipse', title: 'Leader of the Rival Coven', icon: '🌑', style: 'eclipse',
    color: 0x6a2a9a, hair: 0x0e0a14, outfit: 0x120a1a, accent: 0xffa83a, hp: 140, speed: 1.0,
    main: { name: 'Eclipse Orbs', kind: 'proj', rate: 0.5, dmg: 19, speed: 38, size: 0.32, homing: 1.2, splash: 10, radius: 2, knock: 2, life: 2.6, vis: 'eclipse', color: 0xffa83a, sfx: 'starShot', pref: 18, verb: 'eclipsed', fx: 'darkPop' },
    off: { name: 'Corona Brand', cd: 9 }, def: { name: 'Penumbra', cd: 12 }, ult: { name: 'Total Eclipse' },
    passive: { name: 'Coven Leader', desc: '+10% damage; as a boss she rallies every rival and nightmare near her' },
    quotes: {
      intro: 'So. You\'re the ones who keep breaking my little sisters. Let\'s see you break ME.',
      kill: ['Kneel before the coven.', 'The sun sets on you.', 'Darkness is patient. I am not.'],
      death: ['The eclipse... passes...', 'My coven... scatter...'],
      phase2: 'Did you think that was ALL of me? The true eclipse begins NOW!',
      ult: 'Swallow the sun! TOTAL ECLIPSE!', transform: 'Black sun, crown me! ECLIPSE ASCENDANT!',
    },
  },
  {
    id: 'venom', name: 'Hebiko Venomire', title: 'the Poison Witch', icon: '🐍', style: 'venom',
    color: 0x6acc3a, hair: 0x1a3a1a, outfit: 0x1a1a14, accent: 0xb8ff3a, hp: 115, speed: 1.02,
    main: { name: 'Venom Spit', kind: 'proj', rate: 0.4, dmg: 13, speed: 48, size: 0.22, homing: 0.6, knock: 0.5, life: 1.8, vis: 'venom', color: 0xb8ff3a, sfx: 'bubble', pref: 15, verb: 'poisoned', fx: 'spark' },
    off: { name: 'Acid Pool', cd: 8 }, def: { name: 'Shed Skin', cd: 12 }, ult: { name: 'Miasma' },
    passive: { name: 'Toxic', desc: 'her spit poisons: 4 damage every 0.5s for 3s' },
    passive2: { name: 'Cold Blood', desc: 'immune to poison and slows' },
    quotes: {
      intro: 'Such pretty little things. Let\'s see how you look turning green~',
      kill: ['Sssweet dreams.', 'The venom always wins.', 'Shed your skin... oh wait, you can\'t.'],
      death: ['Bitten... by my own...', 'The antidote... where...'],
      ult: 'Breathe deep, darlings! MIASMA!', transform: 'Coil and strike! DARK FORM: GORGON EMPRESS!',
    },
  },
  {
    id: 'mirror', name: 'Narcissa Glass', title: 'the Mirror Witch', icon: '🪞', style: 'mirror',
    color: 0xb8e8ff, hair: 0xe8f4ff, outfit: 0x2a3a5a, accent: 0xff8ae8, hp: 110, speed: 1.04,
    main: { name: 'Glass Shards', kind: 'proj', fan: 3, fanSpread: 0.1, rate: 0.55, dmg: 10, speed: 64, size: 0.18, knock: 0.8, life: 1.3, vis: 'glass', color: 0xd8f4ff, sfx: 'ice', pref: 16, verb: 'shattered', fx: 'spark' },
    off: { name: 'Shatter Prism', cd: 8 }, def: { name: 'Reflection', cd: 12 }, ult: { name: 'Hall of Mirrors' },
    passive: { name: 'Vanity', desc: '+20% damage while above 70% health' },
    passive2: { name: 'Glass Heart', desc: 'takes 10% less damage from projectiles' },
    quotes: {
      intro: 'Mirror, mirror... who\'s the fairest? Not any of YOU.',
      kill: ['Seven years\' bad luck~', 'Cracked under pressure.', 'Look at yourself. Pathetic.'],
      death: ['My reflection... is crying...', 'Shattered... like glass...'],
      ult: 'Gaze into infinity! HALL OF MIRRORS!', transform: 'Reflect my true face! DARK FORM: LOOKING-GLASS QUEEN!',
    },
  },
  {
    id: 'beast', name: 'Ragna Bloodfang', title: 'the Werewolf', icon: '🐺', style: 'wolf',
    color: 0x8a2a2a, hair: 0x4a4a5a, outfit: 0x2a1a1a, accent: 0xff3a3a, hp: 145, speed: 1.14,
    main: { name: 'Rending Claws', kind: 'melee', rate: 0.36, dmg: 21, range: 2.9, arc: 0.3, knock: 2, color: 0xff3a3a, sfx: 'slash', pref: 2.2, verb: 'mauled' },
    off: { name: 'Lunge', cd: 7 }, def: { name: 'Feral Howl', cd: 12 }, ult: { name: 'Blood Moon Frenzy' },
    passive: { name: 'Bloodscent', desc: '+20% damage to enemies below 50% health' },
    passive2: { name: 'Thick Fur', desc: 'takes 10% less damage' },
    quotes: {
      intro: 'I smell fear. And glitter. Mostly fear.',
      kill: ['Torn to ribbons!', 'The hunt is over.', '*howls*'],
      death: ['The moon... sets...', 'A silver... bullet...?'],
      ult: 'AWOOOO! BLOOD MOON FRENZY!', transform: 'The full moon rises! DARK FORM: ALPHA OF THE HUNT!',
    },
  },
  {
    id: 'phone', name: 'Akubi Sumaho', title: 'the Bored Magical Girl', icon: '📱', style: 'phone',
    color: 0xb89aff, hair: 0xd8c8b0, outfit: 0x8a7ab8, accent: 0xff6a9a, hp: 110, speed: 0.98,
    main: { name: 'Notification Spam', kind: 'proj', rate: 0.32, dmg: 11, speed: 52, size: 0.28, homing: 0.9, knock: 0.8, life: 1.8, vis: 'notif', color: 0xff3a5a, sfx: 'pop', pref: 16, verb: 'left on read', fx: 'spark' },
    off: { name: 'Flash Photo', cd: 8 }, def: { name: 'Do Not Disturb', cd: 12 }, ult: { name: 'Gone Viral' },
    passive: { name: 'Can\'t Be Bothered', desc: 'takes 20% less damage from enemies more than 15m away (she isn\'t even looking)' },
    passive2: { name: 'Battery Saver', desc: 'the first time she drops below 25% health each life, she goes Do Not Disturb for 2s' },
    quotes: {
      intro: 'Ugh. Do I HAVE to? ...Fine. Hold on, let me post this first.',
      kill: ['lol. ratio.', 'k.', 'Blocked and reported~', 'That was kinda mid.', '*takes selfie with you* ...okay you can go now.'],
      death: ['Ugh... my battery\'s... dead...', 'Not before... I post this...', 'Whatever... this is so... cringe...'],
      ult: 'Wait wait wait, this is gonna go viral. GONE VIRAL!', transform: 'Ugh, fine. Dark mode ON. DARK FORM: INFLUENCER OF THE ABYSS!',
    },
  },
  {
    id: 'blitz', name: 'Valka Blitzguard', title: 'the Lightning Knight', icon: '🛡', style: 'blitz',
    color: 0xff8a1a, hair: 0x1a1a1a, outfit: 0x2a2a3a, accent: 0xffc83a, hp: 125, speed: 1.3,
    main: { name: 'Blitz Blade', kind: 'melee', rate: 0.4, dmg: 17, range: 2.8, arc: 0.4, knock: 2, color: 0xffc83a, sfx: 'slash', pref: 2.2, verb: 'cut down' },
    off: { name: 'Shield Charge', cd: 6 }, def: { name: 'Shield Wall', cd: 11 }, ult: { name: 'Sonic Blitz' },
    passive: { name: 'Momentum', desc: '+25% damage while moving fast' },
    passive2: { name: 'Bulwark', desc: 'her shield blocks 35% of damage from the front' },
    quotes: {
      intro: 'Blink and you\'ll miss me. Then again, you\'ll be dead either way.',
      kill: ['Too slow!', 'Didn\'t even see me, did you?', 'Shield up, guard down~'],
      death: ['Even I... can\'t outrun... this...', 'My shield... broke...'],
      ult: 'Try to keep up! SONIC BLITZ!', transform: 'Faster than light itself! DARK FORM: THUNDER PALADIN!',
    },
  },
  {
    id: 'paladin', leader: true, name: 'Dame Gloria Ironvow', title: 'the Holy Paladin', icon: '⚜', style: 'paladin',
    color: 0xe8e8f4, hair: 0xffe08a, outfit: 0xffffff, accent: 0xffd76a, hp: 140, speed: 0.95,
    main: { name: 'Radiant Lance', kind: 'melee', rate: 0.9, dmg: 26, range: 4.6, arc: 0.45, knock: 6, color: 0xffd76a, sfx: 'slash', pref: 3.6, verb: 'impaled' },
    off: { name: 'Lance of Heaven', cd: 8 }, def: { name: 'Holy Tornado', cd: 12 }, ult: { name: 'Divine Judgement' },
    passive: { name: 'Blessed Plate', desc: 'takes 20% less damage and can barely be knocked around' },
    passive2: { name: 'Aura of Devotion', desc: 'in Shrine Defense, nightmares and rivals within 12m of her take 15% less damage' },
    quotes: {
      intro: 'In the name of the true light, this false shrine shall fall. Repent, little heretics.',
      kill: ['Judgement is passed.', 'Be cleansed.', 'The light has no mercy for heretics.', 'Go to your rest.'],
      death: ['Was I... the heretic... all along...?', 'The light... forsakes me...'],
      phase2: 'You shattered my helm. Now behold the light I serve! ASCENSION!',
      ult: 'Heaven, pass your sentence! DIVINE JUDGEMENT!', transform: 'Light eternal, crown me! ASCENDED FORM: SERAPH CRUSADER!',
    },
  },
];
const RIVAL_DESC = {
  thorn: ['a fan of three cursed thorns', 'brambles erupt under your target and root them', 'drain everyone nearby and wrap yourself in a withered ward', 'six bramble snares bloom around your prey'],
  vamp: ['homing blood bats that drink life', 'vanish into mist and claw your prey from behind', 'turn to mist: invisible, untouchable and fast for a moment', 'three waves of blood rain on everyone near you'],
  puppet: ['a stream of silk needles', 'yank your prey across the field on puppet strings', 'leave an exploding doll behind and slip away', 'six homing dolls that burst on contact'],
  fallen: ['twin black feathers', 'soar up and crash down on your prey', 'ward yourself and leap skyward in a ring of feathers', 'a black halo rains spears of judgement along a line'],
  clock: ['heavy clock-hand bolts', 'a ticking clock bomb on your target', 'overclock: double attack speed and a burst of speed', 'stop time around you, then fire rings of clock hands'],
  eclipse: ['homing orbs of black-sun fire', 'brand the ground under your target: it erupts in corona fire', 'slip away through the penumbra, wrapped in a dark ward', 'a black sun rises: corona fire strikes the five nearest enemies'],
  venom: ['homing globs of poison spit', 'a pool of acid bubbles up under your target, slowing and melting anyone inside', 'shed your skin: heal, shake off every slow and charm, and slither away fast', 'for 6s a cloud of miasma 9m around you chokes, slows and poisons every enemy'],
  mirror: ['a fan of three glass shards', 'hurl a prism that shatters into a ring of shards on impact', 'for 1.8s every projectile that hits you is reflected back at its shooter', 'trap up to three enemies in halls of mirrors that blast them for 55'],
  paladin: ['heavy, far-reaching lance thrusts', 'lock onto the girl you aim at and dash straight through her with your lance', 'a whirling tornado of holy light marches forward, dragging enemies in, and you gain a ward', 'flash through every enemy in reach one after another, then call down a giant pillar of light that fires rays at everyone nearby'],
  blitz: ['lightning-fast sword strikes behind a shield that blocks hits from the front', 'charge shield-first, bowling over everyone in your path', 'brace your shield: for 2s it blocks 90% of damage from the front', 'blitz between up to six enemies, striking each one'],
  phone: ['a spam of homing notifications', 'snap a flash photo: everyone in front of you takes 22 and is dazzled and slowed', 'Do Not Disturb: nothing can touch you for 1.6s, and you wander off faster', 'for 6s, homing likes rain on every enemy within 25m'],
  beast: ['savage claw swipes', 'pounce on your prey and maul everyone where you land for 35', 'a feral howl: heal, speed up, and slow every enemy within 9m', 'for 7s: +30% damage, +25% speed, and claw hits heal you for a quarter of the damage'],
};
for (const r of RIVAL_DEFS) {
  const [m, o, d, u] = RIVAL_DESC[r.id];
  r.main.desc = m; r.off.desc = o; r.def.desc = d; r.ult.desc = u;
}
const RIVALS = Object.fromEntries(RIVAL_DEFS.map((r) => [r.id, r]));
for (const r of RIVAL_DEFS) CHAR_BY_ID[r.id] = r;
SK.snare = { verb: 'ensnared' };
SK.wither = { verb: 'withered' };
SK.mist = { verb: 'ambushed' };
SK.crimson = { verb: 'drowned in blood' };
SK.strings = { verb: 'strung up' };
SK.dollBoom = { verb: 'popped' };
SK.dive = { verb: 'judged' };
SK.halo = { verb: 'ended' };
SK.timeBomb = { verb: 'detonated' };
SK.doll = { dmg: 22, speed: 16, size: 0.45, life: 6, homing: 2.2, splash: 14, radius: 2.4, knock: 4, vis: 'doll', color: 0xff7ae0, verb: 'played with', fx: 'darkPop' };
SK.timeHand = { dmg: 14, speed: 60, size: 0.22, life: 1.4, vis: 'hand', color: 0xffd76a, verb: 'clocked', fx: 'spark' };
const rivalFoe = (a, r = 40) => { // the girl she's hunting, else the nearest one
  const t = a.ai && a.ai.target && a.ai.target.alive && isEnemy(a, a.ai.target) ? a.ai.target : null;
  if (t && t.pos.distanceTo(a.pos) < r) return t;
  let best = null, bd = r;
  for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < bd) { bd = o.pos.distanceTo(a.pos); best = o; }
  return best;
};
function after(delay, fn) { G.later.push({ t: delay, fn }); }
function snare(a, at, r, dmg, rootT, src = SK.snare) {
  const y = groundAt(at.x, at.z, at.y + 1.5) ?? at.y, c = new THREE.Vector3(at.x, y, at.z);
  const warn = mesh(new THREE.RingGeometry(r - 0.25, r, 32), basic(0x9aff4a, { opacity: 0.6, add: true, side: THREE.DoubleSide }), c.x, c.y + 0.08, c.z);
  warn.rotation.x = -Math.PI / 2;
  temp(warn, 0.7, (m, f) => { m.material.opacity = 0.3 + 0.5 * Math.abs(Math.sin(f * 14)); });
  after(0.7, () => {
    if (!a.alive && !a.rival) return;
    thornBurst(c, r);
    for (const o of G.actors) {
      if (!isEnemy(a, o) || flatDist(o.pos, c) > r + o.hr || Math.abs(o.pos.y - c.y) > 3) continue;
      damage(o, dmg, a, src); root(o, rootT);
    }
    play('crumble', c, 0.6);
  });
}
SKILL_FN.thorn = {
  off(a) { const t = rivalFoe(a); if (t) snare(a, t.pos.clone().addScaledVector(t.vel, 0.4), 3.5, 28, 2); },
  def(a) { // drain everyone nearby and wrap herself in withered vines
    let n = 0;
    for (const o of G.actors) {
      if (!isEnemy(a, o) || o.pos.distanceTo(a.pos) > 10) continue;
      damage(o, 16, a, SK.wither); n++;
      beam(centerOf(o, tA), centerOf(a, tD), 0x9aff4a, 0.05, 0.4);
    }
    giveWard(a, 60 + n * 30, 6);
    ring(a.pos, 0x9aff4a, 0.5, 10, 0.6); playAt('smoke', a);
  },
  ult(a) {
    const t = rivalFoe(a, 60), at = t ? t.pos : a.pos;
    for (let k = 0; k < 6; k++) after(k * 0.25, () => snare(a, at.clone().add(tv.set(rand(-6, 6), 0, rand(-6, 6))), 3, 32, 2.5));
    playAt('roar', a, 0.5);
  },
};
SKILL_FN.vamp = {
  off(a) { // vanish into mist and reappear behind her prey with a claw
    const t = rivalFoe(a, 30);
    if (!t) return;
    burst(centerOf(a, tC), 40, 6, [0xff2a4a, 0x1a0a14], 0.6, 0.12); playAt('blink', a);
    const fx = -Math.sin(t.yaw), fz = -Math.cos(t.yaw);
    const bx = t.pos.x - fx * 1.8, bz = t.pos.z - fz * 1.8, g = groundAt(bx, bz, t.pos.y + 2);
    if (g !== null && g > t.pos.y - 3) a.pos.set(bx, g + 0.05, bz);
    else a.pos.copy(t.pos).add(tv.set(rand(-1, 1), 0.2, rand(-1, 1)));
    a.vel.set(0, 0, 0);
    a.yaw = Math.atan2(-(t.pos.x - a.pos.x), -(t.pos.z - a.pos.z));
    burst(centerOf(a, tC), 40, 6, [0xff2a4a, 0x1a0a14], 0.6, 0.12);
    after(0.25, () => {
      if (!a.alive || !t.alive || t.pos.distanceTo(a.pos) > 4) return;
      damage(t, 32, a, SK.mist, tB.copy(t.pos).sub(a.pos).setY(0).normalize().multiplyScalar(5).setY(3));
      for (let k = 0; k < 3; k++) beam(tA.copy(centerOf(t, tC)).add(tv.set(-0.6, 0.6 - k * 0.3, 0)), tD.copy(centerOf(t, tC)).add(tv.set(0.6, -0.2 - k * 0.3, 0)), 0xff2a4a, 0.05, 0.3);
      playAt('slash', a);
    });
  },
  def(a) { a.st.invis = 1.6; a.st.blinkInv = 0.8; a.st.speed = 2; burst(centerOf(a, tC), 60, 6, [0xff2a4a, 0x3a0a1a, 0x1a0a14], 0.8, 0.12); playAt('smoke', a); },
  ult(a) {
    const girls = G.actors.filter((o) => isEnemy(a, o) && o.pos.distanceTo(a.pos) < 35);
    for (let w = 0; w < 3; w++) after(w * 0.9, () => { for (const o of girls) if (o.alive) telegraph(o.pos.clone().addScaledVector(o.vel, 0.3), 2.6, 1.0, 34, a, { color: 0xff2a4a, src: SK.crimson }); });
    flashLight(centerOf(a, tC), 0xff2a4a, 300, 1); playAt('roar', a, 0.6);
  },
};
SKILL_FN.puppet = {
  off(a) { // yank her prey across the field on glowing strings
    const t = rivalFoe(a, 30);
    if (!t) return;
    const pull = tB.copy(a.pos).sub(t.pos).setY(0);
    const d = pull.length();
    t.vel.copy(pull.normalize().multiplyScalar(Math.min(22, d * 1.6))).setY(6);
    t.grounded = false;
    charm(t, 1.2, a);
    damage(t, 14, a, SK.strings);
    for (let k = 0; k < 4; k++) beam(tA.copy(centerOf(a, tC)).setY(a.pos.y + 2.6), tD.copy(centerOf(t, tC)).add(tv.set((k - 1.5) * 0.2, 0.5, 0)), 0xf0d8ff, 0.02, 0.8);
    playAt('chain', a, 0.7);
  },
  def(a) { // leave an exploding doll behind and slip away
    const at = a.pos.clone();
    const doll = mesh(new THREE.SphereGeometry(0.5, 12, 10), std(0xff7ae0, { e: 0xff7ae0, ei: 0.5 }), at.x, at.y + 0.8, at.z);
    temp(doll, 1, (m, f) => { m.scale.setScalar(1 + Math.sin(f * 30) * 0.15 + f * 0.5); });
    after(1, () => { explode(at.clone().setY(at.y + 0.8), a, 40, 4.5, 9, null, SK.dollBoom); boom(at, 4, 0xff7ae0, 0.35); });
    a.st.blinkInv = 0.6;
    flashStep(a);
  },
  ult(a) {
    const eye = eyeOf(a, new THREE.Vector3());
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      spawnProjAt(a, SK.doll, eye.clone().add(tv.set(Math.cos(ang) * 1.2, 0.5, Math.sin(ang) * 1.2)), new THREE.Vector3(Math.cos(ang) * 10, 6, Math.sin(ang) * 10));
    }
    ring(a.pos, 0xff7ae0, 0.5, 6, 0.6); playAt('concert', a, 0.4);
  },
};
SKILL_FN.fallen = {
  off(a) { // soar up and crash down on her prey
    const t = rivalFoe(a, 28);
    const to = t ? t.pos : a.pos.clone().add(tv.set(-Math.sin(a.yaw) * 8, 0, -Math.cos(a.yaw) * 8));
    const dx = to.x - a.pos.x, dz = to.z - a.pos.z;
    a.vel.set(dx / 1.3, 16, dz / 1.3);
    a.grounded = false; a.padFlight = false;
    a.st.pound = 3; a.poundMin = 0.4; a.poundDmg = 48; a.poundSrc = SK.dive; a.poundCol = 0xb08aff;
    burst(centerOf(a, tC), 30, 6, [0x2a2a3a, 0xb08aff, 0xffffff], 0.6, 0.1);
    playAt('dash', a);
  },
  def(a) { // a burst of feathers and a leap skyward
    giveWard(a, Math.round(maxHp(a) * 0.12), 5);
    a.vel.y = 14; a.grounded = false;
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      spawnProjAt(a, a.char.main, centerOf(a, new THREE.Vector3()), new THREE.Vector3(Math.cos(ang), 0.05, Math.sin(ang)).multiplyScalar(40));
    }
    playAt('flock', a);
  },
  ult(a) { // a black halo rains spears of judgment along a line
    const t = rivalFoe(a, 60);
    const to = t ? t.pos : a.pos.clone().add(tv.set(-Math.sin(a.yaw) * 20, 0, -Math.cos(a.yaw) * 20));
    const dir = tB.copy(to).sub(a.pos).setY(0).normalize().clone();
    for (let k = 1; k <= 7; k++) after(k * 0.12, () => telegraph(a.pos.clone().addScaledVector(dir, k * 4), 2.8, 0.9, 50, a, { color: 0xb08aff, src: SK.halo }));
    const halo = mesh(new THREE.TorusGeometry(2.5, 0.25, 8, 40), basic(0x2a2a3a), a.pos.x, a.pos.y + 6, a.pos.z);
    halo.rotation.x = Math.PI / 2;
    temp(halo, 2, (m, f) => { m.scale.setScalar(1 + f); m.rotation.z = f * 6; m.material.opacity = 1 - f; m.material.transparent = true; });
    playAt('moon', a, 0.8);
  },
};
SKILL_FN.clock = {
  off(a) { // a ticking clock-face that blows after a moment
    const t = rivalFoe(a, 40);
    if (!t) return;
    const at = t.pos.clone();
    telegraph(at, 4, 1.6, 50, a, { color: 0xffd76a, src: SK.timeBomb });
    const face = mesh(new THREE.CircleGeometry(1.2, 24), basic(0xfff4d0, { opacity: 0.8, side: THREE.DoubleSide }), at.x, at.y + 2.2, at.z);
    const hand = mesh(new THREE.BoxGeometry(0.08, 1, 0.02), basic(0x1e1a14), 0, 0.4, 0.01); face.add(hand);
    temp(face, 1.6, (m, f) => { m.lookAt(G.player.pos.x, m.position.y, G.player.pos.z); hand.rotation.z = -f * Math.PI * 2; hand.position.set(Math.sin(f * Math.PI * 2) * 0.4, Math.cos(f * Math.PI * 2) * 0.4, 0.01); });
    playAt('alarm', a, 0.4);
  },
  def(a) { a.st.frenzy = 3; a.st.speed = 3; ring(a.pos, 0xffd76a, 0.5, 4, 0.5); playAt('rewind', a, 0.6); },
  ult(a) { // stop time around her, then fire a ring of clock hands into the frozen girls
    for (const o of G.actors) if (isEnemy(a, o) && o.pos.distanceTo(a.pos) < 13) freeze(o, 1.8);
    ring(a.pos, 0xffd76a, 1, 13, 1); ring(a.pos, 0xffffff, 0.5, 10, 0.8, 0.5);
    flashLight(centerOf(a, tC), 0xffd76a, 400, 0.6);
    for (let w = 0; w < 3; w++) after(0.3 + w * 0.35, () => {
      if (!a.alive) return;
      const eye = eyeOf(a, new THREE.Vector3());
      for (let k = 0; k < 10; k++) { const ang = (k / 10) * Math.PI * 2 + w * 0.3; spawnProjAt(a, SK.timeHand, eye, new THREE.Vector3(Math.cos(ang), -0.04, Math.sin(ang)).multiplyScalar(SK.timeHand.speed)); }
      playAt('clang', a, 0.6);
    });
    playAt('rewind', a);
  },
};
BOT_SKILL.thorn = { off: (b, d) => d < 30, def: (b, d, hurt) => hurt && d < 10, ult: (b, d) => d < 40 };
BOT_SKILL.vamp = { off: (b, d) => d > 5 && d < 28, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.7, ult: (b, d) => d < 35 };
BOT_SKILL.puppet = { off: (b, d) => d > 6 && d < 28, def: (b, d, hurt) => hurt && d < 8, ult: (b, d) => d < 25 };
BOT_SKILL.fallen = { off: (b, d) => d > 5 && d < 26, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.75, ult: (b, d) => d < 40 };
BOT_SKILL.clock = { off: (b, d) => d < 35, def: (b, d) => d < 20, ult: (b, d) => d < 11 };
SK.corona = { verb: 'branded' };
SK.totalEclipse = { verb: 'eclipsed' };
SK.darkAura = { verb: 'smothered in darkness' };
SK.holyAura = { verb: 'burned away by zealous light' };
SK.novaOrb = { dmg: 18, speed: 26, size: 0.4, life: 2.4, vis: 'eclipse', color: 0xffa83a, verb: 'eclipsed', fx: 'darkPop' };
SKILL_FN.eclipse = {
  off(a) {
    const t = rivalFoe(a);
    if (!t) return;
    telegraph(t.pos.clone().addScaledVector(t.vel, 0.3), 4, 1, 45, a, { color: 0xffa83a, src: SK.corona });
    if (a.rival && G.def) for (const o of G.actors) if (o !== a && o.alive && isFoe(o) && o.pos.distanceTo(a.pos) < 18) { o.st.empower = Math.max(o.st.empower, 6); beam(centerOf(a, tA), centerOf(o, tD), 0xffa83a, 0.04, 0.4); }
    playAt('meteor', a, 0.8);
  },
  def(a) {
    const t = rivalFoe(a, 30), f = fwdOf(a);
    let dx = t ? a.pos.x - t.pos.x : -f.x, dz = t ? a.pos.z - t.pos.z : -f.z; const l = Math.hypot(dx, dz) || 1;
    const x = a.pos.x + dx / l * 10, z = a.pos.z + dz / l * 10, g = groundAt(x, z, a.pos.y + 3);
    burst(centerOf(a, tC), 40, 5, [0x120a1a, 0x6a2a9a, 0xffa83a], 0.6, 0.12);
    if (g !== null && !blockedAt(x, z, g + 0.5)) a.pos.set(x, g, z);
    a.vel.set(0, 0, 0);
    giveWard(a, a.rival ? Math.round(a.char.hp * 0.08) : 60, 5);
    a.st.blinkInv = 0.4;
    burst(centerOf(a, tC), 40, 5, [0x120a1a, 0x6a2a9a, 0xffa83a], 0.6, 0.12);
    playAt('blink', a);
  },
  ult(a) {
    const tg = visibleFoes(a, 35).slice(0, 5);
    const sun = new THREE.Group();
    sun.add(mesh(new THREE.SphereGeometry(2, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    sun.add(mesh(new THREE.TorusGeometry(2.3, 0.3, 8, 40), basic(0xffa83a, { opacity: 0.9, add: true })));
    const halo = mesh(GEO.sphere, basic(0xff6a1a, { opacity: 0.25, add: true })); halo.scale.setScalar(3.4); sun.add(halo);
    sun.position.copy(a.pos).setY(a.pos.y + 12);
    temp(sun, 2.2, (m, f) => { m.scale.setScalar(Math.min(1, f * 4) * (1 - Math.max(0, f - 0.85) * 6)); m.children[1].lookAt(camera.position); });
    for (const o of tg) { telegraph(o.pos.clone(), 3.2, 1.3, 60, a, { color: 0xffa83a, src: SK.totalEclipse }); beam(sun.position, centerOf(o, tD), 0xffa83a, 0.06, 1.3); }
    playAt('roar', a, 0.7);
  },
};
BOT_SKILL.eclipse = { off: (b, d) => d < 35, def: (b, d, hurt) => hurt && d < 10, ult: (b, d) => d < 35 };
/* ---------------- the fifth wave of girls: Iwa, Shiori, Ruri, Iyashi, Ryuko; and rivals Hebiko, Narcissa, Ragna ---------------- */
SK.spike = { verb: 'impaled' };
SK.quake = { verb: 'quaked' };
SK.crane = { dmg: 14, speed: 28, size: 0.35, life: 3.5, homing: 2.4, vis: 'crane', color: 0xff8a8a, verb: 'pecked to pieces', fx: 'spark' };
SK.bleed = { verb: 'bled out' };
SK.well = { verb: 'crushed in a gravity well' };
SK.crush = { verb: 'flattened' };
SK.vial = { dmg: 8, splash: 26, radius: 4, knock: 2, speed: 30, size: 0.25, grav: 0.6, lift: 0.22, life: 2.5, vis: 'vial', color: 0x9affc8, verb: 'dosed', fx: 'acid', vial: true };
SK.clinic = { verb: 'treated' };
SK.wingRush = { verb: 'rammed' };
SK.dragonRoar = { verb: 'incinerated' };
SK.poison = { verb: 'poisoned' };
SK.venomPool = { verb: 'dissolved' };
SK.miasma = { verb: 'choked' };
SK.prismShot = { dmg: 18, speed: 40, size: 0.35, life: 1.5, vis: 'mirror', color: 0xd8f4ff, verb: 'shattered', fx: 'spark', shatter: true };
SK.glassShard = { dmg: 9, speed: 46, size: 0.16, life: 0.7, vis: 'glass', color: 0xd8f4ff, verb: 'shattered', fx: 'spark' };
SK.reflect = { verb: 'reflected back at' };
SK.mirrorHall = { verb: 'lost in the mirrors' };
SK.lunge = { verb: 'pounced on' };
const lineFoes = (a, from, dir, len, w) => G.actors.filter((o) => { // enemies within w of a flat line segment
  if (!isEnemy(a, o) || o.tower && !G.def) return false;
  const dx = o.pos.x - from.x, dz = o.pos.z - from.z, t = Math.max(0, Math.min(len, dx * dir.x + dz * dir.z));
  return Math.hypot(dx - dir.x * t, dz - dir.z * t) < w + o.hr && Math.abs(o.pos.y - from.y) < 3;
});
function poison(t, by, dur = 3, dmg = 3) {
  if (!t.alive || t.tower || (t.char && (t.char.id === 'venom'))) return;
  t.st.poison = Math.max(t.st.poison, dur); t.poisonBy = by; t.poisonDmg = dmg;
  if (t.poisonTick == null || t.poisonTick <= 0) t.poisonTick = 0.5;
}
function poisonTick(a, dt) {
  if ((a.poisonTick -= dt) > 0) return;
  a.poisonTick = 0.5;
  const by = a.poisonBy;
  damage(a, a.poisonDmg || 3, by && by !== a && by.alive ? by : null, by && by.char && by.char.id === 'paper' ? SK.bleed : SK.poison);
  if (Math.random() < 0.7) spawnPart(centerOf(a, tC).add(bv.set(rand(-0.3, 0.3), rand(-0.3, 0.5), rand(-0.3, 0.3))), bv.set(0, 1.2, 0), 0.5, 0.09, by && by.char && by.char.id === 'paper' ? 0xff3a4a : 0xb8ff3a);
}
const healAllies = (a, at, r, n) => { // only teammates in Shrine Defense; in deathmatch there are none
  if (!G.def) return;
  for (const o of G.actors) if (o !== a && o.alive && !o.tower && !isFoe(o) && !isFoe(a) && o.pos.distanceTo(at) < r) { healActor(o, n); if (Math.random() < 0.5) burst(centerOf(o, tC), 6, 2, [0xff8ac8, 0xffffff], 0.4, 0.08); }
};
SKILL_FN.terra = {
  off(a) {
    const f = fwdOf(a), from = a.pos.clone(), hit = new Set(), id = G.matchId;
    for (let k = 1; k <= 6; k++) after(k * 0.07, () => {
      if (G.matchId !== id) return;
      const x = from.x + f.x * k * 2.2, z = from.z + f.z * k * 2.2, y = groundAt(x, z, from.y + 2);
      if (y === null) return;
      const sp = mesh(new THREE.ConeGeometry(0.7, 2.4, 6), std(0x8a6a4a, { r: 0.9, e: 0x3a2a1a, ei: 0.2 }), x, y - 1.2, z);
      sp.rotation.set(rand(-0.2, 0.2), rand(0, 3), rand(-0.2, 0.2));
      temp(sp, 1.2, (m, t) => { m.position.y = y - 1.2 + Math.min(1, t * 8) * 2.1 - Math.max(0, t - 0.7) * 5; });
      burst(tC.set(x, y + 0.3, z), 10, 5, [0xb08a5a, 0x6a4a2a], 0.5, 0.12, 0.6);
      for (const o of G.actors) if (isEnemy(a, o) && !hit.has(o) && flatDist(o.pos, tC) < 1.7 + o.hr && Math.abs(o.pos.y - y) < 2.5) { hit.add(o); damage(o, 32, a, SK.spike, tB.set(f.x * 2, 9, f.z * 2)); o.grounded = false; }
      if (k % 2) play('crumble', tC, 0.6);
    });
  },
  def(a) { a.st.iron = 3; giveWard(a, 30, 3); burst(centerOf(a, tC), 30, 4, [0x8a6a4a, 0xb08a5a, 0xffd27a], 0.5, 0.12); ring(a.pos, 0xb08a5a, 0.4, 2.5, 0.5); playAt('crumble', a, 1.2); },
  ult(a) {
    const id = G.matchId;
    for (let w = 0; w < 3; w++) after(w * 0.6, () => {
      if (G.matchId !== id || !a.alive) return;
      ring(a.pos, 0xb08a5a, 0.6, 14, 0.7); ring(a.pos, 0xffd27a, 0.4, 10, 0.5, 0.3);
      for (let k = 0; k < 30; k++) { const ang = rand(0, Math.PI * 2), r = rand(1, 14); spawnPart(tC.set(a.pos.x + Math.cos(ang) * r, a.pos.y + 0.2, a.pos.z + Math.sin(ang) * r), bv.set(0, rand(3, 7), 0), 0.6, 0.15, pick([0x8a6a4a, 0xb08a5a, 0x6a4a2a])); }
      for (const o of G.actors) if (isEnemy(a, o) && flatDist(o.pos, a.pos) < 14 + o.hr && Math.abs(o.pos.y - a.pos.y) < 4) { damage(o, 28, a, SK.quake, tB.set(rand(-2, 2), 7, rand(-2, 2))); o.grounded = false; o.st.slow = Math.max(o.st.slow, 1.5); }
      play('bigBoom', a.pos, 0.6);
    });
  },
};
SKILL_FN.paper = {
  off(a) {
    const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
    for (let k = 0; k < 6; k++) spawnProjAt(a, SK.crane, eye.clone().addScaledVector(fwd, 0.6), fwd.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, (k - 2.5) * 0.22).setY(fwd.y + 0.3).normalize().multiplyScalar(SK.crane.speed));
    playAt('flock', a, 1.4);
  },
  def(a) {
    const doll = new THREE.Group();
    doll.add(mesh(new THREE.ConeGeometry(0.4, 1.3, 4), std(0xfff4f0, { r: 0.9 }), 0, 0.65, 0));
    doll.add(mesh(new THREE.SphereGeometry(0.22, 6, 4), std(0xfff4f0, { r: 0.9 }), 0, 1.5, 0));
    doll.position.copy(a.pos);
    temp(doll, 2, (m, f) => { m.rotation.y = f * 4; if (f > 0.85) m.scale.setScalar((1 - f) * 6.6); });
    burst(centerOf(a, tC), 30, 4, [0xfff4f0, 0xff8a8a, 0xffffff], 0.6, 0.1);
    a.st.invis = 2; a.st.speed = 2.5; a.st.blinkInv = 0.3;
    playAt('wind', a, 1.2);
  },
  ult(a) { a.st.cranes = 6; a.craneT = 0; playAt('flock', a, 1.5); ring(a.pos, 0xff8a8a, 1, 12, 0.8); },
};
SKILL_FN.gravity = {
  off(a) {
    const at = aimPoint(a, 40).add(tv.set(0, 1.2, 0)), id = G.matchId;
    const g = new THREE.Group();
    g.add(mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const disk = mesh(new THREE.TorusGeometry(1.5, 0.15, 6, 32), basic(0xa89aff, { opacity: 0.8, add: true })); disk.rotation.x = 1.2; g.add(disk);
    g.position.copy(at);
    temp(g, 1.5, (m, f) => {
      disk.rotation.z += 0.2; m.scale.setScalar(1 + Math.sin(f * 30) * 0.06);
      if (G.matchId !== id) return;
      for (const o of G.actors) {
        if (!isEnemy(a, o) || !knockMul(o)) continue;
        const d = centerOf(o, tC).sub(at), l = d.length();
        if (l > 7 || l < 0.6) continue;
        o.vel.addScaledVector(d.normalize(), -30 * (1 / 60) * knockMul(o));
      }
      if (Math.random() < 0.6) { const ang = rand(0, 6.3), r = rand(2, 6); const p = tC.set(at.x + Math.cos(ang) * r, at.y + rand(-1, 1), at.z + Math.sin(ang) * r); spawnPart(p, tD.copy(at).sub(p).multiplyScalar(1.8), 0.5, 0.08, pick([0xa89aff, 0xffffff])); }
    });
    after(1.5, () => {
      if (G.matchId !== id) return;
      explode(at, a, 40, 5, 6, a, SK.well);
      boom(at, 5, 0xa89aff, 0.4); burst(at, 40, 8, [0xa89aff, 0x2a2a6a, 0xffffff], 0.6, 0.1);
      play('boom', at, 0.7);
    });
    playAt('vortex', a, 0.9);
  },
  def(a) {
    a.vel.y = 11; a.grounded = false; a.padFlight = false;
    a.floatT = G.time + 3; a.st.speed = 3;
    ring(a.pos, 0xa89aff, 0.4, 3, 0.5); burst(centerOf(a, tC), 20, 3, [0xa89aff, 0xffffff], 0.5, 0.08);
    playAt('jump', a, 1.2);
  },
  ult(a) {
    ring(a.pos, 0xa89aff, 1, 18, 0.9); ring(a.pos, 0x2a2a6a, 0.6, 14, 0.7, 0.3);
    for (const o of G.actors) {
      if (!isEnemy(a, o) || o.pos.distanceTo(a.pos) > 18 + o.hr) continue;
      damage(o, 50, a, SK.crush, tB.set(0, -25, 0));
      root(o, 1.5); o.st.slow = Math.max(o.st.slow, 2.5);
      const c = o.pos.clone(); boom(c.setY(c.y + 0.3), 2, 0xa89aff, 0.3);
      burst(c, 16, 6, [0xa89aff, 0x2a2a6a], 0.4, 0.1);
    }
    playAt('bigBoom', a, 0.8);
  },
};
SKILL_FN.nurse = {
  off(a) { shoot(a, SK.vial); playAt('bubble', a, 1.1); },
  def(a) {
    healActor(a, a.rival ? maxHp(a) * 0.06 : 35);
    const S = a.st; S.burn = 0; S.slow = 0; S.poison = 0; S.chill = 0; S.sticky = 0; S.speed = 3;
    burst(centerOf(a, tC), 20, 3, [0xff8ac8, 0xffffff, 0xff3a6a], 0.5, 0.08);
    playAt('heal', a, 1.1);
  },
  ult(a) {
    a.st.clinic = 6; a.clinicT = 0;
    const g = new THREE.Group();
    const r1 = mesh(new THREE.RingGeometry(9.6, 10, 48), basic(0xff8ac8, { opacity: 0.7, add: true, side: THREE.DoubleSide })); r1.rotation.x = -Math.PI / 2; g.add(r1);
    for (const [w, h] of [[1.6, 0.5], [0.5, 1.6]]) { const c = mesh(new THREE.PlaneGeometry(w * 2, h * 2), basic(0xff3a6a, { opacity: 0.45, add: true, side: THREE.DoubleSide })); c.rotation.x = -Math.PI / 2; c.position.y = 0.02; g.add(c); }
    g.position.copy(a.pos).setY(a.pos.y + 0.08);
    const id = G.matchId;
    temp(g, 6, (m, f) => { if (G.matchId === id && a.alive) m.position.set(a.pos.x, a.pos.y + 0.08, a.pos.z); m.rotation.y += 0.01; m.children[0].material.opacity = 0.7 * (1 - f * 0.5); });
    playAt('heal', a, 1.5);
  },
};
SKILL_FN.dragon = {
  off(a) {
    const f = fwdOf(a), from = a.pos.clone();
    a.vel.set(f.x * 24, 3, f.z * 24); a.grounded = false; a.padFlight = false;
    for (const o of lineFoes(a, from, f, 9, 2)) damage(o, 30, a, SK.wingRush, tB.set(-f.z * 6, 4, f.x * 6).multiplyScalar(Math.random() < 0.5 ? 1 : -1));
    for (let k = 0; k < 16; k++) spawnPart(tC.set(from.x + f.x * k * 0.6, from.y + rand(0.5, 1.8), from.z + f.z * k * 0.6), bv.set(rand(-1, 1), 1, rand(-1, 1)), 0.5, 0.15, pick([0xff6a2a, 0xffc83a, 0xc8202a]));
    a.st.blinkInv = 0.25;
    playAt('dash', a, 1.2); playAt('flame', a, 0.8);
  },
  def(a) { giveWard(a, a.rival ? Math.round(maxHp(a) * 0.06) : 50, 4); a.st.scales = 4; a.st.burn = 0; a.st.slow = 0; ring(a.pos, 0xffc83a, 0.4, 2.2, 0.5); burst(centerOf(a, tC), 24, 3, [0xffc83a, 0xff4a3a], 0.5, 0.1); playAt('clang', a, 1); },
  ult(a) {
    const f = fwdOf(a), from = a.pos.clone();
    const drg = new THREE.Group();
    const body = mesh(GEO.sphere, basic(0xff4a3a, { opacity: 0.55, add: true })); body.scale.set(1.4, 1.2, 5); drg.add(body);
    const head = mesh(new THREE.ConeGeometry(1, 2.6, 6), basic(0xffc83a, { opacity: 0.6, add: true }), 0, 0.3, -5.8); head.rotation.x = -Math.PI / 2; drg.add(head);
    for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(7, 3), basic(0xff6a2a, { opacity: 0.4, add: true, side: THREE.DoubleSide }), sx * 4, 0.6, 0); w.rotation.x = -Math.PI / 2; w.rotation.z = sx * 0.25; drg.add(w); }
    drg.rotation.y = a.yaw;
    temp(drg, 1.6, (m, t) => { m.position.set(from.x + f.x * (t * 50 - 12), from.y + 8 - Math.sin(t * Math.PI) * 4, from.z + f.z * (t * 50 - 12)); m.children[2].rotation.z = Math.sin(t * 20) * 0.5; m.children[3].rotation.z = -Math.sin(t * 20) * 0.5; });
    for (let k = 0; k < 7; k++) telegraph(from.clone().addScaledVector(f, 4 + k * 4.5), 3, 0.5 + k * 0.12, 55, a, { color: 0xff6a2a, src: SK.dragonRoar, onHit: (o) => applyBurn(o, a, 3) });
    playAt('roar', a, 1.1); playAt('flame', a, 1.2);
  },
};
SKILL_FN.venom = {
  off(a) { const t = a.isPlayer ? aimedFoe(a, 40) : rivalFoe(a, 40); const at = t ? t.pos.clone().addScaledVector(t.vel, 0.4) : aimPoint(a, 30); acidPuddle(at, a); playAt('bubble', a, 1.2); },
  def(a) {
    healActor(a, a.rival ? maxHp(a) * 0.05 : 25);
    const S = a.st; S.burn = 0; S.slow = 0; S.chill = 0; S.sticky = 0; S.charm = 0; S.speed = 3; S.blinkInv = 0.3;
    const skin = mesh(new THREE.CylinderGeometry(0.4, 0.3, 1.6, 8, 1, true), basic(0x6acc3a, { opacity: 0.4, side: THREE.DoubleSide }), a.pos.x, a.pos.y + 0.8, a.pos.z);
    temp(skin, 1.5, (m, f) => { m.material.opacity = 0.4 * (1 - f); });
    playAt('blink', a);
  },
  ult(a) { a.st.miasma = 6; a.miasmaT = 0; ring(a.pos, 0xb8ff3a, 1, 9, 0.8); playAt('vortex', a, 1); },
};
SKILL_FN.mirror = {
  off(a) { shoot(a, SK.prismShot); playAt('ice', a, 1.2); },
  def(a) { a.st.reflect = 1.8; for (let k = 0; k < 3; k++) ring(a.pos, k % 2 ? 0xff8ae8 : 0xd8f4ff, 0.3, 1.4 + k * 0.3, 0.5, k * 0.15); playAt('prism', a, 1.2); },
  ult(a) {
    const tg = a.isPlayer ? visibleFoes(a, 35).slice(0, 3) : [rivalFoe(a, 35), ...visibleFoes(a, 35)].filter((o, i, A) => o && A.indexOf(o) === i).slice(0, 3);
    for (const o of tg) {
      const c = o.pos.clone();
      for (let k = 0; k < 6; k++) {
        const ang = k / 6 * Math.PI * 2, mm = mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: 1, roughness: 0.05, emissive: 0x6a8aff, emissiveIntensity: 0.3, side: THREE.DoubleSide }), c.x + Math.cos(ang) * 4.5, c.y + 1.2, c.z + Math.sin(ang) * 4.5);
        mm.lookAt(c.x, c.y + 1.2, c.z);
        temp(mm, 1.3, (m, f) => { if (f > 0.8) { m.scale.setScalar((1 - f) * 5); } });
        after(1.1, () => beam(mm.position.clone(), tC.set(c.x, c.y + 1, c.z), 0xd8f4ff, 0.08, 0.3));
      }
      telegraph(c, 4, 1.1, 55, a, { color: 0xd8f4ff, src: SK.mirrorHall });
    }
    playAt('prism', a, 1.5);
  },
};
SKILL_FN.beast = {
  off(a) {
    const t = a.isPlayer ? aimedFoe(a, 18) : rivalFoe(a, 18), f = fwdOf(a);
    let dx = f.x * 10, dz = f.z * 10;
    if (t) { dx = t.pos.x - a.pos.x; dz = t.pos.z - a.pos.z; a.yaw = faceYaw(dx, dz); }
    const l = Math.hypot(dx, dz) || 1, sp = Math.min(22, l * 2.2);
    a.vel.set(dx / l * sp, 8, dz / l * sp); a.grounded = false; a.padFlight = false;
    const id = G.matchId;
    after(0.45, () => {
      if (G.matchId !== id || !a.alive) return;
      for (const o of G.actors) if (isEnemy(a, o) && o.pos.distanceTo(a.pos) < 3.2 + o.hr) damage(o, 35, a, SK.lunge, tB.copy(o.pos).sub(a.pos).setY(0).normalize().multiplyScalar(6).setY(3));
      ring(a.pos, 0xff3a3a, 0.4, 3.2, 0.4); burst(centerOf(a, tC), 20, 5, [0xff3a3a, 0x4a4a5a], 0.4, 0.1);
      playAt('slash', a, 1.3);
    });
    playAt('roar', a, 0.6);
  },
  def(a) {
    healActor(a, a.rival ? maxHp(a) * 0.05 : 25);
    a.st.speed = 3;
    for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 9) o.st.slow = Math.max(o.st.slow, 2);
    ring(a.pos, 0xff3a3a, 0.6, 9, 0.7); ring(a.pos, 0xffffff, 0.3, 6, 0.5, 0.3);
    playAt('roar', a, 1.2);
  },
  ult(a) { a.st.feral = 7; ring(a.pos, 0xff3a3a, 1, 6, 0.8); flashLight(centerOf(a, tC), 0xff3a3a, 300, 0.5); playAt('roar', a, 1.5); },
};
Object.assign(BOT_SKILL, {
  terra: { off: (b, d) => d < 13, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.6, ult: (b, d) => d < 13 },
  paper: { off: (b, d) => d < 35, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.5, ult: (b, d) => d < 28 },
  gravity: { off: (b, d) => d < 30, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.55, ult: (b, d) => d < 16 },
  nurse: { off: (b, d) => d < 26, def: (b, d, hurt) => b.health < maxHp(b) * 0.55, ult: (b, d, hurt) => d < 20 && (hurt || b.health < maxHp(b) * 0.7) },
  dragon: { off: (b, d) => d > 3 && d < 10, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.6, ult: (b, d) => d < 30 },
  venom: { off: (b, d) => d < 32, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.7, ult: (b, d) => d < 9 },
  mirror: { off: (b, d) => d < 30, def: (b, d, hurt) => hurt && d > 6, ult: (b, d) => d < 35 },
  beast: { off: (b, d) => d > 4 && d < 18, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.6, ult: (b, d) => d < 10 },
});
function newGirlTick2(a, dt) {
  const S = a.st, id = a.char.id;
  if (!a.alive) return;
  if (id === 'paper' && S.cranes > 0 && (a.craneT -= dt) <= 0) {
    a.craneT = 0.25;
    const near = G.actors.filter((o) => isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 30);
    if (near.length) { const o = pick(near), from = o.pos.clone().add(tv.set(rand(-4, 4), 10, rand(-4, 4))); spawnProjAt(a, SK.crane, from, centerOf(o, tC).sub(from).normalize().multiplyScalar(SK.crane.speed)); }
  }
  if (id === 'gravity' && a.floatT > G.time && a.vel.y < -1.5) a.vel.y = -1.5;
  if (id === 'nurse') {
    if (S.clinic > 0 && (a.clinicT -= dt) <= 0) {
      a.clinicT = 0.5;
      healActor(a, 6); healAllies(a, a.pos, 10, 6);
      for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 10) damage(o, 4, a, SK.clinic);
      if (Math.random() < 0.8) spawnPart(tC.set(a.pos.x + rand(-8, 8), a.pos.y + 0.3, a.pos.z + rand(-8, 8)), bv.set(0, 2, 0), 0.8, 0.12, pick([0xff8ac8, 0xffffff]));
    }
    if (a.health < maxHp(a) * 0.35 && G.time > (a.secondT || 0)) { a.secondT = G.time + 25; healActor(a, a.rival ? maxHp(a) * 0.1 : 35); ring(a.pos, 0xff8ac8, 0.4, 2, 0.5); if (a.isPlayer) centerMsg('✚ Second Opinion! ✚', 0.9); }
  }
  if (id === 'phone') phoneTick(a, dt);
  if (id === 'dragon' && S.scales > 0) { S.burn = 0; S.slow = 0; }
  if (id === 'venom') {
    S.poison = 0; S.slow = 0;
    if (S.miasma > 0) {
      if (Math.random() < dt * 40) { const ang = rand(0, 6.3), r = rand(1, 9); spawnPart(tC.set(a.pos.x + Math.cos(ang) * r, a.pos.y + rand(0.2, 2), a.pos.z + Math.sin(ang) * r), bv.set(0, 0.6, 0), 1, 0.3, pick([0x6acc3a, 0x3a6a1a, 0xb8ff3a])); }
      if ((a.miasmaT -= dt) <= 0) {
        a.miasmaT = 0.5;
        for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 9 + o.hr) { damage(o, 6, a, SK.miasma); o.st.slow = Math.max(o.st.slow, 0.8); poison(o, a, 2); }
      }
    }
  }
  if (id === 'beast' && S.feral > 0 && Math.random() < dt * 20) spawnPart(centerOf(a, tC).add(bv.set(rand(-0.4, 0.4), rand(-0.5, 0.6), rand(-0.4, 0.4))), bv.set(0, 1, 0), 0.4, 0.1, pick([0xff3a3a, 0x8a2a2a]));
  if (id === 'mirror' && S.reflect > 0 && Math.random() < dt * 20) spawnPart(centerOf(a, tC).add(bv.set(rand(-0.6, 0.6), rand(-0.6, 0.8), rand(-0.6, 0.6))), bv.set(0, 0.4, 0), 0.3, 0.1, pick([0xd8f4ff, 0xff8ae8, 0xffffff]));
}
function passiveOut3(A, t, amt, src) {
  const id = A.char.id, S = A.st, main = src === A.char.main;
  if (id === 'terra' && main && (A.rockN = (A.rockN || 0) + 1) % 4 === 0) { amt *= 2; burst(centerOf(t, tC), 16, 5, [0x8a6a4a, 0xffd27a], 0.5, 0.12); }
  else if (id === 'gravity' && (t.st.slow > 0 || t.st.sticky > 0)) amt *= 1.2;
  else if (id === 'dragon') amt *= (A.health < maxHp(A) * 0.5 ? 1.2 : 1) * (1 + 0.02 * (A.hoard || 0));
  else if (id === 'mirror' && A.health > maxHp(A) * 0.7) amt *= 1.2;
  else if (id === 'beast') amt *= (t.health < maxHp(t) * 0.5 ? 1.2 : 1) * (S.feral > 0 ? 1.3 : 1);
  return amt;
}
function passiveIn3(t, attacker, amt, src) {
  const id = t.char.id, S = t.st, proj = src && src.speed;
  if (id === 'phone' && attacker && attacker.pos && attacker.pos.distanceTo(t.pos) > 15) amt *= 0.8;
  if (id === 'terra' && t.grounded) amt *= 0.88;
  else if (id === 'paper' && !proj && Math.random() < 0.12) { burst(centerOf(t, tC), 10, 4, [0xfff4f0, 0xff8a8a], 0.3, 0.06); return 0; }
  else if (id === 'gravity' && proj && G.time > (t.debrisT || 0)) { t.debrisT = G.time + 6; burst(centerOf(t, tC), 14, 4, [0x8a6a4a, 0xa89aff], 0.4, 0.1); play('crumble', t.pos, 0.4); return 0; }
  else if (id === 'mirror') {
    if (S.reflect > 0 && proj && attacker && attacker.alive && attacker !== t && !attacker.tower) { damage(attacker, amt * 0.6, t, SK.reflect); beam(centerOf(t, tC), centerOf(attacker, tD), 0xd8f4ff, 0.04, 0.2); return 0; }
    if (proj) amt *= 0.9;
  } else if (id === 'beast') amt *= 0.9;
  return amt;
}
function passiveAfter3(A, t, dealt, src) {
  const id = A.char.id, main = src === A.char.main;
  if (id === 'paper' && main) poison(t, A, 1.5, 3);
  else if (id === 'venom' && main) poison(t, A, 3, 4);
  else if (id === 'gravity' && main) t.st.slow = Math.max(t.st.slow, 1);
  else if (id === 'nurse' && main) healActor(A, 2);
  else if (id === 'beast' && A.st.feral > 0 && main) healActor(A, dealt * 0.25);
}
/* --- Akubi Sumaho: the bored magical girl, whose phone is her wand --- */
SK.flashPhoto = { verb: 'photobombed' };
SK.like = { dmg: 9, speed: 30, size: 0.3, life: 3, homing: 3, vis: 'like', color: 0xff6a9a, verb: 'liked to death', fx: 'spark' };
const BORED_LINES = ['Is this almost over?', 'Hold on, my stream is lagging.', 'Can we, like, take a break?', 'Ugh, no signal out here.', 'Brb. Actually, no, I\'m still here. Unfortunately.', 'Who even fights at a shrine anymore?', 'My battery\'s at 4%, can you all hurry up and lose?', 'This would be so much better with a filter.'];
SKILL_FN.phone = {
  off(a) { // snap a flash photo: everyone in front of her is dazzled and slowed
    const f = dirFrom(a.yaw, 0, new THREE.Vector3()), eye = eyeOf(a, new THREE.Vector3());
    for (const o of G.actors) {
      if (!isEnemy(a, o) || o.tower) continue;
      const d = tC.copy(o.pos).sub(a.pos).setY(0), l = d.length();
      if (l > 18 || l < 0.01 || d.divideScalar(l).dot(f) < 0.6) continue;
      damage(o, 22, a, SK.flashPhoto);
      o.st.slow = Math.max(o.st.slow, 2.5);
      if (o.isPlayer) { const fl = $('flash'); fl.style.transition = 'none'; fl.style.background = '#ffffff'; fl.style.opacity = 0.95; requestAnimationFrame(() => { fl.style.transition = 'opacity 0.9s'; fl.style.opacity = 0; }); }
    }
    flashLight(eye.addScaledVector(f, 1), 0xffffff, 600, 0.25);
    burst(eyeOf(a, tC).addScaledVector(f, 1), 20, 6, [0xffffff, 0xfff4d0], 0.25, 0.1);
    playAt('pop', a, 1.2); playAt('zap', a, 0.5);
  },
  def(a) { dnd(a, 1.6); playAt('deny', a, 0.8); },
  ult(a) { a.st.viral = 6; a.viralT = 0; ring(a.pos, 0xff6a9a, 1, 25, 0.9); playAt('chirp', a, 1.5); },
};
function dnd(a, t) { // Do Not Disturb: nothing gets through for a moment
  a.st.blinkInv = Math.max(a.st.blinkInv, t); a.st.speed = Math.max(a.st.speed, t + 1);
  const moon = mesh(GEO.star, glow(0xb89aff, 2.2), 0, 0, 0); moon.scale.setScalar(0.25);
  const id = G.matchId;
  temp(moon, t, (m) => { if (G.matchId === id && a.alive) m.position.set(a.pos.x, a.pos.y + a.hh + 0.6, a.pos.z); m.rotation.y += 0.1; });
  ring(a.pos, 0xb89aff, 0.4, 2.4, 0.5);
}
BOT_SKILL.phone = { off: (b, d) => d < 16, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.5, ult: (b, d) => d < 25 };
function phoneTick(a, dt) {
  const S = a.st;
  if (S.viral > 0 && (a.viralT -= dt) <= 0) {
    a.viralT = 0.3;
    const near = G.actors.filter((o) => isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 25);
    if (near.length) { const o = pick(near), from = a.pos.clone().add(tv.set(rand(-3, 3), rand(4, 7), rand(-3, 3))); spawnProjAt(a, SK.like, from, centerOf(o, tC).sub(from).normalize().multiplyScalar(SK.like.speed)); }
  }
  if (a.health < maxHp(a) * 0.25 && !a.batterySaved) { a.batterySaved = true; dnd(a, 2); if (a.isPlayer) centerMsg('🔋 Battery Saver 🔋', 0.9); }
  if (!a.isPlayer && G.time > (a.boredT ??= G.time + rand(12, 25))) { // she can't help complaining
    a.boredT = G.time + rand(25, 45);
    if (a.pos.distanceTo(G.player.pos) < 45) chatLine(`<b style="color:${hex(a.color)}">${a.char.icon} ${a.name}:</b> <i>"${pick(BORED_LINES)}"</i>`);
  }
}
/* ---------------- the sixth wave of girls: Fubuki, Kohaku, Iro, Rika, Mitsuki, Reina, Hoshimi; and the rival Valka ---------------- */
SK.whiteout = { verb: 'lost in the whiteout' };
SK.greatBlizzard = { verb: 'frozen stiff' };
SK.prison = { verb: 'shattered' };
SK.gemBolt = { dmg: 12, speed: 60, size: 0.18, life: 1.2, vis: 'gem', color: 0x5affe0, verb: 'cut', fx: 'spark' };
SK.paintBucket = { dmg: 10, splash: 30, radius: 3.5, knock: 3, speed: 30, size: 0.4, grav: 0.6, lift: 0.18, life: 2.5, vis: 'bucket', color: 0x3a8aff, verb: 'drenched in paint', fx: 'paint', paintPool: 3.5 };
SK.masterpiece = { verb: 'painted into a masterpiece' };
SK.flask = { dmg: 10, speed: 32, size: 0.3, grav: 0.6, lift: 0.2, life: 2.5, vis: 'flask', color: 0x5aff8a, verb: 'experimented on', fx: 'none', experiment: true };
SK.experiment = { verb: 'experimented on' };
SK.chainReaction = { verb: 'blown to atoms' };
SK.javelin = { dmg: 45, speed: 70, size: 0.4, pierce: true, knock: 5, life: 1.2, vis: 'javelin', color: 0x9ad0ff, verb: 'speared', fx: 'spark' };
SK.spearRain = { verb: 'pinned by a hundred spears' };
SK.fleche = { verb: 'lunged through' };
SK.riposte = { verb: 'riposted' };
SK.shootingStar = { verb: 'struck by a falling star' };
SK.constellation = { verb: 'drawn into the stars' };
SK.shieldCharge = { verb: 'run over' };
SK.sonicBlitz = { verb: 'blitzed' };
const PAINT_COLS = [0xff3a3a, 0x3a8aff, 0xffd23a];
const inFront = (t, from, dot = 0.3) => { const f = fwdOf(t), dx = from.x - t.pos.x, dz = from.z - t.pos.z, l = Math.hypot(dx, dz) || 1; return (f.x * dx + f.z * dz) / l > dot; };
function paintPool(at, owner, r = 3.5, life = 5) {
  const y = groundAt(at.x, at.z, at.y + 1) ?? at.y, c = new THREE.Vector3(at.x, y, at.z), id = G.matchId, col = pick(PAINT_COLS);
  const pd = mesh(new THREE.CircleGeometry(r, 20), basic(col, { opacity: 0.55, side: THREE.DoubleSide }), c.x, c.y + 0.07, c.z); pd.rotation.x = -Math.PI / 2;
  let next = 0;
  temp(pd, life, (m, f) => {
    m.material.opacity = 0.55 * (1 - f * f);
    if (G.matchId !== id || G.time < next) return;
    next = G.time + 0.4;
    for (const o of G.actors) {
      if (!o.alive || o.tower || flatDist(o.pos, c) > r || Math.abs(o.pos.y - c.y) > 1.5) continue;
      if (isEnemy(owner, o)) o.st.slow = Math.max(o.st.slow, 0.8);
      else if (G.def || o === owner) o.st.speed = Math.max(o.st.speed, 0.6);
    }
  });
}
function experiment(at, owner) { // Rika's flask: you never quite know what you'll get
  const kind = pick(['explosive', 'cryogenic', 'gravitic']);
  if (kind === 'explosive') { explode(at, owner, 40, 4.5, 8, null, SK.experiment); boom(at, 4.5, 0xff8a3a, 0.4); burst(at, 40, 9, [0xff8a3a, 0xffe05a, 0x5aff8a], 0.6, 0.12); play('boom', at, 0.8); }
  else if (kind === 'cryogenic') {
    for (const o of G.actors) if (isEnemy(owner, o) && !o.tower && o.pos.distanceTo(at) < 4.5 + o.hr) { damage(o, 15, owner, SK.experiment); freeze(o, 1.2); }
    boom(at, 4.5, 0x9ad8ff, 0.4); burst(at, 30, 6, [0x9ad8ff, 0xffffff], 0.6, 0.1); play('freeze', at, 0.8);
  } else {
    for (const o of G.actors) if (isEnemy(owner, o) && !o.tower && o.pos.distanceTo(at) < 7 + o.hr) { damage(o, 20, owner, SK.experiment, tB.copy(at).sub(o.pos).setY(0).normalize().multiplyScalar(9 * knockMul(o)).setY(3)); }
    ring(at, 0xa89aff, 0.5, 7, 0.5); burst(at, 30, 6, [0xa89aff, 0x5aff8a], 0.6, 0.1); play('vortex', at, 0.8);
  }
  if (owner.isPlayer) centerMsg(`⚗ Result: ${kind.toUpperCase()}!`, 1);
}
function addStar(t, A) { // Hoshimi's constellations: three stars and they burst
  if (!t.alive || t.tower) return;
  if (t.starBy !== A) { t.starBy = A; t.starN = 0; t.starPts = []; }
  t.starN++;
  t.starPts.push(centerOf(t, new THREE.Vector3()).add(tv.set(rand(-0.8, 0.8), rand(0, 1), rand(-0.8, 0.8))));
  const s = mesh(GEO.star, glow(0xffe05a, 2.6), 0, 0, 0); s.scale.setScalar(0.12); s.position.copy(t.starPts[t.starPts.length - 1]);
  temp(s, 1.2, (m, f) => { m.rotation.z += 0.1; m.scale.setScalar(0.12 * (1 - f * 0.5)); });
  if (t.starN < 4) return;
  const P = t.starPts; t.starN = 0; t.starPts = [];
  for (let k = 0; k < P.length; k++) beam(P[k], P[(k + 1) % P.length], 0xffe05a, 0.03, 0.5);
  damage(t, 18, A, SK.constellation);
  burst(centerOf(t, tC), 20, 5, [0xffe05a, 0xff9ad8, 0xffffff], 0.5, 0.09);
  play('pop', t.pos, 0.6);
}
SKILL_FN.blizzard = {
  off(a) {
    const at = aimPoint(a, 35), id = G.matchId;
    const storm = new THREE.Group();
    for (let k = 0; k < 3; k++) { const r = mesh(new THREE.TorusGeometry(2 + k * 1.3, 0.1, 6, 32), basic(0xf4faff, { opacity: 0.5, add: true })); r.rotation.x = Math.PI / 2; r.position.y = 0.5 + k * 1.1; storm.add(r); }
    storm.position.copy(at);
    let next = 0;
    temp(storm, 5, (m, f) => {
      m.children.forEach((r, k) => { r.rotation.z += 0.05 * (k + 1); });
      for (let k = 0; k < 3; k++) { const ang = rand(0, 6.3), r = rand(0.5, 5); spawnPart(tC.set(at.x + Math.cos(ang) * r, at.y + rand(0.2, 4), at.z + Math.sin(ang) * r), bv.set(-Math.sin(ang) * 6, -1, Math.cos(ang) * 6), 0.5, 0.1, 0xf4faff); }
      if (G.matchId !== id || G.time < next) return;
      next = G.time + 0.5;
      for (const o of G.actors) if (isEnemy(a, o) && !o.tower && flatDist(o.pos, at) < 5 + o.hr && Math.abs(o.pos.y - at.y) < 4) { damage(o, 7, a, SK.whiteout); o.st.slow = Math.max(o.st.slow, 1); }
    });
    playAt('wind', a, 1.3);
  },
  def(a) { giveWard(a, 45, 4); a.st.heal = 2; a.st.healRate = 15; burst(centerOf(a, tC), 30, 3, [0xf4faff, 0x9ad8ff], 0.6, 0.12); ring(a.pos, 0xf4faff, 0.4, 2.4, 0.5); playAt('freeze', a, 0.8); },
  ult(a) { a.st.blizz = 8; a.blizzT = 0; ring(a.pos, 0xf4faff, 1, 15, 0.9); playAt('wind', a, 1.6); },
};
SKILL_FN.gem = {
  off(a) {
    const t = a.isPlayer ? aimedFoe(a, 35) : fightTarget(a, 35);
    if (!t) return;
    freeze(t, 1.6);
    const cr = new THREE.Group();
    for (let k = 0; k < 6; k++) { const c = mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xff5ac8, emissive: 0xff5ac8, emissiveIntensity: 0.4, transparent: true, opacity: 0.7, metalness: 0.6, roughness: 0.1 }), Math.cos(k) * 0.5, 0.4 + k * 0.25, Math.sin(k) * 0.5); c.scale.set(0.6, 1.6, 0.6); c.rotation.z = rand(-0.4, 0.4); cr.add(c); }
    const id = G.matchId;
    temp(cr, 1.6, (m) => { if (t.alive) m.position.copy(t.pos); });
    after(1.6, () => { if (G.matchId !== id || !t.alive) return; damage(t, 25, a, SK.prison); burst(centerOf(t, tC), 30, 7, [0xff5ac8, 0x5affe0, 0xffffff], 0.5, 0.1); play('ice', t.pos, 0.9); });
    beam(centerOf(a, tA), centerOf(t, tD), 0xff5ac8, 0.05, 0.3);
    playAt('freeze', a, 0.8);
  },
  def(a) { giveWard(a, 70, 4); burst(centerOf(a, tC), 30, 4, [0x5affe0, 0xffffff, 0xff5ac8], 0.5, 0.1); for (let k = 0; k < 3; k++) ring(a.pos, k % 2 ? 0xff5ac8 : 0x5affe0, 0.3, 1.5 + k * 0.4, 0.5, k * 0.1); playAt('prism', a, 1.1); },
  ult(a) {
    a.spires = [];
    for (let k = 0; k < 5; k++) {
      const ang = k / 5 * Math.PI * 2, x = a.pos.x + Math.cos(ang) * 4, z = a.pos.z + Math.sin(ang) * 4, y = groundAt(x, z, a.pos.y + 2) ?? a.pos.y;
      const col = [0xff5ac8, 0x5affe0, 0xffd27a, 0x9a5aff, 0x5aff8a][k];
      const sp = mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.1 }), x, y + 1.4, z); sp.scale.set(0.7, 2.2, 0.7);
      temp(sp, 8, (m, f) => { m.rotation.y += 0.03; m.position.y = y + 1.4 + Math.sin(f * 30) * 0.1; if (f > 0.95) m.scale.multiplyScalar(0.8); });
      a.spires.push({ pos: new THREE.Vector3(x, y + 2.2, z), t: rand(0, 0.8), col, id: G.matchId });
    }
    a.spireT = G.time + 8;
    playAt('prism', a, 1.5);
  },
};
SKILL_FN.paint = {
  off(a) { shoot(a, SK.paintBucket); playAt('bubble', a, 1.3); },
  def(a) {
    let dx = a.lastWish.x, dz = a.lastWish.z;
    if (Math.hypot(dx, dz) < 0.1) { const f = fwdOf(a); dx = f.x; dz = f.z; }
    const l = Math.hypot(dx, dz), from = a.pos.clone();
    a.vel.set(dx / l * 20, 3, dz / l * 20); a.grounded = false; a.padFlight = false;
    for (let k = 0; k < 4; k++) paintPool(from.clone().add(tv.set(dx / l * k * 2.2, 0, dz / l * k * 2.2)), a, 1.6, 3);
    playAt('dash', a, 1.1);
  },
  ult(a) {
    const f = fwdOf(a), from = a.pos.clone(), id = G.matchId;
    const side = new THREE.Vector3(-f.z, 0, f.x);
    ['#ff3a3a', '#ffa83a', '#ffd23a', '#5aff8a', '#3a8aff', '#8a3aff'].forEach((h, k) => {
      const st = mesh(new THREE.PlaneGeometry(0.8, 24), basic(new THREE.Color(h).getHex(), { opacity: 0.8, side: THREE.DoubleSide }), 0, 0, 0);
      st.rotation.x = -Math.PI / 2; st.rotation.z = -a.yaw;
      const c = from.clone().addScaledVector(f, 13).addScaledVector(side, (k - 2.5) * 0.8);
      st.position.set(c.x, (groundAt(c.x, c.z, from.y + 2) ?? from.y) + 0.1 + k * 0.01, c.z);
      st.scale.y = 0.01;
      temp(st, 2.2, (m, t) => { m.scale.y = Math.min(1, t * 6); m.material.opacity = 0.8 * (1 - Math.max(0, t - 0.6) * 2.5); });
    });
    after(0.35, () => {
      if (G.matchId !== id) return;
      for (const o of lineFoes(a, from, f, 25, 2.6)) { damage(o, 60, a, SK.masterpiece, tB.set(0, 6, 0)); burst(centerOf(o, tC), 20, 6, PAINT_COLS, 0.5, 0.12); }
      play('boom', from.clone().addScaledVector(f, 12), 0.7);
    });
    playAt('wind', a, 1.2);
  },
};
SKILL_FN.science = {
  off(a) { shoot(a, SK.flask); playAt('bubble', a, 1.4); },
  def(a) {
    let dx = a.lastWish.x, dz = a.lastWish.z;
    if (Math.hypot(dx, dz) < 0.1) { const f = fwdOf(a); dx = f.x; dz = f.z; }
    const l = Math.hypot(dx, dz);
    burst(centerOf(a, tC), 30, 5, [0x5aff8a, 0x5ad8ff, 0xffffff], 0.4, 0.1);
    for (let d = 12; d >= 2; d -= 1) {
      const x = a.pos.x + dx / l * d, z = a.pos.z + dz / l * d, g = groundAt(x, z, a.pos.y + 3);
      if (g === null || Math.abs(g - a.pos.y) > 4 || blockedAt(x, z, g + 0.5)) continue;
      a.pos.set(x, g, z); break;
    }
    a.vel.set(0, 0, 0); a.st.blinkInv = 0.3;
    burst(centerOf(a, tC), 30, 5, [0x5aff8a, 0x5ad8ff, 0xffffff], 0.4, 0.1);
    ring(a.pos, 0x5aff8a, 0.3, 2, 0.4);
    playAt('blink', a);
  },
  ult(a) {
    const tg = G.actors.filter((o) => isEnemy(a, o) && o.cataBy === a && o.cata > 0 && o.pos.distanceTo(a.pos) < 30).sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos));
    const id = G.matchId;
    tg.forEach((o, k) => after(0.1 + k * 0.12, () => {
      if (G.matchId !== id || !o.alive) return;
      const n = o.cata; o.cata = 0;
      const at = centerOf(o, new THREE.Vector3());
      explode(at, a, 20 + 14 * n, 3.5, 6, null, SK.chainReaction);
      boom(at, 3, 0x5aff8a, 0.35); burst(at, 30, 7, [0x5aff8a, 0x5ad8ff, 0xffffff], 0.5, 0.1);
      play('boom', at, 0.6);
    }));
    ring(a.pos, 0x5aff8a, 1, 30, 0.9);
    if (!tg.length && a.isPlayer) centerMsg('No catalysed enemies nearby...', 1);
    playAt('zap', a, 1.4);
  },
};
SKILL_FN.spear = {
  off(a) { shoot(a, SK.javelin); playAt('wind', a, 1.3); if (a.isPlayer) VM.swing = 1; },
  def(a) {
    let dx = a.lastWish.x, dz = a.lastWish.z;
    if (Math.hypot(dx, dz) < 0.1) { const f = fwdOf(a); dx = f.x; dz = f.z; }
    const l = Math.hypot(dx, dz);
    a.vel.set(dx / l * 11, 13, dz / l * 11); a.grounded = false; a.padFlight = false;
    ring(a.pos, 0x9ad0ff, 0.3, 2, 0.4); playAt('jump', a, 1.3);
  },
  ult(a) {
    const f = fwdOf(a);
    for (let k = 0; k < 14; k++) {
      const ang = rand(-0.55, 0.55), d = rand(4, 24), dir = f.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, ang);
      const at = a.pos.clone().addScaledVector(dir, d);
      const delay = 0.4 + k * 0.07;
      telegraph(at, 2.2, delay, 40, a, { color: 0x9ad0ff, src: SK.spearRain });
      const sp = mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), glow(0x9ad0ff, 2.4), 0, 0, 0);
      temp(sp, delay, (m, t) => { m.position.set(at.x, at.y + 1.5 + 25 * (1 - t), at.z); });
    }
    playAt('wind', a, 1.6);
  },
};
SKILL_FN.duelist = {
  off(a) {
    const f = a.isPlayer ? dirFrom(a.yaw, 0, new THREE.Vector3()) : fwdOf(a);
    const t = a.isPlayer ? null : fightTarget(a, 10);
    if (t) { a.yaw = faceYaw(t.pos.x - a.pos.x, t.pos.z - a.pos.z); f.copy(fwdOf(a)); }
    const foes = lineFoes(a, a.pos, f, 9, 1.4).filter((o) => !o.tower).sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos));
    const from = centerOf(a, new THREE.Vector3());
    if (foes.length) {
      const o = foes[0], d = Math.max(0, flatDist(o.pos, a.pos) - 1.3), x = a.pos.x + f.x * d, z = a.pos.z + f.z * d, g = groundAt(x, z, a.pos.y + 2);
      if (g !== null && !blockedAt(x, z, g + 0.5)) a.pos.set(x, g, z);
      a.vel.set(0, 0, 0);
      damage(o, 35, a, SK.fleche, tB.copy(f).multiplyScalar(5).setY(2));
      burst(centerOf(o, tC), 16, 6, [0xffffff, 0xff3a5a], 0.4, 0.08);
    } else { a.vel.set(f.x * 22, 2, f.z * 22); a.grounded = false; a.padFlight = false; }
    beam(from, centerOf(a, tD), 0xffffff, 0.03, 0.2);
    if (a.isPlayer) VM.swing = 1;
    playAt('slash', a, 1.4); playAt('dash', a, 0.6);
  },
  def(a) { a.st.riposte = 0.9; a.ripN = 0; ring(a.pos, 0xffffff, 0.3, 1.6, 0.4); playAt('parry', a, 1); },
  ult(a) {
    const t = a.isPlayer ? aimedFoe(a, 30) : fightTarget(a, 30);
    if (!t) return;
    a.duelFoe = t; a.duelT = G.time + 8;
    beam(centerOf(a, tA), centerOf(t, tD), 0xff3a5a, 0.06, 0.6);
    ring(t.pos, 0xff3a5a, 0.6, 3, 0.7); ring(a.pos, 0xff3a5a, 0.6, 3, 0.7);
    if (t.isPlayer) centerMsg(`🤺 ${a.name} challenges you to a duel!`, 1.4);
    playAt('clang', a, 1.2);
  },
};
SKILL_FN.star = {
  off(a) {
    let cur = a.isPlayer ? aimedFoe(a, 30) : fightTarget(a, 30);
    if (!cur) return;
    const hit = new Set(), id = G.matchId;
    let prev = centerOf(a, new THREE.Vector3()).add(tv.set(0, 3, 0));
    for (let k = 0; k < 5 && cur; k++) {
      const o = cur, p = prev.clone();
      hit.add(o);
      after(k * 0.15, () => {
        if (G.matchId !== id || !o.alive) return;
        const c = centerOf(o, new THREE.Vector3());
        beam(p, c, 0xffe05a, 0.08, 0.35); beam(p, c, 0xffffff, 0.03, 0.3);
        damage(o, 30, a, SK.shootingStar);
        burst(c, 16, 5, [0xffe05a, 0xffffff, 0xff9ad8], 0.4, 0.09);
        play('starShot', c, 0.7);
      });
      prev = centerOf(o, new THREE.Vector3());
      cur = G.actors.filter((n) => isEnemy(a, n) && !n.tower && !hit.has(n) && n.pos.distanceTo(o.pos) < 12).sort((x, y) => x.pos.distanceTo(o.pos) - y.pos.distanceTo(o.pos))[0];
    }
  },
  def(a) { healActor(a, 30); giveWard(a, 20, 5); const s = mesh(GEO.star, glow(0xffe05a, 3), a.pos.x, a.pos.y + 3, a.pos.z); s.scale.setScalar(0.4); temp(s, 1, (m, f) => { m.position.y += 0.02; m.rotation.z += 0.1; m.scale.setScalar(0.4 * (1 - f)); }); playAt('heal', a, 1.1); },
  ult(a) { a.st.starry = 6; a.starryT = 0; ring(a.pos, 0xffe05a, 1, 25, 0.9); playAt('starShot', a, 1.5); },
};
SKILL_FN.blitz = {
  off(a) { // a shield-first charge through everyone in her way
    const t = a.isPlayer ? null : rivalFoe(a, 20);
    if (t) a.yaw = faceYaw(t.pos.x - a.pos.x, t.pos.z - a.pos.z);
    const f = fwdOf(a), from = a.pos.clone();
    a.vel.set(f.x * 26, 2, f.z * 26); a.grounded = false; a.padFlight = false; a.st.blinkInv = 0.25;
    for (const o of lineFoes(a, from, f, 9, 1.7)) damage(o, 28, a, SK.shieldCharge, tB.set(f.x * 9, 5, f.z * 9));
    for (let k = 0; k < 14; k++) spawnPart(tC.set(from.x + f.x * k * 0.6, from.y + rand(0.4, 1.8), from.z + f.z * k * 0.6), bv.set(0, 0.5, 0), 0.4, 0.12, pick([0xffc83a, 0xff8a1a, 0xffffff]));
    playAt('dash', a, 1.3); playAt('clang', a, 0.7);
  },
  def(a) { a.st.shieldWall = 2; ring(a.pos, 0xffc83a, 0.4, 2, 0.5); playAt('clang', a, 1.2); },
  ult(a) { // dart from girl to girl faster than the eye can follow
    const tg = visibleFoes(a, 28).slice(0, 6), id = G.matchId;
    tg.forEach((o, k) => after(k * 0.18, () => {
      if (G.matchId !== id || !a.alive || !o.alive) return;
      const from = centerOf(a, new THREE.Vector3());
      blinkTo(a, o, a.pos);
      bolt(from, centerOf(a, tD), 0xffc83a, 0.06, 0.12, 6, 0.3);
      damage(o, 32, a, SK.sonicBlitz, tB.copy(o.pos).sub(a.pos).setY(0).normalize().multiplyScalar(6).setY(3));
      burst(centerOf(o, tC), 16, 6, [0xffc83a, 0xffffff], 0.4, 0.08);
      play('thunder', o.pos, 0.4);
    }));
    a.st.blinkInv = Math.max(a.st.blinkInv, tg.length * 0.18 + 0.2);
    playAt('thunder', a, 1);
  },
};
Object.assign(BOT_SKILL, {
  blizzard: { off: (b, d) => d < 30, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.55, ult: (b, d) => d < 12 },
  gem: { off: (b, d) => d < 30, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.6, ult: (b, d) => d < 22 },
  paint: { off: (b, d) => d < 28, def: (b, d, hurt) => hurt && d < 8, ult: (b, d) => d < 22 },
  science: { off: (b, d) => d < 28, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.5, ult: (b) => G.actors.filter((o) => o.cataBy === b && o.cata >= 3 && o.alive && o.pos.distanceTo(b.pos) < 30).length >= 2 },
  spear: { off: (b, d) => d > 4 && d < 35, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.5, ult: (b, d) => d < 20 },
  duelist: { off: (b, d) => d > 3 && d < 9, def: (b, d, hurt) => hurt && d < 6, ult: (b, d) => d < 15 },
  star: { off: (b, d) => d < 28, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.55, ult: (b, d) => d < 22 },
  blitz: { off: (b, d) => d > 3 && d < 14, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.7, ult: (b, d) => d < 20 },
});
/* ---------------- Tsurugi (illusion blades) and Nanami (rainbow) ---------------- */
SK.phantomVolley = { dmg: 16, speed: 72, size: 0.24, knock: 1.5, life: 1.3, vis: 'phantom', color: 0xd8b8ff, verb: 'skewered by a volley of blades', fx: 'spark' };
SK.armory = { dmg: 8, speed: 70, size: 0.22, knock: 0.6, life: 1.4, vis: 'phantom', color: 0xffd76a, verb: 'buried under a thousand swords', fx: 'spark' };
SK.prismBurst = { verb: 'split into seven colours' };
SK.rainbowLand = { verb: 'flattened by a rainbow' };
SK.doubleRainbow = { verb: 'lost under a double rainbow' };
const RAINBOW = [0xff3a3a, 0xff8a2a, 0xffe03a, 0x5aff6a, 0x3aa8ff, 0x5a3aff, 0xc83aff];
function aimPointOf(a) { // where a girl is aiming: her target for bots, the crosshair for the player
  if (!a.isPlayer && a.ai && a.ai.target && a.ai.target.alive && a.ai.visible) return centerOf(a.ai.target, new THREE.Vector3());
  const eye = eyeOf(a, new THREE.Vector3()), dir = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  return eye.addScaledVector(dir, Math.max(4, Math.min(60, rayWorld(eye, dir, 60))));
}
function portalShot(a, cfg, at, spread = 1) { // a little portal opens behind her shoulder and a sword flies out
  const eye = eyeOf(a, new THREE.Vector3()), s = Math.sin(a.yaw), c = Math.cos(a.yaw);
  const side = rand(-1.6, 1.6) * spread, up = rand(0.3, 1.5) * spread, back = 0.6 + rand(0, 0.6) * (spread - 1);
  const pos = eye.add(tv.set(c * side + s * back, up, -s * side + c * back));
  const target = at || aimPointOf(a);
  const vel = target.clone().sub(pos).normalize().multiplyScalar(cfg.speed);
  spawnProjAt(a, cfg, pos, vel);
  const ring = mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 20), basic(cfg.color, { opacity: 0.9, add: true }), pos.x, pos.y, pos.z);
  ring.lookAt(pos.clone().add(vel));
  const disc = mesh(new THREE.CircleGeometry(0.4, 16), basic(0x1a0a2a, { opacity: 0.7, side: THREE.DoubleSide })); ring.add(disc);
  temp(ring, 0.45, (m, f) => { m.scale.setScalar(f < 0.2 ? f * 5 : 1 - (f - 0.2) * 1.25); });
}
SKILL_FN.blades = {
  off(a) {
    const t = a.isPlayer ? aimedFoe(a, 45) : fightTarget(a, 45), id = G.matchId;
    for (let k = 0; k < 8; k++) after(k * 0.06, () => { if (G.matchId !== id || !a.alive) return; portalShot(a, SK.phantomVolley, t && t.alive ? centerOf(t, new THREE.Vector3()) : null, 1.3); });
    playAt('slash', a, 1.4);
  },
  def(a) {
    a.st.invis = Math.max(a.st.invis, 2); giveWard(a, 35, 3);
    burst(centerOf(a, tC), 30, 5, [0xb89aff, 0xffffff, 0xd8d0f0], 0.5, 0.1);
    for (let k = 0; k < 6; k++) { const sw = mesh(new THREE.BoxGeometry(0.05, 0.9, 0.12), glow(0xb89aff, 2), 0, 0, 0); const ang = k / 6 * Math.PI * 2; temp(sw, 0.8, (m, f) => { const r = 1 + f; m.position.set(a.pos.x + Math.cos(ang + f * 4) * r, a.pos.y + 1.2, a.pos.z + Math.sin(ang + f * 4) * r); m.material.opacity = 1 - f; m.material.transparent = true; }); }
    playAt('prism', a, 0.9);
  },
  ult(a) { a.st.armory = 5; a.armoryT = 0; ring(a.pos, 0xffd76a, 0.6, 6, 0.6); playAt('prism', a, 1.5); },
};
SKILL_FN.rainbow = {
  off(a) {
    const f = fwdOf(a);
    a.vel.set(f.x * 15, 13, f.z * 15); a.grounded = false; a.padFlight = false;
    a.rbLeap = true; a.rbLeapT = G.time;
    ring(a.pos, RAINBOW[0], 0.3, 2.5, 0.4); playAt('jump', a, 1.2);
  },
  def(a) {
    healActor(a, 30); a.st.slow = 0; a.st.chill = 0;
    for (const o of G.actors) if (o !== a && o.alive && !isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 10) { healActor(o, 20); o.st.slow = 0; o.st.chill = 0; beam(centerOf(a, tA), centerOf(o, tD), pick(RAINBOW), 0.04, 0.4); }
    RAINBOW.forEach((col, k) => ring(a.pos, col, 0.5, 2 + k * 1.2, 0.6, k * 0.04));
    playAt('heal', a, 1.2);
  },
  ult(a) {
    const f = fwdOf(a), yaw = a.yaw, id = G.matchId, from = a.pos.clone();
    for (const sx of [-1.6, 1.6]) {
      const g = new THREE.Group();
      RAINBOW.forEach((col, k) => g.add(mesh(new THREE.TorusGeometry(15 - k * 0.45, 0.22, 6, 48, Math.PI), basic(col, { opacity: 0.85, add: true, side: THREE.DoubleSide }))));
      g.position.set(from.x + f.x * 15 + f.z * sx, from.y, from.z + f.z * 15 - f.x * sx);
      g.rotation.y = yaw + Math.PI / 2;
      temp(g, 2.4, (m, t) => { const s = Math.min(1, t * 5); m.scale.set(1, s, 1); m.children.forEach((c) => { c.material.opacity = 0.85 * (t < 0.6 ? 1 : (1 - t) / 0.4); }); });
    }
    after(0.45, () => {
      if (G.matchId !== id) return;
      for (const o of lineFoes(a, from, f, 31, 4)) { damage(o, 65, a, SK.doubleRainbow, tB.set(0, 5, 0)); burst(centerOf(o, tC), 20, 6, RAINBOW, 0.5, 0.12); }
      for (const o of G.actors) {
        if (!o.alive || o.tower || isEnemy(a, o)) continue;
        const dx = o.pos.x - from.x, dz = o.pos.z - from.z, t = Math.max(0, Math.min(31, dx * f.x + dz * f.z));
        if (Math.hypot(dx - f.x * t, dz - f.z * t) < 4.5) healActor(o, 30);
      }
    });
    playAt('prism', a, 1.6);
  },
};
BOT_SKILL.blades = { off: (b, d) => d < 40, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.5, ult: (b, d) => d < 35 };
BOT_SKILL.rainbow = { off: (b, d) => d > 6 && d < 16, def: (b, d, hurt) => b.health < maxHp(b) * 0.6 || G.actors.some((o) => o !== b && o.alive && !isEnemy(b, o) && !o.tower && o.health < maxHp(o) * 0.5 && o.pos.distanceTo(b.pos) < 10), ult: (b, d) => d < 28 };
function newGirlTick5(a, dt) {
  const S = a.st, id = a.char.id;
  if (!a.alive) return;
  if (id === 'blades') {
    const halo = a.mesh && a.mesh.group.userData.halo;
    if (halo) halo.rotation.z += dt * (S.armory > 0 ? 6 : 0.8);
    if (S.armory > 0 && (a.armoryT -= dt) <= 0) {
      a.armoryT = 0.11;
      const eye = eyeOf(a, tC), f = fwdOf(a);
      const foes = G.actors.filter((o) => isEnemy(a, o) && o.alive && !o.tower && o.pos.distanceTo(a.pos) < 40 && (o.pos.x - a.pos.x) * f.x + (o.pos.z - a.pos.z) * f.z > 0 && canSee(eye, o));
      const t = foes.length ? pick(foes) : null;
      portalShot(a, SK.armory, t ? centerOf(t, new THREE.Vector3()).add(tv.set(rand(-0.4, 0.4), rand(-0.3, 0.3), rand(-0.4, 0.4))) : aimPointOf(a).add(tv.set(rand(-3, 3), rand(-1, 1), rand(-3, 3))), 2.4);
      if (Math.random() < 0.3) play('slash', a.pos, 0.25);
    }
  }
  if (id === 'rainbow') {
    if (a.rbLeap) {
      if (Math.random() < dt * 40) spawnPart(tC.set(a.pos.x, a.pos.y + 0.6, a.pos.z), bv.set(0, 0, 0), 0.9, 0.16, pick(RAINBOW));
      if (a.grounded && G.time > a.rbLeapT + 0.25) {
        a.rbLeap = false;
        for (const o of G.actors) if (isEnemy(a, o) && o.alive && !o.tower && o.pos.distanceTo(a.pos) < 4.5 + o.hr) damage(o, 30, a, SK.rainbowLand, tB.copy(o.pos).sub(a.pos).setY(0).normalize().multiplyScalar(6).setY(4));
        RAINBOW.forEach((col, k) => ring(a.pos, col, 0.4, 1 + k * 0.6, 0.5, k * 0.03));
        play('bigBoom', a.pos, 0.4);
      } else if (G.time > a.rbLeapT + 3) a.rbLeap = false;
    }
    if (a.health < maxHp(a) * 0.3 && G.time > (a.liningT || 0)) { a.liningT = G.time + 20; giveWard(a, 40, 5); RAINBOW.forEach((col, k) => ring(a.pos, col, 0.3, 1 + k * 0.25, 0.5)); if (a.isPlayer) centerMsg('🌈 Silver Lining 🌈', 1); }
  }
}
function passiveOut5(A, t, amt, src) { return A.isPlayer && A.char.id === 'dawn' ? amt * 1.5 : amt; }
function passiveIn5(t, attacker, amt, src) {
  if (t.isPlayer && t.char.id === 'dawn') amt *= 0.6;
  if (t.char.id === 'blades' && src && src.speed && Math.random() < 0.15) { burst(centerOf(t, tC), 8, 3, [0xb89aff, 0xffffff], 0.3, 0.06); return 0; }
  return amt;
}
function passiveAfter5(A, t, dealt, src) {
  if (A.char.id === 'rainbow' && src && src.hue !== undefined && t.alive && !t.tower) {
    if (t.rbBy !== A || G.time - t.rbT > 5) { t.rbBy = A; t.rbMask = 0; }
    t.rbT = G.time; t.rbMask |= 1 << src.hue;
    if (t.rbMask === 127) {
      t.rbMask = 0;
      const id = G.matchId;
      after(0.01, () => { if (G.matchId === id && t.alive) damage(t, 30, A, SK.prismBurst); });
      burst(centerOf(t, tC), 30, 7, RAINBOW, 0.5, 0.12);
      RAINBOW.forEach((col, k) => ring(t.pos, col, 0.25, 0.8 + k * 0.25, 0.4));
      play('prism', t.pos, 0.6);
    }
  }
}
function newGirlTick3(a, dt) {
  newGirlTick5(a, dt);
  const S = a.st, id = a.char.id;
  if (!a.alive) return;
  if (id === 'blizzard') {
    S.slow = 0; S.chill = 0;
    if (S.blizz > 0) {
      for (let k = 0; k < 4; k++) { const ang = rand(0, 6.3), r = rand(1, 15); spawnPart(tC.set(a.pos.x + Math.cos(ang) * r, a.pos.y + rand(0.3, 5), a.pos.z + Math.sin(ang) * r), bv.set(-Math.sin(ang) * 8, -2, Math.cos(ang) * 8), 0.6, 0.12, 0xf4faff); }
      if ((a.blizzT -= dt) <= 0) {
        a.blizzT = 0.5;
        for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 15 + o.hr) { damage(o, 6, a, SK.greatBlizzard); o.st.slow = Math.max(o.st.slow, 1); o.st.chill = Math.min(5, (o.st.chill || 0) + 1); o.st.chillT = 0.8; }
      }
    }
  }
  if (id === 'gem' && a.spires && a.spireT > G.time) {
    for (const sp of a.spires) {
      if (sp.id !== G.matchId || (sp.t -= dt) > 0) continue;
      sp.t = 0.8;
      const t = G.actors.filter((o) => isEnemy(a, o) && !o.tower && o.pos.distanceTo(sp.pos) < 25 && canSee(sp.pos, o)).sort((x, y) => x.pos.distanceTo(sp.pos) - y.pos.distanceTo(sp.pos))[0];
      if (t) spawnProjAt(a, { ...SK.gemBolt, color: sp.col }, sp.pos.clone(), centerOf(t, tC).sub(sp.pos).normalize().multiplyScalar(SK.gemBolt.speed));
    }
  }
  if (id === 'duelist' && a.duelFoe && a.duelT > G.time && a.duelFoe.alive && Math.random() < dt * 12) spawnPart(tC.set(a.duelFoe.pos.x + rand(-0.4, 0.4), a.duelFoe.pos.y + a.duelFoe.hh + 0.3, a.duelFoe.pos.z + rand(-0.4, 0.4)), bv.set(0, 1, 0), 0.5, 0.12, 0xff3a5a);
  if (id === 'star' && S.starry > 0) {
    if (Math.random() < dt * 20) spawnPart(tC.set(a.pos.x + rand(-20, 20), a.pos.y + rand(6, 12), a.pos.z + rand(-20, 20)), bv.set(0, 0, 0), 1, 0.15, pick([0xffe05a, 0xffffff, 0xff9ad8]));
    if ((a.starryT -= dt) <= 0) { a.starryT = 0.5; for (const o of G.actors) if (isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 25) addStar(o, a); }
  }
  if (id === 'blitz' && S.shieldWall > 0 && Math.random() < dt * 15) spawnPart(centerOf(a, tC).addScaledVector(fwdOf(a), 0.8), bv.set(0, 0.5, 0), 0.3, 0.12, 0xffc83a);
}
function passiveOut4(A, t, amt, src) {
  const id = A.char.id, S = A.st, main = src === A.char.main || (src && src.paintKind !== undefined);
  if (t.cataBy === A && t.cata > 0) amt *= 1 + 0.05 * t.cata;
  if (id === 'blizzard' && t.st.slow > 0) amt *= 1.25;
  else if (id === 'gem' && (main || src === SK.gemBolt || (src && src.vis === 'gem')) && Math.random() < 0.15) { amt *= 2; burst(centerOf(t, tC), 12, 5, [0xffffff, 0x5affe0, 0xff5ac8], 0.4, 0.08); }
  else if (id === 'paint' && src && src.paintKind === 2) amt *= 1.3;
  else if (id === 'spear' && main && flatDist(A.pos, t.pos) > 2.5) amt *= 1.25;
  else if (id === 'duelist') {
    if (A.duelFoe === t && A.duelT > G.time) amt *= 1.5;
    if (main) { const m = A.precMap ||= new Map(); if (G.time - (m.get(t) ?? -99) > 3) { m.set(t, G.time); amt *= 2; burst(centerOf(t, tC), 10, 5, [0xffffff, 0xff3a5a], 0.3, 0.07); } }
  } else if (id === 'blitz' && Math.hypot(A.vel.x, A.vel.z) > 6) amt *= 1.25;
  return amt;
}
function passiveIn4(t, attacker, amt, src) {
  const id = t.char.id, S = t.st, proj = src && src.speed, boomy = src && (src.splash || src.radius);
  if (id === 'gem' && (!proj || boomy)) amt *= 0.88;
  else if (id === 'science' && boomy) amt *= 0.85;
  else if (id === 'spear' && attacker && attacker.pos && inFront(t, attacker.pos)) amt *= 0.85;
  else if (id === 'duelist' && S.riposte > 0) {
    if (attacker && attacker.alive && !attacker.tower && attacker !== t && (t.ripN = (t.ripN || 0) + 1) <= 3) {
      damage(attacker, 30, t, SK.riposte, tB.copy(attacker.pos).sub(t.pos).setY(0).normalize().multiplyScalar(4).setY(2));
      beam(centerOf(t, tC), centerOf(attacker, tD), 0xffffff, 0.03, 0.15);
    }
    burst(centerOf(t, tC), 8, 4, [0xffffff, 0xffd76a], 0.3, 0.06); play('parry', t.pos, 0.5);
    return 0;
  } else if (id === 'blitz' && attacker && attacker.pos && inFront(t, attacker.pos, 0.2)) {
    amt *= S.shieldWall > 0 ? 0.1 : 0.65;
    if (Math.random() < 0.3) { burst(centerOf(t, tC).addScaledVector(fwdOf(t), 0.6), 6, 3, [0xffc83a, 0xffffff], 0.2, 0.05); play('clang', t.pos, 0.25); }
  }
  return amt;
}
function passiveAfter4(A, t, dealt, src) {
  const id = A.char.id, main = src === A.char.main || (src && src.paintKind !== undefined);
  if (id === 'blizzard' && main) t.st.slow = Math.max(t.st.slow, 0.8);
  else if (id === 'paint' && main) {
    if (src.paintKind === 0) applyBurn(t, A, 2);
    else if (src.paintKind === 1) t.st.slow = Math.max(t.st.slow, 1.2);
    if ((A.inspN = (A.inspN || 0) + 1) % 5 === 0) A.cdDef = 0;
  } else if (id === 'science' && main) { t.cataBy = A; t.cata = Math.min(5, (t.cata || 0) + 1); t.cataT = G.time + 8; }
  else if (id === 'duelist' && A.duelFoe === t && A.duelT > G.time) healActor(A, dealt * 0.3);
  else if (id === 'star' && src !== SK.constellation) {
    addStar(t, A);
    if (Math.random() < 0.1) { A.cdOff = Math.max(0, A.cdOff - 1); A.cdDef = Math.max(0, A.cdDef - 1); }
  }
}
/* ---------------- Dame Gloria Ironvow, the Holy Paladin: the coven's zealous second leader ---------------- */
const PALADIN_WAVE = 14;
SK.lanceCharge = { verb: 'run through by a lance of heaven' };
SK.holyTornado = { verb: 'swept up in a holy tornado' };
SK.judgeSpire = { verb: 'judged' };
SK.judgeRay = { verb: 'struck by a ray of judgement' };
SK.unholySmite = { verb: 'smitten by holy light' };
const HOLY = [0xffd76a, 0xffffff, 0xfff0b0];
function holyTrail(from, to) { // a streak of golden light along a dash
  beam(from.clone().setY(from.y + 1.1), to.clone().setY(to.y + 1.1), 0xffd76a, 0.12, 0.45); beam(from.clone().setY(from.y + 1.1), to.clone().setY(to.y + 1.1), 0xffffff, 0.05, 0.35);
  const n = Math.min(24, Math.ceil(from.distanceTo(to) * 1.5));
  for (let k = 0; k < n; k++) spawnPart(tC.lerpVectors(from, to, k / n).setY(from.y + (to.y - from.y) * k / n + rand(0.3, 2)), bv.set(0, 0.6, 0), 0.5, 0.14, pick(HOLY));
}
SKILL_FN.paladin = {
  off(a) { // Lance of Heaven: lock onto a girl and dash straight through her
    const t = a.isPlayer ? aimedFoe(a, 26) : rivalFoe(a, 26);
    const f = t ? new THREE.Vector3(t.pos.x - a.pos.x, 0, t.pos.z - a.pos.z) : fwdOf(a);
    const dist = t ? Math.hypot(f.x, f.z) : 10; f.normalize();
    a.yaw = faceYaw(f.x, f.z);
    const len = Math.min(30, dist + 4), from = a.pos.clone();
    a.vel.set(f.x * len / 0.28, 2, f.z * len / 0.28); a.grounded = false; a.padFlight = false; a.st.blinkInv = 0.4; a.lanceT = G.time + 0.3;
    const hit = new Set(lineFoes(a, from, f, len, 1.8));
    if (t && t.alive) hit.add(t);
    for (const o of hit) { damage(o, o === t ? 42 : 28, a, SK.lanceCharge, tB.set(f.x * 9, 6, f.z * 9)); burst(centerOf(o, tC), 20, 6, HOLY, 0.4, 0.1); }
    holyTrail(from, from.clone().addScaledVector(f, len));
    playAt('dash', a, 1.4); playAt('slash', a, 1.2);
  },
  def(a) { // Holy Tornado: a whirling column of light marches forward, dragging enemies in
    const f = fwdOf(a), pos = a.pos.clone().addScaledVector(f, 2), id = G.matchId, owner = a;
    giveWard(a, a.rival ? Math.round(maxHp(a) * 0.05) : 40, 4);
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) { const r = mesh(new THREE.TorusGeometry(1.2 + k * 0.45, 0.08, 6, 24), basic(k % 2 ? 0xffffff : 0xffd76a, { opacity: 0.6, add: true })); r.rotation.x = Math.PI / 2; r.position.y = 0.5 + k * 1.3; g.add(r); }
    const core = mesh(new THREE.CylinderGeometry(2.6, 0.9, 7, 16, 1, true), basic(0xfff0b0, { opacity: 0.22, add: true, side: THREE.DoubleSide })); core.position.y = 3.5; g.add(core);
    let last = G.time, tick = 0;
    temp(g, 4.5, (m) => {
      const dt = Math.min(0.05, G.time - last); last = G.time;
      if (G.matchId !== id) return;
      pos.addScaledVector(f, 6 * dt);
      const y = groundAt(pos.x, pos.z, pos.y + 2);
      if (y !== null && y !== undefined) pos.y = y;
      m.position.copy(pos);
      m.children.forEach((c, k) => { c.rotation.z += dt * (4 + k); });
      if (Math.random() < 0.6) spawnPart(tC.set(pos.x + rand(-2, 2), pos.y + rand(0, 6), pos.z + rand(-2, 2)), bv.set(rand(-3, 3), 3, rand(-3, 3)), 0.5, 0.12, pick(HOLY));
      tick -= dt;
      for (const o of G.actors) {
        if (!isEnemy(owner, o) || !o.alive || o.tower || isConstruct(o)) continue;
        const dx = pos.x - o.pos.x, dz = pos.z - o.pos.z, d = Math.hypot(dx, dz);
        if (d > 6 || Math.abs(o.pos.y - pos.y) > 5) continue;
        o.vel.x += dx / (d || 1) * 30 * dt * knockMul(o); o.vel.z += dz / (d || 1) * 30 * dt * knockMul(o);
        if (d < 2.5) o.vel.y = Math.max(o.vel.y, 3 * knockMul(o));
        if (tick <= 0) damage(o, 6, owner, SK.holyTornado);
      }
      if (tick <= 0) tick = 0.25;
    });
    playAt('wind', a, 1.4); playAt('prism', a, 0.8);
  },
  ult(a) { // Divine Judgement: she flashes through every enemy in reach, then a pillar of light rains rays on the rest
    const id = G.matchId;
    const foes = G.actors.filter((o) => isEnemy(a, o) && o.alive && !o.tower && !isConstruct(o) && o.pos.distanceTo(a.pos) < 30 && canSee(eyeOf(a, tA), o)).sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos)).slice(0, 8);
    a.st.blinkInv = Math.max(a.st.blinkInv, 0.15 * foes.length + 0.6);
    foes.forEach((o, k) => after(0.14 * k, () => {
      if (G.matchId !== id || !a.alive || !o.alive) return;
      const from = a.pos.clone(), dx = o.pos.x - from.x, dz = o.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
      const to = o.pos.clone().add(tv.set(dx / l * 1.8, 0, dz / l * 1.8));
      if (blockedAt(to.x, to.z, to.y + 0.1, 0.4)) to.copy(o.pos);
      a.pos.copy(to); a.vel.set(0, 0, 0); a.yaw = faceYaw(dx, dz);
      holyTrail(from, to);
      damage(o, 32, a, SK.lanceCharge, tB.set(dx / l * 4, 5, dz / l * 4));
      burst(centerOf(o, tC), 24, 7, HOLY, 0.5, 0.12);
      play('slash', o.pos, 0.8);
    }));
    after(0.14 * foes.length + 0.2, () => {
      if (G.matchId !== id || !a.alive) return;
      const at = a.pos.clone();
      const col = mesh(new THREE.CylinderGeometry(3.2, 3.2, 80, 24, 1, true), basic(0xfff0b0, { opacity: 0.55, add: true, side: THREE.DoubleSide }), at.x, at.y + 40, at.z);
      const inner = mesh(new THREE.CylinderGeometry(1.4, 1.4, 80, 16, 1, true), basic(0xffffff, { opacity: 0.8, add: true, side: THREE.DoubleSide })); col.add(inner);
      temp(col, 3.6, (m, f) => { const s = f < 0.1 ? f * 10 : f > 0.85 ? (1 - f) / 0.15 : 1; m.scale.set(s, 1, s); m.rotation.y += 0.05; });
      ring(at, 0xffd76a, 0.8, 9, 0.8); boom(at.clone().setY(at.y + 1), 6, 0xffd76a, 0.5); flashLight(at.clone().setY(at.y + 4), 0xffe8a0, 600, 0.8);
      for (const o of G.actors) if (isEnemy(a, o) && o.alive && !o.tower && flatDist(o.pos, at) < 6 && Math.abs(o.pos.y - at.y) < 6) damage(o, 45, a, SK.judgeSpire, tB.copy(o.pos).sub(at).setY(0).normalize().multiplyScalar(10).setY(6));
      play('bigBoom', at, 0.9);
      for (let k = 1; k <= 10; k++) after(k * 0.3, () => { // smaller rays lance out at everyone nearby
        if (G.matchId !== id) return;
        const src = at.clone().setY(at.y + 6 + rand(0, 8));
        const ts = G.actors.filter((o) => isEnemy(a, o) && o.alive && !o.tower && o.pos.distanceTo(at) < 32 && canSee(src, o));
        for (const o of ts.sort(() => Math.random() - 0.5).slice(0, 3)) {
          const c = centerOf(o, new THREE.Vector3());
          beam(src, c, 0xffd76a, 0.09, 0.3); beam(src, c, 0xffffff, 0.035, 0.25);
          damage(o, 11, a.alive ? a : null, SK.judgeRay);
          burst(c, 10, 5, HOLY, 0.3, 0.08);
        }
        play('zap', at, 0.4);
      });
    });
    playAt('ult', a, 1);
  },
};
BOT_SKILL.paladin = { off: (b, d) => d > 3 && d < 22, def: (b, d) => d < 12, ult: (b, d) => d < 26 };
function paladinAscend(a) { // her helm shatters and she ascends: halo, wings and wrath
  a.leaderPhase = 2;
  a.health = a.char.hp;
  a.darkForm = true; a.oathbroken = true;
  a.dmgMul *= 1.2;
  a.novaT = G.time + 5;
  a.st.burn = 0; a.st.sticky = 0; a.st.chill = 0; a.st.frozen = 0; a.st.sleep = 0;
  startTransform(a);
  const U = a.mesh.group.userData;
  if (U.helm) { burst(tC.set(a.pos.x, a.pos.y + a.hh, a.pos.z), 40, 8, [0xe8e8f4, 0xffd76a, 0xffffff], 0.7, 0.14); U.helm.visible = false; }
  if (U.wings) U.wings.visible = true;
  if (U.halo) U.halo.visible = true;
  centerMsg('⚜ ASCENSION ⚜', 3.5, `${a.name}'s helm shatters · PHASE 2: winged, faster, and raining holy wrath!`);
  feed(`${nameTag(a)} has ascended: <b style="color:#ffd76a">Phase 2</b>!`);
  chatLine(`<b style="color:${hex(a.char.accent)}">${a.char.icon} ${a.name}:</b> <i>"${a.char.quotes.phase2}"</i>`);
  flashLight(centerOf(a, tC), 0xffe8a0, 500, 0.8);
  play('ult'); play('bigBoom', a.pos, 0.7);
}
function unholySmite(a) { // phase 2: holy light crashes down on the girls nearest her
  const girls = G.actors.filter((o) => isEnemy(a, o) && !o.tower && o.pos.distanceTo(a.pos) < 30).sort((x, y) => x.pos.distanceTo(a.pos) - y.pos.distanceTo(a.pos)).slice(0, 4);
  for (const o of girls) { telegraph(o.pos.clone().addScaledVector(o.vel, 0.3), 3.5, 1.1, 45, a, { color: 0xffd76a, src: SK.unholySmite }); beam(centerOf(a, tA), centerOf(o, tD), 0xffd76a, 0.04, 0.5); }
  ring(a.pos, 0xffd76a, 0.6, 8, 0.6);
  play('alarm', a.pos, 0.5);
}
const paladinOath = (t) => { const P = G.def && G.def.paladin; return P && P.alive && P !== t && isFoe(t) && P.pos.distanceTo(t.pos) < 12; };

/* ---------------- more evil events ---------------- */
Object.assign(EVENTS, {
  meteor: { name: 'Meteor Shower', desc: 'Dark meteors rain on the shrine and the Star Towers! Watch the sky!' },
  silence: { name: 'Silence', desc: 'A hush falls over the shrine. Your skills recharge much more slowly!' },
  frenzy: { name: 'Nightmare Frenzy', desc: 'The nightmares are in a frenzy. They\'re faster and hit harder!' },
  darktide: { name: 'Dark Tide', desc: 'The darkness keeps rolling in. The light shrinks the longer this wave lasts!' },
  reinforce: { name: 'Reinforcements', desc: 'Another pack of nightmares is waiting in the dark. Don\'t relax when the wave thins out!' },
  drain: { name: 'Life Drain', desc: 'Every nightmare alive drains light from the crystal. Kill them fast!' },
});
EVENT_WAVES.splice(0, EVENT_WAVES.length, 3, 5, 7, 9, 11, 12, 13, 14, 15, 16, 17, 19);
function updateEvent2(dt) {
  const D = G.def, E = D.event, C = D.crystal;
  if (!E) return;
  if (E.id === 'meteor' && (D.meteorT = (D.meteorT ?? 3) - dt) <= 0) {
    D.meteorT = 5.5;
    const owner = G.actors.find((a) => a.mob && a.alive && !a.mob.construct);
    if (!owner) return;
    const towers = D.towers.filter((T) => T.alive);
    for (let k = 0; k < 3; k++) {
      const at = towers.length && Math.random() < 0.5 ? pick(towers).pos.clone().add(tv.set(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))) : C.pos.clone().add(tv.set(rand(-11, 11), 0, rand(-11, 11)));
      telegraph(at, 3, 1.6 + k * 0.3, 32 * owner.dmgMul, owner, { color: 0xff6a2a, src: SK.meteorDark, meteor: true });
    }
    play('meteor', C.pos, 0.6);
  }
  if (E.id === 'frenzy' && (D.frenzyT = (D.frenzyT ?? 0) - dt) <= 0) { D.frenzyT = 0.5; for (const a of G.actors) if (a.alive && a.mob && !a.mob.construct && !a.mob.boss) { a.st.speed = Math.max(a.st.speed, 0.7); a.st.empower = Math.max(a.st.empower, 0.7); } }
  if (E.id === 'reinforce' && !D.reinforced && !D.queue.length && G.actors.filter((a) => a.alive && isFoe(a) && !isConstruct(a)).length < 6) {
    D.reinforced = true;
    const n = Math.max(4, Math.round(D.wave * D.crowd * 0.5));
    const kinds = D.wave >= 8 ? ['gloom', 'brute', 'hexer', 'stalker', 'knight', 'spitter'] : ['gloom', 'gloom', 'brute', 'hexer'];
    for (let k = 0; k < n; k++) D.queue.push(pick(kinds));
    centerMsg('☾ Reinforcements! ☾', 2.5, `${n} more nightmares crawl out of the dark!`);
    play('roar', null, 0.6);
  }
  if (E.id === 'drain') {
    const n = G.actors.filter((a) => a.alive && a.mob && !a.mob.construct).length;
    if (n) { C.hp -= n * 0.35 * dt; C.hurtT = 0.1; if (C.hp <= 0) damageCrystal(1); if (Math.random() < dt * n * 0.5) spawnPart(tC.copy(C.center).add(bv.set(rand(-1, 1), rand(-1, 1), rand(-1, 1))), bv.set(rand(-3, 3), -1, rand(-3, 3)), 0.8, 0.1, 0x7a2aaa); }
  }
}

/* ---------------- more blessings and shrine-shop wares ---------------- */
BOONS.push(
  { id: 'crit', icon: '✨', name: 'Lucky Stars', desc: 'Defenders\' hits have an 8% chance to deal double damage', apply: (M) => { M.crit = (M.crit || 0) + 0.08; } },
  { id: 'thorns', icon: '🌹', name: 'Briar Ward', desc: 'Nightmares that hit a defender up close take 30% of it back', apply: (M) => { M.thorns = (M.thorns || 0) + 0.3; } },
  { id: 'bounty', icon: '💰', name: 'Bounty Board', desc: 'Elites, minibosses and rivals pay out 2.5× coins', once: true, apply: (M) => { M.bounty = 2.5; } },
  { id: 'regen', icon: '🌿', name: 'Morning Dew', desc: 'All defenders slowly regenerate health (2 HP/s)', apply: (M) => { M.regen = (M.regen || 0) + 2; } },
  { id: 'radiant', icon: '🔆', name: 'Radiant Ward', desc: 'The shrine\'s Holy Pulse reaches 50% farther', apply: (M) => { M.pulseR = (M.pulseR || 1) * 1.5; } },
  { id: 'execute', icon: '🗡', name: 'Merciful End', desc: 'Defenders deal +40% damage to enemies below 25% health', apply: (M) => { M.execute = (M.execute || 1) * 1.4; } },
  { id: 'vanguard', icon: '🚩', name: 'Vanguard\'s Oath', desc: 'Strike teams deal +25% damage and take 20% less on raids', apply: (M) => { M.vanguard = 1; } },
  { id: 'banner', icon: '🎖', name: 'Commander\'s Banner', desc: 'The Commander rallies twice as often, and her rally heals 50% more', apply: (M) => { M.banner = (M.banner || 1) * 2; } },
);
SHOP.push(
  { id: 'supplies', icon: '📦', name: 'Shrine Supplies', desc: 'Resources the Commander spends to equip strike teams for raids', cost: 30, grow: 1.12 },
  { id: 'mines', icon: '💥', name: 'Holy Mines', desc: 'Six blessed mines around the edge of the light: they blast nightmares that step on them', cost: 45 },
  { id: 'banner', icon: '🚩', name: 'War Banner', desc: 'A banner where you stand: defenders within 9m deal +15% damage', cost: 55 },
  { id: 'sabotage', icon: '🧨', name: 'Saboteur\'s Charm', desc: 'Every darkness construct standing right now loses half its health', cost: 35 },
  { id: 'haste', icon: '📯', name: 'Scroll of Haste', desc: 'Next wave only: every defender moves 20% faster and attacks harder', cost: 30 },
);
SK.mine = { verb: 'blown up by a holy mine' };
SK.briar = { verb: 'pricked by the Briar Ward' };
const inBanner = (p) => !!(G.def && G.def.structs && p && G.def.structs.some((S) => S.kind === 'banner' && flatDist(S.pos, p) < 9));
function buyExtra(it, at) { // the newer shop wares
  const D = G.def, C = D.crystal.pos;
  if (it.id === 'supplies') { D.supplies = (D.supplies || 0) + 1; D.suppliesSeen = true; }
  else if (it.id === 'mines') {
    const R = Math.max(8, D.dark.R - 3);
    for (let k = 0; k < 6; k++) { const ang = k / 6 * Math.PI * 2 + rand(-0.2, 0.2); makeStructure('mine', C.clone().add(tv.set(Math.cos(ang) * R, 0, Math.sin(ang) * R))); }
  } else if (it.id === 'banner') makeStructure('banner', at);
  else if (it.id === 'sabotage') { for (const k of livingConstructs()) { damage(k, k.health * 0.5, null, SK.mine); burst(centerOf(k, tC), 40, 8, [0xffd76a, 0xff6a2a], 0.6, 0.12); } }
  else if (it.id === 'haste') D.hasteWave = D.wave + 1;
  else return false;
  return true;
}
function buildExtraStruct(kind, g) {
  if (kind === 'mine') {
    g.add(mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.15, 12), std(0xb8b0a8, { r: 0.8 }), 0, 0.08, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), glow(0xffd76a, 2), 0, 0.18, 0));
    return true;
  }
  if (kind === 'banner') {
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), std(0x8a5a2a, { r: 0.8 }), 0, 1.6, 0));
    const fl = mesh(new THREE.PlaneGeometry(1, 1.3), std(0xff5a5a, { r: 0.7, side: THREE.DoubleSide, e: 0x5a1a1a, ei: 0.3 }), 0.5, 2.5, 0); g.add(fl); g.userData.flag = fl;
    g.add(mesh(GEO.star, glow(0xffd76a, 2.2), 0.5, 2.5, 0.01)).scale.setScalar(0.15);
    const zone = mesh(new THREE.RingGeometry(8.8, 9, 48), basic(0xff5a5a, { opacity: 0.4, add: true, side: THREE.DoubleSide }), 0, 0.08, 0); zone.rotation.x = -Math.PI / 2; g.add(zone);
    return true;
  }
  return false;
}
function updateExtraStruct(S) { // true when handled
  const D = G.def;
  if (S.kind === 'banner') { if (S.g.userData.flag) S.g.userData.flag.rotation.y = Math.sin(G.time * 2) * 0.3; return true; }
  if (S.kind !== 'mine') return false;
  if (S.dead || D.state !== 'fight') return true;
  const hit = G.actors.filter((o) => o.alive && isFoe(o) && !isConstruct(o) && !(o.mob && o.mob.fly) && flatDist(o.pos, S.pos) < 2 && Math.abs(o.pos.y - S.pos.y) < 2);
  if (!hit.length) return true;
  S.dead = true; scene.remove(S.g);
  for (const o of G.actors) if (o.alive && isFoe(o) && flatDist(o.pos, S.pos) < 4.5) damage(o, 70 + D.wave * 4, null, SK.mine, tB.copy(o.pos).sub(S.pos).setY(0).normalize().multiplyScalar(8).setY(6));
  boom(S.pos.clone().setY(S.pos.y + 0.5), 4.5, 0xffd76a, 0.4); burst(S.pos.clone().setY(S.pos.y + 0.5), 40, 8, [0xffd76a, 0xffffff, 0xff6a2a], 0.6, 0.12);
  play('boom', S.pos, 0.9);
  return true;
}
function defBonus(attacker, t, amt, src) { // blessings, banners, raid supplies and the like
  const D = G.def, M = D.mods, proj = src && src.speed;
  if (!isFoe(attacker) && !attacker.tower) {
    if (M.crit && Math.random() < M.crit) { amt *= 2; if (Math.random() < 0.5) burst(centerOf(t, tC), 8, 4, [0xffd76a, 0xffffff], 0.3, 0.06); }
    if (M.execute && t.health < maxHp(t) * 0.25) amt *= M.execute;
    if (inBanner(attacker.pos)) amt *= 1.15;
    if (D.hasteWave === D.wave && D.state === 'fight') amt *= 1.1;
    if (attacker.raid && attacker.raid.buff) amt *= attacker.raid.buff.dmg || 1;
  }
  if (!isFoe(t) && !t.tower) {
    if (t.raid && t.raid.buff) amt *= t.raid.buff.guard || 1;
    if (M.thorns && isFoe(attacker) && !proj && attacker.alive && !(attacker.mob && attacker.mob.boss)) damage(attacker, amt * M.thorns, null, SK.briar);
  }
  if (paladinOath(t)) amt *= 0.85;
  return amt;
}

/* ---------------- the Commander spends shrine supplies on her strike teams ---------------- */
const RAID_KIT = {
  arms: { name: 'Blessed Armaments', icon: '⚔', apply: (R) => { R.buff.dmg = (R.buff.dmg || 1) * 1.25; } },
  ofuda: { name: 'Protective Ofuda', icon: '📜', apply: (R) => { for (const m of R.members) giveWard(m, 45, 40); } },
  swift: { name: 'Swift Charms', icon: '💨', apply: (R) => { R.buff.speed = 1.2; } },
  draught: { name: 'Healing Draughts', icon: '🧪', apply: (R) => { for (const m of R.members) m.health = maxHp(m); R.buff.regen = 3; } },
};
function equipRaid(R, depth) {
  const D = G.def;
  R.buff = { dmg: 1, guard: 1 };
  if (D.mods.vanguard) { R.buff.dmg *= 1.25; R.buff.guard *= 0.8; }
  const have = D.supplies || 0;
  if (!have) {
    if (!D.supplyHint) { D.supplyHint = true; after(2, () => cmdSay('raid', 'If we had shrine supplies from the shop, I could equip strike teams properly. Think about it!')); }
    return [];
  }
  const avgHp = R.members.reduce((s, m) => s + m.health / maxHp(m), 0) / R.members.length;
  const want = [];
  if (avgHp < 0.85) want.push('draught');
  if (R.target.health > 1500) want.push('arms');
  if (depth > 12) want.push('swift');
  want.push('ofuda', 'arms', 'swift');
  const n = Math.min(have, depth > 14 || R.target.health > 2200 || D.state === 'fight' ? 2 : 1);
  const kit = [...new Set(want)].slice(0, n);
  D.supplies -= kit.length;
  for (const k of kit) RAID_KIT[k].apply(R);
  const c = D.cmdr;
  if (c && c.alive) for (const m of R.members) beam(centerOf(c, tA), centerOf(m, tD), 0xffd76a, 0.04, 0.6);
  return kit;
}

/* ---------------- kill squads: when the shrine holds too well, the darkness gets clever ---------------- */
const SQUAD_LINES = {
  warn: ['Kill squad incoming, they\'re after {t}! {i}, intercept them!', 'The nightmares are hunting {t}! {i}, cut them off!', 'I see a hunting party heading for {t}! {i}, go!'],
  warnNone: ['Kill squad heading for {t}! Everyone, watch it!'],
  retreat: ['{t}, fall back to the crystal, NOW!'],
  broken: ['The kill squad is broken! Good work!', 'Squad destroyed! They\'ll think twice next time!'],
  lost: ['They got {t}... stay together, everyone!'],
};
const sqLine = (k, v) => pick(SQUAD_LINES[k]).replace('{t}', v.t || '').replace('{i}', v.i || '');
function squadTargets() {
  const D = G.def, C = D.crystal.pos, out = [];
  for (const T of D.towers) if (T.alive) out.push({ o: T, s: 6 + flatDist(T.pos, C) * 0.4, name: 'a Star Tower' });
  for (const a of G.actors) {
    if (!a.alive || isFoe(a) || a.tower || a.benched || a.ally) continue;
    const alone = !G.actors.some((o) => o !== a && o.alive && !isFoe(o) && !o.tower && o.pos.distanceTo(a.pos) < 9);
    if (a.commander) out.push({ o: a, s: 14, name: 'the Commander' });
    else if (a.isPlayer) out.push({ o: a, s: 4 + (a.frags || 0) * 0.6, name: 'YOU' });
    else out.push({ o: a, s: (alone ? 8 : 2) + flatDist(a.pos, C) * 0.3 + (1 - a.health / maxHp(a)) * 6, name: a.name.split(' ')[0] });
  }
  return out;
}
function updateKillSquad(dt) {
  const D = G.def, S = D.squad;
  if (S) {
    S.t += dt;
    const live = S.members.filter((m) => m.alive);
    if (S.mark) S.mark.visible = S.target.alive;
    if (!live.length) {
      cmdSay('raid', sqLine('broken', {}));
      earn(30, centerOf(S.target.alive ? S.target : D.crystal, new THREE.Vector3()));
      centerMsg('✦ Kill squad destroyed! ✦', 2, '+30 coins');
      endSquad(); return;
    }
    if (!S.target.alive) {
      feed(`<b style="color:#ff5a8a">☠ The kill squad got ${S.name}!</b>`);
      cmdSay('raid', sqLine('lost', { t: S.name === 'YOU' ? 'you' : S.name }));
      endSquad(); return;
    }
    if (S.t > 90) { endSquad(); return; }
    for (const m of live) if (Math.random() < dt * 3) spawnPart(tC.set(m.pos.x, m.pos.y + m.hh + 0.5, m.pos.z), bv.set(0, 0.8, 0), 0.5, 0.12, 0xff2a4a);
    return;
  }
  if (D.state !== 'fight' || D.wave < 6 || D.squadWave === D.wave || D.fightT < 12 || D.wave === MAX_WAVE) return;
  if ((D.squadCheckT = (D.squadCheckT ?? 5) - dt) > 0) return;
  D.squadCheckT = 5;
  const T = shrineThreat(), C = D.crystal;
  const strong = C.hp > C.max * 0.6 && T.near < 8 && homeStrength(null) >= 5 && towersUp() >= 2 && (D.queue.length > 2 || T.far + T.near >= 6);
  if (DEBUG) G.sqDbg = `hp${Math.round(C.hp / C.max * 100)} near${T.near} far${T.far} home${homeStrength(null).toFixed(1)} tw${towersUp()} q${D.queue.length}`;
  if (!strong || Math.random() < 0.35) return;
  D.squadWave = D.wave;
  const cands = squadTargets().map((c) => ({ ...c, s: c.s * rand(0.7, 1.3) })).sort((x, y) => y.s - x.s);
  if (!cands.length) return;
  const tg = cands[0];
  // they come in from the gate closest to their prey
  const gate = D.gates.slice().sort((x, y) => flatDist(x.pos, tg.o.pos) - flatDist(y.pos, tg.o.pos))[0];
  const n = Math.min(7, 4 + Math.floor(D.wave / 6));
  const kinds = D.wave >= 10 ? ['stalker', 'knight', 'brute', 'stalker', 'spitter', 'hexer', 'knight'] : ['stalker', 'brute', 'stalker', 'gloom', 'hexer'];
  const members = [];
  for (let k = 0; k < n; k++) {
    const m = spawnMobAt(kinds[k % kinds.length], gate.pos.clone().add(tv.set(rand(-2.5, 2.5), 0.2, rand(-2.5, 2.5))), D.wave >= 12 && k < 2);
    members.push(m);
  }
  const Sq = { target: tg.o, name: tg.name, members, t: 0, intercept: [] };
  for (const m of members) m.squad = Sq;
  const mk = mesh(new THREE.TorusGeometry(0.9, 0.06, 6, 24), basic(0xff2a4a, { opacity: 0.9, add: true })); mk.rotation.x = Math.PI / 2;
  temp(mk, 95, (m) => { if (Sq.target.alive) m.position.set(Sq.target.pos.x, Sq.target.pos.y + (Sq.target.hh || 2) + 0.6, Sq.target.pos.z); m.rotation.z += 0.05; if (D.squad !== Sq) m.visible = false; });
  Sq.mark = mk;
  D.squad = Sq;
  D.objective = `☠ Kill squad hunting ${tg.name}!`;
  centerMsg('☠ KILL SQUAD ☠', 3, tg.name === 'YOU' ? 'A squad of nightmares is hunting YOU!' : `The nightmares are sending a squad after ${tg.name}!`);
  feed(`<b style="color:#ff5a8a">☠ A kill squad of ${n} nightmares is hunting ${tg.name}!</b>`);
  play('alarm', null, 0.6);
  // the Commander sends interceptors
  const c = D.cmdr;
  if (c && c.alive) {
    const pool = raidPool().filter((a) => a !== tg.o && a.health > maxHp(a) * 0.5).sort((x, y) => x.pos.distanceTo(gate.pos) - y.pos.distanceTo(gate.pos)).slice(0, 2);
    for (const a of pool) { a.intercept = Sq; a.ai.path = null; a.ai.repathT = 0; }
    Sq.intercept = pool;
    const tn = tg.name === 'YOU' ? 'you' : tg.name;
    cmdSay('raid', pool.length ? sqLine('warn', { t: tn, i: firstNames(pool) }) : sqLine('warnNone', { t: tn }));
    if (tg.o.ai && !tg.o.commander && !tg.o.guard) { tg.o.ai.retreat = true; after(1.2, () => cmdSay('raid', sqLine('retreat', { t: tg.name }))); }
  }
}
function endSquad() {
  const D = G.def, S = D.squad;
  if (!S) return;
  for (const m of S.members) m.squad = null;
  for (const a of S.intercept) { a.intercept = null; if (a.ai) { a.ai.path = null; a.ai.repathT = 0; } }
  if (S.mark) S.mark.visible = false;
  if (D.objective && D.objective.startsWith('☠ Kill squad')) D.objective = '';
  D.squad = null;
}
function squadCentre(S) {
  const live = S.members.filter((m) => m.alive);
  if (!live.length) return S.target.pos.clone();
  const c = new THREE.Vector3(); for (const m of live) c.add(m.pos); return c.divideScalar(live.length);
}
function leaderAscend(a) { // the coven's leader refuses to fall: her second phase
  if (a.char.id === 'paladin') { paladinAscend(a); return; }
  a.leaderPhase = 2;
  a.health = a.char.hp;
  a.darkForm = true;
  a.dmgMul *= 1.15;
  a.novaT = G.time + 6;
  a.st.burn = 0; a.st.sticky = 0; a.st.chill = 0; a.st.frozen = 0; a.st.sleep = 0;
  startTransform(a);
  const crown = new THREE.Group();
  crown.add(mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide })));
  crown.add(mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 32), basic(0xffa83a, { opacity: 0.95, add: true })));
  crown.position.set(0, 2.6, 0.3);
  a.mesh.group.add(crown);
  a.leaderCrown = crown;
  centerMsg('🌑 ECLIPSE ASCENDANT 🌑', 3.5, `${a.name} rises again at full power · PHASE 2!`);
  feed(`${nameTag(a)} refused to fall: <b style="color:#ffa83a">Phase 2</b>!`);
  chatLine(`<b style="color:${hex(a.char.accent)}">${a.char.icon} ${a.name}:</b> <i>"${a.char.quotes.phase2}"</i>`);
  flashLight(centerOf(a, tC), 0xffa83a, 500, 0.8);
  play('roar'); play('bigBoom', a.pos, 0.7);
}
function coronaNova(a) { // phase 2: a ring of black-sun orbs and corona fire under the girls
  const c = centerOf(a, new THREE.Vector3());
  for (let k = 0; k < 14; k++) { const ang = k / 14 * Math.PI * 2; spawnProjAt(a, SK.novaOrb, c, tv.set(Math.cos(ang), 0.05, Math.sin(ang)).multiplyScalar(SK.novaOrb.speed)); }
  for (const o of visibleFoes(a, 40).slice(0, 4)) telegraph(o.pos.clone(), 3, 1.4, 40, a, { color: 0xffa83a, src: SK.corona });
  ring(a.pos, 0xffa83a, 1, 12, 0.7); boom(c, 4, 0xffa83a, 0.4);
  play('boom', a.pos, 0.9);
}
function rivalAura(a, dt) { // every rival carries a pocket of the Queen's darkness with her
  const R = a.leaderPhase === 2 ? 9.5 : a.char.leader ? 7.5 : a.darkForm ? 6.5 : 5;
  if (!a.darkAura) {
    const g = new THREE.Group();
    const holy = a.char.id === 'paladin'; // Gloria's aura burns with zealous light instead of darkness
    g.add(mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: holy ? 0xfff0b0 : 0x14001e, transparent: true, opacity: holy ? 0.12 : 0.22, depthWrite: false, side: THREE.DoubleSide })));
    const rim = mesh(new THREE.TorusGeometry(1, 0.02, 6, 48), basic(a.char.accent, { opacity: 0.5, add: true })); rim.rotation.x = Math.PI / 2; rim.position.y = -0.95; g.add(rim);
    g.position.y = 1;
    a.mesh.group.add(g);
    a.darkAura = g;
  }
  const s = R / (a.mesh.group.scale.x || 1);
  a.darkAura.scale.setScalar(s * (1 + Math.sin(G.time * 3) * 0.03));
  a.darkAura.visible = a.mesh.group.visible;
  if (Math.random() < dt * 25) { const ang = rand(0, Math.PI * 2); spawnPart(tC.set(a.pos.x + Math.cos(ang) * R, a.pos.y + rand(0, 2.5), a.pos.z + Math.sin(ang) * R), bv.set(-Math.cos(ang) * 1.5, 0.6, -Math.sin(ang) * 1.5), 0.8, 0.12, pick([0x14001e, 0x3a0a5a, a.char.accent])); }
  if ((a.auraTick = (a.auraTick || 0) - dt) > 0) return;
  a.auraTick = 0.5;
  for (const o of G.actors) {
    if (!isEnemy(a, o) || o.tower || o.mob || o.pos.distanceTo(a.pos) > R) continue;
    o.auraT = G.time + 0.6;
    damage(o, a.leaderPhase === 2 ? 2.5 : 1.5, a, a.char.id === 'paladin' ? SK.holyAura : SK.darkAura);
  }
}
function spawnRival(opts = {}) {
  const D = G.def;
  const mine = G.player.char.id, all = Object.keys(RIVALS).filter((id) => id !== mine && !RIVALS[id].leader);
  const pool = all.filter((id) => !D.rivalsUsed.includes(id));
  const id = opts.id || pick(pool.length ? pool : all);
  if (!D.rivalsUsed.includes(id)) D.rivalsUsed.push(id);
  const base = RIVALS[id], R = base;
  const pair = (opts.hpFrac || ((RIVAL_WAVES[D.wave] || 1) > 1 ? 0.75 : 1)) * (opts.leader ? 1.25 : 1); // when two show up together, each is a little frailer
  const hp = Math.round(base.hp * 4.5 * pair * (0.5 + 0.5 * Math.min(1, D.crowd)) * D.hpMul * (1 + 0.045 * Math.max(0, D.wave - 1)));
  const c = { ...base, rival: true, hp, speed: base.speed * 1.05 };
  const a = makeActor(c, false);
  Object.assign(a, { team: 'dark', rival: true, isBoss: true, dmgMul: Math.min(1.1, 0.78 + 0.015 * D.wave), wardT: 8, darkForm: false, leaderPhase: opts.leader && !opts.revived ? 1 : 0 });
  a.ai.diff = DIFFS.hard;
  // a dark aura ring at her feet so she reads as a villain at a glance
  const aura = mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 32), basic(R.accent, { opacity: 0.8, add: true }), 0, 0.06, 0); aura.rotation.x = Math.PI / 2;
  a.mesh.group.add(aura);
  a.aura = aura;
  if (id === 'paladin') D.paladin = a;
  G.actors.push(a);
  spawnActor(a);
  a.pos.copy(opts.at || gatePos()).add(tv.set(rand(-1.5, 1.5), 0.1, rand(-1.5, 1.5)));
  a.yaw = Math.atan2(a.pos.x - D.crystal.pos.x, a.pos.z - D.crystal.pos.z);
  a.protect = 1.5;
  giveWard(a, Math.round(hp * 0.2), 8);
  const ctr = centerOf(a, new THREE.Vector3());
  burst(ctr, 80, 9, [R.color, R.accent, 0x111111, 0xffffff], 1, 0.16);
  ring(a.pos, R.accent, 0.5, 8, 0.8);
  const pillar = mesh(new THREE.CylinderGeometry(1.2, 1.2, 40, 20, 1, true), basic(R.accent, { opacity: 0.5, add: true, side: THREE.DoubleSide }), a.pos.x, a.pos.y + 20, a.pos.z);
  temp(pillar, 1.2, (m, f) => { m.material.opacity = 0.5 * (1 - f); m.scale.set(1 - f * 0.7, 1, 1 - f * 0.7); });
  if (opts.revived) feed(`The Queen dragged ${nameTag(a)} back from defeat!`);
  else if (opts.leader) {
    centerMsg(`⚠ ${a.name} ⚠`, 3.5, id === 'paladin' ? `${R.title} · the coven's zealot has come to purge the shrine!` : `${R.title} · the rivals' leader has come for the shrine herself!`);
    feed(`The leader of the rival coven, ${nameTag(a)}, has arrived!`);
  } else {
    centerMsg(`⚠ ${a.name} ⚠`, 3, `${R.title} · a rival magical girl has appeared!`);
    feed(`Rival magical girl ${nameTag(a)} has entered the battlefield!`);
  }
  say(a, opts.revived ? 'transform' : 'intro', 400);
  play('roar');
  play('transform', a.pos, 0.6);
  return a;
}
function rivalTick(a, dt) {
  const D = G.def;
  // if she's the last foe standing for too long, she retreats so the wave can't stall forever
  a.loneT = !D.queue.length && !G.actors.some((o) => o.mob && o.alive && !o.mob.construct) ? (a.loneT || 0) + dt : 0;
  if (a.loneT > 45 && a.st.transforming <= 0) {
    burst(centerOf(a, tC), 60, 8, [a.color, a.char.accent, 0x111111], 0.8, 0.14);
    ring(a.pos, a.char.accent, 0.5, 6, 0.6);
    play('blink', a.pos);
    chatLine(`<b style="color:${hex(a.color)}">${a.char.icon} ${a.name}:</b> <i>"Hmph. This isn't over. I'll be back for that crystal!"</i>`);
    centerMsg(`${a.name} retreated!`, 2.5, 'She escaped through a portal... no reward this time.');
    a.alive = false; a.eliminated = true; a.mesh.group.visible = false; a.remove = true;
    return;
  }
  a.wardT -= dt;
  if (a.wardT <= 0) { // a fresh dark ward every so often
    a.wardT = a.darkForm ? 10 : 14;
    giveWard(a, Math.round(a.char.hp * 0.1), 6);
    ring(a.pos, a.char.accent, 0.5, 3, 0.5);
  }
  if (a.char.id === 'clock' && !a.rewound && a.health < a.char.hp * 0.3 && a.st.transforming <= 0) { // Rewind
    a.rewound = true;
    a.health = Math.max(a.health, a.char.hp * 0.6);
    a.st.burn = 0; a.st.sticky = 0;
    for (let k = 0; k < 3; k++) ring(a.pos, 0xffd76a, 0.3 + k, 5 + k * 2, 0.8, 0.5 + k * 0.5);
    burst(centerOf(a, tC), 80, 8, [0xffd76a, 0xffffff, 0xc8a040], 1, 0.14);
    chatLine(`<b style="color:${hex(a.char.accent)}">${a.char.icon} ${a.name}:</b> <i>"Ufufu~ Let's rewind that, shall we?"</i>`);
    centerMsg('⏱ REWIND ⏱', 1.8, `${a.name} turned back her own clock!`);
    playAt('rewind', a, 1.5);
  }
  if (a.char.id === 'fallen' && !a.grounded && a.vel.y < -3 && a.st.pound <= 0) a.vel.y = -3; // glides on black wings
  rivalAura(a, dt);
  if (a.leaderPhase === 1 && G.time > (a.rallyT || 0)) { // the leader rallies her coven and the nightmares around her
    a.rallyT = G.time + 12;
    for (const o of G.actors) if (o !== a && o.alive && isFoe(o) && !(o.mob && o.mob.boss) && o.pos.distanceTo(a.pos) < 20) o.st.empower = Math.max(o.st.empower, 6);
    ring(a.pos, a.char.accent, 1, 20, 0.8);
  }
  if (a.leaderPhase === 2 && a.st.transforming <= 0 && G.time > a.novaT) { a.novaT = G.time + (a.char.id === 'paladin' ? 9 : 10); if (a.char.id === 'paladin') unholySmite(a); else coronaNova(a); }
  if (a.leaderCrown) a.leaderCrown.rotation.z = G.time;
  if (!a.darkForm && !a.leaderPhase && a.health < a.char.hp * 0.5 && a.st.transforming <= 0 && a.st.frozen <= 0) {
    a.darkForm = true;
    startTransform(a);
  }
  if (a.aura) { a.aura.rotation.z = G.time * 2; a.aura.scale.setScalar(1 + Math.sin(G.time * 5) * 0.1 + (a.darkForm ? 0.4 : 0)); }
  if (Math.random() < dt * (a.darkForm ? 20 : 8)) spawnPart(tC.set(a.pos.x + rand(-0.5, 0.5), a.pos.y + rand(0.2, 1.8), a.pos.z + rand(-0.5, 0.5)), bv.set(0, 1.2, 0), 0.7, 0.08, pick([a.char.accent, 0x1a0a1e, a.color]));
}
function rivalDeath(v, killer, env) {
  if ((!killer || killer === v) && v.lastAttacker && G.time - v.lastAttackT < 6) killer = v.lastAttacker;
  const hero = killer && !isFoe(killer) && !killer.tower && killer.char ? killer : null;
  if (hero) { hero.frags++; hero.ult = Math.min(100, hero.ult + 30); onKill(hero, v); say(hero, 'kill', 900); }
  const how = env === 'void' ? 'knocked rival' : 'defeated rival';
  feed(`${hero ? nameTag(hero) : 'The girls'} ${how} ${nameTag(v)}!`);
  const C = G.def.crystal, ruin = G.def.towers.find((T) => !T.alive);
  C.hp = Math.min(C.max, C.hp + 200);
  earn(35 * modVal('bounty'), centerOf(v, new THREE.Vector3()));
  if (ruin) reviveTower(ruin, 0.6);
  centerMsg(`✦ ${v.name} defeated! ✦`, 2.5, ruin ? 'Her dark magic fades... the crystal recovers and a Star Tower is restored!' : 'Her dark magic fades... the crystal recovers.');
  say(v, 'death');
  const c = centerOf(v, new THREE.Vector3());
  burst(c, 120, 12, [v.color, v.char.accent, 0x111111, 0xffffff], 1.3, 0.2, 0.4);
  boom(c, 4, v.char.accent, 0.5);
  flashLight(c, v.char.accent, 300, 0.5);
  play('bigBoom', v.pos, 0.8);
  play('death', v.pos);
  v.st = newStatus();
  v.eliminated = true;
  v.mesh.group.visible = false;
  v.remove = true;
}
/* --- Hikari Dawnstar: the legendary first magical girl answers the shrine's call on the final wave --- */
const DAWN = {
  id: 'dawn', name: 'Hikari Dawnstar', title: 'The First Magical Girl', icon: '☀', style: 'dawn',
  color: 0xffd76a, hair: 0xfff2c8, outfit: 0xffffff, accent: 0xffc83a, hp: 1400, speed: 1.2,
  main: { name: 'Prism Lance', kind: 'proj', rate: 0.36, dmg: 26, speed: 50, size: 0.5, splash: 14, radius: 2.6, knock: 2, homing: 2.2, life: 3, vis: 'shard', color: 0xfff4c0, verb: 'purified', fx: 'stardust', pref: 14 },
  quotes: {
    intro: 'Girls, you held on so bravely. Now, let me shine with you!',
    kill: ['Be purified!', 'Return to the light.', 'Dawn always comes.'],
    death: ['I... need a moment... keep fighting!', 'Don\'t give up, I\'ll be right back!'],
  },
};
SK.judgment = { verb: 'judged' };
SK.dawnBreak = { verb: 'purified' };
const DAWN_PC = { // the secret playable Hikari: a little tamer than the real thing, but only a little
  ...DAWN, hp: 400, speed: 1.3,
  main: { ...DAWN.main, desc: 'a fan of three homing prism lances that burst into light', fan: 3, fanSpread: 0.1, dmg: 24, rate: 0.26, size: 0.36, splash: 14, radius: 3, sfx: 'starShot' },
  off: { name: 'Judgment', cd: 4, desc: 'pillars of light crash down where you aim, and on up to two enemies near it' },
  def: { name: 'Sanctuary', cd: 8, desc: 'heal 60 HP and ward yourself and every ally within 15m', descDM: 'heal 60 HP and ward yourself, blasting nearby enemies away' },
  ult: { name: 'Prism Ray', desc: 'a colossal rainbow beam sweeps across where you aim, then a storm of feathers' },
  passive: { name: 'Wings of Dawn', desc: 'you glide when falling and regenerate 8 HP a second' },
  passive2: { name: 'The First Magical Girl', desc: 'you deal 50% more damage, take 40% less, and your skills and ultimate recharge far faster' },
  quotes: { ...DAWN.quotes, ult: 'Every colour of the dawn... PRISM RAY!', transform: 'Light of the very first dawn... SERAPH FORM!' },
};
CHAR_BY_ID.dawn = DAWN_PC;
SKILL_FN.dawn = {
  off(a) {
    const at = aimPoint(a, 60);
    const spots = [at, ...G.actors.filter((o) => isEnemy(a, o) && flatDist(o.pos, at) < 9).sort((x, y) => flatDist(x.pos, at) - flatDist(y.pos, at)).slice(0, 2).map((o) => o.pos.clone())];
    for (const p of spots) { telegraph(p, 3.2, 0.7, 60, a, { color: 0xffe08a, src: SK.judgment }); after(0.7, () => lightPillar(p, 1.8, 0.7)); }
    playAt('zone', a, 0.6);
  },
  def(a) {
    for (const o of G.actors) {
      if (!o.alive || isEnemy(a, o) || o.tower || o.pos.distanceTo(a.pos) > 15) continue;
      healActor(o, 60); giveWard(o, 30, 6, 60);
      if (o !== a) beam(centerOf(a, tA), centerOf(o, tD), 0xffe08a, 0.05, 0.5);
    }
    if (!G.def) for (const o of G.actors) if (isEnemy(a, o) && o.pos.distanceTo(a.pos) < 6) { damage(o, 15, a, SK.judgment, tB.copy(o.pos).sub(a.pos).setY(0).normalize().multiplyScalar(12).setY(5)); o.grounded = false; }
    ring(a.pos, 0xffe08a, 0.5, 6, 0.8);
    const dome = mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), basic(0xffe08a, { opacity: 0.3, add: true, side: THREE.DoubleSide }), a.pos.x, a.pos.y, a.pos.z);
    temp(dome, 1.4, (m, f) => { m.scale.setScalar(1 + f * 14); m.material.opacity = 0.3 * (1 - f); });
    playAt('heal', a, 0.8);
  },
  ult(a) {
    const eye = centerOf(a, new THREE.Vector3()).setY(a.pos.y + 2.5);
    hikariPrism(a, eye, 80, aimPoint(a, 70));
    after(1.0, () => { if (a.alive) hikariFeathers(a, centerOf(a, new THREE.Vector3()).setY(a.pos.y + 3), 18); });
  },
};
BOT_SKILL.dawn = { off: (b, d) => d < 45, def: (b, d, hurt) => hurt && b.health < maxHp(b) * 0.6, ult: (b, d) => d < 50 };
function spawnDawn() {
  const D = G.def;
  if (G.actors.some((a) => a.ally) || G.def.dawnFallen || G.player.char.id === 'dawn') return;
  const a = makeActor(DAWN, false);
  Object.assign(a, { team: 'light', ally: true, sanctT: 4, judgeT: 3, breakT: 12, hover: 0, prismT: 5, featherT: 9 });
  a.mesh.group.traverse((o) => { if (o.isMesh) o.material.fog = false; });
  G.actors.push(a);
  spawnActor(a);
  a.pos.copy(D.crystal.pos).add(tv.set(0, 6, 3));
  a.protect = 2;
  const p = a.pos.clone();
  const pillar = mesh(new THREE.CylinderGeometry(2.2, 2.2, 80, 24, 1, true), basic(0xffe08a, { opacity: 0.7, add: true, side: THREE.DoubleSide }), p.x, p.y + 30, p.z);
  temp(pillar, 2, (m, f) => { m.material.opacity = 0.7 * (1 - f); m.scale.set(1 + f, 1, 1 + f); });
  burst(p, 200, 14, [0xffe08a, 0xffffff, 0xfff4c0, 0xff9ad0], 1.6, 0.18);
  ring(D.crystal.pos, 0xffd76a, 0.5, 20, 1.4);
  flashLight(p, 0xffe08a, 600, 1);
  play('transform'); play('heal');
  $('flash').style.transition = 'none'; $('flash').style.opacity = 0.8;
  requestAnimationFrame(() => { $('flash').style.transition = 'opacity 1.2s'; $('flash').style.opacity = 0; });
  if (D.dark) D.dark.floor = 16; // her light pushes the darkness back for the final battle
  centerMsg('☀ HIKARI DAWNSTAR ☀', 4, 'The First Magical Girl has arrived and pushes back the darkness!');
  feed(`${nameTag(a)} <b style="color:#ffd76a">has joined the battle!</b>`);
  say(a, 'intro', 600);
  for (const o of G.actors) if (!isFoe(o) && o.alive && o !== a) { healActor(o, 100); giveWard(o, 40, 8); }
  D.crystal.hp = Math.min(D.crystal.max, D.crystal.hp + 500);
}
function dawnUpdate(a, dt) {
  const D = G.def, S = a.st;
  S.form = Math.max(S.form, 5); // permanently in her radiant form
  S.charm = 0; S.frozen = 0; S.sticky = 0;
  a.sanctT -= dt; a.judgeT -= dt; a.breakT -= dt; a.hover += dt; a.prismT -= dt; a.featherT -= dt;
  const queen = G.actors.find((o) => o.mob && o.mob.boss && o.alive);
  if (a.clashing) { a.mesh.formParts.visible = true; return; } // pouring everything into the Dawnstar Cannon
  a.cannonT = (a.cannonT ?? 10) - dt;
  if (queen && !queen.cocoon && !(queen.spawnT > 0) && !D.clash && a.cannonT <= 0 && queen.pos.distanceTo(a.pos) < 70) { a.cannonT = 26; startClash(a, queen); return; }
  const foes = G.actors.filter((o) => isFoe(o) && o.alive && !(o.spawnT > 0));
  a.mesh.formParts.visible = true;
  if (a.prismT <= 0 && foes.length) { a.prismT = 8; hikariPrism(a, centerOf(a, new THREE.Vector3()), 70); chatLine(`<b style="color:#ffd76a">☀ Hikari Dawnstar:</b> <i>"PRISM RAY!"</i>`); }
  if (a.featherT <= 0 && foes.length) { a.featherT = 13; hikariFeathers(a, centerOf(a, new THREE.Vector3()).setY(a.pos.y + 2), 20); }
  // pick a target: rivals guarding a cocoon, then the Queen, then whatever is nearest the crystal
  let tgt = null, bd = 1e9;
  for (const o of foes) {
    if (o.cocoon) continue;
    let sc = o.pos.distanceTo(a.pos) + flatDist(o.pos, D.crystal.pos) * 0.5;
    if (o.rival) sc *= 0.4; else if (o.mob.boss) sc *= 0.5; else if (o.mob.mini) sc *= 0.6;
    if (sc < bd) { bd = sc; tgt = o; }
  }
  // hover above and behind the fight
  const anchor = tgt ? tgt.pos : D.crystal.pos;
  const ang = a.hover * 0.4;
  const gx = anchor.x + Math.cos(ang) * 9, gz = anchor.z + Math.sin(ang) * 9;
  const gy = Math.max(groundAt(gx, gz, anchor.y + 6) ?? anchor.y, anchor.y) + 4.5 + Math.sin(a.hover * 2) * 0.4;
  const want = tC.set(gx - a.pos.x, gy - a.pos.y, gz - a.pos.z);
  if (want.length() > 11) want.setLength(11);
  a.vel.lerp(want, Math.min(1, dt * 2));
  a.pos.addScaledVector(a.vel, dt);
  a.grounded = false;
  if (tgt) {
    const aim = centerOf(tgt, new THREE.Vector3());
    const eye = centerOf(a, new THREE.Vector3()).setY(a.pos.y + 1.5);
    a.yaw = Math.atan2(-(aim.x - a.pos.x), -(aim.z - a.pos.z));
    a.pitch = Math.atan2(aim.y - eye.y, flatDist(aim, eye));
    if (a.cd <= 0) {
      a.cd = DAWN.main.rate;
      const dir = aim.sub(eye).normalize();
      for (const s of [-0.08, 0.08]) spawnProjAt(a, DAWN.main, eye.clone().addScaledVector(dir, 0.6), tB.copy(dir).applyAxisAngle(THREE.Object3D.DEFAULT_UP, s).multiplyScalar(DAWN.main.speed));
      if (Math.random() < 0.3) play('pop', a.pos, 0.4);
      beam(eye, eye.clone().addScaledVector(dir, 3), 0xfff4c0, 0.12, 0.08);
    }
  }
  if (a.judgeT <= 0 && foes.length) { // Judgment: pillars of light on the thickest crowds
    a.judgeT = 6;
    const picks = [...foes].sort((x, y) => (y.rival || y.mob.boss ? 1 : 0) - (x.rival || x.mob.boss ? 1 : 0) || flatDist(x.pos, D.crystal.pos) - flatDist(y.pos, D.crystal.pos)).slice(0, 3);
    for (const o of picks) { const at = o.pos.clone(); telegraph(at, 3.5, 0.9, 80, a, { color: 0xffe08a, src: SK.judgment }); after(0.9, () => lightPillar(at, 2, 0.8)); }
    play('zone', a.pos, 0.6);
  }
  if (a.sanctT <= 0) { // Sanctuary: heal and ward every girl nearby and mend the crystal
    a.sanctT = 10;
    for (const o of G.actors) {
      if (isFoe(o) || !o.alive || o === a || o.pos.distanceTo(a.pos) > 26) continue;
      healActor(o, 45); giveWard(o, 35, 6, 70);
      beam(centerOf(a, tA), centerOf(o, tD), 0xffe08a, 0.06, 0.5);
    }
    D.crystal.hp = Math.min(D.crystal.max, D.crystal.hp + 150);
    healActor(a, 150);
    ring(a.pos, 0xffe08a, 0.5, 8, 0.8);
    const dome = mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), basic(0xffe08a, { opacity: 0.3, add: true, side: THREE.DoubleSide }), a.pos.x, a.pos.y - 4, a.pos.z);
    temp(dome, 1.6, (m, f) => { m.scale.setScalar(2 + f * 24); m.material.opacity = 0.3 * (1 - f); });
    play('heal', a.pos, 0.7);
  }
  if (queen && queen.cocoon && a.breakT > 12) a.breakT = 12; // she charges Dawn Break to free the girls from a cocoon stalemate
  if (a.breakT <= 0 && queen) { // Dawn Break: shatter wards, crack the cocoon and scorch the Queen
    a.breakT = 30;
    const qc = centerOf(queen, new THREE.Vector3());
    const pillar = mesh(new THREE.CylinderGeometry(3, 3, 80, 24, 1, true), basic(0xfff4c0, { opacity: 0.85, add: true, side: THREE.DoubleSide }), qc.x, qc.y + 30, qc.z);
    temp(pillar, 1.4, (m, f) => { m.material.opacity = 0.85 * (1 - f); m.scale.set(1 - f * 0.6, 1, 1 - f * 0.6); });
    beam(centerOf(a, tA), qc, 0xffffff, 0.3, 0.8);
    flashLight(qc, 0xffe08a, 600, 0.8);
    for (const o of foes) if (o.pos.distanceTo(queen.pos) < 25) { o.st.shield = 0; o.st.empower = 0; }
    if (queen.cocoon) breakCocoon(queen, 'Hikari\'s Dawn Break');
    damage(queen, queen.char.hp * 0.05, a, SK.dawnBreak);
    centerMsg('☀ DAWN BREAK ☀', 2, 'Hikari strips away the darkness!');
    chatLine(`<b style="color:#ffd76a">☀ Hikari Dawnstar:</b> <i>"Darkness, BE GONE! DAWN BREAK!"</i>`);
    play('bigBoom', queen.pos, 0.8);
  }
  // her presence inspires the girls around her
  for (const o of G.actors) if (!isFoe(o) && o.alive && o !== a && o.pos.distanceTo(a.pos) < 16 && o.st.valor <= 0.1) { o.st.valor = 0.3; o.st.valorMul = Math.max(o.st.valorMul || 1, 1.2); }
  if (Math.random() < dt * 15) spawnPart(tC.set(a.pos.x + rand(-0.6, 0.6), a.pos.y + rand(0.3, 2), a.pos.z + rand(-0.6, 0.6)), bv.set(0, -0.6, 0), 0.9, 0.07, pick([0xffe08a, 0xffffff, 0xfff4c0]));
}
function flyUpdate(m, tgt, dt, shootAt) {
  const d = m.mob, C = G.def.crystal;
  m.ai.orbit = (m.ai.orbit ?? rand(0, 6)) + dt * 0.6;
  const anchor = tgt ? tgt.pos : C.pos;
  const r = tgt ? 7 : 10, h = tgt ? 4 : 6;
  const goal = tC.set(anchor.x + Math.cos(m.ai.orbit) * r, anchor.y + h + Math.sin(G.time * 2 + m.ai.orbit) * 0.6, anchor.z + Math.sin(m.ai.orbit) * r);
  const sp = RUN_SPEED * m.char.speed * (m.st.soak > 0 ? 0.75 : 1) * (m.st.empower > 0 ? 1.25 : 1) * (m.st.charm > 0 ? 0.3 : 1);
  const want = goal.sub(m.pos);
  if (want.length() > sp) want.setLength(sp);
  m.vel.lerp(want, Math.min(1, dt * 2.5));
  m.pos.addScaledVector(m.vel, dt);
  m.grounded = false;
  const aimP = tgt ? centerOf(tgt, tD) : C.center;
  m.yaw = Math.atan2(-(aimP.x - m.pos.x), -(aimP.z - m.pos.z));
  if (m.pos.distanceTo(aimP) < d.range && m.st.charm <= 0) {
    const eye = centerOf(m, tA);
    const dir = tB.copy(aimP).sub(eye), len = dir.length();
    if (rayWorld(eye, dir.divideScalar(len), len) >= len - 1.5) shootAt(aimP.clone());
  }
}
function mobUpdate(m, dt) {
  const ai = m.ai, d = m.mob, D = G.def, C = D.crystal;
  if (m.spawnT > 0) { m.spawnT -= dt; if (d.queen) queenGlide(m, 0, 0, dt); else if (!d.fly) stepActor(m, 0, 0, false, dt); return; }
  ai.thinkT -= dt; ai.repathT -= dt; ai.shotT -= dt; m.cdA -= dt; m.cdB -= dt; m.cdC -= dt;
  if (m.elite && (m.eliteT -= dt) <= 0) { // elites periodically re-ward themselves
    m.eliteT = 10;
    giveWard(m, Math.round(m.char.hp * 0.2), 5);
    ring(m.pos, 0xffd76a, 0.5, 2.5, 0.5);
  }
  if (d.construct) { constructUpdate(m, dt); return; }
  if (d.totem) { totemUpdate(m, dt); return; }
  if (m.st.frozen > 0 || m.st.sleep > 0) { // frozen solid or fast asleep: no thinking, no moving
    if (d.fly) { m.vel.multiplyScalar(0.9); m.pos.addScaledVector(m.vel, dt); } else stepActor(m, 0, 0, false, dt);
    return;
  }
  if (d.queen && m.clashing) { queenGlide(m, 0, 0, dt); return; } // locked in the beam struggle
  if (d.queen) queenSky(m, dt);
  if (d.boss && bossAbilities(m, dt)) { m.vel.x = 0; m.vel.z = 0; if (d.queen) queenGlide(m, 0, 0, dt); else stepActor(m, 0, 0, false, dt); return; }
  if (d.mini) miniAbilities(m, dt);
  const mul = m.dmgMul * (m.st.empower > 0 ? 1.35 : 1);
  if (m.fuseT > 0) {
    m.fuseT -= dt;
    m.flash = Math.floor(m.fuseT * 16) % 2;
    m.vel.x *= 0.8; m.vel.z *= 0.8;
    stepActor(m, 0, 0, false, dt);
    if (m.fuseT <= 0) bomberBlast(m);
    return;
  }
  if (m.windT > 0) { // brute winding up a charge
    m.windT -= dt;
    m.flash = 0.6;
    if (Math.random() < dt * 30) spawnPart(tC.set(m.pos.x + rand(-1, 1), m.pos.y + 0.1, m.pos.z + rand(-1, 1)), bv.set(0, 2, 0), 0.4, 0.1, 0xff8a2a);
    stepActor(m, 0, 0, false, dt);
    if (m.windT <= 0) { m.rushT = 0.8; m.rushHit = new Set(); play('dash', m.pos, 0.8); }
    return;
  }
  if (m.rushT > 0) {
    m.rushT -= dt;
    m.vel.x = m.rushDir.x * 21; m.vel.z = m.rushDir.z * 21;
    m.vel.y -= GRAVITY * dt;
    for (let k = 0; k < 6; k++) moveActor(m, dt / 6);
    spawnPart(centerOf(m, tC), bv.set(0, 0.5, 0), 0.5, 0.18, pick([0xff8a2a, 0x3a1a5a]));
    for (const o of G.actors) {
      if (isFoe(o) || !o.alive || m.rushHit.has(o) || o.pos.distanceTo(m.pos) > 2.2) continue;
      m.rushHit.add(o);
      damage(o, 30 * mul, m, SK.charge, tB.copy(m.rushDir).multiplyScalar(14).setY(7));
      o.grounded = false;
    }
    const T = nearestTower(m.pos, 2.4);
    if (T && !m.rushHit.has(T)) { m.rushHit.add(T); damage(T, 90 * mul, m, SK.charge); m.rushT = 0; }
    if (Math.hypot(m.vel.x, m.vel.z) < 5) m.rushT = 0; // hit a wall
    return;
  }
  if (m.st.charm > 0 && !d.fly) { const [wx, wz] = charmWish(m); stepActor(m, wx, wz, false, dt); return; }
  const eye = eyeOf(m, tA);
  eye.y = m.pos.y + m.hh * 0.8;
  if (ai.thinkT <= 0) {
    ai.thinkT = rand(0.25, 0.4);
    let best = null, bd = d.queen ? (m.qAir ? 45 : 20) : d.boss ? 9 : d.fly ? 16 : d.ranged ? 16 : 10;
    for (const o of G.actors) {
      if (isFoe(o) || !o.alive || o.st.invis > 0) continue;
      const dd = o.pos.distanceTo(m.pos);
      if (dd < bd && canSee(eye, o)) { bd = dd; best = o; }
    }
    if (m.role === 'rush') best = best && bd < 3.2 + m.hr && !best.tower ? best : null; // only swats at whatever blocks the way
    else if (m.role === 'hunt') { // magical girls are the prey: the hurt and the lonely first
      let bs = Infinity; best = null;
      for (const o of G.actors) {
        if (isFoe(o) || !o.alive || o.tower || o.st.invis > 0) continue;
        const dd = o.pos.distanceTo(m.pos);
        if (dd > 55) continue;
        const sc = dd * (0.45 + 0.55 * o.health / maxHp(o)) * (o.isPlayer ? 0.85 : 1) * (dd < 16 || canSee(eye, o) ? 1 : 1.6);
        if (sc < bs) { bs = sc; best = o; }
      }
    } else if (d.bomb || m.role === 'siege') best = nearestTower(m.pos, 140) || (best && bd < 6 ? best : null);
    else {
      const T = nearestTower(m.pos, D.event && D.event.id === 'siege' ? 32 : d.siege ? 18 : d.fly ? 22 : 9);
      if (T && (!best || (d.siege && flatDist(T.pos, m.pos) < bd + 4))) best = T;
    }
    if (m.squad && m.squad.target.alive && !(best && !best.tower && best !== m.squad.target && best.pos.distanceTo(m.pos) < 4)) best = m.squad.target; // a kill squad keeps its eyes on the prize
    ai.target = best;
  }
  const tgt = ai.target && ai.target.alive && ai.target.st.invis <= 0 ? ai.target : null;
  const reach = (d.reach || 1.2) + m.hr + (tgt && tgt.tower ? 0.5 : 0);
  let wx = 0, wz = 0, jump = false;
  const face = (x, z) => { m.yaw = Math.atan2(-(x - m.pos.x), -(z - m.pos.z)); };
  const shootAt = (p) => {
    if (ai.shotT > 0) return;
    ai.shotT = d.rate * rand(0.8, 1.2) * (m.enraged ? 0.7 : 1);
    const base = d.boss ? SK.queenOrb : d.batty ? SK.batBolt : d.fly ? SK.wispBolt : d.spit ? SK.acid : d.mend ? SK.weaveBolt : SK.darkOrb;
    const cfg = { ...base, dmg: base.dmg * mul };
    const from = d.fly ? centerOf(m, new THREE.Vector3()) : eye.clone();
    const dir = tB.copy(p).sub(from).normalize();
    if (d.spit) { // a lobbed arc of acid
      const fl = Math.hypot(p.x - from.x, p.z - from.z), tt = fl / cfg.speed;
      const v = new THREE.Vector3((p.x - from.x) / tt, (p.y - from.y) / tt + 0.5 * GRAVITY * cfg.grav * tt, (p.z - from.z) / tt);
      spawnProjAt(m, { ...cfg, lift: 0 }, from.clone().add(tv.set(0, 0.3, 0)), v);
      play('bubble', m.pos, 0.6);
      return;
    }
    const spread = d.robe ? [-0.13, 0, 0.13] : [0];
    for (const s of spread) {
      const v = tC.copy(dir).applyAxisAngle(THREE.Object3D.DEFAULT_UP, s);
      spawnProjAt(m, cfg, from.clone().addScaledVector(v, m.hr + 0.3), v.multiplyScalar(cfg.speed));
    }
    if (d.boss) for (let k = 0, n = m.enraged ? 16 : 10; k < n; k++) { // radial burst
      const a = (k / n) * Math.PI * 2;
      spawnProjAt(m, cfg, d.queen ? m.pos.clone().add(tv.set(Math.cos(a) * 3.5, 1.4, Math.sin(a) * 3.5)) : from.clone(), tC.set(Math.cos(a), d.queen ? (m.qAir ? -0.55 : 0) : -0.05, Math.sin(a)).normalize().multiplyScalar(cfg.speed * 0.8));
    }
    play('pop', m.pos, 0.6);
  };
  if (d.stalker) m.st.invis = (!tgt || flatDist(tgt.pos, m.pos) > 4.5) && G.time > (m.revealT || 0) ? 0.5 : 0; // unseen until it pounces
  if (d.mend && m.cdB <= 0) { // the weaver stitches her allies back together
    m.cdB = 4;
    for (const o of G.actors) if (o.alive && o.mob && o !== m && !o.mob.boss && !isConstruct(o) && o.pos.distanceTo(m.pos) < 11 && o.health < o.char.hp) { o.health = Math.min(o.char.hp, o.health + o.char.hp * 0.12); beam(centerOf(m, tA), centerOf(o, tD), 0x9aff6a, 0.04, 0.4); }
    ring(m.pos, 0x9aff6a, 0.5, 11, 0.5);
  }
  if (d.fly) { flyUpdate(m, tgt, dt, shootAt); return; }
  const melee = (hitCrystal) => {
    if (m.cd > 0) return;
    m.cd = d.rate * (m.enraged ? 0.75 : 1);
    if (d.bomb) { m.fuseT = 0.55; play('alarm', m.pos, 0.7); return; }
    if (d.boss) { // the scepter comes down: a ground-shaking slam
      ring(m.pos, 0xff2a6a, 0.5, 9, 0.6); ring(m.pos, 0x9a3aff, 0.5, 6, 0.5, 0.4);
      burst(m.pos.clone().setY(m.pos.y + 0.3), 60, 10, [0x2a0a3a, 0xff2a6a, 0x9a3aff], 0.8, 0.2, 0.4);
      boom(m.pos.clone().setY(m.pos.y + 0.5), 5, 0x9a3aff, 0.4);
      play('boom', m.pos, 0.8);
      for (const o of G.actors) {
        if (isFoe(o) || !o.alive || flatDist(o.pos, m.pos) > 9 || Math.abs(o.pos.y - m.pos.y) > 5) continue;
        damage(o, d.dmg * mul, m, SK.slam, tB.copy(o.pos).sub(m.pos).setY(0).normalize().multiplyScalar(10).setY(6));
        o.grounded = false;
      }
      for (const T of D.towers) if (T.alive && flatDist(T.pos, m.pos) < 9.5) damage(T, d.dmg * mul * 2, m, SK.slam);
      if (hitCrystal) damageCrystal(d.dmg * mul);
      return;
    }
    if (hitCrystal) { damageCrystal(d.dmg * mul * 0.65); burst(C.center.clone().lerp(m.pos, 0.5), 6, 3, [0xff7ac3, 0x5a2a8a], 0.3, 0.08); }
    else if (tgt) damage(tgt, d.dmg * mul * (tgt.tower ? 1.5 : 1), m, SK.bite, tgt.tower ? null : tB.copy(tgt.pos).sub(m.pos).setY(0.3).normalize().multiplyScalar(3));
    m.mesh.body.position.z = -0.25; // lunge
  };
  const followPath = (goal) => {
    if (!ai.path || ai.pi >= ai.path.length || ai.repathT <= 0 || ai.goal !== goal) { ai.path = findPath(m.pos, goal); ai.pi = 0; ai.repathT = rand(3, 5); ai.goal = goal; }
    const node = W.nodes[ai.path[ai.pi]];
    if (node && !m.padFlight) {
      const dx = node.x - m.pos.x, dz = node.z - m.pos.z, dd = Math.hypot(dx, dz);
      if (dd < 0.9 && Math.abs(node.y - m.pos.y) < 1.6) ai.pi++;
      else { wx = dx / dd; wz = dz / dd; face(node.x, node.z); }
      if (ai.pi >= ai.path.length) { const ex = goal.x - m.pos.x, ez = goal.z - m.pos.z, el = Math.hypot(ex, ez) || 1; wx = ex / el; wz = ez / el; face(goal.x, goal.z); }
    }
  };
  if (tgt) {
    const dx = tgt.pos.x - m.pos.x, dz = tgt.pos.z - m.pos.z, dist = Math.hypot(dx, dz) || 0.001;
    face(tgt.pos.x, tgt.pos.z);
    // abilities
    if (d.pounce && !tgt.tower && dist > 2.2 && dist < 7 && m.grounded && m.cdA <= 0) {
      m.cdA = rand(3, 5);
      m.vel.set((dx / dist) * 11, 6.5, (dz / dist) * 11);
      m.grounded = false;
      play('jump', m.pos, 0.5);
    }
    if (d.charge && dist > 5 && dist < 20 && m.grounded && m.cdA <= 0) {
      m.cdA = rand(7, 10);
      m.windT = 0.75;
      m.rushDir = new THREE.Vector3(dx / dist, 0, dz / dist);
      telegraphLine(m);
      play('roar', m.pos, 0.5);
      return;
    }
    if (d.ward && m.cdC <= 0) { m.cdC = rand(8, 11); hexWard(m); }
    if (d.blink && m.cdB <= 0 && !tgt.tower && dist < 5) { m.cdB = 6; if (mobBlink(m, tgt.pos)) return; }
    const hunt = ((m.squad && tgt === m.squad.target) || m.role === 'hunt' || m.role === 'siege') && (!d.ranged || dist > d.range * 0.8);
    if ((tgt.tower && !d.ranged || hunt) && dist > 8) followPath(tgt.pos);
    else if (d.ranged && dist < d.range && !(d.boss && dist < reach)) {
      shootAt(centerOf(tgt, tD));
      if (dist < 6 && !d.boss) { wx = -dx / dist; wz = -dz / dist; }
    } else if (dist > reach) { wx = dx / dist; wz = dz / dist; }
    else melee(false);
    if (d.boss && dist < reach && !m.qAir) melee(flatDist(C.pos, m.pos) < reach + 1.5);
  } else {
    if (d.ward && m.cdC <= 0 && G.actors.some((o) => o.mob && o !== m && o.alive && o.pos.distanceTo(m.pos) < 12)) { m.cdC = rand(8, 11); hexWard(m); }
    const dc = flatDist(C.pos, m.pos), dy = Math.abs(C.pos.y - m.pos.y);
    const lineOfSight = canSee(eye, { pos: C.center.clone().setY(C.center.y - 1.1) });
    if (d.ranged && dc < d.range && (lineOfSight || m.qAir)) { face(C.pos.x, C.pos.z); shootAt(C.center); if (d.boss && dc < reach + 1.5 && !m.qAir) melee(true); }
    else if (dc < reach + 1.4 && dy < 3) { face(C.pos.x, C.pos.z); melee(true); }
    else followPath(C.pos);
  }
  if (d.queen) { // too big for corridors: she simply drifts straight at her prey
    const goal = tgt ? tgt.pos : C.pos, gx = goal.x - m.pos.x, gz = goal.z - m.pos.z, gl = Math.hypot(gx, gz) || 1;
    if (m.qAir) { // up in the sky she circles her prey at range, raining hexes down
      const want = tgt ? 15 : 17, rad = (gl - want) / 6, tang = m.qOrbit || 1;
      wx = (gx / gl) * rad + (-gz / gl) * tang * 0.8; wz = (gz / gl) * rad + (gx / gl) * tang * 0.8;
      const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
      if (Math.random() < dt * 0.15) m.qOrbit = -(m.qOrbit || 1);
    } else {
      const stop = tgt ? reach * 0.8 : reach + 1;
      if (gl > stop) { wx = gx / gl; wz = gz / gl; } else { wx = 0; wz = 0; }
    }
    queenGlide(m, wx, wz, dt);
    return;
  }
  [wx, wz] = safeDir(m, wx, wz);
  const sp = Math.hypot(m.vel.x, m.vel.z);
  if ((wx || wz) && m.grounded && sp < 0.8) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
  if (ai.stuck > 0.6) jump = true;
  if (ai.stuck > 2) { ai.stuck = 0; ai.path = null; }
  stepActor(m, wx, wz, jump, dt);
}
const QUEEN_ALT = 8;
function queenSky(m, dt) { // she soars above the battlefield, and only now and then comes down to crush
  if (m.qT === undefined) { m.qT = 1.5; m.qAir = false; m.qBase = m.pos.y; }
  if (m.cocoon) return;
  m.qT -= dt;
  if (m.qT > 0) return;
  if (m.qAir) {
    m.qAir = false; m.qDive = true; m.qT = m.eternal ? 10 : 8;
    feed('<b style="color:#ff2a6a">☠ The Nightmare Queen swoops down! Hit her while she\'s low!</b>');
    play('wind', m.pos, 0.8);
  } else {
    m.qAir = true; m.qT = m.enraged ? rand(8, 10) : rand(10, 13);
    ring(m.pos, 0x9a3aff, 0.6, 8, 0.7);
    play('wind', m.pos, 0.6);
  }
}
function queenQuake(m) { // landing from on high shakes the whole battlefield
  const D = G.def, at = m.pos.clone();
  ring(at, 0xff2a6a, 0.6, 12, 0.7); ring(at, 0x9a3aff, 0.6, 8, 0.6, 0.4);
  burst(at.clone().setY(at.y + 0.4), 70, 12, [0x2a0a3a, 0xff2a6a, 0x9a3aff], 0.9, 0.22, 0.4);
  boom(at.clone().setY(at.y + 0.5), 6, 0x9a3aff, 0.45);
  play('bigBoom', at, 0.8);
  for (const o of G.actors) {
    if (isFoe(o) || !o.alive || flatDist(o.pos, at) > 11 || Math.abs(o.pos.y - at.y) > 5) continue;
    damage(o, 45 * m.dmgMul, m, SK.slam, tB.copy(o.pos).sub(at).setY(0).normalize().multiplyScalar(12).setY(7));
    o.grounded = false;
  }
  for (const T of D.towers) if (T.alive && flatDist(T.pos, at) < 11) damage(T, 80 * m.dmgMul, m, SK.slam);
}
function queenGlide(m, wx, wz, dt) {
  const sp = RUN_SPEED * m.char.speed * (m.qAir ? 2.2 : m.qDive ? 1.6 : 1) * (m.st.charm > 0 ? 0.3 : 1) * (m.st.sticky > 0 ? 0.5 : 1);
  m.vel.x += (wx * sp - m.vel.x) * Math.min(1, dt * 2);
  m.vel.z += (wz * sp - m.vel.z) * Math.min(1, dt * 2);
  const nx = m.pos.x + m.vel.x * dt, nz = m.pos.z + m.vel.z * dt;
  const C = G.def.crystal.pos;
  if (Math.hypot(nx - C.x, nz - C.z) < 70) { m.pos.x = nx; m.pos.z = nz; }
  if (m.qBase === undefined) m.qBase = m.pos.y;
  const g = groundAt(m.pos.x, m.pos.z, m.qBase + 4);
  const gy = g === null ? C.y : g;
  m.qBase = gy;
  const ty = gy + (m.qAir ? QUEEN_ALT + Math.sin(G.time * 0.9) * 1.2 : 0);
  m.pos.y += (ty - m.pos.y) * Math.min(1, dt * (m.qAir ? 0.9 : m.qDive ? 2.2 : 3));
  if (m.qDive && m.pos.y - gy < 0.8) { m.qDive = false; queenQuake(m); }
  m.vel.y = 0;
  m.grounded = !m.qAir;
}
function telegraphLine(m) { // a glowing arrow on the ground showing where a brute will charge
  const len = 17, g = mesh(new THREE.PlaneGeometry(1.6, len), basic(0xff8a2a, { opacity: 0.35, add: true, side: THREE.DoubleSide }));
  g.rotation.x = -Math.PI / 2;
  g.rotation.z = Math.atan2(m.rushDir.x, m.rushDir.z) + Math.PI;
  g.position.set(m.pos.x + m.rushDir.x * len / 2, m.pos.y + 0.08, m.pos.z + m.rushDir.z * len / 2);
  temp(g, 1.0, (o, f) => { o.material.opacity = 0.4 * (1 - f * f); });
}
function updateMobMesh(m, dt) {
  const M = m.mesh;
  if (!m.alive) return;
  M.group.position.copy(m.pos);
  if (m.mob.construct) {
    M.ice.visible = m.st.frozen > 0; M.ward.visible = m.st.shield > 0;
    m.flash = Math.max(0, m.flash - dt * 6);
    M.flashMats[0].emissive.set(m.st.burn > 0 ? 0xff5a1a : m.mob.color).lerp(MOB_FLASH, Math.min(1, m.flash));
    return;
  }
  if (m.mob.stalker) M.group.visible = !(m.st.invis > 0) || Math.random() < 0.06;
  M.group.rotation.y = m.yaw;
  const sp = Math.hypot(m.vel.x, m.vel.z);
  m.animT += dt * (4 + sp * 2);
  if (m.mob.fly) M.body.position.y = Math.sin(G.time * 3 + m.animT * 0.1) * 0.15;
  else M.body.position.y = m.grounded ? Math.abs(Math.sin(m.animT)) * 0.12 * Math.min(1, sp / 3) : 0.1;
  M.body.position.z *= Math.exp(-dt * 10);
  M.body.rotation.z = m.mob.totem ? 0 : Math.sin(m.animT * 0.5) * (m.mob.queen ? 0.015 : 0.08);
  if (m.mob.queen) {
    M.body.position.y = 0.06 + Math.sin(G.time * 1.3) * 0.04; // she floats just above the ground
    M.body.userData.qwings.forEach((w, k) => { w.rotation.y = (k ? -1 : 1) * (0.35 + Math.sin(G.time * 1.8) * 0.25); w.rotation.x = Math.sin(G.time * 1.8) * 0.1; });
    M.group.userData.orbs.children.forEach((o, k) => { const a = G.time * 0.8 + (k / 6) * Math.PI * 2; o.position.set(Math.cos(a) * 1.25, 1.1 + Math.sin(G.time * 2 + k) * 0.25, Math.sin(a) * 1.25); });
    M.group.userData.aura.rotation.z = G.time * 0.5;
    M.group.userData.aura.material.opacity = 0.25 + Math.sin(G.time * 3) * 0.1;
    M.body.userData.scepter.rotation.x = m.cd > m.mob.rate * 0.7 ? -0.9 : Math.sin(G.time) * 0.05;
    if (Math.random() < dt * 25) spawnPart(tC.set(m.pos.x + rand(-4, 4), m.pos.y + rand(0, 3), m.pos.z + rand(-4, 4)), bv.set(0, rand(0.5, 2), 0), 1.4, 0.2, pick([0x2a0a3a, 0x9a3aff, 0xff2a6a]));
  }
  if (m.rushT > 0) M.body.rotation.x = -0.4; else M.body.rotation.x *= Math.exp(-dt * 8);
  if (M.body.userData.orb) M.body.userData.orb.position.y = 1.2 + Math.sin(G.time * 3) * 0.1;
  if (M.body.userData.spark) { M.body.userData.spark.rotation.z = G.time * 10; M.body.userData.spark.scale.setScalar(0.08 + Math.random() * 0.06 + (m.fuseT > 0 ? 0.1 : 0)); }
  if (M.body.userData.eye) { // the totem's eye tracks the nearest girl
    M.body.userData.eye.position.y = 3.7 + Math.sin(G.time * 2) * 0.15;
    M.body.userData.iris.position.y = M.body.userData.eye.position.y;
    M.group.rotation.y = G.time * 0.4;
    M.group.userData.aura.rotation.z = G.time;
  }
  if (M.group.userData.halo) M.group.userData.halo.rotation.z = G.time * 2;
  if (m.mob.mini) M.group.userData.halo.scale.setScalar(1 + Math.sin(G.time * 4) * 0.12);
  if (M.body.userData.wings) M.body.userData.wings.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (1.25 + Math.sin(G.time * 7) * 0.35); });
  M.ice.visible = m.st.frozen > 0;
  M.ward.visible = m.st.shield > 0;
  if (M.ward.visible) M.ward.material.opacity = 0.15 + Math.sin(G.time * 6) * 0.05;
  const s = m.mob.scale * (m.elite ? 1.25 : 1) * (m.spawnT > 0 ? 1 - m.spawnT / (m.spawnMax || 0.5) : 1);
  M.group.scale.setScalar(Math.max(0.05, s));
  m.flash = Math.max(0, m.flash - dt * 6);
  const fr = Math.min(1, m.flash + (m.st.charm > 0 ? 0.4 : 0));
  const base = m.st.burn > 0 ? 0xff5a1a : m.st.empower > 0 ? 0xff2a6a : m.mob.color;
  if (m.mob.queen) M.flashMats[0].emissive.set(m.cocoon ? 0x9a3aff : m.enraged ? 0x8a1040 : 0x4a1066).lerp(MOB_FLASH, fr * 0.4);
  else M.flashMats[0].emissive.set(base).lerp(m.st.charm > 0 ? MOB_CHARM : MOB_FLASH, fr);
  if (M.group.userData.flyMat) M.group.userData.flyMat.emissive.set(base).lerp(MOB_FLASH, fr);
  if (m.st.soak > 0 && Math.random() < dt * 8) spawnPart(centerOf(m, tC), bv.set(0, -2, 0), 0.4, 0.06, 0x5fc8ff);
}

/* ---------------- player ---------------- */
function updatePlayer(dt) {
  const p = G.player;
  if (!p.alive) {
    if (p.fairies) p.fairies.forEach((f) => { f.visible = false; });
    if (p.eliminated || G.over) return;
    p.respawnT -= dt;
    const killer = p.killer ? `Defeated by <b>${p.killer.name}</b>` : '<b>Oops!</b>';
    const lives = G.mode === 'royale' ? `<br>${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left` : '';
    const cost = G.def ? `<br><small>The shrine will spend ${REVIVE_COST} of the crystal's light to bring you back</small>` : '';
    $('deathScreen').innerHTML = `${killer}<br>Reviving in ${Math.max(0, p.respawnT).toFixed(1)}s${p.respawnT < 2 ? ' · click to revive now' : ''}${lives}${cost}`;
    if (p.respawnT <= 0 || (input.fire && p.respawnT < 2)) {
      input.fire = false;
      $('deathScreen').classList.add('hidden');
      spawnActor(p);
      if (G.def) {
        const C = G.def.crystal;
        C.hp = Math.max(1, C.hp - REVIVE_COST); C.hurtT = 0.6;
        beam(C.center, centerOf(p, tD), 0xff7ac3, 0.12, 0.7);
        feed(`The shrine's crystal spent ${REVIVE_COST} light to revive ${nameTag(p)}`);
      }
    }
    return;
  }
  const k = input.keys;
  let wx = 0, wz = 0;
  if (p.st.charm > 0) [wx, wz] = charmWish(p);
  else {
    let f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    if (input.move) { f -= input.move.y; s += input.move.x; } // the touch joystick is analog
    wx = -Math.sin(p.yaw) * f + Math.cos(p.yaw) * s;
    wz = -Math.cos(p.yaw) * f - Math.sin(p.yaw) * s;
    const l = Math.hypot(wx, wz);
    if (l > 1) { wx /= l; wz /= l; }
  }
  stepActor(p, wx, wz, !!k.Space, dt);
  touchAimAssist(p, dt);
  if (input.fire && p.cd <= 0 && canAct(p)) attack(p);
}
function playerSkill(slot) {
  const p = G.player;
  if (!p || !p.alive) return;
  if (!useSkill(p, slot)) {
    play('deny');
    if (slot === 'ult' && p.ult < 100 && canAct(p)) centerMsg(`${p.char.ult.name} at ${Math.floor(p.ult)}%`, 0.8);
  }
}

/* ---------------- match flow ---------------- */
function clearActors() {
  for (const a of G.actors) { if (a.mesh) scene.remove(a.mesh.group); if (a.fairies && !a.mesh) a.fairies.forEach((f) => scene.remove(f)); }
  for (const p of G.projectiles) scene.remove(p.m);
  for (const v of G.vortices) scene.remove(v.g);
  for (const f of G.familiars) scene.remove(f.m.group);
  for (const T of G.telegraphs) scene.remove(T.m);
  for (const F of G.fields) scene.remove(F.g);
  for (const w of G.walls) scene.remove(w.m);
  for (const c of G.candies) scene.remove(c.g);
  W.boxes = W.boxes.filter((b) => !b.temp);
  if (typeof clearWhips === 'function') clearWhips();
  for (const T of FX.temps) scene.remove(T.m);
  FX.temps = [];
  if (G.def) G.def.meshes.forEach((m) => scene.remove(m));
  G.def = null;
  G.actors = [];
  G.projectiles = [];
  G.vortices = [];
  G.meteors = [];
  G.familiars = [];
  G.telegraphs = [];
  G.fields = [];
  G.walls = [];
  G.candies = [];
  G.later = [];
}
function startMatch() {
  G.matchId++;
  clearActors();
  buildWorld(settings.level);
  setupPickups();
  G.mode = settings.mode;
  G.over = false;
  G.time = 0;
  G.matchTime = 0;
  G.prism = { active: false, timer: PRISM_FIRST };
  G.prismPos = G.mode === 'defense' ? W.def.prismAlt : null;
  W.prismVis.group.position.copy(prismPos());
  if (G.zoneMesh) { scene.remove(G.zoneMesh); G.zoneMesh = null; }
  G.zone = null;
  if (G.mode === 'royale') {
    G.zone = { r: 48, r0: 48, r1: 6, delay: 25, dur: 150, warned: false };
    const zm = mesh(new THREE.CylinderGeometry(1, 1, 1200, 64, 1, true), basic(0xb070ff, { opacity: 0.22, add: true, side: THREE.DoubleSide }), 0, 20, 0);
    scene.add(zm);
    G.zoneMesh = zm;
  }
  const mine = CHAR_BY_ID[settings.char] || CHARS[0];
  G.player = makeActor(mine, true);
  G.actors.push(G.player);
  setViewWeapon(mine.id);
  const pool = G.mode === 'defense' ? CHARS.filter((c) => !c.alpha) : [...CHARS.filter((c) => !c.alpha), ...RIVAL_DEFS, ...(settings.cheatDawn ? [DAWN_PC] : [])];
  const others = pool.filter((c) => c !== mine).sort(() => Math.random() - 0.5);
  const roster = [...others, mine, ...others];
  const used = {};
  for (let i = 0; i < settings.bots; i++) {
    const c = roster[i % roster.length];
    used[c.id] = (used[c.id] || 0) + 1;
    const n = used[c.id] + (c === mine ? 1 : 0);
    G.actors.push(makeActor(c, false, n > 1 ? ' ' + 'I'.repeat(n) : ''));
  }
  G.actors.forEach((a, i) => { a.team = G.mode === 'defense' ? 'light' : i; });
  if (G.mode === 'defense') startDefense();
  for (const a of G.actors) if (!a.benched) spawnActor(a);
  if (G.mode === 'defense') { spawnGuard('miko', true); spawnGuard('guard', true); spawnCommander(); recountGirls(); }
  HUD.hurt = 0;
  $('killfeed').innerHTML = '';
  $('chat').innerHTML = '';
  $('deathScreen').classList.add('hidden');
  $('scoreboard').classList.add('hidden');
  $('menu').classList.add('hidden');
  $('end').classList.add('hidden');
  $('shop').classList.add('hidden');
  $('hud').classList.remove('hidden');
  const intro = { dm: `First to ${FRAG_LIMIT} frags!`, royale: 'Last magical girl standing wins!', defense: 'The final defence of the shrine. Hold the light!' };
  if (G.mode === 'defense') setTimeout(() => feed('<b style="color:#ffd76a">Two of the shrine\'s own stand beside you: a shrine maiden and a temple guard. Not magical girls, but brave!</b>'), 2500);
  centerMsg(intro[G.mode], 2.5, `${mine.name} · ${W.def.name}`);
  if (G.mode === 'defense') chatLine(`<b style="color:${hex(mine.color)}">${mine.icon} ${mine.name} (you):</b> <i>"I'm the only one left at the shrine... Fine. I'll hold the light myself until help comes!"</i>`);
  G.state = 'paused';
  lockPointer();
}
function endMatch(winner) {
  G.over = true;
  const p = G.player;
  let title, sub;
  if (G.mode === 'defense') {
    const D = G.def;
    title = D.result === 'win' ? '✦ SHRINE SAVED! ✦' : 'THE SHRINE HAS FALLEN';
    sub = D.result === 'win' ? `All ${MAX_WAVE} waves repelled. The nightmares are gone!` : `The crystal shattered on wave ${D.wave} of ${MAX_WAVE}.`;
  } else if (G.mode === 'dm') {
    if (winner) {
      title = winner === p ? '✦ VICTORY! ✦' : 'DEFEAT';
      sub = `${winner === p ? 'You win' : winner.name + ' wins'} with ${winner.frags} frags`;
    } else {
      const top = [...G.actors].sort((a, b) => b.frags - a.frags)[0];
      title = top === p ? '✦ VICTORY! ✦' : 'TIME UP';
      sub = `${top === p ? 'You' : top.name} led with ${top.frags} frags`;
    }
  } else {
    title = winner === p ? '✦ LAST GIRL STANDING! ✦' : `#${p.placement || 2} PLACE`;
    sub = winner === p ? 'Pure sparkle. Total domination.' : winner ? `${winner.name} took the crown.` : 'Better luck next time!';
  }
  centerMsg(title, 3);
  const token = G.matchId;
  setTimeout(() => {
    if (token !== G.matchId || !G.over) return;
    $('endTitle').textContent = title;
    $('endSub').textContent = sub;
    $('endTable').innerHTML = scoreTable();
    $('end').classList.remove('hidden');
    $('hud').classList.add('hidden');
    G.state = 'ended';
    if (document.pointerLockElement) document.exitPointerLock();
  }, 1800);
}
function toMenu() {
  G.matchId++;
  clearActors();
  G.state = 'menu';
  G.over = false;
  G.prism = null;
  G.prismPos = null;
  if (W.prismVis) W.prismVis.group.position.copy(W.def.prism);
  if (G.zoneMesh) { scene.remove(G.zoneMesh); G.zoneMesh = null; }
  G.zone = null;
  $('hud').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('end').classList.add('hidden');
  $('menu').classList.remove('hidden');
  if (document.pointerLockElement) document.exitPointerLock();
}

function update(dt) {
  G.time += dt;
  G.matchTime += dt;
  const t = G.time;
  updateWhips(dt);
  for (const a of G.actors) {
    a.cd -= dt;
    a.padCd -= dt;
    a.protect = Math.max(0, a.protect - dt);
    if (!a.alive) {
      if (!a.isPlayer && !a.eliminated && !isFoe(a) && !G.over) { a.respawnT -= dt; if (a.respawnT <= 0) spawnActor(a); }
      continue;
    }
    updateStatus(a, dt);
    a.decayT += dt;
    if (a.decayT >= 1) {
      a.decayT = 0;
      if (a.health > a.char.hp && a.st.form <= 0) a.health--;
      if (a.armor > 100) a.armor--;
    }
  }
  if (G.autopilot && G.player.alive) botUpdate(G.player, dt); else updatePlayer(dt);
  for (let i = G.later.length - 1; i >= 0; i--) { const L = G.later[i]; L.t -= dt; if (L.t <= 0) { G.later.splice(i, 1); L.fn(); } }
  for (const a of G.actors) if (a.rival && a.alive) rivalTick(a, dt);
  for (const a of G.actors) if (!a.isPlayer && a.alive) { if (a.hfly) hunterFly(a, dt); else (a.mob ? mobUpdate : a.ally ? dawnUpdate : botUpdate)(a, dt); }
  for (const a of G.actors) {
    if (!a.alive) continue;
    checkPads(a);
    if (a.pos.y < VOID_Y) killActor(a, null, null, 'void');
    else if (G.zone && Math.hypot(a.pos.x, a.pos.z) > G.zone.r) {
      a.zoneT += dt;
      if (a.zoneT > 0.5) { a.zoneT = 0; damage(a, 6, null, null, null, 'zone'); }
    }
  }
  updateMeteors(dt);
  updateProjectiles(dt);
  updateVortices(dt);
  updateFamiliars(dt);
  updateTelegraphs(dt);
  updateFields(dt);
  updateWalls(dt);
  updateCandies(dt);
  updatePickups(dt, t);
  updatePrism(dt, t);
  if (G.def && !G.over) updateDefense(dt);
  for (const a of G.actors) if (a.mesh) (a.mob ? updateMobMesh : updateGirlMesh)(a, dt);
  if (G.actors.some((a) => a.remove)) {
    for (const a of G.actors) if (a.remove) scene.remove(a.mesh.group);
    G.actors = G.actors.filter((a) => !a.remove);
  }
  if (G.zone) {
    const z = G.zone, tt = clamp((G.matchTime - z.delay) / z.dur, 0, 1);
    z.r = z.r0 + (z.r1 - z.r0) * tt;
    G.zoneMesh.scale.set(z.r, 1, z.r);
    G.zoneMesh.material.opacity = 0.18 + Math.sin(t * 3) * 0.05;
    if (!z.warned && G.matchTime > z.delay) { z.warned = true; centerMsg('The star barrier is closing in!', 2.5); play('zone'); }
  }
  if (G.mode === 'dm' && G.matchTime >= TIME_LIMIT && !G.over) endMatch(null);
}

/* ---------------- HUD ---------------- */
function centerMsg(text, dur = 2, sub = '') {
  $('centerMsg').textContent = text;
  $('subMsg').textContent = sub;
  HUD.centerT = dur;
}
function feed(html) {
  const el = document.createElement('div');
  el.innerHTML = html;
  $('killfeed').prepend(el);
  while ($('killfeed').children.length > 6) $('killfeed').lastChild.remove();
  setTimeout(() => { el.style.opacity = 0; }, 5000);
  setTimeout(() => el.remove(), 5600);
}
function scoreTable() {
  const rows = G.actors.filter((a) => !isFoe(a) && !a.benched && !a.guard).sort((a, b) => (G.mode === 'royale' ? (b.eliminated ? 0 : 1) - (a.eliminated ? 0 : 1) || b.lives - a.lives || b.frags - a.frags : b.frags - a.frags));
  const head = G.mode === 'royale' ? '<th>Lives</th>' : '';
  return `<table><tr><th>Magical girl</th><th>${G.mode === 'defense' ? 'Kills' : 'Frags'}</th><th>Deaths</th>${head}</tr>${rows
    .map((a) => `<tr class="${a.isPlayer ? 'me' : ''} ${a.eliminated ? 'out' : ''}"><td><span class="dot" style="background:${hex(a.color)}"></span>${a.char.icon} ${a.name}${a.isPlayer ? ' (you)' : ''}</td><td>${a.frags}</td><td>${a.deaths}</td>${G.mode === 'royale' ? `<td>${'♥'.repeat(Math.max(0, a.lives))}</td>` : ''}</tr>`)
    .join('')}</table>`;
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function skillBox(el, name, cd, max, extra = '') {
  el.querySelector('.nm').textContent = name;
  el.querySelector('.big').textContent = cd > 0 ? Math.ceil(cd) : extra || '✦';
  el.querySelector('.cover').style.height = cd > 0 ? (cd / max) * 100 + '%' : '0';
  el.classList.toggle('ready', cd <= 0);
}
const STATUS_LOOK = [
  ['scope', 'STARSCOPE 🎯', '#7affc8', 'radial-gradient(circle at center, transparent 29%, rgba(0,10,20,0.94) 31%)'],
  ['nap', 'CAT NAP zzz', '#ffd23a', 'radial-gradient(ellipse at center, transparent 50%, rgba(255,210,58,0.35))'],
  ['swallow', 'BLACK SWALLOWTAIL', '#9a7aff', 'radial-gradient(ellipse at center, transparent 55%, rgba(90,40,200,0.4))'],
  ['court', 'FAIRY COURT', '#b8ffe0', 'radial-gradient(ellipse at center, transparent 55%, rgba(180,255,220,0.3))'],
  ['finale', 'GRAND FINALE ★', '#ffe06a', 'radial-gradient(ellipse at center, transparent 55%, rgba(255,168,58,0.3))'],
  ['transforming', 'TRANSFORMING ✦', '#ffd76a', 'radial-gradient(ellipse at center, rgba(255,255,255,0.4), rgba(255,215,106,0.6))'],
  ['charm', 'CHARMED ♥', '#ff5fa8', 'radial-gradient(ellipse at center, transparent 35%, rgba(255,80,170,0.75))'],
  ['parry', 'PARRY STANCE', '#ff4a4a', 'radial-gradient(ellipse at center, transparent 45%, rgba(255,40,40,0.55))'],
  ['bubble', 'BUBBLE BARRIER', '#7fd8ff', 'radial-gradient(ellipse at center, transparent 40%, rgba(90,200,255,0.55))'],
  ['invis', 'INVISIBLE', '#c8a8e8', 'radial-gradient(ellipse at center, transparent 30%, rgba(20,10,30,0.75))'],
  ['deadeye', 'DEADEYE — LOCKING ON', '#ff5f9a', 'radial-gradient(ellipse at center, transparent 30%, rgba(120,0,40,0.6))'],
  ['thunder', 'THUNDER GOD', '#ffe14d', 'radial-gradient(ellipse at center, transparent 45%, rgba(255,225,77,0.45))'],
  ['frozen', 'FROZEN ❄', '#bff4ff', 'radial-gradient(ellipse at center, rgba(200,240,255,0.15) 30%, rgba(150,220,255,0.8))'],
  ['burn', 'BURNING', '#ff7a2a', 'radial-gradient(ellipse at center, transparent 50%, rgba(255,90,20,0.45))'],
  ['sticky', 'STUCK IN CARAMEL', '#e8a050', 'radial-gradient(ellipse at center, transparent 50%, rgba(200,120,40,0.45))'],
  ['concert', 'LIVE CONCERT ♪', '#ff70e0', 'radial-gradient(ellipse at center, transparent 55%, rgba(255,112,224,0.35))'],
  ['hurricane', 'HURRICANE', '#d8ffb0', 'radial-gradient(ellipse at center, transparent 50%, rgba(200,255,170,0.35))'],
  ['skate', 'ICE SKATES', '#bff4ff', 'radial-gradient(ellipse at center, transparent 60%, rgba(190,240,255,0.3))'],
  ['heal', 'HEALING', '#ff9ad0', 'radial-gradient(ellipse at center, transparent 50%, rgba(255,150,200,0.4))'],
];
function updateHUD(dt) {
  const p = G.player, c = p.char, S = p.st;
  $('crosshair').classList.toggle('reach', c.main.kind === 'melee' && p.alive && meleeTargets(p, c.main, eyeOf(p, tA), p.yaw, p.pitch).length > 0);
  const hp = Math.max(0, Math.ceil(p.health));
  $('hp').textContent = hp;
  $('hp').classList.toggle('low', hp <= c.hp * 0.3);
  $('ar').textContent = Math.ceil(p.armor);
  $('wname').textContent = c.main.name;
  $('cname').textContent = `${c.icon} ${c.name}`;
  $('cname').style.fontSize = '1.6rem';
  $('cname').style.color = hex(c.color);
  for (const id of ['skOff', 'skDef', 'skSp', 'skUlt']) $(id).style.setProperty('--c', hex(c.color));
  skillBox($('skOff'), c.off.name, p.cdOff, c.off.cd);
  $('skSp').classList.toggle('hidden', !c.sp);
  if (c.sp) skillBox($('skSp'), c.sp.name, p.cdSp, c.sp.cd);
  skillBox($('skDef'), c.def.name, p.cdDef, c.def.cd);
  const ult = $('skUlt');
  ult.querySelector('.nm').textContent = c.ult.name;
  ult.querySelector('.big').textContent = p.ult >= 100 ? 'READY' : Math.floor(p.ult) + '%';
  ult.querySelector('.cover').style.height = (100 - p.ult) + '%';
  ult.classList.toggle('ready', p.ult >= 100);
  $('formBar').classList.toggle('hidden', !(S.form > 0));
  $('formFill').style.width = (S.form / FORM_TIME) * 100 + '%';
  $('formGlow').style.opacity = S.form > 0 ? 0.7 + Math.sin(G.time * 5) * 0.3 : 0;
  // status line + tint
  const active = STATUS_LOOK.filter(([k]) => S[k] > 0);
  const chips = active.map(([k, label, col]) => `<span style="color:${col};margin:0 8px">${label} ${S[k].toFixed(1)}s</span>`);
  if (S.shield > 0) chips.push(`<span style="color:${isAkane(c) ? '#ff5a6a' : '#ffd76a'};margin:0 8px">${isAkane(c) ? 'CRIMSON WARD' : 'WARD'} ${Math.ceil(S.shield)}</span>`);
  if (S.soak > 0) chips.push(`<span style="color:#5fc8ff;margin:0 8px">SOAKED</span>`);
  if (c.id === 'summon') chips.push(`<span style="color:#8ff0c0;margin:0 8px">❀ FAMILIARS ${familiarsOf(p).length}</span>`);
  if (S.chill > 0 && S.frozen <= 0) chips.push(`<span style="color:#bff4ff;margin:0 8px">CHILL ${'❄'.repeat(S.chill)}</span>`);
  if (S.valor > 0) chips.push(`<span style="color:#ff70e0;margin:0 8px">♪ COURAGE</span>`);
  if (p.inDark) chips.unshift(`<span style="color:#c070ff;margin:0 8px">☾ IN THE DARKNESS · GET BACK TO THE LIGHT!</span>`);
  if (c.id === 'idol') chips.push(`<span style="color:${p.song === 'heal' ? '#9effa0' : '#ff70e0'};margin:0 8px">♪ ${p.song === 'heal' ? 'HEALING' : 'COURAGE'} SONG${G.time - p.crescLast < 2.5 && p.crescN ? ` · CRESCENDO +${p.crescN * 6}%` : ''}</span>`);
  if (c.id === 'wind' && !p.grounded) chips.push(`<span style="color:#d8ffb0;margin:0 8px">≋ ${p.airJumps ? 'DOUBLE JUMP READY' : 'HOLD JUMP TO GLIDE'}</span>`);
  if (c.id === 'laser' && p.heat > 0) chips.push(`<span style="color:#3affd8;margin:0 8px">✦ HEAT +${Math.round(p.heat * 3)}%</span>`);
  if (c.id === 'popstar' && p.fans) chips.push(`<span style="color:#ffe06a;margin:0 8px">★ FANS ${p.fans}/5</span>`);
  if (c.id === 'assassin' && p.cloaked) chips.push(`<span style="color:#c8a8e8;margin:0 8px">🌙 CLOAKED · BACKSTAB READY</span>`);
  if (c.id === 'lightning') chips.push(`<span style="color:#ffe14d;margin:0 8px">⚡ ${'●'.repeat(p.staticN % 4)}${'○'.repeat(3 - (p.staticN % 4))}</span>`);
  $('status').innerHTML = chips.join('');
  if (active.length) { $('fxVignette').style.background = active[0][3]; $('fxVignette').style.opacity = 1; }
  else if (p.inDark) { $('fxVignette').style.background = 'radial-gradient(ellipse at center, transparent 25%, rgba(20,0,40,0.85))'; $('fxVignette').style.opacity = 1; }
  else $('fxVignette').style.opacity = 0;
  $('crystalBar').classList.toggle('hidden', !G.def);
  if (G.def) {
    const D = G.def, C = D.crystal;
    const left = D.queue.length + G.actors.filter((a) => isFoe(a) && a.alive && !isConstruct(a)).length;
    $('scoreLine').innerHTML = `☠ ${p.frags} defeated · <b style="color:#ffd76a">🪙 ${D.coins}</b> · ⛩ ${G.actors.filter((a) => a.guard && a.alive).length} guards`;
    $('timeLine').textContent = '';
    $('waveLine').textContent = D.state === 'break'
      ? `${D.wave === 0 ? 'First wave' : `Wave ${D.wave + 1}`} in ${Math.ceil(D.breakT)}s`
      : `WAVE ${D.wave} / ${MAX_WAVE} · ${left} nightmare${left === 1 ? '' : 's'} left`;
    $('crystalFill').style.width = (C.hp / C.max) * 100 + '%';
    $('crystalText').textContent = `SHRINE CRYSTAL ${Math.ceil(C.hp)} / ${C.max}`;
    $('crystalBar').classList.toggle('hurt', C.hurtT > 0);
    const up = towersUp(), near = D.towers.find((T) => !T.alive && flatDist(T.pos, p.pos) < 3.2);
    const pips = D.towers.map((T) => T.alive ? `<span style="color:${T.health > TOWER_HP * 0.5 ? '#ffd76a' : '#ff7a5a'}">✦</span>` : '<span style="opacity:0.35">✧</span>').join('');
    $('towerLine').innerHTML = `Towers ${pips} · crystal ward ${Math.min(60, up * 10)}% · <span style="color:#fff0b0">☀ light ${Math.round(D.dark.R)}m</span>`
      + (D.event ? ` · <b style="color:#c070ff">☾ ${D.event.name}</b>` : '')
      + (D.suppliesSeen || D.supplies ? ` · <b style="color:#ffd76a">📦 ${D.supplies || 0} supplies</b>` : '')
      + (D.hasteWave === D.wave ? ' · <b style="color:#7fe7ff">📯 Haste</b>' : '')
      + (D.objective ? ` · <b style="color:#ff5a8a">${D.objective}</b>` : '')
      + (near ? ` · <b style="color:#7fe7ff">Rebuilding ${Math.floor(near.rebuild * 100)}%</b>` : '');
    const hik = G.actors.find((a) => a.ally);
    if (hik) $('towerLine').innerHTML += ` · <b style="color:#ffd76a">☀ Hikari ${hik.alive ? Math.ceil(hik.health) : `recovering ${Math.ceil(hik.respawnT)}s`}</b>`;
    // big-enemy health bar: the Queen first, then rivals, then minibosses
    const rank = (a) => (a.mob && a.mob.boss ? 0 : a.rival ? 1 : 2);
    const bigs = G.actors.filter((a) => a.alive && a.isBoss).sort((a, b) => rank(a) - rank(b) || a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
    $('bossBar').classList.toggle('hidden', !bigs.length);
    if (bigs.length) {
      const B = bigs[0], mx = B.rival ? maxHp(B) : B.char.hp;
      const tag = B.mob && B.mob.boss ? (B.cocoon ? 'FINAL BOSS · DARK COCOON (immune)' : B.vuln > 0 ? 'FINAL BOSS · STAGGERED' : B.eternal ? 'FINAL BOSS · ETERNAL NIGHT' : 'FINAL BOSS') : B.rival ? (B.darkForm ? `${B.char.title} · DARK FORM` : B.char.title) : 'MINIBOSS';
      $('bossName').innerHTML = `<span style="color:${hex(B.rival ? B.char.accent : 0xff6a9a)}">${B.char.icon && B.rival ? B.char.icon + ' ' : '☠ '}${B.name}</span><small>${tag} · ${Math.ceil(Math.max(0, B.health))}${bigs.length > 1 ? ` · +${bigs.length - 1} more` : ''}</small>`;
      $('bossFill').style.width = clamp(B.health / mx, 0, 1) * 100 + '%';
      $('bossWard').style.width = clamp(B.st.shield / mx, 0, 1) * 100 + '%';
    }
  } else if (G.mode === 'dm') {
    const sorted = [...G.actors].sort((a, b) => b.frags - a.frags);
    $('scoreLine').textContent = `✦ ${p.frags} / ${FRAG_LIMIT}`;
    $('timeLine').textContent = `Rank ${sorted.indexOf(p) + 1} of ${G.actors.length} · ${fmtTime(Math.max(0, TIME_LIMIT - G.matchTime))}`;
  } else {
    const left = G.actors.filter((a) => !a.eliminated).length;
    $('scoreLine').textContent = `${'♥'.repeat(Math.max(0, p.lives))} · ${left} left`;
    const z = G.zone;
    $('timeLine').textContent = G.matchTime < z.delay ? `Barrier closes in ${Math.ceil(z.delay - G.matchTime)}s` : z.r > z.r1 + 0.1 ? 'Barrier closing!' : 'Final circle!';
  }
  if (G.prism) $('timeLine').textContent += G.prism.active ? ' · ✦ Prism Heart is up!' : ` · Prism in ${Math.ceil(G.prism.timer)}s`;
  HUD.hurt = Math.max(0, HUD.hurt - dt * 1.2);
  $('vignette').style.opacity = HUD.hurt;
  const outside = G.zone && p.alive && Math.hypot(p.pos.x, p.pos.z) > G.zone.r;
  $('zoneVignette').style.opacity = outside ? 1 : 0;
  HUD.hit -= dt;
  $('hitmarker').style.opacity = HUD.hit > 0 ? 1 : 0;
  HUD.centerT -= dt;
  $('centerMsg').style.opacity = HUD.centerT > 0 ? 1 : 0;
  $('subMsg').style.opacity = HUD.centerT > 0 ? 1 : 0;
  HUD.pickupT -= dt;
  $('pickupMsg').style.opacity = HUD.pickupT > 0 ? 1 : 0;
  HUD.targetT -= dt;
  if (HUD.targetT <= 0 && p.alive) {
    HUD.targetT = 0.1;
    const tr = trace(eyeOf(p, tA), dirFrom(p.yaw, p.pitch, tB), 120, p, false);
    const h = tr.hits[0];
    $('targetName').innerHTML = h && h.a.st.invis <= 0 ? `<span style="color:${hex(h.a.color)}">${h.a.char.icon} ${h.a.name}${h.a.st.form > 0 ? ' ✦ ULTIMATE FORM' : ''}</span>` : '';
  }
  const sbOn = !!input.keys.Tab;
  $('scoreboard').classList.toggle('hidden', !sbOn);
  if (sbOn) {
    HUD.sbT -= dt;
    if (HUD.sbT <= 0) { HUD.sbT = 0.25; $('scoreboard').innerHTML = scoreTable(); }
  }
}

/* ============================================================
   Specials (R), third passives, and the extra flash
   ============================================================ */
SK.crimsonVolley = { ...SK.phantomVolley, color: 0xff3a4a, verb: 'skewered' };
SK.crimsonArc = { dmg: 35, knock: 5, speed: 42, size: 1.1, life: 0.7, vis: 'crescent', color: 0xff2a3a, pierce: true, verb: 'cleaved', fx: 'slashBoom' };
SK.ricochet = { verb: 'ricocheted' };
SK.overcharge = { verb: 'overloaded' };
SK.combust = { verb: 'combusted' };
SK.orbitStar = { verb: 'star-seared' };
SK.haymaker = { verb: 'knocked into next week' };
CHAR_BY_ID.sword.sp.fn = (a) => { // Blade Volley, re-forged in crimson
  const t = a.isPlayer ? aimedFoe(a, 45) : fightTarget(a, 45), id = G.matchId;
  for (let k = 0; k < 8; k++) after(k * 0.06, () => { if (G.matchId !== id || !a.alive) return; portalShot(a, SK.crimsonVolley, t && t.alive ? centerOf(t, new THREE.Vector3()) : null, 1.3); });
  playAt('slash', a, 1.4);
};

/* ---- third passives ---- */
const P3 = (a) => (a && a.char && a.char.passive3 && !a.rival ? a.char.id : null);
const isMain = (A, src) => !!src && src === A.char.main;
function p3Out(A, t, amt, src) {
  if (t.markT > G.time) amt *= 1.12; // Marked for Death helps everyone
  const id = P3(A);
  if (id === 'idol' && A.ult >= 50) amt *= 1.12;
  else if (id === 'android' && t === A.lockOn && G.time - A.lockOnT < 2) amt *= 1 + 0.04 * A.lockN;
  else if (id === 'brawler' && isMain(A, src) && (A.hayN = (A.hayN || 0) + 1) % 6 === 0) { A.hayNow = true; amt *= 2; }
  return amt;
}
function p3In(t, attacker) {
  if (P3(t) === 'ice' && t.frostWard && t.st.shield > 0 && attacker.alive && !attacker.tower) {
    addChill(attacker);
    if (Math.random() < 0.5) burst(centerOf(t, tC), 6, 3, [0xbff4ff, 0xffffff], 0.3, 0.07);
  }
}
function p3After(A, t, dealt, src) {
  const id = P3(A);
  if (!id) return;
  const main = isMain(A, src);
  if (id === 'guns' && main && Math.random() < 0.2) { // Ricochet
    const o = G.actors.filter((n) => n !== t && isEnemy(A, n) && !n.tower && n.pos.distanceTo(t.pos) < 12).sort((x, y) => x.pos.distanceTo(t.pos) - y.pos.distanceTo(t.pos))[0];
    if (o) {
      const p0 = centerOf(t, new THREE.Vector3()), p1 = centerOf(o, new THREE.Vector3());
      beam(p0, p1, 0xffc0e0, 0.06, 0.25); beam(p0, p1, 0xffffff, 0.025, 0.2);
      burst(p1, 12, 5, [0xff5f9a, 0xffffff, 0xffd76a], 0.3, 0.07);
      hitSpark(p0, 0xff5f9a, 0.7);
      damage(o, dealt * 0.6, A, SK.ricochet);
      play('gun', p1, 0.4);
    }
  } else if (id === 'sword' && main && (A.arcN = (A.arcN || 0) + 1) % 5 === 0) { // Crimson Arc
    shoot(A, SK.crimsonArc);
    burst(centerOf(A, tC), 16, 5, [0xff2a3a, 0xffffff], 0.35, 0.09);
    playAt('slash', A, 1.2);
  } else if (id === 'wind' && main && t.alive && !t.tower && knockMul(t) > 0 && Math.random() < 0.15) { // Updraft
    t.vel.y = Math.max(t.vel.y, 10 * Math.min(1, knockMul(t) + 0.3)); t.grounded = false; t.padFlight = false;
    for (let k = 0; k < 18; k++) {
      const ang = k / 18 * Math.PI * 4;
      spawnPart(tC.set(t.pos.x + Math.cos(ang) * 1.1, t.pos.y + k * 0.12, t.pos.z + Math.sin(ang) * 1.1), bv.set(-Math.sin(ang) * 3, 5, Math.cos(ang) * 3), 0.6, 0.1, pick([0xffffff, 0xd8ffb0, 0x9affd8]));
    }
    ring(t.pos, 0xd8ffb0, 0.3, 2.6, 0.4);
    play('wind', t.pos, 0.6);
  } else if (id === 'android') { // Target Lock
    if (A.lockOn === t && G.time - A.lockOnT < 2) A.lockN = Math.min(5, A.lockN + 1); else { A.lockOn = t; A.lockN = 0; }
    A.lockOnT = G.time;
    if (A.lockN >= 5 && Math.random() < 0.3) ring(t.pos, 0xff3a3a, 0.2, 1.3, 0.25, t.hh + 0.4);
  } else if (id === 'sniper' && main) t.markT = G.time + 4;
  if (id === 'brawler' && A.hayNow) { // Haymaker
    A.hayNow = false;
    const f = fwdOf(A), c = centerOf(t, new THREE.Vector3());
    if (t.alive && !t.tower) { t.vel.addScaledVector(tB.copy(f).multiplyScalar(16).setY(7), knockMul(t)); t.grounded = false; t.padFlight = false; }
    for (const o of G.actors) if (o !== t && isEnemy(A, o) && centerOf(o, tA).distanceTo(c) < 3.5 + o.hr) damage(o, 15, A, SK.haymaker, tB.copy(f).multiplyScalar(8).setY(4));
    ring(t.pos, 0xffd23a, 0.4, 4, 0.35, 0.6); ring(t.pos, 0xff5a3a, 0.2, 3, 0.3, 1.2);
    boom(c, 2.2, 0xffd23a, 0.3); hitSpark(c, 0xffd23a, 1.8);
    burst(c, 30, 9, [0xffd23a, 0xff5a3a, 0xffffff], 0.4, 0.1);
    if (A.isPlayer) { addShake(0.5); centerMsg('HAYMAKER!', 0.6); }
    playAt('boom', A, 0.7);
  }
}
function p3Kill(k, v) {
  const id = P3(k);
  if (!id || !v) return;
  const at = centerOf(v, new THREE.Vector3()), mid = G.matchId;
  if (id === 'love') { // Heartquake
    for (let i = 0; i < 3; i++) ring(v.pos, i % 2 ? 0xffffff : 0xff5fa8, 0.3, 7, 0.5, 0.3 + i * 0.4);
    for (let i = 0; i < 8; i++) { const h = mesh(GEO.heart, basic(0xff5fa8), at.x, at.y, at.z); h.scale.setScalar(0.2); const ang = i / 8 * Math.PI * 2; temp(h, 0.7, (m, f) => { m.position.set(at.x + Math.cos(ang) * f * 6, at.y + Math.sin(f * Math.PI) * 1.5, at.z + Math.sin(ang) * f * 6); m.rotation.y += 0.2; m.scale.setScalar(0.25 * (1 - f * 0.6)); }); }
    for (const o of G.actors) if (isEnemy(k, o) && !o.tower && o.pos.distanceTo(v.pos) < 7) charm(o, o.rival || (o.mob && (o.mob.boss || o.mob.mini)) ? 0.4 : 1, k);
    flashLight(at, 0xff5fa8, 220, 0.4);
  } else if (id === 'lightning') { // Overcharge
    k.cdDef = 0;
    after(0.05, () => {
      if (G.matchId !== mid) return;
      for (let i = 0; i < 5; i++) bolt(tC.copy(at).add(bv.set(rand(-2, 2), 9, rand(-2, 2))), at, 0xffe14d, 0.1, 0.3, 7, 0.6);
      for (const o of G.actors) if (o !== v && isEnemy(k, o) && o.pos.distanceTo(v.pos) < 6) { bolt(at, centerOf(o, tD), 0xffe14d, 0.07, 0.25); damage(o, 25, k, SK.overcharge); }
      boom(at, 3, 0xffe14d, 0.3); ring(v.pos, 0xffe14d, 0.3, 6, 0.35);
      flashLight(at, 0xffe14d, 300, 0.3);
      play('thunder', at, 0.6);
    });
  } else if (id === 'fire' && v.st.burn > 0) { // Combustion
    after(0.08, () => {
      if (G.matchId !== mid) return;
      explode(at, k, 35, 4, 8, k, SK.combust);
      for (const o of G.actors) if (isEnemy(k, o) && o.alive && o.pos.distanceTo(at) < 4.5) applyBurn(o, k, 3);
      boom(at, 4, 0xff6a1a, 0.45); boom(at, 2.2, 0xffe08a, 0.25);
      burst(at, 50, 10, [0xff5a1a, 0xffc83a, 0xffffff, 0xc8202a], 0.7, 0.13, 0.2);
      flashLight(at, 0xff7a2a, 400, 0.4);
      play('boom', at, 0.7);
    });
  } else if (id === 'reaper') { // Reaper's Toll
    k.ult = Math.min(100, k.ult + 15);
    const c = centerOf(k, new THREE.Vector3());
    beam(at, c, 0x9a7aff, 0.08, 0.5); beam(at, c, 0xffffff, 0.03, 0.4);
    butterflies(at, 8, 1.5);
    burst(at, 30, 6, [0x9a7aff, 0x1e1630, 0x6ad8ff, 0xffffff], 0.6, 0.1, -0.2);
  }
}
function p3Tick(a, dt) {
  const id = P3(a);
  if (!id || !a.alive) return;
  if (id === 'water') { // Healing Rain
    a.rainT = (a.rainT ?? 8) - dt;
    if (a.rainT <= 0) {
      a.rainT = 8;
      for (const o of G.actors) if (o.alive && !o.tower && !isEnemy(a, o) && (o === a || o.pos.distanceTo(a.pos) < 8)) { healActor(o, 15); burst(centerOf(o, tC), 8, 2, [0x9fe8ff, 0xffffff], 0.5, 0.07); }
      for (let k = 0; k < 40; k++) spawnPart(tC.set(a.pos.x + rand(-4, 4), a.pos.y + rand(4, 6), a.pos.z + rand(-4, 4)), bv.set(0, -12, 0), 0.45, 0.07, k % 3 ? 0x9fe8ff : 0xffffff);
      ring(a.pos, 0x9fe8ff, 0.4, 8, 0.7);
    }
  } else if (id === 'cosmic') { // Orbiting Stars
    a.orbA = (a.orbA || 0) + dt * 3.2;
    for (const off of [0, Math.PI]) {
      const ang = a.orbA + off;
      tC.set(a.pos.x + Math.cos(ang) * 1.7, a.pos.y + 1.1 + Math.sin(a.orbA * 2 + off) * 0.25, a.pos.z + Math.sin(ang) * 1.7);
      spawnPart(tC, bv.set(0, 0, 0), 0.22, 0.16, 0xffe8a0);
      spawnPart(tC, bv.set(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5)), 0.35, 0.06, 0xd8ccff);
    }
    a.orbT = (a.orbT || 0) - dt;
    if (a.orbT <= 0) {
      a.orbT = 0.25;
      for (const o of G.actors) if (isEnemy(a, o) && flatDist(o.pos, a.pos) < 2.5 + o.hr && Math.abs(o.pos.y - a.pos.y) < 2.5) damage(o, 15 * 0.25, a, SK.orbitStar);
    }
  } else if (id === 'summon') { // Spring Breeze
    a.breezeT = (a.breezeT || 0) - dt;
    if (a.breezeT <= 0) {
      a.breezeT = 0.5;
      for (const o of G.actors) if (o.alive && !o.tower && !isEnemy(a, o) && (o === a || o.pos.distanceTo(a.pos) < 8)) healActor(o, 1);
      spawnPart(tC.set(a.pos.x + rand(-2, 2), a.pos.y + rand(0.2, 2), a.pos.z + rand(-2, 2)), bv.set(rand(-1, 1), 1, rand(-1, 1)), 0.9, 0.08, pick([0x8ff0c0, 0xffb6dd, 0xffffff]));
    }
  } else if (id === 'ice') { // Frost Armor
    a.frostT = (a.frostT ?? 0) - dt;
    if (a.frostT <= 0) {
      a.frostT = 10; a.frostWard = true;
      giveWard(a, 25, 10, 60);
      for (let k = 0; k < 3; k++) ring(a.pos, k % 2 ? 0xffffff : 0x9fe8ff, 0.3, 1.4 + k * 0.4, 0.45, 0.3 + k * 0.5);
      burst(centerOf(a, tC), 20, 3, [0xbff4ff, 0xffffff, 0x6ad8ff], 0.5, 0.08);
    }
    if (a.st.shield <= 0) a.frostWard = false;
  } else if (id === 'idol' && a.ult >= 50 && Math.random() < dt * 8) { // Fever Pitch
    const ang = rand(0, Math.PI * 2);
    spawnPart(tC.set(a.pos.x + Math.cos(ang) * 0.8, a.pos.y + rand(0.5, 1.8), a.pos.z + Math.sin(ang) * 0.8), bv.set(0, 1.5, 0), 0.6, 0.08, pick([0xff7ac3, 0x7fe7ff, 0xffd76a]));
  } else if (id === 'sniper') { // show the marks
    a.markFx = (a.markFx || 0) - dt;
    if (a.markFx <= 0) {
      a.markFx = 0.12;
      for (const o of G.actors) if (o.alive && o.markT > G.time) spawnPart(tC.set(o.pos.x, o.pos.y + o.hh + 0.55, o.pos.z), bv.set(0, 0, 0), 0.14, 0.2, 0xff3a5a);
    }
  }
}

/* ---- the flash: magic circles, pillars, cut-ins, shake, sparks and damage numbers ---- */
const RUNE_TEX = canvasTex((g, s) => {
  const c = s / 2;
  g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineCap = 'round';
  const circ = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); };
  circ(s * 0.47, 5); circ(s * 0.42, 2); circ(s * 0.27, 3); circ(s * 0.08, 2);
  g.lineWidth = 3; g.beginPath(); // a six-pointed star
  for (let k = 0; k < 2; k++) for (let i = 0; i <= 3; i++) { const ang = (i / 3) * Math.PI * 2 + k * Math.PI / 3 - Math.PI / 2, x = c + Math.cos(ang) * s * 0.42, y = c + Math.sin(ang) * s * 0.42; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
  g.font = `bold ${Math.round(s * 0.045)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const runes = '✦☆◇♡✧◆★○';
  for (let i = 0; i < 24; i++) { const ang = (i / 24) * Math.PI * 2; g.save(); g.translate(c + Math.cos(ang) * s * 0.445, c + Math.sin(ang) * s * 0.445); g.rotate(ang + Math.PI / 2); g.fillText(runes[i % runes.length], 0, 0); g.restore(); }
  for (let i = 0; i < 6; i++) { const ang = (i / 6) * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(ang) * s * 0.345, c + Math.sin(ang) * s * 0.345, s * 0.03, 0, Math.PI * 2); g.fill(); }
}, 512);
RUNE_TEX.wrapS = RUNE_TEX.wrapT = THREE.ClampToEdgeWrapping;
const GLOW_TEX = canvasTex((g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
}, 128);
const SPARK_TEX = canvasTex((g, s) => { // a four-pointed anime hit-star
  const c = s / 2, gr = g.createRadialGradient(c, c, 0, c, c, s * 0.5);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath();
  for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2, r = i % 2 ? s * 0.07 : s * 0.5; g[i ? 'lineTo' : 'moveTo'](c + Math.cos(ang) * r, c + Math.sin(ang) * r); }
  g.fill();
  const g2 = g.createRadialGradient(c, c, 0, c, c, s * 0.18); g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = g2; g.fillRect(0, 0, s, s);
}, 128);
GLOW_TEX.wrapS = GLOW_TEX.wrapT = SPARK_TEX.wrapS = SPARK_TEX.wrapT = THREE.ClampToEdgeWrapping;
const PLANE = new THREE.PlaneGeometry(1, 1);
const PILLAR = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
const fxOn = () => settings.fx !== 'classic';
const fxGain = () => (fxOn() ? 1.8 : 1);
const nearCam = (p, d = 70) => p.distanceToSquared(camera.position) < d * d;
const addMat = (map, col, op = 1) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); m.color.set(col).multiplyScalar(fxGain()); return m; };
const HALO_MATS = new Map();
function haloMat(col) {
  const key = col + (fxOn() ? 'f' : 'c');
  if (!HALO_MATS.has(key)) { const m = new THREE.SpriteMaterial({ map: GLOW_TEX, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.color.set(col).multiplyScalar(fxGain()); HALO_MATS.set(key, m); }
  return HALO_MATS.get(key);
}
function magicCircle(pos, col, r, life, opts = {}) {
  const m = new THREE.Mesh(PLANE, addMat(RUNE_TEX, col, 0.95));
  m.position.copy(pos); m.position.y += opts.y ?? 0.07;
  if (opts.face) m.lookAt(tv.copy(m.position).add(opts.face)); else m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  const spin = opts.spin ?? 2.5, follow = opts.follow;
  temp(m, life, (m, f, dt) => {
    if (follow && follow.alive) { m.position.x = follow.pos.x; m.position.z = follow.pos.z; m.position.y = follow.pos.y + (opts.y ?? 0.07); }
    const grow = f < 0.18 ? 1 - Math.pow(1 - f / 0.18, 3) : 1;
    m.scale.setScalar(r * 2 * grow * (1 + f * 0.12));
    m.rotateZ(spin * (dt || 0.016));
    m.material.opacity = 0.95 * (f < 0.7 ? 1 : (1 - f) / 0.3);
  });
  return m;
}
function ultPillar(pos, col, r, h, life) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(PILLAR, addMat(GLOW_TEX, col, 0.5)); outer.scale.set(r, h, r); outer.position.y = h / 2;
  const inner = new THREE.Mesh(PILLAR, addMat(null, 0xffffff, 0.6)); inner.scale.set(r * 0.25, h, r * 0.25); inner.position.y = h / 2;
  g.add(outer, inner); g.position.copy(pos);
  temp(g, life, (m, f) => {
    const w = f < 0.12 ? f / 0.12 : 1 - (f - 0.12) / 0.88;
    outer.scale.set(r * (0.4 + w * 0.6), h, r * (0.4 + w * 0.6)); inner.scale.set(r * 0.25 * w, h, r * 0.25 * w);
    outer.material.opacity = 0.5 * w; inner.material.opacity = 0.7 * w; outer.rotation.y += 0.05;
  });
}
function hitSpark(pos, col, s = 1, force = false) {
  if ((!fxOn() && !force) || !nearCam(pos, 45)) return;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SPARK_TEX, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sp.material.color.set(col).multiplyScalar(fxGain());
  sp.material.rotation = rand(0, Math.PI);
  sp.position.copy(pos);
  temp(sp, 0.18, (m, f) => { m.scale.setScalar(s * (0.6 + f * 1.4)); m.material.opacity = 1 - f * f; });
}
function screenFlash(col, op = 0.5, dur = 0.5) {
  const fl = $('flash');
  fl.style.transition = 'none'; fl.style.background = hex(col); fl.style.opacity = op;
  requestAnimationFrame(() => { fl.style.transition = `opacity ${dur}s`; fl.style.opacity = 0; });
}
function addShake(n) { if (fxOn()) HUD.shake = Math.min(1, (HUD.shake || 0) + n); }
function cutIn(a) { // an anime-style ultimate cut-in across the screen
  const el = $('cutin');
  if (!el) return;
  el.style.setProperty('--c', hex(a.color)); el.style.setProperty('--c2', hex(a.char.accent || a.color));
  el.querySelector('.ic').textContent = a.char.icon;
  el.querySelector('.nm').textContent = a.char.ult.name;
  el.querySelector('.who').textContent = a.char.name;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
}
function castFlourish(a, slot) {
  if (!a.alive || a.tower || !fxOn()) return;
  const near = nearCam(a.pos), col = a.color, acc = a.char.accent || col;
  if (!near) return;
  if (slot === 'ult') {
    magicCircle(a.pos, col, 5, 1.4, { spin: 1.6 });
    magicCircle(a.pos, acc, 3.2, 1.2, { spin: -3, y: 0.12 });
    if (!a.isPlayer) ultPillar(a.pos, col, 2.4, 30, 1.1); // (from inside, the pillar would just white out the screen)
    for (let k = 0; k < 2; k++) ring(a.pos, k ? 0xffffff : col, 0.5, 7 + k * 2, 0.6, 0.2 + k * 0.8);
    for (let k = 0; k < (a.isPlayer ? 0 : 40); k++) { const ang = rand(0, Math.PI * 2), r = rand(0.5, 3); spawnPart(tC.set(a.pos.x + Math.cos(ang) * r, a.pos.y + rand(0, 1), a.pos.z + Math.sin(ang) * r), bv.set(0, rand(6, 14), 0), rand(0.6, 1.1), rand(0.08, 0.16), pick([col, acc, 0xffffff, 0xffd76a])); }
    flashLight(centerOf(a, tC), col, 600, 0.6);
    const d = a.pos.distanceTo(camera.position);
    if (a.isPlayer) { cutIn(a); screenFlash(col, 0.3, 0.6); addShake(0.6); }
    else if (d < 30) { screenFlash(col, 0.2 * (1 - d / 30), 0.5); addShake(0.3 * (1 - d / 30)); }
  } else {
    const c = slot === 'sp' ? acc : col;
    magicCircle(a.pos, c, slot === 'def' ? 1.5 : 1.8, 0.6, { spin: slot === 'def' ? -4 : 4, follow: a });
    if (!a.isPlayer) magicCircle(centerOf(a, new THREE.Vector3()).addScaledVector(fwdOf(a), 0.9), c, 0.8, 0.4, { face: fwdOf(a), spin: 6, y: 0.2 });
    if (slot === 'def') for (let k = 0; k < 16; k++) { const ang = k / 16 * Math.PI * 2; spawnPart(tC.set(a.pos.x + Math.cos(ang) * 1.2, a.pos.y + 0.1, a.pos.z + Math.sin(ang) * 1.2), bv.set(0, rand(3, 6), 0), 0.6, 0.08, k % 2 ? c : 0xffffff); }
    else if (slot === 'sp') for (let k = 0; k < 20; k++) { const ang = k / 10 * Math.PI * 2; spawnPart(tC.set(a.pos.x + Math.cos(ang) * 0.9, a.pos.y + k * 0.1, a.pos.z + Math.sin(ang) * 0.9), bv.set(-Math.sin(ang) * 2, 3, Math.cos(ang) * 2), 0.6, 0.09, k % 2 ? c : 0xffffff); }
    else burst(centerOf(a, tC), 18, 5, [c, 0xffffff], 0.35, 0.08);
    flashLight(centerOf(a, tC), c, 160, 0.25);
    if (a.isPlayer) { VM.flashT = Math.max(VM.flashT || 0, 0.12); addShake(0.12); }
  }
}
// floating damage numbers for the player's hits
const DMGN = { pool: [], v: new THREE.Vector3() };
function dmgNumber(t, amt, col) {
  if (!fxOn() || amt < 0.5) return;
  if (t._dn && t._dn.on && G.time - t._dn.born < 0.25) { t._dn.v += amt; t._dn.el.textContent = Math.round(t._dn.v); t._dn.big = t._dn.v >= 40; t._dn.el.classList.toggle('big', t._dn.big); return; } // merge rapid ticks
  let n = DMGN.pool.find((x) => !x.on);
  if (!n) {
    if (DMGN.pool.length >= 48) n = DMGN.pool.reduce((x, y) => (x.born < y.born ? x : y));
    else { const el = document.createElement('div'); el.className = 'dmgn'; $('dmgLayer').appendChild(el); n = { el }; DMGN.pool.push(n); }
  }
  Object.assign(n, { on: true, born: G.time, v: amt, t, p: new THREE.Vector3(t.pos.x + rand(-0.4, 0.4), t.pos.y + t.hh + 0.2, t.pos.z + rand(-0.4, 0.4)), big: amt >= 40 });
  n.el.textContent = Math.round(amt);
  n.el.style.setProperty('--c', hex(col));
  n.el.classList.toggle('big', n.big);
  n.el.style.display = 'block';
  t._dn = n;
}
function updateDmgNumbers() {
  for (const n of DMGN.pool) {
    if (!n.on) continue;
    const f = (G.time - n.born) / 0.9;
    if (f >= 1 || f < 0 || G.state === 'menu' || !n.t.alive && f > 0.6) { n.on = false; n.el.style.display = 'none'; if (n.t._dn === n) n.t._dn = null; continue; } // (a new match restarts the clock)
    DMGN.v.copy(n.p); DMGN.v.y += f * 1.2;
    DMGN.v.project(camera);
    if (DMGN.v.z > 1) { n.el.style.display = 'none'; continue; }
    n.el.style.display = 'block';
    const pop = f < 0.12 ? 1 + (1 - f / 0.12) * (n.big ? 0.9 : 0.5) : 1;
    n.el.style.transform = `translate(${(DMGN.v.x * 0.5 + 0.5) * innerWidth}px, ${(-DMGN.v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%) scale(${pop})`;
    n.el.style.opacity = f < 0.7 ? 1 : (1 - f) / 0.3;
  }
}
// bloom: everything bright glows
const POST = { composer: null, bloom: null };
function setupPost() {
  try {
    const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
    const comp = new EffectComposer(renderer, rt);
    comp.setPixelRatio(renderer.getPixelRatio());
    comp.setSize(innerWidth, innerHeight);
    comp.addPass(new RenderPass(scene, camera));
    POST.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.45, 0.4, 0.95);
    comp.addPass(POST.bloom);
    comp.addPass(new OutputPass());
    POST.composer = comp;
  } catch (e) { console.warn('bloom unavailable', e); POST.composer = null; }
}
setupPost();
addEventListener('resize', () => { if (POST.composer) { POST.composer.setSize(innerWidth, innerHeight); POST.bloom.resolution.set(innerWidth / 2, innerHeight / 2); } });

/* ---------------- touch controls (phones & tablets) ---------------- */
const TOUCH_UI = { stick: null, look: new Map(), fireId: null, jumpId: null };
function setupTouch() {
  document.body.classList.add('touch');
  const L = $('touch');
  L.appendChild($('skills')); // the skill boxes double as the touch buttons, cooldowns and all
  const labels = { skOff: '✦ SKILL', skDef: '🛡 GUARD', skSp: '✧ SPECIAL', skUlt: '★ ULT' };
  for (const [id, t] of Object.entries(labels)) { $(id).querySelector('.key').textContent = t; $(id).dataset.act = { skOff: 'off', skDef: 'def', skSp: 'sp', skUlt: 'ult' }[id]; }
  const knob = $('stickKnob'), base = $('stickBase');
  const look = (dx, dy) => {
    const p = G.player;
    if (G.state !== 'playing' || !p || !p.alive || p.st.transforming > 0) return;
    const s = 0.0055 * settings.sens * (camera.fov / 90);
    p.yaw -= dx * s;
    p.pitch = clamp(p.pitch - dy * s, -1.55, 1.55);
  };
  L.addEventListener('touchstart', (e) => {
    e.preventDefault();
    initAudio();
    for (const t of e.changedTouches) {
      const el = document.elementFromPoint(t.clientX, t.clientY), btn = el && el.closest('[data-act]'), act = btn && btn.dataset.act;
      if (act === 'fire') { input.fire = true; TOUCH_UI.fireId = t.identifier; TOUCH_UI.look.set(t.identifier, { x: t.clientX, y: t.clientY }); btn.classList.add('down'); }
      else if (act === 'jump') { input.keys.Space = true; TOUCH_UI.jumpId = t.identifier; btn.classList.add('down'); }
      else if (act === 'pause') { if (G.state === 'playing') showPause('Tap resume to jump back in.'); }
      else if (act === 'board') input.keys.Tab = !input.keys.Tab;
      else if (act) { playerSkill(act); btn.classList.add('down'); setTimeout(() => btn.classList.remove('down'), 120); }
      else if (!TOUCH_UI.stick && t.clientX < innerWidth * 0.42) {
        TOUCH_UI.stick = { id: t.identifier, x: t.clientX, y: t.clientY };
        base.style.display = 'block'; base.style.left = t.clientX + 'px'; base.style.top = t.clientY + 'px';
        knob.style.transform = 'translate(-50%, -50%)';
      } else TOUCH_UI.look.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
  }, { passive: false });
  L.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const S = TOUCH_UI.stick;
      if (S && S.id === t.identifier) {
        let dx = t.clientX - S.x, dy = t.clientY - S.y;
        const R = 55, l = Math.hypot(dx, dy);
        if (l > R) { // drag the stick along when the thumb wanders past its edge
          S.x += dx * (1 - R / l); S.y += dy * (1 - R / l); dx = t.clientX - S.x; dy = t.clientY - S.y;
          base.style.left = S.x + 'px'; base.style.top = S.y + 'px';
        }
        input.move = { x: dx / R, y: dy / R };
        knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        continue;
      }
      const lk = TOUCH_UI.look.get(t.identifier);
      if (lk) { look(t.clientX - lk.x, t.clientY - lk.y); lk.x = t.clientX; lk.y = t.clientY; }
    }
  }, { passive: false });
  const end = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (TOUCH_UI.stick && TOUCH_UI.stick.id === t.identifier) { TOUCH_UI.stick = null; input.move = null; base.style.display = 'none'; }
      if (TOUCH_UI.fireId === t.identifier) { input.fire = false; TOUCH_UI.fireId = null; $('tFire').classList.remove('down'); }
      if (TOUCH_UI.jumpId === t.identifier) { input.keys.Space = false; TOUCH_UI.jumpId = null; $('tJump').classList.remove('down'); }
      TOUCH_UI.look.delete(t.identifier);
    }
  };
  L.addEventListener('touchend', end, { passive: false });
  L.addEventListener('touchcancel', end, { passive: false });
}
function touchAimAssist(p, dt) { // thumbs aren't mice: while firing, gently pull the crosshair onto whoever is near it
  if (!IS_TOUCH || !input.fire || !p.alive || !canAct(p)) return;
  const o = aimedFoe(p, 45, 0.96);
  if (!o) return;
  const e = eyeOf(p, tA), c = centerOf(o, tB).sub(e);
  const yaw = Math.atan2(-c.x, -c.z), pitch = Math.atan2(c.y, Math.hypot(c.x, c.z)), k = Math.min(1, dt * 3.5);
  p.yaw += angDiff(yaw, p.yaw) * k;
  p.pitch += (pitch - p.pitch) * k;
}
if (IS_TOUCH) setupTouch();

/* ---------------- ALPHA: Akane's chain sword ---------------- */
// Her katana is a string of blade plates on a glowing wire. Locked, it's a normal sword (her left click).
// Unlocked, it becomes a whip that sweeps a wide horizontal arc, or whirls all the way around her for the ult.
SK.whipLash = { dmg: 32, knock: 7, color: 0xff2a4a, verb: 'lashed' };
SK.chainSnare = { dmg: 28, color: 0xff2a4a, verb: 'reeled in' };
SK.serpentStorm = { dmg: 34, knock: 9, color: 0xff2a4a, verb: 'shredded' };
const CHAIN = {
  link: new THREE.OctahedronGeometry(0.15, 0),
  tip: new THREE.ConeGeometry(0.16, 0.7, 4),
  steel: new THREE.MeshStandardMaterial({ color: 0xf0f0f8, metalness: 0.85, roughness: 0.15, emissive: 0xff2a4a, emissiveIntensity: 0.35 }),
  glow: new THREE.MeshBasicMaterial({ color: 0xff2a4a, toneMapped: false }),
  wire: new THREE.MeshBasicMaterial({ color: 0xff6a7a, toneMapped: false }),
  wireGeo: new THREE.CylinderGeometry(0.04, 0.04, 1, 5, 1, true).rotateX(Math.PI / 2),
};
CHAIN.glow.color.multiplyScalar(2.2);
const WHIPS = []; // live chain whips: they deal damage, so they run on the game clock (pauses, hit-stop), not the effects clock
function updateWhips(dt) {
  for (let i = WHIPS.length - 1; i >= 0; i--) {
    const W = WHIPS[i];
    W.life -= dt;
    if (W.life <= 0) { scene.remove(W.g); WHIPS.splice(i, 1); continue; }
    W.update(W.g, 1 - W.life / W.max, dt);
  }
}
function clearWhips() { for (const W of WHIPS) scene.remove(W.g); WHIPS.length = 0; }
function setChainOut(a, on) { // hide the locked blade (viewmodel and the 3D model's hand) while the chain is out
  if (!a.mesh) return;
  if (!on && (a.whipT > G.time + 0.03)) return; // something else (another lash, or the Plate Storm) still has the plates out
  const prop = a.mesh.arms && a.mesh.arms[1].children.find((c) => c.userData.chainSegs);
  if (prop) prop.userData.chainSegs.visible = !on;
}
// opts: span (radians swept), dur, R (reach), dmg src, start angle; the sweep is in the caster's horizontal plane
function chainWhip(a, o) {
  const N = 26, mirror = o.mirror, yaw = a.yaw, id = G.matchId;
  const g = new THREE.Group();
  const links = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(CHAIN.link, i % 3 === 2 ? CHAIN.glow : CHAIN.steel);
    const sz = 0.55 + 0.6 * (i / N); // thin at the hilt, heavy blade plates out at the tip
    m.scale.set(sz, sz * 0.6, sz * 1.6);
    g.add(m); links.push(m);
  }
  const wires = [];
  for (let i = 0; i < N; i++) { const w = new THREE.Mesh(CHAIN.wireGeo, CHAIN.wire); g.add(w); wires.push(w); }
  const tip = new THREE.Mesh(CHAIN.tip, CHAIN.steel); tip.scale.set(1, 1, 0.35); g.add(tip);
  const tipGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xff3a5a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  tipGlow.scale.setScalar(1.6); g.add(tipGlow);
  // a fading sector of red light trailing behind the tip, and a hot white edge right behind it
  const trailPiv = new THREE.Group(); trailPiv.rotation.x = -Math.PI / 2; g.add(trailPiv);
  const tmat = basic(0xff2a4a, { opacity: 0.5, add: true }), emat = basic(0xffffff, { opacity: 0.6, add: true });
  tmat.color.multiplyScalar(fxOn() ? 1.8 : 1.1);
  const trail = new THREE.Mesh(new THREE.RingGeometry(0.3, 1, 20, 1, -0.9, 0.9), tmat), edge = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 8, 1, -0.16, 0.16), emat);
  for (const m of [trail, edge]) { m.material.side = THREE.DoubleSide; trailPiv.add(m); }
  g.scale.x = mirror;
  g.position.copy(a.pos); g.rotation.y = yaw;
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  let prev = o.start, done = false;
  const lastHit = new Map(), P = new THREE.Vector3(), Q = new THREE.Vector3(), eye = new THREE.Vector3();
  a.whipT = Math.max(a.whipT || 0, G.time + o.dur); setChainOut(a, true);
  if (a.isPlayer) VM.kick = Math.max(VM.kick || 0, 0.4);
  const y0 = a.isPlayer ? 1.05 : 1.15;
  scene.add(g);
  WHIPS.push({ g, life: o.dur, max: o.dur, update: (gg, f, dt) => {
    if (done) return;
    if (G.matchId !== id || !a.alive || a.st.charm > 0 || a.st.frozen > 0 || a.st.sleep > 0) { done = true; g.visible = false; setChainOut(a, false); a.whipT = 0; return; }
    g.position.copy(a.pos);
    // extend fast, sweep, then snap back in
    const out = f < 0.14 ? 1 - Math.pow(1 - f / 0.14, 2) : f > 0.86 ? Math.max(0.05, 1 - (f - 0.86) / 0.14) : 1;
    const e = o.span > 4 ? f : f < 0.08 ? 0 : 1 - Math.pow(1 - Math.min(1, (f - 0.08) / 0.8), 2.2);
    const phi = o.start + o.span * e, R = o.R * out;
    const lag = Math.min(0.9, (phi - prev) / Math.max(dt, 1e-3) * 0.045); // the chain bends behind a fast sweep
    for (let i = 0; i < N; i++) {
      const r0 = a.isPlayer ? 1.1 : 0.55, sN = (i + 1) / N, r = r0 + sN * (R - r0), th = phi - lag * Math.pow(sN, 1.6) * 1.3;
      links[i].position.set(Math.cos(th) * r, y0 - Math.sin(sN * Math.PI) * 0.22 * out, -Math.sin(th) * r);
      links[i].rotation.set(0, th, 0);
    }
    for (let i = 0; i < N; i++) { // stretch the wire between neighbouring links
      const A = i ? links[i - 1].position : P.set(a.isPlayer ? 0.9 : 0.35, y0, a.isPlayer ? -0.6 : -0.2), B = links[i].position;
      wires[i].position.copy(A).add(B).multiplyScalar(0.5);
      wires[i].scale.set(1, 1, A.distanceTo(B) + 0.01);
      wires[i].lookAt(Q.copy(B).applyMatrix4(g.matrixWorld));
    }
    const tp = links[N - 1].position;
    tip.position.copy(tp); tipGlow.position.copy(tp);
    tip.quaternion.setFromUnitVectors(P.set(0, 1, 0), Q.set(tp.x, 0, tp.z).normalize());
    trail.scale.setScalar(R); edge.scale.setScalar(R);
    trail.rotation.z = phi - lag * 0.6; edge.rotation.z = phi - lag * 0.3;
    trailPiv.position.y = y0 - 0.1;
    const fade = f < 0.1 ? f / 0.1 : f > 0.85 ? (1 - f) / 0.15 : 1;
    tmat.opacity = 0.55 * fade; emat.opacity = 0.8 * fade;
    // sparks thrown off the tip
    if (nearCam(a.pos, 60)) {
      g.updateMatrixWorld();
      Q.copy(tp).applyMatrix4(g.matrixWorld);
      for (let k = 0; k < 2; k++) spawnPart(Q, bv.set(rand(-3, 3), rand(0, 3), rand(-3, 3)), 0.25, 0.08, pick([0xff2a4a, 0xffffff, 0xff8a9a]));
    }
    // hits: anyone whose bearing the sweep just passed, inside the chain's current reach
    if (out > 0.5) {
      eyeOf(a, eye); eye.y -= 0.35;
      for (const t of G.actors) {
        if (!isEnemy(a, t) || !t.alive) continue;
        const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, fd = Math.hypot(dx, dz);
        if (fd - t.hr > R + 0.6 || t.pos.y + t.hh < a.pos.y - 2.2 || t.pos.y > a.pos.y + y0 + 2.4) continue;
        const lx = (dx * cosY - dz * sinY) * mirror, lz = dx * sinY + dz * cosY;
        const th = ((Math.atan2(-lz, lx) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const pad = Math.atan2(t.hr + 0.4, Math.max(fd, 0.5)); // their body width, as an angle
        const k = Math.ceil((prev - pad - th) / (2 * Math.PI)), crossT = th + 2 * Math.PI * k;
        if (crossT > phi + pad || (lastHit.has(t) && crossT - lastHit.get(t) < Math.PI)) continue;
        if (fd > 1.2 && crossT < o.start - pad) continue;
        const c = centerOf(t, new THREE.Vector3()), d = c.clone().sub(eye), dl = d.length();
        if (rayWorld(eye, d.divideScalar(dl), dl) < dl - 0.6) continue;
        lastHit.set(t, crossT);
        const sweet = fd > R * 0.66, src = o.src;
        const swing = new THREE.Vector3(-Math.sin(crossT), 0, -Math.cos(crossT)); // tangent of the sweep, in local space
        swing.x *= mirror; swing.applyAxisAngle(P.set(0, 1, 0), yaw);
        const kb = new THREE.Vector3(dx / (fd || 1), 0, dz / (fd || 1)).multiplyScalar(0.5).add(swing).normalize().multiplyScalar(src.knock);
        kb.y = 2.5;
        damage(t, src.dmg * (sweet ? 1.4 : 1), a, src, kb);
        hitSpark(c, sweet ? 0xffffff : 0xff2a4a, sweet ? 1.5 : 1, true);
        burst(c, sweet ? 22 : 12, 6, [0xff2a4a, 0xffffff, 0xff8a9a], 0.35, 0.09);
        beam(c.clone().addScaledVector(swing, 0.9).setY(c.y + 0.4), c.clone().addScaledVector(swing, -0.9).setY(c.y - 0.4), 0xff3a5a, 0.07, 0.22);
        if (sweet) { ring(t.pos, 0xffffff, 0.3, 1.8, 0.25, t.hh * 0.6); }
        play('meleeHit', a.isPlayer ? null : c, 0.8);
        if (a.isPlayer) { hitStop(sweet ? 0.05 : 0.03); addShake(sweet ? 0.25 : 0.15); }
      }
    }
    prev = phi;
  } });
  after(o.dur + 0.02, () => setChainOut(a, false));
}
SK.plateStorm = { dmg: 10, knock: 3, color: 0xff2a4a, verb: 'shredded' };
// Plate Storm: the sword comes apart. Its plates fly out and whirl round her in a ring that tilts from flat to diagonal and back,
// cutting anyone they pass through, then fly home and lock back into the blade.
function plateStorm(a) {
  const N = 8, dur = 4, R = 6.5, id = G.matchId;
  const g = new THREE.Group(), plates = [];
  const plateGeo = new THREE.BoxGeometry(0.1, 0.42, 1.1), edgeGeo = new THREE.BoxGeometry(0.12, 0.08, 1.14);
  for (let i = 0; i < N; i++) {
    const p = new THREE.Group();
    p.add(new THREE.Mesh(plateGeo, CHAIN.steel));
    const edge = new THREE.Mesh(edgeGeo, CHAIN.glow); edge.position.y = -0.22; p.add(edge);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xff3a5a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 }));
    halo.scale.setScalar(1.6); p.add(halo);
    g.add(p); plates.push(p);
  }
  const ringMat = basic(0xff2a4a, { opacity: 0.3, add: true }); ringMat.color.multiplyScalar(fxOn() ? 1.8 : 1.1);
  const ringMat2 = basic(0xff2a4a, { opacity: 0.2, add: true });
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 64), ringMat), ringM2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 64), ringMat2);
  ringM.rotation.x = ringM2.rotation.x = Math.PI / 2;
  g.add(ringM, ringM2);
  scene.add(g);
  const myEnd = G.time + dur;
  a.whipT = Math.max(a.whipT || 0, myEnd); a.plateStormT = myEnd; setChainOut(a, true);
  ring(a.pos, 0xff2a4a, 0.5, R, 0.5); ring(a.pos, 0xffffff, 0.3, R * 0.7, 0.35);
  burst(centerOf(a, tC), 30, 8, [0xff2a4a, 0xffffff, 0xff8a9a], 0.5, 0.1);
  playAt('clink', a, 1); playAt('whoosh', a, 1.4); playAt('slash', a, 0.8);
  if (a.isPlayer) { addShake(0.2); VM.kick = Math.max(VM.kick || 0, 0.5); }
  const hitT = new Map(), C = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const spin = a.isPlayer ? 5.2 : 4.6;
  let whooshT = 0, done = false;
  const finish = () => { if (done) return; done = true; if (a.whipT === myEnd) a.whipT = G.time; setChainOut(a, false); a.plateStormT = 0; };
  WHIPS.push({ g, life: dur, max: dur, update: (gg, f, dt) => {
    if (done) return;
    if (G.matchId !== id || !a.alive) { g.visible = false; finish(); return; }
    const t = f * dur;
    // fly out, whirl, then fly home
    const out = t < 0.35 ? 1 - Math.pow(1 - t / 0.35, 3) : t > dur - 0.4 ? Math.pow(Math.max(0, (dur - t) / 0.4), 1.5) : 1;
    const r = Math.max(0.05, R * out * (1 + 0.12 * Math.sin(t * 3.1)));
    centerOf(a, C); C.y += 0.1;
    g.position.copy(C);
    // the ring follows where she's facing and rocks between flat and a steep diagonal
    E.set(0, a.yaw, 0.62 * Math.sin(t * 1.4)); g.quaternion.setFromEuler(E);
    const rot = t * spin;
    for (let i = 0; i < N; i++) {
      const ang = rot + (i / N) * Math.PI * 2, p = plates[i];
      const ri = r * (i % 2 ? 1 : 0.58); // alternate plates fly an inner and an outer ring
      p.position.set(Math.cos(ang) * ri, Math.sin(t * 4 + i) * 0.25, Math.sin(ang) * ri);
      p.rotation.set(Math.sin(t * 9 + i) * 0.3, -ang, 0); // edge leading round the circle
    }
    ringM.scale.setScalar(r); ringM2.scale.setScalar(r * 0.58);
    ringMat.opacity = 0.3 * out; ringMat2.opacity = 0.2 * out;
    g.updateMatrixWorld();
    // sparks streaming off the plates
    if (nearCam(C, 60)) for (let i = 0; i < N; i += 2) { plates[i].getWorldPosition(P); spawnPart(P, bv.set(rand(-1.5, 1.5), rand(-0.5, 1.5), rand(-1.5, 1.5)), 0.3, 0.08, pick([0xff2a4a, 0xffffff, 0xff8a9a])); }
    whooshT -= dt;
    if (whooshT <= 0 && out > 0.5) { whooshT = 0.32; playAt('whoosh', a, 0.6); }
    // cuts: any plate passing through a body
    if (out > 0.3) for (const o of G.actors) {
      if (!isEnemy(a, o) || !o.alive || (hitT.get(o) || 0) > G.time) continue;
      for (let i = 0; i < N; i++) {
        plates[i].getWorldPosition(P);
        const dx = P.x - o.pos.x, dz = P.z - o.pos.z;
        if (dx * dx + dz * dz > (o.hr + 0.75) ** 2 || P.y < o.pos.y - 0.6 || P.y > o.pos.y + o.hh + 0.6) continue;
        hitT.set(o, G.time + 0.35);
        const kx = o.pos.x - C.x, kz = o.pos.z - C.z, kl = Math.hypot(kx, kz) || 1;
        damage(o, SK.plateStorm.dmg, a, SK.plateStorm, tB.set(kx / kl, 0.3, kz / kl).multiplyScalar(SK.plateStorm.knock));
        const c = centerOf(o, new THREE.Vector3());
        hitSpark(c, 0xff2a4a, 0.9, true);
        burst(c, 8, 5, [0xff2a4a, 0xffffff], 0.3, 0.08);
        play('meleeHit', a.isPlayer ? null : c, 0.5);
        if (a.isPlayer) hitStop(0.015);
        break;
      }
    }
    if (f > 0.985) { // the plates lock home
      finish();
      burst(centerOf(a, tC), 16, 4, [0xff2a4a, 0xffffff], 0.3, 0.08);
      playAt('clink', a, 1);
    }
  } });
  after(dur + 0.05, finish);
}
SKILL_FN.chainblade = {
  off(a) {
    const mirror = (a.whipSide = -(a.whipSide || 1));
    chainWhip(a, { mirror, start: Math.PI * 0.08, span: Math.PI * 0.84, dur: 0.42, R: 11, src: SK.whipLash });
    playAt('whoosh', a, 1.3); playAt('slash', a, 0.8);
    after(0.05, () => playAt('clink', a, 0.7));
  },
  def(a) { plateStorm(a); },
  ult(a) {
    chainWhip(a, { mirror: 1, start: 0, span: Math.PI * 7, dur: 1.75, R: 13, src: SK.serpentStorm });
    ring(a.pos, 0xff2a4a, 1, 13, 0.6); ring(a.pos, 0xffffff, 0.5, 9, 0.4);
    a.st.guard = Math.max(a.st.guard || 0, 1.5);
    playAt('moon', a); playAt('whoosh', a, 1.5);
    for (let k = 1; k < 7; k++) after(k * 0.25, () => a.alive && playAt('whoosh', a, 1.1));
  },
};
CHAR_BY_ID.chainblade.sp.fn = (a) => { // Chain Snare: fling the chain straight out; reel in whoever it bites
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const tr = trace(eye, fwd, 20, a, false), end = eye.clone().addScaledVector(fwd, tr.t);
  const hand = muzzleOf(a, fwd, new THREE.Vector3());
  // the chain shoots out link by link
  for (let k = 0; k < 14; k++) {
    const p = hand.clone().lerp(end, (k + 1) / 14);
    after(k * 0.008, () => { const m = new THREE.Mesh(CHAIN.link, k % 3 === 2 ? CHAIN.glow : CHAIN.steel); m.position.copy(p); m.lookAt(end); m.scale.set(1, 0.6, 1.6); temp(m, 0.32, (mm, f) => mm.scale.setScalar(1 - f * 0.7)); });
  }
  beam(hand, end, 0xff2a4a, 0.05, 0.3); beam(hand, end, 0xffffff, 0.02, 0.2);
  playAt('whoosh', a, 1.2); playAt('clink', a, 0.8);
  a.whipT = Math.max(a.whipT || 0, G.time + 0.3); setChainOut(a, true); after(0.3, () => setChainOut(a, false));
  const t = tr.hits.length && tr.hits[0].a;
  if (!t) { burst(end, 8, 4, [0xff2a4a, 0xffffff], 0.3, 0.07); hitSpark(end, 0xff2a4a, 0.6); return; }
  const c = centerOf(t, new THREE.Vector3());
  damage(t, SK.chainSnare.dmg, a, SK.chainSnare);
  hitSpark(c, 0xffffff, 1.4, true); burst(c, 20, 6, [0xff2a4a, 0xffffff], 0.4, 0.09);
  play('meleeHit', a.isPlayer ? null : c, 1);
  if (t.alive && knockMul(t) > 0) {
    const dx = a.pos.x - t.pos.x, dz = a.pos.z - t.pos.z, l = Math.hypot(dx, dz) || 1, need = Math.max(0, l - 2.2);
    const k = Math.min(1, knockMul(t) + 0.3), vy = 6, hs = need / (2 * vy / GRAVITY) * k; // a hop that lands them at her feet
    t.vel.set(dx / l * hs, vy, dz / l * hs);
    t.grounded = false; t.padFlight = false;
  }
  if (a.isPlayer) { hitStop(0.05); addShake(0.2); }
};
BOT_SKILL.chainblade = { off: (b, d) => d > 2 && d < 11, def: (b, d) => d < 7, ult: (b, d) => d < 12 };

/* ---------------- main loop ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  let gdt = dt;
  if (G.hitstop > 0) { G.hitstop -= dt; gdt = dt * 0.06; } // hit-stop: the world freezes for a beat when your blade connects
  if (G.state === 'playing') update(gdt);
  if (G.state === 'menu' || !G.player) {
    G.menuT += dt;
    const a = G.menuT * 0.07;
    camera.position.set(Math.cos(a) * 30, 14, Math.sin(a) * 30);
    camera.lookAt(0, 2, 0);
    updatePrism(dt, t);
  } else {
    const p = G.player;
    if (p.alive && p.st.transforming > 0) {
      // third-person orbit during the transformation sequence
      const f = 1 - p.st.transforming / TRANSFORM_TIME, ang = p.yaw * 0.3 + f * 2;
      camera.position.set(p.pos.x + Math.sin(ang) * 4, p.pos.y + 1.6, p.pos.z + Math.cos(ang) * 4);
      camera.lookAt(p.pos.x, p.pos.y + 1.1, p.pos.z);
    } else if (p.alive) {
      camera.position.set(p.pos.x, p.pos.y + EYE, p.pos.z);
      camera.rotation.set(p.pitch, p.yaw, 0);
      if (HUD.shake > 0) { // screen shake from big hits and ultimates
        const k = HUD.shake * HUD.shake;
        camera.position.x += rand(-1, 1) * 0.12 * k; camera.position.y += rand(-1, 1) * 0.12 * k; camera.position.z += rand(-1, 1) * 0.12 * k;
        camera.rotation.z += rand(-1, 1) * 0.025 * k;
        HUD.shake = Math.max(0, HUD.shake - dt * 2.2);
      }
    }
    const fov = p.alive && p.st.scope > 0 ? 32 : 90; // Shion's Starscope zooms in
    if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix(); }
    if (!p.alive) {
      camera.position.set(p.pos.x, Math.max(p.pos.y + 0.4, camera.position.y - dt * 2), p.pos.z);
      camera.rotation.z = Math.min(camera.rotation.z + dt, 0.5);
    }
    if (G.state === 'playing' || G.state === 'paused') updateHUD(dt);
    updateVM(gdt, p);
    if (G.camOverride) { camera.position.copy(G.camOverride.pos); camera.lookAt(G.camOverride.look); } // debug screenshots only
  }
  if (G.state !== 'paused' && G.state !== 'ended') updateFX(dt);
  updateAmbient(dt, t);
  if (W.group) {
    W.group.traverse((o) => {
      if (o.userData.isSky) o.position.copy(camera.position);
      if (o.userData.followCam) o.position.copy(camera.position).add(o.userData.followCam);
      if (o.userData.bob !== undefined) o.position.y += Math.sin(t * 0.5 + o.userData.bob) * dt * 0.4;
      if (o.userData.drift) { o.position.x += o.userData.drift * dt; if (o.position.x > 160) o.position.x = -160; }
      if (o.userData.tick) o.userData.tick(o, dt, t);
    });
    for (const p of W.pads) p.rings.forEach((r) => {
      const f = (t * 0.8 + r.userData.ph) % 1;
      r.position.y = f * 2.2;
      r.scale.setScalar(1 - f * 0.4);
      r.material.opacity = (1 - f) * 0.8;
    });
  }
  if (fxOn() && POST.composer) POST.composer.render();
  else { renderer.clear(); renderer.render(scene, camera); }
  updateDmgNumbers();
  const p = G.player;
  if (G.state !== 'menu' && p && p.alive && p.st.transforming <= 0 && !(p.st.scope > 0) && !G.camOverride) {
    renderer.clearDepth();
    renderer.render(vmScene, vmCamera);
  }
}

/* ---------------- input ---------------- */
const DEBUG = new URLSearchParams(location.search).has('debug');
function autopilot() { // debug: let the bot brain drive the player so whole runs can be simulated
  const p = G.player;
  p.ai = { diff: DIFFS.normal, target: null, visible: false, react: 0, thinkT: 0, aimErr: new THREE.Vector3(), aimErrT: 0,
    strafe: 1, strafeT: 0, path: null, pi: 0, repathT: 0, stuck: 0, lastSeen: new THREE.Vector3(), lastSeenT: -99, huntLast: false, forceRandom: false };
  G.autopilot = true;
}
if (DEBUG) window.arena = { G, W, settings, input, useSkill, startTransform, update, autopilot, makeGirl, CHAR_BY_ID, scene, BOONS, SHOP, buy, rayWorld };
function lockPointer() {
  if (DEBUG || IS_TOUCH) {
    G.state = 'playing'; $('pause').classList.add('hidden');
    const de = document.documentElement; // real fullscreen where the browser allows it (not iPhone Safari: use Add to Home Screen there)
    if (IS_TOUCH && !document.fullscreenElement && de.requestFullscreen) de.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    return;
  }
  try {
    const r = canvas.requestPointerLock();
    if (r && r.catch) r.catch(() => showPause('Click resume to start.'));
  } catch { showPause('Click resume to start.'); }
}
function showPause(tip) {
  if (G.over || G.state === 'menu' || G.state === 'ended') return;
  G.state = 'paused';
  $('pauseTip').textContent = tip || 'Click resume to jump back in.';
  $('pause').classList.remove('hidden');
  input.fire = false;
  input.keys = {}; input.move = null;
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    if (G.state === 'paused') { G.state = 'playing'; $('pause').classList.add('hidden'); }
  } else if (G.state === 'playing') showPause();
});
document.addEventListener('pointerlockerror', () => showPause('Couldn\'t capture the mouse. Click resume to try again.'));
document.addEventListener('mousemove', (e) => {
  const p = G.player;
  if (G.state !== 'playing' || !p || !p.alive || p.st.transforming > 0) return;
  const s = 0.0022 * settings.sens * (camera.fov / 90); // slower turning while scoped in
  p.yaw -= e.movementX * s;
  p.pitch = clamp(p.pitch - e.movementY * s, -1.55, 1.55);
});
document.addEventListener('mousedown', (e) => {
  if (G.state !== 'playing') return;
  if (e.button === 0) input.fire = true;
  if (e.button === 2) playerSkill('off');
  if (e.button === 1) { e.preventDefault(); playerSkill('sp'); }
});
document.addEventListener('mouseup', (e) => { if (e.button === 0) input.fire = false; });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') e.preventDefault();
  if (shopKey(e)) return;
  if (G.state !== 'playing') return;
  if (e.code === 'Space') e.preventDefault();
  if (!e.repeat) {
    if (e.code === 'KeyE' || e.code === 'ShiftLeft') playerSkill('def');
    if (e.code === 'KeyQ' || e.code === 'KeyF') playerSkill('ult');
    if (e.code === 'KeyR' || e.code === 'KeyC') playerSkill('sp');
  }
  input.keys[e.code] = true;
});
document.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; input.fire = false; input.move = null; });

/* ---------------- menu wiring ---------------- */
const PASSIVE2 = { // everyone's second passive
  love: ['Puppy Love', 'anyone who hits you has a 10% chance to be charmed for a moment'],
  water: ['Undertow', '+15% damage to soaked enemies'],
  lightning: ['Ionized', 'you move 8% faster'],
  guns: ['Quick Draw', 'your first shot after 1.5s without firing deals double damage'],
  sword: ['Unshakeable', 'charm and sleep last half as long on you'],
  cosmic: ['Starfall Hunter', '+20% damage to enemies in the air'],
  summon: ['Mother Hen', 'every familiar hit heals you 1.5 HP'],
  fire: ['Wildfire', '+20% damage to burning enemies'],
  ice: ['Shatter', '+30% damage to frozen enemies, and +10% per chill stack'],
  idol: ['Encore', 'every takedown resets Bass Drop'],
  sweets: ['Sugar Rush', 'every takedown gives you a 4s burst of speed'],
  wind: ['Slipstream', '15% chance for projectiles to be blown aside'],
  flower: ['Pollen', 'every 4th hit roots the target for a moment'],
  moon: ['Lunar Leap', '+20% damage while you\'re in the air'],
  tarot: ['Fate\'s Favour', '10% chance to completely shrug off a hit'],
  cat: ['Predator', '+20% damage to enemies below half health'],
  dream: ['Drowsy Aura', 'enemies within 5m of you move 15% slower'],
  brawler: ['Guts', 'below 30% health, take 25% less damage'],
  thorn: ['Root Rot', '+25% damage to rooted enemies'],
  vamp: ['Night Walker', '10% faster, 20% faster below half health'],
  puppet: ['Silk Shield', 'a fresh 15-point ward of silk every 8s'],
  fallen: ['Wrath', '+2% damage for every 10% of your health missing'],
  clock: ['Haste', 'skill cooldowns recover 20% faster'],
  dawn: ['Sunrise', 'every takedown restores 30 HP'],
  eclipse: ['Umbral Crown', 'takes 15% less damage'],
};
for (const [id, [name, desc]] of Object.entries(PASSIVE2)) if (CHAR_BY_ID[id] && !CHAR_BY_ID[id].passive2) CHAR_BY_ID[id].passive2 = { name, desc };
const charBtn = (c) => `<button data-char="${c.id}" style="--c:${hex(c.color)}"><div class="sw" style="background:${hex(c.color)}">${c.icon}</div><b>${c.name}</b>${c.alpha ? '<i class="alpha">ALPHA TEST</i>' : ''}<small>${c.title.replace('Magical Girl of ', '')}</small></button>`;
function renderChars() {
  $('charChoices').innerHTML = [...CHARS, ...(settings.cheatDawn ? [DAWN_PC] : [])].map(charBtn).join('');
  $('rivalChoices').innerHTML = RIVAL_DEFS.map(charBtn).join('');
  document.querySelectorAll('.charGrid button').forEach((b) => b.addEventListener('click', () => { settings.char = b.dataset.char; saveSettings(); syncMenu(); }));
}
function toggleDawn() { // cheat: play as Hikari Dawnstar
  settings.cheatDawn = !settings.cheatDawn;
  if (!settings.cheatDawn && settings.char === 'dawn') settings.char = 'love';
  if (settings.cheatDawn) settings.char = 'dawn';
  saveSettings(); renderChars(); syncMenu(); syncCheat();
  $('cheatMsg').textContent = settings.cheatDawn ? 'Hikari Dawnstar unlocked! She can appear in Deathmatch too.' : 'Hikari has returned to the sky.';
}
function syncCheat() {
  const b = $('cheatBtn');
  b.textContent = settings.cheatDawn ? '☀ Cheat ON: Hikari Dawnstar' : '☀ Cheat: play as Hikari';
  b.classList.toggle('on', !!settings.cheatDawn);
}
renderChars();
$('cheatBtn').addEventListener('click', toggleDawn);
syncCheat();
const dsc = (k) => (settings.mode !== 'defense' && k.descDM) || k.desc;
function syncMenu() {
  const c = CHAR_BY_ID[settings.char];
  document.querySelectorAll('.charGrid button').forEach((b) => b.classList.toggle('on', b.dataset.char === settings.char));
  $('charInfo').style.setProperty('--c', hex(c.color));
  $('charInfo').innerHTML = `<b>${c.icon} ${c.name}</b>, ${c.title} · ${c.hp} HP${c.speed > 1 ? ` · ${Math.round((c.speed - 1) * 100)}% faster` : ''}<br>
    <b>Weapon:</b> ${c.main.name}, ${c.main.desc}<br>
    <b>Right click:</b> ${c.off.name}, ${dsc(c.off)} · <b>E:</b> ${c.def.name}, ${dsc(c.def)}<br>
    ${c.sp ? `<b>R special:</b> ${c.sp.name}, ${dsc(c.sp)}<br>` : ''}
    <b>Q ultimate:</b> ${c.ult.name}, ${dsc(c.ult)}<br>
    <b>Passive:</b> ${c.passive.name}, ${c.passive.desc}${c.passive2 ? ` · <b>${c.passive2.name}</b>, ${c.passive2.desc}` : ''}${c.passive3 ? ` · <b>${c.passive3.name}</b>, ${c.passive3.desc}` : ''}`;
  document.querySelectorAll('#levelChoices button').forEach((b) => b.classList.toggle('on', +b.dataset.level === settings.level));
  document.querySelectorAll('#modeChoices button').forEach((b) => b.classList.toggle('on', b.dataset.mode === settings.mode));
  document.querySelectorAll('#diffSeg button').forEach((b) => b.classList.toggle('on', b.dataset.diff === settings.diff));
  document.querySelectorAll('#fxSeg button').forEach((b) => b.classList.toggle('on', b.dataset.fx === (settings.fx || 'flashy')));
  $('bots').value = settings.bots; $('botsVal').textContent = settings.bots;
  $('botsLabel').textContent = settings.mode === 'defense' ? 'Allies' : 'Rivals';
  $('sens').value = settings.sens; $('sensVal').textContent = (+settings.sens).toFixed(1);
  $('vol').value = settings.vol; $('volVal').textContent = Math.round(settings.vol * 100);
}
document.querySelectorAll('#levelChoices button').forEach((b) => b.addEventListener('click', () => {
  settings.level = +b.dataset.level; saveSettings(); syncMenu(); buildWorld(settings.level);
}));
document.querySelectorAll('#modeChoices button').forEach((b) => b.addEventListener('click', () => { settings.mode = b.dataset.mode; saveSettings(); syncMenu(); }));
document.querySelectorAll('#diffSeg button').forEach((b) => b.addEventListener('click', () => { settings.diff = b.dataset.diff; saveSettings(); syncMenu(); }));
document.querySelectorAll('#fxSeg button').forEach((b) => b.addEventListener('click', () => { settings.fx = b.dataset.fx; settings.fxPicked = true; saveSettings(); syncMenu(); HALO_MATS.clear(); }));
$('bots').addEventListener('input', (e) => { settings.bots = +e.target.value; saveSettings(); syncMenu(); });
$('sens').addEventListener('input', (e) => { settings.sens = +e.target.value; saveSettings(); syncMenu(); });
$('vol').addEventListener('input', (e) => { settings.vol = +e.target.value; saveSettings(); syncMenu(); if (master) master.gain.value = settings.vol; });
$('startBtn').addEventListener('click', () => { initAudio(); startMatch(); });
$('resumeBtn').addEventListener('click', () => { initAudio(); lockPointer(); });
$('restartBtn').addEventListener('click', () => { $('pause').classList.add('hidden'); startMatch(); });
$('quitBtn').addEventListener('click', toMenu);
$('againBtn').addEventListener('click', () => { initAudio(); startMatch(); });
$('menuBtn').addEventListener('click', toMenu);
if (IS_TOUCH) $('mobileNote').style.display = 'block';

settings.level = clamp(settings.level | 0, 0, LEVELS.length - 1);
if (!DIFFS[settings.diff]) settings.diff = 'normal';
if (!CHAR_BY_ID[settings.char] || RETIRED.has(settings.char) || GUARD_DEFS[settings.char] || (settings.char === 'dawn' && !settings.cheatDawn)) settings.char = 'love';
syncMenu();
buildWorld(settings.level);
requestAnimationFrame(frame);
