import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import './centre.mjs'
const scratch=process.argv[2]
const out='../../../../public/tidefall/scenes/stars'
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const W=2880,H=1620
const base=await sharp("centre.png").removeAlpha().raw().toBuffer()
const dst=Buffer.alloc(W*H*3)
for(let y=0;y<H;y++)base.copy(dst,(y*W+604)*3,y*1672*3,(y+1)*1672*3)
for(let [file,w,h] of [['west',902,1620],['east',855,1647]]){
 const side=file=='east'?1:0
 const src=await sharp(file+'.png').resize(w,h,{fit:'fill'}).removeAlpha().raw().toBuffer()
 if(!side){
  const fixed=await sharp('joinery.png').resize(w,h,{fit:'fill'}).removeAlpha().raw().toBuffer()
  for(let y=0;y<480;y++)for(let x=420;x<700;x++){
   const alpha=smooth((x-426)/29)*smooth((700-x)/61)*smooth((480-y)/51)
   for(let i=(x+y*w)*3,c=i;c<i+3;c++)src[c]=Math.round(mix(src[c],fixed[c],alpha))
  }
 }
 const at=(x,y)=>3*(y*W+(side?W-1-x:x)),orig=(x,y)=>3*(y*w+(side?w-1-x:x))
 // Minimum colour-error path through the common floor, stars and open air.
 const lo=620,hi=side?774:789
 let trace=new Int16Array(w*H),prev=new Float64Array(w).fill(Infinity)
 for(let y=0;y<H;y++){
  let next=new Float64Array(w).fill(Infinity)
  for(let x=lo;x<hi;x++){
   const a=at(x,y),b=orig(x,y)
   let cost=0
   for(let c=0;c<3;c++)cost+=Math.abs(dst[a+c]-src[b+c])
   let best=y?Infinity:0,sel=x
   for(let j=x-2;j<=x+2;j++)if(prev[j]+Math.abs(x-j)*1.3<best){best=prev[j]+Math.abs(x-j)*1.3;sel=j}
   const aim=y<400?706:y<1250?720:685
   next[x]=best+cost+Math.abs(aim-x)*.16
   trace[y*w+x]=sel
  }
  prev=next
 }
 let cut=prev.indexOf(Math.min(...prev))
 for(let y=H-1;y>=0;y--){
  const fw=y<420?72:y<1210?38:5
  for(let x=0;x<hi+fw;x++){
   let t=smooth(.5+(cut-x)/(fw*2))
   const a=at(x,y),b=orig(x,y)
   if(x<604)t=1
   for(let c=0;c<3;c++)dst[a+c]=Math.round(mix(dst[a+c],src[b+c],t))
  }
  cut=trace[y*w+cut]
 }
}
// Keep the fall of starlight subtle behind the suspended glass.
const dust=await sharp('deep.png').removeAlpha().raw().toBuffer()
for(let y=0;y<941;y++)for(let x=0;x<1672;x++){
 const t=smooth(Math.min(x,1671-x)/157)*smooth(Math.min(y,940-y)/146)
 const k=(y*1672+x)*3,p=((y+223)*W+x+604)*3
 for(let c=0;c<3;c++)dst[p+c]=Math.min(255,Math.round(dst[p+c]+t*Math.max(0,dust[k+c]-[1,2,18][c])*1.22))
}
const raw={width:W,height:H,channels:3}
await sharp(dst,{raw}).png().toFile('plate.png')
console.log(await sharp(dst,{raw}).webp({quality:88,effort:5,smartSubsample:true}).toFile(out+'/plate.webp'))
const pic=sharp(out+'/plate.webp')
await pic.clone().resize(1440).png().toFile(scratch+'/hall.png')
for(let [n,left,top,width,height] of [['westfloor',505,1100,475,520],['eastfloor',1890,1100,540,520],['upper',325,0,550,530],['comet',1630,0,890,540]])await pic.clone().extract({left,top,width,height}).png().toFile(scratch+'/'+n+'.png')
