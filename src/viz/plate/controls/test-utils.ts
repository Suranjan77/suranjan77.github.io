/** Shared helpers for the control tests: a fake sheet with identity coordinates and a hand-turned frame clock. */
export interface FakeSheet {
  ink: HTMLCanvasElement;
  reduced: boolean;
  layout: { ox: number; oy: number; scale: number };
  toWorld(x: number, y: number): [number, number];
  toScreen(x: number, y: number): [number, number];
  onFrame(fn: (dt: number) => boolean | void): () => void;
  invalidate(): void;
  mobile(): boolean;
  tick(frames?: number, dt?: number): void;
}

export function fakeSheet(): FakeSheet {
  const frames = new Set<(dt: number) => boolean | void>();
  const ink = document.createElement("canvas");
  document.body.appendChild(ink);
  return {
    ink,
    reduced: false,
    layout: { ox: 0, oy: 0, scale: 1 },
    toWorld: (x, y) => [x, y],
    toScreen: (x, y) => [x, y],
    onFrame(fn) { frames.add(fn); return () => { frames.delete(fn); }; },
    invalidate() {},
    mobile: () => false,
    tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) for (const f of [...frames]) f(dt); },
  };
}

export function pointer(target: EventTarget, type: "pointerdown" | "pointermove" | "pointerup", x: number, y: number): void {
  const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
  Object.defineProperty(e, "pointerId", { value: 1 });
  target.dispatchEvent(e);
}

export function key(target: HTMLElement, k: string, opts: { shift?: boolean; type?: "keydown" | "keyup" } = {}): KeyboardEvent {
  const e = new KeyboardEvent(opts.type ?? "keydown", { key: k, shiftKey: !!opts.shift, bubbles: true, cancelable: true });
  target.dispatchEvent(e);
  return e;
}