"use client";

/**
 * Derivatives — "The road over the pass".
 *
 * An engraved road section across the survey sheet with two graduated sight staves,
 * a Y-level on a tripod with its falling error column, a toothed log-scale rack and
 * brass tap stop, an open level book tracing the profile of slopes, and two hanging
 * sheets switching between the pass and the broken road.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial, createHold, createPoint } from "@/viz/plate/controls/index.js";
import { B, FONTS, Wash, borderInk, engraveText, writeScript } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import {
  START,
  checkMet,
  freshSeen,
  isNearHollow,
  isNearSummit,
  type Seen,
} from "./checks";
import {
  H_MAX,
  H_MIN,
  PROFILES,
  X_MAX,
  X_MIN,
  chainageOf,
  hFromRack,
  rackFromH,
  sightGrade,
  trueGrade,
  xOfChainage,
  type ProfileId,
} from "./model";
import { LAYOUT, clampX, sheetToX, toSheet, xToSheet } from "./sheet";
import { CHAINAGE_TICKS, drawSurveyGround, drawSurveyStaves, formatGrade, surveySightCut } from "./draw-survey";
import { drawLevel, levelCut } from "./draw-level";
import { drawRack, rackCut } from "./draw-rack";
import { BOOK_TICKS, bookCut, bookX, drawBook, type BookSample } from "./draw-book";
import { drawSheetSwitch, sheetSwitchCut } from "./draw-sheetswitch";

const NEAR_LABEL = "near sight staff on the road";
const FAR_LABEL = "far sight staff on the road";
const RACK_LABEL = "run rack from 2 down to 0.001";
const TAP_LABEL = "run the far staff right up to the near one";
const SHEET_LABEL = "road sheet";

function pretracedSamples(profileId: ProfileId): BookSample[] {
  const profile = PROFILES[profileId];
  const list: BookSample[] = [];
  for (let i = 0; i <= 80; i++) {
    const x = -2.0 + (4.0 * i) / 80;
    const g = trueGrade(profile, x);
    if (g !== null) list.push({ x, grade: g });
  }
  return list;
}

function describeBook(profileId: ProfileId, samples: readonly BookSample[], x: number): string {
  if (profileId === "broken") {
    if (Math.abs(x) < 0.02) {
      return "the broken road corner at chainage 900: grade 0 from the left, 1 from the right, left blank at 900";
    }
    return x < 0
      ? "the broken road left of chainage 900: level grade 0"
      : "the broken road right of chainage 900: steady grade 1";
  }
  if (samples.length < 3) {
    return "the level book is ready to trace the grade along the pass";
  }
  const xs = samples.map((s) => s.x);
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  if (hi - lo > 1.8) {
    return "the grade traced so far: rising, then flat at the summit, falling, then flat in the hollow";
  }
  const g = PROFILES.pass.df(x);
  if (Math.abs(g) < 0.15) return "the grade traced so far: nearly flat at a turning place";
  return g > 0 ? "the grade traced so far: climbing" : "the grade traced so far: descending";
}

export default function DerivativesScene() {
  const lesson = useMemo(() => findLesson("derivatives"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let profileId: ProfileId = START[0].profile;
    let curX = START[0].x;
    let curH = START[0].h;
    let seen: Seen = freshSeen();
    let traced: BookSample[] = [];
    let syncing = false;

    const currentProfile = () => PROFILES[profileId];
    const staffBounds: [number, number, number, number] = [
      xToSheet(X_MIN + 0.05),
      LAYOUT.survey[1] + 20,
      xToSheet(X_MAX - 0.05),
      LAYOUT.survey[3] - 32,
    ];

    const recordTrace = (x: number) => {
      const g = trueGrade(currentProfile(), x);
      if (g === null) return;
      // Bucket at 0.04 math-x resolution so dragging builds a smooth, light trace.
      const key = Math.round(x * 25) / 25;
      if (!traced.some((s) => Math.abs(s.x - key) < 0.02)) {
        traced.push({ x: key, grade: g });
      }
      if (traced.length >= 2) {
        let minX = Infinity;
        let maxX = -Infinity;
        for (const s of traced) {
          if (s.x < minX) minX = s.x;
          if (s.x > maxX) maxX = s.x;
        }
        seen.tracedSpan = Math.max(seen.tracedSpan, maxX - minX);
      }
    };

    const near = createPoint(host.sheet, {
      bounds: staffBounds,
      label: NEAR_LABEL,
      valueText: () => {
        const c = Math.round(chainageOf(curX));
        const d = Math.round(curH * 300);
        const g = sightGrade(currentProfile(), curX, curH);
        return `the near staff at chainage ${c}; the far staff ${d} beyond; the sight grade is ${formatGrade(g)}`;
      },
      init: toSheet(curX, currentProfile().f(curX)),
      draw: false,
    });

    const far = createPoint(host.sheet, {
      bounds: staffBounds,
      label: FAR_LABEL,
      valueText: () => {
        const c2 = Math.round(chainageOf(curX + curH));
        const d = Math.round(curH * 300);
        const g = sightGrade(currentProfile(), curX, curH);
        return `the far staff at chainage ${c2}, ${d} beyond the near staff; the sight grade is ${formatGrade(g)}`;
      },
      init: toSheet(curX + curH, currentProfile().f(curX + curH)),
      draw: false,
    });

    // The rack dial sits on a wide gentle arc directly along the toothed rack rail (y ≈ 665).
    const rack = createDial(host.sheet, {
      centre: [708, 1765],
      radius: 1100,
      min: 0,
      max: 1,
      from: -Math.PI / 2 - 0.42,
      to: -Math.PI / 2 + 0.42,
      step: 0.04,
      grab: 70,
      label: RACK_LABEL,
      valueText: (u: number) => {
        const hv = hFromRack(u);
        const text = hv >= 0.1 ? hv.toFixed(2) : hv.toFixed(3);
        return `the run: ${text}, down to 0.001`;
      },
      init: rackFromH(curH),
      draw: false,
    });

    const tap = createHold(host.sheet, {
      at: [...LAYOUT.tap],
      r: LAYOUT.tapRadius,
      grab: 52,
      rate: 0.9,
      decay: 0,
      label: TAP_LABEL,
      valueText: () => TAP_LABEL,
      draw: false,
    });

    // Support Enter in addition to Space on the brass tap proxy.
    const onTapKeyDown = (event: Event) => {
      const e = event as KeyboardEvent;
      if (e.key !== "Enter") return;
      e.preventDefault();
      tap.press(LAYOUT.tap[0], LAYOUT.tap[1]);
    };
    const onTapKeyUp = (event: Event) => {
      const e = event as KeyboardEvent;
      if (e.key !== "Enter") return;
      e.preventDefault();
      tap.release();
    };
    tap.proxy.addEventListener("keydown", onTapKeyDown);
    tap.proxy.addEventListener("keyup", onTapKeyUp);

    const switchCutInit = sheetSwitchCut(profileId, LAYOUT.sheetSwitch);
    const sheetSwitch = createChoice(host.sheet, {
      options: switchCutInit.tabs.map((t) => ({
        id: t.id,
        label: t.label,
        at: [Math.round((t.rect[0] + t.rect[2]) / 2), Math.round((t.rect[1] + t.rect[3]) / 2)],
      })),
      init: profileId,
      grab: 95,
      label: SHEET_LABEL,
      draw: false,
    });

    // Tab order matches design: near staff, far staff, rack, tap, sheet switch.
    host.controls.add(near);
    host.controls.add(far);
    host.controls.add(rack);
    host.controls.add(tap);
    host.controls.add(sheetSwitch);

    // Live book voice for screen readers, updated only when words change.
    const bookLive = document.createElement("div");
    bookLive.className = "sr-only plate-book";
    bookLive.setAttribute("aria-live", "polite");
    host.overlay.appendChild(bookLive);

    // Ink layers: outer border, ground per profile, and dynamic instruments.
    let frameInk = new B.Ink();
    let groundInk = new B.Ink();
    let stavesInk = new B.Ink();
    let levelInk = new B.Ink();
    let rackInk = new B.Ink();
    let bookInk = new B.Ink();
    let switchInk = new B.Ink();

    const cutFrame = () => {
      frameInk = new B.Ink();
      borderInk(frameInk, [...LAYOUT.border]);
      frameInk.instant("main");
      frameInk.build();
    };

    const recutGround = () => {
      groundInk = new B.Ink();
      drawSurveyGround(groundInk, currentProfile(), LAYOUT.survey);
      groundInk.build();
    };

    const recutSwitch = () => {
      switchInk = new B.Ink();
      drawSheetSwitch(switchInk, sheetSwitchCut(profileId, LAYOUT.sheetSwitch));
      switchInk.build();
    };

    const recutDynamic = () => {
      const p = currentProfile();
      stavesInk = new B.Ink();
      drawSurveyStaves(stavesInk, surveySightCut(p, curX, curH, LAYOUT.survey));
      stavesInk.build();

      levelInk = new B.Ink();
      drawLevel(levelInk, levelCut(p, curX, curH, LAYOUT.level));
      levelInk.build();

      rackInk = new B.Ink();
      drawRack(rackInk, rackCut(curH, tap.value, LAYOUT.rack, LAYOUT.tap, LAYOUT.tapRadius));
      rackInk.build();

      bookInk = new B.Ink();
      drawBook(bookInk, bookCut(p, curX, traced, LAYOUT.book));
      bookInk.build();
    };

    const updateSeen = () => {
      if (profileId === "pass") {
        if (isNearSummit(curX)) seen.summit = true;
        if (isNearHollow(curX)) seen.hollow = true;
      } else {
        if (curX < -0.02) seen.leftOfCorner = true;
        if (curX > 0.02) seen.rightOfCorner = true;
      }
    };

    const syncControls = (instant: boolean) => {
      syncing = true;
      const p = currentProfile();
      near.set(toSheet(curX, p.f(curX)), instant);
      far.set(toSheet(curX + curH, p.f(curX + curH)), instant);
      rack.set(rackFromH(curH), instant);
      syncing = false;
    };

    const feed = () => {
      const p = currentProfile();
      const sg = sightGrade(p, curX, curH);
      const tg = trueGrade(p, curX);
      const notes: string[] = [];
      if (profileId === "broken" && Math.abs(curX) < 0.08) {
        notes.push("At chainage 900 the grade jumps from 0 on the left to +1 on the right — no single tangent fits the corner.");
      } else if (profileId === "pass" && tg !== null && Math.abs(tg) < 0.08) {
        notes.push(`Near a turning point: true grade is ${tg.toFixed(2)}, crossing zero in the level book.`);
      } else if (curH <= 0.01 && tg !== null) {
        notes.push(`At h = ${curH.toFixed(3)}, secant (${sg.toFixed(2)}) and true derivative (${tg.toFixed(2)}) coincide.`);
      }
      host.report({
        met: checkMet({
          step: host.step,
          controls: { profile: profileId, x: curX, h: curH },
          settled: !near.dragging && !far.dragging && !rack.dragging,
          seen,
        }),
        notes,
      });
      const words = describeBook(profileId, traced, curX);
      if (bookLive.textContent !== words) bookLive.textContent = words;
    };

    near.onChange((w: readonly [number, number]) => {
      if (syncing) return;
      const maxNear = Math.min(X_MAX - 0.05, X_MAX - curH);
      const nextX = Math.max(X_MIN + 0.05, Math.min(maxNear, sheetToX(w[0])));
      if (Math.abs(nextX - curX) > 1e-4) {
        curX = nextX;
        seen.movedStaff = true;
        recordTrace(curX);
        updateSeen();
      }
      syncControls(true);
      recutDynamic();
      feed();
    });

    far.onChange((w: readonly [number, number]) => {
      if (syncing) return;
      const xFar = clampX(sheetToX(w[0]));
      const nextH = Math.max(H_MIN, Math.min(H_MAX, xFar - curX));
      if (Math.abs(nextH - curH) > 1e-4) {
        curH = nextH;
        seen.movedStaff = true;
      }
      syncControls(true);
      recutDynamic();
      feed();
    });

    rack.onChange((u: number) => {
      if (syncing) return;
      const nextH = hFromRack(u);
      curH = nextH;
      if (curX + curH > X_MAX - 0.05) {
        curX = Math.max(X_MIN + 0.05, X_MAX - 0.05 - curH);
      }
      syncControls(true);
      recutDynamic();
      feed();
    });

    tap.onChange((v: number) => {
      if (syncing) return;
      if (v > 0) {
        const targetU = Math.max(rackFromH(curH), v);
        curH = hFromRack(targetU);
        syncControls(true);
        recutDynamic();
        feed();
      }
    });

    sheetSwitch.onChange((id: string) => {
      if (syncing) return;
      const nextId = (id === "broken" ? "broken" : "pass") as ProfileId;
      if (nextId === profileId) return;
      profileId = nextId;
      traced = nextId === "broken" ? pretracedSamples("broken") : [];
      recordTrace(curX);
      updateSeen();
      syncControls(true);
      recutGround();
      recutSwitch();
      recutDynamic();
      feed();
    });

    host.onStep((step: number) => {
      const s = START[step] ?? START[0];
      syncing = true;
      profileId = s.profile;
      curX = s.x;
      curH = s.h;
      seen = freshSeen();
      traced = step === 3 || step === 4 ? pretracedSamples(profileId) : [];
      if (step !== 2) recordTrace(curX);
      sheetSwitch.set(profileId);
      tap.set(0);
      syncing = false;
      syncControls(true);
      recutGround();
      recutSwitch();
      recutDynamic();
      feed();
    });

    cutFrame();
    recutGround();
    recutSwitch();
    recutDynamic();
    host.legend(LAYOUT.legend);
    host.ready();

    return {
      build() {
        cutFrame();
      },
      draw(ctx: CanvasRenderingContext2D) {
        const p = currentProfile();
        const sCut = surveySightCut(p, curX, curH, LAYOUT.survey);
        const lCut = levelCut(p, curX, curH, LAYOUT.level);
        const rCut = rackCut(curH, tap.value, LAYOUT.rack, LAYOUT.tap, LAYOUT.tapRadius);
        const bCut = bookCut(p, curX, traced, LAYOUT.book);
        const swCut = sheetSwitchCut(profileId, LAYOUT.sheetSwitch);

        // Hand colouring (Wash) ONLY on the rise/run grade wedge and falling error column.
        const wash = new Wash();
        if (sCut.trianglePoly) {
          wash.add({
            polys: [sCut.trianglePoly],
            color: PIGMENT.calculus,
            origin: sCut.nearFoot,
            t0: 0,
            dur: 0.01,
            alpha: 0.16,
          });
        }
        if (lCut.fillPoly) {
          wash.add({
            polys: [lCut.fillPoly],
            color: PIGMENT.calculus,
            origin: [lCut.columnRect[0], lCut.columnRect[3]],
            t0: 0,
            dur: 0.01,
            alpha: 0.22,
          });
        }
        wash.draw(ctx, Infinity);

        // Copperplate ink layers.
        frameInk.draw(ctx, Infinity);
        groundInk.draw(ctx, Infinity);
        stavesInk.draw(ctx, Infinity);
        levelInk.draw(ctx, Infinity);
        rackInk.draw(ctx, Infinity);
        bookInk.draw(ctx, Infinity);
        switchInk.draw(ctx, Infinity);

        // Header: Lesson Title + Guiding Question.
        engraveText(ctx, "DERIVATIVES AS SLOPES", LAYOUT.head[0], LAYOUT.head[1], {
          font: FONTS.roman,
          size: 28,
          weight: 600,
          track: 0.12,
          align: "left",
        });
        engraveText(ctx, "How fast is a function changing, right here?", LAYOUT.head[0], LAYOUT.head[1] + 28, {
          font: FONTS.roman,
          size: 18,
          italic: true,
          weight: 400,
          align: "left",
        });

        // Survey sheet chainage numbers every 200 units plus chainage 900.
        for (const ch of CHAINAGE_TICKS) {
          if (ch % 200 !== 0 && ch !== 900) continue;
          const tx = xToSheet(xOfChainage(ch));
          engraveText(ctx, String(ch), tx, LAYOUT.survey[3] - 12, {
            font: FONTS.roman,
            size: 13,
            weight: 500,
          });
        }

        // Left-edge sight grade in script.
        writeScript(ctx, sCut.gradeLabelText, sCut.gradeLabelAt[0], sCut.gradeLabelAt[1], {
          size: 20,
          align: "left",
        });

        // Y-level title & error column value.
        engraveText(ctx, "Y-level", lCut.titleAt[0], lCut.titleAt[1], {
          font: FONTS.roman,
          size: 15,
          weight: 500,
          track: 0.06,
        });
        engraveText(ctx, "error", lCut.errorLabelAt[0], lCut.columnRect[1] - 10, {
          font: FONTS.roman,
          size: 13,
          weight: 500,
          track: 0.06,
        });
        engraveText(ctx, lCut.errorText, lCut.errorLabelAt[0], lCut.errorLabelAt[1], {
          font: FONTS.roman,
          size: 15,
          weight: 500,
        });

        // Rack ticks and run reading.
        for (const t of rCut.ticks) {
          engraveText(ctx, t.label, t.x, LAYOUT.rack[3] + 16, {
            font: FONTS.roman,
            size: 11,
            weight: 500,
          });
        }
        engraveText(ctx, rCut.runText, LAYOUT.rack[0] - 8, LAYOUT.rack[1] + 20, {
          font: FONTS.roman,
          size: 14,
          weight: 500,
          align: "right",
        });
        engraveText(ctx, "stop", LAYOUT.tap[0], LAYOUT.tap[1] + LAYOUT.tapRadius + 14, {
          font: FONTS.roman,
          size: 12,
          weight: 500,
          track: 0.08,
        });

        // Level book heading, zero line label, chainage ticks, readout, and broken-road note.
        engraveText(ctx, "Level book", LAYOUT.book[0] + 42, LAYOUT.book[1] + 22, {
          font: FONTS.roman,
          size: 15,
          weight: 500,
          track: 0.06,
          align: "left",
        });
        engraveText(ctx, bCut.readoutText, LAYOUT.book[2] - 42, LAYOUT.book[1] + 22, {
          font: FONTS.roman,
          size: 14,
          weight: 500,
          align: "right",
        });
        engraveText(ctx, "0", bCut.plot[0] - 12, bCut.zeroY + 4, {
          font: FONTS.roman,
          size: 12,
          weight: 500,
          align: "right",
        });
        for (const ch of BOOK_TICKS) {
          engraveText(ctx, String(ch), bookX(xOfChainage(ch), bCut.plot), bCut.plot[3] + 14, {
            font: FONTS.roman,
            size: 11,
            weight: 500,
          });
        }
        if (bCut.marginalNote) {
          writeScript(ctx, bCut.marginalNote.text, bCut.marginalNote.at[0], bCut.marginalNote.at[1], {
            size: 15,
            align: "right",
          });
        }

        // Hanging sheet labels.
        for (const tab of swCut.tabs) {
          engraveText(ctx, tab.label, tab.labelAt[0], tab.labelAt[1], {
            font: FONTS.roman,
            size: 14,
            weight: tab.active ? 600 : 400,
            track: 0.04,
          });
        }

        return false;
      },
      dispose() {
        tap.proxy.removeEventListener("keydown", onTapKeyDown);
        tap.proxy.removeEventListener("keyup", onTapKeyUp);
      },
    };
  }, []);

  return <PlateStage mount={mount} label="Derivatives" steps={steps} />;
}
