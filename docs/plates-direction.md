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

**Site pages (decided 10 Dec 2026):** HTML text on every page, the lesson side panel and
the controls is set in **Fraunces** (titles, spaced capitals, labels, the italic
signature; `--face-roman`, `--face-display`, `--face-label`, `--face-script`) and
**Source Serif 4** (reading text; `--face-body`, `--face-book`), loaded with
`next/font/google` in `src/app/(site)/fonts.ts` and wired in `site.css`. The user
found Bodoni Moda's hairlines and Pinyon Script hard to read. Don't put Bodoni, EB
Garamond or Pinyon back on site pages. Script is used only for the footer line, set in
Fraunces italic.

**Inside the plate canvases** the lettering stays as it is: `engraveText` in the faces
below (`src/viz/plate/fonts.css`). The user decided this on 10 Dec: "leave the
visualisation, it's a work of art." Don't restyle canvas lettering to match the site.

**The explanations panel** (`.plate-lens*` in `site.css`) is for reading. It's 36rem
wide, Source Serif 4 at 17 px with 1.7 leading, lining figures, a roman (not italic)
lead paragraph, sections divided by a hairline, and numbered steps with the title on its
own line. Keep it that way. Don't shrink it back to small caps and tight leading.

- **Roman capitals**, Bodoni Moda 600, tracking 0.12–0.18em: plate titles, figure
  labels (`FIG. 2 · THE NULL SPACE`), the running head.
- **Italic**, Bodoni Moda: the lesson's question, scientific-style names
  (*matrix A*, *softmax*), the subtitle under a title.
- **Script**, Pinyon Script: short marginal notes only (one or two lines), always
  with the same words available as real text for screen readers.
- **Book text** (long reading on the site): a sturdy book serif chosen in the
  pilot (EB Garamond or Libre Caslon Text), 17–19 px, old-style figures in prose
  and tabular lining figures in readouts. No monospace anywhere on the site.
- No plate numbers on the canvas (removed 10 Dec, §11).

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

## 6. The grammar of a plate: what the marks can do

The grammar below is the **available-marks list**, not a layout. A lesson picks the marks
its subject needs and composes its own picture around them (see §7). The table stays as
the meaning-to-mark correspondence every scene draws from.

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

Internal vocabulary (for the team and the docs only; never shown to readers, see §11):
a lesson is a **plate**; its steps are **states**; the slider is the **pull** or
**ruler** with six **stations**. Readers see **lessons**, **steps**, **the slider**,
an **Explanation** panel, **figures** (`FIG. 1`), the **All lessons** page and
**topics**.

## 7. Composition: every lesson its own picture

There is no shared layout. Each lesson draws a real subject whose parts are the maths, in the
world of its topic, with its own composition, control and number of steps. The rules live in
[the design](superpowers/specs/2026-12-10-lesson-compositions-design.md) — the bar, the
anti-goals, the eight worlds, what stays common — and each lesson's finished picture is
designed in `docs/lessons/<topic>.md`, one section per lesson, in the seven-part format the
design defines (subject, moment, composition, control, steps, honesty, anti-generic check).

The standing rules, in brief:

- **No two lessons in a topic share a composition.** The banned anchors of the old layout —
  the three fixed panel positions and the six-station ruler — appear in no design.
- **The subject is the maths.** Every element of a composition is a part of the thing being
  taught: a contour line is a level set, a bird's tail is a velocity, a glowing billet is a
  temperature. Nothing is decorative that carries no meaning.
- **The state changes; the marks redraw.** Nothing fades, slides or pops in to explain a
  change; the picture is cut again in the new state.
- **Every design steps from its lesson object.** The steps, claims and assumptions in
  `src/content/curriculum/lessons/` are unchanged by a design; only the picture and the
  controls are new. A step shows a starting state and poses a challenge; it never plays the
  resolution.
- **The model is the only truth.** A scene reads its numbers from the lesson's pinned model
  functions; the scene never invents data and never reads `host.pull`.
- **Reader-facing words are plain** (§11): the picture may be a forge, but the canvas text
  says what it means.
- **Keyboard parity.** Every picture-native control is reachable and operable by keyboard,
  and ← → on the page still move steps.

What stays from the old layout: a ruled border (heavy rule plus hairline, 9 px apart at
1920 wide) frames the figure, and hatching is spaced relative to the figure (about 1/180 of
its height) with a minimum line width of 0.6 CSS px on projectors and 0.35 px elsewhere.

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
- Topic cards: an emblem drawn when it comes into view, the title in capitals, an
  italic tagline, a swatch of the track's colour and a lesson count. No numerals.
- The header holds the site name, *All lessons*, the *Topics* menu, *About* and search.
  There's no page label at the right. The footer gives the site name, a one-line
  description, links, "Made by …" and the type credits.
- The home page's figure draws itself on arrival: scattered stipple gathering
  under a curve (noise to meaning), captioned *Noise* and *Meaning*.
- The 404 says *Page not found*.

## 10. The anti-slop checklist

Every page and plate is checked against this before anyone sees it:

- [ ] No glow, bloom, blur, gradient fill, glass or drop shadow.
- [ ] No navy or black ground; no dark mode.
- [ ] No pill buttons, rounded cards or floating panels.
- [ ] No monospace labels, no ALL-CAPS sans labels, no emoji, no stock icons.
- [ ] No space or star copy (constellation, cosmos, galaxy, observatory).
- [ ] No craft or design-system words in anything a reader sees (§11).
- [ ] Every tone is lines or stipple; no flat grey shapes.
- [ ] Every line swells; no even-width vector strokes except rules.
- [ ] Colour appears only as a wash, on the thing being taught.
- [ ] Nothing fades, slides or pops in.
- [ ] Side by side with the Lemo-Opuscar honeybee plate, the page would not
      look out of place in the same book.

## 11. Reader-facing wording (decided 10 Dec 2026)

This overrides §4, §6, §7 and §9 wherever they differ. The engraving vocabulary in
this doc is how *we* design. Readers never see it. To a reader, the site is **a set of
interactive lessons on the maths behind AI**, where they learn by dragging,
adjusting and watching. Write it the way a clear textbook or a good teacher talks:
plain, direct and specific. No craft metaphors, no showing off the design, nothing
cringe. The user's words: "don't make it sound like the design system".

**What readers see:**

| Instead of (internal) | Write |
| --- | --- |
| plate, Plate N, Pl. N | lesson (no number) |
| Part, Part N | topic |
| List of Plates, the atlas | All lessons |
| state, station, First state | step, the first step |
| the mark, the ruler, pull the mark | the slider, drag the slider |
| itinerary | learning path |
| engraved / earlier edition / in preparation | new style / older version, being updated / coming soon |
| Explanation of the Plate | Explanation |
| amount of ink, the ink (as a quantity) | area, shading, detail (whichever is literally true) |
| washed, laid the wash | shaded, highlighted |
| cut, cut heavy (drawing) | drawn, drawn heavy |
| burnished and re-cut | redrawn, changes to |
| roundel | Fig. 3, the circle on the right |
| proof (SVD picture) | the approximation, the picture |
| stipple pile, hairline | the pile, a thin line |
| "Honesty tag: exact." | "Nothing is approximated." (`codex` still ends with a paragraph starting "Exact." or "Approximate.") |
| frontispiece, preface, colophon, folio, del. et sculp. | home, about, footer, (nothing), "Made by …" |

**Banned anywhere a reader can see it.** That covers page copy, every field of a lesson
object (`summary`, `interaction`, `steps`, `codex`, `assumptions`), text drawn on a
canvas, `MET_NOTE` and log notes, the scene's `LABEL` and other aria labels, and
button titles. The banned words: plate, engrave/engraving/engraved, burin, cut/re-cut
(meaning drawing), burnish, ink (as a medium or quantity), wash/washed, stipple, hairline,
proof, roundel, station, state (meaning a step), "the mark", ruler, folio, frontispiece,
colophon, Part with a numeral, roman numerals used as numbers, and Latin. The older copy
pass list still applies too: light, beam, lamp, lens, glow, star, comet, constellation,
crystal, observatory, cosmos, galaxy, amphitheatre, spotlight.

**On the canvas:** the running head is the topic name alone (`engraveText(ctx, "LINEAR ALGEBRA", …)`).
There's no `PL.` number. Figure labels `FIG. N · …` are fine; keep their words plain
(`FIG. 2 · THE APPROXIMATION`, not `THE PROOF`).

**Not covered by this rule:** code names (`PlateStage`, `plate-lessons.ts`,
`isPlateLesson`, `.plate-*` CSS, `stations` in models), the `/atlas/...` URLs,
tests and these docs. Don't rename them; it would churn files for no reader benefit.

**Lesson designs (`docs/lessons/`) may use the internal words.** Whoever turns a design into
a lesson object, a card or canvas text translates it with the table above. Never copy it word
for word.

Examples of the voice (from the finished lessons):

- "Drag the slider through six steps. Between the first and the second, grains fall
  from the u scale, run across to the curve F(x) and drop to the floor, where they pile up."
- "Nine of the ten ill squares are shaded and one is not: a sensitivity of 90% finds
  nine ill people in ten and misses the tenth."
- Home: "Each lesson is a visualisation you can drag, adjust and step through, so you can
  see why the maths works rather than just read that it does."
