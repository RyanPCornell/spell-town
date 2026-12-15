// Building kit. Every piece of every house goes into a "bucket" by material; at the end each bucket is merged
// into one mesh, so a town of a few hundred houses draws in a couple of dozen calls.
// UVs are box-mapped in world space (a brick is the same size on every wall) unless a piece asks to keep its own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const rnd = seed => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; };

export class Buckets {
  constructor() { this.b = {}; }
  // add(key, geometry, matrix, color, {keepUV, uvScale})
  add(key, geo, m, color = '#ffffff', o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!o.keepUV || !g.attributes.uv) {
      const p = g.attributes.position, nr = g.attributes.normal, uv = new Float32Array(n * 2), s = o.uvScale || 0.25;
      for (let i = 0; i < n; i++) {
        const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i)), az = Math.abs(nr.getZ(i));
        if (ay >= ax && ay >= az) { uv[i * 2] = p.getX(i) * s; uv[i * 2 + 1] = p.getZ(i) * s; }
        else if (ax >= az) { uv[i * 2] = p.getZ(i) * s; uv[i * 2 + 1] = p.getY(i) * s; }
        else { uv[i * 2] = p.getX(i) * s; uv[i * 2 + 1] = p.getY(i) * s; }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    (this.b[key] = this.b[key] || []).push(g);
  }
  build(mats, parent, shadows = {}) {
    const out = {};
    for (const k in this.b) {
      if (!mats[k]) { console.warn('no material for bucket', k); continue; }
      const geo = mergeGeometries(this.b[k], false); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mats[k]); m.castShadow = shadows[k] !== false && !/win|glow|awn|sign/.test(k); m.receiveShadow = true; m.matrixAutoUpdate = false;
      parent.add(m); out[k] = m;
    }
    this.b = {}; return out;
  }
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), E = new THREE.Euler();
// matrix for a piece at local (x,y,z) with rotation (rx,ry,rz) inside a building whose own matrix is `base`
export function at(base, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  return base ? base.clone().multiply(m) : m;
}
export const BOX = new THREE.BoxGeometry(1, 1, 1);
// steps and platforms you can walk up onto: boxes in a building's frame, kept in a grid so groundAt can find them fast
const STEP_C = 8, STEP_GRID = new Map(), _v = new THREE.Vector3(), _ax = new THREE.Vector3();
export function addStep(base, x, z, w, d, h) {
  const c = new THREE.Vector3(x, 0, z).applyMatrix4(base), ax = new THREE.Vector3(1, 0, 0).transformDirection(base), s = { x: c.x, z: c.z, y: c.y + h, ax: ax.x, az: ax.z, hw: w / 2, hd: d / 2 };
  const r = Math.hypot(s.hw, s.hd); for (let i = Math.floor((s.x - r) / STEP_C); i <= Math.floor((s.x + r) / STEP_C); i++) for (let j = Math.floor((s.z - r) / STEP_C); j <= Math.floor((s.z + r) / STEP_C); j++) { const k = i + ',' + j; if (!STEP_GRID.has(k)) STEP_GRID.set(k, []); STEP_GRID.get(k).push(s); }
  return s;
}
export function stepAt(x, z) { const l = STEP_GRID.get(Math.floor(x / STEP_C) + ',' + Math.floor(z / STEP_C)); let h = -Infinity; if (!l) return h;
  for (const s of l) { const dx = x - s.x, dz = z - s.z, lx = dx * s.ax + dz * s.az, lz = -dx * s.az + dz * s.ax; if (Math.abs(lx) <= s.hw && Math.abs(lz) <= s.hd && s.y > h) h = s.y; } return h; }
export const box = (B, key, base, x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) => B.add(key, BOX, at(base, x, y, z, ry, rx, rz, w, h, d), col);

// a gable roof: ridge along local x, span along z. Returns {roof, ends} geometries (ends are the triangular walls).
export function gable(w, d, h, over = 0.5) {
  const W = w / 2 + over, D = d / 2 + over, tri = [], uv = [];
  const slope = Math.hypot(D, h);
  const quad = (a, b, c, d2, ua) => { tri.push(...a, ...b, ...c, ...a, ...c, ...d2); uv.push(...ua[0], ...ua[1], ...ua[2], ...ua[0], ...ua[2], ...ua[3]); };
  const ru = w * 0.5, rv = slope * 0.5;
  quad([-W, -0.05, D], [W, -0.05, D], [W, h, 0], [-W, h, 0], [[0, 0], [ru, 0], [ru, rv], [0, rv]]);
  quad([W, -0.05, -D], [-W, -0.05, -D], [-W, h, 0], [W, h, 0], [[0, 0], [ru, 0], [ru, rv], [0, rv]]);
  // undersides so the eaves have thickness from below
  quad([-W, -0.05, D], [-W, h - 0.25, 0], [W, h - 0.25, 0], [W, -0.05, D], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  quad([W, -0.05, -D], [W, h - 0.25, 0], [-W, h - 0.25, 0], [-W, -0.05, -D], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); roof.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); roof.computeVertexNormals();
  const e = [], w2 = w / 2, d2 = d / 2;
  e.push(w2, 0, d2, w2, 0, -d2, w2, h - 0.05, 0); e.push(-w2, 0, -d2, -w2, 0, d2, -w2, h - 0.05, 0);
  const ends = new THREE.BufferGeometry(); ends.setAttribute('position', new THREE.Float32BufferAttribute(e, 3)); ends.computeVertexNormals();
  return { roof, ends };
}

// ---------------------------------------------------------------- one house
// o: { w, d, fl, col (plaster), roof (tiles), seed, shop (lot) }  Local frame: front faces +z, door at x = 0.
// Returns extra info: lantern spots, chimney tops (smoke), window-box spots, sign anchor, door position.
const WARM = ['#ffc870', '#ffb860', '#ffd890', '#ffa850', '#ffe0a0'], MAGIC = ['#c8a0ff', '#90f0e8', '#ff9ed8', '#a0c8ff'];
export function house(B, base, o) {
  const r = rnd(o.seed || 1), FH = 3.1, fl = o.fl || 2, w = o.w, d = o.d, timber = o.timber ?? r() < 0.62;
  const info = { lanterns: [], smoke: [], boxes: [], sign: null, door: null, height: 0 };
  const wallC = o.col, beamC = r() < 0.5 ? '#3a2618' : '#4a3020', stoneC = '#9a92a0';
  // foundation
  box(B, 'stone', base, 0, 0.3, 0, w + 0.3, 0.6, d + 0.3, stoneC);
  let y = 0.6, jet = 0;
  for (let f = 0; f < fl; f++) {
    const fw = w + (f ? 0.35 : 0), fd = d + jet * 2, fz = jet * 0.5, h = f ? FH : FH - 0.6;
    box(B, 'wall', base, 0, y + h / 2, fz, fw, h, fd, wallC);
    // floor beam
    if (f) box(B, 'timber', base, 0, y + 0.1, fz + fd / 2 + 0.05, fw + 0.1, 0.28, 0.16, beamC);
    if (timber && f) {   // half-timbering on the front and sides
      const n = Math.max(2, Math.round(fw / 1.7));
      for (let k = 0; k <= n; k++) { const x = -fw / 2 + k * fw / n; box(B, 'timber', base, x, y + h / 2, fz + fd / 2 + 0.06, 0.18, h, 0.12, beamC); }
      for (let k = 0; k < n; k += 2) { const x0 = -fw / 2 + (k + 0.5) * fw / n, len = Math.hypot(fw / n, h * 0.45);
        box(B, 'timber', base, x0, y + h * 0.3, fz + fd / 2 + 0.07, 0.14, len, 0.1, beamC, 0, 0, Math.atan2(fw / n, h * 0.45) * (k % 4 ? 1 : -1)); }
      for (const s of [-1, 1]) { box(B, 'timber', base, s * (fw / 2 + 0.05), y + h / 2, fz + fd / 2 - 0.1, 0.12, h, 0.2, beamC); box(B, 'timber', base, s * (fw / 2 + 0.05), y + h / 2, fz - fd / 2 + 0.1, 0.12, h, 0.2, beamC); }
    } else if (f) { for (const s of [-1, 1]) box(B, 'stone', base, s * (fw / 2 - 0.15), y + h / 2, fz + fd / 2 - 0.15, 0.45, h, 0.45, stoneC); }
    // windows: front, back and both sides
    const nw = Math.max(1, Math.floor((fw - 1.2) / 2.3));
    const faces = [[0, fz + fd / 2, fw, 0], [Math.PI, fz - fd / 2, fw, 0], [Math.PI / 2, 0, fd, fw / 2], [-Math.PI / 2, 0, fd, fw / 2]];
    faces.forEach(([ry, off, span, side], fi) => {
      const count = fi < 2 ? nw : Math.max(1, Math.floor((span - 1.5) / 2.6));
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count - 0.5, along = t * (span - 1.4);
        if (f === 0 && fi === 0 && Math.abs(along) < 1.4) continue;          // the door
        if (f === 0 && fi === 0 && o.shop) continue;                          // shop windows are drawn below
        const wh = f === 0 ? 1.4 : 1.55, wy = y + h * 0.55, ww = 0.95 + (r() < 0.2 ? 0.4 : 0);
        let lx, lz; if (fi < 2) { lx = fi === 0 ? along : -along; lz = off; } else { lx = fi === 2 ? side : -side; lz = fi === 2 ? -along + fz : along + fz; }
        const pm = at(base, lx, wy, lz, ry);
        const lit = r() < 0.72, magic = r() < 0.14, c = lit ? (magic ? MAGIC[(r() * 4) | 0] : WARM[(r() * 5) | 0]) : '#2a3450';
        B.add('win', new THREE.PlaneGeometry(ww, wh), pm.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.08)), c, { keepUV: true });
        B.add('timber', BOX, pm.clone().multiply(at(null, 0, -wh / 2 - 0.06, 0.12, 0, 0, 0, ww + 0.35, 0.12, 0.3)), beamC);   // sill
        B.add('timber', BOX, pm.clone().multiply(at(null, 0, wh / 2 + 0.06, 0.06, 0, 0, 0, ww + 0.25, 0.14, 0.16)), beamC);  // lintel
        if (r() < 0.35) { const sc = ['#2a4a6a', '#5a2a4a', '#2a5a4a', '#6a4a2a'][(r() * 4) | 0];
          for (const s of [-1, 1]) B.add('timber', BOX, pm.clone().multiply(at(null, s * (ww / 2 + 0.3), 0, 0.08, s * 0.25, 0, 0, 0.5, wh, 0.06)), sc); }
        if (f && r() < 0.3 && fi === 0) { const m = pm.clone().multiply(at(null, 0, -wh / 2 - 0.25, 0.35)); B.add('timber', BOX, m.clone().multiply(at(null, 0, 0, 0, 0, 0, 0, ww + 0.2, 0.3, 0.32)), '#5a3a20');
          info.boxes.push(new THREE.Vector3().setFromMatrixPosition(m.multiply(at(null, 0, 0.2, 0)))); }
      }
    });
    y += h; if (f === 0) jet = 0.25; else jet += 0.25;
  }
  info.height = y;
  const topW = w + 0.35, topD = d + jet * 2, fz = jet * 0.5;
  // roof: ridge along the wider side (gable faces the street on narrow houses)
  const ridgeX = o.ridge ?? (w >= d ? true : r() < 0.3);
  const span = ridgeX ? topD : topW, rh = span * (0.48 + r() * 0.3);
  const { roof, ends } = gable(ridgeX ? topW : topD, ridgeX ? topD : topW, rh, 0.55);
  const rm = at(base, 0, y, fz, ridgeX ? 0 : Math.PI / 2);
  B.add('roof', roof, rm, o.roof, { keepUV: true }); B.add('wall', ends, rm, wallC);
  if (timber) B.add('timber', ends, rm.clone().multiply(new THREE.Matrix4().makeScale(1.002, 1, 1)), beamC);
  info.height = y + rh;
  // dormer windows on long roofs
  if (ridgeX && topW > 9 && r() < 0.7) {
    for (const s of [-1, 1]) { if (r() < 0.4) continue; const dx = s * topW * 0.22, dz = fz + topD * 0.22;
      const dm = at(base, dx, y + rh * 0.35, dz);
      B.add('wall', BOX, dm.clone().multiply(at(null, 0, 0.6, 0, 0, 0, 0, 1.6, 1.4, 1.4)), wallC);
      const g2 = gable(1.6, 1.4, 0.9, 0.2); B.add('roof', g2.roof, dm.clone().multiply(at(null, 0, 1.3, 0, Math.PI / 2)), o.roof, { keepUV: true });
      const lit = r() < 0.8; B.add('win', new THREE.PlaneGeometry(0.8, 0.9), dm.clone().multiply(at(null, 0, 0.6, 0.72)), lit ? WARM[(r() * 5) | 0] : '#2a3450', { keepUV: true }); }
  }
  // chimney
  if (r() < 0.85) { const cx = (r() - 0.5) * topW * 0.6, cz = fz + (r() - 0.5) * topD * 0.3, ch = rh + 1.2;
    box(B, 'stone', base, cx, y + ch / 2, cz, 0.9, ch, 0.9, '#8a7a7a'); box(B, 'stone', base, cx, y + ch + 0.1, cz, 1.15, 0.25, 1.15, '#6a5a5a');
    info.smoke.push(new THREE.Vector3(cx, y + ch + 0.4, cz).applyMatrix4(base)); }
  // a turret on some corners: round, with a witch-hat roof
  if (o.turret ?? r() < 0.16) { const s = r() < 0.5 ? -1 : 1, tx = s * (topW / 2), tz = fz + topD / 2, tr = 1.3, th = y + 1.5;
    B.add('wall', new THREE.CylinderGeometry(tr, tr, th - 1.8, 14), at(base, tx, 1.8 + (th - 1.8) / 2, tz), wallC);
    B.add('timber', new THREE.ConeGeometry(tr, 1.2, 14, 1, true), at(base, tx, 1.2, tz, 0, Math.PI), beamC);
    B.add('roof', new THREE.ConeGeometry(tr + 0.35, tr * 3.4, 14), at(base, tx, th + tr * 1.7, tz), o.roof);
    B.add('glow', new THREE.SphereGeometry(0.12, 8, 6), at(base, tx, th + tr * 3.4 + 0.1, tz), '#ffe0a0');
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; B.add('win', new THREE.PlaneGeometry(0.6, 1.1), at(base, tx + Math.sin(a) * (tr + 0.02), th - 1.6, tz + Math.cos(a) * (tr + 0.02), a), r() < 0.5 ? MAGIC[(r() * 4) | 0] : WARM[1], { keepUV: true }); } }
  // door, step, and a lantern beside it
  const dz = d / 2 + 0.06;
  box(B, 'timber', base, 0, 1.2 + 0.6, dz + 0.02, 1.7, 2.6, 0.2, beamC);
  box(B, 'door', base, 0, 1.1 + 0.6, dz + 0.1, 1.3, 2.2, 0.1, o.door || ['#4a2a1a', '#2a3a5a', '#5a2a3a', '#2a4a3a'][(r() * 4) | 0]);
  B.add('glow', new THREE.SphereGeometry(0.06, 6, 4), at(base, 0.42, 1.75, dz + 0.18), '#ffd080');
  // two stone stairs up to the door, which you can walk up
  box(B, 'stone', base, 0, 0.32, dz + 0.3, 2.2, 0.64, 0.6, '#8a8290'); box(B, 'stone', base, 0, 0.16, dz + 0.85, 2.4, 0.32, 0.5, '#7e7684');
  addStep(base, 0, dz + 0.3, 2.2, 0.6, 0.64); addStep(base, 0, dz + 0.85, 2.4, 0.5, 0.32);
  info.door = new THREE.Vector3(0, 0, dz + 1.4).applyMatrix4(base);
  const lx = 1.25; box(B, 'metal', base, lx, 2.9, dz + 0.3, 0.06, 0.06, 0.5, '#1a1a1a');
  info.lanterns.push(new THREE.Vector3(lx, 2.6, dz + 0.55).applyMatrix4(base));
  // shop front: two big lit display windows, a striped awning and a sign
  if (o.shop) {
    for (const s of [-1, 1]) { const sx = s * (w / 4 + 0.5), sw = w / 2 - 2.2;
      B.add('show', new THREE.PlaneGeometry(sw, 1.9), at(base, sx, 1.95, dz + 0.04), '#ffffff', { keepUV: true });
      box(B, 'timber', base, sx, 0.85, dz + 0.1, sw + 0.3, 0.3, 0.3, beamC); box(B, 'timber', base, sx, 3.0, dz + 0.1, sw + 0.3, 0.2, 0.25, beamC);
      for (const e of [-1, 1]) box(B, 'timber', base, sx + e * sw / 2, 1.95, dz + 0.1, 0.16, 2.1, 0.2, beamC); }
    const aw = new THREE.PlaneGeometry(w - 0.4, 2.2, 1, 1);
    B.add('awn', aw, at(base, 0, 3.55, dz + 1.0, 0, -0.95), o.shop.awn || '#ffffff', { keepUV: true });
    info.sign = new THREE.Vector3(w / 2 - 0.6, 4.1, dz + 0.9).applyMatrix4(base);
  }
  return info;
}

// ---------------------------------------------------------------- painted textures
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
export function texOf(c, srgb = true, rep) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.repeat.set(rep, rep); return t; }
function noise2(seed) { const r = rnd(seed), N = 64, g = new Float32Array(N * N).map(() => r()); const sm = t => t * t * (3 - 2 * t);
  const one = (u, v, n) => { const x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0), I = (i, j) => g[((j % n + n) % n) * N + ((i % n + n) % n)];
    const a = I(x0, y0), b = I(x0 + 1, y0), c = I(x0, y0 + 1), d = I(x0 + 1, y0 + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  return (u, v) => one(u, v, 4) * 0.5 + one(u, v, 8) * 0.25 + one(u, v, 16) * 0.15 + one(u, v, 32) * 0.1; }
export function normalMapFrom(h, S, k = 2) {
  const c = canvas(S), x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, H = (i, j) => h[((j + S) % S) * S + ((i + S) % S)];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = (H(i + 1, j) - H(i - 1, j)) * k, dy = (H(i, j + 1) - H(i, j - 1)) * k, l = Math.hypot(dx, dy, 1), p = (j * S + i) * 4;
    d[p] = (-dx / l * 0.5 + 0.5) * 255; d[p + 1] = (dy / l * 0.5 + 0.5) * 255; d[p + 2] = (1 / l * 0.5 + 0.5) * 255; d[p + 3] = 255; }
  x.putImageData(img, 0, 0); return texOf(c, false);
}
// rough lime plaster, light grey (the bucket's vertex colour gives each house its paint)
export function plaster() {
  const S = 256, n = noise2(3), c = canvas(S), x = c.getContext('2d'), img = x.createImageData(S, S), h = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = n(i / S, j / S), p = (j * S + i) * 4, k = 200 + v * 50 + (Math.random() - 0.5) * 14; img.data[p] = img.data[p + 1] = img.data[p + 2] = k; img.data[p + 3] = 255; h[j * S + i] = v + Math.random() * 0.08; }
  x.putImageData(img, 0, 0); return { map: texOf(c), normalMap: normalMapFrom(h, S, 3) };
}
// overlapping slate tiles, light (tinted per roof)
export function slate() {
  const S = 256, c = canvas(S), x = c.getContext('2d'), h = new Float32Array(S * S), n = noise2(9);
  x.fillStyle = '#777'; x.fillRect(0, 0, S, S); const rows = 8, rh = S / rows, cols = 6, cw = S / cols;
  for (let rI = 0; rI < rows; rI++) for (let k = -1; k <= cols; k++) { const x0 = k * cw + (rI % 2) * cw / 2, y0 = rI * rh, v = 150 + Math.random() * 80;
    x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(x0 + 2, y0); x.lineTo(x0 + cw - 2, y0); x.lineTo(x0 + cw - 2, y0 + rh * 0.7); x.quadraticCurveTo(x0 + cw / 2, y0 + rh + 4, x0 + 2, y0 + rh * 0.7); x.closePath(); x.fill();
    for (let j = 0; j < rh; j++) for (let i = 0; i < cw; i++) { const px = ((x0 + i) % S + S) % S, py = (y0 + j) % S; h[py * S + px] = j / rh * 0.8 + n(px / S, py / S) * 0.2; } }
  return { map: texOf(c), normalMap: normalMapFrom(h, S, 4) };
}
// glowing window: leaded panes, warm light, a hint of curtain. White-ish so vertex colour tints it.
export function windowTex() {
  const W = 128, H = 192, c = canvas(W, H), x = c.getContext('2d');
  const g = x.createRadialGradient(W / 2, H * 0.6, 10, W / 2, H * 0.55, H * 0.7); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#d8d0c0'); g.addColorStop(1, '#8a8070');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(60,40,30,.55)'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(W * 0.25, H * 0.4, W * 0.12, H); x.lineTo(0, H); x.fill(); x.beginPath(); x.moveTo(W, 0); x.quadraticCurveTo(W * 0.75, H * 0.4, W * 0.88, H); x.lineTo(W, H); x.fill();
  x.strokeStyle = '#1a1210'; x.lineWidth = 10; x.strokeRect(0, 0, W, H); x.lineWidth = 5; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.moveTo(0, H * 0.45); x.lineTo(W, H * 0.45); x.stroke();
  x.lineWidth = 1.5; x.strokeStyle = 'rgba(30,20,10,.6)'; for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(0, k * H / 6 - W); x.lineTo(W, k * H / 6); x.stroke(); x.beginPath(); x.moveTo(W, k * H / 6 - W); x.lineTo(0, k * H / 6); x.stroke(); }
  return texOf(c);
}
// a shop's display window: shelves of glowing bits and bobs
export function showTex() {
  const W = 256, H = 192, c = canvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe6b0'); g.addColorStop(1, '#c08850'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const cols = ['#ff7a9a', '#7ad0ff', '#ffd060', '#a0ff9a', '#c89aff', '#ff9a50'];
  for (let s = 0; s < 3; s++) { const y = 50 + s * 55; x.fillStyle = '#5a3418'; x.fillRect(0, y, W, 6);
    for (let k = 0; k < 9; k++) { x.fillStyle = cols[(k + s * 2) % 6]; const px = 12 + k * 27 + Math.random() * 6, hh = 14 + Math.random() * 22;
      if (k % 3 === 0) { x.beginPath(); x.arc(px + 8, y - hh / 2, hh / 2, 0, 7); x.fill(); } else x.fillRect(px, y - hh, 14, hh); } }
  x.strokeStyle = '#1a1210'; x.lineWidth = 8; x.strokeRect(0, 0, W, H); x.lineWidth = 4; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke();
  return texOf(c);
}
export function stripeTex() { const c = canvas(128, 64), x = c.getContext('2d'); for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#c8c0b8'; x.fillRect(k * 16, 0, 16, 64); }
  x.fillStyle = '#fff'; for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(k * 16 + 8, 58, 8, 0, Math.PI); x.fill(); } return texOf(c); }
// cobbles for the town floor
export function cobbles() {
  const S = 512, c = canvas(S), x = c.getContext('2d'), h = new Float32Array(S * S), n = noise2(21), r = rnd(5);
  x.fillStyle = '#3a3440'; x.fillRect(0, 0, S, S);
  const rows = 14, rh = S / rows;
  for (let j = 0; j < rows; j++) { let px = (j % 2) * rh * 0.6; while (px < S + rh) { const w = rh * (0.9 + r() * 0.7), v = 95 + r() * 70, tint = r();
    const cx = px + w / 2, cy = j * rh + rh / 2;
    x.fillStyle = `rgb(${v * (0.95 + tint * 0.1) | 0},${v * 0.92 | 0},${v * (1.02 + tint * 0.08) | 0})`; x.beginPath(); x.ellipse(cx % S, cy, w / 2 - 2, rh / 2 - 2, 0, 0, 7); x.fill();
    if (cx > S - w) { x.beginPath(); x.ellipse(cx - S, cy, w / 2 - 2, rh / 2 - 2, 0, 0, 7); x.fill(); }
    for (let yy = -rh / 2; yy < rh / 2; yy++) for (let xx = -w / 2; xx < w / 2; xx++) { const e = (xx * xx) / (w * w / 4) + (yy * yy) / (rh * rh / 4); if (e < 1) { const ix = ((cx + xx | 0) % S + S) % S, iy = ((cy + yy) | 0 + S) % S; h[iy * S + ix] = Math.sqrt(1 - e) * 0.8 + n(ix / S, iy / S) * 0.3; } }
    px += w; } }
  const img = x.getImageData(0, 0, S, S); for (let i = 0; i < S * S; i++) { const k = 0.85 + n((i % S) / S * 2 % 1, ((i / S) | 0) / S * 2 % 1) * 0.3; img.data[i * 4] *= k; img.data[i * 4 + 1] *= k; img.data[i * 4 + 2] *= k; } x.putImageData(img, 0, 0);
  return { map: texOf(c), normalMap: normalMapFrom(h, S, 5) };
}
// grass, moss and earth for the land outside the walls
export function grassTex() {
  const S = 256, c = canvas(S), x = c.getContext('2d'), n = noise2(33), img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = n(i / S, j / S), p = (j * S + i) * 4, f = Math.random() * 0.25; img.data[p] = 150 + v * 60 + f * 60; img.data[p + 1] = 170 + v * 60 + f * 60; img.data[p + 2] = 150 + v * 40 + f * 40; img.data[p + 3] = 255; }
  x.putImageData(img, 0, 0);
  x.strokeStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 900; k++) { const px = Math.random() * S, py = Math.random() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 3, py - 4 - Math.random() * 4); x.stroke(); }
  return texOf(c);
}
// a hanging shop sign: carved board, gold letters, and the shop's emblem
export function signTex(name, icon, col = '#3a2370') {
  const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, col); g.addColorStop(1, '#120a20'); x.fillStyle = g;
  x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 40); x.fill(); x.strokeStyle = '#e8c46a'; x.lineWidth = 8; x.stroke(); x.lineWidth = 2; x.beginPath(); x.roundRect(22, 22, W - 44, H - 44, 28); x.stroke();
  x.font = '96px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(icon, W / 2, 92);
  x.fillStyle = '#f6dc8e'; x.shadowColor = '#ffcf70'; x.shadowBlur = 12; let fs = 44; x.font = `700 ${fs}px Cinzel, Georgia, serif`;
  while (x.measureText(name).width > W - 60 && fs > 20) { fs -= 2; x.font = `700 ${fs}px Cinzel, Georgia, serif`; }
  x.fillText(name, W / 2, 196);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function glowTex(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,210,140,.45)', S = 128) {
  const c = canvas(S), x = c.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner); g.addColorStop(0.22, mid); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// text on a transparent canvas (floating labels, letters)
export function labelTex(text, o = {}) {
  const fs = o.size || 64, c = canvas(1024, fs * 1.6), x = c.getContext('2d'); x.font = `${o.weight || 700} ${fs}px ${o.font || 'Cinzel, Georgia, serif'}`;
  const w = Math.min(1024, x.measureText(text).width + fs); c.width = w; x.font = `${o.weight || 700} ${fs}px ${o.font || 'Cinzel, Georgia, serif'}`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = o.glow || '#ffcf70'; x.shadowBlur = fs * 0.3; x.fillStyle = o.color || '#fff6d8'; x.fillText(text, w / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { aspect: w / c.height }; return t;
}
