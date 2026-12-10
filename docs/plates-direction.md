# The Atlas of Plates: art direction

8 December 2026. This replaces the Night Observatory look and the Refocus light
worlds for the whole site and every lesson. The plan of work is in the session
plan; this file is the direction every page and every plate is judged against.

**Credit.** The visual grammar follows the *Copperplate Engraving* style of
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab).
Its style text is CC BY-NC 4.0, so it is not copied here: this file is our own
description. Its drawing engine is MIT and is vendored, with its licence, in
`src/viz/plate/engine/` (first vendored in `sketches/plates/kit/`, since deleted). Fonts: Bodoni Moda
and Pinyon Script, SIL OFL 1.1.

## 1. The idea

The site is a bound **atlas of engraved plates**. Each lesson is one plate
that engraves itself in front of the reader, and the reader's hand re-cuts it.
A 19th-century natural-history plate is the model: a centred subject, numbered
figures, magnifying roundels with leader lines, roman capitals over an italic
name, a ruled border, a plate mark pressed into cream paper, and watercolour
laid by hand on the one part that matters.

Why it is not slop: it is one material with hard rules (one ink, lines only,
colour rationed) and an authored order of making. Nothing in it is a default
of a UI kit or a shader demo.

## 2. Three rules of the medium

1. **Tone is lines, never fills.** Light is bare paper. Half-tone is one
   family of parallel lines; shadow adds a crossing family; the deepest dark a
   third, lozenge-making family. No grey anywhere in the ink.
2. **Every line swells and tapers.** It enters as a hair, thickens where the
   form turns from the light, and lifts out to a point. A line of even width
   reads as a pen or a vector diagram: never.
3. **Colour comes afterwards, by hand.** Transparent wash, laid flat region by
   region under the ink, spilling slightly past the line. Colour is an event,
   reserved for the thing the plate teaches.

## 3. Tokens

| Token | Value | Use |
| --- | --- | --- |
| Paper | `#f1e8d2` laid paper, fibres, faint foxing | the ground of every page |
| Plate tone | paper darkened ~4% inside the plate mark | figures sit on it |
| Ink | `#1c1510` | all text, all lines |
| Ink, quiet | the same ink at 62% (never a grey hex) | secondary text, hairlines |
| Light | from the upper left, `[-0.55, -0.6, 0.58]` | every figure, 2D and 3D |

**Track pigments** (one per track, transparent, multiplied under the ink):

| Track | Pigment | Hex |
| --- | --- | --- |
| Probability | yellow ochre | `#c8912e` |
| Linear algebra | madder rose | `#b4505a` |
| Calculus | sap green | `#6f8a3a` |
| Classical ML | vermilion | `#c4512f` |
| Deep learning | indigo | `#3f4f7a` |
| Diffusion | verdigris | `#4f8f80` |
| Large language models | ultramarine | `#3f5fa8` |
| Optimisation | burnt sienna | `#a35a2e` |

A plate uses its track's pigment, and at most one second, quieter pigment (a
blue-grey `#a9bcc0` or buff `#d8c08a`) when two identities must be told apart.
Where the two washes overlap they mix by multiply: that overlap is the
meaning "both".

## 4. Type

- **Roman capitals**, Bodoni Moda 600, tracking 0.12–0.18em: plate titles, figure
  labels (`FIG. 2 · THE NULL SPACE`), the running head.
- **Italic**, Bodoni Moda: the lesson's question, scientific-style names
  (*matrix A*, *softmax*), the subtitle under a title.
- **Script**, Pinyon Script: short marginal notes only (one or two lines), always
  with the same words available as real text for screen readers.
- **Book text** (long reading on the site): a sturdy book serif chosen in the
  pilot (EB Garamond or Libre Caslon Text), 17–19 px, old-style figures in prose
  and tabular lining figures in readouts. No monospace anywhere on the site.
- Plate numbers in roman numerals: `PL. XXII.`

## 5. Motion: the verbs

Things on a plate are **cut** (lines grow at burin speed in the engraver's
order: outline, first hatching, crossing, darks), **written** (script, left to
right in one stroke), **bloomed** (a wash spreads from where the brush touched,
with a wet rim that dries), **laid** (a sheet is laid down or peeled), and
**burnished and re-cut** (a region is scraped back and cut again: how a plate
changes between states).

Never fade, never slide, never scale-pop, never blur. This is the site's law
("nothing is created, nothing is destroyed") said in ink: lines arrive by
being cut and leave by being burnished out.

While the reader drags, the affected region is cut as a fast **trial proof**
(wider spacing, fewer families); when the hand rests the **fine proof** is cut.
With reduced motion, every state appears finished, with no cutting.

## 6. The grammar of a plate

| Meaning | On the plate |
| --- | --- |
| Measure (probability, density, weight) | hatch density and line weight; 1 → 2 → 3 families |
| Extreme concentration | the third, lozenge family: the deepest black |
| Identity (class, source, sign) | a wash (track pigment; a second, quieter one at most) |
| Both identities | the two washes overlapping |
| Uncertainty | stipple or broken lines in place of clean swelling lines |
| Gradient, the pull | hachures: short strokes running downhill, weight ∝ steepness |
| Threshold, decision boundary | a cut contour; graded hatching for a soft boundary |
| Projection, a lost dimension | a cast shadow, hatched |
| Change over time | states of the plate; proofs side by side |
| A detail | a roundel: double-ruled circle, magnified, joined by a leader |
| Not in use | bare paper |

Lesson vocabulary: a lesson is **Plate N**; its steps are the plate's
**states** (*First state*, *Second state* …); the codex is the **Explanation of
the Plate**; labels are **figures** (`FIG. 1`). The atlas index is the
**List of Plates**; a track is a **Part**.

## 7. Layout of a plate

- A plate mark (pressed bevel) and a ruled border (heavy rule plus hairline,
  9 px apart at 1920 wide) frame the figure.
- Running head inside the border: part name at left, `PL. N.` at right, title in
  capitals centred with its italic subtitle below.
- The subject is centred; roundels and their labels sit in the margins; leaders
  run from a dot on the part to the roundel rim, never crossing the subject.
- On portrait phones the plate is portrait (natural-history plates often were):
  the subject above, roundels below in a row.
- Spacing of hatching is set relative to the figure (about 1/180 of its height)
  with a minimum line width of 0.6 CSS px on projectors and 0.35 px elsewhere,
  so hair lines survive a projector without going grey on a laptop.

## 8. 3D: engraved specimens

Only where the idea has depth: 3×3 maps and volumes, surfaces of two-input
functions, kernel lifts, stacked layers, embedding spaces. The 3D figure gives
the form; quantities are read on flat companion figures: **Fig. 1
perspective, Fig. 2 plan, Fig. 3 section**.

The 3D renderer (three.js) draws the same way as the 2D engine:

- Hatch lines are level sets of up to three **line fields** declared per object
  (height, a face parameter, latitude, slicing planes), computed in object
  space so they ride the surface as it turns.
- Line width comes from tone (one light from the upper left, plus a shadow
  map) with the swell law; each family switches on at its threshold (about
  0.14, 0.5, 0.78) by growing from a hairline, never by alpha.
- Constant on-screen spacing: lines halve by octave as the figure shrinks,
  and dropped lines thin to nothing. No grey, no moiré.
- Silhouette and crease outlines, heavier on the side away from the light.
- Cast shadows are a hatch family. Washes multiply under the ink. Point clouds
  are stipple, finer and lighter in the distance.
- The camera is the specimen turned on its stand: a guided pose per state, a
  small free turn on desktop by dragging bare paper, none on phones.
- Forbidden: PBR, environment maps, bloom, ambient-occlusion grey, smooth
  shading, depth-of-field blur.

## 9. The site

- Pages are sheets of the same paper. Sections are separated by a rule and
  hairline, or a small engraved fleuron, never by cards with shadows.
- Links are ink with a hairline underline; a hovered link gets a heavier rule
  cut under it. Buttons are engraved labels inside a ruled box with square
  corners. No pills, no rounded cards, no glass, no drop shadows.
- Site pages carry no plate mark and no bevel (ruling of 10 Dec): the plates
  have their own engraved border, and the pages around them are open paper.
  Cards are a hairline ruled box whose rule is cut heavier on hover.
- Part cards: part number in roman numerals, a small emblem engraved by the
  burin when it comes into view, title in capitals, italic tagline, a swatch of
  the track's wash.
- The header is a running head with the page's folio at the right (*Pl. VI.*,
  *Part II.*); the footer is a colophon (*del. et sculp.*, type credits).
- The home page's figure is engraved on arrival: scattered stipple gathering
  under a curve that is cut and washed (noise to meaning).
- The 404 is *Plate wanting*.

## 10. The anti-slop checklist

Every page and plate is checked against this before anyone sees it:

- [ ] No glow, bloom, blur, gradient fill, glass or drop shadow.
- [ ] No navy or black ground; no dark mode.
- [ ] No pill buttons, rounded cards or floating panels.
- [ ] No monospace labels, no ALL-CAPS sans labels, no emoji, no stock icons.
- [ ] No space or star copy (constellation, cosmos, galaxy, observatory).
- [ ] Every tone is lines or stipple; no flat grey shapes.
- [ ] Every line swells; no even-width vector strokes except rules.
- [ ] Colour appears only as a wash, on the thing being taught.
- [ ] Nothing fades, slides or pops in.
- [ ] Side by side with the Lemo-Opuscar honeybee plate, the page would not
      look out of place in the same book.
