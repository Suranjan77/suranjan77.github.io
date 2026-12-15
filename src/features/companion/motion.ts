import { beside, between, centre, clamp, distance, gaze, incline, inView, ledges, lerp, nearestBall, onRail, prediction, railSpot, safeRest, type Point, type Rail } from "./world";
import { attend, thumbPosition, viewfinder } from "./attention";
import { fieldNotes, lessonAt, signature, type Act } from "./fieldNotes";
import { inkEffects } from "./ink";
import { impulses, repertoire } from "./impulse";
import { moment, type Gesture } from "./moments";
import { canInspect, inspect, liveReply, localJoke, locate, subjectAt, type Observation } from "./observe";
import { pickGlyph, pickMusing } from "./thoughts";
import type { Mood } from "./Inkling";

type Action =
  | "idle" | "walk" | "balance" | "wobble" | "slide" | "fall" | "land" | "leap"
  | "held" | "sleep" | "peek" | "delight" | "warp" | "rewind" | "dance" | "juggle"
  | "doodle" | "stretch" | "startle" | "curious" | "study" | "adjust" | "perform"
  | "swing" | "splat" | "ball" | Gesture;

export type MotionCommand = "walk" | "trick" | "come" | "warp" | "rewind" | "hang" |
  "ball" | "splat" | "leak" | "twins" | "science" | "inspect" | "point" | "joke" | "reading";

type Cues = {
  comment: (text: string, mood: Mood, duration?: number) => void;
  pat: (keyboard: boolean, aside?: string) => void;
  explain: (text: string) => void;
  kit: (act?: Act) => void;
  hush: () => void;
  pause: () => void;
};

const gravity = 1550; // CSS px/s²
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const ease = (t: number) => t*t*(3-2*t);
const turn = Math.PI * 2;
type Grip = { id: number; start: Point; last: Point; offset: Point; velocity: Point; time: number; moved: boolean };

/** One cancellable sequence at a time. CSS handles the movement between tricks. */
export function inhabit(root: HTMLElement, actor: HTMLElement, slot: HTMLElement, quiz: boolean, path: string, cues: Cues) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const opts = { signal: events.signal, passive: true };
  const ink = quiz ? undefined : inkEffects(actor);
  const lens = viewfinder(el => reveal(el,inspect(el,path)), () => { cues.hush(); reset(); });
  const slug = lessonAt(path);
  let size = actor.offsetWidth;
  let foot: Point = { x: 0, y: 0 };
  let tilt = 0, facing = 1, frame = 0, timer = 0;
  let sleeping = false, chatting = false, disposed = false, onLine = false;
  let action: Action = "idle";
  let scroll = scrollY;
  let pointer: Point | null = null;
  let gazeX = "", gazeY = "";
  let held: Grip | null = null;
  let attempts = 0, tricks = 0, jokes = 0, touches = 0;
  let rail = quiz ? null : prediction();
  let lastReaction = -Infinity;
  let lastSubject: Element | null = null;
  let lastGreeting = -Infinity;
  let wiggle = { dir:0, flips:0, time:0 };
  let bleeding = false;
  let replaying = false;
  let hiddenAt = 0;
  let doodle: HTMLElement | undefined;
  let aside: { text: string; until: number } | undefined;
  // Rewind records only Pip's coordinates. No page snapshots or learner input.
  const trail: { p: Point; tilt: number; facing: number; time: number }[] = [];
  let lastSample = -Infinity;
  const blocked = () => disposed || sleeping || chatting || held || document.hidden || lens.active() || document.querySelector("dialog[open]");
  const calm = () => ["idle","balance","peek","adjust","study","curious","perform","divide","shutters","compress","steady","topple"].includes(action);
  const limit = (p: Point) => ({
    x: clamp(p.x, size * .54, innerWidth - size * .54),
    y: clamp(p.y, size * .95, innerHeight - 9),
  });

  function nest(): Point {
    const r = slot.getBoundingClientRect();
    if (r.width && r.top >= 0 && r.bottom <= innerHeight) return limit({ x:r.left + r.width/2, y:r.bottom - 1 });
    const edge = size*.69;
    const y = Math.min(innerHeight-12, Math.max(size+10, innerHeight*.25));
    const right = innerWidth - edge;
    for (const top of [y, innerHeight-12, size+6, innerHeight*.52, innerHeight*.72]) {
      for (const x of [right,edge]) if (safeRest({ x, y:top },size)) return { x, y:top };
    }
    // On dense phone layouts look for a break in the type before using an edge.
    const perch = ledges().find(p => safeRest(p,size));
    if (perch) return perch;
    // If even the margins are occupied, scroll away with the header. A keyboard
    // user can still focus Pip. The next clear margin brings him back.
    if (!quiz && scrollY > 0) root.dataset.tucked = "";
    return { x:right, y:innerHeight - 12 };
  }

  function pose(next: Action, act?: Act) {
    action = next;
    actor.dataset.action = next;
    if (actor.dataset.act !== act) {
      if (act) actor.dataset.act = act;
      else delete actor.dataset.act;
      cues.kit(act);
    }
  }

  function look(target: Point) {
    const eye = gaze(target,foot,size,tilt,facing);
    const x = eye.x.toFixed(1)+"px", y = eye.y.toFixed(1)+"px";
    if (x !== gazeX) actor.style.setProperty("--gaze-x",gazeX=x);
    if (y !== gazeY) actor.style.setProperty("--gaze-y",gazeY=y);
  }

  function place(p: Point, angle = 0) {
    const time = performance.now();
    if (!replaying && action !== "warp" && time - lastSample >= 23 &&
        (!trail.length || distance(p,trail[trail.length-1].p) > .2 || tilt !== angle)) {
      trail.push({p,tilt:angle,facing,time});
      if (trail.length > 160) trail.shift();
      lastSample = time;
    }
    if (bleeding && !media.matches && distance(p,foot) > .08) ink?.drip({ x:p.x, y:p.y-size*.12 },size);
    foot = p;
    tilt = angle;
    root.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0)`;
    actor.style.transform = `rotate(${angle.toFixed(2)}deg) scaleX(${facing})`;
    actor.style.setProperty("--facing", String(facing));
  }

  function stop() {
    delete root.dataset.ambient;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    onLine = replaying = bleeding = false;
    ink?.clear();
    lens.clear();
    doodle?.remove();
    doodle = undefined;
    delete actor.dataset.walking;
    for (const prop of ["translate","scale","rotate","clip-path","--yaw","--pitch"]) actor.style.removeProperty(prop);
    for (const prop of ["--aperture","--altitude","--shadow"]) root.style.removeProperty(prop);
    delete root.dataset.portal;
    delete root.dataset.perch;
    delete root.dataset.tucked;
  }

  function wait(ms: number, next: () => void) {
    clearTimeout(timer);
    timer = window.setTimeout(() => { if (!disposed && !held && !document.hidden) next(); },ms);
  }

  function animate(duration: number, render: (t: number) => void, done: () => void) {
    const from = performance.now();
    const tick = (time: number) => {
      if (disposed || held || sleeping || document.hidden) return;
      if (media.matches || document.querySelector("dialog[open]")) return reset();
      const t = clamp((time - from) / duration, 0, 1);
      render(t);
      if (t < 1) frame = requestAnimationFrame(tick);
      else done();
    };
    render(0);
    frame = requestAnimationFrame(tick);
  }

  function balance(track: Rail, x = foot.x) {
    rail = track;
    onLine = true;
    root.dataset.perch = "line";
    pose("balance");
    place(onRail(track,clamp(x,track.a.x+size*.52,track.b.x-size*.8)),incline(track));
    if (pointer) look(pointer);
  }

  function rest() {
    stop();
    const track = quiz ? null : prediction();
    if (!sleeping && !media.matches && track && foot.x >= track.a.x && foot.x < track.b.x &&
        Math.abs(onRail(track,foot.x).y - foot.y) < 12) return balance(track);
    pose(sleeping ? "sleep" : "idle");
    const p = quiz || !safeRest(foot,size) ? nest() : foot;
    root.dataset.perch = "page";
    place(p);
    if (pointer && !media.matches && !sleeping) look(pointer);
  }

  function reset() {
    if (held || disposed) return;
    stop();
    attention?.clear();
    trail.length = 0;
    size = actor.offsetWidth;
    rail = quiz ? null : prediction();
    if (rail && !sleeping && !media.matches && !chatting) {
      const start = railSpot(rail,size,rail.b.y > rail.a.y ? .74 : .22);
      facing = start.x < (rail.a.x+rail.b.x)/2 ? 1 : -1;
      balance(rail,start.x);
    } else {
      root.dataset.perch = "nest";
      pose(sleeping ? "sleep" : "idle");
      const home = nest();
      facing = home.x > innerWidth*.6 ? -1 : 1;
      place(home);
    }
  }

  function land(next: () => void) {
    pose("land");
    place(foot);
    wait(290,next);
  }

  function jump(to: Point, next: () => void, spin = false) {
    const from = foot, end = limit(to);
    const duration = clamp(300+distance(from,end)*.65,360,820);
    const height = Math.min(Math.max(0,Math.min(from.y,end.y)-size),18+duration*duration*.00015);
    facing = end.x < from.x ? -1 : 1;
    pose("leap");
    animate(duration,t => {
      const p = between(from,end,t);
      const lift = 4*t*(1-t);
      p.y -= height*lift;
      root.style.setProperty("--altitude",height*lift+"px");
      root.style.setProperty("--shadow",String(.19-.15*lift));
      actor.style.scale = String(1+lift*(spin ? .42 : .14));
      place(p,facing*(spin ? 360*ease(t) : 13*Math.sin(turn*t)));
      look(end);
    },() => {
      actor.style.removeProperty("scale");
      land(next);
    });
  }

  function walk(to: Point, next: () => void, balancing = false) {
    const from = foot;
    facing = to.x < from.x ? -1 : 1;
    const duration = clamp(distance(from,to)/size*(balancing ? 840 : 620),360,3500);
    actor.style.setProperty("--stride",balancing ? "490ms" : "370ms");
    actor.dataset.walking = "";
    pose(balancing ? "balance" : "walk");
    look(to);
    animate(duration,t => {
      const p=between(from,to,t);
      if (balancing && rail) place(onRail(rail,p.x), incline(rail)+3*Math.sin(t*turn*2));
      else place(p);
    },() => { delete actor.dataset.walking; next(); });
  }

  function splat(next: () => void) {
    if (!ink) return land(next);
    pose("splat");
    bleeding = false;
    place(foot);
    const draw = ink.splash(foot,size);
    animate(1780,draw,() => {
      ink.clear();
      pose("adjust");
      wait(440,next);
    });
  }

  // Positive y points down. Only a hard impact breaks surface tension.
  function drop(floor: number, vx: number, vy: number, next: () => void, messy = false, bounce = true) {
    const from = foot, angle = tilt;
    const dy = Math.max(0,floor-from.y);
    const seconds = Math.max(.08,(Math.sqrt(vy*vy+2*gravity*dy)-vy)/gravity);
    const direction = vx < 0 ? -1 : 1;
    const impact = vy+gravity*seconds;
    const spin = bounce && (Math.abs(vx)>190 || dy>size*2 || messy);
    pose("fall");
    animate(seconds*1000,t => {
      const dt = t*seconds;
      const y = from.y+vy*dt+gravity*dt*dt/2;
      const p = limit({ x:from.x+vx*dt, y });
      const inverted = Math.abs(angle) > 95;
      if (inverted) p.y = Math.min(innerHeight-9,y);
      const sign = inverted ? Math.sign(angle) : direction;
      place(p,lerp(angle,spin ? sign*360 : 0,inverted ? ease(t) : t));
    },() => {
      if (messy || (impact>765 && bounce)) return splat(next);
      const rebound = Math.min(155,impact*.26);
      if (bounce && rebound > 80) {
        place(foot);
        drop(floor,vx*.24,-rebound,next,false,false);
      } else land(next);
    });
  }

  function warp(to: Point, done: () => void) {
    const origin = foot, destination = limit(to);
    pose("warp");
    trail.length = 0;
    root.dataset.portal = "open";
    animate(1520,t => {
      const entering = t < .5;
      const phase = entering ? t*2 : (1-t)*2;
      const depth = clamp((phase-.18)/.66,0,1);
      const aperture = Math.min(1,phase*5,(1-phase)*6);
      root.style.setProperty("--aperture",String(aperture));
      place(entering ? origin : destination);
      actor.style.clipPath = "inset(-25% -25% "+depth*110+"%)";
      actor.style.translate = "0 "+depth*35+"%";
      actor.style.scale = String(1-depth*.65);
      actor.style.rotate = "y "+depth*(entering ? 78 : -78)+"deg";
    },() => { stop(); land(done); });
  }

  function rewind() {
    let i = trail.length-1;
    while (i>0 && trail[i].time-trail[i-1].time < 650) i--;
    const frames = trail.slice(i).reverse();
    trail.length = 0;
    if (frames.length < 2) return jump({x:foot.x+(foot.x>innerWidth/2?-105:105),y:foot.y},() => trail.length>=2 ? rewind() : rest(),true);
    replaying = true;
    pose("rewind");
    animate(clamp(frames.length*17,700,1900),t => {
      const index = t*(frames.length-1);
      const a = frames[Math.floor(index)], b = frames[Math.ceil(index)];
      facing = a.facing;
      place(between(a.p,b.p,index%1),lerp(a.tilt,b.tilt,index%1));
    },rest);
  }

  function slip(track: Rail) {
    const from = foot;
    onLine = true;
    pose("wobble");
    animate(470,t => {
      const current = rail ?? track;
      place(onRail(current,from.x),incline(current)+21*Math.sin(t*10)*t);
    },() => {
      const slope = rail ?? track;
      const downhill = slope.b.y >= slope.a.y ? 1 : -1;
      facing = downhill;
      pose("slide");
      const edge = downhill>0 ? slope.b.x-size*.7 : slope.a.x;
      look(onRail(slope,edge));
      const duration = clamp(Math.sqrt(2*Math.abs(from.x-edge)/(540+Math.abs(incline(slope))*24))*1000,310,1070);
      bleeding = true;
      animate(duration,t => {
        const current = rail ?? slope;
        place(onRail(current,lerp(from.x,edge,t*t)),incline(current)-downhill*34*t);
      },() => {
        onLine = false;
        root.dataset.perch = "floor";
        drop(slope.floor,downhill*90,-36,() => {
          attempts++;
          pose("adjust");
          const line = attempts===1 ? "I have discovered gravity." : pick(["The floor caught me.", "A small error in my model.", "I may have overfit the landing."]);
          cues.comment(line,"slip",2100);
          wait(1960,() => {
            cues.hush();
            if (attempts===1) rewind();
            else reset();
          });
        });
      });
    });
  }

  function tryLine() {
    const track = prediction();
    if (!track) return walk(limit({x:foot.x+(foot.x>innerWidth/2?-1:1)*size*2,y:foot.y}),rest);
    rail = track;
    const begin = () => {
      onLine = true;
      root.dataset.perch = "line";
      const end = between(track.a,track.b,foot.x<(track.a.x+track.b.x)/2?.70:.25);
      walk(end,() => slip(rail ?? track),true);
    };
    if (Math.abs(foot.y-onRail(track,foot.x).y)<10) begin();
    else jump(between(track.a,track.b,.25),begin);
  }


  function hang(edge?: Point) {
    const track = edge ? null : prediction();
    const mid = clamp(foot.x,size,innerWidth-size);
    const rule = [...document.querySelectorAll(".bk-rule,.nb-spread,.lab-tools,.grad-toolbar,.vector-toolbar,.bayes-switch-bar")]
      .map(el => el.getBoundingClientRect()).find(r => inView(r) && r.top>4 && r.top+size*1.3<innerHeight);
    const anchor = edge ?? (track ? railSpot(track,size,.64,true) :
      rule ? {x:clamp(mid,rule.left+size*.8,rule.right-size*.8),y:rule.top+1} : {x:mid,y:3});
    const landing = track ? railSpot(track,size,.37) : anchor;
    const from = foot, angle = tilt;
    const sign = anchor.x > innerWidth/2 ? -1 : 1;
    const high = anchor.y < size;
    const hook = high ? 137 : 0;
    const spin = () => {
      pose("swing");
      root.dataset.perch = track ? "line" : "edge";
      animate(3250,t => {
        // Hook both feet, swing through vertical, then lose energy on each return.
        const u = t*5.4;
        const descent = 1-Math.exp(-1.07*u)*(Math.cos(3*u)+1.07/3*Math.sin(3*u));
        const up = track ? ease(clamp((t-.78)/.22,0,1)) : 0;
        const live = track && rail;
        const p = live ? onRail(live,lerp(anchor.x,landing.x,up)) : anchor;
        const degrees = sign*((hook+(180-hook)*descent)*(1-up)+360*up);
        place(p,(live ? incline(live) : 0)+degrees);
        look(pointer ?? {x:p.x+sign*24,y:p.y+size*1.4});
        if (t>.32 && t<.7 && Math.sin(49*t)>.94) ink?.drip({x:p.x+size*.84*Math.sin(tilt*Math.PI/180),y:p.y+size*.94},size);
      },() => {
        if (track && rail) {
          if (root.dataset.ambient) stop();
          balance(rail,landing.x);
        }
        else {
          bleeding = true;
          drop(innerHeight-12,0,0,reset,true);
        }
      });
    };
    if (distance(from,anchor)<5) return spin();
    pose("leap");
    animate(510,t => {
      const p = between(from,anchor,ease(high ? t*t : t));
      const rotate = high ? sign*hook*ease(Math.min(1,1.45*t)) : -sign*45*Math.sin(Math.PI*t);
      place(p,lerp(angle,track ? incline(track) : 0,t)+rotate);
    },spin);
  }

  function playBall(source?: Element) {
    if (!ink) return;
    const track = prediction();
    const point = source ?? nearestBall(track
      ? between(track.a,track.b,foot.x<(track.a.x+track.b.x)/2 ? .8 : .18) : foot);
    if (track && (foot.x < track.a.x || foot.x>track.b.x || Math.abs(onRail(track,foot.x).y-foot.y)>14)) {
      return jump(railSpot(track,size,.24), () => playBall(point));
    }
    if (!track && foot.y < 1.7*size) return jump({ x:foot.x, y:size*2.1 }, () => playBall(point));
    const baseline = foot;
    const origin = point ? centre(point.getBoundingClientRect()) :
      limit({x:foot.x+(foot.x > innerWidth/2?-1:1)*size*1.8,y:foot.y-size*.15});
    const dir = foot.x < size*1.25 ? 1 : foot.x > innerWidth-size*1.25 ? -1 : origin.x<foot.x ? -1 : 1;
    facing = dir;
    const colour = point?.matches(".bk-fit-handle") ? "#28584e" : point?.matches(".bk-sample") ? "#bb552f" : "#d98539";
    const draw = ink.ball(origin,size,colour);
    const slope = track && Math.abs(onRail(track,baseline.x).y-baseline.y)<10 ? incline(track) : 0;
    const rad = slope*Math.PI/180;
    const contact = (x: number,y: number) => ({
      x: baseline.x + size*(dir*x*Math.cos(rad)+y*Math.sin(rad)),
      y: baseline.y + size*(dir*x*Math.sin(rad)-y*Math.cos(rad)),
    });
    const hand = contact(.47,.63), boot = contact(.34,.16), head = contact(-.05,.95);
    const hops = [
      {end:.21,to:hand,height:.67}, {end:.35,to:boot,height:.05},
      {end:.57,to:head,height:.52}, {end:.76,to:hand,height:.56}, {end:1,to:origin,height:.72},
    ];
    pose("ball");
    animate(2640,t => {
      const i = hops.findIndex(h => h.end>=t);
      const hop = hops[i];
      const begin = i ? hops[i-1].end : 0;
      const from = i ? hops[i-1].to : origin;
      const u = (t-begin)/(hop.end-begin);
      const lift = Math.max(0,Math.min(size*hop.height,Math.min(from.y,hop.to.y)-size*.16));
      const scale = Math.min(1,.32+8*Math.min(t,1-t));
      const ball = draw(from,hop.to,lift,u,scale);
      const bop = Math.exp(-Math.pow((t-.578)*32,2));
      const kick = Math.exp(-Math.pow((t-.355)*25,2));
      const reach = Math.sin(Math.PI*u);
      actor.style.setProperty("--kick",(-79*kick)+"deg");
      actor.style.setProperty("--squash",String(1-.25*bop+.055*kick));
      actor.style.setProperty("--lean",((i===2?-12:7)*reach)+"deg");
      place(baseline,slope - dir*9*kick);
      look(ball);
    },() => {
      ink.clear();
      pose("adjust");
      wait(780,rest);
    });
  }

  function leak() {
    const dir = foot.x>innerWidth/2 ? -1 : 1;
    const from = foot;
    const track = prediction();
    const across = limit({x:foot.x+dir*Math.min(innerWidth*.44,360),y:foot.y});
    const to = track ? railSpot(track,size,foot.x<(track.a.x+track.b.x)/2 ? .76 : .2) :
      safeRest(across,size) ? across : ledges().filter(p => distance(foot,p)>size*1.6)
        .sort((a,b) => distance(across,a)-distance(across,b)).find(p => safeRest(p,size))
        ?? limit({x:foot.x,y:foot.y+(foot.y>innerHeight/2 ? -1 : 1)*size*3.6});
    bleeding = true;
    jump(to,() => {
      bleeding = false;
      pose("startle");
      look(from);
      if (root.dataset.ambient) return wait(480,() => jump(from,rest,true));
      wait(510,() => {
        cues.comment("Oh. I’m plotting myself.","trip",1550);
        wait(1150,() => { cues.hush(); jump(from,rest,true); });
      });
    },true);
  }

  function launchSplat() {
    const track = prediction();
    const from = foot;
    const end = track ? railSpot(track,size,.28) :
      limit({x:clamp(foot.x,size*1.22,innerWidth-size*1.22),y:Math.max(foot.y,size*3.9)});
    const ceiling = root.dataset.ambient ? document.querySelector(".bk-frontis svg")?.getBoundingClientRect().top ?? 0 : 0;
    const height = Math.max(0,Math.min(innerHeight*.54,size*3.1,end.y-size-ceiling));
    const top = { x:end.x, y:end.y-height };
    pose("leap");
    bleeding = true;
    animate(510,t => {
      place(between(from,top,1-(1-t)**2),facing*360*ease(t));
    },() => drop(end.y,0,0,rest,true));
  }

  function perform(act: Act, after = rest) {
    pose("perform",act);
    wait(2040,after);
  }

  function mime(gesture: Gesture, act?: Act) {
    pose(gesture,act);
    wait(2040,rest);
  }

  const acrobatics = repertoire("ball","swing","splat","leak","divide");
  const fidget = repertoire("juggle","dance","stretch","adjust","curious","steady","shutters","delight");
  const gadget = repertoire("orbit","signal","toss","pulse","spring","scan","scatter","pendulum");
  const crossing = repertoire("warp","walk");
  let beat = 0;
  function improvise() {
    if (blocked() || root.dataset.tucked !== undefined || actor.dataset.walking !== undefined ||
        (action !== "idle" && action !== "balance") || actor.matches(":focus-visible")) return;
    const plot = onLine && prediction();
    if (!plot && !safeRest(foot,size)) return;
    const big = beat++ % 2 === 0;
    // Only the homepage plot is a playground. Elsewhere the entire act is clipped
    // to Pip's existing footprint. No target, popover, sound or change of focus.
    root.dataset.ambient = "pocket";
    const clearLine = plot && Math.abs(incline(plot)) < 16;
    if (clearLine && beat%6===4) {
      root.dataset.ambient = "plot";
      const destination = railSpot(plot,size,foot.x<(plot.a.x+plot.b.x)/2 ? .74 : .23);
      if (crossing()==="warp") return warp(destination,rest);
      rail = plot;
      return walk(destination,rest,true);
    }
    if (!big && beat%4===2) return perform(beat%8===2 ? signature(path) : gadget());
    const move = big ? acrobatics() : fidget();
    if (clearLine && big) {
      root.dataset.ambient = "plot";
      if (move === "swing") return hang();
      if (move === "ball") return playBall();
      if (move === "leak") return leak();
      if (move === "splat") return launchSplat();
    }
    pose(move === "leak" ? "leap" : move);
    wait(move==="swing" ? 2680 : move==="adjust" ? 970 : 2040,rest);
  }

  function interrupt() {
    if (!root.dataset.ambient || disposed) return;
    if (root.dataset.ambient === "plot") reset();
    else rest();
  }

  function playful() {
    const list: Action[] = ["juggle","dance","doodle","stretch"];
    const next = list[Math.floor(touches/2)%list.length];
    touches+=2;
    pose(next);
    if (next === "doodle") {
      const stain = doodle = document.createElement("span");
      stain.className = "pip-doodle-mark";
      stain.setAttribute("aria-hidden","true");
      stain.textContent = pickGlyph(path);
      stain.style.left = clamp(foot.x+facing*size*.61,16,innerWidth-16)+"px";
      stain.style.top = foot.y-11+"px";
      document.body.append(stain);
    }
    wait(next==="stretch" ? 1320 : 2030,rest);
  }

  function trick() {
    const show = [() => playBall(), () => hang(), launchSplat, leak, () => mime("divide"), () => perform(signature(path)),
      playful, () => jump({x:foot.x+(foot.x>innerWidth/2?-85:85),y:foot.y},rest,true)];
    show[tricks++%show.length]();
  }

  function tiltChanged() {
    const old = rail;
    rail = prediction();
    if (!rail || blocked() || media.matches || action==="swing" || action==="slide" || action==="wobble") return;
    if (!onLine && !calm() && action!=="ball") return;
    const track = rail;
    const change = old ? Math.abs(incline(old)-incline(track)) : 0;
    const x = clamp(foot.x,track.a.x+size*.75,track.b.x-size);
    stop();
    cues.hush();
    balance(track,x);
    if (change>8 || Math.abs(incline(track))>=22) return slip(track);
    look(track.b);
    actor.dataset.walking = "";
    wait(450,() => { delete actor.dataset.walking; });
  }

  function reveal(el: Element, item: Observation) {
    stop();
    cues.hush();
    chatting = true;
    let r = el.getBoundingClientRect();
    if (!inView(r) || r.bottom>innerHeight || r.top<0) {
      el.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
      scroll = scrollY;
      r = el.getBoundingClientRect();
    }
    const dest = beside(r,size,foot);
    const target = centre(r);
    const go = () => {
      lens.mark(el);
      facing = target.x < foot.x ? -1 : 1;
      place(foot);
      look(target);
      cues.explain(item.text);
      perform(item.act,() => { pose("study"); look(target); });
    };
    if (dest && !media.matches && distance(foot,dest)>size*.75) jump(dest,go);
    else {
      if (!safeRest(foot,size) || distance(foot,target)<size) place(dest ?? nest());
      go();
    }
  }

  function beginInspect() {
    pose("study");
    lens.start();
    cues.comment("Tap a control, graph or link. Tab and Enter work too. Esc cancels.","think",16000);
    wait(16000,() => { lens.clear(); cues.hush(); reset(); });
  }

  function respond(el: Element, resetPressed: boolean) {
    if (blocked() || quiz) return;
    const bit = resetPressed ? undefined : moment(slug,el);
    // Let the learner solicit the punchline by patting Pip. Never talk over the reading.
    aside = bit && { text:bit.aside, until:performance.now()+16000 };
    if (media.matches || !calm()) return;
    stop();
    cues.hush();
    const r = el.getBoundingClientRect();
    const dest = beside(r,size,foot);
    const target = centre(r);
    lastReaction = performance.now();
    lastSubject = el;
    const reaction = () => {
      facing = target.x < foot.x ? -1 : 1;
      place(foot);
      look(target);
      if (resetPressed) {
        pose("adjust");
        wait(970,rest);
      } else if (el.matches("summary")) perform("scan");
      else {
        if (bit?.gesture) return mime(bit.gesture,bit.act);
        const act = bit?.act ?? liveReply(path)?.act ?? signature(path);
        const input = el instanceof HTMLInputElement && el.type==="range" ? el : null;
        if (input && (input.value===input.min || input.value===input.max)) {
          pose("startle");
          wait(415,() => perform(act));
        } else perform(act);
      }
    };
    // Only hop through white space alongside the page. On a phone, react in place.
    if (dest && distance(foot,dest)>size && Math.abs(foot.x-dest.x)<size*1.3 && innerWidth>900) jump(dest,reaction);
    else reaction();
  }

  function notice(el: Element) {
    if (blocked() || quiz || !calm() || media.matches) return;
    const r = el.getBoundingClientRect();
    if (!inView(r)) return;
    look(centre(r));
    const now = performance.now();
    if (onLine || action!=="idle" || now-lastReaction<1100 || lastSubject === el && now-lastReaction<5000) return;
    lastReaction = now;
    lastSubject = el;
    if (el.matches(".bk-card,.chart-star,.bk-entry a")) {
      const item = inspect(el,path);
      const dest = beside(r,size,foot);
      const study = () => { look(centre(r)); perform(item.act); };
      if (dest && distance(dest,foot) < 480 && innerWidth>900) jump(dest,study);
      else study();
    } else {
      pose("study");
      wait(970,rest);
    }
  }

  const attention = quiz ? undefined : attend(events.signal,{
    available: () => !blocked() && root.dataset.tucked===undefined,
    notice,
    edit(el,fraction) {
      aside = undefined;
      if (!calm() || media.matches) return;
      stop();
      cues.hush();
      const destination = thumbPosition(el,fraction);
      facing = destination.x<foot.x?-1:1;
      place(foot, fraction===undefined ? 0 : (fraction-.5)*28);
      pose("study");
      look(destination);
      wait(1400,rest);
    },
    respond,
    ball(el,clicked) {
      if (!calm()) return;
      if (media.matches) {
        if (clicked) reveal(el,inspect(el,path));
        return;
      }
      stop();
      cues.hush();
      playBall(el);
    },
  });


  function aim(e: PointerEvent) {
    if (held || media.matches || sleeping || chatting || e.pointerType !== "mouse" || root.dataset.tucked!==undefined) return;
    const prev = pointer;
    pointer = {x:e.clientX,y:e.clientY};
    if (action !== "ball" && action !== "swing") look(pointer);
    if (!quiz && (action==="idle" || action==="balance") && prev &&
        distance(pointer,{x:foot.x,y:foot.y-size*.45})<size*1.5) {
      const dx = pointer.x-prev.x;
      const now = performance.now();
      if (Math.abs(dx)>5 && Math.sign(dx)!==wiggle.dir) {
        wiggle = { dir:Math.sign(dx), flips:now-wiggle.time>620?1:wiggle.flips+1, time:now };
        if (wiggle.flips>=5) {
          wiggle.flips=0;
          stop();
          cues.comment(pick(["That tickles my ink!","My spectacles are oscillating.","Purely a reflex. Try it again."]),"glee");
          playful();
        }
      }
    }
  }

  function grab(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    const start = {x:e.clientX,y:e.clientY};
    held = {start,last:start,id:e.pointerId,time:performance.now(),moved:false,velocity:{x:0,y:0},offset:{x:foot.x-start.x,y:foot.y-start.y}};
    stop();
    attention?.clear();
    actor.setPointerCapture(e.pointerId);
  }

  function carry(e: PointerEvent) {
    if (!held || held.id!==e.pointerId || sleeping) return;
    const p = {x:e.clientX,y:e.clientY};
    if (!held.moved && distance(p,held.start)<5) return;
    if (!held.moved) {
      cues.hush();
      chatting = false;
      held.moved = true;
      bleeding = !quiz;
      pose("held");
    }
    const dt = Math.max(12,performance.now()-held.time);
    held.velocity = {x:(p.x-held.last.x)*1000/dt,y:(p.y-held.last.y)*1000/dt};
    actor.style.setProperty("--yaw",clamp(held.velocity.x/58,-24,24)+"deg");
    actor.style.setProperty("--pitch",clamp(-held.velocity.y/72,-18,18)+"deg");
    held.time = performance.now();
    held.last = p;
    place(limit({x:p.x+held.offset.x,y:p.y+held.offset.y}),media.matches ? 0 : clamp(-held.velocity.x/35,-22,22));
    if (!quiz) {
      const target = subjectAt(p.x,p.y);
      lens.mark(canInspect(target) && p.y>22 ? target : null);
      if (!media.matches) look(p);
    }
  }

  function release(e: PointerEvent) {
    if (!held || held.id!==e.pointerId) return;
    const {moved,velocity,time,last} = held;
    held = null;
    actor.style.removeProperty("--yaw");
    actor.style.removeProperty("--pitch");
    lens.clear();
    if (e.type!=="pointerup") { chatting=false; cues.hush(); reset(); return; }
    if (!moved) { pat(false); return; }
    if (quiz || sleeping) return reset();
    const v = performance.now()-time < 95 ? velocity : {x:0,y:0};
    const target = subjectAt(last.x,last.y);
    if (!media.matches && last.y <= 22) {
      bleeding = false;
      return hang({x:clamp(foot.x,size,innerWidth-size),y:5});
    }
    if (canInspect(target)) {
      bleeding = false;
      if (!media.matches && target.matches(".bk-sample,.bk-fit-handle,.att-handle,.vector-grip,.grad-handle,.chart-star")) {
        if (target.matches(".bk-sample,.bk-fit-handle")) return playBall(target);
        const spot = beside(target.getBoundingClientRect(),size,foot) ?? nest();
        return jump(spot,() => playBall(target));
      }
      if (!media.matches && target.matches(".bk-prediction")) return hang();
      return reveal(target,inspect(target,path));
    }
    if (media.matches) return reset();
    if (Math.abs(v.x)>780 && (foot.x<size || foot.x>innerWidth-size)) {
      const across = {x:innerWidth-foot.x,y:foot.y};
      return warp(across,() => drop(innerHeight-14,0,0,rest,true));
    }
    const track = prediction();
    if (track && foot.x>=track.a.x && foot.x<=track.b.x && foot.y<=onRail(track,foot.x).y+size*.45) {
      const p = onRail(track,foot.x);
      drop(p.y,0,0,() => balance(prediction() ?? track),false,false);
      return;
    }
    const below = ledges().filter(p => p.y>foot.y && Math.abs(p.x-foot.x)<size).sort((a,b) => a.y-b.y)[0];
    const floor = below?.y ?? innerHeight-14;
    const messy = floor-foot.y>size*2.8 || v.y>970;
    drop(floor,clamp(v.x,-470,470),clamp(v.y,-380,180),() => {
      rest();
      cues.comment(messy ? pick(["All droplets accounted for.","That was a liquid landing.","I think I left a vowel up there."]) :
        pick(["I was flying!","Glasses still on. Mostly.","I meant to do that."]), messy ? "wave" : "trip");
    },messy);
  }

  function pat(keyboard: boolean) {
    stop();
    attention?.clear();
    chatting = true;
    pose("delight");
    place(limit(foot));
    cues.pat(keyboard,aside && performance.now() < aside.until ? aside.text : undefined);
    aside = undefined;
  }

  function cheer() {
    if (media.matches || quiz || held || sleeping) return;
    chatting = false;
    cues.hush();
    stop();
    jump(foot,() => {
      pose("dance");
      cues.comment(pick(["A peer-reviewed backflip.","No digits were harmed.","One complete revolution!"]),"glee");
      wait(1350,rest);
    },true);
  }

  function key(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pat(true); }
    if (e.key === "Escape" && !chatting) { e.preventDefault(); cues.pause(); }
  }

  function reposition() {
    const delta = scrollY-scroll;
    scroll = scrollY;
    if (held || chatting || !delta || lens.active()) return;
    cues.hush();
    reset();
    if (Math.abs(delta)>320 && !quiz && !sleeping && !media.matches && !onLine && root.dataset.tucked===undefined) {
      pose("startle");
      wait(520,rest);
    }
  }

  function visibility() {
    if (document.hidden) {
      hiddenAt = performance.now();
      if (held && actor.hasPointerCapture(held.id)) actor.releasePointerCapture(held.id);
      held = null;
      stop();
      attention?.clear();
      return;
    }
    if (chatting) return;
    reset();
    if (hiddenAt && !media.matches && !sleeping && !quiz && performance.now()-hiddenAt>=15000) {
      pose("adjust");
      wait(900,rest);
    }
    hiddenAt = 0;
  }

  function resume(command?: MotionCommand, requested?: string) {
    chatting = false;
    stop();
    if (sleeping || quiz) return reset();
    if (!command) return rest();
    if (command==="inspect") return beginInspect();
    if (command==="point") {
      const found = locate(path,requested);
      if (found) return reveal(found.el,found.tip);
      return beginInspect();
    }
    if (command==="reading") {
      chatting = true;
      const reading = liveReply(path,attention?.last());
      cues.explain(reading?.text ?? pickMusing(path));
      return perform(reading?.act ?? signature(path),() => pose("study"));
    }
    if (command==="joke" || command==="science") {
      const text = command==="joke" ? localJoke(path,jokes++) : slug ? fieldNotes[slug].quip : localJoke(path,jokes++);
      cues.comment(text,"curious",5500);
      return perform(signature(path));
    }
    if (command==="twins") return mime("divide");
    if (media.matches) {
      reset();
      const poses: Partial<Record<MotionCommand,Act>> = { ball:"toss", hang:"pendulum", splat:"scatter", leak:"scatter", rewind:"signal", walk:"weigh", warp:"orbit" };
      cues.comment("I’ll hold the pose. My spectacles appreciate the stillness.","curious",3400);
      return perform(poses[command] ?? signature(path));
    }
    switch (command) {
      case "ball": return playBall();
      case "hang": return hang();
      case "splat": return launchSplat();
      case "leak": return leak();
      case "warp": {
        const choices = ledges().filter(p => distance(p,foot)>size && safeRest(p,size));
        const other = {x:innerWidth-foot.x,y:foot.y};
        return warp(choices.length ? pick(choices) : safeRest(other,size) ? other : nest(),rest);
      }
      case "rewind": return rewind();
      case "walk": return tryLine();
      case "trick": return trick();
      case "come": {
        const p = pointer ? limit({x:pointer.x+52,y:pointer.y}) : nest();
        return jump(p,rest);
      }
    }
  }

  const line = quiz ? null : document.querySelector(".bk-prediction");
  const observer = new MutationObserver(tiltChanged);
  if (line) observer.observe(line,{attributes:true,attributeFilter:["y1","y2"]});
  actor.addEventListener("pointerdown",grab,opts);
  actor.addEventListener("pointermove",carry,opts);
  actor.addEventListener("dblclick",cheer,opts);
  actor.addEventListener("click",e => { if (!e.detail) pat(true); },opts);
  actor.addEventListener("pointerenter",() => {
    const time = performance.now();
    if (!quiz && !root.dataset.ambient && !blocked() && !media.matches && calm() && !onLine && time-lastGreeting>7000) {
      lastGreeting = time;
      pose("adjust");
      wait(960,rest);
    }
  },opts);
  for (const event of ["pointerup","pointercancel","lostpointercapture"] as const) actor.addEventListener(event,release,opts);
  actor.addEventListener("keydown",key,{signal:events.signal});
  window.addEventListener("pointermove",aim,opts);
  window.addEventListener("scroll",reposition,opts);
  window.addEventListener("scroll",lens.follow,{ ...opts, capture:true });
  window.addEventListener("resize",() => {
    if (!chatting) return reset();
    size = actor.offsetWidth;
    place(limit(foot));
    lens.follow();
  },opts);
  media.addEventListener("change",() => { chatting = false; cues.hush(); reset(); },opts);
  document.addEventListener("visibilitychange",visibility,opts);
  window.addEventListener("notebook:fit",() => {
    if (blocked() || quiz || media.matches || !calm()) return;
    cues.comment("Least squared error. Considerably less certain footing.","glee",3000);
    perform("weigh");
  },opts);
  reset();
  const routine = quiz ? undefined : impulses(root,events.signal,media,!!slug,improvise,interrupt);

  return {
    sleep(value: boolean) {
      sleeping = value;
      routine?.sleep(value);
      chatting = false;
      reset();
    },
    resume,
    destroy() {
      disposed = true;
      stop();
      observer.disconnect();
      events.abort();
      ink?.destroy();
    },
  };
}
