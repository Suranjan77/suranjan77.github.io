"use client";

/**
 * Matrices as transformations, drawn by the field in three dimensions: a
 * layer reshaping data. Two classes of points float in a lattice of light. A
 * 3×3 matrix A moves î, ĵ and k̂ and every point follows; a readout neuron
 * behind a wall at x′ = 0 calls each point by its side. The observations walk
 * from the basis to separability, volume, collapse, composition and finally a
 * shell no matrix can cut.
 *
 * The camera follows a guided pose per observation; drag empty space to orbit,
 * pinch or scroll to zoom, double-click to return. Drag an arrow's tip to move
 * it across the screen at its depth. This file is the HUD and the input
 * surface; the particles come from ./form.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { LIMITS } from "@/features/field/camera";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { sampleText } from "@/features/field/glyphs";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { useAnimationLoop, useReducedMotion, useThrottledValue } from "@/viz/kit/hooks";
import { Gauge, InstrumentButton, InstrumentSection, MatrixReadout, ModeSwitch, Scrubber, TransformGlyph } from "@/viz/kit/instrument";
import { apply3, column3, det3, fromColumns3, identity3, lerpMat3, withColumn3, type Mat3, type Vec3 } from "@/viz/kit/math/mat3";
import { formatNumber } from "@/viz/kit/scale";
import { enumParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { readout, shells, slabs, type Dataset } from "./data";
import { buildMatrixLayout, fromFrame, MatrixForm, mergedPairs, toFrame, viewFor, WALL_REACH, type CameraAim, type Equation, type StageView } from "./form";
import { composed, describeDeterminant, FLAT, presetIds, presets, type Order, type PresetId } from "./model";

const fmt = (v: Vec3) => `(${formatNumber(v[0])}, ${formatNumber(v[1])}, ${formatNumber(v[2])})`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const round2 = (v: number) => Math.round(v * 100) / 100;
const MORPH_SECONDS = 1.4;
/** How close (CSS px) a press must be to an arrow tip to pick it up. */
const TIP_RADIUS = 30;
/** Arrow tips stay within this many units of the origin on every axis. */
const LIMIT = 2.6;
/** Accuracy that counts as the neuron being right. */
const PERFECT = 0.99;
/** Radians of orbit per pixel dragged. */
const ORBIT_SPEED = 0.008;

/** The equation that condenses out of the field at each observation. */
const EQUATIONS = ["A x = x î′ + y ĵ′ + z k̂′", "x′ = a x + b y + c z", "det A = volume", "det A = 0  ⇒  no A⁻¹", "A B ≠ B A", "flat walls only"] as const;
/** Where the camera looks from at each observation. */
const GUIDED: readonly CameraAim[] = [
  // The slabs' normal is (−0.6, 1, 0.8); these angles look along their faces, so the gap shows.
  { yaw: 1.15, pitch: 0.28, zoom: 1 },
  // Along the wall x′ = 0, so its two sides read as left and right.
  { yaw: 0.35, pitch: 0.18, zoom: 1.05 },
  { yaw: 0.75, pitch: 0.42, zoom: 1.05 },
  { yaw: 1.5, pitch: 0.3, zoom: 1 },
  { yaw: 0.95, pitch: 0.3, zoom: 1 },
  { yaw: 0.6, pitch: 0.5, zoom: 1 },
];
const COMPOSE_STEP = 4;
const SHELLS_STEP = 5;
const ARROWS = [
  { name: "î", label: "î′", tone: "text-ink", ring: "border-ink" },
  { name: "ĵ", label: "ĵ′", tone: "text-ink-muted", ring: "border-ink-muted" },
  { name: "k̂", label: "k̂′", tone: "text-ink-faint", ring: "border-ink-faint" },
] as const;

type Drag = { kind: "tip"; column: 0 | 1 | 2 } | { kind: "orbit"; x: number; y: number } | null;

const clampAim = (aim: CameraAim): CameraAim => ({
  yaw: Math.atan2(Math.sin(aim.yaw), Math.cos(aim.yaw)),
  pitch: Math.max(-LIMITS.pitch, Math.min(LIMITS.pitch, aim.pitch)),
  zoom: Math.max(LIMITS.zoomMin, Math.min(LIMITS.zoomMax, aim.zoom)),
});
const clampTip = (v: Vec3): Vec3 => v.map((x) => Math.max(-LIMIT, Math.min(LIMIT, x))) as unknown as Vec3;

function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/** Field notes, newest first, at most three, cleared when the observation changes. */
function useNotes(step: number) {
  const [notes, setNotes] = useState<readonly string[]>([]);
  useEffect(() => setNotes([]), [step]);
  const log = useCallback((note: string) => setNotes((current) => (current[0] === note ? current : [note, ...current.filter((n) => n !== note)].slice(0, 3))), []);
  return { notes, log };
}

const stageView = (element: HTMLElement | null): StageView | null => {
  if (!element) return null;
  const r = element.getBoundingClientRect();
  return viewFor(r.left, r.top, r.width, r.height);
};

export default function MatricesScene() {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const { step, report } = useLesson();
  const [state, set, reset] = useUrlState({
    i: vectorParam([1, 0, 0]),
    j: vectorParam([0, 1, 0]),
    k: vectorParam([0, 0, 1]),
    b: enumParam<PresetId>("turn", presetIds),
    order: enumParam<Order>("off", ["off", "AB", "BA"]),
  });
  const [t, setTState] = useState(1);
  const tRef = useRef(1);
  const setT = (value: number) => {
    tRef.current = value;
    setTState(value);
  };
  const [playing, setPlaying] = useState(false);
  const drag = useRef<Drag>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);

  // The camera: a guided pose per observation, which the reader may orbit away from.
  const [aim, setAimState] = useState<CameraAim>(GUIDED[0]);
  const aimRef = useRef(aim);
  const setAim = useCallback((next: CameraAim) => {
    const clamped = clampAim(next);
    aimRef.current = clamped;
    setAimState(clamped);
  }, []);
  useEffect(() => setAim(GUIDED[Math.min(step, GUIDED.length - 1)]), [step, setAim]);

  // Composition belongs to its own observation; the others show A alone.
  useEffect(() => {
    if (step === COMPOSE_STEP && state.order === "off") set("order", "AB");
    if (step !== COMPOSE_STEP && state.order !== "off") set("order", "off");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const a = fromColumns3(state.i as unknown as Vec3, state.j as unknown as Vec3, state.k as unknown as Vec3);
  // The latest A, also between a drag's moves and the re-render they cause.
  const aRef = useRef<Mat3>(a);
  useLayoutEffect(() => {
    aRef.current = a;
  });
  const b = presets[state.b].matrix;
  const full = composed(a, b, state.order);
  const eased = 1 - Math.pow(1 - t, 3);
  const m = lerpMat3(identity3, full, eased);
  const mRef = useRef<Mat3>(m);
  useLayoutEffect(() => {
    mRef.current = m;
  });
  const otherFull = state.order === "AB" ? composed(a, b, "BA") : state.order === "BA" ? composed(a, b, "AB") : null;
  const other = otherFull ? lerpMat3(identity3, otherFull, eased) : null;
  const d = det3(full);
  const flipped = d < -FLAT;
  const flat = Math.abs(d) < FLAT;

  const data = useMemo(() => ({ slabs: slabs(), shells: shells() }), []);
  const dataset: Dataset = step === SHELLS_STEP ? data.shells : data.slabs;
  const showReadout = step >= 1;
  const score = readout(full, dataset);

  // The field draws the world wherever the surface sits on screen.
  const field = useField();
  const form = useMemo(() => {
    if (!field) return null;
    return new MatrixForm(buildMatrixLayout(field.capacity), () => stageView(surfaceRef.current), { data: data.slabs, camera: GUIDED[0] });
  }, [field, data]);

  // The observation's equation, condensed from particles once the display face has loaded.
  const size = useSize(surfaceRef);
  const [equation, setEquation] = useState<Equation | null>(null);
  useEffect(() => {
    if (!size.w) return;
    let live = true;
    const text = EQUATIONS[Math.min(step, EQUATIONS.length - 1)];
    void document.fonts.ready.then(() => {
      if (!live) return;
      const family = getComputedStyle(surfaceRef.current ?? document.body).getPropertyValue("--font-display").trim() || "serif";
      setEquation({ points: sampleText(text, { family, maxWidth: Math.min(size.w * 0.8, 560), size: 50 }) });
    });
    return () => {
      live = false;
    };
  }, [step, size.w]);

  useLayoutEffect(() => {
    if (form) form.state = { m, other, data: dataset, polarity: score.polarity, showReadout, equation, camera: aim };
  });
  useFieldForm(form, surfaceRef);

  useAnimationLoop(
    (dt) => {
      const next = Math.min(1, tRef.current + dt / MORPH_SECONDS);
      setT(next);
      if (next < 1) return true;
      setPlaying(false);
      return false;
    },
    playing,
    surfaceRef,
  );

  // Handles and labels follow the arrows on screen, frame by frame, as the camera moves.
  const handleRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const wallRef = useRef<HTMLSpanElement | null>(null);
  useAnimationLoop(
    () => {
      const surface = surfaceRef.current;
      if (!field || !surface) return;
      const r = surface.getBoundingClientRect();
      const view = viewFor(r.left, r.top, r.width, r.height);
      const place = (element: HTMLElement | null | undefined, p: Vec3, dx = 0, dy = 0) => {
        if (!element) return;
        const s = field.project(toFrame(view, p));
        element.style.transform = `translate(${s.x - r.left + dx}px, ${s.y - r.top + dy}px)`;
        element.style.visibility = s.scale > 0 ? "visible" : "hidden";
      };
      for (const c of [0, 1, 2] as const) {
        place(handleRefs.current[c], column3(aRef.current, c));
        place(labelRefs.current[c], column3(mRef.current, c), 12, -6);
      }
      place(wallRef.current, [0, -WALL_REACH, 0], 0, 10);
    },
    Boolean(field),
    surfaceRef,
  );

  const play = () => {
    if (reduced) {
      setT(1);
      return;
    }
    setT(0);
    setPlaying(true);
  };

  const setA = (next: Mat3) => {
    aRef.current = next;
    set("i", column3(next, 0).map(round2));
    set("j", column3(next, 1).map(round2));
    set("k", column3(next, 2).map(round2));
  };

  // ---- The observation log: notes on what just happened, and each observation's challenge.
  const { notes, log } = useNotes(step);
  const [met, setMet] = useState(false);
  const [tries, setTries] = useState(0);
  const [best, setBest] = useState(0);
  const [ordersSeen, setOrdersSeen] = useState<readonly Order[]>([]);
  useEffect(() => {
    setMet(false);
    setTries(0);
    setBest(0);
    setOrdersSeen([]);
  }, [step]);

  // Notes react to the reader, not to a link restoring its state on load.
  const touched = useRef(false);
  const touch = () => {
    touched.current = true;
  };
  const previous = useRef({ d, accuracy: score.accuracy, step });
  useEffect(() => {
    const before = previous.current;
    previous.current = { d, accuracy: score.accuracy, step };
    if (before.step !== step || !touched.current) return;
    if (before.d >= -FLAT && d < -FLAT) log("det A turns negative: the cube passes through flat and comes back inside out, its warm inner skin showing.");
    else if (before.d < -FLAT && d > FLAT) log("det A is positive again: space rights itself.");
    if (Math.abs(before.d) >= FLAT && Math.abs(d) < FLAT) {
      const merged = mergedPairs(dataset.points.map((x) => apply3(full, x)), dataset.labels, 1).length > 0;
      log(
        merged
          ? "det A ≈ 0: space is flat. Sparks: points from both classes now share spots, and no later layer can tell them apart."
          : "det A ≈ 0: space is flat, but crushed along the classes, not across them: they still lie apart. Information was lost, just not the class.",
      );
    }
    else if (Math.abs(before.d) < FLAT && Math.abs(d) >= FLAT) log("Space fills out again; A can be undone.");
    if (Math.abs(before.d) < 1.85 && Math.abs(d) >= 1.85 && Math.abs(d) <= 2.15) log(`Volumes ×${formatNumber(Math.abs(d))}: the cube's ink spreads thinner.`);
    if (showReadout && dataset.id === "slabs") {
      if (before.accuracy < PERFECT && score.accuracy >= PERFECT) log("The neuron is right: one flat wall splits the slabs, because you turned space to meet it.");
      else if (before.accuracy < 0.85 && score.accuracy >= 0.85 && score.accuracy < PERFECT) log(`The neuron is right ${pct(score.accuracy)} of the time.`);
    }
  }, [d, full, score.accuracy, step, showReadout, dataset, log]);

  /** A deliberate attempt: a drag let go, a key nudge, a preset pressed. */
  const attempt = (next: Mat3) => {
    setTries((n) => n + 1);
    if (step !== SHELLS_STEP) return;
    const accuracy = readout(composed(next, b, state.order), dataset).accuracy;
    if (accuracy > best + 0.005) {
      setBest(accuracy);
      log(`Best so far ${pct(accuracy)}. A flat wall through the centre halves the ball and the shell alike.`);
    }
  };

  useEffect(() => {
    if (state.order !== "off") setOrdersSeen((seen) => (seen.includes(state.order) ? seen : [...seen, state.order]));
  }, [state.order, step]);
  const challenges = [
    a.some((v, k) => Math.abs(v - identity3[k]) > 0.25),
    dataset.id === "slabs" && score.accuracy >= PERFECT,
    Math.abs(Math.abs(d) - 2) < 0.15,
    flat,
    ordersSeen.includes("AB") && ordersSeen.includes("BA"),
    tries >= 3,
  ];
  const meeting = Boolean(challenges[step]);
  useEffect(() => {
    if (meeting) setMet(true);
  }, [meeting, step]);
  useEffect(() => report({ met, notes }), [met, notes, report]);

  // ---- Input.
  const zoomBy = useCallback((factor: number) => setAim({ ...aimRef.current, zoom: aimRef.current.zoom * factor }), [setAim]);
  useEffect(() => {
    const element = surfaceRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      touched.current = true;
      zoomBy(Math.exp(-event.deltaY * 0.0012));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    touch();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size === 2) {
      // A second finger: pinch to zoom.
      const [p, q] = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(p.x - q.x, p.y - q.y), zoom: aimRef.current.zoom };
      drag.current = null;
      return;
    }
    setPlaying(false);
    setT(1);
    const view = stageView(surfaceRef.current);
    if (field && view) {
      let nearest: { column: 0 | 1 | 2; distance: number } | null = null;
      for (const c of [0, 1, 2] as const) {
        const s = field.project(toFrame(view, column3(aRef.current, c)));
        const distance = Math.hypot(s.x - event.clientX, s.y - event.clientY);
        if (s.scale > 0 && distance < TIP_RADIUS && (!nearest || distance < nearest.distance)) nearest = { column: c, distance };
      }
      if (nearest) {
        drag.current = { kind: "tip", column: nearest.column };
        return;
      }
    }
    drag.current = { kind: "orbit", x: event.clientX, y: event.clientY };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch.current && pointers.current.size >= 2) {
      const [p, q] = [...pointers.current.values()];
      const distance = Math.hypot(p.x - q.x, p.y - q.y);
      setAim({ ...aimRef.current, zoom: (pinch.current.zoom * distance) / Math.max(1, pinch.current.distance) });
      return;
    }
    const current = drag.current;
    if (!current) return;
    if (current.kind === "orbit") {
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      drag.current = { kind: "orbit", x: event.clientX, y: event.clientY };
      setAim({ ...aimRef.current, yaw: aimRef.current.yaw - dx * ORBIT_SPEED, pitch: aimRef.current.pitch + dy * ORBIT_SPEED * 0.75 });
      return;
    }
    const view = stageView(surfaceRef.current);
    if (!field || !view) return;
    // Slide the tip across the screen at its own depth.
    const anchor = toFrame(view, column3(aRef.current, current.column));
    const moved = clampTip(fromFrame(view, field.unprojectAt(event.clientX, event.clientY, anchor)));
    setA(withColumn3(aRef.current, current.column, moved));
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (drag.current?.kind === "tip") attempt(aRef.current);
    drag.current = null;
  };

  const nudge = (column: 0 | 1 | 2) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, Vec3> = { ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 1, 0], ArrowDown: [0, -1, 0], PageUp: [0, 0, 1], PageDown: [0, 0, -1] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    touch();
    const by = event.shiftKey ? 0.25 : 0.05;
    const v = column3(aRef.current, column);
    const next = withColumn3(aRef.current, column, clampTip([v[0] + move[0] * by, v[1] + move[1] * by, v[2] + move[2] * by]));
    setPlaying(false);
    setT(1);
    setA(next);
    attempt(next);
  };

  const orbit = (yaw: number, pitch: number) => () => {
    touch();
    setAim({ ...aimRef.current, yaw: aimRef.current.yaw + yaw, pitch: aimRef.current.pitch + pitch });
  };

  const description = useThrottledValue(
    `î lands on ${fmt(column3(full, 0))}, ĵ on ${fmt(column3(full, 1))} and k̂ on ${fmt(column3(full, 2))}. Determinant ${formatNumber(d)}. ${describeDeterminant(full)}${
      showReadout ? ` The readout neuron is right about ${pct(score.accuracy)} of the ${dataset.id === "shells" ? "ball and shell" : "two slabs"}.` : ""
    }`,
  );
  const name = state.order === "off" ? "A" : state.order === "AB" ? "AB" : "BA";

  return (
    <HudSceneLayout
      label="A layer reshaping two classes of data in three dimensions"
      description={description}
      surfaceRef={surfaceRef}
      surface={
        <div
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => setAim(GUIDED[Math.min(step, GUIDED.length - 1)])}
        >
          {field && size.w > 0 ? (
            <>
              {ARROWS.map((arrow, c) => (
                <span
                  key={`label-${arrow.name}`}
                  ref={(element) => {
                    labelRefs.current[c] = element;
                  }}
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 left-0 font-display text-2xl italic ${arrow.tone}`}
                >
                  {arrow.label}
                </span>
              ))}
              {showReadout ? (
                <span
                  ref={wallRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 -translate-x-1/2 font-mono text-[0.65rem] tracking-[0.18em] whitespace-nowrap text-ink-faint uppercase"
                >
                  neuron wall · x′ = 0
                </span>
              ) : null}
              {ARROWS.map((arrow, c) => (
                <button
                  key={`handle-${arrow.name}`}
                  ref={(element) => {
                    handleRefs.current[c] = element;
                  }}
                  type="button"
                  data-keys
                  aria-label={`Where A sends ${arrow.name}: ${fmt(column3(a, c as 0 | 1 | 2))}. Arrow keys move it across and up; Page Up and Page Down move it in depth; hold Shift for bigger steps.`}
                  onKeyDown={nudge(c as 0 | 1 | 2)}
                  className={`absolute top-0 left-0 -mt-[18px] -ml-[18px] size-9 rounded-pill border-2 bg-transparent transition-shadow hover:shadow-[0_0_24px_var(--accent-glow)] focus-visible:shadow-[0_0_24px_var(--accent-glow)] ${arrow.ring}`}
                />
              ))}
            </>
          ) : null}
          <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-mono text-[0.7rem] tracking-wide text-ink-faint">
            drag a tip to move it · drag space to orbit · scroll or pinch to zoom
          </p>
        </div>
      }
      readouts={
        <>
          <MatrixReadout name={name} m={full} />
          <div className={`grid gap-2 ${showReadout ? "grid-cols-2" : "grid-cols-1 justify-items-start"}`}>
            <Gauge
              label="det"
              value={d}
              min={-3}
              max={3}
              origin={0}
              tone={flipped ? "counter" : flat ? "ink" : "accent"}
              format={(v) => formatNumber(v)}
              caption={flat ? "flat" : flipped ? "inside out" : `volume ×${formatNumber(Math.abs(d))}`}
            />
            {showReadout ? <Gauge label="neuron" value={score.accuracy} min={0.5} max={1} format={pct} tone={score.accuracy >= PERFECT ? "accent" : "ink"} caption={dataset.id} /> : null}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.7rem] text-ink-faint" aria-label="Legend">
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-pill bg-accent shadow-[0_0_6px_var(--accent)]" aria-hidden="true" />
              {dataset.id === "shells" ? "ball" : "upper slab"}
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-pill bg-counter shadow-[0_0_6px_var(--counter)]" aria-hidden="true" />
              {dataset.id === "shells" ? "shell" : "lower slab"}
            </li>
            {showReadout ? <li>flicker = neuron wrong</li> : null}
          </ul>
        </>
      }
      controls={
        <>
          <InstrumentSection label="Morph">
            <Scrubber
              label="identity to matrix"
              value={t}
              playing={playing}
              onPlay={play}
              onChange={(v) => {
                touch();
                setPlaying(false);
                setT(v);
              }}
            />
          </InstrumentSection>
          <InstrumentSection
            label="Set A"
            aside={
              <button
                type="button"
                className="font-mono text-[0.65rem] tracking-[0.18em] text-ink-faint uppercase hover:text-ink"
                onClick={() => {
                  reset();
                  if (step === COMPOSE_STEP) set("order", "AB");
                  setT(1);
                }}
              >
                Reset
              </button>
            }
          >
            <div className="grid grid-cols-3 gap-2">
              {presetIds.map((id) => (
                <InstrumentButton
                  key={id}
                  label={`Set A to ${presets[id].label.toLowerCase()}`}
                  onClick={() => {
                    touch();
                    setA(presets[id].matrix);
                    attempt(presets[id].matrix);
                    play();
                  }}
                >
                  <TransformGlyph m={presets[id].matrix} />
                  <span>{presets[id].label}</span>
                </InstrumentButton>
              ))}
            </div>
          </InstrumentSection>
          {step === COMPOSE_STEP ? (
            <InstrumentSection label="Compose">
              <ModeSwitch
                label="Order"
                value={state.order}
                options={[
                  { value: "AB", label: "A·B" },
                  { value: "BA", label: "B·A" },
                  { value: "off", label: "A" },
                ]}
                onChange={(value) => {
                  touch();
                  set("order", value);
                  play();
                }}
              />
              <ModeSwitch
                label="B"
                value={state.b}
                options={presetIds.map((id) => ({ value: id, label: presets[id].label }))}
                onChange={(value) => {
                  touch();
                  set("b", value);
                }}
              />
            </InstrumentSection>
          ) : null}
          <InstrumentSection
            label="View"
            aside={
              <button
                type="button"
                className="font-mono text-[0.65rem] tracking-[0.18em] text-ink-faint uppercase hover:text-ink"
                onClick={() => setAim(GUIDED[Math.min(step, GUIDED.length - 1)])}
              >
                Guided
              </button>
            }
          >
            <div className="grid grid-cols-6 gap-1.5">
              <InstrumentButton label="Orbit left" onClick={orbit(0.25, 0)}>
                ◀
              </InstrumentButton>
              <InstrumentButton label="Orbit right" onClick={orbit(-0.25, 0)}>
                ▶
              </InstrumentButton>
              <InstrumentButton label="Orbit up" onClick={orbit(0, 0.2)}>
                ▲
              </InstrumentButton>
              <InstrumentButton label="Orbit down" onClick={orbit(0, -0.2)}>
                ▼
              </InstrumentButton>
              <InstrumentButton label="Zoom in" onClick={() => zoomBy(1.15)}>
                +
              </InstrumentButton>
              <InstrumentButton label="Zoom out" onClick={() => zoomBy(1 / 1.15)}>
                −
              </InstrumentButton>
            </div>
          </InstrumentSection>
        </>
      }
      note={
        step === COMPOSE_STEP
          ? "The faint cloud is the other order. A·B applies B first, then A."
          : step === SHELLS_STEP
            ? "Every matrix keeps flat things flat and the centre fixed."
            : "The glowing box is the unit cube after A; its volume is det A."
      }
    />
  );
}
