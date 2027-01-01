import * as T from './vendor/three.module.min.js'

const vertexShader = `
attribute float below;
varying vec3 p, n;
varying vec2 st;
varying float top;
void main(){
  p = (modelMatrix * vec4(position,1.)).xyz;
  n = mat3(modelMatrix)*normal;
  st = uv;top=below;
  gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
}`

// The phase of every hatch is measured on the object. Derivatives only set
// the footprint of the nib, so moving the eye never moves the stroke.
const fragmentShader = `
varying vec2 st;
varying float top;
varying vec3 p,n;
uniform sampler2D pigment, sunMap, lampMap;
uniform mat4 sunView, lampView;
uniform vec3 wick;
uniform float kind;

float shade(sampler2D atlas,mat4 proj,float bias){
  vec4 q = proj*vec4(p,1.);
  vec3 uv = q.xyz/q.w*.5+.5;
  if(q.w<=0. || any(greaterThan(abs(uv.xy-.5),vec2(.498)))) return 0.;
  float z = uv.z-bias;
  vec2 pixel=1./vec2(textureSize(atlas,0));
  float a=0.;
  for(int i=0;i<4;i++){
    vec2 o=vec2(i%2,i/2)-.5;
    a+=step(texture2D(atlas,uv.xy+pixel*o).r,z);
  }
  return .25*a;
}
float pen(float phase,float stepSize,float width) {
  float pitch=max(.001,length(vec2(dFdx(phase),dFdy(phase))));
  float distance=abs(fract(phase/stepSize+.5)-.5)*stepSize;
  return (1.-smoothstep(.0,width+.36,distance/pitch))*(1.-smoothstep(.31,.64,pitch/stepSize));
}
void main(){
  vec4 wash=texture2D(pigment,st);
  if(kind==3. && wash.a<.16) discard;
  vec3 c=wash.rgb;
  vec3 paper=vec3(.977,.929,.872);
  // A broad pool near the wick narrows in the distance. The real shadow
  // projection is shared by blades, folded foliage and the stone facets.
  vec3 ray=p-wick;
  float depth=max(0.,-ray.z);
  float light=1.-smoothstep(15.,370.,length(ray*vec3(1.14,1.,.65)));
  float alpha=1.;
  if(kind==1. || kind==2.) {
    bool side=kind==2.;
    float a=side?-p.z:p.x;
    float vein=clamp((.94-wash.g)*2.,0.,1.);
    float grain=texture2D(pigment,st.yx*1.78+vec2(.07,.32)).g;
    float field=sin(a*.026+p.y*.032)+.51*sin(a*.071-p.y*.067)+.24*sin(a*.22+p.y*.09);
    float flow=a-.73*p.y+.89*sin(.17*p.y+.045*a)+.46*sin(.34*a)+field*2.;
    float h=pen(flow,5.7,.65);
    float crossHatch=pen(a+.95*p.y+sin(a*.26)+field,6.3,.55);
    float crack=pen(a+.75*p.y+field*7.+1.1*sin(.32*p.y),107.,.75);
    float pool=clamp(.24+vein*.56+.23*field+.61*(.73-grain),0.,1.);
    float lip=1.-smoothstep(0.,44.,top+9.*(grain-.66));
    float crossInk=crossHatch*smoothstep(.39,.81,pool+lip*.49);
    float scribe=h*(.16+.53*pool)+crossInk*.52+crack*.54*smoothstep(.32,.78,pool);
    c=mix(c,vec3(.81,.70,.61),.14);
    c*=1.-.41*scribe-.14*pool-.22*lip;
    if(side)c*=vec3(.73,.71,.73);
    c+=vec3(.15,.086,.01)*light*(.4+lip);
    // Dry pigment gives way before the last few long ink strokes. The
    // thinning follows each cut face in local coordinates, even edge-on.
    float room=side?394.-a:713.-abs(a);
    if(!side && p.x>0.) room+=100.;
    float end=room-(side?.39:.31)*top;
    float foot=p.y+55.+field*16.+(grain-.76)*88.;
    float edge=min(foot,end+field*8.+(grain-.76)*55.);
    float paperEdge=smoothstep(-3.,side?106.:98.,edge);
    float nib=smoothstep(-31.,26.,edge+8.*sin(.83*flow))*(h*.64+crossInk*.34+vein*.49);
    float keep=max(paperEdge,clamp(nib,0.,1.));
    c=mix(paper,c,keep);
    alpha=smoothstep(-22.,36.,edge+9.*h)*smoothstep(0.,57.,room);
    // At the front corner, continue the broken seams across the turn.
    float corner=side?a:713.-p.x;
    float join=1.-smoothstep(-6.,45.+top*.36,corner+7.*field);
    float dry=smoothstep(3.,122.,top+19.*field);
    c=mix(c,paper,join*dry*.73);
    if(side) {
      float near=1.-smoothstep(0.,70.,corner);
      c=mix(c,mix(vec3(.70,.585,.46),paper,dry),near*(.38+.46*dry));
      c*=1.-near*h*.23*(1.-dry);
    }
  } else {
    vec3 normal=normalize(n);
    if(kind==4.) normal=normalize(cross(dFdx(p),dFdy(p)));
    float sun=shade(sunMap,sunView,.0013);
    float night=light>0.?shade(lampMap,lampView,.00033):0.;
    float lit=light*(1.-night);
    float turn=clamp(dot(normal,normalize(vec3(.95,.49,-.18))),0.,1.);
    float dark=clamp(.49-turn*.57+.48*sun+.86*night*light-.33*lit,0.,1.);
    if(kind==5.){
      c=mix(vec3(.21,.16,.08),vec3(.97,.83,.51),st.x*.86+st.y*.08);
      c*=1.-.36*sun;
      c+=vec3(.08,.037,.008)*lit;
    }else if(kind==3.){
      c*=vec3(.80,.88,.91)*(1.-.18*sun);
      c+=lit*vec3(1.,.69,.19)*(.05+.14*c);
    }else{
      vec2 v=vec2(p.x,-p.z+.38*p.y);
      if(kind==4.) {
        v=vec2(p.x+.3*p.z,p.y-.5*p.z);
        c=mix(vec3(.3,.26,.28),vec3(1.,.93,.81),wash.g);
        c+=.2*(turn-.5);
      }else{
        float straw=dot(c,vec3(.24,.65,.11));
        c=mix(vec3(.32,.35,.22),vec3(1.,.915,.62),smoothstep(.18,.95,straw));
        float wet=texture2D(pigment,st*vec2(1.8,1.1)+vec2(.2,.63)).g;
        float pool=smoothstep(.47,.83,wet+sin(.02*p.x+.045*p.z)*.07);
        c=mix(c,vec3(.50,.57,.39),.42*(1.-pool));
        c=mix(c,paper,.025+.24*pool*pool);
        // A ribbon of pale straw follows the bottom of C into the pass.
        float v=-p.z/394.;
        float floorX=213.+v*(32.*sin(3.14159*v)-23.*v);
        float distanceToFloor=abs(p.x-floorX+9.*sin(v*11.)+13.*(wet-.65));
        float floorWash=1.-smoothstep(12.,100.-v*49.,distanceToFloor);
        c=mix(c,vec3(.98,.88,.66),floorWash*.42);
        float fold=smoothstep(.09,.45,1.-wet)*floorWash;
        c*=1.-.13*fold;
        c=mix(c,vec3(.63,.65,.40),.28*(1.-floorWash)*pool);
        float backSlope=smoothstep(.04,.47,-normal.x);
        c=mix(c,c*vec3(.73,.76,.84),backSlope*(1.-.6*lit));
        c*=1.-.056*pen(p.x+.11*p.z+7.*sin(.014*p.z+.017*p.x),8.,.66)*floorWash;
      }
      float wav=sin(v.x*.166+v.y*.104)*1.45+sin(v.y*.39)*.62;
      float h=pen(v.x+.63*v.y+wav,5.8,.76);
      float b=pen(v.x-.42*v.y+sin(.15*v.x)*.85,6.9,.66);
      c=mix(c,c*vec3(.46,.55,.68),dark*.73);
      c*=1.-dark*h*.31-smoothstep(.47,.91,dark)*b*.25;
      c+=vec3(.14,.088,.035)*(1.-dark)*.45;
      c+=lit*(kind==4.?vec3(.049,.033,.007):vec3(.20,.129,.032));
      // Fan fine nib marks away from the wick in the shadow.
      float spoke=pen(atan(ray.x,max(1.,depth))*175.,4.4,.84);
      float occlusion=night*sqrt(light);
      c=mix(c,c*vec3(.54,.53,.66),occlusion*.51);
      c*=1.-occlusion*(.48*spoke+.24*h+.08*b);
    }
    c=mix(c,vec3(.66,.77,.8),smoothstep(171.,440.,-p.z)*.46);
  }
  float margin=smoothstep(654.,734.,abs(p.x))*smoothstep(240.,430.,-p.z);
  if(kind==0. || kind==3.) c=mix(c,vec3(.71,.80,.85),margin*.64);
  if(kind==0.)c=mix(c,paper,.37*smoothstep(663.,720.,abs(p.x)+28.*(wash.g-.69)));
  gl_FragColor=vec4(c,kind==3.?smoothstep(.16,.62,wash.a):alpha);
}`

// A low, fixed sun and a small moving light each see the actual silhouettes.
// The resulting depth tests control ink coverage on the receiving surface.
export function illumination(renderer, group, maps) {
  const common={wick:{value:new T.Vector3()}}
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
  const sprigs=new T.MeshDepthMaterial({map:maps.plants,alphaTest:.32,side:T.DoubleSide})
  function shadow(name,cam,size){
    const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size)})
    const matrix=new T.Matrix4()
    common[name+'Map']={value:target.depthTexture}
    common[name+'View']={value:matrix}
    return (from,to)=>{
      cam.position.copy(from)
      cam.lookAt(to)
      cam.updateMatrixWorld()
      matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
      for(const m of group.children){
        // Only the objects above the grass can interrupt light along the
        // open floor. Excluding the receiving surface here also avoids
        // grazing-angle depth errors in the lantern's long shadows.
        m.visible=name==='sun' || !['turf','face','sides'].includes(m.name)
        m.userData.paint=m.material
        m.material=m.name==='plants'?sprigs:depth
      }
      renderer.setRenderTarget(target)
      renderer.render(group,cam)
      renderer.setRenderTarget(null)
      for(const m of group.children){m.material=m.userData.paint;m.visible=true}
    }
  }
  const sun=shadow('sun',new T.OrthographicCamera(-850,850,530,-530,10,3200),2048)
  const lamp=shadow('lamp',new T.PerspectiveCamera(146,1,8,535),1024)
  for(const [name,key,kind] of [['turf','meadow',0],['face','shale',1],['sides','shale',2],['plants','plants',3],['rocks','shale',4],['blades','meadow',5]]) {
    const m=group.getObjectByName(name)
    m.material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,
      alphaToCoverage:kind===3,transparent:kind===1||kind===2,uniforms:{...common,pigment:{value:maps[key]},kind:{value:kind}}})
  }
  sun(new T.Vector3(1370,652,-790),new T.Vector3(0,95,-187))
  return position=>{
    const wick=common.wick.value
    wick.copy(position);wick.y+=45
    lamp(wick,new T.Vector3(wick.x,wick.y-42,wick.z-64))
  }
}
