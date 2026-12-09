// burin3d.js — 3D specimens drawn as copperplate engraving, on three.js.
//
// Everything is ink on paper: tone is made of hatch lines whose WIDTH follows the light; nothing is shaded grey,
// nothing fades. The canvas is cleared to white and multiplied onto the paper by the sheet (#gl).
//
//   import { createBurin, THREE } from '../kit/burin3d.js';
//   const burin = createBurin(sheet);                       // uses sheet.glCanvas and sheet.layout
//   const mat = burin.material({ planes: [[1,0.3,0],[0,1,0.4],[0.6,-0.4,1]], period: 0.06, wash: PIGMENT.calculus });
//   const mesh = new THREE.Mesh(geometry, mat); burin.scene.add(mesh);
//   burin.view(camera, [x, y, w, h])                         // a figure: world rect on the plate (sheet world units)
//   draw(ctx, t) { …; burin.render(); }                     // call inside the sheet's draw
//
// LINE FIELDS. A material draws up to three families of lines. Each family is the set of level lines of a scalar
// field evaluated in OBJECT space (so lines ride the surface as it turns or is deformed by its model matrix):
//   planes: [n0, n1, n2]  family k = level sets of dot(position, n_k) / period_k   (slicing planes; any mesh)
//   uv: true              family 0 = uv.x, 1 = uv.y, 2 = uv.x + uv.y                  (parametric surfaces)
//   glsl: 'vec3 fields(vec3 p, vec2 uv) { … }'           your own three fields, in "lines" (one line per unit)
// Family k appears where tone > thr[k] (defaults 0.12, 0.5, 0.78) and swells to wMax css px in the darks.
// If lines get closer than minSpacing css px on screen, every other line thins away (octave LOD), so dense areas
// never turn grey.
//
// TONE = 1 - lambert from one light at the plate's upper left (fixed in VIEW space), × shadow map, plus bias.
// Options: tone: { bias, gain }, toneGLSL: 'float toneAdd(vec3 p, vec2 uv) { … }' to add data-driven tone.
// WASH: wash: '#hex' (or [r,g,b]) and washAlpha. It sits under the ink, with granulation and a darker rim.
// OUTLINES: silhouettes and creases from a normal/depth edge pass, heavier on the side away from the light.
// SHADOWS: burin.shadow({ center: [x,y,z], radius }) turns on one shadow map; burin.catcher(size, y) adds a
// ground plane that shows only the cast shadow, as hatching.
// STIPPLE: burin.stipple(Float32Array xyz, { size, sizes }) for point clouds: round ink dots, smaller with distance.
// project(v3, view) → plate world [x, y] for leaders and labels drawn on the 2D sheet.
import * as THREE from 'three';
export { THREE };

const INK = new THREE.Color('#1c1510');

const COMMON = /* glsl */`
uniform vec3 uLightV; uniform float uDpr; uniform vec4 uClip; uniform float uShadowOn; uniform sampler2D uShadowMap; uniform mat4 uShadowVP;
float h31(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
void clipView(){ if(uClip.w>0.5 && distance(gl_FragCoord.xy,uClip.xy)>uClip.z) discard; }
float shadowAt(vec3 world){
  if(uShadowOn<0.5) return 1.0;
  vec4 s=uShadowVP*vec4(world,1.0); s.xyz/=s.w; vec2 uv=s.xy*0.5+0.5; float d=s.z*0.5+0.5;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return 1.0;
  float lit=0.; vec2 px=1.0/vec2(textureSize(uShadowMap,0));
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) lit += (d-0.0025 <= textureLod(uShadowMap,uv+vec2(i,j)*px,0.0).r) ? 1.0 : 0.0;
  return lit/9.0;
}
`;

const VERT = /* glsl */`
varying vec3 vObj; varying vec3 vNormalV; varying vec3 vWorld; varying vec2 vUv; varying vec3 vViewPos;
void main(){
  vObj=position; vUv=uv;
  vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz;
  vec4 mv=viewMatrix*w; vViewPos=mv.xyz;
  vNormalV=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*mv;
}`;

function fragment({ mode, glsl, toneGLSL }) {
  const fields = mode === 'glsl' ? glsl
    : mode === 'uv' ? 'vec3 fields(vec3 p, vec2 uv){ return vec3(uv.x, uv.y, uv.x+uv.y) / uPeriod; }'
    : 'vec3 fields(vec3 p, vec2 uv){ return vec3(dot(p,uN0), dot(p,uN1), dot(p,uN2)) / uPeriod; }';
  return /* glsl */`
${COMMON}
uniform vec3 uN0,uN1,uN2; uniform vec3 uPeriod; uniform vec3 uThr; uniform float uWMin,uWMax,uMinSp; uniform vec2 uTone;
uniform vec3 uInk; uniform vec3 uWash; uniform float uWashA; uniform float uWobble; uniform float uSeed; uniform float uLines;
varying vec3 vObj; varying vec3 vNormalV; varying vec3 vWorld; varying vec2 vUv; varying vec3 vViewPos;
${fields}
${toneGLSL || 'float toneAdd(vec3 p, vec2 uv){ return 0.0; }'}
// coverage of one family of lines at field value f, line width wpx (device px)
float family(float f, float fwRaw, float wpx){
  float fw=max(fwRaw,1e-6), spPx=1.0/fw;
  float L=max(0.0, log2(uMinSp*uDpr/spPx)), lev=floor(L), fr=L-lev, P=exp2(lev);
  float g=f/P, idx=floor(g+0.5), d=abs(g-idx)*P/fw;
  float w=wpx*(mod(idx,2.0)>0.5 ? (1.0-fr) : 1.0);
  w*=0.7+0.6*vnoise(vec3(f*0.37, idx*1.7, uSeed));                       // the burin's uneven bite along a line
  return clamp(w*0.5-d+0.5, 0.0, 1.0)*step(0.05,w);
}
void main(){
  clipView();
  vec3 N=normalize(vNormalV); if(!gl_FrontFacing) N=-N;
  float lam=max(dot(N,normalize(uLightV)),0.0)*shadowAt(vWorld);
  float tone=clamp(uTone.x + uTone.y*(1.0-lam) + toneAdd(vObj,vUv), 0.0, 1.0);
  vec3 F=fields(vObj,vUv);
  vec3 wob=vec3(vnoise(vObj*7.0+uSeed), vnoise(vObj*7.0+uSeed+3.1), vnoise(vObj*7.0+uSeed+6.2))-0.5;
  F+=wob*uWobble;
  vec3 FW=fwidth(F);                                   // derivatives taken once, outside any branch
  vec3 V=(vec3(tone)-uThr)/(vec3(1.0)-uThr);
  vec3 WM=uWMax*vec3(1.0,0.8,0.62);
  vec3 Wd=(vec3(uWMin)+(WM-vec3(uWMin))*min(vec3(1.0),V*1.25))*uDpr*step(vec3(0.0),V)*step(vec3(0.5,1.5,2.5),vec3(uLines));
  float cov=max(family(F.x,FW.x,Wd.x), max(family(F.y,FW.y,Wd.y), family(F.z,FW.z,Wd.z)));
  // the wash: transparent pigment under the ink, granulating into the paper, pooled darker toward the rim
  vec3 base=vec3(1.0);
  if(uWashA>0.0){
    float gran=0.78+0.22*vnoise(vec3(gl_FragCoord.xy*0.45,1.0)) - 0.1*vnoise(vObj*2.0+9.0);
    float rim=1.0+0.35*pow(1.0-abs(dot(N,normalize(-vViewPos))),3.0);
    base=mix(vec3(1.0), uWash, clamp(uWashA*gran*rim,0.0,1.0));
  }
  gl_FragColor=vec4(mix(base,uInk,cov),1.0);
}`;
}

// normal + linear depth, for the edge pass. uClip is the shared clip of the view being rendered:
// a `circle: true` view discards outside its roundel, so the edge lines stay inside the circle.
const NORMAL_MAT = uClip => new THREE.ShaderMaterial({
  uniforms: { uNear: { value: 0.1 }, uFar: { value: 100 }, uClip },
  vertexShader: `varying vec3 vN; varying float vZ; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vZ=-mv.z; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uNear,uFar; uniform vec4 uClip; varying vec3 vN; varying float vZ; void main(){ if(uClip.w>0.5 && distance(gl_FragCoord.xy,uClip.xy)>uClip.z) discard; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; gl_FragColor=vec4(n*0.5+0.5, clamp((vZ-uNear)/(uFar-uNear),0.0,1.0)); }`,
  side: THREE.DoubleSide,
});

const EDGE_MAT = () => new THREE.ShaderMaterial({
  uniforms: { tNorm: { value: null }, uRes: { value: new THREE.Vector2() }, uLightV: { value: new THREE.Vector3() }, uInk: { value: INK.clone() }, uW: { value: 1.5 }, uDpr: { value: 1 }, uDepthK: { value: 0.012 }, uNormK: { value: 0.35 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
  fragmentShader: /* glsl */`
uniform sampler2D tNorm; uniform vec2 uRes; uniform vec3 uLightV; uniform vec3 uInk; uniform float uW,uDpr,uDepthK,uNormK; varying vec2 vUv;
vec4 S(vec2 o){ return textureLod(tNorm, vUv + o/uRes, 0.0); }
float edgeAt(float r){
  vec4 c=S(vec2(0)); float e=0.0;
  for(int i=0;i<8;i++){ float a=float(i)*0.785398; vec4 s=S(vec2(cos(a),sin(a))*r);
    bool bg=s.a<=0.0||s.a>=1.0, cbg=c.a<=0.0||c.a>=1.0;
    if(bg&&cbg) continue;
    float de = (bg!=cbg) ? 1.0 : abs(s.a-c.a)/max(min(s.a,c.a),0.02)*uDepthK*60.0;
    float dn = (bg||cbg) ? 0.0 : (1.0-dot(normalize(s.rgb*2.-1.), normalize(c.rgb*2.-1.)))/uNormK;
    e=max(e,max(step(0.5,de),step(1.0,dn))); }
  return e;
}
void main(){
  vec4 c=S(vec2(0)); vec3 n=normalize(c.rgb*2.-1.);
  bool cbg=c.a<=0.0||c.a>=1.0;
  float shade=cbg?0.5:1.0-clamp(dot(n,normalize(uLightV))*0.5+0.5,0.0,1.0);   // heavier on the side turned from the light
  float r=uW*uDpr*mix(0.55,1.25,shade);
  float e=max(edgeAt(r*0.5), edgeAt(r)*0.85);
  if(e<=0.0) discard;
  gl_FragColor=vec4(uInk, e);
}`,
  transparent: true, depthTest: false, depthWrite: false,
});

const STIPPLE_MAT = shared => new THREE.ShaderMaterial({
  uniforms: { ...shared, uSize: { value: 3 }, uInk: { value: INK.clone() }, uRef: { value: 6 } },
  vertexShader: /* glsl */`
uniform float uSize,uDpr,uRef; attribute float aSize; varying float vA;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); float k=uRef/max(-mv.z,0.01);
  gl_PointSize=max(1.0, uSize*aSize*uDpr*clamp(k,0.35,2.5)); vA=clamp(k,0.5,1.0); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `${COMMON} uniform vec3 uInk; varying float vA;
void main(){ clipView(); vec2 q=gl_PointCoord*2.-1.; float r=length(q); float cov=clamp((1.0-r)*gl_PointSize*0.5,0.0,1.0)*vA; if(cov<=0.0) discard; gl_FragColor=vec4(mix(vec3(1.0),uInk,cov),1.0); }`,
});

// Patch a material's facing test; a silent no-op (the source moved) must fail loudly.
function patchFacing(src, flip) {
  if (!flip) return src;
  const out = src.replace('if(!gl_FrontFacing) N=-N;', 'if(gl_FrontFacing) N=-N;');
  if (out === src) throw new Error('burin3d: flipFacing patch target not found in the material shader');
  return out;
}

export function createBurin(sheet, { antialias = false } = {}) {
  const canvas = sheet.glCanvas;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  } catch (e) { sheet.noGL(); throw Object.assign(new Error('WebGL 2 unavailable'), { unsupported: true }); }
  renderer.autoClear = false; renderer.setClearColor(0xffffff, 1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const shared = {
    uLightV: { value: new THREE.Vector3(-0.55, 0.6, 0.58).normalize() }, uDpr: { value: 1 }, uClip: { value: new THREE.Vector4() },
    uShadowOn: { value: 0 }, uShadowMap: { value: null }, uShadowVP: { value: new THREE.Matrix4() },
  };
  const views = [], points = [];
  let normRT = null, shadow = null;
  const normalMat = NORMAL_MAT(shared.uClip), edgeMat = EDGE_MAT();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edgeMat); quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad); const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });

  function size() {
    const L = sheet.layout, dpr = L.dpr;
    renderer.setPixelRatio(dpr); renderer.setSize(L.cssW, L.cssH, false);
    shared.uDpr.value = dpr; edgeMat.uniforms.uDpr.value = dpr;
    const w = Math.round(L.cssW * dpr), h = Math.round(L.cssH * dpr);
    if (!normRT || normRT.width !== w || normRT.height !== h) {
      normRT?.dispose();
      normRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    }
    edgeMat.uniforms.uRes.value.set(w, h);
  }

  // css-px rect of a plate-world rect
  function cssRect([x, y, w, h]) { const L = sheet.layout; return [L.ox + x * L.scale, L.oy + y * L.scale, w * L.scale, h * L.scale]; }

  const lightWorld = new THREE.Vector3();
  function renderPass(override, target) {
    const L = sheet.layout;
    renderer.setRenderTarget(target);
    renderer.setScissorTest(false); renderer.clear();
    for (const v of views) {
      if (v.hidden) continue;
      const [x, y, w, h] = cssRect(v.rect), yb = L.cssH - y - h;
      renderer.setViewport(x, yb, w, h); renderer.setScissor(x, yb, w, h); renderer.setScissorTest(true);
      v.camera.aspect = w / h; v.camera.updateProjectionMatrix();
      if (v.circle) shared.uClip.value.set((x + w / 2) * L.dpr, (yb + h / 2) * L.dpr, Math.min(w, h) / 2 * L.dpr, 1); else shared.uClip.value.set(0, 0, 0, 0);
      if (override) { normalMat.uniforms.uNear.value = v.camera.near; normalMat.uniforms.uFar.value = v.camera.far; }
      if (v.clear) { renderer.setClearColor(override ? 0x000000 : 0xffffff, override ? 0 : 1); renderer.clear(); renderer.setClearColor(0xffffff, 1); }
      scene.overrideMaterial = override; for (const p of points) p.visible = !override;
      renderer.render(scene, v.camera);
    }
    scene.overrideMaterial = null; for (const p of points) p.visible = true;
    renderer.setScissorTest(false);
  }

  function updateShadow() {
    if (!shadow || !views.length) { shared.uShadowOn.value = 0; return; }
    const cam = views[0].camera; cam.updateMatrixWorld();
    lightWorld.copy(shared.uLightV.value).transformDirection(cam.matrixWorld);
    const c = new THREE.Vector3(...shadow.center), r = shadow.radius;
    shadow.cam.position.copy(c).addScaledVector(lightWorld, r * 3); shadow.cam.lookAt(c);
    shadow.cam.left = -r; shadow.cam.right = r; shadow.cam.top = r; shadow.cam.bottom = -r; shadow.cam.near = r * 0.5; shadow.cam.far = r * 6;
    shadow.cam.updateProjectionMatrix(); shadow.cam.updateMatrixWorld();
    shared.uShadowVP.value.multiplyMatrices(shadow.cam.projectionMatrix, shadow.cam.matrixWorldInverse);
    // setRenderTarget already sets the target's own viewport; setViewport would scale it by the pixel ratio
    // and, above DPR 1, draw the map too large so the shadow lands in the wrong place
    renderer.setRenderTarget(shadow.rt); renderer.setScissorTest(false); renderer.clear();
    const hidden = []; scene.traverse(o => { if (o.userData.noShadow && o.visible) { o.visible = false; hidden.push(o); } });
    scene.overrideMaterial = depthOnly; for (const p of points) p.visible = false;
    renderer.render(scene, shadow.cam);
    scene.overrideMaterial = null; for (const p of points) p.visible = true; for (const o of hidden) o.visible = true;
    shared.uShadowMap.value = shadow.rt.depthTexture; shared.uShadowOn.value = 1;
  }

  const burin = {
    THREE, renderer, scene, shared,
    // a figure on the plate: camera + plate-world rect [x, y, w, h]; circle: true clips it to a roundel
    view(camera, rect, { circle = false, clear = true } = {}) { const v = { camera, rect, circle, clear, hidden: false }; views.push(v); return v; },
    views,
    // o.flipFacing: light the BACK faces (a solid turned inside out is seen from behind). Throws if the shader source changed.
    material(o = {}) {
      const mode = o.glsl ? 'glsl' : o.uv ? 'uv' : 'planes';
      const pl = o.planes || [[1, 0.35, 0.1], [0.1, 1, -0.45], [-0.6, 0.3, 1]];
      const per = Array.isArray(o.period) ? o.period : [o.period ?? 0.05, (o.period ?? 0.05) * 1.1, (o.period ?? 0.05) * 1.25];
      const wash = o.wash ? new THREE.Color(o.wash) : new THREE.Color(1, 1, 1);
      const m = new THREE.ShaderMaterial({
        uniforms: {
          ...shared,
          uN0: { value: new THREE.Vector3(...pl[0]).normalize() }, uN1: { value: new THREE.Vector3(...(pl[1] || pl[0])).normalize() }, uN2: { value: new THREE.Vector3(...(pl[2] || pl[0])).normalize() },
          uPeriod: { value: new THREE.Vector3(...per) }, uThr: { value: new THREE.Vector3(...(o.thr || [0.12, 0.5, 0.78])) },
          uWMin: { value: o.wMin ?? 0.35 }, uWMax: { value: o.wMax ?? 1.7 }, uMinSp: { value: o.minSpacing ?? 2.6 },
          uTone: { value: new THREE.Vector2(o.tone?.bias ?? 0.04, o.tone?.gain ?? 0.95) }, uInk: { value: INK.clone() },
          uWash: { value: wash }, uWashA: { value: o.wash ? (o.washAlpha ?? 0.55) : 0 }, uWobble: { value: o.wobble ?? 0.08 },
          uSeed: { value: o.seed ?? 1 }, uLines: { value: o.lines ?? 3 },
          ...(o.uniforms || {}),
        },
        vertexShader: VERT, fragmentShader: patchFacing(fragment({ mode, glsl: o.glsl, toneGLSL: o.toneGLSL }), o.flipFacing),
        side: o.side ?? THREE.FrontSide,
      });
      m.setWash = (hex, a) => { if (hex) m.uniforms.uWash.value.set(hex); m.uniforms.uWashA.value = a ?? m.uniforms.uWashA.value; };
      return m;
    },
    shadow({ center = [0, 0, 0], radius = 2, res = 1024 } = {}) {
      const rt = new THREE.WebGLRenderTarget(res, res); rt.depthTexture = new THREE.DepthTexture(res, res); rt.depthTexture.type = THREE.UnsignedIntType;
      shadow = { center, radius, rt, cam: new THREE.OrthographicCamera() }; return shadow;
    },
    // a ground plane that shows only the cast shadow, as one or two families of hatching (o.shadowGain: its darkness, default 0.75)
    catcher(sizeXZ = 6, y = 0, o = {}) {
      const g = new THREE.PlaneGeometry(sizeXZ, sizeXZ); g.rotateX(-Math.PI / 2);
      const m = burin.material({ planes: o.planes || [[1, 0, 0.35], [0.3, 0, -1], [1, 0, 1]], period: o.period ?? 0.045, tone: { bias: -0.04, gain: 0 }, lines: 2, wMax: o.wMax ?? 1.3,
        toneGLSL: 'float toneAdd(vec3 p, vec2 uv){ return 0.0; }' });
      // tone on the catcher = shadow only
      m.fragmentShader = m.fragmentShader.replace('float lam=max(dot(N,normalize(uLightV)),0.0)*shadowAt(vWorld);', 'float lam=1.0; float sh=1.0-shadowAt(vWorld);').replace('float tone=clamp(uTone.x + uTone.y*(1.0-lam) + toneAdd(vObj,vUv), 0.0, 1.0);', 'float tone=clamp(sh*' + (o.shadowGain ?? 0.75).toFixed(3) + '*smoothstep(1.0,0.55,length(vUv-0.5)*2.0), 0.0, 1.0);');
      const mesh = new THREE.Mesh(g, m); mesh.position.y = y; mesh.userData.noShadow = true; mesh.userData.noEdge = true;
      scene.add(mesh); return mesh;
    },
    stipple(xyz, { size = 3, sizes = null, ref = 6 } = {}) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(sizes || new Float32Array(xyz.length / 3).fill(1), 1));
      const m = STIPPLE_MAT(shared); m.uniforms.uSize.value = size; m.uniforms.uRef.value = ref;
      const p = new THREE.Points(g, m); points.push(p); scene.add(p); return p;
    },
    // plate-world position of a 3D point as seen in a view
    project(v3, view = views[0]) {
      const v = new THREE.Vector3(...(Array.isArray(v3) ? v3 : [v3.x, v3.y, v3.z])); view.camera.updateMatrixWorld(); v.project(view.camera);
      const [x, y, w, h] = view.rect; return [x + (v.x * 0.5 + 0.5) * w, y + (1 - (v.y * 0.5 + 0.5)) * h];
    },
    edges: { width: 1.5, depthK: 0.012, normalK: 0.35, enabled: true },
    render() {
      size();
      updateShadow();
      if (burin.edges.enabled) {
        const hidden = []; scene.traverse(o => { if (o.userData.noEdge && o.visible) { o.visible = false; hidden.push(o); } });
        renderPass(normalMat, normRT);
        for (const o of hidden) o.visible = true;
      }
      renderPass(null, null);
      if (burin.edges.enabled) {
        Object.assign(edgeMat.uniforms, {}); edgeMat.uniforms.tNorm.value = normRT.texture;
        edgeMat.uniforms.uW.value = burin.edges.width; edgeMat.uniforms.uDepthK.value = burin.edges.depthK; edgeMat.uniforms.uNormK.value = burin.edges.normalK;
        edgeMat.uniforms.uLightV.value.copy(shared.uLightV.value);
        const L = sheet.layout; renderer.setViewport(0, 0, L.cssW, L.cssH);
        renderer.render(quadScene, quadCam);
      }
    },
    dispose() { renderer.dispose(); normRT?.dispose(); shadow?.rt.dispose(); },
  };
  return burin;
}
