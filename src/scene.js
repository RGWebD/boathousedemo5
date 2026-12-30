// The Boathouse scene: the client's own logo, extruded and set in live water, lit by any hour of the day.
import * as T from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import LOGO from './logo-path.js';

// t: 0 dawn, .33 noon, .66 dusk, 1 night
const KEYS = [
  { t: 0,   zen: '#10245a', mid: '#8a5488', hor: '#ff9f5c', sun: '#ffd9a0', lit: '#ff8f66', shade: '#3a3768', deep: '#0c2744', shal: '#3c5f80', el: 3.2,  az: 9,  ink: '#0a1730', rim: .0, glow: 1,  star: .25, tree: '#3a3560', cl: .62 },
  { t: .12, zen: '#2b6cb4', mid: '#8fb9d6', hor: '#ffe0b0', sun: '#fff0c8', lit: '#fff0dc', shade: '#8fa3c4', deep: '#0c4663', shal: '#3f98a8', el: 14,  az: 14, ink: '#0c1f42', rim: .1, glow: .5, star: 0,  tree: '#48688a', cl: .55 },
  { t: .33, zen: '#0f62b8', mid: '#4aa6df', hor: '#cdeef5', sun: '#fffbe8', lit: '#ffffff', shade: '#a9cbe2', deep: '#04667f', shal: '#2ec4bd', el: 47,  az: 22, ink: '#0c2350', rim: .25, glow: .0, star: 0, tree: '#3f7f8a', cl: .5 },
  { t: .55, zen: '#28519c', mid: '#c99a9c', hor: '#ffd08a', sun: '#ffe2a6', lit: '#ffc79a', shade: '#7a6d98', deep: '#0f3f60', shal: '#4a8c98', el: 11,  az: -10, ink: '#0b1c3c', rim: .1, glow: .5, star: 0, tree: '#55517a', cl: .58 },
  { t: .7,  zen: '#1b1f52', mid: '#a5355f', hor: '#ff7a3c', sun: '#ffb27a', lit: '#ff5f4c', shade: '#3a2657', deep: '#120f35', shal: '#5b3058', el: 1.6, az: -14, ink: '#080f26', rim: 0, glow: 1,  star: .35, tree: '#2a1c44', cl: .66 },
  { t: 1,   zen: '#040a1f', mid: '#0b1c41', hor: '#1f3d6b', sun: '#cfe0ff', lit: '#2c4470', shade: '#0a1530', deep: '#030a1a', shal: '#0c2340', el: 15,  az: 13, ink: '#03081a', rim: .12, glow: 1.25, star: 1, tree: '#071128', cl: .42 },
];
const COLS = ['zen', 'mid', 'hor', 'sun', 'lit', 'shade', 'deep', 'shal', 'ink', 'tree'], NUMS = ['el', 'az', 'rim', 'glow', 'star', 'cl'];
KEYS.forEach((k) => COLS.forEach((n) => { k[n] = new T.Color(k[n]); }));

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<OCT;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}`;

function normalsTexture() {
  const N = 256, d = new Uint8Array(N * N * 4), w = []; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) { const a = R() * 6.283, k = 2 + Math.pow(R(), 1.5) * 22, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k); w.push([x, y, R() * 6.283, 1 / Math.pow(Math.hypot(x, y) || 1, 1.15)]); }
  let m = 0; const gx = new Float32Array(N * N), gy = new Float32Array(N * N);
  const S = Float32Array.from({ length: 4096 }, (_, i) => Math.cos(i / 4096 * 6.2831853));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, b = 0; for (const q of w) { const p = ((q[0] * x + q[1] * y) / N + q[2] / 6.2831853) * 4096, s = S[p & 4095] * q[3]; a += s * q[0]; b += s * q[1]; } gx[y * N + x] = a; gy[y * N + x] = b; m = Math.max(m, Math.abs(a), Math.abs(b)); }
  for (let i = 0; i < N * N; i++) { d[i * 4] = 128 + gx[i] / m * 127; d[i * 4 + 1] = 128 + gy[i] / m * 127; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const S = 60 / 1229 / 2, WL = 590; // logo units to world; logo y of the waterline
export const DOOR = new T.Vector3((1322 - 1229) * S, (WL - 300) * S, 0);

export function createScene(canvas, { small = false, still = false } = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 9000);
  const U = { uT: { value: 0 }, sunDir: { value: new T.Vector3() } };
  [...COLS, ...NUMS].forEach((n) => { U[n] = { value: COLS.includes(n) ? new T.Color() : 0 }; });

  // sky
  const sky = new T.Mesh(new T.SphereGeometry(4000, 48, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `#define OCT ${small ? 4 : 6}\nuniform float uT,star,cl,glow;uniform vec3 zen,mid,hor,sun,lit,shade,tree,sunDir;varying vec3 d;${NOISE}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,sunDir),0.);
      vec3 c=mix(hor,mid,smoothstep(0.,.17,y));c=mix(c,zen,smoothstep(.1,.42,y));
      float night=smoothstep(.6,1.,star);
      c+=sun*(pow(s,9.)*.22*(1.-night*.88)+pow(s,60.)*.35*(1.-night*.35));
      // stars
      vec2 g=vec2(atan(v.x,-v.z)*70.,v.y*90.),id=floor(g);float h=h21(id);vec2 o=fract(g)-.5-vec2(h21(id+3.)-.5,h21(id+9.)-.5)*.7;
      c+=star*step(.86,h)*smoothstep(.11*fract(h*37.),.0,length(o))*(.55+.45*sin(uT*1.3+h*90.))*smoothstep(.05,.3,y)*vec3(.9,.95,1.);
      // clouds on a flat deck, thinner near the zenith, lit from the sun's side
      vec2 p=v.xz/(v.y+.09)*1.05+vec2(uT*.006,0.);float n=fbm(p*vec2(.75,1.5)+3.),n2=fbm(p*vec2(.75,1.5)+3.+normalize(sunDir.xz+.001)*.16);
      float a=smoothstep(1.-cl-.0,1.-cl+.32,n)*smoothstep(.0,.07,y)*(1.-smoothstep(.2,.5,y)*mix(.85,.35,min(glow,1.)));
      float e=clamp((n-n2)*4.5+.5+pow(s,5.)*.55,0.,1.);
      vec3 cc=mix(shade,lit,e)+sun*pow(s,26.)*.35;c=mix(c,cc,a*.88);
      // sun or moon
      float disc=smoothstep(.99962,.99978,s);vec3 dc=mix(vec3(1.,.96,.84),vec3(.93,.96,1.)*(.86+.14*vn(v.xy*260.)),night);c=mix(c,dc,disc*(1.-a*.45));
      // far mangrove line, broken by open water where the sun comes up
      float ang=atan(v.x,-v.z);float land=smoothstep(.06,.2,abs(ang-.13))*(.35+.65*vn(vec2(ang*7.,2.)));float ht=land*(.0065+.006*fbm(vec2(ang*95.,1.))+.0025*vn(vec2(ang*420.,4.)));
      c=mix(c,mix(tree,hor,.22),smoothstep(ht+.0007,ht-.0007,v.y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` }));
  scene.add(sky);

  // the logo, extruded
  const ink = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide,
    vertexShader: 'varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `#define OCT 3\nuniform vec3 ink,hor,sun,sunDir;uniform float rim,glow;varying vec3 w,n;${NOISE}
    void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float g=fbm(vec2(w.x*.35,w.y*7.+vn(w.xy*.6)*2.));
      vec3 c=ink*(.82+.36*g);c+=sun*max(dot(N,sunDir),0.)*.2*(1.-smoothstep(.9,1.2,glow));c+=hor*rim*.18*max(N.y+.25,0.);
      c+=vec3(1.,.55,.18)*glow*.10*exp(-length((w-vec3(${DOOR.x.toFixed(2)},${DOOR.y.toFixed(2)},0.))*vec3(.16,.2,.2)));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
  const house = new T.Group(); scene.add(house);
  const gulls = [];
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${LOGO}"/></svg>`);
  svg.paths.forEach((p) => p.toShapes(true).forEach((sh) => {
    const g = new T.ExtrudeGeometry(sh, { depth: 34, bevelEnabled: false, curveSegments: small ? 3 : 5 }); g.computeBoundingBox(); const b = g.boundingBox;
    const gull = b.max.y < 230 && b.max.x - b.min.x < 300, m = new T.Mesh(g, ink);
    if (gull) { const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2; g.translate(-cx, -cy, 0); g.scale(1, 1, .3); m.scale.set(S, -S, S); m.position.set((cx - 1229) * S, (WL - cy) * S, 0); m.userData = { x: m.position.x, y: m.position.y, p: gulls.length * 2.1 }; gulls.push(m); scene.add(m); }
    else { m.scale.set(S, -S, S); m.position.set(-1229 * S, WL * S, -34 * S); house.add(m); }
  }));
  // real pilings and deck behind the front face, so the camera finds depth when it moves
  const pile = new T.CylinderGeometry(.34, .42, 1, 10); const add = (x, z, top) => { const m = new T.Mesh(pile, ink); m.scale.y = top + 4; m.position.set(x, (top - 4) / 2, z); house.add(m); };
  [[-17.8, 9], [-9.6, 7.6], [-6.6, 7.6], [-1.6, 5.1], [5, 5.1], [9.6, 5.1], [14, 5.3], [18.6, 5.3]].forEach(([x, h], i) => { add(x, -4.2, h); if (i % 2) add(x, -8.6, h - .3); });
  const deck = new T.Mesh(new T.BoxGeometry(39, .5, 8), ink); deck.position.set(1.4, 5, -5); house.add(deck);

  // lamp light inside the house
  const px = (x, y) => new T.Vector2((x * 2 - 1229) * S, (WL - y * 2) * S);
  const shape = (pts) => new T.Shape(pts.map((p) => px(...p)));
  const lamp = new T.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float glow,uT;varying vec3 w;void main(){float f=.97+.03*sin(uT*7.)*sin(uT*3.1);float q=exp(-length((w.xy-vec2(${DOOR.x.toFixed(2)},${(DOOR.y).toFixed(2)}))*vec2(.075,.12)));vec3 c=mix(vec3(.95,.36,.08),vec3(1.,.86,.52),q)*f;gl_FragColor=vec4(c,min(glow,1.)*.96);
      #include <colorspace_fragment>
    }` });
  const lampM = new T.Mesh(new T.ShapeGeometry([shape([[606, 192], [606, 128], [650, 52], [702, 126], [702, 192]]), shape([[724, 190], [724, 132], [772, 140], [800, 160], [985, 160], [985, 186], [830, 186], [806, 190]])]), lamp);
  lampM.position.z = -.9; house.add(lampM);
  const halo = (x, y, s, o) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const k = cv.getContext('2d'), g = k.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,100,1)'); g.addColorStop(.25, 'rgba(255,150,60,.35)'); g.addColorStop(1, 'rgba(255,120,40,0)'); k.fillStyle = g; k.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const m = new T.Sprite(new T.SpriteMaterial({ map: t, blending: T.AdditiveBlending, depthWrite: false, opacity: o })); m.position.set(x, y, 1.2); m.scale.setScalar(s); m.userData.o = o; house.add(m); return m; };
  const halos = [halo(DOOR.x, DOOR.y - .4, 15, .42), halo(12.5, 5.9, 11, .22)];

  // water
  const RT = still ? 1024 : small ? 384 : 768;
  const water = new Water(new T.PlaneGeometry(8000, 8000), { textureWidth: RT, textureHeight: RT, waterNormals: normalsTexture(), fog: false, clipBias: .003 });
  const W = water.material.uniforms; ['deep', 'shal', 'hor', 'sun', 'glow', 'star'].forEach((n) => { W[n] = U[n]; }); W.sunDirection = U.sunDir; W.time = U.uT;
  water.material.fragmentShader = `uniform sampler2D mirrorSampler,normalSampler;uniform float time,glow,star;uniform vec3 sunDirection,eye,deep,shal,hor,sun;varying vec4 mirrorCoord,worldPosition;
  #include <common>
  vec2 nn(vec2 p,float s,vec2 v){return texture2D(normalSampler,p*s+v*time).xy*2.-1.;}
  void main(){vec3 e=eye-worldPosition.xyz;float D=length(e);vec3 E=e/D;vec2 p=worldPosition.xz;
    float near=1./(1.+D*.006),far=1./(1.+D*.0011);
    vec2 n=nn(p,.0062,vec2(.0052,.0034))*.9*far+nn(p.yx,.021,vec2(-.012,.0075))*.8*near+nn(p,.071,vec2(.021,-.03))*.42*near*near;
    vec3 N=normalize(vec3(n.x*.34,1.,n.y*.34));
    vec2 uv=mirrorCoord.xy/mirrorCoord.w;
    vec2 dis=vec2(n.x*.045,abs(n.y)*.10)*mix(1.,.35,1.-near);
    vec3 R=texture2D(mirrorSampler,uv+dis).rgb;
    float F=.05+.95*pow(1.-max(dot(N,E),0.),4.);F=clamp(F,0.,.94);
    float up=clamp(.5+n.y*.9+n.x*.4,0.,1.);vec3 body=mix(deep,shal,up*up*(.35+.65*near));
    vec3 c=mix(body,R,F);
    vec3 H=reflect(-sunDirection,N);float s=max(dot(H,E),0.);
    c+=sun*(pow(s,420.)*2.4+pow(s,60.)*.32)*mix(1.,.7,star);
    float haze=smoothstep(500.,3600.,D);c=mix(c,mix(hor,R,.4),haze*.75);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`;
  water.material.needsUpdate = true; water.rotation.x = -Math.PI / 2; scene.add(water);

  let W0 = 1.6, H0 = 1, t = 0, view = { w: .5, x: .7, y: .74, h: 7, yaw: 0, tilt: 0 }, push = 0; const par = { x: 0, y: 0, tx: 0, ty: 0 };
  function setTime(v) { t = Math.max(0, Math.min(1, v)); let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++; const a = KEYS[i], b = KEYS[i + 1], k = T.MathUtils.smoothstep(t, a.t, b.t);
    COLS.forEach((n) => U[n].value.copy(a[n]).lerp(b[n], k)); NUMS.forEach((n) => { U[n].value = a[n] + (b[n] - a[n]) * k; });
    const el = U.el.value * Math.PI / 180, az = (U.az.value * Math.min(1, W0 / H0 / 1.45)) * Math.PI / 180; U.sunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
  const tanf = Math.tan(16 * Math.PI / 180);
  function place() {
    const A = W0 / H0, d = 60 / (view.w * 2 * tanf * A), k = push * push * (3 - 2 * push);
    const yaw = view.yaw * Math.PI / 180 + par.x * .035, dd = d + (9 - d) * Math.pow(k, .75);
    const tx = DOOR.x * k, h = view.h + (DOOR.y - view.h) * k + par.y * .5;
    cam.position.set(tx + Math.sin(yaw) * dd * (1 - k), Math.max(1.2, h), Math.cos(yaw) * dd); cam.lookAt(tx, cam.position.y, 0);
    // slide the frame, not the camera, so the logo lands exactly where the page wants it
    const wl = .5 + (view.h / d) / (2 * tanf), ox = -(view.x - .5) * W0 * (1 - k), oy = (wl - view.y) * H0 * (1 - k);
    cam.aspect = A; cam.setViewOffset(W0, H0, ox, oy, W0, H0); cam.updateMatrixWorld();
  }
  function size(w, h, dpr) { W0 = w; H0 = h; r.setPixelRatio(dpr); r.setSize(w, h, false); setTime(t); }
  function render(sec) {
    U.uT.value = sec; par.x += (par.tx - par.x) * .04; par.y += (par.ty - par.y) * .04;
    gulls.forEach((g) => { const q = g.userData; g.position.x = q.x + Math.sin(sec * .22 + q.p) * 1.5 * q.go; g.position.y = q.y + Math.sin(sec * .5 + q.p) * .6 * q.go; g.scale.y = -S * (1 + (.32 * Math.sin(sec * 5 + q.p) * Math.max(0, Math.sin(sec * .7 + q.p))) * q.go); });
    halos.forEach((m) => { m.material.opacity = m.userData.o * Math.min(U.glow.value, 1.2); }); lampM.visible = U.glow.value > .02;
    place(); r.render(scene, cam);
  }
  gulls.forEach((g) => { g.userData.go = still ? 0 : 1; });
  setTime(0);
  return { setTime, size, render, get time() { return t; }, setView(v) { view = { ...view, ...v }; }, setPush(v) { push = Math.max(0, Math.min(1, v)); }, pointer(x, y) { par.tx = x; par.ty = y; } };
}
