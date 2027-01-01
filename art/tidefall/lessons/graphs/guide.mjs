import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
const pts=[[534,88],[366,113],[311,262],[380,397],[548,405],[686,307],[688,148]]
const points=pts.map(p=>p.join(',')).join(' ')
const drawing=Buffer.from(`<svg width="1050" height="1650" viewBox="237.5 -162.5 525 825" xmlns="http://www.w3.org/2000/svg">
<rect x="230" y="-170" width="540" height="850" fill="#c46a36"/>
<path d="M220 342L300 366 405 397 430 297 578 277 648 319 685 339 780 280V690H220Z" fill="#0266a1"/>
<path d="M423 159L533 144 607 191 603 276 450 282 386 241Z" fill="#225052"/>
${[["#503641",50],["#ecc580",44],["#fff4cb",35]].map(([fill,w])=>`<polygon points="${points}" stroke="${fill}" stroke-linejoin="round" stroke-width="${w}" fill="none"/>${pts.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="${w*.48+23}" ry="${w*.48+16}" fill="${fill}"/>`).join('')}`).join('')}
<g fill="#fef5d5" stroke="#43273e" stroke-width="2">
<path d="M460 33V-42H601V33Z M480 12H581V-20H480Z" fill="#d54324" fill-rule="evenodd"/>
<path d="M287 74L305 43H386L381 75Z" fill="#e52c43"/>
<path d="M301 74L316 43M330 74L341 43M355 74L363 43" stroke="#fff8cf" stroke-width="10"/>
<circle cx="672" cy="84" r="28" fill="#03c3d8"/>
<path d="M365 215V266H427V215L397 190Z"/>
<path d="M377 217V266M390 217V266M403 217V266M416 217V266"/>
<path d="M596 312V251H654V312H637V273H613V312Z" fill="#df922c"/>
<path d="M405 369V297L359 330H423L405 297" fill="#d77319"/>
<path d="M573 482L582 417H601L610 482Z M576 417L591 399 607 417Z"/>
</g></svg>`)
await sharp(drawing).png().toFile(root+'guide.png')
await sharp(drawing).resize(378).jpeg().toFile(process.argv[2]+'/first.jpg')
