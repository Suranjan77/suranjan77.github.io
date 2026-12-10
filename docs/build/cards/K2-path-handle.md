# Card K2: the path handle

Owner: qwen. Depends on: K1.

## Goal

A handle the reader drags along a curve the lesson chooses, such as a lever's arc or a
scale's edge. Its value is one number from 0 to 1. It is today's `pull.js` path mode
turned into a control: the keys live on a hidden proxy element instead of the canvas,
and it plugs into the K1 registry. `pull.js` itself stays unchanged.

## Read

- `src/viz/plate/pull.js` (all 140 lines: the spring, keys, auto-play and drawing to port).
- `src/viz/plate/controls/registry.js` (the `Control` typedef).
- `src/viz/plate/controls/test-utils.ts`.

## Files

- Create: `src/viz/plate/controls/path.js`
- Create: `src/viz/plate/controls/path.test.ts`

## Interface

`createPathHandle(sheet, opts)` returns a `Control` whose `value` and `target` are numbers in [0, 1].

`opts`:

- `path: p => [x, y]` (required);
- `label` (required);
- `valueText?: p => string`;
- `init = 0`;
- `grab = 70` (world units);
- `snaps?` (an integer ≥ 2: rest positions `i / (snaps − 1)`);
- `param?` (a URL query name to read the start value from; none by default);
- `k = 90`, `damping = 1` (the spring, as in `pull.js`);
- `play = true` (Space/Enter plays to the end);
- `draw = true` (false: the lesson draws its own handle).

What it does:

- **`set(v, instant = true)`** clamps to [0, 1] and sets `target`. With `instant` or
  `sheet.reduced` it sets `value` too. Otherwise `value` springs to `target` in
  `sheet.onFrame` (the `pull.js` formula).
- **`onChange(fn)`** calls `fn(value)` at once, and again every time `value` changes.
  It returns a function that removes `fn`.
- **`hit(wx, wy)`** is the distance from `[wx, wy]` to `path(value)`.
- **`press(wx, wy)`** sets `dragging = true` and the target to the nearest `p` on the path
  (port `nearestP`). **`move(wx, wy)`** does the same without changing `dragging`.
  **`release()`** sets `dragging = false`.
- **`position()`** returns `path(value)`.
- **`proxy`** is a `div` with:
  - class `plate-control`, `tabindex="0"`, `role="slider"`, `aria-label` = label,
    `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` = `Math.round(value * 100)`,
    and `aria-valuetext` = `valueText(value)` when given;
  - style `position:absolute; width:44px; height:44px; margin:-22px 0 0 -22px;
    pointer-events:none`;
  - `left` = `layout.ox + x * layout.scale` px and `top` = `layout.oy + y * layout.scale` px,
    where `[x, y] = position()` and `layout = sheet.layout`. Update the attributes and the
    position on creation and whenever `value` changes.
- **Keys on the proxy** (`keydown`): ArrowRight/ArrowUp +0.04 (Shift +0.15),
  ArrowLeft/ArrowDown −0.04 (Shift −0.15), Home 0, End 1. With `snaps`, the arrows move
  to the next rest position strictly above or below `target` instead. With `play`,
  Space/Enter plays from `target` (or from 0 if `target ≥ 0.98`) to 1 in 9 s. Play
  advances with the frame `dt`, not the clock. Call `preventDefault()` on every key it
  handles. Any key or press stops a play.
- **`draw(ctx)`** draws the surveyor's mark at `position()` (port `pull.js`'s `draw`
  without `hop` and `lift`), unless `opts.draw === false`.
- **`dispose()`** removes the frame callback and the proxy's key listener.

## Tests (copy exactly)

```ts
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createPathHandle } from "./path.js";
import { fakeSheet, key } from "./test-utils";

const line = (p: number): [number, number] => [100 + 800 * p, 500];
function make(opts: Record<string, unknown> = {}) {
  const sheet = fakeSheet();
  const h = createPathHandle(sheet, { path: line, label: "Prevalence", ...opts });
  document.body.appendChild(h.proxy);
  return { sheet, h };
}

describe("createPathHandle", () => {
  afterEach(() => { document.body.replaceChildren(); window.history.replaceState(null, "", "/"); });

  it("starts at init, and set() jumps by default and clamps", () => {
    const { h } = make({ init: 0.25 });
    expect(h.value).toBe(0.25);
    h.set(0.5);
    expect(h.value).toBe(0.5);
    h.set(1.4);
    expect(h.value).toBe(1);
    h.set(-1);
    expect(h.value).toBe(0);
  });

  it("springs toward the target when set(v, false)", () => {
    const { sheet, h } = make();
    h.set(1, false);
    expect(h.target).toBe(1);
    sheet.tick(1);
    expect(h.value).toBeGreaterThan(0);
    expect(h.value).toBeLessThan(1);
    sheet.tick(180);
    expect(h.value).toBeCloseTo(1, 3);
  });

  it("jumps without a spring under reduced motion", () => {
    const sheet = fakeSheet();
    sheet.reduced = true;
    const h = createPathHandle(sheet, { path: line, label: "P" });
    h.set(1, false);
    expect(h.value).toBe(1);
  });

  it("arrow keys on the proxy move the target 0.04, Shift 0.15, and are consumed", () => {
    const { h } = make({ init: 0.25 });
    const e = key(h.proxy, "ArrowRight");
    expect(h.target).toBeCloseTo(0.29, 10);
    expect(e.defaultPrevented).toBe(true);
    key(h.proxy, "ArrowLeft", { shift: true });
    expect(h.target).toBeCloseTo(0.14, 10);
    key(h.proxy, "End");
    expect(h.target).toBe(1);
    key(h.proxy, "Home");
    expect(h.target).toBe(0);
  });

  it("with snaps, arrows move between rest positions", () => {
    const { h } = make({ snaps: 5 });
    key(h.proxy, "ArrowRight");
    expect(h.target).toBeCloseTo(0.25, 10);
    key(h.proxy, "ArrowRight");
    expect(h.target).toBeCloseTo(0.5, 10);
    h.set(0.3);
    key(h.proxy, "ArrowLeft");
    expect(h.target).toBeCloseTo(0.25, 10);
  });

  it("a drag follows the nearest point on the path", () => {
    const { h } = make();
    h.press(100, 500);
    h.move(500, 520);
    expect(h.dragging).toBe(true);
    expect(h.target).toBeCloseTo(0.5, 2);
    h.release();
    expect(h.dragging).toBe(false);
  });

  it("hit is the distance from the handle", () => {
    const { h } = make({ init: 0.5 });
    expect(h.hit(500, 500)).toBeCloseTo(0, 5);
    expect(h.hit(500, 560)).toBeCloseTo(60, 5);
  });

  it("the proxy is a labelled slider with value text, over the handle", () => {
    const sheet = fakeSheet();
    sheet.layout = { ox: 10, oy: 20, scale: 0.5 };
    const h = createPathHandle(sheet, { path: line, label: "Prevalence", init: 0.5, valueText: (p: number) => `${Math.round(p * 100)} in 100` });
    expect(h.proxy.getAttribute("role")).toBe("slider");
    expect(h.proxy.getAttribute("tabindex")).toBe("0");
    expect(h.proxy.getAttribute("aria-label")).toBe("Prevalence");
    expect(h.proxy.getAttribute("aria-valuenow")).toBe("50");
    expect(h.proxy.getAttribute("aria-valuetext")).toBe("50 in 100");
    expect(h.proxy.classList.contains("plate-control")).toBe(true);
    expect(h.proxy.style.left).toBe("260px");
    expect(h.proxy.style.top).toBe("270px");
  });

  it("reads its start from the URL when given a param", () => {
    window.history.replaceState(null, "", "/?p=0.3");
    const { h } = make({ param: "p" });
    expect(h.value).toBeCloseTo(0.3, 10);
  });

  it("onChange hears the value now and on each change, until switched off", () => {
    const { h } = make();
    const seen: number[] = [];
    const off = h.onChange((v: number) => { seen.push(v); });
    h.set(0.2);
    off();
    h.set(0.4);
    expect(seen).toEqual([0, 0.2]);
  });

  it("Space plays through to the end", () => {
    const { sheet, h } = make();
    key(h.proxy, " ");
    sheet.tick(600);
    expect(h.target).toBe(1);
  });

  it("dispose stops the frame callback and the keys", () => {
    const { sheet, h } = make();
    h.set(1, false);
    h.dispose();
    const v = h.value;
    sheet.tick(30);
    expect(h.value).toBe(v);
    key(h.proxy, "Home");
    expect(h.target).toBe(1);
  });
});
```

## Steps

1. Create `path.test.ts` exactly as above. Run the check: it fails.
2. Write `path.js` (about 120–150 lines), porting from `pull.js`.
3. Run the check until it passes. Then write the report.

CHECK: npx vitest run src/viz/plate/controls && npx tsc --noEmit -p . && npx eslint src/viz/plate/controls
COMMIT: feat(kit): a handle dragged along the lesson's own path
