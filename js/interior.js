// Inside the shops. Step through a door and you are in a real room: a keeper behind the counter, shelves of
// wares, a fire or a chandelier, and (in the workplaces) a work station where every word you spell does
// something you can watch: a cake gets its icing, a lantern takes its flame, a book flies to its shelf.
// Only one room exists at a time. It is built when you walk in, far above the town, and thrown away when you leave.
import * as THREE from 'three';
import { canvas, texOf, glowTex, windowTex } from './build.js';
import { every, burst, flash, Lamp } from './fx.js';
import { LOTS } from './places.js';
import { SFX } from './audio.js';
import { makeVRMPerson } from './vrm.js';
import { ART } from './cfg.js';
import { tint } from './look.js';
import { G } from './save.js';
import { ITEMS } from './items.js';
import { MOUNTS, PETS } from './mounts.js';

const O = new THREE.Vector3(0, 600, -340);   // where rooms are built
let E, W, P, CB, saved = null;
export const IN = { room: null };
const GT = glowTex();

// ------------------------------------------------------------------ what each room is like
// kind: shop / job / both (from places.js). wares: what fills the shelves. feat: extra furniture. st: the work station.
const DEF = {
  bakery:   { wares: ['loaf', 'cake', 'bun'], feat: ['oven', 'tables'], st: 'cake', wall: '#f3dcb8', floor: '#8a5a32', pal: ['#f2c27a', '#e89a5a', '#fbe3c0', '#f6a6b8', '#c8743a'] },
  post:     { wares: ['parcel', 'letter'], feat: ['holes', 'perches'], st: 'letter', wall: '#cdd6e6', floor: '#6a4a32', pal: ['#c8a878', '#e8dcc0', '#a87850', '#d8c0a0'] },
  gazette:  { wares: ['paper', 'book'], feat: ['hangpapers'], st: 'press', wall: '#e4e0d4', floor: '#5a4030', pal: ['#e8e4d8', '#d0c8b8', '#3a3a3a'] },
  florist:  { wares: ['pot', 'pot', 'vase'], feat: ['baskets', 'vines'], st: 'bloom', wall: '#e8f0dc', floor: '#7a5a3a', pal: ['#ff8ab0', '#ffd060', '#b08aff', '#ff6a6a', '#8ad8ff', '#ffffff'] },
  guild:    { wares: ['lantern', 'can'], feat: ['ladders', 'fire'], st: 'lamps', wall: '#e8c890', floor: '#5a3a22', pal: ['#3a2a1a', '#8a6a3a', '#c8a050'] },
  library:  { wares: ['book'], feat: ['tallshelves', 'tables', 'floatbooks', 'cats'], st: 'books', wall: '#c8b490', floor: '#4a3020', pal: ['#8a2a2a', '#2a4a7a', '#2a6a3a', '#7a5a1a', '#5a2a6a', '#a8742a'], big: true },
  potions:  { wares: ['bottle', 'jar'], feat: ['cauldron', 'herbs'], st: 'bottles', wall: '#b8d8c4', floor: '#4a3a2a', pal: ['#5aff9a', '#ff5ab0', '#5ac8ff', '#ffd040', '#c07aff'] },
  toys:     { wares: ['block', 'ball', 'bear'], feat: ['train', 'tables'], st: 'toys', wall: '#f4d6b0', floor: '#8a5a32', pal: ['#e84a4a', '#4a8ae8', '#f0c040', '#4ac070', '#c060d0'] },
  sweets:   { wares: ['candyjar', 'box'], feat: ['tables'], wall: '#f8d0dc', floor: '#8a5a4a', pal: ['#ff7ab0', '#ffd0e8', '#a0e8ff', '#fff07a', '#b8ffb0'] },
  tea:      { wares: ['teapot', 'jar'], feat: ['tables', 'fire'], wall: '#dce8cc', floor: '#6a4a2a', pal: ['#f0e8d8', '#6aa88a', '#d8a070', '#c8d8f0'] },
  hearth:   { wares: ['jar', 'loaf'], feat: ['tables', 'fire'], wall: '#ecd4a8', floor: '#5a3a22', pal: ['#c8743a', '#e8c070', '#8a4a2a'] },
  tailor:   { wares: ['bolt', 'box'], feat: ['forms'], wall: '#d8ccf0', floor: '#5a3a4a', pal: ['#8a3a9a', '#3a5aa8', '#c84a6a', '#e8c040', '#3a8a6a', '#e8e0f0'] },
  hatter:   { wares: ['hat', 'box'], feat: ['hatstands'], wall: '#c8e0e8', floor: '#4a3a2a', pal: ['#2a2a3a', '#6a2a8a', '#2a6a7a', '#a83a3a', '#e8d8b0'] },
  gilt:     { wares: ['gem', 'box'], feat: ['cases'], wall: '#f4e8c4', floor: '#4a2a1a', pal: ['#ff4a8a', '#4ad0ff', '#7aff8a', '#ffd040', '#c08aff'] },
  wands:    { wares: ['wandbox'], feat: ['floatbooks'], wall: '#b8acd4', floor: '#3a2a3a', pal: ['#4a3a2a', '#2a2a3a', '#6a4a3a', '#3a2a4a'] },
  books:    { wares: ['book'], feat: ['tallshelves', 'tables', 'cats'], wall: '#dcc8a8', floor: '#4a3020', pal: ['#8a2a2a', '#2a4a7a', '#2a6a3a', '#7a5a1a', '#5a2a6a'] },
  pets:     { wares: ['basket', 'ball'], feat: ['perches', 'cats'], wall: '#e4dcb0', floor: '#6a4a2a', pal: ['#c8a060', '#e85a5a', '#5aa8e8', '#f0d060'] },
  brooms:   { wares: ['broom'], feat: ['carpets'], wall: '#c8dcf0', floor: '#5a3a22', pal: ['#8a5a2a', '#c8a050', '#6a3a1a'] },
  wonder:   { wares: ['orb', 'box', 'gem'], feat: ['floatorbs', 'cases'], wall: '#dcc4f0', floor: '#3a2a4a', pal: ['#c08aff', '#7ad0ff', '#ff8ad0', '#ffd070'] },
  fireworks:{ wares: ['rocket', 'box'], feat: ['tables'], wall: '#f4cfc0', floor: '#5a2a22', pal: ['#ff4a4a', '#ffd040', '#4ab0ff', '#7aff7a', '#ff8ad0'] },
  inn:      { home: true, wares: ['book'], feat: [], wall: '#ecd8bc', floor: '#6a4428', pal: ['#7a4aa8'] },
  nook:     { wares: ['pot', 'lantern', 'vase', 'box', 'basket'], feat: ['fire', 'tables', 'cats'], wall: '#f2dcc4', floor: '#7a5232', pal: ['#c84a5a', '#4a8ae8', '#e8a040', '#4ac070', '#8a4ad8'] },
  rental:   { wares: ['hat', 'ball', 'lantern', 'box', 'orb', 'broom'], feat: ['menagerie', 'keys'], wall: '#cfe8e2', floor: '#6a4a32', pal: ['#e86a5a', '#3aa8b8', '#f0c050', '#8a6ad8', '#5ab87a'] },
  tackle:   { wares: ['can', 'box'], feat: ['nets'], wall: '#c4d4d4', floor: '#5a4a3a', pal: ['#3a6a7a', '#c8a060', '#8a3a2a', '#e8e0c8'] },
};
export const hasRoom = id => !!DEF[id];
export const roomDef = id => DEF[id];

// ------------------------------------------------------------------ textures
const texCache = {};
function planks(col) {
  const k = 'pl' + col; if (texCache[k]) return texCache[k];
  const c = canvas(512, 512), x = c.getContext('2d'), base = new THREE.Color(col);
  for (let r = 0; r < 8; r++) { let px = -((r * 137) % 300);
    while (px < 512) { const len = 180 + ((r * 31 + px) % 140), v = 0.82 + ((r * 7 + px * 3) % 30) / 100, cc = base.clone().multiplyScalar(v);
      x.fillStyle = '#' + cc.getHexString(); x.fillRect(px, r * 64, len, 64);
      x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; for (let g = 0; g < 9; g++) { const gy = r * 64 + 6 + g * 6.5 + Math.sin(px + g) * 2; x.beginPath(); x.moveTo(px, gy); x.bezierCurveTo(px + len * 0.3, gy + 3, px + len * 0.6, gy - 3, px + len, gy + 1); x.stroke(); }
      x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(px, r * 64, 2, 64); x.fillStyle = 'rgba(20,10,0,.5)'; x.beginPath(); x.arc(px + 10, r * 64 + 32, 2.5, 0, 7); x.arc(px + len - 10, r * 64 + 32, 2.5, 0, 7); x.fill();
      px += len; }
    x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, r * 64, 512, 2); }
  return texCache[k] = texOf(c);
}
function wallpaper(col) {
  const k = 'wp' + col; if (texCache[k]) return texCache[k];
  const c = canvas(256, 256), x = c.getContext('2d'), base = new THREE.Color(col);
  x.fillStyle = '#' + base.getHexString(); x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#' + base.clone().multiplyScalar(0.9).getHexString(); for (let i = 0; i < 4; i++) x.fillRect(i * 64 + 26, 0, 12, 256);
  x.strokeStyle = '#' + base.clone().multiplyScalar(0.82).getHexString(); x.lineWidth = 3;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 64 + (j % 2) * 32, cy = j * 64 + 32; x.beginPath();
    x.moveTo(cx, cy - 18); x.bezierCurveTo(cx + 14, cy - 10, cx + 14, cy + 10, cx, cy + 18); x.bezierCurveTo(cx - 14, cy + 10, cx - 14, cy - 10, cx, cy - 18); x.stroke();
    x.beginPath(); x.arc(cx, cy, 3, 0, 7); x.stroke(); }
  return texCache[k] = texOf(c);
}
function nightWin() {
  if (texCache.nw) return texCache.nw;
  const Wd = 128, H = 192, c = canvas(Wd, H), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0a2a'); g.addColorStop(0.7, '#2a2060'); g.addColorStop(1, '#5a3a6a'); x.fillStyle = g; x.fillRect(0, 0, Wd, H);
  for (let i = 0; i < 50; i++) { x.fillStyle = `rgba(255,255,230,${0.3 + Math.random() * 0.7})`; x.fillRect(Math.random() * Wd, Math.random() * H * 0.7, 1.5, 1.5); }
  x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(90, 40, 12, 0, 7); x.fill(); x.fillStyle = '#0a0a2a'; x.beginPath(); x.arc(84, 36, 11, 0, 7); x.fill();
  x.fillStyle = '#140e24'; for (let i = 0; i < 6; i++) { const hx = i * 24 - 6, hh = 20 + (i * 13) % 26; x.fillRect(hx, H - hh, 22, hh); x.beginPath(); x.moveTo(hx - 2, H - hh); x.lineTo(hx + 11, H - hh - 12); x.lineTo(hx + 24, H - hh); x.fill(); }
  x.fillStyle = '#ffc860'; for (let i = 0; i < 9; i++) x.fillRect((i * 37) % Wd + 3, H - 10 - (i * 7) % 18, 3, 4);
  x.strokeStyle = '#2a1a10'; x.lineWidth = 10; x.strokeRect(0, 0, Wd, H); x.lineWidth = 5; x.beginPath(); x.moveTo(Wd / 2, 0); x.lineTo(Wd / 2, H); x.moveTo(0, H * 0.45); x.lineTo(Wd, H * 0.45); x.stroke();
  return texCache.nw = texOf(c);
}
function rugTex(a, b) {
  const c = canvas(256, 384), x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 256, 384);
  x.strokeStyle = b; x.lineWidth = 10; x.strokeRect(14, 14, 228, 356); x.lineWidth = 3; x.strokeRect(30, 30, 196, 324);
  x.fillStyle = b; for (let i = 0; i < 5; i++) { const cy = 70 + i * 61; x.beginPath(); x.moveTo(128, cy - 24); x.lineTo(160, cy); x.lineTo(128, cy + 24); x.lineTo(96, cy); x.closePath(); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 5; i++) { const cy = 70 + i * 61; x.beginPath(); x.arc(128, cy, 7, 0, 7); x.fill(); }
  const t = texOf(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// a word on a little card, label, spine or cake top
export function wordTex(word, o = {}) {
  const Wd = o.w || 512, H = o.h || 128, c = canvas(Wd, H), x = c.getContext('2d');
  if (o.bg) { x.fillStyle = o.bg; if (o.round) { x.beginPath(); x.roundRect(4, 4, Wd - 8, H - 8, o.round); x.fill(); } else x.fillRect(0, 0, Wd, H); }
  if (o.border) { x.strokeStyle = o.border; x.lineWidth = 6; x.strokeRect(8, 8, Wd - 16, H - 16); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = o.size || H * 0.62;
  const font = s => `${o.weight || 700} ${s}px ${o.font || 'Cinzel, Georgia, serif'}`; x.font = font(fs);
  while (x.measureText(word).width > Wd * 0.9 && fs > 10) { fs -= 2; x.font = font(fs); }
  if (o.glow) { x.shadowColor = o.glow; x.shadowBlur = 16; }
  if (o.stroke) { x.lineWidth = fs * 0.12; x.strokeStyle = o.stroke; x.strokeText(word, Wd / 2, H / 2 + (o.dy || 0)); }
  x.fillStyle = o.color || '#2a1a10'; x.fillText(word, Wd / 2, H / 2 + (o.dy || 0));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function newsTex(word) {
  const c = canvas(384, 512), x = c.getContext('2d'); x.fillStyle = '#f2ecd8'; x.fillRect(0, 0, 384, 512);
  x.fillStyle = '#1a1410'; x.textAlign = 'center'; x.font = '700 30px "Cinzel Decorative", Cinzel, Georgia, serif'; x.fillText('The Spell Town Gazette', 192, 46);
  x.fillRect(20, 60, 344, 3); x.fillRect(20, 66, 344, 1); x.font = 'italic 14px Georgia'; x.fillText('Printed by lantern-light, every night', 192, 84);
  let fs = 72; x.font = `900 ${fs}px Georgia, serif`; const W2 = word.toUpperCase(); while (x.measureText(W2).width > 340 && fs > 20) { fs -= 2; x.font = `900 ${fs}px Georgia, serif`; } x.fillText(W2, 192, 160);
  x.fillStyle = '#8a7a60'; x.fillRect(24, 196, 160, 120); x.fillStyle = '#4a4a4a'; for (let i = 0; i < 18; i++) { const cx = i < 9 ? 200 : 24, cy = 200 + (i % 9) * 13 + (i < 9 ? 0 : 130); x.fillRect(cx, cy, 160 - (i % 4) * 14, 4); }
  for (let i = 0; i < 12; i++) x.fillRect(200, 330 + i * 13, 160 - (i % 3) * 20, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------ little builders
const mats = {};
const M = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75 }, o))); };
const GLOW = (c, op = 0.9) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op });
function add(p, geo, mat, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = false; m.receiveShadow = true; p.add(m); return m; }
const bx = (p, w, h, d, mat, x, y, z, ry = 0) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry);
const cy = (p, r1, r2, h, mat, x, y, z, s = 16) => add(p, new THREE.CylinderGeometry(r1, r2, h, s), mat, x, y, z);
const sp = (p, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = add(p, new THREE.SphereGeometry(r, 16, 12), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
// a cat, curled up asleep: nose tucked under the tail, breathing slowly
function sleepyCat(p, R, x, y, z, ry = 0, coat = '#d8843a', s = 1) {
  const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; c.scale.setScalar(s); p.add(c); const fur = M(coat, { roughness: 0.95 }), pale = M('#f4e8d8', { roughness: 0.95 }), ink = M('#2a1a14');
  const body = sp(c, 0.2, fur, 0, 0.1, 0, 1.15, 0.6, 1.0); sp(c, 0.12, pale, 0.08, 0.06, 0.1, 1, 0.5, 0.9);
  const head = new THREE.Group(); head.position.set(0.17, 0.11, 0.08); c.add(head); sp(head, 0.1, fur, 0, 0, 0, 1, 0.85, 1); sp(head, 0.045, pale, 0.07, -0.025, 0.03, 1, 0.8, 1);
  for (const k of [-1, 1]) { const e = add(head, new THREE.ConeGeometry(0.035, 0.07, 4), fur, 0.0, 0.08, k * 0.05, 0, 0, k * -0.3); e.rotation.x = k * 0.35;
    const lid = add(head, new THREE.TorusGeometry(0.018, 0.004, 4, 8, Math.PI), ink, 0.085, 0.015, k * 0.035, Math.PI / 2, 0, Math.PI); lid.scale.set(1, 1, 1); }
  const tail = add(c, new THREE.TorusGeometry(0.2, 0.035, 6, 18, Math.PI * 1.15), fur, 0, 0.05, 0, 0, Math.PI / 2, 0); tail.rotation.set(Math.PI / 2, 0, -0.4);
  const ph = Math.random() * 6; R.tickers.push((dt, t) => { const b = Math.sin(t * 1.6 + ph) * 0.04; body.scale.set(1.15, 0.6 + b * 0.6, 1.0 + b * 0.3); head.position.y = 0.11 + b * 0.04; });
  return c;
}
function halo(p, col, s, x, y, z, op = 0.7) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); h.scale.setScalar(s); h.position.set(x, y, z); p.add(h); return h; }
function plane(p, w, h, map, x, y, z, ry = 0, rx = 0, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial(Object.assign({ map, transparent: true, roughness: 0.8, side: THREE.DoubleSide }, o))); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); p.add(m); return m; }
const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const back = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
// run f(k) for dur seconds (k: 0..1). Resolves at the end.
function tw(dur, f) { return new Promise(res => { let t = 0; every(dt => { t += dt; const k = Math.min(1, t / dur); f(k); if (k >= 1) { res(); return false; } }); }); }
const sleep = s => tw(s, () => {});

// one item for a shelf, in a colour from the room's palette
function ware(p, kind, col, x, y, z) {
  const m = M(col), g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
  switch (kind) {
    case 'loaf': sp(g, 0.11, M(col, { roughness: 0.6 }), 0, 0.07, 0, 1.4, 0.7, 0.9); break;
    case 'bun': sp(g, 0.07, M(col), -0.05, 0.05, 0, 1, 0.7, 1); sp(g, 0.07, M(col), 0.08, 0.05, 0.02, 1, 0.7, 1); break;
    case 'cake': cy(g, 0.12, 0.12, 0.12, M('#f6e6d0'), 0, 0.06, 0); cy(g, 0.125, 0.125, 0.03, M(col), 0, 0.13, 0); sp(g, 0.025, M('#d02a3a', { emissive: '#600', emissiveIntensity: 0.3 }), 0, 0.16, 0); break;
    case 'parcel': bx(g, 0.22, 0.14, 0.16, m, 0, 0.07, 0); bx(g, 0.23, 0.145, 0.02, M('#8a2a2a'), 0, 0.07, 0); break;
    case 'letter': for (let i = 0; i < 4; i++) bx(g, 0.2, 0.012, 0.13, M('#f0e8d4'), (i % 2) * 0.01, 0.006 + i * 0.013, 0, i * 0.2); break;
    case 'paper': for (let i = 0; i < 8; i++) bx(g, 0.26, 0.012, 0.2, M(i % 3 ? '#ece6d4' : '#e0d8c4'), 0, 0.006 + i * 0.013, 0, i * 0.05); break;
    case 'book': { const n = 5; for (let i = 0; i < n; i++) { const h = 0.18 + ((i * 37) % 7) / 100; bx(g, 0.045, h, 0.16, M(pk(DEF_PAL, i + x * 10)), -0.1 + i * 0.05, h / 2, 0); } break; }
    case 'pot': { cy(g, 0.08, 0.06, 0.12, M('#b8643a'), 0, 0.06, 0); for (let i = 0; i < 5; i++) sp(g, 0.045, M(col, { emissive: col, emissiveIntensity: 0.12 }), Math.cos(i * 1.3) * 0.05, 0.16 + (i % 2) * 0.03, Math.sin(i * 1.3) * 0.05); sp(g, 0.07, M('#3a7a3a'), 0, 0.13, 0, 1, 0.5, 1); break; }
    case 'vase': cy(g, 0.04, 0.06, 0.2, M('#8ab8d8', { roughness: 0.2 }), 0, 0.1, 0); for (let i = 0; i < 3; i++) { cy(g, 0.005, 0.005, 0.2, M('#3a7a3a'), (i - 1) * 0.03, 0.27, 0); sp(g, 0.035, M(col), (i - 1) * 0.04, 0.38, 0); } break;
    case 'lantern': bx(g, 0.12, 0.18, 0.12, M('#2a2018', { metalness: 0.6 }), 0, 0.09, 0); bx(g, 0.09, 0.13, 0.09, M('#f0d8a0', { emissive: '#ffb050', emissiveIntensity: 0.25 }), 0, 0.09, 0); add(g, new THREE.ConeGeometry(0.09, 0.07, 4), M('#2a2018'), 0, 0.21, 0, Math.PI / 4); break;
    case 'can': cy(g, 0.06, 0.06, 0.14, M(col, { metalness: 0.5, roughness: 0.4 }), 0, 0.07, 0); cy(g, 0.012, 0.012, 0.06, M('#2a2a2a'), 0.03, 0.16, 0); break;
    case 'bottle': cy(g, 0.045, 0.05, 0.14, M(col, { roughness: 0.15, emissive: col, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }), 0, 0.07, 0); cy(g, 0.016, 0.02, 0.06, M(col, { roughness: 0.15, transparent: true, opacity: 0.8 }), 0, 0.17, 0); cy(g, 0.018, 0.018, 0.025, M('#8a6a4a'), 0, 0.21, 0); break;
    case 'jar': cy(g, 0.065, 0.065, 0.15, M('#d8ecf0', { roughness: 0.1, transparent: true, opacity: 0.45 }), 0, 0.075, 0); cy(g, 0.055, 0.055, 0.1, M(col), 0, 0.055, 0); cy(g, 0.07, 0.07, 0.025, M('#6a4a2a'), 0, 0.16, 0); break;
    case 'candyjar': sp(g, 0.1, M('#e8f4ff', { roughness: 0.05, transparent: true, opacity: 0.35 }), 0, 0.11, 0); for (let i = 0; i < 9; i++) sp(g, 0.026, M(DEF_PAL2[i % 5], { emissive: DEF_PAL2[i % 5], emissiveIntensity: 0.15 }), Math.cos(i * 2.1) * 0.05, 0.05 + (i % 3) * 0.03, Math.sin(i * 2.1) * 0.05); cy(g, 0.05, 0.05, 0.03, M('#ff7ab0'), 0, 0.22, 0); break;
    case 'block': bx(g, 0.1, 0.1, 0.1, m, -0.06, 0.05, 0, 0.3); bx(g, 0.1, 0.1, 0.1, M(pk(DEF_PAL2, x * 10)), 0.06, 0.05, 0.02, -0.2); bx(g, 0.1, 0.1, 0.1, M(pk(DEF_PAL2, x * 10 + 2)), 0, 0.15, 0.01, 0.6); break;
    case 'ball': sp(g, 0.08, M(col, { roughness: 0.4 }), 0, 0.08, 0); break;
    case 'bear': { const b = M(col === '#4a8ae8' ? '#c8884a' : '#b8783a'); sp(g, 0.07, b, 0, 0.08, 0, 1, 1.1, 0.9); sp(g, 0.05, b, 0, 0.19, 0); sp(g, 0.018, b, -0.04, 0.23, 0); sp(g, 0.018, b, 0.04, 0.23, 0); sp(g, 0.02, M('#e8c8a0'), 0, 0.18, 0.04); break; }
    case 'teapot': sp(g, 0.08, M(col, { roughness: 0.3 }), 0, 0.08, 0, 1, 0.85, 1); add(g, new THREE.ConeGeometry(0.02, 0.1, 8), M(col), 0.1, 0.1, 0, 0, 0, -1.0); add(g, new THREE.TorusGeometry(0.04, 0.012, 6, 12), M(col), -0.09, 0.09, 0); sp(g, 0.02, M(col), 0, 0.16, 0); break;
    case 'bolt': cy(g, 0.07, 0.07, 0.36, m, 0, 0.07, 0).rotation.z = Math.PI / 2; break;
    case 'hat': cy(g, 0.13, 0.13, 0.01, M(col), 0, 0.01, 0, 20); cy(g, 0.075, 0.08, 0.15, M(col), 0, 0.09, 0); cy(g, 0.082, 0.082, 0.03, M('#c8a050'), 0, 0.04, 0); break;
    case 'gem': add(g, new THREE.OctahedronGeometry(0.06), M(col, { roughness: 0.05, metalness: 0.3, emissive: col, emissiveIntensity: 0.5 }), 0, 0.08, 0); break;
    case 'wandbox': for (let i = 0; i < 4; i++) bx(g, 0.34, 0.05, 0.07, M(['#4a3a2a', '#2a2a3a', '#5a3a2a', '#3a2a4a'][i]), 0, 0.025 + i * 0.052, (i % 2) * 0.01, (i % 3 - 1) * 0.06); break;
    case 'basket': cy(g, 0.11, 0.08, 0.1, M('#b88a4a'), 0, 0.05, 0); sp(g, 0.08, M('#f0e0c0'), 0, 0.1, 0, 1, 0.5, 1); break;
    case 'broom': { const s = cy(g, 0.012, 0.012, 0.7, M('#8a5a2a'), 0, 0.35, 0); add(g, new THREE.ConeGeometry(0.07, 0.25, 10), M('#c8a050'), 0, 0.1, 0, 0, Math.PI); s; break; }
    case 'orb': sp(g, 0.07, M(col, { roughness: 0.05, emissive: col, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }), 0, 0.1, 0); cy(g, 0.05, 0.06, 0.03, M('#3a2a1a'), 0, 0.015, 0); break;
    case 'rocket': for (let i = 0; i < 3; i++) { cy(g, 0.025, 0.025, 0.2, M(pk(DEF_PAL2, i + x * 10)), -0.06 + i * 0.06, 0.1, 0); add(g, new THREE.ConeGeometry(0.03, 0.06, 8), M('#e8e0d0'), -0.06 + i * 0.06, 0.23, 0); } break;
    default: bx(g, 0.16, 0.12, 0.12, m, 0, 0.06, 0);
  }
  return g;
}
const pk = (a, i) => a[(((i | 0) % a.length) + a.length) % a.length];
const DEF_PAL = ['#8a2a2a', '#2a4a7a', '#2a6a3a', '#7a5a1a', '#5a2a6a', '#a8742a'], DEF_PAL2 = ['#e84a4a', '#4a8ae8', '#f0c040', '#4ac070', '#c060d0'];

// ------------------------------------------------------------------ building a room
function build(id) {
  const L = LOTS.find(l => l.id === id), D = DEF[id], big = !!D.big;
  const w = big ? 16 : 12, d = big ? 18 : 14, h = big ? 6.5 : 4.6;
  const g = new THREE.Group(); g.position.copy(O);
  const R = { id, def: D, lot: L, w, d, h, g, solids: [], lanterns: [], tickers: [], lamps: [], spots: [] };
  const solid = (x, z, hw, hd) => R.solids.push({ x, z, hw, hd });
  const trim = M(L.roof), wood = M('#5a3a22'), dark = M('#2a1a10');
  // floor, walls, ceiling
  const ft = planks(D.floor); ft.repeat.set(w / 4, d / 4);
  add(g, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.55 }), 0, 0, 0, 0, -Math.PI / 2);
  const wp = wallpaper(D.wall); wp.repeat.set(w / 2.5, h / 2.5);
  const wallM = new THREE.MeshStandardMaterial({ map: wp, roughness: 0.9 }), wp2 = wp.clone(); wp2.repeat.set(d / 2.5, h / 2.5); wp2.needsUpdate = true;
  const wallM2 = new THREE.MeshStandardMaterial({ map: wp2, roughness: 0.9 });
  add(g, new THREE.PlaneGeometry(w, h), wallM, 0, h / 2, -d / 2);
  add(g, new THREE.PlaneGeometry(w, h), wallM, 0, h / 2, d / 2, Math.PI);
  add(g, new THREE.PlaneGeometry(d, h), wallM2, -w / 2, h / 2, 0, Math.PI / 2);
  add(g, new THREE.PlaneGeometry(d, h), wallM2, w / 2, h / 2, 0, -Math.PI / 2);
  add(g, new THREE.PlaneGeometry(w, d), M('#3a2a20'), 0, h, 0, 0, Math.PI / 2);
  // wainscot, skirting, crown moulding
  for (const [x, z, ry, len] of [[0, -d / 2 + 0.03, 0, w], [0, d / 2 - 0.03, Math.PI, w], [-w / 2 + 0.03, 0, Math.PI / 2, d], [w / 2 - 0.03, 0, -Math.PI / 2, d]]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
    bx(s, len, 1.0, 0.05, M('#6a4428'), 0, 0.5, 0); bx(s, len, 0.08, 0.09, dark, 0, 1.02, 0.02); bx(s, len, 0.14, 0.08, dark, 0, 0.07, 0.02); bx(s, len, 0.16, 0.12, trim, 0, h - 0.08, 0.02);
    for (let k = -len / 2 + 0.7; k < len / 2 - 0.4; k += 1.4) bx(s, 1.1, 0.6, 0.02, M('#7a5232'), k, 0.5, 0.03);
  }
  // ceiling beams
  for (let k = -d / 2 + 1.6; k < d / 2; k += 2.4) bx(g, w, 0.28, 0.24, M('#3a2414'), 0, h - 0.14, k);
  // windows: night outside
  const nw = nightWin(), winM = new THREE.MeshBasicMaterial({ map: nw });
  for (const s of [-1, 1]) for (const z of big ? [-4.5, 4.5] : [-3.2, 3.2]) {
    const wg = new THREE.Group(); wg.position.set(s * (w / 2 - 0.02), 2.2, z); wg.rotation.y = -s * Math.PI / 2; g.add(wg);
    add(wg, new THREE.PlaneGeometry(1.1, 1.6), winM, 0, 0, 0.01); bx(wg, 1.35, 0.12, 0.18, wood, 0, -0.85, 0.06); bx(wg, 1.35, 0.1, 0.1, wood, 0, 0.83, 0.03);
    for (const sx of [-0.6, 0.6]) bx(wg, 0.1, 1.75, 0.1, wood, sx, 0, 0.03);
    const cur = M(L.roof, { roughness: 1 }); for (const sx of [-0.72, 0.72]) bx(wg, 0.26, 2.0, 0.06, cur, sx, 0.0, 0.12);
    halo(wg, '#6a7aff', 1.6, 0, 0, 0.2, 0.12);
  }
  // the door you came in by
  const dg = new THREE.Group(); dg.position.set(0, 0, d / 2 - 0.03); dg.rotation.y = Math.PI; g.add(dg);
  bx(dg, 1.5, 2.4, 0.08, M('#4a2a1a'), 0, 1.2, 0.02); bx(dg, 1.8, 0.2, 0.14, dark, 0, 2.5, 0.03); for (const sx of [-0.8, 0.8]) bx(dg, 0.16, 2.5, 0.14, dark, sx, 1.25, 0.03);
  sp(dg, 0.05, M('#c8a050', { metalness: 0.8, roughness: 0.3 }), 0.55, 1.15, 0.1);
  plane(dg, 1.4, 0.35, wordTex('Way Out', { color: '#ffe8b0', glow: '#ffb050', font: '"EB Garamond", Georgia, serif', weight: 600 }), 0, 2.85, 0.06);
  R.door = new THREE.Vector3(0, 0, d / 2 - 1.2);
  if (D.home) return homeRoom(R);
  // rug
  plane(g, 3.2, 4.6, rugTex(L.roof, '#e8c880'), 0, 0.012, 1.2, 0, -Math.PI / 2, { transparent: false });
  // the counter, the keeper's spot and the wall of wares behind it
  const cz = -d / 2 + 2.6;
  const ct = new THREE.Group(); ct.position.set(0, 0, cz); g.add(ct);
  bx(ct, 4.4, 1.0, 0.8, M('#6a4024'), 0, 0.5, 0); bx(ct, 4.6, 0.08, 0.95, M('#3a2414'), 0, 1.04, 0);
  for (let k = -2; k <= 2; k++) bx(ct, 0.7, 0.6, 0.02, M('#7a5032'), k * 0.86, 0.5, 0.41);
  // a bell and a little sign on the counter
  cy(ct, 0.06, 0.08, 0.02, M('#2a2018'), 1.6, 1.09, 0.1); sp(ct, 0.06, M('#d8b050', { metalness: 0.9, roughness: 0.25 }), 1.6, 1.12, 0.1, 1, 0.8, 1);
  plane(ct, 1.6, 0.4, wordTex(L.name, { color: '#ffe8b0', bg: L.roof, round: 18, font: '"EB Garamond", Georgia, serif', size: 54 }), -1.2, 1.32, 0.15, 0, -0.25);
  solid(0, cz, 2.3, 0.45);
  R.keeper = new THREE.Vector3(0.0, 0, cz - 1.05);
  R.counter = new THREE.Vector3(0, 0, cz + 0.9);
  // shelves on the back wall, full
  const pal = D.pal;
  for (const sx of [-1, 1]) { const sg = new THREE.Group(); sg.position.set(sx * (big ? 4.2 : 3.2), 0, -d / 2 + 0.3); g.add(sg);
    bx(sg, 2.6, 3.2, 0.06, M('#3a2414'), 0, 1.6, -0.2); for (const ex of [-1.3, 1.3]) bx(sg, 0.08, 3.2, 0.5, M('#4a2c18'), ex, 1.6, 0);
    for (let s = 0; s < 4; s++) { const y = 0.5 + s * 0.78; bx(sg, 2.6, 0.06, 0.5, M('#5a3820'), 0, y, 0);
      for (let k = 0; k < 6; k++) ware(sg, D.wares[(k + s) % D.wares.length], pal[(k * 3 + s) % pal.length], -1.05 + k * 0.42, y + 0.03, 0.02); } }
  solid(0, -d / 2 + 0.3, w / 2, 0.4);
  // a centre-piece sign above the shelves
  plane(g, 3.2, 0.8, wordTex((L.icon || '') + ' ' + L.name, { color: '#ffe6a8', glow: '#ffb050', font: '"Cinzel Decorative", Cinzel, Georgia, serif', size: 52 }), 0, h - 0.75, -d / 2 + 0.06);
  // chandeliers (they borrow the town's lantern lights)
  for (const z of big ? [-4, 3] : [-2.6, 2.4]) chandelier(R, 0, h, z);
  // side features
  for (const f of D.feat || []) FEAT[f] && FEAT[f](R);
  R.seats = R.seats || [];
  // places a shopper might stand: in front of the right-hand features, and the left display (in shops without a station)
  R.browse = [];
  for (const z of [-2.0, 0.6, 3.0]) R.browse.push({ x: w / 2 - 3.2, z, ry: Math.PI / 2 });
  if (!(D.st && (L.kind === 'job' || L.kind === 'both'))) for (const z of [-1.6, 0.4, 2.2]) R.browse.push({ x: -w / 2 + 2.15, z, ry: -Math.PI / 2 });
  else R.browse.push({ x: -1.4, z: -2.6, ry: Math.PI });   // waiting at the counter
  // the work station, if this is a workplace
  if (D.st && (L.kind === 'job' || L.kind === 'both')) R.rig = STATIONS[D.st](R);
  else { // no work here: a long display table of wares along the left wall, and a potted fern
    const x = -w / 2 + 1.1, len = big ? 8 : 6; bx(g, 1.1, 0.08, len, M('#6a4428'), x, 0.86, 0.2); bx(g, 1.0, 0.8, len - 0.2, M('#4a2c18'), x, 0.42, 0.2);
    for (let i = 0; i < len / 0.5 - 1; i++) ware(g, D.wares[i % D.wares.length], D.pal[(i * 2) % D.pal.length], x + (i % 2 ? 0.22 : -0.22), 0.9, 0.2 - len / 2 + 0.5 + i * 0.5);
    R.solids.push({ x, z: 0.2, hw: 0.6, hd: len / 2 });
    for (const z of [-d / 2 + 1.2, d / 2 - 1.4]) { cy(g, 0.28, 0.22, 0.5, M('#9a5a3a'), x, 0.25, z, 14); for (let k = 0; k < 9; k++) { const f = sp(g, 0.09, M('#3a7a3a'), x + Math.cos(k * 0.7) * 0.18, 0.75 + (k % 3) * 0.12, z + Math.sin(k * 0.7) * 0.18, 0.6, 2.2, 0.6); f.rotation.z = Math.cos(k * 0.7) * 0.5; f.rotation.x = Math.sin(k * 0.7) * 0.5; } } }
  return R;
}
// ------------------------------------------------------------------ your room at the Inkpot Inn
// The bed, the fire and the mirror are always here. Everything you buy for your room has its own place, and appears
// there the next time you walk in (unless you put it away from your bag).
const roomHas = id => (G.inv[id] || 0) > 0 && !((G.room || {}).away || []).includes(id);
function homeRoom(R) {
  const { g, w, d, h } = R, wood = M('#6a4428'), dark = M('#3a2414'), solid = (x, z, hw, hd) => R.solids.push({ x, z, hw, hd });
  const quilt = (G.room && G.room.quilt) || '#7a4aa8';
  R.acts = [];
  // the fireplace, in the middle of the back wall
  const fz = -d / 2 + 0.35, st = M('#9a8a84');
  bx(g, 2.8, 2.5, 0.7, st, 0, 1.25, fz); bx(g, 1.3, 1.05, 0.3, M('#140c08'), 0, 0.6, fz + 0.22); bx(g, 3.2, 0.16, 0.95, dark, 0, 1.55, fz + 0.08);
  bx(g, 3.0, 0.1, 0.5, st, 0, 0.05, fz + 0.6);
  for (let i = 0; i < 3; i++) cy(g, 0.07, 0.07, 0.9, M('#5a3a1a'), -0.15 + (i % 2) * 0.1, 0.2 + (i > 1 ? 0.12 : 0), fz + 0.25 + i * 0.06).rotation.z = Math.PI / 2;
  const fl = []; for (let i = 0; i < 5; i++) fl.push(halo(g, i % 2 ? '#ff8a2a' : '#ffd060', 0.5, -0.4 + i * 0.2, 0.45, fz + 0.3, 0.9));
  R.tickers.push((dt, t) => fl.forEach((f, i) => { f.scale.set(0.35 + Math.sin(t * 9 + i) * 0.08, 0.55 + Math.sin(t * 11 + i * 2) * 0.16, 1); f.position.y = 0.45 + Math.sin(t * 7 + i) * 0.05; }));
  halo(g, '#ff9a40', 2.8, 0, 0.7, fz + 0.8, 0.28); R.lanterns.push(new THREE.Vector3(O.x, O.y + 0.9, O.z + fz + 1.2));
  // on the mantel: two candlesticks and a little framed word
  for (const sx of [-1.2, 1.2]) { cy(g, 0.05, 0.07, 0.3, M('#c8a050', { metalness: 0.8, roughness: 0.3 }), sx, 1.78, fz + 0.1, 10); cy(g, 0.03, 0.03, 0.16, M('#f4ecd8'), sx, 2.0, fz + 0.1, 8); const c = halo(g, '#ffc070', 0.22, sx, 2.13, fz + 0.1, 0.9); R.tickers.push((dt, t) => c.scale.setScalar(0.2 + Math.sin(t * 12 + sx) * 0.03)); }
  plane(g, 1.2, 0.5, wordTex(G.name || 'Home', { color: '#ffe8b0', bg: '#4a2a5a', round: 14, font: '"EB Garamond", Georgia, serif', size: 60 }), 0, 1.92, fz + 0.36, 0, -0.12);
  solid(0, fz, 1.5, 0.5);
  R.acts.push({ x: 0, z: fz + 1.5, r: 1.6, label: 'Rest by the fire', icon: '🔥', act: 'rest' });
  // the bed, in the back left corner, headboard to the wall
  const bxp = -w / 2 + 1.35, bzp = -d / 2 + 1.55;
  const bed = new THREE.Group(); bed.position.set(bxp, 0, bzp); g.add(bed);
  bx(bed, 2.0, 1.4, 0.14, wood, 0, 0.7, -1.25); bx(bed, 2.0, 0.6, 0.12, wood, 0, 0.3, 1.25);
  for (const sx of [-0.95, 0.95]) for (const sz of [-1.25, 1.25]) cy(bed, 0.07, 0.07, sz < 0 ? 1.55 : 0.75, wood, sx, sz < 0 ? 0.78 : 0.38, sz, 8);
  bx(bed, 1.9, 0.28, 2.4, M('#f4ecdc'), 0, 0.42, 0); bx(bed, 1.96, 0.12, 1.7, M(quilt, { roughness: 1 }), 0, 0.6, 0.35);
  for (const sx of [-0.45, 0.45]) sp(bed, 0.32, M('#fbf6ec', { roughness: 1 }), sx, 0.66, -0.9, 1.1, 0.35, 0.7);
  for (let k = 0; k < 5; k++) bx(bed, 1.97, 0.125, 0.06, M('#ffd977', { roughness: 1 }), 0, 0.6, -0.35 + k * 0.35);
  solid(bxp, bzp, 1.05, 1.35);
  // the mirror, back wall to the right of the fire
  const mx = w / 2 - 2.2, mg = new THREE.Group(); mg.position.set(mx, 1.75, -d / 2 + 0.06); g.add(mg);
  const fr = add(mg, new THREE.TorusGeometry(0.62, 0.07, 8, 32), M('#c8a050', { metalness: 0.8, roughness: 0.3 }), 0, 0, 0.02); fr.scale.set(0.8, 1.2, 1);
  const gl = add(mg, new THREE.CircleGeometry(0.6, 32), new THREE.MeshStandardMaterial({ color: '#b8c8e0', metalness: 0.9, roughness: 0.08, emissive: '#2a3a5a', emissiveIntensity: 0.3 }), 0, 0, 0); gl.scale.set(0.8, 1.2, 1);
  const shine = halo(mg, '#c8d8ff', 0.9, -0.18, 0.3, 0.05, 0.35); R.tickers.push((dt, t) => { shine.material.opacity = 0.25 + Math.sin(t * 0.8) * 0.1; });
  bx(g, 1.3, 0.9, 0.5, wood, mx, 0.45, -d / 2 + 0.3); bx(g, 1.4, 0.06, 0.56, dark, mx, 0.92, -d / 2 + 0.3); solid(mx, -d / 2 + 0.3, 0.7, 0.3);
  R.acts.push({ x: mx, z: -d / 2 + 1.4, r: 1.3, label: 'Look in the mirror', icon: '🪞', act: 'mirror' });
  // the trophy shelf, on the right wall: a little gold cup for every five quests finished
  const done = Object.keys(G.quests || {}).filter(id => G.quests[id].done).length, tx = w / 2 - 0.2;
  bx(g, 0.3, 0.06, 2.6, dark, tx, 1.7, 0.3); bx(g, 0.3, 0.06, 2.6, dark, tx, 2.3, 0.3);
  const cups = Math.min(10, Math.ceil(done / 5)), gold = M('#ffd060', { metalness: 0.85, roughness: 0.25 });
  for (let i = 0; i < cups; i++) { const y = i < 5 ? 1.73 : 2.33, z = -0.7 + (i % 5) * 0.5; cy(g, 0.04, 0.06, 0.05, gold, tx, y + 0.03, z, 10); cy(g, 0.02, 0.02, 0.1, gold, tx, y + 0.1, z, 6); cy(g, 0.09, 0.04, 0.14, gold, tx, y + 0.22, z, 12); }
  if (!cups) plane(g, 2.2, 0.32, wordTex('room for trophies', { color: '#e8d4a8', font: '"EB Garamond", Georgia, serif', size: 44 }), tx - 0.12, 2.0, 0.3, -Math.PI / 2);
  R.acts.push({ x: w / 2 - 1.5, z: 0.3, r: 1.2, label: 'Your trophy shelf', icon: '🏆', act: 'mirror' });
  // a rug, unless you bought the round rainbow one
  if (!roomHas('d_rug')) plane(g, 3.2, 4.2, rugTex('#4a2a5a', '#e8c880'), 0, 0.012, 1.0, 0, -Math.PI / 2, { transparent: false });
  // lights
  chandelier(R, 0, h, 1.8);
  // everything you have bought for it
  for (const id in DECOR) if (roomHas(id)) { try { DECOR[id](R); } catch (e) { console.warn(id, e); } }
  R.browse = []; R.seats = [];
  return R;
}
const DECOR = {
  d_armchair(R) { const g = new THREE.Group(); g.position.set(1.9, 0, -R.d / 2 + 2.6); g.rotation.y = -2.5; R.g.add(g); const v = M('#9a2a3a', { roughness: 1 });
    bx(g, 1.0, 0.35, 0.9, v, 0, 0.35, 0); bx(g, 1.0, 0.85, 0.22, v, 0, 0.75, -0.4); for (const s of [-1, 1]) bx(g, 0.2, 0.55, 0.9, v, s * 0.5, 0.5, 0); bx(g, 0.78, 0.12, 0.66, M('#c84a5a', { roughness: 1 }), 0, 0.58, 0.08);
    for (const s of [-1, 1]) for (const t of [-1, 1]) cy(g, 0.04, 0.03, 0.18, M('#3a2414'), s * 0.42, 0.09, t * 0.36, 6);
    R.solids.push({ x: 1.9, z: -R.d / 2 + 2.6, hw: 0.6, hd: 0.6 }); },
  d_cushions(R) { const cols = ['#e8a040', '#4a8ae8', '#e84a8a']; cols.forEach((c, i) => { const m = sp(R.g, 0.38, M(c, { roughness: 1 }), -1.5 + i * 0.5, 0.12, -R.d / 2 + 2.3 + (i % 2) * 0.5, 1, 0.35, 1); m.rotation.y = i; }); },
  d_bookcase(R) { const x = -R.w / 2 + 0.3, sg = new THREE.Group(); sg.position.set(x, 0, -0.3); sg.rotation.y = Math.PI / 2; R.g.add(sg);
    bx(sg, 2.2, 2.6, 0.06, M('#3a2414'), 0, 1.3, -0.2); for (const ex of [-1.1, 1.1]) bx(sg, 0.08, 2.6, 0.5, M('#4a2c18'), ex, 1.3, 0);
    books(sg, 4, 2.0, ['#8a2a2a', '#2a4a7a', '#2a6a3a', '#7a5a1a', '#5a2a6a']);
    R.solids.push({ x: x + 0.05, z: -0.3, hw: 0.3, hd: 1.15 }); },
  d_lamp(R) { const x = -R.w / 2 + 2.75, z = -R.d / 2 + 0.6; cy(R.g, 0.05, 0.09, 0.9, M('#e8e0d0'), x, 0.45, z, 10);
    const cap = add(R.g, new THREE.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#e84a5a', { emissive: '#ff6a5a', emissiveIntensity: 0.5 }), x, 0.88, z); cap.scale.y = 0.75;
    for (let k = 0; k < 6; k++) sp(R.g, 0.045, M('#fff4e0', { emissive: '#ffffff', emissiveIntensity: 0.3 }), x + Math.cos(k) * 0.22, 1.02 + (k % 2) * 0.05, z + Math.sin(k) * 0.22);
    halo(R.g, '#ffb090', 1.6, x, 0.8, z, 0.4); R.solids.push({ x, z, hw: 0.2, hd: 0.2 }); },
  d_plant(R) { const x = R.w / 2 - 0.6, z = -R.d / 2 + 0.7; cy(R.g, 0.3, 0.22, 0.55, M('#b85a3a'), x, 0.27, z, 14);
    for (let k = 0; k < 14; k++) { const a = k * 0.9, f = sp(R.g, 0.1, M(k % 3 ? '#3a8a3a' : '#4aa04a'), x + Math.cos(a) * 0.22, 0.85 + (k % 4) * 0.12, z + Math.sin(a) * 0.22, 0.55, 2.6, 0.55); f.rotation.z = Math.cos(a) * 0.6; f.rotation.x = Math.sin(a) * 0.6; }
    R.solids.push({ x, z, hw: 0.32, hd: 0.32 }); },
  d_fishbowl(R) { const x = -R.w / 2 + 0.7, z = 2.0; cy(R.g, 0.25, 0.3, 0.85, M('#5a3a22'), x, 0.42, z, 12);
    sp(R.g, 0.3, new THREE.MeshStandardMaterial({ color: '#a8d8ff', transparent: true, opacity: 0.35, roughness: 0.05 }), x, 1.13, z);
    const fish = new THREE.Group(); fish.position.set(x, 1.1, z); R.g.add(fish); const f = sp(fish, 0.06, M('#ff8a2a', { emissive: '#ff6a00', emissiveIntensity: 0.3 }), 0.14, 0, 0, 1.6, 1, 0.7); add(fish, new THREE.ConeGeometry(0.05, 0.08, 6), M('#ff8a2a'), 0.25, 0, 0, 0, 0, Math.PI / 2);
    R.tickers.push((dt, t) => { fish.rotation.y = t * 0.9; fish.position.y = 1.1 + Math.sin(t * 2) * 0.04; f.rotation.y = Math.PI / 2; });
    R.solids.push({ x, z, hw: 0.32, hd: 0.32 }); },
  d_telescope(R) { const x = R.w / 2 - 1.1, z = 3.2, g = new THREE.Group(); g.position.set(x, 0, z); R.g.add(g); const br = M('#c8a050', { metalness: 0.85, roughness: 0.3 });
    for (let k = 0; k < 3; k++) { const l = cy(g, 0.025, 0.025, 1.3, M('#4a2c18'), Math.cos(k * 2.1) * 0.25, 0.6, Math.sin(k * 2.1) * 0.25, 6); l.rotation.set(Math.sin(k * 2.1) * 0.35, 0, -Math.cos(k * 2.1) * 0.35); }
    const tube = cy(g, 0.07, 0.1, 1.1, br, 0.15, 1.35, 0, 14); tube.rotation.z = -1.1; R.tickers.push((dt, t) => { tube.rotation.y = Math.sin(t * 0.2) * 0.2; });
    R.solids.push({ x, z, hw: 0.35, hd: 0.35 }); },
  d_globe(R) { const x = -R.w / 2 + 1.0, z = R.d / 2 - 1.4; cy(R.g, 0.2, 0.25, 0.08, M('#4a2c18'), x, 0.04, z, 12); cy(R.g, 0.03, 0.03, 0.8, M('#c8a050', { metalness: 0.8 }), x, 0.45, z, 6);
    const c = canvas(256, 128), cx = c.getContext('2d'); cx.fillStyle = '#3a7ab8'; cx.fillRect(0, 0, 256, 128); cx.fillStyle = '#6ab04a'; [[40, 40, 30, 22], [110, 70, 24, 30], [170, 35, 40, 20], [210, 85, 18, 14], [70, 95, 20, 12]].forEach(([a, b, r1, r2]) => { cx.beginPath(); cx.ellipse(a, b, r1, r2, 0.4, 0, 7); cx.fill(); });
    const gl = add(R.g, new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.5 }), x, 1.1, z); gl.rotation.z = 0.4;
    add(R.g, new THREE.TorusGeometry(0.34, 0.015, 6, 32), M('#c8a050', { metalness: 0.8 }), x, 1.1, z, 0, 0, 0.4);
    R.tickers.push((dt) => { gl.rotation.y += dt * 0.4; }); R.solids.push({ x, z, hw: 0.3, hd: 0.3 }); },
  d_canopy(R) { const bxp = -R.w / 2 + 1.35, bzp = -R.d / 2 + 1.55, nv = M('#2a2a6a', { side: THREE.DoubleSide, roughness: 1 });
    for (const sx of [-0.95, 0.95]) for (const sz of [-1.25, 1.25]) cy(R.g, 0.04, 0.04, 2.4, M('#c8a050', { metalness: 0.7 }), bxp + sx, 1.2, bzp + sz, 8);
    const top = add(R.g, new THREE.PlaneGeometry(2.0, 2.6), nv, bxp, 2.4, bzp, 0, Math.PI / 2);
    for (const sx of [-1, 1]) add(R.g, new THREE.PlaneGeometry(2.6, 1.0), nv, bxp + sx * 1.0, 1.95, bzp, Math.PI / 2);
    for (let k = 0; k < 18; k++) halo(R.g, '#ffe8a0', 0.12, bxp - 0.9 + (k * 0.37) % 1.8, 2.37, bzp - 1.2 + (k * 0.53) % 2.4, 0.9); },
  d_rug(R) { const c = canvas(256, 256), x = c.getContext('2d'); ['#e84a4a', '#f0a040', '#f0d040', '#4ac070', '#4a8ae8', '#8a4ad8'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(128, 128, 126 - i * 20, 0, 7); x.fill(); });
    const m = add(R.g, new THREE.CircleGeometry(1.9, 40), new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 1 }), 0, 0.013, 1.0, 0, -Math.PI / 2); },
  d_dollhouse(R) { const x = R.w / 2 - 1.2, z = R.d / 2 - 1.2, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2 - 0.4; R.g.add(g);
    bx(g, 1.0, 0.5, 0.6, M('#4a2c18'), 0, 0.25, 0); bx(g, 0.9, 0.8, 0.5, M('#f0c8d8'), 0, 0.9, 0);
    const roof = add(g, new THREE.ConeGeometry(0.72, 0.5, 4), M('#8a3a5a'), 0, 1.55, 0, Math.PI / 4); roof.scale.z = 0.62;
    for (const [a, b] of [[-0.22, 0.75], [0.22, 0.75], [-0.22, 1.08], [0.22, 1.08]]) { bx(g, 0.18, 0.18, 0.02, M('#ffe08a', { emissive: '#ffb040', emissiveIntensity: 0.8 }), a, b, 0.26); }
    bx(g, 0.16, 0.26, 0.02, M('#5a2a3a'), 0, 0.63, 0.26); R.solids.push({ x, z, hw: 0.55, hd: 0.55 }); },
  d_desk(R) { const x = R.w / 2 - 0.55, z = 0.3, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2; R.g.add(g);
    bx(g, 1.6, 0.07, 0.7, M('#6a4428'), 0, 0.8, 0); for (const sx of [-0.72, 0.72]) bx(g, 0.1, 0.8, 0.6, M('#4a2c18'), sx, 0.4, 0);
    plane(g, 0.42, 0.3, wordTex('ink', { color: '#2a1a10', bg: '#f4ecd8', font: '"EB Garamond", Georgia, serif', size: 50 }), -0.2, 0.84, 0.05, 0, -Math.PI / 2);
    cy(g, 0.06, 0.07, 0.1, M('#1a1a3a', { metalness: 0.5 }), 0.4, 0.89, -0.1, 10); const q = add(g, new THREE.ConeGeometry(0.05, 0.45, 6), M('#f4ecdc'), 0.44, 1.1, -0.1, 0, 0, -0.35); q.scale.x = 0.4;
    R.solids.push({ x, z, hw: 0.4, hd: 0.85 }); },
  d_stars(R) { const st = []; for (let k = 0; k < 40; k++) st.push(halo(R.g, k % 3 ? '#fff4c0' : '#c8d8ff', 0.14, -R.w / 2 + 0.5 + ((k * 2.37) % (R.w - 1)), R.h - 0.05, -R.d / 2 + 0.5 + ((k * 3.71) % (R.d - 1)), 0.9));
    R.tickers.push((dt, t) => st.forEach((s, i) => s.material.opacity = 0.55 + Math.sin(t * 1.5 + i * 1.7) * 0.4)); },
  d_clock(R) { const x = -2.6, z = R.d / 2 - 0.08, g = new THREE.Group(); g.position.set(x, 2.4, z); g.rotation.y = Math.PI; R.g.add(g);
    bx(g, 0.5, 0.6, 0.2, M('#6a4428'), 0, 0, 0.1); const rf = add(g, new THREE.ConeGeometry(0.42, 0.3, 4), M('#3a2414'), 0, 0.42, 0.1, Math.PI / 4); rf.scale.z = 0.4;
    cy(g, 0.17, 0.17, 0.02, M('#f4ecd8'), 0, 0.02, 0.21, 24).rotation.x = Math.PI / 2;
    const hand = bx(g, 0.02, 0.13, 0.01, M('#1a1a1a'), 0, 0.07, 0.23); const pend = new THREE.Group(); pend.position.set(0, -0.3, 0.12); g.add(pend);
    cy(pend, 0.01, 0.01, 0.5, M('#c8a050', { metalness: 0.8 }), 0, -0.25, 0, 6); cy(pend, 0.07, 0.07, 0.02, M('#c8a050', { metalness: 0.8 }), 0, -0.52, 0, 16).rotation.x = Math.PI / 2;
    R.tickers.push((dt, t) => { pend.rotation.z = Math.sin(t * 3.2) * 0.3; hand.rotation.z = -t * 0.1; }); },
  d_fairy(R) { const ls = []; for (const [x0, z0, x1, z1] of [[-R.w / 2 + 0.1, -R.d / 2 + 0.1, R.w / 2 - 0.1, -R.d / 2 + 0.1], [R.w / 2 - 0.1, -R.d / 2 + 0.1, R.w / 2 - 0.1, R.d / 2 - 0.1], [-R.w / 2 + 0.1, R.d / 2 - 0.1, -R.w / 2 + 0.1, -R.d / 2 + 0.1]])
      for (let k = 0; k <= 22; k++) { const f = k / 22; ls.push(halo(R.g, ['#ff8aa0', '#ffd060', '#8ad0ff', '#a0ff9a'][k % 4], 0.16, x0 + (x1 - x0) * f, R.h - 0.45 - Math.sin(f * Math.PI * 4) ** 2 * 0.25, z0 + (z1 - z0) * f, 0.95)); }
    R.tickers.push((dt, t) => ls.forEach((s, i) => s.material.opacity = 0.6 + Math.sin(t * 2 + i) * 0.35)); },
  d_catbed(R) { const x = -2.7, z = -3.0; cy(R.g, 0.45, 0.4, 0.18, M('#8a5a32'), x, 0.09, z, 18); add(R.g, new THREE.TorusGeometry(0.42, 0.08, 8, 24), M('#c8a060', { roughness: 1 }), x, 0.2, z, 0, Math.PI / 2);
    cy(R.g, 0.38, 0.38, 0.06, M('#e8a0b8', { roughness: 1 }), x, 0.2, z, 18); sleepyCat(R.g, R, x, 0.24, z, 0.6, '#3a3a40', 0.9); R.solids.push({ x, z, hw: 0.45, hd: 0.45 }); },
};
function chandelier(R, x, h, z) {
  const g = R.g, m = M('#2a2018', { metalness: 0.7, roughness: 0.4 });
  cy(g, 0.015, 0.015, 1.0, m, x, h - 0.5, z, 6); add(g, new THREE.TorusGeometry(0.55, 0.03, 6, 24), m, x, h - 1.05, z, 0, Math.PI / 2);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, px = x + Math.cos(a) * 0.55, pz = z + Math.sin(a) * 0.55;
    cy(g, 0.04, 0.04, 0.12, M('#f4ecd8'), px, h - 0.97, pz, 8); const f = halo(g, '#ffb860', 0.4, px, h - 0.86, pz, 0.9); R.tickers.push((dt, t) => { f.scale.setScalar(0.34 + Math.sin(t * 13 + k * 2) * 0.04); }); }
  halo(g, '#ffb060', 3.2, x, h - 0.95, z, 0.18);
  R.lanterns.push(new THREE.Vector3(O.x + x, O.y + h - 1.2, O.z + z));
}

// ------------------------------------------------------------------ furniture and features (right-hand side of the room)
const FEAT = {
  // the Borrowing House: one of the rides on a slow turntable, and two small creatures waiting to be taken out
  menagerie(R) { const { g, w } = R, x = w / 2 - 2.35, z = 0.2, pick = a => a[(Math.random() * a.length) | 0];
    cy(g, 1.75, 1.85, 0.16, M('#3a2414'), x, 0.08, z, 40); const disc = cy(g, 1.68, 1.68, 0.05, M('#1f5a6a', { roughness: 0.6 }), x, 0.185, z, 40); add(g, new THREE.TorusGeometry(1.7, 0.035, 8, 48), M('#e8c060', { metalness: 0.8, roughness: 0.3 }), x, 0.2, z, 0, Math.PI / 2); disc;
    const [id, s] = pick([['m_dragon', 0.56], ['m_unicorn', 0.72], ['m_hippogriff', 0.66], ['m_stag', 0.7], ['m_tortoise', 0.7]]), it = ITEMS[id], m = MOUNTS[it.mount].make(it), turn = new THREE.Group(); turn.position.set(x, 0.21, z); m.scale.multiplyScalar(s); turn.add(m); g.add(turn); R.tickers.push((dt, t) => { turn.rotation.y += dt * 0.22; m.tick && m.tick(dt, t, 0); });
    R.lanterns.push(new THREE.Vector3(O.x + x - 0.6, O.y + 2.6, O.z + z)); R.solids.push({ x, z, hw: 1.7, hd: 1.7 });
    const shy = ['pet_fox', 'pet_bunny', 'pet_dragon', 'pet_corgi', 'pet_tri', 'pet_mammoth', 'pet_alpaca']; for (const [pz, k] of [[-3.3, 0], [4.3, 1]]) { const px = w / 2 - 1.5, pt = ITEMS[shy.splice((Math.random() * shy.length) | 0, 1)[0]], p = PETS[pt.pet](pt); cy(g, 0.72, 0.62, 0.2, M('#b88a4a', { roughness: 0.95 }), px, 0.1, pz, 20); cy(g, 0.64, 0.64, 0.05, M(k ? '#c84a5a' : '#3a7ab8', { roughness: 1 }), px, 0.19, pz, 20);
      const h = new THREE.Group(); h.position.set(px, 0.22, pz); h.rotation.y = -Math.PI / 2; h.add(p); g.add(h); R.tickers.push((dt, t) => p.tick && p.tick(dt, t, 0)); R.solids.push({ x: px, z: pz, hw: 0.65, hd: 0.65 }); } },
  // rows of brass keys with paper tags, one for everything that is out
  keys(R) { const { g, w, d } = R, b = new THREE.Group(); b.position.set(0, 2.15, -d / 2 + 0.1); g.add(b); bx(b, 3.3, 1.5, 0.06, M('#4a2c18'), 0, 0, 0); const br = M('#e8c060', { metalness: 0.85, roughness: 0.3 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { if ((i * 5 + j * 3) % 7 === 0) continue; const k = new THREE.Group(); k.position.set(-1.4 + i * 0.35, 0.5 - j * 0.46, 0.06); b.add(k); add(k, new THREE.TorusGeometry(0.05, 0.014, 6, 14), br, 0, 0, 0); bx(k, 0.02, 0.17, 0.015, br, 0, -0.13, 0); bx(k, 0.06, 0.02, 0.015, br, 0.03, -0.2, 0); bx(k, 0.1, 0.14, 0.008, M(R.def.pal[(i + j) % 5]), 0.09, -0.02, -0.01, 0); } },
  fire(R) { const { g, w } = R, x = w / 2 - 0.45, z = 0.5; const st = M('#8a7a78');
    bx(g, 0.6, 2.4, 2.4, st, x, 1.2, z); bx(g, 0.3, 1.1, 1.2, M('#140c08'), x - 0.18, 0.62, z); bx(g, 0.9, 0.14, 2.7, M('#4a2c18'), x - 0.1, 1.5, z);
    for (let i = 0; i < 3; i++) cy(g, 0.06, 0.06, 0.8, M('#5a3a1a'), x - 0.28, 0.22 + (i % 2) * 0.08, z - 0.2 + i * 0.2).rotation.z = Math.PI / 2;
    const fl = []; for (let i = 0; i < 4; i++) fl.push(halo(g, i % 2 ? '#ff8a2a' : '#ffd060', 0.5, x - 0.3, 0.45, z - 0.3 + i * 0.2, 0.9));
    R.tickers.push((dt, t) => fl.forEach((f, i) => { f.scale.set(0.35 + Math.sin(t * 9 + i) * 0.08, 0.5 + Math.sin(t * 11 + i * 2) * 0.15, 1); f.position.y = 0.42 + Math.sin(t * 7 + i) * 0.05; }));
    halo(g, '#ff9a40', 2.4, x - 0.5, 0.6, z, 0.25); R.lanterns.push(new THREE.Vector3(O.x + x - 0.8, O.y + 0.8, O.z + z));
    for (let i = 0; i < 3; i++) ware(g, 'jar', R.def.pal[i % R.def.pal.length], x - 0.1, 1.57, z - 0.7 + i * 0.7);
    R.solids.push({ x, z, hw: 0.5, hd: 1.3 }); },
  tables(R) { const { g, w, d } = R; for (const [x, z] of [[w / 2 - 2.0, -1.8], [w / 2 - 2.0, 2.8]]) { if (R.def.feat.includes('fire') && Math.abs(z - 0.5) < 1.5) continue;
      cy(g, 0.6, 0.6, 0.06, M('#6a4428'), x, 0.78, z, 24); cy(g, 0.06, 0.1, 0.76, M('#3a2414'), x, 0.39, z, 8); cy(g, 0.35, 0.35, 0.04, M('#3a2414'), x, 0.02, z, 16);
      bx(g, 0.5, 0.01, 0.5, M('#f0e4d0'), x, 0.815, z, 0.6); ware(g, R.def.wares[0], R.def.pal[1], x, 0.81, z);
      for (const a of [0.5, 2.6, 4.4]) { const cx = x + Math.cos(a) * 0.95, cz = z + Math.sin(a) * 0.95; bx(g, 0.42, 0.06, 0.42, M('#7a4a2a'), cx, 0.48, cz, -a); (R.seats = R.seats || []).push({ x: cx, z: cz, ry: Math.atan2(x - cx, z - cz) }); for (const s of [-1, 1]) bx(g, 0.04, 0.48, 0.04, M('#3a2414'), cx + s * 0.16, 0.24, cz + 0.16); }
      R.solids.push({ x, z, hw: 0.75, hd: 0.75 }); } },
  oven(R) { const { g, w } = R, x = w / 2 - 1.0, z = 0.3, br = M('#a8543a', { roughness: 0.95 });
    bx(g, 1.8, 1.0, 2.0, br, x, 0.5, z); sp(g, 1.0, br, x, 1.0, z, 0.9, 0.9, 1.0); cy(g, 0.25, 0.3, 2.2, br, x + 0.3, 2.6, z, 10);
    const mouth = add(g, new THREE.CircleGeometry(0.45, 20, 0, Math.PI), M('#1a0a04'), x - 0.92, 1.0, z, -Math.PI / 2); mouth;
    const fl = []; for (let i = 0; i < 3; i++) fl.push(halo(g, '#ff8a2a', 0.6, x - 0.7, 1.15, z - 0.2 + i * 0.2, 0.9));
    R.tickers.push((dt, t) => fl.forEach((f, i) => f.scale.setScalar(0.45 + Math.sin(t * 10 + i * 2) * 0.1))); R.lanterns.push(new THREE.Vector3(O.x + x - 1.2, O.y + 1.2, O.z + z));
    bx(g, 0.5, 0.04, 0.8, M('#c89a60'), x - 1.2, 1.3, z + 1.4); for (let i = 0; i < 3; i++) ware(g, 'loaf', '#e0a050', x - 1.2, 1.32, z + 1.1 + i * 0.28);
    R.solids.push({ x, z, hw: 1.0, hd: 1.1 }); },
  holes(R) { const { g, w } = R, x = w / 2 - 0.2; const fr = new THREE.Group(); fr.position.set(x, 0, 0.6); fr.rotation.y = -Math.PI / 2; g.add(fr);
    bx(fr, 3.2, 2.6, 0.4, M('#5a3a22'), 0, 1.5, 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { bx(fr, 0.42, 0.36, 0.05, M('#2a1a10'), -1.3 + i * 0.52, 0.55 + j * 0.46, 0.18); if ((i * 3 + j) % 4) bx(fr, 0.3, 0.2, 0.04, M('#f0e8d4'), -1.3 + i * 0.52, 0.53 + j * 0.46, 0.2); }
    R.solids.push({ x: x - 0.1, z: 0.6, hw: 0.3, hd: 1.6 }); },
  // a sleeping cat on the reading table (Mistress Folio's cat), or a basket of them in the pet shop
  cats(R) { const { g, w, d } = R;
    if (R.def.feat.includes('tables')) { sleepyCat(g, R, w / 2 - 2.15, 0.81, -1.75, 2.4, R.id === 'library' ? '#5a5a62' : '#d8843a'); return; }
    const x = -w / 2 + 1.5, z = 1.2; cy(g, 0.55, 0.45, 0.22, M('#b88a4a', { roughness: 0.95 }), x, 0.11, z, 18); cy(g, 0.47, 0.47, 0.04, M('#c84a5a', { roughness: 1 }), x, 0.2, z, 18);
    sleepyCat(g, R, x - 0.16, 0.2, z + 0.05, 0.6, '#d8843a'); sleepyCat(g, R, x + 0.2, 0.2, z - 0.1, 3.3, '#8a8a92', 0.85); R.solids.push({ x, z, hw: 0.55, hd: 0.55 }); },
  perches(R) { const { g, w, d } = R; for (const z of [-2.5, 3.6]) { const x = w / 2 - 1.2; cy(g, 0.04, 0.05, 1.6, M('#5a3a22'), x, 0.8, z, 8); cy(g, 0.03, 0.03, 0.9, M('#5a3a22'), x, 1.6, z, 8).rotation.z = Math.PI / 2;
      for (const s of [-0.3, 0.3]) owl(g, x + s, 1.66, z, R); R.solids.push({ x, z, hw: 0.4, hd: 0.4 }); } },
  hangpapers(R) { const { g, w } = R; for (let i = 0; i < 7; i++) { const x = -w / 2 + 2 + i * 1.3; cy(g, 0.005, 0.005, 0.5, M('#3a2a1a'), x, R.h - 1.0, 3.2, 4); const p = plane(g, 0.5, 0.65, newsTex(['NEWS', 'EXTRA', 'HUSH', 'LANTERNS', 'LETTERS', 'STARS', 'BEE'][i]), x, R.h - 1.55, 3.2, 0.3 * (i % 2 ? 1 : -1)); R.tickers.push((dt, t) => { p.rotation.y = Math.sin(t * 0.7 + i) * 0.25; }); }
    const x = w / 2 - 1.2; for (let i = 0; i < 6; i++) ware(g, 'paper', '#eee', x, 0.0 + i * 0.0, -2.6 + i * 0.55); bx(g, 1.4, 0.8, 3.6, M('#4a3020'), x, 0.4, -1.2); for (let i = 0; i < 5; i++) ware(g, 'paper', '#eee', x, 0.81, -2.6 + i * 0.6); R.solids.push({ x, z: -1.2, hw: 0.75, hd: 1.85 }); },
  baskets(R) { const { g, w, h } = R; for (let i = 0; i < 5; i++) { const x = -w / 2 + 2 + i * 2, z = 3.5; cy(g, 0.005, 0.005, 0.9, M('#3a2a1a'), x, h - 0.45, z, 4); cy(g, 0.3, 0.22, 0.22, M('#b88a4a'), x, h - 1.0, z, 14);
      for (let k = 0; k < 7; k++) sp(g, 0.07, M(R.def.pal[(i + k) % R.def.pal.length], { emissive: R.def.pal[(i + k) % 6], emissiveIntensity: 0.15 }), x + Math.cos(k) * 0.2, h - 0.9 + (k % 2) * 0.06, z + Math.sin(k) * 0.2);
      for (let k = 0; k < 4; k++) { const v = cy(g, 0.012, 0.012, 0.6, M('#3a8a3a'), x + Math.cos(k * 1.6) * 0.24, h - 1.3, z + Math.sin(k * 1.6) * 0.24, 4); v.rotation.z = 0.2 * (k % 2 ? 1 : -1); } }
    const x = w / 2 - 1.0; bx(g, 1.2, 0.7, 4.4, M('#5a3a22'), x, 0.35, 0.2); for (let i = 0; i < 8; i++) ware(g, i % 3 ? 'pot' : 'vase', R.def.pal[i % 6], x - 0.25 + (i % 2) * 0.5, 0.7, -1.6 + i * 0.5); R.solids.push({ x, z: 0.2, hw: 0.65, hd: 2.25 }); },
  vines(R) { const { g, w, d, h } = R; for (let i = 0; i < 26; i++) { const x = -w / 2 + 0.5 + (i * 0.47) % (w - 1), y = h - 0.3 - (i * 0.37) % 0.8; sp(g, 0.12 + (i % 3) * 0.05, M('#3a8a3a', { roughness: 0.9 }), x, y, -d / 2 + 0.25, 1.4, 0.7, 0.5); if (i % 3 === 0) sp(g, 0.05, M(R.def.pal[i % 6], { emissive: R.def.pal[i % 6], emissiveIntensity: 0.25 }), x + 0.08, y - 0.05, -d / 2 + 0.35); } },
  ladders(R) { const { g, w, h } = R; const x = w / 2 - 0.35; for (const z of [-3, 3.6]) { const lg = new THREE.Group(); lg.position.set(x, 0, z); lg.rotation.z = 0.18; g.add(lg); for (const s of [-0.25, 0.25]) bx(lg, 0.06, 3.4, 0.06, M('#8a5a2a'), 0, 1.7, s); for (let k = 0; k < 9; k++) bx(lg, 0.05, 0.05, 0.5, M('#8a5a2a'), 0, 0.3 + k * 0.36, 0); }
    for (let i = 0; i < 6; i++) ware(g, 'lantern', '#333', w / 2 - 1.3, 0, -1.6 + i * 0.4); },
  tallshelves(R) { const { g, w, d, h } = R; const rows = Math.floor((h - 0.6) / 0.55);
    for (const s of [-1, 1]) { const x = s * (w / 2 - 0.3); for (let seg = 0; seg < 3; seg++) { const z = -d / 2 + 3.2 + seg * 2.9; if (s < 0 && R.def.st && seg === 2) continue;
        const sg = new THREE.Group(); sg.position.set(x, 0, z); sg.rotation.y = -s * Math.PI / 2; g.add(sg); bx(sg, 2.6, h - 0.4, 0.06, M('#3a2414'), 0, (h - 0.4) / 2, -0.22); for (const ex of [-1.3, 1.3]) bx(sg, 0.08, h - 0.4, 0.5, M('#4a2c18'), ex, (h - 0.4) / 2, 0);
        books(sg, rows, 2.5, R.def.pal); R.solids.push({ x, z, hw: 0.35, hd: 1.35 }); } } },
  floatbooks(R) { const { g, h } = R; for (let i = 0; i < 7; i++) { const b = new THREE.Group(); g.add(b); const c = M(R.def.pal[i % R.def.pal.length] || '#6a3a2a');
      for (const s of [-1, 1]) { const cv = bx(b, 0.2, 0.01, 0.28, c, s * 0.1, 0, 0); cv.userData.s = s; } bx(b, 0.02, 0.03, 0.26, M('#f0e8d4'), 0, 0, 0);
      const r = 2 + (i % 3), a0 = i * 0.9, y0 = h - 1.4 - (i % 2) * 0.5;
      R.tickers.push((dt, t) => { const a = a0 + t * 0.25; b.position.set(Math.cos(a) * r, y0 + Math.sin(t * 1.3 + i) * 0.2, Math.sin(a) * r * 0.8 + 0.5); b.rotation.y = -a; b.children.forEach(c2 => { if (c2.userData.s) c2.rotation.z = c2.userData.s * (0.5 + Math.sin(t * 6 + i) * 0.4); }); }); } },
  cauldron(R) { const { g, w } = R, x = w / 2 - 1.6, z = 0.6;
    sp(g, 0.65, M('#1a1a20', { metalness: 0.6, roughness: 0.5 }), x, 0.7, z, 1, 0.8, 1); add(g, new THREE.TorusGeometry(0.58, 0.05, 8, 24), M('#2a2a30', { metalness: 0.6 }), x, 1.12, z, 0, Math.PI / 2);
    const liq = add(g, new THREE.CircleGeometry(0.56, 24), new THREE.MeshBasicMaterial({ color: '#5aff9a' }), x, 1.08, z, 0, -Math.PI / 2); halo(g, '#5aff9a', 2.2, x, 1.3, z, 0.35);
    for (let i = 0; i < 3; i++) cy(g, 0.05, 0.05, 0.5, M('#2a2a30'), x + Math.cos(i * 2.1) * 0.45, 0.2, z + Math.sin(i * 2.1) * 0.45, 6);
    const bub = []; for (let i = 0; i < 6; i++) bub.push(sp(g, 0.05, new THREE.MeshBasicMaterial({ color: '#b0ffd0', transparent: true, opacity: 0.8 }), x, 1.1, z));
    R.tickers.push((dt, t) => { liq.material.color.setHSL(0.38 + Math.sin(t * 0.4) * 0.05, 1, 0.6); bub.forEach((b, i) => { const k = (t * 0.6 + i / 6) % 1; b.position.set(x + Math.cos(i * 2.4) * 0.3, 1.1 + k * 0.6, z + Math.sin(i * 2.4) * 0.3); b.scale.setScalar(1 - k); }); });
    R.lanterns.push(new THREE.Vector3(O.x + x, O.y + 1.6, O.z + z)); R.solids.push({ x, z, hw: 0.7, hd: 0.7 }); },
  herbs(R) { const { g, w, h } = R; for (let i = 0; i < 9; i++) { const x = -w / 2 + 1.5 + i * 1.1, z = 3.8; cy(g, 0.005, 0.005, 0.4, M('#3a2a1a'), x, h - 0.2, z, 4); for (let k = 0; k < 5; k++) { const s = cy(g, 0.012, 0.004, 0.45, M(['#5a8a3a', '#8a7a3a', '#6a4a8a'][i % 3]), x + (k - 2) * 0.03, h - 0.65, z, 4); s.rotation.z = (k - 2) * 0.1; } } },
  train(R) { const { g, w } = R, x = w / 2 - 2.2, z = 0.4; bx(g, 2.6, 0.75, 2.6, M('#7a4a2a'), x, 0.375, z); add(g, new THREE.TorusGeometry(0.95, 0.025, 6, 48), M('#8a8a8a', { metalness: 0.8 }), x, 0.77, z, 0, Math.PI / 2);
    const tr = new THREE.Group(); g.add(tr); const cars = []; for (let i = 0; i < 4; i++) { const c = new THREE.Group(); tr.add(c); bx(c, 0.22, 0.16, 0.14, M(DEF_PAL2[i]), 0, 0.12, 0); if (!i) { cy(c, 0.03, 0.04, 0.1, M('#2a2a2a'), 0.06, 0.25, 0, 8); bx(c, 0.08, 0.1, 0.14, M('#2a2a2a'), -0.08, 0.24, 0); } for (const s of [-1, 1]) for (const e of [-0.07, 0.07]) cy(c, 0.035, 0.035, 0.02, M('#1a1a1a'), e, 0.04, s * 0.075, 10).rotation.x = Math.PI / 2; cars.push(c); }
    const puff = []; for (let i = 0; i < 5; i++) puff.push(sp(g, 0.05, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }), 0, 0, 0));
    R.tickers.push((dt, t) => { cars.forEach((c, i) => { const a = t * 0.8 - i * 0.28; c.position.set(x + Math.cos(a) * 0.95, 0.76, z + Math.sin(a) * 0.95); c.rotation.y = -a; });
      puff.forEach((p, i) => { const k = (t * 0.8 + i / 5) % 1, a = t * 0.8 - k * 0.6; p.position.set(x + Math.cos(a) * 0.95, 1.0 + k * 0.5, z + Math.sin(a) * 0.95); p.scale.setScalar(0.5 + k * 1.5); p.material.opacity = 0.5 * (1 - k); }); });
    R.solids.push({ x, z, hw: 1.35, hd: 1.35 }); },
  forms(R) { const { g, w } = R; for (const [k, z] of [[0, -1.8], [1, 0.4], [2, 2.6]]) { const x = w / 2 - 1.4, c = M(R.def.pal[k]); cy(g, 0.02, 0.02, 1.2, M('#3a2414'), x, 0.6, z, 6); cy(g, 0.18, 0.18, 0.03, M('#3a2414'), x, 0.02, z); sp(g, 0.22, c, x, 1.35, z, 1, 1.3, 0.8); add(g, new THREE.ConeGeometry(0.42, 0.9, 16, 1, true), c, x, 0.85, z); sp(g, 0.05, M('#c8a050'), x, 1.7, z); R.solids.push({ x, z, hw: 0.4, hd: 0.4 }); }
    for (let i = 0; i < 6; i++) ware(g, 'bolt', R.def.pal[i], -w / 2 + 1.5, 0.05 + (i % 3) * 0.16, -1 + i * 0.3); },
  hatstands(R) { const { g, w } = R; for (let k = 0; k < 4; k++) { const x = w / 2 - 1.3, z = -2.4 + k * 1.6; cy(g, 0.025, 0.025, 1.3 + (k % 2) * 0.3, M('#3a2414'), x, 0.65 + (k % 2) * 0.15, z, 6); cy(g, 0.2, 0.2, 0.03, M('#3a2414'), x, 0.02, z); ware(g, 'hat', R.def.pal[k], x, 1.3 + (k % 2) * 0.3, z); R.solids.push({ x, z, hw: 0.3, hd: 0.3 }); } },
  cases(R) { const { g, w } = R; for (const z of [-1.6, 1.8]) { const x = w / 2 - 1.3; bx(g, 1.0, 0.9, 2.0, M('#4a2c18'), x, 0.45, z); bx(g, 0.95, 0.4, 1.95, new THREE.MeshStandardMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.2, roughness: 0.05 }), x, 1.12, z);
      for (let i = 0; i < 5; i++) ware(g, 'gem', R.def.pal[i % R.def.pal.length], x + (i % 2 ? 0.2 : -0.2), 0.9, z - 0.8 + i * 0.4); halo(g, '#fff0c0', 1.4, x, 1.2, z, 0.18); R.solids.push({ x, z, hw: 0.55, hd: 1.05 }); } },
  floatorbs(R) { const { g, h } = R; for (let i = 0; i < 9; i++) { const c = R.def.pal[i % R.def.pal.length], o = sp(g, 0.12, M(c, { emissive: c, emissiveIntensity: 0.9 }), 0, 0, 0), hh = halo(g, c, 0.8, 0, 0, 0, 0.5);
      R.tickers.push((dt, t) => { const a = i * 0.7 + t * 0.3, r = 1.5 + (i % 3) * 1.2; o.position.set(Math.cos(a) * r, h - 1.5 + Math.sin(t + i) * 0.4, Math.sin(a) * r + 0.6); hh.position.copy(o.position); }); } },
  carpets(R) { const { g, w, h } = R; for (let i = 0; i < 3; i++) { const c = plane(g, 1.0, 1.6, rugTex(['#7a2a4a', '#2a4a7a', '#6a4a1a'][i], '#f0c860'), w / 2 - 2, 1.2 + i * 0.6, -2 + i * 2.2, 0, -Math.PI / 2, { transparent: false });
      R.tickers.push((dt, t) => { c.position.y = 1.0 + i * 0.5 + Math.sin(t * 1.4 + i * 2) * 0.15; c.rotation.z = Math.sin(t * 0.8 + i) * 0.15; }); }
    for (let i = 0; i < 7; i++) ware(g, 'broom', '#8a5a2a', w / 2 - 0.3, 0.0, -3 + i * 0.5); },
  nets(R) { const { g, w, h } = R; const c = canvas(128, 128), x = c.getContext('2d'); x.strokeStyle = '#d8c8a0'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 128); x.moveTo(0, i * 16); x.lineTo(128, i * 16); x.stroke(); }
    const t = texOf(c); t.repeat.set(3, 2); plane(g, 4, 2, t, w / 2 - 0.1, 2.4, 0.5, -Math.PI / 2, 0, { alphaTest: 0.3 });
    for (let i = 0; i < 5; i++) { const r = cy(g, 0.012, 0.02, 2.2, M('#6a4a2a'), w / 2 - 0.3, 1.1, -2.8 + i * 0.3, 6); r.rotation.x = 0.1; } ware(g, 'basket', '#c8a060', w / 2 - 1.2, 0, 2.8); },
};
function owl(p, x, y, z, R) { const b = M('#8a6a4a'), og = new THREE.Group(); og.position.set(x, y, z); p.add(og);
  sp(og, 0.12, b, 0, 0.12, 0, 1, 1.2, 0.9); sp(og, 0.1, b, 0, 0.3, 0.01); for (const s of [-1, 1]) { sp(og, 0.035, M('#f8e0a0', { emissive: '#d8a030', emissiveIntensity: 0.4 }), s * 0.04, 0.32, 0.085); sp(og, 0.016, M('#111'), s * 0.04, 0.32, 0.112); add(og, new THREE.ConeGeometry(0.025, 0.06, 4), b, s * 0.06, 0.4, 0); }
  add(og, new THREE.ConeGeometry(0.015, 0.04, 4), M('#d8a030'), 0, 0.28, 0.1, 0, Math.PI / 2);
  R.tickers.push((dt, t) => { og.rotation.y = Math.sin(t * 0.5 + x * 3) * 0.8 - Math.PI / 2; }); }
function books(sg, rows, width, pal) {
  const n = rows * 26, geo = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), n), m4 = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let i = 0; for (let r = 0; r < rows; r++) { const y = 0.3 + r * 0.55; bx(sg, width + 0.1, 0.04, 0.48, M('#5a3820'), 0, y, 0); let x = -width / 2 + 0.03;
    while (x < width / 2 - 0.06 && i < n) { const bw = 0.04 + ((i * 7) % 5) / 100, bh = 0.3 + ((i * 13) % 12) / 100, lean = ((i * 17) % 23 === 0) ? 0.25 : 0;
      e.set(0, 0, lean); q.setFromEuler(e); m4.compose(new THREE.Vector3(x + bw / 2, y + 0.02 + bh / 2, 0), q, new THREE.Vector3(bw, bh, 0.3 + ((i * 3) % 5) / 50)); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(pal[(i * 7 + r) % pal.length]).multiplyScalar(0.8 + ((i * 11) % 5) / 12)); i++; x += bw + 0.004 + (lean ? 0.08 : 0); } }
  im.count = i; sg.add(im); }

// ------------------------------------------------------------------ work stations: every word does something
// Each station sits on the left wall facing into the room. Local +z faces out (toward where you stand).
function station(R) {
  const sg = new THREE.Group(), x = -R.w / 2 + 1.6, z = 0.4; sg.position.set(x, 0, z); sg.rotation.y = Math.PI / 2; R.g.add(sg); R.sg = sg; const wl = new Lamp('#ffd8a0', 3.2, 6, 1.6); wl.position.set(0, 2.4, 0.9); sg.add(wl);
  R.solids.push({ x, z, hw: 0.9, hd: 1.3 });
  R.station = new THREE.Vector3(x + 1.7, 0, z);
  // camera: a little above and behind your shoulder, looking down at the table top
  R.frame = () => { const v = R.view || [2.5, 3.0, 0.45, -0.2], cp = sg.localToWorld(new THREE.Vector3(0, v[0], v[1])), ct = sg.localToWorld(new THREE.Vector3(0, v[2], v[3])); return { pos: cp, target: ct }; };
  return sg;
}
function table(sg, w = 2.2, d = 1.1, col = '#6a4428') { bx(sg, w, 0.08, d, M(col), 0, 0.92, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(sg, 0.09, 0.9, 0.09, M('#3a2414'), sx * (w / 2 - 0.1), 0.45, sz * (d / 2 - 0.1)); bx(sg, w - 0.2, 0.1, d - 0.2, M('#4a2c18'), 0, 0.25, 0); }
function smoke(p, at, col = '#a8a0b0', n = 8) { for (let i = 0; i < n; i++) { const s = halo(p, col, 0.3, at.x, at.y, at.z, 0.7); const v = new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6);
    let t = 0; every(dt => { t += dt; s.position.addScaledVector(v, dt); s.scale.setScalar(0.3 + t * 0.9); s.material.opacity = 0.7 * (1 - t / 1.2); if (t > 1.2) { s.removeFromParent(); return false; } }); } }
const W2 = (sg, v) => sg.localToWorld(v.clone());
const queue = () => { let q = Promise.resolve(); return f => (q = q.then(f).catch(e => console.warn(e))); };

const STATIONS = {
  // Marigold's: pipe the word onto a cake, and it joins the cakes on the stand
  cake(R) { const sg = station(R); table(sg); const run = queue();
    // tiered display stand at the back
    for (let k = 0; k < 3; k++) { cy(sg, 0.5 - k * 0.12, 0.5 - k * 0.12, 0.03, M('#e8e0d0', { metalness: 0.3 }), 0, 1.25 + k * 0.38, -0.3, 24); } cy(sg, 0.02, 0.02, 1.2, M('#c8b8a0', { metalness: 0.5 }), 0, 1.5, -0.3, 6);
    const shelfSpots = []; for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) { const a = (j / (3 - k)) * Math.PI * 2 + 0.6, r = 0.32 - k * 0.1; shelfSpots.push(new THREE.Vector3(Math.cos(a) * r, 1.27 + k * 0.38, -0.3 + Math.sin(a) * r * 0.6)); }
    const turn = cy(sg, 0.32, 0.36, 0.05, M('#d8d0c8', { metalness: 0.4, roughness: 0.3 }), 0, 0.985, 0.25, 24);
    const bag = new THREE.Group(); sg.add(bag); add(bag, new THREE.ConeGeometry(0.08, 0.3, 12), M('#f0e8f0'), 0, 0.15, 0, 0, Math.PI); cy(bag, 0.01, 0.01, 0.04, M('#c0a0a0'), 0, -0.02, 0, 6); bag.position.set(0.5, 1.5, 0.3);
    const ICE = ['#ff7ab0', '#7ab8ff', '#b88aff', '#ffb04a', '#5ad08a'], SP = ['#f6e2c0', '#8a5030', '#f0d0e0', '#fff0c8'];
    let cake = null, n = 0, shelved = [];
    const newCake = () => { const g = new THREE.Group(), col = SP[n % SP.length]; cy(g, 0.22, 0.22, 0.16, M(col), 0, 0.08, 0, 24); cy(g, 0.225, 0.225, 0.02, M('#fff8f0'), 0, 0.165, 0, 24);
      for (let i = 0; i < 14; i++) sp(g, 0.025, M('#fff8f0'), Math.cos(i / 14 * 6.28) * 0.215, 0.17, Math.sin(i / 14 * 6.28) * 0.215);
      g.position.set(0, 1.01, 0.25); g.scale.setScalar(0.01); sg.add(g); tw(0.4, k => g.scale.setScalar(Math.max(0.01, back(k)))); cake = g; };
    newCake();
    return {
      tick(dt, t) { turn.rotation.y += dt * 0.6; if (cake) cake.rotation.y = turn.rotation.y; bag.position.y = 1.5 + Math.sin(t * 2) * 0.02; },
      hit: w => run(async () => { const c = cake, ice = ICE[n % ICE.length]; n++;
        const top = plane(c, 0.4, 0.12, wordTex(w, { color: ice, stroke: '#ffffff', font: '"Dancing Script", "Brush Script MT", cursive', weight: 700 }), 0, 0.177, 0, 0, -Math.PI / 2, { emissive: ice, emissiveIntensity: 0.15 });
        top.scale.x = 0.01; const b0 = bag.position.clone();
        await tw(0.6, k => { top.scale.x = Math.max(0.01, k); top.position.x = -0.2 * (1 - k); bag.position.set(-0.2 + k * 0.4, 1.25, 0.25); });
        burst(W2(sg, new THREE.Vector3(0, 1.3, 0.25)), ['#ffd0e8', '#ffffff', ice], 30, 2.2, 0.8, 0.12, 1); SFX.coin && SFX.coin();
        bag.position.copy(b0); cake = null;
        // onto the stand
        const spot = shelfSpots[shelved.length % shelfSpots.length]; if (shelved.length >= shelfSpots.length) { const old = shelved.shift(); old.removeFromParent(); }
        const from = c.position.clone(); await tw(0.55, k => { c.position.lerpVectors(from, spot, ease(k)); c.position.y += Math.sin(k * Math.PI) * 0.35; c.scale.setScalar(1 - k * 0.45); }); shelved.push(c);
        newCake(); }),
      miss: () => run(async () => { const c = cake; if (!c) return; const blob = sp(c, 0.07, M('#ff8ac0'), 0.05, 0.2, 0.05, 1.4, 0.5, 1); await tw(0.5, k => { c.rotation.z = Math.sin(k * 20) * 0.08 * (1 - k); }); await sleep(0.4); await tw(0.3, k => blob.scale.setScalar(1 - k)); blob.removeFromParent(); }),
    }; },

  // the Owl Post: address the envelope, seal it, and it flaps out of the window
  letter(R) { const sg = station(R); table(sg, 2.2, 1.1, '#5a3a22'); const run = queue();
    for (let i = 0; i < 6; i++) bx(sg, 0.36, 0.012, 0.24, M('#f0e8d4'), -0.7, 0.97 + i * 0.013, -0.2, i * 0.08); // a stack of envelopes
    cy(sg, 0.05, 0.06, 0.1, M('#1a1a2a', { roughness: 0.2 }), 0.65, 1.01, -0.25, 10); const quill = cy(sg, 0.006, 0.004, 0.5, M('#f8f0f0'), 0.62, 1.2, -0.22, 4); quill.rotation.z = -0.4;
    owl(sg, 0.8, 0.96, -0.35, R);
    let env = null, n = 0; const newEnv = () => { const g = new THREE.Group(); bx(g, 0.5, 0.012, 0.32, M('#f4ecd8'), 0, 0, 0); const fl = add(g, new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.25, 0.008, -0.16), new THREE.Vector3(0.25, 0.008, -0.16), new THREE.Vector3(0, 0.008, 0.02)]), M('#e8dcc0', { side: THREE.DoubleSide })); fl.geometry.setIndex([0, 2, 1]); fl.geometry.computeVertexNormals();
      g.position.set(0, 0.97, 0.2); g.scale.setScalar(0.01); sg.add(g); tw(0.35, k => g.scale.setScalar(Math.max(0.01, back(k)))); env = g; };
    newEnv();
    return { tick(dt, t) { quill.position.y = 1.2 + Math.sin(t * 1.7) * 0.02; },
      hit: w => run(async () => { const e = env; n++;
        const lab = plane(e, 0.42, 0.11, wordTex(w, { color: '#1a1a3a', font: '"Dancing Script", "Brush Script MT", cursive' }), 0, 0.008, 0.06, 0, -Math.PI / 2); lab.scale.x = 0.01;
        await tw(0.45, k => { lab.scale.x = Math.max(0.01, k); lab.position.x = -0.21 * (1 - k); quill.position.set(-0.2 + k * 0.4, 1.12, 0.26); quill.rotation.z = -0.4 + Math.sin(k * 30) * 0.15; });
        quill.position.set(0.62, 1.2, -0.22); quill.rotation.z = -0.4;
        const seal = cy(e, 0.04, 0.04, 0.012, M('#b81a2a', { roughness: 0.5 }), 0, 0.2, -0.06, 14); await tw(0.18, k => { seal.position.y = 0.2 - k * 0.19; }); SFX.stamp ? SFX.stamp() : SFX.coin && SFX.coin();
        // two paper wings, and away it goes, out of the window
        const wings = []; for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.position.x = s * 0.25; e.add(wg); const m = bx(wg, 0.22, 0.004, 0.2, M('#fffaf0'), s * 0.11, 0, 0); wings.push([wg, s]); m; }
        const from = e.position.clone(), to = new THREE.Vector3(-0.2, 2.6, -1.6); let t = 0;
        await tw(1.4, k => { t += 0.1; e.position.lerpVectors(from, to, ease(k)); e.position.y += Math.sin(k * Math.PI) * 0.4; e.rotation.x = -k * 0.6; wings.forEach(([wg, s]) => wg.rotation.z = s * Math.sin(t * 9) * 0.9); e.scale.setScalar(1 - k * 0.6); });
        burst(W2(sg, to), ['#fff6d0', '#ffd977'], 24, 2, 0.8, 0.12, 0); e.removeFromParent(); newEnv(); }),
      miss: () => run(async () => { const e = env; if (!e) return; plane(e, 0.14, 0.14, wordTex('●', { color: '#1a1a3a', size: 120 }), 0.08, 0.009, -0.02, 0, -Math.PI / 2); await tw(0.6, k => { e.scale.set(1 - k * 0.6, 1 + k * 4, 1 - k * 0.5); e.rotation.y = k * 3; });
        await tw(0.4, k => { e.position.x = k * 0.9; e.position.y = 0.97 - k * 0.7; }); e.removeFromParent(); newEnv(); }),
    }; },

  // the Gazette: the press comes down, and out comes tomorrow's front page
  press(R) { R.view = [2.7, 3.3, 0.8, -0.2]; const sg = station(R); const run = queue(); const iron = M('#2a2a30', { metalness: 0.7, roughness: 0.4 }), brass = M('#c8a050', { metalness: 0.8, roughness: 0.3 });
    bx(sg, 1.6, 0.9, 1.0, iron, 0, 0.45, 0); for (const s of [-0.7, 0.7]) bx(sg, 0.12, 1.6, 0.12, iron, s, 1.6, -0.1); bx(sg, 1.6, 0.18, 0.4, iron, 0, 2.4, -0.1);
    const platen = new THREE.Group(); sg.add(platen); bx(platen, 1.2, 0.12, 0.8, iron, 0, 0, 0); cy(platen, 0.05, 0.05, 0.6, brass, 0, 0.36, 0, 10); platen.position.set(0, 1.75, 0);
    const wheel = add(sg, new THREE.TorusGeometry(0.3, 0.035, 8, 24), brass, 0.86, 1.3, 0.1, Math.PI / 2); for (let i = 0; i < 4; i++) { const s = bx(wheel, 0.58, 0.03, 0.03, brass, 0, 0, 0); s.rotation.z = i * Math.PI / 4; }
    const stack = new THREE.Group(); stack.position.set(-1.25, 0, 0.1); sg.add(stack); bx(stack, 0.7, 0.85, 0.9, M('#4a3020'), 0, 0.425, 0); let h = 0;
    let sheet = null; const newSheet = () => { sheet = plane(sg, 0.6, 0.8, null, 0, 0.915, 0.05, 0, -Math.PI / 2, { color: '#f2ecd8', transparent: false }); };
    newSheet();
    return { tick(dt, t) {},
      hit: w => run(async () => { const s = sheet;
        await tw(0.16, k => { platen.position.y = 1.75 - k * 0.78; wheel.rotation.z = -k * 2; }); SFX.land && SFX.land(); burst(W2(sg, new THREE.Vector3(0, 1.0, 0.4)), '#d8d0c0', 18, 1.5, 0.5, 0.08, 1);
        s.material.map = newsTex(w); s.material.color.set('#ffffff'); s.material.needsUpdate = true;
        await tw(0.3, k => { platen.position.y = 0.97 + k * 0.78; wheel.rotation.z = -2 + k * 2; });
        const from = s.position.clone(), to = new THREE.Vector3(-1.25, 0.86 + h, 0.1); h += 0.012;
        await tw(0.6, k => { s.position.lerpVectors(from, to, ease(k)); s.position.y += Math.sin(k * Math.PI) * 0.5; s.rotation.z = k * Math.PI * 2 * 0.25; });
        if (stack.children.length > 40) stack.children[1].removeFromParent(); newSheet(); }),
      miss: () => run(async () => { const s = sheet; const blot = plane(sg, 0.3, 0.3, wordTex('●', { color: '#101018', size: 120 }), 0.05, 0.92, 0.0, 0, -Math.PI / 2); await sleep(0.6); await tw(0.4, k => { s.position.x = k * 1.4; blot.position.x = 0.05 + k * 1.4; s.position.y = blot.position.y = 0.92 - k * 0.6; }); s.removeFromParent(); blot.removeFromParent(); newSheet(); }),
    }; },

  // Larkspur Blooms: whisper to a bud, and it opens
  bloom(R) { const sg = station(R); table(sg, 2.4, 1.0, '#7a5232'); const run = queue(); const COLS = R.def.pal;
    let pots = [], k0 = 0;
    const set = () => { pots.forEach(p => p.g.removeFromParent()); pots = [];
      for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(-0.9 + i * 0.45, 0.96, 0.1); sg.add(g); cy(g, 0.11, 0.08, 0.18, M('#b8643a'), 0, 0.09, 0, 14); cy(g, 0.1, 0.1, 0.02, M('#3a2a1a'), 0, 0.17, 0, 14);
        const stem = cy(g, 0.012, 0.012, 1, M('#3a8a3a'), 0, 0.18, 0, 6); stem.geometry.translate(0, 0.5, 0); stem.scale.y = 0.12;
        const head = new THREE.Group(); head.position.y = 0.3; g.add(head); const bud = sp(head, 0.045, M('#4a9a4a'), 0, 0, 0, 1, 1.5, 1);
        const col = COLS[(i + k0) % COLS.length], petals = []; for (let p = 0; p < 6; p++) { const pg = new THREE.Group(); pg.rotation.y = p / 6 * Math.PI * 2; head.add(pg); const pm = sp(pg, 0.06, M(col, { emissive: col, emissiveIntensity: 0.2 }), 0, 0, 0.06, 0.6, 0.15, 1.1); pg.rotation.x = -1.4; petals.push(pg); pm; }
        petals.forEach(p => p.scale.setScalar(0.01)); const mid = sp(head, 0.035, M('#ffd040', { emissive: '#ffb020', emissiveIntensity: 0.4 }), 0, 0.01, 0); mid.scale.setScalar(0.01);
        pots.push({ g, stem, head, bud, petals, mid, open: false }); } k0 += 2; };
    set();
    return { tick(dt, t) { pots.forEach((p, i) => { p.head.rotation.z = Math.sin(t * 1.5 + i) * 0.05; }); },
      hit: w => run(async () => { let p = pots.find(p => !p.open); if (!p) { await sleep(0.2); set(); p = pots[0]; } p.open = true;
        const tag = plane(p.g, 0.3, 0.08, wordTex(w, { color: '#3a2a1a', bg: '#fff8e8', round: 20, font: '"EB Garamond", Georgia, serif' }), 0, 0.12, 0.12, 0, 0); tag.scale.setScalar(0.01);
        await tw(0.5, k => { p.stem.scale.y = 0.12 + ease(k) * 0.28; p.head.position.y = 0.3 + ease(k) * 0.28; });
        await tw(0.5, k => { p.bud.scale.set(1 - k, 1.5 * (1 - k), 1 - k); p.petals.forEach(pg => { pg.scale.setScalar(Math.max(0.01, back(k))); pg.rotation.x = -1.4 + k * 1.05; }); p.mid.scale.setScalar(Math.max(0.01, k)); tag.scale.setScalar(Math.max(0.01, k)); });
        burst(W2(p.g, new THREE.Vector3(0, 0.6, 0)), ['#ffe0f0', '#fff6c0', '#c8ffd0'], 30, 1.6, 0.9, 0.12, -0.5);
        if (!pots.find(q => !q.open)) { await sleep(0.8); pots.forEach(q => tw(0.6, k => { q.g.position.y = 0.96 + k * 0.4; q.g.scale.setScalar(1 - k * 0.99); })); await sleep(0.7); set(); } }),
      miss: () => run(async () => { const p = pots.find(p => !p.open) || pots[0]; await tw(0.8, k => { p.head.rotation.x = Math.sin(k * Math.PI) * 0.9; }); smoke(R.g, R.g.worldToLocal(W2(p.g, new THREE.Vector3(0, 0.35, 0))), '#a89a70', 4); }),
    }; },

  // the Lamplighters' Guild: a rack of lanterns, and each word lights one
  lamps(R) { R.view = [2.75, 3.4, 0.85, -0.3]; const sg = station(R); table(sg, 2.2, 1.0, '#4a2c18'); const run = queue(); const iron = M('#1e1a24', { metalness: 0.7, roughness: 0.45 });
    bx(sg, 2.2, 0.08, 0.08, iron, 0, 2.35, -0.35); for (const s of [-1.05, 1.05]) bx(sg, 0.08, 1.45, 0.08, iron, s, 1.65, -0.35); bx(sg, 2.2, 0.06, 0.08, iron, 0, 1.75, -0.35);
    let lamps = [], set0 = 0;
    const make = () => { lamps.forEach(l => { l.g.removeFromParent(); l.lamp.free(); }); lamps = [];
      for (let i = 0; i < 8; i++) { const row = i < 4 ? 0 : 1, x = -0.75 + (i % 4) * 0.5, y = row ? 1.75 : 2.35, g = new THREE.Group(); g.position.set(x, y, -0.35); sg.add(g);
        cy(g, 0.005, 0.005, 0.1, iron, 0, -0.05, 0, 4); bx(g, 0.18, 0.02, 0.18, iron, 0, -0.1, 0); add(g, new THREE.ConeGeometry(0.13, 0.1, 4), iron, 0, -0.14, 0, Math.PI / 4);
        const glass = bx(g, 0.14, 0.2, 0.14, new THREE.MeshStandardMaterial({ color: '#c8c0b0', roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false, emissive: '#ff9a30', emissiveIntensity: 0 }), 0, -0.25, 0);
        for (const sx of [-0.08, 0.08]) for (const sz of [-0.08, 0.08]) bx(g, 0.015, 0.22, 0.015, iron, sx, -0.25, sz); bx(g, 0.18, 0.02, 0.18, iron, 0, -0.36, 0);
        const fl = halo(g, '#ffd070', 0.01, 0, -0.26, 0, 1), aura = halo(g, '#ffa040', 0.01, 0, -0.26, 0.1, 0.35); fl.renderOrder = aura.renderOrder = 5;
        const lamp = new Lamp('#ffb060', 0, 5, 2); lamp.position.set(0, -0.26, 0); g.add(lamp);
        lamps.push({ g, glass, fl, aura, lamp, lit: false }); } set0++; };
    make();
    return { tick(dt, t) { lamps.forEach((l, i) => { if (l.lit) { l.fl.scale.set(0.2 + Math.sin(t * 12 + i) * 0.02, 0.28 + Math.sin(t * 15 + i * 2) * 0.04, 1); l.g.rotation.z = Math.sin(t * 1.2 + i) * 0.03; } }); },
      hit: w => run(async () => { let l = lamps.find(l => !l.lit); if (!l) { make(); l = lamps[0]; } l.lit = true;
        // a spark flies up from your hand to the wick
        const a = W2(sg, new THREE.Vector3(0, 1.1, 0.4)), b = W2(l.g, new THREE.Vector3(0, -0.26, 0)), s = halo(R.g, '#ffe0a0', 0.25, 0, 0, 0, 1); R.g.worldToLocal(a); R.g.worldToLocal(b);
        await tw(0.35, k => { s.position.lerpVectors(a, b, k); s.position.y += Math.sin(k * Math.PI) * 0.3; }); s.removeFromParent();
        const tag = plane(l.g, 0.46, 0.11, wordTex(w, { color: '#3a2410', bg: '#f4e2b0', round: 30, font: '"EB Garamond", Georgia, serif' }), 0, -0.45, 0.12); tag.material.emissive = new THREE.Color('#ffe0a0'); tag.material.emissiveIntensity = 0.25; tag.renderOrder = 6;
        await tw(0.35, k => { l.fl.scale.setScalar(0.01 + k * 0.24); l.aura.scale.setScalar(0.01 + k * 0.75); l.glass.material.emissiveIntensity = k * 1.3; l.glass.material.color.set('#ffe0a0'); l.lamp.intensity = k * 1.4; });
        burst(W2(l.g, new THREE.Vector3(0, -0.26, 0)), ['#ffd890', '#fff6d0'], 18, 1.4, 0.6, 0.1, -0.5);
        if (!lamps.find(q => !q.lit)) { await sleep(1.0); flash(W2(sg, new THREE.Vector3(0, 2, 0)), '#ffc060', 8, 0.6); await sleep(0.6); make(); } }),
      miss: () => run(async () => { const l = lamps.find(l => !l.lit) || lamps[0]; smoke(R.g, R.g.worldToLocal(W2(l.g, new THREE.Vector3(0, -0.2, 0))), '#9a92a0', 10); await tw(0.6, k => { l.g.rotation.z = Math.sin(k * 25) * 0.15 * (1 - k); }); }),
    }; },

  // the Hushless Library: each book flies to its place on the shelf
  books(R) { R.view = [2.9, 3.9, 1.05, -0.4]; const sg = station(R); const run = queue(); const pal = R.def.pal, rows = 5;
    // the shelf behind the station, with a gap row to fill
    bx(sg, 2.6, 3.0, 0.06, M('#3a2414'), 0, 1.5, -0.75); for (const ex of [-1.3, 1.3]) bx(sg, 0.08, 3.0, 0.5, M('#4a2c18'), ex, 1.5, -0.55);
    for (let r = 0; r < rows; r++) bx(sg, 2.6, 0.04, 0.48, M('#5a3820'), 0, 0.35 + r * 0.58, -0.55);
        // shelves start half full; empty slots on the middle shelf
    const slots = []; for (let i = 0; i < 26; i++) slots.push(new THREE.Vector3(-1.15 + i * 0.09, 0.35 + 2 * 0.58 + 0.2, -0.55));
    for (const r of [0, 1, 3, 4]) { const sh = new THREE.Group(); sh.position.set(0, r * 0.58 + 0.06, -0.55); sg.add(sh); const tmp = new THREE.Group(); books(tmp, 1, 2.5, pal); tmp.children.forEach(c => { if (c.isInstancedMesh) sh.add(c.clone()); }); }
    // a little book cart
    const cart = new THREE.Group(); cart.position.set(0.15, 0, 0.35); sg.add(cart); bx(cart, 0.9, 0.06, 0.45, M('#5a3a22'), 0, 0.7, 0); bx(cart, 0.9, 0.06, 0.45, M('#5a3a22'), 0, 0.3, 0); for (const sx of [-0.42, 0.42]) { bx(cart, 0.04, 0.6, 0.04, M('#3a2414'), sx, 0.5, 0.2); bx(cart, 0.04, 0.6, 0.04, M('#3a2414'), sx, 0.5, -0.2); cy(cart, 0.06, 0.06, 0.03, M('#1a1a1a'), sx, 0.06, 0, 12).rotation.x = Math.PI / 2; }
    let n = 0, pile = []; const fillCart = () => { pile.forEach(b => b.removeFromParent()); pile = []; for (let i = 0; i < 8; i++) { const b = new THREE.Group(), c = pal[(i + n) % pal.length]; bx(b, 0.08, 0.3, 0.22, M(c), 0, 0, 0); bx(b, 0.075, 0.28, 0.2, M('#f0e8d4'), -0.006, 0, 0); b.position.set(-0.36 + i * 0.1, 0.89, 0); b.rotation.z = (i % 3 - 1) * 0.06; cart.add(b); pile.push(b); } };
    fillCart();
    return { tick(dt, t) {},
      hit: w => run(async () => { if (!pile.length) fillCart(); const b = pile.pop(); const wp = new THREE.Vector3(); b.getWorldPosition(wp); sg.worldToLocal(wp); b.removeFromParent(); sg.add(b); b.position.copy(wp); b.rotation.set(0, 0, 0);
        const sp2 = plane(b, 0.24, 0.06, wordTex(w, { color: '#f4d890', font: 'Cinzel, Georgia, serif', w: 512, h: 96 }), 0.041, 0, 0, Math.PI / 2, 0); sp2.rotation.z = Math.PI / 2; sp2.material.emissive = new THREE.Color('#ffd070'); sp2.material.emissiveIntensity = 0.4;
        const to = slots[n % slots.length].clone(); n++; if (n % slots.length === 0) setTimeout(() => { sg.children.filter(c => c.userData.shelved).forEach(c => c.removeFromParent()); }, 1500);
        const from = b.position.clone(), lift = new THREE.Vector3(from.x, 1.6, 0.6);
        await tw(0.35, k => { b.position.lerpVectors(from, lift, ease(k)); b.rotation.y = -k * Math.PI * 0.25; b.rotation.x = Math.sin(k * Math.PI) * 0.3; });
        await tw(0.5, k => { b.position.lerpVectors(lift, to, ease(k)); b.rotation.y = -Math.PI * 0.25 - k * Math.PI * 0.25; b.rotation.x = 0; b.position.z += (1 - k) * 0.2; });
        b.rotation.set(0, -Math.PI / 2, 0); b.userData.shelved = true; burst(W2(sg, to), ['#ffe8a0', '#ffffff'], 16, 1, 0.5, 0.08, 0); }),
      miss: () => run(async () => { const b = pile[pile.length - 1]; if (!b) return; const p0 = b.position.clone(); await tw(1.0, k => { b.position.set(p0.x + Math.sin(k * 12) * 0.2, p0.y + Math.sin(k * Math.PI) * 0.5, p0.z + Math.cos(k * 9) * 0.15); b.rotation.z = Math.sin(k * 30) * 0.5; }); b.position.copy(p0); b.rotation.z = 0; }),
    }; },

  // Fennimore's: fill a bottle, label it, cork it, rack it
  bottles(R) { R.view = [2.55, 3.1, 0.6, -0.25]; const sg = station(R); table(sg, 2.2, 1.0, '#3a2a1a'); const run = queue(); const COLS = R.def.pal;
    // a copper still with a spout over the bottle
    const cu = M('#c8743a', { metalness: 0.8, roughness: 0.3 }); sp(sg, 0.24, cu, 0.78, 1.22, 0.05); cy(sg, 0.05, 0.05, 0.3, cu, 0.78, 1.52, 0.05, 10);
    const sp1 = cy(sg, 0.022, 0.022, 0.62, cu, 0.38, 1.38, 0.1, 8); sp1.rotation.z = 1.15;
    const glow = halo(sg, COLS[0], 0.8, 0.78, 1.22, 0.05, 0.4);
    const rack = []; for (let i = 0; i < 8; i++) rack.push(new THREE.Vector3(-0.95 + i * 0.2, 1.33, -0.4)); bx(sg, 2.0, 0.05, 0.25, M('#4a2c18'), 0, 1.3, -0.4); for (const s of [-1, 1]) bx(sg, 0.05, 0.7, 0.25, M('#4a2c18'), s, 1.3, -0.4);
    let bottle = null, n = 0, racked = [];
    const newBottle = () => { const g = new THREE.Group(); g.position.set(0.05, 0.96, 0.15); sg.add(g); const glass = new THREE.MeshPhysicalMaterial({ color: '#e8f4ff', roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.45 });
      cy(g, 0.09, 0.1, 0.24, glass, 0, 0.12, 0, 20); sp(g, 0.09, glass, 0, 0.24, 0, 1, 0.5, 1); cy(g, 0.03, 0.035, 0.1, glass, 0, 0.32, 0, 12);
      const liq = cy(g, 0.085, 0.095, 1, M(COLS[n % COLS.length], { emissive: COLS[n % COLS.length], emissiveIntensity: 0.6, roughness: 0.2 }), 0, 0.005, 0, 20); liq.geometry.translate(0, 0.5, 0); liq.scale.y = 0.001;
      g.scale.setScalar(0.01); tw(0.3, k => g.scale.setScalar(Math.max(0.01, back(k)))); bottle = { g, liq, col: COLS[n % COLS.length] }; };
    newBottle();
    return { tick(dt, t) { glow.material.opacity = 0.3 + Math.sin(t * 3) * 0.1; },
      hit: w => run(async () => { const b = bottle; n++; glow.material.color.set(b.col);
        const drip = []; for (let i = 0; i < 6; i++) drip.push(sp(sg, 0.018, M(b.col, { emissive: b.col, emissiveIntensity: 1 }), 0.12, 1.25, 0.15));
        await tw(0.6, k => { b.liq.scale.y = Math.max(0.001, k * 0.23); drip.forEach((d2, i) => { const q = (k * 3 + i / 6) % 1; d2.position.set(0.12, 1.25 - q * 0.2, 0.15); }); }); drip.forEach(d2 => d2.removeFromParent());
        const lab = plane(b.g, 0.2, 0.1, wordTex(w, { color: '#2a1a10', bg: '#f4ead0', border: '#8a6a3a', font: '"EB Garamond", Georgia, serif', w: 384, h: 160 }), 0, 0.12, 0.101); lab.scale.setScalar(0.01);
        const cork = cy(b.g, 0.032, 0.028, 0.05, M('#a07a50'), 0, 0.6, 0, 10); await tw(0.3, k => { lab.scale.setScalar(Math.max(0.01, back(k))); cork.position.y = 0.6 - k * 0.2; });
        burst(W2(b.g, new THREE.Vector3(0, 0.4, 0)), [b.col, '#ffffff'], 26, 1.6, 0.7, 0.1, -0.3);
        const spot = rack[racked.length % rack.length]; if (racked.length >= rack.length) { racked.shift().removeFromParent(); }
        const from = b.g.position.clone(); await tw(0.5, k => { b.g.position.lerpVectors(from, spot, ease(k)); b.g.position.y += Math.sin(k * Math.PI) * 0.3; b.g.scale.setScalar(1 - k * 0.35); }); racked.push(b.g);
        newBottle(); }),
      miss: () => run(async () => { const b = bottle; await tw(0.4, k => { b.liq.scale.y = k * 0.3; }); burst(W2(b.g, new THREE.Vector3(0, 0.4, 0)), ['#b0ffd0', '#e0fff0'], 40, 2.2, 0.8, 0.14, -0.5); smoke(sg, new THREE.Vector3(0.05, 1.4, 0.15), '#9aff9a', 6); SFX.pop && SFX.pop(); await tw(0.4, k => { b.liq.scale.y = Math.max(0.001, 0.3 * (1 - k)); }); }),
    }; },

  // Tock's Toyworks: engrave the key, wind it up, and the toy marches off
  toys(R) { const sg = station(R); table(sg, 2.4, 1.1, '#7a4a2a'); const run = queue(); const COLS = R.def.pal;
    const line = []; let toy = null, n = 0;
    const KIND = ['soldier', 'robot', 'bear', 'duck'];
    const make = () => { const g = new THREE.Group(), kind = KIND[n % 4], c = COLS[n % COLS.length]; g.position.set(0.3, 0.96, 0.2); sg.add(g); const parts = {};
      if (kind === 'soldier') { cy(g, 0.06, 0.06, 0.16, M(c), 0, 0.17, 0, 12); sp(g, 0.05, M('#f0c8a0'), 0, 0.3, 0); cy(g, 0.05, 0.05, 0.1, M('#1a1a2a'), 0, 0.38, 0, 12); for (const s of [-1, 1]) { const lg = bx(g, 0.035, 0.1, 0.035, M('#1a1a2a'), s * 0.03, 0.05, 0); (parts.legs = parts.legs || []).push(lg); const ar = bx(g, 0.03, 0.12, 0.03, M(c), s * 0.08, 0.18, 0); (parts.arms = parts.arms || []).push(ar); } }
      else if (kind === 'robot') { bx(g, 0.14, 0.16, 0.1, M('#a8b0c0', { metalness: 0.7, roughness: 0.3 }), 0, 0.18, 0); bx(g, 0.1, 0.09, 0.09, M('#c0c8d8', { metalness: 0.7, roughness: 0.3 }), 0, 0.32, 0); for (const s of [-1, 1]) { sp(g, 0.015, M(c, { emissive: c, emissiveIntensity: 1 }), s * 0.025, 0.33, 0.046); const lg = bx(g, 0.04, 0.1, 0.04, M('#6a7080', { metalness: 0.7 }), s * 0.035, 0.05, 0); (parts.legs = parts.legs || []).push(lg); const ar = bx(g, 0.03, 0.12, 0.03, M('#6a7080', { metalness: 0.7 }), s * 0.09, 0.18, 0); (parts.arms = parts.arms || []).push(ar); } cy(g, 0.004, 0.004, 0.06, M('#333'), 0, 0.4, 0, 4); sp(g, 0.015, M(c, { emissive: c, emissiveIntensity: 1 }), 0, 0.44, 0); }
      else if (kind === 'bear') { const b = M('#b8783a'); sp(g, 0.08, b, 0, 0.15, 0, 1, 1.1, 0.9); sp(g, 0.06, b, 0, 0.28, 0); for (const s of [-1, 1]) { sp(g, 0.022, b, s * 0.045, 0.33, 0); const lg = sp(g, 0.03, b, s * 0.04, 0.05, 0.02); (parts.legs = parts.legs || []).push(lg); const ar = sp(g, 0.028, b, s * 0.085, 0.17, 0, 1, 1.5, 1); (parts.arms = parts.arms || []).push(ar); } sp(g, 0.025, M('#e8c8a0'), 0, 0.27, 0.05); add(g, new THREE.TorusGeometry(0.04, 0.01, 6, 14), M(c), 0, 0.22, 0.03, 0, Math.PI / 2.5); }
      else { const y = M('#f0d040'); sp(g, 0.08, y, 0, 0.1, 0, 1.2, 0.8, 1); sp(g, 0.05, y, 0, 0.2, 0.05); add(g, new THREE.ConeGeometry(0.02, 0.05, 8), M('#ff8a20'), 0, 0.2, 0.11, 0, Math.PI / 2); for (const s of [-1, 1]) { sp(g, 0.01, M('#111'), s * 0.025, 0.22, 0.09); const ar = sp(g, 0.04, y, s * 0.08, 0.11, -0.01, 0.4, 0.6, 1); (parts.arms = parts.arms || []).push(ar); } bx(g, 0.2, 0.02, 0.22, M(c), 0, 0.01, 0); }
      const key = new THREE.Group(); key.position.set(0, 0.18, -0.08); g.add(key); const br = M('#d8b050', { metalness: 0.9, roughness: 0.25 }); cy(key, 0.008, 0.008, 0.08, br, 0, 0, -0.04, 6).rotation.x = Math.PI / 2; add(key, new THREE.TorusGeometry(0.035, 0.009, 6, 16), br, 0, 0, -0.1);
      g.scale.setScalar(0.01); tw(0.35, k => g.scale.setScalar(Math.max(0.01, back(k)) * 1.6)); toy = { g, parts, key }; };
    make();
    return { tick(dt, t) { if (toy) toy.key.rotation.z += dt * 0.5; },
      hit: w => run(async () => { const T = toy; n++;
        const tag = plane(T.key, 0.22, 0.05, wordTex(w, { color: '#3a2a10', bg: '#f0d890', round: 24, font: 'Cinzel, Georgia, serif', w: 512, h: 112 }), 0, 0.06, -0.1, Math.PI); tag.scale.setScalar(0.01);
        await tw(0.3, k => tag.scale.setScalar(Math.max(0.01, back(k))));
        await tw(0.5, k => { T.key.rotation.z = k * Math.PI * 4; }); SFX.coin && SFX.coin();
        // it springs to life: a hop, a twirl, then it marches to the end of the line
        await tw(0.5, k => { T.g.position.y = 0.96 + Math.sin(k * Math.PI) * 0.25; T.g.rotation.y = k * Math.PI * 2; });
        const from = T.g.position.clone(), slot = line.length, to = new THREE.Vector3(-1.0 + (slot % 6) * 0.18, 0.96, -0.3); let s = 0;
        await tw(1.0, k => { s += 0.25; T.g.position.lerpVectors(from, to, k); T.g.position.y = 0.96 + Math.abs(Math.sin(s)) * 0.03; T.g.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) * (k < 0.9 ? 1 : 0);
          (T.parts.legs || []).forEach((l, i) => l.rotation.x = Math.sin(s + i * Math.PI) * 0.6); (T.parts.arms || []).forEach((a, i) => a.rotation.x = Math.sin(s + i * Math.PI + Math.PI) * 0.8); T.key.rotation.z += 0.3; });
        T.g.rotation.y = 0; tw(0.3, k => T.g.scale.setScalar(1.6 - k * 0.6));
        burst(W2(sg, to.clone().setY(1.2)), ['#ffe0a0', '#ffffff'], 14, 1, 0.5, 0.08, 0);
        line.push(T.g); if (line.length > 6) line.shift().removeFromParent(); line.forEach((g, i) => g.position.x = -1.0 + i * 0.18);
        make(); }),
      miss: () => run(async () => { const T = toy; await tw(0.25, k => { T.g.rotation.z = k * 1.4; }); SFX.wrong && 0; await sleep(0.5); await tw(0.4, k => { T.g.rotation.z = 1.4 * (1 - k); T.g.position.y = 0.96 + Math.sin(k * Math.PI) * 0.1; }); }),
    }; },
};

// ------------------------------------------------------------------ in and out
export function initRooms(e, w, p, cb) {
  E = e; W = w; P = p; CB = cb;
  const g0 = W.groundAt, c0 = W.collide, d0 = W.districtAt;
  const inside = (x, z) => IN.room && Math.abs(x - O.x) < IN.room.w / 2 + 2 && Math.abs(z - O.z) < IN.room.d / 2 + 2;
  W.groundAt = (x, z, y) => inside(x, z) ? O.y : g0(x, z, y);
  W.collide = (p2, r, y) => IN.room ? roomCollide(p2, r) : c0(p2, r, y);
  W.districtAt = (x, z, y) => IN.room ? IN.room.lot.name : d0(x, z, y);
  // keep the camera inside the walls
  W.camBox = (tx, ty, tz, cx, cy2, cz) => { const R = IN.room; if (!R) return null; const m = 0.25;
    const x0 = O.x - R.w / 2 + m, x1 = O.x + R.w / 2 - m, z0 = O.z - R.d / 2 + m, z1 = O.z + R.d / 2 - m, y0 = O.y + 0.3, y1 = O.y + R.h - 0.35;
    let k = 1; const dx = cx - tx, dy = cy2 - ty, dz = cz - tz;
    if (dx > 0 && cx > x1) k = Math.min(k, (x1 - tx) / dx); if (dx < 0 && cx < x0) k = Math.min(k, (x0 - tx) / dx);
    if (dz > 0 && cz > z1) k = Math.min(k, (z1 - tz) / dz); if (dz < 0 && cz < z0) k = Math.min(k, (z0 - tz) / dz);
    if (dy > 0 && cy2 > y1) k = Math.min(k, (y1 - ty) / dy);
    k = Math.max(0.05, k); let ox = tx + dx * k, oy = ty + dy * k, oz = tz + dz * k;
    // squeezed against a wall: rise up and look down over your shoulder, rather than sit inside your hair
    // squeezed against a wall: swing round toward the middle of the room, rather than sit inside your hair
    const hd = Math.hypot(ox - tx, oz - tz), hw = Math.hypot(dx, dz);
    if (hd < 2.2 && hw > 2.4) { let ux = O.x - tx, uz = O.z - tz; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      let h = hw; if (ux > 0) h = Math.min(h, (x1 - tx) / ux); if (ux < 0) h = Math.min(h, (x0 - tx) / ux); if (uz > 0) h = Math.min(h, (z1 - tz) / uz); if (uz < 0) h = Math.min(h, (z0 - tz) / uz);
      const f = Math.min(1, (2.2 - hd) / 1.2), sy = Math.min(y1, ty + dy * Math.max(h, 0.1) / hw + 0.4);
      ox += (tx + ux * h - ox) * f; oz += (tz + uz * h - oz) * f; oy += (sy - oy) * f; }
    return [ox, oy, oz]; };
  E.onUpdate((dt, t) => { const R = IN.room; if (!R) return; R.tickers.forEach(f => f(dt, t)); R.rig && R.rig.tick(dt, t); (R.people || []).forEach(p => p.tick(dt, t)); });
}
function roomCollide(p, r) {
  const R = IN.room, lx = p.x - O.x, lz = p.z - O.z, m = r + 0.15;
  let x = Math.max(-R.w / 2 + m, Math.min(R.w / 2 - m, lx)), z = Math.max(-R.d / 2 + m, Math.min(R.d / 2 - m, lz));
  for (const s of R.solids) { const dx = x - s.x, dz = z - s.z, ox = s.hw + r - Math.abs(dx), oz = s.hd + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz; } }
  p.x = x + O.x; p.z = z + O.z;
}

// step inside: build the room, bring the keeper in, put you just inside the door
export async function enterRoom(id, door, keeperId) {
  if (IN.room) leaveNow();
  const R = build(id); IN.room = R; E.scene.add(R.g);
  W.root.visible = false; saved = { lanterns: W.lanterns, door, fog: W.fog.density };
  W.lanterns = R.lanterns.slice(); W.inside = true;
  const hemi = E.scene.children.find(o => o.isHemisphereLight); saved.hemi = hemi && [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity]; saved.moon = W.moon.intensity;
  if (hemi) { hemi.color.set('#ffdcb8'); hemi.groundColor.set('#3a2418'); hemi.intensity = 0.75; } W.moon.intensity = 0;
  if (keeperId && CB.npc) { const n = CB.npc(keeperId); if (n) { R.keeperId = keeperId; R.keeperWas = { home: n.home.slice(), x: n.x, z: n.z, ry: n.ry }; CB.moveNPC(keeperId, O.x + R.keeper.x, O.z + R.keeper.z, 0, false); } }
  P.place(O.x, O.z + R.d / 2 - 2.6, Math.PI);
  folk(R);
  return R;
}
function leaveNow() {
  const R = IN.room; if (!R) return;
  R.gone = true; (R.people || []).forEach(p => { p.root.removeFromParent(); p.root.dispose && p.root.dispose(); });
  if (R.keeperId) { const w = R.keeperWas; CB.moveNPC(R.keeperId, w.x, w.z, w.ry, false); const n = CB.npc(R.keeperId); n.home = w.home; }
  const lamps = []; const keep = new Set(Object.values(texCache)); keep.add(GT);
  R.g.traverse(o => { if (o.isLamp) lamps.push(o); if (o.geometry) o.geometry.dispose(); for (const mt of o.material ? [].concat(o.material) : []) { for (const k in mt) { const t = mt[k]; if (t && t.isTexture && !keep.has(t)) t.dispose(); } if (!Object.values(mats).includes(mt)) mt.dispose(); } }); lamps.forEach(l => l.free());
  R.g.removeFromParent(); IN.room = null;
  W.root.visible = true; W.lanterns = saved.lanterns; W.inside = false;
  const hemi = E.scene.children.find(o => o.isHemisphereLight); if (hemi && saved.hemi) { hemi.color.setHex(saved.hemi[0]); hemi.groundColor.setHex(saved.hemi[1]); hemi.intensity = saved.hemi[2]; } W.moon.intensity = saved.moon;
}
export function leaveRoom() { const d = saved && saved.door; leaveNow(); if (d) { const ry = d.ry || 0; P.place(d.x + Math.sin(ry) * 1.6, d.z + Math.cos(ry) * 1.6, ry); } }

// what you can do in here: the door, the counter, the work station
export function roomSpots() {
  const R = IN.room; if (!R) return []; const out = [], lx = P.pos.x - O.x, lz = P.pos.z - O.z, dist = v => Math.hypot(v.x - lx, v.z - lz);
  const dd = dist(R.door); if (dd < 1.25) out.push({ d: dd, label: 'Step back outside', icon: '🚪', run: () => CB.leave() });
  const k = R.lot.kind;
  for (const s of R.acts || []) { const dv = dist(s); if (dv < s.r) out.push({ d: dv, label: s.label, icon: s.icon, run: () => CB.home && CB.home(s.act) }); }
  if ((k === 'shop' || k === 'both') && dist(R.counter) < 1.8) out.push({ d: dist(R.counter) + 0.3, label: `Browse the shelves`, icon: '🛍', run: () => CB.shop(R.id) });
  if (R.rig && dist(R.station) < 1.8) out.push({ d: dist(R.station), label: 'Work a shift here', icon: '✒️', run: () => CB.job(R.id) });
  return out;
}
// a shift at the station: stand at it, frame it, and send each word to the rig
export function workRig(id) { const R = IN.room; if (!R || R.id !== id || !R.rig) return null;
  return { begin() { P.place(O.x + R.station.x, O.z + R.station.z, -Math.PI / 2); P.lookAt = R.frame(); P.root.visible = false; }, end() { P.root.visible = true; P.lookAt = null; P.snapCamera && P.snapCamera(); }, hit: w => { floatWord(R, w); R.rig.hit(w); }, miss: () => R.rig.miss() }; }
// the word you just spelled, glowing gold, rising over the work and fading away
function floatWord(R, w) {
  const t = wordTex(w, { color: '#fff4d0', glow: '#ffb040', stroke: 'rgba(60,30,0,.55)', font: '"Cinzel Decorative", Cinzel, Georgia, serif', w: 768, h: 160 });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); s.renderOrder = 10;
  const ar = 768 / 160, h = 0.24; s.scale.set(h * ar * 0.1, h * 0.1, 1); R.sg.add(s); s.position.set(0, (R.view ? R.view[2] : 0.45) + 1.1, 0.4);
  const y0 = s.position.y; tw(1.8, k => { const g = k < 0.2 ? back(k / 0.2) : 1; s.scale.set(h * ar * g, h * g, 1); s.position.y = y0 + k * 0.35; s.material.opacity = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35; }).then(() => { s.removeFromParent(); t.dispose(); });
}

// ------------------------------------------------------------------ other shoppers
// Townsfolk browsing the shelves, sitting at the tables, reading. They walk the clear middle of the room between spots.
const FOLK = [['towns-f', '#a84a6a', '#6a3a1a'], ['towns-m', '#3a6a8a', '#2a2420'], ['kid-a', '#e8a040'], ['kid-c', '#4a9a6a'], ['stu-a', '#8a4ab0'], ['stu-b', '#c8503a'],
  ['gus', '#5a6a3a'], ['mibs', '#d87aa0'], ['cordelia', '#6a2a4a'], ['stu-d', '#2a7a8a'], ['stu-c', '#7a5aa0'], ['mom', '#b86a3a', '#3a2416'], ['dad', '#3a4a6a', '#8a8a90']];
let folkN = 0;
async function folk(R) { if (R.def.home) return;
  const n = R.def.big ? 3 : 2, people = R.people = [];
  const free = (sp2) => !R.solids.some(s => Math.abs(sp2.x - s.x) < s.hw + 0.35 && Math.abs(sp2.z - s.z) < s.hd + 0.35);
  const spots = R.browse.filter(free), seats = (R.seats || []).slice();
  const reading = R.def.feat && R.def.feat.includes('tallshelves');
  for (let i = 0; i < n; i++) {
    const F = FOLK[(folkN++ * 5 + R.id.length) % FOLK.length];
    const sit = seats.length && i === n - 1 ? seats.splice((i * 7) % seats.length, 1)[0] : null;
    const at = sit || spots.splice((i * 3 + R.id.length) % Math.max(1, spots.length), 1)[0]; if (!at) break;
    makeVRMPerson(ART + 'vrm/' + F[0] + '.vrm?v=2', { smile: 0.3, texMax: 512 }).then(root => {
      if (R.gone) { root.dispose && root.dispose(); return; }
      const m = root.userData.model; tint(m, /Tops|Onepiece/, F[1]); if (F[2]) tint(m, /Hair/i, F[2]);
      const A = root.userData.A, me = { root, x: at.x, z: at.z, ry: at.ry, path: [], wait: 4 + Math.random() * 6, sit: !!sit };
      root.position.set(O.x + at.x, O.y, O.z + at.z); root.rotation.y = at.ry; R.g.parent && E.scene.add(root);
      if (sit) { A.sit = 1; A.talk = i % 2; } else if (reading && i === 0) { A.gesture = 'read'; A.tilt = -0.35; }
      me.tick = (dt, t) => {
        if (!me.sit && !A.gesture) {
          if (me.path.length) { const [tx, tz] = me.path[0], dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz);
            if (d < 0.08) { me.path.shift(); if (!me.path.length) { A.speed = 0; me.ry = me.goal.ry; me.wait = 5 + Math.random() * 8; } }
            else { const sp3 = 1.1; me.x += dx / d * Math.min(d, sp3 * dt); me.z += dz / d * Math.min(d, sp3 * dt); me.ry = turnTo(me.ry, Math.atan2(dx, dz), dt * 6); A.speed = sp3; } }
          else { me.wait -= dt; A.look = Math.sin(t * 0.4 + me.x) * 0.6;
            if (me.wait < 0) { const goals = R.browse.filter(b => free(b) && !people.some(p => p !== me && Math.hypot(p.x - b.x, p.z - b.z) < 0.9)); const g = goals[(Math.random() * goals.length) | 0];
              if (g) { me.goal = g; const lane = x => Math.sign(x || 1) * 1.1; me.path = [[lane(me.x), me.z], [lane(g.x), g.z], [g.x, g.z]]; } else me.wait = 4; } } }
        root.position.set(O.x + me.x, O.y, O.z + me.z); if (!me.path.length && !me.sit) me.ry = turnTo(me.ry, me.goal ? me.goal.ry : at.ry, dt * 3); root.rotation.y = me.ry;
        root.tick(dt, t); };
      people.push(me);
    }).catch(e => console.warn('shopper', e));
  }
}
function turnTo(a, b, k) { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); }
