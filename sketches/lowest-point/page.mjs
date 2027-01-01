import {heights,walk,inspect} from './rule.mjs'

import {stops,projection,profile} from './survey.mjs'
const $=s=>document.querySelector(s)
const picture=$('#picture'), canvas=$('canvas'), fog=$('#fog'), lamp=$('#lamp')
const letters='ABCD'
const tags=heights.map((_,i)=>{
  const button=document.createElement('button')
  button.className='stop'
  button.innerHTML='<i></i><span></span>'
  $('#stops').append(button)
  button.onclick=()=>start(i)
  return button
})
const state={yaw:25,pitch:.33,x:stops[2],lift:0,swing:0}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ease=x=>x*x*(3-2*x)
let current=2, clear=false, view, route=[2], phase, weather, gesture, frame
let compare=[], parallax=0, target=0, still=false
const origin={...state}
function layout(){
  state.w=picture.clientWidth
  state.h=picture.clientHeight
  state.phone=matchMedia('(max-width:760px)').matches
  draw()
}
function place(obj,[x,y]){
  obj.style.left=(x*100)+'%'
  obj.style.top=(y*100)+'%'
}
function draw(){
  const yaw=clamp(state.yaw+parallax,0,50)
  const p=view({...state,yaw})
  const angle=clamp((yaw-24)/24)
  for (const [id,speed] of [['sky',.03],['peaks',.09],['forest',.2]]) {
    if(!still)$('#'+id).style.transform='translateX('+((state.yaw+parallax-origin.yaw)*speed)+'%)'
  }
  tags.forEach((tag,i)=>{
    const hidden=!i && state.lift<.52
    const [x,y]=p.points[i]
    const bound=Math.max(36/state.w,.055)
    place(tag,[clamp(x,bound,1-bound),y])
    tag.classList.toggle('compare',compare.includes(i))
    const unit=state.w/1536
    const gap=state.phone?(i===1?12+angle*8:5):
      Math.max(4,(i===1||i===3?30+angle*23:26)*unit-22)
    tag.style.setProperty('--gap',gap+'px')
    tag.disabled=hidden
    if(i===current && !hidden) tag.setAttribute('aria-current','location')
    else tag.removeAttribute('aria-current')
    const label=letters[i]+' = '+(hidden?'?':heights[i])
    if(tag.lastChild.textContent!==label)tag.lastChild.textContent=label
    tag.setAttribute('aria-label',hidden?'A is hidden in fog':'Start at '+letters[i]+', height '+heights[i])
  })
  place(lamp,p.lamp)
  lamp.hidden=state.x<-340 && state.lift<.5
  lamp.className='lit'
}

function explain(){
  const from=route[0], end=route.at(-1)
  const messages=[
    'From A, the only step goes uphill, so the lantern stays at <strong>the lowest point.</strong>',
    'From B, the lantern took the lower step to <strong>A, the lowest point.</strong>',
    state.lift>=.52 ? 'Both neighbours are higher than C. The search stopped here and <strong>missed A.</strong>'
      : 'From C, both steps go uphill. <strong>The search stops here.</strong>',
    'From D, the lantern stepped down to C and <strong>missed A.</strong>'
  ]
  $('figcaption').innerHTML=messages[from]
  $('#values').textContent=heights.map((h,i)=>letters[i]+' = '+h).join('     ·     ')
  $('#working').innerHTML=route.map(i=>'<p>'+[
    'At A, the only neighbour is B. Going from 0 to 4 would be uphill, so the search stops.',
    'At B, both A and C are below 4. The search chooses A because 0 is lower than 2.',
    'At C, both B at 4 and D at 3 are higher than 2. The search stops. It cannot step straight to A.',
    'At D, the only neighbour is C. Going from 3 to 2 is downhill, so the search moves to C.'
  ][i]+'</p>').join('')
  $('#instruction').textContent=clear
    ? 'The lantern can only move downhill, one stop at a time. Try starting at '+(end===0?'D':'A')+'.'
    : end===0 ? 'The lantern can only step downhill. Lift the fog to see where it stopped.'
    : 'The lantern can only step downhill. Lift the fog to see what it missed.'
}
function setFog(open,instant=false){
  clear=open
  fog.setAttribute('aria-pressed',String(open))
  fog.lastChild.textContent=open?'Bring back the fog':'Lift the fog'
  const to=Number(open)
  weather=null
  if(instant || reduced.matches || still)state.lift=to
  else weather={from:state.lift,to,time:performance.now(),duration:Math.max(1,2000*Math.abs(to-state.lift))}
  if(!phase && !weather)explain()
  request()
}
function start(i){
  route=walk(i)
  compare=[]
  phase={index:0,time:performance.now(),from:state.x,
    duration:reduced.matches||still?0:Math.min(730,Math.abs(state.x-stops[i])*1.17)}
  current=-1
  if(i<2 && !clear)setFog(true)
  $('figcaption').innerHTML='Starting at <strong>'+letters[i]+'</strong>.'
  $('#working').textContent='The lantern checks each neighbour before it moves.'
  request()
}
function advance(now){
  const {index,time,from,duration}=phase
  const i=route[index], x=stops[i], elapsed=now-time
  const t=duration && !reduced.matches?clamp(elapsed/duration):1
  state.x=from+(x-from)*ease(t)
  state.swing=t===1?0:Math.sign(x-from)*Math.sin(3*Math.PI*t)*.35
  if(t<1)return
  current=i
  if(i===1 && clear && state.lift<.52) phase.time=now-duration
  const looking=now-phase.time-duration
  const {neighbours,next}=inspect(i)
  compare=looking<515||next===null?neighbours:[next]
  if(looking< (reduced.matches?440:895))return
  compare=[]
  if(next===null){
    phase=null
    explain()
  }else{
    current=-1
    phase={index:index+1,time:now,from:x,duration:reduced.matches||still?0:1350}
  }
}
function request(){
  if(!frame)frame=requestAnimationFrame(tick)
}
function tick(now){
  frame=0
  if(weather){
    const t=reduced.matches?1:clamp((now-weather.time)/weather.duration)
    state.lift=weather.from+(weather.to-weather.from)*ease(t)
    if(t===1){
      weather=null
      if(!phase)explain()
    }
  }
  if(phase)advance(now)
  parallax+=(target-parallax)*.25
  if(Math.abs(target-parallax)<.015)parallax=target
  draw()
  if(weather||phase||target!==parallax)request()
}
function reset(){
  Object.assign(state,origin)
  current=2;route=[2];gesture=phase=null;compare=[];parallax=target=0
  setFog(false,true)
  $('details').open=false
}
function controls(){
  $('#reset').onclick=reset
  fog.onclick=()=>setFog(!clear)
  picture.onkeydown=e=>{
    const delta={ArrowRight:[5,0],ArrowLeft:[-5,0],ArrowUp:[0,.026],ArrowDown:[0,-.026]}[e.key]
    if(!delta||still)return
    e.preventDefault()
    state.yaw=clamp(state.yaw+delta[0],0,50)
    state.pitch=clamp(state.pitch+delta[1],.235,.39)
    request()
  }
  picture.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||e.target.closest('button')||still)return
    picture.setPointerCapture(e.pointerId)
    gesture={id:e.pointerId,u:e.clientX,v:e.clientY,...state,drag:e.target===lamp}
    if(gesture.drag){phase=null;compare=[];current=-1;state.swing=0}
  }
  picture.onpointermove=e=>{
    if(!gesture){
      if(!still && !reduced.matches && e.pointerType==='mouse'){
        target=1.35*((e.clientX-picture.getBoundingClientRect().left)/state.w-.5)
        request()
      }
      return
    }
    if(e.pointerId!==gesture.id)return
    const dx=(e.clientX-gesture.u)/state.w,dy=(e.clientY-gesture.v)/state.h
    if(gesture.drag){
      const scale=Math.max(state.phone?.81:0,Math.cos(state.yaw*Math.PI/180))
      const x=gesture.x+dx*1536/scale
      state.x=clamp(x,stops[state.lift<.52?1:0],stops[3])
    }else{
      state.yaw=clamp(gesture.yaw+dx*87,0,50)
      state.pitch=clamp(gesture.pitch-dy*.44,.235,.39)
    }
    request()
  }
  picture.onlostpointercapture=e=>{
    if(gesture?.id!==e.pointerId)return
    if(gesture.drag){
      let closest=state.lift<.52?1:0
      for(let i=closest+1;i<4;i++)if(Math.abs(stops[i]-state.x)<Math.abs(stops[closest]-state.x))closest=i
      start(closest)
    }
    gesture=null
  }
  picture.onpointerleave=()=>{target=0;request()}
}

async function stillPicture(){
  still=true
  picture.classList.add('still')
  picture.removeAttribute('tabindex')
  picture.setAttribute('aria-label','The lantern can move to the stop on either side.')
  $('#hint').textContent='Press a white stop to start again. Compare the heights just beside it.'
  const layer=$('#wash')
  const paths=['still','still-small','bank','bank-small']
  await Promise.all(paths.map(key=>{
    const img=new Image();img.src='paint/'+key+'.webp';return img.decode()
  }))
  layer.replaceChildren()
  view=({phone,lift,x})=>{
    const {project}=projection(origin.yaw,origin.pitch,phone)
    const points=stops.map(s=>project(s,profile(s)))
    // Each quadrant is a separate exposure, with the shadow cast from
    // that stop. A fog change leaves the selected exposure untouched.
    const stop=stops.indexOf(x)
    layer.style.backgroundPosition=(stop%2)*100+'% '+Math.floor(stop/2)*100+'%'
    layer.classList.toggle('covered',!lift)
    return {points,lamp:project(x,profile(x),29)}
  }
}

async function init(){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  const assets=['edge','thopa','paper']
  if(context)assets.push('sky','peaks','forest')
  const css=assets.map(key=>{
    const img=new Image();img.src='paint/'+key+'.webp';return img.decode()
  })
  css.push(document.fonts.load('480 32px Book'),document.fonts.load('760 84px Book'))
  if(context){
    try {
      const mod=await import('./view.mjs')
      view=await mod.createView(canvas,context)
    } catch(error) {
      console.warn('Using the still illustration.',error)
    }
  }
  if(!view) await stillPicture()
  await Promise.all([...css,document.fonts.ready])
  explain()
  controls()
  layout()
  new ResizeObserver(layout).observe(picture)
  document.body.classList.add('ready')
  canvas.addEventListener('webglcontextlost',async event=>{
    event.preventDefault()
    await stillPicture()
    reset()
  })
}
init()
