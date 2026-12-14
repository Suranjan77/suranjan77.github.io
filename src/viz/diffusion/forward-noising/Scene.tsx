"use client";

/**
 * Forward noising — the weathering rack.
 *
 * A rose window standing in an iron weathering rack, three sample beds of pinned
 * sand grains on the bench below, a century crank and dial at the rack head, a
 * brass tag ring lifting six journey-lines, and a right-margin brass ledger with
 * the linear and cosine ᾱ(t) curves, schedule selector lever and SNR dial.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import { alphaBar, type Schedule } from "@/viz/kit/math/diffusion";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial } from "@/viz/plate/controls/index.js";
import { B, FONTS, borderInk, engraveText, writeScript } from "@/viz/plate/engine/index.js";
import { START, checkMet, freshSeen, recordProgress, type CheckInputs } from "./checks";
import { drawBeds, drawBench } from "./draw-beds";
import { drawCrank, drawTagRing } from "./draw-crank";
import { drawLedgerDynamic, drawLedgerFrame, formatSnr, statusLine } from "./draw-ledger";
import { drawRack, drawWindowPane, makeWindowWash } from "./draw-window";
import {
  CLOUD_SEED,
  CLOUD_SIZE,
  ROSE_SEED,
  ROSE_SIZE,
  halfwayTime,
  makeCloud,
  makePicture,
  makeRoseWindow,
  pickTrackedIndices,
} from "./model";

/** Frozen 1920 × 1080 world layout. */
export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 84] as const,
  window: {
    centre: [480, 315] as const,
    radius: 148,
    rack: [285, 135, 675, 495] as const,
  },
  crank: {
    centre: [865, 275] as const,
    radius: 88,
    from: -Math.PI * 0.75,
    to: Math.PI * 0.75,
    rackEdgeX: 675,
  },
  tagRing: {
    off: [825, 465] as const,
    on: [905, 465] as const,
  },
  beds: {
    bench: [170, 525, 1040, 945] as const,
    centre: [605, 735] as const,
    scale: 72,
  },
  ledger: {
    frame: [1120, 145, 1790, 888] as const,
    chart: [1190, 215, 1735, 515] as const,
    lever: {
      pivot: [1335, 720] as const,
      linear: [1255, 650] as const,
      cosine: [1415, 650] as const,
    },
    snr: {
      centre: [1625, 700] as const,
      radius: 78,
    },
  },
  legend: [1120, 898, 670, 86] as const,
  captionBox: [140, 970, 1650, 52] as const,
} as const;

const CRANK_LABEL = "century crank, noise level from 0 to 1";
const LEVER_LABEL = "noise schedule, linear or cosine";
const TAG_LABEL = "brass tag ring, show or hide the six tracked journeys";

export default function ForwardNoisingScene() {
  const lesson = useMemo(() => findLesson("forward-noising"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    const cloud = makeCloud(CLOUD_SIZE, CLOUD_SEED);
    const tracked = pickTrackedIndices(cloud);
    const rosePic = makePicture(ROSE_SIZE, ROSE_SIZE, makeRoseWindow(ROSE_SIZE), ROSE_SEED);
    const windowWash = makeWindowWash(LAYOUT.window);

    let seen: CheckInputs["seen"] = freshSeen();
    let startT = START[0].t;
    let prevT = START[0].t;

    const crank = createDial(host.sheet, {
      centre: LAYOUT.crank.centre,
      radius: LAYOUT.crank.radius,
      min: 0,
      max: 1,
      from: LAYOUT.crank.from,
      to: LAYOUT.crank.to,
      init: START[0].t,
      step: 0.02,
      label: CRANK_LABEL,
      valueText: (v: number) => `t = ${v.toFixed(2)}`,
      draw: false,
    });

    const lever = createChoice(host.sheet, {
      options: [
        { id: "linear", label: "Linear schedule", at: LAYOUT.ledger.lever.linear },
        { id: "cosine", label: "Cosine schedule", at: LAYOUT.ledger.lever.cosine },
      ],
      init: START[0].schedule,
      label: LEVER_LABEL,
      grab: 55,
      draw: false,
    });

    const tagRing = createChoice(host.sheet, {
      options: [
        { id: "off", label: "Hide tracked journeys", at: LAYOUT.tagRing.off },
        { id: "on", label: "Show tracked journeys", at: LAYOUT.tagRing.on },
      ],
      init: START[0].tags ? "on" : "off",
      label: TAG_LABEL,
      grab: 55,
      draw: false,
    });

    // Tab order: crank -> schedule lever -> tag ring.
    host.controls.add(crank);
    host.controls.add(lever);
    host.controls.add(tagRing);

    // Space (or Enter) on the tag ring toggles the tracked journeys.
    const onTagKey = (event: Event) => {
      const e = event as KeyboardEvent;
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      tagRing.set(tagRing.value === "on" ? "off" : "on");
    };
    tagRing.proxy.addEventListener("keydown", onTagKey);

    // Live screen-reader readout mirrored in the overlay.
    const live = document.createElement("div");
    live.className = "sr-only plate-readout";
    live.setAttribute("aria-live", "polite");
    host.overlay.appendChild(live);
    let lastStatus = "";

    // Static frame ink (border, weathering rack, bench & trays, ledger frame).
    let frameInk: B.Ink | null = null;
    const rebuildFrame = () => {
      frameInk = new B.Ink();
      borderInk(frameInk, [LAYOUT.border[0], LAYOUT.border[1], LAYOUT.border[2], LAYOUT.border[3]]);
      drawRack(frameInk, LAYOUT.window);
      drawBench(frameInk, LAYOUT.beds);
      drawLedgerFrame(frameInk, LAYOUT.ledger);
      frameInk.build();
    };
    rebuildFrame();

    // Dynamic inks (rose window pane & sample beds), recut only when controls move.
    let paneInk: B.Ink | null = null;
    let bedsInk: B.Ink | null = null;
    const cutKey = { t: -1, schedule: "" as string, tags: false };

    const rebuildDynamic = () => {
      const t = Math.round(crank.value * 200) / 200;
      const schedule = lever.value as Schedule;
      const tags = tagRing.value === "on";
      if (t === cutKey.t && schedule === cutKey.schedule && tags === cutKey.tags) return;
      cutKey.t = t;
      cutKey.schedule = schedule;
      cutKey.tags = tags;

      paneInk = new B.Ink();
      drawWindowPane(paneInk, rosePic, schedule, t, LAYOUT.window);
      paneInk.build();

      bedsInk = new B.Ink();
      drawBeds(bedsInk, cloud, schedule, t, tracked, tags, LAYOUT.beds);
      bedsInk.build();

      host.sheet.invalidate();
    };

    const feed = (trackProgress: boolean) => {
      const step = host.step;
      const controls = {
        t: crank.value,
        schedule: lever.value as Schedule,
        tags: tagRing.value === "on",
      };
      if (trackProgress) {
        recordProgress(seen, controls, startT, prevT);
      }
      prevT = controls.t;

      rebuildDynamic();
      host.report({
        met: checkMet({
          step,
          controls,
          settled: !crank.dragging && crank.value === crank.target,
          seen,
        }),
        notes: [`t = ${controls.t.toFixed(2)} · ᾱ = ${alphaBar(controls.schedule, controls.t).toFixed(2)} · ${controls.schedule}`],
      });

      const text = statusLine(controls.t, controls.schedule);
      if (text !== lastStatus) {
        lastStatus = text;
        live.textContent = text;
        host.describe(text);
      }
    };

    let readyForProgress = false;
    host.onStep((step) => {
      const start = START[step] ?? START[0];
      readyForProgress = false;
      seen = freshSeen();
      startT = start.t;
      prevT = start.t;
      crank.set(start.t, true);
      lever.set(start.schedule);
      tagRing.set(start.tags ? "on" : "off");
      readyForProgress = true;
      feed(false);
    });

    crank.onChange(() => feed(readyForProgress));
    lever.onChange(() => feed(readyForProgress));
    tagRing.onChange(() => feed(readyForProgress));

    let wasRest = true;
    host.sheet.onFrame(() => {
      const atRest = !crank.dragging && crank.value === crank.target;
      if (atRest !== wasRest) {
        wasRest = atRest;
        feed(readyForProgress);
      }
      return false;
    });

    host.legend(LAYOUT.legend);
    host.ready();

    return {
      build() {
        rebuildFrame();
        cutKey.t = -1;
        rebuildDynamic();
      },
      draw(ctx: CanvasRenderingContext2D) {
        if (!frameInk || !paneInk || !bedsInk) return false;
        const t = crank.value;
        const schedule = lever.value as Schedule;
        const tags = tagRing.value === "on";
        const tHalf = halfwayTime(schedule);

        windowWash.draw(ctx, Infinity);
        frameInk.draw(ctx, Infinity);
        paneInk.draw(ctx, Infinity);
        bedsInk.draw(ctx, Infinity);

        const [hx, hy] = crank.position();
        drawCrank(ctx, t, tHalf, [hx, hy], LAYOUT.crank);
        drawTagRing(ctx, tags, LAYOUT.tagRing);
        drawLedgerDynamic(ctx, t, schedule, LAYOUT.ledger);

        // Lettering — plain words only, through engraveText / writeScript.
        engraveText(ctx, "FORWARD NOISING", LAYOUT.head[0], LAYOUT.head[1], {
          font: FONTS.roman,
          size: 26,
          weight: 600,
          track: 0.12,
          align: "left",
        });
        engraveText(ctx, "How does adding noise erase structure into a Gaussian?", LAYOUT.head[0], LAYOUT.head[1] + 24, {
          font: FONTS.roman,
          size: 17,
          italic: true,
          weight: 400,
          align: "left",
        });
        engraveText(ctx, "ROSE WINDOW", LAYOUT.window.centre[0], 122, {
          font: FONTS.roman,
          size: 16,
          track: 0.14,
        });
        engraveText(ctx, "SAMPLE BEDS", LAYOUT.beds.centre[0], 512, {
          font: FONTS.roman,
          size: 16,
          track: 0.14,
        });

        // Crank dial labels
        engraveText(ctx, "CENTURY CRANK", LAYOUT.crank.centre[0], 170, {
          font: FONTS.roman,
          size: 14,
          track: 0.14,
        });
        engraveText(ctx, "0", LAYOUT.crank.centre[0] - 72, LAYOUT.crank.centre[1] + 68, {
          font: FONTS.roman,
          size: 14,
        });
        engraveText(ctx, "0.5", LAYOUT.crank.centre[0], LAYOUT.crank.centre[1] - 96, {
          font: FONTS.roman,
          size: 13,
        });
        engraveText(ctx, "1", LAYOUT.crank.centre[0] + 72, LAYOUT.crank.centre[1] + 68, {
          font: FONTS.roman,
          size: 14,
        });
        engraveText(ctx, `t = ${t.toFixed(2)}`, LAYOUT.crank.centre[0], 392, {
          font: FONTS.roman,
          size: 16,
          track: 0.08,
        });

        // Tag ring labels
        engraveText(ctx, "TAGGED GRAINS", LAYOUT.crank.centre[0], 432, {
          font: FONTS.roman,
          size: 13,
          track: 0.14,
        });
        writeScript(ctx, "off", LAYOUT.tagRing.off[0], 496, { size: 15 });
        writeScript(ctx, "on", LAYOUT.tagRing.on[0], 496, { size: 15 });

        // Ledger labels
        engraveText(ctx, "SCHEDULE LEDGER", 1455, 180, {
          font: FONTS.roman,
          size: 17,
          track: 0.14,
        });
        engraveText(ctx, "ᾱ(t)", 1160, 224, { font: FONTS.roman, size: 14 });
        engraveText(ctx, "0.5", 1164, 370, { font: FONTS.roman, size: 13 });
        engraveText(ctx, "0", 1190, 538, { font: FONTS.roman, size: 13 });
        engraveText(ctx, "0.5", 1462, 538, { font: FONTS.roman, size: 13 });
        engraveText(ctx, "1", 1735, 538, { font: FONTS.roman, size: 13 });
        writeScript(ctx, "cosine", 1500, 290, { size: 17 });
        writeScript(ctx, "linear", 1320, 415, { size: 17 });

        // Schedule lever labels
        engraveText(ctx, "SCHEDULE", 1335, 602, { font: FONTS.roman, size: 14, track: 0.14 });
        engraveText(ctx, "LINEAR", LAYOUT.ledger.lever.linear[0], 628, {
          font: FONTS.roman,
          size: 12,
          track: 0.1,
        });
        engraveText(ctx, "COSINE", LAYOUT.ledger.lever.cosine[0], 628, {
          font: FONTS.roman,
          size: 12,
          track: 0.1,
        });

        // SNR dial labels
        engraveText(ctx, "SNR", LAYOUT.ledger.snr.centre[0], 602, {
          font: FONTS.roman,
          size: 14,
          track: 0.14,
        });
        engraveText(ctx, formatSnr(schedule, t), LAYOUT.ledger.snr.centre[0], 812, {
          font: FONTS.roman,
          size: 16,
          track: 0.08,
        });

        // Ledger foot readout
        engraveText(
          ctx,
          `ᾱ = ${alphaBar(schedule, t).toFixed(2)}  ·  halfway t = ${tHalf.toFixed(2)}`,
          1455,
          868,
          { font: FONTS.roman, size: 15, track: 0.06 },
        );

        return false;
      },
      dispose() {
        tagRing.proxy.removeEventListener("keydown", onTagKey);
      },
    };
  }, []);

  return <PlateStage mount={mount} label="Forward noising" steps={steps} />;
}
