import * as T from './vendor/three.module.min.js'
import { half, length, profile, ground } from './survey.mjs'
const {sin, cos, PI} = Math

export function meshData() {
  const pos=[], uv=[], indices=[]
  return {
    point(x,y,z,u,v) {pos.push(x,y,z);uv.push(u,v)},
    patch(cols,rows,fn) {
      const base=pos.length/3
      for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
        fn(i/cols,j/rows)
        if(i && j) {
          const b=base+j*(cols+1)+i, a=b-cols-1
          indices.push(a-1,a,b,b,a-1+cols+1,a-1)
        }
      }
    },
    build() {
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(indices)
      g.computeVertexNormals()
      return g
    }
  }
}

export function landscape() {
  const turf=meshData(), face=meshData(), sides=meshData(), trail=[], rim=[], seam=[]
  turf.patch(360,94,(u,v)=>{
    const x=(u*2-1)*half,d=v*length
    turf.point(x,ground(x,d),-d,u,v)
  })
  // The meeting edge is shared by the two faces. It chips away in short
  // irregular steps below the intact ink line.
  function chip(t) {
    return t*(13+8*sin(21*t)+3.8*sin(78*t)+4*sin(126*t))
  }
  const rows=65
  face.patch(512,rows,(u,v)=>{
    const x=(u*2-1)*half,y=profile(x)-310*(1-v)
    face.point(x-chip(1-v)*u**18,y,0,u,(y+156)/410)
    rim.push(profile(x)-y)
    if(v===1) trail.push(new T.Vector3(x,y,.6))
  })
  sides.patch(112,rows,(u,v)=>{
    const x=half,d=u*length,y=ground(x,d)-310*(1-v)
    sides.point(x-chip(1-v),y,-d,.26-u*.26,(y+156)/410)
    seam.push(ground(x,d)-y)
  })
  const front=face.build()
  front.setAttribute('below',new T.Float32BufferAttribute(rim,1))
  const ends=sides.build()
  ends.setAttribute('below',new T.Float32BufferAttribute(seam,1))
  return {turf:turf.build(),face:front,sides:ends,trail}
}

export function specimens() {
  let seed=1709
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const plants=meshData(), rocks=meshData(), blades=meshData()
  // Bounds of the individual paintings on the transparent botanical sheet.
  const boxes=[[10,33,289,650],[293,5,648,650],[651,5,899,650],
    [904,36,1252,650],[1255,35,1532,650],
    [20,710,250,927],[274,701,492,926],[507,699,750,927],
    [758,700,1007,931],[1015,698,1268,931],[1284,697,1512,932]]
  function plant(x,d,h,k) {
    const [l,t,r,b]=boxes[k],w=h*(r-l)/(b-t),tree=k<5
    const y=ground(x,d)-h*.035, turn=.12+rand()*.46,sign=rand()>.5?1:-1
    // Folded boughs flank a central trunk. A second crown extends into depth.
    for (const angle of tree?[turn,turn+1.51]:[turn]) {
      plants.patch(tree?8:2,tree?9:1,(u,v)=>{
        const lateral=(u-.5)*w*(angle===turn?1:.8)
        const lean=k===3?w*.25*sign*(1-v):0
        const fold=(.5-Math.abs(u-.5))*w*(tree?.25*sin(v*24):.22)
        plants.point(x+lean+lateral*cos(angle)+fold*sin(angle),y+v*h,-d-lateral*sin(angle)+fold*cos(angle),
          (l+(r-l)*(sign>0?u:1-u))/1536,1-(b-(b-t)*v)/1024)
      })
    }
  }
  function rock(x,d,r) {
    const h=r*(.73+rand()*.57), y=ground(x,d)-h*.23
    const lean=rand()-.5, start=rand()*4
    const scales=Array.from({length:8},()=>.8+rand()*.36)
    rocks.patch(8,4,(u,v)=>{
      const a=start+u*PI*2, radius=r*scales[Math.round(u*8)%8]*[.63,1,.94,.64,0][Math.round(v*4)]
      const X=radius*cos(a)+v*lean*r, Z=radius*sin(a)*.79
      rocks.point(x+X,y+h*(v*1.25-.22+cos(a*3)*sin(v*PI)*.095),-d+Z,(x+X+735)/1540,(d-Z+20)/470)
    })
  }

  // Keep the two crests distinct and leave the valley floor open. The
  // leaning tree, tall spruce, broad fir and sapling have separate roots.
  for(const [x,d,h,k] of [
    [-654,99,172,0],[-582,151,94,1],[-475,260,112,3],
    [-371,161,120,2],[-303,116,146,1],[-260,140,78,0],
    [-208,246,61,2],[-154,305,66,3],
    [-24,212,77,0],[110,117,96,3],
    [283,155,95,1],[478,164,81,3],
    [526,218,60,2],[590,135,133,0],[678,82,85,1]
  ])plant(x,d,h,k)

  for(const [x,d,r] of [
    [-497,47,24],[-453,50,37],[-418,46,19],[-303,40,28],
    [-84,125,29],[-58,115,18],[-6,48,23],[20,43,15],
    [121,68,19],[146,76,13],[219,168,23],[239,156,13],[317,89,24],[340,85,14],
    [421,111,28],[461,122,15],[579,75,27],[622,46,34],[661,58,16],[680,206,27],[663,241,14],[611,304,24]
  ])rock(x,d,r)

  // Reserve the silhouettes nearest the reader for individual flowers.
  for(const [x,d,h,k] of [
    [-630,20,41,5],[-513,38,32,6],[-402,23,43,10],
    [-245,25,34,6],[-55,33,32,10],[44,24,59,5],
    [121,21,34,6],[316,27,43,7],[366,21,36,6],
    [455,33,44,10],[662,23,57,5]
  ])plant(x,d,h,k)
  for(const [x,d,h] of [
    [-663,15,27],[-476,32,43],[-386,28,34],[-336,31,27],
    [-266,12,29],[-109,27,34],[-41,34,31],[25,28,44],
    [75,19,37],[146,14,27],[287,31,31],[341,23,35],
    [390,18,29],[473,25,36],[559,12,21],[634,19,33],[682,23,45],[692,157,38],[676,233,34]
  ])plant(x,d,h,rand()<.55?8:9)

  // The nib lifts at the tip of each blade. A few clusters lean over
  // the lip rather than forming an even strip of dots across the grass.
  for(let j=0;j<305;j++){
    const x0=rand()*1380-690, d0=rand()**4*55+1
    const H=7+rand()**2*16
    for(let k=0;k<5;k++){
      const x=x0+rand()*10-5,d=d0+rand()*5,h=H*(.54+.54*rand())
      const lean=(rand()-.48)*h*1.34, y=ground(x,d)-1
      const w=rand()*1.9+1.5, ink=rand()**1.5
      blades.patch(1,4,(u,v)=>blades.point(x+lean*v*v+(u-.5)*w*(1-v),y+v*h,-d+v*lean*.26,ink,v))
    }
  }
  // Seed heads along the receding lip break the ruler line at the end.
  for(let j=0;j<48;j++){
    const d0=rand()*354
    for(let k=0;k<6;k++){
      const x=707-rand()*9,d=d0+rand()*14, y=ground(x,d)
      const bend=rand()*13-4,h=5+rand()*16, ink=rand()
      blades.patch(1,3,(u,v)=>blades.point(x+v*v*bend+(u-.5)*2*(1-v),y+v*h,-d,ink,v))
    }
  }
  return {blades:blades.build(),plants:plants.build(),rocks:rocks.build().toNonIndexed()}
}
