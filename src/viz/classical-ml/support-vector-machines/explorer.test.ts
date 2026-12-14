import { expect, it } from "vitest";
import { fixtureHardFit, marginFixture, projectContacts, signedMargin, trainSvm } from "./model";

it("holds contact at x=2 until the extra point pulls it inward", () => {
  expect([4, 3, 1].map(x => projectContacts(marginFixture(x), 0).upper)).toEqual([2, 2, 1]);
  expect(fixtureHardFit(4)?.gap).toBe(4);
  expect(fixtureHardFit(1)?.gap).toBe(3);
  expect(projectContacts(marginFixture(4), 90).gap).toBeLessThan(0);
  expect(fixtureHardFit(-2)).toBeNull();
});

it("makes slack distinct from a wrong class and handles coincident opposing labels", () => {
  expect(signedMargin(1, .6)).toEqual({ margin: .6, slack: .4, prediction: 1 });
  const fitted = trainSvm([{ x: 0, y: 0, c: 0 }, { x: 0, y: 0, c: 1 }], { id: "linear", gamma: 1, degree: 1 }, 2);
  expect(fitted.alpha).toEqual([2, 2]);
});
