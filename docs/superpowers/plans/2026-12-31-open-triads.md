# Open Triads Implementation Plan

> **For agentic workers:** implement task by task, test first. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show open triads and their two inversions in "Tríadas", and practise them in "Marcar tríadas".

**Architecture:** `src/core/practice.ts` already enumerates closed shapes. The enumeration is generalised to any three strings, tone order and span, and open triads become a second caller. A prompt carries its layout and strings, so the panel, the voicing and the check read them from it.

**Spec:** `docs/superpowers/specs/2026-12-30-open-triads-design.md` (approved by the owner on 2026-12-31)

## Global Constraints

- UI copy in neutral Spanish with tú, exactly as in spec section 7; code, comments, test titles and commits in English.
- A failing test first, then code. Conventional commits, no AI attribution.
- `src/core` has no React, DOM or module state. String index 0 is the lowest string; displayed number = 6 - index.
- Closed triads do not change: the frozen-voicing test and every count in `practice.test.ts` pass unedited. Only literals of `PracticeSettings` and `PracticePrompt` gain the new fields.
- "Reconocer tríadas" and "Conducción de voces" keep their behaviour and their source files.
- No new dependency.

## Review Focus

1. **Closed prompts drift**: with only `closed` enabled the random source must be read in the same order and number of calls. Task 2.
2. **Wrong layout accepted**: a closed shape, or an open one on another set, must not pass an open prompt. Task 2.
3. **Dead end**: settings with no possible prompt must neither throw in the panel nor loop. Task 2 and Task 4.
4. **Answer given away**: no labels or root colour before checking; the new prompt line names strings, never notes. Task 4.
5. **Misleading advice**: the explorer must not suggest 24 frets for a shape that does not exist there. Task 3.

---

### Task 1: Open shapes in the core

**Files:** modify `src/core/practice.ts` and `src/core/practice.test.ts`.

**Produces:**
- `type TriadLayout = 'closed' | 'open'`, `const TRIAD_LAYOUTS: readonly TriadLayout[]`
- `type StringTriple = readonly [number, number, number]`
- `const OPEN_TRIAD_STRING_SETS: readonly StringTriple[]`: `[0,1,3]`, `[0,2,3]`, `[0,2,4]`, `[1,2,4]`, `[1,3,4]`, `[1,3,5]`, `[2,3,5]`, `[2,4,5]` (6-5-3, 6-4-3, 6-4-2, 5-4-2, 5-3-2, 5-3-1, 4-3-1, 4-2-1)
- `const MAX_OPEN_TRIAD_SPAN = 5`
- `function openTriadShapes(rootPitchClass, quality, strings: StringTriple, fretCount: 12 | 24): readonly TriadShape[]`

`triadCombinations` takes the three strings and the maximum span instead of the lowest string. A second tone order serves the open layout: root `[0,2,1]`, first `[1,0,2]`, second `[2,1,0]`. `triadShapes` and `chordTriadShapes` keep their signatures.

- [x] **Step 1: failing tests:**
  - C major on 5-4-2 gives C-G-E, E-C-G and G-E-C from the lowest string up, spelled like Práctica;
  - C major root position on 5-3-2 is frets 3, 0, 5 (the case that needs the span of 5);
  - for every root, type and set on 24 frets, each shape has the exact intervals of the closed triad with its middle note an octave higher, and a span of at most 5;
  - the only combination of type, inversion and set with no shape on 24 frets is `majb5`, root, 5-3-2;
  - a string triple outside the list gives an empty array.
- [x] **Step 2:** run `npx vitest run src/core/practice.test.ts`, expect FAIL. **Step 3:** implement. **Step 4:** run, expect PASS, with the closed tests unedited.
- [x] **Step 5: commit** `feat: add open triad shapes to the core`.

### Task 2: Open prompts and their check

**Files:** modify `src/core/practice.ts`, `src/core/practice.test.ts`, and any test with a `PracticeSettings` literal.

**Produces:**
- `PracticePrompt` gains `layout: TriadLayout` and `strings: StringTriple`
- `PracticeSettings` gains `layouts: readonly TriadLayout[]` and `openStringSets: readonly StringTriple[]`; `DEFAULT_SETTINGS` has `['closed']` and all eight sets
- `function buildOpenPrompt(strings: StringTriple, rootFret: number, quality, inversion): PracticePrompt`
- `function hasPlayablePrompt(settings: PracticeSettings): boolean`

Rules:
- `buildPrompt` stays the closed builder and fills `strings` from the root's string and the inversion. The triple can fall off the neck for a prompt that is not playable; `triadVoicing` still returns `undefined` there.
- `generatePrompt` draws a layout only when both are enabled. The closed path is today's code. The open path draws set, type, inversion and root fret (0-11), redraws up to `MAX_REDRAWS`, then scans every enabled combination.
- If the drawn layout has no possible prompt, the other enabled layout is used. If none has one, it throws, as empty settings do.
- `samePrompt` also compares `layout` and `strings`. `checkAnswer` and `triadVoicing` use the prompt's layout.

- [x] **Step 1: failing tests:**
  - a recorded sequence of closed prompts, and the number of random calls, match the values captured before the change;
  - 1125 open prompts are playable, and `checkAnswer` accepts the voicing of each one on 12 and 24 frets, plus its octave copy on 24;
  - it rejects the closed shape of the same chord, the same chord on another open set, and another inversion;
  - with constant random sources (0, 0.5, 0.999), every single choice of type, inversion and open set yields a prompt that differs from the previous one, except `majb5`, root, 5-3-2;
  - for that exception alone `hasPlayablePrompt` is false and `generatePrompt` throws; with `closed` also on, a closed prompt comes out;
  - with both layouts on, both appear; empty `layouts` or `openStringSets` (with `open` on) throws.
- [x] **Steps 2-4:** FAIL, implement, PASS.
- [x] **Step 5: commit** `feat: generate and check open triad prompts`.

### Task 3: "Tríadas" shows open shapes

**Files:** modify `src/ui/TriadExplorer.tsx`, `src/ui/practiceText.ts` and their tests.

**Produces (`practiceText.ts`):**
- `const LAYOUT_NAMES: Readonly<Record<TriadLayout, string>>` (`cerrada`, `abierta`)
- `function openStringSetLabel(strings: StringTriple): string` (`Cuerdas 5-4-2`)
- `emptyShapeText(inversion, layout = 'closed', existsHigher = true)`: the reach follows the layout, and `existsHigher = false` gives the text without the 24-fret advice

- [x] **Step 1: failing tests:** the "Disposición" selector starts at `Cerrada`; `Abierta` lists the eight sets, selects 6-5-3 and draws three outlines and three tags; changing back restores the four closed sets and selects 6-5-4; label modes work; `Mayor con 5.ª bemol` on 5-3-2 shows the "en este grupo de cuerdas" line on both 12 and 24 frets; a shape missing only on 12 frets still suggests 24 and says 6 trastes; the closed tests pass unedited.
- [x] **Steps 2-4:** FAIL, implement, PASS.
- [x] **Step 5: commit** `feat: show open triads in the triad explorer`.

### Task 4: "Marcar tríadas" practises open shapes

**Files:** modify `src/ui/PracticePanel.tsx`, `src/ui/practiceText.ts`, their tests, and `src/app/spanish.test.tsx` (a render with open triads on).

**Produces (`practiceText.ts`):**
- `function layoutLine(prompt: PracticePrompt, bothLayouts: boolean): string | null`
- `const NO_PROMPT_TEXT`, from spec section 7

The panel gains the "Disposición" group and the "Grupo de cuerdas (abiertas)" group. The layout line goes under the prompt body. Whether both layouts were on is stored with the prompt, so changing a checkbox does not rewrite the current one.

- [x] **Step 1: failing tests:** only `Cerradas` is on at first, with no open group and no extra line; the last layout cannot be switched off; hiding and showing a group keeps its choices; after `Abiertas` alone and "Siguiente", the prompt names its strings and the right notes give `Correcto.`; the closed shape gives `Incorrecto.`; with both on, a closed prompt says `Tríada cerrada en cuerdas seguidas`; the reveal rings three notes on the prompt's strings and the legend names them; marked dots have no label or root class; with impossible settings "Siguiente" and its shortcut do nothing, the button is disabled and `NO_PROMPT_TEXT` shows, and one more checkbox brings it back.
- [x] **Steps 2-4:** FAIL, implement, PASS.
- [x] **Step 5: commit** `feat: practise open triads in the triad marking tab`.

### Task 5: Verification and docs

- [x] `npm test`, `npm run typecheck`, `npm run build`.
- [x] Real browser at 1280x800 and 900x600: every open set in "Tríadas" on 12 and 24 frets (tags not overlapping or cut off, outlines readable), and an open prompt answered with the mouse and with the keyboard.
- [x] Update `README.md`, `CHANGELOG.md`, `docs/MAINTENANCE.md` (the string-set recipe says the four sets are complete) and `STATUS.md`.
- [x] A fresh agent reviews the whole diff; fix what it finds.
- [x] Commit, push the branch and open a pull request. Merging needs the owner's approval.

## Owner checklist

1. Compare the open shapes in "Tríadas" with the ones from your class, above all on the string sets you are studying.
2. Play a few shapes that reach 6 frets, such as C major on 5-3-2 (frets 3, 0 and 5), and say whether they are useful or too wide.
3. Practise with `Abiertas` on and say whether the prompt is clear.

## Progress log

- 2026-12-31, Task 1, `feat: add open triad shapes to the core`. Tests live in a new file, `src/core/openTriads.test.ts`.
- 2026-12-31, Task 2, `feat: generate and check open triad prompts`. When the redraws run out, the open path picks at random among all possible prompts instead of scanning from the drawn one, so no prompt is favoured.
- 2026-12-31, Task 3, `feat: show open triads in the triad explorer`.
- 2026-12-31, Task 4, `feat: practise open triads in the triad marking tab`.
- 2026-12-31, Task 5: 54 test files, 1278 tests, type check and build clean. In Chromium at 1280x800 and 900x600, all 480 combinations of root, type and open set on 12 and 24 frets had no overlapping or cut tags, and an open prompt was answered by mouse and by keyboard. A fresh agent reviewed the diff and found no defects; it compared 7980 closed prompts with `main` and they were identical.
- Deferred minor: the "no hay ninguna tríada posible" line is inserted together with its `aria-live`, which some screen readers may not announce.
