// Wand duels. On your turn you pick a spell; every spell costs a number of words, and you spell them to
// cast it (each word spelled still earns a Lumen). The better you spell, the stronger the spell.
// The other side shows what it is about to do, so you can raise a shield in time. Nobody gets hurt in
// Spell Town: a beaten foe simply yields, and if you run out of puff you can try again straight away.
import * as THREE from 'three';
import { G, save } from './save.js';
import { ITEMS } from './items.js';
import { spellRound } from './spell.js';
import { $, rich, toast, banner, fade, wait, ask } from './ui.js';
import { SFX, music } from './audio.js';
import { bolt, burst, flash, dome, Lamp } from './fx.js';
import { NPCS, ensureNPC } from './npcs.js';
import { owns } from './shop.js';
import * as CR from './creatures.js';
import { makeDragon as sculptDragon } from './beasts2.js';

export const SPELLS = {
  spark:  { name: 'Spark', cost: 2, dmg: 13, color: '#ffd977', icon: '✨', item: 'sp_spark', say: 'a bright spark' },
  shield: { name: 'Bulwark', cost: 2, shield: true, color: '#8ad8ff', icon: '🛡', item: 'sp_shield', say: 'a shimmering shield' },
  heal:   { name: 'Mending Light', cost: 3, heal: 30, color: '#7aff9a', icon: '💚', item: 'sp_heal', say: 'a warm green light' },
  bolt:   { name: 'Lightning Lexicon', cost: 3, dmg: 24, color: '#b8c8ff', icon: '⚡', item: 'sp_bolt', say: 'a crackle of lightning' },
  snare:  { name: 'Bramble Snare', cost: 3, dmg: 8, snare: true, color: '#6ae07a', icon: '🌿', item: 'sp_snare', say: 'grabbing brambles' },
  storm:  { name: 'Starstorm', cost: 6, dmg: 52, color: '#ffb8f0', icon: '🌠', item: 'sp_storm', say: 'a storm of stars' },
  dawn:   { name: 'Dawnburst', cost: 10, dmg: 110, color: '#fff0a0', icon: '🌅', item: 'sp_dawn', say: 'the light of morning' },
};
// moves: [weight, kind, dmg, intent text]
export const FOES = {
  dummy:   { name: 'Practice Scarecrow', hp: 30, make: makeScarecrow, moves: [[1, 'hit', 6, 'The scarecrow wobbles, ready to flop a straw arm at you (6)']], color: '#e8c870' },
  inkwyrm: { name: 'The Inkwyrm', hp: 80, make: () => creature(() => sculptDragon({ id: 'inkwyrm', body: '#1c1a3a', belly: '#3a3070', accent: '#9a8aff', wing: '#3a2a8a', glow: '#7a5aff', iris: '#c8a0ff', pupil: 'slit', eyeGlow: '#7a5aff' }), 1.25, null, '#5a3aff'), color: '#7a5aff',
    moves: [[3, 'hit', 12, 'The Inkwyrm rears back to spit a glob of ink (12)'], [1, 'charge', 0, 'The Inkwyrm swallows a whole puddle of ink. Its next spit will be huge!'], [1, 'guard', 0, 'The Inkwyrm coils up tight behind its tail']] },
  golem:   { name: 'The Briar Golem', hp: 110, make: () => creature(CR.makeBookGolem, 2.2, '#2a5a2a', '#9aff6a'), color: '#6ae07a',
    moves: [[3, 'hit', 14, 'The Briar Golem swings a thorny arm (14)'], [1, 'charge', 0, 'The Briar Golem roots its feet. Its next blow will be twice as hard!'], [1, 'heal', 18, 'The Briar Golem begins to grow new leaves']] },
  wraith:  { name: 'The Hush Wraith', hp: 120, make: makeWraith, color: '#a8b8d8',
    moves: [[3, 'hit', 15, 'The Hush Wraith gathers a cold whisper (15)'], [1, 'silence', 0, 'The Hush Wraith reaches for your voice: your next spell costs one more word'], [1, 'charge', 0, 'The Hush Wraith grows quiet... too quiet. Something big is coming']] },
  morwenna:{ name: 'Morwenna Quell, the Unwriter', hp: 200, vrm: 'morwenna', color: '#c08aff', phase2: 'Morwenna raises her wand to the clock face. The letters of the town lift into the air around her!',
    moves: [[3, 'hit', 17, 'Morwenna flicks an unwriting hex (17)'], [1, 'charge', 0, 'Morwenna draws every lost letter toward her wand. Her next hex will be enormous!'], [1, 'silence', 0, 'Morwenna whispers your words away: your next spell costs one more word'], [1, 'guard', 0, 'Morwenna wraps herself in a cloak of blank pages']] },
};
// the duelling ladder at the Duelling Green: town spellers who like a friendly match
export const LADDER = [
  { id: 'otis', hp: 45, prize: 15, moves: [[1, 'hit', 8, 'Otis winds up a wobbly spark (8)']] },
  { id: 'juniper', hp: 60, prize: 20, moves: [[3, 'hit', 10, 'Juniper twirls her wand for a kite-string zap (10)'], [1, 'guard', 0, 'Juniper ducks behind a gust of wind']] },
  { id: 'zephyr', hp: 80, prize: 30, moves: [[3, 'hit', 12, 'Zephyr lines up a whistling gust (12)'], [1, 'charge', 0, 'Zephyr spins up a whirlwind. The next gust will be double!']] },
  { id: 'quill', hp: 100, prize: 40, moves: [[3, 'hit', 14, 'Constable Quill readies a regulation stunning spark (14)'], [1, 'guard', 0, 'Constable Quill raises a by-the-book shield']] },
  { id: 'ilse', hp: 140, prize: 60, moves: [[3, 'hit', 16, 'Ilse levels her wand with perfect form (16)'], [1, 'charge', 0, 'Ilse traces a rune in the air. Her next spell will be twice as strong'], [1, 'silence', 0, 'Ilse taps your wand: your next spell costs one more word']] },
];

let E, W, P; export function initDuel(e, w, p) { E = e; W = w; P = p; }
export const D = { on: false };

export function knownSpells() { return Object.keys(SPELLS).filter(k => k === 'spark' || (G.inv[SPELLS[k].item] || 0) > 0 || (G.flags.spells || []).includes(k)); }
export function learn(k) { G.flags.spells = G.flags.spells || []; if (!G.flags.spells.includes(k)) G.flags.spells.push(k); save(); }

// startDuel(foeId or ladder entry, { at: {x, z, dir}, intro, music }) -> true if you won
export async function startDuel(foeKey, o = {}) {
  const def = typeof foeKey === 'string' ? FOES[foeKey] : Object.assign({ name: NPCS[foeKey.id].name, vrm: foeKey.id, color: '#ffd977' }, foeKey);
  const at = o.at || { x: W.arena.x, z: W.arena.z, dir: 0 };
  const ux = Math.sin(at.dir), uz = Math.cos(at.dir);
  const me = { x: at.x - ux * 5.5, z: at.z - uz * 5.5 }, them = { x: at.x + ux * 5.5, z: at.z + uz * 5.5 };
  await fade(true);
  D.on = true; P.locked = true; const prevMount = G.equip.mount; if (P.mount) P.dismount();
  P.place(me.x, me.z, at.dir);
  // the foe
  let foe, npc = null;
  if (def.vrm) { npc = NPCS[def.vrm]; npc.save = { x: npc.x, z: npc.z, ry: npc.ry, hidden: npc.hidden, wander: npc.wander }; npc.hidden = false; npc.wander = 0; npc.busy = true; npc.keep = true;
    foe = await ensureNPC(def.vrm); npc.x = them.x; npc.z = them.z; npc.ry = at.dir + Math.PI; npc.talking = true; foe.visible = true; }
  else { foe = await def.make(); foe.position.set(them.x, W.groundAt(them.x, them.z, 50), them.z); foe.rotation.y = at.dir + Math.PI; E.scene.add(foe); }
  const foeY = () => (foe.position.y || 0) + (def.vrm ? (npc.kid ? 1.0 : 1.3) : 1.6 * (foe.userData.h || 1));
  // camera: from the side, both of you in view
  const side = new THREE.Vector3(uz, 0, -ux), gy = P.pos.y;
  const camAt = () => { P.lookAt = { pos: new THREE.Vector3(at.x + side.x * 12 - ux * 3, gy + 4.5, at.z + side.z * 12 - uz * 3), target: new THREE.Vector3(at.x, gy + 1.4, at.z) }; };
  camAt(); document.body.classList.add('cine'); $('#duel').classList.add('on');
  music.cue(o.music || 'battle');
  await fade(false);

  const S = { me: 100, meMax: 100, foe: def.hp, foeMax: def.hp, shield: null, snared: false, charge: 1, guard: false, silence: 0, phase: 1 };
  const power = (ITEMS[G.equip.wand] || ITEMS.w_twig).power || 1;
  const hud = () => { $('.du-side.me .du-name').textContent = G.name; $('.du-side.foe .du-name').textContent = def.name;
    $('.du-side.me .du-hp i').style.width = Math.max(0, S.me / S.meMax * 100) + '%'; $('.du-side.foe .du-hp i').style.width = Math.max(0, S.foe / S.foeMax * 100) + '%';
    $('.du-side.me .du-tags').textContent = [S.shield ? '🛡 Shielded' : '', S.silence ? '🤫 Hushed' : ''].filter(Boolean).join(' · ');
    $('.du-side.foe .du-tags').textContent = [S.snared ? '🌿 Snared' : '', S.guard ? '🛡 Guarding' : '', S.charge > 1 ? '🔥 Charged' : ''].filter(Boolean).join(' · '); };
  const pick = () => { const tot = def.moves.reduce((a, m) => a + m[0], 0); let r = Math.random() * tot; for (const m of def.moves) { r -= m[0]; if (r <= 0) return m; } return def.moves[0]; };
  const wandTip = () => { const v = new THREE.Vector3(); if (P.avatar.userData.wandTip) P.avatar.userData.wandTip.getWorldPosition(v); else v.set(P.pos.x, P.pos.y + 1.2, P.pos.z); return v; };
  const foeHit = () => { if (def.vrm) { const A = foe.userData.A; A.act = 'Hit_Chest'; setTimeout(() => { A.act = null; }, 700); } else { let t = 0; const r0 = foe.rotation.z; const f = () => { t += 0.016; foe.rotation.z = r0 + Math.sin(t * 40) * 0.08 * Math.max(0, 1 - t * 3); if (t < 0.4) requestAnimationFrame(f); else foe.rotation.z = r0; }; f(); } };
  hud();
  let won = false;
  if (o.intro) { $('.du-intent').innerHTML = rich(o.intro); await wait(2600); }
  turns: for (;;) {
    let next = pick(); if (S.snared) next = [0, 'snared', 0, `${def.name} is tangled in brambles and cannot move this turn!`];
    $('.du-intent').innerHTML = rich(next[1] === 'hit' ? next[3].replace(/\((\d+)\)/, (m, d) => `(${Math.round(d * S.charge)})`) : next[3]);
    // your turn: choose a spell
    const known = knownSpells();
    const k = await new Promise(res => { const box = $('.du-spells'); box.innerHTML = '';
      for (const id of known) { const s = SPELLS[id], cost = s.cost + S.silence; const b = document.createElement('button'); b.style.setProperty('--c', s.color);
        b.innerHTML = `<b>${s.icon} ${s.name}</b><span>${cost} words · ${s.dmg ? Math.round(s.dmg * power) + ' power' : s.heal ? '+' + s.heal + ' puff' : s.shield ? 'blocks next' : ''}</span>`;
        b.onclick = () => { box.innerHTML = ''; res(id); }; box.appendChild(b); }
      const run = document.createElement('button'); run.style.setProperty('--c', '#888'); run.innerHTML = '<b>🏳 Leave</b><span>try again later</span>'; run.onclick = () => { box.innerHTML = ''; res(null); }; box.appendChild(run);
    });
    if (!k) { won = null; break; }
    const sp = SPELLS[k], cost = sp.cost + S.silence; S.silence = 0;
    const r = await spellRound({ n: cost, title: `${sp.icon} Cast ${sp.name}!`, scene: `Spell ${cost} word${cost > 1 ? 's' : ''} to cast ${rich(sp.say)}. Every word counts.`, quit: false });
    const q = r.right / cost; P.avatar.userData.A.cast = 1.1; SFX.cast(cost); await wait(350);
    if (q === 0) { burst(wandTip(), '#888888', 20, 2, 0.6, 0.3); toast('The spell fizzles! Not one word landed.'); }
    else if (sp.shield) { S.shield = dome(new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z), sp.color, 1.5); S.shieldQ = q; SFX.shield(); }
    else if (sp.heal) { const h = Math.round(sp.heal * q * (0.8 + power * 0.2)); S.me = Math.min(S.meMax, S.me + h); burst(new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z), sp.color, 70, 3, 1.2, 0.4, -2); SFX.heal(); toast(`+${h} puff`); }
    else { await bolt(wandTip(), new THREE.Vector3(foe.position.x, foeY(), foe.position.z), sp.color, k === 'storm' || k === 'dawn' ? 0.8 : 0.45, k === 'dawn' ? 2.4 : k === 'storm' ? 1.6 : 1);
      if (k === 'storm' || k === 'dawn') for (let i = 0; i < (k === 'dawn' ? 10 : 6); i++) setTimeout(() => bolt(new THREE.Vector3(foe.position.x + (Math.random() - 0.5) * 6, foeY() + 14, foe.position.z + (Math.random() - 0.5) * 6), new THREE.Vector3(foe.position.x, foeY(), foe.position.z), sp.color, 0.4, 1.2), i * 120);
      let dmg = Math.round(sp.dmg * q * power * (q === 1 ? 1.15 : 1) * (S.guard ? 0.5 : 1)); S.foe -= dmg; flash(new THREE.Vector3(foe.position.x, foeY(), foe.position.z), sp.color, 40); SFX.hit(); foeHit();
      toast(`${q === 1 ? '*Perfect!* ' : ''}${sp.name} hits for <b>${dmg}</b>${S.guard ? ' (guarded)' : ''}`); if (sp.snare) S.snared = true; }
    S.guard = false; hud(); await wait(700);
    if (S.foe <= 0) {
      if (def.phase2 && S.phase === 1) { S.phase = 2; S.foe = Math.round(S.foeMax * 0.5); $('.du-intent').innerHTML = rich(def.phase2); burst(new THREE.Vector3(foe.position.x, foeY() + 1, foe.position.z), ['#c08aff', '#ffd977', '#8ad8ff'], 200, 10, 2, 0.6, 0); SFX.boom(); hud(); await wait(3000); continue; }
      won = true; break; }
    // their turn
    if (S.snared && next[1] === 'snared') { S.snared = false; await wait(400); hud(); continue; }
    const kind = next[1];
    if (kind === 'hit') { const from = new THREE.Vector3(foe.position.x, foeY(), foe.position.z); if (def.vrm) foe.userData.A.cast = 1;
      await bolt(from, new THREE.Vector3(P.pos.x, P.pos.y + 1.2, P.pos.z), def.color, 0.5); let dmg = Math.round(next[2] * S.charge); S.charge = 1;
      if (S.shield) { dmg = Math.round(dmg * (1 - S.shieldQ)); S.shield.removeFromParent(); S.shield = null; SFX.shield(); toast(dmg ? `Your shield soaks up most of it: only <b>${dmg}</b>` : 'Your shield blocks it completely!'); }
      if (dmg) { S.me -= dmg; P.avatar.userData.A.act = 'Hit_Chest'; setTimeout(() => { P.avatar.userData.A.act = null; }, 650); SFX.hit(); } }
    else if (kind === 'charge') { S.charge = 2; burst(new THREE.Vector3(foe.position.x, foeY(), foe.position.z), def.color, 60, 2, 1.2, 0.5, -3); }
    else if (kind === 'guard') { S.guard = true; dome(new THREE.Vector3(foe.position.x, foeY() - 0.4, foe.position.z), def.color, 2.2); setTimeout(() => {}, 0); }
    else if (kind === 'heal') { S.foe = Math.min(S.foeMax, S.foe + next[2]); burst(new THREE.Vector3(foe.position.x, foeY(), foe.position.z), '#9aff6a', 50, 2, 1, 0.4, -2); }
    else if (kind === 'silence') { S.silence = 1; }
    hud(); await wait(600);
    if (S.me <= 0) { won = false; break; }
  }
  $('.du-intent').innerHTML = ''; $('.du-spells').innerHTML = '';
  if (S.shield) S.shield.removeFromParent();
  if (won) { SFX.fanfare(); banner('You win!', def.name + (def.vrm ? ' bows' : ' yields'), '#ffd977', 3000); burst(new THREE.Vector3(foe.position.x, foeY(), foe.position.z), ['#ffd977', '#ffffff', def.color], 220, 9, 2.2, 0.5, 1);
    if (def.vrm) { foe.userData.A.gesture = 'raise'; foe.userData.A.mood = { happy: 1 }; setTimeout(() => { foe.userData.A.gesture = null; foe.userData.A.mood = null; }, 2500); }
    G.stats.duelsWon = (G.stats.duelsWon || 0) + 1; await wait(2600); }
  else if (won === false) { banner('Out of puff!', 'Shake it off and try again', '#ff9ac0', 2600); P.avatar.userData.A.act = 'Sitting_Idle_Loop'; await wait(2400); P.avatar.userData.A.act = null; }
  await fade(true);
  $('#duel').classList.remove('on'); document.body.classList.remove('cine'); P.lookAt = null; P.locked = false; D.on = false;
  if (npc) { Object.assign(npc, { x: npc.save.x, z: npc.save.z, ry: npc.save.ry, hidden: npc.save.hidden, wander: npc.save.wander }); npc.busy = false; npc.keep = false; npc.talking = false; }
  else { foe.removeFromParent(); }
  if (o.after) P.place(o.after.x, o.after.z, o.after.yaw);
  if (prevMount && owns(prevMount)) { G.equip.mount = prevMount; P.setMount(prevMount, true); }
  music.cue(o.after_music || 'journey'); save();
  await fade(false);
  if (won === false && o.retry !== false) { const a = await ask('Try again?', 'Every duel can be tried again, as many times as you like. Your Lumens are safe.', ['Duel again', 'Not now']); if (a === 0) return startDuel(foeKey, o); }
  return won;
}

// ---------------------------------------------------------------- foes built in code
function creature(make, scale, tintCol, glowCol) {
  const inner = make(); inner.scale.setScalar(scale); const g = new THREE.Group(); g.add(inner); g.userData.h = scale * 0.6;
  if (tintCol) inner.traverse(m => { if (!m.isMesh || !m.material) return; m.material = m.material.clone(); if (m.material.emissive && m.material.emissiveIntensity > 0.5) m.material.emissive.set(glowCol); else if (m.material.color) m.material.color.lerp(new THREE.Color(tintCol), 0.65); });
  const l = new Lamp(glowCol, 4, 10, 1.5); l.position.y = 2; g.add(l);
  E.onUpdate((dt, t) => { if (!g.parent) return; inner.tick && inner.tick(dt, t); });
  return g;
}
function makeScarecrow() {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), M('#6a4a2a')); post.position.y = 1.1; g.add(post);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), M('#6a4a2a')); arm.rotation.z = Math.PI / 2; arm.position.y = 1.6; g.add(arm);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.8, 10), M('#8a5a9a')); body.position.y = 1.45; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), M('#e8d0a0')); head.position.y = 2.15; g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 12), M('#3a2a5a')); hat.position.y = 2.6; g.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 16), M('#3a2a5a')); brim.position.y = 2.35; g.add(brim);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: '#1a1a1a' })); e.position.set(s * 0.1, 2.2, 0.25); g.add(e); }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.015, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: '#3a1a1a' })); smile.position.set(0, 2.1, 0.26); smile.rotation.z = Math.PI; g.add(smile);
  for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.3, 4), M('#e8c870')); s.position.set((k < 5 ? -1 : 1) * 0.92, 1.55, (k % 5 - 2) * 0.04); s.rotation.z = (k < 5 ? 1 : -1) * 1.9; g.add(s); }
  g.userData.h = 0.8; return g;
}
function makeWraith() {
  const g = new THREE.Group(); g.userData.h = 1.1;
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 24, 6, true), new THREE.MeshStandardMaterial({ color: '#3a4060', roughness: 1, transparent: true, opacity: 0.85, side: THREE.DoubleSide, emissive: '#1a2040' }));
  cloak.position.y = 1.9; g.add(cloak);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), cloak.material); hood.position.y = 3.5; g.add(hood);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#c8e8ff' })); e.position.set(s * 0.17, 3.42, 0.42); g.add(e); }
  const l = new Lamp('#a8c8ff', 5, 10, 1.5); l.position.set(0, 3.3, 0.8); g.add(l);
  E.onUpdate((dt, t) => { if (!g.parent) return; g.position.y += Math.sin(t * 1.5) * 0.004; cloak.scale.x = 1 + Math.sin(t * 2) * 0.04; });
  return g;
}
