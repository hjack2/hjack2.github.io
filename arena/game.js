import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ============================================================
   GABBO ARENA — a tiny magical-girl arena shooter
   ============================================================ */

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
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

const GIRLS = [
  { name: 'Sakura Starlight', hair: 0xff8fc8, outfit: 0xffffff, accent: 0xff4fa8 },
  { name: 'Luna Bell', hair: 0x8fb8ff, outfit: 0x3a3a8f, accent: 0xffe066 },
  { name: 'Mimi Moonbeam', hair: 0xffe27a, outfit: 0xff7a9c, accent: 0xffffff },
  { name: 'Aiko Comet', hair: 0x7affb4, outfit: 0x2f8f6a, accent: 0xff9ad5 },
  { name: 'Rin Prism', hair: 0xc49bff, outfit: 0x5a2f8f, accent: 0x7fe7ff },
  { name: 'Hoshi Twinkle', hair: 0xffa45c, outfit: 0xffd6a0, accent: 0xff5a5a },
  { name: 'Yuki Frost', hair: 0xeef4ff, outfit: 0x7fd0ff, accent: 0xa0f0ff },
];
const PLAYER_LOOK = { name: 'You', hair: 0xff7ac3, outfit: 0xffffff, accent: 0xff7ac3 };

const DIFFS = {
  easy:   { react: 0.85, turn: 4,   err: 2.6, fireMul: 1.8, speed: 0.8,  jump: 0.25, lead: 0.3 },
  normal: { react: 0.5,  turn: 6.5, err: 1.5, fireMul: 1.35, speed: 0.92, jump: 0.55, lead: 0.6 },
  hard:   { react: 0.3,  turn: 10,  err: 0.85, fireMul: 1.1, speed: 1.0,  jump: 0.9,  lead: 0.9 },
};

const WEAPONS = [
  { id: 'star',   name: 'Star Wand',         short: 'STAR',   color: 0xff7ac3, rate: 0.3,  dmg: 14, kind: 'hitscan', spread: 0.012, pellets: 1,
    max: Infinity, give: Infinity, pack: 0, sfx: 'star', pref: 14, verb: 'starstruck' },
  { id: 'petal',  name: 'Petal Scatter',     short: 'PETAL',  color: 0xffa6d0, rate: 0.95, dmg: 7, kind: 'hitscan', spread: 0.075, pellets: 11,
    max: 40, give: 10, pack: 8, sfx: 'petal', pref: 5, verb: 'petal-blasted' },
  { id: 'sparkle', name: 'Sparkle Repeater', short: 'SPARKLE', color: 0x7fe7ff, rate: 0.1, dmg: 15, kind: 'proj', speed: 50, splash: 8, radius: 1.3,
    knock: 1.5, size: 0.14, life: 3, max: 200, give: 50, pack: 40, sfx: 'sparkle', pref: 12, verb: 'sparkled' },
  { id: 'heart',  name: 'Heart Bomb Cannon', short: 'HEART',  color: 0xff4f8a, rate: 0.8, dmg: 100, kind: 'proj', speed: 27, splash: 90, radius: 3.8,
    knock: 13, size: 0.22, life: 6, max: 40, give: 10, pack: 6, sfx: 'heart', pref: 12, verb: 'heart-bombed' },
  { id: 'moon',   name: 'Moonbeam Lance',    short: 'MOON',   color: 0xffd76a, rate: 1.4, dmg: 95, kind: 'rail',
    max: 30, give: 10, pack: 6, sfx: 'moon', pref: 28, verb: 'moonbeamed' },
];
const NOVA = { name: 'Starfall Nova', speed: 19, splash: 150, radius: 7.5, knock: 18, size: 0.55, life: 6, chargeTime: 25, verb: 'nova\'d' };

/* ---------------- settings ---------------- */
const SETTINGS_KEY = 'gabboArena.settings';
const settings = { level: 0, mode: 'dm', bots: 5, diff: 'normal', sens: 1, vol: 0.6 };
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
const SFX = {
  star: (o) => { chime(o, 1568, 0, 0.12, 0.15); chime(o, 2093, 0.03, 0.08, 0.15); noise(o, { dur: 0.05, vol: 0.08, f0: 6000, type: 'highpass' }); },
  petal: (o) => { noise(o, { dur: 0.35, vol: 0.4, f0: 4000, f1: 400, type: 'bandpass', q: 0.7 }); tone(o, { f0: 220, f1: 70, dur: 0.2, vol: 0.35 }); chime(o, 1318, 0.02, 0.08); },
  sparkle: (o) => { tone(o, { type: 'triangle', f0: 2400, f1: 1200, dur: 0.08, vol: 0.06 }); tone(o, { f0: 3200, f1: 3600, dur: 0.05, vol: 0.04 }); },
  heart: (o) => { tone(o, { type: 'triangle', f0: 300, f1: 900, dur: 0.25, vol: 0.2 }); noise(o, { dur: 0.35, vol: 0.18, f0: 900, f1: 300 }); },
  moon: (o) => { tone(o, { type: 'sawtooth', f0: 2600, f1: 200, dur: 0.6, vol: 0.09 }); tone(o, { f0: 200, f1: 60, dur: 0.45, vol: 0.3 }); [1318, 1760, 2637].forEach((f, i) => chime(o, f, i * 0.05, 0.07, 0.4)); },
  nova: (o) => { tone(o, { type: 'sawtooth', f0: 120, f1: 900, dur: 0.7, vol: 0.14 }); [523, 659, 784, 1046, 1318].forEach((f, i) => chime(o, f, i * 0.06, 0.1, 0.5)); },
  boom: (o) => { noise(o, { dur: 0.8, vol: 0.6, f0: 1600, f1: 60 }); tone(o, { f0: 110, f1: 30, dur: 0.6, vol: 0.55 }); chime(o, 2093, 0.05, 0.05, 0.4); },
  bigBoom: (o) => { noise(o, { dur: 1.4, vol: 0.8, f0: 1400, f1: 40 }); tone(o, { f0: 80, f1: 20, dur: 1.2, vol: 0.7 }); [1046, 1318, 1568, 2093].forEach((f, i) => chime(o, f, 0.1 + i * 0.07, 0.08, 0.6)); },
  pop: (o) => { tone(o, { type: 'triangle', f0: 1800, f1: 600, dur: 0.07, vol: 0.06 }); },
  hit: (o) => tone(o, { type: 'square', f0: 2200, f1: 2200, dur: 0.035, vol: 0.06 }),
  kill: (o) => { chime(o, 1046, 0, 0.14, 0.15); chime(o, 1318, 0.07, 0.14, 0.15); chime(o, 1568, 0.14, 0.14, 0.3); },
  hurt: (o) => { tone(o, { type: 'square', f0: 330, f1: 160, dur: 0.14, vol: 0.12 }); },
  pickup: (o) => { chime(o, 988, 0, 0.13, 0.1); chime(o, 1480, 0.06, 0.13, 0.2); },
  weapon: (o) => { [784, 988, 1175, 1568].forEach((f, i) => chime(o, f, i * 0.05, 0.11, 0.2)); },
  jump: (o) => tone(o, { f0: 360, f1: 620, dur: 0.12, vol: 0.06 }),
  pad: (o) => { tone(o, { f0: 300, f1: 1400, dur: 0.45, vol: 0.18 }); noise(o, { dur: 0.3, vol: 0.12, f0: 800, f1: 5000, type: 'bandpass' }); },
  death: (o) => { [880, 698, 587, 440].forEach((f, i) => chime(o, f, i * 0.08, 0.1, 0.3)); },
  deny: (o) => tone(o, { type: 'square', f0: 180, dur: 0.12, vol: 0.1 }),
  switch: (o) => chime(o, 2637, 0, 0.06, 0.08),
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

function surf(tex, { color = 0xffffff, rough = 0.8, metal = 0.05, tile = 2, cast = true, emissive = 0x000000, ei = 0, invisible = false } = {}) {
  return { mat: new THREE.MeshStandardMaterial({ map: tex, color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei }), tile, cast, invisible };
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
    ceiling: { invisible: true },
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
  L.add(-33, 16, -33, 33, 17, 33, 'ceiling', { noNav: true });
  // shrine stage
  L.add(-6, 0, -6, 6, 3, 6, 'wood');
  L.stairs('z', -2, 2, 6, 1, 0, 3, 0.8);
  L.stairs('z', -2, 2, -6, -1, 0, 3, 0.8);
  // torii posts
  for (const sz of [-1, 1]) {
    L.add(-3.1, 0, sz * 10.6 - 0.3, -2.5, 6, sz * 10.6 + 0.3, 'pillar', { noNav: true });
    L.add(2.5, 0, sz * 10.6 - 0.3, 3.1, 6, sz * 10.6 + 0.3, 'pillar', { noNav: true });
    L.deco(-4.2, 5.2, sz * 10.6 - 0.35, 4.2, 5.6, sz * 10.6 + 0.35, 'beam');
    L.deco(-4.8, 6.0, sz * 10.6 - 0.45, 4.8, 6.4, sz * 10.6 + 0.45, 'beam');
  }
  // pillars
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

  L.spawn(-26, 0, -26); L.spawn(26, 0, -26); L.spawn(-26, 0, 26); L.spawn(26, 0, 28); L.spawn(0, 3, 0);
  L.spawn(0, 0, -28); L.spawn(0, 0, 28); L.spawn(-14, 0, 0); L.spawn(14, 0, 0); L.spawn(28.5, 5, -4);
  L.spawn(-28.5, 5, 4); L.spawn(-8, 0, -14); L.spawn(8, 0, 14);

  L.item('mega', 0, 3, 0);
  L.item('w3', 0, 0, -27);
  L.item('w1', 14, 0, 8); L.item('w1', -14, 0, -8);
  L.item('w2', -28.5, 5, 10);
  L.item('w4', 28.5, 5, -10);
  L.item('armor', 28.5, 5, 12); L.item('armor', -28.5, 5, -12);
  L.item('health', 0, 0, 16); L.item('health', 0, 0, -16); L.item('health', -20, 0, -14); L.item('health', 20, 0, 14);
  L.item('ammo', 24, 0, -28); L.item('ammo', -24, 0, 28); L.item('ammo', 10, 0, -27); L.item('ammo', -10, 0, 27);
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
  // central island + tower
  L.add(-10, -2, -10, 10, 0, 10, 'marble'); L.islands.push([0, 0, 20, 0]);
  L.add(-2, 0, -2, 2, 4, 2, 'crystal');
  L.stairs('z', -1.5, 1.5, 2, 1, 0, 4, 0.75);
  L.add(-8, 0, -8, -6, 1.5, -4, 'cover'); L.add(6, 0, 4, 8, 1.5, 8, 'cover');
  L.add(4, 0, -8, 8, 2.5, -7, 'cover'); L.add(-8, 0, 7, -4, 2.5, 8, 'cover');
  // north / south islands (y = 0)
  L.add(-8, -2, -34, 8, 0, -18, 'marble'); L.islands.push([0, -26, 16, 0]);
  L.add(-1.5, -0.5, -18, 1.5, 0, -10, 'bridge');
  L.add(-8, -2, 18, 8, 0, 34, 'marble'); L.islands.push([0, 26, 16, 0]);
  L.add(-1.5, -0.5, 10, 1.5, 0, 18, 'bridge');
  L.add(-5, 0, -30, -3, 2.5, -26, 'cover'); L.add(3, 0, -24, 6, 1.5, -22, 'cover');
  L.add(3, 0, 26, 5, 2.5, 30, 'cover'); L.add(-6, 0, 22, -3, 1.5, 24, 'cover');
  for (const [x, z] of [[-8, -34], [7, -34], [-8, 33], [7, 33]]) L.add(x, 0, z, x + 1, 5, z + 1, 'pillar', { noNav: true });
  // east / west islands (y = 3)
  L.add(18, -2, -8, 34, 3, 8, 'marble'); L.islands.push([26, 0, 16, 3]);
  L.stairs('x', -1.5, 1.5, 18, -1, 0, 3, 1.6);
  L.add(-34, -2, -8, -18, 3, 8, 'marble'); L.islands.push([-26, 0, 16, 3]);
  L.stairs('x', -1.5, 1.5, -18, 1, 0, 3, 1.6);
  L.add(23, 3, -5, 25, 5.5, -3, 'cover'); L.add(27, 3, 0, 29, 4.5, 3, 'cover');
  L.add(-25, 3, 3, -23, 5.5, 5, 'cover'); L.add(-29, 3, -3, -27, 4.5, 0, 'cover');
  // corner crystal platforms (y = 6)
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

  L.spawn(0, 0, -28); L.spawn(0, 0, 28); L.spawn(28, 3, -2); L.spawn(-28, 3, 2); L.spawn(0, 4, 0);
  L.spawn(6, 0, 0); L.spawn(-6, 0, 0); L.spawn(22, 6, -22); L.spawn(-22, 6, 22); L.spawn(22, 6, 22); L.spawn(-22, 6, -22);

  L.item('w3', 0, 4, 0);
  L.item('w4', 22, 6, -22);
  L.item('w2', -22, 6, 22);
  L.item('armor', 22, 6, 22); L.item('armor', -22, 6, -22);
  L.item('w1', 0, 0, -31); L.item('w1', 0, 0, 31);
  L.item('health', 30, 3, -4); L.item('health', -30, 3, 4); L.item('health', 6, 0, -3); L.item('health', -6, 0, 3);
  L.item('mega', 0, 0, 8.8);
  L.item('ammo', 21, 3, 5); L.item('ammo', -21, 3, -5); L.item('ammo', -4, 0, -21); L.item('ammo', 4, 0, 21);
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
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3a33, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 12 * s, 8), trunkMat);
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
  // big moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(55, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfff6e0, fog: false }));
  moon.position.copy(moonDir).multiplyScalar(700);
  moon.userData.followCam = moon.position.clone();
  group.add(moon);
  // stars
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
  // island undersides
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
  // distant floating rocks
  for (let i = 0; i < 26; i++) {
    const a = rand(0, Math.PI * 2), r = rand(70, 200);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(3, 12), 0), rock);
    m.position.set(Math.cos(a) * r, rand(-40, 50), Math.sin(a) * r);
    m.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
    m.userData.bob = rand(0, 6);
    group.add(m);
  }
  // clouds below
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
const W = { boxes: [], nodes: [], pads: [], group: null, def: null, centerNode: 0 };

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

function disposeGroup(g) {
  g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}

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
    if (!md || md.invisible) continue;
    const geos = list.map((b) => boxGeo(b, md.tile));
    const mesh = new THREE.Mesh(mergeGeometries(geos), md.mat);
    geos.forEach((g) => g.dispose());
    mesh.castShadow = md.cast;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  // jump pads
  for (const p of L.pads) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
    base.position.y = 0.07;
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff7ac3, emissiveIntensity: 2.5 }));
    glow.position.y = 0.08;
    g.add(base, glow);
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
    const land = nearestNode({ x: p.tx, y: p.ty + 0.1, z: p.tz });
    n.edges.push({ to: land, cost: Math.hypot(p.tx - p.x, p.tz - p.z) });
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
  const r = 0.45 + pad;
  return rayAABB(o, d, a.pos.x - r, a.pos.y - pad, a.pos.z - r, a.pos.x + r, a.pos.y + PH + pad, a.pos.z + r, maxT);
}
function trace(o, d, range, shooter, pierce) {
  const wt = rayWorld(o, d, range);
  const hits = [];
  for (const t of G.actors) {
    if (t === shooter || !t.alive) continue;
    const ht = rayActor(o, d, t, wt);
    if (ht !== null) hits.push({ a: t, t: ht });
  }
  hits.sort((x, y) => x.t - y.t);
  if (pierce) return { t: wt, hits };
  return { t: hits.length ? hits[0].t : wt, hits: hits.slice(0, 1) };
}
const dirFrom = (yaw, pitch, out) => {
  const cp = Math.cos(pitch);
  return out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
};
const eyeOf = (a, out) => out.set(a.pos.x, a.pos.y + EYE, a.pos.z);
function muzzleOf(a, fwd, out) {
  eyeOf(a, out).addScaledVector(fwd, 0.7);
  const s = a.isPlayer ? 0.22 : 0.35, dn = a.isPlayer ? 0.2 : 0.25;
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
const extrude = (shape, depth) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.4, bevelSegments: 2 });
  g.center();
  return g;
};
const GEO = {
  star: extrude(starShape(1), 0.35),
  heart: extrude(heartShape(1), 0.4),
  cube: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 16, 12),
  octa: new THREE.OctahedronGeometry(1),
};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.45, metalness: o.m ?? 0.2, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1 });
const glow = (c, i = 2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: i });
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}
const stick = (r, len, mat, z) => { const m = mesh(new THREE.CylinderGeometry(r, r * 1.15, len, 10), mat, 0, 0, z); m.rotation.x = Math.PI / 2; return m; };

/* ---------------- wands (the five weapons) ---------------- */
function buildWand(i) {
  const g = new THREE.Group();
  const col = WEAPONS[i].color;
  const white = std(0xffffff, { r: 0.35 }), gold = std(0xffd76a, { r: 0.25, m: 0.8 }), acc = glow(col, 2.2), pinkS = std(0xffb6dd, { r: 0.4 });
  let muzzle = -0.45;
  if (i === 0) { // Star Wand
    g.add(stick(0.016, 0.42, pinkS, -0.1), mesh(new THREE.SphereGeometry(0.03, 10, 8), gold, 0, 0, -0.32));
    const s = mesh(GEO.star, acc, 0, 0.0, -0.4); s.scale.setScalar(0.075); g.add(s);
    const r = mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 24), gold, 0, 0, -0.4); g.add(r);
    muzzle = -0.42;
  } else if (i === 1) { // Petal Scatter
    g.add(stick(0.022, 0.4, std(0x7ac87a), -0.08));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const p = mesh(GEO.sphere, acc, Math.cos(a) * 0.065, Math.sin(a) * 0.065, -0.34);
      p.scale.set(0.05, 0.05, 0.025); p.position.z -= 0.0; p.rotation.z = a;
      p.scale.set(0.065, 0.035, 0.02);
      g.add(p);
    }
    g.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), gold, 0, 0, -0.35));
    muzzle = -0.38;
  } else if (i === 2) { // Sparkle Repeater
    g.add(stick(0.02, 0.5, white, -0.12), mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 24), gold, 0, 0, -0.38));
    const c = mesh(GEO.octa, acc, 0, 0, -0.42); c.scale.set(0.05, 0.05, 0.08); g.add(c);
    g.userData.orbit = [];
    for (let k = 0; k < 3; k++) { const o = mesh(GEO.octa, glow(0xffffff, 2), 0, 0, -0.42); o.scale.setScalar(0.018); g.add(o); g.userData.orbit.push(o); }
    muzzle = -0.46;
  } else if (i === 3) { // Heart Bomb Cannon
    g.add(stick(0.05, 0.42, pinkS, -0.05), mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 20), gold, 0, 0, -0.26));
    const h = mesh(GEO.heart, acc, 0, 0.0, -0.36); h.scale.setScalar(0.1); g.add(h);
    g.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), white, 0, 0, 0.17));
    muzzle = -0.4;
  } else { // Moonbeam Lance
    g.add(stick(0.014, 0.75, white, -0.2), mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 16), gold, 0, 0, -0.1));
    const m = mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 28, Math.PI * 1.35), glow(col, 2.4), 0, 0.02, -0.62);
    m.rotation.z = -Math.PI * 0.18; g.add(m);
    const st = mesh(GEO.star, glow(0xffffff, 2), 0.02, 0.02, -0.62); st.scale.setScalar(0.03); g.add(st);
    muzzle = -0.64;
  }
  return { group: g, muzzle };
}

/* ---------------- magical-girl model ---------------- */
function makeGirl(look) {
  const g = new THREE.Group();
  const skin = std(0xffe2d2, { r: 0.8, m: 0 }), hair = std(look.hair, { r: 0.5, m: 0.05 });
  const outfit = std(look.outfit, { r: 0.6, m: 0.05 }), white = std(0xffffff, { r: 0.7, m: 0 });
  const accent = std(look.accent, { r: 0.4, m: 0.1, e: look.accent, ei: 0.35 });
  const eyeM = std(0x2a1238, { r: 0.2, m: 0 }), eyeHi = new THREE.MeshBasicMaterial({ color: look.accent });
  const flashMats = [skin, outfit, hair, white];
  const legs = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.11, 0.78, 0);
    leg.add(mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.74, 8), white, 0, -0.37, 0));
    leg.add(mesh(new THREE.BoxGeometry(0.13, 0.09, 0.22), accent, 0, -0.74, -0.03));
    g.add(leg);
    legs.push(leg);
  }
  const skirt = mesh(new THREE.CylinderGeometry(0.17, 0.48, 0.46, 18, 1, true), outfit, 0, 0.86, 0);
  skirt.material = outfit.clone(); skirt.material.side = THREE.DoubleSide; flashMats.push(skirt.material);
  const frill = mesh(new THREE.TorusGeometry(0.47, 0.04, 6, 24), white, 0, 0.64, 0); frill.rotation.x = Math.PI / 2;
  const torso = mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.42, 12), outfit, 0, 1.28, 0);
  const bowL = mesh(GEO.cube, accent, -0.07, 1.38, -0.17); bowL.scale.set(0.12, 0.08, 0.04); bowL.rotation.z = 0.4;
  const bowR = mesh(GEO.cube, accent, 0.07, 1.38, -0.17); bowR.scale.set(0.12, 0.08, 0.04); bowR.rotation.z = -0.4;
  const brooch = mesh(GEO.star, glow(look.accent, 1.8), 0, 1.38, -0.2); brooch.scale.setScalar(0.04);
  g.add(skirt, frill, torso, bowL, bowR, brooch);
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.24, 1.44, 0);
    arm.add(mesh(new THREE.SphereGeometry(0.095, 10, 8), outfit));
    arm.add(mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.55, 8), skin, 0, -0.29, 0));
    g.add(arm);
    arms.push(arm);
  }
  // wand in right hand (points along the arm's -y)
  const wandStick = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), white, 0, -0.72, 0);
  const wandGem = mesh(GEO.star, glow(look.accent, 2.2), 0, -0.96, 0); wandGem.scale.setScalar(0.07); wandGem.rotation.x = Math.PI / 2;
  arms[1].add(wandStick, wandGem);
  // head
  const head = new THREE.Group();
  head.position.y = 1.68;
  head.add(mesh(new THREE.SphereGeometry(0.23, 18, 14), skin));
  const hairCap = mesh(new THREE.SphereGeometry(0.25, 18, 14), hair, 0, 0.06, 0.07);
  const bangs = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, 0, 0.15, -0.16); bangs.scale.set(1.6, 0.6, 0.6);
  head.add(hairCap, bangs);
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.055, 10, 8), eyeM, sx * 0.085, -0.01, -0.2); eye.scale.set(1, 1.4, 0.5);
    const hi = mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeHi, sx * 0.085 - 0.015, 0.02, -0.226);
    const tail = mesh(new THREE.SphereGeometry(0.14, 12, 10), hair, sx * 0.29, -0.16, 0.08); tail.scale.set(0.6, 1.7, 0.6);
    const ribbon = mesh(GEO.cube, accent, sx * 0.26, 0.07, 0.06); ribbon.scale.set(0.06, 0.12, 0.12);
    const bow = mesh(GEO.cube, accent, sx * 0.09, 0.27, 0.02); bow.scale.set(0.14, 0.09, 0.05); bow.rotation.z = -sx * 0.45;
    head.add(eye, hi, tail, ribbon, bow);
  }
  head.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), accent, 0, 0.27, 0.02));
  g.add(head);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, legs, arms, head, flashMats };
}

/* ---------------- effects ---------------- */
const FX = { n: 700, parts: [], idx: 0, beams: [], booms: [], lights: [], mtx: new THREE.Matrix4(), col: new THREE.Color() };
FX.mesh = new THREE.InstancedMesh(GEO.octa, new THREE.MeshBasicMaterial({ toneMapped: false }), FX.n);
FX.mesh.frustumCulled = false;
for (let i = 0; i < FX.n; i++) {
  FX.parts.push({ life: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0.1, grav: 0, bounce: false });
  FX.mesh.setMatrixAt(i, FX.mtx.makeScale(0, 0, 0));
  FX.mesh.setColorAt(i, FX.col.set(0xffffff));
}
scene.add(FX.mesh);
for (let i = 0; i < 40; i++) {
  const m = new THREE.Mesh(GEO.cube, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.visible = false;
  scene.add(m);
  FX.beams.push({ m, life: 0, max: 1, th: 0.05 });
}
for (let i = 0; i < 14; i++) {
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
    spawnPart(p, bv, life * rand(0.6, 1.2), s * rand(0.6, 1.3), color === 'rainbow' ? pick(PASTELS) : color, grav);
  }
}
function beam(a, b, color, th, life) {
  const B = FX.beams.find((x) => x.life <= 0) || FX.beams[0];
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
const VM = { root: new THREE.Group(), guns: [], kick: 0, flashT: 0, bob: 0, switchT: 0 };
VM.root.position.set(0.3, -0.27, -0.5);
vmScene.add(VM.root);
for (let i = 0; i < 5; i++) {
  const w = buildWand(i);
  w.group.visible = false;
  VM.root.add(w.group);
  VM.guns.push(w);
}
VM.flash = new THREE.Mesh(GEO.star, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
VM.flash.visible = false;
VM.root.add(VM.flash);
function updateVM(dt, p) {
  VM.guns.forEach((g, i) => (g.group.visible = i === p.cur));
  const gun = VM.guns[p.cur];
  const sp = Math.hypot(p.vel.x, p.vel.z);
  if (p.grounded) VM.bob += dt * sp * 1.3;
  const bf = Math.min(sp / RUN_SPEED, 1) * (p.grounded ? 1 : 0.3);
  VM.kick *= Math.exp(-dt * 12);
  VM.switchT = Math.max(0, VM.switchT - dt);
  VM.root.position.set(0.3 + Math.sin(VM.bob) * 0.014 * bf, -0.27 + Math.abs(Math.cos(VM.bob)) * 0.012 * bf - VM.switchT * 1.2, -0.5 + VM.kick * 0.09);
  VM.root.rotation.set(VM.kick * 0.18, 0, 0);
  if (gun.group.userData.orbit) {
    const t = performance.now() / 1000;
    gun.group.userData.orbit.forEach((o, k) => {
      const a = t * 4 + (k * Math.PI * 2) / 3;
      o.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.42);
    });
  }
  VM.flashT -= dt;
  VM.flash.visible = VM.flashT > 0;
  if (VM.flash.visible) {
    VM.flash.position.set(0, 0, gun.muzzle - 0.04);
    VM.flash.scale.setScalar(rand(0.05, 0.09));
    VM.flash.rotation.z = rand(0, 6);
    VM.flash.material.color.set(WEAPONS[p.cur].color);
  }
}

/* ---------------- game state ---------------- */
const G = { matchId: 0, state: 'menu', actors: [], player: null, projectiles: [], pickups: [], time: 0, matchTime: 0, over: false, mode: 'dm', zone: null, zoneMesh: null, menuT: 0 };
const input = { keys: {}, fire: false, special: false };
const HUD = { hurt: 0, hit: 0, centerT: 0, pickupT: 0, sbT: 0, slotSig: '', targetT: 0 };

function makeActor(look, isPlayer) {
  const a = {
    name: look.name, color: look.accent, isPlayer,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0,
    health: 100, armor: 0, has: [true, true, false, false, false], ammo: [Infinity, 10, 0, 0, 0], cur: 1, prev: 0, cd: 0, special: 0,
    alive: false, frags: 0, deaths: 0, lives: ROYALE_LIVES, eliminated: false, placement: 0,
    grounded: false, padFlight: false, padCd: 0, protect: 0, respawnT: 0,
    lastAttacker: null, lastAttackT: -99, zoneT: 0, decayT: 0, flash: 0, animT: 0, killer: null,
  };
  if (!isPlayer) {
    a.mesh = makeGirl(look);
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
  if (G.zone) {
    const inside = pts.filter((p) => Math.hypot(p.x, p.z) < G.zone.r - 3);
    pts = inside.length ? inside : [new THREE.Vector3(W.nodes[W.centerNode].x, W.nodes[W.centerNode].y, W.nodes[W.centerNode].z)];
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
  a.yaw = Math.atan2(a.pos.x, a.pos.z) + rand(-0.3, 0.3); // face roughly toward centre
  a.pitch = 0;
  a.health = 100; a.armor = 0;
  a.has = [true, true, false, false, false];
  a.ammo = [Infinity, 10, 0, 0, 0];
  a.cur = 1; a.prev = 0; a.cd = 0.3;
  a.alive = true; a.protect = 1.2; a.padFlight = false; a.lastAttacker = null; a.killer = null;
  if (a.mesh) a.mesh.group.visible = true;
  if (a.ai) { a.ai.path = null; a.ai.target = null; a.ai.visible = false; }
  burst(new THREE.Vector3(a.pos.x, a.pos.y + 1, a.pos.z), 30, 5, 'rainbow', 0.8, 0.1);
  play('pickup', a.isPlayer ? null : a.pos, 0.6);
}

/* ---------------- pickups ---------------- */
const PICK_RESPAWN = { w: 10, ammo: 15, health: 20, armor: 25, mega: 35 };
function buildPickup(kind) {
  const g = new THREE.Group();
  const item = new THREE.Group();
  let color = 0xffffff;
  if (kind[0] === 'w') {
    const i = +kind[1];
    const w = buildWand(i).group;
    w.scale.setScalar(2.4);
    w.rotation.x = -Math.PI / 2.4;
    item.add(w);
    color = WEAPONS[i].color;
  } else if (kind === 'health' || kind === 'mega') {
    const h = mesh(GEO.heart, glow(kind === 'mega' ? 0xff3fa0 : 0xff7ac3, 1.6));
    h.scale.setScalar(kind === 'mega' ? 0.45 : 0.28);
    item.add(h);
    color = kind === 'mega' ? 0xff3fa0 : 0xff7ac3;
    if (kind === 'mega') {
      const ring = mesh(new THREE.TorusGeometry(0.6, 0.03, 6, 32), glow(0xffd76a, 2));
      item.add(ring);
    }
  } else if (kind === 'armor') {
    const s = mesh(GEO.star, std(0xffd76a, { r: 0.25, m: 0.7, e: 0xffa020, ei: 0.6 }));
    s.scale.setScalar(0.38);
    item.add(s);
    color = 0xffd76a;
  } else {
    const c = mesh(GEO.octa, std(0x7fe7ff, { r: 0.1, m: 0.3, e: 0x40b0ff, ei: 0.8 }));
    c.scale.set(0.2, 0.32, 0.2);
    item.add(c);
    color = 0x7fe7ff;
  }
  item.position.y = 0.8;
  const ring = mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 32), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  g.add(item, ring);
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
  let msg = '';
  if (k[0] === 'w') {
    const i = +k[1], w = WEAPONS[i];
    if (a.has[i] && a.ammo[i] >= w.max) return false;
    const fresh = !a.has[i];
    a.has[i] = true;
    a.ammo[i] = Math.min(w.max, Math.max(a.ammo[i] + (fresh ? 0 : w.pack), fresh ? w.give : 0));
    msg = w.name;
    if (fresh && a.isPlayer && !input.fire) switchWeapon(a, i);
    if (a.isPlayer) play('weapon');
  } else if (k === 'health') {
    if (a.health >= 100) return false;
    a.health = Math.min(100, a.health + 25);
    msg = '+25 Heart';
  } else if (k === 'mega') {
    if (a.health >= 200) return false;
    a.health = Math.min(200, a.health + 100);
    msg = 'MEGA HEART +100';
  } else if (k === 'armor') {
    if (a.armor >= 150) return false;
    a.armor = Math.min(150, a.armor + 50);
    msg = '+50 Star Shield';
  } else {
    let any = false;
    for (let i = 1; i < 5; i++) if (a.has[i] && a.ammo[i] < WEAPONS[i].max) { a.ammo[i] = Math.min(WEAPONS[i].max, a.ammo[i] + WEAPONS[i].pack); any = true; }
    if (!any) return false;
    msg = 'Mana Crystal';
  }
  if (a.isPlayer) {
    if (k[0] !== 'w') play('pickup');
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
      if (!a.alive) continue;
      if (Math.abs(a.pos.x - p.pos.x) < 1.1 && Math.abs(a.pos.z - p.pos.z) < 1.1 && a.pos.y - p.pos.y > -0.5 && a.pos.y - p.pos.y < 1.6) {
        if (tryPickup(a, p)) {
          p.timer = PICK_RESPAWN[p.kind[0] === 'w' ? 'w' : p.kind];
          p.vis.group.visible = false;
          if (!a.isPlayer) play('pickup', p.pos, 0.5);
          break;
        }
      }
    }
  }
}

/* ---------------- combat ---------------- */
const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3(), tD = new THREE.Vector3();

function switchWeapon(a, i) {
  if (i === a.cur || !a.has[i] || a.ammo[i] <= 0) return;
  a.prev = a.cur;
  a.cur = i;
  a.cd = Math.max(a.cd, 0.22);
  if (a.isPlayer) { VM.switchT = 0.15; play('switch'); }
}
function bestWeapon(a) {
  for (const i of [3, 2, 4, 1, 0]) if (a.has[i] && a.ammo[i] > 0) return i;
  return 0;
}

function fire(a) {
  const w = WEAPONS[a.cur];
  const eye = eyeOf(a, new THREE.Vector3());
  const fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  const muzzle = muzzleOf(a, fwd, new THREE.Vector3());
  if (a.ammo[a.cur] !== Infinity) a.ammo[a.cur]--;
  a.cd = w.rate * (a.isPlayer ? 1 : a.ai.diff.fireMul);
  a.protect = 0;
  play(w.sfx, a.isPlayer ? null : a.pos, a.isPlayer ? 0.8 : 1);
  if (a.isPlayer) { VM.kick = 1; VM.flashT = 0.06; }
  else burst(muzzle, 4, 2, w.color, 0.15, 0.06);

  if (w.kind === 'hitscan') {
    const tally = new Map();
    const d = new THREE.Vector3();
    for (let i = 0; i < w.pellets; i++) {
      spreadDir(fwd, a.yaw, w.spread, d);
      const tr = trace(eye, d, 250, a, false);
      const end = tA.copy(eye).addScaledVector(d, tr.t);
      if (tr.hits.length) {
        const h = tr.hits[0].a;
        tally.set(h, (tally.get(h) || 0) + w.dmg);
        burst(end, 3, 3, h.color, 0.3, 0.06);
      } else burst(end, 2, 2, w.color, 0.3, 0.05);
      if (i < 4) beam(muzzle, end, w.color, w.pellets > 1 ? 0.025 : 0.04, 0.08);
    }
    for (const [h, dmg] of tally) damage(h, dmg, a, w, tB.copy(fwd).multiplyScalar(dmg * 0.04));
  } else if (w.kind === 'rail') {
    const tr = trace(eye, fwd, 400, a, true);
    const end = tA.copy(eye).addScaledVector(fwd, tr.t);
    beam(muzzle, end, w.color, 0.14, 0.7);
    beam(muzzle, end, 0xffffff, 0.04, 0.5);
    // sparkle along the beam
    for (let k = 0; k < 24; k++) {
      tC.copy(muzzle).lerp(end, k / 24);
      spawnPart(tC, tD.set(rand(-0.5, 0.5), rand(0, 0.8), rand(-0.5, 0.5)), rand(0.5, 1.0), 0.06, pick([0xffd76a, 0xffffff, 0xfff0b0]));
    }
    burst(end, 10, 4, w.color, 0.4, 0.08);
    for (const h of tr.hits) damage(h.a, w.dmg, a, w, tB.copy(fwd).multiplyScalar(4));
  } else {
    spawnProjectile(a, w, eye, fwd);
  }
}
function fireNova(a) {
  a.special = 0;
  a.protect = 0;
  const eye = eyeOf(a, new THREE.Vector3()), fwd = dirFrom(a.yaw, a.pitch, new THREE.Vector3());
  spawnProjectile(a, NOVA, eye, fwd, true);
  play('nova', a.isPlayer ? null : a.pos, 1.2);
  if (a.isPlayer) { VM.kick = 2; VM.flashT = 0.12; }
}
const PROJ_MATS = {
  sparkle: new THREE.MeshBasicMaterial({ color: 0x9ff0ff, toneMapped: false }),
  heart: new THREE.MeshBasicMaterial({ color: 0xff5fa0, toneMapped: false }),
  nova: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
};
function spawnProjectile(a, w, eye, fwd, isNova = false) {
  let m;
  if (isNova) {
    m = new THREE.Group();
    m.add(mesh(GEO.sphere, PROJ_MATS.nova));
    const halo = mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: 0xff7ac3, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.scale.setScalar(1.8);
    m.add(halo);
  } else m = new THREE.Mesh(w.id === 'heart' ? GEO.heart : GEO.star, PROJ_MATS[w.id]);
  m.scale.setScalar(w.size);
  const start = eye.clone().addScaledVector(fwd, 0.3);
  m.position.copy(start);
  scene.add(m);
  G.projectiles.push({ owner: a, w, isNova, pos: start, vel: fwd.clone().multiplyScalar(w.speed), life: w.life, m, trailT: 0 });
}
function updateProjectiles(dt) {
  const dir = new THREE.Vector3();
  for (let i = G.projectiles.length - 1; i >= 0; i--) {
    const p = G.projectiles[i];
    const len = p.vel.length() * dt;
    dir.copy(p.vel).normalize();
    let hitT = rayWorld(p.pos, dir, len), hitA = null;
    for (const a of G.actors) {
      if (a === p.owner || !a.alive) continue;
      const t = rayActor(p.pos, dir, a, hitT, p.w.size);
      if (t !== null && t < hitT) { hitT = t; hitA = a; }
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
    p.m.rotation.y += dt * 8;
    p.m.rotation.z += dt * 5;
    p.trailT -= dt;
    if (p.trailT <= 0) {
      p.trailT = p.isNova ? 0.01 : 0.025;
      const n = p.isNova ? 3 : 1;
      for (let k = 0; k < n; k++) spawnPart(p.pos, tD.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(p.isNova ? 2 : 0.4), p.isNova ? 0.7 : 0.35, p.isNova ? 0.18 : 0.07, p.isNova ? pick(PASTELS) : p.w.color);
    }
  }
}
function impact(p, at, hitA) {
  const w = p.w;
  if (p.isNova) {
    explode(at, p.owner, NOVA.splash, NOVA.radius, NOVA.knock, null, NOVA);
    boom(at, NOVA.radius, 0xff9ad5, 0.7);
    boom(at, NOVA.radius * 0.6, 0x9ff0ff, 0.5);
    burst(at, 90, 14, 'rainbow', 1.1, 0.2, 0.3);
    flashLight(at, 0xff9ad5, 400, 0.6);
    play('bigBoom', at);
    return;
  }
  if (hitA) damage(hitA, w.dmg, p.owner, w, tB.copy(p.vel).normalize().multiplyScalar(w.knock * 0.4));
  if (w.id === 'heart') {
    explode(at, p.owner, w.splash, w.radius, w.knock, hitA, w);
    boom(at, w.radius, 0xff5fa0, 0.45);
    burst(at, 40, 9, 'rainbow', 0.8, 0.14, 0.4);
    flashLight(at, 0xff6fb8, 200, 0.4);
    play('boom', at);
  } else {
    explode(at, p.owner, w.splash, w.radius, w.knock, hitA, w);
    burst(at, 6, 3, w.color, 0.3, 0.06);
    play('pop', at, 0.6);
  }
}
function explode(at, owner, dmg, radius, knock, exclude, w) {
  const c = new THREE.Vector3(), d = new THREE.Vector3();
  for (const a of G.actors) {
    if (!a.alive || a === exclude) continue;
    c.set(a.pos.x, a.pos.y + 0.9, a.pos.z);
    const dist = Math.max(0, at.distanceTo(c) - 0.5);
    if (dist >= radius) continue;
    d.copy(c).sub(at);
    const dl = d.length() || 0.001;
    d.divideScalar(dl);
    if (rayWorld(at, d, dl) < dl - 0.3) continue;
    const f = 1 - dist / radius;
    const self = a === owner;
    a.vel.addScaledVector(d, knock * f * (self ? 1.15 : 0.8));
    a.vel.y += knock * f * 0.25;
    if (knock > 5) { a.grounded = false; a.padFlight = false; }
    damage(a, dmg * f * (self ? 0.5 : 1), owner, w);
  }
}

function damage(t, amt, attacker, w, push, env) {
  if (!t.alive || G.over || amt <= 0) return;
  if (t.protect > 0 && attacker && attacker !== t) return;
  if (push) t.vel.add(push);
  const save = Math.min(t.armor, Math.ceil(amt * 0.66));
  t.armor -= save;
  t.health -= amt - save;
  if (attacker && attacker !== t) { t.lastAttacker = attacker; t.lastAttackT = G.time; }
  if (t.isPlayer) {
    HUD.hurt = Math.min(1, HUD.hurt + amt / 45);
    play('hurt', null, 0.8);
  } else {
    t.flash = 1;
    if (attacker && attacker !== t) botOnHurt(t, attacker);
  }
  if (attacker && attacker.isPlayer && t !== attacker) { HUD.hit = 0.15; play('hit'); }
  if (t.health <= 0) killActor(t, attacker, w ? w.verb : null, env);
}

function killActor(v, killer, verb, env) {
  if (!v.alive || G.over) return;
  v.alive = false;
  v.deaths++;
  v.respawnT = v.isPlayer ? 3 : 2.5;
  if ((!killer || killer === v) && env && v.lastAttacker && G.time - v.lastAttackT < 4 && v.lastAttacker !== v) {
    killer = v.lastAttacker;
    verb = env === 'void' ? 'knocked {v} into the void' : 'shoved {v} into the barrier';
  }
  const fc = (a) => `<span style="color:#${new THREE.Color(a.color).getHexString()}">${a.isPlayer ? 'You' : a.name}</span>`;
  if (killer && killer !== v) {
    killer.frags++;
    killer.special = Math.min(100, killer.special + 25);
    const vb = (verb || 'defeated').includes('{v}') ? verb : `${verb || 'defeated'} {v}`;
    feed(`${fc(killer)} ${vb.replace('{v}', fc(v))}`);
    if (killer.isPlayer) {
      play('kill');
      centerMsg(`✦ You ${vb.replace('{v}', v.name)}! ✦`, 1.6);
    }
  } else {
    v.frags--;
    const how = env === 'void' ? 'fell into the void' : env === 'zone' ? 'was swallowed by the barrier' : 'blew themself up';
    feed(`${fc(v)} ${how}`);
  }
  v.killer = killer && killer !== v ? killer : null;
  const c = new THREE.Vector3(v.pos.x, v.pos.y + 1, v.pos.z);
  for (let i = 0; i < 26; i++) {
    tv.set(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)).multiplyScalar(rand(3, 7));
    spawnPart(c, tv, rand(1.2, 2.2), rand(0.1, 0.2), pick([v.color, 0xffffff, 0xff7ac3, 0xffd76a]), 1, true);
  }
  burst(c, 30, 6, 'rainbow', 0.7, 0.1);
  boom(c, 1.6, v.color, 0.35);
  play('death', v.pos);
  if (v.mesh) v.mesh.group.visible = false;
  if (G.mode === 'royale') {
    v.lives--;
    if (v.lives <= 0) {
      v.eliminated = true;
      v.placement = G.actors.filter((a) => !a.eliminated).length + 1;
      feed(`${fc(v)} has been eliminated!`);
    }
  }
  if (v.isPlayer) {
    $('deathScreen').classList.remove('hidden');
  }
  checkWin();
}

function checkWin() {
  if (G.over) return;
  if (G.mode === 'dm') {
    const top = G.actors.find((a) => a.frags >= FRAG_LIMIT);
    if (top) endMatch(top);
  } else {
    const left = G.actors.filter((a) => !a.eliminated);
    if (G.player.eliminated) endMatch(left.length === 1 ? left[0] : null);
    else if (left.length <= 1) { G.player.placement = 1; endMatch(G.player); }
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
function stepActor(a, wx, wz, speed, jump, dt) {
  const v = a.vel;
  if (jump && a.grounded) {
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
      play('pad', a.isPlayer ? null : a.pos, 0.8);
      return;
    }
  }
}

/* ---------------- bots ---------------- */
function hasGood(b) { return b.has[2] || b.has[3] || b.has[4]; }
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
  else if (ai.huntLast && G.time - ai.lastSeenT < 6) { goal = ai.lastSeen; ai.huntLast = false; }
  else {
    let p = null;
    if (b.health < 55) p = nearestPickup(b, (k) => k === 'health' || k === 'mega');
    if (!p && !hasGood(b)) p = nearestPickup(b, (k) => k[0] === 'w' && !b.has[+k[1]]);
    if (!p && b.armor < 30 && Math.random() < 0.3) p = nearestPickup(b, (k) => k === 'armor');
    if (p) goal = p.pos;
    else {
      const r = Math.random();
      const enemies = G.actors.filter((o) => o !== b && o.alive);
      if (r < 0.6 && enemies.length) {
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
  let best = null, bestScore = Infinity, bestDist = 0;
  for (const o of G.actors) {
    if (o === b || !o.alive) continue;
    tB.set(o.pos.x - eye.x, o.pos.y + 1.2 - eye.y, o.pos.z - eye.z);
    const d = tB.length();
    if (d > 85) continue;
    tB.divideScalar(d);
    if (rayWorld(eye, tB, d) < d - 0.3) continue;
    let s = d;
    if (o === ai.target) s *= 0.6;
    if (o === b.lastAttacker && G.time - b.lastAttackT < 3) s *= 0.5;
    if (s < bestScore) { bestScore = s; best = o; bestDist = d; }
  }
  if (best) {
    if (best !== ai.target || !ai.visible) ai.react = ai.diff.react * rand(0.7, 1.3);
    ai.target = best;
    ai.visible = true;
    ai.lastSeen.copy(best.pos);
    ai.lastSeenT = G.time;
    chooseBotWeapon(b, bestDist);
  } else {
    if (ai.visible) { ai.huntLast = true; ai.path = null; }
    ai.visible = false;
  }
}
function chooseBotWeapon(b, dist) {
  if (b.cd > 0.05) return;
  const score = [
    1,
    dist < 8 ? 8 : dist < 15 ? 4 : 0.5,
    dist < 25 ? 6 : 3,
    dist > 4 && dist < 25 ? 7 : dist >= 25 ? 3 : 0,
    dist > 15 ? 9 : 4,
  ];
  let bi = b.cur, bs = -1;
  for (let i = 0; i < 5; i++) if (b.has[i] && b.ammo[i] > 0 && score[i] > bs) { bs = score[i]; bi = i; }
  switchWeapon(b, bi);
}
function botOnHurt(b, attacker) {
  const ai = b.ai;
  if (!ai.visible || ai.target !== attacker) {
    ai.lastSeen.copy(attacker.pos);
    ai.lastSeenT = G.time;
    ai.huntLast = true;
    if (!ai.visible) ai.path = null;
  }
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
  const ai = b.ai, D = ai.diff;
  ai.thinkT -= dt; ai.aimErrT -= dt; ai.strafeT -= dt; ai.repathT -= dt;
  if (ai.thinkT <= 0) { ai.thinkT = rand(0.12, 0.22); perceive(b); }
  let wx = 0, wz = 0, jump = false;
  const tgt = ai.visible && ai.target && ai.target.alive ? ai.target : null;
  if (tgt) {
    const dx = tgt.pos.x - b.pos.x, dz = tgt.pos.z - b.pos.z, dist = Math.hypot(dx, dz) || 0.001;
    const w = WEAPONS[b.cur];
    const aim = tA.set(tgt.pos.x, tgt.pos.y + 1.1, tgt.pos.z);
    if (w.kind === 'proj') {
      const tt = dist / w.speed;
      aim.x += tgt.vel.x * tt * D.lead;
      aim.z += tgt.vel.z * tt * D.lead;
      if (w.id === 'heart' && tgt.grounded) aim.y = tgt.pos.y + 0.25;
    }
    if (ai.aimErrT <= 0) {
      ai.aimErrT = rand(0.25, 0.5);
      const e = D.err * (0.25 + dist * 0.03);
      ai.aimErr.set(rand(-1, 1) * e, rand(-0.6, 0.6) * e, rand(-1, 1) * e);
    }
    aim.add(ai.aimErr);
    const ex = aim.x - b.pos.x, ey = aim.y - (b.pos.y + EYE), ez = aim.z - b.pos.z;
    const dyaw = Math.atan2(-ex, -ez), dpitch = Math.atan2(ey, Math.hypot(ex, ez));
    turnToward(b, dyaw, dpitch, D.turn * dt);
    const err = Math.abs(angDiff(b.yaw, dyaw)) + Math.abs(b.pitch - dpitch);
    if (ai.react > 0) ai.react -= dt;
    else if (err < 0.18) {
      if (b.special >= 100 && dist > 9 && Math.random() < dt * 0.6) fireNova(b);
      else if (b.cd <= 0 && b.ammo[b.cur] > 0 && !(w.id === 'heart' && dist < 4)) fire(b);
      else if (b.ammo[b.cur] <= 0) switchWeapon(b, bestWeapon(b));
    }
    if (ai.strafeT <= 0) { ai.strafeT = rand(0.4, 1.4); ai.strafe = Math.random() < 0.5 ? -1 : 1; }
    const tx = dx / dist, tz = dz / dist;
    const fwd = dist > w.pref * 1.3 ? 1 : dist < w.pref * 0.6 ? -0.8 : 0;
    wx = tx * fwd - tz * ai.strafe * 0.9;
    wz = tz * fwd + tx * ai.strafe * 0.9;
    if (b.grounded && Math.random() < D.jump * dt) jump = true;
    if (G.zone && Math.hypot(b.pos.x, b.pos.z) > G.zone.r - 2) { wx -= b.pos.x * 0.1; wz -= b.pos.z * 0.1; }
  } else {
    if (!ai.path || ai.pi >= ai.path.length || ai.repathT <= 0) planPath(b);
    const node = ai.path && W.nodes[ai.path[ai.pi]];
    if (node && !b.padFlight) {
      const dx = node.x - b.pos.x, dz = node.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.8 && Math.abs(node.y - b.pos.y) < 1.6) ai.pi++;
      else { wx = dx / d; wz = dz / d; }
      if (b.pos.y < node.y - 2.5 && b.grounded) ai.path = null; // fell off route
      turnToward(b, Math.atan2(-dx, -dz), 0, D.turn * 0.6 * dt);
    }
  }
  if (b.padFlight) { wx = 0; wz = 0; }
  [wx, wz] = safeDir(b, wx, wz);
  const sp = Math.hypot(b.vel.x, b.vel.z);
  if ((wx || wz) && b.grounded && sp < 1.2) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
  if (ai.stuck > 0.5) jump = true;
  if (ai.stuck > 1.6) { ai.stuck = 0; ai.path = null; ai.forceRandom = true; }
  stepActor(b, wx, wz, RUN_SPEED * D.speed, jump, dt);
}
function updateGirlMesh(b, dt) {
  const m = b.mesh;
  if (!b.alive) return;
  m.group.position.copy(b.pos);
  m.group.rotation.y = b.yaw;
  const sp = Math.hypot(b.vel.x, b.vel.z);
  b.animT += dt * sp * 1.5;
  const swing = b.grounded ? Math.sin(b.animT) * 0.7 * Math.min(sp / 8, 1) : 0.35;
  m.legs[0].rotation.x = swing;
  m.legs[1].rotation.x = b.grounded ? -swing : -0.2;
  m.arms[0].rotation.x = -swing * 0.6;
  m.arms[0].rotation.z = b.grounded ? -0.1 : -0.8;
  m.arms[1].rotation.x = Math.PI / 2 + b.pitch;
  m.head.rotation.x = -b.pitch * 0.4;
  b.flash = Math.max(0, b.flash - dt * 6);
  for (const mat of m.flashMats) mat.emissive.setRGB(b.flash, b.flash * 0.6, b.flash * 0.8);
  m.group.visible = !(b.protect > 0 && Math.floor(G.time * 12) % 2);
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
  const f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
  let wx = -Math.sin(p.yaw) * f + Math.cos(p.yaw) * s, wz = -Math.cos(p.yaw) * f - Math.sin(p.yaw) * s;
  const l = Math.hypot(wx, wz);
  if (l > 0) { wx /= l; wz /= l; }
  stepActor(p, wx, wz, RUN_SPEED, !!k.Space, dt);
  if (input.fire && p.cd <= 0) {
    if (p.ammo[p.cur] > 0) fire(p);
    else { switchWeapon(p, bestWeapon(p)); if (p.cur === 0 || p.ammo[p.cur] <= 0) play('deny'); }
  }
  if (input.special) {
    input.special = false;
    if (p.special >= 100) fireNova(p);
    else { play('deny'); centerMsg('Nova not charged yet!', 0.8); }
  }
}

/* ---------------- match flow ---------------- */
function clearActors() {
  for (const a of G.actors) if (a.mesh) scene.remove(a.mesh.group);
  for (const p of G.projectiles) scene.remove(p.m);
  G.actors = [];
  G.projectiles = [];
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
  if (G.zoneMesh) { scene.remove(G.zoneMesh); G.zoneMesh = null; }
  G.zone = null;
  if (G.mode === 'royale') {
    G.zone = { r: 48, r0: 48, r1: 6, delay: 25, dur: 150, warned: false };
    const zm = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1200, 64, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xb070ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    zm.position.y = 20;
    scene.add(zm);
    G.zoneMesh = zm;
  }
  G.player = makeActor(PLAYER_LOOK, true);
  G.actors.push(G.player);
  const girls = [...GIRLS].sort(() => Math.random() - 0.5).slice(0, settings.bots);
  for (const look of girls) G.actors.push(makeActor(look, false));
  for (const a of G.actors) spawnActor(a);
  HUD.hurt = 0;
  $('killfeed').innerHTML = '';
  $('deathScreen').classList.add('hidden');
  $('scoreboard').classList.add('hidden');
  $('menu').classList.add('hidden');
  $('end').classList.add('hidden');
  $('hud').classList.remove('hidden');
  centerMsg(G.mode === 'dm' ? `First to ${FRAG_LIMIT} frags!` : 'Last magical girl standing wins!', 2.5, W.def.name);
  G.state = 'paused';
  lockPointer();
}
function endMatch(winner) {
  G.over = true;
  const p = G.player;
  let title, sub;
  if (G.mode === 'dm') {
    title = winner === p ? '✦ VICTORY! ✦' : 'DEFEAT';
    sub = winner ? `${winner === p ? 'You win' : winner.name + ' wins'} with ${winner.frags} frags` : 'Time\'s up!';
  } else {
    title = winner === p ? '✦ LAST GIRL STANDING! ✦' : `#${p.placement || 2} PLACE`;
    sub = winner === p ? 'Pure sparkle. Total domination.' : winner ? `${winner.name} took the crown.` : 'Better luck next time!';
  }
  if (G.mode === 'dm' && !winner) {
    const top = [...G.actors].sort((a, b) => b.frags - a.frags)[0];
    title = top === p ? '✦ VICTORY! ✦' : 'TIME UP';
    sub = `${top === p ? 'You' : top.name} led with ${top.frags} frags`;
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
      if (!a.isPlayer && !a.eliminated && !G.over) { a.respawnT -= dt; if (a.respawnT <= 0) spawnActor(a); }
      continue;
    }
    a.special = Math.min(100, a.special + (dt * 100) / NOVA.chargeTime);
    a.decayT += dt;
    if (a.decayT >= 1) {
      a.decayT = 0;
      if (a.health > 100) a.health--;
      if (a.armor > 100) a.armor--;
    }
  }
  updatePlayer(dt);
  for (const a of G.actors) if (!a.isPlayer && a.alive) botUpdate(a, dt);
  for (const a of G.actors) {
    if (!a.alive) continue;
    checkPads(a);
    if (a.pos.y < VOID_Y) killActor(a, null, null, 'void');
    else if (G.zone && Math.hypot(a.pos.x, a.pos.z) > G.zone.r) {
      a.zoneT += dt;
      if (a.zoneT > 0.5) { a.zoneT = 0; damage(a, 6, null, null, null, 'zone'); }
    }
  }
  updateProjectiles(dt);
  updatePickups(dt, t);
  for (const a of G.actors) if (a.mesh) updateGirlMesh(a, dt);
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
  const rows = [...G.actors].sort((a, b) => (G.mode === 'royale' ? (b.eliminated ? 0 : 1) - (a.eliminated ? 0 : 1) || b.lives - a.lives || b.frags - a.frags : b.frags - a.frags));
  const head = G.mode === 'royale' ? '<th>Lives</th>' : '';
  return `<table><tr><th>Magical girl</th><th>Frags</th><th>Deaths</th>${head}</tr>${rows
    .map((a) => `<tr class="${a.isPlayer ? 'me' : ''} ${a.eliminated ? 'out' : ''}"><td><span class="dot" style="background:#${new THREE.Color(a.color).getHexString()}"></span>${a.isPlayer ? 'You' : a.name}</td><td>${a.frags}</td><td>${a.deaths}</td>${G.mode === 'royale' ? `<td>${'♥'.repeat(Math.max(0, a.lives))}</td>` : ''}</tr>`)
    .join('')}</table>`;
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function updateHUD(dt) {
  const p = G.player;
  const hp = Math.max(0, Math.ceil(p.health));
  $('hp').textContent = hp;
  $('hp').classList.toggle('low', hp <= 30);
  $('ar').textContent = Math.ceil(p.armor);
  $('wname').textContent = WEAPONS[p.cur].name;
  $('ammo').textContent = p.ammo[p.cur] === Infinity ? '∞' : p.ammo[p.cur];
  const sig = p.cur + '|' + p.has.join() + '|' + p.ammo.join();
  if (sig !== HUD.slotSig) {
    HUD.slotSig = sig;
    $('slots').innerHTML = WEAPONS.map((w, i) => `<div class="${p.has[i] ? 'own' : ''} ${i === p.cur ? 'cur' : ''}"><b>${i + 1} ${w.short}</b>${p.has[i] ? (p.ammo[i] === Infinity ? '∞' : p.ammo[i]) : '—'}</div>`).join('');
  }
  $('specialFill').style.width = p.special + '%';
  $('special').classList.toggle('ready', p.special >= 100);
  $('specialLabel').textContent = p.special >= 100 ? '✦ STARFALL NOVA READY · RIGHT CLICK ✦' : `STARFALL NOVA ${Math.floor(p.special)}%`;
  if (G.mode === 'dm') {
    const sorted = [...G.actors].sort((a, b) => b.frags - a.frags);
    $('scoreLine').textContent = `✦ ${p.frags} / ${FRAG_LIMIT}`;
    $('timeLine').textContent = `Rank ${sorted.indexOf(p) + 1} of ${G.actors.length} · ${fmtTime(Math.max(0, TIME_LIMIT - G.matchTime))}`;
  } else {
    const left = G.actors.filter((a) => !a.eliminated).length;
    $('scoreLine').textContent = `${'♥'.repeat(Math.max(0, p.lives))} · ${left} left`;
    const z = G.zone;
    $('timeLine').textContent = G.matchTime < z.delay ? `Barrier closes in ${Math.ceil(z.delay - G.matchTime)}s` : z.r > z.r1 + 0.1 ? 'Barrier closing!' : 'Final circle!';
  }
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
    $('targetName').innerHTML = h ? `<span style="color:#${new THREE.Color(h.a.color).getHexString()}">${h.a.name}</span>` : '';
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
  } else {
    const p = G.player;
    if (p.alive) {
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
  if (G.state !== 'menu' && G.player && G.player.alive) {
    renderer.clearDepth();
    renderer.render(vmScene, vmCamera);
  }
}

/* ---------------- input ---------------- */
const DEBUG = new URLSearchParams(location.search).has('debug');
if (DEBUG) window.arena = { G, W, settings };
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
  if (G.state !== 'playing' || !G.player || !G.player.alive) return;
  const s = 0.0022 * settings.sens;
  G.player.yaw -= e.movementX * s;
  G.player.pitch = clamp(G.player.pitch - e.movementY * s, -1.55, 1.55);
});
document.addEventListener('mousedown', (e) => {
  if (G.state !== 'playing') return;
  if (e.button === 0) input.fire = true;
  if (e.button === 2) input.special = true;
});
document.addEventListener('mouseup', (e) => { if (e.button === 0) input.fire = false; });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('wheel', (e) => {
  if (G.state !== 'playing' || !G.player.alive) return;
  const p = G.player, dir = e.deltaY > 0 ? 1 : -1;
  for (let k = 1; k <= 5; k++) {
    const i = (p.cur + dir * k + 10) % 5;
    if (p.has[i] && p.ammo[i] > 0) { switchWeapon(p, i); break; }
  }
}, { passive: true });
document.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') e.preventDefault();
  if (G.state !== 'playing') return;
  if (e.code === 'Space') e.preventDefault();
  input.keys[e.code] = true;
  const m = /^Digit([1-5])$/.exec(e.code);
  if (m && G.player.alive) switchWeapon(G.player, +m[1] - 1);
  if (e.code === 'KeyQ' && G.player.alive) switchWeapon(G.player, G.player.prev);
});
document.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; input.fire = false; });

/* ---------------- menu wiring ---------------- */
function syncMenu() {
  document.querySelectorAll('#levelChoices button').forEach((b) => b.classList.toggle('on', +b.dataset.level === settings.level));
  document.querySelectorAll('#modeChoices button').forEach((b) => b.classList.toggle('on', b.dataset.mode === settings.mode));
  document.querySelectorAll('#diffSeg button').forEach((b) => b.classList.toggle('on', b.dataset.diff === settings.diff));
  $('bots').value = settings.bots; $('botsVal').textContent = settings.bots;
  $('sens').value = settings.sens; $('sensVal').textContent = (+settings.sens).toFixed(1);
  $('vol').value = settings.vol; $('volVal').textContent = Math.round(settings.vol * 100);
}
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
syncMenu();
buildWorld(settings.level);
requestAnimationFrame(frame);
