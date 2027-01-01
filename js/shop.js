// Shops, your bag, wearing things, eating things, riding things. Everything bought lives in G.inv (id -> count).
import { G, save } from './save.js';
import { ITEMS, SHOPS, itemsIn, plain } from './items.js';
import { dress } from './look.js';
import { SFX } from './audio.js';
import { $, el, rich, openPanel, closePanel, addCoins, toast, banner, refreshHUD } from './ui.js';
import { NPCS } from './npcs.js';

let E, P, useToy = () => {};
export function initShop(e, p, toyFn) { E = e; P = p; useToy = toyFn; G.hot = G.hot || []; drawHotbar(); }

export const RENT = {};      // filled in by rental.js: open, bought, left
export const TYPE_TAB = { food: 'Treats', treat: 'Treats', shirt: 'Clothes', pants: 'Clothes', wear: 'Clothes', toy: 'Toys & Games', pet: 'Pets', mount: 'Rides', wand: 'Wands & Spells', spell: 'Wands & Spells', decor: 'For Your Room' };
export const EQUIP_SLOT = it => it.type === 'wear' ? it.slot : it.type === 'shirt' ? 'top' : it.type === 'pants' ? 'bottom' : it.type === 'pet' ? 'pet' : it.type === 'mount' ? 'mount' : it.type === 'wand' ? 'wand' : null;
export const mine = id => (G.inv[id] || 0) > 0 || (ITEMS[id] && ITEMS[id].price === 0) || G.flags.loan === id;
export const rented = id => !!(G.rent && G.rent[id]);
export const owns = id => mine(id) || rented(id);
export const isOn = id => { const it = ITEMS[id], s = it && EQUIP_SLOT(it); return s && G.equip[s] === id; };
export const consumable = it => it.type === 'food' || it.type === 'treat' || (it.type === 'toy' && it.use === 'firework');

export function give(id, n = 1, quiet) { const it = ITEMS[id]; if (!it) return; G.inv[id] = (G.inv[id] || 0) + n; if (!quiet) toast(`${it.icon} ${it.name} added to your bag`); addHot(id); save(); }
export function dropHot(id) { G.hot = (G.hot || []).filter(x => x !== id); drawHotbar(); }
export function addHot(id) { const it = ITEMS[id]; if (!it || !(it.type === 'toy' || it.type === 'food' || it.type === 'mount')) return; if (G.hot.includes(id)) return; if (G.hot.length >= 6) G.hot.shift(); G.hot.push(id); drawHotbar(); }

// ---------------------------------------------------------------- wearing, riding, eating, playing
export function redress() { dress(P.avatar, G.equip, ITEMS, E.scene); }
export function equip(id) {
  const it = ITEMS[id], slot = EQUIP_SLOT(it); if (!slot) return;
  const off = G.equip[slot] === id && slot !== 'wand';
  if (slot === 'mount') { if (off) { P.dismount(); } else { G.equip.mount = id; P.setMount(id); if (!P.mount) G.equip.mount = null; else toast(`${it.icon} Riding: ${it.name}. ${P.mountDef.fly ? 'Hold <b>Space</b> (or ▲) to take off.' : ''}`); } save(); drawHotbar(); return; }
  if (slot === 'pet') { G.equip.pet = off ? null : id; P.setPet(G.equip.pet); if (!off) toast(`${it.icon} ${it.name} is following you!`); save(); return; }
  G.equip[slot] = off ? (slot === 'wand' ? 'w_twig' : null) : id; redress(); SFX.pop(); save();
}
export function use(id) {
  const it = ITEMS[id]; if (!it || !owns(id)) return;
  if (it.type === 'food') { G.inv[id]--; SFX.pop(); P.effect(it.fx, it.dur, plain(it.name)); toast(`${it.icon} Yum! ${rich(fxText(it.fx))}`); if (!G.inv[id]) { G.hot = G.hot.filter(x => x !== id); drawHotbar(); } save(); return; }
  if (it.type === 'toy') { useToy(it); if (consumable(it)) { G.inv[id]--; if (!G.inv[id]) { G.hot = G.hot.filter(x => x !== id); drawHotbar(); } save(); } return; }
  if (EQUIP_SLOT(it)) equip(id);
}
const FX = { cozy: 'Warm and cozy.', speed: 'You feel *fast*!', jump: 'Your legs are springy: *big jumps*!', float: 'You feel light as a feather: *slow falls*.', giant: 'You are *enormous*!', tiny: 'You are *tiny*!', glow: 'You *glow* like a lantern.', sparkle: 'Sparkles everywhere.', rainbow: 'A *rainbow* follows you.', cool: 'Snowflakes swirl around you.', hearts: 'Hearts float up around you.', fire: 'Warm embers dance around you.', swim: 'You can *swim fast*.', moonjump: '*Moon jumps!*', ghost: 'You are see-through!', healpot: 'You feel fully rested.' };
const fxText = fx => FX[fx] || '';

// ---------------------------------------------------------------- the hotbar (quick slots, keys 1-6)
export function drawHotbar() {
  const hb = $('#hotbar'); if (!hb) return; hb.innerHTML = '';
  (G.hot || []).forEach((id, i) => { const it = ITEMS[id]; if (!it) return; const b = el('button', isOn(id) ? 'on' : '', `${it.icon}<small>${i + 1}</small>`); b.title = plain(it.name); b.onclick = e => { e.stopPropagation(); use(id); drawHotbar(); }; hb.appendChild(b); });
}
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || document.body.classList.contains('spelling') || document.body.classList.contains('cine') || document.body.classList.contains('paneled')) return; const m = /^Digit([1-6])$/.exec(e.code); if (m) { const id = (G.hot || [])[+m[1] - 1]; if (id) { use(id); drawHotbar(); } } });

// ---------------------------------------------------------------- a shop
function card(it, mode) {
  const own = mode === 'shop' ? mine(it.id) : owns(it.id), on = isOn(it.id), cnt = G.inv[it.id] || 0, rich2 = rich(it.name);
  const keepable = !consumable(it) && it.type !== 'spell';
  let pr;
  const away = it.type === 'decor' && ((G.room || {}).away || []).includes(it.id);
  if (mode === 'shop') pr = keepable && own ? `<span class="tag">${it.type === 'decor' ? 'In your room' : on ? 'Wearing' : 'Owned'}</span>` : `<span class="lumen"></span>${it.price}`;
  else if (rented(it.id) && !mine(it.id)) pr = `<span class="tag">Rented · ${RENT.left(it.id)}</span>`;
  else pr = it.type === 'decor' ? `<span class="tag">${away ? 'Put away' : 'In your room'}</span>` : on ? '<span class="tag">On</span>' : cnt > 1 ? `×${cnt}` : '';
  const can = G.coins >= it.price;
  const sw = it.color && (it.type === 'shirt' || it.type === 'pants') ? `<div class="ic sw" style="background:${it.color}"></div>` : `<div class="ic">${it.icon}</div>`;
  return `<div class="item ${own && keepable ? 'owned' : ''} ${on ? 'on' : ''} ${mode === 'shop' && !can && !(own && keepable) ? 'cant' : ''}" data-id="${it.id}">${sw}<div class="nm">${rich2}</div><div class="ds">${rich(it.desc)}</div><div class="pr">${pr}</div></div>`;
}
export function openShop(shopId, onBuy) {
  if (shopId === 'rental') { RENT.open(); return; }
  const S = SHOPS[shopId], list = itemsIn(shopId), keeper = NPCS[S.keeper];
  const tabs = [...new Set(list.map(it => TYPE_TAB[it.type]))];
  let tab = tabs[0];
  const draw = () => {
    const body = openPanel(`<div class="keeper"><div class="kn">${keeper ? keeper.short : ''}</div><div>${rich(S.hello)}</div></div><h2>${S.name}</h2>
      <div class="sub">You have <span class="lumen"></span><b>${G.coins}</b> Lumens. Each word you spell earns one.</div>
      ${tabs.length > 1 ? `<div class="tabs">${tabs.map(t => `<button class="${t === tab ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>` : ''}
      <div class="grid">${list.filter(it => TYPE_TAB[it.type] === tab).map(it => card(it, 'shop')).join('')}</div>`);
    body.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
    body.querySelectorAll('.item').forEach(c => c.onclick = () => clickShop(c.dataset.id, draw, onBuy));
  };
  draw();
}
async function clickShop(id, redraw, onBuy) {
  const it = ITEMS[id], keepable = !consumable(it) && it.type !== 'spell';
  if (it.type === 'decor' && mine(id)) { toast(`${it.icon} That is already in your room at the Inkpot Inn.`); return; }
  if (keepable && mine(id)) { equip(id); redraw(); return; }
  if (it.type === 'spell' && mine(id)) { toast('You already know that spell.'); return; }
  if (G.coins < it.price) { SFX.wrong(); toast(`You need <b>${it.price - G.coins}</b> more Lumens. Spell words at any workplace to earn them!`); return; }
  addCoins(-it.price); G.inv[id] = (G.inv[id] || 0) + 1; SFX.buy(); addHot(id); if (rented(id)) RENT.bought(id);      // rented it, loved it, bought it
  G.stats.bought = (G.stats.bought || 0) + 1;
  if (it.type === 'decor') toast(`${it.icon} Bought ${it.name}! It will be waiting in your room at the Inkpot Inn.`, 5000); else if (it.price >= 400) banner(plain(it.name), 'It is yours!', '#ffd977', 3200); else toast(`${it.icon} Bought ${it.name}!`);
  if (keepable && it.type !== 'treat' && !isOn(id)) equip(id);
  onBuy && onBuy(it); save(); redraw();
}

// ---------------------------------------------------------------- your bag
export function openBag() {
  const tabs = ['Clothes', 'Rides', 'Pets', 'Treats', 'Toys & Games', 'Wands & Spells', 'For Your Room'];
  let tab = 'Clothes';
  const draw = () => {
    const have = [...Object.keys(G.rent || {}).filter(id => ITEMS[id] && !mine(id)), ...Object.keys(G.inv).filter(id => G.inv[id] > 0 && ITEMS[id])].map(id => ITEMS[id]);
    if (tab === 'Wands & Spells') { have.push(ITEMS.w_twig, ITEMS.sp_spark); }
    const shown = have.filter(it => TYPE_TAB[it.type] === tab);
    const body = openPanel(`<h2>${G.name}’s Bag</h2><div class="sub"><span class="lumen"></span><b>${G.coins}</b> Lumens · tap something to wear it, ride it, eat it or play with it.</div>
      <div class="tabs">${tabs.map(t => `<button class="${t === tab ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
      <div class="grid">${shown.length ? shown.map(it => card(it, 'bag')).join('') : `<p class="sub">Nothing here yet. The shops of Spell Town are waiting!</p>`}</div>
      ${tab === 'Clothes' ? `<div class="row2" style="margin-top:14px"><button class="btn ghost" id="bgPlain">Take everything off</button></div>` : ''}`);
    body.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
    body.querySelectorAll('.item').forEach(c => c.onclick = () => { const it = ITEMS[c.dataset.id]; if (it.type === 'toy' || it.type === 'food') { closePanel(); use(it.id); } else if (it.type === 'decor') { G.room = G.room || {}; const aw = G.room.away = G.room.away || [], i = aw.indexOf(it.id); if (i >= 0) aw.splice(i, 1); else aw.push(it.id); save(); SFX.pop(); toast(i >= 0 ? `${it.icon} ${plain(it.name)} goes back in your room.` : `${it.icon} ${plain(it.name)} is put away. Tap it again to bring it back.`); draw(); } else if (it.type === 'spell' || it.type === 'treat') toast(it.type === 'spell' ? 'Spells are cast in wand duels.' : 'Treats are for creatures. Find someone who would like one!'); else { use(it.id); draw(); } drawHotbar(); });
    const pl = body.querySelector('#bgPlain'); if (pl) pl.onclick = () => { for (const s of ['head', 'face', 'back', 'top', 'bottom', 'neck', 'aura']) G.equip[s] = null; redress(); save(); draw(); };
  };
  draw();
}
