import { expect, it } from "vitest";
import { probeCases, replayProbes } from "./model";

it("stops at the shallow trap under one-cell reach and finds a lower cost at reach two", () => {
  const [trap, fresh] = probeCases;
  const local = replayProbes(trap, [{ type: "probe", cell: 1 }, { type: "probe", cell: 3 }], 1);
  expect(local.stopped).toBe(true);
  expect(local.evaluated).toEqual([2, 1, 3]);
  expect(local.bestMeasured).toBe(2);
  const wider = replayProbes(trap, [{ type: "probe", cell: 0 }, { type: "probe", cell: 1 }, { type: "probe", cell: 3 }, { type: "move" }], 2);
  expect(wider.current).toBe(0);
  expect(wider.evaluated).toHaveLength(4);
  expect(replayProbes(fresh, [1, 2, 4].map(cell => ({ type: "probe", cell })), 2).stopped).toBe(true);
});

it("reuses a cached evaluation after a restart", () => {
  const result = replayProbes(probeCases[0], [{ type: "restart", cell: 0 }, { type: "restart", cell: 2 }], 1);
  expect(result.evaluated).toEqual([2, 0]);
  expect(result.bestMeasured).toBe(0);
  expect(result.moves.filter(move => move.restarted)).toHaveLength(2);
});
