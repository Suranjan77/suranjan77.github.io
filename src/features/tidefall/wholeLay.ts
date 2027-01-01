import type {Line} from "./vastRoutes";
import type {Site} from "./vastLand";

// A place painted whole brings its own road, stream and doors. The surveyed roads and rivers
// keep their course everywhere else and are led to the openings in the painting here.
type Stop=readonly [number,number,number];
export const corner=[11120,15180] as const;
const [X,Y]=corner;
/** Every building of the town is a lesson: where its visitor stands, in pixels of the painting, and how high its name hangs. */
export const doors:Record<string,readonly [x:number,y:number,sign:number]>={
  // The library in the tree, the kiosk of pigeonholes, the book stall, the fruit stall, the mill, two houses on the hill.
  "counting-work":[1810,930,230],"hash-tables":[1900,1850,330],"search-trees":[270,1140,215],"arrays":[620,1070,215],
  "sorting":[3130,560,215],graphs:[406,376,215],"linked-lists":[206,714,200],
};

/** A smooth line through a few stops, with a point about every 18 px. */
export function through(stops:readonly Stop[],high=0,low=high):Line{
  const line:Line=[],at=(i:number)=>stops[Math.max(0,Math.min(stops.length-1,i))];
  for(let i=1;i<stops.length;i++){
    const [a,b,c,d]=[at(i-2),at(i-1),at(i),at(i+1)],n=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/18));
    for(let k=i===1?0:1;k<=n;k++){
      const t=k/n,bend=(j:0|1)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);
      line.push([X+bend(0),Y+bend(1),b[2]+(c[2]-b[2])*t]);
    }
  }
  if(high)line.forEach((p,i)=>p.push(high+(low-high)*i/(line.length-1)));
  return line;
}
const nearest=(line:Line,x:number,y:number)=>line.reduce((best,p,i)=>Math.hypot(p[0]-X-x,p[1]-Y-y)<Math.hypot(line[best][0]-X-x,line[best][1]-Y-y)?i:best,0);
const stop=(p:number[]):Stop=>[p[0]-X,p[1]-Y,p[2]];

export function lay(sites:Site[],roads:Line[],rivers:Line[]){
  for(const s of sites){const d=doors[s.slug];if(d){s.x=X+d[0];s.y=Y+d[1];s.sign=d[2];}}
  const passes=(line:Line)=>line.some(([x,y])=>x>X&&x<X+3600&&y>Y&&y<Y+2250);
  const newRoads=roads.flatMap(line=>{
    if(!passes(line))return [line];
    const a=nearest(line,-170,-390),b=nearest(line,2808,2384);
    return [
      // In from the north, past the market, and through the lower gate.
      [...line.slice(0,a),...through([stop(line[a]),[-165,-130,27],[-205,300,28],[-175,720,27],[-215,1120,29],[-195,1650,28],[-90,2120,28],[90,2360,30],[200,2350,46],[262,2235,120],[330,2080,165]])],
      through([[-215,1120,28],[-110,1150,28],[30,1152,27],[150,1166,26]]),
      // Out by the yard's southern side.
      [...through([[2230,2070,250],[2275,2190,132],[2390,2335,50],[2590,2395,28],stop(line[b])]),...line.slice(b+1)],
    ];
  });
  // The two springs over the tree rise in the wood to the north, so that their water runs downhill to the fall.
  const newRivers=rivers.flatMap(line=>{
    if(!passes(line))return [line];
    const [x,y]=line[0],high=line[0][3],near=(u:number,v:number)=>Math.hypot(x-X-u,y-Y-v)<60;
    if(near(-497,-27)){
      const b=nearest(line,2188,2713);
      return [[...through([stop(line[0]),[-400,130,12],[-440,600,24],[-480,1200,27],[-440,1800,30],[-250,2390,32],[200,2690,34],[900,2770,35],[1650,2735,35],stop(line[b])],high,line[b][3]),...line.slice(b+1)]];
    }
    if(near(-104,-804)){
      const a=nearest(line,-2,-374);
      return [[...line.slice(0,a),...through([stop(line[a]),[-10,-230,19],[-170,-40,20],[-400,130,21]],line[a][3],line[a][3]-.6)]];
    }
    if(near(1438,-179))return [through([[1985,-1240,5],[2110,-1060,9],[2060,-880,12],[2240,-710,14],[2480,-620,16],[2560,-450,18],[2790,-330,20],[2915,-130,23],[2948,30,30],[2950,170,34]],high,high-3)];
    const b=nearest(line,3283,2523),fall=line[b][3];
    return [
      through([[3720,-1120,5],[3560,-960,8],[3590,-790,11],[3390,-640,13],[3210,-560,15],[3160,-390,18],[3010,-260,20],[2960,-110,22],[2950,30,30],[2950,170,34]],high,high-3),
      [...through([[2910,2070,300],[2915,2210,250],[2965,2330,120],[3090,2450,46],stop(line[b])],fall+.6,fall),...line.slice(b+1)],
    ];
  });
  return {roads:newRoads,rivers:newRivers};
}
