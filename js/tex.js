// Procedural textures: every surface is painted in code (no image files), with
// matching normal and roughness maps so the stone, wood and cloth catch light.
import * as THREE from 'three';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }

// tileable value noise
function noiseGrid(n, r) { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); return g; }
function makeNoise(seed) {
  const r = rng(seed), octs = [8, 16, 32, 64].map(n => ({ n, g: noiseGrid(n, r) }));
  const sm = t => t * t * (3 - 2 * t);
  function one(o, u, v) { const n = o.n, x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
    const a = o.g[((y0 % n + n) % n) * n + ((x0 % n + n) % n)], b = o.g[((y0 % n + n) % n) * n + (((x0 + 1) % n + n) % n)];
    const c = o.g[(((y0 + 1) % n + n) % n) * n + ((x0 % n + n) % n)], d = o.g[(((y0 + 1) % n + n) % n) * n + (((x0 + 1) % n + n) % n)];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  return (u, v, lo = 0) => { let s = 0, w = 0.5, t = 0; for (let i = lo; i < octs.length; i++) { s += one(octs[i], u, v) * w; t += w; w *= 0.5; } return s / t; };
}

function toTex(c, srgb, rep) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.repeat.set(rep[0], rep[1]); return t; }

function normalFrom(h, w, ht, strength) {
  const c = cv(w, ht), x = c.getContext('2d'), img = x.createImageData(w, ht), d = img.data;
  const H = (i, j) => h[((j + ht) % ht) * w + ((i + w) % w)];
  for (let j = 0; j < ht; j++) for (let i = 0; i < w; i++) {
    const dx = (H(i + 1, j) - H(i - 1, j)) * strength, dy = (H(i, j + 1) - H(i, j - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), k = (j * w + i) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); return c;
}
function grayFrom(f, w, ht) { const c = cv(w, ht), x = c.getContext('2d'), img = x.createImageData(w, ht), d = img.data; for (let i = 0; i < w * ht; i++) { const v = Math.max(0, Math.min(255, f(i) * 255)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } x.putImageData(img, 0, 0); return c; }
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

// ---------------------------------------------------------------- stone blocks
// kind "wall": ashlar courses; kind "floor": big flagstones in two tones
export function stone(o = {}) {
  const S = o.size || 512, seed = o.seed || 7, r = rng(seed), N = makeNoise(seed + 3);
  const base = hex(o.color || '#8a8078'), base2 = hex(o.color2 || o.color || '#8a8078');
  const h = new Float32Array(S * S), col = new Float32Array(S * S * 3), rough = new Float32Array(S * S);
  const rows = o.rows || 6, rh = S / rows, mortar = o.mortar || 5;
  for (let rI = 0; rI < rows; rI++) {
    let x = (rI % 2) * (o.floor ? S / 4 : 37 + r() * 40);
    const xs = [];
    while (xs.length === 0 || x < (rI % 2) * (o.floor ? S / 4 : 37) + S) { const w = o.floor ? S / 2 : rh * (1.4 + r() * 1.3); xs.push([x, w]); x += w; }
    xs.forEach(([x0, w], k) => {
      const tone = o.floor ? ((rI + k) % 2 ? base2 : base) : base;
      const jit = (r() - 0.5) * (o.jitter || 0.16), hue = (r() - 0.5) * 0.05;
      for (let j = Math.floor(rI * rh); j < Math.floor((rI + 1) * rh); j++) for (let ii = Math.floor(x0); ii < Math.floor(x0 + w); ii++) {
        const i = ((ii % S) + S) % S, ed = Math.min(ii - x0, x0 + w - ii, j - rI * rh, (rI + 1) * rh - j);
        const p = j * S + i, u = i / S, v = j / S, n = N(u, v), fine = N(u * 1.0, v * 1.0, 2);
        let hh;
        if (ed < mortar) { hh = 0.12 + n * 0.08; col[p * 3] = 0.34 + n * 0.1; col[p * 3 + 1] = 0.31 + n * 0.1; col[p * 3 + 2] = 0.28 + n * 0.1; rough[p] = 0.95; }
        else {
          const bev = Math.min(1, (ed - mortar) / (o.bevel || 7)); hh = 0.45 + bev * 0.35 + (n - 0.5) * 0.35 + (fine - 0.5) * 0.2;
          const sh = 1 + jit + (n - 0.5) * 0.35 + (fine - 0.5) * 0.25 - (1 - bev) * 0.15;
          col[p * 3] = tone[0] / 255 * sh * (1 + hue); col[p * 3 + 1] = tone[1] / 255 * sh; col[p * 3 + 2] = tone[2] / 255 * sh * (1 - hue);
          rough[p] = (o.polish ? 0.35 : 0.8) + (fine - 0.5) * 0.3 + (o.polish ? (1 - bev) * 0.3 : 0);
        }
        h[p] = hh;
      }
    });
  }
  // moss / soot / wear in the corners of the wall
  if (o.soot) for (let p = 0; p < S * S; p++) { const i = p % S, j = (p / S) | 0, n = N(i / S * 1, j / S * 1, 0); const s = Math.max(0, n - 0.55) * 1.6; col[p * 3] *= 1 - s; col[p * 3 + 1] *= 1 - s * 0.9; col[p * 3 + 2] *= 1 - s * 0.8; }
  const c = cv(S), x = c.getContext('2d'), img = x.createImageData(S, S);
  for (let p = 0; p < S * S; p++) { img.data[p * 4] = Math.min(255, col[p * 3] * 255); img.data[p * 4 + 1] = Math.min(255, col[p * 3 + 1] * 255); img.data[p * 4 + 2] = Math.min(255, col[p * 3 + 2] * 255); img.data[p * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  return { map: toTex(c, true, o.repeat), normalMap: toTex(normalFrom(h, S, S, o.strength || 6), false, o.repeat), roughnessMap: toTex(grayFrom(i => rough[i], S, S), false, o.repeat) };
}

// ---------------------------------------------------------------- wood planks
export function wood(o = {}) {
  const S = 512, N = makeNoise(o.seed || 11), r = rng(o.seed || 11), base = hex(o.color || '#6b4528');
  const planks = o.planks || 4, pw = S / planks, h = new Float32Array(S * S);
  const c = cv(S), x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, rough = new Float32Array(S * S);
  const offs = Array.from({ length: planks }, () => r()), tones = Array.from({ length: planks }, () => 0.85 + r() * 0.3);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = Math.floor(i / pw), u = i / S, v = (j / S + offs[k]) % 1, edge = Math.min(i % pw, pw - (i % pw));
    const warp = N(u * 0.5, v * 0.25) * 6, ring = Math.sin((u * planks * 7 + warp) * Math.PI * 2) * 0.5 + 0.5, fine = N(u, v * 0.3, 2);
    const knot = Math.max(0, 1 - Math.hypot((u * planks % 1) - 0.5, ((v * 3) % 1) - 0.5) * 7) * (offs[k] > 0.5 ? 1 : 0);
    const sh = tones[k] * (0.78 + ring * 0.18 + fine * 0.18 - knot * 0.5) * (edge < 2 ? 0.45 : 1);
    const p = (j * S + i) * 4; d[p] = Math.min(255, base[0] * sh); d[p + 1] = Math.min(255, base[1] * sh); d[p + 2] = Math.min(255, base[2] * sh); d[p + 3] = 255;
    h[j * S + i] = (edge < 2 ? 0.1 : 0.6) + ring * 0.12 + fine * 0.1; rough[j * S + i] = 0.55 + fine * 0.2 - ring * 0.1;
  }
  x.putImageData(img, 0, 0);
  return { map: toTex(c, true, o.repeat), normalMap: toTex(normalFrom(h, S, S, 3), false, o.repeat), roughnessMap: toTex(grayFrom(i => rough[i], S, S), false, o.repeat) };
}

// ---------------------------------------------------------------- house banners
export const INKS = {
  ember: { name: 'Ember Ink', a: '#8e1b22', b: '#e2a93b', glow: '#ff8a3c' },
  tide: { name: 'Tide Ink', a: '#0f5b63', b: '#c9d6dc', glow: '#4fe0d6' },
  star: { name: 'Starlight Ink', a: '#3b2370', b: '#d9d4f2', glow: '#b48cff' },
  moss: { name: 'Moss Ink', a: '#1f4d2b', b: '#c99a4a', glow: '#8ee07a' },
};
function crest(x, kind, cx, cy, s, col) {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = col; x.strokeStyle = col; x.lineWidth = 3; x.lineJoin = 'round';
  if (kind === 'ember') { // a fire-bunny sitting up, ears tipped with flame
    x.beginPath(); x.ellipse(0, 22, 30, 34, 0, 0, 7); x.fill();                 // body
    x.beginPath(); x.arc(0, -18, 20, 0, 7); x.fill();                            // head
    for (const sx of [-1, 1]) { x.save(); x.translate(sx * 9, -34); x.rotate(sx * 0.22); x.beginPath(); x.ellipse(0, -22, 7, 24, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(-7, -38); x.quadraticCurveTo(-4, -58, 0, -66); x.quadraticCurveTo(3, -56, 8, -60); x.quadraticCurveTo(6, -46, 7, -38); x.fill(); x.restore(); }  // flame tips
    x.beginPath(); x.arc(30, 40, 9, 0, 7); x.fill();                             // tail
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(-7, -20, 3.5, 0, 7); x.fill(); x.beginPath(); x.arc(7, -20, 3.5, 0, 7); x.fill();
    x.beginPath(); x.ellipse(-12, 52, 10, 4, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(12, 52, 10, 4, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
    x.lineWidth = 3; x.beginPath(); x.arc(0, 22, 42, 0.6, Math.PI - 0.6); x.stroke();   // ring of embers below
  } else if (kind === 'tide') { // otter-wave
    for (let k = 0; k < 3; k++) { x.lineWidth = 7; x.beginPath(); const y = -20 + k * 20; x.moveTo(-42, y); for (let t = 0; t <= 84; t += 4) x.lineTo(-42 + t, y + Math.sin(t / 84 * Math.PI * 2 + k) * 9); x.stroke(); }
    x.beginPath(); x.arc(0, -44, 12, 0, 7); x.fill(); x.beginPath(); x.arc(-9, -54, 4, 0, 7); x.arc(9, -54, 4, 0, 7); x.fill();
  } else if (kind === 'star') { // luna moth
    for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(0, -10); x.bezierCurveTo(sx * 50, -60, sx * 58, -6, sx * 6, 0); x.fill(); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(sx * 40, 10, sx * 30, 52, sx * 8, 56); x.lineTo(0, 6); x.fill(); }
    x.globalCompositeOperation = 'destination-out'; for (const sx of [-1, 1]) { x.beginPath(); x.arc(sx * 26, -22, 7, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over';
    x.fillRect(-3, -18, 6, 46); x.lineWidth = 2; x.beginPath(); x.moveTo(0, -18); x.quadraticCurveTo(-10, -36, -16, -40); x.moveTo(0, -18); x.quadraticCurveTo(10, -36, 16, -40); x.stroke();
  } else { // stag beetle on an oak leaf
    x.beginPath(); x.ellipse(0, 10, 20, 30, 0, 0, 7); x.fill(); x.beginPath(); x.arc(0, -26, 12, 0, 7); x.fill();
    x.lineWidth = 5; for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(sx * 6, -34); x.quadraticCurveTo(sx * 26, -50, sx * 10, -62); x.stroke(); for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(sx * 16, -2 + k * 14); x.lineTo(sx * 36, -10 + k * 18); x.stroke(); } }
  }
  x.restore();
}
export function banner(kind) {
  const I = INKS[kind], W = 256, H = 640, c = cv(W, H), x = c.getContext('2d'), N = makeNoise(kind.length * 13);
  x.fillStyle = I.a; x.fillRect(0, 0, W, H);
  // damask weave
  const img = x.getImageData(0, 0, W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = (j * W + i) * 4, n = N(i / W, j / H, 1), weave = ((i + j) % 4 < 2 ? 1.04 : 0.96); for (let k = 0; k < 3; k++) img.data[p + k] *= (0.82 + n * 0.32) * weave; } x.putImageData(img, 0, 0);
  x.strokeStyle = I.b; x.lineWidth = 10; x.strokeRect(16, 16, W - 32, H - 120); x.lineWidth = 3; x.strokeRect(30, 30, W - 60, H - 148);
  // swallowtail bottom
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, H); x.lineTo(W / 2, H - 90); x.lineTo(W, H); x.fill(); x.globalCompositeOperation = 'source-over';
  x.strokeStyle = I.b; x.lineWidth = 8; x.beginPath(); x.moveTo(16, H - 104); x.lineTo(W / 2, H - 100 - 60); x.lineTo(W - 16, H - 104); x.stroke();
  x.fillStyle = I.b; x.beginPath(); x.moveTo(W / 2, 90); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.lineTo(W / 2 + Math.sin(a) * 88, 230 + Math.cos(a) * -100); } x.closePath(); x.globalAlpha = 0.18; x.fill(); x.globalAlpha = 1;
  crest(x, kind, W / 2, 230, 1.55, I.b);
  x.font = '600 30px "Cinzel", Georgia, serif'; x.textAlign = 'center'; x.fillText(I.name.split(' ')[0].toUpperCase(), W / 2, 400); x.font = 'italic 22px Georgia, serif'; x.fillText('Ink', W / 2, 432);
  return toTex(c, true);
}

// ---------------------------------------------------------------- stained glass
export function stainedGlass(o = {}) {
  const W = 256, H = 512, c = cv(W, H), x = c.getContext('2d'), r = rng(o.seed || 5);
  const pal = o.palette || ['#2a4fb8', '#7a2fb0', '#1f8fa8', '#c8a23a', '#b8324a', '#3a9a5a', '#2a3a90'];
  x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
  const cols = 4, rowsN = 10;
  for (let j = 0; j < rowsN; j++) for (let i = 0; i < cols; i++) {
    const cx = (i + 0.5) * W / cols, cy = (j + 0.5) * H / rowsN; const g = x.createRadialGradient(cx, cy, 2, cx, cy, 60); const cc = pal[Math.floor(r() * pal.length)];
    g.addColorStop(0, '#fff8e0'); g.addColorStop(0.25, cc); g.addColorStop(1, cc); x.fillStyle = g;
    x.beginPath(); x.moveTo(i * W / cols + 3 + r() * 6, j * H / rowsN + 3); x.lineTo((i + 1) * W / cols - 3, j * H / rowsN + 3 + r() * 8); x.lineTo((i + 1) * W / cols - 3 - r() * 6, (j + 1) * H / rowsN - 3); x.lineTo(i * W / cols + 3, (j + 1) * H / rowsN - 3 - r() * 8); x.closePath(); x.fill();
  }
  // a central figure: a quill inside a circle
  x.fillStyle = '#111'; x.beginPath(); x.arc(W / 2, H * 0.42, 70, 0, 7); x.fill();
  const g = x.createRadialGradient(W / 2, H * 0.42, 5, W / 2, H * 0.42, 66); g.addColorStop(0, '#fff6d0'); g.addColorStop(0.5, o.center || '#e8b84a'); g.addColorStop(1, '#8a4a1a'); x.fillStyle = g; x.beginPath(); x.arc(W / 2, H * 0.42, 62, 0, 7); x.fill();
  x.fillStyle = '#111'; x.save(); x.translate(W / 2, H * 0.42); x.rotate(-0.6); x.beginPath(); x.moveTo(0, -56); x.bezierCurveTo(22, -30, 16, 20, 0, 50); x.bezierCurveTo(-16, 20, -22, -30, 0, -56); x.fill(); x.restore();
  x.fillStyle = '#f4ead0'; x.save(); x.translate(W / 2, H * 0.42); x.rotate(-0.6); x.beginPath(); x.moveTo(0, -48); x.bezierCurveTo(16, -26, 11, 16, 0, 42); x.bezierCurveTo(-11, 16, -16, -26, 0, -48); x.fill(); x.restore();
  x.strokeStyle = '#151515'; x.lineWidth = 5; x.strokeRect(2, 2, W - 4, H - 4);
  return toTex(c, true);
}

export function roseWindow() {
  const S = 1024, c = cv(S), x = c.getContext('2d'), cx = S / 2, R = S / 2 - 8;
  x.fillStyle = '#0c0c10'; x.fillRect(0, 0, S, S);
  const rings = [[R, R * 0.72, 24, ['#2448c0', '#7b2ab8', '#1a8aa6']], [R * 0.7, R * 0.42, 16, ['#c8962a', '#b8304a', '#2a9a62']], [R * 0.4, R * 0.18, 8, ['#4a6ae8', '#a63ae0']]];
  rings.forEach(([ro, ri, n, pal]) => { for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2, cc = pal[k % pal.length];
    const g = x.createRadialGradient(cx + Math.cos(am) * (ro + ri) / 2, cx + Math.sin(am) * (ro + ri) / 2, 4, cx + Math.cos(am) * (ro + ri) / 2, cx + Math.sin(am) * (ro + ri) / 2, (ro - ri)); g.addColorStop(0, '#fff6dc'); g.addColorStop(0.35, cc); g.addColorStop(1, cc);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cx, ro - 6, a0 + 0.02, a1 - 0.02); x.arc(cx, cx, ri + 6, a1 - 0.02, a0 + 0.02, true); x.closePath(); x.fill();
    // petal tracery
    x.strokeStyle = '#0c0c10'; x.lineWidth = 6; x.beginPath(); x.arc(cx + Math.cos(am) * (ro + ri) / 2, cx + Math.sin(am) * (ro + ri) / 2, (ro - ri) * 0.3, 0, 7); x.stroke(); } });
  const g = x.createRadialGradient(cx, cx, 4, cx, cx, R * 0.18); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#ffe9a8'); g.addColorStop(1, '#e0a030'); x.fillStyle = g; x.beginPath(); x.arc(cx, cx, R * 0.17, 0, 7); x.fill();
  x.strokeStyle = '#0c0c10'; x.lineWidth = 14; [R, R * 0.71, R * 0.41, R * 0.18].forEach(rr => { x.beginPath(); x.arc(cx, cx, rr, 0, 7); x.stroke(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- small helpers
export function glowSprite(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,220,150,0.5)') {
  const S = 128, c = cv(S), x = c.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner); g.addColorStop(0.25, mid); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); return new THREE.CanvasTexture(c);
}
export function carpet() {
  const W = 256, H = 1024, c = cv(W, H), x = c.getContext('2d'), N = makeNoise(41);
  x.fillStyle = '#5a1420'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#c9963a'; x.lineWidth = 8; x.strokeRect(14, -10, W - 28, H + 20); x.lineWidth = 3; x.strokeRect(28, -10, W - 56, H + 20);
  x.fillStyle = '#c9963a'; for (let y = 60; y < H; y += 128) { x.save(); x.translate(W / 2, y); x.rotate(Math.PI / 4); x.strokeStyle = '#c9963a'; x.lineWidth = 4; x.strokeRect(-26, -26, 52, 52); x.restore(); x.beginPath(); x.arc(W / 2, y, 8, 0, 7); x.fill(); }
  const img = x.getImageData(0, 0, W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = (j * W + i) * 4, n = 0.8 + N(i / W, j / H * 4 % 1, 2) * 0.35; img.data[p] *= n; img.data[p + 1] *= n; img.data[p + 2] *= n; } x.putImageData(img, 0, 0);
  return toTex(c, true);
}
export function runeRing(words, color = '#ffe8a8') {
  const S = 1024, c = cv(S), x = c.getContext('2d'), cx = S / 2;
  x.strokeStyle = color; x.fillStyle = color; x.shadowColor = color; x.shadowBlur = 18;
  [0.48, 0.44, 0.3, 0.27].forEach((r, i) => { x.lineWidth = i % 2 ? 3 : 7; x.beginPath(); x.arc(cx, cx, r * S, 0, 7); x.stroke(); });
  const text = (words.join(' ✦ ').toUpperCase() + ' ✦ ').repeat(3), n = Math.min(text.length, 120);
  x.font = '600 34px "Cinzel", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; x.save(); x.translate(cx + Math.cos(a) * 0.37 * S, cx + Math.sin(a) * 0.37 * S); x.rotate(a + Math.PI / 2); x.fillText(text[k], 0, 0); x.restore(); }
  // the heart of the ring: the alphabet in a wheel around an eight-rayed sparkle (a speller's emblem)
  x.font = '600 30px "Cinzel", Georgia, serif'; const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2 - Math.PI / 2; x.save(); x.translate(cx + Math.cos(a) * 0.225 * S, cx + Math.sin(a) * 0.225 * S); x.rotate(a + Math.PI / 2); x.fillText(AB[k], 0, 0); x.restore(); }
  for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * 0.185 * S, cx + Math.sin(a) * 0.185 * S, 2.5, 0, 7); x.fill(); }
  x.lineWidth = 3; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 - Math.PI / 2, L = (k % 2 ? 0.09 : 0.16) * S, w = (k % 2 ? 0.018 : 0.028) * S; x.save(); x.translate(cx, cx); x.rotate(a);
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.35, -w, L, 0); x.quadraticCurveTo(L * 0.35, w, 0, 0); x.globalAlpha = k % 2 ? 0.55 : 0.8; x.fill(); x.globalAlpha = 1; x.stroke(); x.restore(); }
  x.beginPath(); x.arc(cx, cx, 0.035 * S, 0, 7); x.fill();
  return new THREE.CanvasTexture(c);
}
const glyphCache = {};
export function glyph(ch) {
  if (glyphCache[ch]) return glyphCache[ch];
  const S = 128, c = cv(S), x = c.getContext('2d'); x.font = '700 92px "Cinzel", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = '#fff'; x.shadowBlur = 16; x.fillStyle = '#fff'; x.fillText(ch.toUpperCase(), S / 2, S / 2 + 4);
  return (glyphCache[ch] = new THREE.CanvasTexture(c));
}
export function stripes(a, b, n = 8) { const c = cv(64, 256), x = c.getContext('2d'); for (let k = 0; k < n; k++) { x.fillStyle = k % 2 ? b : a; x.fillRect(0, k * 256 / n, 64, 256 / n); } return toTex(c, true); }
