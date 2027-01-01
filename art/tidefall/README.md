# Tidefall paintings

Each prompt names the paintings used as references. The full-size PNGs live next to the prompts and are ignored by Git. Keep a separate copy of this directory before changing machines. The site only needs the WebPs and WebAssembly in `public/tidefall`. The existing `public/tidefall/valley.webp` is preserved.

From the repository root with the originals present, run the following commands in PowerShell.

```powershell
node art/tidefall/title.mjs
node art/tidefall/lake.mjs
node art/tidefall/lesson.mjs
```

The title uses a 1672 × 941 centre, two extensions and a separate portrait. The shore uses two rows of five 1254 × 1254 ground paintings. Keep 102 pixels of shared edge when extending them. The join follows the lowest total colour difference across each overlap. Inspect `study.png` for changes in depth and the six exported tiles at native size. The lake begins on tile 4. Tile 5 is the lesson background.

The second pass uses `marsh` and `tideland` on the bank, `quietbaths` and `quietforum` at depth and `stillwater` and `sunpath` beyond them. The open-water joins feather across their full overlap. `cape`, `work` and `wake` supply Thopa, the orchard workers and wildlife, and the painted foam. Their frame rectangles are normalised against the originals.

The title ferry keeps its passengers. For walking mode `skiff` replaces that cell with a single bench for Thopa.

The raft uses `landing.png`. For phones the far deck is shortened at a rope binding before encoding. Only the artwork is foreshortened. Blood still supplies the same coordinate system to the pole, lanterns and drag surface. Recheck the painted lantern widths, pole tip and foot if replacing `lanterns.png`. The head, foot and body radius come from the Blood marks. Changing a painted diameter requires updating the corresponding opaque pixel count.

Rebuild the two programs with Blood and LLVM available.

```powershell
Push-Location blood/paint
blood build paint --target wasm32-unknown-unknown --emit cdylib --release --opt z -o ../../public/tidefall/slice/paint.wasm
Pop-Location
node scripts/build-lessons.mjs --test self-attention
npx vitest run src/viz/kit/paint src/features/tidefall src/viz/llms/self-attention src/content/curriculum
```

The title and original lake study share one Blood program. A sprite record contains the atlas index, centre, signed width and height, radians, opacity and shader effect. The lake study puts eleven state values ahead of the records. The lesson uses the existing stage mark format with no solid geometry. The pictures use the same WebGL2 batcher in `src/viz/kit/paint`.

## Travelling across Tidefall

The walking view now uses `src/features/tidefall/vast.ts`. The six lake paintings begin at (27000, 18000) on a 48000 × 30000 canvas. The raft marks Self-attention. The original study and its tests remain available as a reference. Only the Tidefall world loads the new assets.

Rebuild from the repo root. Keep the original PNG paintings alongside the prompts, including the five transparent sheets `vast0` through `vast4` and the new `bedrock`, `plough`, `sand` and `snow` paintings. The numbered WebPs and the country sheets are runtime files.

```powershell
node art/tidefall/materials.mjs
node art/tidefall/countries.mjs
node art/tidefall/trades.mjs
node scripts/vast.mjs
node scripts/rivers.mjs
node scripts/roads.mjs
Push-Location blood/vast
blood build vast --target wasm32-unknown-unknown --emit cdylib --release --opt z -o ../../public/tidefall/vast/life.wasm
Pop-Location
node scripts/vast.mjs --check
node scripts/rivers.mjs --check
node scripts/roads.mjs --check
node --test scripts/vast.test.mjs scripts/rivers.test.mjs scripts/roads.test.mjs
npx vitest run src/features/tidefall src/viz/kit/paint
```

The 60 px survey contains height, baked sunlight, country and cover. The companion gzip stream records downhill drainage directions. The river generator uses contributing area, bed elevation and distance along each channel to lay out springs, bends, pools and mouths. The roads generator preserves junctions and approach points while rounding the routes. Rebuild both curves after changing the survey. Keep all three generators deterministic.

The chart strokes the compressed polylines directly. The world rasterises them once into two distance channels at 12 px resolution. Building approaches join these channels before upload. The CPU and GPU sample the same field. A bridge has a walking surface and a channel underneath. The lake shelf uses distance to shore and the streams use distance into the channel. Each current stroke has a travel time along the curve. No water animation moves a ground pixel.

The material array holds twelve full textures, with a preview atlas during streaming. Ground under trees darkens with the density of actual roots. The 900 px scenery chunks are ephemeral. Blood holds nine nearby 960 px neighbourhoods of living bodies.

### Painting inventory

The elder at Counting Work and the Self-attention raft have individual paintings. The other 59 places share country designs. Star Heights has observatories, towers, monasteries and stone passes. Crystal Sanctuary has temples, villas and ruins. The new country sheets come from `elder`, `settlers` and `husbandry`. The `verge` sheet supplies roots, flowers, stones, reeds, stairs and trade goods. Each prompt sits beside its PNG.

* Great Tree uses two canopy houses, the elder and rope crossings. The upper galleries are part of the painting.
* Windmill Fields has tower mills, barns, fenced strips, grain and carts. The existing four sails turn as one piece about the tower hub.
* Forge Crossing has river mills, wharf cranes, hot iron and foundries. The wheel turns on the bank. The fire and the cargo are separate from movement along the roads.

Workers share their six distance-driven walking frames and carry different tools. The trade work at a bench or in a field would benefit from separate figure studies.
