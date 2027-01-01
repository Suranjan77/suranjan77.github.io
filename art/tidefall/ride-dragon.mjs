import fs from 'node:fs';
import sharp from 'sharp';
const out=process.argv[2],dst="public/tidefall/vast/",N=448,R=4,M=N*R;
const img=async name=>sharp('art/tidefall/ride-'+name+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
const sources=await Promise.all(['body','flare','stand','kneel','south','wing','brake'].map(img));
const bbox=[[0,0,535,464],[548,0,1020,464],[1070,0,1510,478],[0,480,520,1024],[570,480,950,1024]];
// Painted seat, scale, registered seat, wing centre relative to saddle, ground projection
const rows=[
 [[369,225,.742,.758,282,202,-25,12],[372,246,.74,.661,275,186,-20,16],[350,175,.777,.691,282,183],[335,236,.769,.73,282,242,-22,8],[253,284]],
 [[846,248,.76,.70,264,221,-22,-8],[828,242,.742,.68,262,194,-15,-4],[831,175,.759,.69,264,194],[833,237,.67,.69,264,247,-15,-6],[242,280]],
 [[1288,276,.651,.698,224,237,0,-21],[572,560,.197,.181,224,179,0,12],[288,451,.265,.245,224,157],[1281,281,.577,.691,224,251,0,-23],[224,277]],
 [[365,645,.699,.61,265,180,-16,17],[357,667,.70,.664,261,175,-14,20],[342,647,.74,.659,265,166],[331,639,.745,.737,265,205,-13,14],[242,266]],
 [[768,596,.645,.64,224,157,0,27],[765,650,.62,.656,224,160,0,20],[768,636,.681,.667,224,151],[749,614,.583,.601,224,186,0,22],[224,252]]
];
const dirs=[[1,0],[Math.SQRT1_2,Math.SQRT1_2],[0,1],[Math.SQRT1_2,-Math.SQRT1_2],[0,-1]];
const poseIndex=[0,0,0,1,2,3];
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
function paintBody(row,col){
  const p=poseIndex[col],south=p===2&&row===2;
  const {info,data}=sources[row===2&&p===1?6:south?4:p];
  const [l,t,r,b]=row===2&&p===1?[0,0,1086,1448]:south?[0,0,500,1254]:bbox[row];
  const [cx,cy,sx,sy,X,Y]=rows[row][p];
  const buff=Buffer.alloc(M*M*4);
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){
    const x=Math.round(cx+((i+.5)/R-X)/sx),y=Math.round(cy+((j+.5)/R-Y)/sy);
    if(x<l||x>=r||y<t||y>=b)continue;
    const id=4*(x+y*info.width),k=4*(i+j*M),a=data[id+3];
    if(a<16)continue;
    buff[k]=data[id];buff[k+1]=data[id+1];buff[k+2]=data[id+2];buff[k+3]=clamp((a-15)*1.135);
  }
  return buff;
}
// Span runs from upper arm to wingtip, chord runs toward the trailing edge.
// These are lateral reach, elevation, aft sweep and rotation of the membrane.
function wing(row,col,side){
  const {data,info}=sources[5];
  const [f,g]=dirs[row], [,,,,seatX,seatY,ox,oy]=rows[row][poseIndex[col]];
  const near=side*f>0;
  const W=Buffer.alloc(M*M*4);
  const zbuf=new Float32Array(M*M).fill(-1000);
  const E=[
   [[48,183,10,82,-.19,1.06],[105,154,12,-9,-.18,1.07]],
   [[191,0,23,34,-.09,1.04],[191,0,23,34,-.09,1.04]],
   [[122,-144,28,10,.12,1.08],[171,-71,24,69,-.16,1.04]],
   [[58,170,24,72,-.28,1.14],[142,97,50,0,-.48,1.12]],
   [],
   [[111,-16,25,84,-.18,.89],[114,23,30,92,-.24,.89]]
  ][col][near?0:1];
  const SE=[
   [[56,171,19,75,-.64,1.07],[134,112,18,0,.05,1.05]],
   [E,E],
   [[139,-123,20,30,.15,1.04],[183,-79,17,39,.09,1.1]],
   [[56,177,23,58,-.74,1.15],[146,59,26,4,.22,1.06]],
   [],
   [[123,-24,25,79,.14,.96],[124,12,23,72,.02,.98]]
  ][col][near?0:1];
  const NE=[
   [[165,108,22,33,-.62,1.08],[141,119,21,64,-.22,1.09]],
   [E,E],
   [[133,-132,17,12,.05,1.05],[171,-57,19,52,-.18,1.1]],
   [[176,57,44,-11,-.36,1.11],[153,82,41,46,-.36,1.1]],
   [],
   [[126,0,25,68,-.14,.90],[135,22,31,78,-.15,.97]]
  ][col][near?0:1];
  const S=[
    [122,145,27,22,.25,1.04],
    [190,4,26,27,.14,1.09],
    [116,-140,26,31,.14,1.09],
    [169,75,43,14,.56,1.14],
    [],
    [side===1?114:128,side===1?-6:20,36,77,.14,.92]
  ][col];
  const North=[
   [116,144,17,44,-.22,1.06],
   [191,0,23,34,-.09,1.04],
   [85,-166,20,37,.17,.94],
   [164,80,56,34,-.59,1.12],
   [],
   [side===1?105:117,side===1?-6:20,36,93,-.16,.84]
  ][col];
  const [span,rise,bow,rake,twist,chord]=[E,SE,S,NE,North][row];
  function point(px,py){
    const u=(px-35)/1442,v=(py-382)/505;
    const curve=Math.sin(Math.PI*u);
    const c=125*v*chord;
    const along=-rake*u-c+9*curve;
    const across=side*(13+span*u);
    const lift=rise*u+bow*curve+twist*c-6*Math.abs(v);
    const x=seatX+ox+along*f-across*g;
    const y=seatY+oy+.7071*(along*g+across*f-lift);
    const depth=along*g+across*f+lift;
    return [x*R,y*R,px,py,depth];
  }
  function triangle(a,b,c){
    const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
    if(Math.abs(det)<1e-6)return;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(M-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(M-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const tx=x+.5-a[0],ty=y+.5-a[1];
      const v=(tx*ey-ty*ex)/det,w=(ty*dx-tx*dy)/det,u=1-v-w;
      if(Math.min(u,v,w)<-1e-5)continue;
      const k=y*M+x,z=a[4]*u+b[4]*v+c[4]*w;
      if(z<zbuf[k])continue;
      const px=Math.round(a[2]*u+b[2]*v+c[2]*w),py=Math.round(a[3]*u+b[3]*v+c[3]*w);
      const q=4*(py*info.width+px);
      if(data[q+3]<25)continue;
      const light=(side*g<0?.935:1.02)*(col===2?.93:1)*(near?1:.973);
      zbuf[k]=z;
      W[k*4]=clamp(data[q]*light);
      W[k*4+1]=clamp(data[q+1]*light);
      W[k*4+2]=clamp(data[q+2]+(1-light)*57);
      W[k*4+3]=clamp((data[q+3]-24)*1.15);
    }
  }
  for(let x=20;x<1490;x+=18)for(let y=140;y<760;y+=22){
    const a=point(x,y),b=point(x+18,y),c=point(x,y+22),d=point(x+18,y+22);
    triangle(a,b,c);triangle(b,c,d);
  }
  return W;
}
const layers=[],dragon=[];
for(let row=0;row<5;row++){
  const records=[];
  for(let col=0;col<6;col++){
    const body=paintBody(row,col),back=col===4?null:wing(row,col,-1),front=col===4?null:wing(row,col,1);
    const parts=col===4?[body]:row===2||row===4?[back,front,body]:[back,body,front];
    const raw={width:M,height:M,channels:4};
    const sprite=await sharp(parts[0],{raw}).composite(parts.slice(1).map(input=>({input,raw}))).raw().toBuffer();
    const input=await sharp(sprite,{raw}).resize(N,N).sharpen({sigma:.56}).png().toBuffer();
    layers.push({input,left:col*N,top:row*N});
    const frac=arr=>arr.map(n=>+(n/N).toFixed(6));
    const seat=rows[row][poseIndex[col]].slice(4,6);
    records.push({seat:frac(seat),feet:frac(rows[row][4])});
  }
  dragon.push(records);
}
const sheet=await sharp({create:{width:N*6,height:N*5,channels:4,background:'#0000'}}).composite(layers).png().toBuffer();
await sharp(sheet).toFile(out+'/ride/test.png');
await sharp(sheet).flatten({background:'#45865c'}).resize(1644).toFile(out+'/ride/check.png');
if(process.argv.includes('--publish')){
  const boat=JSON.parse(fs.readFileSync(out+'/ride/boat.json','utf8'));
  const webp=await sharp(sheet).webp({quality:93,effort:6,alphaQuality:98}).toBuffer();
  console.log(webp.length);
  if(webp.length>1100000)throw Error('size');
  fs.writeFileSync(dst+'dragon.webp',webp);
  fs.writeFileSync(dst+'ride.json',JSON.stringify({dragon,boat},null,2)+'\n');
  await sharp(webp).flatten({background:'#45865c'}).png().toFile(out+'/ride-dragon.png');
}

