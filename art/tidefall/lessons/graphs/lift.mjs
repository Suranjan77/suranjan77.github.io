// Coordinates are native pixels in west.png, east.png and crane.png.
import sharp from "sharp"
import {fileURLToPath} from "node:url"
const home=fileURLToPath(new URL(".",import.meta.url))
const svg=(w,h,body)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)
const ships=[
  ["west","trader",26,896,416,426,205,1270,"35,1210 83,982 117,983 132,947 152,959 151,920 222,900 300,991 422,1089 434,1087 391,1152 390,1257 366,1252 331,1250 276,1281 165,1309 60,1315 36,1265"],
  ["east","schooner",624,480,372,360,821,802,"630,799 812,538 845,535 890,485 955,530 989,701 990,730 943,782 852,824 726,836"],
  ["west","dinghy",395,276,72,92,433,357,"399,334 445,278 463,358 454,365 424,360 408,354"],
  ["west","cutter",505,755,102,154,555,891,"509,856 544,757 550,758 603,891 585,904 533,889"],
  ["east","yacht",915,195,78,100,954,285,"920,280 958,196 989,273 978,289 929,293"],
  ["east","fisher",275,834,112,104,332,924,"279,891 301,835 358,878 384,902 368,935 297,930"],
  ["east","trawl",810,1136,126,110,876,1233,"814,1199 839,1171 912,1139 932,1207 916,1242 844,1240 824,1231"],
  ["west","far",462,45,36,56,481,95,"466,94 485,48 494,94 488,99 469,98"],
  ["west","distant",543,26,26,42,556,62,"545,59 563,29 565,66 549,65"]
]
export async function lift(add) {
 for(const [side,name,left,top,width,height,x,y,shape] of ships){
   const data=await sharp(home+side+'.png').extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
   const mask=await sharp(svg(width,height,`<polygon points="${shape}" transform="translate(${-left} ${-top})" fill="white"/>`)).extractChannel(3).raw().toBuffer()
   for(let i=0;i<mask.length;i++){
     const c=i*4,blue=data[c+2]-data[c],sea=blue>38 && data[c]<115
     data[c+3]=sea?0:mask[i]
   }
   await add(name,sharp(data,{raw:{width,height,channels:4}}),[x-left,y-top])
 }
 async function clip(name,sheet,left,top,width,height,foot,d){
   const mask=svg(width,height,`<path transform="translate(${-left} ${-top})" d="${d}" fill="white" fill-rule="evenodd"/>`)
   const src=sharp(home+sheet+'.png').extract({left,top,width,height})
   await add(name,src.composite([{input:mask,blend:'dest-in'}]),foot)
 }
 await clip('cab','west',504,484,130,144,[63,-16],
   'M508 520L552 499L580 488Q605 485 630 507L627 514V590L619 601L553 622L541 620L512 608V575L510 568Z M518 530L526 534V558L518 566Z M533 536L544 541V552L533 556Z M556 541L571 536V542L556 549Z M587 530L599 526V535L587 541Z M607 524L618 521V541L608 535Z')
 await clip('crate','crane',201,162,52,49,[25,9],'M204 171L225 164L250 171L249 199L226 208L204 199Z')
}
export async function clearBay(canvas) {
 const sea=await sharp(home+'offing.png').removeAlpha().raw().toBuffer()
 // Feather a patch of matching deep sea over hull, cast shadow and reflection.
 const west=[
   'M75 973L135 949L146 906L228 891L307 970L444 1084L458 1320L357 1405L172 1352L52 1325L20 1257Z',
   'M393 328L446 272L475 344L509 370L449 424L388 385Z',
   'M499 851L542 744L562 753L616 877L665 913L566 977L512 935Z',
   'M456 93L484 38L501 94L494 145L462 148Z',
   'M536 54L562 18L572 49L561 96L538 88Z',
   'M503 511L546 431L606 442L643 508L642 612L541 636L499 607Z'
 ]
 const east=[
   'M610 792L802 519L894 466L975 520L1007 700L1088 770L972 838L905 995L794 1061L670 961Z',
   'M897 278L956 184L1000 262L1057 298L985 323L957 366L908 327Z',
   'M267 895L298 820L397 882L438 960L300 1020L263 957Z',
   'M798 1190L919 1125L995 1259L895 1334L804 1292Z'
 ]
 for(const [dx,paths] of [[0,west],[1794,east]]){
   const mask=await sharp(svg(1086,1448,paths.map((d,i)=>`<path d="${d}" fill="white" stroke="white" stroke-width="${i===0?14:5}"/>`).join(''))).blur(4).extractChannel(3).raw().toBuffer()
   for(let y=0;y<1448;y++)for(let x=0;x<1086;x++){
     const a=Math.min(1,mask[y*1086+x]/180)
     if(!a)continue
     const i=((y+172)*2880+x+dx)*3,j=((y%1254)*1254+x)*3
     for(let c=0;c<3;c++) canvas[i+c]=Math.round(canvas[i+c]*(1-a)+(sea[j+c]+(dx?[0,4,2]:y<360?[0,23,24]:[0,12,6])[c])*a)
   }
 }
 // Fill the narrow gap under the pulley with nearby masonry and inlet water.
 const original=Buffer.from(canvas)
 for(let y=105;y<210;y++){
   const half=y<145?4:y<164?4+(y-145):25
   for(let x=226-half;x<=226+half;x++){
     const i=((842+y)*2880+1028+x)*3
     const j=i+(y<145?24: y<164?78:3*(253+(x-201)%13-x))
     for(let c=0;c<3;c++) canvas[i+c]=original[j+c]
   }
 }
}
