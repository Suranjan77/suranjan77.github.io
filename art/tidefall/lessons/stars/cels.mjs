import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {light,instrument} from './instruments.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const out='../../../../public/tidefall/scenes/stars'
const sheet=[],index={}
let X=16
async function add(name,input,foot,loop,pos){
 const {width:w,height:h}=await sharp(input).metadata()
 const [left,top]=pos||[X,892]
 if(!pos)X+=w+16
 index[name]={rect:[left,top,w,h],foot:foot||[w/2,h/2],...(loop?{loop}:{})}
 sheet.push({input,left,top})
}
await add('ringA',await instrument(860),null,null,[16,16])
await add('ringB',await instrument(860,true),null,null,[892,16])
await add('shaft',await light(64,600),null,null,[1768,16])
const raw=(width,height)=>({raw:{width,height,channels:4}})
async function isolate(file,[left,top,width,height],w,h,foot,loop){
 const data=await sharp(file+'.png').ensureAlpha().extract({left,top,width,height}).raw().toBuffer()
 let x0=width,x1=0,y0=height,y1=0
 for(let i=0;i<width*height;i++){
   const a=data[4*i+3]
   data[4*i+3]=a<22?0:a>238?255:a
   if(a<94)continue
   const x=i%width,y=Math.floor(i/width)
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 const cw=x1-x0+1,ch=y1-y0+1
 w=w||Math.round(h*cw/ch);h=h||Math.round(w*ch/cw)
 const point=p=>p&&[Math.round((p[0]-left-x0)*w/cw),Math.round((p[1]-top-y0)*h/ch)]
 const image=await sharp(data,raw(width,height)).extract({left:x0,top:y0,width:cw,height:ch}).resize(w,h,{fit:'fill'}).sharpen({sigma:.54,m1:.6,m2:1.5}).png().toBuffer()
 return [image,point(foot),point(loop)]
}
for(let [name,...args] of [
 ['cat',[205,0,305,350],0,120,[367,247],[388,23]],
 ['kitten',[570,0,356,340],0,92,[755,266],[760,60]],
 ['dog',[967,0,362,345],0,120,[1121,254],[1133,29]],
 ['car',[163,354,545,322],130,0,[497,475],[443,385]],
 ['lorry',[750,345,640,338],150,0,[1028,465],[1030,375]],
 ['knob',[780,705,355,315],92,92]
])await add(name,...await isolate('lanterns',...args))
await add('blank',...await isolate('wisp',[0,0,1024,1536],0,90,[512,973],[512,201]))
// The same feathers and perch throughout the blink. Replace only the eye patches.
const bird=await sharp('nightwatch.png').ensureAlpha().raw().toBuffer()
for(let i=0;i<3;i++){
 const ow=392,oh=486,frame=Buffer.alloc(ow*oh*4)
 for(let y=0;y<oh;y++)for(let x=0;x<ow;x++){
  const A=4*((y+17)*1774+x+137),B=A+4*[0,548,1109][i],p=(y*ow+x)*4
  const m=Math.min(1,Math.max(0,(1-Math.hypot((Math.abs(x-196)-68)/63,(y-151)/50))*6))
  for(let c=0;c<4;c++)frame[p+c]=Math.round(bird[A+c]*(1-m)+bird[B+c]*m)
  if(frame[p+3]<45)frame[p+3]=0
 }
 await add('owl'+i,await sharp(frame,raw(ow,oh)).resize(89,110,{fit:'fill'}).png().toBuffer(),[44.5,103])
}
for(let [i,box,foot] of [
 [0,[0,514,352,360],[155,747]],
 [1,[381,526,394,349],[537,747]],
 [2,[794,526,503,360],[960,747]],
 [3,[1310,533,458,354],[1490,711]]
]){
 const [buf,[x,y]]=await isolate('nightwatch',box,i===0?0:40,i===0?40:0,foot)
 await add('moth'+i,buf,[x,y])
}
await add('sight',await instrument(150))
for(let [name,d] of [['bead',22],['bead-big',34]])await add(name,await light(d,d))
const canvas=sharp({create:{width:1848,height:1058,channels:4,background:'#0000'}}).composite(sheet)
console.log(await canvas.webp({lossless:true,effort:5}).toFile(out+'/cels.webp'))
await writeFile(out+'/cels.json',JSON.stringify(index,null,2)+'\n')
console.log(index)
const proof=sharp(out+'/cels.webp').flatten({background:'#04082a'})
await proof.clone().extract({left:0,top:880,width:X,height:178}).png().toFile(process.argv[2]+'/cast.png')
await proof.clone().resize(922).png().toFile(process.argv[2]+'/check.png')
