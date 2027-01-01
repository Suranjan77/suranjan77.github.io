import sharp from "sharp"
const sheet = (w,h,show,phone)=>{
const g=w/4,b=h*.76,u=phone?29:39
let s='<rect width="100%" height="100%" fill="#181242"/><circle cx="'+(.25*w)+'" cy="56" r="42" fill="#baf3ff"/><path d="M0 96 L'+w+' 116 V'+h+' H0" fill="#315eba"/><path d="M0 170 L'+w+' 124 V'+h+' H0" fill="#0a1b40"/>'
for (const [i,n] of [0,4,2,3].entries()){
 const x=g*(i+.5),y=b-n*u
 if(i===2||show&&i!==0){
 for(let j=0;j<n;j++)s+='<rect x="'+(x-g*.48)+'" y="'+(b-u*(j+1))+'" width="'+g*.96+'" height="'+u+'" rx="10" fill="#353472" stroke="#82ddd7" stroke-width="4"/>'
 if(i===2)s+='<path fill="#ff531a" d="M'+x+' '+y+' l-24 0 15 -64 18 -12 10 76z"/><circle cx="'+(x-26)+'" cy="'+(y-24)+'" r="11" fill="gold"/><ellipse cx="'+(x+29)+'" cy="'+(y-10)+'" rx="16" ry="10" fill="ivory"/>'
 }else for(let j=0;j<7;j++)s+='<ellipse cx="'+(x+Math.sin(j*5)*g*.19)+'" cy="'+(b-21-j*18)+'" rx="'+(g*.6)+'" ry="49" fill="#97bcff" opacity="0.42"/>'
 s+='<rect x="'+(x-34)+'" y="'+(b+11)+'" width="68" height="36" fill="#120e23" stroke="'+(i===1||i===3?'gold':'#87abd0')+'"/><text x="'+x+'" y="'+(b+36)+'" text-anchor="middle" font-size="20" fill="white">'+'ABCD'[i]+' '+(i===2||show&&i!==0?n:'?')+'</text>'
}
return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+s+'</svg>')
}
await sharp({create:{width:1370,height:1010,channels:3,background:'#000'}}).composite([0,1].flatMap(i=>[ {input:sheet(1000,500,i,false),left:0,top:510*i},{input:sheet(360,412,i,true),left:1010,top:510*i}])).jpeg().toFile(process.argv[2])