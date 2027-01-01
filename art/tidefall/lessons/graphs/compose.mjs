// Run from the root with node art/tidefall/lessons/graphs/compose.mjs
import sharp from "sharp"
import {fileURLToPath} from "node:url"
const home=fileURLToPath(new URL(".",import.meta.url))
const out=home+"../../../../public/tidefall/scenes/graphs/"
const width=2880,height=1620, raw={width,height,channels:3}
const canvas=Buffer.alloc(width*height*3)
const clamp=t=>Math.min(1,Math.max(0,t))
async function lay(name,left,top,fade) {
 const {data,info}=await sharp(home+name+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(let y=0;y<info.height && y+top<height;y++) for(let x=0;x<info.width && x+left<width;x++){
   const i=3*((y+top)*width+x+left),j=3*(y*info.width+x),a=clamp(fade(x,y))
   for(let c=0;c<3;c++)canvas[i+c]=Math.round(canvas[i+c]*(1-a)+data[j+c]*a)
 }
}
await lay("town",948,120,()=>1)
await lay("west",0,172,x=>(1010-x)/32)
await lay("east",1794,172,x=>(x-72)/32)
const bands=[]
for(const left of [0,1432]){
 const top=left?543:0
 const strip=await sharp(canvas,{raw}).extract({left,top:172,width:1448,height:371}).png().toBuffer()
 bands.push({input:strip,left:0,top:top+172})
}
await sharp({create:{width:1448,height:1086,channels:3,background:'#ed04b5'}}).composite(bands).png().toFile(home+'crest-guide.png')
if(process.argv.includes('--guide'))process.exit()
const crest=await sharp(home+'crest.png').removeAlpha().raw().toBuffer()
for(let y=0;y<206;y++)for(let x=0;x<width;x++){
 const i=(y*width+x)*3
 const j=(y*1448+x)*3
 const mix=clamp((x-1432)/16), a=clamp((206-y)/33)
 for(let c=0;c<3;c++){
   const b=crest[j+c]*(1-mix)+crest[j+c+3*(543*1448-1432)]*mix
   canvas[i+c]=Math.round(canvas[i+c]*(1-a)+a*b)
 }
}
import {clearBay} from "./lift.mjs"
await clearBay(canvas)
const plate=sharp(canvas,{raw})
await plate.clone().png().toFile(home+'plate.png')
for(const quality of [88,84,80,76,72,68,64]){
 const {size}=await plate.clone().webp({quality,effort:5,smartSubsample:true}).toFile(out+'plate.webp')
 console.log(quality,size)
 if(size<1500000)break
}
