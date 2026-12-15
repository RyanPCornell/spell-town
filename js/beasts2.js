// More sculpted creatures: dragons (pet, mount and the Inkwyrm), the sky puddle-whale, the toad, the luna moth,
// the snickerwing, the giant tortoise and the great stag beetle. Same contract as beasts.js.
import * as THREE from 'three';
import { E, C, B, blob, grp, furMat, sway, eye, blinker, membraneWing, strandGeo, paintTex, noise, fbm, cells, smooth, R } from './sculpt.js';
import { Lamp } from './fx.js';
import { glowTex } from './build.js';

const TMP = new THREE.Color(), mix = (c, hex, t) => { if (t > 0) c.lerp(TMP.set(hex), Math.min(1, t)); }, speck = (c, p, a = 0.06, f = 26) => c.multiplyScalar(1 - a + 2 * a * noise(p.x * f, p.y * f, p.z * f));
const darker = (hex, k = 0.6) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function scales(c, p, f = 22, k = 0.75) { const [d, d2] = cells(p.x * f, p.y * f, p.z * f); if (d2 - d < 0.1) c.multiplyScalar(k); else c.multiplyScalar(1 + (0.5 - d) * 0.12); }
function glowSprite(color, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; }

// ================================================================== dragons
// o: { body, belly, accent (horns, spines, wing bones), wing (membrane), glow, size, id }
export function makeDragon(o = {}) {
  const body = o.body || '#7a4ab8', belly = o.belly || '#f0d8a0', acc = o.accent || '#f0e0c0', key = 'dr' + (o.id || JSON.stringify(o));
  const mat = furMat({ rough: 0.42, sheen: 0.6, sheenColor: o.glow || '#d8c8ff', clearcoat: 0.5, ccRough: 0.35, irid: 0.35 });
  const paint = (p, n, c) => { const under = smooth(-0.1, -0.6, n.y); if (under > 0.2) { mix(c, belly, under); if (Math.sin(p.z * 34) > 0.55) c.multiplyScalar(0.85); } else scales(c, p, 20, 0.78); speck(c, p, 0.05); };
  const g = new THREE.Group(), root = grp(g), torso = grp(root);
  // body: chest, belly, hips, and a row of soft spines
  const T = [E([0, 0.95, 0.35], [0.38, 0.4, 0.45], body, { k: 0.2 }), E([0, 0.9, -0.2], [0.36, 0.36, 0.5], body, { k: 0.2 }), E([0, 0.92, -0.75], [0.3, 0.32, 0.38], body, { k: 0.2 }),
    ...[-1, 1].flatMap(s => [E([s * 0.26, 0.72, 0.42], [0.16, 0.28, 0.2], body, { k: 0.1 }), E([s * 0.26, 0.76, -0.75], [0.18, 0.32, 0.26], body, { k: 0.1 })]),
    C([0, 1.1, 0.55], [0, 1.38, 0.9], 0.26, 0.2, body, { k: 0.15 })];
  for (let i = 0; i < 7; i++) { const z = 0.5 - i * 0.24; T.push(C([0, 1.28 - Math.abs(z + 0.2) * 0.12, z], [0, 1.45 - Math.abs(z + 0.2) * 0.12, z - 0.1], 0.07, 0.01, acc, { k: 0.05 })); }
  blob(torso, T, mat, { cell: 0.03, paint, key: key + 't' });
  // neck (two links) and head
  const n1 = grp(torso, 0, 1.3, 0.85), n2 = grp(n1, 0, 0.3, 0.2), head = grp(n2, 0, 0.32, 0.18);
  blob(n1, [C([0, 0, 0], [0, 0.32, 0.22], 0.2, 0.16, body, { k: 0.1 }), C([0, 0.22, 0.02], [0, 0.34, -0.04], 0.05, 0.01, acc, { k: 0.04 })], mat, { cell: 0.022, paint, offset: V(0, 1.3, 0.85), key: key + 'n1' });
  blob(n2, [C([0, 0, 0], [0, 0.32, 0.18], 0.16, 0.14, body, { k: 0.08 }), C([0, 0.2, 0.0], [0, 0.3, -0.06], 0.045, 0.01, acc, { k: 0.04 })], mat, { cell: 0.02, paint, offset: V(0, 1.6, 1.05), key: key + 'n2' });
  const H = [E([0, 0.05, 0], [0.2, 0.18, 0.22], body, { k: 0.1 }), C([0, 0.02, 0.1], [0, -0.04, 0.42], 0.15, 0.1, body, { k: 0.1 }), E([0, -0.06, 0.42], [0.11, 0.08, 0.1], body, { k: 0.06 }),
    E([0, -0.11, 0.25], [0.13, 0.06, 0.2], belly, { k: 0.06 }),
    ...[-1, 1].flatMap(s => [E([s * 0.11, 0.13, 0.12], [0.09, 0.05, 0.1], body, { rot: [0.3, 0, s * 0.3], k: 0.05 }), E([s * 0.12, 0.08, 0.13], [0.07, 0.07, 0.07], '#000', { sub: true, k: 0.04 }),
      E([s * 0.04, -0.02, 0.51], [0.018, 0.018, 0.02], '#100810', { sub: true, k: 0.02 }),
      C([s * 0.1, 0.16, -0.06], [s * 0.18, 0.28, -0.26], 0.05, 0.03, acc, { k: 0.04 }), C([s * 0.18, 0.28, -0.26], [s * 0.2, 0.3, -0.42], 0.03, 0.006, acc, { k: 0.03 }),
      E([s * 0.2, 0.0, -0.06], [0.04, 0.12, 0.1], o.wing || acc, { rot: [0, s * 0.5, s * 0.6], k: 0.04 })]),
    C([-0.08, -0.12, 0.4], [0.08, -0.12, 0.4], 0.008, 0.008, '#2a1020', { sub: true, k: 0.015 })];
  blob(head, H, mat, { cell: 0.012, paint: (p, n, c) => { mix(c, belly, smooth(-0.3, -0.7, n.y) * smooth(-0.05, -0.1, p.y)); if (Math.abs(p.x) < 0.1 && p.y > 0.12) scales(c, p, 30, 0.85); speck(c, p, 0.05, 40); }, key: key + 'h' });
  const eyes = [-1, 1].map(s => { const e = eye(0.058, o.iris || '#ffb020', { pupil: o.pupil || 'round', glow: o.eyeGlow }); e.position.set(s * 0.12, 0.08, 0.15); e.rotation.y = s * 0.55; head.add(e); return e; });
  // tail: four links ending in a spade
  const tails = []; let tp = torso, tz = -1.0, ty = 0.9;
  for (let i = 0; i < 4; i++) { const t = grp(tp, 0, i ? 0 : ty, i ? -0.42 : tz); const r0 = 0.22 - i * 0.05, r1 = r0 - 0.05; const P = [C([0, 0, 0], [0, -0.04, -0.44], r0, r1, body, { k: 0.08 }), C([0, r0 * 0.9, -0.1], [0, r0 * 0.9 + 0.08, -0.2], 0.04, 0.008, acc, { k: 0.03 })];
    if (i === 3) P.push(E([0, -0.04, -0.52], [0.16, 0.03, 0.14], o.wing || acc, { k: 0.05 }), C([0, -0.04, -0.44], [0, -0.04, -0.72], 0.05, 0.005, o.wing || acc, { k: 0.04 }));
    blob(t, P, mat, { cell: 0.02, paint, key: key + 'tl' + i }); tails.push(t); tp = t; }
  // legs with three little claws
  const legs = [];
  for (const [s, f] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = grp(torso, s * 0.28, f > 0 ? 0.7 : 0.75, f > 0 ? 0.42 : -0.75), knee = grp(hip, 0, -0.34, f > 0 ? 0.02 : -0.06), L = (f > 0 ? 0.7 : 0.75) - 0.34;
    blob(hip, [C([0, 0, 0], [0, -0.34, f > 0 ? 0.02 : -0.06], f > 0 ? 0.13 : 0.16, 0.09, body, { k: 0.06 })], mat, { cell: 0.018, paint, offset: V(s * 0.28, 0.7, 0), key: key + 'u' + f });
    blob(knee, [E([0, 0, 0], [0.09, 0.09, 0.09], body, { k: 0.04 }), C([0, 0, 0], [0, -L + 0.06, 0.04], 0.085, 0.07, body, { k: 0.04 }), E([0, -L + 0.05, 0.08], [0.1, 0.05, 0.13], body, { k: 0.04 }),
      ...[-0.45, 0, 0.45].map(a => C([Math.sin(a) * 0.06, -L + 0.04, 0.12 + Math.cos(a) * 0.04], [Math.sin(a) * 0.09, -L, 0.2 + Math.cos(a) * 0.04], 0.022, 0.004, acc, { k: 0.015 }))], mat, { cell: 0.012, paint, offset: V(s * 0.28, 0.36, 0), key: key + 'l' + f });
    legs.push({ hip, knee, f });
  }
  // wings
  const wings = [-1, 1].map(s => { const w = membraneWing(torso, s, { span: 1.5, color: o.wing || '#b890e8', vein: darker(o.wing || '#b890e8', 0.5), bone: acc, glow: o.glow, boneMat: mat }); w.root.position.set(s * 0.22, 1.22, 0.32); return w; });
  let mouthGlow = null; if (o.glow) { mouthGlow = glowSprite(o.glow, 0.0); mouthGlow.position.set(0, -0.08, 0.55); head.add(mouthGlow); const l = new Lamp(o.glow, 1.5, 6, 1.5); l.position.set(0, 1.4, 0); torso.add(l); }
  root.scale.setScalar(o.size || 1); g.seat = 1.42 * (o.size || 1);
  const bl = blinker(eyes); const S = { mode: 'idle', ph: 0, fold: 0 }; g.userData.S = S;
  g.tick = (dt, t, speed = 0, air) => {
    bl(dt); const fly = g.flying || air || S.mode === 'fly', sz = o.size || 1, sp = speed / sz, mv = fly ? 0 : Math.min(1, sp / 1.2);
    S.ph += dt * (3 + sp * 1.4); S.fold += ((fly ? 1 : 0) - S.fold) * Math.min(1, dt * 3);
    wings.forEach(w => w.pose(0.15 + S.fold * 0.85, fly ? Math.sin(t * 3.8) * 0.6 + 0.12 : 0.25 + Math.sin(t * 0.8) * 0.03));
    legs.forEach(({ hip, knee, f }, i) => { const p = S.ph + (i === 0 || i === 3 ? 0 : Math.PI), tu = fly ? (f > 0 ? -0.6 : 0.8) : Math.sin(p) * 0.5 * mv, tk = fly ? (f > 0 ? 1.0 : -0.6) : (f > 0 ? 0.9 : -0.5) * Math.max(0, Math.cos(p)) * mv;
      hip.rotation.x += (tu - hip.rotation.x) * Math.min(1, dt * 10); knee.rotation.x += (tk - knee.rotation.x) * Math.min(1, dt * 10); });
    torso.position.y = fly ? Math.sin(t * 3.8) * -0.06 : Math.abs(Math.sin(S.ph)) * 0.04 * mv + Math.sin(t * 1.5) * 0.01;
    n1.rotation.x = -0.15 + Math.sin(t * 1.1) * 0.06 + (fly ? 0.25 : 0); n2.rotation.x = 0.1 + Math.sin(t * 1.1 + 0.6) * 0.06 - (fly ? 0.15 : 0); head.rotation.x = 0.25 + Math.sin(t * 1.1 + 1.2) * 0.05;
    n1.rotation.y = mv || fly ? 0 : Math.sin(t * 0.4) * 0.3;
    tails.forEach((tl, i) => { tl.rotation.y = Math.sin(t * (fly ? 2 : 1.4) - i * 0.7) * (0.12 + i * 0.04); tl.rotation.x = (fly ? -0.05 : 0.12) + Math.sin(t * 0.9 - i * 0.5) * 0.04; });
    if (mouthGlow) mouthGlow.scale.setScalar(0.25 + Math.sin(t * 3) * 0.08);
  };
  return g;
}

// ================================================================== the sky puddle-whale
export function makeWhale(o = {}) {
  const c = o.color || '#f2a0c0', belly = o.belly || '#fff0f4', key = 'wh' + c + (o.size || 1), mat = furMat({ rough: 0.32, sheen: 0.8, sheenColor: '#ffffff', clearcoat: 0.7, ccRough: 0.2, irid: 0.3 });
  const paint = (p, n, col) => { const u = smooth(-0.05, -0.55, n.y); mix(col, belly, u); if (u > 0.5 && p.z > -0.2 && Math.sin(p.x * 60) > 0.4) col.multiplyScalar(0.9); const [d] = cells(p.x * 6, p.y * 6, p.z * 6); if (n.y > 0.2 && d < 0.18) mix(col, '#ffffff', 0.35); speck(col, p, 0.03); };
  const g = new THREE.Group(), root = grp(g), bod = grp(root);
  blob(bod, [E([0, 0, 0.35], [0.48, 0.44, 0.62], c, { k: 0.2 }), C([0, 0.02, 0.2], [0, 0.05, -0.85], 0.42, 0.14, c, { k: 0.25 }), E([0, -0.12, 0.5], [0.42, 0.3, 0.45], c, { k: 0.15 }),
    C([-0.25, -0.2, 0.92], [0.25, -0.2, 0.92], 0.012, 0.012, darker(c, 0.5), { sub: true, k: 0.03 }), ...[-1, 1].map(s => E([s * 0.34, 0.06, 0.66], [0.07, 0.07, 0.07], '#000', { sub: true, k: 0.05 })),
    E([0, 0.42, 0.45], [0.05, 0.03, 0.04], darker(c, 0.5), { sub: true, k: 0.03 }), C([0, 0.36, -0.1], [0, 0.42, -0.4], 0.05, 0.01, c, { k: 0.08 })], mat, { cell: 0.022, paint, key: key + 'b' });
  const eyes = [-1, 1].map(s => { const e = eye(0.06, '#2a1a3a'); e.position.set(s * 0.355, 0.06, 0.67); e.rotation.y = s * 0.85; bod.add(e); return e; });
  const fl = [-1, 1].map(s => { const f = grp(bod, s * 0.38, -0.18, 0.4); blob(f, [E([s * 0.22, -0.05, -0.08], [0.26, 0.035, 0.12], c, { rot: [0, s * -0.4, s * -0.3], k: 0.05 })], mat, { cell: 0.012, paint, key: key + 'f' + s }); return f; });
  const tail = grp(bod, 0, 0.05, -0.85); blob(tail, [C([0, 0, 0], [0, 0, -0.2], 0.13, 0.08, c, { k: 0.05 }), ...[-1, 1].map(s => E([s * 0.22, 0, -0.3], [0.26, 0.03, 0.12], c, { rot: [0, s * 0.45, 0], k: 0.06 }))], mat, { cell: 0.012, paint, key: key + 't' });
  // a little fountain of sparkly mist now and then
  const n = 40, geo = new THREE.BufferGeometry(), pp = new Float32Array(n * 3), life = new Float32Array(n), vel = []; geo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const mist = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, map: glowTex(), color: '#d8f4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); mist.frustumCulled = false; bod.add(mist);
  for (let i = 0; i < n; i++) vel.push(V(0, 0, 0)); let puff = 2;
  root.scale.setScalar(o.size || 1);
  const bl = blinker(eyes); g.userData.S = { mode: 'idle' }; g.flies = true; g.seat = 0.5 * (o.size || 1);
  g.tick = (dt, t) => { bl(dt);
    bod.rotation.x = Math.sin(t * 0.9) * 0.05; bod.position.y = Math.sin(t * 0.9) * 0.05; tail.rotation.x = Math.sin(t * 1.8) * 0.35; fl.forEach((f, i) => f.rotation.z = (i ? 1 : -1) * Math.sin(t * 1.8 + 0.5) * 0.3);
    puff -= dt; if (puff < 0) { puff = R(3, 6); for (let i = 0; i < n; i++) { life[i] = R(0.6, 1.3); pp.set([R(-0.03, 0.03), 0.45, 0.45], i * 3); vel[i].set(R(-0.4, 0.4), R(1.2, 2.2), R(-0.4, 0.4)); } }
    for (let i = 0; i < n; i++) { if (life[i] > 0) { life[i] -= dt; vel[i].y -= dt * 3; pp[i * 3] += vel[i].x * dt; pp[i * 3 + 1] += vel[i].y * dt; pp[i * 3 + 2] += vel[i].z * dt; } else pp[i * 3 + 1] = -99; } geo.attributes.position.needsUpdate = true; };
  return g;
}

// ================================================================== Sir Reginald the toad (with his crown)
export function makeToad() {
  const mat = furMat({ rough: 0.4, sheen: 0.4, clearcoat: 0.8, ccRough: 0.3 }), c = '#7a8a3a', b = '#e8dca8';
  const paint = (p, n, col) => { mix(col, b, smooth(-0.1, -0.6, n.y)); const [d] = cells(p.x * 30, p.y * 30, p.z * 30); if (n.y > -0.2 && d < 0.25) col.multiplyScalar(0.7); if (fbm(p.x * 12, p.y * 12, p.z * 12) > 0.6 && n.y > 0) col.lerp(TMP.set('#4a5a2a'), 0.5); speck(col, p, 0.05, 60); };
  const g = new THREE.Group(), root = grp(g), bod = grp(root);
  blob(bod, [E([0, 0.08, 0], [0.11, 0.075, 0.12], c, { k: 0.05 }), E([0, 0.1, 0.08], [0.1, 0.06, 0.08], c, { k: 0.05 }), ...[-1, 1].map(s => E([s * 0.05, 0.145, 0.09], [0.04, 0.04, 0.04], c, { k: 0.03 })),
    C([-0.07, 0.085, 0.155], [0.07, 0.085, 0.155], 0.004, 0.004, '#3a2a1a', { sub: true, k: 0.01 }), ...[-1, 1].flatMap(s => [E([s * 0.11, 0.05, -0.04], [0.05, 0.04, 0.08], c, { k: 0.03 }), E([s * 0.13, 0.012, 0.02], [0.04, 0.012, 0.05], c, { k: 0.02 }), E([s * 0.07, 0.03, 0.09], [0.025, 0.04, 0.025], c, { k: 0.02 })])],
    mat, { cell: 0.0045, paint, bump: 0.004, bumpFreq: 60, key: 'toad' });
  const eyes = [-1, 1].map(s => { const e = eye(0.028, '#d8a020', { pupil: 'bar' }); e.position.set(s * 0.052, 0.155, 0.1); e.rotation.y = s * 0.5; bod.add(e); return e; });
  const gold = furMat({ sheen: 0.2, rough: 0.25, metal: 1 }); const cr = grp(bod, 0, 0.17, 0.02);
  blob(cr, [C([0, 0, 0], [0, 0.018, 0], 0.03, 0.032, '#e8c050', { k: 0.004 }), C([0, 0.004, 0], [0, 0.03, 0], 0.024, 0.026, '#e8c050', { sub: true, k: 0.003 }), ...[0, 1, 2, 3, 4].map(k => { const a = k / 5 * Math.PI * 2; return C([Math.cos(a) * 0.029, 0.018, Math.sin(a) * 0.029], [Math.cos(a) * 0.031, 0.04, Math.sin(a) * 0.031], 0.006, 0.002, '#f0d060', { k: 0.004 }); })], gold, { cell: 0.0018, key: 'toadcrown' });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.007), new THREE.MeshPhysicalMaterial({ color: '#ff3060', transmission: 0.6, roughness: 0, emissive: '#a01030', emissiveIntensity: 0.6 })); gem.position.set(0, 0.01, 0.031); cr.add(gem);
  root.scale.setScalar(1);
  const bl = blinker(eyes); let hop = 0; g.userData.S = { mode: 'idle' };
  g.tick = (dt, t, speed = 0) => { bl(dt); if (speed > 0.3) hop += dt * 5; else hop = 0; const h = Math.max(0, Math.sin(hop)); bod.position.y = h * 0.08; bod.rotation.x = -h * 0.3; bod.scale.set(1, 1 + Math.sin(t * 5) * 0.02 * (speed > 0.3 ? 0 : 1), 1); };
  return g;
}

// ================================================================== moths and the snickerwing
function mothWingTex() {
  return paintTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w * 0.15, h * 0.2, 10, w * 0.4, h * 0.4, w * 0.8); g.addColorStop(0, '#e8ffd8'); g.addColorStop(0.5, '#9ae8a8'); g.addColorStop(1, '#5ac890'); x.fillStyle = g; x.beginPath();
    x.moveTo(0, 20); x.bezierCurveTo(w * 0.5, -10, w * 1.0, h * 0.1, w * 0.95, h * 0.4); x.bezierCurveTo(w * 0.9, h * 0.55, w * 0.6, h * 0.55, w * 0.55, h * 0.62); x.bezierCurveTo(w * 0.62, h * 0.8, w * 0.5, h * 0.98, w * 0.45, h); x.bezierCurveTo(w * 0.35, h * 0.8, w * 0.1, h * 0.6, 0, h * 0.5); x.closePath(); x.fill();
    x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(180,90,120,.9)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(w * 0.5, -6, w, h * 0.12, w * 0.95, h * 0.4); x.stroke();
    x.strokeStyle = 'rgba(40,90,60,.35)'; x.lineWidth = 1.5; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(0, h * 0.3); x.quadraticCurveTo(w * 0.4, h * (0.2 + k * 0.05), w * (0.5 + k * 0.05), h * (0.1 + k * 0.08)); x.stroke(); }
    for (const [ex, ey, r] of [[w * 0.55, h * 0.3, 18], [w * 0.4, h * 0.7, 12]]) { x.fillStyle = '#f8e070'; x.beginPath(); x.arc(ex, ey, r, 0, 7); x.fill(); x.fillStyle = '#a04a6a'; x.beginPath(); x.arc(ex, ey, r * 0.65, 0, 7); x.fill(); x.fillStyle = '#2a1a2a'; x.beginPath(); x.arc(ex, ey, r * 0.3, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - r * 0.2, ey - r * 0.2, r * 0.12, 0, 7); x.fill(); }
    const e = x.createLinearGradient(0, 0, w, h); e.addColorStop(0.6, 'rgba(255,255,255,0)'); e.addColorStop(1, 'rgba(230,255,240,.6)'); x.fillStyle = e; x.fillRect(0, 0, w, h); });
}
let MWT = null;
export function makeLunaMoth() {
  MWT = MWT || mothWingTex();
  const g = new THREE.Group(), root = grp(g, 0, 0.0, 0), bod = grp(root), mat = furMat({ rough: 0.95, sheen: 1, sheenColor: '#ffffff', sheenAmt: 0.8 });
  blob(bod, [E([0, 0, 0.04], [0.035, 0.035, 0.04], '#f8f8f0', { k: 0.02 }), C([0, 0, 0.02], [0, -0.01, -0.12], 0.03, 0.014, '#e8f8e0', { k: 0.02 }), E([0, 0.005, 0.085], [0.025, 0.024, 0.024], '#f0f0e8', { k: 0.015 })], mat, { cell: 0.003, bump: 0.004, bumpFreq: 150, paint: (p, n, c) => { if (Math.sin(p.z * 160) > 0.5 && p.z < 0.02) c.multiplyScalar(0.9); }, key: 'mothb' });
  const eyes = [-1, 1].map(s => { const e = eye(0.012, '#1a1a2a'); e.position.set(s * 0.018, 0.012, 0.1); e.rotation.y = s * 0.5; bod.add(e); return e; });
  const fm = new THREE.MeshStandardMaterial({ color: '#d8c878', side: THREE.DoubleSide, roughness: 0.8 });
  for (const s of [-1, 1]) { const ant = new THREE.Mesh(strandGeo([{ pts: [[s * 0.01, 0.02, 0.1], [s * 0.04, 0.06, 0.13], [s * 0.07, 0.08, 0.12]], r0: 0.002, r1: 0.001, col: '#c8b868' }], { radial: 4, seg: 5 }), fm); bod.add(ant);
    for (let k = 0; k < 8; k++) { const t = k / 8, f = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.025 * Math.sin(t * Math.PI + 0.3)), fm); f.position.set(s * (0.015 + t * 0.05), 0.035 + t * 0.045, 0.11 + t * 0.02 - t * t * 0.03); f.rotation.z = s * 0.8; bod.add(f); } }
  const wm = new THREE.MeshStandardMaterial({ map: MWT, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, roughness: 0.75, emissive: '#5ac890', emissiveIntensity: 0.35, emissiveMap: MWT });
  const wings = [-1, 1].map(s => { const h = grp(bod, s * 0.02, 0.01, 0.04); const geo = new THREE.PlaneGeometry(0.28, 0.32, 4, 4); geo.translate(0.14, -0.16, 0); geo.rotateX(-Math.PI / 2); if (s < 0) geo.scale(-1, 1, 1);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.abs(p.getX(i)) * 0.15); geo.computeVertexNormals(); h.add(new THREE.Mesh(geo, wm)); return [h, s]; });
  const l = new Lamp('#9af0b8', 0.8, 2.5, 1.5); bod.add(l);
  root.scale.setScalar(1.3); const bl = blinker(eyes); g.userData.S = { mode: 'fly' }; g.flies = true;
  g.tick = (dt, t) => { bl(dt); wings.forEach(([h, s]) => h.rotation.z = s * (0.3 + Math.sin(t * 9) * 0.75)); bod.position.y = 1.0 + Math.sin(t * 2.3) * 0.08; bod.rotation.x = 0.15; };
  return g;
}
export function makeSnickerwing() {
  const g = new THREE.Group(), root = grp(g), bod = grp(root), c = '#6a4aa8', mat = furMat({ rough: 0.9, sheen: 1, sheenColor: '#e8d8ff', sheenAmt: 0.6 });
  blob(bod, [E([0, 0, 0], [0.13, 0.13, 0.12], c, { k: 0.06 }), E([0, -0.04, 0.06], [0.09, 0.08, 0.06], '#c8b0f0', { k: 0.05 }),
    ...[-1, 1].flatMap(s => [C([s * 0.06, 0.08, -0.01], [s * 0.13, 0.22, -0.03], 0.05, 0.012, c, { k: 0.03 }), C([s * 0.065, 0.09, 0.01], [s * 0.125, 0.2, 0.0], 0.03, 0.005, '#f0a0c8', { sub: true, k: 0.015 }), E([s * 0.05, 0.03, 0.1], [0.04, 0.04, 0.04], '#000', { sub: true, k: 0.02 })]),
    E([0, -0.02, 0.12], [0.06, 0.025, 0.03], '#2a1030', { sub: true, k: 0.02 }), E([0, -0.04, 0.115], [0.035, 0.012, 0.02], '#f070a0', { k: 0.01 }), E([0, 0.015, 0.125], [0.012, 0.008, 0.008], '#3a2a4a', { k: 0.005 })],
    mat, { cell: 0.0045, bump: 0.006, bumpFreq: 70, key: 'snick' });
  const eyes = [-1, 1].map(s => { const e = eye(0.035, '#ffb020'); e.position.set(s * 0.05, 0.035, 0.105); e.rotation.y = s * 0.3; bod.add(e); return e; });
  const wings = [-1, 1].map(s => { const w = membraneWing(bod, s, { span: 0.3, color: '#8a6ac8', vein: '#3a2a5a', bone: '#4a3a6a' }); w.root.position.set(s * 0.1, 0.02, -0.02); return w; });
  root.scale.setScalar(1.15); const bl = blinker(eyes); g.userData.S = { mode: 'fly' }; g.flies = true; let gig = 0;
  g.tick = (dt, t) => { bl(dt); wings.forEach(w => w.pose(1, Math.sin(t * 13) * 0.8)); gig -= dt; if (gig < 0) gig = R(2, 5); const k = gig < 0.5 ? Math.sin(gig * 40) * 0.04 : 0; bod.position.y = 1.0 + Math.sin(t * 2.6) * 0.1 + k; bod.rotation.z = k * 2; };
  return g;
}

// ================================================================== the giant tortoise (a mount)
export function makeTortoise() {
  const mat = furMat({ rough: 0.55, sheen: 0.3, clearcoat: 0.35 }), skin = '#8a8a68', shell = '#6a4a2a';
  const g = new THREE.Group(), root = grp(g), bod = grp(root);
  const sp = (p, n, c) => { const [d, d2] = cells(p.x * 2.6, p.y * 1.5, p.z * 2.6); const e = d2 - d; if (e < 0.08) c.set('#2a1a10'); else { mix(c, '#c89a4a', smooth(0.6, 0.1, d) * 0.6); if (Math.sin(d * 60) > 0.7) c.multiplyScalar(0.82); } if (p.y < 0.52) { c.set('#5a3a1e'); if (Math.sin(Math.atan2(p.x, p.z) * 22) > 0.85) c.multiplyScalar(0.6); } speck(c, p, 0.06, 14); };
  blob(bod, [E([0, 0.75, 0], [0.82, 0.55, 1.0], shell, { k: 0.15 }), E([0, 0.5, 0], [0.9, 0.13, 1.06], '#5a3a20', { k: 0.15 }), E([0, 0.32, 0], [0.7, 0.16, 0.85], '#d8c890', { sub: false, k: 0.1, hard: false }), B([0, 0.0, 0], [1.2, 0.3, 1.3], 0.0, '#000', { sub: true, k: 0.02 })], mat, { cell: 0.035, paint: sp, key: 'tort' });
  const skinP = (p, n, c) => { scales(c, p, 30, 0.8); speck(c, p); };
  const neck = grp(bod, 0, 0.55, 0.9), head = grp(neck, 0, 0.18, 0.42);
  blob(neck, [C([0, 0, -0.1], [0, 0.18, 0.42], 0.22, 0.15, skin, { k: 0.08 })], mat, { cell: 0.025, paint: skinP, key: 'tortn' });
  blob(head, [E([0, 0, 0.05], [0.17, 0.15, 0.22], skin, { k: 0.08 }), E([0, -0.04, 0.22], [0.12, 0.09, 0.08], '#9a9a78', { k: 0.06 }), C([-0.11, -0.07, 0.24], [0.11, -0.07, 0.24], 0.008, 0.008, '#2a2a1a', { sub: true, k: 0.02 }), ...[-1, 1].map(s => E([s * 0.11, 0.05, 0.12], [0.05, 0.05, 0.05], '#000', { sub: true, k: 0.03 }))], mat, { cell: 0.012, paint: skinP, key: 'torth' });
  const eyes = [-1, 1].map(s => { const e = eye(0.042, '#3a2a10'); e.position.set(s * 0.115, 0.05, 0.13); e.rotation.y = s * 0.6; head.add(e); return e; });
  const legs = [];
  for (const [s, f] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const l = grp(bod, s * 0.68, 0.45, f * 0.68); blob(l, [C([0, 0, 0], [s * 0.1, -0.38, 0], 0.17, 0.16, skin, { k: 0.06 }), E([s * 0.1, -0.4, 0.05], [0.18, 0.08, 0.2], skin, { k: 0.05 }), ...[-0.5, 0, 0.5].map(a => E([s * 0.1 + Math.sin(a) * 0.12, -0.43, 0.05 + Math.cos(a) * 0.16], [0.035, 0.03, 0.04], '#e8e0c8', { k: 0.02 }))], mat, { cell: 0.02, paint: skinP, key: 'tortl' + s }); legs.push([l, f]); }
  const tail = grp(bod, 0, 0.45, -0.98); blob(tail, [C([0, 0, 0], [0, -0.1, -0.22], 0.08, 0.02, skin)], mat, { cell: 0.015, paint: skinP, key: 'tortt' });
  const bl = blinker(eyes); let ph = 0; g.seat = 1.3;
  g.tick = (dt, t, speed = 0) => { bl(dt); const mv = Math.min(1, speed / 2); ph += dt * (1 + speed * 0.9);
    legs.forEach(([l, f], i) => { l.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.35 * mv; });
    bod.position.y = Math.abs(Math.sin(ph)) * 0.03 * mv; bod.rotation.z = Math.sin(ph) * 0.02 * mv; neck.rotation.x = -0.1 + Math.sin(t * 0.6) * 0.08; neck.rotation.y = mv ? 0 : Math.sin(t * 0.3) * 0.3; tail.rotation.y = Math.sin(t) * 0.2; };
  return g;
}

// ================================================================== the great stag beetle (a mount)
export function makeBeetle() {
  const shell = furMat({ rough: 0.18, sheen: 0.2, clearcoat: 1, ccRough: 0.05, irid: 1, metal: 0.3 }), dull = furMat({ rough: 0.4, sheen: 0.1, clearcoat: 0.6 });
  const g = new THREE.Group(), root = grp(g), bod = grp(root, 0, 0, 0), c = '#1a3a2a';
  const paint = (p, n, col) => { if (Math.abs(p.x) < 0.015 && p.z < 0.25 && p.y > 0.6) col.set('#050a08'); mix(col, '#3a8a5a', smooth(0.5, 1, n.y) * 0.5); col.multiplyScalar(0.9 + fbm(p.x * 20, p.y * 20, p.z * 20) * 0.2); };
  blob(bod, [E([0, 0.62, -0.25], [0.55, 0.34, 0.75], c, { k: 0.06 }), E([0, 0.6, 0.55], [0.45, 0.26, 0.26], c, { k: 0.08 }), E([0, 0.55, 0.85], [0.3, 0.18, 0.18], '#122218', { k: 0.06 }), B([0, 0.3, 0], [0.7, 0.18, 1.2], 0.0, '#000', { sub: true, k: 0.05 }), E([0, 0.45, -0.1], [0.42, 0.12, 0.7], '#0e1a12', { k: 0.05 })], shell, { cell: 0.022, paint, key: 'beet' });
  const mand = []; for (const s of [-1, 1]) { const m = grp(bod, s * 0.12, 0.55, 0.98); blob(m, [C([0, 0, 0], [s * 0.15, 0.08, 0.35], 0.06, 0.04, '#3a2010'), C([s * 0.15, 0.08, 0.35], [s * 0.02, 0.14, 0.6], 0.04, 0.012, '#4a2814'), C([s * 0.1, 0.1, 0.42], [s * 0.2, 0.18, 0.48], 0.02, 0.006, '#4a2814')], dull, { cell: 0.01, key: 'mand' + s }); mand.push([m, s]); }
  const eyes = [-1, 1].map(s => { const e = eye(0.05, '#2a1a10'); e.position.set(s * 0.24, 0.62, 0.92); e.rotation.y = s * 0.7; bod.add(e); return e; });
  for (const s of [-1, 1]) { const a = new THREE.Mesh(strandGeo([{ pts: [[s * 0.18, 0.62, 0.98], [s * 0.3, 0.75, 1.1], [s * 0.42, 0.78, 1.12]], r0: 0.012, r1: 0.008, col: '#2a1a10' }], { seg: 6 }), dull); bod.add(a); }
  const legs = [];
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, z = 0.45 - Math.floor(i / 2) * 0.45, hip = grp(bod, s * 0.36, 0.45, z), knee = grp(hip, s * 0.5, 0.2, 0);
    blob(hip, [C([0, 0, 0], [s * 0.5, 0.2, 0], 0.06, 0.05, '#1a120c'), E([s * 0.5, 0.2, 0], [0.06, 0.06, 0.06], '#2a1a10')], dull, { cell: 0.012, key: 'bl1' + s });
    blob(knee, [C([0, 0, 0], [s * 0.28, -0.6, 0.05], 0.045, 0.028, '#1a120c'), ...[0, 1, 2].map(k => E([s * (0.29 + k * 0.03), -0.62 - k * 0.01, 0.06 + k * 0.05], [0.025, 0.018, 0.035], '#2a1a10', { k: 0.012 })), ...[0.3, 0.6].map(k => E([s * 0.28 * k, -0.6 * k, 0.05 * k], [0.05, 0.03, 0.05], '#2a1a10', { k: 0.02 }))], dull, { cell: 0.01, key: 'bl2' + s });
    legs.push([hip, knee, s, i]); }
  const bl = blinker(eyes); let ph = 0; g.seat = 1.0;
  g.tick = (dt, t, speed = 0) => { bl(dt); const mv = Math.min(1, speed / 2); ph += dt * (2 + speed * 1.6);
    legs.forEach(([h, k, s, i]) => { const p = ph + (i % 2 ? 0 : Math.PI) + Math.floor(i / 2) * 2.1; h.rotation.y = Math.sin(p) * 0.35 * mv; h.rotation.z = s * Math.max(0, Math.cos(p)) * 0.25 * mv; });
    mand.forEach(([m, s]) => m.rotation.y = s * (0.1 + Math.sin(t * 1.5) * 0.08)); bod.position.y = Math.sin(ph * 2) * 0.01 * mv; };
  return g;
}
