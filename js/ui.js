// Small pieces of interface shared by everything: toasts, banners, the side panel, coins, fades, the
// on-screen joystick, and the rich-text helper that colours spelling-bee words.
import { G, save } from './save.js';
import { SFX } from './audio.js';
import { BEESET, norm, spelledCount } from './words.js';

export const $ = s => document.querySelector(s);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (touch) document.body.classList.add('touch');

// {word} marks a spelling-bee word: it is shown in its own colour. *text* is gold emphasis. Unknown {words} show plain (and warn).
export function rich(s) {
  return String(s).replace(/\{([^}]+)\}/g, (m, w) => { if (!BEESET.has(norm(w))) console.warn('not a bee word:', w); return BEESET.has(norm(w)) ? `<b class="bee">${w}</b>` : w; })
    .replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\b_([^_]+)_\b/g, '<i>$1</i>');
}
export const plainText = s => String(s).replace(/[{}*]/g, '');

export function toast(html, ms = 3200) { const t = el('div', 'toast', rich(html)); $('#toasts').appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 600); }, ms); }
let bt = 0;
export function banner(title, sub = '', col = '#ffd977', ms = 2600) { const b = $('#banner'); b.style.setProperty('--c', col); b.innerHTML = (sub ? `<small>${sub}</small>` : '') + title; b.classList.add('show'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('show'), ms); }
export function fade(on) { $('#fade').classList.toggle('on', on); return new Promise(r => setTimeout(r, 650)); }
export const wait = ms => new Promise(r => setTimeout(r, ms));

export function refreshHUD() { $('#coins b').textContent = G.coins; $('#wordsDone b').textContent = spelledCount(); }
export function addCoins(n, why) {
  if (!n) return; G.coins += n; if (n > 0) G.stats.earned = (G.stats.earned || 0) + n; else G.stats.spent = (G.stats.spent || 0) - n;
  refreshHUD(); const c = $('#coins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); if (n > 0) SFX.coin(); save();
  if (why) toast(`${n > 0 ? '+' : ''}${n} <span class="lumen" style="width:16px;height:16px;vertical-align:-2px"></span> ${why}`);
}
export function setPlace(name) { const p = $('#place'); if (p.textContent === name) return; p.style.opacity = 0; setTimeout(() => { p.textContent = name; p.style.opacity = 1; }, 300); }
export function setObjective(html) { $('#objective').innerHTML = html ? rich(html) : ''; }

// ---------------------------------------------------------------- the big panel (shops, bag, map...)
let onClose = null;
export function openPanel(html, o = {}) {
  const p = $('#panel'); p.classList.toggle('side', !!o.side); p.classList.toggle('portal', !!o.portal); p.classList.add('on'); $('.pn-body').innerHTML = html; $('.pn-body').scrollTop = 0; onClose = o.onClose || null;
  document.body.classList.add('paneled'); SFX.open(); return $('.pn-body');
}
export function closePanel() { const p = $('#panel'); if (!p.classList.contains('on')) return; p.classList.remove('on'); document.body.classList.remove('paneled'); SFX.close(); const f = onClose; onClose = null; f && f(); }
export const panelOpen = () => $('#panel').classList.contains('on');
$('.pn-x').addEventListener('click', closePanel);
$('#panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel') closePanel(); });

// ---------------------------------------------------------------- confirm / choose (small dialog inside the panel)
export function ask(title, text, buttons) {
  return new Promise(res => { const b = openPanel(`<h2>${title}</h2><p>${rich(text)}</p><div class="row2" style="margin-top:16px">${buttons.map((x, i) => `<button class="btn ${i ? 'ghost' : ''}" data-i="${i}">${x}</button>`).join('')}</div>`, { onClose: () => res(-1) });
    b.querySelectorAll('button[data-i]').forEach(x => x.onclick = () => { const i = +x.dataset.i; onClose = null; closePanel(); res(i); }); });
}

// ---------------------------------------------------------------- arrow buttons (touch): ▲▼ walk, ◀▶ turn
export const pad = { f: 0, t: 0 };
export function setPadMode(on) { document.body.classList.toggle('arrows', !!on); }
{
  const held = new Map(), sum = () => { pad.f = 0; pad.t = 0; for (const d of held.values()) { if (d === 'f') pad.f += 1; if (d === 'b') pad.f -= 1; if (d === 'l') pad.t -= 1; if (d === 'r') pad.t += 1; } };
  document.querySelectorAll('#dpad button').forEach(b => {
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} held.set(e.pointerId, b.dataset.d); b.classList.add('on'); sum(); });
    const up = e => { if (!held.has(e.pointerId)) return; held.delete(e.pointerId); if (![...held.values()].includes(b.dataset.d)) b.classList.remove('on'); sum(); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault());
  });
  addEventListener('blur', () => { held.clear(); sum(); document.querySelectorAll('#dpad .on').forEach(b => b.classList.remove('on')); });
}
// ---------------------------------------------------------------- joystick (touch)
export const stick = { x: 0, y: 0, on: false };
{
  const s = $('#stick'), k = $('#knob'); let id = null, cx = 0, cy = 0;
  s.addEventListener('pointerdown', e => { id = e.pointerId; const r = s.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; s.setPointerCapture(id); move(e); stick.on = true; });
  const move = e => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), m = 55; if (d > m) { dx *= m / d; dy *= m / d; } k.style.transform = `translate(${dx}px,${dy}px)`; stick.x = dx / m; stick.y = dy / m; };
  s.addEventListener('pointermove', move);
  const up = e => { if (e.pointerId !== id) return; id = null; k.style.transform = ''; stick.x = stick.y = 0; stick.on = false; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);   // (on the window: a spelling card can hide the stick mid-press)
}
