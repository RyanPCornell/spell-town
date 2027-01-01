// Where a dragon is held: ten old standing stones around it, each with an iron ring, a glowing mark and a heavy chain. Every chain
// runs to a cuff on the dragon. Local places: +z is toward where you arrive, +x is to your right; at(x, z) turns them into the world.
import * as THREE from 'three';
import { B, C, TO, blob, furMat, fbm, noise, smooth } from './sculpt.js';
import { canvas, glowTex } from './build.js';
import { Lamp, burst } from './fx.js';
import { clear } from './lair.js';
import { KINDS } from './wyrm.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), GT = glowTex();
const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// in the order they break: from the tail forward, so the dragon gets up a little at a time. [spot, stone x, z, cuff size, axis]
const CH = [['tailtip', 1.6, -7.6, 0.2, 'z'], ['tail', -2.4, -6.4, 0.34, 'z'], [3, 4.1, -3.0, 0.2, 'y'], [2, -4.1, -3.0, 0.2, 'y'], ['wr', 5.9, 0.2, 0.26, 'x'], ['wl', -5.9, 0.2, 0.26, 'x'], [1, 5.0, 3.0, 0.19, 'y'], [0, -5.0, 3.0, 0.19, 'y'], ['neck', 4.0, 5.7, 0.43, 'z'], ['head', -3.9, 5.9, 0.27, 'z']];
const stonePaint = (p, n, c) => { const f = fbm(p.x * 4, p.y * 4, p.z * 4); c.multiplyScalar(0.55 + f * 0.8 + noise(p.x * 14, p.y * 14, p.z * 14) * 0.15); if (n.y > 0.2) c.lerp(new THREE.Color('#4a6a44'), smooth(0.2, 0.8, n.y) * 0.6 * f); };
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾ';
function runeTex() { const S = 512, c = canvas(S), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '700 92px Georgia, serif'; for (let i = 0; i < 10; i++) { const cx = (i % 4 + 0.5) * 128, cy = ((i / 4 | 0) + 0.5) * 128; x.shadowColor = '#fff'; x.shadowBlur = 14; x.fillText(RUNES[i], cx, cy); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function ringTex() {      // a great locking circle burned into the grass
  const S = 1024, c = canvas(S), x = c.getContext('2d'), h = S / 2, R = rnd(71); x.strokeStyle = x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 10;
  for (const [r, w] of [[0.96, 5], [0.9, 2], [0.72, 2], [0.68, 5], [0.3, 3]]) { x.lineWidth = w; x.beginPath(); for (let a = 0; a <= 6.3; a += 0.03) { const q = h * r + (R() - 0.5) * 3; x[a ? 'lineTo' : 'moveTo'](h + Math.cos(a) * q, h + Math.sin(a) * q); } x.stroke(); }
  x.lineWidth = 3; for (let i = 0; i < 10; i++) { const a = i * 0.6283, b = a + 0.6283 * 3; x.beginPath(); x.moveTo(h + Math.cos(a) * h * 0.68, h + Math.sin(a) * h * 0.68); x.lineTo(h + Math.cos(b) * h * 0.68, h + Math.sin(b) * h * 0.68); x.stroke(); }
  x.font = '700 62px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; x.save(); x.translate(h + Math.cos(a) * h * 0.81, h + Math.sin(a) * h * 0.81); x.rotate(a + Math.PI / 2); x.fillText(RUNES[i % 10], 0, 0); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const T = {}, shared = (k, f) => T[k] || (T[k] = f());
const AIR = { ember: [1.1, 0.4], fern: [-0.5, 1], tide: [0.7, 0.3], storm: [-0.9, 1.6], frost: [-0.8, 0.6], penny: [-0.3, 0.8], dusk: [0.35, 0.5], rose: [-0.45, 0.9], star: [0.25, 0.2], elder: [0.5, 0.4] };      // how the bits in the air move

export function makeAnchor(E, W, x, z, o = {}) {
  const gy = (a, b) => W.groundAt(a, b, 50), K = KINDS[o.kind || 'ember'], s = o.size || 1, GLOW = '#c07aff';
  let yaw = 0, best = -1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, m = Math.min(...[9, 11, 13, 15, 17].map(r => clear(W, x + Math.sin(a) * r * s, z + Math.cos(a) * r * s))), flat = Math.abs(gy(x + Math.sin(a) * 11 * s, z + Math.cos(a) * 11 * s) - gy(x, z)), v = Math.min(m, 5) - flat * 1.4 - (Math.hypot(x + Math.sin(a) * 14, z + Math.cos(a) * 14) < 168 ? 9 : 0); if (v > best) { best = v; yaw = a; } }
  const s0 = Math.sin(yaw), c0 = Math.cos(yaw), at = (lx, lz) => ({ x: x + (c0 * lx + s0 * lz) * s, z: z + (c0 * lz - s0 * lx) * s }), W3 = (lx, y, lz) => { const p = at(lx, lz); return V(p.x, gy(p.x, p.z) + y * s, p.z); };
  const putBack = W.sweep ? W.sweep(x, z, 11 * s) : null, root = new THREE.Group(), own = [], keep = m => { own.push(m); return m; }; E.scene.add(root);
  const stoneM = keep(furMat({ rough: 0.95, sheen: 0.05 })), iron = keep(new THREE.MeshStandardMaterial({ color: '#6a6878', metalness: 0.75, roughness: 0.42, emissive: '#5a2a8a', emissiveIntensity: 0.55 }));
  // ---- the circle on the ground
  const cg = keep(new THREE.PlaneGeometry(19 * s, 19 * s, 36, 36)); cg.rotateX(-Math.PI / 2); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, gy(x + p.getX(i), z + p.getZ(i)) - gy(x, z) + 0.07); }
  const cm = keep(new THREE.MeshBasicMaterial({ map: shared('ring', ringTex), color: GLOW, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 })), circle = new THREE.Mesh(cg, cm); circle.position.set(x, gy(x, z), z); circle.renderOrder = 1; root.add(circle); let fade = 1;
  // ---- ten stones
  const LINK = shared('link', () => { const g = new THREE.TorusGeometry(0.1, 0.032, 7, 14); g.scale(1, 1.55, 1); return g; }), N = 17, im = new THREE.InstancedMesh(LINK, iron, N * 10); im.castShadow = true; im.frustumCulled = false; root.add(im);
  const proto = blob(new THREE.Group(), [B([0, 0.5, 0], [0.33, 0.9, 0.22], 0.1, '#8a8894'), B([0.03, 1.4, 0], [0.24, 0.34, 0.17], 0.1, '#8a8894', { k: 0.14 }), C([-0.3, -0.1, 0.1], [0.34, -0.14, -0.1], 0.3, 0.26, '#7c7a84', { k: 0.15 }), B([0.4, 1.72, 0], [0.2, 0.16, 0.5], 0.03, '#8a8894', { sub: true, rot: [0, 0, 0.6], k: 0.05 })], stoneM, { cell: 0.05, bump: 0.06, bumpFreq: 3.4, key: 'dragonstone2', paint: stonePaint }), stoneG = proto.geometry;
  const ringG = shared('iring', () => new THREE.TorusGeometry(0.17, 0.04, 8, 20));
  const chains = CH.map(([spot, lx, lz, cuff, ax], i) => { const p = W3(lx, 0, lz), g = new THREE.Group(); g.position.copy(p); g.rotation.y = Math.atan2(x - p.x, z - p.z); g.scale.setScalar(Math.sqrt(s) * (0.92 + (i * 7 % 5) * 0.05)); root.add(g);
    const st = new THREE.Mesh(stoneG, stoneM); st.castShadow = st.receiveShadow = true; st.rotation.z = ((i * 3) % 5 - 2) * 0.03; g.add(st); const rg = new THREE.Mesh(ringG, iron); st.iron = rg; rg.position.set(0, 0.86, 0.3); g.add(rg);
    const rm = keep(new THREE.MeshBasicMaterial({ map: shared('runes', runeTex), color: new THREE.Color(GLOW).multiplyScalar(1.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })), q = keep(new THREE.PlaneGeometry(0.42, 0.42)); const u = q.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, (u.getX(j) + i % 4) / 4, (u.getY(j) + 3 - (i / 4 | 0)) / 4); const r = new THREE.Mesh(q, rm); r.position.set(0, 1.28, 0.262); g.add(r);
    return { i, spot, cuff, ax, g, st, rm, top: V(), cut: 0, L: Array.from({ length: N }, () => ({ p: V(), v: V(), q: new THREE.Quaternion(), w: V() })) }; });
  // ---- light and air
  const back = new Lamp(K.glow, 17, 26, 1.3); back.position.copy(W3(-1.5, 5, -6)); root.add(back); const fill = new Lamp('#ffe2c0', 20, 22, 1.3); fill.position.copy(W3(3.2, 5.2, 7.5)); root.add(fill);
  const n = 150, ag = keep(new THREE.BufferGeometry()), ap = new Float32Array(n * 3), [vy, sw] = AIR[o.kind] || [0.4, 0.5]; for (let i = 0; i < n; i++) { ap[i * 3] = x + (Math.random() - 0.5) * 24 * s; ap[i * 3 + 1] = gy(x, z) + Math.random() * 9; ap[i * 3 + 2] = z + (Math.random() - 0.5) * 24 * s; } ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
  const air = new THREE.Points(ag, keep(new THREE.PointsMaterial({ map: GT, color: K.glow, size: 0.26, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }))); air.frustumCulled = false; root.add(air);

  const M = new THREE.Matrix4(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0), a = V(), b = V(), d = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sc = V(), pt = V(), pv = V(); let wy = null, tight = 0, cuffs = [], ended = 0, sunk = 0;
  const ls = Math.sqrt(s) * 1.05;
  const A = {
    root, yaw, at, W3, x, z, s, chains,
    bind(w) { wy = w; cuffs = chains.map(c => { const l = typeof c.spot === 'number' ? w.legs[c.spot] : null, par = l ? l.sh : { tailtip: w.tails[5], tail: w.tails[3], wr: w.wings[1].arm, wl: w.wings[0].arm, neck: w.neck[2], head: w.head }[c.spot]; const m = new THREE.Mesh(keep(new THREE.TorusGeometry(c.cuff, 0.055, 9, 26)), iron); m.castShadow = true;
      if (l) { m.position.y = -0.66; m.rotation.x = Math.PI / 2; } else if (c.ax === 'x') { m.position.x = c.spot === 'wr' ? 0.95 : -0.95; m.rotation.y = Math.PI / 2; } else m.position.z = { tail: -0.3, tailtip: -0.3, neck: 0.3, head: 0.62 }[c.spot]; if (c.spot === 'head') m.scale.set(0.95, 0.98, 1); par.add(m); return m; }); },
    left: () => chains.filter(c => !c.cut).length, tighten(k = 1) { tight = Math.max(tight, k); },
    next: () => chains.find(c => !c.cut),
    snap(quiet) { const c = chains.find(c => !c.cut); if (!c) return null; c.cut = 1e-3; cuffs[c.i].removeFromParent(); const mid = c.L[N >> 1].p.clone(); c.L.forEach((l, i) => { l.v.set((Math.random() - 0.5) * 5, 2.5 + Math.random() * 4, (Math.random() - 0.5) * 5); l.w.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6); void i; }); if (quiet) { c.cut = 1; } else { burst(c.L[2].p, ['#ffe9a0', '#ffffff', GLOW], 46, 5, 0.9, 0.24, 5); burst(c.L[N - 3].p, ['#ffe9a0', '#ffffff', K.glow], 46, 5, 0.9, 0.24, 5); } return mid; },
    target() { const c = chains.find(c => !c.cut); return c ? c.L[N >> 1].p.clone() : W3(0, 2, 0); },
    end() { ended = 1; }, sink() { sunk = Math.max(sunk, 1e-3); },
    tick(dt, t) {
      if (sunk && sunk < 1) { sunk = Math.min(1, sunk + dt * 0.4); for (const c of chains) { if (c.y0 === undefined) c.y0 = c.st.position.y; c.st.position.y = c.y0 - sunk * sunk * 3.4; c.st.visible = sunk < 1; c.st.iron.visible = sunk < 0.25; } } tight = Math.max(0, tight - dt * 0.7); const pulse = 0.5 + Math.sin(t * 2.2) * 0.2; iron.emissiveIntensity = pulse + tight * 2.2;
      if (ended) fade = Math.max(0, fade - dt * 0.5); cm.opacity = (0.16 + 0.034 * A.left() + tight * 0.3) * fade * (0.85 + Math.sin(t * 1.3) * 0.15); circle.visible = cm.opacity > 0.01;
      for (const c of chains) { const cu = cuffs[c.i]; c.rm.opacity = c.cut ? Math.max(0, c.rm.opacity - dt * 2) : 0.6 + Math.sin(t * 2.2 + c.i) * 0.3; if (c.cut) c.st.rotation.x += ((c.i % 2 ? -0.13 : 0.09) - c.st.rotation.x) * Math.min(1, dt * 5);
        if (!c.cut && cu) { a.set(0, 0.86, 0.46); c.g.localToWorld(a); b.setFromMatrixPosition(cu.matrixWorld); pv.copy(a).sub(b).normalize(); b.addScaledVector(pv, c.cuff * s * 0.95); const sag = (0.45 - tight * 0.38) * s;
          for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, f = k => { pt.lerpVectors(a, b, k); pt.y -= sag * 4 * k * (1 - k); const fl = W.groundAt(pt.x, pt.z, 50) + 0.08; if (pt.y < fl) pt.y = fl; return pt; }; const l = c.L[i]; l.p.copy(f(u)); d.copy(f(u + 0.03)).sub(l.p).normalize(); q.setFromUnitVectors(UP, d); q2.setFromAxisAngle(UP, i % 2 ? 1.57 : 0); l.q.copy(q).multiply(q2); const len = a.distanceTo(b) / N / 0.235; M.compose(l.p, l.q, sc.set(ls, Math.max(0.7, len * 0.92), ls)); im.setMatrixAt(c.i * N + i, M); } }
        else if (c.cut && c.cut < 1) { c.cut = Math.min(1, c.cut + dt / 1.9); for (let i = 0; i < N; i++) { const l = c.L[i]; l.v.y -= 13 * dt; l.p.addScaledVector(l.v, dt); const fl = W.groundAt(l.p.x, l.p.z, 50) + 0.06; if (l.p.y < fl) { l.p.y = fl; l.v.multiplyScalar(0.35); l.v.y = Math.abs(l.v.y); l.w.multiplyScalar(0.4); } q.setFromAxisAngle(d.copy(l.w).normalize(), l.w.length() * dt); l.q.premultiply(q); const k = Math.min(1, (1 - c.cut) * 2.5) * ls; M.compose(l.p, l.q, sc.set(k, k, k)); im.setMatrixAt(c.i * N + i, M); } }
        else for (let i = 0; i < N; i++) im.setMatrixAt(c.i * N + i, Z0); }
      im.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < n; i++) { ap[i * 3] += Math.sin(t * 0.8 + i) * sw * dt; ap[i * 3 + 1] += vy * dt * (0.6 + (i % 5) * 0.2); ap[i * 3 + 2] += Math.cos(t * 0.7 + i * 1.3) * sw * dt; const y0 = gy(x, z); if (ap[i * 3 + 1] > y0 + 9) ap[i * 3 + 1] = y0; if (ap[i * 3 + 1] < y0 - 1) ap[i * 3 + 1] = y0 + 9; } ag.attributes.position.needsUpdate = true;
      back.intensity = 17 + Math.sin(t * 1.3) * 3;
    },
    dispose() { putBack && putBack(); back.free(); fill.free(); root.removeFromParent(); im.dispose(); own.forEach(m => m.dispose()); },
  };
  return A;
}
