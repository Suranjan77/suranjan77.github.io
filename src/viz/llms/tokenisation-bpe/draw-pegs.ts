/**
 * draw-pegs.ts — three brass sample pegs around (1150, 910) hanging sample
 * texts (the observatory words, the machine words, and the arithmetic).
 */
import { B, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import type { SampleId } from "./model";

export interface PegOption {
  id: SampleId;
  label: string;
  title: string;
  at: readonly [number, number];
}

export const SAMPLE_PEGS: readonly PegOption[] = [
  { id: "observatory", label: "Observatory words sample", title: "Observatory", at: [1020, 898] },
  { id: "neural", label: "Machine words sample", title: "Machine", at: [1150, 898] },
  { id: "numbers", label: "Arithmetic sample", title: "Arithmetic", at: [1280, 898] },
];

function tagPath(x: number, y: number, w: number, h: number): Path2D {
  const p = new Path2D();
  p.moveTo(x - w / 2, y);
  p.lineTo(x + w / 2, y);
  p.lineTo(x + w / 2, y + h);
  p.lineTo(x - w / 2, y + h);
  p.closePath();
  return p;
}

/**
 * Cut the three brass pegs and hanging paper tags into `ink`, staining the
 * selected tag with the accent Wash.
 */
export function drawPegs(
  ink: B.Ink,
  wash: Wash,
  active: SampleId,
  pegs: readonly PegOption[] = SAMPLE_PEGS,
): void {
  const railLeft = pegs[0].at[0] - 62;
  const railRight = pegs[pegs.length - 1].at[0] + 62;
  const railY = pegs[0].at[1] - 18;

  ink.group("sample-pegs");
  // Brass peg rail
  B.stroke(ink, [[railLeft, railY], [railRight, railY]], 2.2);
  B.stroke(ink, [[railLeft, railY + 5], [railRight, railY + 5]], 0.9);

  const tagW = 108;
  const tagH = 44;

  for (let i = 0; i < pegs.length; i++) {
    const peg = pegs[i];
    const [px, py] = peg.at;
    const chosen = peg.id === active;

    // Brass peg pin
    const pin: [number, number][] = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      pin.push([px + Math.cos(a) * 6.5, railY + 2 + Math.sin(a) * 6.5]);
    }
    B.outline(ink, pin, { w: 1.8, seed: 90 + i });

    // Hanging cord from pin to tag
    const tagTop = py + 2;
    B.stroke(ink, [[px, railY + 8], [px, tagTop]], 1.2);

    // Hanging tag outline
    const tagPoly: [number, number][] = [
      [px - tagW / 2, tagTop],
      [px + tagW / 2, tagTop],
      [px + tagW / 2, tagTop + tagH],
      [px - tagW / 2, tagTop + tagH],
    ];
    B.outline(ink, tagPoly, { w: chosen ? 2.2 : 1.35, light: [-0.6, -0.7], seed: 95 + i });

    if (chosen) {
      // Inner hairline border + accent Wash stain on the chosen peg's tag
      const inner: [number, number][] = [
        [px - tagW / 2 + 4, tagTop + 4],
        [px + tagW / 2 - 4, tagTop + 4],
        [px + tagW / 2 - 4, tagTop + tagH - 4],
        [px - tagW / 2 + 4, tagTop + tagH - 4],
      ];
      B.outline(ink, inner, { w: 0.9, seed: 99 + i });
      if (typeof Path2D !== "undefined") {
        wash.add({
          path: tagPath(px, tagTop, tagW, tagH),
          polys: [tagPoly],
          color: PIGMENT.llms,
          alpha: 0.28,
          t0: 0,
          dur: 0.01,
          spill: 2,
          seed: 105 + i,
        });
      }
    }
  }
}

export function drawPegLabels(
  ctx: CanvasRenderingContext2D,
  active: SampleId,
  pegs: readonly PegOption[] = SAMPLE_PEGS,
): void {
  const cx = (pegs[0].at[0] + pegs[pegs.length - 1].at[0]) / 2;
  engraveText(ctx, "SAMPLE PEGS", cx, pegs[0].at[1] - 32, {
    font: FONTS.roman,
    size: 13,
    weight: 600,
    track: 0.14,
    align: "center",
  });

  for (const peg of pegs) {
    const [px, py] = peg.at;
    engraveText(ctx, peg.title, px, py + 30, {
      font: FONTS.roman,
      size: 15,
      weight: peg.id === active ? 600 : 500,
      track: 0.04,
      align: "center",
    });
  }
}
