import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_SEED, tracePso } from "./model";
import { buildLedgerInk, ledgerRows } from "./draw-ledger";

const RECT = [1500, 700, 1820, 960] as const;

describe("draw-ledger", () => {
  it("produces one row per flight up to the current flight with non-increasing bar lengths", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    const rows = ledgerRows(trace.history, 60, RECT);
    expect(rows).toHaveLength(61);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].barRightX).toBeLessThanOrEqual(rows[i - 1].barRightX + 1e-9);
    }
    expect(rows[60].barRightX).toBeLessThan(rows[0].barRightX - 150);
  });

  it("flattens higher under premature collapse than under balanced convergence", () => {
    const good = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    const bad = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.2, PSO_C1, 2.8, PSO_SEED);
    const goodEnd = ledgerRows(good.history, 60, RECT)[60];
    const badEnd = ledgerRows(bad.history, 60, RECT)[60];
    expect(badEnd.barRightX).toBeGreaterThan(goodEnd.barRightX + 100);
    expect(buildLedgerInk(good.history, 60, RECT)).toBeTruthy();
  });
});
