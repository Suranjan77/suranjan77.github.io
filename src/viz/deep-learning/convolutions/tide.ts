import { conv2d } from "./model";
import { drawGlyph, edgeStencil, inspectPatch, sampled } from "./stencil";
import type { spec } from "./Explorer";

export type State = Record<keyof typeof spec, number>;
export function machine({ brush, rotation, stride, pad, r, c, relu, product }: State) {
  let kernel = edgeStencil;
  for (let k = 0; k < rotation; k++) kernel = kernel.map((_, i) => kernel[(2 - i % 3) * 3 + Math.floor(i / 3)]);
  const image = drawGlyph(brush), patch = inspectPatch(image, kernel, r, c);
  const live = sampled(r, c, stride, pad, 7), output = conv2d(image, kernel, stride, pad);
  const rectify = (x: number) => relu ? Math.max(0, x) : x;
  const score = rectify(patch.sum);
  const sites = Array.from(output.data, (raw, i) => {
    const row = Math.floor(i / output.cols), col = i % output.cols;
    const y = row * stride - pad, x = col * stride - pad;
    const same = inspectPatch(image, kernel, y, x).inputs.every((v, j) => v === patch.inputs[j]);
    return { row, col, r: y, c: x, value: rectify(raw), same, here: y === r && x === c };
  });
  const twins = sites.filter(s => live && score && !s.here && s.value === score);
  const twin = twins.find(s => s.same) ?? twins[0];
  return { ...patch, kernel, image, live, sites, twin, score, width: output.cols,
    input: (small: boolean, hidden: boolean, won: boolean, target: number) =>
      [+small, r, c, pad, +live, +hidden, +won, target, product, twin?.r ?? -8, twin?.c ?? -8, ...kernel, ...image.data] };
}

export function rounds(replay: number) {
  const k = replay % 3;
  return [3 - k, k - 3, [2, -1, -2][k]].map((target, i) => {
    const start = { r: 0, c: i === 1 ? 1 : 0, pad: 0, stride: 1, rotation: 0, brush: 0, product: 2, relu: 1 };
    return { target, start, win: (state: State, struck: boolean) => {
      const m = machine(state);
      return m.live && m.sum === target && (i !== 2 || struck);
    } };
  });
}
