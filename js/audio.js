// Sound: synthesized effects (no files), the spoken word, and the music (Wren Ashby's score, crossfaded).
import { ART } from './cfg.js';
import { G } from './save.js';

let AC = null, sfxBus = null;
export function ac() { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); sfxBus = AC.createGain(); sfxBus.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); sfxBus.gain.value = G.settings.sfx ? 0.9 : 0; return AC; }
function tone(f, t0, dur, type = 'sine', vol = 0.12, slide) { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, a.currentTime + t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + t0 + dur); g.gain.setValueAtTime(0, a.currentTime + t0); g.gain.linearRampToValueAtTime(vol, a.currentTime + t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, a.currentTime + t0 + dur); o.connect(g).connect(sfxBus); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05); }
function noise(t0, dur, vol, f0, f1, q = 1.2) { const a = ac(), b = a.createBuffer(1, Math.max(1, a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = q; fl.frequency.setValueAtTime(f0, a.currentTime + t0); fl.frequency.exponentialRampToValueAtTime(f1, a.currentTime + t0 + dur); const g = a.createGain(); g.gain.setValueAtTime(vol, a.currentTime + t0); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t0 + dur); s.connect(fl).connect(g).connect(sfxBus); s.start(a.currentTime + t0); }
const SC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760];
export const SFX = {
  key() { tone(1400 + Math.random() * 300, 0, 0.05, 'triangle', 0.025); },
  right(n = 1) { const f = SC[Math.min(n - 1, 9)]; tone(f, 0, 0.5, 'triangle', 0.1); tone(f * 2, 0.04, 0.4, 'sine', 0.05); tone(f * 1.5, 0.08, 0.6, 'sine', 0.04); },
  wrong() { tone(240, 0, 0.25, 'square', 0.04, 170); tone(190, 0.12, 0.3, 'square', 0.03, 130); },
  coin() { tone(1318, 0, 0.12, 'square', 0.035); tone(1760, 0.07, 0.3, 'square', 0.035); },
  buy() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.35, 'triangle', 0.07)); },
  open() { tone(392, 0, 0.3, 'triangle', 0.06); tone(587, 0.08, 0.4, 'triangle', 0.05); },
  close() { tone(587, 0, 0.2, 'triangle', 0.05); tone(392, 0.07, 0.3, 'triangle', 0.04); },
  talk() { tone(300 + Math.random() * 200, 0, 0.05, 'sine', 0.03); },
  step() { noise(0, 0.06, 0.04, 900, 300); },
  jump() { tone(300, 0, 0.18, 'sine', 0.05, 600); },
  land() { noise(0, 0.12, 0.08, 500, 120); },
  splash() { noise(0, 0.6, 0.18, 1800, 300, 0.7); },
  whoosh() { noise(0, 0.8, 0.12, 300, 2500, 0.6); },
  flap() { noise(0, 0.25, 0.1, 400, 150, 0.8); },
  cast(n = 3) { noise(0, 0.5 + n * 0.1, 0.16 + n * 0.02, 300, 6000); const ch = n >= 9 ? [523, 659, 784, 1047, 1319] : n >= 5 ? [523, 659, 784, 1047] : [523, 659, 784]; ch.forEach((f, i) => { tone(f, 0.08 + i * 0.07, 1.4 + n * 0.15, 'triangle', 0.06); tone(f / 2, 0.1, 1.8, 'sine', 0.04); }); if (n >= 6) tone(65, 0, 2.2, 'sine', 0.25, 40); },
  hit() { noise(0, 0.35, 0.25, 2000, 200); tone(110, 0, 0.35, 'sawtooth', 0.06, 60); },
  shield() { tone(880, 0, 0.6, 'sine', 0.06, 1320); tone(1320, 0.1, 0.6, 'sine', 0.04, 1760); },
  heal() { [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.09, 0.6, 'sine', 0.06)); },
  fanfare() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, i * 0.12, 0.6, 'triangle', 0.08); tone(f / 2, i * 0.12, 0.6, 'sine', 0.05); }); },
  levelup() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.8, 'triangle', 0.07)); },
  boom(big = 1) { noise(0, 1.2 * big, 0.3, 800, 60, 0.5); tone(70, 0, 1.0, 'sine', 0.3, 35); setTimeout(() => { for (let k = 0; k < 14; k++) noise(k * 0.05, 0.08, 0.05, 4000, 2000); }, 250); },
  pop() { tone(900, 0, 0.08, 'sine', 0.06, 300); },
  kazoo() { const a = ac(), o = a.createOscillator(), g = a.createGain(), o2 = a.createOscillator(), g2 = a.createGain(); o.type = 'sawtooth'; o2.frequency.value = 7; g2.gain.value = 18; o2.connect(g2).connect(o.frequency); [392, 440, 494, 392, 587].forEach((f, i) => o.frequency.setValueAtTime(f, a.currentTime + i * 0.22)); g.gain.setValueAtTime(0.05, a.currentTime); g.gain.setValueAtTime(0, a.currentTime + 1.2); o.connect(g).connect(sfxBus); o.start(); o2.start(); o.stop(a.currentTime + 1.2); o2.stop(a.currentTime + 1.2); },
  tune() { [523, 659, 784, 659, 880, 784, 659, 523, 587, 659].forEach((f, i) => tone(f, i * 0.18, 0.5, 'sine', 0.07)); },
  bell() { [0, 1.2, 2.4].forEach(t => { tone(392, t, 3, 'sine', 0.12); tone(784, t, 2, 'sine', 0.05); tone(1175, t, 1.2, 'sine', 0.03); }); },
  hoot() { tone(420, 0, 0.3, 'sine', 0.06, 380); tone(400, 0.4, 0.5, 'sine', 0.06, 360); },
  neigh() { tone(700, 0, 0.6, 'sawtooth', 0.03, 400); tone(900, 0.1, 0.4, 'sawtooth', 0.02, 500); },
  horn() { [[196, 0, 0.9], [294, 0.75, 1.5]].forEach(([f, t, d]) => { tone(f, t, d, 'sawtooth', 0.045); tone(f, t, d, 'triangle', 0.1); tone(f * 2, t, d, 'sine', 0.03); }); },
  hiss() { noise(0, 0.9, 0.16, 5200, 2600, 0.8); noise(0.12, 0.5, 0.08, 1400, 500, 2); for (let k = 0; k < 9; k++) noise(0.1 + k * 0.055, 0.03, 0.09, 2400 + (k % 3) * 500, 1200, 4); },
  skitter() { for (let k = 0; k < 16; k++) noise(k * 0.05 + (k % 3) * 0.012, 0.025, 0.07, 1500 + (k % 4) * 350, 700, 5); },
  snap(n = 0) { tone(1900 - n * 40, 0, 0.12, 'triangle', 0.07, 500); tone(2600, 0.02, 0.5, 'sine', 0.03, 3200); },
  skybell() { [0, 0.9, 1.8].forEach((t, i) => { const f = [523, 659, 784][i]; tone(f, t, 2.6, 'sine', 0.13); tone(f * 2.76, t, 1.4, 'sine', 0.045); tone(f * 5.4, t, 0.5, 'sine', 0.02); tone(f / 2, t, 2.8, 'triangle', 0.05); }); },
  clank(n = 0) { noise(0, 0.09, 0.22, 5200, 1500, 2); [1, 2.76, 5.4].forEach((k, i) => tone((340 + n * 26) * k, 0, 0.9 - i * 0.22, 'triangle', 0.09 / (i + 1))); for (let i = 0; i < 9; i++) noise(0.14 + i * 0.07 + Math.random() * 0.03, 0.04, 0.06, 4200, 2200, 6); },
  chains() { for (let i = 0; i < 18; i++) { const t = i * 0.055 + Math.random() * 0.02; noise(t, 0.045, 0.1, 3200 + (i % 4) * 700, 1800, 7); if (i % 3 === 0) tone(700 + (i % 5) * 130, t, 0.18, 'triangle', 0.02); } },
  dragon(k = 1) { noise(0, 1.7, 0.32, 420 * k, 90 * k, 0.7); noise(0.1, 1.3, 0.14, 1400 * k, 380 * k, 1.4); tone(150 * k, 0, 1.7, 'sawtooth', 0.085, 62 * k); tone(97 * k, 0.05, 1.8, 'sawtooth', 0.07, 44 * k); tone(228 * k, 0.1, 1.1, 'square', 0.018, 120 * k); },
  rumble() { noise(0, 2.6, 0.3, 160, 50, 0.8); noise(0.2, 2.2, 0.08, 700, 200, 1.5); },
  purr() { for (let i = 0; i < 22; i++) noise(i * 0.06, 0.05, 0.09, 190, 90, 1); tone(74, 0, 1.4, 'sine', 0.1, 80); [784, 988].forEach((f, i) => tone(f, 0.15 + i * 0.12, 0.7, 'sine', 0.035)); },
  roar() { noise(0, 1.2, 0.25, 200, 80, 0.6); tone(90, 0, 1.2, 'sawtooth', 0.07, 55); },
};
// a sound that cannot play must never stop the game
for (const k of Object.keys(SFX)) { const f = SFX[k]; SFX[k] = (...a) => { try { return f(...a); } catch (e) { /* no sound this time */ } }; }

// ---------------------------------------------------------------- the spoken word
let voice = null;
function pick() { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en[-_]US/.test(v.lang) && /Samantha|Ava|Allison|Google US/.test(v.name)) || vs.find(v => /^en/.test(v.lang)) || null; }
if ('speechSynthesis' in window) { pick(); speechSynthesis.onvoiceschanged = pick; }
export function say(text, rate = 0.85) { if (!('speechSynthesis' in window) || !G.settings.voice) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = rate; u.pitch = 1.05; speechSynthesis.speak(u); }

// ---------------------------------------------------------------- music (Web Audio, seamless loops)
const OWN = new Set(['bakery', 'toyshop', 'library', 'potions', 'harbor', 'inn']);   // Spell Town's own pieces, in ./music
const LEVEL = { bakery: 0.7, toyshop: 0.65, library: 0.7, potions: 0.75, harbor: 0.75, inn: 0.7,  theme: 0.9, hall: 0.85, journey: 0.8, mystery: 0.95, home: 0.85, unspeller: 0.95, farewell: 0.85, maple: 0.6, porch: 0.62, battle: 0.9, forest: 0.9, match: 0.85, memory: 0.85 };
let mctx = null, bus = null, cur = null, want = null, ducked = false; const buf = {}, loading = {};
function mEnsure() { if (!mctx) { mctx = ac(); bus = mctx.createGain(); bus.gain.value = G.settings.music ? 0.55 : 0; bus.connect(mctx.destination); } return mctx; }
// Decoded music is big (15 to 30 MB a track), so only the track that is playing stays decoded. The compressed file
// (about 1 MB) is kept, so coming back to a place only costs a quick decode.
const raw = {};
function mLoad(n) { if (buf[n]) return Promise.resolve(buf[n]);
  if (!loading[n]) loading[n] = (raw[n] ? Promise.resolve(raw[n]) : fetch(OWN.has(n) ? `music/${n}.m4a?v=1` : `${ART}music/${n}.m4a?v=1`).then(r => r.arrayBuffer()).then(a => (raw[n] = a)))
    .then(a => new Promise((ok, no) => mEnsure().decodeAudioData(a.slice(0), ok, no))).then(b => { buf[n] = b; delete loading[n]; return b; }, e => { delete loading[n]; throw e; });
  return loading[n]; }
function forget(keep) { for (const k in buf) if (k !== keep) delete buf[k]; }
function lvl(n) { return (LEVEL[n] || 0.8) * (ducked ? 0.35 : 1); }
export const music = {
  async cue(n, fade = 2.5) { want = n; if (!mctx) return; if (cur && cur.n === n) return;
    if (cur) { const c = cur; c.g.gain.cancelScheduledValues(mctx.currentTime); c.g.gain.setValueAtTime(c.g.gain.value, mctx.currentTime); c.g.gain.linearRampToValueAtTime(0, mctx.currentTime + fade); setTimeout(() => { try { c.s.stop(); } catch (e) {} }, fade * 1000 + 100); cur = null; }
    if (!n) return; let b; try { b = await mLoad(n); } catch (e) { return; } if (want !== n) return;
    const s = mctx.createBufferSource(), g = mctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(bus); s.start(); g.gain.linearRampToValueAtTime(lvl(n), mctx.currentTime + fade); cur = { n, s, g }; setTimeout(() => { if (cur && cur.n === n) forget(n); }, fade * 1000 + 300); },
  start() { mEnsure(); if (want) { const w = want; want = null; this.cue(w); } },
  duck(on) { ducked = on; if (cur) cur.g.gain.linearRampToValueAtTime(lvl(cur.n), mctx.currentTime + 0.6); },
  setOn(on) { if (bus) bus.gain.linearRampToValueAtTime(on ? 0.55 : 0, mctx.currentTime + 0.4); },
  get current() { return cur && cur.n; },
};
