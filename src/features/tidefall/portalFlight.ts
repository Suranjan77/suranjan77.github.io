import {bitFragment,bitVertex,wallFragment,wallVertex} from "./portalShaders";

/** One flight through the tunnel. It runs on a thread of its own where there is one, and knows nothing of the page. */
export type Course={x:number;y:number;into:boolean;width:number;height:number;scale:number};
/** What the page has to do meanwhile: be pulled in, change while nobody sees it, come out at the other end. */
export type News={page:[number,number,number]}|{covered:true}|{near:number}|{done:true}|{failed:string}|{ready:true};
export type Order={go:Course}|{arrived:true}|{hurry:true};

const ease=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

type Bit={x:number;y:number;z:number;vx:number;vy:number;vz:number;size:number;kind:number;turn:number;spin:number};
/** Loose matter near the mouth falls towards it: one pull towards the centre, one sideways start, and drag inside. */
export function scraps(count:number,into:boolean,random=Math.random){
  const bits:Bit[]=[];
  for(let i=0;i<count;i++){
    const a=random()*Math.PI*2,page=i<count*.45,r=page?1.25+random()*3.4:.25+random()*.6;
    const swing=page?.9+random()*.7:0;
    bits.push({x:Math.cos(a)*r,y:Math.sin(a)*r,z:page?0:2+random()*40,
      vx:-Math.sin(a)*swing/Math.sqrt(r),vy:Math.cos(a)*swing/Math.sqrt(r),vz:0,
      size:page?.035+random()*.075:.012+random()*.03,kind:page?(random()<.66?0:1):random()<.34?3:(random()<.6)===into?2:random()<.5?0:1,
      turn:random()*9,spin:(random()-.5)*7});
  }
  return {bits,step(dt:number,pull:number){
    for(const b of bits){
      b.turn+=b.spin*dt;
      const r=Math.hypot(b.x,b.y);
      if(b.z<1.2&&r>.55){
        const g=pull*6.5/(r*r+.35);
        b.vx-=b.x/r*g*dt;b.vy-=b.y/r*g*dt;
      }else if(b.z<60){
        // Past the lip: swept along, and the spiral dies away.
        b.vz+=pull*(5-b.vz)*dt*(b.z<2?1.6:.1);
        const calm=Math.exp(-2.2*dt);b.vx*=calm;b.vy*=calm;
        if(r>.86){b.vx-=b.x*3*dt;b.vy-=b.y*3*dt;}
      }
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    }
  }};
}

export function flight(canvas:HTMLCanvasElement|OffscreenCanvas,images:ImageBitmap[],tell:(news:News)=>void){
  const gl=canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:"high-performance"}) as WebGL2RenderingContext|null;
  if(!gl)throw Error("No WebGL2");
  const build=(v:string,f:string)=>{
    const p=gl.createProgram()!;
    for(const [kind,text] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]] as const){
      const s=gl.createShader(kind)!;gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(p,s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??"portal");
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)??"portal");
    return p;
  };
  const walls=build(wallVertex,wallFragment),loose=build(bitVertex,bitFragment);
  images.forEach((image,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,i||wrap===gl.TEXTURE_WRAP_T?gl.CLAMP_TO_EDGE:gl.REPEAT);
  });
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1);}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  // Draw everything once, so that the first visible picture isn't the one that waits for the shaders.
  canvas.width=canvas.height=8;
  for(const p of [walls,loose]){gl.useProgram(p);gl.uniform4f(gl.getUniformLocation(p,"eye"),4,4,4,3);gl.uniform4f(gl.getUniformLocation(p,"span"),0,40,1,1);gl.uniform2f(gl.getUniformLocation(p,"size"),8,8);}
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(8),gl.STREAM_DRAW);
  gl.useProgram(walls);gl.uniform1i(gl.getUniformLocation(walls,"rim"),1);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(loose);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.finish();
  let rush=false,here=false;
  const end=()=>gl.getExtension("WEBGL_lose_context")?.loseContext();
  function go({x,y,into,width,height,scale}:Course){
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  gl!.viewport(0,0,canvas.width,canvas.height);
  const half=Math.min(width,height)/2,corner=Math.hypot(Math.max(x,width-x),Math.max(y,height-y))/half;
  // The mouth starts as a hole of about 70 px and the camera falls towards it.
  const first=half/Math.max(54,Math.min(92,half*.2)),matter=scraps(into?230:120,into);
  let s=-first,speed=0,exit=1e3,clock=0,opening=0,covered=false,last=0;
  const data=new Float32Array(matter.bits.length*8);
  function draw(dt:number){
    const entry=-s,leave=exit-s;
    // The axis moves from the button to the middle of the screen as the mouth swallows the view.
    const inward=ease(1-Math.max(0,entry)/first*1.25);
    const cx=x+(width/2-x)*inward,cy=y+(height/2-y)*inward;
    const open=opening>=1?1:1-Math.exp(-opening*5.2)*Math.cos(opening*9.5);
    for(const p of [walls,loose]){
      gl!.useProgram(p);
      const at=(name:string)=>gl!.getUniformLocation(p,name);
      gl!.uniform2f(at("size"),canvas.width,canvas.height);
      gl!.uniform4f(at("eye"),cx*scale,cy*scale,half*scale,s);
      gl!.uniform4f(at("span"),0,exit,Math.max(0,open),into?1:-1);
      gl!.uniform1f(at("time"),clock);gl!.uniform1i(at("wall"),0);gl!.uniform1i(at("rim"),1);
      gl!.uniform2f(at("speed"),speed*.0075,1);
    }
    gl!.clearColor(0,0,0,0);gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.useProgram(walls);gl!.drawArrays(gl!.TRIANGLES,0,3);
    gl!.useProgram(loose);
    matter.bits.forEach((b,i)=>data.set([b.x,b.y,b.z,b.size,b.kind,b.turn,Math.max(0,speed-b.vz)*.022,
      b.z>exit-.3?0:b.z<1?Math.min(1,opening*3):1],i*8));
    gl!.bufferData(gl!.ARRAY_BUFFER,data,gl!.STREAM_DRAW);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP,0,4,matter.bits.length);
    if(!covered)tell({page:[cx,cy,first/Math.max(.02,entry)]});
    else if(leave<9)tell({near:1-Math.max(0,leave)/9});
  }
  const tick=(now:number)=>{
    try{
      const dt=Math.max(0,Math.min(.05,(now-(last||now))/1000))*(rush?2.6:1);
      last=now;clock+=dt;opening+=dt/(into?.62:.3);
      matter.step(dt,ease(opening*1.4));
      const gone=exit-s;
      if(opening>.8){
        const aim=s<0?4+(-s)*3.2:exit<900?Math.max(1.15,Math.min(9.5,gone*2.1)):into?9.5:13;
        speed+=(aim-speed)*(1-Math.exp(-dt*(s<0?3.4:3.2)));
        s+=speed*dt;
      }
      // Nothing of the old page is left once the lip has passed the corner of the screen.
      if(!covered&&-s<.96/Math.max(1,corner)){covered=true;tell({covered:true});}
      if(covered&&exit>900&&s>(into?10:3)&&(here||clock>8))exit=s+(rush?7:into?15:10);
      if(exit-s<.16){tell({done:true});end();return;}
      draw(dt);
      requestAnimationFrame(tick);
    }catch(error){tell({failed:String(error)});}
  };
  requestAnimationFrame(tick);
  }
  return (order:Order)=>{
    if("go" in order)go(order.go);
    if("arrived" in order)here=true;
    if("hurry" in order)rush=true;
  };
}
