# Card K1: the control registry

Owner: qwen. Depends on: nothing.

## Goal

A lesson can have several controls on its canvas: handles, dials, choices. The registry
decides which control a press on the canvas belongs to. It also keeps each control's
hidden keyboard element (its *proxy*) in the overlay, and draws and disposes them all.

## Read

- `src/viz/plate/pull.js` lines 53–67 (how today's single control takes pointer events).
- `src/viz/plate/scope.js` lines 1–20 (code style of the kit).

## Files

- Create: `src/viz/plate/controls/test-utils.ts`
- Create: `src/viz/plate/controls/registry.js`
- Create: `src/viz/plate/controls/registry.test.ts`

## Interface

`registry.js` exports `createControls(sheet, overlay)`. It returns:

- `add(control)`: appends `control.proxy` to `overlay`, remembers the control, returns it.
- `onFreeDrag(fn)`: sets the handler `fn(dxCss, dyCss, phase)` for presses that no control
  takes. `phase` is `'start' | 'move' | 'end'`.
- `draw(ctx)`: calls `control.draw(ctx)` for every control, in the order added.
- `dispose()`: removes its listeners, calls every `control.dispose()`, removes every proxy.

It listens on `sheet.ink` for `pointerdown`, `pointermove`, `pointerup` and `pointercancel`:

- **pointerdown:** `[wx, wy] = sheet.toWorld(e.clientX, e.clientY)`. For each control,
  `d = control.hit(wx, wy)`. The control with the smallest `d` where `d <= control.grab`
  gets `control.press(wx, wy)`. It becomes the active control, and its proxy gets
  `focus({ preventScroll: true })`. If no control takes the press, and `onFreeDrag` was
  set, and `sheet.mobile()` is false, the press starts a free drag: `fn(0, 0, 'start')`,
  remembering `clientX`, `clientY`. Wrap `setPointerCapture` in `try {}`.
- **pointermove** (same `pointerId`): the active control gets `move(wx, wy)`, or the free
  drag gets `fn(dx, dy, 'move')` with the client-pixel change since the last event.
- **pointerup / pointercancel:** the active control gets `release()`, or the free drag gets
  `fn(0, 0, 'end')`. Then clear both and call `sheet.invalidate()`.

Put a JSDoc `@typedef Control` at the top of `registry.js` naming the fields a control has:
`proxy, grab, value, target, dragging, hit(wx, wy), press(wx, wy), move(wx, wy), release(),
set(v, instant), onChange(fn), draw(ctx), dispose()`.

## Tests (copy exactly)

`src/viz/plate/controls/test-utils.ts`:

```ts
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
```

`src/viz/plate/controls/registry.test.ts`:

```ts
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createControls } from "./registry.js";
import { fakeSheet, pointer } from "./test-utils";

function fakeControl(at: [number, number], grab = 70) {
  const c = {
    proxy: document.createElement("div"),
    grab,
    dragging: false,
    presses: [] as [number, number][],
    hit: (x: number, y: number) => Math.hypot(x - at[0], y - at[1]),
    press(x: number, y: number) { c.dragging = true; c.presses.push([x, y]); },
    move(x: number, y: number) { c.presses.push([x, y]); },
    release() { c.dragging = false; },
    draw: vi.fn(),
    dispose: vi.fn(),
  };
  return c;
}

function setup() {
  const sheet = fakeSheet();
  const overlay = document.createElement("div");
  const controls = createControls(sheet, overlay);
  const a = fakeControl([100, 100]);
  const b = fakeControl([140, 100]);
  controls.add(a);
  controls.add(b);
  return { sheet, overlay, controls, a, b };
}

describe("createControls", () => {
  afterEach(() => { document.body.replaceChildren(); });

  it("puts each control's proxy in the overlay", () => {
    const { overlay, a, b } = setup();
    expect(overlay.contains(a.proxy)).toBe(true);
    expect(overlay.contains(b.proxy)).toBe(true);
  });

  it("gives a press to the nearest control within its grab", () => {
    const { sheet, a, b } = setup();
    pointer(sheet.ink, "pointerdown", 135, 100);
    expect(b.dragging).toBe(true);
    expect(a.dragging).toBe(false);
  });

  it("skips a control whose grab is smaller than the distance", () => {
    const sheet = fakeSheet();
    const controls = createControls(sheet, document.createElement("div"));
    const a = controls.add(fakeControl([100, 100], 10));
    const free = vi.fn();
    controls.onFreeDrag(free);
    pointer(sheet.ink, "pointerdown", 150, 100);
    expect(a.dragging).toBe(false);
    expect(free).toHaveBeenCalledWith(0, 0, "start");
  });

  it("sends moves and the release to the control that took the press", () => {
    const { sheet, a, b } = setup();
    pointer(sheet.ink, "pointerdown", 135, 100);
    pointer(sheet.ink, "pointermove", 150, 120);
    pointer(sheet.ink, "pointerup", 150, 120);
    expect(b.presses[b.presses.length - 1]).toEqual([150, 120]);
    expect(b.dragging).toBe(false);
    expect(a.presses.length).toBe(0);
  });

  it("sends a press on empty paper to the free-drag handler, in client pixels", () => {
    const { sheet, controls } = setup();
    const free = vi.fn();
    controls.onFreeDrag(free);
    pointer(sheet.ink, "pointerdown", 900, 900);
    pointer(sheet.ink, "pointermove", 910, 905);
    pointer(sheet.ink, "pointerup", 910, 905);
    expect(free.mock.calls).toEqual([[0, 0, "start"], [10, 5, "move"], [0, 0, "end"]]);
  });

  it("draws every control in the order added", () => {
    const { controls, a, b } = setup();
    const order: string[] = [];
    a.draw = vi.fn(() => { order.push("a"); });
    b.draw = vi.fn(() => { order.push("b"); });
    controls.draw({} as CanvasRenderingContext2D);
    expect(order).toEqual(["a", "b"]);
  });

  it("dispose removes the proxies, disposes the controls and stops listening", () => {
    const { sheet, overlay, controls, a } = setup();
    controls.dispose();
    expect(overlay.children.length).toBe(0);
    expect(a.dispose).toHaveBeenCalled();
    pointer(sheet.ink, "pointerdown", 100, 100);
    expect(a.presses.length).toBe(0);
  });
});
```

## Steps

1. Create `test-utils.ts` and `registry.test.ts` exactly as above.
2. Run the check. It fails: `registry.js` doesn't exist.
3. Write `registry.js` (about 60–90 lines) to the interface.
4. Run the check until it passes. Then write the report.

CHECK: npx vitest run src/viz/plate/controls/registry.test.ts && npx tsc --noEmit -p . && npx eslint src/viz/plate/controls
COMMIT: feat(kit): a registry that routes presses to a lesson's controls
