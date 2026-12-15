import { clamp } from "./world";

type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
type Tail = "top" | "bottom" | "left" | "right" | "none";

/** Try the four sides of the pet, then the clear space around the highlighted item. */
export function positionSpeech(pet: Box, width: number, height: number, page: Box, mark?: Box) {
  const x = (pet.left + pet.right) / 2;
  const y = (pet.top + pet.bottom) / 2;
  const left = (value: number) => clamp(value, page.left + 9, page.right - width - 9);
  const top = (value: number) => clamp(value, page.top + 7, page.bottom - height - 7);
  const pad = 10;
  const above = pet.top - height - pad;
  const below = pet.bottom + pad;
  const mid = left(x - width / 2);
  const candidates: { x: number; y: number; tail: Tail; offset: number; penalty: number }[] = [];

  function offer(px: number, py: number, tail: Tail) {
    const l = left(px), t = top(py);
    const vertical = tail === "left" || tail === "right";
    const offset = vertical ? y - t : x - l;
    const length = vertical ? height : width;
    const overlap = (r: Box) => Math.max(0, Math.min(l+width,r.right+5)-Math.max(l,r.left-5))
      * Math.max(0, Math.min(t+height,r.bottom+5)-Math.max(t,r.top-5));
    const covering = overlap(pet) + (mark ? overlap(mark) * 4 : 0);
    const moved = Math.abs(l-px) + Math.abs(t-py);
    const detached = offset < -5 || offset > length + 5 || moved > 6;
    candidates.push({
      x:l, y:t, tail:detached ? "none" : tail, offset:clamp(offset, 15, length-15),
      penalty: covering * 100 + moved + (detached || tail === "none" ? 1000 : 0),
    });
  }

  offer(mid, above, "bottom");
  offer(mid, below, "top");
  const levels = [top(y - height / 2)];
  if (mark) levels.push(mark.top-height-pad, mark.bottom+pad);
  for (const level of levels) {
    offer(pet.left-width-pad,level,"right");
    offer(pet.right+pad,level,"left");
  }
  if (mark) {
    offer(mid,mark.top-height-pad,"none");
    offer(mid,mark.bottom+pad,"none");
    offer(mark.left-width-pad,top(y-height/2),"none");
    offer(mark.right+pad,top(y-height/2),"none");
  }
  return candidates.reduce((a,b) => a.penalty <= b.penalty ? a : b);
}
