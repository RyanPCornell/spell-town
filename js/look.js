// The player's look: a VRoid base, recoloured hair / eyes / clothes, and everything worn on top
// (hats, glasses, capes, wings, scarves, auras, a wand). Wearables are built in code and parented to bones.
import * as THREE from 'three';
import { ART } from './cfg.js';
import { makeVRMPerson } from './vrm.js';
import { glowTex } from './build.js';
import { MODELS as WEAR, makeWand as sculptWand, makeAura as sculptAura } from './wear.js';

export const BASES = [
  { id: 'kid-c', label: 'Bob & Bangs' }, { id: 'kid-a', label: 'Long Braids' }, { id: 'kid-b', label: 'Short & Neat' }, { id: 'kid-d', label: 'Curly Top' },
  { id: 'stu-a', label: 'Classic' }, { id: 'stu-b', label: 'Bookish' }, { id: 'stu-c', label: 'Ponytail' }, { id: 'stu-d', label: 'Tousled' },
];
export const HAIR = ['#1a1412', '#3e2416', '#6a3a1e', '#a0442a', '#c8783a', '#e8c070', '#f2e6c8', '#d8d8e0', '#e870a8', '#8a5ad8', '#3ab0c8', '#2a5ad8', '#d83a3a', '#4ab060'];
export const EYES = ['#3a2a1a', '#6a4a2a', '#4e9a5a', '#3a7ac8', '#7a5ac8', '#c89a2a', '#c83a6a', '#2aa8a8'];
export const CLOTH = ['#b8282e', '#e8a82a', '#4a7a3a', '#1f8a86', '#2a6ad8', '#6a4ab0', '#d87aa0', '#e8e8f0', '#2a2830', '#a8743a', '#1a2a6a', '#f07a5a'];

// ---------------------------------------------------------------- recolouring a texture (keeps folds and seams)
// kept per original texture (a WeakMap), so when a person is thrown away their recoloured copies go with them
const cache = new WeakMap();
function recolor(tex, hex, pattern) {
  const key = hex + (pattern || ''); let mine = cache.get(tex); if (!mine) cache.set(tex, mine = new Map()); if (mine.has(key)) return mine.get(key);
  const img = tex.image, w = img.width, h = img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h), px = d.data;
  let sum = 0, n = 0; for (let i = 0; i < px.length; i += 16) if (px[i + 3] > 8) { sum += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; n++; }
  const mean = n ? sum / n / 255 : 0.5, c = new THREE.Color(hex).convertLinearToSRGB();
  for (let i = 0; i < px.length; i += 4) { const l = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255, k = Math.min(1.3, Math.max(0.22, 0.88 + (l - mean) * 1.5));
    px[i] = Math.min(255, c.r * 255 * k); px[i + 1] = Math.min(255, c.g * 255 * k); px[i + 2] = Math.min(255, c.b * 255 * k); }
  g.putImageData(d, 0, 0);
  if (pattern) paintPattern(g, w, h, pattern, hex);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.channel = tex.channel;
  mine.set(key, t); return t;
}
function paintPattern(g, w, h, p, hex) {
  g.save(); g.globalCompositeOperation = 'source-atop'; const u = Math.max(w, h) / 64;
  if (p === 'stars') { g.fillStyle = 'rgba(255,240,180,.9)'; for (let k = 0; k < 260; k++) { const x = Math.random() * w, y = Math.random() * h, r = u * (0.3 + Math.random() * 0.5); g.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2, rr = j % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } }
  if (p === 'stripes') { g.fillStyle = 'rgba(245,245,250,.85)'; for (let y = 0; y < h; y += u * 3) g.fillRect(0, y, w, u * 1.3); }
  if (p === 'plaid') { g.fillStyle = 'rgba(20,30,20,.35)'; for (let y = 0; y < h; y += u * 4) g.fillRect(0, y, w, u * 1.5); for (let x = 0; x < w; x += u * 4) g.fillRect(x, 0, u * 1.5, h); g.fillStyle = 'rgba(240,210,90,.5)'; for (let y = u; y < h; y += u * 8) g.fillRect(0, y, w, u * 0.3); for (let x = u; x < w; x += u * 8) g.fillRect(x, 0, u * 0.3, h); }
  if (p === 'dots') { const C = ['#ffffff', '#ffe060', '#60c0ff', '#ff70a0']; for (let k = 0; k < 400; k++) { g.fillStyle = C[k % 4]; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, u * 0.6, 0, 7); g.fill(); } }
  if (p === 'shine') { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,220,.5)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,230,150,.5)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  if (p === 'rainbow') { const C = ['#ff5a5a', '#ffa040', '#ffe050', '#60d070', '#50a0ff', '#9a6aff']; g.globalCompositeOperation = 'multiply'; for (let y = 0, k = 0; y < h; y += u * 3, k++) { g.fillStyle = C[k % 6]; g.fillRect(0, y, w, u * 3); } }
  if (p === 'dashiki') { g.strokeStyle = 'rgba(255,230,120,.9)'; g.lineWidth = u * 0.6; for (let y = 0; y < h; y += u * 6) { g.beginPath(); for (let x = 0; x < w; x += u * 2) g.lineTo(x, y + (x / u % 4 < 2 ? 0 : u * 1.5)); g.stroke(); } }
  g.restore();
}
export function tint(model, re, hex, pattern) {
  model.traverse(m => { if (!m.isMesh) return; (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => {
    if (!re.test(mt.name) || !mt.map) return; mt.userData.orig = mt.userData.orig || mt.map;
    const t = hex ? recolor(mt.userData.orig, hex, pattern) : mt.userData.orig; mt.map = t; if (mt.shadeMultiplyTexture !== undefined) mt.shadeMultiplyTexture = t; mt.needsUpdate = true; }); });
}

// ---------------------------------------------------------------- the avatar
export async function makeAvatar(look) {
  const p = await makeVRMPerson(ART + 'vrm/' + look.base + '.vrm?v=1', { smile: 0.3 });
  const U = p.userData, vrm = U.vrm;
  // rest-pose anchors (model space), measured before any animation runs
  vrm.scene.updateMatrixWorld(true);
  const bonePos = n => { const b = vrm.humanoid.getRawBoneNode(n); return b ? b.getWorldPosition(new THREE.Vector3()) : null; };
  const box = new THREE.Box3().setFromObject(vrm.scene);
  const head = bonePos('head'), neck = bonePos('neck'), chest = bonePos('upperChest') || bonePos('chest'), le = bonePos('leftEye'), re = bonePos('rightEye');
  const eye = le && re ? le.clone().add(re).multiplyScalar(0.5) : head.clone().add(new THREE.Vector3(0, 0.07, 0.08));
  U.anchors = { top: new THREE.Vector3(head.x, box.max.y, head.z), head, neck, chest, eye, height: box.max.y };
  U.rest = {}; for (const n of ['head', 'neck', 'upperChest', 'chest', 'rightHand', 'hips']) { const b = vrm.humanoid.getRawBoneNode(n); if (b) U.rest[n] = b.matrixWorld.clone(); }
  U.worn = {};
  applyLook(p, look);
  return p;
}
export function applyLook(p, look) {
  const m = p.userData.model;
  tint(m, /Hair/i, look.hair); tint(m, /Iris/i, look.eyes);
  tint(m, /Tops|Onepiece/, look.top, look.topPattern); tint(m, /Bottoms/, look.bottom, look.bottomPattern);
  if (look.shoes) tint(m, /Shoes/, look.shoes);
}
// parent a mesh to a bone so it sits where `pos` is in the rest pose (model space)
function attachRest(p, bone, mesh, pos, rot = new THREE.Euler()) {
  const U = p.userData, b = U.vrm.humanoid.getRawBoneNode(bone) || U.vrm.humanoid.getRawBoneNode('head'), R = U.rest[bone] || U.rest.head;
  const want = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(rot), mesh.scale.clone());
  new THREE.Matrix4().copy(R).invert().multiply(want).decompose(mesh.position, mesh.quaternion, mesh.scale);
  b.add(mesh); return mesh;
}

// ---------------------------------------------------------------- wearables
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
const mk = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
function group(...ch) { const g = new THREE.Group(); ch.forEach(c => g.add(c)); return g; }
const MODELS = {
  // head (origin = top of the head)
  wizard: c => { const g = group(mk(new THREE.ConeGeometry(0.17, 0.42, 20), M(c), 0, 0.17, -0.02), mk(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 24), M(c), 0, -0.04, 0)); g.children[0].rotation.x = -0.15;
    for (let k = 0; k < 6; k++) g.add(mk(new THREE.OctahedronGeometry(0.018), M('#ffe080', { emissive: '#ffd060', emissiveIntensity: 1.5 }), Math.cos(k) * 0.11, 0.05 + k * 0.045, Math.sin(k) * 0.1)); return g; },
  witch: c => group(mk(new THREE.ConeGeometry(0.15, 0.36, 18), M(c), 0, 0.15, 0), mk(new THREE.CylinderGeometry(0.3, 0.3, 0.015, 28), M(c), 0, -0.04, 0), mk(new THREE.CylinderGeometry(0.152, 0.152, 0.04, 18), M('#8a2a9a'), 0, -0.01, 0), mk(new THREE.BoxGeometry(0.05, 0.035, 0.01), M('#e8c040', { metalness: 1, roughness: 0.3 }), 0, -0.01, 0.15)),
  top: c => group(mk(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 20), M(c), 0, 0.08, 0), mk(new THREE.CylinderGeometry(0.22, 0.22, 0.015, 24), M(c), 0, -0.04, 0), mk(new THREE.CylinderGeometry(0.133, 0.133, 0.04, 20), M('#a82a3a'), 0, -0.01, 0)),
  beanie: c => group(mk(new THREE.SphereGeometry(0.15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(c, { roughness: 1 }), 0, -0.07, 0), mk(new THREE.TorusGeometry(0.145, 0.025, 8, 20), M(c, { roughness: 1 }), 0, -0.065, 0), mk(new THREE.SphereGeometry(0.05, 10, 8), M('#f8f8f8', { roughness: 1 }), 0, 0.09, 0)),
  fez: c => group(mk(new THREE.CylinderGeometry(0.08, 0.1, 0.13, 18), M(c), 0, 0.0, 0), mk(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 4), M('#1a1a1a'), 0.07, 0.02, 0)),
  busby: c => group(mk(new THREE.CylinderGeometry(0.15, 0.15, 0.34, 18), M(c, { roughness: 1 }), 0, 0.1, 0), mk(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(c, { roughness: 1 }), 0, 0.26, 0), mk(new THREE.BoxGeometry(0.02, 0.2, 0.02), M('#e8c040', { metalness: 1 }), 0.14, 0.0, 0.05)),
  tam: c => group(mk(new THREE.CylinderGeometry(0.2, 0.14, 0.06, 20), M(c, { roughness: 1 }), 0, -0.02, 0), mk(new THREE.SphereGeometry(0.035, 10, 8), M('#c83030', { roughness: 1 }), 0, 0.03, 0)),
  tricorn: c => { const g = group(mk(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 18), M(c), 0, 0.0, 0)); for (let k = 0; k < 3; k++) { const b = mk(new THREE.BoxGeometry(0.3, 0.07, 0.03), M(c), Math.sin(k * 2.09) * 0.14, 0.0, Math.cos(k * 2.09) * 0.14); b.rotation.y = k * 2.09; g.add(b); } g.add(mk(new THREE.SphereGeometry(0.03), M('#f0f0f0'), 0, 0.05, 0.16)); return g; },
  crown: c => { const gm = M(c, { metalness: 1, roughness: 0.25 }); const g = group(mk(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 24, 1, true), gm, 0, -0.01, 0)); g.children[0].material.side = THREE.DoubleSide;
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(mk(new THREE.ConeGeometry(0.025, 0.08, 4), gm, Math.cos(a) * 0.12, 0.06, Math.sin(a) * 0.12)); g.add(mk(new THREE.SphereGeometry(0.014), M(['#ff3a5a', '#3a8aff', '#3ae08a'][k % 3], { emissive: ['#ff3a5a', '#3a8aff', '#3ae08a'][k % 3], emissiveIntensity: 0.6 }), Math.cos(a) * 0.125, 0.0, Math.sin(a) * 0.125)); } return g; },
  diadem: c => group(mk(new THREE.TorusGeometry(0.13, 0.008, 6, 32), M(c, { metalness: 1, roughness: 0.2 }), 0, -0.05, 0.0), mk(new THREE.OctahedronGeometry(0.035), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.9, 2.4) }), 0, -0.03, 0.13)),
  flowers: c => { const g = group(mk(new THREE.TorusGeometry(0.13, 0.015, 6, 24), M('#4a8a3a'), 0, -0.05, 0)); g.children[0].rotation.x = Math.PI / 2; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g.add(mk(new THREE.SphereGeometry(0.03, 8, 6), M(['#ff9ac0', '#fff0a0', '#c8a0ff', '#ffffff'][k % 4]), Math.cos(a) * 0.13, -0.04, Math.sin(a) * 0.13)); } return g; },
  leafcrown: c => { const g = group(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, l = mk(new THREE.SphereGeometry(0.04, 8, 6), M(c, { emissive: c, emissiveIntensity: 0.6 }), Math.cos(a) * 0.13, -0.03 + (k % 2) * 0.02, Math.sin(a) * 0.13); l.scale.set(0.5, 1.4, 0.2); l.rotation.y = -a; g.add(l); } return g; },
  catears: c => group(...[-1, 1].map(s => { const e = mk(new THREE.ConeGeometry(0.045, 0.1, 4), M(c), s * 0.08, -0.01, 0); e.rotation.z = -s * 0.3; return e; })),
  bunny: c => group(...[-1, 1].map(s => { const e = mk(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), M(c), s * 0.06, 0.08, -0.01); e.rotation.z = -s * 0.15; return e; })),
  antlers: c => { const g = group(), am = M(c); for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.08, -0.02, 0); a.rotation.z = -s * 0.5; a.add(mk(new THREE.CapsuleGeometry(0.012, 0.18, 4, 6), am, 0, 0.1, 0)); for (let k = 0; k < 2; k++) { const b = mk(new THREE.CapsuleGeometry(0.009, 0.08, 4, 6), am, s * 0.04, 0.08 + k * 0.06, 0); b.rotation.z = -s * 0.9; a.add(b); a.add(mk(new THREE.SphereGeometry(0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.2, 1.8) }), s * 0.07, 0.11 + k * 0.06, 0)); } g.add(a); } return g; },
  halo: c => { const g = group(mk(new THREE.TorusGeometry(0.12, 0.012, 8, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.0) }), 0, 0.1, 0)); g.children[0].rotation.x = Math.PI / 2; g.spin = true; return g; },
  chef: c => group(mk(new THREE.CylinderGeometry(0.13, 0.12, 0.16, 18), M(c, { roughness: 1 }), 0, 0.02, 0), mk(new THREE.SphereGeometry(0.17, 14, 10), M(c, { roughness: 1 }), 0, 0.14, 0)),
  raincloud: c => { const g = group(); for (let k = 0; k < 6; k++) g.add(mk(new THREE.SphereGeometry(0.08 + (k % 2) * 0.03, 10, 8), M(c, { roughness: 1 }), Math.cos(k) * 0.1, 0.25, Math.sin(k * 1.7) * 0.08)); g.rain = true; return g; },
  hennin: c => group(mk(new THREE.ConeGeometry(0.1, 0.5, 18), M(c), 0, 0.2, -0.06), mk(new THREE.PlaneGeometry(0.15, 0.6), M('#ffffff', { transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, 0.05, -0.18)),
  // face (origin = between the eyes)
  glasses: c => { const g = group(), wm = M(c, { metalness: 1, roughness: 0.3 }); for (const s of [-1, 1]) g.add(mk(new THREE.TorusGeometry(0.03, 0.005, 6, 18), wm, s * 0.035, 0, 0.02)); g.add(mk(new THREE.BoxGeometry(0.02, 0.004, 0.004), wm, 0, 0.005, 0.02)); return g; },
  starglasses: c => { const g = group(), sh = new THREE.Shape(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2 + Math.PI / 2, r = j % 2 ? 0.016 : 0.038; j ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } for (const s of [-1, 1]) g.add(mk(new THREE.ShapeGeometry(sh), M(c, { emissive: c, emissiveIntensity: 0.5, side: THREE.DoubleSide }), s * 0.037, 0, 0.025)); return g; },
  shades: c => { const g = group(); for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.055, 0.03, 0.006), M('#0a0a0a', { metalness: 0.8, roughness: 0.1 }), s * 0.035, 0, 0.022)); g.add(mk(new THREE.BoxGeometry(0.02, 0.006, 0.004), M('#222'), 0, 0.008, 0.022)); return g; },
  monocle: c => group(mk(new THREE.TorusGeometry(0.028, 0.004, 6, 18), M(c, { metalness: 1, roughness: 0.3 }), 0.035, 0, 0.022)),
  mask: c => { const g = group(); for (const s of [-1, 1]) { const m = mk(new THREE.CircleGeometry(0.045, 16), M(c, { side: THREE.DoubleSide, metalness: 0.4 }), s * 0.035, 0.0, 0.024); m.scale.set(1.2, 0.7, 1); g.add(m); } g.add(mk(new THREE.ConeGeometry(0.01, 0.12, 4), M('#ffe080'), 0.07, 0.07, 0.01)); return g; },
  mustache: c => group(...[-1, 1].map(s => { const m = mk(new THREE.CapsuleGeometry(0.01, 0.04, 4, 6), M(c, { roughness: 1 }), s * 0.025, -0.055, 0.03); m.rotation.z = s * 1.2; return m; })),
  // back (origin = upper chest, behind)
  cape: (c, it) => { const geo = new THREE.PlaneGeometry(0.42, 0.7, 4, 8); geo.translate(0, -0.35, 0); const m = mk(geo, M(c, { side: THREE.DoubleSide, roughness: 0.85, emissive: it && it.glow ? c : '#000', emissiveIntensity: it && it.glow ? 0.6 : 0 }), 0, 0.05, -0.02); m.rotation.x = 0.12; const g = group(m); g.cape = { geo, base: geo.attributes.position.array.slice() }; return g; },
  capelet: c => { const g = group(mk(new THREE.CylinderGeometry(0.1, 0.22, 0.22, 18, 1, true), M(c, { side: THREE.DoubleSide, roughness: 0.8 }), 0, -0.04, 0.08)); return g; },
  fairywings: c => wingPair(c, 'fairy'), butterfly: c => wingPair(c, 'butterfly'), batwings: c => wingPair(c, 'bat'), feathers: c => wingPair(c, 'feather'), phoenix: c => wingPair(c, 'phoenix'),
  pack: c => group(mk(new THREE.BoxGeometry(0.24, 0.28, 0.12), M(c, { roughness: 0.9 }), 0, -0.1, -0.06), mk(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 10), M('#4a6a3a'), 0, 0.06, -0.06)),
  // neck (origin = base of the neck)
  scarf: c => { const g = group(mk(new THREE.TorusGeometry(0.075, 0.03, 8, 20), M(c, { roughness: 1 }), 0, 0, 0)); g.children[0].rotation.x = Math.PI / 2; g.add(mk(new THREE.BoxGeometry(0.06, 0.2, 0.02), M(c, { roughness: 1 }), 0.04, -0.1, 0.08)); return g; },
  kerchief: c => { const g = group(mk(new THREE.ConeGeometry(0.07, 0.1, 3), M(c), 0, -0.04, 0.07)); g.children[0].rotation.x = Math.PI; return g; },
  bowtie: c => group(...[-1, 1].map(s => { const b = mk(new THREE.ConeGeometry(0.03, 0.05, 4), M(c), s * 0.025, -0.01, 0.07); b.rotation.z = s * Math.PI / 2; return b; })),
  amulet: c => group(mk(new THREE.TorusGeometry(0.075, 0.003, 4, 24), M('#d8d8e0', { metalness: 1 }), 0, -0.04, 0.03), mk(new THREE.OctahedronGeometry(0.022), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2 }), 0, -0.11, 0.09)),
  locket: c => group(mk(new THREE.TorusGeometry(0.075, 0.003, 4, 24), M(c, { metalness: 1 }), 0, -0.04, 0.03), mk(new THREE.SphereGeometry(0.02, 12, 8), M(c, { metalness: 1, roughness: 0.2 }), 0, -0.11, 0.09)),
  medallion: c => group(mk(new THREE.TorusGeometry(0.075, 0.004, 4, 24), M(c, { metalness: 1 }), 0, -0.04, 0.03), mk(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 18), M(c, { metalness: 1, roughness: 0.2 }), 0, -0.12, 0.09)),
};
MODELS.amulet.slot = MODELS.locket.slot = 'neck';
function wingPair(c, kind) {
  const g = new THREE.Group(), wings = [];
  const shape = new THREE.Shape();
  if (kind === 'bat') { shape.moveTo(0, 0); shape.lineTo(0.5, 0.2); shape.lineTo(0.42, -0.02); shape.lineTo(0.34, 0.05); shape.lineTo(0.26, -0.06); shape.lineTo(0.16, 0.0); shape.lineTo(0.05, -0.12); }
  else if (kind === 'butterfly') { shape.moveTo(0, 0); shape.bezierCurveTo(0.2, 0.42, 0.48, 0.3, 0.38, 0.05); shape.bezierCurveTo(0.4, -0.18, 0.18, -0.32, 0, -0.06); }
  else if (kind === 'fairy') { shape.moveTo(0, 0); shape.bezierCurveTo(0.15, 0.5, 0.42, 0.4, 0.3, 0.1); shape.bezierCurveTo(0.3, -0.05, 0.25, -0.25, 0, -0.05); }
  else { shape.moveTo(0, 0); shape.bezierCurveTo(0.2, 0.25, 0.55, 0.3, 0.62, 0.15); shape.bezierCurveTo(0.5, 0.05, 0.45, -0.25, 0.3, -0.35); shape.lineTo(0, -0.08); }
  const glow = kind === 'phoenix' || kind === 'fairy';
  const mat = new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, transparent: kind === 'fairy', opacity: kind === 'fairy' ? 0.6 : 1, emissive: glow ? c : '#000', emissiveIntensity: kind === 'phoenix' ? 1.6 : 0.7, roughness: 0.5 });
  for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 0.05, 0, -0.04); const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat); m.scale.x = s; h.add(m); g.add(h); wings.push([h, s]); }
  g.wings = wings; return g;
}
// auras are particle clouds that follow the player in world space
export function makeAura(kind, c) {
  try { return sculptAura(kind, c); } catch (e) { console.warn('aura', e); }
  const n = kind === 'orbit' ? 3 : 60, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), st = [];
  for (let i = 0; i < n; i++) st.push({ a: Math.random() * 6.28, y: Math.random() * 1.8, r: 0.4 + Math.random() * 0.5, s: 0.3 + Math.random() * 0.8 });
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const map = kind === 'hearts' ? emojiTex('💗') : kind === 'snow' ? emojiTex('❄') : glowTex();
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: kind === 'orbit' ? 0.4 : kind === 'hearts' || kind === 'snow' ? 0.22 : 0.16, map, color: kind === 'hearts' || kind === 'snow' ? '#ffffff' : c, transparent: true, depthWrite: false, blending: kind === 'hearts' ? THREE.NormalBlending : THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  pts.tick = (dt, t, at) => { st.forEach((s, i) => {
    if (kind === 'orbit') { const a = t * 1.5 + i * 2.09; p.set([at.x + Math.cos(a) * 0.75, at.y + 1.1 + Math.sin(t * 2 + i) * 0.2, at.z + Math.sin(a) * 0.75], i * 3); return; }
    s.y += dt * s.s * (kind === 'snow' ? -0.6 : kind === 'embers' ? 1.2 : 0.6); if (s.y > 2.2) s.y = 0; if (s.y < 0) s.y = 2.2; s.a += dt * 0.6;
    p.set([at.x + Math.cos(s.a) * s.r, at.y + s.y, at.z + Math.sin(s.a) * s.r], i * 3); }); geo.attributes.position.needsUpdate = true; };
  return pts;
}
function emojiTex(e) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '52px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 32, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// the wand in your hand
export function makeWand(it) {
  try { return sculptWand(it); } catch (e) { console.warn('wand', e); }
  const g = new THREE.Group(), col = (it && it.color) || '#e8d8a0';
  const wood = it && it.id === 'w_crystal' ? new THREE.MeshPhysicalMaterial({ color: '#c8f0ff', transmission: 0.5, roughness: 0.05, emissive: '#4ac0ff', emissiveIntensity: 0.5 }) : it && it.id === 'w_candy' ? M('#f8f0f0') : M(it && it.id === 'w_ebony' ? '#1a1418' : it && it.id === 'w_holly' ? '#d8c8a8' : '#6a4a2a', { roughness: 0.5 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, 0.3, 8), wood); shaft.rotation.x = Math.PI / 2; shaft.position.z = 0.12; g.add(shaft);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2) })); tip.position.z = 0.27; g.add(tip);
  g.tip = tip; return g;
}

// put on (or take off) whatever the save says you wear
export function dress(p, equip, ITEMS, scene) {
  const U = p.userData, A = U.anchors;
  for (const slot of ['head', 'face', 'back', 'neck', 'wand']) { if (U.worn[slot]) { U.worn[slot].removeFromParent(); U.worn[slot] = null; } }
  if (U.aura) { U.aura.removeFromParent(); U.aura = null; }
  const put = (slot, bone, pos, it, sc = 1) => { const f = WEAR[it.model] || MODELS[it.model]; if (!f) return; const m = f(it.color, it); if (sc !== 1) { const w = new THREE.Group(); m.scale.setScalar(sc); w.add(m); for (const k of ['tickWorn', 'twinkle', 'tassel', 'spin', 'wings', 'cape']) if (m[k]) w[k] = m[k]; attachRest(p, bone, w, pos); U.worn[slot] = w; return; } attachRest(p, bone, m, pos); U.worn[slot] = m; };
  const it = id => id && ITEMS[id];
  if (it(equip.head)) put('head', 'head', A.top.clone().add(new THREE.Vector3(0, -0.075, -0.012)), it(equip.head), 1.22);  // sized for big storybook hair
  if (it(equip.face)) put('face', 'head', A.eye.clone().add(new THREE.Vector3(0, -0.014, 0.07)), it(equip.face), 1.7);  // storybook faces: big eyes, set wide
  if (it(equip.back)) put('back', U.rest.upperChest ? 'upperChest' : 'chest', A.chest.clone().add(new THREE.Vector3(0, 0.12, -0.11)), it(equip.back));
  if (it(equip.neck)) put('neck', 'neck', A.neck.clone().add(new THREE.Vector3(0, -0.02, 0.0)), it(equip.neck));
  const w = makeWand(it(equip.wand)); const hb = U.vrm.humanoid.getRawBoneNode('rightHand'); if (hb) { const hp = new THREE.Vector3().setFromMatrixPosition(U.rest.rightHand); attachRest(p, 'rightHand', w, hp.add(new THREE.Vector3(-0.08, -0.01, 0.02)), new THREE.Euler(0, -Math.PI / 2, 0)); U.worn.wand = w; U.wandTip = w.tip; }
  if (it(equip.aura)) { const a = it(equip.aura); U.aura = makeAura(a.model, a.color); scene.add(U.aura); }
  const tops = it(equip.top), bots = it(equip.bottom), look = Object.assign({}, U.look);
  if (tops) { look.top = tops.color; look.topPattern = tops.pattern; } if (bots) { look.bottom = bots.color; look.bottomPattern = bots.pattern; }
  applyLook(p, look);
}
// per-frame life for worn things: capes ripple, wings flap, halos spin, the rain-cloud rains
export function animateWorn(p, dt, t, speed, flying) {
  const U = p.userData;
  const back = U.worn.back; if (back) { if (back.cape) { const { geo, base } = back.cape, pp = geo.attributes.position; for (let i = 0; i < pp.count; i++) { const y = base[i * 3 + 1]; pp.setZ(i, base[i * 3 + 2] - Math.max(0, -y) * (0.15 + Math.min(1, speed / 8) * 0.55) + Math.sin(t * 6 + y * 8) * 0.02 * -y); } pp.needsUpdate = true; geo.computeVertexNormals(); }
    if (back.wings) back.wings.forEach(([h, s]) => { h.rotation.y = s * (0.5 + Math.sin(t * (flying ? 14 : 3)) * (flying ? 0.6 : 0.2)); }); }
  const head = U.worn.head; if (head && head.spin) head.rotation.y = t;
  for (const k of ['head', 'face', 'back', 'neck']) { const w = U.worn[k]; if (!w) continue; if (w.tickWorn) w.tickWorn(dt, t); if (w.twinkle) w.twinkle.rotation.y += dt * 1.5; if (w.tassel) w.tassel.rotation.z = Math.sin(t * 5) * Math.min(0.5, speed * 0.08); }
}
