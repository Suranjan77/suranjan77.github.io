import { centre, clamp, inView, onRail, type Point, type Rail } from "./world";

/** Sense geometry only. Nothing here dispatches an event or moves the reader's page. */
export function titleStage(size: number) {
  const title = document.querySelector("#hero-title");
  const word = title?.querySelector("em");
  const text = word?.lastChild;
  if (!title || !word || !text || text.nodeType!==Node.TEXT_NODE || !text.textContent?.endsWith(".")) return;
  const r = title.getBoundingClientRect();
  const range = document.createRange();
  range.setStart(text,text.textContent.length-1);
  range.setEnd(text,text.textContent.length);
  const period = range.getBoundingClientRect();
  if (r.top<size || r.bottom>innerHeight || !inView(period)) return;
  const label = title.previousElementSibling?.getBoundingClientRect();
  const baseline = label && label.top > size+6 ? label.top-3 : r.top;
  return {
    start:{ x:r.left+size*.68, y:baseline },
    end:{ x:clamp(period.right-size*.48,r.left+size,r.right-size*.45), y:baseline },
    dot:{ x:period.left+period.width*.49, y:period.top+period.height*.8 },
  };
}

export function residual(track: Rail) {
  const samples = Array.from(document.querySelectorAll(".bk-sample"),el => centre(el.getBoundingClientRect()));
  const gaps = samples.map(dot => ({dot,fit:onRail(track,dot.x)}))
    .filter(({dot}) => dot.y>0 && dot.y<innerHeight)
    .sort((a,b) => Math.abs(b.dot.y-b.fit.y)-Math.abs(a.dot.y-a.fit.y));
  return gaps[Math.floor(Math.random()*Math.min(3,gaps.length))];
}

export function scenery(previous: Element | null, pointer: Point | null) {
  const choices: Element[] = [];
  const selector = "main :is(h1,h2,h3,summary,a,button,select,input[type=range],.katex,.bk-rule,.att-strip,.nb-reading,.lab-reading,.chart-star,figcaption),header :is(a,button,summary)";
  for (const el of document.querySelectorAll(selector)) {
    if (el === previous || el.closest('dialog,[hidden],[inert],.pip-slot,.bpe-options')) continue;
    const r = el.getBoundingClientRect();
    if (!inView(r) || r.top<8 || r.bottom>innerHeight-8 || r.width<15 || r.height>innerHeight*.4) continue;
    const p = centre(r);
    if (pointer && Math.hypot(p.x-pointer.x,p.y-pointer.y)<60) continue;
    if (!el.contains(document.elementFromPoint(p.x,p.y))) continue;
    choices.push(el);
  }
  return choices[Math.floor(Math.random()*choices.length)];
}

function painted(el: Element, part: "fill" | "stroke") {
  const style = getComputedStyle(el);
  const paint = style[part];
  return style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity) > .15 &&
    !!paint && paint !== "none" && !/rgba\([^)]*,\s*0\)|transparent/.test(paint);
}

/** Read the marks of the lesson's own figure: dots to kick, level lines to walk, boxes to hop. Read only. */
export function sceneMarks(size: number) {
  const circles: Element[] = [];
  const lines: Rail[] = [];
  const boxes: DOMRect[] = [];
  const reachable = (r: DOMRect) => inView(r) && r.top >= size && r.bottom <= innerHeight-10 && r.left >= 8 && r.right <= innerWidth-8;
  const stone = (r: DOMRect, frame: DOMRect, tallest = frame.height*.9) => r.width >= 12 && r.width <= size*1.8 && r.height >= 8 && r.height < tallest;
  const rail = (a: Point, b: Point, floor: number) => {
    if (a.x > b.x) [a,b] = [b,a];
    const run = b.x-a.x;
    // Judged by its ends: a level line has no height, so its box never counts as in view.
    if (run < size*2 || Math.abs(b.y-a.y) > run*.55 || Math.min(a.y,b.y) < size+6 || Math.max(a.y,b.y) > innerHeight-10 ||
      a.x < 8 || b.x > innerWidth-8) return;
    lines.push({ a:{x:a.x,y:a.y}, b:{x:b.x,y:b.y}, floor });
  };
  const toScreen = (el: SVGGraphicsElement, x: number, y: number): Point => {
    const m = el.getScreenCTM()!;
    const p = new DOMPoint(x,y).matrixTransform(m);
    return { x:p.x, y:p.y };
  };
  const figures = [...document.querySelectorAll<HTMLElement>("article :is([data-scene-ready],figure,.nb-visual)")]
    .filter(f => !f.parentElement?.closest("[data-scene-ready],figure,.nb-visual"));
  for (const figure of figures) {
    const box = figure.getBoundingClientRect();
    if (!inView(box) || figure.closest(".pip-slot")) continue;
    for (const svg of figure.querySelectorAll("svg")) {
      const frame = svg.getBoundingClientRect();
      if (!inView(frame)) continue;
      // A small inline chart in a row of them is a stepping stone in its own right.
      if (stone(frame,box,size*1.1) && reachable(frame)) { boxes.push(frame); continue; }
      for (const el of svg.querySelectorAll<SVGGraphicsElement>("circle,line,rect,path")) {
        if (el.closest("defs,clipPath,mask,pattern,marker,symbol")) continue;
        const r = el.getBoundingClientRect();
        if (!el.getScreenCTM() || r.bottom < 0 || r.top > innerHeight) continue;
        if (el instanceof SVGCircleElement) {
          if (inView(r) && reachable(r) && r.width >= 7 && r.width <= 60 && (painted(el,"fill") || painted(el,"stroke"))) circles.push(el);
        } else if (el instanceof SVGLineElement) {
          if (painted(el,"stroke")) rail(toScreen(el,el.x1.baseVal.value,el.y1.baseVal.value),toScreen(el,el.x2.baseVal.value,el.y2.baseVal.value),frame.bottom-3);
        } else if (el instanceof SVGPathElement) {
          // A path that is one straight stroke (a bar, an axis, a rule) is as good as a <line>.
          const d = el.getAttribute("d") ?? "";
          if (!painted(el,"stroke") || !/^\s*M[^A-Za-z]+[LlHhVv][^A-Za-z]+$/.test(d)) continue;
          const length = el.getTotalLength();
          const a = el.getPointAtLength(0), b = el.getPointAtLength(length);
          rail(toScreen(el,a.x,a.y),toScreen(el,b.x,b.y),frame.bottom-3);
        } else if (el instanceof SVGRectElement) {
          if (inView(r) && reachable(r) && stone(r,frame) && painted(el,"fill")) boxes.push(r);
          // A framed plot or image: its top edge is a long, level rail.
          else if (r.width >= size*2.4 && r.height >= size && painted(el,"stroke")) rail({x:r.left+4,y:r.top},{x:r.right-4,y:r.top},frame.bottom-3);
        }
      }
    }
    // HTML figures: token chips, table cells, genome bits. Controls are never stood on.
    for (const el of figure.querySelectorAll<HTMLElement>("span,div,td,th,li,code,mark")) {
      if (el.closest("svg,button,a,label,select,input,textarea,[role=slider],[role=button]")) continue;
      const r = el.getBoundingClientRect();
      if (!reachable(r) || !stone(r,box,size*1.1)) continue;
      const style = getComputedStyle(el);
      const filled = !/^(rgba\([^)]*,\s*0\)|transparent)$/.test(style.backgroundColor);
      const edged = parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none";
      if (filled || edged || ((el.tagName === "TD" || el.tagName === "TH") && el.textContent?.trim())) boxes.push(r);
    }
  }
  return { circles, lines, boxes };
}

/** A run of neighbouring boxes, left to right, close enough to hop between like stepping stones. */
export function steppingStones(boxes: DOMRect[], size: number) {
  const sorted = boxes.slice().sort((a,b) => a.left-b.left);
  let best: DOMRect[] = [];
  for (let i=0; i<sorted.length; i++) {
    const run = [sorted[i]];
    for (let j=i+1; j<sorted.length && run.length<6; j++) {
      const last = run[run.length-1], next = sorted[j];
      const gap = next.left-last.right;
      if (next.left - last.left < size*.45) continue;
      if (gap > size*1.6 || Math.abs(next.top-last.top) > size*1.6) break;
      run.push(next);
    }
    if (run.length > best.length) best = run;
  }
  return best;
}
