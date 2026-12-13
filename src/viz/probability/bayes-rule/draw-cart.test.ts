import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawCart } from "./draw-cart";

const CART = [1440, 700, 1770, 905] as const; // the frozen LAYOUT.cart span

describe("drawCart", () => {
  it("the empty cart stands alone — body and two wheels, nothing more", () => {
    const ink = new B.Ink();
    drawCart(ink, { cartIll: 0, cartWell: 0 }, CART);
    expect(ink.groups()).toEqual(["cart"]); // the empty figure groups never register
    expect(ink.count("cart")).toBe(4); // borderInk's heavy line and hairline, two wheel outlines
  });

  it("the body and wheels never change with the count", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawCart(a, { cartIll: 0, cartWell: 0 }, CART);
    drawCart(b, { cartIll: 9, cartWell: 50 }, CART);
    expect(a.count("cart")).toBe(4);
    expect(b.count("cart")).toBe(4);
  });

  it("nine ill and fifty well — three strokes an ill figure, two a healthy one", () => {
    const ink = new B.Ink();
    drawCart(ink, { cartIll: 9, cartWell: 50 }, CART);
    expect(ink.groups()).toEqual(["cart", "figures-ill", "figures-well"]);
    expect(ink.count("figures-ill")).toBe(27); // 9 × (outline + two shutter strokes)
    expect(ink.count("figures-well")).toBe(100); // 50 × (outline + one shallow stroke)
  });

  it("the commoner illness crowds the cart — twenty-five figures to a row", () => {
    const ink = new B.Ink();
    drawCart(ink, { cartIll: 180, cartWell: 40 }, CART); // 220 households at pitch 12
    expect(ink.count("figures-ill")).toBe(540); // 180 × 3
    expect(ink.count("figures-well")).toBe(80); // 40 × 2
  });

  it("the wheel's far end still fits — the heaviest landing, eight to a tile", () => {
    const ink = new B.Ink();
    drawCart(ink, { cartIll: 360, cartWell: 30 }, CART); // 390 households at pitch 8, eleven rows deep
    expect(ink.count("figures-ill")).toBe(1080); // 360 × 3
    expect(ink.count("figures-well")).toBe(60); // 30 × 2
  });

  it("an ill-only fill registers no well figures at all", () => {
    const ink = new B.Ink();
    drawCart(ink, { cartIll: 9, cartWell: 0 }, CART);
    expect(ink.groups()).toEqual(["cart", "figures-ill"]);
    expect(ink.count("figures-ill")).toBe(27);
    expect(ink.count("figures-well")).toBe(0);
  });

  it("the same counts always cut the same cart", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawCart(a, { cartIll: 9, cartWell: 50 }, CART);
    drawCart(b, { cartIll: 9, cartWell: 50 }, CART);
    expect(a.groups()).toEqual(b.groups());
    expect(a.count("figures-ill")).toBe(b.count("figures-ill"));
    expect(a.count("figures-well")).toBe(b.count("figures-well"));
  });
});
