// Spell Town itself: land, water, streets, houses and shops, landmarks, the night sky, and everything that glows.
import * as THREE from 'three';
import * as K from './build.js';
import * as TX from './tex.js';
import { STREETS, SQUARE_R, CANAL, CANAL_STEPS, BRIDGES, LAKE, HILLS, ISLANDS, DISTRICTS, LOTS, LANDMARKS, COACH } from './places.js';

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TOWN_FLOOR_R = 134, WALL_R = 131;
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(x0, z0), b = hash(x0 + 1, z0), c = hash(x0, z0 + 1), d = hash(x0 + 1, z0 + 1); return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz; }
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, z * 4.3) * 0.17;

// ------------------------------------------------------------------ the shape of the land
function inHarbor(x, z) { return x > -100 && x < 120 && z > CANAL.z1 - 1 && z < 102; }
export function lakeE(x, z) { return ((x - LAKE.cx) / LAKE.rx) ** 2 + ((z - LAKE.cz) / LAKE.rz) ** 2; }
export function terrainH(x, z) {
  const r = Math.hypot(x, z);
  const town = Math.max(1 - ss(TOWN_FLOOR_R - 6, TOWN_FLOOR_R + 30, r), inHarbor(x, z) ? 1 : 0);
  let h = (fbm(x * 0.012 + 3, z * 0.012 - 7) - 0.45) * 9;
  for (const H of HILLS) { const d = Math.hypot(x - H.x, z - H.z) / H.r; if (d < 1) h += H.h * (Math.cos(d * Math.PI) * 0.5 + 0.5); }
  h += ss(330, 440, r) * (55 + fbm(x * 0.02, z * 0.02) * 50);
  h *= 1 - town;
  const e = lakeE(x, z); if (e < 1.35) h = h + (Math.min(-0.2, -4.5 * ss(1.0, 0.55, e) - 0.25) - h) * ss(1.35, 1.0, e);
  if (z > CANAL.z0 && z < CANAL.z1 && x > CANAL.x0 && x < CANAL.x1) h = CANAL.bed;
  return h;
}
// what you stand on: the land, a bridge deck, or an island in the sky
export function groundAt(x, z, y = 0) {
  let h = terrainH(x, z);
  if (z > CANAL.z0 - 0.5 && z < CANAL.z1 + 0.5) for (const b of BRIDGES) if (Math.abs(x - b.x) < b.w / 2) { const t = (z - (CANAL.z0 + CANAL.z1) / 2) / ((CANAL.z1 - CANAL.z0) / 2 + 0.5); h = Math.max(h, 0.9 * (1 - t * t)); }
  for (const I of ISLANDS) { const d = Math.hypot(x - I.x, z - I.z); if (d < I.r && y > I.y - 3) h = Math.max(h, I.y + 0.4 * (1 - d / I.r)); }
  if (x > -3 && x < 3 && z > 96 && z < 128) h = Math.max(h, 0.35);   // the pier
  if (Math.hypot(x - 92, z - 196) < 10.5) h = Math.max(h, 0.5);      // the lighthouse rock
  h = Math.max(h, K.stepAt(x, z));                                     // door steps, the Town Hall portico
  return h;
}
export function waterAt(x, z) {
  if (z > CANAL.z0 && z < CANAL.z1 && x > CANAL.x0 && x < CANAL.x1) return CANAL.water;
  if (lakeE(x, z) < 1.0) return LAKE.water;
  return null;
}
// pick the district name for a spot
export function districtAt(x, z, y = 0) {
  for (const I of ISLANDS) if (Math.hypot(x - I.x, z - I.z) < I.r + 10 && y > I.y - 12) return I.name;
  let best = null, bd = 1e9;
  for (const D of DISTRICTS) {
    if (D.box) { const [x0, z0, x1, z1] = D.box; if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return D.name; continue; }
    const d = Math.hypot(x - D.x, z - D.z); if (d < D.r && d < bd) { bd = d; best = D.name; }
  }
  return best || (Math.hypot(x, z) < 130 ? 'Spell Town' : 'The Wildlands');
}

// ------------------------------------------------------------------ build
export async function buildWorld(E, progress = () => {}) {
  const { scene, renderer } = E;
  const W = { blockers: [], circles: [], doors: [], lanterns: [], smoke: [], signs: [], tickers: [], places: {}, labels: [], coach: COACH, fountainPos: new THREE.Vector3() };
  const root = new THREE.Group(); scene.add(root); W.root = root;
  const tick = f => W.tickers.push(f);
  const B = new K.Buckets();

  // ---------------- materials
  const pl = K.plaster(), sl = K.slate(), cb = K.cobbles(), wd = TX.wood({ color: '#8a6a50', planks: 3 }), st = TX.stone({ color: '#a8a0a8', rows: 6 });
  const MAT = {
    wall: new THREE.MeshStandardMaterial({ map: pl.map, normalMap: pl.normalMap, roughness: 0.92, vertexColors: true }),
    roof: new THREE.MeshStandardMaterial({ map: sl.map, normalMap: sl.normalMap, roughness: 0.7, metalness: 0.05, vertexColors: true, side: THREE.DoubleSide }),
    timber: new THREE.MeshStandardMaterial({ map: wd.map, normalMap: wd.normalMap, roughness: 0.8, vertexColors: true }),
    door: new THREE.MeshStandardMaterial({ map: wd.map, normalMap: wd.normalMap, roughness: 0.6, vertexColors: true }),
    stone: new THREE.MeshStandardMaterial({ map: st.map, normalMap: st.normalMap, roughnessMap: st.roughnessMap, roughness: 0.95, vertexColors: true }),
    metal: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.4, metalness: 0.7 }),
    gold: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.3, metalness: 1.0 }),
    win: new THREE.MeshBasicMaterial({ map: K.windowTex(), vertexColors: true }),
    show: new THREE.MeshBasicMaterial({ map: K.showTex(), color: new THREE.Color(1.25, 1.15, 1.0) }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.2, 2.0, 1.8) }),
    awn: new THREE.MeshStandardMaterial({ map: K.stripeTex(), vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }),
    road: new THREE.MeshStandardMaterial({ map: cb.map, normalMap: cb.normalMap, roughness: 0.75, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }),
    plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  };
  MAT.win.color.setRGB(1.5, 1.4, 1.3);
  W.MAT = MAT;
  progress(0.1, 'Laying the cobbles...');

  // ---------------- terrain
  {
    const S = 900, N = 300, geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = terrainH(x, z); p.setY(i, h);
      const n = fbm(x * 0.05, z * 0.05), e = lakeE(x, z), r = Math.hypot(x, z);
      if (e < 1.08 && e > 0.7) c.set('#6a6070').lerp(new THREE.Color('#8a7a68'), n);                     // shore
      else if (h > 40) c.set('#5a5a74').lerp(new THREE.Color('#8a8aa8'), ss(60, 90, h));                 // the far mountains
      else c.set('#2f5a3e').lerp(new THREE.Color('#4a7a3a'), n).lerp(new THREE.Color('#3a4a6a'), ss(0.5, 1, fbm(x * 0.01, z * 0.01)) * 0.5);
      if (x < -120 && x > -320 && Math.abs(z) < 140) c.lerp(new THREE.Color('#24403a'), 0.5);             // Moonwood floor
      if (r < TOWN_FLOOR_R) c.multiplyScalar(0.7);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const gt = K.grassTex(); gt.repeat.set(140, 140);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: gt, vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })); m.receiveShadow = true; root.add(m); W.terrain = m;
  }
  // the town floor: cobbles everywhere inside the walls (two pieces: north of the canal, and the harbor)
  {
    const shp = new THREE.Shape(); let first = true;
    for (let k = 0; k <= 128; k++) { const a = k / 128 * Math.PI * 2, x = Math.cos(a) * TOWN_FLOOR_R, z = Math.min(CANAL.z0, Math.sin(a) * TOWN_FLOOR_R); first ? shp.moveTo(x, -z) : shp.lineTo(x, -z); first = false; }
    const g1 = new THREE.ShapeGeometry(shp, 1); g1.rotateX(-Math.PI / 2);
    const g2 = new THREE.PlaneGeometry(216, CANAL.z1 > 0 ? 102 - CANAL.z1 : 30); g2.rotateX(-Math.PI / 2); g2.translate(10, 0, (CANAL.z1 + 102) / 2);
    const tex = cb.map.clone(); tex.repeat.set(0.16, 0.16); const nm = cb.normalMap.clone(); nm.repeat.set(0.16, 0.16);
    for (const g of [g1, g2]) { const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, normalMap: nm, roughness: 0.82, color: '#8a8494' })); m.position.y = 0.02; m.receiveShadow = true; root.add(m); }
  }
  // streets: darker, smoother cobbles with stone curbs
  for (const k in STREETS) { const S2 = STREETS[k], ax = S2.a[0], az = S2.a[1], bx = S2.b[0], bz = S2.b[1], len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az);
    const m = K.at(null, (ax + bx) / 2, 0.035, (az + bz) / 2, ry); const g = new THREE.PlaneGeometry(S2.w, len); g.rotateX(-Math.PI / 2);
    B.add('road', g, m, '#8a8090', { uvScale: 0.11 }); }
  // the square: a mosaic compass of the alphabet
  {
    const c = K.canvas(1024), x = c.getContext('2d'), cx = 512;
    x.fillStyle = '#4a4458'; x.fillRect(0, 0, 1024, 1024);
    const ring = (r0, r1, n, a, b) => { for (let k = 0; k < n; k++) { x.fillStyle = k % 2 ? a : b; x.beginPath(); x.arc(cx, cx, r1, k / n * 6.2832, (k + 1) / n * 6.2832); x.arc(cx, cx, r0, (k + 1) / n * 6.2832, k / n * 6.2832, true); x.fill(); } };
    ring(480, 510, 96, '#6a6278', '#5a5268'); ring(400, 470, 26, '#3a3a6a', '#4a3a6a'); ring(190, 230, 52, '#8a7a5a', '#6a5a48');
    x.fillStyle = '#e8c46a'; x.font = '700 44px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.2832 - Math.PI / 2; x.save(); x.translate(cx + Math.cos(a) * 435, cx + Math.sin(a) * 435); x.rotate(a + Math.PI / 2); x.fillText(String.fromCharCode(65 + k), 0, 0); x.restore(); }
    x.strokeStyle = '#e8c46a'; x.lineWidth = 6; for (const r of [180, 240, 395, 475]) { x.beginPath(); x.arc(cx, cx, r, 0, 7); x.stroke(); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832, L = k % 2 ? 300 : 390; x.fillStyle = k % 2 ? '#8a9ac8' : '#e8c46a'; x.beginPath(); x.moveTo(cx + Math.cos(a) * L, cx + Math.sin(a) * L); x.lineTo(cx + Math.cos(a + 0.12) * 120, cx + Math.sin(a + 0.12) * 120); x.lineTo(cx, cx); x.lineTo(cx + Math.cos(a - 0.12) * 120, cx + Math.sin(a - 0.12) * 120); x.fill(); }
    const t = K.texOf(c); const m = new THREE.Mesh(new THREE.CircleGeometry(SQUARE_R, 96), new THREE.MeshStandardMaterial({ map: t, normalMap: cb.normalMap, roughness: 0.6, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.receiveShadow = true; root.add(m);
  }
  progress(0.2, 'Filling the canal...');

  // ---------------- water: the canal and Lake Lumen
  const wn = (() => { const S = 256, h = new Float32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) h[j * S + i] = Math.sin(i / S * 6.2832 * 3 + Math.sin(j / S * 6.2832 * 2) * 2) * 0.3 + Math.sin(j / S * 6.2832 * 5 + i / S * 6.2832) * 0.2 + fbm(i / 16, j / 16) * 0.5; return K.normalMapFrom(h, S, 2.2); })();
  wn.repeat.set(12, 12);
  const waterMat = new THREE.MeshStandardMaterial({ color: '#0b1838', roughness: 0.06, metalness: 0.2, normalMap: wn, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.3, transparent: true, opacity: 0.94 });
  W.waterMat = waterMat;
  { const g = new THREE.PlaneGeometry(CANAL.x1 - CANAL.x0, CANAL.z1 - CANAL.z0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, waterMat); m.position.set(0, CANAL.water, (CANAL.z0 + CANAL.z1) / 2); m.receiveShadow = true; root.add(m); }
  { const g = new THREE.CircleGeometry(1, 96); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, waterMat); m.scale.set(LAKE.rx * 1.02, 1, LAKE.rz * 1.02); m.position.set(LAKE.cx, LAKE.water, LAKE.cz); root.add(m); }
  tick((dt, t) => { wn.offset.set(t * 0.012, t * 0.007); });
  // canal walls and railings
  W.canalSteps = CANAL_STEPS.map(([x, s]) => ({ x, z: s > 0 ? CANAL.z0 - 1.1 : CANAL.z1 + 1.1, yaw: s > 0 ? 0 : Math.PI }));
  for (const zEdge of [CANAL.z0, CANAL.z1]) {
    const side = zEdge === CANAL.z0 ? 1 : -1, here = CANAL_STEPS.filter(c => c[1] === side).map(c => c[0]).sort((a, b) => a - b), SW = 3.2;
    // the wall, with a gap wherever steps go down to the water
    let w0 = CANAL.x0; for (const x of [...here, null]) { const w1 = x === null ? CANAL.x1 : x - SW / 2; K.box(B, 'stone', null, (w0 + w1) / 2, -1.0, zEdge, w1 - w0, 2.9, 0.8, '#7a7288'); if (x !== null) w0 = x + SW / 2; }
    for (const sx of here) {
      K.box(B, 'stone', null, sx, -1.27, zEdge - side * 0.1, SW, 2.6, 0.6, '#b0a8bc'); K.addStep(K.at(null, 0, 0, 0), sx, zEdge - side * 0.1, SW, 0.6, 0.03);
      for (let k = 0; k < 4; k++) { const top = -0.36 - k * 0.36, z = zEdge + side * (0.45 + k * 0.55); K.box(B, 'stone', null, sx, (top - 2.6) / 2, z, SW, top + 2.6, 0.56, k % 2 ? '#a8a0b4' : '#b8b0c4'); K.addStep(K.at(null, 0, 0, 0), sx, z, SW, 0.56, top); }
      for (const s of [-1, 1]) { const px = sx + s * (SW / 2 + 0.15), pz = zEdge - side * 0.3; K.box(B, 'stone', null, px, 0.7, pz, 0.34, 1.4, 0.34, '#9a92a6'); B.add('glow', new THREE.SphereGeometry(0.19, 10, 8), K.at(null, px, 1.6, pz), '#8fdcff'); }
    }
    for (let x = CANAL.x0 + 2; x < CANAL.x1; x += 2.4) { if (BRIDGES.some(b => Math.abs(x - b.x) < b.w / 2 + 0.5) || here.some(c => Math.abs(x - c) < SW / 2 + 0.2)) continue; K.box(B, 'metal', null, x, 0.55, zEdge + (zEdge === CANAL.z0 ? -0.3 : 0.3), 0.06, 1.0, 0.06, '#2a2430'); }
    const rails = railBlocks(zEdge - side * 0.3, here.map(x => [x - SW / 2, x + SW / 2])); W.blockers.push(...rails);
    for (const r of rails) K.box(B, 'metal', null, r.x, 1.05, r.z, r.hw * 2, 0.06, 0.06, '#2a2430');
  }
  function railBlocks(z, gaps) { const out = []; let x0 = CANAL.x0; const ends = BRIDGES.map(b => [b.x - b.w / 2 - 0.4, b.x + b.w / 2 + 0.4]).concat(gaps).sort((a, b) => a[0] - b[0]);
    for (const [a, b] of ends) { out.push({ x: (x0 + a) / 2, z, hw: (a - x0) / 2, hd: 0.15, c: 1, s: 0, h: 1.1 }); x0 = b; } out.push({ x: (x0 + CANAL.x1) / 2, z, hw: (CANAL.x1 - x0) / 2, hd: 0.15, c: 1, s: 0, h: 1.1 }); return out; }
  // bridges: a stone arch with a parapet
  for (const b of BRIDGES) {
    const len = CANAL.z1 - CANAL.z0 + 3, cz = (CANAL.z0 + CANAL.z1) / 2;
    const deck = new THREE.CylinderGeometry(len * 1.4, len * 1.4, b.w, 48, 1, false, Math.PI - 0.55, 1.1); deck.rotateZ(Math.PI / 2);
    B.add('stone', deck, K.at(null, b.x, 0.9 - len * 1.4, cz, 0), '#8a8296');
    for (const s of [-1, 1]) { const p = new THREE.CylinderGeometry(len * 1.4 + 0.9, len * 1.4 + 0.9, 0.45, 48, 1, false, Math.PI - 0.55, 1.1); p.rotateZ(Math.PI / 2);
      B.add('stone', p, K.at(null, b.x + s * (b.w / 2 - 0.22), 0.9 - len * 1.4, cz), '#9a92a6');
      W.blockers.push({ x: b.x + s * (b.w / 2 - 0.1), z: cz, hw: 0.25, hd: len / 2, c: 1, s: 0, h: 2 }); }
    const arch = new THREE.TorusGeometry(5.2, 0.9, 8, 24, Math.PI); B.add('stone', arch, K.at(null, b.x, -2.4, cz, Math.PI / 2), '#7a7286');
    for (const s of [-1, 1]) for (const e of [-1, 1]) { K.box(B, 'stone', null, b.x + s * (b.w / 2 - 0.2), 1.6, cz + e * (len / 2 - 0.3), 0.6, 1.4, 0.6, '#9a92a6'); W.lanterns.push(new THREE.Vector3(b.x + s * (b.w / 2 - 0.2), 2.6, cz + e * (len / 2 - 0.3))); }
  }
  // Gargoyle Bridge's gargoyles (they talk in a quest, so they get names)
  progress(0.3, 'Raising the houses...');

  // ---------------- lots: shops and workplaces first, then houses along every street front
  const occupied = [];   // rectangles for placement
  const overlaps = (x, z, hw, hd, c, s, pad = 0.4) => { // separating axis test vs everything placed so far
    for (const o of occupied) { if (Math.abs(o.x - x) > o.r + Math.hypot(hw, hd) + pad) continue; if (obbHit(o, { x, z, hw: hw + pad, hd: hd + pad, c, s })) return true; } return false; };
  const streetRects = Object.values(STREETS).map(S2 => { const dx = S2.b[0] - S2.a[0], dz = S2.b[1] - S2.a[1], len = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    return { x: (S2.a[0] + S2.b[0]) / 2, z: (S2.a[1] + S2.b[1]) / 2, hw: S2.w / 2 + 1.2, hd: len / 2, c: Math.cos(a), s: Math.sin(a), r: len / 2 + S2.w }; });
  occupied.push(...streetRects);
  occupied.push({ x: 0, z: 0, hw: SQUARE_R, hd: SQUARE_R, c: 1, s: 0, r: SQUARE_R * 1.5 });
  occupied.push({ x: 0, z: (CANAL.z0 + CANAL.z1) / 2, hw: 160, hd: (CANAL.z1 - CANAL.z0) / 2 + 2, c: 1, s: 0, r: 170 });
  occupied.push({ x: -82, z: -92, hw: 15, hd: 15, c: 1, s: 0, r: 22 });    // the Duelling Green
  W.place = (id, o) => { W.places[id] = o; };

  const PALETTE = ['#e8d8c0', '#d8c8e8', '#c8dcd8', '#e8c8c0', '#e0e0c8', '#c8c8e0', '#d8b8b8', '#b8d0c0', '#e8d0a8', '#c0c8d8'];
  const ROOFS = ['#5a5a7a', '#6a3a4a', '#3a4a5a', '#4a3a5a', '#7a4a3a', '#3a5a4a', '#5a4a6a', '#4a4a4a'];
  function frontage(S2, side, at, d) { const dx = S2.b[0] - S2.a[0], dz = S2.b[1] - S2.a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, nx = -uz * side, nz = ux * side;
    const off = S2.w / 2 + 1.6 + d / 2; return { x: S2.a[0] + ux * at + nx * off, z: S2.a[1] + uz * at + nz * off, ry: Math.atan2(-nx, -nz) }; }
  const signsToMake = [];
  function placeBuilding(o, x, z, ry, extra = {}) {
    const base = K.at(null, x, 0, z, ry), info = K.house(B, base, Object.assign({}, o, extra));
    const c = Math.cos(ry), s = Math.sin(ry);
    W.blockers.push({ x, z, hw: o.w / 2 + 0.2, hd: o.d / 2 + 0.3, c, s, h: info.height });
    (W.foot = W.foot || []).push({ x, z, hw: o.w / 2, hd: o.d / 2, c, s, roof: o.roof, col: o.col, shop: !!extra.shop, id: o.id });
    occupied.push({ x, z, hw: o.w / 2, hd: o.d / 2, c, s, r: Math.hypot(o.w, o.d) / 2 });
    W.lanterns.push(...info.lanterns); W.smoke.push(...info.smoke); (W.boxes = W.boxes || []).push(...info.boxes);
    return info;
  }
  let seed = 11;
  for (const L of LOTS) { if (L.fill) continue;
    const S2 = STREETS[L.st], f = frontage(S2, L.side, L.at, L.d);
    if (L.kind === 'cottage') { const c = Math.cos(f.ry), s = Math.sin(f.ry);   // built later by giving.js; keep its ground clear
      occupied.push({ x: f.x, z: f.z, hw: L.w / 2 + 1.5, hd: L.d / 2, c, s, r: Math.hypot(L.w, L.d) / 2 + 1.5 }); W.blockers.push({ x: f.x, z: f.z, hw: L.w / 2 + 0.2, hd: L.d / 2 + 0.2, c, s, h: 7 });
      W.cottage = { x: f.x, z: f.z, ry: f.ry, w: L.w, d: L.d }; W.place(L.id, { name: L.name, x: f.x + Math.sin(f.ry) * (L.d / 2 + 1), z: f.z + Math.cos(f.ry) * (L.d / 2 + 1), icon: L.icon, kind: 'place' }); continue; }
    const info = placeBuilding(L, f.x, f.z, f.ry, { seed: seed++, shop: L.kind !== 'home' && L.kind !== 'place' ? { awn: L.roof } : null, turret: L.big || undefined });
    W.doors.push({ id: L.id, kind: L.kind, name: L.name, icon: L.icon, x: info.door.x, z: info.door.z, ry: f.ry });
    if (info.sign) signsToMake.push({ L, pos: info.sign, ry: f.ry });
    W.place(L.id, { name: L.name, x: info.door.x, z: info.door.z, icon: L.icon, kind: L.kind });
  }
  // houses everywhere else along the street fronts
  const R = K.rnd(77);
  for (const k in STREETS) { if (k === 'pier') continue; const S2 = STREETS[k], len = Math.hypot(S2.b[0] - S2.a[0], S2.b[1] - S2.a[1]);
    for (const side of [-1, 1]) { let at = 2;
      while (at < len - 3) {
        const w = 7 + R() * 4, d = 8 + R() * 3, f = frontage(S2, side, at + w / 2, d), c = Math.cos(f.ry), s = Math.sin(f.ry);
        const r = Math.hypot(f.x, f.z);
        if (r > WALL_R - 8 && !inHarbor(f.x, f.z)) { at += 3; continue; }
        if (overlaps(f.x, f.z, w / 2, d / 2, c, s)) { at += 1.5; continue; }
        const o = { w, d, fl: 2 + ((R() * 2.6) | 0), col: PALETTE[(R() * PALETTE.length) | 0], roof: ROOFS[(R() * ROOFS.length) | 0] };
        const L = LOTS.find(l => l.fill && Math.hypot(l.fill[0] - f.x, l.fill[1] - f.z) < 1);      // a shop has moved into this house
        const info = placeBuilding(L ? Object.assign({}, o, { id: L.id, fl: L.fl, col: L.col, roof: L.roof }) : o, f.x, f.z, f.ry, { seed: seed++, shop: L ? { awn: L.roof } : undefined });
        if (L) { W.doors.push({ id: L.id, kind: L.kind, name: L.name, icon: L.icon, x: info.door.x, z: info.door.z, ry: f.ry }); if (info.sign) signsToMake.push({ L, pos: info.sign, ry: f.ry }); W.place(L.id, { name: L.name, x: info.door.x, z: info.door.z, icon: L.icon, kind: L.kind }); }
        if (R() < 0.12 && !L) W.doors.push({ id: 'house', kind: 'house', name: 'a house', x: info.door.x, z: info.door.z, ry: f.ry, seed });
        at += w + 0.3 + (R() < 0.15 ? 3 : 0);
      } } }
  progress(0.45, 'Hanging the lanterns...');

  // ---------------- street lanterns
  const lanternAt = (x, z, ry = 0, h = 4.2) => {
    const m = K.at(null, x, 0, z, ry);
    B.add('metal', new THREE.CylinderGeometry(0.22, 0.3, 0.5, 8), m.clone().multiply(K.at(null, 0, 0.25, 0)), '#1e1a24');
    B.add('metal', new THREE.CylinderGeometry(0.06, 0.09, h, 6), m.clone().multiply(K.at(null, 0, h / 2, 0)), '#1e1a24');
    B.add('metal', new THREE.TorusGeometry(0.35, 0.03, 4, 10, Math.PI), m.clone().multiply(K.at(null, 0.35, h - 0.1, 0)), '#1e1a24');
    B.add('metal', new THREE.ConeGeometry(0.32, 0.35, 4), m.clone().multiply(K.at(null, 0.7, h + 0.05, 0, Math.PI / 4)), '#1e1a24');
    B.add('glow', new THREE.CylinderGeometry(0.2, 0.15, 0.45, 4), m.clone().multiply(K.at(null, 0.7, h - 0.35, 0, Math.PI / 4)), '#ffc870');
    W.circles.push({ x, z, r: 0.25 });
    W.lanterns.push(new THREE.Vector3(0.7, h - 0.35, 0).applyMatrix4(m));
  };
  for (const k in STREETS) { const S2 = STREETS[k], dx = S2.b[0] - S2.a[0], dz = S2.b[1] - S2.a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    let n = 0; for (let at = 6; at < len - 2; at += 15) { n++; const side = n % 2 ? 1 : -1, x = S2.a[0] + ux * at + -uz * side * (S2.w / 2 + 0.7), z = S2.a[1] + uz * at + ux * side * (S2.w / 2 + 0.7);
      if (Math.hypot(x, z) < SQUARE_R + 2 || (z > CANAL.z0 - 1 && z < CANAL.z1 + 1)) continue;
      if (W.doors.some(d => Math.hypot(d.x - x, d.z - z) < 3)) continue;
      lanternAt(x, z, Math.atan2(ux * side, uz * side)); } }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.2; if (k % 4 === 3) continue; lanternAt(Math.cos(a) * (SQUARE_R - 1.5), Math.sin(a) * (SQUARE_R - 1.5), -a + Math.PI); }

  // ---------------- landmarks
  progress(0.55, 'Winding the Lantern Clock...');
  W.clock = clockTower(B, root, LANDMARKS.clock, tick, W);
  townHall(B, W, LANDMARKS.hall);
  W.fountain = fountain(B, root, tick, W);
  townWall(B, W);
  observatory(B, root, W, tick);
  aerie(B, W);
  stables(B, W);
  lighthouse(B, root, tick, W);
  duellingGreen(B, root, W);
  coachStops(B, W);
  pier(B, W);
  W.islands = islands(B, root, tick, W);
  progress(0.65, 'Growing the Moonwood...');
  const NAT = nature(root, W, tick, occupied);

  // build every bucket
  W.meshes = B.build(MAT, root);
  // shop signs (each its own texture)
  for (const s of signsToMake) {
    const t = K.signTex(s.L.name, s.L.icon, s.L.roof), m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.35 }));
    const g = new THREE.Group(); g.position.copy(s.pos); g.rotation.y = s.ry + Math.PI / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.3), new THREE.MeshStandardMaterial({ color: '#1e1a24', metalness: 0.7, roughness: 0.4 })); arm.position.set(0, 0.55, 0); arm.rotation.y = Math.PI / 2; g.add(arm);
    m.position.set(-0.1, 0, 0); g.add(m); root.add(g); const ph = Math.random() * 6;
    tick((dt, t) => { m.rotation.x = Math.sin(t * 1.3 + ph) * 0.05; });
  }
  progress(0.75, 'Painting the sky...');

  // ---------------- sky, stars, aurora, moons, mountains
  W.sky = sky(scene, root, tick);
  // an environment map from the sky, so water and metal reflect the aurora and the moons
  { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); const sk = W.sky.mesh.clone(); sk.material = W.sky.mesh.material.clone(); es.add(sk);
    const glowS = new THREE.Mesh(new THREE.SphereGeometry(40, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.2, 0.6) })); glowS.position.set(0, -60, 200); es.add(glowS);
    scene.environment = pm.fromScene(es, 0.02).texture; scene.environmentIntensity = 0.55; }

  // ---------------- glows: every lantern gets a halo, a pool of light on the ground, and maybe a real light
  lanternGlows(root, W, tick);
  skyLanterns(root, tick);
  W.motes = fireflies(root, tick);
  chimneySmoke(root, W, tick);
  progress(0.85, 'Waking the fireflies...');

  // ---------------- lights
  const hemi = new THREE.HemisphereLight('#7a6ac8', '#1a1830', 1.15); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#a8b8ff', 1.3); moon.position.set(-60, 120, -80); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); const sc = moon.shadow.camera; sc.left = sc.bottom = -45; sc.right = sc.top = 45; sc.near = 1; sc.far = 400; moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.04;
  scene.add(moon); scene.add(moon.target); W.moon = moon;
  const warm = new THREE.DirectionalLight('#ffb070', 0.25); warm.position.set(80, 30, 120); scene.add(warm);
  scene.fog = new THREE.FogExp2('#211a40', 0.0052); W.fog = scene.fog;
  const POOL = 8, pls = []; for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight('#ffb860', 0, 16, 1.6); scene.add(l); pls.push(l); }
  let reassign = 0; const near = [];
  W.update = (dt, t, P) => {
    W.tickers.forEach(f => f(dt, t, P));
    // shadow camera follows the player, snapped to texels so shadows don't shimmer
    const snap = 90 / 2048, px = Math.round(P.x / snap) * snap, pz = Math.round(P.z / snap) * snap;
    moon.position.set(px - 60, P.y + 120, pz - 80); moon.target.position.set(px, P.y, pz); moon.target.updateMatrixWorld();
    reassign -= dt;
    if (reassign < 0) { reassign = 0.3; near.length = 0;
      for (const L of W.lanterns) { const d = (L.x - P.x) ** 2 + (L.z - P.z) ** 2 + (L.y - P.y) ** 2 * 0.5; if (d < 2500) near.push([d, L]); }
      near.sort((a, b) => a[0] - b[0]);
      pls.forEach((l, i) => { const L = near[i]; if (L) { l.position.copy(L[1]); l.userData.want = 9 * Math.min(1, (2500 - L[0]) / 1200); } else l.userData.want = 0; }); }
    pls.forEach(l => { l.intensity += ((l.userData.want || 0) * (0.92 + Math.sin(t * 13 + l.id) * 0.05) - l.intensity) * Math.min(1, dt * 4); });
    const high = Math.max(0, P.y - 8); W.fog.density = 0.0052 - Math.min(0.0028, high * 0.00004);
  };
  // collisions
  W.grid = gridOf(W.blockers);
  // buildings that appear later (a barn raised by a quest) join the collision grid too
  const cellsOf = b => { const C = W.grid.C, r = Math.hypot(b.hw, b.hd) + 1, out = []; for (let i = Math.floor((b.x - r) / C); i <= Math.floor((b.x + r) / C); i++) for (let j = Math.floor((b.z - r) / C); j <= Math.floor((b.z + r) / C); j++) out.push(i + ',' + j); return out; };
  W.addBlocker = b => { W.blockers.push(b); for (const k of cellsOf(b)) { if (!W.grid.has(k)) W.grid.set(k, []); W.grid.get(k).push(b); } return b; };
  W.removeBlocker = b => { if (!b) return; W.blockers = W.blockers.filter(x => x !== b); for (const k of cellsOf(b)) { const l = W.grid.get(k); if (l) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } } };
  W.collide = (p, r = 0.35, y = 0) => collide(W, p, r, y);
  W.groundAt = groundAt; W.waterAt = waterAt; W.districtAt = districtAt;
  progress(0.95, 'Opening the shops...');
  return W;
}

// ------------------------------------------------------------------ collision helpers
function obbHit(a, b) { // separating axis between two oriented rects {x,z,hw,hd,c,s}
  const ax = [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]], dx = b.x - a.x, dz = b.z - a.z;
  for (const [ux, uz] of ax) {
    const pa = a.hw * Math.abs(a.c * ux - a.s * uz) + a.hd * Math.abs(a.s * ux + a.c * uz), pb = b.hw * Math.abs(b.c * ux - b.s * uz) + b.hd * Math.abs(b.s * ux + b.c * uz);
    if (Math.abs(dx * ux + dz * uz) > pa + pb) return false;
  }
  return true;
}
function gridOf(list) { const g = new Map(), C = 12; list.forEach(b => { const r = Math.hypot(b.hw, b.hd) + 1; for (let i = Math.floor((b.x - r) / C); i <= Math.floor((b.x + r) / C); i++) for (let j = Math.floor((b.z - r) / C); j <= Math.floor((b.z + r) / C); j++) { const k = i + ',' + j; if (!g.has(k)) g.set(k, []); g.get(k).push(b); } }); g.C = C; return g; }
function collide(W, p, r, y) {
  const C = W.grid.C, k = Math.floor(p.x / C) + ',' + Math.floor(p.z / C), list = W.grid.get(k) || [];
  for (const b of list) {
    if (y > b.h + 0.2) continue;
    // into the box's frame: local x along (c, -s)?? box axes: x' = (c, -s), z' = (s, c) for a box rotated by ry
    const dx = p.x - b.x, dz = p.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
    const cx = Math.max(-b.hw, Math.min(b.hw, lx)), cz = Math.max(-b.hd, Math.min(b.hd, lz));
    let ox = lx - cx, oz = lz - cz, d = Math.hypot(ox, oz);
    if (d >= r) continue;
    if (d < 1e-5) { // inside: push out the nearest face
      const px = b.hw - Math.abs(lx), pz = b.hd - Math.abs(lz);
      if (px < pz) { ox = Math.sign(lx) || 1; oz = 0; d = -px; } else { ox = 0; oz = Math.sign(lz) || 1; d = -pz; } const push = r - d; const wx = ox * push, wz = oz * push;
      p.x += wx * b.c + wz * b.s; p.z += -wx * b.s + wz * b.c; continue; }
    const push = (r - d) / d, wx = ox * push, wz = oz * push;
    p.x += wx * b.c + wz * b.s; p.z += -wx * b.s + wz * b.c;
  }
  for (const c of W.circles) { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > c.r + r || Math.abs(dz) > c.r + r) continue; if (c.h && y > c.h) continue; const d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-5) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
}

// ------------------------------------------------------------------ landmarks
function clockTower(B, root, L, tick, W) {
  const base = K.at(null, L.x, 0, L.z, Math.PI / 4), s = 7;
  K.box(B, 'stone', base, 0, 6, 0, s, 12, s, '#9a90a8');
  K.box(B, 'stone', base, 0, 12.3, 0, s + 0.8, 0.6, s + 0.8, '#7a7090');
  K.box(B, 'stone', base, 0, 18.5, 0, s - 0.6, 12, s - 0.6, '#a49ab2');
  for (const c of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(B, 'stone', base, c[0] * (s / 2 - 0.1), 15, c[1] * (s / 2 - 0.1), 0.9, 30, 0.9, '#8a8098');
  K.box(B, 'stone', base, 0, 24.8, 0, s + 0.6, 0.6, s + 0.6, '#7a7090');
  // belfry: four arches and a glowing bell
  for (const c of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(B, 'stone', base, c[0] * 2.6, 27.6, c[1] * 2.6, 1.0, 5, 1.0, '#a49ab2');
  B.add('gold', new THREE.CylinderGeometry(0.9, 1.5, 2.0, 16, 1, true), K.at(base, 0, 27.3, 0), '#e8c060');
  B.add('glow', new THREE.SphereGeometry(0.6, 12, 8), K.at(base, 0, 26.6, 0), '#ffd890');
  K.box(B, 'stone', base, 0, 30.3, 0, s + 0.8, 0.6, s + 0.8, '#7a7090');
  B.add('roof', new THREE.ConeGeometry(5.4, 14, 4), K.at(base, 0, 37.6, 0, Math.PI / 4), '#4a3a6a');
  B.add('gold', new THREE.CylinderGeometry(0.06, 0.06, 4, 6), K.at(base, 0, 45.5, 0), '#e8c060');
  B.add('glow', new THREE.SphereGeometry(0.55, 14, 10), K.at(base, 0, 47.6, 0), '#d8b0ff');
  // door
  K.box(B, 'door', base, 0, 1.8, s / 2 + 0.05, 2.0, 3.6, 0.2, '#3a2a4a');
  W.blockers.push({ x: L.x, z: L.z, hw: s / 2 + 0.6, hd: s / 2 + 0.6, c: Math.cos(Math.PI / 4), s: Math.sin(Math.PI / 4), h: 48 });
  W.lanterns.push(new THREE.Vector3(L.x, 26.6, L.z));
  // four clock faces, the hands showing the time where you are
  const face = K.canvas(512), x = face.getContext('2d');
  const g = x.createRadialGradient(256, 256, 20, 256, 256, 250); g.addColorStop(0, '#fff6dc'); g.addColorStop(0.8, '#f0d8a0'); g.addColorStop(1, '#c89850'); x.fillStyle = g; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
  x.strokeStyle = '#3a2a4a'; x.lineWidth = 12; x.stroke(); x.fillStyle = '#3a2a4a'; x.font = '700 50px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, k) => { const a = k / 12 * 6.2832 - Math.PI / 2; x.fillText(n, 256 + Math.cos(a) * 196, 256 + Math.sin(a) * 196); });
  x.font = 'italic 26px Georgia'; x.fillText('Spell Town', 256, 330);
  const ft = new THREE.CanvasTexture(face); ft.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.MeshBasicMaterial({ map: ft, color: new THREE.Color(1.35, 1.25, 1.1) }), hm = new THREE.MeshBasicMaterial({ color: '#2a1a3a' });
  const hands = [];
  for (let k = 0; k < 4; k++) {
    const grp = new THREE.Group(); grp.position.set(L.x, 20, L.z); grp.rotation.y = Math.PI / 4 + k * Math.PI / 2; root.add(grp);
    const f = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48), fm); f.position.z = (s - 0.6) / 2 + 0.06; grp.add(f);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.16, 8, 48), new THREE.MeshStandardMaterial({ color: '#e8c060', metalness: 1, roughness: 0.3 })); ring.position.z = f.position.z; grp.add(ring);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 0.05), hm); hh.geometry.translate(0, 0.6, 0); hh.position.z = f.position.z + 0.06; grp.add(hh);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.1, 0.05), hm); mh.geometry.translate(0, 0.95, 0); mh.position.z = f.position.z + 0.08; grp.add(mh);
    hands.push([hh, mh]);
  }
  tick(() => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60; hands.forEach(([hh, mh]) => { hh.rotation.z = -h / 12 * Math.PI * 2; mh.rotation.z = -m / 60 * Math.PI * 2; }); });
  W.place('clock', { name: 'The Lantern Clock', x: L.x + 5, z: L.z + 5, icon: '🕰' });
  return { top: new THREE.Vector3(L.x, 31, L.z) };
}

function townHall(B, W, L) {
  const ry = L.rot + Math.PI, base = K.at(null, L.x, 0, L.z, ry);
  const info = K.house(B, base, { w: 20, d: 12, fl: 3, col: '#e0d4c0', roof: '#3a4a6a', seed: 5, timber: false, ridge: true, door: '#4a2a1a' });
  // portico: columns, steps and a pediment
  for (let k = -2; k <= 2; k++) { B.add('stone', new THREE.CylinderGeometry(0.42, 0.5, 7.2, 16), K.at(base, k * 3, 3.6 + 0.6, 8.4), '#e8e0d4'); }
  K.box(B, 'stone', base, 0, 0.3, 8.9, 16, 0.6, 4.0, '#b8b0c0'); K.box(B, 'stone', base, 0, 0.15, 11.2, 16, 0.3, 1.2, '#a8a0b0'); K.addStep(base, 0, 8.9, 16, 4.0, 0.6); K.addStep(base, 0, 11.2, 16, 1.2, 0.3);
  K.box(B, 'stone', base, 0, 8.2, 8.4, 15.6, 0.7, 2.4, '#e0d8cc');
  const ped = K.gable(15.6, 2.6, 2.4, 0.2); B.add('stone', ped.ends, K.at(base, 0, 8.55, 8.4, Math.PI / 2), '#e8e0d4'); B.add('roof', ped.roof, K.at(base, 0, 8.55, 8.4, Math.PI / 2), '#3a4a6a', { keepUV: true });
  // a copper dome with a lantern on top
  B.add('metal', new THREE.SphereGeometry(4.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), K.at(base, 0, info.height - 1, -1), '#4a8a7a');
  B.add('stone', new THREE.CylinderGeometry(4.3, 4.3, 1.8, 24), K.at(base, 0, info.height - 1.8, -1), '#d8d0c4');
  B.add('glow', new THREE.CylinderGeometry(0.6, 0.6, 1.4, 8), K.at(base, 0, info.height + 3.6, -1), '#ffd890');
  B.add('metal', new THREE.ConeGeometry(0.9, 1.6, 8), K.at(base, 0, info.height + 5, -1), '#4a8a7a');
  W.blockers.push({ x: L.x, z: L.z, hw: 10.4, hd: 6.4, c: Math.cos(ry), s: Math.sin(ry), h: info.height + 5 });
  const door = new THREE.Vector3(0, 0, 11.6).applyMatrix4(base);
  W.doors.push({ id: 'hall', kind: 'hall', name: 'Town Hall', icon: '🏛', x: door.x, z: door.z });
  W.place('hall', { name: 'Town Hall', x: door.x, z: door.z, icon: '🏛' });
  W.lanterns.push(new THREE.Vector3(-4, 3, 10).applyMatrix4(base), new THREE.Vector3(4, 3, 10).applyMatrix4(base));
}

function fountain(B, root, tick, W) {
  B.add('stone', new THREE.LatheGeometry([new THREE.Vector2(6.0, 0), new THREE.Vector2(6.8, 0), new THREE.Vector2(6.8, 0.9), new THREE.Vector2(6.0, 0.9), new THREE.Vector2(6.0, 0)], 48), K.at(null, 0, 0, 0), '#9a92aa');
  B.add('stone', new THREE.TorusGeometry(6.5, 0.32, 8, 48), K.at(null, 0, 0.9, 0, 0, Math.PI / 2), '#b0a8c0');
  B.add('stone', new THREE.CylinderGeometry(1.0, 1.4, 2.4, 16), K.at(null, 0, 1.2, 0), '#a49cb4');
  B.add('stone', new THREE.CylinderGeometry(2.8, 1.2, 0.7, 24), K.at(null, 0, 2.6, 0), '#b0a8c0');
  B.add('stone', new THREE.CylinderGeometry(0.5, 0.7, 1.8, 12), K.at(null, 0, 3.6, 0), '#a49cb4');
  B.add('stone', new THREE.CylinderGeometry(1.4, 0.6, 0.45, 20), K.at(null, 0, 4.6, 0), '#b0a8c0');
  W.circles.push({ x: 0, z: 0, r: 6.8 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(6.2, 40), W.waterMat); water.rotation.x = -Math.PI / 2; water.position.y = 0.72; root.add(water);
  const w2 = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), W.waterMat); w2.rotation.x = -Math.PI / 2; w2.position.y = 2.9; root.add(w2);
  // the Lexicon Stone: a crystal that holds every word ever spelled in town
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), new THREE.MeshPhysicalMaterial({ color: '#b8a0ff', emissive: '#6a40e0', emissiveIntensity: 1.4, roughness: 0.05, metalness: 0.1, transmission: 0.3, thickness: 1, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1 }));
  crystal.scale.set(1, 1.7, 1); crystal.position.set(0, 8.2, 0); root.add(crystal);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowTex('rgba(255,255,255,1)', 'rgba(170,130,255,.5)'), color: '#c8a8ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(12, 12, 1); halo.position.copy(crystal.position); root.add(halo);
  const light = new THREE.PointLight('#a080ff', 40, 30, 1.6); light.position.set(0, 8, 0); root.add(light);
  // 26 letters in two rings around it
  const letters = [];
  for (let k = 0; k < 26; k++) { const t = K.labelTex(String.fromCharCode(65 + k), { size: 90, glow: '#c8a8ff', color: '#ffffff' });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: k % 2 ? '#ffe0a0' : '#d8c8ff' })); sp.scale.set(0.9, 0.9, 1); root.add(sp); letters.push(sp); }
  // spray: water arcs from the top bowl, falling into the pool (shader-driven points)
  const N = 700, geo = new THREE.BufferGeometry(), seeds = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { seeds[i * 3] = Math.random() * 6.2832; seeds[i * 3 + 1] = Math.random(); seeds[i * 3 + 2] = 0.7 + Math.random() * 0.6; }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 3));
  const spray = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uMap: { value: K.glowTex() } },
    vertexShader: `attribute vec3 seed; uniform float uT; varying float vA; void main(){ float t = fract(uT*0.55*seed.z + seed.y); float a = seed.x; float r = 0.6 + t*3.4*seed.z; vec3 p = vec3(cos(a)*r, 4.9 + t*3.0 - t*t*5.2, sin(a)*r); vA = (1.0-t)*0.9; vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = (14.0+t*10.0)/-mv.z*12.0; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ vec4 c = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(0.6,0.75,1.0)*c.a*vA, 1.0); }` }));
  spray.frustumCulled = false; root.add(spray);
  tick((dt, t) => { crystal.rotation.y = t * 0.4; crystal.position.y = 8.2 + Math.sin(t * 0.9) * 0.35; halo.position.y = crystal.position.y; halo.material.opacity = 0.75 + Math.sin(t * 2) * 0.15;
    letters.forEach((sp, k) => { const ring = k % 2, a = t * (ring ? 0.35 : -0.25) + k / 26 * Math.PI * 2 * 2; const r = ring ? 3.2 : 4.2; sp.position.set(Math.cos(a) * r, 8.2 + (ring ? 1.2 : -0.8) + Math.sin(t * 1.5 + k) * 0.25, Math.sin(a) * r); });
    spray.material.uniforms.uT.value = t; });
  W.place('fountain', { name: 'The Lexicon Fountain', x: 0, z: 8, icon: '⛲' });
  W.lanterns.push(new THREE.Vector3(0, 8, 0));
  return { crystal, light, halo };
}

function townWall(B, W) {
  const segs = 72;
  for (let k = 0; k < segs; k++) {
    const a0 = k / segs * Math.PI * 2, a1 = (k + 1) / segs * Math.PI * 2, am = (a0 + a1) / 2, x = Math.cos(am) * WALL_R, z = Math.sin(am) * WALL_R;
    if (z > 30) continue;                                                   // the south is open to the canal and the harbor
    if (Math.abs(x) < 8 || (Math.abs(z) < 8)) continue;                     // gates
    const len = WALL_R * (a1 - a0) + 0.2, ry = -am + Math.PI / 2;
    K.box(B, 'stone', null, x, 3, z, len, 6, 1.8, '#8a8298', ry);
    for (let c = -1; c <= 1; c += 2) K.box(B, 'stone', null, x + Math.cos(am) * 0 + Math.cos(ry) * c * len * 0.25, 6.5, z - Math.sin(ry) * c * len * 0.25, len * 0.3, 1, 1.9, '#9a92a8', ry);
    W.blockers.push({ x, z, hw: len / 2, hd: 0.9, c: Math.cos(ry), s: Math.sin(ry), h: 7 });
    if (k % 6 === 0) { B.add('stone', new THREE.CylinderGeometry(2.6, 2.9, 10, 12), K.at(null, x, 5, z), '#9a92a8'); B.add('roof', new THREE.ConeGeometry(3.3, 6, 12), K.at(null, x, 13, z), '#3a3a5a'); W.circles.push({ x, z, r: 2.9, h: 16 }); W.lanterns.push(new THREE.Vector3(x * 0.98, 8, z * 0.98)); }
  }
  // gate towers with banners at the three gates
  for (const [gx, gz] of [[0, -WALL_R], [WALL_R, 0], [-WALL_R, 0]]) { const ry = Math.atan2(gx, gz);
    for (const s of [-1, 1]) { const px = gx + Math.cos(ry) * s * 8, pz = gz - Math.sin(ry) * s * 8; B.add('stone', new THREE.CylinderGeometry(3, 3.4, 14, 14), K.at(null, px, 7, pz), '#a098b0'); B.add('roof', new THREE.ConeGeometry(3.8, 8, 14), K.at(null, px, 18, pz), '#4a2a5a'); W.circles.push({ x: px, z: pz, r: 3.4, h: 22 }); W.lanterns.push(new THREE.Vector3(px - Math.sin(ry) * 3.6, 6, pz - Math.cos(ry) * 3.6)); }
    K.box(B, 'stone', null, gx, 11.5, gz, 13, 3, 2.4, '#9a92a8', ry); }
}

function observatory(B, root, W, tick) {
  const L = LANDMARKS.observatory, y = groundAt(L.x, L.z), base = K.at(null, L.x, y, L.z);
  B.add('stone', new THREE.CylinderGeometry(8, 8.6, 8, 28), K.at(base, 0, 4, 0), '#a8a0b8');
  B.add('stone', new THREE.CylinderGeometry(8.6, 8.6, 0.6, 28), K.at(base, 0, 8.2, 0), '#8a8298');
  B.add('metal', new THREE.SphereGeometry(7.9, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), K.at(base, 0, 8.4, 0), '#6a9a9a');
  B.add('metal', new THREE.CylinderGeometry(0.9, 1.4, 12, 16), K.at(base, 0, 13, 2.5, 0, -0.75), '#c8a050');
  B.add('glow', new THREE.CircleGeometry(0.85, 16), K.at(base, 0, 17.4, 6.7, 0, -0.75 - Math.PI / 2), '#a0d0ff');
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; B.add('win', new THREE.PlaneGeometry(0.9, 1.8), K.at(base, Math.sin(a) * 8.65, 4.5, Math.cos(a) * 8.65, a), k % 3 ? '#ffc870' : '#a0c0ff', { keepUV: true }); }
  K.box(B, 'door', base, 0, 1.6, 8.4, 1.8, 3.2, 0.3, '#2a2a4a');
  W.circles.push({ x: L.x, z: L.z, r: 8.8, h: y + 17 });
  W.doors.push({ id: 'observatory', kind: 'job', name: 'The Observatory', icon: '🔭', x: L.x, z: L.z + 10.5 });
  W.place('observatory', { name: 'The Observatory', x: L.x, z: L.z + 10.5, icon: '🔭' });
  // a lamplit path winding up the hill
  for (let k = 0; k < 9; k++) { const z = -126 - k * 10.5, x = Math.sin(k * 0.9) * 4 + 4; const m = K.at(null, x, groundAt(x, z), z);
    B.add('metal', new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), m.clone().multiply(K.at(null, 0, 1.7, 0)), '#1e1a24'); B.add('glow', new THREE.SphereGeometry(0.22, 8, 6), m.clone().multiply(K.at(null, 0, 3.5, 0)), '#ffc870'); W.lanterns.push(new THREE.Vector3(x, groundAt(x, z) + 3.5, z)); }
  W.lanterns.push(new THREE.Vector3(L.x, y + 9, L.z + 9));
}

function aerie(B, W) {
  const L = LANDMARKS.aerie, y = groundAt(L.x, L.z), base = K.at(null, L.x, y, L.z);
  B.add('stone', new THREE.CylinderGeometry(3.6, 4.6, 24, 16), K.at(base, 0, 12, 0), '#9a92a8');
  B.add('roof', new THREE.ConeGeometry(5.4, 9, 16), K.at(base, 0, 28.5, 0), '#5a3a2a');
  // nesting platforms on brackets around the tower
  for (let k = 0; k < 5; k++) { const a = k * 1.3, h = 6 + k * 4, r = 6.5;
    B.add('timber', new THREE.CylinderGeometry(3, 3, 0.4, 16), K.at(base, Math.sin(a) * r, h, Math.cos(a) * r), '#6a4a30');
    B.add('leaf', new THREE.TorusGeometry(2.3, 0.5, 6, 16), K.at(base, Math.sin(a) * r, h + 0.5, Math.cos(a) * r, 0, Math.PI / 2), '#a08a50');
    for (const s of [-1, 1]) B.add('timber', BOX2, K.at(base, Math.sin(a) * (r - 1.8) + s * 0.6, h - 1.4, Math.cos(a) * (r - 1.8), a, 0.7, 0, 0.25, 3.2, 0.25), '#4a3020'); }
  W.circles.push({ x: L.x, z: L.z, r: 4.6, h: y + 30 });
  // a long hitching rail
  for (let k = 0; k < 6; k++) K.box(B, 'timber', null, L.x - 14 + k * 2.4, y + 0.7, L.z + 12, 0.2, 1.4, 0.2, '#5a3a20');
  K.box(B, 'timber', null, L.x - 8, y + 1.3, L.z + 12, 13, 0.15, 0.15, '#5a3a20');
  W.doors.push({ id: 'aerie', kind: 'shop', name: 'The Aerie', icon: '🦅', x: L.x, z: L.z + 8 });
  W.place('aerie', { name: 'The Aerie', x: L.x, z: L.z + 8, icon: '🦅' });
  W.lanterns.push(new THREE.Vector3(L.x, y + 4, L.z + 5));
}
const BOX2 = new THREE.BoxGeometry(1, 1, 1);

function stables(B, W) {
  const L = LANDMARKS.stables, y = groundAt(L.x, L.z), base = K.at(null, L.x, y, L.z, -Math.PI / 2);
  const info = K.house(B, base, { w: 16, d: 11, fl: 2, col: '#a84a3a', roof: '#4a3a2a', seed: 99, timber: true, ridge: true, door: '#5a2a1a' });
  K.box(B, 'door', base, 0, 2.2, 5.62, 4.4, 4.4, 0.2, '#6a3020');
  W.blockers.push({ x: L.x, z: L.z, hw: 8.2, hd: 5.8, c: Math.cos(-Math.PI / 2), s: Math.sin(-Math.PI / 2), h: info.height });
  W.lanterns.push(...info.lanterns);
  // the paddock
  const px = L.x + 6, pz = L.z + 26, pr = 15;
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2, x = px + Math.cos(a) * pr, z = pz + Math.sin(a) * pr, gy = groundAt(x, z);
    if (k === 27) continue;
    K.box(B, 'timber', null, x, gy + 0.7, z, 0.22, 1.4, 0.22, '#6a4a2a');
    const a2 = (k + 1) / 36 * Math.PI * 2, x2 = px + Math.cos(a2) * pr, z2 = pz + Math.sin(a2) * pr, len = Math.hypot(x2 - x, z2 - z), ry = Math.atan2(x2 - x, z2 - z);
    for (const h of [0.6, 1.15]) K.box(B, 'timber', null, (x + x2) / 2, gy + h, (z + z2) / 2, 0.1, 0.14, len, '#7a5a3a', ry);
    W.circles.push({ x, z, r: 0.3 }); }
  for (let k = 0; k < 6; k++) B.add('leaf', new THREE.CylinderGeometry(0.8, 0.8, 1.4, 12), K.at(null, L.x - 6 + (k % 3) * 1.7, groundAt(L.x - 6, L.z + 8) + 0.7 + (k > 2 ? 1.4 : 0), L.z + 8 + (k > 2 ? 0.3 : 0), 0, 0, Math.PI / 2), '#c8a850');
  const door = new THREE.Vector3(0, 0, 7).applyMatrix4(base);
  W.doors.push({ id: 'stables', kind: 'both', name: 'Barnaby Stables', icon: '🐴', x: door.x, z: door.z });
  W.place('stables', { name: 'Barnaby Stables', x: door.x, z: door.z, icon: '🐴' });
  W.paddock = { x: px, z: pz, r: pr - 3 };
}

function lighthouse(B, root, tick, W) {
  const L = LANDMARKS.lighthouse;
  B.add('stone', new THREE.CylinderGeometry(9, 12, 4, 14), K.at(null, L.x, -1.5, L.z), '#6a6478');
  for (let k = 0; k < 5; k++) B.add('plain', new THREE.CylinderGeometry(2.6 - k * 0.2, 2.8 - k * 0.2, 4, 18), K.at(null, L.x, 2.5 + k * 4, L.z), k % 2 ? '#b83a3a' : '#f0e8e0');
  B.add('glow', new THREE.CylinderGeometry(1.6, 1.6, 2.4, 12), K.at(null, L.x, 22.6, L.z), '#fff0c0');
  B.add('metal', new THREE.ConeGeometry(2.2, 2.4, 12), K.at(null, L.x, 25, L.z), '#2a2430');
  W.circles.push({ x: L.x, z: L.z, r: 3, h: 26 });
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 90, 24, 1, true), beamMat); beam.geometry.translate(0, -45, 0); beam.geometry.rotateZ(Math.PI / 2);
  const piv = new THREE.Group(); piv.position.set(L.x, 22.6, L.z); piv.add(beam); root.add(piv);
  tick((dt, t) => { piv.rotation.y = t * 0.5; });
  W.lanterns.push(new THREE.Vector3(L.x, 22.6, L.z));
  W.place('lighthouse', { name: 'Lumen Light', x: L.x, z: L.z - 10, icon: '🗼' });
}

function duellingGreen(B, root, W) {
  const x = -82, z = -92;
  const t = TX.runeRing(['spell', 'shield', 'spark', 'storm', 'courage'], '#c8a8ff');
  const m = new THREE.Mesh(new THREE.CircleGeometry(11, 64), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color(0.9, 0.8, 1.4), blending: THREE.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.08, z); root.add(m);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, px = x + Math.cos(a) * 13, pz = z + Math.sin(a) * 13; K.box(B, 'stone', null, px, 2, pz, 1.1, 4, 1.1, '#8a8298', a); B.add('glow', new THREE.OctahedronGeometry(0.35), K.at(null, px, 4.5, pz), '#c8a8ff'); W.circles.push({ x: px, z: pz, r: 0.8 }); }
  W.place('arena', { name: 'The Duelling Green', x, z, icon: '⚔' });
  W.arena = { x, z };
}

function coachStops(B, W) {
  COACH.forEach((c, i) => { const y = groundAt(c.x, c.z);
    K.box(B, 'metal', null, c.x, y + 1.6, c.z, 0.12, 3.2, 0.12, '#1e1a24');
    K.box(B, 'timber', null, c.x + 0.6, y + 2.7, c.z, 1.2, 0.5, 0.08, '#3a2370');
    B.add('glow', new THREE.SphereGeometry(0.2, 8, 6), K.at(null, c.x, y + 3.35, c.z), '#90f0e8');
    K.box(B, 'timber', null, c.x - 1.6, y + 0.45, c.z, 2.2, 0.12, 0.7, '#5a3a20'); for (const s of [-1, 1]) K.box(B, 'metal', null, c.x - 1.6 + s * 0.9, y + 0.22, c.z, 0.08, 0.45, 0.6, '#1e1a24');
    W.lanterns.push(new THREE.Vector3(c.x, y + 3.3, c.z));
    W.doors.push({ id: 'coach', kind: 'coach', name: 'Lantern Coach: ' + c.name, icon: '🚏', x: c.x + 1.2, z: c.z + 1.2, stop: i }); });
}

function pier(B, W) {
  K.box(B, 'timber', null, 0, 0.25, 112, 6, 0.2, 32, '#6a5038');
  for (let z = 98; z < 128; z += 3) for (const s of [-1, 1]) { K.box(B, 'timber', null, s * 2.8, -1, z, 0.3, 2.6, 0.3, '#4a3828'); }
  for (let z = 100; z < 128; z += 9) for (const s of [-1, 1]) W.lanterns.push(new THREE.Vector3(s * 2.8, 2, z));
  for (let z = 100; z < 128; z += 9) for (const s of [-1, 1]) { K.box(B, 'metal', null, s * 2.8, 1.1, z, 0.08, 1.8, 0.08, '#1e1a24'); B.add('glow', new THREE.SphereGeometry(0.18, 8, 6), K.at(null, s * 2.8, 2.1, z), '#ffc870'); }
  // little boats moored along the harbor
  for (let k = 0; k < 6; k++) { const x = -40 + k * 14 + (k > 2 ? 18 : 0), z = 108 + (k % 2) * 6, ry = 0.3 * (k % 3 - 1);
    const hull = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); B.add('timber', hull, K.at(null, x, -0.3, z, ry, 0, 0, 1.2, 0.8, 3), ['#6a3a2a', '#2a4a6a', '#5a5a3a'][k % 3]);
    K.box(B, 'timber', null, x, 1.8, z, 0.1, 4, 0.1, '#5a4030', ry); }
  W.place('pier', { name: 'Harbor Pier', x: 0, z: 124, icon: '🎣' });
  W.pierEnd = { x: 0, z: 126 };
}

function islands(B, root, tick, W) {
  const out = [];
  for (const I of ISLANDS) {
    const rock = new THREE.ConeGeometry(I.r, I.r * 2.4, 12, 6); rock.rotateX(Math.PI);
    const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = hash(Math.round(x * 3), Math.round(z * 3 + y)); if (y < I.r * 1.15) { p.setX(i, x * (0.85 + n * 0.3)); p.setZ(i, z * (0.85 + n * 0.3)); p.setY(i, y + (n - 0.5) * 2); } }
    rock.computeVertexNormals();
    B.add('stone', rock, K.at(null, I.x, I.y - I.r * 1.2, I.z), '#6a6078');
    B.add('leaf', new THREE.CylinderGeometry(I.r + 0.5, I.r, 1.2, 24), K.at(null, I.x, I.y - 0.4, I.z), '#3a6a4a');
    // a light-fall pouring off the rim
    const N = 260, geo = new THREE.BufferGeometry(), s = new Float32Array(N * 3); for (let i = 0; i < N; i++) { s[i * 3] = (Math.random() - 0.5) * 4; s[i * 3 + 1] = Math.random(); s[i * 3 + 2] = Math.random(); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(s, 3));
    const fall = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uMap: { value: K.glowTex() }, uC: { value: new THREE.Color(I.id === 'starfall' ? '#ffd0f0' : '#a0e8ff') } },
      vertexShader: `attribute vec3 seed; uniform float uT; varying float vA; void main(){ float t = fract(uT*0.12 + seed.y); vec3 p = vec3(seed.x + sin(t*8.+seed.z*6.)*0.3, -t*60.0, t*3.0*seed.z); vA = 1.0 - t; vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = 26.0/-mv.z*14.0; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uC; varying float vA; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(uC*a*vA, 1.); }` }));
    fall.position.set(I.x + I.r * 0.95, I.y - 0.6, I.z); fall.frustumCulled = false; root.add(fall); tick((dt, t) => { fall.material.uniforms.uT.value = t; });
    // what stands on each one
    const b = K.at(null, I.x, I.y + 0.2, I.z);
    if (I.id === 'lantern') { B.add('stone', new THREE.CylinderGeometry(3, 3.4, 1, 8), K.at(b, 0, 0.5, 0), '#a098b0'); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; K.box(B, 'stone', b, Math.cos(a) * 2.6, 2.5, Math.sin(a) * 2.6, 0.5, 4, 0.5, '#b0a8c0'); }
      B.add('roof', new THREE.ConeGeometry(3.6, 3, 6), K.at(b, 0, 6, 0), '#4a2a6a'); B.add('glow', new THREE.CylinderGeometry(0.8, 0.6, 1.6, 6), K.at(b, 0, 2, 0), '#ffd080'); W.lanterns.push(new THREE.Vector3(I.x, I.y + 2.2, I.z)); }
    if (I.id === 'wordmill') { const info = K.house(B, K.at(b, -4, 0, 0), { w: 6, d: 6, fl: 3, col: '#e8dcc8', roof: '#6a3a3a', seed: 4, turret: false });
      const sails = new THREE.Group(); sails.position.set(I.x - 4, I.y + info.height - 3, I.z + 3.6); root.add(sails);
      for (let k = 0; k < 4; k++) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 0.1), new THREE.MeshStandardMaterial({ map: K.labelTex(['WORD', 'SPELL', 'TOWN', 'MAGIC'][k], { size: 60, color: '#3a2a1a', glow: '#fff' }), color: '#f0e8d8', transparent: true })); arm.geometry.translate(0, 4.6, 0); arm.rotation.z = k * Math.PI / 2; sails.add(arm);
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 7.5), new THREE.MeshStandardMaterial({ color: '#f0e8d8', side: THREE.DoubleSide, roughness: 0.9 })); sail.position.set(1.1, 5, 0); arm.add(sail); }
      tick((dt, t) => { sails.rotation.z = -t * 0.6; }); }
    if (I.id === 'starfall') { for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 4 + (k % 4) * 3.5; B.add('glow', new THREE.OctahedronGeometry(0.4 + (k % 3) * 0.2), K.at(b, Math.cos(a) * r, 1 + (k % 3) * 0.4, Math.sin(a) * r, k), ['#ffb0e0', '#b0e0ff', '#e0b0ff'][k % 3]); B.add('leaf', new THREE.CylinderGeometry(0.05, 0.05, 1, 4), K.at(b, Math.cos(a) * r, 0.5, Math.sin(a) * r), '#5a8a6a'); }
      B.add('stone', new THREE.CylinderGeometry(2.4, 2.8, 0.8, 20), K.at(b, 0, 0.4, 0), '#b0a8c0'); B.add('glow', new THREE.SphereGeometry(0.7, 16, 10), K.at(b, 0, 2, 0), '#ffe0ff'); W.lanterns.push(new THREE.Vector3(I.x, I.y + 2, I.z)); }
    if (I.id === 'crown') { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; B.add('stone', new THREE.CylinderGeometry(0.4, 0.45, 5, 10), K.at(b, Math.cos(a) * 9, 2.5, Math.sin(a) * 9), '#e8e0f0'); }
      B.add('stone', new THREE.TorusGeometry(9, 0.5, 6, 40), K.at(b, 0, 5.2, 0, 0, Math.PI / 2), '#e8e0f0'); B.add('gold', new THREE.CylinderGeometry(3, 3, 0.3, 30), K.at(b, 0, 0.2, 0), '#e8c060'); W.lanterns.push(new THREE.Vector3(I.x, I.y + 4, I.z)); }
    out.push(I);
  }
  return out;
}

// ------------------------------------------------------------------ trees, mushrooms, rocks, flowers
function nature(root, W, tick, occupied) {
  const trees = [], R = K.rnd(404);
  const free = (x, z, pad = 2.5) => { if (waterAt(x, z) !== null || lakeE(x, z) < 1.12) return false; if (Math.hypot(x, z) < 150 && !inPark(x, z)) return false;
    for (const o of occupied) if (Math.abs(o.x - x) < o.r + pad && Math.abs(o.z - z) < o.r + pad && obbHit(o, { x, z, hw: pad, hd: pad, c: 1, s: 0 })) return false;
    for (const d of W.doors) if (Math.hypot(d.x - x, d.z - z) < 4) return false; return true; };
  // little parks inside the walls (between streets), where trees are allowed
  const PARKS = [[-26, -78, 12], [26, -80, 12], [-90, -32, 14], [90, -30, 14], [-86, 30, 12], [86, 30, 12], [26, 34, 8], [-26, 34, 8], [-96, 64, 0], [80, 90, 10], [-70, 92, 10]];
  function inPark(x, z) { return PARKS.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r); }
  for (const [px, pz, r] of PARKS) for (let k = 0; k < r * 0.7; k++) { const a = R() * 6.28, d = R() * r, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d; if (free(x, z, 2)) trees.push([x, z, 0.8 + R() * 0.5, R() < 0.35 ? 3 : (R() < 0.5 ? 0 : 1)]); }
  // Moonwood: dense, tall, some trees with glowing blossoms
  for (let k = 0; k < 900; k++) { const x = -150 - R() * 190, z = -150 + R() * 300; if (Math.hypot(x + 222, z + 8) < 22 || Math.hypot(x + 250, z - 70) < 18) continue; if (free(x, z, 1.5)) trees.push([x, z, 1.1 + R() * 0.9, R() < 0.18 ? 3 : 2]); }
  // scattered trees over the hills and meadows
  for (let k = 0; k < 700; k++) { const a = R() * 6.28, d = 140 + R() * 220, x = Math.cos(a) * d, z = Math.sin(a) * d; if (x < -140 && Math.abs(z) < 150) continue; if (Math.hypot(x - 168, z - 50) < 40 || Math.hypot(x - 150, z - 100) < 34) continue; if (terrainH(x, z) > 30) continue; if (free(x, z)) trees.push([x, z, 0.8 + R() * 0.8, R() < 0.1 ? 3 : (R() < 0.5 ? 0 : 1)]); }
  // islands
  W.trees = trees.slice();   // for the map
  for (const I of ISLANDS) for (let k = 0; k < 6; k++) { const a = R() * 6.28, d = I.r * (0.55 + R() * 0.35); trees.push([I.x + Math.cos(a) * d, I.z + Math.sin(a) * d, 0.7, 3, I.y]); }

  const trunk = new THREE.CylinderGeometry(0.22, 0.4, 4, 7); trunk.translate(0, 2, 0);
  const crownParts = []; for (const [x, y, z, s] of [[0, 5.2, 0, 2.2], [0.9, 4.4, 0.4, 1.6], [-0.8, 4.6, -0.5, 1.7], [0.1, 6.6, -0.1, 1.5]]) { const g = new THREE.IcosahedronGeometry(s, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = hash(p.getX(i) * 7, p.getZ(i) * 7 + p.getY(i)); p.setXYZ(i, p.getX(i) * (0.9 + n * 0.2), p.getY(i) * 0.85, p.getZ(i) * (0.9 + n * 0.2)); } g.translate(x, y, z); crownParts.push(g); }
  const crown = (() => { const g = crownParts.map(c => c.toNonIndexed()); return K.Buckets ? mergeG(g) : g[0]; })();
  const tm = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#4a3428', roughness: 0.9 }), trees.length);
  const cm = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), trees.length);
  const COL = [['#2a5a40', '#3a6a3a', '#2a4a3a'], ['#4a6a2a', '#6a7a2a', '#8a6a2a'], ['#1a3a3a', '#24484a', '#1a3a4a'], ['#8a5ab0', '#b06a9a', '#5a7ac0']];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), blossoms = [];
  trees.forEach(([x, z, s, kind, iy], i) => { const y = iy !== undefined ? iy : terrainH(x, z) - 0.1; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(x, z) * 6.28);
    m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * (0.9 + hash(z, x) * 0.4), s)); tm.setMatrixAt(i, m4); cm.setMatrixAt(i, m4);
    const pal = COL[kind]; c.set(pal[(hash(x * 3, z) * 3) | 0]); cm.setColorAt(i, c);
    if (kind === 3) for (let k = 0; k < 5; k++) blossoms.push(x + (hash(k, x) - 0.5) * 4 * s, y + (4 + hash(z, k) * 3) * s, z + (hash(x, k) - 0.5) * 4 * s, kind);
    if (s > 0 && !iy && Math.hypot(x, z) < 400) W.circles.push({ x, z, r: 0.45 * s, h: y + 4 * s }); });
  tm.castShadow = cm.castShadow = true; tm.receiveShadow = cm.receiveShadow = true; root.add(tm, cm);
  // glowing blossoms (one Points cloud)
  { const g = new THREE.BufferGeometry(), p = new Float32Array(blossoms.length / 4 * 3), col = new Float32Array(blossoms.length / 4 * 3); const BC = ['#ffb0e8', '#c8a0ff', '#a0e0ff'].map(h => new THREE.Color(h));
    for (let i = 0; i < blossoms.length / 4; i++) { p[i * 3] = blossoms[i * 4]; p[i * 3 + 1] = blossoms[i * 4 + 1]; p[i * 3 + 2] = blossoms[i * 4 + 2]; const cc = BC[i % 3]; col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    root.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, map: K.glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); }
  // Moonwood mushrooms that glow teal and violet
  { const n = 420, stem = new THREE.CylinderGeometry(0.08, 0.12, 0.6, 6); stem.translate(0, 0.3, 0); const cap = new THREE.SphereGeometry(0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); cap.translate(0, 0.55, 0);
    const sm = new THREE.InstancedMesh(stem, new THREE.MeshStandardMaterial({ color: '#d8d0c0' }), n), capm = new THREE.InstancedMesh(cap, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) }), n);
    const gp = [], gc = []; const MC = ['#5af0e0', '#b07aff', '#ff7ad8'].map(h => new THREE.Color(h));
    for (let i = 0; i < n; i++) { let x, z; do { x = -140 - R() * 200; z = -150 + R() * 300; } while (Math.hypot(x + 222, z + 8) < 14); const y = terrainH(x, z), s = 0.6 + R() * 1.8; m4.compose(new THREE.Vector3(x, y, z), q.identity(), new THREE.Vector3(s, s, s)); sm.setMatrixAt(i, m4); capm.setMatrixAt(i, m4); const cc = MC[i % 3]; capm.setColorAt(i, cc); if (i % 2 === 0) { gp.push(x, y + 0.6 * s, z); gc.push(cc.r, cc.g, cc.b); } }
    root.add(sm, capm);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
    root.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 3.2, map: K.glowTex(), vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })));
    // take the mushrooms away from a spot for a while (a spider's nest); returns how to put them back
    W.sweep = (x, z, r) => { const kept = [], M = new THREE.Matrix4(), far = new THREE.Matrix4().makeTranslation(0, -500, 0), gy = g.attributes.position, up = () => { sm.instanceMatrix.needsUpdate = capm.instanceMatrix.needsUpdate = gy.needsUpdate = true; };
      for (let i = 0; i < n; i++) { sm.getMatrixAt(i, M); const e = M.elements; if (e[13] < -400 || Math.hypot(e[12] - x, e[14] - z) > r) continue; const k = i % 2 === 0 ? i / 2 : -1; kept.push([i, M.clone(), k, k < 0 ? 0 : gy.getY(k)]); sm.setMatrixAt(i, far); capm.setMatrixAt(i, far); if (k >= 0) gy.setY(k, -500); }
      up(); return () => { for (const [i, m, k, y] of kept) { sm.setMatrixAt(i, m); capm.setMatrixAt(i, m); if (k >= 0) gy.setY(k, y); } up(); }; }; }
  // Fenna's great tree in the Moonwood
  { const x = -222, z = -8, y = terrainH(x, z), g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
    const bark = new THREE.MeshStandardMaterial({ color: '#4a3a4a', roughness: 0.9 });
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4, 22, 16), bark); tr.position.y = 11; tr.castShadow = true; g.add(tr);
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.2, 9, 8), bark); r2.position.set(Math.cos(a) * 4, 1.2, Math.sin(a) * 4); r2.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); g.add(r2); }
    const lm = new THREE.MeshStandardMaterial({ color: '#6a4ab0', emissive: '#5a2ab0', emissiveIntensity: 0.6, roughness: 0.8, flatShading: true });
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, cr = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + (k % 3), 1), lm); cr.position.set(Math.cos(a) * 7, 22 + (k % 3) * 3, Math.sin(a) * 7); g.add(cr); }
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(8, 1), lm); top.position.y = 28; g.add(top);
    W.circles.push({ x, z, r: 4.2 }); W.lanterns.push(new THREE.Vector3(x + 5, y + 3, z + 5));
    W.doors.push({ id: 'grove', kind: 'shop', name: 'Fenna’s Grove', icon: '🌿', x: x + 6, z: z + 6 }); W.place('grove', { name: 'Fenna’s Grove', x: x + 6, z: z + 6, icon: '🌿' }); }
  // the Hush Hollow: standing stones in a ring, cold violet mist
  { const x = -250, z = 70, y = terrainH(x, z), stoneM = new THREE.MeshStandardMaterial({ color: '#4a4658', roughness: 1 });
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, s = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4 + (k % 3), 0.9), stoneM); s.position.set(x + Math.cos(a) * 12, y + 2, z + Math.sin(a) * 12); s.rotation.y = -a; s.castShadow = true; root.add(s); W.circles.push({ x: s.position.x, z: s.position.z, r: 0.9 }); }
    W.place('hollow', { name: 'The Hush Hollow', x, z, icon: '🌫' }); W.hollow = { x, z, y }; }
  // window boxes full of flowers
  if (W.boxes) { const n = W.boxes.length * 5, g = new THREE.SphereGeometry(0.12, 6, 4), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.15 }), n); const FC = ['#ff7aa8', '#ffd060', '#b07aff', '#ffffff', '#ff9a50'];
    let i = 0; for (const b of W.boxes) for (let k = 0; k < 5; k++) { m4.makeTranslation(b.x + (hash(i, 1) - 0.5) * 1.1, b.y + hash(i, 2) * 0.1, b.z + (hash(i, 3) - 0.5) * 0.2); m.setMatrixAt(i, m4); m.setColorAt(i, c.set(FC[i % 5])); i++; } root.add(m); }
  // rocks on the hills
  { const n = 260, g = new THREE.DodecahedronGeometry(1, 0), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#6a6478', roughness: 1, flatShading: true }), n);
    for (let i = 0; i < n; i++) { const a = R() * 6.28, d = 150 + R() * 230, x = Math.cos(a) * d, z = Math.sin(a) * d; if (lakeE(x, z) < 1.1) { i--; continue; } const s = 0.5 + R() * 2.2; m4.compose(new THREE.Vector3(x, terrainH(x, z), z), q.setFromEuler(new THREE.Euler(R(), R() * 6, R())), new THREE.Vector3(s, s * 0.7, s)); m.setMatrixAt(i, m4); }
    m.castShadow = true; m.receiveShadow = true; root.add(m); }
  return { trees };
}
function mergeG(list) { const n = list.reduce((s, g) => s + g.attributes.position.count, 0), p = new Float32Array(n * 3), nr = new Float32Array(n * 3); let o = 0;
  for (const g of list) { g.computeVertexNormals(); p.set(g.attributes.position.array, o * 3); nr.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return out; }

// ------------------------------------------------------------------ the sky
function sky(scene, root, tick) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform float uT;
      float h3(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float tri(vec2 i){ return abs(h3(vec3(i, 1.))*2. - 1.); }   // folded, so a rounding wobble in the hash can never flip 0 to 1 and draw a hard edge in the sky
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = tri(i), b = tri(i+vec2(1,0)), c = tri(i+vec2(0,1)), d = tri(i+1.); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vD); float y = d.y;
        vec3 top = vec3(0.03,0.025,0.09), mid = vec3(0.12,0.07,0.24), hor = vec3(0.32,0.17,0.36), glow = vec3(0.75,0.38,0.32);
        vec3 c = mix(mid, top, smoothstep(0.05, 0.75, y));
        c = mix(hor, c, smoothstep(-0.02, 0.22, y));
        c += glow * pow(max(0.,1.-abs(y)*4.0), 3.0) * (0.45 + 0.55*smoothstep(-0.2,1.,dot(normalize(d.xz), normalize(vec2(0.3,1.)))));
        // nebula
        vec2 sp = d.xz/(d.y+1.2)*3.0; float neb = fbm(sp*1.3 + vec2(3.,7.)); c += vec3(0.25,0.1,0.35)*pow(neb,3.)*smoothstep(0.1,0.6,y)*1.2;
        // stars
        vec3 q = d*260.; vec3 cell = floor(q); float s = h3(cell); vec3 f = fract(q)-0.5;
        float star = step(0.985, s) * smoothstep(0.32, 0.0, length(f)) * (0.6+0.4*sin(uT*2.0 + s*90.)) * smoothstep(0.0, 0.15, y);
        c += star * mix(vec3(1.0,0.9,0.8), vec3(0.7,0.8,1.0), h3(cell+3.));
        vec3 q2 = d*90.; float s2 = h3(floor(q2)); c += step(0.996, s2)*smoothstep(0.35,0.,length(fract(q2)-0.5))*1.6*smoothstep(0.,0.2,y);
        // aurora: curtains that drift
        float ay = smoothstep(0.12, 0.35, y) * smoothstep(0.85, 0.45, y);
        float ang = atan(d.x, d.z);
        vec2 bp = vec2(ang*3.0 + uT*0.03, y*2.0 - uT*0.02); float band = fbm(bp);
        if (ang > 2.2) band = mix(band, fbm(bp - vec2(18.849556, 0.)), smoothstep(2.2, 3.1415927, ang));   // so the two ends of the sky meet without a seam
        float curtain = pow(0.5+0.5*sin(ang*14.0 + band*8.0 + uT*0.15), 3.0) * smoothstep(0.35, 0.75, band);
        vec3 acol = mix(vec3(0.1,0.95,0.75), vec3(0.65,0.3,1.0), smoothstep(0.18, 0.6, y + band*0.2));
        acol = mix(acol, vec3(1.0,0.4,0.7), smoothstep(0.7, 0.95, band)*0.5);
        c += acol * curtain * ay * 0.75;
        // the big moon and its little sister
        vec3 m1 = normalize(vec3(-0.45, 0.42, -0.78)); float dm = dot(d, m1);
        float disc = smoothstep(0.9993, 0.9995, dm); float crater = fbm((d.xy-m1.xy)*90.);
        c = mix(c, vec3(1.0,0.96,0.88)*(0.85+0.2*crater), disc);
        c += vec3(0.6,0.6,0.9) * pow(max(0.,dm), 400.) * 0.6 + vec3(0.3,0.3,0.6)*pow(max(0.,dm), 30.)*0.25;
        vec3 m2 = normalize(vec3(0.55, 0.3, -0.75)); float dm2 = dot(d, m2);
        c = mix(c, vec3(0.85,0.75,1.0), smoothstep(0.99985, 0.9999, dm2)); c += vec3(0.5,0.3,0.8)*pow(max(0.,dm2), 900.)*0.8;
        gl_FragColor = vec4(c, 1.0);
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), mat); mesh.frustumCulled = false; mesh.renderOrder = -10; scene.add(mesh);
  tick((dt, t, P) => { mat.uniforms.uT.value = t; mesh.position.set(P.x, 0, P.z); });
  // distant mountain silhouettes, layered
  for (let layer = 0; layer < 2; layer++) { const n = 40, g = new THREE.ConeGeometry(1, 1, 5); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: layer ? '#1c1532' : '#120d22', fog: false }), n); const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + layer * 0.08, r = 560 + layer * 120, h = 90 + hash(i, layer) * 140 + layer * 40, w = 70 + hash(layer, i) * 60; m4.compose(new THREE.Vector3(Math.cos(a) * r, h / 2 - 20, Math.sin(a) * r), new THREE.Quaternion(), new THREE.Vector3(w, h, w)); m.setMatrixAt(i, m4); }
    root.add(m); }
  // shooting stars, now and then
  const ssMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const shoot = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.5), ssMat); root.add(shoot); let st = 4, sv = new THREE.Vector3();
  tick((dt, t, P) => { st -= dt; if (st < 0) { st = 5 + Math.random() * 9; shoot.position.set(P.x + (Math.random() - 0.5) * 600, 260 + Math.random() * 100, P.z - 300 - Math.random() * 200); sv.set(-60 - Math.random() * 60, -25, 0); shoot.rotation.z = Math.atan2(sv.y, sv.x); ssMat.opacity = 1; }
    shoot.position.addScaledVector(sv, dt * 4); ssMat.opacity = Math.max(0, ssMat.opacity - dt * 0.9); shoot.lookAt(P.x, P.y, P.z); shoot.rotateZ(-0.4); });
  return { mesh, mat };
}

// ------------------------------------------------------------------ glows
function lanternGlows(root, W, tick) {
  const n = W.lanterns.length, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), ph = new Float32Array(n);
  W.lanterns.forEach((L, i) => { p.set([L.x, L.y, L.z], i * 3); ph[i] = Math.random() * 6.28; });
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uMap: { value: K.glowTex('rgba(255,255,255,1)', 'rgba(255,190,110,.35)') } },
    vertexShader: `attribute float ph; uniform float uT; varying float vF; void main(){ vF = 0.85 + 0.15*sin(uT*7.0+ph) + 0.05*sin(uT*17.0+ph*3.); vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = 380.0/-mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vF; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(1.0,0.72,0.38)*a*vF*0.9, 1.); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; root.add(pts);
  // pools of warm light on the cobbles below each street lantern
  const pool = new THREE.PlaneGeometry(1, 1); pool.rotateX(-Math.PI / 2);
  const pm = new THREE.MeshBasicMaterial({ map: K.glowTex('rgba(255,200,130,.9)', 'rgba(255,160,80,.25)'), color: '#ffb060', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6 });
  const low = W.lanterns.filter(L => L.y < 6 && L.y > 1);
  const im = new THREE.InstancedMesh(pool, pm, low.length), m4 = new THREE.Matrix4();
  low.forEach((L, i) => { const s = 9 + L.y; m4.compose(new THREE.Vector3(L.x, groundAt(L.x, L.z) + 0.07, L.z), new THREE.Quaternion(), new THREE.Vector3(s, 1, s)); im.setMatrixAt(i, m4); });
  root.add(im);
  tick((dt, t) => { mat.uniforms.uT.value = t; });
}
function skyLanterns(root, tick) {
  const n = 170, g = new THREE.CylinderGeometry(0.28, 0.2, 0.55, 6), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.3, 0.55) }), n);
  const st = []; for (let i = 0; i < n; i++) st.push({ x: (Math.random() - 0.5) * 260, z: (Math.random() - 0.5) * 260, y: Math.random() * 160, v: 0.8 + Math.random() * 1.2, ph: Math.random() * 6 });
  const pg = new THREE.BufferGeometry(), pp = new Float32Array(n * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const glow = new THREE.Points(pg, new THREE.PointsMaterial({ size: 4.5, map: K.glowTex('rgba(255,230,180,1)', 'rgba(255,150,60,.4)'), color: '#ffb060', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.frustumCulled = false; m.frustumCulled = false; root.add(m, glow); const m4 = new THREE.Matrix4();
  tick((dt, t) => { st.forEach((s, i) => { s.y += s.v * dt; if (s.y > 170) { s.y = 6; s.x = (Math.random() - 0.5) * 220; s.z = (Math.random() - 0.5) * 220; }
    const x = s.x + Math.sin(t * 0.3 + s.ph) * 3, z = s.z + Math.cos(t * 0.25 + s.ph) * 3; m4.makeTranslation(x, s.y + 12, z); m.setMatrixAt(i, m4); pp[i * 3] = x; pp[i * 3 + 1] = s.y + 12; pp[i * 3 + 2] = z; });
    m.instanceMatrix.needsUpdate = true; pg.attributes.position.needsUpdate = true; });
}
function fireflies(root, tick) {
  const n = 900, g = new THREE.BufferGeometry(), s = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) s.set([Math.random() * 90, Math.random() * 10, Math.random() * 90, Math.random()], i * 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: new THREE.Vector3() }, uMap: { value: K.glowTex() } },
    vertexShader: `attribute vec4 seed; uniform float uT; uniform vec3 uP; varying vec3 vC; varying float vA;
      void main(){ vec3 b = seed.xyz; vec3 p = vec3(mod(b.x - uP.x + uT*0.3*(seed.w-0.5), 90.0) - 45.0, b.y*0.6 + 0.5 + sin(uT*0.7+seed.w*40.)*0.8, mod(b.z - uP.z + uT*0.2, 90.0) - 45.0);
        p.xz += vec2(sin(uT*0.9+seed.w*20.), cos(uT*0.8+seed.w*13.))*1.5; p += vec3(uP.x, uP.y - 1.0, uP.z);
        vA = (0.5+0.5*sin(uT*3.0+seed.w*60.)) * smoothstep(45.0, 25.0, length(p.xz-uP.xz));
        vC = seed.w < 0.5 ? vec3(1.0,0.9,0.4) : (seed.w < 0.75 ? vec3(0.4,1.0,0.9) : vec3(1.0,0.5,0.9));
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = 90.0/-mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vA; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vC*a*vA*1.4, 1.); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; root.add(pts);
  tick((dt, t, P) => { mat.uniforms.uT.value = t; mat.uniforms.uP.value.set(P.x, Math.max(0, P.y), P.z); });
  return pts;
}
function chimneySmoke(root, W, tick) {
  const per = 7, n = W.smoke.length * per, g = new THREE.BufferGeometry(), base = new Float32Array(n * 3), ph = new Float32Array(n);
  W.smoke.forEach((s, i) => { for (let k = 0; k < per; k++) { base.set([s.x, s.y, s.z], (i * per + k) * 3); ph[i * per + k] = k / per + Math.random() * 0.05; } });
  g.setAttribute('position', new THREE.BufferAttribute(base, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
  const c = K.canvas(64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uMap: { value: new THREE.CanvasTexture(c) } },
    vertexShader: `attribute float ph; uniform float uT; varying float vA; void main(){ float t = fract(uT*0.07 + ph); vec3 p = position + vec3(t*5.0 + sin(t*6.+ph*20.)*0.6, t*9.0, t*2.0); vA = sin(t*3.14159)*0.55; vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = (40.0 + t*160.0)/-mv.z*6.0; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.42,0.38,0.55), a*vA); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; root.add(pts);
  tick((dt, t) => { mat.uniforms.uT.value = t; });
}
