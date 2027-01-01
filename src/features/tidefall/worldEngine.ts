import { worldSound } from "./worldSound";
import { entries } from "@/content/library";
import type {lanterns} from "./worldState";
import type {Journey,Land} from "./vastLand";

export type Panel = "title" | "map" | "places" | "pause" | "walk";
export type Controls = {
  panel: Panel;
  light: ReturnType<typeof lanterns>;
  travel?: [number, number];
  go?: number;
  boat?: boolean;
  fly?:boolean;
  turn?:boolean;
  chart?:{land:Land;trail:Journey};
  sound?: (on: boolean) => void;
  wake: () => void;
};

export function explore(box: HTMLElement, sign: HTMLElement, controls: Controls, change: (panel: Panel) => void,
  ready: (live: boolean) => void, here: (district: number, place: number, dragon: number, berth: boolean, evening: boolean) => void, enter: (href: string) => void) {
  const stop = new AbortController(), signal = stop.signal;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  box.append(canvas);
  let last = 0, raf = 0, visible = false, draw: ((now: number) => void) | undefined;
  let near = -1, district = -1, dragon = 0, berth = false, evening = false, active = false, since = 0;
  let double = 0, rush = false, moved = false;
  let pointer: PointerEvent | undefined, dragX = 0, dragZ = 0;
  const keys = new Set<string>();
  const values = Array(20 + entries.length).fill(0) as number[];
  function command(action: number, a = 0, b = 0) {
    values[6]++;
    values[7] = action; values[8] = a; values[9] = b;
  }
  const audio = worldSound();
  let audible=false;
  const save=()=>controls.chart?.trail.save();
  const clear = () => { keys.clear(); dragX = dragZ = 0; pointer = undefined; };
  const running = () => !signal.aborted && visible && !document.hidden && controls.panel === "walk";
  controls.sound = on => {
    audible = on;
    if (on && running()) audio.start();
    else audio.stop();
  };
  function schedule() {
    if (running() && draw && !raf) raf = requestAnimationFrame(draw);
  }
  const wake = controls.wake = () => {
    if (audible) controls.sound?.(true);
    if (!running()) {
      clear(); cancelAnimationFrame(raf); raf = last = 0;
    } else schedule();
  };
  const dismiss = () => { box.parentElement?.setAttribute("data-moved", ""); };
  function onKey(event: KeyboardEvent) {
    if (!visible || !draw || district < 0 || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented ||
      (event.target as HTMLElement)?.closest("input,textarea,select,[contenteditable=true],dialog")) return;
    const key = event.key.toLowerCase();
    if (key === "m" || key === "escape") {
      if (!event.repeat) change(controls.panel === "walk" ? key === "m" ? "map" : "pause" : "walk");
      return;
    }
    if (!running()) return;
    if(key==='f' && !event.repeat){controls.fly=true;schedule();return;}
    if(key==='b' && !event.repeat && (berth||near===entries.length+3)){controls.boat=true;schedule();return;}
    if ((key === "e" || key === "enter") && [3,4].includes(near-entries.length) &&
      !(event.target as HTMLElement)?.closest("a,button")) {
      event.preventDefault();
      if (!event.repeat) { controls.boat = true; schedule(); }
      return;
    }
    const door=controls.travel?.[0]===2?controls.travel[1]:near;
    if ((key === "e" || key === "enter") && entries[door] && (key==="e"||!(event.target as HTMLElement)?.closest("a,button"))) {
      event.preventDefault(); controls.go = door; schedule(); return;
    }
    if (key.startsWith("arrow") && document.activeElement !== box && !active && document.activeElement !== document.body) return;
    if (!["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"].includes(key)) return;
    event.preventDefault();
    if (!event.repeat) { keys.add(key); dismiss(); schedule(); }
  }
  window.addEventListener("keydown", onKey, { signal });
  window.addEventListener("keyup", e => { keys.delete(e.key.toLowerCase()); schedule(); }, { signal });
  window.addEventListener("pagehide", save, { signal });
  window.addEventListener("blur", clear, { signal });
  document.addEventListener("focusin", e => { active = e.target === box; }, { signal });
  document.addEventListener("pointerdown", e => { active = box.contains(e.target as Node); }, { signal });
  document.addEventListener("visibilitychange", wake, { signal });
  still.addEventListener("change", wake, { signal });
  box.addEventListener("pointerdown", e => {
    if (!running() || e.button !== 0 || !e.isPrimary) return;
    box.focus({ preventScroll: true });
    box.setPointerCapture(e.pointerId);
    rush = !!double && e.timeStamp - double < 325;
    double = e.timeStamp;
    pointer = e; moved = false; dismiss();
  }, { signal });
  box.addEventListener("pointermove", e => {
    if (!pointer || e.pointerId !== pointer.pointerId) return;
    const dx = e.clientX - pointer.clientX, dy = e.clientY - pointer.clientY;
    if (Math.hypot(dx,dy) < 9 && !moved) return;
    moved = true; dragX = dx / 44; dragZ = dy / 44; schedule();
  }, { signal });
  box.addEventListener("pointerup", e => {
    if (!pointer || e.pointerId !== pointer.pointerId) return;
    if (!moved) {
      const b = box.getBoundingClientRect();
      command(1, ((e.clientX-b.left)/b.width-.5)*values[0], ((e.clientY-b.top)/b.height-.5)*values[1]);
    } else rush = false;
    pointer = undefined; dragX = dragZ = 0; schedule();
  }, { signal });
  box.addEventListener("pointercancel", clear, { signal });
  const size = new ResizeObserver(wake);
  const sight = new IntersectionObserver(seen => { visible = seen.at(-1)!.isIntersecting; wake(); });
  size.observe(box); sight.observe(box);
  function fail() {
    if (signal.aborted) return;
    ready(false);
    stop.abort();
  }
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(raf); save(); size.disconnect(); sight.disconnect(); canvas.remove();
    audio.end(); controls.sound = undefined;
    controls.wake = () => {};
  });
  canvas.addEventListener("webglcontextlost", fail, { signal });
  (async () => {
    await Promise.resolve();
    if (signal.aborted) return;
    if (typeof WebAssembly === "undefined" || typeof WebGL2RenderingContext === "undefined") return fail();
    const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    const {vast}=await import("./vast");
    if(signal.aborted)return;
    const world=await vast(canvas,signal,schedule,new URLSearchParams(location.search).get("at"));
    if(signal.aborted)return;
    controls.chart=world;
    draw=now=>{
      raf=0;
      if(!running())return;
      const width=box.clientWidth,height=box.clientHeight;
      if(!width||!height)return;
      const scale=Math.min(1920/width,1080/height,Math.max(1,580/width));
      const w=Math.round(width*scale),h=Math.round(height*scale);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      values[0]=w;values[1]=h;
      values[2]=dragX+held("d","arrowright")-held("a","arrowleft");
      values[3]=dragZ+held("s","arrowdown")-held("w","arrowup");
      values[4]=Number(keys.has("shift")||rush||Math.hypot(dragX,dragZ)>1.8);
      values[5]=Number(still.matches);
      if(controls.travel){
        command(...controls.travel); controls.travel=undefined;dismiss();
      }
      if(controls.turn){command(9);controls.turn=false;}
      else if(controls.boat||controls.fly){
        command(controls.fly||near===entries.length+4?8:6);
        controls.boat=controls.fly=false;dismiss();box.focus({preventScroll:true});
      }
      const state=world.frame(values,last?Math.max(.001,Math.min(.065,(now-last)/1000)):1/60);
      last=now;
      if(!state.walking&&!pointer)rush=false;
      if(audible)audio.step(state.district,state.speed,state.boat,0);
      if(district<0)ready(true);
      const place=state.transport?entries.length+state.transport:state.near;
      // A gap between two trees is no landing place. Let a prompt settle before it changes.
      if(place===near||place<entries.length||near<entries.length)since=now;
      if(place!==near&&(since===now||now-since>240)||district!==state.district||dragon!==state.dragon||berth!==state.berth||evening!==state.evening){
        if(place===near||now-since>240||since===now)near=place;
        district=state.district;dragon=state.dragon;berth=state.berth;evening=state.evening;here(district,near,dragon,berth,evening);
      }
      if(entries[near]){
        const margin=Math.min(160,width*.47);
        sign.style.left=Math.max(margin,Math.min(width-margin,width*state.sx))+"px";
        const above=height*state.sy-25;
        sign.style.top=(above<102?Math.min(height-68,height*state.playerY+86):Math.min(height-60,above))+"px";
      }
      if(controls.go!==undefined){
        const go=controls.go;controls.go=undefined;
        if(go===near&&entries[go]){save();enter(entries[go].href);return;}
      }
      if(!still.matches||state.walking||values[2]||values[3]||state.speed)schedule();
    };
    schedule();
  })().catch(error=>{if(!signal.aborted){console.warn(error);fail();}});
  return ()=>stop.abort();
}
