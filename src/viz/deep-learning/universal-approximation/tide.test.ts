import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/universal-approximation.wasm"));
function scene(input: number[]) {
  const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
  return marksOf(world.frame([...input, 0, 0, 1000, 500], .016));
}
import { survey, valley, spec, type State } from "./tide";
import { readExperiment } from "@/viz/kit/experimentState";

const start = readExperiment(spec, [], new URLSearchParams());
test("the gauge and ring stand on the fitted and edited leaves", () => {
  const trials: Partial<State>[] = [{}, { pieces: 1 }, { pieces: 6, jump: -6, offset: -1, probe: 3 },
    { linear: 1, jump: 4, probe: -3 }, { own: 2, k1: -.73, k2: .16, hinge: 1, offset: -.5, jump: .75, probe: 1.25, error: 2 }];
  for (const phone of [0, 1]) for (const patch of trials) {
    const state = { ...start, ...patch };
    const { inner, gap, worst, wire, ramp, first, hinge } = survey(state);
    const { offset, jump, probe, linear, error } = state;
    const [head, foot, , ring, low, scale] = scene([phone, Math.max(0, hinge), offset, jump, linear, error, probe, inner.length, -3, ...inner, 3, 0, 0, 0, 0, 0]);
    expect(foot.v).toBeCloseTo(worst);
    expect(head.v).toBeCloseTo(gap, 4);
    expect((foot.y - head.y) / scale.v).toBeCloseTo(gap, 4);
    expect(ring.v).toBeCloseTo(wire(probe), 4);
    expect(low.v).toBeCloseTo(error === 2 ? wire(probe) - ramp(probe) : first(probe), 4);
  }
});

test("each socket needs a play and is reachable on every replay", () => {
  for (let replay = 0; replay < 12; replay++) valley(start, replay, false).forEach(({ start: patch, target }, i) => {
    const state = { ...start, ...patch };
    expect(valley(state, replay, false)[i].won).toBe(false);
    const solution = i === 2 ? { jump: (target - 1.5) / 2 } : i === 1 && target ? { k1: -1, k2: 1 } : { own: target ? 2 : 1, k1: Math.min(target, 0), k2: Math.max(target, 0) };
    expect(valley({ ...state, ...solution }, replay, true)[i].won).toBe(true);
  });
});
