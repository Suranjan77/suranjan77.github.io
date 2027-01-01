import sharp from "sharp";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#${fill}"/>`;
const path=(d,c)=>`<path d="${d}" fill="#${c}"/>`;
const svg=s=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2880" height="1620" viewBox="-220 -155 1440 810">${s}</svg>`);
let s=rect(-220,-155,1440,810,"069c93")+rect(-220,-155,1440,149,"43bcfc")+path("M-220 -36 L-97 -119 36 -46 120 -22 384 -4H-220M660 -6 L940 -49 1031 -34 1160 -112 1220 -50 V-5Z","21658a");
s+=path("M-220 -10 L-122 -6 46 355 110 655H-220Z","a65c38");
const decks=[99,211,323,436], cols=["ce3d23","0677ac","329663"];
for(const [j,y] of decks.entries()){
 if(j===3){s+=rect(-220,379,1440,276,"b66632");break}
 const end=1010+j*42,left=-12-j*33;
 s+=path(`M${left} ${y-19}L${end+15} ${y-19}l-55 58H${left+43}Z`,"10334a");
 s+=path(`M${left} ${y-28}L${end+15} ${y-28}l-50 59H${left+40}Z`,cols[j]);
 s+=rect(left+16,y-27,end-left-34,39,"cc8a49")+rect(left+18,y+11,end-left-38,5,"ffca6b");
 s+=rect(end-15,y-88,5,82,"583229")+path(`M${end-13} ${y-88}l82 -9 -27 26 -55 5Z`,cols[j]);
}
for(const [n,x] of [-156,-83,-11,1070,1150].entries())s+=rect(x,411-n*14,34,260,"503634");
await sharp(svg(s)).png().toFile("guide.png");
for(const [id,left,top] of [["nw",0,0],["ne",1344,0],["sw",0,596],["se",1344,596]])await sharp("guide.png").extract({left,top,width:1536,height:1024}).png().toFile(id+"-key.png");
for(const [j,y] of decks.entries()){
 if(j<3)s+=rect(800,y-57,150,60,"153348")+rect(145,y-75,26,75,"dc3621");
 for(const [i,v] of [...["24781536","12387456","24135768","47281536"][j]].entries()){
 const x=495+(i-3.5)*73,h=24+5*v;
 s+=rect(x-27,y-h,54,h,"3c2140")+rect(x-25,y-h+2,50,h-4,["ffa923","c94d23","4abba3","bf4686","e89432","649a2e","376fbb","ba2627"][v-1]);
 }
}
await sharp(svg(s)).resize(1440).jpeg().toFile(process.argv[2]+"/first.jpg");