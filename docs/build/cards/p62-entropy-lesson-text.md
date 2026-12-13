# Card P62: the entropy lesson text — sacks, not bars

Owner: qwen. Depends on: P60.

## Goal

Rewrite the entropy entry's reader-facing copy so it describes the plate the other cards
build: five crop sacks on the granary floor (truth) and a belief row on the mezzanine,
slates in bits, a transfer wheel. Today's copy still says "bars", "words" and one-hot on
"mat" — none of which exist on the new plate. Titles, maths, assumptions, references,
tags and `inAI` stay: they already match the design. One file, no code.

## Read

- `src/content/curriculum/lessons/probability.ts` lines 261–313 — the live entry. The
  fields that change: `interaction` (line 268) and each step's `prompt`/`observe`
  (lines 282–303). Everything else stays exactly as it is.
- `docs/lessons/probability.md` lines 290–369 — the design's subject, four steps and
  Honesty block: the copy's source of truth for grain, slates, walls and the wheel.
- `src/content/curriculum/curriculum.test.ts` — verified: no test pins this entry's
  prose (only a generic `maths.length ≥ 1` assertion at line 66). The rewrite cannot
  break it; step 2 still runs it anyway.

## Files

- Modify: `src/content/curriculum/lessons/probability.ts` (the entropy entry only —
  every other entry in the file is untouched)

## Replacements (copy exactly)

### `interaction` (line 268)

Old: `"Drag the bars of p and q and watch H(p), H(p, q) and the KL gap in bits."`

New: `"Drag the grain sacks — truth on the floor, belief on the mezzanine — and watch the chalk slats price a wrong guess in bits."`

### Step 1 (lines 283–287) — title stays *Surprise is measured in bits*

Old prompt: `"Drag the model's bars and read −log₂ q under each word."`
New prompt: `"Drag the belief sacks on the mezzanine and read what a wrong guess costs under each one."`

Old observe: `"An outcome the model gave probability ½ costs one bit of surprise, ¼ costs two, 1/1024 costs ten. Confident wrong guesses are expensive."`
New observe: `"A sack you priced at ½ costs one bit of surprise, at ¼ two bits, at 1/1024 ten. Confident wrong guesses are expensive."`

### Step 2 (lines 288–292) — title stays *Entropy is the unavoidable part*

Old prompt: `"Drag the truth p towards uniform, then towards one word."`
New prompt: `"Drag the truth sacks toward level grain, then toward one crop brim-full."`

Old observe: `"H(p) is the average surprise of the best possible model. Uniform over five words gives log₂ 5 ≈ 2.32 bits; a certain outcome gives zero."`
New observe: `"The unavoidable slat reads log₂ 5 ≈ 2.32 bits for level grain across five crops, and zero for one certain crop — the floor keeps even that reading finite."`

### Step 3 (lines 293–297) — title stays *KL is the price of being wrong*

Old prompt: `"Press Copy p into q, then nudge q away."`
New prompt: `"Turn the transfer wheel to pour the truth into the belief, then nudge one sack away."`

Old observe: `"Cross-entropy is entropy plus the KL gap, and the gap is zero only when q = p. Swap roles and KL changes: it is not a distance."`
New observe: `"The gap slat shuts to zero only when the two rows match — then it reopens on a nudge. Nudge the truth while the belief follows nothing and the gap changes anyway: it is not a distance."`

### Step 4 (lines 298–302) — title stays *This is the training loss*

Old prompt: `"Set p to one-hot on “mat”."`
New prompt: `"Fill the wheat sack to the brim so the truth is one crop."`

Old observe: `"When the truth is a single observed word, cross-entropy is just −log₂ q(mat): the loss a language model minimises for every token. Perplexity is 2 to that power."`
New observe: `"With the truth certain, cross-entropy is just the slate under that crop's sack — the loss a language model minimises for every token. Perplexity is 2 to that power."`

## Behaviour checklist

- No behaviour: copy only. No scene, model or test file changes; no imports change.
- Verify after the edit that the entropy entry (lines 261–313) contains none of
  `bars`, `words`, `word`, `one-hot`, `mat` — a grep scoped to the entry:
  `npx vitest run src/content/curriculum` stays green, and the four step titles are
  unchanged (`git diff` shows only the fields above moved).

## Steps

1. Apply the six replacements above to `src/content/curriculum/lessons/probability.ts`,
   touching nothing else in the file — no reflow of untouched lines, no formatting pass.
2. Run `npx vitest run src/content/curriculum` — green (the generic structural test).
3. Run the check below, then write the report.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src/content/curriculum/lessons/probability.ts
COMMIT: docs(entropy): lesson copy speaks of grain sacks, slates and the wheel
