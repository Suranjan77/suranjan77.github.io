import {routes,type Line} from "./vastRoutes";
import {lay} from "./wholeLay";
export type Site={x:number;y:number;slug:string;country:number;
  /** How high above the visitor its name hangs, where the building is part of a painting. */
  sign?:number};
export const W=48000,H=30000,step=60;
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(x,b));
export const water=(id:number)=>id===4||id===5;
export const index=(x:number,y:number)=>clamp(Math.floor(x/step),0,799)+800*clamp(Math.floor(y/step),0,499);

export function terrain(data:Uint8Array,sites:Site[],roads?:Line[],rivers?:Line[]){
  const chart=roads&&rivers?routes(data,roads,rivers):null;
  function ground(x:number,y:number){
    const base=data[index(x,y)*4+2]&15;
    if(!chart)return base;
    const wet=chart.sea(x,y)||chart.value(x,y,1)>=128;
    if(chart.value(x,y,0)>=128)return wet?12:11;
    return wet?base===5?5:4:water(base)?6:base;
  }
  if(chart)for(const road of chart.roads)chart.crossings(road,(x,y)=>ground(x,y)===12);
  const country=(x:number,y:number)=>data[index(x,y)*4+2]>>4;
  const flow=(x:number,y:number)=>data[index(x,y)*4+3];
  const height=(x:number,y:number)=>data[index(x,y)*4];
  // At a diagonal crossing the two road centres meet at a corner.
  // Give the painted deck and the channel below separate navigable widths.
  function passage(x:number,y:number,boat=false){
    const here=ground(x,y);
    if(chart)return here;
    const accepts=(g:number)=>boat?water(g)||g===12:g>=11;
    if(accepts(here))return here;
    const u=Math.round(x/60)*60,v=Math.round(y/60)*60;
    if(Math.abs(x-u)+Math.abs(y-v)>31)return here;
    for(const side of [-1,1]){
      if(Math.abs(x-u-side*(y-v))>30)continue;
      const a=ground(u-30,v-30*side),b=ground(u+30,v+30*side);
      if(accepts(a)&&accepts(b))return boat?4:Math.max(a,b);
    }
    return here;
  }
  return {ground,country,flow,height,data,sites,passage,chart};
}
export type Land=ReturnType<typeof terrain>;

export async function readLand(signal:AbortSignal){
  const get=async (name:string)=>{
    const r=await fetch("/tidefall/vast/"+name,{signal});
    if(!r.ok)throw Error(name);
    return r;
  };
  const unzip=async(name:string)=>new Response((await get(name+".gz")).body!.pipeThrough(new DecompressionStream("gzip")));
  const [png,sites,flow,roads,rivers]=await Promise.all([
    get("land.png").then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:"none"})),
    get("places.json").then(r=>r.json() as Promise<Site[]>),
    unzip("flow").then(r=>r.arrayBuffer()),unzip("roads").then(r=>r.json()),unzip("rivers").then(r=>r.json())
  ]);
  const c=document.createElement("canvas");
  c.width=800;c.height=500;
  const ctx=c.getContext("2d")!;
  ctx.drawImage(png,0,0);png.close();
  const bytes=new Uint8Array(ctx.getImageData(0,0,800,500).data.buffer);
  new Uint8Array(flow).forEach((d,i)=>bytes[i*4+3]=d);
  const laid=lay(sites,roads,rivers);
  return terrain(bytes,sites,laid.roads,laid.rivers);
}

// A session trail is a bounded set of 240 px squares. No coordinates leave the browser.
export function journey(){
  const seen=new Set<number>();
  try{for(const i of JSON.parse(sessionStorage.getItem("tidefall.trail")??"[]"))seen.add(i);}catch{}
  return {
    seen,x:0,y:0,
    record(x:number,y:number){
      this.x=x;this.y=y;
      seen.add(Math.floor(x/240)+200*Math.floor(y/240));
    },
    save(){try{sessionStorage.setItem("tidefall.trail",JSON.stringify([...seen]));}catch{}}
  };
}
export type Journey=ReturnType<typeof journey>;
