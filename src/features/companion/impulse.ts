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
export function impulses(root: HTMLElement, signal: AbortSignal, media: MediaQueryList, lesson: boolean,
  play: () => void, interrupt: () => void) {
  const opts = {signal, passive:true, capture:true};
  let timeout = 0;
  let quietUntil = 0;
  let asleep = false;
  const pointers = new Set<number>();
  const paused = () => asleep || document.hidden || media.matches || !document.hasFocus();
  const delay = () => (lesson ? 2800 : 1000) + Math.random()*(lesson ? 2400 : 950);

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
  return { sleep(value: boolean) { asleep = value; sync(); } };
}
