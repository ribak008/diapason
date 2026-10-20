# Practice: Triad Marking on the Answer, Design Spec

Date: 2026-10-19. Base branch: `feat/practice`. Work branch: `feat/practice-triad-marking`.
Amends `2026-10-19-practice-design.md` (decisions on free voicing and playability).

## 1. Purpose

After "Mostrar respuesta" the fretboard shows every note of the chord, so the owner cannot tell which triad or inversion the prompt refers to. The answer must keep showing all chord notes and additionally mark, with a pink ring, the one closed triad on three adjacent strings that matches the prompt.

Owner's course material (and the reference page https://www.jazz-guitar-licks.com/blog/triad-chord-diagrams-closed-positions-inversions.html) defines the target:

- An inversion is named by the **bass** (the lowest sounding note): root position has the root in the bass, first inversion the 3rd, second inversion the 5th.
- Closed triads live on four adjacent string sets: 6-5-4, 5-4-3, 4-3-2, 3-2-1 (guitarist numbering, 1 = thinnest).
- Intervals from lowest to highest string: root position `R-3-5`, first inversion `3-5-R`, second inversion `5-R-3` (with `b3`, `b5`, `#5` as the quality requires).

## 2. Decisions

- The prompt's string and fret still fix the position of the chord **root** (unchanged).
- The marked triad is unique per prompt (rule in section 3).
- A closed triad spans at most 5 frets counted inclusively (`MAX_TRIAD_SPAN = 4`, highest fret minus lowest fret). This matches the owner's course, where for example a diminished triad on string 6 covers 5 frets (frets 5, 3, 1); the course shows no wider shape.
- The ring is drawn on top of the existing note dots; the dots, labels and root colour do not change.
- Prompts for which no such triad exists are **no longer generated**. This replaces the earlier "free voicing" rule, including "root position is always playable (a lower doubled root can be added)".
- The ring uses a new colour token `--mark` (pink) and a shape cue (ring, no fill), so it does not depend on colour alone.
- The answer panel gains one legend line naming the marked strings.

## 3. Core: `src/core/practice.ts` (pure, no React or DOM)

New export:

```ts
export function triadVoicing(prompt: PracticePrompt): readonly FretPosition[] | undefined;
```

Returns the three positions (`{ string, fret }`, core string index, 0 = lowest string), ordered from the lowest string to the highest, or `undefined` when no voicing exists.

Algorithm:

1. Tone order from bass to top, as indices into `chord.tones` (`[root, third, fifth]`): root `[0,1,2]`, first `[1,2,0]`, second `[2,0,1]`. The prompt root occupies slot `rootSlot` = 0, 2, 1 respectively.
2. The lowest string of the set is `prompt.stringIndex - rootSlot`. If it is below 0 or above 3 the set does not fit: return `undefined`.
3. The root stays at `prompt.fret` on `prompt.stringIndex`. For each of the other two strings, the candidate frets are those in `0..MAX_BASS_FRET` (12) whose pitch class equals the required tone.
4. A combination is valid only when pitches strictly increase from the lowest to the highest string (the bass is truly the lowest note) AND its span is at most `MAX_TRIAD_SPAN` = 4 (span = max fret minus min fret, counting fretted notes and open strings as their fret number, so an open string is fret 0).
5. Among valid combinations choose the smallest span; ties go to the lower highest fret, then the lower lowest fret. If none is valid, return `undefined`. (With the cap, every span tie in the sweep was between over-cap combinations, so the tie-break is never reached; it stays as a deterministic rule.)

`isPlayable(prompt)` becomes `triadVoicing(prompt) !== undefined`. `MAX_BASS_FRET` keeps its meaning (highest fret considered) and now applies to every voicing note. `MAX_TRIAD_SPAN` (4) is exported. The docblock of `isPlayable` and the comment on `generatePrompt` are updated. `generatePrompt` logic is unchanged (it already redraws, then scans deterministically).

Consequences (to be asserted by tests):

- Root position is only possible with the root on strings 3 to 6 (guitarist numbering); first inversion on strings 1 to 4; second inversion on strings 2 to 5. Within those ranges a prompt can still be rejected if no valid voicing fits in frets 0-12.
- Every quality (`maj`, `min`, `dim`, `aug`, `majb5`) and the three inversions must still produce at least one playable prompt, and so must each of the 60 quality x inversion x string-set combinations (the smallest keeps 8 of its 12 prompts).
- 623 of the 1080 candidate prompts (6 strings x frets 0-11 x 5 qualities x 3 inversions) are playable. Playable per quality (root / first / second): maj 38 / 45 / 45, min 38 / 47 / 41, dim 34 / 43 / 41, aug 42 / 46 / 45, majb5 34 / 41 / 43.
- Without the cap the minimal-span voicing is bimodal: spans 0 to 4 for 623 prompts and 9 to 11 for 73 (nothing in between), all with the root on fret 0, 1, 2, 3 or 11. The cap rejects exactly those wide voicings, for example E major root position from the open low E (`0 / 11 / 9`); any cap from 4 to 8 gives the same set.

Worked example: `C#` major, root position, root on string 3 (G) fret 6 gives string 3 fret 6 (C#), string 2 fret 6 (E#), string 1 fret 4 (G#). The app spells this root `Db` (`rootNameFor`), so the owner sees "nota Db" and the chord Db with tones Db, F, Ab; the positions are identical.

## 4. UI

- `HighlightedPosition` (`src/ui/highlights.ts`) gains an optional `marked?: boolean`.
- `PracticePanel` computes the chord highlights as today, then sets `marked: true` on the entries whose `{string, fret}` equals one of the three voicing positions. Nothing is marked before the answer is revealed.
- `Fretboard` draws, for each highlight with `marked`, a ring `<circle className="note-ring">` (radius slightly larger than `DOT_RADIUS`, stroke only) behind the label, inside the same `<g>`. Unmarked highlights render exactly as today.
- `styles.css`: `--mark` token (pink, readable on `--panel`), `.note-ring { fill: none; stroke: var(--mark); stroke-width: 2.5 }`.
- The "Respuesta" section adds a line: "Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1)." The string numbers are in guitarist numbering, listed from lowest to highest string.

## 5. Spanish copy (the owner should check this)

- Legend: `Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).` (the three numbers vary; listed from the lowest string upward).

The no-English guard test (`src/app/spanish.test.tsx`) must keep passing.

## 6. Testing (strict TDD)

Core (`src/core/practice.test.ts`):

- `triadVoicing` for each quality and inversion on a known prompt, including the C# worked example.
- Returns three positions on adjacent strings, ordered low to high, with strictly increasing pitch, the bass tone lowest, and a span of at most 4 (checked for every prompt that has a voicing).
- Cap: E major root position from the open low E (`0 / 11 / 9`) is `undefined`; D diminished and D(b5) root position on the A string fret 5 (span exactly 4) are kept.
- Root stays at the prompted string and fret.
- `undefined` for root position with the root on strings 1 and 2, first inversion on strings 5 and 6, second inversion on strings 1 and 6.
- `isPlayable` equals "voicing exists"; every quality and inversion keeps at least one playable prompt; `generatePrompt` never returns a prompt without a voicing (with fixed and constant random sources).
- Existing tests that assert "root position is always playable" are updated to the new rule.

UI:

- `Fretboard`: a highlight with `marked` renders one `.note-ring`; others render none; dots and labels unchanged.
- `PracticePanel`: nothing marked before reveal; after reveal exactly three rings; the legend names the strings; the rings sit on the voicing positions for a fixed prompt.

## 7. Out of scope

- The key explorer and other tabs (no marking there).
- Choosing among several voicings, showing alternatives, or letting the owner pick the string set.
- Open-string-aware span tuning beyond the rule in section 3.
- Triad explorer, extensions, saved progress, Tauri (see `STATUS.md`).

## 8. Open items for the owner

1. Is the pink and ring style readable on the real screen? Adjust `--mark` after looking at it.
2. Should the legend also list the frets (for example "traste 6, 6 y 4")?
3. Follow-up, not adopted: excluding open strings from the span (a real player uses them freely) would keep 649 prompts instead of 623. Frets up to 15 would give 629.
