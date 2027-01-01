// Render only the delivered artwork. Water effects here stand in for the game's shadow and reflection pass.
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const art=fileURLToPath(new URL('.',import.meta.url))
const runtime=join(art,'../../../../public/tidefall/scenes/knn')
const proof=process.argv[2]
const sheet=join(runtime,'cels.webp')
const plate=join(runtime,'plate.webp')
const marks=JSON.parse(readFileSync(join(runtime,'cels.json')))
const points=[[0,-.5,0],[0,.9,1],[-1,0,1],[1,0,0],[0,1.5,0],[1.5,1.5,1],[-1.8,1.5,0],[1.8,-1.5,1],[-1.8,-1.8,1],[2.2,.3,0],[-2.3,-.3,0],[.1,-2.5,1]]
const order=points.map(([x,y],i)=>[Math.hypot(x,y),i]).sort(([a],[b])=>a-b).slice(0,3).map(([,i])=>i)
assert.deepEqual(order,[0,1,2])
const objects=points.map(([px,py,c],i)=>[(c?'date':'plum')+(order.includes(i)?'-sail':''),500+138*px,246-75*py])
objects.push(['float',500,246])
objects.sort((a,b)=>a[2]-b[2])
const shadow=[],reflections=[],bodies=[]
const get=async(name)=>{
 const {rect:[left,top,width,height]}=marks[name]
 return sharp(sheet).extract({left,top,width,height}).png().toBuffer()
}
for (const [name,tx,ty] of objects){
 const {foot:[fx,fy],rect:[,,w,h]}=marks[name]
 const X=Math.round(1440+2*(tx-500)),Y=Math.round(810+2*(ty-250))
 const left=X-fx,top=Y-fy
 const input=await get(name)
 bodies.push({input,left,top})
 const ball=name==='float',date=name.startsWith('date')
 const pixels=await sharp(input).raw().toBuffer()
 const width=w+80,height=172,raw={width,height,channels:4}
 const glint=Buffer.alloc(width*height*4), shade=Buffer.alloc(glint.length)
 const keel=[]
 for(let x=0;x<w;x++){
  let k=h-1
  while(k>=0&&pixels[(k*w+x)*4+3]<75)k--
  keel.push(k)
 }
 // Stagger the reflected paint into horizontal ripples below the hull.
 for(let j=0;j<height;j++){
  const u=j-65,dx=Math.sin(u*1.43+X)*2.5+Math.sin(u*2.21+Y)*3+Math.sin(u*.43)*4
  for(let i=0;i<width;i++){
   const v=i-20,p=(j*width+i)*4
   const x=Math.round(v+dx+2*Math.sin(v*.2+j*.7))
   if(x<0||x>=w)continue
   const line=keel[x]-fy
   const d=u-line
   const rise=fy+line-Math.round(d*1.66+Math.sin(j*2.1)*5)
   const q=(rise*w+x)*4
   const wave=Math.sin(j*(1.32+.23*Math.sin(X+Y))+.74*Math.sin(v*.16+X)+Y*.35+v*.117)+Math.sin(j*.49-v*.125+X*.14+Math.sin(j*.36+v*.09))
   if(rise>=0&&rise<h&&d>=0&&d<85&&line>-55&&pixels[q+3]){
    glint[p]=pixels[q];glint[p+1]=pixels[q+1];glint[p+2]=pixels[q+2]
    glint[p+3]=Math.round((.22+.094*wave)*(1-d/85)*pixels[q+3])
    if(d<13&&wave>1.53){
     glint[p]=204;glint[p+1]=253;glint[p+2]=222;glint[p+3]=Math.round(142+165*(wave-1.53))
    }
   }
   // Broad cool cast shade and a narrow contact shadow using the actual outline.
   for(let k=0;k<2;k++){
    const sx=Math.round(v-(k?4:19)+dx*.29),sy=fy+Math.round(u-(k?3:10))
    if(sx<0||sx>=w||sy<0||sy>=h)continue
    const a=pixels[(sy*w+sx)*4+3]
    if(a){
     shade[p]=0;shade[p+1]=14;shade[p+2]=35
     shade[p+3]=Math.max(shade[p+3],Math.round(a*(k?.84:.54)))
    }
   }
  }
 }
 shadow.push({input:await sharp(shade,{raw}).blur(2).png().toBuffer(),left:left-20,top:Y-65})
 reflections.push({input:await sharp(glint,{raw}).blur(.46).png().toBuffer(),left:left-20,top:Y-65})
}
const mock=sharp(plate).composite([...shadow,...reflections,...bodies])
const jpeg=await mock.jpeg({quality:97,chromaSubsampling:'4:4:4'}).toBuffer()
const save=async(file,j)=>j.jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile(join(proof,file+'.jpg'))
const {writeFileSync}=await import('node:fs')
writeFileSync(join(proof,'mock.jpg'),jpeg)
await save('crop',sharp(jpeg).extract({left:1030,top:385,width:932,height:632}))
await save('small',sharp(jpeg).resize(480))
await save('phone',sharp(jpeg).extract({left:855,top:0,width:1170,height:1620}).resize(390))
await save('laptop',sharp(jpeg).extract({left:0,top:13,width:2880,height:1594}).resize(1440))
await save('plain',sharp(plate).composite(bodies).extract({left:0,top:0,width:2880,height:1620}))
const cast=[]
for(const [name,x,y] of [['blossom',185,180],['float',185,180],['gull-0',390,150],['fish-1',455,220]]){
 const {foot:[a,b]}=marks[name]
 cast.push({input:await get(name),left:x-a,top:y-b})
}
await save('detail',sharp(plate).extract({left:1130,top:500,width:610,height:280}).composite(cast))
