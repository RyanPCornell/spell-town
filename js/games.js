// Toys and little games: kites, balls, bubbles, fireworks, fishing, a treasure hunt, the broom race,
// the gargoyle's word game, a puzzle box, stargazing, a camera...
import * as THREE from 'three';
import { G, save } from './save.js';
import { ITEMS, plain } from './items.js';
import { spellRound } from './spell.js';
import { ALL, has, nextWord, release, norm, LEVEL_NAME } from './words.js';
import { $, el, rich, toast, banner, wait, openPanel, closePanel, addCoins, fade } from './ui.js';
import { SFX, music } from './audio.js';
import { burst, bubbles, rocket, pickup, beacon, every, flash, Lamp } from './fx.js';
import { NPCS, npcRoot } from './npcs.js';
import { give } from './shop.js';
import { glowTex } from './build.js';

let E, W, P, Q; const GAMES = {};
export function initGames(e, w, p, q) { E = e; W = w; P = p; Q = q; return GAMES; }

// ---------------------------------------------------------------- toys
export async function useToy(it) {
  const u = it.use;
  if (u === 'kite') return toggleFloater('kite', makeKite);
  if (u === 'zeppelin') return toggleFloater('zeppelin', makeZeppelin);
  if (u === 'drawing') { (await import('./causes.js')).showDrawing(); return; }
  if (u === 'slate') { (await import('./giving.js')).showSlate(); return; }
  if (u === 'bubbles') { bubbles(P.pos, 22); SFX.pop(); return; }
  if (u === 'kazoo') { SFX.kazoo(); lookAtMe(); toast(it.id === 't_sousaphone' ? 'BWAAAMP. Every window on the street rattles.' : 'Bzzz-bzz-bzzzz! Heads turn all down the street.'); return; }
  if (u === 'tune') { SFX.tune(); lookAtMe(); burst(new THREE.Vector3(P.pos.x, P.pos.y + 2, P.pos.z), ['#ffd977', '#8fdcff', '#ff9ac0'], 30, 2, 1.6, 0.4, -1.5); return; }
  if (u === 'dance') { danceParty(); return; }
  if (u === 'ball') { kickBall(); return; }
  if (u === 'kaleido') { kaleido(); return; }
  if (u === 'snow') { snowfall(); return; }
  if (u === 'sparkler') { P.effect('sparkle', 25, 'Sparkler'); P.effect('rainbow', 25, 'Sparkler trail'); SFX.pop(); return; }
  if (u === 'firework') return fireworks(it);
  if (u === 'fish') return fish(it);
  if (u === 'treasure') return treasure();
  if (u === 'ghostlantern') return ghost();
  if (u === 'fireflies') return fireflies();
  if (u === 'chess') return gargoyle();
  if (u === 'dice') return dice();
  if (u === 'camera') return photo();
  if (u === 'spyglass') return spyglass();
  if (u === 'stars') return stars();
  if (u === 'puzzle') return puzzle();
  if (u === 'lore') return lore();
  if (u === 'lexicon') return lexicon();
  if (u === 'race') { if (Math.hypot(150 - P.pos.x, 100 - P.pos.z) > 30) { toast('The Broom Race Rings are over Barnaby Meadows, east of town. Go there and try again!'); return; } return GAMES.race(false); }
  toast(`${it.icon} ${plain(it.name)}!`);
}
function lookAtMe() { for (const id in NPCS) { const n = NPCS[id], r = npcRoot(id); if (!r || Math.hypot(n.x - P.pos.x, n.z - P.pos.z) > 25) continue; n.pause = 4; r.userData.A.gesture = 'wave'; setTimeout(() => { r.userData.A.gesture = null; }, 1800); } }
function danceParty() { const A = P.avatar.userData.A; A.dance = true; SFX.tune(); const near = [];
  for (const id in NPCS) { const n = NPCS[id], r = npcRoot(id); if (!r || Math.hypot(n.x - P.pos.x, n.z - P.pos.z) > 18) continue; r.userData.A.act = 'Dance_Loop'; near.push(r); }
  toast(near.length ? `Everyone nearby starts dancing! (${near.length})` : 'You dance! (Nobody is close enough to join in.)'); setTimeout(() => { near.forEach(r => { r.userData.A.act = null; }); A.dance = false; }, 7000); }

// things that float over your head
const floaters = {};
function toggleFloater(k, make) { if (floaters[k]) { floaters[k].removeFromParent(); floaters[k] = null; return; } const o = make(); E.scene.add(o); floaters[k] = o; SFX.whoosh(); const at = new THREE.Vector3();
  every((dt, t) => { if (!o.parent) return false; at.set(P.pos.x - Math.sin(P.yaw) * (k === 'kite' ? 7 : 0), P.pos.y + (k === 'kite' ? 9 : 4) + Math.sin(t) * 0.6, P.pos.z - Math.cos(P.yaw) * (k === 'kite' ? 7 : 0));
    if (k === 'zeppelin') { at.x += Math.cos(t * 0.8) * 3; at.z += Math.sin(t * 0.8) * 3; o.rotation.y = -t * 0.8; } else { o.rotation.y = P.yaw; o.rotation.z = Math.sin(t * 2) * 0.3; }
    o.position.lerp(at, Math.min(1, dt * 2)); if (o.line) { const p = o.line.geometry.attributes.position; p.setXYZ(0, 0, 0, 0); o.worldToLocal(at.set(P.pos.x, P.pos.y + 1.2, P.pos.z)); p.setXYZ(1, at.x, at.y, at.z); p.needsUpdate = true; } }); }
function makeKite() { const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(0, 1.2); s.lineTo(0.8, 0); s.lineTo(0, -1.6); s.lineTo(-0.8, 0); s.lineTo(0, 1.2);
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: '#d83a3a', side: THREE.DoubleSide, emissive: '#601010' })));
  for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), new THREE.MeshStandardMaterial({ color: k % 2 ? '#ffd040' : '#d83a3a', emissive: '#402000' })); b.position.set(0, -1.8 - k * 0.45, 0); g.add(b); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); g.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#f0e8d0' })); g.line.frustumCulled = false; g.add(g.line); return g; }
function makeZeppelin() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), new THREE.MeshStandardMaterial({ color: '#c8a0ff', emissive: '#30104a' })); b.scale.set(2.2, 1, 1); g.add(b);
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.25), new THREE.MeshStandardMaterial({ color: '#6a4a2a' })); c.position.y = -0.6; g.add(c);
  const l = new Lamp('#ffd890', 2, 6); l.position.y = -0.7; g.add(l); return g; }

function kickBall() {
  if (GAMES.ball) { GAMES.ball.removeFromParent(); }
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 14), new THREE.MeshStandardMaterial({ color: '#ff5a7a', emissive: '#501020', roughness: 0.4 })); b.castShadow = true;
  b.position.set(P.pos.x + Math.sin(P.yaw) * 1.5, P.pos.y + 1, P.pos.z + Math.cos(P.yaw) * 1.5); E.scene.add(b); GAMES.ball = b; const v = new THREE.Vector3(Math.sin(P.yaw) * 4, 3, Math.cos(P.yaw) * 4);
  toast('Run into the ball to kick it!'); let life = 120;
  every(dt => { if (!b.parent) return false; life -= dt; if (life < 0) { b.removeFromParent(); return false; }
    v.y -= 14 * dt; b.position.addScaledVector(v, dt); const g = W.groundAt(b.position.x, b.position.z, b.position.y + 0.5) + 0.35;
    if (b.position.y < g) { b.position.y = g; v.y = Math.abs(v.y) * 0.6; if (v.y < 0.6) v.y = 0; v.x *= 0.96; v.z *= 0.96; }
    const q = { x: b.position.x, z: b.position.z }; W.collide(q, 0.35, b.position.y); if (q.x !== b.position.x) v.x *= -0.8; if (q.z !== b.position.z) v.z *= -0.8; b.position.x = q.x; b.position.z = q.z;
    const dx = b.position.x - P.pos.x, dz = b.position.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 0.9 && Math.abs(b.position.y - P.pos.y) < 1.5) { const k = 6 + P.speed; v.set(dx / d * k, 4 + P.speed * 0.3, dz / d * k); SFX.pop(); }
    b.rotation.x += v.z * dt * 2; b.rotation.z -= v.x * dt * 2; });
}
function kaleido() { const c = E.renderer.domElement; let t = 0; toast('The whole town turns into patterns!'); every(dt => { t += dt; c.style.filter = t < 20 ? `hue-rotate(${t * 90}deg) saturate(1.6)` : ''; if (t >= 20) return false; }); }
function snowfall() { const n = 600, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 40; p[i * 3 + 1] = Math.random() * 20; p[i * 3 + 2] = (Math.random() - 0.5) * 40; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const s = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.25, map: glowTex(), color: '#ffffff', transparent: true, depthWrite: false })); s.frustumCulled = false; E.scene.add(s); let t = 0; toast('It is snowing! Just here. Just for you.');
  every((dt, tt) => { t += dt; s.position.set(P.pos.x, P.pos.y, P.pos.z); for (let i = 0; i < n; i++) { p[i * 3 + 1] -= dt * (1 + (i % 5) * 0.3); p[i * 3] += Math.sin(tt + i) * dt * 0.3; if (p[i * 3 + 1] < -1) p[i * 3 + 1] = 20; } geo.attributes.position.needsUpdate = true; s.material.opacity = Math.min(1, (45 - t) / 3); if (t > 45) { s.removeFromParent(); return false; } }); }

// ---------------------------------------------------------------- fireworks
async function fireworks(it) {
  const at = new THREE.Vector3(P.pos.x + Math.sin(P.yaw) * 3, P.pos.y + 0.5, P.pos.z + Math.cos(P.yaw) * 3), n = [1, 1, 1, 3, 1, 20, 30][it.size] || 1;
  SFX.whoosh();
  if (it.size === 4) { rocket(at, 38, 2, pos => { const name = (G.name || 'Spell Town').toUpperCase(); skyWord(name, pos); SFX.boom(); }); }
  else for (let i = 0; i < n; i++) setTimeout(() => { rocket(at, 30 + Math.random() * 20 + it.size * 3, i); setTimeout(() => SFX.boom(), 1400); }, i * (n > 5 ? 260 : 400));
  lookAtMe(); Q.event('firework');
}
function skyWord(text, pos) { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 150px "Cinzel Decorative", Cinzel, serif'; x.shadowColor = '#ffb040'; x.shadowBlur = 40; x.fillStyle = '#fff4c0'; x.fillText(text, 512, 130);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.set(28, 7, 1); s.position.copy(pos); E.scene.add(s); let k = 0;
  every(dt => { k += dt; s.material.opacity = Math.min(1, k * 2) * Math.max(0, 1 - (k - 4) / 2); s.position.y -= dt * 0.6; if (k > 6) { s.removeFromParent(); return false; } }); }

// ---------------------------------------------------------------- fishing
const FISH = [
  ['Lantern Minnow', '🐟', 1, 'It glows faintly, like a tiny candle.'], ['Mudwhisker Carp', '🐠', 1, 'It looks grumpy. It is not. That is just its face.'], ['Silver {Sprite}', '🐟', 1, 'Quick, bright and very {elusive}.'],
  ['Inkfin', '🐡', 2, 'Squirts a little ink when surprised. Writes the word “rude”.'], ['Ballad Bass', '🐟', 2, 'It hums a {ballad} while you hold it.'], ['Azure Trout', '🐠', 2, 'As blue as an {azure} summer sky.'],
  ['{Octopus} of Many Letters', '🐙', 3, 'Each arm holds a different letter. It spells “HI”.'], ['Golden {Kingfisher} Fish', '🐠', 3, 'Shaped like a bird. Nobody knows why.'], ['Whispering Eel', '🪱', 3, 'It whispers: “The Keeper of Words is lonely.”'],
  ['The Lake Lumen {Leviathan}', '🐋', 4, 'A huge, gentle shape rises, looks at you, winks, and sinks again. You are allowed to count it.'],
];
async function fish(it) {
  const ahead = [3, 5, 8].map(d => W.waterAt(P.pos.x + Math.sin(P.yaw) * d, P.pos.z + Math.cos(P.yaw) * d)).some(w => w !== null);
  if (!ahead && W.waterAt(P.pos.x, P.pos.z) === null) { toast('Face the water to fish: the end of the Harbor Pier is the best spot.'); return; }
  if (GAMES.fishing) return; GAMES.fishing = true; P.locked = true; SFX.whoosh(); const bob = pickup('🔴', '#ffffff', 0.4); bob.position.set(P.pos.x + Math.sin(P.yaw) * 6, -0.3, P.pos.z + Math.cos(P.yaw) * 6); E.scene.add(bob);
  toast('You cast your line... wait for a bite, then press <b>E</b> (or ✦)!', 3000);
  const wt = 2 + Math.random() * 4; await wait(wt * 1000);
  SFX.splash(); burst(bob.position, '#bfe8ff', 30, 3, 0.6, 0.25, 6); banner('A bite!', 'Quick, press E or ✦', '#8fdcff', 1300);
  const hit = await new Promise(res => { let done = false; const k = e => { if (e.code === 'KeyE' || e.code === 'Space') fin(true); }; const b = () => fin(true); const fin = v => { if (done) return; done = true; removeEventListener('keydown', k); $('#bAct').removeEventListener('pointerdown', b); res(v); };
    addEventListener('keydown', k); $('#bAct').addEventListener('pointerdown', b); setTimeout(() => fin(false), 1500); });
  bob.removeFromParent(); P.locked = false;
  if (!hit) { toast('It got away! Try again.'); GAMES.fishing = false; return; }
  const r = await spellRound({ n: 1, title: '🎣 Reel it in!', scene: 'Spell the word to reel in your fish!', quit: true });
  GAMES.fishing = false; if (!r.right) { toast('The fish wriggled free!'); return; }
  const luck = it.luck || 1, roll = Math.random() * 100; const tier = roll < 2 * luck ? 4 : roll < 14 * luck ? 3 : roll < 45 ? 2 : 1;
  const pool = FISH.filter(f => f[2] === tier), f = pool[(Math.random() * pool.length) | 0];
  G.fishbook = G.fishbook || {}; const first = !G.fishbook[f[0]]; G.fishbook[f[0]] = (G.fishbook[f[0]] || 0) + 1; G.stats.fish = (G.stats.fish || 0) + 1; save();
  SFX.fanfare(); banner(`${f[1]} ${plain(f[0])}`, first ? 'New in your fish book!' : `caught ${G.fishbook[f[0]]} times`, '#8fdcff', 3000); setTimeout(() => toast(f[3], 4200), 600);
  Q.event('fish');
}

// ---------------------------------------------------------------- treasure hunt
const DIG = [[-100, 30, 'by the west wall, south of Hatter’s End'], [110, -40, 'among the trees east of Tailor Lane'], [-30, 100, 'on the harbor shore, west of the pier'], [40, -150, 'on the slope below the Observatory'], [150, 60, 'in the long grass of Barnaby Meadows'], [-180, 40, 'at the edge of the Moonwood'], [70, 140, 'on the sandy shore of Lake Lumen'], [-130, -110, 'below Lantern Isle, west of the Duelling Green']];
function treasure() {
  if (GAMES.hunt) { toast(`Your map says the chest is buried <b>${GAMES.hunt.hint}</b>. Follow the compass!`); return; }
  const d = DIG[(Math.random() * DIG.length) | 0]; GAMES.hunt = { x: d[0] + (Math.random() - 0.5) * 8, z: d[1] + (Math.random() - 0.5) * 8, hint: d[2] };
  banner('A treasure map!', 'X marks the spot ' + d[2], '#ffd977', 3500); G.track = null; SFX.open();
}
GAMES.target = () => GAMES.hunt ? { x: GAMES.hunt.x, z: GAMES.hunt.z, label: 'Treasure' } : GAMES.race_t || null;
GAMES.spots = () => { const out = []; if (GAMES.hunt && Math.hypot(GAMES.hunt.x - P.pos.x, GAMES.hunt.z - P.pos.z) < 4) out.push({ d: 1, label: 'Dig up the treasure!', icon: '⛏', run: dig });
  if (Math.hypot(P.pos.x, P.pos.z - 60.5) < 7 && P.pos.y > 0.3) out.push({ d: 3, label: 'Play the Gargoyle’s word game', icon: '🗿', run: gargoyle });
  return out; };
async function dig() { const r = await spellRound({ n: 3, title: '⛏ Dig!', scene: 'Each word you spell digs a little deeper...', quit: true }); if (!r.right) return;
  const h = GAMES.hunt; GAMES.hunt = null; const at = new THREE.Vector3(h.x, W.groundAt(h.x, h.z) + 0.5, h.z); burst(at, ['#ffd977', '#ffffff'], 120, 7, 1.6, 0.5, 4); flash(at, '#ffd977', 40); SFX.fanfare();
  const loot = ['f_lolly', 'f_ganache', 't_sparkler', 't_rocket', 'f_whizz', 'n_agate', 'f_cloudfloss', 't_bubbles'], pick = loot[(Math.random() * loot.length) | 0];
  banner('Treasure!', 'An old chest full of surprises', '#ffd977', 3000); give(pick); G.stats.treasure = (G.stats.treasure || 0) + 1; save(); }

function ghost() { const st = G.quests.s_alphabet; if (!st || st.done) { toast('The lantern glows... but nothing hidden is calling to it right now.'); return; } G.track = 's_alphabet'; save(); toast('The ghost lantern flares! The compass now points to the <b>nearest golden letter</b>.', 4200); }

// ---------------------------------------------------------------- fireflies
function fireflies() { if (GAMES.ff) { toast('Catch the fireflies around you!'); return; } const list = []; GAMES.ff = list; let got = 0;
  for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, r = 6 + Math.random() * 14, f = pickup('✨', '#d8ff70', 0.5); f.position.set(P.pos.x + Math.cos(a) * r, P.pos.y + 1.2, P.pos.z + Math.sin(a) * r); f.userData.a = a; E.scene.add(f); list.push(f); }
  toast('Fireflies! Catch all ten before they drift away.'); let t = 0;
  every((dt, tt) => { t += dt; for (const f of list) { if (!f.parent) continue; f.position.x += Math.cos(tt + f.id) * dt * 1.5; f.position.z += Math.sin(tt * 0.8 + f.id) * dt * 1.5; f.position.y = W.groundAt(f.position.x, f.position.z, 300) + 1.2 + Math.sin(tt * 2 + f.id) * 0.5;
      if (Math.hypot(f.position.x - P.pos.x, f.position.z - P.pos.z) < 1.4) { f.removeFromParent(); got++; SFX.pop(); burst(f.position, '#d8ff70', 20, 2, 0.6, 0.2, 0); if (got === 10) { banner('A jar full of fireflies!', 'You glow with them', '#d8ff70'); P.effect('glow', 90, 'Fireflies'); } } }
    if (t > 60 || got === 10) { list.forEach(f => f.removeFromParent()); GAMES.ff = null; if (got < 10) toast(`You caught ${got} fireflies.`); return false; } }); }

// ---------------------------------------------------------------- the gargoyle on Gargoyle Bridge
async function gargoyle() {
  if (Math.hypot(P.pos.x, P.pos.z - 60.5) > 9) { toast('The Gargoyle lives on Gargoyle Bridge, south of the square, where Lantern Row crosses the canal.'); return; }
  const lines = ['GRRR. Oh. A player. Sit. We play *Kriegspiel of Words*. I say a word, you spell it. Five words. Get four right and you win. Get fewer and I win, and I get to be very, very smug.', 'Again? GOOD. I have been a statue for three hundred years. I am very bored.'];
  toast(G.flags.garg ? lines[1] : lines[0], 5000); G.flags.garg = 1; await wait(1500);
  const r = await spellRound({ n: 5, title: '🗿 The Gargoyle’s Game', scene: 'Spell four of five to beat the Gargoyle!', quit: true }); if (r.quit) return;
  if (r.right >= 4) { G.stats.gargoyle = (G.stats.gargoyle || 0) + 1; SFX.fanfare(); banner('You beat the Gargoyle!', `${G.stats.gargoyle} win${G.stats.gargoyle > 1 ? 's' : ''} so far`, '#ffd977'); toast('“Hrmph. Well played, small speller. Come back tomorrow. I will be here. I am always here.”', 4500); }
  else toast('“HA! The Gargoyle wins! I have not won in a century. I will remember this forever. Literally.”', 4500); save();
}
function dice() { const a = 1 + (Math.random() * 12 | 0), b = 1 + (Math.random() * 12 | 0); SFX.pop(); banner(`🎲 ${a}  ·  ${b}`, a + b >= 20 ? 'Huge roll!' : a === b ? 'Doubles!' : 'Roll again?', '#ffd977', 2200); }

// ---------------------------------------------------------------- the camera and spyglass
function photo() { E.composer.render(); const src = E.renderer.domElement, c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * src.height / src.width); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.8); G.photos = (G.photos || []).slice(-7); G.photos.push(url); save(); flash(new THREE.Vector3(P.pos.x, P.pos.y + 2, P.pos.z), '#ffffff', 50, 0.2); SFX.pop();
  openPanel(`<h2>📷 Snap!</h2><div class="sub">Your last ${G.photos.length} photographs are kept here.</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${G.photos.slice().reverse().map((u, i) => `<a href="${u}" download="spell-town-${i}.jpg"><img src="${u}" style="width:100%;border-radius:10px;border:2px solid #e8c46a"></a>`).join('')}</div>`); }
function spyglass() { const cam = E.camera; if (cam.fov < 50) { cam.fov = 55; cam.updateProjectionMatrix(); return; } cam.fov = 16; cam.updateProjectionMatrix(); toast('Looking through the spyglass. Use it again to lower it.'); setTimeout(() => { cam.fov = 55; cam.updateProjectionMatrix(); }, 20000); }

// ---------------------------------------------------------------- stargazing
const SKY = [['Orion', 'The Hunter, with three stars on his belt.'], ['Sirius', 'The brightest star in the whole night sky.'], ['Bellatrix', 'Orion’s left shoulder, a hot blue star.'], ['Achernar', 'The river’s end, low in the south.'], ['Thuban', 'An old pole star, in the Dragon.'], ['Merak', 'One of the Pointers in the Great Bear.']];
async function stars() {
  if (Math.hypot(P.pos.x, P.pos.z + 222) > 70 && P.pos.y < 30) { toast('Take the planisphere up Observatory Hill (or anywhere high in the sky) to read the stars.'); return; }
  const b = openPanel(`<h2>🌠 Tonight’s Sky</h2><div class="sub">Turn the star wheel, then name the stars.</div><div class="grid">${SKY.map(([n, d]) => `<div class="item"><div class="ic">⭐</div><div class="nm">${rich('{' + n + '}')}</div><div class="ds">${d}</div></div>`).join('')}</div>
    <div class="row2" style="margin-top:14px"><button class="btn" id="stName">Name three new stars</button></div>`);
  b.querySelector('#stName').onclick = async () => { closePanel(); const r = await spellRound({ n: 3, title: '🌠 Name the stars', scene: 'Each word you spell becomes the name of a new star.' }); if (r.right) { for (let i = 0; i < r.right; i++) setTimeout(() => rocket(new THREE.Vector3(P.pos.x, P.pos.y + 5, P.pos.z), 60, i + 2), i * 500); G.stats.stars = (G.stats.stars || 0) + r.right; save(); toast(`${r.right} new star${r.right > 1 ? 's' : ''} in the sky over Spell Town!`); } };
}

// ---------------------------------------------------------------- the puzzle box: unscramble three words
async function puzzle() {
  const pool = []; for (let i = 0; i < ALL.length && pool.length < 400; i++) { const e = ALL[(Math.random() * ALL.length) | 0]; if (has(e.i) && /^[a-z]{5,9}$/.test(e.w)) pool.push(e); }
  if (pool.length < 3) for (const e of ALL) { if (/^[a-z]{5,7}$/.test(e.w) && e.lv === 1) pool.push(e); if (pool.length > 50) break; }
  const words = [0, 1, 2].map(() => pool[(Math.random() * pool.length) | 0]); let k = 0;
  const shuffle = w => { let s; do { s = w.split('').sort(() => Math.random() - 0.5).join(''); } while (s === w && w.length > 1); return s; };
  const draw = () => { const w = words[k]; const b = openPanel(`<h2>🧩 The Puzzle Box</h2><div class="sub">Unscramble the word to turn the next dial. (${k + 1} of 3)</div>
      <p style="font:700 40px Cinzel,serif;letter-spacing:10px;text-align:center;color:#ffd977">${shuffle(w.w).toUpperCase()}</p>
      <div class="row2"><input id="pzIn" autocomplete="off" autocapitalize="off" spellcheck="false" style="font:600 26px 'EB Garamond',serif;padding:10px 14px;border-radius:12px;border:2px solid #e8c46a;background:#1a1230;color:#fff;width:min(340px,70vw)"><button class="btn" id="pzGo">Try</button><button class="btn ghost" id="pzHint">Hint</button></div><p class="sub" id="pzMsg"></p>`);
    const inp = b.querySelector('#pzIn'); inp.focus();
    const go = () => { if (norm(inp.value) === norm(w.w)) { SFX.right(1); k++; if (k === 3) { closePanel(); SFX.fanfare(); banner('Click!', 'The puzzle box opens', '#ffd977'); const loot = ['f_ganache', 'f_millefeuille', 't_willow', 'f_frappe', 'n_locket']; give(loot[(Math.random() * loot.length) | 0]); return; } draw(); } else { SFX.wrong(); b.querySelector('#pzMsg').textContent = 'Not quite. Try again!'; } };
    b.querySelector('#pzGo').onclick = go; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); }; b.querySelector('#pzHint').onclick = () => { b.querySelector('#pzMsg').textContent = `It starts with “${w.w[0]}” and ends with “${w.w[w.w.length - 1]}”.`; }; };
  draw();
}
// ---------------------------------------------------------------- books
const LORE = [
  'Spell Town was founded by a {wordmonger} named Ottoline Quire, who spelled a single lantern into being on a dark hill and refused to leave.',
  'The Lexicon Stone in the fountain was found in the lake. Nobody knows how long it had been there. The fish say “forever”.',
  'Every lantern in Spell Town is lit by a word. The longest-burning one, on Starling Street, was lit with the word {heavenly} in the year 1702.',
  'The Lantern Clock has never once been wrong. It was, however, an hour early in 1856, which the town agreed to call a {digression}.',
  'The Gargoyle on Gargoyle Bridge was carved by a sculptor who could not stop talking. Some say the statue caught the habit.',
  'Hippogriffs first came to the Aerie in a terrible {avalanche} year, looking for a warm place to nest. They never left.',
  'The Moonwood grows one tree for every story told in Spell Town. It is a very large forest.',
  'The Owl Post delivers nine thousand letters a year, and loses only three. All three were addressed to the Gargoyle.',
  'On the night of the winter {solstice}, the whole town spells one word together, and the lanterns burn gold until morning.',
  'Starfall Garden was a field on the ground, until it rose into the sky one night to get a better view of the stars.',
  'The Great Register in the Town Hall {vault} holds the name of everyone who has ever lived in Spell Town. Nearly everyone.',
  'Lake Lumen is so clear that on still nights you can see the stars reflected twice: once in the water, once in the {Lexicon} Stone.',
];
function lore() { const k = (G.stats.lore = ((G.stats.lore || 0) + 1)) % LORE.length; openPanel(`<h2>📘 The Spell Town Compendium</h2><div class="sub">Page ${k + 1} of ${LORE.length}</div><p style="font-size:21px;line-height:1.5">${rich(LORE[k])}</p>`); save(); }
function lexicon() { const mine = []; for (const e of ALL) if (has(e.i)) mine.push(e); if (!mine.length) { toast('Your lexicon is empty. Spell some words first!'); return; } const e = mine[(Math.random() * mine.length) | 0];
  openPanel(`<h2>📕 Pocket Lexicon</h2><div class="sub">A word you have already spelled</div><p style="font:700 44px Cinzel,serif;color:#8fdcff;text-align:center;margin:18px 0">${e.w}</p><p class="sub" style="text-align:center">${LEVEL_NAME[e.lv]} · ${e.w.length} letters${e.alt.length ? ' · also spelled ' + e.alt.join(', ') : ''}</p><div class="row2"><button class="btn" id="lxAgain">Another</button></div>`).querySelector('#lxAgain').onclick = lexicon; }

// ---------------------------------------------------------------- the Broom Race Rings
const RINGS = (() => { const out = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; out.push(new THREE.Vector3(150 + Math.cos(a) * 42 + Math.sin(a * 3) * 8, 10 + Math.sin(a * 2) * 6 + (k % 3) * 4, 100 + Math.sin(a) * 30)); } return out; })();
let ringMeshes = null;
function showRings() { if (ringMeshes) return; ringMeshes = RINGS.map((p, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 10, 40), new THREE.MeshBasicMaterial({ color: '#ffd977', transparent: true, opacity: 0.85, fog: false })); m.position.copy(p); const nx = RINGS[(i + 1) % 12]; m.lookAt(nx); E.scene.add(m); return m; }); }
showRingsLater();
function showRingsLater() { setTimeout(() => { if (E) showRings(); else showRingsLater(); }, 2000); }
GAMES.race = async (forQuest) => {
  let loaned = false;
  if (!P.mountDef || !P.mountDef.fly) { loaned = true; G.flags.loanBroom = 'm_broom'; P.setMount('m_broom', false); toast('Zephyr lends you a racing broom for the trial!'); }
  showRings(); ringMeshes.forEach(m => m.material.color.set('#ffd977'));
  await fade(true); P.place(RINGS[11].x - 6, RINGS[11].z, Math.PI / 2); await fade(false);
  banner('3... 2... 1... FLY!', 'Hold Space to rise, C to dive', '#ffd977', 2000); SFX.bell(); music.cue('match');
  const r = await new Promise(res => { let k = 0, t = 0, LIMIT = 100; GAMES.race_t = { x: RINGS[0].x, z: RINGS[0].z, y: RINGS[0].y, label: 'Ring 1' };
    every((dt) => { t += dt; ringMeshes.forEach((m, i) => { m.material.color.set(i < k ? '#5a5a7a' : i === k ? '#7affb0' : '#ffd977'); m.rotation.z += dt * (i === k ? 2 : 0); });
      const R = RINGS[k]; if (P.pos.distanceTo(R) < 4.2) { k++; SFX.right(k); burst(R, '#7affb0', 60, 6, 0.8, 0.4, 0); if (k === RINGS.length) { res(t); return false; } GAMES.race_t = { x: RINGS[k].x, z: RINGS[k].z, y: RINGS[k].y, label: `Ring ${k + 1}` }; }
      $('#objective').innerHTML = `🧹 Ring <b>${k + 1}</b> of 12 · ⏱ ${Math.ceil(LIMIT - t)}s`;
      if (t > LIMIT) { res(null); return false; } }); });
  GAMES.race_t = null; ringMeshes.forEach(m => m.material.color.set('#ffd977')); music.cue('journey'); Q.refresh();
  if (loaned) { P.dismount(); delete G.flags.loanBroom; }
  if (r === null) { SFX.wrong(); banner('Out of time!', 'Try the rings again', '#ff9ac0'); return false; }
  const best = G.stats.bestRace; if (!best || r < best) G.stats.bestRace = +r.toFixed(1); save();
  SFX.fanfare(); banner(`${r.toFixed(1)} seconds!`, !best || r < best ? 'A new best time!' : `Best: ${best}s`, '#ffd977', 3200);
  return true;
};
export { GAMES };
