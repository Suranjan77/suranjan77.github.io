# Card K6: the caption's place, the focus ring, the kit's docs

Owner: qwen. Depends on: K5.

## Goal

Three things:

- A lesson can put its caption (the step's challenge) where its picture needs it.
  Today the caption is always a band at the bottom.
- A control's hidden proxy shows a focus ring when reached by keyboard.
- The kit's README describes the new controls.

## Read

- `src/viz/plate/PlateStage.tsx` lines 103–125 (`placeLegend`, the model for this) and
  lines 214–260 (the host object).
- `src/app/(site)/site.css` lines 555–600.
- `src/viz/plate/README.md` (all).
- `src/viz/plate/controls/index.js`.

## Files

- Modify: `src/viz/plate/PlateStage.tsx`
- Modify: `src/viz/plate/PlateStage.test.tsx`
- Modify: `src/app/(site)/site.css`
- Modify: `src/viz/plate/README.md`

## Interface

On `PlateHost`, add `captionBox(rect: readonly [number, number, number, number], align?: "left" | "center" | "right")`:

- `rect` is `[x, y, w, h]` in world units, and `align` defaults to `"center"`.
- It stores the box and places the caption element (`data-layer="cap"`) at once, and
  again whenever the fit changes. Use the same key trick as `placeLegend`, and call it
  from the same place in `draw`.
- With `L = sheet.layout`, it sets the inline styles:
  - `left` = `L.ox + x·L.scale` px, `top` = `L.oy + y·L.scale` px;
  - `width` = `w·L.scale` px;
  - `right` and `bottom` = `auto`;
  - `textAlign` = `align`.
- Hold the caption element in a ref (`capRef`).
- Without a call, nothing changes: the caption keeps its band.
- On cleanup, clear the box and the inline styles.

In `site.css`, after the `.plate-overlay` rules, add:

```css
.plate-control:focus-visible { outline: 2px solid var(--plate-ink, #1c1510); outline-offset: 3px; border-radius: 50%; }
```

In `src/viz/plate/README.md`, add a section **"Controls and steps"** (about 40 lines).
Cover:

- Steps live in the lesson (`?step=N`, Back/Next). A step is a starting state plus a
  challenge. On `host.onStep(i)`, a scene sets each control to that step's start with
  `set(v, true)`, and never plays the moment for the reader.
- `host.controls` (the registry) and the five controls, with one line each:
  - `createPathHandle`, `createPoint`, `createChoice`, `createDial`, `createHold`;
  - say what each value is, and that each draws a default handle unless given `draw: false`.
- `host.captionBox(rect, align)` and `host.legend(rect)`: the scene places both.
- `host.pull`: the old ruler, made only when read. It is kept for lessons not yet
  redesigned, and new lessons don't use it.
- Remove or correct any sentence in the README that says the ruler is the step control,
  or that names fixed figure positions.

## Tests (copy exactly, appended inside `describe("PlateStage", ...)`)

```tsx
  // --- K6: the caption's place -----------------------------------------------------------------
  it("K6: captionBox moves the caption to the scene's place", async () => {
    let host: PlateHost | undefined;
    await render((h) => { host = h; h.captionBox([100, 200, 600, 60], "left"); h.ready(); }, "Town");
    const L = host!.sheet.layout as unknown as { ox: number; oy: number; scale: number };
    const cap = document.querySelector<HTMLElement>('[data-layer="cap"]')!;
    expect(parseFloat(cap.style.left)).toBeCloseTo(L.ox + 100 * L.scale, 3);
    expect(parseFloat(cap.style.top)).toBeCloseTo(L.oy + 200 * L.scale, 3);
    expect(parseFloat(cap.style.width)).toBeCloseTo(600 * L.scale, 3);
    expect(cap.style.textAlign).toBe("left");
  });

  it("K6: without captionBox the caption keeps its band", async () => {
    await render((h) => { h.ready(); }, "Town");
    expect(document.querySelector<HTMLElement>('[data-layer="cap"]')!.style.left).toBe("");
  });
```

## Steps

1. Add the tests. Run `npx vitest run src/viz/plate/PlateStage.test.tsx`: the two new tests fail.
2. Add `captionBox` to `PlateStage.tsx`. Run `npx tsc --noEmit -p .`.
3. Add the CSS rule, then write the README section.
4. Run the check until it passes. It includes a full build, which takes a few minutes.
   Then write the report.

CHECK: npx vitest run src/viz/plate && npx tsc --noEmit -p . && npx eslint src && npm run build
COMMIT: feat(kit): lessons place their caption; focus ring for controls; kit docs
