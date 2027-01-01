// Run from the repository root with the original PNGs alongside this file.
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const out = '../../../../public/tidefall/scenes/search-trees/'
const raw = {width:2880, height:1620, channels:3}
const plate = Buffer.alloc(raw.width*raw.height*3)
const panels = await Promise.all(['west','centre','east'].map(n=>sharp(n+'.png').removeAlpha().raw().toBuffer()))
const smooth = a => {const t=Math.max(0,Math.min(1,a)); return t*t*(3-2*t)}
// Match the floor lines. Continue the grain across the last board below the sill.
for(let y=0;y<1620;y++) for(let x=0;x<2880;x++){
  const u=Math.min(x,2879-x), east=x>=1440
  const j=east?2:0, v=y-[0,6,5][j]
  const row=t=>t<0?-t:t<1586?t:t-58
  // Join at the arch crown. Borrow a strip of shadowed masonry for each spandrel.
  const shift=u<1160?63:u<1192?31:0
  const local=u-944+(y<1448?shift:0)
  const a=3*(row(v)*992+(east?991-u:u)), b=3*(row(y-6)*992+(east?991-local:local))
  const w=smooth((u-960)/31)
  for(let c=0;c<3;c++) plate[3*(y*2880+x)+c]=Math.round((1-w)*panels[j][a+c]+w*(panels[1][b+c]||0))
}
// Replace only the perches, feathering into the original window and masonry.
const sills=await sharp('sills.png').resize(1248,640,{fit:'fill'}).removeAlpha().raw().toBuffer()
for(const [dx,dy,left,top,width,height] of [[0,425,103,212,303,230],[1632,735,690,170,232,207]]) {
  for(let y=top;y<top+height;y++) for(let x=left;x<left+width;x++) {
    const weight=smooth(Math.min(x-left,left+width-x,y-top,top+height-y)/12)
    const i=3*((y+dy)*2880+x+dx)
    for(let c=0;c<3;c++) plate[i+c]=Math.round((1-weight)*plate[i+c]+weight*sills[3*(y*1248+x)+c])
  }
}
await sharp(plate,{raw}).png().toFile('plate.png')
console.log(await sharp(plate,{raw}).webp({quality:86,smartSubsample:true,effort:5}).toFile(out+'plate.webp'))

const pieces=[], cels={}
let x=14, y=14, row=0
async function cut(name, source, bounds, width, anchor, points={},height) {
  const [left,top,w,h]=bounds
  const src=sharp(typeof source==='string'?source+'.png':source).extract({left,top,width:w,height:h})
  const pixels=await src.ensureAlpha().raw().toBuffer()
  let l=w,r=0,t=h,b=0
  for(let i=0;i<w*h;i++) {
    if(pixels[i*4+3]<(source==="tug"?170:12)){pixels[i*4+3]=0;continue}
    const u=i%w,v=Math.floor(i/w)
    l=Math.min(l,u); r=Math.max(r,u); t=Math.min(t,v); b=Math.max(b,v)
  }
  const image=await sharp(pixels,{raw:{width:w,height:h,channels:4}}).extract({left:l,top:t,width:r-l+1,height:b-t+1})
    .resize(width,height,width && height ? {fit:'fill'} : {}).png().toBuffer({resolveWithObject:true})
  width=image.info.width
  const H=image.info.height
  if(x+width>2034){y+=row+16;row=0;x=14}
  const point=([u,v])=>[Math.round(width*u),Math.round(H*v)]
  cels[name]={rect:[x,y,width,H],foot:point(anchor)}
  for(const [label,coords] of Object.entries(points))cels[name][label]=point(coords)
  pieces.push({input:image.data,left:x,top:y})
  x+=width+16;row=Math.max(row,H)
}
await cut('gallery','gallery',[0,0,2172,724],1860,[.5,.25])
for(const [i,name] of ['sun','oak'].entries()) await cut(name,'foundry',[260+i*600,0,580,500],112,[.5,.06],{loop:[.5,.06],mouth:[.5,.91]})
await cut('tongue','foundry',[1450,500,200,240],24,[.5,.06])
await cut('tread','foundry',[0,530,916,200],70,[.5,.22],{},21)
await cut('landing','foundry',[920,510,530,230],180,[.5,.2])
for(const [i,name] of ['ruby','jade','blue'].entries())await cut(name,'foundry',[i*557,744,557,197],226,[.5,.5],{},91)
const lamps=[[.89,.52],[.91,.49],[.91,.45],[.86,.49],[.9,.49],[.9,.71]]
for(let i=0;i<6;i++){
  const left=[0,500,1000,0,510,996][i], right=[500,1000,1536,510,996,1536][i]
  await cut('walk'+i,'watch',[left,i<3?0:484,right-left,i<3?484:540],undefined,[[.48,.46,.32,.48,.35,.45][i],.99],{flame:lamps[i]},i===5?158:141)
}
for(const [i,h] of [138,126,109].entries()) {
  await cut('walk'+(6+i),'tug',[i*724,0,724,724],undefined,[[.34,.54,.53][i],.98],
    {flame:[[.89,.39],[.9,.49],[.9,.54]][i],loop:[[.67,.066],[.51,.41],[.48,.62]][i]},h)
}
const poses=[
  [0,0,510,435,176,.62,.95],[515,0,476,435,155,.67,.95],[992,0,540,435,205,.57,.94],
  [0,450,453,560,179,.51,.96],[460,460,576,560,253,.47,.94],[1040,455,496,569,202,.48,.39]
]
for(const [i,[x,y,w,h,width,u,v]] of poses.entries())await cut('rook'+i,'rook',[x,y,w,h],width,[u,v])
// Borrow a single exposed sheave and a timber from the same wall.
const wheel=await sharp('west.png').extract({left:715,top:33,width:118,height:118})
  .composite([{input:Buffer.from('<svg width="118" height="118"><circle cx="59" cy="59" r="58"/></svg>'),blend:'dest-in'}]).png().toBuffer()
await cut('sheave',wheel,[0,0,118,118],64,[.5,.5])
await cut('beam','west',[501,45,214,55],214,[.5,.5])
// Feathered shafts, broken by the mullion. Light falls off down the beam.
const light=Buffer.alloc(1024*256*4)
for(let j=0;j<256;j++)for(let i=0;i<1024;i++){
  const d=i/1024, cross=(j-128)/(65+60*d)
  const rays=0.16+0.68*smooth((Math.abs(cross+.06)-.07)*8)+.16*smooth((cross-.38)*10)
  const a=smooth(d*11)*smooth((1-d)*1.25)*smooth((1-Math.abs(cross))*4)*rays
  light.set([255,166,87,Math.round(a*255)],4*(j*1024+i))
}
const beam=await sharp(light,{raw:{width:1024,height:256,channels:4}}).png().toBuffer()
await cut('daybreak',beam,[0,0,1024,256],1024,[0,.5],{},256)
const atlas=sharp({create:{width:2048,height:y+row+16,channels:4,background:'#00000000'}}).composite(pieces)
console.log(await atlas.webp({quality:91,effort:5,smartSubsample:true}).toFile(out+'cels.webp'))
writeFileSync(out+'cels.json',JSON.stringify(cels,null,2)+'\n')
