"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Figure } from "@/viz/kit/Lesson";
import { isStill } from "@/viz/kit/Tide";
import { fail } from "@/viz/kit/scene/able";
import { marksOf, run, type Exports, type Mark } from "@/viz/kit/scene/run";
import { paint } from "@/viz/kit/paint/gl";
import { draw, type View } from "./drawRaft";
import "@/viz/kit/scene/scene.css";
import "@/viz/kit/paint/painted.css";

type Props = {
  size: readonly [number,number]; input: readonly number[]; label:string;
  children: (marks: readonly Mark[], moving: boolean) => ReactNode;
  onRest: () => void;
};

export function Raft({size,input,label,children,onRest}:Props){
  const box=useRef<HTMLDivElement>(null);
  const [view,show]=useState<{marks:Mark[];moving:boolean}>();
  const now=useRef({size,input,onRest}), wake=useRef(()=>{});
  useLayoutEffect(()=>{now.current={size,input,onRest};});
  useEffect(()=>{if(view&&!view.moving)now.current.onRest();},[view]);
  const key=input.join(" ");
  useLayoutEffect(()=>wake.current(),[key]);

  useEffect(()=>{
    const frame=box.current!, room=frame.closest<HTMLElement>(".ls-stage")??frame;
    const stop=new AbortController(), {signal}=stop, canvas=document.createElement("canvas");
    let handle=0, last=0, time=0, wide=0, visible=true, refresh=true;
    let area:View;
    canvas.setAttribute("aria-hidden","true");
    frame.prepend(canvas);
    async function setup(){
      const art=paint(canvas,signal);
      const [module]=await Promise.all([
        fetch("/tidefall/lessons/self-attention.wasm",{signal,cache:"no-cache"})
          .then(r=>r.arrayBuffer()).then(bytes=>WebAssembly.instantiate(bytes,{})),
        ...["lake5","life","orchard","raft","lanterns","wake"].map(art.load),
      ]);
      if(signal.aborted)return;
      const world=run(module.instance.exports as unknown as Exports);
      function step(ms:number){
        handle=0;
        if(signal.aborted||!visible)return;
        const {size:[width],input}=now.current, still=isStill();
        const dt=still?0:last?Math.min(.05,(ms-last)/1000):.016;
        if(width!==wide||still)world.reset();
        if(refresh||width!==wide){
          const a=frame.getBoundingClientRect(), b=room.getBoundingClientRect(), scale=width/(a.width||1);
          const x=b.left-a.left,y=b.top-a.top;
          Object.assign(canvas.style,{left:x+"px",top:y+"px",width:b.width+"px",height:b.height+"px"});
          const density=Math.min(devicePixelRatio||1,1954/b.width,1203/b.height);
          const pw=Math.round(b.width*density),ph=Math.round(b.height*density);
          if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
          area=[x*scale,y*scale,b.width*scale,b.height*scale];
          wide=width;
        }
        time=still?0:time+dt;
        last=ms;
        const ink=world.frame(input,dt), marks=marksOf(ink), moving=!!ink[3];
        draw(art,area,marks,time,width===360,!!input[21]);
        // Keep the fish swimming without waking React or judging a round again.
        if(refresh||moving)show({marks,moving});
        refresh=moving;
        if(!still)handle=requestAnimationFrame(step);
      }
      wake.current=()=>{
        refresh=true;
        if(!handle&&visible){last=0;handle=requestAnimationFrame(step);}
      };
      const resize=new ResizeObserver(()=>wake.current());
      resize.observe(room);resize.observe(frame);
      const sight=new IntersectionObserver(entries=>{
        visible=!!entries.at(-1)?.isIntersecting;
        if(visible)wake.current();
      });
      sight.observe(frame);
      signal.addEventListener("abort",()=>{resize.disconnect();sight.disconnect();});
      matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",()=>wake.current(),{signal});
      canvas.addEventListener("webglcontextlost",()=>fail(),{signal});
      wake.current();
    }
    setup().catch(error=>{if(!signal.aborted){console.error(error);fail();}});
    return ()=>{stop.abort();cancelAnimationFrame(handle);canvas.remove();wake.current=()=>{};};
  },[]);
  return <div ref={box} className="scene" data-ready={view?"true":undefined} data-narrow={size[0]<500||undefined}
    style={{aspectRatio:size.join(" / ")}}>
    <Figure size={size} label={label} className="tide">{view&&children(view.marks,view.moving)}</Figure>
  </div>;
}
