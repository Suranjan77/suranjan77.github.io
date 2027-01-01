import sharp from 'sharp'
const tau=Math.PI*2
const clamp=v=>Math.max(0,Math.min(1,v))
const raw=(width,height)=>({raw:{width,height,channels:4}})
export async function instrument(size,turn=false) {
  // Sample the engraved face along radial cuts, then true both edges on the lathe.
  const brass=await sharp('brass.png').ensureAlpha().raw().toBuffer()
  const N=4096,ri=[],ro=[]
  const address=(a,r)=>4*(Math.floor(622+r*Math.cos(a))+1254*Math.floor(622+r*Math.sin(a)))
  for(let i=0;i<N;i++){
    let a=i*tau/N,r=520
    while(r<585&&brass[address(a,r)+3]<145)r++
    ri.push(r)
    r+=30
    while(r<623&&brass[address(a,r)+3]>=145)r++
    ro.push(r)
  }
  const avg=(seq,i)=>{let s=0;for(let j=-7;j<=7;j++)s+=seq[(i+j+N)%N];return s/15}
  const table=ri.map((_,i)=>[avg(ri,i),avg(ro,i)])
  const sight=size===150,S=sight?6:3,R=size/2,band=sight?10:18
  let data=Buffer.alloc((size*S)**2*4)
  for(let y=0;y<size*S;y++)for(let x=0;x<size*S;x++){
    const X=(x+.5)/S-R,Y=(y+.5)/S-R,r=Math.hypot(X,Y),p=4*(x+y*size*S)
    if(r<R-band){
      if(sight&&Math.min(Math.abs(X),Math.abs(Y))<.84){
        data.set([255,219,129,244],p)
      }
      continue
    }
    if(r>=R)continue
    const a=Math.atan2(Y,X)+tau+(turn?.16:0),u=(r-R+band)/band
    let [lo,hi]=table[Math.round(a/tau*N)%N]
    let b=address(a,lo+1+(hi-lo-2)*(turn?1-u:u))
    const incidence=Math.sin(2*a-.12)**2,light=(.52+.51*incidence)*(turn?.86:1)
    const shade=turn?[1,.9,.81]:[1,1,1]
    const edge=Math.min(1,(R-r)*1.4,(r-R+band)*1.25)
    for(let c=0;c<3;c++)data[p+c]=Math.min(255,Math.round(edge*brass[b+c]*shade[c]*light+(1-light)*[18,12,39][c]))
    data[p+3]=255
  }
  return sharp(data,raw(size*S,size*S)).resize(size,size).png().toBuffer()
}
export async function light(width,height) {
 const data=Buffer.alloc(width*height*4)
 let seed=560
 const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
 const beam=width===64
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let a=(x+.5)/width*2-1,b=(y+.5)/height*2-1,p=(x+y*width)*4
  if(beam){
    const mask=(1-a*a)**2*(1-b*b)**1.3
    const dust=(.14+.045*Math.sin(a*11+b)+.08*rand()+(rand()>.987?rand()*.83:0))
    data.set([162,212,255,Math.round(clamp(mask*dust)*255)],p)
  }else{
    let r=Math.hypot(a,b)
    const pearl=clamp(1.35-r*1.64-.29*a-.44*b)
    data.set([255,Math.round(167+88*pearl),Math.round(82+173*pearl),Math.round(255*clamp((1-r)*9)*(.94+.06*pearl))],p)
  }
 }
 return sharp(data,raw(width,height)).png().toBuffer()
}
