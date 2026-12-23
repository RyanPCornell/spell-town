// Two stories that cross the whole valley: Sixty Winters Late (five lost letters) and The Littlest Star.
// The words are in questdata.js; here is the star's journey home, the star that stays in the sky afterwards, and what people say later.
import * as THREE from 'three';
import { G, save } from './save.js';
import { glowTex } from './build.js';
import { burst, flash, every } from './fx.js';
import { banner, wait } from './ui.js';
import { SFX, music } from './audio.js';
import { ISLAND } from './questdata.js';
import { addScripts } from './quests.js';
import * as T from './talk.js';

let E, W, P, star = null;
const HOME = new THREE.Vector3(60, 330, -560);          // its place in the sky: north, over Observatory Hill

export function initStories(e, w, p, CHAT) {
  E = e; W = w; P = p; addScripts({ starHome });
  if (G.flags.littleStar) hang();
  const done = id => G.quests[id] && G.quests[id].done, add = (who, id, line) => { const L = CHAT[who]; if (Array.isArray(L) && done(id)) L.unshift(line); };
  add('hollis', 's_letters', 'I have pinned Dad’s letter up over the sorting desk. The new desk. It is bolted to the wall, so nothing can ever get stuck behind it.');
  add('wynn', 's_letters', 'It thundered on Tuesday! I sang the whole song, and Biscuit put his head in my lap. Just like she said he would.');
  add('fenna', 's_letters', 'A man came to the edge of the wood last night, carrying a lantern. He said, I believe I owe you a thank-you. We talked until the moths went to bed.');
  add('keeper', 's_letters', 'I told Tobias about the letter. He laughed until he cried. Then he gave me a kite.');
  add('orrin', 's_star', 'Your star was out before all the others tonight. It always is. I think it likes to be early, in case somebody is walking home.');
  add('wick', 's_star', 'I look up at that little star of yours when I light the first lantern. Colleagues, you might say.');
}

function sprite(size, op = 1, color = '#fff6cc') { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false })); s.scale.setScalar(size); return s; }
function body(k) { const g = new THREE.Group(); g.add(sprite(k), sprite(k * 0.4, 1, '#ffffff')); for (const r of [0, Math.PI / 2]) { const ray = sprite(k * 1.7, 0.75); ray.scale.set(k * 2.1, k * 0.09, 1); ray.material.rotation = r; g.add(ray); } return g; }
function hang() {                                        // it stays there for good, and twinkles twice
  if (star) return; star = body(46); star.position.copy(HOME); E.scene.add(star);
  every((dt, t) => { const p = t % 3.2, a = Math.exp(-(((p - 0.5) / 0.14) ** 2)) + Math.exp(-(((p - 1.0) / 0.14) ** 2)); star.scale.setScalar(0.85 + a * 0.5); star.visible = !W.inside; });
}

async function starHome() {
  const I = ISLAND('crown'), from = new THREE.Vector3(P.pos.x, P.pos.y + 1.4, P.pos.z), out = new THREE.Vector3(HOME.x - from.x, 0, HOME.z - from.z).normalize();
  await T.open(null);
  await T.say('The Littlest Star', 'I can see my place. Look. There is a little gap, just there.');
  await T.say('The Littlest Star', 'It is a long way up. And it is quite dark.');
  await T.say('you', 'You don’t have to be brave. Just think about somebody.');
  await T.say('The Littlest Star', 'I will think about you.');
  T.close();
  document.body.classList.add('cine'); P.locked = true; music.cue('theme');
  const s = body(1.6); s.position.copy(from); E.scene.add(s); SFX.heal();
  const cam = from.clone().addScaledVector(out, -7).add(new THREE.Vector3(2.5, 0.6, 0)), look = from.clone(); P.lookAt = { pos: cam, target: look };
  const end = HOME.clone(), up = from.clone().add(new THREE.Vector3(0, 6, 0)); let t = 0, trail = 0;
  try {
    await new Promise(res => every(dt => { t += dt;
      if (t < 2.6) { const k = t / 2.6, e = k * k * (3 - 2 * k); s.position.lerpVectors(from, up, e); s.position.x += Math.sin(t * 5) * 0.25; }
      else { const k = Math.min(1, (t - 2.6) / 4.6), e = k * k * k; s.position.lerpVectors(up, end, e); s.scale.setScalar(1 + e * 26); }
      look.copy(s.position).sub(cam).normalize().multiplyScalar(10).add(cam);
      trail -= dt; if (trail < 0 && t < 5.4) { trail = 0.07; burst(s.position, ['#fff2a8', '#ffffff'], 5, 0.8, 1.1, 0.16, 0.6); }
      if (t > 7.2) { res(); return false; } }));
    s.removeFromParent(); G.flags.littleStar = 1; save(); hang(); SFX.fanfare(); flash(from, '#fff2a8', 40, 1);
    banner('Home', 'the littlest star', '#fff2a8', 3600); await wait(4200);
  } finally { s.removeFromParent(); G.flags.littleStar = 1; hang(); P.lookAt = null; P.locked = false; document.body.classList.remove('cine'); }
}
