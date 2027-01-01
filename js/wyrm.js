// The great dragons of the Skybell story: about nine metres from nose to tail, with a long neck, a jaw that opens, legs that stay
// planted when the body moves, and wide wings. The body is sculpted once in three "ink" colours (red = hide, green = belly,
// blue = horn) and re-inked for each kind, so ten dragons cost one sculpture.
import * as THREE from 'three';
import { E, C, B, blob, grp, furMat, eye, blinker, membraneWing, sculptGeo, noise, cells, smooth } from './sculpt.js';
import { glowTex } from './build.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HIDE = '#ff0000', BELLY = '#00ff00', HORN = '#0000ff';
export const KINDS = {
  ember: { body: '#b0281c', back: '#4a0e14', belly: '#f2b25e', horn: '#3a2420', wing: '#d8502a', vein: '#5a1410', glow: '#ff8a30', iris: '#ffc030', horns: 'swept', tip: 'spade' },
  fern:  { body: '#4a8a3e', back: '#1e4426', belly: '#dcdc96', horn: '#7a5a36', wing: '#7fb850', vein: '#2a5a2a', glow: '#b8ff80', iris: '#ffe060', horns: 'antler', tip: 'leaf' },
  tide:  { body: '#1f7a98', back: '#0c3350', belly: '#c8f0e8', horn: '#e6f2ee', wing: '#4ac4cc', vein: '#115a70', glow: '#80fff0', iris: '#c8ffe8', horns: 'fins', tip: 'fin' },
  storm: { body: '#4a5470', back: '#1a1e30', belly: '#b4c0d4', horn: '#dfe6f4', wing: '#6878aa', vein: '#242a48', glow: '#8ab8ff', iris: '#a8d8ff', horns: 'forked', tip: 'spade' },
  frost: { body: '#c4dcf0', back: '#7aa4cc', belly: '#ffffff', horn: '#8ed0f4', wing: '#b4dcff', vein: '#6a9ac8', glow: '#c8f0ff', iris: '#4aa8ff', horns: 'crown', tip: 'fin' },
  penny: { body: '#c0702e', back: '#5a2a12', belly: '#f6dca8', horn: '#5a3a24', wing: '#eaa04c', vein: '#7a3a14', glow: '#ffc060', iris: '#80e060', horns: 'ram', tip: 'club' },
  dusk:  { body: '#5c3488', back: '#1e1038', belly: '#d0a8e0', horn: '#2a1c3c', wing: '#9450bc', vein: '#34145a', glow: '#d08aff', iris: '#ff9aff', horns: 'swept', tip: 'leaf' },
  rose:  { body: '#dc809c', back: '#94405e', belly: '#fff0ea', horn: '#fff4ee', wing: '#ffb4ca', vein: '#b85a7a', glow: '#ffc0e0', iris: '#ff6a9a', horns: 'ram', tip: 'leaf' },
  star:  { body: '#1e2858', back: '#080c22', belly: '#6878c0', horn: '#ecdc98', wing: '#2c3e96', vein: '#0e1440', glow: '#ffe8a0', iris: '#fff0a0', horns: 'forked', tip: 'spade', stars: true },
  dawn:  { body: '#f0a848', back: '#d8607a', belly: '#fff4dc', horn: '#fff0c8', wing: '#ffc890', vein: '#e0806a', glow: '#ffd8a0', iris: '#6ad8ff', horns: 'swept', tip: 'leaf' },
  elder: { body: '#e4d2a0', back: '#b08838', belly: '#fffaf0', horn: '#d8a844', wing: '#faedc8', vein: '#c89a48', glow: '#fff0c0', iris: '#5ac8ff', horns: 'crown', tip: 'spade', size: 1.5 },
};
const NL = 0.62, NR = [0.5, 0.43, 0.37, 0.32, 0.28, 0.25], TL = 0.72, TR = [0.52, 0.42, 0.33, 0.25, 0.18, 0.12, 0.07];

// three levels of detail: 0 close up, 1 for riding and passing by, 2 for a whole flight of them at once
const coarse = lo => [1, 2.1, 3][+lo || 0], tagOf = lo => ['wyH', 'wyL', 'wyF'][+lo || 0];
// ---------------------------------------------------------------- the sculpture
const shade = (c, k) => c.multiplyScalar(k);
function hide(f = 6, plate = 9) { return (p, n, c) => {      // scales on the back and sides, broad plates below
  const under = smooth(-0.25, -0.7, n.y) * (c.b < 0.3 ? 1 : 0); if (under > 0) { c.r *= 1 - under; c.g = Math.max(c.g, under); }
  if (under > 0.5) { if (Math.sin(p.z * plate * 2.2) > 0.72) shade(c, 0.7); } else if (c.b < 0.4) { const [d, d2] = cells(p.x * f, p.y * f, p.z * f); shade(c, d2 - d < 0.12 ? 0.62 : 1.06 - d * 0.18); }
  else shade(c, 0.84 + 0.3 * noise(p.x * 9, p.y * 22, p.z * 9)); shade(c, 0.92 + 0.16 * noise(p.x * 2, p.y * 2, p.z * 2)); }; }
const spine = (x, y, z, h, l, r = 0.08) => C([x, y - 0.05, z], [x, y + h, z - l], r, 0.012, HORN, { k: 0.06 });
function parts(lo) {
  const q = coarse(lo), tag = tagOf(lo), L = [], add = (name, prims, cell, paint, off) => L.push([name, () => sculptGeo(prims, { cell: cell * q, paint, offset: off, key: tag + name })]);
  add('torso', [E([0, 0.02, 0.95], [0.82, 0.92, 1.05], HIDE, { k: 0.3 }), E([0, -0.06, -0.25], [0.74, 0.78, 1.25], HIDE, { k: 0.3 }), E([0, 0.04, -1.35], [0.68, 0.74, 0.9], HIDE, { k: 0.3 }), C([0, 0.3, 1.4], [0, 0.5, 1.9], 0.62, 0.5, HIDE, { k: 0.3 }), C([0, -0.62, 1.2], [0, -0.5, -0.2], 0.22, 0.2, HIDE, { k: 0.25 }),
    ...[-1, 1].flatMap(s => [E([s * 0.62, 0.02, 1.0], [0.36, 0.62, 0.52], HIDE, { k: 0.2 }), E([s * 0.56, -0.02, -1.35], [0.38, 0.62, 0.66], HIDE, { k: 0.2 }), E([s * 0.5, 0.62, 0.85], [0.3, 0.26, 0.42], HIDE, { k: 0.2 })]),
    ...Array.from({ length: 9 }, (_, i) => { const z = 1.5 - i * 0.42; return spine(0, 0.86 - Math.abs(z - 0.4) * 0.07, z, 0.34 - Math.abs(i - 4) * 0.015, 0.2, 0.1); })], 0.05, hide(5.5));
  NR.slice(0, 5).forEach((r, i) => add('n' + i, [C([0, 0, 0], [0, 0, NL], r, NR[i + 1], HIDE, { k: 0.1 }), E([0, -r * 0.35, NL * 0.5], [r * 0.7, r * 0.75, NL * 0.6], HIDE, { k: 0.12 }), spine(0, r * 0.95, NL * 0.35, 0.26 - i * 0.02, 0.16, 0.07), spine(0, r * 0.9, NL * 0.85, 0.24 - i * 0.02, 0.15, 0.06)], 0.036, hide(7, 8), V(0, 0, i * NL)));
  TR.forEach((r, i) => add('t' + i, [C([0, 0, 0], [0, 0, -TL], r, (TR[i + 1] ?? 0.04), HIDE, { k: 0.1 }), ...(i < 6 ? [spine(0, r * 0.92, -TL * 0.25, 0.24 - i * 0.028, 0.16, 0.07 - i * 0.007), spine(0, r * 0.84, -TL * 0.75, 0.22 - i * 0.026, 0.15, 0.06 - i * 0.006)] : [])], i < 3 ? 0.04 : 0.028, hide(7, 8), V(0, 0, -i * TL)));
  // head: a long wedge with heavy brows, and a jaw of its own
  add('head', [E([0, 0.04, 0.06], [0.34, 0.3, 0.38], HIDE, { k: 0.14 }), C([0, 0.02, 0.25], [0, -0.03, 0.92], 0.25, 0.15, HIDE, { k: 0.14 }), E([0, 0.04, 0.94], [0.17, 0.12, 0.16], HIDE, { k: 0.08 }), B([0, -0.15, 0.55], [0.3, 0.06, 0.6], 0.04, HIDE, { sub: true, k: 0.05 }),
    ...[-1, 1].flatMap(s => [C([s * 0.13, 0.24, 0.46], [s * 0.27, 0.25, 0.02], 0.07, 0.1, HIDE, { k: 0.06 }), E([s * 0.27, 0.11, 0.24], [0.1, 0.09, 0.12], '#000000', { sub: true, k: 0.05 }), E([s * 0.28, -0.03, 0.02], [0.13, 0.17, 0.24], HIDE, { k: 0.1 }), E([s * 0.09, 0.1, 1.05], [0.035, 0.03, 0.05], '#000000', { sub: true, k: 0.03 }),
      C([s * 0.3, -0.06, -0.08], [s * 0.46, -0.1, -0.36], 0.07, 0.012, HORN, { k: 0.05 }), C([s * 0.31, 0.06, -0.06], [s * 0.5, 0.1, -0.4], 0.06, 0.012, HORN, { k: 0.05 }), C([s * 0.08, 0.14, 0.86], [s * 0.08, 0.22, 0.76], 0.03, 0.008, HORN, { k: 0.03 }),
      ...[0.5, 0.66, 0.8, 0.93].map((z, i) => C([s * (0.2 - i * 0.022), -0.08, z], [s * (0.2 - i * 0.024), -0.18 - (i === 3 ? 0.05 : 0), z + 0.01], 0.026, 0.005, BELLY, { k: 0.012 }))]),
    C([0, 0.2, 0.3], [0, 0.11, 0.8], 0.05, 0.03, HIDE, { k: 0.08 })], 0.02, hide(11, 10));
  add('jaw', [C([0, 0, 0], [0, -0.02, 0.84], 0.2, 0.11, HIDE, { k: 0.1 }), B([0, 0.14, 0.45], [0.3, 0.1, 0.62], 0.03, '#000000', { sub: true, k: 0.05 }), C([0, -0.14, 0.72], [0, -0.28, 0.6], 0.05, 0.01, HORN, { k: 0.05 }),
    ...[-1, 1].flatMap(s => [0.4, 0.56, 0.72].map((z, i) => C([s * (0.155 - i * 0.02), -0.02, z], [s * (0.165 - i * 0.02), 0.13, z + 0.01], 0.034, 0.008, BELLY, { k: 0.012 })))], 0.02, hide(11, 10));
  // legs (thigh and shin hang straight down; the foot is flat)
  add('thighF', [C([0, 0, 0], [0, -0.85, 0], 0.32, 0.19, HIDE, { k: 0.1 }), E([0, -0.25, 0], [0.34, 0.45, 0.36], HIDE, { k: 0.15 })], 0.036, hide(7));
  add('thighB', [C([0, 0, 0], [0, -0.95, 0], 0.4, 0.2, HIDE, { k: 0.1 }), E([0, -0.28, 0.02], [0.4, 0.56, 0.5], HIDE, { k: 0.15 })], 0.038, hide(7));
  add('shin', [C([0, 0, 0], [0, -0.9, 0], 0.19, 0.13, HIDE, { k: 0.08 }), E([0, -0.18, -0.05], [0.18, 0.3, 0.2], HIDE, { k: 0.1 }), C([0, 0.04, -0.14], [0, 0.14, -0.34], 0.06, 0.01, HORN, { k: 0.05 })], 0.03, hide(8));
  add('foot', [E([0, 0.12, 0.08], [0.2, 0.13, 0.26], HIDE, { k: 0.08 }), ...[-0.5, 0, 0.5].flatMap(a => { const s = Math.sin(a), c = Math.cos(a); return [C([s * 0.1, 0.1, 0.14], [s * 0.3, 0.08, 0.1 + c * 0.32], 0.09, 0.07, HIDE, { k: 0.05 }), C([s * 0.3, 0.1, 0.12 + c * 0.32], [s * 0.4, 0.01, 0.1 + c * 0.5], 0.055, 0.008, HORN, { k: 0.03 })]; }), C([0, 0.1, -0.1], [0, 0.02, -0.36], 0.06, 0.01, HORN, { k: 0.04 })], 0.024, hide(10));
  return L;
}
const HORNS = {
  swept: s => [C([s * 0.17, 0.24, -0.1], [s * 0.3, 0.52, -0.5], 0.1, 0.07, HORN, { k: 0.04 }), C([s * 0.3, 0.52, -0.5], [s * 0.36, 0.6, -1.02], 0.07, 0.012, HORN, { k: 0.04 })],
  ram: s => { const o = []; let a = [s * 0.18, 0.24, -0.08]; for (let i = 1; i <= 7; i++) { const t = i * 0.72, r = 0.3 - i * 0.012, b = [s * (0.24 + i * 0.035), 0.1 + Math.cos(t) * r, -0.16 - Math.sin(t) * r]; o.push(C(a, b, 0.105 - i * 0.012, 0.095 - i * 0.012, HORN, { k: 0.03 })); a = b; } return o; },
  antler: s => [C([s * 0.16, 0.24, -0.1], [s * 0.42, 0.66, -0.36], 0.07, 0.05, HORN, { k: 0.03 }), C([s * 0.42, 0.66, -0.36], [s * 0.5, 1.06, -0.62], 0.05, 0.01, HORN, { k: 0.03 }), C([s * 0.34, 0.52, -0.28], [s * 0.34, 0.82, -0.08], 0.04, 0.01, HORN, { k: 0.03 }), C([s * 0.44, 0.74, -0.42], [s * 0.72, 0.94, -0.36], 0.04, 0.01, HORN, { k: 0.03 })],
  forked: s => [C([s * 0.17, 0.24, -0.08], [s * 0.34, 0.6, -0.34], 0.09, 0.06, HORN, { k: 0.03 }), C([s * 0.34, 0.6, -0.34], [s * 0.28, 1.02, -0.5], 0.06, 0.01, HORN, { k: 0.03 }), C([s * 0.34, 0.6, -0.34], [s * 0.6, 0.78, -0.74], 0.055, 0.01, HORN, { k: 0.03 })],
  fins: s => [0, 1, 2, 3].flatMap(i => [C([s * 0.28, 0.1 - i * 0.07, -0.04], [s * (0.7 - i * 0.05), 0.5 - i * 0.26, -0.42 - i * 0.03], 0.04, 0.012, HORN, { k: 0.05 }), E([s * (0.46 - i * 0.02), 0.25 - i * 0.16, -0.22], [0.2, 0.11, 0.05], HIDE, { rot: [0, s * 0.9, s * 0.5], k: 0.05 })]),
  crown: s => [[0.1, 0.5, 0.1], [0.22, 0.62, -0.02], [0.32, 0.5, -0.14], [0.4, 0.34, -0.22]].map(([x, h, z], i) => C([s * x * 0.9, 0.2 - i * 0.03, z - 0.1], [s * x * 1.5, 0.2 + h, z - 0.55], 0.075 - i * 0.008, 0.01, HORN, { k: 0.035 })),
};
const TIPS = {
  spade: () => [C([0, 0, 0.1], [0, 0, -0.5], 0.06, 0.02, HORN, { k: 0.05 }), E([0, 0, -0.28], [0.3, 0.045, 0.24], HORN, { k: 0.08 }), C([0, 0, -0.3], [0, 0, -0.66], 0.1, 0.008, HORN, { k: 0.08 })],
  leaf: () => [0, 1, 2].flatMap(i => [-1, 1].map(s => E([s * 0.15, 0, -0.1 - i * 0.2], [0.2 - i * 0.03, 0.03, 0.09], HIDE, { rot: [0, s * 0.7, 0], k: 0.05 }))).concat([C([0, 0, 0.1], [0, 0, -0.76], 0.05, 0.01, HORN, { k: 0.05 })]),
  fin: () => [-2, -1, 0, 1, 2].map(i => C([0, 0, 0.05], [0, i * 0.24, -0.62 + Math.abs(i) * 0.05], 0.05, 0.014, HORN, { k: 0.07 })).concat([E([0, 0, -0.3], [0.028, 0.34, 0.24], HIDE, { k: 0.06 })]),
  club: () => [E([0, 0, -0.2], [0.2, 0.17, 0.26], HIDE, { k: 0.06 }), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.047; return C([Math.cos(a) * 0.12, Math.sin(a) * 0.1, -0.22], [Math.cos(a) * 0.34, Math.sin(a) * 0.3, -0.34], 0.06, 0.01, HORN, { k: 0.03 }); })],
};
const nap = () => new Promise(r => setTimeout(r, 0)), ready = {};
// sculpt (or fetch from the cache) a little at a time, so the game never freezes
export function prepare(lo) { const k = tagOf(lo); return ready[k] || (ready[k] = (async () => { const o = {}; for (const [n, f] of parts(lo)) { o[n] = f(); await nap(); } return o; })()); }

const inked = new Map();
function ink(geo, kind) {      // the same shape in this dragon's colours
  const key = geo.uuid + kind; if (inked.has(key)) return inked.get(key); const K = KINDS[kind], g = new THREE.BufferGeometry(); g.index = geo.index; g.attributes.position = geo.attributes.position; g.attributes.normal = geo.attributes.normal; g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox;
  const s = geo.attributes.color.array, N = geo.attributes.normal.array, d = new Float32Array(s.length), b = new THREE.Color(K.body), k = new THREE.Color(K.back), l = new THREE.Color(K.belly), h = new THREE.Color(K.horn);
  for (let i = 0; i < s.length; i += 3) { const up = smooth(0.15, 0.95, N[i + 1]), r = s[i], e = s[i + 1], n = s[i + 2]; for (const [c, j] of [['r', 0], ['g', 1], ['b', 2]]) d[i + j] = r * (b[c] + (k[c] - b[c]) * up * 0.8) + e * l[c] + n * h[c]; 
    if (K.stars && r > 0.4) { const q = noise(i * 0.37, i * 0.11, 3.3); if (q > 0.86) { d[i] = d[i + 1] = 1.5; d[i + 2] = 1.1; } } }
  g.setAttribute('color', new THREE.BufferAttribute(d, 3)); inked.set(key, g); return g;
}
export function forget() { inked.forEach(g => g.dispose()); inked.clear(); }

// ---------------------------------------------------------------- the living thing
const POSE = {      // neck links (negative = up), head, wings (0 folded, 1 wide), body height and tilt
  stand: { neck: [-0.95, -0.28, 0.12, 0.38, 0.5], head: 0.28, wing: 0.05, y: 1.95, tilt: 0 },
  low:   { neck: [0.12, 0.16, 0.06, -0.06, -0.2], head: 0.0, wing: 0.22, y: 1.32, tilt: 0.07 },
  rear:  { neck: [-0.75, -0.4, -0.05, 0.2, 0.3], head: 0.12, wing: 0.9, y: 2.25, tilt: -0.34 },
  bow:   { neck: [0.34, 0.3, 0.1, -0.16, -0.34], head: 0.05, wing: 0.1, y: 1.5, tilt: 0.16 },
  fly:   { neck: [-0.16, -0.08, 0.02, 0.1, 0.12], head: 0.05, wing: 1, y: 1.95, tilt: 0 },
};
export { POSE };
export const blend = (a, b, k) => { const A = POSE[a], B = POSE[b], m = (x, y) => x + (y - x) * k; return { neck: A.neck.map((v, i) => m(v, B.neck[i])), head: m(A.head, B.head), wing: m(A.wing, B.wing), y: m(A.y, B.y), tilt: m(A.tilt, B.tilt) }; };
export async function makeWyrm(kind = 'ember', o = {}) {
  const K = KINDS[kind], P = await prepare(o.lo), size = (o.size || 1) * (K.size || 1), q = coarse(o.lo), mat = furMat({ rough: 0.46, sheen: 0.5, sheenColor: K.glow, sheenAmt: 0.35, clearcoat: 0.55, ccRough: 0.38, irid: kind === 'elder' || kind === 'frost' || kind === 'rose' ? 0.5 : 0.2 });
  const g = new THREE.Group(), root = grp(g), torso = grp(root); root.scale.setScalar(size);
  const mesh = (p, name) => { const m = new THREE.Mesh(ink(P[name], kind), mat); m.castShadow = m.receiveShadow = o.lo !== 2; p.add(m); return m; };
  const extra = (p, prims, name, cell) => { const m = new THREE.Mesh(ink(sculptGeo(prims, { cell: cell * q, paint: hide(10), key: tagOf(o.lo) + name }), kind), mat); m.castShadow = o.lo !== 2; p.add(m); return m; };
  mesh(torso, 'torso');
  const neck = []; let at = torso; for (let i = 0; i < 5; i++) { const n = grp(at, 0, i ? 0 : 0.48, i ? NL : 1.78); mesh(n, 'n' + i); neck.push(n); at = n; }
  const head = grp(at, 0, 0.02, NL + 0.05); mesh(head, 'head'); const jaw = grp(head, 0, -0.13, 0.1); mesh(jaw, 'jaw');
  extra(head, [-1, 1].flatMap(s => HORNS[K.horns](s)), 'h' + K.horns, 0.022); head.scale.setScalar(1.08);
  const eyes = [-1, 1].map(s => { const e = eye(0.085, K.iris, { pupil: 'slit' }); e.position.set(s * 0.255, 0.1, 0.25); e.rotation.y = s * 0.85; head.add(e); return e; }), bl = blinker(eyes);
  const tails = []; at = torso; for (let i = 0; i < 7; i++) { const t = grp(at, 0, i ? 0 : 0.1, i ? -TL : -1.95); mesh(t, 't' + i); tails.push(t); at = t; } extra(grp(at, 0, 0, -TL), TIPS[K.tip](), 'tip' + K.tip, 0.024);
  const legs = []; for (const f of [1, -1]) for (const s of [-1, 1]) { const th = grp(root), sh = grp(root), ft = grp(root); mesh(th, f > 0 ? 'thighF' : 'thighB'); mesh(sh, 'shin'); mesh(ft, 'foot'); legs.push({ f, s, th, sh, ft, L1: f > 0 ? 0.85 : 0.95, L2: 0.9, hip: V(s * 0.66, -0.12, f > 0 ? 1.05 : -1.35), home: V(s * 0.86, 0, f > 0 ? 1.35 : -1.3), pos: V(s * 0.86, 0, f > 0 ? 1.35 : -1.3) }); }
  const wings = [-1, 1].map(s => { const w = membraneWing(torso, s, { span: 4.3, color: K.wing, vein: K.vein, bone: K.back, glow: null, boneMat: mat, fingers: [[0.78, 0.16], [0.74, -0.16], [0.58, -0.42], [0.36, -0.58], [0.12, -0.6]] }); w.root.position.set(s * 0.5, 0.72, 0.95); return w; });
  const throat = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: K.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); throat.position.set(0, -0.06, 0.55); throat.scale.setScalar(0.9); head.add(throat);
  g.traverse(m => { if (m.isMesh && m.frustumCulled) m.frustumCulled = !!o.lo; });

  const S = { pose: 'stand', neck: POSE.stand.neck.slice(), head: 0.28, wing: 0, y: POSE.stand.y, tilt: 0, jaw: 0, jawTo: 0, flap: 0, look: null, lookY: 0, lookX: 0, roll: 0, shake: 0, breathe: 0, walk: 0, gait: 0, ph: 0, rate: 1, beat: 0 };
  const a = V(), b = V(), d = V(), m3 = V(), pole = V(), UP = V(0, -1, 0), Q = new THREE.Quaternion();
  function bone(grpo, from, to) { grpo.position.copy(from); d.subVectors(to, from).normalize(); Q.setFromUnitVectors(UP, d); grpo.quaternion.copy(Q); }
  const w = {
    g, kind, size, S, head, jaw, neck, tails, legs, wings, torso, eyes, glow: K.glow,
    pose(p, rate = 1) { S.pose = p; S.rate = rate; }, open(k) { S.jawTo = k; }, lookAt(v) { S.look = v; }, struggle(k = 1) { S.shake = Math.max(S.shake, k); }, flash(k = 1) { S.breathe = k; },
    // stand on sloping ground: f(x, z) gives the height of the ground in the world
    settle(f) { const sn = Math.sin(g.rotation.y), cs = Math.cos(g.rotation.y), hs = legs.map(l => f(g.position.x + (l.home.x * cs + l.home.z * sn) * size, g.position.z + (l.home.z * cs - l.home.x * sn) * size)), m = hs.reduce((q, v) => q + v, 0) / 4; g.position.y = m; legs.forEach((l, i) => { l.home.y = (hs[i] - m) / size; l.pos.y = l.home.y + 0.2; }); },
    // points on the body, in the world
    spot(name, out = V()) { const T = { head: [head, 0, 0, 0.5], mouth: [head, 0, -0.06, 1.05], neck: [neck[2], 0, 0, 0.2], tail: [tails[3], 0, 0, 0], tailtip: [tails[5], 0, 0, 0], back: [torso, 0, 0.9, -0.5], chest: [torso, 0, 0, 1.2], wl: [wings[0].root, 0, 0, 0], wr: [wings[1].root, 0, 0, 0] }[name]; if (T) { out.set(T[1], T[2], T[3]); return T[0].localToWorld(out); } const l = legs[name]; return l.sh.localToWorld(out.set(0, -0.72, 0)); },
    tick(dt, t) {
      const p = typeof S.pose === 'string' ? POSE[S.pose] : S.pose, k = Math.min(1, dt * 2.6 * S.rate), fly = S.pose === 'fly'; bl(dt); S.shake = Math.max(0, S.shake - dt * 0.8); S.gait += ((S.walk > 0.2 ? 1 : 0) - S.gait) * Math.min(1, dt * 5); S.step = (S.step || 0) + dt * (2 + S.walk * 0.9); S.ph += dt * (1 + S.shake * 2);
      const jig = S.shake * Math.sin(t * 17) * 0.06, br = Math.sin(t * 1.5);
      S.y += (p.y - S.y) * k; S.tilt += (p.tilt - S.tilt) * k; S.wing += (p.wing + S.shake * 0.35 - S.wing) * k; S.head += (p.head - S.head) * k; S.jaw += (S.jawTo + S.shake * 0.2 - S.jaw) * Math.min(1, dt * 7);
      // look at something: turn the neck a little at a time, never all in one place
      let ty = 0, tx = 0; if (S.look && !fly) { torso.worldToLocal(a.copy(S.look)); a.sub(m3.set(0, 1.2, 1.8)); ty = THREE.MathUtils.clamp(Math.atan2(a.x, a.z), -1.5, 1.5); } S.lookY += (ty - S.lookY) * Math.min(1, dt * 2.2); S.lookX += (tx - S.lookX) * k;
      const beat = fly ? Math.sin(t * 3.1 * (S.beatRate || 1)) : 0; torso.position.set(jig * 0.5, S.y + br * 0.02 - beat * 0.16, 0); torso.rotation.set(S.tilt, 0, jig + S.roll); torso.scale.set(1 + br * 0.008, 1 + br * 0.008, 1);
      neck.forEach((n, i) => { S.neck[i] += (p.neck[i] - S.neck[i]) * k; n.rotation.set(S.neck[i] + Math.sin(t * 0.9 - i * 0.6) * 0.025 - (i ? 0 : S.tilt * 0.6), S.lookY * 0.2 + Math.sin(t * 0.55 - i * 0.5) * 0.03 + Math.sin(t * 13 + i) * S.shake * 0.05, 0); });
      head.rotation.set(S.head + Math.sin(t * 0.9 - 3) * 0.03 - S.tilt * 0.4, S.lookY * 0.15 + Math.sin(t * 11) * S.shake * 0.09, Math.sin(t * 9) * S.shake * 0.1); jaw.rotation.x = 0.03 + S.jaw * 0.62;
      throat.material.opacity = S.breathe * (0.8 + Math.sin(t * 30) * 0.15); S.breathe = Math.max(0, S.breathe - dt * 0.7);
      tails.forEach((n, i) => { n.rotation.set((i === 0 ? (fly ? 0.02 : 0.3) : fly ? 0.01 : i < 3 ? 0.02 : -0.1) - (i ? 0 : S.tilt), Math.sin(t * (fly ? 1.7 : 0.8) - i * 0.55) * (0.08 + i * 0.025) + Math.sin(t * 8 - i) * S.shake * 0.12, 0); });
      wings.forEach((wg, i) => wg.pose(Math.min(1, S.wing), fly ? beat * 0.62 + 0.1 : 0.32 + S.wing * 0.35 + Math.sin(t * 1.2 + i) * 0.02 + S.shake * Math.sin(t * 9) * 0.25 + (S.pose === 'rear' ? Math.sin(t * 4.2) * 0.22 : 0)));
      torso.updateMatrix();
      for (const l of legs) { a.copy(l.hip).applyMatrix4(torso.matrix); const lift = S.pose === 'rear' && l.f > 0;
        if (fly) b.set(l.s * 0.5, l.f > 0 ? -1.0 : -0.75, l.f > 0 ? 0.55 : -2.35).applyMatrix4(torso.matrix); else if (lift) b.set(l.s * 0.62, -1.15 + Math.sin(t * 5 + l.s) * 0.1, 1.75).applyMatrix4(torso.matrix); else { b.copy(l.home); b.y += 0.2; if (S.gait > 0.02) { const q = S.step + ((l.f > 0) === (l.s > 0) ? 0 : Math.PI); b.z += Math.sin(q) * 0.55 * S.gait; b.y += Math.max(0, Math.cos(q)) * 0.4 * S.gait; } }
        l.pos.lerp(b, Math.min(1, dt * (fly || lift ? 4 : 14))); b.copy(l.pos);
        d.subVectors(b, a); let D = d.length(); const mx = (l.L1 + l.L2) * 0.995; if (D > mx) { b.copy(a).addScaledVector(d, mx / D); D = mx; } d.normalize(); const x = (l.L1 * l.L1 - l.L2 * l.L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l.L1 * l.L1 - x * x));
        pole.set(l.s * 0.35, 0.1, l.f > 0 ? -1 : 1); pole.addScaledVector(d, -pole.dot(d)).normalize(); m3.copy(a).addScaledVector(d, x).addScaledVector(pole, h);
        bone(l.th, a, m3); bone(l.sh, m3, b); l.ft.position.set(b.x, b.y - 0.2, b.z); l.ft.rotation.set(fly || lift ? 0.7 : 0, l.s * 0.14, 0); }
    },
    dispose() { g.removeFromParent(); mat.dispose(); throat.material.dispose(); wings.forEach(x => x.root.traverse(m => { if (m.isMesh) { m.geometry.attributes.color || m.geometry.dispose(); if (m.material !== mat) m.material.dispose(); } })); },
  };
  w.tick(0.016, 1); return w;
}
