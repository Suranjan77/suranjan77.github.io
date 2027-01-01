import sharp from "sharp";

// Measurements taken on 620px proofs. Pack to a uniform grid after trimming
// the individual illustrations so the foot of each cell is the local origin.
const plots=[
 [[1,1,206,209],[254,0,365,207],[428,0,619,207],
  [1,212,205,412],[209,208,407,410],[418,213,618,410],
  [0,416,207,620],[211,413,412,615],[417,416,620,615]],
 [[1,1,204,186],[211,1,402,184],[412,1,619,186],
  [16,189,183,391],[194,189,413,392],[420,189,614,398],
  [0,395,191,609],[197,395,396,612],[406,477,617,527]],
 [[0,0,204,191],[208,0,417,193],[463,0,586,192],
  [1,205,199,409],[208,196,412,405],[422,194,610,409],
  [0,412,205,611],[211,413,416,616],[423,413,619,605]],
 [[1,35,200,192],[205,20,408,187],[418,7,620,203],
  [6,222,200,397],[205,207,403,407],[410,214,617,400],
  [14,446,194,599],[208,441,405,603],[414,408,618,618]],
 [[6,0,205,204],[229,1,388,208],[436,0,599,205],
  [0,205,205,412],[208,216,410,411],[410,206,617,415],
  [4,415,206,616],[240,415,386,604],[429,431,618,591]]
];
for(const [i,boxes] of plots.entries()){
  const layers=[];
  for(const [j,[x,y,r,b]] of boxes.entries()){
    const unit=1254/620;
    const input=await sharp(`art/tidefall/vast${i}.png`)
      .extract({left:Math.round(x*unit),top:Math.round(y*unit),width:Math.floor((r-x)*unit),height:Math.floor((b-y)*unit)})
      .resize({width:356,height:356,fit:"fill"}).png().toBuffer();
    layers.push({input,left:j%3*360+2,top:Math.floor(j/3)*360+2});
  }
  const atlas=await sharp({create:{width:1080,height:1080,channels:4,background:"#0000"}}).composite(layers).png().toBuffer();
  await sharp(atlas).resize(i===3?792:864).webp({quality:74,alphaQuality:68}).toFile(`public/tidefall/vast/country${i}.webp`);
}
await sharp("art/tidefall/vast1.png").extract({left:822,top:966,width:426,height:100})
  .resize(265).webp({quality:82}).toFile("public/tidefall/vast/bridge.webp");
// Only the stag's five running cels are used in the open world. Keep
// sheet coordinates identical to the shore for the shared Blood output.
await sharp("art/tidefall/work.png").resize(460).webp({quality:73}).toFile("public/tidefall/vast/game.webp");
await sharp("art/tidefall/verge.png").resize(520).webp({quality:75,alphaQuality:65}).toFile("public/tidefall/vast/verge.webp");
// Retain the two dock cells' original UVs, discard the unused parts.
const dock=await sharp("art/tidefall/farm.png").extract({left:0,top:850,width:1254,height:404})
  .extend({top:850,left:0,bottom:0,right:0,background:"#0000"}).png().toBuffer();
await sharp(dock).resize(600)
  .webp({quality:79}).toFile("public/tidefall/vast/dock.webp");
