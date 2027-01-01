export const vertex = `#version 300 es
layout(location=0) in vec4 box;
layout(location=1) in vec4 rect;
layout(location=2) in vec4 style;
layout(location=3) in float depth;
uniform vec4 view,weather;
flat out vec2 ground;
out vec2 uv, pos;
flat out vec4 cell, brush;
void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 p=(uv-.5)*box.zw;
  p.x+=p.y*style.w;
  // Plants lean as one piece around the root. The painting inside never bends.
  if(style.z==9.||style.z==24.)p.x+=(uv.y-1.)*box.w*.021*weather.y*sin(weather.x*1.25+box.x*.011+box.y*.007);
  float c=cos(style.x),s=sin(style.x);
  pos=box.xy+mat2(c,s,-s,c)*p;
  gl_Position=vec4(((pos-view.xy)/view.zw-.5)*vec2(2,-2),0,1);
  cell=rect;brush=style;ground=vec2(box.x,depth);
  if(style.z==24.)brush.w=fract(box.x*.017+box.y*.023);
}`;
export const fragment = `#version 300 es
precision highp float;
uniform sampler2D page;
uniform vec4 weather;
uniform sampler2D surface;
uniform vec4 lake,plate;
uniform sampler2D foot;
flat in vec2 ground;
in vec2 uv,pos;
flat in vec4 cell,brush;
out vec4 color;
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  vec4 n=fract(sin(vec4(0,1,57,58)+dot(i,vec2(1,57)))*43758.5453);
  return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
}
// The painting is bright where a surface faces its sun. The change of brightness
// between neighbours therefore gives the direction in which a surface tilts.
float tone(vec2 p,float lod){return dot(textureLod(page,p,lod).rgb,vec3(.3,.59,.11));}
vec2 relief(vec2 p,vec2 px){
  vec2 n=vec2(0);
  for(int i=0;i<2;i++){
    float lod=1.3+2.*float(i);
    vec2 e=px*exp2(lod);
    n+=vec2(tone(p-vec2(e.x,0),lod)-tone(p+vec2(e.x,0),lod),tone(p-vec2(0,e.y),lod)-tone(p+vec2(0,e.y),lod));
  }
  return n/(1.+length(n));
}
// Tilt of the water: the simulated sheet, plus wind waves. Deep-water waves of
// length L travel at a speed that grows with the square root of L.
vec2 tilt(vec2 p,float t){
  vec2 s=vec2(0);
  if(lake.z>0.){
    vec2 e=1./vec2(160,70),q=(p-lake.xy)/lake.zw;
    s=vec2(texture(surface,q+vec2(e.x,0)).r-texture(surface,q-vec2(e.x,0)).r,
      texture(surface,q+vec2(0,e.y)).r-texture(surface,q-vec2(0,e.y)).r)*.42;
  }
  vec2 g=vec2(p.x,p.y/.6);
  for(int i=0;i<4;i++){
    float a=.35+.62*sin(float(i)*2.4),k=6.283/(96./(1.+.62*float(i)));
    vec2 d=vec2(cos(a),sin(a));
    float gust=noise((g-d*t*26.)*.0052+float(i)*7.);
    s+=d*cos(k*dot(d,g)-sqrt(230.*k)*t)*gust*.34;
  }
  return s;
}
// The surface is drawn as short level strokes. A stroke shows when the water below it tips towards the sun.
float strokes(vec2 p,float t){
  // Each row starts at its own place, and half of the strokes are left out, so no grid shows.
  float row=floor(p.y/5.),shift=fract(sin(row*78.233)*43758.5453)*9.,side=p.x/31.+shift;
  vec2 id=vec2(floor(side),row);
  vec2 r=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
  vec2 c=id+vec2(.5+(r.x-.5)*.3,.5);
  float lit=dot(tilt(vec2((c.x-shift)*31.,c.y*5.),t),vec2(-.55,-.83));
  float u=(side-c.x)*(2.9+2.2*r.y),v=(p.y/5.-c.y)*2.;
  // Pointed at both ends, like a stroke of a fine brush.
  float mark=smoothstep(0.,.55,1.-u*u-abs(v));
  return mark*step(.45,fract(r.x*7.+r.y*3.))*(1.25*smoothstep(.1,.7,lit)-.22*smoothstep(.1,.6,-lit));
}
void main(){
  float t=weather.x,veil=1.;
  int fx=int(brush.z);
  vec2 q=uv;
  vec2 px=1./vec2(textureSize(page,0));
  vec2 tc=cell.xy+q*cell.zw;
  vec4 c=texture(page,tc);
  if(fx==0)c.rgb=min(vec3(c.a),c.rgb*1.13);
  if(fx==1){
    // Spread ink a couple of screen pixels around the silhouette, preserving leaf gaps.
    vec2 dx=dFdx(tc)*1.6,dy=dFdy(tc)*1.6;
    float coverage=.36*c.a+.16*(texture(page,tc+dx).a+texture(page,tc-dx).a+
      texture(page,tc+dy).a+texture(page,tc-dy).a);
    float grain=fract(52.982*fract(dot(pos,vec2(.06711,.00583))));
    c=vec4(.026,.065,.145,1.)*coverage*(.83+.17*grain);
  }
  if(fx==16||fx==17||fx==11){
    // Ground figures have a cool ink contour and one narrow warm sunlit edge.
    vec2 stepUV=fwidth(tc)*(fx!=16?1.35:.82);
    float rim=max(texture(page,tc+stepUV).a,texture(page,tc-stepUV).a);
    rim=max(rim,max(texture(page,tc+vec2(stepUV.x,-stepUV.y)).a,texture(page,tc+vec2(-stepUV.x,stepUV.y)).a));
    c.rgb=clamp((c.rgb-.22*c.a)*(fx!=16?1.21:1.16)+.17*c.a,0.,c.a);
    if(fx==16){
      float l=dot(c.rgb,vec3(.3,.59,.11));
      c.rgb=clamp(mix(vec3(l),c.rgb,1.22),0.,c.a);
    }
    if(fx!=16)c.rgb+=vec3(.98,.73,.31)*max(0.,c.a-texture(page,tc-stepUV).a)*.8;
    c+=vec4(.065,.047,.082,1.)*rim*(1.-c.a);

  }
  if(fx==30){
    // Small people keep the crisp ink line of the large painting.
    c=texture(page,tc,-.85);
    vec2 pen=fwidth(tc)*1.25;
    float rim=max(max(texture(page,tc+vec2(pen.x,0)).a,texture(page,tc-vec2(pen.x,0)).a),max(texture(page,tc+vec2(0,pen.y)).a,texture(page,tc-vec2(0,pen.y)).a));
    float l=dot(c.rgb,vec3(.3,.59,.11));
    c.rgb=clamp(mix(vec3(l),c.rgb,1.16)*1.12-.02*c.a,0.,c.a);
    c+=vec4(.07,.03,.05,1.)*rim*(1.-c.a);
  }
  if(fx==2||fx==3){
    if(fx==2){
      float span=abs(q.y-.5);
      q.y+=span*.19*sin(4.*t+q.x*8.-span*4.)+max(0.,.42-q.x)*.25*sin(4.*t+q.x*10.);
      q.x+=span*.026*cos(4.*t+q.x*8.);
    }
    if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1))))discard;
    c=texture(page,cell.xy+q*cell.zw);
    c.rgb=mix(c.rgb,vec3(.01,.4,.43)*c.a,.32);
  }
  if(fx==4){
    float d=length((q-.5)*2.);
    float line=abs(d-.88);
    c=vec4(.79,1.,.96,1.)*(1.-smoothstep(.012,.012+fwidth(d),line))*(.72+.27*sin(pos.x*.73));
  }
  if(fx==15){
    c.rgb=min(vec3(c.a),c.rgb*1.18);
  }
  if(fx==18){
    // Broken vertical reflection. Retain the colour of the lantern or hull.
    q.x+=.017*sin(pos.y*2.43);
    c=texture(page,cell.xy+clamp(q,0.,1.)*cell.zw);
    c*=(1.-smoothstep(.0,.98,1.-uv.y))*(.66+.28*sin(pos.y*1.67+pos.x*.06));
  }
  if(fx==5)c=vec4(1.,.95,.85,1.)*(1.-smoothstep(.18,.51,length(q-.5)));
  if(fx==6||fx==7||fx==8||fx==21){
    vec2 p=pos;
    if(fx==8&&p.x>20000.)p-=vec2(27000,18000);
    if(fx==21){
      p-=vec2(27000,18000);
      vec2 edge=min(p,vec2(5862,2406)-p);
      // Out on the lake the old painting thins into the open water over several boat lengths.
      float open=smoothstep(3800.,4900.,p.x);
      float ragged=min(edge.x,mix(4000.,edge.y,open))+230.*(noise(p*.0045)-.5)+70.*(noise(p*.021)-.5);
      veil=mix(1.,smoothstep(40.,760.,ragged),open);
      if(min(edge.x,edge.y)<8.+59.*noise(p*.012)+28.*noise(p*.057)-23.*dot(c.rgb,vec3(.3,.6,.1))) discard;
      fx=8;
    }
    float water=smoothstep(.03,.19,min(c.b,c.g)-c.r);
    if(fx==8 && p.x>3310.) {
      water=max(water,.73);
      c.rgb=mix(c.rgb,vec3(.005,.36,.39),.17*smoothstep(3310.,3600.,p.x));
    }
    if(fx==6&&p.y<620.||fx==7&&p.y<1090.)water=0.;
    if(water>.15){
      float deep=fx==8?smoothstep(2970.,3520.,p.x):0.;
      // White water already falls and breaks at the foot of each fall.
      float calm=fx==6?smoothstep(.9,1.1,length((p-vec2(1012,640))/vec2(78,32)))*smoothstep(.9,1.1,length((p-vec2(742,672))/vec2(52,30))):
        fx==7?smoothstep(.9,1.1,length((p-vec2(318,1130))/vec2(70,34))):1.;
      float s=strokes(p,t)*water*calm*(fx==8?.55+.45*deep:1.);
      c.rgb+=s*(c.rgb*.55+vec3(.16,.25,.20));
      c.rgb+=deep*water*vec3(0.,.038,.026);
    }
    if(fx!=8) {
      vec2 n=relief(tc,px);
      // The sun moves slowly, so the lit side of rocks, roofs and blossom moves with it.
      vec2 sun=vec2(-.5+.95*sin(t*.07),-.6);
      float land=1.-water;
      c.rgb*=1.+land*clamp(dot(n,sun)-dot(n,vec2(-.5,-.6)),-.3,.3);
      // Firelight falls off with distance and only reaches surfaces that face it.
      vec2 forge=(fx==6?vec2(604,619):vec2(183,1072))-p;
      float r=length(forge),glow=.72+.5*noise(vec2(t*6.,3.))-.3*noise(vec2(t*13.,9.));
      c.rgb+=land*(c.rgb*.75+.08)*vec3(1.,.48,.13)*glow*clamp(.32+2.*dot(n,forge/(r+1.)),0.,1.3)*exp(-r*r/9000.);
    }
    // One layer of cloud, carried by the wind.
    vec2 sky=vec2(p.x-t*19.,p.y*1.8-t*5.)*.0026;
    float cloud=.66*noise(sky)+.34*noise(sky*2.3+4.);
    c.rgb*=1.-vec3(.27,.20,.11)*smoothstep(.52,.72,cloud);
  }
  if(fx==19){
    float u=q.x-.49+.28*sin(q.y*3.14159);
    float thread=sin(q.y*238.+u*18.);
    float a=1.-smoothstep(.064,.068+fwidth(u),abs(u));
    vec3 cord=mix(vec3(.13,.071,.04),vec3(.99,.73,.36),(.65+.25*thread)*(1.-smoothstep(.025,.065,abs(u+.012))));
    c=vec4(cord,1.)*a;
  }
  if(fx==14){
    q.y+=.095*sin(7.*t+q.x*9.)*max(0.,1.-q.x*1.8);
    if(q.y<0.||q.y>1.)discard;
    c=texture(page,cell.xy+q*cell.zw);
    c.rgb=mix(c.rgb,vec3(.01,.49,.48)*c.a,.13);
  }
  if(fx==12)c*=1.-.91*smoothstep(.32,.65,c.b/max(c.a,.01));
  if(fx==11&&q.y>.844)discard;
  if(fx==24){
    // Each crown inherits a single pigment mixture. Warm ochre at one
    // end, cooler, darker foliage at the other. Keep the alpha silhouette.
    float tint=brush.w;
    c.rgb*=mix(vec3(.74,.87,.90),vec3(1.07,1.09,.86),tint);
    c.g+=max(0.,c.r-c.g)*max(0.,tint-.57);
    c.rgb=min(c.rgb,vec3(c.a));
  }
  if(fx==25){
    float chisel=noise(pos*.23);
    float edge=smoothstep(.0,.09,min(q.y,1.-q.y)+.084*(chisel-.5));
    float tread=q.x+.08*(chisel-.5);
    vec3 stone=mix(vec3(.32,.29,.26),vec3(.74,.70,.56),chisel);
    if(tread<.13)stone*=1.32;
    if(tread>.76)stone*=.56;
    c=vec4(stone,1.)*edge;
  }
  if(fx==23)c=vec4(1.,.36,.035,.43)*(1.-smoothstep(.03,.5,length(q-.5)));
  if(fx==22)c=vec4(.055,.07,.064,1.)*(1.-smoothstep(.21,.5,length(q-.5)+.07*(noise(pos*.18)-.5)));
  if(fx==20)c=vec4(.93,1.,1.,1.)*(1.-smoothstep(.2,.5,length(q-.5)));
  if(fx==10)c=vec4(1.,.69,.79,1.)*(1.-smoothstep(.28,.48,length(q-.5)));
  if(fx==27){
    vec2 l=q*2.-1.;
    c=vec4(mix(vec3(.80,.13,.07),vec3(1.,.70,.16),brush.w),1.)*(1.-smoothstep(.55,.8,abs(l.y)+.8*l.x*l.x));
    c.rgb*=1.-.35*step(l.y,0.);
  }
  if(fx==31){
    // Shallow water over sand. A raised wave gathers the sunlight on the bottom, a trough spreads it.
    float wet=smoothstep(.01,.13,min(c.b,c.g)-c.r);
    if(lake.z>0.){
      vec2 e=1.5/vec2(160,70),s=(pos-lake.xy)/lake.zw;
      float bulge=4.*texture(surface,s).r-texture(surface,s+vec2(e.x,0)).r-texture(surface,s-vec2(e.x,0)).r
        -texture(surface,s+vec2(0,e.y)).r-texture(surface,s-vec2(0,e.y)).r;
      c.rgb*=1.+wet*clamp(bulge*.6,-.15,.55);
    }
    c.rgb+=strokes(pos,t)*wet*(c.rgb*.4+vec3(.16,.22,.17))*.62;
  }
  // Procedural marks. Their colour sits where a painting would keep its place on the sheet.
  if(fx==33){float d=length(q-.5)*2.;c=vec4(cell.rgb*pow(max(0.,1.-d),1.+cell.a*2.),0.);}
  if(fx==34)c=vec4(cell.rgb,1.)*(1.-smoothstep(.25,.5,abs(q.x-.5)))*(cell.a>0.?.55+.45*sin(q.y*cell.a):1.);
  if(fx==35)c=vec4(cell.rgb,1.)*smoothstep(0.,.3,min(min(q.x,1.-q.x),min(q.y,1.-q.y))+.25);
  if(fx==37){
    float d=length((q-.5)*2.),w=fwidth(d);
    float foamy=.62+.38*smoothstep(.3,.62,noise(pos*.07+t*.2));
    float crest=1.-smoothstep(w*cell.a,w*(cell.a+1.3),abs(d-.9));
    float wake=(1.-smoothstep(0.,w*13.,.9-d))*step(d,.9)*.3;
    c=vec4(cell.rgb,1.)*max(crest*foamy,wake);
  }
  if(fx==28)c=vec4(.86,.87,.92,1.)*(1.-smoothstep(.08,.5,length(q-.5)+.16*(noise(pos*.05)-.5)));
  if(fx==26){
    // A place painted whole. Only its outermost leaves and stones thin out into the country around it.
    vec2 m=min(pos-plate.xy,plate.xy+plate.zw-pos);
    float ragged=min(m.x,m.y)+120.*(noise(pos*.011)-.5)+46.*(noise(pos*.05)-.5);
    veil=smoothstep(52.,150.,ragged);
  }
  if(plate.z>0.&&ground.y<1e8){
    vec2 here=(pos-plate.xy)/plate.zw;
    if(all(greaterThan(here,vec2(0)))&&all(lessThan(here,vec2(1)))){
      vec2 line=texture(foot,here).rg*255.;
      if(dot(line,vec2(256.,1.))+plate.y>ground.y+3.)discard;
    }
    // A figure stands in the same light as the ground under it.
    vec2 under=(vec2(ground.x,ground.y)-plate.xy)/plate.zw;
    if(all(greaterThan(under,vec2(0)))&&all(lessThan(under,vec2(1)))){
      float sun=0.;
      for(int i=0;i<9;i++)sun+=texture(foot,under+vec2(i%3-1,i/3-1)*vec2(14.,9.)/plate.zw).b/9.;
      c.rgb*=mix(vec3(.68,.67,.88),vec3(1),smoothstep(.15,.8,sun));
    }
  }
  c.rgb*=mix(vec3(1),vec3(.57,.7,.92),weather.z);
  color=c*brush.y*veil;
}`;
