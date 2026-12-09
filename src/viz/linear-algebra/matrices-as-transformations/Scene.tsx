"use client";

/**
 * Matrices as transformations — PL. XXII, the first copperplate lesson.
 *
 * A 3×3 matrix A transforms the unit cube: the columns of A are the images of
 * the basis vectors, and det A multiplies the solid's volume. The reader pulls
 * a surveyor's mark along the ruler at the foot of the plate; the mark IS the
 * step control, so its six states are the lesson's six observations:
 *   0. the cube stands rigid — a linear map carries the whole space.
 *   1. a shear slides each layer; the volume, and the ink, is unchanged.
 *   2. a stretch to |det A| = 2 doubles the volume; the hatching spreads.
 *   3. flattened, det A = 0.02 — the lines crowd and the sheet darkens.
 *   4. A·B ≠ B·A — composition is not commutative.
 *   5. inside out, det A < 0 — the madder wash marks the reversed solid.
 *
 * The engraving is ported from sketches/plates/matrices.html (the burin, the
 * conserved-ink hatching, the three cameras, the roundel). The teaching logic —
 * the per-step `met` checks, the `log(...)` live notes, `report({met, notes})`
 * and the keyboard handlers — is kept, re-keyed on the plate's own determinant
 * and the free-drag turn. The pull's mark is cut by PlateStage, not here.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { findLesson } from "@/content/curriculum";
import { useLesson } from "@/features/lesson/context";
import PlateMargin from "@/features/lesson/PlateMargin";
import PlateStage, { type PlateHost, type PlateScene } from "@/viz/plate/PlateStage";
import { createBurin, THREE } from "@/viz/plate/burin3d.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { PAL } from "@/viz/plate/engine/plate.js";
import { B, engraveText, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { FLAT } from "./model";

const LABEL = "Matrices as transformations: drag the mark along the ruler, or turn the solid by dragging elsewhere on the plate";

// ---------- the maths (row-major 3×3, A·v — JS copies of the hero's engraving maths) ----------
const det3 = (m: number[]) =>
  m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
const lerpMat3 = (a: number[], b: number[], t: number) => a.map((v, k) => v + ((b[k] ?? v) - v) * t);
const mul3 = (a: number[], b: number[]) => {
  const r = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
  return r;
};
const rotY = (th: number) => {
  const c = Math.cos(th),
    s = Math.sin(th);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};
const mv3 = (m: number[], v: number[]) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const SHEAR3 = [1, 0.8, 0, 0, 1, 0, 0, 0, 1];
// det = 2 — the lesson's step 2 asks the reader to bring |det A| to 2.
const STRETCH = [1.6, 0.4, 0, 0, 1.25, 0, 0, 0, 1];
const TURN3 = rotY((35 * Math.PI) / 180);
// Step 4: A·B (turn, then shear) vs B·A (shear, then turn) — the swap animates between them.
const AB = mul3(SHEAR3, TURN3);
const BA = mul3(TURN3, SHEAR3);
// det = 0.02 — flat enough to read as a sheet, with a hair of volume left to engrave.
const FLATTENED = [1, 0.5, 1.5, 0, 1, 1, 0, 0, 0.02];
// det = -2 — below zero, the solid is inside out and the madder wash blooms.
const INSIDE_OUT = mul3([1, 0, 0, 0, 1, 0, 0, 0, -1], STRETCH);

interface PlateState {
  name: string;
  sub: string;
  full: string;
  A: number[];
  yaw: number;
  cap: string;
}

// The Scene's own six states: the hero supplies the engraving apparatus, the
// lesson supplies the state list (ruling c). States 0/2/3/4 serve the lesson's
// observations exactly; states 1 and 5 are the bridges the claims state.
const STATES: readonly PlateState[] = [
  {
    name: "FIRST STATE",
    sub: "the cube",
    full: "FIRST STATE · THE CUBE",
    A: I3,
    yaw: -0.62,
    cap: "The unit cube, as it stands: one hatching, a hair of ink on every face the light reaches.",
  },
  {
    name: "SECOND STATE",
    sub: "a shear",
    full: "SECOND STATE · A SHEAR",
    A: SHEAR3,
    yaw: -0.5,
    cap: "A shear slides each layer over the one below; the volume, and so the ink, is unchanged.",
  },
  {
    name: "THIRD STATE",
    sub: "a stretch",
    full: "THIRD STATE · A STRETCH",
    A: STRETCH,
    yaw: -0.5,
    cap: "A stretch grows the volume to det A = 2: the same lines are drawn across twice the space, and the solid lightens.",
  },
  {
    name: "FOURTH STATE",
    sub: "flattened",
    full: "FOURTH STATE · FLATTENED",
    A: FLATTENED,
    yaw: -0.5,
    cap: "Flattened, the volume falls to 0.02: the lines, held in the solid, crowd together and the sheet darkens.",
  },
  {
    name: "FIFTH STATE",
    sub: "A·B",
    full: "FIFTH STATE · ORDER MATTERS",
    A: AB,
    yaw: -0.5,
    cap: "Turn, then shear: the solid lands one way. Swap the order and it lands another — composition is not commutative.",
  },
  {
    name: "SIXTH STATE",
    sub: "inside out",
    full: "SIXTH STATE · INSIDE OUT",
    A: INSIDE_OUT,
    yaw: -0.5,
    cap: "With the determinant below zero the solid is turned inside out; the madder wash is laid on it.",
  },
];
const N = STATES.length;

function matAt(p: number, stateA: (i: number) => number[]) {
  const s = Math.max(0, Math.min(1, p)) * (N - 1),
    i = Math.min(N - 2, Math.floor(s)),
    f = s - i;
  return lerpMat3(stateA(i), stateA(i + 1), f);
}
const yawAt = (p: number) => {
  const s = Math.max(0, Math.min(1, p)) * (N - 1),
    i = Math.min(N - 2, Math.floor(s)),
    f = s - i;
  return STATES[i].yaw + (STATES[i + 1].yaw - STATES[i].yaw) * f;
};
const stateOf = (p: number) => Math.round(Math.max(0, Math.min(1, p)) * (N - 1));
const num = (v: number) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);

// ---------- the codex (the hero's, verbatim — the plate's explanation, opened with ?) ----------
const CODEX = `<p>A 3&times;3 matrix <em>A</em> is a rule that sends every point of space to another: the unit cube goes to the
solid whose edges are the columns of <em>A</em>. Its volume is multiplied by the determinant, <em>det A</em>. When <em>det A</em> is
less than one the solid is squeezed, at zero it is flattened into a sheet, and below zero it is turned inside out.</p>
<p>The hatching is cut in the cube's own space and carried along with the solid, so it is <em>conserved ink</em>: when the volume grows
the same lines spread, when it shrinks they crowd and darken. This is exact: the density of lines per unit of volume is
1/|<em>det A</em>| times its value in the cube.</p>
<p><em>Exact.</em> The matrices, the determinant (read under Fig. 2) and the corner in Fig. 3 are computed, not drawn by eye. The pull
moves entry by entry between neighbouring states.</p>`;

// ---------- layouts (world units — the hero's, landscape and portrait) ----------
interface PlateLayoutLike {
  W: number;
  H: number;
  portrait: boolean;
  plate: number[] | null;
}
interface Ruler {
  y: number;
  x0: number;
  x1: number;
  nums: boolean;
  lab: number;
  sub: number;
  labY: number;
}
interface PlateLayoutOf {
  head: { y: number; size: number };
  titleY: number;
  title: { s: string; y: number }[];
  titleSize: number;
  subY: number;
  subSize: number;
  fig1: number[];
  fig1Label: number[][];
  fig1Size: number;
  fig2: number[];
  fig2Label: number[];
  fig2Left: boolean;
  det: number[];
  detSize: number;
  labelSize: number;
  roundel: number[];
  r3Label: number[][];
  r3Note: number[];
  r3NoteSize: number;
  r3NoteW: number;
  r3Size: number;
  ruler: Ruler;
  rulerName: { y: number; size: number } | null;
}

function layoutOf(L: PlateLayoutLike): PlateLayoutOf {
  const [x0, y0, x1, y1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
  if (!L.portrait)
    return {
      head: { y: 100, size: 16 },
      titleY: 172,
      title: [{ s: "MATRICES AS TRANSFORMATIONS.", y: 176 }],
      titleSize: 50,
      subY: 222,
      subSize: 28,
      fig1: [110, 262, 350, 350],
      fig1Label: [[285, 650]],
      fig1Size: 17,
      fig2: [470, 240, 960, 575],
      fig2Label: [950, 808],
      fig2Left: false,
      det: [950, 856],
      detSize: 30,
      labelSize: 17,
      roundel: [1622, 456, 160],
      r3Label: [[1622, 668]],
      r3Note: [1622, 708],
      r3NoteSize: 25,
      r3NoteW: 330,
      r3Size: 17,
      ruler: { y: 930, x0: 300, x1: 1620, nums: false, lab: 16, sub: 20, labY: 968 },
      rulerName: null,
    };
  return {
    head: { y: 150, size: 27 },
    titleY: 262,
    title: [
      { s: "MATRICES AS", y: 258 },
      { s: "TRANSFORMATIONS.", y: 338 },
    ],
    titleSize: 74,
    subY: 400,
    subSize: 44,
    fig1: [90, 1200, 340, 330],
    fig1Label: [
      [260, 1568],
      [260, 1598],
    ],
    fig1Size: 23,
    fig2: [60, 430, 960, 640],
    fig2Label: [110, 1096],
    fig2Left: true,
    det: [300, 1150],
    detSize: 46,
    labelSize: 24,
    roundel: [770, 1370, 150],
    r3Label: [
      [770, 1568],
      [770, 1598],
    ],
    r3Note: [770, 1644],
    r3NoteSize: 28,
    r3NoteW: 480,
    r3Size: 23,
    ruler: { y: 1730, x0: 130, x1: 950, nums: true, lab: 40, sub: 0, labY: 1778 },
    rulerName: { y: 1806, size: 28 },
  };
}
const pathPt = (ruler: Ruler, p: number) => [ruler.x0 + p * (ruler.x1 - ruler.x0), ruler.y];

// The figcaption's live sentence per state (PlateStage's sr-only aria-live region).
const STATE_DESC = [
  "the unit cube stands rigid: a linear map carries the whole space with it",
  "a shear slides each layer over the one below; the volume, and the ink, is unchanged",
  "a stretch to det A = 2 doubles the volume; the hatching spreads over twice the space",
  "flattened, det A = 0.02 — the lines crowd together and the sheet darkens",
  "A·B ≠ B·A — composition is not commutative, though determinants multiply",
  "inside out, det A < 0 — the madder wash is laid on the reversed solid",
];

// ---------- the engraving apparatus (the hero's, verbatim) ----------
const ELEV = 0.4; // the camera's elevation above the solid's horizon
const FOV = 24; // the solid's camera field of view
const MAXFREE = (50 * Math.PI) / 180; // the free-drag turn is clamped to ±50°
const WASH_ON = 0.38; // the madder wash's full bloom
const CORNERS: number[][] = [];
for (let i = 0; i < 8; i++) CORNERS.push([i & 1, (i >> 1) & 1, (i >> 2) & 1]);
// ground offset of a point's shadow per unit of height (light from the upper left)
const SHADOW_K = [0.705, -1, -0.385];
const FIELDS = `vec3 fields(vec3 p, vec2 uv){
  vec3 q=abs(p-0.5); float u,v;
  if(q.x>=q.y && q.x>=q.z){ u=p.y; v=p.z; } else if(q.y>=q.z){ u=p.z; v=p.x; } else { u=p.x; v=p.y; }
  return vec3(u, 0.5*u+0.866*v, -0.5*u+0.866*v) / uPeriod;
}`;
const TONE = "float toneAdd(vec3 p, vec2 uv){ return 0.16*(1.0-p.y) - 0.04; }";

export default function MatricesScene() {
  const { step, setStep, report } = useLesson();
  // The teaching margin reads the lesson's observations straight from the curriculum.
  const steps = useMemo(() => findLesson("matrices-as-transformations")?.steps ?? [], []);

  const [met, setMet] = useState(false);
  const [notes, setNotes] = useState<readonly string[]>([]);
  const [order, setOrder] = useState<"AB" | "BA">("AB");

  // Live notes as script marginalia — the newest first, at most three, no repeats.
  const log = useCallback((note: string) => {
    setNotes((cur) => (cur[0] === note ? cur : [note, ...cur.filter((n) => n !== note)].slice(0, 3)));
  }, []);

  // Shared with the mount, which runs once: the free-drag turn, the turn tally,
  // the order swap, the met latch and the two instrument callbacks.
  const yawRef = useRef(0);
  const rotRef = useRef(0);
  const swapGoalRef = useRef(0);
  const swapTRef = useRef(0);
  const ordersSeenRef = useRef<Set<string>>(new Set(["AB"]));
  const metRef = useRef(false);
  // The teaching checks' latches: step 0's pull, step 5's free-drag tally, and the
  // crossing-zero detector (null until the first frame sets it).
  const pulledRef = useRef(false);
  const triesRef = useRef(0);
  const prevDetRef = useRef<number | null>(null);
  const swapRef = useRef<() => void>(() => {});
  const resetRef = useRef<() => void>(() => {});

  // A new observation starts the challenge and the notes fresh.
  useEffect(() => {
    setMet(false);
    setNotes([]);
    setOrder("AB");
  }, [step]);

  // The lesson layout (LessonHud's own log) reads the same status the margin does.
  useEffect(() => report({ met, notes }), [met, notes, report]);

  // Step 4's instrument: swap A·B ↔ B·A and watch the solid land another way.
  const swapOrder = useCallback(() => {
    const next = swapGoalRef.current === 0 ? "BA" : "AB";
    swapGoalRef.current = next === "BA" ? 1 : 0;
    ordersSeenRef.current.add(next);
    setOrder(next);
    log(
      next === "BA"
        ? "Order swapped: B·A — the turn acts first, then the shear. The solid lands another way."
        : "Order restored: A·B — the shear acts first.",
    );
  }, [log]);

  const reset = useCallback(() => {
    yawRef.current = 0;
    rotRef.current = 0;
    swapGoalRef.current = 0;
    swapTRef.current = 0;
    ordersSeenRef.current = new Set(["AB"]);
    setOrder("AB");
    log("The bench is reset: the solid stands square again.");
  }, [log]);

  useEffect(() => {
    swapRef.current = swapOrder;
    resetRef.current = reset;
  }, [swapOrder, reset]);

  const mount = useCallback(
    (host: PlateHost): PlateScene => {
      const sheet = host.sheet;
      const pull = host.pull;
      const burin = createBurin(sheet);
      const { scene } = burin;

      // ---- the three figures: Fig. 2 the solid under A, Fig. 1 the cube with its basis
      // vectors, Fig. 3 one corner magnified. The first view's camera drives the shadow map.
      const camM = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
      const camF = new THREE.PerspectiveCamera(30, 1, 0.5, 60);
      const camR = new THREE.PerspectiveCamera(28, 1, 0.05, 20);
      const viewM = burin.view(camM, [0, 0, 1, 1]);
      const viewF = burin.view(camF, [0, 0, 1, 1]);
      const viewR = burin.view(camR, [0, 0, 1, 1], { circle: true });

      // ---- materials: conserved-ink hatching cut in the solid's own space ----
      const common = {
        glsl: FIELDS,
        toneGLSL: TONE,
        period: [0.05, 0.05, 0.062],
        wash: PIGMENT["linear-algebra"],
        washAlpha: 0,
        thr: [0.0, 0.5, 0.8],
        wMax: 1.8,
        wMin: 0.5,
        minSpacing: 5,
        tone: { bias: 0.0, gain: 0.82 },
        seed: 3,
      };
      const matOut = burin.material({ ...common, side: THREE.FrontSide });
      const matOut1 = burin.material({ ...common, minSpacing: 8, thr: [0.0, 0.55, 0.97], period: [0.1, 0.1, 0.12], wash: null, side: THREE.FrontSide, seed: 5 });
      const matIn = burin.material({ ...common, tone: { bias: -0.26, gain: 0.82 }, side: THREE.BackSide });
      // the inside-out solid is seen from behind: flip the facing test so its hatching reads
      matIn.fragmentShader = matIn.fragmentShader.replace("if(!gl_FrontFacing) N=-N;", "if(gl_FrontFacing) N=-N;");

      // ---- the solid, the identity cube (Fig. 1), the shadow and its catcher ----
      const geo = new THREE.BoxGeometry(1, 1, 1);
      geo.translate(0.5, 0.5, 0.5);
      const group = new THREE.Group();
      const mesh = new THREE.Mesh(geo, matOut);
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      scene.add(group);
      const group1 = new THREE.Group();
      group1.position.set(40, 0, 0);
      const mesh1 = new THREE.Mesh(geo, matOut1);
      mesh1.position.set(-0.5, 0, -0.5);
      group1.add(mesh1);
      scene.add(group1);
      burin.shadow({ center: [0, 1, 0], radius: 3.6, res: 2048 });
      const catcherMesh = burin.catcher(11, 0, { period: 0.05, wMax: 1.9 });
      burin.edges.width = 1.5;
      {
        const cm = catcherMesh.material;
        cm.fragmentShader = cm.fragmentShader.replace("sh*0.75", "sh*0.68");
        cm.uniforms.uThr.value.set(0.04, 0.5, 0.9);
        cm.needsUpdate = true;
      }

      const setMaterials = (det: number, a: number) => {
        const inside = det < 0;
        mesh.material = inside ? matIn : matOut;
        matIn.uniforms.uWashA.value = a;
        matOut.uniforms.uWashA.value = 0;
      };
      const setPeriods = (k: number) => {
        // phones draw the same lines at twice the period, so the hatching holds its
        // spacing at a third of the size
        matOut.uniforms.uPeriod.value.set(0.05 * k, 0.05 * k, 0.062 * k);
        matIn.uniforms.uPeriod.value.set(0.05 * k, 0.05 * k, 0.062 * k);
        matOut1.uniforms.uPeriod.value.set(0.1 * k, 0.1 * k, 0.12 * k);
        catcherMesh.material.uniforms.uPeriod.value.set(0.05 * k, 0.05 * k, 0.05 * k);
      };

      // ---- the border ink, cut once per layout (the first build ran before mount, so the
      // initial cut happens here; build() only fires on orientation flips) ----
      let LY: PlateLayoutOf = layoutOf(sheet.layout);
      const border = new B.Ink();
      const cutBorder = (L: PlateLayoutLike) => {
        const [px, py, px1, py1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
        borderInk(border, [px + 18, py + 18, px1 - 18, py1 - 18]);
        border.instant("main");
        border.build();
      };
      cutBorder(sheet.layout);

      // ---- re-cut the pull onto the ruler (ruling a) and hand over the free-drag turn ----
      pull.setPath((p: number) => pathPt(LY.ruler, p));
      pull.onFreeDrag = (dx: number, _dy: number, phase: string) => {
        if (phase === "move") {
          const dTheta = dx * 0.008;
          yawRef.current += dTheta;
          rotRef.current += Math.abs(dTheta);
        }
      };
      const q = new URLSearchParams(location.search);
      const yaw0 = q.get("yaw");
      if (yaw0 !== null) yawRef.current = +yaw0;

      // ---- keyboard: R resets the bench; S swaps the order at step 4 (Space/Enter stay with the pull) ----
      host.onKey((event: KeyboardEvent) => {
        const k = event.key;
        if (k === "r" || k === "R") {
          event.preventDefault();
          resetRef.current();
          // The bench changed but nothing else did: wake the loop so the pose redraws.
          sheet.invalidate();
          return;
        }
        if (host.step === 4 && (k === "s" || k === "S")) {
          event.preventDefault();
          swapRef.current();
          // The swap animates between A·B and B·A: wake the loop to run the animation.
          sheet.invalidate();
        }
      });

      // ---- the swap's pointer control: a real button in the overlay, shown only at step 4 (A3, E4) ----
      const swapBtn = document.createElement("button");
      swapBtn.type = "button";
      swapBtn.className = "plate-swap";
      swapBtn.textContent = "A·B ⇄ B·A";
      swapBtn.setAttribute("aria-label", "Swap the order of the two matrices, A·B and B·A (key S)");
      swapBtn.hidden = true;
      swapBtn.addEventListener("click", () => { swapRef.current(); sheet.invalidate(); });
      host.overlay.appendChild(swapBtn);

      // ---- a new observation: the swap returns to A·B and the turn tally starts fresh ----
      let lastIdx = -1;
      host.onStep((idx: number) => {
        swapBtn.hidden = idx !== 4;
        if (idx === lastIdx) return;
        lastIdx = idx;
        swapGoalRef.current = 0;
        swapTRef.current = 0;
        ordersSeenRef.current = new Set(["AB"]);
        rotRef.current = 0;
        metRef.current = false;
      });