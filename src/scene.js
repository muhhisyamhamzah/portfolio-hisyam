import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* Ashima 3D simplex noise (MIT) */
const SNOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const SMOKE_FRAG = /* glsl */ `
precision highp float;
uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; uniform float uIntensity;
varying vec2 vUv;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<4;i++){ v+=a*noise(p); p=m*p; a*=0.5; } return v*1.07; }
void main(){
  vec2 p=(vUv-0.5)*vec2(uRes.x/uRes.y,1.0);
  float t=uTime*0.045;
  vec2 m=uMouse*0.12;
  vec2 q=vec2(fbm(p*1.15+t+m), fbm(p*1.15-t+vec2(3.1,1.7)));
  vec2 r=vec2(fbm(p*1.5+2.0*q+vec2(1.7,9.2)+t*1.4), fbm(p*1.5+2.0*q+vec2(8.3,2.8)-t));
  float f=fbm(p*1.05+2.3*r);
  float band=abs(fract(f*3.2)-0.5);
  float ribbon=smoothstep(0.09,0.0,band);
  float haze=smoothstep(0.32,0.0,band)*0.28;
  float vign=smoothstep(1.15,0.1,length(p*vec2(0.62,1.1)));
  float flow=exp(-pow((p.y+0.04+0.16*sin(p.x*1.4+t*2.6))*2.0,2.0));
  float a=(ribbon*0.9+haze)*vign*(0.25+0.75*flow)*smoothstep(0.25,0.75,f);
  vec3 col=vec3(0.6,0.57,0.53)*a*uIntensity;
  gl_FragColor=vec4(col,1.0);
}`;

const POINTS_VERT = /* glsl */ `
uniform float uTime; uniform float uPR; uniform float uSize;
attribute float aScale; attribute float aSeed;
varying float vAlpha; varying float vSeed;
void main(){
  vec3 p=position;
  p.y+=sin(uTime*0.35+aSeed*6.283)*0.18;
  p.x+=cos(uTime*0.25+aSeed*12.0)*0.08;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*aScale*uPR*(1.0/-mv.z);
  vAlpha=(0.3+0.7*fract(aSeed*7.13))*(0.55+0.45*sin(uTime*0.9+aSeed*40.0));
  vSeed=aSeed;
}`;
const POINTS_FRAG = /* glsl */ `
uniform vec3 uColor; uniform vec3 uAccent; uniform float uOpacity;
varying float vAlpha; varying float vSeed;
void main(){
  float d=length(gl_PointCoord-0.5);
  float a=smoothstep(0.5,0.05,d)*vAlpha*uOpacity;
  vec3 c=mix(uColor,uAccent,step(0.82,fract(vSeed*3.7)));
  gl_FragColor=vec4(c,a);
}`;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch { return false; }
}

export function createScene(canvas, { reduced = false } = {}) {
  if (!hasWebGL()) return null;

  const isSmall = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // Anggaran piksel: layar Retina besar tidak perlu dirender penuh
  const PIXEL_BUDGET = isSmall ? 1.4e6 : 2.2e6;
  let quality = 1; // diturunkan oleh kualitas adaptif
  const pickDPR = () => Math.max(0.6, Math.min(window.devicePixelRatio, 1.5,
    Math.sqrt(PIXEL_BUDGET / (window.innerWidth * window.innerHeight))) * quality);
  renderer.setPixelRatio(pickDPR());
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.setClearColor(0x020101, 1);

  /* ---- Lapisan 1: asap ---- */
  const bgScene = new THREE.Scene();
  const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const smokeU = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uMouse: { value: new THREE.Vector2() },
    uIntensity: { value: 0 },
  };
  const smoke = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: smokeU,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: SMOKE_FRAG,
      depthTest: false, depthWrite: false,
    }),
  );
  bgScene.add(smoke);
  const SMOKE_SCALE = 0.5;
  const smokeRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const sizeSmoke = () => {
    const pr = renderer.getPixelRatio() * SMOKE_SCALE;
    smokeRT.setSize(Math.ceil(window.innerWidth * pr), Math.ceil(window.innerHeight * pr));
  };
  sizeSmoke();
  const showScene = new THREE.Scene();
  showScene.add(new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { tSmoke: { value: smokeRT.texture } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: 'uniform sampler2D tSmoke; varying vec2 vUv; void main(){ gl_FragColor=texture2D(tSmoke,vUv); }',
      depthTest: false, depthWrite: false,
    }),
  ));

  /* ---- Lapisan 2: bola krom + partikel ---- */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose?.();
  pmrem.dispose();
  scene.environmentIntensity = 0.42;

  const key = new THREE.DirectionalLight(0xffe2b8, 1.3);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(0xffffff, 0.8);
  rim.position.set(-4, -2, -3);
  scene.add(key, rim);

  const blobU = { uTime: { value: 0 }, uAmp: { value: 0.22 }, uFreq: { value: 1.15 } };
  const blobMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f887e, metalness: 1, roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.08,
  });
  blobMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, blobU);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uAmp; uniform float uFreq;
        ${SNOISE}
        float disp(vec3 p){
          float n=snoise(p*uFreq+vec3(0.0,uTime*0.22,uTime*0.13));
          n+=0.35*snoise(p*uFreq*2.4-vec3(uTime*0.18));
          return n*uAmp;
        }
        vec3 orthoOf(vec3 v){ return normalize(abs(v.x)>abs(v.z)?vec3(-v.y,v.x,0.0):vec3(0.0,-v.z,v.y)); }`)
      .replace('#include <beginnormal_vertex>', `
        vec3 _t=orthoOf(normal); vec3 _b=normalize(cross(normal,_t));
        const float _e=0.012;
        vec3 _p0=position+normal*disp(position);
        vec3 _pt=position+_t*_e; _pt+=normal*disp(_pt);
        vec3 _pb=position+_b*_e; _pb+=normal*disp(_pb);
        vec3 objectNormal=normalize(cross(_pt-_p0,_pb-_p0));
        #ifdef USE_TANGENT
          vec3 objectTangent=vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed=_p0;');
  };
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, isSmall ? 14 : 24), blobMat);
  const group = new THREE.Group();
  group.add(blob);
  scene.add(group);

  const count = isSmall ? 900 : 1800;
  const pos = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = 2.2 + Math.pow(Math.random(), 0.7) * 4.2;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.6, r * Math.sin(ph) * Math.sin(th) - 1], i * 3);
    scales[i] = 0.3 + Math.random() * 0.9;
    seeds[i] = Math.random();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  const pU = {
    uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uSize: { value: 15 },
    uColor: { value: new THREE.Color(0xdddad5) }, uAccent: { value: new THREE.Color(0xcdb88f) }, uOpacity: { value: 0 },
  };
  const points = new THREE.Points(pGeo, new THREE.ShaderMaterial({
    uniforms: pU, vertexShader: POINTS_VERT, fragmentShader: POINTS_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(points);

  /* ---- Post-processing ---- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(showScene, bgCam));
  const mainPass = new RenderPass(scene, camera);
  mainPass.clear = false;
  composer.addPass(mainPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.24, 0.4, 0.9);
  // Glow dirender setengah resolusi: blur-nya lebar, jadi bedanya tidak terlihat, tapi kerja GPU turun ~4x
  const bloomSetSize = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => bloomSetSize(Math.ceil(w / 2), Math.ceil(h / 2));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---- Status yang dikendalikan scroll (main.js) ---- */
  const state = { x: 0.9, y: -0.1, scale: 0, rotY: 0, smoke: 0, particles: 0, amp: 0.22, spin: 0 };
  const mouse = new THREE.Vector2();
  const mouseLerp = new THREE.Vector2();
  const timer = new THREE.Timer();
  timer.connect(document);
  let elapsed = 0;

  let frameNo = 0, smokeDirty = true;
  function render() {
    blobU.uAmp.value = state.amp;
    smokeU.uIntensity.value = state.smoke;
    pU.uOpacity.value = state.particles;
    group.position.set(state.x + mouseLerp.x * 0.15, state.y + mouseLerp.y * 0.1, 0);
    group.scale.setScalar(Math.max(state.scale, 0.0001));
    group.visible = state.scale > 0.001;
    if (smokeDirty || (frameNo & 1) === 0) {
      renderer.setRenderTarget(smokeRT);
      renderer.render(bgScene, bgCam);
      renderer.setRenderTarget(null);
      smokeDirty = false;
    }
    frameNo++;
    composer.render();
  }

  // Kualitas adaptif: kalau rata-rata frame di bawah ~50 fps, turunkan resolusi bertahap, lalu matikan bloom
  let frames = 0, acc = 0, level = 0, fastWindows = 0, graceUntil = 1.5;
  const LEVELS = [
    { quality: 1, bloom: true }, { quality: 0.8, bloom: true }, { quality: 0.65, bloom: true },
    { quality: 0.65, bloom: false }, { quality: 0.5, bloom: false },
  ];
  function applyQuality() {
    quality = LEVELS[level].quality;
    bloom.enabled = LEVELS[level].bloom;
    renderer.setPixelRatio(pickDPR());
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(window.innerWidth, window.innerHeight);
    pU.uPR.value = renderer.getPixelRatio();
    sizeSmoke(); smokeDirty = true;
    graceUntil = elapsed + 1; // beri waktu sebelum mengukur lagi
  }
  function adapt(raw) {
    // Abaikan jeda tab, kompilasi shader, dan detik-detik setelah resize/ganti kualitas
    if (raw > 0.25 || elapsed < graceUntil) { frames = 0; acc = 0; return; }
    frames++; acc += raw;
    if (frames < 40) return;
    const avg = acc / frames; frames = 0; acc = 0;
    if (avg > 1 / 50 && level < LEVELS.length - 1) { level++; fastWindows = 0; applyQuality(); }
    else if (avg < 1 / 58 && level > 0) { if (++fastWindows >= 4) { level--; fastWindows = 0; applyQuality(); } }
    else fastWindows = 0;
  }

  // Layar 120/144 Hz: 3D cukup digambar ~60-72 fps. Scroll halaman tetap mengikuti refresh rate penuh,
  // dan GPU punya ruang lebih untuk menggulir. Canvas yang tidak digambar ulang tetap menampilkan frame terakhir.
  const MIN_STEP = 1 / 75;
  let pending = 0;
  function tick() {
    timer.update();
    pending += timer.getDelta();
    if (pending < MIN_STEP) return;
    const raw = pending; pending = 0;
    adapt(raw);
    const dt = Math.min(raw, 0.05);
    elapsed += dt;
    mouseLerp.lerp(mouse, 1 - Math.pow(0.001, dt));
    blobU.uTime.value = elapsed;
    smokeU.uTime.value = elapsed;
    smokeU.uMouse.value.copy(mouseLerp);
    pU.uTime.value = elapsed;
    blob.rotation.y += dt * (0.12 + state.spin);
    blob.rotation.x = THREE.MathUtils.lerp(blob.rotation.x, -mouseLerp.y * 0.35, 0.06);
    group.rotation.y = state.rotY + mouseLerp.x * 0.35;
    points.rotation.y += dt * 0.02;
    state.spin *= 0.92;
    render();
  }

  let running = false, userPaused = false;
  function loopOn() { if (!reduced && !running && !userPaused) { running = true; renderer.setAnimationLoop(tick); } }
  function loopOff() { running = false; renderer.setAnimationLoop(null); }
  function start() { userPaused = false; loopOn(); }
  function stop() { userPaused = true; loopOff(); render(); }
  document.addEventListener('visibilitychange', () => (document.hidden ? loopOff() : loopOn()));

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(pickDPR());
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    pU.uPR.value = renderer.getPixelRatio();
    smokeU.uRes.value.set(w, h);
    sizeSmoke(); smokeDirty = true;
    graceUntil = elapsed + 1.5;
    if (!running) render();
  }
  window.addEventListener('resize', resize);

  // Kompilasi shader paralel selama loader tampil, maksimal 4 detik
  const ready = Promise.race([
    Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(bgScene, bgCam)]).catch(() => {}),
    new Promise((r) => setTimeout(r, 4000)),
  ]);

  return {
    ready,
    state,
    isSmall,
    setMouse(x, y) { mouse.set(x, y); },
    requestRender() { if (!running) render(); },
    start,
    stop,
  };
}
