import sharp from "sharp";
import fs from "node:fs";
const dst='public/tidefall/vast/',out=process.argv[2];
fs.mkdirSync(out+'/ride',{recursive:true});
const empty=(width,height,background='#0000')=>sharp({create:{width,height,channels:4,background}});
const pic=(input,left=0,top=0)=>({input,left,top});
const alpha=async file=>{
  const {data,info}=await sharp('art/tidefall/ride-'+file+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(let i=3;i<data.length;i+=4)data[i]=Math.max(0,Math.min(255,(data[i]-14)*255/228));
  return sharp(data,{raw:info}).png().toBuffer();
};
const sheet=await alpha('boat'), beam=await alpha('beam');
// Move the loose pole against the port planks like the other four headings.
const beamPart=async(left,width,edge)=>{
  const under=await sharp(beam).extract({left,top:515,width,height:48}).png().toBuffer();
  const stalk=await sharp(beam).extract({left,top:569,width,height:48}).png().toBuffer();
  const trim=async(input,d)=>sharp(input).composite([{input:Buffer.from(`<svg width="${width}" height="48" viewBox="${left} 569 ${width} 48"><path d="${d}"/></svg>`),blend:'dest-in'}]).png().toBuffer();
  return [
    pic(await trim(under,edge),left,569),
    pic(await trim(stalk,'M222 575 H1141 Q1151 578 1150 589 L1050 603 328 606 226 599 Z'),left,439)
  ];
};
const side=await sharp(beam).composite([
 ...await beamPart(224,474,'M225 574 H699 V613 H368 L224 597 Z'),
 ...await beamPart(788,379,'M788 574 H1165 V587 Q1068 617 788 617 Z')
]).png().toBuffer();
const boats=[
  [side,0,0,1536,1024,745,480,.194,.256,'M0 580 L149 575 C330 627 533 628 720 627 C1080 627 1218 604 1390 459 L1376 411 1475 350 1536 352'],
  [sheet,512,0,512,512,751,239,.595,.557,'M500 115 L581 131 C619 239 786 390 918 364 L914 342 946 321 1024 336'],
  [sheet,1024,0,512,512,1273,241,.522,.523,'M1024 208 L1182 208 Q1174 317 1259 391 L1262 372 1287 372 1291 391 Q1372 305 1362 208 L1536 208'],
  [sheet,0,512,512,512,277,744,.577,.552,'M0 832 L65 824 88 831 97 808 109 804 120 811 126 830 137 843 181 866 C312 823 423 686 441 616 L420 589 458 565 512 582'],
  [sheet,512,512,512,512,768,737,.503,.502,'M512 741 L674 741 Q667 812 699 874 L742 874 752 845 768 840 784 845 794 874 837 874 Q870 803 860 741 L1024 741']
];
const frames=[],boat=[];
for (const [i,[src,x,y,w,h,cx,cy,sx,sy,rim]] of boats.entries()){
  const width=Math.round(w*sx),height=Math.round(h*sy);
  const left=160-Math.round((cx-x)*sx),top=154-Math.round((cy-y)*sy);
  const full=await sharp(src).extract({left:x,top:y,width:w,height:h}).png().toBuffer();
  const mask=Buffer.from(`<svg width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><path fill="white" d="${rim} L${x+w} ${y+h} H${x}Z"/></svg>`);
  const {data,info}=await sharp(full).resize(width,height,{fit:'fill'}).sharpen({sigma:.55}).raw().toBuffer({resolveWithObject:true});
  const matte=await sharp(mask).resize(width,height,{fit:'fill'}).extractChannel('alpha').raw().toBuffer();
  const tile=()=>sharp(data,{raw:info}).png().toBuffer();
  frames.push(pic(await tile(),i*320+left,top));
  for(let j=0;j<matte.length;j++)data[j*4+3]=Math.round(data[j*4+3]*matte[j]/255);
  frames.push(pic(await tile(),i*320+left,320+top));
  // Water plane through the keel directly under the bench.
  boat.push({seat:[.5,154/320],water:182/320});
}
const save=async(name,w,h,layers,quality)=>{
  const original=await empty(w,h).composite(layers).png().toBuffer();
  const webp=await sharp(original).webp({quality,effort:6,alphaQuality:100}).toBuffer();
  fs.writeFileSync(dst+name+'.webp',webp);
  console.log(name,webp.length);
  await sharp(webp).flatten({background:'#45865c'}).png().toFile(out+'/ride-'+name+'.png');
};
await save('boat',1600,640,frames,96);
fs.writeFileSync(out+'/ride/boat.json',JSON.stringify(boat));

