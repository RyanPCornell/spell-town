// Test helper (never loaded by the game): flood-fill everywhere you can walk or swim from Lantern Square, then test every quest spot.
// In the console: (await import('./tools/reach.js')).check()
import { QUESTS, LETTERS } from '../js/questdata.js';
import { ISLANDS } from '../js/places.js';
const S = 0.5, R = 330;
export function fill(sx = 0, sz = 20) {
  const N = Math.ceil(R / S) * 2 + 1, off = Math.ceil(R / S), y = new Float32Array(N * N).fill(NaN), W = window.__W;
  const h = (x, z, y0) => { const g = W.groundAt(x, z, y0 + 1.5), wa = W.waterAt(x, z), swim = wa !== null && g < wa - 1.0; return [swim ? wa - 1.15 : g, swim]; };
  const id = (i, j) => (j + off) * N + i + off, q = [[Math.round(sx / S), Math.round(sz / S)]]; y[id(...q[0])] = h(sx, sz, 0)[0]; const sw = new Uint8Array(N * N);
  for (let k = 0; k < q.length; k++) { const [i, j] = q[k], a = y[id(i, j)], as = sw[id(i, j)];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + di, v = j + dj; if (Math.abs(u) >= off || Math.abs(v) >= off) continue; const n = id(u, v); if (!Number.isNaN(y[n])) continue;
      const x = u * S, z = v * S, [b, bs] = h(x, z, a); if (b - a > (as ? 2.4 : 1.3)) continue;
      const p = { x, z }; W.collide(p, 0.35, a); if (Math.hypot(p.x - x, p.z - z) > 0.3) continue;
      y[n] = b; sw[n] = bs ? 1 : 0; q.push([u, v]); } }
  return { at: (x, z) => { const i = Math.round(x / S), j = Math.round(z / S); return Math.abs(i) < off && Math.abs(j) < off ? y[id(i, j)] : NaN; }, count: q.length };
}
export function reachable(F, x, z, itemY, r = 1.9, dy = 2.6) {   // can you stand (or swim) within grabbing distance?
  for (let dx = -r; dx <= r; dx += S) for (let dz = -r; dz <= r; dz += S) { if (Math.hypot(dx, dz) > r) continue; const g = F.at(x + dx, z + dz); if (!Number.isNaN(g) && (itemY === undefined || Math.abs(itemY - (g + 1)) < dy)) return true; }
  return false;
}
export function check() {
  const F = fill(), W = window.__W, bad = [];
  for (const q in QUESTS) QUESTS[q].steps.forEach((s, k) => {
    const pts = s.t === 'collect' ? (s.alphabet ? LETTERS : s.places ? s.places.map(p => [W.places[p].x, W.places[p].z]) : s.spots) : s.t === 'go' ? [s.place ? [W.places[s.place].x, W.places[s.place].z] : [s.x, s.z]]   : typeof s.at === 'string' ? [[W.places[s.at].x, W.places[s.at].z]] : s.at ? [[s.at.x ?? s.at[0], s.at.z ?? s.at[1]]] : [];
    pts.forEach((p, i) => { const sky = p[2] > 40; if (sky) { const I = ISLANDS.find(I => Math.hypot(p[0] - I.x, p[1] - I.z) < I.r); if (!I) bad.push([q, k, i, p, 'no island']); return; }
      const Y = s.t === 'collect' ? (p[2] !== undefined ? p[2] + 1 : W.groundAt(p[0], p[1], 300) + 1.2 + (s.fly || 0)) : undefined;
      if (!reachable(F, p[0], p[1], Y, s.t === 'collect' ? 1.9 : (s.r || 5) - 1, s.fly ? 3.5 : 2.6)) bad.push([q, k, i, p, 'y ' + (Y ?? 0).toFixed?.(1) + ' ground ' + W.groundAt(p[0], p[1], 300).toFixed(1) + ' reach ' + F.at(p[0], p[1])]); }); });
  return { cells: F.count, bad };
}
// every place a quest can send you by portal: is the landing spot dry, clear, and somewhere you can walk from?
export async function trips() {
  const PT = await import('../js/portal.js'), Q = await import('../js/quests.js'), { G } = await import('../js/save.js'), F = fill(), W = window.__W, out = [], keep = G.quests; let n = 0;
  for (const q in QUESTS) for (let k = 0; k < QUESTS[q].steps.length; k++) { G.quests = { [q]: { step: k, got: [] } }; let st = []; try { st = Q.stopsOf(q); } catch (e) { out.push([q, k, 'ERR ' + e.message]); continue; }
    if (!st.length && QUESTS[q].steps[k].t !== 'run') out.push([q, k, 'no stop']);
    for (const d of st) { n++; const a = PT._arrival(d), y = W.groundAt(a.x, a.z, d.ground ? 50 : 300), p = { x: a.x, z: a.z }; W.collide(p, 0.35, y); const wa = W.waterAt(a.x, a.z), off = Math.hypot(a.x - d.x, a.z - d.z), sky = y > 50;
      if (Math.hypot(p.x - a.x, p.z - a.z) > 0.05 || (wa !== null && y < wa) || (!sky && Number.isNaN(F.at(a.x, a.z))) || off > (W.waterAt(d.x, d.z) !== null ? 25 : 10)) out.push([q, k, d.name, 'lands', a.x.toFixed(1), a.z.toFixed(1), 'y', y.toFixed(1), 'off', off.toFixed(1), 'walk', String(F.at(a.x, a.z))]); } }
  G.quests = keep; return { trips: n, problems: out };
}
