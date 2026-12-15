// The 4,000 District Spelling Bee words (2027 Words of the Champions, all ten blocks).
// The deck deals every word once, in a shuffled order, before any word comes round again.
// A missed word is not "spelled": it comes back a few words later, and keeps coming back until it is.
import './words-data.js';
import { G, save } from './save.js';

export const ALL = [];
for (const g of window.BEE_2027) for (const w of g.words) ALL.push({ w: w.word, lv: w.level, alt: w.variants || [], block: g.game, i: ALL.length });
export const TOTAL = ALL.length;   // 4000
export const LEVEL_NAME = { 1: 'One Bee', 2: 'Two Bee', 3: 'Three Bee' };

// Spelling is checked without capitals or accent marks (a bee never asks you to say "accent aigu").
// Spaces, hyphens and apostrophes do count.
export const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
export function isRight(entry, typed) { const t = norm(typed); return t === norm(entry.w) || entry.alt.some(a => norm(a) === t); }

// ---- the spelled set is a bitmap, saved as base64 (500 bytes for 4000 words)
let bits = new Uint8Array(Math.ceil(TOTAL / 8));
function loadBits() { try { if (G.words.bits) { const s = atob(G.words.bits); for (let i = 0; i < s.length && i < bits.length; i++) bits[i] = s.charCodeAt(i); } } catch (e) {} }
function storeBits() { let s = ''; for (const b of bits) s += String.fromCharCode(b); G.words.bits = btoa(s); }
export const has = i => (bits[i >> 3] >> (i & 7)) & 1;
function set(i) { bits[i >> 3] |= 1 << (i & 7); }
export function spelledCount() { let n = 0; for (const b of bits) { let v = b; while (v) { n += v & 1; v >>= 1; } } return n; }

// seeded shuffle, so a save only stores a seed and a cursor
function order(seed) { const a = Array.from({ length: TOTAL }, (_, i) => i); let s = seed >>> 0 || 7; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let ORDER = null;
export function initWords() {
  if (!G.words.seed) G.words.seed = (Math.random() * 2 ** 31) | 1;
  loadBits(); ORDER = order(G.words.seed);
}

// level filter from Settings: 0 = mix, 1/2/3 = only that level (falls back to any level when that level is all spelled)
function fits(i) { const f = G.settings.level || 0; return !f || ALL[i].lv === f; }
const outNow = new Set();   // words dealt but not yet answered (a duel may deal several at once)

export function nextWord() {
  const W = G.words; W.served = (W.served || 0) + 1;
  // a missed word whose turn has come
  const r = (W.retry || []).findIndex(x => x.due <= W.served && !outNow.has(x.i));
  if (r >= 0) { const i = W.retry[r].i; W.retry.splice(r, 1); outNow.add(i); return ALL[i]; }
  // the scan covers the whole deck from the cursor, so a word skipped by the level filter is found again on the way round
  const waiting = new Set((W.retry || []).map(x => x.i));
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < TOTAL; k++) {
      const c = (W.cursor + k) % TOTAL, i = ORDER[c];
      if (has(i) || outNow.has(i) || waiting.has(i) || (pass === 0 && !fits(i))) continue;
      W.cursor = (c + 1) % TOTAL; outNow.add(i); return ALL[i];
    }
  }
  // nothing new left except missed words still waiting their turn: deal the oldest one now
  if (W.retry && W.retry.length) { const x = W.retry.find(y => !outNow.has(y.i)); if (x) { W.retry.splice(W.retry.indexOf(x), 1); outNow.add(x.i); return ALL[x.i]; } }
  // every one of the 4000 is spelled: a whole new round
  W.cycles = (W.cycles || 0) + 1; bits = new Uint8Array(bits.length); W.seed = (W.seed * 7919 + 13) >>> 0 || 3; ORDER = order(W.seed); W.cursor = 0; storeBits(); save();
  window.dispatchEvent(new CustomEvent('allspelled', { detail: W.cycles }));
  return nextWord();
}
export function answered(entry, ok) {
  outNow.delete(entry.i); const W = G.words;
  if (ok) { if (!has(entry.i)) { set(entry.i); G.stats.unique = spelledCount(); } G.stats.right = (G.stats.right || 0) + 1; W.last = W.last || []; W.last.unshift(entry.i); W.last.length = Math.min(W.last.length, 40); }
  else { G.stats.missed = (G.stats.missed || 0) + 1; W.retry = W.retry || []; if (!W.retry.some(x => x.i === entry.i)) W.retry.push({ i: entry.i, due: (W.served || 0) + 6 }); }
  storeBits(); save();
}
export function release(entry) { outNow.delete(entry.i); G.words.retry = G.words.retry || []; if (!has(entry.i) && !G.words.retry.some(x => x.i === entry.i)) G.words.retry.push({ i: entry.i, due: (G.words.served || 0) + 1 }); }

// every bee word as a lowercase set, for checking the {braced} words in dialogue
export const BEESET = new Set(ALL.map(e => norm(e.w)));
