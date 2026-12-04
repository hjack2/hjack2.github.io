import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

/* ---------------- the five magical girls ---------------- */
const CHARS = [
  {
    id: 'love', name: 'Aiko Heartbeat', title: 'Magical Girl of Love', icon: '♥', style: 'twin',
    color: 0xff5fa8, hair: 0xff9ad0, outfit: 0xffffff, accent: 0xff3f95, hp: 100, speed: 1.0,
    main: { name: 'Cupid Blaster', desc: 'homing heart shots', kind: 'proj', rate: 0.45, dmg: 24, speed: 38, size: 0.2, splash: 8, radius: 1.6, knock: 2.5,
      homing: 2.6, life: 3, vis: 'heart', color: 0xff6fb8, sfx: 'heartShot', pref: 14, verb: 'shot down', fx: 'pop' },
    off: { name: 'Heartbreaker', cd: 8, desc: 'lob a heart bomb that charms anyone caught in it' },
    def: { name: 'Lovely Aura', cd: 14, desc: 'heal 60 HP over 2.5s' },
    ult: { name: 'Total Infatuation', desc: 'a giant heart that charms everyone it engulfs for 3s' },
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
    main: { name: 'Tide Cannon', desc: 'rapid-fire water bolts', kind: 'proj', rate: 0.12, dmg: 10, speed: 60, size: 0.2, splash: 4, radius: 1.4, knock: 2.2,
      life: 2.5, vis: 'drop', color: 0x5fc8ff, sfx: 'water', pref: 12, verb: 'soaked', fx: 'drip' },
    off: { name: 'Riptide Wave', cd: 6, desc: 'a wide wave that blasts enemies away' },
    def: { name: 'Bubble Barrier', cd: 11, desc: 'take 75% less damage and heal 30 HP over 3.5s' },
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
    main: { name: 'Volt Rifle', desc: 'instant lightning bolts', kind: 'hitscan', rate: 0.2, dmg: 12, spread: 0.006, color: 0xffe14d, sfx: 'zap', pref: 20, verb: 'zapped', bolt: true },
    off: { name: 'Chain Lightning', cd: 8, desc: 'a bolt that arcs between up to 3 enemies' },
    def: { name: 'Flash Step', cd: 6, desc: 'blink 10m in your movement direction' },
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
    off: { name: 'Crimson Dash', cd: 6, desc: 'dash forward, slicing through anyone in your path' },
    def: { name: 'Parry Stance', cd: 10, desc: 'block everything for 1.4s and reflect 60% back' },
    ult: { name: 'Blood Moon Slash', desc: 'a giant crimson crescent that cuts through everyone' },
    quotes: {
      kill: ['Your blade was too dull.', 'One cut. One victory.', 'Hmph. Unworthy.', 'The crimson blade claims another!', 'Return when you\'ve trained.'],
      death: ['My blade... broke...?', 'A worthy... opponent...', 'I have... dishonored my sword...', 'This is but a scratch!'],
      ult: 'Bloom, crimson moon! BLOOD MOON SLASH!',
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
    ult: { name: 'Big Bang', desc: 'a black hole that drags everyone in, then goes supernova' },
    quotes: {
      kill: ['Return to stardust~', 'It was written in the stars.', 'You\'ve been eclipsed!', 'The cosmos has spoken.', 'Twinkle, twinkle... you\'re done.'],
      death: ['My light... fades...', 'Even stars... burn out...', 'Swallowed by the dark...', 'I\'ll be reborn... in a nebula...'],
      ult: 'Collapse, little star... BIG BANG!',
      transform: 'Galaxies, bow before me! CELESTIAL EMPRESS FORM!',
    },
  },
];
const CHAR_BY_ID = Object.fromEntries(CHARS.map((c) => [c.id, c]));

const DIFFS = {
  easy:   { react: 0.85, turn: 4,   err: 2.6, fireMul: 1.8,  speed: 0.8,  jump: 0.25, lead: 0.3, skill: 0.5 },
  normal: { react: 0.5,  turn: 6.5, err: 1.5, fireMul: 1.35, speed: 0.92, jump: 0.55, lead: 0.6, skill: 1 },
  hard:   { react: 0.3,  turn: 10,  err: 0.85, fireMul: 1.1, speed: 1.0,  jump: 0.9,  lead: 0.9, skill: 1.6 },
};

/* ---------------- settings ---------------- */
const SETTINGS_KEY = 'gabboArena.settings';
const settings = { char: 'love', level: 0, mode: 'dm', bots: 4, diff: 'normal', sens: 1, vol: 0.6 };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch { /* ignore */ }
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ } }

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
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
};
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
  };
  L.add(-32, -1, -32, 32, 0, 32, 'floor');
  L.add(-33, 0, -33, 33, 16, -32, 'wall', { noNav: true });
  L.add(-33, 0, 32, 33, 16, 33, 'wall', { noNav: true });
  L.add(-33, 0, -32, -32, 16, 32, 'wall', { noNav: true });
  L.add(32, 0, -32, 33, 16, 32, 'wall', { noNav: true });
  L.add(-33, 16, -33, 33, 17, 33, 'ceiling', { noNav: true }); // invisible lid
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
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.add(sx * 14 - 1.25, 0, sz * 14 - 1.25, sx * 14 + 1.25, 13, sz * 14 + 1.25, 'pillar', { noNav: true });
  // verandas
  L.add(25, 0, -18, 32, 5, 18, 'wood'); L.stairs('z', 26, 31, 18, 1, 0, 5, 0.7);
  L.add(-32, 0, -18, -25, 5, 18, 'wood'); L.stairs('z', -31, -26, -18, -1, 0, 5, 0.7);
  L.pad(19, 0, 0, 28.5, 5, 0); L.pad(-19, 0, 0, -28.5, 5, 0);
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
  L.item('mega', 0, 0, 8.8);
  L.item('charge', 22, 6, -22); L.item('charge', -22, 6, 22);
  L.item('armor', 22, 6, 22); L.item('armor', -22, 6, -22);
  L.item('health', 0, 0, -31); L.item('health', 0, 0, 31);
  L.item('health', 30, 3, -4); L.item('health', -30, 3, 4); L.item('health', 6, 0, -3); L.item('health', -6, 0, 3);
  L.env = envSkyPalace;
  return L;
}
const LEVELS = [defShrine, defSkyPalace];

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
function sakuraTree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 12 * s, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a33, roughness: 0.9 }));
  trunk.position.y = 6 * s;
  g.add(trunk);
  const blossom = new THREE.MeshStandardMaterial({ color: 0xffb3d6, roughness: 0.8, emissive: 0xff70b0, emissiveIntensity: 0.12, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(2.6, 4.2) * s, 1), blossom);
    b.position.set(rand(-4, 4) * s, rand(12, 17) * s, rand(-4, 4) * s);
    b.castShadow = true;
    g.add(b);
  }
  g.position.set(x, 0, z);
  return g;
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
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand(-0.1, 0.1), r = rand(38, 46);
    group.add(sakuraTree(Math.cos(a) * r, Math.sin(a) * r, rand(1, 1.35)));
  }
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
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.45, metalness: o.m ?? 0.2, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1 });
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
  const skin = std(cosmic ? 0xf0e8ff : 0xffe2d2, { r: 0.8, m: 0 }), hair = cosmic ? starry(0xc8c8ff) : std(c.hair, { r: 0.5, m: 0.05 });
  const outfit = cosmic ? starry(0xffffff) : std(c.outfit, { r: 0.6, m: 0.05 }), white = std(c.id === 'guns' ? 0xf4f0f8 : 0xffffff, { r: 0.7, m: 0 });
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
  g.add(mesh(new THREE.CylinderGeometry(0.17, c.id === 'sword' ? 0.38 : 0.48, 0.46, 18, 1, true), skirtMat, 0, 0.86, 0));
  const frill = mesh(new THREE.TorusGeometry(c.id === 'sword' ? 0.37 : 0.47, 0.04, 6, 24), c.id === 'guns' ? accent : white, 0, 0.64, 0); frill.rotation.x = Math.PI / 2;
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
  if (c.id === 'guns') arms[0].add(buildHandProp('guns'));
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
  } else if (c.style === 'ponytail') {
    const tail = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, 0, 0.0, 0.3); tail.scale.set(0.6, 1.9, 0.6); tail.rotation.x = 0.5; head.add(tail);
    head.add(mesh(new THREE.TorusGeometry(0.235, 0.025, 6, 24), accent, 0, 0.1, 0.0).rotateX(Math.PI / 2 - 0.15));
    const bow = mesh(GEO.cube, accent, 0, 0.18, 0.22); bow.scale.set(0.22, 0.08, 0.05); head.add(bow);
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
  g.add(bubble, parry);
  g.traverse((o) => { if (o.isMesh && o !== bubble && o !== parry) o.castShadow = true; });
  return { group: g, legs, arms, head, flashMats, formParts, bubble, parry, wings: formParts.children.slice(0, 2) };
}

/* ---------------- effects ---------------- */
const FX = { n: 900, parts: [], idx: 0, beams: [], booms: [], lights: [], temps: [], mtx: new THREE.Matrix4(), col: new THREE.Color() };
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
  FX.mesh.setColorAt(i, FX.col.set(color));
  FX.mesh.instanceColor.needsUpdate = true;
}
const tv = new THREE.Vector3(), bv = new THREE.Vector3();
function burst(p, n, speed, color, life = 0.5, s = 0.08, grav = 0) {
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
  B.m.material.color.set(color);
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
  B.m.material.color.set(color);
  B.m.visible = true;
  B.life = B.max = life;
  B.r = r;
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
function ring(p, color, r0, r1, life, y = 0.1) {
  const m = mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), basic(color, { opacity: 1, add: true }), p.x, p.y + y, p.z);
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
  const sky = W.def && W.def.name === 'Moonlit Sky Palace';
  AMB.mesh.material.color.set(sky ? 0xd8e8ff : 0xffb6dd);
  for (let i = 0; i < AMB.n; i++) {
    const a = AMB.data[i];
    a.p.y -= dt * a.sp * (sky ? 0.3 : 1);
    a.p.x += Math.sin(t * 0.7 + a.ph) * dt * 0.8;
    a.p.z += Math.cos(t * 0.5 + a.ph) * dt * 0.5 + dt * 0.4;
    if (a.p.y < (sky ? -10 : 0)) { a.p.y = sky ? 18 : 16; a.p.x = rand(-34, 34); a.p.z = rand(-34, 34); }
    if (a.p.z > 34) a.p.z = -34;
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
  if (w.group.userData.spin) w.group.userData.spin.forEach((r, k) => { r.rotation.x = t * (2 + k); r.rotation.y = t * (1.5 + k); });
  if (w.group.userData.orbit) w.group.userData.orbit.forEach((o, k) => {
    const a = t * 3 + (k * Math.PI) / 2;
    o.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.42);
  });
  if (w.group.userData.blade) {
    VM.swing = Math.max(0, VM.swing - dt * 4.5);
    const s = Math.sin((1 - VM.swing) * Math.PI) * (VM.swing > 0 ? 1 : 0);
    const parry = p.st.parry > 0 ? 1 : 0;
    w.group.userData.blade.rotation.set(0.9 - s * 1.7 + parry * 0.6, s * 0.8 + parry * -0.6, -0.3 - s * 1.3 + parry * 1.6);
    w.group.position.x = -s * 0.25 - parry * 0.2;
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
const G = { matchId: 0, state: 'menu', actors: [], player: null, projectiles: [], pickups: [], vortices: [], meteors: [], time: 0, matchTime: 0, over: false, mode: 'dm', zone: null, zoneMesh: null, menuT: 0, prism: null };
const input = { keys: {}, fire: false };
const HUD = { hurt: 0, hit: 0, centerT: 0, pickupT: 0, sbT: 0, targetT: 0 };

const newStatus = () => ({
  charm: 0, charmBy: null, heal: 0, healRate: 0, bubble: 0, invis: 0, speed: 0, parry: 0,
  thunder: 0, thunderTick: 0, deadeye: 0, dash: 0, dashDir: new THREE.Vector3(), dashHit: new Set(),
  blinkInv: 0, form: 0, transforming: 0, fxT: 0,
});
function makeActor(c, isPlayer, suffix = '') {
  const a = {
    char: c, name: isPlayer ? c.name : c.name + suffix, color: c.color, isPlayer, team: 0, hr: 0.45, hh: PH,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, lastWish: { x: 0, z: 0 },
    health: c.hp, armor: 0, cd: 0, cdOff: 0, cdDef: 0, ult: 0, side: 1, st: newStatus(), hist: [], histT: 0,
    alive: false, frags: 0, deaths: 0, lives: ROYALE_LIVES, eliminated: false, placement: 0,
    grounded: false, padFlight: false, padCd: 0, protect: 0, respawnT: 0,
    lastAttacker: null, lastAttackT: -99, lastHurtT: -99, zoneT: 0, decayT: 0, flash: 0, animT: 0, killer: null,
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
    const near = pts.filter((p) => p.distanceTo(G.def.crystal.pos) < 20);
    if (near.length) return pick(near);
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
  a.cd = 0.3; a.cdOff = Math.min(a.cdOff, 2); a.cdDef = Math.min(a.cdDef, 2);
  a.st = newStatus();
  a.hist = [];
  a.alive = true; a.protect = 1.2; a.padFlight = false; a.lastAttacker = null; a.killer = null;
  if (a.mesh) { a.mesh.group.visible = true; a.mesh.group.scale.setScalar(1); a.mesh.formParts.visible = false; }
  burst(new THREE.Vector3(a.pos.x, a.pos.y + 1, a.pos.z), 30, 5, 'rainbow', 0.8, 0.1);
  playAt('pickup', a, 0.6);
}
const isEnemy = (a, b) => b.alive && a.team !== b.team;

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
  const text = Array.isArray(q) ? pick(q) : q;
  const id = G.matchId;
  const go = () => {
    if (id !== G.matchId) return;
    chatLine(`<b style="color:${hex(a.color)}">${a.char.icon} ${a.name}${a.isPlayer ? ' (you)' : ''}:</b> <i>"${text}"</i>`);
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
      if (!a.alive || a.mob || a.st.transforming > 0) continue;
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
    if (!a.alive || a.mob || a.st.transforming > 0) continue;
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
  else centerMsg(`${a.name} is transforming!`, 2, 'Ultimate Form incoming...');
  feed(`${nameTag(a)} grabbed the <b style="color:#ffd76a">Prism Heart</b>!`);
}
function finishTransform(a) {
  a.st.form = FORM_TIME;
  a.health = Math.min(a.char.hp + 150, a.health + 100);
  a.ult = 100;
  a.cdOff = 0; a.cdDef = 0;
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
const nameTag = (a) => `<span style="color:${hex(a.color)}">${a.isPlayer ? 'You' : a.name}</span>`;
const canAct = (a) => a.alive && a.st.charm <= 0 && a.st.transforming <= 0 && a.st.dash <= 0 && a.st.deadeye <= 0;
function reveal(a) { if (a.st.invis > 0) { a.st.invis = 0; burst(centerOf(a, tA), 12, 3, [0x444444, 0xff5f9a], 0.4, 0.1); } a.protect = 0; }

function attack(a) {
  const m = a.char.main;
  const eye = eyeOf(a, new THREE.Vector3());
  const fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  a.cd = m.rate * (a.isPlayer ? 1 : a.ai.diff.fireMul) * (a.st.form > 0 ? 0.75 : 1);
  reveal(a);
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
    const tr = trace(eye, d, 250, a, false);
    const end = tA.copy(eye).addScaledVector(d, tr.t);
    if (m.bolt) bolt(muzzle, end, m.color, 0.05, 0.1, 6, 0.25);
    else beam(muzzle, end, m.color, 0.03, 0.07);
    if (tr.hits.length) {
      const h = tr.hits[0].a;
      burst(end, 4, 3, m.bolt ? [0xffe14d, 0xffffff] : h.color, 0.3, 0.06);
      damage(h, m.dmg, a, m, tB.copy(d).multiplyScalar(0.5));
    } else burst(end, 2, 2, m.color, 0.3, 0.05);
  } else if (m.kind === 'melee') {
    melee(a, m, eye, fwd);
  } else shoot(a, m);
}
function melee(a, m, eye, fwd) {
  // a visible arc of slash particles
  const rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
  for (let k = 0; k < 16; k++) {
    const t = k / 15 - 0.5;
    tC.copy(eye).addScaledVector(fwd, 1.8 + Math.cos(t * 2) * 0.4);
    tC.x += rx * t * 2.6; tC.z += rz * t * 2.6; tC.y += -t * 0.8 - 0.2;
    spawnPart(tC, tD.set(rx * 2, 0, rz * 2), 0.18, 0.08, k % 3 ? m.color : 0xffffff);
  }
  const c = new THREE.Vector3(), d = new THREE.Vector3();
  let hit = false;
  for (const t of G.actors) {
    if (!isEnemy(a, t)) continue;
    centerOf(t, c);
    d.copy(c).sub(eye);
    const dist = d.length();
    if (dist > m.range + 0.5) continue;
    d.divideScalar(dist);
    if (d.dot(fwd) < m.arc && dist > 1.0) continue;
    if (rayWorld(eye, d, dist) < dist - 0.3) continue;
    damage(t, m.dmg, a, m, tB.copy(fwd).setY(0.25).multiplyScalar(m.knock));
    burst(c, 10, 4, [m.color, 0xffffff], 0.35, 0.08);
    hit = true;
  }
  if (hit) playAt('clang', a, 0.4);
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
  } else m = mesh(GEO.star, basic(cfg.color));
  if (v === 'wave' || v === 'crescent') m.userData.face = true;
  const wrap = new THREE.Group();
  m.scale.multiplyScalar(s);
  wrap.add(m);
  wrap.userData.inner = m;
  return wrap;
}
function shoot(a, cfg) {
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const m = projMesh(cfg);
  const start = eye.clone().addScaledVector(fwd, 0.3);
  if (cfg.flat) { fwd.y = Math.max(fwd.y, -0.05) * 0.3; fwd.normalize(); start.y -= 0.6; }
  if (cfg.grav) { fwd.y += 0.25; fwd.normalize(); }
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
    damage(hitA, cfg.dmg, owner, cfg, tB.copy(p.vel).normalize().multiplyScalar(cfg.knock * 0.4));
    if (cfg.charm) charm(hitA, cfg.charm, owner);
  }
  // a direct hit is excluded from the splash only when it already took direct damage
  if (cfg.splash) explode(at, owner, cfg.splash, cfg.radius, cfg.knock, cfg.dmg ? hitA : null, cfg);
  if (cfg.vortex) makeVortex(at, owner);
  if (cfg.blackhole) makeBlackHole(at, owner);
  const fx = cfg.fx;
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
    if (knock) {
      a.vel.addScaledVector(d, knock * f * (self ? 1.15 : 0.8));
      a.vel.y += knock * f * 0.25;
      if (knock > 5) { a.grounded = false; a.padFlight = false; }
    }
    damage(a, dmg * f * (self ? 0.5 : 1), owner, cfg);
    if (cfg.charm && !self) charm(a, cfg.charm, owner);
  }
}
function charm(t, dur, by) {
  if (!t.alive || t === by || t.st.parry > 0 || t.st.blinkInv > 0 || t.st.transforming > 0 || t.st.form > 0) return;
  if (t.st.charm <= 0) playAt('charm', t, 0.7);
  t.st.charm = Math.max(t.st.charm, dur);
  t.st.charmBy = by;
  t.st.dash = 0;
}

const PARRY_SRC = { verb: 'parried' };
function damage(t, amt, attacker, src, push, env) {
  if (!t.alive || G.over || amt <= 0) return 0;
  const S = t.st;
  if (S.transforming > 0) return 0;
  if (attacker && attacker !== t) {
    if (t.protect > 0 || S.blinkInv > 0) return 0;
    if (S.parry > 0) {
      if (attacker.alive && attacker.st.parry <= 0) damage(attacker, amt * 0.6, t, PARRY_SRC);
      burst(centerOf(t, tC), 10, 5, [0xff3a3a, 0xffffff, 0xffd76a], 0.3, 0.07);
      playAt('clang', t, 0.8);
      return 0;
    }
    if (attacker.st.form > 0) amt *= 1.5;
  }
  if (S.bubble > 0) { amt *= 0.25; if (push) push.multiplyScalar(0.3); }
  if (S.form > 0) amt *= 0.75;
  if (push) t.vel.add(push);
  const save = Math.min(t.armor, Math.ceil(amt * 0.66));
  t.armor -= save;
  t.health -= amt - save;
  if (attacker && attacker !== t) {
    t.lastAttacker = attacker; t.lastAttackT = G.time;
    attacker.ult = Math.min(100, attacker.ult + amt * 0.3);
  }
  t.lastHurtT = G.time;
  t.ult = Math.min(100, t.ult + amt * 0.15);
  if (t.isPlayer) {
    HUD.hurt = Math.min(1, HUD.hurt + amt / 45);
    play('hurt', null, 0.8);
  } else {
    t.flash = 1;
    if (attacker && attacker !== t) botOnHurt(t, attacker);
  }
  if (attacker && attacker.isPlayer && t !== attacker) { HUD.hit = 0.15; play('hit'); }
  if (t.health <= 0) killActor(t, attacker, src ? src.verb : null, env);
  return amt;
}

function killActor(v, killer, verb, env) {
  if (!v.alive || G.over) return;
  v.alive = false;
  if (v.mob) { mobDeath(v, killer); return; }
  v.deaths++;
  v.respawnT = v.isPlayer ? 3 : 2.5;
  if ((!killer || killer === v) && env && v.lastAttacker && G.time - v.lastAttackT < 4 && v.lastAttacker !== v) {
    killer = v.lastAttacker;
    verb = env === 'void' ? 'knocked {v} into the void' : 'shoved {v} into the barrier';
  }
  if (killer && killer !== v) {
    killer.frags++;
    killer.ult = Math.min(100, killer.ult + 15);
    const vb = (verb || 'defeated').includes('{v}') ? verb : `${verb || 'defeated'} {v}`;
    feed(`${nameTag(killer)} ${vb.replace('{v}', nameTag(v))}`);
    if (killer.isPlayer) {
      play('kill');
      centerMsg(`✦ You ${vb.replace('{v}', v.name)}! ✦`, 1.6);
    }
    say(killer, 'kill');
  } else {
    v.frags--;
    const how = env === 'void' ? 'fell into the void' : env === 'zone' ? 'was swallowed by the barrier' : 'took themself out';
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
  if (v.isPlayer) $('deathScreen').classList.remove('hidden');
  checkWin();
}

function mobDeath(v, killer) {
  if (!killer && v.lastAttacker && G.time - v.lastAttackT < 4) killer = v.lastAttacker;
  const boss = v.mob.boss;
  if (killer && !killer.mob) {
    killer.frags++;
    killer.ult = Math.min(100, killer.ult + 3);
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
      playAt('dash', a);
    },
    def(a) { a.st.parry = 1.4; playAt('parry', a); },
    ult(a) { shoot(a, SK.bloodMoon); playAt('moon', a); },
  },
  cosmic: {
    off(a) { meteorShower(a); },
    def(a) { astralRewind(a); },
    ult(a) { shoot(a, SK.blackHole); playAt('vortex', a, 0.6); },
  },
};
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
    a.ult = 0;
    say(a, 'ult');
    playAt('ult', a, 0.7);
    if (a.isPlayer) centerMsg(`✦ ${c.ult.name}! ✦`, 1.4);
    burst(centerOf(a, tC), 30, 6, [a.color, 0xffffff, 0xffd76a], 0.7, 0.1);
  } else {
    const key = slot === 'off' ? 'cdOff' : 'cdDef';
    if (a[key] > 0) return false;
    a[key] = c[slot].cd;
  }
  if (slot !== 'def' || c.id !== 'guns') reveal(a);
  SKILL_FN[c.id][slot](a);
  return true;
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
      a.vel.x += (dx / (d || 1)) * 42 * dt * pull(a.st);
      a.vel.z += (dz / (d || 1)) * 42 * dt * pull(a.st);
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
    a.vel.addScaledVector(d.normalize(), -pull * dt);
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
function updateStatus(a, dt) {
  const S = a.st;
  for (const k of ['charm', 'bubble', 'invis', 'speed', 'parry', 'blinkInv']) if (S[k] > 0) S[k] = Math.max(0, S[k] - dt);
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
  const cdRate = S.form > 0 ? 3 : 1;
  a.cdOff = Math.max(0, a.cdOff - dt * cdRate);
  a.cdDef = Math.max(0, a.cdDef - dt * cdRate);
  if (S.form <= 0) a.ult = Math.min(100, a.ult + (dt * 100) / ULT_IDLE_TIME);
  // little particle cues
  S.fxT -= dt;
  if (S.fxT <= 0) {
    S.fxT = 0.12;
    const c = centerOf(a, tC);
    if (S.charm > 0) spawnPart(tD.set(c.x + rand(-0.3, 0.3), c.y + 1.1, c.z + rand(-0.3, 0.3)), bv.set(0, 1, 0), 0.6, 0.1, 0xff5fa8);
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
    * (S.parry > 0 ? 0.5 : 1) * (S.deadeye > 0 ? 0.35 : 1) * (S.charm > 0 ? 0.35 : 1);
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
  if (jump && a.grounded && S.charm <= 0) {
    v.y = JUMP_VEL;
    a.grounded = false;
    if (a.isPlayer) play('jump', null, 0.6);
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
  v.y -= GRAVITY * dt;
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
  else if (G.zone && Math.hypot(b.pos.x, b.pos.z) > G.zone.r * 0.7) goal = W.nodes[W.centerNode];
  else if (G.prism && G.prism.active && b.health > 35 && Math.random() < 0.8) goal = prismPos();
  else if (G.def) { // defend: intercept nightmares, prioritising the ones closest to the crystal
    const mobs = G.actors.filter((o) => o.mob && o.alive);
    const C = G.def.crystal.pos;
    if (mobs.length) {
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
  cosmic: { off: (b, d) => d > 6 && d < 45, def: (b, d, hurt) => hurt && b.health < b.char.hp * 0.4 && b.hist.length > 20 && b.hist[0].hp > b.health + 20, ult: (b, d) => d < 35 },
};
function botSkills(b, dist, aimed, dt) {
  const R = BOT_SKILL[b.char.id], k = b.ai.diff.skill, hurt = G.time - b.lastHurtT < 1.2;
  if (b.ult >= 100 && aimed && R.ult(b, dist) && Math.random() < dt * 1.2 * k) return useSkill(b, 'ult');
  if (b.cdOff <= 0 && aimed && R.off(b, dist) && Math.random() < dt * 1.5 * k) return useSkill(b, 'off');
  if (b.cdDef <= 0 && R.def(b, dist, hurt) && Math.random() < dt * 3 * k) {
    if (b.char.id === 'lightning') { // blink sideways, to safe ground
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
function botUpdate(b, dt) {
  const ai = b.ai, D = ai.diff, S = b.st;
  ai.thinkT -= dt; ai.aimErrT -= dt; ai.strafeT -= dt; ai.repathT -= dt;
  if (S.charm > 0 || S.transforming > 0) {
    const [wx, wz] = S.charm > 0 ? charmWish(b) : [0, 0];
    stepActor(b, wx, wz, false, dt);
    return;
  }
  if (ai.thinkT <= 0) { ai.thinkT = rand(0.12, 0.22); perceive(b); }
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
  if (b.padFlight) { wx = 0; wz = 0; }
  [wx, wz] = safeDir(b, wx, wz);
  const sp = Math.hypot(b.vel.x, b.vel.z);
  if ((wx || wz) && b.grounded && sp < 1.2) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
  if (ai.stuck > 0.5) jump = true;
  if (ai.stuck > 1.6) { ai.stuck = 0; ai.path = null; ai.forceRandom = true; }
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
  m.arms[1].rotation.x = Math.PI / 2 + b.pitch - (b.char.id === 'sword' && b.cd > b.char.main.rate * 0.6 ? 1.2 : 0);
  m.arms[1].rotation.z = S.parry > 0 ? 0.9 : 0;
  m.head.rotation.x = -b.pitch * 0.4;
  if (S.transforming > 0) { m.arms[0].rotation.z = -2.6; m.arms[1].rotation.x = Math.PI; }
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
  const targetScale = S.form > 0 ? 1.2 : 1;
  m.group.scale.setScalar(m.group.scale.x + (targetScale - m.group.scale.x) * Math.min(1, dt * 4));
  m.bubble.visible = S.bubble > 0;
  if (m.bubble.visible) m.bubble.material.opacity = 0.22 + Math.sin(G.time * 8) * 0.06;
  m.parry.visible = S.parry > 0;
  if (m.parry.visible) m.parry.rotation.z = G.time * 10;
  const blink = b.protect > 0 && Math.floor(G.time * 12) % 2;
  m.group.visible = !blink && !(S.invis > 0);
}

/* ---------------- Shrine Defense (co-op PvE) ---------------- */
const MAX_WAVE = 10, MAX_MOBS = 24;
const MOBS = {
  gloom: { name: 'Gloomling', hp: 45, speed: 0.78, dmg: 9, rate: 0.8, reach: 1.2, hr: 0.5, hh: 1.0, scale: 0.75, color: 0x5a2a8a, eye: 0xff3a5a },
  brute: { name: 'Nightmare Brute', hp: 240, speed: 0.5, dmg: 28, rate: 1.4, reach: 1.6, hr: 0.8, hh: 1.8, scale: 1.5, color: 0x3a1a5a, eye: 0xff8a2a, spikes: true },
  hexer: { name: 'Hexer', hp: 70, speed: 0.62, dmg: 12, rate: 1.6, range: 16, hr: 0.5, hh: 1.8, scale: 1.0, color: 0x2a2a6a, eye: 0x6affd0, ranged: true, robe: true },
  boss: { name: 'The Nightmare Queen', hp: 3200, speed: 0.45, dmg: 40, rate: 2.2, reach: 3.2, range: 30, hr: 1.5, hh: 3.2, scale: 2.8, color: 0x2a0a3a, eye: 0xff2a6a, boss: true, ranged: true, spikes: true },
};
SK.darkOrb = { dmg: 12, speed: 20, size: 0.3, life: 3.5, vis: 'dark', color: 0x9a3aff, verb: 'hexed', fx: 'darkPop' };
SK.bite = { verb: 'mauled' };
SK.slam = { verb: 'crushed' };
const WAVE_LINES = ['Here they come! Everyone, stay sharp!', 'Protect the crystal, girls!', 'Nightmares, you won\'t get past us!', 'Stay together, everyone!', 'Ready? Let\'s sparkle!', 'They just keep coming...!'];
const prismPos = () => (G.prismPos || W.def.prism);
const MOB_FLASH = new THREE.Color(0xffffff), MOB_CHARM = new THREE.Color(0xff5fa8);

function makeMobMesh(d) {
  const g = new THREE.Group(), body = new THREE.Group();
  const skin = std(d.color, { r: 0.6, m: 0.1, e: d.color, ei: 0.3 }), eyeM = basic(d.eye), dark = std(0x120818, { r: 0.8 });
  if (d.robe) {
    body.add(mesh(new THREE.ConeGeometry(0.5, 1.5, 10), skin, 0, 0.75, 0));
    body.add(mesh(new THREE.SphereGeometry(0.32, 12, 10), dark, 0, 1.55, 0));
    const hood = mesh(new THREE.ConeGeometry(0.38, 0.6, 10), skin, 0, 1.75, 0.05); body.add(hood);
    for (const sx of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeM, sx * 0.11, 1.55, -0.28));
    const orb = mesh(new THREE.SphereGeometry(0.16, 12, 10), basic(0x9a3aff), 0.45, 1.2, -0.35); body.add(orb);
    body.userData.orb = orb;
  } else {
    const blob = mesh(new THREE.SphereGeometry(0.55, 16, 12), skin, 0, 0.58, 0); blob.scale.set(1, 0.92, 1); body.add(blob);
    for (const sx of [-1, 1]) {
      body.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), eyeM, sx * 0.19, 0.68, -0.47));
      const horn = mesh(new THREE.ConeGeometry(0.09, 0.32, 6), dark, sx * 0.28, 1.05, 0); horn.rotation.z = -sx * 0.35; body.add(horn);
      body.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), dark, sx * 0.24, 0.1, -0.05));
    }
    const mouth = mesh(new THREE.BoxGeometry(0.3, 0.04, 0.04), basic(0xffffff), 0, 0.45, -0.52); body.add(mouth);
    for (let k = -1; k <= 1; k++) body.add(mesh(new THREE.BoxGeometry(0.02, 0.09, 0.05), basic(0xffffff), k * 0.1, 0.45, -0.52)); // stitched grin
    if (d.spikes) for (let k = 0; k < 5; k++) { const sp = mesh(new THREE.ConeGeometry(0.08, 0.3, 6), dark, (k - 2) * 0.15, 0.95 - Math.abs(k - 2) * 0.08, 0.35); sp.rotation.x = 0.9; body.add(sp); }
    if (d.boss) {
      const crown = new THREE.Group();
      for (let k = 0; k < 5; k++) { const c = mesh(new THREE.ConeGeometry(0.06, 0.22, 5), glow(0xff2a6a, 2), Math.cos(k * 1.256) * 0.2, 0, Math.sin(k * 1.256) * 0.2); crown.add(c); }
      crown.position.y = 1.2; body.add(crown);
      const cape = mesh(new THREE.ConeGeometry(0.6, 0.9, 12, 1, true), std(0x7a0a2a, { r: 0.7 }), 0, 0.45, 0.1); cape.material.side = THREE.DoubleSide; body.add(cape);
    }
  }
  g.add(body);
  g.scale.setScalar(d.scale);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, body, flashMats: [skin] };
}
function makeMob(type) {
  const d = MOBS[type], D = G.def;
  const c = { id: 'mob', mob: true, name: d.name, icon: '☠', color: d.eye, accent: d.color, hp: Math.round(d.hp * D.hpMul), speed: d.speed, main: { kind: 'mob', rate: d.rate } };
  const a = makeActor(c, false);
  Object.assign(a, { mob: d, team: 'dark', hr: d.hr, hh: d.hh, health: c.hp, spawnT: 0.5 });
  a.mesh = makeMobMesh(d);
  scene.add(a.mesh.group);
  a.ai = { diff: { speed: 1 }, thinkT: rand(0, 0.3), target: null, path: null, pi: 0, repathT: 0, stuck: 0, shotT: rand(0.5, 1.5) };
  return a;
}
function spawnMob(type) {
  const D = G.def;
  const portal = pick(W.def.portals);
  const m = makeMob(type);
  m.pos.copy(portal).add(tv.set(rand(-1.5, 1.5), 0.1, rand(-1.5, 1.5)));
  m.yaw = Math.atan2(m.pos.x - D.crystal.pos.x, m.pos.z - D.crystal.pos.z);
  m.alive = true;
  m.mesh.group.visible = true;
  G.actors.push(m);
  burst(centerOf(m, tA), 16, 4, [0x5a2a8a, 0x111111, d2c(m)], 0.6, 0.12);
  if (type === 'boss') {
    ring(m.pos, 0xff2a6a, 1, 12, 1.2);
    play('bigBoom', m.pos);
  }
}
const d2c = (m) => m.mob.eye;

function damageCrystal(amt) {
  const C = G.def && G.def.crystal;
  if (!C || G.over) return;
  C.hp -= amt;
  C.hurtT = 0.25;
  if (G.time - C.warnT > 6 && C.hp < C.max * 0.35) { C.warnT = G.time; centerMsg('The crystal is in danger!', 1.5); play('zone'); }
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
function startDefense() {
  const girls = 1 + settings.bots;
  const C = { max: 2000, hp: 2000, hurtT: 0, warnT: -99, pos: W.def.prism.clone() };
  C.center = C.pos.clone().add(new THREE.Vector3(0, 2, 0));
  const vis = buildCrystal(C.pos);
  C.vis = vis.group; C.parts = vis;
  G.def = { wave: 0, queue: [], spawnT: 0, state: 'break', breakT: 6, crystal: C, hpMul: 0.55 + girls * 0.1, result: null, meshes: [vis.group] };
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
  }
}
function waveList(n) {
  const L = [];
  if (n === MAX_WAVE) {
    for (let i = 0; i < 8; i++) L.push('gloom');
    L.push('boss');
    for (let i = 0; i < 10; i++) L.push(i % 3 ? 'gloom' : i % 2 ? 'hexer' : 'brute');
    return L;
  }
  for (let i = 0; i < 6 + n * 3; i++) L.push('gloom');
  for (let i = 0; i < (n >= 2 ? 1 + Math.floor(n / 2) : 0); i++) L.push('hexer');
  for (let i = 0; i < (n >= 3 ? Math.floor((n - 1) / 2) : 0); i++) L.push('brute');
  return L.sort(() => Math.random() - 0.5);
}
function startWave() {
  const D = G.def;
  D.wave++;
  D.queue = waveList(D.wave);
  D.state = 'fight';
  D.spawnT = 0;
  if (D.wave === MAX_WAVE) centerMsg(`✦ FINAL WAVE ✦`, 3, 'The Nightmare Queen approaches!');
  else centerMsg(`Wave ${D.wave}`, 2.2, `${D.queue.length} nightmares incoming`);
  play('zone');
  const girls = G.actors.filter((a) => !a.mob && a.alive && !a.isPlayer);
  if (girls.length) chatLine(`<b style="color:${hex(girls[0].color)}">${girls[0].char.icon} ${girls[0].name}:</b> <i>"${pick(WAVE_LINES)}"</i>`);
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
  if (D.state === 'break') {
    D.breakT -= dt;
    if (D.breakT <= 0) startWave();
    return;
  }
  const alive = G.actors.filter((a) => a.mob && a.alive).length;
  D.spawnT -= dt;
  if (D.queue.length && D.spawnT <= 0 && alive < MAX_MOBS) {
    D.spawnT = D.wave === MAX_WAVE ? 0.4 : 0.55;
    spawnMob(D.queue.shift());
  }
  if (!D.queue.length && alive === 0) {
    if (D.wave >= MAX_WAVE) { D.result = 'win'; endMatch(G.player); return; }
    D.state = 'break';
    D.breakT = 8;
    C.hp = Math.min(C.max, C.hp + 250);
    centerMsg(`Wave ${D.wave} cleared! ✦`, 2.5, 'The crystal recovers a little...');
    play('heal');
    burst(C.center, 40, 6, 'rainbow', 1, 0.12);
  }
}
function mobUpdate(m, dt) {
  const ai = m.ai, d = m.mob, D = G.def, C = D.crystal;
  if (m.spawnT > 0) { m.spawnT -= dt; stepActor(m, 0, 0, false, dt); return; }
  ai.thinkT -= dt; ai.repathT -= dt; ai.shotT -= dt;
  if (m.st.charm > 0) { const [wx, wz] = charmWish(m); stepActor(m, wx, wz, false, dt); return; }
  const eye = eyeOf(m, tA);
  eye.y = m.pos.y + m.hh * 0.8;
  if (ai.thinkT <= 0) {
    ai.thinkT = rand(0.25, 0.4);
    let best = null, bd = d.boss ? 7 : d.ranged ? 14 : 10;
    for (const o of G.actors) {
      if (o.mob || !o.alive || o.st.invis > 0) continue;
      const dd = o.pos.distanceTo(m.pos);
      if (dd < bd && canSee(eye, o)) { bd = dd; best = o; }
    }
    ai.target = best;
  }
  const tgt = ai.target && ai.target.alive && ai.target.st.invis <= 0 ? ai.target : null;
  const reach = (d.reach || 1.2) + m.hr;
  let wx = 0, wz = 0, jump = false;
  const face = (x, z) => { m.yaw = Math.atan2(-(x - m.pos.x), -(z - m.pos.z)); };
  const shootAt = (p) => {
    if (ai.shotT > 0) return;
    ai.shotT = d.rate * rand(0.8, 1.2);
    const dir = tB.copy(p).sub(eye).normalize();
    spawnProjAt(m, SK.darkOrb, eye.clone().addScaledVector(dir, m.hr + 0.3), dir.multiplyScalar(SK.darkOrb.speed));
    if (d.boss) for (let k = 0; k < 10; k++) { // radial burst
      const a = (k / 10) * Math.PI * 2;
      spawnProjAt(m, SK.darkOrb, eye.clone(), tC.set(Math.cos(a), -0.05, Math.sin(a)).multiplyScalar(SK.darkOrb.speed * 0.8));
    }
    play('pop', m.pos, 0.6);
  };
  const melee = (hitCrystal) => {
    if (m.cd > 0) return;
    m.cd = d.rate;
    if (d.boss) { // ground slam
      ring(m.pos, 0xff2a6a, 0.5, 6, 0.5);
      burst(m.pos.clone().setY(m.pos.y + 0.3), 30, 7, [0x2a0a3a, 0xff2a6a], 0.6, 0.15, 0.4);
      play('boom', m.pos, 0.8);
      for (const o of G.actors) {
        if (o.mob || !o.alive || o.pos.distanceTo(m.pos) > 6) continue;
        damage(o, d.dmg, m, SK.slam, tB.copy(o.pos).sub(m.pos).setY(0).normalize().multiplyScalar(10).setY(6));
        o.grounded = false;
      }
      if (hitCrystal) damageCrystal(d.dmg);
      return;
    }
    if (hitCrystal) { damageCrystal(d.dmg); burst(C.center.clone().lerp(m.pos, 0.5), 6, 3, [0xff7ac3, 0x5a2a8a], 0.3, 0.08); }
    else if (tgt) damage(tgt, d.dmg, m, SK.bite, tB.copy(tgt.pos).sub(m.pos).setY(0.3).normalize().multiplyScalar(3));
    m.mesh.body.position.z = -0.25; // lunge
  };
  if (tgt) {
    const dx = tgt.pos.x - m.pos.x, dz = tgt.pos.z - m.pos.z, dist = Math.hypot(dx, dz);
    face(tgt.pos.x, tgt.pos.z);
    if (d.ranged && dist < d.range && !(d.boss && dist < reach)) {
      shootAt(centerOf(tgt, tD));
      if (dist < 6 && !d.boss) { wx = -dx / dist; wz = -dz / dist; }
    } else if (dist > reach) { wx = dx / dist; wz = dz / dist; }
    else melee(false);
    if (d.boss && dist < reach) melee(Math.hypot(C.pos.x - m.pos.x, C.pos.z - m.pos.z) < reach + 1.5);
  } else {
    const dcx = C.pos.x - m.pos.x, dcz = C.pos.z - m.pos.z, dc = Math.hypot(dcx, dcz), dy = Math.abs(C.pos.y - m.pos.y);
    const lineOfSight = canSee(eye, { pos: C.center.clone().setY(C.center.y - 1.1) });
    if (d.ranged && dc < d.range && lineOfSight) { face(C.pos.x, C.pos.z); shootAt(C.center); if (d.boss && dc < reach + 1.5) melee(true); }
    else if (dc < reach + 1.4 && dy < 3) { face(C.pos.x, C.pos.z); melee(true); }
    else {
      if (!ai.path || ai.pi >= ai.path.length || ai.repathT <= 0) { ai.path = findPath(m.pos, C.pos); ai.pi = 0; ai.repathT = rand(3, 5); }
      const node = W.nodes[ai.path[ai.pi]];
      if (node && !m.padFlight) {
        const dx = node.x - m.pos.x, dz = node.z - m.pos.z, dd = Math.hypot(dx, dz);
        if (dd < 0.9 && Math.abs(node.y - m.pos.y) < 1.6) ai.pi++;
        else { wx = dx / dd; wz = dz / dd; face(node.x, node.z); }
        if (ai.pi >= ai.path.length) { wx = dcx / dc; wz = dcz / dc; face(C.pos.x, C.pos.z); }
      }
    }
  }
  [wx, wz] = safeDir(m, wx, wz);
  const sp = Math.hypot(m.vel.x, m.vel.z);
  if ((wx || wz) && m.grounded && sp < 0.8) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
  if (ai.stuck > 0.6) jump = true;
  if (ai.stuck > 2) { ai.stuck = 0; ai.path = null; }
  stepActor(m, wx, wz, jump, dt);
}
function updateMobMesh(m, dt) {
  const M = m.mesh;
  if (!m.alive) return;
  M.group.position.copy(m.pos);
  M.group.rotation.y = m.yaw;
  const sp = Math.hypot(m.vel.x, m.vel.z);
  m.animT += dt * (4 + sp * 2);
  M.body.position.y = m.grounded ? Math.abs(Math.sin(m.animT)) * 0.12 * Math.min(1, sp / 3) : 0.1;
  M.body.position.z *= Math.exp(-dt * 10);
  M.body.rotation.z = Math.sin(m.animT * 0.5) * 0.08;
  if (M.body.userData.orb) M.body.userData.orb.position.y = 1.2 + Math.sin(G.time * 3) * 0.1;
  const s = m.mob.scale * (m.spawnT > 0 ? 1 - m.spawnT / 0.5 : 1);
  M.group.scale.setScalar(Math.max(0.05, s));
  m.flash = Math.max(0, m.flash - dt * 6);
  const fr = Math.min(1, m.flash + (m.st.charm > 0 ? 0.4 : 0));
  M.flashMats[0].emissive.set(m.mob.color).lerp(m.st.charm > 0 ? MOB_CHARM : MOB_FLASH, fr);
}

/* ---------------- player ---------------- */
function updatePlayer(dt) {
  const p = G.player;
  if (!p.alive) {
    if (p.eliminated || G.over) return;
    p.respawnT -= dt;
    const killer = p.killer ? `Defeated by <b>${p.killer.name}</b>` : '<b>Oops!</b>';
    const lives = G.mode === 'royale' ? `<br>${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left` : '';
    $('deathScreen').innerHTML = `${killer}<br>Reviving in ${Math.max(0, p.respawnT).toFixed(1)}s${p.respawnT < 2 ? ' · click to revive now' : ''}${lives}`;
    if (p.respawnT <= 0 || (input.fire && p.respawnT < 2)) {
      input.fire = false;
      $('deathScreen').classList.add('hidden');
      spawnActor(p);
    }
    return;
  }
  const k = input.keys;
  let wx = 0, wz = 0;
  if (p.st.charm > 0) [wx, wz] = charmWish(p);
  else {
    const f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    wx = -Math.sin(p.yaw) * f + Math.cos(p.yaw) * s;
    wz = -Math.cos(p.yaw) * f - Math.sin(p.yaw) * s;
    const l = Math.hypot(wx, wz);
    if (l > 0) { wx /= l; wz /= l; }
  }
  stepActor(p, wx, wz, !!k.Space, dt);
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
  for (const a of G.actors) if (a.mesh) scene.remove(a.mesh.group);
  for (const p of G.projectiles) scene.remove(p.m);
  for (const v of G.vortices) scene.remove(v.g);
  for (const T of FX.temps) scene.remove(T.m);
  FX.temps = [];
  if (G.def) G.def.meshes.forEach((m) => scene.remove(m));
  G.def = null;
  G.actors = [];
  G.projectiles = [];
  G.vortices = [];
  G.meteors = [];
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
  const others = CHARS.filter((c) => c !== mine).sort(() => Math.random() - 0.5);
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
  for (const a of G.actors) spawnActor(a);
  HUD.hurt = 0;
  $('killfeed').innerHTML = '';
  $('chat').innerHTML = '';
  $('deathScreen').classList.add('hidden');
  $('scoreboard').classList.add('hidden');
  $('menu').classList.add('hidden');
  $('end').classList.add('hidden');
  $('hud').classList.remove('hidden');
  const intro = { dm: `First to ${FRAG_LIMIT} frags!`, royale: 'Last magical girl standing wins!', defense: 'Protect the Shrine Crystal!' };
  centerMsg(intro[G.mode], 2.5, `${mine.name} · ${W.def.name}`);
  if (G.mode === 'defense') chatLine(`<b style="color:${hex(mine.color)}">${mine.icon} ${mine.name} (you):</b> <i>"Everyone, transform! We protect the shrine together!"</i>`);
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
  for (const a of G.actors) {
    a.cd -= dt;
    a.padCd -= dt;
    a.protect = Math.max(0, a.protect - dt);
    if (!a.alive) {
      if (!a.isPlayer && !a.eliminated && !a.mob && !G.over) { a.respawnT -= dt; if (a.respawnT <= 0) spawnActor(a); }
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
  updatePlayer(dt);
  for (const a of G.actors) if (!a.isPlayer && a.alive) (a.mob ? mobUpdate : botUpdate)(a, dt);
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
  const rows = G.actors.filter((a) => !a.mob).sort((a, b) => (G.mode === 'royale' ? (b.eliminated ? 0 : 1) - (a.eliminated ? 0 : 1) || b.lives - a.lives || b.frags - a.frags : b.frags - a.frags));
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
  ['transforming', 'TRANSFORMING ✦', '#ffd76a', 'radial-gradient(ellipse at center, rgba(255,255,255,0.4), rgba(255,215,106,0.6))'],
  ['charm', 'CHARMED ♥', '#ff5fa8', 'radial-gradient(ellipse at center, transparent 35%, rgba(255,80,170,0.75))'],
  ['parry', 'PARRY STANCE', '#ff4a4a', 'radial-gradient(ellipse at center, transparent 45%, rgba(255,40,40,0.55))'],
  ['bubble', 'BUBBLE BARRIER', '#7fd8ff', 'radial-gradient(ellipse at center, transparent 40%, rgba(90,200,255,0.55))'],
  ['invis', 'INVISIBLE', '#c8a8e8', 'radial-gradient(ellipse at center, transparent 30%, rgba(20,10,30,0.75))'],
  ['deadeye', 'DEADEYE — LOCKING ON', '#ff5f9a', 'radial-gradient(ellipse at center, transparent 30%, rgba(120,0,40,0.6))'],
  ['thunder', 'THUNDER GOD', '#ffe14d', 'radial-gradient(ellipse at center, transparent 45%, rgba(255,225,77,0.45))'],
  ['heal', 'LOVELY AURA', '#ff9ad0', 'radial-gradient(ellipse at center, transparent 50%, rgba(255,150,200,0.4))'],
];
function updateHUD(dt) {
  const p = G.player, c = p.char, S = p.st;
  const hp = Math.max(0, Math.ceil(p.health));
  $('hp').textContent = hp;
  $('hp').classList.toggle('low', hp <= c.hp * 0.3);
  $('ar').textContent = Math.ceil(p.armor);
  $('wname').textContent = c.main.name;
  $('cname').textContent = `${c.icon} ${c.name}`;
  $('cname').style.fontSize = '1.6rem';
  $('cname').style.color = hex(c.color);
  for (const id of ['skOff', 'skDef', 'skUlt']) $(id).style.setProperty('--c', hex(c.color));
  skillBox($('skOff'), c.off.name, p.cdOff, c.off.cd);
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
  $('status').innerHTML = active.map(([k, label, col]) => `<span style="color:${col};margin:0 8px">${label} ${S[k].toFixed(1)}s</span>`).join('');
  if (active.length) { $('fxVignette').style.background = active[0][3]; $('fxVignette').style.opacity = 1; }
  else $('fxVignette').style.opacity = 0;
  $('crystalBar').classList.toggle('hidden', !G.def);
  if (G.def) {
    const D = G.def, C = D.crystal;
    const left = D.queue.length + G.actors.filter((a) => a.mob && a.alive).length;
    $('scoreLine').textContent = `☠ ${p.frags} defeated`;
    $('timeLine').textContent = '';
    $('waveLine').textContent = D.state === 'break'
      ? `${D.wave === 0 ? 'First wave' : `Wave ${D.wave + 1}`} in ${Math.ceil(D.breakT)}s`
      : `WAVE ${D.wave} / ${MAX_WAVE} · ${left} nightmare${left === 1 ? '' : 's'} left`;
    $('crystalFill').style.width = (C.hp / C.max) * 100 + '%';
    $('crystalText').textContent = `SHRINE CRYSTAL ${Math.ceil(C.hp)} / ${C.max}`;
    $('crystalBar').classList.toggle('hurt', C.hurtT > 0);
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

/* ---------------- main loop ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (G.state === 'playing') update(dt);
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
    } else {
      camera.position.set(p.pos.x, Math.max(p.pos.y + 0.4, camera.position.y - dt * 2), p.pos.z);
      camera.rotation.z = Math.min(camera.rotation.z + dt, 0.5);
    }
    if (G.state === 'playing' || G.state === 'paused') updateHUD(dt);
    updateVM(dt, p);
  }
  if (G.state !== 'paused' && G.state !== 'ended') updateFX(dt);
  updateAmbient(dt, t);
  if (W.group) {
    W.group.traverse((o) => {
      if (o.userData.isSky) o.position.copy(camera.position);
      if (o.userData.followCam) o.position.copy(camera.position).add(o.userData.followCam);
      if (o.userData.bob !== undefined) o.position.y += Math.sin(t * 0.5 + o.userData.bob) * dt * 0.4;
      if (o.userData.drift) { o.position.x += o.userData.drift * dt; if (o.position.x > 160) o.position.x = -160; }
    });
    for (const p of W.pads) p.rings.forEach((r) => {
      const f = (t * 0.8 + r.userData.ph) % 1;
      r.position.y = f * 2.2;
      r.scale.setScalar(1 - f * 0.4);
      r.material.opacity = (1 - f) * 0.8;
    });
  }
  renderer.clear();
  renderer.render(scene, camera);
  const p = G.player;
  if (G.state !== 'menu' && p && p.alive && p.st.transforming <= 0) {
    renderer.clearDepth();
    renderer.render(vmScene, vmCamera);
  }
}

/* ---------------- input ---------------- */
const DEBUG = new URLSearchParams(location.search).has('debug');
if (DEBUG) window.arena = { G, W, settings, useSkill, startTransform };
function lockPointer() {
  if (DEBUG) { G.state = 'playing'; $('pause').classList.add('hidden'); return; }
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
  input.keys = {};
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
  const s = 0.0022 * settings.sens;
  p.yaw -= e.movementX * s;
  p.pitch = clamp(p.pitch - e.movementY * s, -1.55, 1.55);
});
document.addEventListener('mousedown', (e) => {
  if (G.state !== 'playing') return;
  if (e.button === 0) input.fire = true;
  if (e.button === 2) playerSkill('off');
});
document.addEventListener('mouseup', (e) => { if (e.button === 0) input.fire = false; });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') e.preventDefault();
  if (G.state !== 'playing') return;
  if (e.code === 'Space') e.preventDefault();
  if (!e.repeat) {
    if (e.code === 'KeyE' || e.code === 'ShiftLeft') playerSkill('def');
    if (e.code === 'KeyQ' || e.code === 'KeyF') playerSkill('ult');
  }
  input.keys[e.code] = true;
});
document.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; input.fire = false; });

/* ---------------- menu wiring ---------------- */
$('charChoices').innerHTML = CHARS.map((c) => `<button data-char="${c.id}" style="--c:${hex(c.color)}"><div class="sw" style="background:${hex(c.color)}">${c.icon}</div><b>${c.name}</b><small>${c.title.replace('Magical Girl of ', '')}</small></button>`).join('');
function syncMenu() {
  const c = CHAR_BY_ID[settings.char];
  document.querySelectorAll('#charChoices button').forEach((b) => b.classList.toggle('on', b.dataset.char === settings.char));
  $('charInfo').style.setProperty('--c', hex(c.color));
  $('charInfo').innerHTML = `<b>${c.icon} ${c.name}</b>, ${c.title} · ${c.hp} HP${c.speed > 1 ? ` · ${Math.round((c.speed - 1) * 100)}% faster` : ''}<br>
    <b>Weapon:</b> ${c.main.name}, ${c.main.desc}<br>
    <b>Right click:</b> ${c.off.name}, ${c.off.desc} · <b>E:</b> ${c.def.name}, ${c.def.desc}<br>
    <b>Q ultimate:</b> ${c.ult.name}, ${c.ult.desc}`;
  document.querySelectorAll('#levelChoices button').forEach((b) => b.classList.toggle('on', +b.dataset.level === settings.level));
  document.querySelectorAll('#modeChoices button').forEach((b) => b.classList.toggle('on', b.dataset.mode === settings.mode));
  document.querySelectorAll('#diffSeg button').forEach((b) => b.classList.toggle('on', b.dataset.diff === settings.diff));
  $('bots').value = settings.bots; $('botsVal').textContent = settings.bots;
  $('botsLabel').textContent = settings.mode === 'defense' ? 'Allies' : 'Rivals';
  $('sens').value = settings.sens; $('sensVal').textContent = (+settings.sens).toFixed(1);
  $('vol').value = settings.vol; $('volVal').textContent = Math.round(settings.vol * 100);
}
document.querySelectorAll('#charChoices button').forEach((b) => b.addEventListener('click', () => { settings.char = b.dataset.char; saveSettings(); syncMenu(); }));
document.querySelectorAll('#levelChoices button').forEach((b) => b.addEventListener('click', () => {
  settings.level = +b.dataset.level; saveSettings(); syncMenu(); buildWorld(settings.level);
}));
document.querySelectorAll('#modeChoices button').forEach((b) => b.addEventListener('click', () => { settings.mode = b.dataset.mode; saveSettings(); syncMenu(); }));
document.querySelectorAll('#diffSeg button').forEach((b) => b.addEventListener('click', () => { settings.diff = b.dataset.diff; saveSettings(); syncMenu(); }));
$('bots').addEventListener('input', (e) => { settings.bots = +e.target.value; saveSettings(); syncMenu(); });
$('sens').addEventListener('input', (e) => { settings.sens = +e.target.value; saveSettings(); syncMenu(); });
$('vol').addEventListener('input', (e) => { settings.vol = +e.target.value; saveSettings(); syncMenu(); if (master) master.gain.value = settings.vol; });
$('startBtn').addEventListener('click', () => { initAudio(); startMatch(); });
$('resumeBtn').addEventListener('click', () => { initAudio(); lockPointer(); });
$('restartBtn').addEventListener('click', () => { $('pause').classList.add('hidden'); startMatch(); });
$('quitBtn').addEventListener('click', toMenu);
$('againBtn').addEventListener('click', () => { initAudio(); startMatch(); });
$('menuBtn').addEventListener('click', toMenu);
if (matchMedia('(pointer: coarse)').matches) $('mobileNote').style.display = 'block';

settings.level = clamp(settings.level | 0, 0, LEVELS.length - 1);
if (!DIFFS[settings.diff]) settings.diff = 'normal';
if (!CHAR_BY_ID[settings.char]) settings.char = 'love';
syncMenu();
buildWorld(settings.level);
requestAnimationFrame(frame);
