import { cast, foam } from "@/viz/kit/paint/atlas";
import { paint, simulation } from "@/viz/kit/paint/gl";

// Where the lake lies in each painting. Blood uses the same two boxes.
type Plate="valley"|"portrait";
const lakes:Record<Plate,readonly [number,number,number,number]>={valley:[520,590,1400,420],portrait:[130,1100,757,420]};
/** Marks the points of the water sheet that are water in the painting, and not bank or rock. */
async function banks(plate:Plate){
  const image=new Image();
  image.src="/tidefall/slice/"+plate+".webp";
  await image.decode();
  const small=document.createElement("canvas");
  small.width=160;small.height=70;
  const context=small.getContext("2d",{willReadFrequently:true})!;
  context.imageSmoothingQuality="high";
  context.drawImage(image,...lakes[plate],0,0,160,70);
  const {data}=context.getImageData(0,0,160,70);
  return Array.from({length:11200},(_,i)=>+(Math.min(data[i*4+1],data[i*4+2])-data[i*4]>22));
}

export async function title(scene:HTMLElement,signal:AbortSignal){
  if(signal.aborted)return;
  const canvas=scene.querySelector("canvas")!;
  const button=document.querySelector<HTMLButtonElement>(".tf-motion")!;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const tall=matchMedia("(orientation: portrait), (max-width:650px)");
  const painter=paint(canvas,signal);
  const shores:Partial<Record<Plate,number[]>>={};
  const cells=[...cast,...foam];
  // Decode the plate and all its moving parts together. Never reveal a bare mill.
  const initial=tall.matches?"portrait":"valley";
  const [sim]=await Promise.all([simulation(signal),...[initial,"life","flight","wake"].map(painter.load)]);
  if(signal.aborted)return;
  let start=0,paused=false,visible=false,raf=0,last=0,loaded:Plate|""="",told="";
  const key="tidefall-paused";
  try{paused=sessionStorage.getItem(key)==="yes";}catch{}
  const draw=(dt:number)=>{
    const portrait=loaded==="portrait",w=portrait?887:1920,h=portrait?1774:1080;
    const plate=portrait?"portrait":"valley";
    const input=[+portrait,+reduce.matches];
    if(told!==plate){input.push(...shores[plate]!);told=plate;}
    const data=sim.frame(input,dt);
    painter.begin(0,0,w,h,data[0]);
    painter.water(lakes[plate],data.subarray(2,11202));
    painter.add([plate,0,0,1,1],w/2,h/2,w,h,0,1,portrait?7:6);
    painter.sprites(data,cells,11202);
  };
  function tick(now:number){
    if(now>=start)draw(Math.max(0,Math.min(.08,(now-last)/1000)));
    last=now;
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);
    button.hidden=!loaded||reduce.matches;
    button.setAttribute("aria-label",paused?"Play map animation":"Pause map animation");
    button.toggleAttribute("data-playing",!paused);
    if(loaded&&visible&&!document.hidden&&!paused&&!reduce.matches){
      last=performance.now();raf=requestAnimationFrame(tick);
    }
  }
  function resize(){
    if(!loaded||!scene.clientWidth)return;
    const scale=Math.min(2,devicePixelRatio,1920/Math.max(scene.clientWidth,scene.clientHeight));
    canvas.width=Math.round(scene.clientWidth*scale);
    canvas.height=Math.round(scene.clientHeight*scale);
    draw(0);
  }
  async function load(){
    const file:Plate=tall.matches?"portrait":"valley";
    await Promise.all([...[file,"life","flight"].map(painter.load),banks(file).then(shore=>{shores[file]=shore;})]);
    if(signal.aborted||tall.matches!==(file==="portrait"))return;
    loaded=file;resize();canvas.hidden=false;scene.dataset.ready="";start=performance.now()+320;sync();
  }
  const size=new ResizeObserver(resize);
  const view=new IntersectionObserver(seen=>{visible=seen.at(-1)!.isIntersecting;sync();});
  size.observe(scene);view.observe(scene);
  signal.addEventListener("abort",()=>{
    cancelAnimationFrame(raf);size.disconnect();view.disconnect();canvas.hidden=button.hidden=true;
  });
  canvas.addEventListener("webglcontextlost",()=>{loaded="";canvas.hidden=true;sync();},{signal});
  button.addEventListener("click",()=>{
    paused=!paused;try{sessionStorage.setItem(key,paused?"yes":"no");}catch{}
    sync();
  },{signal});
  document.addEventListener("visibilitychange",sync,{signal});
  reduce.addEventListener("change",()=>{resize();sync();},{signal});
  tall.addEventListener("change",load,{signal});
  await load();
}
