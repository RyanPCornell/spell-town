// The people of Spell Town. Each is a VRoid model (shared with the Wren Ashby books), recoloured so the
// town has its own faces. Models stream in as you come near (they are big) and go away when you leave.
import * as THREE from 'three';
import { ART } from './cfg.js';
import { makeVRMPerson } from './vrm.js';
import { tint } from './look.js';
import { G } from './save.js';
function nameTex(name, sub) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 160; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(16,10,34,.55)'; x.beginPath(); x.roundRect(20, 18, 600, 124, 40); x.fill();
  x.shadowColor = '#ffcf70'; x.shadowBlur = 14; x.fillStyle = '#fff2c8'; let fs = 52; x.font = `700 ${fs}px Cinzel, Georgia, serif`; while (x.measureText(name).width > 570 && fs > 26) { fs -= 2; x.font = `700 ${fs}px Cinzel, Georgia, serif`; } x.fillText(name, 320, 62);
  x.shadowBlur = 0; x.fillStyle = '#c8b8f0'; x.font = 'italic 30px "EB Garamond", Georgia, serif'; x.fillText(sub || '', 320, 114);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// shop: which door they stand beside. at: fixed spot [x, z, ry]. wander: metres they stroll around their spot.
export const NPCS = {
  mayor:     { name: 'Mayor Odalys Pennyworth', short: 'Mayor Pennyworth', vrm: 'vale', tint: { top: '#5a2a8a' }, at: [-14, -9, 0.6], title: 'Mayor of Spell Town', smile: 0.35 },
  wick:      { name: 'Bartholomew Wick', short: 'Mr. Wick', vrm: 'quibble', tint: { top: '#7a3020' }, shop: 'guild', title: 'Master Lamplighter' },
  quill:     { name: 'Constable Ferris Quill', short: 'Constable Quill', vrm: 'bellweather', tint: { top: '#1a2a5a', hair: '#2a2420' }, at: [22, 10, -0.7], title: 'Town Constable', wander: 6 },
  pip:       { name: 'Pip Fairweather', short: 'Pip', vrm: 'kid-b', tint: { top: '#c86a2a', hair: '#e8c070' }, at: [-8, 20, 2.6], title: 'Newsie', kid: true, wander: 8 },
  hollis:    { name: 'Postmaster Hollis Pell', short: 'Postmaster Pell', vrm: 'towns-m', tint: { top: '#2f4a96', hair: '#b4aeb6' }, shop: 'post', title: 'Keeper of the Owl Post' },
  nell:      { name: 'Nell Inkwhistle', short: 'Editor Inkwhistle', vrm: 'mom', tint: { top: '#3a3a4a', hair: '#1a1412' }, shop: 'gazette', title: 'Editor of the Gazette' },
  larkspur:  { name: 'Lettie Larkspur', short: 'Lettie', vrm: 'pruitt', tint: { top: '#d87aa0', hair: '#e8c070' }, shop: 'florist', title: 'Florist' },
  marigold:  { name: 'Marigold Crumb', short: 'Marigold', vrm: 'grandma', tint: { top: '#e8a040' }, shop: 'bakery', title: 'Baker', smile: 0.4 },
  sugarplum: { name: 'Sugarplum Delacroix', short: 'Miss Sugarplum', vrm: 'towns-f', tint: { top: '#e870a8', hair: '#f2e6c8' }, shop: 'sweets', title: 'Sweet-maker', smile: 0.45 },
  tibby:     { name: 'Tibby Teaspoon', short: 'Mrs. Teaspoon', vrm: 'pruitt', tint: { top: '#2a6a5a' }, shop: 'tea', title: 'Tea-shop keeper' },
  ladle:     { name: 'Rufus Ladle', short: 'Mr. Ladle', vrm: 'dad', tint: { top: '#8a4a1a', hair: '#3a2416' }, shop: 'hearth', title: 'Cook' },
  velour:    { name: 'Madame Velour', short: 'Madame Velour', vrm: 'nightingale', tint: { top: '#6a2a6a' }, shop: 'tailor', title: 'Tailor' },
  hatter:    { name: 'Ambrose Hatter', short: 'Mr. Hatter', vrm: 'ashgrove', tint: { top: '#1f6a76', hair: '#e8e8f0' }, shop: 'hatter', title: 'Hatter' },
  gilt:      { name: 'Casimir Gilt', short: 'Mr. Gilt', vrm: 'delgado', tint: { top: '#a8842a' }, shop: 'gilt', title: 'Jeweller' },
  ilse:      { name: 'Ilse Thornquist', short: 'Ilse', vrm: 'wexley', tint: { top: '#2a1a4a', hair: '#d8d8e0' }, shop: 'wands', title: 'Wandmaker and duelling teacher' },
  hester:    { name: 'Hester Fennimore', short: 'Hester', vrm: 'fernhollow', tint: { top: '#1a4a3a', hair: '#8a5ad8' }, shop: 'potions', title: 'Potion-brewer' },
  folio:     { name: 'Mistress Folio', short: 'Mistress Folio', vrm: 'librarian', tint: { top: '#4a2a1a' }, shop: 'books', title: 'Bookseller and Head Librarian' },
  tock:      { name: 'Gideon Tock', short: 'Mr. Tock', vrm: 'dad', tint: { top: '#c85a2a', hair: '#8a8a90' }, shop: 'toys', title: 'Toymaker' },
  whisker:   { name: 'Pim Whisker', short: 'Pim', vrm: 'thimble', tint: { top: '#6a7a3a' }, shop: 'pets', title: 'Keeper of creatures' },
  zephyr:    { name: 'Zephyr Gale', short: 'Zephyr', vrm: 'towns-m', tint: { top: '#3a8ad8', hair: '#e8c070' }, shop: 'brooms', title: 'Broom-maker and racer' },
  mirabel:   { name: 'Madame Mirabel', short: 'Madame Mirabel', vrm: 'towns-f', tint: { top: '#5a2a9a', hair: '#1a1412' }, shop: 'wonder', title: 'Keeper of the Wonder Emporium' },
  starburst: { name: 'Hilde Starburst', short: 'Hilde', vrm: 'brack', tint: { top: '#b8282e' }, shop: 'fireworks', title: 'Fireworks-maker', scale: 1.15 },
  plum:      { name: 'Odette Plum', short: 'Mrs. Plum', vrm: 'grandma', tint: { top: '#7a3a5a', hair: '#e8e0d8' }, shop: 'nook', title: 'Keeper of the Cozy Nook', smile: 0.4 },
  tabitha:   { name: 'Tabitha Turnabout', short: 'Tabitha', vrm: 'wexley', tint: { top: '#1f7a86', hair: '#c8623a' }, shop: 'rental', title: 'Keeper of the Borrowing House', smile: 0.4 },
  salt:      { name: 'Old Salt Marrow', short: 'Old Salt', vrm: 'towns-m', tint: { top: '#1a2a4a', hair: '#d8d8e0' }, shop: 'tackle', title: 'Fisher' },
  barnaby:   { name: 'Barnaby Hale', short: 'Barnaby', vrm: 'dad', tint: { top: '#4a7a3a', hair: '#a0442a' }, shop: 'stables', title: 'Stable-keeper' },
  wynn:      { name: 'Wynn Featherby', short: 'Wynn', vrm: 'stu-c', tint: { top: '#8a5a2a', hair: '#c8783a' }, shop: 'aerie', title: 'Hippogriff keeper', kid: true },
  fenna:     { name: 'Fenna of the Moonwood', short: 'Fenna', vrm: 'mom', tint: { top: '#2a6a3a', hair: '#4ab060' }, shop: 'grove', title: 'Dryad of the Moonwood', smile: 0.3 },
  orrin:     { name: 'Orrin Ashlock', short: 'Orrin', vrm: 'quibble', tint: { top: '#1a1a3a', hair: '#d8d8e0' }, shop: 'observatory', title: 'Stargazer' },
  juniper:   { name: 'Juniper', short: 'Juniper', vrm: 'kid-a', tint: { top: '#6a4ab0' }, at: [30, -60, 0], title: 'Kite-flier', kid: true, wander: 10 },
  otis:      { name: 'Otis', short: 'Otis', vrm: 'kid-d', tint: { top: '#e8a82a' }, at: [-40, 48, 0], title: 'Canal-skipper', kid: true, wander: 10 },
  wren:      { name: 'Wren Ashby', short: 'Wren', vrm: 'wren', at: [6, -40, 3.0], title: 'Visiting from Quillmoor', kid: true, smile: 0.35 },
  ada:       { name: 'Ada Finch', short: 'Ada', vrm: 'ada', at: [8, -41.2, 3.4], title: 'Visiting from Quillmoor', kid: true },
  keeper:    { name: 'Lumen Light’s keeper, Morrow', short: 'Morrow', vrm: 'delgado', tint: { top: '#2a4a6a', hair: '#e8e8f0' }, at: [86, 190, 0.4], title: 'Lighthouse keeper' },
  theo:      { name: 'Theo Hazelby', short: 'Theo', vrm: 'theo', tint: { top: '#c8843a' }, at: [-32.1, -55.1, Math.PI], title: 'Nana Hazel’s grandson', kid: true, smile: 0.3 },
  wim:       { name: 'Wim Fairweather', short: 'Wim', vrm: 'kid-c', tint: { top: '#3a7ab8' }, at: [16.5, 44.75, 0], title: 'Pip’s little brother', kid: true, sit: true },
  hazel:     { name: 'Hazel Hazelby', short: 'Nana Hazel', vrm: 'grandma', tint: { top: '#4a5a9a', hair: '#ecebf2' }, at: [-34.4, -54.2, Math.PI], title: 'Schoolteacher, fifty years', hidden: true, smile: 0.4 },
  morwenna:  { name: 'Morwenna Quell', short: 'Morwenna', vrm: 'nightingale', tint: { top: '#150f2a', hair: '#e8e8f0' }, at: [0, 0, 0], title: 'The Unwriter', hidden: true, smile: 0 },
};

export const NPCOPT = { scene: false };   // scene: a cutscene is on (no name tags, nobody turns to stare at you)
const LOAD_R = 55, DROP_R = 95, SHOW_R = 85;
let E, W, P; const live = {};   // id -> { root, state }
let loading = false;
const dummy = new THREE.Vector3();

export function initNPCs(e, w, p) {
  E = e; W = w; P = p;
  for (const id in NPCS) {
    const n = NPCS[id]; n.id = id;
    if (n.shop) { const d = W.doors.find(d => d.id === n.shop) || W.places[n.shop]; if (d) { const ry = d.ry ?? 0, ax = Math.cos(ry), az = -Math.sin(ry), fx = Math.sin(ry), fz = Math.cos(ry);
        n.home = [d.x + ax * 2.3 + fx * 0.6, d.z + az * 2.3 + fz * 0.6, ry]; } else n.home = [0, 0, 0]; }
    else n.home = n.at.slice();
    n.x = n.home[0]; n.z = n.home[1]; n.ry = n.home[2]; n.tx = n.x; n.tz = n.z; n.pause = 2 + Math.random() * 4;
    if (G.flags['npc_' + id]) Object.assign(n, G.flags['npc_' + id]);   // a quest moved them
  }
}
// quests can move people, hide them or show them (remembered in the save)
export function moveNPC(id, x, z, ry = 0, keep = true) { const n = NPCS[id]; n.x = n.tx = x; n.z = n.tz = z; n.ry = ry; n.home = [x, z, ry]; if (keep) G.flags['npc_' + id] = { home: n.home, x, z, ry, hidden: n.hidden }; const L = live[id]; if (L) place(L.root, n); }
export function showNPC(id, on = true) { const n = NPCS[id]; n.hidden = !on; G.flags['npc_' + id] = Object.assign(G.flags['npc_' + id] || {}, { hidden: n.hidden, home: n.home, x: n.x, z: n.z, ry: n.ry }); if (live[id]) live[id].root.visible = on; }
export const npcRoot = id => live[id] && live[id].root;
function place(root, n) { root.position.set(n.x, W.groundAt(n.x, n.z, 50), n.z); root.rotation.y = n.ry; }

export async function ensureNPC(id) {
  if (live[id]) return live[id].root; const n = NPCS[id];
  if (live[id + '_p']) return live[id + '_p'];
  const pr = (async () => {
    const root = await makeVRMPerson(ART + 'vrm/' + n.vrm + '.vrm?v=2', { smile: n.smile ?? 0.25, scale: n.scale, texMax: 512 });
    const m = root.userData.model;
    if (n.tint) { if (n.tint.hair) tint(m, /Hair/i, n.tint.hair); if (n.tint.top) tint(m, /Tops|Onepiece/, n.tint.top); if (n.tint.bottom) tint(m, /Bottoms/, n.tint.bottom); }
    // a name over the head, shown when you are close
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex(n.short, n.title), transparent: true, depthWrite: false, fog: false }));
    lab.scale.set(2.4, 0.6, 1); lab.position.y = (n.kid ? 1.55 : 2.05) * (n.scale || 1); lab.material.opacity = 0; root.add(lab); root.userData.label = lab;
    place(root, n); root.visible = !n.hidden; E.scene.add(root);
    live[id] = { root, n }; delete live[id + '_p']; return root;
  })();
  live[id + '_p'] = pr; return pr;
}
function drop(id) { const L = live[id]; if (!L) return; L.root.removeFromParent(); L.root.dispose && L.root.dispose(); const lab = L.root.userData.label; if (lab) { lab.material.map.dispose(); lab.material.dispose(); } delete live[id]; }

export function nearestNPC(maxD = 3.2) {
  let best = null, bd = maxD;
  for (const id in live) { const L = live[id]; if (!L.root || !L.n || L.n.hidden || L.n.busy) continue; const d = Math.hypot(L.n.x - P.pos.x, L.n.z - P.pos.z); if (d < bd && Math.abs(L.root.position.y - P.pos.y) < 3) { bd = d; best = L.n; } }
  return best;
}
export function npcDist(id) { const n = NPCS[id]; return Math.hypot(n.x - P.pos.x, n.z - P.pos.z); }

let scan = 0;
export function updateNPCs(dt, t) {
  scan -= dt;
  if (scan < 0) { scan = 0.5;
    // stream: the nearest unloaded person within range loads next (one at a time)
    if (!loading) { let best = null, bd = LOAD_R; for (const id in NPCS) { const n = NPCS[id]; if (live[id] || n.hidden) continue; const d = Math.hypot(n.x - P.pos.x, n.z - P.pos.z); if (d < bd) { bd = d; best = id; } }
      if (best) { loading = true; ensureNPC(best).catch(e => console.warn('npc', best, e)).finally(() => { loading = false; }); } }
    for (const id in live) { const L = live[id]; if (!L.n) continue; if (Math.hypot(L.n.x - P.pos.x, L.n.z - P.pos.z) > DROP_R && !L.n.keep) drop(id); }
  }
  for (const id in live) {
    const L = live[id]; if (!L.n) continue; const n = L.n, root = L.root, A = root.userData.A;
    const d = Math.hypot(n.x - P.pos.x, n.z - P.pos.z);
    root.visible = !n.hidden && d < SHOW_R;
    if (!root.visible) continue;
    // stroll
    if (n.walkTo) { const dx = n.walkTo[0] - n.x, dz = n.walkTo[1] - n.z, dd = Math.hypot(dx, dz), sp = n.walkTo[2] || 1.6;
      if (dd < 0.15) { n.walkTo = null; A.speed = 0; n.onArrive && n.onArrive(); n.onArrive = null; }
      else { n.x += dx / dd * Math.min(dd, sp * dt); n.z += dz / dd * Math.min(dd, sp * dt); turn(n, Math.atan2(dx, dz), dt); A.speed = sp; } }
    else if (n.wander && !n.busy && !n.talking) {
      n.pause -= dt; if (n.pause < 0) { const a = Math.random() * 6.28, r = Math.random() * n.wander; const tx = n.home[0] + Math.cos(a) * r, tz = n.home[1] + Math.sin(a) * r;
        dummy.set(tx, 0, tz); const p2 = { x: tx, z: tz }; W.collide(p2, 0.6, 0); if (Math.hypot(p2.x - tx, p2.z - tz) < 0.05 && W.waterAt(tx, tz) === null) n.walkTo = [tx, tz, n.kid ? 2.2 : 1.4]; n.pause = 3 + Math.random() * 6; }
      A.speed = 0;
    } else A.speed = 0;
    // face you when you come close, otherwise their own way
    if (!n.walkTo && !n.sit) { if (!NPCOPT.scene && (n.talking || d < 4.5)) turn(n, Math.atan2(P.pos.x - n.x, P.pos.z - n.z), dt); else turn(n, n.home[2], dt * 0.5); }
    A.look = 0; if (n.sit !== undefined) A.sit = n.sit ? 1 : 0;
    if (n.held) { const l = root.userData.label; if (l) l.visible = false; continue; }   // somebody else is moving them (wrapped up in a web)
    root.position.set(n.x, W.groundAt(n.x, n.z, root.position.y + 1.2), n.z); root.rotation.y = n.ry;
    const lab = root.userData.label; if (lab) lab.visible = !n.talking && !NPCOPT.scene; if (lab) lab.material.opacity += (((d < 12 && !n.talking) ? 1 : 0) - lab.material.opacity) * Math.min(1, dt * 4);
    if (d < 45) root.tick(dt, t); else if ((t * 10 | 0) % 4 === 0) root.tick(dt * 4, t);
  }
}
function turn(n, want, dt) { let d = want - n.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); n.ry += d * Math.min(1, dt * 5); }
// walk someone somewhere and wait until they are there
export function walkNPC(id, x, z, sp = 1.6) { const n = NPCS[id]; return new Promise(r => { n.walkTo = [x, z, sp]; n.onArrive = r; }); }
