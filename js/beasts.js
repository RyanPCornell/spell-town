// The animals of Spell Town, sculpted (see sculpt.js): four-legged pets, birds, horses and their magical
// cousins, and the hippogriff. Every maker returns a Group facing +z, standing on y = 0, with
// g.tick(dt, t, speed, air). Mounts also carry g.seat (saddle height); the rider sets g.flying.
import * as THREE from 'three';
import { E, C, B, F, sdfOf, blob, grp, furMat, sway, eye, blinker, featherWing, featherMat, featherGeo, placed, merged, strandGeo, noise, fbm, cells, smooth, R } from './sculpt.js';
import { Lamp } from './fx.js';
import { glowTex } from './build.js';

const TMP = new THREE.Color(), mix = (c, hex, t) => { if (t > 0) c.lerp(TMP.set(hex), Math.min(1, t)); }, speck = (c, p, a = 0.07, f = 26) => c.multiplyScalar(1 - a + 2 * a * noise(p.x * f, p.y * f, p.z * f));
const lighter = (hex, k = 1.35) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const darker = (hex, k = 0.6) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const sparkle = (n, color, size = 0.05) => { const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; return pts; };

// ================================================================== four-legged pets
// o: { id, color, belly, muzzle, nose, len, girth, leg, head, neck, snout, ears, earSize, tail, tailLen, legR, pattern,
//      bump, eyeR, iris, pupil, size, gloss, glow, trunk, frill }
export function critter(o = {}) {
  const key = o.id || JSON.stringify(o);
  const L = o.len ?? 0.3, G = o.girth ?? 0.19, leg = o.leg ?? 0.24, hr = o.head ?? 0.22, nk = o.neck ?? 0.04, y = leg + G, col = o.color || '#c8843a';
  const belly = o.belly || lighter(col, 1.5), muz = o.muzzle || belly, nose = o.nose || '#2a1a1a', inner = o.inner || '#f0a0a8';
  const mat = furMat({ clearcoat: o.gloss || 0, rough: o.gloss ? 0.4 : 0.8, sheenColor: o.sheen || '#fff0e0', emissive: o.emis, emissiveIntensity: 0.25 });
  const pat = o.pattern || [];
  const paint = (p, n, c) => {
    mix(c, belly, smooth(-0.15, -0.75, n.y) * (p.y < y + G * 0.2 ? 1 : 0));
    if (pat.includes('tabby') && p.y > y - G * 0.2) { const s = Math.sin(p.z * 40 + fbm(p.x * 6, p.y * 6, p.z * 6) * 5 + Math.abs(p.x) * 12); if (s > 0.5) c.multiplyScalar(0.62); }
    if (pat.includes('spots')) { const [d] = cells(p.x * 9 + 3, p.y * 9, p.z * 9); if (d < 0.24) c.set('#1a1a1e'); }
    if (pat.includes('patches')) { if (fbm(p.x * 3 + 7, p.y * 3, p.z * 3) > 0.62) c.set(o.patch || '#3a2a20'); }
    if (pat.includes('socks') && p.y < leg * 0.55) mix(c, o.sock || '#fbf6ee', smooth(leg * 0.62, leg * 0.42, p.y));
    if (pat.includes('saddle') && p.y > y + G * 0.35 && Math.abs(p.z) < L * 0.9) mix(c, o.saddle || '#2a1a14', 0.85);
    if (pat.includes('chest') && p.z > L * 0.4 && n.z > 0.1 && p.y < y + G * 0.6) mix(c, belly, 0.9);
    speck(c, p, o.speck ?? 0.06);
  };
  const g = new THREE.Group(), root = grp(g), body = grp(root);
  // torso, neck and the bumps where the legs join
  const T = [
    E([0, y + 0.01, L * 0.5], [G * 1.0, G * 1.02, G * 1.05], col, { k: G * 0.4 }),
    E([0, y, -L * 0.45], [G * 0.98, G * 0.98, G * 1.05], col, { k: G * 0.4 }),
    C([0, y, -L * 0.4], [0, y, L * 0.4], G * 0.88, G * 0.95, col, { k: G * 0.4 }),
    ...[-1, 1].flatMap(s => [E([s * G * 0.52, y - G * 0.4, L * 0.55], [G * 0.36, G * 0.62, G * 0.42], col, { k: G * 0.3 }), E([s * G * 0.52, y - G * 0.35, -L * 0.55], [G * 0.42, G * 0.68, G * 0.5], col, { k: G * 0.3 })]),
    C([0, y + G * 0.25, L * 0.6], [0, y + G * 0.55 + nk, L * 0.78 + G * 0.2 + nk * 0.25], G * 0.62, Math.min(G * 0.6, hr * 0.62), col, { k: G * 0.35 }),
    o.fluffyChest && E([0, y + G * 0.1, L * 0.85], [G * 0.75, G * 0.85, G * 0.55], belly, { k: G * 0.3 }),
    o.hump && E([0, y + G * 0.65, L * 0.35], [G * 0.6, G * 0.5, G * 0.7], col, { k: G * 0.4 }),
  ];
  blob(body, T, mat, { cell: G * 0.07, paint, bump: o.bump || 0, bumpFreq: 14 / G * 0.2, key: key + 't' });
  // head
  const hc = [0, y + G * 0.55 + nk + hr * 0.62, L * 0.78 + G * 0.3 + nk * 0.3 + hr * 0.2];
  const neck = grp(body, 0, y + G * 0.3, L * 0.62), head = grp(neck, hc[0], hc[1] - (y + G * 0.3), hc[2] - L * 0.62);
  const sn = o.snout ?? 0.35, mw = hr * (o.muzzleW ?? 0.48), mz = hr * 0.62 + sn * hr * 0.5, my = -hr * 0.28, er = hr * (o.eyeR ?? 0.24), es = o.earSize ?? 1;
  const ex = hr * 0.42, ey = hr * 0.1, ez = hr * 0.66;
  const H = [
    E([0, 0, 0], [hr, hr * 0.9, hr * 0.92], col, { k: hr * 0.3 }),
    ...[-1, 1].map(s => E([s * hr * 0.5, -hr * 0.28, hr * 0.25], [hr * 0.5, hr * 0.42, hr * 0.48], o.cheek || col, { k: hr * 0.3 })),
    E([0, my, mz], [mw, mw * 0.72, hr * 0.32 + sn * hr * 0.45], muz, { k: hr * 0.28 }),
    E([0, my + hr * 0.12, mz + hr * 0.26 + sn * hr * 0.4], [hr * 0.15, hr * 0.1, hr * 0.1], nose, { k: hr * 0.05 }),
    ...[-1, 1].map(s => C([0, my - hr * 0.05, mz + hr * 0.2 + sn * hr * 0.38], [s * mw * 0.55, my - hr * 0.16, mz + hr * 0.12 + sn * hr * 0.3], hr * 0.016, hr * 0.012, '#3a2222', { sub: true, k: hr * 0.03 })),
    ...[-1, 1].map(s => E([s * ex, ey, ez], [er * 0.92, er * 0.92, er * 0.92], darker(col, 0.5), { sub: true, k: er * 0.45 })),
  ];
  const ears = o.ears || 'cat';
  for (const s of [-1, 1]) {
    if (ears === 'cat' || ears === 'fox') { const b = [s * hr * 0.48, hr * 0.6, -hr * 0.12], t = [s * hr * (0.7 + es * 0.08), hr * (0.95 + es * 0.45), -hr * 0.22];
      H.push(C(b, t, hr * 0.3 * es, hr * 0.025, o.earCol || col, { k: hr * 0.12 }), C([b[0] * 0.95, b[1] + hr * 0.05, b[2] + hr * 0.13], [t[0] * 0.95, t[1] - hr * 0.08, t[2] + hr * 0.08], hr * 0.22 * es, hr * 0.01, inner, { sub: true, k: hr * 0.06 })); }
    if (ears === 'dog') H.push(E([s * hr * 0.82, -hr * 0.02, -hr * 0.08], [hr * 0.16, hr * 0.5 * es, hr * 0.34], o.earCol || darker(col, 0.8), { rot: [0.1, 0, s * 0.38], k: hr * 0.12 }));
    if (ears === 'perk') H.push(E([s * hr * 0.55, hr * 0.7, -hr * 0.1], [hr * 0.2, hr * 0.32 * es, hr * 0.12], o.earCol || col, { rot: [0, 0, -s * 0.3], k: hr * 0.12 }), E([s * hr * 0.55, hr * 0.72, -hr * 0.02], [hr * 0.13, hr * 0.24 * es, hr * 0.06], inner, { rot: [0, 0, -s * 0.3], sub: true, k: hr * 0.04 }));
    if (ears === 'round') H.push(E([s * hr * 0.62, hr * 0.62, -hr * 0.1], [hr * 0.28 * es, hr * 0.26 * es, hr * 0.13], o.earCol || col, { k: hr * 0.1 }), E([s * hr * 0.62, hr * 0.62, -hr * 0.0], [hr * 0.17 * es, hr * 0.15 * es, hr * 0.08], inner, { sub: true, k: hr * 0.05 }));
    if (ears === 'tall') H.push(E([s * hr * 0.32, hr * 1.35, -hr * 0.2], [hr * 0.2, hr * 0.78 * es, hr * 0.11], o.earCol || col, { rot: [-0.2, 0, -s * 0.18], k: hr * 0.15 }), E([s * hr * 0.33, hr * 1.38, -hr * 0.11], [hr * 0.12, hr * 0.62 * es, hr * 0.06], inner, { rot: [-0.2, 0, -s * 0.18], sub: true, k: hr * 0.05 }));
    if (ears === 'leaf') H.push(E([s * hr * 0.5, hr * 0.85, -hr * 0.12], [hr * 0.13, hr * 0.34, hr * 0.08], o.earCol || col, { rot: [0, 0, -s * 0.38], k: hr * 0.1 }));
    if (ears === 'tiny') H.push(E([s * hr * 0.72, hr * 0.38, -hr * 0.12], [hr * 0.13, hr * 0.11, hr * 0.07], o.earCol || col, { k: hr * 0.06 }));
    if (ears === 'flap') H.push(E([s * hr * 0.88, -hr * 0.05, -hr * 0.25], [hr * 0.1, hr * 0.6, hr * 0.5], o.earCol || col, { rot: [0, s * 0.4, 0], k: hr * 0.12 }));
  }
  if (o.frill) H.push(E([0, hr * 0.35, -hr * 0.45], [hr * 1.25, hr * 0.95, hr * 0.16], o.frill, { rot: [-0.55, 0, 0], k: hr * 0.2 }), ...[-1, 0, 1].map(s => C([s * hr * 0.4, s ? hr * 0.45 : -hr * 0.05, s ? hr * 0.35 : mz + hr * 0.1], [s * hr * 0.5, s ? hr * 1.0 : hr * 0.2, s ? hr * 1.3 : mz + hr * 0.45], hr * (s ? 0.14 : 0.1), hr * 0.015, '#f4ead0', { k: hr * 0.06 })));
  if (o.mane) for (let k = 0; k < 6; k++) H.push(E([0, hr * (0.7 - k * 0.05), -hr * (0.2 + k * 0.25)], [hr * 0.3, hr * 0.25, hr * 0.3], o.mane, { k: hr * 0.2 }));
  const hpaint = (p, n, c) => { if (o.mask) { const front = smooth(0.1, 0.7, n.z) * smooth(hr * 0.1, -hr * 0.4, p.y); mix(c, o.mask, front); } if (o.blaze) mix(c, '#fbf6ee', smooth(hr * 0.16, hr * 0.06, Math.abs(p.x)) * smooth(-0.1, 0.4, n.z)); speck(c, p, o.speck ?? 0.05, 40); };
  blob(head, H, mat, { cell: hr * 0.055, paint: hpaint, bump: (o.bump || 0) * 0.6, bumpFreq: 14 / G * 0.2, key: key + 'h' });
  const eyes = [-1, 1].map(s => { const e = eye(er, o.iris || '#5a3a1a', { pupil: o.pupil, glow: o.eyeGlow }); e.position.set(s * ex, ey, ez - er * 0.3); e.rotation.y = s * 0.32; e.rotation.x = -0.05; head.add(e); return e; });
  if (o.trunk) { const tr = grp(head, 0, my, mz + hr * 0.1); blob(tr, [C([0, 0, 0], [0, -hr * 0.45, hr * 0.35], hr * 0.22, hr * 0.15, col), C([0, -hr * 0.45, hr * 0.35], [0, -hr * 0.95, hr * 0.4], hr * 0.15, hr * 0.1, col), E([0, -hr * 1.0, hr * 0.43], [hr * 0.12, hr * 0.06, hr * 0.12], darker(col, 0.8))], mat, { cell: hr * 0.05, paint: (p, n, c) => { if (Math.sin(p.y * 90) > 0.6) c.multiplyScalar(0.85); speck(c, p); }, bump: (o.bump || 0) * 0.4, key: key + 'tr' }); g.trunk = tr;
    const tusk = furMat({ sheen: 0.2, rough: 0.35 }); for (const s of [-1, 1]) blob(head, [C([s * hr * 0.35, my - hr * 0.1, mz], [s * hr * 0.55, -hr * 0.95, mz + hr * 0.35], hr * 0.09, hr * 0.07, '#f4ecd8'), C([s * hr * 0.55, -hr * 0.95, mz + hr * 0.35], [s * hr * 0.45, -hr * 1.1, mz + hr * 0.85], hr * 0.07, hr * 0.02, '#f8f2e4')], tusk, { cell: hr * 0.04, key: key + 'tusk' + s }); }
  // legs: one shared shape, four times
  const lr = o.legR ?? G * 0.33, hipY = y - G * 0.4, tot = hipY - lr * 0.5, u = tot * 0.52, lo = tot - u;
  const legMats = { upper: null, lower: null }; void legMats;
  const legs = [];
  for (const [s, f] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = grp(body, s * G * 0.5, hipY, f * L * 0.55), knee = grp(hip, 0, -u, 0);
    const off = new THREE.Vector3(s * G * 0.5, hipY, f * L * 0.55);
    blob(hip, [C([0, 0, 0], [0, -u, 0], lr * (f > 0 ? 1.05 : 1.25), lr * 0.85, col, { k: lr * 0.3 }), E([0, -u * 0.25, f > 0 ? 0 : -lr * 0.2], [lr * 1.05, u * 0.45, lr * (f > 0 ? 1.0 : 1.3)], col, { k: lr * 0.4 })], mat, { cell: lr * 0.18, paint, offset: off, bump: (o.bump || 0) * 0.5, key: key + 'u' + f });
    const pawP = [C([0, 0, 0], [0, -lo, lr * 0.15], lr * 0.85, lr * 0.72, col, { k: lr * 0.3 }), E([0, -lo + lr * 0.05, lr * 0.4], [lr * 0.95, lr * 0.55, lr * 1.15], o.paw || col, { k: lr * 0.35 }),
      ...(o.hoof ? [] : [-1, 1].map(t => C([t * lr * 0.3, -lo + lr * 0.45, lr * 1.25], [t * lr * 0.3, -lo - lr * 0.2, lr * 1.65], lr * 0.07, lr * 0.07, darker(col), { sub: true, k: lr * 0.1 })))];
    if (o.hoof) pawP.push(C([0, -lo + lr * 0.1, lr * 0.35], [0, -lo - lr * 0.3, lr * 0.4], lr * 0.9, lr * 1.0, o.hoof, { k: lr * 0.1 }));
    blob(knee, pawP, mat, { cell: lr * 0.16, paint, offset: off.clone().add(new THREE.Vector3(0, -u, 0)), bump: (o.bump || 0) * 0.4, key: key + 'l' + f });
    legs.push({ hip, knee, f, s });
  }
  // tail
  const tl = o.tailLen ?? 1, tb = grp(body, 0, y + G * 0.25, -L * 0.5 - G * 0.75), tk = o.tail || 'cat', tm = furMat({ clearcoat: o.gloss || 0, rough: o.gloss ? 0.4 : 0.8, emissive: o.tailGlow, emissiveIntensity: o.tailGlow ? 0.55 : 0 });
  let TP = [], tlen = 0.5 * tl;
  if (tk === 'cat') { TP = [C([0, 0, 0], [0, 0.12 * tl, -0.16 * tl], G * 0.17, G * 0.15, col), C([0, 0.12 * tl, -0.16 * tl], [0, 0.38 * tl, -0.24 * tl], G * 0.15, G * 0.13, col), C([0, 0.38 * tl, -0.24 * tl], [0, 0.56 * tl, -0.14 * tl], G * 0.13, G * 0.11, o.tailTip || col)]; tlen = 0.6 * tl; }
  if (tk === 'fox') { TP = [E([0, 0.02, -0.15 * tl], [G * 0.38, G * 0.36, 0.17 * tl], col), E([0, 0.06 * tl, -0.4 * tl], [G * 0.62, G * 0.58, 0.24 * tl], col), E([0, 0.1 * tl, -0.65 * tl], [G * 0.5, G * 0.46, 0.17 * tl], o.tailTip || '#fbf6ee')]; tlen = 0.8 * tl; }
  if (tk === 'dog') { TP = [C([0, 0, 0], [0, 0.18 * tl, -0.12 * tl], G * 0.18, G * 0.14, col), C([0, 0.18 * tl, -0.12 * tl], [0, 0.34 * tl, -0.06 * tl], G * 0.14, G * 0.08, o.tailTip || col)]; tlen = 0.38 * tl; }
  if (tk === 'plume') { TP = [E([0, 0.12 * tl, -0.05 * tl], [G * 0.45, G * 0.6, G * 0.4], col, { rot: [0.6, 0, 0] }), E([0, 0.26 * tl, 0.06 * tl], [G * 0.55, G * 0.45, G * 0.55], col)]; tlen = 0.35 * tl; }
  if (tk === 'puff') { TP = [E([0, 0.04, -0.03], [G * 0.42, G * 0.42, G * 0.38], o.tailTip || '#fbf8f4')]; tlen = 0.15; }
  if (tk === 'stub') { TP = [E([0, 0, -0.02], [G * 0.2, G * 0.18, G * 0.22], col)]; tlen = 0.1; }
  if (tk === 'otter') { TP = [C([0, 0, 0], [0, -0.1 * tl, -0.55 * tl], G * 0.55, G * 0.12, col)]; tlen = 0.6 * tl; }
  if (tk === 'dino') { TP = [C([0, 0, 0], [0, -0.12, -0.45 * tl], G * 0.72, G * 0.28, col), C([0, -0.12, -0.45 * tl], [0, -0.1, -0.8 * tl], G * 0.28, G * 0.06, col)]; tlen = 0.85 * tl; }
  if (tk === 'rope') { TP = [C([0, 0, 0], [0, -0.2 * tl, -0.1 * tl], G * 0.08, G * 0.06, col), E([0, -0.24 * tl, -0.12 * tl], [G * 0.15, G * 0.22, G * 0.15], o.tailTip || darker(col))]; tlen = 0.3 * tl; }
  const tsw = sway(tm, { base: new THREE.Vector3(), len: tlen, dir: new THREE.Vector3(1, 0, 0), back: new THREE.Vector3(0, -0.3, -1), amp: tk === 'fox' ? 0.08 : 0.1, tag: 'tail' });
  blob(tb, TP, tm, { cell: G * 0.06, paint: (p, n, c) => { if (tk === 'fox') mix(c, o.tailTip || '#fbf6ee', smooth(-0.5 * tl, -0.68 * tl, p.z)); if (pat.includes('tabby') && Math.sin(Math.hypot(p.y, p.z) * 60) > 0.4) c.multiplyScalar(0.65); speck(c, p); }, bump: (o.bump || 0) * (tk === 'fox' ? 1.5 : 1), bumpFreq: 14 / G * 0.2, key: key + 'tail' });
  let glowPts = null;
  if (o.tailGlow) { glowPts = sparkle(40, o.tailGlow, 0.045); tb.add(glowPts); const l = new Lamp(o.tailGlow, 1.2, 2.5, 1.5); l.position.set(0, 0.1, -0.6 * tl); tb.add(l); }
  root.scale.setScalar(o.size || 0.5); g.head = head; g.neck = neck; g.body = body;
  // life
  const bl = blinker(eyes); let ph = 0, look = 0, lookT = 0; const gp = glowPts && glowPts.geometry.attributes.position, gseed = glowPts ? Array.from({ length: 40 }, () => [R(-1, 1), R(0, 1), R(-1, 1), R(0, 6)]) : null;
  g.tick = (dt, t, speed = 0, air) => {
    bl(dt); const sz = o.size || 0.5, sp = speed / sz, mv = Math.min(1, sp / 3);
    ph += dt * (4 + sp * 1.6);
    legs.forEach(({ hip, knee, f }, i) => { const p = ph + (i === 0 || i === 3 ? 0 : Math.PI) + (f < 0 ? 0.4 : 0), sw = Math.sin(p) * 0.55 * mv, lift = Math.max(0, Math.cos(p)) * mv;
      hip.rotation.x += (sw - hip.rotation.x) * Math.min(1, dt * 12); knee.rotation.x += ((f > 0 ? 0.9 : -0.5) * lift * -1 * -1 - knee.rotation.x) * Math.min(1, dt * 12); });
    body.position.y = Math.abs(Math.sin(ph)) * 0.025 * mv + Math.sin(t * 2.2) * 0.004;
    body.scale.set(1 + Math.sin(t * 2.2) * 0.01, 1, 1);
    lookT -= dt; if (lookT < 0) { lookT = R(1.5, 4); look = mv > 0.3 ? 0 : R(-0.7, 0.7); }
    neck.rotation.y += (look - neck.rotation.y) * Math.min(1, dt * 3); head.rotation.x = Math.sin(t * 1.3) * 0.04 + (mv ? Math.sin(ph * 2) * 0.05 : 0);
    tsw.uT.value = t * (mv > 0.3 ? 2.6 : 1); tsw.uBlow.value = mv * 0.08; tb.rotation.y = Math.sin(t * (2 + mv * 6)) * (tk === 'dog' || tk === 'stub' ? 0.5 : 0.18);
    if (g.trunk) g.trunk.rotation.x = Math.sin(t * 1.1) * 0.15;
    if (gp) { gseed.forEach(([x, yy, z, q], i) => { const k = (t * 0.35 + yy) % 1; gp.setXYZ(i, x * 0.12 + Math.sin(t + q) * 0.05, 0.1 + k * 0.35, -0.45 * tl + z * 0.25); }); gp.needsUpdate = true; }
    void air;
  };
  return g;
}

export const PET_SPECS = {
  cat: o => ({ id: 'cat' + o.color, color: o.color, belly: o.color === '#1a1820' ? '#2a2830' : '#f4e8d8', muzzle: o.color === '#1a1820' ? '#24222a' : '#f6ece0', nose: '#d87a8a', ears: 'cat', tail: 'cat', snout: 0.15, head: 0.24, eyeR: 0.27, iris: o.color === '#1a1820' ? '#e8c030' : '#6aa040', pupil: 'slit', pattern: o.color === '#1a1820' ? [] : ['tabby', 'chest'], legR: 0.055, size: 0.42, len: 0.3, girth: 0.17, sheen: '#ffe8c0' }),
  dog: o => ({ id: 'dog' + o.color + !!o.spots + !!o.fluffy, color: o.color, belly: o.spots ? '#f8f8f8' : '#f8eedc', muzzle: o.spots ? '#f8f8f8' : '#f8eedc', ears: o.fluffy ? 'perk' : o.color === '#e09a4a' ? 'perk' : 'dog', earSize: o.color === '#e09a4a' ? 1.5 : 1, tail: o.fluffy ? 'plume' : o.color === '#e09a4a' ? 'stub' : 'dog',
    earCol: o.spots ? '#2a2a2e' : undefined, snout: o.fluffy ? 0.3 : 0.85, head: 0.23, leg: o.color === '#e09a4a' ? 0.13 : 0.24, len: o.color === '#e09a4a' ? 0.38 : 0.3, pattern: o.spots ? ['spots'] : o.color === '#e09a4a' ? ['chest', 'socks'] : ['chest'], bump: o.fluffy ? 0.045 : o.color === '#d8b880' ? 0.04 : 0, iris: '#4a2a14', size: o.fluffy ? 0.42 : 0.52, fluffyChest: o.fluffy, blaze: o.color === '#e09a4a' }),
  bear: o => ({ id: 'bear' + o.color, color: o.color, belly: lighter(o.color, 1.25), muzzle: lighter(o.color, 1.5), ears: 'round', tail: 'stub', snout: 0.4, head: 0.24, leg: 0.16, girth: 0.24, legR: 0.09, iris: '#2a1a10', size: 0.55, bump: 0.02 }),
  alpaca: o => ({ id: 'alpaca' + o.color, color: o.color, belly: o.color, muzzle: lighter(o.color, 1.08), nose: '#4a3a3a', ears: 'leaf', tail: 'puff', tailTip: o.color, snout: 0.35, head: 0.2, neck: 0.32, leg: 0.3, legR: 0.055, iris: '#2a1a10', bump: 0.05, size: 0.55, mane: o.color }),
  mammoth: () => ({ id: 'mammoth', color: '#8a5030', belly: '#7a4428', muzzle: '#8a5030', ears: 'flap', tail: 'rope', snout: 0, head: 0.26, leg: 0.2, girth: 0.25, legR: 0.1, hump: true, trunk: true, iris: '#2a1a10', bump: 0.06, size: 0.6, hoof: '#3a2a20' }),
  dino: o => ({ id: 'dino' + o.color, color: o.color, belly: '#d8e0a8', muzzle: o.color, nose: darker(o.color), ears: 'none', tail: 'dino', snout: 0.6, head: 0.24, leg: 0.17, girth: 0.24, legR: 0.085, len: 0.34, frill: '#e8b040', iris: '#c88a20', pattern: ['patches'], patch: darker(o.color, 0.7), size: 0.55, hoof: '#3a3a2a', gloss: 0.3 }),
  glimmerfox: () => ({ id: 'glimmerfox', color: '#e8742a', belly: '#fbf3e8', muzzle: '#fbf3e8', mask: '#fbf3e8', nose: '#1a1010', ears: 'fox', earSize: 1.3, earCol: '#e8742a', inner: '#2a1a14', tail: 'fox', tailLen: 1.1, tailTip: '#fff8ea', tailGlow: '#ffb050', snout: 0.75, head: 0.22, iris: '#e8a020', pupil: 'slit', pattern: ['socks', 'chest'], sock: '#2a1a14', paw: '#2a1a14', size: 0.5, legR: 0.052 }),
  firebunny: () => ({ id: 'firebunny', color: '#f2e8e0', belly: '#fffaf4', muzzle: '#fff8f2', nose: '#f08a9a', ears: 'tall', tail: 'puff', snout: 0.1, head: 0.26, eyeR: 0.26, leg: 0.12, len: 0.24, girth: 0.2, legR: 0.07, iris: '#c83a3a', size: 0.42, bump: 0.02 }),
  otter: () => ({ id: 'otter', color: '#6a4228', belly: '#c8a078', muzzle: '#d8b890', ears: 'tiny', tail: 'otter', snout: 0.35, head: 0.2, len: 0.42, girth: 0.17, leg: 0.1, legR: 0.06, iris: '#1a1008', gloss: 0.45, size: 0.48 }),
  inkpup: () => ({ id: 'inkpup', color: '#141a38', belly: '#1e2a58', muzzle: '#1e2a58', nose: '#05050a', ears: 'dog', tail: 'dog', snout: 0.65, head: 0.24, iris: '#5ac8ff', eyeGlow: '#3a8aff', gloss: 0.9, size: 0.48, emis: '#101a50', sheen: '#7ab0ff' }),
};

// ================================================================== birds (owl, parrots) and their wings
export function bird(o = {}) {
  const key = o.id || JSON.stringify(o), col = o.color || '#f0ece8', g = new THREE.Group(), root = grp(g), body = grp(root), mat = furMat({ sheen: 0.8, sheenColor: '#ffffff', rough: 0.85 });
  const paint = (p, n, c) => {
    if (o.kind === 'owl') { const [d, d2] = cells(p.x * 14, p.y * 14, p.z * 14); if (d2 - d < 0.18 && p.y < 0.62 && n.z > -0.4 && (Math.abs(p.x) > 0.06 || p.y < 0.4)) c.multiplyScalar(d2 - d < 0.08 ? 0.35 : 0.85); }
    if (o.kind === 'lory') { mix(c, '#2a5ad8', smooth(0.6, 0.72, p.y)); mix(c, '#ff6a2a', smooth(0.05, 0.4, n.z) * smooth(0.25, 0.4, p.y) * smooth(0.62, 0.5, p.y)); mix(c, '#3a2aa8', smooth(0.28, 0.12, p.y) * smooth(0.2, 0.6, n.z)); }
    if (o.kind === 'kakapo') { mix(c, '#d8c858', smooth(0.2, 0.7, n.z) * smooth(0.55, 0.72, p.y)); const s = Math.sin(p.y * 70 + fbm(p.x * 9, p.y * 9, p.z * 9) * 6); if (s > 0.6) c.multiplyScalar(0.7); }
    speck(c, p, 0.05, 40);
  };
  const owl = o.kind === 'owl';
  blob(body, [E([0, 0.34, 0], [0.21, 0.28, 0.22], col, { k: 0.1 }), E([0, owl ? 0.64 : 0.66, 0.03], owl ? [0.22, 0.18, 0.2] : [0.16, 0.16, 0.17], o.headCol || col, { k: 0.12 }), E([0, 0.28, 0.06], [0.18, 0.2, 0.16], col, { k: 0.1 }),
    owl && E([0, 0.64, 0.16], [0.16, 0.13, 0.05], '#ffffff', { sub: true, k: 0.08 }), ...[-1, 1].map(s => E([s * (owl ? 0.08 : 0.07), 0.67, owl ? 0.16 : 0.13], [0.065, 0.065, 0.065], darker(col, 0.7), { sub: true, k: 0.04 })),
    owl && o.tufts && [-1, 1].map(s => C([s * 0.12, 0.76, 0.0], [s * 0.18, 0.88, -0.03], 0.05, 0.01, col, { k: 0.04 }))].flat(), mat, { cell: 0.012, paint, bump: owl ? 0.012 : 0.006, bumpFreq: 30, key: key + 'b' });
  const eyes = [-1, 1].map(s => { const e = eye(owl ? 0.06 : 0.042, o.iris || (owl ? '#f0b020' : '#1a1010')); e.position.set(s * (owl ? 0.085 : 0.075), 0.675, owl ? 0.175 : 0.15); e.rotation.y = s * (owl ? 0.12 : 0.55); body.add(e); return e; });
  const beakM = furMat({ sheen: 0.1, rough: 0.35, clearcoat: 0.5 });
  blob(body, [C([0, 0.65, 0.18], [0, 0.6, 0.27], 0.035, 0.012, o.beak || '#3a3030'), C([0, 0.6, 0.27], [0, 0.55, 0.26], 0.014, 0.006, o.beak || '#3a3030'), E([0, 0.635, 0.2], [0.04, 0.03, 0.035], o.beak || '#3a3030', { k: 0.02 })], beakM, { cell: 0.005, key: key + 'k' });
  // wings, folded at the sides, and a little fan of tail feathers
  const wc = o.wing || [lighter(col, 0.95), darker(col, 0.85), darker(col, 0.7), darker(col, 0.5)];
  const wings = [-1, 1].map(s => { const w = featherWing(body, s, { span: 0.62, chord: 0.26, colors: wc, tag: key }); w.root.position.set(s * 0.2, 0.48, 0.05); return w; });
  const tailF = []; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.14; tailF.push(placed(featherGeo(0.22, 0.06, wc[1], { tip: wc[3] }), Math.sin(a) * 0.02, 0, 0, a, 0.5, 0)); }
  const tail = grp(body, 0, 0.18, -0.16); merged(tail, tailF, featherMat('flight'));
  const feetM = furMat({ sheen: 0, rough: 0.6 }); for (const s of [-1, 1]) blob(body, [-1, 0, 1].map(k => C([s * 0.07, 0.04, 0.02], [s * 0.07 + k * 0.03, 0.01, 0.08 - Math.abs(k) * 0.02], 0.016, 0.01, o.feet || '#e8a840')).concat([C([s * 0.07, 0.12, 0], [s * 0.07, 0.03, 0.02], 0.025, 0.018, owl ? col : (o.feet || '#e8a840'))]), feetM, { cell: 0.006, key: key + 'f' + s });
  root.scale.setScalar(o.size || 1);
  const bl = blinker(eyes); let lookT = 0, look = 0, flap = 0;
  g.flies = !!o.fly;
  g.tick = (dt, t, speed = 0, air) => {
    bl(dt); const fly = air && g.flies;
    flap += (fly ? 1 : 0) - flap > 0 ? dt * 3 : -dt * 3; flap = Math.min(1, Math.max(0, flap));
    wings.forEach((w, i) => { const s = i ? 1 : -1; w.pose(flap, flap * (Math.sin(t * 14) * 0.9 + 0.1), 0); void s; });
    body.rotation.x = fly ? 0.35 : 0; body.position.y = fly ? 0 : Math.abs(Math.sin(t * 9)) * (speed > 0.3 ? 0.05 : 0);
    lookT -= dt; if (lookT < 0) { lookT = R(0.8, 3); look = R(-1, 1) * (owl ? 1.4 : 0.7); }
    eyes.forEach(e => { e.parent.rotation.y += 0; }); body.children[0].rotation.y = 0;
    tail.rotation.x = Math.sin(t * 2) * 0.08; root.rotation.y += ((speed > 0.3 ? 0 : look * 0.3) - root.rotation.y) * Math.min(1, dt * 4);
  };
  return g;
}

// ================================================================== horses, ponies, unicorns, stags (and the back half of a hippogriff)
// o: { coat, mane, size, horn, antlers, shaggy, glow, dapple, points, socks, blaze, saddle, deer, griffin }
export function equine(o = {}) {
  const key = 'eq' + JSON.stringify(o), coat = o.coat || '#8a4a24', mane = o.mane || '#2a1a10', g = new THREE.Group(), root = grp(g), body = grp(root), s = o.size || 1, deer = !!o.deer;
  const mat = furMat({ rough: 0.55, sheen: 1, sheenColor: o.horn ? '#f0e8ff' : '#ffe8d0', sheenAmt: 0.5, irid: o.horn ? 0.6 : 0, clearcoat: 0.15 });
  const legDark = o.points ? '#1e1410' : null;
  const paint = (p, n, c) => {
    if (o.dapple) { const [d] = cells(p.x * 5, p.y * 5, p.z * 5); if (d < 0.3 && p.y > 0.9) mix(c, lighter(coat, 1.3), 0.6); if (p.y < 0.9) mix(c, darker(coat, 0.75), smooth(0.9, 0.5, p.y)); }
    if (legDark) mix(c, legDark, smooth(0.95, 0.6, p.y));
    if (o.socks && p.y < 0.45) mix(c, '#f6f0e8', smooth(0.45, 0.3, p.y));
    if (deer) { mix(c, '#f4ece0', smooth(-0.2, -0.7, n.y) * (p.y > 0.8 ? 1 : 0)); if (p.z < -0.75 && n.z < -0.3) mix(c, '#fbf6ee', 0.8); }
    if (o.griffin) { const f = smooth(-0.05, 0.3, p.z); mix(c, o.griffin, f); if (f > 0.3) { const [d, d2] = cells(p.x * 16, p.y * 16, p.z * 16); if (d2 - d < 0.12) c.multiplyScalar(0.82); } }
    speck(c, p, 0.04, 18);
  };
  const W = deer ? 0.85 : 1;
  const T = [
    E([0, 1.38, 0.55], [0.32 * W, 0.42, 0.42], coat, { k: 0.18 }), C([0, 1.33, -0.45], [0, 1.37, 0.4], 0.37 * W, 0.37 * W, coat, { k: 0.2 }), E([0, 1.42, -0.62], [0.35 * W, 0.4, 0.42], coat, { k: 0.18 }),
    E([0, 1.66, 0.42], [0.13, 0.12, 0.32], coat, { k: 0.15 }), E([0, 1.16, 0.0], [0.28 * W, 0.2, 0.5], coat, { k: 0.2 }),
    ...[-1, 1].flatMap(sd => [E([sd * 0.2 * W, 1.22, 0.58], [0.14, 0.34, 0.2], coat, { rot: [0.3, 0, 0], k: 0.12 }), E([sd * 0.2 * W, 1.3, -0.66], [0.16, 0.38, 0.3], coat, { k: 0.12 })]),
    E([0, 1.58, -0.96], [0.1, 0.11, 0.12], coat, { k: 0.1 }),
    !o.griffin && C([0, 1.5, 0.72], [0, 1.78, 0.9], 0.27 * W, 0.22 * W, coat, { k: 0.15 }),
    o.griffin && C([0, 1.5, 0.72], [0, 1.8, 0.95], 0.3, 0.2, o.griffin, { k: 0.18 }),
  ];
  blob(body, T, mat, { cell: 0.028, paint, key: key + 't' });
  // saddle and blanket
  if (o.saddle !== false) {
    const sm = furMat({ sheen: 0.2, rough: 0.5, clearcoat: 0.4 }), blanket = o.blanket || '#7a2a8a';
    const bodyD = sdfOf(T.filter(Boolean)), lo = [-0.6, 1.0, -0.5], hi = [0.6, 2.0, 0.5];
    const blanketD = (x, y, z) => Math.max(Math.abs(bodyD(x, y, z) - 0.025) - 0.016, Math.abs(z + 0.02) - 0.34, 1.32 - y);
    const seatD = (x, y, z) => Math.max(bodyD(x, y, z) - 0.09, Math.abs(z + 0.02) - 0.26, Math.abs(x) - 0.24, 1.55 - y);
    blob(body, [F(blanketD, lo, hi, blanket, { hard: true }), F(seatD, lo, hi, '#5a2e18', { k: 0.03 }), E([0, 1.86, 0.2], [0.11, 0.08, 0.07], '#4a2412', { k: 0.05 }), E([0, 1.82, -0.22], [0.19, 0.07, 0.06], '#4a2412', { k: 0.05 })], sm,
      { cell: 0.016, paint: (p, n, c) => { const bl = c.r + c.g + c.b; if (Math.abs(Math.abs(p.z + 0.02) - 0.31) < 0.022 || p.y < 1.37) { if (bl > 0.05) c.set('#e8c050'); } speck(c, p, 0.08, 60); }, key: key + 'sad' });
    if (!deer) for (const sd of [-1, 1]) { const st = grp(body, sd * 0.33, 1.7, 0.0); st.rotation.z = sd * 0.25; blob(st, [C([0, 0, 0], [0, -0.42, 0], 0.012, 0.012, '#3a2010'), B([0, -0.46, 0], [0.05, 0.015, 0.035], 0.01, '#c8a050')], sm, { cell: 0.008, key: key + 'stir' }); }
  }
  // neck & head
  const neck = grp(body, 0, 1.6, 0.78), head = grp(neck, 0, o.griffin ? 0.55 : 0.4, o.griffin ? 0.36 : 0.42); neck.rotation.x = -0.05; if (!o.griffin) head.scale.setScalar(deer ? 1.1 : 1.3);
  if (o.griffin) {
    const gc = o.griffin, gh = o.griffinHead || '#fbf6ee';
    blob(neck, [C([0, -0.1, -0.05], [0, 0.45, 0.25], 0.26, 0.16, gc, { k: 0.12 })], mat, { cell: 0.022, paint: (p, n, c) => { mix(c, gh, smooth(0.15, 0.4, p.y)); const [d, d2] = cells(p.x * 18, p.y * 18, p.z * 18); if (d2 - d < 0.12) c.multiplyScalar(0.82); speck(c, p); }, key: key + 'gn' });
    blob(head, [E([0, 0.02, 0], [0.17, 0.16, 0.2], gh, { k: 0.08 }), ...[-1, 1].map(sd => E([sd * 0.1, 0.1, 0.06], [0.08, 0.04, 0.12], gh, { rot: [0.2, 0, sd * 0.2], k: 0.05 })), ...[-1, 1].map(sd => E([sd * 0.1, 0.05, 0.1], [0.05, 0.05, 0.05], '#000', { sub: true, k: 0.03 })),
      ...[0, 1, 2, 3].map(k => C([0, 0.14 - k * 0.02, -0.12 - k * 0.04], [0, 0.18 - k * 0.04, -0.28 - k * 0.06], 0.045, 0.01, gh, { k: 0.04 }))], mat, { cell: 0.012, paint: (p, n, c) => speck(c, p, 0.05, 50), key: key + 'gh' });
    const bk = furMat({ sheen: 0.1, rough: 0.3, clearcoat: 0.8 });
    blob(head, [E([0, -0.01, 0.17], [0.08, 0.07, 0.07], '#e8b030', { k: 0.03 }), C([0, 0.02, 0.2], [0, -0.02, 0.34], 0.055, 0.02, '#f0c040', { k: 0.03 }), C([0, -0.02, 0.34], [0, -0.1, 0.36], 0.02, 0.006, '#d89820', { k: 0.02 }), C([0, -0.05, 0.18], [0, -0.07, 0.28], 0.035, 0.01, '#e8b030', { k: 0.02 })], bk, { cell: 0.007, key: key + 'beak' });
    const eyes = [-1, 1].map(sd => { const e = eye(0.035, '#e8a020'); e.position.set(sd * 0.105, 0.045, 0.1); e.rotation.y = sd * 0.75; head.add(e); return e; }); g.eyes = eyes;
  } else {
    const nk = [C([0, -0.12, -0.12], [0, 0.38, 0.4], 0.3 * W, 0.17, coat, { k: 0.1 }), E([0, 0.25, 0.03], [0.09 * W, 0.28, 0.11 * W], coat, { rot: [-0.78, 0, 0], k: 0.1 }), !deer && E([0, 0.04, 0.24], [0.1, 0.24, 0.09], coat, { rot: [-0.8, 0, 0], k: 0.1 })];
    blob(neck, nk, mat, { cell: 0.022, paint, offset: new THREE.Vector3(0, 1.6, 0.78), key: key + 'n' });
    const mz = deer ? '#2a2420' : o.horn ? '#f0dcea' : darker(coat, 0.55), sc = deer ? 0.85 : 1;
    const H = [E([0, 0.12, 0.05], [0.12, 0.14, 0.17], coat, { k: 0.08 }), ...[-1, 1].map(sd => E([sd * 0.07, 0.0, 0.06], [0.07, 0.12, 0.14], coat, { k: 0.06 })),
      C([0, 0.08, 0.08], [0, -0.16 * sc, 0.42 * sc], 0.11, 0.08, coat, { k: 0.08 }), E([0, -0.2 * sc, 0.45 * sc], [0.088, 0.095, 0.1], mz, { k: 0.08 }),
      ...[-1, 1].map(sd => E([sd * 0.045, -0.2 * sc, 0.53 * sc], [0.017, 0.025, 0.02], '#100808', { sub: true, k: 0.02 })), C([-0.05, -0.27 * sc, 0.47 * sc], [0.05, -0.27 * sc, 0.47 * sc], 0.007, 0.007, '#100808', { sub: true, k: 0.015 }),
      ...[-1, 1].flatMap(sd => [C([sd * 0.06, 0.2, 0.02], [sd * (deer ? 0.2 : 0.08), deer ? 0.28 : 0.38, deer ? -0.04 : -0.02], deer ? 0.05 : 0.04, 0.012, coat, { k: 0.03 }), C([sd * 0.06, 0.22, 0.04], [sd * (deer ? 0.19 : 0.08), deer ? 0.28 : 0.36, deer ? -0.01 : 0.0], deer ? 0.035 : 0.026, 0.005, deer ? '#e8c8b8' : '#2a1a14', { sub: true, k: 0.015 })]),
      ...[-1, 1].map(sd => E([sd * 0.105, 0.1, 0.12], [0.038, 0.038, 0.038], '#1a1010', { sub: true, k: 0.03 }))];
    blob(head, H, mat, { cell: 0.011, paint: (p, n, c) => { if (o.blaze) mix(c, '#fbf6ee', smooth(0.045, 0.02, Math.abs(p.x)) * smooth(0.0, 0.4, n.z) * (p.y > -0.15 ? 1 : 0)); speck(c, p, 0.04, 40); }, key: key + 'h' });
    const eyes = [-1, 1].map(sd => { const e = eye(0.034, deer ? '#2a1a10' : o.horn ? '#8a5ad8' : '#3a2210', { lid: null }); e.position.set(sd * 0.1, 0.1, 0.13); e.rotation.y = sd * 0.8; head.add(e); return e; }); g.eyes = eyes;
    if (o.horn) { const hm = furMat({ sheen: 0.4, rough: 0.2, clearcoat: 1, irid: 1, emissive: '#ffd890', emissiveIntensity: 0.35 }); blob(head, [C([0, 0.22, 0.12], [0, 0.6, 0.3], 0.04, 0.006, '#fff0c8')], hm, { cell: 0.006, paint: (p, n, c) => { if (Math.sin(Math.atan2(p.x, p.z - 0.12) * 1 + p.y * 70) > 0.3) c.multiplyScalar(0.85); }, key: key + 'horn' }); }
    if (o.antlers) { const am = furMat({ sheen: 0.4, rough: 0.4, emissive: '#80c8ff', emissiveIntensity: 0.9 });
      const P = []; for (const sd of [-1, 1]) { const b = [sd * 0.08, 0.24, 0.0], m1 = [sd * 0.22, 0.48, -0.08], m2 = [sd * 0.3, 0.7, -0.02], tp = [sd * 0.32, 0.9, 0.08];
        P.push(C(b, m1, 0.03, 0.025, '#e8f4ff'), C(m1, m2, 0.025, 0.02, '#e8f4ff'), C(m2, tp, 0.02, 0.008, '#e8f4ff'), C(m1, [sd * 0.14, 0.62, 0.12], 0.018, 0.006, '#e8f4ff'), C(m2, [sd * 0.44, 0.82, -0.12], 0.016, 0.005, '#e8f4ff'), C(m2, [sd * 0.2, 0.86, 0.04], 0.015, 0.005, '#e8f4ff'), C([sd * 0.15, 0.38, -0.05], [sd * 0.08, 0.5, 0.1], 0.016, 0.005, '#e8f4ff')); }
      blob(head, P, am, { cell: 0.012, key: key + 'ant' }); const l = new Lamp('#90d0ff', 2, 5, 1.5); l.position.set(0, 0.7, 0); head.add(l); }
  }
  // mane and forelock (strands), not for deer or the griffin
  const manes = [];
  if (!deer && !o.griffin) {
    const st = [], mc = o.mane2 ? [mane, o.mane2] : [mane]; const n = o.shaggy ? 34 : 26;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), sd = i % 3 ? 1 : -1, a = 1 - t * 0.95, r = (0.17 + t * 0.12) * W, by = -0.12 + a * 0.5 + 0.72 * r, bz = -0.12 + a * 0.52 - 0.69 * r, L = (o.shaggy ? 0.36 : 0.28) + Math.sin(t * Math.PI) * 0.1;
      st.push({ pts: [[0, by, bz], [sd * 0.07, by + 0.02, bz - 0.06], [sd * (r * 0.8 + 0.05), by - L * 0.45, bz - 0.06], [sd * (r * 0.95 + 0.07), by - L, bz - 0.02]], col: mc[i % mc.length], tip: o.maneTip || mc[(i + 1) % mc.length], r0: 0.05, r1: 0.012 }); }
    const mm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: o.glow ? mane : '#000', emissiveIntensity: o.glow ? 0.25 : 0 });
    const msw = sway(mm, { base: new THREE.Vector3(0, 0.3, 0.1), len: 0.4, dir: new THREE.Vector3(1, 0, 0.3), back: new THREE.Vector3(0, 0.1, -1), amp: 0.025, tag: 'mane' });
    const mesh = new THREE.Mesh(strandGeo(st, { seg: 6 }), mm); mesh.castShadow = true; neck.add(mesh); manes.push(msw);
    const fl = []; for (let i = 0; i < 5; i++) fl.push({ pts: [[0, 0.24, 0.0], [(i - 2) * 0.02, 0.26, 0.1], [(i - 2) * 0.03, 0.17, 0.19]], col: mc[i % mc.length], tip: o.maneTip || mc[0], r0: 0.025, r1: 0.006 });
    const fm = new THREE.Mesh(strandGeo(fl, { seg: 5 }), mm); head.add(fm);
  }
  // tail
  const tail = grp(body, 0, 1.6, -1.02); tail.rotation.x = deer ? -0.9 : 0.35;
  const tsts = [], tc = o.mane2 ? [mane, o.mane2] : [o.tailCol || mane]; const tn = deer ? 0 : o.shaggy ? 30 : 22;
  for (let i = 0; i < tn; i++) { const a = i / tn * Math.PI * 2, r = 0.035 + Math.random() * 0.025, L = (o.shaggy ? 1.0 : 0.95) + R(-0.1, 0.12); tsts.push({ pts: [[Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(a) * r * 1.3, Math.sin(a) * r - 0.05, -L * 0.3], [Math.cos(a) * r * 1.6, Math.sin(a) * r - L * 0.4, -L * 0.42], [Math.cos(a) * r * 1.9, -L * 0.85, -L * 0.38]], col: tc[i % tc.length], tip: o.maneTip || tc[(i + 1) % tc.length], r0: 0.045, r1: 0.012 }); }
  let tsw = null;
  if (tn) { const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: o.glow ? mane : '#000', emissiveIntensity: o.glow ? 0.25 : 0 }); tsw = sway(tm, { base: new THREE.Vector3(), len: 1, dir: new THREE.Vector3(1, 0, 0), back: new THREE.Vector3(0, 0.35, -1), amp: 0.06, tag: 'htail' }); const m = new THREE.Mesh(strandGeo(tsts, { seg: 8 }), tm); m.castShadow = true; tail.add(m); }
  else blob(tail, [E([0, 0, -0.1], [0.08, 0.06, 0.14], '#fbf6ee')], mat, { cell: 0.015, key: key + 'dtail' });
  // legs
  const legs = [];
  for (const [sd, f] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hy = f > 0 ? 1.17 : 1.25, hz = f > 0 ? 0.6 : -0.68, up = grp(body, sd * 0.2 * W, hy, hz), uL = f > 0 ? 0.5 : 0.52, uz = f > 0 ? 0 : -0.12;
    const kn = grp(up, 0, -uL, uz), lL = hy - uL - 0.04, th = deer ? 0.75 : 1;
    const off = new THREE.Vector3(sd * 0.2 * W, hy, hz), feathered = o.griffin && f > 0;
    if (feathered) {
      blob(up, [E([0, -0.14, 0], [0.13, 0.24, 0.15], o.griffin), C([0, 0, 0], [0, -uL, uz], 0.12, 0.07, o.griffin)], mat, { cell: 0.016, paint: (p, n, c) => { const [d, d2] = cells(p.x * 20, p.y * 20, p.z * 20); if (d2 - d < 0.12) c.multiplyScalar(0.8); speck(c, p); }, key: key + 'gu' });
      const sk = furMat({ sheen: 0.1, rough: 0.45, clearcoat: 0.4 });
      blob(kn, [E([0, 0, 0], [0.085, 0.09, 0.09], o.griffin, { k: 0.05 }), C([0, 0, 0], [0, -lL + 0.06, 0.03], 0.055, 0.05, '#e8b030'), E([0, -lL + 0.05, 0.05], [0.07, 0.04, 0.07], '#e8b030', { k: 0.03 }),
        ...[-0.6, 0, 0.6].map(a => C([0, -lL + 0.05, 0.05], [Math.sin(a) * 0.13, -lL + 0.02, 0.05 + Math.cos(a) * 0.13], 0.03, 0.022, '#e8b030', { k: 0.02 })),
        ...[-0.6, 0, 0.6].map(a => C([Math.sin(a) * 0.13, -lL + 0.03, 0.05 + Math.cos(a) * 0.13], [Math.sin(a) * 0.17, -lL - 0.04, 0.05 + Math.cos(a) * 0.16], 0.02, 0.004, '#2a2420', { hard: true }))], sk,
        { cell: 0.01, paint: (p, n, c) => { if (p.y < -0.05 && p.y > -lL + 0.08 && Math.sin(p.y * 90) > 0.5) c.multiplyScalar(0.8); }, key: key + 'gl' });
    } else {
      blob(up, [C([0, 0, 0], [0, -uL, uz], 0.12 * th, 0.065 * th, coat, { k: 0.06 }), f > 0 ? E([0, -0.16, 0.01], [0.1 * th, 0.22, 0.11 * th], coat, { k: 0.06 }) : E([0, -0.08, 0.04], [0.14 * th, 0.26, 0.2 * th], coat, { k: 0.08 })], mat, { cell: 0.016, paint, offset: off, key: key + 'u' + f });
      const hoof = o.hoof || (deer ? '#2a2420' : '#3a3030');
      const LP = [E([0, 0, 0], [0.065 * th, 0.07, 0.075 * th], coat, { k: 0.04 }), C([0, 0, 0], [0, -lL + 0.18, 0.0], 0.052 * th, 0.046 * th, coat, { k: 0.03 }), E([0, -lL + 0.17, 0], [0.06 * th, 0.06, 0.065 * th], coat, { k: 0.04 }),
        C([0, -lL + 0.17, 0], [0, -lL + 0.08, 0.045], 0.05 * th, 0.054 * th, coat, { k: 0.03 }), C([0, -lL + 0.08, 0.05], [0, -lL + 0.0, 0.07], 0.064 * th, 0.078 * th, hoof, { k: 0.015 })];
      if (o.shaggy || o.feathers) LP.push(E([0, -lL + 0.12, -0.01], [0.08, 0.1, 0.085], mane, { k: 0.04 }));
      blob(kn, LP, mat, { cell: 0.011, paint: (p, n, c) => { const q = p.clone().add(off).add(new THREE.Vector3(0, -uL, uz)); paint(q, n, c); if (p.y < -lL + 0.07) c.set(hoof); }, bump: o.shaggy ? 0.01 : 0, bumpFreq: 40, key: key + 'l' + f });
    }
    legs.push({ up, kn, f });
  }
  // wings for the hippogriff
  let wings = null;
  if (o.wings) wings = [-1, 1].map(sd => { const w = featherWing(body, sd, { span: 2.3, chord: 0.95, colors: o.wingCols || ['#c89a5a', '#8a5a2a', '#5a3a1a', '#2a1a10'], boneMat: mat, sweep: 1.62, foldY: 0.55 }); w.root.position.set(sd * 0.36, 1.66, 0.4); return w; });
  // starlight trail for the unicorn
  let trail = null; if (o.glow) { trail = sparkle(120, o.mane2 || mane, 0.3); trail.userData.life = new Float32Array(120); }
  root.scale.setScalar(s); g.seat = 1.76 * s;
  const bl = blinker(g.eyes || []); const S = { gait: 0, ph: 0, fold: 0 }; let k = 0, added = false; const v = new THREE.Vector3();
  g.tick = (dt, t, speed = 0) => {
    bl(dt); const sp = speed / s; S.gait += (Math.min(1, sp / 9) - S.gait) * Math.min(1, dt * 4); S.ph += dt * (2.2 + sp * 1.05);
    const fly = !!g.flying, mv = fly ? 0 : Math.min(1, sp / 1.5), a = 0.12 + S.gait * 0.7;
    legs.forEach(({ up, kn, f }, i) => { const p = S.ph + (i === 0 || i === 3 ? 0 : Math.PI) + (f < 0 ? 0.5 + S.gait * 0.8 : 0), lift = Math.max(0, Math.cos(p));
      const tu = fly ? (f > 0 ? -0.5 : 0.6) : Math.sin(p) * a * mv, tk = fly ? (f > 0 ? 1.3 : -0.4) : (f > 0 ? 1 : -0.4) * lift * (0.4 + S.gait) * mv;
      up.rotation.x += (tu - up.rotation.x) * Math.min(1, dt * 14); kn.rotation.x += (tk - kn.rotation.x) * Math.min(1, dt * 14); });
    body.position.y = fly ? Math.sin(t * 5) * 0.05 : Math.abs(Math.sin(S.ph)) * 0.07 * mv * (0.4 + S.gait) + Math.sin(t * 1.6) * 0.008;
    body.rotation.x = fly ? 0 : Math.sin(S.ph * 2) * 0.02 * S.gait;
    neck.rotation.x = -0.05 + (mv ? Math.sin(S.ph * 2) * 0.06 * (0.5 + S.gait) : Math.sin(t * 0.5) * 0.05) + (fly ? -0.15 : 0);
    neck.rotation.y = mv || fly ? 0 : Math.sin(t * 0.31) * 0.25;
    manes.forEach(m => { m.uT.value = t * (1 + S.gait * 2); m.uBlow.value = (S.gait + (fly ? 1 : 0)) * 0.08; });
    if (tsw) { tsw.uT.value = t * (1 + S.gait * 1.5); tsw.uBlow.value = (S.gait + (fly ? 1.2 : 0)) * 0.35; } tail.rotation.y = Math.sin(t * 0.9) * 0.12;
    if (wings) { S.fold += ((fly ? 1 : 0) - S.fold) * Math.min(1, dt * 3); wings.forEach((w, i) => { const sd = i ? 1 : -1; w.pose(0.03 + S.fold * 0.97, fly ? Math.sin(t * 4.5) * 0.65 + 0.1 : -0.24 * (1 - S.fold), 0); void sd; }); }
    if (trail) { if (!added && g.parent) { g.parent.add(trail); added = true; } const P = trail.geometry.attributes.position, life = trail.userData.life;
      if (speed > 1) for (let j = 0; j < 2; j++) { g.getWorldPosition(v); P.setXYZ(k, v.x + R(-0.5, 0.5), v.y + R(0.4, 1.8), v.z + R(-0.5, 0.5)); life[k] = 1.6; k = (k + 1) % 120; }
      for (let i = 0; i < 120; i++) { if (life[i] > 0) { life[i] -= dt; P.setY(i, P.getY(i) - dt * 0.4); } else P.setY(i, -999); } P.needsUpdate = true; }
  };
  g.addEventListener('removed', () => { if (trail) trail.removeFromParent(); added = false; });
  return g;
}
export const makeHorse = (o = {}) => equine({ coat: o.color || '#8a4a24', mane: o.mane || '#2a1810', points: !o.color, blaze: !o.color, dapple: !!o.color, blanket: o.color ? '#2a5a8a' : '#8a2a3a' });
export const makePony = () => equine({ coat: '#c89a68', mane: '#f4e8d0', mane2: '#e8d8b8', size: 0.74, shaggy: true, socks: true, blanket: '#3a8a5a' });
export const makeUnicorn = () => equine({ coat: '#f6f2ff', mane: '#d8a0ff', mane2: '#9ad8ff', maneTip: '#ffc8f0', horn: true, glow: true, hoof: '#e8d090', saddle: true, blanket: '#5a3aa8' });
export const makeStag = () => equine({ coat: '#b8b0a8', mane: '#e8e0d8', deer: true, antlers: true, size: 1.0, saddle: true, blanket: '#2a6a4a', hoof: '#2a2420' });
export const makeHippogriff = () => equine({ coat: '#9a6a3a', mane: '#3a2410', tailCol: '#3a2410', griffin: '#c8a070', griffinHead: '#fbf6ee', wings: true, wingCols: ['#c8a070', '#9a6a3a', '#6a4220', '#2e1a0c'], blanket: '#8a2a2a', size: 1.0 });
