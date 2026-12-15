import { canInspect, numericControl, subject, subjectAt, type Change } from "./observe";
import { centre, clamp, inView, type Point } from "./world";

/** A detached viewfinder. It never sets attributes on a page element or activates it. */
export function viewfinder(onPick: (el: Element) => void, cancel: () => void) {
  const frame = document.createElement("div");
  const glass = document.createElement("div");
  frame.className = "pip-target";
  glass.className = "pip-glass";
  frame.setAttribute("aria-hidden","true");
  glass.setAttribute("aria-hidden","true");
  let picker: AbortController | null = null;
  let current: Element | null = null;

  function mark(el: Element | null) {
    if (!el) {
      frame.remove();
      current = null;
      return;
    }
    const r = el.getBoundingClientRect();
    if (!inView(r)) return mark(null);
    current = el;
    const x = Math.max(4, r.left-6), y = Math.max(4, r.top-6);
    const w = Math.min(innerWidth-4,r.right+6)-x;
    const h = Math.min(innerHeight-4,r.bottom+6)-y;
    Object.assign(frame.style,{ left:x+"px", top:y+"px", width:w+"px", height:h+"px" });
    if (!frame.isConnected) document.body.append(frame);
  }

  function clear() {
    picker?.abort();
    picker = null;
    glass.remove();
    mark(null);
  }

  function pick(el: Element | null) {
    clear();
    if (el) onPick(el);
    else cancel();
  }

  function start() {
    clear();
    picker = new AbortController();
    const opts = { signal:picker.signal };
    document.body.append(glass);
    // A separate glass catches the whole tap (including pointer-down-driven charts).
    // Keyboard users can Tab normally, then inspect the focused item instead.
    glass.addEventListener("pointermove", e => mark(subjectAt(e.clientX,e.clientY)),opts);
    glass.addEventListener("click", e => pick(subjectAt(e.clientX,e.clientY)),opts);
    document.addEventListener("focusin", e => mark(subject(e.target)),opts);
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" || (e.key === "Enter" || e.key === " ") && current) {
        e.preventDefault();
        e.stopPropagation();
        pick(e.key === "Escape" ? null : current);
      }
    },{ ...opts, capture:true });
  }

  function follow() {
    if (current) mark(current.isConnected ? current : null);
  }
  return { mark, clear, start, follow, active: () => !!picker };
}

type Reactions = {
  available: () => boolean;
  notice: (el: Element) => void;
  edit: (el: Element, thumb?: number) => void;
  respond: (el: Element, reset: boolean) => void;
  ball: (el: Element, clicked: boolean) => void;
};

/** Observe only public interactions. A drag counts as one change, however many input events it emits. */
export function attend(signal: AbortSignal, reactions: Reactions) {
  let dwell = 0, settle = 0;
  let start: ReturnType<typeof numericControl>;
  let change: Change | undefined;
  let dragging: Element | null = null;
  let handle: Element | null = null;
  let anchor: Point | undefined;
  const opts = { signal, passive:true };
  const capture = { ...opts, capture:true };
  const numeric = "input[type=number],input[type=range]";
  const draggable = `article :is([data-scene-ready] svg,[role=slider],${numeric})`;
  const stopHover = () => window.clearTimeout(dwell);
  const stopEdit = () => window.clearTimeout(settle);
  function clear() {
    stopHover();
    stopEdit();
    dragging = null;
    handle = null;
    anchor = undefined;
    start = undefined;
  }
  signal.addEventListener("abort",clear);
  window.addEventListener("blur",clear,opts);
  window.addEventListener("popstate",() => { clear(); change = undefined; },opts);

  function settled(el: Element) {
    stopEdit();
    const reset = el.matches("button") && /reset/i.test(el.textContent ?? "");
    if (reset || !el.matches(numeric)) change = undefined;
    settle = window.setTimeout(() => {
      if (dragging || !reactions.available()) return;
      const target = el.isConnected ? el : document.querySelector("[data-scene-ready]");
      if (target && inView(target.getBoundingClientRect())) reactions.respond(target,reset);
    }, 150);
  }

  document.addEventListener("pointerdown", e => {
    stopHover();
    if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element) || !reactions.available()) return;
    const el = e.target;
    if (el.closest(".pip-rover,.pip-speech,dialog")) return;
    start = numericControl(el);
    dragging = el.closest(draggable);
    handle = el.closest(".bk-fit-handle");
    anchor = {x:e.clientX,y:e.clientY};
  }, capture);
  document.addEventListener("pointerup", e => {
    if (!e.isPrimary) return;
    const target = dragging;
    dragging = null;
    if (handle && anchor && reactions.available() && Math.hypot(e.clientX-anchor.x,e.clientY-anchor.y)<3) {
      reactions.ball(handle,true);
    }
    handle = null;
    if (target && anchor && reactions.available() &&
      (target.matches(numeric) || Math.hypot(e.clientX-anchor.x,e.clientY-anchor.y) > 3)) settled(target);
    anchor = undefined;
  },capture);
  document.addEventListener("pointercancel", clear, capture);
  document.addEventListener("keydown", e => {
    if (e.target instanceof Element && e.target.matches(numeric) && reactions.available()) {
      start = numericControl(e.target);
    }
  },capture);

  document.addEventListener("input", e => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || !reactions.available()) return;
    const n = numericControl(el);
    if (!n) return;
    change = start && n.name === start.name ? { control:n.name, before:start.value, after:n.value } : undefined;
    if (el.closest(".bk-frontis")) return;
    const fraction = el.type === "range" ? clamp((el.valueAsNumber-Number(el.min))/(Number(el.max)-Number(el.min)||1),0,1) : undefined;
    reactions.edit(el,fraction);
    settled(el);
  },opts);

  document.addEventListener("change", e => {
    if (e.target instanceof HTMLSelectElement && e.target.closest("article") && reactions.available()) settled(e.target);
  },opts);
  document.addEventListener("click", e => {
    const el = subject(e.target);
    if (!el || !reactions.available()) return;
    if (el.matches(".bk-sample")) { reactions.ball(el,true); return; }
    if (el.matches(".bk-fit-controls button")) { change = undefined; return; }
    if (el.matches("article button,article svg, .att-handle,.grad-handle,.vector-grip, .bk-nav-menu summary")) settled(el);
  },opts);
  document.addEventListener("toggle", e => {
    if (e.target instanceof HTMLDetailsElement && e.target.open && reactions.available()) {
      const summary = e.target.querySelector("summary");
      if (summary) settled(summary);
    }
  },capture);

  function attendTo(e: Event) {
    const el = subject(e.target);
    if (!el || !reactions.available() || !canInspect(el)) return;
    if (e.type === "focusin") { reactions.notice(el); return; }
    if (!el.matches(".bk-sample,.bk-card,.chart-star,.bk-entry a,.bk-search-trigger,.bk-nav-menu summary,article summary")) return;
    stopHover();
    dwell = window.setTimeout(() => {
      if (!el.isConnected || !reactions.available() || !el.matches(":hover")) return;
      if (el.matches(".bk-sample")) reactions.ball(el,false);
      else reactions.notice(el);
    }, el.matches(".bk-sample") ? 360 : 440);
  }
  document.addEventListener("focusin",attendTo,opts);
  document.addEventListener("pointerover", e => {
    if (!dragging && !e.buttons && e.pointerType === "mouse") attendTo(e);
  },opts);
  document.addEventListener("pointerout",stopHover,opts);

  return { clear, last: () => change };
}

export function thumbPosition(el: Element, fraction?: number) {
  const r = el.getBoundingClientRect();
  return fraction === undefined ? centre(r) : { x:r.x + r.width*fraction, y:r.y+r.height/2 };
}
