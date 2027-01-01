// This device's copy of the save, in localStorage (cloud.js copies it online). G is the whole game state; save() writes it (throttled).
import { SAVE_KEY } from './cfg.js';

const fresh = () => ({
  v: 1, created: Date.now(), name: '', look: null,
  coins: 0,
  words: { seed: 0, cursor: 0, served: 0, bits: '', retry: [], cycles: 0, last: [] },
  inv: {}, equip: { head: null, face: null, back: null, top: null, bottom: null, neck: null, aura: null, pet: null, mount: null, wand: 'w_twig' },
  quests: {}, track: null, flags: {}, letters: [], talked: {},
  stats: { right: 0, missed: 0, unique: 0, earned: 0, spent: 0, shifts: {}, duelsWon: 0, fish: 0, bestRace: 0 },
  pos: null, settings: { level: 0, peek: 1, music: 1, sfx: 1, voice: 1, quality: 1, pad: 1 },
});
export let G = fresh();
let ready = false;      // nothing is ever written until this device's save has been read, so a page closed while loading cannot blank it
let was = ''; const gist = () => JSON.stringify(Object.assign({}, G, { n: 0, seen: 0 }));   // what the save says, so writing the same thing twice is not a change
const whole = s => Object.assign(fresh(), s, { settings: Object.assign(fresh().settings, s.settings || {}), stats: Object.assign(fresh().stats, s.stats || {}), equip: Object.assign(fresh().equip, s.equip || {}) });
export function load() {
  ready = true; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) G = whole(s); was = gist(); } catch (e) {}
  return G;
}
export const looksRight = s => !!(s && s.v === 1 && s.name && s.words && s.quests);
// swap in another save (from online, a file, or one put away on this device); the one it replaces is put away first
export function adopt(s) { if (!(G.code && G.code === s.code)) putAway(); G = whole(s); return G; }
const PAST = 'spelltown-past';
export const pastSaves = () => { try { return (JSON.parse(localStorage.getItem(PAST) || '[]')).filter(p => looksRight(p.g) && p.g.created !== (hasSave() ? G.created : 0)); } catch (e) { return []; } };
function putAway() { if (!G.name || !G.look) return; try { const L = JSON.parse(localStorage.getItem(PAST) || '[]').filter(p => p.g.created !== G.created); L.unshift({ at: Date.now(), g: G }); localStorage.setItem(PAST, JSON.stringify(L.slice(0, 4))); } catch (e) {} }
export const hasSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return !!(s && (s.look || s.name)); } catch (e) { return false; } };
let tm = 0, told = null;
export const onWrite = f => { told = f; };
export function save(now, same) {   // same: writing down a copy that is already online, so it does not count as new
  clearTimeout(tm); if (!ready) return;
  const w = () => { const now2 = gist(); if (now2 === was) same = true; was = now2; if (!same) G.n = (G.n || 0) + 1; try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {} if (!same && told) told(); };
  if (now) w(); else tm = setTimeout(w, 400);
}
export function wipe() { clearTimeout(tm); putAway(); localStorage.removeItem(SAVE_KEY); G = fresh(); }
addEventListener('pagehide', () => save(true));
