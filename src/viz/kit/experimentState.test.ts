import { expect, it } from "vitest";
import { editExperiment, readExperiment, writeExperiment } from "./experimentState";

const spec = { angle: [0, -180, 180, 1], p: [0.5, 0, 1, 0.01] } as const;
const presets = [{}, { angle: 90, p: 0.2 }];
it("keeps every unchanged preset field through editing and copying an embed", () => {
  const params = new URLSearchParams("embed=1&step=2&source=book");
  const edited = editExperiment(spec, readExperiment(spec, presets, params), { p: 0.1 + 0.2 });
  writeExperiment(spec, edited, params);
  expect(params.toString()).toBe("embed=1&source=book&v.angle=90&v.p=0.3");
  expect(readExperiment(spec, presets, params)).toEqual({ angle: 90, p: 0.3 });
  writeExperiment(spec, { angle: 0, p: 0.5 }, params);
  expect(params.toString()).toBe("embed=1&source=book");
});
it("recovers malformed links and snaps to the actual control domain", () => {
  const read = (str: string) => readExperiment(spec, presets, new URLSearchParams(str));
  expect(read("step=2&v.angle=Infinity&v.p=")).toEqual({ angle: 90, p: 0.2 });
  expect(read("step=9&v.angle=-181&v.p=0.976")).toEqual({ angle: -180, p: 0.98 });
  expect(read("step=1.5&v.angle=3.2&v.p=-2")).toEqual({ angle: 3, p: 0 });
});
