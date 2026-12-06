/**
 * Light form for "Embeddings":
 * 3D semantic star-dome rotating slowly in space: words cluster into
 * luminous constellations (royalty, animals, cities), a cosine searchlight
 * illuminates nearest neighbours of the chosen word, and an amber analogy
 * parallelogram traces king − man + woman → queen.
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { analogy, cosineSim, VOCAB } from "./model";

export interface EmbeddingsLightState {
  selected: string;
  showAnalogy: boolean;
  yaw: number;
}

const GROUP_COL = {
  royalty: [0.95, 0.62, 0.28] as const,
  animals: [0.38, 0.82, 0.96] as const,
  cities: [0.58, 0.94, 0.68] as const,
};

const MAX_PHOTONS = 700;

export class EmbeddingsLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: EmbeddingsLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: EmbeddingsLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: this.state.yaw, pitch: 0.24, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const sel = VOCAB.find((w) => w.word === this.state.selected) ?? VOCAB[0];
    const perWord = Math.floor(this.count / VOCAB.length);
    let slot = 0;

    for (let i = 0; i < VOCAB.length && slot < this.count; i++) {
      const w = VOCAB[i];
      const sim = Math.max(0, cosineSim(sel.v, w.v));
      const col = GROUP_COL[w.group];
      for (let j = 0; j < perWord && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const ang = (j / perWord) * Math.PI * 2 + i;
        const r = 0.08 + ((j * 0.618) % 1) * 0.16;
        const q = toFrame(v, w.v[0] + Math.cos(ang) * r, w.v[1] + Math.sin(ang) * r, w.v[2]);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = 2.6 + 2.6 * sim;
        frame.alpha[slot] = 0.14 + 0.42 * sim;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { selected, showAnalogy } = this.state;
    const sel = VOCAB.find((w) => w.word === selected) ?? VOCAB[0];
    const { accent, ink } = frame.palette;

    // Cosine similarity rays from selected word to its neighbours
    for (const w of VOCAB) {
      const col = GROUP_COL[w.group];
      const sim = cosineSim(sel.v, w.v);
      drawCircle(draw, v, w.v[0], w.v[1], w.word === selected ? 0.13 : 0.08, col, w.word === selected ? 0.98 : 0.72, 2.0, 20, w.v[2]);
      if (w.word !== selected && sim > 0.65) {
        draw.line(toFrame(v, sel.v[0], sel.v[1], sel.v[2]), toFrame(v, w.v[0], w.v[1], w.v[2]), 1.3, col, 0.25 + 0.55 * (sim - 0.65));
      }
    }

    // Analogy parallelogram: man -> king mirrors woman -> queen
    if (showAnalogy) {
      const man = VOCAB.find((w) => w.word === "man")!.v;
      const king = VOCAB.find((w) => w.word === "king")!.v;
      const woman = VOCAB.find((w) => w.word === "woman")!.v;
      const { target } = analogy("king", "man", "woman");
      drawArrow(draw, v, man[0], man[1], king[0], king[1], accent, 0.85, 2.4, king[2]);
      drawArrow(draw, v, woman[0], woman[1], target[0], target[1], ink, 0.92, 2.4, target[2]);
    }
  }
}
