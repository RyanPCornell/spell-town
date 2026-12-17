// Renderer, post-processing and adaptive quality for iPad-first play.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function makeEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const isTouch = matchMedia('(pointer: coarse)').matches;
  let pr = Math.min(devicePixelRatio, isTouch ? 1.5 : 2); renderer.setPixelRatio(pr);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.25;
  const camera = new THREE.PerspectiveCamera(55, 1, 0.15, 1400);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.55, 0.82); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // adaptive quality: watch the frame time and step the resolution down (or back up)
  let acc = 0, frames = 0; const Q = { level: 2, bloom: true };
  function adapt(dt) {
    acc += dt; frames++;
    if (acc < 2) return; const fps = frames / acc; acc = 0; frames = 0;
    if (fps < 45 && pr > 0.75) { pr = Math.max(0.75, pr - 0.25); renderer.setPixelRatio(pr); resize(); }
    else if (fps < 30 && Q.bloom) { Q.bloom = false; bloom.enabled = false; }
    else if (fps > 58 && pr < Math.min(devicePixelRatio, isTouch ? 1.5 : 2)) { pr = Math.min(pr + 0.25, 2); renderer.setPixelRatio(pr); resize(); }
    Q.fps = Math.round(fps); Q.pr = pr;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); window.__crash && window.__crash('The iPad ran out of graphics memory.', null); });
  let bad = 0;
  const clock = new THREE.Clock();
  const updaters = new Set();
  function loop() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    updaters.forEach(f => { try { f(dt, t); } catch (e) { if (!f.err) { f.err = 1; console.error(e); } } }); adapt(dt);
    try { composer.render(); bad = 0; } catch (e) { if (++bad === 1) console.error(e); if (bad === 30 && window.__crash) window.__crash('Spell Town stopped drawing.', e); }
  }
  renderer.setAnimationLoop(loop);
  return { THREE, renderer, scene, camera, composer, bloom, Q, isTouch, onUpdate: f => updaters.add(f), offUpdate: f => updaters.delete(f) };
}
