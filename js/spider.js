// The great spiders of the Moonwood: sculpted bodies, bristling hair, eight glittering eyes, and eight legs that really step
// (each foot stays planted on the ground until the body has moved too far from it, then swings to its next place).
import * as THREE from 'three';
import { E, C, blob, grp, furMat, fbm, noise, smooth, sculptGeo } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const SKINS = {
  dusk:  { a: '#2a1f1a', b: '#5a4028', c: '#0f0b0a', mark: '#b8894a', hair: '#4a3626', tip: '#a07a4e', eye: '#ffb040' },
  night: { a: '#17141f', b: '#322a48', c: '#08070c', mark: '#7a5ac8', hair: '#26203a', tip: '#6a5a9a', eye: '#b8ff6a' },
  ash:   { a: '#35322f', b: '#6a645c', c: '#141211', mark: '#d8d0c0', hair: '#4a4640', tip: '#a8a096', eye: '#ff6a4a' },
  moss:  { a: '#1c241a', b: '#3e4a2a', c: '#0b0f0a', mark: '#a8b85a', hair: '#2c3822', tip: '#7a8a4e', eye: '#ffe05a' },
  queen: { a: '#4a4a5e', b: '#a8a8c4', c: '#1c1a2a', mark: '#e8f0ff', hair: '#6a6a88', tip: '#e8ecff', eye: '#7ae8ff' },
};

// lots of fine tapering hairs on a sculpted surface, all in one mesh. Each is a three-sided sliver lit like the skin it grows
// from, so together they read as fur. `undercoat` of them are short and thick-set; the rest are long guard hairs.
function bristles(geo, n, o) {
  const P = geo.attributes.position, N = geo.attributes.normal, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), col = new Float32Array(n * 12), idx = new Uint32Array(n * 9);
  const p = V(), sn = V(), d = V(), u = V(), w = V(), base = new THREE.Color(o.col), tip = new THREE.Color(o.tip), c = new THREE.Color(), J = () => Math.random() - 0.5;
  for (let i = 0; i < n; i++) {
    let j = 0; for (let t = 0; t < 8; t++) { j = (Math.random() * P.count) | 0; p.fromBufferAttribute(P, j); if (!o.where || o.where(p) > Math.random()) break; }
    p.x += J() * 0.04; p.y += J() * 0.04; p.z += J() * 0.04;
    sn.fromBufferAttribute(N, j); const under = Math.random() < (o.undercoat ?? 0.72), L = o.len * (under ? 0.35 + Math.random() * 0.3 : 0.75 + Math.random() * 0.8), r = o.r * (under ? 1.15 : 0.85);
    p.addScaledVector(sn, -0.02); d.copy(sn).multiplyScalar(under ? 0.75 : 1.1); if (o.lean) d.add(o.lean); d.x += J() * 0.5; d.y += J() * 0.5; d.z += J() * 0.5; d.normalize();
    u.set(d.y, d.z, d.x).cross(d).normalize(); w.crossVectors(d, u); c.copy(base).lerp(tip, under ? Math.random() * 0.4 : 0.25 + Math.random() * 0.75);
    const k = i * 12; for (let a = 0; a < 3; a++) { const A = a * 2.0944, x = Math.cos(A) * r, y = Math.sin(A) * r; pos[k + a * 3] = p.x + u.x * x + w.x * y; pos[k + a * 3 + 1] = p.y + u.y * x + w.y * y; pos[k + a * 3 + 2] = p.z + u.z * x + w.z * y; }
    pos[k + 9] = p.x + d.x * L; pos[k + 10] = p.y + d.y * L; pos[k + 11] = p.z + d.z * L;
    for (let a = 0; a < 4; a++) { nor[k + a * 3] = sn.x; nor[k + a * 3 + 1] = sn.y; nor[k + a * 3 + 2] = sn.z; const f = a === 3 ? 1.35 : 0.45; col[k + a * 3] = c.r * f; col[k + a * 3 + 1] = c.g * f; col[k + a * 3 + 2] = c.b * f; }
    const v = i * 4; idx.set([v, v + 1, v + 3, v + 1, v + 2, v + 3, v + 2, v, v + 3], i * 9);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}

// leg pieces lie along +z from their joint, one unit = one metre at size 1
const LEN = { fem: 1.45, tib: 1.55, tar: 1.15 };

// a spider about 2.4 m long and 2 m tall at size 1. ground(x, z) = height of the land
export function makeSpider(o = {}) {
  const K = SKINS[o.skin || 'dusk'], S = o.size || 1, tag = 'spd-' + (o.skin || 'dusk'), light = !!o.light, ground = o.ground || (() => 0);
  const root = new THREE.Group(), body = grp(root), own = [];
  const skin = furMat({ rough: 0.8, sheen: 0.6, sheenAmt: 0.25, sheenColor: K.tip, clearcoat: 0.05, ccRough: 0.6 }), shell = furMat({ rough: 0.32, sheen: 0.2, clearcoat: 0.9, ccRough: 0.18 }), hairM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  own.push(skin, shell, hairM);
  const cA = new THREE.Color(K.a), cB = new THREE.Color(K.b), cC = new THREE.Color(K.c), cM = new THREE.Color(K.mark);
  const hairs = (p, geo, n, h) => { const g = bristles(geo, light ? n * 0.4 | 0 : n * 0.8 | 0, Object.assign({ col: K.hair, tip: K.tip }, h)), m = new THREE.Mesh(g, hairM); m.castShadow = false; m.receiveShadow = true; p.add(m); own.push(g); return m; };

  // ---- the front half: a high, furrowed head and a broad back where the legs join
  const front = grp(body);
  const cg = blob(front, [E([0, 0, 0], [0.5, 0.3, 0.6], K.a), E([0, 0.12, 0.42], [0.34, 0.27, 0.36], K.b, { k: 0.12 }), E([0, 0.2, -0.05], [0.26, 0.17, 0.3], K.a, { k: 0.12 }), E([0, -0.14, 0], [0.42, 0.16, 0.5], K.c, { k: 0.08 }),
    E([-0.2, 0.3, 0.62], [0.11, 0.07, 0.1], K.b, { k: 0.08 }), E([0.2, 0.3, 0.62], [0.11, 0.07, 0.1], K.b, { k: 0.08 }), C([0, 0.42, 0.1], [0, 0.36, -0.28], 0.03, 0.05, K.c, { k: 0.07, sub: true })], skin,
    { cell: 0.032, bump: 0.03, bumpFreq: 9, key: tag + '-c', paint: (p, n, c) => { const r = Math.atan2(p.x, p.z + 0.05), stripe = Math.abs(Math.sin(r * 4)); c.lerp(cC, smooth(0.35, 0, stripe) * 0.6 * smooth(-0.1, 0.15, n.y)); c.lerp(cM, smooth(0.09, 0.02, Math.abs(p.x)) * smooth(0.2, 0.7, n.y) * 0.5); c.multiplyScalar(0.7 + fbm(p.x * 8, p.y * 8, p.z * 8) * 0.6); } });
  hairs(front, cg.geometry, 6000, { r: 0.004, len: 0.12, lean: V(0, 0.25, -0.35), where: p => p.z > 0.62 && p.y > 0.02 ? 0.15 : 1 });

  // ---- the great round back half, on a narrow waist so it can sway and pulse
  const rear = grp(body, 0, 0.06, -0.55);
  blob(rear, [C([0, 0, 0.14], [0, 0.03, -0.18], 0.1, 0.13, K.c)], skin, { cell: 0.03, key: tag + '-w' });
  const ab = blob(rear, [E([0, 0.28, -0.95], [0.74, 0.66, 0.92], K.a), E([0, 0.12, -0.5], [0.42, 0.38, 0.42], K.a, { k: 0.2 }), E([0, 0.1, -1.72], [0.26, 0.24, 0.3], K.c, { k: 0.18 })], skin,
    { cell: 0.05, bump: 0.05, bumpFreq: 6, key: tag + '-a', paint: (p, n, c) => {
      const z = -p.z, w = 0.1 + 0.26 * Math.abs(Math.sin(z * 4.6)) * smooth(1.75, 0.5, z), top = smooth(-0.05, 0.6, n.y), e = Math.abs(p.x) - w * (0.9 + noise(p.x * 9, 0, z * 9) * 0.35);
      c.lerp(cB, 0.75 * fbm(p.x * 5, p.y * 5, p.z * 5)); c.lerp(cC, smooth(0.16, 0.02, e) * top * 0.85); c.lerp(cM, smooth(0.05, 0.0, Math.abs(e)) * top * 0.9);   // a pale-edged dark pattern down the back
      c.lerp(cC, smooth(0.1, -0.5, n.y) * 0.7); c.lerp(cM, smooth(0.09, 0.03, Math.abs(Math.abs(p.x) - 0.42) + Math.abs((z % 0.36) - 0.18) * 0.5) * top * 0.5); } });
  hairs(rear, ab.geometry, 13000, { r: 0.005, len: 0.17, lean: V(0, 0.1, -0.7) });
  for (const [x, y, l] of [[-0.09, 0.02, 0.3], [0.09, 0.02, 0.3], [-0.05, -0.08, 0.2], [0.05, -0.08, 0.2]]) blob(rear, [C([x, y, -1.88], [x * 1.9, y - 0.03, -1.9 - l], 0.055, 0.02, K.b)], skin, { cell: 0.022, key: tag + '-s' + x + y });

  // ---- eyes: two big ones in front, two above, four small ones round the sides
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#050304', roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, emissive: K.eye, emissiveIntensity: 0.03 }), pin = new THREE.MeshBasicMaterial({ color: new THREE.Color(K.eye).multiplyScalar(0.8), toneMapped: false }), hl = new THREE.MeshBasicMaterial({ color: '#ffffff' }); own.push(eyeM, pin, hl);
  const ball = new THREE.SphereGeometry(1, 24, 18); own.push(ball);
  for (const [x, y, z, r] of [[0.105, 0.17, 0.755, 0.088], [0.25, 0.2, 0.66, 0.062], [0.095, 0.315, 0.7, 0.052], [0.245, 0.33, 0.55, 0.046]]) for (const s of [-1, 1]) {
    const e = new THREE.Mesh(ball, eyeM); e.position.set(s * x, y, z); e.scale.setScalar(r); front.add(e);
    const g = new THREE.Mesh(ball, pin); g.position.set(s * x * 1.02, y - r * 0.12, z + r * 0.8); g.scale.set(r * 0.3, r * 0.26, r * 0.22); front.add(g);
    const h = new THREE.Mesh(ball, hl); h.position.set(s * x - r * 0.35, y + r * 0.45, z + r * 0.78); h.scale.setScalar(r * 0.17); front.add(h); }

  // ---- jaws: thick, bristling, each with a long curved fang
  const jaws = [], palps = [];
  for (const s of [-1, 1]) {
    const j = grp(front, s * 0.12, 0.0, 0.68); jaws.push(j);
    const jg = blob(j, [C([0, 0.02, 0], [s * 0.02, -0.3, 0.12], 0.13, 0.095, K.b), E([s * 0.03, -0.12, 0.09], [0.11, 0.17, 0.1], K.b, { k: 0.06 })], skin, { cell: 0.026, bump: 0.015, key: tag + '-j' + s, paint: (p, n, c) => c.multiplyScalar(0.65 + noise(p.x * 20, p.y * 20, p.z * 20) * 0.6) });
    hairs(j, jg.geometry, 2600, { r: 0.0036, len: 0.1, lean: V(0, -0.6, 0.3) });
    const f = grp(j, s * 0.02, -0.34, 0.13); blob(f, [C([0, 0, 0], [0, -0.13, 0.05], 0.045, 0.034, '#1a0e0a'), C([0, -0.13, 0.05], [-s * 0.03, -0.25, 0.02], 0.034, 0.018, '#2a120a', { k: 0.03 }), C([-s * 0.03, -0.25, 0.02], [-s * 0.06, -0.34, -0.06], 0.018, 0.004, '#c8a070', { k: 0.03 })], shell, { cell: 0.014, key: tag + '-f' + s }); j.userData.fang = f;
    const p = grp(front, s * 0.3, -0.04, 0.58); palps.push(p);
    const pg = blob(p, [C([0, 0, 0], [s * 0.1, 0.12, 0.26], 0.065, 0.055, K.b), C([s * 0.1, 0.12, 0.26], [s * 0.08, -0.12, 0.5], 0.052, 0.045, K.a, { k: 0.03 }), C([s * 0.08, -0.12, 0.5], [s * 0.03, -0.36, 0.55], 0.046, 0.055, K.b, { k: 0.03 })], skin, { cell: 0.026, key: tag + '-p' + s });
    hairs(p, pg.geometry, 2200, { r: 0.0032, len: 0.09 });
  }

  // ---- legs
  const seg = (name, L, r0, r1, n, bulge) => {
    const band = (p, _, c) => { const u = p.z / L; c.lerp(cC, 0.75 * smooth(0.2, 0.05, Math.abs(((u * 3) % 1) - 0.5) - 0.12)); c.lerp(cM, 0.45 * smooth(0.88, 0.98, u)); c.multiplyScalar(0.7 + noise(p.x * 16, p.y * 16, p.z * 10) * 0.6); };
    const g = sculptGeo([C([0, 0, 0], [0, 0, L], r0, r1, K.b), bulge && E([0, 0, L * bulge], [r0 * 1.25, r0 * 1.25, L * 0.3], K.a, { k: 0.08 }), E([0, 0, 0], [r0 * 1.15, r0 * 1.15, r0 * 1.15], K.c, { k: 0.04 })], { cell: Math.max(0.02, r1 * 0.55), key: tag + '-l' + name, paint: band });
    const h = bristles(g, light ? n * 0.4 | 0 : n * 0.8 | 0, { r: 0.0038, len: 0.115, col: K.hair, tip: K.tip, lean: V(0, 0.1, 0.45) }); own.push(h); return [g, h]; };
  const parts = { fem: seg('fem', LEN.fem, 0.115, 0.08, 2100, 0.4), tib: seg('tib', LEN.tib, 0.085, 0.05, 1900, 0.25), tar: seg('tar', LEN.tar, 0.052, 0.018, 900, 0) };
  const claw = new THREE.ConeGeometry(0.018, 0.12, 6); claw.rotateX(Math.PI / 2); own.push(claw);
  const legs = [];
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, r = i >> 1, ang = [0.5, 1.15, 1.85, 2.6][r], reach = [2.35, 2.05, 2.05, 2.5][r];
    const L = { s, r, hip: V(s * Math.sin(ang) * 0.42, -0.02, Math.cos(ang) * 0.42), rest: V(s * Math.sin(ang) * reach, 0, Math.cos(ang) * reach), foot: V(), from: V(), to: V(), k: 1, lift: V(), up: 0, len: [1, 0.94, 0.94, 1.06][r] };
    for (const p of ['fem', 'tib', 'tar']) { const g = new THREE.Group(); parts[p].forEach((geo, q) => { const m = new THREE.Mesh(geo, q ? hairM : skin); m.castShadow = !q; m.receiveShadow = true; g.add(m); }); if (p === 'tar') for (const e of [-1, 1]) { const c = new THREE.Mesh(claw, shell); c.position.set(e * 0.012, -0.01, LEN.tar + 0.03); c.rotation.x = 0.5; g.add(c); } root.add(g); L[p] = g; }
    legs.push(L); }

  // ---- how it moves
  const st = { x: 0, z: 0, ry: 0, y: 0, rear: 0, rearT: 0, low: 0, lowT: 0, flinch: 0, hiss: 0, look: null, go: null, sp: 0, hang: 0, bow: 0 };
  const world = (v, out) => { const c = Math.cos(st.ry), s = Math.sin(st.ry); return out.set(st.x + (v.x * c + v.z * s) * S, 0, st.z + (-v.x * s + v.z * c) * S); };
  const tmp = V(), tm2 = V(), hipW = V(), knee = V(), ankle = V(), dir = V(), pole = V(), inv = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const plant = () => { for (const L of legs) { world(L.rest, L.foot); L.foot.y = ground(L.foot.x, L.foot.z); L.k = 1; } };
  const aim = (g, a, b, len, base) => { g.position.copy(a); dir.subVectors(b, a); const l = dir.length() || 1e-3; dir.divideScalar(l); const right = tmp.crossVectors(UP, dir); if (right.lengthSq() < 1e-4) right.set(1, 0, 0); right.normalize(); const up = tm2.crossVectors(dir, right); g.matrix.makeBasis(right, up, dir); g.quaternion.setFromRotationMatrix(g.matrix); g.scale.set(1, 1, l / base); };
  const spider = {
    root, S, st, own,
    place(x, z, ry = 0) { st.x = x; st.z = z; st.ry = ry; st.y = ground(x, z); st.go = null; plant(); },
    walkTo(x, z, sp = 3, face) { return new Promise(res => { if (st.go) st.go.res(); st.go = { x, z, sp, face, res }; }); },
    rear(sec = 1.6) { st.rearT = sec; st.hiss = 1; }, flinch(k = 1) { st.flinch = k; }, crouch(on) { st.lowT = on ? 1 : 0; }, bow(sec = 3) { st.bow = sec; }, face(p) { st.look = p; },
    tick(dt, t) {
      // body: walk, turn
      let mv = 0; if (st.go) { const dx = st.go.x - st.x, dz = st.go.z - st.z, d = Math.hypot(dx, dz); if (d < 0.12) { const g = st.go; st.go = null; g.res(); } else { mv = Math.min(d / dt, st.go.sp); st.x += dx / d * mv * dt; st.z += dz / d * mv * dt; if (!st.go.back) turn(Math.atan2(dx, dz), dt * 5); } }
      else if (st.look) turn(Math.atan2(st.look.x - st.x, st.look.z - st.z), dt * 2);
      function turn(want, k) { let d = want - st.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); st.ry += d * Math.min(1, k); }
      st.sp += (mv - st.sp) * Math.min(1, dt * 8);
      st.rearT = Math.max(0, st.rearT - dt); st.bow = Math.max(0, st.bow - dt); st.flinch = Math.max(0, st.flinch - dt * 1.8); st.hiss = Math.max(0, st.hiss - dt * 0.7);
      st.rear += ((st.rearT > 0 ? 1 : 0) - st.rear) * Math.min(1, dt * 5); st.low += (Math.max(st.lowT, st.bow > 0 ? 1 : 0) - st.low) * Math.min(1, dt * 3);
      // feet: at most one of each neighbouring pair is in the air at once
      let fy = 0;
      legs.forEach((L, i) => { world(L.rest, tmp); tmp.x += Math.sin(i * 5.1) * 0.12 * S; tmp.z += Math.cos(i * 3.7) * 0.12 * S; const g = (L.r + (L.s > 0 ? 1 : 0)) % 2;
        if (st.go) { const vx = st.go.x - st.x, vz = st.go.z - st.z, l = Math.hypot(vx, vz) || 1; tmp.x += vx / l * 0.45 * S; tmp.z += vz / l * 0.45 * S; }
        const far = Math.hypot(tmp.x - L.foot.x, tmp.z - L.foot.z), other = legs.some((q, j) => (q.r + (q.s > 0 ? 1 : 0)) % 2 !== g && q.k < 0.75);
        if (L.k >= 1 && far > (st.sp > 0.3 ? 0.75 : 0.4) * S && (!other || far > 1.7 * S)) { L.k = 0; L.from.copy(L.foot); L.to.copy(tmp); }
        if (L.k < 1) { if (st.go) L.to.copy(tmp); L.k = Math.min(1, L.k + dt * (3.6 + st.sp * 1.1)); const e = L.k * L.k * (3 - 2 * L.k); L.foot.lerpVectors(L.from, L.to, e); L.foot.y = ground(L.foot.x, L.foot.z) + Math.sin(Math.PI * L.k) * 0.55 * S; } else L.foot.y = ground(L.foot.x, L.foot.z);
        fy += ground(L.foot.x, L.foot.z) / 8; });
      st.y += (fy - st.y) * Math.min(1, dt * 6);
      const breathe = Math.sin(t * 1.7), h = (1.12 - st.low * 0.55 + st.rear * 0.35 - st.flinch * 0.25 + breathe * 0.03 + Math.abs(Math.sin(t * 9)) * 0.03 * Math.min(1, st.sp)) * S;
      root.position.set(st.x, st.y, st.z); root.rotation.y = st.ry; root.scale.setScalar(S);
      body.position.set(Math.sin(t * 0.9) * 0.03, h / S, -st.flinch * 0.35 - st.rear * 0.15); body.rotation.set(-st.rear * 0.62 + st.low * 0.1 + (st.bow > 0 ? 0.28 * st.low : 0) - st.flinch * 0.2, Math.sin(t * 0.7) * 0.05, Math.sin(t * 1.1) * 0.02);
      rear.rotation.set(0.14 + breathe * 0.035 + st.rear * 0.5 + Math.sin(t * 2.3) * 0.02, Math.sin(t * 0.8) * 0.08, 0); const pu = 1 + Math.sin(t * 2.2) * 0.012; rear.scale.set(pu, 1 + Math.sin(t * 2.2 + 1) * 0.015, pu);
      const open = st.hiss + st.rear * 0.5 + Math.max(0, Math.sin(t * 0.63) - 0.85) * 2;
      jaws.forEach((j, i) => { const s = i ? 1 : -1; j.rotation.set(-open * 0.35, s * open * 0.25, s * (open * 0.22 + Math.sin(t * 3 + i) * 0.02)); j.userData.fang.rotation.set(-open * 0.75, 0, s * open * 0.2); });
      palps.forEach((p, i) => p.rotation.set(Math.sin(t * 4.4 + i * 2.4) * 0.14 - st.rear * 0.5, Math.sin(t * 2.7 + i) * 0.1, 0));
      eyeM.emissiveIntensity = 0.03 + st.hiss * 0.1 + st.rear * 0.07;
      // legs: knee high, shin down, foot on the ground (front pair raised when it rears)
      body.updateMatrix(); inv.setFromAxisAngle(UP, -st.ry);
      for (const L of legs) {
        hipW.copy(L.hip).applyMatrix4(body.matrix);
        const f = ankle.copy(L.foot).sub(root.position).applyQuaternion(inv).divideScalar(S);
        if (L.r === 0 && st.rear > 0.01) { tmp.set(L.s * (1.15 + Math.sin(t * 7 + L.s) * 0.12), 3.75 + Math.sin(t * 8 + L.s * 2) * 0.18, 2.0); f.lerp(tmp, st.rear); }
        else if (L.r === 1 && st.rear > 0.01) { tmp.set(f.x, f.y + 0.5, f.z + 0.5); f.lerp(tmp, st.rear * 0.8); }
        else if (L.r === 0) f.y += Math.max(0, Math.sin(t * 0.8 + L.s * 1.4) - 0.8) * 1.4 * (st.sp < 0.3 ? 1 : 0);   // it feels the air in front of it
        const foot = tm2.copy(f).clone(), out = pole.set(foot.x - hipW.x, 0, foot.z - hipW.z).normalize().clone(), kk = L.len;
        const ank = foot.clone().addScaledVector(out, -0.22).add(tmp.set(0, (L.r === 0 ? 1 - st.rear * 1.6 : 1) * LEN.tar * 0.93 * kk, 0));
        const a = LEN.fem * kk, b = LEN.tib * kk, D = Math.min(a + b - 0.02, Math.max(0.3, ank.distanceTo(hipW))), dv = ank.clone().sub(hipW).normalize(); const real = hipW.clone().addScaledVector(dv, D);
        const x = (a * a - b * b + D * D) / (2 * D), y = Math.sqrt(Math.max(0, a * a - x * x)), n = V(0, 1, 0).addScaledVector(dv, -dv.y).normalize();
        knee.copy(hipW).addScaledVector(dv, x).addScaledVector(n, y);
        aim(L.fem, hipW, knee, 1, LEN.fem); aim(L.tib, knee, real, 1, LEN.tib); aim(L.tar, real, foot, 1, LEN.tar);
      }
    },
    dispose() { root.removeFromParent(); own.forEach(x => x.dispose()); },
  };
  root.userData.spider = spider; return spider;
}
