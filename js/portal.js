// The Spell Portal: pick a spot on a shimmering map, spell 5 to 10 words (more for farther places), and a line of light
// appears in front of you, spins and curls into a ring, and fills with a live view of where you are going. Walk in.
import * as THREE from 'three';
import { toast, banner, fade, wait, ask, closePanel } from './ui.js';
import { SFX } from './audio.js';
import { spellRound, S as SPELL } from './spell.js';
import { openMap } from './map.js';
import { burst, flash, Lamp } from './fx.js';
import { IN as ROOM } from './interior.js';
import { ISLANDS } from './places.js';

let E, W, P, busy = false, cur = null;
const R = 1.25, Y0 = 1.45, N = 96;           // ring radius, ring centre height, points along the line

export function initPortal(e, w, p) { E = e; W = w; P = p; E.onUpdate(tick); }

// how many words a trip costs: 5 next door, 10 across the whole valley
export const portalWords = (x, z) => Math.round(5 + 5 * THREE.MathUtils.clamp((Math.hypot(x - P.pos.x, z - P.pos.z) - 30) / 300, 0, 1));

// can a portal land here?
export function portalCheck(x, z, dest) {
  if (dest) return Math.hypot(x - P.pos.x, z - P.pos.z) < 15 ? 'You are already there! It is just a few steps away.' : null;   // a quest spot: we always know a safe place to land
  if (Math.hypot(x, z) > 395) return 'The mountains are too steep there. Pick a spot closer to town.';
  const g = W.groundAt(x, z, 300), wa = W.waterAt(x, z);
  if (wa !== null && g < wa) return 'That spot is under water! Pick dry land, a bridge or the pier.';
  if (Math.hypot(x - P.pos.x, z - P.pos.z) < 15) return 'You are already there! Pick somewhere farther away.';
  return null;
}

function canOpen(free) {
  if (busy || SPELL.active || P.locked || document.body.classList.contains('cine')) return false;
  if (!free && cur && cur.dest.stay) { toast('The portal of the Lantern Watch is already open. Walk into it!'); return false; }
  if (ROOM.room) { toast('Portals only open outdoors. Step outside first!'); return false; }
  if (P.flying) { toast('Land first, then open a portal. (C or ▼ to land.)'); return false; }
  if (P.mountDef && P.mountDef.water) { toast('Hop out of the boat first (R), then open a portal.'); return false; }
  return true;
}
export function openPortal() { if (canOpen()) openMap(W, P, { portal: true, words: portalWords, check: portalCheck, onPick: d => go(d) }); }

// straight to a known place (a quest step, a person, a shop): no map, just say yes and spell.
// dest: { x, z, name, pin (a door), near (how far off to stand), face (which way they are looking), ground (not the sky island above) }
export const FAR = 40;                      // nearer than this, walking is quicker
export const tripWords = d => d && Math.hypot(d.x - P.pos.x, d.z - P.pos.z) > FAR ? portalWords(d.x, d.z) : 0;
export async function openPortalTo(dest) {
  if (!canOpen()) return; const n = portalWords(dest.x, dest.z), why = portalCheck(dest.x, dest.z, dest); if (why) { toast(why); return; }
  const c = await ask(`🌀 ${dest.name}`, `${Math.round(Math.hypot(dest.x - P.pos.x, dest.z - P.pos.z))} m away. Spell *${n} words* to open a portal there.`, ['🌀 Open a portal', 'Not now']);
  if (c === 0 && canOpen()) await go(dest);
}

// a portal somebody else pays for (the Lantern Watch). dest.at = the exact place to come out; onArrive / onClose tell the caller
export async function openFree(dest) { if (!canOpen(true)) return false; busy = true; closePanel(); if (cur) shut(cur, true); try { await openAt(dest); } finally { busy = false; } return true; }
export const portalReady = () => canOpen(true);
export const closeAny = () => { if (cur) shut(cur, true); };

async function go(dest) {
  busy = true; closePanel(); if (cur) shut(cur, true);
  const n = portalWords(dest.x, dest.z);
  const res = await spellRound({ n, title: '🌀 Spell Portal', scene: `Spell *${n} words* to open a portal to *${dest.name}*.` });
  if (res.quit) { toast('The portal magic fades away. Try again any time!'); busy = false; return; }
  await openAt(dest); busy = false;
}

// ---------------------------------------------------------------- where you come out
const lv = d => d.from ?? (d.ground ? 50 : 300);         // look for the ground from here: 50 is under the sky islands
function free(x, z, r, y = 300) { const v = { x, z }; W.collide(v, r, W.groundAt(x, z, y)); return Math.hypot(v.x - x, v.z - z) < 0.02; }
function nearestWall(x, z) {
  let best = null, bd = 1e9;
  for (const b of W.blockers) { if (b.hw > 40 || Math.abs(b.x - x) > 30 || Math.abs(b.z - z) > 30) continue;
    const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, cx = THREE.MathUtils.clamp(lx, -b.hw, b.hw), cz = THREE.MathUtils.clamp(lz, -b.hd, b.hd);
    const d = Math.hypot(lx - cx, lz - cz); if (d < bd) { bd = d; best = { d, x: b.x + cx * b.c + cz * b.s, z: b.z - cx * b.s + cz * b.c }; } }
  for (const c of W.circles) { const d = Math.hypot(x - c.x, z - c.z) - c.r; if (d < bd) { bd = d; best = { d, x: c.x + (x - c.x) / (d + c.r) * c.r, z: c.z + (z - c.z) / (d + c.r) * c.r }; } }
  return best;
}
function arrival(dest) {
  if (dest.at) return dest.at;
  const travel = Math.atan2(dest.x - P.pos.x, dest.z - P.pos.z), Y = lv(dest);
  if (wet(dest.x, dest.z, Y)) {                           // something in the water: the nearest steps, or the pier, or the lighthouse rock
    const spots = W.waterAt(dest.x, dest.z) > -0.7 ? [{ x: 0, z: 122, yaw: 0 }, { x: 97, z: 189, yaw: 0 }] : W.canalSteps;
    const s = spots.reduce((a, b) => Math.hypot(b.x - dest.x, b.z - dest.z) < Math.hypot(a.x - dest.x, a.z - dest.z) ? b : a); return { x: s.x, z: s.z, yaw: s.yaw };
  }
  if (dest.near) {                                        // a person or a thing: stand a little way off, in front of them if we know which way that is
    const f = dest.face ?? travel + Math.PI, y0 = W.groundAt(dest.x, dest.z, Y);
    for (const k of [1, 1.35, 1.8, 2.4, 3.3]) for (let a = 0; a < 12; a++) { const t = f + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * Math.PI / 6, r = dest.near * k, x = dest.x + Math.sin(t) * r, z = dest.z + Math.cos(t) * r;
      if (free(x, z, 0.6, Y) && !wet(x, z, Y) && Math.abs(W.groundAt(x, z, Y) - y0) < 2.2) return { x, z, yaw: Math.atan2(dest.x - x, dest.z - z) }; }
  }
  if (!dest.pin && !dest.ground) for (const I of ISLANDS) if (Math.hypot(dest.x - I.x, dest.z - I.z) < I.r + 4) {   // a sky island: near its edge, looking in at it
    const a = Math.atan2(P.pos.x - I.x, P.pos.z - I.z);
    for (let k = 0; k < 12; k++) for (const s of [1, -1]) { const t = a + s * k * 0.26, x = I.x + Math.sin(t) * I.r * 0.68, z = I.z + Math.cos(t) * I.r * 0.68; if (free(x, z, 0.8)) return { x, z, yaw: Math.atan2(I.x - x, I.z - z) }; }
  }
  const w = dest.pin ? nearestWall(dest.x, dest.z) : null;
  if (w && w.d < 7) {                                     // a building: stand a few steps out from its door, facing it
    let ax = dest.x - w.x, az = dest.z - w.z; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
    for (const k of [2.6, 3.4, 4.4, 1.8]) { const x = dest.x + ax * k, z = dest.z + az * k; if (free(x, z, 0.45, Y) && !wet(x, z, Y)) return { x, z, yaw: Math.atan2(-ax, -az) }; }
  }
  for (let r = 0; r <= 8; r += 1.5) for (let a = 0; a < 12; a++) { const t = travel + a * Math.PI / 6, x = dest.x + Math.sin(t) * r, z = dest.z + Math.cos(t) * r;
    if (free(x, z, 1.2, Y) && !wet(x, z, Y)) return { x, z, yaw: r ? Math.atan2(dest.x - x, dest.z - z) : travel }; if (!r) break; }
  return { x: dest.x, z: dest.z, yaw: travel };
}
const wet = (x, z, y = 300) => { const wa = W.waterAt(x, z); return wa !== null && W.groundAt(x, z, y) < wa; };

// ---------------------------------------------------------------- the portal itself
const DISK_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const DISK_FS = `uniform sampler2D map; uniform float open, t; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
  float a = atan(p.y, p.x);
  float tw = (1.0 - open) * 4.0 * (1.0 - r) + 0.06 * sin(t * 2.0 + r * 9.0) * (1.0 - r);
  vec2 q = vec2(cos(a + tw), sin(a + tw)) * r;
  vec3 img = texture2D(map, q * 0.5 + 0.5).rgb * 1.45 + vec3(0.015, 0.01, 0.03);
  float s = 0.5 + 0.5 * sin(a * 5.0 + r * 14.0 - t * 5.0);
  vec3 mag = mix(vec3(0.25, 0.08, 0.6), vec3(1.0, 0.75, 1.3), s * (1.0 - r * 0.6));
  float show = 1.0 - smoothstep(open * 1.25 - 0.3, open * 1.25, r);
  vec3 col = mix(mag, img, show);
  col += vec3(0.9, 0.6, 1.4) * smoothstep(0.78, 1.0, r) * (0.6 + 0.3 * sin(t * 6.0 + a * 3.0));
  gl_FragColor = vec4(col, clamp(open * 3.0, 0.0, 1.0));
}`;

function shape(k, grow) {          // the line (k = 0) curling into the ring (k = 1), spinning as it goes
  const e = k * k * (3 - 2 * k), spin = (1 - e) * (Math.PI / 2 + Math.PI * 2), c = Math.cos(spin), s = Math.sin(spin), pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, lx = (u - 0.5) * 3.0 * grow, ly = 0, cx = R * Math.sin(2 * Math.PI * (u - 0.5)), cy = -R * Math.cos(2 * Math.PI * (u - 0.5));
    const x = lx + (cx - lx) * e, y = ly + (cy - ly) * e; pts.push(new THREE.Vector3(x * c - y * s, Y0 + x * s + y * c, 0)); }
  return pts;
}
function tube(pts, r) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, r, 6, false); }

async function openAt(dest) {
  const arr = arrival(dest);
  // in front of you, wherever there is room
  let px = 0, pz = 0, ok = false;
  for (const a of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, Math.PI]) { const t = P.yaw + a; px = P.pos.x + Math.sin(t) * 3.2; pz = P.pos.z + Math.cos(t) * 3.2;
    if (free(px, pz, 1.3) && !wet(px, pz) && Math.abs(W.groundAt(px, pz, P.pos.y + 1) - P.pos.y) < 0.8) { ok = true; break; } }
  if (!ok) { px = P.pos.x + Math.sin(P.yaw) * 3.2; pz = P.pos.z + Math.cos(P.yaw) * 3.2; }
  const gy = P.swim ? P.pos.y + 0.2 : W.groundAt(px, pz, P.pos.y + 1);   // swimming: it opens right on the water
  P.locked = true; P.yaw = Math.atan2(px - P.pos.x, pz - P.pos.z); P.cam.yaw = P.yaw + Math.PI; P.cam.pitch = 0.18; P.cam.manual = 0;

  const g = new THREE.Group(); g.position.set(px, gy, pz); g.rotation.y = Math.atan2(P.pos.x - px, P.pos.z - pz); E.scene.add(g);
  const core = new THREE.Mesh(tube(shape(0, 0.01), 0.035), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 2.6), toneMapped: false }));
  const glow = new THREE.Mesh(core.geometry, new THREE.MeshBasicMaterial({ color: '#b48cff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1, 1, 1); g.add(core, glow);
  const big = isTouch() ? 320 : 512, rt = new THREE.WebGLRenderTarget(big, big, { type: THREE.HalfFloatType });
  const disk = new THREE.Mesh(new THREE.CircleGeometry(R - 0.02, 64), new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture }, open: { value: 0 }, t: { value: 0 } }, vertexShader: DISK_VS, fragmentShader: DISK_FS, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  disk.position.y = Y0; disk.visible = false; g.add(disk);
  // sparkles that circle the ring
  const SP = 46, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SP * 3), 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#e8d0ff', size: 0.12, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; g.add(sparks);
  const seeds = Array.from({ length: SP }, () => [Math.random() * 7, 0.3 + Math.random() * 0.9, Math.random()]);
  const lamp = new Lamp('#b48cff', 0, 9, 1.6); lamp.position.set(0, Y0, 0.6); g.add(lamp);
  // the camera that looks out of the far side
  const cam = new THREE.PerspectiveCamera(72, 1, 0.3, 700), ay = W.groundAt(arr.x, arr.z, lv(dest)), fx = Math.sin(arr.yaw), fz = Math.cos(arr.yaw);
  cam.position.set(arr.x - fx * 4.5, ay + 2.6, arr.z - fz * 4.5); cam.lookAt(arr.x + fx * 10, ay + 3.2, arr.z + fz * 10);

  cur = { g, core, glow, disk, sparks, seeds, lamp, rt, cam, arr, dest, t: 0, phase: 0, life: 0, frame: 0, ready: false };
  SFX.shield(); burst(new THREE.Vector3(px, gy + Y0, pz), ['#e8d0ff', '#b48cff', '#ffffff'], 26, 2.5, 0.8, 0.25, 0);
  await wait(3300);
  P.locked = false; if (cur) { cur.ready = true; toast(`The portal to <b>${dest.name}</b> is open. Walk into it!`, 5000); }
}
const isTouch = () => matchMedia('(pointer: coarse)').matches;

function tick(dt, t) {
  const c = cur; if (!c) return;
  c.t += dt; const T = c.t, d = c.disk.material.uniforms;
  // 0 to 0.7 s: the line of light grows; 0.7 to 2.1 s: it spins and curls into a ring; 2.1 to 3.3 s: the ring fills
  if (T < 2.15) { const grow = Math.min(1, T / 0.7), k = THREE.MathUtils.clamp((T - 0.7) / 1.4, 0, 1);
    const geo = tube(shape(k, Math.max(0.01, grow)), 0.035 + 0.01 * Math.sin(T * 20)); c.core.geometry.dispose(); c.core.geometry = geo; c.glow.geometry = geo;
    c.glow.scale.setScalar(1); c.lamp.intensity = 6 * grow;
    if (k > 0 && !c.chimed) { c.chimed = 1; SFX.cast(7); } }
  else { if (!c.disk.visible) { c.disk.visible = true; SFX.heal(); flash(c.g.position.clone().setY(c.g.position.y + Y0), '#c8a0ff', 40, 0.6); }
    d.open.value = Math.min(1, (T - 2.15) / 1.15); }
  d.t.value = t; c.glow.material.opacity = 0.3 + 0.12 * Math.sin(t * 5); if (T >= 2.15) c.lamp.intensity = 6 + Math.sin(t * 4) * 1.5;
  // sparkles
  const pa = c.sparks.geometry.attributes.position; c.sparks.material.opacity = Math.min(1, T / 1.5);
  for (let i = 0; i < c.seeds.length; i++) { const [a0, sp, f] = c.seeds[i], a = a0 + t * sp * (i % 2 ? 1 : -1), rr = R + 0.12 + Math.sin(t * 3 + i) * 0.1;
    pa.setXYZ(i, Math.cos(a) * rr, Y0 + Math.sin(a) * rr, Math.sin(t * 2 + f * 9) * 0.15); } pa.needsUpdate = true;
  // the view out of the far side (every frame on a laptop, every other frame on an iPad)
  if (c.disk.visible && (++c.frame % (isTouch() ? 2 : 1) === 0)) { const r = E.renderer, au = r.shadowMap.autoUpdate; c.g.visible = false; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(c.rt); r.render(E.scene, c.cam); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; c.g.visible = true; }
  if (!c.ready || c.entering) return;
  // walking in
  const dx = P.pos.x - c.g.position.x, dz = P.pos.z - c.g.position.z;
  if (Math.hypot(dx, dz) < 0.85 && Math.abs(P.pos.y - c.g.position.y) < 2) { enter(c); return; }
  c.life += dt; if ((c.life > 150 && !c.dest.stay) || Math.hypot(dx, dz) > 70 || ROOM.room) { shut(c); if (c.dest.onClose) c.dest.onClose(); else toast('The portal closed. You can open another any time!'); }
}

async function enter(c) {
  c.entering = true; P.locked = true; SFX.whoosh(); SFX.cast(9);
  await fade(true);
  shut(c, true); const a = c.arr;
  P.place(a.x, a.z, a.yaw, lv(c.dest)); P.cam.pitch = 0.3; P.cam.manual = 0;
  await wait(500); await fade(false);
  const at = new THREE.Vector3(P.pos.x, P.pos.y + 1.2, P.pos.z), own = !!c.dest.onArrive;
  burst(at, ['#e8d0ff', '#b48cff', '#ffffff', '#ffd977'], 50, 4, 1.0, 0.3, 1); flash(at, '#c8a0ff', own ? 8 : 30, 0.6); SFX.heal();
  if (!own) banner(c.dest.name, 'You stepped through the Spell Portal', '#d8b8ff', 2600);
  P.locked = false; P.save && P.save();
  if (c.dest.onArrive) c.dest.onArrive();
}

function shut(c, quiet) {
  if (cur === c) cur = null;
  if (!quiet) { SFX.close(); burst(c.g.position.clone().setY(c.g.position.y + Y0), ['#e8d0ff', '#b48cff'], 30, 3, 0.7, 0.25, 0); }
  c.g.removeFromParent(); c.lamp.free(); c.core.geometry.dispose(); c.core.material.dispose(); c.glow.material.dispose();
  c.disk.geometry.dispose(); c.disk.material.dispose(); c.sparks.geometry.dispose(); c.sparks.material.dispose(); c.rt.dispose();
}
export const _portal = () => cur;   // for tests
export const _arrival = d => arrival(d);
export const _openAt = d => openAt(d);   // for tests
