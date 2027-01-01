// The Lantern Watch: a few minutes after you log in somebody runs up and asks you to join. Then, every five minutes or so, a
// horn sounds: a great spider has carried somebody off into the Moonwood. A portal takes you there (quests wait), ten words
// spelled right break the ten threads, and a portal takes you home. Ten different people, ten different places; then it is over.
// Saved in G.flags.web: st (new, yes, done), next (seconds of play until the next horn), call (one is waiting), saved (names' ids),
// have (threads already broken), back (where to put you if the page is reloaded in the middle).
import * as THREE from 'three';
import { G, save } from './save.js';
import { $, el, rich, toast, banner, fade, wait, ask, addCoins, touch, openPanel } from './ui.js';
import { SFX, music } from './audio.js';
import { NPCS, NPCOPT, ensureNPC, moveNPC, showNPC, npcRoot, walkNPC } from './npcs.js';
import { spellRound, S as SPELL } from './spell.js';
import * as T from './talk.js';
import { D } from './duel.js';
import { IN as ROOM, leaveRoom } from './interior.js';
import * as Q from './quests.js';
import * as PT from './portal.js';
import { GAMES } from './games.js';
import { burst, bolt, flash, rocket } from './fx.js';
import { give, equip, drawHotbar, isOn } from './shop.js';
import { MODELS as WEAR } from './wear.js';
import { animateWorn } from './look.js';
import { blob, CY, TO, furMat } from './sculpt.js';
import { glowTex } from './build.js';
import { makeSpider } from './spider.js';
import { makeLair } from './lair.js';

const INVITE = 150, FIRST = 100, GAP = [270, 330], NEED = 10;      // seconds of play
const between = ([a, b]) => Math.round(a + Math.random() * (b - a));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the people
const WATCH = {
  rowan:  { name: 'Rowan Thistlewood', short: 'Rowan', vrm: 'stu-b', tint: { top: '#2f5a44' }, title: 'Captain of the Lantern Watch', kid: true, smile: 0.3 },
  idris:  { name: 'Idris Vane', short: 'Idris', vrm: 'stu-d', tint: { top: '#33496e' }, title: 'The Lantern Watch', kid: true, smile: 0.2 },
  sorrel: { name: 'Sorrel Ashdown', short: 'Sorrel', vrm: 'cordelia', tint: { top: '#5a3a5e' }, title: 'The Lantern Watch', kid: true, smile: 0.2 },
};
// in the order they are taken. at: the clearing. how: the news. thanks: what they say when they are free
export const CALLS = [
  { id: 'tansy', at: [-165, 0], skin: 'dusk', size: 1.0, npc: { name: 'Tansy Mayhew', short: 'Tansy', vrm: 'kid-a', tint: { top: '#a83a5a', hair: '#a0442a' }, title: 'Berry-picker', kid: true },
    how: 'Tansy was out picking moonberries, and all we found was her basket.',
    thanks: ['You did it! You really did it! Ten words, and every thread went *ping*!', 'I kept telling myself a friend would come. I just did not know it would be the most {valiant} speller in the whole valley. Thank you!'] },
  { id: 'bram', at: [-195, 50], skin: 'moss', size: 1.08, npc: { name: 'Bram Oakley', short: 'Bram', vrm: 'dad', tint: { top: '#7a4a2a', hair: '#2a1c14' }, title: 'Woodcutter' },
    how: 'Bram the woodcutter stopped to eat his lunch under the wrong tree.',
    thanks: ['Well, bless my boots. I can feel my toes again!', 'I have cut wood in this forest for twenty years, and I never saw anything so {gallant}. I owe you a great big favor, my friend. Thank you.'] },
  { id: 'posy', at: [-165, -42.5], skin: 'night', size: 1.05, npc: { name: 'Posy Whitlock', short: 'Posy', vrm: 'towns-f', tint: { top: '#3a8a7a', hair: '#6a3a1e' }, title: 'Lacemaker' },
    how: 'Posy the lacemaker went to look at a pretty web. The web belonged to somebody.',
    thanks: ['Oh! Oh, thank you! I thought I would be hanging there until spring!', 'I make lace, you know, and I must admit that was very fine work. But I like it much better from the outside. I shall sew you into every story I tell!'] },
  { id: 'ned', at: [-207.5, -40], skin: 'ash', size: 1.1, npc: { name: 'Ned Tumbledown', short: 'Ned', vrm: 'kid-d', tint: { top: '#c8602a', hair: '#3e2416' }, title: 'Tree-climber', kid: true },
    how: 'Ned climbed the tallest tree in the wood to see the moon. Something was already up there.',
    thanks: ['That was the scariest thing that has ever happened to me. And the best rescue!', 'I was full of {bravado} this morning. Now I am mostly full of thank-you. Thank you, thank you, thank you!'] },
  { id: 'elm', at: [-187.5, 145], skin: 'dusk', size: 1.12, npc: { name: 'Professor Alder Elm', short: 'Professor Elm', vrm: 'ashgrove', tint: { top: '#5a5a2a', hair: '#c8c0b4' }, title: 'Mushroom scholar' },
    how: 'Professor Elm was counting mushrooms, and backed right into the web while writing down the number.',
    thanks: ['Remarkable! Most remarkable! Four hundred and twelve mushrooms, one enormous spider and one brilliant speller!', 'My dear friend, I have read of heroes in very old books. I never expected to be saved by one. You have my deepest thanks.'] },
  { id: 'clementine', at: [-180, 90], skin: 'moss', size: 1.15, npc: { name: 'Clementine Dray', short: 'Clementine', vrm: 'pruitt', tint: { top: '#d88a2a', hair: '#3e2416' }, title: 'Apple-cart driver' },
    how: 'Clementine’s apple cart rolled into town all by itself. Clementine was not in it.',
    thanks: ['Is it over? Is it gone? Oh, let me look at you!', 'You were so calm! One {ghastly} spider, ten hard words, and you never even blinked. There will be apples on your doorstep for a year. Thank you, dear heart.'] },
  { id: 'jory', at: [-280, -32.5], skin: 'night', size: 1.18, npc: { name: 'Old Jory Fiddlewick', short: 'Old Jory', vrm: 'towns-m', tint: { top: '#6a2a2a', hair: '#e0dcd8' }, title: 'Fiddler' },
    how: 'Old Jory’s fiddle has gone quiet in the middle of a tune. He never stops in the middle of a tune.',
    thanks: ['Ha! Snap, snap, snap! Prettier than any music I ever played!', 'I am going to write a song about this, and your name will be in every verse. Thank you, young friend. From the bottom of my old heart.'] },
  { id: 'juno', at: [-290, 57.5], skin: 'ash', size: 1.2, npc: { name: 'Juno Starling', short: 'Juno', vrm: 'thimble', tint: { top: '#4a5ab8', hair: '#1a1412' }, title: 'Letter-carrier' },
    how: 'Juno took the shortcut through the wood with the evening post. The letters came back. Juno did not.',
    thanks: ['You came all this way, right into the deepest part of the wood, for me?', 'I have carried a thousand thank-you letters, and not one of them is big enough. So I will just say it. Thank you. I will never forget this.'] },
  { id: 'fig', at: [-332.5, -10], skin: 'dusk', size: 1.25, npc: { name: 'Auntie Fig', short: 'Auntie Fig', vrm: 'grandma', tint: { top: '#4a6a3a', hair: '#cfc8d8' }, title: 'Herb-gatherer', smile: 0.4 },
    how: 'Auntie Fig has gathered herbs in the deep wood for sixty years, and tonight she did not come home for supper.',
    thanks: ['There now. I told that spider somebody would be along for me, and here you are.', 'Sixty years I have walked these woods, and I have never met a braver heart. Come here and let me thank you properly, my darling.'], hug: true },
  { id: 'rowan', at: [-150, -100], skin: 'queen', size: 1.5, queen: true,
    how: 'It is Rowan. Our own captain! The oldest spider of them all, the *Pale Weaver*, came down out of the dark and took Rowan right off the path.',
    thanks: ['I ran all over town looking for an exceptional speller. I am so glad I found you.', 'Nine times you came when the horn blew, and the tenth time you came for me. Thank you, $NAME. The Watch will never have a better friend.'] },
];
for (const id in WATCH) NPCS[id] = Object.assign({ at: [0, 0, 0], hidden: true }, WATCH[id]);
for (const c of CALLS) if (c.npc) NPCS[c.id] = Object.assign({ at: [0, 0, 0], hidden: true }, c.npc);

let E, W, P, chip, card, asked = false, clock = 0, scene = null, busy = false, cardTm = 0;
const st = () => (G.flags.web = G.flags.web || { st: 'new', next: FIRST, saved: [], have: 0 });
const cur = () => CALLS.find(c => !st().saved.includes(c.id));
const on = () => st().st === 'yes' && G.settings.web !== 0;
const quiet = () => !busy && !scene && !SPELL.active && !T.T.on && !D.on && !P.locked && !GAMES.race_t && !document.querySelector('#panel.on, #fade.on, #crier.on') && !document.body.classList.contains('cine') && !document.hidden;
export { stand, away, runway, quiet };
export const rescueState = () => st().st;
export const _scene = () => scene;                 // for tests

export function initRescue(e, w, p, CHAT) {
  E = e; W = w; P = p; const s = st();
  chip = el('button', '', ''); chip.id = 'webChip'; chip.title = 'Spider rescue'; $('#hudTL').appendChild(chip); chip.onclick = () => { if (!quiet()) return; if (st().call) show(); else toast(`You have rescued <b>${st().saved.length} of ${CALLS.length}</b> people. Nobody needs you right now. Listen for the horn!`, 4200); };
  card = el('div', '', ''); card.id = 'webCard'; document.body.appendChild(card);
  CHAT.rowan = ['The Moonwood is peaceful at last. I still carry my lantern, though. Old habits!', 'The Weaver waves at me now. With four legs at once. It is very polite.', 'Every person you saved asks about you, $NAME. Every single one.'];
  if (s.back) { const b = s.back; P.place(b.x, b.z, b.yaw, b.y + 1.5); if (b.mount) setTimeout(() => { if (!P.mount) P.setMount(b.mount, true); G.equip.mount = b.mount; drawHotbar(); }, 1500); delete s.back; if (s.st === 'yes' && s.saved.length < NEED) s.call = 1; save(); }
  if (s.st === 'yes' && !s.call) s.next = Math.min(s.next, 75);      // a new day, or another device: the first horn is not long in coming
  Q.HOOK.log = logRow;
  E.onUpdate(frame); let was = performance.now();
  setInterval(() => { const n = performance.now(), dt = Math.min(2, (n - was) / 1000); was = n; if (!document.hidden) tick(dt); }, 1000); draw();
}

export function tick(dt) {
  const s = st();
  if (s.st === 'done') { const r = npcRoot('rowan'); if (r && !r.userData.staff && !busy) kit('rowan').then(() => { NPCS.rowan.keep = false; }); return; }      // Rowan keeps the cloak and lantern
  if (scene || busy) return;
  if (s.st === 'new') { if (asked || !G.quests.m1 || !(G.quests.m1.done || G.quests.m1.step >= 1)) return; clock += dt; if (clock >= INVITE && quiet() && !ROOM.room && !P.flying && !P.swim) invite(); return; }
  if (s.saved.length >= CALLS.length) { if (quiet() && !ROOM.room) party(); return; }       // the page was closed before the celebration
  if (!on()) return;
  s.next = Math.max(0, s.next - dt);
  if (s.next <= 0 && quiet()) { s.call = 1; s.next = between(GAP); SFX.horn(); show(); save(); }
  draw();
}
function frame(dt, t) {
  for (const id in WATCH) { const r = npcRoot(id); if (r && r.visible && r.userData.worn) animateWorn(r, dt, t, r.userData.A.speed, false); }
  const c = scene; if (!c) return;
  if (c.phase === 'door' && !ROOM.room && !P.locked) c.back = here();        // (locked: already stepping through)
  c.lair && c.lair.tick(dt, t); c.spider && c.spider.root.visible && c.spider.tick(Math.min(dt, 0.05), t);
  if (c.phase === 'free' && !c.leaving && Math.hypot(P.pos.x - c.lair.x, P.pos.z - c.lair.z) > 45) walkHome();
}
const here = () => ({ x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), y: +P.pos.y.toFixed(2), yaw: +P.yaw.toFixed(2), mount: (P.mount && G.equip.mount) || null });

// ---------------------------------------------------------------- how the Watch dresses: a cloak and a lantern on a staff
async function kit(id) {
  NPCS[id].keep = true; const r = await ensureNPC(id), U = r.userData; if (U.staff) return r;      // keep: not let go while the others are loading
  const cape = WEAR.cape({ rowan: '#1f4a38', idris: '#24365a', sorrel: '#46284c' }[id], {}); U.attach(U.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', cape, V(0, 0.1, -0.1)); U.worn = { back: cape };
  const g = new THREE.Group(), m = furMat({ rough: 0.6, sheen: 0.2 });
  blob(g, [CY([0, 0.85, 0], 0.017, 0.85, 0.005, '#6a4a30'), CY([0, 1.72, 0], 0.075, 0.012, 0.005, '#c8a050'), CY([0, 1.95, 0], 0.06, 0.012, 0.005, '#c8a050'), TO([0, 2.01, 0], 0.03, 0.008, '#c8a050'), CY([0.06, 1.835, 0], 0.007, 0.11, 0.003, '#c8a050'), CY([-0.06, 1.835, 0], 0.007, 0.11, 0.003, '#c8a050'), CY([0, 1.835, 0.06], 0.007, 0.11, 0.003, '#c8a050'), CY([0, 1.835, -0.06], 0.007, 0.11, 0.003, '#c8a050')], m, { cell: 0.009, key: 'watchstaff' });
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.8), toneMapped: false })); fl.position.y = 1.83; fl.scale.y = 1.4; g.add(fl);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb860', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); gl.position.y = 1.83; gl.scale.setScalar(1.1); g.add(gl);
  g.scale.setScalar(0.74); g.position.set(-0.19, 0, 0.09); r.add(g); U.staff = g; return r;
}
function stand(id, x, z, ry) { const n = NPCS[id]; n.hidden = false; n.keep = true; n.busy = true; n.walkTo = null; moveNPC(id, x, z, ry, false); n.ry = ry; }
function away(id) { const n = NPCS[id], r = npcRoot(id); n.held = false; n.keep = false; n.hidden = true; n.busy = false; n.walkTo = null; if (r) { if (r.parent !== E.scene) E.scene.add(r); r.visible = false; r.userData.A.mood = null; r.userData.A.gesture = null; } n.x = n.z = 9999; n.home = [9999, 9999, 0]; }   // so far off that their model is let go

// ---------------------------------------------------------------- the invitation
function runway() {           // somewhere in front of you with a clear straight path, so you see them coming
  const f = P.cam.yaw + Math.PI, y = P.pos.y;
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) { const a = f + k * 0.39, sx = Math.sin(a), sz = Math.cos(a); let ok = true, d = 2.5, py = y;
    for (; d <= 27; d += 0.8) { const x = P.pos.x + sx * d, z = P.pos.z + sz * d, q = { x, z }, g = W.groundAt(x, z, py + 1.2), wa = W.waterAt(x, z); W.collide(q, 0.45, g); if (Math.hypot(q.x - x, q.z - z) > 0.02 || Math.abs(g - py) > 0.55 || (wa !== null && g < wa)) { ok = false; break; } py = g; }
    if (ok || d > 18) return { x: P.pos.x + sx * (d - 1.6), z: P.pos.z + sz * (d - 1.6) }; }
  return null;
}
export async function invite() {
  if (busy) return; busy = true; let met = false;
  try {
    const n = NPCS.rowan; await kit('rowan'); const s = runway(); if (!s) { clock = INVITE - 6; return; }
    stand('rowan', s.x, s.z, Math.atan2(P.pos.x - s.x, P.pos.z - s.z)); const r = npcRoot('rowan'); r.visible = true; r.userData.A.gesture = 'wave'; SFX.bell();
    toast('Somebody is running toward you, waving a lantern: <b>“Wait! Please, wait!”</b>', 5000); setTimeout(() => { r.userData.A.gesture = null; }, 2400);
    for (let i = 0; i < 260; i++) {
      const dx = P.pos.x - n.x, dz = P.pos.z - n.z, d = Math.hypot(dx, dz) || 1;
      if (d < 2.7) { n.walkTo = null; if (!SPELL.active && !T.T.on && !P.locked && !document.querySelector('#panel.on, #fade.on, #crier.on')) { met = true; break; } }
      else { const q = { x: n.x, z: n.z }; W.collide(q, 0.4, W.groundAt(n.x, n.z, P.pos.y + 1.5)); n.x = q.x; n.z = q.z; n.walkTo = [P.pos.x - dx / d * 2.2, P.pos.z - dz / d * 2.2, d > 14 ? 8 : 6.2]; }
      if (ROOM.room || P.flying || d > 70 || D.on) break; await wait(150);
    }
    if (!met) { away('rowan'); clock = INVITE - 40; return; }
    asked = true; await T.open('rowan');
    await T.say('rowan', 'Oh, good, you stopped! Let me just... catch... my breath...', { mood: { happy: 0.5 } });
    await T.say('rowan', 'I am Rowan, captain of the Lantern Watch. And I am looking for an *exceptional* speller. Everyone I ask points at you!', { mood: { happy: 0.6 } });
    await T.say('rowan', 'Something is wrong in the Moonwood. Giant spiders have come down from the dark treetops, and they are carrying people off and wrapping them up in {gossamer}!', { mood: { sad: 0.5, surprised: 0.4 } });
    await T.say('rowan', 'Our lanterns keep the spiders back, but nothing we own can cut that web. Every strand is enchanted. Only a word, spelled just right, will break one.');
    await T.say('rowan', 'So here is my question, $NAME. Will you join the Lantern Watch, and help us save the people who have been taken?', { mood: { happy: 0.4 } });
    const c = await T.choose(['Yes! I will join the Lantern Watch.', 'Maybe later.']);
    if (c === 0) {
      await T.say('rowan', 'I knew it! Oh, I could hug you. Welcome to the Watch!', { mood: { happy: 1 }, gesture: 'clap' });
      await T.say('rowan', 'When somebody is taken, you will hear our horn. We will open a portal for you, straight to the spot. *Any quest you are doing will pause while you are gone, and it will be waiting right where you left it.*');
      await T.say('rowan', 'Spell ten words correctly and the web lets go. If the horn blows at a bad time, that is all right. We will hold the spider off until you can come. Keep your {vigil}, friend!', { gesture: 'wave' });
      T.close(); const s2 = st(); s2.st = 'yes'; s2.next = FIRST; G.settings.web = 1; save(); SFX.fanfare(); banner('The Lantern Watch', 'You have joined', '#ffd08a', 3400); draw();
    } else { await T.say('rowan', 'Of course. It is a lot to ask of anybody. I will come and find you again another day, in case you change your mind.', { mood: { happy: 0.3 }, gesture: 'wave' }); T.close(); }
    const a = Math.atan2(n.x - P.pos.x, n.z - P.pos.z); n.busy = true; n.walkTo = [n.x + Math.sin(a) * 30, n.z + Math.cos(a) * 30, 6]; await wait(5200); away('rowan');
  } catch (e) { console.error(e); if (T.T.on) T.close(); away('rowan'); } finally { busy = false; }
}

// ---------------------------------------------------------------- the horn, the card, and the reminder under your quest
function show() {
  const c = cur(); if (!c) return; const n = NPCS[c.id], k = st().saved.length, last = c.queen;
  card.innerHTML = `<div class="cr-h">${last ? 'The horn of the Lantern Watch, one last time' : 'The horn of the Lantern Watch'}</div><div class="cr-t">🕷️ ${n.name} has been taken!</div>
    <p>${rich(c.how)}</p><p>Spell <b>${NEED - (st().have || 0)} words</b> correctly to break the web and set ${last ? 'our captain' : n.short} free.</p>
    <p class="wb-note">${Q.active().length ? 'Going to the rescue <b>pauses your quests</b>. They will be waiting right where you left them.' : 'A portal will bring you back to this very spot afterward.'}</p>
    <div class="wb-dots">${CALLS.map((q, i) => `<i class="${i < k ? 'ok' : i === k ? 'cur' : ''}"></i>`).join('')}<span>${k} of ${CALLS.length} rescued</span></div>
    <div class="row2"><button class="btn ptlbtn" data-go>🌀 Open the portal</button><button class="btn ghost" data-x>Not right now</button></div>`;
  card.classList.add('on'); clearTimeout(cardTm); cardTm = setTimeout(hide, 45000);
  card.querySelector('[data-x]').onclick = () => { hide(); toast(`The Watch will hold the spider off until you can come. Tap the 🕷️ under your quest whenever you are ready.`, 5000); };
  card.querySelector('[data-go]').onclick = () => { hide(); answer(); };
}
function hide() { clearTimeout(cardTm); card.classList.remove('on'); }
function draw() { const s = st(), me = on() && cur(), c = s.call && me, t = c ? `<b>🕷️</b> ${NPCS[c.id].short} needs you!` : `<b>🕷️</b> ${s.saved.length} of ${CALLS.length} rescued`; document.body.classList.toggle('web', !!me && !scene); chip.classList.toggle('calm', !c); if (chip.dataset.t !== t) { chip.dataset.t = t; chip.innerHTML = t; } if (card.classList.contains('on') && !quiet()) hide(); }
function logRow() { const s = st(); if (s.st === 'new') return ''; const k = s.saved.length;
  return `<h3>The Lantern Watch</h3><div class="quest"><div class="qt">🕷️ ${s.st === 'done' ? 'The Moonwood is safe ✓' : `People rescued: ${k} of ${CALLS.length}`}</div><div class="qs">${s.st === 'done' ? 'You saved everyone, and the Pale Weaver keeps the peace.' : s.call ? `<b>${NPCS[cur().id].name}</b> is waiting for you in the Moonwood. Tap the 🕷️ button on the main screen to go.` : 'Listen for the horn. It blows whenever somebody is taken.'}${k ? `<br>Saved: ${s.saved.map(i => NPCS[i].short).join(', ')}` : ''}</div></div>`; }
export function webSetting() { draw(); if (G.settings.web === 0) hide(); }

// ---------------------------------------------------------------- going to the rescue
export async function answer() {
  if (busy || scene) return; busy = true; const c = cur(), s = st();
  try {
    if (ROOM.room) { await fade(true); leaveRoom(); await wait(250); await fade(false); await wait(100); }
    if (!PT.portalReady()) return;
    toast('The Watch is lighting the way...', 2600); await wait(60);
    scene = { c, phase: 'build', back: here() }; draw();
    await build(c);
    // she may have walked into a shop or taken off while the way was being lit
    const sc = scene, L = sc.lair, a = L.at(0.3, 6.6); sc.phase = 'door'; const name = `the rescue of ${NPCS[c.id].short}`;
    const ok = await PT.openFree({ x: a.x, z: a.z, name, at: { x: a.x, z: a.z, yaw: L.yaw + Math.PI }, from: 50, stay: true, onArrive: () => rescue(sc), onClose: () => { if (scene === sc) { clear(); toast('The rescue portal closed. Tap the 🕷️ under your quest to open it again.', 4500); } } });
    if (!ok) clear();
  } catch (e) { console.error(e); clear(); toast('The portal fizzled. Tap the 🕷️ to try again.'); } finally { busy = false; }

}
async function build(c) {
  const sc = scene, light = touch, gy = (x, z) => W.groundAt(x, z, 50);
  const L = sc.lair = makeLair(E, W, c.at[0], c.at[1], { big: !!c.queen }); await wait(30);
  const sp = sc.spider = makeSpider({ skin: c.skin, size: c.size, light, ground: gy }); E.scene.add(sp.root);
  const p = L.at(c.queen ? 2.9 : 2.5, c.queen ? -2 : -1.1); sp.place(p.x, p.z, L.yaw - 0.25); sp.tick(0.016, 1); await wait(30);
  sc.watch = c.queen ? ['sorrel', 'idris'] : ['rowan', 'sorrel', 'idris'];
  for (const id of c.queen ? [...sc.watch, 'rowan'] : sc.watch) await kit(id);
  const face = (lx, lz) => { const a = L.at(lx, lz), b = L.at(0.8, -1); return [a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)]; };
  if (!c.queen) stand('rowan', ...face(-2.0, 5.4)); stand('sorrel', ...face(-4.7, 3.0)); stand('idris', ...face(5.0, 3.6));
  NPCS[c.id].keep = true; const r = await ensureNPC(c.id), n = NPCS[c.id]; Object.assign(n, { hidden: false, keep: true, busy: true, held: true, walkTo: null }); const q = L.at(-1.9, -0.6); n.x = q.x; n.z = q.z; n.home = [q.x, q.z, L.yaw];
  if (r.userData.staff) r.userData.staff.visible = false; if (r.userData.worn && r.userData.worn.back) r.userData.worn.back.visible = false;
  r.userData.A.mood = { sad: 0.7, surprised: 0.3 }; r.userData.A.speed = 0; r.tick(0.02, 1); L.wrap(r);
  for (let i = 0; i < (st().have || 0); i++) L.snap();
}
function clear() {      // take everything down again
  const sc = scene; if (!sc) return; scene = null;
  if (sc.lair) sc.lair.release();
  for (const id of [...(sc.watch || []), sc.c.id]) away(id); const r = npcRoot(sc.c.id); if (r) { if (r.userData.staff) r.userData.staff.visible = true; if (r.userData.worn && r.userData.worn.back) r.userData.worn.back.visible = true; }
  sc.spider && sc.spider.dispose(); sc.lair && sc.lair.dispose(); draw();
}
function cam(L, p, t, cut) { P.lookAt = { pos: L.W3(...p), target: L.W3(...t) }; if (cut) { E.camera.position.copy(P.lookAt.pos); E.camera.lookAt(P.lookAt.target); } }
const tall = () => innerWidth / innerHeight < 1.1;     // an iPad or laptop held upright: stand farther back

async function rescue(sc) {
  const { c, lair: L, spider: sp } = sc, s = st(), n = NPCS[c.id], N = n.short, first = !s.saved.length;
  sc.phase = 'scene'; document.querySelectorAll('.toast').forEach(e => e.remove()); s.back = sc.back; if (P.mount) P.dismount(); P.flying = false; drawHotbar();
  document.body.classList.add('rescue', 'cine'); P.locked = true; NPCOPT.scene = true; T.T.fixed = true; Q.pause(`🕷️ Rescue ${N}! <small>(Your quests are paused.)</small>`); save();
  music.cue(c.queen ? 'mystery' : 'battle', 1.5);
  const line = async (who, t, o) => { await T.say(who, t, o); }, talk = async f => { const k = P.lookAt; await T.open(null); P.lookAt = k; await f(); const m = P.lookAt; T.close(); P.locked = true; document.body.classList.add('cine'); P.lookAt = m; };
  sp.face(P.pos.clone());
  // the spider sees you
  cam(L, [-0.9, 1.0, 5.0], [2.2, 1.45, -1.4], true); await wait(500); sp.rear(2.2); SFX.hiss(); await wait(2300);
  cam(L, [0.2, 1.7, 3.2], [-1.9, 1.75, -0.6]); L.wobble(1);
  const who = c.queen ? 'sorrel' : 'rowan', H = s.have || 0;
  if (c.queen) await talk(async () => {
    await line('rowan', '$NAME! You should not have come. She is not like the others!', { mood: { sad: 0.6, surprised: 0.6 } });
    cam(L, [1.2, 1.0, 4.4], [2.6, 2.4, -2]); await line('The Pale Weaver', '*Sssso. Thissss is the speller. Nine times you have cut my webs, little one. You will not cut the tenth.*'); sp.rear(1.6); SFX.hiss();
    cam(L, [-2.4, 1.6, 5.6], [-4.6, 1.3, 3]); await line('sorrel', 'We are right beside you. Ten words, just like always. You can do this!'); });
  else await talk(async () => {
    await line(c.id, first ? 'Help! Oh, please help! I am stuck fast!' : ['Over here! Up here! Please hurry!', 'Is somebody there? Oh, thank goodness!', 'Careful! It is right behind you! No, in front of you! It is everywhere!'][s.saved.length % 3], { mood: { sad: 0.6, surprised: 0.5 } });
    cam(L, [-0.7, 1.35, 2.3], [-1.3, 0.75, 5.6]);
    await line('rowan', H ? 'You came back! The web is already weaker. Finish what you started!' : first ? 'You made it! We will keep the spider busy with our lanterns. See those ten glowing threads? Every word you spell right will snap one.' : ['Good, you are here! Ten threads, ten words. We have your back!', 'Lanterns up, everyone! Our speller is here!', 'Steady now. It does not like the light, and it does not like good spelling!'][s.saved.length % 3]); });
  // ten words
  const view = () => cam(L, tall() ? [0.6, 4.2, 13.6] : [0.5, 3.1, 10.2], tall() ? [0.1, -1.4, 0] : [0.1, 0.1, 0]);
  view(); let idle = setInterval(() => { if (scene === sc && SPELL.active) { Math.random() < 0.5 ? sp.rear(1.1) : L.wobble(0.7); } }, 8000);
  for (;;) {
    const r = await spellRound({ need: NEED, have: s.have || 0, title: `🕷️ Free ${N}`, scene: `Every word you spell right breaks a thread. *Ten* set ${N} free.`,
      onWord(ok) {
        if (ok) { s.have = (s.have || 0) + 1; s.words = (s.words || 0) + 1; save(); const from = V(P.pos.x, P.pos.y + 1.35, P.pos.z); bolt(from, L.mid(), '#ffe2a0', 0.4, 0.8).then(() => { if (scene !== sc) return; const at = L.snap(); SFX.snap(s.have); if (at) flash(at, '#dfe8ff', 14, 0.4); sp.flinch(1); }); }
        else { sp.rear(1.5); SFX.hiss(); L.wobble(1); } } });
    if (!r.quit) break;
    const k = NEED - (s.have || 0), a = await ask(`${N} still needs you`, `Only *${k} more word${k > 1 ? 's' : ''}*! You can also go back now, and the Watch will hold on until you return. The threads you broke stay broken.`, ['Keep spelling', 'Go back for now']);
    if (a !== 0) { clearInterval(idle); s.call = 1; s.next = between(GAP); await home(sc); return; }
    view();
  }
  clearInterval(idle); await wait(700);
  s.saved.push(c.id); s.have = 0; s.call = 0; s.next = between(GAP); save(); refreshLog();
  if (c.queen) await weaver(sc, talk, line); else await flee(sc);
  // the silk falls away
  const r = npcRoot(c.id); cam(L, [0.3, 1.7, 4.2], [-1.9, 1.2, -0.6]); await wait(700); r.userData.A.mood = { happy: 1 }; L.open(); SFX.heal(); flash(L.mid(), '#fff0d0', 11, 0.9); music.cue('home', 1.5);
  while (!L.dropped()) await wait(60); await wait(250);
  L.release(); const y = W.groundAt(n.x, n.z, 50); E.scene.add(r); r.position.set(n.x, y, n.z); n.ry = L.yaw + 0.25; n.held = false; if (r.userData.worn && r.userData.worn.back) r.userData.worn.back.visible = true; if (r.userData.staff) r.userData.staff.visible = true;
  SFX.fanfare(); banner(`${N} is free!`, `${s.saved.length} of ${CALLS.length} rescued`, '#ffd977', 3200);
  for (const id of sc.watch) { const A = npcRoot(id).userData.A; A.mood = { happy: 1 }; A.gesture = 'clap'; setTimeout(() => { A.gesture = null; }, 3200); }
  await wait(1700);
  // they come over to you, and say thank you properly
  const to = L.at(-0.5, 4.6); await Promise.race([walkNPC(c.id, to.x, to.z, 1.8), wait(5000)]); n.home[2] = n.ry = Math.atan2(P.pos.x - n.x, P.pos.z - n.z);
  cam(L, [1.9, 1.65, 7.6], [-0.4, 1.25, 4.9]); await wait(500);
  await talk(async () => { const A = r.userData.A;
    await line(c.id, c.thanks[0], { mood: { happy: 1 } });
    if (c.hug) { A.gesture = 'hug'; } await line(c.id, c.thanks[1], { mood: { happy: 0.9 }, gesture: c.hug ? 'hug' : 'clap' });
    if (c.queen) { await line('rowan', 'Now come on. The whole town is waiting in the square, and I believe there are fireworks!', { mood: { happy: 1 } }); }
    else { const k = CALLS.length - s.saved.length; cam(L, [-2.0, 1.4, 2.4], [-1.4, 0.75, 5.6]); await line('rowan', k === 1 ? 'That is nine. But something is moving in the oldest part of the wood, something much bigger. Stay close to home, and listen for the horn.' : first ? 'That was wonderful! I have never seen a web come apart like that. Go on back to your adventures. We will blow the horn if anybody else is taken.' : `That makes ${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][s.saved.length]}! We will see ${N} safely home. Listen for the horn.`, { mood: { happy: 0.8 } }); } });
  addCoins(20, 'The Lantern Watch thanks you!');
  await goBack(sc);
}
const refreshLog = () => { draw(); };

async function flee(sc) {      // it has had quite enough, and scuttles off into the dark
  const { lair: L, spider: sp } = sc; cam(L, [-1.4, 1.8, tall() ? 9 : 6.6], [2.6, 1.2, -2.5]); sp.face(null); sp.rear(1.0); SFX.hiss(); await wait(1200); SFX.skitter();
  const a = L.at(8.5, -5.5), b = L.at(13, -24); sp.walkTo(a.x, a.z, 6.5).then(() => { SFX.skitter(); return sp.walkTo(b.x, b.z, 9); }).then(() => { sp.root.visible = false; }); await wait(2500);
}
async function weaver(sc, talk, line) {      // the last one: she does not run. She listens.
  const { lair: L, spider: sp } = sc, s = st(); music.cue('farewell', 2.5); sp.rear(1.4); SFX.hiss(); cam(L, [0.4, 1.5, tall() ? 9.5 : 7.4], [2.2, 1.9, -2]); await wait(2000); sp.crouch(true); await wait(1600);
  await talk(async () => {
    await line('The Pale Weaver', '*Ten threads. Ten true words. Every letter in its place.*');
    await line('The Pale Weaver', '*Long ago I wove words into my webs, little one, and people came from far away to read them. Then the words slipped away from me, one by one. I thought that if I kept enough people close, somebody would bring them back.*');
    const a = await T.choose(['You could have just asked!', 'It must have been lonely.']);
    await line('The Pale Weaver', a ? '*Yessss. Very. And I made others lonely too. I am sorry for it, with my whole old heart.*' : '*...I did not know that I could. I have been a very foolish spider. I am sorry for it, with my whole old heart.*');
    await line('The Pale Weaver', '*But you have been spelling in my wood, and I have been listening. I remember now. I remember how to weave a word! Look up, little one. This is the very first.*'); });
  cam(L, tall() ? [0, 2.8, 14.5] : [0, 2.6, 11], [0, 3.9, -2.4]); await wait(500); SFX.cast(9); L.nameWeb(G.name || 'Speller'); setTimeout(() => SFX.heal(), 1200); await wait(tall() ? 6200 : 5800); sp.bow(9);
  cam(L, [0.4, 1.5, tall() ? 9.5 : 7.4], [2.2, 1.7, -2]);
  await talk(async () => {
    await line('The Pale Weaver', '*No spider of mine will ever carry anyone off again. You have my word, and I know now what a word is worth.*');
    await line('The Pale Weaver', '*Take this. I wove it from the ten threads you broke. Wear it, and every spider in the valley will know you for a friend.*'); });
  give('b_silverthread', 1, true); if (!isOn('b_silverthread')) equip('b_silverthread'); SFX.fanfare(); burst(V(P.pos.x, P.pos.y + 1.2, P.pos.z), ['#ffffff', '#cfe0ff', '#8aa8ff'], 120, 5, 1.6, 0.3, 1);
  cam(L, [2.0, 1.7, 9.6], [0.3, 1.0, 6.6]); banner('Silverthread Cloak', 'A gift from the Pale Weaver', '#cfe0ff', 3600); await wait(3600)
}

// a portal home: it waits as long as you like
async function goBack(sc) {
  if (scene !== sc) return; P.lookAt = null; document.body.classList.remove('cine'); P.locked = false; NPCOPT.scene = false; sc.phase = 'free'; const b = sc.back;
  P.yaw = sc.lair.yaw + 0.5; P.cam.yaw = P.yaw + Math.PI; const last = sc.c.queen, at = last ? { x: PARTY.x, z: PARTY.z, y: W.groundAt(PARTY.x, PARTY.z, 8), yaw: PARTY.yaw } : b;
  Q.pause('🌀 Walk into the portal to go home. <small>(Your quests are waiting.)</small>');
  const ok = await PT.openFree({ x: at.x, z: at.z, name: last ? 'Lantern Square' : 'where you left off', at, from: at.y + 1.5, stay: true, onArrive: () => finish(sc), onClose: () => { if (scene === sc) walkHome(); } });
  if (!ok) walkHome();
}
async function walkHome() { const sc = scene; if (!sc || sc.leaving) return; sc.leaving = true; await home(sc); }      // wandered off, or going back early: no portal needed
async function home(sc) { const b = sc.back; P.locked = true; await fade(true); PT.closeAny(); P.lookAt = null; P.place(b.x, b.z, b.yaw, b.y + 1.5); finish(sc); await wait(300); await fade(false); }
function finish(sc) {
  if (scene !== sc) return; const s = st(), m = sc.back.mount; clear(); delete s.back;
  document.body.classList.remove('rescue', 'cine'); NPCOPT.scene = false; T.T.fixed = false; P.lookAt = null; P.locked = false; Q.pause(null); music.cue('journey');
  const over = s.saved.length >= CALLS.length;
  if (m && !P.mount && !over) { P.setMount(m, true); G.equip.mount = m; } else if (m) G.equip.mount = null; drawHotbar(); P.save(); save(); draw();
  if (over) party(); else toast(Q.active().length ? 'You are back, right where you were. <b>Your quests are on again!</b>' : 'You are back, right where you were.', 4200);
}

// ---------------------------------------------------------------- after the tenth: everybody you saved, in Lantern Square
const PARTY = { x: -22, z: 4, yaw: Math.PI / 2 };
export async function party() {
  if (busy || scene) return; busy = true; const s = st(), kept = {}, L = PARTY; let show10 = CALLS.map(c => c.id); if (touch) show10 = ['rowan', 'fig', 'tansy', 'jory', 'ned', 'clementine'];
  const cast = ['mayor', ...show10, 'sorrel', 'idris'], fx = Math.sin(L.yaw), fz = Math.cos(L.yaw), at = (r, f) => [L.x + fz * r + fx * f, L.z - fx * r + fz * f];
  try {
    P.locked = true; await fade(true); document.body.classList.add('cine', 'rescue'); NPCOPT.scene = true; T.T.fixed = true; Q.pause('Lantern Square'); if (P.mount) { P.dismount(); drawHotbar(); } P.flying = false; P.place(L.x, L.z, L.yaw, 8); music.cue('home', 1);
    const ids = Object.keys(NPCS).filter(id => !cast.includes(id) && !NPCS[id].hidden && Math.hypot(NPCS[id].x - L.x, NPCS[id].z - L.z) < 9);   // anyone strolling through steps aside
    for (const id of [...cast, ...ids]) { const n = NPCS[id]; kept[id] = { x: n.x, z: n.z, ry: n.ry, home: n.home, hidden: n.hidden, wander: n.wander, keep: n.keep, busy: n.busy }; }
    for (const id of ids) NPCS[id].hidden = true;
    const rest = cast.slice(1).filter(id => id !== 'rowan'), spot = {}; spot.mayor = [0.75, 2.5]; spot.rowan = [-0.75, 2.5];
    rest.forEach((id, i) => { const a = (i / (rest.length - 1) - 0.5) * 2.7, r = 4.1 + (i % 2) * 0.7; spot[id] = [Math.sin(a) * r, Math.cos(a) * r]; });
    await Promise.race([(async () => { for (const id of cast) { try { WATCH[id] ? await kit(id) : await ensureNPC(id); const p = at(...spot[id]); stand(id, p[0], p[1], Math.atan2(L.x - p[0], L.z - p[1])); NPCS[id].wander = 0; const A = npcRoot(id).userData.A; A.mood = { happy: 1 }; } catch (e) { console.warn(e); } } })(), wait(25000)]);
    const gy = W.groundAt(L.x, L.z, 8), C = (r, y, f, r2, y2, f2, cut) => { const a = at(r, f), b = at(r2, f2); P.lookAt = { pos: V(a[0], gy + y, a[1]), target: V(b[0], gy + y2, b[1]) }; if (cut) { E.camera.position.copy(P.lookAt.pos); E.camera.lookAt(P.lookAt.target); } };
    const wide = tall() ? 1.45 : 1;
    C(1.2, 2.6, -6.2 * wide, 0, 1.4, 2.5, true); await wait(500); await fade(false);
    const cheer = (g = 'clap') => { for (const id of cast) { const A = npcRoot(id) && npcRoot(id).userData.A; if (A) A.gesture = g; } }, still = () => cheer(null);
    cheer(); SFX.fanfare(); banner(`Hooray for ${G.name || 'our speller'}!`, 'Everyone you saved is here', '#ffd977', 3600); for (let i = 0; i < 5; i++) setTimeout(() => sky(i), i * 420); await wait(4200); still();
    await T.open(null); C(-0.2, 1.7, -1.3, 0.75, 1.35, 2.5);
    await T.say('mayor', 'Friends! Neighbors! For many nights we were afraid to walk in the Moonwood. Tonight, every lantern is lit, and every one of us is home.', { mood: { happy: 0.8 } });
    await T.say('mayor', 'Ten times the horn blew. Ten times, $NAME answered. No sword, no spell. Just *a hundred words*, spelled one letter at a time.', { mood: { happy: 0.8 } });
    const v = [['tansy', 'You came for me first!'], ['jory', 'And I finished that song!'], ['ned', 'I am never climbing that tree again. Well. Maybe a smaller one.'], ['fig', 'We love you, my darling.']];
    for (const [id, t] of v) if (npcRoot(id) && spot[id]) { const [r, f] = spot[id]; C(r * 0.35, 1.55, f * 0.35, r, NPCS[id].kid ? 1.1 : 1.35, f); await T.say(id, t, { mood: { happy: 1 }, gesture: 'wave' }); }
    C(0.2, 1.7, -1.3, -0.75, 1.35, 2.5); await T.say('rowan', 'Look up at the treetops, everybody. She kept her word!', { mood: { happy: 1 } });
    T.close(); P.locked = true; document.body.classList.add('cine');
    C(0, 1.2, -4.5 * wide, 0, 12, 14); music.cue('theme', 1.5); for (let i = 0; i < 18; i++) setTimeout(() => sky(i), i * 330); await wait(2600); lights(gy); await wait(3600);
    C(1.6, 3.0, -7 * wide, 0, 2.0, 2.5); cheer(); for (const id of cast.slice(1)) { const A = npcRoot(id) && npcRoot(id).userData.A; if (A && Math.random() < 0.6) { A.gesture = null; A.act = 'Dance_Loop'; } } await wait(1200);
    banner('Guardian of the Moonwood', `${G.name || 'You'} saved them all`, '#cfe0ff', 5200); SFX.fanfare(); addCoins(150, 'A gift from the whole town!'); await wait(5600);
    s.st = 'done'; s.call = 0; save();
    await fade(true);
  } catch (e) { console.error(e); if (T.T.on) T.close(); s.st = 'done'; save(); await fade(true); }
  for (const id in kept) { const n = NPCS[id], k = kept[id], r = npcRoot(id); if (r) { r.userData.A.act = null; r.userData.A.gesture = null; r.userData.A.mood = null; } if (WATCH[id] || CALLS.some(c => c.id === id)) away(id); else { Object.assign(n, k); n.walkTo = null; if (r) r.position.set(n.x, W.groundAt(n.x, n.z, 50), n.z); } }
  { const a = at(3.4, 4.2); const n = NPCS.rowan; n.hidden = false; moveNPC('rowan', a[0], a[1], L.yaw + Math.PI); showNPC('rowan', true); }      // Rowan stays on in the square
  document.body.classList.remove('cine', 'rescue'); NPCOPT.scene = false; T.T.fixed = false; P.lookAt = null; P.place(L.x, L.z, L.yaw, 8); P.locked = false; Q.pause(null); draw(); busy = false; P.save(); await wait(200); await fade(false); music.cue('journey');
  openPanel(`<div class="wb-end"><div class="cr-h">The Lantern Watch</div><h2>Guardian of the Moonwood</h2><p>The spiders will never trouble Spell Town again.</p>
    <div class="wb-saved">${CALLS.map(c => `<span>🏮 ${NPCS[c.id].name}</span>`).join('')}</div><p><b>${CALLS.length}</b> people rescued · <b>${Math.max(100, s.words || 0)}</b> threads broken</p>
    <p class="sub">Your <b>Silverthread Cloak</b> is in your bag, under things to wear.</p></div>`);
}
const GLOW = [['#ff7a9a', '#ffe0ea'], ['#ffd040', '#fff2b0'], ['#6ad8ff', '#e0f8ff'], ['#8aff9a', '#eaffea'], ['#c89aff', '#f4e8ff'], ['#cfe0ff', '#ffffff']];
function sky(i) { const f = 17 + (i % 3) * 6, r = ((i * 5) % 9 - 4) * 4.2, s = Math.sin(PARTY.yaw), c = Math.cos(PARTY.yaw); rocket(V(PARTY.x + s * f + c * r, 2, PARTY.z + c * f - s * r), 17 + (i * 3 % 5) * 3, i, p => burst(p, GLOW[i % 6], touch ? 130 : 240, 12, 2.6, 2.3, 2)); }
function lights(gy) { for (let i = 0; i < 26; i++) setTimeout(() => { const a = Math.random() * 6.28, r = 3 + Math.random() * 10; burst(V(PARTY.x + Math.cos(a) * r, gy + 5 + Math.random() * 6, PARTY.z + Math.sin(a) * r), ['#ffffff', '#cfe0ff', '#ffe9a0'], 26, 1.6, 2.6, 0.28, 0.5); }, i * 110); }      // silver threads drifting down
