import sharp from "sharp"
import {fileURLToPath} from "node:url"
process.chdir(fileURLToPath(new URL(".",import.meta.url)))
const paper=(width,height)=>sharp({create:{width,height,channels:3,background:"#ff00a0"}})
const strip=(name, left,top,width,height)=>sharp(name+".png").extract({left,top,width,height}).png().toBuffer()
if(process.argv[2]==='south'){
 await paper(1672,941).composite([{input:await strip("north",0,579,1672,362),top:0,left:0}]).png().toFile("southGuide.png")
}else{
 const top=await sharp('north.png').extend({top:100,extendWith:"mirror"}).png().toBuffer()
 await paper(1672,1620).composite([{input:top,left:0,top:0},{input:await strip('south',0,282,1672,659),left:0,top:961}]).png().toFile("middle.png")
 for(const side of ["west","east"])await paper(941,1672).composite([{input:await strip("middle",side==="west"?0:1335,0,337,1620),left:side==="west"?604:0,top:26}]).png().toFile(side+"Guide.png")
}