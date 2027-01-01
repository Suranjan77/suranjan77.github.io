import sharp from "sharp";

const save=(image,name)=>image.webp({quality:82,alphaQuality:85,effort:5})
  .toFile("public/tidefall/slice/"+name+".webp");

const raft=sharp("art/tidefall/landing.png");
// Splice at a rope binding. On phones a shorter deck keeps the seated figure
// large enough to recognise while leaving the measurement plane unchanged.
const deck=(left,width)=>raft.clone().extract({left,top:0,width,height:224}).png().toBuffer();
await save(raft.clone().extend({bottom:224,background:"#0000"}).composite([
  {input:await deck(0,664),left:0,top:724},
  {input:await deck(1544,628),left:660,top:724},
]),"raft");
await save(sharp("art/tidefall/lanterns.png"),"lanterns");
