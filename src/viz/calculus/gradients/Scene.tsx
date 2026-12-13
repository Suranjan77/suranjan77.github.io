"use client";

/**
 * Gradients — the hachured survey map and the walker's compass.
 *
 * The hill country in hachures and contours, the brass pin with its compass box and
 * sighting arm, the two axis slice strips under the map, the climb ledger with its plumb
 * and signed staff, and the contour-crossing witness inset.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createPoint, createDial } from "@/viz/plate/controls/index.js";
import { REACH, START, checkMet, type Seen } from "./checks";
import { WINDOW, climb, contourLevels, f, grad, type Pt } from "./model";
import { armCut, drawArm } from "./draw-arm";
import { drawInstrument, instrumentCut } from "./draw-instrument";
import { drawLedger, ledgerCut } from "./draw-ledger";
import { CONTOUR_STEP, drawBenchmarks, drawContours, drawHachures, PIT, SUMMIT } from "./draw-map";
import { drawStrips } from "./draw-strips";
import { drawWitness } from "./draw-witness";
import { SHEET, fromSheet, toSheet } from "./sheet";
import { B, borderInk, engraveText, FONTS, writeScript } from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. Every figure card draws against these. */
export const LAYOUT = {
  border: [70, 44, 1850, 1036],       // the plate's outer frame (corners)
  head: [960, 100],                   // running head "Uphill"
  mapTitle: [680, 125],               // "The hill country", above the sheet (C5)
  map: [140, 150, 1220, 860],         // the map sheet's corners (C5)
  eastStrip: [140, 885, 670, 990],    // the slice strips' corners (C6)
  northStrip: [690, 885, 1220, 990],
  ledger: [1300, 150, 1880, 640],     // the climb ledger's corners (C7)
  witness: [1300, 680, 1880, 1035],   // the contour-crossing inset's corners (C8)
  captionBox: [140, 1000, 1080, 30],  // [x,y,w,h]; the design anchors it at (140,1010)
} as const;

const PIN_LABEL = "the walker's pin on the survey map";
const ARM_LABEL = "the sighting arm round the pin";

const freshSeen = (): Seen => ({ along: 0, summit: false, pit: false, maxClimb: false, minClimb: false });
const fmt2 = (n: number): string => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);

export default function GradientsScene() {
  const lesson = useMemo(() => findLesson("gradients"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage's mount effect keys
  // on the mount's identity, and a remount would lose the pin mid-story.
  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let ink: B.Ink | null = null;
    // What the scene has watched since the step began; C2 pins the tolerances.
    let seen = freshSeen();

    // The pin: the window's sheet rect — y exactly 150..860, x inset ~1.4 px each side.
    const pin = createPoint(host.sheet, {
      bounds: [
        SHEET.cx + WINDOW.x0 * SHEET.scale, SHEET.cy - WINDOW.y1 * SHEET.scale,
        SHEET.cx + WINDOW.x1 * SHEET.scale, SHEET.cy - WINDOW.y0 * SHEET.scale,
      ],
      label: PIN_LABEL,
      valueText: (w: readonly [number, number]) => {
        const p = fromSheet(w);
        const g = grad(p.x, p.y);
        return `the pin: ${Math.round(p.x * 100)} east, ${Math.round(p.y * 100)} north; steepness ${Math.hypot(g[0], g[1]).toFixed(2)}`;
      },
      init: toSheet(START[0].pin),
      draw: false, // C9 draws the brass pin and its compass box
    });

    // The arm rides the pin: one shared centre array, updated in place on every move.
    const armCentre: [number, number] = [...toSheet(START[0].pin)];
    const arm = createDial(host.sheet, {
      centre: armCentre,
      radius: 90,
      min: -180,
      max: 180,
      from: -Math.PI,
      to: Math.PI, // a full turn; degrees grow clockwise on the sheet (canvas sense)
      label: ARM_LABEL,
      step: 2, // the design's swings: arrows in 2° steps
      valueText: (v: number) => {
        const p = fromSheet(armCentre);
        const a = (v * Math.PI) / 180;
        const c = climb(p.x, p.y, [Math.cos(a), -Math.sin(a)]); // math direction flips y
        return `the sighting arm: ${v} degrees; the climb along it is ${c.toFixed(2)}`;
      },
      init: 0,
      draw: false, // C9 draws the sighting arm itself
    });

    // Tab order is the overlay's DOM order, and the design names it: pin, then arm.
    host.controls.add(pin);
    host.controls.add(arm);

    // The design asks for `[` and `]` to swing the arm too; dial.js answers arrows alone.
    // These listeners die with the proxy when the stage cleans up.
    const onBracket = (event: Event) => {
      const key = (event as KeyboardEvent).key;
      if (key !== "[" && key !== "]") return;
      event.preventDefault();
      arm.set(arm.target + (key === "]" ? 2 : -2));
    };
    arm.proxy.addEventListener("keydown", onBracket);

    // The two slice strips and their voice: the ground cut through the pin along each axis.
    // Every pin move recuts them — they are the pin's own cross-sections — so they live
    // outside cut(), like the map ink, and an orientation flip leaves their world
    // coordinates untouched. The div mirrors the engraved slopes for a screen reader:
    // announced when the words change, never re-spoken (P9's rule).
    let strips = new B.Ink();
    const recutStrips = (p: Pt) => {
      strips = new B.Ink();
      drawStrips(strips, p, LAYOUT.eastStrip, LAYOUT.northStrip);
      strips.build();
    };
    const stripsLive = document.createElement("div");
    stripsLive.className = "sr-only plate-strips";
    stripsLive.setAttribute("aria-live", "polite");
    host.overlay.appendChild(stripsLive);

    // The climb ledger: a plumb whose depth reads steepness, and a signed staff whose sliding
    // mark reads the climb along the sighting arm. Every pin move and every arm swing recuts
    // it — the mark rides the arm even on flat ground, where watchArm's gate would skip it —
    // so it lives outside cut(), like the map and strips ink, untouched by an orientation flip.
    // No voice div of its own: C4's two aria-valuetexts already speak steepness (the pin) and
    // the climb (the arm); a third live region would say every keypress twice.
    let ledger = new B.Ink();
    const recutLedger = () => {
      ledger = new B.Ink();
      drawLedger(ledger, LAYOUT.ledger, fromSheet(pin.value), arm.value);
      ledger.build();
    };

    // The hill country's contours, computed once: the map below draws them whole at mount and
    // the witness clips from these same static loops on every pin move. Ground does not change
    // under a walk — one computation feeds both boards.
    const levels = contourLevels(CONTOUR_STEP);

    // The contour-crossing witness: a magnified inset round the pin, contour and needle drawn
    // large, their right angle squared like a surveyor's corner mark. Only the pin recuts it —
    // the arm swings change nothing here, for the needle is ∇f and not the arm — so it lives
    // outside cut(), like the map, strips and ledger ink. No voice div: the design's live-text
    // list names the strips and the ledger (calculus.md 76), and C4's two valuetexts already
    // speak every figure aloud.
    let witness = new B.Ink();
    const recutWitness = () => {
      witness = new B.Ink();
      drawWitness(witness, LAYOUT.witness, fromSheet(pin.value), levels);
      witness.build();
    };

    // The brass pin's compass and its sighting arm. Only the pin recuts the instrument — the arm
    // swings change nothing there, for the needle is ∇f and not the arm — while the arm recuts on
    // both movers, since a pin move carries its centre. No voice div: C4's two valuetexts already
    // speak the pin's coordinates, steepness and the arm's climb aloud (calculus.md 76).
    let pinInk = new B.Ink();
    const recutInstrument = () => {
      pinInk = new B.Ink();
      drawInstrument(pinInk, fromSheet(pin.value));
      pinInk.build();
    };
    let armInk = new B.Ink();
    const recutArm = () => {
      armInk = new B.Ink();
      drawArm(armInk, armCut(LAYOUT.map, fromSheet(pin.value), arm.value));
      armInk.build();
    };

    // The watching C2's gates read. REACH for both benchmarks; a contour stretch is
    // height held within 0.05 of a multiple of 0.5 while the pin travels 0.25 from the
    // anchor — leaving the band clears it; a swing within 2° of the needle sets maxClimb,
    // of its opposite minClimb; on flat ground there is no needle direction to find.
    let anchor: Pt | null = null;
    const watchPin = (w: readonly [number, number]) => {
      armCentre[0] = w[0];
      armCentre[1] = w[1];
      arm.place();
      const p = fromSheet(w);
      recutStrips(p); // the strips are the pin's own cross-sections — every move redraws them
      recutLedger();  // the plumb and the mark ride the pin too — the arm holds its angle
      recutWitness(); // the magnifier centres on the pin — the crossing it stands on comes to glass
      recutInstrument(); // the compass rides the pin — its needle is ∇f, which a move changes
      recutArm();        // the arm's centre rides too; watchArm re-fires with the same values — a harmless double recut, as C7 established
      if (Math.hypot(p.x - 1, p.y + 1) <= REACH) seen.summit = true;
      if (Math.hypot(p.x + 1, p.y - 1) <= REACH) seen.pit = true;
      const h = f(p.x, p.y);
      const near = Math.round(h / 0.5) * 0.5;
      if (Math.abs(h - near) <= 0.05) {
        if (!anchor) anchor = p;
        else if (Math.hypot(p.x - anchor.x, p.y - anchor.y) >= 0.25) { seen.along += 1; anchor = p; }
      } else anchor = null;
    };
    const watchArm = () => {
      recutLedger(); // the mark rides the swing even on flat ground — before the gate below
      recutArm();    // the rule and its tip figure ride the swing everywhere — before the gate
      const p = fromSheet(pin.value);
      const g = grad(p.x, p.y);
      if (Math.hypot(g[0], g[1]) < 1e-9) return; // flat ground: nothing to swing toward
      const armDeg = -arm.value; // math degrees, counterclockwise from east
      const upDeg = (Math.atan2(g[1], g[0]) * 180) / Math.PI;
      const near = (d: number) => Math.abs(((armDeg - d + 540) % 360) - 180) <= 2;
      if (near(upDeg)) seen.maxClimb = true;
      if (near(upDeg + 180)) seen.minClimb = true;
    };

    // What the lesson is told about the step. No settled flag — C2's gates read
    // positions and watched facts, not motions in flight.
    const feed = () => {
      host.report({
        met: checkMet({
          step: host.step,
          controls: { pin: fromSheet(pin.value), theta: arm.value },
          seen,
        }),
        notes: [],
      });
      // The strips' spoken slopes, recomputed on every feed and set only when the words
      // change — an arm swing that leaves the pin still says nothing new.
      const p = fromSheet(pin.value);
      const [gx, gy] = grad(p.x, p.y);
      const words = `east-west cut: slope ${fmt2(gx)} at the pin; north-south cut: slope ${fmt2(gy)} at the pin`;
      if (stripsLive.textContent !== words) stripsLive.textContent = words;
    };

    // Every arrival rewrites both controls from START (C2's contract): deep links land
    // fully on the design's state. seen and the anchor reset before the writes, so an
    // arrival never counts as a walk.
    host.onStep((step) => {
      seen = freshSeen();
      anchor = null;
      pin.set(toSheet(START[step].pin));
      arm.set(START[step].theta);
      feed();
    });
    pin.onChange(watchPin);
    arm.onChange(watchArm);
    pin.onChange(feed); // fires once now, then on every move
    arm.onChange(feed);

    // Cut inside the mount: createSheet runs its build before the mount lands, so
    // a scene that waits for build() draws nothing until an orientation flip.
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, [...LAYOUT.border]);
      ink.instant("main");
      ink.build();
    };
    cut();

    // The hill country: cut once at mount, never recut — the map does not depend on the
    // pin, the arm or the step, so orientation flips leave it untouched.
    const mapInk = new B.Ink();
    drawHachures(mapInk);
    drawContours(mapInk, levels); // the same static loops the witness clips from
    drawBenchmarks(mapInk);
    mapInk.build();

    host.captionBox(LAYOUT.captionBox, "left");
    host.ready();
    return {
      build() { cut(); },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        mapInk.draw(ctx, Infinity); // the hill country stands still — cut once at mount
        armInk.draw(ctx, Infinity); // recut with every swing and pin move — whole, never grown
        pinInk.draw(ctx, Infinity); // recut with every pin move — the compass rides the pin
        // The face's two lines on the box and the arm's tip figure: one fresh cut of each per
        // frame — recomputed like C7's ledger letters, never stale against the ink. Both modules
        // prove track 0 (engraveText adds track·size per character; 0.06 breaks both fits).
        const ic = instrumentCut(fromSheet(pin.value));
        engraveText(ctx, ic.face.coords, ic.center[0], ic.face.baselineYs[0], { font: FONTS.roman, size: 12, weight: 500 });
        engraveText(ctx, ic.face.steepness, ic.center[0], ic.face.baselineYs[1], { font: FONTS.roman, size: 12, weight: 500 });
        const ac = armCut(LAYOUT.map, fromSheet(pin.value), arm.value);
        if (ac.label) engraveText(ctx, ac.label.text, ac.label.x, ac.label.y, { font: FONTS.roman, size: 16, weight: 500 });
        engraveText(ctx, "Uphill", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        engraveText(ctx, "The hill country", LAYOUT.mapTitle[0], LAYOUT.mapTitle[1], { font: FONTS.roman, size: 20, track: 0.06 });
        const [sx, sy] = toSheet(SUMMIT); // (924.83, 749.83) — the summit, lower right of the sheet
        engraveText(ctx, "4", sx + 14, sy + 6, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        const [px, py] = toSheet(PIT); // (435.17, 260.17) — the pit, upper left
        engraveText(ctx, "-4", px + 14, py + 6, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        strips.draw(ctx, Infinity); // recut with every pin move — drawn whole, never grown
        const wp = fromSheet(pin.value);
        const [gx, gy] = grad(wp.x, wp.y);
        // The partials at the strips' right ends: 48 units left of each strip's edge,
        // 6 below the datum — engraved every frame, so they are live with the pin.
        engraveText(ctx, fmt2(gx), 622, 943.5, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        engraveText(ctx, fmt2(gy), 1172, 943.5, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        ledger.draw(ctx, Infinity); // recut with every pin move and arm swing — whole, never grown
        // The ledger's letters: steepness beside the bob, the staff's scale in chalk script,
        // and the brass rule under it all. One fresh ledgerCut per frame — recomputed like
        // C6's partials, never stale against the ink.
        const lc = ledgerCut(LAYOUT.ledger, fromSheet(pin.value), arm.value);
        engraveText(ctx, lc.m.toFixed(2), lc.bob[0] + 14, lc.bob[1] + 5, { font: FONTS.roman, size: 16, weight: 500, track: 0.06, align: "left" });
        for (const t of lc.ticks) writeScript(ctx, String(t.v), 1660, t.y + 5, { size: 14, align: "left" });
        engraveText(ctx, "along the contour: 0 · across it: the steepness", 1590, 615, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        witness.draw(ctx, Infinity); // recut with every pin move — the magnifier follows the pin
        engraveText(ctx, "The right angle", 1590, 715, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Gradients" steps={steps} />;
}
