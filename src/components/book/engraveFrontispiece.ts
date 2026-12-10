/**
 * The frontispiece: the book's title as one engraved figure. At the left,
 * stipple scattered with no order (noise); moving right, the dots gather
 * under a curve; at the right the curve is cut as a swelling line, the form
 * under it hatched, and the one wash of the page laid on it (meaning).
 * World: 1200 × 380.
 */
import * as Burin from "@/viz/plate/engine/burin.js";

// The engine is untyped JavaScript whose inferred types are narrower than its use (as in the plate Scenes).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const B: any = Burin;
import type { Cut } from "./useCut";

export const W = 1200;
const BASE = 322;
const MU = 880;
const SIGMA = 118;
const PEAK = 250;
const OCHRE = "#c8912e";

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const curveY = (x: number) => BASE - PEAK * Math.exp(-((x - MU) ** 2) / (2 * SIGMA ** 2));

export function engraveFrontispiece(): Cut {
  const ink = new B.Ink();
  const LIGHT: [number, number] = [-0.55, -0.6];

  // the ruled base line, with a tick every 80 units
  ink.group("axis");
  B.stroke(ink, [[40, BASE + 1], [W - 40, BASE + 1]], 1.3);
  for (let x = 80; x <= W - 80; x += 80) B.stroke(ink, [[x, BASE + 2], [x, BASE + 9]], 0.8, { taper: 3 });

  // the bell, as a closed form on the base line
  const bellPts: number[][] = [];
  for (let x = MU - 3.2 * SIGMA; x <= MU + 3.2 * SIGMA; x += 4) bellPts.push([x, curveY(x)]);
  bellPts.push([MU + 3.2 * SIGMA, BASE], [MU - 3.2 * SIGMA, BASE]);
  const bell = [bellPts];
  const bellPath = new Path2D();
  bellPts.forEach(([x, y], i) => (i ? bellPath.lineTo(x, y) : bellPath.moveTo(x, y)));
  bellPath.closePath();

  // noise → meaning: stipple whose density moves from even scatter to "under the curve"
  const band = [[[40, 46], [W - 40, 46], [W - 40, BASE - 2], [40, BASE - 2]]];
  const tone = (x: number, y: number) => {
    // the scatter thins continuously from the left, while the dots under the curve thicken
    const scatter = 0.46 * (1 - smooth(380, 900, x));
    const under = y >= curveY(x) ? 0.62 + 0.3 * smooth(MU - 40, MU + 2.2 * SIGMA, x) : 0;
    const settled = under * smooth(420, 700, x) * (1 - smooth(820, 980, x));
    return Math.max(scatter, settled);
  };
  ink.group("noise");
  B.stipple(ink, band, { density: 0.022, tone, r: 0.8, seed: 11, thr: 0.18 });

  // the curve, cut as one swelling line that grows out of the scatter
  ink.group("curve");
  const pts: number[][] = [];
  const ws: number[] = [];
  for (let x = 520; x <= W - 60; x += 3) {
    pts.push([x, curveY(x)]);
    const swell = smooth(520, 760, x) * (1 - 0.65 * smooth(W - 170, W - 60, x));
    const turn = x > MU ? 1.15 : 0.9; // heavier on the side away from the light
    ws.push(Math.max(0.12, 2.3 * swell * turn));
  }
  ink.add(pts, ws);

  // the form under the curve, hatched where meaning has arrived
  const ft = B.formTone(bell, { light: LIGHT, base: 0.05 });
  const arrived = (x: number, y: number) => ft(x, y) * smooth(760, 920, x);
  ink.group("h1");
  B.hatch(ink, bell, { angle: -0.62, spacing: 5.2, tone: arrived, thr: 0.14, wMax: 1.25, seed: 5 });
  ink.group("h2");
  B.hatch(ink, bell, { angle: 0.45, spacing: 5.8, tone: arrived, thr: 0.5, wMax: 1.0, seed: 6 });

  ink.schedule("axis", 0, 0.7, { conc: 3 });
  ink.schedule("noise", 0.15, 2.4, { conc: 70, key: (s: { bb: number[] }) => s.bb[0] });
  ink.schedule("curve", 1.7, 2.9, { conc: 1 });
  ink.schedule("h1", 2.5, 3.5, { conc: 14 });
  ink.schedule("h2", 3.1, 3.8, { conc: 12 });

  const washAt = 3.6;
  const washFor = 0.9;
  return {
    duration: washAt + washFor,
    draw(ctx, t) {
      ctx.clearRect(0, 0, W, 380);
      const bloom = Math.max(0, Math.min(1, (t - washAt) / washFor));
      if (bloom > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.beginPath();
        ctx.arc(MU - 40, BASE - 160, 20 + 520 * (1 - (1 - bloom) ** 3), 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(2.2, 1.6);
        ctx.fillStyle = OCHRE;
        ctx.strokeStyle = OCHRE;
        ctx.lineJoin = "round";
        ctx.globalAlpha = 0.36;
        ctx.fill(bellPath);
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 3;
        ctx.stroke(bellPath);
        ctx.restore();
      }
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ink.draw(ctx, t, { view: null });
      ctx.restore();
    },
  };
}
