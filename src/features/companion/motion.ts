import { residual, scenery, sceneMarks, steppingStones, titleStage } from "./stage";
import { beside, between, centre, clamp, distance, gaze, incline, inView, ledges, lerp, nearestBall, onRail, prediction, railSpot, safeRest, surfaces, type Point, type Rail, type Surface } from "./world";
import { attend, thumbPosition, viewfinder } from "./attention";
import { lessonAt, signature, type Act } from "./fieldNotes";
import { inkEffects } from "./ink";
import { impulses, repertoire } from "./impulse";
import { moment, type Gesture } from "./moments";
import { canInspect, inspect, liveReply, locate, subjectAt, type Observation } from "./observe";
import { pickGlyph } from "./thoughts";
import { stillness } from "./stillness";
import type { Mood } from "./Inkling";
import type { QuizPhase } from "./Pip";

type Action =
  | "idle" | "walk" | "balance" | "wobble" | "slide" | "fall" | "land" | "leap"
  | "held" | "sleep" | "peek" | "delight" | "warp" | "rewind" | "dance" | "juggle"
  | "doodle" | "stretch" | "startle" | "curious" | "study" | "adjust" | "perform"
  | "swing" | "splat" | "ball" | Gesture;

type Cues = {
  comment: (text: string, mood: Mood, duration?: number) => void;
  express: (mood: Mood, duration?: number) => void;
  kit: (act?: Act) => void;
  hush: () => void;
  nap: (quiet: boolean) => void;
};

const gravity = 1550; // CSS px/s²
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const ease = (t: number) => t*t*(3-2*t);
const turn = Math.PI * 2;
type Grip = { id: number; start: Point; last: Point; offset: Point; velocity: Point; time: number; moved: boolean };

/** One cancellable sequence at a time. CSS handles the movement between tricks. */
export function inhabit(root: HTMLElement, actor: HTMLElement, slot: HTMLElement, quiz: boolean, path: string, cues: Cues) {
  const events = new AbortController();
  const media = stillness(events.signal);
  const opts = { signal: events.signal, passive: true };
  const ink = inkEffects(actor);
  const lens = viewfinder();
  const slug = lessonAt(path);
  let size = actor.offsetWidth;
  let foot: Point = { x: 0, y: 0 };
  let tilt = 0, facing = 1, frame = 0, timer = 0;
  let sleeping = false, disposed = false, onLine = false;
  let action: Action = "idle";
  let scroll = scrollY;
  let pointer: Point | null = null;
  let gazeX = "", gazeY = "";
  let held: Grip | null = null;
  let attempts = 0, pats = 0, excursions = 0, touches = 0;
  let rail = quiz ? null : prediction();
  let lastReaction = -Infinity;
  let lastSubject: Element | null = null;
  let lastGreeting = -Infinity, lastAside = -Infinity;
  let wiggle = { dir:0, flips:0, time:0 };
  let bleeding = false;
  let replaying = false;
  let hiddenAt = 0;
  let doodle: HTMLElement | undefined;
  // Where Pip stands, relative to the block under his feet, so he rides along when the page scrolls.
  let perch: { el: Element; dx: number; dy: number } | null = null;
  let lastPerch: Element | null = null;
  // Scripts: a scene is an async function of steps. stop() bumps the epoch, so an interrupted
  // script simply never resumes.
  let script = 0;
  // The quiz phase, and how many beats since the last climb of the lobby poster's curve.
  let phase: QuizPhase | undefined;
  let climbIn = 0;

  // Rewind records only Pip's coordinates. No page snapshots or learner input.
  const trail: { p: Point; tilt: number; facing: number; time: number }[] = [];
  let lastSample = -Infinity;
  const blocked = () => disposed || sleeping || held || document.hidden || document.querySelector("dialog[open]");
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
    // In the quiz, sweep the whole screen for bare background, nearest first. Never cover a control.
    if (quiz) {
      const near = foot.x || foot.y ? foot : { x:innerWidth, y:innerHeight };
      const grid: Point[] = [];
      for (let y = innerHeight-12; y > size+6; y -= size*.75) {
        for (let x = edge; x < innerWidth-edge; x += size) grid.push({ x, y });
      }
      grid.sort((a,b) => distance(a,near)-distance(b,near));
      const free = grid.find(p => safeRest(p,size));
      if (free) return free;
      root.dataset.tucked = "";
      return { x:right, y:innerHeight-12 };
    }
    // If even the margins are occupied, scroll away with the header. A keyboard
    // user can still focus Pip. The next clear margin brings him back.
    if (!quiz && scrollY > 0) root.dataset.tucked = "";
    return { x:right, y:innerHeight - 12 };
  }

  function pose(next: Action, act?: Act) {
    if (["leap","walk","fall","warp","held","slide","wobble","rewind","swing"].includes(next)) perch = null;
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

  // Secondary motion: damped springs make him lean into travel, stretch when moving fast vertically,
  // squash as he stops, and let the glasses trail a beat behind the head. Runs only while settling.
  const spring = { frame:0, at:{ x:0, y:0, t:0 }, vel:{ x:0, y:0 },
    lean:[0,0], stretch:[0,0], gx:[0,0], gy:[0,0] };
  function jiggle(p: Point) {
    if (media.matches) return;
    const now = performance.now();
    const dt = (now-spring.at.t)/1000;
    spring.vel = spring.at.t && dt > .004 && dt < .1 ? { x:(p.x-spring.at.x)/dt, y:(p.y-spring.at.y)/dt } : spring.vel;
    spring.at = { x:p.x, y:p.y, t:now };
    if (!spring.frame) spring.frame = requestAnimationFrame(springStep);
  }
  function springStep() {
    if (disposed) return;
    if (performance.now()-spring.at.t > 70) spring.vel = { x:0, y:0 };
    const { x:vx, y:vy } = spring.vel;
    const targets: [number[], number][] = [
      [spring.lean, clamp(vx/45,-11,11)*facing],
      [spring.stretch, clamp(Math.abs(vy)/2600,0,.14)],
      [spring.gx, clamp(-vx/170,-4,4)*facing],
      [spring.gy, clamp(-vy/220,-4,4)],
    ];
    let moving = false;
    for (const [state,target] of targets) {
      const force = 170*(target-state[0]) - 12*state[1];
      state[1] += force/60;
      state[0] += state[1]/60;
      if (Math.abs(state[0]-target) > .01 || Math.abs(state[1]) > .05 || target !== 0) moving = true;
    }
    if (!moving) {
      spring.frame = 0;
      for (const prop of ["--sway","--sx","--sy","--gx","--gy"]) actor.style.removeProperty(prop);
      return;
    }
    actor.style.setProperty("--sway",spring.lean[0].toFixed(2)+"deg");
    actor.style.setProperty("--sy",(1+spring.stretch[0]).toFixed(3));
    actor.style.setProperty("--sx",(1-spring.stretch[0]*.6).toFixed(3));
    actor.style.setProperty("--gx",spring.gx[0].toFixed(2)+"px");
    actor.style.setProperty("--gy",spring.gy[0].toFixed(2)+"px");
    spring.frame = requestAnimationFrame(springStep);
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
    if (distance(p,foot) > .05) jiggle(p);
    foot = p;
    tilt = angle;
    root.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0)`;
    actor.style.transform = `rotate(${angle.toFixed(2)}deg) scaleX(${facing})`;
    actor.style.setProperty("--facing", String(facing));
  }

  function stop() {
    script++;
    delete root.dataset.ambient;
    delete root.dataset.scene;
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
    door?.remove();
    dropTwin();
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
    const p = !safeRest(foot,size) ? nest() : foot;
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
    if (rail && !sleeping && !media.matches) {
      const start = railSpot(rail,size,rail.b.y > rail.a.y ? .74 : .22);
      facing = start.x < (rail.a.x+rail.b.x)/2 ? 1 : -1;
      balance(rail,start.x);
    } else {
      root.dataset.perch = "nest";
      pose(sleeping ? "sleep" : "idle");
      // Stay wherever he has wandered to. Only an unsafe spot sends him back to the margin.
      const stay = safeRest(foot,size);
      const home = stay ? foot : nest();
      if (!stay) facing = home.x > innerWidth*.6 ? -1 : 1;
      place(home);
    }
  }

  function land(next: () => void) {
    pose("land");
    place(foot);
    wait(290,next);
  }

  function jump(to: Point, next: () => void, spin = false, pace = 1) {
    const from = foot, end = limit(to);
    const duration = clamp(300+distance(from,end)*.65,360,820)*pace;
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

  function walk(to: Point, next: () => void, balancing = false, pace = 1) {
    const from = foot;
    facing = to.x < from.x ? -1 : 1;
    const duration = clamp(distance(from,to)/size*(balancing ? 840 : 620)*pace,360,3500*pace);
    actor.style.setProperty("--stride",Math.round((balancing ? 490 : 370)*Math.sqrt(pace))+"ms");
    actor.dataset.walking = "";
    pose(balancing ? "balance" : "walk");
    look(to);
    animate(duration,t => {
      const p=between(from,to,pace>1 ? .5-Math.cos(Math.PI*t)/2 : t);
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

  /** Spiral arms winding into a dark eye, with motes of ink being pulled in. Drawn once, spun by CSS. */
  function vortex() {
    const arms = Array.from({length:5},(_,k) => {
      const points = Array.from({length:40},(_,i) => {
        const t = i/39, angle = k*turn/5 + t*turn*1.35, r = 48*(1-t)**1.15+3;
        return `${(50+r*Math.cos(angle)).toFixed(1)} ${(50+r*Math.sin(angle)).toFixed(1)}`;
      });
      const colour = ["#f3e6bf","#4fa18f","#d9894b","#8fd3c1","#2c7a6c"][k];
      return `<path d="M${points.join("L")}" stroke="${colour}" stroke-width="${(5.5-k*.5).toFixed(1)}" stroke-linecap="round" fill="none" opacity=".85"/>`;
    }).join("");
    const motes = Array.from({length:9},(_,i) => {
      const angle = i*2.39, r = 16+(i*13)%30;
      return `<circle cx="${(50+r*Math.cos(angle)).toFixed(1)}" cy="${(50+r*Math.sin(angle)).toFixed(1)}" r="${(1+i%3*.6).toFixed(1)}" fill="${i%2 ? "#fff6d6" : "#9fe3d2"}"/>`;
    }).join("");
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none">`+
      `<defs><radialGradient id="pip-eye"><stop offset="0" stop-color="#010a0b"/><stop offset=".35" stop-color="#062022"/>`+
      `<stop offset=".75" stop-color="#11433f"/><stop offset="1" stop-color="#1d5d55" stop-opacity="0"/></radialGradient></defs>`+
      `<circle cx="50" cy="50" r="50" fill="url(#pip-eye)"/>`+
      `<g class="pip-vortex-arms">${arms}</g><g class="pip-vortex-motes">${motes}</g>`+
      `<circle cx="50" cy="50" r="9" fill="#010a0b"/></svg>`;
  }

  // A doorway in the paper beside him. He walks in sideways and steps out of another one.
  let door: HTMLElement | undefined;
  function doorway(p: Point, open: number, side: number) {
    if (!door) {
      door = document.createElement("div");
      door.className = "pip-door";
      door.setAttribute("aria-hidden","true");
      door.innerHTML = vortex();
    }
    if (!door.isConnected) document.body.append(door);
    // Space around the doorway ripples like wet ink. One shared filter, removed with Thopa.
    if (!document.getElementById("pip-warp")) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("aria-hidden","true");
      svg.setAttribute("class","pip-warp-defs");
      svg.innerHTML = '<filter id="pip-warp" x="-30%" y="-30%" width="160%" height="160%">'+
        '<feTurbulence type="fractalNoise" baseFrequency=".04 .07" numOctaves="2" seed="4">'+
        '<animate attributeName="baseFrequency" values=".04 .07;.055 .05;.04 .07" dur="1.6s" repeatCount="indefinite"/></feTurbulence>'+
        '<feDisplacementMap in="SourceGraphic" scale="11" xChannelSelector="R" yChannelSelector="G"/></filter>';
      document.body.append(svg);
    }
    door.style.left = p.x.toFixed(1)+"px";
    door.style.top = p.y.toFixed(1)+"px";
    door.style.setProperty("--open",open.toFixed(3));
    door.style.setProperty("--side",String(side));
    door.style.setProperty("--size",size+"px");
  }

  function warp(to: Point, done: () => void) {
    const origin = foot, destination = limit(to);
    const gap = size*.62, edge = size*.3;
    const inside = (x: number) => x > edge && x < innerWidth-edge;
    let dir = destination.x < origin.x-2 ? -1 : destination.x > origin.x+2 ? 1 : facing;
    if (!inside(origin.x+dir*gap)) dir = -dir;
    let out = dir;
    if (!inside(destination.x-out*gap)) out = -out;
    const entry = { x:origin.x+dir*gap, y:origin.y };
    const exit = { x:destination.x-out*gap, y:destination.y };
    const inner = { x:entry.x+dir*size*.58, y:origin.y };
    const emerge = { x:exit.x-out*size*.58, y:destination.y };
    // The share of the body past the doorway's plane, measured from the leading or trailing edge.
    const hide = (door: Point, side: number, front: boolean) => clamp(.5+(front ? -1 : 1)*(door.x-foot.x)*side/size,-.3,1.05);
    // Space folds around him: he is pulled thin and turned edge-on as he crosses.
    const wrap = (pull: number, side: number) => {
      actor.style.scale = `${(1+.28*pull).toFixed(3)} ${(1-.16*pull).toFixed(3)}`;
      actor.style.rotate = `y ${(side*62*pull).toFixed(1)}deg`;
    };
    const clip = (front: number, back: number) => { actor.style.clipPath = `inset(-30% ${(front*100).toFixed(1)}% -30% ${(back*100).toFixed(1)}%)`; };
    pose("warp");
    trail.length = 0;
    facing = dir;
    place(origin);
    look(entry);
    animate(2300,t => {
      if (t < .14) {
        doorway(entry,ease(t/.14),dir);
        place(origin);
        clip(-.3,-.3);
      } else if (t < .47) {
        doorway(entry,1,dir);
        actor.dataset.walking = "";
        place(between(origin,inner,(t-.14)/.33));
        const pull = clamp(hide(entry,dir,true),0,1);
        clip(hide(entry,dir,true),-.3);
        wrap(pull,dir);
      } else if (t < .55) {
        delete actor.dataset.walking;
        doorway(entry,1-ease((t-.47)/.08),dir);
        clip(1.05,-.3);
      } else if (t < .63) {
        facing = out;
        place(emerge);
        doorway(exit,ease((t-.55)/.08),-out);
        clip(-.3,1.05);
      } else if (t < .92) {
        doorway(exit,1,-out);
        actor.dataset.walking = "";
        place(between(emerge,destination,(t-.63)/.29));
        look({x:destination.x+out*size,y:destination.y-size*.4});
        clip(-.3,hide(exit,out,false));
        wrap(clamp(hide(exit,out,false),0,1),-out);
      } else {
        delete actor.dataset.walking;
        place(destination);
        clip(-.3,-.3);
        doorway(exit,1-ease((t-.92)/.08),-out);
      }
    },() => {
      door?.remove();
      delete actor.dataset.walking;
      for (const prop of ["clip-path","scale","rotate"]) actor.style.removeProperty(prop);
      land(done);
    });
  }

  function rewind() {
    let i = trail.length-1;
    while (i>0 && trail[i].time-trail[i-1].time < 650) i--;
    const frames = trail.slice(i).reverse();
    trail.length = 0;
    if (frames.length < 2) return reset();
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


  function hang(edge?: Point, done?: () => void) {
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
          if (done) { place(landing,incline(rail)); done(); return; }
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

  function playBall(source?: Element, done = rest, borrowed?: Point) {
    if (!ink) return;
    const track = prediction();
    const point = source ?? nearestBall(track
      ? between(track.a,track.b,foot.x<(track.a.x+track.b.x)/2 ? .8 : .18) : foot);
    if (!borrowed && track && (foot.x < track.a.x || foot.x>track.b.x || Math.abs(onRail(track,foot.x).y-foot.y)>14)) {
      return jump(railSpot(track,size,.24), () => playBall(point,done));
    }
    if (!borrowed && !track && foot.y < 1.7*size) return jump({ x:foot.x, y:size*2.1 }, () => playBall(point,done));
    const baseline = foot;
    const origin = borrowed ?? (point ? centre(point.getBoundingClientRect()) :
      limit({x:foot.x+(foot.x > innerWidth/2?-1:1)*size*1.8,y:foot.y-size*.15}));
    const dir = foot.x < size*1.25 ? 1 : foot.x > innerWidth-size*1.25 ? -1 : origin.x<foot.x ? -1 : 1;
    facing = dir;
    const colour = borrowed ? "#28584e" : point?.matches(".bk-fit-handle") ? "#28584e" : point?.matches(".bk-sample") ? "#bb552f" : "#d98539";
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
      wait(600,done);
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

  function launchSplat(done = rest) {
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
    },() => drop(end.y,0,0,done,true));
  }

  function perform(act: Act, after = rest) {
    pose("perform",act);
    wait(2040,after);
  }

  function mime(gesture: Gesture, act?: Act) {
    pose(gesture,act);
    wait(2040,rest);
  }

  // Stories share the same cancellable clock as dragging. Each callback leads to
  // the next beat only if nobody has taken the stage away in the meantime.
  const films = repertoire("punctuation","miscalculation","tightrope","escape","echo","gap");
  let opening = true;
  function borrowPeriod(title: NonNullable<ReturnType<typeof titleStage>>, home: Point, ending: () => void) {
    root.dataset.scene = "punctuation";
    root.dataset.ambient = "visit";
    bleeding = true;
    jump(title.start,() => {
      bleeding = false;
      walk(title.end,() => {
        pose("curious");
        look(title.dot);
        wait(460,() => playBall(undefined,() => {
          pose("delight");
          cues.express("glee",540);
          wait(580,() => warp(home,ending));
        },title.dot));
      });
    },true);
  }

  function homeStory(track: Rail) {
    const scene = opening ? "catch" : films();
    opening = false;
    rail = track;
    root.dataset.ambient = "plot";
    root.dataset.scene = scene;
    const left = railSpot(track,size,.23);
    const right = railSpot(track,size,.74);
    const other = foot.x < (left.x+right.x)/2 ? right : left;

    function take(next: () => void) {
      pose("startle");
      cues.express("trip",440);
      wait(450,next);
    }
    function returnToLine() {
      bleeding = false;
      jump(left,() => { facing=1; stop(); balance(track,left.x); },true);
    }
    function ending() {
      pose("adjust");
      wait(640,rest);
    }
    switch (scene) {
      case "catch":
        // See the ball, show off, lose your footing, hook both heels just in time.
        pose("study");
        look(right);
        wait(420,() => playBall(undefined,() => take(() => hang(undefined,ending))));
        break;
      case "punctuation": {
        const title = titleStage(size);
        return title ? borrowPeriod(title,left,ending) : leak();
      }
      case "miscalculation":
        perform("pendulum",() => take(() => launchSplat(() => {
          pose("study");
          look({x:foot.x+size*.3,y:foot.y});
          wait(520,() => { pose("divide"); wait(2020,ending); });
        })));
        break;
      case "tightrope":
        tryLine();
        break;
      case "escape":
        bleeding = true;
        jump(other,() => {
          bleeding = false;
          pose("startle");
          look(left);
          wait(480,() => warp({x:other.x,y:track.floor-5},() => {
            pose("dance");
            wait(1450,returnToLine);
          }));
        },true);
        break;
      case "echo":
        pose("divide");
        wait(2020,() => {
          bleeding = true;
          jump(other,() => {
            bleeding = false;
            take(() => rewind());
          },true);
        });
        break;
      case "gap": {
        const gap = residual(track);
        if (!gap || !ink) return leak();
        const draw = ink.measure(gap.dot,gap.fit,size);
        const approach = onRail(track,gap.dot.x+(gap.dot.x<left.x+size ? 1 : -1)*size*.73);
        walk(approach,() => {
          pose("study");
          facing = gap.dot.x<foot.x ? -1 : 1;
          place(foot,incline(track));
          animate(1960,t => {
            draw(t);
            look(between(gap.dot,gap.fit,ease(t)));
          },() => {
            ink.clear();
            take(() => playBall(undefined,ending,gap.dot));
          });
        },true);
        break;
      }
    }
  }

  /** Walk along a level surface, hop anywhere else. A portal now and then for variety. */
  function travel(to: Point, next: () => void, portal = false) {
    const end = limit(to);
    // Eyes first, then a beat to decide, then the body follows.
    facing = end.x < foot.x ? -1 : 1;
    place(foot,tilt);
    pose("curious");
    look(end);
    // Far trips, or a change of level, go through a portal in the paper.
    const far = distance(end,foot) > innerWidth*.38 || Math.abs(end.y-foot.y) > size*2.6;
    wait(650+Math.random()*450,() => {
      if (portal || (far && !media.matches)) return warp(end,next);
      if (Math.abs(end.y-foot.y) < 8 && Math.abs(end.x-foot.x) < innerWidth*.55) return walk(end,next,false,1.6);
      // A crouch to gather himself before the hop.
      pose("land");
      wait(240,() => jump(end,next,false,1.45));
    });
  }

  function settle(surface: Surface, bounce = true) {
    const r = surface.el.getBoundingClientRect();
    perch = { el:surface.el, dx:foot.x-r.left, dy:foot.y-r.top };
    lastPerch = surface.el;
    // The block gives a little under his weight. A composited nudge, never a style or attribute on the page.
    if (bounce && !media.matches && surface.el.animate) {
      try {
        surface.el.animate([{translate:"0 0"},{translate:"0 3px"},{translate:"0 -1px"},{translate:"0 0"}],
          {duration:460,easing:"ease-out",composite:"add"});
      } catch { /* Older engines without additive translate simply skip the bounce. */ }
    }
  }

  /** Roam the page: pick a real block, go and stand on it, then pace or peer over its edge. */
  function wander() {
    const options = surfaces().filter(s => s.el !== lastPerch).map(s => {
      const spots = [s.a,between(s.a,s.b,.33),between(s.a,s.b,.66),s.b].map(limit)
        .filter(p => Math.abs(p.y-s.a.y) < 2 && safeRest(p,size));
      return { s, spots };
    }).filter(o => o.spots.length && o.spots.some(p => distance(p,foot) > size*1.3));
    if (!options.length) return false;
    // Favour somewhere new but not across the whole screen every time.
    options.sort((a,b) => distance(a.spots[0],foot)-distance(b.spots[0],foot));
    // Usually somewhere close by. Now and then anywhere on screen, which means a portal.
    const { s, spots } = pick(Math.random() < .6 ? options.slice(0,Math.min(options.length,3)) : options);
    const to = pick(spots.filter(p => distance(p,foot) > size*1.3));
    root.dataset.ambient = "visit";
    root.dataset.scene = "roam";
    travel(to,() => {
      if (!s.el.isConnected) return reset();
      settle(s);
      const box = s.el.getBoundingClientRect();
      const middle = centre(box);
      const far = spots.filter(p => distance(p,foot) > size*1.4).sort((a,b) => distance(b,foot)-distance(a,foot))[0];
      const finish = () => { settle(s,false); pose("adjust"); wait(1100,() => { delete root.dataset.ambient; delete root.dataset.scene; rest(); }); };
      const roll = Math.random();
      if (far && roll < .4) {
        // Pace the length of the block, peering down at it.
        pose("curious");
        look({x:middle.x,y:box.top+Math.min(box.height,140)/2});
        wait(900,() => walk(far,() => { pose("study"); wait(1200,finish); },false,1.9));
      } else if (roll < .7) {
        pose("peek");
        facing = middle.x < foot.x ? -1 : 1;
        place(foot);
        look({x:middle.x,y:box.top+Math.min(box.height,160)*.6});
        wait(2400,() => { pose("study"); wait(1500,finish); });
      } else {
        pose("curious");
        look(middle);
        wait(1100,() => { pose(pick(["juggle","stretch","delight","adjust"] as Action[])); wait(2000,finish); });
      }
    });
    return true;
  }

  /** After a game inside a figure, find somewhere to stand that covers nothing. */
  function retreat(home: Point) {
    lens.clear();
    cues.hush();
    if (safeRest(foot,size)) return wait(300,reset);
    const spots = surfaces().flatMap(s => [s.a,between(s.a,s.b,.5),s.b].map(limit)).filter(p => safeRest(p,size));
    const to = spots.sort((a,b) => distance(a,foot)-distance(b,foot))[0] ?? home;
    wait(450,() => { pose("land"); wait(220,() => jump(to,reset,false,1.4)); });
  }

  /** Play with the lesson's own figure. Every mark stays as the reader left it; only overlays move. */
  function tinker() {
    if ((!slug && !quiz) || media.matches || !ink) return false;
    const { circles, lines, boxes } = sceneMarks(size);
    const stones = steppingStones(boxes,size);
    const games: (() => void)[] = [];
    const home = foot;
    const done = () => { pose("delight"); cues.express("glee",800); wait(1000,() => retreat(home)); };

    if (circles.length) games.push(() => {
      // Spot a dot, wander over, then turn it into a ball for a round of keepy-uppy.
      const dot = circles.sort((a,b) => distance(centre(a.getBoundingClientRect()),foot)-distance(centre(b.getBoundingClientRect()),foot))[Math.floor(Math.random()*Math.min(3,circles.length))];
      const c = centre(dot.getBoundingClientRect());
      const side = c.x > innerWidth/2 ? -1 : 1;
      const stand = limit({ x:c.x+side*size*.85, y:c.y+size*.35 });
      lens.mark(dot);
      travel(stand,() => {
        if (!dot.isConnected) return retreat(home);
        facing = c.x < foot.x ? -1 : 1;
        place(foot);
        pose("curious");
        look(c);
        wait(800,() => playBall(dot,() => { lens.clear(); done(); }));
      });
    });

    if (lines.length) games.push(() => {
      // A level line in the figure becomes a tightrope, with one wobble in the middle.
      const line = pick(lines);
      const leftFirst = distance(line.a,foot) < distance(line.b,foot);
      const inset = Math.min(size*.45,(line.b.x-line.a.x)*.2);
      const start = onRail(line,leftFirst ? line.a.x+inset : line.b.x-inset);
      const end = onRail(line,leftFirst ? line.b.x-inset : line.a.x+inset);
      travel(start,() => {
        facing = end.x < foot.x ? -1 : 1;
        pose("balance");
        place(start,incline(line));
        look(end);
        wait(500,() => {
          actor.dataset.walking = "";
          actor.style.setProperty("--stride","560ms");
          const duration = clamp(distance(start,end)/size*1150,1600,5200);
          animate(duration,t => {
            const u = .5-Math.cos(Math.PI*t)/2;
            const wobble = 19*Math.sin(t*44)*Math.exp(-Math.pow((t-.52)*9,2));
            place(between(start,end,u),incline(line)+4*Math.sin(t*turn*3)+wobble);
            if (Math.abs(t-.52) < .08 && action !== "wobble") pose("wobble");
            else if (Math.abs(t-.52) >= .08 && action === "wobble") pose("balance");
            look(Math.abs(t-.52) < .08 ? {x:foot.x,y:foot.y+size} : end);
          },() => { delete actor.dataset.walking; done(); });
        });
      });
    });

    if (stones.length >= 2) games.push(() => {
      // Bars or cells in a row become stepping stones. He lands on each top in turn.
      const order = distance(centre(stones[0]),foot) <= distance(centre(stones[stones.length-1]),foot) ? stones : stones.slice().reverse();
      const hop = (i: number) => {
        if (i >= order.length) return done();
        const box = order[i];
        const to = limit({ x:box.left+box.width/2, y:box.top });
        jump(to,() => {
          pose("land");
          look(i+1 < order.length ? centre(order[i+1]) : centre(box));
          wait(i ? 330 : 520,() => hop(i+1));
        },false,i ? 1.15 : 1.4);
      };
      pose("curious");
      look(centre(order[0]));
      wait(800,() => { pose("land"); wait(220,() => hop(0)); });
    });

    if (!games.length) return false;
    root.dataset.ambient = "visit";
    root.dataset.scene = "tinker";
    pick(games)();
    return true;
  }

  // A short-lived second Thopa. Purely decorative: inert, hidden from assistive tech, never focusable.
  type Twin = { root: HTMLElement; body: HTMLElement; foot: Point; facing: number; frame: number; timers: number[] };
  let twin: Twin | undefined;

  function dropTwin() {
    if (!twin) return;
    cancelAnimationFrame(twin.frame);
    twin.timers.forEach(clearTimeout);
    twin.root.remove();
    twin = undefined;
    if (root.style.getPropertyValue("--size")) {
      root.style.removeProperty("--size");
      size = actor.offsetWidth;
    }
  }

  function makeTwin(at: Point, small: number) {
    const copy = root.cloneNode(true) as HTMLElement;
    const body = copy.querySelector<HTMLElement>(".pip-body")!;
    for (const attr of ["tabindex","role","aria-label","aria-keyshortcuts","data-act"]) body.removeAttribute(attr);
    copy.setAttribute("aria-hidden","true");
    copy.inert = true;
    copy.classList.add("pip-sibling");
    body.style.pointerEvents = "none";
    copy.style.setProperty("--size",small+"px");
    document.body.append(copy);
    twin = { root:copy, body, foot:at, facing:-facing, frame:0, timers:[] };
    twinPlace(at,0);
    return twin;
  }

  function twinPlace(p: Point, angle: number) {
    if (!twin) return;
    twin.foot = p;
    twin.root.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0)`;
    twin.body.style.transform = `rotate(${angle.toFixed(2)}deg) scaleX(${twin.facing})`;
    twin.body.style.setProperty("--facing",String(twin.facing));
  }

  function twinLook(target: Point) {
    if (!twin) return;
    const small = twin.body.offsetWidth;
    const eye = gaze(target,twin.foot,small,0,twin.facing);
    twin.body.style.setProperty("--gaze-x",eye.x.toFixed(1)+"px");
    twin.body.style.setProperty("--gaze-y",eye.y.toFixed(1)+"px");
  }

  function twinWait(ms: number, next: () => void) {
    const self = twin;
    if (!self) return;
    self.timers.push(window.setTimeout(() => { if (twin === self && !held && !document.hidden) next(); },ms));
  }

  function twinHop(to: Point, next: () => void) {
    const self = twin;
    if (!self) return;
    const from = self.foot, end = limit(to);
    const span = distance(from,end);
    const duration = clamp(480+span*.95,620,1400);
    const height = Math.min(Math.max(0,Math.min(from.y,end.y)-self.body.offsetWidth),26+span*.22);
    self.facing = end.x < from.x ? -1 : 1;
    self.body.dataset.action = "land";
    twinLook(end);
    twinWait(220,() => {
      self.body.dataset.action = "leap";
      const start = performance.now();
      const tick = (time: number) => {
        if (twin !== self || held || media.matches) return;
        const t = clamp((time-start)/duration,0,1);
        const p = between(from,end,.5-Math.cos(Math.PI*t)/2);
        p.y -= height*4*t*(1-t);
        twinPlace(p,self.facing*11*Math.sin(turn*t));
        if (t < 1) self.frame = requestAnimationFrame(tick);
        else { self.body.dataset.action = "land"; twinWait(260,next); }
      };
      self.frame = requestAnimationFrame(tick);
    });
  }

  /** Thopa wobbles, splits into two small drops that go their own ways, then they find each other again. */
  function split() {
    if (media.matches || twin || onLine) return false;
    const full = size, small = Math.round(full*.62);
    const spots = surfaces().flatMap(s => [s.a,between(s.a,s.b,.5),s.b])
      .concat([.2,.4,.6,.8].flatMap(f => [{x:small,y:innerHeight*f},{x:innerWidth-small,y:innerHeight*f}]))
      .map(limit).filter(p => safeRest(p,small) && distance(p,foot) > small*1.6);
    if (spots.length < 2) return false;
    // Thopa ends up whole again where he lands, so his own spot must have room for the full drop.
    const roomy = spots.filter(p => safeRest(p,full));
    if (!roomy.length) return false;
    const mine = pick(roomy);
    const theirs = spots.filter(p => distance(p,mine) > Math.max(small*3,innerWidth*.22))
      .sort((a,b) => distance(b,mine)-distance(a,mine))[Math.floor(Math.random()*3)] ??
      spots.sort((a,b) => distance(b,mine)-distance(a,mine))[0];
    if (!theirs || distance(theirs,mine) < small*1.5) return false;

    root.dataset.ambient = "visit";
    root.dataset.scene = "split";
    const origin = foot;
    pose("wobble");
    look({x:foot.x,y:foot.y-size});
    cues.express("trip",600);
    wait(700,() => {
      // The drop pinches in two. A few beads of ink fly off the seam.
      for (let i=0;i<5;i++) ink?.drip({x:origin.x+(i-2)*small*.18,y:origin.y-small*.5},full);
      root.style.setProperty("--size",small+"px");
      size = actor.offsetWidth;
      place({x:origin.x-small*.32,y:origin.y});
      const sib = makeTwin({x:origin.x+small*.32,y:origin.y},small);
      pose("land");
      sib.body.dataset.action = "land";
      look(sib.foot);
      twinLook(foot);
      wait(650,() => {
        cues.express("glee",500);
        // Off in different directions, each with its own idea.
        jump(mine,() => {
          const act = slug ? signature(path) : gadget();
          perform(act,() => { pose("curious"); look(twin?.foot ?? theirs); });
        },false,1.3);
        twinHop(theirs,() => {
          const tricks = ["juggle","dance","stretch","delight","curious"] as const;
          const first = pick([...tricks]), second = pick(tricks.filter(t => t !== first));
          sib.body.dataset.action = first;
          twinWait(2100,() => {
            sib.body.dataset.action = second;
            twinWait(1500,() => {
              sib.body.dataset.action = "curious";
              twinLook(foot);
              twinWait(700,() => twinHop({x:foot.x+(theirs.x < foot.x ? -1 : 1)*small*.45,y:foot.y},() => {
                // Back together: one drop again, slightly smug about it.
                dropTwin();
                pose("land");
                place(foot);
                wait(260,() => {
                  pose("delight");
                  cues.express("love",900);
                  wait(1100,() => { delete root.dataset.ambient; delete root.dataset.scene; rest(); });
                });
              }));
            });
          });
        });
      });
    });
    return true;
  }

  /** Map a fraction along an SVG path to the screen, with feet on top of its stroke. */
  function pathOnScreen(el: SVGGeometryElement) {
    const length = el.getTotalLength();
    const lift = parseFloat(getComputedStyle(el).strokeWidth) || 0;
    return (f: number): Point => {
      const m = el.getScreenCTM();
      const p = el.getPointAtLength(clamp(f,0,1)*length);
      const s = m ? new DOMPoint(p.x,p.y).matrixTransform(m) : {x:0,y:0};
      return { x:s.x, y:s.y - (m ? lift*m.a/2 : 0) };
    };
  }

  /** Move along a curve from f0 to f1, leaning with its slope. */
  function ride(at: (f: number) => Point, f0: number, f1: number, duration: number, shape: (t: number) => number, next: () => void, wobble = 0) {
    animate(duration,t => {
      const f = lerp(f0,f1,shape(t));
      const p = at(f), q = at(f+(f1>f0 ? .006 : -.006));
      const slope = clamp(Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI*(f1>f0 ? 1 : -1),-48,48);
      facing = f1 > f0 ? 1 : -1;
      place(p,slope+wobble*Math.sin(t*turn*3));
      look(at(f+(f1>f0 ? .08 : -.08)));
    },next);
  }

  function step(run: (done: () => void) => void) {
    const id = script;
    return new Promise<void>(resolve => run(() => { if (id === script) resolve(); }));
  }
  const go = {
    travel: (to: Point, portal = false) => step(done => travel(to,done,portal)),
    jump: (to: Point, pace = 1.3) => step(done => jump(to,done,false,pace)),
    walk: (to: Point, pace = 1.6) => step(done => walk(limit(to),done,false,pace)),
    hold: (next: Action, ms: number) => step(done => { pose(next); wait(ms,done); }),
    ride: (at: (f: number) => Point, f0: number, f1: number, ms: number, shape: (t: number) => number, wobble = 0) =>
      step(done => ride(at,f0,f1,ms,shape,done,wobble)),
    drop: (floor: number) => step(done => drop(floor,0,-60,done,false,false)),
  };
  const smooth = (t: number) => .5-Math.cos(Math.PI*t)/2;
  /** Run a scripted scene, then step off to somewhere that covers nothing. */
  function scene(name: string, play: () => Promise<void>) {
    const home = foot;
    root.dataset.ambient = "visit";
    root.dataset.scene = name;
    void play().then(() => retreat(home));
    return true;
  }
  const onScreen = (svg: SVGGraphicsElement, x: number, y: number): Point => {
    const m = svg.getScreenCTM();
    const p = m ? new DOMPoint(x,y).matrixTransform(m) : { x:0, y:0 };
    return { x:p.x, y:p.y };
  };
  const visibleSpot = (p: Point) => p.x > size*.5 && p.x < innerWidth-size*.5 && p.y > size && p.y < innerHeight-8;

  /**
   * The quiz lobby poster's Dunning–Kruger curve, acted out with the joke on Thopa: a confident march to
   * Peak delulu, a slide into the Flop era, a slow honest climb up the Glow-up arc to Main character.
   */
  function delulu() {
    const curve = document.querySelector<SVGPathElement>('[aria-labelledby="mount-delulu-title"] path[stroke-width="10"]');
    if (!curve || media.matches || !ink) return false;
    const at = pathOnScreen(curve);
    if (![at(0),at(1)].every(visibleSpot)) return false;
    const samples = Array.from({length:81},(_,i) => ({f:i/80,p:at(i/80)}));
    const peak = samples.slice(0,45).reduce((a,b) => b.p.y < a.p.y ? b : a);
    const valley = samples.filter(s => s.f > peak.f).reduce((a,b) => b.p.y > a.p.y ? b : a);
    return scene("delulu",async () => {
      await go.travel(at(0));
      // Peak delulu: confident strides, a little showing off at the top.
      actor.dataset.walking = "";
      pose("walk");
      await go.ride(at,0,peak.f,1700,t => t);
      delete actor.dataset.walking;
      cues.express("glee",1300);
      await go.hold("juggle",1500);
      await go.hold("wobble",520);
      // Flop era: gravity has notes.
      pose("slide");
      bleeding = true;
      await go.ride(at,peak.f,valley.f,950,t => t*t);
      bleeding = false;
      cues.express("trip",1300);
      await go.hold("startle",1100);
      await go.hold("adjust",700);
      // Glow-up arc: slow, steady, earned.
      actor.dataset.walking = "";
      actor.style.setProperty("--stride","520ms");
      pose("balance");
      await go.ride(at,valley.f,1,3600,smooth,3);
      delete actor.dataset.walking;
      await go.hold("adjust",900);
      cues.express("love",900);
      await go.hold("delight",1100);
    });
  }

  /** Vectors: walk up a, drop straight down the dashed line, then pace the shadow back to the origin. */
  function projection() {
    const svg = document.querySelector<SVGSVGElement>("svg.vector-diagram");
    const a = svg?.querySelector<SVGPathElement>('path[stroke-width="5"]');
    const shadow = svg?.querySelector<SVGPathElement>('path[stroke-width="9"]');
    if (!a || !shadow) return false;
    const along = pathOnScreen(a), ruler = pathOnScreen(shadow);
    const tail = along(0), tip = along(1), origin = ruler(0), foot2 = ruler(1);
    if (![tail,tip,origin,foot2].every(visibleSpot) || distance(tail,tip) < size*1.2 || distance(origin,foot2) < size*.6) return false;
    return scene("projection",async () => {
      await go.travel(tail);
      look(tip);
      await go.hold("curious",600);
      actor.dataset.walking = "";
      pose("balance");
      await go.ride(along,0,1,2300,smooth,2);
      delete actor.dataset.walking;
      look(foot2);
      await go.hold("peek",900);
      // Straight down, as the light falls: the shadow is where a lands on b's line.
      pose("fall");
      await go.drop(foot2.y);
      look(origin);
      await go.hold("study",800);
      await go.walk(origin,1.9);
      cues.express("glee",900);
      await go.hold("adjust",900);
    });
  }

  /** k-nearest neighbours: from the query, visit the counted points in rank order, then come back to vote. */
  function neighbours() {
    const svg = document.querySelector<SVGSVGElement>('svg[aria-label*="ordered neighbours"]');
    const links = svg ? [...svg.querySelectorAll<SVGLineElement>("g[clip-path] line")].filter(l => l.getAttribute("stroke") === "#74695a") : [];
    if (!svg || !links.length) return false;
    const query = onScreen(svg,links[0].x1.baseVal.value,links[0].y1.baseVal.value);
    const points = links.map(l => onScreen(svg,l.x2.baseVal.value,l.y2.baseVal.value));
    if (![query,...points].every(visibleSpot)) return false;
    return scene("neighbours",async () => {
      await go.travel(query);
      look(points[0]);
      await go.hold("curious",700);
      for (const point of points) {
        await go.jump(point,1.15);
        look(query);
        await go.hold("land",420);
      }
      await go.hold("study",600);
      await go.jump(query,1.3);
      cues.express("glee",900);
      await go.hold("delight",1000);
    });
  }

  /**
   * Gradients: walk the directed cut u through the pin. The sign of the directional slope in the reading
   * decides the comedy: uphill is a slog and he turns back; downhill he rushes and overshoots; level is a tightrope.
   */
  function descent() {
    const map = document.querySelector<SVGSVGElement>("svg.grad-map-svg");
    const cut = map?.querySelector<SVGLineElement>('line[stroke-width="2.2"]');
    const handle = map?.querySelectorAll<SVGCircleElement>('.grad-handle circle[r="7"]')[0];
    const reading = document.querySelector(".grad-result")?.textContent?.replace("−","-") ?? "";
    const slope = parseFloat(reading.replace(/[^\d.+-]/g,""));
    if (!map || !cut || !handle || !Number.isFinite(slope)) return false;
    const pin = onScreen(map,handle.cx.baseVal.value,handle.cy.baseVal.value);
    const c0 = onScreen(map,cut.x1.baseVal.value,cut.y1.baseVal.value), c1 = onScreen(map,cut.x2.baseVal.value,cut.y2.baseVal.value);
    const reach = Math.hypot(c1.x-c0.x,c1.y-c0.y)/2;
    const u = { x:(c1.x-c0.x)/(2*reach), y:(c1.y-c0.y)/(2*reach) };
    const at = (k: number) => limit({ x:pin.x+u.x*reach*k, y:pin.y+u.y*reach*k });
    if (reach < size*.6 || !visibleSpot(pin)) return false;
    return scene("descent",async () => {
      await go.travel(pin);
      look(at(1));
      await go.hold("study",900);
      if (Math.abs(slope) < .05) {
        // A level cut follows the contour: no climb, no fall, just balance.
        actor.dataset.walking = "";
        pose("balance");
        await go.walk(at(.8),2.4);
        delete actor.dataset.walking;
        await go.hold("adjust",900);
        return;
      }
      const uphill = slope > 0 ? 1 : -1;
      // Uphill is hard work.
      await go.walk(at(.45*uphill),2.8);
      cues.express("trip",800);
      await go.hold("startle",700);
      look(at(-uphill));
      await go.hold("curious",500);
      // Downhill: much nicer. Rather too nice.
      bleeding = true;
      await go.walk(at(-1.1*uphill),.7);
      bleeding = false;
      await go.hold("wobble",500);
      await go.walk(at(-.7*uphill),1.6);
      await go.hold("adjust",900);
    });
  }

  const ends = (svg: SVGSVGElement, line: SVGLineElement): [Point, Point] =>
    [onScreen(svg,line.x1.baseVal.value,line.y1.baseVal.value), onScreen(svg,line.x2.baseVal.value,line.y2.baseVal.value)];
  const pathEnds = (svg: SVGSVGElement, path: SVGPathElement): [Point, Point] => {
    const a = path.getPointAtLength(0), b = path.getPointAtLength(path.getTotalLength());
    return [onScreen(svg,a.x,a.y), onScreen(svg,b.x,b.y)];
  };
  /** Up to n evenly spaced picks from a list, always keeping the first and last. */
  const thin = <T,>(list: T[], n: number) => list.length <= n ? list : Array.from({length:n},(_,i) => list[Math.round(i*(list.length-1)/(n-1))]);

  /** Optimisers: hop along the chosen trail one update at a time, then take the proposed next step. */
  function optimiser() {
    const svg = document.querySelector<SVGSVGElement>('svg[aria-label^="Three optimiser trails"]');
    const trail = svg?.querySelector<SVGPolylineElement>('g[stroke-width="3"] polyline');
    if (!svg || !trail) return false;
    const stops = thin([...trail.points].map(p => onScreen(svg,p.x,p.y)),7).filter(visibleSpot);
    const next = svg.querySelector<SVGPathElement>('path[stroke-width="3.5"]');
    if (stops.length < 2) return false;
    return scene("optimiser",async () => {
      await go.travel(stops[0]);
      look(stops[1]);
      await go.hold("study",800);
      // Each hop is one update. Steep walls make the plain trail zigzag; momentum swings wide.
      for (let i=1;i<stops.length;i++) {
        await go.jump(stops[i],1.1+i*.05);
        look(stops[Math.min(i+1,stops.length-1)]);
        await go.hold("land",360);
      }
      if (next) {
        const [, tip] = pathEnds(svg,next);
        if (visibleSpot(tip)) {
          look(tip);
          await go.hold("curious",700);
          await go.jump(tip,1.2);
          await go.hold("wobble",500);
        }
      }
      cues.express("glee",800);
      await go.hold("adjust",800);
    });
  }

  /** Eigenvectors: stand on v, let the matrix carry him to Av, and see whether he is still on his own line. */
  function eigenline() {
    const svg = document.querySelector<SVGSVGElement>('svg[aria-label^="Unit circle and draggable diameter"]');
    const line = svg?.querySelector<SVGPathElement>('path[stroke-width="1.5"]');
    const image = svg?.querySelector<SVGPathElement>('path[stroke-width="3"][marker-end]');
    const miss = svg?.querySelector<SVGPathElement>('path[stroke-width="2.5"]');
    // The draggable end of v is the last ringed dot (the origin dot can share its size when Av collapses).
    const handle = svg ? [...svg.querySelectorAll<SVGCircleElement>('circle[r="7"][stroke-width="2"]')].at(-1) : undefined;
    if (!svg || !line || !image || !handle) return false;
    const v = onScreen(svg,handle.cx.baseVal.value,handle.cy.baseVal.value);
    const [origin, av] = pathEnds(svg,image);
    const [foot2] = miss ? pathEnds(svg,miss) : [av];
    const off = distance(foot2,av);
    if (![v,origin,av].every(visibleSpot)) return false;
    return scene("eigenline",async () => {
      await go.travel(origin);
      look(v);
      await go.hold("curious",600);
      await go.walk(v,1.8);
      look(av);
      await go.hold("study",800);
      // The matrix moves him. An eigenvector only stretches, so he would land back on his own line.
      pose("warp");
      await go.jump(av,1.6);
      if (off < size*.2) {
        cues.express("love",1000);
        await go.hold("stretch",1200);
        await go.hold("delight",900);
        return;
      }
      look(foot2);
      await go.hold("startle",700);
      // Knocked off the line: he walks the perpendicular miss back to it.
      await go.walk(foot2,2);
      cues.express("trip",800);
      await go.hold("adjust",900);
    });
  }

  /**
   * Annealing: hot hops wander up and down the cost profile, shorter and slower as he cools,
   * until he settles on the best point found.
   */
  function cooling() {
    const svg = document.querySelector<SVGSVGElement>('svg[aria-label^="Energy profile"]');
    const dots = svg ? [...svg.querySelectorAll<SVGCircleElement>('circle[r="3"]')] : [];
    const current = svg?.querySelector<SVGCircleElement>('circle[r="5.2"]');
    const best = svg?.querySelector<SVGRectElement>('rect[stroke-width="2"]');
    if (!svg || dots.length < 4 || !current || !best) return false;
    const points = dots.map(d => onScreen(svg,d.cx.baseVal.value,d.cy.baseVal.value));
    const goal = onScreen(svg,best.x.baseVal.value+7,best.y.baseVal.value+7);
    const start = onScreen(svg,current.cx.baseVal.value,current.cy.baseVal.value);
    if (![start,goal,...points].every(visibleSpot)) return false;
    const index = (p: Point) => points.reduce((k,q,i) => distance(q,p) < distance(points[k],p) ? i : k,0);
    let at = index(start);
    const end = index(goal);
    return scene("cooling",async () => {
      await go.travel(points[at]);
      await go.hold("wobble",700);
      // Hot: any neighbour, uphill included. Cooling: drift toward the best, each hop slower.
      for (let heat=1; heat>.2; heat*=.72) {
        const towards = end > at ? 1 : end < at ? -1 : Math.random() < .5 ? 1 : -1;
        // Hot enough, he will take an uphill hop away from the best; cooler, he mostly heads for it.
        const step = Math.random() < heat*.6 ? -towards : towards;
        at = Math.max(0,Math.min(points.length-1,at+step*(heat > .5 ? 2 : 1)));
        look(points[at]);
        await go.jump(points[at],1+(1-heat)*.8);
        await go.hold(heat > .5 ? "wobble" : "land",300+(1-heat)*500);
      }
      while (at!==end) {
        at += end > at ? 1 : -1;
        await go.jump(points[at],1.9);
      }
      await go.hold("study",700);
      cues.express("glee",900);
      await go.hold("delight",1000);
    });
  }

  /** Self-attention: walk the weighted sum one value at a time to the output, then lean on the heaviest word. */
  function weightedSum() {
    const svg = document.querySelector<SVGSVGElement>("svg.lab-diagram");
    const steps = svg ? [...svg.querySelectorAll<SVGLineElement>('line[stroke-linecap="round"]')] : [];
    const strip = document.querySelector(".att-strip");
    if (!svg || !steps.length || !strip) return false;
    const legs = steps.map(l => ends(svg,l)).filter(([a,b]) => distance(a,b) > 4);
    const weights = [...strip.querySelectorAll("span")].map(s => s.getBoundingClientRect().width);
    const heavy = weights.indexOf(Math.max(...weights));
    const handles = [...svg.querySelectorAll<SVGGElement>(".att-handle")];
    const word = handles[heavy]?.getBoundingClientRect();
    if (!legs.length || !legs.flat().every(visibleSpot)) return false;
    return scene("attention",async () => {
      await go.travel(legs[0][0]);
      look(legs[0][1]);
      await go.hold("curious",600);
      // Each coloured leg is one value scaled by its weight; the walk ends at the output.
      for (const [, b] of legs) {
        actor.dataset.walking = "";
        await go.walk(b,1.7);
        delete actor.dataset.walking;
        await go.hold("land",300);
      }
      if (word) {
        look(centre(word));
        await go.hold("study",900);
        cues.express("love",900);
      }
      await go.hold("adjust",800);
    });
  }

  const lessonScene: Record<string, () => boolean> = {
    "vectors-and-dot-product": projection,
    "k-nearest-neighbours": neighbours,
    "gradients": descent,
    "gradient-descent-optimisers": optimiser,
    "eigenvectors": eigenline,
    "simulated-annealing": cooling,
    "self-attention": weightedSum,
  };

  /** The timer's last seconds make him sweat. Read from the visible timer only. */
  function nervous() {
    const urgent = document.querySelector(".quiz-pulse") ??
      [...document.querySelectorAll("[aria-label$='seconds left']")].find(el => Number(el.textContent) <= 5 && Number(el.textContent) > 0);
    if (!urgent || !calm() || root.dataset.ambient || held || sleeping || media.matches) return;
    look(centre(urgent.getBoundingClientRect()));
    pose("startle");
    cues.express("trip",1600);
    wait(1700,rest);
  }
  let sweat = 0;

  // Quiz screens change under him (tiles appear, bars grow). If his spot now covers something, move.
  const seatCheck = quiz ? window.setInterval(() => {
    if (disposed || held || root.dataset.ambient || !calm() || document.hidden) return;
    if (root.dataset.tucked !== undefined || !safeRest(foot,size)) {
      delete root.dataset.tucked;
      const to = nest();
      if (root.dataset.tucked !== undefined || media.matches) return place(to);
      root.dataset.ambient = "visit";
      jump(to,() => { delete root.dataset.ambient; rest(); });
    }
  },1200) : 0;

  /** A quiz phase changed. React once, in proportion, and never to any one student. */
  function stage(next: QuizPhase, room?: number) {
    const before = phase;
    phase = next;
    window.clearInterval(sweat);
    if (before === next || sleeping || held) return;
    if (next === "question") {
      cues.hush();
      reset();
      let fretted = false;
      sweat = window.setInterval(() => {
        if (fretted || phase !== "question") return;
        const pulsing = document.querySelector(".quiz-pulse,[aria-label$='seconds left']");
        if (pulsing && (pulsing.matches(".quiz-pulse") || Number(pulsing.textContent) <= 5)) { fretted = true; nervous(); }
      },400);
      return;
    }
    if (media.matches) return;
    if (next === "lobby") { climbIn = 1; return; }
    if (next === "reveal" && room !== undefined) {
      wait(900,() => {
        if (!calm() || root.dataset.ambient) return;
        stop();
        if (room >= .7) {
          // Most of the room got it: a victory lap.
          jump(foot,() => { pose("dance"); cues.express("glee",1400); wait(1500,rest); },true);
        } else if (room < .4) {
          // A hard one. He takes the tumble himself, then straightens his glasses.
          pose("wobble");
          wait(450,() => { pose("startle"); cues.express("trip",900); wait(900,() => { pose("adjust"); wait(900,rest); }); });
        } else {
          pose("curious");
          wait(1400,rest);
        }
      });
      return;
    }
    if (next === "end") {
      wait(1200,() => {
        if (!calm() || root.dataset.ambient) return;
        stop();
        jump(foot,() => { pose("dance"); cues.express("glee",1800); wait(1900,() => { if (!split()) rest(); }); },true);
      });
    }
  }

  function explore() {
    const tip = slug && excursions%3===1 ? locate(path) : undefined;
    const target = tip?.el ?? scenery(lastSubject,pointer);
    if (!target || !inView(target.getBoundingClientRect())) return false;
    const box = target.getBoundingClientRect();
    if (box.top<0 || box.bottom>innerHeight) return false;
    const item = tip?.tip ?? inspect(target,path);
    const p = centre(box);
    const destination = limit({x:clamp(p.x,box.left+10,box.right-10),y:box.top-3});
    const near = beside(box,size,foot);
    const perch = box.top>size+12 && box.width>size*.6 ? destination : near;
    if (!perch) return false;
    lastSubject = target;
    root.dataset.ambient = "visit";
    root.dataset.scene = tip ? "hint" : "visit";
    const home = foot;
    const back = () => {
      lens.clear();
      cues.hush();
      // Settle near what he just studied rather than retreating to the margin.
      if (safeRest(foot,size)) return reset();
      const near = beside(target.getBoundingClientRect(),size,foot);
      wait(500,() => jump(near && distance(near,foot) > size*.3 ? near : home,reset,false,1.4));
    };
    const arrival = () => {
      if (!target.isConnected || !inView(target.getBoundingClientRect())) return reset();
      facing = p.x<foot.x ? -1 : 1;
      place(foot);
      look(p);
      lens.mark(target);
      if (tip) {
        cues.comment(item.text,"think",3000);
        pose("study");
        wait(3000,back);
      } else if (target.matches("h1,h2,h3,summary")) {
        pose("steady");
        wait(2600,back);
      } else if (target.matches("input[type=range]")) {
        const slider = target as HTMLInputElement;
        const fraction = (slider.valueAsNumber-Number(slider.min))/(Number(slider.max)-Number(slider.min)||1);
        const thumb = thumbPosition(slider,clamp(fraction,0,1));
        walk(limit({x:thumb.x,y:foot.y}),() => { pose("study"); look(thumb); wait(1600,back); },false,1.6);
      } else perform(item.act,back);
    };
    travel(perch,arrival,excursions%4===3);
    return true;
  }

  const acrobatics = repertoire("ball","swing","splat","leak","divide");
  const fidget = repertoire("juggle","dance","stretch","adjust","curious","steady","shutters","delight");
  const gadget = repertoire("orbit","signal","toss","pulse","spring","scan","scatter","pendulum");
  let beat = 0;
  function improvise() {
    if (blocked() || root.dataset.ambient || root.dataset.tucked !== undefined || actor.dataset.walking !== undefined ||
        (action !== "idle" && action !== "balance") || actor.matches(":focus-visible")) return;
    // While a student is choosing, Thopa only watches. A question belongs to the room.
    if (phase === "question") return;
    // Low energy: the reader is busy. He stays put, glances about and now and then fidgets.
    const vigour = routine?.energy() ?? 1;
    if (vigour < .35) {
      const sight = scenery(lastSubject,pointer);
      if (sight && Math.random() < .7) look(centre(sight.getBoundingClientRect()));
      else if (safeRest(foot,size)) { root.dataset.ambient = "pocket"; pose(fidget()); wait(1800,rest); }
      return;
    }
    if (phase === "lobby" && --climbIn <= 0 && delulu()) { climbIn = 5; return; }
    const plot = prediction();
    if (plot) {
      if (!onLine) {
        root.dataset.ambient = "visit";
        return jump(railSpot(plot,size,.23),reset,true);
      }
      return homeStory(plot);
    }
    if (path==="/" && beat%4===0) {
      const title = titleStage(size);
      if (title) { beat++; return borrowPeriod(title,foot,reset); }
    }
    if (!safeRest(foot,size) && !onLine) return;
    // Two beats in three take him somewhere: a visit to something on the page or a roam to a new perch.
    const step = ++beat%3;
    // Now and then he splits in two and the halves go their own ways.
    if (step!==0 && vigour > .7 && Math.random() < .14 && split()) return;
    // A lesson's own scene, acted on its real figure, is the best use of a lively beat.
    if (slug && lessonScene[slug] && step===1 && vigour > .5 && Math.random() < .6 && lessonScene[slug]()) return;
    // Living things mostly pause. Sometimes a beat is only a glance at something nearby.
    if (Math.random() < (slug ? .2 : .35)) {
      const sight = scenery(lastSubject,pointer);
      if (sight) look(centre(sight.getBoundingClientRect()));
      return;
    }
    // In a lesson the figure is the best playground: about half the moving beats are spent in it.
    if ((slug || phase === "lobby" || phase === "end") && step!==0 && vigour > .5 && Math.random() < .55 && tinker()) return;
    // Quiz screens have no lesson tips to visit, and a visit could cover the join code. Only roam there.
    if (step===1) {
      excursions++;
      if ((!quiz && explore()) || wander()) return;
    } else if (step===2 && (wander() || (!quiz && explore()))) return;
    root.dataset.ambient = "pocket";
    if (beat%6===0) return perform(beat%12===0 ? gadget() : signature(path));
    const move = beat%2 ? acrobatics() : fidget();
    pose(move === "leak" ? "leap" : move);
    wait(move==="swing" ? 2680 : move==="adjust" ? 970 : 2040,rest);
  }

  function interrupt() {
    if (!root.dataset.ambient || disposed) return;
    cues.hush();
    if (root.dataset.ambient === "pocket") rest();
    else reset();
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


  // A drop is a short, read-only inspection. Never scroll or activate the object.
  function reveal(el: Element, item: Observation) {
    stop();
    cues.hush();
    const r = el.getBoundingClientRect();
    if (!inView(r)) return reset();
    root.dataset.ambient = "visit";
    const target = centre(r);
    const dest = beside(r,size,foot) ?? nest();
    const go = () => {
      if (!el.isConnected) return reset();
      lens.mark(el);
      facing = target.x < foot.x ? -1 : 1;
      place(foot);
      look(target);
      cues.comment(item.text,"think",3700);
      perform(item.act,() => { pose("study"); wait(1660,() => { cues.hush(); reset(); }); });
    };
    if (!media.matches && distance(foot,dest)>size*.75) jump(dest,go);
    else { place(dest); go(); }
  }

  function respond(el: Element, resetPressed: boolean) {
    if (blocked() || quiz) return;
    const bit = resetPressed ? undefined : moment(slug,el);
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
      if (bit && performance.now()-lastAside > 16000) {
        lastAside = performance.now();
        cues.comment(bit.aside,"curious",2700);
      }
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
    if (held || media.matches || sleeping || e.pointerType !== "mouse" || root.dataset.tucked!==undefined) return;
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

      held.moved = true;
      bleeding = true;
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
    if (e.type!=="pointerup") { cues.hush(); reset(); return; }
    if (!moved) {
      if (!sleeping && !quiz && performance.now()-time>650) cues.nap(true);
      else pat();
      return;
    }
    if (sleeping) return reset();
    const v = performance.now()-time < 95 ? velocity : {x:0,y:0};
    const target = subjectAt(last.x,last.y);
    if (!media.matches && last.y <= 22) {
      bleeding = false;
      return hang({x:clamp(foot.x,size,innerWidth-size),y:5});
    }
    if (!quiz && canInspect(target)) {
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


  const reactions = repertoire("dance","divide","juggle","delight","stretch","shutters");
  function pat() {
    if (sleeping) return cues.nap(false);
    stop();
    attention?.clear();
    cues.hush();
    place(limit(foot));
    const next = !pats++ || media.matches ? "delight" : reactions();
    pose(next);
    cues.express(next==="delight" ? "love" : "glee",900);
    wait(next==="delight" ? 900 : 2010,rest);
  }

  function cheer() {
    if (media.matches || held || sleeping) return;

    cues.hush();
    stop();
    jump(foot,() => {
      pose("dance");
      cues.express("glee");
      wait(1350,rest);
    },true);
  }

  function key(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pat(); }
    if (e.key === "Escape") { e.preventDefault(); cues.nap(true); }
  }

  function reposition() {
    const delta = scrollY-scroll;
    scroll = scrollY;
    if (held || !delta) return;
    if (perch && calm() && !root.dataset.ambient && perch.el.isConnected) {
      const r = perch.el.getBoundingClientRect();
      const p = { x:r.left+perch.dx, y:r.top+perch.dy };
      if (safeRest(p,size)) { place(p); return; }
    }
    perch = null;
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

    reset();
    if (hiddenAt && !media.matches && !sleeping && !quiz && performance.now()-hiddenAt>=15000) {
      pose("adjust");
      wait(900,rest);
    }
    hiddenAt = 0;
  }

  const line = quiz ? null : document.querySelector(".bk-prediction");
  const observer = new MutationObserver(tiltChanged);
  if (line) observer.observe(line,{attributes:true,attributeFilter:["y1","y2"]});
  actor.addEventListener("pointerdown",grab,opts);
  actor.addEventListener("pointermove",carry,opts);
  actor.addEventListener("dblclick",cheer,opts);
  actor.addEventListener("click",e => { if (!e.detail) pat(); },opts);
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
  window.addEventListener("resize",() => { cues.hush(); reset(); },opts);
  media.addEventListener("change",() => { cues.hush(); reset(); },opts);
  document.addEventListener("visibilitychange",visibility,opts);
  window.addEventListener("notebook:fit",() => {
    if (blocked() || quiz || media.matches || !calm()) return;
    cues.comment("Least squared error. Considerably less certain footing.","glee",3000);
    perform("weigh");
  },opts);
  reset();
  const routine = impulses(root,events.signal,media,!!slug,improvise,interrupt);

  return {
    sleep(value: boolean) {
      sleeping = value;
      routine?.sleep(value);

      reset();
    },
    stage,
    pace(calmer: boolean) { routine?.calm(calmer); },
    destroy() {
      disposed = true;
      window.clearInterval(sweat);
      window.clearInterval(seatCheck);
      cancelAnimationFrame(spring.frame);
      stop();
      observer.disconnect();
      events.abort();
      ink?.destroy();
      door?.remove();
      document.getElementById("pip-warp")?.closest("svg")?.remove();
    },
  };
}
