import sharp from "sharp";

const dir="public/tidefall/vast/";
const source=name=>"art/tidefall/"+name+".png";
await sharp(source("elder")).resize(858).webp({quality:74,alphaQuality:72}).toFile(dir+"elder.webp");
await sharp(source("husbandry")).resize(420).webp({quality:77,alphaQuality:68}).toFile(dir+"implements.webp");

// Preserve the spacing around the hub and the entrance. The crane hook
// and the roofs cross the nominal thirds so cut from measured gutters.
const plots=[
  [0,0,174,173],[174,0,350,173],[350,50,525,140],
  [4,174,171,339],[172,187,350,321],[351,203,525,316],
  [0,350,173,522],[174,339,350,521],[352,344,525,522]
];
const {width}=await sharp(source("settlers")).metadata();
const scale=x=>Math.round(x*width/525);
for(let country=0;country<3;country++){
  const layers=[];
  for(let i=0;i<3;i++){
    const [x,y,u,v]=plots[country*3+i];
    const input=await sharp(source("settlers")).extract({left:scale(x),top:scale(y),width:scale(u)-scale(x),height:scale(v)-scale(y)})
      .resize(332,332,{fit:"fill"}).png().toBuffer();
    layers.push({input,left:336*i+2,top:2});
  }
  await sharp({create:{width:1008,height:336,channels:4,background:"#0000"}})
    .composite(layers).webp({quality:77,alphaQuality:74}).toFile(dir+"trade"+country+".webp");
}
