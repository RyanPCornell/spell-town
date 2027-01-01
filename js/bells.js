// The Dragon Bells: some days after the last spider, a rider of the Skywatch lands beside you. Somebody called the Collector is
// chaining dragons to the ground. Each time the Skywatch rings its bell, a portal takes you to the next one: ten words break ten
// chains, and the dragon gets up, says thank you, and flies. The tenth is the mother of them all, and the Collector is there.
// Saved in G.flags.bells: st (new, yes, done), next (seconds of play until the next bell), call, saved, have, back, words.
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
import { burst, bolt, flash, every } from './fx.js';
import { give, drawHotbar } from './shop.js';
import { MODELS as WEAR } from './wear.js';
import { animateWorn } from './look.js';
import { MOUNTS } from './mounts.js';
import { glowTex, canvas } from './build.js';
import { stand, away, runway, quiet as calm } from './rescue.js';
import { makeWyrm, prepare, forget, blend, KINDS } from './wyrm.js';
import { makeAnchor } from './anchor.js';

const INVITE = 120, FIRST = 90, GAP = [270, 330], NEED = 10;      // seconds of play
const between = ([a, b]) => Math.round(a + Math.random() * (b - a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const WATCH = {
  petra: { name: 'Petra Skylark', short: 'Petra', vrm: 'stu-c', tint: { top: '#35598c' }, title: 'Captain of the Skywatch', kid: true, smile: 0.3, cape: '#2a5a9a' },
  corin: { name: 'Corin Brightwater', short: 'Corin', vrm: 'stu-a', tint: { top: '#8a5a2a' }, title: 'The Skywatch', kid: true, smile: 0.2, cape: '#a8602a' },
  clasp: { name: 'Cornelius Clasp', short: 'Mr. Clasp', vrm: 'delgado', tint: { top: '#4a2f62', hair: '#cfccd6' }, hat: '#2a1c3c', title: 'The Collector', smile: 0, cape: '#2a1c3c' },
};
// in the order they are found. hi: what the dragon says when you arrive. thanks: what it says when it is free
export const CALLS = [
  { id: 'fern', name: 'Bramblewing', at: [180, 10], place: 'Barnaby Meadows', scale: 'leaf-green',
    how: 'All the ponies in Barnaby Meadows are standing in a row, staring at something big and green that cannot get up.',
    hi: '*Careful, little one. The iron bites me whenever I move.*',
    thanks: ['*Oh! The grass! I can feel the grass again, and the wind under my wings!*', '*I thought nobody would dare to come near me. You are very small, and you came anyway. I will remember you in every meadow I cross.*'] },
  { id: 'ember', name: 'Cinderhorn', at: [240, -50], place: 'the field below the Aerie', scale: 'fire-red',
    how: 'There are smoke rings rising behind the Aerie. Slow, sad, droopy smoke rings.',
    hi: '*Hmph! I could melt honest iron. This is not honest iron. It drinks my fire like soup.*',
    thanks: ['*HA! Did you hear them pop? One more word and I would have sneezed for joy, and then where would your eyebrows be?*', '*That was a dreadful {predicament}, and you spelled me right out of it. If you ever need a campfire lit, call for Cinderhorn!*'] },
  { id: 'tide', name: 'Ripplefin', at: [-60, 230], place: 'the far shore of Lake Lumen', scale: 'lake-blue',
    how: 'A fishing boat found a dragon on the far shore of Lake Lumen, with its nose just short of the water.',
    hi: '*I can hear the lake. I have been listening to it for two whole days. I cannot reach it.*',
    thanks: ['*The water! Listen to it laugh! It has missed me almost as much as I missed it.*', '*I know every {tributary} that feeds this lake, and tonight every one of them will carry your name down to the sea.*'] },
  { id: 'penny', name: 'Copperknock', at: [-120, 150], place: 'the low hills in the west', scale: 'copper',
    how: 'A shepherd followed a rattling noise over the hill and found a dragon trying to tug ten chains loose all at once.',
    hi: '*Tug, tug, tug! Two days of tugging! This is NOT my favorite game!*',
    thanks: ['*Free! Free, free, free! I want to run in six directions!*', '*I am told that I am {boisterous}. I am told it quite often. But you sat with me and spelled every letter without hurrying, and I have never been so glad to hold still.*'] },
  { id: 'storm', name: 'Grumblecloud', at: [-40, -290], place: 'the fields behind Observatory Hill', scale: 'storm-gray',
    how: 'The thunder over Observatory Hill has stopped. The astronomers say that thunder never just *stops*.',
    hi: '*Rrrrumble. Forgive me. That was meant to be thunder. It is hard to thunder lying down.*',
    thanks: ['*KRA-KOOOM! Ahhh. Much better. Did I frighten you? No? Good. Very good.*', '*People run indoors when I pass over. You ran toward me. I will send you soft rain on hot days, and a {rhapsody} of thunder on your birthday.*'] },
  { id: 'rose', name: 'Little Peony', at: [160, -260], place: 'the northern fields', scale: 'rose-pink', small: 0.78,
    how: 'It is a very young one this time, and it is crying. You can hear it all the way from the road.',
    hi: '*Are you the speller? Petra said a speller would come. I was being very brave, but I have almost run out of it.*',
    thanks: ['*You did it! You did it! I counted every single one! I can count to ten now!*', '*My mother says there is no finer thing than a friend who comes when you are scared. I am going to tell her all about you. I am going to tell EVERYBODY.*'] },
  { id: 'dusk', name: 'Duskmantle', at: [-180, -180], place: 'the dark hills in the northwest', scale: 'twilight-purple',
    how: 'Two purple eyes have been shining in the same spot for three nights, and they have not moved once.',
    hi: '*You see me? Most people do not. I am very good at being a shadow. I was not good enough.*',
    thanks: ['*Hush. Listen. No more rattling. Is that not the loveliest quiet you ever heard?*', '*I am {nocturnal}, little speller, so you may never see me again. But when you wake in the night and the dark feels friendly, that will be me.*'] },
  { id: 'frost', name: 'Snowdrift', at: [-190, -250], place: 'the far northern hills', scale: 'ice-white',
    how: 'It is snowing on one hill in the north, and only on that hill. Somebody up there is very unhappy.',
    hi: '*Mind your toes. When I am sad, it snows. I am afraid I have made rather a lot of it.*',
    thanks: ['*Look! It has stopped snowing! That is how you can tell I am happy.*', '*My breath is {frigid}, but my heart is not. Put this day somewhere safe and keep it, and I will do the same. Ice is very good at keeping things.*'] },
  { id: 'star', name: 'Astrelle', at: [240, 120], place: 'the top of the eastern ridge', scale: 'midnight-blue',
    how: 'The astronomers counted the stars last night, and some were missing. They turned out to be on a dragon.',
    hi: '*From up here I can almost touch the sky. That is the cruel part. Almost.*',
    thanks: ['*There you are, my stars. All of you. I thought I had lost count.*', '*I have flown past a hundred {celestial} wonders, and not one of them ever stopped to help me. You did. Look for the brightest star tonight. I will be right beside it.*'] },
  { id: 'elder', name: 'Auriel', at: [160, 160], place: 'the great eastern clearing', scale: 'golden', last: true,
    how: 'It is *Auriel*, the mother of all the dragons. She came looking for her children, and the Collector was waiting. This time he is there himself.',
    hi: '*Nine of my children came home with a story about a speller. I see that it was true.*' },
];
for (const id in WATCH) NPCS[id] = Object.assign({ at: [0, 0, 0], hidden: true }, WATCH[id]);

let E, W, P, chip, card, clock = 0, asked = false, scene = null, busy = false, cardTm = 0, passIn = 120;
const st = () => (G.flags.bells = G.flags.bells || { st: 'new', next: FIRST, saved: [], have: 0 });
const cur = () => CALLS.find(c => !st().saved.includes(c.id)), on = () => st().st === 'yes' && G.settings.bells !== 0;
const quiet = () => !busy && !scene && calm();
const gy = (x, z) => W.groundAt(x, z, 50), tall = () => innerWidth / innerHeight < 1.1, rgb = k => KINDS[k].glow;
export const bellState = () => st().st, _scene = () => scene;
export const _fast = n => { clock = n; passIn = n > 900 ? 0 : passIn; };      // for tests

export function initBells(e, w, p, CHAT) {
  E = e; W = w; P = p; const s = st();
  chip = el('button', '', ''); chip.id = 'bellChip'; chip.title = 'Dragon rescues'; $('#hudTL').appendChild(chip); chip.onclick = () => { if (!quiet()) return; if (st().call) show(); else toast(`You have freed <b>${st().saved.length} of ${CALLS.length}</b> dragons. Listen for the Skywatch bell!`, 4200); };
  card = el('div', '', ''); card.id = 'bellCard'; document.body.appendChild(card);
  CHAT.petra = ['Look up once in a while, $NAME. One of them is nearly always up there, and they always dip a wing when they see you.', 'Mr. Clasp is making bells out of all those chains. You would not believe how happy it makes him.', 'I have been a rider my whole life, and I have never seen a dragon bow to anybody else.'];
  if (s.back) { const b = s.back; P.place(b.x, b.z, b.yaw, b.y + 1.5); if (b.mount) setTimeout(() => { if (!P.mount) P.setMount(b.mount, true); G.equip.mount = b.mount; drawHotbar(); }, 1500); delete s.back; save(); }
  if (s.st === 'yes' && !s.call) s.next = Math.min(s.next, 75);
  const before = Q.HOOK.log; Q.HOOK.log = () => (before ? before() : '') + logRow();
  E.onUpdate(frame); let was = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(2, (n - was) / 1000); was = n; if (!document.hidden) tick(dt); }, 1000); draw();
}
export function tick(dt) {
  const s = st(); if (!G.flags.web || G.flags.web.st !== 'done' || scene || busy) return;
  if (s.saved.length && quiet() && !ROOM.room) { passIn -= dt; if (passIn <= 0) { passIn = 200 + Math.random() * 140; flyby(); } }
  if (s.st === 'new') { if (asked) return; clock += dt; if (clock >= INVITE && quiet() && !ROOM.room && !P.flying && !P.swim) invite(); return; }
  if (s.st === 'done') { const r = npcRoot('petra'); if (r && !r.userData.kit) dress('petra').then(() => { NPCS.petra.keep = false; }); else if (NPCS.petra.hidden) settle(); return; }
  if (s.saved.length >= CALLS.length) { s.st = 'done'; gift(); save(); return; }       // the page was closed during the last goodbye
  if (!on()) { draw(); return; }
  s.next = Math.max(0, s.next - dt); if (s.next <= 0 && quiet()) { s.call = 1; s.next = between(GAP); SFX.skybell(); show(); save(); } draw();
}
const gift = () => { if (!G.inv.m_dawnwing) give('m_dawnwing', 1, true); };
function settle() { const n = NPCS.petra; n.hidden = false; moveNPC('petra', -17.5, 0.5, -Math.PI / 2); showNPC('petra', true); }      // she keeps watch in Lantern Square from now on
function frame(dt, t) {
  for (const id in WATCH) { const r = npcRoot(id); if (r && r.visible && r.userData.worn) animateWorn(r, dt, t, r.userData.A.speed, false); }
  const c = scene; if (!c) return; if (c.phase === 'door' && !ROOM.room && !P.locked) c.back = here();
  for (const w of c.wy) if (w.g.visible) w.tick(dt, t); c.an && c.an.tick(dt, t);
  if (c.phase === 'free' && !c.leaving && Math.hypot(P.pos.x - c.an.x, P.pos.z - c.an.z) > 60) walkHome();
}
const here = () => ({ x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), y: +P.pos.y.toFixed(2), yaw: +P.yaw.toFixed(2), mount: (P.mount && G.equip.mount) || null });
async function dress(id) { NPCS[id].keep = true; const r = await ensureNPC(id), U = r.userData; if (U.kit) return r; const cape = WEAR.cape(WATCH[id].cape, {}); U.attach(U.vrm.humanoid.getRawBoneNode('upperChest') ? 'upperChest' : 'chest', cape, V(0, 0.1, -0.1)); U.worn = Object.assign(U.worn || {}, { back: cape }); if (WATCH[id].hat) { const hat = WEAR.top(WATCH[id].hat, {}); hat.scale.setScalar(1.12); U.attach('head', hat, V(0, 0.215, -0.01)); U.worn.head = hat; } U.kit = true; return r; }

// ---------------------------------------------------------------- flying things along a path
const ease = k => k * k * (3 - 2 * k);
function fly(obj, pts, dur, o = {}) {      // obj: a group facing +z
  const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), a = V(), b = V(); let k = 0, bank = 0, ly = null;
  return new Promise(res => { if (o.cut && o.cut()) return res(); every(dt => { if (o.cut && o.cut()) { res(); return false; } k = Math.min(1, k + dt / dur); const u = o.ease === false ? k : ease(k); C.getPointAt(u, a); C.getTangentAt(Math.min(0.999, u), b); obj.position.copy(a);
    const yaw = Math.atan2(b.x, b.z); let d = ly === null ? 0 : yaw - ly; d = Math.atan2(Math.sin(d), Math.cos(d)); ly = yaw; bank += (THREE.MathUtils.clamp(-d / Math.max(dt, 0.001) * 0.45, -0.7, 0.7) - bank) * Math.min(1, dt * 3); const end = o.land ? Math.min(1, (1 - k) * 5) : 1, start = o.from ? Math.min(1, k * 5) : 1;
    obj.rotation.set(-Math.asin(THREE.MathUtils.clamp(b.y, -1, 1)) * 0.6 * Math.min(end, start), yaw, bank * end, 'YXZ'); if (o.each) o.each(k, dt); if (k >= 1) { res(); return false; } }); });
}
function starfire(w, secs, n = 9) { let t = 0, a = 0; const p = V(); every(dt => { t += dt; a += dt; if (t > secs || !w.g.parent) return false; if (a > 0.07) { a = 0; w.spot('mouth', p); w.flash(0.9); burst(p, [w.glow, '#ffffff', w.glow], n, 2.6, 1.5, 0.5, 0.7); } }); }
function tip() {      // the camera looks up by itself for a moment, unless she is steering it
  const p0 = P.cam.pitch; let t = 0; every(dt => { t += dt; if (P.cam.manual > 0 || P.lookAt || P.locked || P.flying || SPELL.active) return false; const k = t < 5.5 ? -0.04 : p0; P.cam.pitch += (k - P.cam.pitch) * Math.min(1, dt * 2); if (t > 8) return false; }); }
async function flyby() {      // now and then one of them crosses the sky over your head
  const s = st(), id = s.saved[Math.random() * s.saved.length | 0]; let w; try { w = await makeWyrm(id, { lo: 1 }); } catch (e) { return; } if (scene || busy || ROOM.room) { w.dispose(); return; }
  E.scene.add(w.g); w.pose('fly', 9); let t = 0; every(dt => { if (!w.g.parent) return false; w.tick(dt, t += dt); }); const a = P.cam.yaw + Math.PI, s0 = Math.sin(a), c0 = Math.cos(a), at = (r, f, y) => V(P.pos.x + c0 * r + s0 * f, P.pos.y + y, P.pos.z - s0 * r + c0 * f), d = Math.random() < 0.5 ? 1 : -1;
  setTimeout(() => { if (!scene && !busy && quiet()) { toast(`${CALLS.find(c => c.id === id).name} is flying over! Look up!`, 3600); SFX.flap(); starfire(w, 3); tip(); } }, 3600);
  await fly(w.g, [at(-95 * d, 60, 50), at(-38 * d, 54, 27), at(14 * d, 50, 23), at(66 * d, 62, 34), at(120 * d, 100, 66)], 15, { ease: false }); w.dispose();
}

// ---------------------------------------------------------------- the rider comes down out of the sky
export async function invite() {
  if (busy) return; busy = true; let met = false, hip = null; const n = NPCS.petra;
  try {
    await dress('petra'); const s = runway(); if (!s) { clock = INVITE - 8; return; } const r = npcRoot('petra'), A = r.userData.A;
    hip = MOUNTS.hippogriff.make(); E.scene.add(hip); hip.flying = true; hip.visible = true; const ty = gyAt(s.x, s.z), dx = P.pos.x - s.x, dz = P.pos.z - s.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    stand('petra', s.x, s.z, 0); n.held = true; r.visible = true; let sp = 12, tt = 0, ride = true; every(dt => { if (!hip || !hip.parent) return false; hip.tick(dt, tt += dt, sp); if (ride) { A.act = 'Sitting_Idle_Loop'; r.position.copy(hip.position); r.position.y += (hip.seat || 1.76) - 0.36; r.rotation.set(0, hip.rotation.y, 0); r.tick(dt, tt); } });
    SFX.skybell(); toast('Something is coming down out of the sky. <b>Somebody is riding it!</b>', 5000); setTimeout(() => SFX.flap(), 900);
    await fly(hip, [V(s.x - ux * 46 + uz * 22, ty + 40, s.z - uz * 46 - ux * 22), V(s.x - ux * 24 + uz * 10, ty + 20, s.z - uz * 24 - ux * 10), V(s.x - ux * 8, ty + 4, s.z - uz * 8), V(s.x, ty, s.z)], 4.6, { land: true });
    hip.flying = false; sp = 0; hip.rotation.set(0, Math.atan2(dx, dz), 0); SFX.land(); await wait(700); ride = false; A.act = null; n.held = false; n.x = s.x + uz * 1.3 + ux * 0.6; n.z = s.z - ux * 1.3 + uz * 0.6; n.ry = Math.atan2(dx, dz);
    for (let i = 0; i < 260; i++) { const ex = P.pos.x - n.x, ez = P.pos.z - n.z, d = Math.hypot(ex, ez) || 1; if (d < 2.7) { n.walkTo = null; if (!SPELL.active && !T.T.on && !P.locked && !document.querySelector('#panel.on, #fade.on, #crier.on')) { met = true; break; } } else { const q = { x: n.x, z: n.z }; W.collide(q, 0.4, W.groundAt(n.x, n.z, P.pos.y + 1.5)); n.x = q.x; n.z = q.z; n.walkTo = [P.pos.x - ex / d * 2.2, P.pos.z - ez / d * 2.2, d > 14 ? 8 : 5]; } if (ROOM.room || P.flying || d > 70 || D.on) break; await wait(150); }
    if (met) {
      asked = true; await T.open('petra');
      await T.say('petra', 'Whew! Good landing, Biscuit. Excuse me! Are you $NAME? The one who freed the whole Moonwood?', { mood: { happy: 0.5 }, gesture: 'wave' });
      await T.say('petra', 'I am Petra, of the Skywatch. We look after the dragons. They are big, and they are loud, and they are the most {benign} creatures in the world. And somebody is *stealing* them.', { mood: { sad: 0.4 } });
      await T.say('petra', 'He calls himself the Collector. He chains them to the ground with iron that is spelled shut. Ten chains for every dragon. I have tried saws and hammers. I have tried shouting.', { mood: { sad: 0.5, surprised: 0.3 } });
      await T.say('petra', 'Then Rowan told me about you, and ten threads, and ten words. So I flew all night. Will you help us set the dragons free?', { mood: { happy: 0.4 } });
      const c = await T.choose(['Yes! Let’s free the dragons!', 'Maybe later.']);
      if (c === 0) { await T.say('petra', 'YES! Biscuit, did you hear that? We have our speller!', { mood: { happy: 1 }, gesture: 'clap' });
        await T.say('petra', 'When we find a dragon, we will ring the *Skywatch bell*, and a portal will take you straight there. Your quests will wait for you, just like before. Ten words, and the chains fall off. Listen for the bell!', { mood: { happy: 0.8 }, gesture: 'wave' });
        T.close(); const s2 = st(); s2.st = 'yes'; s2.next = FIRST; G.settings.bells = 1; save(); SFX.fanfare(); banner('The Dragon Bells', 'You have joined the Skywatch', '#ffd98a', 3600); draw(); }
      else { await T.say('petra', 'I understand. It is a big thing to ask. I will look for you again another day.', { mood: { happy: 0.3 }, gesture: 'wave' }); T.close(); }
    } else clock = INVITE - 40;
    n.walkTo = [hip.position.x + uz * 0.9, hip.position.z - ux * 0.9, 4.5]; for (let i = 0; i < 40 && n.walkTo; i++) await wait(150); n.walkTo = null; n.held = true; ride = true; sp = 12; hip.flying = true; SFX.flap(); const h = hip.position, f = V(Math.sin(hip.rotation.y + 0.9), 0, Math.cos(hip.rotation.y + 0.9));
    await fly(hip, [h.clone(), V(h.x + f.x * 7, h.y + 6, h.z + f.z * 7), V(h.x + f.x * 24, h.y + 22, h.z + f.z * 24), V(h.x + f.x * 75, h.y + 55, h.z + f.z * 75)], 5.5, { from: true, ease: false });
    A.act = null; ride = false;
  } catch (e) { console.error(e); if (T.T.on) T.close(); } finally { if (hip) { const q = hip; hip = null; q.removeFromParent(); } const r = npcRoot('petra'); if (r) r.userData.A.act = null; away('petra'); busy = false; }
}
const gyAt = (x, z) => W.groundAt(x, z, P.pos.y + 2);

// ---------------------------------------------------------------- the bell, the card, and the reminder
function show() {
  const c = cur(); if (!c) return; const k = st().saved.length, h = st().have || 0;
  card.innerHTML = `<div class="cr-h">${c.last ? 'The Skywatch bell, one last time' : 'The Skywatch bell is ringing'}</div><div class="cr-t">🐉 ${c.name} is in chains!</div>
    <p>${rich(c.how)}</p><p>Spell <b>${NEED - h} words</b> correctly to break the chains and set ${c.name} free.</p>
    <p class="wb-note">${Q.active().length ? 'Going to the rescue <b>pauses your quests</b>. They will be waiting right where you left them.' : 'A portal will bring you back to this very spot afterward.'}</p>
    <div class="wb-dots">${CALLS.map((q, i) => `<i class="${i < k ? 'ok' : i === k ? 'cur' : ''}"${i < k ? ` style="background:${KINDS[q.id].body};border-color:${KINDS[q.id].glow};box-shadow:0 0 8px ${KINDS[q.id].glow}"` : ''}></i>`).join('')}<span>${k} of ${CALLS.length} free</span></div>
    <div class="row2"><button class="btn ptlbtn" data-go>🌀 Open the portal</button><button class="btn ghost" data-x>Not right now</button></div>`;
  card.classList.add('on'); clearTimeout(cardTm); cardTm = setTimeout(hide, 45000);
  card.querySelector('[data-x]').onclick = () => { hide(); toast(`The Skywatch will stay with ${c.name} until you can come. Tap the 🔔 under your quest whenever you are ready.`, 5000); };
  card.querySelector('[data-go]').onclick = () => { hide(); answer(); };
}
function hide() { clearTimeout(cardTm); card.classList.remove('on'); }
function draw() { const s = st(), me = on() && cur(), c = s.call && me, t = c ? `<b>🔔</b> ${c.name} needs you!` : `<b>🐉</b> ${s.saved.length} of ${CALLS.length} dragons free`; document.body.classList.toggle('bells', !!me && !scene); chip.classList.toggle('calm', !c); if (chip.dataset.t !== t) { chip.dataset.t = t; chip.innerHTML = t; } if (card.classList.contains('on') && !quiet()) hide(); }
function logRow() { const s = st(); if (s.st === 'new') return ''; const k = s.saved.length;
  return `<h3>The Dragon Bells</h3><div class="quest"><div class="qt">🐉 ${s.st === 'done' ? 'Every dragon is free ✓' : `Dragons freed: ${k} of ${CALLS.length}`}</div><div class="qs">${s.st === 'done' ? 'You are a friend of dragons. Watch the sky: they still fly over to say hello.' : s.call ? `<b>${cur().name}</b> is waiting for you at ${cur().place}. Tap the 🔔 button on the main screen to go.` : 'Listen for the Skywatch bell. It rings whenever a dragon is found.'}${k ? `<br>Free: ${s.saved.map(i => CALLS.find(c => c.id === i).name).join(', ')}` : ''}</div></div>`; }
export function bellSetting() { draw(); if (G.settings.bells === 0) hide(); }

// ---------------------------------------------------------------- going there
export async function answer() {
  if (busy || scene) return; busy = true; const c = cur();
  try {
    if (ROOM.room) { await fade(true); leaveRoom(); await wait(250); await fade(false); await wait(100); } if (!PT.portalReady()) return;
    toast('The Skywatch is lighting the way...', 2600); await wait(60); scene = { c, phase: 'build', back: here(), wy: [] }; draw(); await build(scene);
    const sc = scene, L = sc.an, a = L.at(0.3, c.last ? 9.2 : 10); sc.phase = 'door';
    const ok = await PT.openFree({ x: a.x, z: a.z, name: `the rescue of ${c.name}`, at: { x: a.x, z: a.z, yaw: L.yaw + Math.PI }, from: 50, stay: true, onArrive: () => rescue(sc), onClose: () => { if (scene === sc) { clear(); toast('The rescue portal closed. Tap the 🔔 under your quest to open it again.', 4500); } } });
    if (!ok) clear();
  } catch (e) { console.error(e); clear(); toast('The portal fizzled. Tap the 🔔 to try again.'); } finally { busy = false; }
}
async function build(sc) {
  const c = sc.c, size = (c.small || 1) * (KINDS[c.id].size || 1), L = sc.an = makeAnchor(E, W, c.at[0], c.at[1], { kind: c.id, size }); await wait(30);
  const w = sc.w = await makeWyrm(c.id, { lo: touch ? 1 : 0, size: c.small }); sc.wy.push(w); E.scene.add(w.g); w.g.position.set(L.x, 0, L.z); w.g.rotation.y = L.yaw + 0.16; w.settle(gy); w.pose('low', 20); w.tick(0.05, 1); w.S.rate = 1; L.bind(w); await wait(30);
  sc.watch = c.last ? ['petra', 'corin', 'clasp'] : ['petra', 'corin']; for (const id of sc.watch) await dress(id);
  const face = (lx, lz, tx = 0, tz = 1) => { const a = L.at(lx, lz), b = L.at(tx, tz); return [a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)]; }; sc.face = face;
  if (c.last) { stand('petra', ...face(-2.2, 9.3)); stand('corin', ...face(2.9, 9.6)); stand('clasp', ...face(1.5, 6.9, 0.3, 12)); } else { stand('petra', ...face(-2.5, 8.7)); stand('corin', ...face(5.9, 6.4)); }
  const h = st().have || 0; for (let i = 0; i < h; i++) L.snap(true); progress(sc);
  if (c.last) { const kin = CALLS.filter(q => !q.last); sc.kin = []; (async () => { await prepare(2); for (const q of kin) { if (scene !== sc) return; const k = await makeWyrm(q.id, { lo: 2, size: q.small }); if (scene !== sc) { k.dispose(); return; } k.g.visible = false; E.scene.add(k.g); sc.wy.push(k); sc.kin.push(k); await wait(60); } const d = await makeWyrm('dawn', { lo: 1, size: 0.62 }); if (scene !== sc) { d.dispose(); return; } d.g.visible = false; E.scene.add(d.g); sc.wy.push(d); sc.dawn = d; })().catch(e => console.error(e)); }
}
const progress = sc => { const k = (NEED - sc.an.left()) / NEED; sc.w.pose(blend('low', 'stand', k * 0.82), 1.1); };      // a little higher with every chain
function clear() { const sc = scene; if (!sc) return; scene = null; for (const id of sc.watch || []) away(id); for (const w of sc.wy) w.dispose(); sc.an && sc.an.dispose(); sc.sky && sc.sky.dispose(); forget(); draw(); }
function cam(L, p, t, cut) { P.lookAt = { pos: L.W3(...p), target: L.W3(...t) }; if (cut) { E.camera.position.copy(P.lookAt.pos); E.camera.lookAt(P.lookAt.target); } }

const ARRIVE = ['Good, you are here! Ten chains, ten words. We are right beside you!', 'Easy, big friend. The speller is here now.', 'I have been talking to it all morning so it would not be lonely. Go on, $NAME. You know what to do!'];
const AFTER = {      // what Petra finds out, one piece at a time
  1: 'Did you SEE that? Oh, that was wonderful! Look, there was a tag on the last chain: *No. 1. Property of C. Clasp, Collector.* Number ONE? He means to take more of them.',
  2: 'Two free! And another tag: *No. 2.* I wonder why he only ever chains them where there is a good view of the sky. Strange, for a thief.',
  3: 'Three! Corin found a folding chair behind that stone, and a cup of cold tea. I think the Collector just sits here and... *looks* at them.',
  4: 'That makes four! You know, somebody named C. Clasp used to write letters to the Skywatch, years ago. He always asked the same thing: *when will a dragon come by?*',
  5: 'Five! Halfway! I looked up those old letters. The first one is in crayon. He must have been about six.',
  6: 'Six. Chaining up a baby! I was so angry I forgot to look for clues. But there was a blanket over its feet. *Somebody* did not want it to be cold.',
  7: 'Seven! Corin found a notebook. Every page is a drawing of the same dragon, flying past the same window. A big golden one.',
  8: 'Eight! I think I understand him a little now, $NAME. It does not make it right. But I think he is the loneliest person I have ever heard of.',
  9: 'Nine! There is only one dragon left that he would want. The golden one from his drawings. *Auriel*, the mother of them all. Rest up. When you hear the bell again, come quickly.',
};
// waits are counted in the game's own time, so the story and the moving things keep together on a slow machine
const beat = ms => new Promise(r => { let t = 0; const end = performance.now() + ms * 5; every(dt => { t += dt * 1000; if (t >= ms || performance.now() > end) { r(); return false; } }); });
async function rescue(sc) {
  const { c, an: L, w } = sc, s = st(), first = !s.saved.length, N = c.name, last = c.last;
  sc.phase = 'scene'; document.querySelectorAll('.toast').forEach(e => e.remove()); s.back = sc.back; if (P.mount) P.dismount(); P.flying = false; drawHotbar();
  document.body.classList.add('rescue', 'cine'); P.locked = true; NPCOPT.scene = true; T.T.fixed = true; Q.pause(`🐉 Set ${N} free! <small>(Your quests are paused.)</small>`); save(); music.cue(last ? 'mystery' : 'battle', 1.5);
  const line = (who, t, o) => T.say(who, t, o), talk = async f => { const k = P.lookAt; await T.open(null); P.lookAt = k; await f(); const m = P.lookAt; T.close(); P.locked = true; document.body.classList.add('cine'); P.lookAt = m; }; sc.line = line; sc.talk = talk;
  const H = s.have || 0; w.lookAt(P.pos.clone().setY(P.pos.y + 1));
  // the dragon pulls against the chains with all its might
  cam(L, [4.4, 1.3, 9.6], [0, 1.5, 1.5], true); await beat(700); w.open(1); w.struggle(1.3); L.tighten(1.2); SFX.chains(); SFX.dragon(c.small ? 1.7 : last ? 0.7 : 1); await beat(1500); cam(L, [-3.4, 2.6, 11], [0, 1.2, 1]); await beat(1100); w.open(0); await beat(600);
  cam(L, [2.0, 1.3, 9.6], [0.4, 0.95, 4.2]);
  if (last) await talk(async () => {
    await line(N, c.hi); cam(L, [-0.2, 1.25, 9.9], [1.5, 0.95, 6.9]);
    if (H) await line('clasp', 'You came back! But she is still mine. She is the one I was waiting for!', { mood: { sad: 0.5 } });
    else {
      await line('clasp', 'Stay back! She is the last one. Ten dragons! It is the finest collection in the whole world, and I am its {curator}!', { mood: { angry: 0.4, surprised: 0.3 } });
      await line('clasp', 'When I was small, a dragon flew past my window. Just once. I waited for it every night of my life, and it never came back. So now they will *stay*.', { mood: { sad: 0.7 } });
      const a = await T.choose(['Did you ever ask them to stay?', 'You must have waited so long.']);
      await line('clasp', a ? 'Sixty years. I... nobody has ever said that to me before. But it does not matter now.' : 'Ask them? Ask a *dragon?* I... no. No, I never thought of that. But it does not matter now.', { mood: { sad: 0.6, surprised: 0.3 } });
      await line('clasp', 'These chains are spelled shut with the hardest words I know. Nobody alive can spell all ten.', { mood: { angry: 0.3 } });
      cam(L, [-0.5, 1.15, 7.3], [-2.0, 0.9, 9.3]); await line('petra', 'Then you have not met $NAME.', { mood: { happy: 0.8 } }); } });
  else await talk(async () => { await line(N, H ? '*You came back. I hoped that you would.*' : c.hi); cam(L, [-0.9, 1.35, 7.0], [-2.3, 0.85, 8.9]); await line('petra', H ? 'You are back! The chains you broke are still broken. Let us finish this!' : first ? 'You made it! This is what he does to them. See those ten glowing stones? Every word you spell right will break one of the chains.' : ARRIVE[s.saved.length % 3], { mood: { happy: 0.5 } }); });
  // ten words
  const view = () => cam(L, tall() ? [1.0, 6.6, 21] : [0.9, 4.5, 16.4], tall() ? [0, -2.2, 0] : [0, -0.4, 0]); view();
  const idle = setInterval(() => { if (scene === sc && SPELL.active && !document.hidden) { w.struggle(0.7); L.tighten(0.5); } }, 7000);
  for (;;) {
    const r = await spellRound({ need: NEED, have: s.have || 0, title: `🐉 Free ${N}`, scene: `Every word you spell right breaks a chain. *Ten* set ${N} free.`, onWord(ok) {
      if (ok) { s.have = (s.have || 0) + 1; s.words = (s.words || 0) + 1; save(); const k = s.have; bolt(V(P.pos.x, P.pos.y + 1.35, P.pos.z), L.target(), '#ffe2a0', 0.4, 0.9).then(() => { if (scene !== sc) return; const at = L.snap(); SFX.clank(k); if (at) flash(at, rgb(c.id), 22, 0.45); w.struggle(0.6); progress(sc); }); }
      else { w.struggle(1); L.tighten(1.3); SFX.chains(); } } });
    if (!r.quit) break; const k = NEED - (s.have || 0), a = await ask(`${N} still needs you`, `Only *${k} more word${k > 1 ? 's' : ''}*! You can also go back now, and the Skywatch will stay here until you return. The chains you broke stay broken.`, ['Keep spelling', 'Go back for now']);
    if (a !== 0) { clearInterval(idle); s.call = 1; s.next = between(GAP); await home(sc); return; } view();
  }
  clearInterval(idle); for (let i = 0; i < 60 && L.left(); i++) await beat(100); await beat(700); s.saved.push(c.id); s.have = 0; s.call = 0; s.next = between(GAP); save(); while (L.left()) L.snap(true); L.end(); draw();
  // up on its hind legs, with a roar that shakes the stars
  music.cue('home', 1.2); w.lookAt(null); cam(L, tall() ? [-5, 1.1, 19] : [-5.4, 1.1, 14.5], [0, 4.1, 0]); w.pose('rear', 1.5); await beat(900); w.open(1); SFX.dragon(c.small ? 1.6 : last ? 0.65 : 1); starfire(w, 1.9, 14); flash(w.spot('mouth'), rgb(c.id), 40, 1.4); await beat(2500); w.open(0); w.pose('stand', 1.3);
  SFX.fanfare(); banner(`${N} is free!`, `${s.saved.length} of ${CALLS.length} dragons`, KINDS[c.id].glow, 3200); for (const id of ['petra', 'corin']) { const A = npcRoot(id).userData.A; A.mood = { happy: 1 }; A.gesture = 'clap'; setTimeout(() => { A.gesture = null; }, 3000); } await beat(1500);
  if (last) await finale(sc); else await thanks(sc);
  await goBack(sc);
}
// it walks up to you and lowers its great head
async function come(sc, w, to, gap, secs = 2) {
  const g = w.g, a = g.position.clone(), dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz) || 1, b = V(to.x - dx / d * gap * w.size, 0, to.z - dz / d * gap * w.size), y0 = g.rotation.y; let dy = Math.atan2(dx, dz) - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); let k = 0;
  w.S.walk = 3; await new Promise(r => every(dt => { if (scene !== sc) { r(); return false; } k = Math.min(1, k + dt / secs); const e = ease(k); g.position.x = a.x + (b.x - a.x) * e; g.position.z = a.z + (b.z - a.z) * e; g.rotation.y = y0 + dy * e; w.settle(gy); if (k >= 1) { r(); return false; } })); w.S.walk = 0;
}
// a deep bow, with the chin kept clear of the ground on a slope
async function bow(w, rate = 1.5) { w.bowK = 0; w.pose('bow', rate); await beat(1200); const p = V(); for (let i = 0; i < 10; i++) { w.spot('head', p); if (p.y - gy(p.x, p.z) > 0.42 * w.size) break; w.bowK += 0.025; w.pose(blend('bow', 'stand', w.bowK), 4); await beat(160); } }
const HEARTS = ['#ff8ab0', '#ffd0e0', '#ffffff'];
async function nose(sc, w, side = 1) {      // the best part
  const p = w.spot('head'), a = P.pos; P.yaw = Math.atan2(p.x - a.x, p.z - a.z); const s0 = Math.sin(P.yaw), c0 = Math.cos(P.yaw), mid = V((p.x + a.x) / 2, a.y + 0.5, (p.z + a.z) / 2), r = (tall() ? 5.6 : 3.3) * Math.sqrt(w.size); P.lookAt = { pos: V(mid.x + c0 * r * side - s0 * 1.0, a.y + 1.2, mid.z - s0 * r * side - c0 * 1.0), target: mid };
}
async function thanks(sc) {
  const { c, w, talk, line, an: L } = sc, s = st(), N = c.name, k = s.saved.length;
  cam(L, [4.6, 1.9, 11.5], [0, 1.6, 4]); w.lookAt(P.pos.clone().setY(P.pos.y + 1.2)); await come(sc, w, P.pos, 6.3, 2.2); await bow(w, 1.4); nose(sc, w); await beat(500);
  await talk(async () => { await line(N, c.thanks[0]); const a = await T.choose(['Pat the dragon’s nose', 'Take a bow']); const at = w.spot('head').add(V(0, 0.5, 0)), A = P.avatar.userData.A; if (a === 0) { A.gesture = 'pat'; { const wd = P.avatar.userData.worn.wand; if (wd) { wd.visible = false; setTimeout(() => { wd.visible = true; }, 3000); } } w.pose(blend('bow', 'stand', w.bowK + 0.03), 1.4); burst(at, HEARTS, 50, 1.8, 1.8, 0.3, -0.6); SFX.purr(); } else { A.gesture = 'wave'; burst(at, [rgb(c.id), '#ffffff'], 50, 1.8, 1.8, 0.3, -0.6); SFX.heal(); w.pose(blend('bow', 'stand', w.bowK + 0.06), 1.4); } setTimeout(() => { A.gesture = null; }, 2600); await beat(2300);
    await line(N, c.thanks[1]); });
  await liftoff(sc, w, 1);
  const at = V(P.pos.x, P.pos.y + 3.2, P.pos.z); burst(at, [rgb(c.id), KINDS[c.id].body, '#ffffff'], 90, 1.6, 2.4, 0.3, 1.4); SFX.heal(); toast(`A single <b>${c.scale} scale</b> drifts down into your hand.`, 4600);
  cam(L, [-0.9, 1.35, 7.0], [-2.3, 0.85, 8.9]); await beat(700); await talk(async () => { await line('petra', AFTER[k] || 'Another one free!', { mood: { happy: 0.7 } }); }); addCoins(20, 'The Skywatch thanks you!');
}
// wings out, one great leap, and away over her head
async function liftoff(sc, w, side) {
  const g = w.g, L = sc.an, a = g.position.clone(), f = V(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)), r = V(f.z, 0, -f.x), q = (fw, rt, y) => a.clone().addScaledVector(f, fw * w.size).addScaledVector(r, rt * side).setY(a.y + y); w.lookAt(null); w.pose('rear', 1.8);
  const cp = V(P.pos.x + f.x * 4.6 - r.x * 2.4 * side, P.pos.y + 1.1, P.pos.z + f.z * 4.6 - r.z * 2.4 * side), tg = w.spot('chest'), v = V(), d = V(), last = a.clone(); P.lookAt = { pos: cp, target: tg }; await beat(1000); SFX.flap(); w.pose('fly', 2.6); for (let i = 0; i < 30; i++) burst(V(a.x + (Math.random() - 0.5) * 6, a.y + 0.2, a.z + (Math.random() - 0.5) * 6), ['#c8b890', '#8a9a6a'], 3, 4, 0.8, 0.4, 2);
  const fl = setInterval(() => SFX.flap(), 1000); setTimeout(() => { if (scene === sc) { SFX.dragon(sc.c.small ? 1.6 : 1); w.open(1); starfire(w, 2.6, 12); } }, 2600);
  await fly(g, [a, q(1.5, 0, 3.6), q(7, 5, 7.5), q(14, 14, 11), q(12, 26, 15), q(-4, 33, 19), q(-24, 24, 22), q(-34, 2, 27), q(-44, -24, 36), q(-70, -52, 58)], 8.6, { from: true, ease: false, cut: () => scene !== sc, each(k, dt) { if (dt > 0) v.lerp(d.copy(g.position).sub(last).divideScalar(dt), 0.35); last.copy(g.position); tg.copy(g.position).addScaledVector(v, 0.33); tg.y += 1; } }); clearInterval(fl); g.visible = false; w.open(0);
}

// ---------------------------------------------------------------- the last night: Auriel, the Collector, and the whole family
async function finale(sc) {
  const { an: L, w, talk, line } = sc, s = st(), C = npcRoot('clasp').userData.A; music.cue('farewell', 2);
  C.mood = { surprised: 0.8, sad: 0.3 }; NPCS.clasp.home[2] = L.yaw + Math.PI - 0.15; w.lookAt(V(NPCS.clasp.x, gy(NPCS.clasp.x, NPCS.clasp.z) + 1.4, NPCS.clasp.z)); w.pose('bow', 0.8); cam(L, [4.4, 1.5, 9.4], [0.8, 0.9, 5.6]); await beat(2200);
  await talk(async () => {
    await line('clasp', 'She is free. She is looking right at me. She must be so angry. I would be.', { mood: { sad: 0.8 } });
    await line('Auriel', '*I remember a small boy at a window. He had a candle, and he waved to me.*');
    await line('clasp', 'You... you saw me?', { mood: { surprised: 0.9 } });
    await line('Auriel', '*I flew past that window every night for a year, hoping he would wave again. But the curtains were always closed.*');
    cam(L, [-0.1, 1.2, 9.3], [1.4, 0.95, 6.9]);
    await line('clasp', 'My aunt closed them. She said I would catch cold. You came *back?* All that time, I thought... Oh, what have I done?', { mood: { sad: 1 } });
    await line('clasp', 'I am sorry. I am so very sorry. I wanted to keep the sky from being empty, and I made it empty for everyone else.', { mood: { sad: 1 } });
    const a = await T.choose(['You can still make it right.', 'I forgive you.']);
    await line('clasp', a ? 'Thank you. I have not earned it yet. But I will, starting this minute.' : 'Can I? Then I will start this minute.', { mood: { happy: 0.4 } });
    await line('clasp', 'I have a hundred broken chains. I will melt every one of them down and make *bells*. When a dragon hears one ring, it may come and visit. Or not! It will be up to the dragon.', { mood: { happy: 0.8 } });
    cam(L, [4.0, 1.4, 9.0], [0.6, 1.0, 5.4]); await line('Auriel', '*That is a good answer, small boy. And now I would like to see my children.*'); });
  // she calls, and they come: all nine. The old stones sink back into the earth, and the Collector steps aside
  L.sink(); SFX.rumble(); { const n = NPCS.clasp, q = L.at(5.0, 8.3); n.home[2] = L.yaw + Math.PI + 0.3; walkNPC('clasp', q.x, q.z, 2.2); }
  for (let i = 0; i < 80 && (sc.kin.length < 9 || !sc.dawn); i++) await beat(150);
  w.lookAt(null); w.pose('rear', 1.4); cam(L, tall() ? [0, 3.0, 22] : [0, 2.2, 17], [0, 5.2, -4]); await beat(900); w.open(1); SFX.dragon(0.6); starfire(w, 1.8, 14); music.cue('theme', 1.5); await beat(1900); w.open(0); w.pose('stand');
  const spots = [[-8.5, 2.5], [8.5, 2.5], [-10, -3.2], [10, -3.2], [-7.5, -8.6], [7.5, -8.6], [-2.8, -11.2], [3.2, -11.2], [12.4, -8.4]];
  const land = sc.kin.map(async (k, i) => { await beat(i * 420); if (scene !== sc) return; const [x, z] = spots[i], p = L.at(x, z), y = gy(p.x, p.z), sd = x < 0 ? -1 : 1, q = (lx, lz, up) => { const o = L.at(lx, lz); return V(o.x, y + up, o.z); }; k.g.visible = true; k.pose('fly', 9); k.g.position.copy(q(x + sd * 55, z - 40, 60)); k.tick(0.05, i); k.S.rate = 1;
    if (i % 3 === 0) SFX.flap(); await fly(k.g, [q(x + sd * 55, z - 40, 60), q(x + sd * 30, z - 26, 30), q(x + sd * 9, z - 13, 11), q(x + sd * 1.5, z - 3, 3.2), q(x, z, 0)], 5.2 + i * 0.1, { land: true, ease: false, cut: () => scene !== sc }); if (scene !== sc) return; const a = L.at(0.3, 9.2); k.g.rotation.set(0, Math.atan2(a.x - p.x, a.z - p.z), 0); k.settle(gy); k.pose('stand', 1.6); SFX.land(); for (let j = 0; j < 5; j++) burst(V(p.x + (Math.random() - 0.5) * 4, y + 0.2, p.z + (Math.random() - 0.5) * 4), ['#b8c090', '#8a9a6a'], 5, 3, 0.8, 0.4, 2); k.lookAt(P.pos.clone().setY(P.pos.y + 1)); });
  await beat(1400); cam(L, tall() ? [0, 5.4, 27] : [0, 3.8, 20.5], [0, 1.6, -3]); await Promise.all(land); await beat(700);
  w.lookAt(P.pos.clone().setY(P.pos.y + 1)); for (const k of sc.kin) k.pose('bow', 0.9); w.pose('bow', 0.9); SFX.heal(); banner('Ten dragons bow', `to ${G.name || 'the speller'}`, '#ffe9a8', 3800); await beat(3900);
  for (const k of sc.kin) k.pose('stand', 0.9); cam(L, [3.6, 1.5, 9.8], [0.2, 1.3, 4.6]);
  await talk(async () => { await line('Auriel', '*A hundred chains, and a hundred words. My children listened to every letter. Dragons never forget what they hear.*'); await line('Auriel', '*They have been practicing something for you. It is their very first word. Look up, little one.*'); });
  await skyword(sc);
  // and somebody very small would like to ask you something
  cam(L, [4.2, 1.7, 13.2], [0.6, 1.6, 8.0]); w.g.visible = true; await dawn(sc);
}
async function skyword(sc) {      // one word, written across the whole sky in starfire
  const L = sc.an, WORD = 'FRIEND', c = canvas(1024, 256), x = c.getContext('2d'); let fs = 210; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `700 ${fs}px Cinzel, Georgia, serif`; fs -= 6; } while (x.measureText(WORD).width > 960); x.fillText(WORD, 512, 134);
  const im = x.getImageData(0, 0, 1024, 256).data, pts = [], n = touch ? 2200 : 4200; for (let i = 0; i < 90000 && pts.length < n; i++) { const a = Math.random() * 1024 | 0, b = Math.random() * 256 | 0; if (im[(b * 1024 + a) * 4 + 3] > 140) pts.push([a / 1024 - 0.5, 0.5 - b / 256]); }
  const SW = tall() ? 36 : 78, D = 52, H = tall() ? 44 : 38, cs = CALLS.map(q => new THREE.Color(KINDS[q.id].glow)), g = new THREE.BufferGeometry(), p = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3), to = pts.map(([u, v]) => { const o = L.at(0, 0), s0 = Math.sin(L.yaw), c0 = Math.cos(L.yaw), X = u * SW, Z = -D + (Math.random() - 0.5) * 1.2; return V(o.x + c0 * X + s0 * Z, gy(o.x, o.z) + H + v * SW / 4, o.z - s0 * X + c0 * Z); });
  p.fill(-999); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.PointsMaterial({ size: tall() ? 1.15 : 2.1, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), P3 = new THREE.Points(g, m); P3.frustumCulled = false; E.scene.add(P3);
  const gc = canvas(1024, 256), gx = gc.getContext('2d'); gx.font = x.font; gx.textAlign = 'center'; gx.textBaseline = 'middle'; let lx = 512 - gx.measureText(WORD).width / 2; gx.textAlign = 'left'; gx.fillStyle = '#fff'; gx.shadowOffsetX = 3000;      // only the soft shadow of each letter lands on the canvas
  [...WORD].forEach((ch, i) => { const w = gx.measureText(WORD.slice(0, i)).width; gx.shadowColor = KINDS[CALLS[i * 9 / 5 | 0].id].glow; for (const b of [34, 14, 5]) { gx.shadowBlur = b; gx.fillText(ch, lx + w - 3000, 134); } });
  const gt = new THREE.CanvasTexture(gc), gm = new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), gp = new THREE.Mesh(new THREE.PlaneGeometry(SW, SW / 4), gm), g0 = L.at(0, 0); gp.position.set(g0.x - Math.sin(L.yaw) * (D + 1), gy(g0.x, g0.z) + H, g0.z - Math.cos(L.yaw) * (D + 1)); gp.rotation.y = L.yaw; E.scene.add(gp);
  sc.sky = { dispose() { P3.removeFromParent(); g.dispose(); m.dispose(); gp.removeFromParent(); gp.geometry.dispose(); gt.dispose(); gm.dispose(); } };
  cam(L, tall() ? [0, 1.3, 15] : [0, 1.15, 13.2], tall() ? [0, 18, -24] : [0, 14.6, -24]); { const b = L.at(0.3, 13.1); P.lookAt.pos.set(b.x, P.pos.y + 0.7, b.z); } P.yaw = L.yaw + Math.PI;
  // everybody takes off and sweeps across from left to right, and the letters catch fire behind them
  const s0 = Math.sin(L.yaw), c0 = Math.cos(L.yaw), o = L.at(0, 0), y0 = gy(o.x, o.z), at = (X, Y, Z) => V(o.x + c0 * X + s0 * Z, y0 + Y, o.z - s0 * X + c0 * Z), all = [sc.w, ...sc.kin]; SFX.flap(); setTimeout(() => SFX.flap(), 700);
  const fl = all.map((k, i) => (async () => { k.lookAt(null); k.pose('fly', 2.4); const a = k.g.position.clone(), lane = (i / 9 - 0.5) * SW / 4 * 1.15; await beat(i * 190); const X0 = -SW * 0.62, X1 = SW * 0.66; await fly(k.g, [a, a.clone().add(V(0, 7, 0)), at(X0 - 14, H * 0.6, -D * 0.6), at(X0, H + lane, -D - 2), at(-SW * 0.2, H + lane * 0.8, -D - 1), at(SW * 0.25, H + lane * 0.9, -D - 1), at(X1, H + lane, -D), at(X1 + 16, H + 8 + lane, -D * 0.5), at(SW * 0.4, H + 20, -D * 0.2), at(-SW * 0.2, H + 26, -D * 0.5), at(-SW * 0.5, H + 14, -D * 1.1), at(SW * 0.1, H + 16 + lane, -D * 1.3)], 15.5, { from: true, ease: false, cut: () => scene !== sc }); })());
  const lead = sc.w.g.position, across = () => (lead.x - o.x) * c0 - (lead.z - o.z) * s0; for (let i = 0; i < 100 && !(across() < -SW * 0.5 && lead.y > y0 + H * 0.7) && scene === sc; i++) await beat(100);
  all.forEach((k, i) => { if (i % 2 === 0 || !touch) { k.open(1); starfire(k, 4.6, 5); } }); SFX.cast(9); let k = 0, t = 0; const born = pts.map(([u]) => (u + 0.5) * 0.86 + Math.random() * 0.06); sc.word = true;
  every(dt => { if (scene !== sc || !P3.parent) return false; t += dt; k = Math.min(1.1, Math.max(k, t / 9, (across() + SW / 2) / SW * 0.97)); gm.opacity = Math.min(1, Math.max(0, (k - 0.15) * 1.2)) * (0.6 + Math.sin(t * 1.7) * 0.1); for (let i = 0; i < pts.length; i++) { const q = k - born[i]; if (q < 0) continue; const e = Math.min(1, q * 9), b = to[i], j = (1 - e) * 5; p[i * 3] = b.x + Math.sin(i * 7.1) * j + Math.sin(t * 2 + i) * 0.07; p[i * 3 + 1] = b.y + Math.cos(i * 3.3) * j + Math.sin(t * 1.6 + i * 2) * 0.07; p[i * 3 + 2] = b.z; const cc = cs[i % 10], tw = (1 + Math.sin(t * 5 + i * 1.7) * 0.35) * (1 + (1 - e) * 2.5) * 1.5; col[i * 3] = (cc.r * 0.55 + 0.45) * tw; col[i * 3 + 1] = (cc.g * 0.55 + 0.38) * tw; col[i * 3 + 2] = (cc.b * 0.55 + 0.25) * tw; } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; });
  for (let i = 0; i < 110 && k < 1 && scene === sc; i++) await beat(100); await beat(300); SFX.fanfare(); for (const id of ['petra', 'corin', 'clasp']) { const A = npcRoot(id).userData.A; A.mood = { happy: 1 }; A.gesture = 'clap'; } setTimeout(() => SFX.levelup(), 900); await beat(5200);
  await Promise.race([Promise.all(fl), beat(4500)]); for (const k2 of sc.kin) k2.S.walk = 0; for (const id of ['petra', 'corin', 'clasp']) npcRoot(id).userData.A.gesture = null;
  // Auriel comes back down; the others circle overhead, and the word keeps burning
  const w = sc.w, h = L.at(0, 0); w.open(0); w.g.position.set(h.x, 0, h.z); w.g.rotation.set(0, L.yaw + 0.16, 0); w.settle(gy); w.pose('stand', 20); w.tick(0.06, 1); w.S.rate = 1; w.lookAt(P.pos.clone().setY(P.pos.y + 1));
  sc.kin.forEach((q, i) => { let a = i * 0.7; q.pose('fly', 2); every(dt => { if (scene !== sc || !q.g.parent) return false; a += dt * (0.2 + (i % 3) * 0.02); const r = 42 + (i % 3) * 9, y = 26 + (i * 5 % 4) * 6; q.g.position.copy(at(Math.cos(a) * r, y, Math.sin(a) * r - 18)); q.g.rotation.set(0, L.yaw - a, 0.28, 'YXZ'); }); });
}
async function dawn(sc) {
  const { an: L, dawn: d, talk, line } = sc, s = st(); if (d) { const p = L.at(3.0, 5.9), y = gy(p.x, p.z), q = (lx, lz, up) => { const o = L.at(lx, lz); return V(o.x, y + up, o.z); }; d.g.visible = true; d.pose('fly', 9); d.g.position.copy(q(16, -18, 26)); d.tick(0.05, 2); d.S.rate = 1; SFX.flap(); await fly(d.g, [q(16, -18, 26), q(13, -6, 14), q(6.5, 2.4, 4.5), V(p.x, y, p.z)], 3.6, { land: true, cut: () => scene !== sc }); d.g.rotation.set(0, Math.atan2(P.pos.x - p.x, P.pos.z - p.z), 0); d.settle(gy); d.pose('stand', 1.8); SFX.land(); await beat(500); await come(sc, d, P.pos, 6.4, 1.3); await bow(d); nose(sc, d, -1); await beat(500); }
  await talk(async () => {
    await line('Auriel', '*This is Dawnwing, the youngest of my family. Dawnwing has been asking me a question all night. I said: do not ask me. Ask the speller.*');
    await line('Dawnwing', '*Hello! I am Dawnwing! I am not very big yet, but I am VERY fast. Would you... would you like to fly with me?*');
    const a = await T.choose(['Yes! Yes! Yes!', 'I would be honored.']); burst(d ? d.spot('head') : P.pos.clone(), HEARTS, 90, 3, 2, 0.35, -0.4); SFX.purr(); if (d) { d.pose('rear', 1.8); d.open(1); SFX.dragon(1.9); }
    await beat(900); await line('Dawnwing', a ? '*Honored! Did you hear that, Mother? HONORED! I am going to be the best dragon anybody ever had for a friend!*' : '*You said it three times! That means it is REALLY true! We are going to fly over EVERYTHING!*'); if (d) { d.open(0); d.pose('stand'); } });
  gift(); s.st = 'done'; s.call = 0; SFX.fanfare(); banner('Dawnwing', 'will fly with you from now on', '#ffd8a0', 3800); addCoins(150, 'A gift from the Skywatch!'); save(); await beat(3600);
  cam(L, [-0.5, 1.15, 7.3], [-2.0, 0.9, 9.3]); await talk(async () => { await line('petra', 'Ten dragons, one golden heart, and one very sorry Collector. I will be telling this story until I am a hundred. Go on, $NAME. Fly home!', { mood: { happy: 1 }, gesture: 'wave' }); });
}

// ---------------------------------------------------------------- home again
async function goBack(sc) {
  if (scene !== sc) return; P.lookAt = null; document.body.classList.remove('cine'); P.locked = false; NPCOPT.scene = false; sc.phase = 'free'; const b = sc.back; P.yaw = sc.an.yaw + 0.5; P.cam.yaw = P.yaw + Math.PI; Q.pause('🌀 Walk into the portal to go home. <small>(Your quests are waiting.)</small>');
  const ok = await PT.openFree({ x: b.x, z: b.z, name: 'where you left off', at: b, from: b.y + 1.5, stay: true, onArrive: () => finish(sc), onClose: () => { if (scene === sc) walkHome(); } }); if (!ok) walkHome();
}
async function walkHome() { const sc = scene; if (!sc || sc.leaving) return; sc.leaving = true; await home(sc); }
async function home(sc) { const b = sc.back; P.locked = true; await fade(true); PT.closeAny(); P.lookAt = null; P.place(b.x, b.z, b.yaw, b.y + 1.5); finish(sc); await wait(300); await fade(false); }
function finish(sc) {
  if (scene !== sc) return; const s = st(), m = s.st === 'done' ? 'm_dawnwing' : sc.back.mount; clear(); delete s.back;
  document.body.classList.remove('rescue', 'cine'); NPCOPT.scene = false; T.T.fixed = false; P.lookAt = null; P.locked = false; Q.pause(null); music.cue('journey'); if (m && !P.mount) { P.setMount(m, true); G.equip.mount = m; } drawHotbar(); P.save(); save(); draw();
  if (s.st !== 'done') { toast(Q.active().length ? 'You are back, right where you were. <b>Your quests are on again!</b>' : 'You are back, right where you were.', 4200); return; }
  settle(); passIn = 90; openPanel(`<div class="wb-end"><div class="cr-h">The Dragon Bells</div><h2>Friend of Dragons</h2><p>Every dragon in the valley is free, and every one of them knows your name.</p>
    <div class="wb-saved">${CALLS.map(c => `<span><i class="scale" style="background:linear-gradient(${KINDS[c.id].glow},${KINDS[c.id].body})"></i> ${c.name}</span>`).join('')}</div><p><b>${CALLS.length}</b> dragons freed · <b>${Math.max(100, s.words || 0)}</b> chains broken</p>
    <p class="sub"><b>Dawnwing</b> is yours to ride, any time you like. Look in your bag, under rides. And keep an eye on the sky!</p></div>`);
}
