// From repo root: node art/tidefall/lessons/knn/lagoon.mjs <proof-directory>
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const art=fileURLToPath(new URL('.',import.meta.url))
const runtime=join(art,'../../../../public/tidefall/scenes/knn')
const proof=process.argv[2]
const w=2880,h=1620,raw={width:w,height:h,channels:3}
const dst=Buffer.alloc(w*h*3)
const smooth=(v)=> (v=Math.max(0,Math.min(1,v)), v*v*(3-2*v))
async function paint(name,x0,y0,weight){
 const {data,info}=await sharp(join(art,name+'.png')).removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(let y=Math.max(y0,0);y<Math.min(y0+info.height,h);y++)for(let x=Math.max(x0,0);x<Math.min(x0+info.width,w);x++){
  const dy=name==='south'?Math.round(70*smooth((x-1470)/595)):0
  if(y-y0<dy)continue
  const a=weight(x,y-dy),i=(y*w+x)*3,j=((y-y0-dy)*info.width+x-x0)*3
  for(let k=0;k<3;k++)dst[i+k]=Math.round(dst[i+k]*(1-a)+data[j+k]*a)
 }
}
await paint('north',604,0,()=>1)
await paint('south',604,785,(x,y)=>smooth((y-790)/80))
async function shore(name,x0,y0,west){
 const {data,info}=await sharp(join(art,name+'.png')).raw().toBuffer({resolveWithObject:true})
 // Trace a low-difference path through the coral and water, away from the pier ends.
 const L=west?610:2120,R=west?853:2271
 const step=new Int8Array(w*h)
 let prev=new Float64Array(w)
 for(let y=0;y<h;y++){
  const next=new Float64Array(w).fill(Infinity)
  for(let x=L;x<=R;x++){
   const i=(y*w+x)*3,j=((y-y0)*info.width+x-x0)*3
   let cost=0
   for(let k=0;k<3;k++)cost+=Math.abs(dst[i+k]-data[j+k])
   let best=x
   for(let m=Math.max(L,x-2);m<=Math.min(R,x+2);m++)if(prev[m]+2*Math.abs(m-x)<prev[best]+2*Math.abs(best-x))best=m
   const focus=west?(y<290?659:758):(y<290?2198:2190)
   next[x]=cost+prev[best]+2*Math.abs(best-x)+0.003*(x-focus)**2
   step[y*w+x]=best-x
  }
  prev=next
 }
 let path=L
 for(let m=L+1;m<=R;m++)if(prev[m]<prev[path])path=m
 for(let y=h-1;y>=0;y--){
  const fade=4+smooth((y-220)/200)*smooth((1280-y)/200)*74
  for(let x=west?0:2110;x<(west?900:w);x++){
   const a=smooth(.5+(west?path-x:x-path)/fade)
   if(!a)continue
   const i=(y*w+x)*3,j=((y-y0)*info.width+x-x0)*3
   for(let k=0;k<3;k++)dst[i+k]=Math.round(dst[i+k]*(1-a)+data[j+k]*a)
  }
  path=Math.min(R,Math.max(L,path+step[y*w+path]))
 }
}
await shore('west',-26,-26,true)
await shore('east',1981,-12,false)
// A channel of cooler blue under the surface, with brighter green shoals off the jetties.
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(y*w+x)*3, r=dst[i],g=dst[i+1],b=dst[i+2]
 const wet=smooth((g-r-15)/35)*smooth((b-r-25)/32)*smooth((165-g)/75)
 const deep=Math.exp(-(((x-1550+(y-580)*0.65+70*Math.sin(y/110))/450)**2))
 const shoal=Math.exp(-(((x-860)/380)**2+((y-640)/470)**2))+Math.exp(-(((x-1980)/330)**2+((y-930)/340)**2))
 const amount=wet*(0.6+g/180)
 dst[i+1]=Math.min(255,Math.round(g+amount*(7+shoal*20-7*deep)))
 dst[i+2]=Math.min(255,Math.round(b+amount*(9+shoal*5+20*deep)))
}
const plate=sharp(dst,{raw})
await plate.clone().png().toFile(join(art,'lagoon.png'))
for(let quality=89;quality>=75;quality-=2){
 const bytes=await plate.clone().webp({quality,effort:5,smartSubsample:true}).toBuffer()
 console.log(quality,bytes.length)
 if(bytes.length<1500000){
  const {writeFileSync}=await import('node:fs')
  writeFileSync(join(runtime,'plate.webp'),bytes)
  break
 }
}
await plate.clone().resize(1440).jpeg({quality:95}).toFile(join(proof,'basin.jpg'))
for (let [name,left,top] of [['sw',480,1190],['se',1950,1190],['nw',480,0],['ne',1950,0]]){
 await plate.clone().extract({left,top,width:460,height:430}).png().toFile(join(proof,name+'.png'))
}
