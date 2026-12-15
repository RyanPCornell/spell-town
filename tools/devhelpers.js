// Test helpers for the browser console (never loaded by the game): await import('./tools/devhelpers.js')
const sleep = ms => new Promise(r => setTimeout(r, ms));
const key = (o) => dispatchEvent(new KeyboardEvent('keydown', o));
export async function boot() { await sleep(3500); const c = [...document.querySelectorAll('button')].find(b => /Continue/.test(b.textContent)); c && c.click(); await sleep(9000); document.querySelectorAll('.toast').forEach(t => t.remove()); }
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
