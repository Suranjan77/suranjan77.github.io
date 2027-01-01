import sharp from "sharp";
const proof=process.argv[2];
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
for(const phone of [false,true]){
const pos=i=>phone?[80+i*11,47+61*i]:[215+190*i,200-36*Math.sin(i*1.3)]
const boat=([x,y],k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-60 -11Q0 -29 60 -11Q52 36 -51 15Z" fill="#b34325" stroke="#faca64" stroke-width="3"/><path fill="#ffdd80" d="M-34 -26Q-17 -30 0 -20 Q17 -30 34 -26V3L0 9 -34 3Z"/></g>`;
const k=phone?.55:1,w=phone?360:1440,h=phone?500:810;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${phone?'0 0 360 500':'-220 -155 1440 810'}"><defs><linearGradient id="night" x2="1" y2=".2"><stop stop-color="#043f45"/><stop offset=".52" stop-color="#161340"/><stop offset="1" stop-color="#085559"/></linearGradient></defs><path fill="url(#night)" d="M-220 -155h1440v810H-220Z"/>
${phone?'':repeat(2,i=>`<g transform="translate(${i?1000:0} 0) scale(${i?1:-1} 1)"><path d="M-45 -155Q70 200 0 650H220V-155Z" fill="#154c36"/>${repeat(3,j=>`<g transform="translate(${j*21} ${-80+j*262})"><path d="M-50 0L70 -80 200 -30V96L-48 66Z" fill="#632b32"/>${repeat(5,n=>`<rect x="${-35+39*n}" y="4" width="24" height="39" fill="#ffb736"/>`)}${repeat(17,n=>`<path stroke="#ffc438" stroke-width="3" d="M${-35+Math.sin(n)*34} ${80+n*7}h40"/>`)} </g>`)} </g>`)}
<path fill="#6c3722" stroke="#fda" d="M${phone?12:180} 445h${phone?336:640}v220H0Z"/>
${repeat(3,i=>boat([phone?65+115*i:320+180*i,402],k))}
<polyline fill="none" stroke="#ffad3e" stroke-width="4" points="${repeat(4,i=>pos(i)+' ')}"/>${repeat(4,i=>boat(pos(i),k))}
<circle cx="${pos(3)[0]+(phone?65:0)}" cy="${pos(3)[1]-(phone?0:74)}" r="${22*k}" fill="#fff456"/></svg>`;
await sharp(Buffer.from(svg)).jpeg().toFile(proof+'/'+(phone?'small':'first')+'.jpg')
}