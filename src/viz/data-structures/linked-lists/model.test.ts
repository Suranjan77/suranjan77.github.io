import { expect, it } from "vitest";
import { most, offers, redo, text, type, undo, type History } from "./model";

const start: History = { line: [1, 1, 1], at: 3, dropped: [] };

it("walks back and forward along the same list", () => {
  const back = undo(undo(start));
  expect(text(back)).toBe("The");
  expect(back.line).toEqual(start.line);
  expect(redo(redo(back))).toEqual(start);
  expect(redo(start)).toEqual(start);
  expect(undo({ ...start, at: 0 }).at).toBe(0);
});
it("drops what was next when something new is typed after an undo", () => {
  const next = type(undo(undo(start)), 2);
  expect(text(next)).toBe("The dog");
  expect(next.dropped).toEqual([0, 1, 1]);
  expect(redo(next)).toEqual(next);
  expect(type(next, 2).dropped).toEqual([]);
});
it("never offers the word that Redo brings back, and stops when the page is full", () => {
  expect(offers(undo(start))).toEqual([2, 3]);
  const full = { line: [1, 1, 1, 1, 1], at: most, dropped: [] };
  expect(offers(full)).toEqual([]);
  expect(type(full, 1)).toBe(full);
});
