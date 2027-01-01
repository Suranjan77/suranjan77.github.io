// Run from the repository root with node art/tidefall/lessons/linked-lists/river.mjs
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const art=fileURLToPath(new URL(".",import.meta.url));
const out=fileURLToPath(new URL("../../../../public/tidefall/scenes/linked-lists/",import.meta.url));
const width=2880,height=1620,raw={width,height,channels:3},river=Buffer.alloc(width*height*3);
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
// Native size throughout. The overlaps are entirely water.
for(const [name,left,top,mix] of [
  ["reach",604,0,()=>1],["pool",604,679,(_,y)=>smooth((y-680)/240)],
  ["quay",0,-30,x=>smooth((930-x)/230)],["willow",1939,-32,x=>smooth((x-1940)/226)]
]){
  const {data,info}=await sharp(art+name+".png").removeAlpha().raw().toBuffer({resolveWithObject:true});
  for(let y=Math.max(0,top);y<Math.min(height,top+info.height);y++)
    for(let x=left;x<left+info.width;x++){
      const a=mix(x,y),i=(y*width+x)*3,j=((y-top)*info.width+x-left)*3;
      for(let c=0;c<3;c++)river[i+c]=Math.round(river[i+c]*(1-a)+data[j+c]*a);
    }
}
// Let moonlight pick out ripples in the ink-blue reach. Leave the two shores alone.
for(let y=0;y<height;y++)for(let x=478;x<2290;x++){
  const p=(y*width+x)*3;
  const water=smooth((x-478)/340)*smooth((2290-x)/310)*smooth((river[p+2]-river[p])/29);
  const green=water*(11+10*Math.exp(-(((y-980+.2*(x-1100))/460)**2)));
  river[p+1]=Math.min(255,river[p+1]+green);
  river[p+2]=Math.min(255,river[p+2]+.32*green);
}
for(let quality=93;quality>70;quality-=2){
  const buf=await sharp(river,{raw}).webp({quality,effort:5,smartSubsample:true}).toBuffer();
  if(buf.length<1500000){writeFileSync(out+"plate.webp",buf);console.log(quality,buf.length);break}
}
const cels={},parts=[];
let top=12,left=12,row=0;
async function place(name,data,w,h,foot,points={}){
  if(left+w>1500){left=12;top+=row+18;row=0}
  cels[name]={rect:[left,top,w,h],foot,...points};
  parts.push({input:data,raw:{width:w,height:h,channels:4},left,top});
  left+=w+18;row=Math.max(row,h);
}
for(const [name,y,high,w,centre,points] of [
  ["jetty",439,451,1440,[836,580]],
  ["quill",698,375,300,[512,890],{mast:[78,869],loop:[941,869]}],
  ["lamp",430,552,248,[638,723],{flame:[177,664],loop:[527,650]}],
  ["green",361,336,300,[512,542]],["book",12,336,300,[512,182]],
  ["unlit",10,410,300,[627,222],{mast:[91,184],loop:[1166,183]}]
]){
  const pier=name==="jetty";
  const night=name==="lamp"||name==="unlit",span=pier?1672:night?1254:1024;
  const {data,info:{height:h}}=await sharp(art+(pier?"landing":night?"starlight":"boats")+".png")
    .extract({left:0,top:y,width:span,height:high}).resize(w).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const scale=w/span,at=([a,b])=>[a*scale,(b-y)*scale];
  const foot=at(centre);
  const pins=points??(pier?{}:{mast:[74,centre[1]-27],loop:[950,centre[1]-27]});
  await place(name,data,w,h,foot,Object.fromEntries(Object.entries(pins).map(([k,p])=>[k,at(p)])));
  // A reflection is a series of horizontal facets. Sample a different strip of hull on each one.
  if(pier)continue;
  const dst=Buffer.alloc(w*h*4);
  let seed=64;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let v=0;v<h;){
    const depth=1+Math.floor(rand()*3),off=Math.round((rand()-.5)*(15+v*.55));
    for(let u=0;u<w;){
      const run=6+Math.floor(rand()*22),shine=(.06+.91*rand()**3)*(1-v/h)**.85;
      for(let j=0;j<depth&&j+v<h;j++)for(let i=u;i<u+run&&i<w;i++){
        if(i+off<0||i+off>=w)continue;
        const a=((h-v-1)*w+i+off)*4,b=((j+v)*w+i)*4;
        data.copy(dst,b,a,a+3);dst[b+3]=data[a+3]*shine;
      }
      u+=run;
    }
    v+=depth;
  }
  await place(name+"-light",dst,w,h,[foot[0],-(h-foot[1])*.72]);
}
for(const [name,x,span,w,anchor] of [["oar",65,770,116,98],["leaf",864,178,38,948],["tip",1044,165,35,1114]]){
  const {data,info}=await sharp(art+"starlight.png").extract({left:x,top:1032,width:span,height:176})
    .resize(w).raw().toBuffer({resolveWithObject:true});
  await place(name,data,w,info.height,[(anchor-x)*w/span,info.height/2]);
}
for(const [name,x,y,w,h,foot] of [["shoal",0,0,1488,270,[744,224]],["bank",1100,276,425,738,[45,0]]]){
  const buf=await sharp(art+"margins.png").extract({left:x,top:y,width:w,height:h}).raw().toBuffer();
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const a=name==="bank"?smooth((h-v)/50)*smooth((w-u)/64):smooth((w-u)/150);
    buf[(v*w+u)*4+3]*=a;
  }
  await place(name,buf,w,h,foot);
}
await sharp({create:{width:1512,height:top+row+12,channels:4,background:"#0000"}}).composite(parts).webp({quality:93,alphaQuality:99,smartSubsample:true}).toFile(out+"cels.webp");
writeFileSync(out+"cels.json",JSON.stringify(cels,null,2)+"\n");
