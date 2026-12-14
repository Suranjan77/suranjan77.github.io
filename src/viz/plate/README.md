# Plotter-Sketch Kit (`src/viz/plate/`)

A rendering and interaction toolkit for standalone visualizations. Use the parts that make the mathematics visible. The framed world and its safe bounds apply to existing framed scenes. New designs may use responsive layouts. The kit does not prescribe a course sequence, mandatory layers or a universal composition.

See the [design specification](../../../docs/PLATE-SPEC.md) for typography, access and geometry, and the [development plan](../../../docs/PLAN.md) for review criteria.

## Modules

| Path | Role |
| --- | --- |
| `PlateStage.tsx` | React stage host (`mount(host)`): owns canvas layers, `host.controls`, `host.onStep`, `host.report`, `host.legend`, footer caption, and unmount cleanup. |
| `sheet.js` | `createSheet`: `1920 × 1080` world-to-viewport fit, warm cream `#f3eadb` sketchbook paper texture, static `cutTime = 1e4`, resize observer, chalky `PIGMENT` palette. |
| `controls/` | Accessible canvas controls + keyboard/ARIA overlay proxies with `sketchHandle` affordances: `createPathHandle`, `createPoint`, `createChoice`, `createDial`, `createHold`. |
| `engine/sketch.js` | Hybrid Pen-Plotter + Tablet-Sketch primitives: `SKETCH`, `titleHighlight`, `offsetBlock`, `constructGrid`, `constructLine`, `constructCircle`, `constructCross`, `coralLine`, `coralArrow`, `coralCallout`, `sketchHandle`. |
| `engine/burin.js` | Plotted line & hatching engine: `B.Ink`, `outline`, `stroke`, `hatch`, `engraveTone`, `contourHatch`, `stipple`. |
| `engine/wash.js` | Cached off-register ragged chalky colour blocks (`Wash`, shifted `+5.5, +4.5`, multiplied strictly under graphite, static draw). |
| `engine/plate.js` | Sheet ground, `borderInk`, static `engraveText` / `writeScript` (with `EB Garamond` glyph routing for `− + =` / Greek / subscripts), `measure`, `fitLines`, `wrapLines`. |
| `burin3d.js` | Three.js plotted 3D renderer (`#382e27` object-space contour/hatch fields, silhouettes, hatched cast shadows, `project(v3, view)`). |
| `fonts.css` | Canvas-only faces (`Bodoni Moda`, `Pinyon Script`, `EB Garamond`). |
| `pull.js` | Legacy v1 6-station ruler — **deprecated**; never read `host.pull`. |
