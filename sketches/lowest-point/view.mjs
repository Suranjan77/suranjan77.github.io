import * as T from './vendor/three.module.min.js'
import {landscape, specimens} from './land.mjs'
import {stops, ground, profile, projection} from './survey.mjs'
import {illumination} from './ink.mjs'
import {lantern} from './lantern.mjs'

function drifts(scene,map) {
  const clouds=[]
  for(const [i,d] of [284,116,18,-48,-124].entries()){
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{map:{value:map},layer:{value:i},lift:{value:0}},
      vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D map;uniform float layer,lift;varying vec2 st;
        void main(){
          vec2 grid=st*vec2(1.21,.78)+vec2(.17-.082*layer,.033*layer);
          float billow=sin(11.*st.x+layer)*.053+sin(28.*st.x-layer)*.013;
          grid.y+=billow+.017*sin(32.*st.x);
          vec3 c=texture2D(map,grid).rgb;
          float rim=1.-(1.-st.x)*1.28+.021*sin(18.*st.y+layer)+.021*sin(42.*st.y+3.*layer)-.135*(c.r-.72);
          float cover=1.-smoothstep(.82,.976,rim);
          float crest=st.y+billow-.17*(c.r-.72);
          float opacity=cover*(1.-smoothstep(.67,.92,crest))*smoothstep(.015,.2,st.y);
          gl_FragColor=vec4(c,opacity*(1.-smoothstep(.54,1.,lift)));
        }`
    })
    const mesh=new T.Mesh(new T.PlaneGeometry(1410,750-i*64,16,10),mat)
    mesh.renderOrder=6+i
    scene.add(mesh)
    clouds.push({mesh,d,i})
  }
  return t=>{
    for(const {mesh,d,i} of clouds) {
      const f=Math.min(1,Math.max(0,t*1.36-(4-i)*.082))
      mesh.visible=f<1
      mesh.material.uniforms.lift.value=f
      mesh.position.set(-819-i*7-565*f,119-i*34+f*263,-d-f*79)
    }
  }
}

export async function createView(canvas,context) {
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.setClearColor(0,0)
  const loader=new T.TextureLoader()
  const maps={}
  await Promise.all(['shale','meadow','mist','plants'].map(async key=>{
    const tex=await loader.loadAsync('paint/'+key+'.webp')
    tex.anisotropy=4
    tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping
    maps[key]=tex
  }))
  const scene=new T.Scene(), land=new T.Group(), camera=new T.OrthographicCamera()
  const {trail,...shapes}=landscape()
  scene.add(land)
  for(const [name,geo] of Object.entries({...shapes,...specimens()})){
    const obj=new T.Mesh(geo)
    obj.name=name;land.add(obj)
  }
  const cast=illumination(renderer,land,maps)
  const path=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(trail),512,2.9,8),
    new T.MeshBasicMaterial({color:0x28140d}))
  scene.add(path)
  const {root,bail}=lantern()
  scene.add(root)
  const fog=drifts(scene,maps.mist)
  let previous=NaN, stamp='', last, size=''
  return ({yaw,pitch,phone,w,h,x,lift,swing})=>{
    const next=[w,h,yaw,pitch,x,lift,swing].join()
    if(next===stamp)return last
    stamp=next
    if(size!==w+','+h) {
      renderer.setPixelRatio(Math.min(2.5, Math.max(devicePixelRatio,phone?2:1.4), 2500/w))
      renderer.setSize(w,h,false)
      size=w+','+h
    }
    const {sx,shear,shift,sy,base,height,project}=projection(yaw,pitch,phone)
    // Oblique survey projection. All points of the section (z = 0) share
    // one vertical scale, including at either limit of the orbit.
    camera.projectionMatrix.set(
      sx/768,0,-shear/768,shift/768-1,
      0,2*sy/height,-pitch*2*sy/height,1-2*base/height,
      -shear/2000,-pitch*sx/2000,-sx/2000,0,
      0,0,0,1)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const d=phone?32:29
    const y=ground(x,d)
    root.scale.setScalar(phone?1.74:1.04)
    if(phone)root.scale.y=1.09
    root.rotation.y=yaw*.014
    root.position.set(x,y+.8,-d)
    bail.rotation.x=swing
    if(previous!==x+d*.01){cast(root.position);previous=x+d*.01}
    fog(lift)
    renderer.render(scene,camera)
    last={points:stops.map(s=>project(s,profile(s))),lamp:project(x,y,d)}
    return last
  }
}
