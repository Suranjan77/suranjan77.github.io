import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
const a=fileURLToPath(new URL('.',import.meta.url)), s=process.argv[2]+'/'
// Keep the first pass available without re-encoding the locally retouched WebPs.
const original=process.argv[3]==='original'
const p=original?s+'original/':path.resolve(a,'../../../../public/tidefall/scenes/balloon')+'/'
if(original)fs.mkdirSync(p,{recursive:true})
const clamp=v=>Math.max(0,Math.min(1,v)), smooth=t=>clamp(t)**2*(3-2*clamp(t))
const canvas=(width,height)=>({data:Buffer.alloc(width*height*4),width,height})
const img=({data,width,height})=>sharp(data,{raw:{width,height,channels:4}})
async function read(i,clean=false){
 const {data,info:{width,height}}=await i.ensureAlpha().raw().toBuffer({resolveWithObject:true})
 if(clean)for(let j=3;j<data.length;j+=4)data[j]=Math.round(255*clamp((data[j]-18)/218))
 return {data,width,height}
}
const load=n=>read(sharp(a+n+'.png'),true)
function put(dst,i,src,j,t){
 if(t===0)return
 const a=dst.data[i+3]*(1-t),b=src.data[j+3]*t
 if(a+b>0)for(let c=0;c<3;c++)dst.data[i+c]=Math.round((dst.data[i+c]*a+src.data[j+c]*b)/(a+b))
 dst.data[i+3]=Math.round(a+b)
}
function place(dst,src,X,Y,weight=()=>1){
 for(let y=Math.max(0,Y);y<Math.min(dst.height,Y+src.height);y++)
 for(let x=Math.max(0,X);x<Math.min(dst.width,X+src.width);x++)
 put(dst,(y*dst.width+x)*4,src,((y-Y)*src.width+x-X)*4,clamp(weight(x,y)))
}
// Seek a path through the shared brushwork, with a small feather across it.
function seam(dst,src,X,Y,L,R,r=14){
 const W=R-L,H=dst.height,prev=new Int8Array(W*H)
 let cost=new Float64Array(W)
 for(let y=0;y<H;y++){
  const next=new Float64Array(W)
  for(let u=0;u<W;u++){
   let x=L+u,i=4*(y*dst.width+x),j=4*((y-Y)*src.width+x-X),best=cost[u],dir=0
   for(let d of [-1,1])if(cost[u+d]<best){dir=d;best=cost[u+d]}
   prev[y*W+u]=dir
   let q=0
   if(y>=Y&&y<Y+src.height)for(let c=0;c<4;c++)q+=Math.abs(dst.data[i+c]-src.data[j+c])
   next[u]=best+q+5*Math.abs(u/W-.5)
  }
  cost=next
 }
 let k=cost.indexOf(Math.min(...cost)),line=[]
 for(let y=H-1;y>=0;y--){line[y]=k+L;k+=prev[y*W+k]}
 place(dst,src,X,Y,(x,y)=>smooth(.5+(x-line[y])/(2*r)))
}
const rect=(left,top,width,height)=>({left,top,width,height})
async function plate(){
 let [house,w,sky,air,east,top]=await Promise.all(['porch','west','sky','air','east','zenith'].map(load))
 const b=canvas(2880,1620)
 place(b,house,0,0)
 place(b,top,774,-55,(x,y)=>smooth((x-774)/168))
 place(b,east,1941,0,(x,y)=>smooth((x-2010)/254))
 // Keep the original chimney cap, insert stone between the ends of its cornice.

 for(let y=0;y<1599;y++)for(let x=0;x<984;x++){
  const gx=x+90,gy=y+126
  let left=smooth((gx-513)/17),dx=90
  if(gy<360){
    left=smooth((gx-515)/16)*smooth((gy-285+clamp((gx-625)/160)*120)/6)
    dx=gx<647?52:90
  }else if(gy<370){
    dx=gx<565?15:gx<646?52:90
    if(gy<=365&&gx<530)left=0
  }else if(gy<1200){
    left=smooth((gx-591)/16)
  }else{
    left=smooth((gx-591-91*smooth((gy-1270)/155)-9*Math.sin(gy*.065))/25)
  }
  if(gy<360 && gx>=646 && gx<700)dx=52
  if(gy<360 && gx>=700 && gx<792)dx=52+Math.round(38*smooth((gx-700)/92))
  if(gy<293&&gx>855)left*=1-smooth((gx-926)/147)*(1-smooth((gy-272)/21))
  if(gy<1620 && left>0 && gx-dx<984)put(b,4*(gy*b.width+gx),w,4*(y*w.width+gx-dx),left)
 }
 // Sky underpainting and distant horizon
 const panorama=canvas(2880,1494)
 place(panorama,b,0,-126)
 seam(panorama,sky,820,0,881,1026)
 seam(panorama,air,1560,0,1588,1762)
 place(panorama,east,1941,-110,(x,y)=>smooth((x-1942)/403))
 place(b,panorama,0,126,(x,y)=>x<840?0:smooth((y-126)/142))
 const sea=await load('sea')
 for(let y=1030;y<1620;y++)for(let x=680;x<2590;x++){
   const u=x-575, v=y-812-Math.round(156*smooth((1620-x)/540)+75*smooth((x-2190)/260))
   if(v<0||v>=sea.height) continue
   let i=(v*sea.width+u)*4
   let t=smooth((x-1110)/335)*smooth((2550-x)/175)*smooth((sea.height-v)/142)
   put(b,(y*b.width+x)*4,sea,i,t*sea.data[i+3]/255)
 }
 await img(b).removeAlpha().webp({quality:89,effort:6,smartSubsample:true}).toFile(p+'plate.webp')
 await img(b).removeAlpha().png().toFile(s+'base.png')
 await img(b).resize(1200).toFile(s+'base.jpg')
}
if(original)await plate()

const fit={fit:'fill'}
async function cloudfront(){
 const banks=await load('banks')
 const upper=await read(img(banks).extract(rect(0,3,1774,438)))
 const lower=await read(img(banks).extract(rect(0,456,1774,431)))
 const roll=canvas(3214,430)
 place(roll,upper,0,0)
 seam(roll,lower,1440,0,1480,1745,12)
 seam(roll,upper,2880,0,2930,3178,12)
 const out=canvas(2880,420)
 // Offset the join into the interior so x=0 and x=2879 share a brush stroke.
 const ix=x=>334+((x+2880+1280)%2880)
 const crest=[]
 for(let x=0;x<2880;x++){
   let y=0
   while(y<380&&roll.data[(y*roll.width+ix(x))*4+3]<110)y++
   crest.push(y)
 }
 const delta=crest.map((v,x)=>{
   let low=v
   for(let i=-220;i<=220;i++)low=Math.min(low,crest[(x+2880+i)%2880]+Math.abs(i)*.54)
   return Math.max(0,Math.floor(low*.39+23*smooth(1-Math.abs(x-1470)/360))-5)
 })
 for(let y=0;y<420;y++)for(let x=0;x<2880;x++){
   const i=4*(y*2880+x),u=ix(x),v=y+delta[x],j=(v*roll.width+u)*4
   const j2=((y+7)*roll.width+ix(x+1255))*4
   if(v<430)put(out,i,roll,j,1)
   if(y>125)put(out,i,roll,j2,smooth((y-125)/68)*roll.data[j2+3]/255)
   if(y>181)out.data[i+3]=255
 }
 return out
}
async function atlas(){
 const [b,t,w,f,c]=await Promise.all(['travellers','twins','winds','flight','cliffs'].map(load))
 const sheet=canvas(2880,1392),meta={}
 function add(name,sprite,x,y,foot,extras={}){
   let {width:W,height:H}=sprite
   if(x+W>sheet.width||y+H>sheet.height)throw Error(name)
   for(const {rect:[u,v,m,n]} of Object.values(meta))
    if(x<u+m+12&&x+W+12>u&&y<v+n+12&&y+H+12>v)throw Error('gutter '+name)
   place(sheet,sprite,x,y)
   meta[name]={rect:[x,y,W,H],foot,...extras}
 }
 async function cut(src,[l,r,h,k],W,H){
   return read(img(src).extract(rect(l,r,h,k)).resize(W,H,fit))
 }
 add('cloudfront',await cloudfront(),0,16,[1440,0])
 // Preserve the sunlit gap through the middle of the first landing.
 const hut=await cut(c,[68,70,95,71],64,61)
 const A=canvas(500,970)
 place(A,c,0,-54,(x,y)=>x<164&&y<85?0:1)
 const turf=await cut(c,[164,117,95,27],129,27)
 place(A,turf,130,63,(x,y)=>smooth((145-y-54)/6))
 place(A,hut,69,24,(x,y)=>smooth((85-y)/4))
 const bollards=await cut(await load('spires'),[365,51,83,97],60,71)
 place(A,bollards,371,10,(x,y)=>smooth((81-y)/6))
 add('peakA',await cut(A,[0,0,500,969],460,900),16,452,[230,81])
 add('peakB',await cut(c,[500,40,519,984],467,900),492,452,[223,95])
 add('peakC',await cut(c,[1022,20,514,1004],458,900),976,452,[226,109])
 add('peakS1',await cut(t,[113,5,260,1443],254,800),1450,452,[127,17])
 const pine=await cut(t,[923,53,99,98],30,55)
 const S=canvas(264,800)
 place(S,await cut(t,[690,5,233,1443],233,800),0,0)
 place(S,await cut(t,[690,185,252,1263],252,700),0,100,(x,y)=>x>220?1:0)
 place(S,pine,232,26)
 add('peakS2',S,1716,452,[128,15])
 for(let k=0;k<2;k++){
   add(k?'balloon-green':'balloon',await cut(b,[k?806:63,0,k?672:662,1020],190,260),1992+k*208,452,[k?93:95,259],{flame:[k?94:95,192]})
 }
 add('ring',await cut(w,[66,8,1662,214],230,60),2416,452,[111,20])
 add('lantern',await cut(w,[156,263,160,326],30,50),2662,452,[15,48])
 add('flagred',await cut(w,[475,250,535,336],138,120),2708,452,[8,118])
 for(let [i,[x,y,W,H]] of [[1080,288,148,277],[1233,290,144,275],[1392,250,145,316],[1553,270,121,297]].entries()){
   add('flame'+(i+1),await cut(w,[x,y,W,H],30,70),2416+i*48,533,[[15,67],[14,67],[14,67],[16,66]][i])
 }
 add('puff1',await cut(w,[68,600,1056,275],360,94),1992,732,[180,47])
 add('puff2',await cut(w,[1194,686,468,164],240,84),2370,732,[120,42])
 for(let i=0;i<6;i++){
   let x=648*(i%2),r=Math.floor(i/2),y=[0,450,840][r]
   const crane=canvas(110,128)
   let print=await cut(f,[x+(i%2?16:18),y,613,[415,386,374][r]],110,[70,65,63][r])
   place(crane,print,0,[6,49,44][r])
   add('cranes'+(i+1),crane,1992+i*128,850,[55,64])
 }
 await img(sheet).webp({quality:80,alphaQuality:90,effort:6,smartSubsample:true}).toFile(p+'cels.webp')
 fs.writeFileSync(p+'cels.json',JSON.stringify(meta,null,2)+'\n')
 console.log(fs.statSync(p+'cels.webp').size)
}
if(original)await atlas()


async function mock(B){
 const meta=JSON.parse(fs.readFileSync(p+'cels.json','utf8')),layers=[]
 async function draw(n,x,y,scale=1){
   const {rect:[u,v,w,h],foot:[fx,fy]}=meta[n]
   let left=Math.round(440+2*x-fx*scale),top=Math.round(310+2*y-fy*scale)
   let W=Math.round(w*scale),H=Math.round(h*scale)
   let layer=sharp(p+'cels.webp').extract(rect(u,v,w,h)).resize(W,H,fit)
   if(top+H>1620)layer=layer.extract(rect(0,0,W,1620-top))
   if(n==='gauge'||n==='grip'){
     const shadow=await read(layer.clone().blur(1.6))
     for(let i=0;i<shadow.data.length;i+=4){
       shadow.data.set([32,9,32,Math.round(shadow.data[i+3]*.65)],i)
     }
     layers.push({input:await img(shadow).png().toBuffer(),left:left-4,top:top+4})
   }else if(n.startsWith('balloon')||n==='lantern'){
     const h=Math.round((n==='lantern'?8:12)*scale)
     const foot=await read(sharp(p+'cels.webp').extract(rect(u,v+fy-h,w,h)).resize(W,h,fit).blur(1.4))
     for(let i=0;i<foot.data.length;i+=4){
       foot.data[i]=48
       foot.data[i+1]=19
       foot.data[i+2]=57
       foot.data[i+3]=Math.round(foot.data[i+3]*.54)
     }
     layers.push({input:await img(foot).png().toBuffer(),left:left+Math.round(4*scale),top:top+H-Math.round(h*.6)})
   }
   layers.push({input:await layer.png().toBuffer(),left,top})
 }
 if(B){
   const row=original?[1,2,1,2,1,2,1]:[1,3,2,4,3,1,2]
   for(const [i,y] of [265,145,205,325,265,205,265].entries())await draw('peakS'+row[i],225+111*i,y)
   await draw('balloon',225,265,.6)
   await draw('balloon-green',447,205,.6)
 }else{
   await draw('peakA',405,330)
   await draw('peakB',760,145)
   await draw('balloon',405,330)
   await draw('ring',405,160)
   await draw('lantern',457,330)
 }
 if(!original){
   await draw('gauge',94,424)
   // Show half heat in the mock only. The shipped bore stays empty.
   const heat=canvas(30,344)
   for(let y=0;y<344;y++)for(let x=0;x<30;x++){
     const glow=Math.sin(Math.PI*(x+.5)/30)**.65
     heat.data.set([255,52+92*glow+105*Math.exp(-y/42),12+39*glow,255*glow**.54],(30*y+x)*4)
   }
   layers.push({input:await img(heat).png().toBuffer(),left:613,top:814})
   await draw('grip',94,252)
 }
 await draw('cloudfront',500,385)
 // The remaining 120 px lie beneath the text band. Turn the bank through its wrap.
 const [bx,by,bw,bh]=meta.cloudfront.rect
 for(let [u,width,left] of [[1068,1812,0],[0,1068,1812]]){
   let input=await sharp(p+'cels.webp').extract(rect(bx+u,by,width,bh)).png().toBuffer()
   layers.push({input,left,top:1200})
 }
 let file=s+(original?(B?'mockB':'mock'):(B?'mockB2':'mockA2'))+'.jpg'
 await sharp(p+'plate.webp').composite(layers).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(file)
 if(!original)return
 for(let w of [480,1440])await sharp(file).resize(w).toFile(s+(B?'B':'A')+w+'.png')
 await sharp(file).extract(rect(855,0,1170,1620)).resize(390).toFile(s+(B?'phoneB':'phoneA')+'.png')
 if(!B)await sharp(file).extract(rect(929,480,1260,838)).jpeg({quality:98,chromaSubsampling:'4:4:4'}).toFile(s+'crop.jpg')
}
await mock(false)
await mock(true)
