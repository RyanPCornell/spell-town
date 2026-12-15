// Conversations. A scene opens with T.open(npc), then lines (T.say) and choices (T.choose), then T.close().
// The camera frames the two of you over a shoulder; words in {braces} are spelling-bee words.
import * as THREE from 'three';
import { $, el, rich } from './ui.js';
import { SFX } from './audio.js';
import { G } from './save.js';
import { NPCS, npcRoot } from './npcs.js';

let P = null, W = null, cur = null, adv = null;
export function initTalk(p, w) { P = p; W = w; }
const box = $('#talk'), nameEl = $('.tk-name'), lineEl = $('.tk-line'), chEl = $('.tk-choices'), moreEl = $('.tk-more');
export const T = { on: false };

// cut rich html down to n visible characters (keeps tags balanced)
function sliceHTML(html, n) { let out = '', seen = 0, open = []; for (let i = 0; i < html.length && seen < n; i++) { const c = html[i];
    if (c === '<') { const j = html.indexOf('>', i), tag = html.slice(i, j + 1); out += tag; if (tag[1] === '/') open.pop(); else open.push(tag.match(/<(\w+)/)[1]); i = j; continue; }
    if (c === '&') { const j = html.indexOf(';', i); out += html.slice(i, j + 1); i = j; seen++; continue; } out += c; seen++; }
  return out + open.reverse().map(t => `</${t}>`).join(''); }
const visibleLen = html => html.replace(/<[^>]+>/g, '').replace(/&\w+;/g, 'x').length;

function frame(npc) {
  if (!npc) { const a = P.yaw; P.lookAt = { pos: new THREE.Vector3(P.pos.x + Math.sin(a) * 3.2 + Math.cos(a) * 1.2, P.pos.y + 1.7, P.pos.z + Math.cos(a) * 3.2 - Math.sin(a) * 1.2), target: new THREE.Vector3(P.pos.x, P.pos.y + 1.2, P.pos.z) }; return; }
  const nx = npc.x, nz = npc.z, ny = W.groundAt(nx, nz, P.pos.y + 1.5), dx = nx - P.pos.x, dz = nz - P.pos.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  P.yaw = Math.atan2(dx, dz);
  const h = npc.kid ? 1.15 : 1.5;
  // behind your shoulder, looking at their face
  P.lookAt = { pos: new THREE.Vector3(P.pos.x - ux * 2.6 + uz * 1.5, Math.max(P.pos.y, ny) + 1.6, P.pos.z - uz * 2.6 - ux * 1.5), target: new THREE.Vector3(nx - ux * 0.6, ny + h - 0.1, nz - uz * 0.6) };
}
export async function open(npcOrId) {
  const npc = typeof npcOrId === 'string' ? NPCS[npcOrId] : npcOrId; cur = npc; T.on = true; P.locked = true;
  if (npc) { npc.talking = true; G.talked[npc.id] = (G.talked[npc.id] || 0) + 1; }
  document.body.classList.add('cine'); frame(npc); box.classList.add('on');
}
export function close() { if (cur) cur.talking = false; cur = null; T.on = false; P.locked = false; P.lookAt = null; P.snapCamera && (P.cam.manual = 0); box.classList.remove('on'); document.body.classList.remove('cine'); chEl.innerHTML = ''; }

// who: an npc id, 'you', or any name. o: { mood: {happy:1}, gesture: 'wave' }
export function say(who, text, o = {}) {
  return new Promise(res => {
    const n = NPCS[who], you = who === 'you';
    nameEl.innerHTML = you ? (G.name || 'You') : n ? `${n.short}<small>${n.title || ''}</small>` : who;
    box.classList.toggle('you', you); chEl.innerHTML = ''; moreEl.style.display = '';
    const html = rich(text.replace(/\$NAME/g, G.name || 'friend')), total = visibleLen(html); let k = 0, done = false;
    const r = n && npcRoot(who); const A = r && r.userData.A;
    if (A) { A.talk = 1; A.speak = Math.min(6, total * 0.045); if (o.mood) A.mood = o.mood; if (o.gesture) { A.gesture = o.gesture; setTimeout(() => { A.gesture = null; }, 2200); } }
    if (n && cur !== n && !you && n.x !== undefined && !T.fixed) frame(n);
    const step = () => { if (done) return; k += 2; lineEl.innerHTML = sliceHTML(html, k); if (k >= total) finish(); else setTimeout(step, 18); };
    const finish = () => { done = true; lineEl.innerHTML = html; if (A) { A.speak = 0; A.talk = 0; } };
    SFX.talk(); step();
    adv = () => { if (!done) { finish(); return; } adv = null; if (A) A.mood = null; res(); };
  });
}
// a list of choices; returns the index picked
export function choose(options, prompt) {
  return new Promise(res => {
    moreEl.style.display = 'none'; if (prompt) { lineEl.innerHTML = rich(prompt); nameEl.innerHTML = G.name || 'You'; box.classList.add('you'); }
    chEl.innerHTML = ''; options.forEach((o, i) => { const b = el('button', '', rich(o)); b.onclick = e => { e.stopPropagation(); chEl.innerHTML = ''; adv = null; SFX.key(); res(i); }; chEl.appendChild(b); });
    adv = null;
  });
}
// one-off: talk to someone with a list of lines (strings say by them; [who, text] for others)
export async function chat(id, lines, opts = {}) {
  await open(id);
  for (const l of lines) { if (typeof l === 'string') await say(id, l); else if (Array.isArray(l)) await say(l[0], l[1], l[2]); }
  if (!opts.keep) close();
}
box.addEventListener('pointerdown', e => { if (e.target.closest('.tk-choices')) return; adv && adv(); });
addEventListener('keydown', e => { if (!T.on) return; if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); adv && adv(); }
  if (/^Digit[1-9]$/.test(e.code)) { const b = chEl.children[+e.code.slice(5) - 1]; b && b.click(); } }, true);
