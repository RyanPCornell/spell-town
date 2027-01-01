// The game itself: what happens when you press E (or ✦) near a person, a door or a quest spot,
// the HUD buttons, the map, the word tracker, settings, your room, the Town Hall and the coach.
import * as THREE from 'three';
import { G, save, wipe } from './save.js';
import { ITEMS, SHOPS, plain } from './items.js';
import { ALL, TOTAL, has, spelledCount, LEVEL_NAME, norm } from './words.js';
import { STREETS, LAKE, CANAL, COACH, ISLANDS, SQUARE_R } from './places.js';
import { $, rich, toast, banner, fade, wait, ask, openPanel, closePanel, panelOpen, addCoins, setPlace, refreshHUD, touch, setPadMode } from './ui.js';
import { SFX, music, say as speak } from './audio.js';
import { HAIR, EYES, applyLook } from './look.js';
import { initFX, rocket } from './fx.js';
import { NPCS, initNPCs, updateNPCs, nearestNPC } from './npcs.js';
import * as T from './talk.js';
import { initDuel, D } from './duel.js';
import { initShop, openShop, openBag, owns, drawHotbar, redress } from './shop.js';
import { JOBS, workShift, rankOf } from './jobs.js';
import * as Q from './quests.js';
import { QUESTS } from './questdata.js';
import { initGames, useToy } from './games.js';
import { spellRound, S as SPELL } from './spell.js';
import { openMap as openMap2 } from './map.js';
import { initGiving, treeSpot, thankYou, theoJar } from './giving.js';
import { initCauses } from './causes.js';
import { initStories } from './stories.js';
import { initRooms, enterRoom, leaveRoom, roomSpots, hasRoom, IN as ROOM } from './interior.js';
import { moveNPC, ensureNPC } from './npcs.js';
import { initPortal, openPortal } from './portal.js';
import { savePanel, saveFile, showCodeOnce } from './cloud.js';
import { initDouble, doubleId } from './double.js';
import { initRental } from './rental.js';
import { initRescue, rescueState, webSetting } from './rescue.js';
import { initBells, bellState, bellSetting } from './bells.js';

let E, W, P, GAMES;
export async function start(e, w, p) {
  E = e; W = w; P = p; setPadMode(G.settings.pad);
  initFX(E); initNPCs(E, W, P); T.initTalk(P, W); initDuel(E, W, P);
  GAMES = initGames(E, W, P, Q);
  initShop(E, P, useToy);
  Q.initQuests(E, W, P, GAMES);
  initGiving(E, W, P, CHAT);
  initCauses(E, W, P, CHAT);
  initStories(E, W, P, CHAT);
  initRooms(E, W, P, { npc: id => NPCS[id], moveNPC, shop: id => openShop(id, it => Q.event('buy', it.id)), job: id => job(id), leave: () => goOut(), home: what => what === 'rest' ? rest() : home() });
  initPortal(E, W, P);
  initDouble(W, P);
  initRescue(E, W, P, CHAT); initBells(E, W, P, CHAT); initRental(P); $('#hudTL').appendChild($('#effects'));      // the food timers sit under everything else on that side
  if (!$('#bPortal')) $('#bMap').insertAdjacentHTML('afterend', '<button class="hb portal" id="bPortal" title="Spell Portal (P)"><span>🌀</span><small>Portal</small></button>');   // an older page from the cache
  $('#bPortal').onclick = openPortal;
  $('#bMap').onclick = openMap; $('#bBag').onclick = openBag; $('#bQuests').onclick = Q.openLog; $('#bWords').onclick = openWords; $('#bMenu').onclick = openSettings;
  $('#prompt').onclick = () => act(); $('#bAct').addEventListener('pointerdown', e => { e.stopPropagation(); act(); });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || SPELL.active || T.T.on || D.on) return;
    if (e.code === 'Escape' && panelOpen()) { closePanel(); return; }
    if (panelOpen()) return;
    if (e.code === 'KeyE' || e.code === 'Enter') act();
    if (e.code === 'KeyM') openMap(); if (e.code === 'KeyB' || e.code === 'KeyI') openBag(); if (e.code === 'KeyQ') Q.openLog(); if (e.code === 'KeyT') openWords(); if (e.code === 'KeyP') openPortal();
    if (e.code === 'KeyR' && P.mount) { const id = P.dismount(); delete G.flags.loanBoat; toast(`You hop down from your ${plain(ITEMS[id].name)}.`); drawHotbar(); }
  });
  addEventListener('allspelled', () => { banner('All 4,000 words!', 'Every word of the District Bee, spelled. A new round begins!', '#ffd977', 6000); SFX.fanfare(); for (let i = 0; i < 20; i++) setTimeout(() => rocket(new THREE.Vector3(P.pos.x, P.pos.y, P.pos.z), 40, i), i * 300); });
}

export async function afterStart() {
  if (!G.quests.m1) {
    document.body.classList.add('cine'); P.locked = true;
    E.camera.position.set(40, 60, 110); P.lookAt = { pos: new THREE.Vector3(40, 60, 110), target: new THREE.Vector3(0, 10, -20) };
    music.cue('theme'); banner('Spell Town', 'where every word is a little bit of magic', '#ffd977', 4200); await wait(3800);
    P.lookAt = { pos: new THREE.Vector3(P.pos.x + 3, P.pos.y + 2.2, P.pos.z - 5), target: new THREE.Vector3(P.pos.x, P.pos.y + 1.2, P.pos.z) }; await wait(2600);
    P.lookAt = null; P.locked = false; document.body.classList.remove('cine');
    await Q.startQuest('m1', true);
    toast(touch ? (G.settings.pad ? 'Hold ▲ to walk, ◀ ▶ to turn, swipe to look around. Tap ✦ to talk.' : 'Move with the stick, swipe to look around. Tap ✦ to talk.') : '<b>WASD</b> to move, drag to look, <b>Space</b> to jump, <b>Shift</b> to run, <b>E</b> to talk.', 7000);
  } else { music.cue('journey'); toast(`Welcome back, ${G.name}!`); }
  Q.refresh(); showCodeOnce();
}

// ---------------------------------------------------------------- music for the place you are in
// Shops have their own tunes, and so do the harbor, the woods and your room. Cutscenes, duels and races cue their own music,
// so this only ever swaps between the everyday tracks.
const SHOP_MUSIC = { bakery: 'bakery', tea: 'bakery', sweets: 'bakery', florist: 'bakery', hearth: 'bakery', tailor: 'bakery',
  toys: 'toyshop', fireworks: 'toyshop', pets: 'toyshop', brooms: 'toyshop', nook: 'bakery', rental: 'toyshop',
  library: 'library', books: 'library', gazette: 'library', post: 'library', guild: 'library',
  potions: 'potions', wands: 'potions', wonder: 'potions', hatter: 'potions', gilt: 'potions',
  tackle: 'harbor', inn: 'inn' };
const AREA_MUSIC = { 'Lake Lumen': 'harbor', 'The Harbor': 'harbor', 'Harbor Steps': 'harbor', 'The Boathouse': 'harbor', 'Lumen Light': 'harbor',
  'Moonwood': 'forest', 'Moonwood Edge': 'forest', 'Fenna’s Grove': 'forest' };
const EVERYDAY = new Set(['journey', 'bakery', 'toyshop', 'library', 'potions', 'harbor', 'inn', 'forest', 'theme']);
function placeMusic(place) {
  if (P.locked || D.on || GAMES_BUSY()) return;
  const now = music.current; if (now && !EVERYDAY.has(now)) return;
  if (now === 'theme' && !ROOM.room) return;             // the opening theme plays on until you first step into somewhere
  const want = ROOM.room ? (SHOP_MUSIC[ROOM.room.id] || 'journey') : (AREA_MUSIC[place] || 'journey');
  if (want !== now) music.cue(want, ROOM.room ? 1.5 : 3.5);
}
const GAMES_BUSY = () => document.body.classList.contains('cine');

// ---------------------------------------------------------------- what's in front of you
let cand = null, scan = 0, pt = 0;
export function update(dt, t) {
  updateNPCs(dt, t); Q.update(dt, t);
  pt -= dt; if (pt < 0) { pt = 0.5; const pl = W.districtAt(P.pos.x, P.pos.z, P.pos.y); setPlace(pl); P.save(); placeMusic(pl); }
  scan -= dt; if (scan > 0) return; scan = 0.12;
  if (SPELL.active || T.T.on || D.on || P.locked || panelOpen()) { $('#prompt').classList.remove('on'); cand = null; return; }
  const list = [];
  const n = nearestNPC(3.2); if (n) list.push({ d: Math.hypot(n.x - P.pos.x, n.z - P.pos.z) - (Q.needs(n.id) ? 2 : 0.6), label: `Talk to ${n.short}`, icon: '💬', run: () => talk(n) });
  for (const d of W.doors) { const dd = Math.hypot(d.x - P.pos.x, d.z - P.pos.z); if (dd < 2.8 && Math.abs(W.groundAt(d.x, d.z, P.pos.y + 1) - P.pos.y) < 2) list.push({ d: dd, label: doorLabel(d), icon: d.icon || '🚪', run: () => door(d) }); }
  for (const s of Q.spots()) list.push(s);
  for (const s of GAMES.spots()) list.push(s);
  for (const s of roomSpots()) list.push(s);
  const ts = treeSpot(); if (ts) list.push(ts);
  list.sort((a, b) => a.d - b.d); cand = list[0] || null;
  const pr = $('#prompt'); if (cand) { pr.innerHTML = `${touch ? '' : '<kbd>E</kbd>'}${cand.icon} ${cand.label}`; pr.classList.add('on'); } else pr.classList.remove('on');
}
let acting = false;
async function act() { if (!cand || acting) return; acting = true; $('#prompt').classList.remove('on'); const c = cand; cand = null; try { await c.run(); } catch (e) { console.error(e); } acting = false; scan = 0; }
const doorLabel = d => d.kind === 'house' ? 'Knock on the door' : d.kind === 'coach' ? 'Lantern Coach stop' : d.kind === 'home' ? 'Your room at the Inkpot Inn' : d.kind === 'hall' ? 'Enter the Town Hall' : d.kind === 'job' ? `Work at ${d.name}` : d.kind === 'both' || d.kind === 'place' ? d.name : `Shop at ${d.name}`;

async function door(d) {
  SFX.open();
  if (hasRoom(d.id)) return goIn(d);
  if (d.kind === 'shop') return openShop(d.id, it => Q.event('buy', it.id));
  if (d.kind === 'job') return job(d.id);
  if (d.kind === 'both') { const c = await ask(d.name, 'Would you like to shop, or work a shift?', ['🛍 Shop', '✒️ Work a shift']); if (c === 0) return openShop(d.id, it => Q.event('buy', it.id)); if (c === 1) return job(d.id); return; }
  if (d.kind === 'home') return home();
  if (d.kind === 'hall') return hall();
  if (d.kind === 'coach') return coach(d);
  if (d.kind === 'house') return house(d);
  if (d.id === 'boathouse') return boathouse();
}
// walking into a shop, and back out again
async function goIn(d) {
  if (P.mount) { P.dismount(); drawHotbar(); } P.flying = false; document.body.classList.remove('flying');
  await fade(true); const keeper = (Object.values(NPCS).find(n => n.shop === d.id) || NPCS[(JOBS[d.id] || {}).boss] || {}).id;
  await enterRoom(d.id, d, keeper); setPlace(d.name);
  if (keeper) await Promise.race([ensureNPC(keeper).catch(() => {}), wait(3000)]);   // the keeper is behind the counter before the lights come up
  await wait(250); await fade(false);
  if (!G.flags.roomTip) { G.flags.roomTip = 1; toast('You are inside! Walk to the counter to shop, to the work table to work a shift, or back to the door to leave.', 6500); }
}
async function goOut() { await fade(true); leaveRoom(); await wait(200); await fade(false); }
async function job(id) { if (!JOBS[id]) { toast('Closed for the night.'); return; } const r = await workShift(id); if (r && r.right + r.missed >= Math.min(5, r.words.length)) await Q.event('shift', id); refreshHUD(); }

// ---------------------------------------------------------------- talking to people
const CHAT = {
  mayor: ['Spell Town has stood on this hill for three hundred years, and every year it gets a little bit brighter.', 'If you ever feel lost, find the Lexicon Fountain. Every street in town leads back to it, sooner or later.', 'Have you tried the Lantern Coach? Two Lumens and it takes you anywhere. The horses are made of moonlight. Do not ask.'],
  wick: ['A lantern lit with a good word can burn for a hundred years. A lantern lit with a sloppy one? A week, if you are lucky.', 'The Guild always needs lamplighters. Step inside any time and work a shift.'],
  quill: ['Nothing to report. Well. A goose stole a hat on Market Row. I am treating it as a {heist}.', 'Keep your wits about you, $NAME. And your Lumens in your pocket.'],
  pip: ['Extra, extra! Read all about it! Actually, can you read it to me? I only know the headlines.', 'Did you know the Gargoyle on the bridge plays word games? He cheats. Don’t tell him I said.'],
  marigold: ['Flour on my nose? There is always flour on my nose. It is how you know I am working.', 'Try the Chocolate Babka. Twisted, marbled, and it makes you run like the wind.'],
  sugarplum: ['Every sweet in this shop does something. The Shrinking Sherbet is very popular with cats.', 'Rainbow Lolly! Three Lumens! Leaves a rainbow behind you! Absolutely no refunds on rainbows!'],
  tibby: ['A pot of tea is just a {melody} you can drink.', 'Sit, dear. You look like you have walked a long way. Everybody here has.'],
  ladle: ['Soup. Stew. More soup. You want something hot? It is all hot.', 'Secret ingredient? It is love. And a great deal of pepper.'],
  velour: ['That outfit is... a beginning. Let us make it a {sonnet}.', 'Colour is a language, darling. Speak it loudly.'],
  hatter: ['Every hat is a {portal} to a better mood.', 'Top floor? No. Absolutely not. The hats up there are not friendly.'],
  gilt: ['Gold is lovely. But have you ever seen an {emerald} in candlelight? Look. Just look.', 'Everything in here sparkles, including me, on a good day.'],
  ilse: ['A better wand makes every word land harder. But a better speller beats a better wand, every time.', 'Practise on the Duelling Green. North-west of here. Mind the scarecrow, he gets ideas.'],
  hester: ['Do not touch the bubbling one. Or the fizzing one. Or that one. It is fine. It is not fine.', 'The Moonjump Draught is my masterpiece. Drink it outdoors. Not indoors. We learned that the hard way.'],
  folio: ['Shh. Not because of the books. Because of the cat.', 'A spellbook is just a book that has strong opinions.'],
  tock: ['Tick, tock! Everything in here moves. Even the things that should not.', 'The Wizard’s Kriegspiel set is for playing the Gargoyle. He is very proud. Beat him anyway.'],
  plum: ['A room is not a home until it has one thing in it that makes you smile. Start there.', 'Your room at the Inkpot Inn? Oh, a toadstool lamp, I think. And cushions. Everybody needs cushions.'],
  tabitha: ['Everything in here has been around the world and come home again. Well, around the town.', 'The Moon Dragon likes to be back by bedtime. He has never once been late.', 'Five minutes is longer than you think, if you spend it on something silly.'],
  whisker: ['Every creature here chose its own name. The toad chose “Duchess”.', 'A pet follows you everywhere. Even into the canal, if it is the otter.'],
  zephyr: ['The trick to a broom is not to steer it. You ask it nicely.', 'Fly the Broom Race Rings in Barnaby Meadows. Twelve rings, one clock, no mercy.'],
  mirabel: ['Welcome to the Wonder Emporium! Everything here does something {miraculous}, or at least something loud.', 'The Puzzle Box? Ah. Nobody knows what is inside. I do. I am not telling.'],
  starburst: ['KABOOM! Oh, sorry, I say that when I am happy.', 'The Grand Finale Crate is twenty shells at once. Stand well back. Further. Further than that.'],
  salt: ['The fish in Lake Lumen talk, ye know. Mostly about worms.', 'End of the pier’s the best spot. Face the water, cast yer line, and be patient.'],
  barnaby: ['A horse can tell if you are kind. A pony can tell if you have an apple.', 'The Moonlit Unicorn only lets you ride her if you say please. In a nice voice.'],
  wynn: ['Bow to a hippogriff, always. They remember manners for a hundred years.', 'Biscuit says hello. Well. He said “mrrrrk”. That means hello.'],
  fenna: ['The Moonwood listens, little speller. Speak kindly in it.', 'Every tree here is a story. Some are very long stories.'],
  orrin: ['There are more stars than words, they say. I intend to name both.', 'Come up at any hour. It is always night in Spell Town. That is the best thing about it.'],
  hollis: ['Owls are wonderful postmen. Terrible at spelling. That is where you come in.', 'Sort letters for the Owl Post any time. One Lumen a word, and the owls love you.'],
  nell: ['A good headline is short, true, and spelled correctly. The third one is the hard part.', 'The Gazette is always looking for typesetters. Step inside.'],
  larkspur: ['Flowers here open when you spell them a word. Isn’t that the loveliest thing?', 'A {primrose} once waited all winter for the right word. Patience.'],
  juniper: ['I’m flying my kite! Well, I was. Now I’m mostly holding the string.', 'Have you been up to the sky islands? I want to go so badly.'],
  otis: ['I can skip a stone nine times. Nine! Well, seven. Six and a half.', 'Watch out for the canal, it is deeper than it looks. You can swim, though!'],
  wren: [[['wren', 'Spell Town is amazing! Every lantern is a word! I want to read all of them.'], ['ada', 'She has tried. We have been here three hours. She is on lantern forty-two.']]],
  ada: [[['ada', 'I like the bookshop. Mistress Folio says I have very good shushing.'], ['wren', 'Ada can shush a whole room. It is her superpower.']]],
  keeper: ['The lake is calm tonight. The lamp is bright. All is well.', 'Swim back carefully. Or fly. Flying is nice.'],
  morwenna: ['I am the Keeper of Words again. Every name in the Great Register, I check twice now. Including my own.', 'Thank you, $NAME. Nobody will be left out of the Register again. I will see to it.', 'If you ever want a word explained, come and find me. Words are much less lonely when someone reads them.'],
};
async function talk(n) {
  if (await thankYou(n)) return;
  if (await Q.talkTo(n)) return;
  if (await theoJar(n)) return;
  const lines = CHAT[n.id] || ['Lovely evening, isn’t it?'], line = lines[(G.talked[n.id] || 0) % lines.length];
  await T.open(n);
  if (Array.isArray(line)) { for (const l of line) await T.say(l[0], l[1]); } else await T.say(n.id, line);
  const shopId = Object.keys(SHOPS).find(s => SHOPS[s].keeper === n.id), jobId = Object.keys(JOBS).find(j => JOBS[j].boss === n.id);
  const opts = []; if (shopId) opts.push('🛍 Show me what you sell'); if (jobId) opts.push('✒️ Can I work a shift?');
  if (opts.length) { opts.push('Goodbye!'); const c = await T.choose(opts); T.close(); const o = opts[c]; if (o.includes('sell')) openShop(shopId, it => Q.event('buy', it.id)); else if (o.includes('shift')) await job(jobId); }
  else T.close();
}

// ---------------------------------------------------------------- houses: knock knock
const HOUSE = [
  ['Mrs. Pomfrey', 'Oh! A visitor! Would you help me write a letter to my sister? My spelling is dreadful.', 3],
  ['Grandpa Ott', 'Eh? Who? Speak up! Oh, a speller! Spell me a few words for my crossword, would you?', 3],
  ['The Tumbleweeds', 'We are having a spelling party! Join in, join in!', 5],
  ['Little Bea', 'Hi! I’m doing my homework. Can you help me with my spelling list? Pleeease?', 4],
  ['Mr. Fennick', 'Sorry, sorry, I am in the middle of a very important nap.', 0],
  ['Madame Oriel', 'Ah, I was expecting you. I am a fortune teller. Your fortune: you will spell many words. One Lumen each.', 3],
  ['A sleepy voice', 'Zzzzz... huh? Come back later... zzzz...', 0],
  ['The Wexford twins', 'You can’t come in! We are building a fort! It’s made of {trinkets}!', 0],
  ['Mrs. Abernathy', 'Ah, the new speller! Would you label my jam jars? I can never remember which is which.', 4],
  ['Captain Brindle', 'Ahoy! I am writing my memoirs. Help an old sailor with the long words?', 5],
];
async function house(d) {
  const k = 'house' + d.seed, h = HOUSE[(d.seed * 7 + (G.talked[k] || 0)) % HOUSE.length]; G.talked[k] = (G.talked[k] || 0) + 1;
  await T.open(null); await T.say(h[0], h[1]);
  if (!h[2]) { T.close(); return; }
  const c = await T.choose([`Sure! (${h[2]} words)`, 'Not right now']); T.close();
  if (c !== 0) return;
  const r = await spellRound({ n: h[2], title: `🏠 Helping ${h[0]}`, scene: 'Every word you spell is a Lumen in your pocket.' });
  if (r.right) toast(`“Thank you ever so much!” (${r.right} Lumen${r.right > 1 ? 's' : ''})`);
}

// ---------------------------------------------------------------- your room, the hall, the coach, the boathouse
function rest() { P.effect('cozy', 120, 'Well rested'); SFX.heal(); toast('You curl up by the fire for a while. Your game is saved.'); save(true); }
function home() {
  const done = Object.keys(G.quests).filter(id => G.quests[id].done).length, fish = Object.keys(G.fishbook || {}).length;
  const body = openPanel(`<h2>🪞 The Mirror</h2><div class="sub">It talks back, but only politely. Want more in your room? Try <b>The Cozy Nook</b> on Market Row, or look for <b>For Your Room</b> in Tock’s Toyworks, Quire & Quill, Whisker & Wing and the Wonder Emporium.</div>
    <div class="row2" style="margin:10px 0 16px"><button class="btn" id="hmRest">Rest by the fire</button><button class="btn ghost" id="hmLook">Change everything in the mirror</button></div>
    <h3>The Mirror</h3><div class="set"><span>Hair</span><div class="swatches" id="hmHair">${HAIR.map(c => `<button style="background:${c}" data-c="${c}" class="${G.look.hair === c ? 'on' : ''}"></button>`).join('')}</div></div>
    <div class="set"><span>Eyes</span><div class="swatches" id="hmEyes">${EYES.map(c => `<button style="background:${c}" data-c="${c}" class="${G.look.eyes === c ? 'on' : ''}"></button>`).join('')}</div></div>
    <h3>Your Trophy Shelf</h3><div class="row2">
      <span class="pill">📜 ${done} quest${done === 1 ? '' : 's'} finished</span><span class="pill">✒️ ${spelledCount()} / ${TOTAL} words</span><span class="pill">⚔ ${G.stats.duelsWon || 0} duels won</span>
      <span class="pill">🐟 ${fish} kinds of fish</span><span class="pill">🧹 best race ${G.stats.bestRace ? G.stats.bestRace + 's' : 'not yet'}</span><span class="pill">🗿 Gargoyle beaten ${G.stats.gargoyle || 0}×</span>
      <span class="pill">⭐ ${G.stats.stars || 0} stars named</span><span class="pill">💰 ${G.stats.earned || 0} Lumens earned</span>${G.flags.hero ? '<span class="pill">🏅 Hero of Spell Town</span>' : ''}</div>
    ${G.fishbook ? `<h3>Fish Book</h3><div class="words">${Object.entries(G.fishbook).map(([k, v]) => `<span class="w got">${rich(k)} ×${v}</span>`).join('')}</div>` : ''}`);
  body.querySelector('#hmRest').onclick = () => { closePanel(); P.effect('cozy', 120, 'Well rested'); SFX.heal(); toast('You rest by the fire. Your game is saved.'); save(true); };
  body.querySelector('#hmLook').onclick = async () => { const c = await ask('Change everything?', 'The mirror will let you choose a whole new look. Your Lumens, things and words are all kept.', ['Yes, open the mirror', 'Never mind']); if (c === 0) { G.flags.mirror = 1; save(true); location.reload(); } };
  const sw = (id, key) => body.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { G.look[key] = b.dataset.c; P.avatar.userData.look[key] = b.dataset.c; applyLook(P.avatar, Object.assign({}, P.avatar.userData.look)); redress(); body.querySelectorAll(`#${id} button`).forEach(x => x.classList.toggle('on', x === b)); save(); SFX.pop(); });
  sw('hmHair', 'hair'); sw('hmEyes', 'eyes');
}
function hall() {
  const av = Q.available();
  openPanel(`<h2>🏛 Spell Town Hall</h2><div class="sub">Marble floors, a hundred candles, and the Great Register in its glass case.</div>
    <h3>The Great Register</h3><p>${rich(`Your name is written on page 214 in beautiful ink: *${G.name}*, speller.`)}${G.flags.hero ? rich(' Beside it, in gold: *Hero of Spell Town.*') : ''}</p>
    <h3>The Notice Board</h3>${av.length ? av.map(id => `<div class="quest"><div class="qt">✦ ${QUESTS[id].name}</div><div class="qs">See <b>${NPCS[QUESTS[id].giver].short}</b>. ${rich(QUESTS[id].blurb)}</div></div>`).join('') : '<p class="sub">Nothing pinned up right now. Keep exploring!</p>'}
    <h3>Work in Spell Town</h3><div class="words">${Object.entries(JOBS).map(([k, j]) => `<span class="w got">${j.icon} ${j.name} · ${j.job} · ${rankOf(G.stats.shifts[k] || 0)}${doubleId() === k ? ' · <b>paying double!</b>' : ''}</span>`).join('')}</div>`);
}
async function coach(d) {
  const b = openPanel(`<h2>🚏 The Lantern Coach</h2><div class="sub">Pulled by horses made of moonlight. <b>2 Lumens</b> a ride, anywhere in Spell Town.</div>
    <div class="grid">${COACH.map((c, i) => `<div class="item ${i === d.stop ? 'owned' : ''}" data-i="${i}"><div class="ic">🐴</div><div class="nm">${c.name}</div><div class="ds">${i === d.stop ? 'You are here' : 'Ride there'}</div><div class="pr"><span class="lumen"></span>2</div></div>`).join('')}</div>`);
  b.querySelectorAll('.item').forEach(e => e.onclick = async () => { const i = +e.dataset.i; if (i === d.stop) return; if (G.coins < 2) { SFX.wrong(); toast('You need 2 Lumens for the coach. Spell some words first!'); return; }
    closePanel(); addCoins(-2); SFX.neigh(); await fade(true); const c = COACH[i]; P.place(c.x - 1.5, c.z + 2.5, 0); await wait(400); await fade(false); toast(`The Lantern Coach drops you at <b>${c.name}</b>.`); });
}
async function boathouse() {
  if (owns('t_boat')) { toast('You already have a Rowing Boat! Ride it from your bag when you are by the water.'); return; }
  const c = await ask('The Boathouse', 'Rowing boats for hire: a free paddle round the harbor! Or buy your own boat at Old Salt’s Tackle.', ['Take a free paddle', 'Not now']);
  if (c === 0) { await fade(true); P.place(10, 116, Math.PI); P.setMount('t_boat'); await fade(false); toast('Row around the harbor! Press <b>R</b> to hop out when you reach the shore.'); }
}

// ---------------------------------------------------------------- the map
function openMap() { openMap2(W, P); }

// ---------------------------------------------------------------- the word tracker
function openWords() {
  const lv = { 1: [0, 0], 2: [0, 0], 3: [0, 0] }, letters = {};
  for (const e of ALL) { lv[e.lv][1]++; if (has(e.i)) lv[e.lv][0]++; const L = norm(e.w)[0].toUpperCase(); letters[L] = letters[L] || [0, 0]; letters[L][1]++; if (has(e.i)) letters[L][0]++; }
  const n = spelledCount(), last = (G.words.last || []).slice(0, 30).map(i => ALL[i]);
  const b = openPanel(`<h2>📖 The Word Tracker</h2><div class="sub">All 4,000 District Spelling Bee words come up once before any word repeats.${G.words.cycles ? ` You have finished the whole list <b>${G.words.cycles}</b> time${G.words.cycles > 1 ? 's' : ''}!` : ''}</div>
    <p style="font:700 34px Cinzel,serif;color:#8fdcff;margin:8px 0">${n} <small style="font-size:18px;color:#d8cfe8">of ${TOTAL} spelled</small></p><div class="bar"><i style="width:${n / TOTAL * 100}%"></i></div>
    <h3>By level</h3>${[1, 2, 3].map(k => `<div class="set"><span>${LEVEL_NAME[k]}</span><span style="flex:1;margin:0 14px"><div class="bar"><i style="width:${lv[k][0] / lv[k][1] * 100}%"></i></div></span><span>${lv[k][0]} / ${lv[k][1]}</span></div>`).join('')}
    <h3>By letter <small class="sub">(tap a letter)</small></h3><div class="words">${Object.keys(letters).sort().map(L => `<span class="w ${letters[L][0] ? 'got' : ''}" data-l="${L}" style="cursor:pointer">${L} ${letters[L][0]}/${letters[L][1]}</span>`).join('')}</div>
    <div id="wtLetter"></div>
    <h3>Just spelled</h3><div class="words">${last.length ? last.map(e => `<span class="w got">${e.w}</span>`).join('') : '<span class="sub">Nothing yet. Work a shift to start!</span>'}</div>
    <h3>Look up a word</h3><div class="row2"><input id="wtFind" placeholder="type a word" autocomplete="off" autocapitalize="off" spellcheck="false" style="font:600 20px 'EB Garamond',serif;padding:8px 12px;border-radius:10px;border:1px solid #e8c46a;background:#1a1230;color:#fff"><span id="wtRes" class="sub"></span></div>
    ${(G.words.retry || []).length ? `<h3>Coming back for another try</h3><div class="words">${G.words.retry.map(x => `<span class="w">${ALL[x.i].w}</span>`).join('')}</div>` : ''}`);
  b.querySelectorAll('[data-l]').forEach(s => s.onclick = () => { const L = s.dataset.l, got = ALL.filter(e => norm(e.w)[0].toUpperCase() === L && has(e.i)); b.querySelector('#wtLetter').innerHTML = `<h3>${L}: spelled so far</h3><div class="words">${got.length ? got.map(e => `<span class="w got l${e.lv}">${e.w}</span>`).join('') : '<span class="sub">None yet. They are waiting for you!</span>'}</div>`; });
  const f = b.querySelector('#wtFind'); f.onkeydown = e => e.stopPropagation(); f.oninput = () => { const q = norm(f.value); if (!q) { b.querySelector('#wtRes').textContent = ''; return; } const e = ALL.find(x => norm(x.w) === q || x.alt.some(a => norm(a) === q)); b.querySelector('#wtRes').innerHTML = e ? (has(e.i) ? `✅ <b>${e.w}</b> is spelled! (${LEVEL_NAME[e.lv]})` : `⏳ <b>${e.w}</b> is on the list, not spelled yet (${LEVEL_NAME[e.lv]})`) : 'Not on the 2027 list.'; };
}

// ---------------------------------------------------------------- settings
function openSettings() {
  const S = G.settings, seg = (k, opts) => `<div class="seg" data-k="${k}">${opts.map(([v, l]) => `<button data-v="${v}" class="${S[k] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const b = openPanel(`<h2>⚙ Settings</h2>
    <div class="set"><span>Which words?</span>${seg('level', [[0, 'Mix'], [1, 'One Bee'], [2, 'Two Bee'], [3, 'Three Bee']])}</div>
    <div class="set"><span>Seeing the word</span>${seg('peek', [[0, 'Hear only'], [1, 'Quick peek'], [2, 'Long peek']])}</div>
    <div class="set"><span>Spoken words</span>${seg('voice', [[1, 'On'], [0, 'Off']])}</div>
    <div class="set"><span>Music</span>${seg('music', [[1, 'On'], [0, 'Off']])}</div>
    <div class="set"><span>Sound effects</span>${seg('sfx', [[1, 'On'], [0, 'Off']])}</div>
    ${rescueState() === 'yes' ? `<div class="set"><span>Spider rescues</span>${seg('web', [[1, 'On'], [0, 'Off']])}</div>` : ''}
    ${bellState() === 'yes' ? `<div class="set"><span>Dragon rescues</span>${seg('bells', [[1, 'On'], [0, 'Off']])}</div>` : ''}
    <div class="set"><span>Glow effects</span>${seg('quality', [[1, 'On'], [0, 'Off (faster)']])}</div>
    ${touch ? `<div class="set"><span>Moving on a touch screen</span>${seg('pad', [[1, 'Arrow buttons'], [0, 'Joystick']])}</div>` : ''}
    ${savePanel()}
    <h3>Controls</h3><p class="sub">${touch ? (S.pad ? 'Hold ▲ to walk forward and ▼ to walk back; ◀ and ▶ turn you around (hold ▲ and ◀ together to curve). ' : 'Left stick to move. ') + 'Drag anywhere to look, pinch to zoom. ✦ talks and uses things. ⤒ jumps (and flies up). On a flying ride, ▲ and ▼ go up and down.' : 'WASD or arrows to move · drag to look · scroll to zoom · Space jump / fly up · C fly down · Shift run · E talk / use · R hop off a ride · 1-6 hotbar · M map · B bag · Q quests · T words'}</p>
    <div class="row2" style="margin-top:18px"><button class="btn ghost" id="stNew">Start a brand-new game</button></div>`);
  b.querySelectorAll('.seg').forEach(s => s.querySelectorAll('button').forEach(x => x.onclick = () => { const k = s.dataset.k; S[k] = +x.dataset.v; s.querySelectorAll('button').forEach(y => y.classList.toggle('on', y === x)); save();
    if (k === 'music') music.setOn(!!S.music); if (k === 'quality') { E.bloom.enabled = !!S.quality; E.Q.bloom = !!S.quality; } if (k === 'voice' && S.voice) speak('Spell Town'); if (k === 'pad') setPadMode(S.pad); if (k === 'web') webSetting(); if (k === 'bells') bellSetting(); }));
  b.querySelector('#stFile').onclick = saveFile;
  b.querySelector('#stNew').onclick = async () => { const c = await ask('Start a new speller?', `A brand-new speller starts with nothing. ${G.name} will be put away, and you can come back with Find my speller on the first screen.`, ['Start a new speller', 'Keep playing']); if (c === 0) { wipe(); location.reload(); } };
}
