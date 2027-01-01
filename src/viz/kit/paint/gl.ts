import type { Cell } from "./atlas";
import { vertex, fragment } from "./shaders";
import { run, type Exports } from "../scene/run";

export async function simulation(signal: AbortSignal) {
  const bytes = await (await fetch("/tidefall/slice/paint.wasm",{signal})).arrayBuffer();
  return run((await WebAssembly.instantiate(bytes,{})).instance.exports as unknown as Exports,42000);
}

const size=52;
// One instanced strip per run of consecutive cells from the same sheet.
// Source rectangles are normalised. Geometry and wind use world pixels.
export function paint(canvas: HTMLCanvasElement, signal: AbortSignal, streamed=false) {
  const gl = canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false});
  if (!gl) throw Error("WebGL2 unavailable");
  const program=gl.createProgram()!;
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(kind)!;
    gl.shaderSource(shader,source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader)??"Shader");
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)??"Link");
  gl.useProgram(program);
  const view=gl.getUniformLocation(program,"view"), weather=gl.getUniformLocation(program,"weather"), basin=gl.getUniformLocation(program,"lake");
  // One whole painting can know what stands up in it. Red and green hold the line where each thing
  // meets the ground, blue the sunlight that reaches the ground there.
  const plate=gl.getUniformLocation(program,"plate"),standing=gl.createTexture()!;
  gl.uniform1i(gl.getUniformLocation(program,"foot"),7);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D,standing);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,null);
  // Height of the water, one number for each of 160 by 70 points.
  const sheet=gl.createTexture()!;
  gl.uniform1i(gl.getUniformLocation(program,"surface"),1);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,sheet);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,160,70,0,gl.RED,gl.FLOAT,null);
  gl.activeTexture(gl.TEXTURE0);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i<3?4:1,gl.FLOAT,false,size,i*16);
    gl.vertexAttribDivisor(i,1);
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const textures=new Map<string,WebGLTexture>();
  const sizes=new Map<string,readonly [number,number]>();
  const pending=new Map<string,Promise<void>>();
  const batch=new Float32Array(13*1024);
  let current="", count=0, turn=Promise.resolve();
  function flush(){
    if(!count)return;
    gl!.bindTexture(gl!.TEXTURE_2D,textures.get(current)!);
    gl!.bufferData(gl!.ARRAY_BUFFER,batch,gl!.STREAM_DRAW,0,count*13);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP,0,4,count);
    count=0;
  }
  function add(cell:Cell,x:number,y:number,w:number,h:number,a=0,opacity=1,fx=0,lean=0,depth=1e9){
    const [name,u,v,du,dv]=cell;
    if(!textures.has(name))return;
    if(current!==name||count===1024)flush();
    current=name;
    batch.set([x,y,w,h,u,v,du,dv,a,opacity,fx,lean,depth],13*count++);
  }
  signal.addEventListener("abort",()=>{
    textures.forEach(t=>gl.deleteTexture(t));
    gl.deleteTexture(sheet); gl.deleteTexture(standing); gl.deleteBuffer(buffer); gl.deleteProgram(program);
  });
  return {
    add,flush,
    resume(){gl.useProgram(program);gl.activeTexture(gl.TEXTURE0);},
    drop(name:string){
      const texture=textures.get(name);
      if(texture){gl.deleteTexture(texture);textures.delete(name);pending.delete(name);}
    },
    ready:(name:string)=>textures.has(name),
    size:(name:string)=>sizes.get(name),
    load(name:string){
      if(!pending.has(name)) pending.set(name,(async()=>{
        const src="/tidefall/"+(name.includes("/")?name:"slice/"+name)+".webp";
        let image:ImageBitmap|HTMLImageElement;
        if(streamed){
          const file=await fetch(src,{signal});
          image=await createImageBitmap(await file.blob(),{premultiplyAlpha:"premultiply"});
        }else{
          image=new Image();
          image.src=src;
          await image.decode();
        }
        // One new sheet for each picture on the screen. Several at once would hold the picture up.
        if(streamed)await (turn=turn.then(()=>new Promise(next=>requestAnimationFrame(()=>next()))));
        if(signal.aborted){if("close" in image)image.close();return;}
        const tex=gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D,tex);
        for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        sizes.set(name,[image.width,image.height]);
        if("close" in image)image.close();
        gl.generateMipmap(gl.TEXTURE_2D);
        textures.set(name,tex);
      })().catch(e=>{pending.delete(name);throw e;}));
      return pending.get(name)!;
    },
    begin(x:number,y:number,w:number,h:number,t:number,wind=1,night=0){
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform4f(view,x,y,w,h);
      gl.uniform4f(weather,t,wind,night,0);
      gl.clearColor(.03,.23,.22,1); gl.clear(gl.COLOR_BUFFER_BIT);
    },
    /** Lay a painting's map over the world. Things drawn with a depth then pass behind what stands in front of them. */
    stand(box:readonly [number,number,number,number]|undefined,map?:ImageBitmap){
      gl.uniform4f(plate,...(box??[0,0,0,0] as const));
      if(!map)return;
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D,standing);
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      for(const size of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,size,gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);
      gl.activeTexture(gl.TEXTURE0);
    },
    water(box:readonly [number,number,number,number],height:Float32Array){
      gl.uniform4f(basin,...box);
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,160,70,gl.RED,gl.FLOAT,height);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.activeTexture(gl.TEXTURE0);
    },
    sprites(data:Float32Array,cells:Cell[],offset=1){
      for(let i=offset;i<data.length;i+=8){
        const cell=cells[data[i]];
        add(cell,data[i+1],data[i+2],data[i+3],data[i+4],data[i+5],data[i+6],data[i+7],data[i+7]===1?0.62:0);
      }
      flush();
    }
  };
}
