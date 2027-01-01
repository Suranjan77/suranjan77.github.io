// The light of the valley. It multiplies what is painted, so a colour stays a colour in shade and lamplight.
// It is worked out at half size: for every point, rays go back to each lamp through the painting's own depth map.
const most=14,crowd=14;
const look=`#version 300 es
precision highp float;
uniform vec4 view,plate;
uniform vec2 clock;
uniform vec4 lamp[${most}];
uniform vec3 body[${crowd}];
uniform ivec2 count;
uniform sampler2D foot;
in vec2 uv;
layout(location=0) out vec4 light;
layout(location=1) out vec4 glow;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 map(vec2 p){
  vec2 q=(p-plate.xy)/plate.zw;
  if(plate.z<=0.||any(lessThan(q,vec2(.02)))||any(greaterThan(q,vec2(.98))))return vec3(0,0,-1);
  return texture(foot,q).rgb;
}
float line(vec3 m){float f=dot(m.rg,vec2(65280.,255.));return m.b<0.||f<1.?-1.:f+plate.y;}
void main(){
  vec2 p=view.xy+vec2(uv.x,1.-uv.y)*view.zw;
  float t=clock.x,night=clock.y,sunset=night*(1.-night)*4.;
  vec3 here=map(p);
  float f=line(here);
  // The point that is seen: its place on the ground and its height above it.
  vec3 at=f>0.?vec3(p.x,f,f-p.y):vec3(p.x,p.y,0);
  int self=-1;
  for(int i=0;i<count.y;i++){
    vec2 d=vec2(p.x-body[i].x,body[i].y-p.y);
    if(f>body[i].y)continue;
    if(d.y>-2.&&length(vec2(d.x/.34,d.y-body[i].z*.5))<body[i].z*.56){at=vec3(p.x,body[i].y+1.,d.y);self=i;break;}
  }
  // Clouds cross the sun and carry cool shade over the land.
  vec2 sky=vec2(p.x-t*34.,p.y*1.5-t*10.)*.00052;
  float cloud=smoothstep(.48,.78,.70*noise(sky)+.30*noise(sky*2.3+4.));
  vec3 day=mix(vec3(1.07,1.03,.95),vec3(.70,.74,.94),cloud*.75);
  vec3 L=mix(day,vec3(.235,.335,.60),night);
  L+=sunset*vec3(.42,.02,-.16)*(1.-.6*cloud);
  // Sun through the leaves: what a thread of dusty air above this point receives, step by step up the line of sight.
  float beam=0.,open=0.;
  float grain=hash(gl_FragCoord.xy);
  for(int i=0;i<12;i++){
    float z=(float(i)+grain)*36.;
    vec2 hit=p+vec2(.92*z,1.44*z);
    vec3 m=map(hit);
    float sun=m.b<0.?.62:m.b;
    float gaps=smoothstep(.53,.74,noise(hit*.0135+vec2(.16*sin(t*.31),.13*sin(t*.23+2.)))*.7+noise(hit*.041+vec2(.3*sin(t*.5),0.))*.3);
    beam+=gaps*(1.-.035*float(i));open+=sun;
  }
  beam/=8.;open/=12.;
  float dust=.72+.5*noise(p*.011+vec2(-t*.11,t*.05));
  float crown=here.b<0.?smoothstep(.56,.78,noise(p*.0011+17.))*.55:smoothstep(.92,.5,open);
  beam*=crown*dust*(1.-cloud)*(1.-night);
  L*=1.+beam*vec3(.72,.58,.34);
  float warm=0.;
  vec3 halo=beam*vec3(.12,.078,.024);
  for(int i=0;i<count.x;i++){
    vec4 l=lamp[i];
    vec3 d=vec3(l.x-at.x,(l.y-at.y)/.62,l.z-at.z);
    float w=1.-dot(d,d)/(l.w*l.w);
    vec2 s=p-vec2(l.x,l.y-l.z);
    float flicker=.90+.10*sin(t*7.3+l.x)*sin(t*11.9+l.y*.7);
    halo+=night*flicker*vec3(.50,.25,.06)*exp(-dot(s,s)/(l.w*l.w*.035));
    if(w<=0.)continue;
    float clear=1.;
    for(int k=0;k<11;k++){
      float a=.05+(float(k)+grain)*.08;
      vec3 q=mix(at,l.xyz,a);
      float wall=line(map(vec2(q.x,q.y-q.z)));
      if(wall>0.&&abs(wall-q.y)<15.&&abs(wall-at.y)>70.)clear=min(clear,smoothstep(.72,.98,a));
    }
    vec2 from=vec2(at.x,at.y/.62),to=vec2(l.x,l.y/.62),along=to-from;
    for(int k=0;k<count.y;k++){
      if(k==self)continue;
      vec2 c=vec2(body[k].x,body[k].y/.62);
      float a=dot(c-from,along)/max(1.,dot(along,along));
      if(a<.015||a>.9||mix(at.z,l.z,a)>body[k].z)continue;
      clear*=mix(.16,1.,smoothstep(9.,20.+34.*(1.-a),length(from+along*a-c)));
    }
    warm+=night*flicker*clear*w*w;
  }
  // Two lamps together are brighter than one, but never bleach the paint.
  L+=1.85*warm/(1.+.62*warm+.25*warm*warm)*vec3(1.,.66,.33);
  light=vec4(L*.5,1);
  glow=vec4(halo,1);
}`;
const lay=`#version 300 es
precision mediump float;
uniform sampler2D page;
in vec2 uv;
out vec4 color;
void main(){color=texture(page,uv);}`;
const corners=`#version 300 es
out vec2 uv;
void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,0,1);}`;

/** x, y on the ground, height, reach. */
export type Lamp=readonly [number,number,number,number];
/** x, y on the ground, height. */
export type Body=readonly [number,number,number];

export function lighting(canvas:HTMLCanvasElement,signal:AbortSignal){
  const gl=canvas.getContext("webgl2")!;
  const make=(source:string)=>{
    const program=gl.createProgram()!;
    for(const [kind,text] of [[gl.VERTEX_SHADER,corners],[gl.FRAGMENT_SHADER,source]] as const){
      const shader=gl.createShader(kind)!;
      gl.shaderSource(shader,text);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)??"light");
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)??"light");
    return program;
  };
  const program=make(look),spread=make(lay),at=(name:string)=>gl.getUniformLocation(program,name);
  const places=Object.fromEntries(["view","plate","clock","lamp","body","count"].map(n=>[n,at(n)]));
  gl.useProgram(program);gl.uniform1i(at("foot"),7);
  const target=gl.createFramebuffer(),sheets=[0,1].map(()=>gl.createTexture()!);
  let w=0,h=0;
  signal.addEventListener("abort",()=>{
    sheets.forEach(s=>gl.deleteTexture(s));gl.deleteFramebuffer(target);gl.deleteProgram(program);gl.deleteProgram(spread);
  });
  const lamps=new Float32Array(most*4),bodies=new Float32Array(crowd*3);
  return (view:readonly [number,number,number,number],plate:readonly [number,number,number,number],time:number,night:number,
    near:readonly Lamp[],people:readonly Body[])=>{
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    if(w!==canvas.width>>1||h!==canvas.height>>1){
      w=canvas.width>>1;h=canvas.height>>1;
      sheets.forEach((s,i)=>{
        gl.bindTexture(gl.TEXTURE_2D,s);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,s,0);
      });
      gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
    }
    const lit=night>.01?near.slice(0,most):[],crowded=night>.01?people.slice(0,crowd):[];
    lit.forEach((l,i)=>lamps.set(l,i*4));crowded.forEach((b,i)=>bodies.set(b,i*3));
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.disable(gl.BLEND);gl.viewport(0,0,w,h);gl.useProgram(program);
    gl.uniform4f(places.view,...view);gl.uniform4f(places.plate,...plate);gl.uniform2f(places.clock,time,night);
    gl.uniform4fv(places.lamp,lamps);gl.uniform3fv(places.body,bodies);gl.uniform2i(places.count,lit.length,crowded.length);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.BLEND);gl.useProgram(spread);
    // Twice source times destination: half grey leaves the painting as it is.
    gl.blendFunc(gl.DST_COLOR,gl.SRC_COLOR);gl.bindTexture(gl.TEXTURE_2D,sheets[0]);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.blendFunc(gl.ONE,gl.ONE);gl.bindTexture(gl.TEXTURE_2D,sheets[1]);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  };
}
