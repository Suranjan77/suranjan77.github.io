import { foam, sheet, shoreCells, type Cell } from "@/viz/kit/paint/atlas";
import type { paint } from "@/viz/kit/paint/gl";
import type { Mark } from "@/viz/kit/scene/run";

const ornaments = sheet("lanterns",1774,887,[
  [40,3,372,432],[483,3,372,432],[921,3,372,432],[1363,3,372,432],
  [42,448,370,418],[602,445,136,429],[895,466,430,385],[1482,590,135,140],
]);
const docks = sheet("raft",2172,948,[[0,0,2172,224],[0,313,2172,411],[0,724,1288,224]]);
const lake: Cell = ["lake5",0,0,1,1];
type Art = ReturnType<typeof paint>;
export type View = readonly [number,number,number,number];

export function draw(art:Art, view:View, m:Mark[], time:number, phone:boolean, playing:boolean) {
  const [left,top,w,h] = view, k=phone?.56:1;
  const {add}=art;
  art.begin(...view,time);
  const scale=Math.max(w/1954,h/1203);
  add(lake,left+w*.5,top+h*.5,1954*scale,1203*scale,0,1,8);
  for(const [id,x,y,width,height] of [
    [38,.94,.68,210,156],[38,.03,.37,156,123],[38,.14,.84,245,193],
    [37,.98,.89,255,232],[37,.01,.78,216,196],[33,.96,.04,295,200],[31,.02,.98,243,214]
  ]) {
    add(shoreCells[id],left+x*w,top+y*h,width*k,height*k,0,1,9);
  }
  for(let i=42;i<48;i++){
    const p=m[i], size=(i%2?82:63)*k;
    add(shoreCells[15+i%2],p.x,p.y,size,size*.48,Math.atan2(Math.sin(p.v)*(phone?.98:.37),Math.cos(p.v)),.93,14);
  }

  // Transform the rails by the same two projected unit vectors as the drag surface.
  const [o,u,v,tip]=m.slice(34);
  const ax=(u.x-o.x)/(phone?29:94), ay=(u.y-o.y)/(phone?29:94);
  const bx=(o.x-v.x)/(phone?30.08:30.53), by=(o.y-v.y)/(phone?30.08:30.53);
  const angle=Math.atan2(ay,ax), len=Math.hypot(ax,ay), normal=(ax*by-ay*bx)/len;
  const shear=(ax*bx+ay*by)/(len*normal);
  // The pontoons follow the plane, but only their artwork is foreshortened.
  // The two axes above are also the axes used for reading pointer coordinates.
  const far=phone?321:900, near=phone?373:1064;
  const aft=phone?-165:-168, bow=phone?155:154;
  function place(x:number,y:number){
    return [o.x+ax*x+bx*y,o.y+ay*x+by*y] as const;
  }
  function dock(i:number, span:number, y:number){
    const cell=docks[phone&&i===0?2:i];
    const width=span*len, height=span*(i===0?(phone?.174:.102):phone?.18:.136)*normal;
    const [x0,y0]=place(0,y);
    const bob=Math.sin(time*1.6+i*.6)*1.5*k;
    const line=y0+height*.39+bob;
    add(cell,x0+3*k,line+height*.25,width,-height*.55,angle,.72,18,-shear);
    add(cell,x0+5*k,y0+height*.18,width,height*.98,angle,.47,1,shear);
    add(cell,x0,y0+bob,width,height,angle,1,0,shear);
    add(foam[0],x0,line,width*(i===0?1:-1),height*.29,angle,.8,15);
  }
  // Slacken the two lines between the posts. Nothing distorts the measured well.
  for(const side of [-1,1]){
    const [a,b]=place(side*far*(phone?.38:.43),aft+19*k);
    const [c,d]=place(side*near*.43,bow-13*k);
    add(lake,(a+c)/2,(b+d)/2,side*24*k,Math.hypot(d-b,c-a),
      Math.atan2(a-c,d-b),1,19);
  }
  dock(0,far,aft);
  dock(1,near,bow);
  for(let j=0;j<9;j++){
    const p=m[3+j*2], size=(j===4?15:10)*k;
    add(ornaments[7],p.x,p.y,size,size*.88);
  }
  function pole(at:Mark, rise:number, opacity:number){
    // Keep the brass foot centred on the support, including when it rises above a stack.
    const height=rise*429/361;
    add(ornaments[5],at.x,at.y-height*181/429,37*k,height,0,opacity);
  }
  if(Math.hypot(m[2].x-m[0].x,m[2].y-m[0].y)>3) pole(m[2],44*k,.49);
  if(playing){
    const flower=m[33], d=(54+29*flower.v)*k;
    add(ornaments[6],flower.x,flower.y,d,d*.9);
  }
  for(const j of [0,1,2,3].sort((a,b)=>m[38+a].y-m[38+b].y)){
    const p=m[22+j*2], folded=m[38+j], masked=!m[21+j*2].v;
    const cell=ornaments[masked?4:j];
    // Measured opaque diameters (alpha > 180) in source pixels, excluding the halo.
    const width=2*p.v*(masked?370/343:372/[361,362,361,360][j]), height=folded.v*2.22;
    const foot=m[21+j*2];
    if(!masked){
      add(cell,foot.x,foot.y+height*.34,width,-height*.69,angle,.73,18);
      add(foam[2],foot.x,foot.y+2*k,width*1.24,width*.24,angle,.63,15);
    }
    add(cell,p.x+5*k,folded.y-height*.02,width,height*.33,angle,.34,1,.45);
    add(cell,p.x,p.y-height*.056,width,height,angle,1,masked?12:0);
  }
  pole(m[0],m[0].y-tip.y,1);
  art.flush();
}
