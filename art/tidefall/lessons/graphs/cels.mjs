import sharp from "sharp"
import {writeFileSync} from "node:fs"
import {fileURLToPath} from "node:url"
const home=fileURLToPath(new URL(".",import.meta.url))
const out=home+"../../../../public/tidefall/scenes/graphs/"
const layers=[],book={}
let left=16,top=16,row=0
async function add(name,source,foot,extra={}) {
 const {data:input, info:{width:w,height:h}}=await source.png().toBuffer({resolveWithObject:true})
 if(left+w>2896){left=16;top+=row+24;row=0}
 row=Math.max(h,row)
 layers.push({input,top,left})
 book[name]={rect:[left,top,w,h],foot,...extra}
 left+=w+24
}
function cut(sheet,left,top,width,height){
 return sharp(home+sheet+'.png').extract({left,top,width,height})
}
for(let r=0;r<4;r++) for(let c=0;c<4;c++){
 const x=[10,325,637,958][c], y=[2,315,626,942][r]
 await add("run"+(r*4+c),cut('runner',x,y,290,305).resize(116,122),[58,116])
}
for(let i=0;i<3;i++){
 await add(['dark','checked','waiting'][i],cut('signals',122+506*i,8,280,440).resize(70,110),[35,100])
}
await add('boat',cut('signals',152,496,500,504).resize(150),[69,108],{mast:[69,4]})
const svg=(w,h,body)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)
const cloth=await cut('signals',1076,470,270,316).composite([{input:svg(270,316,'<path d="M10 109L256 3Q269 7 261 19L250 24Q145 160 253 256L249 265Q147 249 16 309Z"/>'),blend:'dest-in'}]).png().toBuffer()
await add('sail',sharp(cloth).resize(81),[2,92])
for(const [name,face,shade] of [['red','#ed3324','#911433'],['blue','#065695','#12265a'],['gold','#fff484','#eb730c']]){
 await add(name,sharp(svg(42,50,`<path d="M3 4L39 3L18 46Z" fill="${face}" stroke="#301627" stroke-width="4" stroke-linejoin="round"/><path d="M6 7L32 6L8 11Z" fill="#fff8b0"/><path d="M19 37L26 10L34 7Z" fill="${shade}"/>`)),[21,4])
}
await add("peg",sharp(svg(38,44,'<path fill="#91401d" stroke="#331420" stroke-width="4" d="M4 15V28A15 12 0 1 0 34 28V15Z"/><ellipse cx="19" cy="15" rx="15" ry="12" fill="#ffa21f" stroke="#321931" stroke-width="4"/><ellipse cx="16" cy="12" rx="10" ry="6" fill="#fff79c"/>')),[19,22])
await add('shade',sharp(svg(116,44,'<ellipse cx="58" cy="22" rx="56" ry="20" fill="#241432"/>')),[58,22])
import {lift} from "./lift.mjs"
import {water} from "./bay.mjs"
await lift(add)
await add('board',cut('wings',60,47,1654,140).resize(252,60,{fit:'fill'}),[126,30])
for(const [i,[x,y,w,h,dx,dy]] of [
 [184,218,291,255,146,187],[665,287,430,251,212,103],[1298,315,296,214,145,49],
 [202,631,285,217,128,57],[683,613,399,155,194,93],[1295,539,285,246,144,177]
].entries())await add('gull'+i,cut('wings',x,y,w,h).resize(Math.round(w*.32)),[Math.round(dx*.32),Math.round(dy*.32)])
await add('petal',sharp(svg(24,17,'<path d="M1 11Q10 0 22 3Q17 19 1 11" fill="#ff429b" stroke="#a41354" stroke-width="2"/>')),[12,8])
await add('bay',await water(),[1440,810])
const sheet=sharp({create:{width:2912,height:top+row+16,channels:4,background:'#00000000'}}).composite(layers)
await sheet.clone().png().toFile(home+'atlas.png')
console.log(await sheet.webp({quality:83,alphaQuality:100}).toFile(out+'cels.webp'))
writeFileSync(out+'cels.json',JSON.stringify(book,null,2)+'\n')
