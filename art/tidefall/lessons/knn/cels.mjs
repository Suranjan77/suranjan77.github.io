// node art/tidefall/lessons/knn/cels.mjs <proof-directory>
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
const art=fileURLToPath(new URL('.',import.meta.url))
const runtime=join(art,'../../../../public/tidefall/scenes/knn')
const proof=process.argv[2]
const clear=(width,height)=>sharp({create:{width,height,channels:4,background:'#00000000'}})
const pieces=[], marks={}
let x=16,y=16,next=0
async function add(name,input,foot,mast){
 const {width:w,height:h}=await sharp(input).metadata()
 if(x+w>1008){x=16;y=next}
 next=Math.max(next,y+h+16)
 marks[name]={rect:[x,y,w,h],foot,mast}
 pieces.push({input,left:x,top:y})
 x+=w+16
}
async function cut(n,[left,top,width,height],w,h,mask=()=>true,fade=1){
 const data=await sharp(join(art,n+'.png')).extract({left,top,width,height}).raw().toBuffer()
 let l=width,t=height,r=0,b=0
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const p=(j*width+i)*4
  const a=mask(i+left,j+top)?Math.min(255,Math.max(0,Math.round((data[p+3]-70)*1.6))):0
  data[p+3]=Math.round(a*fade)
  if(a>125){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)}
 }
 if(n==='boats'){
  // Push wine into violet and give the dates an amber sunlit side.
  for(let i=0;i<data.length;i+=4){
   const [red,green,blue]=[data[i],data[i+1],data[i+2]]
   if(left===0&&blue>green&&blue>red*.56){
    data[i]=Math.round(red*.89)
    data[i+2]=Math.min(255,Math.round(blue*1.12))
   }
   if(left>0&&red>green*1.5&&green>blue*1.3){
    data[i+1]=Math.min(255,Math.round(green*1.24))
   }
  }
 }
 return sharp(data,{raw:{width,height,channels:4}}).extract({left:l,top:t,width:r-l+1,height:b-t+1})
  .resize(w,h,{fit:'fill'}).png().toBuffer()
}
// Isolate the two hulls along the water separating the diagonal and round outlines.
const port=(x,y)=>x<(y<525?721:Math.max(500,721-(y-525)*.67))
const coracle=await cut('boats',[0,0,800,850],150,89,port)
const canoe=await cut('boats',[495,0,1041,1024],165,82,(x,y)=>!port(x,y))
for(const type of ['plum','date']){
 const plum=type==='plum',width=plum?150:165, fx=plum?75:79
 const xM=plum?131:161, yM=plum?105:105,rigH=yM
 const fy=plum?130:137, hullY=fy-(plum?55:48)
 for(const up of [false,true]){
  let sail=await cut('rigs',[up?0:900,plum?0:615,up?900:354,plum?615:639],up?101:15,rigH)
  let rigX=xM-(up?4:3)
  if(!plum){
   // Slight rake. Stow the bundled cloth inboard, keep the masthead fixed.
   const part=sharp(sail)
   if(!up)part.flop()
   sail=await part.affine([[1,-.112],[0,1]],{background:'#00000000'}).png().toBuffer()
   rigX=xM-(up?4:12)-12
  }
  const W=up?rigX+(await sharp(sail).metadata()).width:width
  const c=await clear(W,hullY+(plum?89:82)).composite([{input:plum?coracle:canoe,left:0,top:hullY},{input:sail,left:rigX,top:0}]).png().toBuffer()
  await add(type+(up?'-sail':''),c,[fx,fy],[xM,2])
 }
}
// Short loop, round blown-glass body. Only compress the handle.
const glass=await cut('gold',[0,0,410,1024],288,405)
const topLoop=await sharp(glass).extract({left:0,top:0,width:288,height:120}).resize(288,65,{fit:'fill'}).png().toBuffer()
const globe=await sharp(glass).extract({left:0,top:120,width:288,height:285}).resize(288,268,{fit:'fill'}).png().toBuffer()
const buoy=await clear(288,333).composite([{input:topLoop,left:0,top:0},{input:globe,left:0,top:65}]).png().toBuffer()
await add('float',await sharp(buoy).resize(96).png().toBuffer(),[48,97])
await add('blossom',await cut('gold',[410,0,1126,1024],190,111),[95,55])
for(const [i,[left,top,w,h,dx,dy]] of [[0,0,580,600,53,4],[580,0,674,600,60,15],[0,600,605,654,48,15],[605,600,649,654,47,15]].entries()){
 const bird=await cut('flight',[left,top,w,h],Math.round([539,665,513,539][i]*120/665),[64,53,59,53][i])
 const cel=await clear(120,80).composite([{input:bird,left:60-dx,top:dy}]).png().toBuffer()
 await add('gull-'+i,cel,[60,40])
}
for(const [i,[t,h,dy]] of [[65,335,0],[445,340,4],[830,380,4]].entries()){
 const school=await cut('shoal',[0,t,1254,h],150,[37,32,37][i],()=>true,.72)
 await add('fish-'+i,await clear(150,42).composite([{input:school,left:0,top:dy}]).png().toBuffer(),[75,21])
}
const atlas=await clear(1024,next).composite(pieces).png().toBuffer()
writeFileSync(join(art,'atlas.png'),atlas)
writeFileSync(join(runtime,'cels.json'),JSON.stringify(marks,null,2)+'\n')
console.log(await sharp(atlas).webp({lossless:true,effort:6}).toFile(join(runtime,'cels.webp')))
await sharp(atlas).flatten({background:'#00506b'}).png().toFile(join(proof,'sheet.png'))
