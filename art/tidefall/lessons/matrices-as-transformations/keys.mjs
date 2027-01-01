import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for (const [i,name] of ['door','window','bench','silk'].entries())
 await sharp('loft.png').extract({left:i%2?780:0,top:i>=2?346:0,width:892,height:595}).png().toFile(name+'-key.png')