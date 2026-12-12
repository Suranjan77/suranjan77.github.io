# Card P8: the cart — households drop in, the ill settle first

Owner: qwen. Depends on: P7.

## Goal

The cart becomes iron and fills with people: an iron cart on wheels, body (1440, 700) to
(1770, 905) — the box rides the top, two cast-iron wheels beneath it — and the households
the shake lands drop in as little square figures, the ill cross-hatched like the town's
shuttered lots and settled at the cart's floor first, the healthy stacked above them. This
card creates `draw-cart.ts` — the pure drawing of whatever counts `seen` holds — plus four
small changes to the scene that recut the cart whenever its counts move.

## Read

- `docs/lessons/probability.md` lines 22–51 — "bayes-rule": everything that passes lands
  in the iron cart; the cart is mostly healthy people (the moment); and the cart bullet —
  an iron cart on wheels, body (1440,700)–(1770,905), passing households drop in as little
  hatched figures, the ill cross-hatched at the floor first, the healthy stacked above.
- `docs/lessons/probability.md` lines 81–98 — the cart's story across the steps: nine ill
  fall (step two), some fifty healthy tumble through and the stack grows (step three), and
  the cart empties and refills as a commoner illness re-lays the town (step five).
- `docs/build/cards/p7-bayes-sieve.md` lines 307–411 — the six scene changes: change 2 (the
  riddle's own ink) is the pattern for the cart's own ink, and change 3 (feed, landing the
  shake's counts) is where this card hooks in.
- `docs/build/cards/p2-bayes-checks.md` lines 65–92 — `CheckInputs`: the `seen` fields the
  cart reads (`cartIll`, `cartWell`) and the gates that count them (9 and 0, better than
  five to one, all fifty-nine).
- `src/viz/plate/engine/burin.js` lines 159–244 (`B.Ink`: one `add` is one stroke;
  `groups()` derives from the strokes alone, so an empty group never registers), lines
  101–107 (`ellipsePts` — a closed point ring) and lines 336–354 (`outline` — a swelling
  line cut in a single stroke).
- `src/viz/plate/engine/plate.js` lines 66–70 (`borderInk` — a heavy line and a hairline,
  into the current group).

## Files

- Create: `src/viz/probability/bayes-rule/draw-cart.ts`
- Create: `src/viz/probability/bayes-rule/draw-cart.test.ts`
- Modify: `src/viz/probability/bayes-rule/Scene.tsx`

## Interface

`draw-cart.ts` is the cart's drawing, pure: strokes into a `B.Ink` under named groups — no
canvas, no DOM, no clock. It reads only the two counts the cart shows and the frozen cart
span; everything below is pinned so the tests can hold exact numbers.

- **Export**: `drawCart(ink: B.Ink, seen: CartCounts, cart: readonly [number, number,
  number, number]): void`, with `export interface CartCounts { cartIll: number; cartWell:
  number }` — the two fields of checks.ts's `seen` the cart draws from. The second test's
  counts (`secondIll`, `secondWell`) never touch the cart: at step six the cart's story has
  moved onto the small inset plan (probability.md 58–59), which P10 draws.
- **Body and wheels — group `"cart"`, four strokes whatever the counts**: the body box is
  `[cart[0], cart[1], cart[2], cart[3] − 45]` — (1440, 700) to (1770, 860) at the frozen
  span — bordered by `borderInk` (a heavy line and a hairline, two strokes). Two wheels,
  each one swelling `B.outline` stroke over `B.ellipsePts(cx, cart[3] − 24, 24, 24, 0, 32)`
  at w 2.2, seed 5, centred (cart[0]+80, 881) and (cart[2]−80, 881) — (1520, 881) and
  (1690, 881): the wheels span y 857 to 905, tucked three units under the body's bottom
  edge and standing on the footprint's floor. `ink.count("cart")` is **4** at every count.
- **Figures — the town's lots at cart scale**: every household is one closed square outline
  (w 0.7); an ill figure carries two crossing strokes inside (w 0.9, group `"figures-ill"`)
  — the shuttered door again; a healthy one carries a single shallow stroke from its bottom
  left to its top right (w 0.7, group `"figures-well"`), exactly the town's healthy mark.
  **Three strokes per ill figure, two per healthy** — the arithmetic the tests hold.
- **The stack and the pitch tiers**: ill fill first from the cart's floor up and left to
  right, healthy continue above them (probability.md 50–51). The interior is the box inset
  by `PAD = 10` on every side — usable width 310, floor at the box's bottom less PAD (y 850)
  — and the figure pitch steps down as the cart fills, so every landing fits:

  | households n | pitch p | figures to a row | rows at the worst n of the tier |
  | --- | --- | --- | --- |
  | ≤ 60 | 24 | 12 | 5 (60 → height 120) |
  | 61–240 | 12 | 25 | 10 (240 → height 120) |
  | > 240 | 8 | 38 | 11 (the worst landing, 360 + 30 = 390 → height 88) |

  Rows never pass the usable height of 140 at any tier, and the heaviest cart the shake can
  land — the wheel at its far end, 360 ill through and 30 well — fits with room to spare.
  The k-th household sits at `(box[0] + PAD + (k % cols) · p, floor − (⌊k / cols⌋ + 1) · p)`
  as its square's top-left corner; `cols = Math.max(1, ⌊310 / p⌋)` keeps a hostile span from
  dividing by zero. Every width clears the burin's lift (0.16), and strokes default to fully
  cut (`s0 = s1 = 0`), so `draw(ctx, Infinity)` shows the whole cart — no schedule, and no
  figure slides or pops in: they simply are, as the counts land.
- **Groups**: `["cart", "figures-ill", "figures-well"]` when both counts stand above zero;
  an empty group never registers (`Ink.groups()` derives from strokes alone), so the empty
  cart is `["cart"]` and an ill-only fill is `["cart", "figures-ill"]`.

`draw-cart.ts`, in full:

```ts
// draw-cart.ts — the iron cart: body, wheels, and the households that have fallen in.
// Pure: strokes into a B.Ink under named groups; no canvas, no DOM, no clock. The scene
// recuts it whenever `seen`'s cart counts move; every stroke defaults to fully cut.
import { B, borderInk } from "@/viz/plate/engine/index.js";

/** The two counts the cart shows — the fields of checks.ts's seen it draws from. */
export interface CartCounts { cartIll: number; cartWell: number }

const PAD = 10; // the breathing room between the body walls and the figures

// The pitch tiers: the figure size steps down as the cart fills, so every landing fits —
// twelve to a row at pitch 24, twenty-five at 12, thirty-eight at 8; the heaviest cart the
// shake can land (360 ill + 30 well) stays eleven rows deep inside the body.
const pitchOf = (n: number): number => (n <= 60 ? 24 : n <= 240 ? 12 : 8);

/** One household — a town lot at cart scale: a square outline, shuttered with two crossing
 *  strokes when ill, one shallow stroke when healthy. Three strokes or two, by design. */
function figure(ink: B.Ink, x: number, y: number, s: number, ill: boolean): void {
  ink.add([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]], 0.7);
  if (ill) {
    ink.add([[x, y], [x + s, y + s]], 0.9);
    ink.add([[x + s, y], [x, y + s]], 0.9);
  } else {
    ink.add([[x, y + s], [x + s, y]], 0.7);
  }
}

export function drawCart(ink: B.Ink, seen: CartCounts, cart: readonly [number, number, number, number]): void {
  const [x0, y0, x1, y1] = cart;
  const box: readonly [number, number, number, number] = [x0, y0, x1, y1 - 45]; // the wheels ride below the body's bottom edge
  ink.group("cart");
  borderInk(ink, box);
  for (const cx of [x0 + 80, x1 - 80]) {
    B.outline(ink, B.ellipsePts(cx, y1 - 24, 24, 24, 0, 32), { w: 2.2, seed: 5 });
  }
  const ill = Math.max(0, seen.cartIll);
  const well = Math.max(0, seen.cartWell);
  if (ill + well === 0) return; // the empty cart stands alone — body and wheels only
  const p = pitchOf(ill + well);
  const cols = Math.max(1, Math.floor((x1 - x0 - 2 * PAD) / p));
  const floor = box[3] - PAD; // the figures stack up from here
  ink.group("figures-ill");
  for (let k = 0; k < ill; k++) {
    figure(ink, box[0] + PAD + (k % cols) * p, floor - (Math.floor(k / cols) + 1) * p, p, true);
  }
  ink.group("figures-well");
  for (let k = 0; k < well; k++) {
    const j = ill + k; // the healthy continue above the ill, in the same order
    figure(ink, box[0] + PAD + (j % cols) * p, floor - (Math.floor(j / cols) + 1) * p, p, false);
  }
}
```

## The scene — four exact changes to P7's `Scene.tsx`, nothing else touched

**1.** The imports gain the cart, beside the other drawings:

```tsx
import { drawSieve } from "./draw-sieve";
import { drawCart } from "./draw-cart";
```

**2.** The cart block — inserted after the Enter listeners and **before** `feed`'s comment.
The order matters: `host.onStep` fires at registration, and that first feed already calls
`redrawCart`, so nothing here may be declared later. No forward references anywhere:

```tsx
    // The cart: its own ink, recut only when its counts move — during a shake every growth
    // frame lands new counts, so the figures drop in as the hold runs; at rest nothing is
    // recut. World coordinates, fully cut: an orientation flip leaves it be (rebuild()
    // re-lays border and town only).
    let cartInk: B.Ink | null = null;
    const cartCut = { ill: -1, well: -1 }; // nothing cut yet — the first call always cuts
    const redrawCart = () => {
      if (seen.cartIll === cartCut.ill && seen.cartWell === cartCut.well) return;
      cartCut.ill = seen.cartIll;
      cartCut.well = seen.cartWell;
      cartInk = new B.Ink();
      drawCart(cartInk, seen, LAYOUT.cart);
      cartInk.build();
      host.sheet.invalidate(); // the loop paints the new cart on its next frame
    };
    redrawCart(); // the empty cart at the first lay; arrivals and shakes recut it as counts move
```

**3.** Inside P7's `feed`, one line after the `land(...)`:

```tsx
      land(seen, step, reveal(step, rateFor(step, dial.value), hold.value));
      redrawCart(); // figures drop in as the counts move; at rest nothing is recut
```

**4.** In `draw`, one line after the riddle:

```tsx
        sieveInk.draw(ctx, Infinity, { dx: wob }); // the riddle rocks while the hold is down
        if (cartInk) cartInk.draw(ctx, Infinity); // the cart stands still, world-cut
```

Behaviour checklist:

- **Refit (window resize):** nothing screen-pixel; the sheet runs `build()` on a flip and
  `rebuild()` re-lays border and town. The cart ink survives orientation flips untouched —
  its strokes are world coordinates, fully cut.
- **Focus leaving mid-gesture:** unchanged from P4/P7 — the cart holds no gesture of its
  own; the release frame's rest-watch feeds once, and if that last landing moved a count,
  `redrawCart` recuts it there.
- **Every `sheet.invalidate()` trigger:** P5's rebuilds and the controls' own; plus
  `redrawCart` whenever the counts move (during a shake, every growth frame lands new
  counts — bounded by the heaviest tier, 360 + 30 figures), and the frame fn returning
  `true` for every held frame.

## Tests (copy exactly)

The cart's drawing tests — `src/viz/probability/bayes-rule/draw-cart.test.ts`, in full.
Pure ink arithmetic, so these run in the default node environment. Every number is the
design's: four strokes for the body and wheels at any count, three per ill figure and two
per healthy, and the tiers holding at the heaviest landing the wheel can produce. The
scene's tests are untouched by this card — jsdom's stub context cannot observe pixels (P7
established that), the arithmetic is pinned here, and the composition against the design is
verified visually in Part D, as with every other drawn figure.

```ts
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
```

## Steps

1. Create `draw-cart.ts` and `draw-cart.test.ts` exactly as above. Run the check — pure
   against the engine, so they go green without the scene being touched.
2. Make the four changes to `Scene.tsx`, keeping the cart block before `feed` — the first
   `onStep` fire already calls `redrawCart`. `Scene.test.tsx` is untouched; its arrival and
   wheel tests still pass unchanged.
3. Run the check until everything passes. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule
COMMIT: feat(bayes): the iron cart — households drop in, the ill settle cross-hatched first