// Both the fragment shader and the walker sample the same two signed distances.
// One unit is half a world pixel. The zero contour is at byte 128.
export type Line=number[][];
export type Reach={x:number;y:number;dx:number;dy:number;drop:number;r?:number;start?:number;duration?:number;mouth?:boolean};
const cols=4000,rows=2500,pitch=12;
export function routes(data:Uint8Array,roads:Line[],rivers:Line[]){
  const field=new Uint8Array(cols*rows*2);
  function ink(line:Line,c:number){
    for(let k=1;k<line.length;k++){
      const [x,y,r]=line[k-1],[u,v,s]=line[k];
      const dx=u-x,dy=v-y,rr=Math.max(r,s)+22;
      const norm=1/(dx*dx+dy*dy||1);
      const a=Math.max(0,Math.floor((Math.min(x,u)-rr)/pitch));
      const b=Math.min(cols-1,Math.floor((Math.max(x,u)+rr)/pitch));
      const top=Math.max(0,Math.floor((Math.min(y,v)-rr)/pitch));
      const end=Math.min(rows-1,Math.floor((Math.max(y,v)+rr)/pitch));
      for(let j=top;j<=end;j++)for(let i=a;i<=b;i++){
        const h=(i+.5)*pitch-x,l=(j+.5)*pitch-y;
        const t=Math.max(0,Math.min(1,(h*dx+l*dy)*norm));
        // Even the smallest spring must survive bilinear sampling at
        // the centre of a 12 px square (half the diagonal is 8.49 px).
        const d=Math.max(c?10:0,r+(s-r)*t)-Math.sqrt((h-dx*t)**2+(l-dy*t)**2);
        const at=(j*cols+i)*2+c;
        if(d>=-20)field[at]=Math.max(field[at],Math.min(255,Math.round(128+2*d)));
      }
    }
  }
  for(const line of rivers)ink(line,1);
  for(const line of roads)ink(line,0);
  // Remove the drawing of the survey grid underneath the vector routes.
  // Preserve ocean, lake and the surveyed landing. Fill exposed ground
  // from the closest bank, without extending the water back across it.
  const holes:number[]=[];
  for(let k=0;k<data.length;k+=4){
    const id=data[k+2]&15;
    if(data[k+3]||id===11)holes.push(k);
    else if(id===12)data[k+2]-=8;
    else continue;
    if(id!==12||data[k+3])data[k+2]|=15;
  }
  while(holes.length){
    const count:number=holes.length;
    for(let i=count-1;i>=0;i--){
      const k=holes[i];
      for(const offset of [-4,4,-3200,3200]){
        const id=data[k+offset+2]&15;
        if(id===15||id===4||id===5)continue;
        data[k+2]=(data[k+2]&240)+id;
        holes[i]=holes.at(-1)!;holes.pop();break;
      }
    }
    if(holes.length===count)break;
  }
  // Cultivate the low, dry terraces of Windmill Fields in long strips.
  for(let i=0;i<400000;i++){
    const k=i*4,cover=data[k+2]&15;
    if(data[k+2]>>4!==1||cover>2||data[k]<22||data[k]>94)continue;
    const row=Math.floor(i/800),column=i%800;
    if((Math.floor((column-.19*row)/19)+Math.floor((row+.19*column)/9.47)*3)%5!==0)data[k+2]=26;
  }
  // Chamfer distance into open water in units of 15 px. The first
  // wet cell has its centre 30 px from shore.
  for(let k=3;k<data.length;k+=4){
    const id=data[k-1]&15;
    data[k]=id===4||id===5?255:0;
  }
  for(const dir of [4,-4]){
    for(let k=dir===4?3:data.length-1;k>=3&&k<data.length;k+=dir){
      if(!data[k])continue;
      data[k]=Math.min(data[k],4+(data[k-dir]??255),4+(data[k-800*dir]??255),
        6+(data[k-799*dir]??255),6+(data[k-801*dir]??255));
    }
  }
  // A short tent filter on the shore distance rounds off the corners
  // of the survey. Use exactly this shelf on foot and on the GPU.
  const shore=data.slice();
  for(let k=3;k<data.length;k+=4){
    if(data[k]>12)continue;
    let sum=0;
    for(const d of [-3200,0,3200])for(const e of [-4,0,4])
      sum+=(shore[k+d+e]??0)*(d?1:3)*(e?1:3);
    data[k]=Math.round(sum/25);
  }
  function sea(x:number,y:number){
    const u=Math.min(798.999,Math.max(0,x/60-.5)),v=Math.min(498.999,Math.max(0,y/60-.5));
    const a=Math.floor(u),b=Math.floor(v),f=u-a,g=v-b;
    const i=4*(a+b*800)+3,j=i+3200;
    return (data[i]*(1-f)+data[i+4]*f)*(1-g)+(data[j]*(1-f)+data[j+4]*f)*g>2;
  }
  function value(x:number,y:number,c:number){
    const u=Math.min(cols-1.001,Math.max(0,x/pitch-.5)),v=Math.min(rows-1.001,Math.max(0,y/pitch-.5));
    const a=Math.floor(u),b=Math.floor(v),f=u-a,g=v-b;
    const i=2*(a+b*cols)+c,j=i+2*cols;
    return (field[i]*(1-f)+field[i+2]*f)*(1-g)+(field[j]*(1-f)+field[j+2]*f)*g;
  }
  const streams=new Map<number,Reach[]>(),decks=new Map<number,Reach[]>(),steps=new Map<number,Reach[]>();
  const altitude=(x:number,y:number)=>data[(Math.floor(x/60)+800*Math.floor(y/60))*4];
  function push(list:Map<number,Reach[]>,s:Reach){
    const key=Math.floor(s.x/900)+100*Math.floor(s.y/900);
    if(!list.has(key))list.set(key,[]);
    list.get(key)!.push(s);
  }
  for(const line of rivers){
    const [tx,ty]=line.at(-1)!;
    const estuary=sea(tx,ty);
    // Parameterise by travel time. A streak leaving one segment enters
    // the next one at that same instant, including across a chunk edge.
    let start=0;
    for(let i=1;i<line.length;i++){
      const [x,y,r,h]=line[i-1],[u,v,,z]=line[i];
      const length=Math.hypot(u-x,v-y);
      const duration=length/(46+460*(h-z)/length);
      const mouth=estuary&&i>line.length-13;
      push(streams,{x,y,dx:u-x,dy:v-y,drop:h-z,r,start,duration,mouth});
      start+=duration;
    }
  }
  for(const line of roads){
    for(let i=3;i<line.length-4;i++){
      const [x,y,r]=line[i];
      const [a,b]=line[i-3],[u,v]=line[i+3];
      const drop=altitude(a,b)-altitude(u,v);
      if((data[(Math.floor(x/60)+800*Math.floor(y/60))*4+2]>>4)!==2||
        Math.abs(drop)<6||sea(x,y)||value(x,y,1)>64)continue;
      push(steps,{x,y,r,dx:(u-a)*Math.sign(drop),dy:(v-b)*Math.sign(drop),drop:Math.abs(drop)});
      i+=4;
    }
  }
  function crossings(line:Line,wet:(x:number,y:number)=>boolean){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      if(!wet(b[0],b[1])&&!wet((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
      const [x,y]=a;
      while(i<line.length-1&&wet(line[i][0],line[i][1])&&Math.hypot(line[i][0]-x,line[i][1]-y)<155)i++;
      push(decks,{x,y,dx:line[i][0]-x,dy:line[i][1]-y,drop:0,r:b[2]});
    }
  }
  return {field,sea,roads,rivers,value,ink,streams,decks,steps,crossings,paths:[] as Line[]};
}
