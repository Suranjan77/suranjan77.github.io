/**
 * draw-quench — the pinned quench card in the lower-right corner: a small drawing of an iron bar
 * plunged straight from white heat into cold water, its jagged crystal grains locked around the
 * flaws it had at the plunge. The slow cooling's opposite, shown, not argued. Pure static module —
 * no DOM, no Path2D; the scene owns ink.build() and the frame.
 */
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export interface QuenchCardRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly grainCount: number;
}

/** Deterministic per-index jitter in [-1, 1] — no RNG state, so the card rebuilds identically. */
const jitter = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** Builds the static pinned card at rect [x0, y0, x1, y1]: card border with brass pin dot at top
 *  centre, water trough with Wash (PIGMENT.blueGrey), plunging iron bar, and jagged locked grain
 *  boundaries around flaws inside the bar. */
export function buildQuenchCard(
  rect: readonly [number, number, number, number], // [1480, 820, 1790, 972]
): QuenchCardRender {
  const [x0, y0, x1, y1] = rect;
  const cx = (x0 + x1) / 2;

  const ink = new B.Ink();
  const wash = new Wash();

  // The card's border and the brass pin dot at its top centre.
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 2.0 });
  ink.dot(cx, y0 + 6, 3.4);

  // The water trough low in the card, its surface rippled where the bar enters.
  const wy = y1 - 62; // water surface
  const trough: [number, number][] = [[x0 + 18, wy], [x1 - 18, wy], [x1 - 18, y1 - 26], [x0 + 18, y1 - 26]];
  B.outline(ink, trough, { w: 1.4 });
  const surface: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const x = x0 + 18 + ((i / 24) * (x1 - x0 - 36));
    surface.push([x, wy + Math.sin(i * 0.9) * 1.6]);
  }
  B.stroke(ink, surface, 1.1);
  wash.add({ polys: [trough], color: PIGMENT.blueGrey, alpha: 0.2, origin: [cx, wy + 18], t0: 0, dur: 1.0, spill: 3, seed: 12 });

  // The plunging bar: from above the card's top edge down into the water, dense iron shading —
  // the flaws are locked in, so the section packs dark.
  const p0: [number, number] = [cx - 44, y0 + 12];
  const p1: [number, number] = [cx + 34, wy + 26]; // tip well under the surface
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * 8, ny = (dx / len) * 8; // half-width perpendicular to the axis
  const bar: [number, number][] = [
    [p0[0] - nx, p0[1] - ny], [p1[0] - nx, p1[1] - ny],
    [p1[0] + nx, p1[1] + ny], [p0[0] + nx, p0[1] + ny],
  ];
  B.hatch(ink, [bar], { angle: Math.atan2(dy, dx), spacing: 3.5, tone: () => 0.78, wMax: 1.6, seed: 13 });
  B.outline(ink, bar, { w: 1.7 });

  // Jagged frozen grain boundaries around flaws in the bar's lower half — locked crystal cells,
  // each a small irregular ring around one flaw dot. Deterministic, six grains.
  let grainCount = 0;
  for (let g = 0; g < 6; g++) {
    const t = 0.52 + g * 0.075;
    const gx = p0[0] + dx * t + jitter(g * 3 + 1) * 3;
    const gy = p0[1] + dy * t + jitter(g * 3 + 2) * 2;
    const grain: [number, number][] = [];
    for (let v = 0; v < 7; v++) {
      const a = (v / 7) * Math.PI * 2 + jitter(g * 7 + v) * 0.3;
      const r = 5.5 + jitter(g * 11 + v) * 1.8 + (v % 2 === 0 ? 1.6 : 0);
      grain.push([gx + r * Math.cos(a), gy + r * Math.sin(a)]);
    }
    B.stroke(ink, [...grain, grain[0]], 1.0);
    ink.dot(gx, gy, 1.2); // the flaw the grain locked around
    grainCount++;
  }

  // Splash ticks where the bar breaks the surface.
  for (const s of [-1, 1]) {
    B.stroke(ink, [[cx - 5 + s * 10, wy - 2], [cx - 5 + s * 20, wy - 10]], 1.0);
  }

  return { ink, wash, grainCount };
}