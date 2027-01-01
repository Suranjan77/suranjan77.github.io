# Worlds written in Blood

`depot/` is the world behind `/depot`. The built file, `public/depot/depot.wasm`, is kept in the repository, so
building the site does not need Blood. After changing the world, with Blood 0.0.28 and LLVM on the path:

```sh
cd blood/depot
blood test
blood build depot --target wasm32-unknown-unknown --emit cdylib --release -o ../../public/depot/depot.wasm
```

Then run `npx vitest run src/features/depot`, which tests the built file.

## Tidefall

**Tidefall** in the site header changes this tab into a painted game world. **Notebook** changes it back. The address and
the running experiment stay as they are, and embeds always use the notebook. Drawing is done in WebGL by the browser. What
moves is worked out by Blood programs, each built to a small file that is kept in the repository:

| Program | What it moves | Built file |
| --- | --- | --- |
| [vast/life](vast/life.blood) | Villagers, deer, birds and fish round the walker. People make way for him | public/tidefall/vast/life.wasm |
| [ride](ride/ride.blood) | The boat and the dragon | public/tidefall/vast/ride.wasm |
| [paint](paint/) | The title page and the lake | public/tidefall/slice/paint.wasm |
| lessons/<slug> | One lesson scene each, from that lesson’s own numbers | public/tidefall/lessons/<slug>.wasm |
| [tidefall](tidefall/) | Marks on small figures in the notebook layout | public/tidefall/tidefall.wasm |

Build a lesson with `node scripts/build-lessons.mjs --test <slug>`. Build the villagers with

```sh
cd blood/vast
blood build vast --target wasm32-unknown-unknown --emit cdylib --release --opt z -o ../../public/tidefall/vast/life.wasm
```

A lesson program receives its input and a time step and writes `ink`: twelve numbers of head (number of marks at 2, whether
anything moves at 3), then its own cells, then the marks as x, y, v. The page places words, handles and pictures at the marks.
A lesson whose picture is one whole painting uses `Painted` from `src/viz/kit/paint/Painted.tsx`. Its painting and movable
parts are in `public/tidefall/scenes/<name>/`, and its `draw.ts` lays them out. `k-nearest-neighbours`,
`simulated-annealing` and `embeddings` are made this way. [The list of scenes](../art/tidefall/lessons.md) names a place for
each of the 61.

The world in `src/features/tidefall/`: `vast.ts` draws and steers, `vastChunks.ts` plants the country, `whole.ts` and
`wholePlans.ts` hold places painted in one piece, `wholeLay.ts` leads roads and rivers to them and lists their doors. Every
building is the door to a lesson.

## Figures in the notebook layout

| Roles | Blood source | Lessons |
| --- | --- | --- |
| 100–199 | [geometry](tidefall/geometry.blood) | 11 in calculus and linear algebra |
| 200–399 | [learning](tidefall/learning.blood) | 14 in classical ML and deep learning |
| 400–599 | [stochastic](tidefall/stochastic.blood) | 14 in probability, optimisation and diffusion |
| 600–799 | [computing](tidefall/computing.blood) | 14 in data structures, search, parallel computing and software systems |
| 800–899 | [language](tidefall/language.blood) | 8 in language models |

The [scene entry point](tidefall/scenes.blood) accepts the current and previous
measurements and progress from 0 to 1. The [browser adapter](../src/features/tidefall/stage.ts)
supplies both arrays from a shared scratch allocation. A new group starts at
rest. The Blood duration function gives each action 265–790 ms, then the clock
stops. Rapid input tracks the pointer directly. When the length of
a series changes, the previous array is reset to the new series. Reduced motion
draws the final state immediately. Keep all measurements finite and make the
final frame explain the change without relying on animation.

[Paint](tidefall/paint.blood) combines measured SVG marks with transparent
paintings in `public/tidefall/paint/`. Use `sprite` for a centred object and
`inlay` for a surface with its origin at the top left. A negative sprite width
mirrors the artwork. Blood supplies the position, angle, depth cues and timing.
For moving labels, `carry` moves the artwork and the adjacent `data-ride`
label together, keeping the pointer target stationary. Give reparented
items a stable `data-piece` so they travel from their previous position.

The browser requests only the paintings used by the current figure. It waits
for each group's assets to decode before revealing the group.
An adjacent `data-paper` shape remains the original hit target. Its face
becomes transparent only after the group has painted successfully. Ancillary
HTML activities can include an SVG marked `data-tf-only`. The browser removes
the generated marks on mode change. The programming sessions retain their
Python editors, execution, output, and individual part links.

The generated paintings and compiled module live in `public/tidefall/`.
Blood 0.0.28 needs a WebAssembly linker. Set `BLOOD_WASM_LD` to its absolute
path if `wasm-ld` is outside PATH. Use the VM for the pure tests because
the package uses the WebAssembly linker flag for browser imports.

```sh
cd blood/tidefall
blood check
blood lint
blood test --engine vm
blood build tidefall --target wasm32-unknown-unknown --emit cdylib --release -o ../../public/tidefall/tidefall.wasm
```

After building the static site, run `npx playwright test e2e/tidefall.spec.ts`
from the repository root. In the hash table example, check that parcel 5410
moves from shelf 0 to shelf 8 when the multiplier changes from 1 to 2.
Check that switching back still shows 58 as the last total, even with motion
disabled. Independent learner review is pending.

### Painted object index

Each number below is a filename in [the paint directory](../public/tidefall/paint/).
The objects are original generated illustrations prepared as transparent WebP
cutouts. They sit in the same coordinate system as the underlying measurements.
For instance, the cart rotates with the tangent and a moving parcel keeps its
number attached. Cast shadows belong to the scene so they can separate from
an object as it lifts. Flat surface textures are the exception to the cutouts.

| IDs in order | Objects |
| --- | --- |
| 0–7 | Red roof, teal roof, green tree, flowering tree, walker, teal coat, red coat, cart |
| 8–15 | Grass, flowers, rock, door, lantern, bee, boat, flag |
| 16–23 | Coin, stone, orange, pear, umbrella, coat, valve, workshop |
| 24–31 | Drop, red letter, blue letter, scroll, compass, lens, plumb bob, sun |
| 32–39 | Card, oak tile, ceramic, stone, green tile, red tile, chest, crown |
| 40–47 | Teal marble, amber marble, pin, scissors, parcel, bus, clock, open gateway |
| 48–55 | Monitor, folder, register, book, red cup, teal cup, violet cup, ochre cup |
| 56–63 | Tap, lid, glass, scale, window, lit bulb, unlit bulb, notebook |
| 64–71 | Oak, parchment, grass, earth, water, ceramic, brick, dark wood surfaces |
| 72–79 | Plum, date, kite, loose flag, green counter, ivory counter, gold counter, marker |
| 80–87 | Gear, wheel, bottle, satchel, shelter, knob, clock hand, arrow |

For a motion check, compare the final SVG marks with and without reduced
motion. Try the same change twice in quick succession and reverse it. Verify
that the labels follow, that the object stops at the measured value, and that
no animation continues once the action ends. Check the narrow layout too.
A blocked image request should leave its paper mark and control usable.

### Tidefall worlds

The remaining scenes use four painted locations. Role-specific Blood code
positions actors, draws any supporting surfaces and sets the motion for the
current action. A cropped or deformed surface must keep the lesson's actual
coordinate transform. The shared world helper keeps the horizon and edges
quiet enough for foreground measurements.

| IDs in order | Painted art |
| --- | --- |
| 88–91 | Meadow, valley, workbench, shallows |
| 92–95 | Post office, post box, letter crate, wagon |
| 96–99 | Teal clerk, red clerk, mill, footbridge |
| 100–103 | Camera, projector, palette, easel |
| 104–107 | Hourglass, balance, koi, wildflowers |

For a cache miss, the cart travels from storage while all four tiles move
to the shelf. The next pixel in the same row adds one bead and leaves the
trip count unchanged. On a phone, check the first five pixels along rows
against the first five down columns. The two paths must cost two and five
trips respectively. Open the same link in Notebook and check the total.

## Reviewing the painted scenes

The picture and its motion use the original mathematical model. Switch
between Tidefall and Notebook on the same URL to compare a particular case.
The marks in the last frame should explain the result with motion disabled.

| Example | Change to try | What should stay true |
| --- | --- | --- |
| Vectors | Turn the staff through a right angle | Its shadow shrinks to zero, then changes side. |
| Norms | Walk to the road, then change the walking rule | The reached region first touches the road at the shortest distance for that rule. |
| Jacobians | Halve the stamp | The actual print still follows the bend. Its discrepancy from the straight approximation in the original coordinates falls by a factor of four. |
| Low-rank reconstruction | Add a layer | The reconstructed pixels come directly from the selected singular components. The frame sits outside the measured grid. |
| K-means | Move a pot and run one round | Each pot moves to the mean of its assigned colours. The source photo is unchanged. |
| Bias and variance | Vary the number of bends | The red bracket spans the estimates at the selected time. Off-scale readings are still in the calculation. |
| Law of large numbers | Add a row of observations | The fulcrum marks that row’s mean. One result goes in the corresponding bin. |
| Training loss | Open the letter | The ribbon spans the discrepancy. The square measures the squared error. |
| Shared memory | Add two pairs separately | Both results can occupy the same round. A sum using either result must come later. |
| Deadlines | Set the medium job to 51 ms, then lend the crown | The urgent job finishes at 75 ms, then at 24 ms. The deadline remains at 75 ms. |
| Rollouts | Set the fault and rollout to the same minute | Only the trial group receives the faulty version. All 100 tills remain accounted for. |

The first small-screen pass exposed labels over foliage, a marker over the
rollout building, and a file clerk under the urgent job’s crown at zero delay.
The revised scenes outline those labels and separate the markers. Keep the
physical objects outside the calculation when judging a change. A painted
hillside can suggest the direction of travel, while the formula and the
position on the curve determine the step. Independent learner evaluation
remains pending.
