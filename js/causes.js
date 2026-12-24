// More ways to help. Three giving quests, each with its own place in town, its own way to help and its own ending:
//   The Winter Barn (Barnaby's rescued ponies), Kingfisher Two (a boat for Old Salt), Wim's Birthday (the fair comes to Wim).
import * as THREE from 'three';
import { G, save } from './save.js';
import { canvas, glowTex } from './build.js';
import { every, burst, flash, rocket, Lamp } from './fx.js';
import { wordTex } from './interior.js';
import { NPCS, NPCOPT, moveNPC, showNPC, ensureNPC, walkNPC, npcRoot } from './npcs.js';
import { equine } from './beasts.js';
import { makeBoat } from './mounts.js';
import * as T from './talk.js';
import { toast, banner, fade, wait, openPanel, closePanel, addCoins, rich } from './ui.js';
import { SFX, music } from './audio.js';
import { HOOK, addScripts, fundQuest, fundOf, fundAdd, cast } from './quests.js';
import { HOOKS as JOBHOOKS } from './jobs.js';

let E, W, P, CHAT;
const GT = glowTex(), V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
function mesh(geo, mat, p, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
const box = (p, w, h, d, mat, x, y, z, ry, rx, rz) => mesh(new THREE.BoxGeometry(w, h, d), mat, p, x, y, z, ry, rx, rz);
const glow = (p, color, s, x = 0, y = 0, z = 0, op = 0.6) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); g.scale.setScalar(s); g.position.set(x, y, z); g.renderOrder = 5; p.add(g); return g; };
const plaque = (p, text, w, h, o, x, y, z, ry = 0) => { const tx = wordTex(text, o), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, transparent: true, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: tx })); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; };
const ground = (x, z) => W.groundAt(x, z, 300);

// ------------------------------------------------------------------ setup
export function initCauses(e, w, p, chat) {
  E = e; W = w; P = p; CHAT = chat;
  buildBarn(); buildHarbor(); buildWim(); buildCanoe();
  addScripts({ barnNight, saltLaunch, saltWhisper, wimFair });
  // the jars, and charity shifts for each
  jar('s_barn', { name: 'the feed bucket', title: '🪣 Barnaby’s feed bucket', sub: 'For a winter barn for six rescued ponies', pos: () => B.bucketW, onFund: k => fillTo(B.coins, k, 0.36), helped: 'Barnaby takes off his hat and holds it to his chest.',
    shift: 'Pim the creature-keeper will match every Lumen you earn for *the feed bucket*, so every word you spell counts twice.', matcher: 'Pim' });
  jar('s_kingfisher', { name: 'the harbor tin', title: '🥫 The harbor tin', sub: 'For a new boat for Old Salt. Shh! It is a secret.', pos: () => H.tinW, onFund: k => { fillTo(H.coins, k, 0.2); if (k >= 1) setBoat(1); }, helped: 'Somewhere on the pier, Otis does a tiny secret dance.',
    shift: 'Mr. Gilt the jeweller will match every Lumen you earn for *the harbor tin*, so every word you spell counts twice.', matcher: 'Mr. Gilt' });
  E.onUpdate(tick);
  // what people say, before and after
  CHAT.wim = G.flags.wimParty ? ['That was the BEST birthday. Even better than the fair. The fair does not have Hilde.', 'I am learning one long word every day from my dictionary. Today is {kaleidoscope}. Tomorrow is also {kaleidoscope}. It is a hard one.', 'Six more weeks with this cast. Then I am going to run EVERYWHERE.']
    : ['Hi. I am Wim. I broke my leg. It is fine.', 'Everybody is going to the Spring Fair on Saturday. I can see them walk past. It is fine.', 'Pip says I am very brave. I do not feel very brave. I feel very sat down.'];
  if (G.flags.barnBuilt) CHAT.barnaby = ['Thistle has been looking for you. Well, she pretends she has not.', 'Bramble lets everybody brush him now. Pepper and Nutmeg share one stall even though they each have their own. Silly things.', 'Best barn in the meadows. Warm as toast, and not a drip.'];
  if (G.flags.saltBoat) CHAT.salt = ['Saturday mornin’, first lesson is free. It is always free.', 'Kingfisher Two pulls to the left a bit. So did the first one. I think it is me.', 'Sixty years, and I have never had so many children on the pier.'];
}
// a jar (or bucket, or tin) for a fund step, a panel to give, and a charity shift
function jar(qid, o) {
  HOOK.jars[qid] = { pos: o.pos, panel: () => panel(qid, o), onFund: (have, goal) => { o.onFund(have / goal); burst(o.pos().clone().setY(o.pos().y + 1.2), ['#ffd977', '#fff4c0'], 30, 2, 0.8, 0.16, 1); SFX.coin(); } };
  JOBHOOKS.causes.push({ label: o.name, on: () => !!fundQuest(qid), text: o.shift,
    add: async (n, boss) => { G.stats.given = (G.stats.given || 0) + n; await fundAdd(n * 2, `${boss} sends <b>${n}</b> Lumens to ${o.name}, and ${o.matcher} matches it: <b>+${n * 2}</b>!`, qid); } });
}
function panel(qid, o) {
  const q = fundQuest(qid); if (!q) return; const f = fundOf(q), left = f.goal - f.have, asked = G.quests[q].asked || {}, who = Object.keys(f.step.ask || {});
  const b = openPanel(`<h2>${o.title}</h2><div class="sub">${o.sub}</div>
    <div class="fund"><div class="fund-bar"><i style="width:${Math.min(100, f.have / f.goal * 100)}%"></i></div><div class="fund-n"><b>${f.have}</b> of ${f.goal} Lumens · ${left} to go</div></div>
    <p>You have <b>${G.coins}</b> Lumens. How many will you put in?</p>
    <div class="row2 wrap">${[5, 10, 25, 50, 100].map(n => `<button class="btn ${n > G.coins ? 'ghost' : ''}" data-n="${n}" ${n > G.coins ? 'disabled' : ''}>${n}</button>`).join('')}${left <= G.coins ? `<button class="btn warm" data-n="${left}">Fill it! (${left})</button>` : ''}</div>
    <h3>Other ways to help</h3><p class="sub">${rich(`Work a shift *for ${o.name}* at any workplace (${o.matcher} doubles it), or ask the people with 💬 over their heads.`)}</p>
    <div class="askers">${who.map(id => `<span class="${asked[id] ? 'done' : ''}">${asked[id] ? '✓' : '💬'} ${NPCS[id].short}</span>`).join('')}</div>`);
  b.querySelectorAll('button[data-n]').forEach(x => x.onclick = async () => { const n = +x.dataset.n; if (n > G.coins) return; closePanel(); addCoins(-n);
    G.stats.given = (G.stats.given || 0) + n; await fundAdd(n, `You put <b>${n}</b> Lumen${n === 1 ? '' : 's'} in ${o.name}.${n >= 50 ? ' ' + o.helped : ''}`, qid); });
}
function fillTo(m, k, h) { m.scale.y = 0.04 + Math.min(1, k) * (1 - 0.04); m.visible = k > 0.01; m.userData.h = h; }
// a little coin pile that grows inside a container (scale.y 0..1 of height h)
function coinFill(p, r, h, y) { const g = new THREE.CylinderGeometry(r, r, h, 20); g.translate(0, h / 2, 0); const m = mesh(g, M('#e8b830', { metalness: 0.8, roughness: 0.35, emissive: '#806010', emissiveIntensity: 0.3 }), p, 0, y, 0); m.scale.y = 0.04; return m; }

// the inside of the barn, seen through the door: stalls, straw, a lantern glow
function hayTex() { const c = canvas(128, 140), x = c.getContext('2d'); const g = x.createRadialGradient(64, 40, 4, 64, 60, 90); g.addColorStop(0, '#6a3a18'); g.addColorStop(1, '#1a0c06'); x.fillStyle = g; x.fillRect(0, 0, 128, 140);
  x.fillStyle = '#3a2010'; for (const px of [10, 60, 110]) x.fillRect(px, 30, 8, 110); x.fillRect(0, 70, 128, 6);
  x.fillStyle = '#c8a050'; for (let i = 0; i < 260; i++) x.fillRect(Math.random() * 128, 115 + Math.random() * 25, 4, 1.4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// ------------------------------------------------------------------ Barnaby's paddock: the old shed, the new barn, six ponies
const PC = { x: 174, z: 60 }, PONIES = [['Bramble', '#7a4a2a', '#2a1a10'], ['Clover', '#c8a070', '#f0e0c0'], ['Pepper', '#3a3230', '#1a1412'], ['Nutmeg', '#d8a868', '#fff0d8'], ['Moss', '#8a7a5a', '#4a3a2a'], ['Thistle', '#d8d4cc', '#8a8278']];
let B = null;
function buildBarn() {
  const g = new THREE.Group(); g.position.set(183.5, ground(183.5, 60), 60); g.rotation.y = -Math.PI / 2; W.root.add(g); g.updateMatrixWorld(true);
  const L = (x, y, z) => g.localToWorld(V(x, y, z));
  B = { g, L, ponies: [] };
  const wood = M('#8a3a2a'), dark = M('#3a2418'), trim = M('#e8dcc4'), roofM = M('#4a4038', { roughness: 0.7 });
  // the old shed (before): a few posts, a fallen roof
  B.old = new THREE.Group(); g.add(B.old);
  for (const [x, z, t] of [[-3, -2, 0.1], [3, -2, -0.15], [-3, 2, 0.25], [3, 2.2, 0]]) box(B.old, 0.25, 2.4, 0.25, dark, x, 1.1, z, 0, t, t * 0.6);
  box(B.old, 6.8, 0.12, 2.6, M('#5a4a3a'), 0.4, 0.5, -0.6, 0.2, 0.35, 0.12); box(B.old, 5.2, 0.1, 2.2, M('#4a3e32'), -0.6, 0.3, 1.6, -0.3, -0.25, 0.05);
  for (let k = 0; k < 6; k++) box(B.old, 0.18, 0.06, 1.8, M('#6a5038'), -2 + k * 0.8, 0.08, 2.6 + (k % 2) * 0.4, k * 0.5);
  // the new barn (after)
  B.barn = new THREE.Group(); g.add(B.barn); const w = 8, d = 6, h = 3.4;
  box(B.barn, w, h, d, wood, 0, h / 2, 0);
  for (const s of [-1, 1]) box(B.barn, 0.18, h, 0.2, trim, s * w / 2, h / 2, d / 2 + 0.02);
  box(B.barn, w + 0.2, 0.18, 0.2, trim, 0, h, d / 2 + 0.03);
  const rh = 2.2, half = d / 2 + 0.4, ang = Math.atan2(rh, half), sl = Math.hypot(half, rh);
  for (const s of [-1, 1]) box(B.barn, w + 0.6, 0.16, sl, roofM, 0, h + rh / 2, s * half / 2, 0, s * ang);
  const gab = new THREE.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, rh); gab.closePath();
  for (const s of [-1, 1]) mesh(new THREE.ShapeGeometry(gab), new THREE.MeshStandardMaterial({ color: '#7a3424', side: THREE.DoubleSide }), B.barn, s * w / 2, h, 0, s * Math.PI / 2);
  // doorway (dark, warm inside) with open doors, a lantern, windows
  B.inside = mesh(new THREE.PlaneGeometry(2.6, 2.8), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#c86a2a', emissiveIntensity: 0, map: hayTex() }), B.barn, 0, 1.4, d / 2 + 0.03);
  for (const s of [-1, 1]) { const dr = box(B.barn, 1.3, 2.8, 0.1, M('#a8483a'), s * 1.95, 1.4, d / 2 + 0.6, s * 0.9); box(dr, 1.2, 0.1, 0.12, trim, 0, 0, 0.06, 0, 0, s * 0.9); }
  B.wins = []; for (const x of [-2.9, 2.9]) { const m = mesh(new THREE.PlaneGeometry(0.9, 0.8), new THREE.MeshStandardMaterial({ color: '#2a2030', emissive: '#ffb060', emissiveIntensity: 0 }), B.barn, x, 2.0, d / 2 + 0.03); B.wins.push(m); box(B.barn, 1.0, 0.1, 0.1, trim, x, 1.55, d / 2 + 0.05); }
  B.lampG = glow(B.barn, '#ffb060', 1.4, 0, 3.0, d / 2 + 0.45, 0); B.lamp = new Lamp('#ffb060', 0, 16, 1.5); B.lamp.position.set(0, 3.0, d / 2 + 1); B.barn.add(B.lamp);
  box(B.barn, 0.3, 0.4, 0.3, M('#1e1a24', { metalness: 0.6 }), 0, 3.0, d / 2 + 0.4);
  // a name plaque for every pony, along the header
  B.plaques = PONIES.map(([n], i) => plaque(B.barn, n, 1.15, 0.38, { color: '#3a2410', bg: '#f0e0b8', round: 18, font: '"EB Garamond", Georgia, serif', w: 384, h: 128, size: 70 }, -3.25 + i * 1.3, h - 0.32, d / 2 + 0.05));
  // the feed bucket, on a post by the paddock gate
  const bk = new THREE.Group(); bk.position.set(171.4, ground(171.4, 43.6), 43.6); W.root.add(bk);
  box(bk, 0.2, 1.0, 0.2, dark, 0, 0.5, 0); mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.42, 18, 1, true), M('#8a8a90', { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }), bk, 0, 1.2, 0);
  mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 20), M('#5a5a60', { metalness: 0.8 }), bk, 0, 1.41, 0, 0, Math.PI / 2);
  B.coins = coinFill(bk, 0.29, 0.36, 1.0); B.bucketW = V(171.4, ground(171.4, 43.6), 43.6);
  plaque(bk, 'For the ponies', 0.7, 0.24, { color: '#3a2410', bg: '#f4e4c0', round: 16, font: '"Dancing Script", "EB Garamond", cursive', w: 384, h: 128 }, 0, 0.75, 0.12);
  W.circles.push({ x: 171.4, z: 43.6, r: 0.35 });
  // six ponies
  PONIES.forEach(([name, coat, mane], i) => { const p = equine({ coat, mane, size: name === 'Thistle' ? 0.62 : 0.68 + (i % 3) * 0.04, shaggy: true, socks: i % 2 === 0, dapple: name === 'Thistle' });
    p.userData.name = name; W.root.add(p); B.ponies.push({ g: p, name, x: 0, z: 0, ry: 0, to: null, sp: 1.4, ph: Math.random() * 6 }); });
  const q = G.quests.s_barn; if (q && fundQuest('s_barn')) fillTo(B.coins, fundOf('s_barn').have / fundOf('s_barn').goal, 0.36);
  setBarn(!!G.flags.barnBuilt);
}
function setBarn(on, lit = on) {
  B.old.visible = !on; B.barn.visible = on; barnLit(lit);
  B.g.parent && B.bucketW && (B.coins.parent.visible = !on);
  W.removeBlocker(B.blk); const c = B.g.localToWorld(V(0, 0, 0));
  B.blk = W.addBlocker(on ? { x: c.x, z: c.z, hw: 3.2, hd: 4.2, c: 1, s: 0, h: 6 } : { x: c.x, z: c.z, hw: 1.5, hd: 3.2, c: 1, s: 0, h: 1 });
  // the ponies: huddled in the rain before; grazing after (Thistle lives with you now)
  const huddle = [[166, 64], [167.5, 65.5], [165, 66], [168.5, 63.5], [166.5, 67.5]], graze = [[170, 54], [178, 66], [168, 66], [172, 69], [163, 60]];
  B.ponies.forEach((p, i) => { const thistle = p.name === 'Thistle';
    if (thistle) { p.g.visible = !on; p.x = 163.6; p.z = 51.6; p.ry = Math.PI * 1.25; }
    else { const s = on ? graze[i] : huddle[i]; p.x = s[0]; p.z = s[1]; p.ry = on ? i * 1.3 : Math.atan2(PC.x - p.x, PC.z - p.z) + 0.4 * (i - 2); p.g.visible = true; }
    p.to = null; place(p); });
  B.plaques.forEach(m => { m.material.emissiveIntensity = on ? 0.35 : 0; });
}
function barnLit(k) { B.inside.material.emissiveIntensity = 0.16 * k; B.wins.forEach(m => { m.material.emissiveIntensity = 0.75 * k; m.material.color.set(k ? '#ffffff' : '#2a2030'); }); B.lampG.material.opacity = 0.55 * k; B.lamp.intensity = 3 * k; }
function place(p) { p.g.position.set(p.x, ground(p.x, p.z), p.z); p.g.rotation.y = p.ry; }
const trot = (p, x, z, sp = 1.4) => new Promise(r => { p.to = [x, z]; p.sp = sp; p.done = r; });

// ------------------------------------------------------------------ the harbor: a tin on the pier, and (later) Kingfisher Two
let H = null;
function buildHarbor() {
  H = {};
  const t = new THREE.Group(); t.position.set(2.6, ground(2.6, 97.5), 97.5); W.root.add(t);
  box(t, 0.6, 0.5, 0.5, M('#6a5030'), 0, 0.25, 0, 0.3);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 18, 1, true), M('#b8c0c8', { metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide }), t, 0, 0.67, 0);
  H.coins = coinFill(t, 0.18, 0.2, 0.52); H.tinW = V(2.6, ground(2.6, 97.5), 97.5); H.tin = t;
  plaque(t, 'Shh! For Salt', 0.5, 0.18, { color: '#3a2410', bg: '#f4e4c0', round: 14, font: '"Dancing Script", "EB Garamond", cursive', w: 384, h: 128 }, 0, 0.3, 0.27);
  W.circles.push({ x: 2.6, z: 97.5, r: 0.4 });
  if (fundQuest('s_kingfisher')) fillTo(H.coins, fundOf('s_kingfisher').have / fundOf('s_kingfisher').goal, 0.2);
  // Salt's mooring post at the side of the pier: empty since the storm, with a snapped rope; the old Kingfisher's bow pokes out of the water
  const post = new THREE.Group(); post.position.set(2.7, ground(2.7, 110.2), 110.2); W.root.add(post);
  mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.1, 10), M('#4a3626'), post, 0, 0.5, 0); mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10), M('#3a2a1e'), post, 0, 1.07, 0);
  mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 14), M('#c8b088', { roughness: 1 }), post, 0, 0.82, 0, 0, Math.PI / 2);
  H.rope = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 5), M('#c8b088', { roughness: 1 }), post, 0.45, 0.35, 0.05, 0, 0, 0.75);   // the snapped end, trailing in the water
  H.tie = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 5), M('#c8b088', { roughness: 1 }), post, 0.85, 0.45, 0.1, 0, 0, Math.PI / 2 + 0.15);   // tied to the new boat
  W.circles.push({ x: 2.7, z: 110.2, r: 0.2 });
  const wreck = new THREE.Group(); wreck.position.set(6.8, -0.75, 113.4); wreck.rotation.set(-0.75, -0.4, 0.25); W.root.add(wreck); H.wreck = wreck;
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#4e6478', { roughness: 1 })); hull.scale.set(0.8, 0.55, 2.1); hull.position.set(0, -0.25, 0); wreck.add(hull);
  mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), M('#4a3626'), wreck, 0, -0.05, 2.05);   // the stem post at the bow
  mesh(new THREE.TorusGeometry(0.8, 0.04, 6, 24), M('#6a4a32'), wreck, 0, -0.25, 0, 0, Math.PI / 2, 0).scale.set(1, 2.6, 1);   // the gunwale, round the rim
  mesh(new THREE.BoxGeometry(1.5, 0.06, 0.12), M('#4a3626'), wreck, 0, 0.0, -0.6); mesh(new THREE.BoxGeometry(1.4, 0.06, 0.12), M('#4a3626'), wreck, 0, 0.0, 0.4);
  // the new boat: blue, with a stove and her name on both sides
  const b = makeBoat(); b.scale.setScalar(1.45); b.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '7a4a2a') { o.material = o.material.clone(); o.material.color.set('#2a5a9a'); } });
  b.position.set(5.5, -0.55, 110.5); b.rotation.y = 0.25; W.root.add(b); H.boat = b;
  mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 8), M('#2a2a2a', { metalness: 0.6 }), b, 0, 0.6, -0.9); H.smoke = glow(b, '#ffb070', 0.25, 0, 0.85, -0.9, 0.1);
  for (const s of [-1, 1]) plaque(b, 'Kingfisher Two', 1.1, 0.22, { color: '#f4ecd8', bg: 'rgba(0,0,0,0)', font: '"EB Garamond", Georgia, serif', w: 512, h: 110, size: 72 }, s * 0.84, 0.3, 0.3, s * Math.PI / 2);
  // a sailcloth over her until the launch
  H.cloth = mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#e8dcc0', { roughness: 1, side: THREE.DoubleSide }), b, 0, 0.3, 0); H.cloth.scale.set(0.95, 0.6, 2.0);
  const rib = mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20), M('#c83a3a'), H.cloth, 0, 0.6, 0, 0, Math.PI / 2); rib;
  const sq = G.quests.s_kingfisher; setBoat(G.flags.saltBoat ? 2 : sq && !sq.done && sq.step >= 1 ? 1 : 0);
}
// 0: nothing yet, 1: built in secret, under a cloth, 2: launched
function setBoat(k) { if (!H) return; H.boat.visible = k > 0; H.cloth.visible = k === 1; H.cloth.scale.set(0.95, 0.6, 2.0); H.cloth.position.set(0, 0.3, 0); H.smoke.visible = k === 2; H.tin.visible = k < 2 && !G.flags.saltBoat && !!fundQuest('s_kingfisher'); H.wreck.visible = k === 0; H.rope.visible = k < 2; H.tie.visible = k === 2; }

// ------------------------------------------------------------------ Wim's door: a chair, a footstool, and (after) bunting
let Wm = null;
function buildWim() {
  const x = 16.5, z = 44.8, g = new THREE.Group(); g.position.set(x, ground(x, z), z); W.root.add(g); Wm = { g };
  const wood = M('#8a5a32');
  // a child's chair: Wim's hips sit at about 0.36 m, so the seat is low and short
  box(g, 0.5, 0.05, 0.4, wood, 0, 0.225, -0.13); box(g, 0.5, 0.62, 0.06, wood, 0, 0.55, -0.35, 0, -0.1);
  for (const [a, b2] of [[-0.22, 0.04], [0.22, 0.04], [-0.22, -0.3], [0.22, -0.3]]) box(g, 0.05, 0.22, 0.05, wood, a, 0.11, b2);
  box(g, 0.44, 0.03, 0.36, M('#c84a5a', { roughness: 1 }), 0, 0.262, -0.13);   // cushion
  box(g, 0.4, 0.3, 0.4, wood, 0.05, 0.15, 0.62); box(g, 0.36, 0.06, 0.36, M('#e8e0d0', { roughness: 1 }), 0.05, 0.32, 0.62);   // footstool
  W.circles.push({ x, z: z + 0.2, r: 0.6 });
  // party things (after): bunting over the door, a little table with the cake
  Wm.party = new THREE.Group(); g.add(Wm.party);
  const cols = ['#e84a5a', '#f0c040', '#4ab0e0', '#6ac060', '#c870e0'];
  for (let k = 0; k < 15; k++) { const u = k / 14, fx = -3.2 + u * 6.4, fy = 3.1 - Math.sin(u * Math.PI) * 0.55;
    const tri = new THREE.Shape(); tri.moveTo(-0.16, 0); tri.lineTo(0.16, 0); tri.lineTo(0, -0.34); tri.closePath();
    mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ color: cols[k % 5], side: THREE.DoubleSide, roughness: 0.9, emissive: cols[k % 5], emissiveIntensity: 0.15 }), Wm.party, fx, fy, 0.9); }
  const tb = new THREE.Group(); tb.position.set(1.15, 0, 0.55); Wm.party.add(tb); Wm.table = tb;
  mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), M('#f4ecdc'), tb, 0, 0.72, 0); mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 8), wood, tb, 0, 0.36, 0);
  Wm.cake = new THREE.Group(); Wm.cake.position.y = 0.75; tb.add(Wm.cake);
  mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.2, 24), M('#f8e8f0'), Wm.cake, 0, 0.1, 0); mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.15, 24), M('#ffd8e8'), Wm.cake, 0, 0.27, 0);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.185, 24), new THREE.MeshStandardMaterial({ map: wordTex('WIM', { color: '#c8305a', bg: 'rgba(0,0,0,0)', font: '"Dancing Script", Georgia, cursive', w: 256, h: 256, size: 110 }), transparent: true }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.351; Wm.cake.add(top);
  Wm.flames = []; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), M(cols[k % 5]), Wm.cake, Math.cos(a) * 0.15, 0.4, Math.sin(a) * 0.15); Wm.flames.push(glow(Wm.cake, '#ffc060', 0.14, Math.cos(a) * 0.15, 0.48, Math.sin(a) * 0.15, 0.9)); }
  Wm.party.visible = !!G.flags.wimParty; Wm.cake.visible = !!G.flags.wimParty; Wm.flames.forEach(f => { f.visible = false; });
  // kites (only during the party)
  Wm.kites = [];
}

// ------------------------------------------------------------------ Otis's canoe on the canal, by Gargoyle Bridge
// The Inkwyrm licked her name off: she drifts about with a blank board until the Inkwyrm is calmed (main quest 4).
let canoe = null;
function buildCanoe() {
  const g = new THREE.Group(); W.root.add(g); const named = !!(G.quests.m4 && G.quests.m4.done);
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#2a7a6a', { roughness: 0.8, side: THREE.DoubleSide })); hull.scale.set(0.5, 0.32, 1.7); g.add(hull);
  mesh(new THREE.BoxGeometry(0.8, 0.04, 0.16), M('#8a5a32'), g, 0, -0.08, 0.3); mesh(new THREE.BoxGeometry(0.06, 0.05, 1.5), M('#c8a050'), g, 0.05, -0.02, 0, 0.6, 0, 0.3);
  for (const sd of [-1, 1]) plaque(g, named ? 'Dabchick' : '', 0.6, 0.14, { color: '#f4ecd8', bg: 'rgba(20,40,40,0.6)', round: 10, font: '"EB Garamond", Georgia, serif', w: 384, h: 90, size: 60 }, sd * 0.47, -0.08, 0.7, sd * Math.PI / 2 - sd * 0.06);
  canoe = { g, ph: 0 };
}
// ------------------------------------------------------------------ every frame
let snow = null;
// Wim's plaster cast, on his right leg, as soon as his model has loaded
function wimCast() { const r = npcRoot('wim'); if (!r) return; let leg = null, foot = null; r.traverse(o => { if (o.isBone && /R_LowerLeg$/.test(o.name)) leg = leg || o; if (o.isBone && /R_Foot$/.test(o.name)) foot = foot || o; }); if (!leg || !foot) return;
  r.updateMatrixWorld(true); const fl = leg.worldToLocal(foot.getWorldPosition(V(0, 0, 0))), len = fl.length(), dir = fl.clone().normalize();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, len * 1.05, 12), M('#f6f2ea', { roughness: 0.95 })); c.position.copy(dir).multiplyScalar(len * 0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  const toes = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), M('#f6f2ea', { roughness: 0.95 })); toes.position.copy(dir).multiplyScalar(len * 1.02); leg.add(c); leg.add(toes);
  // the scribbled names of his friends
  const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0665, 0.0765, len * 0.5, 12, 1, true), new THREE.MeshStandardMaterial({ map: castTex(), transparent: true })); sc.position.copy(c.position); sc.quaternion.copy(c.quaternion); leg.add(sc);
  Wm.cast = c; }
function castTex() { const cv = canvas(256, 128), x = cv.getContext('2d'); x.font = '700 30px "Comic Sans MS", "Chalkboard SE", cursive'; [['PIP', '#c83a3a', 10, 40], ['GET WELL', '#2a6ad8', 70, 95], ['❤', '#e84a8a', 180, 45]].forEach(([w, c, a, b]) => { x.fillStyle = c; x.fillText(w, a, b); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function tick(dt, t) {
  if (Wm && !Wm.cast && (t % 1) < dt * 1.5) wimCast();
  if (B) for (const p of B.ponies) { if (!p.g.visible) continue;
    if (p.to) { const dx = p.to[0] - p.x, dz = p.to[1] - p.z, d = Math.hypot(dx, dz); if (d < 0.08) { p.to = null; p.done && p.done(); p.done = null; } else { const s = Math.min(d, p.sp * dt); p.x += dx / d * s; p.z += dz / d * s; let a = Math.atan2(dx, dz) - p.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); p.ry += a * Math.min(1, dt * 6); } place(p); }
    if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 60 && p.g.tick) p.g.tick(dt, t + p.ph, p.to ? p.sp : 0); }
  if (canoe) { const k = t * 0.06; canoe.g.position.set(14 + Math.sin(k) * 6, -0.72 + Math.sin(t * 1.2) * 0.03, 61 + Math.sin(k * 1.7) * 2.2); canoe.g.rotation.set(Math.sin(t * 0.9) * 0.04, Math.cos(k) * 0.6 + Math.sin(k * 1.7) * 0.3, Math.sin(t * 1.1) * 0.05); }
  if (H && H.boat.visible) { H.boat.position.y = -0.55 + Math.sin(t * 1.3) * 0.04; H.boat.rotation.z = Math.sin(t * 0.9) * 0.03; H.boat.tick && H.boat.tick(dt, t, 0); }
  if (Wm) { Wm.flames.forEach((f, i) => { if (f.visible) f.scale.setScalar(0.13 + Math.sin(t * 14 + i) * 0.02); }); Wm.kites.forEach(k => k.tick(t)); }
  if (snow) snow.tick(dt);
}
function makeSnow(cx, cz, n = 1800, color = '#ffffff', fall = 1.1, size = 0.13) {
  const pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { pos[i * 3] = cx + (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 24; pos[i * 3 + 2] = cz + (Math.random() - 0.5) * 60; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0, depthWrite: false, map: GT, blending: THREE.AdditiveBlending })); E.scene.add(pts);
  let k = 0; return { pts, on: true, tick(dt) { k = Math.min(1, k + dt * (this.on ? 0.5 : -0.8)); pts.material.opacity = 0.9 * Math.max(0, k);
    for (let i = 0; i < n; i++) { pos[i * 3 + 1] -= fall * dt * (0.7 + (i % 5) * 0.12); pos[i * 3] += Math.sin(i + pos[i * 3 + 1] * 0.7) * dt * 0.35; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] += 24; } g.attributes.position.needsUpdate = true;
    if (!this.on && k <= 0) { pts.removeFromParent(); snow = null; } } };
}

// ------------------------------------------------------------------ a small kit for the ending scenes
// cast: { id: [x, z, lookAtX, lookAtZ] } in world space. Everyone is put back where they were afterwards.
async function sceneStart(cast) {
  await fade(true); const keep = {};
  for (const id in cast) { const n = NPCS[id], [x, z, lx, lz] = cast[id]; keep[id] = { home: n.home.slice(), x: n.x, z: n.z, ry: n.ry, hidden: n.hidden, sit: n.sit };
    moveNPC(id, x, z, Math.atan2(lx - x, lz - z), false); n.keep = true; n.hidden = false; }
  P.locked = true; document.body.classList.add('cine'); NPCOPT.scene = true;
  await Promise.race([Promise.all(Object.keys(cast).map(id => ensureNPC(id).catch(() => {}))), wait(12000)]);
  for (const id in cast) showNPC(id, true);
  return keep;
}
async function sceneEnd(keep, after) {
  T.T.fixed = false; T.close(); NPCOPT.scene = false; await fade(true);
  for (const id in keep) { const o = keep[id], n = NPCS[id]; moveNPC(id, o.x, o.z, o.ry, false); n.home = o.home; n.keep = false; n.hidden = o.hidden; if (o.sit !== undefined) n.sit = o.sit; }
  after && after(); P.lookAt = null; P.locked = false; document.body.classList.remove('cine'); music.cue('journey', 3); save(); await fade(false);
}
const cam = (pos, tgt) => { P.lookAt = { pos, target: tgt }; };
const say = (who, text, o) => T.say(who, text, o);
const face = (id, f) => { const r = npcRoot(id), A = r && r.userData.A; if (A) A.face = f; };
const turnTo = (id, x, z) => { const n = NPCS[id]; n.ry = Math.atan2(x - n.x, z - n.z); n.home = [n.x, n.z, n.ry]; };
async function talkBox() { await T.open(null); T.T.fixed = true; }
const hideBox = on => { document.querySelector('#talk').style.opacity = on ? 0 : ''; };

// ------------------------------------------------------------------ THE WINTER BARN: first snow
async function barnNight() {
  const door = B.L(0, 0, 4.2), th = B.ponies.find(p => p.name === 'Thistle');
  const bs = B.L(2.7, 0, 5.4), keep = await sceneStart({ barnaby: [bs.x, bs.z, door.x - 6, door.z], whisker: [168.5, 50.5, 170, 60], juniper: [167, 52, 170, 60], wynn: [169.6, 49.6, 170, 60], ladle: [171.5, 50, 172, 60], quill: [173, 49.4, 173, 60] });
  setBarn(true, 0); B.ponies.forEach(p => { if (p.name !== 'Thistle') { p.g.visible = true; } });
  const huddle = [[166, 64], [167.5, 65.5], [165, 66], [168.5, 63.5], [166.5, 67.5]]; B.ponies.forEach((p, i) => { if (p.name === 'Thistle') { p.g.visible = true; p.x = 163.6; p.z = 51.6; p.ry = Math.PI * 1.25; } else { p.x = huddle[i][0]; p.z = huddle[i][1]; } place(p); });
  B.coins.parent.visible = false;
  P.place(171.8, 55.6, Math.atan2(door.x - 171.8, door.z - 55.6));
  snow = makeSnow(174, 58); music.cue('memory', 3);
  cam(V(158, 7, 72), V(176, 1.5, 58));
  await wait(300); banner('The next night', 'Barnaby Meadows, the first snow', '#e8f0ff', 3200); await fade(false); await wait(3200);
  await talkBox();
  cam(V(168, 2.6, 46.5), V(178, 2.2, 60));
  await say('barnaby', 'There she stands. Fresh timber, a proper roof, not one single drip. Built in a day by half of Spell Town.');
  await say('ladle', 'Smells of pine and carrots. The two best smells.');
  await say('juniper', 'It is SNOWING! Clover, look! It is snowing on you!');
  await say('barnaby', 'One thing left. It wants a light on inside. Would you do the honours, $NAME?');
  await cast({ spell: 3, title: '🏮 Light the barn', scene: 'Spell the words to warm every lantern in the new barn.', quit: false });
  // the barn comes alight
  let k = 0; every(dt => { k = Math.min(1, k + dt * 0.8); barnLit(k); return k < 1; }); SFX.bell(); flash(door.clone().setY(3), '#ffb060', 14, 0.6);
  await wait(1200);
  await say('barnaby', 'Right then. In you go, my lovelies. One at a time.');
  const calls = [['Bramble. Brave old Bramble. First, like always.', 0], ['Clover. Do NOT eat the door, Clover.', 1], ['Pepper and Nutmeg. Together, of course. You two never could be apart.', 2], ['And Moss. Slow and steady, Moss. There is no hurry now.', 4]];
  cam(B.L(-7, 2.6, 9), B.L(0, 1.3, 2));
  const walkIn = async i => { const p = B.ponies[i], a = B.L(0, 0, 5.5), b = B.L(0, 0, 1.2); await trot(p, a.x, a.z, 1.6); await trot(p, b.x, b.z, 1.2); p.g.visible = false;
    B.plaques[i].material.emissiveIntensity = 0.9; burst(B.plaques[i].getWorldPosition(V(0, 0, 0)), ['#ffd977', '#fff4c0'], 26, 1.6, 0.8, 0.12, 0.6); SFX.right(2 + i); };
  for (const [line, i] of calls) { await say('barnaby', line); hideBox(true); if (i === 2) { const a = walkIn(2); await wait(700); await Promise.all([a, walkIn(3)]); } else await walkIn(i); hideBox(false); }
  // Thistle stays out in the snow, alone at the fence
  cam(V(160.2, 1.6, 55.2), V(163.8, 1.0, 51.4));
  await say('barnaby', 'Come on, Thistle. Come on, little one. It is warm inside.');
  await wait(800);
  await say('barnaby', 'She will not come. Six months, and she still waits at that fence for the fair to come back for her.');
  await say('whisker', 'Oh, the poor little thing. Look at the snow on her mane.');
  const c = await T.choose(['Go over to Thistle, very slowly', 'Kneel down in the snow and wait']);
  P.place(165.8, 54.4, Math.atan2(th.x - 165.8, th.z - 54.4));
  cam(V(167.2, 1.5, 51.0), V(164.6, 1.0, 53.0));
  await say('you', c === 0 ? 'Hello, Thistle. It is all right. You do not have to come. I will just stand here with you.' : 'Hello, Thistle. I will wait right here. As long as you like.');
  hideBox(true); await wait(1600);
  // she turns, and walks to you
  th.ry = Math.atan2(P.pos.x - th.x, P.pos.z - th.z); place(th); await wait(900);
  const near = V(P.pos.x + Math.sin(P.yaw) * 1.45, 0, P.pos.z + Math.cos(P.yaw) * 1.45); await trot(th, (th.x + near.x) / 2, (th.z + near.z) / 2, 0.55);
  await wait(700); await trot(th, near.x, near.z, 0.5); SFX.neigh(); burst(V(near.x, 1.3, near.z), ['#ffffff', '#e8f0ff'], 24, 1.2, 1, 0.1, 0.2);
  hideBox(false); music.cue('home', 4);
  cam(V(166.0, 2.2, 49.6), V(165.4, 1.0, 53.6));
  await say('juniper', 'She... she went to them. She WENT to them!');
  await say('barnaby', 'Six months I have tried. Six months.', {});
  await say('barnaby', 'She was never waiting for the fair at all. She was waiting for you.');
  await say('juniper', 'I am not crying. It is snow. It is snow on my face.');
  await say('wynn', 'It is not snowing on your face, Juniper. You have a hood on.');
  await say('barnaby', 'She will not go in without you, will she? Well then. Walk her in.');
  hideBox(true); cam(B.L(-6, 2.6, 10), B.L(0, 1.3, 2));
  P.place(B.L(1.2, 0, 7).x, B.L(1.2, 0, 7).z, Math.atan2(door.x - B.L(1.2, 0, 7).x, door.z - B.L(1.2, 0, 7).z));
  th.x = B.L(-0.6, 0, 7.4).x; th.z = B.L(-0.6, 0, 7.4).z; place(th); await wait(600);
  const a = B.L(0, 0, 5.2), b = B.L(0, 0, 1.2); await trot(th, a.x, a.z, 0.9); await trot(th, b.x, b.z, 0.8); th.g.visible = false;
  B.plaques[5].material.emissiveIntensity = 0.9; burst(B.plaques[5].getWorldPosition(V(0, 0, 0)), ['#ffd977', '#fff4c0', '#ffffff'], 60, 2.4, 1.2, 0.16, 0.4); SFX.levelup();
  hideBox(false);
  await say('barnaby', 'Thistle. Last one in, and the most welcome.');
  await say('barnaby', 'She is yours now, if you will have her. Ride her whenever you like. And come and visit the others. The barn door is always open.');
  T.T.fixed = false; T.close();
  banner('Thistle chose you', 'six ponies, warm and dry, and one of them is yours', '#e8f0ff', 5000); SFX.fanfare();
  await wait(4600);
  G.flags.barnBuilt = 1;
  await sceneEnd(keep, () => { setBarn(true); snow && (snow.on = false); CHAT.barnaby = ['Thistle has been looking for you. Well, she pretends she has not.', 'Bramble lets everybody brush him now. Pepper and Nutmeg share one stall even though they each have their own. Silly things.', 'Best barn in the meadows. Warm as toast, and not a drip.']; });
  setTimeout(() => toast('🐴 <b>Thistle</b> is in your bag, under Rides. She will carry you anywhere.', 6000), 1200);
}

// ------------------------------------------------------------------ KINGFISHER TWO: the launch
async function saltWhisper() {
  await T.open(null);
  await say('otis', 'Psst! Over here! Shh, do not let Grandpa Salt see!');
  await say('otis', 'Everybody he taught to row is putting Lumens in a secret tin, at the end of the pier. For a NEW boat. A surprise!');
  await say('otis', 'Will you help fill it? And do not tell him. I already nearly told him twice.');
  T.close(); setBoat(0);
}
async function saltLaunch() {
  const keep = await sceneStart({ salt: [-0.2, 84, 0, 100], otis: [-2.4, 101.4, 5, 110], starburst: [2.6, 102.6, 5, 110], tibby: [-3.4, 99.2, 5, 110], gilt: [4.0, 100.8, 5, 110], hester: [0.6, 103.0, 5, 110] });
  setBoat(1); H.tin.visible = false;
  P.place(1.4, 84.6, 0); music.cue('memory', 3);
  cam(V(4.2, 1.9, 80.5), V(0.4, 1.3, 85));
  await wait(300); banner('The next night', 'Harbor Steps, at the end of the pier', '#bfe0ff', 3200); await fade(false); await wait(3000);
  await talkBox(); cam(V(2.4, 1.75, 88.6), V(0.4, 1.35, 84.3));
  await say('salt', 'A walk down the pier, at this hour? You are a strange one. What is all this about, then?');
  await say('you', 'You will see.');
  await say('salt', 'Hmph. In my day, young folk did not have secrets.');
  hideBox(true); cam(V(-5, 3, 92), V(1, 1.2, 101));
  const w1 = walkNPC('salt', -0.4, 98.6, 1.1); P.place(1.4, 97.4, 0); await w1; turnTo('salt', 5.5, 110.5); hideBox(false);
  cam(V(-1.5, 1.7, 95.5), V(1.5, 1.5, 102));
  await say('otis', 'SURPRISE! Sorry. Sorry. I mean. Surprise.', { gesture: 'raise' });
  await say('salt', 'Otis? Hester? Gilt, in his good coat? What are you all doing out on my pier?');
  await say('otis', 'Look! Look at the water, Grandpa!');
  await say('otis', '$NAME, the knots! Undo the knots!');
  await cast({ spell: 3, title: '🪢 Untie the sailcloth', scene: 'Three good sailor’s knots. Spell a word to undo each one.', quit: false });
  // the sailcloth comes off
  cam(V(-1.0, 2.6, 100.0), V(5.5, 0.4, 110.5)); hideBox(true); await wait(500); SFX.whoosh();
  let t = 0; every(dt => { t += dt; const k = Math.min(1, t / 1.4); H.cloth.position.set(0, 0.3 + k * 3, -k * 2); H.cloth.scale.set(0.95 * (1 - k * 0.6), 0.6 * (1 - k * 0.7), 2.0 * (1 - k * 0.5)); if (k >= 1) H.cloth.visible = false; return k < 1; });
  await wait(1500); H.smoke.visible = true; burst(V(5.5, 1, 110.5), ['#ffd977', '#bfe0ff', '#ffffff'], 80, 4, 1.2, 0.2, 0.4); flash(V(5.5, 2, 110.5), '#ffe0a0', 16, 0.6); SFX.bell();
  await wait(1500); hideBox(false);
  cam(V(2.2, 1.65, 100.6), V(-0.4, 1.45, 98.6)); face('salt', { surprised: 0.7 });
  await say('salt', 'That is... that is a Kingfisher.');
  await say('salt', 'Blue hull. Ash oars. A little stove at the back, for the cold mornin’s. Just like the old girl, only better.');
  cam(V(10.5, 2.0, 111.8), V(5.6, 0.2, 110.9)); await wait(900);
  await say('salt', 'Kingfisher... Two.');
  cam(V(2.2, 1.65, 100.6), V(-0.4, 1.45, 98.6)); face('salt', { sad: 0.3, happy: 0.4 });
  await say('otis', 'Everybody chipped in! Mrs. Teaspoon, and Mr. Gilt, and Hester, and Hilde, and me. But mostly them.');
  await say('tibby', 'Two sugars, Salt. Thirty years of two sugars. Now you can boil your own kettle out on the water.');
  await say('hester', 'Eleven times you fished me out of the old one. The water is only teaching you, Hester. I never forgot it.');
  await say('gilt', 'I never did catch that gold coin I fell in after. I caught something much better, the day you pulled me out.');
  cam(V(-2.6, 1.7, 100.4), V(-0.4, 1.5, 98.6));
  await say('salt', 'Sixty years I have rowed this harbor. I never once thought anybody was watching.');
  await say('salt', 'Every child who ever sat in my boat, all grown up, and here you are. Here you all are.');
  await say('salt', 'Well. A boat is no good tied to a post. Saturday mornin’, harbor children. First lesson is free.');
  await say('otis', 'It is always free!');
  await say('salt', 'It is always free.');
  face('salt', { happy: 0.8 });
  await say('salt', 'And you. You first. Kingfisher Two is half yours, I reckon. You can row her any time you like.');
  // Hilde's fireworks over the lake
  hideBox(true); cam(V(-2, 2.2, 96), V(8, 10, 140)); music.cue('home', 4);
  for (let i = 0; i < 7; i++) setTimeout(() => rocket(V(-14 + i * 6, -0.5, 132 + (i % 2) * 8), 28 + i * 2, i), i * 420);
  await wait(4800); hideBox(false);
  await say('starburst', 'I told you I would make it go BANG.');
  T.T.fixed = false; T.close();
  banner('Kingfisher Two is launched', 'sixty years of rowing lessons, and the next sixty starting Saturday', '#bfe0ff', 5000); SFX.fanfare();
  await wait(4500);
  G.flags.saltBoat = 1;
  await sceneEnd(keep, () => { setBoat(2); CHAT.salt = ['Saturday mornin’, first lesson is free. It is always free.', 'Kingfisher Two pulls to the left a bit. So did the first one. I think it is me.', 'Sixty years, and I have never had so many children on the pier.']; });
  setTimeout(() => toast('🛶 Old Salt gave you a <b>Rowing Boat</b> of your own. Ride it from your bag when you are by the water.', 6000), 1200);
}

// ------------------------------------------------------------------ WIM'S BIRTHDAY: the fair comes to Wim
function kite(color, x0, z0, h, ph) {
  const c = canvas(128, 160), x = c.getContext('2d'); x.fillStyle = color; x.beginPath(); x.moveTo(64, 4); x.lineTo(122, 70); x.lineTo(64, 156); x.lineTo(6, 70); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 4; x.beginPath(); x.moveTo(64, 4); x.lineTo(64, 156); x.moveTo(6, 70); x.lineTo(122, 70); x.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(), s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.25 })); g.add(s);
  const tail = []; for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshBasicMaterial({ color: ['#ff4a5a', '#ffd040', '#4ab0ff'][k % 3], side: THREE.DoubleSide })); g.add(b); tail.push(b); }
  W.root.add(g); let up = 0;
  return { g, tick(t) { up = Math.min(1, up + 0.012); const y = 1.5 + up * h + Math.sin(t * 1.3 + ph) * 0.6, xx = x0 + Math.sin(t * 0.5 + ph) * 2.2, zz = z0 + Math.cos(t * 0.4 + ph) * 1.2;
    g.position.set(xx, y, zz); s.rotation.z = Math.sin(t * 1.7 + ph) * 0.3; tail.forEach((b, k) => b.position.set(Math.sin(t * 3 + k + ph) * 0.15 * k, -0.8 - k * 0.32, 0)); } };
}
async function wimFair() {
  const wx = 16.5, wz = 44.8;
  const keep = await sceneStart({ wim: [wx, wz, wx, wz + 5], pip: [wx - 1.1, wz + 0.5, wx, wz + 5], juniper: [wx - 6, wz + 4.6, wx, wz], marigold: [wx + 5.6, wz + 4.8, wx, wz], tock: [wx - 3.8, wz + 5.4, wx, wz], starburst: [wx + 3.4, wz + 5.6, wx, wz] });
  NPCS.wim.sit = true; Wm.party.visible = false; Wm.cake.visible = false;
  for (const id of ['juniper', 'marigold', 'tock', 'starburst']) { NPCS[id].hidden = true; showNPC(id, false); }
  P.place(wx + 1.6, wz + 3.0, Math.atan2(-1.6, -3)); music.cue('porch', 3);
  cam(V(wx + 1.2, 1.8, wz + 4.6), V(wx - 0.3, 0.9, wz));
  await wait(300); banner('Saturday evening', 'outside Pip and Wim’s front door', '#ffd8e8', 3200); await fade(false); await wait(3000);
  await talkBox();
  await say('wim', 'Pip, why are you being weird? You keep looking down the street.');
  await say('pip', 'I am not being weird. Close your eyes.');
  await say('wim', 'Why?');
  await say('pip', 'Just CLOSE them. And no peeking. Peeking is cheating.');
  // everyone tiptoes in
  hideBox(true); cam(V(wx, 4.5, wz + 11), V(wx, 1, wz + 2));
  for (const id of ['juniper', 'marigold', 'tock', 'starburst']) { showNPC(id, true); NPCS[id].hidden = false; }
  const spots = { juniper: [wx - 3.0, wz + 2.8], marigold: [wx + 2.6, wz + 1.6], tock: [wx - 1.8, wz + 3.6], starburst: [wx + 1.0, wz + 3.9] };
  await Promise.all(Object.keys(spots).map(id => walkNPC(id, spots[id][0], spots[id][1], 1.5)));
  for (const id in spots) turnTo(id, wx, wz);
  Wm.party.visible = true; SFX.pop(); await wait(500);
  cam(V(wx + 0.8, 1.5, wz + 2.6), V(wx, 0.95, wz)); hideBox(false);
  await say('pip', 'Okay. Open them!');
  face('wim', { surprised: 0.9 });
  await say('wim', 'What... what is everybody DOING here?');
  await say('juniper', 'Kite Club! GO GO GO!');
  // kites over Canal Walk
  hideBox(true); cam(V(wx, 1.4, wz + 1.6), V(wx, 7, wz + 9));
  Wm.kites = ['#e84a5a', '#f0c040', '#4ab0e0', '#6ac060', '#c870e0', '#ff8a3a', '#e870a8'].map((c, i) => kite(c, wx - 9 + i * 3, wz + 9 + (i % 3) * 1.6, 5 + (i % 3) * 1.5, i * 1.3));
  SFX.whoosh(); await wait(3600); hideBox(false); face('wim', { happy: 0.9 });
  await say('wim', 'Kites! Seven kites! That one looks like a potato!');
  await say('juniper', 'That is MY kite. It is a dragon.');
  cam(V(wx - 0.4, 1.6, wz + 5.8), V(wx - 1.8, 1.0, wz + 3.6));
  await say('tock', 'And now, the clockwork band! Song number one. It is almost in tune.'); SFX.tune(); SFX.kazoo();
  await say('wim', 'It is NOT in tune! I love it!');
  // the cake
  cam(V(wx + 2.8, 1.5, wz + 2.4), V(wx + 1.0, 0.9, wz + 0.4));
  await walkNPC('marigold', wx + 1.7, wz + 0.9, 1.1); turnTo('marigold', wx, wz);
  Wm.cake.visible = true; Wm.flames.forEach(f => { f.visible = false; }); SFX.pop();
  await say('marigold', 'Happy birthday, Wim, love. Your name, in my very best icing. $NAME, will you light the candles?');
  await cast({ spell: 3, title: '🎂 Light the candles', scene: 'Seven candles for Wim. Spell the words to light them all.', quit: false });
  Wm.flames.forEach((f, i) => setTimeout(() => { f.visible = true; }, i * 90)); await wait(700);
  await say('marigold', 'Seven candles, love. Make a wish.');
  await say('wim', 'I have to blow ALL of them? In one go?');
  await say('pip', 'In one go. Big breath.');
  hideBox(true); await wait(700); Wm.flames.forEach((f, i) => setTimeout(() => { f.visible = false; }, i * 70));
  const cp = Wm.cake.getWorldPosition(V(0, 0, 0)); burst(cp.clone().setY(cp.y + 0.6), ['#ff4a5a', '#ffd040', '#4ab0ff', '#6ac060', '#c870e0'], 120, 3.2, 1.6, 0.12, 2); SFX.levelup();
  await wait(1200); hideBox(false);
  await say('wim', 'I wished for... no. If I tell, it will not come true.');
  cam(V(wx + 0.9, 1.45, wz + 2.2), V(wx - 0.4, 0.95, wz));
  await say('wim', 'Pip. Is this... is this the fair? Did the fair come HERE?');
  await say('pip', 'You could not go to the fair. So the fair came to you.');
  await say('wim', 'For ME?', { gesture: 'raise' });
  await say('pip', 'Everybody wanted to come. Everybody.');
  await say('starburst', 'And now. Stand back, everybody. The Kaleidoscope!');
  hideBox(true); cam(V(wx, 1.3, wz + 1.2), V(wx, 14, wz + 14));
  for (let i = 0; i < 9; i++) setTimeout(() => rocket(V(wx - 8 + i * 2, 0, wz + 16), 22 + (i % 3) * 4, i), i * 300);
  await wait(4200); hideBox(false);
  cam(V(wx + 0.8, 1.5, wz + 2.6), V(wx, 0.95, wz));
  await say('wim', '{Yippee}! YIPPEE! That was the best one in the whole history of fireworks!');
  music.cue('home', 4);
  await say('wim', 'Pip says you bought all my presents. Even the dictionary.');
  await say('wim', 'So I made you something. It took me all day. I only used the red crayon a little bit.');
  await say('wim', 'It is you and me and Pip, at the fair. You are the one with the wand. And I wrote the words all by myself. I checked them in my dictionary.');
  await say('you', 'Wim, it is perfect. Happy birthday.');
  await say('wim', 'This is the best birthday anybody ever had. In the whole world. I am going to remember it until I am a hundred.');
  T.T.fixed = false; T.close();
  banner('The fair came to Wim', 'the best birthday in all of Spell Town', '#ffd8e8', 5000); SFX.fanfare();
  await wait(4500);
  G.flags.wimParty = 1;
  await sceneEnd(keep, () => { Wm.kites.forEach(k => k.g.removeFromParent()); Wm.kites = []; Wm.party.visible = true; Wm.cake.visible = true; NPCS.wim.sit = true;
    CHAT.wim = ['That was the BEST birthday. Even better than the fair. The fair does not have Hilde.', 'I am learning one long word every day from my dictionary. Today is {kaleidoscope}. Tomorrow is also {kaleidoscope}. It is a hard one.', 'Six more weeks with this cast. Then I am going to run EVERYWHERE.']; });
  setTimeout(() => showDrawing(), 1500);
}

// ------------------------------------------------------------------ Wim's drawing (a keepsake in your bag)
export function showDrawing() {
  const c = canvas(720, 500), x = c.getContext('2d'), J = (v, k = 2.2) => v + (Math.random() - 0.5) * k;
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, 720, 500);
  const crayon = (col, w, pts, close) => { for (let pass = 0; pass < 2; pass++) { x.strokeStyle = col; x.globalAlpha = pass ? 0.45 : 0.85; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(J(a), J(b)) : x.moveTo(J(a), J(b))); if (close) x.closePath(); x.stroke(); } x.globalAlpha = 1; };
  // crayon shading: back-and-forth strokes inside a circle, or a rectangle
  const hatch = (col, rowW, a = 0.5, lw = 3.2) => { x.strokeStyle = col; x.globalAlpha = a; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); rowW.forEach(([y, x0, x1], i) => { const L = i % 2 ? [x1, x0] : [x0, x1]; i ? x.lineTo(J(L[0], 4), J(y, 2)) : x.moveTo(L[0], y); x.lineTo(J(L[1], 4), J(y + 1.5, 2)); }); x.stroke(); x.globalAlpha = 1; };
  const scrib = (col, cx, cy, r) => { const rows = []; for (let y = cy - r * 0.92; y <= cy + r * 0.92; y += 4.5) { const w = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2)); rows.push([y, cx - w, cx + w]); } hatch(col, rows, 0.6); };
  const band = (col, y0, y1, a = 0.35) => { const rows = []; for (let y = y0; y <= y1; y += 7) rows.push([y, 8, 712]); hatch(col, rows, a, 4); };
  // night sky, a moon, stars; the big wheel; bunting
  band('#3a6ae0', 8, 250, 0.3);
  scrib('#f0d040', 640, 70, 34); for (let k = 0; k < 9; k++) { const sx = 40 + k * 70, sy = 30 + (k % 3) * 40; crayon('#f0d040', 3, [[sx - 8, sy], [sx + 8, sy]]); crayon('#f0d040', 3, [[sx, sy - 8], [sx, sy + 8]]); }
  const wcx = 560, wcy = 220; crayon('#c83a3a', 4, Array.from({ length: 25 }, (_, i) => [wcx + Math.cos(i / 24 * 6.28) * 90, wcy + Math.sin(i / 24 * 6.28) * 90]));
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; crayon('#c83a3a', 3, [[wcx, wcy], [wcx + Math.cos(a) * 90, wcy + Math.sin(a) * 90]]); scrib(['#4ab0e0', '#f0c040', '#6ac060'][k % 3], wcx + Math.cos(a) * 90, wcy + Math.sin(a) * 90, 12); }
  crayon('#6a4a2a', 4, [[wcx - 60, 420], [wcx, wcy], [wcx + 60, 420]]);
  crayon('#4a8a3a', 6, [[0, 430], [720, 430]]); band('#4a9a3a', 436, 492, 0.4);
  // three people: you (with your hair colour and a wand), Pip, Wim with a cast
  const hair = (G.look && G.look.hair) || '#a0442a';
  const person = (px, h, hairCol, body, o = {}) => { const top = 430 - h; crayon('#3a2a1a', 3, [[px, top + 46], [px, top + h * 0.62]]); scrib(body, px, top + h * 0.45, h * 0.16);
    crayon('#3a2a1a', 3, [[px, top + h * 0.62], [px - 18, 430]]); crayon(o.cast ? '#ffffff' : '#3a2a1a', o.cast ? 9 : 3, [[px, top + h * 0.62], [px + 18, 430]]); if (o.cast) crayon('#bbbbbb', 2, [[px + 6, top + h * 0.75], [px + 16, top + h * 0.8]]);
    crayon('#3a2a1a', 3, [[px - 26, top + 70], [px, top + 56], [px + 26, top + 70]]);
    crayon('#e8a070', 3, Array.from({ length: 17 }, (_, i) => [px + Math.cos(i / 16 * 6.28) * 22, top + 22 + Math.sin(i / 16 * 6.28) * 22]));
    scrib(hairCol, px, top + 6, 20); x.fillStyle = '#3a2a1a'; x.fillRect(px - 9, top + 20, 4, 4); x.fillRect(px + 6, top + 20, 4, 4);
    crayon('#c83a3a', 2.5, [[px - 8, top + 32], [px, top + 36], [px + 8, top + 32]]);
    if (o.wand) { crayon('#6a4a2a', 4, [[px + 26, top + 70], [px + 60, top + 30]]); scrib('#f0d040', px + 62, top + 28, 12); } };
  person(150, 230, hair, '#8a5ad8', { wand: true }); person(270, 190, '#3a2414', '#e8a82a'); person(360, 160, '#c8783a', '#3a7ab8', { cast: true });
  x.font = '700 30px "Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive'; x.fillStyle = '#2a5ad8';
  x.fillText(`${(G.name || 'friend').toUpperCase()}`, 92, 470); x.fillText('PIP', 245, 470); x.fillText('ME', 340, 470);
  x.fillStyle = '#c83a3a'; x.font = '700 40px "Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive'; x.save(); x.translate(60, 150); x.rotate(-0.05); x.fillText('THANK YOU', 0, 0); x.restore();
  x.fillStyle = '#2a8a3a'; x.font = '700 26px "Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive'; x.fillText('LOVE FROM WIM, AGE 7', 60, 190);
  openPanel(`<h2>🖍 Wim’s Drawing</h2><div class="sub">Drawn in crayon by Wim, aged seven. Every word spelled correctly. He checked.</div>
    <div style="text-align:center"><img src="${c.toDataURL()}" style="max-width:100%;border-radius:8px;box-shadow:0 0 0 10px #8a5a30,0 0 0 12px #3a2410,0 10px 30px #000a;margin:16px 0"></div>`);
}
