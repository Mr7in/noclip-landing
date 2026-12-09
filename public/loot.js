// Three stacked loot boxes. Tap the front one: it spins, the lid bursts open, a soft light shaft rises,
// and a reward card carrying the note flies out, turns to face you, then drops into the slot below.
// Falls back to the plain buttons if WebGL is unavailable.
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
  const mUnder = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const mTrim = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, emissiveIntensity: 0.25 });
  const mGem = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.2, emissiveIntensity: 1.4 });
  const mIn = new THREE.MeshStandardMaterial({ color: 0x0c0718, emissiveIntensity: 0.6 });

  // soft textures: round glow, and a light shaft that fades to the sides and upwards
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const glowTex = tex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const shaftTex = tex(128, 256, (g, w, h) => {
    const x = g.createLinearGradient(0, 0, w, 0); x.addColorStop(0, 'rgba(255,255,255,0)'); x.addColorStop(.5, 'rgba(255,255,255,1)'); x.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = x; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const y = g.createLinearGradient(0, 0, 0, h); y.addColorStop(0, 'rgba(0,0,0,0)'); y.addColorStop(.75, 'rgba(0,0,0,.85)'); y.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = y; g.fillRect(0, 0, w, h);
  });

  const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false });
  const glow = new THREE.Sprite(glowMat); scene.add(glow);
  const shaftGeo = new THREE.PlaneGeometry(1.9, 3.4); shaftGeo.translate(0, 1.7, 0);
  const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0, depthWrite: false });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat); scene.add(shaft);
  const lamp = new THREE.PointLight(0xffffff, 0, 8); scene.add(lamp);

  const PN = 260, ppos = new Float32Array(PN * 3), pvel = new Float32Array(PN * 3);
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const pm = new THREE.PointsMaterial({ map: glowTex, size: 0.2, transparent: true, opacity: 0, depthWrite: false });
  const sparks = new THREE.Points(pgeo, pm); sparks.frustumCulled = false; scene.add(sparks);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false });

  // the reward card that comes out of the box, drawn with the note text
  const CW = 720, CH = 420, cardCanvas = document.createElement('canvas'); cardCanvas.width = CW; cardCanvas.height = CH;
  const cg = cardCanvas.getContext('2d'), cardTex = new THREE.CanvasTexture(cardCanvas); cardTex.colorSpace = THREE.SRGBColorSpace;
  cardTex.anisotropy = 4;
  const cardMat = new THREE.MeshBasicMaterial({ map: cardTex, transparent: true, depthTest: false, depthWrite: false, opacity: 1 });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5 * CH / CW), cardMat);
  card.renderOrder = 10; card.visible = false; scene.add(card);
  function drawCard(text) {
    const c1 = css('--violet'), c2 = css('--pink'), r = 44;
    cg.clearRect(0, 0, CW, CH);
    cg.save(); cg.beginPath(); cg.roundRect(8, 8, CW - 16, CH - 16, r); cg.clip();
    const gr = cg.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, c1); gr.addColorStop(1, c2); cg.fillStyle = gr; cg.fillRect(0, 0, CW, CH);
    const sh = cg.createLinearGradient(0, 0, 0, CH); sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); cg.fillStyle = sh; cg.fillRect(0, 0, CW, CH);
    cg.restore();
    cg.lineWidth = 6; cg.strokeStyle = 'rgba(255,255,255,.55)'; cg.beginPath(); cg.roundRect(11, 11, CW - 22, CH - 22, r - 3); cg.stroke();
    cg.fillStyle = 'rgba(255,255,255,.85)'; cg.font = '600 30px "Instrument Sans",sans-serif'; cg.textBaseline = 'top';
    cg.fillText('From the box', 52, 44);
    let size = 58, lines;
    const wrap = s => { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (cg.measureText(t).width > CW - 104 && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; };
    do { cg.font = '800 ' + size + 'px "Bricolage Grotesque",sans-serif'; lines = wrap(text); size -= 4; } while (lines.length * size * 1.12 > CH - 150 && size > 30);
    size += 4; const lh = size * 1.1, top = 100 + (CH - 150 - lines.length * lh) / 2;
    cg.fillStyle = '#fff'; lines.forEach((l, i) => cg.fillText(l, 52, top + i * lh));
    cardTex.needsUpdate = true;
  }

  function paint() {
    const c1 = css('--violet'), c2 = css('--pink'), l2 = css('--lt2');
    mBase.color.set(c1); mLid.color.set(c2); mUnder.color.set(c2).multiplyScalar(0.45);
    mTrim.color.set(l2).lerp(new THREE.Color('#ffffff'), 0.55); mTrim.emissive.set(l2);
    mGem.color.set(l2); mGem.emissive.set(l2); mIn.emissive.set(l2);
    shaftMat.color.set(l2); glowMat.color.set(l2); pm.color.set(l2); lamp.color.set(l2);
  }

  function makeBox() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const add = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
    add(new THREE.BoxGeometry(1.4, 0.9, 1.0), mBase, 0, 0.45, 0, body);
    add(new THREE.BoxGeometry(1.47, 0.1, 1.07), mTrim, 0, 0.83, 0, body);
    add(new THREE.BoxGeometry(1.47, 0.08, 1.07), mTrim, 0, 0.04, 0, body);
    for (const x of [-0.48, 0.48]) add(new THREE.BoxGeometry(0.14, 0.92, 1.05), mTrim, x, 0.45, 0, body);
    add(new THREE.BoxGeometry(1.22, 0.02, 0.82), mIn, 0, 0.9, 0, body);
    const pivot = new THREE.Group(); pivot.position.set(0, 0.9, -0.5); body.add(pivot);
    add(new THREE.BoxGeometry(1.5, 0.014, 1.1), mUnder, 0, -0.004, 0.5, pivot);
    add(new THREE.BoxGeometry(1.46, 0.34, 1.06), mLid, 0, 0.17, 0.5, pivot);
    add(new THREE.BoxGeometry(1.5, 0.08, 1.1), mTrim, 0, 0.05, 0.5, pivot);
    for (const x of [-0.48, 0.48]) add(new THREE.BoxGeometry(0.14, 0.33, 1.09), mTrim, x, 0.19, 0.5, pivot);
    add(new THREE.BoxGeometry(0.3, 0.3, 0.1), mTrim, 0, 0.19, 1.06, pivot);
    const gem = add(new THREE.OctahedronGeometry(0.11), mGem, 0, 0.19, 1.13, pivot);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28), shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.005; g.add(sh);
    scene.add(g);
    return { g, body, pivot, gem, sh, p: new THREE.Vector3(), s: 1, phase: 'wait', t: 0, sent: false };
  }
  const SLOTS = [[0, 0, 0, 1], [1.15, 0, -1.5, 0.84], [-1.15, 0, -2.6, 0.72]];
  const queue = [makeBox(), makeBox(), makeBox()];
  queue.forEach((b, i) => { b.p.set(SLOTS[i][0], 0, SLOTS[i][2]); b.s = SLOTS[i][3]; });
  let active = null, last = 0, vis = true, w = 0, h = 0;
  paint();

  function size() {
    w = cv.clientWidth; h = cv.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    const z = 4.9 * Math.max(1, 1.05 / camera.aspect);   // keep the boxes and the card in frame on narrow screens
    camera.position.set(0, 2.2, z); camera.lookAt(0, 1.15, -0.9); camera.updateProjectionMatrix();
  }
  addEventListener('resize', size);
  addEventListener('noclip:theme', () => requestAnimationFrame(paint));

  function fire(b) {
    for (let i = 0; i < PN; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 1.6, up = 2.5 + Math.random() * 4.5;
      ppos[i * 3] = b.g.position.x + (Math.random() - 0.5) * 0.9; ppos[i * 3 + 1] = 1.2; ppos[i * 3 + 2] = b.g.position.z + (Math.random() - 0.5) * 0.5;
      pvel[i * 3] = Math.cos(a) * r; pvel[i * 3 + 1] = up; pvel[i * 3 + 2] = Math.sin(a) * r * 0.6;
    }
    pm.opacity = 1;
    drawCard((window.noclipPeek && window.noclipPeek()) || 'A login is not activity.');
    card.visible = true; cardMat.opacity = 1; b.sent = false;
    if (navigator.vibrate) try { navigator.vibrate([20, 40, 60]); } catch (e) {}
  }
  function deliver(b) {
    if (b.sent) return; b.sent = true;
    const v = card.position.clone().project(camera), rc = cv.getBoundingClientRect();
    dispatchEvent(new CustomEvent('noclip:box', { detail: { x: rc.left + (v.x * 0.5 + 0.5) * rc.width, y: rc.top + (-v.y * 0.5 + 0.5) * rc.height } }));
  }
  function tap() {
    if (active || !queue.length) return;
    active = queue[0]; active.phase = 'spin'; active.t = still ? 0.95 : 0;
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
  }
  cv.addEventListener('click', tap);
  cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });

  const outBack = q => { const c = 1.9; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); };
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
          const f = Math.exp(-a * 1.1), fadeIn = Math.min(a * 6, 1);
          glowMat.opacity = 0.6 * f * fadeIn; glow.scale.setScalar(2.6 + a * 1.4);
          shaftMat.opacity = 0.65 * f * fadeIn; shaft.scale.set(1, Math.min(a * 5, 1), 1);
          lamp.intensity = 5 * f; mIn.emissiveIntensity = 1.6 * f + 0.6;

          // reward card: rises out of the box spinning, settles facing the viewer, then drops into the slot
          const mouth = y + 0.9 * sc, c = Math.max(a - 0.08, 0), q = Math.min(c / 0.75, 1);
          let cy = mouth + 0.12 + 0.85 * outBack(q) + Math.sin(t * 2.2) * 0.04 * q, cs = 0.2 + 0.8 * Math.min(q * 1.3, 1), spin = (1 - q) * Math.PI * 3;
          if (a > 2.7) {
            deliver(b);
            const d = Math.min((a - 2.7) / 0.4, 1), e = d * d;
            cy -= 1.6 * e; cs *= 1 - 0.55 * e; cardMat.opacity = 1 - e;
          }
          card.position.set(b.p.x, cy, b.p.z + 0.55);
          card.quaternion.copy(camera.quaternion); card.rotateY(spin); card.scale.setScalar(cs);
          if (a > 3.15) {
            card.visible = false;
            if (queue.length > 1) { b.phase = 'leave'; b.t = 0; }
            else { b.phase = 'done'; active = null; }
          }
        }
        if (b.phase === 'leave') {
          const q = Math.min(b.t / 0.45, 1);
          sc = b.s * 1.16 * (1 - q * q); y = 0.26 + q * 1.2; ry = q * 3;
          glowMat.opacity *= 0.85; shaftMat.opacity *= 0.85; lamp.intensity *= 0.85;
          if (q >= 1) { scene.remove(b.g); queue.shift(); active = null; glowMat.opacity = shaftMat.opacity = 0; lamp.intensity = 0; return; }
        }
        glow.position.set(b.p.x, y + 1.1, b.p.z + 0.1);
        shaft.position.set(b.p.x, y + 0.86, b.p.z); shaft.quaternion.copy(camera.quaternion);
        lamp.position.set(b.p.x, y + 1.3, b.p.z + 0.4);
      } else if (b.phase === 'done') {
        ry = Math.sin(t * 0.6) * 0.25; y = 0.08; sc = b.s * 1.1;
        glowMat.opacity *= 0.97; shaftMat.opacity *= 0.97; lamp.intensity *= 0.97;
      }
      b.g.position.set(b.p.x + sx, 0, b.p.z); b.body.position.y = y; b.body.rotation.y = ry;
      b.body.scale.set(sc, sc * sy, sc); b.sh.scale.setScalar(sc * (1 - y * 0.35));
      b.gem.rotation.y = t * 2;
    });
    if (pm.opacity > 0.01) {
      for (let i = 0; i < PN * 3; i += 3) { ppos[i] += pvel[i] * dt; ppos[i + 1] += pvel[i + 1] * dt; ppos[i + 2] += pvel[i + 2] * dt; pvel[i + 1] -= 6 * dt; }
      pgeo.attributes.position.needsUpdate = true; pm.opacity *= Math.exp(-dt * 1.2);
    } else pm.opacity = 0;
    renderer.render(scene, camera);
  }
  cv.closest('.widget').classList.add('loot-on');
  size();
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) last = performance.now() / 1000; }, { rootMargin: '100px' }).observe(cv);
  renderer.setAnimationLoop(frame);
}
