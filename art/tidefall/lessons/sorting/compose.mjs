// node art/tidefall/lessons/sorting/compose.mjs [scratch directory]
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const out = "../../../../public/tidefall/scenes/sorting/", scratch = process.argv[2];
const [nw, ne, sw, se] = await Promise.all(["nw", "ne", "sw", "se"].map(n => sharp(n+".png").removeAlpha().raw().toBuffer()));
const width = 2880, height = 1620, raw = {width, height, channels:3};
const plate = Buffer.alloc(width*height*3);
const smooth = x => (x=Math.max(0,Math.min(1,x)), x*x*(3-2*x));
const mix = (x,y,t) => Math.round(x+(y-x)*t);
// Register each hull separately. Take up the few extra scanlines among the waves.
// Horizon and deck edges are much less forgiving than foam.
for (let y=0; y<height; y++) {
  const west = y<988 ? nw : sw, east = y<976 ? ne : se;
  const wy = y-(west===nw?0:730);
  const ey = y + Math.round(-24*smooth(y/190)+41*smooth((y-299)/118)+12*smooth((y-573)/62)+3*smooth((y-790)/52)-32*(y>=1010?1:0))-(east===ne?0:730);
  const seam = y<300 ? 1426 : y<1025 ? 1456 : 1440;
  const span = y<300 ? 41 : y<1025 ? 58 : 85;
  for(let x=0; x<width; x++){
    const a=(wy*1536+x)*3, b=(ey*1536+x-1344)*3;
    const t=smooth(.5+(x-seam)/(2*span));
    for(let c=0;c<3;c++) {
      // A strip of open water between the two nearest hulls fills the
      // gap below the green ferry. Leave the foreground posts untouched.
      const sea = smooth((y-994)/14)*smooth((1043-y)/14)*smooth((2595-x)/45);
      const water = sea ? mix(east[b+c],ne[((y-194)*1536+x-1344)*3+c],sea) : east[b+c];
      const wave = y>=966 && y<1010 && x>2520 ? mix(water,se[((y-730)*1536+x-1344)*3+c],smooth((x-2520)/68)*smooth((y-966)/12)) : water;
      plate[(y*width+x)*3+c]=!t?west[a+c]:t===1?wave:mix(west[a+c],wave,t);
    }
  }
}

// The original four panels are the source for both the quayside and the
// moving cutouts. The second painting supplies water and sky behind them.
const source=Buffer.from(plate);
const clear=await sharp("wind.png").resize(width,height,{fit:"fill"}).raw().toBuffer();
const birds=[[660,26,125,107],[1470,14,135,154],[1730,120,108,95],[994,161,90,40],[1126,130,62,26],[1361,201,56,39],[1980,80,80,62],[2118,102,85,65]];
const skyEdge=x=>Math.min(248,88+(x-432)*.22,114+(2530-x)*.19);
for(let y=0;y<1226;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*3;
  let t=0, at=i;
  if(y<300 && x>430 && x<2530) {
    t=smooth((skyEdge(x)-y)/28)*smooth((x-430)/240)*smooth((2530-x)/290);
    if(x>1280&&x<1850)t=Math.max(t,smooth((277-y)/28)*smooth((x-1280)/90)*smooth((1850-x)/90));
  }
  // Interleave patches of fine brushwork in the newly exposed sea.
  if(y>=305&&y<520*2){
    const quay=y<386?455:y<500?452-(y-386)*1.16:y<670?358-(y-500)*.175:328+(y-670)*.15;
    let water=smooth((x-quay)/9)*smooth((y-306)/15)*smooth((1041-y)/10);
    if(x>2580&&y>1010)water=0;
    if(y>=465&&y<510&&x<380)water=smooth((x-357)/8);
    const tie=y<570?[316,500,-.08,360]:y<813?[290,655,.32,327]:[292,887,.32,351];
    const [post,base,slope,bank]=tie;
    const distance=Math.abs(y-base-(x-post)*slope);
    if(distance<19&&x>post&&x<bank+35){
      const py=y-36,offset=(py*width+x+(y<570?9:y<813?6:-6))*3;
      const mask=smooth((19-distance)/6)*smooth((x-post)/6);
      if(x<bank){
        for(let c=0;c<3;c++)plate[i+c]=mix(source[i+c],source[offset+c],mask);
        water=0;
      }else { water=Math.max(water,mask); at=i+210*3; }
    }
    if(water>0){
      const k=((324+(y%104))*width+484+((x+Math.floor(y/104)*331)%1870))*3;
      for(let c=0;c<3;c++)plate[i+c]=mix(source[i+c],mix(clear[at+c],source[k+c],.36*smooth(Math.min(y%104,104-y%104)/13)*smooth(Math.min((x+Math.floor(y/104)*331)%1870,1870-(x+Math.floor(y/104)*331)%1870)/40)),water);
    }
  }
  if(x>=324 && x<623 && y>70 && y<310) {
    const edge=Math.min(216+.32*(x-324)+.11*Math.max(x-370,0),275);
    const feather=smooth((623-x)/110)*smooth((y-79)/53)*smooth((edge+13-y)/14);
    t=Math.max(t,feather);
    at=(y*width+x+11)*3;
  }
  if(x>397&&x<530&&y>239&&y<370){
    const edge=298+.50*(x-397);
    if(y<313)t=Math.max(t,smooth((522-x)/57)*smooth((y-239)/20)*smooth((edge+9-y)/9));
    else if(y<edge+10&&x<472&&x>416)t=smooth((edge+10-y)/8)*smooth((472-x)/9)*smooth((335-y)/13);
    at=(y*width+x+18)*3;
  }
  if(x>435&&x<468&&y>332&&y<345) {t=1; at=i+180;}
  if(t) for(let c=0;c<3;c++)plate[i+c]=mix(source[i+c],clear[at+c],t);
  // Lift the lamp off its bracket and continue the wet boards behind it.
  if(x>=2499&&x<=2575&&y>=1098&&y<=1224)
    for(let c=0;c<3;c++)plate[i+c]=mix(source[i+c],source[i+c-342],smooth((x-2499)/6)*smooth((2576-x)/5));
}

for (let quality=81;quality>=70;quality-=2) {
  const r=await sharp(plate,{raw}).webp({quality,effort:5,smartSubsample:true}).toFile(out+"plate.webp");
  console.log(quality,r.size);
  if(r.size<1500000)break;
}
const sheet = [], cels = {};
async function place(file, name, [left,top,width,height], x,y,w,h,loop) {
  const rgba = await sharp(file+".png").extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
  for(let i=3;i<rgba.length;i+=4)rgba[i]=Math.round(smooth((rgba[i]-25)/197)*255);
  const input=await sharp(rgba,{raw:{width,height,channels:4}}).resize(w,h,{fit:"fill"}).png().toBuffer();
  sheet.push({input,left:x,top:y});
  cels[name]={rect:[x,y,w,h],foot:[w/2,h-2],...loop};
}
const crates = [[45,44,319,196],[399,39,312,201],[749,27,316,213],[1100,16,310,224],
  [44,280,315,321],[398,272,311,329],[750,262,312,339],[1100,253,310,348]];
for(const [i,r] of crates.entries()) {
  const w=100+i*5,h=72+11*i;
  await place("goods","crate"+(i+1),r,20+i*160,16,w,h,{loop:[Math.round(w*.51),Math.round(25*h/r[3])]});
}
for(const [i,r] of [[14,646,348,390],[370,625,374,411],[747,622,370,414]].entries())
  await place("goods","crew"+i,r,16+i*206,190,184,210);
await place("goods","hook",[1207,637,157,391],646,190,66,162);
await place("rig","tower",[1119,8,385,757],753,190,112,218);
await place("rig","wheel",[1196,782,225,232],905,190,86,88,{foot:[43,44]});
await place("rig","slate",[35,242,1052,628],16,432,370,190);

// Matte in original pixel coordinates. The mast and the pennant have
// separate silhouettes so there is no flag left behind on a moving pole.
async function cut(name,[x,y,w,h],left,top,foot,outline,alpha) {
  const mask=outline?await sharp(Buffer.from(`<svg width="${w}" height="${h}"><path fill="white" transform="translate(${-x} ${-y})" d="${outline}"/></svg>`)).ensureAlpha().raw().toBuffer():null;
  const bytes=Buffer.alloc(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const f=((j+y)*width+i+x)*3, d=(j*w+i)*4, r=source[f],g=source[f+1],b=source[f+2];
    bytes[d]=r;bytes[d+1]=g;bytes[d+2]=b;
    bytes[d+3]=Math.round((mask?mask[d+3]:255)*(alpha?alpha(r,g,b,x+i,y+j,i,j):1));
  }
  sheet.push({input:await sharp(bytes,{raw:{width:w,height:h,channels:4}}).png().toBuffer(),left,top});
  cels[name]={rect:[left,top,w,h],foot};
}
const hulls=[
  [380,312,2180,260,496,"M390 445 L2415 440 L2412 328 Q2418 314 2426 327 L2429 440 L2447 444 L2444 386 L2554 380 L2554 443 L2504 441 Q2460 558 2330 561 L455 563 L413 492 L389 470 Z",2415,2426,2441,440],
  [360,508,2302,275,704,"M365 647 L2511 646 L2509 521 Q2516 508 2523 521 L2525 648 L2544 651 L2543 596 L2648 590 L2648 650 L2602 650 Q2560 777 2396 770 L431 776 L380 698 L365 676 Z",2510,2523,2540,644],
  [368,722,2370,282,924,"M374 863 L2588 864 L2587 736 Q2594 722 2600 734 L2601 864 L2622 868 L2620 811 L2724 802 L2724 869 L2674 859 Q2649 995 2488 993 L449 998 L390 929 L374 892 Z",2588,2601,2619,861],
];
for(const [i,[x,y,w,h,deck,path,mast,edge,bow,top]] of hulls.entries()){
  await cut("boat"+i,[x,y,w,h],16,660+i*300,[1440-x,deck-y],path,(r,g,b,X,Y)=>{
    if(X>=bow&&Y<top+15) return smooth((r-b+21)/38);
    if(X>edge&&Y<top)return 0;
    if(Y>deck+21&&(X<x+102||X>mast))return 1-smooth((Math.min(b,g)-r-8)/39);
    return 1;
  });
}
const flags=[
 [2425,310,310,72,"M2425 329 C2530 324 2542 303 2624 317 Q2662 323 2730 320 L2624 341 L2731 355 Q2660 370 2590 360 C2528 350 2505 378 2425 377 Z"],
 [2522,495,311,98,"M2522 526 C2638 513 2663 508 2720 506 L2826 501 L2717 542 L2826 549 Q2780 558 2712 573 Q2653 553 2522 591 Z"],
 [2599,720,281,90,"M2599 738 C2697 734 2725 716 2793 726 L2878 730 L2774 750 L2878 775 L2772 776 C2701 763 2662 805 2599 805 Z"]];
for(const [i,[x,y,w,h,path]] of flags.entries())await cut("flag"+i,[x,y,w,h],16+i*338,1570,[0,[42,63,51][i]],path);
await cut("lamp",[2501,1090,75,135],1019,1570,[36,3],"M2533 1093 L2542 1093 L2545 1103 L2553 1108 L2551 1122 L2573 1136 L2573 1146 L2566 1150 L2568 1196 L2571 1207 L2555 1217 L2534 1222 L2507 1211 L2509 1195 L2511 1147 L2504 1140 L2521 1124 L2524 1107 L2533 1102 Z");
await cut("gull",birds[0],1120,1570,[65,67],null,(r,g,b)=>smooth((r-b+90)/73));
await cut("tern",birds[2],1260,1570,[55,60],null,(r,g,b)=>smooth((r-b+87)/72));
await cut("crest",[2662,589,214,140],1384,1570,[97,86],null,(r,g,b,x,y,i,j)=>smooth((r-55)/123)*smooth(Math.min(i,214-i,j,140-j)/15));
await cut("port",[323,128,190,136],1610,1570,[0,47],"M323 128 L419 151 L418 156 L339 139 Q483 189 509 205 Q498 232 451 211 L374 189 L480 262 Q415 231 388 224 L323 216 Z",(r,g,b)=>smooth((r-48)/90));
for(let i=0;i<3;i++){
  const x=[493,1094,1825][i],w=[595,708,636][i];
  await cut("cloud"+i,[x,0,w,238],18+770*i,1735,[w/2,120],null,(r,g,b,X,Y,j)=>
    smooth((r-38)/178)*smooth((skyEdge(X)-Y)/39)*smooth(Math.min(j,w-j)/67)*
    (birds.some(([u,v,a,b])=>X>=u&&X<u+a&&Y>=v&&Y<v+b)?0:Math.min(1,...birds.map(([u,v,a,b])=>smooth(Math.max(u-X,X-u-a,v-Y,Y-v-b)/36)))));
}
for(let i=0;i<3;i++)for(let j=0;j<2;j++){
  const w=[106,129,104][i]+j*9;
  await place("offwatch",(j?"cheer":"rest")+i,[[157,0,270,485],[595,0,310,485],[1104,0,260,485],[150,490,290,534],[574,490,346,534],[1093,490,273,534]][i+j*3],1330+164*i,18+j*255,w,199+j*22);
}
// Split each operator at the belt. The hands remain on the lever as
// the shoulders rotate. Rebuild the handle between grip and ratchet.
for(let i=0;i<3;i++){
  const n=sheet.findIndex(s=>s.top===190&&s.left===16+i*206);
  const pix=await sharp(sheet[n].input).ensureAlpha().raw().toBuffer();
  sheet.splice(n,1); delete cels["crew"+i];
  const grip=[[166,104],[163,114],[164,113]][i], hip=[[91,94],[93,107],[82,96]][i];
  for(let part=0;part<3;part++){
    if(part===2&&i===1)continue;
    const rgba=Buffer.from(pix);
    for(let y=0;y<210;y++)for(let x=0;x<184;x++){
      const p=(y*184+x)*4, scarf=i===0?x<79&&y<41&&rgba[p]>rgba[p+1]*1.48&&rgba[p]>80:i===2&&x<94&&y<73&&(y<51||x<82-(y-51)*1.35);
      const hardware=(x>=(i===0?124:i===1?118:123)&&y>=(i===0?167:170))||(x>=(i===0?140:136)&&y>grip[1]+14);
      const belt=hip[1]+.31*(x-hip[0]);
      if((part===1&&x>115&&y<138)||hardware||(part===2?!scarf:scarf||(part===0?y>belt+9:y<belt-6)))rgba[p+3]=0;
    }
    const name=["pull","boots","silk"][part]+i;
    const input=await sharp(rgba,{raw:{width:184,height:210,channels:4}}).png().toBuffer();
    const left=1840+i*205,top=14+part*215;
    sheet.push({input,left,top});
    cels[name]={rect:[left,top,184,210],foot:part===2?(i===0?[79,28]:[94,46]):hip,loop:grip,mast:i===0?[79,28]:[94,46]};
  }
}

const atlas=sharp({create:{width:2520,height:1990,channels:4,background:"#0000"}}).composite(sheet);
console.log(await atlas.clone().webp({quality:89,alphaQuality:100,smartSubsample:true}).toFile(out+"cels.webp"));
writeFileSync(out+"cels.json",JSON.stringify(cels,null,2)+"\n");
if (scratch) {
  await sharp(out+"plate.webp").resize(1440).png().toFile(scratch+"/plate.png");
  await sharp(out+"plate.webp").extract({left:1180,top:0,width:520,height:1620}).png().toFile(scratch+"/join.png");
  await sharp(out+"cels.webp").flatten({background:"#35737a"}).png().toFile(scratch+"/parts.png");
}