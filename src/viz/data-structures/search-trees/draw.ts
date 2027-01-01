import type { Look } from "@/viz/kit/paint/Painted";
import { keys } from "./tide";

const amber = [1, .51, .09] as const;
const braid = [.95, .64, .29] as const;

// All outdoor coordinates are measured in pixels on the original painting.
// On a tall screen plate() may have to grow to cover the viewport.
function morning({ put, glow, line, ink }: Look, mid: number, size: number) {
  const a=ink.subarray(12), scale=size/2;
  const X=(px:number)=>mid+(px-1440)*scale, Y=(py:number)=>250+(py-810)*scale;
  const dawn=a[1], length=1340+100*dawn;
  put("daybreak",X(2570),Y(295),{ k:size, wide:length/1024, turn:2.75, fade:.235+.058*dawn, fx:0 });
  put("daybreak",X(314),Y(340),{ k:.82*size, wide:1.2, turn:.44, fade:.135+.035*dawn, fx:0 });
  for(let i=0;i<120;i++) {
    const b=152+3*i, u=a[b], v=a[b+1], z=a[b+2];
    const fade=Math.min(1,12*u,12*(1-u),15*v,15*(1-v));
    if(i<70){
      const east=i%2===0, x=(east?2589:144)+174*u, y=266+487*v;
      if(Math.abs(u-.5)<.065) continue;
      const r=(2+z*4)*scale;
      line([X(x),Y(y)],[X(x)+r*.3,Y(y)+r],r*.62,[.91,.96,1],fade*.88);
    }else{
      const d=u*length, h=(v-.5)*(125+110*u);
      const x=X(2570-.924*d+.382*h), y=Y(295+.382*d+.924*h), r=(3+z*7)*scale;
      glow(x,y,r,r,[1,.8,.44],fade*(.53+.1*dawn),.1);
    }
  }
  for (const [i,x,y] of [[0,565,593],[1,2336,602]]) {
    const flicker=a[3+i];
    const wick=X(x+flicker*5), tip=Y(y-19-12*flicker);
    line([X(x),Y(y+10)],[wick,tip],8*scale,[1,.82,.25],.8);
    line([X(x),Y(y+6)],[wick,tip+5*scale],4*scale,[1,1,.83],.95);
    glow(X(x),Y(y),220*scale,260*scale,amber,.46+flicker*.38);
    glow(X(x+6*flicker),Y(y-9*flicker),48*scale,(70+flicker*42)*scale,[1,.9,.36],.8+flicker*.33);
  }
  for (const [i,x,y,k] of [[0,188,790,.75],[1,350,829,.7],[2,2445,1089,1]]) {
    const b=16+8*i, pose=a[b+2], name="rook"+pose;
    const how={ k:k*size, wide:i===1 || (i===2 && pose>=3) ? -1 : 1 };
    const at=X(x+a[b]), foot=Y(y+a[b+1]);
    if(pose<3) put(name,at+2*size,foot+2*size,{ ...how,fx:1,fade:.55 });
    put(name,at,foot,how);
  }
}

function rigging({put, line, ink, phone}: Look, mid: number, k: number, floors: Look["marks"]) {
  const roof=phone?12:3;
  for(let j=-4;j<=4;j++) {
    const x=mid+j*(phone?49:103);
    put("beam",x,roof-7*k,{k:.72*k,wide:phone?1.24:1.35});
    put("beam",x,roof-7*k,{k:.72*k,wide:phone?1.24:1.35,fx:1,fade:.62});
  }
  for(let i=0;i<7;i++) {
    const {x,y,v}=floors[i], b=12+40+16*i, turn=ink[b+14];
    const stop=v?y-63*k:roof+27*k;
    const left=x-20*k, tail=roof+(31+i%3*5)*k;
    const end=[left+Math.sin(turn)*(tail-roof),roof+Math.cos(turn)*(tail-roof)] as const;
    line([left,roof],end,1.9*k,braid,.68);
    put("tongue",...end,{k:.34*k,turn:-turn});
    for(let j=0;j<7;j++){
      const bend=k*Math.min(1,(stop-roof)/125);
      const start=[x+ink[b+j]*bend,roof+(stop-roof)*j/7] as const;
      const finish=[x+ink[b+j+1]*bend,roof+(stop-roof)*(j+1)/7] as const;
      line(start,finish,2.6*k,[.33,.15,.065]);
      line(start,finish,1.6*k,braid,.76,(stop-roof)*.27);
    }
    put("sheave",x-10*k,roof,{k:.71*k,turn:(stop-roof)/(10*k)});
  }
}

// Four marks per lane (key, landing, two angles and check, flight), then the
// ringer, the search clock and finally the treads in parent-to-child order.
export function draw(look: Look) {
  const { plate, put, point, line, glow, area, marks: m, input, phone } = look;
  const mid = phone ? 180 : 500, k = phone ? .53 : 1;
  const walker = m[28], clock = m[29], target = input[1];
  morning(look,mid,plate(area,mid,250,phone ? .7 : 1));

  let next = 30;
  const lanes = keys.map((key, i) => {
    const [cap, floor, swing, flight] = m.slice(4*i, 4*i+4);
    const steps = floor.v ? m.slice(next, next + flight.y) : [];
    next += steps.length;
    return { key, cap, floor, swing, steps };
  });
  const live = lanes.filter(l => l.floor.v).sort((a,b) => a.floor.y-b.floor.y);
  rigging(look,mid,k,lanes.map(l=>l.floor));
  const hero="walk"+(Math.abs(walker.v)-1);
  const actor={k:phone?.63:.95,wide:Math.sign(walker.v)};
  // Plant the rear boot on the lip while the knees bend.
  const pose=Math.abs(walker.v)-1;
  const x=walker.x+actor.k*actor.wide*([0,0,0,0,0,6,4,9,8][pose]), y=walker.y;
  const [lx,ly]=point(hero,"flame",x,y,actor);
  const flame=.85+look.ink[17]*.32;
  const lightAt=(x:number,y:number)=>flame*Math.max(0,1-Math.hypot(x-lx,y-ly)/(130*k))**2;
  glow(lx,ly,410*k,347*k,amber,.39*flame,.2);
  // Cast onto the masonry before putting up any of the flights.
  for (const { floor:{x,y}, swing, steps, key } of live) {
    const dx=(8+11*Math.sign(x-lx)*lightAt(x,y))*k;
    for(const r of [-3,0,3]) {
      const shade={ k,fx:1,fade:.24 };
      put("landing",x+dx+r*k,y+11*k,shade);
      put(key%2?"sun":"oak",x+dx+r*k,y-53*k,{ ...shade,k:.79*k,turn:swing.x });
      for (const p of steps) {
        if (p.v<1) put("tread",p.x+dx+r*k,p.y+10*k,{ ...shade,fade:.18*(1-p.v),wide:Math.abs(steps[1].x-steps[0].x)/(35*k) });
      }
    }
    for(const side of [-1,1]) {
      const end=x+side*38*k;
      // Iron wall sockets carry two short projecting corbels.
      const mount=end+side*9*k;
      put("beam",end,y-6*k,{ k:k*.38,wide:.68,turn:-side*.89 });
      put("beam",end,y-6*k,{ k:k*.38,wide:.68,turn:-side*.89,fx:1,fade:.51 });
      put("sheave",mount,y-17*k,{k:k*.36});
      put("sheave",mount,y-17*k,{k:k*.36,fx:1,fade:.43});
      line([x,y-75*k],[end,y],1.2*k,[.66,.46,.27],swing.v<0?.24:.64);
    }
  }
  for(const r of [-3,0,3]) put(hero,walker.x-(12+r)*k*actor.wide,walker.y+9*k,{...actor,fx:1,fade:.24});

  for (const { swing, steps } of live) {
    const shade = Math.max(0, -swing.v), lit = swing.v > 0;
    const pitch = Math.abs(steps[1].x-steps[0].x);
    // A dark stringer under the unfolded boards joins even the steepest flight.
    const end = steps.findLast(p => p.v < .3);
    if (end && end !== steps[0]) {
      line([steps[0].x,steps[0].y+6*k], [end.x,end.y+6*k], 5*k, [.32,.13,.06], 1-shade*.75);
    }
    for (const p of steps) {
      if (p.v >= 1) continue;
      const how = { k: phone ? .62 : .96, wide: (pitch + (phone ? 4 : 6))/(35*(phone ? .62 : .96)),
        turn: Math.sign(steps[1].x-steps[0].x)*p.v*1.5, fade: 1-p.v };
      put("tread",p.x+2,p.y+4,{ ...how, fx:1, fade:how.fade*.55 });
      put("tread",p.x,p.y,how);
      if (shade) put("tread",p.x,p.y,{ ...how, fx:1, fade:shade*.81 });
      glow(p.x,p.y,pitch*2.5,21*k,amber,(lit?.43:0)+.92*lightAt(p.x,p.y));
    }
  }

  for (const { floor, swing, key } of live) {
    const { x,y } = floor, lit = swing.v>0, shade = Math.max(0,-swing.v);
    const hit = lit && key===target;
    const name = key%2 ? "sun" : "oak", pivot = y-63*k, size = .79*k;
    const bell = { k:size, turn:swing.x };
    const clapper = { k:.63*k, turn:swing.y };
    // A joint inside the bell carries the clapper. Its angular velocity is
    // independent of the bell's until it strikes the lip.
    const jointX = x-35*k*Math.sin(swing.x), jointY = pivot+35*k*Math.cos(swing.x);
    put("landing",x+3*k,y+6*k,{ k,fx:1,fade:.65 });
    put("landing",x,y,{ k, wide:phone?1:1.1 });
    if (lit) glow(x,pivot+30*k,175*k,150*k,amber,hit ? .65 : .27);
    put("tongue",jointX,jointY,clapper);
    put(name,x+4*k,pivot+4*k,{ ...bell,fx:1,fade:.42 });
    put(name,x,pivot,bell);
    if (shade) {
      put("landing",x,y,{ k,wide:phone?1:1.1,fx:1,fade:.76*shade });
      put("tongue",jointX,jointY,{ ...clapper,fx:1,fade:.8*shade });
      put(name,x,pivot,{ ...bell,fx:1,fade:.79*shade });
    }
    if (lit) {
      glow(x,y,85*k,22*k,amber,hit ? .72 : .36);
      glow(x-9*k,pivot+20*k,44*k,53*k,[1,.8,.28],hit ? .75 : .4);
    }
    glow(x,y-30*k,96*k,114*k,amber,lightAt(x,y-30*k));
    const plaque={k:phone?.46:.62,wide:phone?.85:1.22};
    put(key===target?"ruby":"blue",x,y+(phone?17:21),plaque);
    if(lit) glow(x,y+(phone?17:21),100*k,44*k,amber,hit?.55:.29);
    if (hit && clock.v>=0 && clock.v<.72) {
      const flash = (1-clock.v/.72);
      glow(jointX,jointY,190*k,180*k,[1,.72,.26],flash*.85);
    }
  }

  const gallery = { k:phone ? .8 : 1, wide:phone ? .535 : 1 };
  put("gallery",mid,398,{ ...gallery,fx:1,fade:.6 });
  put("gallery",mid,391,gallery);
  for (const { cap, floor, key } of lanes) {
    const name = !floor.v ? "jade" : key===target ? "ruby" : "blue";
    const how = { k:phone ? .82 : 1, wide:phone ? .55 : 1 };
    put(name,cap.x,cap.y+3,{ ...how,fx:1,fade:.72 });
    put(name,cap.x,cap.y,how);
    if (floor.v && m[4*(key-1)+2].v>0) glow(cap.x,cap.y,112*k,60,amber,key===target?.56:.3);
  }
  put(hero,x+2*k,y+2*k,{ ...actor,fx:1,fade:.58 });
  put(hero,x,y,actor);
  if (pose===5 || pose>=7) {
    const bell=m[4*(target-1)+1], turn=m[4*(target-1)+2].x;
    const hand=pose===5 ? [x+24*actor.k*actor.wide,y-67*actor.k] as const : point(hero,"loop",x,y,actor);
    const lip=[bell.x-40*k*Math.sin(turn),bell.y-63*k+40*k*Math.cos(turn)] as const;
    line(hand,lip,3.3*k,[.25,.09,.02]);
    line(hand,lip,1.65*k,braid);
  }
  glow(lx,ly,126*k,118*k,amber,.63*flame);
  glow(lx,ly,32*k,30*k,[1,.8,.31],flame);
}
