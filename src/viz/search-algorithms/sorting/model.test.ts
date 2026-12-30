import { describe, expect, it } from "vitest";
import { bubble, insertion, moveCard, selection, slowest, total } from "./model";

const row = (cards: string) => [...cards].map(Number);
const counts = (cards: string) => [insertion, selection, bubble].map(sort => total(sort(row(cards))));

describe("three ways to sort eight cards", () => {
  it.each([["47281536", [19, 28, 25]], ["12345678", [7, 28, 7]], ["23456781", [13, 28, 28]], ["81234567", [13, 28, 13]], ["87654321", [28, 28, 28]]])("counts the compares for %s", (cards, expected) => {
    expect(counts(cards)).toEqual(expected);
  });
  it("sorts every order it is given and never makes more compares than there are pairs", () => {
    let cards = row("47281536");
    for (let i = 0; i < 300; i++) {
      cards = moveCard(cards, (i * 5) % 8, (i * 3 + 1) % 8);
      for (const sort of [insertion, selection, bubble]) {
        const rounds = sort(cards);
        expect(rounds.at(-1)!.cards).toEqual(row("12345678"));
        expect(rounds.reduce((sum, r) => sum + r.most, 0)).toBe(28);
        for (const r of rounds) expect(r.compares).toBeLessThanOrEqual(r.most);
      }
      // One bubble round takes a card past one larger card, and one more round finds no swap.
      const needed = slowest(cards).larger;
      expect(bubble(cards).filter(r => r.compares).length).toBe(Math.min(7, needed + 1));
    }
  });
  it("moves a card and keeps the others in order", () => {
    expect(moveCard(row("12345678"), 0, 7)).toEqual(row("23456781"));
    expect(moveCard(row("12345678"), 7, -3)).toEqual(row("81234567"));
  });
});
