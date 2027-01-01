import sharp from "sharp";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {writeFile} from "node:fs/promises";
const here=fileURLToPath(new URL(".",import.meta.url)), out=join(here,"../../../public/tidefall/whole");
const proof=process.argv[2] || here;
const W=3600,H=2250, N=1254, dx=1173,dy=1110;
const rgb=(buf,width,height)=>sharp(buf,{raw:{width,height,channels:3}});
async function square(name){
  const {data,info}=await sharp(join(here,name+".png")).removeAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==N||info.height!==N)throw Error(name);
  return data
}
// Trace a continuous minimum difference path through shared paint.
function seam(n,d,a,b){
  let prev=new Float64Array(d);
  const back=new Int16Array(n*d), path=new Int16Array(n);
  for(let i=0;i<n;i++){
    const next=new Float64Array(d).fill(Infinity);
    for(let j=5;j<d-5;j++){
      let k=j;
      for(let u=j-2;u<=j+2;u++)if(prev[u]<prev[k])k=u;
      back[i*d+j]=k;
      let cost=0;
      for(let c=0;c<3;c++)cost+=Math.abs(a(i,j,c)-b(i,j,c));
      next[j]=prev[k]+cost;
    }
    prev=next;
  }
  let j=prev.indexOf(Math.min(...prev));
  for(let i=n-1;i>=0;i--){path[i]=j;j=back[i*d+j]}
  return path
}
function blend(a,b,t){return Math.round(a+(b-a)*Math.min(1,Math.max(0,.5+t/5)))}
async function row(names){
  const dst=Buffer.alloc(W*N*3);
  for(const [k,name] of names.entries()){
    const src=await square(name), x0=k*dx;
    const edge=k&&seam(N,N-dx,(y,x,c)=>dst[(y*W+x0+x)*3+c],(y,x,c)=>src[(y*N+x)*3+c]);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let c=0;c<3;c++){
      const i=3*(y*W+x+x0)+c;
      dst[i]=blend(dst[i],src[3*(y*N+x)+c],k?x-edge[y]:8);
    }
  }
  return dst;
}
const a=await row(["west","heart","east"]), b=await row(["road","south","pool"]);
const plate=Buffer.alloc(W*H*3);
a.copy(plate);
const edge=seam(W,N-dy,(x,y,c)=>a[3*(W*(y+dy)+x)+c],(x,y,c)=>b[3*(W*y+x)+c]);
for(let y=dy;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<3;c++){
  const i=3*(W*y+x)+c;
  plate[i]=blend(plate[i],b[i-3*W*dy],y-dy-edge[x]);
}
// The court was repainted as a whole with both neighbours in view.
const court=await square("court");
const idx=(x,y)=>3*((y+996)*W+1360+x);
function side(d,coords){
  return seam(N,d,(i,j,c)=>plate[idx(...coords(i,j))+c],(i,j,c)=>{
    const [x,y]=coords(i,j);return court[3*(y*N+x)+c]
  });
}
const left=side(59,(y,x)=>[x,y]), right=side(90,(y,x)=>[N-1-x,y]);
const top=side(275,(x,y)=>[x,y]), bottom=side(125,(x,y)=>[x,N-1-y]);
// Carry the lightness of the neighbouring stone over the western edge
// of the court without averaging away any joints in the paving.
const clamp=t=>Math.max(0,Math.min(1,t));
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const t=Math.min(x-left[y],N-1-x-right[y],y-top[x],N-1-y-bottom[x]);
  const light=clamp((380-x)/300)*clamp((y-100)/110)*clamp((910-y)/130);
  for(let c=0;c<3;c++){
    let v=court[3*(y*N+x)+c];
    v+=light*[3,10,16][c]*(v/200);
    plate[idx(x,y)+c]=blend(plate[idx(x,y)+c],Math.min(255,v),t);
  }
}
async function crossing(name,l,t,margins){
 const data=await square(name);
 const index=(x,y)=>3*((y+t)*W+x+l);
 const sides=[(y,x)=>[x,y],(y,x)=>[N-1-x,y],(x,y)=>[x,y],(x,y)=>[x,N-1-y]];
 const [west,east,north,south]=sides.map((xy,k)=>seam(N,margins[k],
  (i,j,c)=>plate[index(...xy(i,j))+c],
  (i,j,c)=>{let [x,y]=xy(i,j);return data[3*(y*N+x)+c]}));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const d=Math.min(x-west[y],N-1-x-east[y],y-north[x],N-1-y-south[x]);
  if(d< -3)continue;
  for(let c=0;c<3;c++){
   const p=index(x,y)+c;
   plate[p]=blend(plate[p],data[3*(y*N+x)+c],d)
  }
 }
}
await crossing("winding",480,0,[60,50,312,130]);
await crossing("bend",2030,280,[87,240,72,197]);
await crossing("bank",2228,930,[155,460,196,310]);
await crossing("span",460,33,[245,172,318,423]);
const image=rgb(plate,W,H);
await image.clone().png().toFile(join(proof,"plate.png"));
await image.clone().resize(1800).toFile(join(proof,"half.png"));
if(process.argv.includes("--study"))process.exit();
for(const quality of [56,55,54,53,52,51,50,49,48,47,46,45,44,43,42,41,40]){
  const tiles=await Promise.all(Array.from({length:6},(_,i)=>image.clone().extract({
    left:i%3*1200,top:Math.floor(i/3)*1125,width:1200,height:1125
  }).webp({quality,effort:6,smartSubsample:true}).toBuffer()));
  let bytes=tiles.reduce((s,t)=>s+t.length,0);
  console.log({quality,bytes});
  if(bytes>=2600000)continue;
  await Promise.all(tiles.map((t,i)=>writeFile(join(out,"greattree-"+i+".webp"),t)));
  break
}
