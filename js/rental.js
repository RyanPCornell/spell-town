// The Borrowing House: nearly everything in town, for ten minutes of play, for a few Lumens and five words spelled right.
// Saved in G.rent: { item id: { left (seconds of play), was (what she had on before), warned } }. The clock only runs while she is
// free to enjoy the thing: it stops for spelling, talking, shopping, duels, rescues and a hidden tab.
import { G, save } from './save.js';
import { ALL_ITEMS, ITEMS, plain } from './items.js';
import { RENT, TYPE_TAB, EQUIP_SLOT, mine, rented, equip, redress, addHot, dropHot, consumable, isOn } from './shop.js';
import { $, el, rich, toast, banner, ask, openPanel, closePanel, panelOpen, addCoins } from './ui.js';
import { SFX } from './audio.js';
import { spellRound, S as SPELL } from './spell.js';
import { NPCS } from './npcs.js';
import { IN as ROOM } from './interior.js';
import { GAMES } from './games.js';
import * as T from './talk.js';
import { D } from './duel.js';
import { burst } from './fx.js';

const TIME = 600, LONGEST = 1800, MOST = 3, WORDS = 5;
export const rentPrice = it => Math.max(2, Math.min(10, Math.round(2 + it.price / 90)));
const canRent = it => !it.hidden && it.price > 0 && !consumable(it) && (it.type === 'mount' || it.type === 'pet' || it.type === 'wear' || it.type === 'wand' || (it.type === 'toy' && it.price >= 14));
export const RENTABLE = ALL_ITEMS.filter(canRent).sort((a, b) => b.price - a.price);
const TABS = [['Rides', 'Rides'], ['Pets', 'Creatures'], ['Clothes', 'Things to Wear'], ['Toys & Games', 'Toys & Games'], ['Wands & Spells', 'Wands']];
const R = () => (G.rent = G.rent || {}), ids = () => Object.keys(R()).filter(id => ITEMS[id]);
const clock = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;

let P, box, toRide = null, steps = 0;      // toRide: waiting outside; she mounts once she is clear of the doorway
export function initRental(p) {
  P = p; RENT.open = openRent; RENT.bought = id => { delete R()[id]; draw(); }; RENT.left = id => clock(R()[id].left);
  box = el('div', ''); box.id = 'rentBox'; $('#hudTL').appendChild(box); box.onclick = () => { if (ids().length && !busy()) openMine(); };
  let was = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(2, (n - was) / 1000); was = n; tick(dt); }, 1000); draw();
}
const busy = () => SPELL.active || T.T.on || D.on || P.locked || panelOpen() || document.hidden || document.body.classList.contains('cine') || document.body.classList.contains('rescue');

export function tick(dt) {
  if (busy()) return;
  const pl = NPCS.tabitha.home; if (toRide && !ROOM.room && (Math.hypot(P.pos.x - pl[0], P.pos.z - pl[1]) > 6 || ++steps > 8)) { steps = 0; const id = toRide; toRide = null; if (R()[id] && !P.mount) equip(id); }
  if (ROOM.room && ROOM.room.id === 'rental') return;                // still choosing: no hurry
  for (const id of ids()) { const r = R()[id], it = ITEMS[id]; r.left = Math.max(0, r.left - dt);
    if (r.left <= 60 && r.left > 0 && !r.warned) { r.warned = 1; toast(`${it.icon} One more minute with the <b>${it.name}</b>! Tap the clock for more time.`, 5000); SFX.bell(); }
    if (r.left <= 0) { if (GAMES.race_t) continue;
      if (P.flying && P.mountId === id) { if (!r.late) { r.late = 1; toast(`${it.icon} Time is up! Land whenever you are ready, and the <b>${it.name}</b> will head home.`, 6000); } continue; }      // never in mid-air
      back(id); } }
  draw();
}
function draw() { const t = ids().map(id => `<div class="${R()[id].left <= 60 ? 'low' : ''}">${ITEMS[id].icon} ${R()[id].left > 0 ? clock(R()[id].left) : 'Time to land!'}</div>`).join(''); if (box.dataset.t !== t) { box.dataset.t = t; box.innerHTML = t; } }

// it goes home by itself, and whatever she had on before comes back
export function back(id, early) {
  const r = R()[id], it = ITEMS[id]; if (!r) return; const slot = EQUIP_SLOT(it), on = slot && G.equip[slot] === id; delete R()[id]; if (toRide === id) toRide = null;
  if (slot === 'mount') { if (P.mountId === id && P.mount) P.dismount(); if (on) G.equip.mount = null; }
  else if (on) { const w = r.was && (mine(r.was) || rented(r.was)) ? r.was : null; G.equip[slot] = w || (slot === 'wand' ? 'w_twig' : null); if (slot === 'pet') P.setPet(G.equip.pet); else redress(); }
  if (!mine(id)) dropHot(id);
  burst(P.pos.clone().setY(P.pos.y + 1), ['#ffe2a0', '#8fdcff', '#ffffff'], 50, 3, 1, 0.25, 1); SFX.pop();
  toast(`${it.icon} The <b>${it.name}</b> ${it.type === 'mount' || it.type === 'pet' ? 'waves goodbye and heads' : 'pops'} back to the Borrowing House. ${early ? 'Thank you for returning it!' : 'Come and rent again any time!'}`, 4600); save(); draw();
}

// ---------------------------------------------------------------- the shop
const row = it => { const own = mine(it.id), out = rented(it.id), p = rentPrice(it);
  return `<div class="item ${own || out ? 'owned' : ''} ${isOn(it.id) ? 'on' : ''} ${!own && !out && G.coins < p ? 'cant' : ''}" data-id="${it.id}"><div class="ic">${it.icon}</div><div class="nm">${rich(it.name)}</div><div class="ds">${rich(it.desc)}</div><div class="pr">${own ? '<span class="tag">You own this</span>' : out ? `<span class="tag">Rented · ${clock(R()[it.id].left)}</span>` : `<span class="lumen"></span>${p}`}</div></div>`; };
let tab = 'Rides';
export function openRent() {
  const draw2 = () => { const n = ids().length, k = NPCS.tabitha;
    const body = openPanel(`<div class="keeper"><div class="kn">${k.short}</div><div>${'Why buy when you can borrow? Take it out, have a marvelous time, and it comes home all by itself.'}</div></div><h2>The Borrowing House</h2>
      <div class="sub">You have <span class="lumen"></span><b>${G.coins}</b> Lumens. Everything here is yours for <b>10 minutes</b> of play: a few Lumens, and <b>five words</b> spelled right. ${n ? `You have <b>${n} of ${MOST}</b> things out.` : `Up to ${MOST} things at once.`}</div>
      <div class="tabs">${TABS.map(([t, nm]) => `<button class="${t === tab ? 'on' : ''}" data-t="${t}">${nm}</button>`).join('')}</div>
      <div class="grid">${RENTABLE.filter(it => TYPE_TAB[it.type] === tab).map(row).join('')}</div>`);
    body.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw2(); });
    body.querySelectorAll('.item').forEach(c => c.onclick = () => pick(c.dataset.id)); };
  draw2();
}
async function pick(id) {
  const it = ITEMS[id], p = rentPrice(it);
  if (mine(id)) { toast(`${it.icon} You already own that one. It is in your bag!`); return; }
  if (rented(id)) { openMine(); return; }
  if (ids().length >= MOST) { SFX.wrong(); toast(`You have ${MOST} things out already. Return one first!`); openMine(); return; }
  if (G.coins < p) { SFX.wrong(); toast(`You need <b>${p - G.coins}</b> more Lumens. Spell words at any workplace to earn them!`); return; }
  const c = await ask(`${it.icon} Rent the ${plain(it.name)}?`, `*${p} Lumens* and *five words* for *10 minutes*. The clock stops whenever you are spelling, talking or in a shop.`, ['Rent it', 'Not now']);
  if (c !== 0) { openRent(); return; }
  if (!await words(it, 'Rent')) { openRent(); return; }
  const slot = EQUIP_SLOT(it); R()[id] = { left: TIME, was: slot ? G.equip[slot] : null }; pay(p); addHot(id); G.stats.rented = (G.stats.rented || 0) + 1;
  if (slot === 'mount') { if (ROOM.room) toRide = id; else equip(id); } else if (slot && !isOn(id)) equip(id);
  SFX.buy(); banner(plain(it.name), 'Yours for ten minutes', '#8fdcff', 3000);
  toast(slot === 'mount' && ROOM.room ? `${it.icon} It is waiting for you outside! Step out of the door to ride.` : it.type === 'toy' ? `${it.icon} It is in your quick slots and your bag. Have fun!` : `${it.icon} Have fun!`, 4600); save(); draw();
}
const pay = p => addCoins(-p);
async function words(it, what) {
  closePanel(); const r = await spellRound({ need: WORDS, title: `${it.icon} ${what} the ${plain(it.name)}`, scene: `Spell *five words* right and it is yours for ten minutes.` });
  if (r.quit) { toast('No harm done. Nothing was charged.'); return false; } return true;
}

// ---------------------------------------------------------------- what she has out now: more time, or give it back
export function openMine() {
  const L = ids(); if (!L.length) { closePanel(); return; }
  const body = openPanel(`<h2>Your Rentals</h2><div class="sub">Each one goes back to the Borrowing House by itself when its time is up.</div>${L.map(id => { const it = ITEMS[id], r = R()[id], p = rentPrice(it), full = r.left + TIME > LONGEST;
    return `<div class="set rt"><span>${it.icon} <b>${rich(it.name)}</b><br><small class="sub">${r.left > 0 ? clock(r.left) + ' left' : 'Time is up'}</small></span><span class="rt-b"><button class="btn" data-more="${id}" ${full ? 'disabled' : ''}>${full ? 'Plenty of time' : `10 more minutes · ${p} Lumens`}</button><button class="btn ghost" data-back="${id}">Return it</button></span></div>`; }).join('')}
    <p class="sub">More time costs the same as before: the Lumens and five more words.</p>`);
  body.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { const id = b.dataset.back; if (P.flying && P.mountId === id) { toast('Land first, then you can return it.'); return; } back(id, true); openMine(); });
  body.querySelectorAll('[data-more]').forEach(b => b.onclick = async () => { const id = b.dataset.more, it = ITEMS[id], p = rentPrice(it);
    if (P.flying) { toast('Land first! It is hard to spell in the clouds.'); return; }
    if (G.coins < p) { SFX.wrong(); toast(`You need <b>${p - G.coins}</b> more Lumens.`); return; }
    if (!await words(it, 'Keep') || !R()[id]) return; const r = R()[id]; r.left += TIME; delete r.warned; delete r.late; pay(p); SFX.buy(); toast(`${it.icon} Ten more minutes with the <b>${it.name}</b>!`); save(); draw(); });
}
