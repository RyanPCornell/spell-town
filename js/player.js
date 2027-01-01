// You: moving, jumping, swimming, riding and flying, the camera that follows you, food effects, and your pet.
import * as THREE from 'three';
import { G, save } from './save.js';
import { ITEMS } from './items.js';
import { MOUNTS, PETS } from './mounts.js';
import { animateWorn, makeAura } from './look.js';
import { SFX } from './audio.js';
import { $, stick, pad, touch, toast } from './ui.js';
import { glowTex } from './build.js';

export const keys = {};
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

export function makePlayer(E, W, avatar) {
  const { scene, camera } = E, THREEv = new THREE.Vector3();
  const root = new THREE.Group(); scene.add(root); root.add(avatar);
  const U = avatar.userData, A = U.A;
  const P = { root, avatar, pos: root.position, yaw: 0, vy: 0, air: false, swim: false, flying: false, mount: null, mountDef: null, scale: 1, locked: false, speed: 0,
    cam: { yaw: Math.PI, pitch: 0.32, dist: 6.5, manual: 0 }, effects: {}, lookAt: null, frozen: false };
  const start = G.pos || { x: 0, z: 30, yaw: Math.PI };
  P.pos.set(start.x, W.groundAt(start.x, start.z, 200), start.z); P.yaw = start.yaw || Math.PI; P.cam.yaw = P.yaw + Math.PI;

  // ---------------- camera input: drag to look around, wheel or pinch to zoom
  const cv = E.renderer.domElement; const ptrs = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d0 = Math.hypot(a.x - b.x, a.y - b.y); p.x = e.clientX; p.y = e.clientY; const [c, d] = [...ptrs.values()]; const d1 = Math.hypot(c.x - d.x, c.y - d.y); P.cam.dist = THREE.MathUtils.clamp(P.cam.dist * (d0 / d1), 2.2, 30); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    P.cam.yaw -= dx * 0.006; P.cam.pitch = THREE.MathUtils.clamp(P.cam.pitch + dy * 0.004, -0.35, 1.35); P.cam.manual = 2.5; });
  const up = e => { ptrs.delete(e.pointerId); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { P.cam.dist = THREE.MathUtils.clamp(P.cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 2.2, 30); }, { passive: true });
  const btn = (id, k) => { const b = $(id); b.addEventListener('pointerdown', e => { e.stopPropagation(); keys[k] = true; }); const off = () => keys[k] = false; b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); };
  btn('#bJump', 'Space'); btn('#bUp', 'Space'); btn('#bDown', 'KeyC');

  // ---------------- glow (food effect) and the pet
  const glow = new THREE.PointLight('#ffd890', 0, 9, 1.5); glow.position.y = 1.4; root.add(glow);
  const wandLight = new THREE.PointLight('#c8d8ff', 1.2, 5, 1.8); scene.add(wandLight);
  let pet = null, petPos = new THREE.Vector3(), petAir = false;
  P.setPet = id => { if (pet) { pet.removeFromParent(); pet = null; } const it = ITEMS[id]; if (!it) return; const f = PETS[it.pet]; if (!f) return; pet = f(it); scene.add(pet); petPos.copy(P.pos).add(new THREE.Vector3(1, 0, 1)); pet.position.copy(petPos); };
  // the mount
  // in the saddle: knees apart and down, one leg on each side
  const aQ = new THREE.Quaternion(), aP = new THREE.Quaternion(), aE = new THREE.Euler();
  function astride() { const h = U.vrm.humanoid; root.updateWorldMatrix(true, false); avatar.updateWorldMatrix(true, true); for (const s of [1, -1]) { const b = h.getRawBoneNode(s > 0 ? 'leftUpperLeg' : 'rightUpperLeg'); if (!b) continue; b.parent.getWorldQuaternion(aP); const R = avatar.getWorldQuaternion(new THREE.Quaternion()); aQ.setFromEuler(aE.set(0.55, s * 0.95, 0, 'YXZ')); aQ.premultiply(R).multiply(R.invert()); b.quaternion.premultiply(aP.clone().invert().multiply(aQ).multiply(aP)); b.updateWorldMatrix(false, true); } }
  P.setMount = (id, quiet) => {
    if (P.mount) { P.mount.removeFromParent(); P.mount = null; P.mountDef = null; A.act = null; avatar.position.set(0, 0, 0); avatar.rotation.set(0, 0, 0); P.flying = false; document.body.classList.remove('flying'); }
    if (!id) { save(); return; }
    const it = ITEMS[id], def = MOUNTS[it.mount]; if (!def) return;
    if (def.water && W.waterAt(P.pos.x, P.pos.z) === null) { toast('The boat only goes on water. Walk to the harbor pier or the canal and try again.'); return; }
    const m = def.make(it); root.add(m); P.mount = m; P.mountDef = def; P.mountId = id;
    if (!quiet) { SFX.whoosh(); if (/horse|pony|unicorn|stag/.test(it.mount)) SFX.neigh(); if (it.mount === 'hippogriff' || it.mount === 'dragon') SFX.flap(); }
  };
  P.dismount = () => { const id = P.mountId; P.setMount(null); G.equip.mount = null; P.mountId = null; save(); return id; };

  // ---------------- food effects
  let trail = null;
  P.effect = (fx, dur, name) => {
    P.effects[fx] = { t: dur, name };
    if (fx === 'rainbow' && !trail) { trail = rainbowTrail(scene); }
    if ((fx === 'sparkle' || fx === 'hearts' || fx === 'fire' || fx === 'cool') && !P.effects[fx].aura) { const a = makeAura({ sparkle: 'sparkles', hearts: 'hearts', fire: 'embers', cool: 'snow' }[fx], { sparkle: '#ffe8a0', hearts: '#ff7ab0', fire: '#ff8a3a', cool: '#e8f4ff' }[fx]); scene.add(a); P.effects[fx].aura = a; }
    if (fx === 'ghost') setGhost(true);
  };
  function setGhost(on) { U.model.traverse(m => { if (!m.isMesh) return; (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { mt.transparent = on || mt.userData.wasT; mt.opacity = on ? 0.35 : 1; if (mt.uniforms?.opacity) mt.uniforms.opacity.value = mt.opacity; }); }); }
  function effectsHUD() { const box = $('#effects'); const list = Object.entries(P.effects).filter(([k, v]) => v.t > 0); box.innerHTML = list.map(([k, v]) => `<div>${v.name || k} · ${Math.ceil(v.t)}s</div>`).join(''); }
  let effT = 0;

  // ---------------- per frame
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3(), prev = new THREE.Vector3(), camT = new THREE.Vector3(), camP = new THREE.Vector3();
  let stepT = 0, landed = true, jumpHeld = false;
  P.update = (dt, t) => {
    // effects tick
    for (const k in P.effects) { const e = P.effects[k]; e.t -= dt; if (e.aura) e.aura.tick(dt, t, P.pos); if (e.t <= 0) { if (e.aura) e.aura.removeFromParent(); if (k === 'ghost') setGhost(false); delete P.effects[k]; } }
    effT -= dt; if (effT < 0) { effT = 1; effectsHUD(); }
    const fx = P.effects, def = P.mountDef;
    const targetScale = fx.giant ? 2.3 : fx.tiny ? 0.38 : 1; P.scale += (targetScale - P.scale) * Math.min(1, dt * 3); avatar.scale.setScalar(P.scale);
    glow.intensity += ((fx.glow ? 6 : fx.cozy ? 1.2 : 0) - glow.intensity) * Math.min(1, dt * 3);
    if (U.aura) U.aura.tick(dt, t, P.pos);

    // input
    let ix = 0, iz = 0;
    if (!P.locked && !document.body.classList.contains('spelling')) { if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (stick.on) { ix += stick.x; iz -= stick.y; }
      if (pad.f) iz += pad.f; if (pad.t) { P.cam.yaw -= pad.t * dt * 2.1; P.cam.manual = Math.max(P.cam.manual || 0, 0.35); } }
    const mag = Math.min(1, Math.hypot(ix, iz));
    fwd.set(Math.sin(P.cam.yaw + Math.PI), 0, Math.cos(P.cam.yaw + Math.PI)); right.set(-fwd.z, 0, fwd.x);
    move.copy(fwd).multiplyScalar(iz).addScaledVector(right, ix); if (move.lengthSq() > 1e-4) move.normalize();
    const sprint = !P.locked && (keys.ShiftLeft || keys.ShiftRight) && !P.flying;
    let sp = def ? def.speed : (sprint ? 8.4 : 5.4);
    if (fx.speed) sp *= 1.6; if (fx.giant) sp *= 1.4; if (fx.tiny) sp *= 0.6;
    const water = W.waterAt(P.pos.x, P.pos.z), ground = W.groundAt(P.pos.x, P.pos.z, P.pos.y);
    P.swim = !P.flying && !(def && def.water) && water !== null && ground < water - 1.0 && P.pos.y < water - 0.3;
    if (P.swim) sp = (fx.swim ? 6.5 : 3.4);
    const wantSpeed = sp * mag; P.speed += (wantSpeed - P.speed) * Math.min(1, dt * (def ? 3 : 8));
    prev.copy(P.pos);
    if (mag > 0.05) { const want = Math.atan2(move.x, move.z); let d = want - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yaw += d * Math.min(1, dt * (def ? 5 : 12)); }
    const dirx = Math.sin(P.yaw), dirz = Math.cos(P.yaw);
    if (mag > 0.05 || P.speed > 0.1) { P.pos.x += dirx * P.speed * dt; P.pos.z += dirz * P.speed * dt; }

    // vertical: flying, swimming, walking
    const jump = !P.locked && keys.Space, down = !P.locked && (keys.KeyC || keys.ControlLeft || (P.flying && (keys.ShiftLeft || keys.ShiftRight)));
    if (def && def.fly) {
      if (!P.flying && jump && !jumpHeld) { P.flying = true; P.vy = 6; SFX.flap(); document.body.classList.add('flying'); }
      if (P.flying) { const tv = jump ? 9 : down ? -10 : 0; P.vy += (tv - P.vy) * Math.min(1, dt * 3); P.pos.y += P.vy * dt; const ceil = (def.ceil || 200); if (P.pos.y > ceil) P.pos.y = ceil;
        const g2 = W.groundAt(P.pos.x, P.pos.z, P.pos.y); if (P.pos.y <= g2 + 0.05) { P.pos.y = g2; if (down || P.vy < 0) { P.flying = false; document.body.classList.remove('flying'); SFX.land(); } } }
    }
    if (!P.flying) {
      const g2 = W.groundAt(P.pos.x, P.pos.z, P.pos.y + 1.5);
      if (P.swim) { P.pos.y += ((water - 1.15) - P.pos.y) * Math.min(1, dt * 4); P.vy = 0; P.air = false; if (jump && !jumpHeld) { P.vy = 5; P.pos.y = water - 0.6; P.air = true; } }
      else if (def && def.water) { P.pos.y = water + 0.05; }
      else {
        if (!P.air && jump && !jumpHeld && !(def && !def.fly && def.speed < 5)) { P.vy = (fx.moonjump ? 13 : fx.jump ? 10 : 7.2) * (def ? 1.1 : 1); P.air = true; SFX.jump(); }
        const grav = fx.float || fx.moonjump ? 7 : 20; P.vy -= grav * dt; if ((fx.float) && P.vy < -2.5) P.vy = -2.5;
        P.pos.y += P.vy * dt;
        if (P.pos.y <= g2) { if (P.air && P.vy < -6) SFX.land(); P.pos.y = g2; P.vy = 0; P.air = false; }
        else if (P.pos.y > g2 + 0.25) P.air = true;
      }
      // step limit: you cannot walk up walls (but you can climb out of the canal)
      const rise = g2 - prev.y; if (rise > (P.swim ? 2.4 : def ? 1.6 : 1.3) && !P.flying && P.pos.y < g2 + 0.1) { P.pos.x = prev.x; P.pos.z = prev.z; P.pos.y = Math.max(prev.y, W.groundAt(prev.x, prev.z, prev.y)); }
    }
    if (def && def.water && W.waterAt(P.pos.x, P.pos.z) === null) { P.pos.x = prev.x; P.pos.z = prev.z; }
    W.collide(P.pos, def ? 0.9 : 0.35 * P.scale, P.pos.y);
    const r = Math.hypot(P.pos.x, P.pos.z); if (r > 420) { P.pos.x *= 420 / r; P.pos.z *= 420 / r; }
    jumpHeld = jump;
    root.rotation.y = P.yaw;

    // animation
    const moving = P.speed > 0.4;
    if (def) { A.act = def.sit === 'broom' || !def.stand ? 'Sitting_Idle_Loop' : 'Idle_Loop'; avatar.position.set(0, P.mount.seat - (def.stand ? 0 : def.sit === 'ride' ? 0.31 : 0.42) * P.scale, def.sit === 'ride' ? 0.16 : 0);
      P.mount.flying = P.flying; P.mount.tick(dt, t, P.speed); if (P.flying) { P.mount.rotation.x = -P.vy * 0.03; avatar.rotation.x = P.mount.rotation.x; } else { P.mount.rotation.x *= 0.9; avatar.rotation.x = P.mount.rotation.x; } }
    else if (P.swim) A.act = moving ? 'Swim_Fwd_Loop' : 'Swim_Idle_Loop';
    else if (P.air) A.act = 'Jump_Loop';
    else if (A.dance) A.act = 'Dance_Loop';
    else A.act = moving ? (P.speed > 7 ? 'Sprint_Loop' : P.speed > 3 ? 'Jog_Fwd_Loop' : 'Walk_Loop') : null;
    if (A.cast > 0) A.act = null;
    if (moving) A.dance = false;
    avatar.tick(dt, t); if (def && def.sit === 'ride') astride();
    U.seated = !!(def && !def.stand); animateWorn(avatar, dt, t, P.speed, P.flying);
    if (!def && !P.air && moving && !P.swim) { stepT -= dt * P.speed; if (stepT < 0) { stepT = 1.6; SFX.step(); } }
    if (U.wandTip) { U.wandTip.getWorldPosition(wandLight.position); if (!(A.cast > 0)) { const dx = camera.position.x - P.pos.x, dz = camera.position.z - P.pos.z, L = Math.hypot(dx, dz) || 1; wandLight.position.set(P.pos.x + dx / L * 0.9, P.pos.y + 1.4 * P.scale, P.pos.z + dz / L * 0.9); } wandLight.intensity = A.cast > 0 ? 4 : 0.8; }  // the wand's glow, held low, would sit against the legs: between casts it softly lights you from the camera's side

    // pet
    if (pet) { const behind = THREEv.set(P.pos.x - dirx * 1.6 + dirz * 0.9, P.pos.y, P.pos.z - dirz * 1.6 - dirx * 0.9); const d = petPos.distanceTo(behind);
      const flies = pet.flies; const py = flies ? P.pos.y + 1.6 + Math.sin(t * 2) * 0.2 : W.groundAt(petPos.x, petPos.z, P.pos.y + 1);
      if (d > 30) petPos.copy(behind); else petPos.lerp(behind, Math.min(1, dt * (d > 4 ? 3 : 1.5)));
      petPos.y += (py - petPos.y) * Math.min(1, dt * 6);
      const vx = behind.x - pet.position.x, vz = behind.z - pet.position.z; if (Math.hypot(vx, vz) > 0.3) pet.rotation.y = Math.atan2(vx, vz);
      pet.position.copy(petPos); pet.tick(dt, t, Math.min(8, d * 2), flies && (P.flying || true)); }
    if (trail) { trail.tick(dt, P.pos, !!fx.rainbow); }

    // camera
    if (P.cam.manual > 0) P.cam.manual -= dt; else if (moving && !P.lookAt) { let d = (P.yaw + Math.PI) - P.cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.cam.yaw += d * Math.min(1, dt * 1.2); }
    const big = def ? (P.flying ? 1.8 : 1.3) : 1;
    if (P.lookAt) { camT.lerp(P.lookAt.target, Math.min(1, dt * 3)); camP.lerp(P.lookAt.pos, Math.min(1, dt * 2.5)); camera.position.copy(camP); camera.lookAt(camT); return; }
    camT.set(P.pos.x, P.pos.y + (def ? P.mount.seat + 0.8 : 1.35) * (def ? 1 : P.scale), P.pos.z);
    const dist = P.cam.dist * big * (P.scale > 1.5 ? 1.7 : 1);
    let cx = camT.x + Math.sin(P.cam.yaw) * Math.cos(P.cam.pitch) * dist, cy = camT.y + Math.sin(P.cam.pitch) * dist, cz = camT.z + Math.cos(P.cam.yaw) * Math.cos(P.cam.pitch) * dist;
    // pull in if a building is between us and the camera
    let k = 1; for (let s = 1; s <= 8; s++) { const f = s / 8, x = camT.x + (cx - camT.x) * f, y = camT.y + (cy - camT.y) * f, z = camT.z + (cz - camT.z) * f; if (insideSolid(W, x, y, z)) { k = Math.max(0.15, (s - 1) / 8); break; } }
    cx = camT.x + (cx - camT.x) * k; cy = camT.y + (cy - camT.y) * k; cz = camT.z + (cz - camT.z) * k;
    cy = Math.max(cy, W.groundAt(cx, cz, cy) + 0.5);
    if (W.camBox) { const c = W.camBox(camT.x, camT.y, camT.z, cx, cy, cz); if (c) [cx, cy, cz] = c; }
    camP.set(cx, cy, cz); camera.position.lerp(camP, Math.min(1, dt * 10)); camera.lookAt(camT);
  };
  P.snapCamera = () => { P.cam.yaw = P.yaw + Math.PI; P.lookAt = null; };
  P.place = (x, z, yaw, from = 300) => { P.pos.set(x, W.groundAt(x, z, from), z);   // from: 50 = the ground, even under a sky island
    if (yaw !== undefined) P.yaw = yaw; P.cam.yaw = P.yaw + Math.PI; P.vy = 0; if (pet) petPos.set(x + 1, P.pos.y, z + 1); camera.position.set(x, P.pos.y + 4, z + 6); };
  P.save = () => { if (W.inside) return; G.pos = { x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), yaw: +P.yaw.toFixed(2) }; save(); };
  if (G.equip.pet) P.setPet(G.equip.pet);
  if (G.equip.mount) P.setMount(G.equip.mount, true);
  return P;
}
function insideSolid(W, x, y, z) { const C = W.grid.C, list = W.grid.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!list) return false;
  for (const b of list) { if (y > b.h) continue; const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; if (Math.abs(lx) < b.hw && Math.abs(lz) < b.hd) return true; } return false; }

function rainbowTrail(scene) {
  const n = 200, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), life = new Float32Array(n);
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.5, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  let k = 0, acc = 0; const col = new THREE.Color();
  return { tick(dt, at, on) { acc += dt; if (on && acc > 0.02) { acc = 0; for (let j = 0; j < 3; j++) { col.setHSL(((performance.now() / 1000 * 0.5) + j * 0.1) % 1, 1, 0.6); p.set([at.x + (Math.random() - 0.5) * 0.3, at.y + 0.3 + j * 0.25, at.z + (Math.random() - 0.5) * 0.3], k * 3); c.set([col.r, col.g, col.b], k * 3); life[k] = 2; k = (k + 1) % n; } }
    for (let i = 0; i < n; i++) { if (life[i] > 0) { life[i] -= dt; c[i * 3] *= 0.985; c[i * 3 + 1] *= 0.985; c[i * 3 + 2] *= 0.985; } else p[i * 3 + 1] = -999; }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; } };
}
