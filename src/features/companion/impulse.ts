import type { Stillness } from "./stillness";

/** Draw without replacement. A new cycle can't start with the last trick of the previous one. */
export function repertoire<T extends string>(...moves: T[]) {
  let bag: T[] = [];
  let last: T | undefined;
  return () => {
    if (!bag.length) bag = moves.slice();
    let index = Math.floor(Math.random()*bag.length);
    if (bag[index] === last && bag.length > 1) index = (index+1)%bag.length;
    last = bag.splice(index,1)[0];
    return last;
  };
}

/** CSS keeps the body moving between tricks. Only the choreography needs a timer. */
export function impulses(root: HTMLElement, signal: AbortSignal, media: Stillness, lesson: boolean,
  play: () => void, interrupt: () => void) {
  const opts = {signal, passive:true, capture:true};
  let timeout = 0;
  let quietUntil = 0;
  let asleep = false;
  const pointers = new Set<number>();
  const paused = () => asleep || document.hidden || media.matches || !document.hasFocus();
  // Energy: high when the reader leaves the page alone, low while they work. It recovers over
  // about fifteen seconds of quiet. After twenty minutes on a page he tires a little.
  let energy = 1, stamp = performance.now(), calm = false;
  const born = performance.now();
  const cap = () => Math.min(calm ? .5 : 1, performance.now()-born > 20*60_000 ? .65 : 1);
  function recover() {
    const now = performance.now();
    energy = Math.min(cap(), energy + (now-stamp)/15_000);
    stamp = now;
  }
  const delay = () => ((lesson ? 2100 : 1000) + Math.random()*(lesson ? 2000 : 950)) * (1 + (1-energy)*1.6) * (calm ? 1.8 : 1);

  function suspend() {
    delete root.dataset.alive;
    clearTimeout(timeout);
    timeout = 0;
    pointers.clear();
    interrupt();
  }

  function schedule() {
    if (!timeout && !paused()) {
      root.dataset.alive = "";
      timeout = window.setTimeout(run,delay());
    }
  }

  function run() {
    timeout = 0;
    recover();
    if (paused()) return;
    const remaining = quietUntil - performance.now();
    if (remaining > 0) {
      timeout = window.setTimeout(run,remaining);
      return;
    }
    if (!root.dataset.ambient && !pointers.size && !document.querySelector(
      'dialog[open], .bk-nav-menu[open], .pip-aside, textarea:focus, [contenteditable]:focus, input:focus:not([type=range])'
    ) && window.getSelection()?.isCollapsed !== false) play();
    schedule();
  }

  function activity(e: Event) {
    if (e instanceof PointerEvent) {
      if (e.type === "pointerdown") pointers.add(e.pointerId);
      else pointers.delete(e.pointerId);
    }
    // A requested flip or game of catch needs time to land before the next idea.
    const deliberate = e.type === "keydown" || e.type === "pointerup";
    // Playing with Thopa is not work. Anything else on the page drains his energy for a while.
    if (!(e.target instanceof Element && e.target.closest(".pip-rover"))) {
      recover();
      energy = Math.min(energy, e.type === "scroll" || e.type === "wheel" ? .5 : e.type === "focusin" ? .4 : .2);
    }
    quietUntil = Math.max(quietUntil, performance.now() + (deliberate ? 3200 : lesson ? 2300 : 1050));
    if (!(e.target instanceof Element && e.target.closest(".pip-rover"))) interrupt();
  }
  for (const type of ["pointerdown","pointerup","pointercancel","keydown","input","wheel","scroll","focusin","selectionchange"]) {
    document.addEventListener(type,activity,opts);
  }
  function sync() { suspend(); schedule(); }
  window.addEventListener("blur",suspend,{signal});
  window.addEventListener("focus",schedule,{signal});
  document.addEventListener("visibilitychange",sync,{signal});
  media.addEventListener("change",sync,{signal});
  signal.addEventListener("abort",suspend,{once:true});
  schedule();
  return {
    sleep(value: boolean) { asleep = value; sync(); },
    energy() { recover(); return energy; },
    calm(value: boolean) { calm = value; recover(); energy = Math.min(energy,cap()); },
  };
}
