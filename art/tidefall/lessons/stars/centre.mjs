import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const W=1672,H=1620
const sky=await sharp("perseids.png").removeAlpha().raw().toBuffer()
const floor=await sharp("mosaic.png").removeAlpha().raw().toBuffer()
const plate=Buffer.alloc(W*H*3)
const clamp=x=>Math.max(0,Math.min(1,x))
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  // Move each post and its reflection out to meet the end of the track.
  let t=y-711,side=x<836?1:-1,d=side===1?x:W-1-x
  let lift=clamp((d-129)/28)*clamp((330-d)/34)*clamp((t-385)/40)*clamp((628-t)/35)
  let j=((t*W+x)+side*(side>0?23:25))*3
  for(let c=0;c<3;c++){
    const v=(floor[j+c]||0)*lift+(floor[(t*W+x)*3+c]||0)*(1-lift)
    const w=clamp((y-750)/155)
    plate[(y*W+x)*3+c]=Math.round((sky[(y*W+x)*3+c]||0)*(1-w)+w*v)
  }
}
const input=await sharp(plate,{raw:{width:W,height:H,channels:3}}).png().toBuffer()
await sharp(input).toFile('centre.png')
for(let [name,left,place] of [['west',0,604],['east',W-296,0]]){
const crop=await sharp(input).extract({left,top:0,width:296,height:H}).png().toBuffer()
await sharp({create:{width:900,height:H,channels:3,background:'#444465'}}).composite([{input:crop,left:place,top:0}]).png().toFile(name+'-guide.png')
}
