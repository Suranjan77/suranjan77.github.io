import {flight,type News,type Order} from "./portalFlight";

/** Where the portal opens, which way it leads, and what happens while nobody can see the page. */
export type Journey={x:number;y:number;into:boolean;cross:()=>void;arrived:()=>boolean};
type Ship={canvas:HTMLCanvasElement;give:(order:Order)=>void;hear:(listen:(news:News)=>void)=>void;end:()=>void};
let waiting:Promise<Ship>|undefined;

async function build():Promise<Ship>{
  const images=await Promise.all(["wall","rim"].map(async name=>{
    const file=await fetch("/tidefall/portal/"+name+".webp");
    if(!file.ok)throw Error(name);
    return createImageBitmap(await file.blob(),{premultiplyAlpha:"premultiply"});
  }));
  const canvas=document.createElement("canvas");
  canvas.className="tf-portal";canvas.setAttribute("aria-hidden","true");
  let listen:(news:News)=>void=()=>{};
  const hear=(next:typeof listen)=>{listen=next;};
  // Loading a world keeps the page busy. On a thread of its own the flight doesn't notice.
  if(typeof Worker!=="undefined"&&"transferControlToOffscreen" in canvas){
    const thread=new Worker(new URL("./portalWorker.ts",import.meta.url),{type:"module"}),sheet=canvas.transferControlToOffscreen();
    await new Promise<void>((done,fail)=>{
      thread.onerror=event=>fail(Error(event.message||"portal"));
      thread.onmessage=({data}:MessageEvent<News>)=>"ready" in data?done():fail(Error("failed" in data?data.failed:"portal"));
      thread.postMessage({canvas:sheet,images},[sheet,...images]);
    }).catch(error=>{thread.terminate();throw error;});
    thread.onmessage=event=>listen(event.data);
    thread.onerror=event=>listen({failed:event.message});
    return {canvas,hear,give:order=>thread.postMessage(order),end:()=>thread.terminate()};
  }
  return {canvas,hear,give:flight(canvas,images,news=>listen(news)),end:()=>{}};
}
/** Get everything ready early, when a pointer or the focus comes near the button. */
export function prepare(){
  waiting??=build().catch(error=>{waiting=undefined;throw error;});
  return waiting;
}
const ease=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

export async function travel({x,y,into,cross,arrived}:Journey){
  const {canvas,give,hear,end}=await prepare();
  waiting=undefined;
  const width=innerWidth,height=innerHeight,root=document.documentElement,main=document.getElementById("main-content");
  const page=[...document.body.children].filter((e):e is HTMLElement=>e instanceof HTMLElement&&e.matches("header,main,footer"));
  const places=page.map(e=>{const b=e.getBoundingClientRect();return [x-b.left,y-b.top];});
  const settle=()=>{for(const e of page)for(const k of ["transform","transform-origin","will-change"])e.style.removeProperty(k);};
  page.forEach((e,i)=>{e.style.willChange="transform";e.style.transformOrigin=places[i][0]+"px "+places[i][1]+"px";});
  document.body.append(canvas);root.dataset.tfTravel="";
  const over=new AbortController();
  for(const event of ["keydown","pointerdown","wheel"])window.addEventListener(event,()=>give({hurry:true}),{signal:over.signal,passive:true});
  let covered=false,watch=0;
  try{
    await new Promise<void>((done,fail)=>{
      hear(news=>{
        if("page" in news&&!covered){
          const [cx,cy,k]=news.page;
          for(const e of page)e.style.transform=`translate(${cx-x}px,${cy-y}px) scale(${k})`;
        }
        if("covered" in news){
          covered=true;settle();cross();
          const look=()=>{if(arrived())give({arrived:true});else watch=window.setTimeout(look,50);};
          look();
        }
        // The land beyond grows as the traveller comes out of the tunnel. It always reaches past the opening.
        if("near" in news&&main){
          if(!main.style.transformOrigin)main.style.transformOrigin=`50% ${height/2-main.getBoundingClientRect().top}px`;
          main.style.transform=news.near>=1?"":`scale(${1.22-.22*ease(news.near)})`;
        }
        if("done" in news)done();
        if("failed" in news)fail(Error(news.failed));
      });
      give({go:{x,y,into,width,height,scale:Math.min(devicePixelRatio,1600/Math.max(width,height),1.5)}});
    });
  }finally{
    over.abort();clearTimeout(watch);settle();
    if(!covered)cross();
    canvas.remove();delete root.dataset.tfTravel;end();
  }
}
