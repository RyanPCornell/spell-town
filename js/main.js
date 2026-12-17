// Spell Town: boot, the title, the creator, and the main loop.
import * as THREE from 'three';
import { makeEngine } from './engine.js';
import { G, load, save, hasSave, wipe } from './save.js';
import { initWords } from './words.js';
import { buildWorld } from './world.js';
import { makeAvatar, dress } from './look.js';
import { makePlayer, keys } from './player.js';
import { runCreator } from './creator.js';
import { ITEMS } from './items.js';
import { $, refreshHUD, setPlace, touch, fade, panelOpen, toast } from './ui.js';
import { music, ac } from './audio.js';
import { S as SPELL } from './spell.js';
import * as GAME from './game.js';
import { loadSculptCache } from './sculpt.js';

load(); initWords();
const sculptReady = loadSculptCache().catch(() => 0);
const E = makeEngine($('#c'));
window.__E = E;
const bar = $('.ld-bar i'), msg = $('.ld-msg');
const W = await buildWorld(E, (k, m) => { bar.style.width = (k * 100) + '%'; if (m) msg.textContent = m; await0(); });
function await0() {}
window.__W = W;
bar.style.width = '100%';

// a slow drift over the town behind the title
let titleCam = true;
E.onUpdate((dt, t) => { if (!titleCam) return; const a = t * 0.05; E.camera.position.set(Math.sin(a) * 70, 34 + Math.sin(t * 0.1) * 6, Math.cos(a) * 70); E.camera.lookAt(0, 12, 0); W.update(dt, t, E.camera.position.clone().setY(0)); });
$('#loading').classList.add('gone');
const firstTap = () => { ac(); music.start(); removeEventListener('pointerdown', firstTap); removeEventListener('keydown', firstTap); };
addEventListener('pointerdown', firstTap); addEventListener('keydown', firstTap);
music.cue('theme');

async function begin(isNew) {
  if (isNew) { wipe(); initWords(); }
  if (!G.look) { titleCam = false; await runCreator(E, W); }
  await fade(true); titleCam = false;
  await sculptReady;
  const av = await makeAvatar(G.look); av.userData.look = Object.assign({}, G.look);
  dress(av, G.equip, ITEMS, E.scene);
  const P = makePlayer(E, W, av); window.__P = P; import('./shop.js').then(m => window.__S = m); import('./save.js').then(m => window.__SV = m);
  await GAME.start(E, W, P);
  $('#hud').classList.remove('hide'); refreshHUD();
  E.onUpdate((dt, t) => { W.update(dt, t, P.pos); P.update(dt, t); GAME.update(dt, t); });
  await fade(false);
  GAME.afterStart();
}
const title = $('#title'), btns = $('.ti-btns');
if (hasSave()) btns.innerHTML = `<button class="btn" id="tContinue">Continue as ${G.name}</button><button class="btn ghost" id="tNew">New Speller</button>`;
else btns.innerHTML = `<button class="btn" id="tNew">Begin</button>`;
title.classList.remove('hide');
const go = async isNew => { title.classList.add('gone'); try { await begin(isNew); window.__started = true; } catch (e) { console.error(e); window.__crash && window.__crash('Spell Town could not start.', e); } };
$('#tContinue') && ($('#tContinue').onclick = () => go(false));
$('#tNew').onclick = async () => { if (hasSave() && !confirm('Start a brand-new speller? Your saved game will be erased.')) return; go(true); };
