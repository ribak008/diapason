# More Augmented and Diminished Ideas: Design Spec

Date: 2026-10-19
Status: Approved by the owner on 2026-10-20 (the Spanish wording and the musical content of section 4). Implemented on `feat/aug-dim-ideas` by `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md`; section 8 records what planning found. The wording of section 4 was not changed.
Parents: `2026-10-19-key-harmony-design.md` (ideas data and UI), `2026-10-19-spanish-ui-design.md` (Spanish copy rules).
Branch: `feat/more-ideas`, created from `feat/spanish-ui`; stack order is `feat/ui-and-chord-tones` -> `feat/key-explorer` -> `feat/key-harmony` -> `feat/spanish-ui` -> `feat/more-ideas` (none merged to `main`).

## 1. Purpose

The owner noticed that the Key explorer offers few augmented and diminished chords: today only `Vaug`, `#I°7`, `vii°7`, `viim7b5` in major keys and `#vii°7`, `iim7b5` in minor keys. Add the standard passing diminished chords and the common augmented chords so that more degrees have useful alteration ideas.

- **Success criteria:**
  1. Every new idea appears under its degree in the ideas list, with its name in the key, its notes (degree and interval), its reason and where it tends to go, exactly like the existing ideas.
  2. Chord notes are computed by the engine with correct spelling; only the reason texts are hand-written (Spanish, owner-reviewed).
  3. The counts per degree become: major `5, 3, 2, 4, 5, 2, 2` (23 ideas, was 19) and natural minor `3, 1, 4, 3, 2, 2, 2` (17 ideas, was 12).
  4. Nothing else changes: existing ideas, texts, chord detection and the UI structure stay as they are.

## 2. Decisions

| # | Decision | Reason |
|---|----------|--------|
| M1 | Add 9 ideas (4 major, 5 minor) | The standard, widely used ones; more would bury the list |
| M2 | Reuse the existing mechanism: `IdeaSpec` rows in `src/core/harmony.ts` (`rootShift`, `quality` `dim7` or `aug`) | No new quality, no new code path; the engine already spells these |
| M3 | Spanish texts follow the existing pattern of the `#I°7` and `Vaug` reasons | Consistency; the owner already reviewed that style |
| M4 | Passing diminished chords are written with a raised root (`#II°7`...) like the existing `#I°7` | Same convention already in the app |

## 3. Scope

### In scope
The 9 new `IdeaSpec` rows and their Spanish texts; updating the tests that count or list ideas; updating the guard's sweep expectations (23 and 17 ideas).

### Out of scope
A free chord-extension builder; playable voicings; changing the existing 31 ideas; new chord qualities; the other open owner questions (they stay open).

## 4. New ideas (the owner should check this section)

Examples in C major and A minor; the app computes the same for every key. The reason is the text shown in the app. "Tends to" uses the numerals of the key.

### Major keys (example: C major)

| Degree | Label | In C | Reason (Spanish) | Tends to |
|---|---|---|---|---|
| I | Iaug | Caug (C E G#) | Sube la 5.ª de la tríada de tónica un semitono, y esta sube hacia la 3.ª de IV: una tónica inquieta que empuja hacia IV. | IV |
| ii | #II°7 | D#dim7 (D# F# A C) | Acorde disminuido de paso entre ii y iii: sus notas avanzan por grados conjuntos hacia iii. | iii |
| IV | #IV°7 | F#dim7 (F# A C Eb) | Acorde disminuido de paso entre IV y V: sus notas avanzan por grados conjuntos hacia V. | V |
| V | #V°7 | G#dim7 (G# B D F) | Acorde disminuido de paso entre V y vi: sus notas avanzan por grados conjuntos hacia vi. | vi |

### Natural minor keys (example: A minor)

| Degree | Label | In Am | Reason (Spanish) | Tends to |
|---|---|---|---|---|
| i | #i°7 | A#dim7 (A# C# E G) | Acorde disminuido de paso entre i y ii°: sus notas avanzan por grados conjuntos hacia ii°. | ii° |
| III | IIIaug | Caug (C E G#) | Del menor armónico: su 5.ª aumentada es la sensible, que sube a la tónica de i, y todo el acorde conduce hacia i. | i |
| III | #III°7 | C#dim7 (C# E G Bb) | Acorde disminuido de paso entre III y iv: sus notas avanzan por grados conjuntos hacia iv. | iv |
| iv | #iv°7 | D#dim7 (D# F# A C) | Acorde disminuido de paso entre iv y v: sus notas avanzan por grados conjuntos hacia v. | v |
| VI | #VI°7 | F#dim7 (F# A C Eb) | Acorde disminuido de paso entre VI y VII: sus notas avanzan por grados conjuntos hacia VII. | VII |

Placement: each new idea goes AFTER the existing ideas of its degree. Ids follow the existing scheme: `major-1-aug`, `major-2-passing-dim7`, `major-4-passing-dim7`, `major-5-passing-dim7`, `minor-1-passing-dim7`, `minor-3-aug`, `minor-3-passing-dim7`, `minor-4-passing-dim7`, `minor-6-passing-dim7`.

Music-theory checks (done while writing, to be confirmed by the owner against the course): a passing diminished seventh whose root is a semitone below the next chord's root resolves into it by steps (`D#dim7 -> Em7`: D#-E, F#-G, A-B, C-D); `Caug -> F` works because G# rises to A, the third of F; in A minor, `Caug` contains G#, the leading tone, and resolves to `Am`.

## 5. Spelling note

For `rootShift: +1` the root is written with a sharp on the key's note. If that would need a double sharp (for example the `#V°7` in F# major would start on C## ) the existing rule applies: the root falls back to `preferredNoteName` (here `D`), as already happens for `#I°7` in F# major (`Gdim7`). Chord tones use the letter-faithful spelling with up to two sharps/flats. This is the same behavior the owner already has open as a question (`F##dim7` vs `Gdim7`).

## 6. Testing

- `harmony.test.ts`: the per-degree counts become `[5,3,2,4,5,2,2]` (major) and `[3,1,4,3,2,2,2]` (minor); the C major and A minor tables list the new rows in their positions with exact names and notes (section 4); the `tendsTo` assertions include the new ones; the exact-text table (`WHY_ES`) gains the 9 new ids; the all-keys invariants (letter, formula, written pitch, root pitch class) already cover every idea, so they run on the new ones in all 24 keys.
- `KeyExplorer.test.tsx`: the ideas listed under degree V become `G7, Gsus4, Gaug, G9, G#dim7`; the degree I list now starts with the stable ideas and ends with `Caug`.
- `spanish.test.tsx`: the sweeps assert 23 ideas clicked in C major and 17 in A minor.

## 7. Open items

1. Owner review of section 4: done, approved 2026-10-20 and implemented on `feat/aug-dim-ideas`.
2. The earlier open questions remain open (double-sharp roots, minor-key numerals in the IV/V text, "tends to iii", wording of raíz/fundamental, tablist label "Modo").
3. Visual result not yet seen by anyone; nine stacked branches are unmerged.

## 8. Findings while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md` and checked by running the real `buildChord` and degree code in all 24 keys (480 ideas). No row, rule or Spanish text of sections 1 to 6 changes.

- **Confirmed.** The notes and the "tends to" of section 4 are correct in C major, A minor and all 24 keys; the counts of section 1 hold (23 and 17, so 40 ideas in all); chord tones keep letter-faithful spelling with at most two accidentals; in every key a passing diminished chord has its root a semitone below the root of the chord it leads to and each of its notes is at most a whole step from a note of that triad; the raised fifth of each new augmented chord rises a semitone into the chord it leads to.
- **Branch.** The work lives on `feat/aug-dim-ideas`, created from `feat/triad-explorer`; `feat/more-ideas` holds only this spec.
- **Fallback roots are common.** Section 5 presents the double-sharp fallback as existing behaviour. The new ideas add 13 more fallback roots in 7 keys (E, B and F# major; F#, C#, G# and D# minor): `#II°7` in F# major is `Adim7` (not `G##dim7`) and `#iv°7` in C# minor is `Gdim7` (not `F##dim7`). Open owner question 1 now covers 16 roots, not 3.
- **Identical sounds.** A diminished seventh repeats every three semitones, so several dim7 ideas of one key contain the same four pitches: in C major `#II°7` (`D#dim7`) and `#IV°7` (`F#dim7`) are the same chord, as are `#V°7` (`G#dim7`) and the existing `vii°7` (`Bdim7`); in A minor `#i°7` equals `#III°7` and `#iv°7` equals `#VI°7`. The final review showed the identical-chord pairs occur in ALL 24 keys, two pairs per key (48 in all), not only in these two. The double-sharp fallback makes some pairs look unrelated: in E major `#II°7` shows `Gdim7` and `#IV°7` shows `A#dim7` (same pitches); in F# major `#II°7` shows `Adim7` and `#IV°7` shows `B#dim7`, so the fretboard shows flat-spelled dots in a sharp key. They differ only in spelling and in the chord they lead to, which the reasons say. Not an error; STATUS question 27 asks whether to add a note.
- **One overstatement.** The `IIIaug` reason says "y todo el acorde conduce hacia i", but `Caug` and `Am` share C and E; only G# moves (to A). Left as approved (STATUS question 26).
- **Baseline.** STATUS gave 714 tests; the suite had 720 after the gold star change on the root position tag. STATUS is corrected.
