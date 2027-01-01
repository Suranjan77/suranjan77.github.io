// Run from the repository root with the original PNGs beside this script.
import sharp from "sharp";
const art = n => sharp("art/tidefall/"+n+".png");
const save = (image,name,quality=82)=>image.webp({quality,effort:5,alphaQuality:80}).toFile("public/tidefall/slice/"+name+".webp");
const centre = await art("valley").raw().toBuffer();
const edges = await Promise.all(["west","east"].map(name=>art(name).resize(1080).raw().toBuffer()));
const pixels = Buffer.alloc(1920*1080*3);
for(let y=0;y<1080;y++)for(let x=0;x<1920;x++){
  const u=x-124,v=y-54;
  const f=Math.max(0,Math.min(1,Math.min(u,1671-u,v,940-v)/12));
  const side=Number(x>=960);
  for(let c=0;c<3;c++){
    const edge=edges[side][(y*1080+x+76-side*992)*3+c];
    pixels[(y*1920+x)*3+c]=f?Math.round(centre[(v*1672+u)*3+c]*f+edge*(1-f)):edge;
  }
}
await save(sharp(pixels,{raw:{width:1920,height:1080,channels:3}}),"valley",78);
await save(art("portrait"),"portrait");
await save(art("life").resize(940),"life");
await save(art("flight").resize(960),"flight");
