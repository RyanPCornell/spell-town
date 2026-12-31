// A spelling round: the word appears for a moment (and is spoken), then hides; you type it.
// Right: a chime, a Lumen, the next word. Wrong: the correct spelling, with your slips underlined,
// and you type it once correctly before moving on (it still counts as missed, and comes back later).
import { G } from './save.js';
import { nextWord, answered, release, isRight, norm } from './words.js';
import { SFX, say, music } from './audio.js';
import { $, el, rich, addCoins, toast, touch, wait } from './ui.js';

export const S = { active: false };
const card = $('#spell'), peekEl = $('.sp-peek'), wordEl = $('.sp-word'), barEl = $('.sp-bar i'), typedEl = $('.sp-typed'), revEl = $('.sp-reveal'), progEl = $('.sp-progress'), titleEl = $('.sp-title'), sceneEl = $('.sp-scene'), hintEl = $('.sp-hint');

// on-screen keyboard
{ const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']; const kb = $('.sp-kb');
  rows.forEach((r, i) => { const d = el('div', 'row'); if (i === 2) d.appendChild(el('button', 'k wide', '⌫')).dataset.k = 'back'; for (const c of r) d.appendChild(el('button', 'k', c)).dataset.k = c; if (i === 2) d.appendChild(el('button', 'k wide', 'Enter')).dataset.k = 'enter'; kb.appendChild(d); });
  const d = el('div', 'row'); [["'", "'"], ['-', '-'], ['space', ' ']].forEach(([lab, k]) => { const b = el('button', 'k' + (k === ' ' ? ' wide' : ''), lab); b.dataset.k = k; if (k === ' ') b.style.maxWidth = '260px', b.style.flex = '4'; d.appendChild(b); }); kb.appendChild(d);
  kb.addEventListener('pointerdown', e => { const b = e.target.closest('.k'); if (!b) return; e.preventDefault(); b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 120); const k = b.dataset.k; handle(k === 'back' ? 'Backspace' : k === 'enter' ? 'Enter' : k); }); }

let typed = '', handler = null;
function handle(k) { if (!handler) return; handler(k); }
addEventListener('keydown', e => { if (!S.active) return; if (e.metaKey || e.ctrlKey) return; const k = e.key;
  if (e.repeat && k !== 'Backspace') { e.preventDefault(); e.stopPropagation(); return; }   // still holding a walking key when the card opened
  if (k === 'Backspace' || k === 'Enter' || k.length === 1) { e.preventDefault(); e.stopPropagation(); handle(k); } else if (k === 'Escape') { e.preventDefault(); handle('Escape'); } }, true);
document.querySelectorAll('.sp-btn').forEach(b => b.addEventListener('click', () => handle('@' + b.dataset.a)));
function show() { typedEl.textContent = typed; }

// underline the letters that went wrong, by lining the two words up
function diff(want, got) { const w = norm(want), g = norm(got); let out = ''; for (let i = 0; i < want.length; i++) { const ch = want[i], bad = norm(ch) !== (g[i] || ''); out += bad ? `<u>${ch}</u>` : ch; } return out; }

// need: only words spelled right count, and the round goes on until there are that many (have = how many already)
// spellRound({ n, title, scene, pay, rate (Lumens a word), art(i, ok), onWord(ok, entry, i), quit: true, stopOnMiss })
export async function spellRound(o) {
  S.active = true; card.classList.add('on'); document.body.classList.add('spelling'); music.duck(true);
  titleEl.innerHTML = rich(o.title || 'Spell!'); sceneEl.innerHTML = o.scene ? rich(o.scene) : '';
  $('.sp-btn[data-a=quit]').style.display = o.quit === false ? 'none' : '';
  const res = { right: 0, missed: 0, quit: false, words: [] }; let streak = 0;
  progEl.innerHTML = ''; const N = o.need || o.n, have = o.have || 0; for (let i = 0; i < N; i++) progEl.appendChild(el('i', o.need && i < have ? 'ok' : ''));
  for (let k = 0; o.need ? have + res.right < o.need : k < o.n; k++) {
    const i = o.need ? have + res.right : k;
    progEl.children[i].classList.add('cur');
    const entry = nextWord(); res.words.push(entry);
    const r = await oneWord(entry, o);
    progEl.children[i].classList.remove('cur');
    if (r === 'quit') { release(entry); res.quit = true; break; }
    if (r || !o.need) progEl.children[i].classList.add(r ? 'ok' : 'no');
    if (r) { res.right++; streak++; if (o.pay !== false) { const x = o.rate || 1; addCoins(x); if (streak % 10 === 0) { addCoins(2 * x); toast(`Ten in a row! <b>+${2 * x}</b> tip`); } } }
    else { res.missed++; streak = 0; }
    o.onWord && o.onWord(r, entry, i);
    if (o.stopOnMiss && !r) break;
  }
  await wait(350);
  card.classList.remove('on'); document.body.classList.remove('spelling'); S.active = false; handler = null; music.duck(false);
  return res;
}

function oneWord(entry, o) {
  return new Promise(resolve => {
    const w = entry.w, peekMode = G.settings.peek;  // 0 = hear only, 1 = peek, 2 = long peek
    typed = ''; show(); typedEl.className = 'sp-typed'; revEl.innerHTML = ''; let phase = 'peek', fixing = false, timer = null;
    wordEl.textContent = w; say(w);
    const hide = () => { if (phase !== 'peek') return; phase = 'type'; peekEl.classList.add('hidden'); hintEl.textContent = 'Now spell it!'; clearInterval(timer); };
    if (peekMode === 0) { peekEl.classList.add('hidden'); wordEl.textContent = '• '.repeat(Math.min(10, w.length)).trim(); phase = 'type'; hintEl.textContent = 'Listen, then spell it!'; }
    else { peekEl.classList.remove('hidden'); hintEl.textContent = 'Remember it!'; const total = (1.8 + w.length * 0.13) * (peekMode === 2 ? 1.7 : 1) * 1000, t0 = performance.now();
      barEl.style.width = '100%'; timer = setInterval(() => { const k = 1 - (performance.now() - t0) / total; barEl.style.width = Math.max(0, k * 100) + '%'; if (k <= 0) hide(); }, 50); }
    handler = k => {
      if (k === '@hear') { say(w, 0.7); return; }
      if (k === '@peek') { if (fixing || peekMode === 0) { say(w, 0.7); return; } phase = 'peek'; peekEl.classList.remove('hidden'); wordEl.textContent = w; hintEl.textContent = 'Remember it!'; const t0 = performance.now(), total = 1800; clearInterval(timer); timer = setInterval(() => { const kk = 1 - (performance.now() - t0) / total; barEl.style.width = Math.max(0, kk * 100) + '%'; if (kk <= 0) hide(); }, 50); return; }
      if (k === '@quit' || k === 'Escape') { if (o.quit === false) return; clearInterval(timer); handler = null; resolve('quit'); return; }
      if (k === 'Backspace') { typed = typed.slice(0, -1); show(); return; }
      if (k === 'Enter') {
        if (!typed.trim()) return;
        if (fixing) { if (isRight(entry, typed)) { typedEl.className = 'sp-typed good'; SFX.right(1); handler = null; setTimeout(() => resolve(false), 650); } else { typedEl.className = 'sp-typed bad'; SFX.wrong(); setTimeout(() => { typed = ''; show(); typedEl.className = 'sp-typed'; }, 500); } return; }
        clearInterval(timer);
        if (isRight(entry, typed)) { typedEl.className = 'sp-typed good'; SFX.right((o._streak = (o._streak || 0) + 1)); answered(entry, true); handler = null; peekEl.classList.remove('hidden'); wordEl.textContent = w; hintEl.textContent = '✓ Spelled!';
          if (o.art) o.art(true, entry); setTimeout(() => resolve(true), 700); }
        else { o._streak = 0; typedEl.className = 'sp-typed bad'; SFX.wrong(); answered(entry, false); say(w, 0.7); peekEl.classList.remove('hidden'); wordEl.textContent = w; hintEl.textContent = 'Not quite!';
          revEl.innerHTML = `It’s spelled <b>${diff(w, typed)}</b>. Type it once, right, to keep going.`; fixing = true; if (o.art) o.art(false, entry);
          setTimeout(() => { typed = ''; show(); typedEl.className = 'sp-typed'; }, 700); }
        return;
      }
      if (k.length === 1) { if (phase === 'peek' && !fixing) hide(); if (typed.length < 40) { typed += k; show(); SFX.key(); } }
    };
  });
}
