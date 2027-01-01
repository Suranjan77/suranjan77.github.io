# Lowest point

Start in the repository root with `node sketches/serve.mjs` and open <http://localhost:3100/lowest-point/>. For the model and projection tests run `node --test sketches/lowest-point/rule.test.mjs sketches/lowest-point/survey.test.mjs`.

The local Three.js copies are ignored. To restore them after a clean checkout with the site's dependencies installed, run these PowerShell commands in the repository root.

```powershell
New-Item -ItemType Directory -Force sketches/lowest-point/vendor
Copy-Item node_modules/three/build/three.module.min.js,node_modules/three/build/three.core.min.js,node_modules/three/LICENSE sketches/lowest-point/vendor
```

The page uses the site's Source Serif 4 Latin variable font. See [the font licence](OFL.txt). The [paint prompts](../../art/hill/prompts.md) describe the generated assets. Each fallback sheet contains four renders of the same block in reading order from A to D. The lighting and shadows are baked separately for every start. A painted bank covers A in fog.

The small model implements the four-cell example with reach one. The candidate set is independent of the fog. The section in `survey.mjs` puts 54 world units between consecutive costs. Depth travels along negative z. An oblique projection holds the front edge level while the reader turns the block. This keeps all four labels on a common scale. Only the lettered stops are search states.

The lantern camera and sun camera produce depth maps for `ink.mjs`. The sun map is static. The point of view and the light can move independently. The background is three separate painted layers. The distant mountains are scenery and have no costs.
