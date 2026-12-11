# Card Z3: the sketch shelf is gone — `sketches/plates/` deleted, stale references fixed

Owner: qwen. Depends on: Z1 (Z1 rewrites the kit README around the lines this card
touches; the two cards edit different sentences, but Z1 runs first so the README
this card sees is the final one).

## Goal

The five hero sketches under `sketches/plates/` were standalone proofs made before
the lessons became plates; their engraving now lives in `src/viz/plate/` and in the
ported lesson scenes, and nothing imports from the folder — every reference in the
repo is a comment or a document (verified by grep). This card deletes the folder and
repairs the handful of references that go stale on deletion: the kit README's
opening line and one trailing phrase, the two dev servers' comments and log strings,
and the gitignore entry for their screenshot output. No runtime behaviour changes
anywhere.

## Read

- `src/viz/plate/README.md` — lines 1–10 and 105–120 (the opening and the
  container-mode bullet; after Z1, locate everything by content, not line number).
- `tools/serve.mjs` — all 32 lines (comment reword only; `tools/shot.mjs` imports
  `serve` and `ROOT` from it).
- `sketches/serve.mjs` — all 31 lines (one log string).
- `.gitignore` — lines 43–52 (the file tail).

## Files

- Delete: `sketches/plates`
- Modify: `tools/serve.mjs`
- Modify: `sketches/serve.mjs`
- Modify: `src/viz/plate/README.md`
- Modify: `.gitignore`

## Interface

No exports change; no runtime behaviour changes.

- `tools/serve.mjs` still serves the repository root read-only on localhost;
  `serve(port)` and `ROOT` keep their exact signatures. Only three strings change:
  - Line 1 comment: "A tiny static server for the sketches (ES modules do not load
    from file://)." → "A tiny static server for static pages in this repo
    (ES modules do not load from file://)."
  - Line 2 comment: "…then open http://localhost:8123/sketches/plates/" →
    "…then open http://localhost:8123/&lt;page&gt;" — write it as
    `http://localhost:8123/<page>` in the file.
  - Line 31 log: drop the `/sketches/plates/` suffix so it reads
    ``serving ${ROOT} at http://localhost:${s.address().port}/``.
- `sketches/serve.mjs`: only the listen log on line 30 —
  ``Sketches on http://localhost:${port}/plates/`` →
  ``Sketches on http://localhost:${port}/``. The line 1 comment stays: it is still
  true.
- `src/viz/plate/README.md`, two edits, located by content:
  - Line 3: "Everything a plate needs, for agents building pieces in
    `sketches/plates/`." → "Everything a plate needs, for the lesson scenes across
    `src/viz/`."
  - The container-mode bullet: "Without `host` the sheet is fullscreen, as the
    sketches expect." → "Without `host` the sheet is fullscreen."
- `.gitignore`: delete the final two lines — the comment
  `# screenshots from the self-check tools` and `sketches/plates/reports/shots/` —
  and any blank line between `*.log` and them, so the file ends with `*.log`.

## Kept untouched (boundaries)

- `sketches/serve.mjs` the file stays (only its log string changes): the
  "sketches" configuration in `.claude/launch.json` launches it, and pruning the
  user's launch config is not this card's job. `.claude/launch.json` is not edited.
- Historical mentions stay — they are records, not pointers:
  - `docs/superpowers/plans/2026-12-10-lesson-compositions.md` line 262 (this
    card's own instruction),
  - `docs/plates-direction.md` line 11 ("first vendored in `sketches/plates/kit/`,
    since deleted" — past tense),
  - the dated decision-log rows in `docs/project.md` (lines 89, 98–103),
  - `src/components/book/emblems.ts` line 3 and
    `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` line 17
    ("ported from …" — provenance that stays true),
  - `src/viz/diffusion/reverse-sampling/flow.js` line 8 ("the frontispiece sketch,
    which derives it" — a derivation note),
  - unrelated uses of the English word in `src/features/play/sets/*.ts` and
    `scripts/play-figures/`.
- `docs/project.md`'s state table is NOT updated here: it is the lead's living
  record and gets its final pass in Part D, not a mechanical card.

## Tests

No unit or e2e test reads any file this card touches (grep: nothing imports
`tools/serve.mjs` except `tools/shot.mjs`; no test references `sketches`, the
server or the kit README). Verification is the CHECK line: `node --check` parses
both server files (Node treats `.mjs` as a module, so the top-level await is
legal), `tsc` proves no `src/` import pointed at the deleted folder, and the build
proves the exported site needs nothing from it. `eslint` is left out on purpose:
this card changes no `.ts`, `.tsx` or `.css` file, so there is nothing new for it
to lint.

## Steps

1. `git rm -r sketches/plates` — removes the 15 tracked files. Verified: the
   folder on disk holds exactly those 15 files and nothing untracked.
   `sketches/serve.mjs` is outside the path and stays.
2. `tools/serve.mjs`: the three string edits from Interface, exactly.
3. `sketches/serve.mjs`: the one log-string edit.
4. `src/viz/plate/README.md`: the two content-located edits. Everything Z1 wrote
   stays as Z1 wrote it.
5. `.gitignore`: delete the tail lines as described.
6. Grep guard — `sketches/plates` may match only the allowlisted historical files
   above, plus the build cards in `docs/build/` (the record of this work). Nothing
   under `src/` may match except `emblems.ts` and the matrices `Scene.tsx`
   provenance note; nothing in `tools/`, `scripts/`, `.gitignore` or the plate
   README may match at all. Then run the CHECK.

## Behaviour checklist

- [ ] `sketches/plates` is gone from disk and from the index; `sketches/serve.mjs`
      and `.claude/launch.json` otherwise untouched.
- [ ] `tools/shot.mjs` still works: the `serve`/`ROOT` exports are unchanged and
      `node --check` passes on both server files.
- [ ] The plate README's opening and container bullet no longer mention the
      sketches; every section Z1 rewrote is intact.
- [ ] `.gitignore` ends at `*.log`; no ignore rule points into the deleted folder.
- [ ] The grep guard allowlist is exact — no other file mentions `sketches/plates`.
- [ ] `npx tsc --noEmit -p .` and `npm run build` pass.

CHECK: node --check tools/serve.mjs && node --check sketches/serve.mjs && npx tsc --noEmit -p . && npm run build
COMMIT: Z3: the sketch shelf is gone (old proofs)