import type { Look, Mark } from "@/viz/kit/paint/Painted";
import { stops } from "./tide";

export function board(i: number, phone: boolean) {
  const k = size(phone), font = phone ? 14 : 17;
  const width = (stops[i].length + 2)*font*.58 + (i===5 && phone ? 11 : 18)*k;
  // Keep the leading edge on the rim next to each stair. At College
  // both roads leave below the square, so the board sits above the cap.
  const dx = [0, 16*k+width/2, -18*k-width/2, 44*k+width/2, 0, 22*k, -23*k][i];
  const dy = [-60,39,39,-11,39,42,39][i]*k;
  return { dx, dy, font, width, height: phone ? 22 : 29 };
}

const navy = [.08, .045, .14] as const, sun = [1, .67, .11] as const;
const size = (phone: boolean) => phone ? .7 : 1;
export function project(p: Mark, phone: boolean) {
  return phone ? { x: 180 + (p.x - 500) * .7, y: 208 + (p.y - 250) * .7 } : p;
}

// The kit's cover fit would move the painted streets away from their SVG targets
// on tall or very wide displays. Keep a fixed crop and reflect just the bleed.
function town({ art, phone, area: [left, top, w, h] }: Look) {
  const cx = phone ? 180 : 500, cy = phone ? 208 : 250;
  const width = 1440 * size(phone), height = 810 * size(phone);
  for (let j = Math.floor((top - cy) / height + .5); j <= (top + h - cy) / height + .5; j++) {
    for (let i = Math.floor((left - cx) / width + .5); i <= (left + w - cx) / width + .5; i++) {
      art.add(["scenes/graphs/plate", 0, 0, 1, 1], cx + width * i, cy + height * j,
        i % 2 ? -width : width, j % 2 ? -height : height);
    }
  }
}


const foam = [.86, 1, .99] as const;
const vessels = ["trader", "schooner", "dinghy", "cutter", "yacht", "fisher", "trawl", "far", "distant", "boat"];
// Short stretches of reef in table units, from left to right.
const reefs = [
  [84, 450, 152, 462], [149, 456, 207, 491], [211, 492, 289, 483],
  [290, 485, 358, 499], [491, 542, 556, 567], [568, 567, 634, 561],
  [637, 561, 691, 536], [764, 435, 800, 405], [808, 319, 885, 286],
  [88, 307, 130, 333], [107, 184, 132, 194],
];
// What the light shows of the swell: low, and in groups, so that no even stripes run over the painted sea.
const shown = new Float32Array(11200);
function sea({ phone, marks: m, put, glow, line, ink, art }: Look) {
  const k = size(phone), cx = phone ? 180 : 500, cy = phone ? 208 : 250;
  const X = (x: number) => cx + k*(x-500), Y = (y: number) => cy + k*(y-250);
  const heights = ink.subarray(12, 11212);
  for (let i = 0; i < 11200; i++) {
    const x = i % 160, y = Math.floor(i / 160), group = Math.sin(x*.071 + y*.043) * Math.sin(y*.11 - x*.037 + 1.3);
    shown[i] = heights[i] * (.2 + .24*group*group);
  }
  art.water([X(-220), Y(-155), 1440*k, 810*k], shown);
  put("bay", cx, cy, { k, fx: 31 });
  // Interpolate the same field the shader sees. As the crest rises, the
  // broken edge advances up the rock and throws spray.
  function height(x: number, y: number) {
    const u = (x+220)/9-.5, v = (y+155)*70/810-.5;
    const i = Math.floor(u)+160*Math.floor(v), f = u%1, g = v%1;
    return (1-g)*((1-f)*heights[i]+f*heights[i+1])+g*((1-f)*heights[i+160]+f*heights[i+161]);
  }
  for (const [x,y,u,v] of reefs) for (let j=0; j<16; j++) {
    const a = x+(u-x)*j/16, b = y+(v-y)*j/16 + j*7%5;
    const z = height(a,b), shine = Math.min(1, .29+.65*z);
    if (shine <= 0) continue;
    const l = X(a), top = Y(b-4*z);
    line([l,top],[l+k*(3+j%4),top-1.5*k], 1.9*k, foam, shine);
    glow(l,top,18*k,8*k,foam,.45*shine);
    if (z>.55) glow(l+2*k,top-k*5*z,5*k,6*k,foam,shine);
  }
  // Flecks of reflected sunlight break apart as the local wave slope changes.
  for (let i=0; i<225; i++) {
    const x = i<105 ? -94+(i*29)%81 : 285+(i*53)%214;
    const y = i<105 ? 20+(i*57)%303 : 510+(i*43)%135;
    const z = height(x,y), slope = height(x,y+6)-z;
    const flash = Math.max(0, 1-6*Math.abs(slope-.29)) * Math.min(1,Math.max(0,z+.23));
    if (flash) glow(X(x),Y(y-2*z),k*(6+i%10),3*k,foam,flash);
  }
  vessels.forEach((name,i) => {
    const hull = m[23+i], {x,y} = project(hull,phone), turn = hull.v;
    const sailing = i===2 || i===3, course = Math.cos(m[34].v+(i===3 ? .6 : 0));
    const wide = sailing ? .72+.28*Math.abs(course) : 1;
    const span = k*[99,80,15,23,15,23,25,8,6,32][i];
    const scale = name==="boat" ? .85*k : k;
    // Mirror the hull about its waterline, foreshortened behind the glints.
    const depth=.32;
    put("shade",x+span*.1,y+span*.06,{k:span/79,wide:2.6,fade:.32,turn});
    put(name,x,y+span*.15,{k:-scale*depth,wide:-wide/depth,turn:-turn,fx:0,fade:.18});
    for (let j=-4; j<=4; j++) {
      const z=height(hull.x+span*j/(6*k),hull.y);
      glow(x+span*j/6,y+span*.15-2*z*k,span*.28,3*k,foam,Math.max(0,.29+z*.28));
    }
    if (sailing) {
      for (const side of [-1,1]) for (let j=0; j<9; j++) {
        const f = (j + (m[35].x*5)%1)/9;
        const a = x-course*span*(.41+1.32*f), b = y+side*span*(.14+.27*f);
        glow(a,b,k*9,k*3.5,foam,(1-f)*Math.abs(course));
      }
    }
    put(name,x,y,{k:scale,turn,wide,fx:0});
    if (name==="boat" && m[22].v) put("sail",x+9*scale*Math.sin(turn),y-9*scale*Math.cos(turn),{ k:scale,turn,up:m[22].v });
  });
}

function townLife({ phone, marks: m, line, put, glow, ring }: Look) {
  const k = size(phone), X = (x: number) => phone ? 180+(x-500)*k : x, Y = (y: number) => phone ? 208+(y-250)*k : y;
  const at = (x: number,y: number) => [X(x),Y(y)] as const;
  const { x:t, y:wind } = m[35], cab = m[33];
  const cable = (x: number) => 196.15-.535*x;
  for (const wire of [cable,(x: number)=>207.2-.525*x]) {
    const a=21, b=104;
    line(at(a,wire(a)+.6),at(b,wire(b)+.6),2.65*k,navy);
    line(at(a,wire(a)),at(b,wire(b)),.86*k,[1,.93,.82],.72);
  }
  for (const d of [-7,7]) {
    const x=cab.x+d;
    line(at(x,cable(x)),at(cab.x-14*Math.sin(cab.v),cab.y+14),2*k,navy);
    put("peg",...at(x,cable(x)),{k:.32*k});
  }
  put("cab",...at(cab.x,cab.y),{k,turn:cab.v,fx:0});
  const { x:swing, y:twist }=m[34], x=407-22*Math.sin(swing), y=317+22*Math.cos(swing);
  const wide=.91+.16*Math.sin(twist*2);
  line(at(407,317),at(x,y),1.45*k,navy);
  for (const d of [-10,0,10]) line(at(x,y),at(x+d*wide,y+7),1.45*k,navy);
  put("crate",...at(x,y+7),{k,wide,turn:swing*.4,fx:0});

  const beam=t*.92, shine=.22+.78*Math.max(0,Math.cos(beam))**5;
  glow(...at(580+6*Math.sin(beam),449),36*k,23*k,sun,shine);
  glow(...at(580+6*Math.sin(beam),449),10*k,12*k,foam,shine);

  // Jets leave two fountain bowls with an outward velocity. Gravity
  // determines the flight time and each expanding ring starts at impact.
  for (const d of [-1,1]) for (let i=0; i<12; i++) {
    const high=i%2, f=(t*1.57+i/12+(d===1?.25:0))%1;
    const a=691+d*(high?6:10), b=high?55:69, reach=high?6:11;
    const drop=(u: number) => at(a+d*reach*u,b-10*u+(high?23:22)*u*u);
    line(drop(f),drop(f+.07),1.6*k,foam,.88);
    if (i===2) ring(...drop(1),k*(1+5*f),k*(1+2*f),foam,1-f,.55);
  }
  // A few petals fall between gusts. Linear drag limits their fall speed.
  for (let i=0; i<7; i++) {
    const age=(t+1.4*i)%8;
    if (age>2.2) continue;
    const fall=age-(1-Math.exp(-3*age))/3;
    put("petal",...at((i%2 ? 426:586)+15*fall+wind*3,(i%2 ? 26:128)+34*fall),
      {k:.5*k,turn:age*(3+i),fade:Math.min(1,2*age,2.2-age)});
  }
  // Bank into the turn. Between short bursts of wingbeats the gulls glide.
  for (const [i,[a,b,r]] of [[119,329,88],[879,170,100],[573,585,102]].entries()) {
    const angle=t*(.38+.05*i)+2.6*i, vx=-Math.sin(angle), vy=.44*Math.cos(angle);
    const pos=at(a+r*Math.cos(angle),b+.44*r*Math.sin(angle));
    const phase=(t+i*1.8)%4.7, flap=phase<1 ? [1,2,1,0][Math.floor(phase*12)%4] : 1;
    const name="gull"+(vx>0?flap:5-flap), how={k:k*.7,turn:Math.atan2(vy,Math.abs(vx))*(vx>0?1:-1)};
    put(name,pos[0]+16*k,pos[1]+29*k,{...how,fx:1,fade:.22});
    put(name,...pos,{...how,fx:0});
  }
}

// The strips pivot at rows 16 and 32. Leave four pixels of cloth beyond
// each hinge so that a sharp bend cannot open a slit through the fabric.
function pennant({art,cels}: Look, name: string, x: number, y: number, k: number, angle: number, bends: Mark) {
  const sheet="scenes/graphs/cels", [w,h]=art.size(sheet)!;
  const [left,top,width]=cels[name].rect;
  for (const [j,theta] of [bends.x,bends.y,bends.v].entries()) {
    const turn=angle+theta, size=k*.5, dy=j===0 ? 12 : 16;
    const dx=-Math.sin(turn)*size, du=Math.cos(turn)*size;
    const from=[0,12,28][j], rows=[20,24,22][j];
    const mid=from+rows/2-(j===0 ? 4 : 16*j);
    art.add([sheet,left/w,(top+from)/h,width/w,rows/h],x+dx*mid,y+du*mid,width*size,rows*size,turn,1,30);
    x+=dx*dy;
    y+=du*dy;
  }
}

// Per square: site and distance, parent and lamp and return light, cord travel and sag.
// Marks 21 and 22 carry the postman's stride and the height of the sail.
export function draw(look: Look) {
  const { phone, marks: m, put, glow, line } = look;
  const k = size(phone), sites = Array.from({ length: 7 }, (_, i) => project(m[3 * i], phone));
  town(look);
  sea(look);
  townLife(look);
  for (let i = 1; i < sites.length; i++) {
    const { x: parent, v: light } = m[3 * i + 1], { x: pull, y: sag } = m[3 * i + 2];
    if (!pull) continue;
    const start = sites[parent], end = sites[i];
    const along = (t: number) => [
      start.x + (end.x - start.x) * t * pull - 9 * k,
      start.y + (end.y - start.y) * t * pull + (4 * sag * t * (1 - t) - 15) * k,
    ] as const;
    let prev = along(0);
    for (let n = 1; n <= 12; n++) {
      const next = along(n / 12);
      line([prev[0] + 7*k, prev[1] + 18*k], [next[0] + 7*k, next[1] + 18*k], 1.6*k, navy, .3);
      line(prev, next, (light ? 6 : 3)*k, navy);
      if (light) {
        line(prev, next, 3.6*k, [1, .71, .07], light);
        glow(...next, 35*k, 35*k, sun, .4*light);
      }
      prev = next;
    }
    const steep = Math.abs(end.y - start.y) > Math.abs(end.x - start.x);
    const flags = steep ? 3 : 5;
    for (let n = 0; n < flags; n++) {
      const [x, y] = along(steep ? .34+.17*n : .24+.13*n);
      const turn = (steep ? i===5 ? -.74 : 1.08 : .18) + (sag - 3) * .035;
      const flag = light > .5 ? "gold" : n % 2 ? "red" : "blue";
      const how = { k: k * pull * (.58 + .15 * light), turn };
      put(flag, x + 7*k, y + 18*k, { ...how, fx: 1, fade: .32 });
      pennant(look,flag,x,y,how.k,turn,m[36+5*(i-1)+n]);
    }
  }
  const runner = project(m[21], phone);
  // Walk down the centre of the stairs and step to the right of each lamp.
  const distance = Math.min(...sites.map(p => Math.hypot(p.x - runner.x, p.y - runner.y)));
  const beside = Math.max(0, 1 - distance / (46*k));
  const foot = { x: runner.x + (4 + 11*beside)*k, y: runner.y + (5 + 2*beside)*k };
  const order = [...sites.map((p, i) => ({ i, y: p.y })), { i: -1, y: foot.y }].sort((a,b) => a.y - b.y);
  for (const item of order) {
    const i = item.i;
    if (i === -1) {
      const { x, y } = foot, name = "run" + m[21].v;
      put("shade", x+3*k, y, { k: .53*k, fade: .85 });
      put(name, x+8*k, y+3*k, { k: .89*k, fx: 1, fade: .36 });
      put(name, x, y + (m[21].v === 11 ? 4*k : 0), { k: .89*k });
      continue;
    }
    const state = m[3*i+1], count = m[3*i].v;
    const x = sites[i].x - 10*k, y = sites[i].y + 5*k;
    const lamp = ["dark", "checked", "waiting"][state.y];
    const scale = k * (state.y === 2 ? .94 : .68);
    put("shade", x+4*k, y, { k: .48*scale, fade: .68 });
    put(lamp, x+8*k, y+3*k, { k: scale, fx: 1, fade: .28 });
    put(lamp, x, y, { k: scale });
    if (state.y === 2) {
      glow(x, y-20*k, 65*k, 65*k, sun, .72);
      for (const d of [-1,1]) for (const j of [-1,0,1]) {
        line([x+d*19*k, y+(-21+j*10)*k], [x+d*26*k, y+(-21+j*15)*k], 3*k, navy);
        line([x+d*19*k, y+(-21+j*10)*k], [x+d*26*k, y+(-21+j*15)*k], 1.6*k, sun);
      }
    }
    for (let j = 0; j < count; j++) {
      const px = sites[i].x + (j - (count-1)/2)*13*k, py = y+13*k;
      put("shade", px+2*k, py+3*k, { k: .24*k, fade: .6 });
      put("peg", px, py, { k: .66*k });
    }
  }
  sites.forEach(({ x,y },i) => {
    const { dx,dy,width,height } = board(i,phone);
    const how = { k:height/30,wide:width*30/(126*height) };
    put("board",x+dx+2*k,y+dy+3*k,{ ...how,fx:1,fade:.48 });
    put("board",x+dx,y+dy,{ ...how,fx:0 });
  });
}

