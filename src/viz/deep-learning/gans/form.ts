/**
 * Light form for "Generative adversarial networks":
 * Continuous gossamer generator sheet p_g(x) (amber) chasing the bimodal real
 * data distribution p_data(x) (cyan) beneath the discriminator searchlight
 * curve D(x) (white). At equilibrium D(x) flattens to 0.5; under mode collapse
 * D(x) spikes back to 1.0 over the abandoned left peak!
 */
import type { Pose } from "@/features/field/camera";
import { drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { discriminator, genDensity, realDensity, type GanState } from "./model";

export interface GanLightState extends GanState {
  showDiscriminator: boolean;
}

const MAX_PHOTONS = 950;

export class GanLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: GanLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: GanLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { accent, counter } = frame.palette;
    const half = Math.floor(this.count / 2);

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const isGen = i >= half;
      const j = isGen ? i - half : i;
      const x = -3.8 + (j / Math.max(1, half - 1)) * 7.6;
      const dens = isGen ? genDensity(x, this.state) : realDensity(x);
      const h = Math.min(2.6, dens * 4.8);
      const wx = (x / 4) * 3.0;
      const wy = -1.55 + h * ((j * 0.6180339) % 1);
      const col = isGen ? accent : counter;
      const q = toFrame(v, wx, wy, isGen ? 0.04 : 0);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 3.8;
      frame.alpha[i] = 0.28;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { showDiscriminator } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.05, -1.65, 3.05, 1.75, ink, 0.16);
    // D = 0.5 Nash equilibrium horizon
    draw.line(toFrame(v, -3.0, 0.05), toFrame(v, 3.0, 0.05), 1.1, ink, 0.24, true);

    const realPts: [number, number][] = [];
    const genPts: [number, number][] = [];
    const discPts: [number, number][] = [];
    for (let i = 0; i <= 140; i++) {
      const x = -4 + (i / 140) * 8;
      const wx = (x / 4) * 3.0;
      realPts.push([wx, -1.55 + Math.min(2.6, realDensity(x) * 4.8)]);
      genPts.push([wx, -1.55 + Math.min(2.6, genDensity(x, this.state) * 4.8)]);
      discPts.push([wx, -1.55 + discriminator(x, this.state) * 3.2]);
    }
    drawCurve2D(draw, v, realPts, counter, 0.88, 2.1);
    drawCurve2D(draw, v, genPts, accent, 0.94, 2.3);
    if (showDiscriminator) {
      drawCurve2D(draw, v, discPts, ink, 0.82, 1.8, false, true, 0.05);
    }
  }
}
