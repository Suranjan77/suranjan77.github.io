import sharp from "sharp";
import {error, replay, methods, bottom} from "../../../../src/viz/calculus/gradient-descent-optimisers/experiment.ts";
let content='<rect width="1440" height="810" fill="#319ad4"/><path fill="#604a9a" d="M0 250L300 50 490 157 650 80 924 184 1100 63 1440 230V500H0"/><path fill="#bbf1ff" d="M0 175L820 319 1440 180V810H0"/>';
for(const phone of [false,true]){
const [zero,unit,base,lift,lane,k]=phone?[103,21.4,195,20,101,.54]:[180,69,227,34,105,1]
content+='<g transform="translate('+(phone?'1060 300':'220 155')+')">';
if(phone)content+='<rect width="360" height="450" fill="#94d0f5"/>';
for(const [i,method] of methods.entries()){
 const y=x=>base+lane*i-lift*error(x), x=t=>zero+unit*t,c=['#cb2806','#194cc0','#138048'][i];
 const line=Array.from({length:221},(_,n)=>x(n/20)+','+y(n/20)).join(' ');
 content+='<polyline fill="none" stroke="#4683c0" stroke-width="48" points="'+line+'"/><polyline fill="none" stroke="snow" stroke-width="35" points="'+line+'"/>';
 content+='<rect x="5" y="'+(y(.4)-47)+'" width="'+(zero-33)+'" height="44" fill="'+c+'"/><rect x="'+x(bottom-.45)+'" y="'+(y(bottom)-16)+'" width="'+(.9*unit)+'" height="34" fill="orange"/>';
 const run=replay(method,10,.4);
 for(const {at:t} of run)content+='<circle cx="'+x(t)+'" cy="'+(y(t)+9)+'" fill="'+c+'" r="'+(4*k)+'"/>';
 const t=run.at(-1).at;
 content+='<g transform="translate('+x(t)+' '+y(t)+') scale('+k+')" fill="'+c+'"><rect x="-40" width="80" height="10" y="-10"/><circle r="16" cy="-46"/><rect x="-15" width="30" height="25" y="-33"/></g>';
}
content+='</g>';
}
await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="810">'+content+'</svg>')).jpeg().toFile(process.argv[2]);
