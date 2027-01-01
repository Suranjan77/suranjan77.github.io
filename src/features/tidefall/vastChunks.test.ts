import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import sharp from "sharp";
import {expect,test} from "vitest";
import {entries} from "@/content/library";
import {buildings,chunks,clearFoot,grow,landmarks,span} from "./vastChunks";
import {terrain,W,H,water} from "./vastLand";

const path="public/tidefall/vast/";
const bytes=await sharp(path+"land.png").ensureAlpha().raw().toBuffer();
gunzipSync(readFileSync(path+"flow.gz")).forEach((n,i)=>bytes[4*i+3]=n);
const land=terrain(bytes,JSON.parse(readFileSync(path+"places.json","utf8")));
const marks=landmarks(land);

test("every solid root clears both banks and roads, including at chunk boundaries",()=>{
  const ids=new Set<number>();
  let trees=0,falls=0,bridges=0,empty=0;
  const bins=new Map<number,typeof marks>();
  const errors=[];
  for(let j=0;j<H/span;j++)for(let i=0;i<W/span;i++){
    const chunk=grow(land,marks,i,j);
    for(const p of chunk.props){
      if(p.site>=0)ids.add(p.site);
      if(p.tree)trees++;
      if(p.fall)falls++;
      if(p.site<0&&buildings.has(String(p.cell)))empty++;
      const col=Math.floor(p.x/250),row=Math.floor(p.y/250);
      for(let a=col-1;a<=col+1;a++)for(let b=row-1;b<=row+1;b++){
        for(const q of bins.get(a+b*300)??[]){
          if(Math.hypot(p.x-q.x,(p.y-q.y)*1.55)<p.r+q.r)errors.push([p,q]);
        }
      }
      const id=col+row*300;
      if(!bins.has(id))bins.set(id,[]);
      bins.get(id)!.push(p);
      if(land.sites[p.site]?.slug==='self-attention'){expect(land.ground(p.x,p.y)).toBe(12);continue;}
      if(!clearFoot(land,p.x,p.y,p.r)||Math.floor(p.x/span)!==i||Math.floor(p.y/span)!==j)errors.push(p);
    }
    bridges+=chunk.decks.length;
    for(const s of chunk.streams)if(s.drop<0)throw Error("Uphill particle");
  }
  expect(errors.slice(0,3)).toEqual([]);
  expect(trees).toBeGreaterThan(4000);
  expect(falls).toBeGreaterThan(0);
  expect(bridges).toBeGreaterThan(0);
  // A building without a lesson behind it would be a locked door.
  expect(empty).toBe(0);
  expect(ids.size).toBe(61);
});

test("from the real spawn, walk to every entrance with the prop collision radii enabled",()=>{
  const cache=chunks(land);
  expect(land.sites.map(s=>s.slug)).toEqual(entries.map(e=>e.slug));
  const start=498+330*800,seen=new Set([start]);
  const closed=new Set<number>();
  for(const n of seen){
    const x=n%800*60+30,y=Math.floor(n/800)*60+30;
    cache.update(x,y,840,600);
    for(const dx of [-60,0,60])for(const dy of [-60,0,60]){
      const k=n+dx/60+dy/60*800;
      if(seen.has(k)||closed.has(k))continue;
      if(land.ground(x+dx,y+dy)<11){closed.add(k);continue;}
      let free=true;
      for(let j=1;j<=6;j++){
        const u=x+dx*j/6,v=y+dy*j/6;
        if(cache.solid(u,v,12)||water(land.passage(u,v))){free=false;break;}
      }
      if(free)seen.add(k);
    }
  }
  const reachable=Array.from(seen,n=>[n%800*60+30,Math.floor(n/800)*60+30]);
  const missing=land.sites.filter(p=>!reachable.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<225));
  expect(missing.map(p=>p.slug)).toEqual([]);
},20000);

test("crossing and returning preserves roots and channels, distant chunks are dropped",()=>{
  const cache=chunks(land);
  const update=(x:number)=>cache.update(x,11700,1920,1080);
  update(9000);
  const first=Array.from(cache.active);
  update(9900);
  for(const [key,c] of first)if(cache.active.has(key))expect(cache.active.get(key)).toBe(c);
  for(let x=10800;x<46000;x+=900){
    update(x);expect(cache.active.size).toBeLessThanOrEqual(24);
  }
  for(const [key] of first)expect(cache.active.has(key)).toBe(false);
  update(9000);
  expect(Array.from(cache.active)).toEqual(first);
});
