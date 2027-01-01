import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {readFile,stat} from "node:fs/promises";
import assert from "node:assert/strict";
import sharp from "sharp";

const folder=fileURLToPath(new URL("../../../public/tidefall/whole/",import.meta.url));
const proof=process.argv[2],ori=process.argv[3];
const tile=i=>join(folder,"greattree-"+i+".webp");
const bytes=(await Promise.all([0,1,2,3,4,5].map(i=>stat(tile(i))))).reduce((n,m)=>n+m.size,0);
assert(bytes<2600000);
const canvas=(width,height)=>sharp({create:{width,height,channels:3,background:"#151517"}});
const layers=[];
for(let k=0;k<6;k++){
 const input=tile(k),{width,height}=await sharp(input).metadata();
 assert.deepEqual([width,height],[1200,1125]);
 layers.push({input,left:k%3*1200,top:Math.floor(k/3)*1125})
}
await canvas(3600,2250).composite(layers).png().toFile(join(proof,"runtime.png"));
const runtime=()=>sharp(join(proof,"runtime.png"));
const original=()=>sharp(join(proof,"plate.png"));
const rect=(left,top,width=1920,height=1080)=>({left,top,width,height});
for(const [id,x,y] of [["door",1400,420],["market",0,608],["mill",2670,90],["catalogue",1510,1330]]){
 await original().extract(rect(x,y,840,610)).png().toFile(join(proof,"crop-"+id+".png"));
 await runtime().extract(rect(x,y,840,610)).png().toFile(join(proof,"webp-"+id+".png"));
}
// The camera clamps to the south-west corner at the start point.
// Give the owner a pulled-back view as well as native scale at both ends.
await runtime().extract(rect(0,1170)).png().toFile(join(proof,"start-1x.png"));
await runtime().extract(rect(850,136)).png().toFile(join(proof,"door-1x.png"));
await runtime().extract(rect(0,225,3600,2025)).resize(1920,1080).png().toFile(join(proof,"view.png"));
const today=join(proof,"today.png");
for(const [name,source] of [["orison",ori],["today",today]]){
 const m=await sharp(source).metadata();
 await canvas(1920+m.width,1080).composite([{input:join(proof,"view.png"),left:0,top:0},{input:source,left:1920,top:Math.floor((1080-m.height)/2)}]).png().toFile(join(proof,"view-vs-"+name+".png"))
}
for(const name of ["view","start-1x","door-1x"]){
 const images=await Promise.all([ori,join(proof,name+".png"),today].map(async(input,i)=>({input:await sharp(input).resize(1000,563,{fit:"cover"}).png().toBuffer(),left:i*1010,top:0})));
 await canvas(3020,563).composite(images).png().toFile(join(proof,name==="view"?"comparison.png":name+"-comparison.png"))
}
const W=1800,H=1125;
async function map(name,n){
 const {data,info}=await sharp(join(folder,name+".png")).toColourspace(n===1?"b-w":"srgb").raw().toBuffer({resolveWithObject:true});
 assert.deepEqual([info.width,info.height,info.channels],[W,H,n]);
 return data
}
const [walk,depth,water,sun]=await Promise.all([map("walk",1),map("foot",3),map("water",3),map("shade",1)]);
const index=(x,y)=>y*W+x;
const foot=i=>depth[3*i]*256+depth[3*i+1];
let max=0;
for(let i=0;i<W*H;i++){
 assert(walk[i]===0||walk[i]===255);
 assert(foot(i)<=2250);
 assert(water[i*3+2]===0||(!walk[i]&&water[i*3+2]===255&&!foot(i)));
 max=Math.max(max,foot(i))
}
const marks=JSON.parse(await readFile(join(folder,"marks.json")));
assert.equal(marks.work.length,12);
const pos=({x,y})=>index(x/2,y/2);
const seen=Buffer.alloc(W*H),stack=[pos(marks.start)];
while(stack.length){
 const i=stack.pop();
 if(!walk[i]||seen[i])continue;
 seen[i]=1;
 if(i%W>0)stack.push(i-1);
 if(i%W<W-1)stack.push(i+1);
 stack.push(i-W,i+W)
}
for(const p of [marks.door,...marks.work]){
 assert(seen[pos(p)]&&foot(pos(p))===0,JSON.stringify(p));
}
for(const [x,y] of [[551,336],[1510,400],[647,766],[1250,763],[1220,315],[876,500],[1603,283],[1300,263]])assert(seen[index(x,y)],[x,y].join(","));
assert.equal(foot(index(900,64)),896);
assert.equal(foot(index(890,382)),0);
assert.equal(foot(index(1495,478)),0);
assert(foot(index(1495,442))>0);
assert(sun[index(1091,618)]<sun[index(607,709)]);
for(const x of [1275,1340,1401,1472,1544,1607,1675])assert(walk[index(x,983)]);
console.log({bytes,max,reachableWork:marks.work.length,shade:sun[index(1091,618)],sun:sun[index(607,709)]});
