/** The programs that light a scene. Places are in the units of the picture: x right, y down, z towards the reader. */

const shared = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2D;
`;

const place = `
uniform vec2 uCorner, uSize, uLean; uniform vec2 uDeep; uniform vec2 uJitter;
vec4 seen(vec3 p) {
  vec2 at = p.xy + uLean * p.z - uCorner;
  return vec4(at.x / uSize.x * 2. - 1. + uJitter.x, 1. - at.y / uSize.y * 2. + uJitter.y, (uDeep.y - p.z) / (uDeep.y - uDeep.x) * 2. - 1., 1.);
}
vec3 spin(vec4 q, vec3 v) { vec3 t = 2. * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
`;

const solidIn = `
layout(location=0) in vec3 aCorner; layout(location=1) in vec3 aOut;
layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC; layout(location=5) in vec4 iD;
void solid(out vec3 world, out vec3 local, out vec3 normal) {
  vec3 half_ = vec3(iB.w, iC.xy); vec4 q = vec4(iA.w, iB.xyz); float kind = iC.w;
  float bevel = kind == 3. ? iC.z : kind == 0. || kind == 1. ? min(iC.z, min(half_.x, min(half_.y, half_.z))) : 0.;
  local = aCorner * (half_ - bevel) + aOut * bevel;
  vec3 n = kind == 2. || kind > 3. ? normalize(aOut / half_) : aOut;
  world = iA.xyz + spin(q, local); normal = n;
}
`;
const skinIn = `layout(location=0) in vec3 aAt; layout(location=1) in vec3 aOut; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aLook;`;

const depthOut = `uniform mat4 uLight;`;
export const depthSolid = shared + place + solidIn + depthOut + `
void main() { vec3 w, l, n; solid(w, l, n); gl_Position = iD.x > 16.5 || iD.z < .5 ? vec4(2., 2., 2., 1.) : uLight * vec4(w, 1.); }`;
export const depthSkin = shared + skinIn + depthOut + `
void main() { gl_Position = aLook.x > 16.5 || aLook.x == 15. || aLook.z < .5 ? vec4(2., 2., 2., 1.) : uLight * vec4(aAt, 1.); }`;
export const depthPaint = shared + `void main() {}`;

const pass = `
uniform vec4 uLand;
out vec3 vWorld; out vec3 vLocal; out vec3 vNormal; flat out vec4 vTurn; flat out vec4 vLook; flat out vec3 vHalf; flat out float vSeed;`;
export const viewSolid = shared + place + solidIn + pass + `
void main() {
  solid(vWorld, vLocal, vNormal); vTurn = vec4(iA.w, iB.xyz); vLook = iD; vHalf = iC.w == 3. ? vec3(1.) : vec3(iB.w, iC.xy);
  vSeed = fract(sin(dot(vHalf, vec3(12.98, 78.23, 37.7)) + iD.y * .001) * 43758.5);
  gl_Position = seen(vWorld);
  if (uLand.w > 0. && iD.z > 1.5) gl_Position.z = -.95 + .04 * gl_Position.z;
}`;
export const viewSkin = shared + place + skinIn + pass + `
void main() { vWorld = aAt; vLocal = vec3(aUv, 0.); vNormal = aOut; vTurn = vec4(0., 0., 0., 1.); vLook = aLook; vHalf = vec3(0.); vSeed = 0.; gl_Position = seen(aAt);
  if (uLand.w > 0. && aLook.z > 1.5) gl_Position.z = -.95 + .04 * gl_Position.z;
}`;

/**
 * One sun with a soft edge, and four pieces of sky that also cast shadows. While the picture rests, the page asks for the same
 * frame many times with the sun and the sky moved a little, and keeps the average. That is what makes the light settle.
 */
export const paint = shared + `
in vec3 vWorld; in vec3 vLocal; in vec3 vNormal; flat in vec4 vTurn; flat in vec4 vLook; flat in vec3 vHalf; flat in float vSeed;
uniform sampler2DArray uColour, uRelief, uSky; uniform sampler2D uSunMap;
uniform mat4 uSunAt, uSkyAt[4]; uniform vec3 uSun, uSkyWay[4], uEye; uniform float uGrain, uTurnDots, uSoft, uClock; uniform vec4 uSunBox;
uniform vec4 uLand;
uniform vec4 uWalker;
uniform int uLamps;
uniform vec3 uLantern[24];
out vec4 colour;
vec3 spin(vec4 q, vec3 v) { vec3 t = 2. * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
const vec2 dots[12] = vec2[12](vec2(-.326,-.406),vec2(-.84,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.48),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float sunlight(vec3 at, float slope) {
  vec3 p = (uSunAt * vec4(at, 1.)).xyz * .5 + .5;
  if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.;
  float turn = uTurnDots + 6.2832 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))), c = cos(turn), s = sin(turn);
  mat2 m = mat2(c, s, -s, c); float lift = .0012 + .003 * slope;
  float far = 0., n = 0.;
  for (int i = 0; i < 12; i++) { float d = textureLod(uSunMap, p.xy + m * dots[i] * uSoft * 1.6 * uSunBox.xy, 0.).r; if (d < p.z - lift) { far += d; n++; } }
  if (n < .5) return 1.;
  float gap = (p.z - far / n) * uSunBox.z, wide = clamp(gap * .07, .8, uSoft);
  float open = 0.;
  for (int i = 0; i < 12; i++) open += step(p.z - lift, textureLod(uSunMap, p.xy + m * dots[i] * wide * uSunBox.xy, 0.).r);
  return open / 12.;
}
float skylight(int k, vec3 at) {
  vec3 p = (uSkyAt[k] * vec4(at, 1.)).xyz * .5 + .5;
  if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 1.;
  float turn = uTurnDots + 6.2832 * fract(52.98 * fract(dot(gl_FragCoord.yx, vec2(.0671, .00584)))), c = cos(turn), s = sin(turn), open = 0.;
  mat2 m = mat2(c, s, -s, c);
  for (int i = 0; i < 6; i++) open += step(p.z - .006, textureLod(uSky, vec3(p.xy + m * dots[i * 2] * .011, float(k)), 0.).r);
  return open / 6.;
}
/* What a shiny thing sees: a warm sky, a cool horizon, the ground, and a large window. */
vec3 around(vec3 r, float rough) {
  float up = -r.y, soft = .06 + rough * .9;
  vec3 c = mix(vec3(.62, .46, .30), vec3(1.02, .95, .86), smoothstep(-soft, soft, up));
  c = mix(c, vec3(.42, .60, .86), smoothstep(.15, 1. + soft, up) * .75);
  vec2 w = vec2(r.x + .42, up - .55); vec2 edge = smoothstep(vec2(.30, .22) + soft * .5, vec2(.30, .22) - soft * .5, abs(w));
  c += vec3(3.4, 3.0, 2.3) * edge.x * edge.y * step(-.2, r.z) / (1. + rough * 5.);
  c += vec3(1.1, .9, .65) * smoothstep(.16 + soft, .0, abs(r.x - .72)) * smoothstep(-.3, .2, up) / (1. + rough * 4.);
  return c;
}
vec3 tile(sampler2DArray from, vec3 p, vec3 w, float layer) {
  return texture(from, vec3(p.xz, layer)).rgb * w.y + texture(from, vec3(p.xy, layer)).rgb * w.z + texture(from, vec3(p.zy, layer)).rgb * w.x;
}
void main() {
  float stuff = floor(vLook.x + .5), tint = vLook.y, fade = vLook.z, glow = vLook.w;
  bool actor = uLand.w > 0. && fade > 1.5;
  if (actor) {
    fade -= 2.;
    if (vWorld.y > uWalker.w) discard;
  } else if (uLand.w > 0. && glow >= 0. && vWorld.z > uWalker.z + 12.) {
    vec2 d = vec2(vWorld.x, vWorld.y + .76*vWorld.z) - uWalker.xy;
    float cover = smoothstep(14.,69.,vWorld.z-uWalker.z);
    float extent = stuff == 9. ? 172. : 74.;
    fade *= mix(1.,smoothstep(34.,extent,length(d*vec2(.92,1.))),cover);
    if (fade < .002) discard;
  }
  vec3 n = normalize(vNormal);
  vec3 dye = tint > 0. ? pow(vec3(floor(tint / 65536.), floor(mod(tint, 65536.) / 256.), mod(tint, 256.)) / 255., vec3(2.2)) : vec3(0.);
  vec3 base = vec3(.62), relief = vec3(.5, .5, .45); float metal = stuff >= 2. && stuff <= 4. && stuff != 3. ? 1. : 0.;
  if (stuff < 13.5 && !(uLand.w > 0. && glow < -.5)) {
    // the grain runs along the longest side
    vec3 l = vLocal / uGrain + vSeed * vec3(7.3, 3.1, 5.7), m = n;
    if (vHalf.y > vHalf.x && vHalf.y >= vHalf.z) { l = l.yzx; m = m.yzx; } else if (vHalf.z > vHalf.x && vHalf.z > vHalf.y) { l = l.zxy; m = m.zxy; }
    vec3 w = vHalf == vec3(0.) ? vec3(0., 0., 1.) : pow(abs(m), vec3(6.)); w /= w.x + w.y + w.z;
    vec3 p = stuff < 1.5 ? l.yxz : l;
    if (stuff < 1.5) w = w.yxz;
    base = pow(tile(uColour, p, w, stuff), vec3(2.2)); relief = tile(uRelief, p, w, stuff);
    if (stuff == 0. && tint == 0.) base *= vec3(2.3, 1.9, 1.45);
    if (tint > 0.) {
      float mean[14] = float[14](.12, .045, .66, .11, .56, .36, .74, .13, .38, .17, .17, .50, .70, .05);
      float grain = dot(base, vec3(.3, .6, .1)) / mean[int(stuff)];
      base = dye * clamp(mix(1., grain, stuff < 1.5 ? .8 : .9), .25, 1.7);
    }
    vec2 bump = (relief.xy - .5) * (stuff < 1.5 ? 1.6 : 1.25);
    vec3 side = normalize(abs(n.z) > .5 ? cross(vec3(0., 1., 0.), n) : cross(vec3(0., 0., 1.), n + vec3(1e-4, 0., 0.)));
    n = normalize(n + side * bump.x + cross(n, side) * bump.y);
  } else if (stuff == 14.) { base = tint > 0. ? dye : vec3(.72); relief.z = .34; }
  else if (stuff == 15.) { base = tint > 0. ? dye : vec3(.05, .28, .33); relief.z = .07; }
  else if (stuff == 16.) { base = tint > 0. ? dye : vec3(.75, .85, .85); relief.z = .04; }
  if (uLand.w > 0. && glow < -.5) {
    vec2 p = vWorld.xz + uLand.xy;
    float t = uLand.z, bank = vLocal.y;
    vec3 leaf = texture(uColour, vec3(p / 193., 9.)).rgb;
    float clump = sin(p.y*.021+sin(p.x*.026))*sin(p.x*.017)+sin(dot(p,vec2(.006,.014)));
    if (stuff == 15.) {
      float wave = sin(p.y*.28 + sin(p.x*.057+t*1.2)+t*2.5)+.52*sin(p.y*.63-t*2.+p.x*.05);
      n = normalize(n+vec3(.045*sin(p.x*.2+t*2.),0.,.09*wave));
      base = mix(vec3(.002,.082,.207),vec3(.007,.46,.46),clamp(.84+bank*.004+clump*.13+wave*.084,0.,1.));
      float foam = 1.-smoothstep(1.,13.,abs(bank+7.+wave*4.));
      base += vec3(.65,.86,.79)*(foam*.75+smoothstep(1.32,1.53,wave)*.44);
      float falls = smoothstep(.2,.54,abs(n.z));
      vec3 spray = texture(uColour,vec3(vec2(p.x*.009,(p.y-t*105.)*.0027),9.)).rgb;
      float foamLine = sin(p.x*.53+3.*spray.r+sin(p.x*.13+p.y*.045-t*2.));
      base += vec3(.46,.88,.94)*falls*(.04+.78*spray.g+.13*foamLine+.09*wave);
      relief.z = .35;
    } else {
      float grain = clamp(leaf.g*1.44+.13*clump,.52,1.5);
      vec3 turf = mix(vec3(.048,.234,.035),vec3(.37,.56,.056),.5+.23*clump);
      float forest = (1.-smoothstep(2440.,3100.,p.x))*(1.-smoothstep(3170.,4140.,p.y));
      turf = mix(turf,mix(vec3(.017,.105,.062),vec3(.15,.34,.065),.49+.26*clump),forest);
      float snow = smoothstep(3200.,3950.,p.x)*(1.-smoothstep(5730.,6420.,p.x))*(1.-smoothstep(2600.,3480.,p.y+clump*67.));
      turf = mix(turf,vec3(.71,.86,.99)+clump*.06,snow);
      float crystal = smoothstep(4580.,5600.,p.x)*(1.-smoothstep(5560.,6190.,p.y))*smoothstep(2680.,3470.,p.y+clump*83.);
      turf = mix(turf,mix(vec3(.115,.33,.33),vec3(.57,.38,.64),.5+.22*clump),crystal);
      float field = smoothstep(5690.,6390.,p.x)*(1.-smoothstep(2540.,3180.,p.y));
      turf = mix(turf,vec3(.87,.425,.034)*(.94+.16*cos(p.x*.235+p.y*.071)+.11*clump),field);
      float forge = 1.-smoothstep(460.,1210.,length((p-vec2(2900.,4280.))*vec2(1.,.8)));
      turf = mix(turf,mix(vec3(.165,.117,.098),vec3(.44,.30,.055),.5+.26*clump),forge*.89);
      float cliff = smoothstep(.34,.74,length(n.xz)+.063*clump);
      vec3 strata = mix(vec3(.25,.162,.113),vec3(.155,.24,.39),snow);
      turf = mix(turf,strata*(.8+.24*sin(p.y*.135+clump*3.)+.15*clump),cliff);
      vec3 dirt = texture(uColour,vec3(p/178.,11.)).rgb;
      float path = 1.-smoothstep(33.,55.,vLocal.x+clump*5.+(leaf.g-.6)*23.);
      float sand = 1.-smoothstep(6.,58.,bank+8.*clump);
      vec2 stones = p/vec2(30.,18.) + leaf.r*.09 + .032*sin(p.yx*.14);
      stones.x += .5*floor(stones.y);
      vec2 corner = max(abs(fract(stones)-.5)-.32,0.);
      float grout = smoothstep(.112,.202,length(corner));
      float stone = fract(dot(floor(stones),vec2(.473,.631)));
      float paved = smoothstep(.06,.85,clump*.48+leaf.r*.64+.56);
      vec3 trail = vec3(.83,.53,.235)*dirt.r*1.24;
      trail = mix(trail,vec3(.25,.135,.057)*dirt.r*1.47,forest);
      trail = mix(trail,vec3(.29,.43,.60)*dirt.r*1.3,snow);
      trail = mix(trail,vec3(.93,.79,.75)*dirt.r*1.25,crystal);
      trail *= 1.+(.13*stone-.048-.18*grout)*paved;
      base = mix(turf*grain,trail,path);
      base = mix(base,mix(vec3(.94,.69,.36),vec3(.48,.80,.99),snow)*dirt.r*1.12,sand);
      vec2 bump = texture(uRelief,vec3(p/193.,9.)).xy-.5;
      n = normalize(n+vec3(bump.x,0.,bump.y)*mix(.78,.17,max(sand,path)));
      relief.z=.86;
    }
    glow=0.;
  }
  n = normalize(spin(vTurn, n));
  if (dot(n, uEye) < 0.) n = -n;
  vec3 at = vWorld + n * .9;
  float facing = max(dot(n, uSun), 0.), sun = facing > 0. || stuff == 17. ? sunlight(at, 1. - facing) : 0.;
  float open = 0., total = 0.; vec3 sky = vec3(0.);
  for (int k = 0; k < 4; k++) {
    float w = max(dot(n, uSkyWay[k]), 0.) + .02, o = skylight(k, at);
    open += o * w; total += w;
    sky += o * w * mix(vec3(.95, .80, .62), vec3(.72, .90, 1.12), clamp(-uSkyWay[k].y * .6 + .35, 0., 1.));
  }
  open /= total;
  if (stuff == 17.) { float dark = 1. - (.60 * sun + .40 * open); colour = vec4(vec3(.10, .055, .035) * dark * .8, dark * .62) * fade; return; }
  float rough = clamp(relief.z, .05, 1.), a = rough * rough;
  vec3 f0 = mix(vec3(.04), base, metal), diffuse = base * (1. - metal);
  vec3 h = normalize(uSun + uEye); float nh = max(dot(n, h), 0.), nv = max(dot(n, uEye), .02), hv = max(dot(h, uEye), 0.);
  float d = a * a / (3.1416 * pow(nh * nh * (a * a - 1.) + 1., 2.)), k = (rough + 1.) * (rough + 1.) / 8.;
  float g = 1. / ((nv * (1. - k) + k) * (facing * (1. - k) + k) * 4.);
  vec3 fresnel = f0 + (1. - f0) * pow(1. - hv, 5.), edge = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
  vec3 light = vec3(3.05, 2.62, 2.02) * sun * facing;
  vec3 c = light * (diffuse / 3.1416 * 1.55 + fresnel * min(d * g, 12.));
  c += diffuse * sky / total * .60;
  c += diffuse * vec3(.17, .115, .07) * (.5 + .5 * n.y) * (.35 + .65 * open);
  c += edge * around(reflect(-uEye, n), rough) * mix(.25, 1., open) * (metal > .5 ? 1. : .8);
  c += base * glow;
  if (uLand.w > 0.) {
    float night = uLand.w-1.;
    vec2 land = vWorld.xz+uLand.xy;
    float cloud = smoothstep(.9,1.98,sin(dot(land,vec2(.005,.002))-uLand.z*.22)+sin(land.y*.009-uLand.z*.37));
    float under = (1.-smoothstep(2440.,3100.,land.x))*(1.-smoothstep(3170.,4140.,land.y));
    float rays = pow(.5+.5*sin(land.x*.015+land.y*.007+.63*sin(land.x*.022-uLand.z*.24)),6.);
    c *= 1.-.23*cloud;
    c *= mix(vec3(1.),vec3(.56,.73,.65)+rays*vec3(.62,.49,.26),under);
    c += under*rays*vec3(.064,.069,.021);
    float snow = smoothstep(3200.,3950.,land.x)*(1.-smoothstep(5730.,6420.,land.x))*(1.-smoothstep(2600.,3480.,land.y));
    c *= mix(vec3(1.),vec3(.67,.86,1.28),snow*(1.-.53*sun));
    if (stuff == 15. && vLook.w < -.5) c = mix(c,base*1.14,.56);
    c *= mix(vec3(1.),vec3(1.13,.76,.53),4.*night*(1.-night));
    c *= mix(vec3(1.),vec3(.116,.20,.46),night);
    c += night*(base*max(0.,glow)*1.65+vec3(.006,.012,.034));
    if (night > .01) {
      float warmth = 0.;
      for (int i=0; i<uLamps; i++) {
        vec2 delta = (vWorld.xz-uLantern[i].xy)/155.;
        float f = max(0.,1.-dot(delta,delta));
        warmth += f*f*f*(.24+.76*uLantern[i].z);
      }
      c += (base+.045)*vec3(1.55,.80,.24)*night*warmth;
    }
    if (actor) c += base * (.27 + night*.32);
    c = mix(c,vec3(.65,.83,.92)*(1.-.87*night),smoothstep(240.,1150.,-vWorld.z)*.29);
  }
  if (stuff == 15. && uLand.w > 0. && vLook.w < -.5) fade *= .94;
  else if (stuff == 15.) fade *= mix(.72, .96, pow(1. - nv, 2.)); else if (stuff == 16.) fade *= mix(.22, .85, pow(1. - nv, 2.));
  colour = vec4(c, 1.) * fade;
}`;

export const whole = shared + `out vec2 vUv; void main() { vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`;
export const copy = shared + `in vec2 vUv; uniform sampler2D uFrom; out vec4 colour; void main() { colour = texture(uFrom, vUv); }`;
/** Light to colour. It keeps bright paint bright, and only bends the very brightest light. */
export const develop = shared + `in vec2 vUv; uniform sampler2D uFrom, uOther; uniform float uShare; out vec4 colour;
void main() {
  vec4 c = mix(texture(uFrom, vUv), texture(uOther, vUv), uShare); vec3 x = c.a > 0. ? c.rgb / c.a : vec3(0.);
  float low = min(x.r, min(x.g, x.b)), lift = low < .08 ? low - 6.25 * low * low : .04; x -= lift;
  float peak = max(x.r, max(x.g, x.b)); const float start = .76, room = 1. - start;
  if (peak > start) { float next = 1. - room * room / (peak + room - start); x *= next / peak; x = mix(vec3(next), x, 1. / (.15 * (peak - next) + 1.)); }
  x = mix(x * 12.92, 1.055 * pow(max(x, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, x));
  colour = vec4(clamp(x, 0., 1.) * c.a, c.a);
}`;
