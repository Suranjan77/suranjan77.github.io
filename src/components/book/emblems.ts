/**
 * One small engraved emblem per Part, drawn with the plate engine's burin
 * (src/viz/plate/engine). Ported from the site mock (sketches/plates/site/emblems.js).
 *
 * The ink is cut in the engraver's order (outline, first hatching, crossing,
 * darks) and the track's wash blooms from where the brush touched, under the
 * ink. Everything is in a 100 × 100 box.
 */
import * as Burin from "@/viz/plate/engine/burin.js";

// The engine is untyped JavaScript whose inferred types are narrower than its use (as in the plate Scenes).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const B: any = Burin;
import type { GlyphKind, TrackId } from "@/content/curriculum";

export const PIGMENT: Record<TrackId, string> = {
  "data-structures": "#448679",
  "search-algorithms": "#c18a26",
  "parallel-computing": "#5d79ab",
  "software-systems": "#bd5f40",
  probability: "#c8912e",
  "linear-algebra": "#b4505a",
  calculus: "#6f8a3a",
  "classical-ml": "#c4512f",
  "deep-learning": "#3f4f7a",
  diffusion: "#4f8f80",
  llms: "#3f5fa8",
  optimisation: "#a35a2e",
};

type Part = string | { polys: number[][][]; path: Path2D };
interface Emblem {
  parts: Part[];
  lines: number[][][];
  dots?: number[][][];
  region?: Path2D;
}

const LIGHT: [number, number] = [-0.55, -0.6];

const EMBLEMS: Record<GlyphKind, () => Emblem> = {
  bell: () => ({
    parts: ["M8 82 C 28 82, 34 22, 50 22 C 66 22, 72 82, 92 82 Z"],
    lines: [[[4, 82], [96, 82]]],
  }),
  basis: () => ({
    parts: ["M16 80 L56 80 L84 32 L44 32 Z"],
    lines: [[[16, 80], [10, 90]], [[16, 80], [16, 12]]],
  }),
  tangent: () => ({
    parts: ["M12 82 Q 50 -8 88 82 Z"],
    lines: [[[14, 66], [48, 26]], [[4, 82], [96, 82]]],
  }),
  margin: () => ({
    parts: [
      "M10 64 L58 14 L74 28 L26 80 Z",
      ...[[22, 34], [36, 24], [14, 50], [70, 66], [84, 50], [60, 84]].map(([x, y]) => B.ellipse(x, y, 5.5, 5.5)),
    ],
    lines: [],
  }),
  layers: () => ({
    parts: [0, 1, 2].map((k) => `M10 ${78 - k * 20} L50 ${90 - k * 20} L90 ${78 - k * 20} L50 ${66 - k * 20} Z`),
    lines: [],
  }),
  noise: () => {
    const disc = B.ellipse(50, 50, 40, 40);
    return { parts: [], lines: [], dots: disc.polys, region: disc.path };
  },
  tokens: () => ({
    parts: [[6, 26], [38, 40], [70, 20]].map(([x, y], i) => `M${x} ${y} L${x + 24} ${y} L${x + 24} ${y + 34 + i * 4} L${x} ${y + 34 + i * 4} Z`),
    lines: [],
  }),
  swarm: () => ({
    parts: [[24, 30, 7], [48, 20, 5], [70, 36, 8], [34, 58, 6], [60, 62, 7], [82, 70, 5], [20, 82, 5], [48, 84, 6]].map(([x, y, r]) =>
      B.ellipse(x, y, r, r * 0.8, -0.5),
    ),
    lines: [[[24, 30], [12, 40]], [[70, 36], [58, 46]]],
  }),
};

export interface EngravedEmblem {
  /** Seconds the whole cut takes. */
  duration: number;
  /** Draws the emblem as cut by time t (seconds; Infinity = finished) into a 100 × 100 context. */
  draw: (ctx: CanvasRenderingContext2D, t: number) => void;
}

/** The engraving of one emblem, scheduled as a cut of `duration` seconds. */
export function engraveEmblem(kind: GlyphKind, pigment: string): EngravedEmblem {
  const e = (EMBLEMS[kind] ?? EMBLEMS.bell)();
  const ink = new B.Ink();
  const wash: Path2D[] = [];
  const style = kind === "layers" || kind === "tokens" ? "hatch" : "contour";
  e.parts.forEach((part, i) => {
    const sh = typeof part === "string" ? B.shape(part) : part;
    const tone = B.formTone(sh.polys, { light: LIGHT, base: 0.05 });
    const seed = 3 + i;
    ink.group("ol");
    for (const p of sh.polys) B.outline(ink, p, { w: 1.25, light: LIGHT, seed });
    ink.group("h1");
    if (style === "contour") B.contourHatch(ink, sh.polys, { spacing: 2.5, tone, wMax: 1.15, thr: 0.12, seed });
    else B.hatch(ink, sh.polys, { angle: -0.7, spacing: 2.5, tone, thr: 0.12, wMax: 1.15, seed });
    ink.group("h2");
    B.hatch(ink, sh.polys, { angle: style === "contour" ? -0.7 : 0.35, spacing: 2.8, tone, thr: style === "contour" ? 0.55 : 0.5, wMax: 0.92, seed: seed + 1 });
    ink.group("h3");
    B.hatch(ink, sh.polys, { angle: -1.2, spacing: 3.1, tone, thr: 0.78, wMax: 0.7, seed: seed + 2 });
    wash.push(sh.path);
  });
  ink.group("x");
  for (const line of e.lines) B.stroke(ink, line, 1.1);
  if (e.dots) B.stipple(ink, e.dots, { density: 0.07, tone: () => 0.85, r: 0.75, seed: 7, thr: 0.1 });

  // The engraver's order: outline, first hatching, crossing, darks; the wash last.
  const groups = new Set(ink.groups());
  const cut = (g: string, t0: number, t1: number, conc: number) => {
    if (groups.has(g)) ink.schedule(g, t0, t1, { conc });
  };
  cut("ol", 0, 0.55, 3);
  cut("x", 0.1, e.dots ? 1.3 : 0.6, e.dots ? 40 : 2);
  cut("h1", 0.45, 1.15, 10);
  cut("h2", 1.0, 1.5, 10);
  cut("h3", 1.35, 1.7, 8);
  const washAt = 1.55;
  const washFor = 0.7;
  const paths = e.region ? [e.region] : wash;

  return {
    duration: washAt + washFor,
    draw(ctx, t) {
      ctx.clearRect(0, 0, 100, 100);
      const bloom = Math.max(0, Math.min(1, (t - washAt) / washFor));
      if (bloom > 0) {
        // the wash: flat, transparent, a hair off register, spilling past the line,
        // blooming outward from where the brush touched (upper left of the figure)
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.beginPath();
        ctx.arc(34, 38, 8 + 110 * (1 - (1 - bloom) ** 3), 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(1.3, 1.1);
        ctx.fillStyle = pigment;
        ctx.strokeStyle = pigment;
        ctx.lineJoin = "round";
        ctx.lineWidth = 2.2;
        for (const p of paths) {
          ctx.globalAlpha = 0.5;
          ctx.fill(p);
          ctx.globalAlpha = 0.28;
          ctx.stroke(p);
        }
        ctx.restore();
      }
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ink.draw(ctx, t, { view: null });
      ctx.restore();
    },
  };
}
