import { describe, expect, it } from "vitest";
import { beginVisit, busMap, firstDetour, shortestPath, visitStop, type Stop } from "./model";

const after = (order: Stop[]) => order.reduce(visitStop, beginVisit("College")).paths;

describe("searching the bus map", () => {
  it("starts with College visited and its two neighbours waiting", () => {
    const journey = beginVisit("College");
    expect(journey.visited).toEqual(["College"]);
    expect(journey.waiting).toEqual(["Market", "Park"]);
    expect(visitStop(journey, "Harbour")).toBe(journey);
    for (const [from, neighbours] of Object.entries(busMap)) {
      for (const to of neighbours) expect(busMap[to]).toContain(from);
    }
  });

  it("keeps the first route it finds, even after it could have seen a shorter one", () => {
    const paths = after(["Market", "Museum", "Quay", "Park", "North"]);
    expect(paths.Harbour).toEqual(["College", "Market", "Museum", "Quay", "Harbour"]);
    expect(paths.North).toEqual(["College", "Park", "North"]);
  });

  it("finds the shortest route when near stops go first", () => {
    const shortest = shortestPath("College", "Harbour");
    expect(shortest).toEqual(["College", "Park", "North", "Harbour"]);
    expect(after(["Market", "Park", "Museum", "North"]).Harbour).toEqual(shortest);
    expect(after(["Park", "North"]).Harbour).toEqual(shortest);
  });

  it("marks the first leg of a detour and leaves equal routes unmarked", () => {
    const shortest = shortestPath("College", "Harbour");
    expect(firstDetour(["College", "Market", "Museum", "Quay", "Harbour"], shortest)).toEqual(["College", "Market"]);
    expect(firstDetour(shortest, shortest)).toBeUndefined();
    expect(firstDetour(undefined, shortest)).toBeUndefined();
  });
});
