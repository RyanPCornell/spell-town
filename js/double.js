// Double pay: every so often the town crier rings the bell and one workplace pays two Lumens a word for 10 to 15 minutes.
// Only time spent playing counts (not while the game is closed or in another tab), and a shift begun in time is paid double to the end.
import { G, save } from './save.js';
import { $, el, rich, toast } from './ui.js';
import { SFX } from './audio.js';
import { S as SPELL } from './spell.js';
import { T as TALK } from './talk.js';
import { D } from './duel.js';
import { JOBS } from './jobs.js';
import * as PT from './portal.js';

const FIRST = [180, 300], GAP = [720, 1200], LAST = [600, 900];   // seconds: until the first one, between them, how long one lasts
const between = ([a, b]) => Math.round(a + Math.random() * (b - a));

const NEWS = {
  bakery: 'A grand {banquet} order has just come in, and Marigold needs a cake-writer right away!',
  post: 'The owls have brought in a mountain of mail, and every {packet} needs an address!',
  gazette: 'Extra, extra! A special edition of the Gazette goes to print tonight, and Nell is short of typesetters!',
  florist: 'Every bud at Larkspur Blooms is ready to open at once, and there are not enough voices to name them!',
  guild: 'A gusty wind has blown out half the lanterns in town. The Guild needs every lamplighter it can get!',
  library: 'The books have wandered off in the night! The Library needs quick shelvers to call them home!',
  potions: 'Hester has brewed a hundred bottles and forgotten to label a single one!',
  toys: 'A whole crate of toys is waiting to be wound, and Mr. Tock has run out of hands!',
  stables: 'New horse blankets have arrived at Barnaby Stables, and every horse wants a name on one!',
  observatory: 'The sky is wonderfully clear and full of brand-new stars. Orrin needs help naming them!',
};

let W = null, P = null, chip = null, card = null, cardTm = 0;
const st = () => (G.flags.dbl = G.flags.dbl || { id: null, left: 0, next: between(FIRST), last: null });
export const doubleId = () => { const d = G.flags.dbl; return d && d.id && d.left > 0 ? d.id : null; };
export const payRate = id => doubleId() === id ? 2 : 1;
export const minutesLeft = () => Math.max(1, Math.ceil(((G.flags.dbl || {}).left || 0) / 60));

const quiet = () => !SPELL.active && !TALK.on && !D.on && !P.locked && !document.querySelector('#panel.on, #fade.on, #webCard.on') && !document.body.classList.contains('cine') && !document.hidden;

export function initDouble(w, p) {
  W = w; P = p;
  chip = el('button', '', ''); chip.id = 'dblChip'; chip.title = 'Double pay'; $('#hudTL').appendChild(chip); chip.onclick = () => { const id = doubleId(); if (id && quiet()) show(id); };
  card = el('div', '', ''); card.id = 'crier'; document.body.appendChild(card);
  draw(); let was = performance.now();
  setInterval(() => { const now = performance.now(), dt = Math.min(2, (now - was) / 1000); was = now; if (!document.hidden) tick(dt); }, 1000);
}

export function tick(dt) {
  const d = st(); if (document.body.classList.contains('rescue')) return;      // the bell waits while you are on a rescue
  if (d.id) {
    const before = d.left; d.left = Math.max(0, d.left - dt);
    if (d.left <= 0) { if (quiet()) { toast(`The bell rings: double pay at <b>${JOBS[d.id].name}</b> is over. Listen for the next announcement!`, 5000); d.last = d.id; d.id = null; d.next = between(GAP); hide(); save(); } }
    else if (before > 60 && d.left <= 60) toast(`One minute left of double pay at <b>${JOBS[d.id].name}</b>!`, 4500);
  } else if (G.quests.m1 && G.quests.m1.done) {
    d.next = Math.max(0, d.next - dt); if (d.next <= 0 && quiet()) announce();
  }
  draw();
}

export function announce(id, secs) {
  const d = st(), pick = Object.keys(JOBS).filter(k => k !== d.last && W.places[k]);
  d.id = id || pick[Math.floor(Math.random() * pick.length)]; d.left = secs || between(LAST); save();
  SFX.bell(); show(d.id); draw();
}

function show(id) {
  const J = JOBS[id], n = minutesLeft();
  card.innerHTML = `<div class="cr-h">🔔 Town Announcement 🔔</div><div class="cr-t">${J.icon} ${J.name} is paying double!</div>
    <p>${rich(NEWS[id] || '')}</p><p>Every word you spell there earns <b>2 Lumens</b> for the next <b>${n} minute${n > 1 ? 's' : ''}</b>.</p>
    <div class="row2"><button class="btn" data-go>⚑ Show me the way</button>${PT.tripWords && PT.tripWords(W.places[id]) ? '<button class="btn ptlbtn" data-ptl>🌀 Portal there</button>' : ''}<button class="btn ghost" data-x>Thanks!</button></div>`;
  card.classList.add('on'); clearTimeout(cardTm); cardTm = setTimeout(hide, 20000);
  card.querySelector('[data-x]').onclick = hide;
  const pb = card.querySelector('[data-ptl]'); if (pb) pb.onclick = () => { const p = W.places[id]; hide(); PT.openPortalTo({ x: p.x, z: p.z, name: J.name, pin: true, ground: true }); };
  card.querySelector('[data-go]').onclick = () => { const p = W.places[id]; hide(); if (!p) return; G.flags.way = { x: p.x, z: p.z }; G.flags.wayName = J.name; save(); toast(`The compass now points to <b>${J.name}</b>. In a hurry? Try a Spell Portal!`, 4500); };
}
function hide() { clearTimeout(cardTm); card.classList.remove('on'); }

function draw() {
  const id = doubleId(); document.body.classList.toggle('dbl', !!id); if (!id) return;
  if (card.classList.contains('on') && !quiet()) hide();          // never sits on top of a shop, a chat or a spelling round
  const s = Math.ceil(G.flags.dbl.left); chip.innerHTML = `<b>2×</b> ${JOBS[id].icon} ${JOBS[id].name} <i>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</i>`;
}
