# Card K3: the point and the choice

Owner: qwen. Depends on: K2.

## Goal

Two more controls:

- **A point** the reader drags anywhere inside a box, such as a walker on a map. Its value is `[x, y]`.
- **A choice** between a few things drawn on the canvas, such as weights on a shelf. Its
  value is the chosen option's id.

## Read

- `src/viz/plate/controls/path.js` (copy its structure: proxy, spring, `onChange`, `dispose`).
- `src/viz/plate/controls/test-utils.ts`.

## Files

- Create: `src/viz/plate/controls/point.js`
- Create: `src/viz/plate/controls/choice.js`
- Create: `src/viz/plate/controls/point-choice.test.ts`

## Interface

`createPoint(sheet, opts)` returns a `Control` whose `value` and `target` are `[x, y]`.

`opts`:

- `bounds: [x0, y0, x1, y1]`;
- `label`;
- `valueText?: ([x, y]) => string`;
- `init` (default: the centre of `bounds`);
- `grab = 70`;
- `k = 90`, `damping = 1`;
- `draw = true`.

What it does:

- **`set(v, instant = true)`** clamps each coordinate into `bounds`. It springs each axis
  like `path.js`, or jumps under `instant` or `sheet.reduced`.
- **`hit`** is the distance to `value`. **`press` and `move`** set the target to the
  pointer, clamped.
- **Keys on the proxy:** the arrows move `target` by 4% of the box's width (left/right) or
  height (up/down). Shift makes it 15%. Each handled key gets `preventDefault()`.
- **The proxy** is like `path.js`'s, plus `aria-roledescription="2D handle"`.
  `aria-valuetext` is `valueText(value)`, or `"x, y"` rounded to whole units.
  `aria-valuenow` is `Math.round(100 * (x − x0) / (x1 − x0))`.
- **`draw(ctx)`** draws the same mark as `path.js`, at `value`.

`createChoice(sheet, opts)` returns a `Control` whose `value` and `target` are an option id.

`opts`:

- `options: { id: string; label: string; at: [x, y] }[]` (at least 2);
- `label`;
- `init` (default: the first id);
- `grab = 40`;
- `draw = true`.

What it does:

- **`set(id)`** selects that option. It throws a `TypeError` for an unknown id. There is no spring.
- **`hit`** is the distance to the nearest option's `at`.
- **`press(wx, wy)` and `move(wx, wy)`** select the nearest option if it is within `grab`.
  `press` sets `dragging = true` and `release()` clears it.
- **The proxy** is a `div` with class `plate-control`, `tabindex="0"`, `role="radiogroup"`
  and `aria-label`. It holds one child `div` per option, with `role="radio"`,
  `aria-checked` (`"true"` or `"false"`) and `aria-label` = the option's label.
  - The proxy's style is as in `path.js`, but it sits over the **first** option.
  - ArrowRight/ArrowDown select the next option and ArrowLeft/ArrowUp the previous one,
    stopping at the ends. Home/End select the first/last. Each handled key gets `preventDefault()`.
- **`draw(ctx)`** draws a small ring (radius 10) around the chosen option's `at`, using
  `B.Ink` and `B.outline` from `../engine/index.js`.

## Tests (copy exactly)

```ts
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createPoint } from "./point.js";
import { createChoice } from "./choice.js";
import { fakeSheet, key } from "./test-utils";

afterEach(() => { document.body.replaceChildren(); });

describe("createPoint", () => {
  const bounds = [100, 100, 900, 500];

  it("starts at the centre and clamps into its box", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker" });
    expect(p.value).toEqual([500, 300]);
    p.set([5000, -10]);
    expect(p.value).toEqual([900, 100]);
  });

  it("arrows move 4% of the box, Shift 15%", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker" });
    const e = key(p.proxy, "ArrowRight");
    expect(p.target[0]).toBeCloseTo(532, 6);
    expect(e.defaultPrevented).toBe(true);
    key(p.proxy, "ArrowDown", { shift: true });
    expect(p.target[1]).toBeCloseTo(360, 6);
  });

  it("a drag puts the target under the pointer", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker" });
    p.press(500, 300);
    p.move(200, 150);
    expect(p.target).toEqual([200, 150]);
    expect(p.dragging).toBe(true);
    p.release();
    expect(p.dragging).toBe(false);
  });

  it("hit is the distance from the point", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker", init: [200, 200] });
    expect(p.hit(230, 240)).toBeCloseTo(50, 6);
  });

  it("the proxy is a 2D handle slider", () => {
    const p = createPoint(fakeSheet(), { bounds, label: "Walker", init: [300, 200] });
    expect(p.proxy.getAttribute("role")).toBe("slider");
    expect(p.proxy.getAttribute("aria-roledescription")).toBe("2D handle");
    expect(p.proxy.getAttribute("aria-valuetext")).toBe("300, 200");
  });
});

describe("createChoice", () => {
  const options = [
    { id: "light", label: "Light weight", at: [200, 800] as [number, number] },
    { id: "middle", label: "Middle weight", at: [300, 800] as [number, number] },
    { id: "heavy", label: "Heavy weight", at: [400, 800] as [number, number] },
  ];

  it("starts on the first option and marks it checked", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    expect(c.value).toBe("light");
    const radios = c.proxy.querySelectorAll('[role="radio"]');
    expect(radios.length).toBe(3);
    expect(radios[0].getAttribute("aria-checked")).toBe("true");
    expect(radios[1].getAttribute("aria-checked")).toBe("false");
    expect(c.proxy.getAttribute("role")).toBe("radiogroup");
  });

  it("arrows move the choice and stop at the ends", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    const e = key(c.proxy, "ArrowRight");
    expect(c.value).toBe("middle");
    expect(e.defaultPrevented).toBe(true);
    expect(c.proxy.querySelectorAll('[role="radio"]')[1].getAttribute("aria-checked")).toBe("true");
    key(c.proxy, "End");
    key(c.proxy, "ArrowRight");
    expect(c.value).toBe("heavy");
    key(c.proxy, "Home");
    key(c.proxy, "ArrowLeft");
    expect(c.value).toBe("light");
  });

  it("a press picks the nearest option within reach", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    c.press(395, 810);
    expect(c.value).toBe("heavy");
    c.release();
    c.press(700, 100);
    expect(c.value).toBe("heavy");
  });

  it("hit is the distance to the nearest option", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    expect(c.hit(300, 830)).toBeCloseTo(30, 6);
  });

  it("set() refuses an unknown id", () => {
    const c = createChoice(fakeSheet(), { options, label: "Weight" });
    expect(() => c.set("feather")).toThrow(TypeError);
  });
});
```

## Steps

1. Create the test file exactly as above. Run the check: it fails.
2. Write `point.js`, then `choice.js` (each about 80–120 lines).
3. Run the check until it passes. Then write the report.

CHECK: npx vitest run src/viz/plate/controls && npx tsc --noEmit -p . && npx eslint src/viz/plate/controls
COMMIT: feat(kit): a point dragged in a box, and a choice between drawn things
