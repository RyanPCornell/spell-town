// VRM characters (made in VRoid Studio) driven by the Quaternius Universal Animation Library.
// The UAL clips are authored on a UE-style skeleton; we retarget them onto the VRM's
// normalized humanoid bones, so any VRoid model walks, sits, talks and casts with the same clips.
import { ART } from './cfg.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

// UE (UAL) bone -> VRM humanoid bone
const MAP = {
  pelvis: 'hips', spine_01: 'spine', spine_02: 'chest', spine_03: 'upperChest', neck_01: 'neck', Head: 'head',
  clavicle_l: 'leftShoulder', upperarm_l: 'leftUpperArm', lowerarm_l: 'leftLowerArm', hand_l: 'leftHand',
  clavicle_r: 'rightShoulder', upperarm_r: 'rightUpperArm', lowerarm_r: 'rightLowerArm', hand_r: 'rightHand',
  thigh_l: 'leftUpperLeg', calf_l: 'leftLowerLeg', foot_l: 'leftFoot', ball_l: 'leftToes',
  thigh_r: 'rightUpperLeg', calf_r: 'rightLowerLeg', foot_r: 'rightFoot', ball_r: 'rightToes',
  thumb_01_l: 'leftThumbMetacarpal', thumb_02_l: 'leftThumbProximal', thumb_03_l: 'leftThumbDistal',
  index_01_l: 'leftIndexProximal', index_02_l: 'leftIndexIntermediate', index_03_l: 'leftIndexDistal',
  middle_01_l: 'leftMiddleProximal', middle_02_l: 'leftMiddleIntermediate', middle_03_l: 'leftMiddleDistal',
  ring_01_l: 'leftRingProximal', ring_02_l: 'leftRingIntermediate', ring_03_l: 'leftRingDistal',
  pinky_01_l: 'leftLittleProximal', pinky_02_l: 'leftLittleIntermediate', pinky_03_l: 'leftLittleDistal',
  thumb_01_r: 'rightThumbMetacarpal', thumb_02_r: 'rightThumbProximal', thumb_03_r: 'rightThumbDistal',
  index_01_r: 'rightIndexProximal', index_02_r: 'rightIndexIntermediate', index_03_r: 'rightIndexDistal',
  middle_01_r: 'rightMiddleProximal', middle_02_r: 'rightMiddleIntermediate', middle_03_r: 'rightMiddleDistal',
  ring_01_r: 'rightRingProximal', ring_02_r: 'rightRingIntermediate', ring_03_r: 'rightRingDistal',
  pinky_01_r: 'rightLittleProximal', pinky_02_r: 'rightLittleIntermediate', pinky_03_r: 'rightLittleDistal',
};

const SGN = 1;      // which way 'left' is in the normalized rig (flip to -1 if gestures mirror)
let SRC = null;   // { clips, rest: {bone: {world quat, parent world quat}}, hipsY }
async function loadSource() {
  if (SRC) return SRC;
  const g = await new GLTFLoader().loadAsync(ART + 'anim/UAL1_Standard.glb');
  g.scene.updateMatrixWorld(true);
  const rest = {}; let hipsY = 1, pelvisParent = new THREE.Matrix4();
  g.scene.traverse(o => {
    if (!o.isBone || !MAP[o.name]) return;
    const w = new THREE.Quaternion(), pw = new THREE.Quaternion();
    o.getWorldQuaternion(w); if (o.parent) o.parent.getWorldQuaternion(pw);
    rest[o.name] = { w, pw };
    if (o.name === 'pelvis') { hipsY = o.getWorldPosition(new THREE.Vector3()).y; pelvisParent = o.parent.matrixWorld.clone(); }
  });
  return (SRC = { clips: g.animations, rest, hipsY, pelvisParent });
}

// Build an AnimationClip for this VRM from a UAL clip.
function retarget(clip, vrm, src) {
  const tracks = [], q = new THREE.Quaternion(), flip = vrm.meta?.metaVersion === '0';
  const hipsH = vrm.humanoid.normalizedRestPose.hips.position[1], scale = hipsH / src.hipsY;
  for (const tr of clip.tracks) {
    const [bone, prop] = tr.name.split('.'); const hb = MAP[bone], r = src.rest[bone];
    if (!hb || !r) continue;
    const node = vrm.humanoid.getNormalizedBoneNode(hb); if (!node) continue;
    if (prop === 'quaternion') {
      const v = new Float32Array(tr.values.length);
      for (let i = 0; i < v.length; i += 4) {
        q.fromArray(tr.values, i).premultiply(r.pw).multiply(r.w.clone().invert());   // into world-aligned (normalized) space
        q.toArray(v, i); if (flip) { v[i] *= -1; v[i + 2] *= -1; }                      // VRM 0.x faces -z
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(node.name + '.quaternion', tr.times, v));
    } else if (prop === 'position' && bone === 'pelvis') {
      const v = new Float32Array(tr.values.length), p = new THREE.Vector3();
      for (let i = 0; i < v.length; i += 3) {
        p.fromArray(tr.values, i).applyMatrix4(src.pelvisParent).multiplyScalar(scale);   // into world space, resized to this model
        if (flip) { p.x *= -1; p.z *= -1; } p.toArray(v, i);
      }
      tracks.push(new THREE.VectorKeyframeTrack(node.name + '.position', tr.times, v));
    }
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

const vrmLoader = new GLTFLoader(); vrmLoader.register(p => new VRMLoaderPlugin(p));

// Load a .vrm and return a person with the same interface as chars.js makePerson.
export async function makeVRMPerson(url, o = {}) {
  const [gltf, src] = await Promise.all([vrmLoader.loadAsync(url), loadSource()]);
  const vrm = gltf.userData.vrm; VRMUtils.removeUnnecessaryVertices(gltf.scene); VRMUtils.combineSkeletons?.(gltf.scene);
  // Skirts: the VRoid defaults are so loose that the leg colliders flick them up to the hips when walking and nothing pulls
  // them back. Firmer, with a little weight, they sway but stay at the knee.
  if (vrm.springBoneManager) for (const j of vrm.springBoneManager.joints) if (/Skirt/i.test(j.bone.name)) Object.assign(j.settings, { stiffness: 4, gravityPower: 1, dragForce: 0.6 });
  // Townsfolk are seen from a few metres away: their 1024 px skin, hair and clothes textures are shrunk (o.texMax), which
  // quarters their memory. On an iPad, forty people at full size were enough to run the tab out of memory.
  if (o.texMax) { const done = new Set(), M = o.texMax;
    const shrink = t => { if (!t || !t.isTexture || done.has(t)) return; done.add(t); const im = t.image; if (!im || !(im.width > M)) return;
      const k = M / Math.max(im.width, im.height), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const cx = c.getContext('2d'); if (!cx) return; cx.drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; if (im.close) im.close(); };
    gltf.scene.traverse(m => { if (!m.material) return; for (const mat of [].concat(m.material)) { for (const k in mat) { const v = mat[k]; if (v && v.isTexture) shrink(v); } if (mat.uniforms) for (const u of Object.values(mat.uniforms)) if (u && u.value && u.value.isTexture) shrink(u.value); } }); }
  if (vrm.meta?.metaVersion === '0') VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
  const root = new THREE.Group(); root.add(vrm.scene); if (o.scale) vrm.scene.scale.setScalar(o.scale);
  const mixer = new THREE.AnimationMixer(vrm.scene), acts = {};
  for (const c of src.clips) {
    const a = mixer.clipAction(retarget(c, vrm, src)); acts[c.name] = a;
    if (/Shoot|Enter|Start|Interact|Exit|Land|PickUp/.test(c.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
  }
  const A = { speed: 0, sit: 0, talk: 0, cast: 0, castHold: 0, face: null, speak: 0, look: 0, tilt: 0, mood: null }; let cur = null;
  // look: turn the head left/right (radians-ish, + = toward the character's left) on top of whatever the body is doing
  // arms: procedural gestures layered on top of the body clip. A.gesture = 'wave' | 'wave2' | 'hug' | 'raise' | 'clap' | null
  const NB = n => vrm.humanoid.getNormalizedBoneNode(n);
  const ARM = { lu: NB('leftUpperArm'), ll: NB('leftLowerArm'), ru: NB('rightUpperArm'), rl: NB('rightLowerArm') };
  const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));
  const GEST = {   // target pose per bone: [upper, lower] for left and right; null = leave that arm to the clip
    wave:  { r: [E(0, 0, -SGN * 1.25), E(0, -SGN * 1.3, 0)], swing: 'r' },
    wave2: { l: [E(0, 0, SGN * 1.25), E(0, SGN * 1.3, 0)], r: [E(0, 0, -SGN * 1.25), E(0, -SGN * 1.3, 0)], swing: 'lr' },
    raise: { r: [E(0, 0, -SGN * 1.35), E(0, 0, 0)] },
    hug:   { l: [E(0, -SGN * 0.8, SGN * 0.3), E(0, -SGN * 0.65, 0)], r: [E(0, SGN * 0.8, -SGN * 0.3), E(0, SGN * 0.65, 0)] },
    clap:  { l: [E(0, -SGN * 1.2, -SGN * 0.35), E(0, -SGN * 0.9, 0)], r: [E(0, SGN * 1.2, SGN * 0.35), E(0, SGN * 0.9, 0)], clap: true },
  };
  { // read: elbows in, forearms forward and up, hands a book's width apart. Given as bone directions (x = her left, z = forward).
    const X = new THREE.Vector3(1, 0, 0), arm = s => { const rest = X.clone().multiplyScalar(s), up = new THREE.Vector3(s * 0.2, -0.93, 0.3).normalize(), lo = new THREE.Vector3(-s * 0.2, 0.28, 0.93).normalize();
      const U = new THREE.Quaternion().setFromUnitVectors(rest, up); return [U, new THREE.Quaternion().setFromUnitVectors(rest, lo.applyQuaternion(U.clone().invert()))]; };
    GEST.read = { l: arm(1), r: arm(-1) };
    const out = s => { const rest = X.clone().multiplyScalar(s), U = new THREE.Quaternion().setFromUnitVectors(rest, new THREE.Vector3(s * 0.12, -0.5, 0.86).normalize()); return [U, new THREE.Quaternion().setFromUnitVectors(rest, new THREE.Vector3(-s * 0.1, -0.2, 0.97).normalize().applyQuaternion(U.clone().invert()))]; };
    GEST.pat = { l: out(1), r: out(-1) }; }      // pat: both hands held out in front
  let gw = 0, gName = null; const qT = new THREE.Quaternion();
  root.userData.ARM = ARM;
  const neckB = vrm.humanoid.getNormalizedBoneNode('neck'), headB = vrm.humanoid.getNormalizedBoneNode('head'), qL = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0); let lk = 0, tl = 0;
  const play = (n, fade = 0.25) => { const a = acts[n]; if (!a || a === cur) return; a.reset().fadeIn(fade).play(); if (cur) cur.fadeOut(fade); cur = a; };
  const choose = () => A.act && acts[A.act] ? A.act : A.cast > 0 ? 'Spell_Simple_Shoot' : A.sit ? (A.talk ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop') : A.speed > 2.5 ? 'Jog_Fwd_Loop' : A.speed > 0.15 ? 'Walk_Loop' : A.talk ? 'Idle_Talking_Loop' : 'Idle_Loop';
  let blink = 2; const face = {};
  root.tick = (dt, t) => {
    if (A.cast > 0) { A.cast -= dt; A.castHold = Math.min(1, A.castHold + dt * 6); } else A.castHold = Math.max(0, A.castHold - dt * 1.5);
    play(choose()); mixer.update(dt);
    lk += ((A.look || 0) - lk) * Math.min(1, dt * 5);
    if (A.gesture) gName = A.gesture; gw += ((A.gesture ? 1 : 0) - gw) * Math.min(1, dt * 6);
    if (gName && gw > 0.01 && GEST[gName]) { const G = GEST[gName];
      for (const side of ['l', 'r']) { const T = G[side]; if (!T) continue; const up = ARM[side + 'u'], lo = ARM[side + 'l']; if (!up || !lo) continue;
        up.quaternion.slerp(T[0], gw); qT.copy(T[1]);
        if (G.swing && G.swing.includes(side)) qT.multiply(E(0, 0, Math.sin(t * 9) * 0.45));
        if (G.clap) qT.multiply(E(0, (side === 'l' ? -1 : 1) * SGN * (Math.sin(t * 12) * 0.5 + 0.5) * 0.35, 0));
        lo.quaternion.slerp(qT, gw); } }
    else if (gw <= 0.01) gName = null;
    tl += ((A.tilt || 0) - tl) * Math.min(1, dt * 4);   // tilt: + looks up, - looks down
    if (Math.abs(tl) > 0.005) { if (neckB) neckB.quaternion.multiply(qL.setFromAxisAngle(RX, -tl * 0.3)); if (headB) headB.quaternion.multiply(qL.setFromAxisAngle(RX, -tl * 0.45)); }
    if (Math.abs(lk) > 0.005) { if (neckB) neckB.quaternion.multiply(qL.setFromAxisAngle(UP, lk * 0.4)); if (headB) headB.quaternion.multiply(qL.setFromAxisAngle(UP, lk * 0.5)); }
    const em = vrm.expressionManager;                                  // blink + a little smile
    if (em) {
      blink -= dt; const b = blink < 0.12 ? 1 - Math.abs(blink - 0.06) / 0.06 : 0; if (blink < 0) blink = 2 + Math.random() * 3;
      // A.face = { surprised: 1 } etc. eases in a different expression; null returns to the resting smile
      const want = Object.assign({ happy: o.smile ?? 0.25, surprised: 0, sad: 0, angry: 0, relaxed: 0 }, A.face || A.mood || {});
      for (const k in want) { face[k] = (face[k] ?? 0) + (want[k] - (face[k] ?? 0)) * Math.min(1, dt * 6); em.setValue(k, face[k]); }
      em.setValue('blink', A.face && A.face.surprised > 0.5 ? 0 : b);
      if (A.speak > 0) { A.speak -= dt; em.setValue('aa', Math.max(0, Math.sin(t * 18)) * 0.5); } else em.setValue('aa', 0);
    }
    vrm.update(dt);                                                    // spring bones (hair, skirt) + look-at
  };
  root.setTime = (n, time) => { play(n, 0); acts[n].time = time; mixer.update(0); vrm.update(0); };
  const hand = vrm.humanoid.getNormalizedBoneNode('rightHand');
  // attach(bone, mesh, off): parent a prop to a raw VRM bone; off = model-space offset from the bone at rest
  vrm.scene.updateMatrixWorld(true);
  const attach = (boneName, mesh, off = new THREE.Vector3(), quat = new THREE.Quaternion()) => {
    const b = vrm.humanoid.getRawBoneNode(boneName); const bw = b.matrixWorld.clone(), p = new THREE.Vector3().setFromMatrixPosition(bw).add(off);
    const local = bw.invert().multiply(new THREE.Matrix4().compose(p, quat, mesh.scale.clone()));
    local.decompose(mesh.position, mesh.quaternion, mesh.scale); b.add(mesh); return mesh;
  };
  // throw a person away completely: every texture they used (recoloured copies and the originals they replaced too)
  root.dispose = () => { const tex = new Set(), add = t => t && t.isTexture && tex.add(t);
    vrm.scene.traverse(m => { if (!m.material) return; for (const mt of [].concat(m.material)) { for (const k in mt) add(mt[k]); if (mt.uniforms) for (const u of Object.values(mt.uniforms)) add(u && u.value); add(mt.userData && mt.userData.orig); } });
    VRMUtils.deepDispose(vrm.scene); for (const t of tex) { t.dispose(); if (t.image && t.image.close) t.image.close(); } };
  root.userData = { vrm, A, acts, mixer, play, hand, attach, model: vrm.scene };
  return root;
}
