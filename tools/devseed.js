// Test helper (never loaded by the game): give this browser a ready-made test speller, then reload. Localhost only.
export async function seed(extra = {}) { if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return 'localhost only'; const V = await import('../js/save.js');
  Object.assign(V.G, { name: 'Test', look: { base: 'kid-c', hair: '#e8c070', eyes: '#3a7ac8', top: '#6a4ab0', bottom: '#2a2830' }, coins: 500, quests: { m1: { done: true, step: 9 } }, flags: { roomTip: 1, dbl: { id: null, left: 0, next: 99999, last: null } }, settings: Object.assign(V.G.settings, { level: 1 }) }, extra);
  V.save(true); setTimeout(() => location.reload(), 60); return 'ok'; }
