// The journey is drawn as seen from a camera that falls down a round, winding tunnel of radius 1.
// Whatever lies beyond its far end is left transparent, so the page that waits there shows through.
const common=`#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 eye;      // where the axis meets the screen (px), half the short side (px), distance travelled
uniform vec4 span;     // entry plane, exit plane, aperture of the entry, direction
uniform float time;
float window(float z){return smoothstep(span.x+1.,span.x+8.,z)*(1.-smoothstep(span.y-9.,span.y-2.,z));}
vec2 axis(float z){return window(z)*vec2(2.7*sin(z*.19)+.8*sin(z*.37+1.),1.9*sin(z*.16+2.)+.6*cos(z*.33));}
// How far the tunnel has wandered from the line of sight at a distance d ahead.
vec2 wander(float d){
  float s=eye.w;
  vec2 here=axis(s),slope=(axis(s+.5)-here)*2.;
  return axis(s+d)-here-slope*d;
}`;
export const wallVertex=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}`;
export const wallFragment=common+`
uniform sampler2D wall,rim;
uniform vec2 speed;    // blur length, glow
out vec4 color;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u*=u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fold(float x){return abs(fract(x*.5)*2.-1.);}
// From paper, through flooding ink, to the painted world. The way home runs the other way.
float row(float z){
  float a=z-span.x;
  if(span.w<0.)a=span.y-z-1.;
  float paper=.012+.085*fold(a/.56);
  float life=.5+.485*fold((a-6.2)/1.53+1.);
  return a<2.2?paper:a<6.2?mix(.05,.5,(a-2.2)/4.):life;
}
vec3 sampleWall(float u,float z,float lod){
  return textureLod(wall,vec2(u,1.-row(z)),lod).rgb;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  vec2 q=(px-eye.xy)/eye.z;
  float s=eye.w,entry=span.x-s,leave=span.y-s;
  vec4 c=vec4(0);
  bool inside=true;
  float ring=length(q)*max(entry,.0001)/max(span.z,.0001);
  if(entry>0.&&ring>1.)inside=false;
  if(inside){
    float d=1./max(length(q),.004);
    for(int i=0;i<4;i++)d=mix(d,1./max(length(q-wander(d)/d),.004),.8);
    vec2 w=q-wander(d)/d;
    float a=atan(w.y,w.x)/6.28318,z=s+d;
    if(d<leave){
      float u=a+z*.021;
      float texel=2048./(6.28318*eye.z)*d;
      float lod=max(0.,log2(max(texel,d*texel*.45))-.35);
      vec3 sum=vec3(0);float n=0.;
      for(int i=0;i<8;i++){
        float k=(float(i)+hash(px)*.8)/8.-.5;
        sum+=sampleWall(u,z+k*speed.x*min(d*.6,1.6),lod);n+=1.;
      }
      vec3 paint=sum/n;
      // Strokes that face the far end catch its light.
      vec3 g=vec3(.3,.59,.11);
      float relief=dot(g,sampleWall(u,z-.02,lod+2.)-sampleWall(u,z+.02,lod+2.));
      float far=exp(-d*.13);
      float lamp=.72+.62*(1.-exp(-d*.4));
      paint*=lamp*(1.+clamp(relief*1.5,-.2,.4)*exp(-d*.9));
      // Colour deepens as the world gets closer to its own light.
      paint=mix(vec3(dot(g,paint)),paint,1.18);
      // The narrow dark fold between paper and world keeps the two apart.
      float turn=z-span.x-4.;if(span.w<0.)turn=span.y-z-5.;
      paint*=1.-.45*exp(-turn*turn*.35);
      vec3 glow=span.w>0.?vec3(1.,.87,.57):vec3(.97,.92,.79);
      // Far away only the light of the other side is left.
      float haze=1.-exp(-max(0.,d-2.)*.12);
      paint=mix(paint,glow,haze*haze*speed.y);
      // Shafts of light along the tunnel, fixed to its walls.
      float shaft=smoothstep(.56,.9,noise(vec2(a*34.,z*.05)))*(1.-far)*.24*speed.y;
      paint+=glow*shaft;
      c=vec4(min(paint,1.),1.);
    }else{
      // Light spills round the far opening.
      float edge=length(q)*leave;
      float spill=smoothstep(.1,1.,edge)*.55*speed.y*smoothstep(0.,1.2,leave);
      c=vec4(vec3(1.,.9,.66)*spill,spill*.7);
    }
    // Living rings that reach across the tunnel. They hang at fixed places and pass the traveller.
    for(int i=5;i>=0;i--){
      float k=ceil((s-span.x)/5.8)+float(i),zr=span.x+5.8*k+1.2*hash(vec2(k,3.));
      bool last=false;
      if(i==5){zr=span.y;last=true;}
      float dr=zr-s;
      if(dr<.09||dr>24.||!last&&(zr<span.x+(span.w>0.?6.:1.5)||zr>span.y-(span.w>0.?1.5:6.))||dr>d*1.5)continue;
      vec2 m=(q-wander(dr)/dr)*dr;
      float t=last?0.:hash(vec2(k,8.))*6.28;
      m=mat2(cos(t),sin(t),-sin(t),cos(t))*m;
      vec2 uv=.5+m*(last?.35:.445);
      if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))continue;
      vec4 r=textureLod(rim,uv,max(0.,log2(1400.*.45*dr/eye.z)-.3));
      float fog=1.-exp(-max(0.,dr-2.5)*.075);
      r.rgb*=.55+.5*(1.-exp(-dr*.5));
      r.rgb=mix(r.rgb,vec3(1.,.87,.57)*r.a,fog*fog*speed.y*.9);
      float pass=smoothstep(.09,.5,dr);
      c=r*pass+c*(1.-r.a*pass);
    }
  }
  if(entry>.05&&span.z>.001){
    // The page around the mouth: a torn, living edge, creeping ink, and the light that falls out of it.
    vec2 m=q*entry/span.z;
    float l=length(m),a=atan(m.y,m.x);
    if(!inside){
      float vein=noise(vec2(a*5.,l*1.1))*.65+noise(vec2(a*17.,l*2.3))*.35;
      float ink=smoothstep(.0,.16,vein-.36-.32*(l-1.))*.86*smoothstep(2.9,1.1,l);
      float light=.5*exp(-(l-1.)*1.5)*(.9+.1*noise(vec2(time*3.,1.)));
      c=vec4(vec3(.035,.07,.085)*ink,ink);
      c.rgb+=vec3(1.,.76,.36)*light*(1.-ink*.6);c.a=min(1.,c.a+light*.45);
    }
    vec2 uv=.5+m*.335;
    if(all(greaterThan(uv,vec2(0)))&&all(lessThan(uv,vec2(1)))){
      vec4 r=textureLod(rim,uv,max(0.,log2(1400.*.335*entry/(eye.z*span.z))-.3));
      c=r+c*(1.-r.a);
    }
  }
  color=c;
}`;
// Scraps, petals, ink and sparks. Each is stretched between where it is and where it was while the shutter stood open.
export const bitVertex=common+`
layout(location=0) in vec4 place;   // x, y, z in tunnel radii, size
layout(location=1) in vec4 look;    // kind, spin, blur in z, alpha
out vec2 uv;flat out vec2 kind;out float fade;
void main(){
  float d=place.z-eye.w,e=max(.05,d+look.z);
  vec2 p=(place.xy+(d>0.?wander(d):vec2(0)))/max(d,.02),o=(place.xy+wander(e))/e;
  vec2 along=p-o;float len=length(along);
  vec2 dir=len>.0001?along/len:vec2(1,0);
  float r=place.w/max(d,.02);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float turn=look.y;
  vec2 face=vec2(uv.x*(.25+.75*abs(cos(turn*1.7))),uv.y);
  face=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*face;
  float stretch=min(1.,len/(r*2.+.0001));
  vec2 v=mix(p+face*r,mix(o,p,uv.x*.5+.5)+dir*uv.x*r+vec2(-dir.y,dir.x)*uv.y*r*.6,smoothstep(.35,1.,stretch));
  vec2 s=(eye.xy+v*eye.z)/size;
  gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0,1);
  if(d<.1||d>26.||r>.5)gl_Position=vec4(9);
  kind=vec2(look.x,fract(look.y*.37+place.x*7.));
  fade=look.w*smoothstep(.1,.5,d)*exp(-max(0.,d-3.)*.07);
}`;
export const bitFragment=`#version 300 es
precision highp float;
uniform sampler2D wall;
in vec2 uv;flat in vec2 kind;in float fade;out vec4 color;
void main(){
  float a=1.;vec3 c;
  if(kind.x<.5){ // a torn scrap of the page, with its engraving
    float torn=max(abs(uv.x),abs(uv.y))+.11*sin(uv.x*9.+kind.y*20.)*sin(uv.y*7.+kind.y*9.);
    a=1.-smoothstep(.84,.92,torn);
    c=textureLod(wall,vec2(kind.y+uv.x*.035,.95+uv.y*.035),1.).rgb*(.82+.25*uv.y*kind.y);
  }else if(kind.x<1.5){ // ink
    a=1.-smoothstep(.72,.95,length(uv));c=mix(vec3(.03,.06,.08),vec3(.1,.42,.42),kind.y*.8)+.5*smoothstep(.35,.1,length(uv-vec2(-.3)));
  }else if(kind.x<2.5){ // a petal
    a=1.-smoothstep(.75,.95,length(vec2(uv.x*(1.25+.5*uv.y),uv.y)));c=mix(vec3(.98,.56,.72),vec3(1.,.87,.9),uv.y*.5+.5);
  }else{ // a spark
    a=pow(max(0.,1.-length(uv)),1.6);c=vec3(1.,.82,.42)*1.25;color=vec4(c*a,a*.3)*fade;return;
  }
  color=vec4(c*a,a)*fade;
}`;
