# Art direction: from diagrams to awe

6 December 2026. Written after the user said the lessons "are not
art, that's generic like any math book or visual, we need to reach the
divine". They then saw Refocus on a second device and loved it; the plan to use it
across every track is [worlds.md](worlds.md). Section 3 is the bar every
scene is judged against. The hero piece that tested it is
[../sketches/divine/refocus.html](../sketches/divine/refocus.html) (run
`node sketches/divine/tools/serve.mjs`, open
`http://localhost:8123/sketches/divine/refocus.html`).

## 1. What was wrong, looking at the running site

The converted lessons are a near-black void, hairline strokes, faint dots, and
a floating panel of sliders. Judged against film:

| Film has | The site had |
| --- | --- |
| A focal point, the brightest thing in the frame | Nothing brighter than anything else |
| Real luminosity: bloom, halation, depth of field, haze | Thin additive points, no glow, no depth |
| A protagonist who wants something | Points and a control panel |
| One authored moment with a beat before it and a hold after it | A continuous state to fiddle with |
| A colour arc across the piece | Two fixed hues per track |
| Vastness | A few thousand points on a CPU |
| Restraint (empty frame, one line of text) | Dials, sliders, segmented controls |

The "instruments of light" plan fixed the *idea* of each picture but kept the
*manner*: a diagram on a dark background. Rendering a diagram in light is
still a diagram.

## 2. What the research says

Sources are linked; where a source is a blog or a student thesis, that is
said. Each finding ends with what we take from it.

### Awe is vastness plus a mind being changed

Keltner and Haidt's account of awe has two parts: perceived vastness (beyond
your usual frame of reference, physical or conceptual) and a need for
accommodation (the experience will not fit what you already believe, so the
belief must change) ([Keltner and Haidt, 2003](https://pubmed.ncbi.nlm.nih.gov/29715721/);
[Berkeley white paper](https://ggsc.berkeley.edu/images/uploads/GGSC-JTF_White_Paper-Awe_FINAL.pdf)).
Awe-inspiring scenes raised learning motivation in children
([University of Chicago study](https://knowledge.uchicago.edu/record/10855/files/Seeing-awe-How-children-perceive-awe-inspiring-visual-experiences.pdf));
the evidence that awe improves learning is thin and mostly correlational.

Kant's mathematical sublime is the same shape: a magnitude the imagination
cannot grasp but reason can name ([summary](https://1000wordphilosophy.com/2023/11/11/kants-theory-of-the-sublime/)).
The Eames' *Powers of Ten* made scale visible with one continuous move, a power
of ten every ten seconds ([overview](https://en.wikipedia.com/wiki/Powers_of_Ten_(film))).

*Take:* mathematics already supplies accommodation (the click when a
structure appears). We have supplied no vastness. Use a hundred thousand
photons, not nine thousand, and build each lesson toward a moment where the
mind has to change.

### Light that is felt: Shinkai

Shinkai's skies and flares are composited, not drawn: almost every light
source gets a flare, backgrounds are blurred with a lens filter so they read as
photographed, and light carries the story (a single patch of sunshine leads
the protagonist across a city in *Weathering with You*)
([canmom's shot breakdown](https://canmom.art/films/animation-night/44-makoto-shinkai);
[VFX Voice](https://vfxvoice.com/suzume-is-hardly-disastrous-for-makoto-shinkai/);
[an academic analysis](https://www.shs-conferences.org/articles/shsconf/pdf/2024/13/shsconf_apmm2024_04007.pdf)).
Bloom is a soft neutral glow; halation is a warm red-orange halo from
scattering in film; stacked, they give anime its haze
([bloom, halation and flare](https://www.vsco.co/learn/halation-vs-bloom-vs-lens-flare)).

*Take:* the camera is a character. Every piece gets bloom, halation, chromatic
fringing at the edges, grain and depth of field. Out of focus is a *disc of the
same light*, which is also physically true.

### The twilight hour is the hour of ambiguity

*Kataware-doki* (the hour in *Your Name*) is a pun on "who is that?": the
time when light is too poor to recognise a passer-by
([BFI interview](https://www.bfi.org.uk/news-opinion/sight-sound-magazine/interviews/your-name-makoto-shinkai-young-adult-body-swap-romance);
[a retrospective](https://medium.com/anitay-official/makoto-shinkai-retrospective-your-name-be349d6a1a0f)).

*Take:* this is our tagline in a single word. Noise is dusk, where nothing can
be identified; meaning is dawn, where identity arrives. The piece's sky is the
progress bar: it moves from midnight to first light as the picture resolves.

### A colour script is an emotional arc

Pixar paints a colour script before the film: small abstract images that set
the palette and mood of every scene in order, and that lighting, environment
and character departments all follow
([StudioBinder](https://www.studiobinder.com/blog/what-is-a-color-script-definition/);
[Lou Romano on *Up*](https://www.slashfilm.com/503975/cool-stuff-lou-romanos-color-script-for-pixars-up/)).

*Take:* each lesson has a colour script across its observations (cold and
unresolved, warming toward understanding), not two fixed hues.

### Character comes from motion, not rendering

Heider and Simmel (1944) showed triangles and a circle moving; 33 of 34
viewers described "animated beings" with intentions
([the paper](https://pdodds.w3.uvm.edu/research/papers/others/1944/heider1944a.pdf)).
Disney's twelve principles (squash and stretch, anticipation, staging, follow
through, slow in and out, arcs, secondary action, timing, exaggeration, appeal
and the rest) are the toolkit for exactly that
([*The Illusion of Life*, chapter](https://www.cs.duke.edu/brd/Teaching/Previous/Animation/Papers/principles.pdf);
[overview](https://www.studiobinder.com/blog/what-are-the-12-principles-of-animation/)).

*Take:* every lesson gets a protagonist made of light: a spark that is
dragged, lags, overshoots, hesitates, stretches with speed and settles. The
reader's hand is *on a character*, not on a slider. The spark is also the pull.

### The empty moment is the strongest one

Miyazaki's *ma*: a pause, an interval, a train ride in silence, which lets
the audience feel with the character and makes the action around it land
([Final Draft](https://www.finaldraft.com/blog/hayao-miyazaki-says-ma-is-an-essential-storytelling-tool);
the Ebert interview it cites is a primary source I did not read directly).

*Take:* the HUD recedes. One line of caption at a time, long holds, no
simultaneous panels. An empty frame with a single spark is a design.

### Each world has its own look; the emotion is what is uniform

*Into the Spider-Verse* built a visible, deliberate look (ink lines, halftone
dots, animation on twos) that would have been a mistake in a Pixar film
([Cartoon Brew](https://www.cartoonbrew.com/feature-film/if-its-not-broke-break-it-sony-imageworks-renegade-approach-to-spider-man-into-the-spider-verse-167321.html)).
*Across* gives each universe its own medium; Gwen's world is a watercolour
"mood ring" that changes with her feelings, and the team wanted worlds "not
always consistent in execution, but uniform in emotional direction"
([AWN](https://www.awn.com/news/spider-man-across-spider-verse-feature-six-different-art-styles);
[VFX Voice](https://vfxvoice.com/diversity-reigns-supreme-in-spider-man-across-the-spider-verse/)).

*Take:* a track can have its own medium and mood, and the world can *change
with the reader's understanding*. Hypotheses for tracks are in section 5.

### Real physics, rendered as spectacle

*Interstellar*'s black hole came from an actual renderer solving light through
Kerr spacetime; the film's split shadow emerged from the equations, and the
team published it ([DNGR paper](https://arxiv.org/abs/1502.03808);
[Physics World](https://physicsworld.com/a/decoding-the-dark-arts-of-interstellars-black-hole/)).
Disney's microbots in *Big Hero 6* are a procedural swarm built for art
direction, not a flocking simulation
([SIGGRAPH abstract](https://history.siggraph.org/learning/procedural-animation-technology-behind-microbots-in-big-hero-6)).

*Take:* the strongest scenes are exact maths at cinematic fidelity. Do not
fake the maths to get the look, and do not dilute the look to keep the maths.

### Light art and the sublime

Turrell and Eliasson make *perception itself* the medium
([ACMI](https://www.acmi.net.au/stories-and-ideas/olafur-eliasson-james-turrell-perception-can-shift-perspective/)).
Ikeda turns data into the sublime, on the border of sound and light
([Vinyl Factory](https://thevinylfactory.com/features/data-as-spectacle-a-ryoji-ikeda-overview/)).
Whitney's *Arabesque* grew mathematical harmony into visual music from Islamic
geometry ([SIGGRAPH archive](https://history.siggraph.org/artwork/john-whitney-arabesque)).
Abbot Suger rebuilt Saint-Denis so that walls of stained glass could lead the
viewer toward divine light ([Linda Hall Library](https://www.lindahall.org/about/news/scientist-of-the-day/abbot-suger/);
historians dispute how much that rested on a Dionysian light mysticism).
Akten's *Learning to See* shows a network seeing only what it already knows
([paper](https://arxiv.org/abs/2003.00902v1)).

*Take:* the divine in light art is a window flooded with colour, a long held
look, and data treated as a reverent subject. A rose window is the most direct
answer to "divine"; it is also a risk (section 6).

### Games make the hand part of the beauty

*Journey* spent about three years on its sand, because the sand's glitter and
response to the player carries the emotion ("awe towards the unknown", in
Jenova Chen's words) ([The Ringer](https://theringer.com/2022/03/11/video-games/journey-jenova-chen-thatgamecompany-video-games-art)).

*Take:* the pull gets physical response and secondary action, and the world
reacts to the touch.

### Hand-drawn effects: motion has authorship

Kanada's liquid fire, lightning cycles and angular, exaggerated effects
(see [animetudes](https://animetudes.com/2021/07/21/yoshinori-kanada-and-the-nature-of-animation/))
are a reminder that effects were once *animated by an author*, not simulated.

*Take:* where it matters, hand-author the timing (the held beat before the
reveal) rather than letting the physics decide.

## 3. The bar, version 3

Version 2 kept the old rules "no legend" and "the controls disappear". The
diffusion review (8 December 2026, [teaching.md](teaching.md)) showed what
they cost: unnamed lights, hidden controls and steps that did the work for
the reader. Version 3 drops both, and adds what a lesson needs to teach. Not
available elsewhere, and same cue same meaning, still stand.

A scene fails if it answers "no" to any of the first nine.

1. **One focal point**, the brightest and sharpest thing, always.
2. **Value structure:** most of the frame deep dark or deep colour; light is
   rare and so it matters.
3. **One authored moment**, with anticipation, the event, and a long hold.
4. **A protagonist made of light**, with weight (lag, overshoot, stretch),
   that moves only when the reader grabs it: never teleported by a press
   elsewhere.
5. **Vastness:** at least fifty thousand light elements, on the GPU.
6. **The mind must change:** a single frame where the structure clicks.
7. **The reader does it:** each step sets up a task and waits; the scene
   answers what the reader did. A prediction comes before the key reveal.
8. **Named, briefly:** each new object in the picture gets a short label at
   the step where it first matters, and the lesson's key number is drawn on
   the stage as a gauge.
9. **Grains stay grains:** clear points, not smoke; blur and haze only where
   they mean something.
10. **Camera craft, restrained:** bloom, halation, grain and fringe at a level
    that never hides the picture; shafts for the authored moment, not always.
11. **A colour script** across the observations; the sky is the progress bar.
12. **Quiet controls, never hidden:** every parameter has a named control on
    the stage that dims while unused; one caption at a time, never repeating
    the step card.
13. **Truth:** the maths is exact; nothing is faked for the look, including
    parallax or drift that moves grains off their computed places.
14. **Would someone screenshot it?** If not, it is not finished.

## 4. What the hero piece shows

*Refocus* takes the site's tagline literally.

- 65,536 motes of static, out of focus: soft overlapping bokeh discs at dusk,
  each carrying the same light as its sharp self.
- A spark at the bottom is the only bright thing. Drag it up. It has a spring,
  so it lags, overshoots and settles, and stretches with speed. If left
  alone it dips and hops to invite touch.
- As it rises, every mote follows its **exact** trajectory (the
  probability-flow ODE of a diffusion model, solved on the GPU for 48 moments
  and scrubbed) into a stained-glass rose window. Colour arrives with
  identity: static has none. The sky moves from midnight to first light, and a
  closing iris (auto-exposure) keeps the image from blowing out.
- When the window completes, coloured shafts pour from its heart and the
  spark dissolves into it.
- Touching the finished window draws the paths of the grains under the cursor
  back to the static they came from: threads of light, 250 at a time. "Every
  grain was already on its way" becomes something you can see, and it is
  exact, not a metaphor.
- Three captions, with long pauses. No panels.

Built and viewed on 6 December 2026 in the preview pane, desktop and a
390 px phone viewport. **Not measured:** frame rate on a real device (the
pane throttles animation), a projector, or a low-end GPU. The solver ran in
well under three seconds in the pane.

What it proves: the look is reachable in one file of a few hundred lines, and the
pull-on-a-spark plus a real scrub through exact trajectories is a new kind of
interaction for mathematics.

What it does not prove: that this approach teaches a lesson (the piece has one
idea and no assessment), that the rose window will not read as clichéd, or
that other tracks can be made this beautiful. The panes are still grainy;
the shafts tint the whole sky slightly red.

## 5. Hypotheses for the tracks (to test, not decided)

Each track would have a medium and a mood, uniform in emotional direction.
These are directions for hero pieces, not commitments.

| Track | Medium idea | Why it fits |
| --- | --- | --- |
| Diffusion | Dusk to dawn; fog resolving | The site's thesis, already built |
| Probability | A lantern festival on dark water: every lantern a sample | Samples accumulate into a shape (Tangled's lantern scene was CG's best case, per its [directors](https://awn.com/animationworld/nathan-greno-byron-howard-talk-tangled)) |
| Linear algebra | Crystal and prism: light through cut glass, caustics | A lens is a matrix; caustics are where det J = 0 |
| Calculus | Wind and flow: embers carried down a slope | The gradient is the lean of the flow |
| Deep learning | A bioluminescent forest: signals travel as light | Activation passing through layers |
| Classical ML | A raked sand garden; footprints and boundaries | Decision boundaries as drawn lines |
| LLMs | Light calligraphy: words as constellations, written by a pen of light | Long exposure writing, as in Picasso's light drawings |
| Optimisation | A forge: glowing metal cooling into crystal; fireflies on a mountain | Annealing is literally this |

Risk: a medium per track can become wallpaper. The test for each is whether
the medium *is* the maths (annealing as cooling metal) or only a costume
(lanterns as skin for histograms). Costumes get dropped.

## 6. Risks and open questions

- **The rose window may be a cliché.** It answers "divine" directly. A less
  obvious image from the same maths (a mandala made from the site's own
  glyphs, or a figure the reader draws) would be more ours.
- **Sound.** Music is half of *Journey*, Ikeda and Shinkai. An earlier
  decision says no sound. A silent-first piece with an optional, off-by-default
  generative score (the lesson's quantity as the harmony) would keep
  classrooms safe. Needs the user's decision.
- **Teaching.** Awe is not understanding. Every scene must still end on a
  frame where the maths is stated and checkable, in the codex and the one
  caption.
- **Cost and devices.** The piece needs WebGL 2 with float render targets,
  about 25 MB of trajectory atlas at 65k motes (65,536 x 8 bytes x 48 layers), and a bloom chain. A phone
  path is coded (fewer motes, lower resolution) but untested on hardware.
- **Authoring cost.** A hero piece per lesson is far more work than a
  diagram. (In the event, all 46 chapters were built as worlds from written
  specs; see [worlds.md](worlds.md).)

## 7. What happened next

Refocus was judged on a second device and adopted (6 December 2026). The
language travelled: [worlds.md](worlds.md) planned all eight tracks as
worlds, every chapter was built as a sketch on a kit extracted from Refocus,
and all of them passed review ([REVIEW.md](../sketches/divine/REVIEW.md)).
Writing this bar up as a skill is still open (see [project.md](project.md)).

On 8 December 2026 the user judged the ported diffusion lessons beautiful but
weak at teaching, with touch that drew random lines and a smoky picture. The
bar became version 3 (section 3); the findings and the rules that implement
it are in [teaching.md](teaching.md).
