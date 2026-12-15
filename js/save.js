// One save, in localStorage. G is the whole game state; save() writes it (throttled).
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
export function load() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) G = Object.assign(fresh(), s, { settings: Object.assign(fresh().settings, s.settings || {}), stats: Object.assign(fresh().stats, s.stats || {}), equip: Object.assign(fresh().equip, s.equip || {}) }); } catch (e) {}
  return G;
}
export const hasSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return !!(s && s.look); } catch (e) { return false; } };
let tm = 0;
export function save(now) {
  clearTimeout(tm);
  const w = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {} };
  if (now) w(); else tm = setTimeout(w, 400);
}
export function wipe() { localStorage.removeItem(SAVE_KEY); G = fresh(); }
addEventListener('pagehide', () => save(true));
