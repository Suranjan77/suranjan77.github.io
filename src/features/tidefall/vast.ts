import {paint} from "@/viz/kit/paint/gl";
import {cast,shoreCells,type Cell} from "@/viz/kit/paint/atlas";
import {tiles} from "./shore";
import {chunks,threshold,trade,tool,verge} from "./vastChunks";
import {readLand,water,W,H,clamp,journey} from "./vastLand";
import {groundPass} from "./vastGround";
import {life,type Mark} from "./vastLife";
import {Dragon,facing,Order,rides,type Move} from "./vastRide";
import {walkerCel} from "./folk";
import {lighting,type Body,type Lamp} from "./vastLight";
import {whole,type Whole} from "./whole";
import {greatTree} from "./wholePlans";
import {boatSeat,dragonCels} from "./rideCels";

const dock=(i:number):Cell=>["vast/dock",shoreCells[i][1],shoreCells[i][2],shoreCells[i][3],shoreCells[i][4]];
const boatSize={w:158,h:102,foot:26};

type Stroke=Mark&{fx?:number;opacity?:number};
export async function vast(canvas:HTMLCanvasElement,signal:AbortSignal,wake:()=>void,slug:string|null){
  const art=paint(canvas,signal,true);
  const sailable:{at:(u:number,v:number)=>boolean}={at:()=>false};
  const [land,bodies,ride]=await Promise.all([readLand(signal),life(signal),rides(signal,(u,v)=>sailable.at(u,v)),...["life","thopa","vast/game"].map(art.load)]);
  const plates:Whole[]=[await whole(greatTree,art,signal,wake)];
  const plateAt=(u:number,v:number)=>plates.find(p=>p.has(u,v));
  const groves=chunks(land,(u,v)=>plates.some(p=>p.has(u,v,-40))),trail=journey();
  /** Roads, meadows and water, whether surveyed or painted. */
  const passage=(u:number,v:number,sailing?:boolean)=>{
    const p=plateAt(u,v);
    if(p&&sailing)return p.sail(u,v)?4:7;
    return p?p.wet(u,v)&&!p.walk(u,v)?4:p.walk(u,v)?11:7:land.passage(u,v,sailing);
  };
  /** People keep to the open yard. In the narrow corner by the gate they would only stand in each other's way. */
  const strolling=(u:number,v:number)=>plates.some(p=>u>p.x-60&&u<p.x+470&&v>p.y+1700&&v<p.y+2420)?7:passage(u,v);
  const solid=(u:number,v:number,radius:number)=>{
    const p=plateAt(u,v);
    return p?!p.walk(u,v)&&!p.wet(u,v):groves.solid(u,v,radius);
  };
  const shine=lighting(canvas,signal);
  const pass=groundPass(canvas,land,signal,wake,groves);
  const ripples:{x:number;y:number;t:number}[]=[];
  const sanctuary=land.sites.findIndex(p=>p.slug==="self-attention");
  let x=0,y=0,cx=0,cy=0,zoom=1;
  // On foot, in the boat or on the dragon, and the leap between two of them.
  let mode:0|1|2=0,afloat=false,wish=false,order:Partial<Move>={order:Order.reset};
  let hop:{x:number;y:number;z:number;tx:number;ty:number;tz:number;t:number;to:0|1|2}|undefined;
  let r=ride({riding:0,dx:0,dy:0,hard:false,still:false},0);
  // Evening comes by itself after a while, and a button brings it at once.
  let night=0,evening=false,turn=0,eager=false;
  let frameHold=0,held:Whole|undefined;
  let boatFace=facing(0),dragonFace=facing(0);
  let tx=0,ty=0,face=1,row=2,stride=0,time=0,serial=-1;
  let shore=false,travelling=false;
  function arrive(id:number){
    const p=land.sites[id]??land.sites[sanctuary];
    shore=p.slug==="self-attention";
    x=shore?29931:p.x;y=shore?19805:p.y;
    zoom=1;mode=0;hop=undefined;wish=false;tx=ty=0;
    afloat=shore;
    order=shore?{order:Order.reset,next:{order:Order.launch,x:30305,y:20068,extra:.5}} as Partial<Move>:{order:Order.reset};
    ripples.length=0;
    cx=x;cy=y;
    groves.update(cx,cy,1920,1080);
    trail.record(x,y);
  }
  arrive(land.sites.findIndex(p=>p.slug===slug));
  const pending=new Set<string>();
  function request(name:string){
    if(art.ready(name)||pending.has(name))return;
    pending.add(name);
    void art.load(name).then(wake).catch(error=>{
      if(!signal.aborted)console.warn("Could not paint "+name,error);
    }).finally(()=>pending.delete(name));
  }
  const sheets=["vast/country0","vast/country1","vast/country2"];
  await Promise.all([pass.proof,art.load(sheets[shore?1:land.country(x,y)===2?0:land.country(x,y)===3?1:2]),
    ...(shore?["lake4","orchard","vast/dock","skiff","wake"].map(art.load):[])]);
  function allowed(u:number,v:number,sailing:boolean){
    if(u<18||u>W-18||v<18||v>H-18)return false;
    const g=passage(u,v,sailing);
    return (sailing?water(g)||g===12:!water(g))&&!solid(u,v,sailing?26:12);
  }
  sailable.at=(u,v)=>allowed(u,v,true);
  const room=(u:number,v:number)=>allowed(u,v,false)&&!bodies.blocked(u,v)&&
    [[-78,0],[78,0],[0,-34],[0,40]].every(([a,b])=>allowed(u+a,v+b,false));
  /** The nearest place around a point that passes a test, looking outward ring by ring. */
  function spot(u:number,v:number,from:number,to:number,fits:(a:number,b:number)=>boolean,first=0){
    for(let d=from;d<=to;d+=d<300?30:60)for(let a=0;a<16;a++){
      const turn=first+(a%2?1:-1)*Math.ceil(a/2)*Math.PI/8;
      const p=u+d*Math.cos(turn),q=v+d*Math.sin(turn);
      if(fits(p,q))return [p,q] as const;
      if(!d)break;
    }
  }
  const ashore=()=>spot(x,y,30,135,(u,v)=>allowed(u,v,false)&&!bodies.blocked(u,v));
  // Looking for ground is slow, so an answer is kept for a moment.
  let asked=-1,answer:readonly [number,number]|undefined;
  function below(){
    if(Math.abs(time-asked)>.25){asked=time;answer=spot(x,y,0,760,room);}
    return answer;
  }
  let sought=-1;
  /** A boat lies moored wherever a walker comes near water. */
  function moor(){
    if(mode||hop||afloat&&Math.hypot(r.boat.x-x,r.boat.y-y)<900||time-sought<.3&&sought>=0)return;
    sought=time;
    afloat=false;
    const berth=spot(x,y,60,330,(u,v)=>allowed(u,v,true)&&allowed(u+60,v,true)&&allowed(u-60,v,true));
    if(berth){afloat=true;order={order:Order.launch,x:berth[0],y:berth[1],extra:face>0?.25:Math.PI-.25};}
  }
  const leap=(to:0|1|2,u:number,v:number,z:number)=>{
    hop={x,y,z:mode===2?r.dragon.height+62:mode===1?12:0,tx:u,ty:v,tz:z,t:0,to};
    tx=ty=0;wish=false;
    if(u!==x)face=Math.sign(u-x);
  };
  const frame=(values:number[],dt:number)=>{
    const [width,height,mx,my,run,still,num,command,a,b]=values;
    if(!still)time+=dt;
    const d=r.dragon,toDragon=Math.hypot(d.x-x,d.y-y),toBoat=Math.hypot(r.boat.x-x,r.boat.y-y);
    if(serial!==num){
      serial=num;
      if(command===9){evening=!evening;turn=time;}
      if(command===2)arrive(a);
      if(command===3)arrive(land.sites.findIndex(p=>p.country===a));
      if(command===1&&!hop){tx=cx+a*zoom;ty=cy+b*zoom+(mode===2?d.height*.68:0);wish=false;}
      if(command===6&&!hop){
        if(mode===1){const bank=ashore();if(bank)leap(0,...bank,0);}
        else if(!mode&&afloat&&toBoat<190)leap(1,r.boat.x,r.boat.y,12);
      }
      if(command===8&&!hop){
        if(mode===2){
          asked=-1;const ground=below();
          if(d.state===Dragon.flying&&ground)order={order:Order.land,x:ground[0],y:ground[1],extra:0};
        }else if(d.state===Dragon.waiting&&toDragon<190)leap(2,d.x,d.y,d.height+62);
        else if(d.state===Dragon.waiting&&!mode&&toDragon<620){tx=d.x;ty=d.y;wish=true;}
        // Asked while it is still coming down: get on as soon as it stands.
        else if(d.state===Dragon.coming)eager=true;
        else{
          const ground=spot(x,y,130,430,room,face>0?0:Math.PI)??spot(x,y,90,900,(u,v)=>allowed(u,v,false),0);
          // Out on the water, or deep between the trees, it waits on the wing.
          const near=ground&&Math.hypot(ground[0]-x,ground[1]-y)<(mode?150:900);
          const at=near?ground:[x+face*120,y] as const;
          order={order:Order.call,x:at[0],y:at[1],extra:near?0:58};
        }
      }
    }
    if(mx||my){tx=ty=0;wish=false;}
    let dx=tx?tx-x:mx,dy=tx?ty-y:my;
    const dist=Math.hypot(dx,dy);
    if(tx&&dist<(mode===2?70:mode===1?36:4)){tx=ty=dx=dy=0;}
    if(dist){
      // A pointer says how far as well as where, so the boat and the dragon slow down before they get there.
      const ease=tx&&mode?Math.min(1,dist/(mode===2?520:170)):1;
      dx*=ease/dist;dy*=ease/dist;
    }
    const oldX=x,oldY=y;
    if(eager&&d.state!==Dragon.coming){
      eager=false;
      if(d.state===Dragon.waiting&&!mode&&!hop&&toDragon<620){wish=true;tx=d.x;ty=d.y;}
    }
    if(wish&&d.state===Dragon.waiting&&toDragon<175)leap(2,d.x,d.y,d.height+62);
    if(hop){
      hop.t=still?1:Math.min(1,hop.t+dt/.52);
      x=hop.x+(hop.tx-hop.x)*hop.t;y=hop.y+(hop.ty-hop.y)*hop.t;
      dx=dy=0;
      if(hop.t===1){
        mode=hop.to;
        if(mode===2)order={order:Order.takeOff};
        hop=undefined;
      }
    }else if(!mode){
      const step=Math.min(tx?dist:Infinity,(run?345:155)*dt);
      // Nobody walks through a dragon that stands on the ground.
      const body=(u:number,v:number)=>d.state===Dragon.waiting&&Math.hypot((u-d.x)/104,(v-d.y)/46)<1;
      // People and animals make way, so only the land itself can stop a walker.
      const clear=(u:number,v:number)=>allowed(u,v,false)&&(!body(u,v)||body(x,y));
      if(dx||dy){
        if(clear(x+dx*step,y+dy*step)){x+=dx*step;y+=dy*step;}
        else if(dx&&clear(x+dx*step,y))x+=dx*step;
        else if(dy&&clear(x,y+dy*step))y+=dy*step;
        else{
          // A tree or a rock stands in the way. Go round it.
          const way=[.8,-.8,1.5,-1.5].map(a=>[x+step*(dx*Math.cos(a)-dy*Math.sin(a)),y+step*(dx*Math.sin(a)+dy*Math.cos(a))]).find(([u,v])=>clear(u,v));
          if(way)[x,y]=way;else tx=ty=0;
        }
        row=Math.abs(dx)>Math.abs(dy)*.77?(run?1:0):dy<0?3:2;
        if(dx)face=Math.sign(dx);
      }
    }
    moor();
    if(mode!==2&&d.state===Dragon.waiting&&toDragon>2300)order={order:Order.leave,x:d.x+(d.x-x),y:d.y+(d.y-y)};
    const next=(order as {next?:Partial<Move>}).next;
    r=ride({riding:hop?0:mode,dx,dy,hard:!!run,still:!!still,...order},dt);
    order=next??{};
    if(!hop&&mode===1){x=r.boat.x;y=r.boat.y;}
    if(!hop&&mode===2){
      x=r.dragon.x;y=r.dragon.y;
      if(r.dragon.state===Dragon.waiting&&r.dragon.height<1&&r.dragon.since>(still?0:.6)&&d.state===Dragon.waiting){
        const ground=spot(x,y+20,118,300,(u,v)=>allowed(u,v,false)&&!bodies.blocked(u,v),Math.PI*.35);
        if(ground)leap(0,...ground,0);
      }
    }
    if(mode===1&&Math.abs(Math.cos(r.boat.heading))>.2)face=Math.sign(Math.cos(r.boat.heading));
    if(mode===2&&Math.abs(Math.cos(r.dragon.heading))>.2)face=Math.sign(Math.cos(r.dragon.heading));
    const boat=mode===1,flying=mode===2&&r.dragon.height>4,altitude=mode===2?r.dragon.height/1000:0;
    const live=bodies(x,y,dx,dy,mode===2||!!hop,!!still,dt,strolling,solid,boat?boatSize:undefined);
    const travelled=Math.hypot(x-oldX,y-oldY);
    if(travelled||flying||command===2||command===3)travelling=true;
    stride+=travelled/(run?99:63);
    trail.record(x,y);
    zoom=1+altitude*2.25;
    const tall=land.country(x,y)===1||land.country(x,y)===4;
    const w=width*zoom,h=height*zoom;
    cx=clamp(Math.round(x),w/2,W-w/2);
    const lift=tall?clamp(586-height/2,0,135):0;
    cy=clamp(Math.round(y-altitude*340-(flying?0:lift)),h/2,H-h/2);
    // While somebody walks in a painting the view keeps to it, as long as it is large enough.
    const inside=plates.find(p=>p.has(x,y,0));
    frameHold=clamp(frameHold+(inside&&!flying?dt:-dt)*1.5,0,1);
    if(inside)held=inside;
    if(held&&frameHold){
      const k=still?1:frameHold*frameHold*(3-2*frameHold),e=150;
      const keep=(c:number,a:number,size:number,span:number)=>span>size-2*e?c:clamp(c,a+e+span/2,a+size-e-span/2);
      cx=Math.round(cx+(keep(cx,held.x,held.plan.w,w)-cx)*k);cy=Math.round(cy+(keep(cy,held.y,held.plan.h,h)-cy)*k);
    }
    const left=cx-w/2,top=cy-h/2;
    groves.update(cx,cy,w,h);
    const visible=tiles(cx-27000,cy-18000,w,h);
    const keep=tiles(cx-27000,cy-18000,w+(travelled?620:0),h+(travelled?620:0));
    for(const id of keep)request("lake"+id);
    for(let i=0;i<6;i++)if(!keep.includes(i)&&!visible.includes(i))art.drop("lake"+i);
    const full=left>=27165&&left+w<=30800&&top>=18165&&top+h<=20247&&visible.every(id=>art.ready("lake"+id));
    art.resume();
    art.begin(left,top,w,h,time,still?0:1);
    const wholePlate=full||(!travelling&&shore&&!flying&&visible.every(id=>art.ready('lake'+id)));
    if(!wholePlate){pass.draw(left,top,w,h,travelling);art.resume();}
    for(const id of visible){
      art.add(["lake"+id,0,0,1,1],27000+(id%3+.5)*1954,18000+(Math.floor(id/3)+.5)*1203,1954,1203,0,1,wholePlate?8:21);
    }
    const onScreen=(u:number,v:number,pad:number)=>Math.abs(u-cx)<w/2+pad&&Math.abs(v-cy)<h/2+pad;
    const shown=plates.filter(p=>p.near(cx,cy,w,h));
    if(time-turn>(evening?95:190)){evening=!evening;turn=time;}
    night=clamp(night+(evening?1:-1)*(still?1:dt/7),0,1);
    for(const p of shown)p.draw(time,!!still,onScreen);
    const list:Stroke[]=live.marks.filter(m=>{const i=cast.indexOf(m.cell);return i<17||i>22;});
    for(const m of list){
      if(m.cell[0]==="work")m.cell=["vast/game",m.cell[1],m.cell[2],m.cell[3],m.cell[4]];
      if(m.cell===cast[0]||m.cell===cast[15]){
        m.fx=3;m.opacity=m.cell===cast[0]?.58:.84;
      }else if(m.depth<=H){
        art.add(m.cell,m.x+10,m.depth+6,m.w,-m.h*.31,0,.62,1,1.04);
      }
    }
    request("vast/folk");
    for(const p of shown)for(const [row,a,b,side,pace] of p.plan.work){
      const u=p.x+a,v=p.y+b,size=118;
      if(!onScreen(u,v,90))continue;
      request("vast/work");
      const cel:Cell=["vast/work",Math.floor(time*pace+row*2.3)%6/6,row/10,1/6,.1];
      art.add(shoreCells[0],u+4,v-2,row===5?104:58,row===5?30:18,0,.75,22);
      if(row!==4)art.add(cel,u+20,v+14,side*size,-size*.4,0,.66,1,.9);
      list.push({cell:cel,x:u,y:v-size*(204/224-.5),w:side*size,h:size,angle:0,depth:v,fx:30});
    }
    for(const person of live.folk){
      if(Math.abs(person.x-cx)>w/2+80||Math.abs(person.y-cy)>h/2+110)continue;
      const {cel,w:pw,h:ph,up}=walkerCel(person);
      art.add(shoreCells[0],person.x+4,person.y-1,46,17,0,.75,22);
      art.add(cel,person.x+ph*.24,person.y+ph*.19,pw,-ph*.46,0,.72,1,.98);
      list.push({cell:cel,x:person.x,y:person.y-up,w:pw,h:ph,angle:0,depth:person.y,fx:30});
    }
    const add=(cell:Cell,px:number,py:number,pw:number,ph:number,depth:number,fx=0,opacity=1,angle=0)=>{
      list.push({cell,x:px,y:py,w:pw,h:ph,angle,depth,fx,opacity});
    };
    if(!still&&boat&&r.boat.speed>40&&time-(ripples.at(-1)?.t??-1)>.085){
      ripples.push({x,y:y+11,t:time});
    }
    while(ripples.length&&time-ripples[0].t>1.2)ripples.shift();
    if(!still)for(const point of ripples){
      const age=(time-point.t)/1.2;
      art.add(shoreCells[81],point.x,point.y,85+190*age,24+46*age,0,.55*(1-age),15);
    }
    for(const [key,chunk] of groves.active){
      for(const s of land.chart!.steps.get(key)??[]){
        if(!onScreen(s.x,s.y,90))continue;
        request("vast/verge");
        const angle=Math.atan2(s.dy,s.dx),len=Math.hypot(s.dx,s.dy);
        // Flat treads cut across the pass, with the riser on the downhill side.
        for(let n=-2;n<=2;n++){
          const along=n*.15*len;
          art.add(verge(15),s.x+along*Math.cos(angle),s.y+along*Math.sin(angle),
            .17*len,2.24*s.r!,angle,.87,25);
        }
      }
      for(const s of chunk.streams){
        if(!onScreen(s.x,s.y,90))continue;
        const angle=Math.atan2(s.dy,s.dx);
        const duration=s.duration!,start=s.start!;
        const width=s.r??15;
        // Drift on the surface. The middle of a river runs faster than its edges,
        // and no two marks share a length, a side or a brightness.
        const lanes=width>31?8:width>16?5:2;
        for(let k=0;k<lanes;k++){
          const side=(k+.5)*2/lanes-1,pace=1.12-.55*side*side;
          const period=2.1+.77*(k*5%4);
          const age=time*pace+k*1.37-start,n=Math.floor(age/period);
          const t=(age-period*n)/duration;
          if(t>=1)continue;
          const chance=(j:number)=>{const r=Math.sin(n*12.989+k*78.233+j*37.719)*43758.545;return r-Math.floor(r);};
          const offset=(side+(chance(0)-.5)*2.4/lanes)*width*.8;
          const u=s.x+t*s.dx-offset*Math.sin(angle),v=s.y+t*s.dy+offset*Math.cos(angle);
          if(land.ground(u,v)===4)art.add(shoreCells[0],u,v,9+27*chance(1)**2+3*s.drop,1.5+1.5*chance(2),angle,.2+.5*chance(3),20);
        }
      }
      for(const d of chunk.decks){
        if(Math.hypot(d.x-30049,d.y-19722)<140)continue;
        if(!onScreen(d.x,d.y,250))continue;
        const rope=land.country(d.x,d.y)===0;
        const bridge:Cell=rope?trade(0,2):["vast/bridge",0,0,1,1];
        request(bridge[0]);
        art.add(bridge,d.x+d.dx/2,d.y+d.dy/2,Math.hypot(d.dx,d.dy)+46,rope?141:71,Math.atan2(d.dy,d.dx));
      }
      for(const p of chunk.props){
        if(!onScreen(p.x,p.y,p.h+60))continue;
        request(p.cell[0]);
        const fade=p.y>y&&p.y-y<p.h+36&&Math.abs(x-p.x)<Math.abs(p.w)*.42&&!flying?.38:1;
        if(p.site===-5){
          add(p.cell,p.x,p.y-p.h*.25,p.w,p.h,p.y,0,1,-.188);
          continue;
        }
        if(p.site===-3){
          add(p.cell,p.x,p.y-p.h*.44,p.w,p.h,p.y,0);
          continue;
        }
        if(p.site===-4){
          art.add(shoreCells[0],p.x,p.y-4,p.w,Math.max(24,p.r*.68),0,.8*fade,22);
          art.add(p.cell,p.x+p.h*.18,p.y+p.h*.14,p.w,-p.h*.33,0,.56*fade,1,1.04);
          add(p.cell,p.x,p.y-p.h*.46,p.w,p.h,p.y,0,fade);
          continue;
        }
        if(p.site>=0&&p.cell!==shoreCells[39]){
          request("vast/verge");
          const foot=threshold(p).y;
          const h=p.h,w=Math.abs(p.w);
          // Anchor the dark footprint to the last course of stones. The
          // reflected silhouette projects from that course towards the SE.
          art.add(p.cell,p.x+.135*h,foot+.13*h-15,p.w,-.26*h,0,.45*fade,1,1.04);
          art.add(shoreCells[0],p.x,foot-12,w*.99,63,0,.85*fade,22);
          art.add(shoreCells[0],p.x,foot-8,w*.87,31,0,.92*fade,22);
          add(p.cell,p.x,foot-.461*h,p.w,h,p.y,0,fade);
          const region=land.sites[p.site].country;
          if(region===1&&p.cell[1]<.1){
            add(cast[2],p.x,foot-h*.69,h*.79,h*.79,p.y+4,0,fade,time*.62);
          }
          if(region===4){
            add(shoreCells[0],p.x+p.w*.11,foot-.16*h,101,81,p.y+3,23,fade*(.8+.12*Math.sin(7*time)));
          }
          for(const side of [-1,1]){
            const yard=side===1?[12,13,14,11,14][land.sites[p.site].country]:5;
            const u=p.x+Math.min(w*.393,229)*side;
            if(region===0||region===1||region===4){
              request("vast/implements");
              const detail=region===0?3:region===1?1:side===1?4:5;
              if(side===1||region===4)add(tool(detail),u,foot-26,side*80,78,p.y+4,0,fade);
            }
            if(region===2||region===3||side===-1&&region!==4)add(verge(yard),u,foot-27,side*68,67,p.y+5,0,fade);
            add(verge(p.site%3),u-side*20,foot-5,62,45,p.y+6,0,fade);
            add(verge(0),u+side*23,foot-8,48,35,p.y+6,0,fade);
          }
          continue;
        }
        if(p.cell===shoreCells[39])art.add(p.cell,p.x+2,p.y+19,p.w,-77,0,.65,18);
        else art.add(p.cell,p.x+p.h*.18,p.y+p.h*.15,p.w,-p.h*.35,0,.52*fade,1,1.04);
        if(p.site===-1&&!p.fall)art.add(shoreCells[0],p.x,p.y-6,p.r*2.6,Math.min(72,p.r),0,.66*fade,22);
        const pour=p.pour;
        add(p.cell,pour?pour.x+27:p.x,(pour?pour.y:p.y)-p.h*.47,p.w,p.h,p.y,p.tree?24:0,fade);
        if(p.fall)for(let j=0;j<34;j++){
          const t=(time*1.25+j*.173)%1;
          add(shoreCells[0],(pour?.x??p.x)+Math.cos(j*33)*13+44-46*t,(pour?.y??p.y)-148+129*t*t,3,4+12*t,p.y+1,20,.7);
        }
      }
    }
    if(onScreen(30090,20095,160)){
      request("vast/dock");
      request("skiff");
      add(dock(61),30090,20030,188,142,20095);
      add(dock(62),30130,20039,103,78,20075);
    }
    // The boat, wherever it lies.
    if(afloat&&onScreen(r.boat.x,r.boat.y,200)){
      request("vast/boat");request("wake");
      const {heading,speed,x:u,y:v}=r.boat,go=speed/320;
      boatFace=facing(heading,boatFace);
      const bob=still?0:1.6*Math.sin(time*1.9)+go*1.4*Math.sin(r.boat.stroke*6.283),size=196;
      const lean=still?0:.022*Math.sin(time*1.3)*(1+go);
      const seat=boatSeat[boatFace.row],base=v+bob-(seat.water-.5)*size;
      if(go>.1)art.add(shoreCells[81],u-Math.cos(heading)*52,v+4-Math.sin(heading)*40,70+120*go,36+16*go,Math.atan2(Math.sin(heading)*.72,Math.cos(heading)),.75*Math.min(1,go),15);
      art.add(shoreCells[0],u+10,v+9,166,46,0,.6,22);
      add(["vast/boat",boatFace.row/5,0,.2,.5],u,base,boatFace.flip*size,size,v,0,1,lean);
      if(boat&&!hop){
        const side=boatFace.row===2?2:boatFace.row===4?3:0;
        add(shoreCells[40+side*4+1],u+boatFace.flip*(seat.seat[0]-.5)*size,base+(seat.seat[1]-.5)*size-25,boatFace.flip*64,61,v+.1,17);
        add(["vast/boat",boatFace.row/5,.5,.2,.5],u,base,boatFace.flip*size,size,v+.2,0,1,lean);
      }
    }
    // The dragon, coming, waiting, carrying or going.
    if(r.dragon.state!==Dragon.away){
      request("vast/dragon");
      const {heading,height:up,bank,pose,x:u,y:v,speed}=r.dragon;
      dragonFace=facing(heading,dragonFace);
      if(onScreen(u,v-up*.5,520)){
        const size=430,cel=dragonCels[dragonFace.row][pose],cell:Cell=["vast/dragon",pose/6,dragonFace.row/5,1/6,.2];
        const lean=dragonFace.flip*bank*.2,px=u-dragonFace.flip*(cel.feet[0]-.5)*size,py=v-up*.68-(cel.feet[1]-.5)*size;
        const ground=up<6?v:30020;
        if(up<160)art.add(shoreCells[0],u+6,v,214-up*.5,74-up*.2,0,.72*(1-up/190),22);
        art.add(cell,px+up*.16+24,v+4-(cel.feet[1]-.5)*size*.5,dragonFace.flip*size,size*.5,lean,.46,1);
        // The wings press the air down. Near the ground it rushes outwards.
        const wash=Math.max(0,1-up/210)*(pose<4?1:0);
        if(wash&&!still)for(let k=0;k<22;k++){
          const t=(time*1.9+k*.377)%1,angle=k*2.39996,far=70+t*190;
          art.add(shoreCells[0],u+far*Math.cos(angle),v+far*.52*Math.sin(angle),16+36*t,3.4,Math.atan2(.52*Math.sin(angle),Math.cos(angle)),.5*wash*Math.sin(t*3.14),20);
        }
        add(cell,px,py,dragonFace.flip*size,size,ground,30,1,lean);
        if(mode===2&&!hop){
          const side=dragonFace.row===2?2:dragonFace.row===4?3:0;
          add(shoreCells[40+side*4+1],px+dragonFace.flip*(cel.seat[0]-.5)*size,py+(cel.seat[1]-.5)*size-25-Math.min(4,speed*.004),dragonFace.flip*65,62,ground+.1,17,1,lean);
        }
      }
    }
    if(hop||!mode){
      const t=hop?.t??0,z=hop?hop.z+(hop.tz-hop.z)*t+4*64*t*(1-t):0;
      const cell=shoreCells[40+(hop?(hop.tx===hop.x?2:1):row)*4+(hop?2:travelled&&!still?Math.floor(stride*4)%4:1)];
      const side=hop||row<2?face:1;
      art.add(cell,x+14+z*.2,y+9,side*88,-34,0,.82*(1-Math.min(.6,z/300)),1,1.04);
      add(cell,x,y-36-z*.68,side*86,82,hop&&(hop.to===2||hop.z>40)?30022:y+(hop?60:0),17);
    }
    list.sort((a,b)=>a.depth-b.depth);
    for(const m of list)art.add(m.cell,m.x,m.y,m.w,m.h,m.angle,m.opacity??1,m.fx??16,0,m.depth>H?undefined:m.depth);
    if(!still)for(const p of shown)p.air(time,night,onScreen);
    art.flush();
    const lamps:Lamp[]=shown.flatMap(p=>p.lamps);
    if(night){
      for(const chunk of groves.active.values())for(const p of chunk.props)if(p.site>=0&&p.cell!==shoreCells[39])lamps.push([p.x,threshold(p).y+16,66,390]);
      lamps.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy));
      // Whoever travels at night carries a light.
      lamps.unshift([x+face*22,y+5-altitude*680,flying?30:52,flying?620:400]);
    }
    const people:Body[]=night?list.filter(m=>m.depth<H&&m.h<130&&m.h>24&&m.fx!==23&&m.fx!==20&&m.fx!==17&&Math.hypot(m.x-x,m.y-y)<900).map(m=>[m.x,m.depth,m.h*.85]):[];
    shine([left,top,w,h],shown[0]?.box??[0,0,0,0],time,night*night*(3-2*night),lamps,people);
    art.resume();
    // In a town doors stand close together. The nearest one counts.
    let place=-1,reach=225;
    land.sites.forEach((p,i)=>{const far=Math.hypot(p.x-x,p.y-y);if(far<reach){reach=far;place=i;}});
    const near=mode||hop?-1:place;
    const target=groves.sites[near];
    const state=r.dragon.state,close=Math.hypot(r.dragon.x-x,r.dragon.y-y)<620;
    const transport=hop?0:mode===2?(state!==Dragon.flying?0:below()?4:5):boat?(ashore()?3:2):0;
    const berth=!mode&&!hop&&afloat&&Math.hypot(r.boat.x-x,r.boat.y-y)<190;
    const dragon=mode===2?3:state===Dragon.coming?1:state===Dragon.waiting&&close?2:0;
    return {x,y,cx,cy,near,dragon,berth,evening,district:land.country(x,y),speed:travelled/dt,walking:!!tx||!!hop||!!order.order||afloat&&r.boat.speed>0,boat,flying,
      playerY:(y-top)/h,sx:target?(target.x-left)/w:0,sy:target?(target.y-target.h-top)/h:0,transport};
  };
  return {frame,land,trail};
}
