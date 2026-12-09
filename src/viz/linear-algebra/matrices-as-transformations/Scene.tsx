"use client";

/**
 * Matrices as transformations — PL. XXII, the first copperplate lesson.
 *
 * A 3×3 matrix A transforms the unit cube: the columns of A are the images of
 * the basis vectors, and det A multiplies the solid's volume. The reader pulls
 * a surveyor's mark along the ruler at the foot of the plate; the mark IS the
 * step control, so its six states are the lesson's six observations:
 *   0. the cube stands rigid — a linear map carries the whole space.
 *   1. A shear keeps the volume: each layer slides; the ink is unchanged.
 *   2. a stretch to |det A| = 2 doubles the volume; the hatching spreads.
 *   3. flattened, det A = 0.02 — the lines crowd and the sheet darkens.
 *   4. A·B ≠ B·A — composition is not commutative.
 *   5. Below zero, the solid turns inside out: the madder wash marks it.
 *
 * The engraving is ported from sketches/plates/matrices.html (the burin, the
 * conserved-ink hatching, the three cameras, the roundel). The teaching logic —
 * the per-step `met` checks, the `log(...)` live notes, `report({met, notes})`
 * and the keyboard handlers — is kept, re-keyed on the plate's own determinant
 * and the free-drag turn. The pull's mark is cut by PlateStage, not here.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { findLesson } from "@/content/curriculum";
import { useLesson } from "@/features/lesson/context";
import PlateMargin from "@/features/lesson/PlateMargin";
import PlateStage, { type PlateHost, type PlateScene } from "@/viz/plate/PlateStage";
import { createBurin, THREE } from "@/viz/plate/burin3d.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { PAL } from "@/viz/plate/engine/plate.js";
import { B, engraveText, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { applyTurn, checkMet, parseYaw } from "./checks";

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
}

// The Scene's own six states: the hero supplies the engraving apparatus, the
// lesson supplies the state list (ruling c). Each state serves one of the lesson's
// observations. The caption (a step's prompt), the description (its claim) and the codex all come from the lesson, never from here.
const STATES: readonly PlateState[] = [
  {
    name: "FIRST STATE",
    sub: "the cube",
    full: "FIRST STATE · THE CUBE",
    A: I3,
    yaw: -0.62,
  },
  {
    name: "SECOND STATE",
    sub: "a shear",
    full: "SECOND STATE · A SHEAR",
    A: SHEAR3,
    yaw: -0.5,
  },
  {
    name: "THIRD STATE",
    sub: "a stretch",
    full: "THIRD STATE · A STRETCH",
    A: STRETCH,
    yaw: -0.5,
  },
  {
    name: "FOURTH STATE",
    sub: "flattened",
    full: "FOURTH STATE · FLATTENED",
    A: FLATTENED,
    yaw: -0.5,
  },
  {
    name: "FIFTH STATE",
    sub: "A·B",
    full: "FIFTH STATE · ORDER MATTERS",
    A: AB,
    yaw: -0.5,
  },
  {
    name: "SIXTH STATE",
    sub: "inside out",
    full: "SIXTH STATE · INSIDE OUT",
    A: INSIDE_OUT,
    yaw: -0.5,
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
  /** Centres (world units) of the turn buttons and the swap button: off the ruler, beside the figure they act on. */
  turnAt: number[];
  swapAt: number[];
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
      turnAt: [640, 832],
      swapAt: [1622, 830],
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
    turnAt: [868, 1138],
    swapAt: [606, 1138],
  };
}
const pathPt = (ruler: Ruler, p: number) => [ruler.x0 + p * (ruler.x1 - ruler.x0), ruler.y];

// ---------- the engraving apparatus (the hero's, verbatim) ----------
const ELEV = 0.4; // the camera's elevation above the solid's horizon
const FOV = 24; // the solid's camera field of view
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

// A step's "met" note, logged once when the check first passes.
const MET_NOTE = [
  "The whole space moved with the mark, and came back to rest.",
  "The solid turned and the ink stayed the same: a shear keeps the volume.",
  "det A = 2: twice the volume, the same ink spread thinner.",
  "det A is almost zero: the lines crowd, and the depth is lost.",
  "Both orders seen: A·B and B·A land the solid in different places.",
  "The solid is turned inside out: det A is below zero.",
];
const ZERO_NOTE = "The determinant crossed zero: the solid passed through a sheet and came out turned inside out.";

export default function MatricesScene() {
  const { step, setStep, report } = useLesson();
  // The margin, the caption and the codex all read the lesson's observations from the curriculum.
  const steps = useMemo(() => findLesson("matrices-as-transformations")?.steps ?? [], []);

  const [met, setMet] = useState(false);
  const [notes, setNotes] = useState<readonly string[]>([]);

  // Live notes as script marginalia — the newest first, at most three, no repeats.
  const log = useCallback((note: string) => {
    setNotes((cur) => (cur[0] === note ? cur : [note, ...cur.filter((n) => n !== note)].slice(0, 3)));
  }, []);

  // Shared with the mount, which runs once.
  const yawRef = useRef(0);
  const turnRef = useRef(0);
  const swapGoalRef = useRef(0);
  const swapTRef = useRef(0);
  const ordersSeenRef = useRef<string[]>(["AB"]);
  const metRef = useRef(false);
  const farthestRef = useRef(0);
  const prevDetRef = useRef<number | null>(null);
  const swapRef = useRef<() => void>(() => {});
  const resetRef = useRef<() => void>(() => {});

  // The one turn: pointer drag, the [ ] keys and the turn buttons all come here.
  const turnBy = useCallback((dTheta: number) => {
    const r = applyTurn(yawRef.current, turnRef.current, dTheta);
    yawRef.current = r.yaw;
    turnRef.current = r.turn;
  }, []);

  // The lesson layout (LessonHud's own log, where it still applies) reads the same status the margin does.
  useEffect(() => report({ met, notes }), [met, notes, report]);

  // Step 4's instrument: swap A·B ↔ B·A and watch the solid land another way.
  const swapOrder = useCallback(() => {
    const next = swapGoalRef.current === 0 ? "BA" : "AB";
    swapGoalRef.current = next === "BA" ? 1 : 0;
    if (!ordersSeenRef.current.includes(next)) ordersSeenRef.current = [...ordersSeenRef.current, next];
    log(
      next === "BA"
        ? "Order swapped: B·A — the turn acts first, then the shear. The solid lands another way."
        : "Order restored: A·B — the shear acts first.",
    );
  }, [log]);

  const reset = useCallback(() => {
    yawRef.current = 0;
    turnRef.current = 0;
    swapGoalRef.current = 0;
    swapTRef.current = 0;
    ordersSeenRef.current = ["AB"];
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
      // the inside-out solid is seen from behind: its facing test is flipped so the hatching reads (F4)
      const matIn = burin.material({ ...common, tone: { bias: -0.26, gain: 0.82 }, side: THREE.BackSide, flipFacing: true });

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
      const catcherMesh = burin.catcher(11, 0, { period: 0.05, wMax: 1.9, shadowGain: 0.68 });
      catcherMesh.material.uniforms.uThr.value.set(0.04, 0.5, 0.9);
      burin.edges.width = 1.5;

      const setMaterials = (det: number, a: number) => {
        mesh.material = det < 0 ? matIn : matOut;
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
      let DMAX: number | null = null;
      let border = new B.Ink();
      const cutBorder = (L: PlateLayoutLike) => {
        const [px, py, px1, py1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
        border = new B.Ink();
        borderInk(border, [px + 18, py + 18, px1 - 18, py1 - 18]);
        border.instant("main");
        border.build();
      };
      cutBorder(sheet.layout);

      // ---- the pose: the solid stands on the plate, the cameras frame it and the corner ----
      const toM4 = (A: number[], off: number[]) => {
        const m = new THREE.Matrix4();
        m.set(A[0], A[1], A[2], off[0], A[3], A[4], A[5], off[1], A[6], A[7], A[8], off[2], 0, 0, 0, 1);
        return m;
      };
      // camera distance that frames the solid AND its cast shadow in the view rect
      const frame = (view: any, A: number[], yaw: number, extra = 0.88) => {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cen = mv3(A, [0.5, 0.5, 0.5]);
        let minY = 1e9;
        for (const c of CORNERS) minY = Math.min(minY, mv3(A, c)[1]);
        const pts: number[][] = [];
        for (const c of CORNERS) {
          const w = mv3(A, c), l = [w[0] - cen[0], w[1] - minY, w[2] - cen[2]];
          const x = l[0] * cy + l[2] * sy, z = -l[0] * sy + l[2] * cy, y = l[1];
          pts.push([x, y, z], [x + y * SHADOW_K[0], 0, z + y * SHADOW_K[2]]);
        }
        const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
        for (const v of pts) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], v[i]); mx[i] = Math.max(mx[i], v[i]); }
        const c3 = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
        const ce = Math.cos(ELEV), se = Math.sin(ELEV);
        let hw = 0, hh = 0, hd = 0;
        for (const v of pts) {
          const x = v[0] - c3[0], y = v[1] - c3[1], z = v[2] - c3[2];
          hw = Math.max(hw, Math.abs(x)); hh = Math.max(hh, Math.abs(y * ce - z * se)); hd = Math.max(hd, Math.abs(y * se + z * ce));
        }
        const aspect = view.rect[2] / view.rect[3], th = Math.tan((FOV * Math.PI) / 360);
        const d = Math.max(hh / (extra * th), hw / (extra * th * aspect)) + hd;
        return { d, c3, minY, cen };
      };
      let cornerCache: number[] | null = null;
      const poseSolid = (A: number[], p: number) => {
        if (DMAX === null) { DMAX = 0; for (let i = 0; i < N; i++) DMAX = Math.max(DMAX, frame(viewM, STATES[i].A, STATES[i].yaw).d); }
        const yaw = yawAt(p) + yawRef.current;
        const f = frame(viewM, A, yaw), cen = f.cen, minY = f.minY;
        // the solid stands on the plate: its lowest point rests on y = 0, its centroid on the vertical axis
        group.rotation.y = yaw;
        mesh.matrix.copy(toM4(A, [-cen[0], -minY, -cen[2]]));
        mesh.matrixWorldNeedsUpdate = true;
        group.updateMatrixWorld(true);
        // camera: the dolly is only partly freed from the solid's size, so spread and crowding stay readable
        const dist = Math.pow(f.d, 0.5) * Math.pow(DMAX, 0.5);
        const target = new THREE.Vector3(...f.c3), ce = Math.cos(ELEV), se = Math.sin(ELEV);
        camM.position.set(target.x, target.y + dist * se, target.z + dist * ce);
        camM.lookAt(target);
        camM.updateMatrixWorld();
        // Fig. 1: the identity cube, its own turn
        group1.rotation.y = STATES[0].yaw;
        const d1 = 3.9;
        camF.position.set(40, 0.5 + d1 * Math.sin(0.5), d1 * Math.cos(0.5));
        camF.lookAt(40, 0.5, 0);
        // Fig. 3: a camera close to the corner A(1,1,1), aimed a little toward the solid's heart so the corner has a body
        const cl = mv3(A, [1, 1, 1]), ccen = mv3(A, [0.5, 0.5, 0.5]);
        const loc = (v: number[]) => new THREE.Vector3(v[0] - cen[0], v[1] - minY, v[2] - cen[2]).applyMatrix4(group.matrixWorld);
        const cw = loc(cl), hwv = loc(ccen);
        cornerCache = cw.toArray();
        const aim = cw.clone().addScaledVector(hwv.clone().sub(cw).normalize(), 0.17), dir = camM.position.clone().sub(cw).normalize();
        camR.position.copy(aim).addScaledVector(dir, 1.1);
        camR.lookAt(aim);
      };
      const P1 = (x: number, y: number, z: number) => {
        const v = new THREE.Vector3(x, y, z);
        group1.updateMatrixWorld(true);
        return v.applyMatrix4(mesh1.matrixWorld).toArray();
      };

      // ---- engraved furniture: arrows, the basis vectors, det A, the ruler ----
      const arrow = (ctx: CanvasRenderingContext2D, a: number[], b: number[], w = 2.6) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], Ln = Math.hypot(dx, dy);
        if (Ln < 6) return;
        const ux = dx / Ln, uy = dy / Ln, nx = -uy, ny = ux, hl = Math.min(Ln * 0.4, 20 * (w / 2.6)), hw = hl * 0.3;
        const sx = b[0] - ux * hl, sy = b[1] - uy * hl;
        ctx.save();
        ctx.fillStyle = PAL.ink;
        ctx.beginPath(); ctx.moveTo(a[0] + nx * 0.3, a[1] + ny * 0.3); ctx.lineTo(sx + nx * w * 0.5, sy + ny * w * 0.5); ctx.lineTo(sx - nx * w * 0.5, sy - ny * w * 0.5); ctx.lineTo(a[0] - nx * 0.3, a[1] - ny * 0.3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(sx - ux * hl * 0.18 + nx * hw, sy - uy * hl * 0.18 + ny * hw); ctx.lineTo(sx + ux * hl * 0.1, sy + uy * hl * 0.1); ctx.lineTo(sx - ux * hl * 0.18 - nx * hw, sy - uy * hl * 0.18 - ny * hw); ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      const subLabel = (ctx: CanvasRenderingContext2D, base: string, sub: string, x: number, y: number, size: number, pp: number) => {
        engraveText(ctx, base, x, y, { size, italic: true, weight: 500, align: "left", p: pp });
        engraveText(ctx, sub, x + size * 0.5, y + size * 0.26, { size: size * 0.6, italic: false, weight: 500, align: "left", p: pp });
      };
      const drawVectors = (ctx: CanvasRenderingContext2D, pp: number) => {
        if (pp <= 0) return;
        const o = burin.project(P1(0, 0, 0), viewF);
        const ends = [P1(1, 0, 0), P1(0, 1, 0), P1(0, 0, 1)].map((v) => burin.project(v, viewF));
        const names = ["1", "2", "3"], sz = LY.fig1Size * 1.25;
        ends.forEach((e: number[], i: number) => {
          const dx = e[0] - o[0], dy = e[1] - o[1], l = Math.hypot(dx, dy) || 1;
          const tip = [o[0] + dx, o[1] + dy];
          arrow(ctx, o, [o[0] + (tip[0] - o[0]) * pp, o[1] + (tip[1] - o[1]) * pp], 3.4);
          if (pp >= 1) subLabel(ctx, "e", names[i], tip[0] + (dx / l) * 10 - (dx < 0 ? sz * 0.9 : 0), tip[1] + (dy / l) * 14 + (dy > 0 ? sz * 0.5 : 0), sz, 1);
        });
      };
      const drawDet = (ctx: CanvasRenderingContext2D, det: number, pp: number) => {
        const [x, y] = LY.det, s = LY.detSize;
        engraveText(ctx, "det A =", x - 6, y, { size: s, italic: true, weight: 600, align: "right", p: pp });
        engraveText(ctx, num(det), x + 10, y, { size: s, weight: 600, track: 0.04, align: "left", p: pp });
      };
      const drawRuler = (ctx: CanvasRenderingContext2D, st: number, pp: number, wb = 600) => {
        const R = LY.ruler, w = R.x1 - R.x0, y = R.y;
        ctx.save();
        ctx.strokeStyle = PAL.ink; ctx.fillStyle = PAL.ink; ctx.lineCap = "butt";
        const reach = R.x0 + w * pp;
        ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(R.x0 - 24, y); ctx.lineTo(Math.min(reach, R.x1 + 24), y); ctx.stroke();
        ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(R.x0 - 24, y + 6); ctx.lineTo(Math.min(reach, R.x1 + 24), y + 6); ctx.stroke();
        for (let i = 0; i <= (N - 1) * 5; i++) {
          const x = R.x0 + (w * i) / ((N - 1) * 5);
          if (x > reach) break;
          const major = i % 5 === 0;
          ctx.lineWidth = major ? 1.8 : 0.8;
          ctx.beginPath(); ctx.moveTo(x, y + (major ? 16 : 11)); ctx.lineTo(x, y - (major ? 14 : 6)); ctx.stroke();
        }
        ctx.restore();
        const ROM = ["I", "II", "III", "IV", "V", "VI"];
        for (let i = 0; i < N; i++) {
          const x = R.x0 + (w * i) / (N - 1), on = i === st, a = on ? 1 : 0.62;
          if (R.nums) engraveText(ctx, ROM[i], x, R.labY, { size: R.lab, weight: on ? 800 : wb - 100, track: 0.1, p: pp, alpha: a });
          else {
            engraveText(ctx, STATES[i].name, x, R.labY, { size: R.lab, weight: on ? 800 : 600, track: 0.14, p: pp, alpha: a });
            engraveText(ctx, STATES[i].sub, x, R.labY + R.sub + 2, { size: R.sub, italic: true, weight: 400, p: pp, alpha: a });
          }
        }
        if (LY.rulerName) engraveText(ctx, STATES[st].full, (R.x0 + R.x1) / 2, LY.rulerName.y, { size: LY.rulerName.size, weight: wb, track: 0.12, p: pp });
      };

      // ---- re-cut the pull onto the ruler (ruling a) and hand over the free-drag turn ----
      pull.setPath((p: number) => pathPt(LY.ruler, p));
      pull.onFreeDrag = (dx: number, _dy: number, phase: string) => {
        if (phase === "move") turnBy(dx * 0.008);
      };
      yawRef.current = parseYaw(new URLSearchParams(location.search).get("yaw"));

      // ---- keyboard: R resets the bench; [ ] turn the solid 5°; S swaps the order at step 4
      // (Space/Enter stay with the pull) ----
      const FIVE = (5 * Math.PI) / 180;
      host.onKey((event: KeyboardEvent) => {
        const k = event.key;
        if (k === "r" || k === "R") {
          event.preventDefault();
          resetRef.current();
        } else if (k === "[" || k === "]") {
          event.preventDefault();
          turnBy(k === "[" ? -FIVE : FIVE);
        } else if (host.step === 4 && (k === "s" || k === "S")) {
          event.preventDefault();
          swapRef.current();
        } else return;
        sheet.invalidate(); // the pose changed and nothing else did: wake the loop
      });

      // ---- real buttons in the overlay (A3, B3, E4): the swap (step 4 only) and the turn ----
      const button = (cls: string, text: string, label: string, onClick: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = cls;
        b.textContent = text;
        b.setAttribute("aria-label", label);
        b.addEventListener("click", () => { onClick(); sheet.invalidate(); });
        host.overlay.appendChild(b);
        return b;
      };
      const swapBtn = button("plate-swap", "A·B ⇄ B·A", "Swap the order of the two matrices, A·B and B·A (key S)", () => swapRef.current());
      swapBtn.hidden = true;
      const turns = document.createElement("div");
      turns.className = "plate-turns";
      host.overlay.appendChild(turns);
      turns.appendChild(button("plate-turn", "↶", "Turn the solid left (key [)", () => turnBy(-FIVE)));
      turns.appendChild(button("plate-turn", "↷", "Turn the solid right (key ])", () => turnBy(FIVE)));
      // The buttons sit at plate-world points, so they follow the plate's fit and never land on the ruler.
      let placed = "";
      const placeButtons = (L: { ox: number; oy: number; scale: number }) => {
        const key = `${L.ox}|${L.oy}|${L.scale}|${LY.turnAt}`;
        if (key === placed) return;
        placed = key;
        for (const [el, [x, y]] of [[turns, LY.turnAt], [swapBtn, LY.swapAt]] as const) {
          el.style.left = `${L.ox + x * L.scale}px`;
          el.style.top = `${L.oy + y * L.scale}px`;
        }
      };

      // ---- a new observation: the challenge, the notes and the tallies start fresh (B6: the one place) ----
      let lastIdx = -1;
      host.onStep((idx: number) => {
        swapBtn.hidden = idx !== 4;
        if (idx === lastIdx) return;
        lastIdx = idx;
        swapGoalRef.current = 0;
        swapTRef.current = 0;
        ordersSeenRef.current = ["AB"];
        turnRef.current = 0;
        farthestRef.current = 0;
        metRef.current = false;
        setMet(false);
        setNotes([]);
      });

      let washA = 0;
      return {
        build(layout: PlateLayoutLike) {
          LY = layoutOf(layout);
          DMAX = null;
          cutBorder(layout);
        },
        draw(ctx: CanvasRenderingContext2D, t: number, L: PlateLayoutLike, dt = 0.016) {
          // ---- the swap eases between A·B and B·A at step 4
          let busy = false;
          const goal = swapGoalRef.current;
          if (Math.abs(goal - swapTRef.current) > 0.002) {
            swapTRef.current += (goal - swapTRef.current) * Math.min(1, dt * 6);
            busy = true;
          } else swapTRef.current = goal;
          const p = pull.value as number;
          const A = matAt(p, (i) => (i === 4 ? lerpMat3(AB, BA, swapTRef.current) : STATES[i].A));
          const det = det3(A), st = stateOf(p);
          LY = layoutOf(L);
          placeButtons(sheet.layout);
          const wb = L.portrait ? 700 : 600;

          // ---- the wash: blooms when det < 0, burnished at once when it returns
          if (det < 0) {
            if (washA < WASH_ON) {
              washA = sheet.reduced || sheet.still ? WASH_ON : Math.min(WASH_ON, washA + (dt / 0.8) * WASH_ON);
              busy = busy || washA < WASH_ON;
            }
          } else washA = 0;
          setMaterials(det, washA);
          setPeriods(L.portrait ? 2 : 1);

          // ---- the teaching checks (B): the pure checkMet decides; the loop only feeds it
          const stepNow = host.step;
          farthestRef.current = Math.max(farthestRef.current, Math.abs(p));
          if (prevDetRef.current !== null && Math.sign(prevDetRef.current) !== Math.sign(det) && det !== 0) log(ZERO_NOTE);
          prevDetRef.current = det;
          if (!metRef.current && checkMet({ step: stepNow, value: p, dragging: pull.dragging, stations: N, farthest: farthestRef.current, turn: turnRef.current, ordersSeen: ordersSeenRef.current, det })) {
            metRef.current = true;
            setMet(true);
            log(MET_NOTE[stepNow]);
          }

          // ---- views
          viewF.rect = LY.fig1.slice();
          viewM.rect = LY.fig2.slice();
          const [rcx, rcy, rr] = LY.roundel;
          viewR.rect = [rcx - rr, rcy - rr, rr * 2, rr * 2];
          poseSolid(A, p);
          burin.render();

          // ---- ink: border, lettering
          const k = (a: number, b: number) => Math.max(0, Math.min(1, (t - a) / b));
          border.draw(ctx);
          const H = LY.head;
          engraveText(ctx, "PART II · LINEAR ALGEBRA", L.plate![0] + 48, H.y, { size: H.size, weight: wb, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. XXII.", L.plate![2] - 48, H.y + (L.portrait ? 0 : 2), { size: L.portrait ? 34 : 30, weight: wb, track: 0.1, align: "right", p: k(0.2, 1) });
          for (const ln of LY.title) engraveText(ctx, ln.s, L.W / 2, ln.y, { size: LY.titleSize, weight: wb, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, "What does a matrix do to space?", L.W / 2, LY.subY, { size: LY.subSize, italic: true, weight: L.portrait ? 500 : 400, p: k(2.2, 1.4) });
          const lab = (s: string, [x, y]: number[], size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, weight: wb, track: 0.14, p: k(tt, 1.2), ...o });
          LY.fig1Label.forEach((c, i) => lab(L.portrait ? (i ? "UNCHANGED" : "FIG. 1 · THE CUBE,") : "FIG. 1 · THE CUBE, UNCHANGED", c, LY.fig1Size, 2.8));
          drawVectors(ctx, k(3.2, 1.4));
          lab("FIG. 2 · THE SOLID AFTER A", LY.fig2Label, LY.labelSize, 3.0, { align: LY.fig2Left ? "left" : "center" });
          drawDet(ctx, det, k(3.4, 1));
          const corner = cornerCache ? burin.project(cornerCache, viewM) : null;
          if (corner) {
            const dx = rcx - corner[0], dy = rcy - corner[1], dl = Math.hypot(dx, dy) || 1;
            const to = [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)];
            leader(ctx, corner, to, { p: k(3.6, 1.2), w: 1.1 });
          }
          roundelFrame(ctx, rcx, rcy, rr, { p: k(3.4, 1.4), w: 2.8 });
          LY.r3Label.forEach((c, i) => lab(i === 0 ? (L.portrait ? "FIG. 3 · ONE CORNER," : "FIG. 3 · ONE CORNER, MAGNIFIED") : "MAGNIFIED", c, LY.r3Size, 3.8));
          const note = wrapLines(ctx, "Where the solid grows the lines spread; where it shrinks they crowd.", LY.r3NoteW, { size: LY.r3NoteSize, italic: true, weight: 400 });
          note.forEach((s: string, i: number) => engraveText(ctx, s, LY.r3Note[0], LY.r3Note[1] + i * LY.r3NoteSize * 1.25, { size: LY.r3NoteSize, italic: true, weight: 400, p: k(4.2 + i * 0.4, 1.2) }));
          drawRuler(ctx, st, k(4.4, 1.6), wb);
          return busy || t < 7;
        },
        dispose() {
          burin.dispose();
        },
      };
    },
    [log, turnBy],
  );

  return (
    <div className="plate-frame">
      <PlateStage mount={mount} label={LABEL} steps={steps} />
      <PlateMargin steps={steps} status={{ met, notes }} step={step} setStep={setStep} />
    </div>
  );
}
