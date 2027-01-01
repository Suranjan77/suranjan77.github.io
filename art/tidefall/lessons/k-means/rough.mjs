import sharp from 'sharp'
import {photo,choose,oneRound} from '../../../../src/viz/classical-ml/k-means/model.ts'
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1360" height="1060">'
let c=[{r:70,b:225},{r:150,b:225},{r:235,b:30}]
const dye=({r,b})=>'rgb('+r+','+(r+b)/2+','+b+')'
for(let row=0;row<2;row++){
for(const phone of [false,true]){
let p=choose(photo,c),x=r=>phone?32+296*r/255:350+606*r/255,y=b=>phone?490-253*b/255:449-392*b/255
svg+='<g transform="translate('+(phone?1000:0)+','+530*row+')"><rect width="'+(phone?360:1000)+'" height="528" fill="#779335"/><path fill="#31517c" d="M0 0H1000V40L721 10 415 70 270 30 0 95Z"/>'
const w=phone?11:16,X=phone?92:21,Y=phone?14:125
svg+='<rect x="'+(X-14)+'" y="'+(Y-9)+'" width="'+(16*w+28)+'" height="'+(w*10+52)+'" fill="#753423"/>'
photo.forEach((q,i)=>svg+='<rect x="'+(X+i%16*w)+'" y="'+(Y+Math.floor(i/16)*w)+'" width="'+w+'" height="'+w+'" fill="'+dye(c[p[i]])+'"/>')
photo.forEach((q,i)=>svg+='<path d="M'+x(q.r)+' '+y(q.b)+' L'+x(c[p[i]].r)+' '+y(c[p[i]].b)+'" stroke="#ffedab" opacity=".5"/>')
for(const q of photo)svg+='<ellipse fill="'+dye(q)+'" stroke="#fff3be" cx="'+x(q.r)+'" cy="'+y(q.b)+'" rx="'+(phone?6:10)+'" ry="'+(phone?4:7)+'"/>'
for(const q of c)svg+='<path d="M'+x(q.r)+' '+y(q.b)+'l-20 -4 6 -40 18 -8 13 36Z" fill="'+dye(q)+'" stroke="#321928" stroke-width="3"/>'
svg+='</g>'
}
c=oneRound(photo,c)
}
await sharp(Buffer.from(svg+'</svg>')).jpeg().toFile(process.argv[2])