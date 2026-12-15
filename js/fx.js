// Little bits of light: bursts, spell bolts, fireworks, bubbles, beacons. Everything here runs on one ticker.
import * as THREE from 'three';
import { glowTex } from './build.js';

let scene = null; const live = new Set();
const GT = glowTex();
// Lamps: light sources that never change the number of real lights in the scene (adding a real light makes every
// material recompile, which froze the game for seconds). A small pool of real lights follows the closest lamps.
const lamps = new Set(), POOL = [], _w = new THREE.Vector3();
export class Lamp extends THREE.Object3D {
  constructor(color = '#ffffff', intensity = 1, distance = 0, decay = 2) { super(); this.color = new THREE.Color(color); this.intensity = intensity; this.distance = distance; this.decay = decay; this.isLamp = true; lamps.add(this); }
  free() { lamps.delete(this); this.removeFromParent(); }
}
function inScene(o) { while (o) { if (!o.visible) return false; if (o === scene) return true; o = o.parent; } return false; }
function placeLamps(cam) {
  const on = []; for (const l of lamps) { if (l.intensity <= 0 || !inScene(l)) continue; l.getWorldPosition(_w); l._d = _w.distanceToSquared(cam.position) / (1 + l.intensity * 0.2); l._p = _w.clone(); on.push(l); }
  on.sort((a, b) => a._d - b._d);
  POOL.forEach((r, i) => { const l = on[i]; if (!l) { r.intensity = 0; return; } r.position.copy(l._p); r.color.copy(l.color); r.intensity = l.intensity; r.distance = l.distance; r.decay = l.decay; });
}
export function initFX(E) { scene = E.scene; for (let i = 0; i < 5; i++) { const r = new THREE.PointLight('#ffffff', 0, 10, 1.5); scene.add(r); POOL.push(r); }
  E.onUpdate(() => placeLamps(E.camera));
  E.onUpdate((dt, t) => { for (const f of live) { let r; try { r = f(dt, t); } catch (e) { console.error('fx', e); r = false; } if (r === false) live.delete(f); } }); }
export const every = f => live.add(f);

function points(n, size, blending = THREE.AdditiveBlending, map = GT) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, depthWrite: false, blending, sizeAttenuation: true })); p.frustumCulled = false; scene.add(p); return p;
}
// a round burst of sparks
export function burst(at, color = '#ffd890', n = 60, speed = 6, life = 1.1, size = 0.35, gravity = 3) {
  const p = points(n, size), pos = p.geometry.attributes.position, col = p.geometry.attributes.color, v = [], c = new THREE.Color(color), C = Array.isArray(color) ? color.map(x => new THREE.Color(x)) : null;
  for (let i = 0; i < n; i++) { const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.5 + Math.random() * 0.5)); v.push(d); pos.setXYZ(i, at.x, at.y, at.z); const cc = C ? C[i % C.length] : c; col.setXYZ(i, cc.r, cc.g, cc.b); }
  let t = 0; every(dt => { t += dt; const k = Math.max(0, 1 - t / life);
    for (let i = 0; i < n; i++) { v[i].y -= gravity * dt; v[i].multiplyScalar(1 - dt * 1.2); pos.setXYZ(i, pos.getX(i) + v[i].x * dt, pos.getY(i) + v[i].y * dt, pos.getZ(i) + v[i].z * dt); }
    pos.needsUpdate = true; p.material.opacity = k; if (t > life) { p.removeFromParent(); p.geometry.dispose(); return false; } });
}
// a bolt of light that flies from a to b (resolves when it lands)
export function bolt(a, b, color = '#a8d8ff', dur = 0.45, size = 0.9) {
  return new Promise(res => {
    const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); head.scale.setScalar(size); scene.add(head);
    const light = new Lamp(color, 8, 10, 1.5); scene.add(light);
    const trail = points(40, size * 0.45), tp = trail.geometry.attributes.position, tc = trail.geometry.attributes.color, c = new THREE.Color(color); for (let i = 0; i < 40; i++) { tc.setXYZ(i, c.r, c.g, c.b); tp.setXYZ(i, a.x, a.y, a.z); }
    let t = 0, k = 0; const P = new THREE.Vector3();
    every(dt => { t += dt; const f = Math.min(1, t / dur); P.lerpVectors(a, b, f); P.y += Math.sin(f * Math.PI) * 0.8; head.position.copy(P); light.position.copy(P);
      tp.setXYZ(k++ % 40, P.x + (Math.random() - 0.5) * 0.2, P.y + (Math.random() - 0.5) * 0.2, P.z + (Math.random() - 0.5) * 0.2); tp.needsUpdate = true;
      if (f >= 1) { head.removeFromParent(); light.free(); setTimeout(() => trail.removeFromParent(), 300); burst(b, color, 50, 5, 0.8, 0.4, 1); res(); return false; } });
  });
}
// a flash of light somewhere (a hit, a spell landing)
export function flash(at, color = '#ffffff', power = 30, dur = 0.4) { const l = new Lamp(color, power, 18, 1.4); l.position.copy(at); scene.add(l); let t = 0; every(dt => { t += dt; l.intensity = power * Math.max(0, 1 - t / dur); if (t > dur) { l.free(); return false; } }); }
// a shimmering dome (a shield)
export function dome(at, color = '#8ad8ff', r = 1.3) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(at); scene.add(m); m.tick = t => { m.material.opacity = 0.18 + Math.sin(t * 6) * 0.06; }; every((dt, t) => { if (!m.parent) return false; m.tick(t); }); return m; }

// fireworks: a rocket climbs, then bursts. size 1..6
const FW = [['#ff5a7a', '#ffd0e0'], ['#ffd040', '#fff2b0'], ['#5ad0ff', '#d0f4ff'], ['#7aff8a', '#e0ffe0'], ['#c08aff', '#f0e0ff'], ['#ff8a3a', '#ffe0b0']];
export function rocket(from, height = 40, kind = 0, onBang) {
  const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: '#ffe0a0', blending: THREE.AdditiveBlending, depthWrite: false })); p.scale.setScalar(0.8); p.position.copy(from); scene.add(p);
  const vx = (Math.random() - 0.5) * 3, vz = (Math.random() - 0.5) * 3; let t = 0; const T = 1.2 + Math.random() * 0.5;
  every(dt => { t += dt; p.position.x += vx * dt; p.position.z += vz * dt; p.position.y = from.y + height * Math.sin(Math.min(1, t / T) * Math.PI / 2);
    if (Math.random() < 0.7) burst(p.position, '#ffb060', 2, 1, 0.5, 0.25, 2);
    if (t >= T) { p.removeFromParent(); const c = FW[(kind + (Math.random() * 6 | 0)) % 6]; burst(p.position, c, 160, 14, 2.2, 1.1, 2.5); if (Math.random() < 0.5) burst(p.position, c[1], 60, 6, 1.6, 0.8, 1); flash(p.position, c[0], 60, 0.8); onBang && onBang(p.position.clone()); return false; } });
}
// soap bubbles drifting up
export function bubbles(at, n = 18) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 + Math.random() * 0.15, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0, iridescence: 1, iridescenceIOR: 1.3, transparent: true, opacity: 0.5, thickness: 0.05 })); m.position.set(at.x + (Math.random() - 0.5), at.y + 1.3 + Math.random(), at.z + (Math.random() - 0.5)); scene.add(m);
  const v = new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8); let t = 0, L = 3 + Math.random() * 3; every((dt, tt) => { t += dt; m.position.addScaledVector(v, dt); m.position.x += Math.sin(tt * 2 + i) * dt * 0.3; if (t > L) { m.removeFromParent(); burst(m.position, '#ffffff', 8, 1.5, 0.4, 0.15, 0); return false; } }); } }

// a glowing pillar that marks where to go (quest beacons, collectibles)
export function beacon(color = '#ffd977', h = 30) {
  const g = new THREE.Group();
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, h, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); col.position.y = h / 2; g.add(col);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; g.add(ring);
  every((dt, t) => { if (!g.parent) return false; ring.scale.setScalar(1 + (t % 1.5) * 0.5); ring.material.opacity = 0.6 * (1 - (t % 1.5) / 1.5); col.material.opacity = 0.14 + Math.sin(t * 3) * 0.05; });
  return g;
}
// a floating thing you can pick up: an emoji or letter on a glowing disc that bobs and spins
export function pickup(text, color = '#ffd977', size = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  const em = /\p{Extended_Pictographic}/u.test(text); x.font = em ? '84px "Apple Color Emoji","Segoe UI Emoji",sans-serif' : '700 92px "Cinzel Decorative", Cinzel, Georgia, serif';
  if (!em) { x.shadowColor = color; x.shadowBlur = 18; x.fillStyle = '#fff8e0'; } x.fillText(text, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.setScalar(1.1 * size); g.add(s);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); halo.scale.setScalar(2.4 * size); g.add(halo);
  const base = { y: 0 }; g.userData.base = base;
  every((dt, tt) => { if (!g.parent) return false; s.position.y = halo.position.y = Math.sin(tt * 2.2 + g.id) * 0.18; halo.material.opacity = 0.6 + Math.sin(tt * 4 + g.id) * 0.2; });
  return g;
}
