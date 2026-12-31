// Everything you can wear, sculpted (see sculpt.js): hats of felt and wool, crowns of real-looking gold with
// faceted gems, glasses with glass lenses, capes with a lining and a clasp, wings of feathers, membrane or
// painted gossamer, pendants on fine chains, and wands turned on a lathe.
// Each MODELS[name](color, item) returns a Group; origins match look.js (head = top of the head,
// face = between the eyes, back = upper back, neck = base of the neck).
import * as THREE from 'three';
import { E, C, B, TO, CY, blob as sculptBlob, grp, furMat, featherWing, featherGeo, featherMat, placed, merged, membraneWing, strandGeo, paintTex, noise, cells, smooth, R } from './sculpt.js';
import { glowTex } from './build.js';

const TMP = new THREE.Color(), mix = (c, hex, t) => { if (t > 0) c.lerp(TMP.set(hex), Math.min(1, t)); };
const weave = (c, p, a = 0.07) => c.multiplyScalar(1 - a + 2 * a * noise(p.x * 420, p.y * 420, p.z * 420));
const lighter = (hex, k = 1.4) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const darker = (hex, k = 0.6) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const fabric = (o = {}) => furMat({ rough: 0.92, sheen: 1, sheenRough: 0.5, sheenColor: '#ffffff', sheenAmt: o.sheen ?? 0.35, emissive: o.emissive, emissiveIntensity: o.ei ?? 0.5 });
const metal = () => furMat({ rough: 0.22, metal: 1, sheen: 0, clearcoat: 0.6, ccRough: 0.1 });
const satin = () => furMat({ rough: 0.35, sheen: 1, sheenRough: 0.2, sheenAmt: 0.6, clearcoat: 0.2 });
const plastic = () => furMat({ rough: 0.2, sheen: 0, clearcoat: 1, ccRough: 0.05 });
function gem(color, r = 0.02, detail = 0) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), new THREE.MeshPhysicalMaterial({ color, roughness: 0, metalness: 0, transmission: 0.55, thickness: r, ior: 1.7, clearcoat: 1, flatShading: true, emissive: color, emissiveIntensity: 0.35, iridescence: 0.4 }));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); s.scale.setScalar(r * 5); m.add(s); return m;
}
const lens = () => new THREE.MeshPhysicalMaterial({ color: '#e8f4ff', roughness: 0, transmission: 0.9, thickness: 0.002, transparent: true, opacity: 0.35, clearcoat: 1 });
const G = () => new THREE.Group();
const S = (o = {}) => Object.assign({ cell: 0.0045 }, o);
// accessories are small: unless a shape says otherwise, it melts into its neighbours only over a couple of grid cells
const blob = (parent, prims, mat, o = {}) => { const kd = (o.cell || 0.0045) * 1.6; return sculptBlob(parent, prims.filter(Boolean).map(p => p.k === undefined ? { ...p, k: kd } : p), mat, o); };
const goldC = '#e8c050', silverC = '#dcdce8';

export const MODELS = {
  // ------------------------------------------------------------------ head
  wizard: c => { const g = G(); blob(g, [E([0, -0.035, 0], [0.25, 0.013, 0.25], c, { k: 0.03 }), C([0, -0.03, 0], [0, 0.15, -0.02], 0.152, 0.104, c, { k: 0.04 }), C([0, 0.15, -0.02], [0.02, 0.29, -0.07], 0.104, 0.062, c, { k: 0.04 }),
    C([0.02, 0.29, -0.07], [0.07, 0.37, -0.15], 0.062, 0.032, c, { k: 0.03 }), C([0.07, 0.37, -0.15], [0.13, 0.385, -0.22], 0.032, 0.008, c, { k: 0.02 }), CY([0, -0.005, 0], 0.16, 0.022, 0.006, goldC, { k: 0.004 })], fabric(),
    S({ cell: 0.005, paint: (p, n, col) => { if (p.y > 0.03 || p.y < -0.03) { const [d] = cells(p.x * 30, p.y * 30, p.z * 30); if (d < 0.1) col.set('#ffe890'); else if (d < 0.14) mix(col, '#ffe890', 0.4); } weave(col, p); }, key: 'hat-wiz' + c }));
    const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffe890', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); st.position.set(0.13, 0.385, -0.22); st.scale.setScalar(0.06); g.add(st); return g; },
  witch: c => { const g = G(); blob(g, [E([0, -0.035, 0], [0.3, 0.01, 0.3], c, { k: 0.02 }), TO([0, -0.03, 0], 0.295, 0.008, c, { k: 0.01 }),
    C([0, -0.03, 0], [0, 0.2, -0.01], 0.15, 0.07, c, { k: 0.03 }), C([0, 0.2, -0.01], [0.04, 0.34, -0.09], 0.07, 0.008, c, { k: 0.03 }), CY([0, 0.0, 0], 0.152, 0.026, 0.005, '#7a2a9a', { k: 0.004 })], fabric(), S({ cell: 0.005, paint: (p, n, col) => weave(col, p), key: 'hat-witch' + c }));
    blob(g, [B([0, 0.0, 0.158], [0.028, 0.024, 0.006], 0.004, goldC), B([0, 0.0, 0.163], [0.016, 0.013, 0.01], 0.002, '#000', { sub: true, k: 0.002 })], metal(), S({ cell: 0.002, key: 'buckle' })); return g; },
  top: c => { const g = G(); blob(g, [CY([0, 0.08, 0], 0.13, 0.12, 0.012, c, { k: 0.01 }), E([0, -0.035, 0], [0.185, 0.008, 0.2], c, { k: 0.012 }), ...[-1, 1].map(s => C([s * 0.17, -0.026, -0.1], [s * 0.17, -0.026, 0.1], 0.012, 0.012, c, { k: 0.02 })), CY([0, -0.005, 0], 0.133, 0.025, 0.004, '#8a1a2a', { k: 0.003 })], satin(),
    S({ cell: 0.005, paint: (p, n, col) => weave(col, p, 0.03), key: 'hat-top' + c })); return g; },
  beanie: c => { const g = G(); blob(g, [E([0, -0.045, 0], [0.163, 0.15, 0.163], c, { k: 0.02 }), B([0, -0.2, 0], [0.3, 0.12, 0.3], 0, '#000', { sub: true, k: 0.01 }), CY([0, -0.07, 0], 0.172, 0.032, 0.016, c, { k: 0.01 })], fabric({ sheen: 0.5 }),
    S({ cell: 0.0045, paint: (p, n, col) => { const a = Math.atan2(p.x, p.z); if (p.y < -0.04) { if (Math.sin(a * 44) > 0) col.multiplyScalar(0.8); } else { const v = Math.sin(a * 28) , row = Math.sin(p.y * 260 + Math.abs(v) * 3); if (row > 0.4) col.multiplyScalar(0.84); } weave(col, p, 0.05); }, key: 'hat-bean' + c }));
    blob(g, [E([0, 0.1, 0], [0.055, 0.055, 0.055], lighter(c, 1.5), { k: 0.01 })], fabric({ sheen: 0.8 }), S({ cell: 0.003, bump: 0.008, bumpFreq: 160, key: 'pom' + c })); return g; },
  fez: c => { const g = G(); blob(g, [C([0, -0.04, 0], [0, 0.07, 0], 0.102, 0.086, c, { k: 0.005 }), B([0, 0.2, 0], [0.2, 0.12, 0.2], 0, '#000', { sub: true, k: 0.01 }), CY([0, 0.075, 0], 0.085, 0.004, 0.003, darker(c, 0.85), { k: 0.004 })], fabric({ sheen: 0.6 }), S({ cell: 0.0035, paint: (p, n, col) => weave(col, p), key: 'fez' + c }));
    const t = new THREE.Mesh(strandGeo([{ pts: [[0, 0.08, 0], [0.04, 0.082, 0.01], [0.09, 0.05, 0.02], [0.1, -0.0, 0.025]], r0: 0.003, r1: 0.003, col: '#1a1a1a' }, ...[0, 1, 2, 3, 4, 5].map(k => ({ pts: [[0.1, 0.0, 0.025], [0.1 + (k - 2.5) * 0.004, -0.02, 0.025 + (k % 2) * 0.004], [0.1 + (k - 2.5) * 0.006, -0.045, 0.025 + (k % 2) * 0.006]], r0: 0.002, r1: 0.0015, col: '#1a1a1a' }))], { radial: 4, seg: 6 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); g.add(t); g.tassel = t; return g; },
  busby: c => { const g = G(); blob(g, [CY([0, 0.1, 0], 0.15, 0.16, 0.08, c, { k: 0.02 }), E([0, 0.2, 0], [0.15, 0.1, 0.15], c, { k: 0.05 })], fabric({ sheen: 0.7 }), S({ cell: 0.006, bump: 0.012, bumpFreq: 90, key: 'busby' + c }));
    blob(g, [C([-0.15, 0.05, 0.04], [-0.17, 0.25, 0.02], 0.018, 0.035, '#e83a3a'), E([-0.17, 0.27, 0.02], [0.03, 0.05, 0.03], '#e83a3a')], fabric(), S({ cell: 0.004, bump: 0.006, bumpFreq: 200, key: 'plume' })); blob(g, [TO([0, -0.02, 0.02], 0.15, 0.004, goldC, { rot: [Math.PI / 2 - 0.3, 0, 0] })], metal(), S({ cell: 0.0025, key: 'busbychain' })); return g; },
  tam: c => { const g = G(); blob(g, [E([0.02, -0.0, -0.01], [0.21, 0.05, 0.21], c, { rot: [0, 0, -0.12], k: 0.02 }), CY([0, -0.04, 0], 0.145, 0.018, 0.008, darker(c, 0.6), { k: 0.01 })], fabric(),
    S({ cell: 0.0045, paint: (p, n, col) => { if (p.y > -0.03) { const a = Math.sin(p.x * 70), b = Math.sin(p.z * 70); if (a > 0.7 || b > 0.7) col.multiplyScalar(0.55); if (Math.abs(Math.sin(p.x * 35)) > 0.985 || Math.abs(Math.sin(p.z * 35)) > 0.985) col.set('#e8c050'); } weave(col, p); }, key: 'tam' + c }));
    blob(g, [E([0.04, 0.05, -0.02], [0.03, 0.03, 0.03], '#c83030')], fabric(), S({ cell: 0.002, bump: 0.005, bumpFreq: 300, key: 'toorie' })); return g; },
  tricorn: c => { const g = G(); const walls = [0, 1, 2].map(k => { const a = k * 2.094 + Math.PI; return E([Math.sin(a) * 0.13, 0.05, Math.cos(a) * 0.13], [0.27, 0.085, 0.013], c, { rot: [-0.3, a, 0], k: 0.012 }); });
    blob(g, [CY([0, 0.03, 0], 0.13, 0.06, 0.03, c, { k: 0.02 }), E([0, -0.03, 0], [0.16, 0.01, 0.16], c, { k: 0.02 }), ...walls], fabric(),
      S({ cell: 0.0045, paint: (p, n, col) => { const a = Math.atan2(p.x, p.z), r = Math.hypot(p.x, p.z); if (p.y > 0.095 + (r - 0.13) * 0.1 && r > 0.1) col.set(goldC); weave(col, p); }, key: 'tri' + c }));
    const b = gem('#f4f0e8', 0.012); b.position.set(0, 0.07, -0.16); g.add(b); const sk = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), new THREE.MeshStandardMaterial({ color: '#f4f0e8', roughness: 0.5 })); sk.position.set(0, 0.07, 0.19); sk.rotation.x = -0.25; g.add(sk); return g; },
  crown: c => { const g = G(); const P = [CY([0, -0.03, 0], 0.13, 0.03, 0.006, c), CY([0, -0.03, 0], 0.117, 0.05, 0.004, c, { sub: true, k: 0.003 })];
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = Math.sin(a) * 0.124, z = Math.cos(a) * 0.124; P.push(C([x, -0.005, z], [x * 1.08, 0.06, z * 1.08], 0.022, 0.004, c, { k: 0.01 }), E([x * 1.09, 0.068, z * 1.09], [0.01, 0.01, 0.01], c, { k: 0.004 })); }
    blob(g, P, metal(), S({ cell: 0.0032, paint: (p, n, col) => { if (Math.abs(p.y + 0.03) < 0.006) col.multiplyScalar(0.7); }, key: 'crown' + c }));
    blob(g, [E([0, -0.01, 0], [0.118, 0.07, 0.118], '#8a1a2a'), B([0, -0.12, 0], [0.2, 0.1, 0.2], 0, '#000', { sub: true, k: 0.01 })], fabric({ sheen: 0.8 }), S({ cell: 0.005, key: 'crown-velvet' }));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, gm = gem(['#ff2a5a', '#2a7aff', '#2ae07a'][k % 3], 0.012); gm.position.set(Math.sin(a) * 0.134, -0.03, Math.cos(a) * 0.134); g.add(gm); } return g; },
  diadem: c => { const g = G(); blob(g, [TO([0, -0.045, 0], 0.15, 0.007, c), C([0, -0.045, 0.148], [0, 0.01, 0.155], 0.014, 0.004, c), ...[-1, 1].flatMap(s => [C([0, -0.035, 0.152], [s * 0.07, -0.02, 0.135], 0.008, 0.003, c), C([s * 0.07, -0.02, 0.135], [s * 0.11, -0.04, 0.1], 0.006, 0.003, c)])], metal(), S({ cell: 0.0022, key: 'diadem' + c }));
    for (const sd of [-1, 1]) { const gs = gem('#a8c8ff', 0.008); gs.position.set(sd * 0.07, -0.02, 0.137); g.add(gs); }
    const st = gem('#d8e8ff', 0.026, 0); st.position.set(0, 0.012, 0.158); st.scale.set(1, 1.3, 0.6); g.add(st); g.twinkle = st; return g; },
  flowers: c => { const g = G(); const P = [TO([0, -0.045, 0], 0.148, 0.008, '#4a8a3a')]; const cols = [c, '#ffffff', '#c8a0ff', '#ffc890', c, '#ff70a0'];
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, cx = Math.sin(a) * 0.15, cz = Math.cos(a) * 0.15, cy = -0.042 + (k % 2) * 0.008, col = cols[k % cols.length];
      for (let j = 0; j < 5; j++) { const b = j / 5 * Math.PI * 2; P.push(E([cx + Math.cos(b) * 0.018 * Math.cos(a), cy + Math.sin(b) * 0.018, cz - Math.cos(b) * 0.018 * Math.sin(a)], [0.016, 0.016, 0.007], col, { rot: [0, a, 0], k: 0.003 })); }
      P.push(E([cx * 1.04, cy, cz * 1.04], [0.006, 0.006, 0.006], '#ffd040', { k: 0.002 }));
      P.push(E([Math.sin(a + 0.3) * 0.149, -0.055, Math.cos(a + 0.3) * 0.149], [0.014, 0.004, 0.007], '#5aa04a', { rot: [0, a + 1.2, 0.3], k: 0.003 })); }
    blob(g, P, furMat({ rough: 0.45, sheen: 1, sheenRough: 0.3, sheenAmt: 0.7, emissive: c, emissiveIntensity: 0.12 }), S({ cell: 0.0034, key: 'flowers' + c })); return g; },
  leafcrown: c => { const g = G(); const P = [TO([0, -0.05, 0], 0.135, 0.006, '#6a4a2a')];
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; P.push(E([Math.sin(a) * 0.14, -0.035 + (k % 2) * 0.012, Math.cos(a) * 0.14], [0.012, 0.03, 0.004], c, { rot: [0.3 * (k % 2 ? 1 : -1), a, 0.2], k: 0.004 })); }
    blob(g, P, furMat({ rough: 0.5, sheen: 0.3, emissive: c, emissiveIntensity: 0.45 }), S({ cell: 0.0032, paint: (p, n, col) => { if (Math.abs(p.y + 0.05) < 0.007 && Math.hypot(p.x, p.z) < 0.142) return; const a = Math.atan2(p.x, p.z) * 16; if (Math.abs(Math.sin(a * Math.PI)) < 0.12) col.multiplyScalar(0.6); }, key: 'leafcrown' + c }));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.2, b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 2.6) })); b.position.set(Math.sin(a) * 0.145, -0.03, Math.cos(a) * 0.145); g.add(b); } return g; },
  catears: c => { const g = G(); blob(g, [TO([0, -0.09, 0], 0.135, 0.006, '#2a2020', { rot: [Math.PI / 2, 0, 0] }), B([0, -0.25, 0], [0.3, 0.17, 0.3], 0, '#000', { sub: true, k: 0.005 }), ...[-1, 1].flatMap(s => [C([s * 0.075, -0.0, 0], [s * 0.1, 0.1, -0.01], 0.042, 0.006, c, { k: 0.01 }), C([s * 0.075, 0.005, 0.012], [s * 0.098, 0.085, 0.006], 0.028, 0.003, '#f0a0b0', { sub: true, k: 0.006 })])], fabric({ sheen: 0.8 }), S({ cell: 0.003, key: 'catears' + c })); return g; },
  bunny: c => { const g = G(); blob(g, [TO([0, -0.09, 0], 0.135, 0.006, '#e8e0e8', { rot: [Math.PI / 2, 0, 0] }), B([0, -0.25, 0], [0.3, 0.17, 0.3], 0, '#000', { sub: true, k: 0.005 }),
    E([-0.05, 0.12, -0.01], [0.032, 0.12, 0.014], c, { rot: [0, 0, 0.12], k: 0.01 }), E([-0.05, 0.12, 0.0], [0.02, 0.1, 0.008], '#f8b0c0', { rot: [0, 0, 0.12], sub: true, k: 0.004 }),
    C([0.05, 0.0, -0.01], [0.07, 0.1, -0.01], 0.03, 0.03, c, { k: 0.02 }), E([0.12, 0.14, -0.01], [0.075, 0.03, 0.014], c, { rot: [0, 0, 0.5], k: 0.02 }), E([0.12, 0.14, 0.0], [0.06, 0.018, 0.008], '#f8b0c0', { rot: [0, 0, 0.5], sub: true, k: 0.004 })], fabric({ sheen: 0.9 }), S({ cell: 0.003, bump: 0.002, bumpFreq: 400, key: 'bunny' + c })); return g; },
  antlers: c => { const g = G(); const P = []; for (const s of [-1, 1]) { const b = [s * 0.07, -0.03, 0], m1 = [s * 0.13, 0.06, -0.01], m2 = [s * 0.17, 0.15, 0.0], tp = [s * 0.16, 0.23, 0.03];
    P.push(C(b, m1, 0.014, 0.012, c), C(m1, m2, 0.012, 0.009, c), C(m2, tp, 0.009, 0.003, c), C(m1, [s * 0.1, 0.13, 0.04], 0.008, 0.003, c), C(m2, [s * 0.24, 0.2, -0.03], 0.007, 0.002, c), E(b, [0.018, 0.012, 0.018], darker(c, 0.8))); }
    blob(g, P, furMat({ rough: 0.6, sheen: 0.3 }), S({ cell: 0.0025, paint: (p, n, col) => { if (Math.sin(p.y * 300 + p.x * 80) > 0.6) col.multiplyScalar(0.85); }, key: 'antlers' + c }));
    for (const [x, y, z, k] of [[0.1, 0.13, 0.04, 0], [0.24, 0.2, -0.03, 1], [-0.1, 0.13, 0.04, 2], [-0.24, 0.2, -0.03, 0], [0.16, 0.23, 0.03, 1], [-0.16, 0.23, 0.03, 2], [0.15, 0.1, -0.01, 0], [-0.15, 0.1, -0.01, 1]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: [new THREE.Color(2.2, 0.5, 0.6), new THREE.Color(0.6, 1.4, 2.4), new THREE.Color(2.2, 1.9, 0.6)][k] })); b.position.set(x, y + 0.008, z); g.add(b); } return g; },
  halo: c => { const g = G(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.009, 12, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.4) })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.11; g.add(ring);
    const glowR = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); glowR.rotation.x = Math.PI / 2; glowR.position.y = 0.11; g.add(glowR); g.spin = true; return g; },
  chef: c => { const g = G(); const P = [CY([0, 0.0, 0], 0.14, 0.04, 0.008, c)]; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P.push(E([Math.sin(a) * 0.08, 0.13, Math.cos(a) * 0.08], [0.075, 0.1, 0.075], c, { k: 0.04 })); } P.push(E([0, 0.18, 0], [0.1, 0.07, 0.1], c, { k: 0.05 }));
    blob(g, P, fabric({ sheen: 0.4 }), S({ cell: 0.005, paint: (p, n, col) => { if (p.y > 0.04 && Math.sin(Math.atan2(p.x, p.z) * 16) > 0.6) col.multiplyScalar(0.9); weave(col, p, 0.03); }, key: 'chef' + c })); return g; },
  raincloud: c => { const g = G(); const P = []; for (let k = 0; k < 9; k++) P.push(E([Math.cos(k * 2.4) * 0.09 * (k % 3) / 2, 0.25 + Math.sin(k * 1.7) * 0.03, Math.sin(k * 2.4) * 0.07 * (k % 3) / 2], [0.07 + (k % 2) * 0.02, 0.055, 0.065], c, { k: 0.04 }));
    blob(g, P, furMat({ rough: 1, sheen: 1, sheenAmt: 0.6, sheenColor: '#ffffff' }), S({ cell: 0.005, bump: 0.008, bumpFreq: 60, paint: (p, n, col) => mix(col, '#8a94a8', smooth(-0.2, -0.8, n.y)), key: 'cloud' + c }));
    const n = 40, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([R(-0.1, 0.1), R(0, 0.2), R(-0.08, 0.08)], i * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#a8d0ff', size: 0.012, transparent: true, opacity: 0.8 })); rain.frustumCulled = false; g.add(rain);
    g.tickWorn = (dt) => { for (let i = 0; i < n; i++) { let y = pos[i * 3 + 1] - dt * 0.7; if (y < -0.05) y = 0.2; pos[i * 3 + 1] = y; } geo.attributes.position.needsUpdate = true; }; return g; },
  hennin: c => { const g = G(); blob(g, [C([0, -0.04, -0.02], [0, 0.42, -0.1], 0.11, 0.008, c, { k: 0.02 }), TO([0, -0.04, -0.02], 0.105, 0.012, goldC, { rot: [-0.18, 0, 0], k: 0.005 })], satin(), S({ cell: 0.004, paint: (p, n, col) => { if (Math.sin((p.y * 0.98 + p.z * 0.2) * 120) > 0.92) col.set(goldC); }, key: 'hennin' + c }));
    const geo = new THREE.PlaneGeometry(0.16, 0.7, 4, 14); geo.translate(0, -0.35, 0); const veil = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, side: THREE.DoubleSide, roughness: 0.5, sheen: 1, sheenColor: lighter(c, 1.2) })); veil.position.set(0, 0.42, -0.1); veil.rotation.x = 0.35; g.add(veil); return g; },

  // ------------------------------------------------------------------ face
  glasses: c => { const g = G(); blob(g, [...[-1, 1].flatMap(s => [TO([s * 0.036, 0, 0.022], 0.028, 0.0032, c, { rot: [Math.PI / 2, 0, 0] }), C([s * 0.064, 0.0, 0.02], [s * 0.075, 0.005, -0.06], 0.0025, 0.0025, c)]), C([-0.009, 0.004, 0.024], [0.009, 0.004, 0.024], 0.003, 0.003, c)], metal(), S({ cell: 0.0012, key: 'glasses' + c }));
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.027, 24), lens()); l.position.set(s * 0.036, 0, 0.022); g.add(l); } return g; },
  starglasses: c => { const g = G(); const sh = new THREE.Shape(), hole = new THREE.Path(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2 + Math.PI / 2, r = j % 2 ? 0.018 : 0.04, r2 = j % 2 ? 0.011 : 0.029; j ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); j ? hole.lineTo(Math.cos(a) * r2, Math.sin(a) * r2) : hole.moveTo(Math.cos(a) * r2, Math.sin(a) * r2); } sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }); const pm = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, iridescence: 0.6 });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(geo, pm); m.position.set(s * 0.038, 0.002, 0.02); g.add(m); const l = new THREE.Mesh(new THREE.CircleGeometry(0.02, 20), new THREE.MeshPhysicalMaterial({ color: lighter(c, 1.2), transparent: true, opacity: 0.45, roughness: 0, clearcoat: 1 })); l.position.set(s * 0.038, 0.002, 0.022); g.add(l); }
    blob(g, [C([-0.012, 0.006, 0.024], [0.012, 0.006, 0.024], 0.003, 0.003, c), ...[-1, 1].map(s => C([s * 0.072, 0.0, 0.02], [s * 0.076, 0.005, -0.06], 0.0025, 0.0025, c))], plastic(), S({ cell: 0.0012, key: 'stargl-arm' + c })); return g; },
  shades: c => { const g = G(); blob(g, [...[-1, 1].flatMap(s => [B([s * 0.036, -0.002, 0.024], [0.03, 0.019, 0.003], 0.006, '#0a0a10', { rot: [0, s * -0.12, 0] }), C([s * 0.066, 0.005, 0.02], [s * 0.076, 0.006, -0.06], 0.0028, 0.0028, '#1a1a22')]), C([-0.01, 0.008, 0.026], [0.01, 0.008, 0.026], 0.0035, 0.0035, '#1a1a22')], furMat({ rough: 0.05, sheen: 0, clearcoat: 1, ccRough: 0.0, irid: 0.8, metal: 0.4 }), S({ cell: 0.0013, key: 'shades' })); return g; },
  monocle: c => { const g = G(); blob(g, [TO([0.036, 0, 0.022], 0.028, 0.0035, c, { rot: [Math.PI / 2, 0, 0] })], metal(), S({ cell: 0.0012, key: 'monocle' + c }));
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.027, 24), lens()); l.position.set(0.036, 0, 0.022); g.add(l);
    const ch = new THREE.Mesh(strandGeo([{ pts: [[0.06, -0.012, 0.02], [0.07, -0.06, 0.03], [0.06, -0.12, 0.05], [0.04, -0.16, 0.07]], r0: 0.0015, r1: 0.0015, col: c }], { radial: 4, seg: 10 }), metal()); g.add(ch); return g; },
  mask: c => { const g = G(); blob(g, [...[-1, 1].flatMap(s => [E([s * 0.036, 0.002, 0.024], [0.044, 0.026, 0.006], c, { rot: [0, s * -0.25, s * 0.25], k: 0.012 }), E([s * 0.036, 0.0, 0.026], [0.017, 0.011, 0.02], '#000', { sub: true, k: 0.003 }), E([s * 0.068, 0.02, 0.012], [0.012, 0.03, 0.004], c, { rot: [0, s * -0.6, s * -0.5], k: 0.01 })])], satin(),
    S({ cell: 0.0013, paint: (p, n, col) => { const [d] = cells(p.x * 260, p.y * 260, p.z * 260); if (d < 0.18) col.set(goldC); }, key: 'mask' + c }));
    const fg = []; for (let k = 0; k < 4; k++) fg.push(placed(featherGeo(0.11 - k * 0.012, 0.022, k % 2 ? lighter(c, 1.6) : c, { tip: '#ffffff', curve: -0.2 }), 0.07, 0.03, 0.01, -0.3 + k * 0.25, -1.2 - k * 0.12, 0));
    merged(g, fg, featherMat('flight')); return g; },
  mustache: c => { const g = G(); const P = []; for (const s of [-1, 1]) P.push(C([0, -0.034, 0.03], [s * 0.025, -0.04, 0.026], 0.009, 0.008, c, { k: 0.006 }), C([s * 0.025, -0.04, 0.026], [s * 0.048, -0.032, 0.014], 0.008, 0.005, c, { k: 0.005 }), C([s * 0.048, -0.032, 0.014], [s * 0.052, -0.018, 0.01], 0.005, 0.002, c, { k: 0.004 }));
    blob(g, P, fabric({ sheen: 0.8 }), S({ cell: 0.0012, paint: (p, n, col) => { if (Math.sin(p.x * 900 + p.y * 400) > 0.5) col.multiplyScalar(0.8); }, key: 'mustache' + c })); return g; },

  // ------------------------------------------------------------------ back
  cape: (c, it) => {
    const geo = new THREE.PlaneGeometry(0.46, 0.74, 10, 18); geo.translate(0, -0.37, 0);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), w = 1 + Math.max(0, -y) * 0.55; p.setX(i, x * w); p.setZ(i, Math.pow(Math.abs(x) / 0.23, 2) * 0.07 * (1 + y * 0.8) - Math.sin(x * 34) * 0.012 * Math.min(1, -y * 2.5) + (y > -0.05 ? 0.01 : 0)); } geo.computeVertexNormals();
    const glow = it && it.glow;
    const tex = paintTex(256, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(0.2, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      for (let k = 0; k < 7; k++) { const fx = w * (k + 0.5) / 7, g2 = x.createLinearGradient(fx - 18, 0, fx + 18, 0); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,.07)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(fx - 18, h * 0.15, 36, h); }
      if (glow) { x.strokeStyle = 'rgba(160,255,190,.9)'; x.lineWidth = 3; for (let k = 0; k < 14; k++) { x.beginPath(); let px = R(0, w), py = 0; x.moveTo(px, py); while (py < h) { px += R(-16, 16); py += R(10, 24); x.lineTo(px, py); if (Math.random() < 0.15) { x.save(); x.fillStyle = 'rgba(200,255,200,.9)'; x.beginPath(); x.ellipse(px + 6, py, 7, 3, 0.5, 0, 7); x.fill(); x.restore(); } } x.stroke(); } }
      else if (it && it.web) { x.strokeStyle = 'rgba(255,255,255,.95)'; x.shadowColor = '#bcd4ff'; x.shadowBlur = 6; const cx = w / 2, cy = h * 0.42, n = 14; for (let k = 0; k < n; k++) { const a = k / n * 6.283; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * h, cy + Math.sin(a) * h); x.stroke(); } x.lineWidth = 1.1; for (let r = 14; r < h * 0.7; r += 15) { x.beginPath(); for (let k = 0; k <= n; k++) { const a = k / n * 6.283, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, b = a - 3.1416 / n; k ? x.quadraticCurveTo(cx + Math.cos(b) * r * 0.86, cy + Math.sin(b) * r * 0.86, px, py) : x.moveTo(px, py); } x.stroke(); } x.shadowBlur = 0; }
      else if (/2a6a|1a2a6a/.test(c)) { x.fillStyle = 'rgba(255,240,190,.9)'; for (let k = 0; k < 90; k++) { x.beginPath(); x.arc(R(0, w), R(0, h), R(0.6, 2), 0, 7); x.fill(); } }
      x.fillStyle = '#d8b050'; x.fillRect(0, h - 22, w, 8); x.fillRect(0, h - 10, w, 3); for (let k = 0; k < w; k += 16) { x.beginPath(); x.arc(k + 8, h - 18, 3, 0, 7); x.fillStyle = '#f0d070'; x.fill(); } });
    tex.wrapS = THREE.ClampToEdgeWrapping;
    const outer = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.75, sheen: 1, sheenColor: lighter(c, 1.8), sheenRoughness: 0.4, emissive: glow ? '#3aff8a' : it && it.web ? '#8aa8ff' : '#000', emissiveMap: glow || (it && it.web) ? tex : null, emissiveIntensity: glow ? 0.5 : it && it.web ? 0.35 : 0, side: THREE.BackSide }));
    const lining = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: glow ? '#1a3a2a' : /1a2a6a/.test(c) ? '#e8c050' : darker(c, 0.45), side: THREE.FrontSide, roughness: 0.4, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.3 }));
    const m = G(); m.add(outer, lining); m.position.set(0, 0.05, -0.02); m.rotation.x = 0.12; outer.castShadow = true;
    const g = G(); g.add(m); blob(g, [CY([0, 0.04, 0.07], 0.02, 0.005, 0.003, goldC, { rot: [Math.PI / 2, 0, 0] }), TO([0, 0.04, 0.072], 0.02, 0.003, goldC, { rot: [Math.PI / 2, 0, 0] })], metal(), S({ cell: 0.0015, key: 'clasp' }));
    const cg = gem(glow ? '#5aff9a' : '#ff3a5a', 0.008); cg.position.set(0, 0.04, 0.078); g.add(cg);
    g.cape = { geo, base: geo.attributes.position.array.slice() }; return g; },
  capelet: c => { const g = G(); blob(g, [C([0, 0.04, 0.03], [0, -0.16, 0.03], 0.09, 0.2, c, { k: 0.02 }), C([0, 0.06, 0.03], [0, -0.2, 0.03], 0.075, 0.185, '#000', { sub: true, k: 0.01 }), B([0, -0.25, 0.03], [0.3, 0.07, 0.3], 0, '#000', { sub: true, k: 0.01 }), B([0, -0.05, 0.28], [0.3, 0.3, 0.13], 0, '#000', { sub: true, k: 0.02 })], satin(),
    S({ cell: 0.004, paint: (p, n, col) => { if (p.y < -0.155) col.set(goldC); if (Math.sin(Math.atan2(p.x, p.z - 0.03) * 18) > 0.85) col.multiplyScalar(0.85); }, key: 'capelet' + c })); return g; },
  fairywings: c => wingPair(c, 'fairy'), butterfly: c => wingPair(c, 'butterfly'), batwings: c => wingPair(c, 'bat'), feathers: c => wingPair(c, 'feather'), phoenix: c => wingPair(c, 'phoenix'),
  pack: c => { const g = G(); blob(g, [B([0, -0.13, -0.07], [0.12, 0.14, 0.06], 0.035, c, { k: 0.01 }), E([0, -0.04, -0.08], [0.125, 0.07, 0.065], darker(c, 0.85), { k: 0.01 }), B([0, -0.2, -0.13], [0.08, 0.05, 0.02], 0.015, darker(c, 0.9), { k: 0.008 }), ...[-1, 1].map(s => C([s * 0.07, 0.02, 0.02], [s * 0.08, -0.25, 0.04], 0.012, 0.012, darker(c, 0.6)))], fabric(),
    S({ cell: 0.004, paint: (p, n, col) => { if (Math.abs(Math.abs(p.x) - 0.04) < 0.008 && p.z < -0.1) col.set('#3a2414'); weave(col, p, 0.1); }, key: 'pack' + c }));
    blob(g, [CY([0, 0.04, -0.07], 0.045, 0.15, 0.04, '#4a6a3a', { rot: [0, 0, Math.PI / 2] })], fabric(), S({ cell: 0.004, paint: (p, n, col) => { if (Math.sin(p.x * 60) > 0.7) col.set('#c84a3a'); weave(col, p); }, key: 'bedroll' }));
    blob(g, [...[-1, 1].map(s => B([s * 0.04, -0.05, -0.138], [0.008, 0.01, 0.003], 0.002, goldC))], metal(), S({ cell: 0.0015, key: 'packbuckle' })); return g; },

  // ------------------------------------------------------------------ neck
  scarf: c => { const g = G(); const stripe = c === '#b8302a';
    blob(g, [TO([0, -0.005, 0.005], 0.07, 0.026, c, { rot: [0.12, 0, 0] }), TO([0, -0.03, 0.01], 0.075, 0.022, c, { rot: [0.25, 0, 0] }), C([0.045, -0.03, 0.07], [0.06, -0.12, 0.085], 0.024, 0.02, c, { k: 0.012 }), C([0.06, -0.12, 0.085], [0.055, -0.2, 0.09], 0.02, 0.018, c, { k: 0.01 }), C([0.03, -0.04, 0.075], [0.0, -0.14, 0.095], 0.022, 0.018, c, { k: 0.012 })], fabric({ sheen: 0.6 }),
      S({ cell: 0.003, paint: (p, n, col) => { if (stripe && Math.sin((p.y * 3 + Math.atan2(p.x, p.z) * 0.12) * 90) > 0.3) col.set('#f4ece0'); if (Math.sin(p.y * 700 + p.x * 300) > 0.5) col.multiplyScalar(0.86); }, key: 'scarf' + c }));
    const fr = []; for (const [bx, bz] of [[0.055, 0.09], [0.0, 0.095]]) for (let k = 0; k < 6; k++) fr.push({ pts: [[bx + (k - 2.5) * 0.006, -0.2 + (bx ? 0 : 0.06), bz], [bx + (k - 2.5) * 0.007, -0.23 + (bx ? 0 : 0.06), bz + 0.003]], r0: 0.002, r1: 0.0015, col: stripe ? '#f4ece0' : c });
    g.add(new THREE.Mesh(strandGeo(fr, { radial: 3, seg: 2 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))); return g; },
  kerchief: c => { const g = G(); blob(g, [TO([0, -0.01, 0.0], 0.075, 0.012, c, { rot: [0.25, 0, 0] }), E([0, -0.05, 0.075], [0.06, 0.05, 0.012], c, { rot: [-0.25, 0, 0], k: 0.02 }), C([0, -0.03, 0.08], [0, -0.1, 0.085], 0.03, 0.003, c, { k: 0.03 }), E([0, -0.015, 0.082], [0.016, 0.014, 0.012], c, { k: 0.006 })], fabric(),
    S({ cell: 0.0025, paint: (p, n, col) => { const [d] = cells(p.x * 90, p.y * 90, p.z * 90); if (d < 0.22) col.set('#fbf4ec'); weave(col, p); }, key: 'kerchief' + c })); return g; },
  bowtie: c => { const g = G(); blob(g, [...[-1, 1].map(s => E([s * 0.026, -0.012, 0.072], [0.026, 0.02, 0.008], c, { rot: [0, 0, s * 0.18], k: 0.008 })), E([0, -0.012, 0.075], [0.009, 0.011, 0.008], darker(c, 0.85), { k: 0.004 })], satin(),
    S({ cell: 0.0018, paint: (p, n, col) => { if (Math.sin(Math.abs(p.x) * 900) > 0.4) col.multiplyScalar(0.85); const [d] = cells(p.x * 220, p.y * 220, p.z * 220); if (d < 0.15) col.set('#e8d8ff'); }, key: 'bowtie' + c })); return g; },
  amulet: c => pendant(c, 'gem'), locket: c => pendant(c, 'heart'), medallion: c => pendant(c, 'coin'),
};
MODELS.amulet.slot = MODELS.locket.slot = 'neck';

// a fine chain around the neck and a pendant at the front
function pendant(c, kind) {
  const g = G(), chainC = kind === 'gem' ? silverC : c, links = [];
  const lg = new THREE.TorusGeometry(0.0036, 0.0011, 5, 10); for (let k = 0; k < 52; k++) { const a = k / 52 * Math.PI * 2, x = Math.sin(a) * 0.078, z = Math.cos(a) * 0.072 + 0.02, y = -0.035 - Math.max(0, Math.cos(a)) ** 3 * 0.07; links.push(placed(lg, x, y, z, a + Math.PI / 2, k % 2 ? Math.PI / 2 : 0, 0)); }
  const cm = merged(g, links, new THREE.MeshStandardMaterial({ color: chainC, metalness: 1, roughness: 0.25 })); cm.castShadow = false;
  const at = [0, -0.115, 0.098];
  if (kind === 'gem') { blob(g, [TO(at, 0.017, 0.0025, silverC, { rot: [Math.PI / 2, 0, 0] }), ...[0, 1, 2, 3].map(k => { const a = k * Math.PI / 2 + 0.78; return C([at[0] + Math.cos(a) * 0.017, at[1] + Math.sin(a) * 0.017, at[2]], [at[0] + Math.cos(a) * 0.011, at[1] + Math.sin(a) * 0.011, at[2] + 0.009], 0.0025, 0.0012, silverC); }), TO([0, -0.092, 0.095], 0.004, 0.0013, silverC, { rot: [0, 0, Math.PI / 2] })], metal(), S({ cell: 0.0008, key: 'claw' }));
    const gm = gem(c, 0.015, 0); gm.position.set(...at); gm.position.z += 0.003; gm.scale.set(1, 1.25, 0.75); g.add(gm); g.twinkle = gm; }
  if (kind === 'heart') blob(g, [E([-0.008, -0.112, 0.098], [0.012, 0.012, 0.006], c, { k: 0.004 }), E([0.008, -0.112, 0.098], [0.012, 0.012, 0.006], c, { k: 0.004 }), C([-0.01, -0.116, 0.098], [0, -0.132, 0.098], 0.007, 0.002, c, { k: 0.006 }), C([0.01, -0.116, 0.098], [0, -0.132, 0.098], 0.007, 0.002, c, { k: 0.006 }), TO([0, -0.098, 0.096], 0.004, 0.0013, c, { rot: [0, 0, Math.PI / 2] })], metal(),
    S({ cell: 0.0009, paint: (p, n, col) => { if (Math.abs(Math.hypot(p.x, p.y + 0.116) - 0.009) < 0.0008 && n.z > 0.5) col.multiplyScalar(0.6); }, key: 'locket' + c }));
  if (kind === 'coin') blob(g, [CY([0, -0.12, 0.098], 0.024, 0.0028, 0.0015, c, { rot: [Math.PI / 2, 0, 0] }), TO([0, -0.12, 0.1], 0.022, 0.0018, c, { rot: [Math.PI / 2, 0, 0] }), TO([0, -0.093, 0.097], 0.0045, 0.0014, c, { rot: [0, 0, Math.PI / 2] })], metal(),
    S({ cell: 0.0008, paint: (p, n, col) => { const r = Math.hypot(p.x, p.y + 0.12), a = Math.atan2(p.x, p.y + 0.12); if (n.z > 0.5) { if (r < 0.006 || (r < 0.016 && Math.abs(Math.sin(a * 6)) < 0.18) || Math.abs(r - 0.017) < 0.0012) col.multiplyScalar(0.62); } }, key: 'coin' + c }));
  return g;
}

// ------------------------------------------------------------------ wings
const wingTex = {};
function painted(kind, c) {
  const key = kind + c; if (wingTex[key]) return wingTex[key];
  return wingTex[key] = paintTex(256, 256, (x, w, h) => {
    x.beginPath();
    if (kind === 'fairy') { x.moveTo(4, h - 6); x.bezierCurveTo(w * 0.1, h * 0.3, w * 0.55, -h * 0.05, w * 0.97, h * 0.12); x.bezierCurveTo(w * 0.9, h * 0.55, w * 0.4, h * 0.85, 4, h - 6); }
    else { x.moveTo(4, h - 6); x.bezierCurveTo(w * 0.05, h * 0.25, w * 0.6, -h * 0.02, w * 0.96, h * 0.2); x.bezierCurveTo(w * 1.0, h * 0.45, w * 0.8, h * 0.7, w * 0.55, h * 0.72); x.bezierCurveTo(w * 0.35, h * 0.8, w * 0.15, h * 0.95, 4, h - 6); }
    x.closePath(); x.save(); x.clip();
    if (kind === 'fairy') { const g = x.createLinearGradient(0, h, w, 0); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.5, c); g.addColorStop(1, 'rgba(255,200,255,.85)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.6; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(4, h - 6); x.quadraticCurveTo(w * (0.2 + k * 0.05), h * (0.6 - k * 0.04), w * (0.3 + k * 0.08), h * (0.05 + k * 0.08)); x.stroke(); }
      for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(R(0, w), R(0, h), R(0.5, 1.8), 0, 7); x.fill(); } }
    else { x.fillStyle = '#ff8a20'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(4, h, 10, 4, h, w); g.addColorStop(0, '#c85a10'); g.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#1a1010'; x.lineWidth = 6; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(4, h - 6); x.quadraticCurveTo(w * (0.25 + k * 0.06), h * (0.55 - k * 0.05), w * (0.35 + k * 0.1), h * (0.05 + k * 0.1)); x.stroke(); }
      x.restore(); x.save(); x.lineWidth = 22; x.strokeStyle = '#1a1010'; x.stroke(); x.clip(); x.fillStyle = '#ffffff'; for (let k = 0; k < 30; k++) { const t = k / 30; x.beginPath(); x.arc(w * (0.1 + t * 0.85), h * (0.9 - t * 0.75) + Math.sin(k) * 4, 3, 0, 7); x.fill(); } }
    x.restore();
  });
}
function wingPair(c, kind) {
  const g = G(), wings = [];
  for (const s of [-1, 1]) {
    const h = G(); h.position.set(s * 0.05, 0, -0.06); g.add(h);
    // creature wings are built flat (span along x, trailing edge towards -z): stand them up on a person's back
    const up = grp(h); up.rotation.set(0, s * -0.3, s * 0.42, 'YXZ'); const fr = grp(up); fr.rotation.x = -1.25;
    if (kind === 'feather' || kind === 'phoenix') {
      const ph = kind === 'phoenix', fw = featherWing(fr, s, { span: 0.62, chord: 0.3, colors: ph ? ['#ffd040', '#ff8a20', '#ff4a10', '#ffe890'] : [c, '#ffffff', lighter(c, 0.95), '#e8e4f0'], emissive: ph ? '#ff6a10' : null, tag: kind, boneMat: furMat({ sheen: 1, emissive: ph ? '#ff6a10' : null, emissiveIntensity: 0.6 }) });
      fw.pose(0.55, 0.3, 0);
    } else if (kind === 'bat') { const mw = membraneWing(fr, s, { span: 0.4, color: c, vein: '#120a18', bone: '#1a1020' }); mw.pose(0.8, 0.2); }
    else {
      const mat = new THREE.MeshPhysicalMaterial({ map: painted(kind, c), transparent: true, alphaTest: 0.05, opacity: kind === 'fairy' ? 0.75 : 1, side: THREE.DoubleSide, roughness: 0.3, iridescence: kind === 'fairy' ? 1 : 0.2, iridescenceIOR: 1.4, sheen: 1, sheenColor: '#ffffff', emissive: kind === 'fairy' ? c : '#000', emissiveMap: kind === 'fairy' ? painted(kind, c) : null, emissiveIntensity: 0.6, depthWrite: kind !== 'fairy' });
      for (const [sz, ry, rz, y] of [[0.34, 0.25, -0.3, 0.02], [0.24, 0.3, -0.2, -0.04]]) { const geo = new THREE.PlaneGeometry(sz, sz, 6, 6); geo.translate(sz / 2, sz / 2, 0); if (s < 0) geo.scale(-1, 1, 1);
        const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * 0.12 * (1 + Math.sin(p.getY(i) * 12) * 0.1)); geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat); m.position.y = y; m.rotation.set(0, s * -ry, s * rz); if (y < 0) m.scale.y = -1; h.add(m); }
    }
    wings.push([h, s]);
  }
  if (kind === 'phoenix') { const n = 40, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.04, map: glowTex(), color: '#ffb040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; g.add(pts);
    const st = Array.from({ length: n }, () => [R(-0.6, 0.6), R(0, 1), R(-0.15, 0.05)]); g.tickWorn = (dt, t) => { st.forEach(([x, y0, z], i) => { const y = (y0 + t * 0.4) % 1; pos.set([x * (1 - y * 0.5), -0.2 + y * 0.6, z - y * 0.1], i * 3); }); geo.attributes.position.needsUpdate = true; }; }
  g.wings = wings; return g;
}

// ------------------------------------------------------------------ wands, turned on a lathe
const WANDS = {
  w_twig: { wood: '#8a6a44', dark: '#5a4028', rings: [], knob: true },
  w_willow: { wood: '#d8c8a0', dark: '#a89870', rings: [0.08], spiral: '#ffffff' },
  w_holly: { wood: '#8a3a24', dark: '#5a2014', rings: [0.07, 0.085], ember: true },
  w_ebony: { wood: '#1e1820', dark: '#0e0a10', rings: [0.06, 0.075, 0.09], ringCol: '#dcdce8' },
  w_candy: { wood: '#f8f0f0', dark: '#e8d8d8', candy: true, rings: [] },
  w_crystal: { crystal: true, rings: [0.07], ringCol: '#e8f4ff' },
};
const wandCache = {};
export function makeWand(it) {
  const id = (it && it.id) || 'w_twig', W = WANDS[id] || WANDS.w_willow, col = (it && it.color) || '#e8d8a0';
  const g = G(), L = 0.31;
  // profile: handle with a pommel and grip, then a long taper
  const prof = [[0.0, 0], [0.009, 0.002], [0.012, 0.01], [0.009, 0.02], [0.011, 0.03], [0.0115, 0.075], [0.009, 0.09], [0.0085, 0.11], [0.006, 0.2], [0.0035, L - 0.004], [0.0, L]];
  if (W.knob) prof.splice(6, 0, [0.0105, 0.15], [0.006, 0.16]);
  const pts = prof.map(([r, y]) => new THREE.Vector2(r * (W.crystal ? 1.1 : 1), y)), geo = wandCache[id] || (wandCache[id] = new THREE.LatheGeometry(pts, 14));
  let mat;
  if (W.crystal) mat = new THREE.MeshPhysicalMaterial({ color: '#c8f0ff', transmission: 0.7, roughness: 0.02, thickness: 0.01, ior: 1.6, clearcoat: 1, emissive: '#4ac0ff', emissiveIntensity: 0.45, iridescence: 0.6 });
  else { const tex = paintTex(64, 256, (x, w, h) => { x.fillStyle = W.wood; x.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(0,0,0,${R(0.05, 0.2)})`; x.lineWidth = R(0.5, 2); x.beginPath(); const xx = R(0, w); x.moveTo(xx, 0); for (let y = 0; y < h; y += 16) x.lineTo(xx + Math.sin(y * 0.05 + k) * 3, y); x.stroke(); }
      if (W.candy) { x.fillStyle = '#e8304a'; for (let k = -8; k < 20; k++) { x.beginPath(); x.moveTo(0, k * 18); x.lineTo(w, k * 18 + 30); x.lineTo(w, k * 18 + 38); x.lineTo(0, k * 18 + 8); x.fill(); } }
      if (W.spiral) { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; for (let k = -8; k < 20; k++) { x.beginPath(); x.moveTo(0, k * 22); x.lineTo(w, k * 22 + 40); x.stroke(); } }
      x.fillStyle = W.dark; x.fillRect(0, h * 0.62, w, h * 0.38); x.globalAlpha = 0.3; for (let y = h * 0.64; y < h; y += 5) { x.fillStyle = '#000'; x.fillRect(0, y, w, 1.5); } });
    mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: W.candy ? 0.25 : 0.5, clearcoat: W.candy || id === 'w_ebony' ? 1 : 0.4, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: '#ffffff' }); }
  const shaft = new THREE.Mesh(geo, mat); shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.03; shaft.castShadow = true; g.add(shaft);
  for (const y of W.rings) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0118, 0.0018, 6, 18), W.ringCol ? new THREE.MeshStandardMaterial({ color: W.ringCol, metalness: 1, roughness: 0.25 }) : new THREE.MeshStandardMaterial({ color: goldC, metalness: 1, roughness: 0.25 })); r.position.z = -0.03 + y; g.add(r); }
  if (W.ember) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.0, 0.3) })); e.position.set(0, 0.011, -0.03 + 0.05); g.add(e); }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.2) })); tip.position.z = L - 0.03; g.add(tip);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); halo.scale.setScalar(0.07); tip.add(halo);
  g.tip = tip; return g;
}

// ------------------------------------------------------------------ auras: particles that twinkle, drift and fade
const AURA_TEX = {};
function shapeTex(kind) {
  if (AURA_TEX[kind]) return AURA_TEX[kind];
  return AURA_TEX[kind] = paintTex(64, 64, (x, w) => {
    const c = w / 2; x.translate(c, c);
    if (kind === 'hearts') { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 18); x.bezierCurveTo(-30, -2, -16, -26, 0, -10); x.bezierCurveTo(16, -26, 30, -2, 0, 18); x.fill(); }
    else if (kind === 'snow') { x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineCap = 'round'; for (let k = 0; k < 6; k++) { x.save(); x.rotate(k * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -26); x.moveTo(0, -14); x.lineTo(-7, -21); x.moveTo(0, -14); x.lineTo(7, -21); x.stroke(); x.restore(); } }
    else if (kind === 'bubbles') { const g = x.createRadialGradient(0, 0, 18, 0, 0, 28); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.75, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 28, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(-9, -10, 6, 3.5, -0.7, 0, 7); x.fill(); }
    else { const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,255,255,.8)'); g.addColorStop(0.4, 'rgba(255,255,255,.15)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64);
      if (kind !== 'embers') { x.fillStyle = 'rgba(255,255,255,.9)'; for (const r of [0, Math.PI / 2]) { x.save(); x.rotate(r); x.beginPath(); x.ellipse(0, 0, 30, 1.6, 0, 0, 7); x.fill(); x.restore(); } } }
  });
}
export function makeAura(kind, c) {
  const n = kind === 'orbit' ? 3 : kind === 'bubbles' ? 26 : 70, trail = kind === 'orbit' ? 14 : 1, N = n * trail;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N), al = new Float32Array(N), cols = new Float32Array(N * 3);
  const base = new THREE.Color(c), white = new THREE.Color('#ffffff'), alt = new THREE.Color(c).offsetHSL(0.08, 0, 0.1);
  for (let i = 0; i < N; i++) { ph[i] = Math.random() * 6.28; const cc = base.clone().lerp(i % 3 === 0 ? white : alt, kind === 'embers' ? Math.random() * 0.6 : Math.random() * 0.5); cols.set([cc.r, cc.g, cc.b], i * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(sz, 1)); geo.setAttribute('phase', new THREE.BufferAttribute(ph, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(al, 1)); geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: kind === 'hearts' || kind === 'snow' || kind === 'bubbles' ? THREE.NormalBlending : THREE.AdditiveBlending, vertexColors: true,
    uniforms: { map: { value: shapeTex(kind === 'orbit' ? 'sparkles' : kind) }, uT: { value: 0 }, uTw: { value: kind === 'sparkles' || kind === 'orbit' ? 1 : 0.25 }, uS: { value: innerHeight * 0.5 * Math.min(2, devicePixelRatio || 1) } },
    vertexShader: `attribute float size; attribute float phase; attribute float alpha; varying float vA; varying vec3 vC; varying float vR; uniform float uT; uniform float uTw; uniform float uS;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); float tw = mix(1.0, 0.45 + 0.55 * abs(sin(uT * 3.0 + phase)), uTw); gl_PointSize = size * tw * uS / -mv.z; gl_Position = projectionMatrix * mv; vA = alpha; vC = color; vR = phase; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec3 vC; varying float vR;
      void main() { vec2 uv = gl_PointCoord - 0.5; float s = sin(vR), c = cos(vR); uv = mat2(c, -s, s, c) * uv * (vR > 3.0 ? 1.0 : 1.0) + 0.5; vec4 t = texture2D(map, uv); gl_FragColor = vec4(vC * t.rgb, t.a * vA); if (gl_FragColor.a < 0.01) discard; }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  const st = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, y: Math.random() * 2, r: 0.35 + Math.random() * 0.45, s: 0.3 + Math.random() * 0.7, w: R(0.6, 1.4) }));
  const hist = kind === 'orbit' ? st.map(() => []) : null, size0 = { sparkles: 0.15, hearts: 0.17, snow: 0.15, embers: 0.11, bubbles: 0.22, orbit: 0.34 }[kind] || 0.15;
  pts.tick = (dt, t, at) => { mat.uniforms.uT.value = t;
    st.forEach((s, i) => {
      if (kind === 'orbit') { const a = t * 1.5 + i * 2.094, p = [at.x + Math.cos(a) * 0.72, at.y + 1.05 + Math.sin(t * 2 + i) * 0.22, at.z + Math.sin(a) * 0.72], H = hist[i]; H.unshift(p); if (H.length > trail) H.pop();
        for (let k = 0; k < trail; k++) { const q = H[Math.min(k, H.length - 1)], j = i * trail + k; pos.set(q, j * 3); sz[j] = size0 * (1 - k / trail * 0.85); al[j] = k ? 0.6 * (1 - k / trail) : 1; } return; }
      const rise = kind === 'snow' ? -0.45 : kind === 'embers' ? 1.1 : kind === 'bubbles' ? 0.35 : 0.5; s.y += dt * s.s * rise; if (s.y > 2.1) s.y = 0; if (s.y < 0) s.y = 2.1; s.a += dt * 0.5 * s.w;
      const wob = kind === 'bubbles' || kind === 'hearts' ? Math.sin(t * 2 * s.w + s.a * 3) * 0.08 : kind === 'embers' ? Math.sin(t * 6 + i) * 0.03 : 0;
      pos.set([at.x + Math.cos(s.a) * s.r + wob, at.y + s.y, at.z + Math.sin(s.a) * s.r], i * 3);
      const life = s.y / 2.1, fade = kind === 'snow' ? Math.min(1, (1 - life) * 4, life * 6) : Math.min(1, life * 6, (1 - life) * 3);
      sz[i] = size0 * (kind === 'embers' ? 1 - life * 0.7 : kind === 'bubbles' ? 0.6 + 0.5 * Math.sin(i) ** 2 : 0.8 + 0.4 * Math.sin(i * 7) ** 2); al[i] = fade * (kind === 'bubbles' ? 0.8 : 1); });
    geo.attributes.position.needsUpdate = geo.attributes.size.needsUpdate = geo.attributes.alpha.needsUpdate = true; };
  return pts;
}
