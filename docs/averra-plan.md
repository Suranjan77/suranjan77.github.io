# Plan: bring the game world into Averra

**Status: plan only, 1 January 2027. Nothing here has been started.** Begin when the owner asks. Until then the
painted world stays as it is.

**What the owner said.** The world is called Averra. It does not have golden, swirly, luxurious-looking visuals. Use the
owner's own Averra paintings as the reference.

This repository is public and Averra is not released. Keep its story, place names and paintings out of these files. Describe
what a place looks like and what people do there. Read the names and the reference paintings on the owner's computer.

## What is wrong today

Three Averra paintings, and three of ours:

| | Averra | Ours |
| --- | --- | --- |
| Light | One real source: morning sun through a tree, a window, a lamp | Everything glows. Every edge has a golden rim |
| Material | Worn timber, limestone, clay tile, limewash, copper gone green | Carved, gilded and jewelled wood, even on a parcel crate |
| Shape | Straight and useful. A curve is there for a reason | Scrolls, volutes, carved prows, curled hooks |
| Line | Colour and light make the form. Fine dark edges only where the eye should rest | A heavy dark outline round every leaf and stone |
| Colour | Each house has its own plain colour. Large quiet areas | Orange, magenta and royal blue at full strength everywhere |
| Rest for the eye | Open water, a bare floor, a plain wall | Detail from edge to edge |
| People | Someone is at work, and you can tell what the work is | Figures in costume beside decoration |

Measured on the paintings, scaled to 400 × 225 pixels:

| | Averra, 13 town and room paintings | Our 8 lesson paintings | Our town, 6 pieces |
| --- | --- | --- | --- |
| Very strong colour (saturation over 0.75, brightness over 150) | 0 to 5% of the picture | 5 to 30% | 9 to 27% |
| Average saturation | 0.22 to 0.74 | 0.57 to 0.91 | 0.50 to 0.68 |
| Bright gold (hue 25 to 52, saturation over 0.55, brightness over 130) | 1 to 11% | 5 to 14% | 9 to 24% |

Gold alone is not the whole difference. The strength of all the colours is. Ornament and glow do not show up in these
numbers at all, so they have to be judged by eye.

**Where it came from.** Our own painting instructions. They ask for "saturated golden highlights", "glowing jewel
colours", "golden rim light" and once "traditional luxury". Each new painting was then given an older one as its model, so
every batch grew richer than the last. New pictures must be painted from Averra references only, never from ours.

## How Averra is painted

1. **Natural light from one place.** Say where the sun, window or lamp is. Shade is cool and clear, never black or purple.
   Warm light lies on the ground in broken patches and is brightest on one thing.
2. **Useful things, kept in repair.** Every object has a job, an owner and a way to be mended. Show a newer board, a
   polished handle, a rain streak under a sill. If taking a part away changes nothing, take it away.
3. **Plain materials.** Cream limestone, warm brick, dark timber, limewash in ochre, coral, blue and green, clay or green
   tile, linen, wool, rope, dull copper. Metal shines in one narrow line.
4. **Full colour, quietly.** Not grey, not washed out and not sepia. The colour belongs to the house, the fruit, the
   cloth. One strong accent in a picture, on the thing that matters for the lesson.
5. **Depth.** Near things are sharp, far windows melt into groups, hills turn pale in the air.
6. **Work first.** Begin with a person, what they need and how they get it. Then paint the place that grew around it.
7. **Every place its own.** The bridge painting teaches how to paint, not what to paint. Its tree, hillside, rail and
   arches may not appear again somewhere else.

**Never:** gilding, scrollwork, carved dragon heads, tassels, jewels, crests, stained-glass glow, neon crystals, decorative
gears, magic particles, golden rims, magenta vines on every wall, heavy outlines round everything, painted frames and cartouches.

**Not from one of our countries.** Several planned scenes come from Japan, Rome, Egypt or a Christian church. Averra has its own
peoples. The list below gives each of those lessons a new home.

**What the machines may be.** Water, wind, wood, animals, rope and hands do the work. Printing presses, good lenses, clocks,
watermills, sailing ships and careful ceramics exist. The rare working glass appears only where it has a job.

## What stays

- The engine, the walking, the water, ropes, cloth, flocks and weather, all simulated in Blood.
- The lesson ideas, numbers, controls, rounds, tips and tests.
- Every building is the door to a lesson. No course order, no locks.
- Paintings are never warped. Only bodies, water, light and cloth move.
- Notebook mode, embeds and addresses.

What changes is the painted background, the painted pieces, the signs and boards, the people, and the words on the switch. An old and
a new painting of a lesson share the same layout where that layout already works. Then the code hardly changes.

## The six lands

The game has five areas today. Before painting, look at what stands in each one and adjust this table.

| Land | Look | Today's area |
| --- | --- | --- |
| River towns | Limestone and brick, orchards, canals with measured water, printers, cooling pipes, house gardens | Windmill Fields |
| Forest | Houses on stone piers, slate roofs, woven walls, raised paths, one town round a living hollow tree | Great Tree |
| Mountain valleys | Stone with timber joints against earthquakes, foundries, wide ramps for very large people, snow passes | Star Heights |
| Islands | Harbours in old volcanoes, floating streets, lighthouses, cotton sails, tide gauges | Crystal Sanctuary |
| Salt desert | Thick white walls, shaded courts, wind towers, cisterns, dark blue and copper indoors | Forge Crossing |
| Uplands | Open grass, felt tents, herds of tall running birds, storms you can see coming | The open country between them |

The Great Tree keeps its place as the first town. It becomes a real town round an old living tree: green and brown with some turning
leaves, not a wall of orange. The gilded arch, banners and balustrades go. Reading rooms, drying racks, a repaired stair
and a water channel come in.

## The lessons

The eight finished ones are repainted. For the others this replaces the place in [the earlier list](../art/tidefall/lessons.md)
wherever the two differ. What moves, and what it measures, stays as written there.

### Finished, to be repainted

| Lesson | Land | What changes |
| --- | --- | --- |
| linked-lists | River towns | Working book barges under plain canvas, moored by a lit landing. Dusk blue water, one lamp |
| search-trees | River towns | Timber stair in a brick watch tower at first light. Small cast bells, enamel time plates. No Gothic arches |
| hash-tables | River towns | Sorting yard of a post house. A flat timber turntable pushed by hand, plain pigeonholes, chalk numbers. No carousel roof |
| graphs | Islands | Harbour town with worn stone lanes. Roofs of different ages, washing, one rope lift with a water weight |
| sorting | River towns | Three flat cargo boats at a wet quay in silver morning light. Plain crates told apart by size and a painted band |
| simulated-annealing | Mountain valleys | Patched linen balloon at a weather post above cloud. Cool dawn. Plain iron burner |
| k-nearest-neighbours | Islands | Morning fruit market of small work boats in clear green water. Sails of plain dyed cotton |
| embeddings | Salt desert | Roof observatory on a wind tower. Small blown-glass figures on threads, one reading lamp, real night sky |

### Still to be painted

| Lesson | Land | Place |
| --- | --- | --- |
| arrays | Forest | Squirrel's larder in a hollow trunk, autumn morning |
| counting-work | River towns | Printer's proof room. Two clerks compare slips at a long table |
| workers | River towns | Grain harvest before a storm, four carts |
| pixels | Salt desert | White tile quarry with a counterweight lift |
| pixel-threads | Islands | Two rescue boats training, one drum each |
| shared-memory | River towns | Mill with two doors and one tally board |
| messages | Islands | Two lighthouses and a basket line in a gale |
| distributions-and-sampling | River towns | Fish at a weir with a public height gauge |
| bayes-rule | Mountain valleys | Creek where two people sort ore in pans |
| lln-and-clt | Uplands | Hailstones collected in rows of bowls after a storm |
| entropy-cross-entropy-kl | Uplands | Signal post with flag ropes, showers passing |
| maximum-likelihood | Mountain valleys | Rope bridge being tuned over a foggy gorge |
| vectors-and-dot-product | Salt desert | Public shade clock in a white court |
| norms-and-projections | Mountain valleys | Frozen lake with a fishing hut, blue hour |
| matrices-as-transformations | Islands | Sailmaker's loft in sea light |
| eigenvectors | Mountain valleys | Plain iron gate mechanism of a refuge hall, door open to snow |
| svd-low-rank | Islands | Cotton dye works, one roller for each layer |
| derivatives | Mountain valleys | Ore railway on a canyon rim, late sun |
| gradients | River towns | Irrigated orchard terraces, water running at the walker's feet |
| chain-rule-computational-graphs | River towns | Workshop watermill, two races and one hammer |
| jacobians | Islands | Tidal sand printed with a wooden stamp |
| taylor-and-curvature | Mountain valleys | Carpenters laying two sledge planks on a snow ridge |
| gradient-descent-optimisers | Mountain valleys | Three work sledges on a pass after snowfall |
| landscapes-and-local-search | Uplands | Lantern walker and dog in moor fog |
| genetic-algorithm | Uplands | Two patched weather kites cut and sewn into one |
| particle-swarm | Islands | Sea birds over a shoal, silver light |
| regression | River towns | Sluice on an old working water channel |
| bias-variance-overfitting | River towns | Surveyors' cords across one valley |
| support-vector-machines | River towns | Road kept clear between two market crowds |
| decision-trees | River towns | Flooded terraces with hand gates, rain |
| random-forests | Forest | Ring of old trees, owls and two plain bowls |
| k-means | Uplands | Shepherds and dyed flocks in the last light |
| universal-approximation | River towns | Vine trained along a limewashed wall |
| backpropagation | Mountain valleys | Bell foundry bench, one bell on three levers |
| convolutions | Islands | Lens grinder checks a tiled wall with a hand lens |
| rnn-lstm | River towns | Canal houses with linked cold cellars, cut open, snow |
| residuals-and-normalisation | River towns | Fish stairs beside a lock |
| autoencoders-vae | Islands | Glass workshop at night with the door open |
| gans | River towns | Market scale and a maker of false ferry tickets |
| tokenisation-bpe | Islands | Bead stringer's porch in warm rain |
| self-attention | River towns | Flood hall at dusk, lamps on a punt |
| multi-head-positional | Salt desert | Two reading lamps in a cool record hall |
| transformer-block | River towns | Glasshouse with one watering line |
| next-token-training | Mountain valleys | Inn front on a snowy evening, one shutter at a time |
| sampling-and-decoding | Salt desert | Market lane under shade cloths at noon |
| rlhf | Uplands | Young hawk on a long line |
| forward-noising | Salt desert | Sand pattern on a courtyard floor, wind rising |
| score-and-denoising | Uplands | Two camps in winter grass, deep night |
| reverse-sampling | Forest | Bark boats under a split fall |
| guidance | Islands | Fishing kite with a second line, clean wind |
| training-objective | Salt desert | Cistern keeper listening for a splash |
| deadlines | River towns | Canal lock, three barges and one key |
| rollouts | River towns | Lamplighters trying a new oil on one street |

## People, animals and the dragon

- People wear linen, wool and cotton with pockets, patches and waxed boots. Draw their work first, then the clothes.
  Adults share one scale. Feet stand in their own shadows.
- The walker is an ordinary traveller with a pack and one warm colour on the coat, easy to find in a crowd.
- The herd birds, a giant ray, gryphons and very large people may appear where they would live. Give each food, shelter and
  a way out.
- **The dragon is an animal with weight.** Two legs and two wings, no extra front legs. On the ground it leans on its wing
  wrists. It runs or drops from a ledge to take off, circles on rising air and lands into the wind. Oil-dark, scarred and dull copper
  in colour, not gold and never a jewel. Compare every existing pose with this and redraw those that differ.
- It still comes from anywhere when called. In Averra a saddle would insult it, so it lowers a shoulder and the
  traveller climbs up to a folded blanket.

## Words and controls

- Switch, title and map say **Averra** in place of Tidefall. Old addresses and saved choices keep working. File names may stay.
- Panels stay dark and quiet: soot `#14181A`, bone `#E9DEC6`, one red `#C8402B`. No gold borders.
- Names and counts sit on things people there would use: a chalk board, an enamel plate, a paper label, a stamped crate.
- The portal stays short. It should feel like stepping from a page into daylight, without gold sparks.

## Order of work

Each step ends with pictures in front of the owner. Steps 3 to 6 do not begin before step 2 is approved.

1. **Write the new painting brief.** One page built from the rules above, with four Averra paintings as the only models:
   town in sun, harbour in grey morning light, a warm room, open grass seen from above. Take the old words out of every template.
2. **Two samples, then stop.**
   - *Sorting.* It is the most gilded lesson, and Averra has a harbour painting to hold beside it.
   - *One corner of the Great Tree town,* walkable, with the walker, three villagers and one door.

   Show each beside an Averra painting and beside today's version, as a picture and as a short film. The owner says yes or
   says what is wrong.
3. **Repaint the other seven finished lessons,** keeping their layout and motion.
4. **Repaint the Great Tree town,** the walker, the villagers and the dragon. Change the name on the switch in this step, so
   the name and the look arrive together.
5. **Paint the rest of the world as whole places,** one land at a time: river towns, islands, mountain valleys, salt
   desert, uplands. This also replaces the cut-out pieces that stand on grass today.
6. **The remaining lessons in groups of five.** Start with the five that already have a design: gradient descent, local search,
   matrices, k-means and tokenisation. Their early drawings were made in the old look and are not to be used.
7. **Clear up.** Remove old paintings nothing uses. Bring arrays, shared memory and counting work back under the size limit. Full checks.

## When a picture is ready

- Cover the words and controls and lay it beside the Averra models. Does it belong in the same world?
- Can you say who works here, where the light comes from, and where the water or the heat goes?
- Is there one quiet area as large as the moving part of the lesson?
- Point at anything golden. Is it a lamp, straw, late sun or ripe fruit? If not, change it.
- Point at any curl or carving. What is it for?
- Measured as above: very strong colour at most 5%. Average saturation normally 0.3 to 0.6, night scenes may be higher. Bright
  gold at most 8%, or 11% in a lamplit room. A picture outside these numbers needs a second look and a reason. One inside them can
  still be wrong.
- Next to the other lessons of its land it shares materials but not its view, hour or main object.
- The lesson is still understood at laptop size, words are readable, and nothing breaks on a phone.
- The movement map shows water, cloth, animals and people moving, and houses standing still.
- Tests, size limits, reduced motion, Notebook mode and embeds pass as before.

## For the owner to decide

Each has a suggested answer, which applies if nothing else is said before step 1.

1. **Spelling.** The owner's documents say "Averra". Suggested: use that.
2. **Two looks exist in the references.** The town and room paintings have natural light and few outlines. The earlier open-country studies
   have strong ink lines and yellow grass. Suggested: follow the town paintings, and the daylight study of the running birds for
   open country.
3. **How much of Averra may be public.** Suggested: the name and the look only. No story, characters or place names until the
   owner releases them.
4. **The Great Tree.** Suggested: keep it, as the forest town.
5. **Riding the dragon.** Suggested: keep it, without a saddle.
