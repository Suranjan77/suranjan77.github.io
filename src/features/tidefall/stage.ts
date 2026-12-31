// Blood owns projection, lighting and animation. Each empty SVG group is an
// isolated display list inside the original lesson's coordinate system.
type Module = {
  memory: WebAssembly.Memory;
  blood_alloc(size: number, alignment: number): number;
  blood_free(ptr: number, size: number): void;
  duration(role: number): number;
  scene(role: number, current: number, length: number, previous: number, previousLength: number, t: number): void;
};

interface Actor {
  role: number;
  source: string;
  values: number[];
  previous: number[];
  start: number;
  duration: number;
  revision: number;
}

const shapes = ["rect", "ellipse", "line", "polygon", "polygon", "image"];
const attributes = [
  ["x", "y", "width", "height", "rx"],
  ["cx", "cy", "rx", "ry"],
  ["x1", "y1", "x2", "y2", "stroke-width"],
];

export function stage() {
  let group: SVGGElement;
  let index = 0;
  const art = new Map<number, { src: string; pending?: Promise<boolean> }>();
  const waiting = new Set<Promise<boolean>>();
  // A missing painting leaves its original notebook shape usable. Load only
  // the objects emitted by the current activity and share them across actors.
  function painting(id: number) {
    let asset = art.get(id);
    if (!asset) {
      const image = new Image();
      image.src = `/tidefall/paint/${id}.webp`;
      const record: { src: string; pending?: Promise<boolean> } = { src: image.src };
      record.pending = image.decode().then(() => {
        record.pending = undefined;
        return true;
      }, () => false);
      art.set(id, record);
      asset = record;
    }
    if (asset.pending) waiting.add(asset.pending);
    return asset.src;
  }

  // Reuse marks across frames, including during pointer capture.
  function emit(kind: number, x: number, y: number, a: number, b: number, c: number, d: number, e: number, f: number, ink: number, alpha: number) {
    if (kind === 6) {
      // Only the painted object and its type move. The original control
      // remains in the figure's hit plane for keyboard and drag gestures.
      const style = group.parentElement!.style;
      if (x || y || a) style.setProperty("--tf-pose", "translate(" + x + "px, " + y + "px) rotate(" + a + "deg)");
      else style.removeProperty("--tf-pose");
      return;
    }
    const coords = [x,y,a,b,c,d,e,f];
    if (alpha <= 0 || !coords.every(Number.isFinite)) return;
    let mark = group.children[index++];
    if (mark?.localName !== shapes[kind]) {
      const next = document.createElementNS("http://www.w3.org/2000/svg", shapes[kind]);
      if (mark) mark.replaceWith(next);
      else group.append(next);
      mark = next;
    }
    function attr(name: string, value: string) {
      if (mark.getAttribute(name) !== value) mark.setAttribute(name, value);
    }
    if (kind === 5) {
      attr("href", painting(ink));
      attr("preserveAspectRatio", "none");
      attr("width", String(Math.abs(a)));
      attr("height", String(b));
      attr("x", String(-Math.abs(a) / 2));
      attr("y", String(-b / 2));
      attr("transform", "translate(" + x + " " + y + ") rotate(" + c + ")" + (a < 0 ? " scale(-1 1)" : ""));
      attr("opacity", String(alpha));
      return;
    }
    if (kind < 3) attributes[kind].forEach((name, i) => attr(name, String(coords[i])));
    else attr("points", coords.slice(0, kind === 3 ? 6 : 8).join(" "));
    attr(kind === 2 ? "stroke" : "fill", "#" + ink.toString(16).padStart(6, "0"));
    if (kind === 2) attr("stroke-linecap", "round");
    attr("opacity", String(alpha));
  }

  function attach(root: Element, exports: WebAssembly.Exports, reduce: MediaQueryList, signal: AbortSignal) {
    const wasm = exports as unknown as Module;
    let capacity = 0, ptr = 0, frame = 0;
    const actors = new Map<SVGGElement, Actor>();
    const moving = new Set<SVGGElement>();

    function draw(node: SVGGElement, actor: Actor, t: number) {
      const revision = ++actor.revision;
      const n = actor.values.length;
      if (capacity < n) {
        if (ptr) wasm.blood_free(ptr, capacity * 16);
        capacity = Math.max(n, 256);
        ptr = wasm.blood_alloc(capacity * 16, 16) >>> 0;
      }
      const data = new Float64Array(wasm.memory.buffer, ptr, n * 2);
      data.set(actor.values);
      data.set(actor.previous, n);
      group = node;
      waiting.clear();
      index = 0;
      try {
        wasm.scene(actor.role, ptr, n, ptr + n * 8, n, t);
      } catch (error) {
        // A stale module must never hide a notebook mark, or stop other
        // groups from receiving updates after navigation.
        moving.delete(node);
        index = 0;
        node.parentElement?.style.removeProperty("--tf-pose");
        console.warn("Tidefall could not draw", actor.role, error);
      }
      while (node.children.length > index) node.lastElementChild!.remove();
      if (waiting.size && index) {
        node.removeAttribute("data-painted");
        void Promise.all(waiting).then(ready => {
          if (!signal.aborted && actors.get(node) === actor && actor.revision === revision) {
            node.toggleAttribute("data-painted", ready.every(Boolean));
          }
        });
      } else node.toggleAttribute("data-painted", index > 0);
    }

    function tick(now: number) {
      frame = 0;
      for (const node of moving) {
        const actor = actors.get(node)!;
        const t = reduce.matches ? 1 : Math.max(0, Math.min(1, (now - actor.start) / actor.duration));
        draw(node, actor, t);
        if (t === 1) moving.delete(node);
      }
      if (moving.size) frame = requestAnimationFrame(tick);
    }

    function sync() {
      observer.disconnect();
      const now = performance.now();
      // Reparenting a parcel changes its SVG group, but keeps its identity.
      const removed = new Map<string, Actor>();
      for (const [node, actor] of actors) {
        if (!root.contains(node)) {
          if (node.dataset.piece) removed.set(node.dataset.piece, actor);
          actors.delete(node);
          moving.delete(node);
        }
      }
      for (const node of root.querySelectorAll<SVGGElement>("g[data-tf]")) {
        const role = Number(node.dataset.tf);
        const source = node.dataset.values ?? "";
        const current = actors.get(node);
        const last = current ?? removed.get(node.dataset.piece ?? "");
        if (current?.source === source && current.role === role) continue;
        const values = source.trim().split(/\s+/).map(Number);
        if (values.length > 65536 || !values.every(Number.isFinite)) {
          node.removeAttribute("data-painted");
          moving.delete(node);
          actors.delete(node);
          continue;
        }
        const animate = !reduce.matches && last?.role === role;
        // Continuous input follows the pointer directly. Interpolating
        // discrete indices between two interrupted motions invents states.
        const direct = animate && now - last.start < 95;
        const actor = { role, source, values, start: animate ? now : -Infinity, duration: wasm.duration(role), revision: 0,
          previous: animate && last.values.length === values.length ? last.values : values };
        actors.set(node, actor);
        node.setAttribute("aria-hidden", "true");
        if (animate && !direct) moving.add(node);
        else {
          moving.delete(node);
          draw(node, actor, 1);
        }
      }
      if (!frame && moving.size) frame = requestAnimationFrame(tick);
      observer.observe(root, { subtree: true, childList: true, attributeFilter: ["data-tf", "data-values"] });
    }
    const observer = new MutationObserver(records => {
      if (records.some(r => r.type === "attributes" || !(r.target instanceof SVGGElement && r.target.hasAttribute("data-tf")))) sync();
    });
    sync();
    signal.addEventListener("abort", () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      if (ptr) wasm.blood_free(ptr, capacity * 16);
      for (const node of actors.keys()) {
        node.removeAttribute("data-painted");
        node.parentElement?.style.removeProperty("--tf-pose");
        node.replaceChildren();
      }
    });
  }
  return { attach, emit };
}
