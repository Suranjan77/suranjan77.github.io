import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const guide=async(name,width,height,fromX,fromY,w,h,left,top)=>{
 const piece=await sharp("pass.png").extract({left:fromX,top:fromY,width:w,height:h}).png().toBuffer()
 await sharp({create:{width,height,channels:3,background:'#fe12a4'}}).composite([{input:piece,left,top}]).png().toFile(name+'-guide.png')
}
await guide('north',1672,941,0,0,1672,770,0,171)
await guide('west',941,1672,230,0,107,745,834,197)
await guide('east',941,1672,1335,0,130,745,0,197)
await guide('south',1672,941,144,508,1384,200,144,0)
