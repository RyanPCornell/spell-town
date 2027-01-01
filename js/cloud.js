// Online saves. Every speller gets a save code (three small words and a number). The game copies itself online under that code
// while you play, so a lost browser, a new computer or the iPad can all pick it up again. This device's own copy is still written
// first, every time, so the game never waits for the internet and never needs it.
import { G, save, adopt, onWrite, pastSaves, looksRight } from './save.js';
import { initWords } from './words.js';
import { el } from './ui.js';
import { behind, renew } from './update.js';

const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// test games on this computer never touch the real saves: they only sync when a stand-in server is named (see tools/mockcloud.mjs)
const BASE = LOCAL ? localStorage.getItem('spelltown-cloudbase') : 'https://firestore.googleapis.com/v1/projects/connections-47aac/databases/(default)/documents/spelltown/';
const KEY = 'AIzaSyCTlSQVfBGMZBP5Tj3cNg6npEumKNo_-VQ';
const META = 'spelltown-sync', EVERY = 15000;
const rd = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const M = Object.assign({ device: '', code: '', ut: '', n: -1 }, rd(META) || {});   // ut: the online copy we last knew; n: the last of our own saves that got there
const keepMeta = () => { try { localStorage.setItem(META, JSON.stringify(M)); } catch (e) {} };
const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
if (!M.device) { M.device = Date.now().toString(36) + rnd(1e9).toString(36); keepMeta(); }

export const C = { state: BASE ? 'new' : 'none', at: 0 };   // new, ok, off (cannot reach it), ask (played somewhere else), none

const ONE = 'amber bold brave bright calm clever cosy crisp dusky early fancy gentle giant glad golden happy hazel honest icy jolly kind lemon light lucky merry mighty minty misty noble olive paper plum polite proud purple quick quiet rapid rosy royal ruby rusty sandy scarlet shiny silent silver sleepy small smart snowy soft spicy starry stormy sunny swift tall tidy tiny velvet warm wild winter'.split(' ');
const TWO = 'acorn apple attic basket bell berry book bridge button cabin cake candle castle cherry clock cloud clover coral daisy feather fern field forest garden harbor hat honey island ivy jam kettle kite lake lamp lantern leaf maple meadow moon mountain orchard pebble pepper pine pocket pond pumpkin rain river rocket sail shell snow spoon star stone summer teapot thunder toast tower village violin willow window'.split(' ');
const THREE = 'badger bear beaver bee bunny camel cat crab crane cricket crow deer dog dolphin donkey dove dragon duck eagle falcon finch fox frog goat goose hare hawk hedgehog heron horse jay kitten koala ladybug lamb lion lizard llama mole monkey moose moth mouse newt otter owl panda parrot pelican penguin pony puffin puppy rabbit raven robin seal sheep snail sparrow squirrel swan tiger turtle whale'.split(' ');
export const newCode = () => [ONE, TWO, THREE].map(a => a[rnd(a.length)]).join('-') + '-' + (10 + rnd(90));
export const tidyCode = s => { const m = String(s).toLowerCase().match(/[a-z]+|\d+/g) || []; return m.join('-'); };
const isCode = c => /^[a-z]+-[a-z]+-[a-z]+-\d\d$/.test(c);

// ---------------------------------------------------------------- talking to the online copy
const url = (code, q = '') => `${BASE}${code}?key=${KEY}${q}`;
const timed = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
async function pull(code, ms = 6000) {   // null: nothing under that code. Throws when it cannot be reached.
  const r = await fetch(url(code), { cache: 'no-store', signal: timed(ms) });
  if (r.status === 404) return null; if (!r.ok) throw new Error('online saves ' + r.status);
  const d = await r.json(), f = d.fields; const g = JSON.parse(f.data.stringValue);
  return { g, n: +f.n.integerValue, device: f.device.stringValue, saved: +f.saved.integerValue, ut: d.updateTime };
}
const mine = c => c.device === M.device && c.n <= (G.n || 0);
const dirty = () => (G.n || 0) !== M.n || M.code !== G.code;
const holdsOurs = c => !dirty() || ((c.g.seen || {})[M.device] || -1) >= (G.n || 0);   // seen: the last save from each device that this game grew out of

let busy = null, tm = 0;
async function send(last) {
  if (!BASE || !G.look || C.state === 'ask' || !G.code) return;
  if (M.code !== G.code) { M.code = G.code; M.ut = ''; M.n = -1; }
  if (!dirty()) return;
  const n = G.n || 0, code = G.code; G.seen = Object.assign({}, G.seen, { [M.device]: n });
  const body = JSON.stringify({ fields: { data: { stringValue: JSON.stringify(G) }, n: { integerValue: String(n) }, device: { stringValue: M.device }, saved: { integerValue: String(Date.now()) } } });
  const only = M.ut ? '&currentDocument.updateTime=' + encodeURIComponent(M.ut) : '&currentDocument.exists=false';   // never write over a copy we have not seen
  const r = await fetch(url(code, only), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body, keepalive: !!last && body.length < 60000, signal: last ? undefined : timed(12000) });
  if (G.code !== code) return;
  if (r.ok) { M.ut = (await r.json()).updateTime; M.n = n; keepMeta(); C.state = 'ok'; C.at = Date.now(); return; }
  const why = r.status === 409 || r.status === 412 || (r.status === 400 && /PRECONDITION/.test(await r.text())) || r.status === 404;
  if (!why) throw new Error('online saves ' + r.status);
  const c = await pull(code);
  if (!c) { M.ut = ''; M.n = -1; return send(); }
  if (mine(c)) { M.ut = c.ut; M.n = c.n; keepMeta(); return send(); }   // our own last save on the way out: we just never heard back
  await elsewhere(c);
}
export function push() {   // one at a time; failures try again in a minute
  clearTimeout(tm); tm = 0; if (busy) return busy;
  busy = send().catch(() => { C.state = C.state === 'ask' ? 'ask' : 'off'; if (!tm) tm = setTimeout(push, 60000); }).finally(() => { busy = null; if (C.state === 'ok' && dirty() && !tm) tm = setTimeout(push, EVERY); });
  return busy;
}
function leaving() { if (!busy) send(true).catch(() => {}); }

function take(c) { adopt(c.g); G.n = c.n; save(true, true); M.code = G.code; M.ut = c.ut; M.n = G.n; keepMeta(); initWords(); }

// the same speller was played on another device since this one last synced
let asking = false;
async function elsewhere(c, boot) {
  if (holdsOurs(c)) { take(c); if (!boot) location.reload(); return; }
  if (asking) return; asking = true; C.state = 'ask';
  const i = await card('Played somewhere else', `${esc(G.name)} has also been playing on another device. Which game do you want to keep?`, [`The other device<small>${sum(c.g)}, ${ago(c.saved)}</small>`, `This device<small>${sum(G)}</small>`]);
  asking = false; C.state = 'new';
  if (i === 0) { take(c); if (!boot) location.reload(); } else { M.ut = c.ut; M.n = -1; G.n = Math.max(G.n || 0, c.n) + 1; save(true); keepMeta(); setTimeout(push, 100); }
}
async function look(boot, ms) { if (!BASE || !G.look || !G.code || busy || asking) return; try { const c = await pull(G.code, ms); if (c && c.ut !== M.ut) { if (mine(c)) { M.code = G.code; M.ut = c.ut; M.n = c.n; keepMeta(); } else await elsewhere(c, boot); } if (C.state !== 'ask') C.state = 'ok'; } catch (e) { C.state = 'off'; } }

// before the title: is there a newer game online? (at most a few seconds, and only when this speller has a code)
export async function checkFirst() { if (G.code) await look(true, 4000); }
// once playing: give the speller a code, copy it online now and every so often
export async function startCloud() {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (!BASE) return; if (!G.code) { G.code = newCode(); save(true); }
  onWrite(() => { if (!tm && !busy) tm = setTimeout(push, C.state === 'off' ? 60000 : EVERY); });
  addEventListener('pagehide', leaving);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(true); leaving(); } else look(false, 6000); });
  addEventListener('online', push);
  await push();
}
// while playing: if the game has been updated since this page was opened, offer it at a quiet moment
export function offerUpdate() {
  let no = false, on = false; const calm = () => !document.hidden && !asking && !document.querySelector('#panel.on, #talk.on, #fade.on, #webCard.on, #bellCard.on, .cv') && !/\b(spelling|cine|rescue)\b/.test(document.body.className);
  const look = async () => { if (no || on || !calm() || !await behind(5000, 1200000) || !calm()) return; on = true;
    const i = await card('Spell Town has something new', 'There is a newer version of the town. It only takes a moment to open, and everything you have done is saved.', ['Open it now', 'Later']); on = false; if (i) { no = true; return; }
    save(true); await Promise.race([push(), new Promise(r => setTimeout(r, 5000))]); renew(); };
  setInterval(look, 60000); document.addEventListener('visibilitychange', () => setTimeout(look, 1500));
}
// the first time a speller has a working code, show it once so somebody can write it down
export async function showCodeOnce() { await busy; if (C.state !== 'ok' || G.flags.codeShown) return;
  await card('Your save code', `Write this down and keep it safe. If this computer ever forgets ${esc(G.name)}, or you want to play on another one, choose <b>Find my speller</b> on the first screen and type it in.<div class="cv-code">${G.code}</div>`, ['I wrote it down']); G.flags.codeShown = 1; save(true); }

// ---------------------------------------------------------------- cards (they sit above everything: the title, panels, the town)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sum = g => `${(g.stats && g.stats.right) || 0} words right, ${g.coins || 0} Lumens`;
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 2880 ? `${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? '' : 's'} ago` : `${Math.round(m / 1440)} days ago`; };
function sheet(html) { const w = el('div', 'cv', `<div class="cv-in">${html}</div>`); document.body.appendChild(w); for (const t of ['keydown', 'keyup', 'pointerdown', 'wheel']) w.addEventListener(t, e => e.stopPropagation());
  const hold = e => { if (!w.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }; addEventListener('keydown', hold, true); w.shut = () => { removeEventListener('keydown', hold, true); w.remove(); }; return w; }
function card(title, text, buttons) { return new Promise(res => { const w = sheet(`<h2>${title}</h2><div class="cv-t">${text}</div><div class="cv-b">${buttons.map((b, i) => `<button class="btn ${i ? 'ghost' : ''}" data-i="${i}">${b}</button>`).join('')}</div>`);
  w.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { w.shut(); res(+b.dataset.i); }); }); }

// the first screen: bring a speller back by code, from a saved file, or one this device still remembers
export function findSpeller() {
  return new Promise(res => {
    const past = pastSaves();
    const w = sheet(`<h2>Find my speller</h2>${BASE ? `<div class="cv-t">Type the save code. It looks like <b>sunny-kettle-otter-42</b>.</div><div class="cv-row"><input id="cvCode" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="save code"><button class="btn" id="cvGo">Find</button></div>` : ''}<div class="cv-msg" id="cvMsg"></div>
      ${past.length ? `<h3>Still on this device</h3><div class="cv-b">${past.map((p, i) => `<button class="btn ghost" data-p="${i}">${esc(p.g.name)}<small>${sum(p.g)}, ${ago(p.at)}</small></button>`).join('')}</div>` : ''}
      <div class="cv-b"><button class="btn ghost" id="cvFile">Open a saved file</button><button class="btn ghost" id="cvNo">Go back</button></div><input type="file" id="cvPick" accept=".json,application/json" hidden>`);
    const msg = t => w.querySelector('#cvMsg').textContent = t, end = v => { w.shut(); res(v); };
    const use = g => { adopt(g); initWords(); save(true); end(true); };
    if (BASE) { const inp = w.querySelector('#cvCode'), go = async () => { const code = tidyCode(inp.value); if (!isCode(code)) { msg('A save code is three words and a two-digit number.'); return; } msg('Looking...');
        try { const c = await pull(code, 10000); if (!c) { msg('No speller has that code. Check the spelling of each word.'); return; } if (!looksRight(c.g)) { msg('That save could not be read.'); return; } c.g.code = code; take(c); end(true); } catch (e) { msg('Online saves cannot be reached right now. Check the internet and try again.'); } };
      w.querySelector('#cvGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => inp.focus(), 50); }
    w.querySelectorAll('[data-p]').forEach(b => b.onclick = () => use(past[+b.dataset.p].g));
    const pick = w.querySelector('#cvPick'); w.querySelector('#cvFile').onclick = () => pick.click();
    pick.onchange = async () => { const f = pick.files[0]; pick.value = ''; if (!f) return; try { const g = JSON.parse(await f.text()); if (!looksRight(g)) throw 0; use(g); } catch (e) { msg('That file is not a Spell Town save.'); } };
    w.querySelector('#cvNo').onclick = () => end(false);
  });
}
// Settings: the code, how the online copy is doing, and a file to keep
export function savePanel() {
  const on = C.state === 'ok';
  return `<h3>Saving</h3>${G.code && (on || G.flags.codeShown) ? `<div class="set"><span>Save code</span><b class="cv-code sm">${G.code}</b></div>` : ''}<p class="sub">${on ? `Saved online ${C.at ? ago(C.at) : 'and up to date'}. To play on another computer or iPad, choose <b>Find my speller</b> on its first screen and type the code.` : 'Saved on this device only right now. Online saves cannot be reached.'}</p>
    <div class="row2"><button class="btn ghost" id="stFile">Keep a copy as a file</button></div>`;
}
export function saveFile() { save(true); const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(G)], { type: 'application/json' })); a.download = `spell-town-${(G.name || 'speller').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
