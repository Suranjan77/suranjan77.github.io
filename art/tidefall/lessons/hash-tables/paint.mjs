// From repo root, node art/tidefall/lessons/hash-tables/paint.mjs [proof folder]
import sharp from "sharp"
import { fileURLToPath } from "node:url"
import { join } from "node:path"
import { writeFileSync } from "node:fs"
const here = fileURLToPath(new URL(".", import.meta.url))
const out = join(here, "../../../../public/tidefall/scenes/hash-tables")
const original = name => sharp(join(here, name + ".png"))
const proof = process.argv[2]
const rgb = {width:2880, height:1620, channels:3}
const yard = Buffer.alloc(2880*1620*3)

// Follow the cheapest seam through common stones, leaves and roots in the overlap.
// Cross the tassel below the bell where the two ropes agree in width.
async function patch(name,left,top) {
  const tile = await original(name).raw().toBuffer()
  const part = (x,y) => ((y-top)*1536+x-left)*3
  const base = (x,y) => (y*2880+x)*3
  function seam(vertical) {
    const n=vertical?1024:1536, width=vertical?192:428
    const steps = new Int8Array(n*width)
    let cost = new Float64Array(width)
    for (let i=0;i<n;i++) {
      const row = new Float64Array(width).fill(Infinity)
      for (let j=8;j<width-8;j++) {
        const x=left+(vertical?j:i), y=top+(vertical?i:j)
        const a=part(x,y), b=base(x,y)
        let m=j
        for(let k=Math.max(8,j-3);k<=Math.min(width-9,j+3);k++)if(cost[k]+3*Math.abs(k-j)<cost[m]+3*Math.abs(m-j))m=k
        steps[i*width+j]=m-j
        row[j]=cost[m]+Math.abs(tile[a]-yard[b])+Math.abs(tile[a+1]-yard[b+1])+Math.abs(tile[a+2]-yard[b+2])+55*(j/width-.47)**2
      }
      cost=row
    }
    let at=cost.indexOf(Math.min(...cost))
    const path=[]
    for(let i=n-1;i>=0;i--){path[i]=at;at+=steps[i*width+at]}
    return path
  }
  const h=top?seam(false):null, v=left?seam(true):null
  for(let y=top;y<top+1024;y++)for(let x=left;x<left+1536;x++){
    const f=Math.max(0,Math.min(1,.5+Math.min(h?y-top-h[x-left]:99,v?x-left-v[y-top]:99)/6))
    const a=part(x,y), b=base(x,y)
    for(let c=0;c<3;c++)yard[b+c]=Math.round(yard[b+c]*(1-f)+tile[a+c]*f)
  }
}
await patch("nw",0,0)
await patch("ne",1344,0)
await patch("sw",0,596)
await patch("se",1344,596)
async function exportArt(name,img,max) {
  for(let quality=name==="plate"?72:90;quality>=68;quality-=2) {
    const data=await img.clone().webp({quality,effort:5,smartSubsample:true}).toBuffer()
    if(data.length<max){ writeFileSync(join(out,name+".webp"),data);console.log(name,quality,data.length);return }
  }
  throw Error(name+" too large")
}
// Lift the bell pull out of the original, and patch just the three holes.
const left=await sharp(yard,{raw:rgb}).extract({left:0,top:360,width:720,height:1080}).png().toBuffer()
const svg=(w,h,d)=>Buffer.from('<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg"><path fill="white" d="'+d+'"/></svg>')
const holes=svg(720,1080,"M222 239H278L292 477L316 635H222L228 488Z M46 778L168 756L352 771L374 840L320 923L55 929Z M399 116H446V158H399Z")
const clean=await original("bare").resize(720,1080).composite([{input:await sharp(holes).blur(3).png().toBuffer(),blend:"dest-in"}]).png().toBuffer()
const plate=sharp(await sharp(yard,{raw:rgb}).composite([{input:clean,left:0,top:360}]).png().toBuffer())
if(proof)await plate.clone().resize(1440).jpeg({quality:96}).toFile(join(proof,"yard.jpg"))
if(!process.argv.includes("--sheet"))await exportArt("plate",plate,1500000)

const pieces=[], cels={}
let x=16,y=16,bottom=0
async function add(name,src,rect,foot,size=1,points={}) {
  const [left,top,width,height]=rect
  const data=await original(src).extract({left,top,width,height}).raw().toBuffer()
  for(let p=3;p<data.length;p+=4)data[p]=Math.min(255,Math.max(0,(data[p]-70)*1.62))
  const raw={width,height,channels:4}
  // The book wrappers have extra paper either side of the tag. Shorten the folds,
  // keeping the bows, label and end caps intact.
  let img=sharp(data,{raw})
  if(name.startsWith("book")){
    const parts=[[0,118],[168,190],[416,470],[937,190],[1176,width-1176]]
    let offset=0
    const cuts=[]
    for(const [l,w] of parts){
      cuts.push({input:await img.clone().extract({left:l,top:0,width:w,height}).png().toBuffer(),left:offset,top:0})
      offset+=w
    }
    img=sharp(await sharp({create:{width:offset,height,channels:4,background:"#0000"}}).composite(cuts).png().toBuffer())
    foot=[offset/2,foot[1]]
  }
  const map=pt=>pt.map(n=>Math.round(n*size))
  const w=Math.round((await img.metadata()).width*size),h=Math.round(height*size)
  if(x+w>2032){x=16;y=bottom}
  bottom=Math.max(bottom,y+h+16)
  pieces.push({input:await img.resize(w,h).png().toBuffer(),left:x,top:y})
  cels[name]={rect:[x,y,w,h],foot:map(foot),...Object.fromEntries(Object.entries(points).map(([key,p])=>[key,map(p)]))}
  x+=w+16
}
await add("deck","deck",[74,34,1372,956],[686,438],.92)
await add("mill","mill",[112,0,1312,645],[656,302],.68,{drum:[656,424]})
await add("vane","ride",[675,0,364,178],[93,169],.79)
await add("slate","works",[45,638,900,250],[450,137],.68)
await add("cog","works",[27,906,264,263],[132,130],.55)
await add("owl","works",[303,910,224,260],[112,114],.45)
await add("post","works",[989,630,91,584],[43,571],.75)
await add("silk","works",[1085,840,141,255],[69,10],.35)
for(const [j,l] of [550,778].entries())await add("leaf"+j,"works",[l,928,211,220],[105,105],.24)
for(let j=0;j<4;j++)await add("cat"+j,"works",[j%2?630:50,j<2?22:304,551,j<2?282:323],[267,j<2?182:222],.55)
await add("wheel","mill",[577,647,508,372],[184,184],.66,{handle:[443,167]})
await add("bay","post",[55,72,848,254],[424,176],.37)
await add("arm","post",[946,136,546,126],[8,64],.29,{pivot:[484,61]})
for(const [i,t] of [396,611,811].entries())await add("book"+i,"post",[110,t,1310,190],[655,[108,100,101][i]],.245)
// The original carousel's brass post ends in a foot on its old deck.
// Trace the foot, keeping the gold outline and dropping the old decking.
const edge="M51 6H105V54L113 65L111 73L104 80L115 140L123 146L124 155L115 164L122 180L131 189L132 208Q130 224 78 224Q29 223 22 207V191L33 177L39 165L31 153L34 144L41 138L51 78L43 72L43 63L51 55Z"
const mask=Buffer.from('<svg width="155" height="233" xmlns="http://www.w3.org/2000/svg"><path fill="white" d="'+edge+'"/></svg>')
const foot=await original("ride").extract({left:690,top:518,width:155,height:233}).composite([{input:mask,blend:"dest-in"}]).png().toBuffer()
pieces.push({input:foot,left:16,top:bottom})
cels.pillar={rect:[16,bottom,155,233],foot:[77,222]}
pieces.push({input:await original("ride").extract({left:741,top:529,width:54,height:40}).png().toBuffer(),left:192,top:bottom})
cels.shaft={rect:[192,bottom,54,40],foot:[27,40]}
bottom+=249
// Hinges measured in source pixels. A common apex and shared hem vertices
// let the striped roof turn as a polygonal cone.
async function loose(name,input,foot) {
  const {width:w,height:h}=await sharp(input).metadata()
  if(x+w>2032){x=16;y=bottom}
  pieces.push({input,left:x,top:y})
  cels[name]={rect:[x,y,w,h],foot}
  x+=w+16
  bottom=Math.max(bottom,y+h+16)
}
x=16;y=bottom
const deck=await original("deck").extract({left:498,top:264,width:524,height:366})
  .composite([{input:Buffer.from('<svg width="524" height="366" xmlns="http://www.w3.org/2000/svg"><ellipse cx="262" cy="183" rx="262" ry="183" fill="white"/></svg>'),blend:"dest-in"}]).png().toBuffer()
await loose("dial",await sharp(deck).resize(482,336).png().toBuffer(),[241,168])
const ride=await original("ride").raw().toBuffer()
for(let j=0;j<2;j++){
  const cloth=Buffer.alloc(304*280*4)
  for(let row=0;row<280;row++)for(let col=0;col<304;col++){
    const v=(row+1)/280,u=(col-152)/152
    if(Math.abs(u)>v+.008)continue
    const seam=13+141*v**1.3
    const sx=Math.round(768+(j?seam+(.5+.5*u/v)*(14+116*v):u/v*seam*.96))
    const sy=Math.round(177+v*(j?252:255))
    const from=(sy*1536+sx)*4
    ride.copy(cloth,(row*304+col)*4,from,from+4)
  }
  await loose("cloth"+j,await sharp(cloth,{raw:{width:304,height:280,channels:4}}).png().toBuffer(),[152,0])
}
async function trace(name,src,l,t,w,h,path,foot){
  const input=await src.extract({left:l,top:t,width:w,height:h}).composite([{input:svg(w,h,path),blend:"dest-in"}]).png().toBuffer()
  await loose(name,input,foot)
}
await trace("hem",original("ride"),491,423,252,118,"M0 13Q23 -1 71 23Q126 42 177 20Q220 0 252 11V72L221 70Q123 156 33 70L0 77Z",[126,16])
await trace("pull",sharp(left),223,482,84,146,"M26 7H56V26L51 29L52 37Q76 44 60 62L78 132L66 135L58 140L22 143L12 139L18 76L23 61Q12 47 30 37V28L25 26Z",[41,9])
await trace("rope",sharp(left),236,319,34,45,"M4 0L28 0L32 45H8Z",[16,2])
const sheet=sharp({create:{width:2048,height:bottom,channels:4,background:"#0000"}}).composite(pieces)
await exportArt("cels",sheet,1000000)
writeFileSync(join(out,"cels.json"),JSON.stringify(cels,null,2)+"\n")
if(proof)await sharp(join(out,"cels.webp")).flatten({background:"#716888"}).resize(1150).toFile(join(proof,"sheet.png"))
