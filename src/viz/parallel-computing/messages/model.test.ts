import { describe, expect, it } from "vitest";
import { rendezvous } from "./model";

describe("blocking messages", () => {
  it("only matches a send and receive on the same connection", () => {
    expect([...rendezvous(["send", "receive"])]).toEqual([[0, 1]]);
    expect(rendezvous(["send", "send"]).size).toBe(0);
    expect(rendezvous(["receive", "receive"]).size).toBe(0);
    expect([...rendezvous(["receive", "send", "receive", "send"])]).toEqual([[1, 2], [3, 0]]);
    expect(rendezvous(["send", null, "receive", null]).size).toBe(0);
  });
});
