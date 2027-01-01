// Mask the inlets before applying fx 31. Blue glass and tiles stay on the dry plate.
import sharp from "sharp"
import {fileURLToPath} from "node:url"
const home=fileURLToPath(new URL(".",import.meta.url))
const coast = `M0 0H255L237 36 326 74 306 111 266 155 245 184 283 201 267 230 313 270 345 284 360 296 347 345 376 369 305 431 321 453 304 473 312 503 364 532 300 603 368 635 415 661 516 654 593 664 645 638 671 618 691 647 727 676 707 702 774 733 850 729 916 702 995 654 1044 602 1020 550 1024 498 1132 447 1076 422 1216 365 1267 334 1347 283 1318 219 1294 199 1392 173 1380 139 1299 129 1290 158 1248 90 1203 73 1255 40 1268 0H1440V810H0V583L128 535 181 557 226 530 201 506 157 493 145 449 130 415 90 357 129 326 98 283 97 235 195 168 164 95 73 71 0 88Z`
export async function water(){
 const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2880" height="1620" viewBox="0 0 1440 810"><path fill="white" d="${coast}"/></svg>`)
 const wires=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2880" height="1620"><path stroke="white" stroke-width="52" d="M216 846L763 550"/></svg>`)
 // Match the plate shader's 13% lift, then feather strictly INWARD.
 // Even on a high wave the dry side gets no light from the sheet.
 const cut=await sharp(mask).composite([{input:wires,blend:'dest-out'}]).png().toBuffer()
 const edge=await sharp(cut).blur(13).png().toBuffer()
 return sharp(home+"plate.png").linear(1.13).composite([
   {input:cut,blend:'dest-in'}, {input:edge,blend:'dest-in'}, {input:edge,blend:'dest-in'},
   {input:edge,blend:'dest-in'}, {input:edge,blend:'dest-in'}
 ])
}
