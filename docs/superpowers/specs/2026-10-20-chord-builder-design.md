# Chord Builder: Design Spec

Date: 2026-10-20. Base branch: `feat/aug-dim-ideas`. Work branch: `feat/chord-builder`.
Implements "piece 3" announced in `2026-10-19-key-explorer-design.md` (extensions) and `2026-10-19-key-harmony-design.md` (a free chord-extension builder with the 11th clash warning).
Status: Approved by the owner on 2026-10-20. Implemented on `feat/chord-builder` by `docs/superpowers/plans/2026-10-20-chord-builder.md`; section 9 records what planning found. Sections 1 to 8 were not changed.

## 1. Purpose

The owner wants to build a chord and see what it is made of: pick a root and a base type, add a 7th, a 9th, an 11th and a 13th (with their alterations), and see every note of the result with its degree and interval, everywhere on the fretboard. The app warns when a combination clashes (the first warning is the natural 11th over a major third).

## 2. Decisions (agreed with the owner)

- A new sixth tab, "Constructor de acordes", with a **free chord**: root and base type are chosen directly, no key is needed. The other tabs are not changed.
- Output: **all positions of the chord notes** on the fretboard (like the key explorer) plus a list of the notes with name, degree and interval. No playable voicing or fingering in this piece.
- Extensions are **free switches**, not a closed list of named chords.
- The fretboard follows the global label mode (names, degrees, intervals) and the global 12/24 fret selector, exactly like the other tabs.
- Spelling is letter-faithful (a 9th is a second above the root letter, an 11th a fourth, a 13th a sixth), so double accidentals can appear (for example `Bbb`).
- The tab state (root, base type, extensions) resets when the owner leaves the tab, like the triad explorer.

## 3. Scope

In scope: the pure core module, the tab with its selectors, the note list, the warning line, tests, status docs.

Out of scope: fingerings and voicings, audio, saving chords, linking the builder to the key explorer, warnings other than the natural 11th over a major third, naming shortcuts such as `Cmaj9` (see section 8).

## 4. Core (`src/core/extensions.ts`, pure, no React or DOM)

Types and choices:

```ts
export type SeventhChoice = 'none' | 'minor' | 'major' | 'diminished'; // b7, 7, bb7
export type NinthChoice = 'none' | 'flat' | 'natural' | 'sharp';      // b9, 9, #9
export type EleventhChoice = 'none' | 'natural' | 'sharp';            // 11, #11
export type ThirteenthChoice = 'none' | 'flat' | 'natural';           // b13, 13

export interface Extensions {
  readonly seventh: SeventhChoice;
  readonly ninth: NinthChoice;
  readonly eleventh: EleventhChoice;
  readonly thirteenth: ThirteenthChoice;
}

export const NO_EXTENSIONS: Extensions; // every field 'none'
```

Functions:

- `buildExtendedChord(root: string, quality: PracticeQuality, extensions: Extensions): ExtendedChord` where `ExtendedChord = { name: string; tones: readonly ChordTone[] }`. The base triad comes from `buildChord(root, quality)` (existing, the five Práctica types: `maj`, `min`, `dim`, `aug`, `majb5`). The extension tones are appended after the fifth in this order: 7th, 9th, 11th, 13th, only for the choices that are not `none`.
- Each extension tone has: the note name spelled by letter (root letter plus 6, 1, 3 or 5 letters for the 7th, 9th, 11th, 13th; accidental from the semitone distance), the `pitchClass`, the degree label (`b7`, `7`, `bb7`, `b9`, `9`, `#9`, `11`, `#11`, `b13`, `13`) and the interval label in the project notation (`m7`, `M7`, `dis7`, `m9`, `M9`, `aug9`, `J11`, `aug11`, `m13`, `M13`).
- `extensionWarnings(quality: PracticeQuality, extensions: Extensions): readonly ExtensionWarning[]` where `ExtensionWarning = 'natural-11-over-major-third'`. It returns that warning when `eleventh` is `natural` and the base type has a major third (`maj`, `aug`, `majb5`). Other combinations return no warnings.

Semitones above the root, for reference: b7 = 10, 7 = 11, bb7 = 9, b9 = 1, 9 = 2, #9 = 3, 11 = 5, #11 = 6, b13 = 8, 13 = 9.

### Chord name

`name = root + baseSeventhSuffix + extensionPart`.

`baseSeventhSuffix` by base type and seventh choice:

| base | none | minor (b7) | major (7) | diminished (bb7) |
|---|---|---|---|---|
| `maj` | `` | `7` | `maj7` | `7(bb7)` |
| `min` | `m` | `m7` | `m(maj7)` | `m(bb7)` |
| `dim` | `dim` | `m7(b5)` | `dim(maj7)` | `dim7` |
| `aug` | `aug` | `aug7` | `aug(maj7)` | `aug(bb7)` |
| `majb5` | `(b5)` | `7(b5)` | `maj7(b5)` | `(b5)(bb7)` |

`extensionPart` is empty when no 9th, 11th or 13th is chosen; otherwise `(` + the chosen degree labels in order 9th, 11th, 13th joined with `,` + `)`, and each label is prefixed with `add` when the seventh is `none`. Examples: `C`, `Cmaj7`, `Cmaj7(9,#11)`, `C7(b9,13)`, `C(add9)`, `Cm7(9,11)`, `Cdim7`.

## 5. UI

- `src/ui/ChordBuilder.tsx`, props `{ labelMode: DisplayMode; fretCount: 12 | 24 }`. Local state: root pitch class (default 0), base type (default `maj`), and the four extension choices (default `none`).
- Selectors, each with a visible label: `Raíz` (12 options, spelled with the Práctica spelling for the current base type), `Tipo base` (the five types), `Séptima`, `Novena`, `Oncena`, `Trecena`.
- Output: the chord name as a heading, the existing `ToneList` (name, degree, interval, as in the chord detector) for the tones, the warning line when `extensionWarnings` returns something, and a `Fretboard` with `computeChordHighlights(tones, labelMode, fretCount)` (the root dot stays orange).
- App wiring: `Tab` gets `'builder'`; the tablist gets a sixth tab after "Tríadas"; the label-mode control shows on this tab.

## 6. Spanish copy (the owner should check this section)

- Tab: `Constructor de acordes`.
- Selector labels: `Raíz`, `Tipo base`, `Séptima`, `Novena`, `Oncena`, `Trecena`. Base type options: the existing `QUALITY_NAMES` capitalized.
- `Séptima`: `Ninguna`, `Menor (b7)`, `Mayor (7)`, `Disminuida (bb7)`. `Novena`: `Ninguna`, `Bemol (b9)`, `Natural (9)`, `Sostenida (#9)`. `Oncena`: `Ninguna`, `Natural (11)`, `Sostenida (#11)`. `Trecena`: `Ninguna`, `Bemol (b13)`, `Natural (13)`.
- Warning for `natural-11-over-major-third`: `La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.`
- The no-English guard (`src/app/spanish.test.tsx`) must keep passing and scan the new tab. Neutral Spanish, never voseo.

## 7. Testing (strict TDD)

Core (`src/core/extensions.test.ts`):

- Known chords with spelling, degrees and intervals: `Cmaj7`, `C7`, `Cm7`, `Cm7(b5)`, `Cdim7` (with `Bbb`), `Cmaj7(9,#11)`, `C7(b9,13)`, `C(add9)`, `Faug7`, a chord that needs a double flat or a double sharp.
- Tone order (7th, 9th, 11th, 13th after the fifth) and pitch classes via the semitone table.
- Every row of the name table (5 base types × 4 seventh choices) and the `add` prefix rule.
- `extensionWarnings`: the natural 11th warns on `maj`, `aug`, `majb5` and not on `min`, `dim`; the sharp 11th never warns.
- A sweep over the 12 roots × 5 base types × all extension choices: no missing tone, no duplicate pitch class between the 7th/9th/11th/13th and the triad other than documented enharmonic overlaps, names are non-empty.

UI:

- `ChordBuilder`: default render shows `C` with three tones; changing the selectors updates the heading, the tone list and the fretboard labels; the warning line appears only for the natural 11th over a major third; label mode and fret count are respected; the root dot keeps its orange role.
- `App`: the sixth tab exists and renders the builder; the existing five tab tests do not change; the Spanish guard scans the builder, including the warning.

## 8. Open items for the owner

1. Chord names use a deterministic but wordy form (`Cmaj7(9)`) instead of the usual shortcuts (`Cmaj9`). Do you prefer the shortcuts for the common cases?
2. A diminished 7th is allowed on any base type (for example `7(bb7)` on a major chord). Keep it, or restrict it to the diminished base type?
3. Only one warning exists (natural 11th over a major third). Which other clashes do you want flagged (for example a natural 13th with a flat 13th, or a sharp 9th over a minor third)?
4. Root spelling follows the Práctica rule (`Db` rather than `C#` for major). Do you prefer the other spelling for some roots?

## 9. Findings while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-chord-builder.md` and checked by running the real `buildChord` and `rootNameFor` code over all 8640 chords (12 roots x 5 base types x 144 combinations of extensions). No rule, name, interval label or Spanish text of sections 1 to 8 changes.

- **Confirmed.** The semitone table, the degree and interval labels, the tone order and the 20 name cells hold; the spec's examples spell as expected (`Cdim7` has `Bbb`, `Cmaj7(9,#11)` is C E G B D F#, `C7(b9,13)` is C E G Bb Db A, `Faug7` is F A C# Eb). Every chord has the right number of tones, 144 different names per (root, base type) and no triple accidental.
- **Repeated pitch classes.** The "documented enharmonic overlaps" of section 7 are: `bb7` with `13` (all base types), `b3` with `#9` (`min`, `dim`), `b5` with `#11` (`dim`, `majb5`), `#5` with `b13` (`aug`). They produce 3312 repeated tone pairs (6624 tones share a pitch class; 3012 of the 8640 chords have at least one pair). The list keys by pitch class and the board keys dots by position, so the plan keys the list by degree and draws one dot per pitch class (`distinctPitchTones`, the earlier tone wins). Section 5 says the board uses `computeChordHighlights(tones, ...)` directly; that call now receives the distinct tones.
- **Double accidentals are common.** 2448 of the 8640 chords contain a double accidental (for example `Db(addb9)` has `Ebb`, `B(add#9)` has `C##`, `G#dim(maj7)` has `F##`). The Práctica spelling is chosen from the triad only; for 506 chords the other spelling of the root needs fewer accidentals. Open items 1 to 4 of section 8 are unchanged and become STATUS questions 28 to 31; the board rule above is question 32.
- **`intervalFromDegree` lacks the extension degrees** (`b9`, `#9`, `11`, `b13`, `13`), so the extension module has its own table; `intervals.ts` is untouched.
- **Tab tests and layout.** One existing App test lists exactly five tabs and changes by one line; the tab row now wraps (`flex-wrap`) so six tabs fit narrow windows.
