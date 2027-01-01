import sharp from "sharp";
const src=name=>sharp("art/tidefall/"+name+".png");
const save=(image,id,quality=80)=>image.webp({quality,alphaQuality:80,effort:5}).toFile("public/tidefall/slice/"+id+".webp");
// Quilt along the least visible path in each overlap, retaining native brushwork.
const size=1254, stride=1152, width=5862, height=2406;
function seam(count,overlap,a,b){
  const back=new Int16Array(count*overlap);
  let prev=new Float64Array(overlap);
  for(let i=0;i<count;i++){
    const costs=new Float64Array(overlap).fill(Infinity);
    for(let j=6;j<overlap-6;j++){
      let k=j;
      for(const n of [j-1,j+1])if(prev[n]<prev[k])k=n;
      back[i*overlap+j]=k;
      let cost=0;
      for(let c=0;c<3;c++)cost+=Math.abs(a(i,j,c)-b(i,j,c));
      costs[j]=cost+prev[k];
    }
    prev=costs;
  }
  let j=prev.indexOf(Math.min(...prev));
  const edge=[];
  for(let i=count-1;i>=0;i--){edge[i]=j;j=back[i*overlap+j]}
  return edge;
}
function join(images,across,along,step,vertical=false){
  const outWidth=step*(images.length-1)+across;
  const out=Buffer.alloc(outWidth*along*3);
  const at=(i,j,w)=>3*(vertical?j*along+i:i*w+j);
  for(const [n,data] of images.entries()){
    const offset=step*n;
    const edge=n?seam(along,across-step,(i,j,c)=>out[at(i,j+offset,outWidth)+c],(i,j,c)=>data[at(i,j,across)+c]):[];
    // Water changes value slowly. Feather its entire overlap, preserving the
    // minimum-error cut in meadow and masonry where doubling is obvious.
    for(let i=0;i<along;i++)for(let j=0;j<across;j++){
      const dest=at(i,j+offset,outWidth),origin=at(i,j,across);
      const water=vertical?i>4650:n>=3;
      const f=!n?1:water?ramp(0,across-step,j):ramp(-4,4,j-edge[i]);
      for(let c=0;c<3;c++)out[dest+c]=Math.round(f*data[origin+c]+(1-f)*out[dest+c]);
    }
  }
  return out;
}
const ramp=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
const rows=[];
for(const row of [["spring","hills","marsh","quietbaths","reef"],["trail","field","tideland","quietforum","sunpath"]]){
  const images=await Promise.all(row.map(n=>src(n).removeAlpha().resize(size,size,{fit:"fill",withoutEnlargement:true}).raw().toBuffer()));
  if(images.some(b=>b.length!==size*size*3))throw Error("unexpected plate size");
  // The source reef shares a camera overlap with the baths. Keep just the
  // eastern shelf and let calm water continue beyond the last colonnade.
  if(!rows.length) {
    const calm=await src("stillwater").removeAlpha().raw().toBuffer();
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*3;
      const j=((1023-Math.abs(1023-y))*1536+x)*3;
      const f=ramp(470,855,x+112*Math.sin(y*.003))*ramp(1245,1050,y);
      for(let c=0;c<3;c++)images[4][i+c]=calm[j+c]*(1-.83*f)+images[4][i+c]*.83*f;
    }
  }
  rows.push(join(images,size,size,stride));
}
const plate=join(rows,size,width,stride,true);
// Remove a duplicated arch where the two shoreline edits overlap.
const calm=await src("stillwater").removeAlpha().raw().toBuffer();
for(let y=0;y<1640;y++)for(let x=2990;x<3630;x++){
  const f=ramp(3010,3110,x+28*Math.sin(y*.013))*ramp(3630,3460,x)
    *ramp(1640,1520,y+32*Math.sin(x*.014));
  const i=(y*width+x)*3,j=((1023-Math.abs(1023-y))*1536+x-2990+660)*3;
  for(let c=0;c<3;c++)plate[i+c]=plate[i+c]*(1-f)+calm[j+c]*f;
}
const lake=sharp(plate,{raw:{width,height,channels:3}});
await lake.clone().resize(1465).toFile("art/tidefall/study.png");
for(let i=0;i<6;i++){
  const tile=lake.clone().extract({left:i%3*1954,top:Math.floor(i/3)*1203,width:1954,height:1203});
  await save(tile,"lake"+i,78);
}
for(const [name,w] of [["cape",630],["orchard",940],["farm",940],["skiff",396],["work",670],["wake",870]]){
  await save(src(name).resize(w),name==="cape"?"thopa":name,name==="wake"?78:84);
}
