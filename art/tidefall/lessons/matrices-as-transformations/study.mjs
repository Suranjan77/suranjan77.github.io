// Registration study for the two copies of the red displacement. No caption layer.
import sharp from 'sharp'
function sketch(x,y,phone,rise){
 const w=phone?360:1000,h=500,u=Math.min(phone?72:165,(phone?165:181)/(1+2*rise))
 return `<svg x="${x}" y="${y}" width="${w}" height="${h}">
 <rect width="100%" height="100%" fill="#844322"/>
 <path fill="#28cadf" d="M0 0H1000V51H0Z"/><path stroke="#502238" stroke-width="15" d="M0 53H1000 M80 0V53M300 0V53M610 0V53M880 0V53"/>
 <g transform="translate(${w/2},250)"><g transform="scale(${u})" stroke-width=".025">
 <path d="M-2 -1H2V1H-2Z" fill="none" stroke="white" stroke-dasharray=".08 .04"/>
 <g transform="skewY(${-Math.atan(rise)*180/Math.PI})">
 <path d="M-2 -1H2V1H-2Z" fill="#067e89" stroke="orange"/>
 <path fill="#ffd367" d="M0 0V-1H1V0Z"/>
 <path d="M-2 0H2 M-1 -1V1M0 -1V1M1 -1V1" fill="none" stroke="#fff"/>
 <path fill="ivory" d="M-1.85 -.1L-1.3 0L-1.62 -.82L-.82 0L-.53 -.51L-.2 -.41L-.51 -.37L-.78 .27L-1.45 .14Z"/>
 <path stroke="#e11919" stroke-width=".085" d="M0 0H2"/>
 <path stroke="#00ef87" stroke-width=".085" d="M0 0V-1M2 0V-1"/>
 </g></g>
 <circle r="13" fill="#fe311a" stroke="gold" cx="${u}" cy="${-rise*u}"/>
 <path fill="#0ec45a" stroke="gold" transform="translate(0,${-u})" d="M0 -15L15 0L0 15L-15 0Z"/>
 <path fill="gold" transform="translate(${2*u},${-(1+2*rise)*u})" d="M0 -21L5 -6L21 -6L8 4L13 20L0 10L-13 20L-8 4L-21 -6L-5 -6Z"/>
 </g></svg>`
}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1370" height="1010">${[0,1].map(i=>sketch(0,i*510,false,i)+sketch(1010,i*510,true,i)).join('')}</svg>`)).jpeg().toFile(process.argv[2])