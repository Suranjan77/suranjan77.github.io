import {useEffect,useRef,useState} from "react";
import {entries} from "@/content/library";
import {areas} from "./worldState";
import type {Land,Journey} from "./vastLand";

const palette=[0x91a75b,0xb1b969,0x426c46,0x608e73,0x469b9b,0x1a596b,0xd8bc88,0x938983,0xabb1ad,0xe7efec,0xb28452,0xfed583,0xad6b40];
const seals=["#ff8d68","#eac157","#eefaff","#99ffd2","#eca1e3"];

export function Chart({land,trail,travel}:{land:Land;trail:Journey;travel:(kind:number,i:number)=>void}){
  const map=useRef<HTMLCanvasElement>(null);
  const [place,setPlace]=useState(-1);
  useEffect(()=>{
    const canvas=map.current!,ctx=canvas.getContext("2d")!;
    const base=document.createElement("canvas");
    base.width=800;base.height=500;
    const pen=base.getContext("2d")!,img=pen.createImageData(800,500);
    for(let i=0;i<land.data.length;i+=4){
      const ink=palette[land.data[i+2]&15],light=land.data[i+1]/128;
      for(let j=0;j<3;j++)img.data[i+j]=(ink>>(16-j*8)&255)*light;
      img.data[i+3]=255;
    }
    pen.putImageData(img,0,0);
    ctx.drawImage(base,0,0,1600,1000);
    if(land.chart){
      ctx.lineCap="round";
      for(const network of [land.chart.rivers,land.chart.roads]){
        ctx.strokeStyle=network===land.chart.rivers?"#236978":"#ffe09c";
        for(const line of network){
          for(let k=0;k<line.length-1;k+=12){
            ctx.lineWidth=Math.max(.8,line[k][2]/16);
            ctx.beginPath();ctx.moveTo(line[k][0]/30,line[k][1]/30);
            for(const [x,y] of line.slice(k+1,k+13))ctx.lineTo(x/30,y/30);
            ctx.stroke();
          }
        }
      }
    }
    ctx.textAlign="center";
    ctx.lineJoin="round";
    ctx.font="600 26px Georgia,serif";
    ctx.lineWidth=6;ctx.strokeStyle="#192c32bf";ctx.fillStyle="#fff5d9";
    [[271,395],[372,750],[805,167],[1165,575],[737,768]].forEach(([x,y],i)=>{
      ctx.strokeText(areas[i],x,y);ctx.fillText(areas[i],x,y);
    });
    ctx.fillStyle="#ffe6a6b8";
    for(const n of trail.seen)ctx.fillRect(n%200*8,Math.floor(n/200)*8,8,8);
    function dot(x:number,y:number,color:string,r:number){
      ctx.beginPath();ctx.arc(x/30,y/30,r,0,Math.PI*2);
      ctx.lineWidth=3;ctx.strokeStyle="#192b32";ctx.fillStyle=color;ctx.fill();ctx.stroke();
    }
    land.sites.forEach((s,i)=>dot(s.x,s.y,seals[s.country],i===place?15:8));
    dot(trail.x,trail.y,"#ff472e",12);
    ctx.strokeStyle="white";ctx.lineWidth=4;ctx.stroke();
  },[land,trail,place]);
  return <section className="tf-chart" aria-label="Map of Tidefall">
    <canvas ref={map} width={1600} height={1000} aria-label="Land, rivers and roads. Red marks your position. Gold squares show your trail. Use Places for keyboard access to every destination." onClick={e=>{
      const b=e.currentTarget.getBoundingClientRect();
      const scale=Math.min(b.width/48000,b.height/30000);
      const x=24000+(e.clientX-b.left-b.width/2)/scale,y=15000+(e.clientY-b.top-b.height/2)/scale;
      let best=1200,id=-1;
      land.sites.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<best){best=d;id=i;}});
      setPlace(id);
    }}/>
    <div>{areas.map((area,i)=><button key={area} aria-label={"Travel to "+area} onClick={()=>travel(3,i)}>
      <i style={{background:seals[i]}}/>{area}</button>)}</div>
    {place>=0?<button className="tf-chart-go" onClick={()=>travel(2,place)}>Travel to {entries[place].title}</button>:
      <p>Red marks your position. Gold traces your path. Select a place to travel.</p>}
  </section>;
}
