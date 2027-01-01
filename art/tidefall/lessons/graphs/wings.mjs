import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
for(const side of ['west','east']) {
 const west=side==='west',width=138
 const edge=await sharp(root+'town.png').extract({left:west?0:984-width,top:52,width,height:1448}).png().toBuffer()
 await sharp({create:{width:1086,height:1448,channels:3,background:'#f200ae'}}).composite([{input:edge,top:0,left:west?948:0}]).png().toFile(root+side+'-guide.png')
}