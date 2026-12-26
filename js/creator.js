// Make your speller: a name, a look, hair, eyes and clothes. The model turns on a little stage by the fountain.
import * as THREE from 'three';
import { G, save } from './save.js';
import { BASES, HAIR, EYES, CLOTH, makeAvatar, applyLook } from './look.js';
import { $, el, rich } from './ui.js';
import { SFX } from './audio.js';

export function runCreator(E, W) {
  return new Promise(async done => {
    const { scene, camera } = E;
    const look = G.look || { base: 'kid-c', hair: HAIR[3], eyes: EYES[2], top: CLOTH[5], bottom: CLOTH[10] };
    let name = G.name || '';
    const spot = new THREE.Vector3(0, 0, 16); const stage = new THREE.Group(); stage.position.copy(spot); scene.add(stage);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, 2.2), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; stage.add(ring);
    const key = new THREE.PointLight('#ffe0c0', 3.5, 8, 1.4); key.position.set(1.2, 2.2, 2.2); stage.add(key);
    const rim = new THREE.PointLight('#a080ff', 5, 8, 1.4); rim.position.set(-1.5, 2, -1.5); stage.add(rim);
    let model = null, spin = 0, loadingBase = null;
    const tick = (dt, t) => { if (model) { model.tick(dt, t); model.rotation.y = Math.sin(t * 0.4) * 0.5 + spin; } ring.rotation.z = t * 0.3; camera.position.set(spot.x + 0.15, 1.25, spot.z + 3.3); camera.lookAt(spot.x + 0.6, 0.95, spot.z); };
    E.onUpdate(tick);
    async function loadBase() { if (loadingBase === look.base) return; loadingBase = look.base; $('.cr-wait').textContent = 'Summoning...';
      const p = await makeAvatar(look); if (loadingBase !== look.base) { p.dispose(); return; }
      if (model) { model.removeFromParent(); model.dispose(); } model = p; window.__cr = p; stage.add(p); p.userData.A.gesture = 'wave'; setTimeout(() => p.userData.A.gesture = null, 1600); $('.cr-wait').textContent = ''; }
    const body = $('.cr-body');
    const sw = (label, key, list) => `<div class="cr-row"><label>${label}</label><div class="swatches" data-k="${key}">${list.map(c => `<button style="background:${c}" data-c="${c}" class="${look[key] === c ? 'on' : ''}"></button>`).join('')}</div></div>`;
    body.innerHTML = `<div class="cr-row"><label>Your name</label><input type="text" id="crName" maxlength="16" placeholder="Type your name" value="${name.replace(/"/g, '')}" autocomplete="off" autocapitalize="words"></div>
      <div class="cr-row"><label>Look</label><div class="looks">${BASES.map(b => `<button data-b="${b.id}" class="${look.base === b.id ? 'on' : ''}">${b.label}</button>`).join('')}</div><div class="cr-wait"></div></div>
      ${sw('Hair', 'hair', HAIR)}${sw('Eyes', 'eyes', EYES)}${sw('Top', 'top', CLOTH)}${sw('Bottoms', 'bottom', CLOTH)}
      <p class="sub" style="font-size:16px;margin-top:10px">You can buy new clothes, hats, capes and wings in town.</p>`;
    body.querySelectorAll('.looks button').forEach(b => b.onclick = () => { body.querySelectorAll('.looks button').forEach(x => x.classList.toggle('on', x === b)); look.base = b.dataset.b; SFX.open(); loadBase(); });
    body.querySelectorAll('.swatches').forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); look[s.dataset.k] = b.dataset.c; SFX.key(); if (model) applyLook(model, look); });
    const nameIn = $('#crName'); nameIn.addEventListener('input', () => { name = nameIn.value; $('#crGo').disabled = !name.trim(); }); $('#crGo').disabled = !name.trim();
    nameIn.addEventListener('keydown', e => e.stopPropagation());
    $('#creator').classList.add('on'); $('#loading').classList.add('gone');
    await loadBase();
    $('#crGo').onclick = () => {
      G.name = name.trim().replace(/\s+/g, ' ').slice(0, 16); G.look = Object.assign({}, look); delete G.flags.mirror; save(true);
      SFX.levelup(); $('#creator').classList.remove('on'); E.offUpdate(tick);
      if (model) { model.removeFromParent(); model.dispose(); } stage.removeFromParent();
      done();
    };
  });
}
