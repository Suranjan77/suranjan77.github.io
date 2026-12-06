# H1: Home and the atlas

Read [docs/worlds-work.md](../../../docs/worlds-work.md) and the kit's README
first. Depends on K0 and D3 (reuse D3's page structure for Refocus).

## `sketches/divine/home.html`: Refocus as the front door

- **Idea:** the first thing anyone sees is a dusk and a spark. Lift it and
  the window forms; when it has formed, eight of its twelve pearls become the
  doors to the eight worlds.
- **Build:** Refocus on the kit (as `refocus-kit.html`), unchanged up to
  `p = 1`. Then:
  - eight of the twelve pearls, those at 30°, 60°, 120°, 150°, 210°, 240°,
    300° and 330° (the four on the axes stay gold), each take the arrival colour of one world (in
    the order of the plan: diffusion, linear algebra, calculus, optimisation,
    probability, classical ML, deep learning, LLMs) over 2 s after `p`
    reaches 1, as the rays part;
  - hovering or focusing a door shows the world's name in Refocus's caption
    type next to it; clicking it goes to `atlas.html#<track>`;
  - the doors are real links (`<a>` elements positioned over the pearls,
    keyboard reachable in order, visible focus ring in the world's colour).
- **Captions:** Refocus's four, then at the doors: "Eight worlds. Choose a
  door."
- **Acceptance** (`--p=0,1`): Refocus at `0`; at `1` (after 3 s) eight
  coloured pearls.

## `sketches/divine/atlas.html`: The night sky with eight lights

- **Idea:** the atlas is the night sky with eight star clouds, each a world
  in its arrival colour. Choosing one flies the camera into it, and its
  chapters appear as lit points.
- **Build:** 65,536 motes: eight clouds (Gaussian, 6,000 motes each, placed
  on a loose ellipse round the centre), the rest a faint galactic band. Each
  cloud in its world's arrival colour, defocused until hovered. Selecting a
  cloud (click, or arrow keys and Enter) eases the camera (a 2D zoom and pan
  with the kit spring) until the cloud fills the screen; its chapters become
  lit points arranged in the order of the plan, with names; each links to
  `<track>/<slug>.html`; the flagship is brighter. `Escape` or the back
  link flies out. `#<track>` in the URL opens that world directly.
- **Captions:** "Eight worlds, one sky." Inside a world: the world's name and
  its one-line premise from worlds-plan.md section 3.
- **Acceptance** (`--p=0`, and `--p=0 --query=open=linear-algebra`, where
  `?open=<track>` does what `#<track>` does): the eight clouds; one world
  opened with its five chapter points.

## Out of scope

Integration into the Next.js site (that comes after the integration
decision in worlds-plan.md section 2.1), search, progress tracking.
