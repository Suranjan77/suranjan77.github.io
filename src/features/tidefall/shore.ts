import { paint, simulation } from "@/viz/kit/paint/gl";
import { shoreCells } from "@/viz/kit/paint/atlas";

const tileW=1954,tileH=1203;

export function tiles(x:number,y:number,w:number,h:number){
  const result:number[]=[];
  for(let i=0;i<6;i++){
    const left=i%3*tileW,top=Math.floor(i/3)*tileH;
    if(left<x+w/2&&left+tileW>x-w/2&&top<y+h/2&&top+tileH>y-h/2)result.push(i);
  }
  return result;
}

export function depth(data:Float32Array,i:number){
  const id=data[i],fx=data[i+7];
  if(fx===15&&id===79)return data[i+2]+6;
  if(fx===1||fx===2||fx===3||fx===4||fx===15||fx===18||id===15||id===16)return -1;
  if(fx===11&&data[i+4]<80)return 2999;
  if(fx===10||id>=11&&id<=14)return 3000;
  return data[i+2]+Math.abs(data[i+4])*(id===1?.46:.47);
}

export async function shore(canvas:HTMLCanvasElement,signal:AbortSignal,wake:()=>void){
  const art=paint(canvas,signal);
  const [world]=await Promise.all([simulation(signal),...["lake4","life","skiff","thopa","orchard","farm","wake","work"].map(art.load)]);
  const fetching=new Set<number>();
  let lastX=2931,lastY=1805;
  return (values:number[],dt:number)=>{
    const [w,h,dx,dy,run,still,serial,command,a,b]=values;
    const frame=world.frame([2,still,w,h,dx,dy,run,serial,command,a,b],dt);
    const [time,x,y,cx,cy,action,walking,wet,speed,wind,night]=frame;
    const visible=tiles(cx,cy,w,h);
    const margin=speed?300:0;
    for(const id of tiles(cx,cy,w+margin,h+margin)){
      if(!art.ready("lake"+id)&&!fetching.has(id)){
        fetching.add(id);
        void art.load("lake"+id).then(wake).catch(()=>fetching.delete(id));
      }
    }
    if(visible.every(id=>art.ready("lake"+id))){lastX=cx;lastY=cy;}
    art.begin(lastX-w/2,lastY-h/2,w,h,time,wind,night);
    for(const id of tiles(lastX,lastY,w,h)){
      art.add(["lake"+id,0,0,1,1],(id%3+.5)*tileW,(Math.floor(id/3)+.5)*tileH,tileW,tileH,0,1,8);
    }
    const order=[];
    for(let i=11;i<frame.length;i+=8){
      if(Math.abs(frame[i+1]-lastX)<w/2+Math.abs(frame[i+3])&&Math.abs(frame[i+2]-lastY)<h/2+Math.abs(frame[i+4]))order.push(i);
    }
    order.sort((a,b)=>depth(frame,a)-depth(frame,b));
    for(const i of order){
      const fx=frame[i+7];
      art.add(shoreCells[frame[i]],frame[i+1],frame[i+2],frame[i+3],frame[i+4],frame[i+5],frame[i+6],fx,fx===1?1.04:0);
    }
    art.flush();
    return {x,y,cx,cy,action,walking,wet,speed};
  };
}
