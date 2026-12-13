import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { ruggedLoss, type SearchRun } from "./model";
import { LANTERN_R, SURVEY_BOX, toSurveyX, toSurveyY } from "./draw-survey";

export function visiblePrefix(
  path: readonly [number, number][],
  progress: number,
): [number, number][] {
  if (path.length === 0) return [];
  const p = Math.max(0, Math.min(1, progress));
  const count = Math.min(path.length, Math.max(1, Math.round(path.length * p)));
  return path.slice(0, count);
}

export function refusedTickOffsets(
  head: readonly [number, number],
  count: number,
): [number, number][] {
  const out: [number, number][] = [];
  const n = Math.max(0, count);
  for (let i = 0; i < n; i++) {
    const angle = (i / Math.max(1, n)) * Math.PI * 2 + 0.45;
    const radius = 15 + ((i * 5) % 11);
    out.push([head[0] + Math.cos(angle) * radius, head[1] + Math.sin(angle) * radius]);
  }
  return out;
}

function makePath2D(poly: readonly [number, number][]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
  p.closePath();
  return p;
}

function addRibbonWash(
  wash: Wash,
  pts: readonly [number, number][],
  halfWidth: number,
  seed: number,
): void {
  if (pts.length < 2) return;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    left.push([pts[i][0] + nx * halfWidth, pts[i][1] + ny * halfWidth]);
    right.push([pts[i][0] - nx * halfWidth, pts[i][1] - ny * halfWidth]);
  }
  const poly = [...left, ...right.reverse()];
  const path = makePath2D(poly);
  wash.add({
    path,
    polys: [poly],
    color: PIGMENT.optimisation,
    alpha: 0.18,
    t0: 0,
    dur: 0.01,
    seed,
  });
}

function drawClimberAndHalo(ink: B.Ink, wx: number, wy: number): void {
  const [bx0, by0, bx1, by1] = SURVEY_BOX;
  // Dashed lantern halo (LANTERN_R = 90) clipped to SURVEY_BOX
  const dashes = 20;
  for (let i = 0; i < dashes; i++) {
    const a0 = (i / dashes) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2 / dashes) * 0.55;
    const seg: [number, number][] = [];
    for (let k = 0; k <= 4; k++) {
      const a = a0 + (a1 - a0) * (k / 4);
      const px = wx + Math.cos(a) * LANTERN_R;
      const py = wy + Math.sin(a) * LANTERN_R;
      if (px >= bx0 && px <= bx1 && py >= by0 && py <= by1) {
        seg.push([px, py]);
      }
    }
    if (seg.length >= 2) {
      B.stroke(ink, seg, 0.75, { taper: 2, swell: false });
    }
  }

  // Climber figure: cloak triangle, hat brim, and lantern dot
  B.outline(
    ink,
    [
      [wx, wy - 9],
      [wx + 6, wy + 7],
      [wx - 6, wy + 7],
    ],
    { w: 1.4, vary: 0.2, step: 2 },
  );
  B.stroke(
    ink,
    [
      [wx - 6, wy - 10],
      [wx + 6, wy - 10],
    ],
    1.3,
    { taper: 1, swell: false },
  );
  ink.dot(wx + 8, wy - 2, 2.2);
}

export function drawLanterns(
  ink: B.Ink,
  wash: Wash,
  run: SearchRun,
  mode: "hill" | "random",
  progress: number,
): [number, number][] {
  const heads: [number, number][] = [];

  if (mode === "random") {
    const raw = run.paths[0] ?? [];
    const vis = visiblePrefix(raw, progress);
    if (vis.length === 0) return heads;

    let bestPt = vis[0];
    let bestVal = ruggedLoss(bestPt[0], bestPt[1]);

    for (const [x, y] of vis) {
      const wx = toSurveyX(x);
      const wy = toSurveyY(y);
      B.stroke(
        ink,
        [
          [wx - 2.5, wy],
          [wx + 2.5, wy],
        ],
        0.75,
        { taper: 1, swell: false },
      );
      const v = ruggedLoss(x, y);
      if (v < bestVal) {
        bestVal = v;
        bestPt = [x, y];
      }
    }

    const head: [number, number] = [toSurveyX(bestPt[0]), toSurveyY(bestPt[1])];
    drawClimberAndHalo(ink, head[0], head[1]);
    heads.push(head);
    return heads;
  }

  run.paths.forEach((path, idx) => {
    const vis = visiblePrefix(path, progress);
    if (vis.length === 0) return;
    const pts: [number, number][] = vis.map(([x, y]) => [toSurveyX(x), toSurveyY(y)]);
    if (pts.length >= 2) {
      B.stroke(ink, pts, 1.5, { taper: 3 });
      addRibbonWash(wash, pts, 6, idx + 1);
    }

    const head = pts[pts.length - 1];
    if (progress >= 0.95) {
      for (const [tx, ty] of refusedTickOffsets(head, 4)) {
        B.stroke(
          ink,
          [
            [tx - 4, ty - 4],
            [tx + 4, ty + 4],
          ],
          0.9,
          { taper: 1, swell: false },
        );
        B.stroke(
          ink,
          [
            [tx - 4, ty + 4],
            [tx + 4, ty - 4],
          ],
          0.9,
          { taper: 1, swell: false },
        );
      }
    }

    drawClimberAndHalo(ink, head[0], head[1]);
    heads.push(head);
  });

  return heads;
}
