import sharp from 'sharp'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readFile,stat,writeFile} from 'node:fs/promises'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../../../../public/tidefall/scenes/stars/',s=process.argv[2]+'/'
const cels=JSON.parse(await readFile(dir+'cels.json','utf8'))
const atlas=sharp(dir+'cels.webp'),plate=sharp(dir+'plate.webp')
const {width:W,height:H}=await plate.metadata()
assert(W===2880&&H===1620)
assert((await stat(dir+'plate.webp')).size<1500000&&(await stat(dir+'cels.webp')).size<700000)
const meta=await atlas.metadata()
const alpha=await atlas.clone().extractChannel(3).raw().toBuffer()
assert.equal(Object.keys(cels).length,20)
for(let [key,{rect:[x,y,w,h],foot:[u,v]}] of Object.entries(cels)){
 assert(u>=0&&v>=0&&u<w&&v<h)
 for(let [k,{rect:[l,t,a,b]}] of Object.entries(cels))if(k!==key)assert(x+w+12<=l||y+h+12<=t||l+a+12<=x||t+b+12<=y)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let p=(y+j)*meta.width+x+i
  if(key.startsWith('ring'))assert.equal(alpha[p]>=128,Math.abs(Math.hypot(i+.5-430,j+.5-430)-421)<9)
  alpha[p]=0
 }
}
assert(!alpha.some(a=>a!==0))
const tc=(x,y)=>[440+x*2,310+y*2]
const layers=[],strings=[],glass=[],illumination=[]
async function place(key,x,y,k=1,m=k) {
 const {rect:[l,t,w,h],foot:[u,v],loop}=cels[key]
 const [px,py]=tc(x,y),width=Math.round(w*k),height=Math.round(h*m)
 const left=Math.round(px-u*width/w),top=Math.round(py-v*height/h)
 const input=await atlas.clone().extract({left:l,top:t,width:w,height:h}).resize(width,height,{fit:'fill'}).png().toBuffer()
 if(loop){
  let X=left+loop[0]*width/w,Y=top+loop[1]*height/h
  strings.push('<path d="M'+X+' 190V'+Y+'" stroke="#f9da91" stroke-width="1.35" opacity=".73"/>')
  // In the proof only, lay a little diffuse light into the air around the flame.
  const glow=await sharp(input).extend({top:90,bottom:90,left:90,right:90,background:'#0000'}).flatten({background:'#000'}).blur(29).linear(.52,0).png().toBuffer()
  illumination.push({input:glow,left:left-90,top:top-90,blend:'screen'})
 }
 ;(loop?glass:layers).push({input,left,top})
}
await place('ringB',500,232,.45,1)
await place('ringA',500,232)
await place('knob',300,440)
await place('owl0',960.5,395)
await place('blank',500,372)
await place('car',530,232,.82)
await place('dog',320,300)
await place('lorry',660,310)
await place('kitten',560,120)
await place('cat',477,232)
const threads=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2880" height="1620">'+strings.join('')+'</svg>')
const pic=await plate.composite([{input:threads},...layers,...illumination,...glass]).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toBuffer()
await writeFile(s+'mock.jpg',pic)
for(let [n,left,top,width,height] of [['crop',850,289,1180,981],['roost',2150,680,700,630],['phone',855,0,1170,1620]]){
 let c=sharp(pic).extract({left,top,width,height})
 if(n==='phone')c=c.resize(390)
 await c.jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(s+n+'.jpg')
}
for(let w of [480,1440])await sharp(pic).resize(w).png().toFile(s+w+'.png')
