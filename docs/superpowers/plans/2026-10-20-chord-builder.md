# Chord Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a sixth tab, "Constructor de acordes", where the owner picks a root, a base type (the five Práctica types) and a 7th, 9th, 11th and 13th with their alterations, and sees the chord name, every note with its degree and interval, a warning for the natural 11th over a major third, and every position of the chord notes on the fretboard.

**Architecture:** A pure core module `src/core/extensions.ts` builds the chord from the existing `buildChord` triad plus letter-faithful extension tones (a new tone table, name table and warning rule). A new `ChordBuilder` component holds six selectors and renders the existing `ToneList` and `Fretboard` with `computeChordHighlights`; the Spanish option texts live in a small text module. `App` wires the component as a sixth tab that shares the label-mode and fret-count controls.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-20-chord-builder-design.md` (approved by the owner on 2026-10-20). Read `docs/superpowers/STATUS.md` for conventions and process. Section 9 of the spec (added in Task 4) records what this plan found while checking the algorithm.

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root. Work branch: `feat/chord-builder` (based on `feat/aug-dim-ideas`). Do not switch branches. Do not push.
- Baseline before this plan: **27 test files / 746 tests passing**, `npx tsc --noEmit` clean, `npm run build` ok. Expected totals after each task (computed by applying this plan to a scratch copy of the project and running the suite, `tsc` and the build after every task): Task 1 = 28 files / 794 tests, Task 2 = 29 / 804, Task 3 = 29 / 822, Task 4 = 29 / 822 (docs only). Per file: `src/core/extensions.test.ts` 48 tests (new), `src/ui/ChordBuilder.test.tsx` 9 (new), `src/ui/ToneList.test.tsx` 1 -> 2, `src/app/App.test.tsx` 20 -> 25, `src/app/spanish.test.tsx` 132 -> 145.
- **Code, identifiers, comments, test titles, commit messages and docs stay in English.** Text a person sees is neutral Spanish with impersonal or "tú" forms, never voseo (the owner is Chilean), copied character for character from spec section 6: tab `Constructor de acordes`; selector labels `Raíz`, `Tipo base`, `Séptima`, `Novena`, `Oncena`, `Trecena`; base type options the existing `QUALITY_NAMES` capitalized; `Séptima`: `Ninguna`, `Menor (b7)`, `Mayor (7)`, `Disminuida (bb7)`; `Novena`: `Ninguna`, `Bemol (b9)`, `Natural (9)`, `Sostenida (#9)`; `Oncena`: `Ninguna`, `Natural (11)`, `Sostenida (#11)`; `Trecena`: `Ninguna`, `Bemol (b13)`, `Natural (13)`; warning for `natural-11-over-major-third`: `La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.` The section label `Constructor de acordes` (an `aria-label`) is the only Spanish string added beyond section 6.
- Core rules (spec section 4), exact values: choices `SeventhChoice = 'none' | 'minor' | 'major' | 'diminished'`, `NinthChoice = 'none' | 'flat' | 'natural' | 'sharp'`, `EleventhChoice = 'none' | 'natural' | 'sharp'`, `ThirteenthChoice = 'none' | 'flat' | 'natural'`. Semitones above the root: b7 = 10, 7 = 11, bb7 = 9, b9 = 1, 9 = 2, #9 = 3, 11 = 5, #11 = 6, b13 = 8, 13 = 9. Degree labels `b7 7 bb7 b9 9 #9 11 #11 b13 13`; interval labels `m7 M7 dis7 m9 M9 aug9 J11 aug11 m13 M13`. Extension tones come after the fifth in the order 7th, 9th, 11th, 13th and are spelled by letter: root letter plus 6, 1, 3 or 5 letters. The base triad is `buildChord(root, quality)` (qualities `maj`, `min`, `dim`, `aug`, `majb5`). The root is spelled with `rootNameFor(pitchClass, quality)` (the Práctica spelling for the current base type). The name is `root + baseSeventhSuffix + extensionPart`, the suffix table is spec section 4 (20 cells), the `extensionPart` is `(` + the chosen 9th, 11th, 13th labels joined with `,` + `)`, each prefixed with `add` when the seventh is `none`. The only warning is `natural-11-over-major-third`: natural 11th over `maj`, `aug` or `majb5`.
- UI rules (spec sections 2 and 5): a free chord, no key needed; the other five tabs are not changed; the fretboard follows the global label mode and the global 12/24 fret selector; the chord root stays orange (`role: 'root'`); the tab state (root, base type, extensions) resets when the owner leaves the tab; no playable voicing, no audio, no saving. **No new colour token** (the warning line uses the existing `--gold`).
- Strict TDD: write the failing tests, see them fail for the expected reason, implement, see them pass. Test commands: `npx vitest run <file>`, `npx tsc --noEmit`, `npm test`, `npm run build`. DOM tests start with `// @vitest-environment jsdom` and call `afterEach(cleanup)` (already true in the files edited here).
- Commits: conventional, one per task, **no `Co-Authored-By` and no AI attribution** (this overrides any default attribution instruction). Avoid bulk `sed` rewrites of test files. `src/app/styles.css` and `docs/superpowers/STATUS.md` do not use plain LF endings; edit them with the Edit tool, never rewrite the whole file.
- Scratch scripts go in the session scratchpad, never inside the project.

## Review Focus

The failure modes the spec implies that are most likely to bite, most likely first. Each one has a pinning test in the task named at the end of its line.

1. **Two tones that share a pitch class.** The spec's rules produce them often: `#9` over a minor or diminished third (`Eb` and `D#`), `#11` over a flat fifth, `b13` over a sharp fifth, and `bb7` together with `13` (`Bbb` and `A`). `ToneList` keys its rows by pitch class and `Fretboard` keys its dots by position, so React gets duplicate keys (a console error and a possible misrender) and two dots are stacked on one key of the neck. `ToneList` is now keyed by degree and the builder draws one dot per pitch class (the earlier tone wins). Pinned by "renders every tone, one row each, when two tones share a pitch class" and "lists both tones that share a pitch class but draws one dot per position, with no duplicate keys" (Task 2), and by the sweep that fixes the exact set of repeated pitch classes per base type (Task 1).
2. **Spelling.** Letter-faithful spelling means double accidentals (`Bbb`, `Ebb`, `C##`, `F##`); a triple accidental or a wrong letter would be a wrong note name. 2448 of the 8640 chords contain a double accidental, none a triple. Pinned by the known chords with a double flat and a double sharp, and by the sweep over 12 roots x 5 base types x 144 combinations, which checks the letter, the pitch class (with an independent spelling-to-pitch-class function), the tone order and the absence of triple accidentals (Task 1).
3. **The name.** Twenty table cells, the `add` prefix only without a seventh, the degree order 9, 11, 13 whatever the order of choosing, and 144 distinct names per (root, base type) pair. The names read oddly in places (`Db(addb9)`, `C7(bb7)(13)`, `C(b5)(add9)`) but they are what the spec's rule gives (owner question 28). Pinned by the name table and the `add` tests (Task 1) and by the heading assertions (Task 2).
4. **The warning.** It must appear for the natural 11th over `maj`, `aug` and `majb5` whatever the seventh, never for `min`, `dim`, the sharp 11th or no 11th, and it must vanish when the owner changes the type or the 11th. Pinned by the `extensionWarnings` tests (Task 1) and "shows the warning only for the natural 11th over a major third" (Task 2).
5. **State and copy.** The root keeps its pitch class when the base type changes (its spelling changes: `Db` for major, `C#` for minor), the three label modes and both fret counts reach the board, the tab resets when left, and no English word appears in any of the 300 option, type, mode and fret-count states or in the warning. Pinned by "spells the root options ...", the label-mode and fret-count tests (Task 2), "resets the root, the base type and the extensions when the tab is left" and the Spanish guard (Task 3).

### Sweep results (the exact algorithm of Task 1, run on a scratch copy of the project)

- **Complete and ordered.** 8640 chords (12 roots x 5 base types x 4 x 4 x 3 x 3 = 144): 0 with a missing tone, 0 with an empty name, 0 with the extension tones out of the order 7th, 9th, 11th, 13th, 0 with a wrong pitch class (against the semitone table), 0 with a wrong letter, 0 with a triple accidental. Every (root, base type) pair has 144 different names.
- **Name table.** All 20 cells of the table reproduce exactly (`C`, `C7`, `Cmaj7`, `C7(bb7)`; `Cm`, `Cm7`, `Cm(maj7)`, `Cm(bb7)`; `Cdim`, `Cm7(b5)`, `Cdim(maj7)`, `Cdim7`; `Caug`, `Caug7`, `Caug(maj7)`, `Caug(bb7)`; `C(b5)`, `C7(b5)`, `Cmaj7(b5)`, `C(b5)(bb7)`).
- **Spec examples.** `Cmaj7` = C E G B, `C7` = C E G Bb, `Cm7` = C Eb G Bb, `Cm7(b5)` = C Eb Gb Bb, `Cdim7` = C Eb Gb Bbb, `Cmaj7(9,#11)` = C E G B D F#, `C7(b9,13)` = C E G Bb Db A, `C(add9)` = C E G D, `Faug7` = F A C# Eb. A double flat: `Db(addb9)` = Db F Ab Ebb. A double sharp: `B(add#9)` = B D# F# C##.
- **Surprise 1, repeated pitch classes (3312 repeated tone pairs in the 8640 chords: 6624 tones share a pitch class, and 3012 chords have at least one pair).** Only these pairs repeat (earlier tone ~ later tone): `bb7~13` on every base type (144 chords each, 720 in all: the `bb7` is the same note as the `13`), `b3~#9` on `min` and `dim` (432 each), `b5~#11` on `dim` and `majb5` (576 each), `#5~b13` on `aug` (576). The spec expects "documented enharmonic overlaps"; this is the documentation, and the sweep test pins it. The consequences for `ToneList` keys and fretboard dots are handled in Task 2 (see Review Focus 1 and owner question 32).
- **Surprise 2, double accidentals are common.** 2448 of the 8640 chords (28%) contain at least one double accidental, and 67 combinations of (root, base type, degree) spell an extension with one. Examples: the diminished roots `A#`, `C#`, `D#`, `G#` (`G#dim(maj7)` has `F##`, `A#dim` with `#9` has `B##`); the augmented roots `Db`, `Gb`, `Ab` (`Dbaug(addb9)` has `Ebb`, `Gbaug(addb13)` has `Ebb`); `bb7` on `C`, `F`, `Bb`, `Eb` (`Bbb`, `Ebb`, `Abb`, `Dbb`); `#9` on `B`, `E`, `F#` (`C##`, `F##`, `G##`). Triple accidentals never appear.
- **Surprise 3, the Práctica spelling is chosen from the triad only.** For 506 of the 8640 chords the other enharmonic spelling of the root would need fewer accidentals in total (for example `Dbaug(addb9)` has `Ebb`, while `C#aug(addb9)` would have a plain `D`); for 2578 it would need more. This is the spec's rule (decision 2 and section 5), so it is not changed here; it is owner question 31.
- **Warning rule.** 3 of the 5 base types warn for the natural 11th (`maj`, `aug`, `majb5`), `min` and `dim` do not, the sharp 11th never warns.

### Discrepancies between the spec and the code (none changes a note, a name or a Spanish text)

- **`ToneList` keys and the board.** Spec section 5 says the board uses `computeChordHighlights(tones, labelMode, fretCount)`. With the repeated pitch classes above that gives duplicate React keys in `ToneList` (keyed by pitch class) and in `Fretboard` (keyed by position). This plan keys `ToneList` by degree and passes `distinctPitchTones(tones)` (new, in the core module) to `computeChordHighlights`, so the board shows one dot per key with the label of the earlier tone (for `Cm(add#9)` the dot reads `Eb` or `b3`, never `D#` or `#9`; the tone list still shows both).
- **`intervalFromDegree` is not enough.** `src/core/intervals.ts` only knows `9` and `#11` among the extension degrees (no `b9`, `#9`, `11`, `b13`, `13`), so the extension module carries its own table of degree, semitones and interval. `intervals.ts` is untouched.
- **"The existing five tab tests do not change" (spec section 7).** One existing test lists the exact tab names (`adds "Tríadas" as the fifth tab ...`) and cannot pass with a sixth tab; Task 3 changes one line of it (`.slice(0, 5)`) and a new test lists all six.
- **Six tabs on one row.** The `.tabs` row is `display: flex` without wrapping; the sixth tab would overflow narrow windows, so Task 3 adds `flex-wrap: wrap` (one CSS declaration).
- **Extra exports.** The core module also exports the four ordered choice lists (`SEVENTH_CHOICES` ...) that the selectors need and `distinctPitchTones`; the spec lists only the types, `NO_EXTENSIONS`, `buildExtendedChord` and `extensionWarnings`.

---

## File Structure

| File | Change |
|---|---|
| `src/core/extensions.ts` | new: types, choice lists, `NO_EXTENSIONS`, `buildExtendedChord`, `extensionWarnings`, `distinctPitchTones` |
| `src/core/extensions.test.ts` | new: known chords, tone table, name table, warnings, sweep |
| `src/ui/builderText.ts` | new: Spanish option texts and the warning text |
| `src/ui/ChordBuilder.tsx` | new: the tab's component |
| `src/ui/ChordBuilder.test.tsx` | new: component tests |
| `src/ui/ToneList.tsx`, `src/ui/ToneList.test.tsx` | rows keyed by degree instead of pitch class; one new test |
| `src/app/App.tsx`, `src/app/App.test.tsx`, `src/app/spanish.test.tsx` | sixth tab; tab tests; Spanish guard |
| `src/app/styles.css` | builder classes; `.tabs` wraps |
| `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-20-chord-builder-design.md`, `docs/superpowers/plans/2026-10-20-chord-builder.md` | Task 4 documentation |

---

### Task 1: The core: `buildExtendedChord`, the name table and the warning rule

**Files:**
- Create: `src/core/extensions.ts`
- Test: `src/core/extensions.test.ts`

**Interfaces:**
- Consumes (existing): `buildChord(rootName: string, quality: string): HarmonyChord` (`src/core/harmony.ts`; `tones: readonly ChordTone[]`, `rootPitchClass`), `ChordTone` (`{ note; pitchClass; degree; interval }`, `src/core/chords.ts`), `PracticeQuality`, `PRACTICE_QUALITIES`, `rootNameFor(pitchClass, quality)` (`src/core/practice.ts`), `spellOnLetter(rootName, steps, targetPc, maxAccidentals)`, `preferredNoteName`, `pitchClassOf`, `NATURAL_LETTERS`, `NATURAL_PITCH_CLASSES` (`src/core/notes.ts`).
- Produces: `SeventhChoice`, `NinthChoice`, `EleventhChoice`, `ThirteenthChoice`, `Extensions` (readonly fields `seventh`, `ninth`, `eleventh`, `thirteenth`), `NO_EXTENSIONS: Extensions`, `SEVENTH_CHOICES`, `NINTH_CHOICES`, `ELEVENTH_CHOICES`, `THIRTEENTH_CHOICES` (readonly arrays, `none` first), `ExtendedChord = { name: string; tones: readonly ChordTone[] }`, `ExtensionWarning = 'natural-11-over-major-third'`, `buildExtendedChord(root: string, quality: PracticeQuality, extensions: Extensions): ExtendedChord`, `extensionWarnings(quality: PracticeQuality, extensions: Extensions): readonly ExtensionWarning[]`, `distinctPitchTones(tones: readonly ChordTone[]): readonly ChordTone[]` (first tone of each pitch class, order kept). Tasks 2 and 3 rely on these names.

- [ ] **Step 1: Write the failing tests**

Create `src/core/extensions.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { ChordTone } from './chords';
import {
  ELEVENTH_CHOICES,
  ExtendedChord,
  Extensions,
  NINTH_CHOICES,
  NO_EXTENSIONS,
  SEVENTH_CHOICES,
  THIRTEENTH_CHOICES,
  buildExtendedChord,
  distinctPitchTones,
  extensionWarnings,
} from './extensions';
import { buildChord } from './harmony';
import { NATURAL_LETTERS, NATURAL_PITCH_CLASSES, pitchClassOf } from './notes';
import { PRACTICE_QUALITIES, PracticeQuality, rootNameFor } from './practice';

const ext = (partial: Partial<Extensions>): Extensions => ({ ...NO_EXTENSIONS, ...partial });
const notesOf = (chord: ExtendedChord) => chord.tones.map((tone) => tone.note);
const degreesOf = (chord: ExtendedChord) => chord.tones.map((tone) => tone.degree);
const intervalsOf = (chord: ExtendedChord) => chord.tones.map((tone) => tone.interval);

/** Pitch class of a spelled note such as "Bbb" or "C##", computed independently of the core. */
function spelledPitchClass(note: string): number {
  const base = NATURAL_PITCH_CLASSES[NATURAL_LETTERS.indexOf(note[0] as (typeof NATURAL_LETTERS)[number])] as number;
  const shift = [...note.slice(1)].reduce((sum, mark) => sum + (mark === '#' ? 1 : -1), 0);
  return pitchClassOf(base + shift);
}

describe('buildExtendedChord: known chords', () => {
  const KNOWN: ReadonlyArray<
    readonly [string, PracticeQuality, Partial<Extensions>, string, readonly string[], readonly string[], readonly string[]]
  > = [
    ['C', 'maj', { seventh: 'major' }, 'Cmaj7', ['C', 'E', 'G', 'B'], ['1', '3', '5', '7'], ['J1', 'M3', 'J5', 'M7']],
    ['C', 'maj', { seventh: 'minor' }, 'C7', ['C', 'E', 'G', 'Bb'], ['1', '3', '5', 'b7'], ['J1', 'M3', 'J5', 'm7']],
    ['C', 'min', { seventh: 'minor' }, 'Cm7', ['C', 'Eb', 'G', 'Bb'], ['1', 'b3', '5', 'b7'], ['J1', 'm3', 'J5', 'm7']],
    ['C', 'dim', { seventh: 'minor' }, 'Cm7(b5)', ['C', 'Eb', 'Gb', 'Bb'], ['1', 'b3', 'b5', 'b7'], ['J1', 'm3', 'dis5', 'm7']],
    ['C', 'dim', { seventh: 'diminished' }, 'Cdim7', ['C', 'Eb', 'Gb', 'Bbb'], ['1', 'b3', 'b5', 'bb7'], ['J1', 'm3', 'dis5', 'dis7']],
    [
      'C', 'maj', { seventh: 'major', ninth: 'natural', eleventh: 'sharp' }, 'Cmaj7(9,#11)',
      ['C', 'E', 'G', 'B', 'D', 'F#'], ['1', '3', '5', '7', '9', '#11'], ['J1', 'M3', 'J5', 'M7', 'M9', 'aug11'],
    ],
    [
      'C', 'maj', { seventh: 'minor', ninth: 'flat', thirteenth: 'natural' }, 'C7(b9,13)',
      ['C', 'E', 'G', 'Bb', 'Db', 'A'], ['1', '3', '5', 'b7', 'b9', '13'], ['J1', 'M3', 'J5', 'm7', 'm9', 'M13'],
    ],
    ['C', 'maj', { ninth: 'natural' }, 'C(add9)', ['C', 'E', 'G', 'D'], ['1', '3', '5', '9'], ['J1', 'M3', 'J5', 'M9']],
    ['F', 'aug', { seventh: 'minor' }, 'Faug7', ['F', 'A', 'C#', 'Eb'], ['1', '3', '#5', 'b7'], ['J1', 'M3', 'aug5', 'm7']],
    [
      'C', 'maj', { seventh: 'minor', ninth: 'natural', eleventh: 'natural', thirteenth: 'natural' }, 'C7(9,11,13)',
      ['C', 'E', 'G', 'Bb', 'D', 'F', 'A'], ['1', '3', '5', 'b7', '9', '11', '13'],
      ['J1', 'M3', 'J5', 'm7', 'M9', 'J11', 'M13'],
    ],
    ['C', 'min', { ninth: 'sharp' }, 'Cm(add#9)', ['C', 'Eb', 'G', 'D#'], ['1', 'b3', '5', '#9'], ['J1', 'm3', 'J5', 'aug9']],
    ['C', 'aug', { thirteenth: 'flat' }, 'Caug(addb13)', ['C', 'E', 'G#', 'Ab'], ['1', '3', '#5', 'b13'], ['J1', 'M3', 'aug5', 'm13']],
    // Letter-faithful spelling asks for double accidentals.
    ['Db', 'maj', { ninth: 'flat' }, 'Db(addb9)', ['Db', 'F', 'Ab', 'Ebb'], ['1', '3', '5', 'b9'], ['J1', 'M3', 'J5', 'm9']],
    ['B', 'maj', { ninth: 'sharp' }, 'B(add#9)', ['B', 'D#', 'F#', 'C##'], ['1', '3', '5', '#9'], ['J1', 'M3', 'J5', 'aug9']],
    ['G#', 'dim', { seventh: 'major' }, 'G#dim(maj7)', ['G#', 'B', 'D', 'F##'], ['1', 'b3', 'b5', '7'], ['J1', 'm3', 'dis5', 'M7']],
    [
      'Bb', 'maj', { seventh: 'diminished', thirteenth: 'natural' }, 'Bb7(bb7)(13)',
      ['Bb', 'D', 'F', 'Abb', 'G'], ['1', '3', '5', 'bb7', '13'], ['J1', 'M3', 'J5', 'dis7', 'M13'],
    ],
  ];

  it.each(KNOWN)('%s %s %j is %s', (root, quality, choices, name, notes, degrees, intervals) => {
    const chord = buildExtendedChord(root, quality, ext(choices));
    expect(chord.name).toBe(name);
    expect(notesOf(chord)).toEqual(notes);
    expect(degreesOf(chord)).toEqual(degrees);
    expect(intervalsOf(chord)).toEqual(intervals);
  });

  it('is the plain triad when no extension is chosen', () => {
    for (const quality of PRACTICE_QUALITIES) {
      const triad = buildChord('C', quality);
      expect(buildExtendedChord('C', quality, NO_EXTENSIONS)).toEqual({ name: triad.name, tones: triad.tones });
    }
  });
});

describe('buildExtendedChord: tones', () => {
  const SEMITONES: ReadonlyArray<readonly [Partial<Extensions>, string, number, string]> = [
    [{ seventh: 'minor' }, 'b7', 10, 'm7'],
    [{ seventh: 'major' }, '7', 11, 'M7'],
    [{ seventh: 'diminished' }, 'bb7', 9, 'dis7'],
    [{ ninth: 'flat' }, 'b9', 1, 'm9'],
    [{ ninth: 'natural' }, '9', 2, 'M9'],
    [{ ninth: 'sharp' }, '#9', 3, 'aug9'],
    [{ eleventh: 'natural' }, '11', 5, 'J11'],
    [{ eleventh: 'sharp' }, '#11', 6, 'aug11'],
    [{ thirteenth: 'flat' }, 'b13', 8, 'm13'],
    [{ thirteenth: 'natural' }, '13', 9, 'M13'],
  ];

  it.each(SEMITONES)('puts %j at %s = %i semitones above the root, labelled %s, on every root', (choice, degree, semitones, interval) => {
    for (const root of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
      const chord = buildExtendedChord(root, 'maj', ext(choice));
      const tone = chord.tones[3] as ChordTone;
      expect(chord.tones, `${root} ${degree}`).toHaveLength(4);
      expect(tone.degree, root).toBe(degree);
      expect(tone.interval, root).toBe(interval);
      expect(tone.pitchClass, root).toBe(pitchClassOf((chord.tones[0] as ChordTone).pitchClass + semitones));
    }
  });

  it('spells every extension on the letter its degree asks for', () => {
    const letterAbove = (root: string, letters: number) =>
      NATURAL_LETTERS[(NATURAL_LETTERS.indexOf(root[0] as (typeof NATURAL_LETTERS)[number]) + letters) % 7];
    const chord = buildExtendedChord('E', 'min', ext({ seventh: 'major', ninth: 'sharp', eleventh: 'sharp', thirteenth: 'flat' }));
    expect(notesOf(chord)).toEqual(['E', 'G', 'B', 'D#', 'F##', 'A#', 'C']);
    expect(chord.tones.slice(3).map((tone) => tone.note[0])).toEqual([
      letterAbove('E', 6),
      letterAbove('E', 1),
      letterAbove('E', 3),
      letterAbove('E', 5),
    ]);
  });

  it('lists the base triad first, then the 7th, 9th, 11th and 13th, skipping what is not chosen', () => {
    const all = buildExtendedChord('C', 'maj', ext({ seventh: 'major', ninth: 'natural', eleventh: 'sharp', thirteenth: 'natural' }));
    expect(degreesOf(all)).toEqual(['1', '3', '5', '7', '9', '#11', '13']);
    expect(degreesOf(buildExtendedChord('C', 'maj', ext({ thirteenth: 'natural', ninth: 'flat' })))).toEqual([
      '1', '3', '5', 'b9', '13',
    ]);
    expect(degreesOf(buildExtendedChord('C', 'min', ext({ eleventh: 'natural', seventh: 'minor' })))).toEqual([
      '1', 'b3', '5', 'b7', '11',
    ]);
  });

  it('keeps the triad of the base type unchanged under any extension', () => {
    for (const quality of PRACTICE_QUALITIES) {
      const triad = buildChord('F#', quality).tones;
      const chord = buildExtendedChord('F#', quality, ext({ seventh: 'major', ninth: 'flat', eleventh: 'sharp', thirteenth: 'natural' }));
      expect(chord.tones.slice(0, 3)).toEqual(triad);
    }
  });
});

describe('buildExtendedChord: names', () => {
  const NAME_TABLE: Readonly<Record<PracticeQuality, readonly [string, string, string, string]>> = {
    maj: ['C', 'C7', 'Cmaj7', 'C7(bb7)'],
    min: ['Cm', 'Cm7', 'Cm(maj7)', 'Cm(bb7)'],
    dim: ['Cdim', 'Cm7(b5)', 'Cdim(maj7)', 'Cdim7'],
    aug: ['Caug', 'Caug7', 'Caug(maj7)', 'Caug(bb7)'],
    majb5: ['C(b5)', 'C7(b5)', 'Cmaj7(b5)', 'C(b5)(bb7)'],
  };

  it.each(PRACTICE_QUALITIES)('names the four seventh choices of the %s base type', (quality) => {
    expect(SEVENTH_CHOICES.map((seventh) => buildExtendedChord('C', quality, ext({ seventh })).name)).toEqual(
      NAME_TABLE[quality],
    );
  });

  it('prefixes the 9th, 11th and 13th with "add" only when there is no seventh', () => {
    const upper = ext({ ninth: 'natural', eleventh: 'sharp', thirteenth: 'natural' });
    expect(buildExtendedChord('C', 'maj', upper).name).toBe('C(add9,add#11,add13)');
    expect(buildExtendedChord('C', 'maj', { ...upper, seventh: 'minor' }).name).toBe('C7(9,#11,13)');
    expect(buildExtendedChord('C', 'maj', { ...upper, seventh: 'major' }).name).toBe('Cmaj7(9,#11,13)');
    expect(buildExtendedChord('C', 'min', ext({ ninth: 'natural' })).name).toBe('Cm(add9)');
    expect(buildExtendedChord('C', 'min', ext({ seventh: 'minor', ninth: 'natural', eleventh: 'natural' })).name).toBe(
      'Cm7(9,11)',
    );
    expect(buildExtendedChord('C', 'majb5', ext({ ninth: 'natural' })).name).toBe('C(b5)(add9)');
    expect(buildExtendedChord('C', 'dim', ext({ seventh: 'diminished', ninth: 'flat' })).name).toBe('Cdim7(b9)');
  });

  it('lists the degrees in the order 9th, 11th, 13th, whatever the order they were chosen in', () => {
    expect(buildExtendedChord('C', 'maj', ext({ thirteenth: 'flat', eleventh: 'natural', ninth: 'sharp', seventh: 'minor' })).name).toBe(
      'C7(#9,11,b13)',
    );
  });

  it('starts the name with the root as it was given', () => {
    expect(buildExtendedChord('Db', 'min', ext({ seventh: 'minor' })).name).toBe('Dbm7');
    expect(buildExtendedChord('F#', 'aug', ext({ ninth: 'natural' })).name).toBe('F#aug(add9)');
  });
});

describe('extensionWarnings', () => {
  it.each(PRACTICE_QUALITIES)('warns about the natural 11th over a major third only: %s', (quality) => {
    const warns = quality === 'maj' || quality === 'aug' || quality === 'majb5';
    expect(extensionWarnings(quality, ext({ eleventh: 'natural' }))).toEqual(
      warns ? ['natural-11-over-major-third'] : [],
    );
  });

  it('never warns about the sharp 11th, or when there is no 11th', () => {
    for (const quality of PRACTICE_QUALITIES) {
      expect(extensionWarnings(quality, ext({ eleventh: 'sharp' }))).toEqual([]);
      expect(extensionWarnings(quality, NO_EXTENSIONS)).toEqual([]);
    }
  });

  it('does not depend on the other extensions', () => {
    const rest = ext({ seventh: 'minor', ninth: 'flat', thirteenth: 'natural' });
    expect(extensionWarnings('maj', { ...rest, eleventh: 'natural' })).toEqual(['natural-11-over-major-third']);
    expect(extensionWarnings('min', { ...rest, eleventh: 'natural' })).toEqual([]);
    expect(extensionWarnings('maj', rest)).toEqual([]);
  });
});

describe('distinctPitchTones', () => {
  it('keeps the first tone of each pitch class and the original order', () => {
    const chord = buildExtendedChord('C', 'min', ext({ ninth: 'sharp' })); // Eb and D# are the same key
    expect(degreesOf(chord)).toEqual(['1', 'b3', '5', '#9']);
    expect(distinctPitchTones(chord.tones).map((tone) => tone.degree)).toEqual(['1', 'b3', '5']);
    const diminished = buildExtendedChord('C', 'maj', ext({ seventh: 'diminished', thirteenth: 'natural' })); // Bbb and A
    expect(distinctPitchTones(diminished.tones).map((tone) => tone.note)).toEqual(['C', 'E', 'G', 'Bbb']);
  });

  it('returns every tone when no pitch class repeats', () => {
    const chord = buildExtendedChord('C', 'maj', ext({ seventh: 'major', ninth: 'natural', eleventh: 'sharp', thirteenth: 'natural' }));
    expect(distinctPitchTones(chord.tones)).toEqual(chord.tones);
  });
});

describe('buildExtendedChord: sweep over 12 roots, 5 base types and every combination of extensions', () => {
  /** The only pitch classes a chord may repeat, per base type, as "earlier degree~later degree". */
  const DOCUMENTED_OVERLAPS: Readonly<Record<PracticeQuality, readonly string[]>> = {
    maj: ['bb7~13'],
    min: ['b3~#9', 'bb7~13'],
    dim: ['b3~#9', 'b5~#11', 'bb7~13'],
    aug: ['#5~b13', 'bb7~13'],
    majb5: ['b5~#11', 'bb7~13'],
  };
  const SEMITONES: Readonly<Record<string, number>> = {
    b7: 10, '7': 11, bb7: 9, b9: 1, '9': 2, '#9': 3, '11': 5, '#11': 6, b13: 8, '13': 9,
  };
  const LETTERS_UP: Readonly<Record<string, number>> = {
    b7: 6, '7': 6, bb7: 6, b9: 1, '9': 1, '#9': 1, '11': 3, '#11': 3, b13: 5, '13': 5,
  };

  it('spells, labels and orders every one of the 8640 chords, with no triple accidental', () => {
    let chords = 0;
    let withDouble = 0;
    for (const quality of PRACTICE_QUALITIES) {
      const overlaps = new Set<string>();
      for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
        const root = rootNameFor(pitchClass, quality);
        const names = new Set<string>();
        for (const seventh of SEVENTH_CHOICES)
          for (const ninth of NINTH_CHOICES)
            for (const eleventh of ELEVENTH_CHOICES)
              for (const thirteenth of THIRTEENTH_CHOICES) {
                const choices = { seventh, ninth, eleventh, thirteenth };
                const chord = buildExtendedChord(root, quality, choices);
                const where = `${chord.name} (${root} ${quality})`;
                chords++;
                names.add(chord.name);

                const chosen = Object.values(choices).filter((choice) => choice !== 'none').length;
                expect(chord.tones, where).toHaveLength(3 + chosen);
                expect(chord.name.startsWith(root), where).toBe(true);
                expect(chord.tones.slice(0, 3), where).toEqual(buildChord(root, quality).tones);

                const upper = chord.tones.slice(3);
                const ranks = upper.map((tone) =>
                  ['b7', '7', 'bb7'].includes(tone.degree) ? 0 : ['b9', '9', '#9'].includes(tone.degree) ? 1 : ['11', '#11'].includes(tone.degree) ? 2 : 3,
                );
                expect(ranks, where).toEqual([...ranks].sort());

                const rootPitchClass = (chord.tones[0] as ChordTone).pitchClass;
                for (const tone of upper) {
                  expect(tone.pitchClass, `${where} ${tone.degree}`).toBe(pitchClassOf(rootPitchClass + (SEMITONES[tone.degree] as number)));
                  expect(tone.note, `${where} ${tone.degree}`).toMatch(/^[A-G](#{0,2}|b{0,2})$/);
                  expect(spelledPitchClass(tone.note), `${where} ${tone.degree}`).toBe(tone.pitchClass);
                  const letter =
                    NATURAL_LETTERS[(NATURAL_LETTERS.indexOf(root[0] as (typeof NATURAL_LETTERS)[number]) + (LETTERS_UP[tone.degree] as number)) % 7];
                  expect(tone.note[0], `${where} ${tone.degree}`).toBe(letter);
                }
                if (chord.tones.some((tone) => tone.note.length > 2)) withDouble++;

                chord.tones.forEach((tone, index) => {
                  const first = chord.tones.findIndex((other) => other.pitchClass === tone.pitchClass);
                  if (first !== index) overlaps.add(`${(chord.tones[first] as ChordTone).degree}~${tone.degree}`);
                });
              }
        expect(names.size, `${root} ${quality}: every combination has its own name`).toBe(144);
      }
      expect([...overlaps].sort(), `${quality}: repeated pitch classes`).toEqual([...DOCUMENTED_OVERLAPS[quality]].sort());
    }
    expect(chords).toBe(8640);
    expect(withDouble).toBe(2448);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/core/extensions.test.ts`
Expected: FAIL, the suite does not load: `Cannot find module './extensions' imported from .../src/core/extensions.test.ts` (0 tests run).

- [ ] **Step 3: Write the implementation**

Create `src/core/extensions.ts`:

```ts
import { ChordTone } from './chords';
import { buildChord } from './harmony';
import { PitchClass, pitchClassOf, preferredNoteName, spellOnLetter } from './notes';
import { PracticeQuality } from './practice';

export type SeventhChoice = 'none' | 'minor' | 'major' | 'diminished'; // b7, 7, bb7
export type NinthChoice = 'none' | 'flat' | 'natural' | 'sharp'; // b9, 9, #9
export type EleventhChoice = 'none' | 'natural' | 'sharp'; // 11, #11
export type ThirteenthChoice = 'none' | 'flat' | 'natural'; // b13, 13

export interface Extensions {
  readonly seventh: SeventhChoice;
  readonly ninth: NinthChoice;
  readonly eleventh: EleventhChoice;
  readonly thirteenth: ThirteenthChoice;
}

export const NO_EXTENSIONS: Extensions = {
  seventh: 'none',
  ninth: 'none',
  eleventh: 'none',
  thirteenth: 'none',
};

/** Every choice of each extension, in the order a selector lists them (`none` first). */
export const SEVENTH_CHOICES: readonly SeventhChoice[] = ['none', 'minor', 'major', 'diminished'];
export const NINTH_CHOICES: readonly NinthChoice[] = ['none', 'flat', 'natural', 'sharp'];
export const ELEVENTH_CHOICES: readonly EleventhChoice[] = ['none', 'natural', 'sharp'];
export const THIRTEENTH_CHOICES: readonly ThirteenthChoice[] = ['none', 'flat', 'natural'];

export interface ExtendedChord {
  /** Spelled root plus the base and extension symbols, e.g. "Cmaj7(9,#11)". */
  readonly name: string;
  /** Root, third, fifth, then the chosen 7th, 9th, 11th and 13th, in that order. */
  readonly tones: readonly ChordTone[];
}

export type ExtensionWarning = 'natural-11-over-major-third';

interface ExtensionSpec {
  readonly degree: string;
  readonly semitones: number;
  readonly interval: string;
}

type Chosen<T extends string> = Exclude<T, 'none'>;

const SEVENTHS: Readonly<Record<Chosen<SeventhChoice>, ExtensionSpec>> = {
  minor: { degree: 'b7', semitones: 10, interval: 'm7' },
  major: { degree: '7', semitones: 11, interval: 'M7' },
  diminished: { degree: 'bb7', semitones: 9, interval: 'dis7' },
};

const NINTHS: Readonly<Record<Chosen<NinthChoice>, ExtensionSpec>> = {
  flat: { degree: 'b9', semitones: 1, interval: 'm9' },
  natural: { degree: '9', semitones: 2, interval: 'M9' },
  sharp: { degree: '#9', semitones: 3, interval: 'aug9' },
};

const ELEVENTHS: Readonly<Record<Chosen<EleventhChoice>, ExtensionSpec>> = {
  natural: { degree: '11', semitones: 5, interval: 'J11' },
  sharp: { degree: '#11', semitones: 6, interval: 'aug11' },
};

const THIRTEENTHS: Readonly<Record<Chosen<ThirteenthChoice>, ExtensionSpec>> = {
  flat: { degree: 'b13', semitones: 8, interval: 'm13' },
  natural: { degree: '13', semitones: 9, interval: 'M13' },
};

/** Letters above the root letter: a 7th is a seventh (6 letters up), a 9th a second (1), an 11th a fourth (3), a 13th a sixth (5). */
const SEVENTH_LETTERS = 6;
const NINTH_LETTERS = 1;
const ELEVENTH_LETTERS = 3;
const THIRTEENTH_LETTERS = 5;

/** Suffix after the root for each base type and seventh choice (the first column is the base type alone). */
const BASE_SUFFIX: Readonly<Record<PracticeQuality, Readonly<Record<SeventhChoice, string>>>> = {
  maj: { none: '', minor: '7', major: 'maj7', diminished: '7(bb7)' },
  min: { none: 'm', minor: 'm7', major: 'm(maj7)', diminished: 'm(bb7)' },
  dim: { none: 'dim', minor: 'm7(b5)', major: 'dim(maj7)', diminished: 'dim7' },
  aug: { none: 'aug', minor: 'aug7', major: 'aug(maj7)', diminished: 'aug(bb7)' },
  majb5: { none: '(b5)', minor: '7(b5)', major: 'maj7(b5)', diminished: '(b5)(bb7)' },
};

function extensionTone(root: string, rootPitchClass: PitchClass, letters: number, spec: ExtensionSpec): ChordTone {
  const pitchClass = pitchClassOf(rootPitchClass + spec.semitones);
  return {
    note: spellOnLetter(root, letters, pitchClass, 2) ?? preferredNoteName(pitchClass),
    pitchClass,
    degree: spec.degree,
    interval: spec.interval,
  };
}

/** The chord name: root, base type with the seventh, then the 9th, 11th and 13th between parentheses. */
function chordName(root: string, quality: PracticeQuality, extensions: Extensions, upper: readonly ChordTone[]): string {
  const base = root + BASE_SUFFIX[quality][extensions.seventh];
  if (upper.length === 0) return base;
  const prefix = extensions.seventh === 'none' ? 'add' : '';
  return `${base}(${upper.map((tone) => prefix + tone.degree).join(',')})`;
}

/**
 * A triad of the five Practice types plus the chosen extensions. The extension tones come after the fifth in the
 * order 7th, 9th, 11th, 13th and are spelled by letter from the root (a 9th is a second above the root letter, an
 * 11th a fourth, a 13th a sixth), so double accidentals can appear. A pitch class may repeat (`#9` over a minor
 * third, `#11` over a flat fifth, `b13` over a sharp fifth, `bb7` with `13`); each tone keeps its own spelling.
 */
export function buildExtendedChord(root: string, quality: PracticeQuality, extensions: Extensions): ExtendedChord {
  const triad = buildChord(root, quality);
  const seventh = extensions.seventh === 'none' ? [] : [SEVENTHS[extensions.seventh]];
  const ninth = extensions.ninth === 'none' ? [] : [NINTHS[extensions.ninth]];
  const eleventh = extensions.eleventh === 'none' ? [] : [ELEVENTHS[extensions.eleventh]];
  const thirteenth = extensions.thirteenth === 'none' ? [] : [THIRTEENTHS[extensions.thirteenth]];
  const make = (specs: readonly ExtensionSpec[], letters: number): ChordTone[] =>
    specs.map((spec) => extensionTone(root, triad.rootPitchClass, letters, spec));
  const upper = [
    ...make(ninth, NINTH_LETTERS),
    ...make(eleventh, ELEVENTH_LETTERS),
    ...make(thirteenth, THIRTEENTH_LETTERS),
  ];
  return {
    name: chordName(root, quality, extensions, upper),
    tones: [...triad.tones, ...make(seventh, SEVENTH_LETTERS), ...upper],
  };
}

const MAJOR_THIRD_QUALITIES: readonly PracticeQuality[] = ['maj', 'aug', 'majb5'];

/** Clashes of the chosen extensions with the base type; empty when nothing clashes. */
export function extensionWarnings(quality: PracticeQuality, extensions: Extensions): readonly ExtensionWarning[] {
  return extensions.eleventh === 'natural' && MAJOR_THIRD_QUALITIES.includes(quality)
    ? ['natural-11-over-major-third']
    : [];
}

/** The tones with one entry per pitch class (the first one wins), so a fretboard draws one dot per position. */
export function distinctPitchTones(tones: readonly ChordTone[]): readonly ChordTone[] {
  return tones.filter((tone, index) => tones.findIndex((other) => other.pitchClass === tone.pitchClass) === index);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/core/extensions.test.ts`
Expected: PASS (48 tests).

- [ ] **Step 5: Verify the whole project**

Run: `npx tsc --noEmit` (expected: no output), `npm test` (expected: 28 files, 794 tests pass) and `npm run build` (expected: ok).

- [ ] **Step 6: Commit**

```bash
git add src/core/extensions.ts src/core/extensions.test.ts
git commit -m "feat: add chord extensions to the core"
```

---

### Task 2: The `ChordBuilder` component, its Spanish copy and the `ToneList` key

**Files:**
- Create: `src/ui/builderText.ts`, `src/ui/ChordBuilder.tsx`
- Modify: `src/ui/ToneList.tsx` (one line), `src/app/styles.css` (append)
- Test: `src/ui/ChordBuilder.test.tsx` (new), `src/ui/ToneList.test.tsx`

**Interfaces:**
- Consumes (Task 1): `Extensions`, `NO_EXTENSIONS`, the four `*_CHOICES` lists and `*Choice` types, `ExtensionWarning`, `buildExtendedChord`, `extensionWarnings`, `distinctPitchTones`. Existing: `rootNameFor`, `PRACTICE_QUALITIES`, `PracticeQuality`, `PitchClass`, `ToneList({ name, tones })`, `Fretboard({ fretCount, highlights })`, `computeChordHighlights(tones, mode, fretCount)`, `DisplayMode`, `QUALITY_NAMES`, `capitalize` (`src/ui/practiceText.ts`).
- Produces: `ChordBuilder({ labelMode: DisplayMode; fretCount: 12 | 24 })` (exported from `src/ui/ChordBuilder.tsx`; local state root pitch class `0`, base type `maj`, `NO_EXTENSIONS`). It renders `section.chord-builder` (`aria-label="Constructor de acordes"`), six labelled selectors (ids `builder-root-select`, `builder-quality-select`, `builder-seventh-select`, `builder-ninth-select`, `builder-eleventh-select`, `builder-thirteenth-select`), `h2.builder-name`, the `ToneList`, one `p.builder-warning` per warning and the `Fretboard`. `src/ui/builderText.ts` exports `SEVENTH_TEXT`, `NINTH_TEXT`, `ELEVENTH_TEXT`, `THIRTEENTH_TEXT` (records from choice to Spanish text) and `WARNING_TEXT`. Task 3 mounts `ChordBuilder` in `App`.

- [ ] **Step 1: Write the failing tests**

Create `src/ui/ChordBuilder.test.tsx` (the dot counts 21 and 39 are the positions of C, E and G on the neck: 6 + 8 + 7 on 12 frets and 12 + 14 + 13 on 24):

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChordBuilder } from './ChordBuilder';

afterEach(cleanup);

type Mode = 'names' | 'degrees' | 'intervals';

const renderBuilder = (labelMode: Mode = 'names', fretCount: 12 | 24 = 12) =>
  render(<ChordBuilder labelMode={labelMode} fretCount={fretCount} />);

const texts = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(selector)].map((node) => node.textContent);
const dotLabels = (container: HTMLElement, selector = '.note-dot text') => new Set(texts(container, selector));
const optionTexts = (select: HTMLElement) => [...select.querySelectorAll('option')].map((option) => option.textContent);
const pick = (getByLabelText: (label: string) => HTMLElement, label: string, value: string) =>
  fireEvent.change(getByLabelText(label), { target: { value } });
const warnings = (container: HTMLElement) => texts(container, '.builder-warning');

/** Positions of C, E and G on the neck: 6 + 8 + 7 on 12 frets, 12 + 14 + 13 on 24. */
const DEFAULT_DOTS_12 = 21;
const DEFAULT_DOTS_24 = 39;
const NATURAL_11_WARNING = 'La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.';

describe('ChordBuilder', () => {
  it('starts with C major: its name as a heading, three tones, no warning and no extension chosen', () => {
    const { container, getByLabelText, getByRole } = renderBuilder();
    expect((getByLabelText('Raíz') as HTMLSelectElement).value).toBe('0');
    expect((getByLabelText('Tipo base') as HTMLSelectElement).value).toBe('maj');
    for (const label of ['Séptima', 'Novena', 'Oncena', 'Trecena']) {
      expect((getByLabelText(label) as HTMLSelectElement).value, label).toBe('none');
    }
    expect(getByRole('heading', { name: 'C' })).toBeTruthy();
    expect(texts(container, '.tone-note')).toEqual(['C', 'E', 'G']);
    expect(texts(container, '.tone-degree')).toEqual(['1', '3', '5']);
    expect(texts(container, '.tone-interval')).toEqual(['J1', 'M3', 'J5']);
    expect(getByLabelText('Notas de C')).toBeTruthy();
    expect(warnings(container)).toEqual([]);
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G']));
    expect(container.querySelectorAll('.note-dot')).toHaveLength(DEFAULT_DOTS_12);
  });

  it('offers the base types and every extension choice in Spanish', () => {
    const { getByLabelText } = renderBuilder();
    expect(optionTexts(getByLabelText('Tipo base'))).toEqual([
      'Mayor',
      'Menor',
      'Disminuido',
      'Aumentado',
      'Mayor con 5.ª bemol',
    ]);
    expect(optionTexts(getByLabelText('Séptima'))).toEqual(['Ninguna', 'Menor (b7)', 'Mayor (7)', 'Disminuida (bb7)']);
    expect(optionTexts(getByLabelText('Novena'))).toEqual(['Ninguna', 'Bemol (b9)', 'Natural (9)', 'Sostenida (#9)']);
    expect(optionTexts(getByLabelText('Oncena'))).toEqual(['Ninguna', 'Natural (11)', 'Sostenida (#11)']);
    expect(optionTexts(getByLabelText('Trecena'))).toEqual(['Ninguna', 'Bemol (b13)', 'Natural (13)']);
    expect([...(getByLabelText('Séptima') as HTMLSelectElement).options].map((option) => option.value)).toEqual([
      'none',
      'minor',
      'major',
      'diminished',
    ]);
  });

  it('spells the root options with the Practice spelling of the chosen base type and keeps the pitch class', () => {
    const { container, getByLabelText } = renderBuilder();
    const root = getByLabelText('Raíz') as HTMLSelectElement;
    expect([...root.options].map((option) => option.value)).toEqual(Array.from({ length: 12 }, (_, pc) => String(pc)));
    expect(optionTexts(root)).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
    pick(getByLabelText, 'Raíz', '1');
    expect(texts(container, '.builder-name')).toEqual(['Db']);
    pick(getByLabelText, 'Tipo base', 'min');
    expect(root.value).toBe('1');
    expect(optionTexts(root)).toEqual(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']);
    expect(texts(container, '.builder-name')).toEqual(['C#m']);
    expect(texts(container, '.tone-note')).toEqual(['C#', 'E', 'G#']);
  });

  it('updates the heading, the tone list and the fretboard labels when the selectors change', () => {
    const { container, getByLabelText } = renderBuilder();
    pick(getByLabelText, 'Séptima', 'major');
    expect(texts(container, '.builder-name')).toEqual(['Cmaj7']);
    expect(texts(container, '.tone-note')).toEqual(['C', 'E', 'G', 'B']);
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G', 'B']));
    pick(getByLabelText, 'Novena', 'natural');
    pick(getByLabelText, 'Oncena', 'sharp');
    expect(texts(container, '.builder-name')).toEqual(['Cmaj7(9,#11)']);
    expect(texts(container, '.tone-note')).toEqual(['C', 'E', 'G', 'B', 'D', 'F#']);
    expect(texts(container, '.tone-degree')).toEqual(['1', '3', '5', '7', '9', '#11']);
    expect(texts(container, '.tone-interval')).toEqual(['J1', 'M3', 'J5', 'M7', 'M9', 'aug11']);
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G', 'B', 'D', 'F#']));
    expect(getByLabelText('Notas de Cmaj7(9,#11)')).toBeTruthy();
    pick(getByLabelText, 'Séptima', 'none');
    pick(getByLabelText, 'Oncena', 'none');
    pick(getByLabelText, 'Trecena', 'natural');
    expect(texts(container, '.builder-name')).toEqual(['C(add9,add13)']);
    pick(getByLabelText, 'Tipo base', 'dim');
    pick(getByLabelText, 'Séptima', 'diminished');
    expect(texts(container, '.builder-name')).toEqual(['Cdim7(9,13)']);
    expect(texts(container, '.tone-note')).toEqual(['C', 'Eb', 'Gb', 'Bbb', 'D', 'A']);
  });

  it('shows the warning only for the natural 11th over a major third', () => {
    const { container, getByLabelText } = renderBuilder();
    pick(getByLabelText, 'Oncena', 'natural');
    expect(warnings(container)).toEqual([NATURAL_11_WARNING]);
    pick(getByLabelText, 'Séptima', 'minor');
    expect(warnings(container)).toEqual([NATURAL_11_WARNING]);
    pick(getByLabelText, 'Oncena', 'sharp');
    expect(warnings(container)).toEqual([]);
    pick(getByLabelText, 'Oncena', 'natural');
    for (const [quality, shown] of [
      ['min', false],
      ['dim', false],
      ['aug', true],
      ['majb5', true],
      ['maj', true],
    ] as const) {
      pick(getByLabelText, 'Tipo base', quality);
      expect(warnings(container), quality).toEqual(shown ? [NATURAL_11_WARNING] : []);
    }
    pick(getByLabelText, 'Oncena', 'none');
    expect(warnings(container)).toEqual([]);
  });

  it('labels the dots by degree or interval and keeps the chord root in the root colour', () => {
    const degrees = renderBuilder('degrees');
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5']));
    pick(degrees.getByLabelText, 'Séptima', 'minor');
    pick(degrees.getByLabelText, 'Novena', 'flat');
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5', 'b7', 'b9']));
    expect(dotLabels(degrees.container, '.note-dot.root text')).toEqual(new Set(['1']));
    cleanup();
    const intervals = renderBuilder('intervals');
    pick(intervals.getByLabelText, 'Raíz', '7');
    pick(intervals.getByLabelText, 'Trecena', 'natural');
    expect(dotLabels(intervals.container)).toEqual(new Set(['J1', 'M3', 'J5', 'M13']));
    expect(dotLabels(intervals.container, '.note-dot.root text')).toEqual(new Set(['J1']));
    cleanup();
    const names = renderBuilder('names');
    pick(names.getByLabelText, 'Raíz', '2');
    pick(names.getByLabelText, 'Séptima', 'minor');
    expect(dotLabels(names.container)).toEqual(new Set(['D', 'F#', 'A', 'C']));
    expect(dotLabels(names.container, '.note-dot.root text')).toEqual(new Set(['D']));
    expect(names.container.querySelectorAll('.note-dot.root')).toHaveLength(
      [...names.container.querySelectorAll('.note-dot text')].filter((node) => node.textContent === 'D').length,
    );
  });

  it('follows the fret count: more positions on 24 frets than on 12', () => {
    const { container, rerender } = renderBuilder('names', 12);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(DEFAULT_DOTS_12);
    rerender(<ChordBuilder labelMode="names" fretCount={24} />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(DEFAULT_DOTS_24);
  });

  it('lists both tones that share a pitch class but draws one dot per position, with no duplicate keys', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container, getByLabelText } = renderBuilder();
      pick(getByLabelText, 'Tipo base', 'min');
      const minorDots = container.querySelectorAll('.note-dot').length;
      pick(getByLabelText, 'Novena', 'sharp'); // D# sounds as the Eb of the minor third
      expect(texts(container, '.builder-name')).toEqual(['Cm(add#9)']);
      expect(texts(container, '.tone-note')).toEqual(['C', 'Eb', 'G', 'D#']);
      expect(dotLabels(container)).toEqual(new Set(['C', 'Eb', 'G']));
      expect(container.querySelectorAll('.note-dot')).toHaveLength(minorDots);
      pick(getByLabelText, 'Tipo base', 'dim');
      pick(getByLabelText, 'Séptima', 'diminished');
      pick(getByLabelText, 'Trecena', 'natural'); // Bbb and A sound the same
      expect(texts(container, '.tone-note')).toEqual(['C', 'Eb', 'Gb', 'Bbb', 'D#', 'A']);
      expect(dotLabels(container)).toEqual(new Set(['C', 'Eb', 'Gb', 'Bbb']));
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it('draws only the fretboard, with no click targets and no shape tags', () => {
    const { container } = renderBuilder();
    expect(container.querySelectorAll('.fretboard')).toHaveLength(1);
    expect(container.querySelectorAll('.fretboard .hit')).toHaveLength(0);
    expect(container.querySelectorAll('.shape-tag, .shape-outline')).toHaveLength(0);
  });
});
```

In `src/ui/ToneList.test.tsx`, replace:

```tsx
import { afterEach, describe, expect, it } from 'vitest';
import { buildChord } from '../core/harmony';
```

with:

```tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NO_EXTENSIONS, buildExtendedChord } from '../core/extensions';
import { buildChord } from '../core/harmony';
```

and replace the last two lines of the file (the closing of the existing test and of the `describe`):

```tsx
  });
});
```

with:

```tsx
  });

  it('renders every tone, one row each, when two tones share a pitch class', () => {
    const chord = buildExtendedChord('C', 'min', { ...NO_EXTENSIONS, ninth: 'sharp' }); // Eb and D# are the same key
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container } = render(<ToneList name={chord.name} tones={chord.tones} />);
      const rows = [...container.querySelectorAll('.chord-tone')];
      expect(rows.map((r) => r.querySelector('.tone-note')?.textContent)).toEqual(['C', 'Eb', 'G', 'D#']);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/ui/ToneList.test.tsx src/ui/ChordBuilder.test.tsx`
Expected: FAIL, 2 failed suites or tests: `src/ui/ChordBuilder.test.tsx` does not load (`Failed to resolve import "./ChordBuilder" from "src/ui/ChordBuilder.test.tsx"`) and `src/ui/ToneList.test.tsx` 1 failed | 1 passed (`expected "error" to not be called at all, but actually been called 1 times`: React's duplicate key warning).

- [ ] **Step 3: Write the implementation**

In `src/ui/ToneList.tsx`, replace:

```tsx
        <li key={tone.pitchClass} className="chord-tone">
```

with:

```tsx
        <li key={tone.degree} className="chord-tone">
```

Create `src/ui/builderText.ts`:

```ts
import {
  EleventhChoice,
  ExtensionWarning,
  NinthChoice,
  SeventhChoice,
  ThirteenthChoice,
} from '../core/extensions';

/** Option texts of the chord builder selectors, one entry per choice (`none` first). */
export const SEVENTH_TEXT: Readonly<Record<SeventhChoice, string>> = {
  none: 'Ninguna',
  minor: 'Menor (b7)',
  major: 'Mayor (7)',
  diminished: 'Disminuida (bb7)',
};

export const NINTH_TEXT: Readonly<Record<NinthChoice, string>> = {
  none: 'Ninguna',
  flat: 'Bemol (b9)',
  natural: 'Natural (9)',
  sharp: 'Sostenida (#9)',
};

export const ELEVENTH_TEXT: Readonly<Record<EleventhChoice, string>> = {
  none: 'Ninguna',
  natural: 'Natural (11)',
  sharp: 'Sostenida (#11)',
};

export const THIRTEENTH_TEXT: Readonly<Record<ThirteenthChoice, string>> = {
  none: 'Ninguna',
  flat: 'Bemol (b13)',
  natural: 'Natural (13)',
};

export const WARNING_TEXT: Readonly<Record<ExtensionWarning, string>> = {
  'natural-11-over-major-third':
    'La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.',
};
```

Create `src/ui/ChordBuilder.tsx`:

```tsx
import { useMemo, useState } from 'react';
import {
  ELEVENTH_CHOICES,
  EleventhChoice,
  Extensions,
  NINTH_CHOICES,
  NO_EXTENSIONS,
  NinthChoice,
  SEVENTH_CHOICES,
  SeventhChoice,
  THIRTEENTH_CHOICES,
  ThirteenthChoice,
  buildExtendedChord,
  distinctPitchTones,
  extensionWarnings,
} from '../core/extensions';
import { PitchClass } from '../core/notes';
import { PRACTICE_QUALITIES, PracticeQuality, rootNameFor } from '../core/practice';
import { ELEVENTH_TEXT, NINTH_TEXT, SEVENTH_TEXT, THIRTEENTH_TEXT, WARNING_TEXT } from './builderText';
import { Fretboard } from './Fretboard';
import { DisplayMode, computeChordHighlights } from './highlights';
import { QUALITY_NAMES, capitalize } from './practiceText';
import { ToneList } from './ToneList';

const ROOTS: readonly PitchClass[] = Array.from({ length: 12 }, (_, pitchClass) => pitchClass);

export interface ChordBuilderProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

interface ChoiceSelectProps<T extends string> {
  id: string;
  label: string;
  value: T;
  choices: readonly T[];
  texts: Readonly<Record<T, string>>;
  onChange: (choice: T) => void;
}

function ChoiceSelect<T extends string>({ id, label, value, choices, texts, onChange }: ChoiceSelectProps<T>) {
  return (
    <div className="control">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)}>
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {texts[choice]}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Free chord builder: a root, a base type and the 7th, 9th, 11th and 13th, drawn everywhere on the neck. */
export function ChordBuilder({ labelMode, fretCount }: ChordBuilderProps) {
  const [root, setRoot] = useState<PitchClass>(0);
  const [quality, setQuality] = useState<PracticeQuality>('maj');
  const [extensions, setExtensions] = useState<Extensions>(NO_EXTENSIONS);

  const chord = useMemo(
    () => buildExtendedChord(rootNameFor(root, quality), quality, extensions),
    [root, quality, extensions],
  );
  const warnings = extensionWarnings(quality, extensions);
  // A pitch class shared by two tones (for example `#9` over a minor third) is one key on the neck: draw one dot.
  const highlights = useMemo(
    () => computeChordHighlights(distinctPitchTones(chord.tones), labelMode, fretCount),
    [chord, labelMode, fretCount],
  );

  return (
    <section className="chord-builder" aria-label="Constructor de acordes">
      <div className="controls">
        <div className="control">
          <label htmlFor="builder-root-select">Raíz</label>
          <select
            id="builder-root-select"
            value={root}
            onChange={(event) => setRoot(Number(event.target.value))}
          >
            {ROOTS.map((pitchClass) => (
              <option key={pitchClass} value={pitchClass}>
                {rootNameFor(pitchClass, quality)}
              </option>
            ))}
          </select>
        </div>
        <div className="control">
          <label htmlFor="builder-quality-select">Tipo base</label>
          <select
            id="builder-quality-select"
            value={quality}
            onChange={(event) => setQuality(event.target.value as PracticeQuality)}
          >
            {PRACTICE_QUALITIES.map((option) => (
              <option key={option} value={option}>
                {capitalize(QUALITY_NAMES[option])}
              </option>
            ))}
          </select>
        </div>
        <ChoiceSelect<SeventhChoice>
          id="builder-seventh-select"
          label="Séptima"
          value={extensions.seventh}
          choices={SEVENTH_CHOICES}
          texts={SEVENTH_TEXT}
          onChange={(seventh) => setExtensions((previous) => ({ ...previous, seventh }))}
        />
        <ChoiceSelect<NinthChoice>
          id="builder-ninth-select"
          label="Novena"
          value={extensions.ninth}
          choices={NINTH_CHOICES}
          texts={NINTH_TEXT}
          onChange={(ninth) => setExtensions((previous) => ({ ...previous, ninth }))}
        />
        <ChoiceSelect<EleventhChoice>
          id="builder-eleventh-select"
          label="Oncena"
          value={extensions.eleventh}
          choices={ELEVENTH_CHOICES}
          texts={ELEVENTH_TEXT}
          onChange={(eleventh) => setExtensions((previous) => ({ ...previous, eleventh }))}
        />
        <ChoiceSelect<ThirteenthChoice>
          id="builder-thirteenth-select"
          label="Trecena"
          value={extensions.thirteenth}
          choices={THIRTEENTH_CHOICES}
          texts={THIRTEENTH_TEXT}
          onChange={(thirteenth) => setExtensions((previous) => ({ ...previous, thirteenth }))}
        />
      </div>

      <h2 className="builder-name">{chord.name}</h2>
      <ToneList name={chord.name} tones={chord.tones} />
      {warnings.map((warning) => (
        <p key={warning} className="builder-warning">
          {WARNING_TEXT[warning]}
        </p>
      ))}

      <Fretboard fretCount={fretCount} highlights={highlights} />
    </section>
  );
}
```

Append to the end of `src/app/styles.css` (use the Edit tool, anchoring on the last rule `.triad-empty { margin: 0; color: var(--muted); }`):

```css
.chord-builder { display: grid; gap: 16px; }
.chord-builder .controls { margin-bottom: 0; }
.chord-builder .chord-tones { margin: 0; }
.builder-name { margin: 0; font-size: 2.2rem; font-weight: 700; }
.builder-warning { margin: 0; color: var(--gold); }
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/ui/ToneList.test.tsx src/ui/ChordBuilder.test.tsx`
Expected: PASS (2 + 9 tests).

- [ ] **Step 5: Verify the whole project**

Run: `npx tsc --noEmit` (expected: no output), `npm test` (expected: 29 files, 804 tests pass) and `npm run build` (expected: ok).

- [ ] **Step 6: Commit**

```bash
git add src/ui/builderText.ts src/ui/ChordBuilder.tsx src/ui/ChordBuilder.test.tsx src/ui/ToneList.tsx src/ui/ToneList.test.tsx src/app/styles.css
git commit -m "feat: add the chord builder component"
```

---

### Task 3: The sixth tab in `App` and the Spanish guard

**Files:**
- Modify: `src/app/App.tsx`, `src/app/styles.css` (one line)
- Test: `src/app/App.test.tsx`, `src/app/spanish.test.tsx`

**Interfaces:**
- Consumes (Task 2): `ChordBuilder({ labelMode, fretCount })`. Existing: `App` state `mode: DisplayMode`, `fretCount: 12 | 24`, `LabelModeControl`, `FretCountControl`.
- Produces: a sixth tab `Constructor de acordes` after `Tríadas`; the label-mode control shows on it; the component is unmounted when the tab is left, so its state resets. No other tab changes.

- [ ] **Step 1: Write the failing tests**

In `src/app/App.test.tsx`, replace:

```tsx
    expect(getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Notas y escalas',
      'Detector de acordes',
      'Explorador de tonalidad',
      'Práctica',
      'Tríadas',
    ]);
```

with:

```tsx
    expect(getAllByRole('tab').map((tab) => tab.textContent).slice(0, 5)).toEqual([
      'Notas y escalas',
      'Detector de acordes',
      'Explorador de tonalidad',
      'Práctica',
      'Tríadas',
    ]);
```

and append at the end of the file (after the last `});`, with a blank line before):

```tsx
describe('App chord builder', () => {
  it('adds "Constructor de acordes" as the sixth tab, after "Tríadas"', () => {
    const { getAllByRole } = render(<App />);
    expect(getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Notas y escalas',
      'Detector de acordes',
      'Explorador de tonalidad',
      'Práctica',
      'Tríadas',
      'Constructor de acordes',
    ]);
  });

  it('opens the builder with C major and the shared label and fret controls', () => {
    const { container, getByRole, getByLabelText, queryByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    expect(getByRole('tab', { name: 'Constructor de acordes' }).getAttribute('aria-selected')).toBe('true');
    expect(getByRole('heading', { name: 'C' })).toBeTruthy();
    expect(
      [...container.querySelectorAll('.tone-note')].map((tone) => tone.textContent),
    ).toEqual(['C', 'E', 'G']);
    for (const label of ['Raíz', 'Tipo base', 'Séptima', 'Novena', 'Oncena', 'Trecena', 'Etiquetas', 'Trastes']) {
      expect(getByLabelText(label), label).toBeTruthy();
    }
    expect(queryByLabelText('Nota raíz')).toBeNull();
    expect(container.querySelectorAll('.fretboard .hit')).toHaveLength(0);
  });

  it('draws the chord chosen in the builder and follows the label mode and the fret count of the app', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.change(getByLabelText('Séptima'), { target: { value: 'minor' } });
    fireEvent.change(getByLabelText('Novena'), { target: { value: 'flat' } });
    const labels = () =>
      new Set([...container.querySelectorAll('.note-dot text')].map((t) => t.textContent));
    expect(labels()).toEqual(new Set(['C', 'E', 'G', 'Bb', 'Db']));
    fireEvent.change(getByLabelText('Etiquetas'), { target: { value: 'degrees' } });
    expect(labels()).toEqual(new Set(['1', '3', '5', 'b7', 'b9']));
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
    fireEvent.change(getByLabelText('Trastes'), { target: { value: '24' } });
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect((getByLabelText('Etiquetas') as HTMLSelectElement).value).toBe('degrees');
    expect((getByLabelText('Trastes') as HTMLSelectElement).value).toBe('24');
  });

  it('resets the root, the base type and the extensions when the tab is left', () => {
    const { getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '2' } });
    fireEvent.change(getByLabelText('Tipo base'), { target: { value: 'min' } });
    fireEvent.change(getByLabelText('Séptima'), { target: { value: 'minor' } });
    expect(getByRole('heading', { name: 'Dm7' })).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    expect((getByLabelText('Raíz') as HTMLSelectElement).value).toBe('0');
    expect((getByLabelText('Tipo base') as HTMLSelectElement).value).toBe('maj');
    expect((getByLabelText('Séptima') as HTMLSelectElement).value).toBe('none');
    expect(getByRole('heading', { name: 'C' })).toBeTruthy();
  });

  it('leaves the other tabs as they were', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expect(container.querySelectorAll('.chord-builder, .builder-name, .builder-warning')).toHaveLength(0);
    expect(getByLabelText('Cuerda 5 (A), traste 3')).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    expect(container.querySelectorAll('.shape-tag')).toHaveLength(3);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(getByLabelText('Nota raíz')).toBeTruthy();
    expect(container.querySelectorAll('.chord-builder')).toHaveLength(0);
  });
});
```

In `src/app/spanish.test.tsx`, insert before the line `const OLD_ENGLISH = [` (so after the `describe('the triad explorer tab is in Spanish', ...)` block):

```tsx
describe('the chord builder tab is in Spanish', () => {
  it('has no English words in the tab, for every base type, every extension choice, label mode and fret count', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    expectNoEnglish(container, 'builder tab (default)');
    const selectors: ReadonlyArray<readonly [string, readonly string[]]> = [
      ['Séptima', ['minor', 'major', 'diminished']],
      ['Novena', ['flat', 'natural', 'sharp']],
      ['Oncena', ['natural', 'sharp']],
      ['Trecena', ['flat', 'natural']],
    ];
    for (const fretCount of ['12', '24']) {
      fireEvent.change(getByLabelText('Trastes'), { target: { value: fretCount } });
      for (const mode of ['names', 'degrees', 'intervals']) {
        fireEvent.change(getByLabelText('Etiquetas'), { target: { value: mode } });
        for (const quality of ['maj', 'min', 'dim', 'aug', 'majb5']) {
          fireEvent.change(getByLabelText('Tipo base'), { target: { value: quality } });
          for (const [label, values] of selectors) {
            for (const value of values) {
              fireEvent.change(getByLabelText(label), { target: { value } });
              expectNoEnglish(container, `builder tab, ${fretCount} frets, ${mode}, ${quality}, ${label} ${value}`);
            }
            fireEvent.change(getByLabelText(label), { target: { value: 'none' } });
          }
        }
      }
    }
  });

  it('has no English words in the clash warning of the natural 11th', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.change(getByLabelText('Oncena'), { target: { value: 'natural' } });
    expect(container.querySelectorAll('.builder-warning')).toHaveLength(1);
    expectNoEnglish(container, 'builder tab (warning)');
  });
});
```

and in the `SPANISH` array, replace:

```tsx
  'Raíz', 'Tipo de acorde', 'Grupo de cuerdas', 'Cuerdas 6-5-4', 'Explorador de tríadas', 'Mayor con 5.ª bemol',
```

with:

```tsx
  'Raíz', 'Tipo de acorde', 'Grupo de cuerdas', 'Cuerdas 6-5-4', 'Explorador de tríadas', 'Mayor con 5.ª bemol',
  'Constructor de acordes', 'Tipo base', 'Séptima', 'Novena', 'Oncena', 'Trecena', 'Ninguna', 'Disminuida (bb7)',
  'Sostenida (#11)', 'Natural (13)', 'La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.',
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/app/App.test.tsx src/app/spanish.test.tsx`
Expected: FAIL, 7 failed | 164 passed (171): `src/app/App.test.tsx` 5 failed | 20 passed (25) (all five tests of `App chord builder`: the tab does not exist) and `src/app/spanish.test.tsx` 2 failed | 143 passed (145) (the two builder guard tests; the 11 new `it.each` Spanish strings already pass).

- [ ] **Step 3: Write the implementation**

In `src/app/App.tsx`:

Replace:

```tsx
import { Fretboard } from '../ui/Fretboard';
```

with:

```tsx
import { ChordBuilder } from '../ui/ChordBuilder';
import { Fretboard } from '../ui/Fretboard';
```

Replace:

```tsx
type Tab = 'notes' | 'chords' | 'key' | 'practice' | 'triads';
```

with:

```tsx
type Tab = 'notes' | 'chords' | 'key' | 'practice' | 'triads' | 'builder';
```

Replace:

```tsx
          Tríadas
        </button>
```

with:

```tsx
          Tríadas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'builder'}
          onClick={() => setTab('builder')}
        >
          Constructor de acordes
        </button>
```

Replace:

```tsx
        {(tab === 'key' || tab === 'practice' || tab === 'triads') && (
```

with:

```tsx
        {(tab === 'key' || tab === 'practice' || tab === 'triads' || tab === 'builder') && (
```

Replace:

```tsx
      {tab === 'triads' && <TriadExplorer labelMode={mode} fretCount={fretCount} />}
```

with:

```tsx
      {tab === 'triads' && <TriadExplorer labelMode={mode} fretCount={fretCount} />}

      {tab === 'builder' && <ChordBuilder labelMode={mode} fretCount={fretCount} />}
```

In `src/app/styles.css`, replace:

```css
.tabs { display: flex; gap: 8px; margin-bottom: 16px; }
```

with:

```css
.tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/app/App.test.tsx src/app/spanish.test.tsx`
Expected: PASS (25 + 145 tests).

- [ ] **Step 5: Verify the whole project**

Run: `npx tsc --noEmit` (expected: no output), `npm test` (expected: 29 files, 822 tests pass) and `npm run build` (expected: ok).

- [ ] **Step 6: Commit**

```bash
git add src/app/App.tsx src/app/App.test.tsx src/app/spanish.test.tsx src/app/styles.css
git commit -m "feat: add the chord builder tab"
```

---

### Task 4: Documentation and owner acceptance

**Files:**
- Modify: `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-20-chord-builder-design.md`, `docs/superpowers/plans/2026-10-20-chord-builder.md` (Progress log)

**Interfaces:**
- Consumes: the final suite numbers from Task 3 (29 files / 822 tests) and the commit hashes of Tasks 1-3.
- Produces: an up-to-date handoff for the next session. No code.

- [ ] **Step 1: Update `docs/superpowers/STATUS.md`**

`STATUS.md` has mixed line endings (CRLF in most lines); edit it with the Edit tool and do not rewrite the whole file. Each `old` text occurs exactly once; apply the replacements in this order.

1. Replace:

```text
updated 2026-10-20 on branch `feat/aug-dim-ideas` (the top of the branch stack
```

with:

```text
updated 2026-10-20 on branch `feat/chord-builder` (the top of the branch stack
```

2. Replace:

```text
Current state on `feat/aug-dim-ideas`: 27 test files, 746 tests pass (`feat/triad-explorer` had 720,
```

with:

```text
Current state on `feat/chord-builder`: 29 test files, 822 tests pass (`feat/aug-dim-ideas` had 746, `feat/triad-explorer` had 720,
```

3. Replace:

```text
| 9 | `feat/aug-dim-ideas` | (this branch) |
```

with:

```text
| 9 | `feat/aug-dim-ideas` | `6d5a965` |
```

4. Replace:

```text
| 27 / 746 |
```

with:

```text
| 27 / 746 |
| 10 | `feat/chord-builder` | (this branch) | The "Constructor de acordes" tab: pick a root, a base type (the five Práctica types) and a 7th, 9th, 11th and 13th with their alterations; the chord name, its notes with degree and interval, a warning for the natural 11th over a major third, and every position on the fretboard | 29 / 822 |
```

5. Replace:

```text
merge in stack order (1 -> 9) into `main`
```

with:

```text
merge in stack order (1 -> 10) into `main`
```

6. Replace:

```text
The three selectors reset when you leave the tab.
```

with:

```text
The three selectors reset when you leave the tab.
- **Constructor de acordes:** a free chord, no key needed. Pick a root (12 notes, spelled like Práctica for the chosen base type), a base type (the five Práctica types), a 7th (`Ninguna`, `Menor (b7)`, `Mayor (7)`, `Disminuida (bb7)`), a 9th (`b9`, `9`, `#9`), an 11th (`11`, `#11`) and a 13th (`b13`, `13`). It shows the chord name as a heading (`Cmaj7(9,#11)`, `C(add9)`; the 9th, 11th and 13th get `add` when there is no 7th), the tone list with note, degree and interval, a gold warning line for the natural 11th over a major third (`maj`, `aug`, `majb5`), and every position of the chord notes on the fretboard (the root in orange). It follows the global label mode and the 12/24 fret selector. Spelling is letter-faithful, so double accidentals appear (`Bbb`, `C##`). When two tones are the same key (for example `#9` over a minor third) the list shows both and the board draws one dot with the label of the earlier tone. The selectors reset when you leave the tab. The logic lives in `src/core/extensions.ts`.
```

7. Replace:

```text
(section 9 holds the amendments made while planning).
```

with:

```text
(section 9 holds the amendments made while planning), `chord-builder-design` (approved 2026-10-20, implemented on `feat/chord-builder`; section 9 holds the findings made while planning).
```

8. Replace:

```text
`triad-explorer`, `aug-dim-ideas`. Each ends
```

with:

```text
`triad-explorer`, `aug-dim-ideas`, `chord-builder`. Each ends
```

9. Replace:

```text
look at all five tabs (including "Tríadas")
```

with:

```text
look at all six tabs (including "Tríadas" and "Constructor de acordes")
```

10. Replace:

```text
then answer questions 20-25 in section 9.
```

with:

```text
then answer questions 20-25 in section 9.
9. Run `npm run dev`, open "Constructor de acordes" and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-chord-builder.md` (names, spellings, warning, Spanish copy), then answer questions 28-33 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
```

11. Replace:

```text
integrate the nine branches into `main`
```

with:

```text
integrate the ten branches into `main`
```

12. Replace:

```text
2. Chord extension builder: 7th, maj7, aug, dis, 9, 11, 13 on any chord, with the 11th clash warning (listed as piece 3 in the key-harmony spec).
```

with:

```text
2. Done: the chord extension builder is implemented on `feat/chord-builder` (the "Constructor de acordes" tab); only the owner's check is pending (A.9).
```

13. Replace:

```text
Keep them as separate ideas, or add a note such as "suena igual que ..." to each reason?
```

with:

```text
Keep them as separate ideas, or add a note such as "suena igual que ..." to each reason?
28. Chord builder, names: the name rule is deterministic but wordy (`Cmaj7(9)` instead of `Cmaj9`, `C7(9)` instead of `C9`, `C(add9)`, `Db(addb9)`, `C7(bb7)(13)`). Do you want the usual shortcuts for the common cases?
29. Chord builder, diminished 7th on any base: it is allowed everywhere (`C7(bb7)`, `Cm(bb7)`, `Caug(bb7)`). Keep it, or restrict it to the diminished base type? Note that `bb7` and `13` are the same note, so any chord with both repeats a pitch class (720 of the 8640 chords).
30. Chord builder, warnings: only the natural 11th over a major third is flagged. Which others do you want? The sweep found these repeated notes, none flagged: `#9` over a minor or diminished third (the same key as the third), `#11` over a flat fifth, `b13` over a sharp fifth, `bb7` with `13`.
31. Chord builder, root spelling: the root uses the Práctica spelling, chosen from the triad only (`Db` rather than `C#` for major). For 506 of the 8640 chords the other spelling would need fewer accidentals in total (for example `Dbaug(addb9)` shows `Ebb`, while `C#aug(addb9)` would show a plain `D`), and 2448 chords contain a double accidental. Prefer another spelling for some roots?
32. Chord builder, shared keys: when two tones are the same pitch class (for example `Cm(add#9)`: `Eb` and `D#`) the list shows both but the board draws one dot with the label of the earlier tone (`Eb` or `b3`). Keep, or show both labels on that dot?
```

14. Replace:

```text
`git switch feat/aug-dim-ideas` and `git pull`; run `npm test` to confirm the baseline (27 files / 746 tests)
```

with:

```text
`git switch feat/chord-builder` and `git pull`; run `npm test` to confirm the baseline (29 files / 822 tests)
```

15. Replace:

```text
sigamos con la pendiente B.2 (constructor de extensiones de acordes)
```

with:

```text
sigamos con la pendiente B.4 (extensiones de la práctica)
```

- [ ] **Step 2: Update the spec**

In `docs/superpowers/specs/2026-10-20-chord-builder-design.md` (LF line endings). Only the status line is added and section 9 is appended; sections 1 to 8 are not changed.

1. Replace:

```text
Implements "piece 3" announced in `2026-10-19-key-explorer-design.md` (extensions) and `2026-10-19-key-harmony-design.md` (a free chord-extension builder with the 11th clash warning).
```

with:

```text
Implements "piece 3" announced in `2026-10-19-key-explorer-design.md` (extensions) and `2026-10-19-key-harmony-design.md` (a free chord-extension builder with the 11th clash warning).
Status: Approved by the owner on 2026-10-20. Implemented on `feat/chord-builder` by `docs/superpowers/plans/2026-10-20-chord-builder.md`; section 9 records what planning found. Sections 1 to 8 were not changed.
```

2. Replace:

```text
4. Root spelling follows the Práctica rule (`Db` rather than `C#` for major). Do you prefer the other spelling for some roots?
```

with:

```text
4. Root spelling follows the Práctica rule (`Db` rather than `C#` for major). Do you prefer the other spelling for some roots?

## 9. Findings while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-chord-builder.md` and checked by running the real `buildChord` and `rootNameFor` code over all 8640 chords (12 roots x 5 base types x 144 combinations of extensions). No rule, name, interval label or Spanish text of sections 1 to 8 changes.

- **Confirmed.** The semitone table, the degree and interval labels, the tone order and the 20 name cells hold; the spec's examples spell as expected (`Cdim7` has `Bbb`, `Cmaj7(9,#11)` is C E G B D F#, `C7(b9,13)` is C E G Bb Db A, `Faug7` is F A C# Eb). Every chord has the right number of tones, 144 different names per (root, base type) and no triple accidental.
- **Repeated pitch classes.** The "documented enharmonic overlaps" of section 7 are: `bb7` with `13` (all base types), `b3` with `#9` (`min`, `dim`), `b5` with `#11` (`dim`, `majb5`), `#5` with `b13` (`aug`). They produce 3312 repeated tone pairs (6624 tones share a pitch class; 3012 of the 8640 chords have at least one pair). The list keys by pitch class and the board keys dots by position, so the plan keys the list by degree and draws one dot per pitch class (`distinctPitchTones`, the earlier tone wins). Section 5 says the board uses `computeChordHighlights(tones, ...)` directly; that call now receives the distinct tones.
- **Double accidentals are common.** 2448 of the 8640 chords contain a double accidental (for example `Db(addb9)` has `Ebb`, `B(add#9)` has `C##`, `G#dim(maj7)` has `F##`). The Práctica spelling is chosen from the triad only; for 506 chords the other spelling of the root needs fewer accidentals. Open items 1 to 4 of section 8 are unchanged and become STATUS questions 28 to 31; the board rule above is question 32.
- **`intervalFromDegree` lacks the extension degrees** (`b9`, `#9`, `11`, `b13`, `13`), so the extension module has its own table; `intervals.ts` is untouched.
- **Tab tests and layout.** One existing App test lists exactly five tabs and changes by one line; the tab row now wraps (`flex-wrap`) so six tabs fit narrow windows.
```

- [ ] **Step 3: Fill the Progress log of this plan**

In this file, keep the `Plan | written` row of the Progress log and add one row per task, using the real commit hashes from `git log --oneline -5`:

```text
| 2026-10-20 | Task 1 | done (<hash>) | extensions core: buildExtendedChord, name table, warnings, distinctPitchTones; suite 28 files / 794 tests |
| 2026-10-20 | Task 2 | done (<hash>) | ChordBuilder, Spanish copy, ToneList keyed by degree; suite 29 / 804 |
| 2026-10-20 | Task 3 | done (<hash>) | sixth tab, tab tests, Spanish guard; suite 29 / 822 |
| 2026-10-20 | Task 4 | done (this commit) | STATUS.md, spec status and section 9; owner acceptance pending |
```

- [ ] **Step 4: Full verification**

Run: `npm test` (expected: 29 files, 822 tests pass), `npx tsc --noEmit` (no output), `npm run build` (ok), `git status --short` (only the three docs files modified).

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/STATUS.md docs/superpowers/specs/2026-10-20-chord-builder-design.md docs/superpowers/plans/2026-10-20-chord-builder.md
git commit -m "docs: record chord builder state and owner checks"
```

### Owner acceptance checklist (agents cannot do this)

1. `npm run dev`, open "Constructor de acordes". You see six tabs, the six selectors (`Raíz`, `Tipo base`, `Séptima`, `Novena`, `Oncena`, `Trecena`), the heading `C`, the three tones `C E G` with `1 3 5` and `J1 M3 J5`, and the C, E and G notes on the board (the C in orange). The label-mode and fret-count controls work as in the other tabs.
2. Build `Cmaj7(9,#11)` (Séptima Mayor, Novena Natural, Oncena Sostenida): the list shows `C E G B D F#` with `1 3 5 7 9 #11`. Build `C7(b9,13)` (Menor, Bemol, Natural): `C E G Bb Db A`. Choose `Disminuida (bb7)` on `Disminuido`: `Cdim7` with `Bbb`. Check these against your course.
3. Choose Oncena `Natural (11)` on `Mayor`: the gold line "La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida." appears; it disappears with `Sostenida (#11)`, with `Menor` or with `Disminuido`. Is the wording clear and neutral (STATUS question 30 asks which other clashes to flag)?
4. Read the names the app shows: `C(add9)`, `Cm7(9,11)`, `Db(addb9)`, `C7(bb7)(13)`, `C(b5)(add9)`. Do they read well, or do you want the usual shortcuts such as `Cmaj9` (STATUS question 28)?
5. Look at the spellings: `B` with Novena `Sostenida (#9)` shows `C##`; `Db` with Novena `Bemol (b9)` shows `Ebb`; the roots of the diminished and augmented types can use `A#`, `D#`, `Db`, `Gb`. Acceptable, or do you prefer another root spelling (STATUS question 31)? Is the diminished 7th on every base type useful (STATUS question 29)?
6. On `Menor` choose Novena `Sostenida (#9)`: the list shows `Eb` and `D#` but the board draws one dot per key, labelled `Eb` (or `b3`). Keep, or show both labels (STATUS question 32)?
7. Leave the tab and come back: the selectors are back to `C`, `Mayor`, `Ninguna`. Keep them instead (like the key explorer)? Switch to 24 frets: every note repeats an octave higher. Read all the Spanish texts aloud for typos or regional forms.

---

## Progress log

| Date | Item | Status | Notes |
|---|---|---|---|
| 2026-10-20 | Plan | written | Baseline on feat/chord-builder: 27 test files, 746 tests passing |
| 2026-10-20 | Task 1 | done (8a15396) | extensions core: buildExtendedChord, name table, warnings, distinctPitchTones; suite 28 files / 794 tests |
| 2026-10-20 | Task 2 | done (08b4db9) | ChordBuilder, Spanish copy, ToneList keyed by degree; suite 29 / 804 |
| 2026-10-20 | Task 3 | done (82b88ad) | sixth tab, tab tests, Spanish guard; suite 29 / 822 |
| 2026-10-20 | Task 4 | done (this commit) | STATUS.md, spec status and section 9; owner acceptance pending |

### Rulings made during planning

- **Four tasks.** Core (pure, testable alone), component with its copy and the `ToneList` key (a reviewer can approve the screen and reject the wiring), `App` wiring with the Spanish guard (the guard belongs with the wiring), documentation. The component and the text module share one task because the tests pin every option text through the component. Cost if wrong: none.
- **Shared pitch classes are handled, not left to chance.** `ToneList` is keyed by degree and the board receives `distinctPitchTones`. The alternative (leaving both tones in) gives React duplicate-key errors and stacked dots. Cost if wrong: one function and one key (owner question 32 asks about the label).
- **Spec rules are not changed.** Every odd name or spelling (`Db(addb9)`, `Ebb`, `C7(bb7)(13)`) is what the spec's rules give; they go to the owner as questions 28 to 31. Cost if wrong: one table or one spelling rule each.
- **Own interval table.** The extension module carries its degree, semitones and interval table instead of extending `intervalFromDegree`, to keep `intervals.ts` and the chord detector untouched. Cost if wrong: move one table.
- **Spanish guard scope.** One test changes every selector option for every base type, label mode and fret count (300 scans), and one more covers the warning; it adds about two seconds to the suite. Cost if wrong: delete a loop.
- **Sixth tab wraps.** `.tabs` gets `flex-wrap: wrap` so six tabs do not overflow narrow windows. Cost if wrong: one declaration.

### Questions for the owner

1. Names: keep the wordy deterministic form or use shortcuts such as `Cmaj9`? (STATUS 28)
2. Diminished 7th on every base type: keep or restrict? (STATUS 29)
3. Which other clashes to warn about? (STATUS 30)
4. Root spelling (`Db` / `C#`) and the many double accidentals: change some roots? (STATUS 31)
5. Two tones on one key (`Eb` and `D#`): one dot with the earlier label, or both labels? (STATUS 32)
6. Keep the builder selections when you leave the tab? (STATUS 33; same as STATUS 25 for the triad explorer)

### Deferred minors (not planned)

- The extension tones of `ChordTone` carry no flag saying they are extensions; the UI cannot colour them differently from the triad.
- `ChoiceSelect` is local to `ChordBuilder`; `TriadExplorer` has the same select markup inline. Extract a shared select if a third screen needs it.
- Chord names are not read specially by screen readers (`Cmaj7(9,#11)`, `Db(addb9)`).
- The `Raíz` options change spelling when the base type changes, and nothing announces it.
- Only one warning exists; a data table of warnings would be the next step if more are added.
