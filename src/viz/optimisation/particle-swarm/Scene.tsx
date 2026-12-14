"use client";

/**
 * ParticleSwarmScene — the frame, not the pictures: a frozen dusk-fields layout over the
 * 1920 × 1080 sheet, the design's four controls wired into one state seen three ways
 * (momentum lever = w on its rail, call horn = c₂ on its dial, flight path = the flock's
 * sixty flights, bird loupe = which bird to inspect), the every-arrival START contract,
 * and the settled poll. The fields, birds, flags, lantern, ledger and controls' pictures
 * are drawn by the cards after this one. Never reads host.pull — its own path handles
 * carry the reader's hand.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial, createPathHandle } from "@/viz/plate/controls/index.js";
import { FLAG_RADIUS, START, checkMet, type Seen } from "./checks";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_SEED, tracePso } from "./model";
import { buildFields, type FieldsRender } from "./draw-fields";
import { buildBirdsInk } from "./draw-birds";
import { buildFlagsInk } from "./draw-flags";
import { buildSteeple, type SteepleRender } from "./draw-steeple";
import { buildControlsInk, type ControlsDrawResult } from "./draw-controls";
import { buildLedgerInk } from "./draw-ledger";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. O34–O39 draw against these (extend here if a
 *  figure needs more). */
export const LAYOUT = {
  border: [70, 44, 1850, 1016] as readonly [number, number, number, number],
  head: [120, 84] as readonly [number, number],
  fields: [140, 145, 1420, 925] as readonly [number, number, number, number],
  speedRule: [140, 125, 540, 137] as readonly [number, number, number, number],
  steeple: [1600, 200] as readonly [number, number],
  lever: [1510, 420, 1510, 620] as readonly [number, number, number, number], // y 620 = 0.2, y 420 = 1.2
  horn: [1680, 520, 64] as readonly [number, number, number],                 // dial centre & radius
  c1Tablet: [1580, 640, 1740, 678] as readonly [number, number, number, number],
  ledger: [1500, 700, 1820, 868] as readonly [number, number, number, number],
  flightTrack: [140, 962, 920, 962] as readonly [number, number, number, number],
  captionBox: [960, 992, 500, 32] as readonly [number, number, number, number],
  legend: [1500, 882, 320, 98] as readonly [number, number, number, number],
} as const;

/** The model space is x ∈ [−2.5, 2.5], y ∈ [−2.1, 2.1] (y-up); the field band on the sheet
 *  is [140, 120]–[1420, 980] (y-down), so fieldY flips the sign of the climb. */
export const fieldX = (x: number): number => 140 + ((x + 2.5) / 5.0) * 1280;
export const fieldY = (y: number): number => 925 - ((y + 2.1) / 4.2) * 780;

const freshSeen = (): Seen => ({ flown: false, tuned: false });

export default function ParticleSwarmScene() {
  const lesson = useMemo(() => findLesson("particle-swarm"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage keys its mount effect on
  // the mount's identity, and a remount would lose the reader's place mid-story.
  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let ink: B.Ink | null = null;
    let seen = freshSeen();
    let ctrl = { w: START[0].w, c2: START[0].c2 };
    // auto guards the programmatic writes (the registration feed and every arrival) so they
    // never raise a seen flag — only the reader's hand counts.
    let auto = true;
    let settled = true;

    // The trace of the whole flight: only w and c₂ change it, so it is cached and recomputed
    // when either moves; flight merely indexes into its frames.
    let trace = tracePso(PSO_COUNT, PSO_FLIGHTS, ctrl.w, PSO_C1, ctrl.c2, PSO_SEED);

    const lever = createPathHandle(host.sheet, {
      path: (p: number) => [LAYOUT.lever[0], 620 - p * 200],
      label: "momentum lever",
      valueText: (p: number) => `momentum ${(0.2 + p * 1.0).toFixed(2)}`,
      init: (START[0].w - 0.2) / 1.0,
      play: false,
      draw: false, // the lever is drawn by the frame cards
    });
    const horn = createDial(host.sheet, {
      centre: [LAYOUT.horn[0], LAYOUT.horn[1]],
      radius: LAYOUT.horn[2],
      min: 0.5,
      max: 2.8,
      from: (-3 * Math.PI) / 4,
      to: (3 * Math.PI) / 4,
      label: "call horn",
      valueText: (v: number) => `call horn ${v.toFixed(1)}`,
      init: START[0].c2,
      draw: false, // the horn is drawn by the frame cards
    });
    const flights = createPathHandle(host.sheet, {
      path: (p: number) => [140 + p * 780, 962],
      label: "flight progress",
      valueText: (p: number) => `flight ${Math.round(p * PSO_FLIGHTS)} of ${PSO_FLIGHTS}`,
      init: START[0].flight / PSO_FLIGHTS,
      play: true,
      draw: true, // the flight path carries its own surveyor's mark for now
    });
    const loupe = createChoice(host.sheet, {
      label: "inspect bird",
      options: [
        { id: "none", label: "all birds", at: [1456, 150] },
        ...Array.from({ length: PSO_COUNT }, (_, idx) => ({
          id: `bird-${idx}`,
          label: `bird ${idx + 1}`,
          at: [fieldX(0), fieldY(0)] as readonly [number, number],
        })),
      ],
      init: "none",
      draw: false, // the loupe ring is drawn by the birds card
    });

    const flightOf = () => Math.max(0, Math.min(PSO_FLIGHTS, Math.round(flights.value * PSO_FLIGHTS)));

    // The birds' and flags' pictures — keyed on the flight index and the two pulls (rounded to
    // what the controls can actually express) and the loupe's pick: a rebuild happens only
    // when the drawing would change, never per spring frame at rest. The flags ride under the
    // birds, with the selected bird's last two flights as its loupe trail.
    let fInk: B.Ink | null = null;
    let bInk: B.Ink | null = null;
    let sRender: SteepleRender | null = null;
    let cRender: ControlsDrawResult | null = null;
    let lInk: B.Ink | null = null;
    let controlsKey = "";
    let birdsKey = "";
    const recutFlock = () => {
      const flight = flightOf();
      const key = `${flight}|${Math.round(ctrl.w * 100)}|${Math.round(ctrl.c2 * 100)}|${loupe.value}`;
      if (key === birdsKey) return;
      birdsKey = key;
      const active = typeof loupe.value === "string" && loupe.value.startsWith("bird-")
        ? Number(loupe.value.slice(5))
        : null;
      const frame = trace.frames[flight];
      fInk = buildFlagsInk(frame, trace.frames.slice(Math.max(0, flight - 2), flight), fieldX, fieldY, active);
      fInk.build();
      bInk = buildBirdsInk(frame.particles, fieldX, fieldY, LAYOUT.speedRule, active);
      bInk.build();
      // The sweep ledger's rows darken as the flight advances; rebuilt whenever the frame or
      // the pulls change (trace.history depends on both).
      lInk = buildLedgerInk(trace.history, flight, LAYOUT.ledger);
      lInk.build();
      // The lantern aims at the flock's best find; the bell rings only on record flights.
      sRender = buildSteeple({
        steepleAt: LAYOUT.steeple,
        targetX: fieldX(frame.gx),
        targetY: fieldY(frame.gy),
        bellRung: trace.improvements.includes(flight),
      });
      sRender.ink.build();
      // The controls' pictures — keyed on the two pulls only: the lever slot and horn dial
      // move with w and c₂, never with flight or the loupe.
      const ck = `${Math.round(ctrl.w * 100)}|${Math.round(ctrl.c2 * 100)}`;
      if (ck !== controlsKey) {
        controlsKey = ck;
        cRender = buildControlsInk({
          leverRect: LAYOUT.lever,
          hornDial: LAYOUT.horn,
          c1Rect: LAYOUT.c1Tablet,
          w: ctrl.w,
          c2: ctrl.c2,
        });
        cRender.ink.build();
      }
    };

    const describeNow = () => {
      const state = trace.frames[flightOf()];
      const gathered = state.particles.filter(
        (p) => Math.hypot(p.px - state.gx, p.py - state.gy) <= FLAG_RADIUS,
      ).length;
      host.describe(
        `flight ${flightOf()}: momentum ${ctrl.w.toFixed(2)}, horn ${ctrl.c2.toFixed(1)} — ` +
        `lantern at depth ${state.gLoss.toFixed(2)}, ${gathered} birds within a wingspan of it`,
      );
    };

    const feed = () => {
      recutFlock();
      host.report({
        met: checkMet({ step: host.step, controls: { w: ctrl.w, c2: ctrl.c2, flight: flightOf() }, settled, seen }),
        notes: [],
      });
      describeNow();
    };

    // The watchers: read the hand's value off the control, write the shared state, recount the
    // trace when a pull changes, and feed. Only the reader's hand raises a seen flag.
    const watchLever = (p: number) => {
      if (!auto) {
        ctrl.w = 0.2 + p * 1.0;
        seen.tuned = true;
        trace = tracePso(PSO_COUNT, PSO_FLIGHTS, ctrl.w, PSO_C1, ctrl.c2, PSO_SEED);
      }
      feed();
    };
    const watchHorn = (v: number) => {
      if (!auto) {
        ctrl.c2 = v;
        seen.tuned = true;
        trace = tracePso(PSO_COUNT, PSO_FLIGHTS, ctrl.w, PSO_C1, ctrl.c2, PSO_SEED);
      }
      feed();
    };
    const watchFlights = () => {
      if (!auto) seen.flown = true;
      feed();
    };
    // The loupe carries no state of its own here: choice.select already invalidates on every
    // pick, and the birds card (O35) reads loupe.value directly when it draws the ring.
    const watchLoupe = () => { host.sheet.invalidate(); };

    // Tab order is the overlay's DOM order, and the design names it: lever → horn → flights → loupe.
    host.controls.add(lever); lever.onChange(watchLever);
    host.controls.add(horn); horn.onChange(watchHorn);
    host.controls.add(flights); flights.onChange(watchFlights);
    host.controls.add(loupe); loupe.onChange(watchLoupe);

    // Every arrival resets the flags before any write, so an arrival never counts as a hand,
    // and writes START into every view of the state: the lever mid-rail, the horn at its
    // detent, the flight path back to zero. A deep link to any step lands on the design's numbers.
    host.onStep((step) => {
      const start = START[step] ?? START[0];
      seen = freshSeen();
      auto = true;
      ctrl = { w: start.w, c2: start.c2 };
      trace = tracePso(PSO_COUNT, PSO_FLIGHTS, ctrl.w, PSO_C1, ctrl.c2, PSO_SEED);
      lever.set((start.w - 0.2) / 1.0, true);
      horn.set(start.c2, true);
      flights.set(start.flight / PSO_FLIGHTS, true);
      loupe.set("none");
      auto = false;
      feed();
    });

    // Settled: no hand is on a control and every spring sits on its target. Springs snap
    // silently below 1e-4 with no emit, so the poll reads value and target directly each
    // frame; returning false keeps the poll itself from holding the loop awake — every state
    // change invalidates, which wakes the loop anyway.
    const atRest = (h: { value: number; target: number; dragging: boolean }) =>
      !h.dragging && Math.abs(h.value - h.target) < 1e-9;
    host.sheet.onFrame(() => {
      const s = atRest(lever) && atRest(horn) && atRest(flights);
      if (s !== settled) { settled = s; feed(); }
      return false;
    });

    // Cut inside the mount: createSheet runs its build before the mount lands, so a scene
    // that waits for build() draws nothing until an orientation flip. The hedged fields are
    // static across flights and control moves — cut once with the border, never per frame.
    let fields: FieldsRender | null = null;
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, [...LAYOUT.border]);
      ink.instant("main");
      ink.build();
      fields = buildFields({ rect: LAYOUT.fields });
      fields.ink.build();
    };
    cut();
    host.legend(LAYOUT.legend);
    host.ready();
    return {
      build() { cut(); },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        fields?.wash.draw(ctx, Infinity); // the warm stain sits under the grain hachure
        fields?.ink.draw(ctx, Infinity);  // hedged fields, dividers and contour hachure
        sRender?.wash.draw(ctx, Infinity); // the lantern beam falls over the fields…
        fInk?.draw(ctx, Infinity);        // personal flags and tethers ride under the birds
        bInk?.draw(ctx, Infinity);        // the twenty-four birds ride over the fields
        sRender?.ink.draw(ctx, Infinity); // …and the steeple stands clear over the flock
        cRender?.ink.draw(ctx, Infinity); // lever slot, horn dial and the fixed c₁ tablet
        lInk?.draw(ctx, Infinity);        // the sweep ledger rows at the ledger's corner
        engraveText(ctx, "Sweep ledger", (LAYOUT.ledger[0] + LAYOUT.ledger[2]) / 2, LAYOUT.ledger[1] - 10, { font: FONTS.roman, size: 14 });
        engraveText(
          ctx,
          `Flight ${flightOf()} · best depth ${trace.history[flightOf()].toFixed(3)}`,
          (LAYOUT.ledger[0] + LAYOUT.ledger[2]) / 2,
          LAYOUT.ledger[3] + 16,
          { font: FONTS.roman, size: 11 },
        );
        engraveText(ctx, "Momentum w", LAYOUT.lever[0], 402, { font: FONTS.roman, size: 12 });
        engraveText(ctx, "1.2", 1546, 424, { font: FONTS.roman, size: 10 });
        engraveText(ctx, "0.2", 1546, 626, { font: FONTS.roman, size: 10 });
        engraveText(ctx, "Call horn c₂", LAYOUT.horn[0], 610, { font: FONTS.roman, size: 12 });
        engraveText(ctx, "0.5", 1608, 462, { font: FONTS.roman, size: 10 });
        engraveText(ctx, "2.8", 1608, 588, { font: FONTS.roman, size: 10 });
        engraveText(ctx, "Personal pull c₁ = 1.2", (LAYOUT.c1Tablet[0] + LAYOUT.c1Tablet[2]) / 2, 664, { font: FONTS.roman, size: 12 });
        engraveText(ctx, "Max speed 0.65", LAYOUT.speedRule[0] + 190, 112, { font: FONTS.roman, size: 12 });
        engraveText(ctx, "PARTICLE SWARM OPTIMISATION", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 26, weight: 600, track: 0.12, align: "left" });
        engraveText(ctx, "How does a flock find the lowest valley?", LAYOUT.head[0], LAYOUT.head[1] + 24, { font: FONTS.roman, size: 17, italic: true, weight: 400, align: "left" });
        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Particle swarm optimisation" steps={steps} />;
}