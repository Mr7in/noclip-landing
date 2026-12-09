// Attention orb: a gradient blob that follows the pointer and grows as mechanics are found.
import * as THREE from './three.module.min.js';

const canvas = document.getElementById('gl');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
camera.position.z = 7;

const noise = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.22 }, uKick: { value: 0 }, uC1: { value: new THREE.Color('#7C3AED') }, uC2: { value: new THREE.Color('#DB2777') }, uC3: { value: new THREE.Color('#FF9ED1') } };
const orb = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.25, 96),
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: noise + `
      uniform float uTime;uniform float uAmp;uniform float uKick;
      varying vec3 vN;varying float vD;varying vec3 vP;
      void main(){
        float d=snoise(normal*1.35+uTime*0.22)+0.35*snoise(normal*3.4-uTime*0.3);
        vD=d;vN=normalize(normalMatrix*normal);
        vec3 p=position+normal*d*(uAmp+uKick*0.35);
        vP=(modelViewMatrix*vec4(p,1.0)).xyz;
        gl_Position=projectionMatrix*vec4(vP,1.0);
      }`,
    fragmentShader: `
      uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;
      varying vec3 vN;varying float vD;varying vec3 vP;
      void main(){
        vec3 violet=uC1;vec3 pink=uC2;vec3 hot=uC3;
        float t=smoothstep(-0.9,0.9,vN.x*0.7+vN.y*0.5+vD*0.55);
        vec3 c=mix(violet,pink,t);
        float f=pow(1.0-max(dot(normalize(-vP),normalize(vN)),0.0),2.4);
        c=mix(c,hot,f*0.75);
        c+=0.10*vD;
        gl_FragColor=vec4(c,1.0);
      }`
  })
);
scene.add(orb);

// particles orbiting the orb
const N = 700, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
const a = new THREE.Color('#7C3AED'), b = new THREE.Color('#DB2777'), c = new THREE.Color();
for (let i = 0; i < N; i++) {
  const r = 1.9 + Math.random() * 2.6, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
  pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
  pos[i * 3 + 1] = r * Math.cos(ph) * 0.75;
  pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  c.copy(a).lerp(b, Math.random());
  col.set([c.r, c.g, c.b], i * 3);
}
const pg = new THREE.BufferGeometry();
pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
const dots = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.85 }));
const rig = new THREE.Group();
rig.add(orb, dots);
scene.add(rig);

// finale burst: particles thrown from the centre when the last mechanic is found
const BN = 2200, bpos = new Float32Array(BN * 3), bvel = new Float32Array(BN * 3), bcol = new Float32Array(BN * 3);
for (let i = 0; i < BN; i++) { c.copy(a).lerp(b, Math.random()).lerp(new THREE.Color('#ffffff'), Math.random() * 0.5); bcol.set([c.r, c.g, c.b], i * 3); }
const bg = new THREE.BufferGeometry();
bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
bg.setAttribute('color', new THREE.BufferAttribute(bcol, 3));
const boom = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
boom.visible = false;
scene.add(boom);

let w = 0, h = 0, mx = 0, my = 0, tx = 0, ty = 0, scrollT = 0, level = 0, kick = 0, fin = -1, fired = false, last = 0;
function size() {
  w = innerWidth; h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', size); size();
addEventListener('pointermove', e => { tx = e.clientX / w * 2 - 1; ty = e.clientY / h * 2 - 1; }, { passive: true });
addEventListener('noclip:found', e => { level = e.detail; kick = 1; if (still) frame(0); });
addEventListener('noclip:finale', () => { if (still) return; fin = 0; fired = false; canvas.classList.add('front'); });

function fire() {
  for (let i = 0; i < BN; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), v = 2.5 + Math.random() * 9;
    bpos[i * 3] = bpos[i * 3 + 1] = bpos[i * 3 + 2] = 0;
    bvel[i * 3] = Math.sin(ph) * Math.cos(th) * v;
    bvel[i * 3 + 1] = Math.cos(ph) * v;
    bvel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * v * 0.6;
  }
  boom.visible = true; boom.material.opacity = 1;
}

function frame(ms) {
  const t = ms / 1000, raw = Math.min(t - last, 0.5), dt = Math.min(raw, 0.05); last = t;
  mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
  const sc = Math.min(scrollY / (h * 0.9), 1);
  scrollT += (sc - scrollT) * 0.08;
  kick *= 0.94;
  const wide = w > 760;
  const halfH = Math.tan(camera.fov * Math.PI / 360) * camera.position.z, half = halfH * camera.aspect;
  // desktop: large on the right, then parked at the right edge.
  // mobile: centred in the lower half of the first screen, then a sliver at the right edge.
  const x0 = wide ? half * 0.6 : 0, x1 = wide ? half * 1.1 : half * 1.25;
  const y0 = wide ? 0.1 : -halfH * 0.5, y1 = wide ? -0.2 : 0.2;
  let x = x0 + (x1 - x0) * scrollT + mx * 0.25;
  let y = y0 + (y1 - y0) * scrollT - my * 0.2;
  let s = (wide ? 1 : Math.min(half / 1.9, 0.72)) * (1 - scrollT * 0.3) * (1 + level * 0.05 + kick * 0.12);
  let amp = 0.2 + level * 0.035;

  if (fin >= 0) {
    fin += raw;
    const base = wide ? 1 : Math.min(half / 1.6, 0.85);
    if (fin < 0.5) {                      // charge: pull to the centre and shrink
      const k = fin / 0.5, e = k * k;
      x += (0 - x) * e; y += (0 - y) * e; s += (base * 0.25 - s) * e; amp = 0.2 + k * 0.5;
    } else {
      if (!fired) { fired = true; fire(); }
      const k = Math.min((fin - 0.5) / 2.6, 1), spring = 1 + 0.9 * Math.exp(-k * 7) * Math.cos(k * 22);
      const back = k * k * k;             // drift home at the end
      x = x * back; y = y * back; s = base * spring * (1 - back) + s * back; amp = 0.5 - 0.25 * k;
      for (let i = 0; i < BN * 3; i += 3) {
        bpos[i] += bvel[i] * dt; bpos[i + 1] += bvel[i + 1] * dt; bpos[i + 2] += bvel[i + 2] * dt;
        bvel[i] *= 0.985; bvel[i + 1] = bvel[i + 1] * 0.985 - 1.2 * dt; bvel[i + 2] *= 0.985;
      }
      bg.attributes.position.needsUpdate = true;
      boom.material.opacity = Math.max(1 - k * 1.1, 0);
      if (k >= 1) { fin = -1; boom.visible = false; canvas.classList.remove('front'); }
    }
  }

  rig.position.set(x, y, 0);
  rig.scale.setScalar(s);
  orb.rotation.y = t * 0.12 + mx * 0.6; orb.rotation.x = my * 0.4;
  dots.rotation.y = -t * 0.05 + mx * 0.3; dots.rotation.x = 0.3 + my * 0.2;
  uniforms.uTime.value = t * (fin >= 0 ? 2.5 : 1); uniforms.uAmp.value = amp; uniforms.uKick.value = kick;
  renderer.render(scene, camera);
}

if (still) { frame(0); addEventListener('scroll', () => frame(0), { passive: true }); }
else renderer.setAnimationLoop(ms => { if (!document.hidden) frame(ms); });
canvas.classList.add('on');

// theme change: recolour the orb, its particles and the finale burst
addEventListener('noclip:theme', e => {
  const [c1, c2, c3] = e.detail;
  uniforms.uC1.value.set(c1); uniforms.uC2.value.set(c2); uniforms.uC3.value.set(c3);
  const A = new THREE.Color(c1), B = new THREE.Color(c2), W = new THREE.Color('#ffffff'), k = new THREE.Color();
  for (let i = 0; i < N; i++) { k.copy(A).lerp(B, Math.random()); col.set([k.r, k.g, k.b], i * 3); }
  pg.attributes.color.needsUpdate = true;
  for (let i = 0; i < BN; i++) { k.copy(A).lerp(B, Math.random()).lerp(W, Math.random() * 0.5); bcol.set([k.r, k.g, k.b], i * 3); }
  bg.attributes.color.needsUpdate = true;
  kick = 1; if (still) frame(0);
});
