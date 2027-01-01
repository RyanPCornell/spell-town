// Pets that follow you and mounts you ride. New creatures are built here in code; some come from
// Wren Ashby's creatures.js, scaled up to ride. Every maker returns a Group facing +z with g.tick(dt, t, speed).
import * as THREE from 'three';
import { Lamp } from './fx.js';
import * as CR from './creatures.js';
import * as BE from './beasts.js';
import * as B2 from './beasts2.js';
import { glowTex } from './build.js';
import { makeWyrm, blend } from './wyrm.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75 }, o));
const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const sph = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);
function eyes(head, x, y, z, r, iris = '#1a1008') { for (const s of [-1, 1]) { const e = grp(head, s * x, y, z); add(e, sph(r, 12, 10), std('#ffffff', { roughness: 0.2 })); add(e, sph(r * 0.62, 10, 8), std(iris, { roughness: 0.1 }), 0, 0, r * 0.55).scale.set(1, 1, 0.5); add(e, sph(r * 0.2, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff' }), -r * 0.2, r * 0.25, r * 0.85); } }

// ------------------------------------------------------------------ horses (and their cousins)
// o: { coat, mane, size, horn, wings, antlers, shaggy, glow }
export function makeHorse(o = {}) {
  const coat = std(o.coat || '#8a4a24', { roughness: 0.55, metalness: 0.05 }), mane = std(o.mane || '#2a1a10', { roughness: 0.8, emissive: o.glow ? o.mane : '#000', emissiveIntensity: o.glow ? 0.6 : 0 });
  const hoof = std('#2a2220', { roughness: 0.4 }), s = o.size || 1;
  const g = new THREE.Group(), root = grp(g); root.scale.setScalar(s);
  const body = grp(root, 0, 1.35, 0);
  add(body, cap(0.36, 1.05), coat).rotation.x = Math.PI / 2;
  add(body, sph(0.4, 20, 14), coat, 0, 0.02, -0.5).scale.set(1, 0.95, 1);   // rump
  add(body, sph(0.38, 20, 14), coat, 0, 0.02, 0.45);                           // chest
  const neck = grp(body, 0, 0.25, 0.62); neck.rotation.x = -0.55;
  add(neck, cap(0.2, 0.55), coat, 0, 0.35, 0).scale.set(0.9, 1, 1.1);
  const head = grp(neck, 0, 0.72, 0.05); head.rotation.x = 1.25;
  add(head, cap(0.16, 0.42), coat, 0, 0.18, 0).scale.set(0.85, 1, 1.05);
  add(head, sph(0.15, 14, 10), std('#3a2a24', { roughness: 0.6 }), 0, 0.42, 0.02).scale.set(0.9, 0.7, 0.9);   // muzzle
  for (const x of [-1, 1]) { add(head, new THREE.ConeGeometry(0.06, 0.2, 8), coat, x * 0.09, -0.06, -0.12).rotation.x = -1.4; add(head, sph(0.05, 10, 8), std('#ffffff', { roughness: 0.2 }), x * 0.14, 0.06, 0.06); add(head, sph(0.032, 8, 6), std('#140c08', { roughness: 0.1 }), x * 0.17, 0.07, 0.08); }
  // mane: a ridge of locks down the neck, and a forelock
  const locks = []; for (let k = 0; k < 9; k++) { const l = add(neck, new THREE.BoxGeometry(0.06, 0.24 + (o.shaggy ? 0.1 : 0), 0.14), mane, 0, 0.75 - k * 0.1, -0.17); l.rotation.x = 0.4; locks.push(l); }
  add(head, new THREE.BoxGeometry(0.16, 0.06, 0.18), mane, 0, -0.08, -0.12);
  const tail = grp(body, 0, 0.18, -0.88); const tl = []; let tp = tail;
  for (let k = 0; k < 5; k++) { const seg = grp(tp, 0, -0.14, -0.04); add(seg, cap(0.07 + (o.shaggy ? 0.03 : 0) - k * 0.008, 0.14), mane); tl.push(seg); tp = seg; }
  const legs = [];
  for (const [x, z] of [[-0.2, 0.48], [0.2, 0.48], [-0.2, -0.52], [0.2, -0.52]]) {
    const up = grp(body, x, -0.15, z); add(up, cap(0.11, 0.42), coat, 0, -0.3, 0);
    const lo = grp(up, 0, -0.58, 0); add(lo, cap(0.07, 0.42), coat, 0, -0.26, 0); add(lo, new THREE.CylinderGeometry(0.09, 0.1, 0.12, 10), hoof, 0, -0.52, 0.01);
    if (o.shaggy || o.feathers) add(lo, sph(0.11, 10, 8), mane, 0, -0.42, 0).scale.set(1, 1.2, 1);
    legs.push([up, lo]);
  }
  if (o.horn) { const h = add(head, new THREE.ConeGeometry(0.05, 0.55, 12), std('#ffe8a0', { metalness: 0.8, roughness: 0.2, emissive: '#ffc860', emissiveIntensity: 0.8 }), 0, 0.12, -0.18); h.rotation.x = -0.5; }
  let wings = null;
  if (o.wings) { wings = []; const wm = std('#ffffff', { side: THREE.DoubleSide, roughness: 0.8 }); for (const sd of [-1, 1]) { const hinge = grp(body, sd * 0.28, 0.3, 0.2); for (let k = 0; k < 5; k++) add(hinge, new THREE.BoxGeometry(0.9 - k * 0.12, 0.03, 0.22), wm, sd * (0.45 - k * 0.06), 0, -k * 0.16); wings.push([hinge, sd]); } }
  if (o.antlers) { const am = std('#e0f0ff', { emissive: '#80c0ff', emissiveIntensity: 1.2 }); for (const sd of [-1, 1]) { const a = grp(head, sd * 0.08, -0.12, -0.12); a.rotation.set(-0.6, 0, sd * -0.5); add(a, cap(0.025, 0.5), am, 0, 0.3, 0); for (let k = 0; k < 3; k++) { const b = add(a, cap(0.018, 0.22), am, sd * 0.1, 0.2 + k * 0.14, 0); b.rotation.z = sd * -0.9; } } }
  let trail = null; if (o.glow) trail = sparkleTrail(o.mane);
  const S = { gait: 0, ph: 0 };
  g.seat = 1.7 * s; g.tick = (dt, t, speed = 0) => {
    S.gait += (Math.min(1, speed / 9) - S.gait) * Math.min(1, dt * 4); S.ph += dt * (2 + speed * 1.1);
    const a = 0.15 + S.gait * 0.75;
    legs.forEach(([up, lo], i) => { const ph = S.ph + (i === 0 || i === 3 ? 0 : Math.PI) + (i > 1 ? 0.6 : 0); up.rotation.x = speed > 0.2 ? Math.sin(ph) * a : up.rotation.x * 0.9; lo.rotation.x = speed > 0.2 ? Math.max(0, -Math.cos(ph)) * a * 1.3 * (i < 2 ? -1 : 1) : lo.rotation.x * 0.9; });
    body.position.y = 1.35 + (speed > 0.2 ? Math.abs(Math.sin(S.ph)) * 0.06 * (0.5 + S.gait) : Math.sin(t * 1.2) * 0.01);
    neck.rotation.x = -0.55 + (speed > 0.2 ? Math.sin(S.ph * 2) * 0.06 : Math.sin(t * 0.6) * 0.05);
    tl.forEach((sg, k) => { sg.rotation.x = 0.25 + S.gait * 0.35 + Math.sin(t * 2 + k) * 0.08; sg.rotation.z = Math.sin(t * 1.4 + k * 0.6) * 0.12; });
    locks.forEach((l, k) => l.rotation.z = Math.sin(S.ph * 2 + k) * 0.08 * S.gait);
    if (wings) wings.forEach(([h, sd]) => { h.rotation.z = sd * (g.flying ? Math.sin(t * 6) * 0.7 : 0.9); });
    if (trail) trail.tick(dt, g, speed);
  };
  return g;
}
export const makeUnicorn = () => makeHorse({ coat: '#f4f0ff', mane: '#c890ff', horn: true, glow: true });
export const makePony = () => makeHorse({ coat: '#c8a070', mane: '#f0e0c0', size: 0.75, shaggy: true });
export const makeStag = () => makeHorse({ coat: '#c8ccd8', mane: '#e0e8ff', antlers: true, size: 1.05, glow: false });

// sparkles that fall off a running unicorn
function sparkleTrail(col) {
  const n = 120, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), life = new Float32Array(n);
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.35, map: glowTex(), color: col || '#e0c0ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; let k = 0, added = false; const v = new THREE.Vector3();
  return { tick(dt, g, speed) {
    if (!added && g.parent) { g.parent.add(pts); added = true; }
    if (speed > 1) for (let j = 0; j < 2; j++) { g.getWorldPosition(v); p[k * 3] = v.x + (Math.random() - 0.5) * 0.8; p[k * 3 + 1] = v.y + 0.6 + Math.random() * 1.2; p[k * 3 + 2] = v.z + (Math.random() - 0.5) * 0.8; life[k] = 1.6; k = (k + 1) % n; }
    for (let i = 0; i < n; i++) { if (life[i] > 0) { life[i] -= dt; p[i * 3 + 1] -= dt * 0.4; } else p[i * 3 + 1] = -999; }
    geo.attributes.position.needsUpdate = true; } };
}

// ------------------------------------------------------------------ things you sit on that are not animals
export function makeBroom() {
  const g = new THREE.Group(), r = grp(g, 0, 0.95, 0);
  add(r, new THREE.CylinderGeometry(0.035, 0.045, 2.0, 8), std('#7a5030', { roughness: 0.6 }), 0, 0, 0.1).rotation.x = Math.PI / 2;
  const bristle = add(r, new THREE.ConeGeometry(0.22, 0.7, 14, 1, true), std('#c8a050', { side: THREE.DoubleSide, roughness: 0.95 }), 0, 0, -1.05); bristle.rotation.x = -Math.PI / 2;
  add(r, new THREE.TorusGeometry(0.06, 0.015, 6, 12), std('#c8a040', { metalness: 0.9, roughness: 0.3 }), 0, 0, -0.72);
  const glow = add(r, sph(0.05), new THREE.MeshBasicMaterial({ color: '#a0f0ff' }), 0, 0, 1.12);
  g.seat = 0.95; g.legsDown = true;
  g.tick = (dt, t, speed) => { r.position.y = 0.95 + Math.sin(t * 2) * 0.05; r.rotation.z = Math.sin(t * 1.3) * 0.05; bristle.scale.set(1 + Math.sin(t * 9) * 0.04 * Math.min(1, speed / 4), 1, 1); glow.scale.setScalar(1 + Math.sin(t * 5) * 0.3); };
  return g;
}
export function makeCarpet() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384; const x = c.getContext('2d');
  x.fillStyle = '#8a1a3a'; x.fillRect(0, 0, 256, 384); x.strokeStyle = '#e8c060'; x.lineWidth = 10; x.strokeRect(14, 14, 228, 356); x.lineWidth = 4; x.strokeRect(34, 34, 188, 316);
  x.fillStyle = '#1a3a7a'; x.fillRect(46, 46, 164, 292); x.fillStyle = '#e8c060';
  for (let k = 0; k < 5; k++) { x.save(); x.translate(128, 80 + k * 56); x.rotate(Math.PI / 4); x.fillRect(-16, -16, 32, 32); x.restore(); }
  x.fillStyle = '#c83a5a'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(128, 80 + k * 56, 8, 0, 7); x.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(1.5, 2.3, 8, 14); geo.rotateX(-Math.PI / 2); const base = geo.attributes.position.array.slice();
  const g = new THREE.Group(), m = add(g, geo, std('#ffffff', { map: tex, side: THREE.DoubleSide, roughness: 0.9 }), 0, 0.6, 0);
  for (const z of [-1.17, 1.17]) for (let k = 0; k < 7; k++) add(m, new THREE.CylinderGeometry(0.012, 0.03, 0.18, 4), std('#e8c060'), -0.65 + k * 0.215, 0, z + Math.sign(z) * 0.08).rotation.x = Math.PI / 2;
  g.seat = 0.68; g.tick = (dt, t, speed) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3], bz = base[i * 3 + 2]; p.setY(i, Math.sin(t * 3 + bz * 2.5) * 0.06 * (1 + speed * 0.05) + Math.abs(bx) * 0.08); } p.needsUpdate = true; geo.computeVertexNormals(); m.position.y = 0.6 + Math.sin(t * 1.6) * 0.06; };
  return g;
}
export function makeCloud() {
  const g = new THREE.Group(), body = grp(g, 0, 0.5, 0), mat = std('#f8f8ff', { roughness: 1, emissive: '#c8c8ff', emissiveIntensity: 0.25 });
  for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, r = k % 2 ? 0.8 : 0.5; add(body, sph(0.45 + (k % 3) * 0.12, 16, 12), mat, Math.cos(a) * r, (k % 3) * 0.08, Math.sin(a) * r * 1.2); }
  add(body, sph(0.6, 16, 12), mat, 0, 0.15, 0);
  g.seat = 0.95; g.tick = (dt, t) => { body.position.y = 0.5 + Math.sin(t * 1.4) * 0.08; body.rotation.y = Math.sin(t * 0.4) * 0.1; };
  return g;
}
export function makeScooter() {
  const g = new THREE.Group(), metal = std('#3a8ad8', { metalness: 0.6, roughness: 0.3 }), black = std('#1a1a1a');
  add(g, new THREE.BoxGeometry(0.22, 0.05, 0.85), metal, 0, 0.14, 0);
  for (const z of [-0.42, 0.42]) add(g, new THREE.TorusGeometry(0.1, 0.035, 8, 16), black, 0, 0.1, z).rotation.y = Math.PI / 2;
  add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), metal, 0, 0.6, 0.42); add(g, new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8), black, 0, 1.06, 0.42).rotation.z = Math.PI / 2;
  g.seat = 0.17; g.stand = true; g.tick = () => {}; return g;
}
export function makeBoat() {
  const g = new THREE.Group(), wood = std('#7a4a2a', { roughness: 0.7 });
  const hull = add(g, new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wood, 0, 0.35, 0); hull.scale.set(0.8, 0.5, 1.9);
  add(g, new THREE.BoxGeometry(1.4, 0.06, 0.3), std('#5a3a20'), 0, 0.3, 0);
  const oars = []; for (const s of [-1, 1]) { const o = grp(g, s * 0.75, 0.42, 0); add(o, new THREE.CylinderGeometry(0.025, 0.025, 1.8, 6), wood, s * 0.6, 0, 0).rotation.z = Math.PI / 2; add(o, new THREE.BoxGeometry(0.4, 0.02, 0.15), wood, s * 1.4, 0, 0); oars.push([o, s]); }
  g.seat = 0.42; g.tick = (dt, t, speed) => { oars.forEach(([o, s]) => { o.rotation.y = speed > 0.3 ? Math.sin(t * 4) * 0.6 * s : 0; o.rotation.z = speed > 0.3 ? Math.cos(t * 4) * 0.25 * s : 0.2 * s; }); g.children[0].rotation.z = Math.sin(t * 1.2) * 0.04; };
  return g;
}
// big Wren creatures, scaled up to ride
function scaled(make, s, seat, fly) { const inner = make(), g = new THREE.Group(); inner.scale.setScalar(s); g.add(inner); g.seat = seat; g.inner = inner;
  g.tick = (dt, t, speed) => { const S = inner.userData.S; if (S) S.mode = g.flying ? 'fly' : speed > 0.3 ? 'walk' : 'idle'; inner.tick(dt, t); }; return g; }

// Dawnwing, the youngest of Auriel's family: one of the great dragons, small enough to ride
const REST = Object.assign({}, blend('stand', 'fly', 0), { wing: blend('stand', 'fly', 0.55).wing });      // wings held open, so you can see who is riding
function makeDawnwing() {
  const g = new THREE.Group(), s = 0.62; let w = null; g.seat = 2.72 * s + 0.08; makeWyrm('dawn', { lo: 1, size: s }).then(x => { w = x; g.add(w.g); }).catch(e => console.error(e));
  g.tick = (dt, t, speed = 0) => { if (!w) return; w.S.walk = g.flying ? 0 : speed / s * 0.5; w.pose(g.flying ? 'fly' : REST, 1.8); w.tick(dt, t); }; return g;
}
export const MOUNTS = {
  broom: { name: 'Broomstick', make: makeBroom, speed: 13, fly: true, ceil: 70, sit: 'broom' },
  carpet: { name: 'Flying Carpet', make: makeCarpet, speed: 17, fly: true, ceil: 200 },
  cloud: { name: 'Fluffy Cloud', make: makeCloud, speed: 12, fly: true, ceil: 200 },
  hippogriff: { name: 'Hippogriff', make: () => BE.makeHippogriff(), speed: 24, fly: true, ceil: 240, run: 11, sit: 'ride' },
  dawnwing: { name: 'Dawnwing', make: makeDawnwing, speed: 28, fly: true, ceil: 280, run: 11 },
  dragon: { name: 'Moon Dragon', make: () => B2.makeDragon({ id: 'moon', body: '#8a6ad8', belly: '#f0e0b8', accent: '#f4ead0', wing: '#c8a8ff', glow: '#b890ff', size: 1.35 }), speed: 27, fly: true, ceil: 260, run: 10 },
  whale: { name: 'Sky Puddle-Whale', make: () => { const g = B2.makeWhale({ size: 2.6 }); g.seat = 1.25; return g; }, speed: 11, fly: true, ceil: 220 },
  horse: { name: 'Horse', make: o => BE.makeHorse(o || {}), speed: 15, sit: 'ride' },
  pony: { name: 'Pony', make: BE.makePony, speed: 10.5, sit: 'ride' },
  thistle: { name: 'Thistle', make: () => BE.equine({ coat: '#d8d4cc', mane: '#8a8278', mane2: '#a8a096', size: 0.7, shaggy: true, socks: true, dapple: true, blanket: '#b8404e' }), speed: 11, sit: 'ride' },
  unicorn: { name: 'Unicorn', make: BE.makeUnicorn, speed: 19, sit: 'ride' },
  stag: { name: 'Moonwood Stag', make: BE.makeStag, speed: 17, sit: 'ride' },
  tortoise: { name: 'Giant Tortoise', make: B2.makeTortoise, speed: 3.2 },
  beetle: { name: 'Stag Beetle', make: B2.makeBeetle, speed: 10 },
  scooter: { name: 'Scooter', make: makeScooter, speed: 9.5 },
  boat: { name: 'Rowing Boat', make: makeBoat, speed: 7, water: true },
};

// ------------------------------------------------------------------ pets
export function makeQuad(o = {}) {
  const c = std(o.color || '#c8843a', { roughness: 0.85 }), dark = std(o.dark || '#2a1a14'), s = o.size || 0.5;
  const g = new THREE.Group(), r = grp(g); r.scale.setScalar(s);
  const body = grp(r, 0, 0.55, 0); add(body, cap(0.25, 0.45 * (o.long || 1)), c).rotation.x = Math.PI / 2;
  if (o.fluffy) for (let k = 0; k < 8; k++) add(body, sph(0.2, 10, 8), c, Math.cos(k) * 0.18, Math.sin(k * 2) * 0.12, (k / 8 - 0.5) * 0.6);
  const neck = grp(body, 0, 0.15, 0.35 * (o.long || 1)); if (o.neck) add(neck, cap(0.12, o.neck), c, 0, o.neck / 2, 0.02);
  const head = grp(neck, 0, 0.12 + (o.neck || 0), 0.08); add(head, sph(0.22, 18, 14), c).scale.set(1, 0.95, 1);
  if (o.snout) add(head, sph(0.12, 12, 10), o.trunk ? c : std(o.snoutCol || '#e8d8c8'), 0, -0.05, 0.18).scale.set(1, 0.8, o.snout);
  add(head, sph(0.03, 8, 6), dark, 0, -0.02, 0.18 + (o.snout ? o.snout * 0.1 : 0));
  eyes(head, 0.09, 0.06, 0.16, 0.05);
  if (o.ears === 'cat') for (const x of [-1, 1]) add(head, new THREE.ConeGeometry(0.08, 0.16, 4), c, x * 0.12, 0.2, 0).rotation.z = -x * 0.25;
  if (o.ears === 'dog') for (const x of [-1, 1]) { const e = add(head, cap(0.06, 0.14), c, x * 0.2, 0.02, -0.02); e.rotation.z = x * 0.3; }
  if (o.ears === 'round') for (const x of [-1, 1]) add(head, sph(0.07, 10, 8), c, x * 0.15, 0.17, -0.03);
  if (o.ears === 'tall') for (const x of [-1, 1]) add(head, cap(0.04, 0.2), c, x * 0.08, 0.28, -0.04).rotation.z = -x * 0.12;
  if (o.trunk) { const t = add(head, cap(0.06, 0.35), c, 0, -0.25, 0.25); t.rotation.x = 0.3; for (const x of [-1, 1]) { const tu = add(head, new THREE.ConeGeometry(0.035, 0.4, 8), std('#f0e8d8'), x * 0.12, -0.2, 0.2); tu.rotation.x = 2.2; } }
  if (o.frill) { add(head, new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16, 1, false, -1.2, 2.4), std(o.frill), 0, 0.12, -0.08).rotation.x = -1.2; for (const x of [-1, 0, 1]) add(head, new THREE.ConeGeometry(0.035, x ? 0.28 : 0.15, 8), std('#f0e8d8'), x * 0.1, x ? 0.14 : -0.02, 0.18).rotation.x = x ? 0.6 : 1.3; }
  if (o.spots) for (let k = 0; k < 10; k++) add(body, sph(0.05, 6, 4), dark, (Math.random() - 0.5) * 0.4, (Math.random() - 0.3) * 0.3, (Math.random() - 0.5) * 0.6).scale.set(1, 1, 0.3);
  const tail = grp(body, 0, 0.08, -0.4 * (o.long || 1)); add(tail, cap(o.fluffy ? 0.1 : 0.04, o.tail || 0.3), c, 0, 0.15, -0.05).rotation.x = -0.6;
  const legs = []; for (const [x, z] of [[-0.14, 0.22], [0.14, 0.22], [-0.14, -0.22], [0.14, -0.22]]) { const l = grp(body, x, -0.1, z * (o.long || 1)); add(l, cap(0.065 * (o.thick || 1), 0.2), c, 0, -0.17, 0); legs.push(l); }
  let ph = 0; g.tick = (dt, t, speed) => { ph += dt * (3 + speed * 2.5); legs.forEach((l, i) => l.rotation.x = speed > 0.2 ? Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : l.rotation.x * 0.85); tail.rotation.y = Math.sin(t * (speed > 0.2 ? 9 : 3)) * 0.4; head.rotation.y = speed > 0.2 ? 0 : Math.sin(t * 0.5) * 0.4; body.position.y = 0.55 + (speed > 0.2 ? Math.abs(Math.sin(ph)) * 0.04 : 0); };
  return g;
}
export function makeBird(o = {}) {
  const c = std(o.color || '#f0ece8', { roughness: 0.85 }), g = new THREE.Group(), body = grp(g, 0, 0.3, 0), s = o.size || 1; body.scale.setScalar(s);
  add(body, sph(0.2, 18, 14), c).scale.set(1, 1.1, 1);
  const head = grp(body, 0, 0.22, 0.04); add(head, sph(0.15, 16, 12), c);
  eyes(head, 0.06, 0.03, 0.12, o.owl ? 0.055 : 0.035, o.owl ? '#e8a020' : '#1a1010');
  add(head, new THREE.ConeGeometry(0.035, 0.1, 8), std('#e8a030'), 0, -0.02, 0.16).rotation.x = Math.PI / 2;
  if (o.owl) for (const x of [-1, 1]) add(head, new THREE.ConeGeometry(0.035, 0.1, 4), c, x * 0.09, 0.14, 0).rotation.z = -x * 0.3;
  const wings = []; for (const x of [-1, 1]) { const w = grp(body, x * 0.17, 0.05, 0); add(w, sph(0.12, 10, 8), std(o.wing || o.color || '#e0dcd8'), x * 0.06, -0.02, -0.02).scale.set(0.4, 1, 1.2); wings.push([w, x]); }
  g.flies = true; g.tick = (dt, t, speed, air) => { wings.forEach(([w, x]) => w.rotation.z = air ? x * (0.3 + Math.sin(t * 20) * 0.9) : x * 0.1); body.position.y = 0.3 + (air ? 0 : Math.abs(Math.sin(t * 6)) * (speed > 0.2 ? 0.08 : 0)); head.rotation.y = Math.sin(t * 0.7) * 0.6; };
  return g;
}
export function makeWisp() {
  const g = new THREE.Group(), core = add(g, sph(0.12, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 2, 2.4) }), 0, 1.6, 0);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,255,1)', 'rgba(120,220,255,.5)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(1.3, 1.3, 1); core.add(halo);
  const l = new Lamp('#90e0ff', 3, 6, 1.5); core.add(l);
  g.flies = true; g.tick = (dt, t) => { core.position.y = 1.6 + Math.sin(t * 2.3) * 0.2; halo.material.opacity = 0.7 + Math.sin(t * 6) * 0.2; }; return g;
}
const wrapCreature = (f, s, fly) => () => { const inner = f(), g = new THREE.Group(); inner.scale.multiplyScalar(s); g.add(inner); g.flies = fly; g.tick = (dt, t, speed, air) => { const S = inner.userData.S; if (S) S.mode = air ? 'fly' : speed > 0.2 ? 'walk' : 'idle'; inner.tick(dt, t); }; return g; };
const pet = (spec, fly) => o => { const g = BE.critter(spec(o || {})); g.flies = !!fly; return g; };
export const PETS = {
  cat: pet(BE.PET_SPECS.cat), dog: pet(BE.PET_SPECS.dog), bear: pet(BE.PET_SPECS.bear), alpaca: pet(BE.PET_SPECS.alpaca), mammoth: pet(BE.PET_SPECS.mammoth), dino: pet(BE.PET_SPECS.dino),
  glimmerfox: pet(BE.PET_SPECS.glimmerfox), firebunny: o => firebunny(o), otter: pet(BE.PET_SPECS.otter), inkpup: pet(BE.PET_SPECS.inkpup),
  owl: o => BE.bird({ id: 'owl' + o.color, kind: 'owl', color: o.color || '#f4f0ea', size: 0.5, fly: true, wing: ['#f8f4ee', '#ece4da', '#d8ccc0', '#8a7a6a'] }),
  bird: o => o.fly ? BE.bird({ id: 'lory', kind: 'lory', color: '#3aa84a', size: 0.38, fly: true, beak: '#e84a2a', iris: '#e84a2a', wing: ['#3aa84a', '#2a8a3a', '#2a5ad8', '#1a2a8a'] }) : BE.bird({ id: 'kakapo', kind: 'kakapo', color: '#6a9a3a', size: 0.55, beak: '#c8c0a0', feet: '#a89a80', wing: ['#7aaa4a', '#5a8a2a', '#4a6a22', '#2a3a14'] }),
  wisp: () => makeWisp(),
  toad: () => { const g = B2.makeToad(); g.scale.setScalar(1.6); return g; },
  lunamoth: () => B2.makeLunaMoth(), snickerwing: () => B2.makeSnickerwing(),
  dragon: () => { const g = B2.makeDragon({ id: 'babypurple', body: '#9a6ad8', belly: '#f8e8c0', accent: '#fff0d8', wing: '#e0a8ff', size: 0.3, eyeR: 1 }); g.flies = true; return g; },
  puddlewhale: () => { const g = B2.makeWhale({ size: 0.45 }); const w = new THREE.Group(); w.add(g); g.position.y = 1.2; w.tick = g.tick; w.flies = true; return w; },
};
// the fire-bunny: a bunny whose ear tips flicker with harmless flame
function firebunny(o) {
  const g = BE.critter(BE.PET_SPECS.firebunny(o || {}));
  const hd = g.head, fl = [];
  for (const s of [-1, 1]) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,240,180,1)', 'rgba(255,110,30,.6)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(s * 0.09, 0.55, -0.04); f.scale.setScalar(0.18); hd.add(f); fl.push(f); }
  const l = new Lamp('#ff8a3a', 1.2, 2.5, 1.5); l.position.set(0, 0.5, 0); hd.add(l);
  const tick = g.tick; g.tick = (dt, t, sp, air) => { tick(dt, t, sp, air); fl.forEach((f, i) => { f.scale.set(0.13 + Math.sin(t * 17 + i) * 0.03, 0.2 + Math.sin(t * 23 + i * 2) * 0.05, 1); }); l.intensity = 1 + Math.sin(t * 19) * 0.3; };
  return g;
}
