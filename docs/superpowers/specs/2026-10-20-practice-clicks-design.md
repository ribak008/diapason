# Practice: String Sets and Click Answers, Design Spec

Date: 2026-10-20. Base branch: `feat/chord-builder`. Work branch: `feat/practice-clicks`.
Amends `2026-10-19-practice-design.md` and `2026-10-19-practice-triad-marking-design.md`. Reuses `triadShapes` from `2026-10-20-triad-explorer-design.md`.
Status: Approved by the owner on 2026-10-20. Implemented on `feat/practice-clicks` by `docs/superpowers/plans/2026-10-20-practice-clicks.md`; section 9 records what planning found. Sections 1 to 8 were not changed.

## 1. Purpose

Two changes to the Práctica tab, both requested by the owner:

1. **Choose the string set to practise.** Instead of drawing prompts from every string, the owner can limit them to the string sets of the course (6-5-4, 5-4-3, 4-3-2, 3-2-1), for example only 3-2-1.
2. **Answer by clicking on the fretboard.** The owner clicks the three notes of the triad on the fretboard and presses "Comprobar"; the app checks the answer. This replaces the self-graded "Acerté / Fallé" buttons.

## 2. Decisions (agreed with the owner)

- **Práctica stays triads-only.** Sevenths and extensions will not be added to Práctica (owner decision, 2026-10-20). The earlier backlog item for it is dropped.
- **String sets:** a new group of checkboxes "Grupo de cuerdas" with the four sets, several can be enabled, the group is never empty, the default is all four, and a change applies to the next prompt (same rules as the existing "Tipos de acorde" and "Inversiones" groups).
- **Answer by clicks:**
  - The owner marks up to three notes by clicking the fretboard; clicking a marked note unmarks it; a fourth click is ignored. Marked notes are drawn as plain dots **without a label** (a label would be a hint).
  - "Comprobar" is enabled only with exactly three marked notes. The owner can correct clicks before pressing it.
  - Notes (pitch classes) and their order are strict: an answer is correct when it equals one of the valid triad shapes of the prompt's inversion whose root is on the prompt's string. The **zone of the neck is flexible**: any valid shape within the visible frets counts (for example the same triad one octave higher when the board shows 24 frets). Shape rules are those of `triadShapes` (three adjacent strings, tones lowest string up `R-3-5` / `3-5-R` / `5-R-3` by inversion, pitch strictly rising, span at most `MAX_TRIAD_SPAN`).
- **Scoring:** the first "Comprobar" of each prompt counts, as a hit or a miss. Retrying after a miss adds nothing. Pressing "Mostrar respuesta" before any "Comprobar" counts as a miss. "Aciertos: X de Y" stays.
- **Reveal:** "Mostrar respuesta" still shows the full answer (all chord notes, pink rings on the triad, legend) and clears the owner's marked notes. After a correct check, clicking and "Comprobar" are disabled until "Siguiente".
- Marked notes never show names; the global label mode does not apply to them.

## 3. Scope

In scope: the string-set setting and prompt filter, the click selection, the answer check, the new buttons and messages, scoring, tests, status docs.

Out of scope: saved progress, sevenths and extensions in Práctica, clicking to look up a note, hints about which note was wrong, timers.

## 4. Core (`src/core/practice.ts`, pure)

- `PracticeSettings` gains `stringSets: readonly number[]` (lowest core string index of each enabled set, values from `TRIAD_STRING_SETS`). `DEFAULT_SETTINGS.stringSets` is all four. `generatePrompt` throws on an empty list, like the other two lists.
- `promptStringSet(prompt: PracticePrompt): number | undefined`: the lowest core string index of the prompt's voicing (`prompt.stringIndex` minus the root slot of its inversion), `undefined` when no voicing exists.
- `isPlayable` is unchanged. `generatePrompt` additionally requires `promptStringSet(prompt)` to be in `settings.stringSets` (the drawing, the redraw limit and the deterministic fallback scan all use the same acceptance test, so the scan still terminates: every quality × inversion × string set keeps at least 8 of its 12 prompts).
- `checkAnswer(prompt: PracticePrompt, clicks: readonly FretPosition[], fretCount: 12 | 24): AnswerCheck` with `AnswerCheck = { readonly correct: boolean }`. It returns `correct: true` only when `clicks` has exactly three distinct positions that, as a set, equal the positions of a shape from `triadShapes(rootPitchClass, quality, lowestString, fretCount)` with `inversion === prompt.inversion` and whose position on `prompt.stringIndex` is the root (the shape whose root slot lies on the prompt's string). Click order does not matter.

## 5. UI (`src/ui/PracticePanel.tsx`)

- New fieldset `Grupo de cuerdas` with one checkbox per set, labelled with `stringSetLabel`.
- `Fretboard` receives `onPositionClick` (it already supports it) while the answer is not revealed and not yet correct; marked notes are `highlights` with an empty label and role `other`. After "Mostrar respuesta" the board shows the existing answer drawing instead.
- Buttons: `Comprobar`, `Mostrar respuesta`, `Siguiente`. `Acerté` and `Fallé` are removed.
- A status line (`role="status"`) shows the result of the check and the instruction before the first click.
- "Siguiente" clears the marked notes and the result.

## 6. Spanish copy (the owner should check this section)

- Fieldset legend: `Grupo de cuerdas`; options: `Cuerdas 6-5-4`, `Cuerdas 5-4-3`, `Cuerdas 4-3-2`, `Cuerdas 3-2-1`.
- Instruction before the check: `Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».`
- Correct: `Correcto.` Incorrect: `Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».`
- Button: `Comprobar`. The no-English guard must keep passing. Neutral Spanish, never voseo.

## 7. Testing (strict TDD)

Core:

- `promptStringSet` for every inversion and string; `generatePrompt` only returns prompts whose set is enabled, for every non-empty combination of sets with fixed and constant random sources, and still terminates; empty `stringSets` throws; the old tests keep passing with the default settings.
- `checkAnswer`: the answer computed by `triadVoicing` is correct; the same shape one octave higher is correct on 24 frets and incorrect on 12 when it does not fit; swapped bass note, wrong note, a note on the wrong string, two notes, four notes, duplicated positions and a valid triad whose root is not on the prompt's string are incorrect; click order is irrelevant.
- Consistency sweep: for every playable prompt, `triadVoicing(prompt)` passes `checkAnswer`.

UI:

- The string-set checkboxes (never empty, default all, apply to the next prompt); clicking marks, unmarks, ignores a fourth; "Comprobar" enabled only with three; the result messages; scoring rules (first check counts, retry does not, reveal before check counts as a miss, reveal after a correct check adds nothing); "Siguiente" clears everything; marked dots have no label; reveal clears the marked notes. The `Acerté / Fallé` tests are replaced.

## 8. Open items for the owner

1. The status line does not say which note was wrong. Would you like a hint after a miss (for example "la nota del bajo no es la correcta")?
2. Reveal before checking counts as a miss. Do you prefer that it does not count?
3. Should marked notes show their names after a correct check?

## 9. Findings while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-practice-clicks.md` and checked by running the real `generatePrompt`, `triadVoicing`, `triadShapes` and `checkAnswer` code over all 1080 candidate prompts. No rule or Spanish text of sections 1 to 8 changes.

- **Confirmed.** 623 prompts are playable: 152, 152, 160 and 159 on the four string sets. Every quality x inversion x string set keeps 8 to 12 of its 12 prompts, so the scan of `generatePrompt` terminates for all 15 combinations of sets (16650 calls: none on a disabled set, none repeating the previous prompt). `checkAnswer` accepts the `triadVoicing` answer and its octave copy on 24 frets for all 623, accepts exactly the `triadShapes` shapes of the prompt's inversion on its string set, and rejects every other shape.
- **More than one valid shape.** On 12 frets only 2 of 623 prompts have two valid shapes (G major second inversion and E minor first inversion on their all-open sets: `0/0/0` and `12/12/12`; both are accepted); on 24 frets every prompt has two or three. No prompt needs a click beyond the visible frets; open strings are clicked in the open column (hit target for fret 0) and fret 12 is a hit target on the 12-fret board.
- **`promptStringSet` replaces `isPlayable` in the acceptance test.** It is defined exactly when a voicing exists, so `isPlayable` is not called twice (spec section 4 says "additionally requires"; the behaviour is the same). `TRIAD_STRING_SETS` moved above `DEFAULT_SETTINGS` because the default settings read it at module load.
- **Gaps in the spec, decided in the plan.** An edit of the marked notes clears an old "Incorrecto" (the instruction returns); "Mostrar respuesta" empties the status line, except after a correct check, where "Correcto." stays; "Mostrar respuesta" stays available after a correct check; marked notes beyond the visible frets (the board shrank from 24 to 12) are hidden and ignored by the check; the fretboard sits under the status line, above the answer details and the settings.
- **Narrow settings.** With one type, one inversion and one string set the random drawing misses often (in the narrowest case, 8 acceptable positions of 72, about 8% of the prompts reach the deterministic scan), so the first playable fret after the drawn position is somewhat over-represented (for example fret 4 for diminished root position on 6-5-4: 19% of the prompts instead of 12.5%). Not changed; listed as a deferred minor in the plan.
