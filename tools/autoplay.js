// Test helper (never loaded by the game): plays one side quest from start to end the way a child would:
// taps 🌀 on the compass, spells the words, walks through, picks things up, talks. Read AP.log while it runs.
import * as Q from '../js/quests.js'; import { QUESTS } from '../js/questdata.js'; import { G } from '../js/save.js'; import * as H from './devhelpers.js';
const zz = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s), key = (c, on = true) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c }));
export const AP = { log: [], done: false, stop: false }; window.AP = AP;
const say = (...a) => AP.log.push(a.join(' '));
export async function play(qid, { portals = true, max = 400 } = {}) {
  AP.log = []; AP.done = false; AP.stop = false; const run = AP.run = (AP.run || 0) + 1; const P = window.__P, W = window.__W; let last = '', trip = 0, lost = 0;
  if (!G.quests[qid]) await Q.startQuest(qid); G.track = qid; Q.refresh();
  for (let n = 0; n < max * 5 && !AP.stop && AP.run === run; n++) { await zz(120);
    const st = G.quests[qid]; if (st && st.done && !$('#talk.on') && !document.body.classList.contains('cine')) { say('DONE', G.coins); break; }
    const k = st ? st.step + '/' + (st.got || []).length : '?'; if (k !== last) { last = k; say('step', k, '·', st && QUESTS[qid].steps[st.step] ? QUESTS[qid].steps[st.step].t : ''); }
    if (document.body.classList.contains('spelling') && $('.sp-word')) { await H.typeWord(); await zz(1100); continue; }
    if ($('#talk.on')) { const b = $('.tk-choices button'); b ? b.click() : $('#talk').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); continue; }
    if (document.body.classList.contains('cine') || P.locked) continue;
    const yes = [...document.querySelectorAll('button')].find(b => /Open a portal$/.test(b.textContent) && b.offsetParent); if (yes) { yes.click(); await zz(700); continue; }
    const c = $('#cPortal'); if (portals && c && c.classList.contains('on') && c.offsetParent) { const a = P.pos.clone(); say('portal →', $('#compassText').textContent); c.click(); trip++; await zz(600);
      const y = [...document.querySelectorAll('button')].find(b => /Open a portal$/.test(b.textContent) && b.offsetParent); if (!y) { say('!! no ask'); await zz(1500); continue; } y.click(); await zz(900);
      let w = 0; while (document.body.classList.contains('spelling') || !w) { if ($('.sp-word') && document.body.classList.contains('spelling')) { await H.typeWord(); w++; await zz(1100); } else await zz(200); if (w > 14) break; }
      await zz(4200); key('KeyW'); const t0 = Date.now(); while (Math.hypot(P.pos.x - a.x, P.pos.z - a.z) < 14 && Date.now() - t0 < 9000) await zz(60); key('KeyW', false); await zz(1800);
      const tg = Q.targetOf(qid); say('  words', w, 'at', P.pos.x.toFixed(0), P.pos.y.toFixed(1), P.pos.z.toFixed(0), 'target', tg ? Math.hypot(tg.x - P.pos.x, tg.z - P.pos.z).toFixed(0) + ' m off' : '-'); continue; }
    if (W.inside) { await H.out(); continue; }
    const tg = Q.targetOf(qid); if (!tg) { if (++lost > 20) { say('no target'); break; } continue; } lost = 0;
    const d = Math.hypot(tg.x - P.pos.x, tg.z - P.pos.z);       // a short walk, done in one hop (tools/reach.js checks it can really be walked)
    if (d > 1.7) { const r = Math.min(d, QUESTS[qid].steps[st.step].t === 'collect' ? 0.4 : 1.6), sky = (tg.y || 0) > 40 || P.pos.y > 50; P.pos.x = tg.x + (P.pos.x - tg.x) / d * r; P.pos.z = tg.z + (P.pos.z - tg.z) / d * r; P.pos.y = W.groundAt(P.pos.x, P.pos.z, sky ? 300 : 50); const wa = W.waterAt(P.pos.x, P.pos.z); if (wa !== null && P.pos.y < wa) P.pos.y = wa - 1.15; }
    if (QUESTS[qid].steps[st.step].t === 'collect') { await zz(350); continue; } await zz(950); if (W.inside) { await H.out(); continue; } key('KeyE'); await zz(120); key('KeyE', false); }
  say('trips', trip); AP.done = true; return AP.log;
}
