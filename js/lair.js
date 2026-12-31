// A spider's nest in the Moonwood: two crooked dead trees, a great orb web between them, curtains and carpets of old silk,
// little wrapped bundles, and somebody hanging in the middle in a cocoon held by ten enchanted threads.
// Local places: +z is toward where you arrive, +x is to your right as you walk in... at(x, z) turns them into the world.
import * as THREE from 'three';
import { E as EL, C, blob, grp, furMat, fbm, noise, smooth } from './sculpt.js';
import { canvas, glowTex } from './build.js';
import { Lamp, burst, every } from './fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GT = glowTex();
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// an orb web: uneven spokes, sagging spirals, a few dewdrops. With a name, it is woven across the middle in silver.
function drawOrb(S, seed, name) {
  const c = canvas(S), x = c.getContext('2d'), R = rnd(seed), n = name ? 26 : 19, A = [], cx = S * 0.5, cy = S * 0.49, len = [];
  for (let i = 0; i < n; i++) { A.push((i + (R() - 0.5) * 0.45) / n * Math.PI * 2); len.push(S * (0.43 + R() * 0.065)); }
  const at = (i, r) => { const k = ((i % n) + n) % n; return [cx + Math.cos(A[k]) * len[k] * r, cy + Math.sin(A[k]) * len[k] * r]; };
  x.lineCap = 'round'; x.strokeStyle = 'rgba(235,240,255,.95)'; x.shadowColor = 'rgba(190,210,255,.9)'; x.shadowBlur = S / 170;
  x.lineWidth = S / 420; for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(...at(i, 1.12)); x.stroke(); }
  const rings = name ? 30 : 24; x.lineWidth = S / 700;
  for (let k = 1; k <= rings; k++) for (let i = 0; i < n; i++) { if (!name && R() < 0.05) continue; const r0 = (k + i / n) / rings, r1 = (k + (i + 1) / n) / rings; if (r1 > 1.03) continue; const [ax, ay] = at(i, r0), [bx, by] = at(i + 1, r1), mx = (ax + bx) / 2, my = (ay + by) / 2, sag = 0.1 + R() * 0.05;
    x.globalAlpha = 0.55 + R() * 0.45; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(mx + (cx - mx) * sag, my + (cy - my) * sag, bx, by); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = '#ffffff'; for (let k = 0; k < (name ? 260 : 120); k++) { const i = (R() * n) | 0, [px, py] = at(i, 0.15 + R() * 0.85); x.beginPath(); x.arc(px, py, S / 900 + R() * S / 420, 0, 7); x.fill(); }
  if (name) { let fs = S * 0.2; x.textAlign = 'center'; x.textBaseline = 'middle'; const F = () => { x.font = `700 ${fs}px "Cinzel Decorative", Cinzel, Georgia, serif`; }; F(); while (x.measureText(name).width > S * 0.72 && fs > 20) { fs *= 0.94; F(); }
    x.globalCompositeOperation = 'destination-out'; x.shadowBlur = S / 30; x.lineWidth = S / 26; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(name, cx, cy); x.globalCompositeOperation = 'source-over';
    x.shadowColor = '#bcd4ff'; x.shadowBlur = S / 34; x.lineWidth = S / 300; x.strokeStyle = '#ffffff'; x.fillStyle = 'rgba(214,228,255,.5)'; x.fillText(name, cx, cy); x.strokeText(name, cx, cy); x.shadowBlur = 0;
    x.save(); x.globalCompositeOperation = 'source-atop'; x.lineWidth = S / 900; x.strokeStyle = 'rgba(255,255,255,.9)'; for (let k = -40; k < 40; k++) { x.beginPath(); x.moveTo(0, cy + k * S / 90); x.lineTo(S, cy + k * S / 90 + S * 0.12); x.stroke(); } x.restore(); }
  return tex(c);
}
// a curtain (or carpet) of old web: hundreds of crossing threads, thick at the top, ragged at the bottom
function drawSheet(seed) {
  const S = 512, c = canvas(S), x = c.getContext('2d'), R = rnd(seed); x.lineCap = 'round';
  for (let k = 0; k < 420; k++) { const x0 = R() * S, y0 = R() * R() * S * 0.5, x1 = x0 + (R() - 0.5) * S * 0.9, y1 = y0 + R() * S * (0.25 + R() * 0.7); x.globalAlpha = 0.08 + R() * 0.3; x.strokeStyle = R() < 0.15 ? '#ffffff' : '#c8d0ea'; x.lineWidth = 0.5 + R() * R() * 2.2; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + (R() - 0.5) * 40, (y0 + y1) / 2 + 20 * R(), x1, y1); x.stroke(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, S, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.15, '#000'); g.addColorStop(0.85, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  return tex(c);
}
function drawCarpet(seed) {
  const S = 1024, c = canvas(S), x = c.getContext('2d'), R = rnd(seed), h = S / 2; x.lineCap = 'round';
  for (let k = 0; k < 900; k++) { const a = R() * 6.283, r = R() * h * 0.95, b = a + (R() - 0.5) * 1.6, q = R() * h * 0.95; x.globalAlpha = 0.08 + R() * 0.32; x.strokeStyle = '#d4dcf4'; x.lineWidth = 0.5 + R() * R() * 2.4; x.beginPath(); x.moveTo(h + Math.cos(a) * r, h + Math.sin(a) * r); x.lineTo(h + Math.cos(b) * q, h + Math.sin(b) * q); x.stroke(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; const g = x.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, '#000'); g.addColorStop(0.55, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  return tex(c);
}
const T = {}; const shared = (k, f) => T[k] || (T[k] = f());
const webMat = (map, op = 0.8, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, color: '#b8c4e8' }, o));

const barkPaint = (p, n, c) => { const a = Math.atan2(n.x, n.z), rid = Math.abs(Math.sin(a * 5 + noise(p.x * 2, p.y * 1.2, p.z * 2) * 5)); c.multiplyScalar(0.5 + rid * 0.6 + fbm(p.x * 5, p.y * 2, p.z * 5) * 0.35); if (n.y > 0.35) c.lerp(new THREE.Color('#3a5a3a'), smooth(0.35, 0.8, n.y) * 0.5); };
function deadTree(parent, mat, k) {     // two shapes; both lean over the middle with long bare fingers
  const b = '#54464e', P = k ? [
    C([0, -0.8, 0], [0.25, 2.4, 0.1], 0.62, 0.42, b), C([0.25, 2.4, 0.1], [1.0, 4.8, -0.2], 0.42, 0.3, b, { k: 0.2 }), C([1.0, 4.8, -0.2], [2.5, 6.7, 0.1], 0.3, 0.16, b, { k: 0.15 }), C([2.5, 6.7, 0.1], [4.2, 7.0, 0.3], 0.16, 0.05, b, { k: 0.1 }),
    C([0.5, 3.4, 0], [-1.2, 5.2, 0.5], 0.24, 0.12, b, { k: 0.15 }), C([-1.2, 5.2, 0.5], [-1.7, 6.9, 0.2], 0.12, 0.04, b, { k: 0.08 }), C([1.4, 5.3, -0.1], [2.9, 4.9, 1.1], 0.17, 0.05, b, { k: 0.1 }), C([1.8, 5.9, 0], [1.6, 7.6, -0.8], 0.15, 0.04, b, { k: 0.1 }), C([3.1, 6.8, 0.2], [3.6, 5.9, -0.4], 0.09, 0.03, b, { k: 0.06 })] : [
    C([0, -0.8, 0], [-0.2, 1.9, 0], 0.7, 0.46, b), C([-0.2, 1.9, 0], [0.55, 4.2, 0.35], 0.46, 0.33, b, { k: 0.2 }), C([0.55, 4.2, 0.35], [1.5, 6.6, 0], 0.33, 0.18, b, { k: 0.15 }), C([1.5, 6.6, 0], [3.3, 7.8, -0.2], 0.18, 0.05, b, { k: 0.1 }),
    C([0.3, 3.5, 0.2], [1.9, 4.6, 0.9], 0.22, 0.12, b, { k: 0.15 }), C([1.9, 4.6, 0.9], [3.3, 4.7, 0.6], 0.12, 0.04, b, { k: 0.08 }), C([0.1, 3, 0], [-1.6, 4.4, -0.6], 0.2, 0.09, b, { k: 0.15 }), C([-1.6, 4.4, -0.6], [-1.9, 6.0, -0.4], 0.09, 0.03, b, { k: 0.06 }), C([1.2, 5.9, 0.1], [0.2, 7.8, 0.5], 0.15, 0.04, b, { k: 0.1 })];
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 0.4, r = 1.5 + (i % 3) * 0.35; P.push(C([Math.cos(a) * 0.3, 0.35, Math.sin(a) * 0.3], [Math.cos(a) * r, -0.35, Math.sin(a) * r], 0.26, 0.09, b, { k: 0.2 })); }
  return blob(parent, P, mat, { cell: 0.1, bump: 0.12, bumpFreq: 2.2, key: 'lairtree' + k, paint: barkPaint });
}
const silkPaint = (p, n, c) => { const w = Math.sin(p.y * 62 + Math.sin(Math.atan2(p.x, p.z) * 2 + p.y * 3) * 5) * 0.5 + 0.5, w2 = Math.sin(p.y * 34 - Math.atan2(p.x, p.z) * 4) * 0.5 + 0.5; c.multiplyScalar(0.55 + w * 0.3 + w2 * 0.22); };
export const silkMat = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#dfe8ff'), sheenRoughness: 0.3, emissive: '#8090c0', emissiveIntensity: 0.1 });
const bundle = (parent, mat, s) => blob(parent, [EL([0, -0.42, 0], [0.2, 0.32, 0.2], '#d8dcea'), C([0, -0.2, 0], [0, 0.25, 0], 0.1, 0.015, '#d8dcea', { k: 0.1 })], mat, { cell: 0.03, bump: 0.03, bumpFreq: 14, key: 'bundle', paint: silkPaint });

export const clear = (W, x, z) => { let m = 99; for (const k of W.circles) { const d = Math.hypot(k.x - x, k.z - z) - k.r; if (d < m) m = d; } return m; };

// build the nest at a clearing. Returns places, the ten threads, and ways to change it.
export function makeLair(E, W, x, z, o = {}) {
  const gy = (a, b) => W.groundAt(a, b, 50);
  // arrive from whichever side has the most room to stand
  let yaw = 0, best = -1; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, m = Math.min(...[8, 10, 11.5, 13].map(r => clear(W, x + Math.sin(a) * r, z + Math.cos(a) * r))), flat = Math.abs(gy(x + Math.sin(a) * 11, z + Math.cos(a) * 11) - gy(x, z)); const s = Math.min(m, 4) - flat * 0.5; if (s > best) { best = s; yaw = a; } }
  const s0 = Math.sin(yaw), c0 = Math.cos(yaw), at = (lx, lz) => ({ x: x + c0 * lx + s0 * lz, z: z - s0 * lx + c0 * lz }), W3 = (lx, y, lz) => { const p = at(lx, lz); return V(p.x, gy(p.x, p.z) + y, p.z); };
  const putBack = W.sweep ? W.sweep(x, z, 10.5) : null;
  const root = new THREE.Group(), own = [], base = gy(x, z); root.position.set(x, base, z); root.rotation.y = yaw; E.scene.add(root);
  const mat = m => { own.push(m); return m; }, bark = mat(furMat({ rough: 0.95, sheen: 0.2 })), silk = mat(silkMat());
  const down = (lx, lz) => { const p = at(lx, lz); return gy(p.x, p.z) - base; };
  // trees
  const tl = grp(root, -5.2, down(-5.2, -2.2), -2.2), tr = grp(root, 5.2, down(5.2, -2.2), -2.2); deadTree(tl, bark, 0); deadTree(tr, bark, 1); tr.scale.x = -1; if (o.big) { tl.scale.multiplyScalar(1.2); tr.scale.multiplyScalar(1.2); }
  // the great web between them
  const orb = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), mat(webMat(shared('orb', () => drawOrb(1024, 77)), 0.72))); orb.position.set(0, 3.9, -2.9); orb.rotation.x = -0.06; root.add(orb);
  // curtains hanging from the branches, and a carpet of silk that follows the ground
  const sheet = shared('sheet', () => drawSheet(5)), sm = mat(webMat(sheet, 0.6));
  for (const [lx, y, lz, w, h, ry] of [[-3.6, 4.3, -1.2, 3.4, 4.6, 0.5], [3.7, 4.4, -1.4, 3.6, 4.8, -0.45], [-6.2, 3.6, -1.2, 3, 5, 1.2], [6.3, 3.5, -1.4, 3, 5, -1.2], [0, 6.6, -2.2, 6, 2.6, 0.1]]) { const g = new THREE.PlaneGeometry(w, h, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * Math.PI) * 0.5 + Math.sin(p.getY(i) * 1.7) * 0.15); own.push(g); const m = new THREE.Mesh(g, sm); m.position.set(lx, y, lz); m.rotation.y = ry; root.add(m); }
  { const g = new THREE.PlaneGeometry(15, 15, 30, 30); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, down(p.getX(i), p.getZ(i)) + 0.05); own.push(g); const m = new THREE.Mesh(g, mat(webMat(shared('carpet', () => drawCarpet(9)), 0.85, { polygonOffset: true, polygonOffsetFactor: -3 }))); m.renderOrder = 1; root.add(m); }
  // little wrapped-up things
  const hung = []; for (const [lx, y, lz, s] of [[-3.1, 4.4, -1.5, 1.1], [3.3, 4.6, -1.9, 1.3], [1.7, 6.0, -2.4, 0.9], [-1.9, 6.4, -2.2, 0.8]]) { const g = grp(root, lx, y, lz); bundle(g, silk).scale.setScalar(s); const t = new THREE.Mesh(shared('hairline', () => { const q = new THREE.CylinderGeometry(0.012, 0.012, 1, 5); q.translate(0, 0.5, 0); return q; }), sm); t.scale.y = 2.4; g.add(t); hung.push(g); }
  // cold light from behind, mist on the ground
  const back = new Lamp(o.big ? '#a8d8ff' : '#7a98ff', 26, 22, 1.3); back.position.set(0, 5.4, -5); root.add(back); const fill = new Lamp('#ffd8b0', 12, 16, 1.3); fill.position.set(2.7, 4.2, 3.2); root.add(fill);
  const mist = []; for (let i = 0; i < 9; i++) { const m = new THREE.Sprite(mat(new THREE.SpriteMaterial({ map: GT, color: '#6a7ab8', transparent: true, opacity: 0.1, depthWrite: false }))); const a = i * 2.4, r = 2 + (i % 4) * 1.6; m.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r - 1); m.scale.set(6, 2.4, 1); root.add(m); mist.push(m); }

  // the cocoon and its ten threads
  const HX = -1.9, HZ = -0.6, hang = grp(root, HX, down(HX, HZ) + 1.05, HZ); let H = 1.45, coc = null, shake = 0, who = null, drop = 0;
  const TH = new THREE.CylinderGeometry(0.014, 0.018, 1, 6); TH.translate(0, 0.5, 0); own.push(TH);
  const ends = [[-4.17, 5.4, -2.0], [2.7, 6.7, -2.1], [-3.3, 4.62, -1.3], [1.1, 6.98, -1.95], [-5.35, 1.8, -2.2], [1.2, -0.15, 0.6], [-4.6, -0.15, 1.2], [-0.4, -0.15, 1.6], [-3, -0.15, 2.2], [-2.5, 7.4, -2.33]].map(([a, b, c]) => { const t = a < 0 ? -5.2 : 5.2; return o.big && b > 1 ? [t + (a - t) * 1.2, b * 1.2, -2.2 + (c + 2.2) * 1.2] : [a, b, c]; }), threads = [];
  ends.forEach(([ex, ey, ez], i) => { const m = new THREE.Mesh(TH, mat(new THREE.MeshBasicMaterial({ color: '#cfdcff', transparent: true, opacity: 0.95 }))); root.add(m); threads.push({ m, end: V(ex, ey + (ey < 1 ? down(ex, ez) : 0), ez), from: ey > 3 ? 0.98 : ey > 1 ? 0.6 : 0.2, cut: 0, i }); });
  const a = V(), d = V(), q = new THREE.Quaternion(), UP = V(0, 1, 0);
  const lair = {
    root, yaw, at, W3, x, z, hang, back, orb, center: () => V(HX, 1.4, HZ),
    // put a person in the cocoon (their root goes inside `hang`, feet at the bottom)
    wrap(person) { who = person; hang.add(person); person.position.set(0, 0, 0); person.rotation.set(0, 0.25, 0); person.visible = true; hang.updateMatrixWorld(true);
      const hb = person.userData.vrm.humanoid.getRawBoneNode('head'), p = V().setFromMatrixPosition(hb.matrixWorld); hang.worldToLocal(p); H = Math.round(p.y * 25) / 25; const w = THREE.MathUtils.clamp(H / 1.05, 1, 1.14);
      coc = blob(hang, [EL([0, H * 0.45, 0], [0.35 * w, H * 0.46, 0.3 * w], '#e4e8f4'), EL([0, H * 0.77, -0.05], [0.25 * w, 0.1, 0.18 * w], '#e4e8f4', { k: 0.05 }), EL([0, 0.08, 0.08], [0.22 * w, 0.17, 0.27 * w], '#e4e8f4', { k: 0.12 }), C([0, 0.02, 0], [0, -0.3, 0], 0.16, 0.03, '#d8dcea', { k: 0.12 }), C([0, H * 0.8, -0.24], [0, H + 0.3, -0.24], 0.13, 0.1, '#e4e8f4', { k: 0.1 }), C([0, H + 0.3, -0.24], [0, H + 0.8, -0.1], 0.1, 0.02, '#e4e8f4', { k: 0.08 })], silk, { cell: 0.028, bump: 0.035, bumpFreq: 13, key: 'cocoon' + H, paint: silkPaint }); return H; },
    head: () => { const v = V(0, H + 0.1, 0); hang.localToWorld(v); return v; },
    mid: () => { const v = V(0, H * 0.55, 0.3); hang.localToWorld(v); return v; },
    snap() { const t = threads.find(t => !t.cut); if (!t) return; t.cut = 1e-3; shake = 1; const p = root.localToWorld(t.end.clone().lerp(V(HX, 1.05 + H * t.from, HZ), 0.6)); burst(p, ['#ffffff', '#cfe0ff', '#ffe9a0'], 40, 3.5, 0.9, 0.22, 2); return p; },
    left: () => threads.filter(t => !t.cut).length,
    wobble(k = 1) { shake = Math.max(shake, k); },
    open() { if (coc) { const p = lair.mid(); burst(p, ['#ffffff', '#dfe8ff', '#bcd0ff', '#ffe9a0'], 170, 6, 1.6, 0.3, 2.5); coc.removeFromParent(); coc = null; } drop = 1e-3; },   // the silk falls away and they float gently down
    dropped: () => drop >= 1,
    release() { who = null; },
    // the last night: her own great web, with your name in it
    nameWeb(name) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), mat(webMat(tex(drawOrb(1536, 31, name).image), 0, { color: new THREE.Color(1.25, 1.32, 1.6), toneMapped: false }))); own.push(m.material.map); m.position.set(0, 4.9, -2.4); m.scale.setScalar(0.15); root.add(m); let k = 0; orb.visible = false;
      every(dt => { if (!m.parent) return false; k = Math.min(1, k + dt / 3.4); const e = 1 - Math.pow(1 - k, 3); m.scale.setScalar(0.15 + e * 0.85); m.rotation.z = (1 - e) * 1.4; m.material.opacity = Math.min(1, k * 1.6); if (k < 1 && Math.random() < 0.6) { const an = Math.random() * 6.28, r = 5 * e; burst(root.localToWorld(V(Math.cos(an) * r, 4.9 + Math.sin(an) * r, -2.3)), ['#ffffff', '#bcd4ff'], 5, 1.2, 0.9, 0.2, 0.4); } }); return m; },
    tick(dt, t) {
      shake = Math.max(0, shake - dt * 1.5); hang.rotation.z = Math.sin(t * 1.1) * 0.035 + Math.sin(t * 24) * 0.07 * shake; hang.rotation.x = Math.sin(t * 0.8) * 0.02;
      if (drop) { drop = Math.min(1, drop + dt / 0.9); const e = drop * drop * (3 - 2 * drop); hang.position.y = down(HX, HZ) + 1.05 * (1 - e); hang.rotation.set(0, 0, 0); }
      if (who) who.tick(dt, t);
      for (const h of threads) { if (h.cut) { h.cut = Math.min(1, h.cut + dt * 2.2); h.m.visible = h.cut < 1; } if (!h.m.visible) continue;
        a.set(0, H * h.from, 0).applyEuler(hang.rotation).add(hang.position); d.subVectors(a, h.end); const l = d.length(); d.normalize(); q.setFromUnitVectors(UP, d); h.m.position.copy(h.end); h.m.quaternion.copy(q); h.m.scale.set(1, l * (h.cut ? 1 - h.cut : 1), 1); h.m.material.opacity = 0.75 + Math.sin(t * 3 + h.i) * 0.2; }
      hung.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.07; g.rotation.x = Math.sin(t * 0.7 + i) * 0.05; });
      orb.position.z = -2.9 + Math.sin(t * 0.8) * 0.06; back.intensity = 26 + Math.sin(t * 1.3) * 4;
      mist.forEach((m, i) => { m.position.x += Math.sin(t * 0.2 + i) * dt * 0.2; m.material.opacity = 0.08 + Math.sin(t * 0.5 + i * 1.3) * 0.035; });
    },
    dispose() { putBack && putBack(); back.free(); fill.free(); if (coc) coc.removeFromParent(); root.removeFromParent(); own.forEach(m => m.dispose()); },
  };
  return lair;
}
