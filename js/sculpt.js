// Sculpting creatures out of soft shapes. A body is a list of primitives (ellipsoids, tapered capsules,
// rounded boxes) blended smoothly together like clay; the blend is turned into a mesh with "surface nets",
// each vertex is snapped onto the true surface, given a smooth normal and a painted colour.
// Also here: glossy eyes, feathers (single cards merged into wings), strands for manes and tails,
// membrane wings, and a vertex "sway" so tails, manes and ears move without bones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
export const R = (a, b) => a + Math.random() * (b - a);

// ------------------------------------------------------------------ noise
function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
export function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), u), L(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), u), v),
           L(L(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), u), L(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), u), v), w);
}
export const fbm = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.1;
// distance to the nearest random point on a jittered grid (spots, scales, dapples)
export function cells(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let best = 9, second = 9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const cx = ix + a, cy = iy + b, cz = iz + c;
    const px = cx + hash3(cx, cy, cz), py = cy + hash3(cy, cz, cx), pz = cz + hash3(cz, cx, cy), d = Math.sqrt((x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2);
    if (d < best) { second = best; best = d; } else if (d < second) second = d; }
  return [best, second]; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ primitives
// E(center, radii, color, {k, rot, sub}) · C(a, b, ra, rb, color, {k, sub}) · B(center, half, round, color, {k, rot})
export const E = (c, r, col, o = {}) => ({ t: 0, c, r, col, ...o });
export const C = (a, b, ra, rb, col, o = {}) => ({ t: 1, a, b, ra, rb, col, ...o });
export const B = (c, h, rr, col, o = {}) => ({ t: 2, c, h, rr, col, ...o });
// F(fn, lo, hi, color): any distance function, e.g. a blanket = a thin shell of the body (see shellOf)
export const F = (fn, lo, hi, col, o = {}) => ({ t: 3, fn, lo, hi, col, ...o });
export const sdfOf = prims => field(prims, {}).d;
// TO(center, R, r, color, {rot}): a ring lying flat (around y) · CY(center, radius, halfHeight, round, color, {rot}): a rounded cylinder
export const TO = (c, R, r, col, o = {}) => ({ t: 4, c, R, r, col, ...o });
export const CY = (c, r, h, rr, col, o = {}) => ({ t: 5, c, cr: r, ch: h, rr, col, ...o });

function compile(p) {
  const q = { ...p, color: new THREE.Color(p.col || '#ffffff') };
  if (p.rot) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)).invert().elements; q.m = m; }
  if (p.t === 1) { q.ba = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]]; q.bb = q.ba[0] ** 2 + q.ba[1] ** 2 + q.ba[2] ** 2 || 1e-9; }
  // a loose bounding box
  if (p.t === 0) { const m = Math.max(...p.r); q.lo = p.c.map(v => v - m); q.hi = p.c.map(v => v + m); }
  if (p.t === 1) { const m = Math.max(p.ra, p.rb); q.lo = [0, 1, 2].map(i => Math.min(p.a[i], p.b[i]) - m); q.hi = [0, 1, 2].map(i => Math.max(p.a[i], p.b[i]) + m); }
  if (p.t === 3) { q.lo = p.lo; q.hi = p.hi; }
  if (p.t === 4) { const m = p.R + p.r; q.lo = p.c.map(v => v - m); q.hi = p.c.map(v => v + m); }
  if (p.t === 5) { const m = Math.hypot(p.cr, p.ch); q.lo = p.c.map(v => v - m); q.hi = p.c.map(v => v + m); }
  if (p.t === 2) { const m = Math.hypot(...p.h); q.lo = p.c.map(v => v - m); q.hi = p.c.map(v => v + m); }
  if (p.t === 0) { q.i1 = p.r.map(v => 1 / v); q.i2 = p.r.map(v => 1 / (v * v)); q.rmin = Math.min(...p.r); }
  q.k = p.k ?? 0.04;
  return q;
}
function dist(q, x, y, z) {
  if (q.t === 3) return q.fn(x, y, z);
  if (q.t === 1) { const px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], ba = q.ba; let h = (px * ba[0] + py * ba[1] + pz * ba[2]) / q.bb; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const dx = px - ba[0] * h, dy = py - ba[1] * h, dz = pz - ba[2] * h; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (q.ra + (q.rb - q.ra) * h); }
  let px = x - q.c[0], py = y - q.c[1], pz = z - q.c[2];
  if (q.m) { const m = q.m, a = m[0] * px + m[4] * py + m[8] * pz, b = m[1] * px + m[5] * py + m[9] * pz, c = m[2] * px + m[6] * py + m[10] * pz; px = a; py = b; pz = c; }
  if (q.t === 0) { const ax = px * q.i1[0], ay = py * q.i1[1], az = pz * q.i1[2], bx = px * q.i2[0], by = py * q.i2[1], bz = pz * q.i2[2];
    const k0 = Math.sqrt(ax * ax + ay * ay + az * az), k1 = Math.sqrt(bx * bx + by * by + bz * bz); return k1 < 1e-9 ? -q.rmin : k0 * (k0 - 1) / k1; }
  if (q.t === 4) { const a = Math.sqrt(px * px + pz * pz) - q.R; return Math.sqrt(a * a + py * py) - q.r; }
  if (q.t === 5) { const a = Math.sqrt(px * px + pz * pz) - q.cr + q.rr, b = Math.abs(py) - q.ch + q.rr, ma = a > 0 ? a : 0, mb = b > 0 ? b : 0; return Math.min(Math.max(a, b), 0) + Math.sqrt(ma * ma + mb * mb) - q.rr; }
  const qx = Math.abs(px) - q.h[0] + q.rr, qy = Math.abs(py) - q.h[1] + q.rr, qz = Math.abs(pz) - q.h[2] + q.rr, mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0, mz = qz > 0 ? qz : 0;
  return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, qy, qz), 0) - q.rr;
}
function field(prims, o) {
  const Q = prims.filter(Boolean).map(compile), amp = o.bump || 0, f = o.bumpFreq || 10;
  const nQ = Q.length;
  // lower bound on a primitive's distance: how far the point is from its bounding box (lets far shapes be skipped)
  const lb = (q, x, y, z) => { const l = q.lo, h = q.hi; if (!l) return -1e9; const dx = l[0] - x > 0 ? l[0] - x : x - h[0] > 0 ? x - h[0] : 0, dy = l[1] - y > 0 ? l[1] - y : y - h[1] > 0 ? y - h[1] : 0, dz = l[2] - z > 0 ? l[2] - z : z - h[2] > 0 ? z - h[2] : 0; return Math.sqrt(dx * dx + dy * dy + dz * dz); };
  const skip = (q, a, x, y, z) => { const L = lb(q, x, y, z); return q.sub ? L > q.k - a : q.hard ? L > a : L > a + q.k; };
  const d = (x, y, z) => { let a = 1e9;
    for (let qi = 0; qi < nQ; qi++) { const q = Q[qi]; if (a < 1e8 && skip(q, a, x, y, z)) continue; const b = dist(q, x, y, z), k = q.k;
      if (q.sub) { const h = Math.min(1, Math.max(0, 0.5 - 0.5 * (a + b) / k)); a = a + (-b - a) * h + k * h * (1 - h); }
      else if (q.hard) a = Math.min(a, b);
      else { const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (b - a) / k)); a = b + (a - b) * h - k * h * (1 - h); } }
    return amp ? a + (fbm(x * f, y * f, z * f) - 0.5) * amp : a; };
  const tmp = new THREE.Color(); const c = (x, y, z, out) => { let a = 1e9; out.setRGB(0, 0, 0);
    for (const q of Q) { if (a < 1e8 && skip(q, a, x, y, z)) continue; const b = dist(q, x, y, z), k = q.k;
      if (q.sub) { const h = Math.min(1, Math.max(0, 0.5 - 0.5 * (a + b) / k)); a = a + (-b - a) * h + k * h * (1 - h); if (q.col) out.lerp(q.color, Math.min(1, h * 1.6)); }
      else if (q.hard) { if (b < a) { a = b; out.copy(q.color); } }
      else { const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (b - a) / k)); a = b + (a - b) * h - k * h * (1 - h); tmp.copy(q.color).lerp(out, h); out.copy(tmp); } }
    return out; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of Q) if (!q.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.lo[i] - q.k); hi[i] = Math.max(hi[i], q.hi[i] + q.k); }
  return { d, c, lo, hi };
}

// ------------------------------------------------------------------ surface nets
const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const geoCache = new Map();
// finished shapes are kept in IndexedDB, so each one is only ever sculpted once per device (bump SV after changing a model)
const SV = 'v1', DBN = 'spelltown-sculpt';
let db = null; const pending = [];
const openDB = () => new Promise(res => { try { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore('geo'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } });
export async function loadSculptCache() {
  db = await openDB(); if (!db) return 0;
  return new Promise(res => { let n = 0; try { const tx = db.transaction('geo', 'readwrite'), cur = tx.objectStore('geo').openCursor();
    cur.onsuccess = () => { const c = cur.result; if (!c) { res(n); flush(); return; } const v = c.value; if (!v || v.v !== SV) c.delete(); else if (!geoCache.has(c.key)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(v.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(v.c, 3)); g.setIndex(new THREE.BufferAttribute(v.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); geoCache.set(c.key, g); n++; } c.continue(); };
    cur.onerror = () => res(n); } catch (e) { res(n); } });
}
function keep(key, geo) { pending.push([key, geo]); if (db) setTimeout(flush, 500); }
function flush() { if (!db || !pending.length) return; try { const tx = db.transaction('geo', 'readwrite'), st = tx.objectStore('geo');
  for (const [k, g] of pending.splice(0)) { const ix = g.index.array; st.put({ v: SV, p: g.attributes.position.array, n: g.attributes.normal.array, c: g.attributes.color.array, i: ix instanceof Uint32Array || ix instanceof Uint16Array ? ix : Uint32Array.from(ix) }, k); } } catch (e) { /* storage full or unavailable: just sculpt again next time */ } }
// opts: cell (grid size), paint(p, n, color) to recolour each vertex, bump (noise amount), key (cache)
const fp = (prims, o) => { const t = JSON.stringify([prims, o.cell, o.bump, o.bumpFreq, o.margin, o.offset && o.offset.toArray ? o.offset.toArray() : o.offset], (k, v) => typeof v === 'function' ? String(v) : typeof v === 'number' ? +v.toFixed(5) : v) + String(o.paint || '');
  let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
export function sculptGeo(prims, opts = {}) {
  if (opts.key) opts = { ...opts, key: opts.key + '#' + fp(prims, opts) };
  if (opts.key && geoCache.has(opts.key)) return geoCache.get(opts.key);
  const F = field(prims, opts), cell = opts.cell || 0.03, pad = cell * 2 + (opts.bump || 0);
  const ox = F.lo[0] - pad, oy = F.lo[1] - pad, oz = F.lo[2] - pad;
  const nx = Math.ceil((F.hi[0] + pad - ox) / cell) + 1, ny = Math.ceil((F.hi[1] + pad - oy) / cell) + 1, nz = Math.ceil((F.hi[2] + pad - oz) / cell) + 1;
  const val = new Float32Array(nx * ny * nz).fill(NaN), I = (i, j, k) => (k * ny + j) * nx + i;
  // coarse to fine: sample every 4th point first; blocks far from the surface are filled in without exact work
  const S = 4, cx = Math.ceil((nx - 1) / S) + 1, cy = Math.ceil((ny - 1) / S) + 1, cz = Math.ceil((nz - 1) / S) + 1, cv = new Float32Array(cx * cy * cz), CI = (i, j, k) => (k * cy + j) * cx + i;
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) cv[CI(i, j, k)] = F.d(ox + Math.min(i * S, nx - 1) * cell, oy + Math.min(j * S, ny - 1) * cell, oz + Math.min(k * S, nz - 1) * cell);
  const far = S * cell * (opts.margin || 1.35), c8 = new Float64Array(8);
  for (let bk = 0; bk < cz - 1; bk++) for (let bj = 0; bj < cy - 1; bj++) for (let bi = 0; bi < cx - 1; bi++) {
    c8[0] = cv[CI(bi, bj, bk)]; c8[1] = cv[CI(bi + 1, bj, bk)]; c8[2] = cv[CI(bi, bj + 1, bk)]; c8[3] = cv[CI(bi + 1, bj + 1, bk)]; c8[4] = cv[CI(bi, bj, bk + 1)]; c8[5] = cv[CI(bi + 1, bj, bk + 1)]; c8[6] = cv[CI(bi, bj + 1, bk + 1)]; c8[7] = cv[CI(bi + 1, bj + 1, bk + 1)]; const c = c8;
    let mn = c[0], mxv = c[0]; for (let q = 1; q < 8; q++) { if (c[q] < mn) mn = c[q]; if (c[q] > mxv) mxv = c[q]; }
    const quiet = mn > far || mxv < -far;
    const i0 = bi * S, j0 = bj * S, k0 = bk * S, i1 = Math.min(i0 + S, nx - 1), j1 = Math.min(j0 + S, ny - 1), k1 = Math.min(k0 + S, nz - 1);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (quiet) { const u = (i - i0) / S, v = (j - j0) / S, w = (k - k0) / S; val[I(i, j, k)] = ((c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v) * (1 - w) + ((c[4] * (1 - u) + c[5] * u) * (1 - v) + (c[6] * (1 - u) + c[7] * u) * v) * w; }
      else { const id = I(i, j, k); if (val[id] !== val[id]) val[id] = F.d(ox + i * cell, oy + j * cell, oz + k * cell); }
    }
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [], v = new Float64Array(8), OFF = CORNERS.map(C => C[0] + C[1] * nx + C[2] * nx * ny);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) { let base = I(0, j, k); for (let i = 0; i < nx - 1; i++, base++) {
    let mask = 0; for (let c = 0; c < 8; c++) { const x = val[base + OFF[c]]; v[c] = x; if (x < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of EDGES) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]), A = CORNERS[a], Bc = CORNERS[b];
      sx += A[0] + (Bc[0] - A[0]) * t; sy += A[1] + (Bc[1] - A[1]) * t; sz += A[2] + (Bc[2] - A[2]) * t; n++; }
    vid[base] = P.length / 3; P.push(ox + (i + sx / n) * cell, oy + (j + sy / n) * cell, oz + (k + sz / n) * cell);
  } }
  const idx = [];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = val[I(i, j, k)] < 0;
    if (v0 !== (val[I(i + 1, j, k)] < 0)) quad(vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)], v0);
    if (v0 !== (val[I(i, j + 1, k)] < 0)) quad(vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)], v0);
    if (v0 !== (val[I(i, j, k + 1)] < 0)) quad(vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)], v0);
  }
  function quad(a, b, c, d, flip) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); }
  // snap onto the surface, normals from the gradient, colours from the primitives (then painted)
  const N = new Float32Array(P.length), COL = new Float32Array(P.length), e = cell * 0.3, col = new THREE.Color(), p = new V3(), nn = new V3();
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i], y = P[i + 1], z = P[i + 2], gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 2; it++) { const a = F.d(x + e, y - e, z - e), b = F.d(x - e, y - e, z + e), c = F.d(x - e, y + e, z - e), dd = F.d(x + e, y + e, z + e), d = (a + b + c + dd) * 0.25;
      gx = a - b - c + dd; gy = -a - b + c + dd; gz = -a + b - c + dd;
      const L = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= L; gy /= L; gz /= L; const s = Math.max(-cell, Math.min(cell, d)); x -= gx * s; y -= gy * s; z -= gz * s; }
    P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = gx; N[i + 1] = gy; N[i + 2] = gz;
    F.c(x, y, z, col); if (opts.paint) { p.set(x, y, z); if (opts.offset) p.add(opts.offset); nn.set(gx, gy, gz); opts.paint(p, nn, col); }
    COL[i] = col.r; COL[i + 1] = col.g; COL[i + 2] = col.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(COL, 3));
  geo.setIndex(idx); geo.computeBoundingSphere(); geo.computeBoundingBox();
  if (opts.key) { geoCache.set(opts.key, geo); keep(opts.key, geo); }
  return geo;
}

// ------------------------------------------------------------------ materials
// fur / skin: vertex colours, a velvety sheen at the edges (reads beautifully by candlelight)
export function furMat(o = {}) {
  return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: o.rough ?? 0.78, metalness: o.metal || 0,
    sheen: o.sheen ?? 1, sheenRoughness: o.sheenRough ?? 0.45, sheenColor: new THREE.Color(o.sheenColor || '#fff4e8').multiplyScalar(o.sheenAmt ?? 0.4),
    clearcoat: o.clearcoat || 0, clearcoatRoughness: o.ccRough ?? 0.25, iridescence: o.irid || 0, iridescenceIOR: 1.5,
    emissive: o.emissive || '#000000', emissiveIntensity: o.emissiveIntensity ?? 1, transparent: !!o.opacity, opacity: o.opacity ?? 1 });
}
// sway: vertices further from `base` (up to `len`) bend along `dir` and lag towards `back` (a mane in the wind)
export function sway(mat, o = {}) {
  const U = { uT: { value: 0 }, uAmp: { value: o.amp ?? 0.05 }, uBlow: { value: 0 }, uBase: { value: o.base || new V3() }, uLen: { value: o.len || 1 },
    uDir: { value: (o.dir || new V3(1, 0, 0)).clone().normalize() }, uBack: { value: (o.back || new V3(0, 0, -1)).clone().normalize() }, uFreq: { value: o.freq ?? 3 } };
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uT, uAmp, uBlow, uLen, uFreq; uniform vec3 uBase, uDir, uBack;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float sw = clamp(length(position - uBase) / uLen, 0.0, 1.0); sw *= sw;
      transformed += uDir * sin(uT * uFreq - sw * 3.0 + position.y * 2.0) * sw * uAmp + uBack * sw * uBlow;`); };
  mat.customProgramCacheKey = () => 'sway' + (o.tag || '');
  mat.userData.sway = U; return U;
}

// ------------------------------------------------------------------ mesh helpers
export function blob(parent, prims, mat, opts = {}) {
  const m = new THREE.Mesh(sculptGeo(prims, opts), mat); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
}
export const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
export function paintTex(w, h, fn, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }

// ------------------------------------------------------------------ eyes
const eyeCache = new Map();
function eyeTex(iris, pupil) {
  const key = iris + pupil; if (eyeCache.has(key)) return eyeCache.get(key);
  const t = paintTex(256, 256, (x, w, h) => {
    x.fillStyle = '#eae4dc'; x.fillRect(0, 0, w, h);
    // the iris sits around the top pole of the sphere (the top rows of the texture)
    const ih = h * 0.42, c = new THREE.Color(iris), hex = k => '#' + c.clone().multiplyScalar(k).getHexString();
    const g = x.createLinearGradient(0, 0, 0, ih); g.addColorStop(0, hex(1.35)); g.addColorStop(0.55, hex(1)); g.addColorStop(0.9, hex(0.45)); g.addColorStop(1, '#1a1410'); x.fillStyle = g; x.fillRect(0, 0, w, ih);
    x.globalAlpha = 0.35; for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? hex(1.6) : hex(0.6); x.fillRect(i / 90 * w, ih * 0.25, 1.2, ih * 0.6); } x.globalAlpha = 1;
    const ph = pupil === 'slit' ? ih * 0.48 : pupil === 'bar' ? ih * 0.3 : ih * 0.42; x.fillStyle = '#050405';
    if (pupil === 'slit') { for (let i = 0; i < w; i++) { const a = Math.sin(i / w * Math.PI * 2); x.fillRect(i, 0, 1, ph * (0.25 + 0.75 * Math.abs(a) ** 6)); } }
    else if (pupil === 'bar') { for (let i = 0; i < w; i++) { const a = Math.cos(i / w * Math.PI * 2); x.fillRect(i, 0, 1, ph * (0.35 + 0.65 * Math.abs(a) ** 4)); } }
    else x.fillRect(0, 0, w, ph);
    const s = x.createLinearGradient(0, ih, 0, h); s.addColorStop(0, 'rgba(120,100,90,.5)'); s.addColorStop(0.15, 'rgba(0,0,0,0)'); x.fillStyle = s; x.fillRect(0, ih, w, h - ih);
  });
  eyeCache.set(key, t); return t;
}
// a glossy eye (faces +z) with two catchlights; returns a group whose .blink(k) closes it
export function eye(r, iris = '#6a4a2a', o = {}) {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshPhysicalMaterial({ map: eyeTex(iris, o.pupil || 'round'), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, emissive: o.glow || '#000000', emissiveIntensity: o.glow ? 0.6 : 0 }));
  ball.rotation.x = Math.PI / 2; g.add(ball);
  const hl = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 });
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 10, 8), hl); s1.position.set(-r * 0.32, r * 0.35, r * 0.82); s1.scale.z = 0.4; g.add(s1);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 8, 6), hl); s2.position.set(r * 0.3, -r * 0.25, r * 0.92); s2.scale.z = 0.4; g.add(s2);
  if (o.lid) { const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), o.lid); lid.rotation.x = -0.9; g.add(lid); g.lid = lid; }
  g.blink = k => { if (g.lid) g.lid.rotation.x = -0.9 + (1 - k) * 1.6; else g.scale.y = Math.max(0.08, k); };
  return g;
}
export function blinker(eyes) { let b = R(1, 4); return dt => { b -= dt; const k = b < 0.13 ? 0.08 : 1; eyes.forEach(e => e.blink(k)); if (b < 0) b = R(2, 6); }; }

// ------------------------------------------------------------------ feathers
const fCache = new Map();
export function featherTex(kind = 'flight') {
  if (fCache.has(kind)) return fCache.get(kind);
  const t = paintTex(64, 256, (x, w, h) => {
    const round = kind === 'covert' || kind === 'down';
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(w / 2, h - 2);
    if (round) { x.bezierCurveTo(w * 0.02, h * 0.75, w * 0.04, h * 0.1, w / 2, 3); x.bezierCurveTo(w * 0.96, h * 0.1, w * 0.98, h * 0.75, w / 2, h - 2); }
    else { x.bezierCurveTo(w * 0.1, h * 0.8, w * 0.02, h * 0.2, w * 0.42, 2); x.bezierCurveTo(w * 0.8, h * 0.08, w * 0.98, h * 0.6, w / 2, h - 2); }
    x.fill();
    // barbs: fine dark lines angled from the shaft, then the shaft itself
    x.globalCompositeOperation = 'source-atop';
    for (let y = 0; y < h; y += 3) { x.strokeStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.1})`; x.lineWidth = 1; x.beginPath(); x.moveTo(w / 2, y); x.lineTo(0, y - 14); x.moveTo(w / 2, y); x.lineTo(w, y - 14); x.stroke(); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,0.15)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) { x.clearRect(Math.random() < 0.5 ? 0 : w - 6, R(10, h * 0.7), 6, 2); }
    x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(255,255,240,0.75)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2 - 1, 6); x.stroke();
  });
  fCache.set(kind, t); return t;
}
const featherMats = new Map();
export function featherMat(kind = 'flight', o = {}) {
  const key = kind + (o.emissive || '') + (o.tag || ''); if (featherMats.has(key)) return featherMats.get(key);
  const m = new THREE.MeshStandardMaterial({ map: featherTex(kind), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, emissive: o.emissive || '#000000', emissiveIntensity: o.emissive ? 0.9 : 0 });
  featherMats.set(key, m); return m;
}
// one feather card: base at the origin, lying in the xz-plane, pointing along -z, curved down a little
export function featherGeo(len, wid, color, o = {}) {
  const g = new THREE.PlaneGeometry(wid, len, 1, 6); g.rotateX(-Math.PI / 2); g.translate(0, 0, -len / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), base = new THREE.Color(color), tip = new THREE.Color(o.tip || color);
  for (let i = 0; i < p.count; i++) { const z = -p.getZ(i) / len; p.setY(i, p.getY(i) - (o.curve ?? 0.12) * len * z * z + (o.cup ?? 0.02) * len * Math.abs(p.getX(i) / wid)); const cc = base.clone().lerp(tip, z * z); c.set([cc.r, cc.g, cc.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
// place a feather geometry (yaw = turn about y, pitch, roll) and return it ready to merge
export function placed(geo, x, y, z, yaw = 0, pitch = 0, roll = 0) { const m = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), new V3(1, 1, 1)); return geo.clone().applyMatrix4(m); }
export function merged(parent, geos, mat) { const m = new THREE.Mesh(mergeGeometries(geos.filter(Boolean)), mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }

// a feathered wing. side = +1 (left, +x) or -1. spec: { span, chord, colors: [covert, secondary, primary, tip], emissive }
// returns { root, arm, fore, hand, pose(spread 0..1, flap angle) }
export function featherWing(parent, side, spec) {
  const S = spec.span || 1, Cc = spec.chord || S * 0.45, col = spec.colors || ['#8a6a4a', '#6a4a2a', '#4a3020', '#2a1a10'], mat = featherMat('flight', { emissive: spec.emissive, tag: spec.tag }), cmat = featherMat('covert', { emissive: spec.emissive, tag: spec.tag });
  const root = grp(parent), arm = grp(root), a = S * 0.3, b = S * 0.32, c = S * 0.38;
  const fore = grp(arm, side * a, 0, 0), hand = grp(fore, side * b, 0, 0);
  const boneMat = spec.boneMat; const fl = (len, w, cl, o) => featherGeo(len, w, cl, o);
  // bones (a soft leading edge so you never see the gaps)
  if (boneMat) { blob(arm, [C([0, 0, 0], [side * a, 0, 0], S * 0.07, S * 0.05, col[0])], boneMat, { cell: S * 0.02 }); blob(fore, [C([0, 0, 0], [side * b, 0, 0], S * 0.05, S * 0.035, col[0])], boneMat, { cell: S * 0.02 }); blob(hand, [C([0, 0, 0], [side * c * 0.5, 0, 0.0], S * 0.035, S * 0.02, col[0])], boneMat, { cell: S * 0.015 }); }
  const A = [], F = [], H = [], AC = [], FC = [], HC = [];
  // secondaries along the arm + forearm, pointing back
  for (let i = 0; i < 6; i++) A.push(placed(fl(Cc * (0.8 + i * 0.03), S * 0.09, col[1], { tip: col[3] }), side * (i / 6) * a, -0.004 * i * S, 0, -side * 0.04 * i, 0.04, 0));
  for (let i = 0; i < 7; i++) F.push(placed(fl(Cc * (0.98 - i * 0.02), S * 0.09, col[1], { tip: col[3] }), side * (i / 7) * b, -0.003 * i * S, 0, -side * (0.06 + i * 0.02), 0.04, 0));
  // primaries fan out from the hand
  for (let i = 0; i < 8; i++) { const t = i / 7; H.push(placed(fl(Cc * (1.1 + t * 0.35), S * 0.085, col[2], { tip: col[3], curve: 0.18 }), side * t * c * 0.55, 0.002 * i * S, -t * 0.02 * S, -side * (0.25 + t * 1.15), 0.05, 0)); }
  // two rows of coverts on top
  for (const [L, sc] of [[0.45, 0.012], [0.28, 0.022]]) {
    for (let i = 0; i < 6; i++) AC.push(placed(featherGeo(Cc * L, S * 0.08, col[0]), side * (i / 6) * a, sc * S, 0.01 * S, -side * 0.05 * i, 0.06, 0));
    for (let i = 0; i < 7; i++) FC.push(placed(featherGeo(Cc * L * 0.95, S * 0.075, col[0]), side * (i / 7) * b, sc * S, 0.01 * S, -side * (0.08 + i * 0.02), 0.06, 0));
    for (let i = 0; i < 4; i++) HC.push(placed(featherGeo(Cc * L * 0.9, S * 0.06, col[0]), side * (i / 4) * c * 0.4, sc * S, 0, -side * (0.35 + i * 0.25), 0.06, 0));
  }
  merged(arm, A, mat); merged(fore, F, mat); merged(hand, H, mat); merged(arm, AC, cmat); merged(fore, FC, cmat); merged(hand, HC, cmat);
  // pose: spread 0 = folded flat against the flank (rolled so the feathers hang down, swept back, compacted), 1 = wide open
  arm.rotation.order = 'YXZ';
  const pose = (spread, flap = 0, twist = 0) => {
    const f = 1 - spread;
    root.rotation.z = side * flap; root.rotation.x = twist; root.scale.set(1, 1 - (spec.foldY ?? 0.5) * f, 1 - 0.3 * f);
    arm.rotation.x = -1.35 * f; arm.rotation.y = side * (spec.sweep ?? 1.45) * f; arm.rotation.z = 0;
    // folded: the forearm droops along the body and the hand tucks back, so the primaries lie together over the rump
    fore.rotation.y = side * 0.22 * f; hand.rotation.y = -side * 0.3 * f; hand.scale.setScalar(1 - 0.3 * f);
  };
  pose(1); return { root, arm, fore, hand, pose };
}

// ------------------------------------------------------------------ strands (manes, tails, beards, tufts)
// each strand is a list of points; it becomes a tapering tube. All strands are merged into one mesh.
export function strandGeo(list, o = {}) {
  const geos = [], rs = o.radial || 5, seg = o.seg || 10;
  for (const s of list) {
    const curve = new THREE.CatmullRomCurve3(s.pts.map(p => new V3(...p))), fr = curve.computeFrenetFrames(seg, false), pos = [], nor = [], col = [], idx = [];
    const c0 = new THREE.Color(s.col || o.col || '#553322'), c1 = new THREE.Color(s.tip || o.tip || s.col || o.col || '#553322');
    for (let i = 0; i <= seg; i++) { const t = i / seg, P = curve.getPointAt(t), r = (s.r0 ?? o.r0 ?? 0.03) * (1 - t) + (s.r1 ?? o.r1 ?? 0.004) * t, N = fr.normals[i], Bn = fr.binormals[i], cc = c0.clone().lerp(c1, t);
      for (let j = 0; j < rs; j++) { const a = j / rs * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a), nx = N.x * cx + Bn.x * sy, ny = N.y * cx + Bn.y * sy, nz = N.z * cx + Bn.z * sy;
        pos.push(P.x + nx * r * (s.flat ? 1.8 : 1), P.y + ny * r, P.z + nz * r); nor.push(nx, ny, nz); col.push(cc.r, cc.g, cc.b); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs, c = a + rs, d = b + rs; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); geos.push(g);
  }
  return mergeGeometries(geos);
}

// ------------------------------------------------------------------ membrane wings (bats, dragons)
// fingers: list of finger tips [x, z] (x outward), the membrane is stretched between them; returns {root, pose}
export function membraneWing(parent, side, spec) {
  const S = spec.span || 1, root = grp(parent), arm = grp(root), hand = grp(arm, side * S * 0.38, 0, 0);
  const tips = spec.fingers || [[0.62, 0.1], [0.55, -0.25], [0.38, -0.5], [0.16, -0.55]];
  const bone = spec.boneMat || furMat({ sheen: 0.3 });
  blob(arm, [C([0, 0, 0], [side * S * 0.38, 0, 0], S * 0.05, S * 0.035, spec.bone || '#553366')], bone, { cell: S * 0.018 });
  for (const [x, z] of tips) blob(hand, [C([0, 0, 0], [side * x * S, 0, z * S], S * 0.025, S * 0.008, spec.bone || '#553366')], bone, { cell: S * 0.012 });
  // the membrane: a fan of triangles from the body edge through each finger, gently scalloped
  const pts = [[0, 0, 0], [0, 0, -S * 0.42]];
  const mem = new THREE.Shape(); mem.moveTo(0, 0);
  const hx = S * 0.38; const outline = [[hx + tips[0][0] * S, tips[0][1] * S], ...tips.slice(1).map(([x, z]) => [hx + x * S, z * S]), [0, -S * 0.42]];
  mem.lineTo(hx, 0.02 * S); outline.forEach(([x, z], i) => { if (i === 0) mem.lineTo(x, z); else { const [px, pz] = outline[i - 1]; mem.quadraticCurveTo((px + x) / 2 - 0.02 * S, (pz + z) / 2 + 0.06 * S, x, z); } }); mem.lineTo(0, 0);
  void pts;
  const g = new THREE.ShapeGeometry(mem, 12); g.rotateX(Math.PI / 2); if (side < 0) g.scale(-1, 1, 1);
  // split the membrane so the outer part follows the hand: vertices beyond the wrist move with it each frame
  const pos = g.attributes.position, base = pos.array.slice(), w = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) w[i] = smooth(hx * 0.7, hx * 1.25, Math.abs(pos.getX(i)));
  const mat = new THREE.MeshStandardMaterial({ map: membraneTex(spec.color || '#6a3a8a', spec.vein || '#3a1a4a', spec.glow), side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.94, emissive: spec.glow || '#000000', emissiveIntensity: spec.glow ? 0.5 : 0 });
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(pos.getX(i)) / (S * 1.05), 1 + pos.getZ(i) / (S * 0.7));
  const m = new THREE.Mesh(g, mat); m.castShadow = true; root.add(m);
  const tmp = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  arm.rotation.order = 'YXZ';
  const pose = (spread, flap = 0) => {
    const f = 1 - spread; root.rotation.z = side * flap; root.scale.set(1, 1, 1 - 0.35 * f);
    arm.rotation.x = -1.2 * f; arm.rotation.y = side * 1.25 * f; hand.rotation.y = -side * 0.9 * f; hand.rotation.z = 0;
    // move the outer membrane with the hand (relative to the arm group the membrane lives in)
    arm.updateMatrix(); hand.updateMatrix(); M.copy(arm.matrix).multiply(hand.matrix); const Mi = new THREE.Matrix4().makeTranslation(-side * hx, 0, 0); M.multiply(Mi);
    Q.setFromRotationMatrix(arm.matrix);
    for (let i = 0; i < pos.count; i++) { tmp.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); const a = tmp.clone().applyMatrix4(arm.matrix), b = tmp.clone().applyMatrix4(M); a.lerp(b, w[i]); pos.setXYZ(i, a.x, a.y, a.z); }
    pos.needsUpdate = true; g.computeVertexNormals();
  };
  pose(1); return { root, arm, hand, pose };
}
const memCache = new Map();
function membraneTex(c, v, glow) {
  const key = c + v + glow; if (memCache.has(key)) return memCache.get(key);
  const t = paintTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); const col = new THREE.Color(c); g.addColorStop(0, '#' + col.clone().multiplyScalar(0.7).getHexString()); g.addColorStop(1, '#' + col.clone().multiplyScalar(1.25).getHexString()); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = v; x.globalAlpha = 0.5; for (let k = 0; k < 26; k++) { x.lineWidth = R(0.5, 2); x.beginPath(); let px = R(0, w), py = 0; x.moveTo(px, py); for (let s = 0; s < 8; s++) { px += R(-14, 14); py += h / 8; x.lineTo(px, py); } x.stroke(); }
    x.globalAlpha = 1; if (glow) { const r = x.createLinearGradient(0, h, 0, h * 0.75); r.addColorStop(0, glow); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.globalAlpha = 0.6; x.fillRect(0, h * 0.75, w, h * 0.25); } });
  memCache.set(key, t); return t;
}
