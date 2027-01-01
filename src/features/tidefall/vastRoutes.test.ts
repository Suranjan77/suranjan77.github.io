import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import sharp from "sharp";
import {expect,test} from "vitest";
import {buildings,chunks,clearFoot,grow,span,threshold} from "./vastChunks";
import {terrain,W,H} from "./vastLand";

const path="public/tidefall/vast/";
const bytes=await sharp(path+"land.png").ensureAlpha().raw().toBuffer();
const unpack=(name:string)=>gunzipSync(readFileSync(path+name+".gz"));
unpack("flow").forEach((n,i)=>bytes[4*i+3]=n);
const land=terrain(bytes,JSON.parse(readFileSync(path+"places.json","utf8")),
  JSON.parse(unpack("roads").toString()),JSON.parse(unpack("rivers").toString()));
const cache=chunks(land);
const chart=land.chart!;

test("all road centres and door paths stay open at walking resolution",()=>{
  const errors=[];
  for(const line of [...chart.roads,...chart.paths]){
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],[u,v]=line[i];
      for(let j=0;j<=4;j++){
        const a=x+(u-x)*j/4,b=y+(v-y)*j/4;
        cache.update(a,b,600,360);
        // The surveyed landing occupies the final road tile.
        if(Math.hypot(a-30049,b-19722)<80)continue;
        if(land.ground(a,b)<11||cache.solid(a,b,12))errors.push([a,b]);
      }
    }
  }
  expect(errors.slice(0,6)).toEqual([]);
  for(const p of cache.sites){
    const site=land.sites[p.site];
    if(site.slug==="self-attention"){expect(land.ground(p.x,p.y)).toBe(12);continue;}
    const line=chart.paths.find(([a])=>a[0]===site.x&&a[1]===site.y)!;
    const end=threshold(p);
    expect(line.at(-1)!.slice(0,2)).toEqual([end.x,end.y]);
  }
},20000);

test("the full curved network clears every solid footprint on both sides of chunk seams",()=>{
  const bins=new Map<number,typeof cache.sites>(),errors=[];
  let falls=0,elder=0;
  for(let j=0;j<H/span;j++)for(let i=0;i<W/span;i++){
    const chunk=grow(land,cache.sites,i,j);
    for(const p of chunk.props){
      if(!p.r)continue;
      if(p.fall)falls++;
      if(p.cell[0]==="vast/elder")elder++;
      if(p.site<0&&buildings.has(String(p.cell)))errors.push(p);
      const a=Math.floor(p.x/300),b=Math.floor(p.y/300);
      for(let k=a-1;k<=a+1;k++)for(let l=b-1;l<=b+1;l++)
        for(const q of bins.get(k+l*200)??[])
          if(Math.hypot(p.x-q.x,(p.y-q.y)*1.55)<p.r+q.r)errors.push([p,q]);
      if(!bins.has(a+b*200))bins.set(a+b*200,[]);
      bins.get(a+b*200)!.push(p);
      if(land.sites[p.site]?.slug!=="self-attention"&&!clearFoot(land,p.x,p.y,p.r))errors.push(p);
    }
  }
  expect(errors.slice(0,3)).toEqual([]);
  expect(elder).toBe(1);
  expect(falls).toBeGreaterThan(0);
},20000);

test("the collision field carries each flowing stroke downstream, including under the decks",()=>{
  const missing=[];
  for(const line of chart.rivers)for(let i=1;i<line.length;i++){
    const [x,y]=line[i-1],[u,v]=line[i];
    for(let j=0;j<=4;j++){
      const a=x+(u-x)*j/4,b=y+(v-y)*j/4;
      const g=land.passage(a,b,true);
      if(g!==4&&g!==5&&g!==12)missing.push([a,b,g]);
    }
  }
  expect(missing.slice(0,4)).toEqual([]);
});
