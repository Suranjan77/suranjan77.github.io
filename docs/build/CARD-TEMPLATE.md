# How the lead writes a card

Every card the local agent gets follows this shape. The agent has a 64k context and starts
fresh on every card, so a card must hold everything it needs.

## Limits

- **One deliverable per card:** one module and its test, or one drawn element of a
  scene, or one lesson object.
- **Reading budget:** the card's **Read** list totals at most about 1,200 lines, with
  line ranges for anything long. Never list a whole folder.
- **New files:** a new file is at most about 250 lines. A scene is split into
  `Scene.tsx` (the mount, controls, steps, checks, layout constants) and one
  `draw-<part>.ts` per drawn element, each exporting pure drawing functions. This keeps
  every file a card touches small.
- **Tests:** given in full. Assertions carry the design's exact numbers.
- **Decisions:** none left to the agent beyond code-level ones. Compositions, coordinates,
  words the reader sees, step starts and goals all come from the lesson's design,
  copied into the card.
- **Behaviour checklist** (from the kit review, 11 Dec): every card that makes something
  interactive says, in its Interface, what happens:
  - when the canvas is refitted (window resize): anything placed in screen pixels follows;
  - when keyboard focus leaves mid-gesture: nothing stays held or running;
  - which actions ask for a redraw (`sheet.invalidate()`): every one that changes what is drawn.
- **CHECK:** one line, run through `cmd /c` by the runner, with commands joined by `&&`.
  Use the narrowest test path, then `npx tsc --noEmit -p .`, then `npx eslint <folder>`.
  Add `npm run build` only to the last card of a lesson.
- **COMMIT:** one line, a conventional message.

## Shape

```
# Card <ID>: <what it makes>

Owner: qwen. Depends on: <ids>.

## Goal
Two to four sentences: what the reader of the site gets from this, and what this card makes.

## Read
- `<path>` lines a–b (why).

## Files
- Create: `<path>`
- Modify: `<path>`
- Delete: `<path>`

## Interface
Exact exports, parameters, return values, constants, coordinates and words. Behaviour as
short bullets.

## Tests (copy exactly)
<full test code>

## Steps
1. …

CHECK: <one line>
COMMIT: <one line>
```

The runner reads the `- Create:`, `- Modify:` and `- Delete:` lines to know what to
commit. Use them only in the **Files** section.

## The cards for one lesson, in order

| Card | Makes |
| --- | --- |
| `<X>1` model | `model.ts` and `model.test.ts`: the maths, exact, with the design's numbers |
| `<X>2` checks | `checks.ts` and `checks.test.ts`: `START` per step and `checkMet` |
| `<X>3` lesson text | the lesson object in `src/content/curriculum/lessons/<track>.ts`, and the tests that pin its words |
| `<X>4` scene frame | `Scene.tsx`: layout constants, controls, `onStep` sets `START`, `report`, `captionBox`, `legend`, title and question lettering, and the border. No figures yet |
| `<X>5…` one per drawn element | `draw-<part>.ts` and its call from `Scene.tsx` |
| `<X>n` finish | registration in `src/viz/plate-lessons.ts`, deleting old files, the full check and the build |

After the last card, the lead reviews screenshots of every step before the next lesson starts.
