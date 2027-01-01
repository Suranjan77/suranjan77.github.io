import { heights } from './rule.mjs'

export const stops = [-570, -160, 213, 586]
export const half = 713, length = 394
const {sin, cos, min, max, PI} = Math
const xs = [-half, ...stops, half]
const levels = [0.48, ...heights, 2.15]

// The four samples alone have costs. Between samples the pen rounds each crest.
export function profile(x) {
  let i = 0
  while (i < xs.length - 2 && x > xs[i+1]) i++
  const t = max(0,min(1,(x-xs[i])/(xs[i+1]-xs[i])))
  return 54*(levels[i]+(levels[i+1]-levels[i])*(1-cos(t*PI))/2)
}

// Each section shares the same four extrema. A broad, gently turning
// valley recedes between B and D. The far end falls away into the mist.
export function ground(x,d) {
  const v = d/length
  if (!v) return profile(x)
  const meander = v*(32*sin(PI*v)-23*v)
  const section = x-meander
  const h = profile(section)
  const hollow = Math.exp(-(((section-stops[2])/125)**2))
  const ridge = Math.exp(-(((section-stops[1])/165)**2))
  const bank = Math.exp(-(((section-stops[3])/185)**2))
  const fall = v*(21+v*29) + 20*bank*v + 4*hollow*v - 14*ridge*sin(PI*v)
  const texture = (1-hollow)*sin(PI*v)*(1.7*sin(x*.038+d*.027)+.63*cos(x*.09-d*.028))
  return h-fall+texture + 12*v*ridge**3 - 7*hollow*sin(PI*v)
}

export function projection(yaw,pitch,phone) {
  const a=yaw*Math.PI/180
  const sx=phone?Math.max(.81,Math.cos(a)):Math.cos(a), shear=Math.sin(a), shift=768-shear*160
  const sy=phone?1.57:1, base=phone?780:438
  const height=phone?1120:560
  return {sx,shear,shift,sy,base,height,
    project:(x,y,d=0)=>[(shift+sx*x+shear*d)/1536,(base-sy*(y+d*pitch))/height]}
}

