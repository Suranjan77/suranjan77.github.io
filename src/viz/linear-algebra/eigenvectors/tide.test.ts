import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { lock, shutter } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/eigenvectors.wasm"));
for (const narrow of [0, 1]) for (const [degrees, matrix, iteration] of [
  [25, 0, 0], [0, 0, 0], [180, 4, 8], [89.9, 0, 0], [90, 0, 0], [90.1, 0, 0],
  [90, 1, 8], [37.1, 2, 5], [12.3, 3, 6], [179.9, 2, 8], [25, 0, 7],
]) {
  it(`locates the slider and pin at ${degrees}°, matrix ${matrix}, step ${iteration}, phone ${narrow}`, () => {
    const scene = run(new WebAssembly.Instance(built).exports as unknown as Exports);
    const model = lock({ degrees, matrix, iteration });
    const [hub, grip, pin, slider, unit] = marksOf(scene.frame([narrow, model.angle, matrix, 0, +model.fits, 1, model.previous, 0, 0, 0, 0, 1000, 500], 0));
    expect(grip.v).toBeCloseTo(model.angle, 4);
    expect(pin.v).toBeCloseTo(model.across, 6);
    expect(slider.v).toBeCloseTo(model.along, 6);
    for (const [i, pt] of [pin, slider, unit].entries()) {
      const v = [model.image, model.parallel, model.v][i];
      expect((pt.x - hub.x) / hub.v).toBeCloseTo(v[0], 5);
      expect((hub.y - pt.y) / hub.v).toBeCloseTo(v[1], 5);
    }
    if (degrees === 89.9 || degrees === 90.1) {
      expect(Math.sign(pin.v)).toBe(Math.sign(degrees - 90));
      expect(model.fits).toBe(false);
    }
  });
}
it("a real catch exists for every shutter and the first turn is still needed", () => {
  for (const i of [0, 1, 2]) for (const replay of [0, 1, 2]) {
    const { start, opens, target } = shutter(i, replay);
    expect(opens(start)).toBe(false);
    expect(opens({ ...start, degrees: target > 0 ? 0 : 90 })).toBe(true);
    expect(opens({ ...start, degrees: target > 0 ? 90 : 0 })).toBe(false);
  }
});
