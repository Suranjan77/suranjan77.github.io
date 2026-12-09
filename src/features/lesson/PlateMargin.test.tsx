// @vitest-environment jsdom
/**
 * PlateMargin — the plate's teaching margin.
 *
 * The margin is "inside the plate": the observation log lists every
 * observation by title, the challenge carries the ✓/→ met state, the live
 * notes are written as script marginalia, and the codex ("Explanation of the
 * Plate") carries the checkable claims. The codex must be in the HTML without
 * the client hydrating — the no-JS / search guarantee — so it is also asserted
 * through renderToStaticMarkup.
 *
 * Every input is a prop (the component is purely presentational): the tests
 * drive it with plain props and a setStep spy — no LessonContext fixture.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import type { LessonStep } from "@/content/curriculum";
import PlateMargin from "./PlateMargin";

const steps: readonly LessonStep[] = [
  {
    title: "The cube turns",
    prompt: "Turn the cube inside-out: bring det A below zero.",
    observe: "A wash appears where the solid turned inside out.",
    claim: "Bring det A below zero and the cube turns inside-out.",
  },
  {
    title: "The cube flattens",
    prompt: "Flatten the cube: bring det A to zero.",
    observe: "The solid is pressed onto a sheet; no second matrix lifts it back.",
    claim: "Bring det A to zero and the cube flattens onto the sheet.",
  },
];
const notes = ["det A crossed zero — the cube is inside-out."];
const setStep = vi.fn();

describe("PlateMargin", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    setStep.mockClear();
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
  });

  function render(status: { met: boolean; notes: readonly string[] }, step = 0) {
    act(() => {
      root.render(<PlateMargin steps={steps} status={status} step={step} setStep={setStep} />);
    });
  }

  const text = (selector: string) => container.querySelector(selector)?.textContent ?? "";

  it("lists every observation in the log, by title", () => {
    render({ met: true, notes: [] });
    expect(text('[aria-label="Observation log"]')).toContain("The cube turns");
    expect(text('[aria-label="Observation log"]')).toContain("The cube flattens");
  });

  it("marks the met step's challenge with a ✓, and the unmet one without", () => {
    render({ met: true, notes: [] });
    expect(text('[aria-label="Observation log"]')).toContain("✓");
    render({ met: false, notes: [] });
    expect(text('[aria-label="Observation log"]')).not.toContain("✓");
  });

  it("hands every move to the lesson: dots jump to an observation, Back/Next step by one", () => {
    // The dots jump straight to an observation.
    render({ met: false, notes: [] }, 0);
    const dots = container.querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="Observations"] button');
    expect(dots).toHaveLength(steps.length);
    act(() => { dots[1].click(); });
    expect(setStep).toHaveBeenLastCalledWith(1);

    // Back steps one observation back — and is disabled at the first observation.
    render({ met: false, notes: [] }, 1);
    const [back] = container.querySelectorAll<HTMLButtonElement>(".hud-step-button");
    expect(back.disabled).toBe(false);
    act(() => { back.click(); });
    expect(setStep).toHaveBeenLastCalledWith(0);
    render({ met: false, notes: [] }, 0);
    expect(container.querySelectorAll<HTMLButtonElement>(".hud-step-button")[0].disabled).toBe(true);

    // Next steps one observation forward — and is disabled at the last observation.
    render({ met: false, notes: [] }, 0);
    const next = container.querySelectorAll<HTMLButtonElement>(".hud-step-button")[1];
    expect(next.disabled).toBe(false);
    act(() => { next.click(); });
    expect(setStep).toHaveBeenLastCalledWith(1);
    render({ met: false, notes: [] }, steps.length - 1);
    expect(container.querySelectorAll<HTMLButtonElement>(".hud-step-button")[1].disabled).toBe(true);
  });

  it("writes the live note as script marginalia", () => {
    render({ met: true, notes });
    const marginalia = container.querySelector<HTMLElement>('[aria-label="Live notes"]');
    expect(marginalia).not.toBeNull();
    expect(marginalia!.textContent).toContain(notes[0]);
    expect(marginalia!.style.fontFamily).toContain("Pinyon Script");
  });

  it("carries every claim in the codex region", () => {
    render({ met: true, notes: [] });
    expect(text('[aria-label="Explanation of the Plate"]')).toContain(steps[0].claim);
    expect(text('[aria-label="Explanation of the Plate"]')).toContain(steps[1].claim);
  });

  it("renders the codex server-side — the no-JS / search guarantee", () => {
    const html = renderToStaticMarkup(<PlateMargin steps={steps} status={{ met: true, notes }} step={0} setStep={() => {}} />);
    expect(html).toContain("Explanation of the Plate");
    expect(html).toContain(steps[0].title);
    expect(html).toContain(steps[0].claim);
    expect(html).toContain(notes[0]);
  });
});
