// The creatures of Book 1, built and painted in code (like Pudding in props.js). Each maker returns a
// Group that faces +z, with g.tick(dt, t) for its idle life and g.userData.S.mode to switch gaits:
//   'idle' | 'walk' (legs, wiggles) | 'fly' (wings) | special modes noted per creature.
// The caller moves the Group; the creature animates itself. meetCreature('margin') builds by id.
import * as THREE from 'three';
import { Lamp } from './fx.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o));
const glow = (c, i = 1.2, o = {}) => std(c, Object.assign({ emissive: c, emissiveIntensity: i, roughness: 0.4 }, o));
const basic = c => new THREE.MeshBasicMaterial({ color: c });
function add(p, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
function grp(p, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
function paint(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const sph = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
const R = (a, b) => a + Math.random() * (b - a);
// a pair of shiny cartoon eyes on a head; returns the two eye groups (for blinking)
function eyes(head, x, y, z, r, iris = '#2a1a0a', white = '#ffffff') {
  const out = [];
  for (const s of [-1, 1]) {
    const e = grp(head, s * x, y, z); add(e, sph(r, 18, 14), std(white, { roughness: 0.2 }));
    add(e, sph(r * 0.62, 16, 12), std(iris, { roughness: 0.15 }), 0, 0, r * 0.72).scale.set(1, 1, 0.45);
    add(e, sph(r * 0.32, 12, 10), std('#060606', { roughness: 0.1 }), 0, 0, r * 0.92).scale.set(1, 1, 0.4);
    add(e, sph(r * 0.15, 8, 6), basic('#ffffff'), -r * 0.22, r * 0.25, r * 1.02);
    out.push(e);
  }
  return out;
}
function blinker(eyesArr) { let b = R(1, 4); return dt => { b -= dt; const k = b < 0.12 ? 0.1 : 1; eyesArr.forEach(e => e.scale.y = k); if (b < 0) b = R(2, 5); }; }
// legs: groups that swing when walking (phase per leg)
function swing(legs, t, speed, amp) { legs.forEach((l, i) => l.rotation.x = Math.sin(t * speed + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * amp); }
function sparkles(n, color, spread) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = [];
  for (let i = 0; i < n; i++) seed.push([R(-1, 1), R(0, 1), R(-1, 1), R(0, 6.28)]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.035, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.tick = t => { for (let i = 0; i < n; i++) { const [x, y, z, p] = seed[i], k = (t * 0.25 + y) % 1; pos[i * 3] = x * spread[0] + Math.sin(t + p) * 0.05; pos[i * 3 + 1] = k * spread[1]; pos[i * 3 + 2] = z * spread[2]; } geo.attributes.position.needsUpdate = true; };
  return pts;
}
// a feathered or membrane wing from a painted plane, hinged at its root (+x outward)
function wing(parent, side, len, wid, mat, x, y, z) {
  const hinge = grp(parent, x, y, z); const m = add(hinge, new THREE.PlaneGeometry(len, wid, 6, 2), mat, side * len / 2, 0, 0);
  m.rotation.x = -Math.PI / 2; if (side < 0) m.rotation.y = Math.PI; m.castShadow = false; return hinge;
}
function finish(g, S, tick) { g.userData.S = S; g.tick = tick; g.traverse(m => { if (m.isMesh) m.receiveShadow = true; }); return g; }

// -------------------------------------------------------------------- Sir Reginald, Theo's toad
export function makeToad() {
  const skin = paint(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a7a3a'); gr.addColorStop(1, '#a8a060'); x.fillStyle = gr; x.fillRect(0, 0, w, h); for (let k = 0; k < 160; k++) { x.fillStyle = `rgba(${R(60, 110) | 0},${R(70, 90) | 0},30,0.7)`; x.beginPath(); x.arc(R(0, w), R(0, h * 0.7), R(3, 9), 0, 7); x.fill(); } });
  const toad = new THREE.Group(), body = grp(toad), mat = std('#ffffff', { map: skin, roughness: 0.55 }), belly = std('#e8dca8', { roughness: 0.7 });
  add(body, sph(0.09, 24, 18), mat, 0, 0.07, 0).scale.set(1.15, 0.75, 1.05);
  add(body, sph(0.07, 18, 12), belly, 0, 0.05, 0.03).scale.set(1.1, 0.6, 1);
  const head = grp(body, 0, 0.1, 0.06); add(head, sph(0.075, 22, 16), mat).scale.set(1.25, 0.7, 1);
  const ey = eyes(head, 0.05, 0.04, 0.02, 0.026, '#c89a2a', '#e8d070');
  add(head, new THREE.TorusGeometry(0.05, 0.004, 6, 24, Math.PI), std('#3a2a1a'), 0, -0.01, 0.05).rotation.set(0, 0, Math.PI);   // a wide smile
  // Sir Reginald wears a tiny gold crown, naturally
  const crown = grp(head, 0, 0.055, -0.005); const gold = std('#e8c050', { metalness: 0.8, roughness: 0.3 });
  add(crown, new THREE.CylinderGeometry(0.03, 0.032, 0.02, 10, 1, true), gold);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; add(crown, new THREE.ConeGeometry(0.008, 0.02, 4), gold, Math.cos(a) * 0.03, 0.018, Math.sin(a) * 0.03); }
  add(crown, sph(0.007, 8, 6), glow('#d03050', 0.6), 0, 0.006, 0.031);
  const legs = []; for (const [x, z, bk] of [[-0.08, 0.06, 0], [0.08, 0.06, 0], [-0.09, -0.05, 1], [0.09, -0.05, 1]]) { const l = grp(body, x, 0.04, z); add(l, sph(bk ? 0.04 : 0.025, 12, 8), mat, 0, -0.015, 0).scale.set(1, 0.6, bk ? 1.6 : 1.2); legs.push(l); }
  const S = { mode: 'idle', hop: 0 }, bl = blinker(ey);
  return finish(toad, S, (dt, t) => {
    bl(dt); const breathe = 1 + Math.sin(t * 3) * 0.03; body.children[1].scale.set(1.1 * breathe, 0.6 * breathe, 1);
    if (S.mode === 'walk') { S.hop += dt * 2.2; const k = S.hop % 1; body.position.y = Math.sin(k * Math.PI) * 0.12; body.rotation.x = -Math.sin(k * Math.PI) * 0.4; legs[2].rotation.x = legs[3].rotation.x = Math.sin(k * Math.PI) * 1.2; }
    else { body.position.y *= 0.8; body.rotation.x *= 0.8; legs.forEach(l => l.rotation.x *= 0.8); head.rotation.y = Math.sin(t * 0.4) * 0.2; }
  });
}

// -------------------------------------------------------------------- Professor Plod, the tortoise who teaches
export function makeTortoise() {
  const shellTex = paint(256, 256, (x, w, h) => { x.fillStyle = '#5a4a2a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const cx = c * 44 + (r % 2) * 22, cy = r * 40; x.fillStyle = `hsl(${R(30, 42)},${R(35, 45)}%,${R(30, 40)}%)`; x.strokeStyle = '#2a1e10'; x.lineWidth = 4; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22); } x.closePath(); x.fill(); x.stroke(); } });
  const skin = std('#8a8a6a', { roughness: 0.9 }), g = new THREE.Group(), body = grp(g);
  const shell = add(body, new THREE.SphereGeometry(0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffffff', { map: shellTex, roughness: 0.6 }), 0, 0.12, 0); shell.scale.set(1, 0.75, 1.15);
  add(body, new THREE.CylinderGeometry(0.33, 0.3, 0.05, 32), std('#b8a070'), 0, 0.12, 0).scale.set(1, 1, 1.15);
  const neck = grp(body, 0, 0.16, 0.32); add(neck, new THREE.CapsuleGeometry(0.055, 0.12, 6, 12), skin, 0, 0.02, 0.05).rotation.x = 1.1;
  const head = grp(neck, 0, 0.08, 0.13); add(head, sph(0.08, 20, 14), skin).scale.set(1, 0.85, 1.2);
  const ey = eyes(head, 0.045, 0.025, 0.06, 0.018, '#3a2a10');
  // round spectacles and a tiny mortarboard
  const wire = std('#c8a040', { metalness: 0.8, roughness: 0.3 });
  for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.024, 0.003, 6, 20), wire, s * 0.045, 0.025, 0.088);
  add(head, new THREE.BoxGeometry(0.03, 0.004, 0.004), wire, 0, 0.027, 0.09);
  const cap = grp(head, 0, 0.075, 0); add(cap, new THREE.CylinderGeometry(0.045, 0.05, 0.03, 12), std('#1a1a2a'));
  add(cap, new THREE.BoxGeometry(0.15, 0.008, 0.15), std('#1a1a2a'), 0, 0.018, 0).rotation.y = Math.PI / 4;
  const tassel = add(cap, new THREE.CylinderGeometry(0.004, 0.004, 0.06, 4), std('#e8c050'), 0.05, -0.01, 0.05);
  const legs = []; for (const [x, z] of [[-0.22, 0.2], [0.22, 0.2], [-0.24, -0.2], [0.24, -0.2]]) { const l = grp(body, x, 0.12, z); add(l, new THREE.CylinderGeometry(0.06, 0.07, 0.13, 10), skin, 0, -0.06, 0); legs.push(l); }
  add(body, new THREE.ConeGeometry(0.04, 0.1, 8), skin, 0, 0.1, -0.36).rotation.x = -1.6;
  const S = { mode: 'idle' }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); tassel.rotation.z = Math.sin(t * 2) * 0.3;
    if (S.mode === 'walk') { swing(legs, t, 2, 0.35); body.rotation.z = Math.sin(t * 2) * 0.03; neck.rotation.x = Math.sin(t * 2) * 0.08; }
    else { legs.forEach(l => l.rotation.x *= 0.9); neck.rotation.x = Math.sin(t * 0.5) * 0.1; head.rotation.y = Math.sin(t * 0.3) * 0.3; }
  });
}

// -------------------------------------------------------------------- the snack-cart sloth (and its cart)
export function makeSloth() {
  const furTex = paint(128, 256, (x, w, h) => { x.fillStyle = '#8a6a4a'; x.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { x.strokeStyle = `rgba(${R(70, 140) | 0},${R(50, 100) | 0},${R(30, 60) | 0},0.6)`; x.lineWidth = R(1, 2); const sx = R(0, w), sy = R(0, h); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + R(-3, 3), sy + R(6, 14)); x.stroke(); } });
  const fur = std('#ffffff', { map: furTex, roughness: 1 }), face = std('#e8d4b0', { roughness: 0.9 }), mask = std('#4a3424', { roughness: 0.9 });
  const g = new THREE.Group(), body = grp(g);
  add(body, new THREE.CapsuleGeometry(0.2, 0.32, 8, 16), fur, 0, 0.52, 0).scale.set(1, 1, 0.85);
  const vest = add(body, new THREE.CylinderGeometry(0.205, 0.22, 0.28, 20, 1, true), std('#b83a3a', { side: THREE.DoubleSide }), 0, 0.55, 0); vest.scale.set(1, 1, 0.86);
  add(body, new THREE.BoxGeometry(0.05, 0.06, 0.01), std('#f2e8d0'), 0.08, 0.6, 0.18);                                  // a name badge
  const head = grp(body, 0, 0.92, 0.02); add(head, sph(0.16, 24, 18), fur).scale.set(1.1, 0.95, 0.95);
  add(head, sph(0.13, 22, 16), face, 0, -0.01, 0.06).scale.set(1.1, 0.9, 0.7);
  for (const s of [-1, 1]) { const m = add(head, sph(0.05, 14, 10), mask, s * 0.06, 0.01, 0.13); m.scale.set(1.4, 0.7, 0.4); m.rotation.z = s * -0.35; }
  const ey = eyes(head, 0.06, 0.012, 0.15, 0.018, '#2a1a0a');
  add(head, sph(0.025, 12, 8), std('#2a1a14', { roughness: 0.3 }), 0, -0.04, 0.16).scale.set(1.2, 0.8, 0.8);
  add(head, new THREE.TorusGeometry(0.03, 0.004, 6, 16, Math.PI), std('#3a2418'), 0, -0.07, 0.15).rotation.z = Math.PI;
  const arms = []; for (const s of [-1, 1]) { const a = grp(body, s * 0.2, 0.7, 0); add(a, new THREE.CapsuleGeometry(0.055, 0.42, 6, 10), fur, 0, -0.25, 0);
    for (let k = -1; k <= 1; k++) add(a, new THREE.ConeGeometry(0.012, 0.08, 5), std('#e8e0c8'), k * 0.022, -0.53, 0.02).rotation.x = Math.PI; a.rotation.z = s * 0.25; arms.push(a); }
  for (const s of [-1, 1]) add(body, new THREE.CapsuleGeometry(0.06, 0.2, 6, 10), fur, s * 0.1, 0.17, 0.02);
  const S = { mode: 'idle' }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt * 0.5); head.rotation.z = Math.sin(t * 0.5) * 0.12; head.rotation.x = Math.sin(t * 0.37) * 0.05;   // very... slow... sway
    arms.forEach((a, i) => { a.rotation.x = S.mode === 'walk' ? Math.sin(t * 0.8 + i * Math.PI) * 0.4 : Math.sin(t * 0.4 + i) * 0.08; });
    body.rotation.y = Math.sin(t * 0.3) * 0.08;
  });
}
export function makeSnackCart() {
  const g = new THREE.Group(), wood = std('#8a5a32', { roughness: 0.7 }), brass = std('#d8b050', { metalness: 0.8, roughness: 0.3 });
  add(g, new THREE.BoxGeometry(0.9, 0.5, 0.5), wood, 0, 0.45, 0);
  add(g, new THREE.BoxGeometry(0.95, 0.04, 0.55), std('#5a3820'), 0, 0.72, 0);
  const sign = paint(256, 64, (x, w, h) => { x.fillStyle = '#2a1a3a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2d06a'; x.font = 'bold 34px Georgia'; x.textAlign = 'center'; x.fillText('SNACKS', w / 2, 44); });
  add(g, new THREE.PlaneGeometry(0.6, 0.15), std('#ffffff', { map: sign }), 0, 0.5, 0.255);
  for (const [x, z] of [[-0.35, 0.2], [0.35, 0.2], [-0.35, -0.2], [0.35, -0.2]]) add(g, new THREE.TorusGeometry(0.1, 0.02, 8, 18), brass, x, 0.12, z).rotation.y = Math.PI / 2;
  add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.6), brass, -0.47, 0.95, 0).rotation.z = 0.3;
  const jars = ['#e85a7a', '#6ac0e8', '#f2c94c', '#8ae07a'];
  jars.forEach((c, i) => { const j = grp(g, -0.3 + i * 0.2, 0.74, 0); add(j, new THREE.CylinderGeometry(0.06, 0.06, 0.16, 14), std('#ffffff', { transparent: true, opacity: 0.35, roughness: 0.05 }), 0, 0.08, 0);
    for (let k = 0; k < 6; k++) add(j, sph(0.018, 8, 6), std(c, { roughness: 0.3 }), R(-0.03, 0.03), R(0.03, 0.12), R(-0.03, 0.03)); add(j, new THREE.CylinderGeometry(0.063, 0.063, 0.02, 14), brass, 0, 0.17, 0); });
  const S = { mode: 'idle' }; return finish(g, S, () => {});
}

// -------------------------------------------------------------------- inkpup: a puppy made of ink blots
export function makeInkpup(color = '#14142e') {
  const ink = std(color, { roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 }), g = new THREE.Group(), body = grp(g);
  const blob = (r, x, y, z, sx = 1, sy = 1, sz = 1) => add(body, sph(r, 18, 14), ink, x, y, z).scale.set(sx, sy, sz);
  blob(0.12, 0, 0.16, 0, 1, 0.85, 1.3); blob(0.08, 0.04, 0.2, -0.08); blob(0.07, -0.05, 0.13, 0.06);
  const head = grp(body, 0, 0.28, 0.13); add(head, sph(0.1, 20, 16), ink).scale.set(1.05, 0.95, 1);
  add(head, sph(0.05, 14, 10), ink, 0, -0.03, 0.08).scale.set(1, 0.8, 1.1);
  add(head, sph(0.016, 10, 8), std('#000000', { roughness: 0.2 }), 0, -0.01, 0.135);
  const ey = eyes(head, 0.045, 0.03, 0.088, 0.03, '#4a6ad0');
  const ears = []; for (const s of [-1, 1]) { const e = grp(head, s * 0.075, 0.05, -0.01); add(e, sph(0.045, 12, 10), ink, s * 0.02, -0.05, 0).scale.set(0.6, 1.5, 0.35); ears.push(e); }
  const legs = []; for (const [x, z] of [[-0.06, 0.09], [0.06, 0.09], [-0.06, -0.09], [0.06, -0.09]]) { const l = grp(body, x, 0.1, z); add(l, new THREE.CapsuleGeometry(0.03, 0.06, 4, 8), ink, 0, -0.05, 0); legs.push(l); }
  const tail = grp(body, 0, 0.2, -0.15); add(tail, new THREE.CapsuleGeometry(0.02, 0.09, 4, 8), ink, 0, 0.05, -0.02).rotation.x = -0.6;
  // ink drips that fall from the pup and splat
  const drips = []; for (let k = 0; k < 4; k++) { const d = add(g, sph(0.012, 8, 6), ink, 0, 0, 0); d.userData.t = k * 0.4; drips.push(d); }
  const S = { mode: 'idle' }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); tail.rotation.y = Math.sin(t * 14) * 0.6;
    const wob = 1 + Math.sin(t * 5) * 0.04; body.scale.set(wob, 2 - wob, wob);
    ears.forEach((e, i) => e.rotation.z = (i ? -1 : 1) * (0.2 + Math.sin(t * 6 + i) * 0.15));
    if (S.mode === 'walk') { swing(legs, t, 14, 0.6); body.position.y = Math.abs(Math.sin(t * 14)) * 0.02; } else { legs.forEach(l => l.rotation.x *= 0.8); head.rotation.z = Math.sin(t * 1.3) * 0.15; }
    drips.forEach(d => { d.userData.t += dt; const k = d.userData.t % 1.6; if (k < dt) d.position.set(R(-0.08, 0.08), 0.1, R(-0.1, 0.1)); d.position.y = Math.max(0.004, 0.1 - k * k * 0.5); d.scale.set(k > 0.45 ? 2.2 : 1, k > 0.45 ? 0.25 : 1.3, k > 0.45 ? 2.2 : 1); d.visible = k < 1.4; });
  });
}

// -------------------------------------------------------------------- glimmerfox: a fox of starlight
export function makeGlimmerfox() {
  const fur = std('#cfe2ff', { emissive: '#5a7ad0', emissiveIntensity: 0.55, roughness: 0.35, transparent: true, opacity: 0.88 });
  const tip = glow('#ffffff', 1.6), g = new THREE.Group(), body = grp(g);
  add(body, sph(0.14, 24, 18), fur, 0, 0.3, 0).scale.set(0.85, 0.8, 1.6);
  add(body, sph(0.09, 18, 12), tip, 0, 0.28, 0.14).scale.set(1, 1, 0.8);
  const head = grp(body, 0, 0.42, 0.22); add(head, sph(0.1, 20, 16), fur).scale.set(1.05, 0.9, 1);
  add(head, new THREE.ConeGeometry(0.055, 0.15, 14), fur, 0, -0.03, 0.12).rotation.x = Math.PI / 2;
  add(head, sph(0.016, 10, 8), std('#1a2040', { roughness: 0.2 }), 0, -0.03, 0.2);
  const ey = eyes(head, 0.045, 0.025, 0.084, 0.024, '#2ab0e0', '#e8f8ff');
  for (const s of [-1, 1]) { const e = add(head, new THREE.ConeGeometry(0.045, 0.13, 4), fur, s * 0.06, 0.1, -0.01); e.rotation.z = s * -0.25; add(head, new THREE.ConeGeometry(0.02, 0.05, 4), tip, s * 0.075, 0.16, -0.01).rotation.z = s * -0.25; }
  const legs = []; for (const [x, z] of [[-0.06, 0.14], [0.06, 0.14], [-0.06, -0.14], [0.06, -0.14]]) { const l = grp(body, x, 0.22, z); add(l, new THREE.CapsuleGeometry(0.025, 0.18, 4, 8), fur, 0, -0.11, 0); add(l, sph(0.028, 10, 8), tip, 0, -0.21, 0.01); legs.push(l); }
  // a big brush of a tail that trails sparkles
  const tail = grp(body, 0, 0.34, -0.22); const segs = []; let par = tail;
  for (let k = 0; k < 6; k++) { const s = grp(par, 0, 0, k ? -0.07 : 0); add(s, sph(0.06 + Math.sin(k / 5 * Math.PI) * 0.03, 14, 10), k > 4 ? tip : fur, 0, 0, -0.04).scale.set(1, 1, 1.5); segs.push(s); par = s; }
  const sp = sparkles(40, '#bfe8ff', [0.35, 0.6, 0.5]); sp.position.set(0, 0.15, -0.3); g.add(sp);
  const light = new Lamp('#8ab8ff', 0.8, 2.5); light.position.y = 0.4; g.add(light);
  const S = { mode: 'idle' }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); sp.tick(t); fur.emissiveIntensity = 0.5 + Math.sin(t * 2) * 0.15;
    segs.forEach((s, k) => { s.rotation.y = Math.sin(t * 1.6 - k * 0.6) * 0.25; s.rotation.x = k ? 0.08 : 0.4; });
    if (S.mode === 'walk') swing(legs, t, 9, 0.6); else { legs.forEach(l => l.rotation.x *= 0.85); head.rotation.y = Math.sin(t * 0.6) * 0.35; }
  });
}

// -------------------------------------------------------------------- Margin, the library dragon (eats typos)
export function makeDragon() {
  const scales = paint(256, 256, (x, w, h) => { x.fillStyle = '#d8c49a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 18; r++) for (let c = 0; c < 18; c++) { x.strokeStyle = 'rgba(90,60,30,0.35)'; x.beginPath(); x.arc(c * 15 + (r % 2) * 7, r * 15, 8, 0, Math.PI); x.stroke(); }
    x.fillStyle = 'rgba(30,30,60,0.55)'; x.font = '14px Georgia'; for (let k = 0; k < 40; k++) x.fillText('abcdefghijklmnopqrstuvwxyz'[k % 26], R(0, w), R(0, h)); }, [2, 2]);
  const hide = std('#ffffff', { map: scales, roughness: 0.6 }), dark = std('#5a3a6a', { roughness: 0.5 }), horn = std('#2a2030', { roughness: 0.3 });
  const memb = std('#ffffff', { map: paint(256, 128, (x, w, h) => { x.fillStyle = '#efe2c0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(80,60,100,0.5)'; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, k * h / 8); x.stroke(); } x.fillStyle = 'rgba(40,40,80,0.4)'; x.font = 'italic 16px Georgia'; for (let k = 0; k < 6; k++) x.fillText('~ marginalia ~', R(10, w - 120), R(20, h - 10)); }), side: THREE.DoubleSide, roughness: 0.8, transparent: true, opacity: 0.95 });
  const g = new THREE.Group(), body = grp(g, 0, 0.55, 0);
  add(body, sph(0.32, 28, 20), hide, 0, 0, 0).scale.set(0.9, 0.85, 1.5);
  add(body, sph(0.24, 22, 16), std('#efe2c0', { roughness: 0.7 }), 0, -0.08, 0.12).scale.set(0.8, 0.7, 1.3);
  const neck = grp(body, 0, 0.12, 0.42); const neckSegs = []; let par = neck;
  for (let k = 0; k < 3; k++) { const s = grp(par, 0, 0.07, 0.09); add(s, sph(0.14 - k * 0.012, 16, 12), hide).scale.set(1, 1, 1.25); neckSegs.push(s); par = s; }
  const head = grp(par, 0, 0.08, 0.1); add(head, sph(0.14, 22, 16), hide).scale.set(1, 0.85, 1.2);
  add(head, new THREE.BoxGeometry(0.16, 0.09, 0.2), hide, 0, -0.04, 0.16).geometry.translate(0, 0, 0);
  const jaw = grp(head, 0, -0.07, 0.06); add(jaw, new THREE.BoxGeometry(0.14, 0.04, 0.2), std('#c8b088'), 0, -0.01, 0.1);
  for (const s of [-1, 1]) { add(head, sph(0.014, 8, 6), std('#2a1a1a'), s * 0.05, -0.01, 0.26); add(head, new THREE.ConeGeometry(0.025, 0.2, 8), horn, s * 0.07, 0.13, -0.08).rotation.x = -0.7; }
  const ey = eyes(head, 0.08, 0.04, 0.08, 0.035, '#8a3ad0', '#fff8e0');
  const wire = std('#c8a040', { metalness: 0.8, roughness: 0.3 });                     // reading glasses, of course
  for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.04, 0.005, 6, 20), wire, s * 0.08, 0.04, 0.125);
  for (let k = 0; k < 7; k++) add(body, new THREE.ConeGeometry(0.035, 0.1, 6), dark, 0, 0.27 - Math.abs(k - 2) * 0.02, 0.3 - k * 0.12);   // spines like quill nibs
  const wings = [wing(body, -1, 0.9, 0.55, memb, -0.18, 0.2, 0), wing(body, 1, 0.9, 0.55, memb, 0.18, 0.2, 0)];
  const legs = []; for (const [x, z] of [[-0.18, 0.25], [0.18, 0.25], [-0.2, -0.25], [0.2, -0.25]]) { const l = grp(body, x, -0.15, z); add(l, new THREE.CapsuleGeometry(0.095, 0.16, 6, 10), hide, 0, -0.15, 0); add(l, sph(0.09, 10, 8), hide, 0, -0.3, 0.05).scale.set(1.1, 0.5, 1.4); for (let c = -1; c <= 1; c++) add(l, new THREE.ConeGeometry(0.015, 0.05, 5), horn, c * 0.035, -0.31, 0.15).rotation.x = Math.PI / 2; legs.push(l); }
  const tail = grp(body, 0, 0, -0.45); const tsegs = []; par = tail;
  for (let k = 0; k < 7; k++) { const s = grp(par, 0, 0, k ? -0.12 : 0); add(s, sph(0.1 - k * 0.012, 12, 10), hide, 0, 0, -0.06).scale.set(1, 1, 1.4); tsegs.push(s); par = s; }
  const nib = add(par, new THREE.ConeGeometry(0.06, 0.18, 4), std('#c8a040', { metalness: 0.8, roughness: 0.3 }), 0, 0, -0.16); nib.rotation.x = -Math.PI / 2;   // a pen-nib tail tip
  const S = { mode: 'idle', chomp: 0 }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt);
    const fly = S.mode === 'fly', sp = fly ? 6 : 1.2, amp = fly ? 0.9 : 0.12;
    const base = fly ? 0.2 : 0.75; wings[0].rotation.z = -base - Math.sin(t * sp) * amp; wings[1].rotation.z = base + Math.sin(t * sp) * amp;
    body.position.y = 0.55 + (fly ? Math.sin(t * sp) * 0.08 : Math.sin(t * 1.5) * 0.01);
    tsegs.forEach((s, k) => s.rotation.y = Math.sin(t * 1.4 - k * 0.5) * 0.18);
    neckSegs.forEach((s, k) => s.rotation.x = Math.sin(t * 0.8 + k * 0.3) * 0.04);
    if (S.mode === 'walk') swing(legs, t, 5, 0.4); else legs.forEach(l => l.rotation.x = fly ? 0.6 : l.rotation.x * 0.9);
    S.chomp = Math.max(0, S.chomp - dt); jaw.rotation.x = S.chomp > 0 ? Math.abs(Math.sin(S.chomp * 18)) * 0.5 : Math.sin(t * 0.7) * 0.03;  // set S.chomp = 1 to munch a typo
  });
}

// -------------------------------------------------------------------- moths: snickerwings (they giggle) and the Starlight luna moth
function moth(wingTex, bodyCol, size, tails) {
  const g = new THREE.Group(), body = grp(g), wm = std('#ffffff', { map: wingTex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.3, roughness: 0.7, emissive: '#ffffff', emissiveMap: wingTex, emissiveIntensity: 0.25 });
  add(body, new THREE.CapsuleGeometry(size * 0.12, size * 0.5, 6, 10), std(bodyCol, { roughness: 1 }), 0, 0, 0).rotation.x = Math.PI / 2;
  const head = grp(body, 0, 0, size * 0.35); add(head, sph(size * 0.13, 12, 10), std(bodyCol, { roughness: 1 }));
  eyes(head, size * 0.08, size * 0.03, size * 0.06, size * 0.05, '#1a1a1a', '#2a2a2a');
  for (const s of [-1, 1]) { const a = add(head, new THREE.CylinderGeometry(size * 0.008, size * 0.008, size * 0.4), std(bodyCol), s * size * 0.08, size * 0.18, size * 0.1); a.rotation.set(0.6, 0, s * -0.5); }
  const wings = []; for (const s of [-1, 1]) { const h = grp(body, s * size * 0.08, size * 0.05, 0); const m = add(h, new THREE.PlaneGeometry(size, size * (tails ? 1.5 : 1)), wm, s * size * 0.5, 0, tails ? -size * 0.2 : 0); m.rotation.x = -Math.PI / 2; if (s < 0) m.scale.x = -1; m.castShadow = false; wings.push(h); }
  return { g, body, wings };
}
export function makeSnickerwing() {
  const tex = paint(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#c8a8e0'; x.beginPath(); x.ellipse(w * 0.5, h * 0.45, w * 0.48, h * 0.4, 0.3, 0, 7); x.fill(); x.fillStyle = '#f2d0ff'; x.beginPath(); x.arc(w * 0.55, h * 0.4, 16, 0, 7); x.fill(); x.fillStyle = '#5a3a7a'; x.beginPath(); x.arc(w * 0.55, h * 0.4, 7, 0, 7); x.fill(); });
  const { g, body, wings } = moth(tex, '#e8d8c0', 0.12, false);
  const S = { mode: 'fly', seed: R(0, 9), giggle: 0 };
  return finish(g, S, (dt, t) => {
    const fl = Math.sin(t * 28 + S.seed) * 0.9; wings[0].rotation.z = -fl; wings[1].rotation.z = fl;
    S.giggle = Math.max(0, S.giggle - dt); body.rotation.z = S.giggle > 0 ? Math.sin(t * 40) * 0.25 : Math.sin(t * 2 + S.seed) * 0.15;   // set S.giggle = 1: it shakes with laughter
    body.position.y = Math.sin(t * 3 + S.seed) * 0.05;
  });
}
export function makeLunaMoth() {
  const tex = paint(128, 192, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#c8f0d0'; x.beginPath(); x.moveTo(w * 0.02, h * 0.1); x.quadraticCurveTo(w, 0, w * 0.95, h * 0.35); x.quadraticCurveTo(w * 0.7, h * 0.6, w * 0.55, h * 0.97); x.quadraticCurveTo(w * 0.35, h * 0.6, w * 0.02, h * 0.5); x.fill(); x.fillStyle = '#e8d070'; x.beginPath(); x.arc(w * 0.55, h * 0.28, 10, 0, 7); x.fill(); x.strokeStyle = '#8a6ad0'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.02, h * 0.1); x.quadraticCurveTo(w, 0, w * 0.95, h * 0.35); x.stroke(); });
  const { g, body, wings } = moth(tex, '#f2f0e0', 0.3, true);
  const light = new Lamp('#c8b0ff', 0.6, 2); g.add(light); const sp = sparkles(25, '#d8c8ff', [0.3, 0.5, 0.3]); sp.position.y = -0.25; g.add(sp);
  const S = { mode: 'fly' };
  return finish(g, S, (dt, t) => { const fl = Math.sin(t * 6) * 0.8; wings[0].rotation.z = -0.2 - fl; wings[1].rotation.z = 0.2 + fl; body.position.y = Math.sin(t * 6) * 0.03; sp.tick(t); });
}

// -------------------------------------------------------------------- puddle-whale: a small whale made of lake water
export function makePuddleWhale() {
  const water = std('#5ab0e0', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.78, emissive: '#1a4a7a', emissiveIntensity: 0.35 });
  const g = new THREE.Group(), body = grp(g);
  add(body, sph(0.5, 32, 22), water, 0, 0, 0).scale.set(0.9, 0.75, 1.9);
  add(body, sph(0.42, 26, 18), std('#d8f0ff', { transparent: true, opacity: 0.6, roughness: 0.1 }), 0, -0.12, 0.2).scale.set(0.85, 0.55, 1.6);
  const ey = eyes(body, 0.38, 0.05, 0.62, 0.06, '#1a3a6a', '#f0faff');
  for (const s of [-1, 1]) { const f = add(body, sph(0.2, 14, 10), water, s * 0.45, -0.18, 0.35); f.scale.set(1.4, 0.2, 0.6); f.rotation.z = s * 0.5; }
  const tail = grp(body, 0, 0, -0.85); for (const s of [-1, 1]) { const f = add(tail, sph(0.25, 14, 10), water, s * 0.22, 0.02, -0.12); f.scale.set(1.2, 0.15, 0.6); f.rotation.y = s * 0.5; }
  // the spout: a fountain of droplets
  const n = 60, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = []; for (let i = 0; i < n; i++) seed.push([R(-1, 1), R(-1, 1), R(0, 1)]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const spout = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#cfefff', size: 0.06, transparent: true, opacity: 0.85 })); spout.position.set(0, 0.35, 0.3); body.add(spout);
  const S = { mode: 'idle', spout: 1 }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); body.position.y = Math.sin(t * 0.8) * 0.12; body.rotation.x = Math.sin(t * 0.8) * 0.06; tail.rotation.x = Math.sin(t * 1.6) * 0.35;
    spout.visible = S.spout > 0;
    for (let i = 0; i < n; i++) { const [a, b, p] = seed[i], k = (t * 0.7 + p) % 1; pos[i * 3] = a * 0.25 * k; pos[i * 3 + 1] = k * 1.6 - k * k * 1.4; pos[i * 3 + 2] = b * 0.25 * k; }
    geo.attributes.position.needsUpdate = true;
  });
}

// -------------------------------------------------------------------- quilltail griffin: eagle in front, lion behind, a giant quill for a tail
export function makeGriffin() {
  const feathers = paint(256, 256, (x, w, h) => { x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 12; c++) { x.fillStyle = `rgba(${R(140, 190) | 0},${R(110, 150) | 0},${R(70, 100) | 0},0.5)`; x.beginPath(); x.ellipse(c * 22 + (r % 2) * 11, r * 16, 10, 14, 0, 0, Math.PI); x.fill(); } });
  const feat = std('#ffffff', { map: feathers, roughness: 0.85 }), lion = std('#c89a5a', { roughness: 0.9 }), beak = std('#e8b030', { roughness: 0.35 });
  const g = new THREE.Group(), body = grp(g, 0, 0.62, 0);
  add(body, sph(0.3, 26, 18), feat, 0, 0.05, 0.25).scale.set(0.95, 1, 1.1);
  add(body, sph(0.3, 26, 18), lion, 0, 0, -0.25).scale.set(0.9, 0.9, 1.2);
  const head = grp(body, 0, 0.42, 0.45); add(head, sph(0.17, 22, 16), feat).scale.set(0.95, 1, 1.05);
  const bk = add(head, new THREE.ConeGeometry(0.06, 0.18, 10), beak, 0, -0.03, 0.2); bk.rotation.x = Math.PI / 2 + 0.35;
  const ey = eyes(head, 0.08, 0.05, 0.1, 0.035, '#d08a1a');
  for (const s of [-1, 1]) add(head, new THREE.ConeGeometry(0.04, 0.16, 6), feat, s * 0.08, 0.17, -0.08).rotation.set(-0.8, 0, s * -0.3);
  const wm = std('#ffffff', { map: feathers, side: THREE.DoubleSide, roughness: 0.85 });
  const wings = [wing(body, -1, 1.1, 0.5, wm, -0.22, 0.2, 0.15), wing(body, 1, 1.1, 0.5, wm, 0.22, 0.2, 0.15)];
  const legs = []; for (const [x, z, front] of [[-0.15, 0.35, 1], [0.15, 0.35, 1], [-0.17, -0.35, 0], [0.17, -0.35, 0]]) { const l = grp(body, x, -0.15, z); add(l, new THREE.CapsuleGeometry(0.07, 0.24, 6, 10), front ? feat : lion, 0, -0.2, 0); add(l, sph(0.08, 10, 8), front ? beak : lion, 0, -0.38, 0.04).scale.set(1, 0.5, 1.3); legs.push(l); }
  // the tail is a giant writing quill
  const tail = grp(body, 0, 0.05, -0.55); tail.rotation.x = 0.7;
  add(tail, new THREE.CylinderGeometry(0.012, 0.02, 0.9, 8), std('#f2ead8'), 0, 0, -0.45).rotation.x = Math.PI / 2;
  const vane = add(tail, new THREE.PlaneGeometry(0.22, 0.75, 1, 6), std('#ffffff', { map: paint(64, 256, (x, w, h) => { x.fillStyle = '#f8f4ea'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(120,100,80,0.4)'; for (let k = 0; k < 30; k++) { x.beginPath(); x.moveTo(w / 2, k * 9); x.lineTo(k % 2 ? 0 : w, k * 9 + 12); x.stroke(); } }), side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 }), 0, 0, -0.55);
  vane.rotation.x = -Math.PI / 2;
  const S = { mode: 'idle' }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); const fly = S.mode === 'fly', sp = fly ? 5 : 0.9, amp = fly ? 0.9 : 0.08;
    wings[0].rotation.z = (fly ? -0.2 : -1.25) - Math.sin(t * sp) * amp; wings[1].rotation.z = (fly ? 0.2 : 1.25) + Math.sin(t * sp) * amp;
    tail.rotation.y = Math.sin(t * 1.3) * 0.25; head.rotation.y = fly ? 0 : Math.sin(t * 0.5) * 0.4; body.position.y = 0.62 + (fly ? Math.sin(t * sp) * 0.1 : 0);
    if (S.mode === 'walk') swing(legs, t, 6, 0.5); else legs.forEach(l => l.rotation.x = fly ? 0.5 : l.rotation.x * 0.9);
  });
}

// -------------------------------------------------------------------- the bookworm: a giant worm in the archives, segments like book spines
export function makeBookworm() {
  const cols = ['#7a2a2a', '#2a4a6a', '#3a5a2a', '#6a4a1a', '#4a2a5a', '#7a5a2a'];
  const spine = c => std('#ffffff', { map: paint(128, 64, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#e8c860'; x.fillRect(0, 10, w, 4); x.fillRect(0, h - 14, w, 4); x.fillRect(w * 0.3, h * 0.4, w * 0.4, 6); }), roughness: 0.65 });
  const g = new THREE.Group(), segs = [], N = 12;
  for (let k = 0; k < N; k++) { const s = grp(g, 0, 0.28, -k * 0.27); const r = 0.27 - Math.max(0, k - 6) * 0.025; const m = add(s, new THREE.CylinderGeometry(r, r, 0.25, 20), spine(cols[k % cols.length]), 0, 0, 0); m.rotation.x = Math.PI / 2; add(s, new THREE.TorusGeometry(r, 0.02, 6, 20), std('#d8c8a0'), 0, 0, 0.12); segs.push(s); }
  const neck = grp(segs[0], 0, 0.05, 0.12); neck.rotation.x = -0.5; add(neck, new THREE.CylinderGeometry(0.25, 0.27, 0.25, 20), spine('#2a5a4a'), 0, 0.12, 0);
  const head = grp(neck, 0, 0.42, 0.05); head.rotation.x = 0.5; add(head, sph(0.34, 26, 20), std('#8ab86a', { roughness: 0.6 })).scale.set(1.08, 0.95, 0.92);
  for (const s of [-1, 1]) add(head, sph(0.05, 12, 10), std('#f2a0a0', { roughness: 0.7 }), s * 0.2, -0.06, 0.26).scale.set(1, 0.7, 0.4);
  const tuft = add(head, new THREE.ConeGeometry(0.05, 0.16, 8), std('#5a8a4a'), 0, 0.36, 0); tuft.rotation.z = 0.3;
  const ey = eyes(head, 0.12, 0.08, 0.25, 0.07, '#3a2a1a');
  const wire = std('#c8a040', { metalness: 0.8, roughness: 0.3 }); for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.09, 0.009, 6, 24), wire, s * 0.12, 0.08, 0.33);
  add(head, new THREE.BoxGeometry(0.06, 0.012, 0.012), wire, 0, 0.09, 0.34);
  const mouth = add(head, new THREE.TorusGeometry(0.08, 0.013, 6, 16, Math.PI), std('#4a1a1a'), 0, -0.1, 0.3); mouth.rotation.z = Math.PI;
  const S = { mode: 'idle' }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); const sp = S.mode === 'walk' ? 4 : 1.2, amp = S.mode === 'walk' ? 0.12 : 0.04;
    segs.forEach((s, k) => { s.position.y = 0.28 + Math.max(0, Math.sin(t * sp - k * 0.7)) * amp; s.position.x = Math.sin(t * sp * 0.5 - k * 0.5) * 0.06; });
    neck.rotation.y = Math.sin(t * 0.6) * 0.25;
  });
}

// -------------------------------------------------------------------- the book golem: a giant made of books (Chapter 4 battle)
export function makeBookGolem() {
  const cols = ['#6a2a2a', '#2a3a5a', '#3a4a2a', '#5a3a1a', '#3a2a4a', '#7a6a4a', '#2a4a4a'];
  const book = (w, h, d, c) => { const g = new THREE.Group(); add(g, new THREE.BoxGeometry(w, h, d), std(c, { roughness: 0.75 })); add(g, new THREE.BoxGeometry(w * 0.97, h * 0.78, d * 0.95), std('#efe6cc', { roughness: 0.9 }), 0.012, 0, 0); return g; };
  const stack = (p, n, w, d, x, y, z) => { let yy = y; for (let k = 0; k < n; k++) { const h = R(0.06, 0.11), b = book(w * R(0.85, 1.05), h, d * R(0.85, 1.05), cols[(Math.random() * cols.length) | 0]); b.position.set(x + R(-0.02, 0.02), yy + h / 2, z); b.rotation.y = R(-0.15, 0.15); p.add(b); yy += h; } return yy; };
  const g = new THREE.Group(), body = grp(g, 0, 1.0, 0);
  stack(body, 9, 0.75, 0.5, 0, 0, 0);
  const head = grp(body, 0, 0.85, 0); stack(head, 3, 0.4, 0.32, 0, 0, 0);
  const eyeM = glow('#ffb040', 2.2); for (const s of [-1, 1]) add(head, new THREE.BoxGeometry(0.08, 0.03, 0.02), eyeM, s * 0.09, 0.15, 0.17);
  const arms = [], legs = [];
  for (const s of [-1, 1]) { const a = grp(body, s * 0.5, 0.75, 0); for (let k = 0; k < 5; k++) { const b = book(0.2, 0.13, 0.26, cols[(k + 2) % cols.length]); b.position.set(0, -k * 0.14 - 0.07, 0); b.rotation.y = R(-0.2, 0.2); a.add(b); } arms.push(a); }
  for (const s of [-1, 1]) { const l = grp(body, s * 0.2, 0, 0); for (let k = 0; k < 5; k++) { const b = book(0.24, 0.17, 0.3, cols[(k + 4) % cols.length]); b.position.set(0, -k * 0.18 - 0.09, 0); l.add(b); } legs.push(l); }
  // loose pages that flutter around it
  const pages = []; const pm = std('#f4ecd8', { side: THREE.DoubleSide, roughness: 0.9 }); for (let k = 0; k < 10; k++) { const p = add(g, new THREE.PlaneGeometry(0.12, 0.16), pm); p.userData.a = R(0, 6.28); p.userData.r = R(0.6, 0.9); p.userData.y = R(0.6, 2); pages.push(p); }
  const light = new Lamp('#ffb040', 0.5, 2); light.position.set(0, 1.95, 0.7); g.add(light);
  const S = { mode: 'idle', stomp: 0 };
  return finish(g, S, (dt, t) => {
    eyeM.emissiveIntensity = 2 + Math.sin(t * 3) * 0.6;
    if (S.mode === 'walk') { const k = Math.sin(t * 3); legs[0].rotation.x = k * 0.35; legs[1].rotation.x = -k * 0.35; arms[0].rotation.x = -k * 0.4; arms[1].rotation.x = k * 0.4; body.position.y = 1.0 + Math.abs(k) * 0.05; body.rotation.z = k * 0.05; }
    else { legs.forEach(l => l.rotation.x *= 0.9); arms.forEach((a, i) => { a.rotation.x *= 0.9; a.rotation.z = (i ? -1 : 1) * (0.1 + Math.sin(t * 1.2) * 0.05); }); body.position.y = 1.0 + Math.sin(t * 1.5) * 0.01; }
    pages.forEach(p => { p.userData.a += dt * 1.3; p.position.set(Math.cos(p.userData.a) * p.userData.r, p.userData.y + Math.sin(t * 2 + p.userData.a) * 0.1, Math.sin(p.userData.a) * p.userData.r); p.rotation.set(t * 2 + p.userData.a, t, 0); });
  });
}

// -------------------------------------------------------------------- the four Ink creatures
export function makeFireBunny() {
  const fur = std('#f4ece0', { roughness: 1 }), ember = glow('#ff6a1a', 2), g = new THREE.Group(), body = grp(g);
  add(body, sph(0.13, 22, 16), fur, 0, 0.14, 0).scale.set(0.95, 0.9, 1.15);
  const head = grp(body, 0, 0.27, 0.09); add(head, sph(0.1, 20, 16), fur).scale.set(1.05, 0.95, 1);
  add(head, sph(0.013, 8, 6), std('#e87a8a'), 0, -0.01, 0.1);
  const ey = eyes(head, 0.045, 0.025, 0.086, 0.026, '#c83a1a');
  const ears = []; for (const s of [-1, 1]) { const e = grp(head, s * 0.04, 0.08, -0.01); add(e, new THREE.CapsuleGeometry(0.025, 0.14, 4, 10), fur, 0, 0.08, 0).scale.set(1, 1, 0.5); add(e, sph(0.03, 10, 8), ember, 0, 0.17, 0).scale.set(0.9, 1.4, 0.55); e.rotation.z = s * -0.18; ears.push(e); }
  add(body, sph(0.05, 12, 10), fur, 0, 0.15, -0.14);
  const flick = []; for (let k = 0; k < 2; k++) { const f = new Lamp('#ff7a2a', 0.5, 1.2); f.position.set((k ? 1 : -1) * 0.05, 0.47, 0.08); g.add(f); flick.push(f); }
  const sp = sparkles(18, '#ffb050', [0.12, 0.35, 0.1]); sp.position.set(0, 0.42, 0.08); g.add(sp);
  const S = { mode: 'idle', hop: 0 }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); sp.tick(t); flick.forEach((f, i) => f.intensity = 0.4 + Math.random() * 0.3); ember.emissiveIntensity = 1.6 + Math.sin(t * 9) * 0.4;
    ears.forEach((e, i) => e.rotation.x = Math.sin(t * 2 + i) * 0.12);
    if (S.mode === 'walk') { S.hop += dt * 3; const k = S.hop % 1; body.position.y = Math.sin(k * Math.PI) * 0.12; } else { body.position.y *= 0.8; head.rotation.z = Math.sin(t * 0.9) * 0.1; }
  });
}
export function makeOtter() {
  const fur = std('#6a4a32', { roughness: 0.55, metalness: 0.05 }), pale = std('#d8c4a8', { roughness: 0.8 }), g = new THREE.Group(), body = grp(g);
  add(body, new THREE.CapsuleGeometry(0.1, 0.32, 8, 16), fur, 0, 0.12, 0).rotation.x = Math.PI / 2;
  const head = grp(body, 0, 0.18, 0.24); add(head, sph(0.09, 20, 16), fur).scale.set(1.1, 0.9, 1);
  add(head, sph(0.05, 14, 10), pale, 0, -0.025, 0.06).scale.set(1.3, 0.8, 0.9);
  add(head, sph(0.016, 8, 6), std('#1a1010', { roughness: 0.2 }), 0, -0.005, 0.105);
  const ey = eyes(head, 0.042, 0.028, 0.078, 0.02, '#1a1010');
  for (const s of [-1, 1]) add(head, sph(0.022, 10, 8), fur, s * 0.07, 0.05, -0.01);
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const wk = add(head, new THREE.CylinderGeometry(0.0012, 0.0012, 0.09, 3), std('#f4f0e8'), s * 0.06, -0.025 + k * 0.008, 0.07); wk.rotation.z = Math.PI / 2; }
  const tail = grp(body, 0, 0.1, -0.24); add(tail, new THREE.ConeGeometry(0.06, 0.32, 12), fur, 0, 0, -0.15).rotation.x = -Math.PI / 2;
  const legs = []; for (const [x, z] of [[-0.07, 0.14], [0.07, 0.14], [-0.08, -0.12], [0.08, -0.12]]) { const l = grp(body, x, 0.07, z); add(l, sph(0.035, 10, 8), fur, 0, -0.04, 0.01).scale.set(1, 0.8, 1.3); legs.push(l); }
  const shell = add(body, new THREE.SphereGeometry(0.035, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), std('#e8a8b8', { roughness: 0.3 }), 0, 0.2, 0.2); shell.visible = false;   // S.shell = true: holds a shell
  const S = { mode: 'idle', shell: false }, bl = blinker(ey);
  return finish(g, S, (dt, t) => {
    bl(dt); shell.visible = S.shell; tail.rotation.y = Math.sin(t * 3) * 0.3;
    if (S.mode === 'swim') { body.rotation.z = Math.sin(t * 4) * 0.2; tail.rotation.x = Math.sin(t * 6) * 0.3; body.position.y = Math.sin(t * 2) * 0.02; }
    else if (S.mode === 'walk') { swing(legs, t, 10, 0.6); body.position.y = Math.abs(Math.sin(t * 10)) * 0.02; }
    else { legs.forEach(l => l.rotation.x *= 0.8); head.rotation.y = Math.sin(t * 0.7) * 0.4; head.rotation.x = Math.sin(t * 0.5) * 0.1; }
  });
}
export function makeStagBeetle() {
  const shell = std('#3a5a2a', { metalness: 0.7, roughness: 0.25, emissive: '#1a2a0a', emissiveIntensity: 0.3 }), bronze = std('#a87a3a', { metalness: 0.85, roughness: 0.3 });
  const g = new THREE.Group(), body = grp(g);
  for (const s of [-1, 1]) add(body, new THREE.SphereGeometry(0.1, 20, 14, 0, Math.PI, 0, Math.PI), shell, s * 0.003, 0.08, -0.05).scale.set(0.95, 0.65, 1.6);
  add(body, sph(0.07, 16, 12), bronze, 0, 0.08, 0.13).scale.set(1.2, 0.7, 0.8);
  const head = grp(body, 0, 0.08, 0.2); add(head, sph(0.06, 14, 10), bronze).scale.set(1.3, 0.7, 0.9);
  eyes(head, 0.06, 0.02, 0.02, 0.012, '#1a1a1a', '#3a3a2a');
  const jaws = []; for (const s of [-1, 1]) { const j = grp(head, s * 0.035, 0, 0.04); const m = add(j, new THREE.CapsuleGeometry(0.012, 0.13, 4, 8), bronze, s * 0.02, 0, 0.07); m.rotation.set(Math.PI / 2, 0, 0); m.rotation.y = s * -0.4; jaws.push(j); }
  const legs = []; for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const l = grp(body, s * 0.08, 0.06, 0.1 - k * 0.09); add(l, new THREE.CylinderGeometry(0.007, 0.006, 0.14, 5), std('#1a1a10'), s * 0.06, -0.03, 0).rotation.z = s * 1.1; legs.push(l); }
  const S = { mode: 'idle' };
  return finish(g, S, (dt, t) => {
    jaws.forEach((j, i) => j.rotation.y = (i ? -1 : 1) * Math.max(0, Math.sin(t * 1.5)) * 0.25);
    if (S.mode === 'walk') legs.forEach((l, i) => l.rotation.y = Math.sin(t * 14 + i * 1.7) * 0.4); else legs.forEach(l => l.rotation.y *= 0.8);
  });
}

// -------------------------------------------------------------------- by id
export const CREATURES = {
  reginald: makeToad, plod: makeTortoise, sloth: makeSloth, snackcart: makeSnackCart, inkpup: makeInkpup, glimmerfox: makeGlimmerfox,
  margin: makeDragon, snickerwing: makeSnickerwing, puddlewhale: makePuddleWhale, griffin: makeGriffin, bookworm: makeBookworm, golem: makeBookGolem,
  firebunny: makeFireBunny, otter: makeOtter, lunamoth: makeLunaMoth, stagbeetle: makeStagBeetle,
};
export function meetCreature(id, ...args) { const f = CREATURES[id]; if (!f) throw new Error('no such creature: ' + id); const c = f(...args); c.userData.id = id; return c; }
