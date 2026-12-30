import { describe, expect, it } from "vitest";
import { lookUp, parcels, shelfFor, stock, totals } from "./model";

const fullest = (times: number) => Math.max(...stock(parcels, times).map(row => row.length));

describe("finding a parcel by its code", () => {
  it("puts codes with the same digits on one shelf when the rule only adds", () => {
    expect(totals("1234", 1)).toEqual([1, 3, 6, 10]);
    for (const code of ["1234", "4321", "0019", "9100"]) expect(shelfFor(code, 1)).toBe(0);
    expect(fullest(1)).toBe(8);
  });
  it("spreads them when the place of a digit counts", () => {
    expect(totals("5410", 2)).toEqual([5, 14, 29, 58]);
    expect(shelfFor("1234", 2)).not.toBe(shelfFor("4321", 2));
    expect(fullest(2)).toBe(2);
  });
  it("leaves only the last digit when it multiplies by the number of shelves", () => {
    for (const code of parcels) {
      expect(totals(code, 10).at(-1)).toBe(Number(code));
      expect(shelfFor(code, 10)).toBe(Number(code[3]));
    }
  });
  it("reads labels on one shelf only, whether or not the parcel is there", () => {
    const shelf = stock(parcels, 1)[0];
    expect(lookUp("5410", shelf)).toEqual({ found: true, read: 8 });
    expect(lookUp("1900", shelf)).toEqual({ found: false, read: 8 });
    expect(lookUp("5000", stock(parcels, 2)[shelfFor("5000", 2)])).toEqual({ found: false, read: 0 });
  });
  it("keeps every parcel whatever the rule", () => {
    for (let times = 1; times <= 10; times++) expect(stock(parcels, times).flat().sort()).toEqual([...parcels].sort());
  });
});
