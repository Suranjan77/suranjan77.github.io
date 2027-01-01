import type {Reach} from "./vastRoutes";
import {shoreCells,type Cell} from "@/viz/kit/paint/atlas";
import {type Land,water,W,H} from "./vastLand";

export const span=900;
export const countryCell=(sheet:number,i:number):Cell=>["vast/country"+sheet,(i%3*360+2)/1080,(Math.floor(i/3)*360+2)/1080,356/1080,356/1080];
export const verge=(i:number):Cell=>["vast/verge",i%4*.25+.003,Math.floor(i/4)*.25+.003,.244,.244];
export const trade=(sheet:number,i:number):Cell=>["vast/trade"+sheet,(i*336+2)/1008,2/336,332/1008,332/336];
export const tool=(i:number):Cell=>["vast/implements",i%3/3+.003,Math.floor(i/3)/3+.003,.327,.327];
/** Everything on the sheets that has a roof or a door. */
export const buildings=new Set([...[0,1,2].flatMap(s=>[3,4,5].map(i=>countryCell(s,i))),...[0,1,2,3,4,5,6,7].map(i=>countryCell(4,i)),...[[0,0],[0,1],[1,0],[1,1],[2,0],[2,1],[2,2]].map(([s,i])=>trade(s,i))].map(String));
export type Prop={cell:Cell;x:number;y:number;w:number;h:number;r:number;tree:boolean;fall:boolean;site:number;pour?:Reach};
type Current=Reach;
export type Chunk={props:Prop[];decks:Current[];streams:Current[]};
const directions=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const dry=(g:number)=>!water(g)&&g<11;
export function clearFoot(land:Land,x:number,y:number,r:number){
  if(x<r||x>=W-r||y<r||y>=H-r)return false;
  if(land.chart){
    if(!dry(land.ground(x,y)))return false;
    for(let j=-r;j<=r;j+=12){
      const d=Math.sqrt(r*r-j*j);
      if(!dry(land.ground(x-d,y+j*.65))||!dry(land.ground(x+d,y+j*.65)))return false;
    }
    return true;
  }
  for(let j=Math.floor((y-r*.6)/60);j<=Math.floor((y+r*.6)/60);j++)
    for(let i=Math.floor((x-r)/60);i<=Math.floor((x+r)/60);i++)
      if(!dry(land.ground(60*i+30,60*j+30)))return false;
  return true;
}

// Bottom of the entrance stair in the cropped illustration, measured
// from the centre of the footprint. Mirroring also mirrors the entrance.
export function threshold(p:Prop){
  const sheet=p.cell[0];
  const column=Math.round(p.cell[1]*3);
  const offset=sheet==="vast/trade0"?(column?0:.072):sheet==="vast/trade2"?(column?-.19:-.205):sheet==="vast/country2"?[.22,-.15,-.13][column]:
    sheet==="vast/country0"?[-.19,-.19,-.07][column]:sheet==="vast/country1"?[0,-.08,.09][column]:0;
  return {x:p.x+p.w*offset,y:p.y+p.r*.65+24};
}
/** Every building in the country is the home of a lesson. Those in a painting are part of it: only their place is kept. */
export function landmarks(land:Land,painted:(x:number,y:number)=>boolean=()=>false){
  const buildings=land.sites.map(({x,y,country,slug,sign},site):Prop=>{
    if(painted(x,y))return {cell:shoreCells[39],x,y,w:0,h:sign??150,r:0,tree:false,fall:false,site};
    if(slug==="self-attention")return {cell:shoreCells[39],x,y,w:141,h:142,r:51,tree:false,fall:false,site};
    const sheet=country===2?0:country===3?1:2;
    const k=sheet<2?site%3:[0,1,0,0,2][country];
    const elder=slug==="counting-work";
    const cell:Cell=elder?["vast/elder",0,0,1,1]:country===0?trade(0,site%2):
      country===1?trade(1,slug==="pixels"||slug==="shared-memory"?1:0):
      country===4?trade(2,0):site%2===1?countryCell(4,k+sheet*3):countryCell(sheet,k+3);
    for(const r of [92,80,60,35])for(const dy of land.chart?[-240,-180,-300,-120]:[-180,-240,-120,-300])for(const dx of [0,-90,90,-180,180]){
      if(!clearFoot(land,x+dx,y+dy,r))continue;
      const h=elder?832:country===1?254+site*27%60:country===4?307:216+site*37%70;
      return {cell,x:x+dx,y:y+dy,w:h*(site%2?1:-1),h,r,tree:false,fall:false,site};
    }
    throw Error("No building site for "+slug);
  });
  const chart=land.chart;
  if(chart&&!chart.paths.length)for(const p of buildings){
    const start=land.sites[p.site];
    if(start.slug==="self-attention"||painted(start.x,start.y))continue;
    const path=[];
    const end=threshold(p);
    for(let i=0;i<=16;i++){
      const t=i/16;
      path.push([start.x+(end.x-start.x)*t*t*(3-2*t),start.y+(end.y-start.y)*t,18+3*t]);
    }
    chart.ink(path,0);
    chart.crossings(path,(x,y)=>land.ground(x,y)===12);
    chart.paths.push(path);
  }
  return buildings;
}

// Candidates own their world lattice point, even when their crown covers
// the next chunk. Re-entering a chunk regenerates exactly the same grove.
export function grow(land:Land,sites:Prop[],a:number,b:number):Chunk{
  const left=a*span,top=b*span;
  const props:Prop[]=[],decks:Current[]=[],streams:Current[]=[];
  const close=sites.filter(s=>s.x>left-450&&s.x<left+span+450&&s.y>top-450&&s.y<top+span+450);
  for(const s of close){
    if(Math.floor(s.x/span)===a&&Math.floor(s.y/span)===b)props.push(s);
  }
  if(land.chart){
    decks.push(...land.chart.decks.get(a+b*100)??[]);
    streams.push(...land.chart.streams.get(a+b*100)??[]);
  }else for(let y=top+30;y<top+span;y+=60)for(let x=left+30;x<left+span;x+=60){
    const g=land.ground(x,y),d=land.flow(x,y);
    // Two diagonal segments can cross between samples without sharing
    // a texel. Those crossings need a deck just as much as a ford.
    if(g===11)for(const u of [-60,60]){
      if(land.ground(x+u,y+60)===11&&water(land.ground(x+u,y))&&water(land.ground(x,y+60)))
        decks.push({x,y,dx:u,dy:60,drop:0});
    }
    if(g===12){
      for(const [u,v] of directions){
        const end=land.ground(x+60*u,y+60*v);
        if(end===11||end===12&&(v>0||v===0&&u>0))decks.push({x,y,dx:60*u,dy:60*v,drop:0});
      }
    }
    if(d&&water(g)){
      const [u,v]=directions[d-1];
      const dx=u*60,dy=v*60,drop=land.height(x,y)-land.height(x+dx,y+dy);
      streams.push({x,y,dx,dy,drop});
    }
  }
  let seed=Math.imul(a+3,73331)^Math.imul(b+7,39857);
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  // Scatter around clusters of parent trees and scree fans. The parent
  // points span chunk edges and ownership belongs to each individual root.
  const candidates=[];
  for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
    let state=(Math.imul(i+4,1597334677)^Math.imul(j+1,3812015801))>>>0;
    const roll=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
    for(let k=0;k<5;k++){
      const cx=(i+roll())*span,cy=(j+roll())*span;
      const g=land.ground(cx,cy),c=land.country(cx,cy);
      const slope=Math.abs(land.height(cx,cy-180)-land.height(cx,cy+180));
      const outcrop=c===2&&(slope>6||g>=7||k===0)||g===7||g===8;
      const count=outcrop?10:g===2?17:g===10?0:k===0?6:roll()<.68?0:5;
      for(let n=0;n<count;n++){
        const dx=n?(roll()+roll()-1)*350:0,dy=n?(roll()+roll()-1)*225:0;
        const x=cx+dx,y=cy+dy+(outcrop?.39*dx:0);
        if(x>=left&&x<left+span&&y>=top&&y<top+span)candidates.push({x,y,outcrop,first:n===0,orchard:false});
      }
    }
  }
  for(let i=0;i<18;i++)candidates.push({x:left+rand()*span,y:top+rand()*span,outcrop:false,first:false,orchard:false});
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const y=top+90+j*180,x=left+62+i*180+(j%2)*56;
    if(land.ground(x,y)===10&&land.country(x,y)!==1)candidates.push({x,y,outcrop:false,first:false,orchard:true});
  }
  for(const {x,y,outcrop,first,orchard} of candidates){
    const g=land.ground(x,y),c=land.country(x,y);
    if(!dry(g)||close.some(s=>(s.x-x)**2+(s.y-y)**2<(s.cell[0]==='vast/elder'?469:265)**2))continue;
    const sheet=c===2?0:c===3?1:2;
    if(c===3&&g===3&&rand()<.67&&Math.min(x-left,left+span-x,y-top,top+span-y)>14&&clearFoot(land,x,y,9)&&clearFoot(land,x,y,23)&&!props.some(p=>Math.hypot(x-p.x,y-p.y)<p.r+14)){
      const h=38+rand()*52;
      props.push({cell:shoreCells[37],x,y,w:h*1.1,h,r:9,tree:true,fall:false,site:-1});
      continue;
    }
    const forest=g===2,alpine=g>=7&&g<=9;
    if(!first&&!orchard&&!outcrop&&rand()>(forest?.88:g===10?.035:alpine?.49:.33))continue;
    const tree=orchard||!outcrop&&!alpine&&g!==6&&(first||rand()<(forest?.96:.66));
    const cliff=!tree&&sheet<2&&(outcrop?first||rand()<.38:rand()<(alpine?.25:.05));
    const cart=tree&&sheet<2&&!forest&&!orchard&&rand()<.02;
    const kind=tree?orchard?1:(sheet===2?(rand()<.68?[0,1,0,0,2][c]:Math.floor(rand()*3)):Math.floor(rand()*3)):sheet===0?8:sheet===2&&c===4?6:7;
    let cell=countryCell(sheet,kind);
    if(cart)cell=countryCell(4,8);
    else if(cliff)cell=countryCell(sheet,6);
    else if(!tree&&sheet===1)cell=shoreCells[35];
    else if(tree&&sheet===1&&rand()<.38)cell=shoreCells[31+Math.floor(rand()*3)];
    if(sheet===0&&!cart&&!orchard){
      if(tree&&rand()<.27)cell=countryCell(3,8);
      if(cliff)cell=countryCell(3,g===9?[2,4,2][Math.floor(rand()*3)]:[0,1,3,1][Math.floor(rand()*4)]);
      if(!tree&&!cliff&&rand()<.8)cell=countryCell(3,alpine?Math.floor(rand()*4):6+Math.floor(rand()*2));
    }
    if(tree&&sheet===2&&c===4&&kind===2&&rand()<.5)cell=countryCell(2,1);
    if(tree&&c===0&&kind===0&&Math.cos(x*.005+y*.012)>.46)cell=countryCell(2,1);
    const h=cart?96:orchard?128:cliff?(first?275:162)+rand()*115:tree?first?211+rand()*87:87+rand()*139:30+rand()*80;
    if(close.some(p=>y>p.y+150&&y-p.y<h+300&&Math.abs(x-p.x)<Math.min(225,h*.6+65)))continue;
    const aspect=cliff&&outcrop?(first?1.45:1.26):cell[0]==='vast/country3'?1.15:tree&&!cart&&(sheet===0&&kind===1||sheet===2&&kind===2)?.48:tree||cliff?1.04:1.38;
    const r=cart?40:cliff?93:tree?22:h*.41;
    if(Math.min(x-left,left+span-x)<r||Math.min(y-top,top+span-y)<.65*r)continue;
    if(!clearFoot(land,x,y,r)||!clearFoot(land,x,y,r+14)||props.some(p=>(p.x-x)**2+((p.y-y)*1.6)**2<(p.r+r+8)**2))continue;
    props.push({cell,x,y,w:h*aspect*(rand()<.5?-1:1),h,r,tree:tree&&!cart,fall:false,site:-1});
  }
  for(const s of streams){
    const c=land.country(s.x,s.y);
    if((c!==2&&c!==3)||s.drop<2||s.dy<0||!land.chart&&Math.floor(s.y/60)%7!==2)continue;
    // Set the base on a dry shoulder of the channel, never in its bed.
    const bank=(s.r??25)+35;
    for(const [dx,dy] of [[-bank,0],[bank,0],[0,-60],[-60,-60],[60,-60]]){
      const x=s.x+dx,y=s.y+dy;
      if(Math.floor(x/span)!==a||Math.floor(y/span)!==b||!clearFoot(land,x,y,26))continue;
      if(close.some(p=>Math.hypot(x-p.x,y-p.y)<275)||Math.min(x-left,left+span-x,y-top,top+span-y)<26||props.some(p=>Math.hypot(x-p.x,y-p.y)<(p.fall?320:126)))continue;
      props.push({cell:countryCell(c===2?0:1,7),x,y,w:195,h:210,r:26,tree:false,fall:true,site:-1,pour:s});
      break;
    }
  }
  if(land.chart){
    // What people left standing about: logs, barrels, sheaves, a cart. Never a house, since a house is a lesson.
    // Keep each in its own chunk, beyond the road, approach and landing.
    function leave(x:number,y:number,cell:Cell,w:number,h:number,r:number){
      if(Math.min(x-left,left+span-x,y-top,top+span-y)<r||!clearFoot(land,x,y,r+14)||!clearFoot(land,x,y,r))return false;
      if(close.some(s=>Math.hypot(s.x-x,s.y-y)<280)||props.some(s=>Math.hypot(s.x-x,(s.y-y)*1.55)<r+s.r+16))return false;
      props.push({cell,x,y,w,h,r,site:-4,tree:false,fall:false});
      return true;
    }
    const c=land.country(left+450,top+450);
    if(c===4){
      const x=left+140+rand()*620,y=top+140+rand()*620;
      if((a+b)%2!==0){
        leave(x,y,tool(5),93,73,29);
        leave(x-79,y-38,tool(3),60,55,18);
      }
    }
    if(c===1){
      for(let j=0;j<3;j++){
        const x=left+90+rand()*716,y=top+90+rand()*716;
        if(land.ground(x,y)!==10)continue;
        if(j===0)leave(x,y,trade(1,2),162,104,66);
        else leave(x,y,tool(1),78,75,27);
      }
      for(let i=0;i<9;i++){
        const x=left+50+100*i;
        for(let j=Math.floor((top+.19*x)/568);j<=(top+span+.19*x)/568;j++){
          const y=568*j-.19*x;
          if(y<top||y>=top+span||land.ground(x,y)!==10||!clearFoot(land,x,y,54))continue;
          props.push({cell:tool(0),x,y,w:119,h:74,r:0,site:-5,tree:false,fall:false});
        }
      }
    }
    // Loose colonies straddling an ecotone, with only occasional outliers
    // in the interior. A ground cover has no solid trunk.
    for(const s of streams){
      if(rand()>.63)continue;
      const angle=Math.atan2(s.dy,s.dx),side=rand()<.5?-1:1;
      const d=side*((s.r??20)+7+rand()*15);
      const x=s.x-d*Math.sin(angle),y=s.y+d*Math.cos(angle);
      if(!dry(land.ground(x,y)))continue;
      if(s.mouth){
        props.push({cell:verge(6),x,y,w:side*105,h:41,r:0,tree:false,fall:false,site:-3});
      }
      const k=s.mouth||rand()<.28?4:rand()<.52?6:3,h=k===4?43:20;
      props.push({cell:verge(k),x,y,w:side*46,h:h+rand()*13,r:0,tree:false,fall:false,site:-3});
    }
    for(let i=0;i<48;i++){
      const x=left+rand()*span,y=top+rand()*span,g=land.ground(x,y);
      if(!dry(g)||g===9)continue;
      const adj=land.ground(x+rand()*270-135,y+rand()*220-110);
      if(adj===g&&rand()>.08)continue;
      const k=water(adj)?(g>=7?6:4):g>=7?6:g===2?[8,9,10][i%3]:g===1?i%3:adj>=11?i%2?0:5:[0,2,5,7,10,11][i%6];
      for(let n=0;n<1+rand()*3;n++){
        const u=x+rand()*92-46,v=y+rand()*60-30;
        if(!dry(land.ground(u,v)))continue;
        const h=(k===4||k===10||k===11?46:27)*(.58+rand());
        props.push({cell:verge(k),x:u,y:v,w:h*(rand()<.5?-1.42:1.42),h,r:0,tree:false,fall:false,site:-3});
      }
    }
  }
  return {props,decks,streams};
}

export function chunks(land:Land,painted:(x:number,y:number)=>boolean=()=>false){
  const sites=landmarks(land,painted);
  const active=new Map<number,Chunk>();
  const roots=new Uint8Array(800*500);
  let changed=false;
  function plant(i:number,j:number){
    const full=grow(land,sites,i,j),open=(p:{x:number;y:number})=>!painted(p.x,p.y);
    // Nothing is planted into a place that is painted whole.
    const chunk={props:full.props.filter(open),decks:full.decks.filter(open),streams:full.streams.filter(open)};
    active.set(i+j*100,chunk);
    if(planted.has(i+j*100))return;
    planted.add(i+j*100);
    for(const p of chunk.props){
      if(!p.tree||p.h<90)continue;
      const a=Math.floor(p.x/60),b=Math.floor(p.y/60);
      for(let row=Math.max(0,b-4);row<=Math.min(499,b+4);row++)
        for(let col=Math.max(0,a-4);col<=Math.min(799,a+4);col++){
          const index=col+row*800;
          const d=(p.x-col*60-30)**2+(p.y-row*60-30)**2;
          roots[index]=Math.min(255,roots[index]+Math.max(0,113-d/347));
        }
    }
    changed=true;
  }
  const planted=new Set<number>();
  let key="";
  const solid=(x:number,y:number,r:number)=>{
    for(let j=Math.floor((y-210)/span);j<=Math.floor((y+210)/span);j++)
      for(let i=Math.floor((x-210)/span);i<=Math.floor((x+210)/span);i++){
        const chunk=active.get(i+j*100);
        if(chunk)for(const p of chunk.props)if(p.r&&(x-p.x)**2+((y-p.y)*1.55)**2<(p.r+r)**2)return true;
      }
    return false;
  };
  function update(x:number,y:number,w:number,h:number){
    const l=Math.max(0,Math.floor((x-w/2-550)/span)),t=Math.max(0,Math.floor((y-h/2-550)/span));
    const r=Math.min(53,Math.floor((x+w/2+550)/span)),b=Math.min(33,Math.floor((y+h/2+550)/span));
    const id=[l,t,r,b].join();
    if(id===key)return;
    key=id;
    for(const n of active.keys())if(n%100<l||n%100>r||n<t*100||n>=(b+1)*100)active.delete(n);
    for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)if(!active.has(i+j*100))plant(i,j);
  }
  return {sites,active,update,solid,roots,changed(){const dirty=changed;changed=false;return dirty;}};
}
