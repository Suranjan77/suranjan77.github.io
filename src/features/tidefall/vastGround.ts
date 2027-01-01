import type {Land} from "./vastLand";

// The water, ground and all material edges stay fixed in world space.
// The current is a separate set of bodies travelling along the channel.
const surface=`#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2D land,proof,paths,roots;
uniform sampler2DArray paints;
uniform int slot[24];
in vec2 p;
out vec4 color;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
vec3 pick(int id,vec2 q){
  int layer=slot[id];
  if(layer<0)layer=slot[id%12];
  if(layer<0)return texture(proof,(vec2(id%4,(id%12)/4)+fract(q*3.5)*.99+.005)/vec2(4,3)).rgb;
  return textureLod(paints,vec3(q,float(layer)),0.).rgb;
}
float light(vec3 c){return dot(vec3(.3,.59,.11),c);}
vec3 paint(int id,float fleck){
  if(id==12)id=4;
  vec2 uv=p/(id==10?715.:1254.);
  vec3 a=pick(id,uv);
  vec3 b=pick(id+12,mat2(.93,.18,-.18,.93)*uv+vec2(.34,.77));
  float turn=fleck+.55*(light(b)-light(a));
  // Open water has no edges between its two paintings. On land the brush still shows.
  return mix(a,b,id==4?smoothstep(.18,.92,turn):smoothstep(.43,.57,turn));
}
int kind(ivec2 i){
  return int(texelFetch(land,clamp(i,ivec2(0),ivec2(799,499)),0).b*255.+.5)&15;
}
void main(){
  vec2 g=p/vec2(48000,30000);
  vec2 grain=p*vec2(.016,.027);
  float tuft=noise(grain)+.5*noise(grain*3.6)-.75;
  vec2 wobble=vec2(tuft,noise(grain.yx+7.)-.5);
  vec2 crawl=vec2(noise(p*.006),noise(p.yx*.008+29.))-.5;
  float drift=noise(p*.0012);
  float fleck=.65*noise(p*.0032)+.35*noise(p*.0084)+.17*tuft;
  vec4 terrain=texture(land,g);
  vec2 path=texture(paths,g).rg*255.-128.;
  // Three scales of broken paint. A patch can carry a few blades of the
  // neighbouring cover several metres into this one. No colour crossfade.
  vec2 survey=p/60.;
  int centre=kind(ivec2(survey+wobble*.69+crawl*.73));
  int id=centre;
  vec2 spread=crawl*3.7+wobble*2.6+.82*(vec2(noise(p*.09),noise(p.yx*.08))-.5);
  int other=kind(ivec2(survey+spread));
  float grit=noise(p*.16)-.5;
  float rim=max((terrain.a*255.-2.)*21.,path.y)+tuft*13.+grit*5.;
  bool wet=rim>0.;
  float shadeTrees=texture(roots,g).r;
  float floor2=id==2?smoothstep(.47,.69,shadeTrees+.3*tuft):1.;
  if(floor2<1.){
    id=0;
  }
  if(shadeTrees+.3*tuft<.58){
    if(other==2)other=0;
  }
  if(id==4||id==5)id=6;
  if(other==4||other==5)other=id;
  vec3 leaf=vec3(.92,1.,.89),lift=vec3(.064,.079,.016);
  vec3 c=paint(id,fleck);
  if(id==2)c=c*leaf+lift;
  if(floor2>0.&&floor2<1.)c=mix(c,paint(2,fleck)*leaf+lift,floor2);
  if(id!=other){
    vec3 b=paint(other,fleck);
    if(other==2)b=b*leaf+lift;
    float cover=smoothstep(.22,.46,noise(p*.05)+tuft*.5+light(b)-light(c));
    c=mix(c,b,cover);
    if(cover>.5)id=other;
  }
  int country=int(texelFetch(land,clamp(ivec2(survey),ivec2(0),ivec2(799,499)),0).b*255.+.5)>>4;
  if(country==1&&id==6&&terrain.a<.002)id=10;
  if(id==10&&country==1){
    float strip=(p.y+.19*p.x+tuft*8.)/142.;
    float crop=hash(vec2(floor(strip),floor((p.x-.19*p.y)/1720.)));
    if(crop>.45)c=paint(0,fleck)*vec3(1.46,1.06,.65);
    else c=paint(10,fleck)*mix(vec3(1.12,.9,.81),vec3(.97,1.08,.77),crop*2.);
    c*=.8+.2*smoothstep(.0,.09,fract(strip));
  }
  if(wet){
    // The same calm broken marks extend through the shelf. Pigment
    // darkens with distance from the bank and across the thalweg.
    float deep=smoothstep(1.,48.,max(terrain.a*255.,path.y*.42)+4.*tuft+7.*(drift-.5));
    c=paint(4,fleck)*mix(vec3(.94,1.13,1.07),vec3(.38,.67,.76),deep);
    c+=vec3(.18,.15,.065)*(1.-smoothstep(0.,13.,rim));
    // Shadow inside the bank, broken by dashes of foam and exposed gravel.
    if(rim<11.+tuft*9.)c*=.76+.14*tuft;
    if(rim<3.+grit*6.&&tuft>.025)c+=vec3(.45,.41,.24);
  }else if(rim>-27.+12.*tuft&&path.x<0.){
    c*=mix(vec3(.89,.9,.79),vec3(.56,.43,.36),smoothstep(-22.,0.,rim));
  }else if(path.x>-21.){
    vec3 road=paint(11,fleck);
    float wear=path.x+tuft*31.+(light(road)-light(c))*32.+(noise(p*.21)-.5)*12.;
    if(wear>0.)c=road*mix(vec3(.76,.87,.6),vec3(1.1,1.03,.94),smoothstep(-3.,26.,wear));
  }
  vec2 shore=max(abs(p-vec2(29931,19203))-vec2(2931,1203),vec2(0));
  if(wet)c*=mix(vec3(.68,1.13,1.06),vec3(1),smoothstep(0.,1230.,length(shore)));
  float sun=terrain.g*2.;
  if(!wet&&country==0)c*=vec3(1.06,.97,.80);
  if(!wet&&country==4)c*=vec3(1.08,.86,.74);
  if(!wet)c*=1.-shadeTrees*vec3(.21,.16,.08);
  c*=mix(vec3(.70,.86,.96),vec3(1.2,1.1,.84),drift)*clamp(.16+.84*sun,.6,1.42);
  float shade=noise(p*vec2(.0027,.0055))*.7+.3*noise(p*.011);
  c*=1.-vec3(.29,.21,.11)*smoothstep(.48,.81,shade);
  // Full pigment: dark tones fall towards blue-green, bright ones towards gold, and nothing ends in grey.
  float l=light(c);
  c=mix(vec3(l),c,1.16);
  c*=mix(vec3(.66,.84,.98),vec3(.99,.93,.76),smoothstep(.16,.7,l));
  c=clamp(c,0.,1.);
  c=mix(c,c*c*(3.-2.*c),.42);
  color=vec4(c,1);
}`;

export function groundPass(canvas:HTMLCanvasElement,land:Land,signal:AbortSignal,wake:()=>void,groves:{roots:Uint8Array;changed:()=>boolean}){
  const gl=canvas.getContext("webgl2")!;
  const program=gl.createProgram()!;
  for(const [kind,src] of [[gl.VERTEX_SHADER,`#version 300 es
    uniform vec4 view;
    out vec2 p;
    void main(){
      vec2 uv=vec2(gl_VertexID&1,gl_VertexID>>1);
      p=view.xy+uv*view.zw;
      gl_Position=vec4((uv-.5)*vec2(2,-2),0,1);
    }`],[gl.FRAGMENT_SHADER,surface]] as const){
    const s=gl.createShader(kind)!;
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??"terrain");
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)??"terrain");
  gl.useProgram(program);
  const loc=(s:string)=>gl.getUniformLocation(program,s);
  const view=loc("view"),slot=loc("slot[0]");
  const units=[gl.TEXTURE_2D,gl.TEXTURE_2D,gl.TEXTURE_2D_ARRAY,gl.TEXTURE_2D,gl.TEXTURE_2D];
  const textures=units.map((target,i)=>{
    const t=gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE2+i);gl.bindTexture(target,t);
    gl.uniform1i(loc(["land","proof","paints","paths","roots"][i]),2+i);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    if(i===0||i>=3){
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,axis,gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      if(i===4)gl.texImage2D(target,0,gl.R8,800,500,0,gl.RED,gl.UNSIGNED_BYTE,null);
      else if(i===3)gl.texImage2D(target,0,gl.RG8,4000,2500,0,gl.RG,gl.UNSIGNED_BYTE,land.chart!.field);
      else gl.texImage2D(target,0,gl.RGBA,800,500,0,gl.RGBA,gl.UNSIGNED_BYTE,land.data);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    }
    return t;
  });
  const cache=new Int32Array(24).fill(-1),capacity=12;
  gl.activeTexture(gl.TEXTURE4);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,1254,1254,capacity);
  gl.activeTexture(gl.TEXTURE0);
  signal.addEventListener("abort",()=>{textures.forEach(t=>gl.deleteTexture(t));gl.deleteProgram(program);});
  const bitmap=async (id:string|number)=>{
    const r=await fetch("/tidefall/vast/"+id+".webp",{signal});
    return createImageBitmap(await r.blob());
  };
  const proof=bitmap("preview").then(img=>{
    gl.activeTexture(gl.TEXTURE3);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    img.close();gl.activeTexture(gl.TEXTURE0);
  });
  let centre="",wanted:number[]=[],busy=false;
  const failed=new Set<number>();
  async function next(){
    const id=wanted.find(i=>cache[i]<0&&!failed.has(i));
    if(id===undefined||signal.aborted||busy)return;
    busy=true;
    try{
      const img=await bitmap(id);
      if(!signal.aborted&&wanted.includes(id)){
        let layer=0;
        while(wanted.some(i=>cache[i]===layer))layer++;
        const old=cache.indexOf(layer);
        if(old>=0)cache[old]=-1;
        gl.activeTexture(gl.TEXTURE4);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,1254,1254,1,gl.RGBA,gl.UNSIGNED_BYTE,img);
        gl.activeTexture(gl.TEXTURE0);
        cache[id]=layer;
      }
      img.close();
    }catch{failed.add(id);}
    busy=false;
    if(!signal.aborted){wake();requestAnimationFrame(next);}
  }
  function draw(left:number,top:number,w:number,h:number,travelling:boolean){
    const key=[travelling,Math.floor(left/300),Math.floor(top/300),Math.ceil(w/600),Math.ceil(h/600)].join();
    if(key!==centre){
      centre=key;
      const counts=Array<number>(12).fill(0);
      for(let y=top-420;y<top+h+420;y+=60)for(let x=left-420;x<left+w+420;x+=60){
        const k=land.ground(x,y);
        counts[k===12||k===5?4:k]++;
      }
      if(left<33700&&left+w>26200&&top<21400&&top+h>17000){
        counts[4]+=350;counts[1]+=170;counts[3]+=85;
      }
      const ids=counts.map((_,i)=>i).filter(i=>counts[i]).sort((a,b)=>counts[b]-counts[a]);
      wanted=travelling?[...ids,...ids.map(i=>i+12)].slice(0,w>2700?9:capacity):ids.slice(0,3);
      void next();
    }
    if(groves.changed()){
      gl.activeTexture(gl.TEXTURE6);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,800,500,gl.RED,gl.UNSIGNED_BYTE,groves.roots);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.activeTexture(gl.TEXTURE0);
    }
    gl.useProgram(program);
    gl.uniform4f(view,left,top,w,h);
    gl.uniform1iv(slot,cache);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  return {proof,draw};
}
