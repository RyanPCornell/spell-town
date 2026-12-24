// Giving. Nana Hazel's schoolroom on Starling Street (dark until the town fills Theo's jar), lantern night,
// her slate, and afterwards the Wishing Tree: small wishes from people in town that your Lumens can grant.
import * as THREE from 'three';
import { G, save } from './save.js';
import { canvas, texOf, glowTex, windowTex } from './build.js';
import { every, burst, flash, rocket, Lamp } from './fx.js';
import { wordTex } from './interior.js';
import { NPCS, NPCOPT, moveNPC, showNPC, ensureNPC, walkNPC, npcRoot } from './npcs.js';
import * as T from './talk.js';
import { $, rich, toast, banner, fade, wait, openPanel, closePanel, addCoins, refreshHUD } from './ui.js';
import { SFX, music } from './audio.js';
import { HOOK, addScripts, fundQuest, fundOf, fundAdd, cast } from './quests.js';
import { HOOKS as JOBHOOKS } from './jobs.js';
import { give } from './shop.js';

let E, W, P, CHAT, C = null;   // C: the cottage and everything on it
const GT = glowTex();
const lit = () => !!G.flags.hazelLit;

// ------------------------------------------------------------------ the wishes (after lantern night)
export const WISHES = [
  { id: 'boots', who: 'pip', n: 25, ask: 'New boots for my little brother Wim. His toes poke out the front and he pretends they don’t.', thanks: 'Wim has not taken his new boots off. Not even for bed. Mum says that is fine, just this once.' },
  { id: 'sail', who: 'otis', n: 40, ask: 'A patch for my canal skiff’s sail. It has a hole shaped like a duck. A big duck.', thanks: 'New sail! She flies down the canal now. I named her after you. Well, I named her Lumen. Same thing.' },
  { id: 'kites', who: 'juniper', n: 20, ask: 'String for the Kite Club, so the little ones can fly kites too. They only ever get to watch.', thanks: 'Seven little kites went up today. SEVEN. One of them was shaped like a potato. It was the best one.' },
  { id: 'perch', who: 'hollis', n: 30, ask: 'A soft new perch for Pellinore, our oldest owl. His wings are tired, but he still insists on sorting the post.', thanks: 'Pellinore sat on his new perch and hooted for ten whole minutes. We think it was a thank-you. He is very {illustrious}, in his way.' },
  { id: 'hay', who: 'barnaby', n: 60, ask: 'Hay for the ponies we rescued this autumn. They are thin, but they are getting braver every day.', thanks: 'Those ponies ate like kings and then lay down in the sun. First time I have seen them really rest.' },
  { id: 'readers', who: 'folio', n: 45, ask: 'Picture books for the Little Readers’ Corner, for children who are just beginning.', thanks: 'A boy read his first whole page today, out loud, with your books. Everyone in the library clapped. Quietly. It is a library.' },
  { id: 'oil', who: 'keeper', n: 35, ask: 'Oil for the Lumen Light, so every fishing boat finds its way home in the winter storms.', thanks: 'The light is burning bright as a star. Every boat came home last night, every single one.' },
  { id: 'teacups', who: 'tibby', n: 15, ask: 'Cocoa for the children who come to Nana Hazel’s Tuesday class. Learning is thirsty work.', thanks: 'Cocoa all round on Tuesday, with marshmallows. Hazel says the spelling has never been better.' },
];
const granted = () => G.flags.wishes || (G.flags.wishes = {});

// ------------------------------------------------------------------ setup
export function initGiving(e, w, p, chat) {
  E = e; W = w; P = p; CHAT = chat;
  if (!W.cottage) return;
  C = buildCottage(); setLit(lit());
  HOOK.jars.s_hazel = { pos: () => C.jarW, panel: jarPanel, onFund: (have, goal) => { fillJar(have / goal); burst(C.jarW.clone().setY(1.6), ['#ffd977', '#fff4c0'], 30, 2, 0.8, 0.16, 1); SFX.coin(); } };
  JOBHOOKS.causes.push({ label: 'Theo’s jar', on: () => !!fundQuest('s_hazel'), text: 'Mayor Pennyworth has promised to match every Lumen earned for *Theo’s jar*, so every word you spell counts twice.',
    add: async (n, boss) => { G.stats.given = (G.stats.given || 0) + n; await fundAdd(n * 2, `${boss} sends <b>${n}</b> Lumens to Theo’s jar, and the Mayor matches it: <b>+${n * 2}</b>!`, 's_hazel'); } });
  addScripts({ hazelNight });
  CHAT.theo = ['Every Lumen counts. Even one! Nana always says big words are made of little letters.', 'Mr. Wick says if you work a shift for the jar, the Mayor doubles it. Doubles!', 'I put my pudding money in too. I did not even like that pudding.'];
  CHAT.hazel = ['Tuesdays and Thursdays, dear. Bring a pencil. Bring a friend.', 'Fifty years and I still love the moment a word finally clicks. You can see it in their faces, like a lamp coming on.', 'Have you seen the Wishing Tree? Little wishes, from people in town. Theo checks it every morning.'];
  E.onUpdate((dt, t) => C && C.tick(dt, t));
  // until the quest, Theo sits by his jar counting; once it is done, Hazel is out on her step
  if (lit()) showNPC('hazel', true);
}
const thanksQueue = () => G.flags.thanks || (G.flags.thanks = {});
// Theo, while the jar is still filling: a word from him, then the jar
export async function theoJar(n) { if (n.id !== 'theo' || !fundQuest('s_hazel')) return false;
  await T.open(n); await T.say('theo', CHAT.theo[Math.floor(Math.random() * CHAT.theo.length)]);
  const k = await T.choose(['🫙 Put some Lumens in the jar', 'See you soon, Theo']); T.close(); if (k === 0) jarPanel(); return true; }
// called before the usual chat: someone you helped wants to say thank you
export async function thankYou(n) { const q = thanksQueue(), line = q[n.id]; if (!line) return false; delete q[n.id]; save();
  await T.open(n); await T.say(n.id, line); T.close(); return true; }

// ------------------------------------------------------------------ the schoolroom
let CG = null; function L(x, y, z) { return CG.localToWorld(new THREE.Vector3(x, y, z)); }
function buildCottage() {
  const K = W.cottage, g = new THREE.Group(); g.position.set(K.x, 0, K.z); g.rotation.y = K.ry; W.root.add(g); g.updateMatrixWorld(true); CG = g;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
  const add = (geo, mat, x, y, z, ry = 0, rx = 0, rz = 0, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0, p) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry, rx, rz, p);
  const w = K.w, d = K.d, h = 3.3, stone = M('#b8aa98'), wall = M('#e8dcc4'), beam = M('#4a3020'), slate = M('#4a4a5e', { roughness: 0.7 }), trim = M('#6a3a2a');
  const c = { g };
  // foundation, walls, timber
  box(w + 0.4, 0.5, d + 0.4, stone, 0, 0.25, 0); box(w, h, d, wall, 0, 0.5 + h / 2, 0);
  for (const x of [-w / 2, -w / 4, 0, w / 4, w / 2]) box(0.2, h, 0.16, beam, x, 0.5 + h / 2, d / 2 + 0.05);
  box(w + 0.1, 0.2, 0.18, beam, 0, 0.6, d / 2 + 0.05); box(w + 0.1, 0.22, 0.18, beam, 0, 0.5 + h, d / 2 + 0.05);
  // roof: two slopes along x, gables front and back
  const rh = 2.6, half = d / 2 + 0.5, slope = Math.hypot(half, rh), ang = Math.atan2(rh, half);
  for (const s of [-1, 1]) box(w + 0.8, 0.18, slope, slate, 0, 0.5 + h + rh / 2, s * half / 2, 0, s * ang);
  const gab = new THREE.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, rh); gab.closePath();
  for (const s of [-1, 1]) { const m = add(new THREE.ShapeGeometry(gab), wall, s * w / 2, 0.5 + h, 0, s * Math.PI / 2); m.material = M('#e0d2b8', { side: THREE.DoubleSide }); }
  box(w + 0.9, 0.16, 0.24, M('#3a3a4a'), 0, 0.5 + h + rh + 0.02, 0);
  // the leak: a patched tarpaulin and a bucket (before); fresh slates (after)
  c.tarp = new THREE.Group(); g.add(c.tarp); const tp = box(2.2, 0.05, 1.8, M('#5a7a9a', { roughness: 1 }), -1.4, 0.5 + h + rh * 0.55, half * 0.45, 0, ang * 1.0, 0.05, c.tarp);
  for (const [x, z] of [[-2.4, 0.9], [-0.4, 0.9], [-2.4, -0.9], [-0.4, -0.9]]) add(new THREE.SphereGeometry(0.09, 8, 6), stone, x + 0.0, 0.5 + h + rh * 0.55 + 0.1, half * 0.45 + z * 0.9, 0, 0, 0, c.tarp);
  tp; c.newSlates = box(2.2, 0.06, 1.8, M('#6a5a7a', { roughness: 0.6 }), -1.4, 0.5 + h + rh * 0.55 + 0.02, half * 0.45, 0, ang, 0);
  // chimney and the belfry with its bell
  box(0.8, 2.4, 0.8, stone, w / 2 - 1.2, 0.5 + h + rh * 0.6, -1.0);
  const bel = new THREE.Group(); bel.position.set(-w / 2 + 1.3, 0.5 + h + rh * 0.5, 0); g.add(bel);
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.45, 0.45]) box(0.1, 1.2, 0.1, beam, sx, 0.9, sz, 0, 0, 0, bel);
  add(new THREE.ConeGeometry(0.8, 0.8, 4), M('#7a2a2a'), 0, 1.9, 0, Math.PI / 4, 0, 0, bel);
  c.bell = new THREE.Group(); c.bell.position.set(0, 1.4, 0); bel.add(c.bell);
  add(new THREE.CylinderGeometry(0.12, 0.26, 0.38, 16, 1, true), M('#c8a050', { metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide }), 0, -0.2, 0, 0, 0, 0, c.bell);
  // door, step, sign
  box(1.3, 2.2, 0.1, M('#3a5a6a'), 0, 1.6, d / 2 + 0.06); box(1.6, 0.2, 0.2, trim, 0, 2.75, d / 2 + 0.1); box(1.8, 0.2, 0.9, stone, 0, 0.1, d / 2 + 0.55);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: wordTex('Miss Hazel’s Schoolroom', { color: '#f4e4b8', bg: '#3a2a4a', round: 26, font: '"EB Garamond", Georgia, serif', size: 64 }), transparent: true }));
  sign.position.set(0, 3.3, d / 2 + 0.14); g.add(sign);
  // windows: dark before, glowing after
  const wt = windowTex(); c.wins = [];
  for (const [x, z, ry] of [[-2.5, d / 2 + 0.07, 0], [2.5, d / 2 + 0.07, 0], [-w / 2 - 0.07, 1.6, -Math.PI / 2], [-w / 2 - 0.07, -1.6, -Math.PI / 2], [w / 2 + 0.07, 1.6, Math.PI / 2], [w / 2 + 0.07, -1.6, Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshStandardMaterial({ map: wt, color: '#3a3a50', emissive: '#ffb860', emissiveMap: wt, emissiveIntensity: 0 })); m.position.set(x, 1.95, z); m.rotation.y = ry; g.add(m); c.wins.push(m);
    const fr = new THREE.Group(); fr.position.copy(m.position); fr.rotation.y = ry; g.add(fr); box(1.45, 0.14, 0.16, trim, 0, -0.76, 0.02, 0, 0, 0, fr); box(1.4, 0.1, 0.1, trim, 0, 0.75, 0.02, 0, 0, 0, fr); }
  // the Schoolhouse Lamp over the door
  const lampG = new THREE.Group(); lampG.position.set(0, 3.0, d / 2 + 0.75); g.add(lampG); box(0.06, 0.06, 0.7, M('#1e1a24', { metalness: 0.7 }), 0, 0.15, -0.35, 0, 0, 0, lampG);
  c.glass = box(0.32, 0.42, 0.32, new THREE.MeshStandardMaterial({ color: '#d8d0c0', transparent: true, opacity: 0.6, depthWrite: false, emissive: '#ffb050', emissiveIntensity: 0 }), 0, -0.15, 0, 0, 0, 0, lampG);
  add(new THREE.ConeGeometry(0.28, 0.2, 4), M('#1e1a24', { metalness: 0.7 }), 0, 0.16, 0, Math.PI / 4, 0, 0, lampG);
  c.flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: '#ffc060', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); c.flame.position.set(0, -0.15, 0); c.flame.renderOrder = 5; lampG.add(c.flame);
  c.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: '#ffa040', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.45 })); c.halo.position.copy(c.flame.position); lampG.add(c.halo); c.halo.material.opacity = 0.3;
  c.lamp = new Lamp('#ffb060', 0, 14, 1.5); c.lamp.position.set(0, -0.2, 0.3); lampG.add(c.lamp);
  c.lampW = L(0, 3.0, d / 2 + 0.75);
  // flower boxes (after) and a bench
  c.flowers = new THREE.Group(); g.add(c.flowers);
  for (const x of [-2.5, 2.5]) { box(1.4, 0.24, 0.3, trim, x, 1.12, d / 2 + 0.2, 0, 0, 0, c.flowers); for (let k = 0; k < 7; k++) add(new THREE.SphereGeometry(0.09, 8, 6), M(['#ff7ab0', '#ffd060', '#b08aff', '#ff8a5a'][k % 4], { emissive: '#ff9ac0', emissiveIntensity: 0.15 }), x - 0.55 + k * 0.18, 1.32, d / 2 + 0.22, 0, 0, 0, c.flowers); }
  box(1.6, 0.1, 0.45, M('#7a5232'), 3.0, 0.52, d / 2 + 1.0); for (const s of [-0.7, 0.7]) box(0.1, 0.5, 0.4, beam, 3.0 + s, 0.25, d / 2 + 1.0);
  // Theo's jar, on a crate by the gate
  const jg = new THREE.Group(); jg.position.set(-2.4, 0, d / 2 + 1.5); g.add(jg); c.jarG = jg;
  box(0.7, 0.6, 0.6, M('#8a6a3a'), 0, 0.3, 0, 0.2, 0, 0, jg);
  add(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#e8f4ff', roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), 0, 0.86, 0, 0, 0, 0, jg);
  add(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 20), M('#8a5a2a'), 0, 1.13, 0, 0, 0, 0, jg);
  const coinGeo = new THREE.CylinderGeometry(0.21, 0.21, 1, 20); coinGeo.translate(0, 0.5, 0);
  c.coins = add(coinGeo, M('#e8b830', { metalness: 0.8, roughness: 0.35, emissive: '#806010', emissiveIntensity: 0.3 }), 0, 0.62, 0, 0, 0, 0, jg); c.coins.scale.y = 0.04;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.18), new THREE.MeshStandardMaterial({ map: wordTex('For Nana’s Lamp', { color: '#3a2410', bg: '#f4e4c0', round: 20, font: '"Dancing Script", "EB Garamond", cursive', w: 512, h: 160 }), transparent: true }));
  lab.position.set(0, 0.86, 0.25); jg.add(lab);
  c.jarW = L(-2.4, 0, d / 2 + 1.5);
  // the Wishing Tree (appears after lantern night)
  c.tree = new THREE.Group(); c.tree.position.set(-w / 2 - 1.5, 0, d / 2 - 1.6); c.tree.scale.setScalar(1.25); g.add(c.tree); c.treeW = L(-w / 2 - 1.5, 0, d / 2 - 1.6);
  add(new THREE.CylinderGeometry(0.14, 0.24, 2.6, 8), M('#5a3a22'), 0, 1.3, 0, 0, 0, 0, c.tree);
  const crowns = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const br = add(new THREE.CylinderGeometry(0.04, 0.07, 1.2, 6), M('#5a3a22'), Math.cos(a) * 0.4, 2.6, Math.sin(a) * 0.4, 0, Math.sin(a) * 0.7, -Math.cos(a) * 0.7, c.tree); crowns.push(br); }
  for (let k = 0; k < 7; k++) add(new THREE.SphereGeometry(0.55, 12, 8), M('#3a6a4a', { roughness: 1 }), Math.cos(k) * 0.7, 3.0 + (k % 3) * 0.3, Math.sin(k) * 0.7, 0, 0, 0, c.tree).scale.set(1, 0.7, 1);
  c.fruit = WISHES.map((wsh, i) => { const a = i / WISHES.length * Math.PI * 2, f = new THREE.Group(); f.position.set(Math.cos(a) * 1.05, 2.35 + (i % 2) * 0.35, Math.sin(a) * 1.05); c.tree.add(f);
    add(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 4), M('#2a2a2a'), 0, 0.15, 0, 0, 0, 0, f);
    const p = add(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: '#8a7060', emissive: '#ffb050', emissiveIntensity: 0 }), 0, -0.05, 0, 0, 0, 0, f); p.scale.y = 1.25;
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: '#ffc070', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); h.scale.setScalar(0.8); h.position.y = -0.05; f.add(h); return { p, h }; });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ map: wordTex('Wishing Tree', { color: '#f4ecd8', bg: '#2a3a34', border: '#8a6a3a', font: '"EB Garamond", Georgia, serif', w: 512, h: 320, size: 80 }) }));
  board.position.set(0.9, 1.0, 0.4); board.rotation.y = -0.3; c.tree.add(board); add(new THREE.BoxGeometry(0.06, 1.0, 0.06), M('#5a3a22'), 0.9, 0.5, 0.38, 0, 0, 0, c.tree);
  W.circles.push({ x: c.treeW.x, z: c.treeW.z, r: 0.5 });
  // sky lanterns that stay over Starling Street after lantern night
  c.sky = new THREE.Group(); g.add(c.sky);
  c.tick = (dt, t) => { if (c.lampOn) { c.flame.scale.set(0.42 + Math.sin(t * 12) * 0.04, 0.55 + Math.sin(t * 15) * 0.06, 1); c.halo.scale.setScalar(1.2 + Math.sin(t * 3) * 0.1); }
    c.sky.children.forEach((s, i) => { s.position.y = s.userData.y + Math.sin(t * 0.5 + i) * 0.4; s.position.x = s.userData.x + Math.sin(t * 0.2 + i * 1.7) * 0.6; });
    c.bell.rotation.z = (c.ring || 0) * Math.sin(t * 9); if (c.ring) c.ring = Math.max(0, c.ring - dt * 0.25);
    c.fruit.forEach((f, i) => { if (f.on) f.h.material.opacity = 0.6 + Math.sin(t * 3 + i) * 0.15; }); };
  return c;
}
function fillJar(k) { C.coins.scale.y = 0.04 + Math.min(1, k) * 0.46; }
function lampOn(on, k = 1) { C.lampOn = on; C.glass.material.emissiveIntensity = on ? 0.9 * k : 0; C.lamp.intensity = on ? 2.2 * k : 0; C.flame.visible = C.halo.visible = on; }
function windowsOn(k) { C.wins.forEach(m => { m.material.emissiveIntensity = 1.3 * k; m.material.color.set(k > 0 ? '#ffffff' : '#3a3a50'); }); }
function setLit(on) {
  windowsOn(on ? 1 : 0); lampOn(on); C.tarp.visible = !on; C.newSlates.visible = on; C.flowers.visible = on; C.tree.visible = on;
  C.jarG.visible = !on; const q = fundQuest('s_hazel'); fillJar(q ? fundOf(q).have / fundOf(q).goal : 0.09);
  C.fruit.forEach((f, i) => setFruit(i, !!granted()[WISHES[i].id]));
  if (on && !C.sky.children.length) for (let i = 0; i < 26; i++) { const s = skyLantern(true); s.userData.x = (Math.random() - 0.5) * 30; s.userData.y = 9 + Math.random() * 9; s.position.set(s.userData.x, s.userData.y, 4 + Math.random() * 10); C.sky.add(s); }
}
function setFruit(i, on) { const f = C.fruit[i]; f.on = on; f.p.material.emissiveIntensity = on ? 1.6 : 0; f.p.material.color.set(on ? '#ffd8a0' : '#8a7060'); f.h.material.opacity = on ? 0.7 : 0; }

// a paper lantern you can light
let lanTex = null;
function lanternTex() { if (lanTex) return lanTex; const c = canvas(64, 96), x = c.getContext('2d'); const g = x.createRadialGradient(32, 52, 4, 32, 50, 36); g.addColorStop(0, '#fff6d8'); g.addColorStop(0.5, '#ffb060'); g.addColorStop(1, '#c0502a');
  x.fillStyle = g; x.beginPath(); x.moveTo(14, 18); x.quadraticCurveTo(2, 50, 16, 84); x.lineTo(48, 84); x.quadraticCurveTo(62, 50, 50, 18); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(120,40,10,.5)'; x.lineWidth = 2; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(8 + k * 1.5, 18 + k * 16); x.quadraticCurveTo(32, 22 + k * 16, 56 - k * 1.5, 18 + k * 16); x.stroke(); }
  x.fillStyle = '#5a2a10'; x.fillRect(16, 12, 32, 6); x.fillRect(18, 84, 28, 5); lanTex = new THREE.CanvasTexture(c); lanTex.colorSpace = THREE.SRGBColorSpace; return lanTex; }
export function skyLantern(on, k = 1) {
  const g = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lanternTex(), transparent: true, depthWrite: false, color: on ? '#ffffff' : '#3a2a28' })); s.scale.set(0.5 * k, 0.75 * k, 1); g.add(s);
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: '#ffa850', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: on ? 0.55 : 0 })); h.scale.setScalar(1.6 * k); g.add(h);
  g.userData.light = k => { s.material.color.setRGB(0.23 + 0.77 * k, 0.16 + 0.84 * k, 0.16 + 0.84 * k); h.material.opacity = 0.55 * k; }; return g;
}

// ------------------------------------------------------------------ Theo's jar
function jarPanel() {
  const q = fundQuest('s_hazel'); if (!q) return; const f = fundOf(q), left = f.goal - f.have;
  const asked = G.quests[q].asked || {}, who = Object.keys(f.step.ask || {});
  const b = openPanel(`<h2>🫙 Theo’s jar</h2><div class="sub">For Nana Hazel’s roof and the Schoolhouse Lamp</div>
    <div class="fund"><div class="fund-bar"><i style="width:${Math.min(100, f.have / f.goal * 100)}%"></i></div><div class="fund-n"><b>${f.have}</b> of ${f.goal} Lumens · ${left} to go</div></div>
    <p>You have <b>${G.coins}</b> Lumens. How many will you put in?</p>
    <div class="row2 wrap">${[5, 10, 25, 50, 100].map(n => `<button class="btn ${n > G.coins ? 'ghost off' : ''}" data-n="${n}" ${n > G.coins ? 'disabled' : ''}>${n}</button>`).join('')}${left <= G.coins ? `<button class="btn warm" data-n="${left}">Fill it! (${left})</button>` : ''}</div>
    <h3>Other ways to help</h3><p class="sub">${rich('Work a shift *for Theo’s jar* at any workplace (the Mayor doubles it), or ask people who knew Miss Hazel.')}</p>
    <div class="askers">${who.map(id => `<span class="${asked[id] ? 'done' : ''}">${asked[id] ? '✓' : '💬'} ${NPCS[id].short}</span>`).join('')}</div>`);
  b.querySelectorAll('button[data-n]').forEach(x => x.onclick = async () => { const n = +x.dataset.n; if (n > G.coins) return; closePanel(); addCoins(-n);
    G.stats.given = (G.stats.given || 0) + n; await fundAdd(n, `You put <b>${n}</b> Lumen${n === 1 ? '' : 's'} in Theo’s jar.${n >= 50 ? ' Theo’s mouth falls open.' : ''}`, 's_hazel'); });
}

// ------------------------------------------------------------------ the Wishing Tree
export function treeSpot() {
  if (!C || !lit()) return null; const d = Math.hypot(C.treeW.x - P.pos.x, C.treeW.z - P.pos.z);
  return d < 3 ? { d, label: 'Read the Wishing Tree', icon: '🌳', run: treePanel } : null;
}
function treePanel() {
  const g = granted(), open = WISHES.filter(w => !g[w.id]), done = WISHES.filter(w => g[w.id]);
  const b = openPanel(`<h2>🌳 The Wishing Tree</h2><div class="sub">Little wishes from people in Spell Town. Grant one and a lantern lights on the tree.</div>
    <p>You have <b>${G.coins}</b> Lumens · you have given <b>${G.stats.given || 0}</b> so far.</p>
    ${open.length ? open.map(w => `<div class="wish"><div class="wh"><b>${NPCS[w.who].short}</b> wishes for...</div><div class="wt">${rich(w.ask)}</div>
      <button class="btn ${w.n > G.coins ? 'ghost' : ''}" data-w="${w.id}" ${w.n > G.coins ? 'disabled' : ''}>Grant it · ${w.n} Lumens</button></div>`).join('') : '<p><b>Every wish on the tree has come true.</b> The whole tree is glowing.</p>'}
    ${done.length ? `<h3>Wishes granted (${done.length} of ${WISHES.length})</h3>${done.map(w => `<div class="wish done"><b>${NPCS[w.who].short}:</b> ${rich(w.thanks)}</div>`).join('')}` : ''}`);
  b.querySelectorAll('button[data-w]').forEach(x => x.onclick = () => { const w = WISHES.find(v => v.id === x.dataset.w); if (w.n > G.coins) return;
    closePanel(); addCoins(-w.n); G.stats.given = (G.stats.given || 0) + w.n; g[w.id] = 1; thanksQueue()[w.who] = w.thanks; save();
    const i = WISHES.indexOf(w); setFruit(i, true); const at = C.fruit[i].p.getWorldPosition(new THREE.Vector3()); burst(at, ['#ffd977', '#fff4c0', '#ff9ac0'], 70, 3, 1.2, 0.22, 0); flash(at, '#ffc060', 10, 0.6); SFX.bell();
    toast(`A lantern lights on the Wishing Tree. <b>${NPCS[w.who].short}</b>’s wish came true. Go and see them!`, 5200);
    if (WISHES.every(v => g[v.id])) setTimeout(() => { banner('The Wishing Tree is in full bloom', 'every wish in Spell Town, granted', '#ffd977', 4500); SFX.fanfare(); for (let k = 0; k < 8; k++) setTimeout(() => rocket(C.treeW.clone(), 26, k), k * 350); }, 1600); });
}

// ------------------------------------------------------------------ Miss Hazel's slate (a keepsake in your bag)
export function showSlate() {
  const words = Object.values(((G.quests.s_hazel || {}).asked) || {}), first = ['cat', 'sun', ...words, 'moon', 'tree'];
  openPanel(`<div class="slate"><div class="slate-in"><div class="sl-faint">${first.map(w => `<span>${w}</span>`).join('')}</div>
    <div class="sl-name">${(G.name || 'friend')}</div><div class="sl-note">To my newest {pupil}, who taught a whole town how to say thank you.<br>With love, Miss Hazel</div></div></div>
    <p class="sub" style="text-align:center">You have given <b>${G.stats.given || 0}</b> Lumens to people in Spell Town.</p>`.replace('{pupil}', '<b class="bee">pupil</b>'));
}

// ------------------------------------------------------------------ lantern night
const CAST = { theo: [-1.6, 6.4], mayor: [-3.6, 9.6], marigold: [-1.8, 10.3], tock: [0.2, 10.6], folio: [2.2, 10.3], wick: [4.0, 9.7], pip: [-5.4, 8.8] };
async function hazelNight() {
  const K = W.cottage, d = K.d;
  await fade(true);
  // the roof is mended; the lamp is still dark
  C.tarp.visible = false; C.newSlates.visible = true; C.jarG.visible = false;
  const door = L(0, 0, d / 2 + 0.4), keep = {};
  for (const id in CAST) { const n = NPCS[id]; keep[id] = { home: n.home.slice(), x: n.x, z: n.z, ry: n.ry, hidden: n.hidden }; const p = L(CAST[id][0], 0, CAST[id][1]);
    moveNPC(id, p.x, p.z, Math.atan2(door.x - p.x, door.z - p.z), false); n.keep = true; n.hidden = false; }
  NPCS.hazel.keep = true; moveNPC('hazel', door.x, door.z - 0.1 * Math.cos(K.ry), K.ry, false); showNPC('hazel', false);
  const me = L(0.9, 0, 8.4); P.place(me.x, me.z, Math.atan2(door.x - me.x, door.z - me.z));
  P.locked = true; document.body.classList.add('cine');
  await Promise.race([Promise.all(Object.keys(CAST).concat('hazel').map(id => ensureNPC(id).catch(() => {}))), wait(12000)]);
  // the lanterns: a street full of them, unlit, on the cobbles around everyone
  const pts = textPoints('THANK YOU'); pts.sort(() => Math.random() - 0.5);
  const lan = []; for (let i = 0; i < pts.length; i++) { const s = skyLantern(false, 0.62), x = (Math.random() - 0.5) * 26, z = 7.5 + Math.random() * 9; if (Math.abs(x) < 6 && z < 11.5) { i--; continue; }
    s.position.set(x, 0.45 + Math.random() * 0.2, z); C.g.add(s); lan.push(s); }
  const cam = (px, py, pz, tx, ty, tz) => { P.lookAt = { pos: L(px, py, pz), target: L(tx, ty, tz) }; };
  cam(0, 4.5, 21, 0, 2.2, 3); music.cue('memory', 3);
  await wait(400); banner('The next night', 'Starling Street, very quietly', '#ffd977', 3200); await fade(false); await wait(3000);
  const say = async (who, text, o) => { await T.say(who, text, o); };
  NPCOPT.scene = true; await T.open(null); T.T.fixed = true;
  cam(-9, 3.2, 13, 0, 1.2, 7.5);
  await say('theo', 'Is everybody ready? Lanterns down. Nobody make a sound.');
  await say('marigold', 'Ready, pet. We are as quiet as mice.');
  await say('wick', 'Quieter. Mice squeak.');
  await say('theo', 'Okay. Here goes.');
  const tdoor = L(-0.6, 0, d / 2 + 1.1); await walkNPC('theo', tdoor.x, tdoor.z, 1.6); SFX.open();
  cam(2.2, 1.9, 8.6, -0.3, 1.3, d / 2 + 0.6);
  await say('theo', 'Nana! Nana, can you come outside? Just for a minute! It’s important!');
  showNPC('hazel', true); const hz = L(0.4, 0, d / 2 + 1.4); await walkNPC('hazel', hz.x, hz.z, 0.8);
  const hroot = npcRoot('hazel'), HA = hroot && hroot.userData.A;
  await say('hazel', 'Theo, sweetheart, it is nearly ten o’clock. What on earth could be so important that...');
  if (HA) HA.face = { surprised: 0.8 };
  cam(0.6, 1.75, d / 2 + 3.4, 0.4, 1.5, d / 2 + 1.4);
  await say('hazel', 'Oh. Oh, my. Odalys? Bartholomew? Whatever are you all doing out here in the dark?');
  cam(1.5, 2.0, d / 2 + 1.0, -1.5, 1.5, 10);
  await say('mayor', 'Hazel. We came to say something we should have said a long time ago.');
  await say('mayor', 'Now, everyone! $NAME, will you give us the words?');
  await cast({ spell: 3, title: '🏮 Light the lanterns', scene: 'Spell the words Miss Hazel taught them all, and wake the lanterns.', quit: false });
  // the lanterns light, a wave rolling down the street from the schoolroom
  const box = document.querySelector('#talk'); box.style.opacity = 0;
  cam(0, 5.5, 2.5, 0, 0.8, 13);
  lan.sort((a, b) => a.position.z - b.position.z + Math.abs(a.position.x) * 0.2 - Math.abs(b.position.x) * 0.2);
  lan.forEach((s, i) => setTimeout(() => { let k = 0; every(dt => { k = Math.min(1, k + dt * 3); s.userData.light(k); return k < 1; }); if (i % 12 === 0) SFX.right(1 + (i / 12 | 0)); }, 200 + i * 22));
  const glow = new Lamp('#ffb060', 0, 30, 1.2); glow.position.copy(L(0, 2, 11)); E.scene.add(glow); every(dt => { glow.intensity = Math.min(14, glow.intensity + dt * 5); return glow.intensity < 14; });
  await wait(4200); box.style.opacity = '';
  cam(-1.2, 1.9, d / 2 + 4.2, 0, 1.5, 10);
  await say('marigold', 'F-L-O-U-R, Miss Hazel. You stayed after school with me for a whole week. Every loaf I have ever baked has a little bit of you in it.', { gesture: 'raise' });
  await say('tock', 'You made me spell every single gear in your clock before I could put it back. I never stopped. Tick, tock, thank you.');
  await say('folio', 'You left a book on my desk every Monday. I was too shy to say thank you then. So I am saying it now. Thank you.');
  await say('wick', 'Forty years of lamplighters, Hazel. Every lamp in this town was lit by someone you taught.');
  await say('mayor', 'M-A-Y-O-R. You were the only one who did not laugh.');
  await say('pip', 'And you still fix my spelling in the Gazette every week, and you never ever tell anyone!');
  if (HA) HA.face = { sad: 0.35, happy: 0.5 };
  cam(0.7, 1.7, d / 2 + 3.2, 0.4, 1.5, d / 2 + 1.4);
  await say('hazel', 'I... I thought the whole town had forgotten about my little schoolroom.');
  cam(2.0, 2.1, d / 2 + 2.2, -1.5, 1.5, 9.8);
  await say('mayor', 'Forgotten? Hazel, look around you. Every sign in this town, every lantern, every letter in the Owl Post. Somebody you taught wrote it.');
  await say('mayor', 'Spell Town learned to spell in your schoolroom. We are all your pupils, every one of us.');
  await say('theo', 'And Nana! Look! Look at the house!');
  // the schoolroom comes alight
  cam(0, 3.2, d / 2 + 9.5, 0, 2.6, 0);
  await wait(600); SFX.bell(); C.ring = 0.5; windowsOn(0.01);
  let k = 0; every(dt => { k = Math.min(1, k + dt * 0.7); windowsOn(k); return k < 1; });
  await wait(900); lampOn(true); C.flowers.visible = true; burst(C.lampW, ['#ffd977', '#fff4c0', '#ffb060'], 120, 6, 1.4, 0.3, 0.5); flash(C.lampW, '#ffc060', 12, 0.5); SFX.levelup();
  setTimeout(() => { SFX.bell(); C.ring = 0.5; }, 900); setTimeout(() => { SFX.bell(); C.ring = 0.5; }, 1800);
  await wait(2400);
  cam(1.5, 2.0, d / 2 + 2.2, -1.5, 1.5, 9.8);
  await say('wick', 'Lit it myself. With the very first word you ever taught me.');
  await say('hazel', 'And what word was that, Bartholomew?');
  await say('wick', '{Patience}.');
  // the lanterns rise and spell it out over the roof
  box.style.opacity = 0; cam(0, 1.8, d / 2 + 14, 0, 10.5, -1.5); SFX.whoosh();
  lan.forEach((s, i) => { const from = s.position.clone(), to = pts[i], t0 = Math.random() * 1.2, dur = 4.5 + Math.random(); let t = 0;
    every(dt => { t += dt; const q = Math.min(1, Math.max(0, (t - t0) / dur)), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; s.position.lerpVectors(from, to, e); s.position.x += Math.sin(q * Math.PI) * Math.sin(i) * 1.5; return q < 1; }); });
  await wait(6800);
  music.cue('home', 4);
  for (let i = 0; i < 6; i++) setTimeout(() => rocket(L((i - 2.5) * 5, 0, -6), 28 + i * 2, i), i * 450);
  await wait(3200); box.style.opacity = '';
  if (HA) HA.face = { happy: 0.8 };
  cam(3.6, 1.75, d / 2 + 2.6, 0.2, 1.35, d / 2 + 1.9);
  const pf = L(0.4, 0, d / 2 + 2.6); P.place(pf.x, pf.z, Math.atan2(hz.x - pf.x, hz.z - pf.z));
  await say('hazel', 'And you. Theo tells me you are the one who filled his jar. You did not even know me.');
  await say('you', 'Theo told me you taught the whole town how to spell. I thought somebody should spell thank you back.');
  await say('hazel', 'Oh, my dear. Come here.', { gesture: 'hug' }); if (HA) HA.gesture = 'hug'; await wait(1600); if (HA) HA.gesture = null;
  await say('hazel', 'Fifty years I have written a child’s first word on this old slate. Every single one of them. I think it has room for just one more.');
  await say('hazel', 'There. $NAME. Now you are one of my {pupil}s too.');
  await say('theo', 'And Nana is opening the schoolroom again! Tuesday evenings! For anybody who wants to learn!');
  await say('hazel', 'Tuesdays and Thursdays. If the roof is going to be this good, I may as well use it.');
  T.T.fixed = false; T.close(); NPCOPT.scene = false;
  banner('The Schoolhouse Lamp is lit', 'Starling Street will never be dark again', '#ffd977', 5000); SFX.fanfare();
  await wait(4200);
  // keep it: the house lit, Hazel at home, a few lanterns drifting over the street for good
  await fade(true);
  lan.forEach(s => s.removeFromParent()); glow.free();
  G.flags.hazelLit = 1; setLit(true);
  for (const id in CAST) { const o = keep[id]; moveNPC(id, o.x, o.z, o.ry, false); NPCS[id].home = o.home; NPCS[id].keep = false; NPCS[id].hidden = o.hidden; }
  const hs = L(2.2, 0, d / 2 + 1.6); moveNPC('hazel', hs.x, hs.z, K.ry, true); showNPC('hazel', true); NPCS.hazel.keep = false; if (HA) HA.face = null;
  const ts = L(-1.0, 0, d / 2 + 1.7); moveNPC('theo', ts.x, ts.z, K.ry, true);
  P.lookAt = null; P.locked = false; document.body.classList.remove('cine'); music.cue('journey', 3); save();
  await fade(false);
  setTimeout(() => toast('Nana Hazel has planted a <b>Wishing Tree</b> by the schoolroom. People who need a little help hang their wishes on it, and your Lumens can grant them.', 8000), 1500);
}
// lantern spots on an even grid inside the letters of one bold line, centred over the roof
export function textPoints(text, width = 18) {
  const c = canvas(10, 10), x = c.getContext('2d'), font = "900 100px 'Arial Black', 'Helvetica Neue', Arial, sans-serif"; x.font = font;
  const tw = Math.ceil(x.measureText(text).width) + 20, th = 130; c.width = tw; c.height = th; x.font = font; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, tw / 2, th / 2 + 4);
  const d = x.getImageData(0, 0, tw, th).data, m = width / tw, sx = 0.3 / m, sy = 0.36 / m, out = [];
  for (let y = sy / 2, r = 0; y < th; y += sy, r++) for (let xx = (r % 2 ? sx / 2 : 0) + sx / 4; xx < tw; xx += sx) if (d[((y | 0) * tw + (xx | 0)) * 4 + 3] > 120)
    out.push(new THREE.Vector3((xx / tw - 0.5) * width, 13.5 - (y - th / 2) * m, -1.5));
  return out;
}
