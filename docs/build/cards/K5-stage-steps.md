# Card K5: steps without the ruler

Owner: qwen. Depends on: K4.

## Goal

Today every lesson gets a ruler along the bottom, and the ruler *is* the step control.
After this card:

- a lesson gets the registry from K1 (`host.controls`) and places its own controls;
- the ruler is only made if the scene asks for `host.pull`. The nine finished lessons do,
  so they keep working unchanged.

Steps still live in the lesson (`?step=N`, Back/Next, ← → on the page).

## Read

- `src/viz/plate/PlateStage.tsx` (all 338 lines; you change it).
- `src/viz/plate/PlateStage.test.tsx` lines 1–110 and 150–180.
- `src/viz/plate/controls/index.js`.

## Files

- Modify: `src/viz/plate/PlateStage.tsx`
- Modify: `src/viz/plate/PlateStage.test.tsx`
- Modify: `src/viz/plate/host.ts`

## Interface

On `PlateHost` (in `PlateStage.tsx`):

- `readonly controls`: the K1 registry, `createControls(sheet, overlay)`, made right
  after `createSheet` resolves and before `mount(host)`. Each frame, draw it right after
  the scene (`controls.draw(ctx)`), before the ruler. Dispose it in the cleanup.
- `readonly pull`: becomes a **getter**. On first read it makes today's ruler, the same
  `createPull(...)` call with the same `pull.onChange` binding to the steps. It stores the
  ruler in `pullRef` and returns it. Later reads return the same ruler. Change the
  ruler's `valueText` to `` `Step ${i + 1} of ${n}${title ? `: ${title}` : ""}` ``.
- `setStep(n)`: if the ruler exists, `pull.set(toState(n, stepCount))` as today.
  Otherwise call `live.current.setStep?.(n)`.

Without a ruler, the scene's step listeners must still hear every step change. In the
`useEffect` on `[step, steps]`:

- if there is no ruler and `step !== lastIndex`, set `lastIndex = step` and call every
  listener with `step`;
- keep `lastIndex` in a ref so the effect and the sheet's `.then` share it.

`window.sketch` (`sheet.hook`):

- `set(p)`: with a ruler, `pull.set(p)` as today. Otherwise
  `live.current.setStep?.(toIndex(p, stepCount))`. Then `sheet.invalidate()`.
- `get()`: with a ruler, `pull.value`. Otherwise `toState(live.current.step, live.current.stepCount)`.

Fallback text, in plain words:

- the `nogl` div: `This lesson needs WebGL 2. The explanation still describes it.`
- the failed div: `The explanation still describes it.`

In `host.ts`, update the comment on `StageHost`. It should say that `PlateHost` adds the
sheet, the controls, the caption and, for lessons not yet redesigned, the ruler.

## Tests

**Existing tests in `PlateStage.test.tsx` that test the ruler need their mount to ask for
it.** Change only the mount in these six tests, adding `h.pull.onChange(() => {});` (or
`host.pull.onChange(() => {});`) before `ready()`:

- "reports the pull's state to the lesson as a step index (0.5 of 6 steps → 3)"
- "labels the ink canvas as a slider carrying the plate's name"
- "operates the pull from the keyboard, with full parity (arrows step 0.04)"
- "moves the pull to the lesson's step: setStep(3) on a 6-step lesson parks the pull at 3/5"
- "A1: Back/Next (a provider step change 0→2) springs the pull to 0.4 and tells each scene listener once"
- "E2: the slider carries aria-valuetext naming the observation". Also change its expected
  text to `"Step 3 of 6: Volume is the determinant"`.

Change nothing else in the existing tests.

**New tests** (copy exactly, appended inside the `describe("PlateStage", ...)` block). Add
`import { createPathHandle } from "./controls/index.js";` to the imports.

```tsx
  // --- K5: steps without the ruler -------------------------------------------------------------
  const handle = (h: PlateHost) => createPathHandle(h.sheet, { path: (p: number) => [100 + 800 * p, 500], label: "Prevalence" });

  it("K5: a scene that never reads host.pull gets no ruler", async () => {
    await render((h) => { h.ready(); }, "Town");
    expect(document.querySelector('[data-layer="ink"]')!.getAttribute("role")).toBeNull();
    expect(document.querySelector('[role="slider"]')).toBeNull();
  });

  it("K5: host.controls exists at mount, and a control's proxy goes in the overlay", async () => {
    await render((h) => { h.controls.add(handle(h)); h.ready(); }, "Town");
    expect(document.querySelector('[data-layer="overlay"] [role="slider"]')?.getAttribute("aria-label")).toBe("Prevalence");
  });

  it("K5: arrow keys on a control do not change the lesson step", async () => {
    const setStep = vi.fn();
    await render((h) => { h.controls.add(handle(h)); h.ready(); }, "Town", { setStep });
    const proxy = document.querySelector<HTMLElement>('[data-layer="overlay"] [role="slider"]')!;
    act(() => { proxy.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })); });
    expect(setStep).not.toHaveBeenCalled();
  });

  it("K5: without a ruler, window.sketch drives the steps", async () => {
    const setStep = vi.fn();
    await render((h) => { h.ready(); }, "Town", { stepCount: 4, setStep });
    act(() => { (window as unknown as { sketch: Sketch }).sketch.set(1); });
    expect(setStep).toHaveBeenCalledWith(3);
  });

  it("K5: without a ruler, host.setStep asks the lesson", async () => {
    const setStep = vi.fn();
    let host: PlateHost | undefined;
    await render((h) => { host = h; h.ready(); }, "Town", { stepCount: 4, setStep });
    act(() => { host!.setStep(2); });
    expect(setStep).toHaveBeenCalledWith(2);
  });

  it("K5: a deep link to step 3 of 4 tells the scene 2 first", async () => {
    const onStep = vi.fn();
    await render((h) => { h.onStep(onStep); h.ready(); }, "Town", { step: 2, stepCount: 4 });
    expect(onStep.mock.calls[0][0]).toBe(2);
  });

  it("K5: without a ruler, a lesson step change tells each scene listener once", async () => {
    const onStep = vi.fn();
    const mount: PlateMount = (h) => { h.onStep(onStep); h.ready(); };
    await render(mount, "Town", { stepCount: 4 });
    onStep.mockClear();
    await render(mount, "Town", { step: 2, stepCount: 4 });
    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onStep).toHaveBeenCalledWith(2);
  });

  it("K5: unmounting removes the controls' proxies", async () => {
    await render((h) => { h.controls.add(handle(h)); h.ready(); }, "Town");
    act(() => { root.unmount(); });
    expect(document.querySelector('[role="slider"]')).toBeNull();
    root = createRoot(container);
  });
```

## Steps

1. Edit the six existing tests and add the new tests. Run the check: the new tests fail.
2. Change `PlateStage.tsx` in small edits, running `npx tsc --noEmit -p .` after each:
   - make the registry;
   - make the ruler lazy;
   - make `setStep` and the hook work without a ruler;
   - notify listeners in the step effect;
   - change the fallback text.
3. Edit the comment in `host.ts`.
4. Run the check until it passes. Then write the report.

CHECK: npx vitest run src/viz/plate && npx tsc --noEmit -p . && npx eslint src/viz/plate
COMMIT: feat(kit): steps no longer need the ruler; lessons place their own controls
