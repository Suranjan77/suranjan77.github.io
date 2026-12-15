/** Viewport positions are the point between Pip's feet, in CSS pixels. */
export type Point = { x: number; y: number };
export type Rail = { a: Point; b: Point; floor: number };
export const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const between = (a: Point, b: Point, t: number) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
export const onRail = ({ a, b }: Rail, x: number) => between(a, b, clamp((x - a.x) / (b.x - a.x), 0, 1));
export const incline = ({ a, b }: Rail) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
export const centre = (r: DOMRect): Point => ({ x: r.left + r.width/2, y: r.top + r.height/2 });

export function inView(r: DOMRect) {
  return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0;
}

/** Inverse of the body's rotation and reflection, so even hanging eyes track the right thing. */
export function gaze(target: Point, foot: Point, size: number, angle: number, facing: number) {
  const rad = angle * Math.PI/180;
  const dx = target.x - foot.x, dy = target.y - foot.y;
  const x = facing * (dx * Math.cos(rad) + dy * Math.sin(rad));
  const y = dy * Math.cos(rad) - dx * Math.sin(rad) + size * .46;
  const n = Math.max(22, Math.hypot(x,y));
  return { x: 4.6*x/n, y: 3.6*y/n };
}

export function prediction(): Rail | null {
  const line = document.querySelector<SVGLineElement>(".bk-prediction");
  const matrix = line?.getScreenCTM();
  if (!line || !matrix || !line.ownerSVGElement) return null;
  const a = new DOMPoint(line.x1.baseVal.value, line.y1.baseVal.value).matrixTransform(matrix);
  const b = new DOMPoint(line.x2.baseVal.value, line.y2.baseVal.value).matrixTransform(matrix);
  const floor = line.ownerSVGElement.getBoundingClientRect().bottom - 3;
  return b.x > a.x && Math.min(a.y, b.y) > 12 && floor <= innerHeight + 12 ? { a, b, floor } : null;
}

/** A landing on the prediction should leave the actual data points available to touch. */
export function railSpot(track: Rail, size: number, fraction: number, inverted = false) {
  const dots = Array.from(document.querySelectorAll(".bk-sample"), el => centre(el.getBoundingClientRect()));
  const rad = incline(track) * Math.PI / 180;
  const side = inverted ? -1 : 1;
  const span = track.b.x - track.a.x;
  let best = Infinity;
  let chosen = between(track.a,track.b,fraction);
  for (let i=0; i<=32; i++) {
    const t = .105 + .77 * i/32;
    const foot = between(track.a,track.b,t);
    const head = {x:foot.x + side*size*.5*Math.sin(rad), y:foot.y - side*size*.5*Math.cos(rad)};
    if (head.y < .51*size || head.y > innerHeight-.51*size) continue;
    let score = Math.abs(t-fraction)*span*.15;
    for (const dot of dots) {
      score += Math.max(0,size*.48+7-distance(head,dot)) + Math.max(0,size*.24+6-distance(foot,dot));
    }
    if (score < best) { best = score; chosen = foot; }
  }
  return chosen;
}

export function visible(rect: DOMRect) {
  return rect.width > 0 && rect.top > 62 && rect.top < innerHeight - 24 && rect.left >= 0 && rect.right <= innerWidth + 1;
}

// Only discover real horizontal surfaces, never individual chart marks or form fields.
const surfaceSelector = ".bk-card, .bk-entry, .bk-section-head, .bk-body h2, .bk-rule, .nb-spread, article details > summary, article h1, .bk-part-h, .bk-title-block, .bk-frontis figcaption, .bk-frontis svg, article figure, article [data-scene-ready], article .nb-question, .bk-colophon nav, #pip, .quiz-root :is(.quiz-card, article, section, ol, [class*=rounded-])";

export function ledges() {
  const result: Point[] = [];
  const selector = surfaceSelector;
  for (const node of document.querySelectorAll<HTMLElement>(selector)) {
    const r = node.getBoundingClientRect();
    if (!visible(r) || r.width < 110) continue;
    if (r.bottom < innerHeight - 10 && node.matches("article figure,.bk-frontis svg")) {
      result.push({ x: r.left + r.width * .76, y: r.bottom });
    }
    result.push({ x: r.left + 30, y: r.top }, { x: r.right - 30, y: r.top });
  }
  return result;
}

export function safeRest(p: Point, size: number) {
  if (p.x < size*.48 || p.x > innerWidth-size*.48 || p.y < size*.91 || p.y > innerHeight-3) return false;
  const y = p.y - size * .48;
  // Allow passing through text and controls in flight, never camping on them.
  const protectedContent = "a,button,input,select,textarea,summary,[role=slider],[role=button],[role=img],[role=status],[contenteditable],.nb-controls,.nb-reading,h1,h2,h3,h4,p,td,th,label,legend,output,figcaption,article svg,article canvas,math,.katex,.bk-entry,.bk-nav-menu[open]";
  for (const dx of [0, -.46, .46]) {
    for (const dy of [0, -.42, .45]) {
      const element = document.elementsFromPoint(p.x + size * dx, y + size * dy)
        .find(el => !el.closest(".pip-rover,.pip-aside,.pip-effects,.pip-target"));
      if (element?.closest(".quiz-root")) {
        if (!bareGround(element,p.x + size * dx,y + size * dy)) return false;
        continue;
      }
      if (element?.closest(protectedContent)) return false;
    }
  }
  return true;
}

/** In the quiz nothing may be covered: only the page's own background counts as ground to stand on. */
function bareGround(el: Element, x: number, y: number) {
  if (el.closest("a,button,input,select,textarea,summary,label,[role=button],[role=img],[role=status],img,svg,canvas,video,li")) return false;
  // A wide text block only covers where its words are, not the empty end of the line.
  const range = document.createRange();
  const words = document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  for (let node = words.nextNode(), n = 0; node && n < 60; node = words.nextNode(), n++) {
    if (!node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (x > r.left-8 && x < r.right+8 && y > r.top-6 && y < r.bottom+6) return false;
  }
  for (let node: Element | null = el; node && !node.matches("body,main,.quiz-root"); node = node.parentElement) {
    const style = getComputedStyle(node);
    const filled = style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.backgroundColor !== "transparent";
    if (filled || style.backgroundImage !== "none" || parseFloat(style.borderTopWidth) > 0 || style.boxShadow !== "none") return false;
  }
  return true;
}

/** Prefer an actual page margin next to the edited control. Never sit on the control. */
export function beside(r: DOMRect, size: number, from: Point) {
  const mid = centre(r);
  const y = clamp(mid.y + size*.46, size, innerHeight-10);
  const pad = size*.62;
  const candidates = [
    {x:r.left-pad,y}, {x:r.right+pad,y},
    {x:mid.x,y:r.top-16}, {x:mid.x,y:r.bottom+size+12},
    {x:pad,y}, {x:innerWidth-pad,y},
  ];
  return candidates
    .sort((a,b) => distance(a,mid) - distance(b,mid) + .14*(distance(a,from)-distance(b,from)))
    .find(p => safeRest(p, size));
}

/** Take the actual centre of a visible point. Never derive screen coordinates from rounded data. */
export function nearestBall(from: Point) {
  const points = document.querySelectorAll(".bk-sample, .att-handle, .vector-grip, .grad-handle, .chart-star, .nb-visual svg circle");
  let nearest: Element | undefined;
  let best = Infinity;
  for (const node of points) {
    const r = node.getBoundingClientRect();
    if (r.width < 4 || r.width > 90 || !inView(r)) continue;
    const p = centre(r);
    if (p.y < 12 || p.y > innerHeight-12) continue;
    const d = distance(p, from);
    if (d < best) { nearest = node; best = d; }
  }
  return nearest;
}

/** The top edge of a real block, between its corners, so Pip can stand on it and walk its length. */
export type Surface = { el: HTMLElement; a: Point; b: Point };
export function surfaces(): Surface[] {
  const result: Surface[] = [];
  for (const el of document.querySelectorAll<HTMLElement>(surfaceSelector)) {
    if (el.closest(".pip-slot")) continue;
    const r = el.getBoundingClientRect();
    if (!visible(r) || r.width < 110) continue;
    result.push({ el, a:{ x:r.left+30, y:r.top }, b:{ x:r.right-30, y:r.top } });
  }
  return result;
}
