import * as T from './vendor/three.module.min.js'

export function lantern() {
  const root=new T.Group(), bail=new T.Group()
  const dark=new T.MeshBasicMaterial({color:0x32190c})
  const gold=new T.MeshBasicMaterial({color:0xffd575})
  const brass=new T.ShaderMaterial({
    vertexShader:`varying vec3 n,p;
      void main(){n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 n,p;
      void main(){
        vec3 N=normalize(n);
        float stroke=fract(p.x*.9-p.y*.45+.2*sin(p.y));
        float key=dot(N,normalize(vec3(.6,.5,.68)));
        vec3 c=mix(vec3(.23,.11,.06),vec3(.84,.52,.16),smoothstep(-.23,.9,key));
        c+=vec3(.36,.33,.21)*smoothstep(.92,.99,key);
        c+=vec3(.27,.18,.06)*step(.80,sin(10.*N.x+.64));
        c*=1.-(1.-smoothstep(.0,.48,stroke))*.36;
        if(abs(dot(N,normalize(vec3(.34,.32,.88))))<.19)c*=.42;
        gl_FragColor=vec4(c,1.);
      }`
  })
  function add(geo,material,parent=root){
    const mesh=new T.Mesh(geo,material)
    parent.add(mesh)
    return mesh
  }
  function lathe(points,mat=brass) {
    return add(new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),48),mat)
  }
  function ring(radius,y,thickness=.94,mat=dark){
    const band=add(new T.TorusGeometry(radius,thickness,6,48),mat)
    band.rotation.x=Math.PI/2;band.position.y=y
  }
  lathe([[0,0],[22,0],[23,3],[22,6],[19,7],[18,13],[13,16],[8,16],[8,20],[14,21],[14,24],[0,24]])
  lathe([[0,69],[15,69],[14,72],[12,75],[16,77],[16,81],[12,82],[12,90],[10,93],[15,95],[12,98],[5,99],[4,103],[0,103]])
  for(const [r,y] of [[22,1],[22,6],[18,12],[12,16],[14,22],[14,69],[16,77],[16,81],[12,90],[14,96],[5,99]])ring(r,y)
  for(const [r,y] of [[21,5],[17,14],[13,24],[14,71],[15,79],[11,93]])ring(r,y,.57,gold)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    add(new T.BoxGeometry(2.6,4,2.6),dark).position.set(11.4*Math.sin(a),86,11.4*Math.cos(a))
  }
  function tube(points,r,mat,parent=root){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    add(new T.TubeGeometry(curve,40,r,9),mat,parent)
  }
  for(const side of [-1,1]){
    const rail=[[14,11],[24,15],[26,24],[23,62],[21,73],[13,78]]
    tube(rail.map(([x,y])=>[side*x,y,0]),3.5,dark)
    tube(rail.map(([x,y])=>[side*x,y,1.6]),2.5,brass)
    tube(rail.map(([x,y])=>[side*x,y,3.9]),.64,gold)
  }
  bail.position.y=96;root.add(bail)
  const loop=Array.from({length:31},(_,i)=>{
    const a=i*Math.PI*1.52/30-.76*Math.PI
    return [15*Math.sin(a),13+15*Math.cos(a),0]
  })
  tube(loop,1.72,dark,bail)
  tube(loop.map(([x,y])=>[x,y,1.5]),.76,gold,bail)
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:brass.vertexShader,
    fragmentShader:`varying vec3 n,p;
      void main(){
        float edge=abs(dot(normalize(n),normalize(vec3(.32,.32,.89))));
        vec3 c=mix(vec3(.44,.18,.02),vec3(1.,.79,.18),smoothstep(0.,.18,edge));
        c=mix(c,vec3(1.,1.,.84),smoothstep(.29,.96,edge));
        gl_FragColor=vec4(c,1.-.90*smoothstep(.13,.76,edge));
      }`
  })
  lathe([[10,23],[16,28],[18,34],[17,45],[13,64],[12,70]],glass).renderOrder=3
  lathe([[0,25],[8,26],[8,28],[4,29],[3,32],[0,32]],dark)
  const flame=lathe([[0,30],[5,32],[7,39],[5,43],[4,48],[1,55],[0,59]],
    new T.MeshBasicMaterial({color:0xfffee2,transparent:true,depthWrite:false}))
  flame.renderOrder=5
  const glint=new T.MeshBasicMaterial({color:0xfffee9,transparent:true,depthWrite:false})
  for(const [a,b] of [[-12,8],[12,10],[10,-9],[-11,-9]]) {
    tube([[a*.25,42+b*.25,13],[a*.48,42+b*.48,15],[a,42+b,15]],.65,glint)
    root.children.at(-1).renderOrder=5
  }
  tube([[-9,27,12],[-12,33,13],[-11,46,12],[-8,60,11]],.9,gold)
  tube([[9,55,9],[8.5,59,9],[8,63,9]],.78,glint)
  root.children.at(-1).renderOrder=5
  const glow=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}))
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d'),halo=ctx.createRadialGradient(128,128,0,128,128,128)
  for(const [t,c] of [[0,'#fffffa'],[.07,'#fffbc9f3'],[.17,'#ffff98bf'],[.3,'#ffb63873'],[.62,'#ffb42f37'],[1,'#ffb73e00']])halo.addColorStop(t,c)
  ctx.fillStyle=halo;ctx.fillRect(0,0,256,256)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;glow.material.map=map
  glow.scale.set(244,244,1);glow.position.set(0,45,-10);glow.renderOrder=1
  root.add(glow)
  const spark=glow.clone()
  spark.scale.set(95,95,1);spark.position.set(0,48,19);spark.renderOrder=4
  root.add(spark)
  return {root,bail}
}
