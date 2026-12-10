# Card K4: the dial, press-and-hold, and the kit's index

Owner: qwen. Depends on: K3.

## Goal

Two more controls, and one file that exports all five controls with the registry:

- **A dial** the reader turns around a centre, such as a prevalence wheel or a valve.
- **A press-and-hold** whose value grows while it is held down, such as pouring or heating.

## Read

- `src/viz/plate/controls/path.js` (structure to copy).
- `src/viz/plate/controls/test-utils.ts`.

## Files

- Create: `src/viz/plate/controls/dial.js`
- Create: `src/viz/plate/controls/hold.js`
- Create: `src/viz/plate/controls/index.js`
- Create: `src/viz/plate/controls/dial-hold.test.ts`

## Interface

`createDial(sheet, opts)` returns a `Control` whose `value` and `target` are numbers in [min, max].

`opts`:

- `centre: [x, y]`;
- `radius`;
- `min`, `max`;
- `from`, `to` (radians in canvas angles, where y points down so angles grow clockwise;
  `to > from` and `to − from ≤ 2π`);
- `label`;
- `valueText?`;
- `init = min`;
- `step = (max − min) / 25`;
- `grab = 70`;
- `k = 90`, `damping = 1`;
- `draw = true`.

What it does:

- **The arc.** The value maps linearly onto the arc from `from` to `to`, and the handle
  sits at `centre + radius·(cos a, sin a)`.
- **`press` and `move`** set the target from the pointer's angle:
  - Compute `a = atan2(y − cy, x − cx)`, then `u = ((a − from) mod 2π) / (to − from)`.
  - If `u > 1` the pointer is off the arc. Snap to whichever end is nearer in angle:
    the end's distance is `(u − 1)·(to − from)` and the start's is `2π − u·(to − from)`.
  - The target is `min + u·(max − min)`.
- **`hit`** is the distance to the handle.
- **`set`** clamps to [min, max] and springs as in `path.js`.
- **Keys on the proxy:** ArrowRight/ArrowUp add `step` and ArrowLeft/ArrowDown subtract it.
  Shift multiplies by 4. Home/End go to min/max. Each handled key gets `preventDefault()`.
- **The proxy** is like `path.js`'s, with `aria-valuemin` = min, `aria-valuemax` = max
  and `aria-valuenow` = value rounded to 2 decimals.
- **`draw`** draws the same mark as `path.js`, at the handle.

`createHold(sheet, opts)` returns a `Control` whose `value` is in [0, 1].

`opts`:

- `at: [x, y]`;
- `r` (radius of the press area);
- `label`;
- `rate` (value per second while held);
- `decay = 0` (value per second lost while not held);
- `valueText?`;
- `grab = r`;
- `draw = true`.

What it does:

- **Holding.** `press()` starts holding and `release()` stops it. On the proxy, a keydown
  of Space starts holding and its keyup stops it, both with `preventDefault()`.
  `dragging` is true while held.
- **Each frame,** while held, `value = min(1, value + rate·dt)`. Otherwise, with `decay`,
  `value = max(0, value − decay·dt)`. `target` always equals `value`, and there is no spring.
- **`set(v)`** clamps to [0, 1]. **`hit`** is the distance to `at`. **`move`** does nothing.
- **The proxy** is like `path.js`'s, plus `aria-roledescription="press and hold"`.
- **`draw`** draws a ring of radius `r` at `at`, and an inner arc that fills clockwise with
  the value, both with `B.Ink` and `B.outline`.

`index.js` re-exports `createControls`, `createPathHandle`, `createPoint`, `createChoice`,
`createDial` and `createHold`.

## Tests (copy exactly)

```ts
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createControls, createDial, createHold, createPathHandle, createPoint, createChoice } from "./index.js";
import { fakeSheet, key } from "./test-utils";

afterEach(() => { document.body.replaceChildren(); });

describe("createDial", () => {
  // A half dial over the top: from the left (angle π) through the top (3π/2) to the right (2π).
  const opts = { centre: [500, 500] as [number, number], radius: 200, min: 0, max: 10, from: Math.PI, to: 2 * Math.PI, label: "Prevalence" };

  it("starts at min with the handle at the start of the arc", () => {
    const d = createDial(fakeSheet(), opts);
    expect(d.value).toBe(0);
    expect(d.hit(300, 500)).toBeCloseTo(0, 6);
  });

  it("dragging to the top of the arc gives the middle value", () => {
    const d = createDial(fakeSheet(), opts);
    d.press(300, 500);
    d.move(500, 300);
    expect(d.target).toBeCloseTo(5, 6);
  });

  it("a pointer off the arc snaps to the nearer end", () => {
    const d = createDial(fakeSheet(), opts);
    d.press(300, 500);
    d.move(690, 560);
    expect(d.target).toBeCloseTo(10, 6);
    d.move(310, 560);
    expect(d.target).toBeCloseTo(0, 6);
  });

  it("arrows move by step, Shift by four steps", () => {
    const d = createDial(fakeSheet(), opts);
    const e = key(d.proxy, "ArrowRight");
    expect(d.target).toBeCloseTo(0.4, 10);
    expect(e.defaultPrevented).toBe(true);
    key(d.proxy, "ArrowRight", { shift: true });
    expect(d.target).toBeCloseTo(2, 10);
    key(d.proxy, "End");
    expect(d.target).toBe(10);
  });

  it("the proxy is a slider over min..max", () => {
    const d = createDial(fakeSheet(), { ...opts, init: 2.5 });
    expect(d.proxy.getAttribute("role")).toBe("slider");
    expect(d.proxy.getAttribute("aria-valuemin")).toBe("0");
    expect(d.proxy.getAttribute("aria-valuemax")).toBe("10");
    expect(d.proxy.getAttribute("aria-valuenow")).toBe("2.5");
  });
});

describe("createHold", () => {
  const opts = { at: [800, 600] as [number, number], r: 40, label: "Pour", rate: 0.8 };

  it("grows at its rate while pressed and stops on release", () => {
    const sheet = fakeSheet();
    const h = createHold(sheet, opts);
    h.press(800, 600);
    expect(h.dragging).toBe(true);
    sheet.tick(30);
    expect(h.value).toBeCloseTo(0.4, 2);
    h.release();
    sheet.tick(30);
    expect(h.value).toBeCloseTo(0.4, 2);
  });

  it("Space held on the proxy holds it, and the value stops at 1", () => {
    const sheet = fakeSheet();
    const h = createHold(sheet, opts);
    const down = key(h.proxy, " ");
    expect(down.defaultPrevented).toBe(true);
    sheet.tick(120);
    key(h.proxy, " ", { type: "keyup" });
    expect(h.value).toBe(1);
    expect(h.dragging).toBe(false);
  });

  it("decays when not held, if asked", () => {
    const sheet = fakeSheet();
    const h = createHold(sheet, { ...opts, decay: 0.5 });
    h.set(1);
    sheet.tick(60);
    expect(h.value).toBeCloseTo(0.5, 2);
  });

  it("the proxy is a press-and-hold slider", () => {
    const h = createHold(fakeSheet(), opts);
    expect(h.proxy.getAttribute("role")).toBe("slider");
    expect(h.proxy.getAttribute("aria-roledescription")).toBe("press and hold");
  });
});

describe("index", () => {
  it("exports the registry and all five controls", () => {
    for (const f of [createControls, createPathHandle, createPoint, createChoice, createDial, createHold]) expect(typeof f).toBe("function");
  });
});
```

## Steps

1. Create the test file exactly as above. Run the check: it fails.
2. Write `dial.js`, `hold.js` and `index.js`.
3. Run the check until it passes. Then write the report.

CHECK: npx vitest run src/viz/plate/controls && npx tsc --noEmit -p . && npx eslint src/viz/plate/controls
COMMIT: feat(kit): a dial and a press-and-hold, and one index for the controls
