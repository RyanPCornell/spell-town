// A cape that behaves like cloth. It is a net of points joined by threads: the collar is pinned to the shoulders, and everything
// else falls, swings, folds, blows back when she runs or flies, and rests against her back and legs instead of going through them.
import * as THREE from 'three';

const V = () => new THREE.Vector3(), NX = 22, NY = 20, STEP = 1 / 60;
const mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// the shape it starts in: gathered round the neck, over the shoulders, then down in soft pleats
export function capeGeometry(len = 0.76) {
  const geo = new THREE.PlaneGeometry(1, 1, NX, NY), p = geo.attributes.position, W = NX + 1;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, v = j / NY, sh = sm(0, 0.16, v), a = u * mix(mix(2.15, 1.75, sh), 1.3, sm(0.15, 0.6, v)), fold = Math.cos(u * Math.PI * 4.5) * 0.02 * sm(0.1, 0.55, v) * (0.6 + v * 0.7), rx = mix(0.066, 0.155, sh) + v * 0.05 + fold, rz = mix(0.05, 0.085, sh) + v * 0.05 + fold;
    p.setXYZ(j * W + i, Math.sin(a) * rx, 0.045 - sm(0, 0.3, v) * 0.02 * sh - v * len, 0.03 - Math.cos(a) * rz); }
  geo.computeVertexNormals(); return geo;
}

export function makeCloth(geo, holder) {
  const pos = geo.attributes.position, N = pos.count, W = NX + 1, base = pos.array.slice(), P = new Float32Array(N * 3), O = new Float32Array(N * 3), links = [];
  const D = (a, b) => Math.hypot(base[a * 3] - base[b * 3], base[a * 3 + 1] - base[b * 3 + 1], base[a * 3 + 2] - base[b * 3 + 2]), link = (a, b, k) => links.push(a, b, D(a, b), k);
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const n = j * W + i; if (i < NX) link(n, n + 1, 1); if (j < NY) link(n, n + W, 1); if (i < NX && j < NY) { link(n, n + W + 1, 0.35); link(n + 1, n + W, 0.35); } if (i < NX - 1) link(n, n + 2, 0.12); if (j < NY - 1) link(n, n + 2 * W, 0.1); }
  const L = new Float32Array(links), M = new THREE.Matrix4(), old = new THREE.Matrix4(), T = new THREE.Matrix4(), inv = new THREE.Matrix4(), v = V(), c = V(), ab = V(), bones = {}, caps = [];
  let live = false, acc = 0, k = 1, hang = new Float32Array(N); for (let n = W; n < N; n++) hang[n] = hang[n - W] + D(n, n - W);
  const at = (vrm, n) => { const b = bones[n] || (bones[n] = { o: vrm.humanoid.getRawBoneNode(n), p: V() }); if (b.o) b.p.setFromMatrixPosition(b.o.matrixWorld); return b.p; };
  function body(vrm) {      // the parts of her it can rest on: [from, to, thickness at each end]
    caps.length = 0; const hips = at(vrm, 'hips'), ch = bones.upperChest && !bones.upperChest.o ? at(vrm, 'chest') : at(vrm, 'upperChest'), C = (a, b, r0, r1) => caps.push([a, b, r0 * k, r1 * k]);
    if (!bones.upperChest.o) at(vrm, 'chest'); const top = bones.upperChest.o ? ch : bones.chest.p; C(top, hips, 0.085, 0.115);
    for (const s of ['left', 'right']) { const u = at(vrm, s + 'UpperLeg'), l = at(vrm, s + 'LowerLeg'), f = at(vrm, s + 'Foot'), a = at(vrm, s + 'UpperArm'), e = at(vrm, s + 'LowerArm'); C(u, l, 0.1, 0.085); C(l, f, 0.075, 0.05); C(top, a, 0.07, 0.058); C(a, e, 0.056, 0.045); }
  }
  const fw = V(), nk = V();      // which way she faces, and where the collar is: a cape always hangs behind
  function step(t, wind, floor) {
    const g = 7.5 * STEP * STEP * k, damp = 0.965;
    for (let n = W; n < N; n++) { const i = n * 3, x = P[i], y = P[i + 1], z = P[i + 2], f = hang[n] * STEP * STEP, gust = Math.sin(t * 1.7 + x * 3) * 0.6 + Math.sin(t * 3.1 + z * 4 + y * 5) * 0.4;
      P[i] = x + (x - O[i]) * damp + (wind.x + gust * 0.9) * f; P[i + 1] = y + (y - O[i + 1]) * damp - g + wind.y * f; P[i + 2] = z + (z - O[i + 2]) * damp + (wind.z + gust * 0.7) * f; O[i] = x; O[i + 1] = y; O[i + 2] = z; }
    for (let it = 0; it < 7; it++) {
      for (let q = 0; q < L.length; q += 4) { const a = L[q] * 3, b = L[q + 1] * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, pa = L[q] < W, pb = L[q + 1] < W; if (pa && pb) continue; const e = (d - L[q + 2] * k) / d * L[q + 3] * (pa || pb ? 1 : 0.5); if (!pa) { P[a] += dx * e; P[a + 1] += dy * e; P[a + 2] += dz * e; } if (!pb) { P[b] -= dx * e; P[b + 1] -= dy * e; P[b + 2] -= dz * e; } }
      if (it % 2 === 0 && !sit) dress();
      if (it % 2 === 0) for (const [A, B, r0, r1] of caps) { ab.subVectors(B, A); const l2 = ab.lengthSq() || 1e-6, R = Math.max(r0, r1);
        for (let n = W; n < N; n++) { const i = n * 3, wx = P[i] - A.x, wy = P[i + 1] - A.y, wz = P[i + 2] - A.z, h = Math.min(1, Math.max(0, (wx * ab.x + wy * ab.y + wz * ab.z) / l2)), ex = wx - ab.x * h, ey = wy - ab.y * h, ez = wz - ab.z * h, d2 = ex * ex + ey * ey + ez * ez; if (d2 > R * R) continue; const r = r0 + (r1 - r0) * h, d = Math.sqrt(d2) || 1e-6; if (d < r) { const m = (r - d) / d; P[i] += ex * m; P[i + 1] += ey * m; P[i + 2] += ez * m; O[i] += (P[i] - O[i]) * 0.25; O[i + 2] += (P[i + 2] - O[i + 2]) * 0.25; } } }
    }
    for (let n = W; n < N; n++) { const i = n * 3, q = (n % W) * 3, dx = P[i] - P[q], dy = P[i + 1] - P[q + 1], dz = P[i + 2] - P[q + 2], d = Math.hypot(dx, dy, dz), mx = hang[n] * k * 1.06; if (d > mx) { const m = mx / d; P[i] = P[q] + dx * m; P[i + 1] = P[q + 1] + dy * m; P[i + 2] = P[q + 2] + dz * m; } if (n >= W * 4) { const e = (P[i] - nk.x) * fw.x + (P[i + 2] - nk.z) * fw.z - 0.05 * k; if (e > 0) { P[i] -= fw.x * e; P[i + 2] -= fw.z * e; } } if (P[i + 1] < floor) { P[i + 1] = floor; O[i] = mix(O[i], P[i], 0.5); O[i + 2] = mix(O[i + 2], P[i + 2], 0.5); } }
  }
  // how wide her clothes are from the waist to the ankles (a skirt is much wider than legs), measured once from the model itself
  const SK = 9; let skirt = null;
  function measure(vrm) {
    const h = vrm.humanoid, sc = vrm.scene;
    skirt = new Float32Array(SK); const hits = Array.from({ length: SK }, () => []); let hy = null, fy = null;
    sc.traverse(m => { if (!m.isSkinnedMesh || !m.visible) return; const p = m.geometry.attributes.position, sk = m.skeleton; if (hy === null) { const y = n => { const i = sk.bones.indexOf(h.getRawBoneNode(n)); return i < 0 ? null : c.setFromMatrixPosition(inv.copy(sk.boneInverses[i]).invert()).y; }; hy = y('hips'); fy = y('leftFoot'); } if (hy === null || fy === null) return;
      for (let i = 0; i < p.count; i++) { const q = (hy - p.getY(i)) / (hy - fy); if (q < 0 || q > 1) continue; const d = Math.hypot(p.getX(i), p.getZ(i)); if (d < 0.5) hits[Math.min(SK - 1, q * SK | 0)].push(d); } });
    for (let i = 0; i < SK; i++) { const a = hits[i].sort((x, y) => x - y); skirt[i] = a.length ? a[a.length * 0.93 | 0] : 0; }
  }
  function dress() {      // keep the cloth outside of it
    const hp = bones.hips.p, lo = (bones.leftFoot.p.y + bones.rightFoot.p.y) / 2, H = Math.max(0.05, hp.y - lo), fx = (bones.leftLowerLeg.p.x + bones.rightLowerLeg.p.x) / 2 - hp.x, fz = (bones.leftLowerLeg.p.z + bones.rightLowerLeg.p.z) / 2 - hp.z;
    for (let n = W; n < N; n++) { const i = n * 3, q = (hp.y - P[i + 1]) / H; if (q < 0 || q > 1) continue; const g = Math.min(SK - 1.001, q * SK), j = g | 0, R = (mix(skirt[j], skirt[Math.min(SK - 1, j + 1)], g - j) + 0.022) * k, x = P[i] - hp.x - fx * q, z = P[i + 2] - hp.z - fz * q, d = Math.hypot(x, z) || 1e-6; if (d < R) { const m = (R - d) / d; P[i] += x * m; P[i + 2] += z * m; O[i] += (P[i] - O[i]) * 0.3; O[i + 2] += (P[i + 2] - O[i + 2]) * 0.3; } }
  }
  const wind = V(); let sit = false;
  return { _: () => skirt, tick(dt, t, root, speed, flying, seat) {
    const vrm = root.userData.vrm; if (!vrm || !dt) return; holder.updateWorldMatrix(true, false); M.copy(holder.matrixWorld); k = v.setFromMatrixColumn(M, 1).length(); body(vrm); if (sit !== !!seat) { sit = !!seat; live = false; } { const q = Math.atan2(root.matrixWorld.elements[8], root.matrixWorld.elements[10]); fw.set(Math.sin(q), 0, Math.cos(q)); nk.set(M.elements[12], 0, M.elements[14]); nk.addScaledVector(fw, 0.03 * k); } if (!skirt) measure(vrm);
    const ax = M.elements[12], ay = M.elements[13], az = M.elements[14];
    if (!live || Math.hypot(ax - old.elements[12], ay - old.elements[13], az - old.elements[14]) > 2.5) { for (let n = 0; n < N; n++) { v.fromArray(base, n * 3).applyMatrix4(M).toArray(P, n * 3); } O.set(P); old.copy(M); if (!live) { wind.set(0, 0, 0); live = true; const fl = sit ? bones.hips.p.y - 0.06 * k : -1e9; for (let i = 0; i < 40; i++) step(t, wind, fl); } }
    // most of her own movement is shared with the cloth; the rest is what makes it trail behind
    const share = speed > 9 ? 0.93 : 0.8; T.copy(M).multiply(inv.copy(old).invert()); for (let n = W; n < N; n++) { const i = n * 3; v.set(P[i], P[i + 1], P[i + 2]); c.copy(v).applyMatrix4(T).sub(v).multiplyScalar(share); P[i] += c.x; P[i + 1] += c.y; P[i + 2] += c.z; O[i] += c.x; O[i + 1] += c.y; O[i + 2] += c.z; } old.copy(M);
    for (let n = 0; n < W; n++) { v.fromArray(base, n * 3).applyMatrix4(M).toArray(P, n * 3); }
    const y = root.getWorldPosition(v).y; const ry = Math.atan2(root.matrixWorld.elements[8], root.matrixWorld.elements[10]), push = Math.min(speed, 16); wind.set(-Math.sin(ry) * push * 1.5, flying ? 2.5 + push * 0.22 : push * 0.12, -Math.cos(ry) * push * 1.5);
    const floor = seat ? bones.hips.p.y - 0.06 * k : y + 0.02; acc = Math.min(acc + dt, STEP * 3); while (acc >= STEP) { step(t, wind, floor); acc -= STEP; }
    inv.copy(M).invert(); for (let n = 0; n < N; n++) { v.set(P[n * 3], P[n * 3 + 1], P[n * 3 + 2]).applyMatrix4(inv); pos.setXYZ(n, v.x, v.y, v.z); } pos.needsUpdate = true; geo.computeVertexNormals();
  } };
}
