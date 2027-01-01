// Test helpers for the browser console (never loaded by the game): await import('./tools/devhelpers.js')
const sleep = ms => new Promise(r => setTimeout(r, ms));
const key = (o) => dispatchEvent(new KeyboardEvent('keydown', o));
export async function boot() { const e = performance.now() + 32000; let c; while (performance.now() < e && !(c = [...document.querySelectorAll('button')].find(b => /Continue/.test(b.textContent) && b.offsetParent))) await sleep(200); if (!c) return 'no Continue button'; await sleep(600); c.click(); while (performance.now() < e + 8000 && !(window.__started && window.__SV)) await sleep(200); await sleep(1500); document.querySelectorAll('.toast').forEach(t => t.remove()); return window.__started ? 'ready' : 'still loading'; }
export async function typeWord(wrong) { const w = document.querySelector('.sp-word').textContent; const t = wrong ? w.slice(0, -1) + 'q' : w; for (const ch of t) { key({ key: ch }); await sleep(25); } key({ key: 'Enter' });
  if (wrong) { await sleep(900); for (const ch of w) { key({ key: ch }); await sleep(20); } key({ key: 'Enter' }); } return w; }
export async function out() { const I = await import('../js/interior.js'); if (!I.IN.room) return; if (document.body.classList.contains('spelling')) { key({ key: 'Escape' }); await sleep(1200); } I.leaveRoom(); await sleep(400); }
export async function enter(id) { await out(); const I = await import('../js/interior.js'); const d = __W.doors.find(d => d.id === id); __P.place(d.x + Math.sin(d.ry) * 1.2, d.z + Math.cos(d.ry) * 1.2, d.ry + Math.PI); await sleep(900); key({ code: 'KeyE' }); await sleep(2200); return I.IN.room; }
export async function shift(id, n = '10') { const R = await enter(id); if (!R) return 'no room'; __P.place(R.station.x, -340 + R.station.z, -Math.PI / 2); await sleep(700); key({ code: 'KeyE' }); await sleep(900);
  const btn = [...document.querySelectorAll('button[data-n]')].find(b => b.dataset.n === n); btn && btn.click(); await sleep(1500); return 'ok'; }
export async function words(n, gap = 1500) { for (let i = 0; i < n; i++) { await typeWord(); await sleep(gap); } }
// keep the test tab silent: music, effects and the spoken word
export async function mute() {
  const pp = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return pp.call(this); };
  document.querySelectorAll('audio,video').forEach(a => { a.muted = true; });
  if (window.speechSynthesis) speechSynthesis.speak = () => {};
  const cn = AudioNode.prototype.connect; AudioNode.prototype.connect = function (t, ...r) { if (t instanceof AudioDestinationNode) return t; return cn.call(this, t, ...r); };
  setInterval(() => { import('../js/audio.js').then(A => { try { A.music.setOn(false); } catch (e) {} }); }, 2000);
  const A = await import('../js/audio.js'); try { const c = A.ac(); c.suspend(); c.resume = () => Promise.resolve(); } catch (e) {}
}
mute();
// walk in through a shop door and wait until the room is really there
export async function room(id) { const I = await import('../js/interior.js'); await out(); const d = __W.doors.find(d => d.id === id);
  for (let k = 0; k < 4 && !(I.IN.room && I.IN.room.id === id); k++) { __P.place(d.x + Math.sin(d.ry) * 1.2, d.z + Math.cos(d.ry) * 1.2, d.ry + Math.PI); await sleep(1500); key({ code: 'KeyE' }); await sleep(150); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' })); for (let i = 0; i < 16 && !(I.IN.room && I.IN.room.id === id); i++) await sleep(250); }
  await sleep(2800); document.querySelectorAll('.toast').forEach(t => t.remove()); return I.IN.room && I.IN.room.id; }
// press through a conversation until it closes or asks something; returns what was said
export async function talkOn(pick = 0, max = 60) { const said = []; let last = ''; for (let i = 0; i < max * 3; i++) { const b = document.querySelector('#talk'); if (!b.classList.contains('on')) break; const ch = document.querySelector('.tk-choices button');
  if (ch) { const all = document.querySelectorAll('.tk-choices button'); said.push('PICK ' + all[pick].textContent); all[pick].click(); await sleep(300); continue; }
  b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await sleep(60); const x = document.querySelector('.tk-name').textContent + ': ' + document.querySelector('.tk-line').textContent; if (x !== last) { last = x; said.push(x); } await sleep(120); } return said; }
// the Lantern Watch, for tests: start as a member with k already saved, and answer the horn
export async function rescueGo(k = 0) { const R = await import(performance.getEntriesByType('resource').map(r => r.name).find(n => /js\/rescue\.js/.test(n))); window.R = R; const PT = await import(performance.getEntriesByType('resource').map(r => r.name).find(n => /js\/portal\.js/.test(n))); window.PT = PT;
  Object.assign(__SV.G.flags.web, { st: 'yes', call: 1, have: 0, saved: R.CALLS.slice(0, k).map(c => c.id) }); await R.answer(); await sleep(200); const g = PT._portal().g.position; __P.pos.x = g.x; __P.pos.z = g.z; await sleep(1900); return R._scene() && R._scene().phase; }
export async function rescueLook(k) { const p = await rescueGo(k); while (!document.querySelector('#talk.on')) await sleep(50); await sleep(1300); return p; }
export async function rescueQuit() { await talkOn(); await sleep(2300); [...document.querySelectorAll('.sp-btn')].find(b => b.dataset.a === 'quit').click(); await sleep(900); [...document.querySelectorAll('#panel button')].find(b => /Go back/.test(b.textContent)).click(); await sleep(2600); return !R._scene(); }
// the dragon story: bellsGo(k) goes to the k-th dragon, bellsQuit() goes home early
export async function bellsGo(k = 0, have = 0) { const U = n => performance.getEntriesByType('resource').map(r => r.name).find(x => x.includes('/js/' + n + '.js')); const B = window.BL = await import(U('bells')), PT = window.PT = await import(U('portal')); __SV.G.flags.web = { st: 'done', saved: [], have: 0, words: 100 };
  __SV.G.flags.bells = Object.assign(__SV.G.flags.bells || {}, { st: 'yes', call: 1, have, next: 999, saved: B.CALLS.slice(0, k).map(c => c.id) }); await B.answer(); await sleep(200); const g = PT._portal().g.position; __P.pos.x = g.x; __P.pos.z = g.z; await sleep(1900); return B._scene() && B._scene().phase; }
export const until = async (f, max = 20000) => { const e = performance.now() + max; while (performance.now() < e) { if (f()) return true; await sleep(50); } return false; };
export const talking = () => document.querySelector('#talk').classList.contains('on');
export async function spellAll() { await until(() => document.body.classList.contains('spelling'), 15000); let n = 0; while (document.body.classList.contains('spelling') && n < 14) { await typeWord(); n++; await sleep(950); } return n; }
// one press on the talk box; seed() = the setup every browser test needs
export async function adv() { const b = document.querySelector('#talk'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await sleep(120); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await sleep(250); }
// everything a browser test needs: an error catcher, sleep, and the game running
export async function go() { if (!window.errs) { window.errs = []; const ce = console.error; console.error = (...a) => { errs.push(a.map(x => x && x.stack || x).join(' ')); ce(...a); }; addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push('promise ' + (e.reason && e.reason.stack || e.reason))); } window.sleep = sleep; return boot(); }
export const mod = n => import(performance.getEntriesByType('resource').map(r => r.name).find(x => x.includes('/js/' + n + '.js')));
export function look(dx, dy, dz, ty = 1) { const p = __P.pos.clone(), t = __P.pos.clone(); p.x += dx; p.y += dy; p.z += dz; t.y += ty; __P.lookAt = { pos: p, target: t }; }
// press on through the talking until f() is true
export async function talkUntil(f, pick = 0, max = 35000) { const e = performance.now() + max; while (performance.now() < e) { if (f()) return true; const ch = document.querySelectorAll('.tk-choices button'); if (talking() && ch.length) { ch[Math.min(pick, ch.length - 1)].click(); await sleep(300); } else if (talking()) await adv(); else await sleep(80); } return false; }
export const spelling = () => document.body.classList.contains('spelling');
// the test window is often behind something, where browsers stop drawing: run the frames from a timer as well
export function frames(ms = 40) { if (window.__raf) return; const real = window.__raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { let done = false; const once = t => { if (!done) { done = true; f(t); } }; const id = real(once); setTimeout(() => once(performance.now()), ms); return id; }; }
// a quick look at one dragon's place: arrive, skip the talk, stop at the spelling (fresh page each time)
export async function visit(k, have = 0) { __SV.G.flags.bells = { st: 'yes', next: 999, saved: [], have: 0 }; await bellsGo(k, have); return talkUntil(spelling); }
