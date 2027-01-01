import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const study=sharp('study.png')
for(const side of ['nw','ne','sw','se']){
  await study.clone().extract({left:side[1]==='w'?0:701,top:side[0]==='n'?0:394,width:971,height:547}).png().toFile(side+'-guide.png')
}
const design=Array.from("low low lower", (s,i)=>{
 const x=500+(i-6)*65,y=111+51*(1-((x-500)/510)**2)
 return '<circle cx="'+x+'" cy="'+y+'" r="26" stroke="#441207" stroke-width="3" fill="'+({l:'#ff9f05',o:'#07bcab',w:'#f04c23',' ':'#ebd4a1'}[s]||'#d668cc')+'"/>'+(s==='l'?'<path d="M'+(x-16)+' '+(y-27)+'q0 -22 30 -20l43 3q20 0 20 23" stroke="#ff3431" stroke-width="6" fill="none"/>':'')
}).join('')
const ink='<svg width="1672" height="941" viewBox="-220 -155 1440 810"><path d="M-44 90 Q500 240 1044 90 M5 313H995" stroke="#ffb953" fill="none" stroke-width="6"/>'+design+Array.from({length:6},(_,i)=>'<rect x="'+(140+i*130)+'" y="316" width="'+(68-8*i)+'" height="80" rx="18" fill="#d11530" stroke="#ffb33a" stroke-width="5"/>').join('')+'</svg>'
await study.composite([{input:Buffer.from(ink)}]).jpeg().toFile(process.argv[2])