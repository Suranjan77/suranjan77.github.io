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
