import sharp from "sharp"
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="'+c+'" stroke="#321b26" stroke-width="3"/>'
const oval=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'" stroke="#542539" stroke-width="4"/>'
const sketch=(p,m)=>{
 const x=p?180:665,y=p?165:263,r=p?139:259,t=p?99:142,k=p?.56:1
 const mill=p?147:192, dial=p?313:155,base=p?390:265
 let a=oval(x,y+18,r+43*k,t+28*k,'#743020')+oval(x,y,r+44*k,t+20*k,'#985636')+oval(x,y,r-24*k,t-18*k,'#18363d')
 a+=rect(x-16,y-128,32,142,'#a6702d')+oval(x,y-t-31*k,r+30*k,58*k,'#bf3330')
 for(let i of [5,4,6,3,7,2,8,9,1,0]){
 let c=Math.cos(i*Math.PI/5),u=x+Math.sin(i*Math.PI/5)*r,v=y+t*c,s=k*(.82+.18*c)
 a+=rect(u-56*s,v-22*s,112*s,44*s,'#248080')+oval(u,v,17*s,17*s,'#ffc043')
 let n=(m?[2,1,0,2,2,0,0,2,2,1]:[8,0,1,0,0,0,1,0,1,1])[i]
 for(let j=0;j<n;j++)a+=rect(u-41*s,v-(49+26*j)*s,82*s,27*s,['#eeb045','#1bc49e','#d95b34'][j%3])
 }
 let d=p?59:82
 a+=rect(mill-d*2.23,base-52,d*4.46,130,'#875334')
 for(let i=-1.5;i<2;i++)a+=rect(mill+i*d-d*.4,base-24,d*.8,48,'#f7cb76')+rect(mill+i*d-d*.44,base+32,d*.88,30,'#26273d')
 return a+oval(dial,p?400:391,p?34:69,p?34:69,'#c3241f')
}
let a='<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1100"><rect width="100%" height="100%" fill="#ba7845"/>'
for(let i=0;i<2;i++)for(let p=0;p<2;p++)a+='<g transform="translate('+(p?1060:30)+' '+(550*i+20)+')">'+sketch(p,i)+'</g>'
await sharp(Buffer.from(a+'</svg>')).jpeg().toFile(process.argv[2]+'/first.jpg')