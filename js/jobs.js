// Workplaces. A shift is a run of spelling words dressed up as the work: each word you spell is one
// Lumen in your pocket (plus a tip for every ten in a row).
import { G, save } from './save.js';
import { spellRound } from './spell.js';
import { $, rich, openPanel, closePanel, toast, banner, addCoins } from './ui.js';
import { SFX } from './audio.js';
import { NPCS } from './npcs.js';
import { workRig } from './interior.js';
import { payRate, minutesLeft } from './double.js';

export const JOBS = {
  bakery:   { name: 'Marigold’s Bakery', boss: 'marigold', icon: '🎂', job: 'Cake-writer', ok: ['🎂', '🧁', '🥐', '🍰', '🥧'], no: '🫠',
    intro: 'Every cake in Spell Town has a word piped on top in icing. Today we have a {banquet} order and the icing bag is full. Write each word just right, love.', scene: 'Pipe each word onto a cake in swirly icing.' },
  post:     { name: 'The Owl Post', boss: 'hollis', icon: '🦉', job: 'Letter-sorter', ok: ['✉️', '📨', '🦉', '📦', '💌'], no: '🪶',
    intro: 'The owls cannot read, you see. They fly to whatever word is written on the {packet}. Spell the word, and the letter flies off to the right house.', scene: 'Address each letter so the owls know where to fly.' },
  gazette:  { name: 'The Spell Town Gazette', boss: 'nell', icon: '📰', job: 'Typesetter', ok: ['📰', '🗞', '✒️', '📃', '🖋'], no: '💧',
    intro: 'Every letter on our press is a little metal block, and every block has to go in the right place. A single slip and the whole town reads nonsense over breakfast. It would be a small {disaster}.', scene: 'Set each word in metal type for tomorrow’s paper.' },
  florist:  { name: 'Larkspur Blooms', boss: 'larkspur', icon: '🌷', job: 'Flower-namer', ok: ['🌷', '🌸', '🌻', '🌼', '🌺', '💐'], no: '🥀',
    intro: 'Our flowers only open when someone calls them by a word, spelled properly. Do it right and they bloom. A {jonquil} once waited three weeks for a good speller.', scene: 'Whisper a word to each bud and watch it bloom.' },
  guild:    { name: 'The Lamplighters’ Guild', boss: 'wick', icon: '🏮', job: 'Lamplighter', ok: ['🏮', '🕯', '💡', '✨', '🔥'], no: '💨',
    intro: 'In Spell Town the lanterns are lit by words. Spell one cleanly and the flame takes. Spell it wrong and you get a puff of smoke and a very {cantankerous} lantern.', scene: 'Light each lantern on the street with a word.' },
  library:  { name: 'The Hushless Library', boss: 'folio', icon: '📚', job: 'Shelver', ok: ['📕', '📗', '📘', '📙', '📓'], no: '📄',
    intro: 'Books here shelve themselves, if you tell them their word. They get very {restive} otherwise and wander off into the wrong section.', scene: 'Tell each book its word so it flies to its shelf.' },
  potions:  { name: 'Fennimore’s Potions', boss: 'hester', icon: '⚗️', job: 'Potion-labeller', ok: ['⚗️', '🧪', '🫙', '🍶', '💧'], no: '💥',
    intro: 'A potion with the wrong label is a potion that makes someone sneeze bubbles for a week. Label each bottle, carefully. This is an {apothecary}, not a joke shop.', scene: 'Write a label on each bubbling bottle.' },
  toys:     { name: 'Tock’s Toyworks', boss: 'tock', icon: '🧸', job: 'Toy-winder', ok: ['🧸', '🪀', '🪁', '🚂', '🤖', '🎠'], no: '🔩',
    intro: 'Every toy has a little brass key, and every key has a word engraved on it. Spell the word and the toy springs to life! Mostly. One wooden puppet only ever bows, but we love him anyway.', scene: 'Engrave each wind-up key so its toy comes alive.' },
  stables:  { name: 'Barnaby Stables', boss: 'barnaby', icon: '🐴', job: 'Stable-hand', ok: ['🐴', '🦄', '🐎', '🥕', '🍎'], no: '🐾',
    intro: 'Each horse has its name stitched on its blanket, and they are very proud of their names. Spell them right and they trot off happy.', scene: 'Stitch each name onto a horse blanket.' },
  observatory: { name: 'The Observatory', boss: 'orrin', icon: '🔭', job: 'Star-namer', ok: ['⭐', '🌟', '✨', '🌠', '🪐', '🌙'], no: '☁️',
    intro: 'Stars here only shine once they are named. I find them, and you write their names in the {celestial} ledger. Hundreds still wait in the dark.', scene: 'Name each new star so it lights up.' },
};
const RANKS = [[0, 'New Hand'], [3, 'Apprentice'], [8, 'Journeyman'], [15, 'Expert'], [30, 'Master']];
export const rankOf = n => RANKS.filter(r => n >= r[0]).pop()[1];

export const HOOKS = { causes: [] };   // giving.js plugs in charity shifts: { on(), text, label, add(n, boss) }
export async function workShift(id, opts = {}) {
  const J = JOBS[id], boss = NPCS[J.boss], rate = payRate(id); let charity = null;   // the rate you walk in on is the rate you are paid
  const n = await new Promise(res => {
    const done = G.stats.shifts[id] || 0;
    const body = openPanel(`<div class="keeper"><div class="kn">${boss ? boss.short : ''}</div><div>${rich(J.intro)}</div></div>
      <h2>${J.icon} ${J.name}</h2><div class="sub">Job: <b>${J.job}</b> · Rank: <b>${rankOf(done)}</b> · ${done} shift${done === 1 ? '' : 's'} worked</div>
      ${rate > 1 ? `<div class="dblpay">🔔 Double pay! ${minutesLeft()} more minute${minutesLeft() > 1 ? 's' : ''} to start a shift.</div>` : ''}
      <p>Every word you spell earns <b>${rate} Lumen${rate > 1 ? 's' : ''}</b>. Ten in a row earns a tip. How long a shift?</p>
      <div class="row2"><button class="btn ghost" data-n="5">Short · 5 words</button><button class="btn" data-n="10">Shift · 10 words</button><button class="btn ghost" data-n="20">Long · 20 words</button></div>
      ${HOOKS.causes.map((c, i) => c.on() ? `<div class="charity"><p>${rich(c.text)}</p><button class="btn warm" data-n="10" data-c="${i}">💛 Work 10 words for ${c.label}</button></div>` : '').join('')}`, { onClose: () => res(0) });
    body.querySelectorAll('button[data-n]').forEach(b => b.onclick = () => { charity = b.dataset.c !== undefined ? HOOKS.causes[+b.dataset.c] : null; res(+b.dataset.n); closePanel(); });
  });
  if (!n) return null;
  let k = 0; const rig = workRig(id); if (rig) rig.begin();   // inside the shop: watch the work happen
  const r = await spellRound({ n, rate, pay: !charity, title: `${rate > 1 ? '2× ' : ''}${charity ? '💛 ' : J.icon} ${J.job} · ${J.name}${charity ? ' · for ' + charity.label : ''}`, scene: rig ? J.scene : `${J.scene}<div class="jobart"></div>`,
    art: (ok, e) => { if (rig) { if (ok) rig.hit(e.w); else rig.miss(); return; }
      const a = $('.sp-scene .jobart'); if (!a) return; const s = document.createElement('span'); s.textContent = ok ? J.ok[k++ % J.ok.length] : J.no; a.appendChild(s); } });
  if (rig) rig.end();
  const before = G.stats.shifts[id] || 0;
  if (r.right + r.missed >= Math.min(5, n)) { G.stats.shifts[id] = before + 1; const now = rankOf(before + 1); if (now !== rankOf(before)) { banner(now, J.name, '#ffd977', 3000); SFX.levelup(); addCoins(5, `promotion bonus: ${now}!`); } }
  if (charity) { if (r.right) await charity.add(r.right * rate, boss ? boss.short : J.name); }
  else if (r.right) toast(`Shift done: <b>${r.right}</b> word${r.right === 1 ? '' : 's'} spelled, <b>${r.right * rate}</b> Lumen${r.right * rate === 1 ? '' : 's'} earned${rate > 1 ? ' at double pay!' : '.'}`);
  save(); return r;
}
