// Three stacked loot boxes. Tap the front one: it spins, the lid flies open, light and particles pour out,
// and the page shows the note that was inside. Falls back to the plain buttons if WebGL is unavailable.
import * as THREE from './three.module.min.js';

const cv = document.getElementById('loot');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { /* keep fallback */ }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2.5, 5, 4); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(-3, 2, -2); scene.add(rim);

  const mBase = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.15 });
  const mLid = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.15 });
  const mTrim = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, emissiveIntensity: 0.25 });
  const mGem = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.2, emissiveIntensity: 1.4 });
  const mIn = new THREE.MeshStandardMaterial({ color: 0x0c0718, emissiveIntensity: 0 });
  const mUnder = new THREE.MeshStandardMaterial({ color: 0x1a1230, roughness: 0.8 });
  function paint() {
    const c1 = css('--violet'), c2 = css('--pink'), l1 = css('--lt1'), l2 = css('--lt2');
    mBase.color.set(c1); mLid.color.set(c2); mTrim.color.set(l2).lerp(new THREE.Color('#ffffff'), 0.55); mTrim.emissive.set(l2);
    mGem.color.set(l2); mGem.emissive.set(l2); mIn.emissive.set(l2);
    beamMat.color.set(l2); glowMat.color.set(l2); pm.color.set(l2);
  }

  // glow sprite + light beam + particles, shared by whichever box is opening
  const gc = document.createElement('canvas'); gc.width = gc.height = 128;
  const g2 = gc.getContext('2d'), rg = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128);
  const glowMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0, depthWrite: false });
  const glow = new THREE.Sprite(glowMat); scene.add(glow);
  const beamMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.42, 3.2, 28, 1, true), beamMat); scene.add(beam);
  const lamp = new THREE.PointLight(0xffffff, 0, 8); scene.add(lamp);
  const PN = 320, ppos = new Float32Array(PN * 3), pvel = new Float32Array(PN * 3);
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const pm = new THREE.PointsMaterial({ size: 0.11, transparent: true, opacity: 0, depthWrite: false });
  const sparks = new THREE.Points(pgeo, pm); sparks.frustumCulled = false; scene.add(sparks);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false });

  function makeBox() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.0), mBase); base.position.y = 0.45; body.add(base);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.47, 0.1, 1.07), mTrim); band.position.y = 0.83; body.add(band);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.47, 0.08, 1.07), mTrim); foot.position.y = 0.04; body.add(foot);
    for (const x of [-0.48, 0.48]) { const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 1.05), mTrim); strap.position.set(x, 0.45, 0); body.add(strap); }
    const inside = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.02, 0.82), mIn); inside.position.y = 0.9; body.add(inside);
    const pivot = new THREE.Group(); pivot.position.set(0, 0.9, -0.5); body.add(pivot);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.34, 1.06), mLid); lid.position.set(0, 0.17, 0.5); pivot.add(lid);
    const lband = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.1), mTrim); lband.position.set(0, 0.05, 0.5); pivot.add(lband);
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.014, 1.1), mUnder); under.position.set(0, -0.004, 0.5); pivot.add(under);
    for (const x of [-0.48, 0.48]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.33, 1.09), mTrim); s.position.set(x, 0.19, 0.5); pivot.add(s); }
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), mTrim); lock.position.set(0, 0.19, 1.06); pivot.add(lock);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), mGem); gem.position.set(0, 0.19, 1.13); pivot.add(gem);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28), shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.005; g.add(sh);
    scene.add(g);
    return { g, body, pivot, gem, sh, p: new THREE.Vector3(), s: 1, phase: 'wait', t: 0 };
  }
  const SLOTS = [[0, 0, 0, 1], [1.15, 0, -1.5, 0.84], [-1.15, 0, -2.6, 0.72]];
  const queue = [makeBox(), makeBox(), makeBox()];
  queue.forEach((b, i) => { b.p.set(SLOTS[i][0], 0, SLOTS[i][2]); b.s = SLOTS[i][3]; });
  let active = null, opened = 0, last = 0, vis = true, w = 0, h = 0;
  paint();

  function size() {
    w = cv.clientWidth; h = cv.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    const z = 4.7 * Math.max(1, 1.02 / camera.aspect);   // keep all three boxes in frame on narrow screens
    camera.position.set(0, 2.35, z); camera.lookAt(0, 0.85, -0.9); camera.updateProjectionMatrix();
  }
  addEventListener('resize', size);
  addEventListener('noclip:theme', () => requestAnimationFrame(paint));

  function fire(b) {
    for (let i = 0; i < PN; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 1.7, up = 3.2 + Math.random() * 5;
      ppos[i * 3] = b.g.position.x + (Math.random() - 0.5) * 0.9; ppos[i * 3 + 1] = b.g.position.y + 0.95; ppos[i * 3 + 2] = b.g.position.z + (Math.random() - 0.5) * 0.5;
      pvel[i * 3] = Math.cos(a) * r; pvel[i * 3 + 1] = up; pvel[i * 3 + 2] = Math.sin(a) * r * 0.6;
    }
    pm.opacity = 1; opened++;
    const v = new THREE.Vector3(b.g.position.x, b.g.position.y + 1.5, b.g.position.z).project(camera), rc = cv.getBoundingClientRect();
    dispatchEvent(new CustomEvent('noclip:box', { detail: { x: rc.left + (v.x * 0.5 + 0.5) * rc.width, y: rc.top + (-v.y * 0.5 + 0.5) * rc.height, n: opened } }));
  }
  function tap() {
    if (active || !queue.length) return;
    active = queue[0]; active.phase = 'spin'; active.t = still ? 0.95 : 0;
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
  }
  cv.addEventListener('click', tap);
  cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });

  function frame(ms) {
    if (!vis) return;
    const t = ms / 1000, dt = Math.min(t - last, 0.05); last = t;
    const k = 1 - Math.exp(-dt * 7);
    queue.forEach((b, i) => {
      const sl = SLOTS[i];
      b.p.x += (sl[0] - b.p.x) * k; b.p.z += (sl[2] - b.p.z) * k; b.s += (sl[3] - b.s) * k;
      let y = Math.sin(t * 1.7 + i * 2.1) * 0.05 + 0.06, ry = Math.sin(t * 0.9 + i) * 0.28 + (i === 0 ? 0.2 : 0), sc = b.s, sx = 0, sy = 1;
      if (b === active) {
        b.t += dt;
        if (b.phase === 'spin') {
          const q = Math.min(b.t / 0.95, 1), e = q * q * (3 - 2 * q);
          ry = e * Math.PI * 4 + 0.2 * (1 - e); y = Math.sin(q * Math.PI * 0.5) * 0.7; sc = b.s * (1 + 0.16 * e);
          sx = q * q * 0.07 * Math.sin(t * 70);
          if (q > 0.86) sy = 1 - (q - 0.86) / 0.14 * 0.14;          // squash before the pop
          if (q >= 1) { b.phase = 'pop'; b.t = 0; fire(b); }
        }
        if (b.phase === 'pop') {
          const a = b.t;
          b.pivot.rotation.x = -1.95 * (1 - Math.exp(-a * 9) * Math.cos(a * 10));
          ry = 0; y = 0.7 - 0.5 * Math.min(a / 0.9, 1) + 0.06; sc = b.s * 1.16;
          sy = 1 + 0.22 * Math.exp(-a * 7) * Math.sin(a * 16);
          const f = Math.exp(-a * 1.5);
          glowMat.opacity = 0.75 * f * Math.min(a * 12, 1); glow.scale.setScalar(3.4 + a * 2.2);
          beamMat.opacity = 0.55 * Math.exp(-a * 1.3) * Math.min(a * 12, 1); beam.scale.set(1, Math.min(a * 9, 1), 1);
          lamp.intensity = 5 * f; mIn.emissiveIntensity = 1.6 * f + 0.6;
          if (a > 1.7) {
            if (queue.length > 1) { b.phase = 'leave'; b.t = 0; }
            else { b.phase = 'done'; active = null; }
          }
        }
        if (b.phase === 'leave') {
          const q = Math.min(b.t / 0.45, 1);
          sc = b.s * 1.16 * (1 - q * q); y = 0.26 + q * 1.2; ry = q * 3;
          if (q >= 1) { scene.remove(b.g); queue.shift(); active = null; glowMat.opacity = beamMat.opacity = 0; lamp.intensity = 0; return; }
        }
        glow.position.set(b.p.x, y + 1.15, b.p.z + 0.2); beam.position.set(b.p.x, y + 0.9 + 1.6 * beam.scale.y, b.p.z); lamp.position.set(b.p.x, y + 1.3, b.p.z + 0.4);
      } else if (b.phase === 'done') { ry = Math.sin(t * 0.6) * 0.25; y = 0.08; sc = b.s * 1.1; }
      b.g.position.set(b.p.x + sx, 0, b.p.z); b.body.position.y = y; b.body.rotation.y = ry;
      b.body.scale.set(sc, sc * sy, sc); b.sh.scale.setScalar(sc * (1 - y * 0.35));
      b.gem.rotation.y = t * 2;
    });
    if (pm.opacity > 0.01) {
      for (let i = 0; i < PN * 3; i += 3) { ppos[i] += pvel[i] * dt; ppos[i + 1] += pvel[i + 1] * dt; ppos[i + 2] += pvel[i + 2] * dt; pvel[i + 1] -= 7.5 * dt; }
      pgeo.attributes.position.needsUpdate = true; pm.opacity *= Math.exp(-dt * 1.4);
    } else pm.opacity = 0;
    renderer.render(scene, camera);
  }
  cv.closest('.widget').classList.add('loot-on');
  size();
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) last = performance.now() / 1000; }, { rootMargin: '100px' }).observe(cv);
  renderer.setAnimationLoop(frame);
}
