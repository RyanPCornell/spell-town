// The town map: an inked parchment map drawn from the real town (every street, house, tree and shop),
// with pins you can tap, a list of places, and "Show me the way", which points the compass there.
import { G, save } from './save.js';
import { STREETS, SQUARE_R, CANAL, BRIDGES, LAKE, HILLS, ISLANDS, DISTRICTS, COACH, LANDMARKS } from './places.js';
import { openPanel, closePanel, toast } from './ui.js';
import { SHOPS } from './items.js';
import { JOBS } from './jobs.js';
import * as Q from './quests.js';
import { doubleId, minutesLeft } from './double.js';
import * as PT from './portal.js';

const PARKS = [[-26, -78, 12], [26, -80, 12], [-90, -32, 14], [90, -30, 14], [-86, 30, 12], [86, 30, 12], [26, 34, 8], [-26, 34, 8], [80, 90, 10], [-70, 92, 10]];
const KIND = { shop: ['#c8861e', 'Shop'], job: ['#2f6aa8', 'Workplace · earn Lumens'], both: ['#7a4aa0', 'Shop and workplace'], home: ['#b8485e', 'Your home'], place: ['#3a7a5a', 'Place'], cottage: ['#3a7a5a', 'Place'], land: ['#6a5a48', 'Landmark'], coach: ['#8a5a2a', 'Lantern Coach stop · 2 Lumens a ride'] };
KIND.quest = ['#d49a14', 'Your quest'];
const INK = '#3a2a18', PAPER = '#efe1bf';
let paper = null;
function paperPattern(x) {
  if (!paper) { paper = document.createElement('canvas'); paper.width = paper.height = 256; const p = paper.getContext('2d'); p.fillStyle = PAPER; p.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const a = Math.random(); p.fillStyle = a < 0.5 ? `rgba(120,90,40,${Math.random() * 0.06})` : `rgba(255,250,235,${Math.random() * 0.12})`; p.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    for (let i = 0; i < 18; i++) { const g = p.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, 'rgba(150,110,50,.05)'); g.addColorStop(1, 'rgba(150,110,50,0)'); p.save(); p.translate(Math.random() * 256, Math.random() * 256); p.fillStyle = g; p.fillRect(-40, -40, 80, 80); p.restore(); } }
  return x.createPattern(paper, 'repeat');
}
// mix a hex colour toward the paper
function tint(hex, k = 0.5) { const a = parseInt(hex.slice(1), 16), b = parseInt(PAPER.slice(1), 16); const m = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return `rgb(${m(16)},${m(8)},${m(0)})`; }

// every place with a pin
function places(W) {
  const out = [];
  for (const id in W.places) { const p = W.places[id]; if (!p.icon) continue; const kind = p.kind === 'cottage' ? 'place' : (p.kind || 'place');
    let sub = KIND[kind] ? KIND[kind][1] : 'Place'; if (JOBS[id]) sub = `${kind === 'both' ? 'Shop and workplace' : 'Workplace'} · ${JOBS[id].job}`;
    if (doubleId() === id) sub = `Paying double for ${minutesLeft()} more min!`;
    out.push({ id, name: p.name, icon: p.icon, x: p.x, z: p.z, kind, sub }); }
  for (const k in LANDMARKS) { const L = LANDMARKS[k]; if (L.icon || out.some(o => o.id === k)) continue; out.push({ id: k, name: L.name, icon: { clock: '🕰', hall: '🏛', fountain: '⛲', lighthouse: '🗼', hollow: '🌙', arena: '⚔', racecourse: '🧹' }[k] || '✦', x: L.x, z: L.z, kind: 'land', sub: 'Landmark' }); }
  COACH.forEach((c, i) => out.push({ id: 'coach' + i, name: c.name + ' coach stop', icon: '🚏', x: c.x, z: c.z, kind: 'coach', sub: KIND.coach[1], small: true }));
  return out;
}

// where each of your quests wants you next
const questPins = () => Q.active().flatMap(id => { const s = Q.stopsOf ? Q.stopsOf(id) : []; return s.slice(0, 1).map(d => ({ id: 'q_' + id, name: d.name, icon: '✦', x: d.x, z: d.z, kind: 'quest', sub: Q.questName(id), dest: d })); });

export function openMap(W, P, opt = {}) {
  const portal = !!opt.portal;
  const pins = [...places(W).map(p => ({ ...p, dest: { pin: true, ground: true } })), ...questPins()], groups = [['✦ Your quests', p => p.kind === 'quest'], ['Shops', p => p.kind === 'shop' || p.kind === 'both'], ['Places to work', p => !!JOBS[p.id]], ['Landmarks', p => p.kind === 'land' || p.kind === 'place' || p.kind === 'home'], ['Coach stops', p => p.kind === 'coach']];
  const b = openPanel(`<h2>${portal ? '🌀 Spell Portal <small class="ptl-sub">Tap any spot, or pick a place from the list</small>' : '🗺 Spell Town'}</h2>
    <div class="map2"><div class="mapc"><canvas></canvas>
      <div class="mapbtns"><button data-z="1.35" title="Zoom in">+</button><button data-z="0.74" title="Zoom out">−</button><button data-me title="Find me">◎</button></div>
      <div class="mapcard"></div></div>
      <div class="mapside"><input class="mapfind" placeholder="Find a place..." autocomplete="off" spellcheck="false">
        ${groups.filter(([, f]) => pins.some(f)).map(([g, f]) => `<h4>${g}</h4>${pins.filter(f).sort((a, c) => a.kind === 'quest' ? 0 : a.name.localeCompare(c.name)).map(p => `<button class="mp" data-id="${p.id}"><span>${p.icon}</span>${p.name.replace(' coach stop', '')}${p.kind === 'quest' ? `<small>${p.sub}</small>` : ''}</button>`).join('')}`).join('')}
      </div></div>
    <div class="legend"><span><i style="background:#c8861e"></i>shops</span><span><i style="background:#2f6aa8"></i>work</span><span><i style="background:#7a4aa0"></i>both</span><span><b style="color:#d4a020">✦</b> your quest</span><span><b style="color:#c0302a">⚑</b> your marker</span><span>drag to move · pinch or scroll to zoom · tap a pin</span></div>`, { portal });
  const wrap = b.querySelector('.mapc'), cv = wrap.querySelector('canvas'), x = cv.getContext('2d'), card = wrap.querySelector('.mapcard');
  let Wd = 0, Hd = 0, dpr = 1, cx = P.pos.x, cz = P.pos.z, sc = 0, sel = null, dirty = true;
  const fit = () => { const r = wrap.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); Wd = r.width; Hd = r.height; cv.width = Wd * dpr; cv.height = Hd * dpr; if (!sc) sc = Math.min(Wd, Hd) / 150; dirty = true; };
  const sx = v => Wd / 2 + (v - cx) * sc, sz = v => Hd / 2 + (v - cz) * sc;
  const pat = paperPattern(x);

  function draw() {
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = pat; x.fillRect(0, 0, Wd, Hd);
    const lw = k => Math.max(0.6, k * sc);
    // hills: soft contour rings
    for (const h of HILLS) for (let k = 5; k >= 1; k--) { x.beginPath(); x.arc(sx(h.x), sz(h.z), h.r * sc * k / 5, 0, 7); x.fillStyle = `rgba(160,120,60,${0.035})`; x.fill(); x.strokeStyle = 'rgba(130,95,50,.28)'; x.lineWidth = 1; x.stroke(); }
    // the lake, with ripple lines
    x.beginPath(); x.ellipse(sx(LAKE.cx), sz(LAKE.cz), LAKE.rx * sc, LAKE.rz * sc, 0, 0, 7); x.fillStyle = '#a9c4c0'; x.fill(); x.strokeStyle = '#5c7c78'; x.lineWidth = 2; x.stroke();
    x.strokeStyle = 'rgba(70,110,110,.35)'; x.lineWidth = 1; for (let k = 1; k <= 4; k++) { x.beginPath(); x.ellipse(sx(LAKE.cx), sz(LAKE.cz), LAKE.rx * sc * (1 - k * 0.07), LAKE.rz * sc * (1 - k * 0.09), 0, 0, 7); x.setLineDash([6, 8]); x.stroke(); } x.setLineDash([]);
    // inside the town wall
    x.beginPath(); x.arc(sx(0), sz(0), 132 * sc, 0, 7); x.fillStyle = '#e4cfa4'; x.fill();
    // parks and the trees
    x.fillStyle = 'rgba(150,170,100,.45)'; for (const [px, pz, r] of PARKS) { x.beginPath(); x.arc(sx(px), sz(pz), r * sc, 0, 7); x.fill(); }
    const tr = W.trees || []; x.fillStyle = '#8ea36c'; x.strokeStyle = '#5a6e44'; x.lineWidth = 0.8;
    for (const t of tr) { const X = sx(t[0]), Z = sz(t[1]); if (X < -20 || Z < -20 || X > Wd + 20 || Z > Hd + 20) continue; const r = Math.max(1.4, 1.9 * (t[2] || 1) * sc); x.beginPath(); x.arc(X, Z, r, 0, 7); x.fill(); if (r > 2.5) x.stroke(); }
    // the canal and its bridges
    x.fillStyle = '#a9c4c0'; x.fillRect(sx(CANAL.x0), sz(CANAL.z0), (CANAL.x1 - CANAL.x0) * sc, (CANAL.z1 - CANAL.z0) * sc);
    x.strokeStyle = '#5c7c78'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx(CANAL.x0), sz(CANAL.z0)); x.lineTo(sx(CANAL.x1), sz(CANAL.z0)); x.moveTo(sx(CANAL.x0), sz(CANAL.z1)); x.lineTo(sx(CANAL.x1), sz(CANAL.z1)); x.stroke();
    // streets: an inked edge, a pale road
    x.lineCap = 'butt';
    for (const pass of [0, 1]) for (const k in STREETS) { const s = STREETS[k]; x.beginPath(); x.moveTo(sx(s.a[0]), sz(s.a[1])); x.lineTo(sx(s.b[0]), sz(s.b[1])); x.lineWidth = s.w * sc + (pass ? 0 : 2.4); x.strokeStyle = pass ? '#f6ebcf' : '#8a6e4c'; x.stroke(); }
    for (const B of BRIDGES) { x.fillStyle = '#c8a072'; x.strokeStyle = '#6a4a2a'; x.lineWidth = 1.2; x.fillRect(sx(B.x - B.w / 2), sz(CANAL.z0 - 1), B.w * sc, (CANAL.z1 - CANAL.z0 + 2) * sc); x.strokeRect(sx(B.x - B.w / 2), sz(CANAL.z0 - 1), B.w * sc, (CANAL.z1 - CANAL.z0 + 2) * sc); }
    x.beginPath(); x.arc(sx(0), sz(0), SQUARE_R * sc + 1.2, 0, 7); x.fillStyle = '#8a6e4c'; x.fill(); x.beginPath(); x.arc(sx(0), sz(0), SQUARE_R * sc, 0, 7); x.fillStyle = '#f6ebcf'; x.fill();
    x.strokeStyle = 'rgba(138,110,76,.5)'; x.lineWidth = 1; x.beginPath(); x.arc(sx(0), sz(0), SQUARE_R * sc * 0.62, 0, 7); x.stroke();
    x.beginPath(); x.arc(sx(0), sz(0), 6 * sc, 0, 7); x.fillStyle = '#a9c4c0'; x.fill(); x.strokeStyle = '#5c7c78'; x.stroke();
    // the town wall
    x.beginPath(); x.arc(sx(0), sz(0), 131 * sc, 0, 7); x.strokeStyle = '#6a5038'; x.lineWidth = Math.max(2.5, 2 * sc); x.stroke();
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; x.fillStyle = '#6a5038'; x.beginPath(); x.arc(sx(Math.cos(a) * 131), sz(Math.sin(a) * 131), Math.max(2.5, 2.4 * sc), 0, 7); x.fill(); }
    // buildings: landmarks in stone, houses with their own roofs, a soft shadow under each
    const rect = (o, pad = 0) => { const c = o.c, s = o.s, hw = o.hw + pad, hd = o.hd + pad; x.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b2], i) => { const lx = a * hw, lz = b2 * hd, X = sx(o.x + lx * c + lz * s), Z = sz(o.z - lx * s + lz * c); i ? x.lineTo(X, Z) : x.moveTo(X, Z); }); x.closePath(); };
    const foot = W.foot || [], fset = new Set(foot.map(f => f.x.toFixed(1) + ',' + f.z.toFixed(1)));
    for (const o of W.blockers) { if (fset.has(o.x.toFixed(1) + ',' + o.z.toFixed(1)) || o.hw > 40) continue; const X = sx(o.x), Z = sz(o.z); if (X < -60 || Z < -60 || X > Wd + 60 || Z > Hd + 60) continue; rect(o); x.fillStyle = '#c4b192'; x.fill(); x.strokeStyle = '#5a4a38'; x.lineWidth = 1; x.stroke(); }
    if (W.cottage) { const k = W.cottage; rect({ x: k.x, z: k.z, hw: k.w / 2, hd: k.d / 2, c: Math.cos(k.ry), s: Math.sin(k.ry) }); x.fillStyle = tint('#5a5a7a', 0.35); x.fill(); x.strokeStyle = INK; x.lineWidth = 1; x.stroke(); }
    for (const o of foot) { const X = sx(o.x), Z = sz(o.z); if (X < -40 || Z < -40 || X > Wd + 40 || Z > Hd + 40) continue;
      x.save(); x.translate(2, 2); rect(o); x.fillStyle = 'rgba(70,45,20,.22)'; x.fill(); x.restore();
      rect(o); x.fillStyle = tint(o.roof || '#5a5a7a', o.shop ? 0.18 : 0.38); x.fill(); x.strokeStyle = INK; x.lineWidth = o.shop ? 1.4 : 0.9; x.stroke();
      if (sc > 2.2) { const ln = o.hw > o.hd; x.beginPath(); const a = ln ? o.hw : 0, c2 = ln ? 0 : o.hd; x.moveTo(sx(o.x - a * o.c - c2 * o.s), sz(o.z + a * o.s - c2 * o.c)); x.lineTo(sx(o.x + a * o.c + c2 * o.s), sz(o.z - a * o.s + c2 * o.c)); x.strokeStyle = 'rgba(255,240,210,.35)'; x.lineWidth = 1; x.stroke(); } }
    // sky islands, dashed, as if drawn on the clouds
    for (const I of ISLANDS) { x.beginPath(); x.arc(sx(I.x), sz(I.z), I.r * sc, 0, 7); x.fillStyle = 'rgba(190,210,240,.38)'; x.fill(); x.setLineDash([5, 5]); x.strokeStyle = '#5a72a0'; x.lineWidth = 1.5; x.stroke(); x.setLineDash([]); }
    // names: districts big and faint, streets along their length
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const halo = (t, X, Z, col, w = 3.5) => { x.lineJoin = 'round'; x.strokeStyle = 'rgba(239,225,191,.92)'; x.lineWidth = w; x.strokeText(t, X, Z); x.fillStyle = col; x.fillText(t, X, Z); };
    const big = ['Moonwood', 'Lake Lumen', 'Observatory Hill', 'The Aerie', 'Barnaby Meadows', 'The Harbor'];
    x.font = `italic 600 ${Math.round(Math.min(30, Math.max(14, sc * 6)))}px "EB Garamond", Georgia, serif`;
    for (const d of DISTRICTS) if (big.includes(d.name)) { const yoff = d.name === 'Lake Lumen' ? 0 : d.name === 'The Harbor' ? 0 : -((d.r || 40) * 0.55) * sc; halo(spaced(d.name), sx(d.x), sz(d.z) + yoff, 'rgba(90,60,30,.7)', 4); }
    if (sc > 1.4) { x.font = `italic ${Math.round(Math.min(17, 8 + sc * 1.6))}px "EB Garamond", Georgia, serif`;
      for (const k in STREETS) { const s = STREETS[k], ang = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); let a2 = ang; if (a2 > Math.PI / 2) a2 -= Math.PI; if (a2 < -Math.PI / 2) a2 += Math.PI;
        for (const f of k === 'pier' ? [0.5] : [0.2, 0.8]) { const X = sx(s.a[0] + (s.b[0] - s.a[0]) * f), Z = sz(s.a[1] + (s.b[1] - s.a[1]) * f); if (X < 0 || Z < 0 || X > Wd || Z > Hd) continue;
          x.save(); x.translate(X, Z); x.rotate(a2); x.fillStyle = '#6a4e30'; x.fillText(s.name, 0, 0.5); x.restore(); } } }
    x.font = `italic ${Math.round(Math.min(16, 10 + sc))}px "EB Garamond", Georgia, serif`; for (const I of ISLANDS) halo(I.name + ' (in the sky)', sx(I.x), sz(I.z) + I.r * sc + 10, '#3a5280');
    // pins, then labels that fit
    const R = Math.max(9, Math.min(15, 6 + sc * 2.2)), boxes = [], hits = [];
    const visible = pins.filter(p => !p.small || sc > 1.6 || sel === p);
    for (const p of visible) { const X = sx(p.x), Z = sz(p.z); if (X < -20 || Z < -20 || X > Wd + 20 || Z > Hd + 20) continue; const r = p.small ? R * 0.72 : R, on = sel === p;
      x.beginPath(); x.moveTo(X, Z + r * 1.55); x.arc(X, Z, r, Math.PI * 0.72, Math.PI * 2.28); x.closePath(); x.fillStyle = 'rgba(40,25,10,.25)'; x.save(); x.translate(1.5, 2); x.fill(); x.restore();
      x.fillStyle = (KIND[p.kind] || KIND.place)[0]; x.fill(); x.strokeStyle = on ? '#fff6c0' : '#2a1a0a'; x.lineWidth = on ? 3 : 1.2; x.stroke();
      x.beginPath(); x.arc(X, Z, r * 0.74, 0, 7); x.fillStyle = '#fbf3de'; x.fill();
      x.font = `${Math.round(r * 1.02)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.fillStyle = '#000'; x.fillText(p.icon, X, Z + 1);
      if (p.id === doubleId()) { x.beginPath(); x.arc(X + r * 0.95, Z - r * 0.85, r * 0.72, 0, 7); x.fillStyle = '#f0cb72'; x.fill(); x.strokeStyle = '#2a1a0a'; x.lineWidth = 1.4; x.stroke(); x.font = `700 ${Math.round(r * 0.8)}px Cinzel, Georgia, serif`; x.fillStyle = '#2a1a0a'; x.fillText('2×', X + r * 0.95, Z - r * 0.82); }
      boxes.push([X - r, Z - r, X + r, Z + r * 1.6]); hits.push([p, X, Z, r]); }
    const lab = (p, X, Z, r, force) => { x.font = `600 ${Math.round(Math.min(15, 10 + sc * 0.9))}px "EB Garamond", Georgia, serif`; const t = p.name.replace(' coach stop', ''), w = x.measureText(t).width, bx = [X - w / 2 - 3, Z + r * 1.6 + 1, X + w / 2 + 3, Z + r * 1.6 + 16];
      if (!force && boxes.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) return; boxes.push(bx); halo(t, X, (bx[1] + bx[3]) / 2, INK, 4); };
    if (sel) { const h = hits.find(h => h[0] === sel); if (h) lab(h[0], h[1], h[2], h[3], true); }
    const order = hits.filter(h => h[0] !== sel).sort((a, c) => rank(a[0]) - rank(c[0]));
    for (const h of order) lab(h[0], h[1], h[2], h[3], false);
    // your marker, the quest star, and you
    const way = G.flags.way; if (way) { const X = sx(way.x), Z = sz(way.z); x.strokeStyle = '#2a1a0a'; x.lineWidth = 2; x.beginPath(); x.moveTo(X, Z); x.lineTo(X, Z - 26); x.stroke(); x.fillStyle = '#c0302a'; x.beginPath(); x.moveTo(X, Z - 26); x.lineTo(X + 16, Z - 20); x.lineTo(X, Z - 14); x.fill(); }
    const tq = Q.tracked(), tg = tq && Q.targetOf(tq); if (tg) { const X = sx(tg.x), Z = sz(tg.z), k = (performance.now() / 900) % 1; x.beginPath(); x.arc(X, Z, 10 + k * 22, 0, 7); x.strokeStyle = `rgba(200,140,20,${1 - k})`; x.lineWidth = 2.5; x.stroke();
      x.font = '900 26px Georgia, serif'; halo('✦', X, Z, '#d49a14', 5); }
    const X = sx(P.pos.x), Z = sz(P.pos.z), k2 = (performance.now() / 1200) % 1; x.beginPath(); x.arc(X, Z, 12 + k2 * 16, 0, 7); x.strokeStyle = `rgba(192,48,42,${0.7 * (1 - k2)})`; x.lineWidth = 2; x.stroke();
    x.save(); x.translate(X, Z); x.rotate(Math.PI - P.yaw); x.beginPath(); x.moveTo(0, -14); x.lineTo(10, 11); x.lineTo(0, 5); x.lineTo(-10, 11); x.closePath(); x.fillStyle = '#c0302a'; x.fill(); x.strokeStyle = '#fff6e0'; x.lineWidth = 2; x.stroke(); x.restore();
    // compass rose and scale
    rose(x, Wd - 46, 50, 30); scale(x, sc, 18, Hd - 22);
    if (portal) magic(x, Wd, Hd, sel && { X: sx(sel.x), Z: sz(sel.z) }, sx(P.pos.x), sz(P.pos.z));
    // a soft burnt edge
    const g = x.createRadialGradient(Wd / 2, Hd / 2, Math.min(Wd, Hd) * 0.42, Wd / 2, Hd / 2, Math.max(Wd, Hd) * 0.75); g.addColorStop(0, 'rgba(90,55,20,0)'); g.addColorStop(1, 'rgba(90,55,20,.38)'); x.fillStyle = g; x.fillRect(0, 0, Wd, Hd);
    draw.hits = hits;
  }
  const rank = p => p === sel || p.kind === 'quest' ? 0 : p.kind === 'land' ? 1 : p.kind === 'coach' ? 4 : JOBS[p.id] ? 2 : 3;

  // the card for a chosen place
  function choose(p, center) {
    sel = p; dirty = true; if (!p) { card.classList.remove('on'); return; }
    if (portal) return portalCard(p, center);
    if (center) { cx = p.x; cz = p.z; sc = Math.max(sc, Math.min(Wd, Hd) / 90); }
    const d = Math.round(Math.hypot(p.x - P.pos.x, p.z - P.pos.z)), sh = SHOPS[p.id];
    card.innerHTML = `<div class="mc-h"><span class="mc-i">${p.icon}</span><div><b>${p.name}</b><small>${p.sub}</small></div></div>
      ${sh && sh.blurb ? `<p>${sh.blurb}</p>` : ''}<div class="mc-d">${d} m from you</div>
      <div class="mc-b"><button class="btn" data-go>⚑ Show me the way</button>${PT.tripWords && PT.tripWords(p) ? `<button class="btn ptlbtn" data-ptl>🌀 Portal · ${PT.tripWords(p)} words</button>` : ''}<button class="btn ghost" data-x>Close</button></div>`;
    card.classList.add('on');
    card.querySelector('[data-go]').onclick = () => { G.flags.way = { x: p.x, z: p.z }; G.flags.wayName = p.name.replace(' coach stop', ' coach stop'); save(); closePanel(); toast(`The compass at the top now points to <b>${p.name}</b>. Follow the arrow!`, 4200); };
    const pb = card.querySelector('[data-ptl]'); if (pb) pb.onclick = () => { closePanel(); PT.openPortalTo({ ...p.dest, x: p.x, z: p.z, name: p.name }); };
    card.querySelector('[data-x]').onclick = () => choose(null);
  }
  function portalCard(p, center) {
    if (center) { cx = p.x; cz = p.z; sc = Math.max(sc, Math.min(Wd, Hd) / 90); }
    const why = opt.check(p.x, p.z, p.kind === 'quest' && p.dest), n = opt.words(p.x, p.z), d = Math.round(Math.hypot(p.x - P.pos.x, p.z - P.pos.z));
    card.innerHTML = `<div class="mc-h"><span class="mc-i">${p.icon || '🌀'}</span><div><b>${p.name}</b><small>${d} m from you</small></div></div>
      ${why ? `<p>${why}</p>` : `<p>Spell <b>${n} words</b> to open a portal here.</p>`}
      <div class="mc-b">${why ? '' : '<button class="btn" data-go>🌀 Open a portal</button>'}<button class="btn ghost" data-x>Pick again</button></div>`;
    card.classList.add('on');
    const go = card.querySelector('[data-go]'); if (go) go.onclick = () => opt.onPick({ ...p.dest, x: p.x, z: p.z, name: p.name });
    card.querySelector('[data-x]').onclick = () => choose(null);
  }
  b.querySelectorAll('.mp').forEach(el => el.onclick = () => { const p = pins.find(p => p.id === el.dataset.id); choose(p, true); });
  const find = b.querySelector('.mapfind'); find.onkeydown = e => e.stopPropagation();
  find.oninput = () => { const q = find.value.trim().toLowerCase(); b.querySelectorAll('.mp').forEach(el => { el.style.display = !q || el.textContent.toLowerCase().includes(q) ? '' : 'none'; }); };
  b.querySelectorAll('.mapbtns [data-z]').forEach(el => el.onclick = () => { zoomAt(+el.dataset.z, Wd / 2, Hd / 2); });
  b.querySelector('[data-me]').onclick = () => { cx = P.pos.x; cz = P.pos.z; dirty = true; };
  const zoomAt = (k, X, Z) => { const wx = cx + (X - Wd / 2) / sc, wz = cz + (Z - Hd / 2) / sc; sc = Math.min(14, Math.max(Math.min(Wd, Hd) / 820, sc * k)); cx = wx - (X - Wd / 2) / sc; cz = wz - (Z - Hd / 2) / sc; dirty = true; };
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(e.deltaY > 0 ? 0.88 : 1.14, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  // drag to move, pinch to zoom, tap to choose
  const pts = new Map(); let moved = 0, pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (pts.size === 2) { const [a, c] = [...pts.values()]; pinch = Math.hypot(a.x - c.x, a.y - c.y); } });
  cv.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) { cx -= dx / sc; cz -= dy / sc; dirty = true; }
    else if (pts.size === 2) { const [a, c] = [...pts.values()], d = Math.hypot(a.x - c.x, a.y - c.y), r = cv.getBoundingClientRect(); if (pinch) zoomAt(d / pinch, (a.x + c.x) / 2 - r.left, (a.y + c.y) / 2 - r.top); pinch = d; } });
  const up = e => { const was = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!was || moved > 8 || pts.size) return;
    const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Z = e.clientY - r.top; let best = null, bd = 1e9;
    for (const [p, px, pz, pr] of draw.hits || []) { const d = Math.hypot(px - X, pz - Z); if (d < pr + 8 && d < bd) { bd = d; best = p; } }
    if (portal) { if (!best) { const wx = cx + (X - Wd / 2) / sc, wz = cz + (Z - Hd / 2) / sc; best = { id: 'spot', x: wx, z: wz, name: W.districtAt(wx, wz, 300) } } }
    choose(best, false); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = 0; });
  // keep drawing while the map is open (the pins and the quest star pulse)
  new ResizeObserver(fit).observe(wrap); fit();
  let last = 0; const loop = t => { if (!cv.isConnected || !document.querySelector('#panel.on')) return; if (dirty || t - last > 60) { draw(); dirty = false; last = t; } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  draw();
}
const spaced = t => t.toUpperCase().split('').join(' ');
function rose(x, X, Z, r) {
  x.save(); x.translate(X, Z); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = 'rgba(239,225,191,.85)'; x.fill(); x.strokeStyle = '#6a4e30'; x.lineWidth = 1.2; x.stroke();
  for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -r * 0.86); x.lineTo(r * 0.16, 0); x.lineTo(-r * 0.16, 0); x.closePath(); x.fillStyle = k === 3 ? '#a0302a' : '#5a4228'; x.fill(); }
  x.restore(); x.font = '700 13px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#5a1a14'; x.fillText('N', X, Z - r - 8);
}
function scale(x, sc, X, Z) {
  const m = [10, 20, 50, 100, 200].find(v => v * sc > 60) || 200, w = m * sc;
  x.fillStyle = 'rgba(239,225,191,.85)'; x.fillRect(X - 6, Z - 18, w + 12, 30); x.fillStyle = '#3a2a18'; x.fillRect(X, Z, w, 3); x.fillRect(X, Z - 4, 2, 7); x.fillRect(X + w - 2, Z - 4, 2, 7);
  x.font = 'italic 13px "EB Garamond", Georgia, serif'; x.textAlign = 'left'; x.fillText(`${m} m`, X, Z - 8);
}

// the portal map: a violet wash, twinkling stars, a swirl where you have chosen, and a dotted trail of light to it
const STARS = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random() * 7, 0.6 + Math.random() * 1.6]);
function magic(x, Wd, Hd, sel, mx, mz) {
  const t = performance.now() / 1000;
  x.save(); x.fillStyle = 'rgba(110,60,200,.10)'; x.fillRect(0, 0, Wd, Hd);
  x.globalCompositeOperation = 'lighter';
  for (const [u, v, ph, s] of STARS) { const a = Math.max(0, Math.sin(t * s + ph)); if (a < 0.05) continue; const X = u * Wd, Z = v * Hd, r = 2 + a * 4;
    x.strokeStyle = `rgba(230,210,255,${a * 0.8})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(X - r, Z); x.lineTo(X + r, Z); x.moveTo(X, Z - r); x.lineTo(X, Z + r); x.stroke();
    x.fillStyle = `rgba(255,255,255,${a})`; x.beginPath(); x.arc(X, Z, 1.2, 0, 7); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  if (sel) {
    x.setLineDash([2, 7]); x.lineDashOffset = -t * 30; x.strokeStyle = 'rgba(140,80,230,.85)'; x.lineWidth = 3; x.beginPath(); x.moveTo(mx, mz); x.lineTo(sel.X, sel.Z); x.stroke(); x.setLineDash([]);
    for (let k = 0; k < 3; k++) { x.save(); x.translate(sel.X, sel.Z); x.rotate(t * (k % 2 ? -1.6 : 1.1) + k); x.beginPath(); x.arc(0, 0, 14 + k * 7, 0, Math.PI * 1.4); x.strokeStyle = ['#7a3ae0', '#b48cff', '#e8d0ff'][k]; x.lineWidth = 3 - k * 0.6; x.stroke(); x.restore(); }
    const g = x.createRadialGradient(sel.X, sel.Z, 0, sel.X, sel.Z, 12); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(180,140,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(sel.X, sel.Z, 12, 0, 7); x.fill();
  }
  x.restore();
}
