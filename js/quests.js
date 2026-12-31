// The quest engine: who has a quest for you, what to do next, where to go (compass + beacon),
// things to catch, places to reach, spells to cast, duels to fight.
import * as THREE from 'three';
import { G, save } from './save.js';
import { QUESTS, LETTERS, ISLAND } from './questdata.js';
import { NPCS, NPCOPT, npcRoot, showNPC, moveNPC, ensureNPC } from './npcs.js';
import * as T from './talk.js';
import { spellRound, S as SPELL } from './spell.js';
import * as PT from './portal.js';
import { startDuel, learn, LADDER } from './duel.js';
import { give } from './shop.js';
import { ITEMS, plain } from './items.js';
import { $, rich, toast, banner, fade, wait, openPanel, closePanel, addCoins, setObjective } from './ui.js';
import { SFX, music } from './audio.js';
import { beacon, pickup, burst, rocket, flash, Lamp } from './fx.js';
import { workShift } from './jobs.js';

let E, W, P, GAMES = {};
export function initQuests(e, w, p, games) { E = e; W = w; P = p; GAMES = games; G.quests = G.quests || {}; for (const id in G.flags.lit || {}) litIsland(id); if (G.flags.lighthouse) W.lighthouseBoost && W.lighthouseBoost(); if (QS('m8').done) moveNPC('morwenna', -20, -20, 0.8, false), NPCS.morwenna.hidden = false, NPCS.morwenna.title = 'Keeper of Words'; }

const QS = id => G.quests[id] || {};
// everything waits while you are away on a rescue with the Lantern Watch: no compass, no pickups, no clocks
let paused = null;
export function pause(text) { paused = text || null; if (paused) { $('#compass').classList.remove('on'); if (bcnOn) { bcn.removeFromParent(); bcnOn = false; } } refresh(); }
export const active = () => Object.keys(QUESTS).filter(id => G.quests[id] && !G.quests[id].done);
// a chapter must be finished, except that the first side quests open as soon as you have met the Mayor
const reqOK = q => (q.req || []).every(r => QS(r).done || (q.kind === 'side' && r === 'm1' && QS('m1').step >= 1));
export const available = () => Object.keys(QUESTS).filter(id => !G.quests[id] && reqOK(QUESTS[id]));
const stepOf = id => QUESTS[id].steps[QS(id).step];

// ---------------------------------------------------------------- starting, advancing, finishing
export async function startQuest(id, quiet) {
  if (G.quests[id]) return; G.quests[id] = { step: 0, got: [] }; const q = QUESTS[id];
  if (!quiet) { banner(q.name, q.kind === 'main' ? 'A new chapter' : 'New quest', q.kind === 'main' ? '#ffd977' : '#8fdcff', 2600); SFX.bell(); }
  if (!G.track || QS(G.track).done || q.kind === 'main') G.track = id;
  if (q.start) await SCRIPTS[q.start](id);
  save(); refresh(); await autoRun(id);
}
async function advance(id) {
  const st = G.quests[id], q = QUESTS[id]; clearStep(id);
  if (stepOf(id) && stepOf(id).after) await SCRIPTS[stepOf(id).after](id);
  st.step++; st.got = []; st.data = {}; delete st.at;
  if (st.step >= q.steps.length) return finish(id);
  SFX.bell(); save(); refresh(); await autoRun(id);
}
async function autoRun(id) {
  const s = stepOf(id); if (!s) return;
  if (s.t === 'run') { await SCRIPTS[s.fn](id); return advance(id); }
  if ((s.t === 'duel' || s.t === 'spell') && s.auto) { await wait(300); return doStep(id); }
  if (s.t === 'collect' && s.timer) G.quests[id].timeLeft = s.timer;
}
async function finish(id) {
  const q = QUESTS[id], st = G.quests[id]; st.done = true; st.when = Date.now();
  SFX.fanfare(); banner(q.name, q.kind === 'main' ? 'Chapter complete!' : 'Quest complete!', '#ffd977', 3400);
  if (q.reward) { if (q.reward.coins) addCoins(q.reward.coins, 'quest reward'); for (const it of q.reward.items || []) give(it); }
  if (G.track === id) G.track = active()[0] || null;
  save(); refresh();
  // the next main chapter starts by itself when its giver is the same person you are standing with
}

// ---------------------------------------------------------------- talking: quests first, then the usual
export async function talkTo(npc) {
  const id = npc.id;
  // an active step that wants this person
  for (const qid of active()) { const s = stepOf(qid); if (s && s.t === 'talk' && s.who === id) { await runTalk(qid, s); return true; } }
  for (const qid of active()) { const s = stepOf(qid); if (s && s.t === 'fund' && s.ask && s.ask[id] && !(QS(qid).asked || {})[id]) { await askFund(qid, s, id); return true; } }
  for (const qid of active()) { const s = stepOf(qid); if (s && s.t === 'gifts' && await giftTalk(qid, s, id)) return true; }
  // a quest to offer
  // (someone with two quests: the one you said "maybe later" to goes to the back of the line)
  const said = G.flags.later || {}, offers = available().filter(q => QUESTS[q].giver === id).sort((a, b) => (QUESTS[b].kind === 'main') - (QUESTS[a].kind === 'main') || (said[a] || 0) - (said[b] || 0));
  for (const qid of offers) { const q = QUESTS[qid];
    if (q.kind === 'main') { await startQuest(qid); const s = stepOf(qid); if (s && s.t === 'talk' && s.who === id) await runTalk(qid, s); return true; }
    await T.open(npc); for (const l of q.offer) Array.isArray(l) ? await T.say(l[0], l[1]) : await T.say(id, l);
    const c = await T.choose(['Yes, I’ll help!', 'Maybe later']); T.close();
    if (c === 0) await startQuest(qid); else { G.flags.later = { ...said, [qid]: (said[qid] || 0) + 1 }; save(); toast(offers.length > 1 ? `${NPCS[id].short} has something else to ask, too. Talk again to hear it.` : `${NPCS[id].short} will ask again later.`); }
    return true; }
  return false;
}
// a few words to spell in the middle of things: { spell: 3, title, scene, done } to cast a charm, open something, get something
export async function cast(o) {
  const box = $('#talk'), on = box.classList.contains('on'), was = busy; box.classList.remove('on'); busy = true;
  let r; try { r = await spellRound({ n: o.spell, title: o.title, scene: o.scene, quit: o.quit !== false }); } finally { busy = was; if (on) box.classList.add('on'); }
  if (r.quit) return false;
  SFX.heal(); burst(new THREE.Vector3(P.pos.x, P.pos.y + 1.6, P.pos.z), [o.color || '#ffe9a0', '#ffffff'], 60, 4, 1, 0.22, 0.6); if (o.done) toast(rich(o.done), 3600);
  return true;
}
async function sayAll(id, lines, st) {      // false if she closed the spelling card: we pick up from the line before it next time
  for (let i = (st && st.at) || 0; i < lines.length; i++) { const l = lines[i];
    if (l.spell) { if (!await cast(st ? l : { ...l, quit: false })) { st.at = Math.max(0, i - 1); save(); return false; } }
    else if (typeof l === 'string') await T.say(id, l); else await T.say(l[0], l[1], l[2] || {}); }
  return true;
}
async function runTalk(qid, s) {
  await T.open(s.who);
  if (!await sayAll(s.who, s.say, G.quests[qid])) { T.close(); toast(`Come back to <b>${NPCS[s.who].short}</b> whenever you are ready to spell.`); return; }
  if (s.choice) { for (;;) { const c = await T.choose(s.choice.options, s.choice.q); if (c !== s.choice.fail) break; await T.say(s.choice.failSay[0], s.choice.failSay[1]); } }
  T.close(); await advance(qid);
}

// ---------------------------------------------------------------- raising Lumens for someone (a 'fund' step)
export const fundQuests = () => active().filter(id => stepOf(id) && stepOf(id).t === 'fund');
export const fundQuest = (qid) => qid ? (fundQuests().includes(qid) ? qid : null) : fundQuests()[0] || null;
export const fundOf = qid => { const s = stepOf(qid); return { have: QS(qid).fund ?? s.start ?? 0, goal: s.goal, step: s }; };
export async function fundAdd(n, why, q) { const qid = fundQuest(q); if (!qid || n <= 0) return; const st = G.quests[qid], s = stepOf(qid);
  st.fund = (st.fund ?? s.start ?? 0) + n; save(); refresh(); const J = HOOK.jars[qid]; J && J.onFund && J.onFund(st.fund, s.goal); if (why) toast(why, 4200);
  if (st.fund >= s.goal) { await wait(900); await advance(qid); } }
async function askFund(qid, s, id) { const A = s.ask[id], st = G.quests[qid];
  await T.open(id); await sayAll(id, A.say); T.close();
  (st.asked = st.asked || {})[id] = A.word; await fundAdd(A.give, `${NPCS[id].short} puts <b>${A.give}</b> Lumens in ${s.jar || 'the jar'}.`, qid); }
export const HOOK = { jars: {} };
// ---------------------------------------------------------------- presents for someone (a 'gifts' step): buy them in the shops, give them, invite friends
export const giftsOf = qid => { const s = stepOf(qid), st = QS(qid); return { gave: st.gave || {}, asked: st.asked || {}, s }; };
const giftsLeft = qid => { const { gave, s } = giftsOf(qid); return s.gifts.filter(g => !gave[g.item]); };
const inviteLeft = qid => { const { asked, s } = giftsOf(qid); return Object.keys(s.invite || {}).filter(id => !asked[id]); };
async function giftTalk(qid, s, id) {
  const st = G.quests[qid];
  if (id === s.to) { const have = giftsLeft(qid).filter(g => (G.inv[g.item] || 0) > 0); if (!have.length) return false;
    await T.open(id);
    for (const g of have) { G.inv[g.item]--; (st.gave = st.gave || {})[g.item] = 1; SFX.buy(); toast(`🎁 You gave ${NPCS[id].short} the ${plain(ITEMS[g.item].name)}.`, 2600);
      await sayAll(id, g.say); }
    T.close(); save(); refresh(); await giftsDone(qid); return true; }
  const I = s.invite && s.invite[id]; if (!I || (st.asked || {})[id]) return false;
  await T.open(id); await sayAll(id, I); T.close();
  (st.asked = st.asked || {})[id] = 1; save(); refresh(); await giftsDone(qid); return true;
}
async function giftsDone(qid) { if (giftsLeft(qid).length || inviteLeft(qid).length) return; await wait(700); await advance(qid); }
export const addScripts = o => Object.assign(SCRIPTS, o);

// ---------------------------------------------------------------- where each step happens
function target(qid) {
  const s = stepOf(qid); if (!s) return null;
  if (s.t === 'talk') { const n = NPCS[s.who]; return { x: n.x, z: n.z, label: n.short }; }
  if (s.t === 'job') { const p = W.places[s.job]; return p ? { x: p.x, z: p.z, label: p.name } : null; }
  if (s.t === 'fund') { const J = HOOK.jars[qid], j = J && J.pos(); return j ? { x: j.x, z: j.z, label: s.jar || 'the jar' } : null; }
  if (s.t === 'gifts') { const n = NPCS[s.to]; return { x: n.x, z: n.z, label: n.short }; }
  if (s.t === 'go') { const p = s.place ? W.places[s.place] : s; return { x: p.x, z: p.z, label: s.place ? W.places[s.place].name : 'there' }; }
  if (s.t === 'spell' || s.t === 'duel') { const I = s.island && ISLAND(s.island); if (I) return { x: I.x, z: I.z, y: I.y, label: I.name }; const a = typeof s.at === 'string' ? W.places[s.at] : s.at; return { x: a.x ?? a[0], z: a.z ?? a[1], label: '' }; }
  if (s.t === 'collect') { const L = (live[qid] || []).filter(p => p.parent); if (!L.length) return null; let best = null, bd = 1e9; for (const p of L) { const d = Math.hypot(p.position.x - P.pos.x, p.position.z - P.pos.z); if (d < bd) { bd = d; best = p; } } return { x: best.position.x, z: best.position.z, y: best.position.y, label: s.deliver ? 'deliver' : 'nearest' }; }
  if (s.t === 'ladder') return { x: W.arena.x, z: W.arena.z, label: 'Duelling Green' };
  if (s.t === 'race') return { x: 150, z: 100, label: 'Race Rings' };
  if (s.t === 'event' && s.ev === 'fish') return { x: 0, z: 124, label: 'Harbor Pier' };
  if (s.t === 'event' && s.near) return { x: s.near[0], z: s.near[1], label: 'Lantern Square' };
  return null;
}
// everywhere a quest could take you right now, the most useful first: each one can be opened as a portal
const person = id => { const n = NPCS[id]; return { x: n.x, z: n.z, name: n.short, near: 2.6, face: n.home[2], ground: true }; };
const place = id => { const p = W.places[id]; return p && { x: p.x, z: p.z, name: p.name, pin: true, ground: true }; };
export const questName = id => QUESTS[id].name;
export function stopsOf(qid) {
  const s = stepOf(qid), st = QS(qid); if (!s) return [];
  const here = (x, z, y) => ({ x, z, name: W.districtAt(x, z, y || 0), near: 3.6, ground: !(y > 40) }), dist = d => Math.hypot(d.x - P.pos.x, d.z - P.pos.z);
  if (s.t === 'talk') return [person(s.who)];
  if (s.t === 'job') return [place(s.job)].filter(Boolean);
  if (s.t === 'go') return [s.place ? place(s.place) : here(s.x, s.z)];
  if (s.t === 'gifts') { const g = giftsOf(qid), left = giftsLeft(qid), have = left.some(x => (G.inv[x.item] || 0) > 0);
    const shops = [...new Set(left.filter(x => !(G.inv[x.item] > 0)).map(x => ITEMS[x.item].shop))]; return [...(have ? [person(s.to)] : []), ...shops.map(place), ...inviteLeft(qid).map(person)].filter(Boolean); }
  if (s.t === 'fund') { const tg = target(qid); return [...(tg ? [{ ...here(tg.x, tg.z), name: s.jar.replace(/^the /, 'The ') }] : []), ...Object.keys(s.ask || {}).filter(id => !(st.asked || {})[id]).map(person)]; }
  if (s.t === 'event' && s.ev === 'firework') { const own = Object.keys(G.inv).some(i => G.inv[i] > 0 && ITEMS[i] && ITEMS[i].use === 'firework'); const sq = { x: 0, z: 14, name: 'Lantern Square', near: 3, ground: true }; return own ? [sq] : [place('fireworks'), sq]; }
  if (s.t === 'collect') { const got = st.got || [], pts = s.alphabet ? LETTERS : s.places ? s.places.map(p => [W.places[p].x, W.places[p].z]) : s.spots, seen = new Set();
    return pts.map((p, i) => got.includes(i) ? null : s.places ? place(s.places[i]) : here(p[0], p[1], p[2])).filter(Boolean).sort((a, b) => dist(a) - dist(b)).filter(d => !seen.has(d.name) && seen.add(d.name)).slice(0, 8); }
  const tg = target(qid); if (!tg) return [];
  const d = here(tg.x, tg.z, tg.y); if (tg.label && tg.label !== 'there') d.name = tg.label; return [d];
}
const ptlButton = (d, k, id) => { const n = PT.tripWords ? PT.tripWords(d) : 0; return n ? `<button class="ptlgo" data-q="${id}" data-k="${k}">🌀 ${d.name} <small>${n} words</small></button>` : `<span class="ptlnear">📍 ${d.name} is close by</span>`; };

// spots you can interact with right now (shown by the action prompt)
export function spots() {
  const out = []; if (paused) return out;
  for (const qid of active()) { const s = stepOf(qid); if (!s) continue; const tg = target(qid); if (!tg) continue;
    const d = Math.hypot(tg.x - P.pos.x, tg.z - P.pos.z), r = s.r || 6, high = tg.y === undefined || P.pos.y > tg.y - 4;
    if (s.t === 'spell' && d < r && high) out.push({ d, label: plainStep(s.title || 'Spell'), icon: '✒️', run: () => doStep(qid) });
    if (s.t === 'duel' && d < r) out.push({ d, label: 'Begin the duel', icon: '⚔', run: () => doStep(qid) });
    if (s.t === 'fund' && d < 2.6 && HOOK.jars[qid]) out.push({ d, label: `Add Lumens to ${s.jar || 'the jar'}`, icon: s.jarIcon || '🫙', run: () => HOOK.jars[qid].panel() });
    if (s.t === 'ladder' && d < 14) { const k = QS(qid).rung || 0; out.push({ d, label: `Friendly duel: ${NPCS[LADDER[k].id].short} (${k + 1} of 5)`, icon: '⚔', run: () => doStep(qid) }); }
    if (s.t === 'race' && d < 14) out.push({ d, label: 'Start the Broom Trial', icon: '🧹', run: () => doStep(qid) });
  }
  if (QS('s_race').done && Math.hypot(150 - P.pos.x, 100 - P.pos.z) < 14) out.push({ d: 5, label: 'Race the rings again', icon: '🧹', run: () => GAMES.race && GAMES.race(false) });
  if (QS('s_ladder').done && Math.hypot(W.arena.x - P.pos.x, W.arena.z - P.pos.z) < 14) out.push({ d: 5, label: 'A friendly rematch with Ilse', icon: '⚔', run: () => startDuel(LADDER[4], { at: { x: W.arena.x, z: W.arena.z, dir: 0 } }) });
  return out;
}
const plainStep = s => String(s).replace(/[{}*]/g, '');
let busy = false;
async function doStep(qid) {
  if (busy) return; busy = true; try {
  const s = stepOf(qid);
  if (s.t === 'spell') { const r = await spellRound({ n: s.n, title: s.title, scene: s.scene, quit: true }); if (r.quit || r.right === 0) { toast('Come back and try again whenever you are ready.'); return; } await advance(qid); }
  if (s.t === 'duel') { const won = await startDuel(s.foe, { at: s.at, intro: s.intro, music: s.music }); if (won) await advance(qid); else toast(`When you are ready, come back and face ${plainStep(s.text.replace(/^.*?\*/, '').replace(/\*.*$/, ''))} again.`); }
  if (s.t === 'ladder') { const st = G.quests[qid], k = st.rung || 0, L = LADDER[k];
    const won = await startDuel(L, { at: { x: W.arena.x, z: W.arena.z, dir: 0 }, intro: `${NPCS[L.id].short} bows, wand raised. A friendly duel!` });
    if (won) { addCoins(L.prize, `beat ${NPCS[L.id].short}`); st.rung = k + 1; save(); if (st.rung >= LADDER.length) await advance(qid); else toast(`Next on the ladder: <b>${NPCS[LADDER[st.rung].id].short}</b>`); } }
  if (s.t === 'race') { const ok = GAMES.race && await GAMES.race(true); if (ok) await advance(qid); }
  } finally { busy = false; }
}

// events from elsewhere: a shift worked, a fish caught, a firework launched...
export async function event(ev, data) {
  for (const qid of active()) { const s = stepOf(qid); if (!s) continue;
    if (s.t === 'job' && ev === 'shift' && data === s.job) { await advance(qid); continue; }
    if (s.t === 'event' && s.ev === ev) {
      if (s.near && Math.hypot(P.pos.x - s.near[0], P.pos.z - s.near[1]) > s.near[2]) { toast('Do that in Lantern Square, where everyone can see!'); continue; }
      const st = G.quests[qid]; st.n = (st.n || 0) + 1; if (st.n >= (s.count || 1)) { st.n = 0; await advance(qid); } else { toast(`${st.n} of ${s.count}`); save(); refresh(); } } }
}

// ---------------------------------------------------------------- things to catch
let arriving = false, shyGo = null;   // a place just reached; a place whose spelling card she closed
const live = {};   // qid -> [pickup objects]
function clearStep(qid) { (live[qid] || []).forEach(p => p.removeFromParent()); delete live[qid]; }
function spawn(qid) {
  const s = stepOf(qid), st = G.quests[qid]; const got = st.got || (st.got = []); const L = live[qid] = [];
  const pts = s.alphabet ? LETTERS : s.places ? s.places.map(p => [W.places[p].x, W.places[p].z]) : s.spots;
  pts.forEach((sp, i) => { if (got.includes(i)) return;
    const icon = s.alphabet ? String.fromCharCode(65 + i) : s.deliver ? '📦' : s.icons[i % s.icons.length];
    const p = pickup(icon, s.color || '#ffd977', s.alphabet ? 1.2 : 1); p.userData.i = i; p.userData.fixedY = sp[2];
    p.position.set(sp[0], sp[2] !== undefined ? sp[2] + 1 : W.groundAt(sp[0], sp[1], 300) + 1.2 + (s.fly || 0), sp[1]);
    if (s.deliver) { const b = beacon(s.color, 20); b.position.set(0, -1.2, 0); p.add(b); }
    E.scene.add(p); L.push(p); });
}
async function grab(qid, p) {
  const s = stepOf(qid), st = G.quests[qid];
  const c = s.spellEach || (s.charms && s.charms[st.got.length + 1]);     // some of them take a few words to win over
  if (c && !await cast(c)) { p.userData.shy = true; toast('Step back, then try again whenever you are ready.'); return; }
  st.got.push(p.userData.i); p.removeFromParent(); SFX.coin(); burst(p.position, s.color || '#ffd977', 50, 5, 0.9, 0.35, 1);
  const total = (s.alphabet ? LETTERS : s.places || s.spots).length;
  toast(s.alphabet ? `Found the letter <b>${String.fromCharCode(65 + p.userData.i)}</b>! (${st.got.length} of 26)` : s.deliver ? `Delivered! (${st.got.length} of ${total})` : `${st.got.length} of ${total}`);
  save(); refresh();
  if (st.got.length >= total) await advance(qid);
}

// ---------------------------------------------------------------- per frame
const bcn = beacon('#ffd977', 40); let bcnOn = false, tick = 0;
const v3 = new THREE.Vector3();
export function update(dt, t) {
  if (paused) return;
  // pickups: spawn, flee, catch
  for (const qid of active()) { const s = stepOf(qid); if (!s || s.t !== 'collect') continue; if (!live[qid]) spawn(qid);
    for (const p of live[qid]) { if (!p.parent) continue;
      const dx = p.position.x - P.pos.x, dz = p.position.z - P.pos.z, d = Math.hypot(dx, dz);
      if (p.userData.shy && d > 4.5) p.userData.shy = false;
      if (s.flee && !SPELL.active && d < 10 && d > 0.01) { const sp = s.flee * (d < 4 ? 1 : 0.7); let nx = p.position.x + dx / d * sp * dt + Math.sin(t * 3 + p.userData.i) * dt * 2, nz = p.position.z + dz / d * sp * dt + Math.cos(t * 2.5 + p.userData.i) * dt * 2;
        const A = s.area; if (A) { if (nx < A[0] || nx > A[2]) nx = p.position.x - dx / d * sp * dt * 0.5 + (nx < A[0] ? 1 : -1) * 0.3; if (nz < A[1] || nz > A[3]) nz = p.position.z + (nz < A[1] ? 1 : -1) * 0.3 * 2; nx = Math.min(A[2], Math.max(A[0], nx)); nz = Math.min(A[3], Math.max(A[1], nz)); }
        const q = { x: nx, z: nz }; W.collide(q, 0.6, 0); p.position.x = q.x; p.position.z = q.z; p.position.y = W.groundAt(q.x, q.z, 300) + 1.2 + (s.fly || 0) + Math.sin(t * 6) * 0.15; }
      if (d < (s.flee ? 1.6 : 2) && Math.abs(p.position.y - (P.pos.y + 1)) < (s.fly ? 3.5 : 2.6) && !busy && !p.userData.shy) grab(qid, p); }
    // (the clock waits while you spell a portal open)
    if (s.timer && QS(qid).timeLeft !== undefined && !SPELL.active) { const st = G.quests[qid]; st.timeLeft -= dt; if (st.timeLeft <= 0) { clearStep(qid); delete G.quests[qid]; SFX.wrong(); toast(rich(QUESTS[qid].fail || 'Out of time! Try again.'), 5000); refresh(); } }
  }
  // places to reach
  if (!busy) for (const qid of active()) { const s = stepOf(qid); if (!s || s.t !== 'go') continue; const tg = target(qid), away = Math.hypot(tg.x - P.pos.x, tg.z - P.pos.z);
    if (shyGo === qid && away > (s.r || 5) + 3) shyGo = null;
    if (!arriving && shyGo !== qid && away < (s.r || 5)) { arriving = true; (async () => { try { busy = true; if (s.cast && !await cast(s.cast)) { shyGo = qid; toast('Step back, then try again whenever you are ready.'); return; }
      if (s.arrive) toast(rich(s.arrive), 4200); await wait(400); busy = false; await advance(qid); } finally { busy = false; arriving = false; } })(); } }
  // the tracked quest's beacon and compass
  tick -= dt; if (tick > 0) return; tick = 0.1;
  if (W.inside) { $('#compass').classList.remove('on'); if (bcnOn) { bcn.removeFromParent(); bcnOn = false; } return; }   // indoors: no compass
  let way = G.flags.way; if (way && Math.hypot(way.x - P.pos.x, way.z - P.pos.z) < 7) { delete G.flags.way; way = null; toast(`You have arrived: <b>${G.flags.wayName || 'here'}</b>`, 3000); }
  const tq = way ? null : tracked(), tg = way ? { x: way.x, z: way.z, label: G.flags.wayName } : (tq && target(tq)) || (GAMES.target && GAMES.target());
  if (tg) { const s = (tq && target(tq)) ? stepOf(tq) : { t: 'game' }; const d = Math.hypot(tg.x - P.pos.x, tg.z - P.pos.z);
    if (!bcnOn) { E.scene.add(bcn); bcnOn = true; } bcn.position.set(tg.x, tg.y !== undefined ? tg.y - 1 : W.groundAt(tg.x, tg.z, 50), tg.z); bcn.visible = d > 6 && s.t !== 'collect' || d > 30;
    const c = $('#compass'); c.classList.add('on'); const a = Math.atan2(tg.x - P.pos.x, tg.z - P.pos.z), cam = P.cam.yaw + Math.PI; $('#compassArrow').style.transform = `rotate(${(-(a - cam)) * 180 / Math.PI - 90}deg)`;
    compassPortal(way ? { x: way.x, z: way.z, name: G.flags.wayName || 'your marker', pin: true, ground: true } : tq && target(tq) ? stopsOf(tq)[0] : { x: tg.x, z: tg.z, name: tg.label || 'there', near: 3.6, ground: true }, tq);
    const up = tg.y !== undefined && tg.y - P.pos.y > 6 ? ' ⬆' : '';
    $('#compassText').textContent = `${tg.label ? tg.label + ' · ' : ''}${Math.round(d)} m${up}` + (tq && QS(tq).timeLeft !== undefined && stepOf(tq) && stepOf(tq).timer ? ` · ⏱ ${Math.ceil(QS(tq).timeLeft)}s` : ''); }
  else { $('#compass').classList.remove('on'); if (bcnOn) { bcn.removeFromParent(); bcnOn = false; } }
  markers();
}
// the 🌀 on the compass: one tap opens a portal to whatever the compass is pointing at
let cpBtn = null, cpDest = null, cpKey = '';
function compassPortal(d, tq) {
  if (!cpBtn) { cpBtn = document.createElement('button'); cpBtn.id = 'cPortal'; cpBtn.title = 'Open a portal there'; cpBtn.innerHTML = '<span>🌀</span> Portal'; $('#compass').appendChild(cpBtn); cpBtn.onclick = e => { e.stopPropagation(); if (cpDest && PT.openPortalTo) PT.openPortalTo(cpDest); }; }
  cpDest = d; const on = !!(d && PT.tripWords && PT.tripWords(d)) && !(tq && QUESTS[tq] && stepOf(tq) && stepOf(tq).t === 'race'); cpBtn.classList.toggle('on', on);
  const key = tq ? tq + QS(tq).step : ''; if (on && key !== cpKey) { cpKey = key; cpBtn.classList.remove('pulse'); void cpBtn.offsetWidth; cpBtn.classList.add('pulse');   // somewhere new to go: catch the eye
    if ((G.flags.ptlTip || 0) < 3 && G.quests.m1 && G.quests.m1.done) { G.flags.ptlTip = (G.flags.ptlTip || 0) + 1; toast('Far to go? Tap <b>🌀 Portal</b> beside the compass to get there in a few words.', 5500); } }
}
// is a quest you are on waiting for this person? (then talking to them comes before the shop door behind them)
export const needs = id => active().some(q => { const s = stepOf(q); return s && ((s.t === 'talk' && s.who === id) || (s.t === 'fund' && s.ask && s.ask[id] && !(QS(q).asked || {})[id]) || (s.t === 'gifts' && (inviteLeft(q).includes(id) || (s.to === id && giftsLeft(q).some(g => G.inv[g.item] > 0))))); });
export const targetOf = target;
export function tracked() { const a = active(); if (G.track && a.includes(G.track)) return G.track; return a.find(id => QUESTS[id].kind === 'main') || a[0] || null; }
export function refresh() { if (paused) { setObjective(paused); return; } const tq = tracked(); const s = tq && stepOf(tq);
  if (s) { let txt = s.text; if (s.t === 'collect') { const total = (s.alphabet ? LETTERS : s.places || s.spots).length; txt += ` (${(QS(tq).got || []).length}/${total})`; } if (s.t === 'event' && s.count > 1) txt += ` (${QS(tq).n || 0}/${s.count})`; if (s.t === 'fund') txt += ` (${fundOf(tq).have}/${s.goal} Lumens)`; if (s.t === 'gifts') { const g = giftsOf(tq); txt += ` (presents ${Object.keys(g.gave).length}/${s.gifts.length} · friends ${Object.keys(g.asked).length}/${Object.keys(s.invite || {}).length})`; } if (s.t === 'ladder') txt += ` (${QS(tq).rung || 0}/5)`; setObjective(txt); }
  else { const av = available(); setObjective(av.length ? `Look for people with a gold *!* over their heads` : ''); } }

// ---------------------------------------------------------------- ! and 💬 over people's heads
const markTex = {}; function mtex(s, col) { if (markTex[s]) return markTex[s]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = s === '!' ? '900 100px Georgia, serif' : '80px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; x.shadowColor = col; x.shadowBlur = 20; x.fillStyle = col; x.fillText(s, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return markTex[s] = t; }
function markers() {
  const want = {}; for (const qid of available()) { const q = QUESTS[qid]; want[q.giver] = want[q.giver] || (q.kind === 'main' ? '!' : '!'); }
  for (const qid of active()) { const s = stepOf(qid); if (s && s.t === 'talk') want[s.who] = '💬'; if (s && s.t === 'fund' && s.ask) for (const id in s.ask) if (!(QS(qid).asked || {})[id]) want[id] = '💬';
    if (s && s.t === 'gifts') { for (const id of inviteLeft(qid)) want[id] = '💬'; if (giftsLeft(qid).some(g => (G.inv[g.item] || 0) > 0)) want[s.to] = '🎁'; } }
  for (const id in NPCS) { const r = npcRoot(id); if (!r) continue; const m = want[id]; let sp = r.userData.mark;
    if (m && !sp) { sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mtex(m, m === '!' ? '#ffd977' : '#8fdcff'), transparent: true, depthWrite: false, fog: false })); sp.scale.setScalar(0.9); r.add(sp); r.userData.mark = sp; }
    if (sp) { sp.visible = !!m && !NPCS[id].talking && !NPCOPT.scene; if (m) { sp.material.map = mtex(m, m === '!' ? '#ffd977' : '#8fdcff'); sp.position.y = (NPCS[id].kid ? 2.05 : 2.55) * (NPCS[id].scale || 1) + Math.sin(performance.now() / 300) * 0.08; } } }
}

// ---------------------------------------------------------------- the quest log
const lockedRows = () => {                         // what is still to come, and what opens it
  const L = Object.keys(QUESTS).filter(id => !G.quests[id] && !reqOK(QUESTS[id])), next = L.find(id => QUESTS[id].kind === 'main'), start = L.filter(id => QUESTS[id].kind === 'side' && QUESTS[id].req.includes('m1'));
  const row = (icon, name, how) => `<div class="quest locked"><div class="qt">${icon} ${name}</div><div class="qs">${how}</div></div>`;
  return (start.length ? row('🔒', `${start.length} quests around town`, 'Say hello to <b>Mayor Pennyworth</b> in Lantern Square, and people all over town will start asking for your help.') : '')
    + L.filter(id => id === next || (QUESTS[id].kind === 'side' && !start.includes(id))).map(id => row('🔒', QUESTS[id].name, `Opens when you finish the chapter <b>${QUESTS[QUESTS[id].req.find(q => !QS(q).done)].name}</b>.`)).join(''); };
export function openLog() {
  const act = active(), av = available(), done = Object.keys(G.quests).filter(id => G.quests[id].done);
  const row = (id, kind) => { const q = QUESTS[id], s = kind === 'active' && stepOf(id);
    return `<div class="quest ${G.track === id || (kind === 'active' && tracked() === id) ? 'track' : ''}" data-id="${id}"><div class="qt">${q.kind === 'main' ? '📜' : '✦'} ${q.name}${kind === 'done' ? ' ✓' : ''}</div>
      <div class="qs">${kind === 'active' ? rich(s ? s.text : '') + `<div class="ptlrow">${stopsOf(id).map((d, k) => ptlButton(d, k, id)).join('')}</div>` : kind === 'avail' ? `Talk to <b>${NPCS[q.giver].short}</b> ${QUESTS[id].kind === 'main' ? '(the story continues!)' : ''}<div class="ptlrow">${ptlButton(person(q.giver), 'giver', id)}</div>` : rich(q.blurb)}</div></div>`; };
  const b = openPanel(`<h2>Quests</h2><div class="sub">Tap a quest to follow it with the compass, or tap 🌀 to open a portal straight there.</div>
    ${HOOK.log ? HOOK.log() : ''}<h3>Doing now</h3>${act.length ? act.map(id => row(id, 'active')).join('') : '<p class="sub">Nothing right now.</p>'}
    ${av.length ? `<h3>People who need you</h3>${av.map(id => row(id, 'avail')).join('')}` : ''}
    ${lockedRows() ? `<h3>Coming later</h3>${lockedRows()}` : ''}
    ${done.length ? `<h3>Finished (${done.length})</h3>${done.map(id => row(id, 'done')).join('')}` : ''}`);
  b.querySelectorAll('.ptlgo').forEach(e => e.onclick = ev => { ev.stopPropagation(); const id = e.dataset.q, d = e.dataset.k === 'giver' ? person(QUESTS[id].giver) : stopsOf(id)[+e.dataset.k]; if (act.includes(id)) { G.track = id; save(); refresh(); } closePanel(); PT.openPortalTo(d); });
  b.querySelectorAll('.quest').forEach(e => e.onclick = () => { const id = e.dataset.id; if (act.includes(id)) { G.track = id; save(); refresh(); closePanel(); toast(`Following: <b>${QUESTS[id].name}</b>`); } else if (av.includes(id)) { G.trackNpc = QUESTS[id].giver; closePanel(); toast(`Find <b>${NPCS[QUESTS[id].giver].short}</b>: look for the gold !`); } });
}

// ---------------------------------------------------------------- scripted moments
function litIsland(id) { const I = ISLAND(id); if (!I || !E) return; const g = new THREE.Group(); g.position.set(I.x, I.y, I.z);
  const fire = pickup('🔥', '#ffb040', 2.2); fire.position.y = 3; g.add(fire); const l = new Lamp('#ffb050', 30, 60, 1.4); l.position.y = 4; g.add(l);
  const col = beacon('#ffc860', 60); g.add(col); E.scene.add(g); }
const SCRIPTS = {
  learnShield: async () => { learn('shield'); banner('Bulwark', 'You learned a shield spell!', '#8ad8ff'); },
  loanGriff: async () => { G.flags.loan = 'm_hippogriff'; G.equip.mount = 'm_hippogriff'; P.setMount('m_hippogriff'); SFX.flap(); banner('Biscuit', 'Hold Space (or ▲) to fly. C or ▼ to land.', '#ffd977', 4200); save(); },
  returnGriff: async () => { if (G.flags.loan) { if (P.mountId === G.flags.loan) P.dismount(); delete G.flags.loan; save(); toast('Biscuit trots back into the Aerie, very pleased with himself.'); } },
  lightIsle: async qid => { const s = stepOf(qid); G.flags.lit = G.flags.lit || {}; G.flags.lit[s.island] = 1; litIsland(s.island); SFX.boom(); const I = ISLAND(s.island); burst(new THREE.Vector3(I.x, I.y + 4, I.z), ['#ffd977', '#ff9a40', '#ffffff'], 200, 12, 2, 0.8, 1); flash(new THREE.Vector3(I.x, I.y + 4, I.z), '#ffb040', 80, 1.5); banner(ISLAND(s.island).name, `Beacon ${Object.keys(G.flags.lit).length} of 4 is lit!`, '#ffb040'); },
  seeTown: async () => { await wait(800); document.body.classList.add('cine'); P.locked = true; const p0 = new THREE.Vector3(60, 160, 140);
    P.lookAt = { pos: p0, target: new THREE.Vector3(0, 0, -20) }; banner('Spell Town', 'all four beacons burning', '#ffd977', 4000); await wait(4200);
    P.lookAt = { pos: new THREE.Vector3(-180, 60, 120), target: new THREE.Vector3(-250, 0, 70) }; toast('A strange silver light glows in the *Hush Hollow*...', 4000); await wait(4200);
    P.lookAt = { pos: new THREE.Vector3(30, 70, -150), target: new THREE.Vector3(0, 30, -228) }; toast('...and someone at the *Observatory* is waving a lantern.', 4000); await wait(4000);
    P.lookAt = null; P.locked = false; document.body.classList.remove('cine'); },
  wraithMessage: async () => { await wait(500); SFX.bell(); banner('Midnight. The Lantern Clock.', 'a silver whisper, signed M.Q.', '#c8a8ff', 4500); await wait(4600); },
  morwennaAppears: async () => { moveNPC('morwenna', 8, -9, -2.2, false); showNPC('morwenna', true); NPCS.morwenna.keep = true; await ensureNPC('morwenna'); music.cue('unspeller');
    const at = new THREE.Vector3(8, 1.5, -9); burst(at, ['#c08aff', '#ffffff'], 220, 8, 1.8, 0.6, 0); flash(at, '#c08aff', 60, 1); SFX.boom(); await wait(1200); },
  faceOff: async () => {},
  giveRod: async () => { if (!G.inv.t_rod) give('t_rod'); },
  finale: async () => {
    await fade(true); P.place(0, 16, Math.PI); NPCS.morwenna.title = 'Keeper of Words'; moveNPC('morwenna', 4, -6, 0.5, false); await fade(false);
    document.body.classList.add('cine'); P.locked = true; P.lookAt = { pos: new THREE.Vector3(0, 9, 34), target: new THREE.Vector3(0, 18, -10) }; music.cue('theme');
    banner('Spell Town is saved!', 'Morwenna Quell is written back into the Great Register', '#ffd977', 5000);
    for (let i = 0; i < 26; i++) { setTimeout(() => { rocket(new THREE.Vector3((Math.random() - 0.5) * 30, 1, -10 + (Math.random() - 0.5) * 20), 30 + Math.random() * 25, i); SFX.boom(); }, i * 320); }
    await wait(9000); P.lookAt = null; P.locked = false; document.body.classList.remove('cine');
    moveNPC('morwenna', -20, -20, 0.8, true); NPCS.morwenna.keep = false; G.flags.hero = true; save(); },
};
export { workShift };
